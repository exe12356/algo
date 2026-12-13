/* ==========================================================================
   matrix-dp.js — 二维 DP 填表 / 状态依赖箭头（纯原生 SVG，零依赖）
   适用专题：16 动态规划（0-1 背包、编辑距离、不同路径）

   数据契约（SPEC 6.6）：
   {
     type: "matrix-dp",
     colHeaders: string[],
     rowHeaders: string[],
     cells: [[{ value, state? }]],
     currentCell?: { row, col },
     dependencies?: [{ row, col, label? }],
     formulaText?: string
   }

   布局要点：
   1. 顶部公式条（.viz-formula）单独占一条 30px 高度，矩阵整体下移，互不遮挡；
   2. 矩阵按可用宽高自动缩放格子尺寸并居中，带行 / 列表头（超长自动截断）；
   3. currentCell 用外圈强调描边；依赖来源到当前格的箭头为虚线曲线（同行/同列走直线），
      并在中点显示可选的来源 label。
   ========================================================================== */

const NS = "http://www.w3.org/2000/svg";
const STATES = ["idle", "active", "swap", "done", "error"];
const HALO_STYLE =
  "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px; stroke-linejoin: round;";

let markerSeq = 0;

/* ---------- 基础工具 ---------- */

function createSvgNode(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  if (attrs) {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value === null || value === undefined) continue;
      if (key === "text") node.textContent = String(value);
      else node.setAttribute(key, String(value));
    }
  }
  return node;
}

function append(parent, child) {
  if (parent && child) parent.appendChild(child);
  return child;
}

