/* ==========================================================================
   hot100/data/lc0041.js — LeetCode 41：缺失的第一个正数（困难，普通数组）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -1000000;
const MAX_VALUE = 1000000;
const MAX_NUMBERS = 10;

/** 解析逗号分隔的整数；任何异常输入都返回温和中文错误，绝不抛出。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的整数，例如：3,4,-1,1" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个整数，例如：3,4,-1,1" };
    }
    if (text.length > 300) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NUMBERS} 个整数。` };
    }
    const parts = text.split(/[,，]/);
    const nums = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（例如连续的逗号或末尾逗号），请把每个整数写完整。" };
      }
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
      }
      const value = Number(token);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `整数 ${value} 超出演示范围 ${MIN_VALUE}~${MAX_VALUE}，请换一个更小的数字。` };
      }
      nums.push(value);
    }
    if (nums.length === 0) {
      return { ok: false, error: "未解析到任何整数，请输入逗号分隔的整数。" };
    }
    if (nums.length > MAX_NUMBERS) {
      return { ok: false, error: `整数个数 ${nums.length} 超过动画上限 ${MAX_NUMBERS} 个，请精简后再输入。` };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的整数”书写。" };
  }
}

function clampInt(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}

/** 构造 array 渲染器载荷：主行是 nums，辅助行显示“值→下标”的对应关系。 */
function buildArrayVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const i = clampInt(o.i, 0, Math.max(0, n - 1));
  const j = Number.isInteger(o.j) ? clampInt(o.j, 0, Math.max(0, n - 1)) : null;
  const items = nums.map((value, index) => {
    let state = "idle";
    if (o.settledCount && index < o.settledCount) state = "done";
    if (o.scanIndex !== undefined && o.scanIndex !== null) {
      if (index < o.scanIndex) state = "done";
      else if (index === o.scanIndex) state = "active";
    }
    if (index === i) state = "active";
    if (j !== null && index === j) state = "swap";
    if (o.answerIndex === index) state = "error";
    return { value: String(value), state, label: `下标 ${index}` };
  });
  const pointers = [{ name: "i", index: i, color: "a" }];
  if (j !== null) pointers.push({ name: "目标 j", index: j, color: "b" });
  const auxRows = [
    {
      title: "值→下标",
      items: nums.map((value) => (value >= 1 && value <= n ? `${value} → ${value - 1}` : `${value} → 越界`))
    }
  ];
  return { type: "array", items, pointers, auxRows };
}

/** 构造 partition-search 载荷：左行是答案候选，右行是“≤v 的元素个数”。 */
function buildPartitionVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const lo = clampInt(o.lo, 1, n + 1);
  const hi = clampInt(o.hi, lo, n + 1);
  const mid = clampInt(o.mid, lo, hi);
  const leftSeq = [];
  const rightSeq = [];
  for (let v = 1; v <= n + 1; v += 1) {
    let state = "idle";
    if (v < lo || v > hi) state = "error";
    if (v === mid) state = "swap";
    leftSeq.push({ value: v, label: `候选 ${v}`, state });
    let count = 0;
    for (const x of nums) if (x >= 1 && x <= v) count += 1;
    rightSeq.push({ value: count, label: `≤${v} 的个数`, state: v === mid ? "active" : "idle" });
  }
  const countAtMid = rightSeq[mid - 1].value;
  return {
    type: "partition-search",
    title: `二分答案：lo=${lo}，hi=${hi}，mid=${mid}`,
    leftSeq,
    rightSeq,
    cutLeft: mid - 1,
    cutRight: mid,
    range: { seq: "left", lo: lo - 1, hi: hi - 1, label: `答案范围 [${lo}, ${hi}]` },
    candidate: { value: mid, seq: "left", index: mid - 1, state: "active" },
    pointers: [{ name: "mid", seq: "left", index: mid - 1, color: "a" }],
    formulaText: `count(≤${mid}) = ${countAtMid} ${
      countAtMid < mid ? "<" : "≥"
    } mid=${mid} → ${countAtMid < mid ? "答案 ≤ mid，hi = mid" : "答案 > mid，lo = mid + 1"}`
  };
}

