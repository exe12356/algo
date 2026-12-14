/* ==========================================================================
   hot100/data/lc0098.js — LeetCode 98：验证二叉搜索树（中等，二叉树）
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
      return { ok: false, error: "请输入层序数组，例如：2,1,3" };
    }
    let values;
    if (Array.isArray(raw)) {
      values = raw.slice();
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请输入层序数组，例如：2,1,3" };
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
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：2,1,3" };
  }
}

/** 按层序规则建树，节点带稳定 id。 */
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

/** tree 渲染器载荷。 */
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

function boundText(value) {
  if (value === -Infinity) return "-∞";
  if (value === Infinity) return "∞";
  return String(value);
}

/* ---------------------- 主场景：递归上下界 ---------------------- */
function traceGenerateSteps(data) {
  const root = data.root;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visited = new Set();
  const activeBounds = new Map();
  const errored = new Set();
  let currentId = null;
  let quizPlaced = false;

  const visual = (sidePanel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (errored.has(node.id)) return "error";
        if (node.id === currentId) return "active";
        if (visited.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => {
        const b = activeBounds.get(node.id);
        return b ? `(${boundText(b.low)}, ${boundText(b.high)})` : "";
      },
      sidePanel: sidePanel || []
    });

  push({
    title: `读入树：共 ${data.count} 个节点`,
    description: `根节点是 ${root.val}，整棵树有 ${data.count} 个节点；接下来的递归会为每个节点带上它必须满足的数值范围。`,
    codeLines: { py: [8], js: [7] },
    variables: [
      { name: "节点数", value: String(data.count), changed: true },
      { name: "根", value: String(root.val), changed: true }
    ],
    visual: visual([{ title: "任务", items: ["为每个节点维护 (low, high)"] }]),
    invariant: "不变量：每个节点都必须在祖先划定的开区间内。"
  });

  push({
    title: "初始上下界：low = -∞，high = +∞",
    description: "根节点 5 没有祖先限制，所以区间是 (-∞, +∞)；每往左走一次，上界收紧为当前节点值；每往右走一次，下界收紧。",
    codeLines: { py: [8], js: [7] },
    variables: [
      { name: "low", value: "-∞", changed: true },
      { name: "high", value: "∞", changed: true }
    ],
    visual: visual([{ title: "根区间", items: ["(-∞, ∞)"] }]),
    invariant: "不变量：开区间 (low, high) 内的值才可能是合法的 BST 节点。"
  });

  const check = (node, low, high) => {
    if (!node || steps.length >= MAX_STEPS) return true;
    activeBounds.set(node.id, { low, high });
    currentId = node.id;
    push({
      title: `进入节点 ${node.val}：要求 ${boundText(low)} < ${node.val} < ${boundText(high)}`,
      description: `节点 ${node.val} 的合法范围是 (${boundText(low)}, ${boundText(high)})；这个范围来自所有祖先，而不是只看父亲。`,
      codeLines: { py: [2, 3], js: [2, 3] },
      variables: [
        { name: "node.val", value: String(node.val), changed: true },
        { name: "low", value: boundText(low), changed: true },
        { name: "high", value: boundText(high), changed: true }
      ],
      visual: visual([{ title: "当前区间", items: [`(${boundText(low)}, ${boundText(high)})`] }]),
      invariant: "不变量：进入节点时，区间已经由全部祖先决定。"
    });

    push({
      title: `下界检查：${boundText(low)} < ${node.val} ${node.val > low ? "成立" : "失败"}`,
      description:
        node.val > low
          ? `节点 ${node.val} 大于下界 ${boundText(low)}，说明它确实在祖先的右侧，位置没有跑到左边去。`
          : `节点 ${node.val} 不大于下界 ${boundText(low)}，它明明挂在某个祖先的右子树里，却比祖先还小，BST 被破坏。`,
      codeLines: { py: [5], js: [4] },
      variables: [
        { name: "low", value: boundText(low), changed: false },
        { name: "node.val", value: String(node.val), changed: false },
        { name: "下界检查", value: node.val > low ? "通过" : "失败", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：右子树的每个值都必须大于祖先值。"
    });

    const lowerOk = node.val > low;
    if (!lowerOk) {
      errored.add(node.id);
      push({
        title: `发现非法节点 ${node.val}：小于等于下界 ${boundText(low)}`,
        description: `节点 ${node.val} 必须大于 ${boundText(low)}，实际却不满足；直接返回 false，不再检查它的孩子，整棵树不是合法 BST。`,
        codeLines: { py: [6], js: [4] },
        variables: [
          { name: "结论", value: "false", changed: true },
          { name: "冲突值", value: `${node.val} ≤ ${boundText(low)}`, changed: true }
        ],
        visual: visual([{ title: "冲突", items: [`${node.val} 不在 (${boundText(low)}, ${boundText(high)}) 内`] }]),
        invariant: "终止：发现反例即可提前返回 false。"
      });
      return false;
    }

    push({
      title: `上界检查：${node.val} < ${boundText(high)} ${node.val < high ? "成立" : "失败"}`,
      description:
        node.val < high
          ? `节点 ${node.val} 小于上界 ${boundText(high)}，说明它确实在祖先的左侧，没有越到右边去。`
          : `节点 ${node.val} 不小于上界 ${boundText(high)}，它挂在某个祖先的左子树里，却比祖先还大，BST 被破坏。`,
      codeLines: { py: [5], js: [4] },
      variables: [
        { name: "high", value: boundText(high), changed: false },
        { name: "node.val", value: String(node.val), changed: false },
        { name: "上界检查", value: node.val < high ? "通过" : "失败", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：左子树的每个值都必须小于祖先值。"
    });

    if (node.val >= high) {
      errored.add(node.id);
      push({
        title: `发现非法节点 ${node.val}：大于等于上界 ${boundText(high)}`,
        description: `节点 ${node.val} 必须小于 ${boundText(high)}，实际却不满足；返回 false，它的孩子也不用再看了。`,
        codeLines: { py: [6], js: [4] },
        variables: [
          { name: "结论", value: "false", changed: true },
          { name: "冲突值", value: `${node.val} ≥ ${boundText(high)}`, changed: true }
        ],
        visual: visual([{ title: "冲突", items: [`${node.val} 不在 (${boundText(low)}, ${boundText(high)}) 内`] }]),
        invariant: "终止：发现反例即可提前返回 false。"
      });
      return false;
    }

    if (!quizPlaced) {
      quizPlaced = true;
      push({
        title: `节点 ${node.val} 通过，准备检查左子树`,
        description: `左子树的每个值都必须大于 ${boundText(low)} 且小于 ${node.val}，所以上界从 ${boundText(high)} 收紧为 ${node.val}。`,
        codeLines: { py: [7], js: [5] },
        variables: [{ name: "左子树上界", value: boundText(node.val), changed: true }],
        visual: visual([{ title: "下一步", items: [`check(左, ${boundText(low)}, ${node.val})`] }]),
        invariant: "不变量：递归参数就是子树的合法区间。",
        quizPrompt: {
          question: `检查节点 ${node.val} 的左子树时，上界应该变成多少？`,
          options: [String(node.val), boundText(high), boundText(low)],
          answerIndex: 0,
          explanation: "左子树所有值都要小于当前节点，所以上界收紧为当前节点值。"
        }
      });
    } else {
      push({
        title: `节点 ${node.val} 通过，进入左子树`,
        description: `左子树上界收紧为 ${node.val}，下界保持 ${boundText(low)}；区间变成 (${boundText(low)}, ${node.val})。`,
        codeLines: { py: [7], js: [5] },
        variables: [{ name: "左子树区间", value: `(${boundText(low)}, ${node.val})`, changed: true }],
        visual: visual(),
        invariant: "不变量：递归参数就是子树的合法区间。"
      });
    }
    const leftOk = check(node.left, low, node.val);
    if (!leftOk) return false;

    push({
      title: `左子树合法，进入右子树`,
      description: `右子树的下界收紧为 ${node.val}，上界保持 ${boundText(high)}；区间变成 (${node.val}, ${boundText(high)})。`,
      codeLines: { py: [7], js: [5] },
      variables: [{ name: "右子树区间", value: `(${node.val}, ${boundText(high)})`, changed: true }],
      visual: visual(),
      invariant: "不变量：右子树的值必须大于当前节点。"
    });
    const rightOk = check(node.right, node.val, high);
    if (!rightOk) return false;

    visited.add(node.id);
    currentId = null;
    push({
      title: `节点 ${node.val} 的整棵子树合法`,
      description: `节点 ${node.val} 及其左右子树全部满足区间要求，返回 true；到目前为止共有 ${visited.size} 个节点确认完成。`,
      codeLines: { py: [4], js: [3] },
      variables: [
        { name: "返回", value: "true", changed: true },
        { name: "已完成节点", value: String(visited.size), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：子树合法等价于递归返回 true。"
    });
    return true;
  };

  const finalOk = check(root, -Infinity, Infinity);
  currentId = null;

  push({
    title: finalOk ? "最终结果：true，是合法 BST" : "最终结果：false，不是合法 BST",
    description: finalOk
      ? `整棵树全部通过检查：每个节点都在祖先划定的开区间内，共 ${data.count} 个节点全部合法。`
      : `递归在非法节点处提前返回 false；只要 1 个节点越界，整棵树就不是 BST，不需要检查剩余节点。`,
    codeLines: { py: [8], js: [7] },
    variables: [
      { name: "答案", value: finalOk ? "true" : "false", changed: true },
      { name: "已检查节点", value: String(visited.size + errored.size), changed: true }
    ],
    visual: visual(),
    invariant: "终止：所有访问到的节点都满足区间，或已找到反例。"
  });

  push({
    title: "复杂度回顾",
    description: `最好情况在根附近就发现反例，检查常数个节点；最坏情况检查全部 ${data.count} 个节点，时间 O(n)；递归栈深度等于树高 O(h)。`,
    codeLines: { py: [8], js: [7] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：上下界随路径传递，才是 BST 的完整定义。"
  });

  return steps;
}

/* ---------------------- 对照场景：中序必须递增 ---------------------- */
function contrastGenerateSteps(data) {
  const root = data.root;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visited = [];
  const activeId = { id: null };
  const badId = { id: null };
  let prev = -Infinity;
  let quizPlaced = false;

  const intervalVisual = (pointerValue, prevValue) => ({
    type: "interval-timeline",
    lanes: [
      {
        title: "中序访问",
        intervals: visited.map((entry, index) => ({
          start: entry.value,
          end: entry.value,
          label: `${index + 1}:${entry.value}`,
          state: entry.bad ? "error" : index === visited.length - 1 ? "active" : "done"
        }))
      }
    ],
    sweepLine: pointerValue,
    pointers: [
      { pos: prevValue, label: "prev", color: "a" },
      { pos: pointerValue, label: "curr", color: "b" }
    ],
    axisLabel: "节点值轴：中序序列必须严格递增"
  });

  push({
    title: "初始化：prev = -∞",
    description: "中序遍历 BST 会得到一个严格递增序列；只要有一个值不大于前一个，就说明不是 BST。prev 记录上一个访问值，初始为 -∞，第 1 个节点直接通过。",
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "prev", value: "-∞", changed: true },
      { name: "已访问", value: "0", changed: true }
    ],
    visual: intervalVisual(0, -Infinity),
    invariant: "不变量：已访问序列严格递增。"
  });

  const inorder = (node) => {
    if (!node || steps.length >= MAX_STEPS) return true;
    const leftOk = inorder(node.left);
    if (!leftOk) return false;

    activeId.id = node.id;
    const isBad = node.val <= prev;
    visited.push({ value: node.val, bad: isBad });
    if (isBad) badId.id = node.id;
    push({
      title: `中序访问 ${node.val}：加入序列`,
      description: `按“左 → 根 → 右”访问到 ${node.val}，序列变成 [${visited.map((v) => v.value).join(", ")}]；它必须大于 prev = ${boundText(prev)}。`,
      codeLines: { py: [9, 11], js: [6, 7] },
      variables: [
        { name: "当前值", value: String(node.val), changed: true },
        { name: "prev", value: boundText(prev), changed: false }
      ],
      visual: intervalVisual(node.val, prev),
      invariant: "不变量：新值必须落在 prev 的右侧。"
    });

    const compareFrame = {
      title: `比较：${node.val} ${isBad ? "≤" : ">"} ${boundText(prev)} ${isBad ? "失败" : "成立"}`,
      description: isBad
        ? `${node.val} 不大于前一个值 ${boundText(prev)}，中序序列在这里下降，说明有节点放错了位置，返回 false。`
        : `${node.val} 大于前一个值 ${boundText(prev)}，区间仍在向右推进，把 prev 更新为 ${node.val} 后继续。`,
      codeLines: { py: [9, 11], js: [6, 7] },
      variables: [
        { name: "比较结果", value: isBad ? "失败" : "成立", changed: true },
        { name: "prev", value: boundText(prev), changed: false }
      ],
      visual: intervalVisual(node.val, prev),
      invariant: "不变量：prev 是已访问部分的最大值。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      compareFrame.quizPrompt = {
        question: `中序访问到 ${node.val} 时，应该和谁比较？`,
        options: ["prev：上一个访问值", "根节点", "它的右孩子"],
        answerIndex: 0,
        explanation: "中序序列必须严格递增，所以只需和上一个访问值比较。"
      };
    }
    push(compareFrame);
    if (isBad) return false;
    prev = node.val;
    const rightOk = inorder(node.right);
    activeId.id = null;
    return rightOk;
  };

  const finalOk = inorder(root);

  push({
    title: finalOk ? "最终结果：true" : "最终结果：false",
    description: finalOk
      ? `中序序列 [${visited.map((v) => v.value).join(", ")}] 严格递增，等价于这棵树是合法 BST。`
      : `中序序列 [${visited.map((v) => v.value).join(", ")}] 不是严格递增的，在 ${visited[visited.length - 1].value} 处出现下降，因此不是 BST。`,
    codeLines: { py: [13], js: [10] },
    variables: [
      { name: "答案", value: finalOk ? "true" : "false", changed: true },
      { name: "访问节点", value: String(visited.length), changed: true }
    ],
    visual: intervalVisual(visited.length ? visited[visited.length - 1].value : 0, prev),
    invariant: "终止：序列递增则合法，出现下降则非法。"
  });

  push({
    title: "复杂度回顾",
    description: `中序恰好访问每个节点 1 次，时间 O(n)；递归栈深度 O(h)，链状树最坏 O(n)，所以工程上常写迭代栈版本。`,
    codeLines: { py: [13], js: [10] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: intervalVisual(visited.length ? visited[visited.length - 1].value : 0, prev),
    invariant: "总结：中序有序是 BST 的等价判定。"
  });

  return steps;
}

const TRACE_CODE_PY = `def is_valid_bst(root):
    def check(node, low, high):
        if not node:
            return True
        if node.val <= low or node.val >= high:
            return False
        return check(node.left, low, node.val) and check(node.right, node.val, high)
    return check(root, float("-inf"), float("inf"))`;

const TRACE_CODE_JS = `function isValidBST(root) {
  function check(node, low, high) {
    if (!node) return true;
    if (node.val <= low || node.val >= high) return false;
    return check(node.left, low, node.val) && check(node.right, node.val, high);
  }
  return check(root, -Infinity, Infinity);
}`;

const CONTRAST_CODE_PY = `def is_valid_bst_inorder(root):
    prev = float("-inf")
    def inorder(node):
        nonlocal prev
        if not node:
            return True
        if not inorder(node.left):
            return False
        if node.val <= prev:
            return False
        prev = node.val
        return inorder(node.right)
    return inorder(root)`;

const CONTRAST_CODE_JS = `function isValidBSTInorder(root) {
  let prev = -Infinity;
  function inorder(node) {
    if (!node) return true;
    if (!inorder(node.left)) return false;
    if (node.val <= prev) return false;
    prev = node.val;
    return inorder(node.right);
  }
  return inorder(root);
}`;

const PROBLEM_DATA = {
  id: "lc0098",
  number: 98,
  order: 43,
  title: "验证二叉搜索树",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["BST 合法性", "上下界", "中序有序", "反例树"],
  tags: ["二叉树", "BST", "递归"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0098",
  hrefHot: "problem.html?id=lc0098",
  dataFile: "hot100/data/lc0098.js",
  oneLiner: "每个节点带着祖先给出的上下界递归，别只比较父子；中序递增是等价写法。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，判断它是不是合法的二叉搜索树（BST）。BST 要求：对任意节点，它的左子树里所有值都严格小于它，右子树里所有值都严格大于它。</p><p>最容易踩的坑是只比较“父亲和孩子”：局部看起来有序，全局却可能越界。例如根是 5，右孩子是 6，6 的左孩子是 3；3 小于 6，但 3 也必须大于 5。正确做法是给每个节点带一个来自全部祖先的开区间 (low, high)。</p><p>另一种等价做法是中序遍历：BST 的中序序列必须严格递增。两种方法都是 O(n)，前者更直观，后者代码更短。</p>",
    examples: [
      {
        input: "root = [2,1,3]",
        output: "true",
        explanation: "根 2 的区间 (-∞,∞)；左 1 在 (-∞,2)，右 3 在 (2,∞)，全部满足，返回 true。"
      },
      {
        input: "root = [5,1,4,null,null,3,6]",
        output: "false",
        explanation:
          "节点 4 是 5 的右孩子，必须大于 5，但 4 < 5；只看父子时 1<5<4 不成立也能发现，而下面这棵树更能说明问题。"
      },
      {
        input: "root = [5,4,6,null,null,3,7]",
        output: "false",
        explanation:
          "只看父子：4<5、6>5、3<6、7>6 全部成立，会被误判为 true；但 3 在 5 的右子树里，必须大于 5，实际 3<5，所以答案是 false。"
      }
    ],
    constraints: [
      "树中节点数目范围是 [1, 10^4]：节点可能很多，递归深度最坏等于节点数，所以必须知道迭代写法。",
      "-2^31 <= Node.val <= 2^31-1：数值接近 32 位边界，上下界哨兵不能随便用 -1 或 0，要用真正的 ±∞。",
      "严格不等式：重复值不允许（代码用 <= 与 >= 判非法），若题目允许重复需另行约定放哪一侧。",
      "空树视为合法 BST（返回 true）：递归的空节点判断就是这个基线。"
    ],
    terms: [
      "BST：任意节点左子树全小、右子树全大，递归定义。",
      "上下界：节点必须满足的开区间 (low, high)，由祖先决定。",
      "中序遍历：左 → 根 → 右，BST 的中序序列严格递增。",
      "反例树：局部有序但全局越界的树，用来识破只比较父子的错误解法。"
    ]
  },

  hints: [
    "识别题型：题目给一棵树问“是否满足某种全局性质”，而性质可以沿路径传递，就用递归带着约束往下走。",
    "找不变量：节点值必须落在祖先给出的开区间里；向左走上界变小，向右走下界变大，区间只会越收越紧。",
    "选数据结构：递归参数 (node, low, high) 就够了；也可以中序遍历只维护一个 prev，代码更短。"
  ],

  analogyHtml:
    "<p>生活类比：公司审批预算，每一层管理者给出一个额度区间。CEO 说“0 到 1 亿都可以”；某个总监负责“0 到 3000 万”的左侧区间，他的下属只能在更窄的范围内批；另一个总监负责“3000 万到 1 亿”的右侧区间。一个员工单看自己的上级可能没问题，但越过更早的 CEO 边界就不行。</p><p>只看直属上级，就像只比较父子节点，会漏掉更高层定下的全局约束。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：只比较父子</div><div class=\"compare-body\"><ul><li>对每个节点只检查 left.val < node.val < right.val，时间 O(n) 却会漏判。</li><li>反例 [5,4,6,null,null,3,7]：3 是 6 的左孩子，父子检查通过，但 3 小于祖先 5。</li><li>若改成对每个节点搜索整棵子树的最大最小值，则是 O(n²)。</li></ul><div class=\"compare-highlight\">冗余来源：没有把祖先的约束带下来，局部信息不足以判定全局性质。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：上下界递归 / 中序递增</div><div class=\"compare-body\"><ul><li>递归携带 (low, high)，每个节点 O(1) 检查，时间 O(n)。</li><li>中序版只维护 prev，同样 O(n) 时间、O(h) 栈空间。</li></ul><div class=\"compare-highlight\">优化依据：约束沿路径传递，一次遍历就能判定。</div></div></div>",

  insightHtml:
    "<p>状态定义：check(node, low, high) 表示“以 node 为根的子树，所有值都必须落在开区间 (low, high) 内”。</p><p>转移：node 自身需满足 low < node.val < high；左子树继承 (low, node.val)，右子树继承 (node.val, high)。</p><p>为什么正确：BST 的定义等价于“每个节点都在全部祖先给出的区间内”。父节点只是最近的一个祖先，区间必须从根一路收紧，才能覆盖所有祖先。</p><p>中序视角：BST 的中序序列严格递增；反过来，中序严格递增也说明每个节点都大于左侧所有节点、小于右侧所有节点，两种判定等价。</p>",

  proofHtml:
    "<p>初始化：根节点的区间是 (-∞, +∞)，任何整数都在其中，没有额外限制。</p><p>保持：假设进入节点时区间 (low, high) 正确概括了全部祖先的约束。若 low < node.val < high，则 node 满足祖先约束；它的左子树还必须小于 node，因此新区间 (low, node.val) 恰好是更精确的约束，右子树同理。</p><p>终止：遇到空节点返回 true（空树合法）；遇到越界节点返回 false，因为存在具体反例。全部节点通过则返回 true。</p><p>反证：若返回 true 但树不是 BST，则存在节点与其某个祖先关系错误，该节点必然在某一层区间检查中越界，与返回 true 矛盾。</p>",

  walkthroughHtml:
    "<ol><li>树 [5,4,6,null,null,3,7]，初始 check(5, -∞, ∞)。</li><li>节点 5：-∞ < 5 < ∞ 成立；左子树区间 (-∞,5)，右子树区间 (5,∞)。</li><li>节点 4：-∞ < 4 < 5 成立；它的左右孩子都为空，返回 true。</li><li>节点 6：5 < 6 < ∞ 成立；左子树区间 (5,6)，右子树区间 (6,∞)。</li><li>节点 3：要求 5 < 3 < 6，下界检查 3 > 5 失败，返回 false。</li><li>最终答案 false；若只比较父子，3 < 6 会通过，这就是上下界的价值。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h)",
    best: "O(1)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个节点最多访问一次，检查是常数次比较，所以 O(n)；最好情况根附近就有反例，只花常数时间。额外空间来自递归调用栈，深度等于树高 h：平衡树 O(log n)，链状树最坏 O(n)。中序迭代版用显式栈，空间同样是 O(h)。",
    prerequisites: ["BST 的递归定义", "开区间与严格不等式", "中序遍历"],
    signals: ["验证 BST", "上下界", "中序有序", "反例树"]
  },

  figures: [
    {
      id: "fig-bounds",
      title: "上下界沿路径传递：为什么不能只看父子",
      instruction: "点击根、左右子树、越界节点与空区间热点；切换“树上的区间 / 数轴上的区间”视角，拖动滑杆对比错误与正确判定。",
      caption: "每个节点继承的是全部祖先的交集，而不只是父亲。",
      svgModes: [
        {
          id: "mode-tree",
          label: "树上的区间：反例 [5,4,6,null,null,3,7]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="树上的上下界">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">每个节点都带着祖先给的 (low, high)</text>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="90" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <text x="380" y="62" text-anchor="middle" font-size="11" fill="var(--text-secondary)">(-∞, ∞)</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="220" cy="180" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="220" y="186" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <text x="220" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">(-∞, 5)</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="540" cy="180" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="186" text-anchor="middle" font-size="15" fill="var(--text-primary)">6</text>
    <text x="540" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">(5, ∞)</text>
  </g>
  <g data-hotspot="hs-violate" tabindex="0">
    <circle cx="460" cy="270" r="24" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="460" y="276" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="460" y="306" text-anchor="middle" font-size="11" fill="var(--algo-error-border)">要求 (5, 6)，却 3 ≤ 5</text>
  </g>
  <g data-hotspot="hs-why" tabindex="0">
    <rect x="80" y="318" width="600" height="20" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="332" text-anchor="middle" font-size="11" fill="var(--text-primary)">3 &lt; 6 只说明它小于父亲；它还必须大于祖父 5</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根的区间无限大",
              detail:
                "根节点 5 没有祖先，区间是 (-∞, ∞)；它把整棵树分成左侧 (-∞,5) 与右侧 (5,∞)，后面所有节点都逃不出这两个范围，这是递归的起点。"
            },
            {
              id: "hs-left",
              title: "左子树继承上界 5",
              detail:
                "节点 4 是 5 的左孩子，所以必须小于 5，区间为 (-∞,5)；它的孩子还会继续继承这个上界，约束不会因为换了一层就失效。"
            },
            {
              id: "hs-right",
              title: "右子树继承下界 5",
              detail:
                "节点 6 是 5 的右孩子，所以必须大于 5，区间为 (5,∞)；右子树的每个后代都必须记住这条下界，哪怕它离根已经很远。"
            },
            {
              id: "hs-violate",
              title: "越界节点 3",
              detail:
                "3 是 6 的左孩子，区间收紧为 (5,6)；但 3 不大于 5，违反的是祖父留下的下界，只看父亲 6 根本发现不了这个错误，这就是反例。"
            },
            {
              id: "hs-why",
              title: "局部有序不等于全局有序",
              detail:
                "父子比较只能保证相邻两层的顺序，BST 要求的是任意祖先与后代的关系；把区间一路传下去，才能覆盖所有祖先约束。"
            }
          ],
          beforeAfter: {
            beforeLabel: "只看父子（错误）",
            afterLabel: "传递上下界（正确）",
            sliderLabel: "拖动滑杆对比同一棵树的两种判定",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"只看父子\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"110\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">4 &lt; 5、6 &gt; 5、3 &lt; 6、7 &gt; 6</text><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--algo-error-border)\">全部成立 → 误判为 true</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">漏掉了祖父这一层的约束</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"传递上下界\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"110\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">3 必须满足 (5, 6)</text><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--algo-done-border)\">3 ≤ 5 → 正确判为 false</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">区间从根一路收紧，覆盖全部祖先</text></svg>"
          }
        },
        {
          id: "mode-range",
          label: "数轴上的区间：一层层收窄",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="数轴上的区间">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="60" y1="300" x2="700" y2="300" stroke="var(--border-color)" stroke-width="2"/>
  <g data-hotspot="hs-r1" tabindex="0">
    <rect x="80" y="60" width="600" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="82" text-anchor="middle" font-size="12" fill="var(--text-primary)">根 5：(-∞, ∞)</text>
  </g>
  <g data-hotspot="hs-r2" tabindex="0">
    <rect x="80" y="106" width="300" height="34" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="230" y="128" text-anchor="middle" font-size="12" fill="var(--text-primary)">左：(-∞, 5)</text>
  </g>
  <g data-hotspot="hs-r3" tabindex="0">
    <rect x="380" y="106" width="300" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="530" y="128" text-anchor="middle" font-size="12" fill="var(--text-primary)">右：(5, ∞)</text>
  </g>
  <g data-hotspot="hs-r4" tabindex="0">
    <rect x="380" y="152" width="150" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="455" y="174" text-anchor="middle" font-size="12" fill="var(--text-primary)">6 的左边：(5,6)</text>
  </g>
  <g data-hotspot="hs-r5" tabindex="0">
    <rect x="420" y="210" width="220" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="530" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">节点 3 落在区间外</text>
    <text x="530" y="246" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 &lt; 5，左侧边界被击穿</text>
  </g>
  <circle cx="455" cy="300" r="5" fill="var(--algo-error-border)"/>
  <text x="455" y="322" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 的位置</text>
</svg>`,
          hotspots: [
            {
              id: "hs-r1",
              title: "最外层区间",
              detail:
                "根 5 允许 (-∞,∞)，它是所有区间的全集；后续每个节点的区间都是这个区间与若干祖先约束求交的结果，只会更窄。"
            },
            {
              id: "hs-r2",
              title: "左侧 (-∞,5)",
              detail:
                "所有左子树节点共享上界 5；哪怕某个节点是 4 的右孩子，它也仍然必须小于 5，这就是祖先约束不会失效的原因。"
            },
            {
              id: "hs-r3",
              title: "右侧 (5,∞)",
              detail:
                "所有右子树节点共享下界 5；节点 3 深处的错误正是击穿了这个下界，而不是它父亲 6 的下界，所以区间必须一路传下去。"
            },
            {
              id: "hs-r4",
              title: "再收一层 (5,6)",
              detail:
                "6 是右子树节点，它的左孩子还要小于 6，于是区间变成 (5,6)；这是两个祖先约束的交集，只剩中间一小段，任何越界值都会暴露。"
            },
            {
              id: "hs-r5",
              title: "3 落在区间外",
              detail:
                "3 不在 (5,6) 内，所以判定失败；数轴上区间一层层收窄，节点值必须始终落在最内层的区间里，这个几何图像比父子比较直观得多。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "valid", label: "满足区间" },
        { name: "invalid", label: "越界节点" }
      ]
    },
    {
      id: "fig-inorder",
      title: "中序序列：BST 的另一种等价判定",
      instruction: "点击中序序列上的每个值与迭代栈热点；切换“序列输出 / 栈快照”视角，观察为什么只需比较 prev。",
      caption: "中序严格递增 ⇔ 每个节点都大于左侧所有值、小于右侧所有值。",
      svgModes: [
        {
          id: "mode-sequence",
          label: "中序输出：4,5,3,6,7",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序序列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">中序遍历 [5,4,6,null,null,3,7] 的输出</text>
  <g data-hotspot="hs-v4" tabindex="0">
    <rect x="70" y="90" width="110" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="125" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <text x="125" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">prev=-∞ ✓</text>
  </g>
  <g data-hotspot="hs-v5" tabindex="0">
    <rect x="200" y="90" width="110" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="255" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <text x="255" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">prev=4 ✓</text>
  </g>
  <g data-hotspot="hs-v3" tabindex="0">
    <rect x="330" y="90" width="110" height="50" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="385" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
    <text x="385" y="160" text-anchor="middle" font-size="11" fill="var(--algo-error-border)">prev=5 ✗</text>
  </g>
  <g data-hotspot="hs-v6" tabindex="0">
    <rect x="460" y="90" width="110" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="515" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">6</text>
    <text x="515" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">未访问</text>
  </g>
  <g data-hotspot="hs-v7" tabindex="0">
    <rect x="590" y="90" width="110" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="645" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">7</text>
    <text x="645" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">未访问</text>
  </g>
  <g data-hotspot="hs-drop" tabindex="0">
    <rect x="80" y="220" width="600" height="60" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="245" text-anchor="middle" font-size="13" fill="var(--text-primary)">5 → 3 出现下降：3 ≤ prev</text>
    <text x="380" y="267" text-anchor="middle" font-size="12" fill="var(--text-secondary)">一旦下降，立刻返回 false，无需继续</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-v4",
              title: "第一个值 4",
              detail:
                "中序最左的节点是 4，prev 初始为 -∞，任何值都大于它；序列从一个很小的哨兵开始，避免第一个元素被误判。"
            },
            {
              id: "hs-v5",
              title: "第二个值 5",
              detail:
                "5 是根，在左子树之后访问；5 大于 prev=4，序列保持递增，prev 更新为 5，然后继续向右子树，顺序完全符合“左根右”的定义。"
            },
            {
              id: "hs-v3",
              title: "第三个值 3：下降",
              detail:
                "3 是 6 的左孩子，却比 prev=5 小；中序出现下降，说明有一个节点落在了不该在的位置，直接判定非法并停止搜索。"
            },
            {
              id: "hs-v6",
              title: "第四个值 6",
              detail:
                "6 是 3 的父亲；若 3 处没有提前返回，6 会继续比较，但 6 大于 prev=3 也无法修复已经发生的下降，所以提前终止更高效。"
            },
            {
              id: "hs-v7",
              title: "第五个值 7",
              detail:
                "7 是最大值，最后访问；完整序列 4,5,3,6,7 不是递增的，问题出在 5 与 3 之间，这个结论与上下界法的判定完全一致。"
            },
            {
              id: "hs-drop",
              title: "下降即反例",
              detail:
                "严格递增等价于 BST：若存在下降，则后访问的节点一定在某个祖先的右子树里却比祖先小；若没有下降，每个节点都大于左侧、小于右侧。"
            }
          ]
        },
        {
          id: "mode-stack",
          label: "迭代栈快照：一路向左压栈",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="迭代栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">迭代中序：不断压左孩子，弹出后转向右孩子</text>
  <g data-hotspot="hs-stack" tabindex="0">
    <rect x="90" y="80" width="160" height="200" rx="10" fill="none" stroke="var(--algo-active-border)" stroke-width="2"/>
    <rect x="96" y="240" width="148" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="170" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">5</text>
    <rect x="96" y="202" width="148" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="170" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
    <rect x="96" y="164" width="148" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="170" y="186" text-anchor="middle" font-size="13" fill="var(--text-primary)">6</text>
    <rect x="96" y="126" width="148" height="34" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="170" y="148" text-anchor="middle" font-size="13" fill="var(--text-primary)">3（栈顶）</text>
  </g>
  <g data-hotspot="hs-push" tabindex="0">
    <rect x="320" y="90" width="340" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="490" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">压栈：node = node.left，直到空</text>
  </g>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="320" y="150" width="340" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="490" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出栈顶：3 是中序下一个</text>
  </g>
  <g data-hotspot="hs-prev" tabindex="0">
    <rect x="320" y="210" width="340" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="490" y="238" text-anchor="middle" font-size="13" fill="var(--text-primary)">比较 3 ≤ prev(5) → 返回 false</text>
  </g>
  <g data-hotspot="hs-space" tabindex="0">
    <rect x="320" y="270" width="340" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="490" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈深 = 树高，最坏 O(n)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-stack",
              title: "栈里是未访问的祖先",
              detail:
                "栈从底到顶是 5、4、6、3，正好是一条“还没输出根”的路径；每个元素都代表一个等待右转的节点，弹出顺序就是中序。"
            },
            {
              id: "hs-push",
              title: "先一路向左",
              detail:
                "内层 while 不断压入左孩子，直到为空；这样栈顶永远是最左的未访问节点，也就是下一个中序元素，顺序不会乱。"
            },
            {
              id: "hs-pop",
              title: "弹出即访问",
              detail:
                "弹出 3 就把它加入中序序列；此时它的左子树已经全部访问完，弹栈动作恰好对应“左完成、轮到根”，这一步等价于访问根。"
            },
            {
              id: "hs-prev",
              title: "prev 维护上一个值",
              detail:
                "prev 是上一次弹出的值 5；3 不大于 5，说明序列下降，立刻返回 false，不需要再访问右子树，提前终止能省下大量工作。"
            },
            {
              id: "hs-space",
              title: "空间取决于树高",
              detail:
                "栈最多压到最深路径，长度等于树高；平衡树 O(log n)，斜树 O(n)。这也解释了为什么链状树要小心递归与栈深度，必要时改迭代。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "visited", label: "已输出" },
        { name: "pending", label: "栈中待访问" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-bounds",
      title: "主解法：带上下界的递归",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景在树上演示 (low, high) 区间检查：每个节点显示自己的合法区间，向左上界收紧、向右下界收紧；一旦越界立即变红并提前返回。每帧同步高亮 Python/JS 代码，并说明区间来自哪些祖先。",
      presets: [
        { label: "常规：2,1,3", value: "2,1,3", explanation: "三个节点的小合法 BST，根 2、左 1、右 3。" },
        { label: "边界：3,2,null,1", value: "3,2,null,1", explanation: "退化成左斜链的合法 BST，深度最大。" },
        { label: "反直觉：5,4,6,null,null,3,7", value: "5,4,6,null,null,3,7", explanation: "只看父子会误判合法，实际 3 小于祖先 5。" }
      ],
      inputHint: {
        hint: "输入层序数组，空位用 null 占位，例如：5,4,6,null,null,3,7",
        placeholder: "例如: 5,4,6,null,null,3,7",
        example: "5,4,6,null,null,3,7",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、根为 null、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "定义带区间的检查函数。",
          "3": "空节点返回 true。",
          "4": "空树是合法 BST。",
          "5": "必须严格落在开区间内。",
          "6": "越界即判非法。",
          "7": "左子树收紧上界，右子树收紧下界。",
          "8": "根从无限区间开始。"
        },
        js: {
          "2": "带 low/high 的检查函数。",
          "3": "空节点合法。",
          "4": "越界返回 false。",
          "5": "左右分别收紧一侧。",
          "7": "初始区间为全体实数。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：每个节点都必须在祖先给出的开区间 (low, high) 内。",
      quizPromptCount: 1,
      ariaLabel: "验证 BST 动画舞台：树节点显示上下界徽章，越界节点变红并提前终止。"
    },
    {
      id: "scene-contrast-inorder",
      title: "对照：中序序列必须严格递增",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景用数值时间轴演示另一种等价解法：中序遍历，把每个访问值作为区间点追加到轴上，prev 是上一个值；只要新值不大于 prev，就在轴上表现为向左倒退，立即判非法。",
      presets: [
        { label: "常规：2,1,3", value: "2,1,3", explanation: "中序 1,2,3 严格递增。" },
        { label: "边界：3,2,null,1", value: "3,2,null,1", explanation: "中序 1,2,3，斜链也合法。" },
        { label: "反直觉：5,4,6,null,null,3,7", value: "5,4,6,null,null,3,7", explanation: "中序 4,5,3,6,7，在 3 处下降。" }
      ],
      inputHint: {
        hint: "输入层序数组，空位用 null 占位，例如：2,1,3",
        placeholder: "例如: 2,1,3",
        example: "2,1,3",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、根为 null、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "prev 初始为负无穷。",
          "3": "中序递归。",
          "5": "空节点合法。",
          "7": "左子树不合法则提前返回。",
          "9": "出现下降即非法。",
          "11": "更新 prev。",
          "12": "继续右子树。",
          "13": "从根开始。"
        },
        js: {
          "2": "prev 初始为 -Infinity。",
          "4": "空节点返回 true。",
          "5": "左子树优先。",
          "6": "下降即非法。",
          "7": "更新 prev。",
          "8": "转向右子树。",
          "10": "入口调用。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：已访问的中序序列严格递增，prev 是其中最大值。",
      quizPromptCount: 1,
      ariaLabel: "中序验证 BST 动画舞台：数值时间轴逐点向右延伸，出现下降时红点报警。"
    }
  ],

  pitfalls: [
    {
      title: "只比较父子节点",
      badHtml: "<p>错误做法：只检查 left.val &lt; node.val &lt; right.val。</p>",
      goodHtml: "<p>正确做法：把区间 (low, high) 传给孩子。</p>",
      badCode: "def valid(node):\n    if not node: return True\n    if node.left and node.left.val >= node.val: return False\n    if node.right and node.right.val <= node.val: return False\n    return valid(node.left) and valid(node.right)",
      goodCode: "def check(node, low, high):\n    if not node: return True\n    if node.val <= low or node.val >= high: return False\n    return check(node.left, low, node.val) and check(node.right, node.val, high)",
      why: "[5,4,6,null,null,3,7] 中 3 是 6 的左孩子，父子检查通过，但 3 小于祖父 5；必须携带全部祖先的约束。"
    },
    {
      title: "中序比较对象写错或忘记更新 prev",
      badHtml: "<p>错误做法：每次都和根比较，或比较后不更新 prev。</p>",
      goodHtml: "<p>正确做法：与上一个访问值比较，然后立刻更新。</p>",
      badCode: "if node.val <= root.val:\n    return False\n# 没有 prev = node.val",
      goodCode: "if node.val <= prev:\n    return False\nprev = node.val",
      why: "中序的正确性依赖“上一个访问值”，不是根；不更新 prev 会让第二个之后的元素都拿同一个旧值比较。"
    },
    {
      title: "哨兵用 0 或 -1 导致负数误判",
      badHtml: "<p>错误做法：prev 初始化为 0，遇到负数节点就判非法。</p>",
      goodHtml: "<p>正确做法：prev 初始化为 -∞（或 None 特判）。</p>",
      badCode: "prev = 0\n# 树 [-5] 会误判为非法",
      goodCode: "prev = float(\"-inf\")\n# 或 prev = None，第一个节点直接通过",
      why: "节点值可能是任意 32 位整数，包括负数和 0；哨兵必须小于所有可能值，或者用 None 特判。"
    }
  ],

  interview: [
    {
      question: "为什么上下界要用开区间、严格不等式？",
      answer:
        "BST 要求左子树严格小于根、右子树严格大于根。若用闭区间 low <= val <= high，重复值会被误判合法。LeetCode 98 的约定是重复值非法，所以写 val <= low || val >= high 就返回 false。若业务允许重复，要事先约定重复值归左还是归右。",
      followUp: "如果允许重复且约定“左 ≤ 根 < 右”，代码怎么改？"
    },
    {
      question: "中序解法怎么写成迭代版？",
      answer:
        "用显式栈：先把当前节点及其所有左孩子压栈，弹出栈顶作为下一个中序值，与 prev 比较后更新 prev，再转向它的右孩子，重复。时间 O(n)，空间 O(h)。迭代版在链状树上不会爆递归栈，更稳。",
      followUp: "Morris 遍历能把空间降到 O(1) 吗？"
    },
    {
      question: "Morris 中序遍历如何做到 O(1) 空间？",
      answer:
        "利用叶子节点的空右指针建“线索”：对当前节点，找左子树最右节点，把它的 right 指向当前节点；第二次回到当前节点时再断开线索。每个节点被访问两次，时间仍 O(n)，但会临时修改树结构，并发场景要小心。",
      followUp: "Morris 遍历验证 BST 时，prev 什么时候更新？"
    }
  ],

  quiz: [
    {
      question: "为什么只比较父子节点不够？",
      options: ["祖先的约束可能被后代违反", "父子比较太慢", "空节点没有值"],
      answerIndex: 0,
      explanation: "例如 [5,4,6,null,null,3,7] 中 3 小于祖先 5，父子检查却通过。"
    },
    {
      question: "检查左子树时区间如何变化？",
      options: ["上界收紧为当前值", "下界收紧为当前值", "区间不变"],
      answerIndex: 0,
      explanation: "左子树所有值都小于当前节点，所以 high 变成 node.val。"
    },
    {
      question: "中序解法中 prev 的作用是？",
      options: ["记录上一个访问值以便比较", "记录根节点", "记录栈深度"],
      answerIndex: 0,
      explanation: "中序必须严格递增，只需比较当前值与上一个访问值。"
    },
    {
      question: "空树是合法 BST 吗？",
      options: ["是，返回 true", "否，返回 false", "取决于节点值"],
      answerIndex: 0,
      explanation: "没有节点就没有违反条件的情况，递归基线返回 true。"
    }
  ],

  relatedProblems: [
    { id: "lc0108", reason: "把有序数组建成 BST，正好是本题判定的逆过程。" },
    { id: "lc0230", reason: "BST 第 K 小依赖中序序列，与本题的中序判定同源。" },
    { id: "lc0094", reason: "中序遍历是本题对照场景的核心，可先熟悉遍历本身。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
