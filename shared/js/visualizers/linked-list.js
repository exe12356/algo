/* ==========================================================================
   linked-list.js — SPEC 6.2 单双链表 / 外部指针 / 判环回弧
   纯原生 SVG，无任何外部依赖。
   - 每个节点：左格 value + 右格指针域圆点
   - next 向右直箭头；成环 / 跳跃 / 跨行使用弧形贝塞尔
   - prevId 使用下方细虚线反向弧
   - 末尾显式 NULL 终端；多个指针垂直堆叠
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_W = 760;
const VIEW_H = 360;

const STATE_CLASS = {
  idle: "state-idle",
  active: "state-active",
  swap: "state-swap",
  done: "state-done",
  error: "state-error",
};

const PTR_COLORS = ["a", "b", "c"];

/* ------------------------------ 基础工具 ------------------------------ */

function prepare(svgEl) {
  if (!svgEl || typeof svgEl.setAttribute !== "function" || typeof document === "undefined") {
    return false;
  }
  svgEl.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
  svgEl.innerHTML = "";
  return true;
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((name) => {
    const value = attrs[name];
    if (value === null || value === undefined || value === false) return;
    node.setAttribute(name, String(value));
  });
  return node;
}

function text(x, y, content, className, extra = {}) {
  const node = el("text", Object.assign({ x, y, class: className }, extra));
  node.textContent = content;
  return node;
}

function stateClass(state) {
  return STATE_CLASS[state] || "state-idle";
}

function ptrColor(color, index) {
  if (color === "a" || color === "b" || color === "c") return color;
  return PTR_COLORS[index % PTR_COLORS.length];
}

function displayValue(value) {
  if (value === null || value === undefined) return "–";
  return String(value);
}

function truncate(value, maxChars) {
  const str = displayValue(value);
  const limit = Math.max(1, maxChars);
  if (str.length <= limit) return str;
  if (limit <= 1) return "…";
  return str.slice(0, limit - 1) + "…";
}

function normalizeId(rawId, fallback) {
  if (rawId === null || rawId === undefined || rawId === "") return fallback;
  return String(rawId);
}

function drawEmptyState(svgEl, message) {
  const group = el("g", { class: "viz-panel" });
  group.appendChild(el("rect", { x: 140, y: 140, width: 480, height: 60, rx: 10 }));
  group.appendChild(
    text(VIEW_W / 2, 176, message, "viz-panel-empty", { "text-anchor": "middle" })
  );
  svgEl.appendChild(group);
}

/* ------------------------------ 数据规整 ------------------------------ */

function normalizeNodes(rawNodes) {
  if (!Array.isArray(rawNodes)) return [];
  return rawNodes.map((raw, index) => {
    const node = raw && typeof raw === "object" ? raw : { value: raw };
    const id = normalizeId(node.id, `__node_${index}`);
    return {
      id,
      value: node.value,
      nextId:
        node.nextId === null || node.nextId === undefined ? null : String(node.nextId),
      prevId:
        node.prevId === null || node.prevId === undefined ? null : String(node.prevId),
      state: node.state,
      row: Number(node.row) === 1 ? 1 : 0,
    };
  });
}

function normalizePointers(rawPointers) {
  if (!Array.isArray(rawPointers)) return [];
  const result = [];
  rawPointers.forEach((pointer, index) => {
    if (!pointer || typeof pointer !== "object") return;
    result.push({
      nodeId:
        pointer.nodeId === null || pointer.nodeId === undefined
          ? null
          : String(pointer.nodeId),
      isNull: pointer.nodeId === null,
      name:
        pointer.name === null || pointer.name === undefined || pointer.name === ""
          ? "ptr"
          : String(pointer.name),
      color: ptrColor(pointer.color, index),
      row: Number(pointer.row) === 1 ? 1 : 0,
    });
  });
  return result;
}

/* ------------------------------ 箭头绘制 ------------------------------ */

function addArrowhead(layer, endX, endY, dirX, dirY, options = {}) {
  const length = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / length;
  const uy = dirY / length;
  const px = -uy;
  const py = ux;
  const size = options.size || 9;
  const half = options.half || 4.5;
  const baseX = endX - ux * size;
  const baseY = endY - uy * size;
  const attrs = {
    points: `${endX},${endY} ${baseX + px * half},${baseY + py * half} ${baseX - px * half},${
      baseY - py * half
    }`,
    class: "viz-arrowhead",
  };
  if (options.style) attrs.style = options.style;
  layer.appendChild(el("polygon", attrs));
}

