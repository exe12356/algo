/* ==========================================================================
   hybrid-structure.js — HOT100 6.5 异构结构联动可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "hybrid-structure",
     panels: [{
       id, title, kind, badge?, capacity?,
       items?: [{ id, label, value, state } | 原始值],
       nodes?: [{ id, label, x, y, state }],
       edges?: [{ from, to, label, state }]
     }],
     links?: [{ fromPanel, fromId, toPanel, toId, label, state }],
     operation?: string | { label, state }
   }

   绘制要点：
   1. 同屏 2~3 个结构面板；items 自动排成链表 / 堆 / 网格。
   2. nodes + edges 支持自定义位置与结构连线。
   3. links 跨面板连线（二次贝塞尔 + 标签），端点按 item/node 的 data id 定位。
   4. operation 顶部操作标签；panel.badge / capacity 显示在标题右侧。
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

const MARGIN = 16;
const PANEL_GAP = 14;
const PANEL_BOTTOM = 342;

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

function safeId(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number" && !Number.isFinite(value)) return fallback;
  if (typeof value === "object") return fallback;
  const text = String(value);
  return text ? text : fallback;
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

/* ------------------------------ 数据规整 ------------------------------ */

function itemText(raw) {
  if (raw === null || raw === undefined) return "–";
  if (typeof raw !== "object" || Array.isArray(raw)) return String(raw);
  if (raw.label !== undefined && raw.label !== null) return display(raw.label);
  const key =
    raw.key !== undefined && raw.key !== null
      ? display(raw.key)
      : raw.id !== undefined && raw.id !== null
        ? display(raw.id)
        : "";
  const value =
    raw.value !== undefined && raw.value !== null
      ? display(raw.value)
      : raw.count !== undefined && raw.count !== null
        ? display(raw.count)
        : "";
  if (key && value && key !== value) return `${key}:${value}`;
  return key || value || "–";
}

function normalizeItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 16).map((entry, index) => {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      return {
        id: safeId(
          entry.id !== undefined && entry.id !== null
            ? entry.id
            : entry.key !== undefined && entry.key !== null
              ? entry.key
              : null,
          "i" + index
        ),
        text: itemText(entry),
        state: entry.state,
        badge:
          entry.badge === undefined || entry.badge === null ? "" : display(entry.badge),
      };
    }
    return {
      id: safeId(entry, String(index)),
      text: display(entry),
      state: undefined,
      badge: "",
    };
  });
}

function normalizeNodes(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 24).map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      const id = safeId(entry, "n" + index);
      return { id, label: id, x: NaN, y: NaN, state: undefined };
    }
    return {
      id: safeId(
        entry.id !== undefined && entry.id !== null ? entry.id : null,
        "n" + index
      ),
      label:
        entry.label !== undefined && entry.label !== null
          ? display(entry.label)
          : entry.id !== undefined && entry.id !== null
            ? display(entry.id)
            : "n" + index,
      x: toNumber(entry.x, NaN),
      y: toNumber(entry.y, NaN),
      state: entry.state,
    };
  });
}

function normalizeEdges(raw) {
  if (!Array.isArray(raw)) return [];
  const edges = [];
  raw.slice(0, 40).forEach((edge) => {
    if (!edge || typeof edge !== "object") return;
    const from =
      edge.from !== undefined && edge.from !== null
        ? safeId(edge.from, "")
        : edge.source !== undefined && edge.source !== null
          ? safeId(edge.source, "")
          : "";
    const to =
      edge.to !== undefined && edge.to !== null
        ? safeId(edge.to, "")
        : edge.target !== undefined && edge.target !== null
          ? safeId(edge.target, "")
          : "";
    if (!from || !to) return;
    edges.push({
      from,
      to,
      label:
        edge.label === undefined || edge.label === null ? "" : String(edge.label),
      state: edge.state,
    });
  });
  return edges;
}

