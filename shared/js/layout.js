/* ==========================================================================
   layout.js — 统一页面骨架：顶栏、左侧目录、面包屑、主题 / 语言切换
   - 所有链接必须用显式 basePath 拼接，禁止从 location.pathname 猜测路径。
   - 首页:  initPageLayout({ basePath: ".",  showSidebar: false })
   - 专题页: initPageLayout({ basePath: "..", showSidebar: true, activeTopicId })
   - Hot 100 页在专题页参数基础上追加：
       navItems / activeNavId / progressItems / progressReader /
       progressLabel / hot100Href / sidebarScrollToActive
   - 不传任何新参数时，16 专题页与首页的行为、进度口径保持原样。
   ========================================================================== */

import { TOPICS_CATALOG } from "./catalog.js";
import { applyTheme, getState, setCodeLang, setTheme } from "./storage.js";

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

/* 原型污染高危键：任何来自外部的 id 都不得写入状态对象。 */
const UNSAFE_KEYS = ["__proto__", "prototype", "constructor"];

/**
 * 转义插入 HTML 的文本，避免标题 / 面包屑中的特殊字符破坏结构。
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
 * 规范化 basePath：去掉尾部斜杠；空值回退为 "."。
 * @param {string} basePath
 * @returns {string}
 */
function normalizeBasePath(basePath) {
  if (typeof basePath !== "string" || !basePath.trim()) return ".";
  const trimmed = basePath.trim().replace(/\/+$/, "");
  return trimmed || ".";
}

/**
 * 是否为可安全写入对象的键。
 * @param {string} key
 * @returns {boolean}
 */
function isSafeKey(key) {
  return typeof key === "string" && key.length > 0 && !UNSAFE_KEYS.includes(key);
}

/** 返回主题切换按钮的内联 SVG（太阳 / 月亮）。 */
function themeIcon(theme) {
  if (theme === "dark") {
    return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
}

/** 顶栏品牌 Logo。 */
function logoSvg() {
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l5-10 4 6 6-8"/></svg>';
}

/** 移动端菜单图标。 */
function menuIcon() {
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
}

/** 侧栏关闭图标。 */
function closeIcon() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
}

/**
 * 进度状态 → 圆点 class。
 * @param {string} status
 */
function navDotClass(status) {
  if (status === "completed") return "is-completed";
  if (status === "in-progress") return "is-in-progress";
  return "";
}

/* --------------------------------------------------------------------------
   进度读取：默认仍读 getState().topics，Hot 100 通过 progressReader 注入
   -------------------------------------------------------------------------- */

/**
 * 兼容 progressReader 的多种返回形态：
 * - 直接返回 { [id]: { status } } 映射（默认 getState().topics）
 * - 返回 { problems: {...} }（hot100-storage 的完整状态）
 * - 返回数组 [{ id, status }]
 * @param {any} progressMap
 * @returns {any}
 */
function unwrapProgressMap(progressMap) {
  if (progressMap && typeof progressMap === "object" && !Array.isArray(progressMap)) {
    if (progressMap.problems && typeof progressMap.problems === "object") return progressMap.problems;
    if (
      progressMap.topics &&
      typeof progressMap.topics === "object" &&
      typeof progressMap.status !== "string"
    ) {
      return progressMap.topics;
    }
  }
  return progressMap;
}

/**
 * 从进度映射中读取某条目的状态，非法值统一回退为 not-started。
 * @param {any} progressMap
 * @param {string} id
 * @returns {"not-started"|"in-progress"|"completed"}
 */
function statusFromProgress(progressMap, id) {
  if (!progressMap || !id) return "not-started";

  let entry = null;
  try {
    if (Array.isArray(progressMap)) {
      entry = progressMap.find((item) => item && String(item.id) === String(id)) || null;
    } else if (typeof progressMap.get === "function") {
      entry = progressMap.get(id);
    } else if (
      isSafeKey(id) &&
      Object.prototype.hasOwnProperty.call(progressMap, id)
    ) {
      entry = progressMap[id];
    }
  } catch (error) {
    return "not-started";
  }

  if (typeof entry === "string") {
    return STATUS_LABEL[entry] ? entry : "not-started";
  }

  const status = entry && entry.status;
  return STATUS_LABEL[status] ? status : "not-started";
}

/**
 * 汇总整体进度。
 * @param {any} progressMap
 * @param {Array<{id: string}>} progressItems
 * @returns {{ completed: number, inProgress: number, total: number, percent: number }}
 */
