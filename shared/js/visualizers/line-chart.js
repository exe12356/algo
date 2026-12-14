/* ==========================================================================
   line-chart.js — HOT100 6.5 折线 / 柱状混合图表可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "line-chart",
     points?: [{ x, label, value, state, role }],
     series?: [{ name, values, colorToken, kind }],
     segments?: [{ start, end, label, state }],
     shadedAreas?: [{ start, end, label, state, y1, y2 }],
     annotations?: [{ x, y, text, state }],
     axis?: { xLabel, yLabel, xMin, xMax, yMin, yMax }
   }

   绘制要点：
   1. 折线 + 数据点 + 局部最大/最小高亮；series.kind === "bar" 时绘制柱状。
   2. shadedAreas 绘制买卖区间等阴影；segments 绘制断点 / 区间括号。
   3. annotations 逐点注释；点击点显示值（<title> + 可命中热区）。
   4. 轴范围自动使用 nice ticks，非法 / 缺失值全部跳过。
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

const PLOT_LEFT = 60;
const PLOT_RIGHT = 726;
const PLOT_TOP = 52;
const PLOT_BOTTOM = 296;

const TOKEN_MAP = {
  accent: "--accent",
  "ptr-a": "--algo-ptr-a",
  "ptr-b": "--algo-ptr-b",
  "ptr-c": "--algo-ptr-c",
  idle: "--algo-idle-border",
  active: "--algo-active-border",
  swap: "--algo-swap-border",
  done: "--algo-done-border",
  error: "--algo-error-border",
  window: "--algo-window-stroke",
  muted: "--text-muted",
};

let uidSeq = 0;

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
  const abs = Math.abs(value);
  if (abs >= 1e9) return value.toExponential(0).replace("e+", "e");
  if (abs >= 1e6) return (value / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (abs >= 1000) return (value / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  if (abs >= 1) return String(Math.round(value * 100) / 100);
  return String(Math.round(value * 1000) / 1000);
}

function colorFor(token, index) {
  const fallback = [
    "var(--algo-ptr-a)",
    "var(--algo-ptr-b)",
    "var(--algo-ptr-c)",
    "var(--algo-swap-border)",
  ];
  if (typeof token === "string") {
    const value = token.trim();
    if (/^var\(--[a-z0-9-]+\)$/i.test(value)) return value;
    if (/^--[a-z0-9-]+$/i.test(value)) return `var(${value})`;
    const key = value
      .toLowerCase()
      .replace(/^var\(/, "")
      .replace(/\)$/, "")
      .replace(/^--/, "")
      .replace(/^algo-/, "")
      .replace(/_/g, "-");
    if (TOKEN_MAP[key]) return `var(${TOKEN_MAP[key]})`;
  }
  return fallback[index % fallback.length];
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

function normalizePoint(raw, index) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    return {
      x: index,
      value: raw,
      label: String(index),
      state: undefined,
      role: "",
      index,
    };
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    return {
      x: index,
      value,
      label: String(index),
      state: undefined,
      role: "",
      index,
    };
  }
  const x = toNumber(
    raw.x !== undefined ? raw.x : raw.index !== undefined ? raw.index : index,
    index
  );
  const value = Number(raw.value !== undefined ? raw.value : raw.y);
  if (!Number.isFinite(value)) return null;
  let role = "";
  if (typeof raw.role === "string") role = raw.role.toLowerCase();
  else if (typeof raw.kind === "string") role = raw.kind.toLowerCase();
  return {
    x,
    value,
    label:
      raw.label === undefined || raw.label === null ? String(x) : String(raw.label),
    state: raw.state,
    role,
    index,
  };
}

function normalizePoints(raw) {
  if (!Array.isArray(raw)) return [];
  const points = [];
  raw.slice(0, 200).forEach((entry, index) => {
    const point = normalizePoint(entry, index);
    if (point) points.push(point);
  });
  return points;
}

function normalizeSeries(raw) {
  if (!Array.isArray(raw)) return [];
  const series = [];
  raw.slice(0, 6).forEach((entry, seriesIndex) => {
    if (!entry || typeof entry !== "object") return;
    const rawValues = Array.isArray(entry.values)
      ? entry.values
      : Array.isArray(entry.data)
        ? entry.data
        : [];
    const points = [];
    rawValues.slice(0, 400).forEach((rawValue, index) => {
      if (rawValue && typeof rawValue === "object" && !Array.isArray(rawValue)) {
        const x = toNumber(
          rawValue.x !== undefined ? rawValue.x : rawValue.index !== undefined ? rawValue.index : index,
          index
        );
        const value = Number(rawValue.value !== undefined ? rawValue.value : rawValue.y);
        if (!Number.isFinite(value)) return;
        points.push({
          x,
          value,
          label:
            rawValue.label === undefined || rawValue.label === null
              ? String(x)
              : String(rawValue.label),
          state: rawValue.state,
        });
      } else {
        const value = Number(rawValue);
        if (!Number.isFinite(value)) return;
        points.push({ x: index, value, label: String(index), state: undefined });
      }
    });
    series.push({
      name:
        entry.name === undefined || entry.name === null
          ? "序列 " + (seriesIndex + 1)
          : String(entry.name),
      colorToken: entry.colorToken !== undefined ? entry.colorToken : entry.color,
      kind:
        entry.kind === "bar" || entry.type === "bar" || entry.mode === "bar"
          ? "bar"
          : "line",
      points,
      index: seriesIndex,
    });
  });
  return series;
}

function normalizeRangeList(raw, kind) {
  if (!Array.isArray(raw)) return [];
  const list = [];
  raw.slice(0, 20).forEach((entry, index) => {
    if (!entry) return;
    let start = NaN;
    let end = NaN;
    let label = "";
    let state;
    let y1;
    let y2;
    if (Array.isArray(entry)) {
      start = Number(entry[0]);
      end = Number(entry[1]);
    } else if (typeof entry === "object") {
      start = Number(
        entry.start !== undefined ? entry.start : entry.from !== undefined ? entry.from : entry.x1
      );
      end = Number(
        entry.end !== undefined ? entry.end : entry.to !== undefined ? entry.to : entry.x2
      );
      label = entry.label === undefined || entry.label === null ? "" : String(entry.label);
      state = entry.state;
      y1 = Number(entry.y1 !== undefined ? entry.y1 : entry.top);
      y2 = Number(entry.y2 !== undefined ? entry.y2 : entry.bottom);
    }
    if (!Number.isFinite(start) || !Number.isFinite(end)) return;
    list.push({
      start: Math.min(start, end),
      end: Math.max(start, end),
      label,
      state,
      y1: Number.isFinite(y1) ? y1 : null,
      y2: Number.isFinite(y2) ? y2 : null,
      index,
      kind,
    });
  });
  return list;
}

function normalizeAnnotations(raw) {
  if (!Array.isArray(raw)) return [];
  const annotations = [];
  raw.slice(0, 12).forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const text =
      entry.text !== undefined && entry.text !== null
        ? String(entry.text)
        : entry.label !== undefined && entry.label !== null
          ? String(entry.label)
          : entry.note !== undefined && entry.note !== null
            ? String(entry.note)
            : "";
    if (!text) return;
    const x = Number(entry.x !== undefined ? entry.x : entry.at !== undefined ? entry.at : NaN);
    const y = Number(entry.y !== undefined ? entry.y : entry.value !== undefined ? entry.value : NaN);
    const pointIndex = Math.trunc(
      toNumber(entry.pointIndex !== undefined ? entry.pointIndex : entry.index, -1)
    );
    annotations.push({
      text,
      x: Number.isFinite(x) ? x : null,
      y: Number.isFinite(y) ? y : null,
      pointIndex: pointIndex >= 0 ? pointIndex : null,
      state: entry.state,
      index,
    });
  });
  return annotations;
}

function normalizeAxis(raw) {
  const axis = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    xLabel:
      axis.xLabel === undefined || axis.xLabel === null ? "x" : String(axis.xLabel),
    yLabel:
      axis.yLabel === undefined || axis.yLabel === null ? "值" : String(axis.yLabel),
    xMin: toNumber(axis.xMin !== undefined ? axis.xMin : axis.minX, NaN),
    xMax: toNumber(axis.xMax !== undefined ? axis.xMax : axis.maxX, NaN),
    yMin: toNumber(axis.yMin !== undefined ? axis.yMin : axis.minY, NaN),
    yMax: toNumber(axis.yMax !== undefined ? axis.yMax : axis.maxY, NaN),
  };
}

/* ------------------------------ 绘制 ------------------------------ */

