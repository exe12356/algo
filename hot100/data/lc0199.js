/* ==========================================================================
   hot100/data/lc0199.js — LeetCode 199：二叉树的右视图（中等，二叉树）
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
      return { ok: false, error: "请输入层序数组，例如：1,2,3,null,5,null,4" };
    }
    let values;
    if (Array.isArray(raw)) {
      values = raw.slice();
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请输入层序数组，例如：1,2,3,null,5,null,4" };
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
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：1,2,3,null,5,null,4" };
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
  return { ok: true, data: { root, values: values.slice(), count: nextId } };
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

/* ---------------------- 主场景：BFS 每层最右 ---------------------- */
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

  const visual = (sidePanel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (node.id === currentId) return "active";
        if (visited.has(node.id)) return "done";
        if (queued.has(node.id)) return "swap";
        return "idle";
      },
      badgeOf: (node) => {
        const idx = result.indexOf(node.val);
        return idx >= 0 ? `右${idx + 1}` : "";
      },
      sidePanel: sidePanel || []
    });

  push({
    title: `读入树：共 ${data.count} 个节点`,
    description: `根是 ${root.val}，整棵树有 ${data.count} 个节点；右视图就是站在树的右侧能看到的节点，从上到下排列。`,
    codeLines: { py: [2, 5], js: [2, 4] },
    variables: [
      { name: "节点数", value: String(data.count), changed: true },
      { name: "队列", value: `[${root.val}]`, changed: true }
    ],
    visual: visual([{ title: "右视图", items: ["（尚未收集）"] }]),
    invariant: "不变量：每层只取最右一个节点，层数就是结果长度。"
  });

  push({
    title: "规则：每层最后一个出队节点",
    description: "BFS 按层弹出节点，同一层中最后一个出队的必然是最右侧的节点；用一个 i 与 size-1 比较即可判定，不需要保存整层。",
    codeLines: { py: [7, 8], js: [6, 7] },
    variables: [
      { name: "size", value: "1", changed: true },
      { name: "判定", value: "i == size - 1", changed: true }
    ],
    visual: visual([{ title: "右视图", items: ["（尚未收集）"] }]),
    invariant: "不变量：本层前 size 个节点全部弹出后，结果恰好增加 1 个。"
  });

  let depth = 0;
  while (queue.length > 0 && steps.length < MAX_STEPS) {
    const size = queue.length;
    push({
      title: `第 ${depth} 层开始：队列里有 ${size} 个节点`,
      description: `第 ${depth} 层共 ${size} 个节点，队列为 [${queue.map((n) => n.val).join(", ")}]；本轮只处理这 ${size} 个，最右一个会进入右视图。`,
      codeLines: { py: [6, 7], js: [5, 6] },
      variables: [
        { name: "层号", value: String(depth), changed: true },
        { name: "size", value: String(size), changed: true }
      ],
      visual: visual([{ title: "右视图", items: result.length ? result.map(String) : ["（尚未收集）"] }]),
      invariant: `不变量：锁定 size = ${size}，本层恰好弹出 ${size} 次。`
    });

    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      queued.delete(node.id);
      visited.add(node.id);
      currentId = node.id;
      const isLast = i === size - 1;
      push({
        title: `弹出 ${node.val}（第 ${depth} 层第 ${i + 1}/${size} 个）`,
        description: `从队头弹出 ${node.val}；它是本层第 ${i + 1} 个，${isLast ? "也是最后一个，会被右视图看到。" : "右边还有节点，所以不会进入右视图。"}`,
        codeLines: { py: [9], js: [8] },
        variables: [
          { name: "弹出", value: String(node.val), changed: true },
          { name: "i", value: String(i), changed: true },
          { name: "size - 1", value: String(size - 1), changed: false }
        ],
        visual: visual([{ title: "右视图", items: result.length ? result.map(String) : ["（尚未收集）"] }]),
        invariant: "不变量：同层节点按从左到右出队。"
      });

      if (isLast) {
        result.push(node.val);
        const recordFrame = {
          title: `第 ${depth} 层最右：记录 ${node.val}`,
          description: `i = ${i} 等于 size - 1 = ${size - 1}，${node.val} 是本层最右节点，加入右视图；结果变成 [${result.join(", ")}]。`,
          codeLines: { py: [10, 11], js: [9] },
          variables: [
            { name: "记录", value: String(node.val), changed: true },
            { name: "右视图", value: `[${result.join(", ")}]`, changed: true }
          ],
          visual: visual([{ title: "右视图", items: result.map(String) }]),
          invariant: "不变量：结果第 d 项就是第 d 层最右节点。"
        };
        if (!quizPlaced) {
          quizPlaced = true;
          recordFrame.quizPrompt = {
            question: `为什么 ${node.val} 能被右视图看到？`,
            options: ["它是本层最后一个出队的最右节点", "它是整棵树最大的值", "它是根节点"],
            answerIndex: 0,
            explanation: "层序遍历中同层从左到右出队，最后一个就是最右节点。"
          };
        }
        push(recordFrame);
      }

      if (node.left) {
        queue.push(node.left);
        queued.add(node.left.id);
        push({
          title: `左孩子 ${node.left.val} 入队`,
          description: `把 ${node.val} 的左孩子 ${node.left.val} 排到队尾；它在下一层，可能被同层更右的节点遮住。`,
          codeLines: { py: [12, 13], js: [10] },
          variables: [{ name: "队列", value: `[${queue.map((n) => n.val).join(", ")}]`, changed: true }],
          visual: visual(),
          invariant: "不变量：先左后右入队，保证同层从左到右。"
        });
      } else {
        push({
          title: `${node.val} 没有左孩子`,
          description: `左指针为空，跳过入队；队列保持 ${queue.length} 个节点。`,
          codeLines: { py: [12], js: [10] },
          variables: [{ name: "左孩子", value: "null", changed: false }],
          visual: visual(),
          invariant: "不变量：空孩子不入队。"
        });
      }

      if (node.right) {
        queue.push(node.right);
        queued.add(node.right.id);
        push({
          title: `右孩子 ${node.right.val} 入队`,
          description: `把 ${node.val} 的右孩子 ${node.right.val} 排到队尾；因为后入队，它在下一层会比左孩子更靠右。`,
          codeLines: { py: [14, 15], js: [11] },
          variables: [{ name: "队列", value: `[${queue.map((n) => n.val).join(", ")}]`, changed: true }],
          visual: visual(),
          invariant: "不变量：右孩子排在左孩子之后。"
        });
      } else {
        push({
          title: `${node.val} 没有右孩子`,
          description: `右指针为空，跳过入队；队列保持 ${queue.length} 个节点。`,
          codeLines: { py: [14], js: [11] },
          variables: [{ name: "右孩子", value: "null", changed: false }],
          visual: visual(),
          invariant: "不变量：空孩子不入队。"
        });
      }
      currentId = null;
    }

    push({
      title: `第 ${depth} 层结束：右视图 [${result.join(", ")}]`,
      description: `本层 ${size} 个节点全部弹出，右视图已收集 ${result.length} 个；队列剩下 ${queue.length} 个下一层节点。`,
      codeLines: { py: [16], js: [14] },
      variables: [
        { name: "右视图", value: `[${result.join(", ")}]`, changed: true },
        { name: "队列长度", value: String(queue.length), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：结果长度等于已处理层数。"
    });
    depth += 1;
  }

  push({
    title: `返回右视图 [${result.join(", ")}]`,
    description: `共有 ${result.length} 层，右视图为 [${result.join(", ")}]；每层恰好取了一个最右节点，共 ${result.length} 个。`,
    codeLines: { py: [16], js: [14] },
    variables: [{ name: "结果", value: `[${result.join(", ")}]`, changed: true }],
    visual: visual(),
    invariant: "终止：队列为空，所有层都处理完毕。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点入队出队各 1 次，时间 O(${visited.size})；队列最多一层宽，空间 O(最宽一层)，结果本身占 O(层数)。`,
    codeLines: { py: [16], js: [15] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(w)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：BFS 保序，层末判定给出右视图。"
  });

  return steps;
}

/* ---------------------- 对照场景：DFS 先右后左 ---------------------- */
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
  const path = [];
  let activeId = null;
  let quizPlaced = false;

  const visual = () => ({
    type: "stack-queue",
    containers: [
      {
        title: "DFS 递归路径（栈底 → 栈顶）",
        kind: "stack",
        items: path.map((entry) => ({
          value: entry.val,
          subLabel: "深度 " + entry.depth,
          state: entry.nodeId === activeId ? "active" : "idle"
        })),
        capacity: Math.max(1, path.length)
      },
      {
        title: "右视图结果（按深度）",
        kind: "queue",
        items: result.map((v) => ({ value: v, state: "done" })),
        capacity: Math.max(1, result.length)
      }
    ]
  });

  push({
    title: "初始化：result = []，从根开始",
    description: `深度优先从根 ${root.val} 出发，先走右子树、再走左子树；每个深度第一次遇到的节点，就是从右侧看过去能看到的节点。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "result", value: "[]", changed: true },
      { name: "depth", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：result 按深度顺序保存每层最右节点。"
  });

  push({
    title: "关键规则：depth == result.length",
    description: "第一次到达深度 d 时，result 长度正好是 d（d 从 0 开始），说明这一层还没有记录；先右后左保证这个“第一次”一定是最右节点，例如 depth = 2 且 result 长度为 2 时才记录。",
    codeLines: { py: [6], js: [5] },
    variables: [
      { name: "判断", value: "depth == result.length", changed: true },
      { name: "含义", value: "该层首次到达", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：先访问的节点在同层中更靠右。"
  });

  const dfs = (node, depth) => {
    if (!node || steps.length >= MAX_STEPS) return;
    activeId = node.id;
    path.push({ nodeId: node.id, val: node.val, depth });
    push({
      title: `进入节点 ${node.val}（深度 ${depth}）`,
      description: `沿右优先路径到达 ${node.val}，当前深度 ${depth}，result 长度为 ${result.length}；路径为 [${path.map((e) => e.val).join(" → ")}]。`,
      codeLines: { py: [4, 5], js: [4] },
      variables: [
        { name: "节点", value: String(node.val), changed: true },
        { name: "depth", value: String(depth), changed: true },
        { name: "result 长度", value: String(result.length), changed: false }
      ],
      visual: visual(),
      invariant: "不变量：路径长度等于 depth + 1。"
    });

    const isFirst = depth === result.length;
    if (isFirst) {
      result.push(node.val);
    }
    const recordFrame = {
      title: isFirst ? `首次到达深度 ${depth}：记录 ${node.val}` : `深度 ${depth} 已有记录，跳过 ${node.val}`,
      description: isFirst
        ? `depth = ${depth} 等于 result.length = ${result.length - 1}，说明第 ${depth} 层第一次被访问；因为先右后左，${node.val} 必是该层最右。`
        : `depth = ${depth} 小于 result.length = ${result.length}，第 ${depth} 层已经记录过更右的节点，${node.val} 被遮住。`,
      codeLines: { py: [6, 7], js: [5] },
      variables: [
        { name: "depth", value: String(depth), changed: false },
        { name: "result", value: `[${result.join(", ")}]`, changed: true }
      ],
      visual: visual(),
      invariant: "不变量：同一深度只记录第一次访问。"
    };
    if (!quizPlaced && isFirst) {
      quizPlaced = true;
      recordFrame.quizPrompt = {
        question: `为什么 ${node.val} 是该层最右？`,
        options: ["先右后左，该层它第一个被访问", "它是最大值", "它没有孩子"],
        answerIndex: 0,
        explanation: "同一深度先访问右子树，所以第一次到达的节点一定最靠右。"
      };
    }
    push(recordFrame);

    if (node.right) {
      push({
        title: `先递归右孩子 ${node.right.val}`,
        description: `右孩子 ${node.right.val} 在深度 ${depth + 1}，比左子树更靠右，必须先访问，才能保证每层第一次到达的是最右节点。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "转向", value: `右 ${node.right.val}`, changed: true }],
        visual: visual(),
        invariant: "不变量：右子树优先于左子树。"
      });
      dfs(node.right, depth + 1);
    } else {
      push({
        title: `${node.val} 没有右孩子`,
        description: `右指针为空，深度 ${depth + 1} 暂时不会从这一支到达；接下来的左孩子可能成为该层最右。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "右孩子", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：空分支不产生记录。"
      });
    }

    if (node.left) {
      push({
        title: `再递归左孩子 ${node.left.val}`,
        description: `左孩子 ${node.left.val} 在深度 ${depth + 1}，只有在右子树没有覆盖该层时才可能被记录。`,
        codeLines: { py: [9], js: [7] },
        variables: [{ name: "转向", value: `左 ${node.left.val}`, changed: true }],
        visual: visual(),
        invariant: "不变量：左子树最后访问。"
      });
      dfs(node.left, depth + 1);
    } else {
      push({
        title: `${node.val} 没有左孩子`,
        description: `左指针为空，这一支结束；回溯到上一个节点，路径长度从 ${path.length} 减少 1。`,
        codeLines: { py: [9], js: [7] },
        variables: [{ name: "左孩子", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：空分支直接返回。"
      });
    }

    path.pop();
    activeId = null;
  };

  dfs(root, 0);

  push({
    title: `DFS 结果 [${result.join(", ")}]`,
    description: `共 ${result.length} 层，结果为 [${result.join(", ")}]；与 BFS 每层最右的结论一致，但 DFS 不需要 size 变量。`,
    codeLines: { py: [11], js: [10] },
    variables: [{ name: "结果", value: `[${result.join(", ")}]`, changed: true }],
    visual: visual(),
    invariant: "终止：所有节点访问完，每层记录了第一个（最右）节点。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点恰好访问 1 次，时间 O(n)；空间是递归深度 O(h) 加结果 O(层数)，斜树最坏 O(n)。`,
    codeLines: { py: [11], js: [10] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：先右后左 + 深度首次到达 = 右视图。"
  });

  return steps;
}

const TRACE_CODE_PY = `def right_side_view(root):
    if not root:
        return []
    result = []
    queue = [root]
    while queue:
        size = len(queue)
        for i in range(size):
            node = queue.pop(0)
            if i == size - 1:
                result.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
    return result`;

const TRACE_CODE_JS = `function rightSideView(root) {
  if (!root) return [];
  const result = [];
  const queue = [root];
  while (queue.length > 0) {
    const size = queue.length;
    for (let i = 0; i < size; i++) {
      const node = queue.shift();
      if (i === size - 1) result.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
  }
  return result;
}`;

const CONTRAST_CODE_PY = `def right_side_view_dfs(root):
    result = []
    def dfs(node, depth):
        if not node:
            return
        if depth == len(result):
            result.append(node.val)
        dfs(node.right, depth + 1)
        dfs(node.left, depth + 1)
    dfs(root, 0)
    return result`;

const CONTRAST_CODE_JS = `function rightSideViewDFS(root) {
  const result = [];
  function dfs(node, depth) {
    if (!node) return;
    if (depth === result.length) result.push(node.val);
    dfs(node.right, depth + 1);
    dfs(node.left, depth + 1);
  }
  dfs(root, 0);
  return result;
}`;

const PROBLEM_DATA = {
  id: "lc0199",
  number: 199,
  order: 45,
  title: "二叉树的右视图",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["每层最右", "BFS 层末", "DFS 深度优先", "右视图"],
  tags: ["二叉树", "BFS", "DFS"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0199",
  hrefHot: "problem.html?id=lc0199",
  dataFile: "hot100/data/lc0199.js",
  oneLiner: "右视图就是每层最右节点：BFS 取层末，DFS 先右后左取深度首次。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：想象你站在一棵二叉树的右侧往左看，能看到的节点从上到下组成右视图。给你根节点 root，返回这些节点的值。</p><p>等价说法：每一层只保留最右侧的节点。若某层只有一个节点（哪怕是左孩子），它也会被看到，因为它就是那层最右的。</p><p>两种常见解法：BFS 按层弹出，每层最后一个出队节点就是答案；DFS 先递归右子树再左子树，每个深度第一次遇到的节点就是该层最右。两者都是 O(n)。</p>",
    examples: [
      {
        input: "root = [1,2,3,null,5,null,4]",
        output: "[1,3,4]",
        explanation: "第 0 层 [1] 最右 1；第 1 层 [2,3] 最右 3；第 2 层 [5,4] 最右 4。"
      },
      {
        input: "root = [1,2]",
        output: "[1,2]",
        explanation: "第 1 层只有左孩子 2，但从右侧看它仍然可见，因为该层只有它一个。"
      },
      {
        input: "root = [1,2,3,4]",
        output: "[1,3,4]",
        explanation: "第 2 层只有左链上的 4，没有右节点遮挡，所以右视图是 4。"
      }
    ],
    constraints: [
      "节点数 0~100：规模小，但空树必须返回 []，不能访问 null.val。",
      "-100 <= Node.val <= 100：值可能重复，右视图按位置而不是按值去重。",
      "每层只取一个：不能把同一层的多个节点都放进结果。",
      "层数等于结果长度：任何一层的缺失都会让后续错位。",
      "只有左孩子时也要可见：不能只沿 right 指针走，必须考虑整层。"
    ],
    terms: [
      "右视图：从右侧看，每层最右节点组成的序列。",
      "层末：BFS 中 i == size - 1 的节点。",
      "深度首次：DFS 中 depth == result.length 的时刻。",
      "先右后左：DFS 的顺序，保证右侧节点先被访问。"
    ]
  },

  hints: [
    "识别题型：问“从某一侧看每层能看到什么”，本质是按层处理，BFS 或带深度的 DFS 都可以。",
    "找不变量：BFS 中同层节点从左到右出队，最后一个即最右；DFS 中同一深度只记录第一次访问，先右后左保证它就是最右。",
    "选数据结构：BFS 用队列 + size；DFS 用递归栈 + depth 参数，不需要额外容器。"
  ],

  analogyHtml:
    "<p>生活类比：一栋楼的每层都排着一排房间，你站在楼的右侧，只能看到每层最靠右的那扇窗。有些楼层只有一扇窗（哪怕在左边），你也一定能看到它，因为这层没有别的窗遮挡。BFS 是逐层扫一遍取最后一扇；DFS 是先冲进最右边的房间，再回头补左边。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：只沿着 right 指针走</div><div class=\"compare-body\"><ul><li>一直往右孩子走，会漏掉“右孩子为空但左孩子存在”的层，例如 [1,2] 只能得到 [1]。</li><li>若改成每次全树搜索该层最右，则 O(n·h)。</li></ul><div class=\"compare-highlight\">冗余来源：右侧不一定有实体右孩子，最右节点可能来自左子树。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：BFS 层末 / DFS 先右</div><div class=\"compare-body\"><ul><li>BFS：每层最后一个出队节点，O(n)。</li><li>DFS：先右后左，深度首次记录，O(n)。</li></ul><div class=\"compare-highlight\">优化依据：站在右侧看 = 每层最右，而不是右指针链。</div></div></div>",

  insightHtml:
    "<p>状态定义（BFS）：queue 保存当前层与下一层节点，size 锁定本层数量，i 是本层内序号。</p><p>判定：i == size - 1 时，该节点是本层最后一个，也就是最右，写入 result。</p><p>DFS 视角：depth 表示当前深度，result 长度恰好是已记录层数；第一次 depth == result.length 时说明该层还没记录，而先右后左保证此刻的节点最靠右。</p><p>为什么两种方法一致：每层恰好记录一个节点，且都是该层最右，所以结果完全相同。</p>",

  proofHtml:
    "<p>BFS 的正确性：按层遍历时，同层节点按从左到右入队、出队；第 size 个（下标 size-1）出队节点即该层最右。每一层恰好记录一次，结果长度等于层数。</p><p>DFS 的正确性：归纳每层第一次被访问的节点最右。深度 d 第一次到达时，之前只访问过深度更小的层；在该层内，由于先递归右子树，最右侧路径最先到达。若之后左子树再到深度 d，depth 小于 result.length，不会覆盖。</p><p>终止：所有节点访问完毕，每层都有且仅有一个记录，右视图完整。</p>",

  walkthroughHtml:
    "<ol><li>树 [1,2,3,null,5,null,4]，queue = [1]。</li><li>第 0 层：size = 1，弹出 1，i = 0 = size-1，记录 1；2、3 入队。</li><li>第 1 层：size = 2，弹出 2（i=0，不记录），5 入队；弹出 3（i=1，记录 3），4 入队。</li><li>第 2 层：size = 2，弹出 5（不记录），弹出 4（记录）；结果 [1,3,4]。</li><li>队列为空，返回 [1,3,4]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(w)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "BFS 每个节点入队、出队各一次，O(n)。队列空间取决于最宽一层 w：平衡树约 n/2，链状树只有 1。DFS 版本时间同样 O(n)，空间是递归深度 h，斜树最坏 O(n)。结果数组长度等于层数，属于输出空间。",
    prerequisites: ["层序遍历", "深度参数", "先右后左的顺序"],
    signals: ["右视图", "每层最右", "BFS 层末", "DFS 深度首次"]
  },

  figures: [
    {
      id: "fig-right-view",
      title: "右视图：每层最右，而不是右指针链",
      instruction: "点击每一层的最右节点、隐藏节点与结果顺序热点；切换“分层视图 / 从右侧看”视角，拖动滑杆对比左视图与右视图。",
      caption: "某层只有左孩子时，它仍然是该层最右，所以也会被看到。",
      svgModes: [
        {
          id: "mode-layers",
          label: "分层视图：[1,2,3,null,5,null,4]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分层视图">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">每层从右往左看，第一个就是答案</text>
  <g data-hotspot="hs-l0" tabindex="0">
    <rect x="70" y="70" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="110" y="98" font-size="12" fill="var(--text-secondary)">第 0 层</text>
    <rect x="590" y="76" width="80" height="32" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="630" y="97" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-l1" tabindex="0">
    <rect x="70" y="126" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="110" y="154" font-size="12" fill="var(--text-secondary)">第 1 层</text>
    <rect x="430" y="132" width="80" height="32" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="470" y="153" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <rect x="590" y="132" width="80" height="32" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="630" y="153" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  </g>
  <g data-hotspot="hs-l2" tabindex="0">
    <rect x="70" y="182" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="110" y="210" font-size="12" fill="var(--text-secondary)">第 2 层</text>
    <rect x="430" y="188" width="80" height="32" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="470" y="209" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="590" y="188" width="80" height="32" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="630" y="209" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  </g>
  <g data-hotspot="hs-hidden" tabindex="0">
    <rect x="70" y="244" width="620" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="269" text-anchor="middle" font-size="12" fill="var(--text-primary)">被遮挡：2、5 在各自层都有更右的节点</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <text x="380" y="318" text-anchor="middle" font-size="13" fill="var(--text-primary)">右视图：[1, 3, 4]（自上而下）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-l0",
              title: "第 0 层：1",
              detail:
                "第 0 层只有一个根 1，它既是唯一节点也是最右节点，所以右视图第一个元素必然是根，任何非空树都一样。"
            },
            {
              id: "hs-l1",
              title: "第 1 层：3",
              detail:
                "第 1 层有 2、3 两个节点，3 在最右；从右侧看只看到 3，2 被 3 挡住，但 2 仍然在队列中参与后续孩子入队，不会被删除。"
            },
            {
              id: "hs-l2",
              title: "第 2 层：4",
              detail:
                "第 2 层有 5、4 两个节点，4 在最右；注意 4 是 3 的右孩子，5 是 2 的右孩子，位置由入队顺序决定，而不是由节点值大小决定。"
            },
            {
              id: "hs-hidden",
              title: "被遮挡的节点",
              detail:
                "2 与 5 不是各层最右，所以不进右视图；但这不代表它们不重要，它们的孩子仍可能出现在更深的层里。"
            },
            {
              id: "hs-order",
              title: "自上而下的顺序",
              detail:
                "结果是 [1,3,4]，按层号从小到大；每层恰好一个元素，所以结果长度等于树高（层数），顺序不能颠倒，否则“右视图”就失去意义。"
            }
          ]
        },
        {
          id: "mode-side",
          label: "从右侧看：遮挡关系",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="从右侧看">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">站在右侧：同一层只有最右节点可见</text>
  <line x1="640" y1="60" x2="640" y2="300" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="652" y="66" font-size="11" fill="var(--accent)">观察者</text>
  <g data-hotspot="hs-see1" tabindex="0">
    <circle cx="590" cy="100" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="590" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-see3" tabindex="0">
    <circle cx="590" cy="170" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="590" y="176" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
    <circle cx="470" cy="170" r="22" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="470" y="176" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-see4" tabindex="0">
    <circle cx="590" cy="240" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="590" y="246" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <circle cx="470" cy="240" r="22" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="470" y="246" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <g data-hotspot="hs-only-left" tabindex="0">
    <rect x="80" y="292" width="600" height="30" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="312" text-anchor="middle" font-size="12" fill="var(--text-primary)">边界 [1,2]：第 1 层只有左孩子 2，它仍是最右 → 可见</text>
  </g>
  <g data-hotspot="hs-layer" tabindex="0">
    <text x="380" y="334" text-anchor="middle" font-size="12" fill="var(--text-secondary)">可见性按层判定：每层取最右一个，右视图长度 = 层数</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-see1",
              title: "根总是可见",
              detail:
                "观察者在右侧，根 1 位于第 0 层唯一位置，没有任何节点能遮挡它，所以右视图第一个元素永远是根节点值。"
            },
            {
              id: "hs-see3",
              title: "3 遮住 2",
              detail:
                "第 1 层中 3 在 2 的右边，观察者先看到 3；2 被完全遮挡。遮挡只与同层的左右位置有关，与节点值的大小完全无关。"
            },
            {
              id: "hs-see4",
              title: "4 遮住 5",
              detail:
                "第 2 层中 4 在 5 的右边，所以记录 4；虽然 5 的节点值更小，也不会影响可见性，位置才是判定右视图的唯一标准。"
            },
            {
              id: "hs-only-left",
              title: "只有左孩子时",
              detail:
                "边界 [1,2]：第 1 层只有左孩子 2，没有右节点遮挡，从右侧看依然能看到它；所以不能只沿着 right 指针走，否则会漏掉 2。"
            },
            {
              id: "hs-layer",
              title: "按层判定",
              detail:
                "可见性是一层一层判定的：每层取最右一个，层与层之间互不遮挡，所以右视图长度恰好等于层数（树高）。"
            }
          ],
          beforeAfter: {
            beforeLabel: "从左看：每层最左",
            afterLabel: "从右看：每层最右",
            sliderLabel: "拖动滑杆对比左视图与右视图",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"左视图\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"130\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">每层最左：[1, 2, 5]</text><text x=\"380\" y=\"180\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">左侧观察者先看到 2 而不是 3</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"右视图\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"130\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">每层最右：[1, 3, 4]</text><text x=\"380\" y=\"180\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">右侧观察者先看到 3 与 4</text></svg>"
          }
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "visible", label: "可见" },
        { name: "hidden", label: "被遮挡" }
      ]
    },
    {
      id: "fig-bfs-dfs",
      title: "BFS 层末 vs DFS 深度首次",
      instruction: "点击队列、size、层末、深度与记录热点；切换“BFS 队列 / DFS 先右”视角，比较两种判定方式。",
      caption: "两条路径，同一个答案：每层最右。",
      svgModes: [
        {
          id: "mode-bfs",
          label: "BFS：i == size - 1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 队列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">处理第 1 层：队列 [2, 3]</text>
  <g data-hotspot="hs-queue" tabindex="0">
    <rect x="90" y="80" width="120" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="150" y="108" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <rect x="230" y="80" width="120" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="290" y="108" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="220" y="150" text-anchor="middle" font-size="12" fill="var(--text-secondary)">队头 → 队尾</text>
  </g>
  <g data-hotspot="hs-size" tabindex="0">
    <rect x="420" y="80" width="250" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="545" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">size = 2，本轮只弹 2 次</text>
  </g>
  <g data-hotspot="hs-last" tabindex="0">
    <rect x="420" y="140" width="250" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="545" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">i = 1 = size-1 → 记录 3</text>
  </g>
  <g data-hotspot="hs-children" tabindex="0">
    <rect x="90" y="190" width="580" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">孩子入队：5（2 的右）、4（3 的右）→ 下一层 [5,4]</text>
  </g>
  <g data-hotspot="hs-bfs-result" tabindex="0">
    <rect x="90" y="252" width="580" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">每层末节点拼起来：[1, 3, 4]</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-queue",
              title: "队列同层连续",
              detail:
                "第 1 层节点 2、3 连续排在队头，2 先出、3 后出；这个顺序由入队时先左后右决定，是层末判定和下层层序的基础。"
            },
            {
              id: "hs-size",
              title: "size 锁定本层",
              detail:
                "size = 2 在循环开始时确定，即使 5、4 在弹出过程中入队，也不会被本轮处理，保证只遍历当前层的两个节点，不多不少。"
            },
            {
              id: "hs-last",
              title: "i == size - 1",
              detail:
                "i 是本层内的下标，等于 size-1 时说明是最后一个出队节点；它在同层最右，直接加入右视图结果即可，不需要额外比较。"
            },
            {
              id: "hs-children",
              title: "下一层的顺序",
              detail:
                "先弹 2 时入队 5，再弹 3 时入队 4，下一层队列是 [5,4]；4 在最右，所以下一层记录 4，顺序完全由入队顺序保证，即先左后右。"
            },
            {
              id: "hs-bfs-result",
              title: "结果按层拼接",
              detail:
                "每层末节点依次是 1、3、4，拼起来就是右视图；层数等于结果长度，队列空了就停止，不需要额外去重或排序。"
            }
          ]
        },
        {
          id: "mode-dfs",
          label: "DFS：先右后左 + 深度首次",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="DFS 先右">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">访问顺序：1 → 3 → 4 → 2 → 5</text>
  <g data-hotspot="hs-right-first" tabindex="0">
    <rect x="70" y="72" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">每到一个节点：先递归 right，再递归 left</text>
  </g>
  <g data-hotspot="hs-depth" tabindex="0">
    <rect x="70" y="128" width="300" height="110" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="220" y="150" text-anchor="middle" font-size="12" fill="var(--text-primary)">递归路径（栈）</text>
    <text x="220" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">1(d0) → 3(d1) → 4(d2)</text>
    <text x="220" y="202" text-anchor="middle" font-size="12" fill="var(--text-primary)">回溯后：1(d0) → 2(d1) → 5(d2)</text>
    <text x="220" y="226" text-anchor="middle" font-size="11" fill="var(--text-secondary)">栈深 = 当前深度 + 1</text>
  </g>
  <g data-hotspot="hs-first" tabindex="0">
    <rect x="400" y="128" width="290" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="545" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">depth == result.length → 记录</text>
  </g>
  <g data-hotspot="hs-overwrite" tabindex="0">
    <rect x="400" y="184" width="290" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="545" y="212" text-anchor="middle" font-size="13" fill="var(--text-primary)">depth &lt; result.length → 跳过</text>
  </g>
  <g data-hotspot="hs-dfs-result" tabindex="0">
    <rect x="70" y="262" width="620" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="288" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果同样是 [1, 3, 4]，不需要 size 变量</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-right-first",
              title: "先右后左",
              detail:
                "递归顺序决定同层谁先被访问：先进入右子树，就能在深度 d 第一次到达时拿到最右节点；顺序反过来会得到左视图。"
            },
            {
              id: "hs-depth",
              title: "depth 参数",
              detail:
                "depth 从 0 开始，每下一层加 1；递归路径栈的长度等于 depth+1。它同时是判断“该层是否已记录”的依据，完全不需要队列。"
            },
            {
              id: "hs-first",
              title: "首次到达即记录",
              detail:
                "depth == result.length 说明深度 d 还没有任何记录，当前节点就是第一个到达者，也就是最右；直接 append 到结果数组即可，不会重复。"
            },
            {
              id: "hs-overwrite",
              title: "后来的跳过",
              detail:
                "左子树稍后也会到达深度 d，但此时 result.length 已经大于 d，条件不成立，不会覆盖已记录的最右节点，这就是“首次”的意义。"
            },
            {
              id: "hs-dfs-result",
              title: "与 BFS 等价",
              detail:
                "DFS 不需要队列和 size，只用递归深度；两种方法都恰好每层记录一次，所以结果完全一致，可根据数据结构偏好选择。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "record", label: "记录最右" },
        { name: "skip", label: "跳过被遮挡" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-bfs",
      title: "主解法：BFS 层序 + 层末判定",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景按层弹出队列：每层开始时锁定 size，节点出队时判断 i 是否等于 size-1，若是则写入右视图。树上同步显示队列中、正在处理与已完成的节点，右视图徽章显示在节点旁。",
      presets: [
        { label: "常规：1,2,3,null,5,null,4", value: "1,2,3,null,5,null,4", explanation: "三层，每层最右分别是 1、3、4。" },
        { label: "边界：1,2", value: "1,2", explanation: "只有左孩子的两节点树，右视图是 [1,2]。" },
        { label: "反直觉：1,2,3,4", value: "1,2,3,4", explanation: "第 2 层只有左链的 4，右视图仍包含 4。" }
      ],
      inputHint: {
        hint: "输入层序数组，空位用 null 占位，例如：1,2,3,null,5,null,4",
        placeholder: "例如: 1,2,3,null,5,null,4",
        example: "1,2,3,null,5,null,4",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、根为 null、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空树直接返回空数组。",
          "4": "右视图结果。",
          "5": "队列从根开始。",
          "6": "逐层循环。",
          "7": "锁定本层节点数。",
          "8": "只处理本层。",
          "9": "弹出队头。",
          "10": "是否为本层最后一个。",
          "11": "最右节点写入结果。",
          "12": "左孩子入队。",
          "14": "右孩子入队。",
          "16": "返回右视图。"
        },
        js: {
          "2": "空树返回 []。",
          "3": "结果数组。",
          "4": "队列。",
          "5": "层循环。",
          "6": "本层大小。",
          "7": "本层计数。",
          "8": "出队。",
          "9": "层末记录。",
          "10": "左孩子。",
          "11": "右孩子。",
          "14": "返回结果。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：同层节点按从左到右出队，最后一个即最右；每层恰好记录一次。",
      quizPromptCount: 1,
      ariaLabel: "二叉树右视图 BFS 动画舞台：树节点按层变色，层末节点加右视图徽章。"
    },
    {
      id: "scene-contrast-dfs",
      title: "对照：DFS 先右后左 + 深度首次",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景用栈容器展示深度优先路径：先递归右子树、再左子树，depth 从 0 递增；只要 depth 等于当前结果长度，就说明这一层第一次被到达，记录当前节点。它不需要队列和 size，空间只与树高有关。",
      presets: [
        { label: "常规：1,2,3,null,5,null,4", value: "1,2,3,null,5,null,4", explanation: "访问顺序 1、3、4、2、5，记录 1、3、4。" },
        { label: "边界：1,2", value: "1,2", explanation: "深度 1 只有左孩子，第一次到达仍是它。" },
        { label: "反直觉：1,2,3,4", value: "1,2,3,4", explanation: "深度 2 只有 4，先右后左也记录 4。" }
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
          "2": "结果数组按深度记录。",
          "3": "定义深度优先函数。",
          "4": "空节点返回。",
          "6": "该深度首次到达。",
          "7": "记录最右节点。",
          "8": "先右子树。",
          "9": "再左子树。",
          "10": "从根、深度 0 开始。",
          "11": "返回结果。"
        },
        js: {
          "2": "结果数组。",
          "3": "DFS 函数。",
          "4": "空节点返回。",
          "5": "深度首次到达则记录。",
          "6": "先右。",
          "7": "后左。",
          "9": "入口。",
          "10": "返回。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：result 按深度排列，每一层保存先右后左访问到的第一个节点。",
      quizPromptCount: 1,
      ariaLabel: "DFS 右视图动画舞台：递归路径栈与结果队列联动，深度首次到达时记录。"
    }
  ],

  pitfalls: [
    {
      title: "只沿 right 指针走",
      badHtml: "<p>错误做法：一路 node = node.right，收集到的只是最右路径。</p>",
      goodHtml: "<p>正确做法：按层处理，每层最后一个节点才是答案。</p>",
      badCode: "res = []\nwhile node:\n    res.append(node.val)\n    node = node.right",
      goodCode: "while queue:\n    size = len(queue)\n    for i in range(size):\n        node = queue.pop(0)\n        if i == size - 1:\n            res.append(node.val)",
      why: "[1,2] 这类树的最右路径只有 1，但第 1 层只有左孩子 2，从右侧看仍能看到它；必须按层判定。"
    },
    {
      title: "层内没记录 size，层末判定失效",
      badHtml: "<p>错误做法：用 while queue 但不保存本层长度，i == size-1 无从判断。</p>",
      goodHtml: "<p>正确做法：每轮开始 size = queue.length，只用它做本层循环。</p>",
      badCode: "while queue:\n    node = queue.pop(0)\n    if node == queue[-1]:  # 队尾已变成下一层\n        res.append(node.val)",
      goodCode: "while queue:\n    size = len(queue)\n    for i in range(size):\n        node = queue.pop(0)\n        if i == size - 1:\n            res.append(node.val)",
      why: "入队会改变队尾，必须用进入本轮时的 size 固定边界，否则会把下一层节点误当成本层。"
    },
    {
      title: "DFS 写成先左后右，得到左视图",
      badHtml: "<p>错误做法：先 dfs(left) 再 dfs(right)。</p>",
      goodHtml: "<p>正确做法：先 dfs(right)，再 dfs(left)。</p>",
      badCode: "dfs(node.left, depth + 1)\ndfs(node.right, depth + 1)",
      goodCode: "dfs(node.right, depth + 1)\ndfs(node.left, depth + 1)",
      why: "深度首次记录依赖访问顺序：先左后右时，每层第一个到达的是最左节点，结果就变成左视图。"
    }
  ],

  interview: [
    {
      question: "BFS 和 DFS 两种写法如何取舍？",
      answer:
        "BFS 用队列和 size，代码直白、天然按层；空间 O(最宽一层)，满二叉树最坏 n/2。DFS 用递归深度，不需要 size，空间 O(树高)，斜树最坏 n 但平衡树只有 log n。树很宽时 DFS 更省内存，树很深时 BFS 更安全。",
      followUp: "能否用迭代 DFS 避免递归栈？"
    },
    {
      question: "如果要求左视图，怎么改？",
      answer:
        "BFS 版把层末判定改成 i == 0（每层第一个），或者保留层末但先入右后入左；DFS 版把先右后左改成先左后右。三种改法都能得到左视图，关键是“每层取哪一端”。",
      followUp: "如何同时返回左视图和右视图？"
    },
    {
      question: "如何返回每一层的完整列表，而不是只返回最右？",
      answer:
        "BFS 中把每层弹出的节点都放进 level 数组，层末再整体 append；这就是普通的层序遍历。DFS 则需要 depth 作为下标动态扩容二维数组。右视图只是层序结果的每层最后一个元素。",
      followUp: "锯齿形层序又该怎么改？"
    }
  ],

  quiz: [
    {
      question: "BFS 中如何判断某节点是本层最右？",
      options: ["i == size - 1", "node.right == null", "node.val 最大"],
      answerIndex: 0,
      explanation: "同层按从左到右出队，最后一个下标就是 size-1。"
    },
    {
      question: "树 [1,2] 的右视图是？",
      options: ["[1,2]", "[1]", "[1,2,3]"],
      answerIndex: 0,
      explanation: "第 1 层只有左孩子 2，它仍是最右，可见。"
    },
    {
      question: "DFS 写法为什么先递归右子树？",
      options: ["保证每层第一次到达的是最右节点", "右子树更小", "避免栈溢出"],
      answerIndex: 0,
      explanation: "深度首次记录时，先访问的节点会被保留；先右后左才能保留最右。"
    },
    {
      question: "右视图长度等于什么？",
      options: ["树高（层数）", "节点总数", "叶子数"],
      answerIndex: 0,
      explanation: "每层恰好一个元素，所以长度等于层数，也就是高度。"
    }
  ],

  relatedProblems: [
    { id: "lc0102", reason: "层序遍历是右视图的直接基础：每层取最后一个即可。" },
    { id: "lc0230", reason: "同属二叉树遍历，可对比中序与层序的不同用途。" },
    { id: "lc0104", reason: "最大深度等于层数，与右视图结果长度一致。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