function edgePath(layer, d, options = {}) {
  const attrs = {
    d,
    class: `viz-edge${options.highlighted ? " is-highlighted" : ""}`,
  };
  if (options.style) attrs.style = options.style;
  layer.appendChild(el("path", attrs));
}

/* ------------------------------ 布局 ------------------------------ */

function layoutRow(rowNodes, nodeTop) {
  const count = rowNodes.length;
  const nodeH = 36;
  const nullW = 44;
  const nullGap = 24;
  const usable = 704; // 32 .. 736

  let pitch = 96;
  if (count > 1) {
    pitch = Math.min(96, (usable - 56 - nullGap - nullW) / (count - 1));
  }
  pitch = Math.max(16, pitch);
  const nodeW = Math.min(56, Math.max(14, pitch - 8));
  const total = Math.max(0, count - 1) * pitch + nodeW + nullGap + nullW;
  const startX = 32 + Math.max(0, (usable - total) / 2);

  const positions = rowNodes.map((node, index) => {
    const x = startX + index * pitch;
    return {
      node,
      index,
      x,
      y: nodeTop,
      w: nodeW,
      h: nodeH,
      centerX: x + nodeW / 2,
      centerY: nodeTop + nodeH / 2,
      rightX: x + nodeW,
    };
  });

  const last = positions[positions.length - 1];
  const nullX = last ? last.rightX + nullGap : startX;
  const nullPos = {
    x: nullX,
    y: nodeTop + 4,
    w: nullW,
    h: 28,
    centerX: nullX + nullW / 2,
    centerY: nodeTop + 18,
  };

  return { positions, nodeW, nodeH, nodeTop, nullPos, total, startX, pitch };
}

/* ------------------------------ 边绘制 ------------------------------ */

function drawNextEdge(edgeLayer, from, target, ctx) {
  const highlighted = ctx.isHighlighted(from.node.id, target.node.id);
  const sx = from.rightX;
  const sy = from.centerY;
  const ex = target.x - 2;
  const ey = target.centerY;

  if (target.row === from.row && target.index === from.index + 1 && ex - sx >= 6) {
    edgePath(edgeLayer, `M ${sx} ${sy} L ${ex} ${ey}`, { highlighted });
    addArrowhead(
      edgeLayer,
      ex,
      ey,
      1,
      0,
      highlighted ? { style: "fill: var(--accent)" } : {}
    );
    return;
  }

  // 成环 / 自环 / 跳跃 / 跨行：下方弧线，避免遮挡节点
  const midX = (sx + ex) / 2;
  const bottom = Math.max(from.y + from.h, target.y + target.h);
  const dip = 34 + Math.min(ctx.nextCurveOffset, 4) * 10;
  const controlY = bottom + (Math.abs(target.index - from.index) > 2 ? dip + 8 : dip);
  ctx.nextCurveOffset += 1;

  edgePath(edgeLayer, `M ${sx} ${sy} Q ${midX} ${controlY} ${ex} ${ey}`, { highlighted });
  addArrowhead(
    edgeLayer,
    ex,
    ey,
    ex - midX,
    ey - controlY,
    highlighted ? { style: "fill: var(--accent)" } : {}
  );
}

function drawNullEdge(edgeLayer, from, nullPos, isLast, ctx) {
  const highlighted =
    ctx.isHighlighted(from.node.id, "null") || ctx.isHighlighted(from.node.id, "NULL");
  const sx = from.rightX;
  const sy = from.centerY;
  const ex = nullPos.x - 2;
  const ey = nullPos.centerY;

  if (isLast) {
    edgePath(edgeLayer, `M ${sx} ${sy} L ${ex} ${ey}`, { highlighted });
    addArrowhead(
      edgeLayer,
      ex,
      ey,
      1,
      0,
      highlighted ? { style: "fill: var(--accent)" } : {}
    );
    return;
  }

  const midX = (sx + ex) / 2;
  const controlY =
    Math.max(from.y + from.h, nullPos.y + nullPos.h) +
    30 +
    Math.min(ctx.nextCurveOffset, 4) * 10;
  ctx.nextCurveOffset += 1;
  edgePath(edgeLayer, `M ${sx} ${sy} Q ${midX} ${controlY} ${ex} ${ey}`, { highlighted });
  addArrowhead(
    edgeLayer,
    ex,
    ey,
    ex - midX,
    ey - controlY,
    highlighted ? { style: "fill: var(--accent)" } : {}
  );
}

