/* ==========================================================================
   lc0034.js — LeetCode Hot 100 内容模块（在排序数组中查找元素的第一个和最后一个位置）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：两次 lower_bound；对照：线性扫描记录首末位置
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NUMS = 20;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析 "5,7,7,8,8,10 | 8" 或 { nums, target }；任何非法输入都返回温和中文错误。 */
function parseLc0034Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“升序整数数组 | target”，例如：5,7,7,8,8,10 | 8" };
    }
    let nums = null;
    let target = null;

    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.nums)) {
        return { ok: false, error: "对象输入需要 nums 数组与 target 整数，例如 { nums: [5,7,7,8], target: 7 }。" };
      }
      nums = raw.nums.slice();
      target = raw.target;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { nums, target } 对象，或使用“5,7,7,8 | 7”字符串格式。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“升序整数数组 | target”书写，例如：5,7,7,8,8,10 | 8" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长：数组最多 ${MAX_NUMS} 个整数，请精简后再试。` };
      }
      const pieces = text.split("|");
      if (pieces.length !== 2) {
        return { ok: false, error: "格式错误：请用“|”分隔数组与 target，例如：5,7,7,8 | 7" };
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

/** array 载荷：phase 为 first/last 时用不同方式标记已淘汰区与重复元素区。 */
function arrayVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const clampIndex = (value) => Math.max(0, Math.min(n - 1, value));
  const items = nums.map((value, index) => {
    let state = "idle";
    if (Number.isInteger(o.lo) && Number.isInteger(o.hi) && (index < o.lo || index > o.hi)) state = "done";
    if (o.blockStart !== undefined && o.blockEnd !== undefined && index >= o.blockStart && index <= o.blockEnd) {
      state = o.mid === index ? "swap" : "active";
    }
    if (o.mid === index) state = "swap";
    if (o.foundFirst === index || o.foundLast === index) state = "done";
    return { value: String(value), state, label: `i=${index}` };
  });
  const pointers = [];
  if (Number.isInteger(o.lo)) pointers.push({ name: "lo", index: clampIndex(o.lo), color: "a" });
  if (Number.isInteger(o.hi)) pointers.push({ name: "hi", index: clampIndex(o.hi), color: "b" });
  if (Number.isInteger(o.mid)) pointers.push({ name: "mid", index: clampIndex(o.mid), color: "c" });
  const auxRows = [];
  if (o.phase) auxRows.push({ title: "阶段", items: [o.phase] });
  if (Number.isInteger(o.lo) && Number.isInteger(o.hi)) {
    auxRows.push({ title: "区间", items: [`lo=${o.lo}，hi=${o.hi}`] });
  }
  if (o.x !== undefined && Number.isInteger(o.mid)) {
    auxRows.push({ title: "比较", items: [`nums[${o.mid}]=${nums[o.mid]} vs x=${o.x}`] });
  }
  if (o.foundFirst !== undefined || o.foundLast !== undefined) {
    auxRows.push({
      title: "边界",
      items: [`first=${o.foundFirst === undefined ? "?" : o.foundFirst}，last=${o.foundLast === undefined ? "?" : o.foundLast}`]
    });
  }
  return { type: "array", items, pointers, auxRows };
}