function summarizeProgress(progressMap, progressItems) {
  let completed = 0;
  let inProgress = 0;

  progressItems.forEach((item) => {
    const status = statusFromProgress(progressMap, item.id);
    if (status === "completed") completed += 1;
    else if (status === "in-progress") inProgress += 1;
  });

  const total = progressItems.length;
  return {
    completed,
    inProgress,
    total,
    percent: total ? Math.round((completed / total) * 100) : 0,
  };
}

/* --------------------------------------------------------------------------
   侧栏导航数据：默认由 TOPICS_CATALOG 映射，Hot 100 传入 getHot100NavItems()
   -------------------------------------------------------------------------- */

/**
 * 默认 16 项导航（与旧版逐一对应的字段）。
 * @returns {Array<Object>}
 */
function defaultNavItems() {
  return TOPICS_CATALOG.map((topic) => ({
    kind: "item",
    id: topic.id,
    href: topic.href,
    label: topic.title,
    index: topic.order,
    group: "",
  }));
}

/**
 * 规范化外部传入的 navItems：
 * - 字符串 / { type: "group" } / { group: "标题" } 视为分组标题
 * - 其余对象视为链接项：{ id, label|title, href, order|index, group }
 * href 约定与 TOPICS_CATALOG.href 相同（相对仓库根目录）；
 * 以 http(s):、/、#、./、../ 开头的地址按原样使用。
 * @param {any} navItems
 * @returns {Array<Object>}
 */
function normalizeNavItems(navItems) {
  if (!Array.isArray(navItems) || navItems.length === 0) return defaultNavItems();

  const result = [];

  navItems.forEach((raw, position) => {
    if (typeof raw === "string") {
      const label = raw.trim();
      if (label) result.push({ kind: "group", label });
      return;
    }
    if (!raw || typeof raw !== "object") return;

    if (raw.type === "group" || raw.groupHeading === true || raw.isGroup === true) {
      const label = raw.label || raw.title || raw.group;
      if (label) result.push({ kind: "group", label: String(label) });
      return;
    }

    const id = raw.id === null || raw.id === undefined ? "" : String(raw.id);
    const href =
      typeof raw.href === "string"
        ? raw.href
        : typeof raw.hrefRoot === "string"
          ? raw.hrefRoot
          : typeof raw.hrefHot === "string"
            ? raw.hrefHot
            : "";

    if (!id && !href) {
      /* 没有链接信息的条目按分组标题处理，兼容 { group: "哈希" } 写法 */
      const label = raw.group || raw.label || raw.title;
      if (label) result.push({ kind: "group", label: String(label) });
      return;
    }
    if (id && !isSafeKey(id)) return;

    const rawIndex = raw.order !== undefined ? raw.order : raw.index !== undefined ? raw.index : raw.number;
    const index =
      typeof rawIndex === "number" && Number.isFinite(rawIndex)
        ? rawIndex
        : typeof rawIndex === "string" && rawIndex.trim()
          ? rawIndex.trim()
          : position + 1;

    result.push({
      kind: "item",
      id,
      href,
      label: String(raw.label || raw.title || id || href),
      index,
      group: raw.group ? String(raw.group) : "",
    });
  });

  return result.length ? result : defaultNavItems();
}

/**
 * 拼接导航链接地址（显式 basePath，绝不读取 location.pathname）。
 * @param {{href: string}} item
 * @param {string} basePath
 * @returns {string}
 */
function resolveNavHref(item, basePath) {
  const href = item && typeof item.href === "string" ? item.href : "";
  if (!href) return "#";
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#|\.{1,2}\/)/i.test(href)) return href;
  return `${basePath}/${href}`;
}

/**
 * 渲染侧栏导航（含可选分组标题），全部文本均 escapeHtml。
 * @param {Array<Object>} navItems
 * @param {string|null} activeNavId
 * @param {string} basePath
 * @param {any} progressMap
 * @returns {string}
 */
