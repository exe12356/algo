/* ==========================================================================
   lc0078.js — LeetCode Hot 100 内容模块（子集）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;
const TRACE_BUDGET = 120;
const SIDE_BUDGET = 78;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0078Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入 1~8 个整数，用逗号或空格分隔，例如：1,2,3" };
    }
    if (s.length > 120) {
      return { ok: false, error: "输入过长：最多 8 个整数，请缩短后再试。" };
    }
    const parts = s.split(/[\s,，;；]+/).filter((p) => p !== "");
    if (parts.length > 8) {
      return { ok: false, error: "最多 8 个整数，当前有 " + parts.length + " 个，请减少元素。" };
    }
    const nums = [];
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) {
        return { ok: false, error: "“" + p + "”不是整数，请只输入 -99~99 的整数。" };
      }
      const value = Number(p);
      if (!Number.isFinite(value) || value < -99 || value > 99) {
        return { ok: false, error: "整数 " + p + " 超出范围，请保持在 -99~99 之间。" };
      }
      nums.push(value);
    }
    if (!nums.length) {
      return { ok: false, error: "至少需要 1 个整数，例如：1,2,3" };
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请用逗号分隔整数后重试。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function treeVisual(nodes, panel) {
  return { type: "tree", nodes, sidePanel: panel };
}

function maskVisual(nums, mask, bitIndex, subset) {
  const bits = nums.map((value, i) => ({
    value: (mask >> i) & 1 ? "1" : "0",
    state: i === bitIndex ? "active" : (mask >> i) & 1 ? "done" : "idle",
  }));
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, i) => ({
      value: String(value),
      state: i === bitIndex ? "active" : bitIndex > i ? "done" : "idle",
    })),
    pointers: [{ index: Math.max(0, bitIndex), name: "第 " + Math.max(0, bitIndex) + " 位", color: "a" }],
    auxRows: [
      { title: "二进制位（高位在右）", items: bits.map((b) => b.value) },
      { title: "mask = " + mask + " 的子集", items: subset.length ? subset.map((v) => String(v)) : ["空集"] },
    ],
  };
}

/* ------------------------------ 代码 ------------------------------ */

const TRACE_PY = `def subsets(nums):
    n = len(nums)
    result = []
    path = []

    def dfs(i):
        if i == n:
            result.append(path[:])
            return
        dfs(i + 1)  # 不选 nums[i]
        path.append(nums[i])
        dfs(i + 1)  # 选 nums[i]
        path.pop()  # 撤销

    dfs(0)
    return result`;

const TRACE_JS = `function subsets(nums) {
  const n = nums.length;
  const result = [];
  const path = [];
  function dfs(i) {
    if (i === n) {
      result.push(path.slice());
      return;
    }
    dfs(i + 1); // 不选 nums[i]
    path.push(nums[i]);
    dfs(i + 1); // 选 nums[i]
    path.pop(); // 撤销
  }
  dfs(0);
  return result;
}`;

const CONTRAST_PY = `def subsets_bitmask(nums):
    n = len(nums)
    result = []
    for mask in range(1 << n):
        subset = []
        for i in range(n):
            if mask & (1 << i):
                subset.append(nums[i])
        result.append(subset)
    return result`;

const CONTRAST_JS = `function subsetsBitmask(nums) {
  const n = nums.length;
  const result = [];
  for (let mask = 0; mask < (1 << n); mask += 1) {
    const subset = [];
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) subset.push(nums[i]);
    }
    result.push(subset);
  }
  return result;
}`;

/** 在代码文本中定位包含 marker 的行号（1-based），找不到时退回第 1 行。 */
function lineOf(code, marker) {
  const lines = String(code).split("\n");
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx >= 0 ? idx + 1 : 1;
}

const PY_LINE_COUNT = TRACE_PY.split("\n").length;
const JS_LINE_COUNT = TRACE_JS.split("\n").length;

function clampLine(line, total) {
  return Math.max(1, Math.min(total, line));
}

