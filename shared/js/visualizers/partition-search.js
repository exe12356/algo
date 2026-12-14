/* ==========================================================================
   partition-search.js — HOT100 6.5 双序列分割 / 二分搜索可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "partition-search",
     leftSeq: [number | { value, label, state }],
     rightSeq: [...],
     cutLeft?: number,
     cutRight?: number,
     range?: { seq, lo, hi },
     candidate?: number | { value, label, seq, index, state },
     invalidZones?: [{ seq, start, end } | 下标],
     pointers?: [{ name, seq, index | cut, color }],
     formulaText?: string
   }

   绘制要点：
   1. 上下两条序列，各自一条可拖动的分割线（data-draggable）。
   2. 左右半区着色；被淘汰的非法区画叉号；range 画二分范围框。
   3. candidate 高亮候选值；底部公式条显示二分判断式 / 中位数不等式。
   4. 所有下标越界都会夹紧，缺字段不抛异常。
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
const PTR_COLORS = ["a", "b", "c"];

const TRACK_LEFT = 68;
const TRACK_RIGHT = 738;
const ROW_GAP = 4;
const ROW_H = 40;
const LEFT_ROW_Y = 86;
const RIGHT_ROW_Y = 224;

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

function normalizeSeq(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 24).map((entry, index) => {
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      return {
        value: entry.value !== undefined ? entry.value : entry.label,
        label:
          entry.label !== undefined && entry.label !== null
            ? String(entry.label)
            : "",
        state: entry.state,
        index,
      };
    }
    return { value: entry, label: "", state: undefined, index };
  });
}

function normalizeCut(raw, count) {
  if (raw === null || raw === undefined) return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return clamp(Math.trunc(num), 0, count);
}

function normalizeRange(raw, leftCount, rightCount) {
  if (!raw || typeof raw !== "object") return null;
  const seq =
    raw.seq !== undefined
      ? String(raw.seq).toLowerCase()
      : raw.side !== undefined
        ? String(raw.side).toLowerCase()
        : raw.row !== undefined
          ? String(raw.row).toLowerCase()
          : "left";
  const isRight = seq === "right" || seq === "b" || seq === "1" || seq === "rightseq";
  const count = isRight ? rightCount : leftCount;
  let lo = Number(
    raw.lo !== undefined
      ? raw.lo
      : raw.left !== undefined
        ? raw.left
        : raw.start !== undefined
          ? raw.start
          : raw.from
  );
  let hi = Number(
    raw.hi !== undefined
      ? raw.hi
      : raw.right !== undefined
        ? raw.right
        : raw.end !== undefined
          ? raw.end
          : raw.to
  );
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  lo = Math.trunc(lo);
  hi = Math.trunc(hi);
  if (lo > hi) {
    const swap = lo;
    lo = hi;
    hi = swap;
  }
  return {
    seq: isRight ? "right" : "left",
    lo: clamp(lo, 0, Math.max(0, count - 1)),
    hi: clamp(hi, 0, Math.max(0, count - 1)),
    label:
      raw.label === undefined || raw.label === null ? "" : String(raw.label),
  };
}

function normalizeCandidate(raw) {
  if (raw === null || raw === undefined || raw === false) return null;
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const value = raw.value !== undefined ? raw.value : raw.label;
    if (value === undefined || value === null) return null;
    const index = Math.trunc(toNumber(raw.index !== undefined ? raw.index : raw.cell, -1));
    const seq =
      raw.seq !== undefined
        ? String(raw.seq).toLowerCase()
        : raw.side !== undefined
          ? String(raw.side).toLowerCase()
          : "left";
    return {
      value,
      label:
        raw.label !== undefined && raw.label !== null ? String(raw.label) : "",
      state: raw.state,
      seq: seq === "right" || seq === "b" || seq === "1" ? "right" : "left",
      index: index >= 0 ? index : null,
    };
  }
  return {
    value: raw,
    label: String(raw),
    state: undefined,
    seq: null,
    index: null,
  };
}

function normalizeInvalidZones(raw, leftCount, rightCount) {
  const zones = [];
  const pushZone = (seq, start, end, state) => {
    const count = seq === "right" ? rightCount : leftCount;
    let lo = Math.trunc(toNumber(start, NaN));
    let hi = Math.trunc(toNumber(end, lo));
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return;
    if (lo > hi) {
      const swap = lo;
      lo = hi;
      hi = swap;
    }
    zones.push({
      seq,
      start: clamp(lo, 0, Math.max(0, count - 1)),
      end: clamp(hi, 0, Math.max(0, count - 1)),
      state,
    });
  };

  if (Array.isArray(raw)) {
    raw.slice(0, 24).forEach((entry) => {
      if (Array.isArray(entry) && entry.length >= 2) {
        pushZone("left", entry[0], entry[1]);
        return;
      }
      if (entry && typeof entry === "object") {
        const seq = String(
          entry.seq !== undefined
            ? entry.seq
            : entry.side !== undefined
              ? entry.side
              : entry.row !== undefined
                ? entry.row
                : "left"
        ).toLowerCase();
        const target = seq === "right" || seq === "b" || seq === "1" ? "right" : "left";
        if (Array.isArray(entry.indices)) {
          entry.indices.slice(0, 24).forEach((index) => {
            pushZone(target, index, index, entry.state);
          });
          return;
        }
        if (Array.isArray(entry.cells)) {
          entry.cells.slice(0, 24).forEach((index) => {
            pushZone(target, index, index, entry.state);
          });
          return;
        }
        pushZone(
          target,
          entry.start !== undefined ? entry.start : entry.from,
          entry.end !== undefined ? entry.end : entry.to,
          entry.state
        );
        return;
      }
      const index = Math.trunc(toNumber(entry, NaN));
      if (Number.isFinite(index)) pushZone("left", index, index);
    });
  } else if (raw && typeof raw === "object") {
    ["left", "right"].forEach((seq) => {
      const value = raw[seq];
      if (!Array.isArray(value)) return;
      value.slice(0, 24).forEach((entry) => {
        if (Array.isArray(entry) && entry.length >= 2) {
          pushZone(seq, entry[0], entry[1]);
        } else if (entry && typeof entry === "object") {
          pushZone(
            seq,
            entry.start !== undefined ? entry.start : entry.from,
            entry.end !== undefined ? entry.end : entry.to,
            entry.state
          );
        } else {
          pushZone(seq, entry, entry);
        }
      });
    });
  }
  return zones;
}

function normalizePointers(raw) {
  if (!Array.isArray(raw)) return [];
  const pointers = [];
  raw.slice(0, 8).forEach((pointer, index) => {
    if (!pointer || typeof pointer !== "object") return;
    const seq = String(
      pointer.seq !== undefined
        ? pointer.seq
        : pointer.side !== undefined
          ? pointer.side
          : pointer.row !== undefined
            ? pointer.row
            : "left"
    ).toLowerCase();
    const isCut = pointer.cut !== undefined || pointer.position !== undefined;
    const rawPos = isCut
      ? pointer.cut !== undefined
        ? pointer.cut
        : pointer.position
      : pointer.index !== undefined
        ? pointer.index
        : pointer.cell;
    const pos = Number(rawPos);
    if (!Number.isFinite(pos)) return;
    pointers.push({
      name:
        pointer.name !== undefined && pointer.name !== null
          ? String(pointer.name)
          : pointer.label !== undefined && pointer.label !== null
            ? String(pointer.label)
            : "ptr",
      seq: seq === "right" || seq === "b" || seq === "1" ? "right" : "left",
      pos: Math.trunc(pos),
      isCut,
      color:
        pointer.color === "a" || pointer.color === "b" || pointer.color === "c"
          ? pointer.color
          : PTR_COLORS[index % PTR_COLORS.length],
    });
  });
  return pointers;
}

/* ------------------------------ 行布局 ------------------------------ */

