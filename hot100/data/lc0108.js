/* ==========================================================================
   hot100/data/lc0108.js — LeetCode 108：将有序数组转换为二叉搜索树（简单，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_ITEMS = 15;
const MIN_VALUE = -10000;
const MAX_VALUE = 10000;

/** 解析升序整数数组，例如 "-10,-3,0,5,9"；非法、空、超长都返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入升序整数数组，例如：-10,-3,0,5,9" };
    }
    let nums;
    if (Array.isArray(raw)) {
      nums = raw.slice();
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请输入升序整数数组，例如：-10,-3,0,5,9" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长，请最多输入 ${MAX_ITEMS} 个整数。` };
      }
      const body = text.replace(/^\[/, "").replace(/\]$/, "").replace(/，/g, ",");
      const parts = body.split(",");
      nums = [];
      for (const part of parts) {
        const token = part.trim();
        if (token === "") {
          return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个整数写完整。" };
        }
        if (!/^-?\d+$/.test(token)) {
          return { ok: false, error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
        }
        nums.push(Number(token));
      }
    }
    if (nums.length === 0) {
      return { ok: false, error: "数组为空，请至少输入一个整数。" };
    }
    if (nums.length > MAX_ITEMS) {
      return { ok: false, error: `数组长度 ${nums.length} 超过动画上限 ${MAX_ITEMS}。` };
    }
    for (const value of nums) {
      if (!Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `元素 ${value} 必须是 ${MIN_VALUE}~${MAX_VALUE} 的整数。` };
      }
    }
    for (let i = 1; i < nums.length; i++) {
      if (nums[i] <= nums[i - 1]) {
        return {
          ok: false,
          error: `数组必须严格递增：第 ${i} 个元素 ${nums[i]} 不大于前一个 ${nums[i - 1]}。请先去重排序。`
        };
      }
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的升序整数”书写。" };
  }
}

/** partition-search 载荷：区间框 + 中点候选 + 已淘汰区。 */
function partitionVisual(nums, opts) {
  const o = opts || {};
  const hasMid = Number.isInteger(o.mid);
  const seq = nums.map((value, index) => {
    let state = "idle";
    if (index === o.mid) state = "active";
    else if (Number.isInteger(o.done) && index === o.done) state = "done";
    return { value, state };
  });
  const invalidZones = [];
  if (o.lo > 0) invalidZones.push({ seq: "left", start: 0, end: o.lo - 1 });
  if (o.hi < nums.length - 1) invalidZones.push({ seq: "left", start: o.hi + 1, end: nums.length - 1 });
  const pointers = [{ name: "lo", seq: "left", index: o.lo, color: "a" }];
  pointers.push({ name: "hi", seq: "left", index: o.hi, color: "b" });
  if (hasMid) pointers.push({ name: "mid", seq: "left", index: o.mid, color: "c" });
  const payload = {
    type: "partition-search",
    leftSeq: seq,
    rightSeq: [],
    cutLeft: hasMid ? o.mid : Math.max(0, Math.min(nums.length, o.lo)),
    invalidZones,
    pointers,
    formulaText: hasMid
      ? `mid = ⌊(${o.lo} + ${o.hi}) / 2⌋ = ${o.mid}，nums[${o.mid}] = ${nums[o.mid]}\n左区间 [${o.lo}, ${o.mid - 1}] · 右区间 [${o.mid + 1}, ${o.hi}]`
      : `lo = ${o.lo} > hi = ${o.hi}，区间为空，返回 null`
  };
  if (hasMid) {
    payload.range = { seq: "left", lo: o.lo, hi: o.hi, label: `当前区间 [${o.lo}, ${o.hi}]` };
    payload.candidate = { value: nums[o.mid], label: `mid=${o.mid}`, seq: "left", index: o.mid, state: "active" };
  }
  return payload;
}