function normalizePanels(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const panels = [];
  raw.slice(0, 3).forEach((panel, index) => {
    if (!panel || typeof panel !== "object") return;
    let id =
      panel.id !== undefined && panel.id !== null
        ? safeId(panel.id, "panel-" + index)
        : "panel-" + index;
    if (seen.has(id)) id = id + "-" + index;
    seen.add(id);
    const items = normalizeItems(panel.items);
    const nodes = normalizeNodes(panel.nodes);
    panels.push({
      id,
      title:
        panel.title !== undefined && panel.title !== null
          ? String(panel.title)
          : "结构 " + (index + 1),
      kind:
        panel.kind !== undefined && panel.kind !== null
          ? String(panel.kind).toLowerCase()
          : "",
      badge:
        panel.badge === undefined || panel.badge === null ? "" : String(panel.badge),
      capacity: Math.trunc(toNumber(panel.capacity, 0)),
      items,
      nodes,
      edges: normalizeEdges(panel.edges),
      state: panel.state,
    });
  });
  return panels;
}

function normalizeLinks(raw) {
  if (!Array.isArray(raw)) return [];
  const links = [];
  raw.slice(0, 40).forEach((link) => {
    if (!link || typeof link !== "object") return;
    const fromObj = link.from && typeof link.from === "object" ? link.from : null;
    const toObj = link.to && typeof link.to === "object" ? link.to : null;
    const fromPanel = safeId(
      link.fromPanel !== undefined
        ? link.fromPanel
        : fromObj && fromObj.panel !== undefined
          ? fromObj.panel
          : typeof link.from === "string"
            ? link.from
            : null,
      ""
    );
    const toPanel = safeId(
      link.toPanel !== undefined
        ? link.toPanel
        : toObj && toObj.panel !== undefined
          ? toObj.panel
          : typeof link.to === "string"
            ? link.to
            : null,
      ""
    );
    const fromId =
      link.fromId !== undefined && link.fromId !== null
        ? safeId(link.fromId, "")
        : fromObj && fromObj.id !== undefined && fromObj.id !== null
          ? safeId(fromObj.id, "")
          : "";
    const toId =
      link.toId !== undefined && link.toId !== null
        ? safeId(link.toId, "")
        : toObj && toObj.id !== undefined && toObj.id !== null
          ? safeId(toObj.id, "")
          : "";
    if (!fromPanel || !toPanel) return;
    links.push({
      fromPanel,
      fromId,
      toPanel,
      toId,
      label:
        link.label === undefined || link.label === null ? "" : String(link.label),
      state: link.state,
    });
  });
  return links;
}

function normalizeOperation(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const label =
      raw.label !== undefined && raw.label !== null
        ? String(raw.label)
        : raw.text !== undefined && raw.text !== null
          ? String(raw.text)
          : "";
    if (!label) return null;
    return { label, state: raw.state };
  }
  return { label: String(raw), state: undefined };
}

/* ------------------------------ 面板内布局 ------------------------------ */

function autoCoord(index, count) {
  if (count <= 4) {
    return { x: ((index + 0.5) / Math.max(1, count)) * 100, y: 50 };
  }
  const angle = (index / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(angle) * 38, y: 50 + Math.sin(angle) * 38 };
}

function layoutNodes(panel, body) {
  const count = panel.nodes.length;
  const positions = new Map();
  const radius = count <= 5 ? 17 : count <= 9 ? 14 : count <= 14 ? 11 : 9;
  panel.nodes.forEach((node, index) => {
    let nx = node.x;
    let ny = node.y;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
      const auto = autoCoord(index, count);
      nx = auto.x;
      ny = auto.y;
    }
    nx = clamp(nx, 0, 100);
    ny = clamp(ny, 0, 100);
    positions.set(node.id, {
      x: body.x + 8 + radius + (nx / 100) * Math.max(1, body.w - 16 - radius * 2),
      y: body.y + 10 + radius + (ny / 100) * Math.max(1, body.h - 20 - radius * 2),
      node,
      radius,
    });
  });
  return positions;
}

