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
      // halfW 下限服从同层间距（相邻包围盒至少留 4px），halfH 取消 10px 硬下限：
      // 小层高时 10px 会压过层间距/同层间距，改为随 r 缩放并保底 4px
      const capFloor = Math.max(4, Math.min(r, (safeGap - 4) / 2));
      node.shape = "rect";
      node.halfW = Math.max(capFloor, Math.min(r * 1.75, safeGap * 0.5, 38));
      node.halfH = Math.max(4, r * 0.82);
      node.fontSize = clamp(r * 0.62, 7, 12);
    }
  }
  return r;
}

/** 两个包围盒的重叠比例（交叠面积 / 较小者面积），与体检报告口径一致 */
function boxOverlapRatio(a, b) {
  const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (ix <= 0 || iy <= 0) return 0;
  const minArea = Math.min(a.w * a.h, b.w * b.h) || 1;
  return (ix * iy) / minArea;
}

/** 候选包围盒与已放置列表重叠是否超过 35%（超过则视为压叠） */
function isBoxBlocked(box, placed) {
  if (!placed) return false;
  for (const other of placed) {
    if (boxOverlapRatio(box, other) > 0.35) return true;
  }
  return false;
}

/**
 * 同层最小间距校正（布局后处理）：
 * 按 depth 分组、从左到右扫描，若相邻两节点包围盒（halfW + halfW + 4px）重叠，
 * 把后者及其右侧同层节点整体右推；右侧越界时从右往左压缩同层间隙把越界量分摊回左侧，
 * 最后统一 clamp，任何情况下不把节点推出 area 边界。
 * 需在整棵树 place 完成且 sizeNodes 给出 halfW 初值后调用一次，
 * 其后绘制的 edges / 节点 / 标签都会自然跟随新坐标。
 */
function correctSameDepthGaps(list, area) {
  const GAP = 4; // 同层相邻节点包围盒之间的最小间隙
  const byDepth = new Map();
  for (const node of list) {
    if (!byDepth.has(node.depth)) byDepth.set(node.depth, []);
    byDepth.get(node.depth).push(node);
  }

  for (const group of byDepth.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => a.x - b.x);

    // 先收回 area 内，保证推挤基准不越界
    for (const node of group) {
      node.x = clamp(node.x, area.left + node.halfW, area.right - node.halfW);
    }

    // 从左到右推挤：相邻包围盒重叠则把后者及其右侧同层节点整体右推
    for (let i = 1; i < group.length; i += 1) {
      const prev = group[i - 1];
      const cur = group[i];
      const need = prev.x + prev.halfW + cur.halfW + GAP;
      if (cur.x < need) {
        const delta = need - cur.x;
        for (let j = i; j < group.length; j += 1) group[j].x += delta;
      }
    }

    // 右侧越界：把越界量分摊回左侧 —— 从右往左逐个压缩同层间隙吸收越界量，
    // 再以最左节点为基准按压缩后的间隙重建坐标（左侧节点不动、间距均匀收缩）
    const last = group[group.length - 1];
    let excess = last.x + last.halfW - area.right;
    if (excess > 0) {
      const gaps = [];
      for (let i = 1; i < group.length; i += 1) {
        gaps.push(group[i].x - group[i].halfW - (group[i - 1].x + group[i - 1].halfW));
      }
      for (let i = gaps.length - 1; i >= 0 && excess > 0; i -= 1) {
        const reduce = Math.min(Math.max(0, gaps[i]), excess);
        gaps[i] -= reduce;
        excess -= reduce;
      }
      if (excess > 0) {
        // 间隙压到 0 仍放不下（节点总宽超过可用宽度）：按槽位均分，
        // 允许残留重叠，但均匀铺开、绝不堆叠、绝不越出 area
        const slot = (area.right - area.left) / group.length;
        group.forEach((node, i) => {
          node.x = area.left + slot * (i + 0.5);
        });
      } else {
        let pos = group[0].x - group[0].halfW; // 从最左节点的左缘起算，首节点保持不动
        for (let i = 0; i < group.length; i += 1) {
          group[i].x = pos + group[i].halfW;
          pos = group[i].x + group[i].halfW + (i < gaps.length ? gaps[i] : 0);
        }
      }
    }

    // 兜底 clamp：任何情况下不把节点推出 area
    for (const node of group) {
      node.x = clamp(node.x, area.left + node.halfW, area.right - node.halfW);
    }
  }
}

/* ---------- 绘制 ---------- */

