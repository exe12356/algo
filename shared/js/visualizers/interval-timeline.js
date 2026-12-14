/* ==========================================================================
   interval-timeline.js — HOT100 6.5 区间时间轴可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "interval-timeline",
     lanes: [{ title, intervals: [{ start, end, label, state }] }],
     sweepLine?: number,
     coverage?: number | { start, end, count } | [{ start, end, count, state }],
     pointers?: [{ pos | position | value, label, name, color }],
     axisLabel?: string
   }

   绘制要点：
   1. 多条水平区间条 + 刻度轴；区间按 start/end 自适应缩放。
   2. sweepLine 竖直扫描线（data-draggable="sweep"）。
   3. 覆盖阴影画在轴上方；coverage 缺失时由区间并集和覆盖次数自动推导。
   4. 重叠 / 包含 / 相离使用不同状态色；未给 state 时自动推导。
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

const TRACK_LEFT = 88;
const TRACK_RIGHT = 728;
const COVER_TOP = 42;
const COVER_BOTTOM = 64;
const AXIS_Y = 78;
const LANES_TOP = 106;
const LANES_BOTTOM = 308;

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

function niceStep(rough) {
  const safe = Math.max(1e-9, rough);
  const magnitude = Math.pow(10, Math.floor(Math.log10(safe)));
  const norm = safe / magnitude;
  let mult = 10;
  if (norm <= 1) mult = 1;
  else if (norm <= 2) mult = 2;
  else if (norm <= 5) mult = 5;
  return mult * magnitude;
}

function compactTick(value) {
  if (!Number.isFinite(value)) return "–";
  if (value === 0) return "0";
  if (Math.abs(value) >= 1e9) return value.toExponential(0).replace("e+", "e");
  if (Math.abs(value) >= 1e6) return (value / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (Math.abs(value) >= 1000) return (value / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(Math.round(value * 100) / 100);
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

function normalizeInterval(raw, laneIndex, index) {
  if (!raw || typeof raw !== "object") return null;
  const rawStart = Number(raw.start !== undefined ? raw.start : raw.from);
  const rawEnd = Number(raw.end !== undefined ? raw.end : raw.to);
  if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd)) return null;
  let start = Math.trunc(rawStart);
  let end = Math.trunc(rawEnd);
  if (start > end) {
    const swap = start;
    start = end;
    end = swap;
  }
  return {
    start,
    end,
    label:
      raw.label === undefined || raw.label === null ? "" : display(raw.label),
    state: raw.state,
    laneIndex,
    index,
    id:
      raw.id === undefined || raw.id === null
        ? `interval-${laneIndex}-${index}`
        : safeId(raw.id, `interval-${laneIndex}-${index}`),
  };
}

function normalizeLanes(raw) {
  if (!Array.isArray(raw)) return [];
  const lanes = [];
  raw.slice(0, 6).forEach((lane, laneIndex) => {
    if (!lane || typeof lane !== "object") return;
    const rawIntervals = Array.isArray(lane.intervals)
      ? lane.intervals
      : Array.isArray(lane.items)
        ? lane.items
        : [];
    const intervals = [];
    rawIntervals.slice(0, 20).forEach((rawInterval, index) => {
      const interval = normalizeInterval(rawInterval, laneIndex, index);
      if (interval) intervals.push(interval);
    });
    lanes.push({
      title:
        lane.title === undefined || lane.title === null
          ? "区间组 " + (laneIndex + 1)
          : display(lane.title),
      intervals,
    });
  });
  return lanes;
}

function normalizePointers(raw) {
  if (!Array.isArray(raw)) return [];
  const pointers = [];
  raw.slice(0, 8).forEach((pointer, index) => {
    if (!pointer || typeof pointer !== "object") return;
    const rawPos =
      pointer.pos !== undefined
        ? pointer.pos
        : pointer.position !== undefined
          ? pointer.position
          : pointer.value;
    const pos = Number(rawPos);
    if (!Number.isFinite(pos)) return;
    const color =
      pointer.color === "a" || pointer.color === "b" || pointer.color === "c"
        ? pointer.color
        : PTR_COLORS[index % PTR_COLORS.length];
    pointers.push({
      pos,
      color,
      label:
        pointer.label !== undefined && pointer.label !== null
          ? String(pointer.label)
          : pointer.name !== undefined && pointer.name !== null
            ? String(pointer.name)
            : String(pos),
      index,
    });
  });
  return pointers;
}

function normalizeCoverage(raw) {
  if (raw === null || raw === undefined) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  const result = [];
  list.slice(0, 40).forEach((entry, index) => {
    if (entry === null || entry === undefined) return;
    if (typeof entry === "number") {
      if (Number.isFinite(entry)) {
        result.push({ start: null, end: null, count: Math.max(0, entry), state: undefined });
      }
      return;
    }
    if (typeof entry !== "object") return;
    const start = Number(entry.start !== undefined ? entry.start : entry.from);
    const end = Number(entry.end !== undefined ? entry.end : entry.to);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return;
    result.push({
      start: Math.min(start, end),
      end: Math.max(start, end),
      count: Math.max(1, toNumber(entry.count !== undefined ? entry.count : entry.depth, 1)),
      state: entry.state,
      index,
    });
  });
  return result;
}

/* ------------------------------ 区间关系 ------------------------------ */

