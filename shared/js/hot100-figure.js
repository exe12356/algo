/* ==========================================================================
   hot100-figure.js — Hot 100 高级交互图控制器（Spec 6.6）
   - 复用 diagram.js 的热点 / 视角 / 无障碍行为（click、Enter/Space、.is-selected）
   - 新增 before/after 滑杆：两层 SVG + clip-path，随 range 变化
   - 新增可拖拽图元（data-draggable，axis/min/max 更新位置与说明）
   - 图例开关（data-legend-group），热点含 relatedFrame 时派发 algo:hot100-jumpframe
   依赖：lesson.css（.diagram-*）、tokens.css
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value).replace(
    /[&<>"']/g,
    (char) => HTML_ESCAPES[char]
  );
}

function normalizeSvgMarkup(markup, label) {
  const source = String(markup || "").trim();
  if (!source) {
    return '<svg viewBox="0 0 760 360" role="img" aria-label="' + escapeHtml(label || "原理图解") + '"><text x="380" y="180" text-anchor="middle" fill="currentColor" font-size="16">暂无图解内容</text></svg>';
  }
  if (/<svg[\s>]/i.test(source)) return source;
  return '<svg viewBox="0 0 760 360" role="img" aria-label="' + escapeHtml(label || "原理图解") + '">' + source + '</svg>';
}

function clampValue(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function parseNumber(value) {
  const n = parseFloat(value);
  return isNaN(n) ? null : n;
}

function normalizeLegendEntry(entry) {
  if (typeof entry === "string") return { name: entry, label: entry };
  if (entry && typeof entry === "object") {
    const name = entry.name || entry.id || entry.label || "图例";
    return { name: name, label: entry.label || entry.name || name };
  }
  return null;
}

function getNodeCoord(node, axis) {
  if (axis === "x") {
    const x = parseNumber(node.getAttribute("x"));
    if (x !== null) return x;
    const t = node.getAttribute("transform") || "";
    const m = /translate\(\s*(-?[\d.]+)/.exec(t);
    if (m) return parseFloat(m[1]);
  } else {
    const y = parseNumber(node.getAttribute("y"));
    if (y !== null) return y;
    const t = node.getAttribute("transform") || "";
    const m = /translate\(\s*[-\d.]+\s*,\s*(-?[\d.]+)/.exec(t);
    if (m) return parseFloat(m[1]);
  }
  return 0;
}

function setNodeCoord(node, axis, value) {
  if (axis === "x") {
    if (node.getAttribute("x") !== null) {
      node.setAttribute("x", String(value));
      return;
    }
  } else if (node.getAttribute("y") !== null) {
    node.setAttribute("y", String(value));
    return;
  }
  const t = node.getAttribute("transform") || "";
  const nums = (t.match(/-?[\d.]+/g) || []).slice(0, 2).map(Number);
  if (nums.length < 2) return;
  if (axis === "x") nums[0] = value;
  else nums[1] = value;
  node.setAttribute("transform", "translate(" + nums[0] + ", " + nums[1] + ")");
}

function clientToSvgPoint(svg, clientX, clientY) {
  try {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(clientX, clientY);
    return pt.matrixTransform(ctm.inverse());
  } catch (err) {
    return null;
  }
}

export function mountInteractiveFigure(container, config, options) {
  if (!container) return null;

  const cfg = config && typeof config === "object" ? config : {};

  const modes = Array.isArray(cfg.svgModes) ? cfg.svgModes.filter(Boolean) : [];
  let beforeAfterList = Array.isArray(cfg.beforeAfter) ? cfg.beforeAfter.filter(Boolean) : [];
  if (!beforeAfterList.length) {
    for (const m of modes) {
      if (m && Array.isArray(m.beforeAfter)) {
        for (const g of m.beforeAfter) if (g) beforeAfterList.push(g);
      }
    }
  }
  const draggables = [];
  if (Array.isArray(cfg.draggables)) for (const d of cfg.draggables) if (d) draggables.push(d);
  for (const m of modes) {
    if (m && Array.isArray(m.draggables)) for (const d of m.draggables) if (d) draggables.push(d);
  }
  const dragDefById = {};
  draggables.forEach((d) => { dragDefById[d.id] = d; });

  const legendGroups = [];
  if (Array.isArray(cfg.legend)) for (const g of cfg.legend) { const n = normalizeLegendEntry(g); if (n) legendGroups.push(n); }
  for (const m of modes) {
    if (m && Array.isArray(m.legend)) for (const g of m.legend) { const n = normalizeLegendEntry(g); if (n) legendGroups.push(n); }
  }

  const frameLinks = (cfg.frameLinks && typeof cfg.frameLinks === "object") ? cfg.frameLinks : {};

  const instruction = cfg.instruction || "点击图形中的高亮区域，或点击下方热点按钮，查看关键位置的详细解释。";
  const title = cfg.title || cfg.id || "Hot 100 交互图";
  const caption = cfg.caption || "";

  const headHtml =
    '<div class="hot100-figure-head"><div class="hot100-figure-title">' +
    escapeHtml(title) +
    "</div>" +
    (caption ? '<div class="hot100-figure-caption">' + escapeHtml(caption) + "</div>" : "") +
    "</div>";
  container.innerHTML = headHtml + `
<div class="diagram-box">
  <div class="diagram-toolbar">
    <div class="diagram-modes" role="tablist" aria-label="图解视角切换"></div>
    <div class="diagram-instruction">${escapeHtml(instruction)}</div>
  </div>
  <div class="hot100-compare" data-hot100-compare></div>
  <div class="hot100-legend" role="group" aria-label="图例开关"></div>
  <div class="diagram-canvas"></div>
  <div class="diagram-hotspots" role="group" aria-label="热点快捷选择"></div>
  <div class="diagram-detail" aria-live="polite">
    <div class="diagram-detail-title"></div>
    <div class="diagram-detail-body"></div>
  </div>
</div>`;

  const modesEl = container.querySelector(".diagram-modes");
  const canvasEl = container.querySelector(".diagram-canvas");
  const hotspotsEl = container.querySelector(".diagram-hotspots");
  const detailTitleEl = container.querySelector(".diagram-detail-title");
  const detailBodyEl = container.querySelector(".diagram-detail-body");
  const compareRoot = container.querySelector(".hot100-compare");
  const legendRoot = container.querySelector(".hot100-legend");

  let modeIndex = 0;
  let hotspots = [];
  let selectedId = null;
  let hotspotButtons = [];

  function currentMode() {
    return modes[modeIndex] || null;
  }

  function allHotspots() {
    const out = [];
    for (const m of modes) {
      if (m && Array.isArray(m.hotspots)) for (const h of m.hotspots) if (h) out.push(h);
    }
    return out;
  }

  function findHotspot(id) {
    return allHotspots().find((h) => h && h.id === id) || null;
  }

  /* ---------------- 模式渲染 ---------------- */

  function renderModeButtons() {
    if (!modesEl) return;
    modesEl.innerHTML = modes
      .map(
        (mode, index) =>
          '<button type="button" class="diagram-mode-btn hot100-mode-btn" data-mode-index="' + index + '" role="tab" aria-selected="false">' +
          escapeHtml(mode.label || "视角 " + (index + 1)) +
          "</button>"
      )
      .join("");

    Array.from(modesEl.querySelectorAll(".diagram-mode-btn")).forEach((button) => {
      button.addEventListener("click", () => {
        setModeInternal(Number(button.getAttribute("data-mode-index")));
      });
    });
  }

  function renderHotspotButtons() {
    if (!hotspotsEl) return;
    hotspotsEl.innerHTML = hotspots
      .map(
        (hotspot) =>
          '<button type="button" class="diagram-hotspot-btn hot100-hotspot-btn" data-hotspot="' + escapeHtml(hotspot.id || "") + '" aria-pressed="false"><span aria-hidden="true">◈</span>' +
          escapeHtml(hotspot.title || hotspot.id || "") +
          "</button>"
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
    if (!canvasEl) return;
    const svg = canvasEl.querySelector("svg");
    if (!svg) return;
    svg.querySelectorAll("[data-hotspot]").forEach((node) => {
      node.classList.add("diagram-hotspot");
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      const id = node.getAttribute("data-hotspot");
      const hs = findHotspot(id);
      if (hs && hs.title) {
        node.setAttribute("aria-label", escapeHtml(hs.title));
      }
    });
  }

  function setModeInternal(index) {
    if (!modes.length) return;
    modeIndex = clampValue(Number(index) || 0, 0, modes.length - 1);
    const mode = modes[modeIndex];
    if (!mode) return;

    if (modesEl) {
      Array.from(modesEl.querySelectorAll(".diagram-mode-btn")).forEach((button, buttonIndex) => {
        const active = buttonIndex === modeIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    hotspots = Array.isArray(mode.hotspots) ? mode.hotspots.filter(Boolean) : [];
    canvasEl.innerHTML = normalizeSvgMarkup(mode.svgMarkup, mode.label);
    const svg = canvasEl.querySelector("svg");
    if (svg) {
      if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", mode.label || "原理图解");
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    }

    renderHotspotButtons();
    equipSvgHotspots();
    equipDraggables();

    if (hotspots.length) {
      updateDetail(hotspots[0].id);
    } else {
      updateDetail(null);
    }
  }

  /* ---------------- 热点选择 / 说明卡 ---------------- */

  function updateDetail(id) {
    selectedId = id || null;
    const hotspot = id ? findHotspot(id) : null;

    if (detailTitleEl) {
      detailTitleEl.textContent = hotspot ? (hotspot.title || "热点说明") : "点击热点查看说明";
    }
    if (detailBodyEl) {
      detailBodyEl.textContent = hotspot
        ? hotspot.detail || ""
        : "将鼠标移到图形中的虚线区域，或点击下方按钮查看每个关键位置的详细解释。";
    }

    if (canvasEl) {
      canvasEl.querySelectorAll("[data-hotspot]").forEach((node) => {
        node.classList.toggle("is-selected", node.getAttribute("data-hotspot") === id);
      });
    }
    if (hotspotButtons) {
      hotspotButtons.forEach((button) => {
        const isSelected = button.getAttribute("data-hotspot") === id;
        button.classList.toggle("is-selected", isSelected);
        button.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });
    }

    if (hotspot && (hotspot.relatedFrame != null || (frameLinks[hotspot.id] != null))) {
      dispatchJumpFrame(hotspot.id);
    }
  }

  function selectHotspot(id) {
    if (id == null) {
      if (hotspots.length) updateDetail(hotspots[0].id);
      else updateDetail(null);
      return;
    }
    updateDetail(id);
  }

  /* ---------------- 跳帧事件 ---------------- */

  function dispatchJumpFrame(hotspotId) {
    const hs = findHotspot(hotspotId);
    if (!hs) return;
    let frame = null;
    if (hs.relatedFrame != null) frame = hs.relatedFrame;
    if (frameLinks && frameLinks[hotspotId] && frameLinks[hotspotId].frame != null) {
      frame = frameLinks[hotspotId].frame;
    }
    if (frame == null) return;
    let sceneId = null;
    if (frameLinks && frameLinks[hotspotId]) sceneId = frameLinks[hotspotId].sceneId || null;
    container.dispatchEvent(
      new CustomEvent("algo:hot100-jumpframe", { detail: { sceneId: sceneId, frame: frame } })
    );
  }

  function jumpToFrame(frame) {
    if (frame == null) return;
    const hs = allHotspots().find(
      (h) =>
        h &&
        ((h.relatedFrame != null && String(h.relatedFrame) === String(frame)) ||
          (frameLinks[h.id] && frameLinks[h.id].frame === frame))
    );
    if (!hs) return;
    selectHotspot(hs.id);
    dispatchJumpFrame(hs.id);
  }

  /* ---------------- before/after 滑杆 ---------------- */

  function buildCompareSvgEl(markup, className, label) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 760 360");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", escapeHtml(label || "图层"));
    svg.setAttribute("class", className);
    svg.innerHTML = String(markup || "");
    return svg;
  }

  function setBaState(index, percent) {
    const ba = compareRoot.querySelector('[data-hot100-ba="' + index + '"]');
    if (!ba) return;
    const input = ba.querySelector("input.hot100-ba-range");
    if (input) input.value = String(percent);
    const pct = ba.querySelector(".hot100-ba-percent");
    if (pct) pct.textContent = percent + "%";
    const beforeSvg = ba.querySelector(".hot100-ba-svg-before");
    if (beforeSvg) beforeSvg.style.clipPath = "inset(0 0 " + (100 - percent) + "% 0)";
    const afterSvg = ba.querySelector(".hot100-ba-svg-after");
    if (afterSvg) afterSvg.style.clipPath = "inset(" + percent + "% 0 0 0)";
  }

  function renderCompare() {
    if (!compareRoot) return;
    beforeAfterList.forEach((g, index) => {
      const ba = document.createElement("div");
      ba.className = "hot100-ba";
      ba.setAttribute("data-hot100-ba", String(index));
      const beforeLabel = g.beforeLabel || "Before";
      const afterLabel = g.afterLabel || "After";
      const sliderLabel = g.sliderLabel || "对比滑杆";

      const beforeSide = document.createElement("span");
      beforeSide.className = "hot100-ba-side hot100-ba-side-before";
      beforeSide.textContent = beforeLabel;
      const afterSide = document.createElement("span");
      afterSide.className = "hot100-ba-side hot100-ba-side-after";
      afterSide.textContent = afterLabel;
      const percent = document.createElement("span");
      percent.className = "hot100-ba-percent";
      percent.textContent = "50%";
      const input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.value = "50";
      input.className = "hot100-ba-range";
      input.setAttribute("aria-label", escapeHtml(sliderLabel));
      ba.appendChild(beforeSide);
      ba.appendChild(input);
      ba.appendChild(afterSide);
      ba.appendChild(percent);

      const beforeSvg = buildCompareSvgEl(g.beforeMarkup, "hot100-ba-svg hot100-ba-svg-before", beforeLabel);
      const afterSvg = buildCompareSvgEl(g.afterMarkup, "hot100-ba-svg hot100-ba-svg-after", afterLabel);
      ba.appendChild(beforeSvg);
      ba.appendChild(afterSvg);

      input.addEventListener("input", function () {
        setBaState(index, clampValue(parseNumber(input.value) || 0, 0, 100));
      });
      setBaState(index, 50);
      compareRoot.appendChild(ba);
    });
  }

  /* ---------------- 图例 ---------------- */

  function renderLegend() {
    if (!legendRoot) return;
    legendGroups.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hot100-legend-btn";
      btn.setAttribute("data-legend-group", g.name);
      btn.setAttribute("aria-pressed", "true");
      btn.textContent = g.label || g.name;
      btn.addEventListener("click", function () {
        const el = container.querySelector('[data-legend-group="' + g.name + '"]:not(.hot100-legend-btn)');
        const wasVisible = el ? el.style.display !== "none" : true;
        setLegend(g.name, !wasVisible);
      });
      legendRoot.appendChild(btn);
    });
  }

  function setLegend(group, enabled) {
    if (!group) return;
    const els = container.querySelectorAll('[data-legend-group="' + group + '"]').filter(function (el) {
      return !el.classList || !el.classList.contains("hot100-legend-btn");
    });
    if (!els.length) return;
    const anyVisible = Array.prototype.some.call(els, function (el) {
      return el.style.display !== "none";
    });
    const next = enabled === undefined ? !anyVisible : Boolean(enabled);
    els.forEach(function (el) {
      el.style.display = next ? "" : "none";
    });
    const btn = container.querySelector('.hot100-legend-btn[data-legend-group="' + group + '"]');
    if (btn) btn.setAttribute("aria-pressed", next ? "true" : "false");
  }

  /* ---------------- 可拖拽图元 ---------------- */

  function equipDraggables() {
    if (!canvasEl) return;
    const svg = canvasEl.querySelector("svg");
    if (!svg) return;
    const nodes = svg.querySelectorAll("[data-draggable]");
    nodes.forEach((node) => {
      node.classList.add("hot100-drag");
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      const id = node.getAttribute("data-draggable");
      const def = dragDefById[id];
      if (def && def.valueLabel) {
        node.setAttribute("aria-label", escapeHtml(def.valueLabel));
      }
    });
  }

  let drag = null;

  function onDragMove(event) {
    if (!drag) return;
    const svg = drag.node.closest("svg");
    if (!svg) return;
    const pt = clientToSvgPoint(svg, event.clientX, event.clientY);
    if (!pt) return;
    const dx = pt.x - drag.startPt.x;
    const dy = pt.y - drag.startPt.y;
    const def = drag.def;
    if (drag.axis === "x" || drag.axis === "both") {
      const nx = clampValue(drag.orig.x + dx, def.min, def.max);
      setNodeCoord(drag.node, "x", nx);
    }
    if (drag.axis === "y" || drag.axis === "both") {
      const ny = clampValue(drag.orig.y + dy, def.min, def.max);
      setNodeCoord(drag.node, "y", ny);
    }
    if (drag.axis === "x" || drag.axis === "both") {
      const value = getNodeCoord(drag.node, "x");
      drag.node.setAttribute("data-drag-value", String(value));
      if (typeof def.onValueText === "function") def.onValueText(value);
      if (def.valueLabel) {
        container.querySelectorAll('[data-drag-label="' + def.id + '"]').forEach(function (el) {
          el.textContent = String(value);
        });
      }
    }
    if (drag.axis === "y" || drag.axis === "both") {
      const value = getNodeCoord(drag.node, "y");
      drag.node.setAttribute("data-drag-value", String(value));
      if (typeof def.onValueText === "function") def.onValueText(value);
      if (def.valueLabel) {
        container.querySelectorAll('[data-drag-label="' + def.id + '"]').forEach(function (el) {
          el.textContent = String(value);
        });
      }
    }
  }

  function onDragUp() {
    drag = null;
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragUp);
  }

  function startDrag(target, def, event) {
    const svg = target.closest("svg");
    if (!svg) return;
    const startPt = clientToSvgPoint(svg, event.clientX, event.clientY);
    if (!startPt) return;
    const axis = def.axis || "x";
    const orig = { x: getNodeCoord(target, "x"), y: getNodeCoord(target, "y") };
    drag = { node: target, def: def, axis: axis, orig: orig, startPt: startPt };
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragUp);
    event.preventDefault();
  }

  function onContainerPointerDown(event) {
    const target = event.target instanceof Element ? event.target.closest("[data-draggable]") : null;
    if (!target || !container.contains(target)) return;
    const id = target.getAttribute("data-draggable");
    const def = dragDefById[id];
    if (!def) return;
    startDrag(target, def, event);
  }

  /* ---------------- 事件委托 ---------------- */

  function onContainerClick(event) {
    const target = event.target instanceof Element ? event.target.closest("[data-hotspot]") : null;
    if (target && container.contains(target)) {
      updateDetail(target.getAttribute("data-hotspot"));
      return;
    }
    const btn = event.target instanceof Element ? event.target.closest(".diagram-hotspot-btn") : null;
    if (btn && container.contains(btn)) {
      updateDetail(btn.getAttribute("data-hotspot"));
    }
  }

  function onContainerKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target instanceof Element ? event.target.closest("[data-hotspot]") : null;
    if (!target || !container.contains(target)) return;
    event.preventDefault();
    updateDetail(target.getAttribute("data-hotspot"));
  }

  /* ---------------- 初始化 ---------------- */

  renderModeButtons();
  renderCompare();
  renderLegend();

  if (modes.length) {
    setModeInternal(0);
  } else {
    canvasEl.innerHTML = normalizeSvgMarkup("", "原理图解");
    renderHotspotButtons();
    equipSvgHotspots();
    updateDetail(null);
  }

  container.addEventListener("click", onContainerClick);
  container.addEventListener("keydown", onContainerKeydown);
  container.addEventListener("pointerdown", onContainerPointerDown);

  function setBeforeAfter(percent) {
    for (let i = 0; i < beforeAfterList.length; i++) {
      setBaState(i, clampValue(parseNumber(percent) || 0, 0, 100));
    }
  }

  function destroy() {
    container.removeEventListener("click", onContainerClick);
    container.removeEventListener("keydown", onContainerKeydown);
    container.removeEventListener("pointerdown", onContainerPointerDown);
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragUp);
    container.innerHTML = "";
  }

  return {
    setMode: function (index) {
      if (modes.length) setModeInternal(index);
    },
    selectHotspot: selectHotspot,
    setBeforeAfter: setBeforeAfter,
    setLegend: setLegend,
    jumpToFrame: jumpToFrame,
    destroy: destroy,
  };
}