function layoutItems(panel, body) {
  const count = panel.items.length;
  const positions = new Map();
  if (count === 0) return positions;

  const kind = panel.kind;
  const isList = /list|链表|queue|队|stack|栈|chain/.test(kind);
  const isHeap = /heap|堆|priority|优先/.test(kind);
  const innerX = body.x + 10;
  const innerY = body.y + 8;
  const innerW = Math.max(20, body.w - 20);
  const innerH = Math.max(20, body.h - 16);

  if (isHeap) {
    const maxVisible = Math.min(count, 15);
    const depthMax = Math.max(0, Math.floor(Math.log2(maxVisible)));
    const yStep = innerH / Math.max(1, depthMax + 1);
    const chipW = clamp(innerW / 5, 26, 44);
    const chipH = clamp(yStep * 0.55, 15, 24);
    for (let i = 0; i < maxVisible; i += 1) {
      const depth = Math.floor(Math.log2(i + 1));
      const firstOfLevel = Math.pow(2, depth) - 1;
      const levelCount = Math.pow(2, depth);
      const inLevel = i - firstOfLevel;
      const cx =
        innerX + ((inLevel + 0.5) / levelCount) * innerW;
      const cy = innerY + depth * yStep + chipH / 2 + 2;
      positions.set(panel.items[i].id, {
        x: cx,
        y: cy,
        w: chipW,
        h: chipH,
        item: panel.items[i],
      });
    }
    return positions;
  }

  if (isList && count > 1) {
    const chipH = Math.min(24, Math.max(15, (innerH - (count - 1) * 6) / count));
    const gap = Math.max(4, Math.min(9, (innerH - count * chipH) / Math.max(1, count - 1)));
    const totalH = count * chipH + (count - 1) * gap;
    let y = innerY + Math.max(0, (innerH - totalH) / 2);
    const chipW = Math.min(innerW, 150);
    const x = innerX + (innerW - chipW) / 2;
    panel.items.forEach((item) => {
      positions.set(item.id, {
        x: x + chipW / 2,
        y: y + chipH / 2,
        w: chipW,
        h: chipH,
        item,
      });
      y += chipH + gap;
    });
    return positions;
  }

  const cols = innerW >= 300 ? 3 : 2;
  const gap = 6;
  const chipW = (innerW - gap * (cols - 1)) / cols;
  const rows = Math.ceil(count / cols);
  const chipH = Math.min(24, Math.max(15, (innerH - gap * (rows - 1)) / Math.max(1, rows)));
  const totalH = rows * chipH + (rows - 1) * gap;
  const startY = innerY + Math.max(0, (innerH - totalH) / 2);
  panel.items.forEach((item, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    positions.set(item.id, {
      x: innerX + col * (chipW + gap) + chipW / 2,
      y: startY + row * (chipH + gap) + chipH / 2,
      w: chipW,
      h: chipH,
      item,
    });
  });
  return positions;
}

function drawPanelEdges(svgEl, panel, positions, nodeById) {
  if (panel.edges.length === 0) return;
  const group = el("g", { class: "viz-hybrid-edges", "data-id": `${panel.id}-edges` });
  panel.edges.forEach((edge, index) => {
    const fromNode = nodeById.get(edge.from);
    const toNode = nodeById.get(edge.to);
    const from = positions.get(edge.from) || fromNode;
    const to = positions.get(edge.to) || toNode;
    if (!from || !to) return;
    const state = STATES.indexOf(edge.state) >= 0 ? edge.state : "idle";
    group.appendChild(
      el("line", {
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        class: `viz-edge viz-hybrid-edge ${stateClass(state)}`,
        "data-edge": `${panel.id}:edge-${index}`,
      })
    );
    const head = arrowPoints(from.x, from.y, to.x, to.y, 6);
    if (head) {
      group.appendChild(
        el("polygon", {
          points: head,
          class: `viz-arrowhead ${stateClass(state)}`,
        })
      );
    }
    if (edge.label) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = 12;
      const labelX = (from.x + to.x) / 2 + (-dy / length) * offset;
      const labelY = (from.y + to.y) / 2 + (dx / length) * offset;
      group.appendChild(
        addText(
          group,
          fitText(edge.label, 50, 9),
          clamp(labelX, 16, VIEW_W - 16),
          clamp(labelY, 20, PANEL_BOTTOM - 4),
          "viz-edge-label",
          {
            "text-anchor": "middle",
            style: "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
          }
        )
      );
    }
  });
  svgEl.appendChild(group);
}

