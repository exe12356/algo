/* ==========================================================================
   hot100-runner.js — Hot 100 统一逐题页挂载引擎（HOT100_SPEC 7.4 / 7.5）
   依赖：layout.js / hot100-catalog.js / hot100-storage.js / hot100-figure.js /
        player.js / code-panel.js / quiz.js / visualizers/index.js / catalog.js

   manifest 契约（hot100/data/manifest.js 必须满足，runner 只调用这一种接口）：
     export function getLoaderFor(id) {
       return HOT100_LOADERS[id] || null; // 未注册返回 null / undefined
     }
     const HOT100_LOADERS = {
       lc0001: () => import("./lc0001.js"),
       // 只登记已经完成的内容模块；禁止在 manifest 顶层 eager import 全部题目。
     }
   runner 不使用 query 拼接模块路径，只把 catalog 校验过的 lcXXXX 交给
   getLoaderFor(id)，再执行它返回的加载器。

   页面骨架由 initPageLayout 写入 #page-main（含面包屑），本文件只用
   insertAdjacentHTML("beforeend", ...) 追加 10 大板块，绝不覆写 mainEl.innerHTML。
   ========================================================================== */

import { initPageLayout } from "./layout.js";
import { TOPICS_CATALOG } from "./catalog.js";
import {
  HOT100_CATALOG,
  HOT100_CATEGORIES,
  getAdjacentHot100Problems,
  getHot100ById,
  getHot100Href,
  getHot100NavItems,
} from "./hot100-catalog.js";
import {
  getHot100State,
  getLastVisitedProblemId,
  getProblemProgress,
  markProblemStatus,
  recordSceneVisit,
  saveProblemQuizResult,
} from "./hot100-storage.js";
import { mountInteractiveFigure } from "./hot100-figure.js";
import { createPlayer } from "./player.js";
import { createCodePanel } from "./code-panel.js";
import { mountQuiz } from "./quiz.js";
import { renderVisual } from "./visualizers/index.js";

const ID_PATTERN = /^lc[0-9]{4}$/;
const DEFAULT_PROBLEM_ID = "lc0001";
const MANIFEST_URL = "../../hot100/data/manifest.js";
const MAX_DETAIL_LENGTH = 180;

const STATUS_LABEL = {
  "not-started": "未开始",
  "in-progress": "学习中",
  completed: "已完成",
};

const SCENE_KIND_LABEL = {
  trace: "主解",
  contrast: "对比",
  variant: "变式",
};

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const CATEGORY_BY_ID = new Map(HOT100_CATEGORIES.map((category) => [category.id, category]));
const TOPIC_BY_ID = new Map(TOPICS_CATALOG.map((topic) => [topic.id, topic]));

/* --------------------------------------------------------------------------
   基础工具
   -------------------------------------------------------------------------- */

/**
 * 转义插入 HTML 文本 / 属性的值，阻断 XSS。
 * @param {any} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value).replace(
    /[&<>"']/g,
    (char) => HTML_ESCAPES[char]
  );
}

/** 依次读取对象上第一个非空字段。 */
function pick(source, keys, fallback = "") {
  if (!source || typeof source !== "object") return fallback;
  for (let index = 0; index < keys.length; index += 1) {
    const value = source[keys[index]];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return fallback;
}

/** 把数组 / 对象 / 任意值安全转成纯文本。 */
function toText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null && item !== undefined)
      .map((item) => toText(item))
      .join("、");
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch (error) {
      return String(value);
    }
  }
  return String(value);
}

/** 只保留非空对象数组；标量会被包装成单元素数组。 */
function asArray(value) {
  if (Array.isArray(value)) return value.filter((item) => item !== null && item !== undefined);
  if (value === null || value === undefined) return [];
  return [value];
}

/** 截断错误详情，避免整段堆栈撑破页面。 */
function truncateText(value, limit = MAX_DETAIL_LENGTH) {
  const text = toText(value);
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

/**
 * 允许数据模块使用受控 HTML（descriptionHtml / analogyHtml 等），
 * 但移除脚本、事件属性与 javascript: 链接，避免 XSS。
 * @param {any} value
 * @returns {string}
 */
function sanitizeRichHtml(value) {
  const source = String(value === null || value === undefined ? "" : value);
  if (!source.trim()) return "";
  if (typeof document === "undefined" || !document.createElement) return escapeHtml(source);

  const template = document.createElement("template");
  template.innerHTML = source;

  const dangerousTags = new Set([
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "input",
    "button",
    "textarea",
    "select",
    "option",
    "link",
    "meta",
    "base",
    "frame",
    "frameset",
    "noscript",
  ]);

  Array.from(template.content.querySelectorAll("*")).forEach((element) => {
    if (dangerousTags.has(element.tagName.toLowerCase())) {
      element.remove();
      return;
    }

    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const raw = attribute.value || "";

      if (name.startsWith("on") || name === "srcdoc") {
        element.removeAttribute(attribute.name);
        return;
      }
      if (name === "style" && /(expression\s*\(|javascript\s*:|behavior\s*:)/i.test(raw)) {
        element.removeAttribute(attribute.name);
        return;
      }
      if (
        ["href", "src", "xlink:href", "formaction"].includes(name) &&
        /^\s*(?:javascript:|data:text\/html)/i.test(raw)
      ) {
        element.removeAttribute(attribute.name);
        return;
      }
      if (name === "target" && raw === "_blank") {
        element.setAttribute("rel", "noopener noreferrer");
      }
    });
  });

  return template.innerHTML;
}

/** 渲染数据里的富文本字段；空值展示友好占位。 */
function renderRich(value, fallback = '<p class="text-muted">暂无内容。</p>') {
  const source = String(value === null || value === undefined ? "" : value).trim();
  return source ? sanitizeRichHtml(source) : fallback;
}

/**
 * 把数组 / 对象映射统一成 [{ keyName, ...fields }]。
 * 支持 terms: { "哈希表": "..." } 与数组两种写法。
 */
function toEntryList(value, keyName) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null && item !== undefined)
      .map((item) =>
        item && typeof item === "object" ? item : { [keyName]: String(item) }
      );
  }
  if (value && typeof value === "object") {
    return Object.keys(value).map((key) => {
      const raw = value[key];
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        return Object.assign({ [keyName]: key }, raw);
      }
      return { [keyName]: key, detail: raw, explanation: raw };
    });
  }
  return [];
}

/** 预设用例的原始输入字符串。 */
function getPresetRaw(preset) {
  if (typeof preset === "string" || typeof preset === "number") return String(preset);
  if (!preset || typeof preset !== "object") return "";
  return toText(pick(preset, ["value", "input", "raw", "data"], ""));
}

/** 预设用例按钮文案。 */
function getPresetLabel(preset, index) {
  if (preset && typeof preset === "object") {
    const label = pick(preset, ["label", "name", "title"], "");
    if (label) return toText(label);
  }
  const raw = getPresetRaw(preset);
  if (!raw) return `预设 ${index + 1}`;
  return raw.length > 28 ? `${raw.slice(0, 26)}…` : raw;
}

/** 场景输入提示文案。 */
function getInputHintText(scene) {
  const hint = scene ? scene.inputHint : null;
  if (typeof hint === "string") return hint;
  if (!hint || typeof hint !== "object") return "";
  const parts = [
    toText(pick(hint, ["hint", "description", "text"], "")),
    toText(pick(hint, ["example"], "")),
    toText(pick(hint, ["limits"], "")),
  ].filter(Boolean);
  return parts.join(" · ");
}

/** 场景输入框 placeholder。 */
function getInputPlaceholder(scene) {
  const hint = scene ? scene.inputHint : null;
  if (typeof hint === "string") return hint;
  if (hint && typeof hint === "object") {
    return toText(pick(hint, ["placeholder", "example", "hint", "description"], "输入测试数据"));
  }
  return "输入测试数据";
}

/** 首次进入场景时使用的输入。 */
function getInitialRaw(scene) {
  const presets = scene && Array.isArray(scene.presets) ? scene.presets.filter(Boolean) : [];
  if (presets.length) return getPresetRaw(presets[0]);
  const hint = scene ? scene.inputHint : null;
  if (hint && typeof hint === "object") {
    const value = pick(hint, ["defaultValue", "default", "example"], null);
    if (value !== null) return toText(value);
  }
  return "";
}

/** 依次查找第一个匹配 kind 的场景下标。 */
function findSceneIndexByKind(scenes, kind) {
  return scenes.findIndex((scene) => scene && scene.kind === kind);
}

/* --------------------------------------------------------------------------
   HTML 片段渲染（所有动态文本均转义 / 富文本经过 sanitizeRichHtml）
   -------------------------------------------------------------------------- */

/** 信号词 / 标签。 */
function renderSignalTags(value) {
  let words = [];
  if (Array.isArray(value)) words = value;
  else if (typeof value === "string" && value.trim()) words = value.split(/[,，、;；]+/);

  words = words.map((word) => toText(word).trim()).filter(Boolean);
  if (!words.length) return '<span class="text-muted">—</span>';
  return words
    .map((word) => `<span class="topic-tag">${escapeHtml(word)}</span>`)
    .join("");
}

