/* ==========================================================================
   lc0075.js — LeetCode Hot 100 内容模块（颜色分类）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 代码文本 ------------------------------ */

const TRACE_PY = `def sort_colors(nums):
    p0, curr, p2 = 0, 0, len(nums) - 1
    while curr <= p2:
        if nums[curr] == 0:
            nums[p0], nums[curr] = nums[curr], nums[p0]
            p0 += 1
            curr += 1
        elif nums[curr] == 2:
            nums[curr], nums[p2] = nums[p2], nums[curr]
            p2 -= 1
        else:
            curr += 1`;

const TRACE_JS = `function sortColors(nums) {
  let p0 = 0;
  let curr = 0;
  let p2 = nums.length - 1;
  while (curr <= p2) {
    if (nums[curr] === 0) {
      [nums[p0], nums[curr]] = [nums[curr], nums[p0]];
      p0 += 1;
      curr += 1;
    } else if (nums[curr] === 2) {
      [nums[curr], nums[p2]] = [nums[p2], nums[curr]];
      p2 -= 1;
    } else {
      curr += 1;
    }
  }
  return nums;
}`;

const CONTRAST_PY = `def sort_colors_count(nums):
    count = [0, 0, 0]
    for x in nums:
        count[x] += 1
    i = 0
    for value in range(3):
        for _ in range(count[value]):
            nums[i] = value
            i += 1
    return nums`;

