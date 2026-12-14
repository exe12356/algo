/* ==========================================================================
   hot100/data/lc0437.js — LeetCode 437：路径总和 III（中等，二叉树/前缀和）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 15;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;
const MIN_TARGET = -1000000;
const MAX_TARGET = 1000000;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析“层序数组 | target=数字”，例如 "10,5,-3,3,2,null,11 | target=8"。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“层序数组 | target=数字”，例如：10,5,-3,3,2,null,11 | target=8" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写层序数组并用竖线附上目标和。" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置。` };
    }
    const pieces = text.replace(/，/g, ",").split(/[|;]/);
    if (pieces.length !== 2) {
      return { ok: false, error: "需要两段：层序数组 | target=数字。" };
    }
    const targetMatch = pieces[1].trim().match(/^(?:target\s*=\s*)?(-?\d+)$/i);
    if (!targetMatch) {
      return { ok: false, error: `目标和“${pieces[1].trim()}”非法，请写 target=整数。` };
    }
    const target = Number(targetMatch[1]);
    if (target < MIN_TARGET || target > MAX_TARGET) {
      return { ok: false, error: `目标和 ${target} 超出 ${MIN_TARGET}~${MAX_TARGET}。` };
    }
    const body = pieces[0].trim().replace(/^\[/, "").replace(/\]$/, "");
    if (body === "") {
      return { ok: false, error: "树数组为空，请至少输入一个根节点值。" };
    }
    const parts = body.split(",");
    const values = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号）。" };
      }
      if (/^(null|none|#)$/i.test(token)) {
        values.push(null);
      } else if (/^-?\d+$/.test(token)) {
        const num = Number(token);
        if (num < MIN_VALUE || num > MAX_VALUE) {
          return { ok: false, error: `节点值 ${num} 超出 ${MIN_VALUE}~${MAX_VALUE}。` };
        }
        values.push(num);
      } else {
        return { ok: false, error: `“${token}” 不是合法整数或 null。` };
      }
    }
    if (values.length > MAX_NODES) {
      return { ok: false, error: `数组长度 ${values.length} 超过动画上限 ${MAX_NODES}。` };
    }
    if (values[0] === null) {
      return { ok: false, error: "根节点不能是 null。" };
    }
    const built = buildTree(values);
    if (!built.ok) return built;
    return { ok: true, data: { root: built.data.root, count: built.data.count, target, values: values.slice() } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“层序数组 | target=数字”书写。" };
  }
}

function buildTree(values) {
  const root = { val: values[0], left: null, right: null, id: 0 };
  const queue = [root];
  let index = 1;
  let nextId = 1;
  while (index < values.length && queue.length > 0) {
    const node = queue.shift();
    if (index < values.length) {
      const leftValue = values[index];
      index += 1;
      if (leftValue !== null) {
        node.left = { val: leftValue, left: null, right: null, id: nextId };
        nextId += 1;
        queue.push(node.left);
      }
    }
    if (index < values.length) {
      const rightValue = values[index];
      index += 1;
      if (rightValue !== null) {
        node.right = { val: rightValue, left: null, right: null, id: nextId };
        nextId += 1;
        queue.push(node.right);
      }
    }
  }
  if (index < values.length) {
    return { ok: false, error: "层序数组末尾还有节点没有父节点可挂载，请检查 null 的位置。" };
  }
  return { ok: true, data: { root, count: nextId } };
}

function treeVisual(root, options) {
  const opts = options || {};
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

function mapItems(prefixMap) {
  const items = [];
  prefixMap.forEach((count, key) => {
    items.push(`${key}:${count}`);
  });
  return items.slice(0, 12);
}

/* --------------------- 主场景：前缀和 + 回滚 --------------------- */

