/* ==========================================================================
   lc0035.js — LeetCode Hot 100 内容模块（搜索插入位置）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：闭区间二分 lower_bound；对照：左闭右开模板
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NUMS = 20;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "1,3,5,6 | 5" 或 { nums: [...], target }。
 * 空串、非法字符、超长、未排序都返回温和中文错误，绝不抛异常。
 */
function parseLc0035Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“升序整数数组 | target”，例如：1,3,5,6 | 5" };
    }
    let nums = null;
    let target = null;

    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.nums)) {
        return { ok: false, error: "对象输入需要 nums 数组与 target 整数，例如 { nums: [1,3,5,6], target: 5 }。" };
      }
      nums = raw.nums.slice();
      target = raw.target;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { nums, target } 对象，或使用“1,3,5,6 | 5”字符串格式。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“升序整数数组 | target”书写，例如：1,3,5,6 | 5" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长：数组最多 ${MAX_NUMS} 个整数，请精简后再试。` };
      }
      const pieces = text.split("|");
      if (pieces.length !== 2) {
        return { ok: false, error: "格式错误：请用“|”分隔数组与 target，例如：1,3,5,6 | 5" };
      }
      const numsText = pieces[0].trim();
      const targetText = pieces[1].trim();
      if (numsText === "") {
        return { ok: false, error: "数组部分为空，请至少输入 1 个整数。" };
      }
      if (!/^-?\d+$/.test(targetText)) {
        return { ok: false, error: `target “${targetText}” 不是整数，请只输入一个整数。` };
      }
      const chunks = numsText.replace(/，/g, ",").split(",");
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
      target = Number(targetText);
    }

    if (!Array.isArray(nums) || nums.length === 0) {
      return { ok: false, error: "数组为空，请至少输入 1 个整数。" };
    }
    if (nums.length > MAX_NUMS) {
      return { ok: false, error: `数组长度 ${nums.length} 超过演示上限 ${MAX_NUMS}。` };
    }
    if (!Number.isInteger(target)) {
      return { ok: false, error: "target 必须是整数。" };
    }
    if (target < MIN_VALUE || target > MAX_VALUE) {
      return { ok: false, error: `target 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
    }
    for (let i = 0; i < nums.length; i += 1) {
      if (!Number.isInteger(nums[i]) || nums[i] < MIN_VALUE || nums[i] > MAX_VALUE) {
        return { ok: false, error: `元素 ${nums[i]} 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
      }
      if (i > 0 && nums[i] < nums[i - 1]) {
        return { ok: false, error: `数组必须非递减：nums[${i}]=${nums[i]} 小于 nums[${i - 1}]=${nums[i - 1]}。` };
      }
    }
    return { ok: true, data: { nums, target } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“升序整数数组 | target”书写。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** array 载荷：已淘汰区间变灰，mid 高亮，lo/hi 指针始终夹在合法下标内。 */
function arrayVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const clampIndex = (value) => Math.max(0, Math.min(n - 1, value));
  const items = nums.map((value, index) => {
    let state = "idle";
    if (Number.isInteger(o.lo) && Number.isInteger(o.hi) && (index < o.lo || index > o.hi)) state = "done";
    if (o.mid === index) state = "swap";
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
    auxRows.push({ title: "比较", items: [`nums[${o.mid}]=${nums[o.mid]} vs target=${o.target}`] });
  }
  if (o.answer !== undefined && o.showAnswer) {
    auxRows.push({ title: "答案", items: [`插入位置 = ${o.answer}`] });
  }
  return { type: "array", items, pointers, auxRows };
}

/** partition-search 载荷：左行是 nums，右行是插入位置 0..n，两条分割线夹住答案。 */
function partitionVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const lo = Math.max(0, Math.min(n, Number.isInteger(o.lo) ? o.lo : 0));
  const hi = Math.max(lo, Math.min(n, Number.isInteger(o.hi) ? o.hi : n));
  const mid = Number.isInteger(o.mid) ? Math.max(lo, Math.min(hi - 1, o.mid)) : null;
  const leftSeq = nums.map((value, index) => {
    let state = "idle";
    if (index < lo) state = "done";
    else if (index >= hi) state = "error";
    if (mid !== null && index === mid) state = "swap";
    return { value, label: `a[${index}]`, state };
  });
  const rightSeq = [];
  for (let p = 0; p <= n; p += 1) {
    rightSeq.push({ value: p, label: p === lo ? "答案候选" : "插入位", state: p === lo ? "active" : "idle" });
  }
  const payload = {
    type: "partition-search",
    title: `左闭右开区间 [${lo}, ${hi})，答案候选 ${lo}`,
    leftSeq,
    rightSeq,
    cutLeft: lo,
    cutRight: hi,
    range: { seq: "left", lo: lo === hi ? Math.max(0, lo - 1) : lo, hi: Math.max(0, hi - 1), label: `搜索区间 [${lo}, ${hi})` },
    pointers: [
      { name: "lo", seq: "left", index: Math.min(lo, n - 1), color: "a" },
      { name: "hi", seq: "left", index: Math.max(0, Math.min(n - 1, hi - 1)), color: "b" }
    ],
    formulaText:
      mid === null
        ? `lo=${lo} 与 hi=${hi} 相遇：区间为空，答案就是 ${lo}`
        : `mid=⌊(${lo}+${hi})/2⌋=${mid}，nums[${mid}]=${nums[mid]} vs target=${o.target}`
  };
  if (mid !== null) payload.candidate = { value: nums[mid], label: `mid=${mid}`, seq: "left", index: mid, state: "active" };
  return payload;
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const target = data.target;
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
    title: `初始化：target=${target}，数组长度 n=${n}`,
    description: `要在升序数组 [${nums.join(", ")}] 中找 target=${target} 的插入位置；答案范围是 0~${n}，先不急着搜索，先明确“插入位置”到底指什么。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "n", value: String(n), changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, target }),
    invariant: "答案定义：第一个满足 nums[i] ≥ target 的下标 i；都不满足时答案就是 n。"
  });

  push({
    title: `闭区间开局：lo=0，hi=${n - 1}`,
    description: `闭区间 [${lo}, ${hi}] 表示“答案可能落在的下标范围”；若 target 比所有元素都大，答案 ${n} 不在区间里，但循环结束后 lo 会自然等于 ${n}。`,
    codeLines: { py: [2, 3], js: [3, 4] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "区间", value: `[${lo}, ${hi}]`, changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, target }),
    invariant: "不变量：lo 左侧的元素全部小于 target；hi 右侧的元素全部大于等于 target。"
  });

  while (lo <= hi) {
    push({
      title: `检查 lo=${lo} ≤ hi=${hi}，区间非空`,
      description: `[${lo}, ${hi}] 里还有 ${hi - lo + 1} 个元素；只要区间非空，答案就可能藏在其中，继续收缩。`,
      codeLines: { py: [3], js: [4] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "区间长度", value: String(hi - lo + 1), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, target }),
      invariant: "不变量：答案一定在 [lo, hi + 1] 中（hi+1 是闭区间的右开口）。"
    });

    mid = Math.floor((lo + hi) / 2);
    push({
      title: `取中点 mid=⌊(${lo}+${hi})/2⌋=${mid}`,
      description: `中点把区间分成 [${lo}, ${mid - 1}] 与 [${mid + 1}, ${hi}]：mid=${mid} 正好是比较的支点，nums[${mid}]=${nums[mid]}。`,
      codeLines: { py: [4], js: [5] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, target }),
      invariant: `不变量：mid=${mid} 比较后，至少一半区间可以被安全淘汰。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `nums[${mid}]=${nums[mid]} 与 target=${target} 比较，若 nums[mid] < target，应该移动哪一边？`,
            options: [`lo = mid + 1 = ${mid + 1}`, `hi = mid - 1 = ${mid - 1}`, "两边都不动"],
            answerIndex: 0,
            explanation: `nums[${mid}] 小于 target，说明下标 ${mid} 及其左边都不可能是答案，只保留右半边。`
          }
    });
    quizPlaced = true;

    push({
      title: `比较 nums[${mid}]=${nums[mid]} 与 target=${target}`,
      description:
        nums[mid] < target
          ? `${nums[mid]} < ${target}：mid=${mid} 及其左侧都不可能是答案，因为数组升序，它们最大也只有 ${nums[mid]}。`
          : `${nums[mid]} ≥ ${target}：mid=${mid} 可能是答案，右侧虽然也够大，但答案更可能在左边，需要保留 ${mid} 继续比较。`,
      codeLines: { py: [5], js: [6] },
      variables: [
        { name: "nums[mid]", value: String(nums[mid]), changed: true },
        { name: "target", value: String(target), changed: false },
        { name: "判断", value: nums[mid] < target ? "小于，向右" : "大于等于，向左", changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, target }),
      invariant: `不变量：比较完 mid=${mid} 后，答案范围至少缩小一半。`
    });

    if (nums[mid] < target) {
      push({
        title: `nums[${mid}]=${nums[mid]} < ${target}：淘汰左半`,
        description: `因为数组升序，下标 0~${mid} 的值都不超过 ${nums[mid]}，全部小于 ${target}；答案至少是 ${mid + 1}，所以 lo 从 ${lo} 移到 ${mid + 1}。`,
        codeLines: { py: [5, 6], js: [6, 7] },
        variables: [
          { name: "nums[mid]", value: String(nums[mid]), changed: true },
          { name: "target", value: String(target), changed: false },
          { name: "lo", value: `${lo} → ${mid + 1}`, changed: true }
        ],
        visual: arrayVisual(nums, { lo: mid + 1, hi, mid, target }),
        invariant: `不变量：新的 lo=${mid + 1} 左侧依然全部小于 target。`,
        why: `若保留 ${mid} 或更左的位置，它们都小于 target，不可能是插入点。`
      });
      lo = mid + 1;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} ≥ ${target}：淘汰右半`,
        description: `nums[${mid}] 已经不小于 ${target}，答案可能在 ${mid} 或更左边；所以 hi 从 ${hi} 移到 ${mid - 1}，但 ${mid} 本身仍可能是答案。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [
          { name: "nums[mid]", value: String(nums[mid]), changed: true },
          { name: "target", value: String(target), changed: false },
          { name: "hi", value: `${hi} → ${mid - 1}`, changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi: mid - 1, mid, target }),
        invariant: `不变量：新的 hi=${mid - 1} 右侧依然全部大于等于 target。`,
        why: `${mid} 及右边都可能 ≥ target，不能直接丢掉 ${mid}，所以只把 hi 收缩到 ${mid - 1}。`
      });
      hi = mid - 1;
    }
  }

  push({
    title: `循环结束：lo=${lo} > hi=${hi}`,
    description: `区间已经为空；此时 lo 左边全部小于 ${target}，lo 及其右边全部大于等于 ${target}，所以 lo=${lo} 就是唯一插入位置。`,
    codeLines: { py: [3, 9], js: [4, 12] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "区间长度", value: "0", changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, target, answer: lo, showAnswer: true }),
    invariant: "终止状态：lo 是第一个 nums[i] ≥ target 的下标，或 n。"
  });

  push({
    title: `返回 ${lo}`,
    description: `把 ${target} 插到下标 ${lo}：${
      lo < n ? `前面 ${lo} 个元素都小于 ${target}，nums[${lo}]=${nums[lo]} ≥ ${target}` : `target 比所有 ${n} 个元素都大`
    }，插入后数组仍然有序。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "返回值", value: String(lo), changed: true }
    ],
    visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(lo, n - 1), target, answer: Math.min(lo, n - 1), showAnswer: true }),
    invariant: `答案 ${lo} 同时满足：左邻 < target，右邻 ≥ target。`
  });

  push({
    title: "为什么不是 mid，而是 lo",
    description: `mid 是“当前比较点”，会被不断丢弃；lo 是所有“小于 ${target}”的下标之后的位置，循环结束时恰好停在分界线上。例如本例 target=${target}，最终 lo=${lo}、hi=${hi}，若 target 不存在，最后一次比较仍会把 lo 推到正确插入点。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "lo", value: String(lo), changed: false },
      { name: "hi", value: String(hi), changed: false }
    ],
    visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(lo, n - 1), target, answer: Math.min(lo, n - 1), showAnswer: true }),
    invariant: "总结：二分维护的是“分界线”，不是“命中的元素”。"
  });

  push({
    title: "与线性扫描对比",
    description: `线性扫描最坏要看 ${n} 个元素，二分最多看 ⌈log2(${n}+1)⌉ 个；本例 n=${n}，两种方法都会得到同一个答案 ${lo}，但二分把升序信息用满，元素越多优势越大。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "线性最坏", value: String(n), changed: false },
      { name: "二分最坏", value: String(Math.ceil(Math.log2(n + 1))), changed: true }
    ],
    visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(lo, n - 1), target, answer: Math.min(lo, n - 1), showAnswer: true }),
    invariant: "同样的答案，不同的代价：O(n) 对 O(log n)。"
  });

  push({
    title: "复杂度回顾",
    description: `每轮区间长度从 ${n} 开始减半，最多 ⌈log2(${n}+1)⌉ 轮；时间 O(log n)，额外空间只有 lo、hi、mid 三个变量，是 O(1)。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "时间", value: "O(log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(lo, n - 1), target, answer: Math.min(lo, n - 1), showAnswer: true }),
    invariant: "最好/最坏都是 O(log n)；没有递归，也不复制数组。"
  });

  return steps;
}

