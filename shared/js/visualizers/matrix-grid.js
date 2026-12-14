/* ==========================================================================
   matrix-grid.js — HOT100 6.5 矩阵 / 网格路径可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "matrix-grid",
     cells: [[{ value, state, label }] | 原始值]],
     path?: [[row, col] | { r, c } | 线性下标],
     arrows?: [{ from, to, label, state }],
     layerBounds?: number | [层号 | { top, left, bottom, right }],
     rowMarks?: [标签 | { index, label, state }],
     colMarks?: [标签 | { index, label, state }],
     rotations?: [{ r, c, radius, fromAngle, toAngle, label, state }],
     sidePanel?: [{ label, value, state } | { title, items }]
   }

   绘制要点：
   1. 网格尺寸随行列数与右侧面板自适应，单元格可带值与副标签。
   2. path 绘制路径箭头 + 访问顺序编号；arrows 绘制额外依赖箭头。
   3. layerBounds 绘制四条层边界（数字表示层数 / 环数）。
   4. rotations 绘制四格旋转弧线；行 / 列标记显示在网格外侧。
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_W = 760;
const VIEW_H = 360;

const STATES = ["idle", "active", "swap", "done", "error"];
const STATE_CLASS = {
  idle: "state-idle",
  active: "state-active",
  swap: "state-swap",
  done: "state-done",
  error: "state-error",
};

const MAX_ROWS = 26;
const MAX_COLS = 26;

/* ------------------------------ 基础工具 ------------------------------ */

function prepare(svgEl) {
  if (!svgEl || typeof svgEl.setAttribute !== "function" || typeof document === "undefined") {
    return false;
  }
  svgEl.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
  svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svgEl.setAttribute("class", "viz-svg");
  svgEl.setAttribute("role", "img");
  if (typeof svgEl.replaceChildren === "function") {
    svgEl.replaceChildren();
  } else {
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
  }
  return true;
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((name) => {
    const value = attrs[name];
    if (value === null || value === undefined || value === false) return;
    if (name === "text") {
      node.textContent = String(value);
      return;
    }
    node.setAttribute(name, String(value));
  });
  return node;
}

function addText(parent, content, x, y, className, extra = {}) {
  const node = el("text", Object.assign({ x, y, class: className }, extra));
  node.textContent = content === null || content === undefined ? "" : String(content);
  if (parent) parent.appendChild(node);
  return node;
}

function stateClass(state) {
  return STATE_CLASS[STATES.indexOf(state) >= 0 ? state : "idle"];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function display(value) {
  if (value === null || value === undefined) return "–";
  if (typeof value === "number" && !Number.isFinite(value)) return "–";
  if (typeof value === "object") return "–";
  return String(value);
}

function isCJK(ch) {
  return /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch);
}

function textWidth(str, fontSize) {
  const value = str === null || str === undefined ? "" : String(str);
  let width = 0;
  for (const ch of value) width += isCJK(ch) ? fontSize : fontSize * 0.6;
  return width;
}

function fitText(str, maxWidth, fontSize) {
  const value = str === null || str === undefined ? "" : String(str);
  if (maxWidth <= 0) return "";
  if (textWidth(value, fontSize) <= maxWidth) return value;
  let width = 0;
  let out = "";
  for (const ch of value) {
    const w = isCJK(ch) ? fontSize : fontSize * 0.6;
    if (width + w + fontSize > maxWidth) break;
    out += ch;
    width += w;
  }
  return out ? out + "…" : "…";
}

function drawEmptyState(svgEl, title, hint) {
  svgEl.appendChild(
    el("rect", {
      x: 60,
      y: 92,
      width: 640,
      height: 176,
      rx: 16,
      class: "viz-panel",
      style: "fill: none; stroke-dasharray: 6 5;",
    })
  );
  addText(svgEl, title, 380, 166, "", {
    "text-anchor": "middle",
    "font-size": 15,
    style: "fill: var(--text-muted);",
  });
  if (hint) {
    addText(svgEl, hint, 380, 196, "", {
      "text-anchor": "middle",
      "font-size": 12,
      style: "fill: var(--text-muted);",
    });
  }
}

/* ------------------------------ 数据规整 ------------------------------ */

