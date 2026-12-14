/* ==========================================================================
   hot100-hub.js — LeetCode Hot 100 题库首页
   - Hero / 4 轮训练路线图 / 筛选栏 / 题目卡片网格 / 进度面板
   - 继续上次刷题、仅重置 Hot 100 进度、返回 16 专题首页
   - 只 import hot100-catalog.js 与 hot100-storage.js，绝不 import 100 个内容模块
   - 所有链接均为相对路径；筛选偏好写入 algo_hot100_state_v1.filters
   ========================================================================== */

import { initPageLayout } from "./layout.js";
import { HOT100_CATALOG, HOT100_CATEGORIES, HOT100_ROUNDS } from "./hot100-catalog.js";
import {
  getHot100State,
  getLastVisitedProblemId,
  resetHot100Progress,
  setHot100Filters,
} from "./hot100-storage.js";

const STATUS_LABEL = {
  "not-started": "未开始",
  "in-progress": "学习中",
  completed: "已完成",
};

const DIFFICULTIES = ["简单", "中等", "困难"];
const STATUSES = ["not-started", "in-progress", "completed"];
const EMPTY_FILTERS = { category: "", difficulty: "", status: "", query: "" };

const CATEGORY_TITLE = new Map(
  HOT100_CATEGORIES.map((category) => [category.id, category.title])
);

/* 主可视化器小图标：统一 24×24 线性 SVG path。 */
const VIZ_ICON_PATHS = {
  array: '<path d="M4 19V9M9 19V5M14 19v-7M19 19V8"/>',
  "linked-list":
    '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M8.5 12h6"/>',
  "stack-queue": '<path d="M5 18h14M7 14h10M9 10h6"/>',
  tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M11 7l-4 9M13 7l4 9"/>',
  graph:
    '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 8l3 8M16 8l-3 8M8.5 7h7"/>',
  "matrix-dp":
    '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>',
  "matrix-grid":
    '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16M15 4v16"/>',
  "hash-map":
    '<rect x="4" y="5" width="16" height="5" rx="1"/><rect x="4" y="14" width="16" height="5" rx="1"/><path d="M8 7.5h.01M8 16.5h.01"/>',
  "interval-timeline": '<path d="M4 8h10M8 12h12M5 16h9"/>',
  "hybrid-structure":
    '<rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/><path d="M11 12h2"/>',
  "line-chart": '<path d="M4 18l5-6 4 3 6-9"/>',
  "partition-search": '<path d="M4 12h16M12 6v12"/><path d="M4 6h6M14 18h6"/>',
  "complexity-chart": '<path d="M4 18l5-6 4 3 6-9"/>',
};

let mainEl = null;
let filters = { ...EMPTY_FILTERS };
let onlyUnfinished = false;

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * 转义插入 HTML 的文本。
 * @param {any} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value).replace(
    /[&<>"']/g,
    (char) => HTML_ESCAPES[char]
  );
}

/**
 * 读取某题状态；非法值回退为 not-started。
 * @param {Object} problems
 * @param {string} id
 * @returns {"not-started"|"in-progress"|"completed"}
 */
function statusOf(problems, id) {
  const entry = problems && typeof problems === "object" ? problems[id] : null;
  const status = entry && entry.status;
  return STATUS_LABEL[status] ? status : "not-started";
}

/**
 * 汇总 100 题进度。
 * @param {Object} problems
 * @returns {{ completed: number, inProgress: number, notStarted: number, total: number, percent: number }}
 */
function summarize(problems) {
  let completed = 0;
  let inProgress = 0;

  HOT100_CATALOG.forEach((problem) => {
    const status = statusOf(problems, problem.id);
    if (status === "completed") completed += 1;
    else if (status === "in-progress") inProgress += 1;
  });

  const total = HOT100_CATALOG.length;
  return {
    completed,
    inProgress,
    notStarted: total - completed - inProgress,
    total,
    percent: total ? Math.round((completed / total) * 100) : 0,
  };
}

/**
 * 从本地状态恢复筛选偏好并校验取值。
 */
function loadFilters() {
  const stored = getHot100State().filters || {};
  filters = {
    category: CATEGORY_TITLE.has(stored.category) ? stored.category : "",
    difficulty: DIFFICULTIES.includes(stored.difficulty) ? stored.difficulty : "",
    status: STATUSES.includes(stored.status) ? stored.status : "",
    query: typeof stored.query === "string" ? stored.query : "",
  };
}

/**
 * 把当前筛选偏好写回 algo_hot100_state_v1.filters。
 */