/* ------------------------------ 对照：左闭右开 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const target = data.target;
  const n = nums.length;
  const steps = [];
  let lo = 0;
  let hi = n;
  let mid = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `左闭右开初始化：lo=0，hi=${n}`,
    description: `另一种常见模板把区间写成 [lo, hi)：hi 是“开区间右端”，可以直接等于 n=${n}；答案候选始终是 lo。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true }
    ],
    visual: partitionVisual(nums, { lo, hi, target }),
    invariant: "不变量：答案 ∈ [lo, hi]，且 nums[lo-1] < target ≤ nums[hi]。"
  });

  while (lo < hi) {
    push({
      title: `检查 lo=${lo} < hi=${hi}`,
      description: `区间 [${lo}, ${hi}) 内有 ${hi - lo} 个元素；只要非空就继续，空区间时 lo 与 hi 重合，答案就是 ${lo}。`,
      codeLines: { py: [3], js: [4] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "区间长度", value: String(hi - lo), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi, target }),
      invariant: "不变量：[lo, hi) 之外的元素已满足左小右大。"
    });

    mid = Math.floor((lo + hi) / 2);
    push({
      title: `mid=⌊(${lo}+${hi})/2⌋=${mid}`,
      description: `注意 hi 是开区间端，所以 mid 最大只能取到 ${hi - 1}，永远落在有效下标内，不会越界访问 nums[${hi}]。`,
      codeLines: { py: [4], js: [5] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: partitionVisual(nums, { lo, hi, mid, target }),
      invariant: `不变量：mid=${mid} ∈ [${lo}, ${hi})，比较一定安全。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `左闭右开模板中，当 nums[${mid}]=${nums[mid]} ≥ target 时，hi 应该变成？`,
            options: [`hi = mid = ${mid}`, `hi = mid - 1 = ${mid - 1}`, `hi = mid + 1 = ${mid + 1}`],
            answerIndex: 0,
            explanation: "hi 是开区间端，mid 仍可能是答案，所以保留 mid，把开区间右端收缩到 mid。"
          }
    });
    quizPlaced = true;

    if (nums[mid] < target) {
      push({
        title: `nums[${mid}]=${nums[mid]} < ${target}：lo = mid + 1`,
        description: `mid 及其左边都小于 ${target}，可以整体排除；lo 从 ${lo} 跳到 ${mid + 1}，区间变成 [${mid + 1}, ${hi})。`,
        codeLines: { py: [5, 6], js: [6, 7] },
        variables: [
          { name: "lo", value: `${lo} → ${mid + 1}`, changed: true },
          { name: "hi", value: String(hi), changed: false }
        ],
        visual: partitionVisual(nums, { lo: mid + 1, hi, mid, target }),
        invariant: "不变量：lo 左侧仍然全部小于 target。"
      });
      lo = mid + 1;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} ≥ ${target}：hi = mid`,
        description: `mid 可能是答案，所以 hi 只能收到 ${mid}，区间变成 [${lo}, ${mid})；这一步与闭区间模板的 hi=mid-1 差 1，是两套模板最容易写混的地方。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: `${hi} → ${mid}`, changed: true }
        ],
        visual: partitionVisual(nums, { lo, hi: mid, mid, target }),
        invariant: "不变量：hi 右侧（开区间外）全部大于等于 target。"
      });
      hi = mid;
    }
  }

  push({
    title: `相遇：lo=hi=${lo}`,
    description: `区间 [${lo}, ${hi}) 为空，分界线重合；它左边都小于 ${target}，它右边都大于等于 ${target}，所以返回 ${lo}。`,
    codeLines: { py: [3, 9], js: [4, 12] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true }
    ],
    visual: partitionVisual(nums, { lo, hi, target }),
    invariant: "终止：lo === hi，答案唯一确定。"
  });

  push({
    title: `返回 ${lo}：与闭区间模板一致`,
    description: `两套模板最终返回同一个下标 ${lo}；区别只在区间定义：闭区间用 hi=${n - 1}，左闭右开用 hi=${n}，以及收缩时的 ±1 差异。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "返回值", value: String(lo), changed: true }
    ],
    visual: partitionVisual(nums, { lo, hi, target }),
    invariant: "两套模板等价，只要保持“区间定义”和“收缩方式”配套即可。"
  });

  push({
    title: `逐值验证：答案 ${lo}`,
    description: `检查分界：${
      lo > 0 ? `nums[${lo - 1}]=${nums[lo - 1]} 小于 ${target}` : `左侧没有元素`
    }；${
      lo < n ? `nums[${lo}]=${nums[lo]} 大于等于 ${target}` : `右侧没有元素，答案等于长度 ${n}`
    }。两侧条件同时成立，说明 ${lo} 是唯一正确的位置。`,
    codeLines: { py: [5, 8], js: [6, 9] },
    variables: [
      { name: "左邻", value: lo > 0 ? String(nums[lo - 1]) : "无", changed: false },
      { name: "右邻", value: lo < n ? String(nums[lo]) : "无", changed: false }
    ],
    visual: partitionVisual(nums, { lo, hi, target }),
    invariant: "验证：左小右大等于，分界线成立。"
  });

  push({
    title: "复杂度回顾",
    description: `左闭右开模板同样每轮减半，n=${n} 时最多 ⌈log2(${n}+1)⌉ 轮；时间 O(log n)，空间 O(1)，只多用了一个开区间端点 hi。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "时间", value: "O(log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: partitionVisual(nums, { lo, hi, target }),
    invariant: "总结：模板不同，复杂度相同。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0035",
  number: 35,
  order: 63,
  title: "搜索插入位置",
  difficulty: "简单",
  categoryId: "binary-search",
  estimatedTime: "20~35 分钟",
  signals: ["有序查找", "插入位置", "左右边界", "闭区间不变量"],
  tags: ["二分查找", "数组", "边界不变量"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0035",
  hrefHot: "problem.html?id=lc0035",
  dataFile: "hot100/data/lc0035.js",
  oneLiner: "二分找第一个大于等于 target 的位置：循环结束时 lo 就是答案，而 mid 只是临时支点。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个升序排列的整数数组 nums 和一个目标值 target，请返回 target 应该插入的下标，使插入后的数组仍然有序；如果 target 已经在数组里，就返回它第一次出现的下标。</p><p>这题真正的考点不是“找到 target”，而是“找到第一个大于等于 target 的位置”，也就是常说的 lower_bound：无论 target 是否存在，答案都唯一，而且可以用同一个二分模板算出来。</p>",
    examples: [
      {
        input: "1,3,5,6 | 5",
        output: "2",
        explanation: "5 已经在下标 2；第一个大于等于 5 的位置就是 2，插入后仍是 [1,3,5,6]。"
      },
      {
        input: "1,3,5,6 | 2",
        output: "1",
        explanation: "2 不在数组中；插到下标 1 得到 [1,2,3,5,6]，仍然有序。"
      },
      {
        input: "1,3,5,6 | 7",
        output: "4",
        explanation: "7 比所有元素都大，只能插到末尾，答案是数组长度 4。"
      }
    ],
    constraints: [
      "1 ≤ nums.length ≤ 20（教学演示上限）：元素越多，二分轮数越多，但每轮只减半，仍是 O(log n)。",
      "nums 非递减且可能含重复元素：重复时要求返回第一个大于等于 target 的位置，所以不能用“找到就返回 mid”。",
      "target 与元素为整数：只做大小比较，不涉及浮点误差。",
      "答案范围是 0~n：target 比所有元素都大时，答案等于 n，这也是左闭右开模板里 hi 可以直接取 n 的原因。"
    ],
    terms: [
      "lower_bound：第一个 nums[i] ≥ target 的下标。",
      "闭区间 [lo, hi]：两端都可能包含答案，循环条件 lo ≤ hi。",
      "左闭右开 [lo, hi)：hi 是开区间端，循环条件 lo < hi。",
      "不变量：循环中始终保持“lo 左边全小、hi 右边全大等于”的分界性质。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“有序数组 + 找位置”几乎就是二分；注意题目问的是插入位置而不是是否存在，所以目标是分界线。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护 lo 与 hi，使得 lo 左边全部小于 target、hi 右边全部大于等于 target；每次比较 mid 后淘汰一半。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要额外结构，只保留 lo、hi、mid 三个下标；返回 lo 而不是 mid，就能同时处理“找到”和“没找到”两种情况。</p>"
  ],

  analogyHtml:
    "<p>生活类比：在一排已经按身高排好的同学里找一个位置插队。你不需要从队头一个个比，而是先看中间那位：如果中间那位比你矮，你只可能站到他右边；如果比你高或一样高，你只可能站到他左边或原地。</p><ul><li>每次问“中间那位”，就把队伍砍掉一半。</li><li>最后两把椅子重合的位置，就是你该站的位置。</li></ul><p>配合第 1 张交互图观察 lo 与 hi 如何从两端向答案收拢。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 线性扫描</div><div class=\"compare-body\"><ul><li>从下标 0 开始逐个比较，遇到第一个大于等于 target 的位置就返回。</li><li>时间 O(n)，最坏要看完整个数组。</li><li>数组升序这个条件完全没用上。</li></ul><div class=\"compare-highlight\">冗余来源：每一个比 target 小的元素都被逐一检查，而它们必然连续排在最左边。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 二分 lower_bound</div><div class=\"compare-body\"><ul><li>每次比较 nums[mid]，直接淘汰一半区间。</li><li>时间 O(log n)，只用常数个下标变量。</li><li>返回 lo，天然处理“不存在”的情况。</li></ul><div class=\"compare-highlight\">优化依据：有序性保证“mid 左边全小或右边全大”，一次比较就能排除一半。</div></div></div>",

  insightHtml:
    "<p>状态定义：闭区间 [lo, hi] 是“答案还可能存在的下标范围”，另有一个隐含的答案上界 n。转移：取 mid = ⌊(lo+hi)/2⌋；若 nums[mid] &lt; target，说明 mid 及左边全部太小，lo = mid + 1；否则 mid 可能是答案，hi = mid - 1。</p><p>为什么返回 lo：循环结束时 lo = hi + 1，lo 左边全部小于 target、lo 右边全部大于等于 target，lo 正好是分界线。target 比所有元素都大时，lo 会被推到 n。</p>",

  proofHtml:
    "<p>初始化：lo=0、hi=n-1，整个数组都在区间内，分界性质空洞成立。</p><p>保持：若 nums[mid] &lt; target，则下标 0~mid 均小于 target（升序），把 lo 移到 mid+1 不会丢掉答案；否则下标 mid~n-1 均大于等于 target，把 hi 移到 mid-1 也不会丢掉答案。</p><p>终止：lo &gt; hi 时区间为空；由不变量，lo 左侧全小、lo 右侧全大等于，因此 lo 是唯一满足条件的位置。每一步区间长度至少减 1，循环必然结束。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,3,5,6]，target=5，lo=0，hi=3。</li><li>mid=⌊(0+3)/2⌋=1，nums[1]=3 &lt; 5，所以 lo=2。</li><li>区间 [2,3]，mid=⌊(2+3)/2⌋=2，nums[2]=5 ≥ 5，所以 hi=1。</li><li>lo=2 &gt; hi=1，循环结束，返回 lo=2。</li><li>若 target=2：mid=1，nums[1]=3 ≥ 2 → hi=0；mid=0，nums[0]=1 &lt; 2 → lo=1；返回 1。</li><li>若 target=7：mid=1 → lo=2；mid=2（nums[2]=5 &lt; 7）→ lo=3；mid=3（nums[3]=6 &lt; 7）→ lo=4；返回 4，正好是 n。</li><li>若数组全为 3、target=3：每次 nums[mid] ≥ 3 都把 hi 左移，最终 lo=0，返回第一个 3 的下标。</li></ol>",

  complexity: {
    time: "O(log n)",
    space: "O(1)",
    best: "O(1)：target 恰好落在第一个 mid 上时一轮就结束",
    worst: "O(log n)：每轮区间减半，直到为空",
    amortized: "不适用：没有均摊结构",
    reason: "每轮只做一次比较和常数次下标运算，区间长度从 n 减半到 0；额外空间只有 lo、hi、mid 三个整数。",
    prerequisites: ["数组有序", "二分边界不变量"],
    signals: ["有序查找", "插入位置", "lower_bound"]
  },

  figures: [
    {
      id: "fig-35-invariant",
      title: "答案区间不变量：lo 左侧全小，hi 右侧全大等于",
      instruction: "点击热点查看每个区域的含义，并切换“区间视角 / 淘汰视角”理解为什么每次能砍掉一半。",
      caption: "以 nums=[1,3,5,6]、target=5、lo=1、hi=3 为例：答案一定落在 lo 与 hi+1 之间。",
      svgModes: [
        {
          id: "range",
          label: "区间视角：答案藏在 [lo, hi+1]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="二分区间不变量">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [1, 3, 5, 6]，target = 5，lo = 1，hi = 3</text>
<g>
<rect x="120" y="76" width="110" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="175" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
<text x="175" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 0 · 已排除</text>
<rect x="245" y="76" width="110" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="300" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
<text x="300" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 1 · lo</text>
<rect x="370" y="76" width="110" height="48" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="2"/>
<text x="425" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
<text x="425" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 2 · 答案候选</text>
<rect x="495" y="76" width="110" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="550" y="106" text-anchor="middle" font-size="15" fill="var(--text-primary)">6</text>
<text x="550" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 3 · hi</text>
</g>
<g class="diagram-hotspot" data-hotspot="lo-left" tabindex="0" role="button">
<rect x="40" y="166" width="330" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="190" text-anchor="middle" font-size="12" fill="var(--text-primary)">[0, lo) 已排除：全部 &lt; target</text>
<text x="205" y="212" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 0 的 1 小于 5，不可能是插入点</text>
</g>
<g class="diagram-hotspot" data-hotspot="window" tabindex="0" role="button">
<rect x="390" y="166" width="330" height="60" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
<text x="555" y="190" text-anchor="middle" font-size="12" fill="var(--text-primary)">[lo, hi+1] = [1, 4]：答案窗口</text>
<text x="555" y="212" text-anchor="middle" font-size="10" fill="var(--text-secondary)">答案 2 落在窗口内，继续二分收缩</text>
</g>
<g class="diagram-hotspot" data-hotspot="hi-right" tabindex="0" role="button">
<rect x="40" y="240" width="330" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="264" text-anchor="middle" font-size="12" fill="var(--text-primary)">(hi, n-1]：全部 ≥ target</text>
<text x="205" y="286" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 3 的 6 不小于 5，位于答案右侧</text>
</g>
<g class="diagram-hotspot" data-hotspot="mid-probe" tabindex="0" role="button">
<rect x="390" y="240" width="330" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="264" text-anchor="middle" font-size="12" fill="var(--text-primary)">mid 只是探针，不是答案</text>
<text x="555" y="286" text-anchor="middle" font-size="10" fill="var(--text-secondary)">mid=2 命中 5，但答案要靠 lo 收出来</text>
</g>
</svg>`,
          hotspots: [
            { id: "lo-left", title: "lo 左侧：已确定的“太小”区", detail: "下标 0 的值 1 小于 target=5，并且数组升序，所以 0 及其左边都不可能成为插入点；每次 nums[mid] < target 时，lo 都会跳到 mid+1，这段区域只会变大。", relatedFrame: "trace" },
            { id: "window", title: "答案窗口 [lo, hi+1]", detail: "答案一定落在 lo 到 hi+1 之间：lo=1 是当前左界，hi=3 时 hi+1=4 是右开口；窗口外的元素已经被证明不可能，窗口内还可能有答案。", relatedFrame: "trace" },
            { id: "hi-right", title: "hi 右侧：已确定的“够大”区", detail: "下标 3 的值 6 大于等于 target=5，它和它右边的元素都可能是插入点；当 nums[mid] ≥ target 时只把 hi 缩到 mid-1，mid 本身仍留在窗口里，所以这段区域只会向右扩张。", relatedFrame: "trace" },
            { id: "mid-probe", title: "mid 是探针", detail: "mid=2 恰好命中 5，但代码不会直接返回 mid：如果左边还有另一个 5，真正的插入位置应该更靠左；所以 mid 只用来决定收缩方向。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "eliminate",
          label: "淘汰视角：一次比较砍一半",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="二分淘汰视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">比较 nums[mid] 与 target，只可能有两种结果</text>
<g class="diagram-hotspot" data-hotspot="mid-lt" tabindex="0" role="button">
<rect x="40" y="70" width="330" height="110" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">nums[mid] &lt; target</text>
<text x="205" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">mid 及左边全部太小</text>
<text x="205" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">lo = mid + 1</text>
<text x="205" y="168" text-anchor="middle" font-size="10" fill="var(--text-secondary)">保留右半边 [mid+1, hi]</text>
</g>
<g class="diagram-hotspot" data-hotspot="mid-ge" tabindex="0" role="button">
<rect x="390" y="70" width="330" height="110" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">nums[mid] ≥ target</text>
<text x="555" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">mid 及右边都够大</text>
<text x="555" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">hi = mid - 1</text>
<text x="555" y="168" text-anchor="middle" font-size="10" fill="var(--text-secondary)">保留左半边 [lo, mid-1]</text>
</g>
<g class="diagram-hotspot" data-hotspot="half" tabindex="0" role="button">
<rect x="40" y="200" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">无论哪种结果，区间长度都从 L 变成至多 ⌊L/2⌋</text>
<text x="380" y="244" text-anchor="middle" font-size="10" fill="var(--text-secondary)">n 个元素最多 ⌈log2(n+1)⌉ 轮，这就是 O(log n) 的来源</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer-line" tabindex="0" role="button">
<rect x="40" y="272" width="680" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="12" fill="var(--text-primary)">区间为空时，lo 停在分界线：左边 &lt; target，右边 ≥ target</text>
<text x="380" y="316" text-anchor="middle" font-size="10" fill="var(--text-secondary)">此时 lo 既可能是已有元素的下标，也可能等于 n</text>
</g>
</svg>`,
          hotspots: [
            { id: "mid-lt", title: "mid 太小：丢左半", detail: "nums[mid] < target 时，由于数组升序，下标 mid 及其左侧所有值都不超过 nums[mid]，全部小于 target；它们不可能是插入点，所以 lo 直接跳到 mid+1，左半区一次性被排除。", relatedFrame: "trace" },
            { id: "mid-ge", title: "mid 够大：丢右半", detail: "nums[mid] ≥ target 时，mid 及其右侧都至少和 target 一样大；但 mid 本身可能是第一个大于等于 target 的位置，所以只能把 hi 收到 mid-1，不能把 mid 一起丢掉。", relatedFrame: "trace" },
            { id: "half", title: "每轮减半", detail: "区间长度 L 经过一次比较最多变成原来的一半；从 n 减到 0 只需要 ⌈log2(n+1)⌉ 轮，n=6 时最多 3 轮，n=1000 时最多 10 轮，这就是 O(log n) 的来源，也是二分比线性扫描快的根本原因。", relatedFrame: "trace" },
            { id: "answer-line", title: "分界线即答案", detail: "循环结束时 lo=hi+1，lo 左侧全小于 target、lo 右侧全大于等于 target；这条分界线在 target 存在时指向第一个它，不存在时指向它应插入的位置。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "线性扫描：逐个比较",
        afterLabel: "二分：每次砍一半",
        sliderLabel: "对比滑杆：拖动查看两种查找方式覆盖的元素数量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"线性扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">线性扫描：最多看 n = 6 个元素</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">1 → 3 → 5 → 6，target=7 时要全部看完</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(n)，升序信息被浪费</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">二分：最多看 ⌈log2(7)⌉ = 3 个元素</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">mid=2(5) → mid=4(越界即末尾) → 结束</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log n)，每次淘汰一半</text></svg>"
      }
    },
    {
      id: "fig-35-templates",
      title: "闭区间 vs 左闭右开：两套二分模板",
      instruction: "切换视角对比两套模板的循环条件与收缩方式，点击热点查看最容易写错的 ±1。",
      caption: "同一组 nums=[1,3,5,6]、target=5：闭区间用 hi=n-1，左闭右开用 hi=n。",
      svgModes: [
        {
          id: "closed",
          label: "闭区间：while lo ≤ hi",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="闭区间模板">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">闭区间模板：答案在 [lo, hi] 内</text>
<g class="diagram-hotspot" data-hotspot="closed-init" tabindex="0" role="button">
<rect x="40" y="70" width="680" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="92" text-anchor="middle" font-size="12" fill="var(--text-primary)">初始化：lo = 0，hi = n - 1 = 3</text>
<text x="380" y="112" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两端都是有效下标，区间恰好覆盖整个数组</text>
</g>
<g class="diagram-hotspot" data-hotspot="closed-cond" tabindex="0" role="button">
<rect x="40" y="136" width="680" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="158" text-anchor="middle" font-size="12" fill="var(--text-primary)">循环条件：while lo &lt;= hi</text>
<text x="380" y="178" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = hi 时区间还有一个元素，必须继续检查</text>
</g>
<g class="diagram-hotspot" data-hotspot="closed-move" tabindex="0" role="button">
<rect x="40" y="202" width="680" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">收缩：lo = mid + 1 或 hi = mid - 1</text>
<text x="380" y="244" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两端都要 ±1，因为 mid 已经被检查过</text>
</g>
<g class="diagram-hotspot" data-hotspot="closed-answer" tabindex="0" role="button">
<rect x="40" y="268" width="680" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="292" text-anchor="middle" font-size="12" fill="var(--text-primary)">结束：lo = hi + 1，返回 lo</text>
<text x="380" y="312" text-anchor="middle" font-size="10" fill="var(--text-secondary)">target 比所有元素大时 lo = n，不会越界</text>
</g>
</svg>`,
          hotspots: [
            { id: "closed-init", title: "闭区间初始化", detail: "hi 取 n-1，因为闭区间两端都算在搜索范围内；数组长度 n=4 时区间是 [0,3]，四个元素一个不漏，答案 n 虽然不在区间里，但循环结束后 lo 会自然到达它。", relatedFrame: "trace" },
            { id: "closed-cond", title: "循环条件 ≤", detail: "lo 与 hi 相等时区间还剩一个元素，必须再比较一次；如果写成 lo < hi，最后一个元素会被漏掉，target 恰好等于它时就会返回错误位置。", relatedFrame: "trace" },
            { id: "closed-move", title: "收缩必须 ±1", detail: "mid 已经比较过，无论淘汰哪边都不该再包含 mid；写 hi = mid 或 lo = mid 会在区间剩两个元素时原地打转，lo 与 hi 都不前进，造成死循环。", relatedFrame: "trace" },
            { id: "closed-answer", title: "返回 lo", detail: "循环结束时 lo 比 hi 大 1，lo 正好是第一个 nums[i] ≥ target 的位置；即使 target 不存在，这个位置也是合法插入点，取值范围是 0 到 n，所以不能把返回值夹到 n-1。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "half-open",
          label: "左闭右开：while lo < hi",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="左闭右开模板">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">左闭右开模板：答案在 [lo, hi) 内</text>
<g class="diagram-hotspot" data-hotspot="open-init" tabindex="0" role="button">
<rect x="40" y="70" width="680" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="92" text-anchor="middle" font-size="12" fill="var(--text-primary)">初始化：lo = 0，hi = n = 4</text>
<text x="380" y="112" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi 是开区间端，可以等于长度，天然容纳“插到末尾”</text>
</g>
<g class="diagram-hotspot" data-hotspot="open-cond" tabindex="0" role="button">
<rect x="40" y="136" width="680" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="158" text-anchor="middle" font-size="12" fill="var(--text-primary)">循环条件：while lo &lt; hi</text>
<text x="380" y="178" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = hi 表示空区间，直接结束</text>
</g>
<g class="diagram-hotspot" data-hotspot="open-move" tabindex="0" role="button">
<rect x="40" y="202" width="680" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">收缩：lo = mid + 1 或 hi = mid</text>
<text x="380" y="244" text-anchor="middle" font-size="10" fill="var(--text-secondary)">只有 lo 侧 +1，hi 侧直接等于 mid</text>
</g>
<g class="diagram-hotspot" data-hotspot="open-answer" tabindex="0" role="button">
<rect x="40" y="268" width="680" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="292" text-anchor="middle" font-size="12" fill="var(--text-primary)">结束：lo = hi，返回 lo</text>
<text x="380" y="312" text-anchor="middle" font-size="10" fill="var(--text-secondary)">与闭区间模板返回同一个值，但少一次 ±1 的纠结</text>
</g>
</svg>`,
          hotspots: [
            { id: "open-init", title: "开区间初始化", detail: "hi 取 n 而不是 n-1：开区间右端本身不在搜索范围内，所以可以指向“最后一个元素之后”，这样 target 插到末尾时答案 n 也在区间里。", relatedFrame: "contrast" },
            { id: "open-cond", title: "循环条件 <", detail: "lo < hi 才表示区间非空；两者相等时区间 [lo, lo) 为空，答案就是 lo，不需要再比较。若误写成 lo ≤ hi，区间为空后还会访问 nums[hi]，可能越界。", relatedFrame: "contrast" },
            { id: "open-move", title: "只在一侧 +1", detail: "nums[mid] < target 时 lo=mid+1；否则 hi=mid。因为 hi 是开端，mid 仍可能为答案，所以不能写 hi=mid-1，否则 target 恰好等于 nums[mid] 时会丢掉唯一答案，这是两套模板最易混淆的细节。", relatedFrame: "contrast" },
            { id: "open-answer", title: "相遇即答案", detail: "循环结束时 lo 与 hi 重合，左侧全小、右侧全大等于；两套模板本质相同，只是区间的“形状”不同，返回值都是同一个分界下标。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-closed",
      title: "主解法 trace：闭区间二分 lower_bound",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示闭区间二分：每轮先算 mid，再比较 nums[mid] 与 target，根据结果淘汰左半或右半，最后返回 lo。与左闭右开对照场景相比，它用 hi=n-1 与 ±1 收缩，并在第一次比较时提出预测问题。",
      presets: [
        { label: "常规：6 个数找 5", value: "1,3,5,6,8,9 | 5", explanation: "常规用例，5 在下标 2，返回 2；区间经过 3 轮收缩。" },
        { label: "边界：target 比所有数都大", value: "1,3 | 4", explanation: "边界用例，答案 2 = 数组长度；每次 nums[mid] < 4 都把 lo 右移。" },
        { label: "反直觉：重复元素", value: "1,3,3,3,5 | 3", explanation: "反直觉用例，返回第一个 3 的下标 1，而不是任意一个 3。" }
      ],
      inputHint: {
        hint: "输入格式：升序整数数组 | target",
        placeholder: "例如: 1,3,5,6 | 5",
        example: "1,3,5,6 | 5",
        limits: "数组长度 1~20，元素与 target 为 -1000~1000 的整数；空串、未排序、非整数都返回 ok:false。"
      },
      parseInput: parseLc0035Input,
      code: {
        py: "def search_insert(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return lo",
        js: "function searchInsert(nums, target) {\n  let lo = 0;\n  let hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid - 1;\n    }\n  }\n  return lo;\n}"
      },
      lineNotes: {
        py: {
          "2": "闭区间初始化：hi 指向最后一个元素。",
          "3": "lo <= hi 保证区间只剩一个元素时仍会检查。",
          "4": "向下取整的中点，落在 [lo, hi] 内。",
          "5": "只有严格小于 target 才淘汰左半。",
          "6": "mid 已比较过，lo 跳到 mid+1。",
          "8": "否则 mid 可能是答案，hi 只到 mid-1。",
          "9": "返回分界线 lo，范围 0~n。"
        },
        js: {
          "3": "hi = n-1，与闭区间配套。",
          "4": "循环条件同样是 <=。",
          "5": "Math.floor 保证 mid 是整数。",
          "7": "左半淘汰。",
          "9": "右半淘汰，注意是 mid-1。",
          "12": "返回 lo 而不是 mid。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：lo 左侧全部小于 target，hi 右侧全部大于等于 target，答案始终在 [lo, hi+1]。",
      quizPromptCount: 1,
      ariaLabel: "搜索插入位置动画舞台：数组格子、lo/hi/mid 指针与区间辅助行同步。"
    },
    {
      id: "scene-contrast-halfopen",
      title: "对照：左闭右开 lower_bound 模板",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "该场景用 partition-search 演示左闭右开模板：hi 初始为 n，循环条件 lo<hi，nums[mid]≥target 时 hi=mid。它与主 trace 的闭区间写法形成对照，最终返回同一个下标，但边界处理少一次 ±1 的纠结。",
      presets: [
        { label: "常规：6 个数找 5", value: "1,3,5,6,8,9 | 5", explanation: "常规用例，答案 2，两套模板结果一致。" },
        { label: "边界：单元素且 target 更小", value: "1 | 0", explanation: "边界用例，hi 一开始就是 1，一轮后返回 0。" },
        { label: "反直觉：重复元素", value: "1,3,3,3,5 | 3", explanation: "反直觉用例，开区间收缩同样停在第一个 3。" }
      ],
      inputHint: {
        hint: "输入格式：升序整数数组 | target",
        placeholder: "例如: 1,3,3,3,5 | 3",
        example: "1,3,3,3,5 | 3",
        limits: "数组长度 1~20，元素与 target 为 -1000~1000 的整数；空串、未排序、非整数都返回 ok:false。"
      },
      parseInput: parseLc0035Input,
      code: {
        py: "def lower_bound(nums, target):\n    lo, hi = 0, len(nums)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid\n    return lo",
        js: "function lowerBound(nums, target) {\n  let lo = 0;\n  let hi = nums.length;\n  while (lo < hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid;\n    }\n  }\n  return lo;\n}"
      },
      lineNotes: {
        py: {
          "2": "hi 取 n，开区间右端可以等于长度。",
          "3": "lo < hi 表示区间非空。",
          "5": "严格小于才移动 lo。",
          "6": "lo 侧照常 +1。",
          "8": "hi 直接等于 mid，保留 mid 作为候选。",
          "9": "相遇位置就是 lower_bound。"
        },
        js: {
          "3": "hi = nums.length，注意不是 length-1。",
          "4": "循环条件是 <。",
          "7": "左半淘汰。",
          "9": "右半收缩到 mid，不是 mid-1。",
          "12": "返回 lo。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：答案始终在 [lo, hi) 内，且 nums[lo-1] < target ≤ nums[hi]。",
      quizPromptCount: 1,
      ariaLabel: "左闭右开动画舞台：nums 行、插入位置行与两条分割线同步。"
    }
  ],

  pitfalls: [
    {
      title: "闭区间却写 hi = mid 或 lo = mid",
      badHtml: "<p>错误做法：循环条件是 lo ≤ hi，收缩却用 hi = mid 或 lo = mid。</p>",
      goodHtml: "<p>正确做法：闭区间的两端都已检查过，收缩必须 ±1：lo = mid + 1、hi = mid - 1。</p>",
      badCode: "while (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] < target) lo = mid; // 死循环\n  else hi = mid; // 死循环\n}",
      goodCode: "while (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] < target) lo = mid + 1;\n  else hi = mid - 1;\n}",
      why: "当区间只剩两个元素时，mid 会等于 lo；若不 +1，lo 永远不动，循环无法结束。"
    },
    {
      title: "找到 target 就返回 mid",
      badHtml: "<p>错误做法：nums[mid] === target 时立刻 return mid。</p>",
      goodHtml: "<p>正确做法：只在 nums[mid] &lt; target 时移 lo，否则移 hi，最后返回 lo。</p>",
      badCode: "if (nums[mid] === target) return mid;\nif (nums[mid] < target) lo = mid + 1;\nelse hi = mid - 1;",
      goodCode: "if (nums[mid] < target) lo = mid + 1;\nelse hi = mid - 1;\nreturn lo;",
      why: "有重复元素时，命中任意一个 3 都不是“第一个 3”；lower_bound 要求继续往左收缩。"
    },
    {
      title: "忘记答案可能是 n",
      badHtml: "<p>错误做法：把返回值夹到 n-1，或把 hi 初始化为 n-1 后以为答案最大是 n-1。</p>",
      goodHtml: "<p>正确做法：答案范围是 0~n；闭区间模板靠 lo 自然增长到 n，开区间模板直接把 hi 设为 n。</p>",
      badCode: "return Math.min(lo, nums.length - 1); // target 最大时错误",
      goodCode: "return lo; // lo 可以等于 nums.length",
      why: "target 比所有元素都大时，插入位置是数组末尾 n，夹到 n-1 会得到错误下标。"
    }
  ],

  interview: [
    {
      question: "为什么返回 lo，而不是 mid 或 hi？",
      answer:
        "lo 是所有小于 target 的元素之后的位置，循环结束时它就是第一个大于等于 target 的下标；mid 只是当前比较点，hi 在终止时是 lo-1。target 不存在时 lo 仍然是合法插入点。",
      followUp: "如果要求返回最后一个小于等于 target 的位置，应该怎么改？"
    },
    {
      question: "闭区间与左闭右开两套模板如何互相转换？",
      answer:
        "闭区间 [lo, hi] 等价于开区间 [lo, hi+1)：把 hi 加 1、循环条件改成 lo<hi、hi 的更新从 mid-1 改成 mid 即可。关键是区间定义与收缩方式必须配套。",
      followUp: "为什么开区间模板中 hi 可以直接等于数组长度而不越界？"
    },
    {
      question: "这题与“在排序数组中查找元素的第一个和最后一个位置”有什么关系？",
      answer:
        "本题就是 lower_bound；那道题再做一次 upper_bound 就能得到左右边界。两次二分分别找 target 的第一个位置和 target+1 的第一个位置，后者减一就是最后一个位置。",
      followUp: "upper_bound 与 lower_bound 的代码只差哪个符号？"
    }
  ],

  quiz: [
    {
      question: "nums=[1,3,5,6]、target=5 时，二分结束后 lo 等于？",
      options: ["2", "1", "3"],
      answerIndex: 0,
      explanation: "5 的第一个位置是下标 2；lo 最终停在第一个大于等于 5 的位置。"
    },
    {
      question: "闭区间模板的循环条件应该是什么？",
      options: ["while lo <= hi", "while lo < hi", "while lo !== hi"],
      answerIndex: 0,
      explanation: "闭区间两端都包含答案，lo=hi 时还有一个元素要检查。"
    },
    {
      question: "target 比数组所有元素都大时，答案是多少？",
      options: ["数组长度 n", "n-1", "0"],
      answerIndex: 0,
      explanation: "只能插到末尾，位置是 n；开区间模板的 hi 一开始就是 n。"
    },
    {
      question: "有重复元素时，为什么不能命中就返回？",
      options: ["要返回第一个大于等于 target 的位置", "因为 mid 一定越界", "因为数组会变"],
      answerIndex: 0,
      explanation: "lower_bound 求的是最左位置，命中后还要继续往左收缩。"
    }
  ],

  relatedProblems: [
    { id: "lc0034", reason: "同一套二分模板：先 lower_bound 找左边界，再 upper_bound 找右边界。" },
    { id: "lc0074", reason: "把二维矩阵一维化后，同样是在有序序列上做二分查找。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