/** 关联 16 专题快捷链接。 */
function renderTopicLinks(topicIds) {
  const links = asArray(topicIds)
    .map((id) => TOPIC_BY_ID.get(String(id)))
    .filter(Boolean)
    .map((topic) => {
      const href = /^(?:[a-z][a-z0-9+.-]*:|\/|\.{1,2}\/)/i.test(topic.href)
        ? topic.href
        : `../${topic.href}`;
      return `<a class="topic-tag" href="${escapeHtml(href)}">${escapeHtml(topic.title)}</a>`;
    });

  return links.length ? links.join("") : '<span class="text-muted">暂无关联专题</span>';
}

/** 上一题 / 下一题导航。 */
function renderPager(adjacent) {
  const prev = adjacent && adjacent.prev ? adjacent.prev : null;
  const next = adjacent && adjacent.next ? adjacent.next : null;

  const prevHtml = prev
    ? `<a class="btn" href="${escapeHtml(getHot100Href(prev.id, "hot100"))}">← 上一题 · ${escapeHtml(
        prev.title
      )}</a>`
    : '<span class="text-muted">已是第一题</span>';
  const nextHtml = next
    ? `<a class="btn btn-primary" href="${escapeHtml(getHot100Href(next.id, "hot100"))}">下一题 · ${escapeHtml(
        next.title
      )} →</a>`
    : '<span class="text-muted">已是最后一题</span>';

  return `<nav class="lesson-pager" aria-label="题目翻页导航">${prevHtml}${nextHtml}</nav>`;
}

/** 板块 01：题目头。 */
function renderHeaderSection(problem, data, adjacent) {
  const category = CATEGORY_BY_ID.get(problem.categoryId);
  const progress = getProblemProgress(problem.id);
  const status = progress.status;
  const completed = status === "completed";
  const oneLiner = toText(pick(data, ["oneLiner"], "")) || "在代码与图解中逐步建立这道题的关键直觉。";
  const topicIds = pick(data, ["relatedTopicIds"], null) || problem.relatedTopicIds;

  return `
    <section class="hot100-section" id="hot100-overview">
      <div class="hot100-section-index">01</div>
      <h2 class="hot100-section-title">题目头 · 先把题意看清楚</h2>
      <p class="hot100-section-desc">题号、难度、分类、信号词与学习状态集中在这里，随时可以从侧栏跳到其他题目。</p>
      <div class="hot100-section-body">
        <header class="lesson-page-header">
          <h1 class="lesson-page-title">
            <span class="mono">LC ${escapeHtml(problem.number)}</span>
            <span>${escapeHtml(problem.title)}</span>
            <span data-difficulty="${escapeHtml(problem.difficulty)}">${escapeHtml(problem.difficulty)}</span>
          </h1>
          <p class="lesson-page-subtitle">${escapeHtml(oneLiner)}</p>
          <div class="lesson-page-meta">
            <span class="meta-item">🏷 ${escapeHtml(category ? category.title : problem.categoryId)}</span>
            <span class="meta-item">⏱ 预计 ${escapeHtml(problem.estimatedTime)}</span>
            <span class="meta-item">🎯 第 ${escapeHtml(problem.order)} / 100 题</span>
            <span class="meta-item">🔁 ${escapeHtml(problem.roundId)}</span>
            <span class="badge badge-status-${escapeHtml(status)}" data-role="problem-status">${escapeHtml(
              STATUS_LABEL[status] || "未开始"
            )}</span>
            <button type="button" class="btn btn-sm ${
              completed ? "btn-secondary" : "btn-primary"
            }" data-role="mark-complete" aria-pressed="${completed ? "true" : "false"}">${
              completed ? "取消完成标记" : "标记本题已完成"
            }</button>
          </div>
          <div class="topic-tags" style="margin-top:10px;">
            <span class="text-muted">信号词：</span>${renderSignalTags(problem.signals)}
          </div>
          <div class="topic-tags" style="margin-top:8px;">
            <span class="text-muted">关联专题：</span>${renderTopicLinks(topicIds)}
          </div>
          ${renderPager(adjacent)}
        </header>
      </div>
    </section>`;
}

/** 示例卡。 */
function renderExamples(examples) {
  const list = asArray(examples);
  if (!list.length) return '<div class="empty-state">暂无示例数据。</div>';

  const cards = list
    .map((example, index) => {
      const item = example && typeof example === "object" ? example : { input: example };
      const input = pick(item, ["input", "inputText", "in"], "—");
      const output = pick(item, ["output", "outputText", "out"], "—");
      const explanation = pick(item, ["explanation", "explain", "note"], "");

      return `<div class="lesson-summary">
        <div><strong>示例 ${index + 1}</strong></div>
        <div><span class="text-muted">输入：</span><code>${escapeHtml(toText(input))}</code></div>
        <div><span class="text-muted">输出：</span><code>${escapeHtml(toText(output))}</code></div>
        ${explanation ? `<div style="margin-top:6px;">${renderRich(explanation)}</div>` : ""}
      </div>`;
    })
    .join("");

  return `<div style="display:grid;gap:10px;">${cards}</div>`;
}

/** 约束 / 边界条目。 */
function renderConstraints(value, emptyText = "暂无约束数据。") {
  const list = toEntryList(value, "text");
  if (!list.length) return `<div class="empty-state">${escapeHtml(emptyText)}</div>`;

  return `<ul>${list
    .map((item) => {
      const text = toText(
        pick(item, ["text", "constraint", "value", "description", "rule", "detail"], "")
      );
      const impact = toText(pick(item, ["impact", "explanation", "why", "note"], ""));
      return `<li><span>${escapeHtml(text || "—")}</span>${
        impact ? `<span class="text-muted"> — ${escapeHtml(impact)}</span>` : ""
      }</li>`;
    })
    .join("")}</ul>`;
}

/** 术语卡。 */
function renderTerms(value) {
  const list = toEntryList(value, "term");
  if (!list.length) return '<div class="empty-state">暂无术语卡。</div>';

  return `<div class="compare-grid">${list
    .map((item, index) => {
      const term = toText(pick(item, ["term", "title", "name"], `术语 ${index + 1}`));
      const detail = pick(item, ["definition", "detail", "desc", "explanation", "description"], "");
      return `<div class="compare-card">
        <div class="compare-title">${escapeHtml(term)}</div>
        <div class="compare-body">${renderRich(detail, '<span class="text-muted">暂无解释。</span>')}</div>
      </div>`;
    })
    .join("")}</div>`;
}

/** 三层渐进提示。 */
function renderHints(hints) {
  const layers = [
    { key: "recognition", label: "第 1 层 · 识别信号" },
    { key: "invariant", label: "第 2 层 · 不变量 / 关键条件" },
    { key: "structure", label: "第 3 层 · 数据结构 / 实现骨架" },
  ];

  const items = [];
  const usedKeys = new Set();

  if (Array.isArray(hints)) {
    hints.filter(Boolean).forEach((content, index) => {
      items.push({
        label: (layers[index] && layers[index].label) || `第 ${index + 1} 层提示`,
        content,
      });
    });
  } else if (hints && typeof hints === "object") {
    layers.forEach((layer) => {
      if (hints[layer.key] === null || hints[layer.key] === undefined) return;
      usedKeys.add(layer.key);
      items.push({ label: layer.label, content: hints[layer.key] });
    });
    Object.keys(hints).forEach((key) => {
      if (usedKeys.has(key)) return;
      if (hints[key] === null || hints[key] === undefined) return;
      items.push({ label: `补充提示 · ${key}`, content: hints[key] });
    });
  }

  if (!items.length) return '<div class="empty-state">暂无渐进提示。</div>';

  return `<div style="display:flex;flex-direction:column;gap:8px;">${items
    .map(
      (item) => `<details class="lesson-summary">
        <summary><strong>${escapeHtml(item.label)}</strong></summary>
        <div style="margin-top:8px;">${renderRich(item.content)}</div>
      </details>`
    )
    .join("")}</div>`;
}

/** 板块 02：题意与示例。 */
function renderStatementSection(data) {
  const statement = data && data.statement && typeof data.statement === "object" ? data.statement : {};
  const descriptionHtml = pick(statement, ["descriptionHtml"], "");
  const descriptionText = pick(statement, ["description"], "");
  const description = descriptionHtml
    ? renderRich(descriptionHtml)
    : descriptionText
      ? `<p>${escapeHtml(toText(descriptionText))}</p>`
      : '<div class="empty-state">暂无题意描述。</div>';

  return `
    <section class="hot100-section" id="hot100-statement">
      <div class="hot100-section-index">02</div>
      <h2 class="hot100-section-title">题意与示例</h2>
      <p class="hot100-section-desc">先用通俗语言重述题目，再用示例、约束、术语和三层提示把边界钉死。</p>
      <div class="hot100-section-body">
        ${description}
        <h3 class="compare-title">示例</h3>
        ${renderExamples(pick(statement, ["examples"], []))}
        <h3 class="compare-title">约束条件（附影响）</h3>
        ${renderConstraints(pick(statement, ["constraints"], []))}
        <h3 class="compare-title">术语卡</h3>
        ${renderTerms(pick(statement, ["terms"], []))}
        <h3 class="compare-title">三层渐进提示</h3>
        ${renderHints(data ? data.hints : null)}
      </div>
    </section>`;
}