function persistFilters() {
  setHot100Filters(filters);
}

/**
 * 判断题目是否命中当前筛选。
 * @param {Object} problem
 * @param {Object} problems
 * @returns {boolean}
 */
function matchesFilters(problem, problems) {
  if (filters.category && problem.categoryId !== filters.category) return false;
  if (filters.difficulty && problem.difficulty !== filters.difficulty) return false;
  if (filters.status && statusOf(problems, problem.id) !== filters.status) return false;
  if (onlyUnfinished && statusOf(problems, problem.id) === "completed") return false;

  const query = filters.query.trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    problem.id,
    String(problem.number),
    `lc${String(problem.number).padStart(4, "0")}`,
    problem.title,
    problem.categoryId,
    CATEGORY_TITLE.get(problem.categoryId) || "",
    problem.roundId,
    problem.difficulty,
    problem.primaryVisualizer,
    ...problem.signals,
    ...problem.tags,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query);
}

/**
 * 主可视化器小图标。
 * @param {string} type
 * @returns {string}
 */
function vizIcon(type) {
  const path = VIZ_ICON_PATHS[type] || '<circle cx="12" cy="12" r="7"/>';
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

/* --------------------------------------------------------------------------
   Hero
   -------------------------------------------------------------------------- */

/**
 * @param {Object} problems
 * @returns {string}
 */
function heroMarkup(problems) {
  const summary = summarize(problems);
  const lastId = getLastVisitedProblemId();
  const last = lastId ? HOT100_CATALOG.find((problem) => problem.id === lastId) : null;
  const continueHref = last ? last.hrefHot : HOT100_CATALOG[0].hrefHot;
  const continueLabel = last ? `继续上次刷题 · LC ${last.number}` : "继续上次刷题";
  const continueTitle = last
    ? `上次刷到：LC ${last.number} ${last.title}`
    : "尚无刷题记录，从 LC 1 开始";

  return `<section class="hot100-hero" aria-labelledby="hot100-hero-title">
    <span class="hero-eyebrow">LeetCode Hot 100 · 100 道经典真题</span>
    <h1 class="hot100-hero-title" id="hot100-hero-title">100 道经典真题，按算法直觉重学一遍</h1>
    <p class="hot100-hero-subtitle">从哈希、双指针、滑动窗口到链表、二叉树、图论、回溯与动态规划：每道题配多段独立动画、可点击 / 可拖拽的 SVG 图解、Python + JS 双语代码、预测下一步与本地进度。纯静态、零依赖，离线也能学。</p>
    <div class="hot100-hero-actions">
      <a class="hot100-btn hot100-btn--primary" href="${escapeHtml(continueHref)}" title="${escapeHtml(continueTitle)}">${escapeHtml(continueLabel)}</a>
      <a class="hot100-btn" href="${escapeHtml(HOT100_CATALOG[0].hrefHot)}">从 LC 1 开始</a>
      <a class="hot100-btn" href="../index.html">返回 16 专题首页</a>
      <span class="badge">总进度 ${summary.completed} / ${summary.total}</span>
    </div>
    <div class="hero-stats" style="justify-content:flex-start">
      <div class="hero-stat"><div class="hero-stat-value">100</div><div class="hero-stat-label">道真题</div></div>
      <div class="hero-stat"><div class="hero-stat-value">17</div><div class="hero-stat-label">个分类</div></div>
      <div class="hero-stat"><div class="hero-stat-value">≥200</div><div class="hero-stat-label">段独立动画</div></div>
      <div class="hero-stat"><div class="hero-stat-value">≥200</div><div class="hero-stat-label">张交互图解</div></div>
      <div class="hero-stat"><div class="hero-stat-value" style="font-size:1.02rem">Python + JS</div><div class="hero-stat-label">双语代码</div></div>
      <div class="hero-stat"><div class="hero-stat-value">0</div><div class="hero-stat-label">外部依赖</div></div>
    </div>
  </section>`;
}

/* --------------------------------------------------------------------------
   进度面板
   -------------------------------------------------------------------------- */

/**
 * @param {Object} problems
 * @returns {string}
 */
function progressPanelMarkup(problems) {
  const summary = summarize(problems);

  return `<section class="overview-panel" aria-labelledby="hot100-progress-title">
    <div class="card">
      <div class="overview-head">
        <div>
          <div class="overview-title" id="hot100-progress-title">刷题进度 <span class="overview-count">${summary.completed} / ${summary.total}</span></div>
          <p class="card-subtitle">已完成 ${summary.completed} 题，学习中 ${summary.inProgress} 题，未开始 ${summary.notStarted} 题；状态、场景访问与自测成绩自动保存在本机。</p>
        </div>
        <span class="badge">${summary.percent}%</span>
      </div>
      <div class="progress-bar${summary.completed === summary.total ? " is-done" : ""}" role="progressbar" aria-label="Hot 100 完成度" aria-valuemin="0" aria-valuemax="${summary.total}" aria-valuenow="${summary.completed}">
        <span class="progress-fill" style="width:${summary.percent}%"></span>
      </div>
      <div class="progress-meta">
        <span>已完成 ${summary.completed} / ${summary.total} 题</span>
        <span class="progress-value">${summary.percent}%</span>
      </div>
    </div>
  </section>`;
}

/* --------------------------------------------------------------------------
   4 轮训练路线图
   -------------------------------------------------------------------------- */

/**
 * @param {Object} problems
 * @returns {string}
 */
function roadmapSectionMarkup(problems) {
  const summary = summarize(problems);
  const rounds = HOT100_ROUNDS.map((round) => {
    const roundProblems = HOT100_CATALOG.filter((problem) => problem.roundId === round.id);
    const completed = roundProblems.filter(
      (problem) => statusOf(problems, problem.id) === "completed"
    ).length;
    const percent = roundProblems.length
      ? Math.round((completed / roundProblems.length) * 100)
      : 0;

    const categoryChips = round.categoryIds
      .map((categoryId) => {
        const category = HOT100_CATEGORIES.find((item) => item.id === categoryId);
        const count = roundProblems.filter(
          (problem) => problem.categoryId === categoryId
        ).length;
        return `<button type="button" class="chip" data-category-jump="${escapeHtml(
          categoryId
        )}">${escapeHtml(category ? category.title : categoryId)} · ${count}</button>`;
      })
      .join("");

    return `<div class="phase-card" data-round="${escapeHtml(round.id)}">
      <div class="phase-head">
        <span class="phase-index">${escapeHtml(round.id)}</span>
        <span class="phase-title">${escapeHtml(round.title)}</span>
        <span class="phase-range">题 ${escapeHtml(round.range)}</span>
        <span class="badge">已完成 ${completed} / ${roundProblems.length}</span>
      </div>
      <p class="roadmap-subtitle">${escapeHtml(round.description)}</p>
      <div class="phase-progress-wrap">
        <div class="progress-bar is-thin" role="progressbar" aria-label="${escapeHtml(
          round.id
        )} 完成度" aria-valuemin="0" aria-valuemax="${roundProblems.length}" aria-valuenow="${completed}">
          <span class="progress-fill" style="width:${percent}%"></span>
        </div>
        <span class="phase-range">${percent}%</span>
      </div>
      <div class="topic-tags phase-topics">${categoryChips}</div>
    </div>`;
  }).join("");

  return `<section class="roadmap-section" aria-labelledby="hot100-roadmap-title">
    <div class="roadmap-head">
      <div>
        <h2 class="roadmap-title" id="hot100-roadmap-title">4 轮训练路线图</h2>
        <p class="roadmap-subtitle">先线性与矩阵，再结构与遍历，然后搜索与决策，最后 DP、贪心与技巧；点击分类标签可直接筛选题目。</p>
      </div>
      <span class="badge">总计 ${summary.completed} / ${summary.total} 已完成</span>
    </div>
    <div class="phase-list">${rounds}</div>
  </section>`;
}

/* --------------------------------------------------------------------------
   筛选栏
   -------------------------------------------------------------------------- */

/**
 * @returns {string}
 */
function filterBarMarkup() {
  const categoryOptions = ['<option value="">全部分类</option>']
    .concat(
      HOT100_CATEGORIES.map((category) => {
        const count = HOT100_CATALOG.filter(
          (problem) => problem.categoryId === category.id
        ).length;
        return `<option value="${escapeHtml(category.id)}"${
          filters.category === category.id ? " selected" : ""
        }>${escapeHtml(category.title)}（${count}）</option>`;
      })
    )
    .join("");

  const difficultyOptions = ['<option value="">全部难度</option>']
    .concat(
      DIFFICULTIES.map(
        (difficulty) =>
          `<option value="${difficulty}"${
            filters.difficulty === difficulty ? " selected" : ""
          }>${difficulty}</option>`
      )
    )
    .join("");

  const statusOptions = ['<option value="">全部状态</option>']
    .concat(
      STATUSES.map(
        (status) =>
          `<option value="${status}"${
            filters.status === status ? " selected" : ""
          }>${STATUS_LABEL[status]}</option>`
      )
    )
    .join("");

  return `<div class="hot100-filter-bar" role="search" aria-label="Hot 100 题目筛选">
    <label class="visually-hidden" for="hot100-category-filter">按分类筛选</label>
    <select id="hot100-category-filter">${categoryOptions}</select>
    <label class="visually-hidden" for="hot100-difficulty-filter">按难度筛选</label>
    <select id="hot100-difficulty-filter">${difficultyOptions}</select>
    <label class="visually-hidden" for="hot100-status-filter">按学习状态筛选</label>
    <select id="hot100-status-filter">${statusOptions}</select>
    <input type="search" id="hot100-query-filter" value="${escapeHtml(
      filters.query
    )}" placeholder="搜索题号、标题、标签、信号词…" autocomplete="off" aria-label="搜索题目" />
    <label class="hot100-check" style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;color:var(--text-secondary)">
      <input type="checkbox" id="hot100-unfinished-filter"${onlyUnfinished ? " checked" : ""} /> 仅看未完成
    </label>
    <button type="button" class="hot100-btn" id="hot100-clear-filters">清除筛选</button>
    <span class="card-subtitle" id="hot100-result-count" aria-live="polite"></span>
  </div>`;
}

/* --------------------------------------------------------------------------
   题目卡片
   -------------------------------------------------------------------------- */

/**
 * @param {Object} problem
 * @param {Object|null} progress
 * @returns {string}
 */
function cardMarkup(problem, progress) {
  const status = statusOf({ [problem.id]: progress }, problem.id);
  const hasQuiz =
    progress &&
    typeof progress.quizTotal === "number" &&
    progress.quizTotal > 0;
  const quizText = hasQuiz
    ? `自测 ${typeof progress.quizScore === "number" ? progress.quizScore : 0} / ${
        progress.quizTotal
      }`
    : "尚未自测";
  const categoryTitle = CATEGORY_TITLE.get(problem.categoryId) || problem.categoryId;
  const orderText = String(problem.order).padStart(2, "0");

  return `<li>
    <a class="hot100-card" href="${escapeHtml(problem.hrefHot)}" data-problem-card="${escapeHtml(
      problem.id
    )}">
      <div class="hot100-card-meta">
        <span class="hot100-card-title"><span class="phase-range">${orderText}</span> · LC ${
          problem.number
        } ${escapeHtml(problem.title)}</span>
        <span data-difficulty="${escapeHtml(problem.difficulty)}">${escapeHtml(
          problem.difficulty
        )}</span>
      </div>
      <div class="hot100-card-meta">
        <span>${escapeHtml(categoryTitle)}</span>
        <span>${escapeHtml(problem.estimatedTime)}</span>
        <span style="display:inline-flex;align-items:center;gap:4px">${vizIcon(
          problem.primaryVisualizer
        )} ${escapeHtml(problem.primaryVisualizer)}</span>
      </div>
      <div class="topic-tags">
        ${problem.signals
          .slice(0, 3)
          .map((signal) => `<span class="topic-tag">${escapeHtml(signal)}</span>`)
          .join("")}
      </div>
      <div class="hot100-card-meta">
        <span class="badge" data-status="${status}"><span class="badge-dot" aria-hidden="true"></span>${
          STATUS_LABEL[status]
        }</span>
        <span class="topic-score">${quizText}</span>
      </div>
      <span class="hot100-card-link">进入题目 →</span>
    </a>
  </li>`;
}

/* --------------------------------------------------------------------------
   渲染与事件
   -------------------------------------------------------------------------- */

/**
 * 只重绘题目网格与结果计数。
 */
function renderGrid() {
  if (!mainEl) return;

  const grid = mainEl.querySelector("#hot100-grid");
  const countEl = mainEl.querySelector("#hot100-result-count");
  if (!grid) return;

  const state = getHot100State();
  const visible = HOT100_CATALOG.filter((problem) =>
    matchesFilters(problem, state.problems)
  );

  grid.innerHTML = visible.length
    ? visible
        .map((problem) => cardMarkup(problem, state.problems[problem.id] || null))
        .join("")
    : '<li class="empty-state" style="grid-column:1/-1">没有找到匹配的题目，试试清除筛选或换个关键词。</li>';

  if (countEl) {
    countEl.textContent = `显示 ${visible.length} / ${HOT100_CATALOG.length} 道题`;
  }
}

/**
 * 绑定筛选、分类跳转与重置事件（每次重绘后重新绑定）。
 */
function bindEvents() {
  const categorySelect = mainEl.querySelector("#hot100-category-filter");
  const difficultySelect = mainEl.querySelector("#hot100-difficulty-filter");
  const statusSelect = mainEl.querySelector("#hot100-status-filter");
  const queryInput = mainEl.querySelector("#hot100-query-filter");
  const unfinishedCheckbox = mainEl.querySelector("#hot100-unfinished-filter");
  const clearButton = mainEl.querySelector("#hot100-clear-filters");

  if (categorySelect) {
    categorySelect.addEventListener("change", () => {
      filters.category = categorySelect.value;
      persistFilters();
      renderGrid();
    });
  }

  if (difficultySelect) {
    difficultySelect.addEventListener("change", () => {
      filters.difficulty = difficultySelect.value;
      persistFilters();
      renderGrid();
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      filters.status = statusSelect.value;
      persistFilters();
      renderGrid();
    });
  }

  if (queryInput) {
    queryInput.addEventListener("input", () => {
      filters.query = queryInput.value;
      persistFilters();
      renderGrid();
    });
  }

  if (unfinishedCheckbox) {
    unfinishedCheckbox.addEventListener("change", () => {
      onlyUnfinished = unfinishedCheckbox.checked;
      renderGrid();
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", () => {
      filters = { ...EMPTY_FILTERS };
      onlyUnfinished = false;
      persistFilters();

      if (categorySelect) categorySelect.value = "";
      if (difficultySelect) difficultySelect.value = "";
      if (statusSelect) statusSelect.value = "";
      if (queryInput) queryInput.value = "";
      if (unfinishedCheckbox) unfinishedCheckbox.checked = false;

      renderGrid();
    });
  }

  mainEl.querySelectorAll("[data-category-jump]").forEach((button) => {
    button.addEventListener("click", () => {
      filters.category = button.getAttribute("data-category-jump") || "";
      persistFilters();
      if (categorySelect) categorySelect.value = filters.category;

      renderGrid();

      const grid = mainEl.querySelector("#hot100-grid");
      if (grid && typeof grid.scrollIntoView === "function") {
        try {
          grid.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
          grid.scrollIntoView();
        }
      }
    });
  });

  const resetButton = mainEl.querySelector("#hot100-reset");
  if (resetButton) {
    resetButton.addEventListener("click", () => {
      const confirmed = window.confirm(
        "确定要重置 Hot 100 进度吗？\n\n100 道题的完成状态、场景访问记录和自测成绩都会清空；主题、语言偏好与 16 专题进度会保留。"
      );
      if (!confirmed) return;

      resetHot100Progress();
      renderShell();
      renderGrid();
    });
  }
}

/**
 * 绘制完整页面骨架。
 */
function renderShell() {
  if (!mainEl) return;
  const problems = getHot100State().problems;

  mainEl.innerHTML = `
    ${heroMarkup(problems)}
    ${progressPanelMarkup(problems)}
    ${roadmapSectionMarkup(problems)}
    <div class="roadmap-head" style="margin-top:34px">
      <div>
        <h2 class="roadmap-title">100 道真题</h2>
        <p class="roadmap-subtitle">按分类、难度、状态筛选，或直接搜索题号、标题、标签与信号词；筛选偏好保存在本机，刷新后自动恢复。</p>
      </div>
    </div>
    ${filterBarMarkup()}
    <ul class="hot100-card-grid" id="hot100-grid" aria-label="Hot 100 题目列表"></ul>
    <footer class="site-footer">
      <p>纯静态 · 零外部依赖 · 所有链接均为相对路径，兼容 GitHub Pages 子路径部署</p>
      <p>刷题进度单独保存在 <code>algo_hot100_state_v1</code>，主题与语言偏好沿用主 Key。</p>
      <div class="hot100-hero-actions" style="justify-content:center">
        <button type="button" class="hot100-btn" id="hot100-reset">重置 Hot 100 进度</button>
        <a class="hot100-btn" href="../index.html">返回 16 专题首页</a>
      </div>
    </footer>`;

  bindEvents();
}

/**
 * 挂载 Hot 100 题库首页。
 */
export function mountHot100Hub() {
  const layout = initPageLayout({
    basePath: "..",
    showSidebar: false,
    pageTitle: "LeetCode Hot 100",
  });

  mainEl = layout.mainEl;
  if (!mainEl) return;

  loadFilters();
  renderShell();
  renderGrid();
}
