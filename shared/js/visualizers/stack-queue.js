/* ==========================================================================
   stack-queue.js — SPEC 6.3 栈 / 队列 / 双端队列
   纯原生 SVG，无任何外部依赖。
   - 可选顶部 inputArray 扫描条与指针
   - 1~2 个容器并排：stack 顶部开口 U 型；queue/deque 左右开口水平通道
   - capacity 存在时绘制固定虚线槽位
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

function toNumber(value, fallback = NaN) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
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

function normalizeItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((raw) => {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      return { value: raw.value, state: raw.state, subLabel: raw.subLabel };
    }
    return { value: raw };
  });
}

function normalizePointers(rawPointers) {
  if (!Array.isArray(rawPointers)) return [];
  const result = [];
  rawPointers.forEach((pointer, index) => {
    if (!pointer || typeof pointer !== "object") return;
    const rawIndex = Number(pointer.index);
    if (!Number.isFinite(rawIndex)) return;
    result.push({
      idx: Math.trunc(rawIndex),
      name:
        pointer.name === null || pointer.name === undefined || pointer.name === ""
          ? "ptr"
          : String(pointer.name),
      color: ptrColor(pointer.color, index),
      slot: 0,
    });
  });
  return result;
}

function splitPointers(pointers, count) {
  const inRange = [];
  const left = [];
  const right = [];
  const slotMap = new Map();
  pointers.forEach((pointer) => {
    if (pointer.idx >= 0 && pointer.idx < count) {
      const slot = slotMap.get(pointer.idx) || 0;
      slotMap.set(pointer.idx, slot + 1);
      inRange.push(Object.assign({}, pointer, { slot }));
    } else if (pointer.idx < 0) {
      left.push(pointer);
    } else {
      right.push(pointer);
    }
  });
  let maxStack = 0;
  slotMap.forEach((value) => {
    maxStack = Math.max(maxStack, value);
  });
  return { inRange, left, right, maxStack };
}

function normalizeWindow(rawWindow, count) {
  if (!rawWindow || typeof rawWindow !== "object") return null;
  let start = Number(rawWindow.start);
  let end = Number(rawWindow.end);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  start = Math.trunc(start);
  end = Math.trunc(end);
  if (start > end) {
    const swap = start;
    start = end;
    end = swap;
  }
  if (end < 0 || start >= count) return null;
  return {
    start: Math.max(0, Math.min(count - 1, start)),
    end: Math.max(0, Math.min(count - 1, end)),
    label: rawWindow.label,
  };
}

function drawEmptyState(svgEl, message, top, bottom) {
  const height = 58;
  const center = top + (bottom - top) / 2;
  const y = Math.max(top, Math.min(bottom - height, center - height / 2));
  const group = el("g", { class: "viz-panel" });
  group.appendChild(el("rect", { x: 140, y, width: 480, height, rx: 10 }));
  group.appendChild(
    text(VIEW_W / 2, y + height / 2 + 4, message, "viz-panel-empty", { "text-anchor": "middle" })
  );
  svgEl.appendChild(group);
}

/* ------------------------------ 顶部输入数组 ------------------------------ */