/** 交互图挂载槽。 */
function renderFigureSlot(index) {
  return `<div id="hot100-figure-${index}" data-figure-index="${index}"></div>`;
}

/** 暴力对比内容，避免重复包裹 .compare-grid。 */
function renderCompareHtml(html) {
  const content = String(html || "").trim();
  if (!content) return '<div class="empty-state">暂无暴力 / 优化对比内容。</div>';
  if (/compare-grid/i.test(content)) return sanitizeRichHtml(content);
  return `<div class="compare-grid">${sanitizeRichHtml(content)}</div>`;
}

/** 板块 03：生活类比 + 第 1 张交互图。 */
function renderAnalogySection(data, figures) {
  const firstFigure = figures[0] || null;
  return `
    <section class="hot100-section" id="hot100-analogy">
      <div class="hot100-section-index">03</div>
      <h2 class="hot100-section-title">生活类比 + 原理图解</h2>
      <p class="hot100-section-desc">把抽象机制换成一个日常场景，再点击图形热点、切换视角或拖动对比滑杆。</p>
      <div class="hot100-section-body">
        <div class="analogy-box">
          <div class="analogy-emoji" aria-hidden="true">💡</div>
          <div class="analogy-text">${renderRich(
            pick(data, ["analogyHtml"], ""),
            '<p class="text-muted">暂无生活类比。</p>'
          )}</div>
        </div>
        <div style="margin-top:14px;">
          ${
            firstFigure
              ? renderFigureSlot(0)
              : '<div class="empty-state">暂无第一张交互式原理图。</div>'
          }
        </div>
      </div>
    </section>`;
}

/** 板块 04：暴力痛点 vs 优化直觉。 */
function renderCompareSection(data, scenes) {
  const contrastIndex = findSceneIndexByKind(scenes, "contrast");
  const contrast = contrastIndex >= 0 ? scenes[contrastIndex] : null;

  return `
    <section class="hot100-section" id="hot100-compare">
      <div class="hot100-section-index">04</div>
      <h2 class="hot100-section-title">暴力痛点 vs 优化直觉</h2>
      <p class="hot100-section-desc">先看清暴力解法把时间浪费在哪里，再理解优化消除了什么冗余。</p>
      <div class="hot100-section-body">
        ${renderCompareHtml(pick(data, ["bruteVsOptimalHtml"], ""))}
        ${
          contrast
            ? `<div style="margin-top:14px;">
                <button type="button" class="btn btn-primary" data-jump-scene-index="${contrastIndex}">
                  ▶ 打开对比动画：${escapeHtml(contrast.title || "对比场景")}
                </button>
              </div>`
            : ""
        }
      </div>
    </section>`;
}

/** 板块 05：核心思路 / 不变量 + 第 2 张及后续交互图。 */
function renderInsightSection(data, figures) {
  const extraFigures = figures.slice(1);
  return `
    <section class="hot100-section" id="hot100-insight">
      <div class="hot100-section-index">05</div>
      <h2 class="hot100-section-title">核心思路与不变量</h2>
      <p class="hot100-section-desc">状态怎么定义、转移依赖什么、为什么这样做始终正确。第 2 张交互图用于推导与边界检查。</p>
      <div class="hot100-section-body">
        ${renderRich(pick(data, ["insightHtml"], ""), '<div class="empty-state">暂无核心思路说明。</div>')}
        <div style="display:grid;gap:14px;margin-top:14px;">
          ${
            extraFigures.length
              ? extraFigures.map((figure, index) => renderFigureSlot(index + 1)).join("")
              : '<div class="empty-state">暂无第二张交互式推导图。</div>'
          }
        </div>
      </div>
    </section>`;
}