/* ------------------------------ trace：选/不选 ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const total = 1 << n;
  const steps = [];
  const nodes = [];
  const answers = [];
  let seq = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= TRACE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addNode = (label, parentId, edgeLabel, state, badge) => {
    const id = "n" + seq;
    seq += 1;
    nodes.push({ id, label, parentId: parentId || null, side: "child", edgeLabel, state, badge });
    return id;
  };

  const panel = (pathVals, i) => [
    { title: "当前路径", items: [pathVals.length ? "[" + pathVals.join(",") + "]" : "空集"] },
    { title: "决策下标", items: ["i = " + i + " / " + n] },
    { title: "已收集答案", items: answers.length ? answers.map((a) => "[" + a.join(",") + "]") : ["（还没有）"] },
  ];

  const rootId = addNode("∅", null, "", "active", "i=0");
  push({
    title: "初始化：从空集开始",
    description:
      "nums = [" + nums.join(", ") + "]，共 " + n + " 个元素；每个元素都有“选”与“不选”两条分支，所以最终会得到 2^" + n + " = " + total + " 个子集。根节点是空集，path 为空。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "def subsets"), PY_LINE_COUNT), clampLine(lineOf(TRACE_PY, "result = []"), PY_LINE_COUNT)],
      js: [clampLine(lineOf(TRACE_JS, "function subsets"), JS_LINE_COUNT), clampLine(lineOf(TRACE_JS, "const result"), JS_LINE_COUNT)],
    },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "path", value: "[]", changed: true },
      { name: "结果上限", value: "2^" + n + " = " + total, changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel([], 0)),
    invariant: "不变量：树中每条从根到当前节点的路径，正好对应一个“部分决定”的前缀子集。",
    annotation: "每个元素一次二选一",
  });

  const dfs = (i, pathVals, parentId) => {
    if (steps.length >= TRACE_BUDGET - 4) return;
    if (i === n) {
      const leafId = addNode("[" + pathVals.join(",") + "]", parentId, pathVals.length ? "选到底" : "一路不选", "done", "答案");
      answers.push(pathVals.slice());
      push({
        title: "叶子：第 " + answers.length + " 个子集 [" + pathVals.join(",") + "]",
        description:
          "i 走到 " + n + "，说明 " + n + " 个元素都做完决定了；把 path = [" + pathVals.join(", ") + "] 复制进 result，目前共 " + answers.length + " 个答案，还剩 " + (total - answers.length) + " 个待生成。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if i == n"), PY_LINE_COUNT), clampLine(lineOf(TRACE_PY, "result.append"), PY_LINE_COUNT)],
          js: [clampLine(lineOf(TRACE_JS, "if (i === n)"), JS_LINE_COUNT), clampLine(lineOf(TRACE_JS, "result.push"), JS_LINE_COUNT)],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "path", value: "[" + pathVals.join(",") + "]", changed: true },
          { name: "答案数", value: String(answers.length), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(pathVals, i)),
        why: "叶子必须复制 path 而不是直接存引用，否则后续 pop 会把已保存的答案一起改掉。",
        quizPrompt:
          answers.length === 1
            ? {
                question: "路径 [" + pathVals.join(",") + "] 已经走到叶子，它还会继续分叉吗？",
                options: ["不会，叶子就是一个完整子集", "会，还要对下一个元素二选一", "只有长度等于 n 才收答案"],
                answerIndex: 0,
                explanation: "i 走到 " + n + " 说明所有元素都决定完了，叶子路径就是完整子集，直接收进 result。",
              }
            : undefined,
        annotation: "第 " + answers.length + " 个答案入账",
      });
      return;
    }

    const nodeId = addNode("{" + pathVals.join(",") + "}", parentId, parentId ? "" : "", "active", "i=" + i);
    // 上一个活跃节点标记为已完成
    for (const node of nodes) if (node.id !== nodeId && node.state === "active") node.state = "done";
    push({
      title: "处理 nums[" + i + "] = " + nums[i] + "：先分支",
      description:
        "当前子集 [" + pathVals.join(",") + "]，还有 " + (n - i) + " 个元素没决定；以本节点为根的子树会贡献 2^" + (n - i) + " = " + (1 << (n - i)) + " 个子集，接下来先走“不选”，再走“选”。",
      codeLines: {
        py: [clampLine(lineOf(TRACE_PY, "def dfs"), PY_LINE_COUNT), clampLine(lineOf(TRACE_PY, "if i == n"), PY_LINE_COUNT)],
        js: [clampLine(lineOf(TRACE_JS, "function dfs"), JS_LINE_COUNT), clampLine(lineOf(TRACE_JS, "if (i === n)"), JS_LINE_COUNT)],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "path", value: "[" + pathVals.join(",") + "]", changed: false },
        { name: "子树叶子数", value: String(1 << (n - i)), changed: true },
      ],
      visual: treeVisual(nodes.slice(), panel(pathVals, i)),
      invariant: "不变量：进入本节点时，path 恰好是前 i 个元素的一个选择结果，长度等于 i。",
      annotation: "第 " + i + " 层：还剩 " + (n - i) + " 次二选一",
    });

    dfs(i + 1, pathVals, nodeId);

    if (steps.length < TRACE_BUDGET - 4) {
      pathVals.push(nums[i]);
      dfs(i + 1, pathVals, nodeId);
      pathVals.pop();
    }
  };

  dfs(0, [], rootId);

  push({
    title: "完成：共 " + answers.length + " 个子集",
    description:
      "所有分支走完，result 里有 " + answers.length + " 个子集：" + (answers.length ? answers.map((a) => "[" + a.join(",") + "]").join(" ") : "（空）") + "；恰好等于 2^" + n + " = " + total + "。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "dfs(0)"), PY_LINE_COUNT), clampLine(lineOf(TRACE_PY, "return result"), PY_LINE_COUNT)],
      js: [clampLine(lineOf(TRACE_JS, "dfs(0)"), JS_LINE_COUNT), clampLine(lineOf(TRACE_JS, "return result"), JS_LINE_COUNT)],
    },
    variables: [
      { name: "答案数", value: String(answers.length), changed: true },
      { name: "时间复杂度", value: "O(n · 2^n)", changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel([], n)),
  });

  const closers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "任一节点处，path 的长度都等于已处理元素个数 i，所以“选/不选”不会漏掉也不会重复：每个子集对应唯一一条长度为 " + n + " 的叶子路径，共 " + total + " 条。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "path.pop"), PY_LINE_COUNT)], js: [clampLine(lineOf(TRACE_JS, "path.pop"), JS_LINE_COUNT)] },
      variables: [{ name: "路径长度", value: String(n), changed: false }],
      visual: treeVisual(nodes.slice(), panel([], n)),
      invariant: "每个叶子对应且仅对应一个子集。",
    }),
    (k) => ({
      title: "复杂度拆解 " + (k + 1),
      description:
        "递归树有 2^(" + n + "+1) - 1 个节点；每个叶子复制长度最多 " + n + " 的路径，总时间 O(n · 2^n)，递归栈深度 " + n + "，输出本身占 2^n 个子集的空间。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "result.append"), PY_LINE_COUNT)], js: [clampLine(lineOf(TRACE_JS, "result.push"), JS_LINE_COUNT)] },
      variables: [{ name: "递归深度", value: String(n), changed: false }],
      visual: treeVisual(nodes.slice(), panel([], n)),
    }),
    (k) => ({
      title: "与位掩码对照 " + (k + 1),
      description:
        "同一个答案也能用 mask 从 0 数到 " + (total - 1) + " 得到：mask 的第 i 位是 1 就选 nums[i]。两种写法结果完全一致，区别只是一个靠栈、一个靠二进制计数。",
      codeLines: { py: [clampLine(lineOf(CONTRAST_PY, "for mask"), CONTRAST_PY.split("\n").length)], js: [clampLine(lineOf(CONTRAST_JS, "for (let mask"), CONTRAST_JS.split("\n").length)] },
      variables: [{ name: "mask 范围", value: "0 ~ " + (total - 1), changed: false }],
      visual: treeVisual(nodes.slice(), panel([], n)),
    }),
  ];

  let k = 0;
  while (steps.length < 15) {
    const frame = closers[k % closers.length](k);
    frame.stepIndex = steps.length;
    steps.push(frame);
    k += 1;
  }

  return steps;
}

/* ------------------------------ contrast：位掩码枚举 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const total = 1 << n;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= SIDE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "对照：用二进制数直接枚举",
    description:
      "n = " + n + "，一共只有 2^" + n + " = " + total + " 个 mask，从 0 数到 " + (total - 1) + "；mask 的第 i 位为 1 表示选 nums[i]，不需要递归栈。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "def subsets_bitmask"), CONTRAST_PY.split("\n").length), clampLine(lineOf(CONTRAST_PY, "for mask"), CONTRAST_PY.split("\n").length)],
      js: [clampLine(lineOf(CONTRAST_JS, "function subsetsBitmask"), CONTRAST_JS.split("\n").length), clampLine(lineOf(CONTRAST_JS, "for (let mask"), CONTRAST_JS.split("\n").length)],
    },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "mask 总数", value: String(total), changed: true },
    ],
    visual: maskVisual(nums, 0, -1, []),
    invariant: "不变量：每个 mask 唯一对应一个子集，0 到 " + (total - 1) + " 不重不漏。",
  });

  const checkBits = n <= 2;
  for (let mask = 0; mask < total; mask += 1) {
    if (steps.length >= SIDE_BUDGET - 2) break;
    const subset = [];
    for (let i = 0; i < n; i += 1) if (mask & (1 << i)) subset.push(nums[i]);
    push({
      title: "mask = " + mask + "（二进制 " + mask.toString(2).padStart(n, "0") + "）",
      description:
        "把 " + mask + " 写成 " + n + " 位二进制 " + mask.toString(2).padStart(n, "0") + "；从低位往高位看，1 的位置就选对应元素。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for mask"), CONTRAST_PY.split("\n").length)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (let mask"), CONTRAST_JS.split("\n").length)],
      },
      variables: [
        { name: "mask", value: String(mask), changed: true },
        { name: "二进制", value: mask.toString(2).padStart(n, "0"), changed: true },
      ],
      visual: maskVisual(nums, mask, -1, subset),
    });
    if (checkBits) {
      for (let i = 0; i < n; i += 1) {
        if (steps.length >= SIDE_BUDGET - 2) break;
        push({
          title: "检查第 " + i + " 位：" + ((mask >> i) & 1),
          description:
            "mask = " + mask + " 的第 " + i + " 位是 " + ((mask >> i) & 1) + "，所以 " + (mask & (1 << i) ? "选 " : "不选 ") + "nums[" + i + "] = " + nums[i] + "。",
          codeLines: {
            py: [clampLine(lineOf(CONTRAST_PY, "if mask"), CONTRAST_PY.split("\n").length)],
            js: [clampLine(lineOf(CONTRAST_JS, "if (mask"), CONTRAST_JS.split("\n").length)],
          },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "第 i 位", value: String((mask >> i) & 1), changed: true },
          ],
          visual: maskVisual(nums, mask, i, subset),
        });
      }
    }
    push({
      title: "收入子集 [" + subset.join(",") + "]",
      description:
        "mask = " + mask + " 对应子集 [" + subset.join(", ") + "]，追加到结果后已有 " + (mask + 1) + " / " + total + " 个。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "result.append"), CONTRAST_PY.split("\n").length)],
        js: [clampLine(lineOf(CONTRAST_JS, "result.push"), CONTRAST_JS.split("\n").length)],
      },
      variables: [{ name: "已生成", value: (mask + 1) + " / " + total, changed: true }],
      visual: maskVisual(nums, mask, -1, subset),
      quizPrompt:
        mask === 1
          ? {
              question: "mask = 1 的二进制最低位是 1，它对应哪个子集？",
              options: ["只选 nums[0] 的子集", "空集", "全部元素"],
              answerIndex: 0,
              explanation: "只有第 0 位是 1，所以只选 nums[0]；mask=0 才是空集。",
            }
          : undefined,
    });
  }

  push({
    title: "对照结束：位运算的优势与代价",
    description:
      "位掩码写法没有递归，循环 " + total + " 次即可；但它依赖 n 不超过机器字长，并且生成每个子集仍要花 O(n) 检查 " + n + " 位，总时间与回溯相同，都是 O(n · 2^n)。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "return result"), CONTRAST_PY.split("\n").length)],
      js: [clampLine(lineOf(CONTRAST_JS, "return result"), CONTRAST_JS.split("\n").length)],
    },
    variables: [
      { name: "总子集", value: String(total), changed: false },
      { name: "时间复杂度", value: "O(n · 2^n)", changed: false },
    ],
    visual: maskVisual(nums, total - 1, -1, nums.slice()),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0078",
  number: 78,
  order: 56,
  title: "子集",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["所有子集", "选或不选", "startIndex 枚举", "节点即答案"],
  tags: ["回溯", "递归", "子集"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0078",
  hrefHot: "problem.html?id=lc0078",
  dataFile: "hot100/data/lc0078.js",
  oneLiner: "每个元素只有选与不选两条路，决策树的每一个叶子就是一个子集。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组 nums，请列出它<b>全部</b>子集（也叫幂集）。子集可以一个元素都不选，也可以全选，顺序不重要，但同一个子集只能出现一次。</p><p>例如 nums = [1,2,3]，答案共有 2³ = 8 个：空集、[1]、[2]、[3]、[1,2]、[1,3]、[2,3]、[1,2,3]。关键直觉是：每个元素独立地“要”或“不要”，所以答案数量一定是 2 的 n 次方；回溯就是把每一个元素的两种决定都试一遍，走到第 n 个元素时记下当前路径。</p>",
    examples: [
      {
        input: "1,2,3",
        output: "[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]",
        explanation: "3 个元素产生 8 个子集；先一路“不选”得到空集，再逐层撤销并改选，叶子顺序与递归顺序一致。",
      },
      {
        input: "1,2,2",
        output: "[[],[2],[2],[2,2],[1],[1,2],[1,2],[1,2,2]]",
        explanation: "两个 2 值相同但位置不同，按位置区分时会出现两个 [2]；这是本动画特意保留的“按位置”视角。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 8（教学演示上限）：元素个数决定叶子数 2^n，8 个元素就是 256 个子集，再大动画会很长。",
      "每个元素在 -99~99 之间：负数与 0 同样可以选，不要用“值是 0”当边界。",
      "元素允许重复：子集按位置区分，重复值会得到内容相同的不同子集。",
      "答案顺序不限：递归顺序（先不选后选）只是一种约定，不影响结果集合。",
    ],
    terms: [
      "子集：从原数组中挑出若干个元素（可少可多）组成的集合。",
      "幂集：全部子集构成的集合，大小恒为 2^n。",
      "决策树：每个内节点代表一次“选/不选”，每条边代表一种决定。",
      "回溯：先深入一条分支，结束后撤销现场，再去另一条分支。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>题目要求“列出全部组合”，答案数量是 2^n，这就是典型的回溯：每个元素二选一，把所有决定路径走完。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>递归进入第 i 层时，path 恰好是前 i 个元素的一个选择结果，长度等于 i；这个不变量保证不会漏、不会重。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用一个 path 数组保存当前选择，result 收集叶子；想省递归时，也可以用一个整数 mask 的第 i 位表示选不选，循环 0 到 2^n - 1。</p>",
  ],

  analogyHtml:
    "<p>生活类比：去火锅店点菜，菜单上有 n 道菜，每道菜你都可以“点”或“不点”。把每一道菜都做完决定后，你手上的订单就是一个子集；把所有可能的订单都写下来，就是幂集。</p><ul><li>“不点”对应回溯里的跳过分支。</li><li>“点了又退掉”对应 path.pop 撤销。</li><li>max 的 2^n 张订单，正好是菜单的全部组合。</li></ul><p>配合第 1 张交互图“选/不选 决策树”看：每一条从根到叶子的路径，都是一张完整订单。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有下标组合再拼接</div><div class=\"compare-body\"><ul><li>对每个 k 从 0 到 n 枚举长度为 k 的组合，需要额外写组合函数。</li><li>还要处理重复子集、顺序去重，容易写错。</li><li>思路绕且代码长，本质上仍是 2^n 个结果。</li></ul><div class=\"compare-highlight\">冗余来源：先枚举组合长度，再枚举组合内容，做了两遍分类。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 回溯：一次遍历每个元素的两种决定</div><div class=\"compare-body\"><ul><li>每个元素只问一次“选还是不选”。</li><li>到叶子直接收答案，天然没有重复。</li><li>时间 O(n · 2^n)：树有 2^(n+1)-1 个节点。</li></ul><div class=\"compare-highlight\">优化依据：把“先定长度再选内容”合并成一次深度优先的二叉决策。</div></div></div>",

  insightHtml:
    "<p>核心思想：把答案看成一棵深度为 n 的二叉树。第 i 层对应 nums[i]，向左走表示不选，向右走表示选；走到第 n 层时 path 就是一个完整子集。</p><p>状态定义：dfs(i) 表示“前 i 个元素已经决定，路径保存在 path 中”。转移只有两条：先 dfs(i+1) 保持 path 不变（不选），再 path.push(nums[i]) 后 dfs(i+1)（选），最后 path.pop() 撤销。</p><p>为什么正确：每个子集对每个元素都有一个明确的选/不选，所以它对应唯一一条从根到叶的路径；反过来每条路径也唯一确定一个子集，于是叶子与子集一一对应，恰好 2^n 个。</p>",

  proofHtml:
    "<p>初始化：i=0 时 path 为空，确实是空集，不变量成立。</p><p>保持：假设进入 dfs(i) 时 path 是前 i 个元素的某个选择结果。先走不选分支，path 不变，进入 dfs(i+1) 后长度为 i+1 仍然正确；再 push nums[i] 走选分支，同样长度加一。两条分支覆盖了第 i+1 个元素的全部可能。</p><p>终止：i=n 时不再有元素可选，把 path 复制进 result；由于每个叶子路径互不相同，result 不重不漏。归纳可得全部 2^n 个子集都被收集。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,2,3]，从 dfs(0)、path=[] 开始，根节点是空集。</li><li>i=0 先不选 1：dfs(1)，path=[]。</li><li>i=1 再不选 2：dfs(2)，path=[]。</li><li>i=2 再不选 3：dfs(3) 到叶子，收下第 1 个答案 []。</li><li>回到 i=2，选 3：path=[3]，dfs(3) 收下 [3]。</li><li>回到 i=1，选 2：path=[2]；继续不选 3 得 [2]，选 3 得 [2,3]。</li><li>回到 i=0，选 1：path=[1]；同理得到 [1]、[1,3]、[1,2]、[1,2,3]。</li><li>最终 8 个答案，正好等于 2³；每次 pop 都把 path 恢复到进入前的状态。</li></ol>",

  complexity: {
    time: "O(n · 2^n)",
    space: "O(n · 2^n)（输出） + O(n)（递归栈）",
    best: "O(n · 2^n)",
    worst: "O(n · 2^n)",
    amortized: "每个叶子复制路径 O(n)",
    reason: "决策树共有 2^(n+1)-1 个节点，每个叶子要复制长度 n 的路径，所以时间由输出规模决定；递归栈与 path 各占 O(n)。",
    prerequisites: ["递归", "回溯", "二进制位运算"],
    signals: ["全部组合", "选或不选", "节点即答案"],
  },

  figures: [
    {
      id: "fig-78-tree-mask",
      title: "选/不选 决策树与位掩码",
      instruction: "切换两个视角并点击热点：先在决策树里看“选/不选”如何分叉，再用位掩码视角对照同一批子集。",
      caption: "以 nums=[1,2] 为例：决策树 4 个叶子，位掩码 00~11 也是 4 个结果。",
      svgModes: [
        {
          id: "mode-tree",
          label: "决策树：每条路径一个子集",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="子集决策树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [1,2]，每个节点一次“选/不选”决定</text>
  <g data-hotspot="f1-root" tabindex="0" role="button">
    <circle cx="380" cy="82" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="87" text-anchor="middle" font-size="13" fill="var(--text-primary)">∅</text>
    <text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">根：还没决定任何元素</text>
  </g>
  <g data-hotspot="f1-skip" tabindex="0" role="button">
    <line x1="354" y1="104" x2="230" y2="160" stroke="var(--algo-ptr-a)" stroke-width="2"/>
    <text x="282" y="126" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">不选 1</text>
    <circle cx="210" cy="180" r="24" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="210" y="185" text-anchor="middle" font-size="12" fill="var(--text-primary)">∅</text>
  </g>
  <g data-hotspot="f1-take" tabindex="0" role="button">
    <line x1="406" y1="104" x2="530" y2="160" stroke="var(--algo-ptr-b)" stroke-width="2"/>
    <text x="478" y="126" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">选 1</text>
    <circle cx="550" cy="180" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="550" y="185" text-anchor="middle" font-size="12" fill="var(--text-primary)">{1}</text>
  </g>
  <g data-hotspot="f1-leaf" tabindex="0" role="button">
    <rect x="60" y="250" width="640" height="66" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="274" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 个叶子：[]　[2]　[1]　[1,2]</text>
    <text x="380" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">叶子数 = 2 个元素 × 2 种决定 = 4，正好等于 2²</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-root",
              title: "根节点：空集",
              detail:
                "根节点对应 i=0、path=[]，也就是空集；它还没有对任何元素做决定。整棵树以它为起点向下生长，树的深度等于元素个数 2，所以最多 2 层决定。",
            },
            {
              id: "f1-skip",
              title: "不选分支",
              detail:
                "沿“不选 1”的边走到子节点，path 保持 []，i 从 0 变成 1；这条边不改变当前子集，只是把决定权交给下一个元素，代码里对应先调用 dfs(i+1) 而不 push。",
            },
            {
              id: "f1-take",
              title: "选分支",
              detail:
                "沿“选 1”的边走到子节点，path 从 [] 变成 [1]，i 同样加一；代码里对应 path.push(nums[i]) 再 dfs(i+1)，返回后必须 path.pop() 撤销，否则兄弟分支会带着脏数据继续，后面的子集全部出错。",
            },
            {
              id: "f1-leaf",
              title: "叶子即答案",
              detail:
                "当 i 走到 2，四个叶子分别是 []、[2]、[1]、[1,2]，每个叶子都直接是一个答案；叶子数量 4 = 2²，说明“节点即答案、路径即子集”的对应关系没有重复也没有遗漏。",
            },
          ],
        },
        {
          id: "mode-mask",
          label: "位掩码：0~3 一一对应",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="位掩码枚举子集">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">mask 从 0 数到 3，第 i 位为 1 就选 nums[i]</text>
  <g data-hotspot="f1-mask00" tabindex="0" role="button">
    <rect x="50" y="70" width="150" height="76" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="125" y="100" text-anchor="middle" font-size="14" fill="var(--text-primary)">mask = 00</text>
    <text x="125" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[]</text>
  </g>
  <g data-hotspot="f1-mask01" tabindex="0" role="button">
    <rect x="220" y="70" width="150" height="76" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="295" y="100" text-anchor="middle" font-size="14" fill="var(--text-primary)">mask = 01</text>
    <text x="295" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[1]</text>
  </g>
  <g data-hotspot="f1-mask10" tabindex="0" role="button">
    <rect x="390" y="70" width="150" height="76" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="465" y="100" text-anchor="middle" font-size="14" fill="var(--text-primary)">mask = 10</text>
    <text x="465" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[2]</text>
  </g>
  <g data-hotspot="f1-mask11" tabindex="0" role="button">
    <rect x="560" y="70" width="150" height="76" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="635" y="100" text-anchor="middle" font-size="14" fill="var(--text-primary)">mask = 11</text>
    <text x="635" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[1,2]</text>
  </g>
  <g data-hotspot="f1-and" tabindex="0" role="button">
    <rect x="50" y="180" width="660" height="130" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">判断第 i 位：mask &amp; (1 &lt;&lt; i)</text>
    <text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-secondary)">mask = 10 时，第 0 位是 0（不选 1），第 1 位是 1（选 2）</text>
    <text x="380" y="262" text-anchor="middle" font-size="12" fill="var(--text-secondary)">结果与回溯的 [2] 完全一致，但不需要 path 与 pop</text>
    <text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-secondary)">n 个元素共 2^n 个 mask，一个不漏</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-mask00",
              title: "mask = 00 → 空集",
              detail:
                "两位全为 0，表示两个元素都不选，得到空集 []；它和决策树最左边一路“不选、不选”的叶子完全对应，说明两种写法覆盖同一个答案集合。",
            },
            {
              id: "f1-mask01",
              title: "mask = 01 → [1]",
              detail:
                "低位是 1 表示选 nums[0]=1，高位是 0 表示不选 nums[1]=2，所以子集是 [1]；注意位序从右往左对应下标从小到大，写反就会得到错误答案。",
            },
            {
              id: "f1-mask10",
              title: "mask = 10 → [2]",
              detail:
                "十进制的 2 写成两位二进制是 10：第 0 位 0、第 1 位 1，因此只选 2，得到 [2]；mask 每次加一，二进制就进位一次，恰好遍历所有组合。",
            },
            {
              id: "f1-mask11",
              title: "mask = 11 → [1,2]",
              detail:
                "两位都是 1，表示两个元素都选，得到 [1,2]；它是最后一张 mask，也是元素最多的大子集，四个 mask 刚好对应四个子集，不重不漏。",
            },
            {
              id: "f1-and",
              title: "位运算判断",
              detail:
                "判断第 i 位用 mask & (1 << i)：结果非 0 就说明该位是 1。例如 mask=2、i=1 时 2 & 2 = 2，非 0，所以选 nums[1]；mask=2、i=0 时 2 & 1 = 0，不选 nums[0]。这一行是位掩码写法的核心判断，按位与只保留两边公共的 1。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "回溯：栈里保存 path",
              afterLabel: "位掩码：一个整数 mask",
              sliderLabel: "拖动滑杆对比两种枚举方式的现场",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"回溯现场\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">回溯：path=[1]，递归深度 2</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">需要 push / pop，返回时恢复现场</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"位掩码现场\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">位掩码：mask=01，没有栈</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">第 i 位直接决定选不选，循环即可</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-78-dup-start",
      title: "重复元素与 startIndex 枚举",
      instruction: "切换视角并点击热点：看重复值在“按位置”回溯下如何产生内容相同的子集，以及 startIndex 如何避免回头。",
      caption: "左视角 nums=[2,2]；右视角对比组合题的 startIndex 枚举。",
      svgModes: [
        {
          id: "mode-dup",
          label: "重复值：按位置区分",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="重复元素子集树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [2,2]：值相同，但位置不同</text>
  <g data-hotspot="f2-root" tabindex="0" role="button">
    <circle cx="380" cy="86" r="26" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="91" text-anchor="middle" font-size="13" fill="var(--text-primary)">∅</text>
  </g>
  <g data-hotspot="f2-dup1" tabindex="0" role="button">
    <circle cx="210" cy="180" r="24" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="210" y="185" text-anchor="middle" font-size="12" fill="var(--text-primary)">{2a}</text>
    <text x="210" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">选了第 1 个 2</text>
  </g>
  <g data-hotspot="f2-dup2" tabindex="0" role="button">
    <circle cx="550" cy="180" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="550" y="185" text-anchor="middle" font-size="12" fill="var(--text-primary)">{2b}</text>
    <text x="550" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">选了第 2 个 2</text>
  </g>
  <g data-hotspot="f2-note" tabindex="0" role="button">
    <rect x="60" y="252" width="640" height="66" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">叶子：[ ]　[2b]　[2a]　[2a,2b]</text>
    <text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个 [2] 内容相同但来源不同；去重需要额外的排序与跳过逻辑</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-root",
              title: "根：空集",
              detail:
                "nums=[2,2] 有 2 个元素，所以决策树仍有 2²=4 个叶子；值相同并不会让树变小，回溯是按位置而不是按值分支的，这一点常被初学者忽略。",
            },
            {
              id: "f2-dup1",
              title: "选第 1 个 2",
              detail:
                "路径 [2a] 表示选了下标 0 的 2；它与路径 [2b] 的值完全相同，但使用的下标不同。若要输出不重复的子集，必须在排序后跳过“同层相同值”。",
            },
            {
              id: "f2-dup2",
              title: "选第 2 个 2",
              detail:
                "路径 [2b] 表示选了下标 1 的 2；它和 [2a] 在集合意义下相等。LeetCode 78 假设元素互不相同，所以不必去重；一旦有重复，就要像 LeetCode 90 那样加去重。",
            },
            {
              id: "f2-note",
              title: "叶子清单",
              detail:
                "四个叶子是 []、[2b]、[2a]、[2a,2b]，其中两个 [2] 内容重复；这说明“按位置回溯”天然不去重，去重是额外的需求，而不是回溯本身的副产品。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "按值去重：[2] 只保留一次",
              afterLabel: "按位置区分：[2a] 与 [2b] 都在",
              sliderLabel: "拖动滑杆对比去重与按位置两种口径",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"按值去重\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">去重后：[]、[2]、[2,2]</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">3 个答案，需要排序与跳过逻辑</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"按位置区分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">按位置：[]、[2b]、[2a]、[2a,2b]</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">4 个答案，与决策树叶子一一对应</text></svg>",
            },
          ],
        },
        {
          id: "mode-start",
          label: "startIndex：组合不回头",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="startIndex 枚举">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">组合类问题：每层从 start 开始选，选过的下标不再回头</text>
  <g data-hotspot="f2-start" tabindex="0" role="button">
    <rect x="50" y="72" width="200" height="84" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="150" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">start = 0</text>
    <text x="150" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 1 层可选 1、2、3</text>
  </g>
  <g data-hotspot="f2-no-back" tabindex="0" role="button">
    <rect x="280" y="72" width="200" height="84" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">选了 2 后 start = 1</text>
    <text x="380" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下一层只能从 3 开始</text>
  </g>
  <g data-hotspot="f2-prune-equal" tabindex="0" role="button">
    <rect x="510" y="72" width="200" height="84" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="610" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">不回头的理由</text>
    <text x="610" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[1,2] 与 [2,1] 视为同一个</text>
  </g>
  <g data-hotspot="f2-compare" tabindex="0" role="button">
    <rect x="50" y="188" width="660" height="122" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="216" text-anchor="middle" font-size="13" fill="var(--text-primary)">子集与组合的两种枚举方式</text>
    <text x="380" y="244" text-anchor="middle" font-size="12" fill="var(--text-secondary)">子集：每个元素问“选/不选”，不关心顺序，dfs(i+1)</text>
    <text x="380" y="270" text-anchor="middle" font-size="12" fill="var(--text-secondary)">组合：每层从 start 选一个，dfs(start+1)，天然不回头</text>
    <text x="380" y="296" text-anchor="middle" font-size="12" fill="var(--text-secondary)">两者都保证每条路径唯一，区别在“层”代表元素还是位置</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-start",
              title: "startIndex 起点",
              detail:
                "组合类问题用一个 start 参数限定本层可选范围：第 1 层 start=0，所以 1、2、3 都能当第一个元素；它把“顺序不同但内容相同”的排列直接排除在外。",
            },
            {
              id: "f2-no-back",
              title: "选完就前进",
              detail:
                "选了 2 之后，下一层的 start 变成 2 的下标加一，只能选后面的 3；这样 [2,1] 永远不会出现，因为 1 在下标上位于 2 之前，已经不会再被回头选择。",
            },
            {
              id: "f2-prune-equal",
              title: "为什么不回头",
              detail:
                "组合只关心“选了哪些”，不关心顺序：[1,2] 与 [2,1] 是同一个组合；startIndex 用下标的单调递增强制每条路径只出现一次，答案数量从排列数降到组合数。",
            },
            {
              id: "f2-compare",
              title: "子集 vs 组合",
              detail:
                "子集枚举是“每个元素问一次选不选”，深度固定为 n；startIndex 枚举是“每层挑一个位置”，深度可变。前者适合 LeetCode 78，后者适合 39 组合总和与 17 电话号码这类按层扩展的题。",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      frameLinks: {
        "f2-compare": { sceneId: "scene-contrast-bitmask", frame: 0 },
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-subset",
      title: "主解法 trace：选/不选决策树",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用多叉树逐帧演示回溯：每层处理一个元素，先走“不选”，再走“选”，到叶子收答案并弹出撤销。与对照场景的位掩码枚举相比，它明确展示了路径与撤销过程，并在叶子帧提出“这是第几个答案”的预测问题。",
      presets: [
        { label: "常规：1,2,3", value: "1,2,3", explanation: "3 个元素，8 个子集，决策树 15 个节点。" },
        { label: "边界：5", value: "5", explanation: "单元素边界，只有 [] 和 [5] 两个答案。" },
        { label: "反直觉：1,2,2", value: "1,2,2", explanation: "含重复值，答案里出现两个 [2]，按位置区分。" },
      ],
      inputHint: {
        hint: "输入格式：1~8 个整数，用逗号或空格分隔。",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: "每个整数 -99~99；空串、非整数、超过 8 个元素、超长文本都会返回温和错误。",
      },
      parseInput: parseLc0078Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "n 决定树的深度。",
          "3": "result 收集所有叶子。",
          "4": "path 是当前选择。",
          "7": "到叶子就收答案。",
          "8": "必须复制 path，不能存引用。",
          "10": "先走不选分支，path 不变。",
          "11": "选分支：把当前元素放进 path。",
          "13": "撤销，恢复进入前的现场。",
        },
        js: {
          "2": "n 决定树的深度。",
          "3": "结果数组。",
          "5": "递归函数，i 是层号。",
          "6": "叶子条件。",
          "7": "复制路径后收下。",
          "10": "不选分支。",
          "11": "选分支。",
          "13": "撤销现场。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：进入 dfs(i) 时 path 长度恰好为 i，且是前 i 个元素的某个选择结果。",
      quizPromptCount: 1,
      ariaLabel: "子集回溯动画舞台：决策树逐层生长，当前路径与已收集答案同步。",
    },
    {
      id: "scene-contrast-bitmask",
      title: "对照：位掩码枚举",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用数组渲染器演示位掩码写法：mask 从 0 数到 2^n-1，逐位检查后拼出子集。它与 trace 的递归树形成对照，说明“枚举全部决定”不一定需要栈，一个整数就够，但当 n 变大时位宽与可读性是代价。",
      presets: [
        { label: "常规：1,2,3", value: "1,2,3", explanation: "8 个 mask，每个都对应一个子集。" },
        { label: "边界：5", value: "5", explanation: "单元素，mask 只有 0 与 1。" },
        { label: "反直觉：1,2,2", value: "1,2,2", explanation: "重复值下 mask 仍按位置区分，结果与回溯一致。" },
      ],
      inputHint: {
        hint: "输入格式：1~8 个整数，用逗号或空格分隔。",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: "每个整数 -99~99；空串、非整数、超过 8 个元素都会返回温和错误。",
      },
      parseInput: parseLc0078Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "n 决定 mask 的范围。",
          "4": "0 到 2^n-1 恰好覆盖全部组合。",
          "5": "每个 mask 新建一个子集。",
          "7": "检查第 i 位是否为 1。",
          "8": "为 1 就把元素放进来。",
        },
        js: {
          "2": "n 决定 mask 的范围。",
          "4": "mask 递增遍历全部组合。",
          "5": "当前子集。",
          "7": "位与判断第 i 位。",
          "9": "收集结果。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：mask 的每一位与一个元素一一对应，0 到 2^n-1 不重不漏地覆盖所有子集。",
      quizPromptCount: 1,
      ariaLabel: "位掩码枚举动画舞台：数组位与子集辅助行随 mask 变化。",
    },
  ],

  pitfalls: [
    {
      title: "把 path 直接存进 result",
      badHtml: "<p>错误做法：<code>result.append(path)</code>，之后 path.pop() 会把答案一起改掉。</p>",
      goodHtml: "<p>正确做法：<code>result.append(path[:])</code>，存一份快照。</p>",
      badCode: "result.append(path)\npath.pop()  # 已保存的答案也被改掉",
      goodCode: "result.append(path[:])\npath.pop()  # 快照不受影响",
      why: "path 是可变对象，result 里存的是同一个引用；后续撤销会污染之前收集的所有答案。",
    },
    {
      title: "忘记撤销 path.pop()",
      badHtml: "<p>错误做法：选完分支直接返回，不 pop。</p>",
      goodHtml: "<p>正确做法：dfs 返回后立刻 <code>path.pop()</code>，恢复进入前的现场。</p>",
      badCode: "path.append(nums[i])\ndfs(i + 1)\n# 少了 pop，兄弟分支带着脏数据",
      goodCode: "path.append(nums[i])\ndfs(i + 1)\npath.pop()",
      why: "不撤销会让“不选”分支看到上一个分支选过的元素，子集长度与内容全部错乱。",
    },
    {
      title: "把叶子条件写成 i == n - 1",
      badHtml: "<p>错误做法：<code>if i == n - 1</code> 就收答案，最后一个元素的选分支被漏掉。</p>",
      goodHtml: "<p>正确做法：<code>if i == n</code>，所有元素都决定完才收。</p>",
      badCode: "if i == n - 1:\n    result.append(path[:])\n    return",
      goodCode: "if i == n:\n    result.append(path[:])\n    return",
      why: "i 是“已处理元素个数”，处理完第 n 个元素后 i 才等于 n；提前一层会把含最后一个元素的子集全部丢掉。",
    },
  ],

  interview: [
    {
      question: "如果元素有重复，如何只输出不重复的子集？",
      answer:
        "先排序，回溯时在同一层跳过相邻的相同值：i > start 且 nums[i] == nums[i-1] 就 continue。排序把相同值聚在一起，跳过保证相同值在同一层只用一次。",
      followUp: "为什么是 i > start 而不是 i > 0？",
    },
    {
      question: "位掩码写法有什么限制？",
      answer:
        "mask 必须能放进一个整数，n 超过 31（或 63）就不安全；此外每位都要 O(n) 检查，总时间仍是 O(n·2^n)。回溯不依赖字长，还能自然扩展到剪枝与去重。",
      followUp: "如果 n = 40，两种写法分别会怎样？",
    },
    {
      question: "如何只生成第 k 个子集而不生成全部？",
      answer:
        "把 k 看成 n 位二进制，第 i 位为 1 就选 nums[i]，直接构造即可，时间 O(n)；回溯也可以按二进制位决定先走哪边，从而只访问一条路径。",
      followUp: "如果要按字典序输出，回溯的分支顺序应怎么改？",
    },
  ],

  quiz: [
    {
      question: "n 个互不相同的元素共有多少个子集？",
      options: ["2^n", "n!", "n²"],
      answerIndex: 0,
      explanation: "每个元素选或不选两种可能，相互独立，所以是 2 的 n 次方。",
    },
    {
      question: "回溯收集答案时为什么要复制 path？",
      options: ["因为 path 之后会被 pop 修改", "因为复制更快", "因为数组不能直接比较"],
      answerIndex: 0,
      explanation: "path 是同一个可变数组，存引用会被后续撤销操作污染。",
    },
    {
      question: "决策树的叶子数量等于？",
      options: ["2^n", "2^(n+1)-1", "n"],
      answerIndex: 0,
      explanation: "节点总数是 2^(n+1)-1，叶子是 2^n。",
    },
    {
      question: "位掩码写法中，判断第 i 位为 1 的表达式是？",
      options: ["mask & (1 << i)", "mask | (1 << i)", "mask >> i"],
      answerIndex: 0,
      explanation: "按位与的结果非 0 说明该位是 1；mask >> i 只是移位，还要再取最低位。",
    },
  ],

  relatedProblems: [
    { id: "lc0046", reason: "同属回溯家族：子集是二叉决策，全排列是每层从未使用元素中挑一个，都靠 path 与撤销。" },
    { id: "lc0017", reason: "都是“逐层扩展路径”的决策树，区别是子集每层二选一，电话号码每个数字对应多个字母。" },
    { id: "lc0039", reason: "组合总和用 startIndex 控制不回头，可与子集的选/不选视角互相印证。" },
  ],
  relatedTopicIds: ["14-backtracking"],
};

export default PROBLEM_DATA;