function drawNodes(svgEl, panel, positions) {
  const group = el("g", { class: "viz-hybrid-nodes" });
  positions.forEach((position) => {
    const node = position.node;
    const radius = position.radius;
    const nodeGroup = el("g", {
      class: `viz-hybrid-node viz-node ${stateClass(node.state)}`,
      "data-id": `${panel.id}:${node.id}`,
      "data-hotspot": "hybrid-node",
    });
    nodeGroup.appendChild(el("title", { text: `${panel.title} · ${node.label}` }));
    nodeGroup.appendChild(
      el("circle", { cx: position.x, cy: position.y, r: radius })
    );
    nodeGroup.appendChild(
      addText(
        nodeGroup,
        fitText(node.label, radius * 1.7, clamp(radius * 0.62, 7, 11)),
        position.x,
        position.y + 3,
        "viz-hybrid-node-label",
        { "text-anchor": "middle" }
      )
    );
    group.appendChild(nodeGroup);
  });
  svgEl.appendChild(group);
}

function drawItems(svgEl, panel, positions) {
  const group = el("g", { class: "viz-hybrid-items" });
  positions.forEach((position) => {
    const item = position.item;
    const w = Math.max(14, position.w);
    const h = Math.max(12, position.h);
    const chip = el("g", {
      class: `viz-hybrid-chip ${stateClass(item.state)}`,
      "data-id": `${panel.id}:${item.id}`,
      "data-hotspot": "hybrid-item",
    });
    chip.appendChild(
      el("title", { text: `${panel.title} · ${item.text}${item.badge ? " · " + item.badge : ""}` })
    );
    chip.appendChild(
      el("rect", {
        x: position.x - w / 2,
        y: position.y - h / 2,
        width: w,
        height: h,
        rx: Math.min(7, h / 2),
        class: "viz-hybrid-chip-box",
      })
    );
    chip.appendChild(
      addText(
        chip,
        fitText(item.text, w - 8, clamp(h * 0.42, 7, 10)),
        position.x,
        position.y + 3,
        "viz-hybrid-chip-label",
        { "text-anchor": "middle" }
      )
    );
    if (item.badge) {
      chip.appendChild(
        addText(chip, fitText(item.badge, w - 6, 7.5), position.x, position.y - h / 2 - 3, "viz-hybrid-item-badge", {
          "text-anchor": "middle",
        })
      );
    }
    group.appendChild(chip);
  });
  svgEl.appendChild(group);
}

function drawPanel(svgEl, panel, x, y, width, height, positionMap) {
  const group = el("g", {
    class: `viz-hybrid-panel ${stateClass(panel.state)}`,
    "data-id": `panel-${panel.id}`,
    "data-hotspot": "hybrid-panel",
    "data-kind": panel.kind || "generic",
  });
  group.appendChild(
    el("rect", {
      x,
      y,
      width,
      height,
      rx: 10,
      class: "viz-hybrid-panel-box",
    })
  );
  group.appendChild(
    addText(group, fitText(panel.title, width - 66, 11.5), x + 10, y + 19, "viz-hybrid-title", {
      "text-anchor": "start",
    })
  );

  let badge = panel.badge;
  if (!badge && panel.capacity > 0) {
    badge = `${panel.items.length}/${panel.capacity}`;
  } else if (!badge && panel.kind) {
    badge = panel.kind;
  }
  if (badge) {
    group.appendChild(
      addText(group, fitText(badge, 52, 9), x + width - 10, y + 19, "viz-hybrid-badge", {
        "text-anchor": "end",
      })
    );
  }
  group.appendChild(
    el("line", {
      x1: x + 8,
      y1: y + 28,
      x2: x + width - 8,
      y2: y + 28,
      class: "viz-hybrid-head",
    })
  );

  const body = {
    x: x + 8,
    y: y + 33,
    w: width - 16,
    h: height - 39,
  };

  // 先插入面板底板，后续 edges / items / nodes 直接追加到 SVG 后即位于底板之上
  svgEl.appendChild(group);

  const nodeById = new Map();
  let nodePositions = new Map();
  if (panel.nodes.length > 0) {
    nodePositions = layoutNodes(panel, body);
    nodePositions.forEach((position, id) => nodeById.set(id, position));
    drawPanelEdges(svgEl, panel, nodePositions, nodeById);
    drawNodes(svgEl, panel, nodePositions);
    nodePositions.forEach((position, id) => {
      positionMap.set(`${panel.id}:${id}`, position);
    });
  } else if (panel.items.length > 0) {
    const itemPositions = layoutItems(panel, body);
    const itemById = new Map();
    itemPositions.forEach((position, id) => itemById.set(id, position));
    if (panel.edges.length > 0) {
      drawPanelEdges(svgEl, panel, itemPositions, itemById);
    }
    // 链表 / 堆的自动连接线
    if (
      /list|链表|queue|队|stack|栈|chain/.test(panel.kind) &&
      !/heap|堆|priority|优先/.test(panel.kind)
    ) {
      const ordered = panel.items
        .map((item) => itemPositions.get(item.id))
        .filter(Boolean);
      for (let i = 0; i < ordered.length - 1; i += 1) {
        const from = ordered[i];
        const to = ordered[i + 1];
        const line = el("line", {
          x1: from.x,
          y1: from.y + from.h / 2,
          x2: to.x,
          y2: to.y - to.h / 2,
          class: "viz-edge viz-hybrid-edge state-idle",
          "data-edge": `${panel.id}:chain-${i}`,
        });
        svgEl.appendChild(line);
      }
    }
    drawItems(svgEl, panel, itemPositions);
    itemPositions.forEach((position, id) => {
      positionMap.set(`${panel.id}:${id}`, position);
    });
  } else {
    group.appendChild(
      addText(group, "（空）", x + width / 2, y + height / 2, "viz-panel-empty", {
        "text-anchor": "middle",
      })
    );
  }

  if (nodePositions.size === 0 && panel.items.length === 0) {
    group.appendChild(
      addText(group, "暂无 items / nodes", x + width / 2, y + height / 2 + 18, "viz-panel-empty", {
        "text-anchor": "middle",
      })
    );
  }
}

