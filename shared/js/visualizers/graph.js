/* ==========================================================================
   graph.js — 图可视化渲染器（纯原生 SVG，零依赖）
   适用专题：11 图遍历 / 拓扑排序、12 最短路 / 最小生成树、13 并查集森林

   数据契约（SPEC 6.5）：
   {
     type: "graph",
     mode: "node-link" | "grid",
     directed?: boolean,
     nodes?: [{ id, label, x, y, state?, badge? }],   // x/y ∈ [0,100] 归一化
     edges?: [{ from, to, weight?, state? }],
     grid?: [[{ value, state? }]],
     sidePanel?: [{ title, items: [] }]
   }

   布局要点：
   1. node-link：把 0..100 的归一化坐标映射到主画布，四周预留节点半径与徽章空间；
      有向边使用专属 <marker> 箭头；双向边（A→B 与 B→A 同时存在）用镜像二次贝塞尔
      曲线错开，权重标签不再叠在一起。
   2. grid：根据行数列数自动计算方格尺寸并整体居中（岛屿、N 皇后等场景）。
   3. 存在 sidePanel 时，主区域收窄到 x ∈ [24, 528]，右侧 545..745 画面板。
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
  addText(svgEl, title || "暂无图数据", {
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

/* ---------- 箭头 marker ---------- */

function ensureArrowMarkers(svgEl) {
  markerSeq += 1;
  const uid = "g" + markerSeq;
  const defs = createSvgNode("defs");

  for (const state of STATES.concat(["accent"])) {
    const marker = createSvgNode("marker", {
      id: "viz-arrow-" + uid + "-" + state,
      viewBox: "0 0 8 8",
      refX: 6.4,
      refY: 4,
      markerWidth: 7,
      markerHeight: 7,
      orient: "auto-start-reverse",
      markerUnits: "strokeWidth",
    });
    const fill = state === "accent" ? "var(--accent)" : "var(--algo-" + state + "-border)";
    append(
      marker,
      createSvgNode("path", {
        d: "M0.6,0.9 L7,4 L0.6,7.1 L2.1,4 Z",
        style: "fill: " + fill + "; stroke: none;",
      })
    );
    append(defs, marker);
  }

  append(svgEl, defs);
  return uid;
}

/* ---------- 数据准备 ---------- */

function normalizeNodes(rawNodes) {
  const byId = new Map();
  const list = [];

  rawNodes.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    const id = raw.id === undefined || raw.id === null ? "n" + index : String(raw.id);
    if (byId.has(id)) return;
    const node = {
      id,
      label: raw.label === undefined || raw.label === null ? id : String(raw.label),
      x: Number(raw.x),
      y: Number(raw.y),
      state: raw.state,
      badge: raw.badge === undefined || raw.badge === null ? "" : String(raw.badge),
      px: 0,
      py: 0,
      r: 18,
    };
    byId.set(id, node);
    list.push(node);
  });

  return { list, byId };
}

function normalizeEdges(rawEdges, byId) {
  const edges = [];
  if (!Array.isArray(rawEdges)) return edges;

  for (const raw of rawEdges) {
    if (!raw || typeof raw !== "object") continue;
    const from = raw.from === undefined || raw.from === null ? null : String(raw.from);
    const to = raw.to === undefined || raw.to === null ? null : String(raw.to);
    if (!from || !to || !byId.has(from) || !byId.has(to)) continue;
    edges.push({
      from,
      to,
      weight: raw.weight === undefined || raw.weight === null ? "" : String(raw.weight),
      state: raw.state,
    });
  }
  return edges;
}

/* ---------- node-link 布局 ---------- */

function layoutNodeLink(list, area) {
  const count = list.length;
  const radius =
    count <= 6 ? 21 : count <= 12 ? 18 : count <= 20 ? 15 : count <= 32 ? 12 : count <= 48 ? 10 : 8;

  const padX = radius + 34; // 给徽章 / 长标签留空间
  const padY = radius + 28;
  const innerW = Math.max(1, area.right - area.left - padX * 2);
  const innerH = Math.max(1, area.bottom - area.top - padY * 2);

  list.forEach((node, index) => {
    let nx = node.x;
    let ny = node.y;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
      // 缺少坐标时退化为圆周分布，保证仍然可读
      const angle = (index / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
      nx = 50 + Math.cos(angle) * 38;
      ny = 50 + Math.sin(angle) * 38;
    }
    nx = clamp(nx, 0, 100);
    ny = clamp(ny, 0, 100);
    node.px = area.left + padX + (nx / 100) * innerW;
    node.py = area.top + padY + (ny / 100) * innerH;
    node.r = radius;
  });

  return radius;
}