function drawInputArray(svgEl, input) {
  const items = normalizeItems(input.items);
  const count = items.length;
  if (count === 0) return 0;

  const pointers = normalizePointers(input.pointers);
  const info = splitPointers(pointers, count);
  const win = normalizeWindow(input.windowRange, count);

  const leftPad = 24 + (info.left.length ? 68 : 0);
  const rightPad = 24 + (info.right.length ? 68 : 0);
  const availW = Math.max(80, VIEW_W - leftPad - rightPad);
  const gap = count <= 16 ? 5 : 3;
  const cellW = Math.max(count <= 16 ? 20 : 6, Math.min(46, (availW - gap * (count - 1)) / count));
  const totalW = count * cellW + (count - 1) * gap;
  const startX = leftPad + Math.max(0, (availW - totalW) / 2);
  const step = cellW + gap;

  const cellH = 34;
  const cellY = 52 + Math.max(0, info.maxStack - 1) * 14;
  const slotGap = 14;

  svgEl.appendChild(
    text(20, 16, "输入数组 · 当前扫描", "viz-panel-title", { "text-anchor": "start" })
  );

  if (win) {
    const winX = startX + win.start * step - 4;
    const winW = cellW + (win.end - win.start) * step + 8;
    svgEl.appendChild(
      el("rect", {
        class: "viz-window",
        x: winX,
        y: cellY - 6,
        width: winW,
        height: cellH + 12,
        rx: 5,
      })
    );
  }

  items.forEach((item, index) => {
    const x = startX + index * step;
    const group = el("g", { class: `viz-cell ${stateClass(item.state)}` });
    group.appendChild(el("rect", { x, y: cellY, width: cellW, height: cellH, rx: 6 }));
    const fontSize = Math.max(8, Math.min(13, Math.round(cellW * 0.36)));
    group.appendChild(
      text(
        x + cellW / 2,
        cellY + cellH / 2 + Math.round(fontSize * 0.35),
        truncate(item.value, Math.max(2, Math.floor(cellW / 8))),
        "viz-value",
        { "text-anchor": "middle", style: `font-size:${fontSize}px` }
      )
    );
    svgEl.appendChild(group);
    svgEl.appendChild(
      text(x + cellW / 2, cellY + cellH + 13, String(index), "viz-index", {
        "text-anchor": "middle",
      })
    );
  });

  info.inRange.forEach((pointer) => {
    const cx = startX + pointer.idx * step + cellW / 2;
    const labelY = cellY - 12 - pointer.slot * slotGap;
    svgEl.appendChild(
      text(cx, labelY, truncate(pointer.name, 8), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "middle",
      })
    );
    if (pointer.slot === 0) {
      svgEl.appendChild(
        el("line", {
          x1: cx,
          y1: labelY + 4,
          x2: cx,
          y2: cellY - 8,
          class: `viz-ptr viz-ptr-${pointer.color}`,
        })
      );
      svgEl.appendChild(
        el("polygon", {
          points: `${cx - 4},${cellY - 8} ${cx + 4},${cellY - 8} ${cx},${cellY - 1}`,
          class: `viz-ptr-arrow-${pointer.color}`,
        })
      );
    }
  });

  const centerY = cellY + cellH / 2;
  info.left.forEach((pointer, i) => {
    const y = centerY + (i - (info.left.length - 1) / 2) * 16;
    const anchorX = startX - 20;
    svgEl.appendChild(
      text(anchorX, y + 4, truncate(pointer.name, 8), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "end",
      })
    );
    svgEl.appendChild(
      el("line", {
        x1: anchorX + 4,
        y1: y,
        x2: startX - 9,
        y2: y,
        class: `viz-ptr viz-ptr-${pointer.color}`,
      })
    );
    svgEl.appendChild(
      el("polygon", {
        points: `${startX - 8},${y - 4} ${startX - 8},${y + 4} ${startX - 1},${y}`,
        class: `viz-ptr-arrow-${pointer.color}`,
      })
    );
  });

  const rightEdge = startX + totalW;
  info.right.forEach((pointer, i) => {
    const y = centerY + (i - (info.right.length - 1) / 2) * 16;
    const anchorX = rightEdge + 20;
    svgEl.appendChild(
      text(anchorX, y + 4, truncate(pointer.name, 8), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "start",
      })
    );
    svgEl.appendChild(
      el("line", {
        x1: rightEdge + 9,
        y1: y,
        x2: anchorX - 4,
        y2: y,
        class: `viz-ptr viz-ptr-${pointer.color}`,
      })
    );
    svgEl.appendChild(
      el("polygon", {
        points: `${rightEdge + 8},${y - 4} ${rightEdge + 8},${y + 4} ${rightEdge + 1},${y}`,
        class: `viz-ptr-arrow-${pointer.color}`,
      })
    );
  });

  let bottom = cellY + cellH + 22;
  if (win) {
    const rangeLabel =
      win.label === null || win.label === undefined || win.label === ""
        ? `[${win.start}, ${win.end}]`
        : `[${win.start}, ${win.end}] · ${win.label}`;
    svgEl.appendChild(
      text(startX + totalW / 2, cellY + cellH + 28, rangeLabel, "viz-window-label", {
        "text-anchor": "middle",
      })
    );
    bottom = Math.max(bottom, cellY + cellH + 34);
  }

  return bottom;
}

/* ------------------------------ 栈容器 ------------------------------ */