const CONTRAST_JS = `function sortColorsCount(nums) {
  const count = [0, 0, 0];
  for (const x of nums) {
    count[x] += 1;
  }
  let i = 0;
  for (let value = 0; value < 3; value += 1) {
    for (let k = 0; k < count[value]; k += 1) {
      nums[i] = value;
      i += 1;
    }
  }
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

function parseLc0075Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入只含 0/1/2 的数组，例如 2,0,2,1,1,0。" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：教学演示最多 30 个元素。" };
    }
    const body = s.replace(/^\[/, "").replace(/\]$/, "");
    const parts = body.split(/[,，\s]+/).filter((p) => p !== "");
    if (parts.length < 1) {
      return { ok: false, error: "至少需要 1 个元素。" };
    }
    if (parts.length > 30) {
      return { ok: false, error: `收到 ${parts.length} 个元素，超过演示上限 30 个。` };
    }
    const nums = [];
    for (const p of parts) {
      if (p !== "0" && p !== "1" && p !== "2") {
        return { ok: false, error: `“${p}”无效：本题只允许 0、1、2 三种颜色。` };
      }
      nums.push(Number(p));
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 2,0,2,1,1,0 这样书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function arrayVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const p0 = Number.isInteger(o.p0) ? o.p0 : 0;
  const curr = Number.isInteger(o.curr) ? o.curr : 0;
  const p2 = Number.isInteger(o.p2) ? o.p2 : n - 1;
  const pointers = [];
  if (p0 >= 0 && p0 < n) pointers.push({ index: p0, name: "p0", color: "a" });
  if (curr >= 0 && curr < n) pointers.push({ index: curr, name: "curr", color: "b" });
  if (p2 >= 0 && p2 < n) pointers.push({ index: p2, name: "p2", color: "c" });
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({
      value,
      state: index === o.active ? "active" : index === o.swap ? "swap" : index < p0 || index > p2 ? "done" : "idle",
      label: `a[${index}]`,
    })),
    pointers,
    auxRows: [
      { title: "0 区", items: [`[0, ${p0}) 长度 ${p0}`] },
      { title: "1 区", items: [`[${p0}, ${curr}) 长度 ${Math.max(0, curr - p0)}`] },
      { title: "待查区", items: [`[${curr}, ${Math.max(curr, p2)}] 长度 ${Math.max(0, p2 - curr + 1)}`] },
      { title: "2 区", items: [`(${p2}, ${n - 1}] 长度 ${Math.max(0, n - 1 - p2)}`] },
    ],
  };
}

function partitionVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const cutLeft = Math.max(0, Math.min(n, Number.isInteger(o.cutLeft) ? o.cutLeft : 0));
  const cutRight = Math.max(cutLeft, Math.min(n, Number.isInteger(o.cutRight) ? o.cutRight : n));
  const counts = o.counts || [0, 0, 0];
  return {
    type: "partition-search",
    title: o.title || "三区间划分",
    leftSeq: nums.map((value, index) => ({
      value,
      label: `a[${index}]`,
      state: index === o.active ? "active" : index < cutLeft || index >= cutRight ? "done" : "idle",
    })),
    rightSeq: [0, 1, 2].map((v) => ({
      value: counts[v],
      label: `count[${v}]`,
      state: o.hotValue === v ? "active" : "idle",
    })),
    cutLeft,
    cutRight,
    range: { seq: "left", lo: cutLeft, hi: Math.max(cutLeft, cutRight - 1), label: o.rangeLabel || `区间 [${cutLeft}, ${cutRight})` },
    candidate: o.candidate
      ? {
          value: o.candidate.value,
          label: o.candidate.label,
          seq: "left",
          index: Math.max(0, Math.min(n - 1, o.candidate.index)),
          state: "active",
        }
      : undefined,
    pointers: [
      { name: "cutLeft", seq: "left", index: Math.max(0, Math.min(n - 1, cutLeft)), color: "a" },
      { name: "cutRight", seq: "left", index: Math.max(0, Math.min(n - 1, cutRight - 1)), color: "b" },
    ],
    formulaText: o.formulaText || "",
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let p0 = 0;
  let curr = 0;
  let p2 = n - 1;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：p0 = 0，curr = 0，p2 = ${p2}`,
    description: `数组为 [${nums.join(", ")}]，共 ${n} 个元素。p0 指向 0 区右边界，curr 指向当前检查位置，p2 指向 2 区左边界；三个指针把数组分成四段。`,
    codeLines: { py: [lineOf(PY_T, "p0, curr, p2")], js: [lineOf(JS_T, "let p0"), lineOf(JS_T, "let curr"), lineOf(JS_T, "let p2")] },
    variables: [
      { name: "p0", value: "0", changed: true },
      { name: "curr", value: "0", changed: true },
      { name: "p2", value: String(p2), changed: true },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "初始化" }),
    invariant: "不变量：[0,p0) 全是 0，[p0,curr) 全是 1，(p2,n-1] 全是 2。",
  });

  push({
    title: "四个区间各司其职",
    description: `未检查区是 [curr, p2]。每轮只看 nums[curr]：是 0 就换到左边，是 2 就换到右边，是 1 就留在中间；区间长度之和始终等于 ${n}。`,
    codeLines: { py: [lineOf(PY_T, "while curr <= p2")], js: [lineOf(JS_T, "while (curr <= p2)")] },
    variables: [
      { name: "0 区", value: "0 个", changed: false },
      { name: "1 区", value: "0 个", changed: false },
      { name: "2 区", value: "0 个", changed: false },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "区间说明" }),
  });

  let round = 0;
  while (curr <= p2) {
    round += 1;
    const v = nums[curr];
    push({
      title: `第 ${round} 轮：检查 nums[${curr}] = ${v}`,
      description: `curr = ${curr}，p2 = ${p2}；当前值是 ${v}。${v === 0 ? "它是 0，应该换到左边界 p0。" : v === 2 ? "它是 2，应该换到右边界 p2。" : "它是 1，已经在中间区，直接跳过。"}`,
      codeLines: { py: [lineOf(PY_T, "if nums[curr] == 0")], js: [lineOf(JS_T, "if (nums[curr] === 0)")] },
      variables: [
        { name: "curr", value: String(curr), changed: true },
        { name: "p2", value: String(p2), changed: false },
        { name: "nums[curr]", value: String(v), changed: true },
      ],
      visual: arrayVisual(nums, { p0, curr, p2, active: curr, phase: "检查" }),
    });

    if (v === 0) {
      const other = nums[p0];
      nums[p0] = nums[curr];
      nums[curr] = other;
      push({
        title: `交换 nums[${p0}] 与 nums[${curr}]：${other} ↔ ${v}`,
        description: `把 0 换到左边界：下标 ${p0} 原来的值 ${other} 被换到 ${curr}。交换后 p0 位置确定是 0，但 curr 位置的新值还没检查。`,
        codeLines: { py: [lineOf(PY_T, "nums[p0], nums[curr]")], js: [lineOf(JS_T, "[nums[p0], nums[curr]]")] },
        variables: [
          { name: "p0", value: String(p0), changed: false },
          { name: "curr", value: String(curr), changed: false },
          { name: "换入 curr", value: String(other), changed: true },
        ],
        visual: arrayVisual(nums, { p0, curr, p2, swap: curr, phase: "交换 0" }),
      });
      p0 += 1;
      curr += 1;
      push({
        title: `p0 与 curr 同时右移：p0 = ${p0}，curr = ${curr}`,
        description: `0 区扩大一格、1 区暂时也扩大一格；为什么 curr 可以放心前进？因为换到 curr 的 ${other} 来自 p0，而 p0 左侧只可能是 0 或 1，已经处理过。`,
        codeLines: { py: [lineOf(PY_T, "p0 += 1"), lineOf(PY_T, "curr += 1")], js: [lineOf(JS_T, "p0 += 1"), lineOf(JS_T, "curr += 1")] },
        variables: [
          { name: "p0", value: String(p0), changed: true },
          { name: "curr", value: String(curr), changed: true },
          { name: "换入值", value: String(other), changed: false },
        ],
        visual: arrayVisual(nums, { p0, curr, p2, phase: "推进" }),
      });
    } else if (v === 2) {
      const other = nums[p2];
      nums[curr] = other;
      nums[p2] = v;
      push({
        title: `交换 nums[${curr}] 与 nums[${p2}]：${v} ↔ ${other}`,
        description: `把 2 换到右边界：下标 ${p2} 原来的值 ${other} 被换到 ${curr}。注意 p2 减一后，换来的 ${other} 还没有检查过。`,
        codeLines: { py: [lineOf(PY_T, "nums[curr], nums[p2]")], js: [lineOf(JS_T, "[nums[curr], nums[p2]]")] },
        variables: [
          { name: "curr", value: String(curr), changed: false },
          { name: "p2", value: String(p2), changed: false },
          { name: "换入 curr", value: String(other), changed: true },
        ],
        visual: arrayVisual(nums, { p0, curr, p2, swap: curr, phase: "交换 2" }),
      });
      p2 -= 1;
      push({
        title: `p2 左移：p2 = ${p2}，curr 保持 ${curr}`,
        description: `2 区扩大一格，但 curr 不能前进：换来的 ${other} 是来自未检查区的未知值，必须在本轮重新检查它。这就是“交换 2 后要再看一次”的原因。`,
        codeLines: { py: [lineOf(PY_T, "p2 -= 1")], js: [lineOf(JS_T, "p2 -= 1")] },
        variables: [
          { name: "p2", value: String(p2), changed: true },
          { name: "curr", value: String(curr), changed: false },
          { name: "待复查", value: String(other), changed: true },
        ],
        visual: arrayVisual(nums, { p0, curr, p2, active: curr, phase: "复查" }),
        quizPrompt:
          round === 1
            ? {
                question: `与 p2 交换后，为什么 curr 不前进？`,
                options: ["换来的元素还没检查", "因为 p2 一定更大", "因为数组已经有序"],
                answerIndex: 0,
                explanation: "p2 处的元素来自未检查区，交换到 curr 后必须先检查它，否则可能漏掉 0 或 2。",
              }
            : undefined,
      });
    } else {
      curr += 1;
      push({
        title: `是 1：curr 右移，curr = ${curr}`,
        description: `值 1 属于中间区，不需要交换；curr 前进一格，1 区长度增加。p0 与 p2 都不动，区间划分仍然成立。`,
        codeLines: { py: [lineOf(PY_T, "curr += 1")], js: [lineOf(JS_T, "curr += 1")] },
        variables: [
          { name: "curr", value: String(curr), changed: true },
          { name: "p0", value: String(p0), changed: false },
          { name: "p2", value: String(p2), changed: false },
        ],
        visual: arrayVisual(nums, { p0, curr, p2, phase: "跳过 1" }),
      });
    }

    push({
      title: `第 ${round} 轮后：区间长度 ${p0} / ${Math.max(0, curr - p0)} / ${Math.max(0, n - 1 - p2)}`,
      description: `0 区有 ${p0} 个、1 区有 ${Math.max(0, curr - p0)} 个、2 区有 ${Math.max(0, n - 1 - p2)} 个；未检查区 [${curr}, ${p2}] 还剩 ${Math.max(0, p2 - curr + 1)} 个元素。`,
      codeLines: { py: [lineOf(PY_T, "while curr <= p2")], js: [lineOf(JS_T, "while (curr <= p2)")] },
      variables: [
        { name: "p0", value: String(p0), changed: false },
        { name: "curr", value: String(curr), changed: false },
        { name: "p2", value: String(p2), changed: false },
      ],
      visual: arrayVisual(nums, { p0, curr, p2, phase: "不变量" }),
      invariant: "每轮结束时 [0,p0) 全 0、[p0,curr) 全 1、(p2,n-1] 全 2。",
    });
  }

  push({
    title: `循环结束：curr = ${curr} > p2 = ${p2}`,
    description: `未检查区为空，说明所有元素都已归位；0 区 ${p0} 个、1 区 ${Math.max(0, curr - p0)} 个、2 区 ${Math.max(0, n - 1 - p2)} 个，合计 ${n} 个。`,
    codeLines: { py: [lineOf(PY_T, "while curr <= p2")], js: [lineOf(JS_T, "while (curr <= p2)")] },
    variables: [
      { name: "curr", value: String(curr), changed: true },
      { name: "p2", value: String(p2), changed: true },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "结束" }),
  });

  push({
    title: `最终数组：[${nums.join(", ")}]`,
    description: `原地排序完成，结果 [${nums.join(", ")}]；所有 0 在前、1 居中、2 在后，没有使用额外数组。`,
    codeLines: { py: [lineOf(PY_T, "def sort_colors")], js: [lineOf(JS_T, "function sortColors")] },
    variables: [
      { name: "结果", value: nums.join(", "), changed: true },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "完成" }),
  });

  push({
    title: `区间核对：0 区 ${p0} 个、1 区 ${Math.max(0, curr - p0)} 个、2 区 ${Math.max(0, n - 1 - p2)} 个`,
    description: `结束时 p0 = ${p0}、curr = ${curr}、p2 = ${p2}；三段数量之和为 ${p0 + Math.max(0, curr - p0) + Math.max(0, n - 1 - p2)}，再加上空待查区正好是 ${n} 个元素。`,
    codeLines: { py: [lineOf(PY_T, "p0, curr, p2")], js: [lineOf(JS_T, "let p2")] },
    variables: [
      { name: "0 区", value: String(p0), changed: true },
      { name: "1 区", value: String(Math.max(0, curr - p0)), changed: true },
      { name: "2 区", value: String(Math.max(0, n - 1 - p2)), changed: true },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "核对" }),
    invariant: "三段长度之和为 n，待查区为空。",
  });

  push({
    title: "复杂度回顾：O(n) 时间、O(1) 空间",
    description: `curr 只向右走，p2 只向左走，每个元素最多被检查两次（交换 2 后复查一次），总步数不超过 2n，时间 O(n)；只用了三个指针，额外空间 O(1)。`,
    codeLines: { py: [lineOf(PY_T, "p0, curr, p2")], js: [lineOf(JS_T, "let p0")] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: arrayVisual(nums, { p0, curr, p2, phase: "回顾" }),
  });

  return steps;
}