function relationOf(interval, allIntervals) {
  let contained = false;
  let overlap = false;
  for (const other of allIntervals) {
    if (other === interval) continue;
    const overlaps = interval.start <= other.end && other.start <= interval.end;
    if (!overlaps) continue;
    overlap = true;
    if (interval.start >= other.start && interval.end <= other.end) {
      // 被别的区间完整包含（或完全重合）都视作包含关系
      if (interval.start > other.start || interval.end < other.end) contained = true;
    }
  }
  if (contained) return "contained";
  if (overlap) return "overlap";
  return "separate";
}

function resolveIntervalState(interval, relation) {
  if (STATES.indexOf(interval.state) >= 0) return interval.state;
  if (relation === "overlap") return "active";
  if (relation === "contained") return "swap";
  return "idle";
}

function coverageSegments(intervals) {
  if (intervals.length === 0) return [];
  const points = [];
  intervals.forEach((interval) => {
    points.push(interval.start, interval.end);
  });
  const sorted = Array.from(new Set(points)).sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;
    const mid = (start + end) / 2;
    let count = 0;
    intervals.forEach((interval) => {
      if (interval.start <= mid && mid <= interval.end) count += 1;
    });
    if (count > 0) segments.push({ start, end, count });
  }
  return segments;
}

/* ------------------------------ 绘制 ------------------------------ */

function drawCoverage(svgEl, segments, explicit, xScale, maxCount) {
  const source = explicit.length ? explicit : segments;
  if (source.length === 0) return;

  svgEl.appendChild(
    addText(svgEl, "覆盖", 16, COVER_BOTTOM - 2, "viz-panel-title", {
      "text-anchor": "start",
    })
  );

  source.forEach((segment, index) => {
    let start = segment.start;
    let end = segment.end;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return;
    if (start > end) {
      const swap = start;
      start = end;
      end = swap;
    }
    const x1 = xScale(start);
    const x2 = xScale(end);
    if (!Number.isFinite(x1) || !Number.isFinite(x2) || x2 - x1 < 0.8) return;
    const count = Math.max(1, toNumber(segment.count, 1));
    const ratio = clamp(count / Math.max(1, maxCount), 0.18, 1);
    const height = (COVER_BOTTOM - COVER_TOP) * ratio;
    const state = STATES.indexOf(segment.state) >= 0 ? segment.state : count > 1 ? "active" : "done";
    const group = el("g", {
      class: `viz-interval-coverage ${stateClass(state)}`,
      "data-id": `coverage-${index}`,
    });
    group.appendChild(
      el("rect", {
        x: Math.min(x1, x2),
        y: COVER_BOTTOM - height,
        width: Math.max(1, Math.abs(x2 - x1)),
        height,
        rx: 2,
        class: "viz-interval-coverage-box",
      })
    );
    if (count > 1 && Math.abs(x2 - x1) > 22) {
      group.appendChild(
        addText(group, "×" + count, (x1 + x2) / 2, COVER_BOTTOM - 4, "viz-interval-coverage-count", {
          "text-anchor": "middle",
        })
      );
    }
    svgEl.appendChild(group);
  });
}