function drawStack(svgEl, container, box) {
  const items = normalizeItems(container.items);
  const capacity = Math.trunc(toNumber(container.capacity, 0));
  const colX = box.x;
  const colW = box.width;

  const labelTop = box.contentTop + 8;
  const stackBottom = box.contentBottom - 26;
  const availableH = Math.max(40, stackBottom - labelTop - 8);
  const maxSlots = Math.max(1, Math.floor(availableH / 14));
  const requestedSlots = Math.max(1, capacity > 0 ? capacity : 0, items.length);
  const slots = Math.min(requestedSlots, maxSlots);
  const hiddenItems = Math.max(0, items.length - slots);
  const visibleItems = hiddenItems ? items.slice(hiddenItems) : items;
  const slotH = Math.max(14, Math.min(38, availableH / slots));
  const stackHeight = slotH * slots;
  const stackTop = stackBottom - stackHeight;
  const width = Math.max(96, Math.min(190, colW - 96));
  const x = colX + (colW - width) / 2;
  const centerX = x + width / 2;

  // U 型容器：顶部开口
  svgEl.appendChild(
    el("path", {
      d: `M ${x - 8} ${stackTop - 10} L ${x - 8} ${stackBottom + 2} L ${
        x + width + 8
      } ${stackBottom + 2} L ${x + width + 8} ${stackTop - 10}`,
      class: "viz-edge",
      style: "stroke: var(--algo-idle-border)",
    })
  );

  // 固定容量槽位（虚线）
  if (capacity > 0) {
    for (let i = 0; i < slots; i += 1) {
      const y = stackBottom - (i + 1) * slotH + 2;
      svgEl.appendChild(
        el("rect", {
          x,
          y,
          width,
          height: slotH - 4,
          rx: 5,
          class: "viz-cell",
          style: "fill:none;stroke-dasharray:4 4;opacity:0.45",
        })
      );
    }
  }

  // 元素从栈底向上堆叠
  visibleItems.forEach((item, index) => {
    const y = stackBottom - (index + 1) * slotH + 2;
    const h = slotH - 4;
    const group = el("g", { class: `viz-cell ${stateClass(item.state)}` });
    group.appendChild(el("rect", { x, y, width, height: h, rx: 5 }));
    const hasSub = item.subLabel !== null && item.subLabel !== undefined && item.subLabel !== "";
    group.appendChild(
      text(
        centerX,
        y + h / 2 + (hasSub ? -2 : 4),
        truncate(item.value, Math.max(2, Math.floor(width / 9))),
        "viz-value",
        { "text-anchor": "middle", style: "font-size:12px" }
      )
    );
    if (hasSub) {
      group.appendChild(
        text(centerX, y + h / 2 + 11, truncate(item.subLabel, Math.floor(width / 6)), "viz-index", {
          "text-anchor": "middle",
          style: "font-size:9px",
        })
      );
    }
    svgEl.appendChild(group);
  });

  if (visibleItems.length === 0) {
    svgEl.appendChild(
      text(centerX, stackBottom - 10, "空栈", "viz-panel-empty", { "text-anchor": "middle" })
    );
  }

  if (hiddenItems > 0) {
    svgEl.appendChild(
      text(x - 2, stackBottom + 18, `+${hiddenItems}`, "viz-panel-empty", {
        "text-anchor": "end",
      })
    );
  }

  const topItemY = visibleItems.length
    ? stackBottom - Math.min(visibleItems.length, slots) * slotH + slotH / 2
    : stackBottom - slotH / 2;
  svgEl.appendChild(
    text(centerX, Math.max(labelTop, topItemY - slotH / 2 - 10), "栈顶 ↓", "viz-index", {
      "text-anchor": "middle",
    })
  );
  svgEl.appendChild(
    text(
      centerX,
      stackBottom + 18,
      hiddenItems > 0 ? "↑ 栈底（省略部分）" : "↑ 栈底",
      "viz-index",
      { "text-anchor": "middle" }
    )
  );
}

/* ------------------------------ 队列 / 双端队列 ------------------------------ */