/** 单个动画场景面板。 */
function renderScenePanel(scene, index, isActive) {
  const presets = asArray(scene.presets);
  const presetChips = presets.length
    ? `<div class="preset-chips" data-role="presets">
        <span class="preset-chips-label">预设用例：</span>
        ${presets
          .map((preset, presetIndex) => {
            const raw = getPresetRaw(preset);
            const explanation =
              preset && typeof preset === "object"
                ? toText(pick(preset, ["explanation", "desc", "description"], ""))
                : "";
            return `<button type="button" class="preset-chip${
              presetIndex === 0 ? " is-active" : ""
            }" data-preset-index="${presetIndex}" title="${escapeHtml(
              explanation || raw
            )}">${escapeHtml(getPresetLabel(preset, presetIndex))}</button>`;
          })
          .join("")}
      </div>`
    : "";

  const hintText = getInputHintText(scene);
  const placeholder = getInputPlaceholder(scene);

  return `
    <div class="lesson-panel${isActive ? " is-active" : ""} hot100-scene-panel" id="hot100-scene-panel-${index}" role="tabpanel" aria-labelledby="hot100-scene-tab-${index}" aria-hidden="${
      isActive ? "false" : "true"
    }" data-scene-index="${index}">
      <div class="lesson-summary">${escapeHtml(scene.summary || "本场景暂无说明。")}</div>
      ${presetChips}
      <div class="input-bar">
        <div class="input-field">
          <input type="text" class="input" data-role="input" placeholder="${escapeHtml(
            placeholder
          )}" aria-label="场景自定义输入" autocomplete="off" spellcheck="false" />
        </div>
        <button type="button" class="btn btn-primary" data-role="run-input">运行 / 应用</button>
        <div class="input-hint" data-role="input-hint">${escapeHtml(
          hintText || "可点击预设用例，或输入自定义数据后运行。"
        )}</div>
        <div class="input-error" data-role="input-error" role="alert"></div>
      </div>
      <div class="lab-grid">
        <div class="lab-left">
          <div class="viz-stage">
            <svg class="viz-svg" viewBox="0 0 760 360" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(
              scene.ariaLabel || scene.title || "算法分步动画舞台"
            )}"></svg>
          </div>
          <div data-role="controls"></div>
          <div data-role="explain"></div>
          <div class="input-hint" data-role="frame-notes">播放后这里会显示当前帧的不变量与原因。</div>
          <div data-role="predict"></div>
        </div>
        <div class="lab-right">
          <div data-role="vars"></div>
          <div data-role="code"></div>
          <div class="input-hint" data-role="line-note">悬停或点击代码行，查看逐行注释。</div>
        </div>
      </div>
    </div>`;
}

/** 板块 06：多动画实验室。 */
function renderLabSection(scenes, initialIndex) {
  if (!scenes.length) {
    return `
      <section class="hot100-section" id="hot100-lab">
        <div class="hot100-section-index">06</div>
        <h2 class="hot100-section-title">多动画实验室</h2>
        <p class="hot100-section-desc">场景 Tab、分步播放、双语代码、变量监视与预测下一步。</p>
        <div class="hot100-section-body"><div class="empty-state">本题暂无动画场景。</div></div>
      </section>`;
  }

  const tabs = scenes
    .map((scene, index) => {
      const active = index === initialIndex;
      const kindLabel = SCENE_KIND_LABEL[scene.kind] || "场景";
      return `<button type="button" class="hot100-scenario-tab${
        active ? " is-active" : ""
      }" id="hot100-scene-tab-${index}" role="tab" aria-selected="${
        active ? "true" : "false"
      }" aria-controls="hot100-scene-panel-${index}" tabindex="${
        active ? "0" : "-1"
      }" data-scene-index="${index}">${escapeHtml(scene.title || `场景 ${index + 1}`)}
        <span class="topic-tag" style="margin-left:4px;padding:0 6px;font-size:0.68rem;">${escapeHtml(
          kindLabel
        )}</span>
      </button>`;
    })
    .join("");

  const panels = scenes
    .map((scene, index) => renderScenePanel(scene, index, index === initialIndex))
    .join("");

  return `
    <section class="hot100-section" id="hot100-lab">
      <div class="hot100-section-index">06</div>
      <h2 class="hot100-section-title">多动画实验室</h2>
      <p class="hot100-section-desc">${scenes.length} 个场景 · 预设 / 自定义输入 · 分步动画 · Python / JS 同步高亮 · 变量监视 · 预测下一步。</p>
      <div class="hot100-section-body">
        <div class="hot100-scenario-tabs" role="tablist" aria-label="动画场景切换">${tabs}</div>
        <div class="lesson-panels">${panels}</div>
      </div>
    </section>`;
}

/** 复杂度拆解表。 */
function renderComplexity(complexity) {
  if (!complexity || typeof complexity !== "object") {
    return '<div class="empty-state">暂无复杂度数据。</div>';
  }

  const rows = [
    ["时间复杂度", complexity.time],
    ["空间复杂度", complexity.space],
    ["最好情况", complexity.best],
    ["最坏情况", complexity.worst],
    ["均摊复杂度", complexity.amortized],
  ]
    .map(
      ([label, value]) =>
        `<tr><th scope="row">${escapeHtml(label)}</th><td class="mono">${escapeHtml(
          toText(value) || "—"
        )}</td></tr>`
    )
    .join("");

  const reason = pick(complexity, ["reason", "why"], "");
  const prerequisites = pick(complexity, ["prerequisites", "prerequisite"], "");
  const signals = pick(complexity, ["signals", "signalWords"], "");

  return `
    <div class="cheatsheet-wrap">
      <table class="cheatsheet-table">
        <thead><tr><th>指标</th><th>结果</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${reason ? `<p style="margin-top:10px;"><strong>为什么：</strong>${renderRich(reason)}</p>` : ""}
    ${prerequisites ? `<p><strong>前提条件：</strong>${escapeHtml(toText(prerequisites))}</p>` : ""}
    ${signals ? `<div class="topic-tags"><span class="text-muted">信号词：</span>${renderSignalTags(signals)}</div>` : ""}`;
}

/** 板块 07：逐数值演练 + 正确性 + 复杂度。 */
function renderWalkthroughSection(data) {
  const walkthrough = pick(data, ["walkthroughHtml"], "");
  const proof = pick(data, ["proofHtml"], "");
  return `
    <section class="hot100-section" id="hot100-walkthrough">
      <div class="hot100-section-index">07</div>
      <h2 class="hot100-section-title">逐数值演练 · 正确性 · 复杂度</h2>
      <p class="hot100-section-desc">跟着具体数值走一遍关键状态，再用不变量解释为什么正确，最后拆解时间与空间来源。</p>
      <div class="hot100-section-body">
        <h3 class="compare-title">逐数值演练</h3>
        ${renderRich(walkthrough, '<div class="empty-state">暂无逐数值演练。</div>')}
        <h3 class="compare-title">通俗正确性说明</h3>
        ${renderRich(proof, '<div class="empty-state">暂无正确性说明。</div>')}
        <h3 class="compare-title">复杂度拆解</h3>
        ${renderComplexity(data ? data.complexity : null)}
      </div>
    </section>`;
}

/** 单个踩坑卡。 */
function renderPitfallCard(item, index) {
  const data = item && typeof item === "object" ? item : { title: String(item || "") };
  const title = toText(pick(data, ["title", "name", "topic"], `踩坑点 ${index + 1}`));
  const badHtml = pick(data, ["badHtml", "bad", "wrong", "mistake", "badDescription"], "");
  const goodHtml = pick(data, ["goodHtml", "good", "correct", "fix", "goodDescription"], "");
  const badCode = toText(pick(data, ["badCode", "wrongCode", "mistakeCode"], ""));
  const goodCode = toText(pick(data, ["goodCode", "correctCode", "fixCode"], ""));
  const why = pick(data, ["why", "reason", "explanation"], "");

  return `
    <div class="pitfall-card">
      <div class="pitfall-head">
        <span class="pitfall-index">#${index + 1}</span>
        <span class="pitfall-title">${escapeHtml(title)}</span>
      </div>
      <div class="pitfall-grid">
        <div class="pitfall-bad">
          <div class="pitfall-block-title">✗ 常见错误写法</div>
          <div>${renderRich(badHtml, '<span class="text-muted">请补充错误示例。</span>')}</div>
          ${badCode ? `<pre class="pitfall-code">${escapeHtml(badCode)}</pre>` : ""}
        </div>
        <div class="pitfall-good">
          <div class="pitfall-block-title">✓ 正确写法 / 修复思路</div>
          <div>${renderRich(goodHtml, '<span class="text-muted">请补充正确示例。</span>')}</div>
          ${goodCode ? `<pre class="pitfall-code">${escapeHtml(goodCode)}</pre>` : ""}
        </div>
      </div>
      ${why ? `<p style="margin-top:10px;"><strong>为什么：</strong>${renderRich(why)}</p>` : ""}
    </div>`;
}

/** 面试追问卡。 */
function renderInterviewCards(interview) {
  const list = asArray(interview);
  if (!list.length) return '<div class="empty-state">暂无面试追问。</div>';

  return `<div style="display:grid;gap:12px;">${list
    .map((item, index) => {
      const data = item && typeof item === "object" ? item : { question: item };
      const question = toText(pick(data, ["question", "q", "title"], `追问 ${index + 1}`));
      const answer = pick(data, ["answer", "a", "explanation"], "");
      const followUp = pick(data, ["followUp", "followup", "next", "extension"], "");
      return `<div class="pitfall-card">
        <div class="interview-q">
          <div class="interview-q-title">
            <span class="interview-q-tag">追问 ${index + 1}</span>
            <span>${escapeHtml(question)}</span>
          </div>
          <div class="interview-a">${renderRich(answer, "暂无参考答案。")}</div>
          ${
            followUp
              ? `<div class="interview-a"><strong>继续追问：</strong>${renderRich(followUp)}</div>`
              : ""
          }
        </div>
      </div>`;
    })
    .join("")}</div>`;
}

/** 板块 08：踩坑 / 边界 / 面试追问。 */
function renderPitfallsSection(data) {
  const pitfalls = asArray(data ? data.pitfalls : []).filter(Boolean);
  const boundaries =
    pick(data, ["boundaries", "edgeCases"], null) ||
    (data && data.statement ? pick(data.statement, ["constraints"], null) : null);

  return `
    <section class="hot100-section" id="hot100-pitfalls">
      <div class="hot100-section-index">08</div>
      <h2 class="hot100-section-title">常见踩坑与面试追问</h2>
      <p class="hot100-section-desc">对照错误写法与正确写法，补齐边界清单，并提前准备面试官的高频追问。</p>
      <div class="hot100-section-body">
        <h3 class="compare-title">错误 / 正确对照</h3>
        ${
          pitfalls.length
            ? `<div class="pitfall-list">${pitfalls.map(renderPitfallCard).join("")}</div>`
            : '<div class="empty-state">暂无踩坑数据。</div>'
        }
        <h3 class="compare-title">边界清单</h3>
        ${renderConstraints(boundaries, "暂无边界清单。")}
        <h3 class="compare-title">面试追问</h3>
        ${renderInterviewCards(data ? data.interview : [])}
      </div>
    </section>`;
}

/** 板块 09：自测。 */
function renderQuizSection(data) {
  const progress = getProblemProgress(data && data.id ? data.id : DEFAULT_PROBLEM_ID);
  const note = progress.quizTotal
    ? `上次自测：${progress.quizScore === null ? 0 : progress.quizScore} / ${progress.quizTotal} 题答对。`
    : "完成全部自测后自动保存成绩；可以重做，但每题只有一次作答机会。";

  return `
    <section class="hot100-section" id="hot100-quiz">
      <div class="hot100-section-index">09</div>
      <h2 class="hot100-section-title">课后交互自测</h2>
      <p class="hot100-section-desc">点击选项立即判题并展开解析，全部答完后写入 Hot 100 进度。</p>
      <div class="hot100-section-body">
        <div data-role="quiz-slot"></div>
        <p class="input-hint" data-role="quiz-progress-note">${escapeHtml(note)}</p>
      </div>
    </section>`;
}

/** 关联题卡。 */
function renderRelatedProblems(relatedProblems) {
  const list = asArray(relatedProblems);
  if (!list.length) return '<div class="empty-state">暂无关联题。</div>';

  return `<div class="compare-grid">${list
    .map((item) => {
      const id = String(
        item && typeof item === "object"
          ? pick(item, ["id", "problemId", "lcId", "targetId"], "")
          : item || ""
      );
      const problem = getHot100ById(id);
      if (!problem) return "";
      const reason = item && typeof item === "object" ? pick(item, ["reason", "why", "description"], "") : "";
      return `<div class="compare-card">
        <div class="compare-title">LC ${escapeHtml(problem.number)} · ${escapeHtml(problem.title)}</div>
        <div class="compare-body">${renderRich(
          reason,
          '<span class="text-muted">同属一组高频题型，建议对照练习。</span>'
        )}</div>
        <a class="hot100-card-link" href="${escapeHtml(
          getHot100Href(problem.id, "hot100")
        )}">打开关联题 →</a>
      </div>`;
    })
    .join("") || '<div class="empty-state">暂无有效关联题。</div>'}</div>`;
}

/** 板块 10：关联题 / 完成打卡。 */
function renderRelatedSection(data, problem, adjacent) {
  const relatedTopicIds = pick(data, ["relatedTopicIds"], null) || problem.relatedTopicIds;
  const progress = getProblemProgress(problem.id);
  const completed = progress.status === "completed";

  return `
    <section class="hot100-section" id="hot100-related">
      <div class="hot100-section-index">10</div>
      <h2 class="hot100-section-title">关联题与完成打卡</h2>
      <p class="hot100-section-desc">把同类题串成线，完成后同步侧栏、顶栏与题库进度。</p>
      <div class="hot100-section-body">
        <h3 class="compare-title">关联 Hot 100 题目</h3>
        ${renderRelatedProblems(data ? data.relatedProblems : [])}
        <h3 class="compare-title">关联专题</h3>
        <div class="topic-tags">${renderTopicLinks(relatedTopicIds)}</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;">
          <button type="button" class="btn ${
            completed ? "btn-secondary" : "btn-primary"
          }" data-role="mark-complete" aria-pressed="${completed ? "true" : "false"}">${
            completed ? "取消完成标记" : "标记本题已完成"
          }</button>
          <a class="btn" href="index.html">返回 Hot 100 题库</a>
          <a class="btn btn-ghost" href="../index.html">返回 16 专题路线</a>
        </div>
        ${renderPager(adjacent)}
      </div>
    </section>`;
}

/** 组装 10 大板块页面。 */
function renderPageHtml(data, problem, adjacent, figures, scenes, initialSceneIndex) {
  return `
    <div class="hot100-page" id="hot100-root">
      ${renderHeaderSection(problem, data, adjacent)}
      ${renderStatementSection(data)}
      ${renderAnalogySection(data, figures)}
      ${renderCompareSection(data, scenes)}
      ${renderInsightSection(data, figures)}
      ${renderLabSection(scenes, initialSceneIndex)}
      ${renderWalkthroughSection(data)}
      ${renderPitfallsSection(data)}
      ${renderQuizSection(data)}
      ${renderRelatedSection(data, problem, adjacent)}
    </div>`;
}

/* --------------------------------------------------------------------------
   URL / 进度 / 错误页
   -------------------------------------------------------------------------- */

/** 安全读取当前 query。 */
function readSearchParams() {
  try {
    return new URL(window.location.href).searchParams;
  } catch (error) {
    try {
      return new URLSearchParams(window.location.search);
    } catch (innerError) {
      return null;
    }
  }
}

/** 仅把合法的 lcXXXX 写回 URL，保持深链干净。 */
function replaceIdInUrl(id) {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get("id") === id) return;
    url.searchParams.set("id", id);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  } catch (error) {
    /* 地址栏不可用时忽略 */
  }
}

/** 更新 ?scene=<sceneId>，不触碰其他 query。 */
function updateSceneUrl(sceneId, mode) {
  const safeSceneId = String(sceneId || "");
  if (!safeSceneId) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("scene", safeSceneId);
    const target = `${url.pathname}${url.search}${url.hash}`;
    if (mode === "push") window.history.pushState({ sceneId: safeSceneId }, "", target);
    else window.history.replaceState({ sceneId: safeSceneId }, "", target);
  } catch (error) {
    /* 地址栏不可用时忽略 */
  }
}

/** layout 的 progressReader：返回 { lcXXXX: { status } }。 */
function readProgressMap() {
  const state = getHot100State();
  const map = {};
  const problems = state && state.problems && typeof state.problems === "object" ? state.problems : {};

  Object.keys(problems).forEach((problemId) => {
    if (!ID_PATTERN.test(problemId)) return;
    const entry = problems[problemId];
    if (!entry || typeof entry !== "object") return;
    map[problemId] = { status: entry.status };
  });

  return map;
}

/** 共享 layout 参数；progressLabel 用函数才能渲染完整“已完成 X / 100”。 */
function baseLayoutOptions() {
  return {
    basePath: "..",
    showSidebar: true,
    navItems: getHot100NavItems(),
    progressItems: HOT100_CATALOG,
    progressReader: readProgressMap,
    progressLabel: (summary) => `已完成 ${summary.completed} / ${summary.total}`,
  };
}

/** 追加一个临时页面块（加载 / 错误 / 占位）。 */
function appendTransient(mainEl, html) {
  mainEl.querySelectorAll('[data-role="hot100-transient"]').forEach((element) => element.remove());
  mainEl.insertAdjacentHTML("beforeend", html);
}

/** 清空当前内容与临时块。 */
function clearPageContent(mainEl) {
  mainEl.querySelectorAll('[data-role="hot100-transient"], #hot100-root').forEach((element) => {
    element.remove();
  });
}

/** 题库返回按钮组。 */
function backActionsHtml() {
  return `<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
    <a class="btn btn-primary" href="index.html">返回 Hot 100 题库</a>
    <a class="btn" href="problem.html?id=lc0001">从 LC 1 开始</a>
  </div>`;
}

/** 非法 ID：友好错误页，不抛异常。 */
function renderInvalidIdPage(mainEl, rawId) {
  const attempted = truncateText(rawId, 80);
  appendTransient(
    mainEl,
    `<div class="hot100-page" data-role="hot100-transient">
      <section class="hot100-section">
        <div class="hot100-section-index">!</div>
        <h2 class="hot100-section-title">没有找到这道题</h2>
        <p class="hot100-section-desc">题目 ID 必须形如 <code>lc0001</code>，并且存在于 Hot 100 清单中。</p>
        <div class="hot100-section-body">
          ${
            attempted
              ? `<p>你访问的 ID：<code>${escapeHtml(attempted)}</code></p>`
              : "<p>链接里缺少 <code>id</code> 参数。</p>"
          }
          ${backActionsHtml()}
        </div>
      </section>
    </div>`
  );
}

/** 加载中。 */
function renderLoading(mainEl) {
  clearPageContent(mainEl);
  appendTransient(
    mainEl,
    `<div class="hot100-page" data-role="hot100-transient">
      <section class="hot100-section">
        <div class="empty-state">正在加载题目内容…</div>
      </section>
    </div>`
  );
}

/** 加载失败 / 内容未注册 / 渲染失败。 */
function renderLoadState(mainEl, problem, options) {
  const retry = options && options.retry;
  const detail = options && options.detail ? truncateText(options.detail) : "";
  clearPageContent(mainEl);
  appendTransient(
    mainEl,
    `<div class="hot100-page" data-role="hot100-transient">
      <section class="hot100-section">
        <div class="hot100-section-index">!</div>
        <h2 class="hot100-section-title">${escapeHtml(options.title || "题目暂时无法显示")}</h2>
        <p class="hot100-section-desc">${escapeHtml(options.message || "")}</p>
        <div class="hot100-section-body">
          <p><strong>当前题目：</strong>LC ${escapeHtml(problem.number)} · ${escapeHtml(
            problem.title
          )}</p>
          ${detail ? `<p class="text-muted">详情：${escapeHtml(detail)}</p>` : ""}
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
            ${
              retry
                ? '<button type="button" class="btn btn-primary" data-role="retry-load">重新加载</button>'
                : ""
            }
            <a class="btn ${retry ? "" : "btn-primary"}" href="index.html">返回 Hot 100 题库</a>
          </div>
        </div>
      </section>
    </div>`
  );
}

/**
 * 从 manifest 取当前 ID 的加载器并加载内容模块。
 * 契约：manifest 导出 getLoaderFor(id)，返回 () => import("./lcXXXX.js") 或空值。
 */
async function loadProblemModule(id) {
  let manifest;
  try {
    manifest = await import(MANIFEST_URL);
  } catch (error) {
    return { error: `题库 manifest 加载失败：${error && error.message ? error.message : error}` };
  }

  const getLoaderFor =
    manifest && typeof manifest.getLoaderFor === "function" ? manifest.getLoaderFor : null;
  if (!getLoaderFor) {
    return {
      error: "manifest.js 未导出 getLoaderFor(id)，请按契约提供加载器映射。",
    };
  }

  let loader;
  try {
    loader = getLoaderFor(id);
  } catch (error) {
    return { error: `manifest 读取加载器失败：${error && error.message ? error.message : error}` };
  }

  if (typeof loader !== "function") return { missing: true };

  let module;
  try {
    module = await loader();
  } catch (error) {
    return { error: `内容模块加载失败：${error && error.message ? error.message : error}` };
  }

  const data = module && (module.default || module.PROBLEM_DATA || module.problemData);
  if (!data || typeof data !== "object") {
    return { error: "内容模块没有导出有效的 PROBLEM_DATA 对象。" };
  }
  if (data.id && String(data.id) !== id) {
    return { error: `内容模块 ID 与请求不一致：${data.id}` };
  }

  return { data };
}

/* --------------------------------------------------------------------------
   逐题页交互装配
   -------------------------------------------------------------------------- */

function wirePage(context) {
  const { data, problem, adjacent, scenes, figures, initialSceneIndex, initialSceneUnknown } = context;
  const root = context.mainEl.querySelector("#hot100-root");
  if (!root) return;

  const codePanels = [];
  const sceneStates = [];
  const figureApis = [];
  let activeSceneIndex = -1;
  let syncingFigure = false;
  let lastQuizSignature = "";

  const updateProgress =
    typeof context.updateProgress === "function" ? context.updateProgress : () => {};

  /* ---------- 语言同步 ---------- */
  function syncLangButtons(lang) {
    document.querySelectorAll(".lang-switch button[data-lang]").forEach((button) => {
      const isActive = button.getAttribute("data-lang") === lang;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  function applyLanguage(lang) {
    const next = lang === "js" ? "js" : "py";
    codePanels.forEach((codePanel) => codePanel.setLanguage(next));
    syncLangButtons(next);
  }

  function dispatchLanguage(lang) {
    try {
      document.dispatchEvent(new CustomEvent("algo:langchange", { detail: { lang } }));
    } catch (error) {
      /* CustomEvent 不可用时忽略 */
    }
  }

  function handleLangChangeEvent(event) {
    const lang = event && event.detail && event.detail.lang === "js" ? "js" : "py";
    applyLanguage(lang);
  }

  document.addEventListener("algo:langchange", handleLangChangeEvent);

  /* 全局快捷键保护：焦点在按钮 / 链接 / 输入 / tab / SVG 热点时，
     不让 player.js 的 Space / 方向键抢走原生键盘行为。 */
  function guardPlayerShortcuts(event) {
    if (![" ", "ArrowLeft", "ArrowRight", "r", "R"].includes(event.key)) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const interactive = target.closest(
      'button, a, input, textarea, select, summary, [role="button"], [role="tab"], [contenteditable="true"]'
    );
    if (interactive) event.stopPropagation();
  }

  document.addEventListener("keydown", guardPlayerShortcuts, true);

  /* ---------- 状态徽章 / 完成打卡 ---------- */
  function refreshQuizNote() {
    const noteEl = root.querySelector('[data-role="quiz-progress-note"]');
    if (!noteEl) return;
    const progress = getProblemProgress(problem.id);
    noteEl.textContent = progress.quizTotal
      ? `上次自测：${progress.quizScore === null ? 0 : progress.quizScore} / ${
          progress.quizTotal
        } 题答对。`
      : "完成全部自测后自动保存成绩；可以重做，但每题只有一次作答机会。";
  }

  function refreshStatusUi() {
    const progress = getProblemProgress(problem.id);
    const status = progress.status;
    const completed = status === "completed";

    root.querySelectorAll('[data-role="problem-status"]').forEach((element) => {
      element.textContent = STATUS_LABEL[status] || "未开始";
      element.className = `badge badge-status-${status}`;
    });

    root.querySelectorAll('[data-role="mark-complete"]').forEach((button) => {
      button.textContent = completed ? "取消完成标记" : "标记本题已完成";
      button.setAttribute("aria-pressed", completed ? "true" : "false");
      button.classList.toggle("btn-primary", !completed);
      button.classList.toggle("btn-secondary", completed);
    });

    refreshQuizNote();
  }

  function toggleCompletion() {
    const current = getProblemProgress(problem.id).status;
    markProblemStatus(problem.id, current === "completed" ? "in-progress" : "completed");
    refreshStatusUi();
    updateProgress();
  }

  /* ---------- 场景 / 图解工具 ---------- */
  function findSceneIndex(sceneId) {
    if (!sceneId) return -1;
    return scenes.findIndex((scene) => scene && String(scene.id) === String(sceneId));
  }

  function findHotspotLocation(config, hotspotId) {
    const modes = config && Array.isArray(config.svgModes) ? config.svgModes : [];
    for (let modeIndex = 0; modeIndex < modes.length; modeIndex += 1) {
      const mode = modes[modeIndex];
      const hotspots = mode && Array.isArray(mode.hotspots) ? mode.hotspots : [];
      if (hotspots.some((hotspot) => hotspot && String(hotspot.id) === String(hotspotId))) {
        return modeIndex;
      }
    }
    return -1;
  }

  function findFigureHotspotForFrame(scene, frame) {
    if (!frame) return null;

    const link = frame.figureLink;
    if (link !== null && link !== undefined) {
      let figureId = "";
      let hotspotId = "";

      if (typeof link === "string") {
        const parts = link.split(/[#:]/);
        if (parts.length > 1) {
          figureId = parts[0];
          hotspotId = parts[1];
        } else {
          hotspotId = link;
        }
      } else if (typeof link === "object") {
        figureId = toText(pick(link, ["figureId", "figure", "id"], ""));
        hotspotId = toText(pick(link, ["hotspotId", "hotspot", "target"], ""));
      }

      if (hotspotId) {
        for (const entry of figureApis) {
          if (figureId && String(entry.config.id || "") !== String(figureId)) continue;
          if (findHotspotLocation(entry.config, hotspotId) >= 0) {
            return { entry, hotspotId };
          }
        }
      }
    }

    const frameIndex = Number(frame.stepIndex);
    if (!Number.isFinite(frameIndex)) return null;

    for (const entry of figureApis) {
      const links =
        entry.config && entry.config.frameLinks && typeof entry.config.frameLinks === "object"
          ? entry.config.frameLinks
          : null;
      if (!links) continue;

      for (const hotspotId of Object.keys(links)) {
        const target = links[hotspotId];
        if (!target || typeof target !== "object") continue;
        if (String(target.sceneId || "") !== String(scene.id || "")) continue;
        if (Number(target.frame) !== frameIndex) continue;
        if (findHotspotLocation(entry.config, hotspotId) >= 0) {
          return { entry, hotspotId };
        }
      }
    }

    return null;
  }

  function highlightFigureForFrame(scene, frame) {
    const target = findFigureHotspotForFrame(scene, frame);
    if (!target || !target.entry || !target.entry.api) return;

    syncingFigure = true;
    try {
      const modeIndex = findHotspotLocation(target.entry.config, target.hotspotId);
      if (modeIndex >= 0) target.entry.api.setMode(modeIndex);
      target.entry.api.selectHotspot(target.hotspotId);
    } catch (error) {
      /* 单个热点联动失败不影响播放 */
    } finally {
      syncingFigure = false;
    }
  }

  function handleJumpFrame(event) {
    if (syncingFigure) return;
    const detail = event && event.detail && typeof event.detail === "object" ? event.detail : {};
    const frame = Number(detail.frame);
    if (!Number.isFinite(frame) || !sceneStates.length) return;

    let targetIndex = -1;
    if (detail.sceneId) {
      targetIndex = findSceneIndex(detail.sceneId);
      if (targetIndex < 0) targetIndex = findSceneIndexByKind(scenes, "trace");
    } else {
      targetIndex = activeSceneIndex >= 0 ? activeSceneIndex : findSceneIndexByKind(scenes, "trace");
    }
    if (targetIndex < 0) targetIndex = 0;

    const state = sceneStates[targetIndex];
    if (!state) return;

    const changed = targetIndex !== activeSceneIndex;
    activateScene(targetIndex, { historyMode: changed ? "push" : false });
    state.player.goTo(frame);
  }

  /* ---------- 场景输入 / 播放器 ---------- */
  function applySceneInput(state, raw, presetIndex) {
    const scene = state.scene;

    if (!scene || typeof scene.parseInput !== "function") {
      state.showError("该场景缺少 parseInput 解析器，暂时无法运行。");
      return false;
    }

    let parsed;
    try {
      parsed = scene.parseInput(raw);
    } catch (error) {
      state.showError(`输入解析失败：${error && error.message ? error.message : error}`);
      return false;
    }

    if (!parsed || typeof parsed !== "object") {
      state.showError("输入解析器返回了无效结果，请检查数据格式。");
      return false;
    }
    if (parsed.ok === false) {
      state.showError(parsed.error || "输入格式不正确，请参考提示重新输入。");
      return false;
    }

    let parsedData;
    if (Array.isArray(parsed)) parsedData = parsed;
    else if (Object.prototype.hasOwnProperty.call(parsed, "data")) parsedData = parsed.data;
    else parsedData = parsed;

    if (typeof scene.generateSteps !== "function") {
      state.showError("该场景缺少 generateSteps 生成器，暂时无法播放。");
      return false;
    }

    let frames;
    try {
      frames = scene.generateSteps(parsedData);
    } catch (error) {
      state.showError(`动画生成失败：${error && error.message ? error.message : error}`);
      return false;
    }

    if (!Array.isArray(frames) || frames.length === 0) {
      state.showError("没有生成可播放的步骤，请检查输入数据。");
      return false;
    }

    state.hideError();
    state.player.setFrames(frames);
    state.updatePresetChips(presetIndex);
    return true;
  }

  function ensureSceneInitialized(state) {
    if (!state || state.initialized) return;
    state.initialized = true;
    const presets = asArray(state.scene.presets);
    const raw = getInitialRaw(state.scene);
    if (state.inputEl && raw !== null) state.inputEl.value = raw;
    applySceneInput(state, raw || "", presets.length ? 0 : -1);
  }

  function activateScene(index, options = {}) {
    const numeric = Number(index);
    if (!Number.isInteger(numeric) || !sceneStates[numeric]) return null;

    const state = sceneStates[numeric];
    activeSceneIndex = numeric;

    const tabs = Array.from(root.querySelectorAll(".hot100-scenario-tab"));
    const panels = Array.from(root.querySelectorAll(".hot100-scene-panel"));

    tabs.forEach((tab, tabIndex) => {
      const isActive = tabIndex === numeric;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
      tab.tabIndex = isActive ? 0 : -1;
    });

    panels.forEach((panel, panelIndex) => {
      const isActive = panelIndex === numeric;
      panel.classList.toggle("is-active", isActive);
      panel.setAttribute("aria-hidden", isActive ? "false" : "true");
    });

    sceneStates.forEach((sceneState, sceneIndex) => {
      if (sceneIndex !== numeric) sceneState.player.pause();
    });

    ensureSceneInitialized(state);

    const sceneId = String(state.scene.id || "");
    if (options.historyMode === "push") updateSceneUrl(sceneId, "push");
    else if (options.historyMode === "replace") updateSceneUrl(sceneId, "replace");

    if (options.record !== false && sceneId) {
      recordSceneVisit(problem.id, sceneId);
      updateProgress();
      refreshStatusUi();
    }

    return state;
  }

  function buildFrameNote(scene, frame) {
    const parts = [];
    if (frame && frame.invariant) parts.push(`不变量：${frame.invariant}`);
    if (frame && frame.why) parts.push(`为什么：${frame.why}`);
    if (frame && frame.annotation) parts.push(`标注：${frame.annotation}`);
    if (!parts.length && scene && scene.invariantText) parts.push(`不变量：${scene.invariantText}`);
    return parts.length ? parts.join(" · ") : "本步暂无补充说明。";
  }

  sceneStates.length = 0;
  scenes.forEach((scene, index) => {
    const panel = root.querySelector(`#hot100-scene-panel-${index}`);
    if (!panel) return;

    const svgEl = panel.querySelector("svg.viz-svg");
    const inputEl = panel.querySelector('[data-role="input"]');
    const errorEl = panel.querySelector('[data-role="input-error"]');
    const runBtn = panel.querySelector('[data-role="run-input"]');
    const presetEls = Array.from(panel.querySelectorAll(".preset-chip"));
    const frameNotesEl = panel.querySelector('[data-role="frame-notes"]');
    const lineNoteEl = panel.querySelector('[data-role="line-note"]');

    let codePanel = null;
    let sceneState = null;

    const player = createPlayer({
      controlsContainer: panel.querySelector('[data-role="controls"]'),
      explainContainer: panel.querySelector('[data-role="explain"]'),
      predictContainer: panel.querySelector('[data-role="predict"]'),
      onFrameChange: (frame) => {
        if (!frame) return;
        if (codePanel) codePanel.renderFrame(frame);
        if (svgEl) {
          try {
            renderVisual(svgEl, frame.visual || {});
            svgEl.setAttribute("aria-label", frame.title || scene.ariaLabel || "算法分步动画舞台");
          } catch (error) {
            console.warn("[hot100-runner] 可视化渲染失败：", error);
          }
        }
        if (frameNotesEl) frameNotesEl.textContent = buildFrameNote(scene, frame);
        if (lineNoteEl) lineNoteEl.textContent = "悬停或点击代码行，查看逐行注释。";
        highlightFigureForFrame(scene, frame);
      },
    });

    codePanel = createCodePanel({
      codeContainer: panel.querySelector('[data-role="code"]'),
      varsContainer: panel.querySelector('[data-role="vars"]'),
      onLanguageChange: (lang) => dispatchLanguage(lang),
    });
    codePanel.setCode(scene.code || { py: "", js: "" });
    codePanels.push(codePanel);

    sceneState = {
      scene,
      panel,
      player,
      codePanel,
      inputEl,
      errorEl,
      initialized: false,
      updatePresetChips(activePreset) {
        presetEls.forEach((chip, chipIndex) => {
          chip.classList.toggle("is-active", chipIndex === activePreset);
        });
      },
      showError(message) {
        if (!errorEl) return;
        errorEl.textContent = String(message || "输入格式不正确。");
        errorEl.classList.add("is-visible");
      },
      hideError() {
        if (!errorEl) return;
        errorEl.textContent = "";
        errorEl.classList.remove("is-visible");
      },
    };

    if (runBtn) {
      runBtn.addEventListener("click", () => {
        applySceneInput(sceneState, inputEl ? inputEl.value : "", -1);
      });
    }

    if (inputEl) {
      inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applySceneInput(sceneState, inputEl.value, -1);
        }
      });
    }

    presetEls.forEach((chip) => {
      chip.addEventListener("click", () => {
        const presetIndex = Number(chip.getAttribute("data-preset-index"));
        const presets = asArray(scene.presets);
        const raw = getPresetRaw(presets[presetIndex]);
        if (inputEl) inputEl.value = raw;
        applySceneInput(sceneState, raw, presetIndex);
      });
    });

    sceneStates.push(sceneState);
  });

  /* ---------- 交互图挂载 + 跳帧事件 ---------- */
  root.querySelectorAll("[data-figure-index]").forEach((slot) => {
    const index = Number(slot.getAttribute("data-figure-index"));
    const config = figures[index];
    if (!config || typeof config !== "object") {
      slot.innerHTML = '<div class="empty-state">暂无交互图解配置。</div>';
      return;
    }

    try {
      const api = mountInteractiveFigure(slot, config, {});
      figureApis.push({ config, api, element: slot });
      slot.addEventListener("algo:hot100-jumpframe", handleJumpFrame);
    } catch (error) {
      slot.innerHTML = '<div class="empty-state">交互图解加载失败，请刷新重试。</div>';
      console.warn("[hot100-runner] 交互图挂载失败：", error);
    }
  });

  /* ---------- 代码行注释（事件委托，语言切换后仍有效） ---------- */
  function getLineNote(scene, lineNo) {
    const notes = scene ? scene.lineNotes : null;
    if (!notes) return "";
    if (Array.isArray(notes)) return toText(notes[lineNo - 1]);
    if (typeof notes === "object") {
      const value =
        notes[lineNo] !== undefined ? notes[lineNo] : notes[String(lineNo)];
      return toText(value);
    }
    return "";
  }

  function showLineNote(lineEl) {
    if (!lineEl) return;
    const panel = lineEl.closest(".hot100-scene-panel");
    if (!panel) return;
    const index = Number(panel.getAttribute("data-scene-index"));
    const state = sceneStates[index];
    const noteEl = panel.querySelector('[data-role="line-note"]');
    if (!state || !noteEl) return;
    const lineNo = Number(lineEl.getAttribute("data-line"));
    const note = getLineNote(state.scene, lineNo);
    noteEl.textContent = note
      ? `第 ${lineNo} 行：${note}`
      : `第 ${lineNo} 行暂无注释，可结合当前帧变量理解。`;
  }

  root.addEventListener("mouseover", (event) => {
    const target = event.target instanceof Element ? event.target.closest(".code-line[data-line]") : null;
    if (target && root.contains(target)) showLineNote(target);
  });

  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest(".code-line[data-line]") : null;
    if (target && root.contains(target)) showLineNote(target);
  });

  /* ---------- 自测（mountQuiz；成绩写 Hot 100 Key） ---------- */
  const quizSlot = root.querySelector('[data-role="quiz-slot"]');
  let quizApi = null;

  function syncQuizResult() {
    if (!quizSlot) return;
    const items = Array.from(quizSlot.querySelectorAll(".quiz-item"));
    const total = items.length;
    if (!total) return;

    const answered = items.filter(
      (item) => item.classList.contains("is-correct") || item.classList.contains("is-wrong")
    ).length;
    if (answered < total) return;

    const score = items.filter((item) => item.classList.contains("is-correct")).length;
    const signature = `${score}/${total}`;
    if (signature === lastQuizSignature) return;
    lastQuizSignature = signature;

    saveProblemQuizResult(problem.id, score, total);
    refreshQuizNote();
    updateProgress();
    refreshStatusUi();
  }

  if (quizSlot) {
    try {
      /* topicId 传空串：mountQuiz 的旧专题存储 API 会安全返回 null，
         真正的 Hot 100 成绩由 syncQuizResult 写入 hot100-storage.js。 */
      quizApi = mountQuiz(quizSlot, {
        topicId: "",
        questions: asArray(data.quiz).filter((question) => question && typeof question === "object"),
        onStatusChange: syncQuizResult,
      });

      /* 旧组件的“标记本专题已完成”按钮不适用于逐题页，移除後由板块 10 统一打卡。 */
      const legacyMarkButton = quizSlot.querySelector('[data-role="mark-complete"]');
      if (legacyMarkButton) legacyMarkButton.remove();
    } catch (error) {
      quizSlot.innerHTML = '<div class="empty-state">自测组件加载失败，请刷新页面重试。</div>';
      console.warn("[hot100-runner] 自测挂载失败：", error);
    }
  }

  /* ---------- 完成打卡 / 对比动画入口 ---------- */
  root.querySelectorAll('[data-role="mark-complete"]').forEach((button) => {
    button.addEventListener("click", toggleCompletion);
  });

  root.querySelectorAll("[data-jump-scene-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.getAttribute("data-jump-scene-index"));
      activateScene(index, { historyMode: "push" });
      const lab = root.querySelector("#hot100-lab");
      if (lab) {
        try {
          lab.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
          lab.scrollIntoView();
        }
      }
    });
  });

  root.querySelectorAll(".hot100-scenario-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const index = Number(tab.getAttribute("data-scene-index"));
      if (index === activeSceneIndex) return;
      activateScene(index, { historyMode: "push" });
    });
  });

  /* ---------- 浏览器前进 / 后退 ---------- */
  function handlePopState() {
    if (!sceneStates.length) return;
    const params = readSearchParams();
    if (!params) return;
    if (params.get("id") !== problem.id) return;

    const requested = params.get("scene");
    let index = requested ? findSceneIndex(requested) : findSceneIndexByKind(scenes, "trace");
    if (index < 0) {
      index = findSceneIndexByKind(scenes, "trace");
      if (index < 0) index = 0;
      const state = sceneStates[index];
      if (state && state.scene.id) updateSceneUrl(state.scene.id, "replace");
    }
    activateScene(index, { historyMode: false });
  }

  window.addEventListener("popstate", handlePopState);

  /* ---------- 初始场景 ---------- */
  if (sceneStates.length) {
    const safeIndex =
      Number.isInteger(initialSceneIndex) && initialSceneIndex >= 0 && initialSceneIndex < sceneStates.length
        ? initialSceneIndex
        : 0;
    const state = activateScene(safeIndex, { record: true });

    if (initialSceneUnknown && state && state.scene.id) {
      updateSceneUrl(state.scene.id, "replace");
    }
  } else {
    refreshStatusUi();
  }

  refreshStatusUi();
  if (quizApi) {
    /* 保留引用，避免后续需要重做或刷新状态时被垃圾回收误解。 */
    context.quizApi = quizApi;
  }
}