function normalizeCells(raw) {
  if (!Array.isArray(raw)) return [];
  const rows = [];
  raw.slice(0, MAX_ROWS).forEach((row) => {
    if (!Array.isArray(row)) {
      rows.push([]);
      return;
    }
    rows.push(
      row.slice(0, MAX_COLS).map((cell) => {
        if (cell && typeof cell === "object" && !Array.isArray(cell)) {
          return {
            value: cell.value !== undefined ? cell.value : cell.label,
            label: cell.label !== undefined ? String(cell.label) : "",
            state: cell.state,
          };
        }
        return { value: cell, label: "", state: undefined };
      })
    );
  });
  return rows;
}

function normalizeMarks(raw, total) {
  const marks = new Map();
  if (Array.isArray(raw)) {
    raw.slice(0, 40).forEach((entry, index) => {
      if (entry === null || entry === undefined) return;
      if (typeof entry === "object" && !Array.isArray(entry)) {
        const idxRaw =
          entry.index !== undefined
            ? entry.index
            : entry.idx !== undefined
              ? entry.idx
              : entry.row !== undefined
                ? entry.row
                : entry.col !== undefined
                  ? entry.col
                  : entry.r !== undefined
                    ? entry.r
                    : entry.c !== undefined
                      ? entry.c
                      : index;
        const idx = Math.trunc(toNumber(idxRaw, index));
        if (idx < 0 || idx >= total) return;
        marks.set(idx, {
          label:
            entry.label !== undefined && entry.label !== null
              ? display(entry.label)
              : String(idx),
          state: entry.state,
        });
      } else {
        if (index >= total) return;
        marks.set(index, { label: display(entry), state: undefined });
      }
    });
  }
  return marks;
}

function normalizePath(raw) {
  if (!Array.isArray(raw)) return [];
  const path = [];
  raw.slice(0, 200).forEach((step) => {
    let row = NaN;
    let col = NaN;
    if (Array.isArray(step) && step.length >= 2) {
      row = Number(step[0]);
      col = Number(step[1]);
    } else if (step && typeof step === "object") {
      const rRaw =
        step.r !== undefined
          ? step.r
          : step.row !== undefined
            ? step.row
            : step.rowIndex !== undefined
              ? step.rowIndex
              : step.rowIdx;
      const cRaw =
        step.c !== undefined
          ? step.c
          : step.col !== undefined
            ? step.col
            : step.colIndex !== undefined
              ? step.colIndex
              : step.colIdx;
      if (rRaw !== undefined && cRaw !== undefined) {
        row = Number(rRaw);
        col = Number(cRaw);
      } else {
        const linear = Number(
          step.index !== undefined ? step.index : step.linear !== undefined ? step.linear : NaN
        );
        if (Number.isFinite(linear)) {
          path.push({ linear, state: step.state });
          return;
        }
      }
    } else if (typeof step === "string" && /^\s*-?\d+\s*[,;]\s*-?\d+\s*$/.test(step)) {
      const parts = step.split(/[,;]/);
      row = Number(parts[0]);
      col = Number(parts[1]);
    } else {
      const linear = Number(step);
      if (Number.isFinite(linear)) {
        path.push({ linear, state: undefined });
        return;
      }
    }
    if (Number.isFinite(row) && Number.isFinite(col)) {
      path.push({
        r: Math.trunc(row),
        c: Math.trunc(col),
        state: step && typeof step === "object" ? step.state : undefined,
      });
    }
  });
  return path;
}

function pathToCoords(path, cols, rows) {
  return path
    .map((step) => {
      if (Number.isFinite(step.linear)) {
        const linear = Math.trunc(step.linear);
        if (linear < 0) return null;
        const r = Math.floor(linear / Math.max(1, cols));
        const c = linear % Math.max(1, cols);
        if (r >= rows) return null;
        return { r, c, state: step.state };
      }
      if (step.r >= 0 && step.r < rows && step.c >= 0 && step.c < cols) {
        return step;
      }
      return null;
    })
    .filter(Boolean);
}

