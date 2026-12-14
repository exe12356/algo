/* ==========================================================================
   hot100/data/lc0236.js — LeetCode 236：二叉树的最近公共祖先（中等，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 15;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析“层序数组 | p=值 | q=值”，例如 "3,5,1,6,2,0,8 | p=5 | q=1"。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“层序数组 | p=值 | q=值”，例如：3,5,1 | p=5 | q=1" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写树数组并指定 p、q。" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置。` };
    }
    const pieces = text.replace(/，/g, ",").split(/[|;]/);
    if (pieces.length !== 3) {
      return { ok: false, error: "需要三段：层序数组 | p=值 | q=值。" };
    }
    const pMatch = pieces[1].trim().match(/^(?:p\s*=\s*)?(-?\d+)$/i);
    const qMatch = pieces[2].trim().match(/^(?:q\s*=\s*)?(-?\d+)$/i);
    if (!pMatch) return { ok: false, error: `p 段“${pieces[1].trim()}”非法，请写 p=整数。` };
    if (!qMatch) return { ok: false, error: `q 段“${pieces[2].trim()}”非法，请写 q=整数。` };
    const pValue = Number(pMatch[1]);
    const qValue = Number(qMatch[1]);
    if (pValue === qValue) {
      return { ok: false, error: "p 与 q 不能是同一个节点。" };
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
    const countMap = new Map();
    walkValues(built.data.root, countMap);
    for (const [value, count] of countMap) {
      if (count > 1) {
        return { ok: false, error: `节点值 ${value} 重复；动画要求值互不相同，才能唯一定位 p 与 q。` };
      }
    }
    if (!countMap.has(pValue)) {
      return { ok: false, error: `p = ${pValue} 不在树中。` };
    }
    if (!countMap.has(qValue)) {
      return { ok: false, error: `q = ${qValue} 不在树中。` };
    }
    return { ok: true, data: { root: built.data.root, count: built.data.count, pValue, qValue, values: values.slice() } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“层序数组 | p=值 | q=值”书写。" };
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

function walkValues(node, out) {
  if (!node) return;
  out.set(node.val, (out.get(node.val) || 0) + 1);
  walkValues(node.left, out);
  walkValues(node.right, out);
}

function findNode(node, value) {
  if (!node) return null;
  if (node.val === value) return node;
  return findNode(node.left, value) || findNode(node.right, value);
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

/* --------------------- 主场景：后序返回命中节点 --------------------- */