function drawEdge(svgEl, parent, child, radiusHint, placed) {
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

  const line = append(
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
  const fontSize = clamp(radiusHint * 0.62, 8, 11);
  const text = fitText(child.edgeLabel, 64, fontSize);
  const labelW = textWidth(text, fontSize);
  const labelH = fontSize * 1.2; // 含上下伸部的实测余量，略高于 fontSize 以保守避让

  // 与已放置标签/节点包围盒重叠超过 35% 时，沿法线方向加倍偏移重试 1-2 次；
  // 仍重叠则跳过该边标签（信息保留在 <title>）
  let tryOffset = offset;
  let drawn = false;
  for (let attempt = 0; attempt < 3 && !drawn; attempt += 1) {
    const lx = clamp(x1 + (x2 - x1) * 0.55 + nx * tryOffset, 12, 748);
    const ly = clamp(y1 + (y2 - y1) * 0.55 + ny * tryOffset, 12, 348);
    const box = { x: lx - labelW / 2, y: ly - labelH / 2, w: labelW, h: labelH };
    if (!isBoxBlocked(box, placed)) {
      addText(svgEl, text, {
        x: lx,
        y: ly,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": fontSize,
        class: "viz-edge-label",
        style: HALO_STYLE,
      });
      if (placed) placed.push(box);
      drawn = true;
      break;
    }
    tryOffset *= 2;
  }
  if (!drawn) append(line, createSvgNode("title", { text: child.edgeLabel }));
}

function drawNode(svgEl, node, area, placed) {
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
    const d = Math.max(node.halfW * 0.55, 6);
    const bxMin = Math.max(2, area.left - 10);
    const bxMax = Math.max(2, area.right - bw);
    // 徽标依次尝试右上/左上/右下/左下，避开已放置的节点与标签包围盒
    const candidates = [
      [node.x + d, node.y - node.halfH - bh - 1],
      [node.x - d - bw, node.y - node.halfH - bh - 1],
      [node.x + d, node.y + node.halfH + 2],
      [node.x - d - bw, node.y + node.halfH + 2],
    ];
    let bx = null;
    let by = null;
    for (const candidate of candidates) {
      const tx = clamp(candidate[0], bxMin, bxMax);
      const ty = clamp(candidate[1], 2, 342);
      const box = { x: tx, y: ty, w: bw, h: bh };
      if (!isBoxBlocked(box, placed)) {
        bx = tx;
        by = ty;
        if (placed) placed.push(box);
        break;
      }
    }

    if (bx !== null) {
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

  // 同层最小间距校正（后处理）：sizeNodes 已给出 halfW 初值，用初值参与推挤；
  // 校正完成后坐标即为最终坐标，其后绘制的边/节点/标签自然跟随
  correctSameDepthGaps(list, area);

  // 全局已放置包围盒：先登记节点盒，随后边标签与徽标依次避让
  const placed = [];
  for (const node of list) {
    placed.push({
      x: node.x - node.halfW,
      y: node.y - node.halfH,
      w: node.halfW * 2,
      h: node.halfH * 2,
    });
  }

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
      drawEdge(svgEl, node, child, radius, placed);
    }
  }

  // 2) 节点
  for (const node of list) {
    drawNode(svgEl, node, area, placed);
  }

  // 3) 侧栏（调用栈 / BFS 队列 / 底层数组 / 当前路径）
  if (hasPanel) {
    drawSidePanel(svgEl, sections, 545, 26, 200, 304);
  }

  // 4) 收尾避让兜底：估算包围盒与真实渲染存在偏差（CSS 字号、描边等），
  //    用真实 getBBox 再做一次文本级 declutter，杜绝残余叠字
  declutterTreeTexts(svgEl);
}

/**
 * 渲染收尾的文本避让：优先级 节点标签 > 边标签 > 徽标文字。
 * 低优先级文本与已放置文本重叠超过 35% 时移除（节点信息仍在 <title> 与徽标/边框上）。
 */
function declutterTreeTexts(svgEl) {
  const rounds = [
    { sel: "g.viz-node > text", isBadge: false },
    { sel: ".viz-edge-label", isBadge: false },
    { sel: "g.viz-badge > text", isBadge: true },
  ];
  const placed = [];
  for (const round of rounds) {
    svgEl.querySelectorAll(round.sel).forEach((textNode) => {
      let bbox;
      try {
        bbox = textNode.getBBox();
      } catch (e) {
        return;
      }
      if (!bbox || !Number.isFinite(bbox.x) || !Number.isFinite(bbox.width)) return;
      if (bbox.width === 0 || bbox.height === 0) return;
      const box = { x: bbox.x, y: bbox.y, w: bbox.width, h: bbox.height };
      if (isBoxBlocked(box, placed)) {
        // 徽标整组移除避免留下空胶囊；边标签/节点标签只移除文字
        const parent = textNode.parentNode;
        if (round.isBadge && parent && parent.getAttribute("class") === "viz-badge") {
          parent.parentNode && parent.parentNode.removeChild(parent);
        } else if (parent) {
          parent.removeChild(textNode);
        }
        return;
      }
      placed.push(box);
    });
  }
}

export default render;
