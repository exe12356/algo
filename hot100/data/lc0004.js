/* ==========================================================================
   lc0004.js — LeetCode Hot 100 内容模块（寻找两个正序数组的中位数）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：较短数组上二分分割；对照：归并后取中位；变式：奇偶与边界哨兵
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_EACH = 10;
const MAX_TOTAL = 16;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "1,3 | 2" 或 { nums1: [...], nums2: [...] }。
 * 允许一侧为空（例如 " | 5,7"），但两侧不能同时为空。
 * 空串、非法字符、超长、未排序都返回温和中文错误，绝不抛异常。
 */
function parseLc0004Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入两个有序数组，用“|”分隔，例如：1,3 | 2" };
    }
    let nums1 = null;
    let nums2 = null;

    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.nums1) || !Array.isArray(raw.nums2)) {
        return { ok: false, error: "对象输入需要 nums1 与 nums2 两个数组，例如 { nums1: [1,3], nums2: [2] }。" };
      }
      nums1 = raw.nums1.slice();
      nums2 = raw.nums2.slice();
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { nums1, nums2 } 对象，或使用“1,3 | 2”字符串格式。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“有序数组1 | 有序数组2”书写，例如：1,3 | 2" };
      }
      if (text.length > 400) {
        return { ok: false, error: `输入过长：两个数组合计最多 ${MAX_TOTAL} 个整数，请精简后再试。` };
      }
      const pieces = text.split("|");
      if (pieces.length !== 2) {
        return { ok: false, error: "格式错误：请用恰好一个“|”分隔两个数组，例如：1,3 | 2" };
      }
      const parseSide = (side) => {
        const trimmed = side.trim();
        if (trimmed === "") return { ok: true, list: [] };
        const chunks = trimmed.replace(/，/g, ",").split(",");
        const list = [];
        for (const chunk of chunks) {
          const token = chunk.trim();
          if (token === "") return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个整数写完整。" };
          if (!/^-?\d+$/.test(token)) return { ok: false, error: `“${token}” 不是合法整数，请用逗号分隔整数。` };
          list.push(Number(token));
        }
        return { ok: true, list };
      };
      const left = parseSide(pieces[0]);
      if (!left.ok) return left;
      const right = parseSide(pieces[1]);
      if (!right.ok) return right;
      nums1 = left.list;
      nums2 = right.list;
    }

    if (!Array.isArray(nums1) || !Array.isArray(nums2)) {
      return { ok: false, error: "两个数组都必须存在，例如：1,3 | 2" };
    }
    if (nums1.length + nums2.length === 0) {
      return { ok: false, error: "两个数组不能同时为空，请至少输入 1 个整数。" };
    }
    if (nums1.length > MAX_EACH || nums2.length > MAX_EACH || nums1.length + nums2.length > MAX_TOTAL) {
      return { ok: false, error: `长度超限：每个数组最多 ${MAX_EACH} 个、合计最多 ${MAX_TOTAL} 个元素。` };
    }
    for (const [name, list] of [["nums1", nums1], ["nums2", nums2]]) {
      for (let i = 0; i < list.length; i += 1) {
        if (!Number.isInteger(list[i]) || list[i] < MIN_VALUE || list[i] > MAX_VALUE) {
          return { ok: false, error: `${name} 的元素 ${list[i]} 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
        }
        if (i > 0 && list[i] < list[i - 1]) {
          return { ok: false, error: `${name} 必须非递减：${list[i]} 小于前一个 ${list[i - 1]}。` };
        }
      }
    }
    return { ok: true, data: { nums1, nums2 } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“有序数组1 | 有序数组2”书写。" };
  }
}

/* ------------------------------ 工具与可视化载荷 ------------------------------ */

function clampInt(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

function fmtInfinity(value) {
  if (value === Infinity) return "+∞";
  if (value === -Infinity) return "−∞";
  return String(value);
}

/** partition-search 载荷：两行数组 + 两条分割线，公式条显示左右半区极值。 */
function partitionVisual(a, b, opts) {
  const o = opts || {};
  const m = a.length;
  const n = b.length;
  const i = clampInt(Number.isInteger(o.i) ? o.i : 0, 0, m);
  const j = clampInt(Number.isInteger(o.j) ? o.j : 0, 0, n);
  const leftSeq = a.map((value, idx) => ({
    value,
    label: `a[${idx}]`,
    state: idx < i ? "done" : idx === i ? "swap" : "idle"
  }));
  const rightSeq = b.map((value, idx) => ({
    value,
    label: `b[${idx}]`,
    state: idx < j ? "done" : idx === j ? "swap" : "idle"
  }));
  const payload = {
    type: "partition-search",
    title: `a 分割 i=${i}（a 长 ${m}），b 分割 j=${j}（b 长 ${n}）`,
    leftSeq,
    rightSeq,
    cutLeft: i,
    cutRight: j,
    range: { seq: "left", lo: 0, hi: m, label: `i 的候选范围 [0, ${m}]` },
    pointers: [],
    formulaText: `half=${o.half === undefined ? "?" : o.half}：左半 i+j=${i + j} 个；leftMax=${fmtInfinity(o.leftMax)}，rightMin=${fmtInfinity(o.rightMin)}`
  };
  if (m > 0) payload.pointers.push({ name: "i", seq: "left", index: clampInt(i, 0, m - 1), color: "a" });
  if (n > 0) payload.pointers.push({ name: "j", seq: "right", index: clampInt(j, 0, n - 1), color: "b" });
  if (m > 0 && Number.isInteger(o.candidate)) {
    payload.candidate = { value: a[clampInt(o.candidate, 0, m - 1)], label: `i=${o.candidate}`, seq: "left", index: clampInt(o.candidate, 0, m - 1), state: "active" };
  }
  return payload;
}

/** array 载荷：归并过程中的两个输入指针与已合并结果。 */
function mergeVisual(a, b, merged, i, j, opts) {
  const o = opts || {};
  const items = merged.map((value, idx) => ({
    value,
    state: idx === merged.length - 1 ? "active" : "done",
    label: `m[${idx}]`
  }));
  const pointers = [];
  if (a.length > 0) pointers.push({ name: "i", index: clampInt(i, 0, a.length - 1), color: "a" });
  if (b.length > 0) pointers.push({ name: "j", index: clampInt(j, 0, b.length - 1), color: "b" });
  const auxRows = [
    { title: "a", items: a.length ? a.map((v, idx) => `${idx}:${v}`) : ["空"] },
    { title: "b", items: b.length ? b.map((v, idx) => `${idx}:${v}`) : ["空"] },
    { title: "merged", items: merged.length ? merged.map((v) => String(v)) : ["空"] }
  ];
  if (o.total !== undefined) auxRows.push({ title: "中位", items: [`total=${o.total}`, o.answerText || "待定"] });
  return { type: "array", items, pointers, auxRows };
}

/** line-chart 载荷：合并后的有序序列，标注中位位置。 */
function medianChart(merged, opts) {
  const o = opts || {};
  const total = merged.length;
  const points = merged.map((value, idx) => ({
    x: idx,
    value,
    label: `m[${idx}]`,
    state: o.centerIndices && o.centerIndices.includes(idx) ? "active" : idx < (o.leftCount || 0) ? "done" : "idle",
    role: o.centerIndices && o.centerIndices.includes(idx) ? "min" : ""
  }));
  const annotations = [];
  if (o.centerIndices) {
    for (const idx of o.centerIndices) {
      annotations.push({ pointIndex: idx, text: `中位位置 ${idx}`, state: "active" });
    }
  }
  const segments = [];
  if (o.leftCount !== undefined) {
    segments.push({ start: 0, end: Math.max(0, o.leftCount - 1), label: "左半", state: "done" });
  }
  return {
    type: "line-chart",
    points,
    series: [{ name: "合并序列", values: merged.slice(), colorToken: "accent" }],
    segments,
    annotations,
    axis: { xLabel: `下标（total=${total}）`, yLabel: "元素值" }
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const a0 = data.nums1;
  const b0 = data.nums2;
  const swap = a0.length > b0.length;
  const a = swap ? b0 : a0;
  const b = swap ? a0 : b0;
  const m = a.length;
  const n = b.length;
  const total = m + n;
  const half = Math.floor((total + 1) / 2);
  const steps = [];
  let lo = 0;
  let hi = m;
  let i = 0;
  let j = half;
  let leftMax = -Infinity;
  let rightMin = Infinity;
  let answer = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：a=[${a.join(", ")}]（长 ${m}），b=[${b.join(", ")}]（长 ${n}）`,
    description: `两个数组共 ${total} 个元素；${swap ? `因为 nums1 更长，先交换角色，让 a 始终是较短的那个` : "nums1 本来就不更长，直接令 a=nums1、b=nums2"}。只在 a 上二分，i 的范围是 0~${m}。`,
    codeLines: { py: [2, 3, 4], js: [2, 3] },
    variables: [
      { name: "m", value: String(m), changed: true },
      { name: "n", value: String(n), changed: true },
      { name: "total", value: String(total), changed: true }
    ],
    visual: partitionVisual(a, b, { i, j, half }),
    invariant: "目标：把两个数组各切一刀，左半恰好 half 个元素，且左半最大值不超过右半最小值。"
  });

  push({
    title: `左半大小 half=⌊(${total}+1)/2⌋=${half}`,
    description: `中位数只依赖“左半有 ${half} 个元素”这件事：i 个来自 a、j 个来自 b，且 i+j=${half}。所以只要确定 i，j 就自动等于 ${half}-i。`,
    codeLines: { py: [6], js: [5] },
    variables: [
      { name: "half", value: String(half), changed: true },
      { name: "i + j", value: String(half), changed: false }
    ],
    visual: partitionVisual(a, b, { i, j, half }),
    invariant: "不变量：j = half - i，两个分割线联动。"
  });

  while (lo <= hi) {
    i = Math.floor((lo + hi) / 2);
    j = half - i;
    const leftA = i > 0 ? a[i - 1] : -Infinity;
    const rightA = i < m ? a[i] : Infinity;
    const leftB = j > 0 ? b[j - 1] : -Infinity;
    const rightB = j < n ? b[j] : Infinity;
    leftMax = Math.max(leftA, leftB);
    rightMin = Math.min(rightA, rightB);

    push({
      title: `二分：i=⌊(${lo}+${hi})/2⌋=${i}，j=${half}-${i}=${j}`,
      description: `i 在 a 上切开 ${i} 个元素，j 在 b 上切开 ${j} 个；两者相加正好 ${i + j}=${half}。接下来检查两条交叉不等关系。`,
      codeLines: { py: [8, 9], js: [7, 8] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "i", value: String(i), changed: true },
        { name: "j", value: String(j), changed: true }
      ],
      visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
      invariant: "不变量：左半元素个数固定为 half，只调整 i 的分配。"
    });

    push({
      title: `取边界：leftA=${fmtInfinity(leftA)}，rightA=${fmtInfinity(rightA)}，leftB=${fmtInfinity(leftB)}，rightB=${fmtInfinity(rightB)}`,
      description: `i=${i} 时 leftA 是 a 左半最后一个元素，rightA 是 a 右半第一个；j=${j} 时同理。i=0 则 leftA=−∞，i=${m} 则 rightA=+∞，哨兵让空半区也能参与比较。`,
      codeLines: { py: [10, 11, 12, 13], js: [9, 10, 11, 12] },
      variables: [
        { name: "leftA", value: fmtInfinity(leftA), changed: true },
        { name: "rightA", value: fmtInfinity(rightA), changed: true },
        { name: "leftB", value: fmtInfinity(leftB), changed: true },
        { name: "rightB", value: fmtInfinity(rightB), changed: true }
      ],
      visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
      invariant: "哨兵不是真实元素，只保证比较在空半区时也有意义。"
    });

    push({
      title: `检查 leftA=${fmtInfinity(leftA)} ≤ rightB=${fmtInfinity(rightB)} 且 leftB=${fmtInfinity(leftB)} ≤ rightA=${fmtInfinity(rightA)}`,
      description: `两条不等式表示“左半的最大值不超过右半的最小值”，即分割合法。当前 leftA=${fmtInfinity(leftA)} 与 rightB=${fmtInfinity(rightB)} 比较：${leftA <= rightB ? "第一条成立" : "第一条不成立"}；leftB=${fmtInfinity(leftB)} 与 rightA=${fmtInfinity(rightA)} 比较：${leftB <= rightA ? "第二条成立" : "第二条不成立"}。`,
      codeLines: { py: [14], js: [13] },
      variables: [
        { name: "左半最大", value: fmtInfinity(leftMax), changed: true },
        { name: "右半最小", value: fmtInfinity(rightMin), changed: true }
      ],
      visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
      invariant: "合法分割的充要条件：leftA ≤ rightB 且 leftB ≤ rightA。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `若 leftA=${fmtInfinity(leftA)} > rightB=${fmtInfinity(rightB)}，说明 a 的左半取多了，应该怎么移动 i？`,
            options: [`hi = i - 1 = ${i - 1}（减少 i）`, `lo = i + 1 = ${i + 1}（增加 i）`, "i 保持不变"],
            answerIndex: leftA > rightB ? 0 : 1,
            explanation:
              leftA > rightB
                ? `a 的左半最后一个元素太大，说明 i 切多了，要把 i 往左收，即 hi = i - 1。`
                : `a 的左半还不够大，说明 i 切少了，要把 i 往右推，即 lo = i + 1。`
          }
    });
    quizPlaced = true;

    if (leftA <= rightB && leftB <= rightA) {
      if (total % 2 === 1) {
        answer = leftMax;
        push({
          title: `合法且总数为奇数 ${total}：中位数 = leftMax = ${leftMax}`,
          description: `奇数个元素时中位数就是左半的最大值 ${leftMax}；右半最小的 ${rightMin} 比它大，不需要参与平均。`,
          codeLines: { py: [15, 16], js: [14] },
          variables: [{ name: "中位数", value: String(leftMax), changed: true }],
          visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
          invariant: "奇数：左半比右半多一个元素，多出来的就是中位。"
        });
      } else {
        answer = (leftMax + rightMin) / 2;
        push({
          title: `合法且总数为偶数 ${total}：中位数 = (${leftMax} + ${rightMin}) / 2 = ${answer}`,
          description: `偶数个元素时中间有两个数：左半最大 ${leftMax} 与右半最小 ${rightMin}，取平均得到 ${answer}。`,
          codeLines: { py: [17], js: [15] },
          variables: [{ name: "中位数", value: String(answer), changed: true }],
          visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
          invariant: "偶数：中间两数分居左右半区。"
        });
      }
      break;
    }

    if (leftA > rightB) {
      push({
        title: `leftA=${fmtInfinity(leftA)} > rightB=${fmtInfinity(rightB)}：i 切多了，hi = ${i - 1}`,
        description: `a 的左半最后一个元素比 b 的右半第一个还大，说明 i 应该更小；hi 从 ${hi} 收缩到 ${i - 1}，在左半边继续二分。`,
        codeLines: { py: [18, 19], js: [17, 18] },
        variables: [{ name: "hi", value: `${hi} → ${i - 1}`, changed: true }],
        visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
        invariant: "不变量：合法 i 一定在 [lo, hi] 内。"
      });
      hi = i - 1;
    } else {
      push({
        title: `leftB=${fmtInfinity(leftB)} > rightA=${fmtInfinity(rightA)}：i 切少了，lo = ${i + 1}`,
        description: `b 的左半最后一个元素比 a 的右半第一个还大，说明 i 应该更大；lo 从 ${lo} 移到 ${i + 1}，在右半边继续二分。`,
        codeLines: { py: [20, 21], js: [19, 20] },
        variables: [{ name: "lo", value: `${lo} → ${i + 1}`, changed: true }],
        visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
        invariant: "不变量：合法 i 一定在 [lo, hi] 内。"
      });
      lo = i + 1;
    }
  }

  push({
    title: `答案：${answer}`,
    description: `最终分割 i=${i}、j=${j}，左半最大 ${fmtInfinity(leftMax)}、右半最小 ${fmtInfinity(rightMin)}；${
      total % 2 === 1 ? `奇数个元素，中位数就是 ${answer}` : `偶数个元素，中位数是 (${leftMax}+${rightMin})/2 = ${answer}`
    }。`,
    codeLines: { py: [16, 17], js: [14, 15] },
    variables: [
      { name: "i", value: String(i), changed: false },
      { name: "j", value: String(j), changed: false },
      { name: "中位数", value: String(answer), changed: true }
    ],
    visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
    invariant: "终止：分割合法，左右半区大小满足要求。"
  });

  push({
    title: "复杂度回顾",
    description: `只在长度为 ${m} 的较短数组上二分，最多 ⌈log2(${m}+1)⌉ 轮；时间 O(log(min(m,n)))，额外空间只有 i、j、哨兵等常数个变量，是 O(1)。`,
    codeLines: { py: [7], js: [6] },
    variables: [
      { name: "时间", value: "O(log(min(m,n)))", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
    invariant: "对数时间来自在短数组上二分，不在长数组上扫描。"
  });

  const reviews = [
    {
      title: "复盘：为什么在较短数组上二分",
      description: `i 的范围是 0~m，m 越小轮数越少；j 由 half-i 决定，可能落在 0~n 之外，所以循环中要允许 j 越界并用哨兵兜底。m=${m} 时这是效率关键。`,
      codeLines: { py: [2, 3], js: [2] },
      variables: [{ name: "短数组长度", value: String(Math.min(m, n)), changed: false }]
    },
    {
      title: "复盘：奇数与偶数的统一",
      description: `half 用上取整，奇数时左半比右半多一个元素，答案就是 leftMax；偶数时左右各半，答案取平均。n=${n}、m=${m} 时同一个循环就能覆盖两种情况。`,
      codeLines: { py: [15, 16, 17], js: [14, 15] },
      variables: [{ name: "total", value: String(total), changed: false }]
    },
    {
      title: "复盘：哨兵的边界情况",
      description: `i=0 时 leftA=−∞，i=m 时 rightA=+∞；j=0 与 j=n 同理。没有哨兵就要写大量空数组分支，n=${n} 的边界输入尤其容易出错。`,
      codeLines: { py: [10, 11, 12, 13], js: [9, 10, 11, 12] },
      variables: [{ name: "哨兵", value: "−∞ / +∞", changed: false }]
    },
    {
      title: "复盘：与归并解法的对比",
      description: `归并要真正合并 ${total} 个元素再取中位，时间 O(m+n)；这里只二分 ${m} 次，不复制任何数组。数据量越大，对数解法的优势越明显。`,
      codeLines: { py: [7, 8], js: [6, 7] },
      variables: [{ name: "归并代价", value: String(total), changed: false }]
    },
    {
      title: "复盘：汇报时的表达",
      description: `面试中先说清“左半大小固定、i 决定 j、两条不等式”，再写代码；n=${n} 的边界与奇偶分支都能从这三句话推出来，不需要背模板。`,
      codeLines: { py: [14], js: [13] },
      variables: [{ name: "核心", value: "两条不等式", changed: false }]
    },
    {
      title: "复盘：i 越界时 j 一定越界吗",
      description: `i 在 0~${m} 内，j=half-i 却可能为负或大于 ${n}；此时对应的 left/right 会取到哨兵，不等式仍然有意义。二分区间不变，只是边界值变大或变小。`,
      codeLines: { py: [9], js: [8] },
      variables: [{ name: "j 范围", value: `可能超出 0~${n}`, changed: false }]
    },
    {
      title: "复盘：为什么答案唯一",
      description: `合法分割出现时 i 一定唯一：i 增大 1，leftA 只会变大、rightB 只会变小，两条不等式不可能在多个 i 上同时成立。n=${n} 时循环一旦进入合法分支就直接 break。`,
      codeLines: { py: [14], js: [13] },
      variables: [{ name: "i", value: String(i), changed: false }]
    },
    {
      title: "复盘：与第 k 小问题的联系",
      description: `同样的分割思想可以推广到“两个有序数组的第 k 小元素”：固定左半大小为 k，合法分割时 leftMax 就是答案。中位数只是 k=half 的特例，m=${m}、n=${n} 时完全适用。`,
      codeLines: { py: [6], js: [5] },
      variables: [{ name: "推广", value: "第 k 小", changed: false }]
    },
    {
      title: "复盘：浮点与整数",
      description: `奇数答案一定是整数；偶数可能是 x.5 这样的小数。Python 的 / 与 JS 的 / 都返回浮点，不能用整除。total=${total} 时答案 ${answer} 就是最终结果。`,
      codeLines: { py: [16, 17], js: [14, 15] },
      variables: [{ name: "答案", value: String(answer), changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: partitionVisual(a, b, { i, j, half, leftMax, rightMin }),
      invariant: "复盘不变量：分割合法性与左右半区大小始终一致。"
    });
  }

  return steps;
}

/* ------------------------------ 对照：归并取中位 ------------------------------ */

function contrastGenerateSteps(data) {
  const a = data.nums1;
  const b = data.nums2;
  const total = a.length + b.length;
  const steps = [];
  const merged = [];
  let i = 0;
  let j = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `归并解法：a=[${a.join(", ")}]，b=[${b.join(", ")}]，total=${total}`,
    description: `最直观的做法是把两个有序数组合并成一个有序数组，再按下标取中位数；${total} 个元素需要搬运一遍，时间 O(m+n)，空间 O(m+n)，用来和主解法的 O(log) 形成对照。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "i", value: "0", changed: true },
      { name: "j", value: "0", changed: true }
    ],
    visual: mergeVisual(a, b, merged, i, j, { total }),
    invariant: "不变量：merged 始终有序，且由 a、b 已处理的前缀组成。"
  });

  while (i < a.length && j < b.length) {
    const takeA = a[i] <= b[j];
    push({
      title: `比较 a[${i}]=${a[i]} 与 b[${j}]=${b[j]}`,
      description: `${takeA ? `a[${i}]=${a[i]} 不大于 b[${j}]=${b[j]}，先取 a` : `b[${j}]=${b[j]} 更小，先取 b`}；归并的每一步只需要比较两个队头，因为两个输入数组各自有序。`,
      codeLines: { py: [5, 6, 7, 8], js: [5, 6, 7] },
      variables: [
        { name: "a[i]", value: String(a[i]), changed: true },
        { name: "b[j]", value: String(b[j]), changed: true }
      ],
      visual: mergeVisual(a, b, merged, i, j, { total }),
      invariant: "不变量：取走较小者后，merged 仍然有序。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `a[${i}]=${a[i]}、b[${j}]=${b[j]}，下一步应该取谁？`,
            options: [
              takeA ? `a[${i}]=${a[i]}` : `b[${j}]=${b[j]}`,
              takeA ? `b[${j}]=${b[j]}` : `a[${i}]=${a[i]}`,
              "随机取一个都可以"
            ],
            answerIndex: 0,
            explanation: `归并必须取两个队头中较小的那个，才能保证结果有序；这里较小的是 ${takeA ? a[i] : b[j]}。`
          }
    });
    quizPlaced = true;
    if (takeA) {
      merged.push(a[i]);
      i += 1;
    } else {
      merged.push(b[j]);
      j += 1;
    }
    push({
      title: `取走 ${merged[merged.length - 1]}：merged=[${merged.join(", ")}]`,
      description: `当前已合并 ${merged.length} 个元素；i=${i}、j=${j}。${i >= a.length ? "a 已取完，" : ""}${j >= b.length ? "b 已取完，" : ""}剩余部分可以直接接在末尾。`,
      codeLines: { py: [6, 8], js: [6, 8] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "j", value: String(j), changed: true },
        { name: "merged 长度", value: String(merged.length), changed: true }
      ],
      visual: mergeVisual(a, b, merged, i, j, { total }),
      invariant: "不变量：merged 是有序的已合并前缀。"
    });
  }

  while (i < a.length) {
    merged.push(a[i]);
    i += 1;
    push({
      title: `a 剩余：追加 ${merged[merged.length - 1]}`,
      description: `b 已取完，a 剩下的 ${a.length - i} 个元素本来就有序，直接依次追加；merged 现在有 ${merged.length} 个元素。`,
      codeLines: { py: [9], js: [9] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "merged 长度", value: String(merged.length), changed: true }
      ],
      visual: mergeVisual(a, b, merged, i, j, { total }),
      invariant: "不变量：剩余段整体不小于 merged 末尾。"
    });
  }
  while (j < b.length) {
    merged.push(b[j]);
    j += 1;
    push({
      title: `b 剩余：追加 ${merged[merged.length - 1]}`,
      description: `a 已取完，b 剩下的 ${b.length - j} 个元素依次追加；merged 现在有 ${merged.length} 个元素，已经完整有序。`,
      codeLines: { py: [10], js: [10] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "merged 长度", value: String(merged.length), changed: true }
      ],
      visual: mergeVisual(a, b, merged, i, j, { total }),
      invariant: "不变量：剩余段整体不小于 merged 末尾。"
    });
  }

  const mid = Math.floor(total / 2);
  const answer = total % 2 === 1 ? merged[mid] : (merged[mid - 1] + merged[mid]) / 2;
  push({
    title: `取中位：total=${total}，mid=${mid}，答案 ${answer}`,
    description:
      total % 2 === 1
        ? `奇数个元素，中位数就是 merged[${mid}]=${merged[mid]}。`
        : `偶数个元素，中间两个是 merged[${mid - 1}]=${merged[mid - 1]} 与 merged[${mid}]=${merged[mid]}，平均得到 ${answer}。`,
    codeLines: { py: [11, 12, 13, 14, 15], js: [11, 12, 13, 14] },
    variables: [
      { name: "mid", value: String(mid), changed: true },
      { name: "中位数", value: String(answer), changed: true }
    ],
    visual: mergeVisual(a, b, merged, i, j, { total, answerText: `中位数 ${answer}` }),
    invariant: "终止：merged 完整有序，中位下标直接可算。"
  });

  push({
    title: "复杂度回顾",
    description: `归并需要移动 ${total} 个元素，时间 O(m+n)=O(${total})，空间同样 O(${total})；而主解法只在短数组上二分，n=${b.length}、m=${a.length} 时分别是对数级与线性级。`,
    codeLines: { py: [4], js: [4] },
    variables: [
      { name: "时间", value: `O(${total})`, changed: false },
      { name: "空间", value: `O(${total})`, changed: false }
    ],
    visual: mergeVisual(a, b, merged, i, j, { total, answerText: `中位数 ${answer}` }),
    invariant: "线性代价来自真正合并了所有元素。"
  });

  const reviews = [
    {
      title: "复盘：归并为什么可靠",
      description: `两个输入各自有序，所以每一步的最小值一定在两个队头之一；取走它之后，剩余部分仍然有序。n=${b.length} 的归纳成立，结果必然有序。`,
      codeLines: { py: [5], js: [5] },
      variables: [{ name: "total", value: String(total), changed: false }]
    },
    {
      title: "复盘：中位下标",
      description: `长度为 ${total} 时，奇数取下标 ${mid}，偶数取 ${mid - 1} 与 ${mid} 的平均；注意偶数时两个下标都必须存在，total 至少为 2。`,
      codeLines: { py: [11, 12, 13], js: [11, 12, 13] },
      variables: [{ name: "mid", value: String(mid), changed: false }]
    },
    {
      title: "复盘：一侧为空的边界",
      description: `若 a 为空，归并循环一次都不执行，直接追加 b；中位数就是 b 的中位。total=${total} 时主解法同样靠哨兵处理，这正是边界输入值得单独测试的原因。`,
      codeLines: { py: [9, 10], js: [9, 10] },
      variables: [{ name: "a 长度", value: String(a.length), changed: false }]
    },
    {
      title: "复盘：为什么最后两段可以直接拼接",
      description: `当一侧取完时，另一侧剩余部分已经有序，且不小于 merged 末尾；整体追加不会破坏顺序。total=${total} 时最多再追加 ${total} 个元素。`,
      codeLines: { py: [11, 12], js: [13, 14] },
      variables: [{ name: "剩余", value: String(a.length - i + b.length - j), changed: false }]
    },
    {
      title: "复盘：稳定与相等元素",
      description: `比较用小于等于，相等时优先取 a，保证归并稳定；中位数只关心值，稳定与否不影响答案，但面试官可能追问排序稳定性。total=${total} 时无差别。`,
      codeLines: { py: [5], js: [5] },
      variables: [{ name: "相等策略", value: "先取 a", changed: false }]
    },
    {
      title: "复盘：归并的空间代价",
      description: `merged 长度等于 ${total}，所以空间是 O(m+n)；主解法只用常数个变量。数据量大时，归并的内存与拷贝成本会成为瓶颈。`,
      codeLines: { py: [2], js: [2] },
      variables: [{ name: "merged 长度", value: String(merged.length), changed: false }]
    },
    {
      title: "复盘：答案一致性",
      description: `归并得到的 ${answer} 与主解法二分得到的答案必然相同，因为中位数唯一；两条路径只是代价不同。total=${total} 时可以用它交叉验证。`,
      codeLines: { py: [16, 17], js: [17, 18] },
      variables: [{ name: "答案", value: String(answer), changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 8) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: mergeVisual(a, b, merged, i, j, { total, answerText: `中位数 ${answer}` }),
      invariant: "复盘不变量：merged 始终有序。"
    });
  }

  return steps;
}

/* ------------------------------ 变式：奇偶与边界哨兵 ------------------------------ */

function variantGenerateSteps(data) {
  const a = data.nums1;
  const b = data.nums2;
  const total = a.length + b.length;
  const merged = [...a, ...b].sort((x, y) => x - y);
  const steps = [];
  const m = a.length;
  const n = b.length;
  const half = Math.floor((total + 1) / 2);
  const i = clampInt(Math.floor(m / 2), 0, m);
  const j = clampInt(half - i, 0, n);
  const leftA = i > 0 ? a[i - 1] : -Infinity;
  const rightA = i < m ? a[i] : Infinity;
  const leftB = j > 0 ? b[j - 1] : -Infinity;
  const rightB = j < n ? b[j] : Infinity;
  const leftMax = Math.max(leftA, leftB);
  const rightMin = Math.min(rightA, rightB);
  const odd = total % 2 === 1;
  const centerIndices = odd ? [Math.floor(total / 2)] : [total / 2 - 1, total / 2];
  const answer = odd ? merged[Math.floor(total / 2)] : (merged[total / 2 - 1] + merged[total / 2]) / 2;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `变式开场：total=${total}，${odd ? "奇数" : "偶数"}个元素`,
    description: `把两个数组合并后得到 [${merged.join(", ")}]；中位数的位置只取决于总数 ${total} 的奇偶，而边界值则取决于分割线是否落在数组两端。`,
    codeLines: { py: [6, 7], js: [7, 8] },
    variables: [
      { name: "total", value: String(total), changed: true },
      { name: "奇偶", value: odd ? "奇数" : "偶数", changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "不变量：中位位置由 total 唯一决定。"
  });

  push({
    title: odd ? `奇数：唯一中位下标 ${centerIndices[0]}` : `偶数：两个中位下标 ${centerIndices[0]} 与 ${centerIndices[1]}`,
    description: odd
      ? `total=${total} 是奇数，合并序列正中间只有一个元素，下标 ${centerIndices[0]}，值为 ${merged[centerIndices[0]]}。`
      : `total=${total} 是偶数，正中间有两个元素，下标 ${centerIndices[0]} 与 ${centerIndices[1]}，值为 ${merged[centerIndices[0]]} 和 ${merged[centerIndices[1]]}。`,
    codeLines: { py: [14, 15, 16], js: [15, 16, 17] },
    variables: [
      { name: "中位下标", value: centerIndices.join(" 与 "), changed: true },
      { name: "中位数", value: String(answer), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "不变量：奇数取一个，偶数取两个。"
  });

  push({
    title: `哨兵演示：i=${i}，leftA=${fmtInfinity(leftA)}`,
    description: `i=${i}，${i > 0 ? `leftA 取 a[${i - 1}]=${a[i - 1]}` : "i 为 0，a 的左半为空，leftA 记为 −∞"}；空半区用负无穷兜底，保证 max(leftA, leftB) 不会被空值污染。`,
    codeLines: { py: [9, 10], js: [10, 11] },
    variables: [
      { name: "i", value: String(i), changed: true },
      { name: "leftA", value: fmtInfinity(leftA), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "哨兵性质：−∞ 不大于任何真实元素。"
  });

  push({
    title: `哨兵演示：i=${i}，rightA=${fmtInfinity(rightA)}`,
    description: `i=${i}，${i < m ? `rightA 取 a[${i}]=${a[i]}` : `i 等于 a 的长度 ${m}，右半为空，rightA 记为 +∞`}；正无穷保证空右半不会让 min(rightA, rightB) 变小。`,
    codeLines: { py: [10, 11], js: [10, 11] },
    variables: [
      { name: "m", value: String(m), changed: false },
      { name: "rightA", value: fmtInfinity(rightA), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "哨兵性质：+∞ 不小于任何真实元素。"
  });

  push({
    title: `哨兵演示：j=${j}，leftB=${fmtInfinity(leftB)}，rightB=${fmtInfinity(rightB)}`,
    description: `${j > 0 ? `leftB 取 b[${j - 1}]=${b[j - 1]}` : "j 为 0，leftB 记为 −∞"}；${j < n ? `rightB 取 b[${j}]=${b[j]}` : `j 等于 b 的长度 ${n}，rightB 记为 +∞`}。四条边界值合起来才能算出左右半区极值。`,
    codeLines: { py: [12, 13], js: [11, 12] },
    variables: [
      { name: "j", value: String(j), changed: true },
      { name: "leftB", value: fmtInfinity(leftB), changed: true },
      { name: "rightB", value: fmtInfinity(rightB), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "四个边界值：leftA、rightA、leftB、rightB。"
  });

  push({
    title: `左右极值：leftMax=max(${fmtInfinity(leftA)}, ${fmtInfinity(leftB)})=${fmtInfinity(leftMax)}；rightMin=${fmtInfinity(rightMin)}`,
    description: `leftMax 是左半的最大值 ${fmtInfinity(leftMax)}，rightMin 是右半的最小值 ${fmtInfinity(rightMin)}；合法分割时 leftMax ≤ rightMin，中位数只可能由这两个值组合出来。`,
    codeLines: { py: [14], js: [13] },
    variables: [
      { name: "leftMax", value: fmtInfinity(leftMax), changed: true },
      { name: "rightMin", value: fmtInfinity(rightMin), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "中位数公式只依赖 leftMax 与 rightMin。"
  });

  push({
    title: odd ? `奇数公式：中位数 = leftMax = ${leftMax}` : `偶数公式：中位数 = (${leftMax} + ${rightMin}) / 2 = ${answer}`,
    description: odd
      ? `total=${total} 为奇数时，左半比右半多一个元素，多出来的那个就是 leftMax，所以直接返回 ${leftMax}。`
      : `total=${total} 为偶数时，中间两数分别落在左右半区，取 leftMax=${leftMax} 与 rightMin=${rightMin} 的平均。`,
    codeLines: { py: [15, 16, 17], js: [14, 15, 16] },
    variables: [
      { name: "奇偶", value: odd ? "奇数" : "偶数", changed: false },
      { name: "中位数", value: String(answer), changed: true }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "奇偶公式统一在 leftMax / rightMin 上。",
    quizPrompt: {
      question: `total=${total} 为${odd ? "奇数" : "偶数"}时，中位数应该用哪个公式？`,
      options: odd
        ? [`leftMax = ${leftMax}`, `(leftMax + rightMin) / 2 = ${answer}`, `rightMin = ${rightMin}`]
        : [`(leftMax + rightMin) / 2 = ${answer}`, `leftMax = ${leftMax}`, `rightMin = ${rightMin}`],
      answerIndex: 0,
      explanation: odd
        ? `奇数个元素时左半比右半多一个，多出来的 leftMax=${leftMax} 就是中位。`
        : `偶数个元素时中间两数分居左右半区，取 leftMax=${leftMax} 与 rightMin=${rightMin} 的平均。`
    }
  });

  push({
    title: "边界检查：一侧为空",
    description: `若 a 为空（m=0），则 i 只能为 0，leftA=−∞、rightA=+∞；公式退化为只用 b 的边界值。total=${total} 时这与直接在 b 上取中位完全一致。`,
    codeLines: { py: [4, 5], js: [3, 4] },
    variables: [
      { name: "m", value: String(m), changed: false },
      { name: "n", value: String(n), changed: false }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "空数组不是特例，哨兵会自动处理。"
  });

  push({
    title: "复杂度回顾",
    description: `本变式只演示奇偶与哨兵，真正求分割仍需在短数组上二分；total=${total} 时中位数公式是 O(1)，二分部分是 O(log(min(m,n)))，空间 O(1)。`,
    codeLines: { py: [17], js: [18] },
    variables: [
      { name: "时间", value: "O(log(min(m,n)))", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: medianChart(merged, { centerIndices, leftCount: half }),
    invariant: "奇偶与哨兵都只是常数级处理。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0004",
  number: 4,
  order: 68,
  title: "寻找两个正序数组的中位数",
  difficulty: "困难",
  categoryId: "binary-search",
  estimatedTime: "50~80 分钟",
  signals: ["两数组中位数", "双分割线", "左右半区", "奇偶哨兵"],
  tags: ["二分查找", "数组", "分治"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "partition-search",
  secondaryVisualizers: ["line-chart", "array"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0004",
  hrefHot: "problem.html?id=lc0004",
  dataFile: "hot100/data/lc0004.js",
  oneLiner: "把两个数组各切一刀，让左半恰好一半且左半最大不超过右半最小；在短数组上二分这个切点。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定两个升序数组 nums1 与 nums2，请返回它们合并后的中位数。若合并后元素个数为奇数，中位数是正中间那个数；若为偶数，是中间两个数的平均值。要求时间复杂度 O(log(m+n))，其中 m、n 分别是两个数组的长度。</p><p>最容易想到的是归并，但题目要求对数时间。关键观察：中位数只关心“左半有多少个元素、左半最大与右半最小是什么”，所以不需要真的合并，只需要在两个数组上找一条合法的分割线。</p>",
    examples: [
      {
        input: "1,3 | 2",
        output: "2",
        explanation: "合并为 [1,2,3]，中位数是正中间的 2；分割 i=1、j=1 时左半 {1,2}、右半 {3}。"
      },
      {
        input: "1,2 | 3,4",
        output: "2.5",
        explanation: "合并为 [1,2,3,4]，中位数是 (2+3)/2=2.5；左半最大 2、右半最小 3。"
      },
      {
        input: " | 7",
        output: "7",
        explanation: "nums1 为空，中位数就是 nums2 的中位数；哨兵把空数组的边界处理成 −∞ 与 +∞。"
      }
    ],
    constraints: [
      "0 ≤ m, n ≤ 10（教学演示上限），且 m+n ≥ 1：允许一侧为空，但两侧不能同时为空。",
      "nums1、nums2 非递减：有序性是分割线合法性的基础，否则只能排序后取中位。",
      "元素为 -1000~1000 的整数：可能是负数，平均值可能是小数。",
      "要求 O(log(m+n))：归并 O(m+n) 虽然正确，但不符合题目要求。",
      "中位数可能为小数：偶数个元素时返回平均值，不能整除时保留小数。"
    ],
    terms: [
      "分割线：i 表示 a 左半取 i 个，j 表示 b 左半取 j 个。",
      "左半大小：i+j 恒等于 half=⌈(m+n)/2⌉。",
      "合法分割：leftA ≤ rightB 且 leftB ≤ rightA。",
      "哨兵：i=0 时 leftA=−∞，i=m 时 rightA=+∞，用于统一空半区。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>两个有序数组 + 中位数 + 对数时间，这是“在答案空间上二分”的典型：二分对象不是元素，而是较短数组上的切点 i。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>固定左半大小 half，i 决定 j=half-i；合法分割满足 leftA ≤ rightB 且 leftB ≤ rightA。不合法时，哪一侧越界就朝哪边调整 i。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要 a、b 两个数组与 i、j、四个边界值；空半区用 ±∞ 哨兵，奇偶用 (m+n)%2 判断，答案是 leftMax 或两个中间值的平均。</p>"
  ],

  analogyHtml:
    "<p>生活类比：两摞按身高排好的队伍要合成一队，你想找正中间那个人，却不想真的合并。你可以分别在两摞里划一条线：左边一共站一半的人，右边站另一半。</p><ul><li>如果左边最高的比右边最矮的还高，说明这条线划偏了，要往左挪。</li><li>反过来左边最矮的比右边最高的还高，说明要往右挪。</li><li>线划对了，中位就在线的两侧：奇数取左边最高，偶数取两边平均。</li></ul><p>配合第 1 张交互图拖动分割线，再切到第 2 张图理解奇偶与哨兵。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 归并后取中位</div><div class=\"compare-body\"><ul><li>合并两个有序数组，再按下标取中位。</li><li>时间 O(m+n)，空间 O(m+n)。</li><li>正确但不符合对数要求。</li></ul><div class=\"compare-highlight\">冗余来源：中位只关心中间的一两个元素，归并却把所有元素都搬了一遍。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 短数组二分分割</div><div class=\"compare-body\"><ul><li>在较短数组上二分切点 i，j 由 half 决定。</li><li>两条不等式判断合法性，不合法就收缩一半。</li><li>时间 O(log(min(m,n)))，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：中位数只依赖左右半区的极值，不需要完整合并。</div></div></div>",

  insightHtml:
    "<p>状态定义：i ∈ [0, m] 是 a 的分割线，j = half - i 是 b 的分割线，其中 half = ⌈(m+n)/2⌉。四个边界值 leftA、rightA、leftB、rightB 由 i、j 与哨兵确定。</p><p>转移：若 leftA &gt; rightB，说明 a 的左半取多了，hi = i-1；若 leftB &gt; rightA，说明 a 的左半取少了，lo = i+1；两者都满足时分割合法，奇数返回 max(leftA,leftB)，偶数再与 min(rightA,rightB) 平均。</p>",

  proofHtml:
    "<p>初始化：i 的搜索范围是 [0, m]，m 是较短数组长度；half 固定左半大小，j=half-i 可能落在 [0, n] 之外，但边界值用哨兵兜底，比较仍然有意义。</p><p>保持：若 leftA &gt; rightB，则所有大于 i 的切点都不合法，hi=i-1 不丢答案；若 leftB &gt; rightA，则所有小于 i 的切点都不合法，lo=i+1 不丢答案。合法切点始终在区间内。</p><p>终止：区间缩小到空之前一定找到合法切点，因为中位数必然存在；此时左半恰好 half 个元素，奇数时它就是中位，偶数时中位在左右边界之间。循环最多 log2(m+1) 轮。</p>",

  walkthroughHtml:
    "<ol><li>nums1=[1,3]、nums2=[2]：较短的是 b，交换后 a=[2]、b=[1,3]，m=1、n=2，total=3，half=2。</li><li>i=⌊(0+1)/2⌋=0，j=2：leftA=−∞，rightA=2，leftB=3，rightB=+∞。</li><li>leftB=3 &gt; rightA=2，不合法，lo=i+1=1。</li><li>i=1，j=1：leftA=2，rightA=+∞，leftB=1，rightB=3；两条不等式 2≤3 与 1≤+∞ 都成立。</li><li>total=3 为奇数，中位数 = max(2,1) = 2。</li><li>[1,2] 与 [3,4]：total=4、half=2；i=1、j=1 时 leftMax=2、rightMin=3，偶数取平均 2.5。</li><li>空数组 [ ] 与 [7]：m=0 时循环只跑一次 i=0、j=1，leftMax=7，返回 7。</li></ol>",

  complexity: {
    time: "O(log(min(m,n)))",
    space: "O(1)",
    best: "O(1)：第一次分割就合法",
    worst: "O(log(min(m,n)))：在短数组上二分到底",
    amortized: "不适用：没有均摊结构",
    reason: "二分只发生在较短的数组上，i 的范围是 0~min(m,n)；每轮常数次比较与哨兵判断，额外空间只有几个边界变量。",
    prerequisites: ["两个数组各自有序", "左半大小固定", "哨兵与奇偶处理"],
    signals: ["两数组中位数", "分割线", "O(log) 要求"]
  },

  figures: [
    {
      id: "fig-04-partition",
      title: "双分割线：左半一半，左不大于右",
      instruction: "点击热点查看 i、j、左半最大与右半最小；切换“分割视角 / 合法性视角”；拖动滑杆对比归并与二分。",
      caption: "以 a=[1,3]、b=[2] 为例：合法分割 i=1、j=1，左半 {1,2}，右半 {3}。",
      svgModes: [
        {
          id: "cuts",
          label: "分割视角：i 与 j 联动",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="双数组分割线">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">a = [1, 3]，b = [2]，half = 2，i = 1，j = 1</text>
<g>
<rect x="80" y="80" width="90" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="125" y="107" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
<rect x="180" y="80" width="90" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="225" y="107" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
<line x1="175" y1="70" x2="175" y2="134" stroke="var(--algo-ptr-a)" stroke-width="3"/>
<text x="175" y="60" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i = 1</text>
</g>
<g>
<rect x="330" y="80" width="90" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="375" y="107" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
<line x1="425" y1="70" x2="425" y2="134" stroke="var(--algo-ptr-b)" stroke-width="3"/>
<text x="425" y="60" text-anchor="middle" font-size="11" fill="var(--text-secondary)">j = 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-half" tabindex="0" role="button">
<rect x="40" y="160" width="330" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="184" text-anchor="middle" font-size="12" fill="var(--text-primary)">左半：i + j = 2 个元素 {1, 2}</text>
<text x="205" y="206" text-anchor="middle" font-size="10" fill="var(--text-secondary)">恰好 half=2，leftMax = 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-half" tabindex="0" role="button">
<rect x="390" y="160" width="330" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="184" text-anchor="middle" font-size="12" fill="var(--text-primary)">右半：剩余 1 个元素 {3}</text>
<text x="555" y="206" text-anchor="middle" font-size="10" fill="var(--text-secondary)">rightMin = 3，中位数为 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="link" tabindex="0" role="button">
<rect x="40" y="244" width="680" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="12" fill="var(--text-primary)">i 变化 1，j 必须反向变化 1：j = half - i</text>
<text x="380" y="288" text-anchor="middle" font-size="10" fill="var(--text-secondary)">所以只需要二分 i，j 自动跟随，不用两个指针同时搜索</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0" role="button">
<rect x="40" y="310" width="680" height="30" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="330" text-anchor="middle" font-size="11" fill="var(--text-primary)">total=3 奇数：答案 = leftMax = 2</text>
</g>
</svg>`,
          hotspots: [
            { id: "left-half", title: "左半恰好 half 个", detail: "i 等于 1、j 等于 1，左半共 2 个元素，正好等于 half 等于 2；这不是巧合，而是 j 被定义为 half 减 i 的结果，所以左半大小天然满足要求。", relatedFrame: "trace" },
            { id: "right-half", title: "右半与极值", detail: "右半只剩下 1 个元素 3，所以 rightMin 等于 3；合法分割要求 leftMax 不大于 rightMin，这里 2 不大于 3 成立，说明中位数就夹在这两个候选值之间。", relatedFrame: "trace" },
            { id: "link", title: "i 与 j 联动", detail: "如果 i 增加 1，j 就必须减少 1，才能保持左半元素总数不变；这把二维搜索降成一维搜索，是复杂度从线性降到对数的关键一步。", relatedFrame: "trace" },
            { id: "answer", title: "奇偶决定答案", detail: "total 等于 3 是奇数，左半比右半多一个元素，多出来的 leftMax 等于 2 就是中位；如果 total 为偶数，则还要再取 rightMin，把两个中间值求平均。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "valid",
          label: "合法性视角：两条不等式",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分割合法性">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">合法分割：leftA ≤ rightB 且 leftB ≤ rightA</text>
<g class="diagram-hotspot" data-hotspot="ok-left" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">leftA = 2 ≤ rightB = 3 ✓</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">a 的左半不比 b 的右半大</text>
</g>
<g class="diagram-hotspot" data-hotspot="ok-right" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">leftB = 1 ≤ rightA = +∞ ✓</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">b 的左半也不比 a 的右半大</text>
</g>
<g class="diagram-hotspot" data-hotspot="too-big" tabindex="0" role="button">
<rect x="40" y="212" width="330" height="70" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="205" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">leftA &gt; rightB</text>
<text x="205" y="260" text-anchor="middle" font-size="10" fill="var(--text-secondary)">i 切多了：hi = i - 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="too-small" tabindex="0" role="button">
<rect x="390" y="212" width="330" height="70" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">leftB &gt; rightA</text>
<text x="555" y="260" text-anchor="middle" font-size="10" fill="var(--text-secondary)">i 切少了：lo = i + 1</text>
</g>
</svg>`,
          hotspots: [
            { id: "ok-left", title: "第一条不等式", detail: "leftA 是 a 左半的最大值，rightB 是 b 右半的最小值；它成立说明 a 的左半没有压过 b 的右半，当前的切割方向是正确的。", relatedFrame: "trace" },
            { id: "ok-right", title: "第二条不等式", detail: "leftB 是 b 左半的最大值，rightA 是 a 右半的最小值；两条不等式同时成立时，左半所有元素都不大于右半所有元素，分割才算合法。", relatedFrame: "trace" },
            { id: "too-big", title: "leftA 太大", detail: "a 的左半最后一个元素比 b 的右半第一个还大，说明 i 取多了；把右边界 hi 收缩到 i 减一，在更小的 i 中继续查找。", relatedFrame: "trace" },
            { id: "too-small", title: "leftB 太大", detail: "b 的左半最后一个元素比 a 的右半第一个还大，说明 i 取少了；把左边界 lo 推到 i 加一，在更大的 i 中继续查找。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "归并：合并全部元素",
        afterLabel: "分割：只二分切点",
        sliderLabel: "对比滑杆：拖动查看两种解法的代价",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"归并\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">归并：搬运 m+n 个元素</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">1,3 与 2 → 1,2,3，再取下标 1</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(m+n)，空间 O(m+n)</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"分割\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">分割：只在短数组二分</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">i=0 → i=1，两次比较就合法</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log(min(m,n)))，空间 O(1)</text></svg>"
      }
    },
    {
      id: "fig-04-parity",
      title: "奇偶与哨兵：中位公式的两种形态",
      instruction: "切换“奇数 / 偶数”视角查看中位位置，点击热点理解 leftMax、rightMin 与 ±∞ 哨兵的作用。",
      caption: "以合并序列 [1,2,3] 与 [1,2,3,4] 为例：奇数取一个中心，偶数取两个中心的平均。",
      svgModes: [
        {
          id: "odd",
          label: "奇数：一个中心",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="奇数中位">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">merged = [1, 2, 3]，total = 3</text>
<rect x="120" y="80" width="100" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="170" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
<rect x="330" y="80" width="100" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
<text x="380" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
<rect x="540" y="80" width="100" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="590" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
<g class="diagram-hotspot" data-hotspot="odd-center" tabindex="0" role="button">
<rect x="40" y="150" width="680" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="172" text-anchor="middle" font-size="12" fill="var(--text-primary)">中心下标 ⌊3/2⌋ = 1，值 2</text>
<text x="380" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">奇数个元素时左半比右半多一个，答案就是 leftMax</text>
</g>
<g class="diagram-hotspot" data-hotspot="odd-half" tabindex="0" role="button">
<rect x="40" y="206" width="680" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">half = ⌈3/2⌉ = 2：左半 {1,2}</text>
<text x="380" y="246" text-anchor="middle" font-size="10" fill="var(--text-secondary)">leftMax = 2，rightMin = 3，直接返回 leftMax</text>
</g>
<g class="diagram-hotspot" data-hotspot="odd-answer" tabindex="0" role="button">
<rect x="40" y="262" width="680" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="11" fill="var(--text-primary)">中位数 = 2，不需要与 rightMin 平均</text>
</g>
<g class="diagram-hotspot" data-hotspot="odd-sentinel" tabindex="0" role="button">
<rect x="40" y="310" width="680" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="334" text-anchor="middle" font-size="11" fill="var(--text-secondary)">若切点在端点：leftA = −∞ 或 rightA = +∞，公式照样成立</text>
</g>
</svg>`,
          hotspots: [
            { id: "odd-center", title: "奇数中心唯一", detail: "总数等于 3 时正中间只有一个元素，下标是 1；它同时是左半最大与整体中位，位置由总数除以二向下取整唯一确定。", relatedFrame: "variant" },
            { id: "odd-half", title: "左半多一个", detail: "half 取上整等于 2，左半有 2 个元素、右半有 1 个元素；多出来的那个就是中位，所以奇数情形只返回 leftMax，不需要做任何平均。", relatedFrame: "variant" },
            { id: "odd-answer", title: "无需平均", detail: "奇数个元素时不存在“中间两个”，rightMin 只用于验证分割合法，不参与答案计算；这也是奇偶分支最容易写错的地方。", relatedFrame: "variant" },
            { id: "odd-sentinel", title: "端点哨兵", detail: "当 i 等于 0 或 m 时，leftA 或 rightA 会取到负无穷、正无穷；它们在比较中相当于“最小”和“最大”，让空半区不需要任何额外分支。", relatedFrame: "variant" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "even",
          label: "偶数：两个中心取平均",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="偶数中位">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">merged = [1, 2, 3, 4]，total = 4</text>
<rect x="70" y="80" width="100" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="120" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
<rect x="250" y="80" width="100" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
<text x="300" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
<rect x="430" y="80" width="100" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
<text x="480" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">3</text>
<rect x="610" y="80" width="100" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="660" y="109" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
<g class="diagram-hotspot" data-hotspot="even-centers" tabindex="0" role="button">
<rect x="40" y="150" width="680" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="172" text-anchor="middle" font-size="12" fill="var(--text-primary)">两个中心下标 1 与 2，值 2 与 3</text>
<text x="380" y="190" text-anchor="middle" font-size="10" fill="var(--text-secondary)">偶数时左右半各一半，中位落在分界线上</text>
</g>
<g class="diagram-hotspot" data-hotspot="even-avg" tabindex="0" role="button">
<rect x="40" y="206" width="680" height="48" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">中位数 = (leftMax + rightMin) / 2 = (2+3)/2 = 2.5</text>
<text x="380" y="246" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两个中心分别来自左半最大与右半最小</text>
</g>
<g class="diagram-hotspot" data-hotspot="sentinels" tabindex="0" role="button">
<rect x="40" y="262" width="680" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="11" fill="var(--text-primary)">空半区：leftA = −∞，rightA = +∞，公式无需特判</text>
</g>
<g class="diagram-hotspot" data-hotspot="even-half" tabindex="0" role="button">
<rect x="40" y="310" width="680" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="334" text-anchor="middle" font-size="11" fill="var(--text-secondary)">half = ⌈4/2⌉ = 2：左半 {1,2}，右半 {3,4}</text>
</g>
</svg>`,
          hotspots: [
            { id: "even-centers", title: "偶数两个中心", detail: "总数等于 4 时中间有两个元素，下标分别是 1 与 2；它们恰好一个是左半最大、一个是右半最小，被分割线分在两侧。", relatedFrame: "variant" },
            { id: "even-avg", title: "偶数取平均", detail: "中位数等于 (2+3)/2 即 2.5；如果写成整数除法会得到 2，这是 JavaScript 与 Python 都容易踩的坑，必须使用浮点除法才能保留小数。", relatedFrame: "variant" },
            { id: "sentinels", title: "哨兵兜底", detail: "当切点落在数组端点时，空半区的边界用负无穷或正无穷代替；这样最大值与最小值的计算不会被空值影响，也不需要写额外的判断分支。", relatedFrame: "variant" },
            { id: "even-half", title: "左右各一半", detail: "总数等于 4 时 half 等于 2，左半是 1 和 2，右半是 3 和 4；偶数情形左右数量相等，中位正好落在两半的分界线上，需要两个值共同决定。", relatedFrame: "variant" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-partition",
      title: "主解法 trace：短数组二分分割",
      kind: "trace",
      visualizerType: "partition-search",
      summary:
        "该场景逐帧演示分割线二分：固定左半大小 half，在较短数组上二分 i，j=half-i；用哨兵取四个边界值，检查两条不等式，不合法就收缩一半。与归并对照场景相比，它不合并数组，只调整切点。",
      presets: [
        { label: "常规：1,3 | 2", value: "1,3 | 2", explanation: "常规用例，两轮后分割合法，中位数 2。" },
        { label: "边界：一侧为空", value: " | 7", explanation: "边界用例，a 为空，循环一次就得到中位数 7。" },
        { label: "反直觉：大量重复", value: "2,2,4,4 | 2,2,4,4", explanation: "反直觉用例，重复值不破坏分割，中位数为 (2+4)/2=3。" }
      ],
      inputHint: {
        hint: "输入格式：有序数组1 | 有序数组2（允许一侧为空）",
        placeholder: "例如: 1,3 | 2",
        example: "1,3 | 2",
        limits: "每个数组 0~10 个、合计 1~16 个元素；必须各自非递减；空串、非整数、未排序、两侧同时为空都返回 ok:false。"
      },
      parseInput: parseLc0004Input,
      code: {
        py: "def find_median(a, b):\n    if len(a) > len(b):\n        a, b = b, a\n    m, n = len(a), len(b)\n    lo, hi = 0, m\n    half = (m + n + 1) // 2\n    while lo <= hi:\n        i = (lo + hi) // 2\n        j = half - i\n        left_a = a[i - 1] if i > 0 else float(\"-inf\")\n        right_a = a[i] if i < m else float(\"inf\")\n        left_b = b[j - 1] if j > 0 else float(\"-inf\")\n        right_b = b[j] if j < n else float(\"inf\")\n        if left_a <= right_b and left_b <= right_a:\n            if (m + n) % 2 == 1:\n                return max(left_a, left_b)\n            return (max(left_a, left_b) + min(right_a, right_b)) / 2\n        if left_a > right_b:\n            hi = i - 1\n        else:\n            lo = i + 1",
        js: "function findMedian(a, b) {\n  if (a.length > b.length) [a, b] = [b, a];\n  const m = a.length, n = b.length;\n  let lo = 0, hi = m;\n  const half = Math.floor((m + n + 1) / 2);\n  while (lo <= hi) {\n    const i = Math.floor((lo + hi) / 2);\n    const j = half - i;\n    const leftA = i > 0 ? a[i - 1] : -Infinity;\n    const rightA = i < m ? a[i] : Infinity;\n    const leftB = j > 0 ? b[j - 1] : -Infinity;\n    const rightB = j < n ? b[j] : Infinity;\n    if (leftA <= rightB && leftB <= rightA) {\n      if ((m + n) % 2 === 1) return Math.max(leftA, leftB);\n      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2;\n    }\n    if (leftA > rightB) {\n      hi = i - 1;\n    } else {\n      lo = i + 1;\n    }\n  }\n  return 0;\n}"
      },
      lineNotes: {
        py: {
          "2": "保证 a 是较短的数组，二分范围更小。",
          "3": "交换角色，后续只关心 a、b。",
          "4": "长度。",
          "5": "i 的搜索范围是 0~m。",
          "6": "左半大小，上取整。",
          "7": "对 i 二分。",
          "8": "中点切点。",
          "9": "j 由 half-i 决定。",
          "10": "i=0 时哨兵 −∞。",
          "11": "i=m 时哨兵 +∞。",
          "12": "b 的左边界哨兵。",
          "13": "b 的右边界哨兵。",
          "14": "两条不等式都成立才合法。",
          "15": "奇数判断。",
          "16": "奇数返回左半最大。",
          "17": "偶数取中间两数平均。",
          "18": "a 左半太大。",
          "19": "缩小 i。",
          "21": "否则增大 i。"
        },
        js: {
          "2": "解构交换，保证 a 较短。",
          "3": "长度。",
          "4": "i 的范围。",
          "5": "half 上取整。",
          "6": "二分循环。",
          "7": "切点 i。",
          "8": "j 跟随。",
          "9": "左哨兵。",
          "10": "右哨兵。",
          "11": "b 左哨兵。",
          "12": "b 右哨兵。",
          "13": "合法性检查。",
          "14": "奇数返回。",
          "15": "偶数平均。",
          "17": "i 太大。",
          "18": "收缩 hi。",
          "19": "i 太小。",
          "20": "增大 lo。",
          "23": "兜底返回。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：合法切点始终在 [lo, hi] 内；左半大小恒为 half，leftMax ≤ rightMin 时分割合法。",
      quizPromptCount: 2,
      ariaLabel: "两数组中位数动画舞台：两行数组、i/j 分割线与左右极值公式条同步。"
    },
    {
      id: "scene-contrast-merge",
      title: "对照：归并后取中位",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用数组演示归并解法：两个指针轮流取较小队头，合并完成后再取中位下标。它与主 trace 的二分分割形成对照：思路直观但时间与空间都是线性。",
      presets: [
        { label: "常规：1,3 | 2", value: "1,3 | 2", explanation: "合并为 [1,2,3]，中位数 2。" },
        { label: "边界：一侧为空", value: " | 7", explanation: "不需要比较，直接追加 b，中位数 7。" },
        { label: "反直觉：偶数长度", value: "1,2 | 3,4", explanation: "合并为 [1,2,3,4]，中位数 (2+3)/2=2.5。" }
      ],
      inputHint: {
        hint: "输入格式：有序数组1 | 有序数组2（允许一侧为空）",
        placeholder: "例如: 1,2 | 3,4",
        example: "1,2 | 3,4",
        limits: "每个数组 0~10 个、合计 1~16 个元素；必须各自非递减；空串、非整数、未排序、两侧同时为空都返回 ok:false。"
      },
      parseInput: parseLc0004Input,
      code: {
        py: "def find_median_merge(a, b):\n    merged = []\n    i, j = 0, 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            merged.append(a[i])\n            i += 1\n        else:\n            merged.append(b[j])\n            j += 1\n    merged.extend(a[i:])\n    merged.extend(b[j:])\n    total = len(merged)\n    mid = total // 2\n    if total % 2 == 1:\n        return merged[mid]\n    return (merged[mid - 1] + merged[mid]) / 2",
        js: "function findMedianMerge(a, b) {\n  const merged = [];\n  let i = 0, j = 0;\n  while (i < a.length && j < b.length) {\n    if (a[i] <= b[j]) {\n      merged.push(a[i]);\n      i += 1;\n    } else {\n      merged.push(b[j]);\n      j += 1;\n    }\n  }\n  while (i < a.length) { merged.push(a[i]); i += 1; }\n  while (j < b.length) { merged.push(b[j]); j += 1; }\n  const total = merged.length;\n  const mid = Math.floor(total / 2);\n  if (total % 2 === 1) return merged[mid];\n  return (merged[mid - 1] + merged[mid]) / 2;\n}"
      },
      lineNotes: {
        py: {
          "2": "结果数组。",
          "3": "两个输入指针。",
          "4": "两边都还有元素。",
          "5": "比较队头。",
          "6": "取 a 的队头。",
          "7": "a 指针后移。",
          "9": "取 b 的队头。",
          "10": "b 指针后移。",
          "11": "追加 a 的剩余段。",
          "12": "追加 b 的剩余段。",
          "13": "总长度。",
          "14": "中位下标。",
          "15": "奇数判断。",
          "16": "奇数返回中心。",
          "17": "偶数取平均。"
        },
        js: {
          "2": "结果数组。",
          "3": "两个指针。",
          "4": "归并循环。",
          "5": "比较队头。",
          "6": "取 a。",
          "7": "a 后移。",
          "9": "取 b。",
          "10": "b 后移。",
          "13": "追加 a 剩余。",
          "14": "追加 b 剩余。",
          "15": "总长度。",
          "16": "中位下标。",
          "17": "奇数返回。",
          "18": "偶数平均。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：merged 始终有序，且恰好由 a、b 已处理的前缀组成。",
      quizPromptCount: 1,
      ariaLabel: "归并动画舞台：已合并数组、i/j 指针与 a/b 辅助行同步。"
    },
    {
      id: "scene-variant-parity",
      title: "变式：奇偶与边界哨兵",
      kind: "variant",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图演示中位公式的两种形态：奇数取唯一中心，偶数取两个中心平均；同时逐项展示 i=0、i=m、j=0、j=n 时 ±∞ 哨兵如何统一空半区。与主 trace 相比，它聚焦公式与边界，而不是二分过程。",
      presets: [
        { label: "常规：奇数长度", value: "1,3 | 2", explanation: "total=3，奇数，中位数就是 leftMax=2。" },
        { label: "边界：偶数长度", value: "1,2 | 3,4", explanation: "total=4，偶数，中位数 (2+3)/2=2.5。" },
        { label: "反直觉：一侧为空", value: " | 5,7,9", explanation: "a 为空，leftA=−∞、rightA=+∞，公式完全退化为 b 的中位。" }
      ],
      inputHint: {
        hint: "输入格式：有序数组1 | 有序数组2（允许一侧为空）",
        placeholder: "例如: 1,2 | 3,4",
        example: "1,2 | 3,4",
        limits: "每个数组 0~10 个、合计 1~16 个元素；必须各自非递减；空串、非整数、未排序、两侧同时为空都返回 ok:false。"
      },
      parseInput: parseLc0004Input,
      code: {
        py: "NEG_INF = float(\"-inf\")\nPOS_INF = float(\"inf\")\n\ndef boundary_values(a, b, i, j):\n    m, n = len(a), len(b)\n    left_a = a[i - 1] if i > 0 else NEG_INF\n    right_a = a[i] if i < m else POS_INF\n    left_b = b[j - 1] if j > 0 else NEG_INF\n    right_b = b[j] if j < n else POS_INF\n    return left_a, right_a, left_b, right_b\n\ndef pick_median(a, b, i, j):\n    left_a, right_a, left_b, right_b = boundary_values(a, b, i, j)\n    left_max = max(left_a, left_b)\n    right_min = min(right_a, right_b)\n    total = len(a) + len(b)\n    if total % 2 == 1:\n        return left_max\n    return (left_max + right_min) / 2",
        js: "const NEG_INF = -Infinity;\nconst POS_INF = Infinity;\n\nfunction boundaryValues(a, b, i, j) {\n  const m = a.length, n = b.length;\n  const leftA = i > 0 ? a[i - 1] : NEG_INF;\n  const rightA = i < m ? a[i] : POS_INF;\n  const leftB = j > 0 ? b[j - 1] : NEG_INF;\n  const rightB = j < n ? b[j] : POS_INF;\n  return [leftA, rightA, leftB, rightB];\n}\n\nfunction pickMedian(a, b, i, j) {\n  const [leftA, rightA, leftB, rightB] = boundaryValues(a, b, i, j);\n  const leftMax = Math.max(leftA, leftB);\n  const rightMin = Math.min(rightA, rightB);\n  const total = a.length + b.length;\n  if (total % 2 === 1) return leftMax;\n  return (leftMax + rightMin) / 2;\n}"
      },
      lineNotes: {
        py: {
          "1": "负无穷哨兵。",
          "2": "正无穷哨兵。",
          "4": "取四个边界值。",
          "5": "两个数组长度。",
          "6": "i=0 时 leftA=−∞。",
          "7": "i=m 时 rightA=+∞。",
          "8": "j=0 时 leftB=−∞。",
          "9": "j=n 时 rightB=+∞。",
          "12": "中位公式。",
          "13": "解包边界值。",
          "14": "左半最大。",
          "15": "右半最小。",
          "16": "总长度。",
          "17": "奇数分支。",
          "18": "奇数返回 leftMax。",
          "19": "偶数平均。"
        },
        js: {
          "1": "负无穷哨兵。",
          "2": "正无穷哨兵。",
          "4": "边界函数。",
          "5": "长度。",
          "6": "左哨兵。",
          "7": "右哨兵。",
          "8": "b 左哨兵。",
          "9": "b 右哨兵。",
          "10": "返回四个值。",
          "13": "解包。",
          "14": "leftMax。",
          "15": "rightMin。",
          "16": "total。",
          "17": "奇数返回。",
          "18": "偶数平均。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：中位位置由 total 的奇偶决定；哨兵保证空半区的极值计算仍然正确。",
      quizPromptCount: 1,
      ariaLabel: "奇偶与哨兵动画舞台：合并序列折线、中位标注与边界值说明同步。"
    }
  ],

  pitfalls: [
    {
      title: "只在一个数组上二分却没交换成长短数组",
      badHtml: "<p>错误做法：直接在 nums1 上二分 i，不保证 nums1 更短。</p>",
      goodHtml: "<p>正确做法：先交换，让 a 是较短的数组，再二分 i。</p>",
      badCode: "// 直接在长数组上二分\nlet lo = 0, hi = nums1.length;",
      goodCode: "if (nums1.length > nums2.length) [nums1, nums2] = [nums2, nums1];\nlet lo = 0, hi = nums1.length;",
      why: "在长数组上二分虽然也可能正确，但轮数更多，而且 j 容易越界；题目要求的 O(log(min(m,n))) 依赖在短数组上二分。"
    },
    {
      title: "偶数时忘记除以 2 的浮点",
      badHtml: "<p>错误做法：偶数时用整数除法或位运算取平均。</p>",
      goodHtml: "<p>正确做法：用普通除法 (leftMax + rightMin) / 2。</p>",
      badCode: "return (leftMax + rightMin) >> 1; // 2.5 变成 2",
      goodCode: "return (leftMax + rightMin) / 2;",
      why: "中位数可能是 2.5 这样的小数；位运算与整除会截断，答案直接错误。"
    },
    {
      title: "忘记哨兵导致空半区越界",
      badHtml: "<p>错误做法：直接访问 a[i-1] 或 b[j] 而不判断边界。</p>",
      goodHtml: "<p>正确做法：i=0 用 −∞，i=m 用 +∞，j 同理。</p>",
      badCode: "const leftA = a[i - 1]; // i=0 时 undefined\nconst rightB = b[j]; // j=n 时 undefined",
      goodCode: "const leftA = i > 0 ? a[i - 1] : -Infinity;\nconst rightB = j < n ? b[j] : Infinity;",
      why: "undefined 参与比较会得到 NaN，两条不等式全部失效，循环方向随机；哨兵让比较始终有意义。"
    }
  ],

  interview: [
    {
      question: "为什么只需要二分 i，而不需要同时搜索 i 与 j？",
      answer:
        "中位数的定义要求左半恰好有一半元素，所以 i+j 恒等于 half；一旦 i 确定，j 就被唯一确定。这把二维搜索降成一维，复杂度从 O(m+n) 降到 O(log(min(m,n)))。",
      followUp: "如果要求第 k 小的元素而不是中位数，应该怎么改？"
    },
    {
      question: "两条不等式的含义是什么？为什么它们等价于分割合法？",
      answer:
        "leftA ≤ rightB 保证 a 的左半不压过 b 的右半，leftB ≤ rightA 保证 b 的左半不压过 a 的右半；两条合起来说明左半所有元素都不大于右半所有元素。由于左右半各自有序，只需检查边界四个值。",
      followUp: "如果只检查其中一条，会漏掉什么反例？"
    },
    {
      question: "奇数与偶数为什么要用不同的返回值？",
      answer:
        "half 取上整，奇数时左半比右半多一个元素，多出来的 leftMax 就是中位；偶数时左右各半，中位是 leftMax 与 rightMin 的平均。用 (m+n)%2 判断即可统一在同一个循环里。",
      followUp: "如果改成下取整的 half，公式要怎么调整？"
    }
  ],

  quiz: [
    {
      question: "a=[1,3]、b=[2] 时，第一步合法的 i 是多少？",
      options: ["1", "0", "2"],
      answerIndex: 0,
      explanation: "i=0 时 leftB=3 > rightA=2，不合法；i=1 时两条不等式都成立。"
    },
    {
      question: "为什么要在较短的数组上二分？",
      options: ["轮数更少，且 j 更容易控制", "因为短数组一定有序", "因为长数组不能二分"],
      answerIndex: 0,
      explanation: "i 的范围是 0~m，m 越小轮数越少；复杂度写作 O(log(min(m,n)))。"
    },
    {
      question: "总数为偶数时，中位数怎么算？",
      options: ["(leftMax + rightMin) / 2", "leftMax", "rightMin"],
      answerIndex: 0,
      explanation: "偶数时中间两数分别位于左右半区，取平均；注意用浮点除法。"
    },
    {
      question: "i=0 时 leftA 应该取什么？",
      options: ["−∞", "+∞", "0"],
      answerIndex: 0,
      explanation: "左半为空时用负无穷，保证它不会大于任何右半元素。"
    }
  ],

  relatedProblems: [
    { id: "lc0033", reason: "同为带判断的二分：一个在旋转数组找 target，一个在分割线上找合法切点。" },
    { id: "lc0153", reason: "二分对象从元素扩展到“答案空间”的桥梁：先理解断点，再理解切点。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
