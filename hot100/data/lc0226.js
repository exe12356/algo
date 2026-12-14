/* ==========================================================================
   hot100/data/lc0226.js — LeetCode 226：翻转二叉树（简单，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 树输入统一使用层序数组，例如：4,2,7,1,3,6,9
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
      return { ok: false, error: "请输入层序数组，例如：4,2,7,1,3,6,9" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请按层序写节点，例如：4,2,7,1,3,6,9" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，最多 ${MAX_NODES} 个有效节点与 ${MAX_LEVELS} 层。` };
    }
    let body = text;
    if (body.startsWith("[")) {
      if (!body.endsWith("]")) return { ok: false, error: "方括号没有配对，请写成 [4,2,7,1,3,6,9] 这样的完整数组。" };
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
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：4,2,7,1,3,6,9" };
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

/** 交换 node 的左右孩子，并同步 side 标记，保证布局方向正确。 */
function swapChildren(node) {
  const tmp = node.left;
  node.left = node.right;
  node.right = tmp;
  if (node.left) node.left.side = "left";
  if (node.right) node.right.side = "right";
}

/** 用带 null 占位的层序数组表示当前树形。 */
function levelArray(root) {
  const out = [];
  let level = root ? [root] : [];
  while (level.some((n) => n)) {
    for (const n of level) out.push(n ? n.val : null);
    const next = [];
    for (const n of level) {
      if (n) {
        next.push(n.left);
        next.push(n.right);
      } else {
        next.push(null);
        next.push(null);
      }
    }
    level = next;
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

function levelNodes(root) {
  const out = [];
  let level = root ? [root] : [];
  while (level.some((n) => n)) {
    for (const n of level) out.push(n);
    const next = [];
    for (const n of level) {
      if (n) {
        next.push(n.left);
        next.push(n.right);
      } else {
        next.push(null);
        next.push(null);
      }
    }
    level = next;
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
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

const TRACE_CODE_PY = `def invert_tree(root):
    if not root:
        return None
    root.left, root.right = root.right, root.left
    invert_tree(root.left)
    invert_tree(root.right)
    return root`;

const TRACE_CODE_JS = `function invertTree(root) {
  if (!root) return null;
  const tmp = root.left;
  root.left = root.right;
  root.right = tmp;
  invertTree(root.left);
  invertTree(root.right);
  return root;
}`;

const CONTRAST_CODE_PY = `def invert_tree_bfs(root):
    if not root:
        return None
    queue = [root]
    while queue:
        node = queue.pop(0)
        node.left, node.right = node.right, node.left
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    return root`;

const CONTRAST_CODE_JS = `function invertTreeBfs(root) {
  if (!root) return null;
  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    const tmp = node.left;
    node.left = node.right;
    node.right = tmp;
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return root;
}`;

/** 主场景：递归翻转，进入节点就交换孩子，再分别递归两棵子树。 */
function traceGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const states = new Map();
  const path = [];
  let swapCount = 0;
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
    { title: "递归栈", items: path.map((n, i) => `${i + 1}. invert(${n.val})`) },
    { title: "已交换节点数", items: [`${swapCount} 个`] }
  ];
  const visual = () => treeVisual(root, states, null, panel());

  push({
    title: `初始化：调用 invert_tree(${root.val})`,
    description: `层序数组是 [${data.values.map((v) => (v === null ? "null" : v)).join(", ")}]。翻转的规则：每个节点的左右孩子互换；交换根之后，原来的左右子树会整体镜像。`,
    codeLines: cl("def invert_tree", "function invertTree"),
    variables: [
      { name: "root", value: String(root.val), changed: true },
      { name: "已交换节点数", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：递归栈中的祖先节点都已经完成交换，只等子树翻转完返回。",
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
        description: `invert(${node.val}) 开始，递归深度 ${path.length}；交换前左孩子是 ${node.left ? node.left.val : "null"}，右孩子是 ${node.right ? node.right.val : "null"}。`,
        codeLines: cl("if not root", "if (!root)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 的孩子还没交换，子树内部也保持原样。`
      });
      const oldLeft = node.left ? node.left.val : null;
      const oldRight = node.right ? node.right.val : null;
      swapChildren(node);
      swapCount += 1;
      const frame = {
        title: `交换 ${node.val} 的左右孩子：${oldLeft === null ? "null" : oldLeft} ↔ ${oldRight === null ? "null" : oldRight}`,
        description: `交换后 ${node.val} 的左孩子变成 ${node.left ? node.left.val : "null"}，右孩子变成 ${node.right ? node.right.val : "null"}；第 ${swapCount} 次交换完成，整棵子树的方向镜像了一次。`,
        codeLines: cl("root.left, root.right", "root.left = root.right"),
        variables: [
          { name: "左孩子", value: node.left ? String(node.left.val) : "null", changed: true },
          { name: "右孩子", value: node.right ? String(node.right.val) : "null", changed: true },
          { name: "已交换节点数", value: String(swapCount), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：节点 ${node.val} 的直接孩子已经互换，但两棵子树内部还没处理。`
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt = {
          question: `交换完 ${node.val} 的孩子后，为什么还要递归两棵子树？`,
          options: [
            "因为子树内部也需要整体镜像，只换根的孩子不够",
            "因为要排序节点值",
            "因为交换可能失败"
          ],
          answerIndex: 0,
          explanation: "翻转是对每个节点都交换左右孩子，只处理根会让深层结构保持原样。"
        };
      }
      push(frame);
      tasks.push({ node, phase: 1 });
      tasks.push({ node, phase: 3 });
      if (node.right) tasks.push({ node: node.right, phase: 0 });
      tasks.push({ node, phase: 2 });
      if (node.left) tasks.push({ node: node.left, phase: 0 });
    } else if (task.phase === 2) {
      push({
        title: `左子树翻转完成：回到 ${node.val}`,
        description: `当前已交换 ${swapCount} 个节点；以 ${node.left ? node.left.val : "null"} 为根的左子树已经整体镜像完毕，现在转到右子树 ${node.right ? node.right.val : "null"}，递归深度仍是 ${path.length}。`,
        codeLines: cl("invert_tree(root.left)", "invertTree(root.left)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: false },
          { name: "已完成子树数", value: String(swapCount - path.length + 1), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：左子树已经翻转，右子树仍是原样。"
      });
    } else if (task.phase === 3) {
      push({
        title: `右子树也完成：${node.val} 准备返回`,
        description: `已交换 ${swapCount} 个节点，递归深度 ${path.length}；以 ${node.right ? node.right.val : "null"} 为根的右子树翻转完毕，节点 ${node.val} 的两棵子树都镜像好了。`,
        codeLines: cl("invert_tree(root.right)", "invertTree(root.right)"),
        variables: [
          { name: "当前节点", value: String(node.val), changed: false },
          { name: "已交换节点数", value: String(swapCount), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：以当前节点为根的子树已经整体完成镜像。"
      });
    } else {
      path.pop();
      states.set(node.index, "done");
      push({
        title: `invert(${node.val}) 返回`,
        description: `节点 ${node.val} 返回它的根；调用栈深度回到 ${path.length}，目前共交换 ${swapCount} 个节点。`,
        codeLines: cl("return root", "return root"),
        variables: [
          { name: "返回节点", value: String(node.val), changed: true },
          { name: "递归深度", value: String(path.length), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：已返回的子树都是完全镜像的，父节点可以直接使用。"
      });
    }
  }

  push({
    title: `结束：返回根 ${root.val}`,
    description: `全部 ${swapCount} 个节点都交换过一次，树整体镜像完成；根仍是 ${root.val}，但左右两棵子树的位置已经互换。`,
    codeLines: cl("return root", "return root"),
    variables: [
      { name: "根", value: String(root.val), changed: false },
      { name: "总交换次数", value: String(swapCount), changed: true }
    ],
    visual: visual(),
    invariant: "终止：每个节点的左右孩子恰好互换一次，整棵树镜像完成。",
    annotation: "翻转完成"
  });

  return steps;
}

/** 对照场景：BFS 队列逐层翻转，用层序数组视角展示结构变化。 */
function contrastGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const queue = [root];
  const order = [];
  let current = null;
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
  const arr = () => levelArray(root);
  const refs = () => levelNodes(root);
  const posOf = (node) => refs().indexOf(node);
  const visual = (activePos, childPos) => {
    const values = arr();
    const items = values.map((v, i) => ({
      value: v === null ? "null" : String(v),
      state: i === activePos ? "active" : childPos && childPos.includes(i) ? "swap" : "idle",
      label: String(i)
    }));
    const pointers = [];
    if (activePos !== null && activePos >= 0) {
      pointers.push({ name: "node", index: activePos, color: "a" });
      if (activePos * 2 + 1 < values.length) pointers.push({ name: "L", index: activePos * 2 + 1, color: "b" });
      if (activePos * 2 + 2 < values.length) pointers.push({ name: "R", index: activePos * 2 + 2, color: "c" });
    }
    return {
      type: "array",
      items,
      pointers,
      auxRows: [
        { title: "BFS 队列", items: queue.map((n) => (n ? String(n.val) : "null")).slice(0, 8) },
        { title: "已交换", items: order.slice(-6) }
      ]
    };
  };

  push({
    title: `初始化：queue = [${root.val}]`,
    description: `层序数组是 [${arr().join(", ")}]。BFS 写法把根放进队列，每次取出一个节点就交换它的左右孩子，再把非空孩子继续入队，直到队列为空。`,
    codeLines: cl("queue = [root]", "const queue = [root]"),
    variables: [
      { name: "队列大小", value: "1", changed: true },
      { name: "已交换", value: "0", changed: true }
    ],
    visual: visual(null, null),
    invariant: "不变量：队列里是“孩子还没交换”的节点，已交换节点不会再入队。",
    annotation: "根节点入队"
  });

  while (queue.length > 0 && steps.length < MAX_STEPS) {
    const node = queue.shift();
    current = node;
    const indexBefore = posOf(node);
    push({
      title: `出队 ${node.val}（当前数组下标 ${indexBefore}）`,
      description: `从队列取出 ${node.val}，它在层序数组中的下标是 ${indexBefore}；接下来交换它的左右孩子，再把孩子入队。`,
      codeLines: cl("node = queue.pop(0)", "const node = queue.shift"),
      variables: [
        { name: "当前节点", value: String(node.val), changed: true },
        { name: "当前下标", value: String(indexBefore), changed: true }
      ],
      visual: visual(indexBefore, [indexBefore * 2 + 1, indexBefore * 2 + 2]),
      invariant: "不变量：出队节点的左右孩子都还在原位，等待交换。"
    });
    const oldLeft = node.left ? node.left.val : null;
    const oldRight = node.right ? node.right.val : null;
    swapChildren(node);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
    order.push(node.val);
    const indexAfter = posOf(node);
    const frame = {
      title: `交换 ${node.val} 的孩子并更新数组`,
      description: `交换前左 ${oldLeft === null ? "null" : oldLeft}、右 ${oldRight === null ? "null" : oldRight}；交换后数组变成 [${arr().join(", ")}]，队列新增 ${queue.length} 个待处理节点。`,
      codeLines: cl("node.left, node.right", "node.left = node.right"),
      variables: [
        { name: "当前节点", value: String(node.val), changed: false },
        { name: "数组长度", value: String(arr().length), changed: true },
        { name: "队列大小", value: String(queue.length), changed: true }
      ],
      visual: visual(indexAfter, null),
      invariant: "不变量：已出队节点的左右孩子都已互换，层序数组同步反映最新结构。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: "为什么交换后要重新读取层序数组？",
        options: [
          "因为交换孩子会改变后代在数组中的位置",
          "因为数组会自动排序",
          "因为队列需要排序"
        ],
        answerIndex: 0,
        explanation: "左右子树整体调换后，后代节点在层序中的下标也会变化，必须重建才能显示正确。"
      };
    }
    push(frame);
  }

  push({
    title: `结束：队列为空，翻转完成`,
    description: `所有节点都出队并交换过一次，最终层序数组是 [${arr().join(", ")}]；共处理 ${order.length} 个节点，队列清空。`,
    codeLines: cl("return root", "return root"),
    variables: [
      { name: "已交换节点数", value: String(order.length), changed: true },
      { name: "队列大小", value: "0", changed: true }
    ],
    visual: visual(null, null),
    invariant: "终止：队列为空意味着没有遗漏的节点，整棵树完成镜像。",
    annotation: "BFS 翻转完成"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0226",
  number: 226,
  order: 38,
  title: "翻转二叉树",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["左右子树交换", "递归翻转", "前后对比", "自底向上"],
  tags: ["二叉树", "递归", "树翻转"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0226",
  hrefHot: "problem.html?id=lc0226",
  dataFile: "hot100/data/lc0226.js",
  oneLiner: "翻转就是每个节点都把左右孩子互换；交换根之后还要递归两棵子树。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，把它左右翻转（镜像），并返回根节点。翻转的规则是：对树中的每个节点，交换它的左孩子和右孩子；两棵子树内部也要各自完成同样的镜像。</p><p>例如 [4,2,7,1,3,6,9] 翻转后层序是 [4,7,2,9,6,3,1]：根 4 的两个孩子 2、7 互换，2 的孩子 1、3 互换，7 的孩子 6、9 互换。</p><p>注意只交换根的孩子是不够的，必须让每个节点都交换一次；递归或队列都可以做到。</p>",
    examples: [
      {
        input: "root = [4,2,7,1,3,6,9]",
        output: "[4,7,2,9,6,3,1]",
        explanation:
          "交换根 4 的孩子得到 7、2；再交换 7 的孩子 6、9 得到 9、6；交换 2 的孩子 1、3 得到 3、1，层序合并即 [4,7,2,9,6,3,1]。"
      },
      {
        input: "root = [2,1,3]",
        output: "[2,3,1]",
        explanation: "根 2 的孩子 1、3 互换；两个孩子都是叶子，内部无需再交换。"
      },
      {
        input: "root = []",
        output: "[]",
        explanation: "空树没有节点，直接返回 null。"
      }
    ],
    constraints: [
      "节点数 0~100：规模小，递归和 BFS 都能通过；本题演示上限 31 个节点。",
      "节点值 -100~100：值不影响翻转，只影响显示，重复值也无需特殊处理。",
      "必须原地翻转：返回的应是同一批节点，不能新建节点复制值，否则原树引用者看不到变化。",
      "返回根节点：根自身位置不变，变的是它的孩子指针。"
    ],
    terms: [
      "镜像：左右方向整体对调，形状与值都对称。",
      "原地操作：只改指针，不新建节点。",
      "前序交换：进入节点先交换，再递归。",
      "后序交换：先递归，再交换。",
      "层序数组：按层从左到右排列节点值，空位用 null 占位。"
    ]
  },

  hints: [
    "识别题型：题目要求“整棵树镜像”，操作单位是每个节点的左右指针，属于树的结构变换；看到“左右互换”就应该想到递归遍历整棵树。",
    "找不变量：对任意节点 x，翻转后的 x 仍是根，但它的左子树是原右子树翻转的结果，右子树是原左子树翻转的结果；这就是递归定义。",
    "选数据结构：递归最简洁（交换 + 两次递归）；若担心深度用队列做 BFS，每个节点出队时交换并放入孩子，顺序任意但必须处理所有节点。"
  ],

  analogyHtml:
    "<p>生活类比：一面镜子把房间里的摆设左右对调：左手边的沙发出现在右手边，但沙发本身也要镜像，扶手的朝向同样反过来。只把沙发和茶几整体互换是不够的，每件家具内部也要照一次镜子。</p><p>BFS 写法像逐层检查房间：把待检查的房间排成一队，每进一间就把两件家具对调，再把它们的两个小隔间排到队尾，直到没有房间可查。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：重建一棵新树</div><div class=\"compare-body\"><ul><li>新建节点、按镜像顺序复制值：时间 O(n) 但额外空间 O(n)，原树没有被修改。</li><li>如果只交换根的孩子而不递归，深层结构完全没变，结果错误。</li></ul><div class=\"compare-highlight\">冗余来源：复制一份而不复用原节点，既浪费空间又破坏引用关系。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：原地逐节点交换</div><div class=\"compare-body\"><ul><li>每个节点访问一次，交换两个指针，再递归或入队处理孩子。</li><li>时间 O(n)，额外空间 O(h)（递归栈）或 O(最宽层)（队列）。</li></ul><div class=\"compare-highlight\">优化依据：翻转只需要改指针，节点对象完全复用。</div></div></div>",

  insightHtml:
    "<p>状态定义：invert(x) 表示把以 x 为根的子树镜像，并返回 x。若 x 为空返回空。</p><p>转移：先交换 x.left 与 x.right，再分别 invert 新的左子树和右子树。交换后，新左子树正是原右子树，所以对两边的递归顺序不影响结果，但必须两边都做。</p><p>为什么正确：对树高归纳。叶子交换两个孩子（都是空）后成立；若左右子树都已正确镜像，x 交换孩子后再镜像两边，整棵子树就是原树的镜像。</p>",

  proofHtml:
    "<p>初始化：空节点直接返回，镜像仍然为空，成立。</p><p>保持：假设 invert 对更小的子树成立。对 x 执行交换后，x 的左孩子变成原右子树根 r，右孩子变成原左子树根 l；再递归 invert(l)、invert(r)，于是 x 的两侧都成为对应子树的镜像，整体恰好是原 x 子树的镜像。</p><p>终止：所有节点都出栈/出队一次，队列为空或递归返回根，整棵树每个节点都恰好交换过一次，翻转完成。</p>",

  walkthroughHtml:
    "<ol><li>[4,2,7,1,3,6,9]：进入 4，交换 → 左 7、右 2。</li><li>递归左子树 7：交换 6、9 → 左 9、右 6。</li><li>7 的子树完成；递归右子树 2：交换 1、3 → 左 3、右 1。</li><li>回到 4，两棵子树都完成，返回根。</li><li>最终层序：[4,7,2,9,6,3,1]，与逐层反转的结果一致。</li><li>BFS 对照：队列 4 → 交换并入队 7、2 → 交换 7 并入队 9、6 → 交换 2 并入队 3、1 → 队列空。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h) 递归栈；BFS 为 O(最宽层)",
    best: "O(n)：最坏情况下每个节点都必须交换",
    worst: "O(n)：链状树递归深度 n",
    amortized: "O(1) 均摊到每个节点",
    reason:
      "每个节点恰好被处理一次：交换两个指针、两次递归或两次入队，都是常数操作。额外空间来自递归栈或队列：平衡树 O(log n)，链 O(n)，队列最大为最宽层节点数。翻转是原地修改，不分配新节点。",
    prerequisites: ["二叉树的 left / right 指针", "递归或队列", "理解镜像的定义"],
    signals: ["翻转二叉树", "镜像", "左右互换", "递归或 BFS"]
  },

  figures: [
    {
      id: "fig-swap-pointer",
      title: "三步交换：tmp 暂存再互换",
      instruction:
        "点击根、左孩子、右孩子、tmp 与顺序热点；切换“交换动作 / 后序返回”视角，拖动滑杆对比翻转前后的树形。",
      caption: "交换两个指针必须借助临时变量，顺序写错会丢子树。",
      svgModes: [
        {
          id: "mode-swap",
          label: "交换动作：tmp = left; left = right; right = tmp",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="交换左右孩子示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="100" x2="220" y2="180" class="viz-edge"/>
  <line x1="380" y1="100" x2="540" y2="180" class="viz-edge"/>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="86" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="92" text-anchor="middle" font-size="16" fill="var(--text-primary)">4</text>
    <text x="380" y="52" text-anchor="middle" font-size="12" fill="var(--algo-active-border)">当前节点</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="220" cy="196" r="24" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="220" y="202" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <text x="220" y="236" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">left（原）</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="540" cy="196" r="24" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="540" y="202" text-anchor="middle" font-size="15" fill="var(--text-primary)">7</text>
    <text x="540" y="236" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">right（原）</text>
  </g>
  <g data-hotspot="hs-tmp" tabindex="0">
    <rect x="70" y="270" width="620" height="36" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="293" text-anchor="middle" font-size="13" fill="var(--text-primary)">tmp = left(2) → left = right(7) → right = tmp(2)</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="70" y="316" width="620" height="26" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="334" text-anchor="middle" font-size="12" fill="var(--text-primary)">若先 left = right 再 right = left，两边都会变成 7，2 丢失</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "当前节点 4",
              detail:
                "递归到 4 时先交换它的两个孩子：交换前左是 2、右是 7；交换后左是 7、右是 2，节点 4 本身的位置不变，只是两个指针的内容互换了。"
            },
            {
              id: "hs-left",
              title: "原左孩子 2",
              detail:
                "节点 2 在交换后变成右孩子，它自己的两个孩子 1、3 稍后也会被递归交换；注意 side 标记要同步改成 right，否则布局会把 2 画在左边。"
            },
            {
              id: "hs-right",
              title: "原右孩子 7",
              detail:
                "节点 7 在交换后变成左孩子；它内部的 6、9 也要继续镜像，所以交换只完成了“根这一层”，深层的翻转靠后续递归完成。"
            },
            {
              id: "hs-tmp",
              title: "tmp 暂存",
              detail:
                "交换两个指针必须用临时变量：先把 left 存进 tmp，再让 left 指向 right，最后 right 指向 tmp；三步顺序固定，少一步就会覆盖，这是所有指针互换的通用写法。"
            },
            {
              id: "hs-order",
              title: "顺序错误的后果",
              detail:
                "如果直接 left = right，再执行 right = left，此时 left 已经是 7，于是两边都变成 7，原来的 2 及其整棵子树永远丢失，树就断了，后续递归也无法恢复。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "翻转前",
              afterLabel: "翻转后",
              sliderLabel: "拖动滑杆对比翻转前后的层序结构",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"翻转前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">4 / \\ 2 7 / \\ / \\ 1 3 6 9</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">层序：[4,2,7,1,3,6,9]</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"翻转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">4 / \\ 7 2 / \\ / \\ 9 6 3 1</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">层序：[4,7,2,9,6,3,1]</text></svg>"
            }
          ]
        },
        {
          id: "mode-postorder",
          label: "后序返回：孩子先完成",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后序返回顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">返回顺序：叶子 → 内部 → 根</text>
  <g data-hotspot="hs-leaf" tabindex="0">
    <rect x="80" y="76" width="600" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">叶子先返回：1、3、6、9（各自交换空孩子）</text>
  </g>
  <g data-hotspot="hs-inner" tabindex="0">
    <rect x="80" y="132" width="600" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="157" text-anchor="middle" font-size="13" fill="var(--text-primary)">内部节点：2 返回、7 返回</text>
  </g>
  <g data-hotspot="hs-root" tabindex="0">
    <rect x="80" y="188" width="600" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="213" text-anchor="middle" font-size="13" fill="var(--text-primary)">根 4 最后返回，整棵树完成镜像</text>
  </g>
  <g data-hotspot="hs-count" tabindex="0">
    <rect x="80" y="256" width="600" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="280" text-anchor="middle" font-size="12" fill="var(--text-primary)">7 个节点恰好返回 7 次</text>
    <text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先序交换同样 7 次，只是交换时机不同</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-leaf",
              title: "叶子先返回",
              detail:
                "叶子节点 1、3、6、9 没有孩子，交换两个空指针后立即返回；它们是递归最先完成的一层，也是镜像的最小单元。"
            },
            {
              id: "hs-inner",
              title: "内部节点返回",
              detail:
                "2 和 7 在各自的两个叶子都返回后才返回；此时它们的左右子树都已镜像，返回给根 4 的已经是完整翻转的子树。"
            },
            {
              id: "hs-root",
              title: "根最后返回",
              detail:
                "根 4 是最后一个返回的节点，它拿到两棵已镜像的子树并完成自己的交换；返回时整棵树就是原树的镜像。"
            },
            {
              id: "hs-count",
              title: "每个节点恰好一次",
              detail:
                "7 个节点对应 7 次返回，说明没有节点被漏掉或重复处理；无论前序还是后序交换，交换次数都等于节点数。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "swapped", label: "已交换" },
        { name: "waiting", label: "等待中" }
      ]
    },
    {
      id: "fig-level-array",
      title: "层序数组视角：每层镜像",
      instruction:
        "点击根层、第二层、第三层与镜像规律热点；切换“数组分层 / BFS 队列”视角，观察翻转如何改变层序数组。",
      caption: "对满二叉树，翻转等价于把每一层的节点顺序整体反转。",
      svgModes: [
        {
          id: "mode-levels",
          label: "数组分层：逐层反转",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="层序数组分层">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">原数组 [4,2,7,1,3,6,9] → 翻转 [4,7,2,9,6,3,1]</text>
  <g data-hotspot="hs-level0" tabindex="0">
    <rect x="90" y="66" width="580" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="89" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 0 层：[4] → [4]（只有一个，反转不变）</text>
  </g>
  <g data-hotspot="hs-level1" tabindex="0">
    <rect x="90" y="118" width="580" height="36" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="141" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 层：[2,7] → [7,2]（整体反转）</text>
  </g>
  <g data-hotspot="hs-level2" tabindex="0">
    <rect x="90" y="170" width="580" height="36" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="193" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 层：[1,3,6,9] → [9,6,3,1]</text>
  </g>
  <g data-hotspot="hs-mirror" tabindex="0">
    <rect x="90" y="230" width="580" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-primary)">为什么是逐层反转：镜像把第 d 层第 k 个槽位映射到倒数第 k 个槽位</text>
  </g>
  <g data-hotspot="hs-caution" tabindex="0">
    <rect x="90" y="292" width="580" height="36" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="315" text-anchor="middle" font-size="12" fill="var(--text-primary)">稀疏树含 null 时不能只反转“有值”的元素，要带槽位处理</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-level0",
              title: "第 0 层",
              detail:
                "根只有 1 个节点，反转后仍是 [4]；它是镜像的对称中心，位置永远不变，所以翻转前后根的值相同，这也说明根节点不参与层内反转。"
            },
            {
              id: "hs-level1",
              title: "第 1 层",
              detail:
                "第二层 [2,7] 变成 [7,2]：原来左边的 2 被映射到右边；这一层正好是根的两个孩子互换的直接结果，可以用层序数组直接验证。"
            },
            {
              id: "hs-level2",
              title: "第 2 层",
              detail:
                "第三层 4 个元素整体反转 [1,3,6,9] → [9,6,3,1]；注意 9 是 7 的左孩子，翻转后 7 在左边，所以 9 出现在最左边，每个元素都移到了对称位置。"
            },
            {
              id: "hs-mirror",
              title: "镜像的槽位映射",
              detail:
                "镜像把每个节点映射到同一层对称的槽位：第 d 层第 k 个位置对应第 2^d-1-k 个位置，因此整层顺序恰好反转。"
            },
            {
              id: "hs-caution",
              title: "稀疏树的陷阱",
              detail:
                "如果树里有 null，不能只把“有值元素”反转，必须带着 null 槽位一起反转，否则父子关系会错位；这也是直接改数组容易出错的原因。"
            }
          ]
        },
        {
          id: "mode-queue",
          label: "BFS 队列：出队即交换",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 翻转队列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">队列先入先出：每个节点出队时交换孩子</text>
  <g data-hotspot="hs-queue" tabindex="0">
    <rect x="70" y="80" width="620" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="107" text-anchor="middle" font-size="13" fill="var(--text-primary)">queue = [4] → 出队 4，交换后入队 7、2</text>
  </g>
  <g data-hotspot="hs-pop2" tabindex="0">
    <rect x="70" y="140" width="300" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="220" y="167" text-anchor="middle" font-size="13" fill="var(--text-primary)">出队 7 → 入队 9、6</text>
  </g>
  <g data-hotspot="hs-pop3" tabindex="0">
    <rect x="390" y="140" width="300" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="167" text-anchor="middle" font-size="13" fill="var(--text-primary)">出队 2 → 入队 3、1</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="70" y="208" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="235" text-anchor="middle" font-size="13" fill="var(--text-primary)">再出队 9、6、3、1（都是叶子）→ 队列空，结束</text>
  </g>
  <g data-hotspot="hs-any-order" tabindex="0">
    <rect x="70" y="276" width="620" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="301" text-anchor="middle" font-size="12" fill="var(--text-primary)">顺序任意都正确：每个节点恰好交换一次即可</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-queue",
              title: "初始队列",
              detail:
                "队列从 [4] 开始；出队 4 并交换孩子后，把新的左 7、右 2 依次入队，队列变成 [7,2]，先入先出保证按层处理，顺序始终不乱。"
            },
            {
              id: "hs-pop2",
              title: "出队 7",
              detail:
                "7 出队时交换 6、9，得到左 9、右 6，并把它们入队；此时队列是 [2,9,6]，下一层节点排在 2 后面，这正是 BFS 按层推进的方式，入队顺序也决定下一层的遍历顺序。"
            },
            {
              id: "hs-pop3",
              title: "出队 2",
              detail:
                "2 出队时交换 1、3，得到左 3、右 1；队列变成 [9,6,3,1]，第二层全部出队完毕，接下来只剩叶子，每个节点都恰好交换一次，没有遗漏也没有重复。"
            },
            {
              id: "hs-empty",
              title: "队列清空",
              detail:
                "叶子 9、6、3、1 出队后交换的是两个空指针，不产生新节点；队列为空时所有节点都已处理，翻转结束，最终数组就是镜像后的层序。"
            },
            {
              id: "hs-any-order",
              title: "顺序无关",
              detail:
                "每个节点只交换一次，交换之间互不影响指针集合，所以 DFS 前序、后序、BFS 都能得到同一棵镜像树，区别只在处理顺序与栈/队列空间。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "queue", label: "队列" },
        { name: "done", label: "已交换" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-recursive",
      title: "递归翻转：交换后深入两棵子树",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示主解法：进入节点先交换左右孩子，再分别递归新的左子树与右子树，最后返回。每一帧的树结构都会真实变化，同时显示递归栈与交换计数，同步高亮 Python / JS 代码，帮助理解“交换只是第一步，子树内部也要镜像”。",
      presets: [
        {
          label: "常规：4,2,7,1,3,6,9",
          value: "4,2,7,1,3,6,9",
          explanation: "7 个节点的满二叉树，翻转后层序是 4,7,2,9,6,3,1。"
        },
        {
          label: "边界：2,1,3",
          value: "2,1,3",
          explanation: "只有根和两个叶子，交换一次根的孩子即完成。"
        },
        {
          label: "反直觉：1,2,3,4",
          value: "1,2,3,4",
          explanation: "含左链的 4 节点树，翻转后 4 会跑到根的右侧。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：4,2,7,1,3,6,9",
        placeholder: "例如: 4,2,7,1,3,6,9",
        example: "4,2,7,1,3,6,9",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非整数、父节点为 null 的位置、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["def invert_tree", "入口：翻转以 root 为根的树。"],
          ["if not root", "空节点直接返回。"],
          ["root.left, root.right", "交换左右孩子。"],
          ["invert_tree(root.left)", "递归翻转新的左子树。"],
          ["invert_tree(root.right)", "递归翻转新的右子树。"],
          ["return root", "返回根节点。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function invertTree", "入口函数。"],
          ["if (!root) return null", "空节点返回。"],
          ["const tmp", "暂存左孩子。"],
          ["root.left = root.right", "左指向原右。"],
          ["root.right = tmp", "右指向原左。"],
          ["invertTree(root.left)", "翻转左子树。"],
          ["invertTree(root.right)", "翻转右子树。"],
          ["return root", "返回根。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：递归栈中的节点都已完成自身的孩子交换，正在等待子树内部镜像完成。",
      quizPromptCount: 1,
      ariaLabel: "翻转二叉树递归动画舞台：节点左右孩子逐步互换，树形实时镜像，右侧显示递归栈。"
    },
    {
      id: "scene-contrast-bfs",
      title: "对照：BFS 队列逐层翻转",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景演示 BFS 写法：用队列按层取出节点，出队时交换左右孩子并把非空孩子入队，直到队列为空。画面用层序数组显示树形的实时变化，并高亮当前下标与孩子槽位，可以直观看到交换如何改变后代在数组中的位置，与递归场景互为对照。",
      presets: [
        {
          label: "常规：4,2,7,1,3,6,9",
          value: "4,2,7,1,3,6,9",
          explanation: "满二叉树，数组每层依次反转。"
        },
        {
          label: "边界：2,1,3",
          value: "2,1,3",
          explanation: "最小可演示的三节点树，只有一次有效交换。"
        },
        {
          label: "反直觉：1,2,3,4",
          value: "1,2,3,4",
          explanation: "左链结构，翻转后数组变成 1,3,2,null,4。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：4,2,7,1,3,6,9",
        placeholder: "例如: 4,2,7,1,3,6,9",
        example: "4,2,7,1,3,6,9",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def invert_tree_bfs", "BFS 入口。"],
          ["queue = [root]", "根入队。"],
          ["while queue", "队列非空。"],
          ["node = queue.pop(0)", "先入先出。"],
          ["node.left, node.right", "出队即交换。"],
          ["queue.append(node.left)", "左孩子入队。"],
          ["queue.append(node.right)", "右孩子入队。"],
          ["return root", "返回根。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function invertTreeBfs", "BFS 入口。"],
          ["const queue", "根入队。"],
          ["while (queue.length", "队列非空。"],
          ["queue.shift", "出队。"],
          ["const tmp", "暂存左孩子。"],
          ["node.left = node.right", "交换。"],
          ["node.right = tmp", "完成交换。"],
          ["queue.push(node.left)", "左孩子入队。"],
          ["queue.push(node.right)", "右孩子入队。"],
          ["return root", "返回根。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：队列中只包含尚未交换孩子的节点；每个节点出队后恰好交换一次，层序数组随时反映当前结构。",
      quizPromptCount: 1,
      ariaLabel: "BFS 翻转二叉树动画舞台：层序数组随交换实时更新，下方显示队列与已交换节点。"
    }
  ],

  pitfalls: [
    {
      title: "只交换根的孩子",
      badHtml: "<p>错误做法：只写 <code>root.left, root.right = root.right, root.left</code> 就返回。</p>",
      goodHtml: "<p>正确做法：交换后再递归翻转两棵子树。</p>",
      badCode: "def invert(root):\n    if not root:\n        return None\n    root.left, root.right = root.right, root.left\n    return root",
      goodCode: "def invert(root):\n    if not root:\n        return None\n    root.left, root.right = root.right, root.left\n    invert(root.left)\n    invert(root.right)\n    return root",
      why: "交换只改变根这一层；1、3、6、9 等深层节点仍保持原方向，结果不是完整镜像。"
    },
    {
      title: "交换顺序写反丢子树",
      badHtml: "<p>错误做法：<code>node.left = node.right; node.right = node.left</code>。</p>",
      goodHtml: "<p>正确做法：先用 tmp 保存 left，再赋值。</p>",
      badCode: "node.left = node.right;\nnode.right = node.left;  // 两边都成了原 right",
      goodCode: "const tmp = node.left;\nnode.left = node.right;\nnode.right = tmp;",
      why: "第二次赋值读到的是已经被覆盖的 left，原左子树引用丢失，树被截断。"
    },
    {
      title: "BFS 忘记入队孩子",
      badHtml: "<p>错误做法：出队后交换却不再入队，只处理了根。</p>",
      goodHtml: "<p>正确做法：交换后把非空孩子依次入队。</p>",
      badCode: "while queue:\n    node = queue.pop(0)\n    node.left, node.right = node.right, node.left",
      goodCode: "while queue:\n    node = queue.pop(0)\n    node.left, node.right = node.right, node.left\n    if node.left:\n        queue.append(node.left)\n    if node.right:\n        queue.append(node.right)",
      why: "队列只负责“下一个处理谁”，不把子节点放进去，深层的节点永远不会被处理。"
    }
  ],

  interview: [
    {
      question: "递归、BFS、DFS 迭代三种写法怎么选？",
      answer:
        "递归最短，但深度为 n 时可能栈溢出；BFS 用队列，额外空间是最大层宽，适合宽树；显式栈 DFS 的空间是树高，前序/后序都行。三者时间都是 O(n)，区别只在额外空间与代码复杂度。",
      followUp: "如果树有 10^5 个节点且偏向链状，你会选哪种？"
    },
    {
      question: "可以用“逐层反转数组”代替交换节点吗？",
      answer:
        "对满二叉树，翻转后每层的节点顺序恰好反转，可以按层反转。但对含 null 的稀疏树，必须带着槽位一起处理，否则父子关系错位；直接交换节点指针更稳妥，也不依赖树的形状。",
      followUp: "为什么带 null 的数组不能只反转有值的元素？"
    },
    {
      question: "翻转操作是幂等的吗？连续翻转两次会怎样？",
      answer:
        "不是幂等，而是对合：连续翻转两次会回到原树，因为每个节点被交换两次。利用这个性质可以检查实现：同一棵树 invert 两次后层序应与原数组完全一致。",
      followUp: "如何用这个性质写一个自测？"
    }
  ],

  quiz: [
    {
      question: "翻转二叉树需要对哪些节点操作？",
      options: ["每个节点都交换一次左右孩子", "只交换根", "只交换叶子"],
      answerIndex: 0,
      explanation: "镜像是整体性质，每个节点的左右方向都要互换。"
    },
    {
      question: "交换两个指针为什么需要临时变量？",
      options: ["否则第一次赋值会覆盖第二次要用的引用", "因为指针是只读的", "因为要排序"],
      answerIndex: 0,
      explanation: "left = right 之后原 left 丢失，必须先存进 tmp。"
    },
    {
      question: "BFS 翻转的额外空间主要来自？",
      options: ["队列，最坏为最宽一层", "递归栈，最坏为树高", "结果数组"],
      answerIndex: 0,
      explanation: "BFS 用队列保存待处理节点，宽度决定空间。"
    },
    {
      question: "对 [4,2,7,1,3,6,9] 翻转后的层序是？",
      options: ["[4,7,2,9,6,3,1]", "[4,2,7,1,3,6,9]", "[9,6,3,1,7,2,4]"],
      answerIndex: 0,
      explanation: "根不变，第二层反转，第三层整体反转。"
    }
  ],

  relatedProblems: [
    { id: "lc0104", reason: "最大深度也是后序递归，但只返回高度；本题返回整棵树，可对比返回值设计。" },
    { id: "lc0101", reason: "对称二叉树判断的正是镜像关系，翻转后的树与原树互为对照。" },
    { id: "lc0094", reason: "中序遍历可以检验翻转：翻转后中序结果恰好倒序，可用于自测。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
