/* ==========================================================================
   lc0031.js — LeetCode Hot 100 内容模块（下一个排列）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 代码文本 ------------------------------ */

const TRACE_PY = `def next_permutation(nums):
    i = len(nums) - 2
    while i >= 0 and nums[i] >= nums[i + 1]:
        i -= 1
    if i >= 0:
        j = len(nums) - 1
        while nums[j] <= nums[i]:
            j -= 1
        nums[i], nums[j] = nums[j], nums[i]
    lo, hi = i + 1, len(nums) - 1
    while lo < hi:
        nums[lo], nums[hi] = nums[hi], nums[lo]
        lo += 1
        hi -= 1
    return nums`;

const TRACE_JS = `function nextPermutation(nums) {
  let i = nums.length - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) {
    i -= 1;
  }
  if (i >= 0) {
    let j = nums.length - 1;
    while (nums[j] <= nums[i]) {
      j -= 1;
    }
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  let lo = i + 1;
  let hi = nums.length - 1;
  while (lo < hi) {
    [nums[lo], nums[hi]] = [nums[hi], nums[lo]];
    lo += 1;
    hi -= 1;
  }
  return nums;
}`;

const CONTRAST_PY = `def next_permutation_sort(nums):
    i = len(nums) - 2
    while i >= 0 and nums[i] >= nums[i + 1]:
        i -= 1
    if i >= 0:
        j = len(nums) - 1
        while nums[j] <= nums[i]:
            j -= 1
        nums[i], nums[j] = nums[j], nums[i]
    nums[i + 1:] = sorted(nums[i + 1:])
    return nums`;

