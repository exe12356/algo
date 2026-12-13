/* ==========================================================================
   layout.js — 统一页面骨架：顶栏、左侧专题目录、面包屑、主题 / 语言切换
   - 所有链接必须用显式 basePath 拼接，禁止从 location.pathname 猜测路径。
   - 首页:  initPageLayout({ basePath: ".",  showSidebar: false })
   - 专题页: initPageLayout({ basePath: "..", showSidebar: true, activeTopicId })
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

/**
 * 汇总整体进度。
 * @param {Object} state
 * @returns {{ completed: number, inProgress: number, total: number, percent: number }}
 */
function summarizeProgress(state, topics) {
  let completed = 0;
  let inProgress = 0;

  topics.forEach((topic) => {
    const entry = state.topics ? state.topics[topic.id] : null;
    const status = entry && entry.status ? entry.status : "not-started";
    if (status === "completed") completed += 1;
    else if (status === "in-progress") inProgress += 1;
  });

  const total = topics.length;
  return {
    completed,
    inProgress,
    total,
    percent: total ? Math.round((completed / total) * 100) : 0,
  };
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
 */
function buildBreadcrumbHtml(breadcrumbs, activeTopicId, homeHref) {
  let crumbs = Array.isArray(breadcrumbs) ? breadcrumbs.slice() : [];

  if (!crumbs.length && activeTopicId) {
    const activeTopic = TOPICS_CATALOG.find((topic) => topic.id === activeTopicId);
    if (activeTopic) crumbs = [{ label: activeTopic.title }];
  }

  if (!crumbs.length) return "";

  const parts = [`<a href="${homeHref}">首页</a>`];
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
 * @param {Object} [options]
 * @param {string|null} [options.activeTopicId=null]
 * @param {Array<string|{label: string, href?: string}>} [options.breadcrumbs=[]]
 * @param {string} [options.basePath="."]
 * @param {boolean} [options.showSidebar=true]
 * @param {string} [options.pageTitle=""]
 * @param {((lang: "py"|"js") => void)|null} [options.onLangChange=null]
 * @param {((theme: "light"|"dark") => void)|null} [options.onThemeChange=null]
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

  const homeHref = `${basePath}/index.html`;
  const state = getState();
  applyTheme(state.theme);

  const summary = summarizeProgress(state, TOPICS_CATALOG);

  const menuButton = showSidebar
    ? `<button class="btn btn-ghost btn-icon topbar-menu-btn" id="topbar-menu-btn" type="button" aria-label="打开专题目录" aria-controls="topic-sidebar" aria-expanded="false">${menuIcon()}</button>`
    : "";

  const topbarHtml = `
    <header class="topbar">
      <div class="topbar-inner">
        ${menuButton}
        <a class="topbar-brand" href="${homeHref}" aria-label="算法重学指南首页">
          <span class="topbar-logo">${logoSvg()}</span>
          <span>算法重学指南</span>
        </a>
        <span class="topbar-divider" aria-hidden="true"></span>
        <div class="topbar-title" title="${escapeHtml(pageTitle)}">${escapeHtml(pageTitle)}</div>
        <div class="topbar-spacer"></div>
        <div class="topbar-actions">
          <div class="topbar-progress" title="整体学习进度">
            <span class="progress-label">已完成 <span class="progress-value" id="topbar-progress-count">${summary.completed} / ${summary.total}</span></span>
            <div class="progress-bar" role="progressbar" aria-label="整体学习进度" aria-valuemin="0" aria-valuemax="${summary.total}" aria-valuenow="${summary.completed}">
              <span class="progress-fill" id="topbar-progress-fill" style="width:${summary.percent}%"></span>
            </div>
          </div>
          <div class="lang-switch" role="group" aria-label="代码语言切换">
            <button type="button" data-lang="py" class="${state.codeLang === "py" ? "is-active" : ""}" aria-pressed="${state.codeLang === "py" ? "true" : "false"}">Python</button>
            <button type="button" data-lang="js" class="${state.codeLang === "js" ? "is-active" : ""}" aria-pressed="${state.codeLang === "js" ? "true" : "false"}">JS</button>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" id="theme-toggle" aria-label="${state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}" title="${state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}">
            ${themeIcon(state.theme)}
          </button>
        </div>
      </div>
    </header>`;

  let bodyHtml = "";

  if (showSidebar) {
    const navLinksHtml = TOPICS_CATALOG.map((topic) => {
      const entry = state.topics ? state.topics[topic.id] : null;
      const status = entry && entry.status ? entry.status : "not-started";
      const isActive = topic.id === activeTopicId;
      return `<a class="topic-nav-item${isActive ? " is-active" : ""}" href="${basePath}/${topic.href}"${isActive ? ' aria-current="page"' : ""}>
        <span class="topic-nav-index">${String(topic.order).padStart(2, "0")}</span>
        <span class="topic-nav-label">${escapeHtml(topic.title)}</span>
        <span class="nav-dot ${navDotClass(status)}" data-topic-dot="${topic.id}" title="${STATUS_LABEL[status]}"></span>
      </a>`;
    }).join("");

    const breadcrumbHtml = buildBreadcrumbHtml(breadcrumbs, activeTopicId, homeHref);

    bodyHtml = `
      <div class="lesson-layout">
        <aside class="sidebar" id="topic-sidebar" aria-label="专题目录">
          <div class="sidebar-header">
            <div class="sidebar-title">
              <span>专题目录</span>
              <button type="button" class="btn btn-ghost btn-icon btn-sm sidebar-close" id="sidebar-close" aria-label="关闭专题目录">${closeIcon()}</button>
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
    const freshState = getState();
    const result = summarizeProgress(freshState, TOPICS_CATALOG);

    if (topbarCountEl) topbarCountEl.textContent = `${result.completed} / ${result.total}`;
    if (topbarFillEl) topbarFillEl.style.width = `${result.percent}%`;
    if (topbarProgressEl) topbarProgressEl.setAttribute("aria-valuenow", String(result.completed));

    if (sidebarCountEl) sidebarCountEl.textContent = `${result.completed} / ${result.total}`;
    if (sidebarFillEl) sidebarFillEl.style.width = `${result.percent}%`;
    if (sidebarProgressEl) sidebarProgressEl.setAttribute("aria-valuenow", String(result.completed));

    shell.querySelectorAll("[data-topic-dot]").forEach((dot) => {
      const topicId = dot.getAttribute("data-topic-dot");
      const entry = freshState.topics ? freshState.topics[topicId] : null;
      const status = entry && entry.status ? entry.status : "not-started";
      dot.className = `nav-dot ${navDotClass(status)}`.trim();
      dot.setAttribute("title", STATUS_LABEL[status]);
    });

    return result;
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

  return { mainEl, updateProgress };
}
