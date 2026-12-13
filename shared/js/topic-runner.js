/* ==========================================================================
   topic-runner.js — 专题页统一挂载引擎
   依赖：layout.js / catalog.js / storage.js / diagram.js / player.js /
        code-panel.js / quiz.js / visualizers/index.js
   注意：initPageLayout 已经在 #page-main 头部写入面包屑，
        因此本文件只使用 insertAdjacentHTML("beforeend", ...) 追加内容，
        绝不覆写 mainEl.innerHTML。
   ========================================================================== */

import { initPageLayout } from "./layout.js";
import { getAdjacentTopics } from "./catalog.js";
import {
  getState,
  getTopicProgress,
  markTopicStatus,
  recordLessonVisit,
} from "./storage.js";
import { mountDiagram } from "./diagram.js";
import { createPlayer } from "./player.js";
import { createCodePanel } from "./code-panel.js";
import { mountQuiz } from "./quiz.js";
import { renderVisual } from "./visualizers/index.js";

const STATUS_LABEL = {
  "not-started": "未开始",
  "in-progress": "学习中",
  completed: "已完成",
};

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * 转义插入 HTML / 属性的纯文本。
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

/** 把数组 / 任意值安全转成展示文本。 */
function toText(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.filter((item) => item !== null && item !== undefined).join("、");
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch (error) {
      return String(value);
    }
  }
  return String(value);
}

/** 预设用例的原始输入字符串。 */
function getPresetRaw(preset) {
  if (typeof preset === "string" || typeof preset === "number") return String(preset);
  if (!preset || typeof preset !== "object") return "";
  const raw = pick(preset, ["value", "input", "raw", "data"], "");
  return toText(raw);
}

/** 预设用例按钮文案。 */
function getPresetLabel(preset) {
  if (preset && typeof preset === "object") {
    const label = pick(preset, ["label", "name", "title"], "");
    if (label) return toText(label);
  }
  const raw = getPresetRaw(preset);
  return raw.length > 28 ? `${raw.slice(0, 26)}…` : raw || "示例";
}

/** 输入提示文案。 */
function getInputHintText(lesson) {
  const hint = lesson ? lesson.inputHint : null;
  if (typeof hint === "string") return hint;
  if (hint && typeof hint === "object") {
    return toText(pick(hint, ["hint", "description", "text", "example", "placeholder"], ""));
  }
  return "";
}

/** 输入框 placeholder。 */
function getInputPlaceholder(lesson) {
  const hint = lesson ? lesson.inputHint : null;
  if (typeof hint === "string") return hint;
  if (hint && typeof hint === "object") {
    return toText(pick(hint, ["placeholder", "example", "hint", "description"], "输入测试数据"));
  }
  return "输入测试数据";
}

/** 首次进入课时时尝试使用的输入。 */
function getInitialRaw(lesson) {
  const presets = Array.isArray(lesson && lesson.presets) ? lesson.presets : [];
  if (presets.length) return getPresetRaw(presets[0]);

  const hint = lesson ? lesson.inputHint : null;
  if (hint && typeof hint === "object") {
    const value = pick(hint, ["defaultValue", "default", "example"], null);
    if (value !== null) return toText(value);
  }
  return "";
}

/** 暴力痛点 vs 优化直觉（数据可能自带 .compare-grid，避免重复包裹）。 */
function renderCompareHtml(html) {
  const content = String(html || "").trim();
  if (!content) return '<p class="text-muted">暂无对比内容。</p>';
  if (/compare-grid/i.test(content)) return content;
  return `<div class="compare-grid">${content}</div>`;
}

