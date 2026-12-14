/* ==========================================================================
   hot100/data/lc0104.js — LeetCode 104：二叉树的最大深度（简单，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 树输入统一使用层序数组，例如：3,9,20,null,null,15,7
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
      return { ok: false, error: "请输入层序数组，例如：3,9,20,null,null,15,7" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请按层序写节点，例如：3,9,20,null,null,15,7" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，最多 ${MAX_NODES} 个有效节点与 ${MAX_LEVELS} 层。` };
    }
    let body = text;
    if (body.startsWith("[")) {
      if (!body.endsWith("]")) return { ok: false, error: "方括号没有配对，请写成 [3,9,20,null,null,15,7] 这样的完整数组。" };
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
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：3,9,20,null,null,15,7" };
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

const TRACE_CODE_PY = `def max_depth(root):
    if not root:
        return 0
    left = max_depth(root.left)
    right = max_depth(root.right)
    depth = 1 + max(left, right)
    return depth`;

const TRACE_CODE_JS = `function maxDepth(root) {
  if (!root) return 0;
  const left = maxDepth(root.left);
  const right = maxDepth(root.right);
  return 1 + Math.max(left, right);
}`;

const CONTRAST_CODE_PY = `def max_depth_bfs(root):
    if not root:
        return 0
    queue = [root]
    depth = 0
    while queue:
        depth += 1
        for _ in range(len(queue)):
            node = queue.pop(0)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
    return depth`;

const CONTRAST_CODE_JS = `function maxDepthBfs(root) {
  if (!root) return 0;
  let queue = [root];
  let depth = 0;
  while (queue.length > 0) {
    depth += 1;
    const size = queue.length;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
  }
  return depth;
}`;

/** 主场景：后序 DFS，左右子树各返回高度，父节点取较大者加一。 */
function traceGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const states = new Map();
  const badges = new Map();
  const path = [];
  const returned = [];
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
    { title: "递归栈（自顶向下）", items: path.map((n, i) => `${i + 1}. max_depth(${n.val})`) },
    { title: "已返回高度", items: returned.length ? returned : ["（还没有节点返回）"] }
  ];
  const visual = () => treeVisual(root, states, badges, panel());

  push({
    title: `初始化：调用 max_depth(${root.val})`,
    description: `层序数组是 [${data.values.map((v) => (v === null ? "null" : v)).join(", ")}]，根节点为 ${root.val}。最大深度等于“从根到最远叶子的边数加一”，递归写法让左右子树各自报告高度。`,
    codeLines: cl("def max_depth", "function maxDepth"),
    variables: [
      { name: "root", value: String(root.val), changed: true },
      { name: "递归深度", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：每次调用只相信子树返回的高度，不重复遍历子树内部。",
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
        description: `max_depth(${node.val}) 开始，递归深度 ${path.length}。左孩子是 ${node.left ? node.left.val : "null"}，右孩子是 ${node.right ? node.right.val : "null"}；先求左子树高度。`,
        codeLines: cl("if not root", "if (!root)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 正在等待左右子树的高度。`
      });
      tasks.push({ node, phase: 1 });
      if (node.left) tasks.push({ node: node.left, phase: 0 });
    } else if (task.phase === 1) {
      const leftH = node.left ? node.left.height : 0;
      push({
        title: `左子树返回：${node.left ? node.left.val : "null"} 的高度是 ${leftH}`,
        description: `节点 ${node.val} 的左孩子是 ${node.left ? node.left.val : "null"}，返回高度 ${leftH}；接着求右子树高度。`,
        codeLines: cl("left = max_depth", "const left"),
        variables: [
          { name: "left", value: String(leftH), changed: true },
          { name: "当前节点", value: String(node.val), changed: false }
        ],
        visual: visual(),
        invariant: "不变量：左子树的高度已经确定，且不会再变化。"
      });
      tasks.push({ node, phase: 2 });
      if (node.right) tasks.push({ node: node.right, phase: 0 });
    } else if (task.phase === 2) {
      const leftH = node.left ? node.left.height : 0;
      const rightH = node.right ? node.right.height : 0;
      push({
        title: `右子树返回：${node.right ? node.right.val : "null"} 的高度是 ${rightH}`,
        description: `节点 ${node.val} 的右孩子是 ${node.right ? node.right.val : "null"}，返回高度 ${rightH}；现在比较 left=${leftH} 与 right=${rightH}。`,
        codeLines: cl("right = max_depth", "const right"),
        variables: [
          { name: "left", value: String(leftH), changed: false },
          { name: "right", value: String(rightH), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：左右子树高度都已就绪，可以计算当前节点高度。"
      });
      tasks.push({ node, phase: 3 });
    } else {
      const leftH = node.left ? node.left.height : 0;
      const rightH = node.right ? node.right.height : 0;
      node.height = 1 + Math.max(leftH, rightH);
      path.pop();
      states.set(node.index, "done");
      badges.set(node.index, `h=${node.height}`);
      returned.push(`${node.val}: h=${node.height}`);
      const frame = {
        title: `计算并返回：${node.val} 的高度 = ${node.height}`,
        description: `节点 ${node.val} 取左右较大者：1 + max(${leftH}, ${rightH}) = ${node.height}。它返回给父节点，作为父节点一侧的高度。`,
        codeLines: cl("depth = 1 + max", "return 1 + Math.max"),
        variables: [
          { name: "left", value: String(leftH), changed: false },
          { name: "right", value: String(rightH), changed: false },
          { name: "返回高度", value: String(node.height), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 的子树高度 ${node.height} 已经确定，不再重复计算。`,
        annotation: `后序返回 h=${node.height}`
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt = {
          question: `节点 ${node.val} 的高度由什么决定？`,
          options: [
            `1 + max(左高 ${leftH}, 右高 ${rightH}) = ${node.height}`,
            `左高 + 右高 = ${leftH + rightH}`,
            "只看它是第几层"
          ],
          answerIndex: 0,
          explanation: "高度是到最远叶子的层数，取左右较大者再加一，不能把左右相加。"
        };
      }
      push(frame);
    }
  }

  push({
    title: `结束：最大深度 = ${root.height}`,
    description: `根节点 ${root.val} 返回高度 ${root.height}，说明整棵树最多 ${root.height} 层；所有 ${returned.length} 个节点的高度都只算了一次。`,
    codeLines: cl("return depth", "return 1 + Math.max"),
    variables: [
      { name: "最大深度", value: String(root.height), changed: false },
      { name: "已返回节点数", value: String(returned.length), changed: true }
    ],
    visual: visual(),
    invariant: "终止：根的高度就是整棵树的最大深度。",
    annotation: "后序完成"
  });

  return steps;
}

/** 对照场景：层序 BFS，每处理完一层 depth 加一。 */
function contrastGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  let queue = [root];
  let depth = 0;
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
  const visual = (current, next) => ({
    type: "stack-queue",
    containers: [
      {
        title: "本层剩余队列",
        kind: "queue",
        items: (current || []).map((n, i) => ({
          value: String(n.val),
          state: i === 0 ? "active" : "idle"
        }))
      },
      {
        title: "下一层队列",
        kind: "queue",
        items: (next || []).map((n) => ({ value: String(n.val), state: "swap" }))
      }
    ]
  });

  push({
    title: `初始化：queue = [${root.val}]，depth = 0`,
    description: `层序写法把根 ${root.val} 放进队列，深度从 0 开始；每进入一层，depth 加一，再把这一层的所有节点出队并放入孩子。`,
    codeLines: cl("queue = [root]", "let queue = [root]"),
    variables: [
      { name: "depth", value: "0", changed: true },
      { name: "队列长度", value: "1", changed: true }
    ],
    visual: visual(queue, []),
    invariant: "不变量：队列里始终是“当前层还没出队的节点 + 下一层的孩子”，深度等于已完成的层数。",
    annotation: "根节点入队"
  });

  while (queue.length > 0 && steps.length < MAX_STEPS) {
    depth += 1;
    const size = queue.length;
    const next = [];
    push({
      title: `进入第 ${depth} 层：本层共 ${size} 个节点`,
      description: `depth 增加到 ${depth}；本层有 ${size} 个节点（${queue.map((n) => n.val).join(", ")}），接下来逐个出队，把它们的非空孩子放进下一层队列。`,
      codeLines: cl("depth += 1", "depth += 1"),
      variables: [
        { name: "depth", value: String(depth), changed: true },
        { name: "本层节点数", value: String(size), changed: true }
      ],
      visual: visual(queue, next),
      invariant: `不变量：进入第 ${depth} 层时，队列里恰好是这一层的全部节点。`
    });
    for (let i = 0; i < size && steps.length < MAX_STEPS; i++) {
      const node = queue.shift();
      const kids = [];
      if (node.left) {
        next.push(node.left);
        kids.push(node.left.val);
      }
      if (node.right) {
        next.push(node.right);
        kids.push(node.right.val);
      }
      const frame = {
        title: `出队 ${node.val}，孩子入队`,
        description: `节点 ${node.val} 出队；孩子 ${kids.length ? kids.join("、") + " 进入下一层队列" : "两个都为 null，不产生新节点"}。下一层目前有 ${next.length} 个节点。`,
        codeLines: cl("node = queue.pop(0)", "const node = queue.shift"),
        variables: [
          { name: "出队节点", value: String(node.val), changed: true },
          { name: "下一层大小", value: String(next.length), changed: true }
        ],
        visual: visual(queue, next),
        invariant: "不变量：出队顺序是从左到右，保证同层节点全部处理完才进入下一层。"
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt = {
          question: `处理完第 ${depth} 层后，depth 应该是多少？`,
          options: [String(depth), String(depth + 1), "0"],
          answerIndex: 0,
          explanation: "depth 在进入这一层时已经加一，这一层处理完它仍代表当前层数。"
        };
      }
      push(frame);
    }
    queue = next;
    push({
      title: `第 ${depth} 层处理完，队列换成下一层（${queue.length} 个）`,
      description: `本层全部出队后，queue 变成下一层 [${queue.map((n) => n.val).join(", ") || "空"}]；若为空说明 ${depth} 是最后一层，最大深度就是 ${depth}。`,
      codeLines: cl("queue = [root]", "queue = [root]"),
      variables: [
        { name: "depth", value: String(depth), changed: false },
        { name: "队列长度", value: String(queue.length), changed: true }
      ],
      visual: visual(queue, []),
      invariant: `不变量：已处理 ${depth} 层，队列里只剩第 ${depth + 1} 层。`
    });
  }

  push({
    title: `结束：最大深度 = ${depth}`,
    description: `队列为空，最后处理的第 ${depth} 层就是最深的一层；BFS 一层一层推进，深度 naturally 等于层数。`,
    codeLines: cl("return depth", "return depth"),
    variables: [
      { name: "最大深度", value: String(depth), changed: false }
    ],
    visual: visual([], []),
    invariant: "终止：队列为空，depth 就是最大层数。",
    annotation: "层序 BFS 完成"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0104",
  number: 104,
  order: 37,
  title: "二叉树的最大深度",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["最大深度", "后序返回高度", "层序 BFS", "高度徽章"],
  tags: ["二叉树", "递归", "BFS"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0104",
  hrefHot: "problem.html?id=lc0104",
  dataFile: "hot100/data/lc0104.js",
  oneLiner: "最大深度等于根的高度：后序让左右子树先报告高度，父节点取较大者加一。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，返回它的最大深度。最大深度指从根节点到最远叶子节点的路径上的节点个数（有的资料按边数计，本题按节点数，根自己算一层）。</p><p>例如 [3,9,20,null,null,15,7]：3 是第 1 层，9 和 20 是第 2 层，15 和 7 是第 3 层，所以答案是 3。空树深度为 0。</p><p>核心直觉：一棵树的高度 = 1 + 左右子树高度的较大者。只要左右子树各自把高度报上来，根的高度就确定了，不需要重复进入子树内部。</p>",
    examples: [
      {
        input: "root = [3,9,20,null,null,15,7]",
        output: "3",
        explanation:
          "9 是叶子高度 1，15、7 也是 1；20 取 max(1,1)+1=2；根 3 取 max(1,2)+1=3。"
      },
      {
        input: "root = [1,2,3,4]",
        output: "3",
        explanation: "1→2→4 是最长路径，共 3 个节点；右孩子 3 只有 2 层。"
      },
      {
        input: "root = []",
        output: "0",
        explanation: "空树没有节点，深度定义为 0，递归的第一行直接返回。"
      }
    ],
    constraints: [
      "节点数在 0 到 10^4 之间：规模可能很大，递归深度最坏为 n，需要说明栈空间；本题演示上限收窄到 31 个节点。",
      "节点值范围 -100 到 100：值不影响深度，只影响显示，负数与重复值都无需特殊处理。",
      "空树返回 0：递归终止条件必须先判断 root 是否为空。",
      "结果只与结构有关：交换左右孩子不改变深度，因此不需要区分左右顺序。"
    ],
    terms: [
      "深度：根到节点的层数，根为第 1 层。",
      "高度：节点到最远叶子的层数，叶子为 1。",
      "后序遍历：先左、再右、最后根。",
      "层序 BFS：按层从上到下、从左到右扫描。",
      "递归深度：调用栈的最大层数。"
    ]
  },

  hints: [
    "识别题型：题目只问“最远叶子有多远”，没有任何查找值或路径要求，属于树的结构统计题；看到“最大深度/高度”就应该想到后序返回或层序计数。",
    "找不变量：对任意节点，它的高度只由左右子树高度决定：h = 1 + max(h左, h右)；子树一旦返回高度，就不会再被重复计算。",
    "选数据结构：后序 DFS 用调用栈，代码 5 行；层序 BFS 用队列，每层处理完 depth 加一。两者时间都是 O(n)，DFS 空间 O(h)，BFS 空间最宽层宽度。"
  ],

  analogyHtml:
    "<p>生活类比：想知道一栋楼有多高，你可以问每个房间的管家“你下面还有几层？”管家不会自己往下跑，而是分别问左右两个副管家，再把两人的答案取较大者加一。每个房间只被问一次，答案层层上报，最后门口的总管家报出总层数。</p><p>另一种方法是逐层清点：从一楼开始，把这一层所有房间的工作人员都请出来，登记他们各自的下属在哪些房间，再去下一层。层数就是“清点了几轮”。前者像后序 DFS，后者像层序 BFS。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个节点都单独求一次高度</div><div class=\"compare-body\"><ul><li>对每个节点都从它出发重新走到叶子，链条上的节点被反复访问。</li><li>最坏情况是一条链，总代价 1+2+…+n，时间 O(n²)。</li></ul><div class=\"compare-highlight\">冗余来源：子树高度已经算过，却没有保存给父节点复用。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：后序一次返回</div><div class=\"compare-body\"><ul><li>左右子树各自返回高度，父节点直接取 max 加一，每个节点只进一次。</li><li>时间 O(n)，空间 O(h)（递归栈）。</li></ul><div class=\"compare-highlight\">优化依据：高度是自底向上的聚合量，子问题结果可以一次复用。</div></div></div>",

  insightHtml:
    "<p>状态定义：height(x) 表示以 x 为根的子树的最大深度（节点数）。叶子满足 height = 1；空节点 height = 0。</p><p>转移：height(x) = 1 + max(height(x.left), height(x.right))。为什么是 max 而不是相加？因为深度只沿一条路径走到底，左右两条路径只能选更长的那条。</p><p>层序视角：BFS 每处理完一层，depth 加一；队列为空时，depth 恰好等于层数，也就是最大深度。</p>",

  proofHtml:
    "<p>初始化：空节点返回 0，符合“没有节点就没有层”的定义。</p><p>保持：假设左右子树都已正确返回各自高度。以 x 为根的任意一条根到叶路径，第一步必然进入左或右子树，因此最长路径长度 = 1 + max(左右最长)，这正是转移公式。</p><p>终止：根节点返回后，它代表整棵树，返回值即最大深度。BFS 版本中，每层节点全部出队后才进入下一层，depth 不会多算也不会漏算。</p>",

  walkthroughHtml:
    "<ol><li>[3,9,20,null,null,15,7]：进入 3 → 进入 9。</li><li>9 左右都空：left=0，right=0，返回 h=1。</li><li>回到 3：left=1；进入 20。</li><li>20 进入 15：返回 h=1；进入 7：返回 h=1。</li><li>20 计算 1+max(1,1)=2，返回 h=2。</li><li>根 3：left=1，right=2，返回 1+max(1,2)=3。</li><li>BFS 对照：第 1 层 [3]，第 2 层 [9,20]，第 3 层 [15,7]，第 4 层空，depth=3。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)，h 为树高；BFS 为 O(最宽层)",
    best: "O(n)：必须看遍所有节点才能确定最远叶子",
    worst: "O(n)：链状树递归深度 n",
    amortized: "O(1) 均摊到每个节点",
    reason:
      "每个节点恰好进入递归一次、出队一次，常数次比较，所以时间 O(n)。DFS 的额外空间是调用栈，最深为树高 h；BFS 的额外空间是队列，最大为最宽一层。结果只存一个整数，不随 n 增长。",
    prerequisites: ["二叉树的 left / right 指针", "递归或队列", "理解“高度 = 1 + max(左右)”"],
    signals: ["最大深度", "树高", "后序返回", "层序计数"]
  },

  figures: [
    {
      id: "fig-postorder-height",
      title: "后序返回：高度从叶子往上长",
      instruction:
        "点击叶子、内部节点、根与高度公式热点；切换“树形返回 / 返回值列表”视角，拖动滑杆对比计算前后的高度标注。",
      caption: "每个节点只在左右子树都返回后才计算高度，且只计算一次。",
      svgModes: [
        {
          id: "mode-tree",
          label: "树形：h = 1 + max(左, 右)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后序计算树高示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="86" x2="250" y2="156" class="viz-edge"/>
  <line x1="380" y1="86" x2="510" y2="156" class="viz-edge"/>
  <line x1="510" y1="172" x2="440" y2="242" class="viz-edge"/>
  <line x1="510" y1="172" x2="580" y2="242" class="viz-edge"/>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="70" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="76" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <rect x="330" y="30" width="100" height="20" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="45" text-anchor="middle" font-size="11" fill="var(--text-primary)">h = 3</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="250" cy="172" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2.5"/>
    <text x="250" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">9</text>
    <text x="250" y="214" text-anchor="middle" font-size="12" fill="var(--algo-done-border)">叶子返回 h = 1</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="510" cy="172" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2.5"/>
    <text x="510" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">20</text>
    <text x="510" y="214" text-anchor="middle" font-size="12" fill="var(--algo-swap-border)">h = 2</text>
  </g>
  <g data-hotspot="hs-leaf15" tabindex="0">
    <circle cx="440" cy="258" r="20" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="440" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">15</text>
    <text x="440" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">h = 1</text>
  </g>
  <g data-hotspot="hs-formula" tabindex="0">
    <rect x="80" y="306" width="600" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="326" text-anchor="middle" font-size="12" fill="var(--text-primary)">根 h = 1 + max(左 1, 右 2) = 3；深度 = 层数 = 3</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根节点 3：最后返回",
              detail:
                "根节点拿到左高 1、右高 2 之后，才计算 1 + max(1, 2) = 3；它是整个递归中最后一个返回的节点，返回时整棵树的高度就确定了。"
            },
            {
              id: "hs-left",
              title: "左孩子 9：叶子",
              detail:
                "9 的左右孩子都是 null，两个子问题都返回 0，所以 1 + max(0, 0) = 1；叶子节点的高度永远是 1，它是整棵高度计算的最小单位，也是所有返回值里最早确定的。"
            },
            {
              id: "hs-right",
              title: "右孩子 20",
              detail:
                "20 的两个孩子 15、7 都返回 1，因此 20 的高度是 1 + max(1, 1) = 2；它比左侧的 9 更高，所以根节点最终选择了右子树这一边的高度。"
            },
            {
              id: "hs-leaf15",
              title: "叶子 15",
              detail:
                "15 没有孩子，返回高度 1；虽然它和 7 都是叶子，但高度相同，父节点 20 取任意一边都不影响结果，这正是 max 的对称性。"
            },
            {
              id: "hs-formula",
              title: "高度公式",
              detail:
                "h(x) = 1 + max(h(左), h(右))；深度是层数，恰好等于根的高度。注意不是左右相加，相加得到的是节点总数或路径拐弯长度。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "计算前",
              afterLabel: "计算后",
              sliderLabel: "拖动滑杆对比返回高度前后的树",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"计算前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">3, 9, 20, 15, 7 都没有高度标注</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">进入节点只知道结构，不知道高度</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"计算后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">9:h1  15:h1  7:h1  20:h2  3:h3</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每个节点的高度只由孩子决定，自底向上确定</text></svg>"
            }
          ]
        },
        {
          id: "mode-return-list",
          label: "返回值列表：后序顺序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后序返回值列表示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">返回顺序：孩子一定先于父亲</text>
  <g data-hotspot="hs-row1" tabindex="0">
    <rect x="90" y="72" width="580" height="38" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">1) 9 返回 h=1    2) 15 返回 h=1    3) 7 返回 h=1</text>
  </g>
  <g data-hotspot="hs-row2" tabindex="0">
    <rect x="90" y="126" width="580" height="38" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="150" text-anchor="middle" font-size="13" fill="var(--text-primary)">4) 20 返回 h=2（孩子 15、7 已经返回）</text>
  </g>
  <g data-hotspot="hs-row3" tabindex="0">
    <rect x="90" y="180" width="580" height="38" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">5) 3 返回 h=3（左 1、右 2 都已就绪）</text>
  </g>
  <g data-hotspot="hs-len" tabindex="0">
    <rect x="90" y="248" width="580" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="272" text-anchor="middle" font-size="12" fill="var(--text-primary)">列表长度 = 节点数 5，每项恰好出现一次</text>
    <text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">这就是 O(n) 的来源：没有重复进入子树</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-row1",
              title: "叶子先返回",
              detail:
                "9、15、7 都是叶子，它们最早返回，高度都是 1；任何父节点都必须等自己的孩子出现在列表里，才能计算自己的高度。"
            },
            {
              id: "hs-row2",
              title: "20 第二层返回",
              detail:
                "20 的两个孩子 15、7 都已经返回 1，所以它得到 1 + max(1, 1) = 2；如果孩子还没返回就急着计算，就会拿到错误的默认值，导致最终答案偏小。"
            },
            {
              id: "hs-row3",
              title: "根最后返回",
              detail:
                "3 是最后一项，返回 3；它的左孩子 9 返回 1，右孩子 20 返回 2，取较大者 2 再加一，正好等于整棵树的层数，也就是最大深度。"
            },
            {
              id: "hs-len",
              title: "每项只出现一次",
              detail:
                "返回列表长度等于节点数 5，每个节点恰好出现一次，说明后序写法没有重复遍历，时间复杂度为 O(n)，而不是平方级。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "returned", label: "已返回高度" },
        { name: "waiting", label: "等待中" }
      ]
    },
    {
      id: "fig-bfs-levels",
      title: "层序 BFS：一层一层量高度",
      instruction:
        "点击队列、当前层、下一层与 depth 计数热点；切换“逐层快照 / 队列变化”视角，观察队列如何按层滚动。",
      caption: "BFS 不返回高度，而是数层数：每处理完一层 depth 加一。",
      svgModes: [
        {
          id: "mode-levels",
          label: "逐层快照",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="层序快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">同一棵树，按层切成 3 份</text>
  <g data-hotspot="hs-level1" tabindex="0">
    <rect x="90" y="76" width="580" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 层：[3] → depth = 1</text>
  </g>
  <g data-hotspot="hs-level2" tabindex="0">
    <rect x="90" y="132" width="580" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="157" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 层：[9, 20] → depth = 2</text>
  </g>
  <g data-hotspot="hs-level3" tabindex="0">
    <rect x="90" y="188" width="580" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="213" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 3 层：[15, 7] → depth = 3</text>
  </g>
  <g data-hotspot="hs-stop" tabindex="0">
    <rect x="90" y="258" width="580" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 4 层队列为空 → 停止，答案 = 3</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-level1",
              title: "第 1 层",
              detail:
                "初始队列只有根 3，进入第一层后 depth 从 0 变成 1；这一层只出队 1 个节点，它的两个孩子 9、20 被放进下一层队列，队列长度变成 2。"
            },
            {
              id: "hs-level2",
              title: "第 2 层",
              detail:
                "队列里是 9、20 共 2 个节点，depth 加到 2；9 没有孩子，20 把 15、7 放进下一层，所以下一层仍然有 2 个节点，层数继续增长，这就是按层推进的含义。"
            },
            {
              id: "hs-level3",
              title: "第 3 层",
              detail:
                "队列里是 15、7，depth 加到 3；它们都没有孩子，下一层队列为空，因此第三层就是最后一层，循环即将结束，之后队列被替换成空数组。"
            },
            {
              id: "hs-stop",
              title: "停止条件",
              detail:
                "下一层队列为空时循环结束，depth 停在 3；层序写法不需要回溯，也不需要比较高度，天然按层计数，这就是它和 DFS 最大的区别。"
            }
          ]
        },
        {
          id: "mode-queue",
          label: "队列变化：本轮与下一轮",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 队列变化">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">处理第 2 层时：本层出队，孩子进下一层</text>
  <g data-hotspot="hs-current" tabindex="0">
    <rect x="70" y="80" width="620" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">本层队列：[9, 20]（front 在左）</text>
  </g>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="70" y="140" width="300" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="220" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">出队 9 → 无孩子</text>
  </g>
  <g data-hotspot="hs-push" tabindex="0">
    <rect x="390" y="140" width="300" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">出队 20 → 入队 15、7</text>
  </g>
  <g data-hotspot="hs-next" tabindex="0">
    <rect x="70" y="208" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="236" text-anchor="middle" font-size="13" fill="var(--text-primary)">下一层队列：[15, 7]</text>
  </g>
  <g data-hotspot="hs-size" tabindex="0">
    <rect x="70" y="276" width="620" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-primary)">先记下 size = 2，再出队 2 次，保证只处理本层，不多不少</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-current",
              title: "本层队列",
              detail:
                "进入一层时先记下 size，本层队列长度在本轮固定；队列本身会边出队边变短，所以不能直接用 queue.length 当循环条件，否则下一层节点会被混进来。"
            },
            {
              id: "hs-pop",
              title: "出队 9",
              detail:
                "9 出队后没有孩子，不往下一层放任何东西；它不影响 depth，因为 depth 是按层加的，而不是按节点加的，每层只加一次。"
            },
            {
              id: "hs-push",
              title: "出队 20 并入队孩子",
              detail:
                "20 出队时把 15、7 依次入队；入队顺序从左到右，保证下一层的处理顺序与树的形状一致，后续出队顺序也不会乱。"
            },
            {
              id: "hs-next",
              title: "下一层队列",
              detail:
                "处理完本层后，queue 被替换成 [15, 7]；下一轮 depth 加一，队列长度变成 2，如此往复，直到队列为空为止；注意 depth 是进入每层时加一，而不是每个节点加一。"
            },
            {
              id: "hs-size",
              title: "size 的作用",
              detail:
                "如果边出队边用 queue.length 判断，就会把下一层刚入队的节点也算进本轮，导致一层被拆成好几层；先冻结 size 才能严格分层，depth 才准确。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "current", label: "本层" },
        { name: "next", label: "下一层" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-postorder",
      title: "后序 DFS：左右子树先报高度",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示主解法：后序遍历，先求左子树高度，再求右子树高度，最后 1 + max 得到当前节点高度并返回。每一帧显示当前节点、递归栈与已返回高度徽章，同步高亮 Python / JS 代码，直观看到“子树只算一次”的复用过程。",
      presets: [
        {
          label: "常规：3,9,20,null,null,15,7",
          value: "3,9,20,null,null,15,7",
          explanation: "左右高度分别是 1 和 2，根返回 3。"
        },
        {
          label: "边界：1,2,3,4",
          value: "1,2,3,4",
          explanation: "4 个节点，最长路径 1→2→4 共 3 层。"
        },
        {
          label: "反直觉：4,3,null,2,null,null,null,1",
          value: "4,3,null,2,null,null,null,1",
          explanation: "退化成 4 层左斜链，递归深度等于节点数，答案 4。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：3,9,20,null,null,15,7",
        placeholder: "例如: 3,9,20,null,null,15,7",
        example: "3,9,20,null,null,15,7",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非整数、父节点为 null 的位置、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["def max_depth", "入口：求以 root 为根的树高。"],
          ["if not root", "空节点高度为 0。"],
          ["return 0", "递归终止。"],
          ["left = max_depth", "先求左子树高度。"],
          ["right = max_depth", "再求右子树高度。"],
          ["depth = 1 + max", "当前节点高度 = 较大者加一。"],
          ["return depth", "返回给父节点。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function maxDepth", "入口函数。"],
          ["if (!root) return 0", "空节点返回 0。"],
          ["const left", "左子树高度。"],
          ["const right", "右子树高度。"],
          ["return 1 + Math.max", "取较大者加一返回。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：任何节点返回时，其左右子树高度都已确定，且该子树内每个节点只被访问一次。",
      quizPromptCount: 1,
      ariaLabel: "二叉树最大深度后序动画舞台：节点由叶子向上返回高度徽章，右侧显示递归栈与已返回高度。"
    },
    {
      id: "scene-contrast-bfs",
      title: "对照：层序 BFS 数层数",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景演示另一种解法：用队列做层序遍历，每进入一层 depth 加一，处理完该层所有节点后队列换成下一层。与后序 DFS 相比，它不需要返回值聚合，而是直接数层数；每一帧显示本层队列、下一层队列与 depth，用来对照两种思路的空间与可读性。",
      presets: [
        {
          label: "常规：3,9,20,null,null,15,7",
          value: "3,9,20,null,null,15,7",
          explanation: "三层，depth 依次变成 1、2、3。"
        },
        {
          label: "边界：1,2,3",
          value: "1,2,3",
          explanation: "三层满节点，最小可演示的完整树形。"
        },
        {
          label: "反直觉：4,2,6,1,3,5,7",
          value: "4,2,6,1,3,5,7",
          explanation: "满二叉搜索树，三层且每层节点数翻倍。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：3,9,20,null,null,15,7",
        placeholder: "例如: 3,9,20,null,null,15,7",
        example: "3,9,20,null,null,15,7",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def max_depth_bfs", "层序入口。"],
          ["if not root", "空树直接返回 0。"],
          ["queue = [root]", "根入队。"],
          ["depth = 0", "层数计数器。"],
          ["while queue", "队列非空就还有层。"],
          ["depth += 1", "进入新的一层。"],
          ["for _ in range", "冻结本层节点数。"],
          ["node = queue.pop", "逐个出队。"],
          ["queue.append(node.left)", "左孩子进入下一层。"],
          ["queue.append(node.right)", "右孩子进入下一层。"],
          ["return depth", "队列为空时 depth 即答案。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function maxDepthBfs", "层序入口。"],
          ["if (!root) return 0", "空树返回 0。"],
          ["let queue", "根入队。"],
          ["let depth", "层数计数器。"],
          ["while (queue.length", "队列非空。"],
          ["depth += 1", "进入新的一层。"],
          ["const size", "冻结本层长度。"],
          ["queue.shift", "出队。"],
          ["queue.push(node.left)", "左孩子入队。"],
          ["queue.push(node.right)", "右孩子入队。"],
          ["return depth", "返回层数。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：每轮开始时队列恰好包含当前层的全部节点，depth 等于已完成层数加一。",
      quizPromptCount: 1,
      ariaLabel: "二叉树层序 BFS 动画舞台：本层队列与下一层队列并排，depth 随层数递增。"
    }
  ],

  pitfalls: [
    {
      title: "把左右高度相加",
      badHtml: "<p>错误做法：<code>depth = 1 + left + right</code>，把高度当成节点总数。</p>",
      goodHtml: "<p>正确做法：<code>depth = 1 + max(left, right)</code>，深度只沿一条路径。</p>",
      badCode: "left = max_depth(root.left)\nright = max_depth(root.right)\nreturn 1 + left + right",
      goodCode: "left = max_depth(root.left)\nright = max_depth(root.right)\nreturn 1 + max(left, right)",
      why: "左右相加得到的是整棵子树的节点数（或拐弯路径长度），而深度只取最长的那一条分支。"
    },
    {
      title: "BFS 里边出队边用 queue.length 分层",
      badHtml: "<p>错误做法：<code>for i in range(len(queue))</code> 在出队后重新取长度。</p>",
      goodHtml: "<p>正确做法：进入一层时先 <code>size = len(queue)</code>，只循环 size 次。</p>",
      badCode: "while queue:\n    depth += 1\n    for _ in range(len(queue)):\n        node = queue.pop(0)\n        if node.left:\n            queue.append(node.left)",
      goodCode: "while queue:\n    depth += 1\n    size = len(queue)\n    for _ in range(size):\n        node = queue.pop(0)\n        if node.left:\n            queue.append(node.left)",
      why: "入队的下一层节点会立刻改变队列长度，边循环边取长度会一层拆成多层，depth 偏大。"
    },
    {
      title: "空树没有终止条件",
      badHtml: "<p>错误做法：递归里直接 <code>max_depth(root.left)</code>，没有先判断 root。</p>",
      goodHtml: "<p>正确做法：第一行 <code>if not root: return 0</code>。</p>",
      badCode: "def max_depth(root):\n    left = max_depth(root.left)\n    return 1 + left",
      goodCode: "def max_depth(root):\n    if not root:\n        return 0\n    left = max_depth(root.left)\n    return 1 + left",
      why: "空节点的 left 访问会报错；终止条件让空树和叶子都被正确归零。"
    }
  ],

  interview: [
    {
      question: "最小深度怎么求？和最大深度有什么陷阱？",
      answer:
        "最小深度是根到最近叶子的层数。不能照抄最大深度把 max 换成 min：如果节点只有一个孩子，另一个空孩子返回 0，min 会错误地取 0。正确做法是空孩子返回一个很大的哨兵，或者对只有一个孩子的情况单独处理。",
      followUp: "为什么 [1,null,2] 的最小深度是 2 而不是 1？"
    },
    {
      question: "递归深度 n 会不会栈溢出？如何避免？",
      answer:
        "链状树深度等于 n，10^4 个节点在部分语言会超出默认栈。可以改用显式栈（迭代后序）或 BFS 队列，两者都把调用栈换成堆上的容器；也可以用 Morris 遍历把额外空间降到 O(1)。",
      followUp: "迭代后序为什么要记录 lastVisited？"
    },
    {
      question: "如何求树的直径？它和深度有什么关系？",
      answer:
        "直径是任意两节点间最长路径的边数，等于每个节点“左高 + 右高”的最大值。后序遍历时顺便更新全局最大值即可，时间仍是 O(n)；它复用的正是本题的高度返回值。",
      followUp: "为什么直径不能直接用根的两个高度相加？"
    }
  ],

  quiz: [
    {
      question: "二叉树的最大深度等于？",
      options: ["根节点的高度", "所有节点高度之和", "最宽一层的节点数"],
      answerIndex: 0,
      explanation: "根到最远叶子的层数就是根的高度，也是最大深度。"
    },
    {
      question: "后序递归中，节点高度何时计算？",
      options: ["左右子树都返回之后", "进入节点时", "只计算叶子"],
      answerIndex: 0,
      explanation: "需要先知道左右高度，才能取 max 加一。"
    },
    {
      question: "BFS 分层时为什么要先保存 size？",
      options: ["因为入队的下一层节点会改变队列长度", "因为队列不能为空", "因为 depth 需要减一"],
      answerIndex: 0,
      explanation: "冻结 size 才能保证本轮只处理当前层的节点。"
    },
    {
      question: "空树的最大深度是？",
      options: ["0", "1", "-1"],
      answerIndex: 0,
      explanation: "没有节点就没有层，按题目定义返回 0。"
    }
  ],

  relatedProblems: [
    { id: "lc0094", reason: "中序遍历同样沿树递归，但关注访问顺序而非高度聚合，可对比返回值的使用方式。" },
    { id: "lc0226", reason: "翻转二叉树也是后序递归，先处理孩子再处理根，只是不返回高度。" },
    { id: "lc0543", reason: "直径在后序高度返回值的基础上再维护全局最优，是本题的直接升级。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