/* --------------------------------------------------------------------------
   页面启动
   -------------------------------------------------------------------------- */

/** 解析初始场景：未知场景回退主 trace。 */
function resolveInitialScene(scenes) {
  const mainIndex = findSceneIndexByKind(scenes, "trace");
  const fallbackIndex = mainIndex >= 0 ? mainIndex : scenes.length ? 0 : -1;
  const params = readSearchParams();
  const requested = params ? params.get("scene") : null;

  if (requested) {
    const index = scenes.findIndex((scene) => scene && String(scene.id) === requested);
    if (index >= 0) return { index, unknown: false };
    return { index: fallbackIndex, unknown: true };
  }

  return { index: fallbackIndex, unknown: false };
}

/** 加载并渲染一个合法题目。 */
async function mountValidProblem(problem, attemptToken) {
  const adjacent = getAdjacentHot100Problems(problem.id) || { prev: null, next: null };

  const layout = initPageLayout({
    ...baseLayoutOptions(),
    pageTitle: `Hot 100 · LC ${problem.number} ${problem.title}`,
    activeNavId: problem.id,
    breadcrumbs: [
      { label: "Hot 100", href: "index.html" },
      { label: `LC ${problem.number} · ${problem.title}` },
    ],
    sidebarScrollToActive: true,
  });

  const mainEl = layout && layout.mainEl;
  if (!mainEl) {
    throw new Error("未找到 #page-main，无法挂载逐题内容。");
  }

  renderLoading(mainEl);

  const loaded = await loadProblemModule(problem.id);
  if (attemptToken.cancelled) return;

  if (loaded.error) {
    renderLoadState(mainEl, problem, {
      title: "题目内容加载失败",
      message: "题库清单或内容模块暂时不可用，可以重试；如果刚新增题目，请确认 manifest 已注册。",
      detail: loaded.error,
      retry: true,
    });
    const retryButton = mainEl.querySelector('[data-role="retry-load"]');
    if (retryButton) {
      retryButton.addEventListener("click", () => retryLoad(problem, mainEl));
    }
    return;
  }

  if (loaded.missing) {
    renderLoadState(mainEl, problem, {
      title: "本题内容正在建设中",
      message:
        "题目已收录在 Hot 100 清单中，但 manifest 还没有注册内容模块。完成对应数据模块后，把加载器加入 manifest 即可。",
      retry: true,
    });
    const retryButton = mainEl.querySelector('[data-role="retry-load"]');
    if (retryButton) {
      retryButton.addEventListener("click", () => retryLoad(problem, mainEl));
    }
    return;
  }

  const data = loaded.data;
  const figures = asArray(data.figures).filter((figure) => figure && typeof figure === "object");
  const scenes = asArray(data.scenes).filter((scene) => scene && typeof scene === "object");
  const initial = resolveInitialScene(scenes);

  clearPageContent(mainEl);

  let rootHtml;
  try {
    rootHtml = renderPageHtml(data, problem, adjacent, figures, scenes, initial.index);
  } catch (error) {
    renderLoadState(mainEl, problem, {
      title: "题目页面渲染失败",
      message: "内容数据结构异常，已保护页面不崩溃，可以重试或返回题库。",
      detail: error && error.message ? error.message : error,
      retry: true,
    });
    const retryButton = mainEl.querySelector('[data-role="retry-load"]');
    if (retryButton) {
      retryButton.addEventListener("click", () => retryLoad(problem, mainEl));
    }
    return;
  }

  mainEl.insertAdjacentHTML("beforeend", rootHtml);

  try {
    wirePage({
      mainEl,
      data,
      problem,
      adjacent,
      figures,
      scenes,
      initialSceneIndex: initial.index,
      initialSceneUnknown: initial.unknown,
      updateProgress: layout && typeof layout.updateProgress === "function" ? layout.updateProgress : null,
    });
  } catch (error) {
    clearPageContent(mainEl);
    renderLoadState(mainEl, problem, {
      title: "题目交互初始化失败",
      message: "播放器或图解初始化时出现异常，页面已安全回退。",
      detail: error && error.message ? error.message : error,
      retry: true,
    });
    const retryButton = mainEl.querySelector('[data-role="retry-load"]');
    if (retryButton) {
      retryButton.addEventListener("click", () => retryLoad(problem, mainEl));
    }
  }
}