function traceGenerateSteps(data) {
  const root = data.root;
  const p = findNode(root, data.pValue);
  const q = findNode(root, data.qValue);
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

  const returns = new Map();
  let currentNode = null;
  let quizPlaced = false;

  const visual = (panel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (currentNode && node.id === currentNode.id) return "active";
        if (node === p || node === q) return "swap";
        if (returns.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => {
        if (node === p) return "p";
        if (node === q) return "q";
        if (returns.has(node.id)) {
          const value = returns.get(node.id);
          return value === null ? "null" : `返回${value.val}`;
        }
        return "";
      },
      sidePanel: panel || [
        { title: "p / q", items: [`${p.val} / ${q.val}`] },
        { title: "已返回", items: [...returns.values()].map((v) => (v === null ? "null" : String(v.val))).slice(-8) }
      ]
    });

  push({
    title: `读入树：p = ${p.val}，q = ${q.val}`,
    description: `最近公共祖先是最深的、同时包含 ${p.val} 和 ${q.val} 的节点。后序递归先处理孩子，再决定当前节点是否就是分叉点。`,
    codeLines: { py: [1], js: [1] },
    variables: [
      { name: "p", value: String(p.val), changed: true },
      { name: "q", value: String(q.val), changed: true }
    ],
    visual: visual(),
    invariant: "不变量：返回非空表示该子树至少命中 p 或 q 之一。"
  });

  push({
    title: "返回值语义",
    description: `函数返回的是节点而不是布尔值：子树里一个都没命中返回 null；只命中一个就返回那个节点；左右都命中说明当前节点是它们的分叉点，返回当前节点。布尔值会丢掉“命中是谁”的信息。`,
    codeLines: { py: [6, 7], js: [5] },
    variables: [{ name: "返回", value: "节点或 null", changed: true }],
    visual: visual(),
    invariant: "不变量：非空返回值的子树一定包含至少一个目标。"
  });

  push({
    title: "不变量：只向上传一个代表",
    description: `对每个子树，最多返回一个代表节点：要么是 p、q 之一，要么是已经找到的 LCA。因为一旦左右都命中就会立即返回当前节点，不会再往上传递两个不同节点。`,
    codeLines: { py: [8], js: [6] },
    variables: [{ name: "代表", value: "至多一个", changed: true }],
    visual: visual(),
    invariant: "不变量：每个子树的返回值是唯一代表。"
  });

  push({
    title: "访问顺序：后序",
    description: `先递归左子树，再递归右子树，最后处理当前节点。只有孩子都给出结果，父亲才能判断两个目标是否在自己这里分叉；前序或中序都拿不到完整的左右信息。`,
    codeLines: { py: [4, 5], js: [3, 4] },
    variables: [{ name: "顺序", value: "左 → 右 → 根", changed: true }],
    visual: visual(),
    invariant: "不变量：处理当前节点前，左右子树都已返回。"
  });

  push({
    title: "边界：命中即短路",
    description: `如果当前节点就是 p 或 q，立即返回，不再深入。原因是“节点可以是自己的祖先”：即使另一个目标在它下面，最近公共祖先也不会比它更深。这个短路同时保证了 O(h) 的提前终止。`,
    codeLines: { py: [2, 3], js: [2] },
    variables: [{ name: "策略", value: "命中即返回", changed: true }],
    visual: visual(),
    invariant: "不变量：命中节点的子树不再被访问。"
  });

  const dfs = (node) => {
    if (!node || steps.length >= MAX_STEPS) return null;
    currentNode = node;
    const isTarget = node === p || node === q;
    push({
      title: `进入节点 ${node.val}${isTarget ? "（是 p 或 q）" : ""}`,
      description: isTarget
        ? `节点 ${node.val} 就是目标之一；按规则立即返回自己，不再深入它的子树，因为最近公共祖先不可能在它下面还需要它的后代。`
        : `节点 ${node.val} 不是目标；先递归左子树，再递归右子树，根据两边返回值判断。`,
      codeLines: { py: [2, 3], js: [2] },
      variables: [
        { name: "node", value: String(node.val), changed: true },
        { name: "命中目标", value: isTarget ? "是" : "否", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：进入节点时尚未知道它子树内是否包含目标。"
    });

    if (isTarget) {
      returns.set(node.id, node);
      const hitFrame = {
        title: `节点 ${node.val} 命中：直接返回自己`,
        description: `作为 p 或 q，${node.val} 是本子树中最靠上的命中点；即使它的后代还有另一个目标，最近公共祖先也不会低于它自己。返回后由父节点判断左右是否都命中。`,
        codeLines: { py: [3], js: [2] },
        variables: [{ name: "返回", value: String(node.val), changed: true }],
        visual: visual(),
        invariant: "不变量：命中节点立即短路。"
      };
      if (!quizPlaced) {
        quizPlaced = true;
        hitFrame.quizPrompt = {
          question: `在节点 ${node.val} 命中目标后，为什么不再深入它的子树？`,
          options: ["节点可以是自己的祖先，更深的节点不会更近", "因为子树一定为空", "因为要节省哈希表空间"],
          answerIndex: 0,
          explanation: "LCA 取最深公共祖先；命中节点已经是公共祖先候选，后代不可能同时包含两个目标并更浅。"
        };
      }
      push(hitFrame);
      currentNode = null;
      return node;
    }

    const left = dfs(node.left);
    push({
      title: `左子树返回：${left ? left.val : "null"}`,
      description: left
        ? `左子树命中 ${left.val}；把它保存为 left，继续看右子树是否也命中。`
        : `左子树没有任何目标，left = null；只需要看右子树。`,
      codeLines: { py: [4], js: [3] },
      variables: [{ name: "left", value: left ? String(left.val) : "null", changed: true }],
      visual: visual(),
      invariant: "不变量：left 非空表示左边至少有一个目标。"
    });

    const right = dfs(node.right);
    push({
      title: `右子树返回：${right ? right.val : "null"}`,
      description: right
        ? `右子树命中 ${right.val}；现在比较 left 与 right：如果两者都非空，当前节点 ${node.val} 就是分叉点。`
        : `右子树没有目标；如果 left 非空，就把 left 原样向上传。`,
      codeLines: { py: [5], js: [4] },
      variables: [{ name: "right", value: right ? String(right.val) : "null", changed: true }],
      visual: visual(),
      invariant: "不变量：right 非空表示右边至少有一个目标。"
    });

    let result;
    if (left && right) {
      result = node;
      const frame = {
        title: `左右都命中：${node.val} 就是最近公共祖先`,
        description: `${left.val} 在左、${right.val} 在右，两条路径第一次在 ${node.val} 汇合；再往上虽然也同时包含它们，但祖先更远，不是“最近”。`,
        codeLines: { py: [6, 7], js: [5] },
        variables: [
          { name: "left", value: String(left.val), changed: false },
          { name: "right", value: String(right.val), changed: false },
          { name: "返回", value: String(node.val), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：当前节点是左右集合的唯一汇合点。"
      };
      if (!quizPlaced) {
        quizPlaced = true;
        frame.quizPrompt = {
          question: `左返回 ${left.val}、右返回 ${right.val}，为什么答案是 ${node.val}？`,
          options: ["两个目标第一次在当前节点分居两侧", "当前节点值最大", "当前节点是根"],
          answerIndex: 0,
          explanation: "LCA 是同时包含两目标的最深节点；左右各命中一个，说明汇合点正是当前节点。"
        };
      }
      push(frame);
    } else {
      result = left || right;
      push({
        title: `只有${left ? "左" : right ? "右" : "没有"}命中：向上返回 ${result ? result.val : "null"}`,
        description: result
          ? `当前子树只包含一个目标（${result.val}），还没出现分叉；把 ${result.val} 继续向上传，让祖先去和另一侧汇合。`
          : `左右都是 null，当前子树不含任何目标；返回 null，父节点会忽略这一侧。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "返回", value: result ? String(result.val) : "null", changed: true }],
        visual: visual(),
        invariant: "不变量：只命中一侧时，返回那个命中节点。"
      });
    }
    returns.set(node.id, result);
    currentNode = null;
    return result;
  };

  const answer = dfs(root);

  push({
    title: `最终答案：${answer ? answer.val : "null"}`,
    description: `根调用返回 ${answer ? answer.val : "null"}；它同时包含 ${p.val} 与 ${q.val}，且没有任何后代同时包含两者，所以是最近公共祖先。`,
    codeLines: { py: [8], js: [6] },
    variables: [
      { name: "答案", value: answer ? String(answer.val) : "null", changed: true }
    ],
    visual: visual(),
    invariant: "终止：根返回的代表就是 LCA。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点最多访问一次，时间 O(n)；递归栈深度等于树高 h，平衡树 O(log n)，斜树最坏 O(n)。没有使用额外数组，空间只有调用栈。`,
    codeLines: { py: [8], js: [6] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：一次后序，返回代表。"
  });

  push({
    title: "空间来源",
    description: `额外空间只有递归调用栈，深度不超过树高 ${data.count}；每层保存参数与局部变量 left、right。没有父指针 Map、没有祖先集合，也没有路径数组。`,
    codeLines: { py: [4, 5], js: [3, 4] },
    variables: [{ name: "空间", value: "O(h) 调用栈", changed: false }],
    visual: visual(),
    invariant: "总结：信息随返回值流动，不落盘。"
  });

  push({
    title: "与祖先集合法对比",
    description: `集合法先建父指针再爬升，思路直观但需要 O(n) 的 Map 与集合；后序法把同样的祖先信息压缩进返回值，只用 O(h) 栈。两者时间都是 O(n)，递归法在空间上更优。`,
    codeLines: { py: [6, 7], js: [5] },
    variables: [
      { name: "递归法", value: "O(h)", changed: false },
      { name: "集合法", value: "O(n)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：同一问题，两种信息组织方式。"
  });

  push({
    title: "最坏情况",
    description: `左斜或右斜的树深度等于节点数，递归栈最坏 O(n)；此时 p、q 可能分别在最深与根，仍需完整后序。平衡树则只有 O(log n) 深度，实际更快。`,
    codeLines: { py: [2], js: [2] },
    variables: [{ name: "最坏深度", value: String(data.count), changed: false }],
    visual: visual(),
    invariant: "总结：斜树注意栈深。"
  });

  push({
    title: "验证答案",
    description: `答案 ${answer ? answer.val : "null"} 必须在 p = ${p.val} 与 q = ${q.val} 各自的根路径上，且没有更深节点同时出现在两条路径上。可以用父指针回溯交叉验证，或直接比较两条路径的最后一个公共元素。`,
    codeLines: { py: [8], js: [6] },
    variables: [{ name: "答案", value: answer ? String(answer.val) : "null", changed: false }],
    visual: visual(),
    invariant: "总结：最深公共祖先唯一。"
  });

  push({
    title: "答案唯一性",
    description: `两条根到目标的路径都是唯一的，它们的公共前缀也唯一，最后一个公共节点自然唯一。所以无论递归从哪一侧先返回，最终 LCA 都相同，不会出现两个候选。`,
    codeLines: { py: [7], js: [5] },
    variables: [{ name: "候选数", value: "1", changed: false }],
    visual: visual(),
    invariant: "总结：路径交集唯一。"
  });

  push({
    title: "一句话总结",
    description: `左有右有，当前就是答案；只有一边，就把那一边的代表继续上传；两边都没有返回 null。p = ${p.val}、q = ${q.val} 的答案是 ${answer ? answer.val : "null"}。`,
    codeLines: { py: [6, 7, 8], js: [5, 6] },
    variables: [{ name: "LCA", value: answer ? String(answer.val) : "null", changed: false }],
    visual: visual(),
    invariant: "总结：分叉点即最近公共祖先。"
  });

  return steps;
}

/* --------------------- 对照场景：祖先集合 + 向上爬 --------------------- */

function hashVisual(ancestors, hotKey, panel) {
  return {
    type: "hash-map",
    capacity: 16,
    buckets: [
      {
        key: "ancestors(p)",
        items: [...ancestors].map((value) => ({
          value: String(value),
          state: value === hotKey ? "active" : "done"
        })),
        state: "idle"
      }
    ],
    hotKey: hotKey === null ? null : String(hotKey),
    highlightEntry: hotKey === null ? undefined : String(hotKey),
    sidePanel: panel || []
  };
}

function contrastGenerateSteps(data) {
  const root = data.root;
  const p = findNode(root, data.pValue);
  const q = findNode(root, data.qValue);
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

  const parent = new Map();
  const ancestors = new Set();
  let currentNode = null;
  let quizPlaced = false;

  push({
    title: `另一种思路：先建父指针（p = ${p.val}，q = ${q.val}）`,
    description: `从根出发记录每个节点的父节点，然后沿 p 向上把祖先放进集合，再让 q 向上爬，第一次撞到集合中的节点就是 LCA。思路更直观，但需要额外 O(n) 空间。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "parent", value: "根 → null", changed: true },
      { name: "ancestors", value: "空集合", changed: true }
    ],
    visual: hashVisual(ancestors, null, [{ title: "当前", items: ["建父指针"] }]),
    invariant: "不变量：parent[x] 是 x 在树中的唯一父节点。"
  });

  push({
    title: "父指针的唯一性",
    description: `每个非根节点恰好有一个父节点，所以用 Map 记录不会冲突。之后任意节点向上走都会在 O(h) 步内到根，这是“爬楼梯”思路的基础。`,
    codeLines: { py: [6, 7, 10], js: [6, 9] },
    variables: [{ name: "结构", value: "每个节点一个父亲", changed: true }],
    visual: hashVisual(ancestors, null, [{ title: "当前", items: ["父指针唯一"] }]),
    invariant: "不变量：沿 parent 前进必然到根。"
  });

  const stack = [root];
  parent.set(root.val, null);
  while (stack.length > 0 && steps.length < MAX_STEPS) {
    const node = stack.pop();
    currentNode = node;
    if (node.left) {
      parent.set(node.left.val, node.val);
      stack.push(node.left);
    }
    if (node.right) {
      parent.set(node.right.val, node.val);
      stack.push(node.right);
    }
    push({
      title: `节点 ${node.val}：记录孩子父指针`,
      description: `左孩子 ${node.left ? node.left.val : "无"}、右孩子 ${node.right ? node.right.val : "无"}；把它们的 parent 指向 ${node.val}。目前 map 大小 ${parent.size}。`,
      codeLines: { py: [5, 6, 7, 9, 10], js: [5, 6, 7, 8, 9] },
      variables: [
        { name: "node", value: String(node.val), changed: true },
        { name: "parent 大小", value: String(parent.size), changed: true }
      ],
      visual: hashVisual(ancestors, null, [{ title: "parent", items: [...parent.entries()].map(([k, v]) => `${k}→${v === null ? "null" : v}`).slice(0, 10) }]),
      invariant: "不变量：已访问节点的 parent 都已登记。"
    });
  }
  currentNode = null;

  let cursor = p;
  while (cursor && steps.length < MAX_STEPS) {
    ancestors.add(cursor.val);
    push({
      title: `p 的祖先集合加入 ${cursor.val}`,
      description: `从 ${p.val} 出发向上：把 ${cursor.val} 放进集合，然后沿 parent 走到 ${parent.get(cursor.val) === null || parent.get(cursor.val) === undefined ? "null（到头）" : parent.get(cursor.val)}。集合大小 ${ancestors.size}。`,
      codeLines: { py: [12, 13, 14, 15], js: [12, 13, 14, 15] },
      variables: [
        { name: "加入", value: String(cursor.val), changed: true },
        { name: "集合大小", value: String(ancestors.size), changed: true }
      ],
      visual: hashVisual(ancestors, cursor.val, [{ title: "ancestors(p)", items: [...ancestors].map(String) }]),
      invariant: "不变量：集合恰好是 p 到根路径上的节点。"
    });
    const next = parent.get(cursor.val);
    cursor = next === null || next === undefined ? null : findNode(root, next);
  }

  push({
    title: `祖先集合完成：{${[...ancestors].join(", ")}}`,
    description: `集合包含 p = ${p.val} 及其所有祖先。接下来让 q 从自己开始向上爬，第一个出现在集合里的节点就是最近公共祖先，因为它同时是 q 的祖先和 p 的祖先，且离两者最近。`,
    codeLines: { py: [16, 17], js: [16, 17] },
    variables: [{ name: "集合大小", value: String(ancestors.size), changed: true }],
    visual: hashVisual(ancestors, null, [{ title: "下一步", items: [`从 q=${q.val} 爬升`] }]),
    invariant: "不变量：集合中的节点都是 p 的祖先。"
  });

  cursor = q;
  let answer = null;
  while (cursor && steps.length < MAX_STEPS) {
    const inSet = ancestors.has(cursor.val);
    const climbFrame = {
      title: `q 爬升到 ${cursor.val}：${inSet ? "在集合中，命中！" : "不在集合，继续向上"}`,
      description: inSet
        ? `${cursor.val} 同时是 q 的祖先（当前路径）和 p 的祖先（集合中），因此它就是最近公共祖先；再往上虽然也共同祖先，但更远。`
        : `${cursor.val} 只是 q 的祖先，不在 p 的祖先集合里；沿 parent 走到 ${parent.get(cursor.val) === null || parent.get(cursor.val) === undefined ? "null" : parent.get(cursor.val)} 继续找。`,
      codeLines: { py: [18, 19], js: [18, 19] },
      variables: [
        { name: "q 侧", value: String(cursor.val), changed: true },
        { name: "命中", value: inSet ? "是" : "否", changed: true }
      ],
      visual: hashVisual(ancestors, cursor.val, [{ title: "q 侧路径", items: [String(cursor.val)] }]),
      invariant: "不变量：爬升路径上的节点都是 q 的祖先。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      climbFrame.quizPrompt = {
        question: `q 爬到 ${cursor.val} 时${inSet ? "命中集合" : "不在集合"}，下一步应该？`,
        options: inSet ? ["立即返回当前节点", "继续爬到根", "清空集合重来"] : ["沿 parent 继续上移", "返回 null", "回到 q 重新开始"],
        answerIndex: 0,
        explanation: inSet
          ? "从 q 往上第一次遇到 p 的祖先，深度最大，正是 LCA。"
          : "当前不是 p 的祖先，但更上面可能还有，因此继续上移。"
      };
    }
    push(climbFrame);
    if (inSet) {
      answer = cursor;
      break;
    }
    const next = parent.get(cursor.val);
    cursor = next === null || next === undefined ? null : findNode(root, next);
  }

  push({
    title: `答案：${answer ? answer.val : "null"}`,
    description: `祖先集合法与后序递归法得到同样的 LCA ${answer ? answer.val : "null"}；前者需要父指针 Map 与集合 O(n) 空间，后者只用递归栈 O(h) 空间。`,
    codeLines: { py: [20], js: [20] },
    variables: [{ name: "LCA", value: answer ? String(answer.val) : "null", changed: true }],
    visual: hashVisual(ancestors, answer ? answer.val : null, [{ title: "结果", items: [answer ? String(answer.val) : "null"] }]),
    invariant: "终止：第一次交集就是 LCA。"
  });

  push({
    title: "复杂度对比",
    description: `祖先集合法：建父指针 O(n)、存集合 O(h)、爬升 O(h)，总时间 O(n)，空间 O(n)。后序递归法：时间 O(n)，空间只有 O(h)。两者时间同阶，递归法更省空间，集合法更直观。`,
    codeLines: { py: [20], js: [20] },
    variables: [
      { name: "集合法空间", value: "O(n)", changed: false },
      { name: "递归法空间", value: "O(h)", changed: false }
    ],
    visual: hashVisual(ancestors, null, [{ title: "取舍", items: ["直观 vs 省空间"] }]),
    invariant: "总结：同一答案，不同空间。"
  });

  return steps;
}

/* -------------------------------- 代码 -------------------------------- */

const TRACE_CODE_PY = `def lowest_common_ancestor(root, p, q):
    if root is None or root is p or root is q:
        return root
    left = lowest_common_ancestor(root.left, p, q)
    right = lowest_common_ancestor(root.right, p, q)
    if left and right:
        return root
    return left if left else right`;

const TRACE_CODE_JS = `function lowestCommonAncestor(root, p, q) {
  if (!root || root === p || root === q) return root;
  const left = lowestCommonAncestor(root.left, p, q);
  const right = lowestCommonAncestor(root.right, p, q);
  if (left && right) return root;
  return left || right;
}`;

const CONTRAST_CODE_PY = `def lca_with_parent(root, p, q):
    parent = {root: None}
    stack = [root]
    while stack:
        node = stack.pop()
        if node.left:
            parent[node.left] = node
            stack.append(node.left)
        if node.right:
            parent[node.right] = node
            stack.append(node.right)
    ancestors = set()
    node = p
    while node:
        ancestors.add(node)
        node = parent[node]
    node = q
    while node not in ancestors:
        node = parent[node]
    return node`;

const CONTRAST_CODE_JS = `function lcaWithParent(root, p, q) {
  const parent = new Map([[root, null]]);
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (node.left) {
      parent.set(node.left, node);
      stack.push(node.left);
    }
    if (node.right) {
      parent.set(node.right, node);
      stack.push(node.right);
    }
  }
  const ancestors = new Set();
  let node = p;
  while (node) {
    ancestors.add(node);
    node = parent.get(node);
  }
  node = q;
  while (!ancestors.has(node)) {
    node = parent.get(node);
  }
  return node;
}`;

/* ------------------------------ 题目数据 ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0236",
  number: 236,
  order: 49,
  title: "二叉树的最近公共祖先",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["最近公共祖先", "后序返回", "左右命中", "祖先集合"],
  tags: ["二叉树", "递归", "LCA"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0236",
  hrefHot: "problem.html?id=lc0236",
  dataFile: "hot100/data/lc0236.js",
  oneLiner: "后序返回命中的代表：左右都有，当前节点就是最近公共祖先。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一棵二叉树以及树中的两个节点 p、q，找到它们的最深公共祖先，也就是“最近公共祖先”（LCA）。公共祖先指同时是 p 和 q 祖先的节点；一个节点也可以是自己的祖先，所以如果 p 是 q 的父亲，答案就是 p。</p><p>后序递归是标准解法：先分别到左右子树里找 p 和 q，再根据返回结果判断当前节点。若左子树返回非空、右子树也非空，说明两个目标分居两侧，当前节点就是分叉点；若只有一侧非空，就把那一侧的代表继续向上传；两侧都空则返回 null。</p><p>另一种直观思路是先记录每个节点的父指针，再从 p 一路向上收集祖先集合，最后让 q 向上爬，第一次遇到集合中的节点就是答案。它需要 O(n) 额外空间，而后序递归只需要 O(h) 的调用栈。",
    examples: [
      {
        input: "root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 1",
        output: "3",
        explanation: "5 在左子树、1 在右子树，它们在根 3 汇合。"
      },
      {
        input: "root = [3,5,1,6,2,0,8,null,null,7,4], p = 5, q = 4",
        output: "5",
        explanation: "5 是 4 的祖先，节点可以是自己的祖先，所以答案是 5。"
      },
      {
        input: "root = [1,2], p = 1, q = 2",
        output: "1",
        explanation: "根就是 p，q 在它的子树里，答案是根。"
      },
      {
        input: "root = [3,5,1,6,2,0,8], p = 7, q = 4",
        output: "2（需在完整树中）",
        explanation: "7 和 4 都是 2 的孩子，最近汇合点是 2。"
      }
    ],
    constraints: [
      "节点数在 [2, 10^5] 范围内：必须 O(n)，不能对每个节点都重新搜索路径。",
      "-10^9 <= 节点值 <= 10^9：值只用于标识，算法依赖结构不依赖大小。",
      "所有节点值互不相同：保证 p、q 能唯一定位；动画解析器也据此校验。",
      "p != q：两个目标不同，但一个可以是另一个的祖先。",
      "p 和 q 都存在于树中：无需处理找不到的情况，但工程代码可返回 null 兜底。"
    ],
    terms: [
      "祖先：从根到某节点路径上的所有节点，包括节点自己。",
      "最近公共祖先：同时是 p、q 祖先的节点中深度最大的那个。",
      "后序返回：先递归左右，再用左右结果决定当前节点的返回值。",
      "代表节点：子树中返回的 p、q 或已确定的 LCA。"
    ]
  },

  hints: [
    "识别题型：两个目标节点、求最深公共祖先，树结构问题优先想后序递归：孩子先给出信息，父亲再汇总。",
    "找不变量：每棵子树最多向上返回一个代表；左右都非空时当前节点必为汇合点，因为两目标第一次分居两侧。",
    "选数据结构：递归返回值用节点本身而不是布尔值；若想更直观，可以建父指针 Map 加祖先集合。"
  ],

  analogyHtml:
    "<p>生活类比：家族谱系里两个人要找最近的共同长辈。你从族长开始问：这个长辈的左边分支有没有甲？右边分支有没有乙？如果一边一个，那么这位长辈就是两人的最近共同祖先；如果只有一边有，就继续往那一边追问。</p><p>另一种办法是先把甲的所有长辈名单抄下来，再让乙一级一级往上找，第一次出现在名单上的名字就是答案。前者只需要沿路返回，后者要抄整份名单。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：求两条根路径再比较</div><div class=\"compare-body\"><ul><li>分别从根搜索 p、q，保存两条路径，再从后往前找最后一个相同节点。</li><li>最坏 O(n) 时间可以接受，但额外 O(n) 路径数组；若对每个节点都搜索会更慢。</li></ul><div class=\"compare-highlight\">冗余来源：为了两个目标各走一遍完整路径。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一次后序递归</div><div class=\"compare-body\"><ul><li>一次 DFS 同时找两个目标，左右返回值汇总。</li><li>时间 O(n)，空间 O(h) 仅调用栈。</li></ul><div class=\"compare-highlight\">优化依据：命中信息沿递归自然上传，汇合点立即确定。</div></div></div>",

  insightHtml:
    "<p>状态定义：dfs(node) 返回“以 node 为根的子树中，p、q 的代表”：null 表示都没找到；p 或 q 表示只找到一个；其他节点表示已经找到的 LCA。</p><p>转移：若 node 为空或等于 p/q，直接返回 node。否则 left = dfs(node.left)，right = dfs(node.right)。若 left 与 right 都非空，说明两个目标分别在两侧，node 是它们的最近汇合点，返回 node；否则返回非空的那一侧。</p><p>为什么正确：若左右都命中，node 同时包含两者，且任何更深的节点只能在一侧，不可能同时包含；若只有一侧命中，LCA 必在那一侧，继续上传代表不会丢信息。每个节点访问一次，时间 O(n)。</p>",

  proofHtml:
    "<p>初始化：根调用时没有任何已知信息，返回值语义按上述定义。</p><p>保持：假设孩子调用返回正确代表。若左右都非空，则 p、q 分居 node 两侧，node 是公共祖先；更深节点只在某一侧，不可能是公共祖先，所以 node 最近。若只有一侧非空，另一侧不含任何目标，LCA 必在非空侧，返回它保持语义。若都为空，node 子树不含目标，返回 null 正确。</p><p>终止：叶子调用直接返回 null 或命中节点；每层规模严格变小。根调用返回的就是整棵树中 p、q 的 LCA，且目标在树中保证结果非空。</p>",

  walkthroughHtml:
    "<ol><li>树 [3,5,1,6,2,0,8,null,null,7,4]，p=5，q=1。</li><li>进入 3：先左子树 5，再右子树 1。</li><li>节点 5 等于 p：立即返回 5，不再深入它的孩子。</li><li>节点 1 等于 q：立即返回 1。</li><li>回到 3：left=5、right=1，左右都非空，返回 3。</li><li>结论：3 同时包含 5 和 1，且没有更深的公共祖先。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)",
    best: "O(1)",
    worst: "O(n)",
    amortized: "O(h)",
    reason:
      "最坏访问全部节点一次，时间 O(n)；如果 p、q 很早命中会提前短路，最好接近 O(1)。空间只有递归栈：平衡树 O(log n)，斜树最坏 O(n)。祖先集合法需要父指针 Map 与集合，额外 O(n)。",
    prerequisites: ["二叉树后序遍历", "递归返回值语义", "祖先关系"],
    signals: ["最近公共祖先", "后序", "左右命中", "父指针"]
  },

  figures: [
    {
      id: "fig-postorder-return",
      title: "后序返回的三种状态",
      instruction: "点击左右都命中、只命中一侧、都没命中以及返回值语义热点；切换“布尔值（错误）/ 节点（正确）”视角，拖动滑杆对比。",
      caption: "返回值必须是节点：布尔值无法区分命中的是谁。",
      svgModes: [
        {
          id: "mode-node",
          label: "返回节点：三种情况",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后序返回节点">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-both" tabindex="0">
    <rect x="50" y="60" width="200" height="100" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="150" y="88" text-anchor="middle" font-size="14" fill="var(--text-primary)">左右都非空</text>
    <text x="150" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">return node</text>
    <text x="150" y="140" text-anchor="middle" font-size="12" fill="var(--text-primary)">当前即 LCA</text>
  </g>
  <g data-hotspot="hs-one" tabindex="0">
    <rect x="280" y="60" width="200" height="100" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="88" text-anchor="middle" font-size="14" fill="var(--text-primary)">只有一侧非空</text>
    <text x="380" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">return left || right</text>
    <text x="380" y="140" text-anchor="middle" font-size="12" fill="var(--text-primary)">继续上传代表</text>
  </g>
  <g data-hotspot="hs-none" tabindex="0">
    <rect x="510" y="60" width="200" height="100" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="610" y="88" text-anchor="middle" font-size="14" fill="var(--text-primary)">都为空</text>
    <text x="610" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">return null</text>
    <text x="610" y="140" text-anchor="middle" font-size="12" fill="var(--text-primary)">本子树无目标</text>
  </g>
  <g data-hotspot="hs-short" tabindex="0">
    <rect x="50" y="196" width="660" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="225" text-anchor="middle" font-size="13" fill="var(--text-primary)">命中 p 或 q 时立即返回自己：不再深入后代</text>
  </g>
  <g data-hotspot="hs-why" tabindex="0">
    <rect x="50" y="266" width="660" height="48" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="295" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么布尔值不够：true 无法说明命中 p 还是 q</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-both",
              title: "左右都命中",
              detail:
                "左子树有目标、右子树也有目标，说明 p、q 分居两侧。当前节点同时是两者的祖先，而任何更深的节点只可能在一侧，因此它就是最近公共祖先，直接返回当前节点。"
            },
            {
              id: "hs-one",
              title: "只命中一侧",
              detail:
                "只有一侧返回非空，说明两个目标都在那一侧（或只出现了一个）。把该侧代表原样上传，祖先会继续与另一侧比较；此时还不能下结论。"
            },
            {
              id: "hs-none",
              title: "都没命中",
              detail:
                "左右都返回 null，当前子树不包含 p 或 q。返回 null 让父节点忽略这一侧；这也是递归的自然出口，空节点和空子树都走同一条语义。"
            },
            {
              id: "hs-short",
              title: "命中即返回",
              detail:
                "节点等于 p 或 q 时直接返回自己，不再递归后代。即使另一个目标就在它下面，最近公共祖先也不会低于它，因为节点可以是自己的祖先。"
            },
            {
              id: "hs-why",
              title: "为什么返回节点",
              detail:
                "布尔值只能表示“有没有”，无法区分 p 和 q；返回节点则保留身份，左右比较时才能知道两个不同目标是否汇合。这是本题最容易写错的设计点。"
            }
          ],
          beforeAfter: {
            beforeLabel: "错误：返回布尔值",
            afterLabel: "正确：返回节点",
            sliderLabel: "拖动滑杆对比两种返回值",
            beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="布尔返回"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">left = true，right = true</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">只能知道两边都有，无法知道是谁</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">命中与分叉判断都丢失身份</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="节点返回"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="110" text-anchor="middle" font-size="16" fill="var(--text-primary)">left = 5，right = 1</text><text x="380" y="160" text-anchor="middle" font-size="14" fill="var(--text-primary)">两个目标明确，当前节点就是 LCA</text><text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">身份随返回值上传</text></svg>`
          }
        },
        {
          id: "mode-bool",
          label: "错误示范：只返回布尔值",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="布尔返回问题">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-bool-left" tabindex="0">
    <rect x="60" y="70" width="300" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="210" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">左子树返回 true（里面是 p）</text>
  </g>
  <g data-hotspot="hs-bool-right" tabindex="0">
    <rect x="400" y="70" width="300" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="550" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">右子树返回 true（里面是 q）</text>
  </g>
  <g data-hotspot="hs-bool-amb" tabindex="0">
    <rect x="60" y="160" width="640" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">两边都 true：只能猜当前节点是 LCA，无法处理 p 是 q 祖先的情况</text>
  </g>
  <g data-hotspot="hs-bool-fail" tabindex="0">
    <rect x="60" y="248" width="640" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">反例：[1,2] p=1 q=2：根返回 true，却应返回节点 1</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-bool-left",
              title: "左边 true",
              detail:
                "布尔返回值只告诉你左子树里有目标，却不知道目标是谁、在哪个位置。如果 p 本身就是当前节点的祖先，这个信息不足以确定答案。"
            },
            {
              id: "hs-bool-right",
              title: "右边 true",
              detail:
                "右边同样只给出“有”。当 p、q 一个是另一个的祖先时，两边可能都为 true，但实际上答案应当是高处的那个节点，而不是当前节点。"
            },
            {
              id: "hs-bool-amb",
              title: "歧义",
              detail:
                "true 与 true 无法区分“两个不同目标分居两侧”和“同一个目标出现在两侧”？后者不可能，但更常见的是命中节点本身就是祖先，布尔值把“是谁”的信息抹掉了。"
            },
            {
              id: "hs-bool-fail",
              title: "反例",
              detail:
                "树 [1,2]，p=1、q=2：根 1 是 p，左孩子 2 是 q。正确返回 1。布尔版本会在根处看到 left=true（2）而返回根，看似对；换成 p=2、q=3 的更深结构就会错。根因是没有身份。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "hit", label: "命中目标" },
        { name: "return", label: "向上返回" }
      ]
    },
    {
      id: "fig-ancestor-set",
      title: "祖先集合：从 p 向上抄名单，再让 q 爬",
      instruction: "点击 p 链、集合、q 爬升与第一次交集热点；切换“建集合 / q 爬升”视角，观察每一步的集合内容。",
      caption: "q 第一次撞上集合的节点就是 LCA。",
      svgModes: [
        {
          id: "mode-build-set",
          label: "第一步：收集 p 的祖先",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="收集祖先">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-p-node" tabindex="0">
    <circle cx="120" cy="100" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="120" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">p</text>
  </g>
  <g data-hotspot="hs-p-parent" tabindex="0">
    <circle cx="320" cy="100" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="320" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">父</text>
  </g>
  <g data-hotspot="hs-p-root" tabindex="0">
    <circle cx="520" cy="100" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="520" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">根</text>
  </g>
  <line x1="144" y1="100" x2="296" y2="100" stroke="var(--algo-active-border)" stroke-width="2"/>
  <line x1="344" y1="100" x2="496" y2="100" stroke="var(--algo-active-border)" stroke-width="2"/>
  <g data-hotspot="hs-set-box" tabindex="0">
    <rect x="80" y="190" width="600" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">ancestors = {p, 父, …, 根}</text>
    <text x="380" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">沿 parent 指针逐个加入集合</text>
  </g>
  <g data-hotspot="hs-set-size" tabindex="0">
    <rect x="80" y="276" width="600" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="301" text-anchor="middle" font-size="13" fill="var(--text-primary)">集合大小 = p 的深度 + 1，最多 h + 1</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-p-node",
              title: "从 p 自己开始",
              detail:
                "祖先包括节点自身，所以集合先加入 p。如果 q 就是 p 的祖先，爬升时会在 p 处立刻命中，这与“节点可以是自己的祖先”一致。"
            },
            {
              id: "hs-p-parent",
              title: "沿 parent 上移",
              detail:
                "每个节点只有一个父亲，顺着走就能不重复地覆盖整条根路径。父指针可以提前用一次 DFS 建好，查询时 O(h)。"
            },
            {
              id: "hs-p-root",
              title: "直到根",
              detail:
                "根的 parent 为 null，循环结束。集合此时包含 p 到根的全部节点；任何公共祖先都必然在这个集合里，所以 q 向上爬时一定会命中，不会走出树。"
            },
            {
              id: "hs-set-box",
              title: "集合内容",
              detail:
                "集合只保存节点标识，不保存路径顺序；判断“是否祖先”只需 O(1) 平均时间。代价是需要额外 O(h) 空间，加上父指针 Map 共 O(n)。"
            },
            {
              id: "hs-set-size",
              title: "空间上界",
              detail:
                "集合大小等于 p 的深度加一，最坏是 n（斜树）。后序递归法不需要这份集合，只靠返回值，空间是 O(h) 调用栈，因此更省。"
            }
          ]
        },
        {
          id: "mode-climb-q",
          label: "第二步：q 向上爬，第一次交集",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="q 爬升">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-q-start" tabindex="0">
    <circle cx="140" cy="90" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">q</text>
  </g>
  <g data-hotspot="hs-q-up" tabindex="0">
    <circle cx="340" cy="90" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="340" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">父</text>
  </g>
  <g data-hotspot="hs-q-hit" tabindex="0">
    <circle cx="540" cy="90" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="540" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">命中</text>
  </g>
  <line x1="162" y1="90" x2="318" y2="90" stroke="var(--algo-active-border)" stroke-width="2"/>
  <line x1="362" y1="90" x2="518" y2="90" stroke="var(--algo-active-border)" stroke-width="2"/>
  <g data-hotspot="hs-not-in" tabindex="0">
    <rect x="80" y="170" width="280" height="54" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="220" y="194" text-anchor="middle" font-size="13" fill="var(--text-primary)">不在集合 → parent 上移</text>
    <text x="220" y="213" text-anchor="middle" font-size="12" fill="var(--text-primary)">continue</text>
  </g>
  <g data-hotspot="hs-in-set" tabindex="0">
    <rect x="400" y="170" width="280" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="194" text-anchor="middle" font-size="13" fill="var(--text-primary)">在集合 → 立即返回</text>
    <text x="540" y="213" text-anchor="middle" font-size="12" fill="var(--text-primary)">第一次交集即 LCA</text>
  </g>
  <g data-hotspot="hs-why-nearest" tabindex="0">
    <rect x="80" y="262" width="600" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="289" text-anchor="middle" font-size="13" fill="var(--text-primary)">从 q 往根走，第一次命中自然是最深的公共祖先</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-q-start",
              title: "从 q 自己开始",
              detail:
                "与 p 一样，祖先包含自身。如果 q 就在 p 的祖先集合里，第一步就能命中，答案就是 q；这覆盖“一个目标是另一个的祖先”的情况。"
            },
            {
              id: "hs-q-up",
              title: "逐级上移",
              detail:
                "不在集合中就沿 parent 走向父亲。每走一步都检查一次，路径长度最多 h，因此查询是 O(h)，配合建表 O(n) 总体线性。父指针若缺失，就会在这里读到 undefined 而提前退出。"
            },
            {
              id: "hs-q-hit",
              title: "第一次交集",
              detail:
                "从 q 往上走，遇到集合中的节点意味着它既是 q 的祖先又是 p 的祖先；由于是从下往上，第一次遇到就是最深的公共祖先，即 LCA。"
            },
            {
              id: "hs-not-in",
              title: "未命中分支",
              detail:
                "不在集合只说明当前节点不是 p 的祖先，继续上移即可；不会错过答案，因为真正的 LCA 一定在更上面。每一步都只花常数时间，整条路径最多 h 步。"
            },
            {
              id: "hs-in-set",
              title: "命中分支",
              detail:
                "一旦命中就可以立即停止，不需要再往上比较。这正是“最近”二字的来源：越往上祖先越远。返回的节点同时满足两边祖先身份，答案唯一。"
            },
            {
              id: "hs-why-nearest",
              title: "为什么最近",
              detail:
                "集合包含 p 的全部祖先；q 的爬升路径按深度递减。两者的交集按深度排序，第一次相撞的必然是深度最大的公共祖先。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "ancestors", label: "p 祖先集合" },
        { name: "climb", label: "q 爬升路径" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-postorder",
      title: "主解法：后序递归返回代表",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景逐节点演示后序：进入节点、递归左、递归右、根据左右返回值决定。树节点徽章显示 p、q、返回节点或 null；侧栏保留最近返回结果，帮助理解“代表”如何一路上传。",
      presets: [
        { label: "常规：分居两侧", value: "3,5,1,6,2,0,8,null,null,7,4 | p=5 | q=1", explanation: "5 在左、1 在右，根 3 是汇合点。" },
        { label: "边界：祖先关系", value: "1,2 | p=1 | q=2", explanation: "根即 p，命中后直接返回，不再深入。" },
        { label: "反直觉：都在同一子树", value: "3,5,1,6,2,0,8,null,null,7,4 | p=7 | q=4", explanation: "两者都挂在 2 下，答案不是根而是 2。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | p=值 | q=值”，例如：3,5,1 | p=5 | q=1",
        placeholder: "例如: 3,5,1 | p=5 | q=1",
        example: "3,5,1 | p=5 | q=1",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE} 且互不相同，p、q 必须在树中且不相等；空串、缺段、非法字符、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空节点或命中目标时返回。",
          "3": "命中即短路。",
          "4": "左子树结果。",
          "5": "右子树结果。",
          "6": "左右都命中。",
          "7": "当前节点是 LCA。",
          "8": "否则返回非空的一侧。"
        },
        js: {
          "2": "空或命中直接返回。",
          "3": "左递归。",
          "4": "右递归。",
          "5": "左右都有，返回根。",
          "6": "返回代表。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：每棵子树最多返回一个代表；左右都非空时当前节点就是最近公共祖先。",
      quizPromptCount: 1,
      ariaLabel: "最近公共祖先动画舞台：树节点显示 p、q 与返回徽章，后序逐节点汇总。"
    },
    {
      id: "scene-contrast-ancestor-set",
      title: "对照：父指针 + 祖先集合",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "本场景使用哈希集合演示另一种解法：先建父指针，再把 p 到根的祖先放进集合，最后让 q 向上爬，第一次命中即答案。集合面板实时显示内容，与主场景的 O(h) 递归形成空间对比。",
      presets: [
        { label: "常规：分居两侧", value: "3,5,1,6,2,0,8,null,null,7,4 | p=5 | q=1", explanation: "集合 {5,3}，q=1 爬到 3 命中。" },
        { label: "边界：两节点树", value: "1,2 | p=1 | q=2", explanation: "集合 {1}，q=2 一步爬到 1。" },
        { label: "反直觉：同子树", value: "3,5,1,6,2,0,8,null,null,7,4 | p=7 | q=4", explanation: "集合包含 7、2、5、3，q 从 4 爬到 2 命中。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | p=值 | q=值”，例如：3,5,1 | p=5 | q=1",
        placeholder: "例如: 3,5,1 | p=5 | q=1",
        example: "3,5,1 | p=5 | q=1",
        limits: `1~${MAX_NODES} 个位置，值互不相同，p、q 存在且不等；非法输入返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "根没有父亲。",
          "3": "DFS 栈。",
          "5": "弹出节点。",
          "6": "左孩子父指针。",
          "7": "登记。",
          "8": "入栈。",
          "9": "右孩子。",
          "10": "登记。",
          "12": "祖先集合。",
          "13": "从 p 开始。",
          "14": "向上直到根。",
          "15": "加入集合。",
          "17": "从 q 开始。",
          "18": "不在集合就上移。",
          "20": "返回交集。"
        },
        js: {
          "2": "根父亲为 null。",
          "3": "栈初始化。",
          "5": "弹出。",
          "6": "左孩子。",
          "7": "登记父指针。",
          "9": "右孩子。",
          "11": "登记。",
          "12": "祖先集合。",
          "13": "从 p 起。",
          "14": "向上。",
          "15": "加入。",
          "17": "从 q 起。",
          "18": "不在集合上移。",
          "20": "返回答案。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：祖先集合恰为 p 到根的路径；q 爬升路径上的第一个交集就是最深公共祖先。",
      quizPromptCount: 1,
      ariaLabel: "祖先集合动画舞台：哈希集合显示 p 的祖先，q 逐级爬升并高亮第一次交集。"
    }
  ],

  pitfalls: [
    {
      title: "返回布尔值而不是节点",
      badHtml: "<p>错误做法：返回 true/false 表示子树是否包含目标。</p>",
      goodHtml: "<p>正确做法：返回节点本身，保留命中身份。</p>",
      badCode: "if left and right:\n    return True\nreturn left or right",
      goodCode: "if left and right:\n    return node\nreturn left or right",
      why: "布尔值无法区分命中 p 还是 q，也无法在“一个是另一个祖先”时返回正确节点。"
    },
    {
      title: "找到后不短路",
      badHtml: "<p>错误做法：命中 p 后仍继续递归它的子树。</p>",
      goodHtml: "<p>正确做法：node == p 或 node == q 时立即返回 node。</p>",
      badCode: "left = dfs(node.left)\nright = dfs(node.right)\n# 即使 node 是 p 也继续",
      goodCode: "if node is p or node is q:\n    return node\nleft = dfs(node.left)",
      why: "继续深入会把另一个目标也找到，导致返回更深的节点，而正确答案可能是当前命中节点。"
    },
    {
      title: "把“最近”理解成值最大",
      badHtml: "<p>错误做法：在公共祖先中挑节点值最大的。</p>",
      goodHtml: "<p>正确做法：挑深度最大的公共祖先。</p>",
      badCode: "answer = max(common_ancestors, key=lambda n: n.val)",
      goodCode: "answer = max(common_ancestors, key=lambda n: depth[n])",
      why: "最近指离 p、q 最近，即深度最大，与节点值大小无关。"
    }
  ],

  interview: [
    {
      question: "如果树是二叉搜索树，能否更快？",
      answer:
        "可以。利用 BST 的大小关系，从根开始：若 p、q 都小于当前值去左子树，都大于去右子树，否则当前节点就是分叉点。时间 O(h)，不需要遍历全树。普通二叉树没有这个性质，只能 O(n)。",
      followUp: "BST 版本如何处理 p 或 q 等于当前节点？"
    },
    {
      question: "如果 p、q 可能不在树中，怎么办？",
      answer:
        "需要额外校验：递归返回时不仅传节点，还要标记是否真的找到 p 和 q；或者先用哈希表确认两节点存在。否则“只命中一个”的返回值会被误当成祖先关系，答案可能错误。",
      followUp: "如何在一次遍历中同时完成存在性检查？"
    },
    {
      question: "如何求多个节点的 LCA？",
      answer:
        "可以两两合并：LCA(a,b,c) = LCA(LCA(a,b),c)，只要 LCA 函数支持任意两节点。也可以后序统计每个子树命中多少个目标，当某子树命中数等于总数时，该子树根就是候选中最深的一个。",
      followUp: "多目标 LCA 的时间复杂度是多少？"
    }
  ],

  quiz: [
    {
      question: "后序递归中，什么时候当前节点就是答案？",
      options: ["左右子树返回值都非空", "当前节点是叶子", "节点值最大"],
      answerIndex: 0,
      explanation: "左右各命中一个目标，说明两者在当前节点分叉。"
    },
    {
      question: "命中 p 或 q 后应该？",
      options: ["立即返回当前节点", "继续遍历整棵子树", "返回 null"],
      answerIndex: 0,
      explanation: "节点可以是自己的祖先，更深的节点不可能给出更近的公共祖先。"
    },
    {
      question: "祖先集合法的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(log n)"],
      answerIndex: 0,
      explanation: "建父指针 O(n)，收集与爬升各 O(h)。"
    },
    {
      question: "为什么后序递归只需要 O(h) 空间？",
      options: ["只保留调用栈，不保存祖先集合", "树一定是平衡的", "返回值是布尔值"],
      answerIndex: 0,
      explanation: "代表随返回值上传，不需要额外容器；h 是树高。"
    }
  ],

  relatedProblems: [
    { id: "lc0437", reason: "同为二叉树 DFS 路径题，可对比“前缀和全局计数”与“返回代表”两种信息上传方式。" },
    { id: "lc0124", reason: "后序返回“向父贡献值”的典型题，与本篇的返回语义互为镜像。" },
    { id: "lc0114", reason: "二叉树指针重排与递归处理，适合一起练手。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