function normalizeArrows(raw) {
  if (!Array.isArray(raw)) return [];
  const arrows = [];
  raw.slice(0, 80).forEach((arrow) => {
    if (!arrow || typeof arrow !== "object") return;
    let from = arrow.from;
    let to = arrow.to;
    if (Array.isArray(from)) from = { r: from[0], c: from[1] };
    if (Array.isArray(to)) to = { r: to[0], c: to[1] };
    if (!from || !to) {
      const fr = arrow.fromRow !== undefined ? arrow.fromRow : arrow.r1;
      const fc = arrow.fromCol !== undefined ? arrow.fromCol : arrow.c1;
      const tr = arrow.toRow !== undefined ? arrow.toRow : arrow.r2;
      const tc = arrow.toCol !== undefined ? arrow.toCol : arrow.c2;
      if (fr !== undefined && fc !== undefined && tr !== undefined && tc !== undefined) {
        from = { r: fr, c: fc };
        to = { r: tr, c: tc };
      }
    }
    if (!from || !to) return;
    const fr = Math.trunc(toNumber(from.r !== undefined ? from.r : from.row, -1));
    const fc = Math.trunc(toNumber(from.c !== undefined ? from.c : from.col, -1));
    const tr = Math.trunc(toNumber(to.r !== undefined ? to.r : to.row, -1));
    const tc = Math.trunc(toNumber(to.c !== undefined ? to.c : to.col, -1));
    if (fr < 0 || fc < 0 || tr < 0 || tc < 0) return;
    arrows.push({
      from: { r: fr, c: fc },
      to: { r: tr, c: tc },
      label:
        arrow.label === undefined || arrow.label === null ? "" : String(arrow.label),
      state: arrow.state,
    });
  });
  return arrows;
}

function normalizeLayers(raw) {
  const result = { rings: new Set(), rects: [] };
  if (raw === null || raw === undefined) return result;

  if (typeof raw === "number") {
    const count = Math.max(0, Math.min(13, Math.trunc(raw)));
    for (let i = 0; i < count; i += 1) result.rings.add(i);
    return result;
  }

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    if (raw.layers !== undefined) return normalizeLayers(raw.layers);
    if (raw.count !== undefined) return normalizeLayers(raw.count);
    if (raw.list !== undefined) return normalizeLayers(raw.list);
    if (
      raw.top !== undefined ||
      raw.left !== undefined ||
      raw.r1 !== undefined ||
      raw.r2 !== undefined
    ) {
      const top = Math.trunc(toNumber(raw.top !== undefined ? raw.top : raw.r1, 0));
      const left = Math.trunc(toNumber(raw.left !== undefined ? raw.left : raw.c1, 0));
      const bottom = Math.trunc(
        toNumber(raw.bottom !== undefined ? raw.bottom : raw.r2, top)
      );
      const right = Math.trunc(toNumber(raw.right !== undefined ? raw.right : raw.c2, left));
      result.rects.push({
        top: Math.min(top, bottom),
        left: Math.min(left, right),
        bottom: Math.max(top, bottom),
        right: Math.max(left, right),
      });
    }
    return result;
  }

  if (Array.isArray(raw)) {
    raw.slice(0, 20).forEach((entry) => {
      if (entry === null || entry === undefined) return;
      if (typeof entry === "number") {
        const idx = Math.trunc(entry);
        if (idx >= 0 && idx < 13) result.rings.add(idx);
        return;
      }
      if (typeof entry === "object") {
        const layerRaw =
          entry.layer !== undefined
            ? entry.layer
            : entry.layerIndex !== undefined
              ? entry.layerIndex
              : entry.index;
        if (layerRaw !== undefined) {
          const idx = Math.trunc(toNumber(layerRaw, -1));
          if (idx >= 0 && idx < 13) result.rings.add(idx);
          return;
        }
        const top = Math.trunc(toNumber(entry.top !== undefined ? entry.top : entry.r1, 0));
        const left = Math.trunc(toNumber(entry.left !== undefined ? entry.left : entry.c1, 0));
        const bottom = Math.trunc(
          toNumber(entry.bottom !== undefined ? entry.bottom : entry.r2, top)
        );
        const right = Math.trunc(toNumber(entry.right !== undefined ? entry.right : entry.c2, left));
        result.rects.push({
          top: Math.min(top, bottom),
          left: Math.min(left, right),
          bottom: Math.max(top, bottom),
          right: Math.max(left, right),
        });
      }
    });
  }
  return result;
}

