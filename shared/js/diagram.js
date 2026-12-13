/* ==========================================================================
   diagram.js — 交互式 SVG 原理图解控制器
   - 支持 1~3 个视角（mode）切换；
   - 点击 SVG 内 [data-hotspot] 或下方 .diagram-hotspot-btn 同步高亮；
   - 默认选中第 1 个热点，解说卡片即时更新。
   依赖：lesson.css（.diagram-*）、visualizers.css（.diagram-hotspot）
   ========================================================================== */

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * 转义纯文本。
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
 * 规范化 SVG 标记：若数据只提供了内部图形，则自动包一层标准 viewBox。
 * @param {string} markup
 * @param {string} label
 * @returns {string}
 */
function normalizeSvgMarkup(markup, label) {
  const source = String(markup || "").trim();
  if (!source) {
    return `<svg viewBox="0 0 760 360" role="img" aria-label="${escapeHtml(
      label || "原理图解"
    )}"><text x="380" y="180" text-anchor="middle" fill="currentColor" font-size="16">暂无图解内容</text></svg>`;
  }
  if (/<svg[\s>]/i.test(source)) return source;
  return `<svg viewBox="0 0 760 360" role="img" aria-label="${escapeHtml(
    label || "原理图解"
  )}">${source}</svg>`;
}

/**
 * 挂载交互式原理图解。
 *
 * @param {HTMLElement} container
 * @param {{ title?: string, instruction?: string, modes?: Array<{id?: string, label: string, svgMarkup: string, hotspots?: Array<{id: string, title: string, detail: string}>}> }} diagramConfig
 * @returns {{ setMode: (index: number) => void, selectHotspot: (id: string) => void } | null}
 */
export function mountDiagram(container, diagramConfig) {
  if (!container) return null;

  const config = diagramConfig && typeof diagramConfig === "object" ? diagramConfig : {};
  const modes = Array.isArray(config.modes) && config.modes.length ? config.modes : [];

  container.innerHTML = `
    <div class="diagram-box">
      <div class="diagram-toolbar">
        <div class="diagram-modes" role="tablist" aria-label="图解视角切换"></div>
        <div class="diagram-instruction">${escapeHtml(config.instruction || "点击图形中的高亮区域，查看对应说明。")}</div>
      </div>
      <div class="diagram-canvas"></div>
      <div class="diagram-hotspots" role="group" aria-label="图解热点快捷选择"></div>
      <div class="diagram-detail" aria-live="polite">
        <div class="diagram-detail-title"></div>
        <div class="diagram-detail-body"></div>
      </div>
    </div>
  `;

  const modesEl = container.querySelector(".diagram-modes");
  const canvasEl = container.querySelector(".diagram-canvas");
  const hotspotsEl = container.querySelector(".diagram-hotspots");
  const detailTitleEl = container.querySelector(".diagram-detail-title");
  const detailBodyEl = container.querySelector(".diagram-detail-body");

  let modeIndex = 0;
  let hotspots = [];
  let selectedId = null;
  let hotspotButtons = [];

  function currentMode() {
    return modes[modeIndex] || null;
  }

  function updateDetail(id) {
    selectedId = id;
    const hotspot = hotspots.find((item) => item.id === id) || null;

    if (detailTitleEl) {
      detailTitleEl.textContent = hotspot ? hotspot.title || "热点说明" : "点击热点查看说明";
    }
    if (detailBodyEl) {
      detailBodyEl.textContent = hotspot
        ? hotspot.detail || ""
        : "将鼠标移到图形中的虚线区域，或点击下方按钮查看每个关键位置的详细解释。";
    }

    canvasEl.querySelectorAll("[data-hotspot]").forEach((node) => {
      node.classList.toggle("is-selected", node.getAttribute("data-hotspot") === id);
    });

    hotspotButtons.forEach((button) => {
      const isSelected = button.getAttribute("data-hotspot") === id;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  }

  function renderModeButtons() {
    if (!modesEl) return;
    modesEl.innerHTML = modes
      .map(
        (mode, index) =>
          `<button type="button" class="diagram-mode-btn" data-mode-index="${index}" role="tab" aria-selected="false">${escapeHtml(
            mode.label || `视角 ${index + 1}`
          )}</button>`
      )
      .join("");

    Array.from(modesEl.querySelectorAll(".diagram-mode-btn")).forEach((button) => {
      button.addEventListener("click", () => {
        setMode(Number(button.getAttribute("data-mode-index")));
      });
    });
  }

  function renderHotspotButtons() {
    if (!hotspotsEl) return;
    hotspotsEl.innerHTML = hotspots
      .map(
        (hotspot) =>
          `<button type="button" class="diagram-hotspot-btn" data-hotspot="${escapeHtml(
            hotspot.id
          )}" aria-pressed="false"><span aria-hidden="true">◈</span>${escapeHtml(
            hotspot.title || hotspot.id
          )}</button>`
      )
      .join("");

    hotspotButtons = Array.from(hotspotsEl.querySelectorAll(".diagram-hotspot-btn"));
    hotspotButtons.forEach((button) => {
      button.addEventListener("click", () => {
        updateDetail(button.getAttribute("data-hotspot"));
      });
    });
  }

  function equipSvgHotspots() {
    const svg = canvasEl.querySelector("svg");
    if (!svg) return;

    svg.querySelectorAll("[data-hotspot]").forEach((node) => {
      const id = node.getAttribute("data-hotspot");
      const hotspot = hotspots.find((item) => item.id === id);
      node.classList.add("diagram-hotspot");
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      if (hotspot && hotspot.title) {
        node.setAttribute("aria-label", hotspot.title);
      }
    });
  }

  function setMode(index) {
    if (!modes.length) return;
    const next = Math.min(Math.max(Number(index) || 0, 0), modes.length - 1);
    modeIndex = next;
    const mode = modes[modeIndex];
    if (!mode) return;

    Array.from(modesEl.querySelectorAll(".diagram-mode-btn")).forEach((button, buttonIndex) => {
      const active = buttonIndex === modeIndex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });

    hotspots = Array.isArray(mode.hotspots) ? mode.hotspots.filter(Boolean) : [];
    canvasEl.innerHTML = normalizeSvgMarkup(mode.svgMarkup, mode.label);
    const svg = canvasEl.querySelector("svg");
    if (svg) {
      if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", mode.label || "原理图解");
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    }

    renderHotspotButtons();
    equipSvgHotspots();

    if (hotspots.length) {
      updateDetail(hotspots[0].id);
    } else {
      updateDetail(null);
    }
  }

  /* SVG 热点点击 / 键盘触发（事件委托，切换 mode 后依然有效） */
  canvasEl.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-hotspot]") : null;
    if (target && canvasEl.contains(target)) {
      updateDetail(target.getAttribute("data-hotspot"));
    }
  });

  canvasEl.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target instanceof Element ? event.target.closest("[data-hotspot]") : null;
    if (!target || !canvasEl.contains(target)) return;
    event.preventDefault();
    updateDetail(target.getAttribute("data-hotspot"));
  });

  renderModeButtons();

  if (modes.length) {
    setMode(0);
  } else {
    canvasEl.innerHTML = normalizeSvgMarkup("", "原理图解");
    renderHotspotButtons();
    updateDetail(null);
  }

  return {
    setMode,
    selectHotspot: (id) => updateDetail(id),
    get selectedId() {
      return selectedId;
    },
  };
}