/** 主场景：循环置换，把 1..n 放回下标 0..n-1，再扫描第一个不匹配。 */
function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let quizCount = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：逐个下标准备归位",
    description: `nums=[${nums.join(", ")}]，长度 n=${n}；目标是让值 v（1≤v≤${n}）出现在下标 v-1 上，这样下标 i 的正数就是 i+1。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "nums", value: `[${nums.join(", ")}]`, changed: true }
    ],
    visual: buildArrayVisual(nums, { i: 0 }),
    invariant: "不变量：下标 i 之前的位置要么已归位，要么放着与下标无关的无效值。",
    annotation: "先看范围，再看目标位置"
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `检查 i=${i}：nums[${i}]=${nums[i]}`,
      description: `下标 ${i} 的值为 ${nums[i]}；只有落在 [1, ${n}] 的值才需要归位，否则它对这个数组没有任何贡献。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true }
      ],
      visual: buildArrayVisual(nums, { i }),
      invariant: `不变量：值 ${nums[i]} 若在 [1, ${n}] 内，应放到下标 ${nums[i] - 1}。`
    });

    if (nums[i] >= 1 && nums[i] <= n) {
      const target = nums[i] - 1;
      push({
        title: `目标位置 j=${target}：当前是 ${nums[target]}`,
        description: `nums[${i}]=${nums[i]} 有效，目标下标是 ${target}；那里现在是 ${nums[target]}，${
          nums[target] === nums[i] ? "已经是同一个值，无需交换" : "与当前值不同，需要交换"
        }。`,
        codeLines: { py: [4], js: [4] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "j", value: String(target), changed: true },
          { name: "nums[j]", value: String(nums[target]), changed: true }
        ],
        visual: buildArrayVisual(nums, { i, j: target }),
        invariant: `不变量：下标 ${target} 应当存放 ${nums[i]}。`,
        why: "先判断目标位置，可以避免无意义的交换，也能解释 while 条件为什么这样写。"
      });
    }

    while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const j = nums[i] - 1;
      const moving = nums[i];
      const occupant = nums[j];
      nums[i] = occupant;
      nums[j] = moving;
      const swapFrame = {
        title: `交换 nums[${i}] 与 nums[${j}]：数组变为 [${nums.join(", ")}]`,
        description: `把 ${moving} 放到下标 ${j}，把 ${occupant} 换到下标 ${i}；交换后数组为 [${nums.join(", ")}]，接着继续检查下标 ${i} 的新值 ${nums[i]}。`,
        codeLines: { py: [6], js: [6, 7, 8] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "j", value: String(j), changed: false },
          { name: "nums", value: `[${nums.join(", ")}]`, changed: true }
        ],
        visual: buildArrayVisual(nums, { i, j }),
        invariant: `不变量：下标 ${j} 现在存放 ${moving}，已经归位。`,
        why: "每次交换至少让一个值落到最终位置，所以总交换次数不超过 n。"
      };
      if (quizCount < 2) {
        quizCount += 1;
        swapFrame.quizPrompt =
          quizCount === 1
            ? {
                question: `nums[${i}]=${moving} 被换到下标 ${j}，下一步检查哪个位置？`,
                options: [`继续检查下标 ${i} 的新值`, `直接跳到下标 ${j}`, "结束循环"],
                answerIndex: 0,
                explanation: `换到下标 ${i} 的值可能还需要继续归位，所以 while 仍盯着同一个 i。`
              }
            : {
                question: "为什么交换后可能还要再换一次？",
                options: ["换来的值可能也不在自己的位置", "数组会变短", "交换破坏了顺序"],
                answerIndex: 0,
                explanation: "换来的值 occupant 也可能属于 [1,n]，需要继续把它送到目标位置。"
              };
      }
      push(swapFrame);
    }

    push({
      title: `下标 i=${i} 处理完毕：nums[${i}]=${nums[i]}`,
      description: `while 条件不再成立：要么 ${nums[i]} 不在 [1, ${n}]，要么它已经在正确位置。i 前进到 ${i + 1}，前面已归位的值不会再被移动。`,
      codeLines: { py: [3], js: [3] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "nums[i]", value: String(nums[i]), changed: false }
      ],
      visual: buildArrayVisual(nums, { i, settledCount: i + 1 }),
      invariant: `不变量：下标 0..${i} 都已经稳定。`,
      annotation: "位置稳定后不再回头"
    });
  }

  const scanEntryFrame = {
    title: "归位阶段结束：开始扫描",
    description: `置换循环停止后数组为 [${nums.join(", ")}]；接下来从下标 0 起逐个核对 nums[i] 是否等于 i+1，第一处不匹配就是答案。`,
    codeLines: { py: [7], js: [11] },
    variables: [{ name: "nums", value: `[${nums.join(", ")}]`, changed: true }],
    visual: buildArrayVisual(nums, { i: 0, scanIndex: 0 }),
    invariant: "不变量：扫描到下标 i 时，0..i-1 都已经匹配。",
    annotation: "归位完成，进入核对阶段"
  };
  if (quizCount < 1) {
    quizCount += 1;
    scanEntryFrame.quizPrompt = {
      question: "归位结束后，第一个 nums[i] != i+1 的下标意味着什么？",
      options: ["i+1 是第一个缺失的正数", "数组已经有序", "i 是最大值"],
      answerIndex: 0,
      explanation: "前面的下标都满足 nums[k]=k+1，说明 1..i 都出现了，而 i+1 缺失。"
    };
  }
  push(scanEntryFrame);

  for (let i = 0; i < n; i += 1) {
    push({
      title: `扫描 i=${i}：期望 ${i + 1}，实际 ${nums[i]}`,
      description: `归位阶段结束后逐个核对：下标 ${i} 期望值 ${i + 1}，实际是 ${nums[i]}；相等就继续，不等就说明 ${i + 1} 是第一个缺失的正数。`,
      codeLines: { py: [7, 8], js: [11, 12] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "期望", value: String(i + 1), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true }
      ],
      visual: buildArrayVisual(nums, { i, scanIndex: i }),
      invariant: `不变量：下标 0..${i - 1} 都满足 nums[k]=k+1。`
    });
    if (nums[i] !== i + 1) {
      push({
        title: `发现缺口：下标 ${i} 应为 ${i + 1}，实际是 ${nums[i]}`,
        description: `下标 ${i} 的值 ${nums[i]} 与期望 ${i + 1} 不同；又因为前面的下标都通过了核对，1..${i} 都已经出现，所以缺口就是 ${i + 1}。`,
        codeLines: { py: [8], js: [12] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "期望", value: String(i + 1), changed: false },
          { name: "实际", value: String(nums[i]), changed: true }
        ],
        visual: buildArrayVisual(nums, { i, scanIndex: i }),
        invariant: `不变量：1..${i} 都已出现，而 ${i + 1} 缺失。`
      });
      push({
        title: `答案：缺失的第一个正数是 ${i + 1}`,
        description: `下标 ${i} 本应放 ${i + 1}，实际是 ${nums[i]}，说明 ${i + 1} 不在数组里；比它小的正数都已在前面的下标出现，所以答案是 ${i + 1}。`,
        codeLines: { py: [9], js: [12] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "答案", value: String(i + 1), changed: true }
        ],
        visual: buildArrayVisual(nums, { i, scanIndex: i, answerIndex: i }),
        invariant: `验证：${i + 1} 是第一个没有出现过的正数。`,
        annotation: "扫描到第一处不匹配就返回"
      });
      return steps;
    }
  }

  push({
    title: `全部匹配：答案是 ${n + 1}`,
    description: `下标 0..${n - 1} 分别等于 1..${n}，说明数组恰好包含 1 到 ${n}，第一个缺失的正数就是 ${n + 1}。`,
    codeLines: { py: [10], js: [14] },
    variables: [{ name: "答案", value: String(n + 1), changed: true }],
    visual: buildArrayVisual(nums, { i: n - 1, scanIndex: n - 1 }),
    invariant: `验证：1..${n} 全部出现，所以答案是 ${n + 1}。`,
    annotation: "扫描全部通过"
  });

  return steps;
}