function normalizeRotations(raw) {
  if (!Array.isArray(raw)) return [];
  const rotations = [];
  raw.slice(0, 24).forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    let r = NaN;
    let c = NaN;
    if (entry.center && typeof entry.center === "object") {
      r = Number(entry.center.r !== undefined ? entry.center.r : entry.center.row);
      c = Number(entry.center.c !== undefined ? entry.center.c : entry.center.col);
    } else if (Array.isArray(entry.at)) {
      r = Number(entry.at[0]);
      c = Number(entry.at[1]);
    } else if (Array.isArray(entry.center)) {
      r = Number(entry.center[0]);
      c = Number(entry.center[1]);
    } else {
      r = Number(entry.r !== undefined ? entry.r : entry.row);
      c = Number(entry.c !== undefined ? entry.c : entry.col);
    }
    if (!Number.isFinite(r) || !Number.isFinite(c)) return;
    const fromRaw =
      entry.fromAngle !== undefined
        ? entry.fromAngle
        : entry.from !== undefined
          ? entry.from
          : entry.startAngle !== undefined
            ? entry.startAngle
            : -90;
    const toRaw =
      entry.toAngle !== undefined
        ? entry.toAngle
        : entry.to !== undefined
          ? entry.to
          : entry.endAngle !== undefined
            ? entry.endAngle
            : 0;
    rotations.push({
      r: Math.trunc(r),
      c: Math.trunc(c),
      radius: toNumber(entry.radius, 0),
      fromAngle: toNumber(fromRaw, -90),
      toAngle: toNumber(toRaw, 0),
      label:
        entry.label === undefined || entry.label === null ? "" : String(entry.label),
      state: entry.state,
      index,
    });
  });
  return rotations;
}

function normalizeSidePanel(raw) {
  if (!Array.isArray(raw)) return [];
  const rows = [];
  raw.slice(0, 12).forEach((entry, index) => {
    if (entry === null || entry === undefined || entry === false) return;
    if (typeof entry !== "object" || Array.isArray(entry)) {
      rows.push({ label: String(entry), value: "", state: undefined });
      return;
    }
    let label =
      entry.label !== undefined && entry.label !== null
        ? String(entry.label)
        : entry.title !== undefined && entry.title !== null
          ? String(entry.title)
          : "项目 " + (index + 1);
    let value =
      entry.value !== undefined && entry.value !== null
        ? display(entry.value)
        : entry.count !== undefined && entry.count !== null
          ? display(entry.count)
          : entry.badge !== undefined && entry.badge !== null
            ? display(entry.badge)
            : "";
    if (Array.isArray(entry.items)) {
      value = entry.items.slice(0, 5).map(display).join(" · ");
    }
    rows.push({ label, value, state: entry.state });
  });
  return rows;
}

/* ------------------------------ 箭头工具 ------------------------------ */

function arrowPoints(x1, y1, x2, y2, size) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!Number.isFinite(angle) || length < 0.5) return "";
  const s = Math.min(size, length * 0.6);
  const p1x = x2 - s * Math.cos(angle - 0.46);
  const p1y = y2 - s * Math.sin(angle - 0.46);
  const p2x = x2 - s * Math.cos(angle + 0.46);
  const p2y = y2 - s * Math.sin(angle + 0.46);
  return `${x2},${y2} ${p1x},${p1y} ${p2x},${p2y}`;
}

