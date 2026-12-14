/* ==========================================================================
   lc0053.js — LeetCode Hot 100 内容模块（最大子数组和）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0053Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数数组，例如：-2,1,-3,4,-1,2,1,-5,4" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：数组最多 30 个整数。" };
    }
    const chunks = s.split(/[,，\s]+/).map((p) => p.trim()).filter((p) => p !== "");
    if (chunks.length < 1) return { ok: false, error: "数组为空：请至少输入 1 个整数。" };
    if (chunks.length > 30) return { ok: false, error: "数组最多 30 个整数，请缩短输入。" };
    for (const p of chunks) {
      if (!/^-?\d+$/.test(p)) return { ok: false, error: `整数 "${p}" 无效，请只输入整数。` };
    }
    const nums = chunks.map(Number);
    if (nums.some((x) => Math.abs(x) > 100000)) {
      return { ok: false, error: "数值范围超出限制：每个整数需在 -100000 ~ 100000 之间。" };
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按逗号分隔的整数数组书写。" };
  }
}

/* ------------------------------ 工具 ------------------------------ */

function arrayVisual(nums, i, start, cur, best, decision) {
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({
      value,
      state: index === i ? "active" : index >= start && index <= i ? "done" : "idle",
    })),
    pointers: [
      { index: Math.max(0, i), name: "i", color: "a" },
      { index: start, name: "start", color: "b" },
    ],
    windowRange: { start, end: Math.max(start, i), label: "当前子数组" },
    auxRows: [
      { title: "curSum", items: [String(cur)] },
      { title: "best", items: [String(best)] },
      { title: "决策", items: [decision] },
    ],
  };
}

function chartVisual(nums, prefixValues, i, minVal, minIdx, best, bestL, bestR) {
  return {
    type: "line-chart",
    points: prefixValues.map((value, index) => ({
      x: index,
      value,
      label: index === 0 ? "前缀0" : `s[${index - 1}]`,
      state: index === i + 1 ? "active" : index === minIdx ? "swap" : index <= i + 1 ? "done" : "idle",
      role: index === minIdx ? "min" : index === i + 1 ? "current" : "",
    })),
    series: [{ name: "前缀和", values: prefixValues, colorToken: "accent" }],
    segments:
      bestL >= 0
        ? [{ start: bestL, end: bestR + 1, label: `最大和 ${best}`, state: "done" }]
        : [],
    shadedAreas:
      bestL >= 0
        ? [{ start: bestL, end: bestR + 1, label: `最大和 ${best}`, state: "done" }]
        : [],
    annotations: [{ pointIndex: minIdx, text: `最小前缀 ${minVal} @ ${minIdx}`, state: "active" }],
    axis: { xLabel: "前缀下标", yLabel: "累计和" },
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const { nums } = data;
  const n = nums.length;
  const steps = [];
  let cur = nums[0];
  let best = nums[0];
  let start = 0;
  let bestStart = 0;
  let bestEnd = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：以 nums[0] 为起点",
    description: `数组长度 n=${n}；cur=${nums[0]} 表示以 0 结尾的最大子数组和，best=${nums[0]} 表示目前全局最大，start=0 记录当前子数组左端。`,
    codeLines: { py: [2, 3, 4, 5, 6], js: [2, 3, 4, 5, 6] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "cur", value: String(cur), changed: true },
      { name: "best", value: String(best), changed: true },
      { name: "start", value: "0", changed: true },
    ],
    visual: arrayVisual(nums, 0, start, cur, best, "初始化"),
    invariant: "不变量：cur 是以 i 结尾的最大子数组和，best 是 [0, i] 内见过的最大子数组和。",
  });

  for (let i = 1; i < n; i += 1) {
    const x = nums[i];
    push({
      title: `读入 i=${i}，x=${x}`,
      description: `处理下标 ${i} 的数 ${x}；当前 cur=${cur} 表示以 ${i - 1} 结尾的最大和，start=${start}。接下来要决定是把它接在后面还是重新起头。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "cur", value: String(cur), changed: false },
      ],
      visual: arrayVisual(nums, i, start, cur, best, "准备决策"),
    });

    const extend = cur + x;
    const restart = extend < x;
    if (restart) {
      cur = x;
      start = i;
    } else {
      cur = extend;
    }
    push({
      title: restart ? `重新起头：${x} 单独更大` : `继续累加：cur=${cur}`,
      description: restart
        ? `比较 cur+x=${extend} 与 x=${x}：${extend} < ${x}，说明之前的累加是负贡献，于是 cur 重置为 ${x}，start 改为 ${i}。`
        : `比较 cur+x=${extend} 与 x=${x}：${extend} ≥ ${x}，保留之前的子数组，cur 更新为 ${extend}，start 仍为 ${start}。`,
      codeLines: { py: [8, 9, 10, 11, 12], js: [8, 9, 10, 11, 12, 13] },
      variables: [
        { name: "cur + x", value: String(extend), changed: true },
        { name: "x", value: String(x), changed: false },
        { name: "cur", value: String(cur), changed: true },
        { name: "start", value: String(start), changed: restart },
      ],
      visual: arrayVisual(nums, i, start, cur, best, restart ? "重新起头" : "继续累加"),
      quizPrompt:
        i === 1
          ? {
              question: `i=1，cur+x=${extend}，x=${x}，Kadane 应该怎么选？`,
              options: ["选较大的那个作为新的 cur", "永远继续累加", "永远重新起头"],
              answerIndex: 0,
              explanation: "cur 的定义是以 i 结尾的最大和，所以取 max(cur+x, x)，等价于判断 cur 是否为负贡献。",
            }
          : undefined,
    });

    const improved = cur > best;
    if (improved) {
      best = cur;
      bestStart = start;
      bestEnd = i;
    }
    push({
      title: `更新答案检查：cur=${cur}，best=${best}`,
      description: `比较 cur=${cur} 与 best=${best}：${improved ? `更大，best 更新为 ${cur}，区间为 [${bestStart}, ${bestEnd}]。` : "没有更大，best 保持。"} 当前子数组是 [${start}, ${i}]。`,
      codeLines: { py: [13, 14, 15, 16], js: [14, 15, 16, 17] },
      variables: [
        { name: "cur", value: String(cur), changed: false },
        { name: "best", value: String(best), changed: improved },
        { name: "best区间", value: `[${bestStart}, ${bestEnd}]`, changed: improved },
      ],
      visual: arrayVisual(nums, i, start, cur, best, improved ? "刷新 best" : "保持 best"),
    });

    push({
      title: `第 ${i + 1} 轮小结`,
      description: `处理完下标 ${i} 后 cur=${cur}（以 ${i} 结尾的最大和），best=${best}（全局最大），start=${start} 指向当前子数组左端。`,
      codeLines: { py: [13], js: [14] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "cur", value: String(cur), changed: false },
        { name: "best", value: String(best), changed: false },
      ],
      visual: arrayVisual(nums, i, start, cur, best, "本轮完成"),
    });
  }

  push({
    title: "返回最大子数组和",
    description: `遍历结束，best=${best} 是全局最大子数组和，对应区间 [${bestStart}, ${bestEnd}]，元素为 ${nums.slice(bestStart, bestEnd + 1).join(", ")}。`,
    codeLines: { py: [17], js: [20] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "区间", value: `[${bestStart}, ${bestEnd}]`, changed: true },
    ],
    visual: arrayVisual(nums, bestEnd, bestStart, cur, best, "最终答案"),
  });

  push({
    title: "不变量回顾",
    description: `每一轮都满足：cur 是以 i 结尾的最大和，best 是已扫描前缀中的最大和；因为任何子数组都以某个 i 结尾，所以 best 最终覆盖了全部 ${n} 个元素的所有子数组。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "子数组总数", value: String((n * (n + 1)) / 2), changed: false },
      { name: "扫描轮数", value: String(n), changed: false },
    ],
    visual: arrayVisual(nums, n - 1, start, cur, best, "不变量回顾"),
    invariant: "cur 只依赖上一轮的 cur 与当前 x，因此可以用两个变量滚动更新。",
  });

  return steps;
}