function drawPrevEdge(edgeLayer, from, target, ctx) {
  const sx = from.x;
  const sy = from.centerY;
  const ex = target.rightX + 2;
  const ey = target.centerY;
  const midX = (sx + ex) / 2;
  const controlY =
    Math.max(from.y + from.h, target.y + target.h) + 16 + Math.min(ctx.prevCurveOffset, 4) * 7;
  ctx.prevCurveOffset += 1;

  edgePath(edgeLayer, `M ${sx} ${sy} Q ${midX} ${controlY} ${ex} ${ey}`, {
    style: "opacity:0.55;stroke-dasharray:4 4;stroke-width:1.3",
  });
  addArrowhead(edgeLayer, ex, ey, ex - midX, ey - controlY, {
    size: 7,
    half: 3.4,
    style: "fill: var(--text-muted);opacity:0.75",
  });
}

/* ------------------------------ 指针绘制 ------------------------------ */

function drawPointerStack(pointerLayer, target, pointers, targetY) {
  const maxSlots = Math.max(1, Math.floor((targetY - 20) / 16));
  const visible = pointers.slice(0, maxSlots);
  const cx = target.centerX;

  visible.forEach((pointer, slot) => {
    const labelY = targetY - 12 - slot * 16;
    pointerLayer.appendChild(
      text(cx, labelY, truncate(pointer.name, 9), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "middle",
      })
    );
    if (slot === 0) {
      pointerLayer.appendChild(
        el("line", {
          x1: cx,
          y1: labelY + 4,
          x2: cx,
          y2: targetY - 8,
          class: `viz-ptr viz-ptr-${pointer.color}`,
        })
      );
      pointerLayer.appendChild(
        el("polygon", {
          points: `${cx - 4},${targetY - 8} ${cx + 4},${targetY - 8} ${cx},${targetY - 1}`,
          class: `viz-ptr-arrow-${pointer.color}`,
        })
      );
    }
  });

  if (pointers.length > visible.length) {
    pointerLayer.appendChild(
      text(cx, 12, `+${pointers.length - visible.length}`, "viz-panel-empty", {
        "text-anchor": "middle",
      })
    );
  }
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const nodes = normalizeNodes(data.nodes);
  if (nodes.length === 0) {
    drawEmptyState(svgEl, "暂无链表节点：请提供非空的 nodes 数组");
    return;
  }

  const pointers = normalizePointers(data.pointers);
  const rowsPresent = [];
  if (nodes.some((node) => node.row === 0)) rowsPresent.push(0);
  if (nodes.some((node) => node.row === 1)) rowsPresent.push(1);

  const twoRows = rowsPresent.length > 1;
  const rowInfos = rowsPresent.map((row) => {
    const rowNodes = nodes.filter((node) => node.row === row);
    const rowTop = twoRows ? (row === 0 ? 8 : 166) : 12;
    const nodeTop = rowTop + (twoRows ? 78 : 86);
    const layout = layoutRow(rowNodes, nodeTop);
    const byId = new Map();
    layout.positions.forEach((position) => {
      if (!byId.has(position.node.id)) byId.set(position.node.id, position);
    });
    return {
      row,
      rowNodes,
      layout,
      nodeTop,
      byId,
      positions: layout.positions,
      nullPos: layout.nullPos,
    };
  });

  const globalById = new Map();
  rowInfos.forEach((info) => {
    info.positions.forEach((position) => {
      if (!globalById.has(position.node.id)) {
        globalById.set(position.node.id, { position, rowInfo: info });
      }
    });
  });

  const highlightRaw = data.highlightEdge === null || data.highlightEdge === undefined
    ? ""
    : String(data.highlightEdge);
  const highlight = highlightRaw.replace(/\s+/g, "").toLowerCase();
  const isHighlighted = (fromId, toId) => {
    if (!highlight) return false;
    return highlight === `${String(fromId).replace(/\s+/g, "").toLowerCase()}->${String(toId)
      .replace(/\s+/g, "")
      .toLowerCase()}`;
  };

  const edgeLayer = el("g", { class: "edge-layer" });
  const nodeLayer = el("g", { class: "node-layer" });
  const pointerLayer = el("g", { class: "pointer-layer" });
  svgEl.appendChild(edgeLayer);
  svgEl.appendChild(nodeLayer);
  svgEl.appendChild(pointerLayer);

  // 边
  const resolveTarget = (id, info) => {
    const sameRow = info.byId.get(id);
    if (sameRow) return { position: sameRow, row: info.row };
    return globalById.get(id) || null;
  };

  rowInfos.forEach((info) => {
    const ctx = { isHighlighted, nextCurveOffset: info.row * 2, prevCurveOffset: 0 };
    const lastPosition = info.positions[info.positions.length - 1];

    info.positions.forEach((position) => {
      const node = position.node;
      if (node.nextId === null) {
        drawNullEdge(edgeLayer, position, info.nullPos, position === lastPosition, ctx);
      } else {
        const targetRef = resolveTarget(node.nextId, info);
        if (targetRef) {
          const targetRow = targetRef.rowInfo ? targetRef.rowInfo.row : targetRef.row;
          drawNextEdge(
            edgeLayer,
            Object.assign({ row: info.row }, position),
            Object.assign({ row: targetRow }, targetRef.position),
            ctx
          );
        }
      }

      if (node.prevId !== null) {
        const prevRef = resolveTarget(node.prevId, info);
        if (prevRef) {
          drawPrevEdge(edgeLayer, position, prevRef.position, ctx);
        }
      }
    });
  });

  // 节点
  rowInfos.forEach((info) => {
    info.positions.forEach((position) => {
      const node = position.node;
      const group = el("g", { class: `viz-node ${stateClass(node.state)}` });
      group.appendChild(
        el("rect", {
          x: position.x,
          y: position.y,
          width: position.w,
          height: position.h,
          rx: 7,
        })
      );

      const hasPtrCell = position.w >= 34;
      const valueW = hasPtrCell ? position.w * 0.66 : position.w;
      if (hasPtrCell) {
        group.appendChild(
          el("line", {
            x1: position.x + valueW,
            y1: position.y,
            x2: position.x + valueW,
            y2: position.y + position.h,
            class: "viz-axis",
          })
        );
        group.appendChild(
          el("circle", {
            cx: position.x + valueW + (position.w - valueW) / 2,
            cy: position.y + position.h / 2,
            r: 3.2,
            style: "fill: var(--state-border, var(--algo-idle-border));stroke:none",
          })
        );
      }

      const fontSize = Math.max(8, Math.min(13, position.w / 4.2));
      group.appendChild(
        text(
          position.x + valueW / 2,
          position.y + position.h / 2 + Math.round(fontSize * 0.35),
          truncate(node.value, Math.max(2, Math.floor(valueW / 7.5))),
          "viz-value",
          { "text-anchor": "middle", style: `font-size:${fontSize}px` }
        )
      );
      nodeLayer.appendChild(group);
    });

    // NULL 终端
    const nullPos = info.nullPos;
    const nullGroup = el("g", { class: "viz-panel" });
    nullGroup.appendChild(
      el("rect", {
        x: nullPos.x,
        y: nullPos.y,
        width: nullPos.w,
        height: nullPos.h,
        rx: 14,
      })
    );
    nullGroup.appendChild(
      text(nullPos.centerX, nullPos.centerY + 4, "NULL", "viz-panel-empty", {
        "text-anchor": "middle",
        style: "font-size:10px",
      })
    );
    nodeLayer.appendChild(nullGroup);
  });

  // 外部指针分组（同一节点多个指针垂直堆叠）
  const groups = new Map();
  const invalid = [];

  pointers.forEach((pointer) => {
    if (pointer.isNull) {
      const wantedRow = pointer.row === 1 && rowInfos.some((info) => info.row === 1) ? 1 : rowInfos[0].row;
      const info = rowInfos.find((item) => item.row === wantedRow) || rowInfos[0];
      const key = `null:${info.row}`;
      if (!groups.has(key)) {
        groups.set(key, { target: info.nullPos, targetY: info.nullPos.y, list: [] });
      }
      groups.get(key).list.push(pointer);
      return;
    }

    const found = pointer.nodeId === null ? null : globalById.get(pointer.nodeId);
    if (!found) {
      if (invalid.length < 4) invalid.push(pointer);
      return;
    }
    const position = found.position;
    const key = `node:${position.node.id}`;
    if (!groups.has(key)) {
      groups.set(key, { target: position, targetY: position.y, list: [] });
    }
    groups.get(key).list.push(pointer);
  });

  groups.forEach((group) => {
    drawPointerStack(pointerLayer, group.target, group.list, group.targetY);
  });

  invalid.forEach((pointer, index) => {
    pointerLayer.appendChild(
      text(
        20,
        20 + index * 15,
        `${truncate(pointer.name, 9)} → ?`,
        `viz-ptr-label viz-ptr-${pointer.color}`,
        { "text-anchor": "start" }
      )
    );
  });
}

export default render;