function polar(cx, cy, radius, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

/* ------------------------------ 面板 ------------------------------ */

function drawPanel(svgEl, rows) {
  if (rows.length === 0) return;
  const x = 558;
  const y = 56;
  const width = 186;
  const height = 288;
  const group = el("g", { class: "viz-matrix-panel", "data-id": "matrix-side-panel" });
  group.appendChild(
    el("rect", {
      x,
      y,
      width,
      height,
      rx: 10,
      class: "viz-matrix-panel-box",
    })
  );
  group.appendChild(
    addText(group, "矩阵注释", x + 12, y + 20, "viz-panel-title", {
      "text-anchor": "start",
    })
  );
  group.appendChild(
    el("line", {
      x1: x + 12,
      y1: y + 29,
      x2: x + width - 12,
      y2: y + 29,
      class: "viz-grid-line",
    })
  );

  const rowH = 31;
  const top = y + 40;
  const maxRows = Math.max(1, Math.floor((height - 48) / rowH));
  const visible = rows.slice(0, maxRows);
  visible.forEach((row, index) => {
    const rowY = top + index * rowH;
    group.appendChild(
      el("line", {
        x1: x + 10,
        y1: rowY,
        x2: x + width - 10,
        y2: rowY,
        class: "viz-grid-line",
        style: "opacity: 0.35;",
      })
    );
    group.appendChild(
      addText(
        group,
        fitText(row.label, width - 24, 10.5),
        x + 12,
        rowY + 19,
        `viz-matrix-panel-label ${stateClass(row.state)}`,
        { "text-anchor": "start" }
      )
    );
    if (row.value !== "") {
      group.appendChild(
        addText(
          group,
          fitText(row.value, width - 24, 10.5),
          x + width - 12,
          rowY + 19,
          "viz-matrix-panel-value",
          { "text-anchor": "end" }
        )
      );
    }
  });
  if (rows.length > visible.length) {
    group.appendChild(
      addText(group, `还有 ${rows.length - visible.length} 项`, x + 12, y + height - 9, "viz-panel-empty", {
        "text-anchor": "start",
      })
    );
  }
  svgEl.appendChild(group);
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {object} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const cells = normalizeCells(data.cells);
  const rows = cells.length;
  let cols = 0;
  cells.forEach((row) => {
    cols = Math.max(cols, row.length);
  });

  if (rows === 0 || cols === 0) {
    drawEmptyState(svgEl, "暂无矩阵数据", "请提供非空的 cells 二维数组。");
    return;
  }

  const panelRows = normalizeSidePanel(data.sidePanel);
  const hasPanel = panelRows.length > 0;
  const areaLeft = 40;
  const areaRight = hasPanel ? 542 : 740;
  const areaTop = 48;
  const areaBottom = 346;

  const path = pathToCoords(normalizePath(data.path), cols, rows);
  const arrows = normalizeArrows(data.arrows);
  const layers = normalizeLayers(data.layerBounds);
  const rotations = normalizeRotations(data.rotations);
  const rowMarks = normalizeMarks(data.rowMarks, rows);
  const colMarks = normalizeMarks(data.colMarks, cols);

  const availW = Math.max(40, areaRight - areaLeft);
  const availH = Math.max(40, areaBottom - areaTop);
  const size = Math.max(6, Math.min(54, availW / cols, availH / rows));
  const gap = size >= 28 ? 4 : size >= 18 ? 3 : size >= 12 ? 2 : 1;
  const side = Math.max(4, size - gap);
  const gridW = cols * size;
  const gridH = rows * size;
  const startX = areaLeft + (availW - gridW) / 2;
  const startY = areaTop + (availH - gridH) / 2;
  const centerX = (r, c) => startX + c * size + size / 2;
  const centerY = (r) => startY + r * size + size / 2;

  // 顶部统计
  const stats = [
    `${rows} × ${cols}`,
    `路径 ${path.length} 步`,
    layers.rings.size || layers.rects.length
      ? `层边界 ${layers.rings.size + layers.rects.length}`
      : "层边界 —",
  ];
  svgEl.appendChild(
    addText(svgEl, stats.join("   ·   "), areaLeft, 24, "viz-matrix-stat", {
      "text-anchor": "start",
    })
  );
  if (rows >= MAX_ROWS || cols >= MAX_COLS) {
    svgEl.appendChild(
      addText(svgEl, "已截断超大网格", areaRight, 24, "viz-panel-empty", {
        "text-anchor": "end",
      })
    );
  }

  // 层边界（先画，避免覆盖单元格）
  const layerGroup = el("g", { class: "viz-matrix-layer-layer", "data-id": "matrix-layers" });
  layers.rings.forEach((ring) => {
    if (ring * 2 >= rows || ring * 2 >= cols) return;
    const x = startX + ring * size + gap / 2;
    const y = startY + ring * size + gap / 2;
    const width = Math.max(1, (cols - ring * 2) * size - gap);
    const height = Math.max(1, (rows - ring * 2) * size - gap);
    const rect = el("rect", {
      x,
      y,
      width,
      height,
      rx: Math.min(10, size * 0.3),
      class: "viz-matrix-layer",
      "data-id": `layer-${ring}`,
    });
    rect.appendChild(el("title", { text: `第 ${ring} 层边界` }));
    layerGroup.appendChild(rect);
  });
  layers.rects.forEach((bounds, index) => {
    const top = clamp(bounds.top, 0, rows - 1);
    const left = clamp(bounds.left, 0, cols - 1);
    const bottom = clamp(bounds.bottom, top, rows - 1);
    const right = clamp(bounds.right, left, cols - 1);
    layerGroup.appendChild(
      el("rect", {
        x: startX + left * size + gap / 2,
        y: startY + top * size + gap / 2,
        width: (right - left + 1) * size - gap,
        height: (bottom - top + 1) * size - gap,
        rx: 6,
        class: "viz-matrix-layer",
        "data-id": `layer-rect-${index}`,
      })
    );
  });
  svgEl.appendChild(layerGroup);

  // 单元格
  const cellGroup = el("g", { class: "viz-matrix-cells" });
  cells.forEach((row, r) => {
    for (let c = 0; c < cols; c += 1) {
      const cell = row[c] || { value: "", label: "", state: undefined };
      const x = startX + c * size + gap / 2;
      const y = startY + r * size + gap / 2;
      const group = el("g", {
        class: `viz-cell viz-matrix-cell ${stateClass(cell.state)}`,
        "data-id": `cell-${r}-${c}`,
        "data-hotspot": "matrix-cell",
      });
      group.appendChild(
        el("title", {
          text: `(${r}, ${c}) = ${display(cell.value)}${
            cell.label ? " · " + cell.label : ""
          }`,
        })
      );
      group.appendChild(
        el("rect", {
          x,
          y,
          width: side,
          height: side,
          rx: Math.min(7, side * 0.18),
          class: "viz-matrix-cell-box",
        })
      );
      const fontSize = clamp(side * 0.38, 7, 14);
      if (cell.label && side >= 30) {
        group.appendChild(
          addText(
            group,
            fitText(display(cell.value), side - 5, fontSize),
            x + side / 2,
            y + side / 2 - 2,
            "viz-value",
            { "text-anchor": "middle", style: `font-size:${fontSize}px` }
          )
        );
        group.appendChild(
          addText(group, fitText(cell.label, side - 5, 8), x + side / 2, y + side - 5, "viz-index", {
            "text-anchor": "middle",
          })
        );
      } else if (side >= 13) {
        group.appendChild(
          addText(
            group,
            fitText(display(cell.value), side - 5, fontSize),
            x + side / 2,
            y + side / 2 + fontSize * 0.34,
            "viz-value",
            { "text-anchor": "middle", style: `font-size:${fontSize}px` }
          )
        );
      }
      cellGroup.appendChild(group);
    }
  });
  svgEl.appendChild(cellGroup);

  // 路径 + 顺序编号
  if (path.length > 0) {
    const pathGroup = el("g", { class: "viz-matrix-path-group", "data-edge": "path" });
    for (let i = 0; i < path.length - 1; i += 1) {
      const from = path[i];
      const to = path[i + 1];
      const x1 = centerX(from.r, from.c);
      const y1 = centerY(from.r);
      const x2 = centerX(to.r, to.c);
      const y2 = centerY(to.r);
      pathGroup.appendChild(
        el("line", {
          x1,
          y1,
          x2,
          y2,
          class: "viz-matrix-path",
          "data-edge": `path-${i}`,
        })
      );
      const head = arrowPoints(x1, y1, x2, y2, Math.max(5, Math.min(10, size * 0.22)));
      if (head) {
        pathGroup.appendChild(
          el("polygon", {
            points: head,
            class: "viz-arrowhead state-active",
          })
        );
      }
    }
    path.forEach((step, index) => {
      const cx = centerX(step.r, step.c);
      const cy = centerY(step.r);
      const radius = clamp(size * 0.17, 5, 8);
      const badge = el("g", {
        class: "viz-matrix-order",
        "data-id": `path-step-${index}`,
        "data-hotspot": "matrix-path-step",
      });
      badge.appendChild(el("title", { text: `第 ${index + 1} 步：(${step.r}, ${step.c})` }));
      badge.appendChild(
        el("circle", {
          cx: cx + size / 2 - radius - 2,
          cy: cy - size / 2 + radius + 2,
          r: radius,
          class: "viz-matrix-order-badge",
        })
      );
      badge.appendChild(
        addText(
          badge,
          index + 1 > 99 ? "99+" : String(index + 1),
          cx + size / 2 - radius - 2,
          cy - size / 2 + radius + 4,
          "viz-matrix-order-text",
          {
            "text-anchor": "middle",
            style: `font-size:${index + 1 > 99 ? 6 : radius >= 7 ? 8 : 7}px`,
          }
        )
      );
      pathGroup.appendChild(badge);
    });
    svgEl.appendChild(pathGroup);
  }

  // 额外依赖箭头
  if (arrows.length > 0) {
    const arrowGroup = el("g", { class: "viz-matrix-arrows" });
    arrows.forEach((arrow, index) => {
      if (
        arrow.from.r < 0 ||
        arrow.from.c < 0 ||
        arrow.from.r >= rows ||
        arrow.from.c >= cols ||
        arrow.to.r < 0 ||
        arrow.to.c < 0 ||
        arrow.to.r >= rows ||
        arrow.to.c >= cols
      ) {
        return;
      }
      const x1 = centerX(arrow.from.r, arrow.from.c);
      const y1 = centerY(arrow.from.r);
      const x2 = centerX(arrow.to.r, arrow.to.c);
      const y2 = centerY(arrow.to.r);
      const state = STATES.indexOf(arrow.state) >= 0 ? arrow.state : "idle";
      arrowGroup.appendChild(
        el("line", {
          x1,
          y1,
          x2,
          y2,
          class: `viz-edge viz-matrix-arrow ${stateClass(state)}`,
          "data-edge": `arrow-${index}`,
        })
      );
      const head = arrowPoints(x1, y1, x2, y2, Math.max(5, Math.min(10, size * 0.22)));
      if (head) {
        arrowGroup.appendChild(
          el("polygon", {
            points: head,
            class: `viz-arrowhead ${stateClass(state)}`,
          })
        );
      }
      if (arrow.label) {
        // 竖直/水平箭头的中点标签会压住单元格文字：竖直箭头右移、水平箭头上移
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2 - 5;
        const isVertical = Math.abs(x2 - x1) < Math.max(4, size * 0.3);
        const isHorizontal = Math.abs(y2 - y1) < Math.max(4, size * 0.3);
        const labelX = isVertical ? midX + size * 0.55 : midX;
        const labelY = isHorizontal ? midY - size * 0.35 : midY;
        arrowGroup.appendChild(
          addText(
            arrowGroup,
            fitText(arrow.label, 60, 9),
            labelX,
            labelY,
            "viz-edge-label",
            {
              "text-anchor": isVertical ? "start" : "middle",
              style:
                "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
            }
          )
        );
      }
    });
    svgEl.appendChild(arrowGroup);
  }

  // 旋转弧线
  if (rotations.length > 0) {
    const rotationGroup = el("g", { class: "viz-matrix-rotations" });
    rotations.forEach((rotation) => {
      if (
        rotation.r < 0 ||
        rotation.r >= rows ||
        rotation.c < 0 ||
        rotation.c >= cols
      ) {
        return;
      }
      const cx = centerX(rotation.r, rotation.c);
      const cy = centerY(rotation.r);
      const radius = clamp(
        rotation.radius > 0 ? rotation.radius : size * 0.85,
        7,
        Math.max(9, size * 1.4)
      );
      const start = polar(cx, cy, radius, rotation.fromAngle);
      const end = polar(cx, cy, radius, rotation.toAngle);
      let delta = rotation.toAngle - rotation.fromAngle;
      if (Math.abs(delta) > 360) delta = delta % 360;
      const largeArc = Math.abs(delta) > 180 ? 1 : 0;
      const sweep = delta >= 0 ? 1 : 0;
      const state = STATES.indexOf(rotation.state) >= 0 ? rotation.state : "swap";
      const d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius.toFixed(
        2
      )} ${radius.toFixed(2)} 0 ${largeArc} ${sweep} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
      const group = el("g", {
        class: `viz-matrix-rot ${stateClass(state)}`,
        "data-id": `rotation-${rotation.index}`,
        "data-hotspot": "matrix-rotation",
      });
      group.appendChild(
        el("title", {
          text: rotation.label || `旋转弧 ${rotation.fromAngle}° → ${rotation.toAngle}°`,
        })
      );
      group.appendChild(
        el("path", { d, class: "viz-matrix-rot-path", "data-edge": `rotation-${rotation.index}` })
      );
      const tangent = ((rotation.toAngle + (delta >= 0 ? 90 : -90)) * Math.PI) / 180;
      const tipX = end.x;
      const tipY = end.y;
      const sizeHead = 6;
      const p1x = tipX - sizeHead * Math.cos(tangent - 0.5);
      const p1y = tipY - sizeHead * Math.sin(tangent - 0.5);
      const p2x = tipX - sizeHead * Math.cos(tangent + 0.5);
      const p2y = tipY - sizeHead * Math.sin(tangent + 0.5);
      group.appendChild(
        el("polygon", {
          points: `${tipX},${tipY} ${p1x},${p1y} ${p2x},${p2y}`,
          class: "viz-matrix-rot-head",
        })
      );
      const labelPos = polar(cx, cy, radius + 11, rotation.fromAngle + delta / 2);
      group.appendChild(
        addText(
          group,
          fitText(rotation.label || "旋转", 62, 9),
          labelPos.x,
          labelPos.y,
          "viz-matrix-rot-label",
          {
            "text-anchor": "middle",
            style:
              "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
          }
        )
      );
      rotationGroup.appendChild(group);
    });
    svgEl.appendChild(rotationGroup);
  }

  // 行 / 列标记
  for (let r = 0; r < rows; r += 1) {
    const mark = rowMarks.get(r);
    const label = mark ? mark.label : String(r);
    const state = mark ? stateClass(mark.state) : "";
    if (size >= 11 || r % 2 === 0) {
      svgEl.appendChild(
        addText(
          svgEl,
          fitText(label, 26, 9.5),
          startX - 7,
          centerY(r) + 3.5,
          `viz-matrix-mark ${state}`.trim(),
          { "text-anchor": "end" }
        )
      );
    }
  }
  for (let c = 0; c < cols; c += 1) {
    const mark = colMarks.get(c);
    const label = mark ? mark.label : String(c);
    const state = mark ? stateClass(mark.state) : "";
    if (size >= 11 || c % 2 === 0) {
      svgEl.appendChild(
        addText(
          svgEl,
          fitText(label, 26, 9.5),
          centerX(0, c),
          startY - 7,
          `viz-matrix-mark ${state}`.trim(),
          { "text-anchor": "middle" }
        )
      );
    }
  }

  drawPanel(svgEl, panelRows);

  // 收尾避让兜底：单元格文字优先，箭头标签与旋转标签按放置顺序避让，
  // 重叠超过 35% 的低优先级文字移除（信息在 <title> / 侧栏中保留）
  declutterMatrixTexts(svgEl);
}

