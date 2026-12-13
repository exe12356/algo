/* ==========================================================================
   complexity-chart.js — SPEC 6.7 复杂度增长曲线交互图
   纯原生 SVG，无任何外部依赖。
   - n = 1..50（n 更大时自适应扩展横轴到 n，最多 200）
   - 双轴坐标 + 网格 + 6 条经典曲线（未激活曲线淡显）
   - 当前 n 处画 .viz-guide-line 参考线与交叉圆点
   - 右侧图例面板实时列出激活曲线的精确操作次数估算
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_W = 760;
const VIEW_H = 360;

const PLOT_LEFT = 64;
const PLOT_RIGHT = 512;
const PLOT_TOP = 34;
const PLOT_BOTTOM = 296;

const LEGEND_X = 526;
const LEGEND_Y = 22;
const LEGEND_W = 218;
const LEGEND_H = 316;

const CURVES = [
  {
    key: "O(1)",
    label: "O(1)",
    color: "var(--algo-done-border)",
    value: () => 1,
    intuition: "常数时间，规模再大也一步到位",
  },
  {
    key: "O(log n)",
    label: "O(log n)",
    color: "var(--algo-ptr-c)",
    value: (n) => Math.log2(n),
    intuition: "每次砍半，n=50 也只需约 6 步",
  },
  {
    key: "O(n)",
    label: "O(n)",
    color: "var(--algo-ptr-a)",
    value: (n) => n,
    intuition: "线性扫描，规模翻倍步数翻倍",
  },
  {
    key: "O(n log n)",
    label: "O(n log n)",
    color: "var(--algo-ptr-b)",
    value: (n) => n * Math.log2(n),
    intuition: "高效排序标准线，比 n² 低一个量级",
  },
  {
    key: "O(n^2)",
    label: "O(n²)",
    color: "var(--algo-swap-border)",
    value: (n) => n * n,
    intuition: "双重循环，规模翻倍约 4 倍工作量",
  },
  {
    key: "O(2^n)",
    label: "O(2ⁿ)",
    color: "var(--algo-error-border)",
    value: (n) => Math.pow(2, n),
    intuition: "指数爆炸，稍大就不可计算",
  },
];

const ALIASES = new Map([
  ["o(1)", "O(1)"],
  ["o(logn)", "O(log n)"],
  ["o(log(n))", "O(log n)"],
  ["o(n)", "O(n)"],
  ["o(nlogn)", "O(n log n)"],
  ["o(nlog(n))", "O(n log n)"],
  ["o(n*log(n))", "O(n log n)"],
  ["o(n^2)", "O(n^2)"],
  ["o(n2)", "O(n^2)"],
  ["o(n**2)", "O(n^2)"],
  ["o(2^n)", "O(2^n)"],
]);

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

function normalizeCurveKey(raw) {
  if (raw === null || raw === undefined) return null;
  let key = String(raw).toLowerCase().replace(/\s+/g, "");
  key = key.replace(/²/g, "^2").replace(/log₂/g, "log").replace(/ⁿ/g, "^n");
  return ALIASES.get(key) || null;
}

function resolveActive(rawList) {
  const active = new Set();
  if (Array.isArray(rawList)) {
    rawList.forEach((raw) => {
      const key = normalizeCurveKey(raw);
      if (key) active.add(key);
    });
  }
  if (active.size === 0) {
    CURVES.forEach((curve) => active.add(curve.key));
  }
  return active;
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

function formatOps(value) {
  if (!Number.isFinite(value)) return "∞";
  if (value === 0) return "0";
  if (Math.abs(value) >= 1e6) return value.toExponential(2).replace("e+", "e");
  if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString("en-US");
  if (Math.abs(value - Math.round(value)) < 1e-9) return String(Math.round(value));
  return String(Math.round(value * 100) / 100);
}

function compactTick(value) {
  if (value === 0) return "0";
  if (Math.abs(value) >= 1e9) return value.toExponential(0).replace("e+", "e");
  if (Math.abs(value) >= 1e6) return `${Math.round(value / 1e6)}M`;
  if (Math.abs(value) >= 1000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value * 10) / 10);
}

/* ------------------------------ 绘制曲线 ------------------------------ */