function buildEdgeIndex(edges) {
  const keys = new Set();
  for (const edge of edges) keys.add(edge.from + "->" + edge.to);
  return keys;
}

function edgeCurve(edge, from, to, reverseExists) {
  const dx = to.px - from.px;
  const dy = to.py - from.py;
  const length = Math.hypot(dx, dy);
  if (length < 1) return null;

  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;

  // 双向边朝相反方向弯曲，避免两条线 + 两个权重标签重叠
  const bow = reverseExists ? Math.min(26, Math.max(14, length * 0.16)) : 0;
  const sign = edge.from < edge.to ? 1 : -1;
  const cx = (from.px + to.px) / 2 + nx * bow * sign;
  const cy = (from.py + to.py) / 2 + ny * bow * sign;

  // 起点沿「朝控制点」方向裁剪、终点沿「控制点朝终点」方向裁剪
  const sx = cx - from.px;
  const sy = cy - from.py;
  const sl = Math.hypot(sx, sy) || 1;
  const ex = to.px - cx;
  const ey = to.py - cy;
  const el = Math.hypot(ex, ey) || 1;

  const start = {
    x: from.px + (sx / sl) * (from.r + 2),
    y: from.py + (sy / sl) * (from.r + 2),
  };
  const end = {
    x: to.px - (ex / el) * (to.r + 4),
    y: to.py - (ey / el) * (to.r + 4),
  };

  return {
    d: "M" + start.x + "," + start.y + " Q" + cx + "," + cy + " " + end.x + "," + end.y,
    mid: {
      x: 0.25 * start.x + 0.5 * cx + 0.25 * end.x,
      y: 0.25 * start.y + 0.5 * cy + 0.25 * end.y,
    },
    nx,
    ny,
    curved: bow > 0,
  };
}

function drawEdge(svgEl, edge, from, to, reverseExists, directed, uid) {
  const state = STATES.indexOf(edge.state) >= 0 ? edge.state : "idle";
  const group = createSvgNode("g", { "data-edge": edge.from + "->" + edge.to });

  if (edge.from === edge.to) {
    // 自环：节点上方画一个小圆弧
    const r = from.r;
    const d =
      "M" +
      (from.px - r * 0.62) +
      "," +
      (from.py - r * 0.72) +
      " C" +
      (from.px - r * 2.1) +
      "," +
      (from.py - r * 3) +
      " " +
      (from.px + r * 2.1) +
      "," +
      (from.py - r * 3) +
      " " +
      (from.px + r * 0.62) +
      "," +
      (from.py - r * 0.72);
    append(
      group,
      createSvgNode("path", {
        d,
        class: "viz-edge state-" + state,
        "marker-end": directed ? "url(#viz-arrow-" + uid + "-" + state + ")" : null,
      })
    );
    if (edge.weight !== "") {
      addText(group, fitText(edge.weight, 60, 10), {
        x: from.px,
        y: from.py - r * 3.1,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": 10,
        class: "viz-edge-label",
        style: HALO_STYLE,
      });
    }
    append(svgEl, group);
    return;
  }

  const curve = edgeCurve(edge, from, to, reverseExists);
  if (!curve) return;

  append(
    group,
    createSvgNode("path", {
      d: curve.d,
      class: "viz-edge state-" + state,
      "marker-end": directed ? "url(#viz-arrow-" + uid + "-" + state + ")" : null,
    })
  );

  if (edge.weight !== "") {
    const offset = 16;
    addText(group, fitText(edge.weight, 70, 10), {
      x: clamp(curve.mid.x + curve.nx * offset, 10, 750),
      y: clamp(curve.mid.y + curve.ny * offset, 10, 350),
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": 10,
      class: "viz-edge-label",
      style: HALO_STYLE,
    });
  }

  append(svgEl, group);
}