function renderNavHtml(navItems, activeNavId, basePath, progressMap) {
  const parts = [];
  let lastGroup = "";

  navItems.forEach((item) => {
    if (item.kind === "group") {
      if (item.label && item.label !== lastGroup) {
        parts.push(`<div class="sidebar-group-title">${escapeHtml(item.label)}</div>`);
        lastGroup = item.label;
      }
      return;
    }

    if (item.group && item.group !== lastGroup) {
      parts.push(`<div class="sidebar-group-title">${escapeHtml(item.group)}</div>`);
      lastGroup = item.group;
    }

    const status = statusFromProgress(progressMap, item.id);
    const isActive = Boolean(activeNavId) && item.id === activeNavId;
    const indexText =
      typeof item.index === "number" ? String(item.index).padStart(2, "0") : String(item.index);

    parts.push(`<a class="topic-nav-item${isActive ? " is-active" : ""}" href="${escapeHtml(
      resolveNavHref(item, basePath)
    )}"${isActive ? ' aria-current="page"' : ""}>
        <span class="topic-nav-index">${escapeHtml(indexText)}</span>
        <span class="topic-nav-label">${escapeHtml(item.label)}</span>
        <span class="nav-dot ${navDotClass(status)}" data-topic-dot="${escapeHtml(
          item.id
        )}" title="${STATUS_LABEL[status]}"></span>
      </a>`);
  });

  return parts.join("");
}

/**
 * 规范化进度口径条目；默认仍为 TOPICS_CATALOG。
 * @param {any} progressItems
 * @returns {Array<{id: string}>}
 */
function normalizeProgressItems(progressItems) {
  const list = Array.isArray(progressItems) && progressItems.length ? progressItems : TOPICS_CATALOG;
  return list.map((item) => {
    if (typeof item === "string") return { id: item };
    if (!item || typeof item !== "object") return { id: "" };
    return { id: item.id === null || item.id === undefined ? "" : String(item.id) };
  });
}

/**
 * 确保 #app-shell 存在。
 * @returns {HTMLElement}
 */
function ensureShell() {
  let shell = document.getElementById("app-shell");
  if (!shell) {
    shell = document.createElement("div");
    shell.id = "app-shell";
    document.body.appendChild(shell);
  }
  return shell;
}

/**
 * 构建面包屑 HTML。
 * @param {Array<string|{label: string, href?: string}>} breadcrumbs
 * @param {string|null} activeNavId
 * @param {string} homeHref
 * @param {Array<Object>} navItems
 */
function buildBreadcrumbHtml(breadcrumbs, activeNavId, homeHref, navItems) {
  let crumbs = Array.isArray(breadcrumbs) ? breadcrumbs.slice() : [];

  if (!crumbs.length && activeNavId) {
    const navItem = (navItems || []).find(
      (entry) => entry.kind === "item" && entry.id === activeNavId
    );
    if (navItem) {
      crumbs = [{ label: navItem.label }];
    } else {
      const activeTopic = TOPICS_CATALOG.find((topic) => topic.id === activeNavId);
      if (activeTopic) crumbs = [{ label: activeTopic.title }];
    }
  }

  if (!crumbs.length) return "";

  const parts = [`<a href="${escapeHtml(homeHref)}">首页</a>`];
  crumbs.forEach((crumb, index) => {
    const item = typeof crumb === "string" ? { label: crumb } : crumb || {};
    const label = escapeHtml(item.label || "");
    if (!label) return;

    const isLast = index === crumbs.length - 1;
    const href = typeof item.href === "string" && item.href ? item.href : "";

    parts.push('<span class="sep" aria-hidden="true">/</span>');
    if (href && !isLast) {
      parts.push(`<a href="${escapeHtml(href)}">${label}</a>`);
    } else {
      parts.push(`<span${isLast ? ' aria-current="page"' : ""}>${label}</span>`);
    }
  });

  return `<nav class="breadcrumb" aria-label="面包屑导航">${parts.join("")}</nav>`;
}

/**
 * 初始化页面骨架。
 *
 * 新增参数均为可选，不传时保持 16 专题页 / 首页原行为：
 *
 * @param {Object} [options]
 * @param {string|null} [options.activeTopicId=null] 旧版当前专题 ID
 * @param {Array<string|{label: string, href?: string}>} [options.breadcrumbs=[]]
 * @param {string} [options.basePath="."] 显式相对仓库根目录的路径
 * @param {boolean} [options.showSidebar=true]
 * @param {string} [options.pageTitle=""]
 * @param {((lang: "py"|"js") => void)|null} [options.onLangChange=null]
 * @param {((theme: "light"|"dark") => void)|null} [options.onThemeChange=null]
 * @param {Array<Object>|null} [options.navItems=null] 侧栏导航；默认 TOPICS_CATALOG 映射的 16 项
 * @param {string|null} [options.activeNavId=null] 当前高亮项；默认等价 activeTopicId
 * @param {Array<Object>|null} [options.progressItems=null] 进度口径条目；默认 TOPICS_CATALOG
 * @param {(() => any)|null} [options.progressReader=null] 进度读取函数；默认 () => getState().topics
 * @param {string|((summary: Object) => string)|null} [options.progressLabel=null]
 *        字符串作为前缀（后接 X / N），函数返回完整文案；默认“已完成 X / 16”
 * @param {string|null} [options.hot100Href=null] 顶栏 Hot 100 链接；
 *        默认由显式 basePath 生成 `${basePath}/hot100/index.html`
 * @param {boolean} [options.sidebarScrollToActive=false] 是否把当前项滚动到侧栏可视区
 * @returns {{ mainEl: HTMLElement|null, updateProgress: () => { completed: number, inProgress: number, total: number, percent: number } }}
 */