function buildCurvePath(curve, domainMax, xScale, yScale, yMax) {
  let d = "";
  let started = false;
  let clipped = false;
  let exitX = null;
  let prevX = 1;
  let prevValue = curve.value(1);

  for (let x = 1; x <= domainMax; x += 1) {
    const value = curve.value(x);
    if (!Number.isFinite(value)) break;

    if (value <= yMax) {
      const px = xScale(x);
      const py = yScale(value);
      d += `${started ? "L" : "M"} ${px.toFixed(2)} ${py.toFixed(2)} `;
      started = true;
    } else {
      if (started && prevValue <= yMax) {
        const span = value - prevValue;
        const t = span === 0 ? 0 : (yMax - prevValue) / span;
        const crossX = xScale(prevX + t * (x - prevX));
        d += `L ${crossX.toFixed(2)} ${PLOT_TOP} `;
        exitX = crossX;
      }
      clipped = true;
      break;
    }

    prevX = x;
    prevValue = value;
  }

  return { d: d.trim(), clipped, exitX };
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const rawN = Number(data.n);
  let n = Number.isFinite(rawN) ? Math.round(rawN) : 1;
  n = Math.max(1, n);
  const domainMax = n <= 50 ? 50 : Math.min(200, n);
  n = Math.min(n, domainMax);

  const active = resolveActive(data.activeCurves);
  const activeCurves = CURVES.filter((curve) => active.has(curve.key));

  const nonExpMax = activeCurves
    .filter((curve) => curve.key !== "O(2^n)")
    .reduce((max, curve) => Math.max(max, curve.value(n)), 0);
  const baseMax = Math.max(4, nonExpMax);

  let target = baseMax * 1.12;
  const expCurve = activeCurves.find((curve) => curve.key === "O(2^n)");
  if (expCurve) {
    const expValue = expCurve.value(n);
    if (expValue <= baseMax * 3) target = Math.max(target, expValue);
  }

  const yStep = niceStep(target / 4);
  const yMax = Math.max(yStep, Math.ceil(target / yStep) * yStep);

  const plotW = PLOT_RIGHT - PLOT_LEFT;
  const plotH = PLOT_BOTTOM - PLOT_TOP;
  const xScale = (value) =>
    PLOT_LEFT + ((value - 1) / Math.max(1, domainMax - 1)) * plotW;
  const yScale = (value) =>
    PLOT_BOTTOM - (Math.max(0, Math.min(yMax, value)) / yMax) * plotH;

  // 网格
  const gridLayer = el("g", { class: "grid-layer" });
  for (let tick = 0; tick <= yMax + 1e-9; tick += yStep) {
    const y = yScale(tick);
    gridLayer.appendChild(
      el("line", { x1: PLOT_LEFT, y1: y, x2: PLOT_RIGHT, y2: y, class: "viz-grid-line" })
    );
    gridLayer.appendChild(
      text(PLOT_LEFT - 8, y + 3, compactTick(tick), "viz-axis-label", { "text-anchor": "end" })
    );
  }

  const xTicks = [1];
  const xStep = domainMax <= 12 ? Math.max(1, Math.ceil(domainMax / 5)) : domainMax <= 50 ? 10 : 50;
  for (let tick = xStep; tick <= domainMax; tick += xStep) xTicks.push(tick);
  xTicks.forEach((tick) => {
    const x = xScale(tick);
    gridLayer.appendChild(
      el("line", { x1: x, y1: PLOT_TOP, x2: x, y2: PLOT_BOTTOM, class: "viz-grid-line" })
    );
    gridLayer.appendChild(
      text(x, PLOT_BOTTOM + 16, String(tick), "viz-axis-label", { "text-anchor": "middle" })
    );
  });
  svgEl.appendChild(gridLayer);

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
    text((PLOT_LEFT + PLOT_RIGHT) / 2, PLOT_BOTTOM + 32, "输入规模 n", "viz-axis-label", {
      "text-anchor": "middle",
    })
  );
  svgEl.appendChild(
    text(16, (PLOT_TOP + PLOT_BOTTOM) / 2, "操作次数", "viz-axis-label", {
      "text-anchor": "middle",
      transform: `rotate(-90 16 ${(PLOT_TOP + PLOT_BOTTOM) / 2})`,
    })
  );

  // 六条曲线（未激活淡显）
  CURVES.forEach((curve) => {
    const isActive = active.has(curve.key);
    const built = buildCurvePath(curve, domainMax, xScale, yScale, yMax);
    if (!built.d) return;
    svgEl.appendChild(
      el("path", {
        d: built.d,
        class: `viz-curve${isActive ? "" : " is-dimmed"}`,
        style: `stroke: ${curve.color}`,
      })
    );
    if (isActive && built.clipped && built.exitX !== null) {
      svgEl.appendChild(
        text(built.exitX, PLOT_TOP + 12, "↑", "viz-axis-label", {
          "text-anchor": "middle",
          style: `fill: ${curve.color}; font-weight: 700`,
        })
      );
    }
  });

  // 当前 n 参考线
  const guideX = xScale(n);
  svgEl.appendChild(
    el("line", {
      x1: guideX,
      y1: PLOT_TOP,
      x2: guideX,
      y2: PLOT_BOTTOM,
      class: "viz-guide-line",
    })
  );
  svgEl.appendChild(
    text(guideX, PLOT_TOP - 8, `n = ${n}`, "viz-axis-label", {
      "text-anchor": guideX < PLOT_LEFT + 30 ? "start" : guideX > PLOT_RIGHT - 30 ? "end" : "middle",
      style: "fill: var(--algo-active-border); font-weight: 700; font-size: 11px",
    })
  );

  // 当前 n 处的交叉圆点
  activeCurves.forEach((curve) => {
    const value = curve.value(n);
    if (!Number.isFinite(value) || value > yMax) return;
    svgEl.appendChild(
      el("circle", {
        cx: guideX,
        cy: yScale(value),
        r: 4,
        style: `fill: ${curve.color}; stroke: var(--bg-surface); stroke-width: 1.5`,
      })
    );
  });

  // 右侧图例面板
  const panel = el("g", { class: "viz-panel" });
  panel.appendChild(
    el("rect", { x: LEGEND_X, y: LEGEND_Y, width: LEGEND_W, height: LEGEND_H, rx: 10 })
  );
  panel.appendChild(
    text(LEGEND_X + 12, LEGEND_Y + 22, `图例 · 当前 n = ${n}`, "viz-panel-title", {
      "text-anchor": "start",
    })
  );
  svgEl.appendChild(panel);

  const rowHeight = 44;
  activeCurves.forEach((curve, index) => {
    const rowTop = LEGEND_Y + 46 + index * rowHeight;
    const value = curve.value(n);

    svgEl.appendChild(
      el("line", {
        x1: LEGEND_X + 12,
        y1: rowTop + 7,
        x2: LEGEND_X + 32,
        y2: rowTop + 7,
        style: `stroke: ${curve.color}; stroke-width: 3; stroke-linecap: round`,
      })
    );
    svgEl.appendChild(
      text(LEGEND_X + 40, rowTop + 11, curve.label, "viz-legend-item", {
        "text-anchor": "start",
        style: `fill: ${curve.color}; font-weight: 700`,
      })
    );
    svgEl.appendChild(
      text(LEGEND_X + LEGEND_W - 12, rowTop + 11, `${formatOps(value)} 次`, "viz-value", {
        "text-anchor": "end",
        style: "font-size:10px",
      })
    );

    const overflow = value > yMax ? " · 已超出纵轴" : "";
    svgEl.appendChild(
      text(LEGEND_X + 12, rowTop + 27, `${curve.intuition}${overflow}`, "viz-legend", {
        "text-anchor": "start",
        style: "font-size:9.5px",
      })
    );
  });
}

export default render;
