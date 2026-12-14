/* ==========================================================================
   hot100/data/lc0105.js — LeetCode 105：从前序与中序遍历序列构造二叉树（中等，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 15;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

function lineOf(code, needle) {
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes(needle)) return i + 1;
  }
  return 1;
}

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析“前序 | 中序”，例如 "3,9,20,15,7 | 9,3,15,20,7"。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“前序 | 中序”，例如：3,9,20,15,7 | 9,3,15,20,7" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写两段逗号分隔的整数，用竖线分开。" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，每段最多 ${MAX_NODES} 个数。` };
    }
    const pieces = text.replace(/，/g, ",").split(/[|;]/);
    if (pieces.length !== 2) {
      return { ok: false, error: "需要正好两段序列：前序 | 中序，用竖线分隔。" };
    }
    const pre = parseSeq(pieces[0]);
    if (!pre.ok) return { ok: false, error: "前序" + pre.error };
    const ino = parseSeq(pieces[1]);
    if (!ino.ok) return { ok: false, error: "中序" + ino.error };
    const preorder = pre.data;
    const inorder = ino.data;
    if (preorder.length !== inorder.length) {
      return { ok: false, error: `两段长度不同：前序 ${preorder.length} 个，中序 ${inorder.length} 个。` };
    }
    if (preorder.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${preorder.length} 超过动画上限 ${MAX_NODES}。` };
    }
    const seen = new Set();
    for (const value of inorder) {
      if (seen.has(value)) {
        return { ok: false, error: `节点值 ${value} 重复；本题假设所有值互不相同。` };
      }
      seen.add(value);
    }
    for (const value of preorder) {
      if (!seen.has(value)) {
        return { ok: false, error: `前序里的 ${value} 没有在中序出现，两段必须包含同一批节点。` };
      }
    }
    return { ok: true, data: { preorder: preorder.slice(), inorder: inorder.slice() } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“前序 | 中序”书写。" };
  }
}

function parseSeq(chunk) {
  const body = String(chunk).trim().replace(/^\[/, "").replace(/\]$/, "");
  if (body === "") return { ok: false, error: "片段为空。" };
  const parts = body.split(",");
  const values = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") return { ok: false, error: "出现空项，请检查连续逗号。" };
    if (!/^-?\d+$/.test(token)) return { ok: false, error: `“${token}” 不是合法整数。` };
    const num = Number(token);
    if (num < MIN_VALUE || num > MAX_VALUE) {
      return { ok: false, error: `值 ${num} 超出 ${MIN_VALUE}~${MAX_VALUE}。` };
    }
    values.push(num);
  }
  return { ok: true, data: values };
}

/* --------------------------- 可视化载荷 --------------------------- */

function partitionVisual(preorder, inorder, opts) {
  const o = opts || {};
  const hasRange = Number.isInteger(o.inLo) && Number.isInteger(o.inHi);
  const leftSeq = preorder.map((value, index) => {
    let state = "idle";
    if (index === o.preLo) state = "active";
    else if (Number.isInteger(o.preHi) && index >= o.preLo && index <= o.preHi) state = "done";
    return { value, state };
  });
  const rightSeq = inorder.map((value, index) => {
    let state = "idle";
    if (index === o.inIndex) state = "swap";
    else if (hasRange && index >= o.inLo && index <= o.inHi) state = "done";
    return { value, state };
  });
  const payload = {
    type: "partition-search",
    leftSeq,
    rightSeq,
    cutLeft: Number.isInteger(o.preLo) ? o.preLo : 0,
    cutRight: Number.isInteger(o.inIndex) ? o.inIndex : 0,
    pointers: [
      { name: "preLo", seq: "left", index: Number.isInteger(o.preLo) ? o.preLo : 0, color: "a" },
      { name: "inLo", seq: "right", index: hasRange ? o.inLo : 0, color: "b" },
      { name: "inHi", seq: "right", index: hasRange ? o.inHi : inorder.length - 1, color: "c" }
    ],
    formulaText: hasRange
      ? `root = pre[${o.preLo}] = ${preorder[o.preLo]}\n中序区间 [${o.inLo}, ${o.inHi}]，root 落在 ${o.inIndex}，左子树 ${o.inIndex - o.inLo} 个节点`
      : `pre 区间空，返回 null`
  };
  if (hasRange) {
    payload.range = { seq: "right", lo: o.inLo, hi: o.inHi, label: `中序区间 [${o.inLo}, ${o.inHi}]` };
    payload.candidate = {
      value: preorder[o.preLo],
      label: `根 ${preorder[o.preLo]}`,
      seq: "left",
      index: o.preLo,
      state: "active"
    };
  }
  const invalidZones = [];
  if (Number.isInteger(o.preHi) && o.preHi < preorder.length - 1) {
    invalidZones.push({ seq: "left", start: o.preHi + 1, end: preorder.length - 1 });
  }
  if (hasRange && o.inHi < inorder.length - 1) {
    invalidZones.push({ seq: "right", start: o.inHi + 1, end: inorder.length - 1 });
  }
  payload.invalidZones = invalidZones;
  return payload;
}

function treeVisual(root, options) {
  const opts = options || {};
  if (!root) {
    return {
      type: "tree",
      nodes: [{ id: "n-empty", label: "∅", parentId: null, side: null, state: "idle", badge: "空" }],
      sidePanel: opts.sidePanel || []
    };
  }
  const nodes = [];
  const stack = [{ node: root, parentId: null, side: null, depth: 0 }];
  while (stack.length > 0) {
    const item = stack.pop();
    const node = item.node;
    if (!node) continue;
    nodes.push({
      id: "n" + node.id,
      label: String(node.val),
      parentId: item.parentId === null ? null : "n" + item.parentId,
      side: item.side,
      state: opts.stateOf ? opts.stateOf(node, item.depth) : "idle",
      badge: opts.badgeOf ? opts.badgeOf(node, item.depth) : ""
    });
    stack.push({ node: node.right, parentId: node.id, side: "right", depth: item.depth + 1 });
    stack.push({ node: node.left, parentId: node.id, side: "left", depth: item.depth + 1 });
  }
  return { type: "tree", nodes, sidePanel: opts.sidePanel || [] };
}

function serializeTree(node) {
  if (!node) return "null";
  return `[${node.val},${serializeTree(node.left)},${serializeTree(node.right)}]`;
}

/* ---------------------- 主场景：下标 + 哈希表分割 ---------------------- */