/** 局部重试：保留顶栏与面包屑，只重新加载内容。 */
function retryLoad(problem, mainEl) {
  renderLoading(mainEl);
  const token = { cancelled: false };
  mountValidProblem(problem, token).catch((error) => {
    renderLoadState(mainEl, problem, {
      title: "重新加载失败",
      message: "可以再次重试，或返回题库选择其他题目。",
      detail: error && error.message ? error.message : error,
      retry: true,
    });
    const retryButton = mainEl.querySelector('[data-role="retry-load"]');
    if (retryButton) {
      retryButton.addEventListener("click", () => retryLoad(problem, mainEl));
    }
  });
}

/** 非法 ID 的独立页面。 */
function mountInvalidProblem(rawId) {
  const layout = initPageLayout({
    ...baseLayoutOptions(),
    pageTitle: "Hot 100 · 题目未找到",
    activeNavId: null,
    breadcrumbs: [
      { label: "Hot 100", href: "index.html" },
      { label: "题目未找到" },
    ],
    sidebarScrollToActive: false,
  });

  const mainEl = layout && layout.mainEl;
  if (!mainEl) {
    throw new Error("未找到 #page-main，无法显示错误页。");
  }
  renderInvalidIdPage(mainEl, rawId);
}

/** 兜底错误：极早期异常也能看到返回入口。 */
function renderFatalError(error) {
  const shell = document.getElementById("app-shell") || document.body;
  if (!shell) return;
  const message = error && error.message ? error.message : toText(error);
  shell.insertAdjacentHTML(
    "beforeend",
    `<main class="page-content" style="padding:40px 20px;">
      <div class="hot100-page">
        <section class="hot100-section">
          <h2 class="hot100-section-title">页面加载失败</h2>
          <p class="hot100-section-desc">${escapeHtml(truncateText(message))}</p>
          ${backActionsHtml()}
        </section>
      </div>
    </main>`
  );
}