function addText(parent, content, attrs) {
  const node = createSvgNode("text", attrs || {});
  node.textContent = content === null || content === undefined ? "" : String(content);
  if (parent) parent.appendChild(node);
  return node;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function stateClass(state) {
  return "state-" + (STATES.indexOf(state) >= 0 ? state : "idle");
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
  const ellipsisWidth = fontSize;
  let width = 0;
  let out = "";
  for (const ch of value) {
    const w = isCJK(ch) ? fontSize : fontSize * 0.6;
    if (width + w + ellipsisWidth > maxWidth) break;
    out += ch;
    width += w;
  }
  return out ? out + "…" : "…";
}

function setupSvg(svgEl) {
  svgEl.setAttribute("viewBox", "0 0 760 360");
  svgEl.setAttribute("class", "viz-svg");
  svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svgEl.setAttribute("role", "img");
  if (typeof svgEl.replaceChildren === "function") {
    svgEl.replaceChildren();
  } else {
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
  }
}

function drawEmpty(svgEl, title, hint) {
  append(
    svgEl,
    createSvgNode("rect", {
      x: 60,
      y: 92,
      width: 640,
      height: 176,
      rx: 16,
      class: "viz-panel",
      style: "fill: none; stroke-dasharray: 6 5;",
    })
  );
  addText(svgEl, title || "暂无 DP 表数据", {
    x: 380,
    y: 166,
    "text-anchor": "middle",
    "font-size": 15,
    style: "fill: var(--text-muted);",
  });
  if (hint) {
    addText(svgEl, hint, {
      x: 380,
      y: 196,
      "text-anchor": "middle",
      "font-size": 12,
      style: "fill: var(--text-muted);",
    });
  }
}

function ensureAccentMarker(svgEl) {
  markerSeq += 1;
  const id = "viz-dp-arrow-" + markerSeq;
  const defs = createSvgNode("defs");
  const marker = createSvgNode("marker", {
    id,
    viewBox: "0 0 8 8",
    refX: 6.4,
    refY: 4,
    markerWidth: 6.5,
    markerHeight: 6.5,
    orient: "auto-start-reverse",
    markerUnits: "strokeWidth",
  });
  append(
    marker,
    createSvgNode("path", {
      d: "M0.6,0.9 L7,4 L0.6,7.1 L2.1,4 Z",
      style: "fill: var(--accent); stroke: none;",
    })
  );
  append(defs, marker);
  append(svgEl, defs);
  return id;
}

/* ---------- 绘制 ---------- */

function drawFormula(svgEl, formulaText) {
  append(
    svgEl,
    createSvgNode("rect", {
      x: 20,
      y: 12,
      width: 720,
      height: 30,
      rx: 8,
      class: "viz-panel",
    })
  );
  addText(svgEl, fitText(formulaText, 696, 12), {
    x: 32,
    y: 27.5,
    "dominant-baseline": "central",
    "font-size": 12,
    class: "viz-formula",
  });
}

function buildMatrix(svgEl, data, top) {
  const cells = data.cells;
  const rows = cells.length;
  let cols = 0;
  for (const row of cells) {
    if (Array.isArray(row)) cols = Math.max(cols, row.length);
  }
  if (!rows || !cols) return null;

  const colHeaders = Array.isArray(data.colHeaders) ? data.colHeaders : [];
  const rowHeaders = Array.isArray(data.rowHeaders) ? data.rowHeaders : [];

  const left = 20;
  const right = 740;
  const bottom = 338;

  // 左侧行表头预留宽度
  let gutter = 0;
  if (rowHeaders.length) {
    let maxW = 0;
    for (const header of rowHeaders) {
      maxW = Math.max(maxW, textWidth(header, 11));
    }
    gutter = clamp(maxW + 14, 22, 86);
  }
  const headerH = colHeaders.length ? 22 : 0;

  const availW = right - left - gutter;
  const availH = bottom - top - headerH;
  if (availW <= 0 || availH <= 0) return null;

  const unit = Math.min(availW / cols, availH / rows);
  const cellW = Math.max(5, unit);
  const cellH = Math.max(5, unit);
  const gap = unit >= 20 ? 3 : unit >= 10 ? 2 : 1;

  const totalW = cols * cellW;
  const totalH = rows * cellH;
  const startX = left + gutter + (availW - totalW) / 2;
  const startY = top + headerH + (availH - totalH) / 2;

  const pos = [];
  for (let r = 0; r < rows; r += 1) {
    pos.push([]);
    for (let c = 0; c < cols; c += 1) {
      const x = startX + c * cellW + gap / 2;
      const y = startY + r * cellH + gap / 2;
      const w = cellW - gap;
      const h = cellH - gap;
      pos[r].push({
        x,
        y,
        w,
        h,
        cx: x + w / 2,
        cy: y + h / 2,
      });
    }
  }

  const fontSize = clamp(unit * 0.42, 7, 14);

  // 列 / 行表头
  for (let c = 0; c < cols; c += 1) {
    if (!colHeaders.length) break;
    const header = colHeaders[c];
    if (header === undefined || header === null) continue;
    addText(svgEl, fitText(header, cellW + 10, 11), {
      x: clamp(pos[0][c].cx, left + 10, right - 10),
      y: startY - 7,
      "text-anchor": "middle",
      class: "viz-index",
    });
  }
  for (let r = 0; r < rows; r += 1) {
    if (!rowHeaders.length) break;
    const header = rowHeaders[r];
    if (header === undefined || header === null) continue;
    addText(svgEl, fitText(header, gutter - 8, 11), {
      x: startX - 7,
      y: pos[r][0] ? pos[r][0].cy : startY + r * cellH + cellH / 2,
      "text-anchor": "end",
      "dominant-baseline": "central",
      class: "viz-index",
    });
  }

  // 单元格
  for (let r = 0; r < rows; r += 1) {
    const row = Array.isArray(cells[r]) ? cells[r] : [];
    for (let c = 0; c < cols; c += 1) {
      const raw = row[c];
      const rect = pos[r][c];
      const isObject = raw && typeof raw === "object";
      const value = isObject ? raw.value : raw;
      const state = isObject ? raw.state : undefined;

      if (!isObject && (raw === undefined || raw === null)) {
        append(
          svgEl,
          createSvgNode("rect", {
            x: rect.x,
            y: rect.y,
            width: rect.w,
            height: rect.h,
            rx: Math.min(6, unit * 0.12),
            class: "viz-cell state-idle",
            style: "opacity: 0.28;",
          })
        );
        continue;
      }

      const group = createSvgNode("g", { class: "viz-cell " + stateClass(state) });
      append(
        group,
        createSvgNode("rect", {
          x: rect.x,
          y: rect.y,
          width: rect.w,
          height: rect.h,
          rx: Math.min(6, unit * 0.12),
        })
      );
      if (value !== undefined && value !== null && value !== "") {
        addText(group, fitText(value, rect.w - 4, fontSize), {
          x: rect.cx,
          y: rect.cy + 0.5,
          "text-anchor": "middle",
          "dominant-baseline": "central",
          "font-size": fontSize,
          style: "pointer-events: none;",
        });
      }
      append(svgEl, group);
    }
  }

  return { pos, rows, cols, unit, markerTop: top };
}

/** 沿方向 (ux,uy) 从格子中心到矩形边界（含轻微外扩）的距离 */
function boundaryDistance(ux, uy, rect) {
  const halfW = Math.max(rect.w / 2 + 1, 2);
  const halfH = Math.max(rect.h / 2 + 1, 2);
  const denom = Math.max(Math.abs(ux) / halfW, Math.abs(uy) / halfH);
  return denom > 0 ? 1 / denom : 0;
}

function drawDependencies(svgEl, matrix, data, markerId) {
  const deps = Array.isArray(data.dependencies) ? data.dependencies : [];
  const current = data.currentCell;
  if (!current || !deps.length) return;

  const cr = Number(current.row);
  const cc = Number(current.col);
  const target = Number.isInteger(cr) && Number.isInteger(cc) ? matrix.pos[cr] && matrix.pos[cr][cc] : null;
  if (!target) return;

  let index = 0;
  for (const dep of deps) {
    if (!dep || typeof dep !== "object") continue;
    const sr = Number(dep.row);
    const sc = Number(dep.col);
    if (!Number.isInteger(sr) || !Number.isInteger(sc)) continue;
    if (sr === cr && sc === cc) continue;
    const source = matrix.pos[sr] && matrix.pos[sr][sc];
    if (!source) continue;

    const dx = target.cx - source.cx;
    const dy = target.cy - source.cy;
    const length = Math.hypot(dx, dy);
    if (length < 1) continue;
    const ux = dx / length;
    const uy = dy / length;

    const startDist = boundaryDistance(ux, uy, source);
    const endDist = boundaryDistance(ux, uy, target);
    if (startDist + endDist >= length) continue;

    const x1 = source.cx + ux * startDist;
    const y1 = source.cy + uy * startDist;
    const x2 = target.cx - ux * endDist;
    const y2 = target.cy - uy * endDist;

    // 同行 / 同列走直线，斜向依赖走轻微弧线，避免多条箭头完全重合
    const diagonal = sr !== cr && sc !== cc;
    const sign = (sr + sc) % 2 === 0 ? 1 : -1;
    const bow = diagonal ? Math.min(26, length * 0.16) * sign : 0;
    const mx = (x1 + x2) / 2 + -uy * bow;
    const my = (y1 + y2) / 2 + ux * bow;

    // 依赖来源的虚线提示框
    append(
      svgEl,
      createSvgNode("rect", {
        x: source.x - 1.5,
        y: source.y - 1.5,
        width: source.w + 3,
        height: source.h + 3,
        rx: Math.min(6, matrix.unit * 0.14),
        style:
          "fill: none; stroke: var(--algo-active-border); stroke-width: 1.4; stroke-dasharray: 3 2;",
      })
    );

    const path = createSvgNode("path", {
      d: "M" + x1 + "," + y1 + " Q" + mx + "," + my + " " + x2 + "," + y2,
      class: "viz-edge",
      style:
        "stroke: var(--accent); stroke-width: 1.6; stroke-dasharray: 5 4; opacity: 0.9;",
      "marker-end": "url(#" + markerId + ")",
    });
    append(svgEl, path);

    if (
      dep.label !== undefined &&
      dep.label !== null &&
      String(dep.label) !== "" &&
      matrix.unit >= 12
    ) {
      const labelFont = 9;
      // 标签贴在靠近来源格的一侧（32% 处）并沿法线偏移：
      // 多个依赖汇入同一格时，标签分别停在各自来源附近，不会挤成一团。
      const t = 0.32;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
      const lx = clamp(px + uy * 14, 12, 748);
      const ly = clamp(py - ux * 14, 12, 348);
      addText(svgEl, fitText(dep.label, 64, labelFont), {
        x: lx,
        y: ly,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": labelFont,
        style: HALO_STYLE + " fill: var(--accent);",
      });
    }
    index += 1;
    if (index > 48) break; // 防御异常数据导致箭头过多
  }

  // 当前格外圈突出描边（最后画，保证在箭头之上）
  append(
    svgEl,
    createSvgNode("rect", {
      x: target.x - 2.5,
      y: target.y - 2.5,
      width: target.w + 5,
      height: target.h + 5,
      rx: Math.min(8, matrix.unit * 0.16),
      style:
        "fill: none; stroke: var(--accent); stroke-width: 2.6;",
    })
  );
}

/* ---------- 对外入口 ---------- */

export function render(svgEl, payload) {
  if (!svgEl || typeof svgEl.setAttribute !== "function") return;
  setupSvg(svgEl);

  const data = payload && typeof payload === "object" ? payload : {};
  const cells = Array.isArray(data.cells) ? data.cells.filter((row) => Array.isArray(row)) : [];
  if (!cells.length) {
    drawEmpty(svgEl, "暂无 DP 表数据", "等待算法步骤生成二维表格…");
    return;
  }

  const formulaText =
    data.formulaText === undefined || data.formulaText === null ? "" : String(data.formulaText);
  const top = formulaText ? 54 : 20;

  const markerId = ensureAccentMarker(svgEl);
  append(
    svgEl,
    createSvgNode("title", {
      text: "二维 DP 表可视化，共 " + cells.length + " 行",
    })
  );

  if (formulaText) drawFormula(svgEl, formulaText);

  const normalized = { ...data, cells };
  const matrix = buildMatrix(svgEl, normalized, top);
  if (!matrix) {
    drawEmpty(svgEl, "DP 表尺寸异常", "请检查 cells 的行列数据");
    return;
  }

  drawDependencies(svgEl, matrix, normalized, markerId);
}

export default render;