function layoutRow(count) {
  const trackW = TRACK_RIGHT - TRACK_LEFT;
  const gap = count <= 12 ? ROW_GAP : count <= 18 ? 3 : 2;
  const rawW = (trackW - gap * Math.max(0, count - 1)) / Math.max(1, count);
  const cellW = Math.max(10, Math.min(52, rawW));
  const totalW = count * cellW + gap * Math.max(0, count - 1);
  const startX = TRACK_LEFT + Math.max(0, (trackW - totalW) / 2);
  return {
    count,
    cellW,
    gap,
    step: cellW + gap,
    startX,
    totalW,
  };
}

function cutX(layout, cut) {
  if (layout.count <= 0) return layout.startX;
  if (cut <= 0) return layout.startX - 2;
  if (cut >= layout.count) {
    return layout.startX + (layout.count - 1) * layout.step + layout.cellW + 2;
  }
  return layout.startX + cut * layout.step - layout.gap / 2;
}

function cellCenter(layout, index) {
  return layout.startX + index * layout.step + layout.cellW / 2;
}

/* ------------------------------ 绘制单行 ------------------------------ */

function drawRow(svgEl, options) {
  const {
    seqName,
    title,
    seq,
    rowY,
    cut,
    range,
    invalidZones,
    candidate,
    pointers,
  } = options;
  const count = seq.length;
  const layout = layoutRow(count);
  const rowGroup = el("g", {
    class: "viz-partition-row",
    "data-id": `partition-${seqName}`,
  });

  rowGroup.appendChild(
    addText(rowGroup, title, 22, rowY + 22, "viz-partition-lane-title", {
      "text-anchor": "start",
    })
  );

  const cutPosition = cutX(layout, cut);
  const endX = count > 0 ? layout.startX + (count - 1) * layout.step + layout.cellW : layout.startX;

  // 左右半区背景
  const leftW = Math.max(0, cutPosition - (layout.startX - 4));
  const rightW = Math.max(0, endX + 4 - cutPosition);
  if (leftW > 0) {
    rowGroup.appendChild(
      el("rect", {
        x: layout.startX - 4,
        y: rowY - 5,
        width: leftW,
        height: ROW_H + 10,
        rx: 7,
        class: "viz-partition-half is-left",
        "data-id": `partition-${seqName}-left-half`,
      })
    );
  }
  if (rightW > 0) {
    rowGroup.appendChild(
      el("rect", {
        x: cutPosition,
        y: rowY - 5,
        width: rightW,
        height: ROW_H + 10,
        rx: 7,
        class: "viz-partition-half is-right",
        "data-id": `partition-${seqName}-right-half`,
      })
    );
  }

  // 二分范围框
  if (range && range.seq === seqName && count > 0) {
    const lo = clamp(range.lo, 0, count - 1);
    const hi = clamp(range.hi, 0, count - 1);
    const rangeX = layout.startX + lo * layout.step - layout.gap / 2;
    const rangeEnd = layout.startX + hi * layout.step + layout.cellW + layout.gap / 2;
    rowGroup.appendChild(
      el("rect", {
        x: rangeX,
        y: rowY - 9,
        width: Math.max(2, rangeEnd - rangeX),
        height: ROW_H + 18,
        rx: 7,
        class: "viz-partition-range",
        "data-id": `partition-${seqName}-range`,
      })
    );
    rowGroup.appendChild(
      addText(
        rowGroup,
        fitText(range.label || `范围 [${lo}, ${hi}]`, 110, 9),
        Math.min(TRACK_RIGHT, rangeEnd + 4),
        rowY - 12,
        "viz-partition-range-label",
        { "text-anchor": "end" }
      )
    );
  }

  // 单元格
  seq.forEach((item, index) => {
    const x = layout.startX + index * layout.step;
    const inLeft = index < cut;
    const invalid = invalidZones.some(
      (zone) => zone.seq === seqName && index >= zone.start && index <= zone.end
    );
    let state = STATES.indexOf(item.state) >= 0 ? item.state : inLeft ? "active" : "idle";
    if (invalid) state = "error";
    const isCandidate =
      candidate !== null &&
      ((candidate.index !== null &&
        candidate.seq === seqName &&
        candidate.index === index) ||
        (candidate.index === null &&
          String(candidate.value) === String(item.value)) ||
        (candidate.index !== null &&
          candidate.seq === seqName &&
          candidate.index === index));
    const group = el("g", {
      class: `viz-cell viz-partition-cell ${stateClass(state)} is-${
        inLeft ? "left" : "right"
      }${isCandidate ? " is-candidate" : ""}${invalid ? " is-invalid" : ""}`,
      "data-id": `${seqName}-cell-${index}`,
      "data-hotspot": "partition-cell",
      "data-in-half": inLeft ? "left" : "right",
    });
    group.appendChild(
      el("title", {
        text: `${seqName}[${index}] = ${display(item.value)}${
          inLeft ? " · 左半区" : " · 右半区"
        }${invalid ? " · 已淘汰" : ""}${isCandidate ? " · 候选值" : ""}`,
      })
    );
    group.appendChild(
      el("rect", {
        x,
        y: rowY,
        width: layout.cellW,
        height: ROW_H,
        rx: Math.min(7, layout.cellW * 0.2),
        class: "viz-partition-cell-box",
      })
    );
    const fontSize = clamp(layout.cellW * 0.38, 7, 14);
    group.appendChild(
      addText(
        group,
        fitText(display(item.value), layout.cellW - 5, fontSize),
        x + layout.cellW / 2,
        rowY + ROW_H / 2 + fontSize * 0.35,
        "viz-value",
        { "text-anchor": "middle", style: `font-size:${fontSize}px` }
      )
    );
    rowGroup.appendChild(group);

    rowGroup.appendChild(
      addText(
        rowGroup,
        String(index),
        x + layout.cellW / 2,
        rowY + ROW_H + 8,
        "viz-index",
        { "text-anchor": "middle" }
      )
    );

    if (invalid) {
      const overlay = el("g", {
        class: "viz-partition-invalid",
        "data-id": `invalid-${seqName}-${index}`,
      });
      overlay.appendChild(
        el("line", {
          x1: x + 5,
          y1: rowY + 5,
          x2: x + layout.cellW - 5,
          y2: rowY + ROW_H - 5,
          class: "viz-partition-invalid-mark",
        })
      );
      overlay.appendChild(
        el("line", {
          x1: x + layout.cellW - 5,
          y1: rowY + 5,
          x2: x + 5,
          y2: rowY + ROW_H - 5,
          class: "viz-partition-invalid-mark",
        })
      );
      rowGroup.appendChild(overlay);
    }

    if (isCandidate) {
      rowGroup.appendChild(
        el("rect", {
          x: x - 2,
          y: rowY - 2,
          width: layout.cellW + 4,
          height: ROW_H + 4,
          rx: 8,
          class: "viz-partition-candidate-ring",
        })
      );
    }
  });

  // 分割线
  if (count > 0) {
    const cutGroup = el("g", {
      class: "viz-partition-cut",
      "data-id": `${seqName}-cut`,
      "data-draggable": `cut-${seqName}`,
      "data-edge": `cut-${seqName}`,
    });
    cutGroup.appendChild(
      el("title", { text: `${seqName} 分割线 cut = ${cut}（可拖动）` })
    );
    cutGroup.appendChild(
      el("line", {
        x1: cutPosition,
        y1: rowY - 14,
        x2: cutPosition,
        y2: rowY + ROW_H + 14,
        class: "viz-partition-cut-line",
      })
    );
    cutGroup.appendChild(
      el("polygon", {
        points: `${cutPosition - 5},${rowY - 14} ${cutPosition + 5},${rowY - 14} ${cutPosition},${
          rowY - 7
        }`,
        class: "viz-partition-cut-head",
      })
    );
    rowGroup.appendChild(cutGroup);
  }

  // 指针：贪心逐行避让（按 x 排序，textWidth 实测半宽，分配到第一个不冲突的行；都冲突则省略文字，title 保留）
  const rowPointers = pointers
    .filter((pointer) => pointer.seq === seqName)
    .map((pointer, pointerIndex) => {
      const index = pointer.isCut ? clamp(pointer.pos, 0, count) : clamp(pointer.pos, 0, Math.max(0, count - 1));
      const x = pointer.isCut ? cutX(layout, index) : cellCenter(layout, index);
      return { pointer, index, x, order: pointerIndex };
    })
    .sort((a, b) => a.x - b.x || a.order - b.order);
  const placedPtrLabels = [];
  rowPointers.forEach((entry) => {
    const name = fitText(entry.pointer.name, 56, 10);
    const halfW = textWidth(name, 10) / 2;
    let labelY = null;
    let labelTop = null;
    let labelBottom = null;
    for (let k = 0; k < 5; k += 1) {
      const candidateY = rowY - 20 - k * 12;
      if (candidateY < 20) break;
      const top = candidateY - 9;
      const bottom = candidateY + 3;
      let conflict = false;
      placedPtrLabels.forEach((placed) => {
        if (
          entry.x + halfW > placed.x - placed.halfW &&
          entry.x - halfW < placed.x + placed.halfW &&
          top < placed.bottom &&
          bottom > placed.top
        ) {
          conflict = true;
        }
      });
      if (!conflict) {
        labelY = candidateY;
        labelTop = top;
        labelBottom = bottom;
        break;
      }
    }
    const lineY = labelY === null ? rowY - 20 : labelY;
    rowGroup.appendChild(
      el("line", {
        x1: entry.x,
        y1: lineY + 4,
        x2: entry.x,
        y2: rowY - 4,
        class: `viz-ptr viz-ptr-${entry.pointer.color}`,
      })
    );
    rowGroup.appendChild(
      el("polygon", {
        points: `${entry.x - 3.5},${rowY - 4} ${entry.x + 3.5},${rowY - 4} ${entry.x},${rowY + 2}`,
        class: `viz-ptr-arrow-${entry.pointer.color}`,
      })
    );
    if (labelY !== null) {
      rowGroup.appendChild(
        addText(
          rowGroup,
          name,
          clamp(entry.x, 28, VIEW_W - 28),
          labelY,
          `viz-ptr-label viz-ptr-${entry.pointer.color}`,
          { "text-anchor": "middle" }
        )
      );
      placedPtrLabels.push({ x: entry.x, halfW, top: labelTop, bottom: labelBottom });
    }
  });

  // 左半区 max / 右半区 min
  const leftValues = [];
  const rightValues = [];
  seq.forEach((item, index) => {
    const num = Number(item.value);
    if (!Number.isFinite(num)) return;
    if (index < cut) leftValues.push(num);
    else rightValues.push(num);
  });
  const leftMax = leftValues.length ? Math.max.apply(null, leftValues) : null;
  const rightMin = rightValues.length ? Math.min.apply(null, rightValues) : null;
  rowGroup.appendChild(
    addText(
      rowGroup,
      `cut = ${cut}   ·   左半区 max = ${leftMax === null ? "∅" : leftMax}   ·   右半区 min = ${
        rightMin === null ? "∅" : rightMin
      }`,
      layout.startX,
      rowY + ROW_H + 24,
      "viz-partition-summary",
      { "text-anchor": "start" }
    )
  );

  svgEl.appendChild(rowGroup);
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {object} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const leftSeq = normalizeSeq(data.leftSeq);
  const rightSeq = normalizeSeq(data.rightSeq);

  if (leftSeq.length === 0 && rightSeq.length === 0) {
    drawEmptyState(
      svgEl,
      "暂无序列数据",
      "请提供 leftSeq / rightSeq 数组，并用 cutLeft / cutRight 标记分割位置。"
    );
    return;
  }

  const cutLeftDefault = Math.ceil(leftSeq.length / 2);
  const cutRightDefault = Math.ceil(rightSeq.length / 2);
  const cutLeft = normalizeCut(data.cutLeft, leftSeq.length) ?? cutLeftDefault;
  const cutRight = normalizeCut(data.cutRight, rightSeq.length) ?? cutRightDefault;
  const range = normalizeRange(data.range, leftSeq.length, rightSeq.length);
  const candidate = normalizeCandidate(data.candidate);
  const invalidZones = normalizeInvalidZones(
    data.invalidZones,
    leftSeq.length,
    rightSeq.length
  );
  const pointers = normalizePointers(data.pointers);

  // 标题
  svgEl.appendChild(
    addText(
      svgEl,
      fitText(
        data.title === undefined || data.title === null
          ? "双序列分割 / 二分搜索"
          : String(data.title),
        280,
        12
      ),
      22,
      22,
      "viz-panel-title",
      { "text-anchor": "start" }
    )
  );

  // 候选值徽章
  if (candidate) {
    const candidateLabel = "候选 " + display(candidate.value);
    const chipW = Math.max(78, textWidth(candidateLabel, 10) + 24);
    const chipX = 740 - chipW;
    const chip = el("g", {
      class: `viz-partition-candidate ${stateClass(candidate.state)}`,
      "data-id": "partition-candidate",
      "data-hotspot": "partition-candidate",
    });
    chip.appendChild(
      el("rect", {
        x: chipX,
        y: 10,
        width: chipW,
        height: 24,
        rx: 12,
        class: "viz-partition-candidate-box",
      })
    );
    chip.appendChild(
      addText(
        chip,
        fitText(candidateLabel, chipW - 16, 10),
        chipX + chipW / 2,
        26,
        "viz-partition-candidate-label",
        { "text-anchor": "middle" }
      )
    );
    svgEl.appendChild(chip);
  }

  if (leftSeq.length > 0) {
    drawRow(svgEl, {
      seqName: "left",
      title: "A",
      seq: leftSeq,
      rowY: LEFT_ROW_Y,
      cut: cutLeft,
      range,
      invalidZones,
      candidate,
      pointers,
    });
  }

  if (rightSeq.length > 0) {
    drawRow(svgEl, {
      seqName: "right",
      title: "B",
      seq: rightSeq,
      rowY: RIGHT_ROW_Y,
      cut: cutRight,
      range,
      invalidZones,
      candidate,
      pointers,
    });
  }

  // 公式条
  const formulaGroup = el("g", {
    class: "viz-partition-formula",
    "data-id": "partition-formula",
  });
  formulaGroup.appendChild(
    el("rect", {
      x: 24,
      y: 292,
      width: 712,
      height: 58,
      rx: 9,
      class: "viz-partition-formula-box",
    })
  );
  formulaGroup.appendChild(
    el("rect", {
      x: 24,
      y: 292,
      width: 4,
      height: 58,
      rx: 2,
      class: "viz-partition-formula-accent",
    })
  );
  const defaultFormula = `cutLeft = ${cutLeft} · cutRight = ${cutRight} · 左半区全部 ≤ 右半区`;
  const formulaText =
    data.formulaText === null || data.formulaText === undefined
      ? defaultFormula
      : String(data.formulaText);
  const lines = formulaText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 2);
  if (lines.length === 0) lines.push(defaultFormula);
  lines.forEach((line, index) => {
    formulaGroup.appendChild(
      addText(
        formulaGroup,
        fitText(line, 686, 11.5),
        40,
        302 + index * 18,
        "viz-formula",
        { "text-anchor": "start" }
      )
    );
  });
  svgEl.appendChild(formulaGroup);
}

export default render;
