/* ==========================================================================
   tree.js — 树可视化渲染器（纯原生 SVG，零依赖）
   适用专题：09 二叉树 / BST、10 堆、13 Trie、14 回溯决策树

   数据契约（SPEC 6.4）：
   {
     type: "tree",
     nodes: [{ id, label, parentId, side?: "left"|"right"|"child",
               edgeLabel?, state?, badge? }],
     sidePanel?: [{ title, items: [] }]
   }

   布局要点：
   1. 二叉树模式（所有非根节点都带 left / right 方向）：
      用递归二分区间 [xMin, xMax] 计算横坐标 —— 节点位于区间中点，
      左孩子去 [xMin, 中点]，右孩子去 [中点, xMax]，左右子树区间互不相交，
      因此任意深度的兄弟子树都不会重叠。
   2. 多叉树模式（Trie / 回溯决策树 / 堆兜底）：
      自底向上统计叶子宽度 leafCount，按比例把父节点区间分给各子树；
      叶子槽宽随节点数量自适应，并整体水平居中。
   3. 纵向：depth 决定 y。树特别深时自动压缩层间距（自适应垂直缩放）。
   4. 存在 sidePanel 时主树区域限制在 x ∈ [24, 528]，右侧 545..745 画面板。
   ========================================================================== */

const NS = "http://www.w3.org/2000/svg";
const STATES = ["idle", "active", "swap", "done", "error"];
const HALO_STYLE =
  "paint-order: stroke; stroke: var(--bg-surface); stroke-width: 3px; stroke-linejoin: round;";

/* ---------- 基础工具 ---------- */