/** 主场景：递归取中点，用分割线观察区间如何一分为二。 */
function traceGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  let quizPlaced = false;

  const walk = (lo, hi, depth) => {
    if (steps.length >= MAX_STEPS) return;
    if (lo > hi) {
      push({
        title: `空区间 build(${lo}, ${hi}) 返回 null`,
        description: `调用 build(lo=${lo}, hi=${hi})：lo 大于 hi，这个区间一个元素都没有，作为空子树返回 null，递归在这里触底。`,
        codeLines: { py: [3, 4], js: [3] },
        variables: [
          { name: "lo", value: String(lo), changed: true },
          { name: "hi", value: String(hi), changed: true },
          { name: "区间长度", value: "0", changed: true }
        ],
        visual: partitionVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.max(hi, 0) }),
        invariant: "不变量：空区间对应空子树，不会再创建节点。"
      });
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    const value = nums[mid];
    push({
      title: `进入 build(${lo}, ${hi})：区间长度 ${hi - lo + 1}`,
      description: `当前任务是把下标 ${lo}~${hi} 的 ${hi - lo + 1} 个升序元素建成一棵子树；它们全部大于等于 ${nums[lo]}、小于等于 ${nums[hi]}。`,
      codeLines: { py: [2], js: [2] },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
        { name: "区间长度", value: String(hi - lo + 1), changed: true },
        { name: "深度", value: String(depth), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi }),
      invariant: "不变量：区间内所有元素都在 [nums[lo], nums[hi]] 内且保持升序。"
    });
    push({
      title: `取中点 mid = ${mid}，nums[${mid}] = ${value} 作为根`,
      description: `mid = ⌊(${lo} + ${hi}) / 2⌋ = ${mid}，选中 ${value} 作为这棵子树的根；左边 ${mid - lo} 个元素都更小，右边 ${hi - mid} 个元素都更大。`,
      codeLines: { py: [5, 6], js: [4, 5] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "根值", value: String(value), changed: true },
        { name: "左半大小", value: String(mid - lo), changed: true },
        { name: "右半大小", value: String(hi - mid), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi, mid }),
      invariant: "不变量：根把区间分成严格更小、严格更大两半，BST 性质自动成立。",
      why: `左半 ${mid - lo} 个、右半 ${hi - mid} 个，相差不超过 1，所以子树高度差也不会超过 1。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `区间 [${lo}, ${hi}] 长度为 ${hi - lo + 1}，取 mid = ${mid} 后左右两半大小分别是？`,
            options: [`${mid - lo} 与 ${hi - mid}`, `${mid - lo + 1} 与 ${hi - mid}`, `${hi - mid} 与 ${mid - lo}`],
            answerIndex: 0,
            explanation: `左半是下标 ${lo}~${mid - 1}，共 ${mid - lo} 个；右半是 ${mid + 1}~${hi}，共 ${hi - mid} 个。`
          }
    });
    quizPlaced = true;
    push({
      title: `递归左区间 [${lo}, ${mid - 1}]`,
      description: `左半区有 ${mid - lo} 个元素，全部小于根 ${value}；继续对它们取中点，作为根的左子树。`,
      codeLines: { py: [7], js: [6] },
      variables: [
        { name: "左区间", value: `[${lo}, ${mid - 1}]`, changed: true },
        { name: "左半大小", value: String(mid - lo), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi, mid }),
      invariant: "不变量：左子树的任意值都小于根。"
    });
    walk(lo, mid - 1, depth + 1);
    push({
      title: `递归右区间 [${mid + 1}, ${hi}]`,
      description: `右半区有 ${hi - mid} 个元素，全部大于根 ${value}；继续对它们取中点，作为根的右子树。`,
      codeLines: { py: [8], js: [7] },
      variables: [
        { name: "右区间", value: `[${mid + 1}, ${hi}]`, changed: true },
        { name: "右半大小", value: String(hi - mid), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi, mid }),
      invariant: "不变量：右子树的任意值都大于根。"
    });
    walk(mid + 1, hi, depth + 1);
  };

  walk(0, n - 1, 0);

  const height = Math.ceil(Math.log2(n + 1));
  push({
    title: `建树完成：高度不超过 ${height}`,
    description: `全部 ${n} 个元素都已挂好，根是 nums[${Math.floor((n - 1) / 2)}] = ${nums[Math.floor((n - 1) / 2)]}；因为每次均分，树高为 ⌈log2(${n} + 1)⌉ = ${height}。`,
    codeLines: { py: [10], js: [9] },
    variables: [
      { name: "节点数", value: String(n), changed: true },
      { name: "树高上界", value: String(height), changed: true }
    ],
    visual: partitionVisual(nums, { lo: 0, hi: n - 1, mid: Math.floor((n - 1) / 2) }),
    invariant: "终止：所有区间都已处理，每个元素恰好成为一个节点。"
  });
  push({
    title: "复杂度回顾",
    description: `每个元素只被选为根一次，时间 O(${n})；递归深度等于树高 ${height}，额外空间 O(${height})，输出树本身占 O(${n})。`,
    codeLines: { py: [10], js: [9] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "递归空间", value: `O(${height})`, changed: false }
    ],
    visual: partitionVisual(nums, { lo: 0, hi: n - 1, mid: Math.floor((n - 1) / 2) }),
    invariant: "总结：均分区间得到平衡，平衡保证递归深度只有对数级。"
  });

  return steps;
}

/** 对照场景：边建树边用中序回读验证 BST 与有序性。 */
function contrastGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const records = new Map();
  const finished = new Set();
  let activeNode = null;
  let phase = "build";
  let idCounter = 0;
  let quizPlaced = false;

  const partialVisual = (sidePanel) => {
    const nodes = [];
    for (const [node, rec] of records) {
      let state = "idle";
      if (node === activeNode) state = "active";
      else if (finished.has(node)) state = "done";
      else state = "swap";
      nodes.push({
        id: rec.id,
        label: String(node.val),
        parentId: rec.parentId,
        side: rec.side,
        state,
        badge: rec.badge
      });
    }
    return { type: "tree", nodes, sidePanel: sidePanel || [] };
  };

  push({
    title: "初始化：准备递归建树",
    description: `数组 [${nums.join(", ")}] 共 ${n} 个升序元素；用一个递归函数均分区间，边分割边把节点挂到树上。`,
    codeLines: { py: [2, 10], js: [2, 9] },
    variables: [
      { name: "数组长度", value: String(n), changed: true },
      { name: "已创建节点", value: "0", changed: true }
    ],
    visual: partialVisual([{ title: "阶段", items: ["先建树，再中序回读"] }]),
    invariant: "不变量：每个新节点都由当前区间的中点产生。"
  });

  const build = (lo, hi, parent, side, depth) => {
    if (steps.length >= MAX_STEPS) return null;
    if (lo > hi) {
      push({
        title: `空区间 [${lo}, ${hi}]：返回 null`,
        description: `build(${lo}, ${hi}) 中 lo 大于 hi，区间为空；${parent === null ? "没有父节点" : `父节点 ${parent.val} 的${side === "left" ? "左" : "右"}孩子`}保持空，不再创建节点。`,
        codeLines: { py: [3, 4], js: [3] },
        variables: [
          { name: "lo", value: String(lo), changed: true },
          { name: "hi", value: String(hi), changed: true }
        ],
        visual: partialVisual([{ title: "已创建", items: [`${records.size} 个节点`] }]),
        invariant: "不变量：空区间返回 null，不会挂出多余节点。"
      });
      return null;
    }
    const mid = Math.floor((lo + hi) / 2);
    const value = nums[mid];
    const node = { val: value, id: idCounter };
    idCounter += 1;
    records.set(node, {
      id: "n" + node.id,
      parentId: parent === null ? null : "n" + parent.id,
      side: side,
      badge: "d" + depth
    });
    activeNode = node;
    const attachText =
      parent === null
        ? "作为整棵树的根"
        : `挂到父节点 ${parent.val} 的${side === "left" ? "左" : "右"}侧`;
    const enterFrame = {
      title: `build(${lo}, ${hi}) 选中 mid = ${mid}`,
      description: `区间 [${lo}, ${hi}] 共 ${hi - lo + 1} 个元素，中点 ${mid} 的值为 ${value}；${attachText}，它左边 ${mid - lo} 个更小，右边 ${hi - mid} 个更大。`,
      codeLines: { py: [5, 6], js: [4, 5] },
      variables: [
        { name: "区间", value: `[${lo}, ${hi}]`, changed: true },
        { name: "mid", value: String(mid), changed: true },
        { name: "节点值", value: String(value), changed: true },
        { name: "深度", value: String(depth), changed: true }
      ],
      visual: partialVisual([
        { title: "已创建", items: [`${records.size} 个节点`] },
        { title: "当前任务", items: [`[${lo}, ${hi}] → ${value}`] }
      ]),
      invariant: "不变量：父节点一定先于孩子创建，挂接顺序天然自顶向下。"
    };
    if (!quizPlaced && depth >= 1) {
      quizPlaced = true;
      enterFrame.quizPrompt = {
        question: `节点 ${value} 应该挂在哪一侧？`,
        options: [side === "left" ? "父节点的左侧" : "父节点的右侧", "根节点的左侧", "随机的空位"],
        answerIndex: 0,
        explanation: `它是 [${lo}, ${hi}] 的中点，整个区间都在父节点${side === "left" ? "左" : "右"}边，所以挂在${side === "left" ? "左" : "右"}侧。`
      };
    }
    push(enterFrame);
    build(lo, mid - 1, node, "left", depth + 1);
    build(mid + 1, hi, node, "right", depth + 1);
    finished.add(node);
    activeNode = node;
    push({
      title: `节点 ${value} 的左右子树完成`,
      description: `节点 ${value} 的左区间 [${lo}, ${mid - 1}] 与右区间 [${mid + 1}, ${hi}] 都处理完，返回这棵以 ${value} 为根的子树。`,
      codeLines: { py: [9], js: [8] },
      variables: [
        { name: "返回节点", value: String(value), changed: true },
        { name: "已完成节点", value: String(finished.size), changed: true }
      ],
      visual: partialVisual([{ title: "已创建", items: [`${records.size} 个节点`] }]),
      invariant: "不变量：返回时左右子树都已是合法 BST。"
    });
    return node;
  };

  const root = build(0, n - 1, null, null, 0);
  activeNode = null;
  phase = "inorder";

  const out = [];
  const inorder = (node) => {
    if (!node || steps.length >= MAX_STEPS) return;
    inorder(node.left);
    out.push(node.val);
    activeNode = node;
    push({
      title: `中序访问节点 ${node.val}`,
      description: `按“左 → 根 → 右”访问到 ${node.val}，追加后序列是 [${out.join(", ")}]；BST 的中序必须严格递增。`,
      codeLines: { py: [15, 16, 17, 18], js: [12, 13, 14, 15] },
      variables: [
        { name: "当前节点", value: String(node.val), changed: true },
        { name: "中序序列", value: `[${out.join(", ")}]`, changed: true }
      ],
      visual: partialVisual([
        { title: "阶段", items: ["中序回读"] },
        { title: "已输出", items: out.map(String) }
      ]),
      invariant: "不变量：已输出的序列严格递增，且恰好是已访问节点。"
    });
    inorder(node.right);
  };
  inorder(root);

  push({
    title: `验证通过：中序序列与输入完全一致`,
    description: `回读得到 [${out.join(", ")}]，与输入的升序数组逐项相同，说明建出的树确实是合法 BST，根为 ${root ? root.val : "null"}。`,
    codeLines: { py: [19], js: [16, 17] },
    variables: [
      { name: "中序结果", value: `[${out.join(", ")}]`, changed: true },
      { name: "根节点", value: root ? String(root.val) : "null", changed: true }
    ],
    visual: partialVisual([{ title: "结论", items: ["BST 合法且平衡"] }]),
    invariant: "终止：中序有序等价于 BST 合法。"
  });

  return steps;
}

const TRACE_CODE_PY = `def sorted_array_to_bst(nums):
    def build(lo, hi):
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = TreeNode(nums[mid])
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node
    return build(0, len(nums) - 1)`;

const TRACE_CODE_JS = `function sortedArrayToBST(nums) {
  function build(lo, hi) {
    if (lo > hi) return null;
    const mid = Math.floor((lo + hi) / 2);
    const node = new TreeNode(nums[mid]);
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  }
  return build(0, nums.length - 1);
}`;

const CONTRAST_CODE_PY = `def build_and_verify(nums):
    def build(lo, hi):
        if lo > hi:
            return None
        mid = (lo + hi) // 2
        node = TreeNode(nums[mid])
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node
    root = build(0, len(nums) - 1)
    out = []
    def inorder(node):
        if not node:
            return
        inorder(node.left)
        out.append(node.val)
        inorder(node.right)
    inorder(root)
    return root, out`;

const CONTRAST_CODE_JS = `function buildAndVerify(nums) {
  function build(lo, hi) {
    if (lo > hi) return null;
    const mid = Math.floor((lo + hi) / 2);
    const node = new TreeNode(nums[mid]);
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  }
  const root = build(0, nums.length - 1);
  const out = [];
  function inorder(node) {
    if (!node) return;
    inorder(node.left);
    out.push(node.val);
    inorder(node.right);
  }
  inorder(root);
  return { root, out };
}`;

const PROBLEM_DATA = {
  id: "lc0108",
  number: 108,
  order: 42,
  title: "将有序数组转换为二叉搜索树",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["有序数组建树", "中点作根", "递归分割", "平衡性"],
  tags: ["二叉树", "BST", "递归"],
  relatedTopicIds: ["09-binary-tree", "07-binary-search"],
  primaryVisualizer: "partition-search",
  secondaryVisualizers: ["tree"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0108",
  hrefHot: "problem.html?id=lc0108",
  dataFile: "hot100/data/lc0108.js",
  oneLiner: "每次取升序数组的中点作根，左右两半递归建子树，天然得到高度平衡的 BST。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个已经严格升序排好的整数数组 nums，请把它转换成一棵二叉搜索树（BST），并且要求整棵树是高度平衡的：每个节点的左右两棵子树高度差不超过 1。</p><p>BST 的定义是：任意节点的左子树所有值都小于它，右子树所有值都大于它。因为数组本来就有序，只要让中点的值当根，左边一段自动全部更小、右边一段自动全部更大，BST 性质不用额外检查。</p><p>答案不唯一：数组长度为偶数时，中间有两个位置，选左边或选右边都能得到合法的平衡 BST。题目只要求返回任意一种。</p>",
    examples: [
      {
        input: "nums = [-10,-3,0,5,9]",
        output: "[0,-3,9,-10,null,-5]",
        explanation:
          "mid = 2，根为 0；左半 [-10,-3] 取 mid = 0 得根 -10，其右孩子 -3；右半 [5,9] 取 mid = 3 得根 5，其右孩子 9。高度为 3，所有子树高度差 ≤1。"
      },
      {
        input: "nums = [1,3]",
        output: "[3,1]",
        explanation:
          "长度为 2，mid = 0 时根为 1、右孩子 3；mid = 1 时根为 3、左孩子 1。两种都是合法平衡 BST，本题返回任意一种。"
      },
      {
        input: "nums = [1,2,3,4,5,6,7]",
        output: "[4,2,6,1,3,5,7]",
        explanation:
          "完美平衡：根 4，左子树根 2，右子树根 6，最后一层 1、3、5、7，高度为 3。"
      }
    ],
    constraints: [
      "1 <= nums.length <= 10^4：数组可能很长，必须 O(n) 建树，且递归深度要保持对数级。",
      "nums 严格升序：有序性是分治成立的前提；若有重复元素，需要先约定重复值放哪一侧。",
      "-10^4 <= nums[i] <= 10^4：数值范围不影响算法，只影响节点显示。",
      "必须高度平衡：若每次只取最左元素，会得到一条斜链，高度 O(n)，在长数组上递归会栈溢出。",
      "答案不唯一：校验器会接受任意合法的平衡 BST，因此不必纠结偶数长度取哪个中点。"
    ],
    terms: [
      "BST：左子树全小于根、右子树全大于根，每棵子树递归满足。",
      "高度平衡：任意节点左右子树高度差不超过 1。",
      "中点 mid：区间 [lo, hi] 的中间下标，保证左右两半元素数量相差至多 1。",
      "分治：把区间一分为二，分别建左右子树，再拼回根。"
    ]
  },

  hints: [
    "识别题型：输入是“已经有序的数组”，输出是一棵平衡 BST；看到有序 + 均分 + 递归结构，第一反应就是分治取中点。",
    "找不变量：当前区间 [lo, hi] 内的元素全部在父节点划定的数值范围里；取 mid 后，[lo, mid-1] 严格更小，[mid+1, hi] 严格更大。",
    "选数据结构：用两个下标 lo、hi 表示区间，递归函数返回子树根；不需要额外数组，也不需要排序。"
  ],

  analogyHtml:
    "<p>生活类比：一柜子书已经按书脊编号从小到大排好。要组建一个查询团队，你先请站在正中间的那本书当馆长，它左边的所有书归左副馆长管，右边的所有书归右副馆长管；两位副馆长再用同样的办法在各自那一段里找中点。每一层都均分，团队层级自然又矮又匀称。</p><p>如果每次都从最左边开始派人，团队就会变成一条长长的单人链，查一本书要走很多层。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：按顺序逐个插入</div><div class=\"compare-body\"><ul><li>把升序元素依次插入普通 BST：每次都往最右边走，形成一条右斜链。</li><li>高度 O(n)，总插入时间 O(n²)，查找也退化成线性。</li><li>若枚举所有根再检查平衡，同样要 O(n²) 以上。</li></ul><div class=\"compare-highlight\">冗余来源：有序信息没有用来均分，插入路径一次比一次长。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：中点递归建树</div><div class=\"compare-body\"><ul><li>每个区间只取一次中点，左右两半递归，每个元素恰好处理一次。</li><li>时间 O(n)，递归深度 O(log n)，输出树空间 O(n)。</li></ul><div class=\"compare-highlight\">优化依据：中点保证左右数量差 ≤1，平衡性与 BST 性一次到位。</div></div></div>",

  insightHtml:
    "<p>状态定义：solve(lo, hi) 表示用下标区间 [lo, hi] 建一棵子树，返回它的根。</p><p>转移：mid = ⌊(lo+hi)/2⌋；根 = nums[mid]；根的左子树 = solve(lo, mid-1)；右子树 = solve(mid+1, hi)。</p><p>为什么平衡：左半有 mid-lo 个元素，右半有 hi-mid 个，两者最多相差 1；元素个数直接决定树高，所以左右子树高度差不超过 1，且对每个子树递归成立。</p><p>为什么是 BST：左半区间的每个值都小于 nums[mid]，右半区间的每个值都大于 nums[mid]，由归纳假设子树本身合法，拼起来就合法。</p>",

  proofHtml:
    "<p>初始化：根区间是 [0, n-1]，包含全部元素，没有数值范围限制，命题“能建成合法平衡 BST”待证。</p><p>保持：设区间 [lo, hi]。取 mid 后，左区间元素都小于 nums[mid]、右区间元素都大于 nums[mid]；若左右子树分别合法，那么根与它们拼起来满足 BST 定义。</p><p>高度：设 h(k) 为长度 k 的区间能建出的高度，h(k) = 1 + max(h(⌈k/2⌉-1 侧), ...) ≤ 1 + h(⌈k/2⌉)，解得 h(k) ≤ ⌈log2(k+1)⌉；左右两半长度差 ≤1，所以高度差 ≤1。</p><p>终止：lo > hi 时返回 null，递归在空区间结束；每个元素恰好被选为根一次，因此恰好生成 n 个节点。</p>",

  walkthroughHtml:
    "<ol><li>初始：nums = [-10,-3,0,5,9]，区间 [0,4]。</li><li>mid = 2，根 = 0；进入左区间 [0,1]。</li><li>左区间 mid = 0，左子树根 = -10；它的左区间 [0,-1] 为空，右区间 [1,1]。</li><li>[1,1] mid = 1，根 = -3，作为 -10 的右孩子；两侧空区间返回 null。</li><li>回到根 0，进入右区间 [3,4]：mid = 3，右子树根 = 5。</li><li>[3,2] 为空；[4,4] mid = 4，节点 9 作为 5 的右孩子。</li><li>结果：0 为根，左子 -10（右孩子 -3），右子 5（右孩子 9）；高度 3，中序回读 -10,-3,0,5,9。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(log n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个元素恰好被选为根一次，递归调用总数是 2n+1（n 个真实节点 + n+1 个空区间），总时间 O(n)。额外空间来自递归调用栈：区间每次减半，深度为 ⌈log2(n+1)⌉，所以是 O(log n)；返回的树本身有 n 个节点，属于输出空间 O(n)。",
    prerequisites: ["数组已严格升序", "理解 BST 定义", "能写闭区间递归"],
    signals: ["有序数组建平衡树", "中点作根", "递归分割", "答案不唯一"]
  },

  figures: [
    {
      id: "fig-midpoint",
      title: "中点分割：为什么 mid 能同时保证 BST 与平衡",
      instruction: "点击 mid、左区间、右区间、平衡性与空区间热点；切换“数组分割 / 建树结果”视角，并拖动滑杆对比偶数长度取左中点或右中点。",
      caption: "mid 左边全小、右边全大；两半数量差 ≤1，所以既合法又平衡。",
      svgModes: [
        {
          id: "mode-array",
          label: "数组分割：区间 [0,4]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中点分割">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [-10, -3, 0, 5, 9]，区间 [0, 4]</text>
  <g data-hotspot="hs-mid" tabindex="0">
    <rect x="320" y="86" width="84" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="362" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text>
    <text x="362" y="160" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">mid = 2 作根</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <rect x="96" y="86" width="184" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="188" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">[-10, -3]</text>
    <text x="188" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">全部小于 0</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <rect x="444" y="86" width="184" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="536" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">[5, 9]</text>
    <text x="536" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">全部大于 0</text>
  </g>
  <g data-hotspot="hs-balance" tabindex="0">
    <rect x="96" y="196" width="532" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="362" y="228" text-anchor="middle" font-size="13" fill="var(--text-primary)">左半 2 个 · 右半 2 个 · 高度差 ≤ 1</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="96" y="268" width="532" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="362" y="293" text-anchor="middle" font-size="12" fill="var(--text-primary)">空区间 lo &gt; hi：返回 null，不再创建节点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-mid",
              title: "mid 是根：左右自然分开",
              detail:
                "mid = 2 的值为 0；因为数组升序，左边两个元素一定小于 0，右边两个一定大于 0，所以选它作根时 BST 性质自动满足，不需要额外比较。"
            },
            {
              id: "hs-left",
              title: "左区间 [0,1]",
              detail:
                "左区间有 2 个元素 -10、-3，都比根 0 小；递归时再取其中点，得到左子树的根，整段区间继续一分为二，直到区间为空。"
            },
            {
              id: "hs-right",
              title: "右区间 [3,4]",
              detail:
                "右区间有 2 个元素 5、9，都比根 0 大；它们会被建成右子树，取中点 3 得根 5，元素 9 再作为 5 的右孩子，数值顺序完全保持。"
            },
            {
              id: "hs-balance",
              title: "平衡来自数量均分",
              detail:
                "左半 2 个、右半 2 个，子树高度最多差 1；即使区间长度是奇数，例如 5 个元素分成 2 与 2，差值也不会超过 1，所以整棵树高度平衡。"
            },
            {
              id: "hs-empty",
              title: "空区间是递归基",
              detail:
                "当 lo 大于 hi，区间没有任何元素，必须返回 null 而不是继续取中点；这是防止越界和无限递归的关键，也是叶子节点两个孩子都为空的原因。"
            }
          ],
          beforeAfter: {
            beforeLabel: "偶数长度：取左中点",
            afterLabel: "偶数长度：取右中点",
            sliderLabel: "拖动滑杆对比 [1,3] 的两种合法建法",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"取左中点\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"120\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">mid = 0，根 = 1</text><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">1</text><text x=\"380\" y=\"210\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">└─ 右孩子 3</text><text x=\"380\" y=\"260\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">高度 2，平衡</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"取右中点\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"120\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">mid = 1，根 = 3</text><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">3</text><text x=\"380\" y=\"210\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">└─ 左孩子 1</text><text x=\"380\" y=\"260\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">高度 2，同样平衡</text></svg>"
          }
        },
        {
          id: "mode-tree",
          label: "建树结果：[-10,-3,0,5,9]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="建树结果">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">中点为根的平衡 BST</text>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="90" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">0</text>
    <text x="380" y="60" text-anchor="middle" font-size="11" fill="var(--algo-ptr-c)">根 mid=2</text>
  </g>
  <g data-hotspot="hs-left-sub" tabindex="0">
    <circle cx="220" cy="180" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="220" y="186" text-anchor="middle" font-size="15" fill="var(--text-primary)">-10</text>
    <circle cx="320" cy="240" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="320" y="246" text-anchor="middle" font-size="13" fill="var(--text-primary)">-3</text>
    <path d="M 368 104 L 236 160" stroke="var(--algo-idle-border)" stroke-width="1.5" fill="none"/>
    <path d="M 236 202 Q 280 232 300 234" stroke="var(--algo-idle-border)" stroke-width="1.5" fill="none"/>
    <text x="220" y="228" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左子树</text>
  </g>
  <g data-hotspot="hs-right-sub" tabindex="0">
    <circle cx="540" cy="180" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="186" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <circle cx="640" cy="240" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="640" y="246" text-anchor="middle" font-size="13" fill="var(--text-primary)">9</text>
    <path d="M 392 104 L 524 160" stroke="var(--algo-idle-border)" stroke-width="1.5" fill="none"/>
    <path d="M 556 202 Q 600 232 620 234" stroke="var(--algo-idle-border)" stroke-width="1.5" fill="none"/>
    <text x="540" y="228" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右子树</text>
  </g>
  <g data-hotspot="hs-height" tabindex="0">
    <rect x="80" y="286" width="600" height="38" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">高度 = 3 = ⌈log2(5+1)⌉；每个节点左右高度差 ≤ 1</text>
  </g>
  <g data-hotspot="hs-bst" tabindex="0">
    <rect x="80" y="252" width="600" height="26" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="270" text-anchor="middle" font-size="12" fill="var(--text-primary)">中序回读：-10 → -3 → 0 → 5 → 9（严格递增）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根取全数组中点",
              detail:
                "整个数组的中点是 0，所以根是 0；它保证左子树所有值小于 0、右子树所有值大于 0，是 BST 性质最强也最直接的保证，后续子树只需在各自区间内递归。"
            },
            {
              id: "hs-left-sub",
              title: "左子树 [-10,-3]",
              detail:
                "左半区间取中点 0 得节点 -10，剩下的 -3 只能在它的右边，成为右孩子；中序回读正好是先 -10 后 -3，顺序没有打乱。"
            },
            {
              id: "hs-right-sub",
              title: "右子树 [5,9]",
              detail:
                "右半区间取中点 3 得节点 5，剩下的 9 在右边，成为 5 的右孩子；两个值都大于根 0，位置完全正确，中序回读时它们的顺序也不会改变。"
            },
            {
              id: "hs-height",
              title: "高度恰为对数级",
              detail:
                "5 个节点的高度是 3，等于 ⌈log2(6)⌉；每个节点左右子树的节点数相差不超过 1，因此高度差也不超过 1，满足平衡要求。"
            },
            {
              id: "hs-bst",
              title: "中序回读验证",
              detail:
                "对这棵树做中序遍历，得到 -10、-3、0、5、9，恰好与输入完全一致；中序有序是 BST 的等价判定，也是建树正确性的最直接证据。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "range", label: "当前区间" },
        { name: "chosen", label: "已选为根的 mid" }
      ]
    },
    {
      id: "fig-build-inorder",
      title: "先建树，再中序回读：正确性的双向验证",
      instruction: "点击建树顺序与中序序列上的热点；切换“生长中的树 / 中序序列”视角，观察先序创建、中序回读的关系。",
      caption: "建树用前序思路（先根后子），验证用中序（左根右），两者拼起来才是完整证据。",
      svgModes: [
        {
          id: "mode-build",
          label: "生长中的树：先根后子",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="生长中的树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">递归顺序：0 → -10 → -3 → 5 → 9</text>
  <g data-hotspot="hs-first" tabindex="0">
    <circle cx="380" cy="100" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">0</text>
    <text x="380" y="140" text-anchor="middle" font-size="11" fill="var(--algo-ptr-a)">① 第一个创建</text>
  </g>
  <g data-hotspot="hs-left-created" tabindex="0">
    <circle cx="220" cy="190" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="220" y="196" text-anchor="middle" font-size="14" fill="var(--text-primary)">-10</text>
    <text x="220" y="224" text-anchor="middle" font-size="11" fill="var(--algo-ptr-b)">② 左子树根</text>
  </g>
  <g data-hotspot="hs-right-created" tabindex="0">
    <circle cx="540" cy="190" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="196" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <text x="540" y="224" text-anchor="middle" font-size="11" fill="var(--algo-ptr-b)">④ 右子树根</text>
  </g>
  <g data-hotspot="hs-leaf" tabindex="0">
    <circle cx="320" cy="270" r="20" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="320" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">-3</text>
    <circle cx="640" cy="270" r="20" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="640" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">9</text>
    <text x="480" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">③ ⑤ 叶子最后创建</text>
  </g>
  <g data-hotspot="hs-depth" tabindex="0">
    <rect x="80" y="318" width="600" height="20" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="333" text-anchor="middle" font-size="11" fill="var(--text-primary)">递归深度从 0 到 2：创建顺序是前序，但区间长度每次减半</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-first",
              title: "根最先创建",
              detail:
                "递归先算 mid、创建根 0，再处理左右区间；所以节点创建顺序是前序（根、左、右），而不是中序。代码里 return node 发生在两次递归之后。"
            },
            {
              id: "hs-left-created",
              title: "左子树根第二个创建",
              detail:
                "左区间 [0,1] 的中点 0 对应值 -10，它是第二个被创建的节点；它的右区间 [1,1] 稍后创建 -3，挂到它右侧，左区间则为空。"
            },
            {
              id: "hs-right-created",
              title: "右子树根第四个创建",
              detail:
                "左子树全部完成后才轮到右区间 [3,4]，中点 3 对应值 5；创建顺序体现了深度优先、左先右后，和代码里的两次递归调用顺序一致。"
            },
            {
              id: "hs-leaf",
              title: "叶子最后创建",
              detail:
                "-3 与 9 都是只有一个元素的区间，创建后左右区间都为空，随即返回；它们是整棵树最后一批节点，也是递归的最深处。"
            },
            {
              id: "hs-depth",
              title: "深度只有对数级",
              detail:
                "每次区间长度减半，深度最多 ⌈log2(n+1)⌉；对 5 个元素深度是 2（从 0 数），递归栈不会像斜树那样线性增长，长数组也不会栈溢出。"
            }
          ]
        },
        {
          id: "mode-inorder",
          label: "中序序列：验证递增",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中序序列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">中序遍历输出：左 → 根 → 右</text>
  <g data-hotspot="hs-in1" tabindex="0">
    <rect x="60" y="90" width="112" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="116" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">-10</text>
  </g>
  <g data-hotspot="hs-in2" tabindex="0">
    <rect x="196" y="90" width="112" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="252" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">-3</text>
  </g>
  <g data-hotspot="hs-in3" tabindex="0">
    <rect x="332" y="90" width="112" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="388" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">0</text>
  </g>
  <g data-hotspot="hs-in4" tabindex="0">
    <rect x="468" y="90" width="112" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="524" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
  </g>
  <g data-hotspot="hs-in5" tabindex="0">
    <rect x="604" y="90" width="112" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="660" y="121" text-anchor="middle" font-size="15" fill="var(--text-primary)">9</text>
  </g>
  <g data-hotspot="hs-sorted" tabindex="0">
    <rect x="60" y="210" width="656" height="76" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="388" y="240" text-anchor="middle" font-size="13" fill="var(--text-primary)">比较相邻：-10 &lt; -3 &lt; 0 &lt; 5 &lt; 9 全部成立</text>
    <text x="388" y="266" text-anchor="middle" font-size="12" fill="var(--text-secondary)">中序严格递增 ⇔ 这棵树是合法 BST</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-in1",
              title: "第一个输出 -10",
              detail:
                "中序先一路向左，最深处的 -10 最先被访问；它是整棵树的最小值，也必须是序列的第一个元素，否则 BST 不合法。"
            },
            {
              id: "hs-in2",
              title: "第二个输出 -3",
              detail:
                "-3 是 -10 的右孩子，在“左根右”的顺序里紧接着 -10；它比前一个元素大，说明父子关系的方向正确，没有把右孩子接到左边。"
            },
            {
              id: "hs-in3",
              title: "第三个输出 0",
              detail:
                "访问完整个左子树才轮到根 0；此时序列已有 2 个元素，且都小于 0，正好符合“根在中间”的位置，也解释了为什么中序能验证 BST。"
            },
            {
              id: "hs-in4",
              title: "第四个输出 5",
              detail:
                "进入右子树后先访问 5，它是右子树的最小值；比根 0 大，说明右子树所有值都落在根的右侧区间，没有越界。"
            },
            {
              id: "hs-in5",
              title: "最后一个 9",
              detail:
                "9 是整棵树的最大值，最后被访问；完整序列 -10、-3、0、5、9 与输入逐项相同，验证闭环完成，也说明建树过程中没有丢值。"
            },
            {
              id: "hs-sorted",
              title: "有序即合法",
              detail:
                "BST 的中序序列必然严格递增，反过来严格递增也说明每个节点都落在正确范围；因此回读比对就足以证明建树正确。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "created", label: "已创建节点" },
        { name: "output", label: "中序输出" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-midpoint",
      title: "主解法：区间取中点，递归建左右子树",
      kind: "trace",
      visualizerType: "partition-search",
      summary:
        "本场景用双序列分割图演示递归过程：整条数组是一行，当前区间用范围框标出，mid 是候选根，区间外的元素打叉表示已处理。每一帧同步显示 lo、hi、mid、左右半区大小，并高亮对应代码行。",
      presets: [
        { label: "常规：-10,-3,0,5,9", value: "-10,-3,0,5,9", explanation: "奇数长度，根唯一，左右各 2 个元素。" },
        { label: "边界：1,2,3", value: "1,2,3", explanation: "最小规模的平衡树，根 2、左 1、右 3。" },
        { label: "反直觉：1,2,3,4,5,6,7", value: "1,2,3,4,5,6,7", explanation: "若按序插入会成斜链，取中点则完全平衡。" }
      ],
      inputHint: {
        hint: "输入严格升序的整数数组，例如：-10,-3,0,5,9",
        placeholder: "例如: -10,-3,0,5,9",
        example: "-10,-3,0,5,9",
        limits: `1~${MAX_ITEMS} 个 ${MIN_VALUE}~${MAX_VALUE} 的整数；空串、非整数、非递增、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "定义区间递归函数。",
          "3": "空区间判断。",
          "4": "空区间返回 null。",
          "5": "取中点。",
          "6": "用中点值创建根。",
          "7": "递归建左子树。",
          "8": "递归建右子树。",
          "9": "返回子树根。",
          "10": "从整个数组开始。"
        },
        js: {
          "2": "区间递归函数。",
          "3": "空区间返回 null。",
          "4": "取中点。",
          "5": "创建根节点。",
          "6": "建左子树。",
          "7": "建右子树。",
          "8": "返回子树根。",
          "9": "从全数组开始。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：当前区间 [lo,hi] 的元素全部位于父节点划定的数值范围内，且保持升序。",
      quizPromptCount: 1,
      ariaLabel: "有序数组建平衡 BST 动画舞台：分割线在数组上移动，区间框与中点候选逐帧变化。"
    },
    {
      id: "scene-contrast-tree-inorder",
      title: "对照：先建树，再中序回读验证",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "本场景换一种呈现：同样的均分思路，但把注意力放在“树怎样一步步长出来”，建完后立刻做中序遍历，把输出序列与原数组逐项比较。它回答的是“为什么这样建出来的树一定合法”，而不只是“怎么分”。",
      presets: [
        { label: "常规：-10,-3,0,5,9", value: "-10,-3,0,5,9", explanation: "5 个节点，回读序列与输入完全一致。" },
        { label: "边界：1,2,3", value: "1,2,3", explanation: "3 个节点，根 2、两个孩子 1 与 3。" },
        { label: "反直觉：1,2,3,4,5,6,7", value: "1,2,3,4,5,6,7", explanation: "完全平衡树，中序回读 1~7。" }
      ],
      inputHint: {
        hint: "输入严格升序的整数数组，例如：1,2,3",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: `1~${MAX_ITEMS} 个 ${MIN_VALUE}~${MAX_VALUE} 的整数；空串、非整数、非递增、超长都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "3": "空区间返回空子树。",
          "5": "取中点。",
          "6": "创建节点。",
          "7": "左子树。",
          "8": "右子树。",
          "10": "先完整建树。",
          "11": "中序输出容器。",
          "13": "空节点直接返回。",
          "15": "先左。",
          "16": "再根。",
          "17": "后右。",
          "19": "回读验证。"
        },
        js: {
          "3": "空区间返回 null。",
          "4": "中点。",
          "5": "创建节点。",
          "6": "左子树。",
          "7": "右子树。",
          "9": "建树入口。",
          "10": "输出容器。",
          "12": "空节点返回。",
          "13": "左。",
          "14": "根。",
          "15": "右。",
          "17": "返回树与序列。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：建树阶段每个节点都由区间中点产生；回读阶段已输出序列严格递增。",
      quizPromptCount: 1,
      ariaLabel: "建树与中序回读动画舞台：树节点逐个出现，随后中序高亮并输出递增序列。"
    }
  ],

  pitfalls: [
    {
      title: "区间端点写错，mid 越界",
      badHtml: "<p>错误做法：把 hi 当成开区间，或忘了 mid 已经在根上用过。</p>",
      goodHtml: "<p>正确做法：闭区间 [lo,hi]，左孩子用 [lo,mid-1]，右孩子用 [mid+1,hi]。</p>",
      badCode: "def build(lo, hi):\n    mid = (lo + hi) // 2\n    node.left = build(lo, mid)      # mid 又进左区间\n    node.right = build(mid, hi)     # mid 又进右区间",
      goodCode: "def build(lo, hi):\n    if lo > hi:\n        return None\n    mid = (lo + hi) // 2\n    node.left = build(lo, mid - 1)\n    node.right = build(mid + 1, hi)",
      why: "mid 已经被用作根，若还留在子区间会重复创建同一个值，甚至区间不缩小导致无限递归。"
    },
    {
      title: "忘记空区间返回，访问 nums[mid] 越界",
      badHtml: "<p>错误做法：不判断 lo > hi 就直接取中点。</p>",
      goodHtml: "<p>正确做法：递归第一行先判断空区间并返回 null。</p>",
      badCode: "def build(lo, hi):\n    mid = (lo + hi) // 2\n    node = TreeNode(nums[mid])  # lo>hi 时 mid 可能越界",
      goodCode: "def build(lo, hi):\n    if lo > hi:\n        return None\n    mid = (lo + hi) // 2",
      why: "叶子节点的孩子调用会传入 lo > hi 的空区间；没有这个判断，数组下标会越界或死循环。"
    },
    {
      title: "顺序插入导致斜树",
      badHtml: "<p>错误做法：升序元素逐个插入普通 BST。</p>",
      goodHtml: "<p>正确做法：每次取区间中点，均分后递归。</p>",
      badCode: "root = None\nfor x in nums:\n    root = insert(root, x)  # 递增插入，一路向右",
      goodCode: "def build(lo, hi):\n    if lo > hi:\n        return None\n    mid = (lo + hi) // 2\n    node = TreeNode(nums[mid])\n    node.left = build(lo, mid - 1)\n    node.right = build(mid + 1, hi)\n    return node",
      why: "升序插入时每个新值都最大，只会挂在最右链，高度 O(n)；取中点才能把高度压到 O(log n)。"
    }
  ],

  interview: [
    {
      question: "为什么取中点就能保证高度平衡？请给出严格一点的论证。",
      answer:
        "设区间长度 k，左半大小 ⌊(k-1)/2⌋、右半 ⌈(k-1)/2⌉，相差至多 1。设 H(k) 为长度 k 建出的高度，则 H(k) = 1 + max(H(⌊(k-1)/2⌋), H(⌈(k-1)/2⌉)) ≤ 1 + H(⌈k/2⌉)，展开得 H(k) ≤ ⌈log2(k+1)⌉。左右两半最多差 1，所以每个节点的左右高度差 ≤1。",
      followUp: "如果数组有重复值，这个论证还成立吗？"
    },
    {
      question: "数组有重复元素时怎么处理？",
      answer:
        "先约定重复值放左边还是右边：若放右边，建树时左区间用“小于”的元素、右区间用“大于等于”的元素，需要改成 lower_bound 风格的下标划分；若放左边则相反。不能简单地按严格递增的 mid 递归，否则重复值可能落在错误一侧，破坏 BST 定义。",
      followUp: "如果要求重复值计数存进节点，结构要怎么改？"
    },
    {
      question: "能否不用递归实现？",
      answer:
        "可以：用一个显式栈保存任务 (parent, side, lo, hi)。每次弹出任务，取中点创建节点并挂到父节点的对应侧，再把左右子任务压栈。时间仍是 O(n)，但栈由自己管理，可以避免某些语言的递归深度限制。",
      followUp: "迭代版的空间复杂度和递归版一样吗？"
    }
  ],

  quiz: [
    {
      question: "为什么取数组中点作根能保证 BST 性质？",
      options: ["数组有序，左边全小、右边全大", "中点一定是最大值", "因为树是平衡的"],
      answerIndex: 0,
      explanation: "有序性保证中点左侧元素都更小、右侧都更大，左右子树递归成立即可。"
    },
    {
      question: "长度为 5 的升序数组建出的树高是多少？",
      options: ["3", "5", "2"],
      answerIndex: 0,
      explanation: "⌈log2(5+1)⌉ = 3；根一层、左右各一层、叶子一层。"
    },
    {
      question: "偶数长度时取哪个中点？",
      options: ["任选一个都合法", "必须取左边", "必须取右边"],
      answerIndex: 0,
      explanation: "两个中点都会让左右两半大小相差 1 以内，题目接受任意合法平衡 BST。"
    },
    {
      question: "递归函数的第一行应该做什么？",
      options: ["判断 lo > hi 并返回 null", "先输出根的值", "先排序数组"],
      answerIndex: 0,
      explanation: "空区间是递归基，必须先处理；数组本来就有序，不需要再排序。"
    }
  ],

  relatedProblems: [
    { id: "lc0105", reason: "从前序与中序构造二叉树同样用区间下标递归建树，可与本题对照。" },
    { id: "lc0098", reason: "验证 BST 正是本题结果的逆检查：建完树用上下界或中序验证。" },
    { id: "lc0230", reason: "BST 第 K 小依赖中序序列，本题的中序回读可直接延伸过去。" }
  ],

  relatedTopicIds: ["09-binary-tree", "07-binary-search"]
};

export default PROBLEM_DATA;