/* ------------------------------ 跨面板连线 ------------------------------ */

function drawLinks(svgEl, links, panels, positionMap, panelTop) {
  if (links.length === 0) return;
  const panelMap = new Map();
  panels.forEach((panel) => panelMap.set(panel.id, panel));
  const group = el("g", { class: "viz-hybrid-links", "data-id": "hybrid-links" });

  links.forEach((link, index) => {
    const fromPanel = panelMap.get(link.fromPanel);
    const toPanel = panelMap.get(link.toPanel);
    if (!fromPanel || !toPanel) return;
    const fromFallback = { x: 0, y: 0 };
    const toFallback = { x: 0, y: 0 };
    const from = link.fromId
      ? positionMap.get(`${link.fromPanel}:${link.fromId}`)
      : null;
    const to = link.toId ? positionMap.get(`${link.toPanel}:${link.toId}`) : null;
    if (!from && !link.fromId) {
      // 回退到面板标题中心
      const panelPos = getPanelRect(fromPanel, panels, panelTop);
      fromFallback.x = panelPos.x + panelPos.w / 2;
      fromFallback.y = panelPos.y + 15;
    }
    if (!to && !link.toId) {
      const panelPos = getPanelRect(toPanel, panels, panelTop);
      toFallback.x = panelPos.x + panelPos.w / 2;
      toFallback.y = panelPos.y + 15;
    }
    const start = from || fromFallback;
    const end = to || toFallback;
    if (
      (!from && link.fromId) ||
      (!to && link.toId) ||
      !Number.isFinite(start.x) ||
      !Number.isFinite(start.y) ||
      !Number.isFinite(end.x) ||
      !Number.isFinite(end.y)
    ) {
      return;
    }

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 6) return;
    const state = STATES.indexOf(link.state) >= 0 ? link.state : "active";
    const samePanel = link.fromPanel === link.toPanel;
    const dir = dy >= 0 ? 1 : -1;
    const lift = clamp(28 + Math.abs(dy) * 0.18, 26, 58);
    const ctrl = samePanel
      ? {
          x: start.x + clamp(Math.abs(dy) * 0.4 + 30, 30, 70) * (dx >= 0 ? 1 : -1),
          y: (start.y + end.y) / 2,
        }
      : {
          x: (start.x + end.x) / 2,
          y: Math.min(start.y, end.y) - lift,
        };
    if (!samePanel && ctrl.y < 34) ctrl.y = 34;
    if (samePanel) {
      ctrl.x = clamp(ctrl.x, 24, VIEW_W - 24);
    }

    const d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} Q ${ctrl.x.toFixed(
      2
    )} ${ctrl.y.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    const linkGroup = el("g", {
      class: `viz-hybrid-link ${stateClass(state)}`,
      "data-edge": `${link.fromPanel}:${link.fromId || "*"}->${link.toPanel}:${link.toId || "*"}`,
      "data-id": `link-${index}`,
    });
    linkGroup.appendChild(
      el("title", {
        text: `${fromPanel.title}${link.fromId ? " · " + link.fromId : ""} → ${
          toPanel.title
        }${link.toId ? " · " + link.toId : ""}${link.label ? " · " + link.label : ""}`,
      })
    );
    linkGroup.appendChild(
      el("path", { d, class: "viz-hybrid-link-path", "data-edge": `link-${index}` })
    );
    const control = { x: ctrl.x, y: ctrl.y };
    const tangent = Math.atan2(end.y - control.y, end.x - control.x);
    const headSize = 7;
    const h1x = end.x - headSize * Math.cos(tangent - 0.5);
    const h1y = end.y - headSize * Math.sin(tangent - 0.5);
    const h2x = end.x - headSize * Math.cos(tangent + 0.5);
    const h2y = end.y - headSize * Math.sin(tangent + 0.5);
    linkGroup.appendChild(
      el("polygon", {
        points: `${end.x},${end.y} ${h1x},${h1y} ${h2x},${h2y}`,
        class: "viz-hybrid-link-head",
      })
    );
    if (link.label) {
      const labelX = 0.25 * start.x + 0.5 * ctrl.x + 0.25 * end.x;
      const labelY = 0.25 * start.y + 0.5 * ctrl.y + 0.25 * end.y;
      linkGroup.appendChild(
        addText(
          linkGroup,
          fitText(link.label, 92, 9.5),
          clamp(labelX, 24, VIEW_W - 24),
          clamp(labelY, 30, PANEL_BOTTOM - 4),
          "viz-hybrid-link-label",
          {
            "text-anchor": "middle",
            style: "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
          }
        )
      );
    }
    group.appendChild(linkGroup);
  });

  svgEl.appendChild(group);
}

