/* ==========================================================================
   lc0287.js — LeetCode Hot 100 内容模块（寻找重复数）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 代码文本 ------------------------------ */

const TRACE_PY = `def find_duplicate(nums):
    slow = 0
    fast = 0
    while True:
        slow = nums[slow]
        fast = nums[nums[fast]]
        if slow == fast:
            break
    slow = 0  # 第二阶段：一个指针回到起点
    while slow != fast:
        slow = nums[slow]
        fast = nums[fast]
    return slow`;

const TRACE_JS = `function findDuplicate(nums) {
  let slow = 0;
  let fast = 0;
  while (true) {
    slow = nums[slow];
    fast = nums[nums[fast]];
    if (slow === fast) {
      break;
    }
  }
  slow = 0; // 第二阶段：一个指针回到起点
  while (slow !== fast) {
    slow = nums[slow];
    fast = nums[fast];
  }
  return slow;
}`;

const CONTRAST_PY = `def find_duplicate_binary(nums):
    lo, hi = 1, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        count = 0
        for x in nums:
            if x <= mid:
                count += 1
        if count > mid:
            hi = mid
        else:
            lo = mid + 1
    return lo`;

const CONTRAST_JS = `function findDuplicateBinary(nums) {
  let lo = 1;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of nums) {
      if (x <= mid) {
        count += 1;
      }
    }
    if (count > mid) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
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

function parseLc0287Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数，例如 1,3,4,2,2。" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：教学演示最多 31 个整数。" };
    }
    const body = s.replace(/^\[/, "").replace(/\]$/, "");
    const parts = body.split(/[,，\s]+/).filter((p) => p !== "");
    if (parts.length < 2) {
      return { ok: false, error: "至少需要 2 个整数（n+1 个元素，n ≥ 1）。" };
    }
    if (parts.length > 31) {
      return { ok: false, error: `收到 ${parts.length} 个整数，超过演示上限 31 个。` };
    }
    const maxValue = parts.length - 1;
    const nums = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) {
        return { ok: false, error: `“${p}”不是非负整数，请只输入整数。` };
      }
      const v = Number(p);
      if (v < 1 || v > maxValue) {
        return { ok: false, error: `数值 ${v} 越界：长度为 ${parts.length} 时，每个数必须在 1~${maxValue}。` };
      }
      nums.push(v);
    }
    const seen = new Set();
    let hasDuplicate = false;
    for (const v of nums) {
      if (seen.has(v)) hasDuplicate = true;
      seen.add(v);
    }
    if (!hasDuplicate) {
      return { ok: false, error: "没有重复数：本题要求至少有一个数重复出现。" };
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 1,3,4,2,2 这样书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function listVisual(nums, opts) {
  const o = opts || {};
  return {
    type: "linked-list",
    nodes: nums.map((value, index) => {
      let state = "idle";
      if (index === o.slow && index === o.fast) state = "swap";
      else if (index === o.slow) state = "active";
      else if (index === o.fast) state = "swap";
      else if (o.meet === index) state = "done";
      return {
        id: `n${index}`,
        value: `${index}→${value}`,
        nextId: `n${value}`,
        state,
        row: 0,
      };
    }),
    pointers: [
      ...(o.slow !== undefined ? [{ name: "slow", nodeId: `n${o.slow}`, color: "a" }] : []),
      ...(o.fast !== undefined ? [{ name: "fast", nodeId: `n${o.fast}`, color: "b" }] : []),
      ...(o.meet !== undefined && o.meet !== null ? [{ name: "meet", nodeId: `n${o.meet}`, color: "c" }] : []),
    ],
    highlightEdge: o.edge || "",
  };
}

function partitionVisual(nums, opts) {
  const o = opts || {};
  const maxValue = nums.length - 1;
  const lo = Number.isInteger(o.lo) ? o.lo : 1;
  const hi = Number.isInteger(o.hi) ? o.hi : maxValue;
  const mid = Number.isInteger(o.mid) ? o.mid : null;
  const leftSeq = [];
  for (let v = 1; v <= maxValue; v += 1) {
    leftSeq.push({
      value: v,
      label: `值 ${v}`,
      state: v === mid ? "active" : v < lo || v > hi ? "done" : "idle",
    });
  }
  const rightSeq = [];
  for (let v = 1; v <= maxValue; v += 1) {
    rightSeq.push({
      value: nums.filter((x) => x === v).length,
      label: `${v} 出现次数`,
      state: v === mid ? "active" : "idle",
    });
  }
  return {
    type: "partition-search",
    title: o.title || `答案值域 [${lo}, ${hi}]`,
    leftSeq,
    rightSeq,
    cutLeft: Math.max(0, lo - 1),
    cutRight: Math.max(0, hi),
    range: { seq: "left", lo: Math.max(0, lo - 1), hi: Math.max(0, hi - 1), label: `候选值 [${lo}, ${hi}]` },
    candidate:
      mid === null
        ? undefined
        : {
            value: mid,
            label: `mid=${mid}`,
            seq: "left",
            index: Math.max(0, Math.min(maxValue - 1, mid - 1)),
            state: "active",
          },
    pointers: [
      { name: "lo", seq: "left", index: Math.max(0, lo - 1), color: "a" },
      { name: "hi", seq: "left", index: Math.max(0, hi - 1), color: "b" },
    ],
    formulaText: o.formulaText || "",
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length - 1;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：slow = 0，fast = 0，值域 1~${n}`,
    description: `数组为 [${nums.join(", ")}]，长度 ${n + 1}，每个值都在 1~${n}。把下标 i 看作节点、nums[i] 看作 next 指针，数组就变成一条带环的链表。`,
    codeLines: { py: [lineOf(PY_T, "slow = 0"), lineOf(PY_T, "fast = 0")], js: [lineOf(JS_T, "let slow"), lineOf(JS_T, "let fast")] },
    variables: [
      { name: "slow", value: "0", changed: true },
      { name: "fast", value: "0", changed: true },
      { name: "n", value: String(n), changed: true },
    ],
    visual: listVisual(nums, { slow: 0, fast: 0 }),
    invariant: "不变量：next(i) = nums[i] 始终是合法下标，因为 nums[i] ∈ [1, n]。",
  });

  push({
    title: "为什么数组会变成环",
    description: `从下标 0 出发，next(0) = nums[0]，一路跳下去必然进入环：总共只有 ${n + 1} 个下标，重复数 v 让两个不同下标都指向 v，于是 v 成为环的入口，也就是答案。`,
    codeLines: { py: [lineOf(PY_T, "slow = nums[slow]")], js: [lineOf(JS_T, "slow = nums[slow]")] },
    variables: [
      { name: "节点数", value: String(n + 1), changed: true },
      { name: "答案含义", value: "环入口", changed: true },
    ],
    visual: listVisual(nums, { slow: 0, fast: 0 }),
  });

  let slow = 0;
  let fast = 0;
  let round = 0;
  while (true) {
    round += 1;
    slow = nums[slow];
    push({
      title: `第 ${round} 轮：slow 走 1 步到 ${slow}`,
      description: `slow 从上一位置出发，执行 slow = nums[slow]，到达下标 ${slow}；它对应链表中的下一个节点。`,
      codeLines: { py: [lineOf(PY_T, "slow = nums[slow]")], js: [lineOf(JS_T, "slow = nums[slow]")] },
      variables: [
        { name: "round", value: String(round), changed: true },
        { name: "slow", value: String(slow), changed: true },
      ],
      visual: listVisual(nums, { slow, fast, edge: `n${nums[slow]}->n${nums[nums[slow]]}` }),
    });
    fast = nums[nums[fast]];
    push({
      title: `第 ${round} 轮：fast 走 2 步到 ${fast}`,
      description: `fast 连续跳两次：先到 nums 中的中间节点，再到下标 ${fast}；速度是 slow 的两倍，所以有环时一定追得上。`,
      codeLines: { py: [lineOf(PY_T, "fast = nums[nums[fast]]")], js: [lineOf(JS_T, "fast = nums[nums[fast]]")] },
      variables: [
        { name: "round", value: String(round), changed: false },
        { name: "fast", value: String(fast), changed: true },
      ],
      visual: listVisual(nums, { slow, fast }),
    });
    if (slow === fast) {
      push({
        title: `相遇：slow = fast = ${slow}`,
        description: `快慢指针在环内下标 ${slow} 相遇；设入口距离为 h、环长为 c，相遇点距入口为 m，则 h = c - m，这为第二阶段回到入口提供依据。`,
        codeLines: { py: [lineOf(PY_T, "if slow == fast")], js: [lineOf(JS_T, "if (slow === fast)")] },
        variables: [
          { name: "相遇点", value: String(slow), changed: true },
          { name: "阶段", value: "第一阶段完成", changed: true },
        ],
        visual: listVisual(nums, { slow, fast, meet: slow }),
        quizPrompt: {
          question: `第一阶段在 ${slow} 相遇，接下来应该？`,
          options: ["一个指针回到起点，两者同速前进", "继续快慢指针直到再次相遇", "直接返回相遇点"],
          answerIndex: 0,
          explanation: "相遇点不一定是入口；需要第二阶段：一个指针回 0，两者同速，相遇处才是环入口。",
        },
      });
      push({
        title: `距离等式：h = c - m（相遇点 ${slow} 距入口 m）`,
        description: `slow 走了 h + m 步，fast 走了两倍，即 h + m + kc（k ≥ 1）；化简得到 h = c - m。两个指针各走 1 步，距离差就缩小 1，因此从起点走 h 步与从相遇点走 c - m 步会同时到达入口。`,
        codeLines: { py: [lineOf(PY_T, "while slow != fast")], js: [lineOf(JS_T, "while (slow !== fast)")] },
        variables: [
          { name: "h", value: "起点到入口", changed: true },
          { name: "c - m", value: "相遇点到入口", changed: true },
        ],
        visual: listVisual(nums, { slow, fast, meet: slow }),
      });
      break;
    }
    push({
      title: `第 ${round} 轮比较：slow = ${slow}，fast = ${fast}，不相等`,
      description: `slow 在 ${slow}、fast 在 ${fast}，尚未相遇；继续下一轮，fast 每轮比 slow 多走一步，环内距离会逐渐缩小。`,
      codeLines: { py: [lineOf(PY_T, "if slow == fast")], js: [lineOf(JS_T, "if (slow === fast)")] },
      variables: [
        { name: "slow", value: String(slow), changed: false },
        { name: "fast", value: String(fast), changed: false },
        { name: "距离差", value: String(Math.abs(fast - slow)), changed: true },
      ],
      visual: listVisual(nums, { slow, fast }),
    });
    if (round > n + 5) break;
  }

  push({
    title: `第二阶段：slow 回到 0，fast 留在 ${fast}`,
    description: `把 slow 重置为起点 0，fast 留在相遇点 ${fast}；两者改为同速各走一步，它们会在环入口相遇，而入口下标正好等于重复数。`,
    codeLines: { py: [lineOf(PY_T, "第二阶段")], js: [lineOf(JS_T, "第二阶段")] },
    variables: [
      { name: "finder1", value: "0", changed: true },
      { name: "finder2", value: String(fast), changed: true },
    ],
    visual: listVisual(nums, { slow: 0, fast, meet: fast }),
  });

  let finder1 = 0;
  let finder2 = fast;
  let step = 0;
  while (finder1 !== finder2) {
    finder1 = nums[finder1];
    finder2 = nums[finder2];
    step += 1;
    push({
      title: `第 ${step} 次同速前进：${finder1} 与 ${finder2}`,
      description: `两个指针各走一步，分别到达 ${finder1} 与 ${finder2}；${finder1 === finder2 ? `相等，找到环入口 ${finder1}。` : "还不相等，继续。"}`,
      codeLines: { py: [lineOf(PY_T, "while slow != fast"), lineOf(PY_T, "fast = nums[fast]")], js: [lineOf(JS_T, "while (slow !== fast)"), lineOf(JS_T, "fast = nums[fast]")] },
      variables: [
        { name: "finder1", value: String(finder1), changed: true },
        { name: "finder2", value: String(finder2), changed: true },
        { name: "step", value: String(step), changed: true },
      ],
      visual: listVisual(nums, { slow: finder1, fast: finder2, meet: finder1 === finder2 ? finder1 : undefined }),
    });
  }

  push({
    title: `找到重复数：${finder1}`,
    description: `两个指针在 ${finder1} 相遇，这是环入口，也是被两个不同下标指向的重复数；返回 ${finder1}。`,
    codeLines: { py: [lineOf(PY_T, "return slow")], js: [lineOf(JS_T, "return slow")] },
    variables: [
      { name: "答案", value: String(finder1), changed: true },
      { name: "阶段", value: "完成", changed: true },
    ],
    visual: listVisual(nums, { slow: finder1, fast: finder2, meet: finder1 }),
  });

  push({
    title: "入口下标为什么等于重复值",
    description: `入口节点 ${finder1} 有两个不同的前驱 p、q，且 nums[p] = nums[q] = ${finder1}；所以“入口下标”与“重复出现的值”是同一个数，返回下标就够了。`,
    codeLines: { py: [lineOf(PY_T, "return slow")], js: [lineOf(JS_T, "return slow")] },
    variables: [
      { name: "入口下标", value: String(finder1), changed: false },
      { name: "重复值", value: String(finder1), changed: false },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  push({
    title: "全程只读：没有修改数组",
    description: `整个过程只读取 nums 并移动下标，没有排序、没有标记、没有写回；数组保持 [${nums.join(", ")}] 不变，满足题目“不能修改数组”的约束。`,
    codeLines: { py: [lineOf(PY_T, "slow = nums[slow]")], js: [lineOf(JS_T, "slow = nums[slow]")] },
    variables: [
      { name: "写操作", value: "0 次", changed: true },
      { name: "读操作", value: "O(n) 次", changed: true },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  push({
    title: "时间拆解：两阶段各 O(n)",
    description: `第一阶段 slow 最多走 ${n + 1} 步，第二阶段最多再走 ${n} 步，合计不超过 ${2 * n + 1} 步；每步常数操作，总时间 O(n)。`,
    codeLines: { py: [lineOf(PY_T, "while True")], js: [lineOf(JS_T, "while (true)")] },
    variables: [
      { name: "第一阶段", value: `≤ ${n + 1} 步`, changed: true },
      { name: "第二阶段", value: `≤ ${n} 步`, changed: true },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  push({
    title: `下标合法性：每一步都在 0~${n} 内`,
    description: `因为每个值都在 1~${n}，nums[slow] 永远落在 0~${n} 的有效下标内，不会越界；这也是“值域约束”对算法安全的直接保证。`,
    codeLines: { py: [lineOf(PY_T, "fast = nums[fast]")], js: [lineOf(JS_T, "fast = nums[fast]")] },
    variables: [
      { name: "下标范围", value: `0~${n}`, changed: false },
      { name: "越界次数", value: "0", changed: true },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  push({
    title: `验证：${finder1} 出现 ${nums.filter((v) => v === finder1).length} 次`,
    description: `原数组中 ${finder1} 一共出现 ${nums.filter((v) => v === finder1).length} 次，确实重复；其他值最多出现一次，所以答案唯一。`,
    codeLines: { py: [lineOf(PY_T, "return slow")], js: [lineOf(JS_T, "return slow")] },
    variables: [
      { name: "答案", value: String(finder1), changed: false },
      { name: "出现次数", value: String(nums.filter((v) => v === finder1).length), changed: true },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  push({
    title: "复杂度回顾：O(n) 时间、O(1) 空间",
    description: `第一阶段慢指针最多走 ${n + 1} 步，第二阶段最多走 ${n} 步，总时间 O(${n + 1})；只用 slow、fast 两个指针，不修改数组，额外空间 O(1)。`,
    codeLines: { py: [lineOf(PY_T, "slow = 0")], js: [lineOf(JS_T, "let slow")] },
    variables: [
      { name: "时间", value: `O(${n + 1})`, changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: listVisual(nums, { meet: finder1 }),
  });

  return steps;
}

/* ------------------------------ 对照：值域二分计数 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length - 1;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  let lo = 1;
  let hi = n;

  push({
    title: `初始化：值域 [1, ${n}]，lo = ${lo}，hi = ${hi}`,
    description: `答案一定在 1~${n} 之间。我们不猜具体某个元素，而是二分“答案的值域”：每次取中点 mid，数一数数组里有多少个数 ≤ mid，再决定收缩哪一半。`,
    codeLines: { py: [lineOf(PY_C, "lo, hi = 1")], js: [lineOf(JS_C, "let lo = 1"), lineOf(JS_C, "let hi")] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "初始值域", formulaText: `候选答案 [${lo}, ${hi}]` }),
  });

  push({
    title: "计数的含义：count(x ≤ mid)",
    description: `数组长度为 ${n + 1}，取值只有 1~${n}。如果 1~mid 这 mid 个值都没有重复，那么 ≤ mid 的数最多只有 mid 个；一旦超过 mid，就说明 1~mid 里一定有重复。`,
    codeLines: { py: [lineOf(PY_C, "count = 0")], js: [lineOf(JS_C, "let count")] },
    variables: [
      { name: "不同值", value: "最多 mid 个", changed: true },
      { name: "数组长度", value: String(n + 1), changed: false },
    ],
    visual: partitionVisual(nums, { lo, hi, formulaText: "count(≤mid) > mid ⇒ 重复在 [lo, mid]" }),
  });

  push({
    title: "鸽巢原理：为什么 count 能定位重复",
    description: `把 1~mid 想象成 mid 个抽屉，数组里 ≤ mid 的数就是放进这些抽屉的鸽子；鸽子数超过抽屉数时，必有两只鸽子同屉，也就是某个值重复，而且它不超过 mid。`,
    codeLines: { py: [lineOf(PY_C, "if count > mid")], js: [lineOf(JS_C, "if (count > mid)")] },
    variables: [
      { name: "抽屉数", value: "mid", changed: false },
      { name: "鸽子数", value: "count(≤mid)", changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, formulaText: "鸽子数 > 抽屉数 ⇒ 有重复" }),
  });

  push({
    title: "为什么还需要二分计数这个对照",
    description: `Floyd 的证明依赖环与距离等式，不容易第一眼想到；值域二分只用到鸽巢原理，代码短、易解释。两者都是 O(1) 空间，面试中可以互为验证，也可以按时间要求取舍。`,
    codeLines: { py: [lineOf(PY_C, "lo, hi = 1")], js: [lineOf(JS_C, "let lo = 1")] },
    variables: [
      { name: "Floyd", value: "O(n) 时间", changed: false },
      { name: "二分", value: "O(n log n) 时间", changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "方法对照", formulaText: "两者都不修改数组" }),
  });

  let iteration = 0;
  while (lo < hi) {
    iteration += 1;
    const mid = Math.floor((lo + hi) / 2);
    push({
      title: `第 ${iteration} 轮：mid = (${lo} + ${hi}) // 2 = ${mid}`,
      description: `当前候选值域 [${lo}, ${hi}]，取中点 ${mid}；接下来统计数组中有多少个数 ≤ ${mid}。`,
      codeLines: { py: [lineOf(PY_C, "mid = (lo + hi)")], js: [lineOf(JS_C, "const mid")] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true },
      ],
      visual: partitionVisual(nums, { lo, hi, mid, title: `第 ${iteration} 轮取中点`, formulaText: `mid = ${mid}` }),
    });

    const count = nums.filter((x) => x <= mid).length;
    push({
      title: `统计 count(≤ ${mid}) = ${count}`,
      description: `数组 [${nums.join(", ")}] 中小于等于 ${mid} 的数有 ${count} 个；若 ${count} > ${mid}，说明 1~${mid} 内必有重复，答案不可能大于 ${mid}。`,
      codeLines: { py: [lineOf(PY_C, "if x <= mid")], js: [lineOf(JS_C, "if (x <= mid)")] },
      variables: [
        { name: "mid", value: String(mid), changed: false },
        { name: "count", value: String(count), changed: true },
        { name: "mid 个不同值", value: String(mid), changed: false },
      ],
      visual: partitionVisual(nums, { lo, hi, mid, title: "统计中", formulaText: `count(≤${mid}) = ${count}` }),
    });

    if (count > mid) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
    push({
      title: `收缩：${count > mid ? `count ${count} > mid ${mid}，hi = ${hi}` : `count ${count} ≤ mid ${mid}，lo = ${lo}`}`,
      description: `${count > mid ? `1~${mid} 的抽屉装不下 ${count} 个数，重复值必在左半，右界收缩到 ${hi}。` : `1~${mid} 恰好能容纳 ${count} 个数，重复不在左半，左界推进到 ${lo}。`}新的候选值域是 [${lo}, ${hi}]。`,
      codeLines: { py: [lineOf(PY_C, "hi = mid"), lineOf(PY_C, "lo = mid + 1")], js: [lineOf(JS_C, "hi = mid"), lineOf(JS_C, "lo = mid + 1")] },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
        { name: "count", value: String(count), changed: false },
      ],
      visual: partitionVisual(nums, { lo, hi, mid, title: "收缩值域", formulaText: `候选值域变为 [${lo}, ${hi}]` }),
    });
  }

  push({
    title: `值域收敛：lo = hi = ${lo}，答案 ${lo}`,
    description: `二分结束时 lo 与 hi 都等于 ${lo}，这是唯一还可能是重复数的值；返回 ${lo}。`,
    codeLines: { py: [lineOf(PY_C, "return lo")], js: [lineOf(JS_C, "return lo")] },
    variables: [
      { name: "lo", value: String(lo), changed: false },
      { name: "hi", value: String(hi), changed: false },
      { name: "答案", value: String(lo), changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "收敛", formulaText: `答案 = ${lo}` }),
    quizPrompt: {
      question: `lo 与 hi 收敛到 ${lo} 时，为什么它就是重复数？`,
      options: ["值域只剩一个值，且重复一定在值域内", "因为它是数组最大值", "因为二分总是返回 lo"],
      answerIndex: 0,
      explanation: "每次收缩都保证重复数仍在 [lo,hi]；区间只剩一个值时，它必然就是答案。",
    },
  });

  push({
    title: `验证：${lo} 出现 ${nums.filter((v) => v === lo).length} 次`,
    description: `在原数组中 ${lo} 出现 ${nums.filter((v) => v === lo).length} 次，确实重复；与值域二分得到的答案一致。`,
    codeLines: { py: [lineOf(PY_C, "return lo")], js: [lineOf(JS_C, "return lo")] },
    variables: [
      { name: "答案", value: String(lo), changed: false },
      { name: "出现次数", value: String(nums.filter((v) => v === lo).length), changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "验证", formulaText: `${lo} 出现 ${nums.filter((v) => v === lo).length} 次` }),
  });

  push({
    title: "复杂度：O(n log n) 时间、O(1) 空间",
    description: `值域大小 ${n}，二分约 log2(${n}) ≈ ${Math.max(1, Math.ceil(Math.log2(Math.max(2, n))))} 轮，每轮数一遍数组 O(${n + 1})，总时间 O(n log n)；不修改数组，额外空间 O(1)。`,
    codeLines: { py: [lineOf(PY_C, "while lo < hi")], js: [lineOf(JS_C, "while (lo < hi)")] },
    variables: [
      { name: "时间", value: "O(n log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "复杂度", formulaText: "O(n log n) 时间，O(1) 空间" }),
  });

  push({
    title: "适用前提：答案在连续整数值域内",
    description: `二分计数要求答案值域是连续整数 1~${n}，且能快速统计 ≤ mid 的数量；这也是题目“值都在 1~n”这个约束在算法选择上的作用。`,
    codeLines: { py: [lineOf(PY_C, "lo, hi = 1")], js: [lineOf(JS_C, "let lo = 1")] },
    variables: [
      { name: "值域", value: `1~${n}`, changed: false },
      { name: "前提", value: "连续整数", changed: true },
    ],
    visual: partitionVisual(nums, { lo, hi, title: "前提", formulaText: "值域连续是二分的前提" }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0287",
  number: 287,
  order: 100,
  title: "寻找重复数",
  difficulty: "中等",
  categoryId: "tricks",
  estimatedTime: "30~50 分钟",
  signals: ["找重复数", "值作 next 成环", "二分计数", "Floyd"],
  tags: ["二分查找", "链表", "数组"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0287",
  hrefHot: "problem.html?id=lc0287",
  dataFile: "hot100/data/lc0287.js",
  oneLiner: "把下标当节点、值当 next 指针，重复数就是隐式链表的环入口，Floyd 判环 O(1) 空间找到它。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：数组有 n+1 个整数，每个都在 1~n 之间，其中至少有一个数重复出现（可能重复多次）。要求找出那个重复数，而且不能修改数组。</p><p>两种主流做法：一是把下标当节点、值当 next 指针，用 Floyd 判环找入口，时间 O(n)、空间 O(1)；二是对答案值域二分，统计 ≤ mid 的个数，时间 O(n log n)、空间 O(1)。</p>",
    examples: [
      {
        input: "1,3,4,2,2",
        output: "2",
        explanation: "2 出现两次；下标链 0→1→3→2→4→2 的环入口是 2。",
      },
      {
        input: "1,1",
        output: "1",
        explanation: "长度为 2，值域 1~1，两个元素都是 1，唯一可能的值就是 1。",
      },
      {
        input: "3,1,3,4,2",
        output: "3",
        explanation: "下标链 0→3→4→2→3，环入口是 3，正好是重复值。",
      },
    ],
    constraints: [
      "1 ≤ n ≤ 30（教学演示上限）：数组长度 n+1，元素越多，环越长、二分轮数越多。",
      "1 ≤ nums[i] ≤ n：保证 nums[i] 是合法下标，才能把数组当成链表。",
      "至少有一个数重复：保证隐式链表一定有环，否则 Floyd 不会终止。",
      "不能修改数组：排除了排序和原地标记，只能读或另开空间；Floyd 与二分计数都满足。",
      "只能使用常量级额外空间（进阶要求）：排除哈希集合 O(n) 的写法。",
    ],
    terms: [
      "隐式链表：节点是下标 i，next 指针是 nums[i]。",
      "环入口：两个不同下标都指向的节点，其下标等于重复值。",
      "Floyd 判环：快慢指针在环内相遇，再让一个指针回起点同速前进。",
      "二分计数：数一数 ≤ mid 的元素个数，与 mid 比较来收缩值域。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“值都在 1~n、不能改数组、要常数额外空间”三个条件放在一起，优先往“下标与值互相映射”上想，这天然是一条带环链表。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>从 0 出发按 i → nums[i] 跳，必然进入环；重复数 v 就是环入口，因为有两个不同下标都指向 v。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要真的建链表，只要两个指针和下标跳转。若面试官更看重简单，可以用值域二分加计数作为 O(n log n) 的对照。</p>",
  ],

  analogyHtml:
    "<p>生活类比：一栋楼每层只有一个“下一层”指示牌，但有两块指示牌指向同一层。你从一层出发顺着指示牌走，一定会兜圈子；第一次走进圈子的那一层，就是被重复指向的楼层。</p><p>快慢两个人同时出发，快的先绕圈，慢的随后进入，两人终会在圈内碰面；碰面后再让一个人回到起点、两人同速走，就会在圈子入口相遇。配合第 1 张交互图的下标链视角观察环的形成。</p>",

  bruteVsOptimalHtml:
    '<div class="compare-grid"><div class="compare-card is-bad"><div class="compare-title">✗ 哈希集合：直观但占空间</div><div class="compare-body"><ul><li>逐个检查是否已出现。</li><li>时间 O(n)，额外空间 O(n)。</li><li>违反常数额外空间的进阶要求。</li></ul><div class="compare-highlight">冗余来源：只需要找到环入口，不需要保存全部元素。</div></div><div class="compare-card is-good"><div class="compare-title">✓ Floyd 判环：O(1) 空间</div><div class="compare-body"><ul><li>下标当节点，值当 next。</li><li>快慢指针相遇后同速找入口。</li><li>时间 O(n)，额外空间 O(1)。</li></ul><div class="compare-highlight">优化依据：带环链表的入口与被重复指向的节点是同一个。</div></div></div>',

  insightHtml:
    "<p>核心思想：把数组看作函数 f(i) = nums[i]。定义域与值域都是 {0,1,…,n}，共 n+1 个点，函数必然不是单射，也就必然形成环；重复值 v 有两个原像，是环的入口。</p><p>状态定义：slow 一步、fast 两步；相遇后令 finder1 从 0 出发、finder2 从相遇点出发，同速前进，相遇点即入口。</p><p>边界：只有一个数重复多次、环长很小时算法仍成立；值域二分则要求值域连续。</p>",

  proofHtml:
    "<p>初始化：slow 与 fast 都从 0 出发，进入隐式链表。</p><p>保持：fast 每轮比 slow 多走一步，进入环后两者距离每轮缩小一，最终必然相遇；相遇时二者都在环内。</p><p>第二阶段与终止：设起点到入口距离 h，环长 c，相遇点距入口 m。fast 走的路程是 slow 的两倍：h + m + kc = 2(h + m)，化简得 h = c - m。因此从 0 出发走 h 步与从相遇点出发走 c - m 步会同时到达入口。两指针在入口相遇，入口下标即重复值，返回它。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,3,4,2,2]，下标链：0→1→3→2→4→2。</li><li>第 1 轮：slow=1，fast=3。</li><li>第 2 轮：slow=3，fast=4。</li><li>第 3 轮：slow=2，fast=4。</li><li>第 4 轮：slow=4，fast=4，相遇。</li><li>第二阶段：finder1=0，finder2=4。</li><li>同速：1 与 2 → 3 与 4 → 2 与 2，相遇于 2。</li><li>返回 2，正好是重复数。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "每步 O(1)",
    reason: "Floyd 两阶段各最多走 O(n) 步；只用两个指针，不复制也不修改数组。二分计数对照为 O(n log n) 时间、O(1) 空间。",
    prerequisites: ["快慢指针", "二分查找", "鸽巢原理"],
    signals: ["值域 1~n", "不能修改数组", "常数额外空间"],
  },

  figures: [
    {
      id: "fig-287-implicit-cycle",
      title: "下标链上的环",
      instruction: "切换视角并点击热点：观察下标如何按值跳转成环，以及 Floyd 两阶段如何找到入口。",
      caption: "以 [1,3,4,2,2] 为例：0→1→3→2→4→2，入口是 2，重复数也是 2。",
      svgModes: [
        {
          id: "chain",
          label: "下标链：值就是 next",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="下标链">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="node-0" tabindex="0" role="button">
<rect x="36" y="32" width="688" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="52" text-anchor="middle" font-size="13" fill="var(--text-primary)">起点 0：nums[0] = 1</text>
<text x="380" y="70" text-anchor="middle" font-size="11" fill="var(--text-secondary)">从下标 0 出发，next 是 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="chain" tabindex="0" role="button">
<rect x="36" y="90" width="688" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">跳转序列：0 → 1 → 3 → 2 → 4</text>
<text x="380" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每步 next 都是当前下标处的值</text>
</g>
<g class="diagram-hotspot" data-hotspot="cycle" tabindex="0" role="button">
<rect x="36" y="148" width="688" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">下一步：4 → nums[4] = 2，回到 2</text>
<text x="380" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">环是 2 → 4 → 2，长度为 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="entrance" tabindex="0" role="button">
<rect x="36" y="206" width="688" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">环入口：下标 2，前驱 3 和 4 都指向它</text>
<text x="380" y="244" text-anchor="middle" font-size="11" fill="var(--text-secondary)">nums[3] = 2 且 nums[4] = 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="value-eq-index" tabindex="0" role="button">
<rect x="36" y="264" width="688" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="284" text-anchor="middle" font-size="13" fill="var(--text-primary)">入口下标 2 恰好等于重复值 2</text>
<text x="380" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">返回入口下标就等于返回重复数</text>
</g>
</svg>`,
          hotspots: [
            { id: "node-0", title: "起点 0", detail: "从下标 0 开始，next 是 nums[0] = 1；下标 0 只是入口，不代表任何值，真正被重复指向的节点在环里。每一步都落在 1~n 的合法下标上。", relatedFrame: "trace" },
            { id: "chain", title: "跳转链", detail: "0→1→3→2→4 依次由 nums[0]=1、nums[1]=3、nums[3]=2、nums[2]=4 决定；每一步都落在合法下标上，这正是值域 1~n 的作用。它是函数 f(i)=nums[i] 的迭代轨迹，最终必然入环，值得记住。", relatedFrame: "trace" },
            { id: "cycle", title: "形成环", detail: "从 4 出发 next 是 nums[4]=2，而 2 之前已经走过，于是路径回到 2，形成 2→4→2 的环，环长为 2。环内的节点会被无限重复访问，快慢指针因此一定相遇。", relatedFrame: "trace" },
            { id: "entrance", title: "环入口", detail: "下标 2 有两个前驱：下标 3 的值是 2、下标 4 的值也是 2；两个不同位置指向同一个节点，这个节点的下标就是重复数 2。", relatedFrame: "trace" },
            { id: "value-eq-index", title: "入口值等于下标", detail: "环入口的下标是 2，重复数也是 2：因为前驱 p、q 满足 nums[p] = nums[q] = 入口下标，所以返回入口下标就等于返回重复值。这是本题最关键的等价关系。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "floyd",
          label: "Floyd：两阶段找入口",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="Floyd 两阶段">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="slow-one" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="60" text-anchor="middle" font-size="13" fill="var(--text-primary)">slow 每轮走 1 步：0 → 1 → 3 → 2 → 4</text>
<text x="380" y="80" text-anchor="middle" font-size="11" fill="var(--text-secondary)">速度 1，路径与跳转链一致</text>
</g>
<g class="diagram-hotspot" data-hotspot="fast-two" tabindex="0" role="button">
<rect x="36" y="104" width="688" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="128" text-anchor="middle" font-size="13" fill="var(--text-primary)">fast 每轮走 2 步：0 → 3 → 4 → 2 → 4</text>
<text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">速度 2，在环内追上 slow</text>
</g>
<g class="diagram-hotspot" data-hotspot="meet" tabindex="0" role="button">
<rect x="36" y="172" width="688" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 4 轮相遇：slow = fast = 4</text>
<text x="380" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相遇点不一定在入口，只是都在环内</text>
</g>
<g class="diagram-hotspot" data-hotspot="phase-two" tabindex="0" role="button">
<rect x="36" y="240" width="688" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">第二阶段：finder1 回 0，finder2 留 4</text>
<text x="380" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两者同速：1/2 → 3/4 → 2/2</text>
</g>
<g class="diagram-hotspot" data-hotspot="distance-eq" tabindex="0" role="button">
<rect x="36" y="308" width="688" height="32" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="328" text-anchor="middle" font-size="12" fill="var(--text-primary)">距离等式：h = c − m，所以同速走必在入口相遇</text>
</g>
</svg>`,
          hotspots: [
            { id: "slow-one", title: "慢指针", detail: "slow 每轮走一步，路径 0→1→3→2→4 与普通跳转完全一致；它一定会进入环，只是比 fast 晚。进入环后它每轮只前进一个节点。", relatedFrame: "trace" },
            { id: "fast-two", title: "快指针", detail: "fast 每轮走两步，路径 0→3→4→2→4；在环内它每轮净追上 slow 一步，所以不会跳过相遇机会。走两步正是为了制造相对速度差。", relatedFrame: "trace" },
            { id: "meet", title: "相遇点", detail: "第 4 轮两者都在下标 4；相遇点由起点距离与环长决定，通常不是入口，因此还需要第二阶段。先把相遇点记下来，第二阶段会用到它。", relatedFrame: "trace" },
            { id: "phase-two", title: "第二阶段", detail: "一个指针回到起点 0，另一个留在相遇点 4，两者同速各走一步：1 与 2、3 与 4、2 与 2，第三次在入口 2 相遇。两个指针速度相同，距离差每步缩小一。", relatedFrame: "trace" },
            { id: "distance-eq", title: "距离等式", detail: "设起点到入口 h、环长 c、相遇点距入口 m，则 fast 路程是 slow 的两倍，化简得 h = c − m；这解释了为什么同速前进一定在入口相遇。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "隐式链表",
        afterLabel: "找到重复数",
        sliderLabel: "对比滑杆：拖动查看环入口与答案",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="隐式链表"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1,3,4,2,2] → 0→1→3→2→4→2</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">值作为 next 指针</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="答案"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">环入口 = 2 = 重复数</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">O(n) 时间，O(1) 空间，不改数组</text></svg>`,
      },
    },
    {
      id: "fig-287-binary-count",
      title: "值域二分与计数",
      instruction: "切换视角并点击热点：查看 mid 如何取值、count 如何计算，以及两种 O(1) 空间解法的差别。",
      caption: "以 [1,3,4,2,2] 为例：[1,4] → mid=2 时 count=3 > 2，收缩到 [1,2] → mid=1 时 count=1，最终答案 2。",
      svgModes: [
        {
          id: "range",
          label: "值域视角：count 决定收缩",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="值域二分">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="mid-2" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="58" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="60" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 轮：值域 [1,4]，mid = 2</text>
<text x="380" y="80" text-anchor="middle" font-size="11" fill="var(--text-secondary)">中点只是一个数值，不一定是数组元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="count-3" tabindex="0" role="button">
<rect x="36" y="104" width="688" height="58" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="128" text-anchor="middle" font-size="13" fill="var(--text-primary)">count(≤2) = 3：数组里 1、2、2 共 3 个</text>
<text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 &gt; 2，抽屉装不下，重复在左半</text>
</g>
<g class="diagram-hotspot" data-hotspot="shrink-right" tabindex="0" role="button">
<rect x="36" y="172" width="330" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="201" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">收缩右界 hi = 2</text>
<text x="201" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">候选 [1,2]</text>
</g>
<g class="diagram-hotspot" data-hotspot="shrink-left" tabindex="0" role="button">
<rect x="394" y="172" width="330" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="559" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 轮：mid = 1，count = 1</text>
<text x="559" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">1 ≤ 1，收缩左界 lo = 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="pigeonhole" tabindex="0" role="button">
<rect x="36" y="252" width="688" height="58" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">收敛 lo = hi = 2，返回 2</text>
<text x="380" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每轮都保证重复值仍在候选区间内</text>
</g>
</svg>`,
          hotspots: [
            { id: "mid-2", title: "取中点", detail: "值域 [1,4] 的中点是 2；注意 mid 是“答案的候选值”，不是数组下标，也不需要数组里有 2 才能取它。它只是值域的中点，与数组内容无关。", relatedFrame: "contrast" },
            { id: "count-3", title: "统计个数", detail: "遍历数组数出 ≤2 的元素：1、2、2，共 3 个；而 1~2 只有 2 个不同值，3 大于 2，说明其中必有重复。这个比较是二分收缩的唯一依据。", relatedFrame: "contrast" },
            { id: "shrink-right", title: "收缩右界", detail: "count 3 大于 mid 2 时，重复值不可能大于 2，于是 hi = 2；候选区间从 [1,4] 缩到 [1,2]，一次砍掉一半。右半的值全部不可能是答案，直接排除。", relatedFrame: "contrast" },
            { id: "shrink-left", title: "收缩左界", detail: "第二轮 mid=1，≤1 的只有 1 个，count=1 不大于 1，说明重复不在 1 这一侧，lo 推进到 2；此时 lo=hi=2。左半被证明没有重复，可以安全排除，这是二分不变量。", relatedFrame: "contrast" },
            { id: "pigeonhole", title: "鸽巢原理", detail: "每一轮都保证重复值仍在 [lo,hi]：count>mid 时在左半，否则在右半；区间最终只剩一个值，它必然是答案。这就是二分计数正确性的完整论证。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "compare",
          label: "两种解法对比",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两种解法对比">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="floyd-time" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="60" text-anchor="middle" font-size="13" fill="var(--text-primary)">Floyd：时间 O(n)，只读数组</text>
<text x="380" y="80" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两阶段指针，速度最快</text>
</g>
<g class="diagram-hotspot" data-hotspot="binary-time" tabindex="0" role="button">
<rect x="36" y="104" width="688" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="128" text-anchor="middle" font-size="13" fill="var(--text-primary)">二分计数：时间 O(n log n)</text>
<text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每轮都要完整数一遍数组</text>
</g>
<g class="diagram-hotspot" data-hotspot="space" tabindex="0" role="button">
<rect x="36" y="172" width="688" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">两者额外空间都是 O(1)</text>
<text x="380" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">都满足进阶要求，不改数组</text>
</g>
<g class="diagram-hotspot" data-hotspot="modify" tabindex="0" role="button">
<rect x="36" y="240" width="688" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">另一种 O(n) 写法：把 nums[v-1] 标记为负</text>
<text x="380" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">但会修改数组，只在允许修改时可用</text>
</g>
<g class="diagram-hotspot" data-hotspot="which" tabindex="0" role="button">
<rect x="36" y="308" width="688" height="32" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="328" text-anchor="middle" font-size="12" fill="var(--text-primary)">面试选择：要求最优时间选 Floyd，要求好解释选二分计数</text>
</g>
</svg>`,
          hotspots: [
            { id: "floyd-time", title: "Floyd 时间", detail: "第一阶段最多 O(n) 步，第二阶段最多 O(n) 步，总时间 O(n)；它是本题时间最优、空间最优的解法，两阶段都是线性扫描，没有嵌套循环。", relatedFrame: "trace" },
            { id: "binary-time", title: "二分时间", detail: "值域大小 n，二分约 log n 轮，每轮数一遍数组 O(n)，总时间 O(n log n)；比 Floyd 慢，但思路更容易证明。log n 轮乘上每轮 O(n) 正是这个结果，可以接受。", relatedFrame: "contrast" },
            { id: "space", title: "空间都为 O(1)", detail: "Floyd 只用两个指针，二分只用 lo、hi、mid、count 四个变量；两者都不复制数组，额外空间都是常数。这也是题目进阶要求所强调的。", relatedFrame: "trace" },
            { id: "modify", title: "修改数组的写法", detail: "若允许修改数组，可以把 nums[value-1] 标记为负来达到 O(n) 时间；但本题明确不能修改，所以只能用 Floyd 或二分计数。修改数组后通常还要恢复才能通过检查。", relatedFrame: "contrast" },
            { id: "which", title: "如何选择", detail: "面试要求最优时选 Floyd，并准备好距离等式证明；要求可解释性时选二分计数。两者都返回同一个重复数，可以互相验证。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "值域二分的过程",
        afterLabel: "收敛到答案",
        sliderLabel: "对比滑杆：拖动查看二分收缩",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="二分过程"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1,4] → [1,2] → [2,2]</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">count(≤2)=3 &gt; 2；count(≤1)=1 ≤ 1</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="收敛"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">lo = hi = 2</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">答案 2 与 Floyd 一致</text></svg>`,
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-floyd",
      title: "主解法 trace：Floyd 判环",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "该场景逐帧演示隐式链表上的快慢指针：第一阶段相遇，第二阶段一个指针回起点同速前进，最终在环入口停下。与 contrast 的二分计数相比，它时间 O(n) 最优，并在相遇帧提出“下一步做什么”的预测问题。",
      presets: [
        { label: "常规：环入口在中间", value: "1,3,4,2,2", explanation: "常规用例，两阶段后在 2 相遇，答案 2。" },
        { label: "边界：最小数组", value: "1,1", explanation: "边界用例，值域只有 1，第一轮就相遇，答案 1。" },
        { label: "反直觉：入口靠后", value: "3,1,3,4,2", explanation: "反直觉用例，环 3→4→2→3，入口 3，答案 3。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数（n+1 个，值在 1~n）",
        placeholder: "例如: 1,3,4,2,2",
        example: "1,3,4,2,2",
        limits: "2~31 个整数，每个值必须在 1~长度-1，且至少有一个重复；空串、越界值与超长输入返回 ok:false。",
      },
      parseInput: parseLc0287Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "从节点 0 出发。",
          "4": "第一阶段：快慢指针判环。",
          "5": "慢指针一步。",
          "6": "快指针两步。",
          "7": "相遇即退出。",
          "8": "第二阶段：一个指针回起点。",
          "10": "同速前进。",
          "11": "入口处相遇。",
          "12": "返回入口下标即重复值。",
        },
        js: {
          "2": "slow 从 0 开始。",
          "3": "fast 从 0 开始。",
          "6": "慢指针一步。",
          "7": "快指针两步。",
          "8": "相遇判断。",
          "12": "第二阶段重置 slow。",
          "14": "同速前进。",
          "17": "返回答案。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：next(i) = nums[i] 始终是合法下标，路径必然入环。",
      quizPromptCount: 1,
      ariaLabel: "寻找重复数动画舞台：隐式链表节点、slow/fast 指针与相遇标记同步。",
    },
    {
      id: "scene-contrast-binary",
      title: "对照：值域二分计数",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "该场景用分区视图演示答案值域上的二分：每轮取 mid、统计 ≤ mid 的个数，再按 count 与 mid 的大小收缩。它与 trace 的 Floyd 结果相同，但时间 O(n log n)，优势是思路直观、容易证明，不依赖环的技巧。",
      presets: [
        { label: "常规：5 个元素", value: "1,3,4,2,2", explanation: "常规用例，两轮二分后收敛到 2。" },
        { label: "边界：最小数组", value: "1,1", explanation: "边界用例，值域 [1,1] 一轮都不循环，直接返回 1。" },
        { label: "反直觉：入口靠后", value: "3,1,3,4,2", explanation: "反直觉用例，值域收缩最终落在 3。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数（n+1 个，值在 1~n）",
        placeholder: "例如: 1,3,4,2,2",
        example: "3,1,3,4,2",
        limits: "2~31 个整数，值在 1~长度-1 且至少一个重复；非法输入返回 ok:false。",
      },
      parseInput: parseLc0287Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "答案值域从 1 到 n。",
          "3": "区间非空时二分。",
          "4": "取中点值。",
          "5": "统计 ≤ mid 的个数。",
          "6": "遍历数组。",
          "7": "只数不超过 mid 的。",
          "8": "超过 mid 说明左半有重复。",
          "10": "否则重复在右半。",
          "11": "收敛值就是答案。",
        },
        js: {
          "2": "值域下界。",
          "3": "值域上界。",
          "5": "中点。",
          "6": "计数清零。",
          "8": "逐个统计。",
          "11": "左半有重复。",
          "13": "右半有重复。",
          "17": "返回收敛值。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：重复数始终位于候选值域 [lo,hi] 内。",
      quizPromptCount: 1,
      ariaLabel: "值域二分动画舞台：值轴、计数条与 lo/hi 分割线同步。",
    },
  ],

  pitfalls: [
    {
      title: "第二阶段忘记把一个指针放回起点",
      badHtml: "<p>错误做法：相遇后直接返回相遇点。</p>",
      goodHtml: "<p>正确做法：让 slow 回到 0，两者同速直到再次相遇。</p>",
      badCode: "while (slow !== fast) {\n  slow = nums[slow];\n  fast = nums[fast];\n}\nreturn slow; // 少了 slow = 0",
      goodCode: "slow = 0;\nwhile (slow !== fast) {\n  slow = nums[slow];\n  fast = nums[fast];\n}\nreturn slow;",
      why: "相遇点只保证在环内，不一定是入口；[1,3,4,2,2] 在 4 相遇，但答案是 2。",
    },
    {
      title: "二分计数用了 x < mid",
      badHtml: "<p>错误做法：<code>if (x &lt; mid) count += 1;</code></p>",
      goodHtml: "<p>正确做法：<code>if (x &lt;= mid) count += 1;</code></p>",
      badCode: "for (const x of nums) {\n  if (x < mid) count += 1;\n}",
      goodCode: "for (const x of nums) {\n  if (x <= mid) count += 1;\n}",
      why: "鸽巢比较的是“1~mid 这 mid 个值”能容纳多少个元素，必须包含 mid 本身；用 < 会少算等于 mid 的元素，导致收缩方向错误。",
    },
    {
      title: "试图排序或原地标记",
      badHtml: "<p>错误做法：排序后看相邻元素，或把访问过的位置置负。</p>",
      goodHtml: "<p>正确做法：Floyd 或值域二分，只读数组。</p>",
      badCode: "nums.sort((a, b) => a - b); // 修改了数组\nfor (let i = 1; i < nums.length; i += 1) {\n  if (nums[i] === nums[i - 1]) return nums[i];\n}",
      goodCode: "// Floyd：不排序、不写数组\nlet slow = 0;\nlet fast = 0;\n// ...",
      why: "题目要求不修改数组；排序与标记虽然更快或更简单，但违反约束，面试中会被直接扣分。",
    },
    {
      title: "以为相遇点就是入口",
      badHtml: "<p>错误做法：把第一阶段相遇的下标直接当答案。</p>",
      goodHtml: "<p>正确做法：用距离等式 h = c − m 做第二阶段。</p>",
      badCode: "return fast; // 相遇点不是入口",
      goodCode: "slow = 0;\nwhile (slow !== fast) { slow = nums[slow]; fast = nums[fast]; }\nreturn slow;",
      why: "相遇点由起点距离和环长共同决定，只有第二阶段同速前进才回到入口。",
    },
  ],

  interview: [
    {
      question: "为什么第二阶段两个指针一定在环入口相遇？",
      answer:
        "设起点到入口 h、环长 c、相遇点距入口 m。slow 路程 h+m，fast 路程 h+m+kc 且是 slow 的两倍，化简得 h = c − m。所以从起点走 h 步与从相遇点走 c−m 步同时到达入口，两指针同速必在入口相遇。",
      followUp: "如果 fast 每次走 3 步，还能用同样的第二阶段吗？",
    },
    {
      question: "二分计数为什么 count > mid 就能把右界收缩到 mid？",
      answer:
        "值域 1~mid 一共只有 mid 个不同值。如果数组里 ≤ mid 的元素超过 mid 个，由鸽巢原理必有两个相同，且重复值 ≤ mid，所以答案在左半，hi = mid；否则答案在右半，lo = mid + 1。",
      followUp: "如果值域不是连续整数，二分还成立吗？",
    },
    {
      question: "允许修改数组时有哪些更快的写法？",
      answer:
        "可以把 nums[value-1] 标记为负数，或把值换到对应下标（类似缺失正数），时间 O(n)、空间 O(1)；也可以排序后比较相邻元素，O(n log n)。但本题不允许修改，所以只能用 Floyd 或二分计数。",
      followUp: "标记负数法遇到 0 或负数元素时要注意什么？",
    },
  ],

  quiz: [
    {
      question: "隐式链表的 next 是什么？",
      options: ["nums[i]", "i + 1", "nums.length"],
      answerIndex: 0,
      explanation: "把下标当节点，值就是下一个节点的下标。",
    },
    {
      question: "第一阶段相遇后应该？",
      options: ["一个指针回起点，同速前进", "立即返回", "让 fast 继续加速"],
      answerIndex: 0,
      explanation: "第二阶段才能在环入口相遇。",
    },
    {
      question: "Floyd 的额外空间是？",
      options: ["O(1)", "O(n)", "O(log n)"],
      answerIndex: 0,
      explanation: "只用两个指针。",
    },
    {
      question: "二分计数中 count(≤mid) > mid 说明？",
      options: ["重复值在 1~mid", "重复值大于 mid", "没有重复值"],
      answerIndex: 0,
      explanation: "mid 个抽屉装不下超过 mid 个元素，重复必在左半。",
    },
  ],

  relatedProblems: [
    { id: "lc0141", reason: "环形链表是 Floyd 判环的基础版本，只判断有没有环。" },
    { id: "lc0169", reason: "多数元素也依赖数量关系与鸽巢思想，并可用二分或计数作为对照。" },
  ],
  relatedTopicIds: ["07-binary-search"],
};

export default PROBLEM_DATA;