function drawLegend(svgEl, series) {
  if (series.length === 0) return;
  const group = el("g", { class: "viz-chart-legend", "data-id": "chart-legend" });
  let x = PLOT_LEFT;
  let row = 0;
  series.slice(0, 5).forEach((item, index) => {
    const name = fitText(item.name, 88, 10);
    const width = Math.max(46, textWidth(name, 10) + 28);
    if (x + width > PLOT_RIGHT && x > PLOT_LEFT) {
      row += 1;
      x = PLOT_LEFT;
    }
    const y = 20 + row * 15;
    group.appendChild(
      el("line", {
        x1: x,
        y1: y - 3,
        x2: x + 14,
        y2: y - 3,
        class: "viz-chart-legend-swatch",
        style: `stroke: ${colorFor(item.colorToken, index)};`,
      })
    );
    if (item.kind === "bar") {
      group.appendChild(
        el("rect", {
          x: x + 3,
          y: y - 9,
          width: 8,
          height: 9,
          rx: 1,
          class: "viz-chart-legend-swatch",
          style: `fill: ${colorFor(item.colorToken, index)}; stroke: none;`,
        })
      );
    }
    group.appendChild(
      addText(group, name, x + 19, y, "viz-chart-legend-text", { "text-anchor": "start" })
    );
    x += width;
  });
  svgEl.appendChild(group);
}