const CONTRAST_JS = `function nextPermutationSort(nums) {
  let i = nums.length - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) {
    i -= 1;
  }
  if (i >= 0) {
    let j = nums.length - 1;
    while (nums[j] <= nums[i]) {
      j -= 1;
    }
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  const suffix = nums.slice(i + 1).sort((a, b) => a - b);
  nums.splice(i + 1, nums.length, ...suffix);
  return nums;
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

function parseLc0031Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数，例如 1,3,2。" };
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
    return { ok: false, error: "输入格式有误，请按 1,3,2 这样书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function arrayVisual(nums, opts) {
  const o = opts || {};
  const pointers = [];
  if (Number.isInteger(o.i)) pointers.push({ index: o.i, name: "i", color: "a" });
  if (Number.isInteger(o.j) && o.j !== o.i) pointers.push({ index: o.j, name: "j", color: "b" });
  if (Number.isInteger(o.lo) && o.lo !== o.i && o.lo !== o.j) pointers.push({ index: o.lo, name: "lo", color: "c" });
  if (Number.isInteger(o.hi) && o.hi !== o.lo && o.hi !== o.i && o.hi !== o.j) pointers.push({ index: o.hi, name: "hi", color: "d" });
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({
      value,
      state: index === o.active ? "active" : index === o.swap ? "swap" : o.suffixStart !== undefined && index > o.suffixStart ? "done" : "idle",
      label: `a[${index}]`,
    })),
    pointers,
    auxRows: [
      { title: "阶段", items: [o.phase || "准备"] },
      { title: "降序后缀", items: [o.suffixText || "未确定"] },
    ],
  };
}

function lineVisual(nums, opts) {
  const o = opts || {};
  const active = Number.isInteger(o.active) ? o.active : -1;
  return {
    type: "line-chart",
    points: nums.map((value, index) => ({
      x: index,
      label: `#${index}`,
      value,
      state: index === active ? "active" : o.suffixStart !== undefined && index > o.suffixStart ? "done" : "idle",
    })),
    series: [{ name: "数组值", values: nums, colorToken: "accent" }],
    shadedAreas:
      o.suffixStart !== undefined && o.suffixStart < nums.length - 1
        ? [{ start: o.suffixStart + 1, end: nums.length - 1, label: "降序后缀", state: "done" }]
        : [],
    annotations:
      o.note && active >= 0
        ? [{ x: active, y: nums[active], text: o.note, state: "active" }]
        : [],
    axis: { xLabel: "下标", yLabel: "元素值" },
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：n = ${n}，从右往左找拐点`,
    description: `数组为 [${nums.join(", ")}]。字典序中“下一个更大排列”的关键是从右往左找第一对升序邻居 nums[i] < nums[i+1]；下标从 n-2 = ${n - 2} 开始。`,
    codeLines: { py: [lineOf(PY_T, "i = len(nums) - 2")], js: [lineOf(JS_T, "let i = nums.length - 2")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "i", value: String(n - 2), changed: true },
    ],
    visual: arrayVisual(nums, { i: n - 2, phase: "初始化", suffixText: "从右往左扫描" }),
    invariant: "不变量：i 右侧的后缀始终是降序排列。",
  });

  push({
    title: "为什么拐点右边一定是降序",
    description: `从右往左扫描时，只要 nums[i] >= nums[i+1] 就继续左移；停下来时 i 右侧的所有元素都满足降序，也就是已经是从大到小的“最大排列”。`,
    codeLines: { py: [lineOf(PY_T, "while i >= 0"), lineOf(PY_T, "i -= 1")], js: [lineOf(JS_T, "while (i >= 0"), lineOf(JS_T, "i -= 1")] },
    variables: [
      { name: "后缀性质", value: "降序", changed: true },
      { name: "i", value: String(n - 2), changed: false },
    ],
    visual: arrayVisual(nums, { i: n - 2, phase: "后缀说明" }),
  });

  let i = n - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) {
    push({
      title: `检查 i = ${i}：nums[${i}] = ${nums[i]}，nums[${i + 1}] = ${nums[i + 1]}`,
      description: `比较相邻两格：${nums[i]} 与 ${nums[i + 1]}；${nums[i] >= nums[i + 1] ? "前者不小于后者，说明这段仍是降序，拐点还在更左边。" : "前者小于后者，找到了拐点。"}`,
      codeLines: { py: [lineOf(PY_T, "while i >= 0"), lineOf(PY_T, "i -= 1")], js: [lineOf(JS_T, "while (i >= 0"), lineOf(JS_T, "i -= 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "nums[i+1]", value: String(nums[i + 1]), changed: true },
      ],
      visual: arrayVisual(nums, { i, active: i, phase: "扫描拐点", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
    });
    i -= 1;
    push({
      title: `i 左移：i = ${i}`,
      description: `${nums[i + 1]} 与 ${nums[i + 2] === undefined ? "边界" : nums[i + 2]} 构成的部分继续满足降序，把 i 移到 ${i}；${i < 0 ? "已经越过数组最左端，说明整个数组完全降序。" : `接下来比较 nums[${i}] 与 nums[${i + 1}]。`}`,
      codeLines: { py: [lineOf(PY_T, "i -= 1")], js: [lineOf(JS_T, "i -= 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "后缀起点", value: String(i + 1), changed: true },
      ],
      visual: arrayVisual(nums, { i: Math.max(0, i), phase: "左移", suffixText: `[${Math.max(0, i + 1)}, ${n - 1}]` }),
    });
  }

  if (i >= 0) {
    push({
      title: `找到拐点：i = ${i}，nums[${i}] = ${nums[i]} < ${nums[i + 1]}`,
      description: `下标 ${i} 是第一个满足升序的位置；要得到“下一个”排列，需要把 nums[${i}] 换成后缀中比它大的最小值，然后把后缀变成升序。`,
      codeLines: { py: [lineOf(PY_T, "if i >= 0")], js: [lineOf(JS_T, "if (i >= 0)")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "pivot", value: String(nums[i]), changed: true },
      ],
      visual: arrayVisual(nums, { i, active: i, phase: "找到拐点", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
    });

    let j = n - 1;
    while (nums[j] <= nums[i]) {
      push({
        title: `找后继：j = ${j}，nums[${j}] = ${nums[j]} ≤ ${nums[i]}`,
        description: `后缀是降序的，从最右端开始找第一个严格大于 ${nums[i]} 的数；${nums[j]} 不大于 ${nums[i]}，继续左移 j。`,
        codeLines: { py: [lineOf(PY_T, "while nums[j] <= nums[i]")], js: [lineOf(JS_T, "while (nums[j] <= nums[i])")] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "nums[j]", value: String(nums[j]), changed: true },
          { name: "pivot", value: String(nums[i]), changed: false },
        ],
        visual: arrayVisual(nums, { i, j, active: j, phase: "找后继", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
      });
      j -= 1;
      push({
        title: `j 左移：j = ${j}`,
        description: `nums[${j}] = ${nums[j]}，继续与 ${nums[i]} 比较；因为后缀降序，第一个大于它的值就是“最小的更大值”。`,
        codeLines: { py: [lineOf(PY_T, "j -= 1")], js: [lineOf(JS_T, "j -= 1")] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "nums[j]", value: String(nums[j]), changed: true },
        ],
        visual: arrayVisual(nums, { i, j, active: j, phase: "后继左移", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
      });
    }

    push({
      title: `后继找到：j = ${j}，nums[${j}] = ${nums[j]} > ${nums[i]}`,
      description: `从右往左第一个严格大于 ${nums[i]} 的是 ${nums[j]}；它能保证交换后整个排列变大，而且变大幅度最小。`,
      codeLines: { py: [lineOf(PY_T, "while nums[j] <= nums[i]")], js: [lineOf(JS_T, "while (nums[j] <= nums[i])")] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "nums[j]", value: String(nums[j]), changed: true },
      ],
      visual: arrayVisual(nums, { i, j, active: j, phase: "后继确定", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
    });

    const swapA = nums[i];
    const swapB = nums[j];
    nums[i] = swapB;
    nums[j] = swapA;
    push({
      title: `交换 nums[${i}] 与 nums[${j}]：${swapA} ↔ ${swapB}`,
      description: `交换后前缀变成 ${nums.slice(0, i + 1).join(", ")}，已经比原排列大；但后缀 [${i + 1}, ${n - 1}] 仍是降序，需要反转成升序才是最小的更大排列。`,
      codeLines: { py: [lineOf(PY_T, "nums[i], nums[j]")], js: [lineOf(JS_T, "[nums[i], nums[j]]")] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "j", value: String(j), changed: false },
        { name: "交换", value: `${swapA} ↔ ${swapB}`, changed: true },
      ],
      visual: arrayVisual(nums, { i, j, swap: i, phase: "交换", suffixText: `[${i + 1}, ${n - 1}] 降序` }),
    });
  } else {
    push({
      title: "没有拐点：整个数组完全降序",
      description: `i 一直减到 -1，说明不存在 nums[i] < nums[i+1]；当前排列已经是字典序最大的排列，它的“下一个”要回到最小的升序排列。`,
      codeLines: { py: [lineOf(PY_T, "if i >= 0")], js: [lineOf(JS_T, "if (i >= 0)")] },
      variables: [
        { name: "i", value: "-1", changed: true },
        { name: "排列", value: "已是最大", changed: true },
      ],
      visual: arrayVisual(nums, { phase: "完全降序", suffixText: `[0, ${n - 1}] 降序` }),
    });
    push({
      title: "整体反转即可回到最小排列",
      description: `完全降序 [${nums.join(", ")}] 的下一项是升序 [${nums.slice().sort((a, b) => a - b).join(", ")}]；下面的反转循环正好把整个数组翻转。`,
      codeLines: { py: [lineOf(PY_T, "lo, hi = i + 1")], js: [lineOf(JS_T, "let lo = i + 1")] },
      variables: [
        { name: "lo", value: "0", changed: true },
        { name: "hi", value: String(n - 1), changed: true },
      ],
      visual: arrayVisual(nums, { lo: 0, hi: n - 1, phase: "整体反转", suffixText: `[0, ${n - 1}] 降序` }),
    });
  }

  let lo = i + 1;
  let hi = n - 1;
  push({
    title: `反转后缀：lo = ${lo}，hi = ${hi}`,
    description: `后缀 [${lo}, ${hi}] 是降序，双指针从两端交换即可变成升序，不需要排序；这是 O(length) 的操作。`,
    codeLines: { py: [lineOf(PY_T, "lo, hi = i + 1"), lineOf(PY_T, "while lo < hi")], js: [lineOf(JS_T, "let lo = i + 1"), lineOf(JS_T, "let hi = nums.length - 1")] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
    ],
    visual: arrayVisual(nums, { lo, hi, phase: "反转开始", suffixStart: i, suffixText: `[${lo}, ${hi}]` }),
    quizPrompt: {
      question: `后缀 [${nums.slice(lo, hi + 1).join(", ")}] 是降序，反转后会变成？`,
      options: ["升序，即该前缀下的最小排列", "仍然是降序", "顺序随机"],
      answerIndex: 0,
      explanation: "降序数组反转就是升序，这样前缀确定变大而后缀最小，合起来才是下一个排列。",
    },
  });

  while (lo < hi) {
    const a = nums[lo];
    const b = nums[hi];
    nums[lo] = b;
    nums[hi] = a;
    push({
      title: `交换 ${a} 与 ${b}：lo = ${lo}，hi = ${hi}`,
      description: `把后缀两端的 ${a} 与 ${b} 对调，降序前缀的最大值移到右端、最小值移到左端；交换后 lo 右移、hi 左移。`,
      codeLines: { py: [lineOf(PY_T, "nums[lo], nums[hi]")], js: [lineOf(JS_T, "[nums[lo], nums[hi]]")] },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
        { name: "交换", value: `${a} ↔ ${b}`, changed: true },
      ],
      visual: arrayVisual(nums, { lo, hi, swap: lo, phase: "反转交换", suffixStart: i }),
    });
    lo += 1;
    hi -= 1;
    push({
      title: `指针收拢：lo = ${lo}，hi = ${hi}`,
      description: `两端各处理完一个元素，剩余区间 [${lo}, ${hi}] ${lo <= hi ? "还需要继续" : "已经为空，反转完成"}。`,
      codeLines: { py: [lineOf(PY_T, "lo += 1"), lineOf(PY_T, "hi -= 1")], js: [lineOf(JS_T, "lo += 1"), lineOf(JS_T, "hi -= 1")] },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
      ],
      visual: arrayVisual(nums, { lo: Math.max(0, lo), hi: Math.max(0, hi), phase: "指针收拢", suffixStart: i }),
    });
  }

  push({
    title: `后缀反转完成：[${nums.slice(i + 1).join(", ")}] 升序`,
    description: `后缀现在是升序（共 ${Math.max(0, n - i - 1)} 个元素），配合已经增大的前缀，得到的就是“恰好比原排列大的最小排列”。`,
    codeLines: { py: [lineOf(PY_T, "while lo < hi")], js: [lineOf(JS_T, "while (lo < hi)")] },
    variables: [
      { name: "后缀", value: `[${nums.slice(i + 1).join(", ")}]`, changed: true },
      { name: "后缀长度", value: String(Math.max(0, n - i - 1)), changed: true },
    ],
    visual: arrayVisual(nums, { phase: "后缀完成", suffixStart: i }),
  });

  push({
    title: `反转核对：后缀 ${Math.max(0, n - i - 1)} 个元素已升序`,
    description: `原后缀是降序，交换后仍降序，反转用了约 ${Math.floor(Math.max(0, n - i - 1) / 2)} 次交换就得到升序；比排序省去了比较开销，总操作仍在 O(${n}) 内。`,
    codeLines: { py: [lineOf(PY_T, "while lo < hi")], js: [lineOf(JS_T, "while (lo < hi)")] },
    variables: [
      { name: "后缀长度", value: String(Math.max(0, n - i - 1)), changed: true },
      { name: "交换次数", value: String(Math.floor(Math.max(0, n - i - 1) / 2)), changed: true },
    ],
    visual: arrayVisual(nums, { phase: "核对", suffixStart: i }),
  });

  push({
    title: `最终结果：[${nums.join(", ")}]`,
    description: `原地修改完成，返回 [${nums.join(", ")}]；它比原排列大，且是所有更大排列中最小的一个。`,
    codeLines: { py: [lineOf(PY_T, "return nums")], js: [lineOf(JS_T, "return nums")] },
    variables: [
      { name: "结果", value: nums.join(", "), changed: true },
    ],
    visual: arrayVisual(nums, { phase: "完成", suffixStart: i }),
  });

  push({
    title: "结果验证：下一个字典序",
    description: `在所有排列中，[${nums.join(", ")}] 紧跟在原排列之后：前缀在拐点处变大，后缀被压到最小升序，因此没有别的排列能夹在两者之间。`,
    codeLines: { py: [lineOf(PY_T, "return nums")], js: [lineOf(JS_T, "return nums")] },
    variables: [
      { name: "比原排列大", value: "是", changed: false },
      { name: "是否最小更大", value: "是", changed: false },
    ],
    visual: arrayVisual(nums, { phase: "验证", suffixStart: i }),
  });

  push({
    title: "复杂度回顾：O(n) 时间、O(1) 空间",
    description: `最多扫描数组 3 次（找拐点、找后继、反转后缀），每次线性，总时间 O(${n})；只用了 i、j、lo、hi 四个下标，额外空间 O(1)。`,
    codeLines: { py: [lineOf(PY_T, "i = len(nums) - 2")], js: [lineOf(JS_T, "let i = nums.length - 2")] },
    variables: [
      { name: "时间", value: `O(${n})`, changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: arrayVisual(nums, { phase: "回顾", suffixStart: i }),
  });

  return steps;
}

/* ------------------------------ 对照：排序后缀 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：n = ${n}，先找拐点`,
    description: `数组 [${nums.join(", ")}]。这个对照版本把“反转后缀”换成“排序后缀”：因为后缀已经是降序，排序成升序与反转的结果完全一样，只是代价从 O(k) 变成 O(k log k)。`,
    codeLines: { py: [lineOf(PY_C, "i = len(nums) - 2")], js: [lineOf(JS_C, "let i = nums.length - 2")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "策略", value: "排序后缀", changed: true },
    ],
    visual: lineVisual(nums, { seriesName: "原数组" }),
  });

  let i = n - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) {
    push({
      title: `扫描拐点 i = ${i}：${nums[i]} ≥ ${nums[i + 1]}`,
      description: `折线上从右往左这段是下降的，i 左移；当前后缀 [${i + 1}, ${n - 1}] 是降序，长度为 ${n - 1 - i}。`,
      codeLines: { py: [lineOf(PY_C, "while i >= 0"), lineOf(PY_C, "i -= 1")], js: [lineOf(JS_C, "while (i >= 0"), lineOf(JS_C, "i -= 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "后缀长度", value: String(n - 1 - i), changed: true },
      ],
      visual: lineVisual(nums, { active: i, suffixStart: i, note: `${nums[i]} ≥ ${nums[i + 1]}` }),
    });
    i -= 1;
  }

  if (i >= 0) {
    push({
      title: `拐点 i = ${i}：${nums[i]} < ${nums[i + 1]}`,
      description: `折线在这里由下降转为上升，是最右边的“山谷”。把 ${nums[i]} 换成后缀里更大的数，才能让排列变大。`,
      codeLines: { py: [lineOf(PY_C, "if i >= 0")], js: [lineOf(JS_C, "if (i >= 0)")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "pivot", value: String(nums[i]), changed: true },
      ],
      visual: lineVisual(nums, { active: i, suffixStart: i, note: `拐点 ${nums[i]}` }),
    });

    let j = n - 1;
    while (nums[j] <= nums[i]) {
      push({
        title: `后继扫描 j = ${j}：${nums[j]} ≤ ${nums[i]}`,
        description: `后缀降序，从右端找第一个严格大于 ${nums[i]} 的值；${nums[j]} 不够大，j 左移，折线上的点继续往左看。`,
        codeLines: { py: [lineOf(PY_C, "while nums[j] <= nums[i]")], js: [lineOf(JS_C, "while (nums[j] <= nums[i])")] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "nums[j]", value: String(nums[j]), changed: true },
        ],
        visual: lineVisual(nums, { active: j, suffixStart: i, note: `${nums[j]} ≤ ${nums[i]}` }),
      });
      j -= 1;
    }
    push({
      title: `后继 j = ${j}：${nums[j]} > ${nums[i]}`,
      description: `找到最小的更大值 ${nums[j]}，交换后前缀增大；接着把后缀排序成升序，得到最小的更大排列。`,
      codeLines: { py: [lineOf(PY_C, "while nums[j] <= nums[i]")], js: [lineOf(JS_C, "while (nums[j] <= nums[i])")] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "nums[j]", value: String(nums[j]), changed: true },
      ],
      visual: lineVisual(nums, { active: j, suffixStart: i, note: `后继 ${nums[j]}` }),
    });
    const a = nums[i];
    const b = nums[j];
    nums[i] = b;
    nums[j] = a;
    push({
      title: `交换 ${a} 与 ${b}`,
      description: `交换后数组为 [${nums.join(", ")}]，前缀已经变大；后缀 [${i + 1}, ${n - 1}] 仍保持降序。`,
      codeLines: { py: [lineOf(PY_C, "nums[i], nums[j]")], js: [lineOf(JS_C, "[nums[i], nums[j]]")] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "j", value: String(j), changed: false },
      ],
      visual: lineVisual(nums, { active: i, suffixStart: i, note: "交换后" }),
    });
  } else {
    push({
      title: "完全降序：没有拐点",
      description: `i = -1，当前排列是最大值；排序整个数组即可得到最小排列，后缀概念退化为整个数组。`,
      codeLines: { py: [lineOf(PY_C, "if i >= 0")], js: [lineOf(JS_C, "if (i >= 0)")] },
      variables: [
        { name: "i", value: "-1", changed: true },
        { name: "后缀", value: "整个数组", changed: true },
      ],
      visual: lineVisual(nums, { suffixStart: -1, note: "整体降序" }),
    });
  }

  const suffixBefore = nums.slice(i + 1);
  for (let idx = i + 1; idx < n; idx += 1) {
    push({
      title: `排序后缀：处理下标 ${idx}，当前值 ${nums[idx]}`,
      description: `对后缀 [${nums.slice(i + 1).join(", ")}] 排序；第 ${idx - i} 个位置会放入剩余元素中的最小值，排序完成后后缀升序。`,
      codeLines: { py: [lineOf(PY_C, "nums[i + 1:] = sorted")], js: [lineOf(JS_C, "const suffix")] },
      variables: [
        { name: "idx", value: String(idx), changed: true },
        { name: "后缀", value: `[${nums.slice(i + 1).join(", ")}]`, changed: true },
      ],
      visual: lineVisual(nums, { active: idx, suffixStart: i, note: `排序中 #${idx}` }),
    });
  }

  const sortedSuffix = nums.slice(i + 1).sort((a, b) => a - b);
  nums.splice(i + 1, n - i - 1, ...sortedSuffix);
  push({
    title: `排序完成：[${nums.join(", ")}]`,
    description: `后缀从降序 [${suffixBefore.join(", ")}] 变成升序 [${sortedSuffix.join(", ")}]；结果与反转法相同，但排序是 O(k log k)。`,
    codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
    variables: [
      { name: "结果", value: nums.join(", "), changed: true },
    ],
    visual: lineVisual(nums, { suffixStart: i, note: "排序后" }),
    quizPrompt: {
      question: `后缀 [${sortedSuffix.join(", ")}] 排好序后，整个排列是？`,
      options: ["恰好比原排列大的最小排列", "最大排列", "原排列不变"],
      answerIndex: 0,
      explanation: "前缀已经最小地增大，后缀又是升序最小，所以整体就是下一个排列。",
    },
  });

  push({
    title: "为什么反转就够了",
    description: `后缀原本严格降序（可能含相等元素），长度 ${Math.max(0, n - i - 1)}；把它反转就是升序。排序列举了更多比较，却得到同一个结果，这正是原解法 O(n) 的来源。`,
    codeLines: { py: [lineOf(PY_C, "nums[i + 1:] = sorted")], js: [lineOf(JS_C, "nums.splice")] },
    variables: [
      { name: "反转代价", value: "O(k)", changed: true },
      { name: "排序代价", value: "O(k log k)", changed: false },
    ],
    visual: lineVisual(nums, { suffixStart: i }),
  });

  push({
    title: "复杂度对比：O(n) vs O(n log n)",
    description: `最坏情况下后缀长度接近 n，排序把总时间推到 O(n log n)；反转法总时间 O(n)，空间都是 O(1)。`,
    codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
    variables: [
      { name: "反转法", value: "O(n)", changed: false },
      { name: "排序法", value: "O(n log n)", changed: true },
    ],
    visual: lineVisual(nums, { suffixStart: i }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0031",
  number: 31,
  order: 99,
  title: "下一个排列",
  difficulty: "中等",
  categoryId: "tricks",
  estimatedTime: "30~50 分钟",
  signals: ["下一个字典序", "下降拐点", "后继交换", "后缀反转"],
  tags: ["数组", "双指针", "模拟"],
  relatedTopicIds: ["02-array-two-pointers"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0031",
  hrefHot: "problem.html?id=lc0031",
  dataFile: "hot100/data/lc0031.js",
  oneLiner: "从右找拐点、找最小更大后继、交换后反转降序后缀，三步得到下一个字典序排列。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个整数数组，把它重新排列成字典序中“恰好比当前排列大”的下一个排列；如果当前已经是最大排列（完全降序），就回到最小的升序排列。</p><p>必须原地修改，只允许常数额外空间。关键观察是：从右往左看，拐点右侧一定是降序，只要交换拐点与后继，再把后缀反转成升序即可。</p>",
    examples: [
      {
        input: "1,3,2",
        output: "2,1,3",
        explanation: "拐点在下标 0（1 < 3），后缀 [3,2] 中最小更大值是 2；交换得 [2,3,1]，反转后缀得 [2,1,3]。",
      },
      {
        input: "3,2,1",
        output: "1,2,3",
        explanation: "完全降序没有拐点，整体反转为升序，回到最小排列。",
      },
      {
        input: "1,1,5",
        output: "1,5,1",
        explanation: "重复元素要跳过相等值：拐点在下标 1（1 < 5），后继是 5，交换后反转单个后缀。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：长度越大，扫描与反转的步数越多，但仍是线性。",
      "元素为任意整数且可能重复：比较必须用严格不等号，跳过相等值。",
      "必须原地修改：不能返回排序后的新数组，只能交换原数组元素。",
      "下一个排列必须是最小的更大排列：交换得到更大值后，后缀要压到最小升序。",
    ],
    terms: [
      "字典序：按数组元素从左到右比较的排列顺序。",
      "拐点：最右侧满足 nums[i] < nums[i+1] 的下标 i。",
      "后继：后缀中严格大于 nums[i] 的最小值。",
      "降序后缀：拐点右侧的元素从大到小排列。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“下一个更大的排列”不是找某个数加一，而是让前缀尽量晚地变大，同时把后缀压到最小；先从右往左观察数组的形状。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>从右往左扫描时，走过的后缀始终是降序；第一个升序邻居就是拐点 i，它是“还能变大”的最右位置。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要下标。先在降序后缀里从右往左找第一个大于 nums[i] 的 j，交换后反转 [i+1, n-1]；因为后缀降序，反转就是最小的升序。</p>",
  ],

  analogyHtml:
    "<p>生活类比：组合锁的密码盘。当前刻度是 1-3-2，想拨到“下一个更大的密码”：先找到最右边还能往上拨的一位（1 可以变成 2），把它拨到刚好更大的刻度，再把右边所有位都拨回最小刻度，得到 2-1-3。</p><p>如果所有位都已经最大（3-2-1），就只能全部归零重来，得到 1-2-3。配合第 2 张交互图的四步配方观察每一步的作用。</p>",

  bruteVsOptimalHtml:
    '<div class="compare-grid"><div class="compare-card is-bad"><div class="compare-title">✗ 暴力枚举所有排列</div><div class="compare-body"><ul><li>生成全部 n! 个排列并排序。</li><li>找到当前排列的下一个。</li><li>时间 O(n!·n)，空间巨大。</li></ul><div class="compare-highlight">冗余来源：不需要知道所有排列，只需要局部调整。</div></div><div class="compare-card is-good"><div class="compare-title">✓ 拐点 + 后继 + 反转</div><div class="compare-body"><ul><li>从右找第一个升序对 i。</li><li>从右找第一个大于 nums[i] 的 j。</li><li>交换后反转后缀。</li></ul><div class="compare-highlight">优化依据：后缀已降序，反转即最小升序。</div></div></div>',

  insightHtml:
    "<p>核心思想：要让排列“变大”，必须有一个位置的值增加；要让“变大幅度最小”，这个位置应尽量靠右，且增加后的后缀要尽量小。</p><p>状态定义：i 是最右侧的升序对左下标，后缀 [i+1, n-1] 降序。交换 nums[i] 与后缀中最小的大于值 j 后，前缀确定变大；再把降序后缀反转为升序，得到该前缀下的最小排列。</p><p>边界：i = -1 表示完全降序，直接反转整个数组；重复元素用严格不等号处理。</p>",

  proofHtml:
    "<p>初始化：从 n-2 开始向左扫描，后缀为空，自然是降序。</p><p>保持：若 nums[i] ≥ nums[i+1]，把 i 纳入后缀，后缀仍降序；一旦 nums[i] < nums[i+1]，i 就是最右侧可增大的位置。</p><p>终止与最小性：交换后前缀严格变大；后缀中 j 是大于 nums[i] 的最小值，所以新前缀是所有可能中最小的大前缀。后缀被反转为升序，是该前缀下最小的排列。任何比原排列大的排列要么前缀更大，要么前缀相同而后缀更大；前者不小于我们的前缀，后者已被最小化，因此结果就是下一个排列。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,3,2]。</li><li>i=1：3 ≥ 2，后缀 [2] 降序，i 左移到 0。</li><li>i=0：1 &lt; 3，找到拐点。</li><li>j=2：2 &gt; 1，后继是 2。</li><li>交换 nums[0]、nums[2]：[2,3,1]。</li><li>反转后缀 [3,1]：[2,1,3]。</li><li>验证：[2,1,3] 确实紧跟在 [1,3,2] 之后。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "每次交换 O(1)",
    reason: "找拐点、找后继、反转后缀各最多扫描一遍数组，总操作数不超过 3n；只用常数个下标变量。",
    prerequisites: ["双指针", "字典序"],
    signals: ["下一个排列", "降序后缀", "原地修改"],
  },

  figures: [
    {
      id: "fig-031-pivot",
      title: "下降拐点与后继",
      instruction: "切换视角并点击热点：查看拐点右侧的降序后缀、后继选择与交换后的反转。",
      caption: "以 [1,3,2] 为例：拐点 i=0，后继 j=2，交换后 [2,3,1]，反转后缀得 [2,1,3]。",
      svgModes: [
        {
          id: "mountain",
          label: "折线视角：山谷与后缀",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="拐点折线">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="descending-suffix" tabindex="0" role="button">
<rect x="36" y="32" width="688" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="52" text-anchor="middle" font-size="13" fill="var(--text-primary)">后缀 [3,2] 从大到小：已经最大</text>
<text x="380" y="70" text-anchor="middle" font-size="11" fill="var(--text-secondary)">后缀再怎么重排也变不出更大的数</text>
</g>
<g class="diagram-hotspot" data-hotspot="pivot" tabindex="0" role="button">
<rect x="36" y="90" width="688" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">拐点 i=0：1 &lt; 3，是唯一还能增大的位置</text>
<text x="380" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i 越靠右，前缀变化越小</text>
</g>
<g class="diagram-hotspot" data-hotspot="successor" tabindex="0" role="button">
<rect x="36" y="148" width="688" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">后继 j=2：2 是后缀中大于 1 的最小值</text>
<text x="380" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">从右往左第一个严格大于 1 的数</text>
</g>
<g class="diagram-hotspot" data-hotspot="swap" tabindex="0" role="button">
<rect x="36" y="206" width="688" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换后 [2,3,1]：前缀变大，后缀仍降序</text>
<text x="380" y="244" text-anchor="middle" font-size="11" fill="var(--text-secondary)">此时还不是最小的更大排列</text>
</g>
<g class="diagram-hotspot" data-hotspot="reverse" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="284" text-anchor="middle" font-size="13" fill="var(--text-primary)">反转后缀 [3,1] → [1,3]，结果 [2,1,3]</text>
<text x="380" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">降序反转即升序，后缀被压到最小</text>
</g>
</svg>`,
          hotspots: [
            { id: "descending-suffix", title: "降序后缀", detail: "后缀 [3,2] 从大到小排列，是它自身所有排列中最大的；因此只改后缀不可能得到更大的排列，必须动到拐点。", relatedFrame: "trace" },
            { id: "pivot", title: "拐点 i", detail: "最右侧满足 nums[i] < nums[i+1] 的位置是 i=0，因为 1 < 3；它是“还能让排列变大”的最右位置，改它前缀变化最小。i 右侧全是降序，无论怎么重排都不会超过当前后缀。", relatedFrame: "trace" },
            { id: "successor", title: "后继 j", detail: "在降序后缀 [3,2] 中从右往左找第一个严格大于 1 的值，得到 2；它保证交换后变大，并且是所有可能中增幅最小的。", relatedFrame: "trace" },
            { id: "swap", title: "交换之后", detail: "交换 1 与 2 得 [2,3,1]，前缀已经变大；但后缀 [3,1] 仍是降序，不是最小的更大排列，还需要下一步反转。交换只解决了“更大”，没有解决“最小”。", relatedFrame: "trace" },
            { id: "reverse", title: "反转后缀", detail: "把 [3,1] 反转为 [1,3]，最终 [2,1,3]；后缀从最大排列变成最小排列，整体就是恰好比原排列大的下一个排列。这一步代价 O(k)，k 为后缀长度，比排序更省。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "duplicates",
          label: "重复元素：严格不等号",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="重复元素处理">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="strict-less" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">找拐点用 nums[i] &lt; nums[i+1]（严格）</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相等时必须继续左移，例如 [1,1,5]</text>
</g>
<g class="diagram-hotspot" data-hotspot="strict-greater" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="138" text-anchor="middle" font-size="13" fill="var(--text-primary)">找后继用 nums[j] &gt; nums[i]（严格）</text>
<text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相等时交换没有意义，排列不会变大</text>
</g>
<g class="diagram-hotspot" data-hotspot="equal-scan" tabindex="0" role="button">
<rect x="36" y="188" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">[1,5,1]：j 从 2 开始，1 不大于 1，跳过</text>
<text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">j 继续左移到 1，5 才是后继</text>
</g>
<g class="diagram-hotspot" data-hotspot="stable-result" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果 [5,1,1]：重复元素也正确</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">算法只依赖大小关系，不要求元素互不相同</text>
</g>
</svg>`,
          hotspots: [
            { id: "strict-less", title: "严格小于", detail: "找拐点时循环条件是 nums[i] >= nums[i+1] 就继续左移；若写成 >，相等元素会被当成拐点，[1,1,5] 会错误地停在 i=0。相等时交换不会让排列变大。", relatedFrame: "trace" },
            { id: "strict-greater", title: "严格大于", detail: "找后继时用 nums[j] > nums[i]：若写成 ≥，可能交换一个相等的值，数组不变大，下一个排列就错了，所以必须严格比较。这是重复元素最容易出错的地方。", relatedFrame: "trace" },
            { id: "equal-scan", title: "跳过相等", detail: "[1,5,1] 中 j 从 2 开始：nums[2]=1 不大于 nums[0]=1，跳过；j=1 时 5 大于 1，才确定后继，避免无意义交换。这一步说明后继查找必须严格比较，否则会交换到相等的值。", relatedFrame: "trace" },
            { id: "stable-result", title: "重复元素正确", detail: "算法只依赖数值大小关系，不要求元素互不相同；[1,5,1] 的下一个是 [5,1,1]，重复的 1 被正确保留在两侧，结果也是最小的更大排列。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "当前排列",
        afterLabel: "下一个排列",
        sliderLabel: "对比滑杆：拖动查看下一个排列的变化",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="当前排列"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1, 3, 2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">拐点 0，后继 2</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="下一个排列"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[2, 1, 3]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">交换后后缀最小化</text></svg>`,
      },
    },
    {
      id: "fig-031-lex",
      title: "字典序中的下一个",
      instruction: "切换视角并点击热点：查看 [1,2,3] 的排列顺序与四步配方。",
      caption: "字典序把排列按前缀从小到大排列；下一个排列就是紧邻的后一项。",
      svgModes: [
        {
          id: "order",
          label: "排列顺序：紧邻的后一项",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="字典序排列">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="current" tabindex="0" role="button">
<rect x="36" y="36" width="330" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="201" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">当前：[1,3,2]</text>
<text x="201" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">字典序中的某一项</text>
</g>
<g class="diagram-hotspot" data-hotspot="next" tabindex="0" role="button">
<rect x="394" y="36" width="330" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="559" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">下一个：[2,1,3]</text>
<text x="559" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">紧邻的后一项</text>
</g>
<g class="diagram-hotspot" data-hotspot="wrap" tabindex="0" role="button">
<rect x="36" y="122" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="148" text-anchor="middle" font-size="13" fill="var(--text-primary)">最大项 [3,2,1] 的下一个是 [1,2,3]</text>
<text x="380" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">字典序是循环的：最大之后回到最小</text>
</g>
<g class="diagram-hotspot" data-hotspot="suffix-min" tabindex="0" role="button">
<rect x="36" y="204" width="688" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">同一前缀下，后缀越小排列越小</text>
<text x="380" y="252" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以交换后要把后缀变成升序</text>
</g>
<g class="diagram-hotspot" data-hotspot="count" tabindex="0" role="button">
<rect x="36" y="290" width="688" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="311" text-anchor="middle" font-size="12" fill="var(--text-primary)">3 个互异元素共有 3! = 6 个排列，下一个就是相邻项</text>
</g>
</svg>`,
          hotspots: [
            { id: "current", title: "当前排列", detail: "把 [1,3,2] 看作字典序中的一个词：先比较第一位，再比较第二位，越小越靠前；下一个排列就是排序后紧挨着的词。", relatedFrame: "contrast" },
            { id: "next", title: "下一个排列", detail: "[2,1,3] 的首位从 1 变成 2，是第一个更大的前缀；后缀 [1,3] 又被压到最小，所以它紧邻 [1,3,2]，中间没有别的排列。这就是字典序中“紧邻”的含义。", relatedFrame: "contrast" },
            { id: "wrap", title: "循环回绕", detail: "完全降序 [3,2,1] 是最大排列，没有更大的排列；题目规定它的下一个是最小排列 [1,2,3]，回到起点。实现上就是没有拐点时反转整个数组。", relatedFrame: "contrast" },
            { id: "suffix-min", title: "后缀最小化", detail: "固定前缀后，后缀升序对应最小排列；交换让前缀变大后，必须把后缀排成升序，才能得到该前缀下最小的结果。", relatedFrame: "contrast" },
            { id: "count", title: "排列数量", detail: "3 个互异元素有 6 个排列；n 个元素有 n! 个，正因如此暴力枚举不可行，才需要 O(n) 的局部调整算法。阶乘增长也是暴力法不可行的原因。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "recipe",
          label: "四步配方：拐点、后继、交换、反转",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四步配方">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="step-1" tabindex="0" role="button">
<rect x="36" y="34" width="688" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="56" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 步：从右往左找 nums[i] &lt; nums[i+1]</text>
<text x="380" y="75" text-anchor="middle" font-size="11" fill="var(--text-secondary)">找不到则整体反转</text>
</g>
<g class="diagram-hotspot" data-hotspot="step-2" tabindex="0" role="button">
<rect x="36" y="94" width="688" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 步：从右往左找 nums[j] &gt; nums[i]</text>
<text x="380" y="135" text-anchor="middle" font-size="11" fill="var(--text-secondary)">后缀降序，第一个就是最小值</text>
</g>
<g class="diagram-hotspot" data-hotspot="step-3" tabindex="0" role="button">
<rect x="36" y="154" width="688" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 3 步：交换 nums[i] 与 nums[j]</text>
<text x="380" y="195" text-anchor="middle" font-size="11" fill="var(--text-secondary)">前缀确定变大</text>
</g>
<g class="diagram-hotspot" data-hotspot="step-4" tabindex="0" role="button">
<rect x="36" y="214" width="688" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 4 步：反转 [i+1, n-1]</text>
<text x="380" y="255" text-anchor="middle" font-size="11" fill="var(--text-secondary)">降序变升序，得到最小后缀</text>
</g>
<g class="diagram-hotspot" data-hotspot="why" tabindex="0" role="button">
<rect x="36" y="274" width="688" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么正确：前缀最小增大 + 后缀最小</text>
<text x="380" y="315" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个条件合起来就是“下一个”</text>
</g>
</svg>`,
          hotspots: [
            { id: "step-1", title: "找拐点", detail: "从 n-2 向左扫描，跳过 nums[i] ≥ nums[i+1]；停下的 i 是最右侧还能增大的位置，右侧全部降序。i 的右侧此时全部降序，这是后面能反转的前提。", relatedFrame: "trace" },
            { id: "step-2", title: "找后继", detail: "在降序后缀里从右往左找第一个严格大于 nums[i] 的值；由于后缀降序，第一个满足的就是最小值，交换后增幅最小。", relatedFrame: "trace" },
            { id: "step-3", title: "交换", detail: "交换 nums[i] 与 nums[j]，前缀确定变大；后缀仍保持降序，因为 j 右侧的元素都不大于被换入的值，换入的又是后缀中最小的更大值。", relatedFrame: "trace" },
            { id: "step-4", title: "反转后缀", detail: "把降序后缀整体反转就是升序，是该前缀下最小的排列；这一步让“更大”与“最小”同时成立，反转后前缀不变，所以结果是该前缀下最小的排列。", relatedFrame: "trace" },
            { id: "why", title: "正确性", detail: "任何更大的排列要么在 i 之前就有更大前缀，要么前缀相同而后缀更大；我们取最小的大前缀并最小化后缀，所以恰好是下一个。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "完全降序",
        afterLabel: "回绕到升序",
        sliderLabel: "对比滑杆：拖动查看最大排列的下一个",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="完全降序"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[3, 2, 1]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">没有拐点，已是最大排列</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="升序"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1, 2, 3]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">整体反转，回到最小排列</text></svg>`,
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-next",
      title: "主解法 trace：拐点、后继与反转",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示下一个排列的三段操作：从右扫描拐点、在后缀中找最小更大值并交换、反转降序后缀。与 contrast 的排序后缀法相比，它把最后一步从 O(k log k) 降到 O(k)，整体 O(n)。",
      presets: [
        { label: "常规：中间有拐点", value: "1,3,2", explanation: "常规用例，结果 [2,1,3]。" },
        { label: "边界：完全降序", value: "3,2,1", explanation: "边界用例，没有拐点，整体反转为 [1,2,3]。" },
        { label: "反直觉：重复元素", value: "1,5,1", explanation: "反直觉用例，后继扫描要跳过相等的 1，结果 [5,1,1]。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 1,3,2",
        example: "1,3,2",
        limits: "1~30 个整数，可重复、可为负数；空串、非整数与超长输入返回 ok:false。",
      },
      parseInput: parseLc0031Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "3": "i 从倒数第二个位置开始。",
          "4": "跳过降序部分，直到找到升序对。",
          "6": "存在拐点才需要找后继。",
          "8": "后缀降序，从最右端找。",
          "9": "严格大于才交换。",
          "12": "反转后缀的左端。",
          "14": "双指针交换。",
        },
        js: {
          "3": "i 从 n-2 开始。",
          "4": "降序则继续左移。",
          "7": "j 从末尾开始。",
          "9": "严格大于，跳过相等。",
          "12": "交换拐点与后继。",
          "15": "后缀起点。",
          "18": "反转降序后缀。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：i 右侧的后缀始终是降序排列。",
      quizPromptCount: 1,
      ariaLabel: "下一个排列动画舞台：数组格子、i/j/lo/hi 指针与降序后缀辅助行同步。",
    },
    {
      id: "scene-contrast-sort",
      title: "对照：排序后缀代替反转",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图展示数组形状，并把最后一步换成排序后缀：结果与反转完全相同，但代价从 O(k) 变成 O(k log k)。它与 trace 形成“同样正确、效率不同”的对照，适合说明为什么降序后缀只需反转。",
      presets: [
        { label: "常规：中间有拐点", value: "1,3,2", explanation: "常规用例，后缀 [3,2] 排序为 [2,3]。" },
        { label: "边界：完全降序", value: "3,2,1", explanation: "边界用例，整个数组排序为 [1,2,3]。" },
        { label: "反直觉：重复元素", value: "1,5,1", explanation: "反直觉用例，后缀 [1] 排序不变，结果 [5,1,1]。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 1,3,2",
        example: "3,2,1",
        limits: "1~30 个整数；空串、非法字符与超长输入返回 ok:false。",
      },
      parseInput: parseLc0031Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "同样先找拐点。",
          "4": "跳过降序后缀。",
          "6": "有拐点才交换。",
          "11": "排序后缀，代价更高。",
          "12": "返回修改后的数组。",
        },
        js: {
          "2": "i 从 n-2 开始。",
          "7": "j 从末尾找后继。",
          "12": "切片排序后缀。",
          "13": "splice 写回原数组。",
          "14": "返回结果。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：交换后前缀已增大，后缀排序为升序即最小。",
      quizPromptCount: 1,
      ariaLabel: "排序后缀动画舞台：折线图、降序后缀阴影与当前下标标注同步。",
    },
  ],

  pitfalls: [
    {
      title: "拐点比较用了 ≥ 的反面",
      badHtml: "<p>错误做法：<code>while (nums[i] &gt; nums[i+1])</code>，把相等的相邻元素当成拐点。</p>",
      goodHtml: "<p>正确做法：<code>while (nums[i] &gt;= nums[i+1])</code>，相等时继续左移。</p>",
      badCode: "while (i >= 0 && nums[i] > nums[i + 1]) {\n  i -= 1;\n}",
      goodCode: "while (i >= 0 && nums[i] >= nums[i + 1]) {\n  i -= 1;\n}",
      why: "相等元素无法通过交换得到更大的排列；用严格大于会停在错误位置，例如 [1,1] 会误判 i=0。",
    },
    {
      title: "后继查找用了 ≥",
      badHtml: "<p>错误做法：<code>while (nums[j] &gt;= nums[i]) j -= 1;</code>，可能跳过真正的后继。</p>",
      goodHtml: "<p>正确做法：<code>while (nums[j] &lt;= nums[i]) j -= 1;</code>，只跳过不大于的值。</p>",
      badCode: "while (nums[j] >= nums[i]) {\n  j -= 1;\n}",
      goodCode: "while (nums[j] <= nums[i]) {\n  j -= 1;\n}",
      why: "我们要找严格大于 nums[i] 的最小值；用 ≥ 会把相等的值也跳过，可能交换到更小或越界。",
    },
    {
      title: "交换后忘记反转后缀",
      badHtml: "<p>错误做法：交换完就直接返回，后缀仍是降序。</p>",
      goodHtml: "<p>正确做法：交换后反转 [i+1, n-1]，把后缀压到升序。</p>",
      badCode: "swap(nums[i], nums[j]);\nreturn nums; // 后缀仍是降序",
      goodCode: "swap(nums[i], nums[j]);\nreverse(nums, i + 1, nums.length - 1);",
      why: "交换只保证排列变大，不保证最小；[1,3,2] 会得到 [2,3,1] 而不是正确的 [2,1,3]。",
    },
    {
      title: "完全降序时忘记整体反转",
      badHtml: "<p>错误做法：i 变成 -1 后直接返回原数组。</p>",
      goodHtml: "<p>正确做法：把整个数组反转为升序。</p>",
      badCode: "if (i < 0) return nums;",
      goodCode: "if (i < 0) reverse(nums, 0, nums.length - 1);",
      why: "最大排列的下一个是回绕后的最小排列，不反转就返回了错误答案。",
    },
  ],

  interview: [
    {
      question: "为什么交换后反转后缀就够了，而不是排序？",
      answer:
        "后缀在交换前是降序的，交换只是把其中最小的更大值换到拐点，后缀仍然降序；降序数组反转即升序，代价 O(k)，比排序 O(k log k) 更优。",
      followUp: "如果后缀不是降序，反转还正确吗？",
    },
    {
      question: "有重复元素时算法还正确吗？",
      answer:
        "正确。关键是两处都用严格不等号：拐点判断跳过相等，后继查找也跳过相等；后缀仍保持非递增，反转后非递减，得到的是最小的更大排列。",
      followUp: "把 [1,5,1] 完整走一遍。",
    },
    {
      question: "如何求上一个排列？",
      answer:
        "对称地：从右找第一个 nums[i] > nums[i+1] 的拐点，在后缀中找严格小于 nums[i] 的最大值交换，再把后缀反转为降序。复杂度同样是 O(n)。",
      followUp: "上一个排列的后缀在扫描中是升序还是降序？",
    },
  ],

  quiz: [
    {
      question: "拐点的定义是？",
      options: ["最右侧的 nums[i] < nums[i+1]", "最左侧的 nums[i] > nums[i+1]", "数组最大值"],
      answerIndex: 0,
      explanation: "后缀已经最大，最右的升序对才是能增大的位置。",
    },
    {
      question: "后继 j 应满足？",
      options: ["nums[j] > nums[i] 且最小", "nums[j] < nums[i] 且最大", "nums[j] 等于 nums[i]"],
      answerIndex: 0,
      explanation: "降序后缀中从右往左第一个大于 nums[i] 的就是最小值。",
    },
    {
      question: "后缀反转后是什么顺序？",
      options: ["升序", "降序", "不变"],
      answerIndex: 0,
      explanation: "反转降序得到升序，即该前缀下的最小排列。",
    },
    {
      question: "完全降序数组的下一个排列是？",
      options: ["升序排列", "原数组", "降序排列"],
      answerIndex: 0,
      explanation: "最大排列回绕到最小排列。",
    },
  ],

  relatedProblems: [
    { id: "lc0189", reason: "轮转数组同样使用反转技巧，说明反转是数组重排的常用原语。" },
    { id: "lc0075", reason: "颜色分类的三指针分区也强调指针与区间的边界，和本题的拐点扫描相通。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