/** partition-search 载荷：左行是 nums，右行是下标 0..n-1，两条分割线标出首末位置。 */
function partitionVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const first = Number.isInteger(o.first) ? o.first : -1;
  const last = Number.isInteger(o.last) ? o.last : -1;
  const scan = Number.isInteger(o.scan) ? Math.max(0, Math.min(n - 1, o.scan)) : null;
  const leftSeq = nums.map((value, index) => {
    let state = "idle";
    if (index === scan) state = "swap";
    else if (first !== -1 && index >= first && index <= last) state = "active";
    else if (index < first) state = "done";
    return { value, label: `a[${index}]`, state };
  });
  const rightSeq = nums.map((_, index) => ({
    value: index,
    label: index === first ? "first" : index === last ? "last" : "下标",
    state: index === first || index === last ? "active" : index === scan ? "swap" : "idle"
  }));
  return {
    type: "partition-search",
    title: `线性扫描：i=${scan === null ? "-" : scan}，first=${first}，last=${last}`,
    leftSeq,
    rightSeq,
    cutLeft: first === -1 ? 0 : first,
    cutRight: last === -1 ? 0 : last,
    pointers: scan === null ? [] : [{ name: "i", seq: "left", index: scan, color: "a" }],
    formulaText:
      first === -1
        ? `还没有遇到 ${o.target}：first 与 last 都保持 -1`
        : `遇到 ${o.target}：区间 [${first}, ${last}] 内全部等于目标值`
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const target = data.target;
  const n = nums.length;
  const steps = [];
  let quizPlaced = false;
  let first = -1;
  let last = -1;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const lowerBound = (x, phase) => {
    let lo = 0;
    let hi = n;
    let mid = null;
    push({
      title: `${phase}：lower_bound(${x})，lo=0，hi=${n}`,
      description: `在 [${nums.join(", ")}] 中找第一个 ≥ ${x} 的下标；左闭右开区间 [0, ${n}) 一开始覆盖整个数组，答案可能是 ${n}。`,
      codeLines: { py: [5], js: [4, 5] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "lo", value: "0", changed: true },
        { name: "hi", value: String(n), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi: n - 1, phase, x }),
      invariant: "不变量：答案在 [lo, hi) 内，且 lo 左侧全部小于 x。"
    });
    while (lo < hi) {
      push({
        title: `${phase}：检查 lo=${lo} < hi=${hi}`,
        description: `区间 [${lo}, ${hi}) 还剩 ${hi - lo} 个元素；只要非空，就取中点继续收缩。`,
        codeLines: { py: [6], js: [6] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: String(hi), changed: false },
          { name: "区间长度", value: String(hi - lo), changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi: hi - 1, mid, phase, x }),
        invariant: "不变量：lo 左侧全小，hi 右侧全大等于。"
      });
      mid = Math.floor((lo + hi) / 2);
      push({
        title: `${phase}：mid=⌊(${lo}+${hi})/2⌋=${mid}`,
        description: `中点 ${mid} 的值为 ${nums[mid]}；因为 hi 是开区间端，mid 一定落在 [${lo}, ${hi - 1}] 内，不会越界访问 nums[${hi}]。`,
        codeLines: { py: [7], js: [7] },
        variables: [
          { name: "mid", value: String(mid), changed: true },
          { name: "nums[mid]", value: String(nums[mid]), changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi: hi - 1, mid, phase, x }),
        invariant: `不变量：mid=${mid} 是当前唯一需要比较的位置。`,
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `lower_bound(${x}) 中，nums[${mid}]=${nums[mid]} ≥ ${x} 时应该怎么收缩？`,
              options: [`hi = mid = ${mid}`, `hi = mid - 1 = ${mid - 1}`, `lo = mid + 1 = ${mid + 1}`],
              answerIndex: 0,
              explanation: "hi 是开区间端，mid 仍可能是答案，所以要保留 mid，只把右端收到 mid。"
            }
      });
      quizPlaced = true;
      push({
        title: `${phase}：比较 nums[${mid}]=${nums[mid]} 与 x=${x}`,
        description:
          nums[mid] < x
            ? `${nums[mid]} < ${x}：mid=${mid} 及左侧都太小，答案至少是 ${mid + 1}。`
            : `${nums[mid]} ≥ ${x}：mid=${mid} 可能是第一个满足条件的位置，右侧可以整体排除。`,
        codeLines: { py: [8], js: [8] },
        variables: [
          { name: "nums[mid]", value: String(nums[mid]), changed: true },
          { name: "x", value: String(x), changed: false },
          { name: "判断", value: nums[mid] < x ? "小于，右移" : "大于等于，左移", changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi: hi - 1, mid, phase, x }),
        invariant: "不变量：比较后至少一半区间可以被排除。"
      });
      if (nums[mid] < x) {
        push({
          title: `${phase}：lo = ${mid} + 1 = ${mid + 1}`,
          description: `nums[${mid}]=${nums[mid]} 小于 ${x}，下标 0~${mid} 都不可能是答案；lo 从 ${lo} 移到 ${mid + 1}。`,
          codeLines: { py: [9], js: [9] },
          variables: [
            { name: "lo", value: `${lo} → ${mid + 1}`, changed: true },
            { name: "hi", value: String(hi), changed: false }
          ],
          visual: arrayVisual(nums, { lo: mid + 1, hi: hi - 1, mid, phase, x }),
          invariant: "不变量：新的 lo 左侧仍然全部小于 x。"
        });
        lo = mid + 1;
      } else {
        push({
          title: `${phase}：hi = mid = ${mid}`,
          description: `nums[${mid}]=${nums[mid]} 大于等于 ${x}，答案最多到 ${mid}；hi 从 ${hi} 收到 ${mid}，区间变成 [${lo}, ${mid})。`,
          codeLines: { py: [11], js: [11] },
          variables: [
            { name: "lo", value: String(lo), changed: false },
            { name: "hi", value: `${hi} → ${mid}`, changed: true }
          ],
          visual: arrayVisual(nums, { lo, hi: mid - 1, mid, phase, x }),
          invariant: "不变量：hi 右侧全部大于等于 x。"
        });
        hi = mid;
      }
    }
    push({
      title: `${phase}：相遇 lo=hi=${lo}，返回 ${lo}`,
      description: `区间为空，分界线停在 ${lo}；它是第一个 ≥ ${x} 的下标，若不存在这样的元素则等于 ${n}。`,
      codeLines: { py: [12], js: [14] },
      variables: [
        { name: "返回值", value: String(lo), changed: true }
      ],
      visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(lo, n - 1), phase, x }),
      invariant: "终止：lo 就是 lower_bound 的结果。"
    });
    return lo;
  };

  push({
    title: `初始化：target=${target}，数组长度 n=${n}`,
    description: `要同时找 ${target} 的第一个和最后一个位置；重复元素意味着不能只找到一次就结束，需要分别求左边界和右边界。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "n", value: String(n), changed: true }
    ],
    visual: arrayVisual(nums, { phase: "准备", blockStart: undefined, blockEnd: undefined }),
    invariant: "目标：first = 第一个 target 的下标，last = 最后一个 target 的下标。"
  });

  first = lowerBound(target, "找左边界");
  push({
    title: `first = ${first}`,
    description: `lower_bound(${target}) = ${first}：这是第一个 ≥ ${target} 的位置；若 ${first} 等于 n 或 nums[${first}] 不是 ${target}，说明目标不存在。`,
    codeLines: { py: [14], js: [16] },
    variables: [
      { name: "first", value: String(first), changed: true }
    ],
    visual: arrayVisual(nums, { phase: "左边界完成", foundFirst: first < n ? first : undefined, blockStart: first < n ? first : undefined, blockEnd: first < n ? first : undefined }),
    invariant: `first=${first} 是左闭边界。`
  });

  const upper = lowerBound(target + 1, "找右边界");
  last = upper - 1;
  push({
    title: `last = lower_bound(${target + 1}) - 1 = ${upper} - 1 = ${last}`,
    description: `第一个 ≥ ${target + 1} 的位置是 ${upper}，它前面一个位置 ${last} 就是最后一个 ${target}；用 target+1 巧妙地复用了同一个函数。`,
    codeLines: { py: [15], js: [17] },
    variables: [
      { name: "upper", value: String(upper), changed: true },
      { name: "last", value: String(last), changed: true }
    ],
    visual: arrayVisual(nums, {
      phase: "右边界完成",
      foundFirst: first < n ? first : undefined,
      foundLast: last >= 0 ? last : undefined,
      blockStart: first,
      blockEnd: Math.max(first, last)
    }),
    invariant: `重复元素区至少覆盖 [${first}, ${last}]。`
  });

  push({
    title: first > last ? `判定：first=${first} > last=${last}，返回 [-1, -1]` : `判定：first=${first} ≤ last=${last}，返回 [${first}, ${last}]`,
    description:
      first > last
        ? `两个边界交叉，说明 ${target} 不在数组中；返回 [-1, -1]，而不是返回一个空区间。`
        : `两个边界有效，区间 [${first}, ${last}] 内全部等于 ${target}，长度为 ${last - first + 1}。`,
    codeLines: { py: [16, 17, 18], js: [18, 19, 21] },
    variables: [
      { name: "first", value: String(first), changed: false },
      { name: "last", value: String(last), changed: false },
      { name: "答案", value: first > last ? "[-1, -1]" : `[${first}, ${last}]`, changed: true }
    ],
    visual: arrayVisual(nums, {
      phase: "答案",
      foundFirst: first < n && first <= last ? first : undefined,
      foundLast: last >= 0 && first <= last ? last : undefined,
      blockStart: first,
      blockEnd: Math.max(first, last)
    }),
    invariant: "答案：不存在时 [-1, -1]，存在时 [first, last]。"
  });

  push({
    title: "复杂度回顾",
    description: `两次 lower_bound，每次最多 ⌈log2(${n}+1)⌉ 轮；时间 O(log n)，额外空间 O(1)，只用了 lo、hi、mid 与两个结果变量。`,
    codeLines: { py: [7], js: [7] },
    variables: [
      { name: "时间", value: "O(log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: arrayVisual(nums, { phase: "总结" }),
    invariant: "最坏 O(log n)：重复元素再多也不会退化。"
  });

  return steps;
}

/* ------------------------------ 对照：线性扫描 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const target = data.target;
  const n = nums.length;
  const steps = [];
  let first = -1;
  let last = -1;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `线性扫描初始化：first=${first}，last=${last}`,
    description: `从左到右逐个检查 ${n} 个元素；第一次遇到 ${target} 时记录 first，之后每次遇到就更新 last，因此天然得到完整区间。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "first", value: String(first), changed: true },
      { name: "last", value: String(last), changed: true }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "不变量：扫过的前缀中，first 是第一次出现，last 是最后一次出现。"
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `检查 i=${i}：nums[${i}]=${nums[i]}`,
      description: `当前元素是 ${nums[i]}，与 target=${target} 比较；若相等就更新边界，否则跳过，指针继续右移。`,
      codeLines: { py: [3], js: [4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true }
      ],
      visual: partitionVisual(nums, { first, last, scan: i, target }),
      invariant: `不变量：下标 0~${i - 1} 的 first/last 已经确定。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `扫描到 i=${i} 且 nums[${i}]=${nums[i]} 等于 target 时，first 与 last 怎么变？`,
            options: ["first 为空才记录，last 每次都更新", "first 和 last 都保持不变", "只更新 first，不更新 last"],
            answerIndex: 0,
            explanation: "first 只记录第一次出现，last 要跟着最后一次出现不断往后更新。"
          }
    });
    quizPlaced = true;

    if (nums[i] === target) {
      if (first === -1) first = i;
      last = i;
      push({
        title: `命中：first=${first}，last=${last}`,
        description: `nums[${i}]=${target}，${first === i ? `第一次出现，first 记为 ${i}` : `first 已是 ${first}`}；last 更新为 ${i}，区间变成 [${first}, ${last}]。`,
        codeLines: { py: [4, 5, 6, 7], js: [5, 6, 7, 9] },
        variables: [
          { name: "first", value: String(first), changed: first === i },
          { name: "last", value: String(last), changed: true }
        ],
        visual: partitionVisual(nums, { first, last, scan: i, target }),
        invariant: `不变量：[${first}, ${last}] 内全部是 ${target}，之外还没有出现过。`
      });
    } else {
      push({
        title: `未命中：nums[${i}]=${nums[i]} ≠ ${target}`,
        description: `当前值 ${nums[i]} 不等于 ${target}，first 与 last 都保持不变（仍为 ${first} 与 ${last}）；指针右移到 ${i + 1}，继续扫描。`,
        codeLines: { py: [4], js: [5] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "first", value: String(first), changed: false },
          { name: "last", value: String(last), changed: false }
        ],
        visual: partitionVisual(nums, { first, last, scan: i, target }),
        invariant: `不变量：下标 0~${i} 中已扫描的部分不影响边界。`
      });
    }
  }

  push({
    title: first === -1 ? `扫描结束：没找到 ${target}` : `扫描结束：区间 [${first}, ${last}]`,
    description:
      first === -1
        ? `整个数组都没有 ${target}，first 与 last 都保持 -1，返回 [-1, -1]。`
        : `最后一次出现 ${target} 在下标 ${last}，第一次在下标 ${first}，返回 [${first}, ${last}]。`,
    codeLines: { py: [8], js: [12] },
    variables: [
      { name: "first", value: String(first), changed: false },
      { name: "last", value: String(last), changed: false }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "终止：所有元素都扫过，边界完整。"
  });

  push({
    title: "最坏情况：全相同数组",
    description: `若 ${n} 个元素全等于 ${target}，线性扫描仍要看 ${n} 次，而两次二分只要 O(log n) 轮；这正是重复元素越多、二分优势越大的原因。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "线性代价", value: `O(${n})`, changed: true },
      { name: "二分代价", value: "O(log n)", changed: false }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "对比：线性 O(n) 对二分 O(log n)。"
  });

  push({
    title: `答案验证：${first === -1 ? "[-1, -1]" : `[${first}, ${last}]`}`,
    description:
      first === -1
        ? `数组中没有任何 ${target}，返回 [-1,-1]；若误返回空区间，调用方会分不清“不存在”和“输入错误”。`
        : `区间 [${first}, ${last}] 长度为 ${last - first + 1}，两端分别是第一次与最后一次出现；中间不可能夹着别的值，因为数组有序且都等于 ${target}。`,
    codeLines: { py: [8], js: [12] },
    variables: [
      { name: "长度", value: String(first === -1 ? 0 : last - first + 1), changed: true }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "验证：区间非空当且仅当 target 存在。"
  });

  push({
    title: "与两次二分对比",
    description: `同一输入下两次二分只需约 2×⌈log2(${n}+1)⌉ 次比较，线性扫描最坏要 ${n} 次；n 越大差距越明显，但线性扫描代码更短、常数更小，小数组上并不吃亏。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "二分比较次数", value: String(2 * Math.ceil(Math.log2(n + 1))), changed: true }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "取舍：正确性优先选二分，常数优化再考虑线性。"
  });

  push({
    title: "复杂度回顾",
    description: `线性扫描时间 O(${n})、空间 O(1)；它简单直观，适合一次遍历同时维护多个统计量，但在有序数组上浪费了“可以二分”的结构信息。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "时间", value: `O(${n})`, changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: partitionVisual(nums, { first, last, target }),
    invariant: "总结：能二分就不要线性扫。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0034",
  number: 34,
  order: 65,
  title: "在排序数组中查找元素的第一个和最后一个位置",
  difficulty: "中等",
  categoryId: "binary-search",
  estimatedTime: "30~50 分钟",
  signals: ["找左右边界", "重复元素", "两次二分", "闭开区间模板"],
  tags: ["二分查找", "数组", "重复元素"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0034",
  hrefHot: "problem.html?id=lc0034",
  dataFile: "hot100/data/lc0034.js",
  oneLiner: "用两次 lower_bound 分别求 target 与 target+1 的左边界，右边界减一即可，重复元素再多也不退化。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个按非递减顺序排列的整数数组 nums 和一个目标值 target，请找出 target 在数组中第一次和最后一次出现的下标，返回 [first, last]；如果 target 不存在，返回 [-1, -1]。</p><p>难点不在“找到 target”，而在“找全所有 target”：数组里可能有多个相同的值，必须同时确定最左与最右边界，而且要求 O(log n)，不能从头扫到尾。</p>",
    examples: [
      {
        input: "5,7,7,8,8,10 | 8",
        output: "[3, 4]",
        explanation: "8 出现在下标 3 和 4，第一个位置是 3，最后一个是 4。"
      },
      {
        input: "5,7,7,8,8,10 | 6",
        output: "[-1, -1]",
        explanation: "6 不在数组中；lower_bound(6)=3、lower_bound(7)-1=1，first > last，返回 [-1,-1]。"
      },
      {
        input: "2,2,2,2 | 2",
        output: "[0, 3]",
        explanation: "全部相同：first=0，last=4-1=3，区间长度为 4。"
      }
    ],
    constraints: [
      "1 ≤ nums.length ≤ 20（教学演示上限）：长度越大，二分轮数越多，但仍是 O(log n)。",
      "nums 非递减：允许重复，这正是需要区分左边界与右边界的原因。",
      "target 为整数：只做大小比较；不存在时返回 [-1, -1] 而不是空数组。",
      "要求 O(log n)：线性扫描虽然简单，但重复元素多时会退化，不符合题目要求。"
    ],
    terms: [
      "lower_bound(x)：第一个 nums[i] ≥ x 的下标，范围 0~n。",
      "first：lower_bound(target)。",
      "last：lower_bound(target+1) - 1。",
      "左闭右开 [lo, hi)：hi 是开区间端，循环条件 lo < hi。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“有序数组 + 第一个/最后一个位置”就是左右边界二分，先想 lower_bound，而不是命中就返回。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护 lo 与 hi，使答案在 [lo, hi) 内；nums[mid] &lt; x 时 lo=mid+1，否则 hi=mid，最终 lo 就是第一个不小于 x 的位置。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要额外结构；把同一个 lower_bound 调用两次，参数分别是 target 与 target+1，就能得到闭区间 [first, last]。</p>"
  ],

  analogyHtml:
    "<p>生活类比：在一排按号码排好的储物柜里找连续的一段“7 号柜”。你可以先找第一个不小于 7 的柜子（左边界），再找第一个不小于 8 的柜子并往回退一格（右边界）。</p><ul><li>两次都用同样的“找第一个”动作，只是第二次找 8。</li><li>如果左边界对应的柜子不是 7，说明这段根本不存在。</li></ul><p>配合第 1 张交互图观察 first 与 last 如何夹住重复元素区。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 线性扫描</div><div class=\"compare-body\"><ul><li>从头到尾比较，记录第一次和最后一次出现。</li><li>时间 O(n)，全相同数组也逃不掉。</li><li>虽然能一次得到答案，但没有利用有序性。</li></ul><div class=\"compare-highlight\">冗余来源：每个不等于 target 的元素都被白白比较。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 两次 lower_bound</div><div class=\"compare-body\"><ul><li>first = lower_bound(target)。</li><li>last = lower_bound(target+1) - 1。</li><li>时间 O(log n)，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：有序性让“第一个不小于 x 的位置”可以二分求得。</div></div></div>",

  insightHtml:
    "<p>状态定义：lower_bound(x) 返回第一个满足 nums[i] ≥ x 的下标。转移：mid = ⌊(lo+hi)/2⌋；若 nums[mid] &lt; x，则 lo = mid+1；否则 hi = mid。循环结束时 lo=hi，就是答案。</p><p>为什么 last 能复用：所有等于 target 的元素都满足 ≥ target 且 &lt; target+1，所以它们的区间正好是 [lower_bound(target), lower_bound(target+1))，右端点减一即为最后一个位置。</p>",

  proofHtml:
    "<p>初始化：lo=0、hi=n，区间覆盖全部可能答案，且 x 不存在时答案 n 也在区间内。</p><p>保持：若 nums[mid] &lt; x，mid 及其左边都不可能是第一个 ≥ x 的位置，lo=mid+1 安全；否则 mid 可能是答案，hi=mid 保留它。两种更新都不会丢掉答案。</p><p>终止：lo=hi 时区间为空，lo 左侧全小于 x、右侧全大于等于 x，所以 lo 是 lower_bound。两次调用后 first ≤ last 当且仅当 target 存在。</p>",

  walkthroughHtml:
    "<ol><li>nums=[5,7,7,8,8,10]，target=8。</li><li>第一次 lower_bound(8)：lo=0、hi=6。</li><li>mid=3，nums[3]=8 ≥ 8 → hi=3；mid=1，nums[1]=7 &lt; 8 → lo=2；mid=2，nums[2]=7 &lt; 8 → lo=3；返回 first=3。</li><li>第二次 lower_bound(9)：mid=3，8 &lt; 9 → lo=4；mid=5，10 ≥ 9 → hi=5；mid=4，8 &lt; 9 → lo=5；返回 5。</li><li>last = 5 - 1 = 4，答案 [3, 4]。</li><li>若 target=6：first=3，lower_bound(7)=2，last=1，first &gt; last，返回 [-1,-1]。</li><li>若全为 2、target=2：first=0，lower_bound(3)=4，last=3，答案 [0,3]。</li></ol>",

  complexity: {
    time: "O(log n)",
    space: "O(1)",
    best: "O(1)：边界恰好落在第一个 mid 上",
    worst: "O(log n)：两次二分，每轮区间减半",
    amortized: "不适用：没有均摊结构",
    reason: "两次 lower_bound 各 O(log n)，常数个下标变量；不复制数组、不递归。",
    prerequisites: ["数组有序", "lower_bound 边界不变量"],
    signals: ["左右边界", "重复元素", "两次二分"]
  },

  figures: [
    {
      id: "fig-34-bounds",
      title: "左右边界：first 与 last 如何夹住重复元素区",
      instruction: "切换视角查看 lower_bound 与 upper_bound 的搜索方向，点击热点理解 first 与 last 的关系。",
      caption: "以 nums=[5,7,7,8,8,10]、target=8 为例：first=3，last=4。",
      svgModes: [
        {
          id: "first",
          label: "左边界：第一个 ≥ target",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="左边界 lower_bound">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">lower_bound(8)：nums = [5, 7, 7, 8, 8, 10]</text>
<g>
<rect x="60" y="76" width="100" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="110" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
<rect x="170" y="76" width="100" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="220" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
<rect x="280" y="76" width="100" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="330" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
<rect x="390" y="76" width="100" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="440" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
<rect x="500" y="76" width="100" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="550" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
<rect x="610" y="76" width="100" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="660" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">10</text>
</g>
<g class="diagram-hotspot" data-hotspot="first-cut" tabindex="0" role="button">
<rect x="40" y="150" width="330" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">first = 3：第一个 8</text>
<text x="205" y="198" text-anchor="middle" font-size="10" fill="var(--text-secondary)">左侧 5、7、7 全部小于 8</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-small" tabindex="0" role="button">
<rect x="390" y="150" width="330" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">[0, first) 全部 &lt; target</text>
<text x="555" y="198" text-anchor="middle" font-size="10" fill="var(--text-secondary)">二分时这些位置被 hi 淘汰</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-ge" tabindex="0" role="button">
<rect x="40" y="236" width="330" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">[first, n) 全部 ≥ target</text>
<text x="205" y="284" text-anchor="middle" font-size="10" fill="var(--text-secondary)">包含第二个 8 和 10</text>
</g>
<g class="diagram-hotspot" data-hotspot="mid-shrink" tabindex="0" role="button">
<rect x="390" y="236" width="330" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] ≥ 8 时 hi = mid</text>
<text x="555" y="284" text-anchor="middle" font-size="10" fill="var(--text-secondary)">保留 mid，继续向左收缩</text>
</g>
</svg>`,
          hotspots: [
            { id: "first-cut", title: "first 分界", detail: "first=3 是第一个等于 8 的位置，也是第一个大于等于 8 的位置；lower_bound 不区分“等于”还是“大于”，它只找分界线，所以对不存在的值同样有效。", relatedFrame: "trace" },
            { id: "left-small", title: "左侧全小", detail: "下标 0~2 的值 5、7、7 都小于 8，二分中每次 nums[mid] < 8 都会把 lo 推到 mid+1，这段区域因此被永久排除，不会再出现在搜索区间里，也不可能是答案。", relatedFrame: "trace" },
            { id: "right-ge", title: "右侧全大等于", detail: "从 first 开始的值都大于等于 8，包括第二个 8 与 10；所以 lower_bound(9) 会直接跳过两个 8，停在 10 的下标 5，这正是求右边界的关键。", relatedFrame: "trace" },
            { id: "mid-shrink", title: "hi = mid 而不是 mid-1", detail: "当 nums[mid] ≥ 8 时，mid 本身可能就是第一个答案，因此只能把开区间右端收到 mid；若写成 mid-1，恰好命中第一个 8 时会把它丢掉。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "last",
          label: "右边界：lower_bound(target+1)-1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="右边界 upper_bound">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">lower_bound(9)：第一个 ≥ 9 的位置是 5</text>
<g>
<rect x="60" y="76" width="100" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="110" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
<rect x="170" y="76" width="100" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="220" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
<rect x="280" y="76" width="100" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="330" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
<rect x="390" y="76" width="100" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="440" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
<rect x="500" y="76" width="100" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="550" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
<rect x="610" y="76" width="100" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="660" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">10</text>
</g>
<g class="diagram-hotspot" data-hotspot="upper-cut" tabindex="0" role="button">
<rect x="40" y="150" width="330" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">upper = 5：第一个 ≥ 9</text>
<text x="205" y="198" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两个 8 都小于 9，被跳过</text>
</g>
<g class="diagram-hotspot" data-hotspot="last-minus" tabindex="0" role="button">
<rect x="390" y="150" width="330" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">last = upper - 1 = 4</text>
<text x="555" y="198" text-anchor="middle" font-size="10" fill="var(--text-secondary)">upper 的前一格就是最后一个 8</text>
</g>
<g class="diagram-hotspot" data-hotspot="empty-case" tabindex="0" role="button">
<rect x="40" y="236" width="330" height="66" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="205" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">不存在时 first &gt; last</text>
<text x="205" y="284" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例如 target=6：first=3，last=1</text>
</g>
<g class="diagram-hotspot" data-hotspot="same-fn" tabindex="0" role="button">
<rect x="390" y="236" width="330" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="555" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">同一个 lower_bound 复用两次</text>
<text x="555" y="284" text-anchor="middle" font-size="10" fill="var(--text-secondary)">参数分别为 target 与 target+1</text>
</g>
</svg>`,
          hotspots: [
            { id: "upper-cut", title: "upper 分界", detail: "lower_bound(9)=5：第一个大于等于 9 的是 10；两个 8 都小于 9，所以会被二分整体跳过，这一步与求左边界用的是完全相同的函数。", relatedFrame: "trace" },
            { id: "last-minus", title: "last = upper - 1", detail: "所有等于 8 的元素都落在半开区间 [3, 5) 内，右端点减一得 last=4；用开区间理解：重复元素区是 [first, upper)，闭区间右端就是 upper-1。", relatedFrame: "trace" },
            { id: "empty-case", title: "不存在时交叉", detail: "target=6 时：first=lower_bound(6)=2，因为下标 2 的 7 是第一个大于等于 6 的元素；upper=lower_bound(7)=2，正好指向同一个 7；last=upper-1=1。于是 first=2 大于 last=1，区间为空，应返回 [-1,-1]，绝不能把倒序的 [2,1] 当成答案。", relatedFrame: "trace" },
            { id: "same-fn", title: "函数复用", detail: "两次调用只差参数：target 求左边界，target+1 求右边界；这样代码只有一份 lower_bound，边界逻辑不容易写错，也方便单独测试。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "线性扫描：逐个记录",
        afterLabel: "两次二分：O(log n)",
        sliderLabel: "对比滑杆：拖动查看两种做法在全相同数组上的代价差异",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"线性扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">线性扫描：[2,2,2,2] 要看 4 次</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">n 越大越慢，重复元素再多也不省</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(n)</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"两次二分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">两次二分：[2,2,2,2] 只需几轮</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">first=0，upper=4，last=3</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log n)</text></svg>"
      }
    },
    {
      id: "fig-34-templates",
      title: "重复元素区与两套边界模板",
      instruction: "切换视角查看重复元素区间与闭区间/左闭右开写法，点击热点对比 mid 命中后的不同处理。",
      caption: "以 [5,7,7,8,8,10]、target=8 为例：区间 [3,4]，两套模板都要继续收缩。",
      svgModes: [
        {
          id: "block",
          label: "重复元素区：[first, last]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="重复元素区间">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">重复元素区 [3, 4]，长度 4 - 3 + 1 = 2</text>
<rect x="350" y="76" width="240" height="60" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="470" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">8 &nbsp; 8</text>
<text x="350" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">first = 3</text>
<text x="590" y="160" text-anchor="middle" font-size="11" fill="var(--text-secondary)">last = 4</text>
<g class="diagram-hotspot" data-hotspot="block-left" tabindex="0" role="button">
<rect x="40" y="180" width="330" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">左端 first：lower_bound(target)</text>
<text x="205" y="226" text-anchor="middle" font-size="10" fill="var(--text-secondary)">第一个 ≥ 8 的位置</text>
</g>
<g class="diagram-hotspot" data-hotspot="block-right" tabindex="0" role="button">
<rect x="390" y="180" width="330" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">右端 last：upper - 1</text>
<text x="555" y="226" text-anchor="middle" font-size="10" fill="var(--text-secondary)">upper = 第一个 ≥ 9 的位置</text>
</g>
<g class="diagram-hotspot" data-hotspot="block-len" tabindex="0" role="button">
<rect x="40" y="256" width="330" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="280" text-anchor="middle" font-size="12" fill="var(--text-primary)">长度 = last - first + 1</text>
<text x="205" y="302" text-anchor="middle" font-size="10" fill="var(--text-secondary)">本例 4 - 3 + 1 = 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="block-empty" tabindex="0" role="button">
<rect x="390" y="256" width="330" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="555" y="280" text-anchor="middle" font-size="12" fill="var(--text-primary)">空区间：first &gt; last</text>
<text x="555" y="302" text-anchor="middle" font-size="10" fill="var(--text-secondary)">返回 [-1, -1] 而不是 []</text>
</g>
</svg>`,
          hotspots: [
            { id: "block-left", title: "左端点", detail: "first 只由 lower_bound(target) 决定，与右边有没有更多 target 无关；重复元素再多，左端点也不会被后面的命中影响，这是它与“命中即返回”的最大区别。", relatedFrame: "trace" },
            { id: "block-right", title: "右端点", detail: "last 用 upper_bound 减一：upper 是第一个大于 target 的位置，它前面一格必然是最后一个 target；若 target 不存在，upper 可能恰好等于 first，从而得到空区间。", relatedFrame: "trace" },
            { id: "block-len", title: "区间长度", detail: "长度等于 last-first+1，可以顺带验证答案：长度大于 0 说明目标存在；题目只要求返回端点，但长度在统计频率、合并区间时很有用。", relatedFrame: "trace" },
            { id: "block-empty", title: "空区间", detail: "first 与 last 交叉时区间为空，应返回 [-1,-1]；注意不能返回 [first,last] 这样的倒序区间，也不能返回空数组，否则调用方无法区分“不存在”和“格式错误”。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "templates",
          label: "闭区间 vs 左闭右开",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两套边界模板">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="closed-t" tabindex="0" role="button">
<rect x="40" y="60" width="330" height="110" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="86" text-anchor="middle" font-size="12" fill="var(--text-primary)">闭区间模板</text>
<text x="205" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">while lo &lt;= hi</text>
<text x="205" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">hi = mid - 1</text>
<text x="205" y="154" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi 初值 n-1</text>
</g>
<g class="diagram-hotspot" data-hotspot="open-t" tabindex="0" role="button">
<rect x="390" y="60" width="330" height="110" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="86" text-anchor="middle" font-size="12" fill="var(--text-primary)">左闭右开模板</text>
<text x="555" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">while lo &lt; hi</text>
<text x="555" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">hi = mid</text>
<text x="555" y="154" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi 初值 n</text>
</g>
<g class="diagram-hotspot" data-hotspot="hit-first" tabindex="0" role="button">
<rect x="40" y="190" width="680" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="212" text-anchor="middle" font-size="12" fill="var(--text-primary)">命中 target 时都不能直接返回：左边界还要继续向左收缩</text>
<text x="380" y="232" text-anchor="middle" font-size="10" fill="var(--text-secondary)">闭区间写 hi=mid-1，开区间写 hi=mid</text>
</g>
<g class="diagram-hotspot" data-hotspot="hit-last" tabindex="0" role="button">
<rect x="40" y="262" width="680" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">求右边界时把参数换成 target+1，再减一</text>
<text x="380" y="306" text-anchor="middle" font-size="10" fill="var(--text-secondary)">同一个 lower_bound，两次调用即可</text>
</g>
</svg>`,
          hotspots: [
            { id: "closed-t", title: "闭区间写法", detail: "hi 从 n-1 开始，循环条件 lo ≤ hi，收缩时两端都加减一；它直观，但命中 target 时写 hi=mid-1 会跳过当前 mid，需要先确认当前 mid 不是答案，否则会漏掉唯一元素。", relatedFrame: "trace" },
            { id: "open-t", title: "左闭右开写法", detail: "hi 从 n 开始，循环条件 lo < hi，nums[mid] ≥ x 时 hi=mid；因为 mid 仍留在区间里，不会丢掉第一个答案，边界处理更统一，也不存在越界访问 nums[n] 的风险。", relatedFrame: "trace" },
            { id: "hit-first", title: "命中不返回", detail: "无论哪套模板，nums[mid] 等于 target 时都不能直接 return；左边界要求继续往左找，右边界则改成找 target+1 的第一个位置，命中只是收缩的信号。", relatedFrame: "trace" },
            { id: "hit-last", title: "右边界复用", detail: "upper_bound(target) 等价于 lower_bound(target+1)，所以只需写一份函数并调用两次；last 等于 upper-1，这一步把半开区间 [first, upper) 转成题目要求的闭区间 [first, last]，长度也随之为 last-first+1。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-two-bounds",
      title: "主解法 trace：两次 lower_bound 求左右边界",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示两次 lower_bound：第一次以 target 为参数求 first，第二次以 target+1 为参数求 upper，再减一得到 last。与线性扫描对照场景相比，它在全相同数组上依然是 O(log n)，并在第一次比较时提出预测问题。",
      presets: [
        { label: "常规：重复 8", value: "5,7,7,8,8,10 | 8", explanation: "常规用例，first=3，upper=5，last=4，返回 [3,4]。" },
        { label: "边界：单元素且不存在", value: "1 | 0", explanation: "边界用例，first=0，upper=0，last=-1，first>last，返回 [-1,-1]。" },
        { label: "反直觉：全部相同", value: "2,2,2,2 | 2", explanation: "反直觉用例，first=0，upper=4，last=3，返回 [0,3]。" }
      ],
      inputHint: {
        hint: "输入格式：升序整数数组 | target",
        placeholder: "例如: 5,7,7,8,8,10 | 8",
        example: "5,7,7,8,8,10 | 8",
        limits: "数组长度 1~20，元素与 target 为 -1000~1000 的整数；空串、未排序、非整数都返回 ok:false。"
      },
      parseInput: parseLc0034Input,
      code: {
        py: "def search_range(nums, target):\n    n = len(nums)\n\n    def lower_bound(x):\n        lo, hi = 0, n\n        while lo < hi:\n            mid = (lo + hi) // 2\n            if nums[mid] < x:\n                lo = mid + 1\n            else:\n                hi = mid\n        return lo\n\n    first = lower_bound(target)\n    last = lower_bound(target + 1) - 1\n    if first > last:\n        return [-1, -1]\n    return [first, last]",
        js: "function searchRange(nums, target) {\n  const n = nums.length;\n  const lowerBound = (x) => {\n    let lo = 0;\n    let hi = n;\n    while (lo < hi) {\n      const mid = Math.floor((lo + hi) / 2);\n      if (nums[mid] < x) {\n        lo = mid + 1;\n      } else {\n        hi = mid;\n      }\n    }\n    return lo;\n  };\n  const first = lowerBound(target);\n  const last = lowerBound(target + 1) - 1;\n  if (first > last) {\n    return [-1, -1];\n  }\n  return [first, last];\n}"
      },
      lineNotes: {
        py: {
          "2": "先缓存长度，闭包中直接使用。",
          "4": "lower_bound 只依赖参数 x，左右边界共用。",
          "5": "左闭右开初始化，hi 可以等于 n。",
          "6": "区间非空时继续。",
          "8": "严格小于才淘汰左半。",
          "11": "否则保留 mid，只收缩右端。",
          "14": "第一次调用求左边界。",
          "15": "第二次用 target+1，再减一得到右边界。",
          "16": "交叉说明不存在。"
        },
        js: {
          "3": "箭头函数闭包捕获 n。",
          "5": "hi 初值是长度。",
          "6": "循环条件 <。",
          "9": "左半淘汰。",
          "11": "右半收缩到 mid。",
          "16": "求左边界。",
          "17": "求右边界并减一。",
          "18": "交叉判定。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：lower_bound 过程中，lo 左侧全部小于 x，hi 右侧全部大于等于 x。",
      quizPromptCount: 1,
      ariaLabel: "左右边界动画舞台：数组格子、lo/hi/mid 指针与 first/last 辅助行同步。"
    },
    {
      id: "scene-contrast-linear",
      title: "对照：线性扫描一次记录首末位置",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "该场景用 partition-search 演示线性扫描：从左到右逐个比较，第一次命中记录 first，之后每次命中更新 last。它与两次二分的 trace 形成对照：代码更短，但时间是 O(n)，全相同数组时会退化。",
      presets: [
        { label: "常规：重复 8", value: "5,7,7,8,8,10 | 8", explanation: "常规用例，扫描两次命中，得到 [3,4]。" },
        { label: "边界：单元素且不存在", value: "1 | 0", explanation: "边界用例，一次比较后 first 与 last 都为 -1。" },
        { label: "反直觉：全部相同", value: "2,2,2,2 | 2", explanation: "反直觉用例，每次命中都更新 last，最终 [0,3]。" }
      ],
      inputHint: {
        hint: "输入格式：升序整数数组 | target",
        placeholder: "例如: 2,2,2,2 | 2",
        example: "2,2,2,2 | 2",
        limits: "数组长度 1~20，元素与 target 为 -1000~1000 的整数；空串、未排序、非整数都返回 ok:false。"
      },
      parseInput: parseLc0034Input,
      code: {
        py: "def search_range_linear(nums, target):\n    first, last = -1, -1\n    for i in range(len(nums)):\n        if nums[i] == target:\n            if first == -1:\n                first = i\n            last = i\n    return [first, last]",
        js: "function searchRangeLinear(nums, target) {\n  let first = -1;\n  let last = -1;\n  for (let i = 0; i < nums.length; i += 1) {\n    if (nums[i] === target) {\n      if (first === -1) {\n        first = i;\n      }\n      last = i;\n    }\n  }\n  return [first, last];\n}"
      },
      lineNotes: {
        py: {
          "2": "用 -1 表示还没找到。",
          "3": "逐个下标扫描。",
          "4": "只在等于 target 时处理。",
          "5": "第一次命中才写 first。",
          "7": "last 每次都更新。",
          "8": "返回闭区间或 [-1,-1]。"
        },
        js: {
          "2": "first 初值 -1。",
          "3": "last 初值 -1。",
          "4": "遍历所有元素。",
          "6": "第一次命中判定。",
          "9": "last 持续后移。",
          "12": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：扫描过的前缀中，[first,last] 恰好覆盖所有已出现的 target。",
      quizPromptCount: 1,
      ariaLabel: "线性扫描动画舞台：数组行、下标行与 first/last 分割线同步。"
    }
  ],

  pitfalls: [
    {
      title: "找到 target 就直接返回 mid",
      badHtml: "<p>错误做法：nums[mid] === target 时立刻 return [mid, mid] 或 return mid。</p>",
      goodHtml: "<p>正确做法：继续收缩求左边界，再用 target+1 求右边界。</p>",
      badCode: "if (nums[mid] === target) return mid;",
      goodCode: "if (nums[mid] < x) lo = mid + 1;\nelse hi = mid; // 命中也不返回",
      why: "重复元素时任意一个命中都不是“第一个”或“最后一个”，必须把边界收完。"
    },
    {
      title: "右边界用 lower_bound(target) - 1",
      badHtml: "<p>错误做法：last = lower_bound(target) - 1。</p>",
      goodHtml: "<p>正确做法：last = lower_bound(target + 1) - 1。</p>",
      badCode: "const last = lowerBound(target) - 1; // 永远小于 first",
      goodCode: "const last = lowerBound(target + 1) - 1;",
      why: "lower_bound(target) 返回的是第一个 target，减一落在它前面，得到的不是最后一个 target。"
    },
    {
      title: "不存在时返回 [first, last] 倒序区间",
      badHtml: "<p>错误做法：不检查 first &gt; last，直接返回 [first, last]。</p>",
      goodHtml: "<p>正确做法：first &gt; last 时返回 [-1, -1]。</p>",
      badCode: "return [first, last]; // target 不存在时得到 [3,1]",
      goodCode: "if (first > last) return [-1, -1];\nreturn [first, last];",
      why: "题目要求不存在时返回 [-1,-1]；倒序区间既不符合约定，也会让调用方误以为存在。"
    }
  ],

  interview: [
    {
      question: "为什么 last 可以用 lower_bound(target+1)-1 得到？",
      answer:
        "因为所有等于 target 的元素都满足 ≥target 且 <target+1，它们构成半开区间 [lower_bound(target), lower_bound(target+1))；右端点减一就是最后一个 target。",
      followUp: "如果值域是浮点数，还能用 target+1 吗？"
    },
    {
      question: "两次二分与一次“命中后向两边扩展”相比，复杂度差在哪？",
      answer:
        "向两边扩展在重复元素极多时是 O(n)（例如全相同数组），而两次二分始终 O(log n)。面试中应先给两次二分的版本，再讨论扩展法的适用场景。",
      followUp: "什么情况下扩展法反而更快？"
    },
    {
      question: "lower_bound 的循环条件为什么是 lo < hi 而不是 ≤？",
      answer:
        "因为区间定义为左闭右开 [lo, hi)：hi 指向“最后一个候选之后”，lo=hi 时区间已空，答案就是 lo；若用 ≤ 会访问 nums[hi]，当 hi=n 时越界。",
      followUp: "闭区间模板要如何改才能得到同样的结果？"
    }
  ],

  quiz: [
    {
      question: "[5,7,7,8,8,10] 中 8 的 last 等于？",
      options: ["4", "3", "5"],
      answerIndex: 0,
      explanation: "lower_bound(9)=5，减一得 4，即最后一个 8。"
    },
    {
      question: "target 不存在时 first 与 last 的关系是？",
      options: ["first > last", "first == last", "first < last"],
      answerIndex: 0,
      explanation: "两个边界交叉，区间为空，应返回 [-1,-1]。"
    },
    {
      question: "lower_bound(x) 返回的是？",
      options: ["第一个 ≥ x 的下标", "第一个 > x 的下标", "最后一个 = x 的下标"],
      answerIndex: 0,
      explanation: "lower_bound 找的是不小于 x 的第一个位置。"
    },
    {
      question: "全相同数组 [2,2,2,2] 上两次二分的复杂度是？",
      options: ["O(log n)", "O(n)", "O(n log n)"],
      answerIndex: 0,
      explanation: "重复元素不会让二分退化，每次区间仍然减半。"
    }
  ],

  relatedProblems: [
    { id: "lc0035", reason: "搜索插入位置就是 lower_bound 的直接应用，本题在此基础上再做一次 upper_bound。" },
    { id: "lc0074", reason: "同为有序结构上的二分，只是把一维下标换成了二维矩阵坐标。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