function traceGenerateSteps(data) {
  const preorder = data.preorder;
  const inorder = data.inorder;
  const index = new Map();
  inorder.forEach((value, i) => index.set(value, i));

  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    if (!/\d/.test(String(frame.description))) {
      const parts = (frame.variables || [])
        .filter((v) => /\d/.test(String(v.value)))
        .map((v) => `${v.name}=${v.value}`);
      frame.description += parts.length ? ` 本步数值：${parts.join("，")}。` : ` 本步是第 ${steps.length + 1} 步。`;
    }
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  let nextId = 0;
  let quizPlaced = false;
  let currentId = null;
  const built = [];

  const visual = (opts) => partitionVisual(preorder, inorder, opts);

  push({
    title: `读入前序 ${preorder.join(",")} 与中序 ${inorder.join(",")}`,
    description: `前序的第一个元素一定是整棵树的根；中序里根的位置把节点分成左、右两部分。两段长度相同，共 ${preorder.length} 个节点。`,
    codeLines: { py: [1], js: [1] },
    variables: [
      { name: "节点数", value: String(preorder.length), changed: true },
      { name: "根候选", value: String(preorder[0]), changed: true }
    ],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "不变量：任何子树的前序区间与中序区间长度相等，且包含同一批值。"
  });

  push({
    title: "先建值 → 中序下标的哈希表",
    description: `把中序的每个值映射到下标：${inorder.map((v, i) => `${v}→${i}`).join("，")}。这样每次找根在中序的位置只需 O(1)，而不是线性扫描；整题从 O(n²) 降到 O(n)。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [{ name: "index.size", value: String(index.size), changed: true }],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "不变量：哈希表保存中序中每个值唯一的位置。"
  });

  push({
    title: "递归不变量：区间四元组",
    description: `每次递归带四个下标：preLo、preHi 表示当前子树在前序中的范围，inLo、inHi 表示在中序中的范围。两个范围长度必须相等，这是建树正确的前提。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "preLo", value: "0", changed: true },
      { name: "preHi", value: String(preorder.length - 1), changed: true },
      { name: "inLo", value: "0", changed: true },
      { name: "inHi", value: String(inorder.length - 1), changed: true }
    ],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "不变量：两个区间等长且元素集合相同。"
  });

  const build = (preLo, preHi, inLo, inHi, depth) => {
    if (steps.length >= MAX_STEPS) return null;
    if (preLo > preHi) {
      push({
        title: `空区间 build(${preLo}, ${preHi}, ${inLo}, ${inHi}) 返回 null`,
        description: `preLo = ${preLo} 大于 preHi = ${preHi}，这个区间没有任何节点，说明父节点的这一侧没有孩子，返回 null 即可。`,
        codeLines: { py: [4, 5], js: [5] },
        variables: [
          { name: "preLo", value: String(preLo), changed: true },
          { name: "preHi", value: String(preHi), changed: true },
          { name: "区间长度", value: "0", changed: true }
        ],
        visual: visual({ preLo: Math.min(preLo, preorder.length - 1), preHi: Math.max(preHi, 0), inLo: Math.min(inLo, inorder.length - 1), inHi: Math.max(inHi, 0) }),
        invariant: "不变量：空区间对应空子树。"
      });
      return null;
    }

    const rootVal = preorder[preLo];
    push({
      title: `build(${preLo}, ${preHi}, ${inLo}, ${inHi})：根是 pre[${preLo}] = ${rootVal}`,
      description: `当前子树共 ${preHi - preLo + 1} 个节点；前序区间从 ${preLo} 到 ${preHi}，第一个 ${rootVal} 就是这棵子树的根。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "根", value: String(rootVal), changed: true },
        { name: "子树大小", value: String(preHi - preLo + 1), changed: true }
      ],
      visual: visual({ preLo, preHi, inLo, inHi, inIndex: index.get(rootVal) }),
      invariant: "不变量：pre[preLo] 是当前子树的根。"
    });

    const mid = index.get(rootVal);
    push({
      title: `在哈希表中查根：mid = ${mid}`,
      description: `根 ${rootVal} 在中序里的下标是 ${mid}，正好落在区间 [${inLo}, ${inHi}] 内。中序中它左边的元素属于左子树，右边的元素属于右子树。`,
      codeLines: { py: [8], js: [8] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "中序值", value: String(inorder[mid]), changed: true }
      ],
      visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
      invariant: "不变量：mid 把中序区间分成左右两段。"
    });

    const leftSize = mid - inLo;
    push({
      title: `左子树大小 = mid - inLo = ${leftSize}`,
      description: `中序区间里根左侧有 ${leftSize} 个元素，所以前序中根后面的 ${leftSize} 个元素也属于左子树：左前序是 [${preLo + 1}, ${preLo + leftSize}]，左中序是 [${inLo}, ${mid - 1}]。`,
      codeLines: { py: [9], js: [9] },
      variables: [
        { name: "leftSize", value: String(leftSize), changed: true },
        { name: "左中序", value: `[${inLo}, ${mid - 1}]`, changed: true },
        { name: "右中序", value: `[${mid + 1}, ${inHi}]`, changed: true }
      ],
      visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
      invariant: "不变量：左子树大小由中序区间确定，前序按同样大小切分。",
      why: `两段遍历只是顺序不同，节点集合相同；中序左边 ${leftSize} 个，前序根后也必然是这 ${leftSize} 个。`
    });

    const nodeId = nextId;
    nextId += 1;
    const node = { val: rootVal, left: null, right: null, id: nodeId };
    built.push(nodeId);
    currentId = nodeId;
    const createFrame = {
      title: `创建节点 ${rootVal}（编号 ${nodeId}）`,
      description: `用根值 ${rootVal} 新建节点。接下来先递归左区间，再递归右区间；两个返回值分别挂到它的 left 与 right。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "节点", value: String(rootVal), changed: true },
        { name: "已创建", value: String(built.length), changed: true }
      ],
      visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
      invariant: "不变量：每个节点恰好由一次前序访问创建。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      createFrame.quizPrompt = {
        question: `根是 ${rootVal}，中序位置 mid = ${mid}，左子树应有几个节点？`,
        options: [`${leftSize} 个`, `${mid + 1} 个`, `${preHi - preLo} 个`],
        answerIndex: 0,
        explanation: `中序里根左侧 [${inLo}, ${mid - 1}] 共 ${leftSize} 个元素，它们全部属于左子树。`
      };
    }
    push(createFrame);

    if (leftSize > 0) {
      push({
        title: `递归左子树：build(${preLo + 1}, ${preLo + leftSize}, ${inLo}, ${mid - 1})`,
        description: `左子树有 ${leftSize} 个节点；前序从 ${preLo + 1} 开始取 ${leftSize} 个，中序取根左侧的 [${inLo}, ${mid - 1}]。注意右子树的起点也随之确定。`,
        codeLines: { py: [10], js: [10] },
        variables: [
          { name: "左 pre 区间", value: `[${preLo + 1}, ${preLo + leftSize}]`, changed: true },
          { name: "左 in 区间", value: `[${inLo}, ${mid - 1}]`, changed: true }
        ],
        visual: visual({ preLo: preLo + 1, preHi: preLo + leftSize, inLo, inHi: mid - 1, inIndex: index.get(preorder[preLo + 1]) }),
        invariant: "不变量：左子树的四个下标都落在父区间内。"
      });
      node.left = build(preLo + 1, preLo + leftSize, inLo, mid - 1, depth + 1);
    } else {
      push({
        title: `左区间为空：${rootVal}.left = null`,
        description: `mid = ${mid} 等于 inLo = ${inLo}，根左边没有元素，所以左子树为空；不需要递归，直接挂 null。`,
        codeLines: { py: [10], js: [10] },
        variables: [{ name: "左子树", value: "null", changed: true }],
        visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
        invariant: "不变量：空区间返回 null。"
      });
    }

    if (preLo + leftSize + 1 <= preHi) {
      push({
        title: `递归右子树：build(${preLo + leftSize + 1}, ${preHi}, ${mid + 1}, ${inHi})`,
        description: `右子树节点数 = ${preHi - (preLo + leftSize + 1) + 1}；前序跳过根与左子树，从 ${preLo + leftSize + 1} 到 ${preHi}，中序取根右侧 [${mid + 1}, ${inHi}]。`,
        codeLines: { py: [11], js: [11] },
        variables: [
          { name: "右 pre 区间", value: `[${preLo + leftSize + 1}, ${preHi}]`, changed: true },
          { name: "右 in 区间", value: `[${mid + 1}, ${inHi}]`, changed: true }
        ],
        visual: visual({ preLo: preLo + leftSize + 1, preHi, inLo: mid + 1, inHi, inIndex: index.get(preorder[preLo + leftSize + 1]) }),
        invariant: "不变量：右子树的元素都在根右侧。"
      });
      node.right = build(preLo + leftSize + 1, preHi, mid + 1, inHi, depth + 1);
    } else {
      push({
        title: `右区间为空：${rootVal}.right = null`,
        description: `preLo + leftSize + 1 = ${preLo + leftSize + 1} 大于 preHi = ${preHi}，右子树没有节点，直接挂 null。`,
        codeLines: { py: [11], js: [11] },
        variables: [{ name: "右子树", value: "null", changed: true }],
        visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
        invariant: "不变量：右区间为空时返回 null。"
      });
    }

    push({
      title: `返回子树 ${rootVal}（左 ${node.left ? node.left.val : "null"}，右 ${node.right ? node.right.val : "null"}）`,
      description: `节点 ${rootVal} 的左右孩子都已建好：左 ${node.left ? node.left.val : "null"}，右 ${node.right ? node.right.val : "null"}；把整棵子树返回给父调用。`,
      codeLines: { py: [12], js: [12] },
      variables: [
        { name: "返回根", value: String(rootVal), changed: true },
        { name: "左孩子", value: node.left ? String(node.left.val) : "null", changed: true },
        { name: "右孩子", value: node.right ? String(node.right.val) : "null", changed: true }
      ],
      visual: visual({ preLo, preHi, inLo, inHi, inIndex: mid }),
      invariant: "不变量：返回的子树中序等于 in 区间，前序等于 pre 区间。"
    });
    return node;
  };

  const root = build(0, preorder.length - 1, 0, inorder.length - 1, 0);

  push({
    title: `建树完成：${serializeTree(root)}`,
    description: `根是 ${root ? root.val : "null"}；按“根、左、右”读回来应等于前序 ${preorder.join(",")}，按“左、根、右”读回来应等于中序 ${inorder.join(",")}。`,
    codeLines: { py: [13], js: [14] },
    variables: [
      { name: "根", value: root ? String(root.val) : "null", changed: true },
      { name: "节点数", value: String(nextId), changed: true }
    ],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "终止：所有区间都递归完毕，树唯一确定。"
  });

  push({
    title: "唯一性说明",
    description: `为什么答案唯一：根由前序首元素确定；根在中序的位置把左右集合分死；左右子树再分别由各自的前序首元素确定。每一步都没有选择余地，所以同一组前序与中序只对应一棵树。`,
    codeLines: { py: [8, 9], js: [8, 9] },
    variables: [{ name: "结论", value: "建树唯一", changed: false }],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "总结：根定、分割定、递归定。"
  });

  push({
    title: "复杂度回顾",
    description: `哈希表让每次找根 O(1)；每个节点创建一次、递归一次，总时间 O(n)。空间是哈希表 O(n) 加递归栈 O(h)：平衡树 O(log n)，斜树最坏 O(n)。如果不用哈希表而线性扫描中序，最坏会退化到 O(n²)。`,
    codeLines: { py: [13], js: [14] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "总结：下标 + 哈希把每层扫描省掉。"
  });

  push({
    title: "空间来源",
    description: `哈希表存 ${inorder.length} 个值到下标，占 O(n)；递归栈深度等于树高，最坏 ${inorder.length} 层。除此之外没有复制任何数组，这是下标写法比切片写法省空间的关键。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "哈希表", value: `${inorder.length} 项`, changed: false },
      { name: "递归栈", value: "O(h)", changed: false }
    ],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "总结：空间来自哈希表与调用栈。"
  });

  push({
    title: "一句话总结",
    description: `前序首元素定根，中序位置定左右大小；用四个下标描述区间，再用哈希表 O(1) 定位根，就能在线性时间重建唯一二叉树。本例最终根为 ${root ? root.val : "null"}。`,
    codeLines: { py: [12], js: [12] },
    variables: [{ name: "答案根", value: root ? String(root.val) : "null", changed: false }],
    visual: visual({ preLo: 0, preHi: preorder.length - 1, inLo: 0, inHi: inorder.length - 1, inIndex: index.get(preorder[0]) }),
    invariant: "总结：区间不重叠、不遗漏。"
  });

  return steps;
}

/* ---------------------- 对照场景：切片复制写法 ---------------------- */

function contrastGenerateSteps(data) {
  const preorder = data.preorder;
  const inorder = data.inorder;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    if (!/\d/.test(String(frame.description))) {
      const parts = (frame.variables || [])
        .filter((v) => /\d/.test(String(v.value)))
        .map((v) => `${v.name}=${v.value}`);
      frame.description += parts.length ? ` 本步数值：${parts.join("，")}。` : ` 本步是第 ${steps.length + 1} 步。`;
    }
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  let nextId = 0;
  let currentId = null;
  let quizPlaced = false;

  const visual = (root, panel) =>
    treeVisual(root, {
      stateOf: (node) => (node.id === currentId ? "active" : node.id < currentId ? "done" : "idle"),
      badgeOf: (node) => (node.id === currentId ? "新建" : ""),
      sidePanel: panel || []
    });

  push({
    title: `切片写法：前序 ${preorder.join(",")}，中序 ${inorder.join(",")}`,
    description: `同一道题也可以直接对数组切片：根是前序第一个，找到它在中的下标 mid，再递归 build(pre[1:mid+1], in[:mid]) 与 build(pre[mid+1:], in[mid+1:])。代码短，但每次切片都复制数组。`,
    codeLines: { py: [1], js: [1] },
    variables: [{ name: "节点数", value: String(preorder.length), changed: true }],
    visual: visual(null, [{ title: "写法", items: ["切片复制"] }]),
    invariant: "不变量：每个切片仍然是一棵完整子树的前序与中序。"
  });

  push({
    title: "切片写法的隐性成本",
    description: `每次递归都创建两个新数组，一个节点在每层祖先里都被复制一次。链状树深度 n，总复制量 1 + 2 + … + n，达到 O(n²) 时间与空间；节点少时看不出差别，规模大时非常明显。`,
    codeLines: { py: [7, 8], js: [6, 7] },
    variables: [
      { name: "每层复制", value: "O(子数组长度)", changed: true },
      { name: "最坏总计", value: "O(n²)", changed: true }
    ],
    visual: visual(null, [{ title: "对比", items: ["下标法 O(n)", "切片法 O(n²)"] }]),
    invariant: "不变量：每次切片长度之和等于当前子树大小。"
  });

  const build = (pre, ino, depth) => {
    if (steps.length >= MAX_STEPS) return null;
    if (pre.length === 0) {
      push({
        title: `空切片（深度 ${depth}）返回 null`,
        description: `前序切片为空，说明这一侧没有节点；中序切片也必为空，因为两者长度始终相等。`,
        codeLines: { py: [2, 3], js: [2] },
        variables: [{ name: "切片长度", value: "0", changed: true }],
        visual: visual(null, [{ title: "空切片", items: [`深度 ${depth}`] }]),
        invariant: "不变量：空切片对应空子树。"
      });
      return null;
    }
    const rootVal = pre[0];
    const mid = ino.indexOf(rootVal);
    push({
      title: `深度 ${depth}：根 ${rootVal}，mid = ${mid}`,
      description: `前序切片 [${pre.join(",")}]，中序切片 [${ino.join(",")}]；根 ${rootVal} 在中序的下标是 ${mid}，左边 ${mid} 个、右边 ${ino.length - mid - 1} 个。`,
      codeLines: { py: [4, 6], js: [3, 5] },
      variables: [
        { name: "根", value: String(rootVal), changed: true },
        { name: "mid", value: String(mid), changed: true },
        { name: "切片长度", value: String(pre.length), changed: true }
      ],
      visual: visual(null, [{ title: "当前切片", items: [`pre ${pre.length} 个`, `in ${ino.length} 个`] }]),
      invariant: "不变量：pre[0] 是当前切片子树的根。"
    });
    const node = { val: rootVal, left: null, right: null, id: nextId };
    nextId += 1;
    currentId = node.id;
    const createFrame = {
      title: `创建节点 ${rootVal}（编号 ${node.id}）`,
      description: `新建根节点 ${rootVal}；接下来的左递归会复制 pre[1:${mid + 1}] 与 in[0:${mid}]，右递归复制 pre[${mid + 1}:] 与 in[${mid + 1}:]。`,
      codeLines: { py: [5], js: [4] },
      variables: [{ name: "节点", value: String(rootVal), changed: true }],
      visual: visual(node, [{ title: "切片", items: [`左 ${mid} 个`, `右 ${ino.length - mid - 1} 个`] }]),
      invariant: "不变量：节点值与切片一致。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      createFrame.quizPrompt = {
        question: `根 ${rootVal} 在中序切片的下标是 ${mid}，左切片长度是多少？`,
        options: [`${mid} 个`, `${mid + 1} 个`, `${ino.length} 个`],
        answerIndex: 0,
        explanation: `中序切片中根左边有 ${mid} 个元素，因此左递归收到长度为 ${mid} 的子数组。`
      };
    }
    push(createFrame);
    node.left = build(pre.slice(1, mid + 1), ino.slice(0, mid), depth + 1);
    node.right = build(pre.slice(mid + 1), ino.slice(mid + 1), depth + 1);
    push({
      title: `返回 ${rootVal}：左 ${node.left ? node.left.val : "null"}，右 ${node.right ? node.right.val : "null"}`,
      description: `左右递归都完成，返回以 ${rootVal} 为根的子树；切片写法在每个节点都复制了子数组，这是它以空间换代码简洁的代价。`,
      codeLines: { py: [9], js: [8] },
      variables: [
        { name: "返回根", value: String(rootVal), changed: true },
        { name: "左孩子", value: node.left ? String(node.left.val) : "null", changed: true },
        { name: "右孩子", value: node.right ? String(node.right.val) : "null", changed: true }
      ],
      visual: visual(node, [{ title: "已完成", items: [`深度 ${depth}`] }]),
      invariant: "不变量：返回子树的遍历序列等于传入切片。"
    });
    return node;
  };

  const root = build(preorder.slice(), inorder.slice(), 0);

  push({
    title: `结果：${serializeTree(root)}`,
    description: `切片法建出的树与下标法完全相同；区别只在实现成本。理解它有助于在面试中说明“为什么要把数组切片换成下标区间”。`,
    codeLines: { py: [9], js: [8] },
    variables: [{ name: "根", value: root ? String(root.val) : "null", changed: true }],
    visual: visual(root, [{ title: "结论", items: ["同一棵树", "成本不同"] }]),
    invariant: "终止：所有切片递归完毕。"
  });

  push({
    title: "复杂度对比",
    description: `切片法最坏 O(n²) 时间与 O(n²) 的临时数组分配；下标 + 哈希法 O(n) 时间、O(n) 空间。面试里先写切片版说明思路，再优化成下标版，是很自然的递进。`,
    codeLines: { py: [7, 8], js: [6, 7] },
    variables: [
      { name: "切片法", value: "O(n²)", changed: false },
      { name: "下标法", value: "O(n)", changed: false }
    ],
    visual: visual(root, [{ title: "选择", items: ["大输入用下标法"] }]),
    invariant: "总结：避免每层复制。"
  });

  return steps;
}

/* -------------------------------- 代码 -------------------------------- */

const TRACE_CODE_PY = `def build_tree(preorder, inorder):
    index = {value: i for i, value in enumerate(inorder)}
    def build(pre_lo, pre_hi, in_lo, in_hi):
        if pre_lo > pre_hi:
            return None
        root_val = preorder[pre_lo]
        root = TreeNode(root_val)
        mid = index[root_val]
        left_size = mid - in_lo
        root.left = build(pre_lo + 1, pre_lo + left_size, in_lo, mid - 1)
        root.right = build(pre_lo + left_size + 1, pre_hi, mid + 1, in_hi)
        return root
    return build(0, len(preorder) - 1, 0, len(inorder) - 1)`;

const TRACE_CODE_JS = `function buildTree(preorder, inorder) {
  const index = new Map();
  inorder.forEach((value, i) => index.set(value, i));
  function build(preLo, preHi, inLo, inHi) {
    if (preLo > preHi) return null;
    const rootVal = preorder[preLo];
    const root = new TreeNode(rootVal);
    const mid = index.get(rootVal);
    const leftSize = mid - inLo;
    root.left = build(preLo + 1, preLo + leftSize, inLo, mid - 1);
    root.right = build(preLo + leftSize + 1, preHi, mid + 1, inHi);
    return root;
  }
  return build(0, preorder.length - 1, 0, inorder.length - 1);
}`;

const CONTRAST_CODE_PY = `def build_slice(preorder, inorder):
    if not preorder:
        return None
    root_val = preorder[0]
    root = TreeNode(root_val)
    mid = inorder.index(root_val)
    root.left = build_slice(preorder[1:mid + 1], inorder[:mid])
    root.right = build_slice(preorder[mid + 1:], inorder[mid + 1:])
    return root`;

const CONTRAST_CODE_JS = `function buildSlice(preorder, inorder) {
  if (preorder.length === 0) return null;
  const rootVal = preorder[0];
  const root = new TreeNode(rootVal);
  const mid = inorder.indexOf(rootVal);
  root.left = buildSlice(preorder.slice(1, mid + 1), inorder.slice(0, mid));
  root.right = buildSlice(preorder.slice(mid + 1), inorder.slice(mid + 1));
  return root;
}`;

/* ------------------------------ 题目数据 ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0105",
  number: 105,
  order: 47,
  title: "从前序与中序遍历序列构造二叉树",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["前序定根", "中序分割", "区间下标", "递归建树"],
  tags: ["二叉树", "递归", "构造"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "partition-search",
  secondaryVisualizers: ["tree"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0105",
  hrefHot: "problem.html?id=lc0105",
  dataFile: "hot100/data/lc0105.js",
  oneLiner: "前序首元素定根，中序位置定左右大小，再用四个下标递归切分。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一棵二叉树的前序遍历序列 preorder 与中序遍历序列 inorder，请重建这棵二叉树并返回根节点。题目保证所有节点值互不相同，因此答案唯一。</p><p>先回忆两种遍历：前序是“根 → 左 → 右”，中序是“左 → 根 → 右”。前序的第一个元素一定是整棵树的根；拿到根值后，在中序里找到它的位置 mid，mid 左边的元素全部属于左子树，右边的全部属于右子树，而且左右两段的长度可以直接数出来。</p><p>接着把前序也切成对应的两段：根后面的前 mid 个元素属于左子树，剩余属于右子树。对左右两段递归执行同样的步骤，直到区间为空。关键优化是用哈希表提前记录“值 → 中序下标”，避免每次线性查找，把最坏 O(n²) 降到 O(n)。</p>",
    examples: [
      {
        input: "preorder = [3,9,20,15,7], inorder = [9,3,15,20,7]",
        output: "[3,9,20,null,null,15,7]",
        explanation: "根 3；中序里 9 在左、15,20,7 在右；左子树根 9，右子树根 20，以此类推。"
      },
      {
        input: "preorder = [-1], inorder = [-1]",
        output: "[-1]",
        explanation: "只有一个节点，根就是 -1，左右都为空。"
      },
      {
        input: "preorder = [1,2,3], inorder = [3,2,1]",
        output: "[1,2,null,3]",
        explanation: "前序是右斜访问顺序，但中序逆序说明实际是左斜链：1 的左孩子 2，2 的左孩子 3。"
      }
    ],
    constraints: [
      "1 <= preorder.length <= 3000：规模可达三千，必须避免每层复制数组或线性查找根。",
      "inorder.length == preorder.length：两段必须等长，否则输入不合法。",
      "-3000 <= 节点值 <= 3000：值域只影响展示，不影响算法；动画为了可读性限制在更小规模。",
      "preorder 与 inorder 由同一棵树产生：节点集合相同，顺序不同。",
      "所有值互不相同：这是唯一性的关键，否则无法确定根属于哪一段。"
    ],
    terms: [
      "前序遍历：根 → 左 → 右，第一个元素是子树的根。",
      "中序遍历：左 → 根 → 右，根的位置把左右子树分开。",
      "区间四元组：preLo、preHi、inLo、inHi，描述当前子树在两段序列中的范围。",
      "哈希定位：用 Map 保存值到中序下标的映射，O(1) 找到根。"
    ]
  },

  hints: [
    "识别题型：给出两种遍历序列要求还原树结构，先抓住“前序第一个是根、中序位置分左右”这个性质。",
    "找不变量：每次递归的两个区间长度相等，且包含完全相同的节点集合；根在中序的位置一定落在当前中序区间内。",
    "选数据结构：用 Map 存中序的值到下标，递归参数只传四个下标，避免切片复制与线性 indexOf。"
  ],

  analogyHtml:
    "<p>生活类比：一队人按“队长在前、左队、右队”的顺序排队（前序），另一队人按“左队、队长、右队”的顺序排队（中序）。两队其实是同一批人，只是排列规则不同。</p><p>你走到前序队首，认出队长；再去中序队里找到他，站在他左边的人就是左队，右边的人就是右队。于是把两队各自切开，递归去认下一层的队长。哈希表就像一本花名册，翻一下就知道某人站在中序第几号位，不用每次都从头数。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每层切片 + indexOf</div><div class=\"compare-body\"><ul><li>递归时复制子数组，并在中序里线性查找根，单次 O(n)。</li><li>链状树上每层长度递减，总时间与总复制量都是 O(n²)。</li></ul><div class=\"compare-highlight\">冗余来源：同一批元素被反复复制、反复扫描。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：下标区间 + 哈希表</div><div class=\"compare-body\"><ul><li>预先建 Map，根定位 O(1)；递归只传四个整数下标。</li><li>每个节点创建一次，总时间 O(n)，空间 O(n) 哈希表加 O(h) 栈。</li></ul><div class=\"compare-highlight\">优化依据：中序下标只查一次并缓存，区间用视图而不是副本。</div></div></div>",

  insightHtml:
    "<p>状态定义：build(preLo, preHi, inLo, inHi) 负责用 preorder[preLo..preHi] 与 inorder[inLo..inHi] 构造一棵子树，并返回它的根。</p><p>关键转移：令 rootVal = preorder[preLo]，mid = index[rootVal]。中序中 [inLo, mid-1] 是左子树，[mid+1, inHi] 是右子树，左子树大小 leftSize = mid - inLo。</p><p>前序中根之后紧接着左子树，所以左前序区间是 [preLo+1, preLo+leftSize]，右前序区间是 [preLo+leftSize+1, preHi]。两个区间长度与对应中序区间严格相等。</p><p>为什么正确：每次分割都保持“同一子树的前序与中序包含相同集合”这一不变量；根唯一、分割唯一，递归到空区间时自然返回 null。所有节点恰好被创建一次，因此 O(n)。</p>",

  proofHtml:
    "<p>初始化：两个完整区间长度相等，且由同一棵树产生，不变量成立。</p><p>保持：取前序首元素作根，它必然属于当前中序区间；用 mid 分割后，左集合大小等于 mid - inLo，正好对应前序根后的同样多个元素。中序左段与前序左段包含同一批左子树节点，右段同理，因此对左右递归仍满足不变量。</p><p>终止：当 preLo > preHi 时区间为空，返回 null；此时所有节点都已挂到正确父节点上。由于每层分割互不重叠且覆盖全部节点，最终得到的树前序、中序都与输入一致，且由唯一性知它就是要重建的树。</p>",

  walkthroughHtml:
    "<ol><li>pre = [3,9,20,15,7]，in = [9,3,15,20,7]，根 3，mid = 1。</li><li>左子树大小 1：左 pre [9]，左 in [9]；右 pre [20,15,7]，右 in [15,20,7]。</li><li>左递归：根 9，mid = 0，左右都空，返回叶子 9。</li><li>右递归：根 20，mid = 1（在 [15,20,7] 中），左 in [15]，右 in [7]。</li><li>20 的左递归根 15，右递归根 7，都是叶子。</li><li>最终树：3 的左 9、右 20；20 的左 15、右 7。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "建哈希表 O(n)；每次递归 O(1) 完成查找与切分，共 n 个节点，总时间 O(n)。空间由哈希表 O(n) 与递归栈 O(h) 组成：平衡树 h = log n，斜树 h = n，因此最坏 O(n)。切片写法会在每层复制数组，最坏退化到 O(n²) 时间与空间。",
    prerequisites: ["二叉树遍历顺序", "递归区间划分", "哈希表"],
    signals: ["前序 + 中序", "重建二叉树", "根分割", "下标区间"]
  },

  figures: [
    {
      id: "fig-pre-in-split",
      title: "前序定根，中序分割",
      instruction: "点击前序根、左段、右段与中序根位、左段大小热点；切换“前序 / 中序”视角，拖动滑杆对比未分割与已分割。",
      caption: "根在中序的位置决定左右大小，前序按同样大小切分。",
      svgModes: [
        {
          id: "mode-pre",
          label: "前序：第一个是根",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前序序列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">preorder = [3, 9, 20, 15, 7]</text>
  <g data-hotspot="hs-pre-root" tabindex="0">
    <rect x="60" y="80" width="100" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="110" y="112" text-anchor="middle" font-size="16" fill="var(--text-primary)">3 根</text>
  </g>
  <g data-hotspot="hs-pre-left" tabindex="0">
    <rect x="180" y="80" width="100" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="230" y="112" text-anchor="middle" font-size="16" fill="var(--text-primary)">9 左</text>
  </g>
  <g data-hotspot="hs-pre-right" tabindex="0">
    <rect x="300" y="80" width="380" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="490" y="112" text-anchor="middle" font-size="15" fill="var(--text-primary)">20, 15, 7 右子树</text>
  </g>
  <g data-hotspot="hs-pre-order" tabindex="0">
    <rect x="60" y="180" width="620" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="209" text-anchor="middle" font-size="13" fill="var(--text-primary)">前序规则：根 → 左子树 → 右子树</text>
  </g>
  <g data-hotspot="hs-pre-size" tabindex="0">
    <rect x="60" y="252" width="620" height="48" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="370" y="281" text-anchor="middle" font-size="13" fill="var(--text-primary)">左子树大小必须与中序左侧元素数量一致</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pre-root",
              title: "前序首元素是根",
              detail:
                "前序先访问根，所以 preorder[0] = 3 一定是整棵树的根。递归到子树时同样成立：preorder[preLo] 就是该子树的根，这个性质是全部推导的起点。"
            },
            {
              id: "hs-pre-left",
              title: "根后紧接左子树",
              detail:
                "前序在根之后完整访问左子树，再访问右子树；因此 9 属于左子树。左子树到底有几个节点，不能凭感觉，要回到中序去数根左边有多少个元素。"
            },
            {
              id: "hs-pre-right",
              title: "剩余部分属于右子树",
              detail:
                "20、15、7 排在左子树之后，是右子树的先序序列。只要知道左子树大小，就能在前序里精确切出右段起点，不需要任何额外判断。"
            },
            {
              id: "hs-pre-order",
              title: "遍历规则",
              detail:
                "前序的“根 → 左 → 右”决定了根永远在段首；这与中序的“左 → 根 → 右”互补：一个给根的位置，一个给左右集合的边界，两者结合才能唯一还原树。"
            },
            {
              id: "hs-pre-size",
              title: "两段必须等长",
              detail:
                "切分后左前序长度等于左中序长度，右前序同理；如果不等，说明根位置或下标算错。调试建树题时，先打印四个下标和区间长度，往往立刻发现差一错误。"
            }
          ],
          beforeAfter: {
            beforeLabel: "未分割：一整段",
            afterLabel: "已分割：根 / 左 / 右",
            sliderLabel: "拖动滑杆查看前序切分",
            beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="未分割"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="120" text-anchor="middle" font-size="16" fill="var(--text-primary)">preorder = [3,9,20,15,7]</text><text x="380" y="170" text-anchor="middle" font-size="14" fill="var(--text-primary)">只知道根是 3</text><text x="380" y="220" text-anchor="middle" font-size="13" fill="var(--text-secondary)">还不知道左右各几个</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="已分割"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="100" text-anchor="middle" font-size="16" fill="var(--text-primary)">根 3 ｜ 左 [9] ｜ 右 [20,15,7]</text><text x="380" y="150" text-anchor="middle" font-size="14" fill="var(--text-primary)">左 1 个，右 3 个</text><text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-secondary)">切分来自中序根位 mid=1</text></svg>`
          }
        },
        {
          id: "mode-in",
          label: "中序：根位分左右",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序序列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">inorder = [9, 3, 15, 20, 7]</text>
  <g data-hotspot="hs-in-left" tabindex="0">
    <rect x="70" y="80" width="120" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="130" y="112" text-anchor="middle" font-size="15" fill="var(--text-primary)">9 左侧</text>
  </g>
  <g data-hotspot="hs-in-root" tabindex="0">
    <rect x="210" y="80" width="120" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="270" y="112" text-anchor="middle" font-size="15" fill="var(--text-primary)">3 根 mid=1</text>
  </g>
  <g data-hotspot="hs-in-right" tabindex="0">
    <rect x="350" y="80" width="340" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="520" y="112" text-anchor="middle" font-size="15" fill="var(--text-primary)">15, 20, 7 右侧</text>
  </g>
  <g data-hotspot="hs-in-count" tabindex="0">
    <rect x="70" y="180" width="620" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="209" text-anchor="middle" font-size="13" fill="var(--text-primary)">左子树大小 = mid - inLo = 1 - 0 = 1</text>
  </g>
  <g data-hotspot="hs-in-invariant" tabindex="0">
    <rect x="70" y="252" width="620" height="48" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="281" text-anchor="middle" font-size="13" fill="var(--text-primary)">中序左段与右段互不重叠，合起来去掉根正好覆盖区间</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-in-left",
              title: "根左侧全是左子树",
              detail:
                "中序先访问左子树再访问根，所以根 3 左边的 9 必定属于左子树。同理根右边的元素全部属于右子树，这条性质与值大小无关，不需要它是二叉搜索树。"
            },
            {
              id: "hs-in-root",
              title: "mid 是分割点",
              detail:
                "根 3 在中序的下标是 1，这就是分割点 mid。它同时告诉我们左子树大小 1、右子树大小 3；整个算法的切分都围绕这个下标展开。"
            },
            {
              id: "hs-in-right",
              title: "右段保持原顺序",
              detail:
                "右子树的中序是 15、20、7，顺序不能打乱；递归时直接把 [mid+1, inHi] 作为一个整体传下去，内部顺序由更深层递归继续处理。"
            },
            {
              id: "hs-in-count",
              title: "大小公式",
              detail:
                "左子树大小 = mid - inLo，右子树大小 = inHi - mid。用下标相减而不是重新数元素，既快又不容易差一；这是把切片写法改成下标写法的核心公式。"
            },
            {
              id: "hs-in-invariant",
              title: "区间不变量",
              detail:
                "任意时刻，当前中序区间与当前前序区间包含同一批节点且长度相等；左段加根加右段恰好覆盖整个区间。保持这个不变量，递归结果就一定正确。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "root", label: "当前根" },
        { name: "subtrees", label: "左右子树" }
      ]
    },
    {
      id: "fig-recursion-ranges",
      title: "递归区间：四个下标如何缩小",
      instruction: "点击 preLo、preHi、inLo、inHi 与左、右递归热点；切换“调用树 / 下标公式”视角，观察区间如何一分为三。",
      caption: "每个节点消耗一个前序位置，左右区间长度由中序决定。",
      svgModes: [
        {
          id: "mode-calltree",
          label: "调用树：根 3 分出两支",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归调用树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-call-root" tabindex="0">
    <rect x="280" y="60" width="200" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">build(0,4,0,4) 根 3</text>
  </g>
  <g data-hotspot="hs-call-left" tabindex="0">
    <rect x="80" y="170" width="240" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="200" y="202" text-anchor="middle" font-size="13" fill="var(--text-primary)">build(1,1,0,0) 根 9</text>
  </g>
  <g data-hotspot="hs-call-right" tabindex="0">
    <rect x="400" y="170" width="280" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="202" text-anchor="middle" font-size="13" fill="var(--text-primary)">build(2,4,2,4) 根 20</text>
  </g>
  <g data-hotspot="hs-call-empty" tabindex="0">
    <rect x="80" y="270" width="600" height="42" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">preLo &gt; preHi 时返回 null：空区间是递归出口</text>
  </g>
  <line x1="360" y1="112" x2="220" y2="170" stroke="var(--algo-active-border)" stroke-width="2"/>
  <line x1="400" y1="112" x2="520" y2="170" stroke="var(--algo-active-border)" stroke-width="2"/>
</svg>`,
          hotspots: [
            {
              id: "hs-call-root",
              title: "根调用",
              detail:
                "build(0,4,0,4) 表示前序下标 0 到 4、中序下标 0 到 4，共 5 个节点。根是 pre[0] = 3，中序位置 mid = 1，于是左子树 1 个、右子树 3 个；两边的区间长度相加再加一，正好等于 5。"
            },
            {
              id: "hs-call-left",
              title: "左递归",
              detail:
                "左前序 [1,1] 只有一个元素 9，左中序 [0,0] 也是 9；区间长度相等，根 9 的左右都为空，直接返回叶子。注意这里的下标是全局下标，不是从 0 开始的新数组。"
            },
            {
              id: "hs-call-right",
              title: "右递归",
              detail:
                "右前序 [2,4] 是 20、15、7，右中序 [2,4] 是 15、20、7；根 20 在右中序里 mid = 3，继续分成 15 与 7 两个叶子。每一层的两个区间始终等长，这是可以互相切分的前提。"
            },
            {
              id: "hs-call-empty",
              title: "空区间出口",
              detail:
                "当 preLo 大于 preHi，说明没有节点可建，返回 null。递归树里的空孩子都对应这样的空调用；忘记这个出口会越界访问 preorder。"
            }
          ]
        },
        {
          id: "mode-formula",
          label: "下标公式：切分三件事",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="下标公式">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-f-root" tabindex="0">
    <rect x="60" y="64" width="620" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">root = preorder[preLo]</text>
  </g>
  <g data-hotspot="hs-f-mid" tabindex="0">
    <rect x="60" y="128" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="157" text-anchor="middle" font-size="13" fill="var(--text-primary)">mid = index.get(root)，O(1) 定位</text>
  </g>
  <g data-hotspot="hs-f-size" tabindex="0">
    <rect x="60" y="192" width="620" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="221" text-anchor="middle" font-size="13" fill="var(--text-primary)">leftSize = mid - inLo</text>
  </g>
  <g data-hotspot="hs-f-left" tabindex="0">
    <rect x="60" y="256" width="300" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="210" y="279" text-anchor="middle" font-size="12" fill="var(--text-primary)">左：pre[preLo+1, preLo+leftSize]</text>
    <text x="210" y="297" text-anchor="middle" font-size="12" fill="var(--text-primary)">in[inLo, mid-1]</text>
  </g>
  <g data-hotspot="hs-f-right" tabindex="0">
    <rect x="390" y="256" width="290" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="535" y="279" text-anchor="middle" font-size="12" fill="var(--text-primary)">右：pre[preLo+leftSize+1, preHi]</text>
    <text x="535" y="297" text-anchor="middle" font-size="12" fill="var(--text-primary)">in[mid+1, inHi]</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-f-root",
              title: "根取值",
              detail:
                "根只依赖前序区间左端点 preLo，与中序无关；这也是为什么前序是“主导”，中序只负责提供分割位置。区间为空时不能取 pre[preLo]，所以必须先判断 preLo 是否大于 preHi。"
            },
            {
              id: "hs-f-mid",
              title: "哈希定位",
              detail:
                "index.get(root) 一次查表得到中序下标，平均 O(1)。若改用 inorder.indexOf(root)，每次要扫当前区间长度，链状树累计 1+2+…+n，退化为 O(n²)，这是最常见的性能坑。"
            },
            {
              id: "hs-f-size",
              title: "左大小",
              detail:
                "leftSize = mid - inLo 只用两个中序下标相减，不依赖前序。右大小则是 inHi - mid；两者相加再加一等于当前区间长度，可以写成断言做自检，快速发现差一错误。"
            },
            {
              id: "hs-f-left",
              title: "左区间",
              detail:
                "左前序从 preLo + 1 开始取 leftSize 个，左中序到 mid - 1 结束。两段长度都等于 leftSize，元素集合也完全相同；如果长度不同，递归就会错位，必须在切分时保持一致。"
            },
            {
              id: "hs-f-right",
              title: "右区间",
              detail:
                "右前序跳过根与左子树，起点为 preLo+leftSize+1；右中序从 mid+1 到 inHi。四个下标全部落在父区间内且不重叠，递归规模严格变小，必然终止。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "pre", label: "前序区间" },
        { name: "in", label: "中序区间" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-index-map",
      title: "主解法：下标区间 + 哈希表",
      kind: "trace",
      visualizerType: "partition-search",
      summary:
        "本场景用双序列分割图演示：上排前序、下排中序，当前区间与根位置高亮。每一帧给出 preLo、preHi、inLo、inHi、mid 与 leftSize 的具体数值，并说明左右区间如何由公式得到。",
      presets: [
        { label: "常规：左右都有", value: "3,9,20,15,7 | 9,3,15,20,7", explanation: "根 3 分割出左 1 个、右 3 个。" },
        { label: "边界：单节点", value: "-1 | -1", explanation: "根 -1 的左右区间都为空。" },
        { label: "反直觉：左斜链", value: "1,2,3 | 3,2,1", explanation: "每层左子树大小 1，右区间为空，递归深度等于节点数。" }
      ],
      inputHint: {
        hint: "输入“前序 | 中序”，例如：3,9,20,15,7 | 9,3,15,20,7",
        placeholder: "例如: 3,9,20,15,7 | 9,3,15,20,7",
        example: "3,9,20,15,7 | 9,3,15,20,7",
        limits: `每段 1~${MAX_NODES} 个互不相同的整数，两段长度相等且集合相同；空串、缺竖线、重复值、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "建立值到中序下标的映射。",
          "3": "四下标递归函数。",
          "4": "空区间出口。",
          "6": "前序首元素是根。",
          "7": "创建节点。",
          "8": "O(1) 查中序位置。",
          "9": "左子树大小。",
          "10": "递归左子树。",
          "11": "递归右子树。",
          "12": "返回子树根。",
          "13": "从完整区间开始。"
        },
        js: {
          "2": "Map 保存中序下标。",
          "3": "填充映射。",
          "4": "递归函数。",
          "5": "空区间返回 null。",
          "6": "根值。",
          "7": "创建节点。",
          "8": "查表得到 mid。",
          "9": "左大小。",
          "10": "左递归。",
          "11": "右递归。",
          "12": "返回根。",
          "14": "启动。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：当前前序区间与中序区间等长且节点集合相同；根在中序的位置把区间分成互不重叠的左右两段。",
      quizPromptCount: 1,
      ariaLabel: "构造二叉树动画舞台：前序与中序双序列、分割线与根候选高亮，公式条显示四个下标。"
    },
    {
      id: "scene-contrast-slice",
      title: "对照：切片复制写法",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "本场景实现直觉版：递归时直接传 preorder[1:mid+1] 等子数组。树面板逐帧显示新建节点，侧栏显示切片长度；动画会明确指出每层复制的隐性成本，最终对比 O(n²) 与 O(n)。",
      presets: [
        { label: "常规：左右都有", value: "3,9,20,15,7 | 9,3,15,20,7", explanation: "每层复制子数组，节点少时差异不明显。" },
        { label: "边界：单节点", value: "5 | 5", explanation: "只有一次切片，成本最小。" },
        { label: "反直觉：左斜链", value: "1,2,3,4 | 4,3,2,1", explanation: "每层只减少一个元素，总复制量接近平方级。" }
      ],
      inputHint: {
        hint: "输入“前序 | 中序”，例如：3,9,20,15,7 | 9,3,15,20,7",
        placeholder: "例如: 3,9,20,15,7 | 9,3,15,20,7",
        example: "3,9,20,15,7 | 9,3,15,20,7",
        limits: `每段 1~${MAX_NODES} 个互不相同的整数，两段等长且集合相同；非法输入返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空切片出口。",
          "4": "根是首元素。",
          "5": "创建节点。",
          "6": "线性查找 mid。",
          "7": "左切片递归。",
          "8": "右切片递归。",
          "9": "返回。"
        },
        js: {
          "2": "空数组返回 null。",
          "3": "根值。",
          "4": "创建节点。",
          "5": "indexOf 线性查找。",
          "6": "左切片。",
          "7": "右切片。",
          "8": "返回。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每个切片仍是一棵完整子树的前序与中序，长度相等且集合相同。",
      quizPromptCount: 1,
      ariaLabel: "切片写法动画舞台：树节点逐个创建，侧栏显示当前切片长度与复制成本。"
    }
  ],

  pitfalls: [
    {
      title: "前序切分长度算错",
      badHtml: "<p>错误做法：左前序写成 preorder[1:mid]。</p>",
      goodHtml: "<p>正确做法：左前序长度等于中序左侧元素数 mid - inLo。</p>",
      badCode: "root.left = build(preorder[1:mid], inorder[:mid])",
      goodCode: "left_size = mid - in_lo\nroot.left = build(pre_lo + 1, pre_lo + left_size, in_lo, mid - 1)",
      why: "mid 是中序的绝对下标，不是相对当前区间的长度；当前区间不一定从 0 开始，必须用 mid - inLo。"
    },
    {
      title: "每次线性查找根",
      badHtml: "<p>错误做法：在递归里反复 inorder.index(root)。</p>",
      goodHtml: "<p>正确做法：先建一次哈希表，之后 O(1) 查询。</p>",
      badCode: "mid = inorder.index(root_val)",
      goodCode: "index = {v: i for i, v in enumerate(inorder)}\nmid = index[root_val]",
      why: "链状树每层扫描长度递减，总代价 1+2+…+n = O(n²)，大输入会超时。"
    },
    {
      title: "忘记空区间出口",
      badHtml: "<p>错误做法：只判断区间长度等于 1，忽略空区间。</p>",
      goodHtml: "<p>正确做法：preLo > preHi 时立刻返回 null。</p>",
      badCode: "root_val = preorder[pre_lo]\n# 区间可能已经为空，越界",
      goodCode: "if pre_lo > pre_hi:\n    return None\nroot_val = preorder[pre_lo]",
      why: "叶子节点的孩子区间为空；不先返回就会越界访问前序数组，或在树上挂出多余节点。"
    }
  ],

  interview: [
    {
      question: "为什么前序 + 中序能唯一确定二叉树，而前序 + 后序不能？",
      answer:
        "前序提供根，中序提供根的位置，从而把左右集合分开，递归唯一。前序 + 后序只能确定根，却无法区分“左子树为空、右子树非空”和反过来的情况，所以可能有多棵树。中序的“根在中间”是唯一切分的关键。",
      followUp: "中序 + 后序如何建树？"
    },
    {
      question: "如果值可能重复，算法需要怎样修改？",
      answer:
        "不能再用简单的值到下标映射。可以把中序元素与下标一起入队，匹配根时按出现顺序配对；或者把节点值加上唯一编号。重复值会破坏唯一性，通常题目会额外规定匹配规则，否则答案不唯一。",
      followUp: "重复值下如何保证左右子树划分仍有意义？"
    },
    {
      question: "如何避免递归过深导致栈溢出？",
      answer:
        "可以显式用栈模拟递归：每次压入一个区间任务与父节点、左右标记，弹出时创建节点并挂到父节点。空间仍是 O(h)，但栈在堆上。也可以先建树再迭代遍历验证。",
      followUp: "迭代建树时如何知道当前节点该挂 left 还是 right？"
    }
  ],

  quiz: [
    {
      question: "前序序列的第一个元素是什么？",
      options: ["整棵树的根", "最左叶子", "最大节点"],
      answerIndex: 0,
      explanation: "前序是根 → 左 → 右，所以首元素必为根。"
    },
    {
      question: "根在中序中的位置 mid 能确定什么？",
      options: ["左子树节点数", "树的深度", "右子树的最大值"],
      answerIndex: 0,
      explanation: "中序左侧元素全部属于左子树，数量就是 mid - inLo。"
    },
    {
      question: "用哈希表存中序下标后，时间复杂度是？",
      options: ["O(n)", "O(n log n)", "O(n²)"],
      answerIndex: 0,
      explanation: "每个节点创建一次，查表 O(1)，总共线性。"
    },
    {
      question: "切片写法最坏为什么是 O(n²)？",
      options: ["每层都复制子数组", "树不平衡导致查找变慢", "哈希冲突"],
      answerIndex: 0,
      explanation: "链状树每层复制长度接近 n 的数组，累计 1+2+…+n。"
    }
  ],

  relatedProblems: [
    { id: "lc0108", reason: "同样利用“区间 + 根”递归建树，只是输入换成有序数组。" },
    { id: "lc0098", reason: "建树后可用中序有序性质验证 BST；两题都围绕中序展开。" },
    { id: "lc0236", reason: "同为二叉树递归返回结构题，可对比返回节点与返回状态的差异。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
