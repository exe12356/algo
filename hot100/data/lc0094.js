/* ==========================================================================
   hot100/data/lc0094.js — LeetCode 94：二叉树的中序遍历（简单，二叉树）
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

/** tree 渲染器载荷：节点状态、徽章与右侧辅助面板。 */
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

/** 在代码字符串里找唯一片段所在行，返回 1-based 行号。 */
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

const TRACE_CODE_PY = `def inorder(root):
    result = []
    def visit(node):
        if not node:
            return
        visit(node.left)
        result.append(node.val)
        visit(node.right)
    visit(root)
    return result`;

const TRACE_CODE_JS = `function inorderTraversal(root) {
  const result = [];
  function visit(node) {
    if (!node) return;
    visit(node.left);
    result.push(node.val);
    visit(node.right);
  }
  visit(root);
  return result;
}`;

const CONTRAST_CODE_PY = `def inorder_iterative(root):
    result = []
    stack = []
    curr = root
    while curr or stack:
        while curr:
            stack.append(curr)
            curr = curr.left
        curr = stack.pop()
        result.append(curr.val)
        curr = curr.right
    return result`;

const CONTRAST_CODE_JS = `function inorderIterative(root) {
  const result = [];
  const stack = [];
  let curr = root;
  while (curr || stack.length > 0) {
    while (curr) {
      stack.push(curr);
      curr = curr.left;
    }
    curr = stack.pop();
    result.push(curr.val);
    curr = curr.right;
  }
  return result;
}`;

