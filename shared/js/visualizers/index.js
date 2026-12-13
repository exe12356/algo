/* ==========================================================================
   index.js — 可视化器统一分发路由
   SPEC 6：所有可视化器导出 render(svgEl, visualPayload)。
   根据 visualPayload.type 分发到 7 个渲染器之一；未知 / 空载荷时展示友好空状态，
   绝不抛出异常影响播放器。
   ========================================================================== */

import * as arrayModule from "./array.js";
import * as linkedListModule from "./linked-list.js";
import * as stackQueueModule from "./stack-queue.js";
import * as treeModule from "./tree.js";
import * as graphModule from "./graph.js";
import * as matrixDpModule from "./matrix-dp.js";
import * as complexityChartModule from "./complexity-chart.js";

const NS = "http://www.w3.org/2000/svg";

/**
 * 兼容命名导出 `render` 与默认导出，避免单个文件的导出风格差异导致整个路由失效。
 * @param {object} module
 * @returns {((svgEl: SVGElement, payload: object) => void) | null}
 */
function pickRenderer(module) {
  if (!module) return null;
  if (typeof module.render === "function") return module.render;
  if (typeof module.default === "function") return module.default;
  if (module.default && typeof module.default.render === "function") return module.default.render;
  return null;
}

const RENDERERS = {
  array: pickRenderer(arrayModule),
  "linked-list": pickRenderer(linkedListModule),
  "stack-queue": pickRenderer(stackQueueModule),
  tree: pickRenderer(treeModule),
  graph: pickRenderer(graphModule),
  "matrix-dp": pickRenderer(matrixDpModule),
  "complexity-chart": pickRenderer(complexityChartModule),
};

/** 常见别名（容错，不影响规范内的类型名） */
const TYPE_ALIASES = {
  linkedlist: "linked-list",
  "linked_list": "linked-list",
  stackqueue: "stack-queue",
  "stack_queue": "stack-queue",
  matrixdp: "matrix-dp",
  matrix_dp: "matrix-dp",
  dp: "matrix-dp",
  complexity: "complexity-chart",
  complexitychart: "complexity-chart",
};

export const SUPPORTED_TYPES = Object.keys(RENDERERS);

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

function resetSvg(svgEl) {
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

function drawEmptyState(svgEl, title, hint) {
  svgEl.appendChild(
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

  const titleNode = createSvgNode("text", {
    x: 380,
    y: 164,
    "text-anchor": "middle",
    "font-size": 15,
    style: "fill: var(--text-muted);",
  });
  titleNode.textContent = title;
  svgEl.appendChild(titleNode);

  if (hint) {
    const hintNode = createSvgNode("text", {
      x: 380,
      y: 194,
      "text-anchor": "middle",
      "font-size": 12,
      style: "fill: var(--text-muted);",
    });
    hintNode.textContent = hint;
    svgEl.appendChild(hintNode);
  }

  const caption = createSvgNode("text", {
    x: 380,
    y: 236,
    "text-anchor": "middle",
    "font-size": 11,
    class: "viz-panel-empty",
  });
  caption.textContent = "支持类型：" + SUPPORTED_TYPES.join(" / ");
  svgEl.appendChild(caption);
}

/**
 * 将可视化载荷渲染到指定 SVG 画布。
 * @param {SVGElement} svgEl 目标 <svg>
 * @param {{ type?: string } | null | undefined} visualPayload StepFrame.visual
 */
export function renderVisual(svgEl, visualPayload) {
  if (!svgEl || typeof svgEl.setAttribute !== "function" || typeof svgEl.appendChild !== "function") {
    return;
  }

  resetSvg(svgEl);

  if (!visualPayload || typeof visualPayload !== "object") {
    drawEmptyState(svgEl, "暂无可视化内容", "播放或生成算法步骤后，这里会显示对应动画。");
    return;
  }

  const rawType = typeof visualPayload.type === "string" ? visualPayload.type.trim() : "";
  const normalized = rawType.toLowerCase();
  const type = TYPE_ALIASES[normalized] || normalized;
  const renderer = RENDERERS[type];

  if (!renderer) {
    drawEmptyState(
      svgEl,
      "暂无可视化内容",
      rawType ? "未识别的可视化类型：" + rawType : "缺少 visualPayload.type 字段。"
    );
    return;
  }

  try {
    renderer(svgEl, visualPayload);
  } catch (error) {
    // 单个步骤渲染失败也不能让播放器崩溃：清空后展示友好提示
    resetSvg(svgEl);
    drawEmptyState(svgEl, "可视化渲染出错", "该步骤的图形数据不完整，已跳过本次绘制。");
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[visualizers] 渲染失败：", type, error);
    }
  }
}

export { RENDERERS };
export default renderVisual;