/**
 * 挂载 Hot 100 逐题页（problem.html 调用）。
 * @returns {Promise<void>}
 */
export async function mountHot100ProblemPage() {
  try {
    const params = readSearchParams();
    const rawId = params ? params.get("id") : null;

    let problem = null;
    let invalidId = "";

    if (rawId === null || rawId === "") {
      const lastId = getLastVisitedProblemId();
      const fallbackId = ID_PATTERN.test(lastId || "") && getHot100ById(lastId) ? lastId : DEFAULT_PROBLEM_ID;
      problem = getHot100ById(fallbackId);
      if (problem) replaceIdInUrl(problem.id);
    } else if (!ID_PATTERN.test(rawId) || !getHot100ById(rawId)) {
      invalidId = rawId;
    } else {
      problem = getHot100ById(rawId);
    }

    if (invalidId) {
      mountInvalidProblem(invalidId);
      return;
    }

    if (!problem) {
      mountInvalidProblem(rawId || "");
      return;
    }

    try {
      document.title = `LC ${problem.number}. ${problem.title} - Hot 100 - 算法重学指南`;
    } catch (error) {
      /* 忽略 document.title 不可用 */
    }

    await mountValidProblem(problem, { cancelled: false });
  } catch (error) {
    console.error("[hot100-runner] 页面挂载失败：", error);
    renderFatalError(error);
  }
}

export default mountHot100ProblemPage;