/* ------------------------------ 对照：前缀和 + 最小前缀 ------------------------------ */

function contrastGenerateSteps(data) {
  const { nums } = data;
  const n = nums.length;
  const steps = [];
  const prefixValues = [0];
  let prefix = 0;
  let minVal = 0;
  let minIdx = 0;
  let best = nums[0];
  let bestL = 0;
  let bestR = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：前缀和曲线从 0 开始",
    description: `把子数组和看成两点前缀和之差：prefix[0]=0，minPrefix=0，best 先取 nums[0]=${nums[0]}；曲线上的谷底就是最小前缀。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "prefix", value: "0", changed: true },
      { name: "minPrefix", value: "0", changed: true },
      { name: "best", value: String(best), changed: true },
    ],
    visual: chartVisual(nums, prefixValues, -1, minVal, minIdx, best, bestL, bestR),
  });

  for (let i = 0; i < n; i += 1) {
    prefix += nums[i];
    prefixValues.push(prefix);
    push({
      title: `前缀 ${i + 1} = ${prefix}`,
      description: `加上 nums[${i}]=${nums[i]} 后 prefix=${prefix}；以 ${i} 结尾的任意子数组和等于 prefix - 之前的某个前缀。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "prefix", value: String(prefix), changed: true },
      ],
      visual: chartVisual(nums, prefixValues, i, minVal, minIdx, best, bestL, bestR),
    });

    const width = prefix - minVal;
    const improved = width > best;
    if (improved) {
      best = width;
      bestL = minIdx;
      bestR = i;
    }
    push({
      title: `当前段 ${prefix} - ${minVal} = ${width}`,
      description: `用当前前缀 ${prefix} 减去历史最小前缀 ${minVal}（下标 ${minIdx}）得到 ${width}；${improved ? `它大于 best，更新 best=${best}，区间 [${bestL}, ${bestR}]。` : `它不大于 best=${best}，保持不变。`}`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "minPrefix", value: String(minVal), changed: false },
        { name: "差值", value: String(width), changed: true },
        { name: "best", value: String(best), changed: improved },
      ],
      visual: chartVisual(nums, prefixValues, i, minVal, minIdx, best, bestL, bestR),
      quizPrompt:
        i === 0
          ? {
              question: `第一个前缀 ${prefix} 减去最小前缀 ${minVal} 得到 ${width}，为什么要和 best 比较？`,
              options: ["它代表以 0 结尾的最大子数组和", "它一定等于整个数组和", "它用来更新 minPrefix"],
              answerIndex: 0,
              explanation: "prefix - minPrefix 就是以当前位置结尾、起点在谷底之后的最大子数组和。",
            }
          : undefined,
    });

    const newMin = Math.min(minVal, prefix);
    const minChanged = newMin !== minVal;
    if (minChanged) {
      minVal = newMin;
      minIdx = i + 1;
    }
    push({
      title: `更新最小前缀：minPrefix=${minVal}`,
      description: `比较 minPrefix=${minChanged ? prefix : minVal} 与当前前缀 ${prefix}：${minChanged ? `前缀跌破谷底，minIdx 更新为 ${minIdx}。` : "当前前缀没有更低，谷底不变。"} 谷底越低，后面的差值越可能变大。`,
      codeLines: { py: [8], js: [8] },
      variables: [
        { name: "prefix", value: String(prefix), changed: false },
        { name: "minPrefix", value: String(minVal), changed: minChanged },
        { name: "minIdx", value: String(minIdx), changed: minChanged },
      ],
      visual: chartVisual(nums, prefixValues, i, minVal, minIdx, best, bestL, bestR),
    });
  }

  push({
    title: "前缀和法结束",
    description: `扫描完成后 best=${best}，区间 [${bestL}, ${bestR}]；最大子数组和等于最大“前缀差”，整条曲线只需 ${n} 个点。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "区间", value: `[${bestL}, ${bestR}]`, changed: true },
    ],
    visual: chartVisual(nums, prefixValues, n - 1, minVal, minIdx, best, bestL, bestR),
  });

  push({
    title: "前缀和法不变量回顾",
    description: `任意时刻 minPrefix 是已扫描前缀中的最小值，所以 prefix - minPrefix 是以当前点结尾的最大子数组和；与 Kadane 的 cur 完全等价，只是换成了“谷底”视角，n=${n} 时共 ${n + 1} 个前缀点。`,
    codeLines: { py: [7, 8], js: [7, 8] },
    variables: [{ name: "时间复杂度", value: "O(n)", changed: false }],
    visual: chartVisual(nums, prefixValues, n - 1, minVal, minIdx, best, bestL, bestR),
    invariant: "best = max(prefix[j] - minPrefix[j])，与 Kadane 的 best 相同。",
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0053",
  number: 53,
  order: 13,
  title: "最大子数组和",
  difficulty: "中等",
  categoryId: "array",
  estimatedTime: "30~50 分钟",
  signals: ["连续子和最大", "累加或重来", "Kadane 算法", "折线谷底"],
  tags: ["动态规划", "数组", "Kadane"],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0053",
  hrefHot: "problem.html?id=lc0053",
  dataFile: "hot100/data/lc0053.js",
  oneLiner: "以 i 结尾的最大和只取决于上一轮的 cur，Kadane 用两个变量滚出 O(n)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个可能含负数的整数数组 nums，请找出一个连续子数组（至少含一个数），使它的元素之和最大，并返回这个最大和。</p><p>子数组必须连续，不能跳着选。暴力会枚举所有 O(n²) 个区间再求和，本题的关键是发现“以 i 结尾的最大和”只与前一个状态有关，从而用一次线性扫描解决。</p>",
    examples: [
      {
        input: "-2,1,-3,4,-1,2,1,-5,4",
        output: "6",
        explanation: "子数组 [4,-1,2,1] 的和为 6，是所有连续子数组中的最大值。",
      },
      {
        input: "-3,-1,-2,-4",
        output: "-1",
        explanation: "全部是负数时，子数组至少含一个数，最大的单元素是 -1。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：长度决定扫描轮数，但每轮只做常数操作。",
      "nums[i] 可为负数：负数会让累加和变小，所以需要“重新起头”的判断。",
      "-100000 ≤ nums[i] ≤ 100000：数值范围限制了和的大小，避免超出安全整数。",
      "子数组至少含一个元素：不能返回 0 当作空数组的答案，全负时必须返回最大的那个负数。",
    ],
    terms: [
      "连续子数组：原数组中一段下标连续的元素。",
      "cur：以当前下标 i 结尾的最大子数组和。",
      "best：到目前为止见过的最大子数组和。",
      "Kadane：用 cur = max(x, cur + x) 滚动更新的线性算法。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“连续子数组的最大和”是典型的线性 DP，看到“以某个位置结尾”就可以定义状态。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>cur 表示以 i 结尾的最大和；如果 cur 是负数，那么它接上任何后面的数都不如从后面的数重新开始。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要两个变量 cur 与 best 滚动更新，O(1) 额外空间；更新 best 时顺便记录区间即可。</p>",
  ],

  analogyHtml:
    "<p>生活类比：连续营业的店铺。每天的盈亏可正可负，你关心“连续一段时间里累计利润最高的那一段”。如果之前累计是亏的，那今天重新开张比接着亏更划算；如果之前是赚的，就继续经营。Kadane 就是每天都在做这个决定。</p><ul><li>cur = 当前这段连续经营的累计利润。</li><li>best = 历史上最赚钱的一段。</li><li>cur 为负时重新开张 = 丢弃前面的亏损。</li></ul><p>配合第 1 张交互图“Kadane 决策图与前缀和谷底”一起理解“继续累加 / 重新起头”的分支。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有区间</div><div class=\"compare-body\"><ul><li>左端 n 种、右端 n 种，约 n²/2 个区间。</li><li>每个区间再求和，最坏 O(n³)；用前缀和可降到 O(n²)。</li><li>相邻区间共享元素，却被反复相加。</li></ul><div class=\"compare-highlight\">冗余来源：同一段前缀被大量区间重复使用。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ Kadane：一维滚动 DP</div><div class=\"compare-body\"><ul><li>cur = max(x, cur + x)，只保留以 i 结尾的最优值。</li><li>best 记录全局最大，每轮常数次比较。</li><li>时间 O(n)，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：以 i 结尾的最优子数组只依赖以 i-1 结尾的最优值。</div></div></div>",

  insightHtml:
    "<p>核心思想：定义 cur 为“以 i 结尾的最大子数组和”。那么 cur[i] = max(nums[i], cur[i-1] + nums[i])：要么接在前面，要么从 i 重新开始。best 取所有 cur 的最大值。</p><p>另一种等价视角是前缀和：子数组和 = prefix[j] - prefix[i]，固定 j 时让 prefix[i] 尽量小，就得到以 j 结尾的最大和。因此 best = max(prefix[j] - minPrefix[j])，与 Kadane 完全等价。</p><p>决策图：cur + x 与 x 比较，前者大就“继续累加”，后者大就“重新起头”。</p>",

  proofHtml:
    "<p>初始化：i=0 时 cur=nums[0]，以 0 结尾的最大和只能选它自己，best 同理。</p><p>保持：假设 cur 是以 i-1 结尾的最大和。以 i 结尾的子数组要么包含 i-1 结尾的最优段（和 cur+x），要么只含 i（和 x），两者取大即为 cur 的新值，因此定义成立。best 每轮与 cur 取大，始终是已扫描部分的最大值。</p><p>终止：扫描完 n 个元素，每个子数组都以某个 i 结尾，所以 best 覆盖了全部候选，答案正确。</p>",

  walkthroughHtml:
    "<ol><li>nums=[-2,1,-3,4,-1,2,1,-5,4]，cur=-2，best=-2。</li><li>i=1，x=1：cur+x=-1 ≥ 1？否，重新起头，cur=1，start=1，best=1。</li><li>i=2，x=-3：cur+x=-2 ≥ -3，继续累加，cur=-2，best 仍为 1。</li><li>i=3，x=4：cur+x=2 &lt; 4，重新起头，cur=4，start=3，best=4。</li><li>i=4，x=-1：cur+x=3 ≥ -1，cur=3，best 仍 4。</li><li>i=5，x=2：cur=5，best=5。</li><li>i=6，x=1：cur=6，best=6。</li><li>i=7，x=-5：cur=1，best 仍 6。</li><li>i=8，x=4：cur=5，best 仍 6；最终答案 6，区间 [3,6]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(1) 每轮",
    reason: "一次线性扫描，每轮常数次加减与比较；只用了 cur、best、start 等常数个变量。",
    prerequisites: ["动态规划", "前缀和"],
    signals: ["连续子和最大", "累加或重来", "折线谷底"],
  },

  figures: [
    {
      id: "fig-53-kadane-decision",
      title: "Kadane 决策图与前缀和谷底",
      instruction: "切换两个视角并点击热点：看“继续累加 / 重新起头”的数值依据，以及前缀和曲线上的谷底。",
      caption: "以 nums=[-2,1,-3,4,-1,2,1,-5,4] 为例：cur 与 best 每步滚动，前缀和谷底给出等价答案 6。",
      svgModes: [
        {
          id: "decision",
          label: "决策视角：继续累加还是重新起头",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="Kadane 决策图">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="cur" tabindex="0" role="button">
<rect x="40" y="40" width="320" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="200" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">cur = 以 i-1 结尾的最大和</text>
<text x="200" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例如 i=3 前 cur = -2</text>
<text x="200" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">它是唯一需要保留的历史信息</text>
</g>
<g class="diagram-hotspot" data-hotspot="extend" tabindex="0" role="button">
<rect x="400" y="40" width="320" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="560" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">继续累加：cur + x</text>
<text x="560" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=3，x=4，cur+x = 2</text>
<text x="560" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">保留前面的段，接上 4</text>
</g>
<g class="diagram-hotspot" data-hotspot="restart" tabindex="0" role="button">
<rect x="40" y="150" width="320" height="86" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="200" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">重新起头：x 单独</text>
<text x="200" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=3，x=4，比较 2 与 4</text>
<text x="200" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 更大，丢弃 -2 开头的旧段</text>
</g>
<g class="diagram-hotspot" data-hotspot="best" tabindex="0" role="button">
<rect x="400" y="150" width="320" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="560" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">best = max(best, cur)</text>
<text x="560" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=6 时 cur=6，best 从 5 升到 6</text>
<text x="560" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最终答案 6，区间 [3,6]</text>
</g>
<g class="diagram-hotspot" data-hotspot="rule" tabindex="0" role="button">
<rect x="40" y="262" width="680" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">统一写法：cur = max(x, cur + x)</text>
<text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">若 cur + x &lt; x（等价于 cur &lt; 0），就重新起头；否则继续累加</text>
</g>
</svg>`,
          hotspots: [
            { id: "cur", title: "cur 状态", detail: "cur 是以 i-1 结尾的最大子数组和，例如处理 i=3 之前 cur=-2；它是唯一需要带到下一步的历史信息，其他更早的状态都被它吸收了。", relatedFrame: "trace" },
            { id: "extend", title: "继续累加", detail: "把 cur 与 x 相加得到 2，表示保留以 i-1 结尾的最优段并接上 nums[3]=4；只有当 cur 不是负贡献时，这条路径才更优，否则会被重新起头取代。", relatedFrame: "trace" },
            { id: "restart", title: "重新起头", detail: "x 单独成段得到 4，比 2 更大，说明前缀的 -2 是负贡献；于是 cur 重置为 4，start 也改为 3，旧段被彻底丢弃，这等价于判断 cur 小于 0。", relatedFrame: "trace" },
            { id: "best", title: "best 全局答案", detail: "best 每轮与 cur 取大：i=5 时 5，i=6 时 6；它只增不减，因此不需要回头，最终 6 就是全数组最大子数组和，对应区间 [3,6]，区间由 start 与 i 同步记录。", relatedFrame: "trace" },
            { id: "rule", title: "统一规则", detail: "cur = max(x, cur + x) 把两种选择合成一句：cur 为负时 cur+x 更小，等价于重新起头；cur 非负时继续累加，不需要额外分支，两种分支合并成一行。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "prefix-line",
          label: "折线视角：前缀和与谷底",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前缀和折线与谷底">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="prefix-line" tabindex="0" role="button">
<polyline points="60,170 130,150 200,176 270,130 340,152 410,120 480,102 550,142 620,120" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
<text x="340" y="60" text-anchor="middle" font-size="13" fill="var(--text-primary)">前缀和曲线：0, -2, -1, -4, 0, -1, 1, 2, -3, 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="valley" tabindex="0" role="button">
<rect x="240" y="186" width="180" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="330" y="210" text-anchor="middle" font-size="12" fill="var(--text-primary)">谷底 minPrefix = -4</text>
<text x="330" y="232" text-anchor="middle" font-size="11" fill="var(--text-secondary)">出现在前缀下标 3</text>
</g>
<g class="diagram-hotspot" data-hotspot="segment" tabindex="0" role="button">
<rect x="330" y="80" width="210" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="435" y="104" text-anchor="middle" font-size="12" fill="var(--text-primary)">最高点 2 减去谷底 -4 = 6</text>
<text x="435" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对应区间 [3,6]</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0" role="button">
<rect x="480" y="266" width="280" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="620" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案 best = 6</text>
<text x="620" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">Kadane 与谷底法给出同一个值</text>
</g>
<g class="diagram-hotspot" data-hotspot="scan" tabindex="0" role="button">
<rect x="40" y="266" width="420" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="250" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">从左到右扫描：每点记录一次最小值</text>
<text x="250" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">prefix - minPrefix 就是以该点结尾的最大和</text>
</g>
</svg>`,
          hotspots: [
            { id: "prefix-line", title: "前缀和曲线", detail: "9 个元素产生 10 个前缀点：0、-2、-1、-4、0、-1、1、2、-3、1；任意子数组和都等于曲线上两点的纵坐标之差，所以找最大和就是找最大落差。", relatedFrame: "contrast" },
            { id: "valley", title: "谷底 minPrefix", detail: "曲线的最低点 -4 出现在前缀下标 3；以任何 j 结尾的最大子数组和，都可以用它减去该点之前的最小前缀得到。", relatedFrame: "contrast" },
            { id: "segment", title: "最大区间", detail: "最高点 2（前缀下标 7）减去谷底 -4 等于 6，对应原数组区间 [3,6]=[4,-1,2,1]；区间内元素为 4、-1、2、1，加起来正好 6，谷底之后到最高点的差值最大。", relatedFrame: "contrast" },
            { id: "answer", title: "答案一致", detail: "Kadane 得到 best=6，前缀和谷底法也得到 6；两种视角只是同一递推的不同写法，复杂度都是 O(n)，这也验证了两种视角等价。", relatedFrame: "contrast" },
            { id: "scan", title: "扫描方式", detail: "从左到右只需记住“到目前为止的最小前缀”，每个点做一次减法与一次最小值更新，空间是常数，所以只需常数空间。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "全负数组：频繁重来",
        afterLabel: "正数段：持续累加",
        sliderLabel: "对比滑杆：拖动查看两种数组上 cur 的行为差异",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"全负数组\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[-3,-1,-2,-4]：每步都重新起头</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">cur 始终等于当前元素，best 最终为 -1</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"正数段\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[4,-1,2,1]：持续累加</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">cur 依次为 4、3、5、6，best 最终为 6</text></svg>",
      },
    },
    {
      id: "fig-53-divide-vs-kadane",
      title: "分治 vs Kadane",
      instruction: "切换视角并点击热点：看分治如何拆区间与跨中点，Kadane 如何一次扫描完成。",
      caption: "分治 O(n log n) 的跨中点计算与 Kadane O(n) 的滚动变量对比。",
      svgModes: [
        {
          id: "divide",
          label: "分治：左半、右半、跨中点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分治区间拆分">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="split" tabindex="0" role="button">
<rect x="40" y="46" width="680" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="74" text-anchor="middle" font-size="13" fill="var(--text-primary)">区间 [lo, hi] 在中点 mid 处一分为二</text>
<text x="380" y="98" text-anchor="middle" font-size="11" fill="var(--text-secondary)">递归深度约 log2(9) ≈ 4 层</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-best" tabindex="0" role="button">
<rect x="40" y="136" width="210" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="145" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">左半最优</text>
<text x="145" y="188" text-anchor="middle" font-size="11" fill="var(--text-secondary)">完全在 [lo, mid]</text>
<text x="145" y="208" text-anchor="middle" font-size="11" fill="var(--text-secondary)">递归求解</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-best" tabindex="0" role="button">
<rect x="270" y="136" width="210" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="375" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">右半最优</text>
<text x="375" y="188" text-anchor="middle" font-size="11" fill="var(--text-secondary)">完全在 [mid+1, hi]</text>
<text x="375" y="208" text-anchor="middle" font-size="11" fill="var(--text-secondary)">递归求解</text>
</g>
<g class="diagram-hotspot" data-hotspot="cross" tabindex="0" role="button">
<rect x="500" y="136" width="220" height="86" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="610" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">跨中点最优</text>
<text x="610" y="188" text-anchor="middle" font-size="11" fill="var(--text-secondary)">向左求最大后缀</text>
<text x="610" y="208" text-anchor="middle" font-size="11" fill="var(--text-secondary)">向右求最大前缀，再相加</text>
</g>
<g class="diagram-hotspot" data-hotspot="combine" tabindex="0" role="button">
<rect x="40" y="250" width="680" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案 = max(左半, 右半, 跨中点) = max(6, ..., ...)</text>
<text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每层合并 O(n)，共 O(log n) 层，总时间 O(n log n)</text>
</g>
</svg>`,
          hotspots: [
            { id: "split", title: "区间拆分", detail: "分治把 [lo, hi] 从中点拆成两半，递归深度约 log2(n)；n=9 时约 4 层，每层都要处理跨中点的区间，所以合并成本不可忽略。", relatedFrame: "trace" },
            { id: "left-best", title: "左半最优", detail: "完全落在左半边的子数组由递归解决，它返回左半的最大和，不跨越中点，也不需要右半的任何信息。", relatedFrame: "trace" },
            { id: "right-best", title: "右半最优", detail: "完全落在右半边的子数组同样递归解决；左右两半的结果与跨中点结果三者取最大才是当前区间的答案。", relatedFrame: "trace" },
            { id: "cross", title: "跨中点", detail: "跨中点的子数组 = 左半最大后缀 + 右半最大前缀；两部分各扫描一次 O(区间长度)，是分治合并的主要成本。", relatedFrame: "trace" },
            { id: "combine", title: "合并答案", detail: "最终答案是三种情况的最大值；每层合并 O(n)、共 O(log n) 层，所以总时间 O(n log n)，比 Kadane 的 O(n) 慢，递归栈空间为 O(log n)，空间也来自递归调用栈。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "kadane",
          label: "Kadane：一次扫描",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="Kadane 一次扫描">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="one-pass" tabindex="0" role="button">
<rect x="40" y="50" width="320" height="90" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="200" y="78" text-anchor="middle" font-size="13" fill="var(--text-primary)">一次从左到右扫描</text>
<text x="200" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每步只读 nums[i]</text>
<text x="200" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不需要递归、不需要拆区间</text>
</g>
<g class="diagram-hotspot" data-hotspot="two-vars" tabindex="0" role="button">
<rect x="400" y="50" width="320" height="90" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="560" y="78" text-anchor="middle" font-size="13" fill="var(--text-primary)">只维护 cur 与 best</text>
<text x="560" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">cur = max(x, cur + x)</text>
<text x="560" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">best = max(best, cur)</text>
</g>
<g class="diagram-hotspot" data-hotspot="neg-reset" tabindex="0" role="button">
<rect x="40" y="170" width="320" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="200" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">cur 为负 → 立即重来</text>
<text x="200" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=3 前 cur=-2，x=4</text>
<text x="200" y="244" text-anchor="middle" font-size="11" fill="var(--text-secondary)">-2+4=2 &lt; 4，丢弃旧段</text>
</g>
<g class="diagram-hotspot" data-hotspot="linear" tabindex="0" role="button">
<rect x="400" y="170" width="320" height="90" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="560" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间 O(n)，空间 O(1)</text>
<text x="560" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">9 个元素只扫 9 轮</text>
<text x="560" y="244" text-anchor="middle" font-size="11" fill="var(--text-secondary)">分治需要约 4 层合并</text>
</g>
<g class="diagram-hotspot" data-hotspot="why" tabindex="0" role="button">
<rect x="40" y="286" width="680" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-primary)">为什么更快：跨中点信息已经包含在 cur 的前缀状态里，不需要显式拆分</text>
</g>
</svg>`,
          hotspots: [
            { id: "one-pass", title: "一次扫描", detail: "Kadane 只从左到右读一遍数组，每步读一个 nums[i]；不像分治那样反复进入左右子区间，也没有递归栈开销，所以常数更小。", relatedFrame: "trace" },
            { id: "two-vars", title: "两个变量", detail: "cur 和 best 就是全部状态：cur 保存以 i 结尾的最优值，best 保存全局最优，空间是常数而不是分治的递归栈 O(log n)，因此更适合超长数组。", relatedFrame: "trace" },
            { id: "neg-reset", title: "负数即重来", detail: "i=3 前 cur=-2，遇到 x=4 时 -2+4=2 小于 4，于是丢弃旧段；这一判断把“跨中点”的所有情况统一处理了，不需要真的拆开区间，非常自然。", relatedFrame: "trace" },
            { id: "linear", title: "线性时间", detail: "9 个元素只扫 9 轮，每轮常数操作，总时间 O(n)；分治每层合并 O(n)、约 4 层，所以是 O(n log n)，规模越大差距越明显，常数也更小。", relatedFrame: "trace" },
            { id: "why", title: "为什么更快", detail: "分治显式枚举“完全在左、完全在右、跨中点”三种情况；Kadane 的 cur 已经隐含了跨中点信息，因此只需一次扫描。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "分治 O(n log n)",
        afterLabel: "Kadane O(n)",
        sliderLabel: "对比滑杆：拖动查看分治与 Kadane 的复杂度差异",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"分治\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">分治：每层合并 O(n)，共 O(log n) 层</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">n=9 时约 4 层，跨中点计算是主要成本</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"Kadane\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">Kadane：一次扫描 O(n)，空间 O(1)</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">9 轮，每轮 cur = max(x, cur + x)</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-kadane",
      title: "主解法 trace：Kadane 滚动更新",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示 Kadane：读取 nums[i]、比较继续累加与重新起头、更新 cur 与 best，并记录最优区间。与 contrast 场景的前缀和谷底法相比，它只维护以 i 结尾的状态，是同一递推的最简形式，并在第一次决策时给出预测问题。",
      presets: [
        { label: "常规：有正有负", value: "-2,1,-3,4,-1,2,1,-5,4", explanation: "常规用例，答案 6，区间 [3,6]；中途多次重新起头。" },
        { label: "边界：四个负数", value: "-3,-1,-2,-4", explanation: "边界用例，全部为负，答案 -1，cur 每步都重新起头。" },
        { label: "反直觉：全负且递减", value: "-2,-1,-3,-4,-5", explanation: "反直觉用例，最大的是 -1，且出现在中间而不是两端。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数，例如：-2,1,-3,4,-1,2,1,-5,4",
        placeholder: "例如: -2,1,-3,4,-1,2,1,-5,4",
        example: "-2,1,-3,4,-1,2,1,-5,4",
        limits: "数组长度 1~30，每个整数 -100000~100000；空串、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0053Input,
      code: {
        py: "def max_sub_array(nums):\n    best = nums[0]\n    cur = nums[0]\n    start = 0\n    best_start = 0\n    best_end = 0\n    for i in range(1, len(nums)):\n        if cur + nums[i] < nums[i]:\n            cur = nums[i]\n            start = i\n        else:\n            cur = cur + nums[i]\n        if cur > best:\n            best = cur\n            best_start = start\n            best_end = i\n    return best",
        js: "function maxSubArray(nums) {\n  let best = nums[0];\n  let cur = nums[0];\n  let start = 0;\n  let bestStart = 0;\n  let bestEnd = 0;\n  for (let i = 1; i < nums.length; i += 1) {\n    if (cur + nums[i] < nums[i]) {\n      cur = nums[i];\n      start = i;\n    } else {\n      cur += nums[i];\n    }\n    if (cur > best) {\n      best = cur;\n      bestStart = start;\n      bestEnd = i;\n    }\n  }\n  return best;\n}",
      },
      lineNotes: {
        py: {
          "2": "best 初始为第一个元素，避免全负时错误地返回 0。",
          "3": "cur 表示以 i 结尾的最大和。",
          "8": "cur + x < x 等价于 cur < 0，说明旧段是负贡献。",
          "9": "重新起头时 cur 直接取 x。",
          "13": "每轮都与 best 比较，best 只增不减。",
        },
        js: {
          "2": "初始化 best 与 cur 为 nums[0]。",
          "8": "负贡献判断。",
          "9": "从当前元素重新开始。",
          "14": "刷新全局最优。",
          "20": "返回最大值。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：cur 是以 i 结尾的最大子数组和，best 是 [0, i] 内所有子数组的最大和。",
      quizPromptCount: 1,
      ariaLabel: "Kadane 动画舞台：数组格子、i/start 指针与 cur/best 辅助行同步。",
    },
    {
      id: "scene-contrast-prefix",
      title: "对照：前缀和折线与最小前缀",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用 line-chart 渲染器把子数组和画成前缀和曲线：任意区间和等于两点纵差，固定右端点时减去历史最小前缀即可。它与 trace 的 Kadane 完全等价，但用“谷底”视角解释为什么可以 O(n)，并给出同一答案 6。",
      presets: [
        { label: "常规：有正有负", value: "-2,1,-3,4,-1,2,1,-5,4", explanation: "常规用例，谷底 -4 在点 3，最高点 2 在点 7，差值 6。" },
        { label: "边界：两个负数", value: "-3,-1", explanation: "边界用例，谷底不断下移，最大差值是 -1。" },
        { label: "反直觉：先跌后涨", value: "5,-10,4,3", explanation: "反直觉用例，谷底 -5 在中间，后面 4+3 让差值回升到 7。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数数组",
        placeholder: "例如: 5,-10,4,3",
        example: "5,-10,4,3",
        limits: "数组长度 1~30，每个整数 -100000~100000；非法输入返回 ok:false。",
      },
      parseInput: parseLc0053Input,
      code: {
        py: "def max_sub_prefix(nums):\n    prefix = 0\n    min_prefix = 0\n    best = nums[0]\n    for x in nums:\n        prefix += x\n        best = max(best, prefix - min_prefix)\n        min_prefix = min(min_prefix, prefix)\n    return best",
        js: "function maxSubPrefix(nums) {\n  let prefix = 0;\n  let minPrefix = 0;\n  let best = nums[0];\n  for (const x of nums) {\n    prefix += x;\n    best = Math.max(best, prefix - minPrefix);\n    minPrefix = Math.min(minPrefix, prefix);\n  }\n  return best;\n}",
      },
      lineNotes: {
        py: {
          "2": "prefix 累计到当前位置。",
          "3": "min_prefix 初始为 0，表示空前缀。",
          "7": "当前点减去谷底就是以该点结尾的最大和。",
          "8": "更新谷底供后面的点使用。",
        },
        js: {
          "2": "累计前缀和。",
          "4": "best 不能初始为 0，否则全负会错。",
          "7": "差值挑战 best。",
          "8": "维护最小前缀。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：min_prefix 是已扫描前缀中的最小值，prefix - min_prefix 是以当前点结尾的最大子数组和。",
      quizPromptCount: 1,
      ariaLabel: "前缀和折线动画舞台：曲线点、谷底注释与最优区间阴影同步。",
    },
  ],

  pitfalls: [
    {
      title: "把 best 初始化为 0",
      badHtml: "<p>错误做法：best=0，然后只在 cur&gt;best 时更新，认为空数组的和 0 也不亏。</p>",
      goodHtml: "<p>正确做法：best 与 cur 都初始化为 nums[0]，全负数组才能返回最大的那个负数。</p>",
      badCode: "let best = 0;\nfor (let i = 0; i < nums.length; i += 1) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}",
      goodCode: "let best = nums[0];\nlet cur = nums[0];\nfor (let i = 1; i < nums.length; i += 1) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}",
      why: "题目要求子数组至少含一个元素；初始化为 0 会让 [-3,-1,-2] 错误地返回 0，而不是 -1。",
    },
    {
      title: "重新起头时忘记同步 start",
      badHtml: "<p>错误做法：cur 重置为 x，但 start 仍指向旧子数组左端，记录出的区间是错的。</p>",
      goodHtml: "<p>正确做法：决定重新起头时同时执行 start=i，best 更新时才能记录正确的 [start, i]。</p>",
      badCode: "if (cur + x < x) {\n  cur = x;\n  // 忘了 start = i\n}",
      goodCode: "if (cur + x < x) {\n  cur = x;\n  start = i;\n}",
      why: "cur 与 start 必须描述同一个子数组；只改 cur 会让区间跨过被丢弃的负贡献段。",
    },
  ],

  interview: [
    {
      question: "Kadane 与分治求最大子数组和，分别适合什么场景？",
      answer:
        "Kadane 一次线性扫描、常数空间，适合在线或超长数组；分治 O(n log n) 但天然支持区间查询与并行，适合需要维护区间最大前缀/后缀/和的场景（如线段树合并）。",
      followUp: "如果数组会被频繁单点修改并查询最大子数组和，你会选哪种结构？",
    },
    {
      question: "为什么 cur 只需要保留一个值，而不是所有历史 cur？",
      answer:
        "递推 cur[i] = max(nums[i], cur[i-1] + nums[i]) 只依赖上一项，属于一阶滚动 DP；更早的状态已经被 cur[i-1] 的最优性吸收，不再影响未来。",
      followUp: "如果要求返回区间长度最多的最优子数组，需要额外维护什么？",
    },
    {
      question: "如何用前缀和解释 Kadane 的正确性？",
      answer:
        "子数组和 = prefix[j] - prefix[i]；固定 j 时减去最小前缀就得到以 j 结尾的最大和。best 就是所有 j 的最大差值，与 Kadane 的 best 等价。",
      followUp: "前缀和法需要保存整条曲线吗？",
    },
  ],

  quiz: [
    {
      question: "Kadane 中 cur 的定义是？",
      options: ["以 i 结尾的最大子数组和", "整个数组的和", "i 之前的最小前缀"],
      answerIndex: 0,
      explanation: "只有以 i 结尾的状态才能承接 i+1，递推才成立。",
    },
    {
      question: "数组全为负数时，正确答案是？",
      options: ["0", "最大的那个负数", "所有负数之和"],
      answerIndex: 1,
      explanation: "子数组至少含一个元素，全负时单元素最大，即最大的负数。",
    },
    {
      question: "cur + x < x 等价于什么？",
      options: ["cur < 0", "cur > x", "x < 0"],
      answerIndex: 0,
      explanation: "两边同时减去 x 得到 cur < 0，表示前面的累加是负贡献。",
    },
    {
      question: "前缀和视角中，best 等于？",
      options: ["max(prefix[j] - minPrefix[j])", "max(prefix[j])", "min(prefix[j])"],
      answerIndex: 0,
      explanation: "固定右端点 j，减去历史最小前缀就能得到以 j 结尾的最大子数组和。",
    },
    {
      question: "Kadane 的空间复杂度是？",
      options: ["O(1)", "O(n)", "O(log n)"],
      answerIndex: 0,
      explanation: "只需 cur、best、start 等常数个变量。",
    },
  ],

  relatedProblems: [
    { id: "lc0152", reason: "乘积最大子数组需要同时维护 max 与 min，因为负数会翻转大小关系。" },
    { id: "lc0121", reason: "买卖股票最佳时机也可看成最大差值，前缀最小值思路与本题谷底一致。" },
  ],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
};

export default PROBLEM_DATA;
