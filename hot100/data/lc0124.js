/* ==========================================================================
   hot100/data/lc0124.js — LeetCode 124：二叉树中的最大路径和（困难，二叉树）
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

function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入层序数组，例如：-10,9,20,null,null,15,7" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请输入层序数组，例如：-10,9,20,null,null,15,7" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置。` };
    }
    const body = text.replace(/^\[/, "").replace(/\]$/, "").replace(/，/g, ",");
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
    return { ok: true, data: { root: built.data.root, count: built.data.count, values: values.slice() } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按层序数组书写。" };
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

/* --------------------- 主场景：后序 gain + 全局 best --------------------- */

function traceGenerateSteps(data) {
  const root = data.root;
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

  let best = -Infinity;
  let currentNode = null;
  let quizPlaced = false;
  const gains = new Map();

  const visual = (panel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (currentNode && node.id === currentNode.id) return "active";
        if (gains.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => (gains.has(node.id) ? `gain ${gains.get(node.id)}` : ""),
      sidePanel: panel || [
        { title: "best（拐弯最优）", items: [best === -Infinity ? "−∞" : String(best)] },
        { title: "已完成 gain", items: [...gains.entries()].map(([id, g]) => `n${id}:${g}`).slice(-6) }
      ]
    });

  push({
    title: `读入树：${data.count} 个节点`,
    description: `路径可以从任意节点开始、任意节点结束，但必须沿父子边连成一条不拐弯两次的链。路径和可能为负，所以 best 初始化为负无穷，而不是 0。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "best", value: "−∞", changed: true },
      { name: "节点数", value: String(data.count), changed: true }
    ],
    visual: visual(),
    invariant: "不变量：best 是已处理子树中任意路径的最大和。"
  });

  push({
    title: "两个量：拐弯路径与直链贡献",
    description: `对每个节点，经过它的“拐弯路径”是 left + node.val + right，用来更新全局 best；而它能贡献给父节点的只能是一条“直链”，即 node.val + max(left, right)，因为父节点那边不能再分叉。`,
    codeLines: { py: [9, 10], js: [7, 8] },
    variables: [
      { name: "拐弯", value: "left + val + right", changed: true },
      { name: "向上贡献", value: "val + max(left, right)", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：返回值只能是单链，不能带两个分支。"
  });

  push({
    title: "为什么负数贡献要剪成 0",
    description: `如果孩子返回负的 gain，把它接进路径只会让和更小；用 max(0, gain) 相当于“宁可不走这一支”。注意 best 仍然可能为负，所以初始化不能是 0。`,
    codeLines: { py: [7, 8], js: [5, 6] },
    variables: [{ name: "剪枝", value: "max(0, child)", changed: true }],
    visual: visual(),
    invariant: "不变量：贡献值非负，best 可为负。"
  });

  const dfs = (node) => {
    if (!node || steps.length >= MAX_STEPS) return 0;
    currentNode = node;
    push({
      title: `进入节点 ${node.val}`,
      description: `先递归左右孩子拿到它们的最大直链贡献，再在 ${node.val} 处计算拐弯路径。当前 best = ${best === -Infinity ? "−∞" : best}。`,
      codeLines: { py: [3, 4], js: [3] },
      variables: [
        { name: "node", value: String(node.val), changed: true },
        { name: "best", value: best === -Infinity ? "−∞" : String(best), changed: false }
      ],
      visual: visual(),
      invariant: "不变量：进入节点时左右子树尚未贡献。"
    });

    const leftRaw = dfs(node.left);
    const left = Math.max(0, leftRaw);
    push({
      title: `左贡献：max(0, ${leftRaw}) = ${left}`,
      description: node.left
        ? `左孩子 ${node.left.val} 返回 ${leftRaw}；${leftRaw < 0 ? `它是负数，接进来只会拖累，所以剪成 0。` : `它是非负，保留 ${left}。`}`
        : `没有左孩子，贡献为 0；空子树不提供任何路径。`,
      codeLines: { py: [7], js: [5] },
      variables: [{ name: "left", value: String(left), changed: true }],
      visual: visual(),
      invariant: "不变量：left 是左子树能给的最大非负贡献。"
    });

    const rightRaw = dfs(node.right);
    const right = Math.max(0, rightRaw);
    push({
      title: `右贡献：max(0, ${rightRaw}) = ${right}`,
      description: node.right
        ? `右孩子 ${node.right.val} 返回 ${rightRaw}；${rightRaw < 0 ? `负数被剪成 0。` : `保留 ${right}。`}`
        : `没有右孩子，贡献为 0。`,
      codeLines: { py: [8], js: [6] },
      variables: [{ name: "right", value: String(right), changed: true }],
      visual: visual(),
      invariant: "不变量：right 是右子树能给的最大非负贡献。"
    });

    const through = node.val + left + right;
    const oldBest = best;
    best = Math.max(best, through);
    const candFrame = {
      title: `拐弯路径：${node.val} + ${left} + ${right} = ${through}，best = ${best}`,
      description: `以 ${node.val} 为最高点，路径可以是“左直链 + ${node.val} + 右直链”，和是 ${through}；与旧 best ${oldBest === -Infinity ? "−∞" : oldBest} 比较后取 ${best}。`,
      codeLines: { py: [9], js: [7] },
      variables: [
        { name: "through", value: String(through), changed: true },
        { name: "best", value: String(best), changed: best !== oldBest }
      ],
      visual: visual(),
      invariant: "不变量：best 覆盖所有已处理节点的拐弯路径。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      candFrame.quizPrompt = {
        question: `节点 ${node.val} 的拐弯路径和是 ${through}，为什么它不能直接作为返回值给父节点？`,
        options: ["父节点只能接一条直链，不能接分叉", "因为它是负数", "因为 best 已经更大"],
        answerIndex: 0,
        explanation: "拐弯路径在父节点处会分叉成两条，父节点无法同时接住；向上只能返回一条直链。"
      };
    }
    push(candFrame);

    const gain = node.val + Math.max(left, right);
    gains.set(node.id, gain);
    push({
      title: `向上贡献：${node.val} + max(${left}, ${right}) = ${gain}`,
      description: `父节点最多接住 ${node.val} 这一侧的一条链，所以只能选更大的孩子：${left >= right ? `左 ${left}` : `右 ${right}`}。返回 ${gain}，如果为负则父节点会把它剪掉。`,
      codeLines: { py: [10], js: [8] },
      variables: [
        { name: "gain", value: String(gain), changed: true },
        { name: "选择", value: left >= right ? "左" : "右", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：gain 是一条从 ${node.val} 向下的单链最大值。"
    });
    currentNode = null;
    return gain;
  };

  dfs(root);

  push({
    title: `最终答案 best = ${best}`,
    description: `遍历完所有节点，best 记录的最大拐弯路径和为 ${best}。每个节点都作为最高点被检查一次，因此不会漏掉任何路径。`,
    codeLines: { py: [12], js: [11] },
    variables: [{ name: "best", value: String(best), changed: true }],
    visual: visual(),
    invariant: "终止：全部节点处理完，best 即答案。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点只访问一次，时间 O(n)；递归栈 O(h)，平衡树 O(log n)，斜树最坏 O(n)。与暴力枚举每个拐点再重算高度相比，gain 让子树结果只算一次。`,
    codeLines: { py: [12], js: [11] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：后序一次，best 全局。"
  });

  push({
    title: "空间来源",
    description: `额外空间只有递归栈和两张小变量表；栈深度等于树高 h。没有保存所有路径，best 与 gain 都是常数级状态。`,
    codeLines: { py: [3], js: [3] },
    variables: [{ name: "空间", value: "O(h)", changed: false }],
    visual: visual(),
    invariant: "总结：常数状态 + 调用栈。"
  });

  push({
    title: "空节点的返回值",
    description: `dfs(null) 返回 0，表示空子树不提供任何贡献；这不是“路径和为 0 的路径”，因为 best 只在真实节点处更新。区分“贡献 0”和“答案 0”是避免全负树出错的关键。`,
    codeLines: { py: [5, 6], js: [4] },
    variables: [{ name: "空节点", value: "gain = 0", changed: false }],
    visual: visual(),
    invariant: "不变量：空子树贡献 0，但不参与 best。"
  });

  push({
    title: "斜树风险",
    description: `最坏情况下树是一条链，递归深度等于节点数 ${data.count}，可能触发调用栈上限。工程上可以改成显式栈或后序迭代；时间仍是 O(n)。`,
    codeLines: { py: [3], js: [3] },
    variables: [{ name: "最坏深度", value: String(data.count), changed: false }],
    visual: visual(),
    invariant: "总结：深度等于树高。"
  });

  push({
    title: "与直径题同构",
    description: `本题骨架与 LC 543 二叉树的直径完全一致：返回单链、全局记录拐弯。区别是直径用边数 1，本题用节点权值并做负数剪枝。掌握一个就能迁移另一个。`,
    codeLines: { py: [9, 10], js: [7, 8] },
    variables: [{ name: "骨架", value: "后序 + best", changed: false }],
    visual: visual(),
    invariant: "总结：同一模板，不同权值规则。"
  });

  push({
    title: "一句话总结",
    description: `对每个节点，用 left + val + right 更新全局答案，用 val + max(left, right) 向上贡献；负数贡献剪成 0，最终 best = ${best}。`,
    codeLines: { py: [9, 10], js: [7, 8] },
    variables: [{ name: "答案", value: String(best), changed: false }],
    visual: visual(),
    invariant: "总结：拐弯更新答案，直链向上返回。"
  });

  return steps;
}

/* --------------------- 对照场景：暴力枚举拐点 --------------------- */

function chartVisual(points, series, hitIndex, note) {
  const payload = {
    type: "line-chart",
    points: points.map((point, index) => ({
      x: index,
      label: point.label,
      value: point.value,
      state: index === hitIndex ? "swap" : index === points.length - 1 ? "active" : "idle",
      role: index === hitIndex ? "peak" : ""
    })),
    series,
    axis: { xLabel: "枚举顺序（BFS 编号）", yLabel: "路径和", xMin: 0, xMax: Math.max(2, points.length - 1) }
  };
  if (note) {
    payload.annotations = [{ x: Math.max(0, hitIndex === null ? 0 : hitIndex), y: Math.max(0, points.length ? points[points.length - 1].value : 0), text: note }];
  }
  return payload;
}

function contrastGenerateSteps(data) {
  const root = data.root;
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
  const nodes = [];
  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) continue;
    nodes.push(node);
    queue.push(node.left);
    queue.push(node.right);
  }
  let best = -Infinity;
  let quizPlaced = false;
  const candidates = [];
  const bestHistory = [];

  push({
    title: `暴力：把 ${nodes.length} 个节点都当作拐点`,
    description: `对每个节点作为最高点，重新递归求左右最大直链，再计算 left + val + right。每个高度都从头算，重复访问大量子树，最坏 O(n²)。`,
    codeLines: { py: [2, 8], js: [2, 8] },
    variables: [
      { name: "best", value: "−∞", changed: true },
      { name: "待枚举", value: String(nodes.length), changed: true }
    ],
    visual: chartVisual([], [{ name: "候选路径和", values: [], colorToken: "swap", kind: "bar" }], null, "开始"),
    invariant: "不变量：每枚举完一个拐点，best 是前几个候选的最大值。"
  });

  const height = (node) => {
    if (!node) return 0;
    return node.val + Math.max(0, height(node.left), height(node.right));
  };

  nodes.forEach((node, index) => {
    if (steps.length >= MAX_STEPS) return;
    const left = node.left ? Math.max(0, height(node.left)) : 0;
    push({
      title: `拐点 ${node.val}（第 ${index + 1} 个）：左高 ${left}`,
      description: node.left
        ? `从 ${node.val} 的左孩子 ${node.left.val} 重新递归求最大直链，得到 ${left}；这棵子树在别的拐点处还会被再算一遍。`
        : `节点 ${node.val} 没有左孩子，左贡献 0。`,
      codeLines: { py: [11], js: [11] },
      variables: [
        { name: "拐点", value: String(node.val), changed: true },
        { name: "left", value: String(left), changed: true }
      ],
      visual: chartVisual([], [{ name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" }], null, `left ${left}`),
      invariant: "不变量：每次高度计算都独立，不复用。"
    });
    const right = node.right ? Math.max(0, height(node.right)) : 0;
    push({
      title: `拐点 ${node.val}：右高 ${right}`,
      description: node.right
        ? `右孩子 ${node.right.val} 独立递归得到 ${right}；左右两次计算合计访问了整个子树。`
        : `没有右孩子，右贡献 0。`,
      codeLines: { py: [12], js: [12] },
      variables: [
        { name: "拐点", value: String(node.val), changed: false },
        { name: "right", value: String(right), changed: true }
      ],
      visual: chartVisual([], [{ name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" }], null, `right ${right}`),
      invariant: "不变量：左右高度分别计算。"
    });
    const through = node.val + left + right;
    candidates.push(through);
    const improved = through > best;
    best = Math.max(best, through);
    bestHistory.push(best);
    const frame = {
      title: `候选 ${node.val} + ${left} + ${right} = ${through}${improved ? "，刷新 best" : ""}`,
      description: `把 ${node.val} 作为最高点得到 ${through}；历史 best 从 ${bestHistory.length > 1 ? bestHistory[bestHistory.length - 2] : "−∞"} 变为 ${best}。`,
      codeLines: { py: [13], js: [13] },
      variables: [
        { name: "候选", value: String(through), changed: true },
        { name: "best", value: String(best), changed: improved }
      ],
      visual: chartVisual([], [
        { name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" },
        { name: "历史 best", values: bestHistory.slice(), colorToken: "done" }
      ], improved ? bestHistory.length - 1 : null, `候选 ${through}`),
      invariant: "不变量：best 是已枚举拐点的最大值。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      frame.quizPrompt = {
        question: `拐点 ${node.val} 的候选路径和是怎样得到的？`,
        options: [`${node.val} + 左高 ${left} + 右高 ${right}`, "左高 × 右高", "整棵树的节点数"],
        answerIndex: 0,
        explanation: "以当前节点为最高点，路径由左直链、当前节点、右直链拼成。"
      };
    }
    push(frame);
    push({
      title: `继续枚举 ${node.val} 的孩子`,
      description: `visit 递归到左右孩子，继续把它们当拐点。当前 best = ${best}，候选序列 [${candidates.join(", ")}]。`,
      codeLines: { py: [14, 15], js: [14, 15] },
      variables: [{ name: "best", value: String(best), changed: false }],
      visual: chartVisual([], [
        { name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" },
        { name: "历史 best", values: bestHistory.slice(), colorToken: "done" }
      ], null, `best ${best}`),
      invariant: "不变量：枚举顺序固定为层序。"
    });
  });

  push({
    title: `暴力答案：${best}`,
    description: `枚举完所有拐点得到 ${best}，与后序 gain 法一致；区别是暴力法重复计算，节点越多差距越大。`,
    codeLines: { py: [17], js: [17] },
    variables: [{ name: "best", value: String(best), changed: true }],
    visual: chartVisual([], [
      { name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" },
      { name: "历史 best", values: bestHistory.slice(), colorToken: "done" }
    ], null, `答案 ${best}`),
    invariant: "终止：所有拐点枚举完。"
  });

  push({
    title: "复杂度对比",
    description: `每个拐点都重算高度，链状树总代价 1+2+…+n = O(n²)；后序法缓存 gain，O(n)。空间两者都是 O(h) 递归栈。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "暴力", value: "O(n²)", changed: false },
      { name: "后序", value: "O(n)", changed: false }
    ],
    visual: chartVisual([], [{ name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" }], null, "选择 O(n)"),
    invariant: "总结：重复子问题用缓存消除。"
  });

  push({
    title: "暴力也有优点",
    description: `暴力法思路直白、容易扩展到“输出所有路径”或带额外约束的场景；当 n 很小或需要全部候选时反而更合适。面试中先讲暴力，再引出 gain 缓存，能清楚展示优化动机。`,
    codeLines: { py: [5], js: [5] },
    variables: [{ name: "适用", value: "小 n / 全候选", changed: false }],
    visual: chartVisual([], [{ name: "候选路径和", values: candidates.slice(), colorToken: "swap", kind: "bar" }], null, "按需求选择"),
    invariant: "总结：先正确，再高效。"
  });

  return steps;
}

/* --------------------- 变式场景：剪枝 vs 不剪枝 --------------------- */

function stackVisual(stack, rawGains, clampedGains, node, note) {
  return {
    type: "stack-queue",
    containers: [
      {
        title: "递归栈（栈顶 = 当前节点）",
        kind: "stack",
        items: stack.map((value, index) => ({
          value: String(value),
          state: index === stack.length - 1 ? "active" : "idle"
        })),
        capacity: Math.max(1, stack.length)
      },
      {
        title: "未剪枝 gain（按完成顺序）",
        kind: "queue",
        items: rawGains.map((value, index) => ({
          value: `${value}`,
          state: index === rawGains.length - 1 ? "swap" : "done"
        })),
        capacity: Math.max(1, rawGains.length)
      },
      {
        title: "剪枝后 gain",
        kind: "queue",
        items: clampedGains.map((value, index) => ({
          value: `${value}`,
          state: index === clampedGains.length - 1 ? "active" : "done"
        })),
        capacity: Math.max(1, clampedGains.length)
      }
    ],
    annotation: node === null ? note : `节点 ${node}：${note}`
  };
}

function variantGenerateSteps(data) {
  const root = data.root;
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
  const stack = [];
  const rawGains = [];
  const clampedGains = [];
  let bestRaw = -Infinity;
  let bestClamped = -Infinity;
  let quizPlaced = false;

  push({
    title: "变式：同一棵树，剪枝与不剪枝",
    description: `对比两种向上贡献：不剪枝直接返回 val + max(rawLeft, rawRight)，可能把负数一路带上去；剪枝返回 val + max(0, 左, 右)，负数分支直接舍弃。`,
    codeLines: { py: [7, 8, 9, 10], js: [7, 8, 9, 10] },
    variables: [
      { name: "bestRaw", value: "−∞", changed: true },
      { name: "bestClamped", value: "−∞", changed: true }
    ],
    visual: stackVisual(stack, rawGains, clampedGains, null, "开始"),
    invariant: "不变量：两种版本维护各自的 best。"
  });

  push({
    title: "候选路径也要分开算",
    description: `不剪枝的拐弯候选是 val + rawLeft + rawRight，会把两条负分支都算进去；剪枝候选是 val + max(0,rawLeft) + max(0,rawRight)。前者可能偏小，后者才对应题目允许的空分支。`,
    codeLines: { py: [11, 12], js: [11, 12] },
    variables: [{ name: "差异", value: "max(0, x)", changed: true }],
    visual: stackVisual(stack, rawGains, clampedGains, null, "候选分开算"),
    invariant: "不变量：剪枝只影响负数分支。"
  });

  const dfs = (node) => {
    if (!node || steps.length >= MAX_STEPS) return { raw: 0, clamped: 0 };
    stack.push(node.val);
    push({
      title: `压栈 ${node.val}`,
      description: `进入节点 ${node.val}，递归栈深度 ${stack.length}；先处理孩子，再汇总。`,
      codeLines: { py: [4, 5], js: [4] },
      variables: [{ name: "栈深", value: String(stack.length), changed: true }],
      visual: stackVisual(stack, rawGains, clampedGains, node.val, "进入"),
      invariant: "不变量：栈中是从根到当前的路径。"
    });

    const left = dfs(node.left);
    const right = dfs(node.right);
    const rawCandidate = node.val + left.raw + right.raw;
    const clampedCandidate = node.val + Math.max(0, left.raw) + Math.max(0, right.raw);
    const oldRaw = bestRaw;
    const oldClamped = bestClamped;
    bestRaw = Math.max(bestRaw, rawCandidate);
    bestClamped = Math.max(bestClamped, clampedCandidate);
    push({
      title: `节点 ${node.val}：未剪枝候选 ${rawCandidate}，剪枝候选 ${clampedCandidate}`,
      description: `左 raw ${left.raw}、右 raw ${right.raw}；不剪枝得到 ${rawCandidate}，剪枝把负数孩子当 0 得到 ${clampedCandidate}。bestRaw ${oldRaw === -Infinity ? "−∞" : oldRaw}→${bestRaw}，bestClamped ${oldClamped === -Infinity ? "−∞" : oldClamped}→${bestClamped}。`,
      codeLines: { py: [11, 12], js: [11, 12] },
      variables: [
        { name: "raw 候选", value: String(rawCandidate), changed: true },
        { name: "剪枝候选", value: String(clampedCandidate), changed: true }
      ],
      visual: stackVisual(stack, rawGains, clampedGains, node.val, "比较候选"),
      invariant: "不变量：剪枝候选不小于不剪枝候选（因为 max(0,x) ≥ x）。"
    });

    const rawGain = node.val + Math.max(left.raw, right.raw);
    const clampedGain = node.val + Math.max(0, left.raw, right.raw);
    rawGains.push(rawGain);
    clampedGains.push(clampedGain);
    stack.pop();
    const frame = {
      title: `弹栈 ${node.val}：raw gain ${rawGain}，剪枝 gain ${clampedGain}`,
      description: `不剪枝选择更大的孩子，可能仍为负，得到 ${rawGain}；剪枝至少取 0，得到 ${clampedGain}。父节点若拿到负数只会变小，所以剪枝更优。`,
      codeLines: { py: [9, 10], js: [9, 10] },
      variables: [
        { name: "raw gain", value: String(rawGain), changed: true },
        { name: "剪枝 gain", value: String(clampedGain), changed: true }
      ],
      visual: stackVisual(stack, rawGains, clampedGains, node.val, "返回"),
      invariant: "不变量：返回的是单链最大贡献。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      frame.quizPrompt = {
        question: `节点 ${node.val} 的 raw gain 是 ${rawGain}，剪枝 gain 是 ${clampedGain}，为什么父节点更喜欢后者？`,
        options: ["负数贡献会拖小父路径和", "因为剪枝计算更快", "因为 raw 一定是错的"],
        answerIndex: 0,
        explanation: "父节点路径加上负贡献只会更小；max(0, x) 保证不选负分支。"
      };
    }
    push(frame);
    return { raw: rawGain, clamped: clampedGain };
  };

  dfs(root);

  push({
    title: `结果对比：bestRaw = ${bestRaw}，bestClamped = ${bestClamped}`,
    description: `剪枝版本 ${bestClamped} 不小于不剪枝版本 ${bestRaw}；在含负子树的样例上差距最明显。题目要求的是剪枝后的最优路径和。`,
    codeLines: { py: [14], js: [14] },
    variables: [
      { name: "未剪枝", value: String(bestRaw), changed: true },
      { name: "剪枝", value: String(bestClamped), changed: true }
    ],
    visual: stackVisual(stack, rawGains, clampedGains, null, "最终对比"),
    invariant: "终止：两种 best 都已确定。"
  });

  push({
    title: "复杂度与结论",
    description: `两种版本都是 O(n) 时间、O(h) 空间；差别只在常数与正确性。剪枝消除负贡献，是最大路径和的标准写法，也解释了为什么 best 初始化必须为负无穷。`,
    codeLines: { py: [2, 14], js: [2, 14] },
    variables: [{ name: "结论", value: "剪枝更优", changed: false }],
    visual: stackVisual(stack, rawGains, clampedGains, null, "总结"),
    invariant: "总结：负数分支不选。"
  });

  push({
    title: "全负边界再提醒",
    description: `即使 gain 被剪成 0，best 也不能被剪：全负树时 best 是最大的单节点负数。剪枝作用于“向上贡献”，不作用于“全局答案”，这是两个不同的变量。`,
    codeLines: { py: [2, 14], js: [2, 13] },
    variables: [{ name: "best", value: String(bestClamped), changed: false }],
    visual: stackVisual(stack, rawGains, clampedGains, null, "全负也正确"),
    invariant: "总结：剪贡献，不剪答案。"
  });

  return steps;
}

/* -------------------------------- 代码 -------------------------------- */

const TRACE_CODE_PY = `def max_path_sum(root):
    best = float("-inf")
    def gain(node):
        nonlocal best
        if not node:
            return 0
        left = max(0, gain(node.left))
        right = max(0, gain(node.right))
        best = max(best, node.val + left + right)
        return node.val + max(left, right)
    gain(root)
    return best`;

const TRACE_CODE_JS = `function maxPathSum(root) {
  let best = -Infinity;
  function gain(node) {
    if (!node) return 0;
    const left = Math.max(0, gain(node.left));
    const right = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
  }
  gain(root);
  return best;
}`;

const CONTRAST_CODE_PY = `def max_path_sum_brute(root):
    best = float("-inf")
    def height(node):
        if not node:
            return 0
        return node.val + max(0, height(node.left), height(node.right))
    def visit(node):
        nonlocal best
        if not node:
            return
        left = max(0, height(node.left))
        right = max(0, height(node.right))
        best = max(best, node.val + left + right)
        visit(node.left)
        visit(node.right)
    visit(root)
    return best`;

const CONTRAST_CODE_JS = `function maxPathSumBrute(root) {
  let best = -Infinity;
  function height(node) {
    if (!node) return 0;
    return node.val + Math.max(0, height(node.left), height(node.right));
  }
  function visit(node) {
    if (!node) return;
    const left = Math.max(0, height(node.left));
    const right = Math.max(0, height(node.right));
    best = Math.max(best, node.val + left + right);
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;
}`;

const VARIANT_CODE_PY = `def max_path_sum_variant(root):
    best = float("-inf")
    def gain(node):
        nonlocal best
        if not node:
            return 0
        raw_left = gain(node.left)
        raw_right = gain(node.right)
        left = max(0, raw_left)
        right = max(0, raw_right)
        best = max(best, node.val + left + right)
        return node.val + max(left, right)
    gain(root)
    return best`;

const VARIANT_CODE_JS = `function maxPathSumVariant(root) {
  let best = -Infinity;
  function gain(node) {
    if (!node) return 0;
    const rawLeft = gain(node.left);
    const rawRight = gain(node.right);
    const left = Math.max(0, rawLeft);
    const right = Math.max(0, rawRight);
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
  }
  gain(root);
  return best;
}`;

/* ------------------------------ 题目数据 ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0124",
  number: 124,
  order: 50,
  title: "二叉树中的最大路径和",
  difficulty: "困难",
  categoryId: "binary-tree",
  estimatedTime: "50~80 分钟",
  signals: ["最大路径和", "拐弯路径", "负数剪枝", "向父贡献直链"],
  tags: ["二叉树", "递归", "路径", "动态规划"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["line-chart", "stack-queue"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0124",
  hrefHot: "problem.html?id=lc0124",
  dataFile: "hot100/data/lc0124.js",
  oneLiner: "每个节点算两种值：拐弯路径更新答案，单链最大值返回给父亲。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一棵二叉树的根节点 root，路径被定义为任意节点出发、沿父子边走到任意节点的序列，同一个节点在路径中最多出现一次。路径至少包含一个节点，不一定要经过根。求所有路径中节点值之和的最大值。</p><p>关键观察：把路径的最高点记为 node，那么路径要么完全在左子树、要么完全在右子树，要么穿过 node 分别向左右各伸一条直链。前两种情况会在递归孩子时被统计；第三种情况的值为 leftGain + node.val + rightGain。</p><p>因此每个节点要返回两个信息：一是以它为最高点的拐弯路径和，用来更新全局 best；二是它向父节点能提供的最大直链贡献 node.val + max(leftGain, rightGain)，因为父节点处最多只能接一条链。若孩子贡献为负，宁可不要，用 max(0, gain) 剪掉。</p><p>节点值可能全为负，所以 best 必须初始化为负无穷而不是 0，否则单节点负数路径会被错误地忽略。</p>",
    examples: [
      {
        input: "root = [1,2,3]",
        output: "6",
        explanation: "最优路径 2 → 1 → 3，和为 6。"
      },
      {
        input: "root = [-10,9,20,null,null,15,7]",
        output: "42",
        explanation: "最优路径 15 → 20 → 7，和为 42，不经过根 -10。"
      },
      {
        input: "root = [-3]",
        output: "-3",
        explanation: "至少选一个节点，单个负节点也是合法路径。"
      },
      {
        input: "root = [2,-1]",
        output: "2",
        explanation: "选择单节点 2，不接负孩子。"
      }
    ],
    constraints: [
      "节点数在 [1, 3×10^4] 范围内：必须 O(n)，不能对每个节点重算子树高度。",
      "-1000 <= 节点值 <= 1000：值可为负，剪枝与 best 初始化都要特别小心。",
      "路径中节点不能重复：树结构天然保证沿父子方向不会重复。",
      "路径至少一个节点：空树不在输入范围内；单节点答案就是节点值。",
      "答案范围在 32 位整数内：本题可安全用普通 number。"
    ],
    terms: [
      "拐弯路径：以某节点为最高点，向左一条链、向右一条链。",
      "gain：节点向父节点提供的最大单链贡献。",
      "剪枝：max(0, gain)，负贡献不选。",
      "best：全局最大路径和，初始为负无穷。"
    ]
  },

  hints: [
    "识别题型：树上任意路径最大和，且路径不要求经过根，优先想后序 DP：孩子先返回信息。",
    "找不变量：每个节点返回“向下的单链最大值”，而全局 best 单独记录“可以拐弯”的完整路径。",
    "选数据结构：只需要 best 与递归返回值；负孩子用 max(0, gain) 剪掉，best 初始 -∞ 处理全负树。"
  ],

  analogyHtml:
    "<p>生活类比：一条山脊路线，你站在某个山巅，可以向左侧山脉或右侧山脉各延伸一段，也可以只走一边。经过你脚下的完整路线可以两边都要，但如果你要把路线交给更高的山峰继续走，就只能保留一边，因为再往上只有一条路。</p><p>负海拔的山谷就像拖后腿的路段：宁可绕开，也不要把负数接进路线。全局最优可以出现在任意一个山巅，所以每到一个山巅都要更新一次记录。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个节点当拐点重算高度</div><div class=\"compare-body\"><ul><li>对每个节点重新递归左右最大直链，再算 left + val + right。</li><li>链状树总访问量 1+2+…+n，时间 O(n²)，大量子树被重复求值。</li></ul><div class=\"compare-highlight\">冗余来源：孩子的高度没有缓存，被每个祖先重复计算。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：后序一次返回 gain</div><div class=\"compare-body\"><ul><li>递归孩子得到 gain，顺手更新 best，再返回单链贡献。</li><li>时间 O(n)，空间 O(h) 调用栈。</li></ul><div class=\"compare-highlight\">优化依据：子树的最优贡献与全局最优分离，各算一次。</div></div></div>",

  insightHtml:
    "<p>状态定义：gain(node) 表示从 node 出发向下走一条链能得到的最大和（可以为负）。best 表示已经处理过的子树中任意路径的最大和。</p><p>转移：left = max(0, gain(node.left))，right = max(0, gain(node.right))；用 node.val + left + right 更新 best；返回 node.val + max(left, right)。</p><p>为什么正确：任意路径都有唯一的最高点。若最高点是 node，它要么只在左子树、只在右子树，要么穿过 node；前两类在递归中已统计，第三类恰好是 left + val + right。返回时只能带一条链，所以取 max(left, right)。</p><p>为什么剪枝：负的 gain 接到父路径只会减小总和，max(0, ·) 等价于“不选这一支”。但 best 不能初始化为 0，因为整棵树可能全负，答案必须是某个负数。</p>",

  proofHtml:
    "<p>初始化：best = -∞，保证任何单节点路径都能刷新它；空节点 gain = 0，表示不提供贡献。</p><p>保持：假设孩子返回正确的单链最大值。left、right 剪枝后非负；node.val + left + right 覆盖了所有以 node 为最高点的路径，因此 best 更新后仍是全局最大。返回值 node.val + max(left, right) 是从 node 向下的一条链的最大和，父节点只能接这一条，语义正确。</p><p>终止：叶子处 left = right = 0，best 至少被 node.val 更新；所有节点处理完，best 为全局答案。全负树也不会漏，因为 best 初值不是 0。</p>",

  walkthroughHtml:
    "<ol><li>树 [1,2,3]，best = -∞。</li><li>节点 2：左右皆空，拐弯 2，best = 2；返回 2。</li><li>节点 3：拐弯 3，best = 3；返回 3。</li><li>节点 1：left = 2，right = 3，拐弯 1+2+3 = 6，best = 6；返回 1+3 = 4。</li><li>最终答案 6，路径 2→1→3。</li><li>若树为 [-3]：拐弯 -3，best 从 -∞ 变为 -3，正确返回 -3。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个节点只进入一次，常数次加法与比较，时间 O(n)。空间只有递归栈：平衡树 O(log n)，斜树最坏 O(n)。暴力枚举拐点最坏 O(n²)，因为它对每个节点重新计算高度。",
    prerequisites: ["二叉树后序遍历", "树形 DP", "负数剪枝"],
    signals: ["最大路径和", "任意路径", "负数", "向上贡献"]
  },

  figures: [
    {
      id: "fig-gain-vs-best",
      title: "拐弯更新答案，直链向上返回",
      instruction: "点击拐弯路径、左直链、右直链、向上贡献热点；切换“拐弯 / 直链”视角，拖动滑杆对比错误与正确返回。",
      caption: "best 可以拐弯，gain 只能是一条链。",
      svgModes: [
        {
          id: "mode-turn",
          label: "拐弯：left + val + right",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="拐弯路径">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-turn-node" tabindex="0">
    <circle cx="380" cy="100" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-turn-left" tabindex="0">
    <circle cx="220" cy="210" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="220" y="216" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-turn-right" tabindex="0">
    <circle cx="540" cy="210" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="540" y="216" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  </g>
  <line x1="360" y1="122" x2="242" y2="190" stroke="var(--algo-swap-border)" stroke-width="3"/>
  <line x1="400" y1="122" x2="518" y2="190" stroke="var(--algo-done-border)" stroke-width="3"/>
  <g data-hotspot="hs-turn-sum" tabindex="0">
    <rect x="70" y="276" width="620" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="304" text-anchor="middle" font-size="14" fill="var(--text-primary)">best 候选 = 2 + 1 + 3 = 6</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-turn-node",
              title: "最高点 1",
              detail:
                "任何路径都有唯一的最高点。以 1 为最高点的路径可以向左右各伸一条链，形成 2 → 1 → 3，这是拐弯路径的典型形状。"
            },
            {
              id: "hs-turn-left",
              title: "左侧直链",
              detail:
                "左孩子 2 返回它能向下的最大单链 2。注意这条链本身不能再拐弯，否则在 1 处就会有多个分叉，不再是简单路径。"
            },
            {
              id: "hs-turn-right",
              title: "右侧直链",
              detail:
                "右孩子 3 返回 3。左右两条链在 1 处汇合，路径 2→1→3 合法且和为 6，这是以 1 为最高点的最优；两条链在汇合点之外没有任何重复节点。"
            },
            {
              id: "hs-turn-sum",
              title: "更新 best",
              detail:
                "拐弯候选 2 + 1 + 3 = 6 直接与全局 best 比较。它不能作为返回值，因为父节点无法同时接住两条链；返回的只能是 max(2,3)+1 = 4，把另一条留给 best 记录。"
            }
          ],
          beforeAfter: {
            beforeLabel: "错误：把拐弯路径返回给父",
            afterLabel: "正确：只返回直链 gain",
            sliderLabel: "拖动滑杆对比返回值",
            beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="错误返回"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">return 2 + 1 + 3 = 6</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">父节点再加自己就会重复使用 2 和 3</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">路径在父处出现三次分叉，非法</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="正确返回"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">return 1 + max(2,3) = 4</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">只保留一条链，父节点可继续延伸</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">拐弯和已单独记入 best</text></svg>`
          }
        },
        {
          id: "mode-straight",
          label: "直链：val + max(left, right)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="直链贡献">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-straight-choose" tabindex="0">
    <rect x="60" y="64" width="640" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">父节点只能接一条链 → 取 max(left, right)</text>
  </g>
  <g data-hotspot="hs-straight-prune" tabindex="0">
    <rect x="60" y="132" width="640" height="48" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="161" text-anchor="middle" font-size="13" fill="var(--text-primary)">负数孩子 → max(0, gain) 剪掉</text>
  </g>
  <g data-hotspot="hs-straight-best" tabindex="0">
    <rect x="60" y="200" width="640" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="229" text-anchor="middle" font-size="13" fill="var(--text-primary)">best 单独保存拐弯路径，不受返回值限制</text>
  </g>
  <g data-hotspot="hs-straight-neg" tabindex="0">
    <rect x="60" y="268" width="640" height="48" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="297" text-anchor="middle" font-size="13" fill="var(--text-primary)">全负树：best 仍为负，初始化不能用 0</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-straight-choose",
              title: "二选一",
              detail:
                "返回值是给父节点用的，父节点已有自己的一侧，最多再接受一条链。因此 node.val + max(left, right) 是唯一合法的向上贡献。"
            },
            {
              id: "hs-straight-prune",
              title: "负数剪枝",
              detail:
                "如果孩子贡献为负，接上它会让路径和变小；max(0, gain) 表示宁可不走。剪枝只影响向上贡献，不影响 best 对拐弯路径的统计。"
            },
            {
              id: "hs-straight-best",
              title: "best 独立",
              detail:
                "best 是全局变量，记录所有已经出现的拐弯路径；返回值只是给父节点的局部信息。把两者分开是本题状态设计的核心。"
            },
            {
              id: "hs-straight-neg",
              title: "全负边界",
              detail:
                "若所有节点为负，剪枝会把贡献变成 0，但 best 仍应是最不小（最接近 0）的单节点负值；从 -∞ 开始保证它被正确更新。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "best", label: "拐弯路径" },
        { name: "gain", label: "向上直链" }
      ]
    },
    {
      id: "fig-negative-prune",
      title: "负数剪枝：max(0, gain) 的作用",
      instruction: "点击负孩子、未剪枝、剪枝后与 best 热点；切换“不剪枝 / 剪枝”视角，观察同一节点的两种贡献。",
      caption: "剪枝只丢弃负贡献，不会丢弃负答案。",
      svgModes: [
        {
          id: "mode-raw",
          label: "不剪枝：把负数带上父",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="不剪枝">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-raw-child" tabindex="0">
    <circle cx="200" cy="110" r="26" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="200" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">−10</text>
  </g>
  <g data-hotspot="hs-raw-parent" tabindex="0">
    <circle cx="480" cy="110" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="480" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <line x1="226" y1="110" x2="454" y2="110" stroke="var(--algo-error-border)" stroke-width="3"/>
  <g data-hotspot="hs-raw-sum" tabindex="0">
    <rect x="70" y="200" width="620" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="228" text-anchor="middle" font-size="14" fill="var(--text-primary)">父路径和 = 5 + (−10) = −5，反而更小</text>
  </g>
  <g data-hotspot="hs-raw-why" tabindex="0">
    <rect x="70" y="270" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">负贡献没有任何收益：不选它才是最优</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-raw-child",
              title: "负孩子",
              detail:
                "节点 -10 的子树最大直链是 -10。它本身作为一条路径是合法的，但如果接到父节点，只会把父路径和拉低。"
            },
            {
              id: "hs-raw-parent",
              title: "父节点 5",
              detail:
                "父节点本身是正数，当然希望路径越大越好；接上 -10 后变 -5，还不如单独取 5。更糟的是这个负贡献还会继续传给祖父，把整条祖先链都拖低。"
            },
            {
              id: "hs-raw-sum",
              title: "拼接结果",
              detail:
                "5 + (-10) = -5，比 5 小。这说明“多走一段”不一定更好，路径完全可以选择在孩子处停止；题目允许路径只包含一个节点，所以负孩子不是必须接上的。"
            },
            {
              id: "hs-raw-why",
              title: "为什么不剪枝会错",
              detail:
                "不剪枝仍可能得到正确答案（因为 best 单独统计），但返回给父的值会被负数污染，导致父的候选偏小，最终 best 可能漏掉更优组合。"
            }
          ]
        },
        {
          id: "mode-clamp",
          label: "剪枝：max(0, −10) = 0",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="剪枝">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-clamp-zero" tabindex="0">
    <rect x="70" y="64" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">left = max(0, −10) = 0：整条负分支被忽略</text>
  </g>
  <g data-hotspot="hs-clamp-parent" tabindex="0">
    <circle cx="380" cy="180" r="28" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="186" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
  </g>
  <g data-hotspot="hs-clamp-sum" tabindex="0">
    <rect x="70" y="250" width="620" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="278" text-anchor="middle" font-size="14" fill="var(--text-primary)">父路径和 = 5 + 0 = 5，保留最大值</text>
  </g>
  <g data-hotspot="hs-clamp-best" tabindex="0">
    <rect x="70" y="310" width="620" height="24" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="327" text-anchor="middle" font-size="12" fill="var(--text-primary)">注意：best 仍可为负，剪枝只作用于 gain</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-clamp-zero",
              title: "归零",
              detail:
                "max(0, -10) = 0，等价于“这段路我不走”。父节点拿到的贡献是非负的，不会因为孩子而变小；如果父节点还有别的正孩子，也能继续正常叠加。"
            },
            {
              id: "hs-clamp-parent",
              title: "父节点 5",
              detail:
                "剪枝后父节点的路径和就是 5，保持了它自己的最大值；如果父节点还有别的正孩子，也能继续叠加。"
            },
            {
              id: "hs-clamp-sum",
              title: "结果",
              detail:
                "5 + 0 = 5 优于不剪枝的 -5。对每个节点都这样做，最终 best 不会漏掉最优组合；剪枝只改变返回给父的值，不改变已经记录的答案。"
            },
            {
              id: "hs-clamp-best",
              title: "剪枝不剪答案",
              detail:
                "best 是对拐弯路径的独立记录，可能是负数；剪枝只影响向上返回值。全负树时 best 仍取最接近 0 的单节点值。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "raw", label: "原始贡献" },
        { name: "clamped", label: "剪枝贡献" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-postorder-gain",
      title: "主解法：后序 gain + 全局 best",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景逐节点演示标准的树形 DP：递归左右得到 gain，剪掉负数，用拐弯路径更新 best，再返回单链贡献。树节点徽章显示每个完成的 gain，侧栏显示全局 best，完整覆盖“全负树”的边界。",
      presets: [
        { label: "常规：小树", value: "1,2,3", explanation: "最优路径 2→1→3，答案 6。" },
        { label: "边界：单负节点", value: "-3", explanation: "答案 -3，提醒 best 不能初始化为 0。" },
        { label: "反直觉：负根大树", value: "-10,9,20,null,null,15,7", explanation: "最优 42 不经过根，根为负也不能放弃子树。" }
      ],
      inputHint: {
        hint: "输入层序数组，例如：-10,9,20,null,null,15,7",
        placeholder: "例如: -10,9,20,null,null,15,7",
        example: "-10,9,20,null,null,15,7",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}，null 表示空孩子；空串、非法字符、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "best 从负无穷开始。",
          "3": "gain 递归函数。",
          "5": "空节点贡献 0。",
          "7": "左贡献剪掉负数。",
          "8": "右贡献剪掉负数。",
          "9": "拐弯路径更新 best。",
          "10": "只向上返回一条链。",
          "11": "启动递归。",
          "12": "返回答案。"
        },
        js: {
          "2": "best 初始 -Infinity。",
          "3": "gain 定义。",
          "4": "空节点返回 0。",
          "5": "左剪枝。",
          "6": "右剪枝。",
          "7": "更新全局最优。",
          "8": "返回直链。",
          "10": "启动。",
          "11": "返回。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：best 是所有已处理节点作为最高点的最大路径和；gain 是从当前节点向下的最大单链。",
      quizPromptCount: 1,
      ariaLabel: "最大路径和动画舞台：树节点显示 gain 徽章，侧栏显示全局 best 与拐弯候选。"
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力枚举每个拐点",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "本场景对每个节点重新求左右高度，再把候选路径和画成柱状图并追踪历史 best。重复计算让链状树退化到 O(n²)，折线与柱状对比清楚显示“缓存 gain”能省掉多少工作。",
      presets: [
        { label: "常规：小树", value: "1,2,3", explanation: "三个拐点，重复高度计算很少。" },
        { label: "边界：单节点", value: "-3", explanation: "只有一个候选 -3。" },
        { label: "反直觉：链状树", value: "1,2,3,4,5", explanation: "每个祖先都重算整条链，总访问量平方级。" }
      ],
      inputHint: {
        hint: "输入层序数组，例如：1,2,3",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；非法输入返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "best 初始负无穷。",
          "4": "高度递归。",
          "6": "单链最大值。",
          "8": "枚举拐点。",
          "11": "左高。",
          "12": "右高。",
          "13": "更新候选。",
          "14": "递归左。",
          "15": "递归右。",
          "17": "返回答案。"
        },
        js: {
          "2": "best 初始。",
          "4": "height 递归。",
          "6": "单链。",
          "8": "visit 枚举。",
          "11": "左高。",
          "12": "右高。",
          "13": "更新。",
          "14": "左递归。",
          "15": "右递归。",
          "17": "返回。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每枚举一个拐点，best 是已有候选的最大值。",
      quizPromptCount: 1,
      ariaLabel: "暴力最大路径和动画舞台：柱状候选与历史最优折线同步增长。"
    },
    {
      id: "scene-variant-prune",
      title: "变式：剪枝 vs 不剪枝的向上贡献",
      kind: "variant",
      visualizerType: "stack-queue",
      summary:
        "本场景同时维护未剪枝与剪枝两套 gain：栈面板显示递归路径，两个队列显示各自返回值。逐节点比较候选和，直观看到负贡献如何被 max(0, ·) 消除，以及 best 为何仍需负无穷初值。",
      presets: [
        { label: "常规：一正一负", value: "5,-10,6", explanation: "不剪枝根候选 1，剪枝候选 11。" },
        { label: "边界：全负单节点", value: "-3", explanation: "两者都返回 -3，best 也是 -3。" },
        { label: "反直觉：全负树", value: "-2,-3,-4", explanation: "剪枝让 gain 归零，但 best 仍取最大单节点 -2。" }
      ],
      inputHint: {
        hint: "输入层序数组，例如：5,-10,6",
        placeholder: "例如: 5,-10,6",
        example: "5,-10,6",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；非法输入返回温和错误。`
      },
      parseInput,
      code: { py: VARIANT_CODE_PY, js: VARIANT_CODE_JS },
      lineNotes: {
        py: {
          "2": "best 负无穷。",
          "3": "gain 函数。",
          "5": "空节点 0。",
          "7": "原始左值。",
          "8": "原始右值。",
          "9": "剪枝左。",
          "10": "剪枝右。",
          "11": "拐弯更新。",
          "12": "返回直链。",
          "13": "启动。",
          "14": "返回。"
        },
        js: {
          "2": "best 初始。",
          "3": "gain。",
          "4": "空返回 0。",
          "5": "raw 左。",
          "6": "raw 右。",
          "7": "剪枝左。",
          "8": "剪枝右。",
          "9": "更新 best。",
          "10": "返回单链。",
          "12": "启动。",
          "13": "返回。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：剪枝 gain 始终不小于对应 raw gain；best 分别记录两种版本的最大候选。",
      quizPromptCount: 1,
      ariaLabel: "剪枝对比动画舞台：递归栈与两条 gain 队列同屏，高亮负数被剪掉的时刻。"
    }
  ],

  pitfalls: [
    {
      title: "best 初始化为 0",
      badHtml: "<p>错误做法：best = 0，认为空路径和为 0。</p>",
      goodHtml: "<p>正确做法：best = -∞，路径至少包含一个节点。</p>",
      badCode: "best = 0",
      goodCode: "best = float('-inf')",
      why: "全负树的答案应为最接近 0 的负数；从 0 开始会错误返回 0。"
    },
    {
      title: "把拐弯路径返回给父节点",
      badHtml: "<p>错误做法：return val + left + right。</p>",
      goodHtml: "<p>正确做法：return val + max(left, right)。</p>",
      badCode: "return node.val + left + right",
      goodCode: "return node.val + max(left, right)",
      why: "父节点最多接一条链；返回两条链会让同一节点在父路径中被重复使用，形成非法分叉。"
    },
    {
      title: "忘记剪掉负孩子",
      badHtml: "<p>错误做法：直接 left = gain(node.left)。</p>",
      goodHtml: "<p>正确做法：left = max(0, gain(node.left))。</p>",
      badCode: "left = gain(node.left)\nright = gain(node.right)",
      goodCode: "left = max(0, gain(node.left))\nright = max(0, gain(node.right))",
      why: "负贡献接到父路径只会让和更小；剪枝保证不选负分支，但 best 仍单独保留负数答案。"
    }
  ],

  interview: [
    {
      question: "为什么不能直接返回以当前节点为最高点的最优路径？",
      answer:
        "父节点只能接住一条向下链，如果返回已经拐弯的路径，父节点再拼接就会让路径出现第三次分叉，节点被重复使用。正确做法是把拐弯路径记入全局 best，只返回单链 gain。",
      followUp: "如果路径允许重复节点，答案会怎样？"
    },
    {
      question: "如果要求输出路径本身而不只是和，怎么改？",
      answer:
        "在 best 更新时保存左右链的具体节点列表（或父指针），最后拼接。为了 O(n) 空间，可以保存每个 gain 对应的链头与长度，答案路径由 left 链、当前节点、right 链组成；必要时再反向遍历重建。",
      followUp: "如何在剪枝后仍知道被选的链是哪一个？"
    },
    {
      question: "本题与二叉树的直径（LC 543）有什么异同？",
      answer:
        "两者都是后序返回单链、全局记录拐弯：直径的边权为 1，返回 max(左,右)+1，答案记录 left+right；最大路径和加入节点权值，返回 val+max(left,right)，并用 max(0,·) 剪枝。结构完全同构，只是数值规则不同。",
      followUp: "如果边权也可为负，直径题要如何改？"
    }
  ],

  quiz: [
    {
      question: "每个节点向父节点返回的是什么？",
      options: ["一条向下的最大单链", "拐弯后的完整路径", "整棵子树的节点和"],
      answerIndex: 0,
      explanation: "父节点只能接一条链，返回拐弯路径会重复使用节点。"
    },
    {
      question: "best 应该初始化为什么？",
      options: ["负无穷", "0", "根节点值"],
      answerIndex: 0,
      explanation: "路径至少一个节点且可能全负，0 会掩盖真实负数答案。"
    },
    {
      question: "max(0, gain) 的作用是？",
      options: ["剪掉负贡献", "保证返回值是正数", "让递归更慢"],
      answerIndex: 0,
      explanation: "负孩子接到父路径只会变小，0 表示不选。"
    },
    {
      question: "主解法的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(n log n)"],
      answerIndex: 0,
      explanation: "每个节点只进入一次，gain 缓存了子树结果。"
    },
    {
      question: "全负树 [-2,-3,-4] 的答案最可能是？",
      options: ["-2", "0", "-9"],
      answerIndex: 0,
      explanation: "必须选至少一个节点，最优是最大的单节点 -2。"
    }
  ],

  relatedProblems: [
    { id: "lc0543", reason: "二叉树的直径，同样的“后序返回单链 + 全局最优”骨架。" },
    { id: "lc0437", reason: "另一类树路径题，用前缀和统计目标和，可对比路径定义。" },
    { id: "lc0236", reason: "后序返回代表的经典题，与本篇返回 gain 形成对照。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
