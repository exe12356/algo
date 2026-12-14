/* ==========================================================================
   lc0033.js — LeetCode Hot 100 内容模块（搜索旋转排序数组）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：单次二分 + “哪半有序”判断；对照：先找断点再二分
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NUMS = 16;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "4,5,6,7,0,1,2 | 0" 或 { nums: [...], target }。
 * 空串、非法字符、超长、非旋转有序、重复元素都返回温和中文错误，绝不抛异常。
 */
function parseLc0033Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“旋转有序数组 | target”，例如：4,5,6,7,0,1,2 | 0" };
    }
    let nums = null;
    let target = null;

    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.nums)) {
        return { ok: false, error: "对象输入需要 nums 数组与 target 整数，例如 { nums: [4,5,6,7,0,1,2], target: 0 }。" };
      }
      nums = raw.nums.slice();
      target = raw.target;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { nums, target } 对象，或使用“4,5,6,7,0,1,2 | 0”字符串格式。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“旋转有序数组 | target”书写，例如：4,5,6,7,0,1,2 | 0" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长：数组最多 ${MAX_NUMS} 个整数，请精简后再试。` };
      }
      const pieces = text.split("|");
      if (pieces.length !== 2) {
        return { ok: false, error: "格式错误：请用“|”分隔数组与 target，例如：4,5,6,7,0,1,2 | 0" };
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
    const seen = new Set();
    for (let i = 0; i < nums.length; i += 1) {
      if (!Number.isInteger(nums[i]) || nums[i] < MIN_VALUE || nums[i] > MAX_VALUE) {
        return { ok: false, error: `元素 ${nums[i]} 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
      }
      if (seen.has(nums[i])) {
        return { ok: false, error: `元素 ${nums[i]} 重复：本题约定元素互不相同，否则“哪半有序”的判断会失效。` };
      }
      seen.add(nums[i]);
    }
    let descents = 0;
    for (let i = 1; i < nums.length; i += 1) {
      if (nums[i] < nums[i - 1]) descents += 1;
    }
    if (descents > 1) {
      return { ok: false, error: "数组不是旋转有序：最多只允许出现一处下降，例如 4,5,6,7,0,1,2。" };
    }
    return { ok: true, data: { nums, target } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“旋转有序数组 | target”书写。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** array 载荷：搜索区间外变灰，mid 高亮，命中位置单独标出。 */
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
    auxRows.push({ title: "答案", items: [o.answer >= 0 ? `下标 ${o.answer}` : "未找到，返回 -1"] });
  }
  return { type: "array", items, pointers, auxRows };
}

/** line-chart 载荷：把旋转数组画成折线，断点与搜索窗口一目了然。 */
function chartVisual(nums, opts) {
  const o = opts || {};
  const n = nums.length;
  const points = nums.map((value, index) => {
    let state = "idle";
    if (Number.isInteger(o.lo) && Number.isInteger(o.hi) && index >= o.lo && index <= o.hi) state = "done";
    if (index === o.mid) state = "swap";
    if (index === o.answer) state = "active";
    if (index === o.pivot) state = "error";
    return { x: index, value, label: `a[${index}]`, state, role: index === o.pivot ? "min" : "" };
  });
  const segments = [];
  if (Number.isInteger(o.pivot)) {
    if (o.pivot > 0) segments.push({ start: 0, end: o.pivot - 1, label: `左段升序 ${nums[0]}~${nums[o.pivot - 1]}`, state: "done" });
    segments.push({ start: o.pivot, end: n - 1, label: `右段升序 ${nums[o.pivot]}~${nums[n - 1]}`, state: "active" });
  }
  const annotations = [];
  if (Number.isInteger(o.pivot)) annotations.push({ pointIndex: o.pivot, text: `断点：最小值 ${nums[o.pivot]} @ ${o.pivot}`, state: "active" });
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
  const target = data.target;
  const n = nums.length;
  const steps = [];
  let lo = 0;
  let hi = n - 1;
  let mid = null;
  let answer = -1;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：target=${target}，数组长度 n=${n}`,
    description: `数组 [${nums.join(", ")}] 由两段升序拼接而成，target=${target}。搜索区间先取整个数组 [0, ${hi}]，每轮比较后至少砍掉一半。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "n", value: String(n), changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, target }),
    invariant: "答案可能是 0~n-1 中任意下标，也可能不存在；搜索区间始终包含所有可能答案。"
  });

  let descentAt = -1;
  for (let i = 1; i < n; i += 1) {
    if (nums[i] < nums[i - 1]) {
      descentAt = i;
      break;
    }
  }
  push({
    title: descentAt >= 0 ? `旋转断点在下标 ${descentAt}：${nums[descentAt - 1]} → ${nums[descentAt]}` : "数组没有下降点：本身就是升序",
    description:
      descentAt >= 0
        ? `从左往右扫，唯一一次下降发生在这里：nums[${descentAt - 1}]=${nums[descentAt - 1]} 大于 nums[${descentAt}]=${nums[descentAt]}。断点左边、右边各自升序，这就是“旋转”二分的全部资本。`
        : `nums 从 ${nums[0]} 到 ${nums[n - 1]} 一路不降，等于没有旋转；下面的“哪半有序”判断依然成立，只是断点不存在。`,
    codeLines: { py: [7], js: [7] },
    variables: [
      { name: "断点", value: descentAt >= 0 ? String(descentAt) : "无", changed: true }
    ],
    visual: arrayVisual(nums, { lo, hi, target }),
    invariant: "旋转数组的性质：至多一个下降点，下降点两侧各自严格升序。"
  });

  while (lo <= hi) {
    push({
      title: `检查 lo=${lo} ≤ hi=${hi}，区间非空`,
      description: `[${lo}, ${hi}] 里还有 ${hi - lo + 1} 个元素；只要区间非空，target=${target} 就可能藏在其中。`,
      codeLines: { py: [3], js: [4] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "区间长度", value: String(hi - lo + 1), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, target }),
      invariant: "不变量：区间 [lo, hi] 之外的下标都已证明不是答案。"
    });

    mid = Math.floor((lo + hi) / 2);
    const leftSorted = nums[lo] <= nums[mid];
    push({
      title: `取中点 mid=⌊(${lo}+${hi})/2⌋=${mid}，nums[${mid}]=${nums[mid]}`,
      description: `mid=${mid} 把区间分成两半；关键判断是 nums[lo]=${nums[lo]} 与 nums[mid]=${nums[mid]} 的大小关系，它决定哪一半一定升序。`,
      codeLines: { py: [4, 7], js: [5, 7] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: arrayVisual(nums, { lo, hi, mid, target }),
      invariant: `不变量：至少有一半 [${lo}, ${mid}] 或 [${mid}, ${hi}] 是升序的。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `此时 lo=${lo}、mid=${mid}、hi=${hi}，nums[lo]=${nums[lo]}、nums[mid]=${nums[mid]}：哪一半一定有序？`,
            options: ["左半 [lo, mid] 一定有序", "右半 [mid, hi] 一定有序", "两半都可能无序"],
            answerIndex: leftSorted ? 0 : 1,
            explanation: leftSorted
              ? `因为 nums[lo]=${nums[lo]} ≤ nums[mid]=${nums[mid]}，断点不可能落在 [lo, mid] 内部，所以左半升序。`
              : `因为 nums[lo]=${nums[lo]} > nums[mid]=${nums[mid]}，断点一定在 mid 左边，所以右半 [mid, hi] 升序。`
          }
    });
    quizPlaced = true;

    if (nums[mid] === target) {
      answer = mid;
      push({
        title: `命中：nums[${mid}]=${target}，返回 ${mid}`,
        description: `mid=${mid} 处的值正好等于 target=${target}，直接返回下标 ${mid}；旋转数组里元素唯一，所以这就是唯一答案。`,
        codeLines: { py: [5, 6], js: [6] },
        variables: [
          { name: "nums[mid]", value: String(nums[mid]), changed: true },
          { name: "返回值", value: String(mid), changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi, mid, target, answer: mid, showAnswer: true }),
        invariant: `不变量：返回 ${mid} 前已确认 nums[${mid}] === target。`
      });
      break;
    }

    if (leftSorted) {
      push({
        title: `左半 [${lo}, ${mid}] 升序：判断 target 是否落在其中`,
        description: `由于 nums[${lo}]=${nums[lo]} ≤ nums[${mid}]=${nums[mid]}，左半单调递增；只要 nums[lo] ≤ target < nums[mid]，target 就只能在这个有序段里。`,
        codeLines: { py: [7, 8], js: [7, 8] },
        variables: [
          { name: "左半", value: `[${lo}, ${mid}]`, changed: true },
          { name: "范围", value: `${nums[lo]} ~ ${nums[mid]}`, changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi, mid, target }),
        invariant: "不变量：有序段内的元素可以直接用大小比较判定是否包含 target。"
      });
      if (nums[lo] <= target && target < nums[mid]) {
        push({
          title: `target=${target} 在左半：hi = mid - 1 = ${mid - 1}`,
          description: `target=${target} 落在 [${nums[lo]}, ${nums[mid]}) 内，右半不可能是答案；hi 从 ${hi} 收缩到 ${mid - 1}。`,
          codeLines: { py: [9], js: [9] },
          variables: [
            { name: "hi", value: `${hi} → ${mid - 1}`, changed: true }
          ],
          visual: arrayVisual(nums, { lo, hi: mid - 1, mid, target }),
          invariant: "不变量：新的 [lo, hi] 仍然包含 target。"
        });
        hi = mid - 1;
      } else {
        push({
          title: `target=${target} 不在左半：lo = mid + 1 = ${mid + 1}`,
          description: `target=${target} 不在 [${nums[lo]}, ${nums[mid]}) 内，左半整体淘汰；lo 从 ${lo} 跳到 ${mid + 1}。`,
          codeLines: { py: [11], js: [11] },
          variables: [
            { name: "lo", value: `${lo} → ${mid + 1}`, changed: true }
          ],
          visual: arrayVisual(nums, { lo: mid + 1, hi, mid, target }),
          invariant: "不变量：新的 [lo, hi] 仍然包含 target。"
        });
        lo = mid + 1;
      }
    } else {
      push({
        title: `右半 [${mid}, ${hi}] 升序：判断 target 是否落在其中`,
        description: `因为 nums[${lo}]=${nums[lo]} > nums[${mid}]=${nums[mid]}，断点在左半，所以右半单调递增；只要 nums[mid] < target ≤ nums[hi]，答案就在右半。`,
        codeLines: { py: [12, 13], js: [13, 14] },
        variables: [
          { name: "右半", value: `[${mid}, ${hi}]`, changed: true },
          { name: "范围", value: `${nums[mid]} ~ ${nums[hi]}`, changed: true }
        ],
        visual: arrayVisual(nums, { lo, hi, mid, target }),
        invariant: "不变量：有序段内的元素可以直接用大小比较判定是否包含 target。"
      });
      if (nums[mid] < target && target <= nums[hi]) {
        push({
          title: `target=${target} 在右半：lo = mid + 1 = ${mid + 1}`,
          description: `target=${target} 落在 (${nums[mid]}, ${nums[hi]}] 内，左半包括 mid 都可以淘汰；lo 从 ${lo} 跳到 ${mid + 1}。`,
          codeLines: { py: [14], js: [15] },
          variables: [
            { name: "lo", value: `${lo} → ${mid + 1}`, changed: true }
          ],
          visual: arrayVisual(nums, { lo: mid + 1, hi, mid, target }),
          invariant: "不变量：新的 [lo, hi] 仍然包含 target。"
        });
        lo = mid + 1;
      } else {
        push({
          title: `target=${target} 不在右半：hi = mid - 1 = ${mid - 1}`,
          description: `target=${target} 不在 (${nums[mid]}, ${nums[hi]}] 内，右半整体淘汰；hi 从 ${hi} 收缩到 ${mid - 1}。`,
          codeLines: { py: [16], js: [17] },
          variables: [
            { name: "hi", value: `${hi} → ${mid - 1}`, changed: true }
          ],
          visual: arrayVisual(nums, { lo, hi: mid - 1, mid, target }),
          invariant: "不变量：新的 [lo, hi] 仍然包含 target。"
        });
        hi = mid - 1;
      }
    }
  }

  const found = answer;
  push({
    title: found >= 0 ? `结束：返回 ${found}` : `结束：lo=${lo} > hi=${hi}，返回 -1`,
    description:
      found >= 0
        ? `循环在 mid=${found} 命中后结束，答案下标是 ${found}。`
        : `区间已经为空，target=${target} 不在数组中；lo=${lo}、hi=${hi} 是最后收缩的结果。`,
    codeLines: { py: [17], js: [21] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "返回值", value: String(found), changed: true }
    ],
    visual: arrayVisual(nums, { lo: Math.min(lo, n - 1), hi: Math.min(hi, n - 1), target, answer: found, showAnswer: true }),
    invariant: "终止状态：要么命中，要么区间为空，两种情况下都不再存在未检查的元素。"
  });

  push({
    title: "答案核对：与线性扫描结果一致",
    description: `线性扫描会逐个比较 ${n} 个元素，得到同样的答案 ${found}；二分只看了少量中点。target=${target} ${found >= 0 ? `出现在下标 ${found}` : "不存在"}。`,
    codeLines: { py: [5], js: [6] },
    variables: [
      { name: "线性最坏", value: String(n), changed: false },
      { name: "答案", value: String(found), changed: false }
    ],
    visual: arrayVisual(nums, { lo: Math.max(0, Math.min(lo, n - 1)), hi: Math.max(0, Math.min(hi, n - 1)), target, answer: found, showAnswer: true }),
    invariant: "两种方法答案相同，差别只在访问次数。"
  });

  push({
    title: "复杂度回顾：每轮至少砍一半",
    description: `区间长度从 ${n} 开始，每轮最多变成原来的一半，最多 ⌈log2(${n})⌉+1 轮；时间 O(log n)，额外空间只有 lo、hi、mid 三个整数，是 O(1)。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "时间", value: "O(log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: arrayVisual(nums, { lo: 0, hi: n - 1, target }),
    invariant: "旋转信息只影响“往哪边收”，不影响每轮减半的性质。"
  });

  if (n === 1) {
    push({
      title: `单元素数组 n=1：区间 [0, 0]`,
      description: `只有一个元素 ${nums[0]}，mid 只能是 0；若它不等于 target=${target}，一轮后 lo=1、hi=0，循环立刻结束并返回 -1。`,
      codeLines: { py: [3], js: [4] },
      variables: [
        { name: "n", value: "1", changed: true },
        { name: "mid", value: "0", changed: true }
      ],
      visual: arrayVisual(nums, { lo: 0, hi: 0, mid: 0, target }),
      invariant: "边界：单元素也必须走完整的一轮比较，不能漏判。"
    });
  }

  const reviews = [
    {
      title: "复盘：被淘汰的一侧为什么安全",
      description: `有序半区的值域是连续的一段；target=${target} 不在其中时，这段所有元素要么更小、要么更大，不可能等于它。n=${n} 时每轮至少淘汰一半，正确性不依赖运气。`,
      codeLines: { py: [8, 13], js: [8, 14] },
      variables: [{ name: "target", value: String(target), changed: false }]
    },
    {
      title: "复盘：mid 与边界的取整",
      description: `mid 用下取整，永远落在 lo 与 hi 之间；区间只剩两个元素时 mid 等于 lo，所以收缩必须把 mid 排除或保留在正确的一侧，否则 n=${n} 的小数组也会死循环。`,
      codeLines: { py: [4], js: [5] },
      variables: [{ name: "mid 规则", value: "⌊(lo+hi)/2⌋", changed: false }]
    },
    {
      title: "复盘：target 不存在时的结局",
      description: `若 target=${target} 不在数组中，每轮仍然淘汰一半，直到 lo 大于 hi；此时区间为空，返回 -1。这个过程最多 ⌈log2(${n})⌉+1 轮，不会漏扫也不会越界。`,
      codeLines: { py: [17], js: [21] },
      variables: [{ name: "答案", value: String(answer), changed: false }]
    },
    {
      title: "复盘：与普通二分的联系",
      description: `如果数组没有旋转，nums[lo] ≤ nums[mid] 恒成立，判断退化为普通二分；n=${n} 时两者的轮数完全相同，旋转只多了一次“哪半有序”的比较。`,
      codeLines: { py: [7], js: [7] },
      variables: [{ name: "数组长度", value: String(n), changed: false }]
    },
    {
      title: "复盘：举一反三",
      description: `同一套“先判有序半区、再查值域”的思路可以解决 n=${n} 的变式：允许重复元素时处理相等分支，找最小值时改为比较 mid 与 hi，面试中要能说清不变量。`,
      codeLines: { py: [3], js: [4] },
      variables: [{ name: "变式", value: "找最小值 / 重复元素", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: arrayVisual(nums, { lo: Math.max(0, Math.min(lo, n - 1)), hi: Math.max(0, Math.min(hi, n - 1)), target, answer, showAnswer: answer >= 0 }),
      invariant: "复盘不变量：搜索区间、有序半区与答案三者始终一致。"
    });
  }

  return steps;
}

/* ------------------------------ 对照：先找断点再二分 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const target = data.target;
  const n = nums.length;
  const steps = [];
  let lo = 0;
  let hi = n - 1;
  let mid = null;
  let pivot = null;
  let answer = -1;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `两阶段解法：先找断点，再在有序段二分`,
    description: `数组 [${nums.join(", ")}]，target=${target}。第一阶段把断点（最小值下标）找出来；第二阶段根据 target 决定去左段还是右段做普通二分。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "阶段", value: "1：找断点", changed: true }
    ],
    visual: chartVisual(nums, { lo, hi, target }),
    invariant: "第一阶段不变量：最小值始终在 [lo, hi] 内。"
  });

  while (lo < hi) {
    mid = Math.floor((lo + hi) / 2);
    push({
      title: `找断点：lo=${lo}，hi=${hi}，mid=${mid}`,
      description: `比较 nums[${mid}]=${nums[mid]} 与 nums[${hi}]=${nums[hi]}：若中间值更大，说明断点在 mid 右侧；否则断点在 mid 或它左边。`,
      codeLines: { py: [3, 4, 5], js: [4, 5, 6] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: chartVisual(nums, { lo, hi, mid, target }),
      invariant: "不变量：最小值一定在 [lo, hi] 内。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `nums[mid]=${nums[mid]}、nums[hi]=${nums[hi]}；若 nums[mid] > nums[hi]，最小值应该去哪边找？`,
            options: [`右边：lo = mid + 1 = ${mid + 1}`, `左边：hi = mid = ${mid}`, "不可能存在最小值"],
            answerIndex: nums[mid] > nums[hi] ? 0 : 1,
            explanation:
              nums[mid] > nums[hi]
                ? `mid 处的值比末尾还大，说明 mid 还在左段的大值区，最小值只能在其右侧。`
                : `mid 处的值不大于末尾，说明从 mid 到 hi 是升序尾段，最小值只能在 mid 或它左边。`
          }
    });
    quizPlaced = true;
    if (nums[mid] > nums[hi]) {
      push({
        title: `nums[${mid}]=${nums[mid]} > nums[${hi}]=${nums[hi]}：lo = ${mid + 1}`,
        description: `mid=${mid} 位于断点左侧的大值段，最小值不可能在 [${lo}, ${mid}]；lo 跳到 ${mid + 1}。`,
        codeLines: { py: [6], js: [7] },
        variables: [{ name: "lo", value: `${lo} → ${mid + 1}`, changed: true }],
        visual: chartVisual(nums, { lo: mid + 1, hi, mid, target }),
        invariant: "不变量：最小值仍然在 [lo, hi] 内。"
      });
      lo = mid + 1;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} ≤ nums[${hi}]=${nums[hi]}：hi = ${mid}`,
        description: `从 mid 到 hi 是升序尾段，最小值只可能在 mid 或它左边；hi 收缩到 ${mid}，注意不能丢掉 mid。`,
        codeLines: { py: [8], js: [9] },
        variables: [{ name: "hi", value: `${hi} → ${mid}`, changed: true }],
        visual: chartVisual(nums, { lo, hi: mid, mid, target }),
        invariant: "不变量：最小值仍然在 [lo, hi] 内。"
      });
      hi = mid;
    }
  }

  pivot = lo;
  push({
    title: `断点确定：pivot=${pivot}，最小值 nums[${pivot}]=${nums[pivot]}`,
    description: `lo 与 hi 相遇在 ${pivot}；它是整个数组的最小值，也是两段升序的分界。左段是 [0, ${pivot - 1}]，右段是 [${pivot}, ${n - 1}]。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "pivot", value: String(pivot), changed: true },
      { name: "阶段", value: "2：选区间", changed: true }
    ],
    visual: chartVisual(nums, { pivot, target }),
    invariant: `不变量：nums[${pivot}] 是全局最小值。`
  });

  const inRight = target >= nums[pivot] && target <= nums[n - 1];
  if (inRight) {
    lo = pivot;
    hi = n - 1;
  } else {
    lo = 0;
    hi = pivot - 1;
  }
  push({
    title: inRight ? `target=${target} ≥ 最小值：在右段 [${lo}, ${hi}] 二分` : `target=${target} 小于最小值或在左段：在 [${lo}, ${hi}] 二分`,
    description: inRight
      ? `右段 [${pivot}, ${n - 1}] 升序且覆盖 ${nums[pivot]}~${nums[n - 1]}，target=${target} 落在其中，所以只搜这一段。`
      : `target=${target} 不在右段的值域里，答案只可能在左段 [0, ${pivot - 1}]；若左段为空则直接返回 -1。`,
    codeLines: { py: [10, 11, 12, 13, 14], js: [11, 12, 13, 14, 15] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "搜索段", value: inRight ? "右段" : "左段", changed: true }
    ],
    visual: chartVisual(nums, { pivot, lo, hi, target }),
    invariant: "不变量：选中的那一段完全升序，且包含所有可能的答案。"
  });

  while (lo <= hi) {
    mid = Math.floor((lo + hi) / 2);
    push({
      title: `普通二分：lo=${lo}，hi=${hi}，mid=${mid}，nums[${mid}]=${nums[mid]}`,
      description: `这一段已经升序，直接比较 nums[${mid}]=${nums[mid]} 与 target=${target}：相等就返回，小于就把 lo 移到 ${mid + 1}，大于就把 hi 移到 ${mid - 1}。`,
      codeLines: { py: [15, 16, 17, 18, 19, 20], js: [16, 17, 18, 19, 20, 21] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "nums[mid]", value: String(nums[mid]), changed: true }
      ],
      visual: chartVisual(nums, { pivot, lo, hi, mid, target }),
      invariant: "不变量：target 若存在，一定在 [lo, hi] 内。"
    });
    if (nums[mid] === target) {
      answer = mid;
      push({
        title: `命中 nums[${mid}]=${target}：返回 ${mid}`,
        description: `第二阶段的二分在下标 ${mid} 找到 target=${target}，与单次二分的答案一致。`,
        codeLines: { py: [16, 17], js: [18] },
        variables: [{ name: "返回值", value: String(mid), changed: true }],
        visual: chartVisual(nums, { pivot, lo, hi, mid, target, answer: mid }),
        invariant: "命中即答案。"
      });
      break;
    }
    if (nums[mid] < target) {
      push({
        title: `nums[${mid}]=${nums[mid]} < ${target}：lo = ${mid + 1}`,
        description: `有序段内 mid 及左边都太小，lo 从 ${lo} 移到 ${mid + 1}。`,
        codeLines: { py: [18, 19], js: [19] },
        variables: [{ name: "lo", value: `${lo} → ${mid + 1}`, changed: true }],
        visual: chartVisual(nums, { pivot, lo: mid + 1, hi, mid, target }),
        invariant: "不变量：target 若存在，一定在 [lo, hi] 内。"
      });
      lo = mid + 1;
    } else {
      push({
        title: `nums[${mid}]=${nums[mid]} > ${target}：hi = ${mid - 1}`,
        description: `有序段内 mid 及右边都太大，hi 从 ${hi} 移到 ${mid - 1}。`,
        codeLines: { py: [20, 21], js: [21] },
        variables: [{ name: "hi", value: `${hi} → ${mid - 1}`, changed: true }],
        visual: chartVisual(nums, { pivot, lo, hi: mid - 1, mid, target }),
        invariant: "不变量：target 若存在，一定在 [lo, hi] 内。"
      });
      hi = mid - 1;
    }
  }

  push({
    title: `收尾：返回 ${answer}`,
    description: `两阶段解法结束，答案 ${answer}；它和单次二分的结果相同，但多花了一轮找断点。`,
    codeLines: { py: [22], js: [27] },
    variables: [
      { name: "pivot", value: String(pivot), changed: false },
      { name: "返回值", value: String(answer), changed: true }
    ],
    visual: chartVisual(nums, { pivot, lo, hi, target, answer }),
    invariant: "两阶段的时间仍是 O(log n)，只是常数更大。"
  });

  const reviews = [
    {
      title: "复盘：第一阶段为什么用 mid 与 hi 比较",
      description: `找最小值时不需要 target：若 nums[mid] 大于 nums[hi]，mid 一定在断点左侧的大值段；否则 mid 到 hi 是升序尾段。n=${n} 时两种判断都只收缩一侧，区间仍含最小值。`,
      codeLines: { py: [5, 6, 8], js: [6, 7, 9] },
      variables: [{ name: "最小值", value: String(nums[pivot]), changed: false }]
    },
    {
      title: "复盘：第二阶段为何不会选错段",
      description: `断点把数组分成两段升序：右段值域从 nums[${pivot}] 到 nums[${n - 1}]，左段值域从 nums[0] 到 nums[${Math.max(0, pivot - 1)}]。target=${target} 只能落在其中一段，选段靠值域而不是靠猜。`,
      codeLines: { py: [10, 11, 13], js: [13, 14, 17] },
      variables: [{ name: "pivot", value: String(pivot), changed: false }]
    },
    {
      title: "复盘：两阶段与单次二分对比",
      description: `两阶段先花约 log2(${n}) 轮找断点，再花约 log2(${n}) 轮二分；单次二分每轮同时完成两件事。两者都是对数时间，但两阶段的代码更容易拆成两个可测试的函数。`,
      codeLines: { py: [3, 15], js: [4, 20] },
      variables: [{ name: "阶段数", value: "2", changed: false }]
    },
    {
      title: "复盘：边界与空段",
      description: `当 pivot=0 且 target 不在右段时，左段是空区间，循环一次都不会执行，直接返回 -1；n=${n} 时这仍然正确，因为数组已经整体升序，target 比最小值还小就只能不存在。`,
      codeLines: { py: [12, 13, 14], js: [16, 17, 18] },
      variables: [{ name: "左段", value: pivot > 0 ? `[0, ${pivot - 1}]` : "空", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 8) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: chartVisual(nums, { pivot, lo: Math.max(0, lo), hi: Math.max(-1, hi), target, answer }),
      invariant: "复盘不变量：断点唯一，选中的升序段包含全部可能答案。"
    });
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0033",
  number: 33,
  order: 66,
  title: "搜索旋转排序数组",
  difficulty: "中等",
  categoryId: "binary-search",
  estimatedTime: "30~50 分钟",
  signals: ["旋转数组", "哪半有序", "折线断点", "单次二分"],
  tags: ["二分查找", "数组", "旋转断点"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0033",
  hrefHot: "problem.html?id=lc0033",
  dataFile: "hot100/data/lc0033.js",
  oneLiner: "旋转数组里总有一半是有序的：先判断哪半有序，再看 target 是否在那一半，每轮照样砍掉一半。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：原本升序的整数数组在某个位置被“旋转”了一次，例如 [0,1,2,4,5,6,7] 可能变成 [4,5,6,7,0,1,2]。给你旋转后的数组 nums 和一个整数 target，若 target 存在则返回它的下标，否则返回 -1。数组元素互不相同，要求时间复杂度 O(log n)。</p><p>和普通二分的区别：整个数组不再有序，但“从任意位置切开，至少有一半是升序的”。抓住这条性质，就能继续用二分，而不是退回线性扫描。</p>",
    examples: [
      {
        input: "4,5,6,7,0,1,2 | 0",
        output: "4",
        explanation: "0 位于断点右侧的下标 4；每轮先判断左半或右半有序，再决定收缩方向。"
      },
      {
        input: "4,5,6,7,0,1,2 | 3",
        output: "-1",
        explanation: "3 不在数组中；区间会一路收缩到空，最后返回 -1。"
      },
      {
        input: "1 | 1",
        output: "0",
        explanation: "单元素边界：mid=0 直接命中，返回 0。"
      }
    ],
    constraints: [
      "1 ≤ nums.length ≤ 16（教学演示上限）：元素越多，二分轮数越多，但每轮仍减半，所以是 O(log n)。",
      "元素互不相同：这是“哪半有序”判断能用 ≤ 一次比较搞定的前提；有重复时要额外处理相等分支。",
      "数组由某个升序数组旋转而来：至多一个下降点，断点两侧各自升序，这是算法的核心结构。",
      "target 与元素为 -1000~1000 的整数：只做大小比较，不涉及浮点误差。",
      "必须达到 O(log n)：线性扫描虽然正确，但不符合题目要求，面试中会被追问。"
    ],
    terms: [
      "旋转断点：数组中唯一下降的位置，也是全局最小值的下标。",
      "有序半区：以 mid 切开后，[lo, mid] 或 [mid, hi] 中至少有一段升序。",
      "单次二分：不预先找断点，每轮根据有序半区决定收缩方向。",
      "两阶段二分：先找断点，再在选定的有序段里做普通二分。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>有序数组被旋转了一次，仍然要在 O(log n) 内查找，几乎一定是“带判断的二分”，而不是先排序或线性扫描。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>对任意 mid，[lo, mid] 与 [mid, hi] 至少有一半是升序；用 nums[lo] ≤ nums[mid] 判断左半是否升序，然后检查 target 是否落在这段有序区间内。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要额外结构，只保留 lo、hi、mid 三个下标；关键是“先判断有序半区，再判断 target 是否在其中”，两件事都成立才收缩到那一半。</p>"
  ],

  analogyHtml:
    "<p>生活类比：一本按页码排好的书被人从中间抽出一段放到了前面，页码顺序整体“转了一圈”。你要找第 42 页，不必从第一页翻：随便翻到中间，至少有一半的页码是连续递增的。</p><ul><li>先看这半段是否连续递增，再看 42 是否落在它的页码范围内。</li><li>如果落在里面，就去那一半找；否则去另一半。</li><li>每次都能排除一半，和普通查字典完全一样。</li></ul><p>配合第 1 张交互图观察断点与两段升序区间，再切换到第 2 张图理解“哪半有序”的判断。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 线性扫描</div><div class=\"compare-body\"><ul><li>从下标 0 走到 n-1，逐个比较 target。</li><li>时间 O(n)，最坏看完整个数组。</li><li>旋转结构完全没用上，面试官会直接要求更快。</li></ul><div class=\"compare-highlight\">冗余来源：数组被旋转后仍然“局部有序”，逐一看元素浪费了这段有序信息。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 有序半区二分</div><div class=\"compare-body\"><ul><li>每轮判断 [lo, mid] 或 [mid, hi] 哪半升序。</li><li>再判断 target 是否在升序段的值域内，决定去留。</li><li>时间 O(log n)，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：至少一半有序，值域判断可以一次性排除一半元素。</div></div></div>",

  insightHtml:
    "<p>状态定义：搜索区间 [lo, hi] 始终包含 target 所有可能的位置。转移：mid=⌊(lo+hi)/2⌋；若 nums[lo] ≤ nums[mid]，左半升序，当 nums[lo] ≤ target &lt; nums[mid] 时去左边（hi=mid-1），否则去右边（lo=mid+1）；若左半无序，则右半一定升序，当 nums[mid] &lt; target ≤ nums[hi] 时去右边，否则去左边。</p><p>为什么正确：升序段内的元素与 target 的大小关系是单调的，只要 target 不在该段的值域里，整段都可以安全丢弃；而 target 若在值域里，另一段不可能包含它。</p>",

  proofHtml:
    "<p>初始化：lo=0、hi=n-1，整个数组都在区间内，因此只要 target 存在，就一定在区间里。</p><p>保持：每一轮至多一个下降点，所以 [lo, mid] 与 [mid, hi] 至少一个升序。若左半升序：target 在 [nums[lo], nums[mid]) 内就只会出现在左半，否则右半是唯一可能；右半升序时同理。收缩后区间仍然包含 target。</p><p>终止：区间长度每轮至少减 1，循环必然结束；命中时直接返回，未命中时区间为空，说明 target 不存在，返回 -1 正确。</p>",

  walkthroughHtml:
    "<ol><li>nums=[4,5,6,7,0,1,2]，target=0：lo=0、hi=6、mid=3，nums[3]=7。</li><li>nums[lo]=4 ≤ nums[mid]=7，左半 [0,3] 升序；target=0 不在 [4,7) 内，所以 lo=4。</li><li>lo=4、hi=6、mid=5，nums[5]=1；nums[4]=0 ≤ 1，左半 [4,5] 升序。</li><li>target=0 落在 [0,1) 内，hi=5-1=4。</li><li>lo=4、hi=4、mid=4，nums[4]=0 命中，返回 4。</li><li>若 target=3：第二轮 mid=5 时 target 不在 [0,1)，lo=6；第三轮 mid=6，nums[6]=2 ≤ 3 且 3 不在 [2,2]，hi=5；区间为空返回 -1。</li><li>若 target=5：第一轮 mid=3，左半升序且 5 在 [4,7) → hi=2；第二轮 mid=1，nums[1]=5 命中返回 1。</li></ol>",

  complexity: {
    time: "O(log n)",
    space: "O(1)",
    best: "O(1)：target 恰好落在第一个 mid 上",
    worst: "O(log n)：每轮区间减半，直到为空",
    amortized: "不适用：没有均摊结构",
    reason: "每轮只做常数次比较和下标运算，区间长度从 n 减半到 0；额外空间只有 lo、hi、mid 三个整数。",
    prerequisites: ["旋转有序（至多一个下降点）", "元素互不相同", "有序半区不变量"],
    signals: ["旋转数组", "哪半有序", "O(log n) 查找"]
  },

  figures: [
    {
      id: "fig-33-runs",
      title: "旋转数组的两段升序与断点",
      instruction: "点击热点查看两段升序、断点与 target 的关系；切换视角对比“找断点”和“直接二分”；拖动滑杆比较线性扫描与二分。",
      caption: "以 nums=[4,5,6,7,0,1,2]、target=0 为例：断点在下标 4，左右两段各自升序。",
      svgModes: [
        {
          id: "runs",
          label: "区间视角：两段升序夹着一个断点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="旋转数组的两段升序">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [4, 5, 6, 7, 0, 1, 2]，target = 0，断点在下标 4</text>
<g>
<rect x="40" y="74" width="84" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="82" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
<rect x="132" y="74" width="84" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="174" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
<rect x="224" y="74" width="84" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="266" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">6</text>
<rect x="316" y="74" width="84" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="358" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">7</text>
<rect x="408" y="74" width="84" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="450" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">0</text>
<rect x="500" y="74" width="84" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="542" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
<rect x="592" y="74" width="84" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="634" y="102" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
</g>
<text x="82" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 0</text>
<text x="174" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 1</text>
<text x="266" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 2</text>
<text x="358" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 3</text>
<text x="450" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 4 · 断点</text>
<text x="542" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 5</text>
<text x="634" y="140" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下标 6</text>
<g class="diagram-hotspot" data-hotspot="run-left" tabindex="0" role="button">
<rect x="40" y="166" width="330" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="190" text-anchor="middle" font-size="12" fill="var(--text-primary)">左段 [0, 3]：4 → 5 → 6 → 7 升序</text>
<text x="205" y="212" text-anchor="middle" font-size="10" fill="var(--text-secondary)">值域 4~7，target=0 不在这里</text>
</g>
<g class="diagram-hotspot" data-hotspot="run-right" tabindex="0" role="button">
<rect x="390" y="166" width="330" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="190" text-anchor="middle" font-size="12" fill="var(--text-primary)">右段 [4, 6]：0 → 1 → 2 升序</text>
<text x="555" y="212" text-anchor="middle" font-size="10" fill="var(--text-secondary)">值域 0~2，target=0 正好在其中</text>
</g>
<g class="diagram-hotspot" data-hotspot="pivot" tabindex="0" role="button">
<rect x="40" y="240" width="330" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="264" text-anchor="middle" font-size="12" fill="var(--text-primary)">断点下标 4：7 → 0 唯一一次下降</text>
<text x="205" y="286" text-anchor="middle" font-size="10" fill="var(--text-secondary)">断点也是最小值 0 的位置</text>
</g>
<g class="diagram-hotspot" data-hotspot="target" tabindex="0" role="button">
<rect x="390" y="240" width="330" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="555" y="264" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=0：先比较值域再定位</text>
<text x="555" y="286" text-anchor="middle" font-size="10" fill="var(--text-secondary)">落在右段值域内，答案一定在右侧</text>
</g>
</svg>`,
          hotspots: [
            { id: "run-left", title: "左段升序 [0, 3]", detail: "下标 0~3 的值是 4、5、6、7，严格递增；它的值域是 4~7。target=0 明显不在这个范围里，所以整段左半可以一次性排除，不需要逐个比较。", relatedFrame: "trace" },
            { id: "run-right", title: "右段升序 [4, 6]", detail: "下标 4~6 的值是 0、1、2，同样严格递增，值域是 0~2；target=0 恰好落在其中，说明答案只可能在右段，左段的值再大也不影响判断。", relatedFrame: "trace" },
            { id: "pivot", title: "断点就是最小值", detail: "从 7 到 0 出现唯一一次下降，断点下标 4 处的 0 是整个数组的最小值；找最小值、找插入位置等变式题，本质都是先定位这个断点。", relatedFrame: "trace" },
            { id: "target", title: "target 定位策略", detail: "先判断哪一半升序，再看 target 是否落在升序段的值域内：在就进那一半，不在就去另一半。target=0 的存在让每次判断都能排除一半。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "breakpoint",
          label: "断点视角：nums[mid] 与 nums[hi] 比较",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="找断点的比较规则">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">找最小值：while lo &lt; hi，比较 nums[mid] 与 nums[hi]</text>
<g class="diagram-hotspot" data-hotspot="cmp" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] = 7，nums[hi] = 2：7 &gt; 2</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">中间值比末尾大，说明 mid 仍在左段的大值区</text>
</g>
<g class="diagram-hotspot" data-hotspot="move-lo" tabindex="0" role="button">
<rect x="40" y="142" width="330" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] &gt; nums[hi]</text>
<text x="205" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = mid + 1：最小值在右侧</text>
<text x="205" y="206" text-anchor="middle" font-size="10" fill="var(--text-secondary)">mid 及其左边不可能是最小值</text>
</g>
<g class="diagram-hotspot" data-hotspot="move-hi" tabindex="0" role="button">
<rect x="390" y="142" width="330" height="70" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] ≤ nums[hi]</text>
<text x="555" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi = mid：mid 自己还可能是最小值</text>
<text x="555" y="206" text-anchor="middle" font-size="10" fill="var(--text-secondary)">只能收缩到 mid，不能写 mid - 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="meet" tabindex="0" role="button">
<rect x="40" y="230" width="680" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-primary)">lo 与 hi 相遇：pivot = lo，nums[pivot] 就是最小值</text>
<text x="380" y="280" text-anchor="middle" font-size="10" fill="var(--text-secondary)">之后可以决定去左段还是右段做普通二分</text>
</g>
</svg>`,
          hotspots: [
            { id: "cmp", title: "比较 nums[mid] 与 nums[hi]", detail: "两端比较而不是与 target 比较：旋转数组的最小值有一个性质，若中间值大于末尾值，中间值一定在断点左边的大值段；否则中间值到末尾是升序尾段。", relatedFrame: "contrast" },
            { id: "move-lo", title: "中间值更大：去右边", detail: "nums[mid] > nums[hi] 时，mid 位置的值比数组末尾还大，说明它还在第一段的大值区间里，最小值只能出现在 mid+1 到 hi 之间，所以把左指针 lo 直接跳到 mid+1。", relatedFrame: "contrast" },
            { id: "move-hi", title: "中间值不更大：保留 mid", detail: "nums[mid] ≤ nums[hi] 时，从 mid 到 hi 是升序尾段，最小值在 mid 或它的左边；因为 mid 自己可能就是最小值，右指针 hi 只能收缩到 mid，写成 mid-1 会丢掉答案。", relatedFrame: "contrast" },
            { id: "meet", title: "相遇即最小值", detail: "循环结束时 lo 与 hi 重合，这个下标就是断点，也是最小值的位置；找到它之后，target 要么在右段值域内、要么在左段，普通二分就能收尾。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "线性扫描：最多看 7 个元素",
        afterLabel: "二分：最多看 3 个中点",
        sliderLabel: "对比滑杆：拖动查看两种查找方式访问的元素数量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"线性扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">线性扫描：最多比较 n = 7 次</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">4 → 5 → 6 → 7 → 0，target=0 要走到第 5 个</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(n)，旋转结构完全没用上</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">二分：最多比较 ⌈log2(7)⌉+1 = 4 次</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">mid=3(7) → mid=5(1) → mid=4(0) 命中</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log n)，每轮排除一半</text></svg>"
      }
    },
    {
      id: "fig-33-half",
      title: "哪半有序：一次比较决定收缩方向",
      instruction: "切换“左半有序 / 右半有序”两个视角，点击热点看 target 落在有序段内与不在段内时分别怎么移动指针。",
      caption: "以 nums[lo]=4、nums[mid]=7 判断左半升序为例；target 是否在值域内决定去留。",
      svgModes: [
        {
          id: "left-sorted",
          label: "左半有序：nums[lo] ≤ nums[mid]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="左半有序判断">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">lo=0，mid=3，hi=6：nums[0]=4 ≤ nums[3]=7</text>
<g class="diagram-hotspot" data-hotspot="left-ok" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">结论：左半 [0, 3] 升序，值域 [4, 7]</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">断点不可能夹在 4,5,6,7 中间，否则不会单调递增</text>
</g>
<g class="diagram-hotspot" data-hotspot="in-left" tabindex="0" role="button">
<rect x="40" y="142" width="330" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=5 ∈ [4, 7)</text>
<text x="205" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi = mid - 1 = 2</text>
<text x="205" y="208" text-anchor="middle" font-size="10" fill="var(--text-secondary)">右段再大也不可能有 5</text>
</g>
<g class="diagram-hotspot" data-hotspot="not-left" tabindex="0" role="button">
<rect x="390" y="142" width="330" height="76" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=0 ∉ [4, 7)</text>
<text x="555" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = mid + 1 = 4</text>
<text x="555" y="208" text-anchor="middle" font-size="10" fill="var(--text-secondary)">左段整段淘汰，只留右段</text>
</g>
<g class="diagram-hotspot" data-hotspot="why-left" tabindex="0" role="button">
<rect x="40" y="232" width="680" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-primary)">为什么只需比较 nums[lo] 与 nums[mid]？</text>
<text x="380" y="280" text-anchor="middle" font-size="10" fill="var(--text-secondary)">至多一个下降点：若 [lo, mid] 内部有断点，它必须先升后降，与 nums[lo] ≤ nums[mid] 矛盾</text>
</g>
</svg>`,
          hotspots: [
            { id: "left-ok", title: "左半升序的判定", detail: "nums[lo]=4 ≤ nums[mid]=7 时，[0, 3] 内不可能含有断点：断点意味着一次下降，而这段从 4 一路升到 7。于是左半的值域恰好是闭区间 4 到 7。", relatedFrame: "trace" },
            { id: "in-left", title: "target 在值域内：去左边", detail: "target=5 落在左半的值域内，由于左半严格升序，5 若存在只能出现在这段；右半全是 0、1、2，不可能有 5，所以把右指针 hi 收缩到 mid-1。", relatedFrame: "trace" },
            { id: "not-left", title: "target 不在值域内：去右边", detail: "target=0 小于 4，不在左半的值域内；左半所有元素都大于等于 4，整段可以安全排除，所以把左指针 lo 跳到 mid+1，把搜索任务交给右半。", relatedFrame: "trace" },
            { id: "why-left", title: "为什么比较 lo 与 mid", detail: "旋转数组至多一个下降点。若 [lo, mid] 内部有断点，这段会先升后降，端点满足 nums[lo] > nums[mid]；反过来 nums[lo] ≤ nums[mid] 就保证没有断点，因此升序。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "right-sorted",
          label: "右半有序：nums[lo] > nums[mid]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="右半有序判断">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">lo=4，mid=5，hi=6：nums[4]=0 &gt; nums[5]=1 不成立？改看另一组</text>
<g class="diagram-hotspot" data-hotspot="right-ok" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">反例：lo=0，mid=5，hi=6 时 nums[0]=4 &gt; nums[5]=1</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">断点在 0~5 之间，所以 [5, 6] 一定升序，值域 [1, 2]</text>
</g>
<g class="diagram-hotspot" data-hotspot="in-right" tabindex="0" role="button">
<rect x="40" y="142" width="330" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">nums[mid] &lt; target ≤ nums[hi]</text>
<text x="205" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例：target=2 ∈ (1, 2]</text>
<text x="205" y="208" text-anchor="middle" font-size="10" fill="var(--text-secondary)">lo = mid + 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="not-right" tabindex="0" role="button">
<rect x="390" y="142" width="330" height="76" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="168" text-anchor="middle" font-size="12" fill="var(--text-primary)">target 不在 (nums[mid], nums[hi]]</text>
<text x="555" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例：target=5</text>
<text x="555" y="208" text-anchor="middle" font-size="10" fill="var(--text-secondary)">hi = mid - 1，去左段找</text>
</g>
<g class="diagram-hotspot" data-hotspot="edge" tabindex="0" role="button">
<rect x="40" y="232" width="680" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-primary)">边界：mid 与 hi 重合时，右半只有一个元素</text>
<text x="380" y="280" text-anchor="middle" font-size="10" fill="var(--text-secondary)">区间长度为 1 时判断依然成立，不会越界访问 nums[mid+1]</text>
</g>
</svg>`,
          hotspots: [
            { id: "right-ok", title: "右半升序的判定", detail: "当 nums[lo] 大于 nums[mid] 时，断点必然落在 lo 与 mid 之间，于是 mid 到 hi 这一侧没有断点，整体升序；例如数组 4,5,6,7,0,1,2 取 lo=0、mid=5 时，右半就是 1、2 两个数的升序段。", relatedFrame: "trace" },
            { id: "in-right", title: "target 在右半值域内", detail: "右半升序且值域是左开右闭的一段区间；target=2 落在其中时，它只可能出现在右半，所以把左指针 lo 移到 mid+1，把左半连同 mid 一起排除。", relatedFrame: "trace" },
            { id: "not-right", title: "target 不在右半", detail: "target=5 大于右半最大值 2，不在右半的值域内；右半最大的元素都比它小，整段可以排除，于是把右指针 hi 收缩到 mid-1，回到左半继续查找。", relatedFrame: "trace" },
            { id: "edge", title: "单元素区间", detail: "当 lo=hi 时 mid 也只能等于它们，右半只剩一个元素；此时 nums[mid] < target ≤ nums[hi] 不可能同时成立，判断自然退化为“相等就命中，否则淘汰”，不会越界。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-single",
      title: "主解法 trace：单次二分 + 哪半有序",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示单次二分：每轮先算 mid，判断左半是否升序，再检查 target 是否落在有序半区的值域内，据此移动 lo 或 hi。与两阶段对照场景相比，它不预先找断点，而是在每轮同时完成“判有序”和“定方向”。",
      presets: [
        { label: "常规：7 个元素找 0", value: "4,5,6,7,0,1,2 | 0", explanation: "常规用例，target 在下标 4，三轮收缩后命中。" },
        { label: "边界：单元素不命中", value: "1 | 3", explanation: "边界用例，一轮比较后区间为空，返回 -1。" },
        { label: "反直觉：target 在左段大值区", value: "4,5,6,7,0,1,2 | 5", explanation: "反直觉用例，第一轮左半有序且 5 在值域内，直接去左边命中。" }
      ],
      inputHint: {
        hint: "输入格式：旋转有序数组 | target",
        placeholder: "例如: 4,5,6,7,0,1,2 | 0",
        example: "4,5,6,7,0,1,2 | 0",
        limits: "数组长度 1~16，元素互不相同且至多一处下降；元素与 target 为 -1000~1000 的整数；空串、非整数、重复元素、非旋转有序都返回 ok:false。"
      },
      parseInput: parseLc0033Input,
      code: {
        py: "def search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[lo] <= nums[mid]:\n            if nums[lo] <= target < nums[mid]:\n                hi = mid - 1\n            else:\n                lo = mid + 1\n        else:\n            if nums[mid] < target <= nums[hi]:\n                lo = mid + 1\n            else:\n                hi = mid - 1\n    return -1",
        js: "function search(nums, target) {\n  let lo = 0;\n  let hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[lo] <= nums[mid]) {\n      if (nums[lo] <= target && target < nums[mid]) {\n        hi = mid - 1;\n      } else {\n        lo = mid + 1;\n      }\n    } else {\n      if (nums[mid] < target && target <= nums[hi]) {\n        lo = mid + 1;\n      } else {\n        hi = mid - 1;\n      }\n    }\n  }\n  return -1;\n}"
      },
      lineNotes: {
        py: {
          "2": "闭区间初始化：hi 指向最后一个元素。",
          "3": "区间非空才继续，lo=hi 时还有一个元素。",
          "4": "下取整中点，保证落在 [lo, hi] 内。",
          "5": "命中直接返回，不必再收缩。",
          "7": "用 nums[lo] ≤ nums[mid] 判断左半是否升序。",
          "8": "左半升序时，只有 target 落在 [nums[lo], nums[mid]) 才去左边。",
          "9": "在左半：hi 收缩到 mid-1。",
          "11": "不在左半：左半整体淘汰。",
          "13": "右半升序时，检查 target 是否在 (nums[mid], nums[hi]]。",
          "14": "在右半：lo 跳到 mid+1。",
          "16": "不在右半：右半整体淘汰。",
          "17": "未命中返回 -1。"
        },
        js: {
          "3": "hi = length-1，闭区间。",
          "4": "循环条件 <=。",
          "5": "Math.floor 保证整数中点。",
          "6": "命中即返回。",
          "7": "左半是否升序。",
          "8": "同时检查下界与上界（上界开）。",
          "9": "去左半。",
          "11": "去右半。",
          "13": "右半是否升序的另一分支。",
          "14": "检查 (nums[mid], nums[hi]]。",
          "15": "去右半。",
          "17": "去左半。",
          "21": "未命中返回 -1。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：搜索区间 [lo, hi] 始终包含 target 所有可能的位置；至少有一半有序，值域判断可安全淘汰另一半。",
      quizPromptCount: 1,
      ariaLabel: "搜索旋转排序数组动画舞台：数组格子、lo/hi/mid 指针与比较辅助行同步。"
    },
    {
      id: "scene-contrast-two-pass",
      title: "对照：先找断点，再在有序段二分",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图演示两阶段解法：第一阶段比较 nums[mid] 与 nums[hi] 找到断点（最小值），第二阶段根据 target 的值域选择左段或右段，再做普通二分。它与主 trace 结果相同，但把“判有序”拆成了两次搜索，常数更大。",
      presets: [
        { label: "常规：7 个元素找 0", value: "4,5,6,7,0,1,2 | 0", explanation: "先找到断点 4，再在右段二分命中下标 4。" },
        { label: "边界：单元素不命中", value: "1 | 3", explanation: "断点就是 0，target 不在值域内，左段为空，返回 -1。" },
        { label: "反直觉：target 在左段", value: "4,5,6,7,0,1,2 | 6", explanation: "target=6 大于最小值但不在右段值域 0~2，改去左段二分。" }
      ],
      inputHint: {
        hint: "输入格式：旋转有序数组 | target",
        placeholder: "例如: 4,5,6,7,0,1,2 | 6",
        example: "4,5,6,7,0,1,2 | 6",
        limits: "数组长度 1~16，元素互不相同且至多一处下降；元素与 target 为 -1000~1000 的整数；空串、非整数、重复元素、非旋转有序都返回 ok:false。"
      },
      parseInput: parseLc0033Input,
      code: {
        py: "def search_two_pass(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] > nums[hi]:\n            lo = mid + 1\n        else:\n            hi = mid\n    pivot = lo\n    if target >= nums[pivot] and target <= nums[-1]:\n        lo, hi = pivot, len(nums) - 1\n    else:\n        lo, hi = 0, pivot - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1",
        js: "function searchTwoPass(nums, target) {\n  let lo = 0;\n  let hi = nums.length - 1;\n  while (lo < hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] > nums[hi]) {\n      lo = mid + 1;\n    } else {\n      hi = mid;\n    }\n  }\n  const pivot = lo;\n  if (target >= nums[pivot] && target <= nums[nums.length - 1]) {\n    lo = pivot;\n    hi = nums.length - 1;\n  } else {\n    lo = 0;\n    hi = pivot - 1;\n  }\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid - 1;\n    }\n  }\n  return -1;\n}"
      },
      lineNotes: {
        py: {
          "3": "第一阶段：找断点，区间至少剩 1 个元素。",
          "4": "中点。",
          "5": "中间值比末尾大，说明最小值在右边。",
          "6": "mid 及其左边都不是最小值。",
          "8": "否则 mid 可能是最小值，保留它。",
          "9": "相遇点即断点。",
          "10": "用值域判断 target 在右段还是左段。",
          "11": "右段：从断点到末尾二分。",
          "13": "左段：从 0 到断点前一位。",
          "15": "第二阶段普通二分。",
          "16": "中点。",
          "17": "命中返回。",
          "19": "太小去右边。",
          "21": "太大去左边。",
          "22": "未命中。"
        },
        js: {
          "4": "第一阶段循环：lo < hi。",
          "5": "中点。",
          "6": "中间值更大：去右边。",
          "7": "lo 跳过 mid。",
          "9": "否则收缩 hi 到 mid。",
          "12": "pivot 是断点。",
          "13": "判断 target 是否在右段值域。",
          "14": "右段起点。",
          "15": "右段终点。",
          "17": "左段起点。",
          "18": "左段终点。",
          "20": "第二阶段二分。",
          "21": "中点。",
          "22": "命中返回。",
          "23": "太小去右边。",
          "25": "太大去左边。",
          "27": "未命中。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：第一阶段最小值始终在 [lo, hi]；第二阶段选中的升序段始终包含 target。",
      quizPromptCount: 1,
      ariaLabel: "两阶段解法动画舞台：折线图、断点标注、搜索段高亮与 mid 指针同步。"
    }
  ],

  pitfalls: [
    {
      title: "只判断 nums[lo] < nums[mid] 时漏掉等号",
      badHtml: "<p>错误做法：用 nums[lo] &lt; nums[mid] 判断左半有序。</p>",
      goodHtml: "<p>正确做法：用 nums[lo] ≤ nums[mid]，等号表示左半只剩一个元素，也应视为有序。</p>",
      badCode: "if (nums[lo] < nums[mid]) {\n  // 左半有序\n} else {\n  // 误判：lo 与 mid 相等时其实是单元素有序\n}",
      goodCode: "if (nums[lo] <= nums[mid]) {\n  // 左半有序\n} else {\n  // 右半有序\n}",
      why: "当 lo 与 mid 重合时，左半只有一个元素，天然有序；用严格小于会把它误判成右半有序，收缩方向反了。"
    },
    {
      title: "值域判断的上界写成闭区间",
      badHtml: "<p>错误做法：判断 target 在左半时写成 nums[lo] ≤ target ≤ nums[mid]。</p>",
      goodHtml: "<p>正确做法：左边用上界开区间 nums[lo] ≤ target &lt; nums[mid]，右边用 (nums[mid], nums[hi]]。</p>",
      badCode: "if (nums[lo] <= target && target <= nums[mid]) hi = mid - 1;",
      goodCode: "if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;",
      why: "nums[mid] 已经和 target 比较过且不相等；把 mid 留在候选区间里不会错，但会多一次比较，而边界不对称时更容易在单元素区间写错方向。"
    },
    {
      title: "两阶段解法忘记处理 target 在左段",
      badHtml: "<p>错误做法：找到断点后一律在 [pivot, n-1] 二分。</p>",
      goodHtml: "<p>正确做法：先看 target 是否在右段值域，不在就去 [0, pivot-1]。</p>",
      badCode: "lo = pivot; hi = n - 1; // target 在左段时永远找不到",
      goodCode: "if (target >= nums[pivot] && target <= nums[n - 1]) {\n  lo = pivot; hi = n - 1;\n} else {\n  lo = 0; hi = pivot - 1;\n}",
      why: "断点右边的值域是 nums[pivot]~nums[n-1]，target 可能比它更大、却出现在左段；不判断值域会漏掉整个左段。"
    }
  ],

  interview: [
    {
      question: "为什么单次二分每轮仍然能砍掉一半？",
      answer:
        "旋转数组至多一个下降点，所以以 mid 切开后至少有一半没有断点、必然升序。升序段的值域是连续区间，一次大小比较就能判断 target 是否在其中；不在就整段排除，在就去那一段。无论哪种情况，都有一半元素被排除。",
      followUp: "如果数组允许重复元素，哪一步会失效？应该怎么改？"
    },
    {
      question: "允许重复元素时，nums[lo] ≤ nums[mid] 还能判断左半有序吗？",
      answer:
        "不能总是。例如 [3,1,2,3,3,3]，nums[lo]=nums[mid]=3，左半并不是升序。常见修法是当 nums[lo] === nums[mid] === nums[hi] 时把 lo 加一、hi 减一，再继续二分；最坏情况会退化成 O(n)。",
      followUp: "为什么重复元素会把复杂度从 O(log n) 拉到 O(n)？"
    },
    {
      question: "两阶段解法与单次二分相比，工程上怎么选？",
      answer:
        "两阶段逻辑更直观：先找最小值，再在确定有序的段里调用标准二分，代码复用性好；单次二分少一轮搜索、常数更小。两者都是 O(log n)、O(1)，面试中写清不变量比选哪个模板更重要。",
      followUp: "如果要求找 target 的所有出现位置，你会怎么改？"
    }
  ],

  quiz: [
    {
      question: "nums=[4,5,6,7,0,1,2]、target=0 时，第一轮 mid 是多少？",
      options: ["3", "4", "5"],
      answerIndex: 0,
      explanation: "lo=0、hi=6，mid=⌊(0+6)/2⌋=3，nums[3]=7。"
    },
    {
      question: "判断左半 [lo, mid] 是否有序，应该比较哪两个值？",
      options: ["nums[lo] 与 nums[mid]", "nums[mid] 与 nums[hi]", "nums[lo] 与 nums[hi]"],
      answerIndex: 0,
      explanation: "至多一个下降点；nums[lo] ≤ nums[mid] 说明 [lo, mid] 内没有断点，因而升序。"
    },
    {
      question: "左半升序且 target 不在其值域内时，下一步是？",
      options: ["lo = mid + 1", "hi = mid - 1", "直接返回 -1"],
      answerIndex: 0,
      explanation: "左半整段不可能含 target，去右半继续搜索。"
    },
    {
      question: "旋转数组的断点与最小值是什么关系？",
      options: ["断点就是最小值的下标", "断点在最小值右边一位", "两者无关"],
      answerIndex: 0,
      explanation: "唯一一次下降之后就是最小元素，因此断点下标等于最小值下标。"
    }
  ],

  relatedProblems: [
    { id: "lc0153", reason: "找断点的直接变式：本题第一阶段就是寻找旋转数组的最小值。" },
    { id: "lc0034", reason: "同为二分边界题：一个在旋转数组上判有序，一个在重复元素上找左右边界。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