/** 主场景：递归中序，逐帧展示“进入 / 记录 / 返回”三次经过时机。 */
function traceGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const result = [];
  const states = new Map();
  const path = [];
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
    { title: "递归栈（祖先路径）", items: path.map((n, i) => `${i + 1}. visit(${n.val})`) },
    { title: "结果序列 result", items: result.length ? [result.join(" → ")] : ["（空）"] }
  ];
  const visual = () => treeVisual(root, states, null, panel());

  push({
    title: `初始化：result = []，调用 visit(${root.val})`,
    description: `层序数组是 [${data.values.map((v) => (v === null ? "null" : v)).join(", ")}]，根节点为 ${root.val}。中序口诀“左 → 根 → 右”：先把整棵左子树走完，才轮到根，最后才是右子树。`,
    codeLines: cl("def inorder", "function inorderTraversal"),
    variables: [
      { name: "result", value: "[]", changed: true },
      { name: "递归深度", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：递归栈从底到顶正好是一条祖先路径，栈里的节点都还没完成“左-根-右”三步。",
    annotation: "准备进入根节点"
  });

  const frames = [{ node: root, phase: 0 }];
  while (frames.length && steps.length < MAX_STEPS) {
    const task = frames.pop();
    const node = task.node;
    if (task.phase === 0) {
      path.push(node);
      states.set(node.index, "active");
      push({
        title: `进入节点 ${node.val}（第 1 次经过）`,
        description: `visit(${node.val}) 开始执行，递归深度变成 ${path.length}。第一次经过只做两件事：检查节点是否为空，然后优先递归左孩子。`,
        codeLines: cl("if not node", "if (!node)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 已进栈但尚未记录，它的左子树还没处理。`,
        annotation: `第 1 次经过 ${node.val}`
      });
      frames.push({ node, phase: 1 });
      if (node.left) frames.push({ node: node.left, phase: 0 });
      frames.push({ node, phase: 3 });
    } else if (task.phase === 1) {
      result.push(node.val);
      states.set(node.index, "done");
      const frame = {
        title: `记录节点 ${node.val}（第 2 次经过）`,
        description: `左子树已经全部处理完，把 ${node.val} 追加到结果，result 变成 [${result.join(", ")}]，共 ${result.length} 个值。接下来转向右子树。`,
        codeLines: cl("result.append", "result.push"),
        variables: [
          { name: "result", value: `[${result.join(", ")}]`, changed: true },
          { name: "已记录个数", value: String(result.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：结果序列是整棵树“已经完整访问过的节点”的中序排列，长度 ${result.length}。`,
        annotation: `第 2 次经过 ${node.val}：左子树已返回`
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt = {
          question: `刚从左子树回到节点 ${node.val}，下一步应该做什么？`,
          options: [
            "先把当前节点加入结果，再去右子树",
            "立刻返回上一层",
            "再进一次左子树"
          ],
          answerIndex: 0,
          explanation: "中序的顺序是左-根-右：左子树完成后正好轮到根，记录完再去右子树。"
        };
      }
      push(frame);
      frames.push({ node, phase: 2 });
      if (node.right) frames.push({ node: node.right, phase: 0 });
    } else if (task.phase === 3) {
      push({
        title: node.left ? `转向左子树：visit(${node.left.val})` : `节点 ${node.val} 没有左孩子`,
        description: node.left
          ? `先不记录 ${node.val}，把控制权交给左孩子 ${node.left.val}；这保证了 ${node.val} 一定排在左子树所有节点之后。`
          : `节点 ${node.val} 的左孩子为空，左子树视为完成，马上就能记录 ${node.val} 自己。`,
        codeLines: cl("visit(node.left)", "visit(node.left)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: false },
          { name: "左孩子", value: node.left ? String(node.left.val) : "null", changed: true }
        ],
        visual: visual(),
        invariant: "不变量：只要还在向左走，栈顶节点的值都不会先于它的左后代进入结果。"
      });
    } else {
      path.pop();
      if (states.get(node.index) !== "done") states.set(node.index, "idle");
      push({
        title: `visit(${node.val}) 返回`,
        description: `节点 ${node.val} 的左、根、右三步都完成了，弹出调用栈，深度回到 ${path.length}；此时结果共有 ${result.length} 个值。`,
        codeLines: cl("def visit", "function visit"),
        variables: [
          { name: "返回节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：返回后栈里只剩 ${path.length} 个祖先，它们都在等待右子树。`
      });
    }
  }

  push({
    title: `结束：返回 [${result.join(", ")}]`,
    description: `全部 ${result.length} 个节点都已按中序记录，根节点的右子树也处理完毕，最终结果是 [${result.join(", ")}]。`,
    codeLines: cl("return result", "return result"),
    variables: [
      { name: "result", value: `[${result.join(", ")}]`, changed: false },
      { name: "节点总数", value: String(result.length), changed: true }
    ],
    visual: visual(),
    invariant: "终止：结果序列长度等于节点总数，且严格按“左-根-右”顺序排列。",
    annotation: "中序遍历完成"
  });

  return steps;
}

/** 对照场景：迭代栈写法，一路向左压栈，弹出即记录，再转向右。 */
function contrastGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const stack = [];
  const result = [];
  let curr = root;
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
  const visual = () => ({
    type: "stack-queue",
    containers: [
      {
        title: "栈：暂存祖先",
        kind: "stack",
        items: stack.map((n, i) => ({
          value: String(n.val),
          state: i === stack.length - 1 ? "active" : "idle"
        }))
      },
      {
        title: "结果序列",
        kind: "queue",
        items: result.map((v, i) => ({
          value: String(v),
          state: i === result.length - 1 ? "done" : "done"
        }))
      }
    ]
  });

  push({
    title: `初始化：curr = ${root.val}，栈为空`,
    description: `迭代写法用 curr 指针一路向左，把沿途节点压栈；栈里保存的正是“还没记录、但左子树已访问”的祖先，初始栈大小为 0。`,
    codeLines: cl("curr = root", "let curr = root"),
    variables: [
      { name: "curr", value: String(root.val), changed: true },
      { name: "栈大小", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：栈中从底到顶的值严格递减（祖先到后代），栈顶是下一个要记录的节点。",
    annotation: "curr 指向根，栈为空"
  });

  while ((curr || stack.length > 0) && steps.length < MAX_STEPS) {
    while (curr && steps.length < MAX_STEPS) {
      stack.push(curr);
      push({
        title: `压栈：节点 ${curr.val}`,
        description: `curr 指向 ${curr.val}，把它压入栈（栈大小 ${stack.length}），然后 curr 向左移动；左孩子是 ${curr.left ? curr.left.val : "null"}。`,
        codeLines: cl("stack.append", "stack.push"),
        variables: [
          { name: "压栈节点", value: String(curr.val), changed: true },
          { name: "栈大小", value: String(stack.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：栈内 ${stack.length} 个节点的左子树都还没处理完，栈顶最深。`
      });
      curr = curr.left;
    }
    if (stack.length === 0) break;
    const node = stack.pop();
    result.push(node.val);
    const frame = {
      title: `弹出并记录：${node.val}`,
      description: `curr 变成 null，说明左边走到头了；弹出栈顶 ${node.val}，追加到结果（共 ${result.length} 个），然后转向它的右孩子 ${node.right ? node.right.val : "null"}。`,
      codeLines: cl("curr = stack.pop", "curr = stack.pop"),
      variables: [
        { name: "弹出节点", value: String(node.val), changed: true },
        { name: "结果长度", value: String(result.length), changed: true },
        { name: "栈大小", value: String(stack.length), changed: true }
      ],
      visual: visual(),
      invariant: `不变量：弹出 ${node.val} 时，它的左子树一定已经全部进入结果，所以现在记录它是对的。`
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `为什么栈顶 ${node.val} 可以在此时记录？`,
        options: [
          "因为它的左子树已经全部访问完，按中序轮到它了",
          "因为它是根节点",
          "因为栈已经空了"
        ],
        answerIndex: 0,
        explanation: "一路向左压栈，弹出时该节点的左子树必然处理完毕，正好符合左-根-右。"
      };
    }
    push(frame);
    curr = node.right;
  }

  push({
    title: `结束：返回 [${result.join(", ")}]`,
    description: `curr 与栈同时为空，${result.length} 个节点全部按中序记录完毕，结果序列是 [${result.join(", ")}]。`,
    codeLines: cl("return result", "return result"),
    variables: [
      { name: "result", value: `[${result.join(", ")}]`, changed: false },
      { name: "栈大小", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "终止：栈空且 curr 为空，说明没有未访问的节点，结果就是完整中序。",
    annotation: "迭代中序完成"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0094",
  number: 94,
  order: 36,
  title: "二叉树的中序遍历",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["左根右", "递归遍历", "迭代栈", "经过时机"],
  tags: ["二叉树", "递归", "栈"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0094",
  hrefHot: "problem.html?id=lc0094",
  dataFile: "hot100/data/lc0094.js",
  oneLiner: "中序遍历就是左子树、根、右子树的顺序；递归栈与显式栈都在维护这条祖先路径。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，请按“中序遍历”的顺序返回所有节点的值。中序遍历的口诀是“左 → 根 → 右”：先完整访问左子树，再访问根节点，最后访问右子树；对每个子树都递归地遵守同一规则。</p><p>例如根是 3，左孩子 9，右孩子 20，20 又有孩子 15 和 7：先走左子树得到 9，再记录根 3，再走右子树，右子树里同样是先 15、再 20、再 7，最终结果是 [9,3,15,20,7]。</p><p>题目只要求返回序列，不要求修改树；递归和显式栈两种写法都要掌握，面试经常追问“不用递归怎么写”。</p>",
    examples: [
      {
        input: "root = [3,9,20,null,null,15,7]",
        output: "[9,3,15,20,7]",
        explanation:
          "先进入 3，再进入 9；9 没有孩子，记录 9 后返回 3，记录 3；然后进入 20，先进入 15 记录 15，再记录 20，最后进入 7 记录 7。"
      },
      {
        input: "root = [1,2,3,4,5]",
        output: "[4,2,5,1,3]",
        explanation:
          "1 的左子树是 2（孩子 4、5）：先记录 4，再 2，再 5；回到 1 记录 1；最后右子树 3 记录 3。"
      }
    ],
    constraints: [
      "节点数在 0 到 100 之间：规模不大，递归深度最多 100，但仍要说明栈空间的来源。",
      "节点值范围 -100 到 100：值可以重复、可以为负，因此不能用“值唯一”作为遍历依据。",
      "要求返回数组：必须把所有值收集起来，不能只打印，因此需要 result 容器。",
      "树是二叉树，每个节点最多两个孩子：访问顺序只取决于 left / right 两个指针。",
      "空树要返回空数组：递归的终止条件必须处理 root 为 null 的情况。"
    ],
    terms: [
      "中序遍历：左子树 → 根 → 右子树。",
      "第一次经过：刚进入节点、还没处理左子树。",
      "第二次经过：左子树返回、准备记录根。",
      "递归栈：保存尚未完成的祖先节点。",
      "显式栈：迭代写法中自己维护的祖先列表。"
    ]
  },

  hints: [
    "识别题型：题目要求“按固定顺序收集所有节点值”，顺序是左-根-右，没有查找目标，所以这是纯遍历题；看到“返回序列”就知道需要一个 result 数组。",
    "找不变量：无论递归还是迭代，栈里保存的都是“已进入但还没记录”的祖先路径；只要左子树没走完，当前节点就不能进入结果。",
    "选数据结构：递归写法直接用函数调用栈；迭代写法用一个显式栈 + curr 指针，curr 负责一路向左，栈负责回头记录并转向右。"
  ],

  analogyHtml:
    "<p>生活类比：把一棵家族树想成一座老宅，每个房间（节点）有两扇门：左门通向长辈的偏院，右门通向晚辈的偏院。管家按“先逛完左边、再在正厅登记、最后逛右边”的规矩登记，每进一个房间就在小本子上记一笔“我还在里面”。只有从左门回来时才能登记正厅，登记完再走右门。</p><p>小本子就是递归栈：它记录着哪些房间还没逛完。迭代写法只是把“小本子”换成真正的栈容器，手动完成“进门压栈、出门弹栈”的动作。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：反复扫描或排序</div><div class=\"compare-body\"><ul><li>把节点摊平后再按深度排序，需要额外记录每个节点的位置信息，逻辑复杂且容易错。</li><li>对每个节点重新找它的左子树所有节点，时间会退化到 O(n²)。</li></ul><div class=\"compare-highlight\">冗余来源：遍历顺序本来由树结构唯一决定，排序或重复搜索都是多余的。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一次递归 / 一次迭代</div><div class=\"compare-body\"><ul><li>递归：visit(left) → 记录 → visit(right)，每个节点恰好进入一次。</li><li>迭代：curr 一路向左压栈，弹栈即记录，再转向右，同样是每个节点一次。</li></ul><div class=\"compare-highlight\">优化依据：树有 n 个节点、n-1 条边，任何遍历都必须碰每个节点一次，O(n) 已是下界。</div></div></div>",

  insightHtml:
    "<p>状态定义：递归函数 visit(node) 表示“以 node 为根的子树还没遍历完”。栈里的每个元素都是一个 visit 调用现场，保存着“我走到哪一步了”。</p><p>转移：进入 node 后先调用 visit(node.left)；它返回后再把 node.val 追加到结果；最后调用 visit(node.right)。迭代写法把“先一路向左”展开成 while 循环，栈顶就是最近一个左子树已完成的节点。</p><p>为什么正确：对任意节点 x，它的左子树所有节点都在 x 之前入结果，右子树所有节点都在 x 之后入结果，这正好是中序的定义；对子树归纳即可。</p>",

  proofHtml:
    "<p>初始化：空树直接返回空数组；非空树时栈里只有根，根的左子树尚未处理，不变量成立。</p><p>保持：假设进入节点 x 时，栈中保存的是 x 的祖先路径。若 x 有左孩子，控制权交给左孩子，x 留在栈里等待；左子树返回后，x 的左子树已全部进入结果，此时记录 x 恰好符合“左-根”；然后处理右子树，x 仍在等待。</p><p>终止：右子树也返回后弹出 x，说明以 x 为根的整棵子树完成。所有节点弹出后栈空，结果长度等于节点数，顺序满足中序。</p>",

  walkthroughHtml:
    "<ol><li>输入层序 [3,9,20,null,null,15,7]，根 3，调用 visit(3)，栈：[3]。</li><li>3 有左孩子 9，转向 9；栈：[3,9]。</li><li>9 无孩子：记录 9，结果 [9]；visit(9) 返回，栈：[3]。</li><li>左子树返回，记录 3，结果 [9,3]；转向右孩子 20。</li><li>20 有左孩子 15：压栈 [3,20,15]；15 无孩子，记录 15，结果 [9,3,15]。</li><li>回到 20，记录 20，结果 [9,3,15,20]；转向 7。</li><li>记录 7，结果 [9,3,15,20,7]；全部返回，栈空。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)，h 为树高；最坏退化成链时 O(n)",
    best: "O(n)：每个节点都必须访问一次",
    worst: "O(n)：递归深度最大为 n（一条链）",
    amortized: "O(n)：每个节点入栈、出栈各一次",
    reason:
      "每个节点恰好被进入一次、记录一次、返回一次，常数次操作，所以时间是 O(n)。空间来自递归栈或显式栈：平衡树高度约 log n，最坏是一条链，深度 n，因此空间 O(h)。结果数组本身需要 O(n)，但那是输出，不计入额外空间。",
    prerequisites: ["二叉树的 left / right 指针", "递归或显式栈", "能收集结果数组"],
    signals: ["中序遍历", "左根右", "递归栈", "迭代栈"]
  },

  figures: [
    {
      id: "fig-inorder-timing",
      title: "经过时机：第一次与第二次经过",
      instruction:
        "点击根、左孩子、右孩子、顺序口诀与结果条热点；切换“树结构 / 调用栈”视角，拖动滑杆对比进入顺序与中序结果。",
      caption: "中序的关键：进入节点时先不记录，等左子树返回后才记录，然后才去右边。",
      svgModes: [
        {
          id: "mode-tree",
          label: "树结构：左 → 根 → 右",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序遍历的树结构示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="86" x2="250" y2="156" class="viz-edge"/>
  <line x1="380" y1="86" x2="510" y2="156" class="viz-edge"/>
  <line x1="510" y1="172" x2="440" y2="242" class="viz-edge"/>
  <line x1="510" y1="172" x2="580" y2="242" class="viz-edge"/>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="70" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="76" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="380" y="36" text-anchor="middle" font-size="12" fill="var(--algo-active-border)">② 第二次经过才记录</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="250" cy="172" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2.5"/>
    <text x="250" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">9</text>
    <text x="250" y="214" text-anchor="middle" font-size="12" fill="var(--algo-done-border)">① 叶子：直接记录</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="510" cy="172" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2.5"/>
    <text x="510" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">20</text>
    <text x="510" y="214" text-anchor="middle" font-size="12" fill="var(--algo-swap-border)">④ 左子树完成后记录</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="80" y="252" width="600" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="274" text-anchor="middle" font-size="13" fill="var(--text-primary)">顺序口诀：左子树 → 根 → 右子树（对每个子树都成立）</text>
  </g>
  <g data-hotspot="hs-result" tabindex="0">
    <rect x="180" y="300" width="400" height="32" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="321" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果：9 → 3 → 15 → 20 → 7</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根节点 3：第二次经过",
              detail:
                "进入根节点 3 时先不记录，因为左子树 9 还没有访问；等 9 返回后，3 的左子树才算完成，这时才把 3 加入结果，最后转向右子树 20，所以 3 排在 9 之后、20 之前。"
            },
            {
              id: "hs-left",
              title: "左孩子 9：叶子",
              detail:
                "9 没有左右孩子，进入后立刻记录，是结果里的第 1 个值；它的返回让根节点 3 的左子树完成，这正是“左根右”的“左”结束的信号。"
            },
            {
              id: "hs-right",
              title: "右孩子 20",
              detail:
                "20 的记录排在自己的左孩子 15 之后、右孩子 7 之前；整个右子树都排在根 3 的后面，这就是中序与先序的区别所在。"
            },
            {
              id: "hs-order",
              title: "口诀对每个子树都成立",
              detail:
                "“左-根-右”不是只对整棵树成立：对 20 这棵子树同样先 15、再 20、再 7，递归的定义保证每一层的顺序都一致，因此整棵树的结果自然满足中序。"
            },
            {
              id: "hs-result",
              title: "最终结果条",
              detail:
                "结果 9 → 3 → 15 → 20 → 7 共 5 个值，正好等于节点数；每个值都出现在它的左后代之后、右后代之前，可以直接拿这条性质检查答案对错。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "进入顺序（先序）",
              afterLabel: "中序结果",
              sliderLabel: "拖动滑杆对比先序访问顺序与中序结果",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"先序进入顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">进入顺序：3 → 9 → 20 → 15 → 7</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">先序是“根-左-右”，一到节点就记录</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"中序结果\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">中序结果：9 → 3 → 15 → 20 → 7</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">中序是“左-根-右”，左子树回来才记录</text></svg>"
            }
          ]
        },
        {
          id: "mode-stack",
          label: "调用栈：祖先路径",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序递归调用栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">处理到节点 20 的左孩子 15 时，调用栈的样子</text>
  <g data-hotspot="hs-frame20" tabindex="0">
    <rect x="120" y="238" width="300" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="270" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">visit(3)：等待右子树</text>
  </g>
  <g data-hotspot="hs-frame15" tabindex="0">
    <rect x="120" y="190" width="300" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="270" y="216" text-anchor="middle" font-size="13" fill="var(--text-primary)">visit(20)：等待左子树</text>
  </g>
  <g data-hotspot="hs-frame-top" tabindex="0">
    <rect x="120" y="142" width="300" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="270" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">visit(15)：栈顶，正在执行</text>
  </g>
  <g data-hotspot="hs-enter" tabindex="0">
    <path d="M 470 206 L 540 206" stroke="var(--algo-ptr-a)" stroke-width="2" fill="none"/>
    <polygon points="540,200 552,206 540,212" fill="var(--algo-ptr-a)"/>
    <text x="560" y="200" font-size="12" fill="var(--algo-ptr-a)">进入：压栈</text>
    <text x="560" y="220" font-size="11" fill="var(--text-secondary)">向左走一步就多一层</text>
  </g>
  <g data-hotspot="hs-return" tabindex="0">
    <path d="M 120 300 L 60 300" stroke="var(--algo-ptr-b)" stroke-width="2" fill="none"/>
    <polygon points="60,294 48,300 60,306" fill="var(--algo-ptr-b)"/>
    <text x="150" y="304" font-size="12" fill="var(--algo-ptr-b)">返回：弹栈</text>
    <text x="150" y="324" font-size="11" fill="var(--text-secondary)">左子树完成才弹，弹完即记录</text>
  </g>
  <g data-hotspot="hs-record" tabindex="0">
    <rect x="470" y="252" width="240" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="590" y="276" text-anchor="middle" font-size="12" fill="var(--text-primary)">结果已收集：9, 3</text>
    <text x="590" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">15 弹出后会成为第 3 个</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-frame20",
              title: "栈底：visit(3)",
              detail:
                "3 的左子树已经完成并记录了 9 和 3，现在它停在“等待右子树”的现场；只要右子树没回来，3 的调用就不会结束。"
            },
            {
              id: "hs-frame15",
              title: "中间层：visit(20)",
              detail:
                "20 已经进入但还没记录，因为它的左孩子 15 正在被处理；这一层现场保存了“左子树完成后要记录 20，再去右孩子 7”的信息。"
            },
            {
              id: "hs-frame-top",
              title: "栈顶：visit(15)",
              detail:
                "15 是最新进入的调用，处于栈顶；它没有左右孩子，所以下一步会立刻记录 15 并返回，把控制权交回 20，20 的左子树到此结束。"
            },
            {
              id: "hs-enter",
              title: "进入就是压栈",
              detail:
                "每递归一次左孩子就压入一层，栈深度等于当前路径长度；图中的深度是 3，说明有 3 个祖先还没完成。"
            },
            {
              id: "hs-return",
              title: "返回就是弹栈",
              detail:
                "子树遍历完才弹出，弹出时该节点的左子树必然已完成，所以紧接着就能记录它自己；这就是中序与栈天然匹配的原因。"
            },
            {
              id: "hs-record",
              title: "结果与栈的对应",
              detail:
                "结果里已有的 9、3 正好对应已经弹出的节点；栈中剩下的 20、15 会在后续帧依次弹出，弹出顺序与中序完全一致，不会乱。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "stack", label: "调用栈" },
        { name: "result", label: "结果序列" }
      ],
      frameLinks: {
        "hs-frame-top": { sceneId: "scene-trace-recursive", frame: 12 }
      }
    },
    {
      id: "fig-iterative-stack",
      title: "迭代写法：压栈向左，弹栈记录",
      instruction:
        "点击栈、curr 指针、右转与结果热点；切换“一路向左 / 弹出后向右”视角，观察栈如何代替递归。",
      caption: "迭代中序：把所有左祖先压栈，弹出即记录，再把 curr 指向右孩子。",
      svgModes: [
        {
          id: "mode-push",
          label: "压栈：一路向左",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="迭代中序压栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">curr 从根出发，遇到节点就压栈并向左</text>
  <g data-hotspot="hs-curr" tabindex="0">
    <circle cx="200" cy="130" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="200" y="136" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="200" y="170" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">curr = 3</text>
  </g>
  <g data-hotspot="hs-child" tabindex="0">
    <circle cx="340" cy="130" r="26" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="340" y="136" text-anchor="middle" font-size="15" fill="var(--text-primary)">9</text>
    <text x="340" y="170" text-anchor="middle" font-size="12" fill="var(--text-secondary)">左孩子</text>
  </g>
  <g data-hotspot="hs-stack" tabindex="0">
    <rect x="500" y="90" width="180" height="150" rx="10" fill="none" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <rect x="510" y="196" width="160" height="32" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="590" y="217" text-anchor="middle" font-size="13" fill="var(--text-primary)">3（栈底）</text>
    <rect x="510" y="160" width="160" height="32" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="590" y="181" text-anchor="middle" font-size="13" fill="var(--text-primary)">9（栈顶）</text>
    <text x="590" y="128" text-anchor="middle" font-size="12" fill="var(--text-secondary)">栈：暂存祖先</text>
  </g>
  <g data-hotspot="hs-left-null" tabindex="0">
    <rect x="80" y="250" width="560" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="360" y="275" text-anchor="middle" font-size="12" fill="var(--text-primary)">9 的左孩子是 null → 内层 while 结束，准备弹出栈顶</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-curr",
              title: "curr 指针",
              detail:
                "curr 是迭代写法的“当前位置”，初始指向根 3；内层循环每走一步，curr 就变成它的左孩子，直到 null 为止，此时才开始弹出栈顶。"
            },
            {
              id: "hs-child",
              title: "左孩子优先",
              detail:
                "只要 curr 非空就压栈并向左，绝不先记录；这保证了弹出时左子树一定已经处理完，和递归的进入顺序一致。"
            },
            {
              id: "hs-stack",
              title: "栈里存的是什么",
              detail:
                "栈底是 3、栈顶是 9，正好是从根到当前节点的祖先路径；栈顶是最深的节点，也是下一个最可能被记录的节点。"
            },
            {
              id: "hs-left-null",
              title: "左孩子为空",
              detail:
                "curr 变成 null 表示左边走到头；此时内层 while 停止，栈顶 9 的左子树视为完成，可以安全地弹出并记录 9，再去它的右孩子。"
            }
          ]
        },
        {
          id: "mode-pop",
          label: "弹出后向右转",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="迭代中序弹出与右转">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">弹出 9 → 记录 → curr 转向 9 的右孩子</text>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="70" y="92" width="200" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="170" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">pop() 得到 9</text>
  </g>
  <g data-hotspot="hs-result" tabindex="0">
    <rect x="310" y="92" width="220" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="420" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">result: [9]</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <rect x="570" y="92" width="130" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="635" y="121" text-anchor="middle" font-size="13" fill="var(--text-primary)">curr = right</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="70" y="190" width="630" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="385" y="219" text-anchor="middle" font-size="12" fill="var(--text-primary)">9 的右孩子为 null：curr 保持 null，下一轮直接弹栈（3 成为栈顶）</text>
  </g>
  <g data-hotspot="hs-loop" tabindex="0">
    <rect x="70" y="262" width="630" height="46" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="385" y="291" text-anchor="middle" font-size="12" fill="var(--text-primary)">循环条件：curr 非空 或 栈非空；两者都空才结束</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pop",
              title: "弹出栈顶",
              detail:
                "弹出栈顶得到节点 9，它是当前最深、并且左子树已经完成的节点；弹出的瞬间栈从 [3,9] 变成 [3]，栈深度减一，节点 3 成为新的栈顶。"
            },
            {
              id: "hs-result",
              title: "记录到结果",
              detail:
                "弹出后立即把 9 追加到结果，此时 result 是 [9]；它一定排在自己的左后代之后，因为左后代在更早的帧里就已经弹出并记录了。"
            },
            {
              id: "hs-right",
              title: "转向右孩子",
              detail:
                "curr 被赋成节点 9 的右孩子；如果右孩子非空，下一轮会继续对它一路向左压栈，把右子树的左链全部入栈，否则 curr 保持 null 并直接弹栈。"
            },
            {
              id: "hs-empty",
              title: "右孩子为空",
              detail:
                "节点 9 的右孩子是 null，说明以 9 为根的子树已经全部处理完，所以 curr 保持 null；下一轮外层循环检查到栈非空，于是弹出 3 并记录。"
            },
            {
              id: "hs-loop",
              title: "循环条件",
              detail:
                "curr 非空代表还有没走完的左路径，栈非空代表还有祖先没记录；两者都为假时，所有节点都已完成，循环结束。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "stack", label: "栈" },
        { name: "result", label: "结果" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-recursive",
      title: "递归中序：进入、记录、返回",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示主解法递归中序遍历：进入节点时只压栈不记录，等左子树返回后才把节点值加入结果，最后递归右子树。每一帧同时高亮当前节点、递归栈与结果序列，并同步 Python / JS 代码，帮助看清“第一次经过”和“第二次经过”的区别。",
      presets: [
        {
          label: "常规：3,9,20,null,null,15,7",
          value: "3,9,20,null,null,15,7",
          explanation: "7 个节点的典型树，中序结果是 9,3,15,20,7。"
        },
        {
          label: "边界：1,2,3,4",
          value: "1,2,3,4",
          explanation: "4 个节点的满层小树，用来检查只有左链时记录顺序。"
        },
        {
          label: "反直觉：4,3,null,2,null,null,null,1",
          value: "4,3,null,2,null,null,null,1",
          explanation: "退化成左斜链的树，递归深度等于节点数，中序结果是 1,2,3,4。"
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
          ["def inorder", "入口：调用 visit(root)。"],
          ["result = []", "结果容器，按中序收集节点值。"],
          ["def visit", "递归函数：处理以 node 为根的子树。"],
          ["if not node", "空节点是终止条件。"],
          ["visit(node.left)", "先完整访问左子树。"],
          ["result.append", "左子树返回后记录根节点。"],
          ["visit(node.right)", "最后访问右子树。"],
          ["return result", "返回中序序列。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function inorderTraversal", "入口函数。"],
          ["const result", "结果数组。"],
          ["function visit", "递归辅助函数。"],
          ["if (!node) return", "空节点直接返回。"],
          ["visit(node.left)", "先左子树。"],
          ["result.push", "再记录根。"],
          ["visit(node.right)", "后右子树。"],
          ["return result", "返回结果。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：递归栈从底到顶是一条祖先路径，栈中节点都还没完成“左-根-右”；结果序列是已完整访问节点的中序排列。",
      quizPromptCount: 1,
      ariaLabel: "二叉树递归中序遍历动画舞台：节点按左根右顺序变色，右侧显示递归栈与结果序列。"
    },
    {
      id: "scene-contrast-iterative",
      title: "对照：显式栈迭代中序",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景演示迭代写法：curr 一路向左并把节点压栈，走到 null 后弹出栈顶、记录，再转向右孩子。与递归场景相比，它把函数调用栈换成了真正的栈容器，逻辑完全等价，但不需要递归深度，也能清楚看到栈顶与结果序列如何同步变化。",
      presets: [
        {
          label: "常规：3,9,20,null,null,15,7",
          value: "3,9,20,null,null,15,7",
          explanation: "与主场景同一棵树，结果同样是 9,3,15,20,7。"
        },
        {
          label: "边界：1,2,3",
          value: "1,2,3",
          explanation: "三个节点的满二叉树，栈最多同时存 2 个祖先。"
        },
        {
          label: "反直觉：4,2,6,1,3,5,7",
          value: "4,2,6,1,3,5,7",
          explanation: "7 个节点的满二叉搜索树，中序恰好是 1,2,3,4,5,6,7。"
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
          ["def inorder_iterative", "迭代入口。"],
          ["stack = []", "显式栈，保存祖先。"],
          ["curr = root", "当前位置指针。"],
          ["while curr or stack", "两者都空才结束。"],
          ["stack.append", "遇到节点先压栈。"],
          ["curr = curr.left", "然后一路向左。"],
          ["curr = stack.pop", "左边到底，弹出栈顶。"],
          ["result.append", "弹出即记录。"],
          ["curr = curr.right", "再转向右子树。"],
          ["return result", "返回中序序列。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function inorderIterative", "迭代入口。"],
          ["const stack", "显式栈。"],
          ["let curr = root", "当前指针。"],
          ["while (curr", "循环条件。"],
          ["stack.push", "压栈。"],
          ["curr = curr.left", "向左。"],
          ["curr = stack.pop", "弹出。"],
          ["result.push", "记录。"],
          ["curr = curr.right", "向右。"],
          ["return result", "返回结果。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：栈中保存的是“左子树未完成”的祖先，栈顶最深；结果序列是已弹出节点的中序排列。",
      quizPromptCount: 1,
      ariaLabel: "迭代中序遍历动画舞台：栈容器与结果序列联动，curr 指针一路向左后弹出记录。"
    }
  ],

  pitfalls: [
    {
      title: "把记录时机放在进入节点时",
      badHtml: "<p>错误做法：一进入节点就 <code>result.append(node.val)</code>，这其实是先序遍历。</p>",
      goodHtml: "<p>正确做法：先递归左子树，返回后再记录节点，最后递归右子树。</p>",
      badCode: "def visit(node):\n    if not node:\n        return\n    result.append(node.val)\n    visit(node.left)\n    visit(node.right)",
      goodCode: "def visit(node):\n    if not node:\n        return\n    visit(node.left)\n    result.append(node.val)\n    visit(node.right)",
      why: "中序要求根排在左子树之后；进入就记录会让根跑到所有左后代前面，结果变成“根-左-右”。"
    },
    {
      title: "迭代写法忘记外层循环条件",
      badHtml: "<p>错误做法：<code>while curr:</code> 或 <code>while stack:</code>，会在右子树为空时提前结束。</p>",
      goodHtml: "<p>正确做法：<code>while curr or stack:</code>，两者都空才结束。</p>",
      badCode: "while curr:\n    while curr:\n        stack.append(curr)\n        curr = curr.left\n    curr = stack.pop()\n    result.append(curr.val)\n    curr = curr.right",
      goodCode: "while curr or stack:\n    while curr:\n        stack.append(curr)\n        curr = curr.left\n    curr = stack.pop()\n    result.append(curr.val)\n    curr = curr.right",
      why: "弹出后 curr 可能变成 null，但栈里还有祖先没记录；只看 curr 会漏掉这些祖先。"
    },
    {
      title: "栈里存值而不是节点",
      badHtml: "<p>错误做法：栈里只存节点值，弹出后无法知道它的右孩子是谁。</p>",
      goodHtml: "<p>正确做法：栈里存节点引用，弹出后用 <code>node.right</code> 继续。</p>",
      badCode: "stack.append(curr.val)\nvalue = stack.pop()\ncurr = value.right  # 整数没有 right",
      goodCode: "stack.append(curr)\nnode = stack.pop()\ncurr = node.right",
      why: "迭代过程中需要回到右子树，只有保存节点引用才能找回它的孩子。"
    }
  ],

  interview: [
    {
      question: "不用递归、也不用栈，能在 O(1) 额外空间完成中序遍历吗？",
      answer:
        "可以，用 Morris 遍历：利用叶子节点的空右指针临时指回祖先，形成线索。当前节点有左子树时，找左子树的最右节点，把它的 right 指向当前节点，然后向左；否则记录当前节点并向右。时间 O(n)，额外空间 O(1)，但会临时修改树结构，结束后必须恢复。",
      followUp: "Morris 遍历为什么能把空间降到 O(1)？"
    },
    {
      question: "前序、中序、后序的代码只差哪几行？",
      answer:
        "递归框架完全相同，只差记录语句的位置：进入节点就记录是先序；左子树返回后记录是中序；左右子树都返回后记录是后序。迭代写法则各有一套模板，中序依赖“一路向左压栈”的顺序。",
      followUp: "后序迭代为什么要额外记录上一个访问节点？"
    },
    {
      question: "如果要求返回迭代器，每次 next() 取一个值，怎么写？",
      answer:
        "把迭代中序拆成状态机：维护 stack 与 curr，next() 里先 while curr 压栈向左，然后弹出并记录，curr 指向右孩子，返回该值；hasNext() 判断 curr 或栈是否非空。每次 next 均摊 O(1)，总时间 O(n)。",
      followUp: "迭代器与一次性返回数组相比，优势在哪里？"
    }
  ],

  quiz: [
    {
      question: "中序遍历的访问顺序是？",
      options: ["左子树 → 根 → 右子树", "根 → 左子树 → 右子树", "左子树 → 右子树 → 根"],
      answerIndex: 0,
      explanation: "中序的“中”指根在中间：左完成后记录根，最后右。"
    },
    {
      question: "递归写法中，节点值应该在什么时候加入结果？",
      options: ["左子树返回之后、右子树之前", "刚进入节点时", "右子树返回之后"],
      answerIndex: 0,
      explanation: "左子树返回说明“左”完成，此时记录根，再去右子树。"
    },
    {
      question: "迭代写法的循环条件应该是什么？",
      options: ["curr 非空 或 栈非空", "只有 curr 非空", "只有栈非空"],
      answerIndex: 0,
      explanation: "右子树为空时 curr 会变 null，但栈里还有祖先要记录，必须用“或”。"
    },
    {
      question: "迭代写法中，弹出的节点为什么可以立即记录？",
      options: ["它的左子树一定已经全部访问完", "它一定是叶子", "它一定是根"],
      answerIndex: 0,
      explanation: "一路向左压栈，弹出时该节点的左子树必然处理完毕，符合左-根-右。"
    }
  ],

  relatedProblems: [
    { id: "lc0104", reason: "最大深度同样是树的递归遍历，只是返回高度而不是收集序列，可对比返回值设计。" },
    { id: "lc0101", reason: "对称二叉树也依赖左右子树的处理顺序，可对照“先左后右”的递归框架。" },
    { id: "lc0543", reason: "直径需要后序返回高度并在途中更新全局值，与中序的“经过时机”互相补充。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