/** 单个踩坑卡片。 */
function renderPitfallCard(item, index) {
  const data = item && typeof item === "object" ? item : { title: String(item || "") };
  const interview = data.interview && typeof data.interview === "object" ? data.interview : {};
  const qa = data.qa && typeof data.qa === "object" ? data.qa : {};

  const title = toText(pick(data, ["title", "name", "topic"], `踩坑点 ${index + 1}`));
  const badHtml = toText(
    pick(data, ["badHtml", "bad", "wrong", "mistake", "badText", "wrongText", "badDescription"], "")
  ) || toText(pick(data, ["description", "detail", "summary"], ""));
  const goodHtml = toText(
    pick(data, ["goodHtml", "good", "correct", "fix", "goodText", "fixText", "goodDescription"], "")
  );
  const badCode = toText(pick(data, ["badCode", "wrongCode", "mistakeCode"], ""));
  const goodCode = toText(pick(data, ["goodCode", "correctCode", "fixCode"], ""));

  const question = toText(
    pick(data, ["question", "interviewQuestion", "q"], interview.question || qa.question || "")
  );
  const answer = toText(
    pick(data, ["answer", "interviewAnswer", "a"], interview.answer || qa.answer || "")
  );

  return `
    <div class="pitfall-card">
      <div class="pitfall-head">
        <span class="pitfall-index">#${index + 1}</span>
        <span class="pitfall-title">${escapeHtml(title)}</span>
      </div>
      <div class="pitfall-grid">
        <div class="pitfall-bad">
          <div class="pitfall-block-title">✗ 常见错误写法</div>
          <div>${badHtml || "请补充错误示例。"}</div>
          ${badCode ? `<pre class="pitfall-code">${escapeHtml(badCode)}</pre>` : ""}
        </div>
        <div class="pitfall-good">
          <div class="pitfall-block-title">✓ 正确写法 / 修复思路</div>
          <div>${goodHtml || "请补充正确示例。"}</div>
          ${goodCode ? `<pre class="pitfall-code">${escapeHtml(goodCode)}</pre>` : ""}
        </div>
      </div>
      ${
        question
          ? `<div class="interview-q">
              <div class="interview-q-title"><span class="interview-q-tag">追问</span><span>${escapeHtml(
                question
              )}</span></div>
              <div class="interview-a">${answer || "结合上面的错误与修复思路作答即可。"}</div>
            </div>`
          : ""
      }
    </div>
  `;
}

/** 板块 6：踩坑与面试追问。 */
function renderPitfalls(pitfalls) {
  const list = Array.isArray(pitfalls) ? pitfalls.filter(Boolean) : [];
  if (!list.length) return '<p class="text-muted">暂无踩坑数据。</p>';
  return `<div class="pitfall-list">${list.map(renderPitfallCard).join("")}</div>`;
}

/** 迅查表单元格里的关键词标签。 */
function renderSignalWords(value) {
  let words = [];
  if (Array.isArray(value)) words = value;
  else if (typeof value === "string" && value.trim()) words = value.split(/[,，、;；]+/);

  words = words.map((word) => toText(word).trim()).filter(Boolean);
  if (!words.length) return '<span class="text-muted">—</span>';
  return `<div class="signal-words">${words
    .map((word) => `<span class="topic-tag">${escapeHtml(word)}</span>`)
    .join("")}</div>`;
}