function drawAxis(svgEl, axisMin, axisMax, step, xScale) {
  svgEl.appendChild(
    el("line", {
      x1: TRACK_LEFT,
      y1: AXIS_Y,
      x2: TRACK_RIGHT,
      y2: AXIS_Y,
      class: "viz-axis",
    })
  );

  const first = Math.ceil(axisMin / step) * step;
  for (let tick = first; tick <= axisMax + step * 0.001; tick += step) {
    const x = xScale(tick);
    if (!Number.isFinite(x)) continue;
    svgEl.appendChild(
      el("line", { x1: x, y1: AXIS_Y - 4, x2: x, y2: AXIS_Y + 4, class: "viz-axis" })
    );
    svgEl.appendChild(
      addText(svgEl, compactTick(tick), x, AXIS_Y + 16, "viz-axis-label", {
        "text-anchor": "middle",
      })
    );
  }
}

function drawSweep(svgEl, value, xScale) {
  if (!Number.isFinite(value)) return;
  const x = xScale(value);
  if (!Number.isFinite(x)) return;
  const group = el("g", {
    class: "viz-interval-sweep",
    "data-id": "interval-sweep",
    "data-draggable": "sweep",
  });
  group.appendChild(
    el("title", { text: `扫描线 t = ${compactTick(value)}（可拖动）` })
  );
  group.appendChild(
    el("line", {
      x1: x,
      y1: COVER_TOP - 6,
      x2: x,
      y2: LANES_BOTTOM + 2,
      class: "viz-interval-sweep-line",
    })
  );
  group.appendChild(
    el("polygon", {
      points: `${x - 5},${COVER_TOP - 6} ${x + 5},${COVER_TOP - 6} ${x},${COVER_TOP + 1}`,
      class: "viz-interval-sweep-head",
    })
  );
  // 标签整体下移到底部独立带（y=340~357），不再和指针标签的 316/330/344 三行抢位置
  group.appendChild(
    el("rect", {
      x: clamp(x - 38, 4, VIEW_W - 80),
      y: 340,
      width: 76,
      height: 17,
      rx: 8,
      class: "viz-interval-sweep-tag",
    })
  );
  group.appendChild(
    addText(
      group,
      fitText("t = " + compactTick(value), 66, 9.5),
      clamp(x, 42, VIEW_W - 42),
      352,
      "viz-interval-sweep-label",
      { "text-anchor": "middle" }
    )
  );
  svgEl.appendChild(group);
}

function drawPointers(svgEl, pointers, xScale) {
  if (pointers.length === 0) return;
  // 指针标签三行避让带：行高 14，均位于 lanes 下方、sweep 标签带（340）上方
  const rows = [316, 330, 344];
  const rowBoxes = rows.map(() => []);
  const entries = [];
  pointers.forEach((pointer) => {
    const x = xScale(pointer.pos);
    if (!Number.isFinite(x)) return;
    const text = fitText(pointer.label, 64, 10);
    // .viz-ptr-label 的实际字号是 11px，按实际渲染宽度估算半宽
    const half = Math.max(4, textWidth(text, 11) / 2);
    entries.push({
      pointer,
      text,
      half,
      // 箭头仍贴住指针的真实位置（做安全内缩），文字中心单独按半宽限制在 viewBox 内
      x: clamp(x, 32, VIEW_W - 32),
      labelX: clamp(x, half + 4, VIEW_W - half - 4),
      rowY: null,
    });
  });

  // 按 x 贪心逐行放置：每行第一个与已放置标签水平间距足够（≥ 两半宽之和）的位置落笔
  entries.sort((a, b) => a.labelX - b.labelX || a.pointer.index - b.pointer.index);
  entries.forEach((entry) => {
    for (let row = 0; row < rows.length; row += 1) {
      const boxes = rowBoxes[row];
      const conflict = boxes.some(
        (box) => Math.abs(entry.labelX - box.center) < entry.half + box.half
      );
      if (conflict) continue;
      boxes.push({ center: entry.labelX, half: entry.half });
      entry.rowY = rows[row];
      break;
    }
  });

  // 先画线与箭头，再统一画标签，避免连线压在已经落笔的文字上
  entries.forEach((entry) => {
    const { pointer } = entry;
    // 三行都放不下时，线/箭头仍落在第一行高度，只省略文字
    const y = entry.rowY === null ? rows[0] : entry.rowY;
    svgEl.appendChild(
      el("line", {
        x1: entry.x,
        y1: y - 12,
        x2: entry.x,
        y2: LANES_BOTTOM + 2,
        class: `viz-ptr viz-ptr-${pointer.color}`,
        style: "opacity: 0.75;",
      })
    );
    const arrow = el("polygon", {
      points: `${entry.x - 3.5},${LANES_BOTTOM + 2} ${entry.x + 3.5},${LANES_BOTTOM + 2} ${entry.x},${LANES_BOTTOM - 4}`,
      class: `viz-ptr-arrow-${pointer.color}`,
    });
    svgEl.appendChild(arrow);
    if (entry.rowY === null) {
      // 没有文字时把信息挂到箭头的 tooltip 上，避免信息丢失
      arrow.appendChild(
        el("title", { text: `${pointer.label} @ ${compactTick(pointer.pos)}` })
      );
    }
  });

  entries.forEach((entry) => {
    if (entry.rowY === null) return;
    svgEl.appendChild(
      addText(
        svgEl,
        entry.text,
        entry.labelX,
        entry.rowY,
        `viz-ptr-label viz-ptr-${entry.pointer.color}`,
        { "text-anchor": "middle" }
      )
    );
  });
}