function drawNode(svgEl, node, area, hasSelfLoop) {
  const group = createSvgNode("g", {
    class: "viz-node " + stateClass(node.state),
    "data-id": node.id,
  });
  append(group, createSvgNode("title", { text: node.label + (node.badge ? " · " + node.badge : "") }));

  append(group, createSvgNode("circle", { cx: node.px, cy: node.py, r: node.r }));

  const fontSize = clamp(node.r * 0.66, 7, 13);
  addText(group, fitText(node.label, node.r * 1.65, fontSize), {
    x: node.px,
    y: node.py + 0.5,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": fontSize,
    style: "pointer-events: none;",
  });

  if (node.badge) {
    const bw = Math.min(textWidth(node.badge, 10) + 12, 132);
    const bh = 15;
    let bx = node.px - bw / 2;
    // 有自环的节点或位于画布底部区域的节点把徽章放到下方，避免与弧线/权重标签重叠
    let by =
      hasSelfLoop || node.py > area.bottom - 90
        ? node.py + node.r + 2
        : node.py - node.r - bh - 1;
    bx = clamp(bx, Math.max(2, area.left - 6), Math.max(2, area.right - bw + 6));
    if (by < 2) by = node.py + node.r + 2;
    by = clamp(by, 2, 342 - bh);

    const badge = createSvgNode("g", { class: "viz-badge" });
    append(badge, createSvgNode("rect", { x: bx, y: by, width: bw, height: bh, rx: 7 }));
    addText(badge, fitText(node.badge, bw - 8, 10), {
      x: bx + bw / 2,
      y: by + bh / 2 + 0.5,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": 10,
    });
    append(group, badge);
  }

  append(svgEl, group);
}

/* ---------- grid 布局 ---------- */

function drawGrid(svgEl, grid, area) {
  const rows = grid.length;
  let cols = 0;
  for (const row of grid) {
    if (Array.isArray(row)) cols = Math.max(cols, row.length);
  }
  if (!rows || !cols) return false;

  const availW = area.right - area.left;
  const availH = area.bottom - area.top;
  const size = Math.max(4, Math.min(availW / cols, availH / rows, 56));
  const gap = size >= 18 ? 3 : size >= 10 ? 2 : 1;
  const totalW = cols * size;
  const totalH = rows * size;
  const startX = area.left + (availW - totalW) / 2;
  const startY = area.top + (availH - totalH) / 2;
  const showText = size >= 13;

  for (let r = 0; r < rows; r += 1) {
    const row = Array.isArray(grid[r]) ? grid[r] : [];
    for (let c = 0; c < cols; c += 1) {
      const raw = row[c];
      const cell = raw && typeof raw === "object" ? raw : null;
      const value = cell ? cell.value : raw;
      const state = cell ? cell.state : undefined;
      const x = startX + c * size + gap / 2;
      const y = startY + r * size + gap / 2;
      const side = size - gap;

      if (!cell && (raw === undefined || raw === null)) {
        // 参差不齐的网格：画一个淡淡的占位格，不抛异常
        append(
          svgEl,
          createSvgNode("rect", {
            x,
            y,
            width: side,
            height: side,
            rx: Math.min(6, side * 0.14),
            class: "viz-cell state-idle",
            style: "opacity: 0.3;",
          })
        );
        continue;
      }

      const group = createSvgNode("g", { class: "viz-cell " + stateClass(state) });
      append(group, createSvgNode("rect", { x, y, width: side, height: side, rx: Math.min(6, side * 0.14) }));

      if (showText && value !== undefined && value !== null && value !== "") {
        const fontSize = clamp(side * 0.42, 7, 16);
        const label = fitText(value, side - 5, fontSize);
        addText(group, label, {
          x: x + side / 2,
          y: y + side / 2 + 0.5,
          "text-anchor": "middle",
          "dominant-baseline": "central",
          "font-size": fontSize,
          style: "pointer-events: none;",
        });
      }
      append(svgEl, group);
    }
  }
  return true;
}

/* ---------- 侧栏 ---------- */