/** 渲染收尾的文本避让：单元格文字 > 箭头标签 > 旋转弧线标签 */
function declutterMatrixTexts(svgEl) {
  const rounds = ["text.viz-index", ".viz-edge-label", ".viz-matrix-rot-label"];
  const placed = [];
  for (const sel of rounds) {
    svgEl.querySelectorAll(sel).forEach((textNode) => {
      let bbox;
      try {
        bbox = textNode.getBBox();
      } catch (e) {
        return;
      }
      if (!bbox || !Number.isFinite(bbox.x) || !Number.isFinite(bbox.width)) return;
      if (bbox.width === 0 || bbox.height === 0) return;
      const box = { x: bbox.x, y: bbox.y, w: bbox.width, h: bbox.height };
      let blocked = false;
      for (const other of placed) {
        const ix = Math.min(box.x + box.w, other.x + other.w) - Math.max(box.x, other.x);
        const iy = Math.min(box.y + box.h, other.y + other.h) - Math.max(box.y, other.y);
        if (ix > 0 && iy > 0) {
          const ratio = (ix * iy) / (Math.min(box.w * box.h, other.w * other.h) || 1);
          if (ratio > 0.35) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        if (textNode.parentNode) textNode.parentNode.removeChild(textNode);
        return;
      }
      placed.push(box);
    });
  }
}

export default render;