function drawLanes(svgEl, lanes, xScale, maxCount) {
  const count = Math.max(1, lanes.length);
  const laneGap = 8;
  const laneH = Math.max(
    26,
    Math.min(52, (LANES_BOTTOM - LANES_TOP - laneGap * (count - 1)) / count)
  );
  const startY = LANES_TOP;
  const allIntervals = [];
  lanes.forEach((lane) => lane.intervals.forEach((interval) => allIntervals.push(interval)));

  lanes.forEach((lane, laneIndex) => {
    const laneY = startY + laneIndex * (laneH + laneGap);
    const barH = Math.max(14, Math.min(24, laneH - 16));
    const centerY = laneY + laneH / 2;
    // 同一 lane 内已绘制条形标签的包围盒，完全/部分重叠时只保留先画的那个
    const placedLabels = [];

    const laneGroup = el("g", {
      class: "viz-interval-lane",
      "data-id": `lane-${laneIndex}`,
    });
    laneGroup.appendChild(
      addText(
        laneGroup,
        fitText(lane.title, 64, 10.5),
        20,
        centerY + 4,
        "viz-interval-lane-title",
        { "text-anchor": "start" }
      )
    );
    laneGroup.appendChild(
      el("line", {
        x1: TRACK_LEFT,
        y1: centerY + barH / 2 + 5,
        x2: TRACK_RIGHT,
        y2: centerY + barH / 2 + 5,
        class: "viz-interval-track",
      })
    );

    lane.intervals.forEach((interval, index) => {
      const x1 = xScale(interval.start);
      const x2 = xScale(interval.end);
      if (!Number.isFinite(x1) || !Number.isFinite(x2)) return;
      const left = Math.min(x1, x2);
      const width = Math.max(2, Math.abs(x2 - x1));
      const relation = relationOf(interval, allIntervals);
      const state = resolveIntervalState(interval, relation);
      const group = el("g", {
        class: `viz-interval-bar ${stateClass(state)}`,
        "data-id": interval.id,
        "data-hotspot": "interval",
        "data-edge": `${laneIndex}:${interval.start}-${interval.end}`,
        "data-overlap": relation,
      });
      const label = interval.label || `[${interval.start}, ${interval.end}]`;
      group.appendChild(
        el("title", {
          text: `${label} · [${interval.start}, ${interval.end}] · ${relation}`,
        })
      );
      group.appendChild(
        el("rect", {
          x: left,
          y: centerY - barH / 2,
          width,
          height: barH,
          rx: Math.min(7, barH / 2, width / 2),
          class: "viz-interval-bar-box",
        })
      );
      if (width >= 22) {
        const text = fitText(label, width - 8, 9.5);
        if (text && text !== "…") {
          // 用文本实际宽度估包围盒（高约 10），同 lane 内重叠就跳过文字；rect 照画，信息在 <title>
          const box = {
            cx: left + width / 2,
            cy: centerY + 3.5,
            halfW: textWidth(text, 9.5) / 2,
            halfH: 5,
          };
          const overlapped = placedLabels.some(
            (placed) =>
              Math.abs(placed.cx - box.cx) < placed.halfW + box.halfW &&
              Math.abs(placed.cy - box.cy) < placed.halfH + box.halfH
          );
          if (!overlapped) {
            placedLabels.push(box);
            group.appendChild(
              addText(group, text, left + width / 2, centerY + 3.5, "viz-interval-bar-label", {
                "text-anchor": "middle",
              })
            );
          }
        }
      }
      laneGroup.appendChild(group);
    });

    if (lane.intervals.length === 0) {
      laneGroup.appendChild(
        addText(laneGroup, "（该组暂无区间）", TRACK_LEFT + 4, centerY + 4, "viz-panel-empty", {
          "text-anchor": "start",
        })
      );
    }

    svgEl.appendChild(laneGroup);
  });
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {object} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const lanes = normalizeLanes(data.lanes);
  const intervals = [];
  lanes.forEach((lane) => lane.intervals.forEach((interval) => intervals.push(interval)));

  if (lanes.length === 0 || intervals.length === 0) {
    drawEmptyState(
      svgEl,
      "暂无区间数据",
      "请提供 lanes: [{ title, intervals: [{ start, end, label }] }]，且至少有一个合法区间。"
    );
    return;
  }

  const sweepValue = Number(data.sweepLine);
  const pointers = normalizePointers(data.pointers);
  const explicitCoverage = normalizeCoverage(data.coverage);

  let min = Infinity;
  let max = -Infinity;
  const extend = (value) => {
    if (!Number.isFinite(value)) return;
    min = Math.min(min, value);
    max = Math.max(max, value);
  };
  intervals.forEach((interval) => {
    extend(interval.start);
    extend(interval.end);
  });
  if (Number.isFinite(sweepValue)) extend(sweepValue);
  pointers.forEach((pointer) => extend(pointer.pos));
  explicitCoverage.forEach((segment) => {
    extend(segment.start);
    extend(segment.end);
  });
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    min = 0;
    max = 10;
  }
  if (min === max) {
    min -= 1;
    max += 1;
  }

  const step = niceStep((max - min) / 6);
  const axisMin = Math.floor(min / step) * step;
  const axisMax = Math.ceil(max / step) * step;
  const span = Math.max(step, axisMax - axisMin);
  const xScale = (value) =>
    TRACK_LEFT + ((Number(value) - axisMin) / span) * (TRACK_RIGHT - TRACK_LEFT);

  // 标题与 axisLabel
  const axisLabel =
    data.axisLabel === null || data.axisLabel === undefined
      ? "时间轴 / 数值轴"
      : String(data.axisLabel);
  svgEl.appendChild(
    addText(svgEl, fitText(axisLabel, 280, 11), 20, 21, "viz-panel-title", {
      "text-anchor": "start",
    })
  );
  if (Number.isFinite(sweepValue)) {
    svgEl.appendChild(
      addText(svgEl, "扫描值 t = " + compactTick(sweepValue), 740, 21, "viz-panel-empty", {
        "text-anchor": "end",
      })
    );
  }

  const derived = coverageSegments(intervals);
  const maxCount = Math.max(
    1,
    derived.reduce((acc, segment) => Math.max(acc, segment.count), 1),
    explicitCoverage.reduce((acc, segment) => Math.max(acc, toNumber(segment.count, 1)), 1)
  );

  drawCoverage(svgEl, derived, explicitCoverage, xScale, maxCount);
  drawAxis(svgEl, axisMin, axisMax, step, xScale);
  drawLanes(svgEl, lanes, xScale, maxCount);
  drawSweep(svgEl, sweepValue, xScale);
  drawPointers(svgEl, pointers, xScale);
}

export default render;