function drawSidePanel(svgEl, sections, x, y, width, height) {
  const panel = createSvgNode("g", { class: "viz-panel" });
  append(panel, createSvgNode("rect", { x, y, width, height, rx: 10 }));

  const pad = 10;
  const innerW = width - pad * 2;
  const bottomLimit = y + height - pad;
  let cursorY = y + pad + 3;

  for (const section of sections) {
    if (!section || typeof section !== "object") continue;
    if (cursorY + 18 > bottomLimit) break;

    addText(panel, fitText(section.title || "辅助信息", innerW, 11), {
      x: x + pad,
      y: cursorY + 10,
      class: "viz-panel-title",
    });
    cursorY += 20;

    const items = Array.isArray(section.items) ? section.items : [];
    // 先算能放下多少行；若需要省略，预留 1 行显示 "… 还有 N 项"
    const rowsFit = Math.max(0, Math.floor((bottomLimit - cursorY + 4) / 23));
    const reserve = items.length > rowsFit ? 1 : 0;
    const renderCount = Math.max(0, Math.min(items.length, rowsFit - reserve));
    for (let i = 0; i < renderCount; i += 1) {
      const item = items[i];
      append(
        panel,
        createSvgNode("rect", {
          x: x + pad,
          y: cursorY,
          width: innerW,
          height: 19,
          rx: 5,
          class: "viz-cell",
        })
      );
      addText(panel, fitText(item, innerW - 14, 12), {
        x: x + pad + 7,
        y: cursorY + 13.5,
        class: "viz-panel-item",
      });
      cursorY += 23;
    }
    const shown = renderCount;

    if (!items.length) {
      if (cursorY + 16 <= bottomLimit) {
        addText(panel, "（空）", {
          x: x + pad,
          y: cursorY + 12,
          class: "viz-panel-empty",
        });
        cursorY += 19;
      }
    } else if (shown < items.length && cursorY + 14 <= bottomLimit) {
      addText(panel, "… 还有 " + (items.length - shown) + " 项", {
        x: x + pad,
        y: cursorY + 11,
        class: "viz-panel-empty",
      });
      cursorY += 16;
    }

    cursorY += 7;
  }

  append(svgEl, panel);
}

/* ---------- 对外入口 ---------- */

export function render(svgEl, payload) {
  if (!svgEl || typeof svgEl.setAttribute !== "function") return;
  setupSvg(svgEl);

  const data = payload && typeof payload === "object" ? payload : {};
  const mode = data.mode === "grid" ? "grid" : "node-link";
  const sections = Array.isArray(data.sidePanel)
    ? data.sidePanel.filter((section) => section && typeof section === "object")
    : [];
  const hasPanel = sections.length > 0;
  const area = hasPanel
    ? { left: 24, right: 528, top: 24, bottom: 336 }
    : { left: 24, right: 736, top: 24, bottom: 336 };

  if (mode === "grid") {
    const grid = Array.isArray(data.grid) ? data.grid : [];
    if (!grid.length) {
      drawEmpty(svgEl, "暂无网格数据", "等待算法步骤生成二维网格…");
      return;
    }
    append(svgEl, createSvgNode("title", { text: "网格可视化，共 " + grid.length + " 行" }));
    if (hasPanel) {
      append(
        svgEl,
        createSvgNode("line", {
          x1: 536,
          y1: 18,
          x2: 536,
          y2: 342,
          class: "viz-grid-line",
          style: "stroke-dasharray: 4 5;",
        })
      );
    }
    if (!drawGrid(svgEl, grid, area)) {
      drawEmpty(svgEl, "暂无网格数据", "等待算法步骤生成二维网格…");
      return;
    }
    if (hasPanel) drawSidePanel(svgEl, sections, 545, 26, 200, 304);
    return;
  }

  const rawNodes = Array.isArray(data.nodes) ? data.nodes : [];
  if (!rawNodes.length) {
    drawEmpty(svgEl, "暂无图节点数据", "等待算法步骤生成图结构…");
    return;
  }

  const { list, byId } = normalizeNodes(rawNodes);
  if (!list.length) {
    drawEmpty(svgEl, "图数据解析失败", "请检查节点数据格式");
    return;
  }

  const edges = normalizeEdges(data.edges, byId);
  const reverseKeys = buildEdgeIndex(edges);
  const selfLoops = new Set();
  for (const edge of edges) {
    if (edge.from === edge.to) selfLoops.add(edge.from);
  }
  const directed = data.directed === true;
  const uid = ensureArrowMarkers(svgEl);

  append(
    svgEl,
    createSvgNode("title", {
      text:
        (directed ? "有向图" : "无向图") +
        "可视化，共 " +
        list.length +
        " 个节点、" +
        edges.length +
        " 条边" +
        (hasPanel ? "，右侧为辅助面板" : ""),
    })
  );

  layoutNodeLink(list, area);

  if (hasPanel) {
    append(
      svgEl,
      createSvgNode("line", {
        x1: 536,
        y1: 18,
        x2: 536,
        y2: 342,
        class: "viz-grid-line",
        style: "stroke-dasharray: 4 5;",
      })
    );
  }

  // 边在节点下层
  for (const edge of edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) continue;
    const reverseExists =
      edge.from !== edge.to && reverseKeys.has(edge.to + "->" + edge.from);
    drawEdge(svgEl, edge, from, to, reverseExists, directed, uid);
  }

  for (const node of list) drawNode(svgEl, node, area, selfLoops.has(node.id));

  if (hasPanel) drawSidePanel(svgEl, sections, 545, 26, 200, 304);
}

export default render;