function createSvgNode(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  if (attrs) {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value === null || value === undefined) continue;
      if (key === "text") {
        node.textContent = String(value);
      } else {
        node.setAttribute(key, String(value));
      }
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

/** 粗略估算文本宽度（CJK 按 1em，其他按 0.6em），足够做居中与截断 */
function textWidth(str, fontSize) {
  const value = str === null || str === undefined ? "" : String(str);
  let width = 0;
  for (const ch of value) width += isCJK(ch) ? fontSize : fontSize * 0.6;
  return width;
}

/** 超宽文字截断为 "abc…" */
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

/** 沿方向 (ux, uy) 到圆角矩形/圆的边界距离 */
function edgeDistance(ux, uy, halfW, halfH) {
  const denom = Math.max(
    Math.abs(ux) / Math.max(halfW, 1),
    Math.abs(uy) / Math.max(halfH, 1)
  );
  return denom > 0 ? 1 / denom : 0;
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
  addText(svgEl, title || "暂无树节点数据", {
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

/* ---------- 数据准备：建树、断环、定根 ---------- */

function buildTree(rawNodes) {
  const byId = new Map();
  const list = [];

  for (const raw of rawNodes) {
    if (!raw || typeof raw !== "object") continue;
    const id = raw.id === undefined || raw.id === null ? "n" + list.length : String(raw.id);
    if (byId.has(id)) continue;
    const record = {
      id,
      label: raw.label === undefined || raw.label === null ? id : String(raw.label),
      parentId: raw.parentId === undefined || raw.parentId === null ? null : String(raw.parentId),
      side: raw.side === "left" || raw.side === "right" || raw.side === "child" ? raw.side : null,
      edgeLabel: raw.edgeLabel === undefined || raw.edgeLabel === null ? "" : String(raw.edgeLabel),
      state: raw.state,
      badge: raw.badge === undefined || raw.badge === null ? "" : String(raw.badge),
      children: [],
      parent: null,
      depth: 0,
      x: 0,
      y: 0,
      halfW: 16,
      halfH: 16,
      shape: "circle",
      fontSize: 11,
    };
    byId.set(id, record);
    list.push(record);
  }

  // 挂接父子关系（忽略无效 / 自引用 parentId）
  for (const record of list) {
    if (record.parentId && record.parentId !== record.id && byId.has(record.parentId)) {
      const parent = byId.get(record.parentId);
      parent.children.push(record);
      record.parent = parent;
    }
  }

  // 找根；若数据成环（无根），逐步拆环把节点提升为新根，保证一定能渲染
  const roots = list.filter((node) => !node.parent);
  const reachable = new Set();
  const visit = (seeds) => {
    const queue = seeds.slice();
    while (queue.length) {
      const node = queue.shift();
      if (!node || reachable.has(node)) continue;
      reachable.add(node);
      for (const child of node.children) queue.push(child);
    }
  };
  visit(roots);

  for (const node of list) {
    if (reachable.has(node)) continue;
    if (node.parent) {
      node.parent.children = node.parent.children.filter((child) => child !== node);
      node.parent = null;
    }
    roots.push(node);
    visit([node]);
  }

  // 计算深度（BFS，防御性 visited 防止异常数据递归过深）
  const seen = new Set();
  for (const root of roots) {
    root.depth = 0;
    const queue = [root];
    while (queue.length) {
      const node = queue.shift();
      if (seen.has(node)) continue;
      seen.add(node);
      for (const child of node.children) {
        if (seen.has(child)) continue;
        child.depth = node.depth + 1;
        queue.push(child);
      }
    }
  }

  return { list, roots };
}

/** 二叉树模式判定：非根节点必须且只能带 left/right，并且每个方向至多一个孩子 */
function detectBinaryMode(list) {
  for (const node of list) {
    let left = 0;
    let right = 0;
    for (const child of node.children) {
      if (child.side === "left") left += 1;
      else if (child.side === "right") right += 1;
      else return false; // "child" 或缺失 → 多叉树
    }
    if (left > 1 || right > 1) return false;
  }
  for (const node of list) {
    if (!node.parent) continue;
    if (node.side !== "left" && node.side !== "right") return false;
  }
  return true;
}

/* ---------- 布局 ---------- */

function layoutBinary(roots, area) {
  let maxDepth = 0;
  for (const node of roots) {
    const walk = (n) => {
      maxDepth = Math.max(maxDepth, n.depth);
      for (const child of n.children) walk(child);
    };
    walk(node);
  }

  const availH = area.bottom - area.top;
  const availW = area.right - area.left;
  const dy = maxDepth > 0 ? Math.min(64, availH / maxDepth) : 0;
  const y0 = area.top + Math.max(0, (availH - dy * maxDepth) / 2);
  const bandWidth = availW / Math.max(1, roots.length);

  const place = (node, xMin, xMax) => {
    node.x = (xMin + xMax) / 2;
    node.y = maxDepth > 0 ? y0 + node.depth * dy : area.top + availH / 2;

    // 区间二分：左孩子占左半区，右孩子占右半区，子树区间天然互斥
    for (const child of node.children) {
      if (child.side === "left") place(child, xMin, node.x);
      else if (child.side === "right") place(child, node.x, xMax);
    }
  };

  roots.forEach((root, index) => {
    place(root, area.left + index * bandWidth, area.left + (index + 1) * bandWidth);
  });

  return { dy, maxDepth };
}

function layoutMulti(roots, area) {
  const leafCount = new Map();
  const counting = new Set();

  const countLeaves = (node) => {
    if (leafCount.has(node)) return leafCount.get(node);
    if (counting.has(node)) return 1; // 异常成环兜底
    counting.add(node);
    let total = 0;
    for (const child of node.children) total += countLeaves(child);
    counting.delete(node);
    const value = total > 0 ? total : 1;
    leafCount.set(node, value);
    return value;
  };

  let maxDepth = 0;
  for (const root of roots) {
    const walk = (n) => {
      maxDepth = Math.max(maxDepth, n.depth);
      for (const child of n.children) walk(child);
    };
    walk(root);
  }

  const totalLeaves = roots.reduce((sum, root) => sum + countLeaves(root), 0) || 1;
  const availW = area.right - area.left;
  // 叶子槽宽自适应：节点越多槽越窄，并整体水平居中
  const slotW = clamp(availW / totalLeaves, 9, 74);
  const contentW = slotW * totalLeaves;
  const startX = area.left + (availW - contentW) / 2;

  const availH = area.bottom - area.top;
  const dy = maxDepth > 0 ? Math.min(64, availH / maxDepth) : 0;
  const y0 = area.top + Math.max(0, (availH - dy * maxDepth) / 2);

  let cursor = startX;
  const place = (node, xMin, xMax) => {
    node.x = (xMin + xMax) / 2;
    node.y = maxDepth > 0 ? y0 + node.depth * dy : area.top + availH / 2;

    if (!node.children.length) return;
    const total = node.children.reduce((sum, child) => sum + leafCount.get(child), 0) || 1;
    let childCursor = xMin;
    for (const child of node.children) {
      const width = (leafCount.get(child) / total) * (xMax - xMin);
      place(child, childCursor, childCursor + width);
      childCursor += width;
    }
  };

  for (const root of roots) {
    const width = countLeaves(root) * slotW;
    place(root, cursor, cursor + width);
    cursor += width;
  }

  return { dy, maxDepth, slotW };
}

/** 找出同层节点的最小水平间距，用于决定节点半径，避免横向挤在一起 */
function measureMinGap(list) {
  const byDepth = new Map();
  for (const node of list) {
    if (!byDepth.has(node.depth)) byDepth.set(node.depth, []);
    byDepth.get(node.depth).push(node.x);
  }
  let minGap = Infinity;
  for (const xs of byDepth.values()) {
    if (xs.length < 2) continue;
    xs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 1) {
      minGap = Math.min(minGap, xs[i] - xs[i - 1]);
    }
  }
  return minGap;
}

function sizeNodes(list, minGap, dy) {
  const safeGap = Number.isFinite(minGap) ? minGap : 44;
  const r = clamp(Math.min(20, safeGap * 0.36, dy > 0 ? dy * 0.36 : 20), 5, 20);

  for (const node of list) {
    const fontSize = clamp(r * 0.68, 7, 13);
    const labelW = textWidth(node.label, fontSize);
    if (labelW <= Math.max(12, r * 1.45)) {
      node.shape = "circle";
      node.halfW = r;
      node.halfH = r;
      node.fontSize = fontSize;
    } else {
      // 长标签（如 Trie 单词 / "选 2"）使用圆角胶囊，避免文字溢出
      const capW = Math.max(r, Math.min(r * 1.75, safeGap * 0.5, 38));
      node.shape = "rect";
      node.halfW = capW;
      node.halfH = Math.max(10, r * 0.82);
      node.fontSize = clamp(r * 0.62, 7, 12);
    }
  }
  return r;
}

/* ---------- 绘制 ---------- */

function drawEdge(svgEl, parent, child, radiusHint) {
  const dx = child.x - parent.x;
  const dy = child.y - parent.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.5) return;

  const ux = dx / length;
  const uy = dy / length;
  const startTrim = edgeDistance(ux, uy, parent.halfW, parent.halfH) + 2;
  const endTrim = edgeDistance(ux, uy, child.halfW, child.halfH) + 3;
  if (startTrim + endTrim >= length) return;

  const x1 = parent.x + ux * startTrim;
  const y1 = parent.y + uy * startTrim;
  const x2 = child.x - ux * endTrim;
  const y2 = child.y - uy * endTrim;

  append(
    svgEl,
    createSvgNode("line", {
      x1,
      y1,
      x2,
      y2,
      class: "viz-edge",
      "data-edge": parent.id + "->" + child.id,
    })
  );

  if (!child.edgeLabel) return;

  // 边标签放在连线 55% 处，并按孩子方向向两侧偏移，避免压线
  const sideSign = child.side === "left" ? -1 : child.side === "right" ? 1 : ux >= 0 ? 1 : -1;
  const nx = -uy * -sideSign;
  const ny = ux * -sideSign;
  const offset = Math.max(7, Math.min(12, radiusHint * 0.7));
  const lx = clamp(x1 + (x2 - x1) * 0.55 + nx * offset, 12, 748);
  const ly = clamp(y1 + (y2 - y1) * 0.55 + ny * offset, 12, 348);
  const fontSize = clamp(radiusHint * 0.62, 8, 11);

  addText(svgEl, fitText(child.edgeLabel, 64, fontSize), {
    x: lx,
    y: ly,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": fontSize,
    class: "viz-edge-label",
    style: HALO_STYLE,
  });
}

function drawNode(svgEl, node, area) {
  const group = createSvgNode("g", {
    class: "viz-node " + stateClass(node.state),
    "data-id": node.id,
  });
  append(
    group,
    createSvgNode("title", {
      text: node.label + (node.badge ? " · " + node.badge : ""),
    })
  );

  if (node.shape === "rect") {
    append(
      group,
      createSvgNode("rect", {
        x: node.x - node.halfW,
        y: node.y - node.halfH,
        width: node.halfW * 2,
        height: node.halfH * 2,
        rx: node.halfH,
      })
    );
  } else {
    append(
      group,
      createSvgNode("circle", {
        cx: node.x,
        cy: node.y,
        r: node.halfH,
      })
    );
  }

  addText(group, fitText(node.label, node.halfW * 2 - 10, node.fontSize), {
    x: node.x,
    y: node.y + 0.5,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": node.fontSize,
    style: "pointer-events: none;",
  });

  if (node.badge) {
    const bw = Math.min(textWidth(node.badge, 10) + 12, 130);
    const bh = 15;
    let bx = node.x + Math.max(node.halfW * 0.55, 6);
    let by = node.y - node.halfH - bh - 1;
    if (bx + bw > area.right) bx = node.x - Math.max(node.halfW * 0.55, 6) - bw;
    bx = clamp(bx, Math.max(2, area.left - 10), Math.max(2, area.right - bw));
    if (by < 2) by = node.y + node.halfH + 2;
    by = clamp(by, 2, 342);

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

  const rawNodes = payload && Array.isArray(payload.nodes) ? payload.nodes : [];
  if (!rawNodes.length) {
    drawEmpty(svgEl, "暂无树节点数据", "等待算法步骤生成树结构…");
    return;
  }

  const { list, roots } = buildTree(rawNodes);
  if (!list.length || !roots.length) {
    drawEmpty(svgEl, "树结构解析失败", "请检查节点 id / parentId 数据");
    return;
  }

  const sections = Array.isArray(payload.sidePanel)
    ? payload.sidePanel.filter((section) => section && typeof section === "object")
    : [];
  const hasPanel = sections.length > 0;
  const area = hasPanel
    ? { left: 24, right: 528, top: 44, bottom: 330 }
    : { left: 24, right: 736, top: 44, bottom: 330 };

  const binary = detectBinaryMode(list);
  let layout;
  if (binary) {
    layout = layoutBinary(roots, area);
  } else {
    layout = layoutMulti(roots, area);
  }

  const minGap = measureMinGap(list);
  const radius = sizeNodes(list, minGap, layout.dy);

  // 画布无障碍标题
  append(
    svgEl,
    createSvgNode("title", {
      text:
        (binary ? "二叉树" : "多叉树") +
        "可视化，共 " +
        list.length +
        " 个节点" +
        (hasPanel ? "，右侧为辅助面板" : ""),
    })
  );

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

  // 1) 边
  for (const node of list) {
    for (const child of node.children) {
      drawEdge(svgEl, node, child, radius);
    }
  }

  // 2) 节点
  for (const node of list) {
    drawNode(svgEl, node, area);
  }

  // 3) 侧栏（调用栈 / BFS 队列 / 底层数组 / 当前路径）
  if (hasPanel) {
    drawSidePanel(svgEl, sections, 545, 26, 200, 304);
  }
}

export default render;
