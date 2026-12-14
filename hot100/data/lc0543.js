/* ==========================================================================
   hot100/data/lc0543.js — LeetCode 543：二叉树的直径（简单，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 树输入统一使用层序数组，例如：1,2,3,4,5
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 31;
const MAX_LEVELS = 6;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;

/** 把层序数组解析成树的数据；任何非法输入都返回温和中文错误，绝不抛异常。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入层序数组，例如：1,2,3,4,5" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请按层序写节点，例如：1,2,3,4,5" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，最多 ${MAX_NODES} 个有效节点与 ${MAX_LEVELS} 层。` };
    }
    let body = text;
    if (body.startsWith("[")) {
      if (!body.endsWith("]")) return { ok: false, error: "方括号没有配对，请写成 [1,2,3,4,5] 这样的完整数组。" };
      body = body.slice(1, -1);
    } else if (body.endsWith("]")) {
      return { ok: false, error: "方括号没有配对，请补上开头的 [ 。" };
    }
    if (body.trim() === "") {
      return { ok: false, error: "数组为空，请至少写一个根节点值。" };
    }
    const parts = body.replace(/，/g, ",").split(",");
    const values = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个位置写完整。" };
      }
      const lower = token.toLowerCase();
      if (lower === "null" || lower === "none" || lower === "nil" || token === "#") {
        values.push(null);
        continue;
      }
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数或 null，请用整数与 null 表示层序。` };
      }
      const value = Number(token);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `节点值 ${value} 超出 32 位整数范围。` };
      }
      values.push(value);
    }
    while (values.length > 0 && values[values.length - 1] === null) values.pop();
    if (values.length === 0) {
      return { ok: false, error: "没有有效节点：整个数组都是 null。" };
    }
    if (values[0] === null) {
      return { ok: false, error: "根节点不能是 null，第一个值必须是整数。" };
    }
    let count = 0;
    let maxDepth = 0;
    for (let i = 0; i < values.length; i++) {
      if (values[i] === null) continue;
      count += 1;
      const depth = Math.floor(Math.log2(i + 1));
      maxDepth = Math.max(maxDepth, depth);
      if (i > 0) {
        const parent = values[Math.floor((i - 1) / 2)];
        if (parent === null || parent === undefined) {
          return { ok: false, error: `第 ${i} 个位置有值 ${values[i]}，但它的父节点是 null，树结构不合法。` };
        }
      }
    }
    if (count > MAX_NODES) {
      return { ok: false, error: `有效节点 ${count} 个，超过动画上限 ${MAX_NODES} 个。` };
    }
    if (maxDepth + 1 > MAX_LEVELS) {
      return { ok: false, error: `树高 ${maxDepth + 1} 层，超过动画上限 ${MAX_LEVELS} 层。` };
    }
    return { ok: true, data: { values } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：1,2,3,4,5" };
  }
}

/** 按层序下标建立二叉树：下标 i 的左孩子是 2i+1，右孩子是 2i+2。 */
function buildTree(values) {
  const nodes = values.map((v, i) =>
    v === null ? null : { index: i, val: v, left: null, right: null, parent: null, side: null }
  );
  for (let i = 0; i < values.length; i++) {
    if (!nodes[i]) continue;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < values.length && nodes[l]) {
      nodes[i].left = nodes[l];
      nodes[l].parent = nodes[i];
      nodes[l].side = "left";
    }
    if (r < values.length && nodes[r]) {
      nodes[i].right = nodes[r];
      nodes[r].parent = nodes[i];
      nodes[r].side = "right";
    }
  }
  return nodes[0];
}

function collectNodes(root) {
  const out = [];
  const queue = root ? [root] : [];
  while (queue.length) {
    const node = queue.shift();
    out.push(node);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return out;
}

/** tree 渲染器载荷：节点状态、高度徽章与右侧辅助面板。 */
function treeVisual(root, states, badges, panel) {
  const nodes = collectNodes(root).map((node) => ({
    id: `n${node.index}`,
    label: String(node.val),
    parentId: node.parent ? `n${node.parent.index}` : null,
    side: node.side || undefined,
    state: (states && states.get(node.index)) || "idle",
    badge: (badges && badges.get(node.index)) || ""
  }));
  const visual = { type: "tree", nodes };
  if (panel && panel.length) visual.sidePanel = panel;
  return visual;
}

function lineOf(code, needle) {
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(needle)) return i + 1;
  }
  return 1;
}

function noteMap(code, entries) {
  const map = {};
  for (const [needle, text] of entries) map[String(lineOf(code, needle))] = text;
  return map;
}

const TRACE_CODE_PY = `def diameter_of_binary_tree(root):
    best = 0
    def height(node):
        nonlocal best
        if not node:
            return 0
        left = height(node.left)
        right = height(node.right)
        best = max(best, left + right)
        return 1 + max(left, right)
    height(root)
    return best`;

const TRACE_CODE_JS = `function diameterOfBinaryTree(root) {
  let best = 0;
  function height(node) {
    if (!node) return 0;
    const left = height(node.left);
    const right = height(node.right);
    best = Math.max(best, left + right);
    return 1 + Math.max(left, right);
  }
  height(root);
  return best;
}`;

const CONTRAST_CODE_PY = `def diameter_brute(root):
    best = 0
    def h(node):
        if not node:
            return 0
        return 1 + max(h(node.left), h(node.right))
    def visit(node):
        nonlocal best
        if not node:
            return
        best = max(best, h(node.left) + h(node.right))
        visit(node.left)
        visit(node.right)
    visit(root)
    return best`;