function drawQueue(svgEl, container, box) {
  const items = normalizeItems(container.items);
  const kind = container.kind === "deque" ? "deque" : "queue";
  const capacity = Math.trunc(toNumber(container.capacity, 0));
  const displaySlots = Math.max(4, capacity > 0 ? capacity : 0, items.length);
  const colX = box.x;
  const colW = box.width;

  const channelH = Math.max(40, Math.min(62, box.contentBottom - box.contentTop - 46));
  let slotW = Math.min(62, Math.max(8, (colW - 36) / displaySlots));
  if (slotW * displaySlots > colW - 16) slotW = (colW - 16) / displaySlots;
  const channelW = slotW * displaySlots;
  const x = colX + (colW - channelW) / 2;
  const cy = box.contentTop + (box.contentBottom - box.contentTop) / 2 - 6;
  const top = cy - channelH / 2;
  const bottom = cy + channelH / 2;

  // 左右开口的水平通道：只画上下两条边
  svgEl.appendChild(
    el("line", {
      x1: x,
      y1: top,
      x2: x + channelW,
      y2: top,
      class: "viz-edge",
      style: "stroke: var(--algo-idle-border)",
    })
  );
  svgEl.appendChild(
    el("line", {
      x1: x,
      y1: bottom,
      x2: x + channelW,
      y2: bottom,
      class: "viz-edge",
      style: "stroke: var(--algo-idle-border)",
    })
  );

  for (let i = 0; i < displaySlots; i += 1) {
    const slotX = x + i * slotW;
    const item = i < items.length ? items[i] : null;

    if (!item && capacity > 0) {
      svgEl.appendChild(
        el("rect", {
          x: slotX + 3,
          y: top + 6,
          width: Math.max(4, slotW - 6),
          height: Math.max(10, channelH - 12),
          rx: 5,
          class: "viz-cell",
          style: "fill:none;stroke-dasharray:4 4;opacity:0.45",
        })
      );
    }

    if (item) {
      const cellW = Math.max(6, slotW - 6);
      const cellH = Math.max(18, channelH - 12);
      const group = el("g", { class: `viz-cell ${stateClass(item.state)}` });
      group.appendChild(
        el("rect", { x: slotX + 3, y: cy - cellH / 2, width: cellW, height: cellH, rx: 5 })
      );
      const hasSub = item.subLabel !== null && item.subLabel !== undefined && item.subLabel !== "";
      group.appendChild(
        text(
          slotX + 3 + cellW / 2,
          cy + (hasSub ? -2 : 4),
          truncate(item.value, Math.max(2, Math.floor(cellW / 8))),
          "viz-value",
          { "text-anchor": "middle", style: "font-size:12px" }
        )
      );
      if (hasSub) {
        group.appendChild(
          text(slotX + 3 + cellW / 2, cy + 12, truncate(item.subLabel, Math.floor(cellW / 6)), "viz-index", {
            "text-anchor": "middle",
            style: "font-size:9px",
          })
        );
      }
      svgEl.appendChild(group);
    }

    if (capacity > 0 && slotW >= 16) {
      svgEl.appendChild(
        text(slotX + slotW / 2, bottom + 14, String(i), "viz-index", {
          "text-anchor": "middle",
          style: "font-size:9px",
        })
      );
    }
  }

  if (items.length === 0) {
    svgEl.appendChild(
      text(x + channelW / 2, cy + 4, "空队列", "viz-panel-empty", { "text-anchor": "middle" })
    );
  }

  const frontLabel = kind === "deque" ? "Front ⇤" : "Front";
  const rearLabel = kind === "deque" ? "Rear ⇥" : "Rear";
  svgEl.appendChild(
    text(x, top - 8, frontLabel, "viz-index", { "text-anchor": "start", style: "font-weight:700" })
  );
  svgEl.appendChild(
    text(x + channelW, top - 8, rearLabel, "viz-index", { "text-anchor": "end", style: "font-weight:700" })
  );
}

/* ------------------------------ 容器分发 ------------------------------ */

function drawContainer(svgEl, container, box) {
  const kind = container.kind === "stack" ? "stack" : container.kind === "deque" ? "deque" : "queue";
  const title =
    container.title === null || container.title === undefined || container.title === ""
      ? kind === "stack"
        ? "栈"
        : kind === "deque"
          ? "双端队列"
          : "队列"
      : String(container.title);
  svgEl.appendChild(
    text(box.x + box.width / 2, box.top + 16, truncate(title, Math.floor(box.width / 9)), "viz-panel-title", {
      "text-anchor": "middle",
      style: "fill: var(--text-primary); font-size: 12px; letter-spacing: 0;",
    })
  );

  if (kind === "stack") {
    drawStack(svgEl, container, box);
  } else {
    drawQueue(svgEl, container, box);
  }
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const input = data.inputArray && typeof data.inputArray === "object" ? data.inputArray : null;
  const inputBottom = input && Array.isArray(input.items) && input.items.length ? drawInputArray(svgEl, input) : 0;

  const containers = Array.isArray(data.containers)
    ? data.containers.filter((container) => container && typeof container === "object").slice(0, 2)
    : [];

  const topY = inputBottom ? inputBottom + 12 : 20;
  const bottomY = 342;

  if (containers.length === 0) {
    drawEmptyState(
      svgEl,
      inputBottom ? "暂无容器：containers 为空，仅显示输入数组" : "暂无数据：请提供 containers 数组",
      topY,
      bottomY
    );
    return;
  }

  const gap = containers.length > 1 ? 24 : 0;
  const maxTotalW = 716;
  const colW = (maxTotalW - gap * (containers.length - 1)) / containers.length;
  const totalW = colW * containers.length + gap * (containers.length - 1);
  const startX = (VIEW_W - totalW) / 2;

  containers.forEach((container, index) => {
    const x = startX + index * (colW + gap);
    drawContainer(svgEl, container, {
      x,
      width: colW,
      top: topY,
      contentTop: topY + 30,
      contentBottom: bottomY,
    });
  });
}

export default render;