function getPanelRect(panel, panels, panelTop) {
  const index = panels.indexOf(panel);
  const count = Math.max(1, panels.length);
  const width = (VIEW_W - MARGIN * 2 - PANEL_GAP * (count - 1)) / count;
  return {
    x: MARGIN + index * (width + PANEL_GAP),
    y: panelTop,
    w: width,
    h: PANEL_BOTTOM,
  };
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {object} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const panels = normalizePanels(data.panels);
  if (panels.length === 0) {
    drawEmptyState(
      svgEl,
      "暂无结构面板",
      "请提供 2~3 个 panels: [{ id, title, kind, items / nodes, edges }]。"
    );
    return;
  }

  const operation = normalizeOperation(data.operation);
  const panelTop = operation ? 56 : 22;
  const panelHeight = PANEL_BOTTOM - panelTop;
  const count = panels.length;
  const panelWidth = (VIEW_W - MARGIN * 2 - PANEL_GAP * (count - 1)) / count;

  if (operation) {
    const opState = stateClass(operation.state);
    const opLabel = "操作：" + operation.label;
    const opWidth = Math.min(
      520,
      Math.max(120, Math.round(textWidth(opLabel, 11)) + 26)
    );
    const opX = (VIEW_W - opWidth) / 2;
    const opGroup = el("g", {
      class: `viz-hybrid-op ${opState}`,
      "data-id": "hybrid-operation",
    });
    opGroup.appendChild(
      el("rect", {
        x: opX,
        y: 14,
        width: opWidth,
        height: 26,
        rx: 13,
        class: "viz-hybrid-op-box",
      })
    );
    opGroup.appendChild(
      addText(
        opGroup,
        fitText(opLabel, opWidth - 18, 11),
        VIEW_W / 2,
        31,
        "viz-hybrid-op-label",
        { "text-anchor": "middle" }
      )
    );
    svgEl.appendChild(opGroup);
  }

  const positionMap = new Map();
  panels.forEach((panel, index) => {
    const x = MARGIN + index * (panelWidth + PANEL_GAP);
    drawPanel(svgEl, panel, x, panelTop, panelWidth, panelHeight, positionMap);
  });

  drawLinks(svgEl, normalizeLinks(data.links), panels, positionMap, panelTop);
}

export default render;