const CONTRAST_CODE_JS = `function diameterBrute(root) {
  let best = 0;
  function h(node) {
    if (!node) return 0;
    return 1 + Math.max(h(node.left), h(node.right));
  }
  function visit(node) {
    if (!node) return;
    best = Math.max(best, h(node.left) + h(node.right));
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return best;
}`;

/** 主场景：后序返回高度，同时在每个节点更新“经过它的最长路径”。 */
function traceGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const states = new Map();
  const badges = new Map();
  const path = [];
  let best = 0;
  let bestNode = null;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const cl = (pyNeedle, jsNeedle) => ({
    py: [lineOf(TRACE_CODE_PY, pyNeedle)],
    js: [lineOf(TRACE_CODE_JS, jsNeedle)]
  });
  const panel = () => [
    { title: "递归栈", items: path.map((n, i) => `${i + 1}. height(${n.val})`) },
    { title: "全局最优 best", items: [`${best}${bestNode ? `（经过节点 ${bestNode}）` : ""}`] }
  ];
  const visual = () => treeVisual(root, states, badges, panel());

  push({
    title: `初始化：best = 0，调用 height(${root.val})`,
    description: `层序数组是 [${data.values.map((v) => (v === null ? "null" : v)).join(", ")}]。直径是任意两节点间最长路径的边数；对每个节点，经过它的最长路径 = 左高 + 右高，全局取最大。`,
    codeLines: cl("best = 0", "let best"),
    variables: [
      { name: "best", value: "0", changed: true },
      { name: "递归深度", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：best 保存已处理节点中“左高 + 右高”的最大值，也就是目前发现的最长路径。",
    annotation: "准备进入根节点"
  });

  const tasks = [{ node: root, phase: 0 }];
  while (tasks.length && steps.length < MAX_STEPS) {
    const task = tasks.pop();
    const node = task.node;
    if (task.phase === 0) {
      path.push(node);
      states.set(node.index, "active");
      push({
        title: `进入节点 ${node.val}`,
        description: `height(${node.val}) 开始，递归深度 ${path.length}；它要分别求出左子树和右子树的高度，再用两者之和更新 best。`,
        codeLines: cl("if not node", "if (!node)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 的高度尚未返回，best 仍是此前的最优值 ${best}。`
      });
      tasks.push({ node, phase: 1 });
      if (node.left) tasks.push({ node: node.left, phase: 0 });
      tasks.push({ node, phase: 4 });
    } else if (task.phase === 4) {
      push({
        title: `孩子检查：左 ${node.left ? node.left.val : "null"}，右 ${node.right ? node.right.val : "null"}`,
        description: `节点 ${node.val} 的左孩子是 ${node.left ? node.left.val : "null"}，右孩子是 ${node.right ? node.right.val : "null"}；先递归左子树，空孩子按高度 0 处理，递归深度 ${path.length}。`,
        codeLines: cl("if not node", "if (!node)"),
        variables: [
          { name: "左孩子", value: node.left ? String(node.left.val) : "null", changed: true },
          { name: "右孩子", value: node.right ? String(node.right.val) : "null", changed: true }
        ],
        visual: visual(),
        invariant: "不变量：空孩子的贡献固定为 0，不会影响候选路径。"
      });
    } else if (task.phase === 1) {
      const leftH = node.left ? node.left.height : 0;
      push({
        title: `左子树返回：高度 ${leftH}`,
        description: `节点 ${node.val} 的左孩子是 ${node.left ? node.left.val : "null"}，返回高度 ${leftH}；接着求右子树高度，两者将共同决定经过 ${node.val} 的路径长度。`,
        codeLines: cl("left = height", "const left"),
        variables: [
          { name: "left", value: String(leftH), changed: true },
          { name: "best", value: String(best), changed: false }
        ],
        visual: visual(),
        invariant: "不变量：左高度已确定，best 暂未变化（还缺右高度）。"
      });
      tasks.push({ node, phase: 2 });
      if (node.right) tasks.push({ node: node.right, phase: 0 });
    } else if (task.phase === 2) {
      const leftH = node.left ? node.left.height : 0;
      const rightH = node.right ? node.right.height : 0;
      const candidate = leftH + rightH;
      const updated = candidate > best;
      if (updated) {
        best = candidate;
        bestNode = node.val;
      }
      const frame = {
        title: `候选路径经过 ${node.val}：${leftH} + ${rightH} = ${candidate}`,
        description: `左高 ${leftH}、右高 ${rightH}，经过 ${node.val} 的最长路径有 ${candidate} 条边；${updated ? `比原 best 大，更新为 ${best}` : `不超过当前 best ${best}，保持不变`}。`,
        codeLines: cl("best = max", "best = Math.max"),
        variables: [
          { name: "left", value: String(leftH), changed: false },
          { name: "right", value: String(rightH), changed: true },
          { name: "best", value: String(best), changed: updated }
        ],
        visual: visual(),
        invariant: `不变量：best = 已处理节点中最大的左高加右高，目前为 ${best}。`,
        annotation: updated ? `更新 best = ${best}` : `best 保持 ${best}`
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt = {
          question: `为什么经过 ${node.val} 的路径长度是“左高 + 右高”而不是再加一？`,
          options: [
            "高度按边数计，路径从左边最远点到右边最远点，边数正好是两段高度之和",
            "因为节点本身也要算一条边",
            "因为要取最大值"
          ],
          answerIndex: 0,
          explanation: "左高是从孩子到最远叶子的边数，右高同理，拼起来经过根节点的路径恰好是两者之和。"
        };
      }
      push(frame);
      tasks.push({ node, phase: 3 });
    } else {
      const leftH = node.left ? node.left.height : 0;
      const rightH = node.right ? node.right.height : 0;
      node.height = 1 + Math.max(leftH, rightH);
      path.pop();
      states.set(node.index, "done");
      badges.set(node.index, `h=${node.height}`);
      push({
        title: `返回高度：${node.val} 的 h = ${node.height}`,
        description: `1 + max(${leftH}, ${rightH}) = ${node.height}，返回给父节点；best 目前是 ${best}，由节点 ${bestNode === null ? "无" : bestNode} 贡献。`,
        codeLines: cl("return 1 + max", "return 1 + Math.max"),
        variables: [
          { name: "返回高度", value: String(node.height), changed: true },
          { name: "best", value: String(best), changed: false }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 的高度确定，best 仍记录全局最长路径 ${best}。`
      });
    }
  }

  push({
    title: `结束：直径 = ${best}`,
    description: `全部节点处理完，best 停在 ${best}，它来自经过节点 ${bestNode === null ? "无" : bestNode} 的最长路径；注意这条路径不一定经过根节点 ${root.val}。`,
    codeLines: cl("return best", "return best"),
    variables: [
      { name: "直径", value: String(best), changed: false },
      { name: "最佳拐点", value: bestNode === null ? "无" : String(bestNode), changed: true }
    ],
    visual: visual(),
    invariant: "终止：所有节点的候选路径都比较过，best 就是整棵树的直径。",
    annotation: "后序完成"
  });

  return steps;
}

/** 对照场景：对每个节点重新求左右高度（O(n²)），用折线图记录候选直径。 */
function contrastGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const nodes = collectNodes(root);
  const candidates = [];
  const bestHistory = [];
  let best = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const cl = (pyNeedle, jsNeedle) => ({
    py: [lineOf(CONTRAST_CODE_PY, pyNeedle)],
    js: [lineOf(CONTRAST_CODE_JS, jsNeedle)]
  });
  const h = (node) => {
    if (!node) return 0;
    return 1 + Math.max(h(node.left), h(node.right));
  };
  const chart = (currentIndex, currentLabel, currentValue, note) => {
    const points = [];
    if (currentIndex !== null) {
      points.push({ x: currentIndex, label: currentLabel, value: currentValue, state: "active", role: "peak" });
    }
    const series = [
      { name: "候选直径 left+right", values: candidates.slice(), colorToken: "swap", kind: "bar" },
      { name: "历史最优 best", values: bestHistory.slice(), colorToken: "done" }
    ];
    const payload = {
      type: "line-chart",
      points,
      series,
      axis: { xLabel: "处理顺序（BFS 编号）", yLabel: "路径边数", xMin: 0, xMax: Math.max(2, nodes.length - 1), yMin: 0 }
    };
    if (note) {
      payload.annotations = [{ x: Math.max(0, currentIndex === null ? 0 : currentIndex), y: Math.max(best, 1), text: note }];
    }
    return payload;
  };

  push({
    title: "初始化：best = 0，按 BFS 顺序枚举每个节点",
    description: `${nodes.length} 个节点依次作为“拐点”：对每个节点重新计算左高与右高，候选 = 左高 + 右高，再更新 best。每个高度都从头递归，所以总代价是 O(n²)。`,
    codeLines: cl("best = 0", "let best"),
    variables: [
      { name: "best", value: "0", changed: true },
      { name: "待处理节点", value: String(nodes.length), changed: true }
    ],
    visual: chart(null, "", 0, "开始"),
    invariant: "不变量：每枚举完一个节点，best 是前 k 个候选中的最大值。",
    annotation: "暴力枚举开始"
  });

  nodes.forEach((node, index) => {
    if (steps.length >= MAX_STEPS) return;
    const leftH = h(node.left);
    push({
      title: `节点 ${node.val}（第 ${index + 1} 个）：重新求左高 = ${leftH}`,
      description: `从 ${node.val} 的左孩子 ${node.left ? node.left.val : "null"} 出发重新递归到底，得到左高 ${leftH}；这段子树在之前的枚举中可能已经算过，却被重复计算。`,
      codeLines: cl("def h(node)", "function h(node)"),
      variables: [
        { name: "当前拐点", value: String(node.val), changed: true },
        { name: "左高", value: String(leftH), changed: true }
      ],
      visual: chart(index, `x=${node.val}`, leftH, `左高 ${leftH}`),
      invariant: `不变量：第 ${index + 1} 个节点的左高独立计算，不共享任何缓存。`
    });
    const rightH = h(node.right);
    push({
      title: `节点 ${node.val}：右高 = ${rightH}`,
      description: `右孩子 ${node.right ? node.right.val : "null"} 重新递归得到右高 ${rightH}；两次独立递归合计访问了大量重复节点。`,
      codeLines: cl("def h(node)", "function h(node)"),
      variables: [
        { name: "当前拐点", value: String(node.val), changed: false },
        { name: "右高", value: String(rightH), changed: true }
      ],
      visual: chart(index, `x=${node.val}`, rightH, `右高 ${rightH}`),
      invariant: "不变量：同一节点的左右高度分别计算，互不复用。"
    });
    const candidate = leftH + rightH;
    candidates.push(candidate);
    if (candidate > best) best = candidate;
    bestHistory.push(best);
    const frame = {
      title: `候选 ${leftH} + ${rightH} = ${candidate}，best = ${best}`,
      description: `经过 ${node.val} 的最长路径是 ${candidate} 条边，与当前 best 比较后得到 ${best}；记录到折线图第 ${index + 1} 个点。`,
      codeLines: cl("best = max", "best = Math.max"),
      variables: [
        { name: "候选", value: String(candidate), changed: true },
        { name: "best", value: String(best), changed: true }
      ],
      visual: chart(index, `x=${node.val}`, candidate, `候选 ${candidate}`),
      invariant: `不变量：best 是前 ${index + 1} 个候选的最大值 ${best}。`
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: "暴力写法为什么是 O(n²)？",
        options: [
          "每个节点都重新递归整棵子树求高度，链状树会重复访问大量节点",
          "因为折线图很慢",
          "因为 BFS 需要队列"
        ],
        answerIndex: 0,
        explanation: "求高度本身 O(子树大小)，对 n 个节点各做一次，最坏就是 n² 次访问。"
      };
    }
    push(frame);
  });

  push({
    title: `结束：best = ${best}`,
    description: `暴力枚举完成，直径是 ${best}；折线图上共 ${candidates.length} 个候选点。后序写法只遍历一次，用高度返回值同时更新 best，把 O(n²) 降到 O(n)。`,
    codeLines: cl("return best", "return best"),
    variables: [
      { name: "best", value: String(best), changed: false },
      { name: "候选点数", value: String(candidates.length), changed: true }
    ],
    visual: chart(null, "", 0, `最终 best=${best}`),
    invariant: "终止：所有节点都当过拐点，best 即直径。",
    annotation: "暴力枚举完成"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0543",
  number: 543,
  order: 40,
  title: "二叉树的直径",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["最长路径", "左高加右高", "后序更新全局", "拐弯路径"],
  tags: ["二叉树", "递归", "路径"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0543",
  hrefHot: "problem.html?id=lc0543",
  dataFile: "hot100/data/lc0543.js",
  oneLiner: "直径是任意两节点间最长路径：在每个节点算“左高 + 右高”，全局取最大。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，返回它的直径。直径是树中任意两个节点之间最长路径的边数（不要求经过根节点）。</p><p>关键观察：任意一条路径都有一个最高点（拐点），路径长度 = 拐点到左边最远叶子的边数 + 拐点到右边最远叶子的边数 = 左高 + 右高。所以只要对每个节点算一次“左高 + 右高”，取全局最大值即可。</p><p>注意不要和最大深度混淆：深度只走一条路，直径要在某个节点“拐弯”，把左右两段接起来。</p>",
    examples: [
      {
        input: "root = [1,2,3,4,5]",
        output: "3",
        explanation:
          "最长路径 4→2→1→3 共 3 条边；在节点 1 处左高 2、右高 1，候选 3。"
      },
      {
        input: "root = [1,2,3]",
        output: "2",
        explanation: "根 1 的左右各一个叶子，路径 2→1→3 有 2 条边；每个叶子处候选都是 1。"
      },
      {
        input: "root = [1,2,null,3]",
        output: "2",
        explanation: "链 1→2→3，直径就是链长 2；虽然每个节点只有一个孩子，路径仍然成立。"
      }
    ],
    constraints: [
      "节点数 1~10^4：需要 O(n) 解法，后序一次遍历即可；本题演示上限 31 个节点。",
      "节点值 -100~100：值不影响直径，重复值也无需去重。",
      "直径可以不经过根节点：全局 best 必须在每个节点都更新，不能只算根。",
      "边数而非节点数：高度定义为边数，左高 + 右高 恰好是路径边数，不用再加一。"
    ],
    terms: [
      "直径：任意两节点间最长路径的边数。",
      "拐点：路径上最高的那个节点。",
      "左高：拐点到左子树最远叶子的边数。",
      "全局最优 best：所有候选中的最大值。",
      "后序：先孩子后自己。"
    ]
  },

  hints: [
    "识别题型：题目问“任意两节点最长路径”，不是根到叶子的深度；看到“任意两节点、最长”，立刻想到在每个节点拼接左右两段。",
    "找不变量：height(x) 返回以 x 为根向下的最长链（边数）；经过 x 的路径长为 left + right；best 始终是已处理节点中的最大值。",
    "选数据结构：递归返回高度，顺带用闭包变量更新 best，一个遍历同时完成两件事；若不想用闭包可以返回 (高度, 直径) 二元组。"
  ],

  analogyHtml:
    "<p>生活类比：一个村庄的道路是一棵树，要从任意两户人家之间找最长的步行路线。你不需要枚举所有起点终点：站在每个岔路口，问左边最深处有多远、右边最深处有多远，两段加起来就是“经过这个路口的最长路线”；把所有路口的结果取最大即可。</p><p>暴力做法是每到一个路口都重新量一遍左右，很多小路被反复走；后序做法让每个分支量一次就上报，路口只做加法，效率高得多。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个节点重算高度</div><div class=\"compare-body\"><ul><li>对每个节点调用 height 两次，链状树总访问 1+2+…+n，时间 O(n²)。</li><li>同一子树的深度被反复计算，没有任何复用。</li></ul><div class=\"compare-highlight\">冗余来源：高度是子问题结果，却被父节点一遍遍重新求。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：后序一次返回</div><div class=\"compare-body\"><ul><li>height 返回子树高度，同时用 left + right 更新 best，每个节点进一次。</li><li>时间 O(n)，空间 O(h)。</li></ul><div class=\"compare-highlight\">优化依据：高度返回值既能给父节点用，又顺手给出经过当前节点的候选路径。</div></div></div>",

  insightHtml:
    "<p>状态定义：height(x) = 以 x 为根向下的最长路径边数（空为 0，叶子为 0）。best = 已处理节点中最大的 left + right。</p><p>转移：left = height(x.left)，right = height(x.right)；候选直径 = left + right；height(x) = 1 + max(left, right)。</p><p>为什么正确：任意路径的最高点唯一，若它经过 x，则路径两端分别在 x 的左右子树（或 x 自身），长度恰好是两段高度之和；不经过 x 的路径在更深的节点被统计。对所有节点取最大即覆盖全部路径。</p>",

  proofHtml:
    "<p>初始化：best = 0，空树的候选都是 0，成立。</p><p>保持：假设更小节点的高度都正确返回。对 x 计算 left、right 后，经过 x 的最长路径就是 left + right，更新 best 后它不小于任何以 x 为最高点的路径；height(x) 也按定义返回。</p><p>终止：根返回后所有节点都处理过，任意路径都有最高点，因此 best 覆盖了所有路径，等于直径。</p>",

  walkthroughHtml:
    "<ol><li>[1,2,3,4,5]：进入 1 → 左 2 → 左 4。</li><li>4 是叶子：left=0、right=0，候选 0，返回 h=1。</li><li>回到 2：left=1；进入 5，返回 h=1；右=1，候选 2，best=2，返回 h=2。</li><li>回到 1：left=2；进入 3，返回 h=1；右=1，候选 3，best=3，返回 h=2。</li><li>结束：best=3；最长路径 4-2-1-3 共 3 条边。</li><li>注意候选 2（4-2-5）也被记录过，但没有超过 3。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h) 递归栈",
    best: "O(n)：无论形状都要访问每个节点",
    worst: "O(n)：链状树递进 n 层",
    amortized: "O(1) 均摊到每个节点",
    reason:
      "每个节点恰好进入 height 一次，做常数次加法和比较；best 是闭包里的一个整数。额外空间只有递归栈，深度等于树高，平衡树 O(log n)，链 O(n)。暴力对照需要 O(n²)，因为它对每个节点重复求高度。",
    prerequisites: ["二叉树的 left / right 指针", "后序递归", "理解边数与高度的定义"],
    signals: ["二叉树的直径", "最长路径", "左高右高", "全局最优"]
  },

  figures: [
    {
      id: "fig-bend-path",
      title: "拐弯路径：左高 + 右高",
      instruction:
        "点击根、左拐点、左右两段与公式热点；切换“路径视角 / 全局最优”视角，拖动滑杆对比只看深度与同时看直径的差别。",
      caption: "直径不一定是根到叶子的深度，而是某处拐弯把两段拼起来。",
      svgModes: [
        {
          id: "mode-path",
          label: "路径视角：经过 1 的最长路径",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="直径拐弯路径示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="96" x2="250" y2="166" class="viz-edge"/>
  <line x1="380" y1="96" x2="510" y2="166" class="viz-edge"/>
  <line x1="250" y1="182" x2="180" y2="242" class="viz-edge"/>
  <line x1="250" y1="182" x2="320" y2="242" class="viz-edge"/>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="80" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="86" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
    <text x="380" y="46" text-anchor="middle" font-size="12" fill="var(--algo-active-border)">拐点：候选 = 左 2 + 右 1</text>
  </g>
  <g data-hotspot="hs-bend" tabindex="0">
    <circle cx="250" cy="172" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2.5"/>
    <text x="250" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <text x="250" y="208" text-anchor="middle" font-size="12" fill="var(--algo-swap-border)">另一个拐点：1 + 1 = 2</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <path d="M 180 248 L 250 182" stroke="var(--algo-ptr-a)" stroke-width="3" fill="none" stroke-dasharray="6 4"/>
    <text x="150" y="230" font-size="12" fill="var(--algo-ptr-a)">左段 2 条边</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <path d="M 380 96 L 510 166" stroke="var(--algo-ptr-b)" stroke-width="3" fill="none" stroke-dasharray="6 4"/>
    <text x="560" y="140" font-size="12" fill="var(--algo-ptr-b)">右段 1 条边</text>
  </g>
  <g data-hotspot="hs-formula" tabindex="0">
    <rect x="80" y="300" width="600" height="32" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="321" text-anchor="middle" font-size="12" fill="var(--text-primary)">直径 = max over 所有节点 (左高 + 右高)；边数不需要再加一</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根 1 作为拐点",
              detail:
                "根节点 1 作为拐点时，左高是 2（沿 1→2→4 走到底），右高是 1（1→3），两段拼起来路径 4-2-1-3 共 3 条边，这是本例的最大值。注意算法并不假设最长路径一定经过根节点。"
            },
            {
              id: "hs-bend",
              title: "节点 2 也能拐弯",
              detail:
                "节点 2 的左高 1、右高 1，候选路径 4-2-5 只有 2 条边；它比根处的 3 小，但仍然要被记录，因为并非所有树的最长路径都经过根，全局 best 必须在每个节点更新。"
            },
            {
              id: "hs-left",
              title: "左段：2 条边",
              detail:
                "从拐点 1 沿左子树走到最远的 4，经过 1→2→4 共 2 条边，这就是 height(1.left) = 2 的含义；这段高度由后序递归一次算好，父节点直接复用。"
            },
            {
              id: "hs-right",
              title: "右段：1 条边",
              detail:
                "从拐点 1 沿右子树走到 3 只有 1 条边，height(1.right) = 1；两段拼接正好是整条路径 4-2-1-3，长度 3，说明直径就是左右两段高度之和。"
            },
            {
              id: "hs-formula",
              title: "公式",
              detail:
                "直径 = 所有节点中最大的 (左高 + 右高)。高度按边数定义，所以路径长度直接相加，不需要再加一；如果按节点数定义高度，公式才会不同。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "只返回高度",
              afterLabel: "同时更新 best",
              sliderLabel: "拖动滑杆对比只算深度与同时算直径",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"只返回高度\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">height(1) = 2</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只知道最深是 2 条边，丢失了左右拼接的信息</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"同时更新 best\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">height(1) = 2，best = 3</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">返回高度给父节点，同时用 2+1 更新全局直径</text></svg>"
            }
          ]
        },
        {
          id: "mode-best",
          label: "全局最优：每个节点都更新",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="全局最优更新示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">best 按后序顺序单调不减</text>
  <g data-hotspot="hs-leaf" tabindex="0">
    <rect x="90" y="64" width="580" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="86" text-anchor="middle" font-size="12" fill="var(--text-primary)">叶子 4、5、3：候选都是 0，best 保持 0</text>
  </g>
  <g data-hotspot="hs-two" tabindex="0">
    <rect x="90" y="110" width="580" height="34" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="132" text-anchor="middle" font-size="12" fill="var(--text-primary)">节点 2：候选 1 + 1 = 2 → best = 2</text>
  </g>
  <g data-hotspot="hs-one" tabindex="0">
    <rect x="90" y="156" width="580" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="178" text-anchor="middle" font-size="12" fill="var(--text-primary)">节点 1：候选 2 + 1 = 3 → best = 3</text>
  </g>
  <g data-hotspot="hs-mono" tabindex="0">
    <rect x="90" y="226" width="580" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="254" text-anchor="middle" font-size="12" fill="var(--text-primary)">best 只增不减：每个候选只和当前最优比较一次</text>
  </g>
  <g data-hotspot="hs-answer" tabindex="0">
    <rect x="90" y="288" width="580" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">遍历结束 best = 3 即直径</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-leaf",
              title: "叶子先候选",
              detail:
                "叶子没有孩子，左高右高都是 0，候选 0；它们不会改变 best，但会把高度 1 返回给父节点，供父节点拼接，所以叶子是整棵高度计算的起点。"
            },
            {
              id: "hs-two",
              title: "节点 2 更新",
              detail:
                "节点 2 拿到左右各 1，候选 2，超过原来的 0，best 变成 2；这是路径 4-2-5 的长度。它说明最长路径可能藏在子树内部，根并不一定是最佳拐点。"
            },
            {
              id: "hs-one",
              title: "根节点 1 更新",
              detail:
                "根拿到左 2、右 1，候选 3，超过 2，best 变成 3；这条路径 4-2-1-3 跨过根，把左右两段接了起来，是本题的最终答案，也是所有候选中的最大值。"
            },
            {
              id: "hs-mono",
              title: "单调性",
              detail:
                "best 每次只和当前候选比较并取最大，因此只增不减；遍历结束时它一定等于所有候选的最大值，不会漏掉更早的路径。"
            },
            {
              id: "hs-answer",
              title: "答案",
              detail:
                "最终 best = 3 就是直径。即使最长路径不经过根，它也会在某个更深的拐点被更新，所以全局变量必须在每个节点都更新。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "path", label: "当前路径" },
        { name: "best", label: "全局最优" }
      ]
    },
    {
      id: "fig-brute-vs-postorder",
      title: "暴力重复 vs 后序复用",
      instruction:
        "点击重复计算、缓存复用、折线点与复杂度热点；切换“暴力枚举 / 后序一次”视角，观察同一批高度被计算了几次。",
      caption: "折线图记录每个节点的候选直径：暴力逐个重算，后序在返回时顺手完成。",
      svgModes: [
        {
          id: "mode-brute",
          label: "暴力：每个节点重算高度",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力重复计算示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">对每个节点各跑一次 h()，链状树重复最严重</text>
  <g data-hotspot="hs-repeat" tabindex="0">
    <rect x="90" y="66" width="580" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点 1 求高：访问链上 4 个节点</text>
  </g>
  <g data-hotspot="hs-repeat2" tabindex="0">
    <rect x="90" y="122" width="580" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="149" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点 2 求高：又访问 3 个（其中 2 个重复）</text>
  </g>
  <g data-hotspot="hs-repeat3" tabindex="0">
    <rect x="90" y="178" width="580" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="205" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点 3 求高：再访问 2 个……总访问次数成平方</text>
  </g>
  <g data-hotspot="hs-quad" tabindex="0">
    <rect x="90" y="248" width="580" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="272" text-anchor="middle" font-size="12" fill="var(--text-primary)">链状 n 个节点：1+2+…+n = n(n+1)/2 次访问</text>
    <text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">时间 O(n²)，每个高度都被算了很多遍</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-repeat",
              title: "根求高",
              detail:
                "从根出发递归整条链，访问 4 个节点；这次计算没有保存任何中间高度，纯粹为了得到根的高度，稍后其他节点还会把同样的路再走一遍。"
            },
            {
              id: "hs-repeat2",
              title: "第二次重复",
              detail:
                "轮到下一个节点作为拐点时，又从头求高；链上 3 个节点里 2 个已经被访问过，却仍要重新走一遍，重复量随深度线性增长。"
            },
            {
              id: "hs-repeat3",
              title: "重复累积",
              detail:
                "越往下重复越明显：每个节点的高度被它的所有祖先反复请求，同一段链被算了多次，总访问次数是 1+2+…+n，这就是平方级的来源。"
            },
            {
              id: "hs-quad",
              title: "复杂度",
              detail:
                "求和得到 n(n+1)/2 次访问，属于 O(n²)；对 10^4 个节点就是上亿次操作，而树本身只有 n 个节点，必须用后序复用优化，这也是面试中必须说明的复杂度来源。"
            }
          ]
        },
        {
          id: "mode-post",
          label: "后序：高度只算一次",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后序复用示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">每个节点返回 (高度)，父节点直接复用</text>
  <g data-hotspot="hs-leaf-return" tabindex="0">
    <rect x="90" y="66" width="580" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="91" text-anchor="middle" font-size="13" fill="var(--text-primary)">叶子返回 h=1：只算 1 次</text>
  </g>
  <g data-hotspot="hs-parent" tabindex="0">
    <rect x="90" y="118" width="580" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="143" text-anchor="middle" font-size="13" fill="var(--text-primary)">父节点：h = 1 + max(孩子 h)，并用 h左+h右 更新 best</text>
  </g>
  <g data-hotspot="hs-once" tabindex="0">
    <rect x="90" y="170" width="580" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="195" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个节点恰好进入一次，总访问 n 次</text>
  </g>
  <g data-hotspot="hs-linear" tabindex="0">
    <rect x="90" y="240" width="580" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="264" text-anchor="middle" font-size="12" fill="var(--text-primary)">时间 O(n)：n 个节点各一次加法和比较</text>
    <text x="380" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">空间 O(h) 只来自递归栈，不需要缓存表</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-leaf-return",
              title: "叶子返回",
              detail:
                "叶子高度为 1（按节点计）或 0（按边计），只计算一次；返回值被父节点直接使用，不会再次进入叶子，这就是“子问题只解一次”的最小例子。"
            },
            {
              id: "hs-parent",
              title: "父节点复用",
              detail:
                "父节点拿到两个孩子的高度后，既算出自己的高度，又用两者之和更新 best；一次遍历同时完成两个目标。"
            },
            {
              id: "hs-once",
              title: "只进一次",
              detail:
                "每个节点在递归中只被进入一次，没有重复；这就是相对暴力的全部优化来源，思路朴素但有效：高度作为返回值缓存，而不是全局重算。"
            },
            {
              id: "hs-linear",
              title: "线性复杂度",
              detail:
                "总操作数与节点数成正比，空间只占递归栈；即使树退化成链，也只是深度变为 n，访问次数仍是 n，不会像暴力那样变成平方。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "brute", label: "重复计算" },
        { name: "post", label: "一次复用" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-postorder",
      title: "后序 DFS：返回高度并更新直径",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示主解法：height(node) 后序返回子树高度，同时用 left + right 更新全局 best。每一帧显示当前节点、递归栈、高度徽章与 best 变化，同步高亮 Python / JS 代码，帮助理解“一个返回值同时服务两个目标”的设计，以及为什么最长路径不一定经过根节点。",
      presets: [
        {
          label: "常规：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "最长路径 4-2-1-3，直径 3。"
        },
        {
          label: "边界：1,2,3",
          value: "1,2,3",
          explanation: "三节点满树，直径 2，best 在根处更新。"
        },
        {
          label: "反直觉：1,2,null,3,null,null,null,4",
          value: "1,2,null,3,null,null,null,4",
          explanation: "退化成左链，直径等于链长 3，且每个节点只有一个孩子。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：1,2,3,4,5",
        placeholder: "例如: 1,2,3,4,5",
        example: "1,2,3,4,5",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非整数、父节点为 null 的位置、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["def diameter_of_binary_tree", "入口。"],
          ["best = 0", "全局最优初始为 0。"],
          ["def height", "后序求高。"],
          ["nonlocal best", "闭包内修改外层变量。"],
          ["if not node", "空节点高度 0。"],
          ["left = height", "先求左高。"],
          ["right = height", "再求右高。"],
          ["best = max", "用左高加右高更新直径。"],
          ["return 1 + max", "返回自身高度。"],
          ["height(root)", "从根开始。"],
          ["return best", "返回直径。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function diameterOfBinaryTree", "入口。"],
          ["let best", "全局最优。"],
          ["function height", "后序求高。"],
          ["if (!node) return 0", "空节点。"],
          ["const left", "左高。"],
          ["const right", "右高。"],
          ["best = Math.max", "更新直径。"],
          ["return 1 + Math.max", "返回高度。"],
          ["height(root)", "从根开始。"],
          ["return best", "返回答案。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：best 等于已处理节点中“左高 + 右高”的最大值；height 返回值等于该子树向下的最长链。",
      quizPromptCount: 1,
      ariaLabel: "二叉树直径后序动画舞台：节点返回高度徽章，best 随候选路径更新，右侧显示递归栈与全局最优。"
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力枚举每个拐点",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "本场景演示暴力写法：对每个节点都重新递归求左右高度，把候选直径画成柱状、历史最优画成折线。与后序场景相比，它清楚地暴露了重复计算：同一子树的高度被祖先反复求解，链状树上总访问次数达到平方级。",
      presets: [
        {
          label: "常规：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "5 个节点逐个当拐点，候选依次为 0、1、0、2、3。"
        },
        {
          label: "边界：1,2,3",
          value: "1,2,3",
          explanation: "3 个节点，候选为 0、1、2。"
        },
        {
          label: "反直觉：1,2,null,3",
          value: "1,2,null,3",
          explanation: "链状结构，重复计算最明显。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：1,2,3,4,5",
        placeholder: "例如: 1,2,3,4,5",
        example: "1,2,3,4,5",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def diameter_brute", "暴力入口。"],
          ["best = 0", "全局最优。"],
          ["def h(node)", "独立求高，没有缓存。"],
          ["return 0", "空节点。"],
          ["return 1 + max", "高度公式。"],
          ["def visit", "枚举每个拐点。"],
          ["nonlocal best", "修改外层。"],
          ["best = max", "候选更新。"],
          ["visit(node.left)", "继续左子树。"],
          ["visit(node.right)", "继续右子树。"],
          ["visit(root)", "从根开始。"],
          ["return best", "返回直径。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function diameterBrute", "暴力入口。"],
          ["let best", "全局最优。"],
          ["function h(node)", "独立求高。"],
          ["if (!node) return 0", "空节点。"],
          ["return 1 + Math.max", "高度公式。"],
          ["function visit", "枚举拐点。"],
          ["if (!node) return", "空节点。"],
          ["best = Math.max", "更新候选。"],
          ["visit(node.left)", "左子树。"],
          ["visit(node.right)", "右子树。"],
          ["visit(root)", "从根开始。"],
          ["return best", "返回直径。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：枚举完第 k 个节点后，best 是前 k 个候选的最大值；每个候选都由独立的两次递归求出。",
      quizPromptCount: 1,
      ariaLabel: "二叉树直径暴力对照动画舞台：折线图记录每个节点的候选直径与历史最优。"
    }
  ],

  pitfalls: [
    {
      title: "把直径当成最大深度",
      badHtml: "<p>错误做法：只返回树高，把它当直径。</p>",
      goodHtml: "<p>正确做法：在每个节点用左高 + 右高更新 best。</p>",
      badCode: "def diameter(root):\n    return max_depth(root)",
      goodCode: "def diameter(root):\n    best = 0\n    def height(node):\n        nonlocal best\n        if not node:\n            return 0\n        l, r = height(node.left), height(node.right)\n        best = max(best, l + r)\n        return 1 + max(l, r)\n    height(root)\n    return best",
      why: "最大深度只走一条路；直径在某个节点拐弯，是左右两段之和，可能不经过根。"
    },
    {
      title: "只在根节点更新 best",
      badHtml: "<p>错误做法：遍历完只计算根的 left + right。</p>",
      goodHtml: "<p>正确做法：每个节点返回前都更新 best。</p>",
      badCode: "def height(node):\n    if not node:\n        return 0\n    l, r = height(node.left), height(node.right)\n    return 1 + max(l, r)\nreturn height(root.left) + height(root.right)",
      goodCode: "best = 0\ndef height(node):\n    nonlocal best\n    if not node:\n        return 0\n    l, r = height(node.left), height(node.right)\n    best = max(best, l + r)\n    return 1 + max(l, r)\nheight(root)",
      why: "最长路径的最高点可能在更深的节点；只看根会漏掉子树内部的更长路径。"
    },
    {
      title: "高度按节点数又在候选里加一",
      badHtml: "<p>错误做法：height 返回节点数，又用 l + r + 1 当直径。</h1>",
      goodHtml: "<p>正确做法：边数口径统一，l + r 就是直径候选。</p>",
      badCode: "def height(node):\n    if not node:\n        return 0\n    return 1 + max(height(node.left), height(node.right))\nbest = max(best, l + r + 1)",
      goodCode: "def height(node):\n    if not node:\n        return 0\n    return 1 + max(height(node.left), height(node.right))\nbest = max(best, l + r)",
      why: "如果 height 以边数计，路径两端到拐点的边数之和就是总边数；再加一就把直径多算了一条边。"
    }
  ],

  interview: [
    {
      question: "为什么不能直接返回根节点的左右高度之和？",
      answer:
        "因为最长路径不一定经过根。反例：根的左子树内部有一条很长的路径，而根的两侧都很浅。正确做法是在每个节点处都更新全局最大，根只是其中一个候选。",
      followUp: "构造一棵直径不经过根的树。"
    },
    {
      question: "如果要求返回路径本身而不只是长度，怎么做？",
      answer:
        "在后序更新 best 时记录最佳拐点，再从这个拐点分别向左、向右取最深路径并拼接。也可以用返回 (高度, 路径数组) 的方式，但要注意不可变复制开销；面试中先说明思路再实现。",
      followUp: "多重路径并列时如何只返回一条？"
    },
    {
      question: "复杂度能做到更低吗？",
      answer:
        "不能低于 O(n)：不访问每个节点就无法确认最远路径。后序写法已经是 O(n) 时间、O(h) 空间；可以用 Morris 遍历把空间降到 O(1)，但代码复杂且会临时改树，面试通常不要求。",
      followUp: "O(n) 的下界如何论证？"
    }
  ],

  quiz: [
    {
      question: "二叉树的直径指的是？",
      options: ["任意两节点间最长路径的边数", "根到最远叶子的边数", "节点总数"],
      answerIndex: 0,
      explanation: "直径是任意两点间最长路径，不一定经过根。"
    },
    {
      question: "经过节点 x 的最长路径长度是？",
      options: ["左高 + 右高", "1 + 左高 + 右高", "max(左高, 右高)"],
      answerIndex: 0,
      explanation: "高度按边数计，两段拼起来就是路径总边数。"
    },
    {
      question: "后序求直径的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(log n)"],
      answerIndex: 0,
      explanation: "每个节点只访问一次，best 更新是常数操作。"
    },
    {
      question: "暴力写法相比后序，差在哪里？",
      options: ["对每个节点重复求高度", "不能处理空树", "只能处理平衡树"],
      answerIndex: 0,
      explanation: "重复计算让链状树退化为 O(n²)。"
    }
  ],

  relatedProblems: [
    { id: "lc0104", reason: "最大深度只返回高度；本题在此基础上用 left+right 更新直径，是直接扩展。" },
    { id: "lc0226", reason: "翻转二叉树同样后序处理每个节点，可对比“返回什么、顺手更新什么”。" },
    { id: "lc0101", reason: "对称判断也成对比较左右子树，但与直径的聚合目标不同，可对照返回值设计。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