/* ------------------------------ 文本避让 ------------------------------ */

const TEXT_OVERLAP_SKIP_RATIO = 0.35;
const TEXT_OVERLAP_PRIORITY = [
  "viz-chart-segment-label",
  "viz-chart-area-label",
  "viz-chart-point-label",
  "viz-chart-annotation-text",
];

function textOverlapRatio(a, b) {
  const ix = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const iy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (ix <= 0 || iy <= 0) return 0;
  const inter = ix * iy;
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  return inter / Math.min(areaA, areaB);
}

/**
 * 按优先级（segment > area > 点标签 > annotation）依次检查文本包围盒，
 * 新文本与已放置文本的重叠面积超过较小者 35% 时跳过绘制该文本
 * （其 <title>/tooltip 信息保留，线/点/箭头等几何元素不受影响）。
 * y/x 轴刻度标签不参与此 pass。
 */
function avoidOverlappingTexts(svgEl) {
  const nodes = [];
  svgEl.querySelectorAll(TEXT_OVERLAP_PRIORITY.map((cls) => "." + cls).join(",")).forEach((node) => {
    nodes.push(node);
  });
  const priority = {};
  TEXT_OVERLAP_PRIORITY.forEach((cls, index) => {
    priority[cls] = index;
  });
  nodes.sort((a, b) => {
    const pa = priority[a.getAttribute("class")] || 0;
    const pb = priority[b.getAttribute("class")] || 0;
    return pa - pb;
  });
  const placed = [];
  nodes.forEach((node) => {
    if (!node || node.nodeType !== 1) return;
    let bbox = null;
    try {
      bbox = node.getBBox();
    } catch (e) {
      return;
    }
    if (
      !bbox ||
      !Number.isFinite(bbox.x) ||
      !Number.isFinite(bbox.width) ||
      !Number.isFinite(bbox.height)
    ) {
      return;
    }
    const rect = { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height };
    for (let i = 0; i < placed.length; i += 1) {
      if (textOverlapRatio(rect, placed[i]) > TEXT_OVERLAP_SKIP_RATIO) {
        if (node.parentNode) node.parentNode.removeChild(node);
        return;
      }
    }
    placed.push(rect);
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
  const points = normalizePoints(data.points);
  const series = normalizeSeries(data.series);
  const segments = normalizeRangeList(data.segments, "segment");
  const shadedAreas = normalizeRangeList(data.shadedAreas, "area");
  const annotations = normalizeAnnotations(data.annotations);
  const axis = normalizeAxis(data.axis);

  if (points.length === 0 && series.every((item) => item.points.length === 0)) {
    drawEmptyState(
      svgEl,
      "暂无图表数据",
      "请提供 points: [{ x, value, label }] 或 series: [{ name, values }]。"
    );
    return;
  }

  const allX = [];
  const allY = [];
  points.forEach((point) => {
    allX.push(point.x);
    allY.push(point.value);
  });
  series.forEach((item) =>
    item.points.forEach((point) => {
      allX.push(point.x);
      allY.push(point.value);
    })
  );

  let xMin = Number.isFinite(axis.xMin) ? axis.xMin : Math.min.apply(null, allX);
  let xMax = Number.isFinite(axis.xMax) ? axis.xMax : Math.max.apply(null, allX);
  let yMinRaw = Number.isFinite(axis.yMin) ? axis.yMin : Math.min.apply(null, allY);
  let yMaxRaw = Number.isFinite(axis.yMax) ? axis.yMax : Math.max.apply(null, allY);
  if (!Number.isFinite(xMin) || !Number.isFinite(xMax)) return;
  if (!Number.isFinite(yMinRaw) || !Number.isFinite(yMaxRaw)) return;
  if (xMin === xMax) {
    xMin -= 0.5;
    xMax += 0.5;
  }
  if (xMin > xMax) {
    const swap = xMin;
    xMin = xMax;
    xMax = swap;
  }
  if (yMinRaw === yMaxRaw) {
    const pad = Math.abs(yMinRaw) > 1 ? Math.abs(yMinRaw) * 0.1 : 1;
    yMinRaw -= pad;
    yMaxRaw += pad;
  }
  if (yMinRaw > yMaxRaw) {
    const swap = yMinRaw;
    yMinRaw = yMaxRaw;
    yMaxRaw = swap;
  }
  let yMin = yMinRaw;
  let yMax = yMaxRaw;
  if (!Number.isFinite(axis.yMin) || !Number.isFinite(axis.yMax)) {
    const pad = (yMax - yMin) * 0.08;
    yMin -= pad;
    yMax += pad;
  }

  const plotW = PLOT_RIGHT - PLOT_LEFT;
  const plotH = PLOT_BOTTOM - PLOT_TOP;
  const xSpan = Math.max(1e-9, xMax - xMin);
  const ySpan = Math.max(1e-9, yMax - yMin);
  const xScale = (value) =>
    PLOT_LEFT + clamp((Number(value) - xMin) / xSpan, 0, 1) * plotW;
  const yScale = (value) =>
    PLOT_BOTTOM - clamp((Number(value) - yMin) / ySpan, 0, 1) * plotH;

  uidSeq += 1;
  const uid = uidSeq;
  const defs = el("defs");
  const clip = el("clipPath", { id: `viz-chart-clip-${uid}` });
  clip.appendChild(
    el("rect", {
      x: PLOT_LEFT,
      y: PLOT_TOP,
      width: plotW,
      height: plotH,
    })
  );
  defs.appendChild(clip);
  svgEl.appendChild(defs);

  drawLegend(svgEl, series);

  // 坐标网格
  const grid = el("g", { class: "viz-chart-grid" });
  const yStep = niceStep((yMax - yMin) / 5);
  const firstYTick = Math.ceil(yMin / yStep) * yStep;
  let guard = 0;
  for (let tick = firstYTick; tick <= yMax + yStep * 0.001 && guard < 14; tick += yStep) {
    guard += 1;
    const y = yScale(tick);
    grid.appendChild(
      el("line", { x1: PLOT_LEFT, y1: y, x2: PLOT_RIGHT, y2: y, class: "viz-grid-line" })
    );
    const tickLabel = compactTick(tick);
    grid.appendChild(
      addText(
        grid,
        tickLabel,
        Math.max(PLOT_LEFT - 8, textWidth(tickLabel, 9) + 6),
        y + 3,
        "viz-axis-label",
        {
          "text-anchor": "end",
        }
      )
    );
  }
  const xStep = niceStep((xMax - xMin) / 6);
  const firstXTick = Math.ceil(xMin / xStep) * xStep;
  guard = 0;
  for (let tick = firstXTick; tick <= xMax + xStep * 0.001 && guard < 14; tick += xStep) {
    guard += 1;
    const x = xScale(tick);
    grid.appendChild(
      el("line", { x1: x, y1: PLOT_TOP, x2: x, y2: PLOT_BOTTOM, class: "viz-grid-line" })
    );
    grid.appendChild(
      addText(grid, compactTick(tick), x, PLOT_BOTTOM + 16, "viz-axis-label", {
        "text-anchor": "middle",
      })
    );
  }
  svgEl.appendChild(grid);

  // 阴影区域
  shadedAreas.forEach((area) => {
    const x1 = xScale(area.start);
    const x2 = xScale(area.end);
    if (!Number.isFinite(x1) || !Number.isFinite(x2) || Math.abs(x2 - x1) < 0.5) return;
    const state = STATES.indexOf(area.state) >= 0 ? area.state : "active";
    const top = area.y1 === null ? PLOT_TOP : yScale(area.y1);
    const bottom = area.y2 === null ? PLOT_BOTTOM : yScale(area.y2);
    const group = el("g", {
      class: `viz-chart-area ${stateClass(state)}`,
      "data-id": `chart-area-${area.index}`,
      "data-hotspot": "chart-area",
    });
    group.appendChild(
      el("rect", {
        x: Math.min(x1, x2),
        y: Math.min(top, bottom),
        width: Math.max(0.8, Math.abs(x2 - x1)),
        height: Math.max(0.8, Math.abs(bottom - top)),
        rx: 2,
        class: "viz-chart-area-box",
        "clip-path": `url(#viz-chart-clip-${uid})`,
      })
    );
    if (area.label) {
      const label = fitText(area.label, Math.abs(x2 - x1) - 4, 9.5);
      const labelWidth = textWidth(label, 9.5);
      const areaWidth = Math.abs(x2 - x1);
      const left = Math.min(x1, x2);
      const labelX =
        areaWidth >= labelWidth + 8
          ? clamp(left + labelWidth / 2 + 4, PLOT_LEFT + 2, PLOT_RIGHT - 2)
          : (x1 + x2) / 2;
      group.appendChild(
        addText(
          group,
          label,
          labelX,
          Math.max(PLOT_TOP + 12, Math.min(top, bottom) + 12),
          "viz-chart-area-label",
          { "text-anchor": "middle" }
        )
      );
    }
    svgEl.appendChild(group);
  });

  // 柱状序列
  series.forEach((item) => {
    if (item.kind !== "bar" || item.points.length === 0) return;
    const color = colorFor(item.colorToken, item.index);
    const barW = clamp(plotW / Math.max(6, item.points.length * 1.8), 2, 18);
    const baseline = yScale(clamp(0, yMin, yMax));
    item.points.forEach((point, index) => {
      const x = xScale(point.x);
      const y = yScale(point.value);
      const top = Math.min(y, baseline);
      const height = Math.max(1, Math.abs(baseline - y));
      svgEl.appendChild(
        el("rect", {
          x: x - barW / 2,
          y: top,
          width: barW,
          height,
          rx: Math.min(3, barW / 2),
          class: "viz-chart-bar",
          style: `fill: ${color};`,
          "data-id": `chart-bar-${item.index}-${index}`,
          "data-hotspot": "chart-bar",
        })
      );
    });
  });

  // 折线序列
  series.forEach((item) => {
    if (item.kind === "bar" || item.points.length === 0) return;
    const color = colorFor(item.colorToken, item.index);
    let d = "";
    item.points.forEach((point, index) => {
      const x = xScale(point.x);
      const y = yScale(point.value);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      d += `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)} `;
    });
    if (!d) return;
    const group = el("g", {
      class: "viz-chart-series",
      "data-id": `series-${item.index}`,
    });
    group.appendChild(
      el("path", {
        d: d.trim(),
        class: "viz-curve viz-chart-line",
        style: `stroke: ${color};`,
        "clip-path": `url(#viz-chart-clip-${uid})`,
      })
    );
    if (item.points.length === 1) {
      const point = item.points[0];
      group.appendChild(
        el("circle", {
          cx: xScale(point.x),
          cy: yScale(point.value),
          r: 3.5,
          style: `fill: ${color}; stroke: none;`,
        })
      );
    }
    svgEl.appendChild(group);
  });

  // 数据点（可点击热点）
  const sortedPoints = points.slice().sort((a, b) => a.x - b.x);
  points.forEach((point, index) => {
    let state = point.state;
    if (STATES.indexOf(state) < 0) {
      if (point.role === "max" || point.role === "peak" || point.role === "high") state = "swap";
      else if (point.role === "min" || point.role === "trough" || point.role === "low") state = "done";
      else state = "idle";
    }
    const x = xScale(point.x);
    const y = yScale(point.value);
    const group = el("g", {
      class: `viz-chart-point ${stateClass(state)}`,
      "data-id": `point-${index}`,
      "data-hotspot": "chart-point",
      tabindex: "0",
      role: "button",
    });
    group.appendChild(
      el("title", {
        text: `${point.label} · 值 ${display(point.value)}${
          point.role ? " · " + point.role : ""
        }`,
      })
    );
    group.appendChild(
      el("circle", {
        cx: x,
        cy: y,
        r: point.state || point.role ? 5.5 : 4.5,
        class: "viz-chart-point-dot",
      })
    );
    const showLabel =
      point.state !== undefined ||
      point.role !== "" ||
      sortedPoints.length <= 8 ||
      index === 0 ||
      index === points.length - 1;
    if (showLabel) {
      const label = fitText(`${point.label}: ${display(point.value)}`, 100, 9);
      group.appendChild(
        addText(
          group,
          label,
          clamp(x, PLOT_LEFT + 28, PLOT_RIGHT - 28),
          clamp(y - 9, PLOT_TOP + 9, PLOT_BOTTOM - 4),
          "viz-chart-point-label",
          {
            "text-anchor": "middle",
            style: "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
          }
        )
      );
    }
    svgEl.appendChild(group);
  });

  // 断点 / 区间括号
  segments.forEach((segment) => {
    const x1 = xScale(segment.start);
    const x2 = xScale(segment.end);
    if (!Number.isFinite(x1) || !Number.isFinite(x2) || Math.abs(x2 - x1) < 1) return;
    const state = STATES.indexOf(segment.state) >= 0 ? segment.state : "active";
    const y = PLOT_TOP + 14 + (segment.index % 3) * 16;
    const group = el("g", {
      class: `viz-chart-segment ${stateClass(state)}`,
      "data-id": `chart-segment-${segment.index}`,
      "data-hotspot": "chart-segment",
      "data-edge": `${segment.start}->${segment.end}`,
    });
    group.appendChild(
      el("line", {
        x1,
        y1: y,
        x2,
        y2: y,
        class: "viz-chart-segment-line",
      })
    );
    group.appendChild(
      el("line", { x1, y1: y - 5, x2: x1, y2: y + 5, class: "viz-chart-segment-line" })
    );
    group.appendChild(
      el("line", { x1: x2, y1: y - 5, x2: x2, y2: y + 5, class: "viz-chart-segment-line" })
    );
    group.appendChild(
      el("line", {
        x1,
        y1: y + 5,
        x2: x1,
        y2: PLOT_BOTTOM,
        class: "viz-chart-segment-guide",
      })
    );
    group.appendChild(
      el("line", {
        x1: x2,
        y1: y + 5,
        x2: x2,
        y2: PLOT_BOTTOM,
        class: "viz-chart-segment-guide",
      })
    );
    if (segment.label) {
      group.appendChild(
        addText(
          group,
          fitText(segment.label, Math.max(30, Math.abs(x2 - x1) - 10), 9),
          (x1 + x2) / 2,
          y - 5,
          "viz-chart-segment-label",
          {
            "text-anchor": "middle",
            style: "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
          }
        )
      );
    }
    svgEl.appendChild(group);
  });

  // 注释
  annotations.forEach((annotation) => {
    let anchor = null;
    if (annotation.pointIndex !== null && points[annotation.pointIndex]) {
      anchor = points[annotation.pointIndex];
    } else if (annotation.x !== null) {
      let best = null;
      let bestDistance = Infinity;
      points.forEach((point) => {
        const distance = Math.abs(point.x - annotation.x);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = point;
        }
      });
      anchor = best;
    } else if (points.length > 0) {
      anchor = points[0];
    }
    if (!anchor) return;
    const x = annotation.x !== null ? xScale(annotation.x) : xScale(anchor.x);
    const y = annotation.y !== null ? yScale(annotation.y) : yScale(anchor.value);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const state = STATES.indexOf(annotation.state) >= 0 ? annotation.state : "active";
    // 注释文本按实际宽度选择放置侧：右侧放不下时改为锚点左侧，保证不越出 viewBox
    const fittedAnnotation = fitText(annotation.text, 150, 9.5);
    const annotationTextW = textWidth(fittedAnnotation, 9.5);
    let textX;
    let anchorAttr = "start";
    if (x + 24 + annotationTextW <= VIEW_W - 4) {
      textX = clamp(x + 24 + annotation.index * 4, 20, VIEW_W - 4 - annotationTextW);
    } else {
      anchorAttr = "end";
      textX = clamp(x - 24 - annotation.index * 4, 4 + annotationTextW, VIEW_W - 4);
    }
    const textY = clamp(y - 30 - annotation.index * 4, PLOT_TOP + 8, PLOT_BOTTOM);
    const group = el("g", {
      class: `viz-chart-annotation ${stateClass(state)}`,
      "data-id": `chart-annotation-${annotation.index}`,
      "data-hotspot": "chart-annotation",
    });
    group.appendChild(el("title", { text: annotation.text }));
    group.appendChild(
      el("circle", { cx: x, cy: y, r: 3, class: "viz-chart-annotation-dot" })
    );
    group.appendChild(
      el("line", {
        x1: x,
        y1: y - 4,
        x2: anchorAttr === "end" ? textX + 4 : textX - 4,
        y2: textY + 3,
        class: "viz-chart-annotation-line",
      })
    );
    group.appendChild(
      addText(
        group,
        fittedAnnotation,
        textX,
        textY,
        "viz-chart-annotation-text",
        {
          "text-anchor": anchorAttr,
          style: "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px;",
        }
      )
    );
    svgEl.appendChild(group);
  });

  // 坐标轴
  svgEl.appendChild(
    el("line", {
      x1: PLOT_LEFT,
      y1: PLOT_TOP,
      x2: PLOT_LEFT,
      y2: PLOT_BOTTOM,
      class: "viz-axis",
    })
  );
  svgEl.appendChild(
    el("line", {
      x1: PLOT_LEFT,
      y1: PLOT_BOTTOM,
      x2: PLOT_RIGHT,
      y2: PLOT_BOTTOM,
      class: "viz-axis",
    })
  );
  svgEl.appendChild(
    addText(
      svgEl,
      fitText(axis.yLabel, 120, 10),
      14,
      (PLOT_TOP + PLOT_BOTTOM) / 2,
      "viz-axis-label",
      {
        "text-anchor": "middle",
        transform: `rotate(-90 14 ${(PLOT_TOP + PLOT_BOTTOM) / 2})`,
      }
    )
  );
  svgEl.appendChild(
    addText(svgEl, fitText(axis.xLabel, 220, 10), (PLOT_LEFT + PLOT_RIGHT) / 2, 342, "viz-axis-label", {
      "text-anchor": "middle",
    })
  );

  // 最终文本避让 pass（y/x 轴刻度标签不参与）
  avoidOverlappingTexts(svgEl);
}

export default render;