function traceGenerateSteps(data) {
  const root = data.root;
  const target = data.target;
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

  const prefix = new Map();
  prefix.set(0, 1);
  const path = [];
  let count = 0;
  let curSum = 0;
  let currentNode = null;
  let quizPlaced = false;
  const pathIds = new Set();

  const visual = (panel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (currentNode && node.id === currentNode.id) return "active";
        if (pathIds.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => (pathIds.has(node.id) ? "路径" : ""),
      sidePanel: panel || [
        { title: "cur（当前前缀和）", items: [String(curSum)] },
        { title: "path（根到当前）", items: path.length ? [path.join(" → ")] : ["（空）"] },
        { title: "prefix 计数", items: mapItems(prefix) },
        { title: "count（答案）", items: [String(count)] }
      ]
    });

  push({
    title: `读入树与目标和 target = ${target}`,
    description: `路径必须从祖先往下走，方向固定，不能拐弯。节点值可能为负，所以路径和不是单调的，滑动窗口不能用；需要记录“根到当前节点的前缀和”。`,
    codeLines: { py: [1], js: [1] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "节点数", value: String(data.count), changed: true }
    ],
    visual: visual(),
    invariant: "不变量：任意向下路径的和等于两个前缀和之差。"
  });

  push({
    title: "前缀和恒等式",
    description: `设 cur 为根到当前节点的和，若某个祖先处的前缀和为 old，则这段祖先→当前的路径和 = cur - old。要让路径和等于 ${target}，只需找 old = cur - ${target} 出现过几次。`,
    codeLines: { py: [9], js: [7] },
    variables: [
      { name: "cur", value: "0", changed: true },
      { name: "需要的前缀", value: String(0 - target), changed: true }
    ],
    visual: visual(),
    invariant: "不变量：prefix 记录当前路径上每个前缀和出现的次数。"
  });

  push({
    title: "为什么初始 prefix = {0: 1}",
    description: `空路径的前缀和是 0，计数为 1。它的作用是让“从根开始的路径”也能被算到：当 cur 正好等于 ${target} 时，cur - target = 0 命中这次初始计数。少了它就会漏掉根路径。`,
    codeLines: { py: [2], js: [2] },
    variables: [{ name: "prefix[0]", value: "1", changed: true }],
    visual: visual(),
    invariant: "不变量：0 始终代表根之上的空前缀。"
  });

  push({
    title: "回滚是正确性的关键",
    description: `DFS 离开节点时必须把当前前缀和的计数减 1，否则兄弟子树的路径会错误地“借用”另一条分支的前缀。进入时加一、离开时减一，prefix 始终只反映当前根到节点的路径。`,
    codeLines: { py: [10, 13], js: [8, 11] },
    variables: [{ name: "原则", value: "进加一出减一", changed: true }],
    visual: visual(),
    invariant: "不变量：prefix 只包含当前路径上的前缀和。"
  });

  const dfs = (node, sum) => {
    if (!node || steps.length >= MAX_STEPS) return;
    currentNode = node;
    pathIds.add(node.id);
    curSum = sum + node.val;
    path.push(node.val);
    push({
      title: `进入节点 ${node.val}：cur = ${sum} + ${node.val} = ${curSum}`,
      description: `把当前节点值累加进前缀和，cur 从 ${sum} 变成 ${curSum}；路径变为 [${path.join(", ")}]。接下来要在 prefix 里查有多少个前缀等于 cur - target = ${curSum - target}。`,
      codeLines: { py: [8], js: [6] },
      variables: [
        { name: "节点", value: String(node.val), changed: true },
        { name: "cur", value: String(curSum), changed: true },
        { name: "需要", value: String(curSum - target), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：cur 是根到当前节点的路径和。"
    });

    const need = curSum - target;
    const old = prefix.get(need) || 0;
    count += old;
    const hitFrame = {
      title: `查 prefix[${need}] = ${old}：count 变为 ${count}`,
      description: `在根到当前节点的路径上，前缀和等于 ${need} 的位置有 ${old} 个；每一处到 ${node.val} 的路径和都正好是 ${target}，所以答案增加 ${old}。当前路径和 cur = ${curSum}。`,
      codeLines: { py: [9], js: [7] },
      variables: [
        { name: "need", value: String(need), changed: true },
        { name: "命中数", value: String(old), changed: true },
        { name: "count", value: String(count), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：count 是已访问节点中合法路径的总数。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      hitFrame.quizPrompt = {
        question: `cur = ${curSum}，target = ${target}，为什么要找前缀 ${need}？`,
        options: [`因为 ${curSum} - ${need} = ${target}`, `因为 ${need} 是节点值`, "因为树的深度等于它"],
        answerIndex: 0,
        explanation: `路径和 = cur - old；令它等于 target，就得到 old = cur - target = ${need}。`
      };
    }
    push(hitFrame);

    prefix.set(curSum, (prefix.get(curSum) || 0) + 1);
    push({
      title: `prefix[${curSum}] 加一：变为 ${prefix.get(curSum)}`,
      description: `把当前前缀和登记进表，供后代查询。相同前缀和可能出现多次（尤其有 0 或相反数时），所以存的是计数而不是布尔值。`,
      codeLines: { py: [10], js: [8] },
      variables: [
        { name: "prefix 键", value: String(curSum), changed: true },
        { name: "计数", value: String(prefix.get(curSum)), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：表中包含当前路径的全部前缀和。"
    });

    if (node.left) {
      push({
        title: `递归左孩子 ${node.left.val}`,
        description: `带着 cur = ${curSum} 进入左子树 ${node.left.val}；左子树里的路径可以以当前节点为祖先，因此当前前缀必须保留在表中。`,
        codeLines: { py: [11], js: [9] },
        variables: [{ name: "转向", value: `左 ${node.left.val}`, changed: true }],
        visual: visual(),
        invariant: "不变量：向下递归时 prefix 只增不减。"
      });
      dfs(node.left, curSum);
    } else {
      push({
        title: `节点 ${node.val} 没有左孩子`,
        description: `左子树为空，跳过；当前前缀和 ${curSum} 仍留在表中，供右子树与后续祖先的其他分支使用。`,
        codeLines: { py: [11], js: [9] },
        variables: [{ name: "左孩子", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：空子树不改变 prefix。"
      });
    }

    if (node.right) {
      push({
        title: `递归右孩子 ${node.right.val}`,
        description: `右子树同样带着 cur = ${curSum}；注意左子树返回后已经回滚，所以右子树看到的 prefix 仍然只有当前路径上的前缀。`,
        codeLines: { py: [12], js: [10] },
        variables: [{ name: "转向", value: `右 ${node.right.val}`, changed: true }],
        visual: visual(),
        invariant: "不变量：兄弟子树之间不共享前缀计数。"
      });
      dfs(node.right, curSum);
    } else {
      push({
        title: `节点 ${node.val} 没有右孩子`,
        description: `右子树为空，跳过；接下来回滚当前前缀和，返回父节点。`,
        codeLines: { py: [12], js: [10] },
        variables: [{ name: "右孩子", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：空子树不改变 prefix。"
      });
    }

    prefix.set(curSum, prefix.get(curSum) - 1);
    path.pop();
    pathIds.delete(node.id);
    push({
      title: `回滚：prefix[${curSum}] 减为 ${prefix.get(curSum)}，路径回到 [${path.join(", ")}]`,
      description: `离开节点 ${node.val} 前把它造成的前缀影响撤销：计数减一，路径弹出。这样父节点的兄弟分支不会看到这条路径，count 也不会被重复计算。`,
      codeLines: { py: [13], js: [11] },
      variables: [
        { name: "回滚键", value: String(curSum), changed: true },
        { name: "剩余计数", value: String(prefix.get(curSum)), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：回滚后 prefix 对应父节点路径。"
    });
    currentNode = null;
  };

  dfs(root, 0);

  push({
    title: `最终答案 count = ${count}`,
    description: `遍历完整棵树后，count 累计了所有满足路径和为 ${target} 的向下路径。由于每个节点进入、离开各一次，每条合法路径恰好在它的终点节点被计入。`,
    codeLines: { py: [15], js: [14] },
    variables: [
      { name: "count", value: String(count), changed: true },
      { name: "target", value: String(target), changed: false }
    ],
    visual: visual(),
    invariant: "终止：整棵树访问完毕，答案确定。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点进入、离开各一次，每次 O(1) 哈希操作，总时间 O(n)；prefix 最多保存当前路径 O(h) 个键，加上递归栈 O(h)。平衡树 O(log n) 空间，斜树最坏 O(n)。`,
    codeLines: { py: [15], js: [14] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：一次 DFS 替代每个起点重新求和。"
  });

  push({
    title: "空间来自哪里",
    description: `额外空间是 prefix 哈希表与递归栈，两者都与树高同阶：路径上最多 h 个不同前缀和；斜树 h = n，平衡树 h = log n。没有保存整棵树的所有路径。`,
    codeLines: { py: [2], js: [2] },
    variables: [{ name: "空间", value: "O(h)", changed: false }],
    visual: visual(),
    invariant: "总结：只保留当前路径。"
  });

  push({
    title: "为什么不是滑动窗口",
    description: `节点值可能为负，路径和随深度不单调；窗口左端无法根据和的大小决定收缩。前缀和计数不依赖单调性，所以能处理负数与零。`,
    codeLines: { py: [9], js: [7] },
    variables: [{ name: "负数", value: "允许", changed: false }],
    visual: visual(),
    invariant: "总结：非单调问题用哈希计数。"
  });

  push({
    title: "一句话总结",
    description: `路径和 = cur - old，所以只需数 old = cur - ${target} 出现过几次；进入加一、离开减一，答案 ${count} 就自然累加出来。`,
    codeLines: { py: [13], js: [11] },
    variables: [{ name: "答案", value: String(count), changed: false }],
    visual: visual(),
    invariant: "总结：前缀和 + 回滚。"
  });

  return steps;
}

/* --------------------- 对照场景：暴力双递归 --------------------- */

function chartVisual(points, series, hitIndex, note) {
  const payload = {
    type: "line-chart",
    points: points.map((point, index) => ({
      x: index,
      label: point.label,
      value: point.value,
      state: index === hitIndex ? "swap" : index === points.length - 1 ? "active" : "idle",
      role: index === hitIndex ? "hit" : ""
    })),
    series,
    axis: { xLabel: "沿当前起点的访问顺序", yLabel: "路径累加和", xMin: 0, xMax: Math.max(2, points.length - 1) }
  };
  if (note) {
    payload.annotations = [{ x: Math.max(0, hitIndex === null ? points.length - 1 : hitIndex), y: points.length ? points[points.length - 1].value : 0, text: note }];
  }
  return payload;
}

function contrastGenerateSteps(data) {
  const root = data.root;
  const target = data.target;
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
  let count = 0;
  let quizPlaced = false;

  push({
    title: `暴力思路：枚举每个起点，再向下累加（target = ${target}）`,
    description: `对每个节点作为路径起点，沿它的子树向下走，边走边累加；一旦累加和等于 ${target} 就计数。节点值可能为负，所以不能提前停止，必须把整棵子树走完。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "count", value: "0", changed: true }
    ],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, "开始枚举"),
    invariant: "不变量：每次 dfs_from 只统计以该起点出发的路径。"
  });

  push({
    title: "复杂度预判：O(n²)",
    description: `每个起点都要遍历它的整棵子树，链状树总访问量 1 + 2 + … + n；即使平衡树，平均也接近 n log n。相比之下前缀和只需一次 DFS。`,
    codeLines: { py: [15], js: [12] },
    variables: [
      { name: "最坏时间", value: "O(n²)", changed: true },
      { name: "前缀和时间", value: "O(n)", changed: false }
    ],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, "暴力预览"),
    invariant: "不变量：每个起点独立重算。"
  });

  const dfsFrom = (node, acc, points, values, startVal) => {
    if (!node || steps.length >= MAX_STEPS) return;
    const next = acc + node.val;
    points.push({ label: `${node.val}`, value: next });
    values.push(next);
    const hit = next === target;
    if (hit) count += 1;
    const frame = {
      title: `起点 ${startVal}：到节点 ${node.val}，路径和 = ${next}${hit ? `，命中 target` : ""}`,
      description: `从起点 ${startVal} 一路向下累加，当前路径和是 ${next}；${hit ? `正好等于 ${target}，count 加一变为 ${count}。` : `不等于 ${target}，继续向孩子累加。`} 注意负数可能让它再次回到目标值。`,
      codeLines: { py: [7, 8, 9], js: [5, 6] },
      variables: [
        { name: "起点", value: String(startVal), changed: false },
        { name: "路径和", value: String(next), changed: true },
        { name: "count", value: String(count), changed: hit }
      ],
      visual: chartVisual(points.slice(), [{ name: "路径和", values: values.slice(), colorToken: "accent" }], hit ? points.length - 1 : null, hit ? `命中 ${target}` : `当前 ${next}`),
      invariant: "不变量：路径始终从固定起点向下，不拐弯。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      frame.quizPrompt = {
        question: `起点 ${startVal} 的路径和现在是 ${next}，为什么不能因为不等于目标就停止？`,
        options: ["节点值可能为负，后面可能重新等于目标", "因为 target 一定在叶子", "因为树是平衡的"],
        answerIndex: 0,
        explanation: "和不是单调的，负数会让累加和下降或回升；必须把所有向下路径走完才能保证不漏。"
      };
    }
    push(frame);
    dfsFrom(node.left, next, points, values, startVal);
    dfsFrom(node.right, next, points, values, startVal);
  };

  const start = (node) => {
    if (!node || steps.length >= MAX_STEPS) return;
    push({
      title: `以 ${node.val} 为起点，清零重新累加`,
      description: `换起点时必须把累加和重置为 0，再进入 dfs_from。不同起点之间的路径互不共享，这正是暴力法重复计算的地方：同一棵子树会被多个祖先起点反复遍历。`,
      codeLines: { py: [15], js: [12] },
      variables: [
        { name: "起点", value: String(node.val), changed: true },
        { name: "acc", value: "0", changed: true }
      ],
      visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, `起点 ${node.val}`),
      invariant: "不变量：每个起点独立统计。"
    });
    dfsFrom(node, 0, [], [], node.val);
    start(node.left);
    start(node.right);
  };

  start(root);

  push({
    title: `暴力完成：count = ${count}`,
    description: `枚举完所有起点与所有向下路径，得到与主场景相同的答案 ${count}；区别是这里做了大量重复累加，而前缀和法每个节点只访问一次。`,
    codeLines: { py: [19], js: [17] },
    variables: [
      { name: "count", value: String(count), changed: true },
      { name: "target", value: String(target), changed: false }
    ],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, `答案 ${count}`),
    invariant: "终止：所有起点与路径都枚举完毕。"
  });

  push({
    title: "对照总结",
    description: `暴力法直观但 O(n²)；前缀和法用哈希表记录路径前缀，一次 DFS 完成，O(n)。当节点值为负时，暴力法的“不能提前停止”也说明滑动窗口不可行。`,
    codeLines: { py: [19], js: [17] },
    variables: [
      { name: "暴力", value: "O(n²)", changed: false },
      { name: "前缀和", value: "O(n)", changed: false }
    ],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, "选择前缀和"),
    invariant: "总结：重复子路径用前缀计数消除。"
  });

  push({
    title: "空间对比",
    description: `暴力法只用了累加变量，额外空间 O(h) 递归栈；前缀和法多一张哈希表，也是 O(h)。两者空间同阶，但时间从 O(n²) 降到 O(n)，这是典型的“用常数空间换数量级时间”。`,
    codeLines: { py: [19], js: [17] },
    variables: [
      { name: "暴力空间", value: "O(h)", changed: false },
      { name: "前缀和空间", value: "O(h)", changed: false }
    ],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, "空间相同"),
    invariant: "总结：空间同阶，时间更优。"
  });

  push({
    title: "什么时候仍选暴力",
    description: `如果需要返回每条具体路径的列表，而不是只计数，暴力枚举更容易直接收集路径；前缀和法要额外记录祖先节点。面试中先说暴力，再说前缀和优化，是清晰的表达顺序。`,
    codeLines: { py: [15], js: [12] },
    variables: [{ name: "取舍", value: "计数用前缀和", changed: false }],
    visual: chartVisual([], [{ name: "路径和", values: [], colorToken: "accent" }], null, "按需求选择"),
    invariant: "总结：先明确输出，再选算法。"
  });

  return steps;
}

/* -------------------------------- 代码 -------------------------------- */

const TRACE_CODE_PY = `def path_sum(root, target):
    prefix = {0: 1}
    count = 0
    def dfs(node, cur):
        nonlocal count
        if not node:
            return
        cur += node.val
        count += prefix.get(cur - target, 0)
        prefix[cur] = prefix.get(cur, 0) + 1
        dfs(node.left, cur)
        dfs(node.right, cur)
        prefix[cur] -= 1
    dfs(root, 0)
    return count`;

const TRACE_CODE_JS = `function pathSum(root, target) {
  const prefix = new Map([[0, 1]]);
  let count = 0;
  function dfs(node, cur) {
    if (!node) return;
    cur += node.val;
    count += prefix.get(cur - target) || 0;
    prefix.set(cur, (prefix.get(cur) || 0) + 1);
    dfs(node.left, cur);
    dfs(node.right, cur);
    prefix.set(cur, prefix.get(cur) - 1);
  }
  dfs(root, 0);
  return count;
}`;

const CONTRAST_CODE_PY = `def path_sum_brute(root, target):
    count = 0
    def dfs_from(node, acc):
        nonlocal count
        if not node:
            return
        acc += node.val
        if acc == target:
            count += 1
        dfs_from(node.left, acc)
        dfs_from(node.right, acc)
    def start(node):
        if not node:
            return
        dfs_from(node, 0)
        start(node.left)
        start(node.right)
    start(root)
    return count`;

const CONTRAST_CODE_JS = `function pathSumBrute(root, target) {
  let count = 0;
  function dfsFrom(node, acc) {
    if (!node) return;
    acc += node.val;
    if (acc === target) count += 1;
    dfsFrom(node.left, acc);
    dfsFrom(node.right, acc);
  }
  function start(node) {
    if (!node) return;
    dfsFrom(node, 0);
    start(node.left);
    start(node.right);
  }
  start(root);
  return count;
}`;

/* ------------------------------ 题目数据 ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0437",
  number: 437,
  order: 48,
  title: "路径总和 III",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["路径和为目标", "前缀和差值", "祖先回滚", "暴力起点"],
  tags: ["二叉树", "前缀和", "哈希表"],
  relatedTopicIds: ["09-binary-tree", "06-hash-table"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["hash-map", "line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0437",
  hrefHot: "problem.html?id=lc0437",
  dataFile: "hot100/data/lc0437.js",
  oneLiner: "路径和等于两个前缀和之差：数一数 cur - target 在祖先路径上出现过几次。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一棵二叉树的根 root 和一个整数 targetSum，统计树中有多少条“向下路径”的节点值之和等于 targetSum。路径不要求从根开始，也不要求在叶子结束，但必须沿着父子方向一路向下，不能拐弯、不能分叉。</p><p>最直接的想法是枚举每个节点作为起点，再向下累加，复杂度 O(n²)。更快的做法基于前缀和：从根到当前节点的路径和记为 cur，从根到某个祖先的路径和记为 old，那么“祖先的孩子 → 当前节点”这段路径的和就是 cur - old。要让这段和等于 targetSum，只需 old = cur - targetSum。</p><p>因此用哈希表记录当前根到节点的路径上，每个前缀和出现了多少次。进入节点时查表并累加答案，把当前前缀和加一；离开节点时减一，保证表里始终只有当前路径。节点值可以为负，所以和并不单调，滑动窗口会失效，而前缀和计数不受影响。</p>",
    examples: [
      {
        input: "root = [10,5,-3,3,2,null,11,3,-2,null,1], targetSum = 8",
        output: "3",
        explanation: "三条路径：5→3、5→2→1、-3→11，和都是 8。"
      },
      {
        input: "root = [5,4,8,11,null,13,4,7,2,null,null,5,1], targetSum = 22",
        output: "3",
        explanation: "经典示例：根 5 的路径 5→4→11→2 与 5→8→4→5，以及 4→11→7 等组合。"
      },
      {
        input: "root = [1], targetSum = 1",
        output: "1",
        explanation: "单个节点本身构成一条路径。"
      },
      {
        input: "root = [1], targetSum = 2",
        output: "0",
        explanation: "没有路径的和等于 2。"
      }
    ],
    constraints: [
      "节点数在 [0, 1000] 范围内：规模支持 O(n²) 勉强通过，但面试通常要求 O(n)。",
      "-10^9 <= 节点值 <= 10^9：值可能为负，路径和不再单调，不能用滑动窗口。",
      "-1000 <= targetSum <= 1000：目标值范围不影响算法，只影响哈希键。",
      "路径必须向下：不能从孩子回到父节点，也不能横跨兄弟子树。",
      "路径长度至少为 1：单个节点也算一条路径。",
      "答案可能超过 32 位整数：计数用 64 位或大整数。"
    ],
    terms: [
      "前缀和 cur：根到当前节点的所有节点值之和。",
      "路径和：cur 减去某个祖先前缀 old，对应祖先下方到当前的一段。",
      "prefix 哈希表：当前路径上每个前缀和出现的次数。",
      "回滚：离开节点时把当前前缀计数减一，恢复父路径状态。"
    ]
  },

  hints: [
    "识别题型：统计“向下路径和等于目标”的数量，且节点值有负数，优先想到前缀和而不是滑动窗口。",
    "找不变量：任意时刻 prefix 只记录根到当前节点路径上的前缀和计数；路径和 = cur - old。",
    "选数据结构：哈希表存“前缀和 → 次数”，初始 {0:1} 处理从根开始的路径；DFS 进入加一、离开减一。"
  ],

  analogyHtml:
    "<p>生活类比：你在爬山，每经过一个路标就把海拔累加起来，并把“到目前为止的总海拔”记在小本子上。想知道从某个祖先到现在的爬升是多少，只要用现在的总海拔减去当时的海拔。目标爬升固定时，就翻小本子看“当时的海拔”出现过几次。</p><p>下山返回时必须把这一页划掉，否则另一条山路的记录会混进来，把不属于当前路线的差值也算进去。小本子就是哈希表，划掉就是回滚。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个起点重新向下累加</div><div class=\"compare-body\"><ul><li>对每个节点调用一次 dfs_from，沿子树累加并判断是否等于 target。</li><li>链状树总访问量 1+2+…+n = O(n²)，同一段路径被多个祖先重复计算。</li></ul><div class=\"compare-highlight\">冗余来源：不同起点共享大量相同后缀。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前缀和 + 哈希计数</div><div class=\"compare-body\"><ul><li>一次 DFS，进入节点时查 cur - target 的次数，离开时回滚。</li><li>时间 O(n)，空间 O(h) 哈希表加递归栈。</li></ul><div class=\"compare-highlight\">优化依据：路径和 = 两个前缀之差，重复后缀被前缀计数一次搞定。</div></div></div>",

  insightHtml:
    "<p>状态定义：dfs(node, cur) 表示正在访问 node，父路径的前缀和是 cur；prefix 保存当前路径（不含 node）上各前缀和的次数。</p><p>转移：newCur = cur + node.val；answer += prefix[newCur - target]；prefix[newCur] += 1；递归左右；prefix[newCur] -= 1。</p><p>为什么正确：任何以 node 结尾的向下路径都唯一对应一个祖先（或空前缀）到 node 的段，其和等于 newCur 减去该祖先前缀。哈希表按次数统计所有可能祖先，所以每条路径恰好被计一次。</p><p>为什么必须回滚：prefix 是“当前路径”的局部状态；不回滚会让兄弟子树的路径错误地匹配到另一条分支的前缀，答案偏大。进入加一、离开减一是 DFS 回溯的标准写法。</p>",

  proofHtml:
    "<p>初始化：prefix = {0: 1}，代表根之上的空前缀；count = 0，尚未访问任何节点。</p><p>保持：进入 node 时，prefix 恰好记录根到父节点的所有前缀和及其出现次数。newCur 是根到 node 的和，对每个 old ∈ prefix，newCur - old 就是 old 对应祖先到 node 的路径和；条件 newCur - old = target 等价于 old = newCur - target，因此加上 prefix[newCur - target] 正好统计所有以 node 结尾的合法路径。随后把 newCur 登记，递归孩子，返回后撤销，不变量恢复。</p><p>终止：所有节点访问完，每条合法路径都在其终点被统计一次，count 即答案。空树时 dfs 立即返回，答案为 0。</p>",

  walkthroughHtml:
    "<ol><li>树 [10,5,-3,3,2,null,11,3,-2,null,1]，target = 8，prefix = {0:1}。</li><li>节点 10：cur = 10，查 10-8=2 得 0；prefix[10] = 1。</li><li>节点 5：cur = 15，查 7 得 0；prefix[15] = 1。</li><li>节点 3：cur = 18，查 10 得 1（前缀 10 在根处），count = 1；路径 5→3 = 8。</li><li>回到 5 再到节点 2：cur = 17，查 9 得 0；节点 1：cur = 18，查 10 得 1，count = 2（5→2→1）。</li><li>回到根走 -3：cur = 7，查 -1 得 0；节点 11：cur = 18，查 10 得 1，count = 3（-3→11）。</li><li>最终 count = 3。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个节点恰好进入、离开各一次，每次哈希查询与更新均摊 O(1)，总时间 O(n)。空间由 prefix 表与递归栈组成：当前路径最多 h 个不同前缀和，因此 O(h)；平衡树 O(log n)，斜树最坏 O(n)。暴力双递归最坏 O(n²) 时间。",
    prerequisites: ["前缀和", "哈希表计数", "DFS 回溯"],
    signals: ["路径和", "向下路径", "负数", "前缀和差值"]
  },

  figures: [
    {
      id: "fig-prefix-difference",
      title: "路径和 = cur - old：前缀差值的几何意义",
      instruction: "点击根前缀、当前前缀、目标路径与哈希表计数热点；切换“路径视图 / 哈希表”视角，拖动滑杆对比暴力累加与前缀差。",
      caption: "目标路径的两端对应两个前缀和，差值固定时只需查 old 的次数。",
      svgModes: [
        {
          id: "mode-path",
          label: "路径视图：10 → 5 → 3",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="路径前缀">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">路径和 5 + 3 = 8 = cur(18) - old(10)</text>
  <g data-hotspot="hs-old" tabindex="0">
    <rect x="70" y="80" width="180" height="110" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="160" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">根 10</text>
    <text x="160" y="142" text-anchor="middle" font-size="13" fill="var(--text-primary)">old = 10</text>
    <text x="160" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">前缀出现 1 次</text>
  </g>
  <g data-hotspot="hs-path" tabindex="0">
    <rect x="290" y="80" width="180" height="110" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">5 → 3</text>
    <text x="380" y="142" text-anchor="middle" font-size="13" fill="var(--text-primary)">路径和 = 8</text>
    <text x="380" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">正是 target</text>
  </g>
  <g data-hotspot="hs-cur" tabindex="0">
    <rect x="510" y="80" width="180" height="110" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="600" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">当前 3</text>
    <text x="600" y="142" text-anchor="middle" font-size="13" fill="var(--text-primary)">cur = 18</text>
    <text x="600" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">需要 old = 10</text>
  </g>
  <g data-hotspot="hs-formula" tabindex="0">
    <rect x="70" y="220" width="620" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="248" text-anchor="middle" font-size="13" fill="var(--text-primary)">路径和 = cur - old  ⇒  old = cur - target = 18 - 8 = 10</text>
  </g>
  <g data-hotspot="hs-why" tabindex="0">
    <rect x="70" y="282" width="620" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="307" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点值可为负：和不是单调的，不能滑动窗口</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-old",
              title: "祖先前缀 old",
              detail:
                "根到 10 的前缀和是 10。它代表“路径起点之前”的累计值：如果某条路径从 10 的孩子开始，那么这段路径的和就等于当前 cur 减去 10。"
            },
            {
              id: "hs-path",
              title: "目标路径",
              detail:
                "5 → 3 的路径和是 8，正好等于 target。它不经过根，所以起点不是根；前缀差值的妙处就在于不需要知道起点是谁，只要两个前缀的差对得上。"
            },
            {
              id: "hs-cur",
              title: "当前前缀 cur",
              detail:
                "走到 3 时，根到 3 的和是 10 + 5 + 3 = 18。要凑出 target = 8，需要 old = 18 - 8 = 10，而根处正好记录过 10，于是命中一次。若前缀 10 出现过两次，这一处就要加二，而不是加一。"
            },
            {
              id: "hs-formula",
              title: "差值公式",
              detail:
                "路径和 = cur - old 是整题的核心恒等式。它把“枚举起点”变成“查一个键是否出现过”，从而把每一条向下路径的统计压缩成一次哈希查询。"
            },
            {
              id: "hs-why",
              title: "负数破坏单调性",
              detail:
                "如果节点值都为正，可以用滑动窗口；但这里有 -3、-2 等负数，路径和会上下波动，无法根据当前和决定收缩左端。哈希计数不依赖顺序，所以仍然正确。"
            }
          ],
          beforeAfter: {
            beforeLabel: "暴力：逐起点累加",
            afterLabel: "前缀和：一次 DFS",
            sliderLabel: "拖动滑杆对比两种统计方式",
            beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">每个起点重新向下累加</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">重复访问同一棵子树</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">最坏 O(n²)</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前缀和"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">一次 DFS + 哈希计数</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">查 cur - target 的出现次数</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">O(n) 时间，O(h) 空间</text></svg>`
          }
        },
        {
          id: "mode-map",
          label: "哈希表：前缀和 → 次数",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前缀哈希表">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">路径 10 → 5 → 3 上的 prefix</text>
  <g data-hotspot="hs-zero" tabindex="0">
    <rect x="60" y="70" width="140" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="130" y="102" text-anchor="middle" font-size="14" fill="var(--text-primary)">0 : 1</text>
  </g>
  <g data-hotspot="hs-k10" tabindex="0">
    <rect x="220" y="70" width="140" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="290" y="102" text-anchor="middle" font-size="14" fill="var(--text-primary)">10 : 1</text>
  </g>
  <g data-hotspot="hs-k15" tabindex="0">
    <rect x="380" y="70" width="140" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="450" y="102" text-anchor="middle" font-size="14" fill="var(--text-primary)">15 : 1</text>
  </g>
  <g data-hotspot="hs-k18" tabindex="0">
    <rect x="540" y="70" width="140" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="610" y="102" text-anchor="middle" font-size="14" fill="var(--text-primary)">18 : 1</text>
  </g>
  <g data-hotspot="hs-query" tabindex="0">
    <rect x="60" y="160" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="189" text-anchor="middle" font-size="13" fill="var(--text-primary)">在 3 处查询 18 - 8 = 10 → 命中 1 次</text>
  </g>
  <g data-hotspot="hs-rollback" tabindex="0">
    <rect x="60" y="228" width="620" height="46" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="370" y="257" text-anchor="middle" font-size="13" fill="var(--text-primary)">离开 3：18 的计数减回 0，路径恢复为 10 → 5</text>
  </g>
  <g data-hotspot="hs-duplicate" tabindex="0">
    <text x="370" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">相同前缀可能出现多次：存次数而不是布尔值</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-zero",
              title: "哨兵 0 : 1",
              detail:
                "空前缀的计数为 1，用来处理“从根开始”的路径。若去掉它，当 cur 正好等于 target 时会漏算，因为此时需要的前缀正是 0。"
            },
            {
              id: "hs-k10",
              title: "键 10",
              detail:
                "根 10 使前缀和变为 10，计数加一。后面节点 3 查询 10 命中，就对应路径 5 → 3；同一个键可能被多个后代共享，所以计数必须准确。"
            },
            {
              id: "hs-k15",
              title: "键 15",
              detail:
                "走到 5 时前缀和为 15，计数变为 1。它代表根到 5 的整段；如果后代需要 old = 15，就说明路径从 5 之后开始。5 的左右子树都完成后，这个键会被回滚减一，兄弟分支看不到它。"
            },
            {
              id: "hs-k18",
              title: "键 18",
              detail:
                "走到 3 时前缀和为 18，登记后供更深的后代使用。离开 3 时必须把它减回 0，否则 3 的兄弟分支会误以为这条路径还在。"
            },
            {
              id: "hs-query",
              title: "一次查询",
              detail:
                "查询 cur - target 就是把“路径和等于 target”翻译成“某个前缀等于固定值”。哈希表把这件事降到平均 O(1)，整棵树只需线性次查询。"
            },
            {
              id: "hs-rollback",
              title: "回滚操作",
              detail:
                "回滚不是可选项：prefix 表示当前路径，不是整棵树的历史。忘记减一会让不同分支的前缀混在一起，答案偏大，且错误很难从样例上看出来。"
            },
            {
              id: "hs-duplicate",
              title: "为什么存次数",
              detail:
                "当路径上出现相同前缀和（例如先加 5 再减 5），同一个键会对应多条候选起点；存布尔值只能算一条，存计数才能把每条路径都统计进去。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "prefix", label: "前缀和计数" },
        { name: "path", label: "当前路径" }
      ]
    },
    {
      id: "fig-rollback",
      title: "为什么必须回滚：兄弟分支不能共享前缀",
      instruction: "点击进入、登记、左子树、回滚、右子树热点；切换“不回滚（错误） / 回滚（正确）”视角，观察哈希表差异。",
      caption: "进入加一、离开减一，prefix 才始终等于当前路径。",
      svgModes: [
        {
          id: "mode-no-rollback",
          label: "错误：不回滚",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="不回滚">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">访问完左子树后直接进入右子树</text>
  <g data-hotspot="hs-wrong-map" tabindex="0">
    <rect x="70" y="80" width="620" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">prefix 残留左子树键：{0:1, 10:1, 15:1, 18:1}</text>
    <text x="380" y="128" text-anchor="middle" font-size="12" fill="var(--text-primary)">右子树查询会错误命中 18</text>
  </g>
  <g data-hotspot="hs-wrong-count" tabindex="0">
    <rect x="70" y="170" width="620" height="46" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="199" text-anchor="middle" font-size="13" fill="var(--text-primary)">count 被虚拟路径抬高：答案偏大</text>
  </g>
  <g data-hotspot="hs-wrong-why" tabindex="0">
    <rect x="70" y="240" width="620" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">前缀必须属于同一条根路径</text>
    <text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-primary)">左、右分支不是祖先关系，差值没有意义</text>
  </g>
  <g data-hotspot="hs-wrong-brother" tabindex="0">
    <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-primary)">兄弟分支只共享根，分叉后路径互不相连</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-wrong-map",
              title: "残留键",
              detail:
                "不回滚时，左子树的前缀 18 留在表里；右子树查询 18 - target 会把它当成祖先，实际上两者只是兄弟，路径并不相连，差值不对应任何合法路径。"
            },
            {
              id: "hs-wrong-count",
              title: "答案偏大",
              detail:
                "错误命中会让 count 增加，样例小时可能看不出来，但树上分支越多错得越离谱。调试时打印 prefix 键集合，通常一眼就能发现跨分支污染。"
            },
            {
              id: "hs-wrong-why",
              title: "路径的唯一性",
              detail:
                "前缀和差值只对同一条根路径上的两个节点有意义；兄弟分支共享根，但它们的路径在分叉后互不相交，不能用一个的前缀去减另一个的当前和。"
            },
            {
              id: "hs-wrong-brother",
              title: "兄弟不是祖先",
              detail:
                "左、右子树只共享它们的父节点，彼此没有任何祖先关系。未回滚的哈希表把左分支的前缀留给了右分支，于是差分会把两条不相连的路径拼在一起，答案自然偏大。"
            }
          ]
        },
        {
          id: "mode-rollback",
          label: "正确：离开即撤销",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="回滚">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">左子树返回后 prefix 恢复为父路径</text>
  <g data-hotspot="hs-in" tabindex="0">
    <rect x="70" y="80" width="190" height="58" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="165" y="105" text-anchor="middle" font-size="13" fill="var(--text-primary)">进入：+1</text>
    <text x="165" y="126" text-anchor="middle" font-size="12" fill="var(--text-primary)">prefix[cur] += 1</text>
  </g>
  <g data-hotspot="hs-out" tabindex="0">
    <rect x="285" y="80" width="190" height="58" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="105" text-anchor="middle" font-size="13" fill="var(--text-primary)">离开：-1</text>
    <text x="380" y="126" text-anchor="middle" font-size="12" fill="var(--text-primary)">prefix[cur] -= 1</text>
  </g>
  <g data-hotspot="hs-ok-map" tabindex="0">
    <rect x="500" y="80" width="190" height="58" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="595" y="105" text-anchor="middle" font-size="13" fill="var(--text-primary)">右子树看到</text>
    <text x="595" y="126" text-anchor="middle" font-size="12" fill="var(--text-primary)">{0:1, 10:1}</text>
  </g>
  <g data-hotspot="hs-ok-count" tabindex="0">
    <rect x="70" y="180" width="620" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="209" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个分支只看到自己的祖先：count 恰好每条路径一次</text>
  </g>
  <g data-hotspot="hs-ok-space" tabindex="0">
    <rect x="70" y="250" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="279" text-anchor="middle" font-size="13" fill="var(--text-primary)">表大小不超过树高 h：空间 O(h)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-in",
              title: "进入时登记",
              detail:
                "dfs 进入节点、更新 cur 后立刻 prefix[cur] += 1；此时表中包含根到当前节点的全部前缀，供孩子查询。加一发生在查询答案之后，避免把“当前节点到当前节点”的空路径算进去。"
            },
            {
              id: "hs-out",
              title: "离开时撤销",
              detail:
                "两个孩子都返回后执行 prefix[cur] -= 1，把当前节点的贡献完全抹掉。加一减一必须成对，且减的是同一个键；如果中途提前 return 而漏掉减一，后面的分支就会看到脏数据。"
            },
            {
              id: "hs-ok-map",
              title: "右子树看到的表",
              detail:
                "回滚后表只剩根到父节点的前缀，右子树查询不会命中左子树的键；这就是“局部状态”与“全局历史”的区别。"
            },
            {
              id: "hs-ok-count",
              title: "计数正确",
              detail:
                "由于每个分支只看到自己的祖先，任意一次命中都对应唯一一条祖先到当前的路径，count 不重不漏。即使节点值为负或为零，这个一一对应关系也不变，所以答案依然正确。"
            },
            {
              id: "hs-ok-space",
              title: "空间上界",
              detail:
                "表的最大键数等于当前路径长度，最多 h 个；回滚让不同分支复用同一批键，不需要为每个分支保存副本。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "map", label: "prefix 计数" },
        { name: "path", label: "当前路径" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-prefix",
      title: "主解法：前缀和 DFS + 回滚",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景逐节点演示前缀和法：进入节点时更新 cur、查询 cur - target、登记前缀；递归左右；离开时回滚。树节点显示当前路径，侧栏同步显示 cur、path、prefix 计数与答案 count。",
      presets: [
        { label: "常规：经典样例", value: "10,5,-3,3,2,null,11,3,-2,null,1 | target=8", explanation: "三条路径命中：5→3、5→2→1、-3→11。" },
        { label: "边界：单节点命中", value: "5 | target=5", explanation: "cur=5，查 0 命中哨兵，答案 1。" },
        { label: "反直觉：零与负数", value: "0,1,0 | target=0", explanation: "前缀重复与负数说明为什么必须存计数并回滚。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | target=数字”，例如：10,5,-3,3,2,null,11 | target=8",
        placeholder: "例如: 10,5,-3,3,2,null,11 | target=8",
        example: "10,5,-3,3,2,null,11 | target=8",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}，目标 ${MIN_TARGET}~${MAX_TARGET}；空串、缺 target、非法字符、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空前缀计数为 1。",
          "3": "答案从 0 开始。",
          "4": "DFS 带当前前缀。",
          "6": "空节点返回。",
          "8": "累加节点值。",
          "9": "查询目标前缀并计数。",
          "10": "登记当前前缀。",
          "11": "递归左。",
          "12": "递归右。",
          "13": "回滚。",
          "14": "从根开始。",
          "15": "返回答案。"
        },
        js: {
          "2": "Map 初始化哨兵。",
          "3": "count 初始 0。",
          "4": "DFS 函数。",
          "5": "空节点返回。",
          "6": "更新 cur。",
          "7": "累加命中数。",
          "8": "登记前缀。",
          "9": "左递归。",
          "10": "右递归。",
          "11": "回滚。",
          "13": "启动。",
          "14": "返回。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：prefix 恰好记录根到当前节点路径上的前缀和计数；count 是以已访问节点结尾的合法路径总数。",
      quizPromptCount: 1,
      ariaLabel: "路径总和动画舞台：树节点高亮当前路径，侧栏显示 cur、prefix 计数与答案。"
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力枚举起点",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "本场景对每个起点重新向下累加，并用折线图记录路径和的变化；命中目标时点亮对应点。图线清楚显示负数会让和上下波动，也显示同一棵子树被多个起点重复访问，最终对比 O(n²) 与 O(n)。",
      presets: [
        { label: "常规：经典样例", value: "10,5,-3,3,2,null,11,3,-2,null,1 | target=8", explanation: "每个起点都重算子树，路径和折线多次经过 8。" },
        { label: "边界：单节点", value: "1 | target=1", explanation: "只有一条路径，命中一次。" },
        { label: "反直觉：全零", value: "0,0,0 | target=0", explanation: "每条向下路径都命中，计数快速膨胀。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | target=数字”，例如：10,5,-3,3,2 | target=8",
        placeholder: "例如: 10,5,-3,3,2 | target=8",
        example: "10,5,-3,3,2 | target=8",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；非法输入返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "计数初始 0。",
          "4": "从固定起点向下。",
          "7": "累加路径和。",
          "8": "命中判断。",
          "10": "左孩子。",
          "11": "右孩子。",
          "12": "枚举起点。",
          "15": "每个起点清零。",
          "19": "返回答案。"
        },
        js: {
          "2": "count 初始 0。",
          "3": "向下累加。",
          "5": "更新 acc。",
          "6": "命中计数。",
          "7": "左。",
          "8": "右。",
          "10": "起点枚举。",
          "12": "清零重算。",
          "17": "返回。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每次 dfs_from 只统计从固定起点出发、沿父子方向向下的路径。",
      quizPromptCount: 1,
      ariaLabel: "暴力路径和动画舞台：折线图显示每次向下累加的和，命中目标时高亮点。"
    }
  ],

  pitfalls: [
    {
      title: "忘记哨兵 0 : 1",
      badHtml: "<p>错误做法：prefix 初始为空。</p>",
      goodHtml: "<p>正确做法：prefix = {0: 1}，代表根之上的空前缀。</p>",
      badCode: "prefix = {}\ndfs(root, 0)",
      goodCode: "prefix = {0: 1}\ndfs(root, 0)",
      why: "从根开始的路径需要减去空前缀；没有 0，cur 等于 target 时会漏算。"
    },
    {
      title: "不回滚",
      badHtml: "<p>错误做法：只加不减，表变成全局历史。</p>",
      goodHtml: "<p>正确做法：离开节点时 prefix[cur] -= 1。</p>",
      badCode: "prefix[cur] = prefix.get(cur, 0) + 1\ndfs(node.left, cur)\ndfs(node.right, cur)",
      goodCode: "prefix[cur] = prefix.get(cur, 0) + 1\ndfs(node.left, cur)\ndfs(node.right, cur)\nprefix[cur] -= 1",
      why: "不回滚会让兄弟分支的前缀互相污染，路径不再相连，答案偏大。"
    },
    {
      title: "用布尔值代替计数",
      badHtml: "<p>错误做法：prefix 只记“出现过”。</p>",
      goodHtml: "<p>正确做法：记录出现次数，命中时加整个计数。</p>",
      badCode: "if need in prefix:\n    count += 1",
      goodCode: "count += prefix.get(need, 0)",
      why: "相同前缀和可能对应多个起点；只加一会漏掉重复路径，例如零值节点或相反数。"
    }
  ],

  interview: [
    {
      question: "为什么这题不能用滑动窗口？",
      answer:
        "滑动窗口依赖“右端扩张时和单调增加、左端收缩时和单调减少”。本题节点值可以为负，路径和会上下波动，无法根据当前和决定收缩哪一端；而前缀和计数不依赖单调性，所以是正确的工具。",
      followUp: "如果所有节点值都为正，能否用双指针？"
    },
    {
      question: "如果要求返回具体路径而不是数量，怎么改？",
      answer:
        "哈希表里不只存次数，还要存该前缀对应的节点列表或路径栈快照。命中时从列表中取出每个祖先，截取它到当前节点的路径。代价是空间可能上升到 O(n²)，需要按题目限制取舍。",
      followUp: "如何避免复制整条路径？"
    },
    {
      question: "树退化成链时，递归会有什么风险？",
      answer:
        "链状树深度 n，递归栈可能溢出；prefix 也保存最多 n 个键。可以改成显式栈的迭代 DFS，并手动维护进入/离开事件；时间仍是 O(n)，空间 O(n)。",
      followUp: "迭代版如何保证离开时回滚？"
    }
  ],

  quiz: [
    {
      question: "路径和等于 target 等价于哪个前缀条件？",
      options: ["old = cur - target", "old = cur + target", "old = target - cur"],
      answerIndex: 0,
      explanation: "cur - old = target，移项得 old = cur - target。"
    },
    {
      question: "prefix 初始应包含什么？",
      options: ["{0: 1}", "{}", "{target: 1}"],
      answerIndex: 0,
      explanation: "空前缀计数为 1，处理从根开始的路径。"
    },
    {
      question: "离开节点时为什么要减一？",
      options: ["保持 prefix 只反映当前路径", "为了让哈希表更快", "为了减少内存占用"],
      answerIndex: 0,
      explanation: "不回滚会让兄弟分支共享前缀，产生错误路径。"
    },
    {
      question: "主解法的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(n log n)"],
      answerIndex: 0,
      explanation: "每个节点进出各一次，哈希操作均摊 O(1)。"
    }
  ],

  relatedProblems: [
    { id: "lc0560", reason: "和为 K 的子数组，同一套“前缀和 + 哈希计数”思想的一维版本。" },
    { id: "lc0124", reason: "同为二叉树路径题，但求最大路径和，可对比“全局最优 + 向上贡献”。" },
    { id: "lc0236", reason: "DFS 返回值与祖先关系的另一类应用，适合一起练习。" }
  ],

  relatedTopicIds: ["09-binary-tree", "06-hash-table"]
};

export default PROBLEM_DATA;
