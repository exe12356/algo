/* ==========================================================================
   lc0153.js — LeetCode Hot 100 内容模块（寻找旋转排序数组中的最小值）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：nums[mid] 与 nums[hi] 比较；对照：含重复元素的收缩处理
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NUMS = 16;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "4,5,6,7,0,1,2" 或 { nums: [...] }。
 * 空串、非法字符、超长、非旋转有序都返回温和中文错误，绝不抛异常。
 */
function parseLc0153Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入旋转有序数组，例如：4,5,6,7,0,1,2" };
    }
    let nums = null;
    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.nums)) {
        return { ok: false, error: "对象输入需要 nums 数组，例如 { nums: [4,5,6,7,0,1,2] }。" };
      }
      nums = raw.nums.slice();
    } else if (Array.isArray(raw)) {
      nums = raw.slice();
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“旋转有序数组”书写，例如：4,5,6,7,0,1,2" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长：数组最多 ${MAX_NUMS} 个整数，请精简后再试。` };
      }
      const chunks = text.replace(/，/g, ",").split(",");
      nums = [];
      for (const chunk of chunks) {
        const token = chunk.trim();
        if (token === "") {
          return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个整数写完整。" };
        }
        if (!/^-?\d+$/.test(token)) {
          return { ok: false, error: `“${token}” 不是合法整数，请用逗号分隔整数。` };
        }
        nums.push(Number(token));
      }
    }

    if (!Array.isArray(nums) || nums.length === 0) {
      return { ok: false, error: "数组为空，请至少输入 1 个整数。" };
    }
    if (nums.length > MAX_NUMS) {
      return { ok: false, error: `数组长度 ${nums.length} 超过演示上限 ${MAX_NUMS}。` };
    }
    for (let i = 0; i < nums.length; i += 1) {
      if (!Number.isInteger(nums[i]) || nums[i] < MIN_VALUE || nums[i] > MAX_VALUE) {
        return { ok: false, error: `元素 ${nums[i]} 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
      }
    }
    let descents = 0;
    for (let i = 1; i < nums.length; i += 1) {
      if (nums[i] < nums[i - 1]) descents += 1;
    }
    if (descents > 1) {
      return { ok: false, error: "数组不是旋转有序：最多只允许出现一处下降，例如 4,5,6,7,0,1,2。" };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“旋转有序数组”书写。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** array 载荷：搜索区间外变灰，mid 与 hi 高亮，答案位置单独标出。 */
function arrayVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const clampIndex = (value) => Math.max(0, Math.min(n - 1, value));
  const items = nums.map((value, index) => {
    let state = "idle";
    if (Number.isInteger(o.lo) && Number.isInteger(o.hi) && (index < o.lo || index > o.hi)) state = "done";
    if (o.mid === index) state = "swap";
    if (o.hi === index && o.markHi) state = "active";
    if (o.answer === index && o.showAnswer) state = "active";
    return { value: String(value), state, label: `i=${index}` };
  });
  const pointers = [];
  if (Number.isInteger(o.lo)) pointers.push({ name: "lo", index: clampIndex(o.lo), color: "a" });
  if (Number.isInteger(o.hi)) pointers.push({ name: "hi", index: clampIndex(o.hi), color: "b" });
  if (Number.isInteger(o.mid)) pointers.push({ name: "mid", index: clampIndex(o.mid), color: "c" });
  const auxRows = [];
  if (Number.isInteger(o.lo) && Number.isInteger(o.hi)) {
    auxRows.push({ title: "区间", items: [`lo=${o.lo}，hi=${o.hi}，长度 ${Math.max(0, o.hi - o.lo + 1)}`] });
  }
  if (Number.isInteger(o.mid)) {
    auxRows.push({ title: "比较", items: [`nums[${o.mid}]=${nums[o.mid]} vs nums[${o.hi}]=${nums[o.hi]}`] });
  }
  if (o.answer !== undefined && o.showAnswer) {
    auxRows.push({ title: "最小值", items: [`下标 ${o.answer}，值 ${nums[o.answer]}`] });
  }
  return { type: "array", items, pointers, auxRows };
}

/** line-chart 载荷：折线直观显示“先升后降再升”的旋转形态。 */
function chartVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const points = nums.map((value, index) => {
    let state = "idle";
    if (Number.isInteger(o.lo) && Number.isInteger(o.hi) && index >= o.lo && index <= o.hi) state = "done";
    if (index === o.mid) state = "swap";
    if (index === o.hi) state = "active";
    if (index === o.answer) state = "error";
    return { x: index, value, label: `a[${index}]`, state, role: index === o.answer ? "min" : "" };
  });
  const segments = [];
  if (Number.isInteger(o.answer)) {
    segments.push({ start: 0, end: o.answer, label: `左侧大值段`, state: "done" });
    if (o.answer < n - 1) segments.push({ start: o.answer, end: n - 1, label: `右侧升序段`, state: "active" });
  }
  const annotations = [];
  if (Number.isInteger(o.answer)) annotations.push({ pointIndex: o.answer, text: `最小值 ${nums[o.answer]} @ ${o.answer}`, state: "error" });
  if (Number.isInteger(o.mid)) annotations.push({ pointIndex: o.mid, text: `mid=${o.mid}`, state: "swap" });
  return {
    type: "line-chart",
    points,
    series: [{ name: "nums", values: nums.slice(), colorToken: "accent" }],
    segments,
    annotations,
    axis: { xLabel: "下标", yLabel: "元素值" }
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  let lo = 0;
  let hi = n - 1;
  let mid = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：数组长度 n=${n}`,
    description: `数组 [${nums.join(", ")}] 是旋转有序的，最小值一定藏在断点处；搜索区间先取整个数组 [0, ${hi}]，目标是让 lo 与 hi 最终相遇在最小值下标。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "lo", value: "0", changed: true },
      { name: "hi", value: String(hi), changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi }),
    invariant: "不变量：最小值始终在 [lo, hi] 内。"
  });

  push({
    title: "旋转结构：唯一的下降点就是最小值",
    description: `从左往右看，数组最多下降一次；下降后的第一个元素就是全局最小值。n=${n} 时我们不用扫描，而是用 nums[mid] 与 nums[hi] 的大小关系判断断点在哪一半。`,
    codeLines: { py: [5], js: [6] },
    variables: [{ name: "比较对象", value: "nums[mid] 与 nums[hi]", changed: true }],
    visual: arrayVisual(nums, { lo, hi }),
    invariant: "不变量：断点两侧各自升序。"
  });

  while (lo < hi) {
    mid = Math.floor((lo + hi) / 2);
    push({
      title: `lo=${lo} < hi=${hi}，mid=⌊(${lo}+${hi})/2⌋=${mid}`,
      description: `区间 [${lo}, ${hi}] 还有 ${hi - lo + 1} 个元素；mid=${mid} 处 nums[${mid}]=${nums[mid]}，末尾 nums[${hi}]=${nums[hi]}，两者比较决定收缩方向。`,
      codeLines: { py: [3, 4], js: [4, 5] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, markHi: true }),
      invariant: "不变量：最小值始终在 [lo, hi] 内。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `nums[mid]=${nums[mid]}、nums[hi]=${nums[hi]}；若 nums[mid] > nums[hi]，最小值在哪边？`,
            options: [`右边：lo = mid + 1 = ${mid + 1}`, `左边：hi = mid = ${mid}`, "mid 本身就是最小值"],
            answerIndex: nums[mid] > nums[hi] ? 0 : 1,
            explanation:
              nums[mid] > nums[hi]
                ? `mid 处的值比末尾还大，说明 mid 还在断点左侧的大值段，最小值只能在 mid 右边。`
                : `mid 处的值不大于末尾，说明 mid 到 hi 是升序尾段，最小值在 mid 或它左边。`
          }
    });
    quizPlaced = true;

    if (nums[mid] > nums[hi]) {
      push({
        title: `nums[${mid}]=${nums[mid]} > nums[${hi}]=${nums[hi]}：lo = ${mid + 1}`,
        description: `mid=${mid} 位于断点左侧的大值段，它和它左边的元素都不可能是最小值；lo 从 ${lo} 跳到 ${mid + 1}。`,
        codeLines: { py: [5, 6], js: [6, 7] },
        variables: [{ name: "lo", value: `${lo} → ${mid + 1}`, changed: true }],
        visual: arrayVisual(nums, { lo: mid + 1, hi, mid, markHi: true }),
        invariant: "不变量：新的 [lo, hi] 仍然包含最小值。",
        why: `若保留 ${mid}，它比末尾大，后面一定还有更小的元素。`
      });
      lo = mid + 1;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} ≤ nums[${hi}]=${nums[hi]}：hi = ${mid}`,
        description: `从 mid 到 hi 是升序尾段，最小值只可能出现在 mid 或它左边；因为 mid 自己可能就是最小值，hi 只能收缩到 ${mid}，不能写 mid-1。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [{ name: "hi", value: `${hi} → ${mid}`, changed: true }],
        visual: arrayVisual(nums, { lo, hi: mid, mid, markHi: true }),
        invariant: "不变量：新的 [lo, hi] 仍然包含最小值。",
        why: `mid=${mid} 处的值可能就是答案，丢掉它会让区间不再包含最小值。`
      });
      hi = mid;
    }
  }

  push({
    title: `相遇：lo=hi=${lo}，返回 ${lo}`,
    description: `区间收缩到单个下标 ${lo}，nums[${lo}]=${nums[lo]} 就是整个数组的最小值；它左边都不小于它，右边也不小于它。`,
    codeLines: { py: [9], js: [11] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "最小值", value: String(nums[lo]), changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, answer: lo, showAnswer: true }),
    invariant: "终止：lo 与 hi 重合，且区间始终包含最小值，所以它就是答案。"
  });

  push({
    title: `逐值核对：${nums[lo]} 确实最小`,
    description: `与邻居比较：${lo > 0 ? `左侧 nums[${lo - 1}]=${nums[lo - 1]}` : "左侧没有元素"}，${lo < n - 1 ? `右侧 nums[${lo + 1}]=${nums[lo + 1]}` : "右侧没有元素"}；两侧都不小于 ${nums[lo]}，验证通过。`,
    codeLines: { py: [9], js: [11] },
    variables: [
      { name: "左邻", value: lo > 0 ? String(nums[lo - 1]) : "无", changed: false },
      { name: "右邻", value: lo < n - 1 ? String(nums[lo + 1]) : "无", changed: false }
    ],
    visual: arrayVisual(nums, { lo, hi, answer: lo, showAnswer: true }),
    invariant: "验证：最小值与邻居的大小关系成立。"
  });

  push({
    title: "与线性扫描对比",
    description: `线性扫描要比较 ${n} 个元素才能确定最小值；二分每轮砍半，最多 ⌈log2(${n})⌉ 轮。n=${n} 时差距还小，n 很大时差距会非常明显。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "线性最坏", value: String(n), changed: false },
      { name: "二分最坏", value: String(Math.max(1, Math.ceil(Math.log2(Math.max(2, n))))), changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, answer: lo, showAnswer: true }),
    invariant: "同样的答案，不同的访问次数。"
  });

  push({
    title: "复杂度回顾",
    description: `每轮区间长度最多减半，时间 O(log n)；n=${n} 时只用了 lo、hi、mid 三个整数，额外空间 O(1)。最坏与最好（已升序时每轮 hi=mid）都是 O(log n)。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "时间", value: "O(log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: arrayVisual(nums, { lo, hi, answer: lo, showAnswer: true }),
    invariant: "复杂度与旋转次数无关，只与区间减半有关。"
  });

  const reviews = [
    {
      title: "复盘：为什么与 nums[hi] 比而不是 nums[lo]",
      description: `末尾是最右侧的元素：若 nums[mid] 比它大，说明 mid 一定在断点左边；若比它小或相等，说明 mid 到 hi 已升序。与 nums[lo] 比会在数组未旋转时失去方向，n=${n} 时尤其明显。`,
      codeLines: { py: [5], js: [6] },
      variables: [{ name: "比较基准", value: "nums[hi]", changed: false }]
    },
    {
      title: "复盘：hi = mid 而不是 mid - 1",
      description: `mid 自己可能就是最小值，例如 n=${n} 且断点恰好落在 mid；把 hi 收缩到 mid-1 会直接丢掉答案。只有当 nums[mid] 明确更大时，才能把 lo 推到 mid+1。`,
      codeLines: { py: [8], js: [9] },
      variables: [{ name: "hi 更新", value: "hi = mid", changed: false }]
    },
    {
      title: "复盘：循环条件 lo < hi",
      description: `lo 与 hi 相等时只剩一个候选，它必然是最小值，无需再比较；若写成 lo ≤ hi，mid 会与 lo 重合，hi=mid 将不再前进，n=${n} 时可能死循环。`,
      codeLines: { py: [3], js: [4] },
      variables: [{ name: "循环条件", value: "lo < hi", changed: false }]
    },
    {
      title: "复盘：重复元素的影响",
      description: `主解法只比较大小，含重复元素时依然能找到最小值，只是可能停在重复值中的任意一个下标；n=${n} 时若要返回最左位置，需要在 nums[mid] 等于 nums[hi] 时单独处理，这正是对照场景。`,
      codeLines: { py: [5], js: [6] },
      variables: [{ name: "数组长度", value: String(n), changed: false }]
    },
    {
      title: "复盘：为什么返回下标而不是值",
      description: `题目只要求最小元素，但下标更有用：n=${n} 时返回 lo 后还能拿到 nums[lo]，也能顺手得到旋转次数；若返回 nums[lo]，调用方就无法知道断点位置。`,
      codeLines: { py: [9], js: [11] },
      variables: [{ name: "返回值", value: "lo", changed: false }]
    },
    {
      title: "复盘：与搜索旋转数组的联系",
      description: `本题找到的断点，正是 33 题两阶段解法的第一阶段；n=${n} 时先定位最小值，再在两个有序段里查 target，面试里常把两题连着问。`,
      codeLines: { py: [5], js: [6] },
      variables: [{ name: "断点", value: String(lo), changed: false }]
    },
    {
      title: "复盘：最好与最坏",
      description: `最好情况是数组已升序：每轮 nums[mid] < nums[hi]，hi 直接减半，n=${n} 时约 log2(n) 轮；最坏是旋转后仍每轮减半，轮数同阶，只有含重复才会退化。`,
      codeLines: { py: [3], js: [4] },
      variables: [{ name: "轮数上界", value: String(Math.max(1, Math.ceil(Math.log2(Math.max(2, n))))), changed: false }]
    },
    {
      title: "复盘：单元素边界",
      description: `n=1 时 lo=hi=0，循环一次也不执行，直接返回 0；这说明代码不依赖“至少比较一次”，边界情况下也不会访问越界下标。`,
      codeLines: { py: [2, 9], js: [3, 11] },
      variables: [{ name: "数组长度", value: String(n), changed: false }]
    },
    {
      title: "复盘：一图总结",
      description: `把 n=${n} 的数组画成折线：谷底之前都大于末尾，谷底之后都不大于末尾；二分就是不断把“一定不含谷底”的一侧剪掉，直到只剩谷底。`,
      codeLines: { py: [5, 7], js: [6, 8] },
      variables: [{ name: "谷底", value: String(lo), changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: arrayVisual(nums, { lo: Math.max(0, Math.min(lo, n - 1)), hi: Math.max(0, Math.min(hi, n - 1)), answer: lo, showAnswer: true }),
      invariant: "复盘不变量：答案始终在 [lo, hi] 内。"
    });
  }

  return steps;
}

/* ------------------------------ 对照：含重复元素 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  let lo = 0;
  let hi = n - 1;
  let mid = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `含重复元素的版本：初始化 lo=0，hi=${hi}`,
    description: `数组 [${nums.join(", ")}] 可能有重复值。主解法在 nums[mid] 等于 nums[hi] 时无法判断断点方向，这里多一个分支：相等就让 hi 减一，逐步缩小重复区间。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "lo", value: "0", changed: true },
      { name: "hi", value: String(hi), changed: true }
    ],
    visual: chartVisual(nums, { lo, hi }),
    invariant: "不变量：最小值始终在 [lo, hi] 内。"
  });

  while (lo < hi) {
    mid = Math.floor((lo + hi) / 2);
    const cmp = nums[mid] > nums[hi] ? "greater" : nums[mid] < nums[hi] ? "less" : "equal";
    push({
      title: `lo=${lo}，hi=${hi}，mid=${mid}：nums[${mid}]=${nums[mid]}，nums[${hi}]=${nums[hi]}`,
      description: `比较结果 ${cmp === "greater" ? "中间值更大" : cmp === "less" ? "中间值更小" : "两者相等"}：nums[${mid}]=${nums[mid]}，nums[${hi}]=${nums[hi]}；三种情况分别对应去右边、去左边、丢弃一个重复的末尾元素。`,
      codeLines: { py: [3, 4], js: [4, 5] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true },
        { name: "nums[hi]", value: String(nums[hi]), changed: true }
      ],
      visual: chartVisual(nums, { lo, hi, mid }),
      invariant: "不变量：最小值始终在 [lo, hi] 内。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `nums[mid]=${nums[mid]} 与 nums[hi]=${nums[hi]} 相等时，为什么可以执行 hi = hi - 1？`,
            options: ["因为 hi 处的值可由 mid 处的相同值代表", "因为 mid 一定是最小值", "因为数组已经有序"],
            answerIndex: 0,
            explanation: `两者相等时，hi 处的元素至少有一个相同的替身 ${nums[mid]} 在左边；即便 hi 就是最小值，丢掉它也不会丢失最小值本身。`
          }
    });
    quizPlaced = true;

    if (nums[mid] > nums[hi]) {
      push({
        title: `nums[${mid}]=${nums[mid]} > nums[${hi}]=${nums[hi]}：lo = ${mid + 1}`,
        description: `中间值更大，断点在 mid 右边；lo 从 ${lo} 移到 ${mid + 1}，左侧大值段整体舍弃。`,
        codeLines: { py: [5, 6], js: [6, 7] },
        variables: [{ name: "lo", value: `${lo} → ${mid + 1}`, changed: true }],
        visual: chartVisual(nums, { lo: mid + 1, hi, mid }),
        invariant: "不变量：最小值仍在 [lo, hi] 内。"
      });
      lo = mid + 1;
    } else if (nums[mid] < nums[hi]) {
      push({
        title: `nums[${mid}]=${nums[mid]} < nums[${hi}]=${nums[hi]}：hi = ${mid}`,
        description: `中间值更小，mid 到 hi 升序且最小值不在末尾；hi 收缩到 ${mid}，保留 mid 作为候选。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [{ name: "hi", value: `${hi} → ${mid}`, changed: true }],
        visual: chartVisual(nums, { lo, hi: mid, mid }),
        invariant: "不变量：最小值仍在 [lo, hi] 内。"
      });
      hi = mid;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} = nums[${hi}]=${nums[hi]}：hi = ${hi - 1}`,
        description: `首尾候选值相等，无法判断断点在哪边；但 hi 处的值在 mid 处有一份相同的，丢掉 hi 不会丢掉最小值，于是 hi 从 ${hi} 减到 ${hi - 1}。`,
        codeLines: { py: [9, 10], js: [10, 11] },
        variables: [{ name: "hi", value: `${hi} → ${hi - 1}`, changed: true }],
        visual: chartVisual(nums, { lo, hi: hi - 1, mid }),
        invariant: "不变量：最小值仍在 [lo, hi] 内（可能少了一个重复值）。"
      });
      hi -= 1;
    }
  }

  push({
    title: `相遇：lo=hi=${lo}，最小值 ${nums[lo]}`,
    description: `重复区间被逐个丢弃后，lo 与 hi 在 ${lo} 相遇，nums[${lo}]=${nums[lo]} 就是最小值；与主解法结果相同，但含重复时最坏可能退化为 O(n)。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "最小值", value: String(nums[lo]), changed: true }
    ],
    visual: chartVisual(nums, { lo, hi, answer: lo }),
    invariant: "终止：区间只剩一个候选，它就是最小值。"
  });

  push({
    title: "复杂度对比：平均对数，最坏线性",
    description: `无重复时每轮严格减半，是 O(log n)；全是相同元素时每一轮只丢掉一个 hi，n=${n} 就要走 ${Math.max(0, n - 1)} 轮，最坏 O(n)。空间始终 O(1)。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "平均时间", value: "O(log n)", changed: false },
      { name: "最坏时间", value: "O(n)", changed: true }
    ],
    visual: chartVisual(nums, { lo, hi, answer: lo }),
    invariant: "重复元素是二分退化的主要原因。"
  });

  const reviews = [
    {
      title: "复盘：相等分支为什么只减 hi",
      description: `mid 与 hi 的值相等时，hi 处不是唯一的最小值候选；保留 mid、丢掉 hi 不会改变最小值。反过来若减 lo，可能把唯一的最小值丢掉。n=${n} 时这个方向必须记牢。`,
      codeLines: { py: [10], js: [11] },
      variables: [{ name: "收缩方向", value: "hi = hi - 1", changed: false }]
    },
    {
      title: "复盘：与无重复版本的关系",
      description: `把相等分支去掉，代码就退化为 nums[mid] > nums[hi] 的两分支版本；无重复时两者不会相等，所以主解法更短。含重复时保留相等分支才能保证正确，n=${n} 的规模下差别最直观。`,
      codeLines: { py: [5, 7, 9], js: [6, 8, 10] },
      variables: [{ name: "数组长度", value: String(n), changed: false }]
    },
    {
      title: "复盘：最坏情况的构造",
      description: `构造形如 2,2,2,0,2,2 的数组：每次 mid 与 hi 都相等，只能一步步丢弃末尾，n=${n} 时接近线性；这也是面试官常问“能否做到稳定 O(log n)”的原因。`,
      codeLines: { py: [9], js: [10] },
      variables: [{ name: "最坏输入", value: "大量重复值", changed: false }]
    },
    {
      title: "复盘：相等分支的循环终止",
      description: `每次相等都把 hi 减一，hi 严格变小，循环必然终止；n=${n} 时最坏执行 n-1 次，但不会死循环，也不会把 lo 推过 hi。`,
      codeLines: { py: [10], js: [11] },
      variables: [{ name: "hi 变化", value: "严格递减", changed: false }]
    },
    {
      title: "复盘：返回下标的价值",
      description: `返回 lo 而不是具体值，调用方可以继续访问 nums[lo]；n=${n} 时若存在多个相同最小值，返回的是其中某个下标，题目只要求值，所以完全够用。`,
      codeLines: { py: [11], js: [13] },
      variables: [{ name: "返回值", value: "lo", changed: false }]
    },
    {
      title: "复盘：空间与原地性",
      description: `整个过程只修改 lo、hi 两个整数，没有复制数组；n=${n} 时空间恒为 O(1)，对超长输入也友好。`,
      codeLines: { py: [2], js: [2, 3] },
      variables: [{ name: "额外空间", value: "O(1)", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 8) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: chartVisual(nums, { lo: Math.max(0, lo), hi: Math.max(0, hi), answer: lo }),
      invariant: "复盘不变量：最小值始终在 [lo, hi] 内。"
    });
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0153",
  number: 153,
  order: 67,
  title: "寻找旋转排序数组中的最小值",
  difficulty: "中等",
  categoryId: "binary-search",
  estimatedTime: "30~50 分钟",
  signals: ["找最小值", "mid 与 right 比较", "旋转断点", "含重复处理"],
  tags: ["二分查找", "数组", "最小值"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0153",
  hrefHot: "problem.html?id=lc0153",
  dataFile: "hot100/data/lc0153.js",
  oneLiner: "旋转数组的最小值就是断点：比较 nums[mid] 与 nums[hi]，中间值更大就去右边，否则收缩右边到 mid。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：一个原本升序的数组被旋转了若干位，例如 [0,1,2,4,5,6,7] 变成 [4,5,6,7,0,1,2]；请返回其中最小的元素。数组可能有重复元素，但主解法针对互不相同的常规版本，重复版本放在对照场景里讨论。</p><p>这题不需要 target，也没有“找不到”的情况：最小值一定存在。关键是找到唯一的断点，让 lo 与 hi 在断点上相遇，而不是像普通二分那样中途返回。</p>",
    examples: [
      {
        input: "4,5,6,7,0,1,2",
        output: "0",
        explanation: "断点在下标 4，最小值是 0；每轮比较 nums[mid] 与 nums[hi] 后收缩。"
      },
      {
        input: "1,2,3,4,5",
        output: "1",
        explanation: "没有旋转：每轮 nums[mid] < nums[hi]，hi 一路收缩到 0。"
      },
      {
        input: "2,2,2,0,2,2",
        output: "0",
        explanation: "含重复的边界：相等分支不断丢弃末尾的 2，最终停在 0。"
      }
    ],
    constraints: [
      "1 ≤ nums.length ≤ 16（教学演示上限）：长度越大，二分省下的比较越多。",
      "数组由某个升序数组旋转而来：至多一处下降，断点就是最小值。",
      "元素可能有重复（对照场景）：相等时无法判断方向，需要单独分支，最坏退化到 O(n)。",
      "元素为 -1000~1000 的整数：只比较大小，不涉及浮点误差。",
      "要求 O(log n)（无重复时）：不能线性扫描最小值。"
    ],
    terms: [
      "旋转断点：唯一一次下降发生的位置，等于最小值下标。",
      "升序尾段：从 mid 到 hi 若单调不降，则最小值不在其中（除 mid 自身）。",
      "相遇：lo 与 hi 重合，候选只剩一个，直接返回。",
      "重复退化：相等分支每次只缩小一位，最坏 O(n)。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>旋转数组 + 找最小值 + 要求 O(log n)，立刻想到二分，而且是没有 target 的“找断点”二分。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>始终让最小值留在 [lo, hi]：比较 nums[mid] 与 nums[hi]，中间值更大说明 mid 在断点左侧，去右边；否则右侧是升序尾段，收缩 hi 到 mid。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要 lo、hi、mid 三个下标，不需要额外数组；循环条件是 lo &lt; hi，结束时 lo 就是答案，不要画蛇添足地返回 nums[mid]。</p>"
  ],

  analogyHtml:
    "<p>生活类比：一摞按顺序排好的卡片被切了一刀，下半摞放到了上面。你要找最小的那张卡片，不必一张张翻：拿起中间一张，和整摞最下面那张比一比。</p><ul><li>中间那张更大，说明它还在上半摞，最小的一定在它下面。</li><li>中间那张更小，说明下半摞已经进入升序，最小的一定在中间或更上面。</li><li>最后只剩一张，它就是最小的。</li></ul><p>配合第 1 张交互图观察折线断点，再切换到第 2 张图看“mid 与 right 比较”的两种结果。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 线性扫描</div><div class=\"compare-body\"><ul><li>从头到尾比较，记录最小值。</li><li>时间 O(n)，旋转结构没有利用。</li><li>含重复时也要看完整个数组。</li></ul><div class=\"compare-highlight\">冗余来源：断点把数组分成两段升序，线性扫描却逐个比较。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 断点二分</div><div class=\"compare-body\"><ul><li>比较 nums[mid] 与 nums[hi]，每轮排除一半。</li><li>时间 O(log n)（无重复），空间 O(1)。</li><li>相遇点就是最小值下标。</li></ul><div class=\"compare-highlight\">优化依据：升序尾段的最小值一定不在末尾，可以整段收缩。</div></div></div>",

  insightHtml:
    "<p>状态定义：[lo, hi] 是“最小值可能存在的下标区间”。转移：mid=⌊(lo+hi)/2⌋；若 nums[mid] &gt; nums[hi]，说明 mid 位于断点左侧的大值段，最小值在 mid 右边，令 lo=mid+1；否则 mid 到 hi 是升序尾段，最小值在 mid 或它左边，令 hi=mid。</p><p>为什么正确：断点把数组分成两段升序，右段的最小值就是全局最小值。nums[mid] 与 nums[hi] 的大小关系正好告诉我们 mid 是否已经进入右段。</p>",

  proofHtml:
    "<p>初始化：lo=0、hi=n-1，整个数组都在区间内，最小值一定在其中。</p><p>保持：若 nums[mid] &gt; nums[hi]，mid 及其左侧的值都大于末尾，不可能是全局最小值，lo 移到 mid+1 不丢答案；否则 mid 到 hi 升序，最小值不会在 mid 右侧（右段的最小值就是 mid 处的值），hi 收缩到 mid 仍保留答案。</p><p>终止：每轮区间长度至少减一，最终 lo=hi；由不变量，这个下标就是最小值。返回 nums[lo] 或 lo 都正确。</p>",

  walkthroughHtml:
    "<ol><li>nums=[4,5,6,7,0,1,2]：lo=0、hi=6、mid=3，nums[3]=7 &gt; nums[6]=2，lo=4。</li><li>lo=4、hi=6、mid=5，nums[5]=1 ≤ nums[6]=2，hi=5。</li><li>lo=4、hi=5、mid=4，nums[4]=0 ≤ nums[5]=1，hi=4。</li><li>lo=hi=4，返回 nums[4]=0。</li><li>已升序 [1,2,3]：mid=1 时 2 ≤ 3 → hi=1；mid=0 时 1 ≤ 2 → hi=0；返回 1。</li><li>重复 [2,2,2,0,2,2]：前几轮 mid 与 hi 都相等，hi 逐个减到 3；随后 nums[mid]=2 &gt; nums[3]=0，lo 右移；最终停在 0。</li><li>单元素 [7]：lo=hi=0，循环不执行，直接返回 7。</li></ol>",

  complexity: {
    time: "O(log n)（无重复）；含重复最坏 O(n)",
    space: "O(1)",
    best: "O(log n)：每轮严格减半",
    worst: "O(n)：大量重复且每次只能丢弃一个元素",
    amortized: "不适用：没有均摊结构",
    reason: "每轮只做一次比较和常数次下标运算；无重复时区间减半，含重复时相等分支每次只缩小一位。额外空间只有三个整数。",
    prerequisites: ["旋转有序（至多一处下降）", "断点不变量", "重复元素的相等分支"],
    signals: ["旋转数组", "找最小值", "mid 与 right 比较"]
  },

  figures: [
    {
      id: "fig-153-line",
      title: "旋转折线：断点就是谷底",
      instruction: "点击热点查看升序段、断点与末尾的关系；切换视角看 nums[mid] 与 nums[hi] 的两种比较结果；拖动滑杆对比线性扫描与二分。",
      caption: "以 nums=[4,5,6,7,0,1,2] 为例：折线先升后降再升，谷底 0 在下标 4。",
      svgModes: [
        {
          id: "valley",
          label: "折线视角：先升后降再升",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="旋转数组折线">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [4, 5, 6, 7, 0, 1, 2]：唯一谷底在下标 4</text>
<polyline points="70,100 170,92 270,84 370,76 470,250 570,242 670,234" fill="none" stroke="var(--algo-window-stroke)" stroke-width="2.5"/>
<circle cx="70" cy="100" r="6" fill="var(--algo-done-border)"/>
<circle cx="170" cy="92" r="6" fill="var(--algo-done-border)"/>
<circle cx="270" cy="84" r="6" fill="var(--algo-done-border)"/>
<circle cx="370" cy="76" r="6" fill="var(--algo-done-border)"/>
<circle cx="470" cy="250" r="8" fill="var(--algo-error-border)"/>
<circle cx="570" cy="242" r="6" fill="var(--algo-active-border)"/>
<circle cx="670" cy="234" r="6" fill="var(--algo-active-border)"/>
<text x="70" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4</text>
<text x="170" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">5</text>
<text x="270" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">6</text>
<text x="370" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">7</text>
<text x="470" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">0 · 谷底</text>
<text x="570" y="268" text-anchor="middle" font-size="11" fill="var(--text-secondary)">1</text>
<text x="670" y="260" text-anchor="middle" font-size="11" fill="var(--text-secondary)">2</text>
<g class="diagram-hotspot" data-hotspot="left-run" tabindex="0" role="button">
<rect x="40" y="290" width="220" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="150" y="317" text-anchor="middle" font-size="11" fill="var(--text-primary)">左段 4→5→6→7 升序</text>
</g>
<g class="diagram-hotspot" data-hotspot="valley-pt" tabindex="0" role="button">
<rect x="270" y="290" width="220" height="46" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="317" text-anchor="middle" font-size="11" fill="var(--text-primary)">谷底 0：断点与最小值</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-run" tabindex="0" role="button">
<rect x="500" y="290" width="220" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="610" y="317" text-anchor="middle" font-size="11" fill="var(--text-primary)">右段 0→1→2 升序</text>
</g>
<g class="diagram-hotspot" data-hotspot="last-cmp" tabindex="0" role="button">
<rect x="40" y="166" width="680" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="188" text-anchor="middle" font-size="12" fill="var(--text-primary)">末尾 nums[hi]=2 是右段最大值，拿它当参照最稳</text>
<text x="380" y="206" text-anchor="middle" font-size="10" fill="var(--text-secondary)">mid 在左段时 nums[mid] &gt; 2；mid 进入右段时 nums[mid] ≤ 2</text>
</g>
</svg>`,
          hotspots: [
            { id: "left-run", title: "左段升序", detail: "下标 0~3 是 4、5、6、7，属于旋转前的大值段；这一段的任何元素都大于右段，所以只要确认 mid 还在这里，就能整段排除。", relatedFrame: "trace" },
            { id: "valley-pt", title: "谷底即断点", detail: "0 是唯一一次下降之后的元素，也是整个数组的最小值；找最小值、找断点、找旋转次数，本质都是定位这一个下标。", relatedFrame: "trace" },
            { id: "right-run", title: "右段升序", detail: "下标 4~6 是 0、1、2，是旋转后接到前面的小值段；它的最小值就是全局最小值，所以一旦 mid 进入右段，答案不可能在 mid 右侧。", relatedFrame: "trace" },
            { id: "last-cmp", title: "为什么拿末尾做参照", detail: "末尾是右段的最大值：mid 在左段时必然大于它，mid 在右段时必然不大于它。与末尾比较能把“是否已进入右段”变成一次大小判断。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "compare",
          label: "比较视角：mid 与 hi 的两种结果",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="mid 与 hi 比较">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">while lo &lt; hi：比较 nums[mid] 与 nums[hi]</text>
<g class="diagram-hotspot" data-hotspot="greater" tabindex="0" role="button">
<rect x="40" y="70" width="330" height="96" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] &gt; nums[hi]</text>
<text x="205" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">mid 在断点左侧</text>
<text x="205" y="142" text-anchor="middle" font-size="11" fill="var(--text-secondary)">lo = mid + 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="smaller" tabindex="0" role="button">
<rect x="390" y="70" width="330" height="96" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] ≤ nums[hi]</text>
<text x="555" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">mid 已在右段或末尾</text>
<text x="555" y="142" text-anchor="middle" font-size="11" fill="var(--text-secondary)">hi = mid（保留 mid）</text>
</g>
<g class="diagram-hotspot" data-hotspot="equal" tabindex="0" role="button">
<rect x="40" y="184" width="680" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="208" text-anchor="middle" font-size="12" fill="var(--text-primary)">相等 nums[mid] === nums[hi]：方向不明</text>
<text x="380" y="228" text-anchor="middle" font-size="10" fill="var(--text-secondary)">含重复时追加分支 hi = hi - 1，最坏退化为 O(n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="meet" tabindex="0" role="button">
<rect x="40" y="262" width="680" height="58" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">lo === hi 时停止，返回 nums[lo]</text>
<text x="380" y="304" text-anchor="middle" font-size="10" fill="var(--text-secondary)">没有 target，也就不存在“找不到”的分支</text>
</g>
</svg>`,
          hotspots: [
            { id: "greater", title: "中间值更大：去右边", detail: "中间值比末尾大，说明 mid 还停在大值段里；大值段不可能含有全局最小值，所以左指针直接跳到 mid 加一，把 mid 和它左侧的元素全部排除。", relatedFrame: "trace" },
            { id: "smaller", title: "中间值不更大：保留 mid", detail: "中间值不大于末尾时，从 mid 到 hi 是单调不降的尾段，最小值只能在 mid 或它的左侧；右指针收缩到 mid 而不是 mid 减一，因为 mid 自己可能就是最小值。", relatedFrame: "trace" },
            { id: "equal", title: "相等：重复元素的分支", detail: "含重复元素时可能相等，此时无法判断断点在左还是右；安全的做法是丢弃 hi 一个元素，因为 mid 处有相同值。最坏情况下每轮只减少一个元素。", relatedFrame: "contrast" },
            { id: "meet", title: "相遇即答案", detail: "循环条件是 lo < hi，两者相等时区间只剩一个候选，它一定是最小值；返回下标或值都可以，不需要再比较任何元素。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "线性扫描：比较 7 个元素",
        afterLabel: "二分：最多 3 轮",
        sliderLabel: "对比滑杆：拖动查看两种找最小值方式的比较次数",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"线性扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">线性扫描：7 个元素全部看一遍</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">4 → 5 → 6 → 7 → 0，记录最小值 0</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(n)，没有利用旋转结构</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">二分：3 轮锁定断点</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">mid=3(7&gt;2) → mid=5(1≤2) → mid=4(0≤1)</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log n)，每轮砍半</text></svg>"
      }
    },
    {
      id: "fig-153-dup",
      title: "重复元素：相等时为什么只丢 hi",
      instruction: "切换“无重复 / 含重复”视角，点击热点理解相等分支的取舍；对比两种写法在最坏输入上的表现。",
      caption: "以 nums=[2,2,2,0,2,2] 为例：相等时丢弃末尾，直到能判断方向。",
      svgModes: [
        {
          id: "no-dup",
          label: "无重复：两分支足够",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="无重复两分支">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">无重复：nums[mid] 与 nums[hi] 不可能相等</text>
<g class="diagram-hotspot" data-hotspot="branch-gt" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">if nums[mid] &gt; nums[hi]：lo = mid + 1</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">mid 在大值段，最小值一定在右侧</text>
</g>
<g class="diagram-hotspot" data-hotspot="branch-le" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">else：hi = mid</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">mid 进入右段，最小值不在 mid 右侧</text>
</g>
<g class="diagram-hotspot" data-hotspot="log-time" tabindex="0" role="button">
<rect x="40" y="212" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">每轮区间至少减半：稳定 O(log n)</text>
<text x="380" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">n 越大优势越明显，代码也最短</text>
</g>
<g class="diagram-hotspot" data-hotspot="when-dup" tabindex="0" role="button">
<rect x="40" y="282" width="680" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="309" text-anchor="middle" font-size="11" fill="var(--text-secondary)">一旦有重复，else 分支可能既包含相等又包含更小，方向判断失效</text>
</g>
</svg>`,
          hotspots: [
            { id: "branch-gt", title: "严格更大：去右边", detail: "中间值严格大于末尾，说明 mid 必然还留在大值段里；此时左指针跳到 mid 加一是安全且高效的，因为没有相等的情况需要犹豫。", relatedFrame: "trace" },
            { id: "branch-le", title: "否则：收缩 hi 到 mid", detail: "无重复时“否则”等价于严格更小，说明 mid 已经进入右段；右指针收缩到 mid 并保留 mid 作为候选，区间长度至少减半。", relatedFrame: "trace" },
            { id: "log-time", title: "稳定对数时间", detail: "两分支都让区间至少减半，所以无论输入怎么旋转，最多对数轮；这就是无重复版本可以承诺 O(log n) 的原因。", relatedFrame: "trace" },
            { id: "when-dup", title: "重复元素的麻烦", detail: "一旦数组含重复，nums[mid] 可能等于 nums[hi]；“否则”分支里混入相等情况，既不能证明去右边，也不能证明去左边，方向判断失效。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "with-dup",
          label: "含重复：相等时丢弃 hi",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="含重复三分支">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">含重复：nums=[2,2,2,0,2,2]，hi 逐个丢弃末尾</text>
<g class="diagram-hotspot" data-hotspot="dup-gt" tabindex="0" role="button">
<rect x="40" y="70" width="220" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="150" y="96" text-anchor="middle" font-size="11" fill="var(--text-primary)">nums[mid] &gt; nums[hi]</text>
<text x="150" y="118" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = mid + 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="dup-lt" tabindex="0" role="button">
<rect x="270" y="70" width="220" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-primary)">nums[mid] &lt; nums[hi]</text>
<text x="380" y="118" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi = mid</text>
</g>
<g class="diagram-hotspot" data-hotspot="dup-eq" tabindex="0" role="button">
<rect x="500" y="70" width="220" height="72" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="610" y="96" text-anchor="middle" font-size="11" fill="var(--text-primary)">nums[mid] === nums[hi]</text>
<text x="610" y="118" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi = hi - 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="dup-worst" tabindex="0" role="button">
<rect x="40" y="168" width="680" height="76" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="194" text-anchor="middle" font-size="12" fill="var(--text-primary)">最坏：全相同 [2,2,2,2,2,2]，每轮只丢一个末尾</text>
<text x="380" y="216" text-anchor="middle" font-size="10" fill="var(--text-secondary)">6 个元素要走 5 轮，复杂度退化为 O(n)</text>
<text x="380" y="232" text-anchor="middle" font-size="10" fill="var(--text-secondary)">但空间仍是 O(1)，正确性不受影响</text>
</g>
<g class="diagram-hotspot" data-hotspot="dup-safe" tabindex="0" role="button">
<rect x="40" y="264" width="680" height="58" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-primary)">为什么安全：hi 处的值在 mid 处有一份相同的</text>
<text x="380" y="306" text-anchor="middle" font-size="10" fill="var(--text-secondary)">丢掉 hi 不会丢掉最小值本身，最多丢掉一个重复下标</text>
</g>
</svg>`,
          hotspots: [
            { id: "dup-gt", title: "更大：仍然去右边", detail: "中间值更大时断点在右侧的结论与无重复版本完全一致；重复元素只影响相等的情况，不影响严格大小关系。", relatedFrame: "contrast" },
            { id: "dup-lt", title: "更小：收缩到 mid", detail: "中间值更小时 mid 已经进入右段，最小值在 mid 或它的左侧；右指针收缩到 mid 保留候选，这个道理与无重复版本完全一致。", relatedFrame: "contrast" },
            { id: "dup-eq", title: "相等：丢弃 hi", detail: "相等时无法判断方向，但 hi 处的值在 mid 处有相同的一份；把 hi 减一，最坏只是漏掉一个重复下标，最小值仍然保留在区间里。", relatedFrame: "contrast" },
            { id: "dup-worst", title: "最坏 O(n)", detail: "当数组几乎全是相同值时，每轮只能把 hi 减一，区间长度线性减少；n 个元素要走 n-1 轮，这是重复版本无法回避的代价。", relatedFrame: "contrast" },
            { id: "dup-safe", title: "正确性不受影响", detail: "无论丢弃哪一个重复的末尾，区间里始终保留至少一个等于最小值的元素；所以最终相遇点一定是最小值的某个下标，返回值正确。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-min",
      title: "主解法 trace：mid 与 hi 比较找断点",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示无重复版本的二分：每轮计算 mid，比较 nums[mid] 与 nums[hi]，中间值更大就移动 lo，否则收缩 hi。与含重复的对照场景相比，它没有相等分支，每轮严格减半。",
      presets: [
        { label: "常规：旋转 4 位", value: "4,5,6,7,0,1,2", explanation: "常规用例，断点在下标 4，三轮收缩后相遇。" },
        { label: "边界：单元素", value: "7", explanation: "边界用例，循环不执行，直接返回唯一的元素。" },
        { label: "反直觉：没有旋转", value: "1,2,3,4,5", explanation: "反直觉用例，每轮 nums[mid] < nums[hi]，hi 一路收缩到 0。" }
      ],
      inputHint: {
        hint: "输入格式：旋转有序数组（逗号分隔）",
        placeholder: "例如: 4,5,6,7,0,1,2",
        example: "4,5,6,7,0,1,2",
        limits: "数组长度 1~16，至多一处下降；元素为 -1000~1000 的整数；空串、非整数、多处下降都返回 ok:false。"
      },
      parseInput: parseLc0153Input,
      code: {
        py: "def find_min(nums):\n    lo, hi = 0, len(nums) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] > nums[hi]:\n            lo = mid + 1\n        else:\n            hi = mid\n    return lo",
        js: "function findMin(nums) {\n  let lo = 0;\n  let hi = nums.length - 1;\n  while (lo < hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] > nums[hi]) {\n      lo = mid + 1;\n    } else {\n      hi = mid;\n    }\n  }\n  return lo;\n}"
      },
      lineNotes: {
        py: {
          "2": "闭区间初始化：hi 指向最后一个元素。",
          "3": "lo < hi：还剩至少两个候选才需要收缩。",
          "4": "下取整中点。",
          "5": "中间值比末尾大，说明 mid 在大值段。",
          "6": "mid 及其左侧全部排除。",
          "7": "否则 mid 到 hi 升序。",
          "8": "保留 mid，收缩到 mid。",
          "9": "相遇点就是最小值下标。"
        },
        js: {
          "3": "hi = length-1。",
          "4": "循环条件 lo < hi。",
          "5": "Math.floor 取整。",
          "6": "严格大于才去右边。",
          "7": "lo 跳过 mid。",
          "8": "否则保留 mid。",
          "9": "hi 收缩到 mid。",
          "11": "返回下标。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：最小值始终在 [lo, hi] 内；nums[mid] > nums[hi] 时 mid 必在断点左侧。",
      quizPromptCount: 1,
      ariaLabel: "寻找旋转数组最小值动画舞台：数组格子、lo/hi/mid 指针与比较辅助行同步。"
    },
    {
      id: "scene-contrast-dup",
      title: "对照：含重复元素的相等分支",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图演示含重复版本：比较 nums[mid] 与 nums[hi]，严格更大去右边、严格更小收缩 hi、相等则 hi 减一。它与主 trace 的差别只在相等分支，但最坏复杂度会退化到 O(n)。",
      presets: [
        { label: "常规：旋转 4 位", value: "4,5,6,7,0,1,2", explanation: "无重复时不会触发相等分支，结果与主解法一致。" },
        { label: "边界：单元素", value: "2", explanation: "边界用例，循环不执行，直接返回 2。" },
        { label: "反直觉：大量重复", value: "2,2,2,0,2,2", explanation: "反直觉用例，相等分支逐个丢弃末尾，最后停在 0。" }
      ],
      inputHint: {
        hint: "输入格式：旋转有序数组（可含重复元素）",
        placeholder: "例如: 2,2,2,0,2,2",
        example: "2,2,2,0,2,2",
        limits: "数组长度 1~16，至多一处下降；元素为 -1000~1000 的整数；空串、非整数、多处下降都返回 ok:false。"
      },
      parseInput: parseLc0153Input,
      code: {
        py: "def find_min_dup(nums):\n    lo, hi = 0, len(nums) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] > nums[hi]:\n            lo = mid + 1\n        elif nums[mid] < nums[hi]:\n            hi = mid\n        else:\n            hi -= 1\n    return lo",
        js: "function findMinDup(nums) {\n  let lo = 0;\n  let hi = nums.length - 1;\n  while (lo < hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] > nums[hi]) {\n      lo = mid + 1;\n    } else if (nums[mid] < nums[hi]) {\n      hi = mid;\n    } else {\n      hi -= 1;\n    }\n  }\n  return lo;\n}"
      },
      lineNotes: {
        py: {
          "2": "闭区间初始化。",
          "3": "至少两个候选才继续。",
          "4": "中点。",
          "5": "中间值更大：去右边。",
          "6": "lo 跳过 mid。",
          "7": "中间值更小：右段升序。",
          "8": "保留 mid。",
          "9": "相等：方向不明。",
          "10": "丢弃一个重复的末尾。",
          "11": "返回相遇点。"
        },
        js: {
          "3": "hi = length-1。",
          "4": "循环条件。",
          "5": "中点。",
          "6": "更大分支。",
          "7": "lo = mid+1。",
          "8": "更小分支。",
          "9": "hi = mid。",
          "10": "相等分支。",
          "11": "hi 减一。",
          "13": "返回下标。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：最小值始终在 [lo, hi] 内；相等时丢弃 hi 不会丢掉最小值。",
      quizPromptCount: 1,
      ariaLabel: "含重复最小值动画舞台：折线图、区间高亮与相等分支标注同步。"
    }
  ],

  pitfalls: [
    {
      title: "把 hi = mid 写成 hi = mid - 1",
      badHtml: "<p>错误做法：nums[mid] ≤ nums[hi] 时写 hi = mid - 1。</p>",
      goodHtml: "<p>正确做法：保留 mid，写 hi = mid。</p>",
      badCode: "if (nums[mid] > nums[hi]) lo = mid + 1;\nelse hi = mid - 1; // 丢掉候选",
      goodCode: "if (nums[mid] > nums[hi]) lo = mid + 1;\nelse hi = mid;",
      why: "mid 自己可能就是最小值，减一会把它排除；例如 [2,1] 中 mid=0、nums[0]=2 > nums[1]=1 走左边分支没问题，但 [1,2] 中 mid=0、1 ≤ 2，hi=mid-1=-1 直接越界。"
    },
    {
      title: "循环条件写成 lo ≤ hi",
      badHtml: "<p>错误做法：while (lo &lt;= hi) 配合 hi = mid。</p>",
      goodHtml: "<p>正确做法：while (lo &lt; hi)，相遇即答案。</p>",
      badCode: "while (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] > nums[hi]) lo = mid + 1;\n  else hi = mid; // lo=hi 时可能死循环\n}",
      goodCode: "while (lo < hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] > nums[hi]) lo = mid + 1;\n  else hi = mid;\n}",
      why: "lo=hi 时 mid=lo，如果走 else 分支 hi=mid=lo，区间不再变化，循环永远无法结束。"
    },
    {
      title: "含重复时忘记相等分支",
      badHtml: "<p>错误做法：含重复数组仍只用 nums[mid] &gt; nums[hi] 的两分支。</p>",
      goodHtml: "<p>正确做法：追加相等分支 hi -= 1，或使用能处理重复的写法。</p>",
      badCode: "if (nums[mid] > nums[hi]) lo = mid + 1;\nelse hi = mid; // 相等时可能判断错方向",
      goodCode: "if (nums[mid] > nums[hi]) lo = mid + 1;\nelse if (nums[mid] < nums[hi]) hi = mid;\nelse hi -= 1;",
      why: "相等时无法确定断点在左还是右；直接 hi=mid 可能把最小值排除，例如 [2,2,2,0,2] 的某些中间状态。"
    }
  ],

  interview: [
    {
      question: "为什么与 nums[hi] 比较，而不是与 nums[lo] 比较？",
      answer:
        "末尾是右段的最大值，具有明确的方向信息：mid 在左段时必然大于末尾，mid 在右段时必然不大于末尾。若与 nums[lo] 比较，在数组没有旋转时 mid 也大于 lo，会被误判成“去右边”，方向就乱了。",
      followUp: "如果题目改成找最大值，比较方式要怎么调整？"
    },
    {
      question: "含重复元素时复杂度为什么会退化？",
      answer:
        "相等时无法判断方向，只能丢弃一个末尾元素，每轮区间最多减少一；当数组几乎全相同时，需要 n-1 轮，复杂度 O(n)。无重复时每轮至少减半，才是 O(log n)。",
      followUp: "有没有办法在含重复时仍保证 O(log n)？"
    },
    {
      question: "如果数组旋转了 k 次，k 与断点下标是什么关系？",
      answer:
        "k 等于断点下标（按左旋定义），也就是最小值的下标；若按右旋定义，则 k = n - 断点下标。很多变式题要求返回 k，本质就是本题返回 lo 后再做一次换算。",
      followUp: "如何用本题的代码同时统计旋转次数？"
    }
  ],

  quiz: [
    {
      question: "nums=[4,5,6,7,0,1,2] 时，第一轮 mid 与比较结果是？",
      options: ["mid=3，nums[3]=7 > nums[6]=2", "mid=3，nums[3]=7 < nums[6]=2", "mid=4，nums[4]=0 > nums[6]=2"],
      answerIndex: 0,
      explanation: "lo=0、hi=6，mid=3；7 大于末尾的 2，所以 lo=4。"
    },
    {
      question: "nums[mid] ≤ nums[hi] 时应该怎么收缩？",
      options: ["hi = mid", "hi = mid - 1", "lo = mid + 1"],
      answerIndex: 0,
      explanation: "mid 可能是最小值，必须保留，只能收缩到 mid。"
    },
    {
      question: "循环结束时返回什么？",
      options: ["lo（等于 hi）", "mid", "nums[hi] 的下标加一"],
      answerIndex: 0,
      explanation: "相遇点就是最小值下标，mid 只是过程中的探针。"
    },
    {
      question: "含重复元素时最坏时间复杂度是？",
      options: ["O(n)", "O(log n)", "O(n log n)"],
      answerIndex: 0,
      explanation: "相等分支每次只丢弃一个末尾元素，最坏线性。"
    }
  ],

  relatedProblems: [
    { id: "lc0033", reason: "同一旋转结构：本题找断点，那道题在断点两侧做带判断的二分。" },
    { id: "lc0034", reason: "同为二分的边界处理训练：一个处理旋转断点，一个处理重复元素的左右边界。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
