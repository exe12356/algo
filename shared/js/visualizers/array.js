/* ==========================================================================
   array.js — SPEC 6.1 数组 / 双指针 / 滑动窗口 / 柱状图
   纯原生 SVG，无任何外部依赖。
   状态色全部复用 visualizers.css 的 .state-* 与 .viz-* 类。
   所有坐标均基于 viewBox="0 0 760 360"，渲染时整体重建。
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_W = 760;
const VIEW_H = 360;

const AUX_ROW_H = 30;
const AUX_GAP = 8;
const AUX_BOTTOM = 344;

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

function toNumber(value, fallback = 0) {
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

function drawEmptyState(svgEl, message, top, bottom) {
  const height = 60;
  const center = top + (bottom - top) / 2;
  const y = Math.max(top, Math.min(bottom - height, center - height / 2));
  const group = el("g", { class: "viz-panel" });
  group.appendChild(el("rect", { x: 140, y, width: 480, height, rx: 10 }));
  group.appendChild(
    text(VIEW_W / 2, y + height / 2 + 4, message, "viz-panel-empty", { "text-anchor": "middle" })
  );
  svgEl.appendChild(group);
}

/* ------------------------------ 数据规整 ------------------------------ */

function collectAuxRows(payload) {
  if (!Array.isArray(payload.auxRows)) return [];
  return payload.auxRows
    .filter((row) => row && typeof row === "object" && Array.isArray(row.items))
    .slice(0, 4);
}