/** 对照场景：哈希集合标记，空间 O(n) 但思路最直观。 */
function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  const seen = [];
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：集合为空",
    description: `nums=[${nums.join(", ")}]，n=${n}；准备一个集合，只把落在 [1, ${n}] 的正数放进去，因为答案一定在 1..${n + 1} 之间。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "集合大小", value: "0", changed: true }
    ],
    visual: buildArrayVisual(nums, { i: 0 }),
    invariant: `不变量：集合里只会出现 1..${n} 的值。`,
    annotation: "先标记出现过的值"
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    const readFrame = {
      title: `读取 nums[${i}]=${x}`,
      description: `下标 ${i} 的值是 ${x}；若 1 ≤ ${x} ≤ ${n} 就加入集合，否则直接忽略，因为它不可能影响 1..${n + 1} 的答案。`,
      codeLines: { py: [4, 5], js: [4, 5] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true }
      ],
      visual: buildArrayVisual(nums, { i }),
      invariant: `不变量：集合包含已扫描元素中所有 1..${n} 的值。`
    };
    if (firstCheck) {
      firstCheck = false;
      readFrame.quizPrompt = {
        question: `读到 nums[0]=${x}，它一定会进入集合吗？`,
        options: ["只有落在 1..n 才进入", "一定会", "负数才进入"],
        answerIndex: 0,
        explanation: "集合只关心 1..n，超出范围的值对第一个缺失正数没有影响。"
      };
    }
    push(readFrame);

    if (x >= 1 && x <= n && !seen.includes(x)) {
      seen.push(x);
      push({
        title: `加入集合：{${seen.slice().sort((a, b) => a - b).join(", ")}}`,
        description: `nums[${i}]=${x} 落在 [1, ${n}] 且之前没有出现，集合大小从 ${seen.length - 1} 变为 ${seen.length}。`,
        codeLines: { py: [6], js: [5] },
        variables: [
          { name: "x", value: String(x), changed: false },
          { name: "集合大小", value: String(seen.length), changed: true }
        ],
        visual: buildArrayVisual(nums, { i }),
        invariant: `集合里已有 ${seen.length} 个不同的有效正数。`
      });
    }
  }

  for (let v = 1; v <= n + 1; v += 1) {
    const has = seen.includes(v);
    push({
      title: `检查 ${v}：${has ? "已出现" : "缺失"}`,
      description: `从 1 开始逐个问集合：值 ${v} ${has ? "在集合里，继续看下一个" : "不在集合里，它就是第一个缺失的正数"}。`,
      codeLines: { py: [7, 8], js: [7, 8] },
      variables: [
        { name: "v", value: String(v), changed: true },
        { name: "是否出现", value: has ? "是" : "否", changed: true }
      ],
      visual: buildArrayVisual(nums, { i: Math.min(v - 1, n - 1) }),
      invariant: `不变量：1..${v - 1} 都已在集合中出现。`
    });
    if (!has) {
      push({
        title: `答案：${v}`,
        description: `集合中缺少 ${v}，而 1..${v - 1} 都已出现，所以第一个缺失的正数就是 ${v}。`,
        codeLines: { py: [9], js: [8] },
        variables: [{ name: "答案", value: String(v), changed: true }],
        visual: buildArrayVisual(nums, { i: Math.min(v - 1, n - 1), answerIndex: Math.min(v - 1, n - 1) }),
        invariant: `验证：${v} 不在集合里。`,
        annotation: "集合扫描到第一个缺口"
      });
      return steps;
    }
  }

  push({
    title: `答案：${n + 1}`,
    description: `1..${n} 全部出现过，集合没有缺口，所以第一个缺失的正数是 ${n + 1}。`,
    codeLines: { py: [10], js: [10] },
    variables: [{ name: "答案", value: String(n + 1), changed: true }],
    visual: buildArrayVisual(nums, { i: n - 1 }),
    invariant: `验证：所有候选 1..${n} 都已出现。`
  });

  return steps;
}

/** 变式场景：在答案区间 [1,n+1] 上二分，用“≤mid 的个数”判断缺口在哪侧。 */
function variantGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let lo = 1;
  let hi = n + 1;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：答案区间 [1, n+1]",
    description: `nums=[${nums.join(", ")}]，n=${n}；缺失的正数一定在 1..${n + 1} 之间，所以二分区间是 lo=1、hi=${n + 1}。`,
    codeLines: { py: [2, 3], js: [2, 3, 4] },
    variables: [
      { name: "lo", value: "1", changed: true },
      { name: "hi", value: String(n + 1), changed: true }
    ],
    visual: buildPartitionVisual(nums, { lo, hi, mid: 1 }),
    invariant: "不变量：答案始终落在闭区间 [lo, hi] 内。",
    annotation: "候选答案从小到大排列"
  });

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of nums) if (x >= 1 && x <= mid) count += 1;

    const midFrame = {
      title: `取中点 mid=${mid}`,
      description: `区间 [${lo}, ${hi}] 的中点是 mid=${mid}；接下来统计有多少个元素落在 [1, ${mid}]，用个数判断答案在哪一侧。`,
      codeLines: { py: [4, 5], js: [5, 6] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true }
      ],
      visual: buildPartitionVisual(nums, { lo, hi, mid, count }),
      invariant: `不变量：答案在 [${lo}, ${hi}] 内。`
    };
    if (firstCheck) {
      firstCheck = false;
      midFrame.quizPrompt = {
        question: `mid=${mid} 时，如果 count(${mid})=${count} 小于 ${mid}，答案在哪一侧？`,
        options: ["答案 ≤ mid，收缩右边界", "答案 > mid，收缩左边界", "答案就是 n+1"],
        answerIndex: count < mid ? 0 : 1,
        explanation: "若 [1,mid] 里出现的不同正整数少于 mid 个，说明缺口就在这一段。"
      };
    }
    push(midFrame);

    push({
      title: `统计 count(≤${mid})=${count}`,
      description: `遍历数组后，落在 [1, ${mid}] 的元素共有 ${count} 个；如果这 ${count} 个值互不相同且填满，应该有 ${mid} 个，所以把 ${count} 与 ${mid} 比较。`,
      codeLines: { py: [6, 7, 8, 9], js: [7, 8, 9] },
      variables: [
        { name: "mid", value: String(mid), changed: false },
        { name: "count", value: String(count), changed: true }
      ],
      visual: buildPartitionVisual(nums, { lo, hi, mid, count }),
      invariant: `不变量：count 是落在 [1, ${mid}] 的元素个数。`,
      why: "相同值可能重复，但重复只会让 count 更小，不影响“缺口在左侧”的判断。"
    });

    if (count < mid) {
      const oldHi = hi;
      hi = mid;
      push({
        title: `count=${count} < mid=${mid}：hi 从 ${oldHi} 收缩到 ${hi}`,
        description: `[1, ${mid}] 中最多只有 ${count} 个不同值，少于 ${mid} 个，说明 1..${mid} 里必有缺口，答案不会超过 ${mid}，所以 hi=${mid}。`,
        codeLines: { py: [10, 11], js: [11] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: String(hi), changed: true }
        ],
        visual: buildPartitionVisual(nums, { lo, hi, mid, count }),
        invariant: `不变量：答案在 [${lo}, ${hi}] 内。`,
        annotation: "缺口在左半边"
      });
    } else {
      const oldLo = lo;
      lo = mid + 1;
      push({
        title: `count=${count} ≥ mid=${mid}：lo 从 ${oldLo} 扩大到 ${lo}`,
        description: `[1, ${mid}] 中的值足够填满 ${mid} 个位置，说明 1..${mid} 都没有缺失，答案至少是 ${mid + 1}，所以 lo=${mid + 1}。`,
        codeLines: { py: [12, 13], js: [12] },
        variables: [
          { name: "lo", value: String(lo), changed: true },
          { name: "hi", value: String(hi), changed: false }
        ],
        visual: buildPartitionVisual(nums, { lo, hi, mid, count }),
        invariant: `不变量：答案在 [${lo}, ${hi}] 内。`,
        annotation: "左半边已填满"
      });
    }
  }

  push({
    title: `区间收敛：答案 ${lo}`,
    description: `lo=hi=${lo}，区间只剩一个候选；由于答案始终在区间内，且前面的判断都排除了其他值，最终答案就是 ${lo}。`,
    codeLines: { py: [14], js: [14] },
    variables: [{ name: "答案", value: String(lo), changed: true }],
    visual: buildPartitionVisual(nums, { lo, hi: lo, mid: lo }),
    invariant: `验证：答案 ${lo} 是第一个缺失的正数。`,
    annotation: "二分收敛到唯一候选"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0041",
  number: 41,
  order: 17,
  title: "缺失的第一个正数",
  difficulty: "困难",
  categoryId: "array",
  estimatedTime: "50~80 分钟",
  signals: ["原地置换", "答案在 1 到 n+1", "鸽巢原理", "下标对应"],
  tags: ["数组", "原地修改", "哈希"],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0041",
  hrefHot: "problem.html?id=lc0041",
  dataFile: "hot100/data/lc0041.js",
  oneLiner: "把每个 1..n 的值换到它对应的下标上，第一个对不上的下标就是答案。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个整数数组 nums，请找出其中没有出现的最小正整数。例如 [3,4,-1,1] 里 1 和 3 出现了，2 没出现，答案是 2。</p><p>注意 0 和负数不算正数，也不需要关心；答案一定落在 1 到 n+1 之间，其中 n 是数组长度。原因是 1..n 一共 n 个数，如果它们全部出现，答案就是 n+1；否则答案在 1..n 内。</p><p>进阶要求：时间 O(n)、额外空间 O(1)。这逼着你把数组本身当成哈希表：值 v 应该放在下标 v-1 上。</p>",
    examples: [
      {
        input: "nums = [1,2,0]",
        output: "3",
        explanation:
          "正数 1 和 2 都出现了，3 没有出现，所以答案是 3；数组里恰好包含 1..n 的全部值，因此返回 n+1。"
      },
      {
        input: "nums = [3,4,-1,1]",
        output: "2",
        explanation:
          "1 出现在下标 3，3 出现在下标 0，4 出现在下标 1，2 没有出现，所以答案是 2。"
      },
      {
        input: "nums = [7,8,9,11,12]",
        output: "1",
        explanation:
          "所有值都大于 n=5，1 根本没有出现，所以答案是 1；这些值对答案没有任何影响。"
      }
    ],
    constraints: [
      "1 <= nums.length <= 10^5：数组可能很长，所以不能对每个候选答案都重新扫一遍数组，必须整体 O(n)。",
      "-2^31 <= nums[i] <= 2^31 - 1：值可能是负数或很大的正数，只有 1..n 范围内的值才需要归位。",
      "答案一定在 1..n+1：这是鸽巢原理的直接结论，也是二分变式能成立的原因。",
      "要求 O(1) 额外空间：不能新建哈希集合，只能用交换把 nums 自身变成“下标哈希表”。",
      "数组可能包含重复值：归位条件必须写成 nums[nums[i]-1] != nums[i]，否则重复值会陷入死循环。"
    ],
    terms: [
      "原地置换：通过交换把值放到它应该去的下标，不需要额外数组。",
      "鸽巢原理：n 个位置装 n 个候选值，缺一个就会露出一个空位。",
      "目标下标：值 v（1≤v≤n）的目标位置是 v-1。",
      "哈希集合写法：用集合记录出现过的值，再从小到大找第一个缺口。"
    ]
  },

  hints: [
    "识别题型：题目同时出现“最小缺失正数”“O(n) 时间”“O(1) 空间”，典型的做法是原地置换，把数组本身当作哈希表使用。",
    "找不变量：答案一定在 [1, n+1]；如果能让值 v 出现在下标 v-1，那么扫描时第一个 nums[i] != i+1 的下标就给出答案 i+1。",
    "选数据结构：不需要额外容器，用 while 循环反复交换 nums[i] 与 nums[nums[i]-1]，直到 nums[i] 不在 [1,n] 或目标位置已经是同一个值。"
  ],

  analogyHtml:
    "<p>生活类比：一排 n 个带编号的储物柜（编号 1 到 n），每件物品上写着一个数字，物品应当放进与自己数字相同的柜子。管理员从第一个柜子开始：如果手里的物品编号在 1..n 且目标柜子里不是同号物品，就交换；换来的新物品继续处理，直到手里的物品无效或已在正确柜子。全部走完后，第一个空着或放错的柜子编号就是第一个缺失的正数。</p><p>集合写法则像另拿一张登记表，先登记所有出现过的编号，再从 1 开始逐个查表；它更快读懂，但多花了一张表（O(n) 空间）。",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：从 1 开始逐个查找</div><div class=\"compare-body\"><ul><li>对每个候选 v，再遍历一次数组判断是否出现，最坏 O(n²)。</li><li>或者排序后扫描，时间 O(n log n)，也改动了原数组。</li></ul><div class=\"compare-highlight\">冗余来源：同一个元素被不同的候选值反复检查，信息完全没有复用。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：原地置换成下标哈希</div><div class=\"compare-body\"><ul><li>每个值最多被交换到正确位置一次，总交换次数不超过 n，时间 O(n)。</li><li>只用下标与临时变量，额外空间 O(1)；扫描一遍即可确定答案。</li></ul><div class=\"compare-highlight\">优化依据：值 v 与下标 v-1 一一对应，位置本身就是哈希函数。</div></div></div>",

  insightHtml:
    "<p>状态定义：下标 i 的“正确值”是 i+1；如果 nums[i]=i+1，就称这个位置已归位。</p><p>置换规则：当 1 ≤ nums[i] ≤ n 且 nums[nums[i]-1] ≠ nums[i] 时，交换 nums[i] 与 nums[nums[i]-1]。每交换一次，至少有一个值落到最终位置，所以总交换次数不超过 n，整体仍是 O(n)。</p><p>为什么答案在 1..n+1：数组只有 n 个位置，1..n 若全部出现就占满 n 个位置，下一个候选是 n+1；只要有缺失，第一个缺失值必在 1..n。</p><p>二分变式：对候选区间 [1, n+1] 取 mid，统计落在 [1, mid] 的元素个数 count；若 count &lt; mid，说明 1..mid 里有重复或缺口，答案 ≤ mid，否则答案 &gt; mid。</p>",

  proofHtml:
    "<p>初始化：还没有处理任何下标，不变量“下标 0..i-1 已稳定”为空真。</p><p>保持：处理下标 i 时，只要 nums[i] 是有效值且目标位置不是同一个值，就交换。交换后目标位置 j 存放正确值，不会再被移动；换到 i 的新值继续检查。while 结束时，nums[i] 要么无效、要么已正确，于是下标 i 也稳定。</p><p>终止：每个有效值最多被交换一次，循环必然结束。最后从下标 0 扫描：若第一个不匹配出现在 i，则 1..i 都已出现（前面的下标各自对应 i+1 之前的正数），而 i+1 缺失；若全部匹配，则 1..n 都出现，答案是 n+1。</p>",

  walkthroughHtml:
    "<ol><li>初始：nums=[3,4,-1,1]，n=4。</li><li>i=0：nums[0]=3 有效，目标下标 2 的值是 -1，交换后 nums=[-1,4,3,1]。</li><li>i=0 复查：-1 无效，下标 0 稳定。</li><li>i=1：nums[1]=4，目标下标 3 的值是 1，交换后 [-1,1,3,4]。</li><li>i=1 复查：nums[1]=1，目标下标 0 的值是 -1，交换后 [1,-1,3,4]。</li><li>i=1 再复查：-1 无效。</li><li>i=2：nums[2]=3 已在正确位置；i=3：nums[3]=4 也在正确位置。</li><li>扫描：下标 0 是 1；下标 1 是 -1 ≠ 2，返回 2。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "while 循环每次交换都让一个值到达最终位置，总交换次数不超过 n；外层 for 与最后扫描各 O(n)。额外只用到 i、j、临时变量，空间 O(1)。",
    prerequisites: ["数组可原地读写", "值 v 与下标 v-1 一一对应"],
    signals: ["原地置换", "鸽巢原理", "下标哈希", "O(1) 空间"]
  },

  figures: [
    {
      id: "fig-placement",
      title: "原地置换：值 → 下标 → 归位",
      instruction:
        "点击数值卡与下标卡查看对应关系，切换“箭头视角”和“鸽巢视角”，拖动对比滑杆观察一次交换前后的数组。",
      caption: "值 v 的目标下标是 v-1；无效值留在原地，等待扫描时被跳过。",
      svgModes: [
        {
          id: "mode-arrows",
          label: "视角 1：值到下标的箭头",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="值到下标箭头">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [3, 4, -1, 1]：值 v 想去下标 v-1</text>
  <g data-hotspot="hs-value-3" tabindex="0">
    <rect x="60" y="80" width="130" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="125" y="110" text-anchor="middle" font-size="15" fill="var(--text-primary)">值 3 → 下标 2</text>
  </g>
  <g data-hotspot="hs-value-4" tabindex="0">
    <rect x="210" y="80" width="130" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="275" y="110" text-anchor="middle" font-size="15" fill="var(--text-primary)">值 4 → 下标 3</text>
  </g>
  <g data-hotspot="hs-value-neg" tabindex="0">
    <rect x="360" y="80" width="150" height="48" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="435" y="110" text-anchor="middle" font-size="15" fill="var(--text-primary)">-1 → 越界</text>
  </g>
  <g data-hotspot="hs-value-1" tabindex="0">
    <rect x="530" y="80" width="130" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="595" y="110" text-anchor="middle" font-size="15" fill="var(--text-primary)">值 1 → 下标 0</text>
  </g>
  <g data-hotspot="hs-slots" tabindex="0">
    <rect x="60" y="180" width="600" height="52" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="203" text-anchor="middle" font-size="13" fill="var(--text-primary)">下标 0 ｜ 下标 1 ｜ 下标 2 ｜ 下标 3</text>
    <text x="380" y="222" text-anchor="middle" font-size="12" fill="var(--text-secondary)">每个下标只能容纳一个值，值有效时目标唯一</text>
  </g>
  <g data-hotspot="hs-invalid" tabindex="0">
    <rect x="60" y="262" width="600" height="50" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">-1 与大于 n 的值没有目标下标，直接留在原地</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-value-3",
              title: "值 3 的目标",
              detail:
                "值 3 落在 [1,4] 内，目标下标是 3-1=2。如果下标 2 不是 3，就交换；交换后下标 2 归位，换到别处的值继续寻找自己的位置。"
            },
            {
              id: "hs-value-4",
              title: "值 4 的目标",
              detail:
                "值 4 的目标下标是 3，也就是数组最后一个位置。归位阶段结束后，若下标 3 恰好是 4，说明 4 已经出现，扫描时它不会造成缺口。"
            },
            {
              id: "hs-value-neg",
              title: "无效值 -1",
              detail:
                "负数不在 [1,4] 内，没有对应的下标，任何交换都不会让它变得有意义；while 条件直接跳过它，它留在原地不影响答案。"
            },
            {
              id: "hs-value-1",
              title: "值 1 的目标",
              detail:
                "值 1 的目标是下标 0。注意下标与值差 1 是本题最容易写错的地方：如果误写成 nums[nums[i]]，当值为 n 时就会访问下标 n 而越界；正确写法永远是 nums[nums[i] - 1]。"
            },
            {
              id: "hs-slots",
              title: "下标槽位",
              detail:
                "数组有 4 个槽位，候选值 1..4 也正好 4 个；每个槽位最多放一个值，所以只要 1..4 全部出现就刚好占满，答案只能是 5。"
            },
            {
              id: "hs-invalid",
              title: "无效值集合",
              detail:
                "负数、0 以及大于 n 的值都属于无效值。它们占据槽位但没有目标位置，所以数组里必然留下空位，答案在 1..n 之间。"
            }
          ]
        },
        {
          id: "mode-pigeon",
          label: "视角 2：鸽巢区间 [1,n+1]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="鸽巢区间">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">n=4：候选答案只有 1..5，出现一个缺口</text>
  <g data-hotspot="hs-pigeon-1" tabindex="0">
    <rect x="60" y="80" width="116" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="118" y="116" text-anchor="middle" font-size="16" fill="var(--text-primary)">1 出现</text>
  </g>
  <g data-hotspot="hs-pigeon-2" tabindex="0">
    <rect x="186" y="80" width="116" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="244" y="116" text-anchor="middle" font-size="16" fill="var(--text-primary)">2 缺失</text>
  </g>
  <g data-hotspot="hs-pigeon-3" tabindex="0">
    <rect x="312" y="80" width="116" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="116" text-anchor="middle" font-size="16" fill="var(--text-primary)">3 出现</text>
  </g>
  <g data-hotspot="hs-pigeon-4" tabindex="0">
    <rect x="438" y="80" width="116" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="496" y="116" text-anchor="middle" font-size="16" fill="var(--text-primary)">4 出现</text>
  </g>
  <g data-hotspot="hs-pigeon-5" tabindex="0">
    <rect x="564" y="80" width="116" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="622" y="116" text-anchor="middle" font-size="16" fill="var(--text-primary)">5 备用</text>
  </g>
  <g data-hotspot="hs-pigeon-rule" tabindex="0">
    <rect x="60" y="180" width="620" height="64" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="206" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 个槽位装 4 个候选：1..4 全出现 → 答案 5</text>
    <text x="370" y="228" text-anchor="middle" font-size="12" fill="var(--text-secondary)">只要有一个没出现，答案就是 1..4 中最小的缺口</text>
  </g>
  <g data-hotspot="hs-pigeon-answer" tabindex="0">
    <rect x="60" y="270" width="620" height="44" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="297" text-anchor="middle" font-size="13" fill="var(--text-primary)">本例缺口是 2，所以答案是 2</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pigeon-1",
              title: "候选 1",
              detail:
                "1 是正数里最小的，只要它没出现，答案立刻是 1。本例 nums 中有 1（下标 3），所以继续看 2；这也是为什么扫描必须从 1 开始，而不是从数组里任意一个值开始。"
            },
            {
              id: "hs-pigeon-2",
              title: "候选 2",
              detail:
                "2 没有出现在 [3,4,-1,1] 中，这就是第一个缺口；因为 1 已出现，所以 2 是第一个缺失的正数，不需要再看后面。哪怕 4 也缺失，第一个缺失的仍然是更小的 2。"
            },
            {
              id: "hs-pigeon-3",
              title: "候选 3",
              detail:
                "3 出现在下标 0。即使 3 出现了，只要 2 缺失，答案仍然是 2，所以扫描必须从小到大，不能跳着找；这也是集合写法要从 1 依次问起的原因。"
            },
            {
              id: "hs-pigeon-4",
              title: "候选 4",
              detail:
                "4 出现在下标 1。4 是 n=4 的最后一个候选；如果 1..4 全部出现，答案就只能是 n+1=5，所以真正需要逐个确认的只有 1..n 这 n 个值。"
            },
            {
              id: "hs-pigeon-5",
              title: "候选 5 = n+1",
              detail:
                "5 是“全部出现”时的兜底答案。数组只有 4 个槽位，1..4 最多各出现一次，所以答案不可能超过 5；鸽巢原理保证候选区间是闭的 [1, n+1]。"
            },
            {
              id: "hs-pigeon-rule",
              title: "鸽巢规则",
              detail:
                "n 个槽位、n 个候选值：若 1..n 全部出现，它们恰好占满所有槽位，答案为 n+1；若有缺失，最小缺口一定在 1..n 内。这条规则同时解释了为什么答案区间是 [1, n+1]。"
            },
            {
              id: "hs-pigeon-answer",
              title: "本例答案",
              detail:
                "按 1、2 的顺序检查，2 第一个缺失，所以答案是 2；后续的 3、4、5 无论是否出现都不影响结果。这也说明答案只由最小的缺口决定，与数组其余部分无关。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "置换前",
        afterLabel: "置换后",
        sliderLabel: "拖动滑杆对比归位前后的数组",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"置换前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[3, 4, -1, 1]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">值还没有对上下标</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"置换后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[1, -1, 3, 4]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">下标 0、2、3 已归位</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"]
    },
    {
      id: "fig-hash-binary",
      title: "两条替代路线：哈希集合与二分答案",
      instruction:
        "点击热点查看集合标记与二分计数的具体数值；切换视角对比 O(n) 空间写法与 O(log n) 轮二分写法。",
      caption: "集合写法直观但费空间；二分写法统计“≤mid 的个数”，在答案区间上收敛。",
      svgModes: [
        {
          id: "mode-hash",
          label: "视角 1：哈希集合",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希集合">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">集合写法：只登记 1..n 中出现的值</text>
  <g data-hotspot="hs-set-nums" tabindex="0">
    <rect x="60" y="76" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="105" text-anchor="middle" font-size="16" fill="var(--text-primary)">nums = [3, 4, -1, 1]</text>
  </g>
  <g data-hotspot="hs-set-mark" tabindex="0">
    <rect x="60" y="142" width="620" height="58" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="168" text-anchor="middle" font-size="14" fill="var(--text-primary)">集合 = {1, 3, 4}</text>
    <text x="370" y="188" text-anchor="middle" font-size="12" fill="var(--text-secondary)">-1 被忽略，因为它不在 1..4</text>
  </g>
  <g data-hotspot="hs-set-scan" tabindex="0">
    <rect x="60" y="220" width="620" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="250" text-anchor="middle" font-size="14" fill="var(--text-primary)">从 1 开始查：1 在，2 不在 → 停</text>
  </g>
  <g data-hotspot="hs-set-answer" tabindex="0">
    <rect x="60" y="290" width="620" height="36" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="313" text-anchor="middle" font-size="14" fill="var(--text-primary)">答案 = 2，空间 O(n)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-set-nums",
              title: "原始数组",
              detail:
                "nums=[3,4,-1,1] 中只有 3、4、1 落在 1..4，-1 超出范围；集合写法先遍历一遍，把有效值放进集合，超出范围的值对答案没有影响，直接忽略即可。"
            },
            {
              id: "hs-set-mark",
              title: "集合内容",
              detail:
                "集合为 {1,3,4}，大小 3；它去掉了重复与无效值，因此可以用 O(1) 判断某个值是否出现。代价是要额外存最多 n 个数，空间 O(n)，这正是原地置换想省掉的部分。"
            },
            {
              id: "hs-set-scan",
              title: "从小到大查表",
              detail:
                "从 1 开始依次检查：1 在集合中，2 不在，立即停止。顺序很关键，若从 4 开始查就会错过更小的缺口；最多查 n+1 次，每次 O(1)，总时间仍是 O(n)。"
            },
            {
              id: "hs-set-answer",
              title: "答案与空间",
              detail:
                "答案是 2，时间 O(n)，但集合最多存 n 个数，额外空间 O(n)；这正是题目要求继续优化到 O(1) 的原因，也是面试官通常会追问“能不能不用集合”的动机。"
            }
          ]
        },
        {
          id: "mode-binary",
          label: "视角 2：二分答案计数",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="二分答案计数">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">count(≤v) 与 v 比较：n=4 时的计数表</text>
  <g data-hotspot="hs-bs-range" tabindex="0">
    <rect x="60" y="74" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="102" text-anchor="middle" font-size="14" fill="var(--text-primary)">答案区间 [1, 5]：lo=1，hi=5</text>
  </g>
  <g data-hotspot="hs-bs-mid" tabindex="0">
    <rect x="60" y="136" width="290" height="58" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="205" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">mid = 3</text>
    <text x="205" y="180" text-anchor="middle" font-size="12" fill="var(--text-secondary)">先统计 [1,3] 的个数</text>
  </g>
  <g data-hotspot="hs-bs-count" tabindex="0">
    <rect x="370" y="136" width="310" height="58" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="525" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">count(≤3) = 2</text>
    <text x="525" y="180" text-anchor="middle" font-size="12" fill="var(--text-secondary)">值是 1 和 3，2 缺失</text>
  </g>
  <g data-hotspot="hs-bs-rule" tabindex="0">
    <rect x="60" y="216" width="620" height="110" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="244" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 &lt; 3 → 答案 ≤ 3 → hi = 3</text>
    <text x="370" y="268" text-anchor="middle" font-size="12" fill="var(--text-secondary)">继续 mid=2：count(≤2)=1 &lt; 2 → hi=2</text>
    <text x="370" y="292" text-anchor="middle" font-size="12" fill="var(--text-secondary)">mid=1：count(≤1)=1 ≥ 1 → lo=2，收敛到 2</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-bs-range",
              title: "答案区间",
              detail:
                "二分的目标不是数组下标，而是答案本身：lo=1、hi=n+1=5。每轮都保证答案仍在 [lo,hi] 内，所以收敛时 lo 就是答案，这个不变量是整个变式正确性的核心。"
            },
            {
              id: "hs-bs-mid",
              title: "中点 mid",
              detail:
                "mid=(lo+hi)//2。例如 lo=1、hi=5 时 mid=3，它把候选答案分成 [1,3] 与 [4,5] 两半，只需要判断答案在哪一半，而不必逐个候选去试；每次区间至少缩小一半，效率远高于线性扫描。"
            },
            {
              id: "hs-bs-count",
              title: "计数 count",
              detail:
                "count(≤3)=2：数组里落在 [1,3] 的元素是 1 和 3，共 2 个。若 1..3 都出现，count 应该至少是 3，因此 2<3 说明缺口在左半，答案一定不超过 3；反之 count≥mid 则说明左半被填满。"
            },
            {
              id: "hs-bs-rule",
              title: "收缩规则",
              detail:
                "count<mid 时 hi=mid，否则 lo=mid+1。重复值只会让 count 偏小，不会把有缺口的半区误判成满，所以判断是安全的；每轮区间至少缩小一半，最多 O(log n) 轮。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-placement",
      title: "主解法：原地置换把值放回下标",
      kind: "trace",
      visualizerType: "array",
      summary:
        "本场景演示 O(n) 时间、O(1) 空间的循环置换：对每个下标 i，只要 nums[i] 是 1..n 的有效值且目标位置不同，就交换；稳定后扫描第一个不匹配。每一帧显示 i、目标下标 j、交换前后数组与“值→下标”辅助行，并同步高亮 Python 与 JS 代码。",
      presets: [
        {
          label: "常规：3,4,-1,1",
          value: "3,4,-1,1",
          explanation: "3 与 4 依次归位，1 被换到下标 0，最后扫描发现下标 1 是 -1，答案 2。"
        },
        {
          label: "边界：1,2,0,4",
          value: "1,2,0,4",
          explanation: "1、2、4 已归位，0 无效；扫描到下标 2 期望 3 实际 0，答案 3。"
        },
        {
          label: "反直觉：7,8,9,11,12",
          value: "7,8,9,11,12",
          explanation: "全部值都大于 n=5，一个也不归位；扫描下标 0 就发现 1 缺失，答案 1。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：3,4,-1,1",
        placeholder: "例如: 3,4,-1,1",
        example: "3,4,-1,1",
        limits: "1~10 个整数（演示范围 -1000000~1000000）；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def first_missing_positive(nums):
    n = len(nums)
    for i in range(n):
        while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
            j = nums[i] - 1
            nums[i], nums[j] = nums[j], nums[i]
    for i in range(n):
        if nums[i] != i + 1:
            return i + 1
    return n + 1`,
        js: `function firstMissingPositive(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i += 1) {
    while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const j = nums[i] - 1;
      const tmp = nums[i];
      nums[i] = nums[j];
      nums[j] = tmp;
    }
  }
  for (let i = 0; i < n; i += 1) {
    if (nums[i] !== i + 1) return i + 1;
  }
  return n + 1;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：返回第一个缺失的正数。",
          "2": "n 为数组长度，也是候选答案上界。",
          "3": "逐个下标处理。",
          "4": "值必须在 1..n，且目标位置不是同一个值。",
          "5": "目标下标 = 值 - 1。",
          "6": "交换后至少一个值归位。",
          "7": "扫描归位后的数组。",
          "8": "第一个不匹配的位置给出答案。",
          "9": "返回 i+1。",
          "10": "全部匹配则答案是 n+1。"
        },
        js: {
          "1": "函数定义：返回第一个缺失的正数。",
          "2": "n 为数组长度。",
          "3": "逐个下标处理。",
          "4": "范围判断 + 目标位置判断，短路顺序不能换。",
          "5": "目标下标。",
          "6": "暂存当前值。",
          "7": "把目标位置的值换过来。",
          "8": "把暂存值放到目标位置。",
          "11": "扫描归位后的数组。",
          "12": "第一个不匹配就返回 i+1。",
          "14": "全部匹配返回 n+1。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：下标 i 之前的位置已经稳定；有效值 v 最终会落在下标 v-1。",
      quizPromptCount: 2,
      ariaLabel: "原地置换动画舞台：数组行显示 nums，辅助行显示值到下标映射，逐帧展示交换与扫描。"
    },
    {
      id: "scene-contrast-hash",
      title: "对照解法：哈希集合标记",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景用集合记录 1..n 中出现过的值，再从小到大找第一个缺口。每一帧显示当前读取的值、集合大小与扫描候选 v；与主场景相比，它思路直观但多花 O(n) 空间，用来解释“为什么还要原地置换”。",
      presets: [
        {
          label: "常规：3,4,-1,1",
          value: "3,4,-1,1",
          explanation: "集合 {1,3,4}，从 1 查到 2 时缺失，答案 2。"
        },
        {
          label: "边界：1,2,0,4",
          value: "1,2,0,4",
          explanation: "集合 {1,2,4}，3 缺失，答案 3。"
        },
        {
          label: "反直觉：7,8,9,11,12",
          value: "7,8,9,11,12",
          explanation: "所有值都大于 n，集合为空，查 1 就缺失，答案 1。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：1,2,0",
        placeholder: "例如: 1,2,0",
        example: "1,2,0",
        limits: "1~10 个整数（演示范围 -1000000~1000000）；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def first_missing_hash(nums):
    n = len(nums)
    seen = set()
    for x in nums:
        if 1 <= x <= n:
            seen.add(x)
    for v in range(1, n + 2):
        if v not in seen:
            return v
    return n + 1`,
        js: `function firstMissingHash(nums) {
  const n = nums.length;
  const seen = new Set();
  for (const x of nums) {
    if (x >= 1 && x <= n) seen.add(x);
  }
  for (let v = 1; v <= n + 1; v += 1) {
    if (!seen.has(v)) return v;
  }
  return n + 1;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：集合写法。",
          "2": "n 为数组长度。",
          "3": "创建空集合。",
          "4": "遍历每个元素。",
          "5": "只关心 1..n。",
          "6": "加入集合，重复自动去重。",
          "7": "从 1 查到 n+1。",
          "8": "第一个不在集合的值就是答案。",
          "9": "直接返回。",
          "10": "兜底返回 n+1。"
        },
        js: {
          "1": "函数定义：集合写法。",
          "2": "n 为数组长度。",
          "3": "创建 Set。",
          "4": "遍历数组。",
          "5": "只在 1..n 范围内登记。",
          "7": "候选答案从 1 到 n+1。",
          "8": "缺失即返回。",
          "10": "兜底返回 n+1。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：集合只包含 1..n 中出现过的值；1..v-1 都已在集合中。",
      quizPromptCount: 1,
      ariaLabel: "集合对照动画舞台：逐帧显示读取的值、集合大小与候选扫描。"
    },
    {
      id: "scene-variant-binary",
      title: "变式：在答案区间上二分计数",
      kind: "variant",
      visualizerType: "partition-search",
      summary:
        "本场景演示另一种 O(n log n) 思路：在答案区间 [1,n+1] 上二分，统计落在 [1,mid] 的元素个数 count；若 count<mid 则答案在左半，否则在右半。每一帧显示 lo、hi、mid 与 count，并用双序列分割图展示候选答案与计数表。",
      presets: [
        {
          label: "常规：3,4,-1,1",
          value: "3,4,-1,1",
          explanation: "mid=3 时 count=2<3，收缩到 [1,3]；再收缩到 [1,2]、[2,2]，答案 2。"
        },
        {
          label: "边界：1,2,0,4",
          value: "1,2,0,4",
          explanation: "区间逐步收缩，最终 lo=hi=3，答案 3。"
        },
        {
          label: "反直觉：7,8,9,11,12",
          value: "7,8,9,11,12",
          explanation: "所有 count 都是 0，每轮都收缩右边界，最终答案 1。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：3,4,-1,1",
        placeholder: "例如: 3,4,-1,1",
        example: "3,4,-1,1",
        limits: "1~10 个整数（演示范围 -1000000~1000000）；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def first_missing_binary(nums):
    n = len(nums)
    lo, hi = 1, n + 1
    while lo < hi:
        mid = (lo + hi) // 2
        count = 0
        for x in nums:
            if 1 <= x <= mid:
                count += 1
        if count < mid:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        js: `function firstMissingBinary(nums) {
  const n = nums.length;
  let lo = 1;
  let hi = n + 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const x of nums) {
      if (x >= 1 && x <= mid) count += 1;
    }
    if (count < mid) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：二分答案写法。",
          "2": "n 为数组长度。",
          "3": "答案区间闭区间 [1, n+1]。",
          "4": "区间长度大于 1 时继续。",
          "5": "取中点。",
          "6": "计数清零。",
          "7": "遍历数组。",
          "8": "只统计落在 [1, mid] 的元素。",
          "9": "累加个数。",
          "10": "缺口在左半？",
          "11": "收缩右边界。",
          "12": "否则左半已满。",
          "13": "收缩左边界。",
          "14": "区间收敛，返回 lo。"
        },
        js: {
          "1": "函数定义：二分答案写法。",
          "2": "n 为数组长度。",
          "3": "左边界。",
          "4": "右边界。",
          "5": "区间长度大于 1 时继续。",
          "6": "取中点。",
          "7": "计数清零。",
          "8": "遍历数组。",
          "9": "落在 [1,mid] 就累加。",
          "11": "缺口在左半，收缩右边界。",
          "12": "否则收缩左边界。",
          "14": "返回收敛值。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：答案始终在 [lo, hi] 内；count 是落在 [1, mid] 的元素个数。",
      quizPromptCount: 1,
      ariaLabel: "二分变式动画舞台：上排候选答案、下排计数表，分割线随 lo/hi 收缩。"
    }
  ],

  pitfalls: [
    {
      title: "归位条件写成 nums[nums[i]]，下标越界",
      badHtml: "<p>错误做法：目标位置写成 nums[i]，即交换 nums[i] 与 nums[nums[i]]。</p>",
      goodHtml: "<p>正确做法：目标下标是 nums[i]-1，交换 nums[i] 与 nums[nums[i]-1]。</p>",
      badCode: "while (nums[i] >= 1 && nums[i] <= n && nums[nums[i]] !== nums[i]) {\n  const j = nums[i];\n  // 越界风险\n}",
      goodCode: "while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {\n  const j = nums[i] - 1;\n  // 安全交换\n}",
      why: "值 v 对应下标 v-1；当 v=n 时下标 n 已经越界，必须先减 1。"
    },
    {
      title: "缺少“目标位置已相同”的判断，陷入死循环",
      badHtml: "<p>错误做法：只要值在范围内就交换，重复值会在两个位置之间来回换。</p>",
      goodHtml: "<p>正确做法：条件加上 nums[nums[i]-1] !== nums[i]。</p>",
      badCode: "while (nums[i] >= 1 && nums[i] <= n) {\n  swap(i, nums[i] - 1);\n}",
      goodCode: "while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {\n  swap(i, nums[i] - 1);\n}",
      why: "若目标位置已经是同一个值，交换没有进展，while 永远停不下来。"
    },
    {
      title: "用排序后扫描却声称 O(n)",
      badHtml: "<p>错误做法：排序后从 1 开始数，时间复杂度实际是 O(n log n)。</p>",
      goodHtml: "<p>正确做法：原地置换或集合标记，明确说明各自的复杂度。</p>",
      badCode: "nums.sort((a, b) => a - b);\nlet need = 1;\nfor (const x of nums) if (x === need) need += 1;",
      goodCode: "// 原地置换 O(n) 时间 O(1) 空间\n// 或集合标记 O(n) 时间 O(n) 空间",
      why: "排序本身就要 O(n log n)，不能把整体复杂度说成 O(n)。"
    }
  ],

  interview: [
    {
      question: "为什么答案一定在 1..n+1 之间？",
      answer:
        "数组只有 n 个位置。如果 1..n 全部出现，它们恰好占满 n 个位置，下一个候选是 n+1；如果 1..n 有缺失，最小的缺失值一定 ≤ n。所以答案闭区间是 [1, n+1]。",
      followUp: "这个结论在数组包含 0、负数、重复值时还成立吗？"
    },
    {
      question: "原地置换为什么是 O(n) 而不是 O(n²)？",
      answer:
        "虽然外层 for 加内层 while 看起来像两层循环，但每次交换都会让一个值到达最终位置，而一个位置一旦正确就不会再被换走；总交换次数不超过 n，所以均摊到每个元素是 O(1)。",
      followUp: "如果数组里有大量重复值，交换次数会变多吗？"
    },
    {
      question: "二分计数写法的时间复杂度是多少？",
      answer:
        "二分区间长度是 n+1，最多 O(log n) 轮；每轮遍历数组统计 count，O(n)。总共 O(n log n) 时间、O(1) 额外空间。它比原地置换慢，但不容易写下标错误，适合作为保底方案。",
      followUp: "为什么 count<mid 就能断定答案在左半？"
    }
  ],

  quiz: [
    {
      question: "值 v（1≤v≤n）应该放在哪个下标？",
      options: ["v-1", "v", "n-v"],
      answerIndex: 0,
      explanation: "下标从 0 开始，值 1 放 0，值 v 放 v-1。"
    },
    {
      question: "while 条件中为什么必须有 nums[nums[i]-1] != nums[i]？",
      options: ["防止重复值导致无限交换", "为了节省空间", "为了让数组有序"],
      answerIndex: 0,
      explanation: "目标位置已经是同一个值时交换没有进展。"
    },
    {
      question: "数组恰好包含 1..n 时答案是什么？",
      options: ["n+1", "1", "n"],
      answerIndex: 0,
      explanation: "1..n 全部出现，第一个缺失的正数就是 n+1。"
    },
    {
      question: "集合写法与原地置换写法的额外空间分别是？",
      options: ["O(n) 与 O(1)", "O(1) 与 O(n)", "都是 O(n)"],
      answerIndex: 0,
      explanation: "集合最多存 n 个数；原地置换只用了几个变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0287", reason: "寻找重复数同样把“值”当作下标线索，用隐式链表或二分计数定位答案。" },
    { id: "lc0238", reason: "另一道强调低额外空间的数组题，用前后缀分解避免额外数组。" },
    { id: "lc0073", reason: "矩阵置零也用首行首列做标记，体现“把输入本身当辅助空间”的思路。" }
  ],

  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"]
};

export default PROBLEM_DATA;
