/* ==========================================================================
   hot100/data/lc0230.js — LeetCode 230：二叉搜索树中第 K 小的元素（中等，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 31;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/** 解析“层序数组 | k=数字”，例如 "5,3,6,2,4,null,null,1 | k=3"。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“层序数组 | k=数字”，例如：5,3,6,2,4,null,null,1 | k=3" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请输入“层序数组 | k=数字”，例如：5,3,6,2,4,null,null,1 | k=3" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置，并附一个 k 值。` };
    }
    const kMatch = text.match(/k\s*=\s*(-?\d+)/i);
    if (!kMatch) {
      return { ok: false, error: "缺少 k：请用“| k=数字”指定第几小，例如：5,3,6 | k=2" };
    }
    const k = Number(kMatch[1]);
    const treeText = text
      .replace(kMatch[0], "")
      .replace(/[|;]/g, " ")
      .trim();
    if (treeText === "") {
      return { ok: false, error: "缺少树：请在 k 之前写层序数组，例如：5,3,6 | k=2" };
    }
    const body = treeText.replace(/^\[/, "").replace(/\]$/, "").replace(/，/g, ",");
    const parts = body.split(",");
    const values = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个位置写完整。" };
      }
      if (/^(null|none|#)$/i.test(token)) {
        values.push(null);
      } else if (/^-?\d+$/.test(token)) {
        const num = Number(token);
        if (num < MIN_VALUE || num > MAX_VALUE) {
          return { ok: false, error: `节点值 ${num} 超出 ${MIN_VALUE}~${MAX_VALUE} 的范围。` };
        }
        values.push(num);
      } else {
        return { ok: false, error: `“${token}” 不是合法整数或 null。` };
      }
    }
    if (values.length === 0) {
      return { ok: false, error: "数组为空，请至少输入一个根节点值。" };
    }
    if (values.length > MAX_NODES) {
      return { ok: false, error: `数组长度 ${values.length} 超过动画上限 ${MAX_NODES}。` };
    }
    if (values[0] === null) {
      return { ok: false, error: "根节点不能是 null，请把第一个位置写成整数。" };
    }
    const built = buildTree(values);
    if (!built.ok) return built;
    if (!Number.isInteger(k) || k < 1) {
      return { ok: false, error: `k = ${k} 非法：k 必须是从 1 开始的整数。` };
    }
    if (k > built.data.count) {
      return { ok: false, error: `k = ${k} 超过节点数 ${built.data.count}，请把 k 调小。` };
    }
    return { ok: true, data: { root: built.data.root, values: values.slice(), count: built.data.count, k } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“层序数组 | k=数字”书写。" };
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

/* ---------------------- 主场景：中序计数，命中即停 ---------------------- */
function traceGenerateSteps(data) {
  const root = data.root;
  const k = data.k;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const rank = new Map();
  let count = 0;
  let answer = null;
  let answerId = null;
  let currentId = null;
  let quizPlaced = false;

  const visual = (sidePanel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (node.id === answerId) return "swap";
        if (node.id === currentId) return "active";
        if (rank.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => (rank.has(node.id) ? `第${rank.get(node.id)}小` : ""),
      sidePanel: sidePanel || []
    });

  push({
    title: `读入树与 k：共 ${data.count} 个节点，k = ${k}`,
    description: `BST 的中序遍历会从小到大输出，所以第 ${k} 小就是中序序列的第 ${k} 个元素；只需要数到 ${k} 就能停。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "count", value: "0", changed: true },
      { name: "节点数", value: String(data.count), changed: true }
    ],
    visual: visual([{ title: "目标", items: [`中序第 ${k} 个`] }]),
    invariant: "不变量：中序访问顺序严格递增，第 count 个访问值就是第 count 小。"
  });

  push({
    title: "中序从最左节点开始",
    description: `递归先一路向左，最左节点是整棵树的最小值；count 从 0 开始，每访问一个节点加 1，直到 count = ${k}。`,
    codeLines: { py: [4, 8], js: [4, 6] },
    variables: [
      { name: "count", value: "0", changed: false },
      { name: "answer", value: "null", changed: true }
    ],
    visual: visual([{ title: "顺序", items: ["左 → 根 → 右"] }]),
    invariant: "不变量：进入节点前，它的左子树已经全部访问完。"
  });

  push({
    title: `从根 ${root.val} 开始递归：先左、再根、最后右`,
    description: `根是 ${root.val}，递归会一路向左到最小值，再逐个回退计数；树高越深，下沉成本越大，最左路径长度就是第一段成本。`,
    codeLines: { py: [4, 8], js: [4, 6] },
    variables: [
      { name: "起点", value: String(root.val), changed: true },
      { name: "策略", value: "中序", changed: false }
    ],
    visual: visual([{ title: "目标", items: [`第 ${k} 小`] }]),
    invariant: "不变量：中序顺序即升序顺序。"
  });

  const visit = (node) => {
    if (!node || answer !== null || steps.length >= MAX_STEPS) return;
    currentId = node.id;
    push({
      title: `进入节点 ${node.val}`,
      description: `先不急着计数：递归要先处理左子树。节点 ${node.val} 的左子树如果非空，里面的值都比它小。`,
      codeLines: { py: [5, 6], js: [4, 5] },
      variables: [
        { name: "当前节点", value: String(node.val), changed: true },
        { name: "count", value: String(count), changed: false }
      ],
      visual: visual([{ title: "count", items: [String(count)] }]),
      invariant: "不变量：当前节点的左子树全部更小。"
    });

    if (node.left) {
      push({
        title: `先去左子树（节点 ${node.left.val} 方向）`,
        description: `左孩子是 ${node.left.val}，它和它的后代都比 ${node.val} 小，必须全部访问完才能统计 ${node.val}。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "转向", value: `左孩子 ${node.left.val}`, changed: true }],
        visual: visual(),
        invariant: "不变量：中序先左后根。"
      });
      visit(node.left);
    } else {
      push({
        title: `节点 ${node.val} 没有左孩子`,
        description: `左子树为空，说明 ${node.val} 是当前子树的最小值，可以直接统计它。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "左孩子", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：空左子树不会产生更小值。"
      });
    }
    if (answer !== null) return;

    count += 1;
    rank.set(node.id, count);
    const visitFrame = {
      title: `访问节点 ${node.val}：count = ${count}`,
      description: `左子树已全部访问，轮到根 ${node.val}：count 从 ${count - 1} 加到 ${count}，它是中序第 ${count} 个，也就是第 ${count} 小。`,
      codeLines: { py: [11], js: [8] },
      variables: [
        { name: "count", value: String(count), changed: true },
        { name: "访问值", value: String(node.val), changed: true }
      ],
      visual: visual([{ title: "已访问", items: [...rank.values()].map((r, i) => `${r}:${i === rank.size - 1 ? node.val : "…"}`) }]),
      invariant: `不变量：count = ${count} 表示已确认 ${count} 个升序元素。`
    };
    if (!quizPlaced) {
      quizPlaced = true;
      visitFrame.quizPrompt = {
        question: `访问 ${node.val} 后 count = ${count}，接下来该做什么？`,
        options:
          count === k
            ? ["count 等于 k，命中答案并提前停止", "继续遍历整棵树", "回到根节点"]
            : ["还没到 k，转向右子树", "重新从最小值开始", "跳过右子树"],
        answerIndex: 0,
        explanation:
          count === k
            ? "第 k 小已经找到，再遍历也不会改变答案。"
            : "右子树的值更大，可能包含第 k 小，必须继续。"
      };
    }
    push(visitFrame);

    push({
      title: `比较：count = ${count}，k = ${k}`,
      description: `count = ${count} ${count === k ? "等于" : count < k ? "小于" : "大于"} k = ${k}；${count === k ? "已经找到第 k 小，可以记录答案。" : "还没找到，需要继续中序。"}`,
      codeLines: { py: [12], js: [9] },
      variables: [
        { name: "count", value: String(count), changed: false },
        { name: "k", value: String(k), changed: false }
      ],
      visual: visual(),
      invariant: "不变量：count 是当前已确认的升序元素个数。"
    });

    if (count === k) {
      answer = node.val;
      answerId = node.id;
      push({
        title: `命中第 ${k} 小：answer = ${node.val}`,
        description: `count 正好等于 k = ${k}，节点 ${node.val} 就是答案；直接返回，整棵树的其余部分都不用看了。`,
        codeLines: { py: [12, 13, 14], js: [9, 10, 11] },
        variables: [
          { name: "answer", value: String(answer), changed: true },
          { name: "剩余未访问", value: `${data.count - count} 个`, changed: true }
        ],
        visual: visual([{ title: "答案", items: [String(answer)] }]),
        invariant: "终止：第 k 个中序元素已确定，后续元素都更大。"
      });
      return;
    }

    push({
      title: `count = ${count} 还不到 k = ${k}，继续`,
      description: `还没数够：右子树的值都比 ${node.val} 大，第 ${k} 小可能在其中，于是转向右子树。`,
      codeLines: { py: [15], js: [13] },
      variables: [
        { name: "count", value: String(count), changed: false },
        { name: "还差", value: String(k - count), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：右子树全部大于当前节点。"
    });
    visit(node.right);
  };

  visit(root);
  currentId = null;

  push({
    title: `返回答案 ${answer}`,
    description: `中序第 ${k} 个是 ${answer}；count 最终停在 ${count}，比 k 大或小的节点都没有被访问。`,
    codeLines: { py: [17], js: [16] },
    variables: [
      { name: "answer", value: String(answer), changed: true },
      { name: "count", value: String(count), changed: true }
    ],
    visual: visual(),
    invariant: "终止：answer 非空，递归全部提前返回。"
  });

  push({
    title: "复杂度回顾",
    description: `最坏要访问 k + 树高个节点（本题 k = ${k}、节点数 ${data.count}），时间 O(h + k)，平衡树 O(log n + k)；空间是递归栈 O(h)，斜树最坏 O(n)。`,
    codeLines: { py: [17], js: [16] },
    variables: [
      { name: "时间", value: "O(h + k)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：BST 中序有序，计数到 k 即可停止。"
  });

  push({
    title: "一句话总结",
    description: `BST 中序有序，数到第 ${k} 个立即停止；本题命中值为 ${answer}，未访问节点 ${data.count - count} 个。`,
    codeLines: { py: [17], js: [16] },
    variables: [{ name: "答案", value: String(answer), changed: false }],
    visual: visual(),
    invariant: "总结：提前终止来自“后面的元素都更大”。"
  });

  return steps;
}

/* ---------------------- 对照场景：迭代栈 ---------------------- */
function contrastGenerateSteps(data) {
  const root = data.root;
  let k = data.k;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const stack = [];
  const visited = [];
  let node = root;
  let activeValue = null;
  let quizPlaced = false;

  const visual = () => ({
    type: "stack-queue",
    containers: [
      {
        title: "中序栈（栈顶 ↓ 下一个）",
        kind: "stack",
        items: stack.map((n) => ({ value: n.val, state: n.val === activeValue ? "active" : "idle" })),
        capacity: Math.max(1, stack.length)
      },
      {
        title: "已访问（升序）",
        kind: "queue",
        items: visited.map((v) => ({ value: v, state: "done" })),
        capacity: Math.max(1, visited.length)
      }
    ]
  });

  push({
    title: "初始化：stack = []，node = 根",
    description: `迭代写法不用递归栈，改为显式栈；node 从根 ${root.val} 开始，目标是数到第 ${k} 小。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "node", value: String(root.val), changed: true },
      { name: "k", value: String(k), changed: true },
      { name: "栈大小", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：栈中保存的是“根还没访问”的祖先链。"
  });

  push({
    title: "循环：先把左链压到底",
    description: `只要 node 非空就压栈并向左走；最左节点在栈顶，它是当前子树的最小值，也是下一个中序元素。初始 k = ${k}。`,
    codeLines: { py: [4, 5, 6, 7], js: [4, 5, 6, 7] },
    variables: [{ name: "策略", value: "压左链 → 弹栈 → 转右", changed: true }],
    visual: visual(),
    invariant: "不变量：栈顶的左子树已全部压入。"
  });

  while (true) {
    if (steps.length >= MAX_STEPS) break;
    while (node) {
      stack.push(node);
      activeValue = node.val;
      push({
        title: `压栈：${node.val}`,
        description: `节点 ${node.val} 入栈，栈大小变为 ${stack.length}；然后 node = node.left，继续向下找更小的值。`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "压栈", value: String(node.val), changed: true },
          { name: "栈大小", value: String(stack.length), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：栈内从底到顶是路径上的祖先。"
      });
      node = node.left;
    }

    const popped = stack.pop();
    activeValue = popped.val;
    visited.push(popped.val);
    push({
      title: `弹出栈顶：${popped.val}`,
      description: `栈顶 ${popped.val} 的左子树已经处理完，现在轮到它自己；它是已访问序列 [${visited.join(", ")}] 中最大的一个。`,
      codeLines: { py: [8], js: [9] },
      variables: [
        { name: "弹出", value: String(popped.val), changed: true },
        { name: "已访问", value: `[${visited.join(", ")}]`, changed: true }
      ],
      visual: visual(),
      invariant: "不变量：弹出的节点恰好构成升序序列。"
    });

    k -= 1;
    const hit = k === 0;
    const decFrame = {
      title: `k 自减：还剩 ${k}`,
      description: hit
        ? `k 从 1 减到 0，说明弹出的 ${popped.val} 正是第 ${data.k} 小，直接返回它的值。`
        : `k 从 ${k + 1} 减到 ${k}，还不够小；把 node 指向 ${popped.val} 的右孩子，继续中序。`,
      codeLines: { py: [9, 10], js: [10, 11] },
      variables: [
        { name: "k", value: String(k), changed: true },
        { name: "命中", value: hit ? "是" : "否", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：每弹出 1 个节点，k 减 1，剩余目标更小。"
    };
    if (!quizPlaced && visited.length >= 2) {
      quizPlaced = true;
      decFrame.quizPrompt = {
        question: `弹出 ${popped.val} 后 k 从 ${k + 1} 变成 ${k}，说明什么？`,
        options: ["还差 k 个更小的值", "已经找到答案", "栈已经空了"],
        answerIndex: 0,
        explanation: "k 表示还差几个升序元素，减到 0 才命中。"
      };
    }
    push(decFrame);

    if (hit) {
      push({
        title: `答案：${popped.val}`,
        description: `第 ${data.k} 小是 ${popped.val}；迭代版没有递归，提前 return 后栈里剩下的节点都不必处理。`,
        codeLines: { py: [11], js: [11] },
        variables: [{ name: "answer", value: String(popped.val), changed: true }],
        visual: visual(),
        invariant: "终止：k 减到 0，答案确定。"
      });
      break;
    }
    node = popped.right;
    push({
      title: popped.right ? `转向右孩子 ${popped.right.val}` : `节点 ${popped.val} 没有右孩子`,
      description: popped.right
        ? `右子树的值比 ${popped.val} 大，可能包含剩余的第 ${k} 小，于是 node = ${popped.right.val}。`
        : `右子树为空，node = null；栈里还剩 ${stack.length} 个祖先，下一轮直接弹出更大的那个。`,
      codeLines: { py: [12], js: [12] },
      variables: [{ name: "node", value: popped.right ? String(popped.right.val) : "null", changed: true }],
      visual: visual(),
      invariant: "不变量：右子树全部大于当前节点。"
    });
  }

  push({
    title: "复杂度回顾",
    description: `每个节点最多压栈、弹栈各 1 次，时间 O(h + k)，最坏 O(n)；显式栈空间 O(h)，不会触发递归深度限制。`,
    codeLines: { py: [12], js: [13] },
    variables: [
      { name: "时间", value: "O(h + k)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：栈模拟中序，命中即刻返回。"
  });

  return steps;
}

const TRACE_CODE_PY = `def kth_smallest(root, k):
    count = 0
    answer = None
    def inorder(node):
        nonlocal count, answer
        if not node or answer is not None:
            return
        inorder(node.left)
        if answer is not None:
            return
        count += 1
        if count == k:
            answer = node.val
            return
        inorder(node.right)
    inorder(root)
    return answer`;

const TRACE_CODE_JS = `function kthSmallest(root, k) {
  let count = 0;
  let answer = null;
  function inorder(node) {
    if (!node || answer !== null) return;
    inorder(node.left);
    if (answer !== null) return;
    count += 1;
    if (count === k) {
      answer = node.val;
      return;
    }
    inorder(node.right);
  }
  inorder(root);
  return answer;
}`;

const CONTRAST_CODE_PY = `def kth_smallest_iter(root, k):
    stack = []
    node = root
    while True:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right`;

const CONTRAST_CODE_JS = `function kthSmallestIter(root, k) {
  const stack = [];
  let node = root;
  while (true) {
    while (node) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    k -= 1;
    if (k === 0) return node.val;
    node = node.right;
  }
}`;

const PROBLEM_DATA = {
  id: "lc0230",
  number: 230,
  order: 44,
  title: "二叉搜索树中第 K 小的元素",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["第 K 小", "中序序列", "提前终止", "计数徽章"],
  tags: ["二叉树", "BST", "中序遍历"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0230",
  hrefHot: "problem.html?id=lc0230",
  dataFile: "hot100/data/lc0230.js",
  oneLiner: "BST 中序即升序：边遍历边计数，数到第 k 个立刻停。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉搜索树的根 root 和一个整数 k，返回树中第 k 小的值（第 1 小是最小值）。</p><p>BST 的关键性质是中序遍历得到严格递增序列，所以第 k 小就是中序序列的第 k 个元素。最直接的写法是完整中序遍历全部收集再取下标 k-1，但更优的做法是边遍历边计数，数到 k 立即返回。</p><p>注意 k 从 1 开始计数，且题目保证 1 ≤ k ≤ 节点数，所以答案一定存在；如果 k 可能越界，需要额外判断。</p>",
    examples: [
      {
        input: "root = [3,1,4,null,2], k = 1",
        output: "1",
        explanation: "中序序列是 1,2,3,4，第 1 小是 1（最小值，最左节点）。"
      },
      {
        input: "root = [5,3,6,2,4,null,null,1], k = 3",
        output: "3",
        explanation: "中序序列是 1,2,3,4,5,6，第 3 小是 3；访问到 3 时即可停止。"
      },
      {
        input: "root = [1,null,2,null,3], k = 3",
        output: "3",
        explanation: "右斜链的中序是 1,2,3，第 3 小是 3，必须走到最深处。"
      }
    ],
    constraints: [
      "树中节点数为 n，1 <= k <= n <= 10^4：k 一定合法，但树可能很大，提前终止能省时间。",
      "0 <= Node.val <= 10^4：值非负，不过算法只依赖比较大小，范围无关紧要。",
      "保证是二叉搜索树：中序有序是解题的根本前提，若树不合法则中序法失效。",
      "第 k 小按 1 开始计数：数组下标习惯从 0 开始，转换时容易差一。",
      "进阶要求：若树频繁插入/删除并多次查询第 k 小，O(h + k) 仍不够，需要子树 size 做 O(h) 排名。"
    ],
    terms: [
      "中序遍历：左 → 根 → 右，BST 上得到升序序列。",
      "count：已经访问过的节点数，等于当前值的排名。",
      "提前终止：count 达到 k 后立刻返回，不再遍历。",
      "子树 size：某节点左右子树的节点总数，用于 O(h) 排名查询。"
    ]
  },

  hints: [
    "识别题型：BST + 第 k 小/第 k 大，几乎一定是中序遍历；BST 的中序序列就是排序结果。",
    "找不变量：访问一个节点时，它的左子树已经全部访问完，所以 count 加 1 正好是当前节点在升序中的排名。",
    "选数据结构：递归只要 count 和 answer 两个变量；迭代用显式栈模拟中序，避免递归深度问题。"
  ],

  analogyHtml:
    "<p>生活类比：一摞编号卡片已经按从小到大排好，你只想知道第 k 张是什么。你可以一张张翻开数：第 1 张、第 2 张……数到第 k 张就停，根本不用把整摞翻完。BST 的中序遍历就是这摞“已经排好”的卡片，计数器就是你的手指。</p><p>如果每次都先把整摞抄一遍再取第 k 张，虽然也对，但浪费了后面的工作。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：全部中序收集再取下标</div><div class=\"compare-body\"><ul><li>遍历整棵树得到数组，再返回 arr[k-1]：时间 O(n)，即使 k=1 也要走完所有节点。</li><li>额外空间 O(n) 保存全部序列，长树上开销明显。</li></ul><div class=\"compare-highlight\">冗余来源：k 很小时，绝大多数访问都是多余的。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：计数到 k 即停</div><div class=\"compare-body\"><ul><li>中序遍历，count 到 k 立刻返回：O(h + k)，k 小时接近 O(log n)。</li><li>递归栈或显式栈只占 O(h)，不需要保存完整序列。</li></ul><div class=\"compare-highlight\">优化依据：利用“中序即升序”，第 k 个访问就是答案，后面的元素必然更大。</div></div></div>",

  insightHtml:
    "<p>状态定义：count 是已经访问的节点数，answer 是命中的值。中序访问到某节点时，它的左子树必然全部完成，因此它是第 count+1 小的值。</p><p>转移：inorder(left) → count += 1 → 若 count == k 记录 answer 并返回 → inorder(right)。</p><p>为什么正确：BST 中序序列严格递增，第 j 个被访问的节点就是第 j 小；所以 count == k 时答案唯一确定。</p><p>为什么能停：后面的元素都更大，不可能改变第 k 小的值，提前返回不影响正确性。</p>",

  proofHtml:
    "<p>初始化：count = 0，answer = null，从根进入中序；不变量是“进入节点时，它的左子树已全部访问，count 等于已访问节点数”。</p><p>保持：先递归左子树（左子树全部更小），回来后 count 加 1，当前节点正好是第 count 小；未命中再递归右子树，右子树全部更大，不变量保持。</p><p>终止：count = k 时记录 answer 并逐层返回；若 k 等于节点数，走完整棵树后最后一节点命中。答案存在且唯一。</p>",

  walkthroughHtml:
    "<ol><li>树 [5,3,6,2,4,null,null,1]，k = 3，count = 0。</li><li>一路向左：5 → 3 → 2 → 1，左子树为空。</li><li>访问 1：count = 1；不到 3，右子树为空，回溯。</li><li>访问 2：count = 2；不到 3，右子树为空，回溯。</li><li>访问 3：count = 3，命中！answer = 3，立即停止。</li><li>剩余节点 4、5、6 都不再访问；它们的值都大于 3，不影响答案。</li></ol>",

  complexity: {
    time: "O(h + k)",
    space: "O(h)",
    best: "O(1)",
    worst: "O(n)",
    amortized: "O(h + k)",
    reason:
      "中序先下到最左，代价 O(h)；之后每访问一个节点常数时间，命中前最多访问 k 个，所以 O(h + k)。k = 1 且最左节点很浅时接近 O(1)；k = n 时退化为 O(n)。空间是递归栈或显式栈的深度 h：平衡树 O(log n)，斜树 O(n)。",
    prerequisites: ["BST 中序有序", "递归或显式栈", "计数器排名"],
    signals: ["第 k 小", "BST", "中序", "提前终止"]
  },

  figures: [
    {
      id: "fig-inorder-rank",
      title: "中序排名：count 就是“第几小”",
      instruction: "点击中序顺序、计数徽章、k 目标、最左节点与提前停止热点；切换“排名视图 / 停止时机”视角，拖动滑杆对比全遍历与提前停止。",
      caption: "每访问一个节点 count 加 1，count == k 时答案唯一确定。",
      svgModes: [
        {
          id: "mode-rank",
          label: "排名视图：中序第 3 个",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序排名">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">树 [5,3,6,2,4,null,null,1]，k = 3</text>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="60" y="70" width="640" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="95" text-anchor="middle" font-size="13" fill="var(--text-primary)">中序：1 → 2 → 3 → 4 → 5 → 6（升序）</text>
  </g>
  <g data-hotspot="hs-count" tabindex="0">
    <rect x="60" y="130" width="190" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="155" y="153" text-anchor="middle" font-size="12" fill="var(--text-primary)">count 徽章</text>
    <text x="155" y="174" text-anchor="middle" font-size="12" fill="var(--text-primary)">1、2、3…</text>
  </g>
  <g data-hotspot="hs-k" tabindex="0">
    <rect x="285" y="130" width="190" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="153" text-anchor="middle" font-size="12" fill="var(--text-primary)">k = 3 目标</text>
    <text x="380" y="174" text-anchor="middle" font-size="12" fill="var(--text-primary)">count == k 命中</text>
  </g>
  <g data-hotspot="hs-leftmost" tabindex="0">
    <rect x="510" y="130" width="190" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="605" y="153" text-anchor="middle" font-size="12" fill="var(--text-primary)">最左 = 最小值</text>
    <text x="605" y="174" text-anchor="middle" font-size="12" fill="var(--text-primary)">从 1 开始数</text>
  </g>
  <g data-hotspot="hs-stop" tabindex="0">
    <rect x="60" y="216" width="640" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="248" text-anchor="middle" font-size="13" fill="var(--text-primary)">命中 3 后：4、5、6 三个节点不再访问</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-order",
              title: "中序就是升序",
              detail:
                "BST 的中序遍历得到 1、2、3、4、5、6，严格递增；所以第 k 小不需要排序，也不需要比较，只要数到第 k 个即可，这是整题的核心。"
            },
            {
              id: "hs-count",
              title: "count 是排名徽章",
              detail:
                "每访问一个节点 count 加 1；count 的值就是这个节点的升序排名。徽章显示在节点旁边，可以直接读出“第几小”，不需要额外数组。"
            },
            {
              id: "hs-k",
              title: "k 是停止条件",
              detail:
                "k = 3 表示要找第 3 小；count 从 1 开始增长，第一次等于 k 时就是答案。k 从 1 开始，不是数组习惯的 0，转换成下标时要记得减一。"
            },
            {
              id: "hs-leftmost",
              title: "最左节点最小",
              detail:
                "中序从最左节点开始，它没有左孩子，一定是整棵树的最小值；这也是递归先一路向左的原因，第一个 count 必然给它。"
            },
            {
              id: "hs-stop",
              title: "命中即停",
              detail:
                "访问到 3 时 count = 3 = k，后面 4、5、6 都更大，不可能更小；提前返回把剩余遍历全部省掉，这就是优化的核心所在，k 越小收益越大。"
            }
          ],
          beforeAfter: {
            beforeLabel: "完整中序：全部收集",
            afterLabel: "计数到 k：提前停止",
            sliderLabel: "拖动滑杆对比两种策略访问的节点",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"完整中序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"120\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">访问 6 个节点</text><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">1, 2, 3, 4, 5, 6</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">取下标 2 → 3，但后面 3 个白走了</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"提前停止\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"120\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">只访问 3 个节点</text><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">1, 2, 3 → 命中</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">count == k 立即返回</text></svg>"
          }
        },
        {
          id: "mode-stop",
          label: "停止时机：不同 k 的代价",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="停止时机">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-k1" tabindex="0">
    <rect x="80" y="64" width="600" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="89" text-anchor="middle" font-size="13" fill="var(--text-primary)">k = 1：访问 1 个节点（最左）即停</text>
  </g>
  <g data-hotspot="hs-k3" tabindex="0">
    <rect x="80" y="118" width="600" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="143" text-anchor="middle" font-size="13" fill="var(--text-primary)">k = 3：访问 3 个节点即停</text>
  </g>
  <g data-hotspot="hs-kmax" tabindex="0">
    <rect x="80" y="172" width="600" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="197" text-anchor="middle" font-size="13" fill="var(--text-primary)">k = n：退化为完整遍历，最坏 O(n)</text>
  </g>
  <g data-hotspot="hs-height" tabindex="0">
    <rect x="80" y="226" width="600" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="251" text-anchor="middle" font-size="13" fill="var(--text-primary)">先下到最左：额外 O(h)，平衡树只有 log n</text>
  </g>
  <g data-hotspot="hs-total" tabindex="0">
    <text x="380" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">总时间 = O(h + k)：h 是下沉成本，k 是计数成本</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-k1",
              title: "k = 1 最便宜",
              detail:
                "第 1 小就是最小值，位于最左节点；一路向左到底即可，访问 1 个节点就命中，在平衡树上只需 O(log n) 次移动，非常便宜。"
            },
            {
              id: "hs-k3",
              title: "k = 3 仍很快",
              detail:
                "命中前最多访问 3 个节点，加上下沉的高度；在 1 万个节点的平衡树上也只有十几次操作，远小于完整遍历。"
            },
            {
              id: "hs-kmax",
              title: "k = n 最坏",
              detail:
                "要找最大值时必须走完整棵树，提前终止帮不上忙；此时时间退化为 O(n)，和收集全部序列再取最后一个一样慢。"
            },
            {
              id: "hs-height",
              title: "树高的影响",
              detail:
                "先下到最左的代价是树高 h；平衡树 h = log n，斜树 h = n。因此同样的 k，在退化树上会慢很多，递归也更容易栈溢出，必要时改迭代。"
            },
            {
              id: "hs-total",
              title: "复杂度拆分",
              detail:
                "O(h + k) 把成本拆成两部分：下沉找起点 O(h)，之后逐个计数 O(k)。当 k 远小于 n 时，整体远优于 O(n) 的全遍历，k 接近 n 时两者相当。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "rank", label: "已确定排名" },
        { name: "target", label: "第 k 小" }
      ]
    },
    {
      id: "fig-stack-recursion",
      title: "递归 vs 迭代栈：同一中序的两种实现",
      instruction: "点击调用栈、返回、计数、答案与栈操作热点；切换“递归调用栈 / 显式栈”视角，比较两者的空间与终止方式。",
      caption: "两种写法访问顺序完全一致，区别在栈由语言管理还是自己管理。",
      svgModes: [
        {
          id: "mode-recursion",
          label: "递归调用栈：5 → 3 → 2 → 1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归调用栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">inorder 一路向左，调用栈逐渐加深</text>
  <g data-hotspot="hs-call" tabindex="0">
    <rect x="90" y="70" width="250" height="36" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="215" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">inorder(5)</text>
    <rect x="90" y="112" width="250" height="36" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="215" y="135" text-anchor="middle" font-size="13" fill="var(--text-primary)">inorder(3)</text>
    <rect x="90" y="154" width="250" height="36" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="215" y="177" text-anchor="middle" font-size="13" fill="var(--text-primary)">inorder(2)</text>
    <rect x="90" y="196" width="250" height="36" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="215" y="219" text-anchor="middle" font-size="13" fill="var(--text-primary)">inorder(1) · 栈顶</text>
  </g>
  <g data-hotspot="hs-return" tabindex="0">
    <rect x="380" y="70" width="300" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="530" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回：1 处理完回到 2</text>
  </g>
  <g data-hotspot="hs-count" tabindex="0">
    <rect x="380" y="128" width="300" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="530" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">count：1 → 2 → 3</text>
  </g>
  <g data-hotspot="hs-answer" tabindex="0">
    <rect x="380" y="186" width="300" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="530" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">answer = 3，逐层 return</text>
  </g>
  <g data-hotspot="hs-depth" tabindex="0">
    <rect x="90" y="270" width="590" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="385" y="293" text-anchor="middle" font-size="12" fill="var(--text-primary)">栈深 = 树高 h：平衡树 log n，斜树 n（可能栈溢出）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-call",
              title: "调用栈就是路径",
              detail:
                "inorder(5) 调 inorder(3) 再调 inorder(2)、inorder(1)，栈里恰好是从根到当前节点的路径；栈顶是最左节点，也就是下一个要访问的值，这条路径长度就是树高。"
            },
            {
              id: "hs-return",
              title: "返回顺序相反",
              detail:
                "节点 1 没有左孩子，访问后返回 2；后进先出保证最深的先完成。每次返回都意味着“左子树完成，轮到根”。"
            },
            {
              id: "hs-count",
              title: "计数发生在根",
              detail:
                "count 在左子树返回后加 1；节点 1、2、3 依次得到 1、2、3，第三个正好等于 k，于是记录答案，后面的节点不再访问，省下时间。"
            },
            {
              id: "hs-answer",
              title: "答案逐层上传",
              detail:
                "answer 是闭包变量，命中后每一层都检查它并 return；不需要把答案作为返回值一层层拼接，代码更短，但别忘了在递归后检查。"
            },
            {
              id: "hs-depth",
              title: "空间风险",
              detail:
                "递归空间等于树高；1 万节点的斜树会压 1 万层调用，可能栈溢出。这就是迭代栈版本存在的工程意义。"
            }
          ]
        },
        {
          id: "mode-iteration",
          label: "显式栈：压左链 → 弹栈 → 转右",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="显式栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">迭代中序：栈顶是下一个要访问的节点</text>
  <g data-hotspot="hs-push" tabindex="0">
    <rect x="80" y="72" width="240" height="150" rx="10" fill="none" stroke="var(--algo-active-border)" stroke-width="2"/>
    <rect x="88" y="180" width="224" height="32" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="200" y="201" text-anchor="middle" font-size="12" fill="var(--text-primary)">5</text>
    <rect x="88" y="146" width="224" height="32" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="200" y="167" text-anchor="middle" font-size="12" fill="var(--text-primary)">3</text>
    <rect x="88" y="112" width="224" height="32" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="200" y="133" text-anchor="middle" font-size="12" fill="var(--text-primary)">2</text>
    <rect x="88" y="78" width="224" height="32" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="200" y="99" text-anchor="middle" font-size="12" fill="var(--text-primary)">1（栈顶）</text>
  </g>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="360" y="72" width="320" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="520" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出 1：访问第 1 小</text>
  </g>
  <g data-hotspot="hs-dec" tabindex="0">
    <rect x="360" y="128" width="320" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="520" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">k 自减：3 → 2 → 1 → 0</text>
  </g>
  <g data-hotspot="hs-stop" tabindex="0">
    <rect x="360" y="184" width="320" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="520" y="212" text-anchor="middle" font-size="13" fill="var(--text-primary)">k == 0：返回栈顶值</text>
  </g>
  <g data-hotspot="hs-space" tabindex="0">
    <rect x="80" y="258" width="600" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="284" text-anchor="middle" font-size="12" fill="var(--text-primary)">显式栈同样 O(h)，但不占用调用栈，可规避深度限制</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-push",
              title: "压左链",
              detail:
                "内层 while 把当前节点及其左链全部压栈，栈顶是最左节点；这一步和递归的“一路向左调用”完全对应，只是栈由自己维护。"
            },
            {
              id: "hs-pop",
              title: "弹出即访问",
              detail:
                "弹出栈顶 1，它的左子树已空，所以它是最小值；访问后已访问序列变为 [1]，与递归版的第一个中序元素一致。"
            },
            {
              id: "hs-dec",
              title: "k 递减",
              detail:
                "每弹出一个节点 k 减 1；k 表示“还差几个”，从 3 减到 0 的过程正好对应第 1、2、3 小被依次确认，减到 0 即命中并返回答案。"
            },
            {
              id: "hs-stop",
              title: "k == 0 返回",
              detail:
                "k 减到 0 时直接返回当前节点值，不再压栈或转右；和递归版 answer 命中后的提前返回语义完全相同，只是用 return 退出循环。"
            },
            {
              id: "hs-space",
              title: "空间仍然是 O(h)",
              detail:
                "显式栈最多保存一条路径，空间 O(h)；它不消耗语言调用栈，在斜树上更安全。时间同样是 O(h + k)，只是常数略大。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "stack", label: "栈中祖先" },
        { name: "visited", label: "已访问升序" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-inorder-count",
      title: "主解法：中序计数，命中即停",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示递归中序：先一路向左，访问节点时 count 加 1 并在节点上显示“第几小”徽章；count 等于 k 时记录答案并逐层返回。动画同时显示已访问排名与剩余未访问节点，突出提前终止。",
      presets: [
        { label: "常规：k = 3", value: "5,3,6,2,4,null,null,1 | k=3", explanation: "命中 3 后还剩 3 个节点不访问。" },
        { label: "边界：k = 1", value: "3,2,null,1 | k=1", explanation: "最小值在最左，访问 1 个节点即命中。" },
        { label: "反直觉：k = 6（最大）", value: "5,3,6,2,4,null,null,1 | k=6", explanation: "k 等于节点数，必须完整中序，最坏情况。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | k=数字”，例如：5,3,6,2,4,null,null,1 | k=3",
        placeholder: "例如: 5,3,6,2,4,null,null,1 | k=3",
        example: "5,3,6,2,4,null,null,1 | k=3",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}，1 ≤ k ≤ 节点数；空串、缺 k、非法字符、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "计数器初始为 0。",
          "3": "答案先为空。",
          "4": "中序递归函数。",
          "6": "空节点或已命中就返回。",
          "8": "先左子树。",
          "9": "左子树里可能已命中。",
          "11": "访问根，计数加一。",
          "12": "达到 k。",
          "13": "记录答案。",
          "14": "提前返回。",
          "15": "否则右子树。",
          "16": "从根开始。",
          "17": "返回答案。"
        },
        js: {
          "2": "count 初始 0。",
          "3": "answer 初始 null。",
          "4": "中序函数。",
          "5": "空节点或已命中返回。",
          "6": "先左。",
          "8": "计数。",
          "9": "达到 k。",
          "10": "记录答案。",
          "11": "提前返回。",
          "13": "右子树。",
          "16": "返回答案。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：中序访问顺序递增，count 等于已访问节点数，也就是当前值的排名。",
      quizPromptCount: 1,
      ariaLabel: "BST 第 K 小动画舞台：树节点显示排名徽章，计数到 k 时高亮答案并停止。"
    },
    {
      id: "scene-contrast-iterative",
      title: "对照：显式栈模拟中序",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景用栈容器演示迭代写法：先把左链压到底，弹出栈顶访问，k 减 1，再转向右孩子。它和递归版访问顺序完全相同，但栈由自己管理，可以避免调用栈过深。",
      presets: [
        { label: "常规：k = 3", value: "5,3,6,2,4,null,null,1 | k=3", explanation: "压入 4 个节点，弹出 3 个后命中。" },
        { label: "边界：k = 1", value: "3,2,null,1 | k=1", explanation: "左链压到底，弹出最小值即命中。" },
        { label: "反直觉：右斜链 k = 3", value: "1,null,2,null,3 | k=3", explanation: "每轮只压一个节点，栈始终很浅。" }
      ],
      inputHint: {
        hint: "输入“层序数组 | k=数字”，例如：5,3,6 | k=2",
        placeholder: "例如: 5,3,6 | k=2",
        example: "5,3,6 | k=2",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}，1 ≤ k ≤ 节点数；空串、缺 k、非法字符、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空栈。",
          "3": "从根开始。",
          "4": "循环直到命中。",
          "6": "压栈。",
          "7": "一路向左。",
          "8": "弹出栈顶。",
          "9": "k 减一。",
          "10": "k 为零说明命中。",
          "11": "返回答案。",
          "12": "转向右子树。"
        },
        js: {
          "2": "空栈。",
          "3": "node 从根开始。",
          "4": "无限循环，靠 return 结束。",
          "6": "压栈。",
          "7": "向左。",
          "9": "弹出。",
          "10": "k 递减。",
          "11": "命中返回。",
          "12": "转向右。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：栈中保存尚未访问根的祖先链，弹出顺序就是升序序列。",
      quizPromptCount: 1,
      ariaLabel: "迭代中序动画舞台：栈容器逐帧压入与弹出，已访问序列保持升序。"
    }
  ],

  pitfalls: [
    {
      title: "用前序/层序遍历，顺序全错",
      badHtml: "<p>错误做法：按前序访问并计数。</p>",
      goodHtml: "<p>正确做法：中序（左 → 根 → 右）才是有序的。</p>",
      badCode: "def walk(node):\n    count += 1\n    if count == k: return node.val\n    walk(node.left)\n    walk(node.right)",
      goodCode: "def walk(node):\n    walk(node.left)\n    count += 1\n    if count == k: return node.val\n    walk(node.right)",
      why: "只有中序在 BST 上得到升序序列；前序会先访问根，排名没有意义。"
    },
    {
      title: "命中后没有提前返回",
      badHtml: "<p>错误做法：记录答案后继续遍历整棵树。</p>",
      goodHtml: "<p>正确做法：命中后立刻 return，并让上层也检查后返回。</p>",
      badCode: "if count == k:\n    answer = node.val\nwalk(node.right)  # 又继续了",
      goodCode: "if count == k:\n    answer = node.val\n    return\nif answer is not None:\n    return\nwalk(node.right)",
      why: "不提前返回会浪费 O(n-k) 的工作，k 很小时优势全部消失。"
    },
    {
      title: "k 从 0 开始或先减后判",
      badHtml: "<p>错误做法：把 k 当数组下标，或先 k -= 1 再判断 count == k。</p>",
      goodHtml: "<p>正确做法：k 从 1 开始，count 加到 k 时命中；迭代版每弹出一个减 1，减到 0 命中。</p>",
      badCode: "k = 3\n# 误以为第 3 小对应下标 3\nreturn arr[k]",
      goodCode: "count += 1\nif count == k:\n    return node.val",
      why: "第 k 小对应排名 k（从 1 起），数组下标才是 k-1；混用会差一。"
    }
  ],

  interview: [
    {
      question: "如果树会频繁插入、删除，并多次查询第 k 小，怎么做到 O(log n)？",
      answer:
        "在每个节点维护子树节点数 size。查询时比较 k 与左子树 size：k <= leftSize 就去左子树；k == leftSize + 1 就是当前节点；否则 k -= leftSize + 1 去右子树。插入/删除时沿路径更新 size，平衡 BST 上两次操作都是 O(log n)。",
      followUp: "如果树不平衡，最坏会怎样？"
    },
    {
      question: "递归和迭代版本如何选择？",
      answer:
        "两者时间 O(h+k)、空间 O(h)。递归代码短、可读性好；迭代把栈放在堆上，不受语言调用栈限制，链状树更安全。工程上若树可能退化成链，优先迭代；若保证平衡，递归足够。",
      followUp: "Morris 遍历能进一步省空间吗？"
    },
    {
      question: "如何改成求第 k 大？",
      answer:
        "把中序改成“右 → 根 → 左”的逆中序，计数到 k 即可；或者先求节点数 n，再求第 n-k+1 小。前者不用事先知道 n，还能同样提前终止。",
      followUp: "重复值存在时“第 k 大”如何定义？"
    }
  ],

  quiz: [
    {
      question: "BST 的哪种遍历得到升序序列？",
      options: ["中序", "前序", "层序"],
      answerIndex: 0,
      explanation: "左 → 根 → 右，左子树更小、右子树更大，所以整体升序。"
    },
    {
      question: "命中第 k 小后为什么可以停止？",
      options: ["后续节点都更大，不影响答案", "队列已经为空", "树已经平衡"],
      answerIndex: 0,
      explanation: "第 k 小已确定，其余元素排名都更大。"
    },
    {
      question: "k 最大（等于 n）时复杂度是？",
      options: ["O(n)", "O(log n)", "O(1)"],
      answerIndex: 0,
      explanation: "必须访问整棵树，提前终止没有省下任何节点。"
    },
    {
      question: "迭代写法中 k 在什么时候减 1？",
      options: ["每次弹出栈顶后", "每次压栈时", "循环开始时"],
      answerIndex: 0,
      explanation: "弹出即访问一个升序元素，所以每弹一次 k 减 1，减到 0 命中。"
    }
  ],

  relatedProblems: [
    { id: "lc0098", reason: "先验证 BST 合法性，第 k 小的中序前提才成立。" },
    { id: "lc0108", reason: "有序数组建 BST 的结果，中序回读正好是原始数组。" },
    { id: "lc0199", reason: "同为 BFS/遍历类树题，可对比层序与中序的不同用途。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
