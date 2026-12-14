/* ==========================================================================
   lc0169.js — LeetCode Hot 100 内容模块（多数元素）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 代码文本 ------------------------------ */

const TRACE_PY = `def majority_element(nums):
    # 候选人与票数：票数为 0 时换候选人
    candidate = None
    count = 0
    for x in nums:
        if count == 0:
            candidate = x
        if x == candidate:
            count += 1
        else:
            count -= 1
    return candidate`;

const TRACE_JS = `function majorityElement(nums) {
  // 候选人与票数：票数为 0 时换候选人
  let candidate = null;
  let count = 0;
  for (const x of nums) {
    if (count === 0) {
      candidate = x;
    }
    if (x === candidate) {
      count += 1;
    } else {
      count -= 1;
    }
  }
  return candidate;
}`;

const CONTRAST_PY = `def majority_element_sorted(nums):
    # 多数元素超过 n/2，排序后一定覆盖中位数
    nums.sort()
    return nums[len(nums) // 2]`;

const CONTRAST_JS = `function majorityElementSorted(nums) {
  // 多数元素超过 n/2，排序后一定覆盖中位数
  nums.sort((a, b) => a - b);
  return nums[Math.floor(nums.length / 2)];
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = TRACE_PY.split("\n");
const JS_T = TRACE_JS.split("\n");
const PY_C = CONTRAST_PY.split("\n");
const JS_C = CONTRAST_JS.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0169Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数，例如 2,2,1,1,1,2,2。" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：教学演示最多 30 个整数。" };
    }
    const body = s.replace(/^\[/, "").replace(/\]$/, "");
    const parts = body.split(/[,，\s]+/).filter((p) => p !== "");
    if (parts.length < 1) {
      return { ok: false, error: "至少需要 1 个整数。" };
    }
    if (parts.length > 30) {
      return { ok: false, error: `收到 ${parts.length} 个整数，超过演示上限 30 个。` };
    }
    const nums = [];
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) {
        return { ok: false, error: `“${p}”不是整数，请只输入整数。` };
      }
      nums.push(Number(p));
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 2,2,1,1,1,2,2 这样书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function arrayVisual(nums, opts) {
  const o = opts || {};
  const i = Number.isInteger(o.i) ? o.i : -1;
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({
      value,
      state: index === i ? "active" : index < i ? "done" : "idle",
      label: `a[${index}]`,
    })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "candidate", items: [o.candidateText || "无"] },
      { title: "count", items: [o.countText || "0"] },
      { title: "阶段", items: [o.phase || "准备"] },
    ],
  };
}

function lineVisual(arr, opts) {
  const o = opts || {};
  const sorted = o.sorted ? arr.slice().sort((a, b) => a - b) : arr;
  const median = Number.isInteger(o.median) ? o.median : -1;
  return {
    type: "line-chart",
    points: sorted.map((value, index) => ({
      x: index,
      label: `#${index}`,
      value,
      state: index === median ? "active" : median >= 0 && index < median ? "done" : "idle",
    })),
    series: [{ name: o.seriesName || "元素值", values: sorted, colorToken: "accent" }],
    shadedAreas:
      median >= 0
        ? [{ start: 0, end: sorted.length - 1, label: `中位数 #${median} = ${sorted[median]}`, state: "active" }]
        : [],
    annotations:
      median >= 0
        ? [{ x: median, y: sorted[median], text: `#${median} = ${sorted[median]} · n/2 = ${Math.floor(sorted.length / 2)}`, state: "active" }]
        : [],
    axis: { xLabel: "排序后下标", yLabel: "元素值" },
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let candidate = null;
  let count = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：candidate = 无，count = 0，共 ${n} 个元素`,
    description: `数组为 [${nums.join(", ")}]，长度 ${n}。候选人先为空，票数从 0 开始；count 表示当前候选人的“净胜票”，也就是支持它的人数减去反对它的人数。`,
    codeLines: { py: [lineOf(PY_T, "candidate = None"), lineOf(PY_T, "count = 0")], js: [lineOf(JS_T, "let candidate"), lineOf(JS_T, "let count")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "candidate", value: "无", changed: true },
      { name: "count", value: "0", changed: true },
    ],
    visual: arrayVisual(nums, { phase: "初始化", candidateText: "无", countText: "0" }),
    invariant: "不变量：count 是候选人的净胜票，非候选人每出现一次就抵消一票。",
  });

  push({
    title: "为什么抵消之后多数元素仍然胜出",
    description: `多数元素出现次数严格大于 ${n} / 2。把“一个多数元素”与“一个其他元素”配对删掉，最多删掉 ${n} 对，多数元素仍有剩余，所以它的“净胜票”最终一定为正。`,
    codeLines: { py: [lineOf(PY_T, "for x in nums")], js: [lineOf(JS_T, "for (const x")] },
    variables: [
      { name: "n/2", value: String(n / 2), changed: true },
      { name: "配对上限", value: String(Math.floor(n / 2)), changed: false },
    ],
    visual: arrayVisual(nums, { phase: "抵消思想", candidateText: "无", countText: "0" }),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    const beforeCandidate = candidate;
    const beforeCount = count;

    push({
      title: `读入 nums[${i}] = ${x}：与候选人 ${candidate === null ? "无" : candidate} 比较`,
      description: `第 ${i + 1} 个元素是 ${x}；当前候选人 ${candidate === null ? "还没有" : candidate}，净胜票 count = ${count}；${count === 0 ? "票数为 0，说明之前的候选人已被完全抵消，需要换人。" : x === candidate ? "它与候选人相同，应该加一票。" : "它与候选人不同，应该减一票。"}`,
      codeLines: { py: [lineOf(PY_T, "for x in nums"), lineOf(PY_T, "if count == 0")], js: [lineOf(JS_T, "for (const x"), lineOf(JS_T, "if (count === 0)")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "candidate", value: candidate === null ? "无" : String(candidate), changed: false },
        { name: "count", value: String(count), changed: false },
      ],
      visual: arrayVisual(nums, { i, phase: "比较", candidateText: candidate === null ? "无" : String(candidate), countText: String(count) }),
    });

    if (count === 0) {
      candidate = x;
    }
    if (x === candidate) {
      count += 1;
    } else {
      count -= 1;
    }

    push({
      title: `更新：candidate = ${candidate}，count = ${beforeCount} ${x === candidate && beforeCount !== 0 ? "+ 1" : x === candidate ? "→ 1" : "- 1"} = ${count}`,
      description: `${beforeCount === 0 ? `票数为 0，先把候选人换成 ${x}；` : ""}${x === candidate ? `${x} 与候选人 ${candidate} 相同，净胜票从 ${beforeCount} 变成 ${count}。` : `${x} 与候选人 ${candidate} 不同，两者抵消，净胜票从 ${beforeCount} 变成 ${count}。`} 前一个候选人是 ${beforeCandidate === null ? "无" : beforeCandidate}。`,
      codeLines: x === candidate
        ? { py: [lineOf(PY_T, "candidate = x"), lineOf(PY_T, "count += 1")], js: [lineOf(JS_T, "candidate = x"), lineOf(JS_T, "count += 1")] }
        : { py: [lineOf(PY_T, "count -= 1")], js: [lineOf(JS_T, "count -= 1")] },
      variables: [
        { name: "candidate", value: String(candidate), changed: beforeCandidate !== candidate },
        { name: "count", value: String(count), changed: true },
        { name: "x", value: String(x), changed: false },
      ],
      visual: arrayVisual(nums, { i, phase: "更新", candidateText: String(candidate), countText: String(count) }),
      quizPrompt:
        i === 0
          ? {
              question: `第一个数 ${x} 到来时 count = 0，接下来应该？`,
              options: ["把它设为候选人并记 1 票", "直接跳过", "把 count 设为 -1"],
              answerIndex: 0,
              explanation: "count 为 0 表示之前的候选人被完全抵消，必须让当前数成为新候选人，再给它记一票。",
            }
          : undefined,
    });

    push({
      title: `第 ${i + 1} 步后：净胜票 ${count}`,
      description: `已扫描 ${i + 1} 个元素，候选人 ${candidate} 的净胜票是 ${count}；剩余 ${n - i - 1} 个元素。无论中途候选人怎么换，最终净胜票为正的那个人一定是多数元素。`,
      codeLines: { py: [lineOf(PY_T, "if x == candidate")], js: [lineOf(JS_T, "if (x === candidate)")] },
      variables: [
        { name: "已扫描", value: String(i + 1), changed: true },
        { name: "剩余", value: String(n - i - 1), changed: true },
        { name: "count", value: String(count), changed: false },
      ],
      visual: arrayVisual(nums, { i, phase: "不变量检查", candidateText: String(candidate), countText: String(count) }),
      invariant: "count 始终等于“候选人票数 − 其他元素票数”的净胜值。",
    });
  }

  const finalCount = nums.filter((v) => v === candidate).length;
  push({
    title: `扫描结束：候选人 ${candidate}`,
    description: `全部 ${n} 个元素处理完，净胜票 count = ${count}，候选人锁定为 ${candidate}；题目保证多数元素存在，所以它就是答案。`,
    codeLines: { py: [lineOf(PY_T, "return candidate")], js: [lineOf(JS_T, "return candidate")] },
    variables: [
      { name: "candidate", value: String(candidate), changed: true },
      { name: "count", value: String(count), changed: true },
    ],
    visual: arrayVisual(nums, { i: n - 1, phase: "结束", candidateText: String(candidate), countText: String(count) }),
  });

  push({
    title: `候选人为什么可信：净胜票 ${count} 为正`,
    description: `候选人 ${candidate} 在抵消后仍有 ${count} 票净胜；多数元素超过 ${n} / 2 个，任何其他元素的数量都不足以把它完全抵消，因此 ${candidate} 一定是多数元素。`,
    codeLines: { py: [lineOf(PY_T, "return candidate")], js: [lineOf(JS_T, "return candidate")] },
    variables: [
      { name: "净胜票", value: String(count), changed: false },
      { name: "n", value: String(n), changed: false },
    ],
    visual: arrayVisual(nums, { i: n - 1, phase: "推理", candidateText: String(candidate), countText: String(count) }),
    invariant: "若多数元素存在，最终候选人的净胜票一定为正。",
  });

  push({
    title: `验证：${candidate} 出现 ${finalCount} 次，超过 ${n}/2`,
    description: `数一数原数组，${candidate} 共出现 ${finalCount} 次；${finalCount} > ${n} / 2 = ${n / 2}，确实超过一半，所以答案是 ${candidate}。若题目不保证多数元素存在，就必须做这一步验证。`,
    codeLines: { py: [lineOf(PY_T, "return candidate")], js: [lineOf(JS_T, "return candidate")] },
    variables: [
      { name: "出现次数", value: String(finalCount), changed: true },
      { name: "n/2", value: String(n / 2), changed: false },
    ],
    visual: arrayVisual(nums, { i: n - 1, phase: "验证", candidateText: String(candidate), countText: String(count) }),
  });

  push({
    title: "复杂度回顾：O(n) 时间、O(1) 空间",
    description: `只扫描了 ${n} 个元素一遍，每个元素常数次比较，时间 O(n)；只用了 candidate 与 count 两个变量，额外空间 O(1)，不需要哈希表。`,
    codeLines: { py: [lineOf(PY_T, "count = 0")], js: [lineOf(JS_T, "let count")] },
    variables: [
      { name: "时间", value: `O(${n})`, changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: arrayVisual(nums, { i: n - 1, phase: "回顾", candidateText: String(candidate), countText: String(count) }),
  });

  return steps;
}

/* ------------------------------ 对照：排序取中位数 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const sorted = nums.slice().sort((a, b) => a - b);
  const median = Math.floor(n / 2);
  const answer = sorted[median];
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：原数组 [${nums.join(", ")}]，n = ${n}`,
    description: `排序中位数法只有一个想法：多数元素出现超过 ${n} / 2 次，排序后它一定覆盖下标 ${median} 的位置；先看未排序的原始顺序。`,
    codeLines: { py: [lineOf(PY_C, "def majority_element_sorted")], js: [lineOf(JS_C, "function majorityElementSorted")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "中位数下标", value: String(median), changed: true },
    ],
    visual: lineVisual(nums, { sorted: false, seriesName: "原数组" }),
  });

  push({
    title: `排序：[${sorted.join(", ")}]`,
    description: `把数组升序排列得到 [${sorted.join(", ")}]；相同的值连续排在一起，多数元素因为数量超过一半，必然占据正中间的位置。`,
    codeLines: { py: [lineOf(PY_C, "nums.sort()")], js: [lineOf(JS_C, "nums.sort")] },
    variables: [
      { name: "sorted", value: sorted.join(", "), changed: true },
      { name: "n", value: String(n), changed: false },
    ],
    visual: lineVisual(nums, { sorted: true, seriesName: "排序后" }),
  });

  for (let idx = 0; idx < n; idx += 1) {
    push({
      title: `检查下标 #${idx}：sorted[${idx}] = ${sorted[idx]}`,
      description: `排序后的第 ${idx + 1} 个元素是 ${sorted[idx]}；中位数位置是 #${median}，${idx === median ? "正好落在中间，它就是候选答案。" : idx < median ? "在中间位置的左边。" : "在中间位置的右边。"} 多数元素必然覆盖 #${median}。`,
      codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
      variables: [
        { name: "idx", value: String(idx), changed: true },
        { name: "sorted[idx]", value: String(sorted[idx]), changed: true },
        { name: "median", value: String(median), changed: false },
      ],
      visual: lineVisual(nums, { sorted: true, median: idx === median ? median : -1, seriesName: "排序后" }),
    });
  }

  push({
    title: `取中位数：sorted[${median}] = ${answer}`,
    description: `下标 ${median} 正好是长度 ${n} 的中间位置，返回 ${answer}；因为多数元素出现次数超过 ${n} / 2，它不可能完全落在中位数的某一侧。`,
    codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
    variables: [
      { name: "median", value: String(median), changed: false },
      { name: "答案", value: String(answer), changed: true },
    ],
    visual: lineVisual(nums, { sorted: true, median, seriesName: "排序后" }),
    quizPrompt: {
      question: `为什么 sorted[${median}] 一定是多数元素？`,
      options: ["多数元素数量超过一半，必然覆盖中间位置", "因为排序是稳定的", "因为中位数总是最大值"],
      answerIndex: 0,
      explanation: `超过 ${n}/2 个相同元素连续排列，长度超过一半，必然跨过下标 ${median}。`,
    },
  });

  push({
    title: `验证：${answer} 出现 ${nums.filter((v) => v === answer).length} 次`,
    description: `回到原数组统计，${answer} 一共出现 ${nums.filter((v) => v === answer).length} 次，确实超过 ${n} / 2；这验证了中位数法的前提。`,
    codeLines: { py: [lineOf(PY_C, "nums.sort()")], js: [lineOf(JS_C, "nums.sort")] },
    variables: [
      { name: "答案", value: String(answer), changed: false },
      { name: "出现次数", value: String(nums.filter((v) => v === answer).length), changed: true },
    ],
    visual: lineVisual(nums, { sorted: true, median, seriesName: "排序后" }),
  });

  push({
    title: "鸽巢原理视角",
    description: `把 ${n} 个位置分成左半 ${median} 个与右半 ${n - median - 1} 个，多数元素有超过 ${n / 2} 个副本；即使全部塞进一侧也放不下，所以它必然占据下标 ${median}。`,
    codeLines: { py: [lineOf(PY_C, "def majority_element_sorted")], js: [lineOf(JS_C, "function majorityElementSorted")] },
    variables: [
      { name: "左半", value: String(median), changed: true },
      { name: "右半", value: String(n - median - 1), changed: true },
    ],
    visual: lineVisual(nums, { sorted: true, median, seriesName: "排序后" }),
  });

  push({
    title: "复杂度对比：排序 O(n log n) vs 投票 O(n)",
    description: `排序需要 O(n log n) 时间，若允许修改输入则额外空间取决于排序实现；摩尔投票只需 O(n) 时间与 O(1) 空间，在 ${n} = ${n} 的规模下更优。`,
    codeLines: { py: [lineOf(PY_C, "nums.sort()")], js: [lineOf(JS_C, "nums.sort")] },
    variables: [
      { name: "排序时间", value: "O(n log n)", changed: true },
      { name: "投票时间", value: "O(n)", changed: false },
    ],
    visual: lineVisual(nums, { sorted: true, median, seriesName: "排序后" }),
  });

  push({
    title: "为什么不需要统计所有频率",
    description: `排序已经把相同的值聚在一起，取中间位置就够；若还要处理“没有多数元素”的输入，只需对候选答案再数一次出现次数，额外一轮 O(${n}) 扫描即可。`,
    codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
    variables: [
      { name: "额外扫描", value: `O(${n})`, changed: true },
      { name: "答案", value: String(answer), changed: false },
    ],
    visual: lineVisual(nums, { sorted: true, median, seriesName: "排序后" }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0169",
  number: 169,
  order: 97,
  title: "多数元素",
  difficulty: "简单",
  categoryId: "tricks",
  estimatedTime: "20~35 分钟",
  signals: ["超过半数", "摩尔投票", "候选人与计数", "排序中位数"],
  tags: ["数组", "投票", "哈希表"],
  relatedTopicIds: ["01-complexity"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0169",
  hrefHot: "problem.html?id=lc0169",
  dataFile: "hot100/data/lc0169.js",
  oneLiner: "不同元素两两抵消，超过一半的多数元素不可能被抵消完，剩下的候选人就是答案。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个大小为 n 的数组，找出其中的多数元素。多数元素是指在数组中出现次数严格大于 n/2 的元素。题目保证数组非空且多数元素一定存在。</p><p>最直觉的做法是哈希计数或排序，但摩尔投票（Boyer-Moore）能把空间压到 O(1)：遇到与候选人相同的数就加票，不同的数就减票，票数为 0 时换候选人。</p>",
    examples: [
      {
        input: "2,2,1,1,1,2,2",
        output: "2",
        explanation: "2 出现 4 次，4 > 7/2 = 3.5；投票过程中候选人虽然换过，但最终净胜票落在 2 身上。",
      },
      {
        input: "3,2,3",
        output: "3",
        explanation: "3 出现 2 次，2 > 3/2 = 1.5；第一个 3 成为候选人，遇到 2 抵消，第三个 3 再次胜出。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：长度越大，投票需要扫描的元素越多，但仍是线性。",
      "多数元素出现次数严格大于 n/2：这是“抵消后仍有剩余”的保证，也是算法正确的前提。",
      "元素为整数且可以为负数：候选人比较只关心相等关系，与数值大小无关。",
      "题目保证多数元素存在：因此投票结束后的候选人就是答案；若没有保证，必须二次验证。",
    ],
    terms: [
      "多数元素：出现次数严格大于 n/2 的元素。",
      "净胜票：候选人的支持票减去其他元素的票。",
      "抵消：不同元素相遇时双方各少一票。",
      "Boyer-Moore 投票：O(n) 时间、O(1) 空间的多数判定算法。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“出现次数超过一半”是一个很强的数量条件，先想能不能让不同元素互相抵消，而不是把所有次数都存下来。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护候选人 candidate 与净胜票 count；count 表示候选人比其他人多出多少票，不同元素相遇时 count 减一。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要两个变量。若 count 为 0 就把当前数设为候选人；相同加票、不同减票。要求可修改输入时也可以用排序取中位数作为对照。</p>",
  ],

  analogyHtml:
    "<p>生活类比：擂台比武，候选人站在台上，每来一个相同的挑战者就帮他加一分，每来一个不同的挑战者就扣一分；分数归零时换台下一个人上台。最后站在台上的人，一定是人数最多的门派。</p><p>也可以想成“消消乐”：任意两个不同的元素配对删除，多数元素数量超过一半，删到最后一定还有剩余。配合第 1 张交互图的票数天平视角观察 count 的起伏。</p>",

  bruteVsOptimalHtml:
    '<div class="compare-grid"><div class="compare-card is-bad"><div class="compare-title">✗ 哈希计数：直观但占空间</div><div class="compare-body"><ul><li>用哈希表统计每个元素的出现次数。</li><li>再找次数大于 n/2 的键。</li><li>时间 O(n)，额外空间 O(n)。</li></ul><div class="compare-highlight">冗余来源：我们只关心谁超过一半，不需要所有计数。</div></div><div class="compare-card is-good"><div class="compare-title">✓ 摩尔投票：O(1) 空间</div><div class="compare-body"><ul><li>候选人与净胜票两个变量。</li><li>相同加票、不同减票、归零换人。</li><li>时间 O(n)，额外空间 O(1)。</li></ul><div class="compare-highlight">优化依据：多数元素超过一半，成对抵消后仍有剩余。</div></div></div>',

  insightHtml:
    "<p>核心思想：把数组看成“多数元素”与“其他元素”的对抗。每次让一个多数元素与一个其他元素同归于尽，多数元素的总数超过一半，所以最后一定还剩至少一个。</p><p>状态定义：candidate 是当前擂主，count 是它的净胜票。转移：若 count 为 0，candidate ← x；随后 x 与 candidate 相同则 count 加一，否则减一。</p><p>边界：只有一个元素时它直接成为候选人；所有元素相同的极端情况下 count 一路增长到 n。</p>",

  proofHtml:
    "<p>初始化：candidate 为空、count 为 0，此时没有候选人，净胜票为 0，不变量成立。</p><p>保持：每读入一个 x，若与候选人相同则净胜票加一，否则减一；若净胜票归零，说明之前的候选人被完全抵消，换 x 上台后它至少有一票。无论哪种情况，count 都等于“候选人票数减其他票数”。</p><p>终止：全部元素扫描完，多数元素出现次数超过 n/2，不可能被完全抵消，所以最终候选人的净胜票为正，且它只能是多数元素。</p>",

  walkthroughHtml:
    "<ol><li>nums=[2,2,1,1,1,2,2]。</li><li>读 2：candidate=2，count=1。</li><li>读 2：与候选人相同，count=2。</li><li>读 1：不同，count=1。</li><li>读 1：不同，count=0。</li><li>读 1：count=0，换 candidate=1，count=1。</li><li>读 2：不同，count=0。</li><li>读 2：count=0，换 candidate=2，count=1，最终返回 2。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "每个元素 O(1)",
    reason: "只扫描一遍数组，每个元素做常数次比较与加减；只使用候选人与票数两个变量。",
    prerequisites: ["数组遍历", "抵消思想"],
    signals: ["出现次数超过一半", "常数额外空间", "候选人"],
  },

  figures: [
    {
      id: "fig-169-vote-balance",
      title: "投票抵消的天平",
      instruction: "切换视角并点击热点：查看净胜票的起伏，以及不同元素如何两两抵消。",
      caption: "以 [2,2,1,1,1,2,2] 为例：票数依次为 1、2、1、0、1、0、1，候选人最终是 2。",
      svgModes: [
        {
          id: "balance",
          label: "票数视角：净胜票的起伏",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="净胜票起伏">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="start" tabindex="0" role="button">
<rect x="36" y="32" width="688" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="56" text-anchor="middle" font-size="13" fill="var(--text-primary)">开始：candidate=无，count=0</text>
<text x="380" y="78" text-anchor="middle" font-size="11" fill="var(--text-secondary)">没有擂主，第一个上台的数直接获得 1 票</text>
</g>
<g class="diagram-hotspot" data-hotspot="rise" tabindex="0" role="button">
<rect x="36" y="102" width="688" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="126" text-anchor="middle" font-size="13" fill="var(--text-primary)">相同元素：count 1 → 2（前两个 2）</text>
<text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">同一候选人的每一票都让净胜值加一</text>
</g>
<g class="diagram-hotspot" data-hotspot="fall" tabindex="0" role="button">
<rect x="36" y="172" width="688" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">不同元素：count 2 → 1 → 0（两个 1）</text>
<text x="380" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每来一个对手，双方各抵消一票</text>
</g>
<g class="diagram-hotspot" data-hotspot="switch" tabindex="0" role="button">
<rect x="36" y="242" width="688" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">归零换人：第三个 1 上台，count=1</text>
<text x="380" y="288" text-anchor="middle" font-size="11" fill="var(--text-secondary)">旧擂主被完全抵消，新候选人重新计票</text>
</g>
<g class="diagram-hotspot" data-hotspot="final" tabindex="0" role="button">
<rect x="36" y="312" width="688" height="24" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="329" text-anchor="middle" font-size="12" fill="var(--text-primary)">最后两个 2 让 2 重新上台：最终 candidate=2，count=1</text>
</g>
</svg>`,
          hotspots: [
            { id: "start", title: "空擂台", detail: "count = 0 表示没有有效候选人；第一个元素 2 上台后 count 变成 1，净胜票为正，说明它暂时领先，后续元素会继续加减这张票。", relatedFrame: "trace" },
            { id: "rise", title: "同票累加", detail: "第二个 2 与候选人相同，count 从 1 变成 2；净胜票等于“支持者减去反对者”，正数越大说明候选人的优势越明显。", relatedFrame: "trace" },
            { id: "fall", title: "异票抵消", detail: "两个 1 先后到来，与候选人 2 不同，count 从 2 降到 1 再降到 0；每一次抵消都相当于删掉一个 2 与一个 1 的配对，净胜票因此归零。", relatedFrame: "trace" },
            { id: "switch", title: "归零换人", detail: "count 归零说明之前的候选人被完全抵消，第三个 1 成为新候选人并记 1 票；换人不会影响最终答案，因为多数元素数量超过一半。", relatedFrame: "trace" },
            { id: "final", title: "最终胜出", detail: "最后两个 2 让 count 再次归零后由 2 上台，最终 candidate = 2、count = 1；2 在原数组出现 4 次，超过 7/2 = 3.5。即使中间候选人换成过 1，抵消结束后多数元素仍然重新占优，这正是投票法的稳健之处。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "pairing",
          label: "配对视角：多数元素删不完",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="配对抵消">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="pair-rule" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">任意一个 2 与一个非 2 配对删除</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2,2,1,1,1,2,2] 可配出 3 对，还剩 1 个 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="majority-extra" tabindex="0" role="button">
<rect x="36" y="114" width="688" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">多数元素有 4 个，其他元素共 3 个</text>
<text x="380" y="162" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 &gt; 7/2，配对最多消耗 3 个多数元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="why-survive" tabindex="0" role="button">
<rect x="36" y="192" width="688" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么候选人一定是多数元素</text>
<text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">其他元素先自相抵消，多数元素仍有余量</text>
</g>
<g class="diagram-hotspot" data-hotspot="worst" tabindex="0" role="button">
<rect x="36" y="270" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏情况：多数元素分散在两端</text>
<text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">候选人可能多次更换，但净胜票最终仍为正</text>
</g>
</svg>`,
          hotspots: [
            { id: "pair-rule", title: "配对规则", detail: "把一个多数元素与一个非多数元素配成一对删除；[2,2,1,1,1,2,2] 中 2 有 4 个、其他元素合计 3 个，最多配 3 对，因此至少还剩 1 个 2。", relatedFrame: "trace" },
            { id: "majority-extra", title: "数量优势", detail: "多数元素出现 4 次，其他元素合计 3 次；4 严格大于 7/2，配对删除会同时减少两类元素，差距也就是净胜票始终保持为正。", relatedFrame: "trace" },
            { id: "why-survive", title: "为什么不会被抵消完", detail: "每次抵消消耗一个多数元素与一个其他元素，其他元素总数不到一半，最多消耗掉同样多的多数元素，所以多数元素一定还有剩余。", relatedFrame: "trace" },
            { id: "worst", title: "最坏分布", detail: "即使多数元素分散在数组两端、候选人多次更换，净胜票的最终值仍为正；投票法不依赖元素位置，只依赖数量关系。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "投票过程中的票数",
        afterLabel: "最终锁定候选人",
        sliderLabel: "对比滑杆：拖动查看票数起伏与最终结果",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="票数过程"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">count：1 → 2 → 1 → 0 → 1 → 0 → 1</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">候选人换过：2 → 1 → 2</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="最终候选人"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">candidate = 2，出现 4 次</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">4 &gt; 7/2，答案确定</text></svg>`,
      },
    },
    {
      id: "fig-169-median",
      title: "排序中位数的正确性",
      instruction: "切换视角并点击热点：查看排序后中间位置与频率分布，理解为什么多数元素一定覆盖中位数。",
      caption: "以 [2,2,1,1,1,2,2] 为例：排序后 [1,1,1,2,2,2,2]，下标 3 的值是 2。",
      svgModes: [
        {
          id: "sorted",
          label: "排序视角：中位数位置",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="排序中位数">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="sorted-array" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">排序后：[1,1,1,2,2,2,2]</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相同的值连续排列，长度为 7</text>
</g>
<g class="diagram-hotspot" data-hotspot="median-index" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="138" text-anchor="middle" font-size="13" fill="var(--text-primary)">中位数下标 7 // 2 = 3，sorted[3] = 2</text>
<text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 3 左侧 3 个、右侧 3 个</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-half" tabindex="0" role="button">
<rect x="36" y="188" width="330" height="70" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="201" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">左半：[1,1,1]</text>
<text x="201" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最多只能放下 3 个多数元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-half" tabindex="0" role="button">
<rect x="394" y="188" width="330" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="559" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">右半：[2,2,2]</text>
<text x="559" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 个 2 放不进两侧，必然占中间</text>
</g>
<g class="diagram-hotspot" data-hotspot="pigeon" tabindex="0" role="button">
<rect x="36" y="278" width="688" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="300" text-anchor="middle" font-size="13" fill="var(--text-primary)">鸽巢原理：超过一半的数量无法全部塞进任一侧</text>
<text x="380" y="320" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以中间位置一定属于多数元素</text>
</g>
</svg>`,
          hotspots: [
            { id: "sorted-array", title: "排序后连续", detail: "排序把相同值聚在一起，得到 [1,1,1,2,2,2,2]；多数元素 2 形成长度 4 的连续段，已经超过数组长度 7 的一半，位置非常稳固。", relatedFrame: "contrast" },
            { id: "median-index", title: "中位数下标", detail: "长度 7 的中位数下标是 7 // 2 = 3，sorted[3] = 2；无论从左边数还是从右边数，第 4 个位置都落在最长的连续段里，所以取它一定安全。", relatedFrame: "contrast" },
            { id: "left-half", title: "左侧容量", detail: "中位数左侧只有 3 个位置；即使把多数元素全部放在左边，也只能放 3 个，而 2 一共有 4 个，必然溢出到下标 3 的位置。", relatedFrame: "contrast" },
            { id: "right-half", title: "右侧容量", detail: "右侧同样只有 3 个位置；4 个 2 也无法全部放到右边，所以下标 3 一定被 2 占据，取中位数就能直接拿到答案，无需统计频率。", relatedFrame: "contrast" },
            { id: "pigeon", title: "鸽巢原理", detail: "超过一半的元素数量大于任一侧的容量，无论怎么分布都会覆盖中间位置；这就是排序法中位数正确性的完整理由。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "frequency",
          label: "频率视角：超过一半",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="频率分布">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="freq-two" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 出现 4 次（超过 7/2 = 3.5）</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">多数元素的定义就是严格大于一半</text>
</g>
<g class="diagram-hotspot" data-hotspot="freq-one" tabindex="0" role="button">
<rect x="36" y="114" width="688" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">1 出现 3 次（不到一半）</text>
<text x="380" y="162" text-anchor="middle" font-size="11" fill="var(--text-secondary)">其他元素合计也一定小于一半</text>
</g>
<g class="diagram-hotspot" data-hotspot="half-line" tabindex="0" role="button">
<rect x="36" y="192" width="688" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">半数分界线：3.5</text>
<text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 在这条线之上，3 在之下</text>
</g>
<g class="diagram-hotspot" data-hotspot="unique" tabindex="0" role="button">
<rect x="36" y="270" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">多数元素最多只有一个</text>
<text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个元素都超过一半会矛盾：和大于 n</text>
</g>
</svg>`,
          hotspots: [
            { id: "freq-two", title: "2 的频率", detail: "数字 2 出现 4 次，而数组中一半是 3.5，4 严格大于 3.5；这满足多数元素的定义，也是投票法能保证它胜出的数量基础。", relatedFrame: "contrast" },
            { id: "freq-one", title: "1 的频率", detail: "数字 1 出现 3 次，3 小于 3.5；其他元素合计不到一半，所以抵消时它们最多与多数元素同归于尽到刚好剩一个。", relatedFrame: "contrast" },
            { id: "half-line", title: "半数分界线", detail: "把 3.5 画成一条线：4 在上方、3 在下方，一眼能看出谁超过一半；判断多数元素时必须用严格大于，等于一半不算多数。", relatedFrame: "contrast" },
            { id: "unique", title: "唯一性", detail: "如果两个元素都超过一半，它们的次数之和会大于 n，与数组长度矛盾；所以多数元素最多只有一个，找到即可返回。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "原数组",
        afterLabel: "排序后取中位数",
        sliderLabel: "对比滑杆：拖动查看排序前后的变化",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="原数组"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[2, 2, 1, 1, 1, 2, 2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">顺序混乱，无法直接定位多数元素</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="排序后"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1, 1, 1, 2, 2, 2, 2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">中位数下标 3 的值是 2</text></svg>`,
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-vote",
      title: "主解法 trace：摩尔投票",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示摩尔投票：读入元素、比较候选人、加票或减票、归零换人，并显示净胜票。与 contrast 的排序中位数法相比，它只扫描一遍且空间 O(1)，并在第一个元素后提出“下一步做什么”的预测问题。",
      presets: [
        { label: "常规：多数元素在两端", value: "2,2,1,1,1,2,2", explanation: "常规用例，候选人换过两次，最终答案是 2。" },
        { label: "边界：所有元素相同", value: "4,4,4", explanation: "边界用例，count 一路增长到 3，候选人始终是 4。" },
        { label: "反直觉：候选人频繁更换", value: "1,2,3,2,2", explanation: "反直觉用例，候选人多次更换，最终 2 以 3/5 胜出。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 2,2,1,1,1,2,2",
        example: "2,2,1,1,1,2,2",
        limits: "1~30 个整数；空串、非整数与超长输入返回 ok:false。",
      },
      parseInput: parseLc0169Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "3": "候选人初始为空。",
          "4": "净胜票从 0 开始。",
          "6": "票数为 0 时必须换人。",
          "8": "相同元素加一票。",
          "10": "不同元素减一票。",
          "11": "最终候选人就是多数元素。",
        },
        js: {
          "3": "let 声明候选人。",
          "4": "净胜票。",
          "6": "归零换人。",
          "9": "同票加一。",
          "12": "异票减一。",
          "15": "返回候选人。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：count 等于候选人票数减去其他元素票数的净胜值。",
      quizPromptCount: 1,
      ariaLabel: "多数元素动画舞台：数组格子、当前下标与 candidate/count 辅助行同步。",
    },
    {
      id: "scene-contrast-median",
      title: "对照：排序后取中位数",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图展示排序后的数组：多数元素数量超过一半，必然覆盖中位数下标。它与 trace 的投票法结果相同，但需要 O(n log n) 排序，适合说明“空间 O(1)”与“实现简单”之间的取舍。",
      presets: [
        { label: "常规：7 个元素", value: "2,2,1,1,1,2,2", explanation: "常规用例，排序后中位数是 2。" },
        { label: "边界：只有一个元素", value: "7", explanation: "边界用例，中位数下标 0，直接返回 7。" },
        { label: "反直觉：负数混合", value: "-1,-1,2,-1", explanation: "反直觉用例，-1 出现 3 次超过 2，排序后中位数是 -1。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 2,2,1,1,1,2,2",
        example: "-1,-1,2,-1",
        limits: "1~30 个整数；空串、非法字符与超长输入返回 ok:false。",
      },
      parseInput: parseLc0169Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "注释说明中位数法的依据。",
          "3": "原地排序，会修改输入。",
          "4": "取中间下标的值。",
        },
        js: {
          "2": "注释说明依据。",
          "3": "数值排序必须提供比较函数。",
          "4": "Math.floor 取中间下标。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：排序后多数元素形成超过一半的连续段，必然覆盖中位数下标。",
      quizPromptCount: 1,
      ariaLabel: "排序中位数动画舞台：折线图、中位数标注与下标辅助行同步。",
    },
  ],

  pitfalls: [
    {
      title: "count 归零却没有换候选人",
      badHtml: "<p>错误做法：只做 <code>count += x === candidate ? 1 : -1</code>，忘记在 count 为 0 时把候选人换成当前数。</p>",
      goodHtml: "<p>正确做法：先判断 <code>count === 0</code> 并换人，再比较加票或减票。</p>",
      badCode: "for (const x of nums) {\n  count += x === candidate ? 1 : -1;\n}",
      goodCode: "for (const x of nums) {\n  if (count === 0) candidate = x;\n  count += x === candidate ? 1 : -1;\n}",
      why: "票数归零说明之前的候选人已被完全抵消；不换人会让新元素继续给旧候选人减票，最终候选人可能是错的。",
    },
    {
      title: "把元素的票数当成净胜票",
      badHtml: "<p>错误做法：用绝对值或真实计数代替净胜票，遇到不同元素时直接清零。</p>",
      goodHtml: "<p>正确做法：不同元素只减一票，让双方成对抵消。</p>",
      badCode: "if (x !== candidate) count = 0; // 错误：一次抵消全部",
      goodCode: "if (x !== candidate) count -= 1;",
      why: "每个不同元素只抵消一票；一次清零会让多数元素之外的少量干扰元素也能把候选人赶下台。",
    },
    {
      title: "题目不保证多数元素时忘记验证",
      badHtml: "<p>错误做法：直接返回 candidate，即使数组里根本没有多数元素。</p>",
      goodHtml: "<p>正确做法：再扫一遍统计 candidate 的次数，确认大于 n/2。</p>",
      badCode: "return candidate; // 可能返回一个只出现一次的数",
      goodCode: "const times = nums.filter((v) => v === candidate).length;\nreturn times > nums.length / 2 ? candidate : -1;",
      why: "投票法在没有多数元素时也可能留下某个候选人，必须二次验证才能保证答案正确。",
    },
  ],

  interview: [
    {
      question: "如何验证投票得到的候选人真的是多数元素？",
      answer:
        "再遍历一次数组统计候选人出现次数，判断是否大于 n/2。题目保证存在时可以省略，但工程实现通常保留验证，以防输入不满足前提。",
      followUp: "验证会增加多少时间与空间？",
    },
    {
      question: "如果要求找出现次数超过 n/3 的元素呢？",
      answer:
        "推广为“最多两个候选人”的投票：维护两个候选人与两个计数，遇到相同加票、不同则抵消，最后对两个候选人分别验证。空间仍是 O(1)。",
      followUp: "为什么超过 n/3 最多只有两个？",
    },
    {
      question: "流式数据或分布式场景怎么求多数元素？",
      answer:
        "单机流式仍可用摩尔投票，只需一遍且常数空间；分布式可以各分片求候选，再把候选合并投票，最后全局验证，思想是“可合并的抵消状态”。",
      followUp: "分片候选合并时为什么不会漏掉全局多数元素？",
    },
  ],

  quiz: [
    {
      question: "count 为 0 时应该做什么？",
      options: ["把当前元素设为候选人", "跳过当前元素", "把 count 设为 1 但不换人"],
      answerIndex: 0,
      explanation: "票数归零表示之前候选人被完全抵消，必须换人。",
    },
    {
      question: "遇到与候选人不同的元素时？",
      options: ["count 减一", "count 清零", "换候选人并加一"],
      answerIndex: 0,
      explanation: "不同元素与候选人成对抵消，各少一票。",
    },
    {
      question: "摩尔投票的额外空间复杂度是？",
      options: ["O(1)", "O(n)", "O(n log n)"],
      answerIndex: 0,
      explanation: "只需要 candidate 与 count 两个变量。",
    },
    {
      question: "排序取中位数法的时间复杂度是？",
      options: ["O(n log n)", "O(n)", "O(1)"],
      answerIndex: 0,
      explanation: "排序是主要开销，之后取中位数只需 O(1)。",
    },
  ],

  relatedProblems: [
    { id: "lc0136", reason: "只出现一次的数字同样利用“成对抵消”，只是用异或代替了投票。" },
    { id: "lc0287", reason: "寻找重复数也依赖计数与不变量，并可用二分计数作为对照解法。" },
  ],
  relatedTopicIds: ["01-complexity"],
};

export default PROBLEM_DATA;