function normalizeItems(items) {
  return items.map((item) => {
    if (item && typeof item === "object" && !Array.isArray(item)) return item;
    return { value: item };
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

/**
 * 计算每个下标上需要堆叠的指针槽位，保证同格多指针绝不重叠。
 * 越界指针（idx < 0 或 idx >= n）单独返回，左右边界外绘制。
 */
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

function sequenceLayout(count, leftPad, rightPad, maxCellW, minCellW, preferredGap) {
  const availW = Math.max(60, VIEW_W - leftPad - rightPad);
  const gap = count <= 16 ? preferredGap : Math.max(2, preferredGap / 2);
  const rawW = (availW - gap * (count - 1)) / count;
  const cellW = Math.max(minCellW, Math.min(maxCellW, rawW));
  const totalW = count * cellW + (count - 1) * gap;
  const startX = leftPad + Math.max(0, (availW - totalW) / 2);
  return { cellW, gap, step: cellW + gap, totalW, startX };
}

/* ------------------------------ 指针绘制 ------------------------------ */

function drawDownPointer(svgEl, cx, cellTop, name, color, slot, slotGap) {
  const labelY = cellTop - 14 - slot * slotGap;
  svgEl.appendChild(
    text(cx, labelY, truncate(name, 8), `viz-ptr-label viz-ptr-${color}`, {
      "text-anchor": "middle",
    })
  );
  if (slot === 0) {
    svgEl.appendChild(
      el("line", {
        x1: cx,
        y1: labelY + 4,
        x2: cx,
        y2: cellTop - 8,
        class: `viz-ptr viz-ptr-${color}`,
      })
    );
    svgEl.appendChild(
      el("polygon", {
        points: `${cx - 4},${cellTop - 8} ${cx + 4},${cellTop - 8} ${cx},${cellTop - 1}`,
        class: `viz-ptr-arrow-${color}`,
      })
    );
  }
}

function drawSidePointers(svgEl, list, layout, cellTop, cellH) {
  const centerY = cellTop + cellH / 2;
  const leftCount = list.left.length;
  const rightCount = list.right.length;

  list.left.forEach((pointer, i) => {
    const y = centerY + (i - (leftCount - 1) / 2) * 18;
    const anchorX = layout.startX - 24;
    svgEl.appendChild(
      text(anchorX, y + 4, truncate(pointer.name, 8), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "end",
      })
    );
    svgEl.appendChild(
      el("line", {
        x1: anchorX + 4,
        y1: y,
        x2: layout.startX - 10,
        y2: y,
        class: `viz-ptr viz-ptr-${pointer.color}`,
      })
    );
    svgEl.appendChild(
      el("polygon", {
        points: `${layout.startX - 9},${y - 4} ${layout.startX - 9},${y + 4} ${layout.startX - 2},${y}`,
        class: `viz-ptr-arrow-${pointer.color}`,
      })
    );
  });

  const rightEdge = layout.startX + layout.totalW;
  list.right.forEach((pointer, i) => {
    const y = centerY + (i - (rightCount - 1) / 2) * 18;
    const anchorX = rightEdge + 24;
    svgEl.appendChild(
      text(anchorX, y + 4, truncate(pointer.name, 8), `viz-ptr-label viz-ptr-${pointer.color}`, {
        "text-anchor": "start",
      })
    );
    svgEl.appendChild(
      el("line", {
        x1: rightEdge + 10,
        y1: y,
        x2: anchorX - 4,
        y2: y,
        class: `viz-ptr viz-ptr-${pointer.color}`,
      })
    );
    svgEl.appendChild(
      el("polygon", {
        points: `${rightEdge + 9},${y - 4} ${rightEdge + 9},${y + 4} ${rightEdge + 2},${y}`,
        class: `viz-ptr-arrow-${pointer.color}`,
      })
    );
  });
}

/* ------------------------------ auxRows 辅助行 ------------------------------ */

function drawAuxRows(svgEl, rows, top) {
  rows.forEach((row, rowIndex) => {
    const y = top + rowIndex * (AUX_ROW_H + AUX_GAP);
    // 面板标题 11px 带字距，起点 x=20、芯片区起点 x=126，最多 8 个全角字符才不会压到首个芯片
    const title = truncate(row.title === undefined ? `辅助 ${rowIndex + 1}` : row.title, 8);
    svgEl.appendChild(
      text(20, y + 20, title, "viz-panel-title", { "text-anchor": "start" })
    );

    const startX = 126;
    const availW = VIEW_W - startX - 20;
    const items = Array.isArray(row.items) ? row.items : [];
    if (items.length === 0) {
      svgEl.appendChild(
        text(startX, y + 20, "（空）", "viz-panel-empty", { "text-anchor": "start" })
      );
      return;
    }

    const chipW = 40;
    const chipH = 24;
    const gap = 5;
    const capacity = Math.max(1, Math.floor((availW + gap) / (chipW + gap)));
    const visible = items.length > capacity ? Math.max(0, capacity - 1) : items.length;

    for (let i = 0; i < visible; i += 1) {
      const x = startX + i * (chipW + gap);
      const group = el("g", { class: "viz-cell state-idle" });
      group.appendChild(el("rect", { x, y: y + 3, width: chipW, height: chipH, rx: 5 }));
      group.appendChild(
        text(x + chipW / 2, y + 3 + chipH / 2 + 4, truncate(items[i], 5), "viz-value", {
          "text-anchor": "middle",
          style: "font-size:10px",
        })
      );
      svgEl.appendChild(group);
    }

    if (visible < items.length) {
      const x = startX + visible * (chipW + gap);
      const hidden = items.length - visible;
      svgEl.appendChild(
        text(x, y + 3 + chipH / 2 + 4, `+${hidden}`, "viz-panel-empty", {
          "text-anchor": "start",
        })
      );
    }
  });
}

/* ------------------------------ cells 模式 ------------------------------ */

function drawCells(svgEl, items, pointers, payload, auxTop) {
  const count = items.length;
  const info = splitPointers(pointers, count);
  const win = normalizeWindow(payload.windowRange, count);

  const leftPad = 24 + (info.left.length ? 82 : 0);
  const rightPad = 24 + (info.right.length ? 82 : 0);
  const layout = sequenceLayout(count, leftPad, rightPad, 52, count <= 16 ? 32 : 10, 8);

  const areaTop = 14;
  const areaBottom = auxTop - 12;
  const areaH = Math.max(90, areaBottom - areaTop);
  const slotGap = areaH >= 210 ? 16 : 14;
  const pointerArea = info.maxStack ? 10 + info.maxStack * slotGap : 8;
  const cellH = areaH >= 200 ? 48 : 38;
  const labelRow = win ? 38 : 26;
  const blockH = pointerArea + cellH + labelRow;

  let cellY = areaTop + Math.max(0, (areaH - blockH) / 2) + pointerArea;
  cellY = Math.max(areaTop + pointerArea, Math.min(cellY, areaBottom - cellH - labelRow));

  if (win) {
    const winX = layout.startX + win.start * layout.step - 5;
    const winW = layout.cellW + (win.end - win.start) * layout.step + 10;
    svgEl.appendChild(
      el("rect", {
        class: "viz-window",
        x: winX,
        y: cellY - 8,
        width: winW,
        height: cellH + 16,
        rx: 6,
      })
    );
    const rangeLabel =
      win.label === null || win.label === undefined || win.label === ""
        ? `[${win.start}, ${win.end}]`
        : `[${win.start}, ${win.end}] · ${win.label}`;
    svgEl.appendChild(
      text(winX + winW / 2, cellY + cellH + 34, rangeLabel, "viz-window-label", {
        "text-anchor": "middle",
      })
    );
  }

  items.forEach((item, index) => {
    const x = layout.startX + index * layout.step;
    const group = el("g", { class: `viz-cell ${stateClass(item.state)}` });
    group.appendChild(el("rect", { x, y: cellY, width: layout.cellW, height: cellH, rx: 7 }));
    const fontSize = Math.max(9, Math.min(15, Math.round(layout.cellW * 0.36)));
    group.appendChild(
      text(
        x + layout.cellW / 2,
        cellY + cellH / 2 + Math.round(fontSize * 0.35),
        truncate(item.value, Math.max(2, Math.floor(layout.cellW / 8.5))),
        "viz-value",
        {
          "text-anchor": "middle",
          style: `font-size:${fontSize}px`,
        }
      )
    );
    svgEl.appendChild(group);

    const below =
      item.label === null || item.label === undefined ? String(index) : String(item.label);
    svgEl.appendChild(
      text(
        x + layout.cellW / 2,
        cellY + cellH + 15,
        truncate(below, Math.max(2, Math.floor(layout.cellW / 6))),
        "viz-index",
        { "text-anchor": "middle" }
      )
    );
  });

  info.inRange.forEach((pointer) => {
    const cx = layout.startX + pointer.idx * layout.step + layout.cellW / 2;
    drawDownPointer(svgEl, cx, cellY, pointer.name, pointer.color, pointer.slot, slotGap);
  });

  drawSidePointers(svgEl, info, layout, cellY, cellH);
}

/* ------------------------------ bars 模式 ------------------------------ */

function drawBars(svgEl, items, pointers, payload, auxTop) {
  const count = items.length;
  const info = splitPointers(pointers, count);
  const win = normalizeWindow(payload.windowRange, count);

  const leftPad = 24 + (info.left.length ? 82 : 0);
  const rightPad = 24 + (info.right.length ? 82 : 0);
  const layout = sequenceLayout(count, leftPad, rightPad, 48, 6, 10);

  let maxVal = 0;
  items.forEach((item) => {
    const value = Math.max(0, toNumber(item.value, 0));
    maxVal = Math.max(maxVal, value);
  });
  if (maxVal <= 0) maxVal = 1;

  const areaTop = 14;
  const areaBottom = auxTop - 10;
  const topReserve = 28 + (info.maxStack ? (info.maxStack - 1) * 16 : 0);
  const baseline = areaBottom - 22;
  const maxBarH = Math.max(26, Math.min(210, baseline - areaTop - topReserve));

  const barHeight = (value) => {
    const safe = Math.max(0, Math.min(maxVal, toNumber(value, 0)));
    return 20 + (safe / maxVal) * Math.max(0, maxBarH - 20);
  };

  // 水面绘制在柱子之前，半透明覆盖，不遮挡柱体描边
  const water = payload.waterArea;
  if (water && typeof water === "object" && count > 0) {
    const rawLeft = Number(water.leftIdx);
    const rawRight = Number(water.rightIdx);
    if (Number.isFinite(rawLeft) && Number.isFinite(rawRight)) {
      const li = Math.max(0, Math.min(count - 1, Math.trunc(rawLeft)));
      const ri = Math.max(0, Math.min(count - 1, Math.trunc(rawRight)));
      const centerOf = (idx) => layout.startX + idx * layout.step + layout.cellW / 2;
      const fromX = centerOf(Math.min(li, ri));
      const toX = centerOf(Math.max(li, ri));
      const level = Math.max(0, Math.min(maxVal, toNumber(water.height, 0)));
      const waterTop = baseline - (level / maxVal) * maxBarH;
      if (toX - fromX > 2 && baseline - waterTop > 1 && level > 0) {
        svgEl.appendChild(
          el("rect", {
            class: "viz-water",
            x: fromX,
            y: waterTop,
            width: toX - fromX,
            height: baseline - waterTop,
            rx: 3,
          })
        );
        const areaValue = Number(water.area);
        const label = Number.isFinite(areaValue)
          ? `面积 = ${Math.round(areaValue * 100) / 100}`
          : `水面高度 = ${Math.round(level * 100) / 100}`;
        svgEl.appendChild(
          text((fromX + toX) / 2, Math.max(areaTop + 10, waterTop - 7), label, "viz-window-label", {
            "text-anchor": "middle",
          })
        );
      }
    }
  }

  if (win) {
    const winX = layout.startX + win.start * layout.step - 5;
    const winW = layout.cellW + (win.end - win.start) * layout.step + 10;
    svgEl.appendChild(
      el("rect", {
        class: "viz-window",
        x: winX,
        y: areaTop + 6,
        width: winW,
        height: baseline - areaTop - 2,
        rx: 6,
      })
    );
    const rangeLabel =
      win.label === null || win.label === undefined || win.label === ""
        ? `[${win.start}, ${win.end}]`
        : `[${win.start}, ${win.end}] · ${win.label}`;
    svgEl.appendChild(
      text(winX + winW - 4, areaTop + 2, rangeLabel, "viz-window-label", {
        "text-anchor": "end",
      })
    );
  }

  items.forEach((item, index) => {
    const x = layout.startX + index * layout.step;
    const value = Math.max(0, toNumber(item.value, 0));
    const height = barHeight(value);
    const y = baseline - height;
    const group = el("g", { class: `viz-bar ${stateClass(item.state)}` });
    group.appendChild(
      el("rect", { x, y, width: layout.cellW, height, rx: Math.min(6, layout.cellW / 3) })
    );
    svgEl.appendChild(group);

    const fontSize = layout.cellW >= 26 ? 10.5 : 9;
    svgEl.appendChild(
      text(
        x + layout.cellW / 2,
        y + Math.min(15, height / 2 + 4),
        truncate(item.value, Math.max(2, Math.floor(layout.cellW / 8))),
        "viz-value",
        { "text-anchor": "middle", style: `font-size:${fontSize}px` }
      )
    );

    const below =
      item.label === null || item.label === undefined ? String(index) : String(item.label);
    svgEl.appendChild(
      text(x + layout.cellW / 2, baseline + 15, truncate(below, 5), "viz-index", {
        "text-anchor": "middle",
      })
    );
  });

  info.inRange.forEach((pointer) => {
    const index = Math.max(0, Math.min(count - 1, pointer.idx));
    const value = Math.max(0, toNumber(items[index].value, 0));
    const barTop = baseline - barHeight(value);
    const cx = layout.startX + index * layout.step + layout.cellW / 2;
    const labelY = barTop - 10 - pointer.slot * 16;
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
          y2: barTop - 8,
          class: `viz-ptr viz-ptr-${pointer.color}`,
        })
      );
      svgEl.appendChild(
        el("polygon", {
          points: `${cx - 4},${barTop - 8} ${cx + 4},${barTop - 8} ${cx},${barTop - 1}`,
          class: `viz-ptr-arrow-${pointer.color}`,
        })
      );
    }
  });

  drawSidePointers(svgEl, info, layout, baseline - maxBarH, maxBarH);
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {import("../../..").ArrayVisualPayload|any} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items = normalizeItems(rawItems);
  const pointers = normalizePointers(data.pointers);
  const auxRows = collectAuxRows(data);

  const auxTop = auxRows.length
    ? AUX_BOTTOM - auxRows.length * AUX_ROW_H - (auxRows.length - 1) * AUX_GAP
    : AUX_BOTTOM;

  if (items.length === 0) {
    drawEmptyState(svgEl, "暂无数组元素：请提供非空的 items 数组", 30, Math.max(120, auxTop - 20));
    drawAuxRows(svgEl, auxRows, auxTop);
    return;
  }

  if (data.mode === "bars") {
    drawBars(svgEl, items, pointers, data, auxTop);
  } else {
    drawCells(svgEl, items, pointers, data, auxTop);
  }

  drawAuxRows(svgEl, auxRows, auxTop);
}

export default render;