/** 板块 7：复杂度与适用场景速查表。 */
function renderCheatsheet(rows) {
  const list = Array.isArray(rows) ? rows.filter(Boolean) : [];
  if (!list.length) return '<p class="text-muted">暂无速查数据。</p>';

  const body = list
    .map((row) => {
      const data = row && typeof row === "object" ? row : { name: row };
      const name = toText(pick(data, ["name", "title", "scenario", "algorithm", "item"], "—"));
      const time = toText(
        pick(data, ["time", "timeComplexity", "complexity", "averageTime", "avg"], "—")
      );
      const space = toText(pick(data, ["space", "spaceComplexity", "memory"], "—"));

      let note = toText(
        pick(data, ["note", "stability", "stabilityNote", "prerequisite", "prerequisites", "condition", "requirement"], "")
      );
      if (!note && typeof data.stable === "boolean") {
        note = data.stable ? "稳定" : "不稳定";
      }

      const signals = pick(data, ["signals", "signalWords", "keywords", "tags"], "");

      return `<tr>
        <td>${escapeHtml(name)}</td>
        <td class="mono">${escapeHtml(time)}</td>
        <td class="mono">${escapeHtml(space)}</td>
        <td>${escapeHtml(note || "—")}</td>
        <td>${renderSignalWords(signals)}</td>
      </tr>`;
    })
    .join("");

  return `
    <div class="cheatsheet-wrap">
      <table class="cheatsheet-table">
        <thead>
          <tr>
            <th>算法 / 场景</th>
            <th>时间复杂度</th>
            <th>空间复杂度</th>
            <th>稳定性 / 前提</th>
            <th>信号词（一眼认出题型）</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
}

/** 单个课时面板骨架。 */
function renderLessonPanel(lesson, index, isActive) {
  const presets = Array.isArray(lesson.presets) ? lesson.presets : [];
  const presetChips = presets.length
    ? `<div class="preset-chips" data-role="presets">
        <span class="preset-chips-label">预设用例：</span>
        ${presets
          .map(
            (preset, presetIndex) =>
              `<button type="button" class="preset-chip" data-preset-index="${presetIndex}" title="${escapeHtml(
                getPresetRaw(preset)
              )}">${escapeHtml(getPresetLabel(preset))}</button>`
          )
          .join("")}
      </div>`
    : "";

  const hintText = getInputHintText(lesson);
  const placeholder = getInputPlaceholder(lesson);

  return `
    <div class="lesson-panel${isActive ? " is-active" : ""}" id="lesson-panel-${index}" role="tabpanel" aria-labelledby="lesson-tab-${index}" data-lesson-index="${index}">
      <div class="lesson-summary">${lesson.problemSummary || "本课时暂无题目说明。"}</div>
      ${presetChips}
      <div class="input-bar">
        <div class="input-field">
          <input type="text" class="input" data-role="input" placeholder="${escapeHtml(
            placeholder
          )}" aria-label="自定义输入" autocomplete="off" spellcheck="false" />
        </div>
        <button type="button" class="btn btn-primary" data-role="run-input">运行 / 应用</button>
        <div class="input-hint" data-role="input-hint">${escapeHtml(
          hintText || "可直接点击上方预设用例，或输入自定义数据后运行。"
        )}</div>
        <div class="input-error" data-role="input-error" role="alert"></div>
      </div>
      <div class="lab-grid">
        <div class="lab-left">
          <div class="viz-stage">
            <svg class="viz-svg" viewBox="0 0 760 360" role="img" aria-label="算法分步动画舞台"></svg>
          </div>
          <div data-role="controls"></div>
          <div data-role="explain"></div>
          <div data-role="predict"></div>
        </div>
        <div class="lab-right">
          <div data-role="vars"></div>
          <div data-role="code"></div>
        </div>
      </div>
    </div>
  `;
}

/** 板块 4 & 5：算法动画实验室。 */
function renderLabSection(lessons, initialIndex) {
  const list = Array.isArray(lessons) ? lessons.filter(Boolean) : [];

  if (!list.length) {
    return `
      <section class="lesson-section" id="lab">
        <div class="section-header">
          <span class="section-num" style="width:auto;min-width:30px;padding:0 7px;font-size:0.7rem;">04·05</span>
          <div class="section-heading">
            <h2 class="section-title">算法动画实验室</h2>
            <p class="section-desc">板块 4 &amp; 5：多课时 Tab、分步动画、双语代码与变量监视。</p>
          </div>
        </div>
        <div class="section-body"><div class="empty-state">本专题暂无动画课时。</div></div>
      </section>`;
  }

  const tabs = list
    .map(
      (lesson, index) =>
        `<button type="button" class="lesson-tab${index === initialIndex ? " is-active" : ""}" id="lesson-tab-${index}" role="tab" aria-selected="${
          index === initialIndex ? "true" : "false"
        }" aria-controls="lesson-panel-${index}" data-lesson-index="${index}">${escapeHtml(
          lesson.title || `课时 ${index + 1}`
        )}</button>`
    )
    .join("");

  const panels = list.map((lesson, index) => renderLessonPanel(lesson, index, index === initialIndex)).join("");

  return `
    <section class="lesson-section" id="lab">
      <div class="section-header">
        <span class="section-num" style="width:auto;min-width:30px;padding:0 7px;font-size:0.7rem;">04·05</span>
        <div class="section-heading">
          <h2 class="section-title">算法动画实验室</h2>
          <p class="section-desc">板块 4 &amp; 5：${list.length} 个核心课时 · 预设/自定义输入 · 分步动画 · Python / JS 同步高亮 · 变量监视 · 预测下一步。</p>
        </div>
      </div>
      <div class="section-body">
        <div class="lesson-tabs" role="tablist" aria-label="算法课时切换">${tabs}</div>
        <div class="lesson-panels">${panels}</div>
      </div>
    </section>
  `;
}

/**
 * 挂载整个专题页。
 * @param {Object} topicData
 */
export function mountTopicPage(topicData) {
  if (!topicData || typeof topicData !== "object" || !topicData.id) {
    console.error("[topic-runner] 无效的 topicData，无法挂载专题页。");
    return;
  }

  const lessons = Array.isArray(topicData.lessons) ? topicData.lessons.filter(Boolean) : [];
  const codePanels = [];
  const initialLang = getState().codeLang === "js" ? "js" : "py";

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

  /* ---------- 页面骨架（保留 layout.js 写入的面包屑） ---------- */
  const layout = initPageLayout({
    activeTopicId: topicData.id,
    basePath: "..",
    showSidebar: true,
    pageTitle: topicData.title,
    onLangChange: (lang) => applyLanguage(lang),
  });

  const mainEl = layout && layout.mainEl;
  const updateProgress = layout && typeof layout.updateProgress === "function" ? layout.updateProgress : () => {};

  if (!mainEl) {
    console.error("[topic-runner] 未找到 #page-main，无法挂载专题内容。");
    return;
  }

  const adjacent = getAdjacentTopics(topicData.id) || { prev: null, next: null };
  const progress = getTopicProgress(topicData.id);

  let initialIndex = 0;
  try {
    const requested = new URL(window.location.href).searchParams.get("lesson");
    const found = lessons.findIndex((lesson) => lesson.id === requested);
    if (found >= 0) initialIndex = found;
  } catch (error) {
    initialIndex = 0;
  }

  const level = topicData.level || "基础";
  const prevLink = adjacent.prev
    ? `<a class="btn" href="../${escapeHtml(adjacent.prev.href)}">← 上一专题：${escapeHtml(
        adjacent.prev.title
      )}</a>`
    : '<span class="text-muted">已是第一个专题</span>';
  const nextLink = adjacent.next
    ? `<a class="btn btn-primary" href="../${escapeHtml(adjacent.next.href)}">下一专题：${escapeHtml(
        adjacent.next.title
      )} →</a>`
    : '<span class="text-muted">已是最后一个专题</span>';

  const rootHtml = `
    <div id="topic-root">
      <header class="lesson-page-header">
        <h1 class="lesson-page-title">
          <span>${escapeHtml(topicData.title || "未命名专题")}</span>
          <span class="badge" data-level="${escapeHtml(level)}">${escapeHtml(level)}</span>
        </h1>
        <p class="lesson-page-subtitle">${escapeHtml(topicData.subtitle || "")}</p>
        <div class="lesson-page-meta">
          <span class="meta-item">⏱ 预计 ${escapeHtml(topicData.estimatedTime || "—")}</span>
          <span class="meta-item">📚 ${lessons.length} 个动画课时</span>
          <span class="meta-item">🧭 第 ${Number(topicData.order) || 0} / 16 专题</span>
          <span class="badge badge-status-${progress.status}" data-role="topic-status">${STATUS_LABEL[progress.status] || "未开始"}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-role="mark-status">标记本专题已完成</button>
        </div>
      </header>

      <section class="lesson-section" id="analogy">
        <div class="section-header">
          <span class="section-num">01</span>
          <div class="section-heading">
            <h2 class="section-title">生活类比开篇</h2>
            <p class="section-desc">先用一个日常场景建立直觉，再进入代码细节。</p>
          </div>
        </div>
        <div class="section-body">
          <div class="analogy-box">
            <div class="analogy-emoji" aria-hidden="true">💡</div>
            <div class="analogy-text">${topicData.analogyHtml || "本专题暂无类比内容。"}</div>
          </div>
        </div>
      </section>

      <section class="lesson-section" id="compare">
        <div class="section-header">
          <span class="section-num">02</span>
          <div class="section-heading">
            <h2 class="section-title">暴力解痛点 vs 优化直觉</h2>
            <p class="section-desc">先看清暴力解法把时间浪费在哪里，再理解优化消除了什么冗余。</p>
          </div>
        </div>
        <div class="section-body">${renderCompareHtml(topicData.bruteVsOptimalHtml)}</div>
      </section>

      <section class="lesson-section" id="diagram">
        <div class="section-header">
          <span class="section-num">03</span>
          <div class="section-heading">
            <h2 class="section-title">交互式原理图解</h2>
            <p class="section-desc">点击图形中的热点、切换不同视角，把关键规则看明白。</p>
          </div>
        </div>
        <div class="section-body" data-role="diagram-slot"></div>
      </section>

      ${renderLabSection(lessons, initialIndex)}

      <section class="lesson-section" id="pitfalls">
        <div class="section-header">
          <span class="section-num">06</span>
          <div class="section-heading">
            <h2 class="section-title">常见踩坑与面试追问</h2>
            <p class="section-desc">对照错误写法与正确写法，提前准备面试官的高频追问。</p>
          </div>
        </div>
        <div class="section-body">${renderPitfalls(topicData.pitfalls)}</div>
      </section>

      <section class="lesson-section" id="cheatsheet">
        <div class="section-header">
          <span class="section-num">07</span>
          <div class="section-heading">
            <h2 class="section-title">复杂度与适用场景速查表</h2>
            <p class="section-desc">用时间复杂度、空间复杂度、前提条件与信号词快速定位题型。</p>
          </div>
        </div>
        <div class="section-body">${renderCheatsheet(topicData.cheatsheet)}</div>
      </section>

      <section class="lesson-section" id="quiz">
        <div class="section-header">
          <span class="section-num">08</span>
          <div class="section-heading">
            <h2 class="section-title">课后交互自测 + 完成打卡</h2>
            <p class="section-desc">点击选项立即判题并展开解析；全部答完后自动保存成绩。</p>
          </div>
        </div>
        <div class="section-body" data-role="quiz-slot"></div>
      </section>

      <nav class="lesson-pager" aria-label="专题翻页导航">
        ${prevLink}
        ${nextLink}
      </nav>
    </div>
  `;

  mainEl.insertAdjacentHTML("beforeend", rootHtml);
  const root = mainEl.querySelector("#topic-root");
  if (!root) return;

  /* ---------- 头部状态与一键打卡 ---------- */
  const statusBadge = root.querySelector('[data-role="topic-status"]');
  const markStatusBtn = root.querySelector('[data-role="mark-status"]');
  let quizApi = null;

  function refreshMarkStatus() {
    const current = getTopicProgress(topicData.id);
    if (statusBadge) {
      statusBadge.textContent = STATUS_LABEL[current.status] || "未开始";
      statusBadge.className = `badge badge-status-${current.status}`;
    }
    if (markStatusBtn) {
      markStatusBtn.textContent =
        current.status === "completed" ? "取消完成标记" : "标记本专题已完成";
    }
    if (quizApi && typeof quizApi.refreshMarkButton === "function") {
      quizApi.refreshMarkButton();
    }
  }

  if (markStatusBtn) {
    markStatusBtn.addEventListener("click", () => {
      const current = getTopicProgress(topicData.id).status;
      markTopicStatus(topicData.id, current === "completed" ? "in-progress" : "completed");
      refreshMarkStatus();
      updateProgress();
    });
  }

  /* ---------- 板块 3：交互式图解 ---------- */
  const diagramSlot = root.querySelector('[data-role="diagram-slot"]');
  if (diagramSlot) {
    if (topicData.diagram && Array.isArray(topicData.diagram.modes) && topicData.diagram.modes.length) {
      mountDiagram(diagramSlot, topicData.diagram);
    } else {
      diagramSlot.innerHTML = '<div class="empty-state">本专题暂无交互图解。</div>';
    }
  }

  /* ---------- 板块 4 & 5：动画实验室 ---------- */
  const tabs = Array.from(root.querySelectorAll(".lesson-tab"));
  const panels = Array.from(root.querySelectorAll(".lesson-panel"));
  const lessonStates = [];
  let activeLessonIndex = -1;

  /**
   * 生成并应用一次输入。
   * @returns {boolean} 是否成功
   */
  function applyLessonInput(state, raw, presetIndex) {
    const lesson = state.lesson;

    if (!lesson || typeof lesson.parseInput !== "function") {
      state.showError("该课时缺少 parseInput 解析器，暂时无法运行。");
      return false;
    }

    let parsed;
    try {
      parsed = lesson.parseInput(raw);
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

    if (typeof lesson.generateSteps !== "function") {
      state.showError("该课时缺少 generateSteps 生成器，暂时无法播放。");
      return false;
    }

    let frames;
    try {
      frames = lesson.generateSteps(parsedData);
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

  function ensureLessonInitialized(state) {
    if (!state || state.initialized) return;
    state.initialized = true;

    const raw = getInitialRaw(state.lesson);
    if (state.inputEl && raw !== null) state.inputEl.value = raw;
    applyLessonInput(state, raw || "", state.lesson.presets && state.lesson.presets.length ? 0 : -1);
  }

  function updateLessonUrl(lessonId) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lesson", lessonId);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    } catch (error) {
      /* 忽略地址栏不可用等异常 */
    }
  }

  function activateLesson(index, options = {}) {
    if (!Number.isInteger(index) || !lessonStates[index]) return;

    const changed = index !== activeLessonIndex;
    activeLessonIndex = index;

    tabs.forEach((tab, tabIndex) => {
      const isActive = tabIndex === index;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    panels.forEach((panel, panelIndex) => {
      panel.classList.toggle("is-active", panelIndex === index);
    });

    lessonStates.forEach((state, stateIndex) => {
      if (stateIndex !== index) state.player.pause();
    });

    const state = lessonStates[index];
    ensureLessonInitialized(state);

    if (options.updateUrl !== false) updateLessonUrl(state.lesson.id);

    recordLessonVisit(topicData.id, state.lesson.id);
    updateProgress();
    refreshMarkStatus();

    return changed;
  }

  lessons.forEach((lesson, index) => {
    const panel = panels[index];
    if (!panel) return;

    const svgEl = panel.querySelector("svg.viz-svg");
    const inputEl = panel.querySelector('[data-role="input"]');
    const errorEl = panel.querySelector('[data-role="input-error"]');
    const runBtn = panel.querySelector('[data-role="run-input"]');
    const presetEls = Array.from(panel.querySelectorAll(".preset-chip"));

    let codePanel = null;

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
            if (frame.title) svgEl.setAttribute("aria-label", frame.title);
          } catch (error) {
            console.warn("[topic-runner] 可视化渲染失败：", error);
          }
        }
      },
    });

    codePanel = createCodePanel({
      codeContainer: panel.querySelector('[data-role="code"]'),
      varsContainer: panel.querySelector('[data-role="vars"]'),
      onLanguageChange: (lang) => dispatchLanguage(lang),
    });
    codePanel.setCode(lesson.code || { py: "", js: "" });
    codePanel.setLanguage(initialLang);
    codePanels.push(codePanel);

    const state = {
      lesson,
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
        const raw = inputEl ? inputEl.value : "";
        applyLessonInput(state, raw, -1);
      });
    }

    if (inputEl) {
      inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applyLessonInput(state, inputEl.value, -1);
        }
      });
    }

    presetEls.forEach((chip) => {
      chip.addEventListener("click", () => {
        const presetIndex = Number(chip.getAttribute("data-preset-index"));
        const preset = Array.isArray(lesson.presets) ? lesson.presets[presetIndex] : null;
        const raw = getPresetRaw(preset);
        if (inputEl) inputEl.value = raw;
        applyLessonInput(state, raw, presetIndex);
      });
    });

    lessonStates.push(state);
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const index = Number(tab.getAttribute("data-lesson-index"));
      if (index === activeLessonIndex) return;
      activateLesson(index);
    });
  });

  if (lessonStates.length) {
    const safeInitialIndex = Math.min(Math.max(initialIndex, 0), lessonStates.length - 1);
    activateLesson(safeInitialIndex, { updateUrl: false });
  }

  syncLangButtons(initialLang);

  /* ---------- 板块 8：课后自测 ---------- */
  const quizSlot = root.querySelector('[data-role="quiz-slot"]');
  if (quizSlot) {
    quizApi = mountQuiz(quizSlot, {
      topicId: topicData.id,
      questions: Array.isArray(topicData.quiz) ? topicData.quiz : [],
      onStatusChange: () => {
        refreshMarkStatus();
        updateProgress();
      },
    });
  }

  refreshMarkStatus();
}
