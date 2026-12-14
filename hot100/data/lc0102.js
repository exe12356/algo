/* ==========================================================================
   hot100/data/lc0102.js — LeetCode 102：二叉树的层序遍历（中等，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 31;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/** 层序数组 → 二叉树；空串、非法字符、超长、结构错误都返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入层序数组，例如：3,9,20,null,null,15,7" };
    }
    let values;
    if (Array.isArray(raw)) {
      values = raw.slice();
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请输入层序数组，例如：3,9,20,null,null,15,7" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置。` };
      }
      const body = text.replace(/^\[/, "").replace(/\]$/, "").replace(/，/g, ",");
      const parts = body.split(",");
      values = [];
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
    for (const value of values) {
      if (value === null) continue;
      if (!Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `节点值 ${value} 必须是 ${MIN_VALUE}~${MAX_VALUE} 的整数或 null。` };
      }
    }
    return buildTree(values);
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：3,9,20,null,null,15,7" };
  }
}

/** 按 LeetCode 层序规则建树：null 占位，队列中节点依次领取左右孩子。 */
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
  return { ok: true, data: { root, values: values.slice(), count: nextId } };
}

/** 把树摊平成 tree 渲染器载荷：stateOf / badgeOf 由每一帧决定。 */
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
      badge: opts.badgeOf ? opts.badgeOf(node, item.depth) : "层" + item.depth
    });
    stack.push({ node: node.right, parentId: node.id, side: "right", depth: item.depth + 1 });
    stack.push({ node: node.left, parentId: node.id, side: "left", depth: item.depth + 1 });
  }
  return { type: "tree", nodes, sidePanel: opts.sidePanel || [] };
}