export function initPageLayout(options = {}) {
  const opts = options || {};

  const activeTopicId = opts.activeTopicId || null;
  const breadcrumbs = Array.isArray(opts.breadcrumbs) ? opts.breadcrumbs : [];
  const basePath = normalizeBasePath(opts.basePath);
  const showSidebar = opts.showSidebar !== false;
  const pageTitle = typeof opts.pageTitle === "string" ? opts.pageTitle : "";
  const onLangChange = typeof opts.onLangChange === "function" ? opts.onLangChange : null;
  const onThemeChange = typeof opts.onThemeChange === "function" ? opts.onThemeChange : null;

  /* Hot 100 扩展参数（全部可选，默认值复刻旧行为） */
  const customNav = Array.isArray(opts.navItems) && opts.navItems.length > 0;
  const navItems = normalizeNavItems(opts.navItems);
  const activeNavId =
    opts.activeNavId === null || opts.activeNavId === undefined
      ? activeTopicId
      : String(opts.activeNavId);
  const progressItems = normalizeProgressItems(opts.progressItems);
  const progressReader =
    typeof opts.progressReader === "function" ? opts.progressReader : () => getState().topics;
  const progressLabelOption = opts.progressLabel;
  const progressLabelFn =
    typeof progressLabelOption === "function" ? progressLabelOption : null;
  const progressLabelPrefix =
    typeof progressLabelOption === "string" && progressLabelOption.trim()
      ? progressLabelOption.trim()
      : "已完成";
  const hot100Href =
    typeof opts.hot100Href === "string" && opts.hot100Href.trim()
      ? opts.hot100Href.trim()
      : `${basePath}/hot100/index.html`;
  const sidebarScrollToActive = opts.sidebarScrollToActive === true;

  const homeHref = `${basePath}/index.html`;
  const state = getState();
  applyTheme(state.theme);

  /**
   * 读取进度映射；reader 抛异常时优雅降级为空映射。
   * @returns {any}
   */
  function readProgressMap() {
    try {
      return unwrapProgressMap(progressReader());
    } catch (error) {
      return {};
    }
  }

  /**
   * 生成进度文案；自定义函数异常时回退默认格式。
   * @param {{completed: number, total: number}} summary
   * @returns {string}
   */
  function formatProgressLabel(summary) {
    if (progressLabelFn) {
      try {
        return String(progressLabelFn(summary));
      } catch (error) {
        return `已完成 ${summary.completed} / ${summary.total}`;
      }
    }
    return `${progressLabelPrefix} ${summary.completed} / ${summary.total}`;
  }

  const summary = summarizeProgress(readProgressMap(), progressItems);
  const sidebarTitleText = customNav ? "题目目录" : "专题目录";

  const menuButton = showSidebar
    ? `<button class="btn btn-ghost btn-icon topbar-menu-btn" id="topbar-menu-btn" type="button" aria-label="打开${sidebarTitleText}" aria-controls="topic-sidebar" aria-expanded="false">${menuIcon()}</button>`
    : "";

  const topbarLabelHtml = progressLabelFn
    ? `<span class="progress-label" id="topbar-progress-label">${escapeHtml(
        formatProgressLabel(summary)
      )}</span>`
    : `<span class="progress-label">${escapeHtml(
        progressLabelPrefix
      )} <span class="progress-value" id="topbar-progress-count">${summary.completed} / ${
        summary.total
      }</span></span>`;

  const topbarHtml = `
    <header class="topbar">
      <div class="topbar-inner">
        ${menuButton}
        <a class="topbar-brand" href="${escapeHtml(homeHref)}" aria-label="算法重学指南首页">
          <span class="topbar-logo">${logoSvg()}</span>
          <span>算法重学指南</span>
        </a>
        <span class="topbar-divider" aria-hidden="true"></span>
        <div class="topbar-title" title="${escapeHtml(pageTitle)}">${escapeHtml(pageTitle)}</div>
        <div class="topbar-spacer"></div>
        <div class="topbar-actions">
          <div class="topbar-progress" title="整体学习进度">
            ${topbarLabelHtml}
            <div class="progress-bar" role="progressbar" aria-label="整体学习进度" aria-valuemin="0" aria-valuemax="${summary.total}" aria-valuenow="${summary.completed}">
              <span class="progress-fill" id="topbar-progress-fill" style="width:${summary.percent}%"></span>
            </div>
          </div>
          <a class="btn btn-ghost btn-sm topbar-hot100-link" href="${escapeHtml(
            hot100Href
          )}" aria-label="LeetCode Hot 100 题库" title="LeetCode Hot 100 题库">Hot 100</a>
          <div class="lang-switch" role="group" aria-label="代码语言切换">
            <button type="button" data-lang="py" class="${
              state.codeLang === "py" ? "is-active" : ""
            }" aria-pressed="${state.codeLang === "py" ? "true" : "false"}">Python</button>
            <button type="button" data-lang="js" class="${
              state.codeLang === "js" ? "is-active" : ""
            }" aria-pressed="${state.codeLang === "js" ? "true" : "false"}">JS</button>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" id="theme-toggle" aria-label="${
            state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题"
          }" title="${state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}">
            ${themeIcon(state.theme)}
          </button>
        </div>
      </div>
    </header>`;

  let bodyHtml = "";

  if (showSidebar) {
    const navLinksHtml = renderNavHtml(navItems, activeNavId, basePath, readProgressMap());

    const breadcrumbHtml = buildBreadcrumbHtml(breadcrumbs, activeNavId, homeHref, navItems);

    bodyHtml = `
      <div class="lesson-layout">
        <aside class="sidebar" id="topic-sidebar" aria-label="${sidebarTitleText}">
          <div class="sidebar-header">
            <div class="sidebar-title">
              <span>${sidebarTitleText}</span>
              <button type="button" class="btn btn-ghost btn-icon btn-sm sidebar-close" id="sidebar-close" aria-label="关闭${sidebarTitleText}">${closeIcon()}</button>
            </div>
            <div class="sidebar-progress">
              <div class="progress-meta">
                <span>学习进度</span>
                <span class="progress-value" id="sidebar-progress-count">${summary.completed} / ${summary.total}</span>
              </div>
              <div class="progress-bar is-thin" role="progressbar" aria-label="专题完成进度" aria-valuemin="0" aria-valuemax="${summary.total}" aria-valuenow="${summary.completed}">
                <span class="progress-fill" id="sidebar-progress-fill" style="width:${summary.percent}%"></span>
              </div>
            </div>
          </div>
          <nav class="sidebar-nav">${navLinksHtml}</nav>
          <div class="sidebar-footer">灰点表示未开始，蓝点表示学习中，绿点表示已完成。</div>
        </aside>
        <div class="sidebar-backdrop" id="sidebar-backdrop" aria-hidden="true"></div>
        <main class="lesson-main">
          <div class="main-content" id="page-main">${breadcrumbHtml}</div>
        </main>
      </div>`;
  } else {
    bodyHtml = `
      <main class="page-content">
        <div class="page-wrap" id="page-main"></div>
      </main>`;
  }

  const shell = ensureShell();
  shell.innerHTML = topbarHtml + bodyHtml;

  const mainEl = shell.querySelector("#page-main");
  const topbarCountEl = shell.querySelector("#topbar-progress-count");
  const topbarFillEl = shell.querySelector("#topbar-progress-fill");
  const topbarProgressEl = shell.querySelector(".topbar-progress");
  const sidebarCountEl = shell.querySelector("#sidebar-progress-count");
  const sidebarFillEl = shell.querySelector("#sidebar-progress-fill");
  const sidebarProgressEl = shell.querySelector(".sidebar-progress .progress-bar");

  /* ---------- 进度刷新 ---------- */
  function updateProgress() {
    const progressMap = readProgressMap();
    const result = summarizeProgress(progressMap, progressItems);

    if (topbarCountEl) topbarCountEl.textContent = `${result.completed} / ${result.total}`;
    if (topbarFillEl) topbarFillEl.style.width = `${result.percent}%`;
    if (topbarProgressEl) topbarProgressEl.setAttribute("aria-valuenow", String(result.completed));

    if (sidebarCountEl) sidebarCountEl.textContent = `${result.completed} / ${result.total}`;
    if (sidebarFillEl) sidebarFillEl.style.width = `${result.percent}%`;
    if (sidebarProgressEl) sidebarProgressEl.setAttribute("aria-valuenow", String(result.completed));

    if (progressLabelFn) {
      const topbarLabelEl = shell.querySelector("#topbar-progress-label");
      if (topbarLabelEl) topbarLabelEl.textContent = formatProgressLabel(result);
    }

    shell.querySelectorAll("[data-topic-dot]").forEach((dot) => {
      const navId = dot.getAttribute("data-topic-dot");
      const status = statusFromProgress(progressMap, navId);
      dot.className = `nav-dot ${navDotClass(status)}`.trim();
      dot.setAttribute("title", STATUS_LABEL[status]);
    });

    return result;
  }

  /* ---------- 侧栏滚动到当前项 ---------- */
  const sidebarNavEl = shell.querySelector(".sidebar-nav");
  const activeNavLinkEl = sidebarNavEl
    ? sidebarNavEl.querySelector(".topic-nav-item.is-active")
    : null;

  function scrollActiveIntoView() {
    if (!sidebarScrollToActive || !activeNavLinkEl) return;
    try {
      activeNavLinkEl.scrollIntoView({ block: "nearest" });
    } catch (error) {
      try {
        activeNavLinkEl.scrollIntoView();
      } catch (innerError) {
        /* 忽略不支持 scrollIntoView 的环境 */
      }
    }
  }

  /* ---------- 主题切换 ---------- */
  const themeToggle = shell.querySelector("#theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const currentTheme = getState().theme === "dark" ? "dark" : "light";
      const nextTheme = currentTheme === "dark" ? "light" : "dark";

      setTheme(nextTheme);
      themeToggle.innerHTML = themeIcon(nextTheme);
      const label = nextTheme === "dark" ? "切换到浅色主题" : "切换到深色主题";
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);

      try {
        document.dispatchEvent(new CustomEvent("algo:themechange", { detail: { theme: nextTheme } }));
      } catch (error) {
        /* CustomEvent 不可用时忽略 */
      }
      if (onThemeChange) onThemeChange(nextTheme);
    });
  }

  /* ---------- Python / JS 切换 ---------- */
  const langButtons = Array.from(shell.querySelectorAll(".lang-switch button[data-lang]"));
  langButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const lang = button.getAttribute("data-lang") === "js" ? "js" : "py";
      setCodeLang(lang);

      langButtons.forEach((btn) => {
        const isActive = btn.getAttribute("data-lang") === lang;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      });

      try {
        document.dispatchEvent(new CustomEvent("algo:langchange", { detail: { lang } }));
      } catch (error) {
        /* CustomEvent 不可用时忽略 */
      }
      if (onLangChange) onLangChange(lang);
    });
  });

  /* ---------- 移动端目录抽屉 ---------- */
  if (showSidebar) {
    const sidebarEl = shell.querySelector("#topic-sidebar");
    const backdropEl = shell.querySelector("#sidebar-backdrop");
    const menuBtnEl = shell.querySelector("#topbar-menu-btn");
    const closeBtnEl = shell.querySelector("#sidebar-close");

    const openSidebar = () => {
      if (sidebarEl) sidebarEl.classList.add("is-open");
      if (backdropEl) backdropEl.classList.add("is-visible");
      if (menuBtnEl) menuBtnEl.setAttribute("aria-expanded", "true");
      scrollActiveIntoView();
    };

    const closeSidebar = () => {
      if (sidebarEl) sidebarEl.classList.remove("is-open");
      if (backdropEl) backdropEl.classList.remove("is-visible");
      if (menuBtnEl) menuBtnEl.setAttribute("aria-expanded", "false");
    };

    if (menuBtnEl) {
      menuBtnEl.addEventListener("click", () => {
        const isOpen = sidebarEl && sidebarEl.classList.contains("is-open");
        if (isOpen) closeSidebar();
        else openSidebar();
      });
    }
    if (backdropEl) backdropEl.addEventListener("click", closeSidebar);
    if (closeBtnEl) closeBtnEl.addEventListener("click", closeSidebar);

    shell.querySelectorAll(".sidebar-nav a.topic-nav-item").forEach((link) => {
      link.addEventListener("click", closeSidebar);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeSidebar();
    });
  }

  updateProgress();

  if (sidebarScrollToActive) {
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(scrollActiveIntoView);
    } else {
      scrollActiveIntoView();
    }
  }

  return { mainEl, updateProgress };
}