/* ------------------------------ 对照：计数排序 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const count = [0, 0, 0];
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：count = [0, 0, 0]，共 ${n} 个元素`,
    description: `计数排序分两遍：第一遍统计 0、1、2 各有多少个，第二遍按 count 把值写回原数组；先看计数数组全为 0。`,
    codeLines: { py: [lineOf(PY_C, "count = [0, 0, 0]")], js: [lineOf(JS_C, "const count")] },
    variables: [
      { name: "count", value: "[0, 0, 0]", changed: true },
      { name: "n", value: String(n), changed: true },
    ],
    visual: partitionVisual(nums, { cutLeft: 0, cutRight: n, counts: count, title: "计数阶段", formulaText: "count[0]=0, count[1]=0, count[2]=0" }),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    push({
      title: `计数第 ${i + 1} 个：读到 ${x}`,
      description: `nums[${i}] = ${x}，准备让 count[${x}] 加一；当前计数为 [${count.join(", ")}]。`,
      codeLines: { py: [lineOf(PY_C, "for x in nums")], js: [lineOf(JS_C, "for (const x")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "count", value: `[${count.join(", ")}]`, changed: false },
      ],
      visual: partitionVisual(nums, { cutLeft: 0, cutRight: n, counts: count, active: i, hotValue: x, title: "计数阶段", formulaText: `读到 ${x}，count[${x}] 将加一` }),
    });
    count[x] += 1;
    push({
      title: `count[${x}] 变为 ${count[x]}`,
      description: `计数数组更新为 [${count.join(", ")}]；已经处理 ${i + 1} 个元素，还剩 ${n - i - 1} 个。`,
      codeLines: { py: [lineOf(PY_C, "count[x] += 1")], js: [lineOf(JS_C, "count[x] += 1")] },
      variables: [
        { name: "x", value: String(x), changed: false },
        { name: "count", value: `[${count.join(", ")}]`, changed: true },
      ],
      visual: partitionVisual(nums, { cutLeft: 0, cutRight: n, counts: count, active: i, hotValue: x, title: "计数阶段", formulaText: `count = [${count.join(", ")}]` }),
    });
  }

  push({
    title: `计数完成：0 有 ${count[0]} 个、1 有 ${count[1]} 个、2 有 ${count[2]} 个`,
    description: `三条分界线确定：0 区占 [0, ${count[0]})，1 区占 [${count[0]}, ${count[0] + count[1]})，2 区占 [${count[0] + count[1]}, ${n})；接下来按这些位置写回。`,
    codeLines: { py: [lineOf(PY_C, "for value in range(3)")], js: [lineOf(JS_C, "for (let value")] },
    variables: [
      { name: "count", value: `[${count.join(", ")}]`, changed: true },
      { name: "0 区终点", value: String(count[0]), changed: true },
      { name: "1 区终点", value: String(count[0] + count[1]), changed: true },
    ],
    visual: partitionVisual(nums, {
      cutLeft: count[0],
      cutRight: count[0] + count[1],
      counts: count,
      title: "分界阶段",
      rangeLabel: `1 区 [${count[0]}, ${count[0] + count[1]})`,
      formulaText: `0 区 ${count[0]} 个，1 区 ${count[1]} 个，2 区 ${count[2]} 个`,
    }),
    quizPrompt: {
      question: `count = [${count.join(", ")}] 时，第一个 1 应该写在下标几？`,
      options: [String(count[0]), String(count[0] + count[1]), "0"],
      answerIndex: 0,
      explanation: `0 区占据 [0, ${count[0]})，所以 1 从下标 ${count[0]} 开始写。`,
    },
  });

  let i = 0;
  for (let value = 0; value < 3; value += 1) {
    for (let k = 0; k < count[value]; k += 1) {
      nums[i] = value;
      push({
        title: `写回 nums[${i}] = ${value}`,
        description: `第 ${i + 1} 个写回位置放 ${value}，这是 ${value} 的第 ${k + 1} 个副本；写指针 i 从 ${i} 变成 ${i + 1}。`,
        codeLines: { py: [lineOf(PY_C, "nums[i] = value"), lineOf(PY_C, "i += 1")], js: [lineOf(JS_C, "nums[i] = value"), lineOf(JS_C, "i += 1")] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "value", value: String(value), changed: true },
          { name: "第几个", value: String(k + 1), changed: true },
        ],
        visual: partitionVisual(nums, { cutLeft: i, cutRight: n, counts: count, active: i, hotValue: value, title: "写回阶段", formulaText: `写回 ${value} 到下标 ${i}` }),
      });
      i += 1;
    }
  }

  push({
    title: `写回完成：[${nums.join(", ")}]`,
    description: `所有元素按 0、1、2 的顺序写回，结果为 [${nums.join(", ")}]；与荷兰国旗法结果相同，但这里用了额外的计数数组。`,
    codeLines: { py: [lineOf(PY_C, "return nums")], js: [lineOf(JS_C, "return nums")] },
    variables: [
      { name: "结果", value: nums.join(", "), changed: true },
    ],
    visual: partitionVisual(nums, { cutLeft: n, cutRight: n, counts: count, title: "完成", formulaText: "全部写回完成" }),
  });

  push({
    title: "空间对比：计数数组 O(k) vs 三指针 O(1)",
    description: `颜色只有 3 种时计数数组只占 3 个格子，但推广到 k 种颜色就是 O(k) 空间；荷兰国旗法用三个指针原地完成，额外空间 O(1)，代价是交换次数更多。`,
    codeLines: { py: [lineOf(PY_C, "count = [0, 0, 0]")], js: [lineOf(JS_C, "const count")] },
    variables: [
      { name: "计数空间", value: "O(k)", changed: true },
      { name: "三指针空间", value: "O(1)", changed: false },
    ],
    visual: partitionVisual(nums, { cutLeft: n, cutRight: n, counts: count, title: "空间对比", formulaText: "k 种颜色时计数数组需要 k 个格子" }),
  });

  push({
    title: "边界提醒：全 0 与单元素",
    description: `全 0 时 count[0] = ${n}，写回阶段每个位置都写 0；单元素时 count 只有一格非零。两种边界都不需要特判，计数前缀自然处理。`,
    codeLines: { py: [lineOf(PY_C, "for _ in range(count[value])")], js: [lineOf(JS_C, "for (let k = 0")] },
    variables: [
      { name: "count[0]", value: String(count[0]), changed: false },
      { name: "count[1]", value: String(count[1]), changed: false },
      { name: "count[2]", value: String(count[2]), changed: false },
    ],
    visual: partitionVisual(nums, { cutLeft: n, cutRight: n, counts: count, title: "边界提醒", formulaText: "无需特判空区间" }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0075",
  number: 75,
  order: 98,
  title: "颜色分类",
  difficulty: "中等",
  categoryId: "tricks",
  estimatedTime: "30~50 分钟",
  signals: ["荷兰国旗", "三指针分区", "p0/p2/curr", "交换再来"],
  tags: ["数组", "双指针", "排序"],
  relatedTopicIds: ["02-array-two-pointers"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0075",
  hrefHot: "problem.html?id=lc0075",
  dataFile: "hot100/data/lc0075.js",
  oneLiner: "三个指针把数组分成 0、1、2 三区，交换 2 后必须复查，交换 0 后可放心前进。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：数组里只有 0、1、2 三种值，分别代表红、白、蓝。要求原地排序，让所有 0 在前、1 居中、2 在后，且不能使用库的排序函数。</p><p>这正是“荷兰国旗问题”：用 p0、curr、p2 三个指针把数组分成四段，一遍扫描完成分区。也可以数完三种颜色的数量再写回，但需要额外的计数数组。</p>",
    examples: [
      {
        input: "2,0,2,1,1,0",
        output: "0,0,1,1,2,2",
        explanation: "两个 0 移到最前、两个 2 移到最后，两个 1 自然留在中间；整个过程只交换，没有新建数组。",
      },
      {
        input: "2,0,1",
        output: "0,1,2",
        explanation: "2 与末尾交换后 p2 左移，0 与左边界交换后 curr 前进，最后 1 留在中间。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：元素越多，交换与复查次数越多，但总量仍是线性。",
      "元素只能是 0、1、2：三区间划分才有意义；非法值会让指针区间失去定义。",
      "必须原地修改：返回值不是新数组，而是把输入数组排好序。",
      "不能使用库排序：排序 O(n log n) 可行但不是本题考点，要求一遍线性分区。",
    ],
    terms: [
      "荷兰国旗：由三色旗想到的三区间划分问题。",
      "p0：0 区的右边界，[0,p0) 全是 0。",
      "curr：当前检查位置，[p0,curr) 全是 1。",
      "p2：2 区的左边界，(p2,n-1] 全是 2，未检查区是 [curr,p2]。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>只有三种取值、要求原地分类，先想“分区”而不是“排序”：把数组切成 0 区、1 区、待查区、2 区四段。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护 [0,p0) 全 0、[p0,curr) 全 1、(p2,n-1] 全 2；未检查区是 [curr,p2]，循环条件自然是 curr ≤ p2。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>三个下标指针即可。遇到 0 与 p0 交换后双指针前进；遇到 2 与 p2 交换后只左移 p2，curr 必须复查换来的元素。</p>",
  ],

  analogyHtml:
    "<p>生活类比：把一堆红、白、蓝三种颜色的球分到三个筐里。左手边是红筐、右手边是蓝筐、中间是白筐；每次从待分区拿一个球看颜色，红的放左边、蓝的放右边、白的留在中间。</p><p>关键细节：把蓝球扔到右边时，从蓝筐换回来的球还没看过，必须再看一眼；而红球换回来的球一定已经分好类。配合第 1 张交互图的三区间视角观察四个区间如何伸缩。</p>",

  bruteVsOptimalHtml:
    '<div class="compare-grid"><div class="compare-card is-bad"><div class="compare-title">✗ 计数排序：两遍扫描</div><div class="compare-body"><ul><li>先统计 0、1、2 各多少个。</li><li>再按数量写回原数组。</li><li>时间 O(n)，额外空间 O(k)。</li></ul><div class="compare-highlight">冗余来源：写回时要逐格覆盖，且需要额外计数数组。</div></div><div class="compare-card is-good"><div class="compare-title">✓ 三指针分区：一遍原地</div><div class="compare-body"><ul><li>p0、curr、p2 维护四个区间。</li><li>按当前值交换并移动对应指针。</li><li>时间 O(n)，额外空间 O(1)。</li></ul><div class="compare-highlight">优化依据：只有三种值，交换就能把元素直接送到正确区间。</div></div></div>',

  insightHtml:
    "<p>核心思想：把“排序”降级为“分区”。因为只有三种取值，我们不需要比较大小，只需要把每个元素送到它该去的区间。</p><p>状态定义：p0 是 0 区右边界，curr 是待检查位置，p2 是 2 区左边界。转移分三种：值为 0 时与 p0 交换并同时右移 p0、curr；值为 2 时与 p2 交换并只左移 p2；值为 1 时只右移 curr。</p><p>边界：curr > p2 时未检查区为空，循环结束；单元素数组也能正确处理。</p>",

  proofHtml:
    "<p>初始化：p0 = curr = 0、p2 = n-1，0 区、1 区、2 区都为空，不变量成立。</p><p>保持：若 nums[curr] = 0，与 p0 交换后 p0 位置是 0，p0 右移、curr 右移，换到 curr 的元素来自已处理的 1 区边界，必定是 1，可以放心跳过；若为 2，与 p2 交换后 p2 位置是 2，p2 左移，但换来的元素未检查，curr 不动；若为 1，直接右移 curr。三种情况都保持四个区间的定义。</p><p>终止：curr > p2 时未检查区为空，四个区间覆盖整个数组，0、1、2 依次排列，排序完成。</p>",

  walkthroughHtml:
    "<ol><li>nums=[2,0,2,1,1,0]，p0=0，curr=0，p2=5。</li><li>curr=0 是 2：与 p2=5 交换 → [0,0,2,1,1,2]，p2=4，curr 仍为 0。</li><li>curr=0 是 0：与 p0=0 自交换，p0=1，curr=1。</li><li>curr=1 是 0：与 p0=1 自交换，p0=2，curr=2。</li><li>curr=2 是 2：与 p2=4 交换 → [0,0,1,1,2,2]，p2=3，curr 仍为 2。</li><li>curr=2 是 1：curr=3；curr=3 是 1：curr=4。</li><li>curr=4 &gt; p2=3，循环结束，结果 [0,0,1,1,2,2]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "每个元素 O(1)",
    reason: "curr 只增、p2 只减，每个元素最多被检查两次（与 p2 交换后复查），总操作数不超过 2n；只用三个指针。",
    prerequisites: ["双指针", "区间不变量"],
    signals: ["三种取值", "原地分区", "三指针"],
  },

  figures: [
    {
      id: "fig-075-regions",
      title: "荷兰国旗的三区间",
      instruction: "切换视角并点击热点：查看四个区间的边界如何伸缩，以及三种取值的交换规则。",
      caption: "以 [2,0,2,1,1,0] 为例：四个区间最终收缩为 [0,0] [1,1] [2,2]。",
      svgModes: [
        {
          id: "regions",
          label: "区间视角：四段如何伸缩",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三区间划分">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="zero-zone" tabindex="0" role="button">
<rect x="36" y="36" width="220" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="146" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">0 区 [0, p0)</text>
<text x="146" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">全部是 0，已确定</text>
</g>
<g class="diagram-hotspot" data-hotspot="one-zone" tabindex="0" role="button">
<rect x="266" y="36" width="220" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="376" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">1 区 [p0, curr)</text>
<text x="376" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">全部是 1，已确定</text>
</g>
<g class="diagram-hotspot" data-hotspot="unknown-zone" tabindex="0" role="button">
<rect x="496" y="36" width="228" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="610" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">待查区 [curr, p2]</text>
<text x="610" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">唯一还没看过的部分</text>
</g>
<g class="diagram-hotspot" data-hotspot="two-zone" tabindex="0" role="button">
<rect x="36" y="122" width="688" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="148" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 区 (p2, n-1]，全部是 2</text>
<text x="380" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">从右往左扩张，p2 左移时不需要复查 2 区本身</text>
</g>
<g class="diagram-hotspot" data-hotspot="stop-rule" tabindex="0" role="button">
<rect x="36" y="208" width="688" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="234" text-anchor="middle" font-size="13" fill="var(--text-primary)">循环条件：curr ≤ p2</text>
<text x="380" y="256" text-anchor="middle" font-size="11" fill="var(--text-secondary)">curr 越过 p2 时待查区为空，四段覆盖整个数组</text>
</g>
<g class="diagram-hotspot" data-hotspot="sum" tabindex="0" role="button">
<rect x="36" y="294" width="688" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="316" text-anchor="middle" font-size="12" fill="var(--text-primary)">四段长度之和恒等于 n：任何时刻都不重不漏</text>
</g>
</svg>`,
          hotspots: [
            { id: "zero-zone", title: "0 区", detail: "下标 [0, p0) 全部是 0，是已经确定的最左段；每次把 0 换到 p0 后，p0 右移一格，这一区就扩大一格，永远不会再被改动。", relatedFrame: "trace" },
            { id: "one-zone", title: "1 区", detail: "下标 [p0, curr) 全部是 1；遇到 1 时只把 curr 右移，这一区就自然扩张，不需要任何交换，p0 与 p2 也保持不动。因为 1 本来就应该待在中间，交换反而会打乱已经归位的元素。", relatedFrame: "trace" },
            { id: "unknown-zone", title: "待查区", detail: "下标 [curr, p2] 是唯一还没检查的部分；curr 从左边推进、p2 从右边收缩，两者相遇时循环结束，所有元素都已归位。它的长度等于 p2 - curr + 1，正好是还需要检查的元素个数。", relatedFrame: "trace" },
            { id: "two-zone", title: "2 区", detail: "下标 (p2, n-1] 全部是 2；把 2 换到 p2 后 p2 左移一格，但换到 curr 的元素来自待查区，必须重新检查，这是本题最容易漏的细节。", relatedFrame: "trace" },
            { id: "stop-rule", title: "停止条件", detail: "当 curr 超过 p2 时，待查区长度为 0，四段正好覆盖整个数组；如果写成 curr < p2 就会漏掉最后一个元素，[2,0,1] 这类输入会出错。", relatedFrame: "trace" },
            { id: "sum", title: "长度守恒", detail: "0 区加 1 区加待查区加 2 区始终等于 n；每个元素恰好属于一个区间，所以交换不会丢元素，也不会重复处理。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
        {
          id: "cases",
          label: "分支视角：三种取值",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三种取值分支">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="case-0" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">值为 0：swap(nums[p0], nums[curr])</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">交换后 p0 += 1 且 curr += 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="case-1" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="138" text-anchor="middle" font-size="13" fill="var(--text-primary)">值为 1：curr += 1</text>
<text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">1 已经在中间区，不需要交换</text>
</g>
<g class="diagram-hotspot" data-hotspot="case-2" tabindex="0" role="button">
<rect x="36" y="188" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">值为 2：swap(nums[curr], nums[p2])</text>
<text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">交换后只做 p2 -= 1，curr 不动</text>
</g>
<g class="diagram-hotspot" data-hotspot="recheck" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么 2 要复查而 0 不用</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">p2 一侧是未知值；p0 一侧只可能是 0 或 1</text>
</g>
</svg>`,
          hotspots: [
            { id: "case-0", title: "遇到 0", detail: "把 0 与 p0 位置交换，p0 位置从此确定为 0；同时 curr 右移，因为换来的元素来自 1 区边界，只能是 0 或 1，已经处理过。这也是为什么 0 分支要同时移动两个指针。", relatedFrame: "trace" },
            { id: "case-1", title: "遇到 1", detail: "1 属于中间区，curr 左边全是 0 和 1，它留在原位即可；只把 curr 右移一格，1 区长度加一，p0 与 p2 都不需要移动。这是三种分支中唯一不交换的情况，循环只会推进 curr。", relatedFrame: "trace" },
            { id: "case-2", title: "遇到 2", detail: "把 2 与 p2 位置交换，p2 位置确定为 2 并左移一格；此时 curr 位置换来了一个未知元素，必须下一轮重新检查它。若忘记复查，被换来的 0 可能永远留在后面。", relatedFrame: "trace" },
            { id: "recheck", title: "复查规则", detail: "p2 一侧是尚未检查的区间，换来的值可能是 0、1 或 2；而 p0 一侧只包含已经归位的 0 和 1，所以 0 的交换可以放心前进，2 的交换必须复查。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "分区前",
        afterLabel: "分区后",
        sliderLabel: "对比滑杆：拖动查看三色数组的排序结果",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分区前"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[2, 0, 2, 1, 1, 0]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">三种颜色混在一起</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分区后"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[0, 0, 1, 1, 2, 2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">0 在前、1 居中、2 在后</text></svg>`,
      },
    },
    {
      id: "fig-075-one-vs-count",
      title: "一遍分区 vs 两遍计数",
      instruction: "切换视角并点击热点：比较三指针原地分区与计数排序的时间、空间与稳定性。",
      caption: "两种方法都是 O(n) 时间；三指针只用 O(1) 空间，计数排序需要 O(k) 计数数组。",
      svgModes: [
        {
          id: "one-pass",
          label: "三指针：一遍原地",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三指针">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="o1-space" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(1)：只有 p0、curr、p2</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不新建数组，也不需要计数表</text>
</g>
<g class="diagram-hotspot" data-hotspot="single-scan" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="138" text-anchor="middle" font-size="13" fill="var(--text-primary)">一遍扫描：curr 最多走到 n</text>
<text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个元素最多被检查两次</text>
</g>
<g class="diagram-hotspot" data-hotspot="unstable" tabindex="0" role="button">
<rect x="36" y="188" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">不稳定：相等元素的相对顺序可能改变</text>
<text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">交换会把远处的元素直接搬过来</text>
</g>
<g class="diagram-hotspot" data-hotspot="swap-cost" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换次数不超过 n，写操作比计数排序多</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">但省掉了计数数组与第二遍写回</text>
</g>
</svg>`,
          hotspots: [
            { id: "o1-space", title: "O(1) 空间", detail: "三个指针都是下标变量，无论数组多长都只占常数空间；这是它相对计数排序最大的优势，也是面试官常追问的点。", relatedFrame: "trace" },
            { id: "single-scan", title: "一遍扫描", detail: "curr 从左到右、p2 从右到左，两者相遇即结束；虽然有复查，但每个元素被检查的次数不超过两次，总时间仍是 O(n)。", relatedFrame: "trace" },
            { id: "unstable", title: "不稳定性", detail: "交换可能把后面的同值元素搬到前面，相等元素的原始相对顺序无法保证；如果需要稳定，应使用计数排序或带索引的排序。", relatedFrame: "contrast" },
            { id: "swap-cost", title: "写操作", detail: "每个 0 和 2 至少一次交换，最坏约 n 次交换；计数排序只需 n 次写回，但多一个计数数组，二者是空间与写次数的取舍。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "count",
          label: "计数排序：两遍扫描",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="计数排序">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="count-array" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">计数数组：count[0..2]</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">示例结果为 [2, 2, 2]，额外 O(k) 空间</text>
</g>
<g class="diagram-hotspot" data-hotspot="two-pass" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="138" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一遍计数，第二遍写回</text>
<text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两遍都是 O(n)，总时间仍是 O(n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="stable" tabindex="0" role="button">
<rect x="36" y="188" width="688" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">可以做到稳定</text>
<text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">按原顺序写回同值元素即可保持相对次序</text>
</g>
<g class="diagram-hotspot" data-hotspot="k-colors" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">k 种颜色时依然适用</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">计数数组大小 k，时间 O(n + k)</text>
</g>
</svg>`,
          hotspots: [
            { id: "count-array", title: "计数数组", detail: "count[v] 记录值 v 出现的次数；本题只有三种颜色，所以数组长度是 3，额外空间 O(k)，k 为取值种类数，k 越大这个方法的劣势越明显。", relatedFrame: "contrast" },
            { id: "two-pass", title: "两遍扫描", detail: "第一遍统计次数，第二遍按次数把 0、1、2 依次写回；两遍都是线性，总时间 O(n + k)，写回位置由计数前缀和确定，不需要比较大小。", relatedFrame: "contrast" },
            { id: "stable", title: "稳定性", detail: "只要写回时同值元素按原顺序放置，计数排序就是稳定的；荷兰国旗法的交换会打乱相等元素的相对次序。", relatedFrame: "contrast" },
            { id: "k-colors", title: "可扩展性", detail: "颜色种类增加到 k 时，计数排序只需把数组长度改为 k，时间 O(n + k)；三指针法要改成分区递归或多次划分，扩展更麻烦。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "计数排序 O(k) 空间",
        afterLabel: "三指针分区 O(1) 空间",
        sliderLabel: "对比滑杆：拖动查看两种方法的空间差异",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="计数排序"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">count = [2, 2, 2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">两遍扫描，额外 O(k) 空间</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三指针"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">p0 / curr / p2</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">一遍扫描，额外 O(1) 空间</text></svg>`,
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-dutch",
      title: "主解法 trace：荷兰国旗三指针",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示三指针分区：检查 curr、按 0/1/2 交换、推进或复查，并实时显示四个区间的长度。与 contrast 的计数排序相比，它原地完成、空间 O(1)，并在第一次与 p2 交换后提出“为什么 curr 不前进”的预测问题。",
      presets: [
        { label: "常规：三色混合", value: "2,0,2,1,1,0", explanation: "常规用例，最终结果是 [0,0,1,1,2,2]。" },
        { label: "边界：全部相同", value: "1,1,1", explanation: "边界用例，全部是 1，curr 一路右移，不出现交换。" },
        { label: "反直觉：交换后要复查", value: "1,2,0", explanation: "反直觉用例，2 换到 curr 后需要重新检查换来的 0。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的 0/1/2",
        placeholder: "例如: 2,0,2,1,1,0",
        example: "2,0,2,1,1,0",
        limits: "1~30 个元素，只允许 0、1、2；空串、其他数字与超长输入返回 ok:false。",
      },
      parseInput: parseLc0075Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "三个指针初始化。",
          "3": "待查区非空时继续。",
          "4": "分支一：值为 0。",
          "6": "0 区右边界右移。",
          "7": "curr 也可以前进。",
          "8": "分支二：值为 2。",
          "11": "只左移 p2，curr 复查。",
          "13": "值为 1，直接跳过。",
        },
        js: {
          "2": "p0 指向 0 区右边界。",
          "3": "curr 是当前检查位置。",
          "4": "p2 指向 2 区左边界。",
          "7": "解构赋值交换。",
          "9": "交换 0 后双指针前进。",
          "12": "交换 2 后 p2 左移。",
          "16": "1 不需要交换。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：[0,p0) 全 0、[p0,curr) 全 1、(p2,n-1] 全 2。",
      quizPromptCount: 1,
      ariaLabel: "颜色分类动画舞台：数组格子、p0/curr/p2 指针与四区间辅助行同步。",
    },
    {
      id: "scene-contrast-count",
      title: "对照：计数排序两遍扫描",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "该场景用分区视图演示计数排序：第一遍统计 0/1/2 的数量，第二遍按前缀数量写回。它与 trace 的三指针法结果相同，但需要 O(k) 计数数组，适合对比“原地省空间”与“稳定、易扩展”的取舍。",
      presets: [
        { label: "常规：三色混合", value: "2,0,2,1,1,0", explanation: "常规用例，count=[2,2,2]，写回 [0,0,1,1,2,2]。" },
        { label: "边界：只有一个元素", value: "2", explanation: "边界用例，count=[0,0,1]，写回 [2]。" },
        { label: "反直觉：全 0", value: "0,0,0,0", explanation: "反直觉用例，count=[4,0,0]，写回全是 0。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的 0/1/2",
        placeholder: "例如: 2,0,2,1,1,0",
        example: "0,0,0,0",
        limits: "1~30 个元素，只允许 0、1、2；非法输入返回 ok:false。",
      },
      parseInput: parseLc0075Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "计数数组只有 3 格。",
          "4": "第一遍统计。",
          "6": "写指针从 0 开始。",
          "8": "按颜色顺序写回。",
          "9": "每个副本写一次。",
        },
        js: {
          "2": "const 计数数组。",
          "4": "第一遍统计。",
          "6": "写指针。",
          "10": "外层遍历颜色。",
          "11": "内层遍历副本。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：写回指针 i 之前的位置都已经按 0、1、2 排好。",
      quizPromptCount: 1,
      ariaLabel: "计数排序动画舞台：数组分区、计数面板与写回指针同步。",
    },
  ],

  pitfalls: [
    {
      title: "与 p2 交换后 curr 又前进",
      badHtml: "<p>错误做法：交换 2 之后同时执行 <code>p2 -= 1</code> 与 <code>curr += 1</code>。</p>",
      goodHtml: "<p>正确做法：只左移 p2，curr 留在原地复查。</p>",
      badCode: "if (nums[curr] === 2) {\n  [nums[curr], nums[p2]] = [nums[p2], nums[curr]];\n  p2 -= 1;\n  curr += 1; // 错误：跳过了换来的元素\n}",
      goodCode: "if (nums[curr] === 2) {\n  [nums[curr], nums[p2]] = [nums[p2], nums[curr]];\n  p2 -= 1;\n}",
      why: "p2 一侧是未检查区，换到 curr 的值可能是 0 或 1；curr 前进就会漏掉它，最终数组可能没有排好序。",
    },
    {
      title: "与 p0 交换后忘记 curr 前进",
      badHtml: "<p>错误做法：交换 0 后只移动 p0，curr 不动，导致同一个 0 被反复处理。</p>",
      goodHtml: "<p>正确做法：p0 与 curr 同时右移。</p>",
      badCode: "if (nums[curr] === 0) {\n  [nums[p0], nums[curr]] = [nums[curr], nums[p0]];\n  p0 += 1; // 少了 curr += 1\n}",
      goodCode: "if (nums[curr] === 0) {\n  [nums[p0], nums[curr]] = [nums[curr], nums[p0]];\n  p0 += 1;\n  curr += 1;\n}",
      why: "p0 一侧只包含已处理的 0 和 1，换到 curr 的值一定已经归位；不前进会让循环卡在同一个位置。",
    },
    {
      title: "循环条件写成 curr < p2",
      badHtml: "<p>错误做法：<code>while (curr &lt; p2)</code>，当 curr 与 p2 重合时提前停止。</p>",
      goodHtml: "<p>正确做法：<code>while (curr &lt;= p2)</code>，重合的那个元素也要检查。</p>",
      badCode: "while (curr < p2) {\n  // ...\n}",
      goodCode: "while (curr <= p2) {\n  // ...\n}",
      why: "curr == p2 时待查区还有一个元素；提前结束会把它留在错误的位置，例如 [2,0,1] 会得到错误结果。",
    },
  ],

  interview: [
    {
      question: "为什么与 p2 交换后不能前进，而与 p0 交换后可以？",
      answer:
        "p2 一侧是尚未检查的元素，换到 curr 的值未知，必须复查；p0 一侧只包含已归位的 0 与 1，换到 curr 的值一定已处理过，所以可以放心前进。",
      followUp: "如果改成与 p0 交换后不前进，会发生什么？",
    },
    {
      question: "如果颜色有 k 种而不是 3 种，你会怎么做？",
      answer:
        "计数排序最直接：统计每种颜色数量，再按顺序写回，时间 O(n+k)、空间 O(k)；若要求原地，可以递归地对区间做多次划分（快速排序的三路划分思想），但实现与常数都更复杂。",
      followUp: "k 很大但 n 很小时哪种方法更合适？",
    },
    {
      question: "荷兰国旗法稳定吗？",
      answer:
        "不稳定。交换会把远处的同值元素直接搬过来，相等元素的相对顺序可能被打乱；若需要稳定性，应使用计数排序或额外数组按原顺序收集。",
      followUp: "稳定在这个题目里真的重要吗？",
    },
  ],

  quiz: [
    {
      question: "遇到值为 2 时，交换后应该？",
      options: ["p2 左移，curr 不动", "curr 右移", "p0 右移"],
      answerIndex: 0,
      explanation: "换来的元素未检查，必须留在 curr 复查。",
    },
    {
      question: "遇到值为 1 时？",
      options: ["curr 右移", "与 p0 交换", "与 p2 交换"],
      answerIndex: 0,
      explanation: "1 已在中间区，不需要交换。",
    },
    {
      question: "三指针法的额外空间复杂度是？",
      options: ["O(1)", "O(n)", "O(k)"],
      answerIndex: 0,
      explanation: "只用三个下标指针。",
    },
    {
      question: "计数排序法的额外空间复杂度是？",
      options: ["O(k)", "O(1)", "O(n log n)"],
      answerIndex: 0,
      explanation: "需要长度为 k 的计数数组。",
    },
  ],

  relatedProblems: [
    { id: "lc0283", reason: "移动零同样用双指针维护已处理区间，是更简单的两区间分区。" },
    { id: "lc0031", reason: "下一个排列也围绕下标与后缀操作，和本题一样强调指针移动的边界。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