/** 主场景：标准 BFS，用 size 锁定每一层的节点数。 */
function traceGenerateSteps(data) {
  const root = data.root;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const queue = [root];
  const queued = new Set([root.id]);
  const visited = new Set();
  const result = [];
  let currentId = null;
  let quizPlaced = false;

  const sidePanel = (level, depth) => [
    { title: "队列（front → rear）", items: queue.length ? queue.map((n) => String(n.val)) : ["（空）"] },
    { title: `第 ${depth} 层已收集`, items: level.length ? level.map(String) : ["（尚未收集）"] },
    { title: "已完成层", items: result.length ? result.map((layer) => "[" + layer.join(",") + "]") : ["（无）"] }
  ];

  const visual = (level, depth) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (node.id === currentId) return "active";
        if (visited.has(node.id)) return "done";
        if (queued.has(node.id)) return "swap";
        return "idle";
      },
      badgeOf: (node, d) => "层" + d,
      sidePanel: sidePanel(level, depth)
    });

  push({
    title: "初始化：根节点入队",
    description: `树共 ${data.count} 个节点；把根节点 ${root.val} 放进队列，准备从第 0 层开始逐层处理。`,
    codeLines: { py: [4, 5], js: [3, 4] },
    variables: [
      { name: "队列", value: `[${root.val}]`, changed: true },
      { name: "已完成层", value: "[]", changed: true }
    ],
    visual: visual([], 0),
    invariant: "不变量：队列中节点按层号从小到大、同层从左到右排列。",
    annotation: "BFS 的起点：先入根"
  });

  let depth = 0;
  while (queue.length > 0 && steps.length < MAX_STEPS) {
    const size = queue.length;
    const level = [];
    push({
      title: `第 ${depth} 层开始：队列里有 ${size} 个节点`,
      description: `进入第 ${depth} 层：此刻队列长度是 ${size}，队列内容为 [${queue.map((n) => n.val).join(", ")}]；这一次循环只处理这 ${size} 个节点，新入队的孩子留到下一层。`,
      codeLines: { py: [6, 7, 8], js: [5, 6, 7] },
      variables: [
        { name: "层号", value: String(depth), changed: true },
        { name: "本层大小 size", value: String(size), changed: true },
        { name: "队列", value: `[${queue.map((n) => n.val).join(", ")}]`, changed: false }
      ],
      visual: visual(level, depth),
      invariant: `不变量：锁定 size = ${size} 后，本层恰好弹出 ${size} 次，不会把下一层混进来。`,
      annotation: `size 锁定第 ${depth} 层`
    });

    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      queued.delete(node.id);
      visited.add(node.id);
      currentId = node.id;
      level.push(node.val);
      const popFrame = {
        title: `弹出节点 ${node.val}（第 ${depth} 层第 ${i + 1} 个）`,
        description: `从队头弹出节点 ${node.val}，写入第 ${depth} 层的结果；此时本层已收集 [${level.join(", ")}]，队列剩下 ${queue.length} 个节点。`,
        codeLines: { py: [9, 10], js: [8, 9, 10] },
        variables: [
          { name: "弹出节点", value: String(node.val), changed: true },
          { name: "第 " + depth + " 层", value: `[${level.join(", ")}]`, changed: true },
          { name: "队列长度", value: String(queue.length), changed: true }
        ],
        visual: visual(level, depth),
        invariant: "不变量：已弹出的节点都属于同一层，它们的孩子排在队尾。",
        why: `第 ${depth} 层还剩 ${size - i - 1} 个节点没有弹出，所以还不能结束本层。`
      };
      if (!quizPlaced && depth >= 1) {
        quizPlaced = true;
        popFrame.quizPrompt = {
          question: `弹出节点 ${node.val} 后，它的左右孩子应该进入哪一层？`,
          options: [`第 ${depth + 1} 层，排在队尾`, `第 ${depth} 层，排在队头`, "不进入队列"],
          answerIndex: 0,
          explanation: "孩子是下一层的节点，按左后右的顺序排到队尾，正好被下一轮的 size 锁定。"
        };
      }
      push(popFrame);

      if (node.left) {
        queue.push(node.left);
        queued.add(node.left.id);
        push({
          title: `左孩子 ${node.left.val} 入队`,
          description: `节点 ${node.val} 有左孩子 ${node.left.val}，把它排到队尾；队列变成 [${queue.map((n) => n.val).join(", ")}]。`,
          codeLines: { py: [11, 12], js: [11] },
          variables: [
            { name: "入队节点", value: String(node.left.val), changed: true },
            { name: "队列", value: `[${queue.map((n) => n.val).join(", ")}]`, changed: true }
          ],
          visual: visual(level, depth),
          invariant: "不变量：孩子总排在当前层剩余节点之后。"
        });
      } else {
        push({
          title: `节点 ${node.val} 没有左孩子`,
          description: `检查节点 ${node.val} 的左指针为空，跳过入队；队列保持 ${queue.length} 个节点。`,
          codeLines: { py: [11], js: [11] },
          variables: [{ name: "左孩子", value: "null", changed: false }],
          visual: visual(level, depth),
          invariant: "不变量：空孩子不入队，队列里只有真实节点。"
        });
      }

      if (node.right) {
        queue.push(node.right);
        queued.add(node.right.id);
        push({
          title: `右孩子 ${node.right.val} 入队`,
          description: `节点 ${node.val} 有右孩子 ${node.right.val}，把它排到队尾；队列变成 [${queue.map((n) => n.val).join(", ")}]。`,
          codeLines: { py: [13, 14], js: [12] },
          variables: [
            { name: "入队节点", value: String(node.right.val), changed: true },
            { name: "队列", value: `[${queue.map((n) => n.val).join(", ")}]`, changed: true }
          ],
          visual: visual(level, depth),
          invariant: "不变量：左孩子先入队、右孩子后入队，保证同层从左到右。"
        });
      } else {
        push({
          title: `节点 ${node.val} 没有右孩子`,
          description: `检查节点 ${node.val} 的右指针为空，跳过入队；队列保持 ${queue.length} 个节点。`,
          codeLines: { py: [13], js: [12] },
          variables: [{ name: "右孩子", value: "null", changed: false }],
          visual: visual(level, depth),
          invariant: "不变量：空孩子不入队，队列里只有真实节点。"
        });
      }
      currentId = null;
    }

    result.push(level);
    push({
      title: `第 ${depth} 层完成：结果加入 [${level.join(", ")}]`,
      description: `第 ${depth} 层全部弹出完毕，本层结果是 [${level.join(", ")}]；已完成 ${result.length} 层，队列里还有 ${queue.length} 个下一层节点。`,
      codeLines: { py: [15], js: [14] },
      variables: [
        { name: "已完成层", value: `[${result.map((layer) => "[" + layer.join(",") + "]").join(", ")}]`, changed: true },
        { name: "队列长度", value: String(queue.length), changed: true }
      ],
      visual: visual([], depth),
      invariant: "不变量：result 中每一层的长度之和等于已经弹出的节点数。",
      annotation: `第 ${depth} 层归档`
    });

    push({
      title: queue.length > 0 ? `检查队列：${queue.length} 个节点，进入第 ${depth + 1} 层` : "检查队列：为空，遍历结束",
      description:
        queue.length > 0
          ? `队列不为空，里面是 [${queue.map((n) => n.val).join(", ")}]，它们恰好组成第 ${depth + 1} 层，循环继续。`
          : `队列已经为空，说明第 ${depth} 层是最后一层，循环结束，准备返回结果。`,
      codeLines: { py: [6], js: [5] },
      variables: [{ name: "队列长度", value: String(queue.length), changed: true }],
      visual: visual([], depth),
      invariant: "不变量：队列为空当且仅当所有节点都已弹出。"
    });
    depth += 1;
  }

  push({
    title: `返回结果：共 ${result.length} 层`,
    description: `最终结果 ${JSON.stringify(result)}：一共 ${result.length} 层、${visited.size} 个节点；每层内部保持从左到右的顺序。`,
    codeLines: { py: [16], js: [16] },
    variables: [
      { name: "结果", value: JSON.stringify(result), changed: true },
      { name: "总层数", value: String(result.length), changed: true }
    ],
    visual: visual([], depth),
    invariant: "终止：队列为空，所有节点都恰好出现在某一层一次。",
    annotation: "按层分组的答案"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点入队一次、出队一次，时间 O(${visited.size})；队列最多同时保存一层节点，空间 O(最宽一层)。`,
    codeLines: { py: [16], js: [17] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(最宽一层)", changed: false }
    ],
    visual: visual([], depth),
    invariant: "总结：BFS 用队列保序，用 size 分层。"
  });

  return steps;
}

/** 对照场景：双数组滚动，一层一个数组，不依赖 size。 */
function contrastGenerateSteps(data) {
  const root = data.root;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const result = [];
  let current = [root];
  let depth = 0;
  let activeNode = null;
  let quizPlaced = false;

  const visual = (current, next) => ({
    type: "stack-queue",
    containers: [
      {
        title: "当前层 current",
        kind: "queue",
        items: current.map((n) => ({ value: n.val, state: n === activeNode ? "active" : "idle" })),
        capacity: Math.max(1, current.length)
      },
      {
        title: "下一层 next",
        kind: "queue",
        items: next.map((n) => ({ value: n.val, state: "swap" })),
        capacity: Math.max(1, next.length)
      }
    ]
  });

  push({
    title: "初始化：current = [根]",
    description: `根节点 ${root.val} 放进 current 数组；每一轮把 current 全部读完，孩子写进 next，再把 next 变成新的 current。`,
    codeLines: { py: [4, 5], js: [3, 4] },
    variables: [
      { name: "current", value: `[${root.val}]`, changed: true },
      { name: "next", value: "[]", changed: true }
    ],
    visual: visual(current, []),
    invariant: "不变量：current 恰好是当前这一层的全部节点。",
    annotation: "两个数组交替滚动"
  });

  while (current.length > 0 && steps.length < MAX_STEPS) {
    const next = [];
    const level = [];
    push({
      title: `第 ${depth} 层开始：current 有 ${current.length} 个节点`,
      description: `current = [${current.map((n) => n.val).join(", ")}]，共 ${current.length} 个；一个一个读取，读到的孩子全部写进 next。`,
      codeLines: { py: [6, 7, 8], js: [5, 6, 7] },
      variables: [
        { name: "层号", value: String(depth), changed: true },
        { name: "current", value: `[${current.map((n) => n.val).join(", ")}]`, changed: false },
        { name: "next", value: "[]", changed: true }
      ],
      visual: visual(current, next),
      invariant: "不变量：next 只装下一层节点，不会混入当前层。"
    });

    for (const node of current) {
      activeNode = node;
      level.push(node.val);
      const recordFrame = {
        title: `读取节点 ${node.val}，写入本层`,
        description: `节点 ${node.val} 属于第 ${depth} 层，追加到 level；本层目前是 [${level.join(", ")}]。`,
        codeLines: { py: [9, 10], js: [8, 9] },
        variables: [
          { name: "当前节点", value: String(node.val), changed: true },
          { name: "level", value: `[${level.join(", ")}]`, changed: true }
        ],
        visual: visual(current, next),
        invariant: "不变量：level 是 current 中已读部分的值。"
      };
      if (!quizPlaced && depth >= 1) {
        quizPlaced = true;
        recordFrame.quizPrompt = {
          question: "双数组写法里，为什么不需要 size 变量？",
          options: ["因为 for 循环只遍历 current 的固定快照", "因为 next 一定为空", "因为队列会自动排序"],
          answerIndex: 0,
          explanation: "current 是本层的快照，遍历它时新节点只写进 next，不会影响本轮循环次数。"
        };
      }
      push(recordFrame);

      if (node.left) {
        next.push(node.left);
        push({
          title: `左孩子 ${node.left.val} 写入 next`,
          description: `节点 ${node.val} 的左孩子 ${node.left.val} 追加到 next，next 变成 [${next.map((n) => n.val).join(", ")}]。`,
          codeLines: { py: [11, 12], js: [10] },
          variables: [{ name: "next", value: `[${next.map((n) => n.val).join(", ")}]`, changed: true }],
          visual: visual(current, next),
          invariant: "不变量：next 中的节点全部属于第 " + (depth + 1) + " 层。"
        });
      } else {
        push({
          title: `节点 ${node.val} 没有左孩子`,
          description: `节点 ${node.val} 的左指针为空，next 保持 ${next.length} 个节点。`,
          codeLines: { py: [11], js: [10] },
          variables: [{ name: "左孩子", value: "null", changed: false }],
          visual: visual(current, next),
          invariant: "不变量：空孩子不写入 next。"
        });
      }

      if (node.right) {
        next.push(node.right);
        push({
          title: `右孩子 ${node.right.val} 写入 next`,
          description: `节点 ${node.val} 的右孩子 ${node.right.val} 追加到 next，next 变成 [${next.map((n) => n.val).join(", ")}]。`,
          codeLines: { py: [13, 14], js: [11] },
          variables: [{ name: "next", value: `[${next.map((n) => n.val).join(", ")}]`, changed: true }],
          visual: visual(current, next),
          invariant: "不变量：next 中的节点全部属于第 " + (depth + 1) + " 层。"
        });
      } else {
        push({
          title: `节点 ${node.val} 没有右孩子`,
          description: `节点 ${node.val} 的右指针为空，next 保持 ${next.length} 个节点。`,
          codeLines: { py: [13], js: [11] },
          variables: [{ name: "右孩子", value: "null", changed: false }],
          visual: visual(current, next),
          invariant: "不变量：空孩子不写入 next。"
        });
      }
    }
    activeNode = null;

    result.push(level);
    push({
      title: `第 ${depth} 层归档，current 换成 next`,
      description: `本层结果 [${level.join(", ")}] 写入 result；current = next = [${next.map((n) => n.val).join(", ") || "空"}]，准备进入第 ${depth + 1} 层。`,
      codeLines: { py: [15, 16], js: [13, 14] },
      variables: [
        { name: "已完成层", value: String(result.length), changed: true },
        { name: "新的 current", value: `[${next.map((n) => n.val).join(", ")}]`, changed: true }
      ],
      visual: visual(next, []),
      invariant: "不变量：旧的 current 全部读完，新的 current 恰好是下一层。"
    });
    current = next;
    depth += 1;
  }

  push({
    title: `返回结果：共 ${result.length} 层`,
    description: `最终 ${JSON.stringify(result)}；双数组写法没有 size 变量，靠“读旧数组、写新数组”天然分层。`,
    codeLines: { py: [17], js: [16] },
    variables: [
      { name: "结果", value: JSON.stringify(result), changed: true },
      { name: "总层数", value: String(result.length), changed: true }
    ],
    visual: visual([], []),
    invariant: "终止：current 为空，所有层都已归档。",
    annotation: "两数组滚动完成"
  });

  return steps;
}

const TRACE_CODE_PY = `def level_order(root):
    if not root:
        return []
    result = []
    queue = [root]
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.pop(0)
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)
    return result`;

const TRACE_CODE_JS = `function levelOrder(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];
  while (queue.length > 0) {
    const level = [];
    const size = queue.length;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);
  }
  return result;
}`;

const CONTRAST_CODE_PY = `def level_order_two_lists(root):
    if not root:
        return []
    result = []
    current = [root]
    while current:
        level = []
        next_level = []
        for node in current:
            level.append(node.val)
            if node.left:
                next_level.append(node.left)
            if node.right:
                next_level.append(node.right)
        result.append(level)
        current = next_level
    return result`;

const CONTRAST_CODE_JS = `function levelOrderTwoLists(root) {
  if (!root) return [];
  const result = [];
  let current = [root];
  while (current.length > 0) {
    const level = [];
    const next = [];
    for (const node of current) {
      level.push(node.val);
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    result.push(level);
    current = next;
  }
  return result;
}`;

const PROBLEM_DATA = {
  id: "lc0102",
  number: 102,
  order: 41,
  title: "二叉树的层序遍历",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["按层输出", "队列层边界", "BFS 波纹", "层号拖动"],
  tags: ["二叉树", "BFS", "队列"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0102",
  hrefHot: "problem.html?id=lc0102",
  dataFile: "hot100/data/lc0102.js",
  oneLiner: "用队列保序、用本层节点数锁边界，一次 BFS 就把树按层切成二维数组。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，请按“从上到下、每层从左到右”的顺序，把每一层的节点值分别收集成一个数组，最后返回二维数组。</p><p>注意结果不是简单的一维遍历：第 0 层只有一个根，第 1 层是根的左右孩子，第 2 层是第 1 层所有孩子的孩子。同一层里必须严格从左到右，不能因为队列顺序而颠倒。</p><p>最自然的做法是广度优先搜索（BFS）：队列天然先进先出，只要在每一轮开始时记住“本层有多少个节点”，就只弹出这一批，新入队的孩子留给下一轮。</p>",
    examples: [
      {
        input: "root = [3,9,20,null,null,15,7]",
        output: "[[3],[9,20],[15,7]]",
        explanation:
          "第 0 层是 3；弹出 3 后把 9、20 入队，第 1 层是 9、20；弹出 9 没有孩子，弹出 20 时把 15、7 入队，第 2 层是 15、7。"
      },
      {
        input: "root = [1,2,3,4,5,6,7]",
        output: "[[1],[2,3],[4,5,6,7]]",
        explanation:
          "完全二叉树：每层节点数依次是 1、2、4；队列在每层开始时的长度正好等于该层节点数，所以 size 锁定的技巧在这里最直观。"
      },
      {
        input: "root = [1,2,null,3]",
        output: "[[1],[2],[3]]",
        explanation:
          "左斜链：每一层只有一个节点。队列长度始终是 1，说明层数不等于节点数的平方根，必须逐层处理。"
      }
    ],
    constraints: [
      "树中节点数目在 0~2000 之间：节点可能很多，递归深度可能达到 2000，所以迭代 BFS 更稳妥。",
      "-1000 <= Node.val <= 1000：值可能重复甚至为负数，分层只依赖结构，不需要比较值。",
      "空树要返回空数组 []：入口必须先判断 root 是否为空，否则访问 root.val 会崩溃。",
      "同一层必须从左到右：入队顺序必须是先左孩子、后右孩子。",
      "返回值是二维数组：不能把全部节点摊平成一维，层内顺序与层间顺序都要保持。"
    ],
    terms: [
      "BFS：广度优先搜索，按距离起点的层数一圈一圈扩展。",
      "队列 queue：先进先出，保证先遇到的节点先处理。",
      "层边界：本轮开始时队列的长度 size，表示这一层有多少个节点。",
      "层序数组：用 null 占位表示空孩子的数组，可以唯一还原出一棵二叉树。"
    ]
  },

  hints: [
    "识别题型：题目要“按层输出”，而不是前中后序；看到层、最短、一圈一圈扩散这类词，第一反应就是 BFS。",
    "找不变量：队列中的节点永远按层号从小到大排列，同一层的节点连续排在队头；只要在每轮开始时锁定 size，就能把一层整整齐齐地切下来。",
    "选数据结构：队列（Python 用 collections.deque，JS 用数组 shift 或自己维护头指针）；每一层再准备一个临时数组 level。"
  ],

  analogyHtml:
    "<p>生活类比：一栋大楼的快递分拣中心按楼层收件。工作人员面前有一条传送带（队列），快递按楼层从低到高排队。每一轮开始时先数一数“这一层有多少件”（size），然后只处理这么多件：每件的收件人地址里如果还写着“楼上还有两个孩子”，就把它们放到传送带末尾。数完这一批，就换下一层。</p><p>如果不数这一批的数量，就会把下一层的快递混进当前层的清单里，最后层号全部错位。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每层都从根重新搜索</div><div class=\"compare-body\"><ul><li>对第 d 层，先 DFS 整棵树找所有深度为 d 的节点：每层 O(n)，共 h 层。</li><li>总时间 O(n·h)，链状树退化成 O(n²)。</li></ul><div class=\"compare-highlight\">冗余来源：每一层都重复走上一层的路径，深度信息没有复用。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一次 BFS + size 分层</div><div class=\"compare-body\"><ul><li>每个节点只入队、出队各一次，边处理边把孩子接到队尾。</li><li>时间 O(n)，队列空间 O(最宽一层)，链状树只需 O(1) 队列。</li></ul><div class=\"compare-highlight\">优化依据：队列的顺序天然就是层序，size 又免费给出了层边界。</div></div></div>",

  insightHtml:
    "<p>状态定义：queue 保存“已经发现、但还没展开”的节点；每一轮开始时 size = queue.length 就是当前层的全部节点数。</p><p>转移：弹出队头节点，把它的值写进 level；若左孩子存在就入队，右孩子同理。执行 size 次后，queue 里剩下的恰好全是下一层。</p><p>为什么正确：BFS 按距离扩展，入队顺序保证层号单调不减；同一层节点在队列中连续，所以锁定 size 就切出了完整的一层。层内先左后右，最终结果自然是从左到右。</p>",

  proofHtml:
    "<p>初始化：根节点入队，第 0 层开始时 size = 1，恰好是根这一层的节点数。</p><p>保持：假设第 d 层开始时队列前 size 个节点正好是第 d 层。循环弹出这 size 个节点，每个节点只会把自己的孩子（第 d+1 层）放到队尾；弹出的顺序是先左后右，所以第 d 层结果从左到右。循环结束后，队列前部正好是第 d+1 层的全部节点，数量记为新的 size。</p><p>终止：队列为空时没有任何未展开节点，所有层都已写入 result；层数有限，循环必然结束。</p>",

  walkthroughHtml:
    "<ol><li>初始：queue = [3]，result = []。</li><li>第 0 层：size = 1；弹出 3，level = [3]；9、20 入队，queue = [9,20]；result = [[3]]。</li><li>第 1 层：size = 2；弹出 9（无孩子），弹出 20（15、7 入队）；level = [9,20]；queue = [15,7]；result = [[3],[9,20]]。</li><li>第 2 层：size = 2；弹出 15、7，都没有孩子；level = [15,7]；queue = []；result = [[3],[9,20],[15,7]]。</li><li>队列为空，循环结束，返回三层结果。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(w)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个节点恰好入队一次、出队一次，入队出队都是 O(1)（用 deque 或头指针），所以总时间 O(n)。空间由队列决定：最坏是满二叉树最后一层，约 n/2 个节点，即 O(w)，w 为最大层宽；链状树队列只有 1 个元素。结果数组本身需要 O(n)，属于输出空间，不计入额外空间。",
    prerequisites: ["二叉树节点结构", "队列先进先出", "能按层切开循环"],
    signals: ["按层返回", "二维数组", "BFS", "层边界"]
  },

  figures: [
    {
      id: "fig-queue-layers",
      title: "队列与层边界：size 是怎么切开一层的",
      instruction: "点击队头、层边界、队尾、入队与出队顺序五个热点；切换“队列快照 / 分层结果”视角，理解为什么要先锁定 size。",
      caption: "队列保证顺序，size 保证分层：两者缺一不可。",
      svgModes: [
        {
          id: "mode-queue",
          label: "队列快照：处理第 1 层时",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 队列快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">队列 [9, 20] 的下一批孩子正在入队：15、7</text>
  <g data-hotspot="hs-head" tabindex="0">
    <rect x="60" y="86" width="84" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="102" y="116" text-anchor="middle" font-size="17" fill="var(--text-primary)">9</text>
    <text x="102" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">队头 · 先弹出</text>
  </g>
  <g data-hotspot="hs-boundary" tabindex="0">
    <line x1="150" y1="72" x2="150" y2="146" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="150" y="64" text-anchor="middle" font-size="12" fill="var(--accent)">size = 2 的边界</text>
  </g>
  <g data-hotspot="hs-next" tabindex="0">
    <rect x="160" y="86" width="84" height="48" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="202" y="116" text-anchor="middle" font-size="17" fill="var(--text-primary)">20</text>
  </g>
  <g data-hotspot="hs-children" tabindex="0">
    <rect x="300" y="86" width="84" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="342" y="116" text-anchor="middle" font-size="17" fill="var(--text-primary)">15</text>
    <rect x="400" y="86" width="84" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="442" y="116" text-anchor="middle" font-size="17" fill="var(--text-primary)">7</text>
    <text x="392" y="156" text-anchor="middle" font-size="12" fill="var(--text-secondary)">20 的孩子，排在队尾</text>
  </g>
  <g data-hotspot="hs-out" tabindex="0">
    <rect x="80" y="210" width="600" height="88" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="240" text-anchor="middle" font-size="13" fill="var(--text-primary)">出队顺序：3 → 9 → 20 → 15 → 7</text>
    <text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">按层切分：[[3], [9,20], [15,7]]</text>
    <text x="380" y="288" text-anchor="middle" font-size="11" fill="var(--text-muted)">出队是一维的，层号要靠 size 记录</text>
  </g>
  <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-secondary)">队列只保证顺序，不保证分层；size 才是层的边界</text>
</svg>`,
          hotspots: [
            {
              id: "hs-head",
              title: "队头：最早发现、最早展开",
              detail:
                "队头是 9，它是第 1 层第一个节点；先进先出保证它一定比同层的 20 先弹出，也比下一层的 15、7 先弹出，所以出队顺序天然就是层序。"
            },
            {
              id: "hs-boundary",
              title: "层边界：size = 2",
              detail:
                "第 1 层开始时队列长度是 2，循环只弹出 2 次；就算期间又入队了 15、7，也不会被本轮误处理，这就是 size 锁边界的意义。"
            },
            {
              id: "hs-next",
              title: "同层第二个节点 20",
              detail:
                "20 紧跟在 9 后面，说明同层节点在队列中是连续的；这正是 size 能切开一层的结构保证，换成栈就会打乱顺序。"
            },
            {
              id: "hs-children",
              title: "孩子排到队尾",
              detail:
                "20 的左孩子 15、右孩子 7 依次入队，排在所有第 1 层节点之后；先左后右的顺序保证下一层从左边开始弹出，不会出现同层颠倒的情况。"
            },
            {
              id: "hs-out",
              title: "出队顺序与分层结果",
              detail:
                "出队序列 3、9、20、15、7 本身是一维的；必须用每次循环的 size 记录切分点，才能还原出 [[3],[9,20],[15,7]] 这个二维答案，层号并不是节点值自带的。"
            }
          ]
        },
        {
          id: "mode-layers",
          label: "分层结果：每层一行",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分层结果">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">root = [3,9,20,null,null,15,7] 的层序结果</text>
  <g data-hotspot="hs-l0" tabindex="0">
    <rect x="80" y="70" width="600" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="110" y="98" font-size="13" fill="var(--text-primary)">第 0 层</text>
    <text x="380" y="98" text-anchor="middle" font-size="15" fill="var(--text-primary)">[3]</text>
    <text x="650" y="98" text-anchor="end" font-size="12" fill="var(--text-secondary)">size = 1</text>
  </g>
  <g data-hotspot="hs-l1" tabindex="0">
    <rect x="80" y="130" width="600" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="110" y="158" font-size="13" fill="var(--text-primary)">第 1 层</text>
    <text x="380" y="158" text-anchor="middle" font-size="15" fill="var(--text-primary)">[9, 20]</text>
    <text x="650" y="158" text-anchor="end" font-size="12" fill="var(--text-secondary)">size = 2</text>
  </g>
  <g data-hotspot="hs-l2" tabindex="0">
    <rect x="80" y="190" width="600" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="110" y="218" font-size="13" fill="var(--text-primary)">第 2 层</text>
    <text x="380" y="218" text-anchor="middle" font-size="15" fill="var(--text-primary)">[15, 7]</text>
    <text x="650" y="218" text-anchor="end" font-size="12" fill="var(--text-secondary)">size = 2</text>
  </g>
  <g data-hotspot="hs-size" tabindex="0">
    <text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">每层 size 之和 = 1 + 2 + 2 = 5 = 节点总数</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="80" y="286" width="600" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 3 层：队列为空 → 不再产生新层（空层不写入结果）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-l0",
              title: "第 0 层只有根",
              detail: "根 3 入队时队列长度是 1，所以第 0 层 size = 1；弹出 3 后它的两个孩子 9、20 依次进入队列，成为下一层的第一批节点等待处理。"
            },
            {
              id: "hs-l1",
              title: "第 1 层两个节点",
              detail: "第 1 层开始时队列是 [9,20]，size = 2；9 没有孩子，20 的孩子 15、7 排到队尾，本层恰好两个节点，size 始终等于本层真实节点数，不多不少。"
            },
            {
              id: "hs-l2",
              title: "第 2 层叶子",
              detail: "第 2 层开始时队列是 [15,7]，size = 2；两个节点都没有孩子，弹出后队列为空，说明这是最后一层，循环会在下一轮结束，不再产生新层。"
            },
            {
              id: "hs-size",
              title: "size 之和等于节点数",
              detail: "1 + 2 + 2 = 5，正好等于节点总数，说明每个节点恰好被计入一层；只要某层多算或漏算，这个总和立刻就会对不上，可以作为自检条件。"
            },
            {
              id: "hs-empty",
              title: "空层不写入",
              detail: "队列为空时循环结束，结果只有 3 层；不能因为“没有孩子”再追加一个空数组，否则答案会多出一层 []，层数就错了。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "queue", label: "队列中的节点" },
        { name: "result", label: "已完成层" }
      ]
    },
    {
      id: "fig-order-compare",
      title: "前序 vs 层序：同一棵树的不同读法",
      instruction: "点击每个热看点理解两种遍历的顺序差异；切换“表格 / 斜树”视角，拖动下方滑杆对比 DFS 前序与 BFS 层序。",
      caption: "层序不是前序的排序版：斜树上两者恰好相似，完全树上差别最大。",
      svgModes: [
        {
          id: "mode-table",
          label: "表格：完全二叉树的两种顺序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前序与层序对比">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">树 [1,2,3,4,5,6,7] 的两种读法</text>
  <g data-hotspot="hs-pre" tabindex="0">
    <rect x="60" y="70" width="300" height="70" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">DFS 前序（根左右）</text>
    <text x="210" y="122" text-anchor="middle" font-size="14" fill="var(--text-primary)">1, 2, 4, 5, 3, 6, 7</text>
  </g>
  <g data-hotspot="hs-bfs" tabindex="0">
    <rect x="400" y="70" width="300" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">BFS 层序（本文解法）</text>
    <text x="550" y="122" text-anchor="middle" font-size="14" fill="var(--text-primary)">1, 2, 3, 4, 5, 6, 7</text>
  </g>
  <g data-hotspot="hs-diff" tabindex="0">
    <rect x="60" y="164" width="640" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">差异：前序第 3 个是 4，层序第 3 个是 3</text>
  </g>
  <g data-hotspot="hs-why" tabindex="0">
    <rect x="60" y="230" width="640" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">原因：前序一路向左下钻，层序按距离排队</text>
  </g>
  <g data-hotspot="hs-same" tabindex="0">
    <text x="380" y="316" text-anchor="middle" font-size="12" fill="var(--text-secondary)">斜树上两者都是 1,2,3,4：结构退化时顺序会巧合相同</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pre",
              title: "前序：根 → 左 → 右",
              detail: "前序先访问 1，再整棵左子树 2、4、5，最后右子树 3、6、7；深度优先，一条路走到黑，递归栈后进先出，所以 4 比 3 更早出现。"
            },
            {
              id: "hs-bfs",
              title: "层序：按距离排队",
              detail: "层序先 1，再第 1 层 2、3，再第 2 层 4、5、6、7；每层从左到右，队列先进先出保证同层按发现顺序处理，所以 3 一定比 4 更早出现。"
            },
            {
              id: "hs-diff",
              title: "第 3 个元素不同",
              detail: "前序第 3 个是 4，因为它钻进了左子树深处；层序第 3 个是 3，因为 3 是第二层的右节点；这是两者最直观的差别。"
            },
            {
              id: "hs-why",
              title: "为什么不同",
              detail: "前序用递归栈，后进先出，会先处理刚发现的左孩子；层序用队列，先进先出，先处理更早发现的同层节点。"
            },
            {
              id: "hs-same",
              title: "斜树上的巧合",
              detail: "只有左孩子的斜树里，每层只有一个节点，层序和前序都是 1、2、3、4；不能用一个例子就断定两种遍历等价，在完全树上差别就很大。"
            }
          ]
        },
        {
          id: "mode-skew",
          label: "斜树：每层只有一个节点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="斜树层序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">树 [1,2,null,3,null,4]：队列长度始终为 1</text>
  <g data-hotspot="hs-skew-root" tabindex="0">
    <circle cx="140" cy="100" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
    <text x="140" y="140" text-anchor="middle" font-size="11" fill="var(--algo-ptr-a)">第 0 层</text>
  </g>
  <g data-hotspot="hs-skew-l2" tabindex="0">
    <circle cx="240" cy="160" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="240" y="166" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <text x="240" y="200" text-anchor="middle" font-size="11" fill="var(--algo-ptr-b)">第 1 层</text>
  </g>
  <g data-hotspot="hs-skew-l3" tabindex="0">
    <circle cx="340" cy="220" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="340" y="226" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="340" y="260" text-anchor="middle" font-size="11" fill="var(--algo-ptr-c)">第 2 层</text>
  </g>
  <g data-hotspot="hs-skew-l4" tabindex="0">
    <circle cx="440" cy="280" r="22" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="440" y="286" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <text x="440" y="320" text-anchor="middle" font-size="11" fill="var(--text-muted)">第 3 层</text>
  </g>
  <g data-hotspot="hs-skew-result" tabindex="0">
    <rect x="520" y="90" width="190" height="80" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="615" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果</text>
    <text x="615" y="144" text-anchor="middle" font-size="13" fill="var(--text-primary)">[[1],[2],[3],[4]]</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-skew-root",
              title: "根 1：第 0 层",
              detail: "第 0 层 size = 1，弹出 1 后只有左孩子 2 入队，队列长度仍然是 1，层号却已经涨到 1，这就是斜树的特征：每个节点只有一个孩子。"
            },
            {
              id: "hs-skew-l2",
              title: "节点 2：第 1 层",
              detail: "第 1 层 size = 1，弹出 2 后只有左孩子 3 入队；层号在涨，队列长度却没变，说明层数不能靠队列长度推断，必须单独用 size 或层号变量。"
            },
            {
              id: "hs-skew-l3",
              title: "节点 3：第 2 层",
              detail: "第 2 层 size = 1，弹出 3 后只有左孩子 4 入队；每一轮都只有一个节点，队列长度一直是 1，和完全树的波纹完全不同。"
            },
            {
              id: "hs-skew-l4",
              title: "节点 4：第 3 层",
              detail: "第 3 层 size = 1，弹出 4 后没有孩子，队列为空，循环结束；斜树的深度恰好等于节点数，这是最坏形态之一，递归写法也会压栈 n 层。"
            },
            {
              id: "hs-skew-result",
              title: "结果仍是四层",
              detail: "结果是 [[1],[2],[3],[4]]，四层各一个；如果误把队列长度当层号，就会把四层压成一层，答案完全不同，所以层号必须单独维护。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "DFS 前序",
        afterLabel: "BFS 层序",
        sliderLabel: "拖动滑杆对比同一棵树的前序与层序",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"前序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 4 → 5 → 3 → 6 → 7</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">深度优先：一条路走到黑</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"层序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4 → 5 → 6 → 7</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">广度优先：一层一层排队</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "dfs", label: "DFS 前序" },
        { name: "bfs", label: "BFS 层序" }
      ],
      frameLinks: {
        "hs-diff": { sceneId: "scene-trace-bfs", frame: 1 }
      }
    }
  ],

  scenes: [
    {
      id: "scene-trace-bfs",
      title: "主解法：队列 + size 锁定层边界",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示标准 BFS：根入队，每轮先记下 size，再只弹出 size 个节点；每个节点把自己的左右孩子接到队尾。动画同时显示队列、当前层已收集的值与已完成层，左侧树节点用颜色区分“队列中 / 正在处理 / 已完成”。",
      presets: [
        { label: "常规：3,9,20,null,null,15,7", value: "3,9,20,null,null,15,7", explanation: "三层结构，第 1 层有两个节点，适合观察 size 的作用。" },
        { label: "边界：1,2,null", value: "1,2,null", explanation: "左斜两节点树：每层只有一个节点，队列长度始终为 1。" },
        { label: "反直觉：1,2,3,4,5,6,7", value: "1,2,3,4,5,6,7", explanation: "完全二叉树：最后一层有 4 个节点，队列最宽。" }
      ],
      inputHint: {
        hint: "输入层序数组，空位用 null 占位，例如：3,9,20,null,null,15,7",
        placeholder: "例如: 3,9,20,null,null,15,7",
        example: "3,9,20,null,null,15,7",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、根为 null、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空树直接返回空数组。",
          "4": "结果用来装每一层。",
          "5": "队列初始化，只放根。",
          "6": "队列不空就继续。",
          "7": "准备本层的临时数组。",
          "8": "关键：只循环本层原有的节点数。",
          "9": "弹出队头。",
          "10": "记录到本层。",
          "11": "左孩子存在才入队。",
          "12": "左孩子排到队尾。",
          "13": "右孩子同理。",
          "14": "先左后右，保证层内顺序。",
          "15": "本层归档。",
          "16": "返回二维结果。"
        },
        js: {
          "2": "空树返回 []。",
          "3": "结果数组。",
          "4": "队列。",
          "5": "循环条件。",
          "6": "本层临时数组。",
          "7": "锁定本层大小。",
          "8": "只处理 size 次。",
          "9": "出队。",
          "10": "写入本层。",
          "11": "左孩子入队。",
          "12": "右孩子入队。",
          "14": "本层归档。",
          "16": "返回结果。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：队列中节点按层号递增排列，同层连续；每轮锁定 size 后只弹出一层。",
      quizPromptCount: 1,
      ariaLabel: "二叉树层序遍历动画舞台：树节点按层变色，右侧面板显示队列与已完成层。"
    },
    {
      id: "scene-contrast-two-lists",
      title: "对照：双数组滚动，不依赖 size",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景用两个队列容器演示另一种写法：current 保存当前层的全部节点，next 收集孩子；读完 current 后整体交换。它不需要 size，因为 for 循环遍历的是 current 的固定快照，但需要两份数组空间。",
      presets: [
        { label: "常规：3,9,20,null,null,15,7", value: "3,9,20,null,null,15,7", explanation: "与主场景同一棵树，方便对照两种分层方式。" },
        { label: "边界：1,2,null", value: "1,2,null", explanation: "单链：current 与 next 每轮各只有一个节点。" },
        { label: "反直觉：1,2,3,4,5,6,7", value: "1,2,3,4,5,6,7", explanation: "完全树：next 在一轮内从 0 长到 4。" }
      ],
      inputHint: {
        hint: "输入层序数组，空位用 null 占位，例如：1,2,3",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、根为 null、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "4": "结果数组。",
          "5": "current 从根开始。",
          "6": "只要当前层不空。",
          "7": "本层值。",
          "8": "下一层容器。",
          "9": "遍历当前层快照。",
          "10": "记录值。",
          "11": "左孩子写进 next。",
          "13": "右孩子写进 next。",
          "15": "本层归档。",
          "16": "整体切换。",
          "17": "返回结果。"
        },
        js: {
          "4": "current 初始化为根。",
          "5": "当前层非空。",
          "6": "本层值。",
          "7": "下一层容器。",
          "8": "遍历快照。",
          "9": "记录值。",
          "10": "左孩子进 next。",
          "11": "右孩子进 next。",
          "13": "归档。",
          "14": "切换。",
          "16": "返回。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：current 恰好是当前层的全部节点，next 恰好是下一层的全部节点。",
      quizPromptCount: 1,
      ariaLabel: "双数组滚动动画舞台：当前层与下一层两个队列容器并排，节点逐个迁移。"
    }
  ],

  pitfalls: [
    {
      title: "忘记锁定 size，层与层混在一起",
      badHtml: "<p>错误做法：直接 while queue 弹出，弹到哪算哪，没有记录本层数量。</p>",
      goodHtml: "<p>正确做法：每轮开始先记下 size，只弹出 size 次。</p>",
      badCode: "while queue:\n    node = queue.pop(0)\n    level.append(node.val)  # 新孩子也会被当成本层\n    if node.left: queue.append(node.left)",
      goodCode: "while queue:\n    size = len(queue)\n    level = []\n    for _ in range(size):\n        node = queue.pop(0)\n        level.append(node.val)",
      why: "入队发生在循环内部，如果不锁定 size，新入队的孩子会在同一轮被弹出，层号全部错位。"
    },
    {
      title: "Python 用 list.pop(0) 导致 O(n²)",
      badHtml: "<p>错误做法：把列表当队列，每次 pop(0) 都要搬移后面所有元素。</p>",
      goodHtml: "<p>正确做法：使用 collections.deque 的 popleft()。</p>",
      badCode: "queue = [root]\nnode = queue.pop(0)  # 每次 O(n)",
      goodCode: "from collections import deque\nqueue = deque([root])\nnode = queue.popleft()  # O(1)",
      why: "n 次 pop(0) 每次搬移 O(n) 个元素，总时间退化到 O(n²)；deque 双端操作都是 O(1)。"
    },
    {
      title: "空树没有提前返回",
      badHtml: "<p>错误做法：不判断 root 就直接访问 root.val。</p>",
      goodHtml: "<p>正确做法：入口先判断空树，返回 []。</p>",
      badCode: "queue = [root]\nwhile queue:\n    node = queue.pop(0)\n    print(node.val)  # root 为 null 时崩溃",
      goodCode: "if not root:\n    return []\nqueue = [root]",
      why: "空树是合法输入，直接解引用 null 会抛异常；提前返回还能省掉一次空循环。"
    }
  ],

  interview: [
    {
      question: "如果要求从底层往上输出（自底向上层序），要改哪里？",
      answer:
        "照常做 BFS，把每层插入结果数组的头部（或用 insert(0, level)），最后整体反转结果即可。也可以先得到自上而下的结果，再 reverse 一次，时间和空间都不变，仍然是 O(n)。",
      followUp: "如果还要求每层内部从右到左呢？"
    },
    {
      question: "不用队列，用 DFS 怎么按层收集？",
      answer:
        "递归时带上 depth：若 result 长度等于 depth 就新建一层；然后 result[depth].append(node.val)；先递归左子树再右子树，就能保证层内从左到右。时间 O(n)，但最坏递归深度 O(h)，链状树会退化成 O(n) 调用栈。",
      followUp: "DFS 版本在 2000 个节点的链上有什么风险？"
    },
    {
      question: "锯齿形层序遍历（Z 字形）怎么改？",
      answer:
        "在 BFS 的基础上判断层号奇偶：偶数层从左到右追加，奇数层从右到左（可以在插入时用 deque 的 appendleft，或收集完再反转）。入队顺序始终先左后右，只改写答案的方向。",
      followUp: "如果每层节点数很多，反转的开销影响复杂度吗？"
    }
  ],

  quiz: [
    {
      question: "BFS 中 size 变量的作用是什么？",
      options: ["锁定本层要弹出的节点数", "记录树的总层数", "记录队列的最大容量"],
      answerIndex: 0,
      explanation: "size 是每轮开始时的队列长度，等于本层节点数；只弹出 size 次就能把一层切干净。"
    },
    {
      question: "为什么左孩子要先于右孩子入队？",
      options: ["保证同一层从左到右", "减少空间复杂度", "避免队列溢出"],
      answerIndex: 0,
      explanation: "队列先进先出，先入左再入右，下一层弹出时才会先左后右。"
    },
    {
      question: "链状树的 BFS 队列最大长度是多少？",
      options: ["1", "n/2", "n"],
      answerIndex: 0,
      explanation: "每个节点最多只有一个孩子，弹出后立刻入队，队列里始终最多一个元素。"
    },
    {
      question: "空树应该返回什么？",
      options: ["[]", "[[]]", "null"],
      answerIndex: 0,
      explanation: "没有任何层，返回空数组；[[]] 会多出一个空层，不符合题意。"
    }
  ],

  relatedProblems: [
    { id: "lc0104", reason: "最大深度同样需要层序或后序统计高度，BFS 层数就是深度。" },
    { id: "lc0199", reason: "右视图是层序遍历的变形：每层只保留最右节点。" },
    { id: "lc0230", reason: "BST 第 K 小用中序遍历，可与层序对照理解“不同顺序解决不同问题”。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
