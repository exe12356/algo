/* ==========================================================================
   lc0560.js — LeetCode Hot 100 内容模块（和为 K 的子数组）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：前缀和 + 哈希计数；contrast：前缀和折线，解释含负数时滑动窗口失效
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0560Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入 “nums|k” 格式，例如：1,1,1|2" };
    }
    if (text.length > 240) {
      return { ok: false, error: "输入过长：最多 20 个整数，k 不超过 6 位。" };
    }
    const parts = text.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 | 分隔数组与 k，例如：1,1,1|2" };
    }
    const arrStr = parts[0].trim();
    const kStr = parts[1].trim();
    if (!arrStr) {
      return { ok: false, error: "数组部分为空，请至少输入 1 个整数。" };
    }
    const tokens = arrStr.split(/[,，\s]+/).filter((t) => t !== "");
    if (tokens.length < 1) {
      return { ok: false, error: "数组至少需要 1 个整数。" };
    }
    if (tokens.length > 20) {
      return { ok: false, error: "数组最多 20 个整数，便于动画演示。" };
    }
    const nums = [];
    for (const t of tokens) {
      if (!/^-?\d+$/.test(t)) {
        return { ok: false, error: `“${t}” 不是整数，数组只能包含整数。` };
      }
      const v = Number(t);
      if (!Number.isSafeInteger(v) || Math.abs(v) > 100000) {
        return { ok: false, error: "数组元素需在 -100000 到 100000 之间。" };
      }
      nums.push(v);
    }
    if (!/^-?\d+$/.test(kStr)) {
      return { ok: false, error: `k “${kStr}” 不是整数。` };
    }
    const k = Number(kStr);
    if (!Number.isSafeInteger(k) || Math.abs(k) > 100000) {
      return { ok: false, error: "k 需在 -100000 到 100000 之间。" };
    }
    return { ok: true, data: { nums, k } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请用 “nums|k” 格式。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def subarray_sum(nums, k):",
  "    count = 0",
  "    prefix = 0",
  "    seen = {0: 1}",
  "    for x in nums:",
  "        prefix += x",
  "        if prefix - k in seen:",
  "            count += seen[prefix - k]",
  "        seen[prefix] = seen.get(prefix, 0) + 1",
  "    return count",
].join("\n");

const JS_TRACE = [
  "function subarraySum(nums, k) {",
  "  let count = 0;",
  "  let prefix = 0;",
  "  const seen = new Map([[0, 1]]);",
  "  for (const x of nums) {",
  "    prefix += x;",
  "    if (seen.has(prefix - k)) {",
  "      count += seen.get(prefix - k);",
  "    }",
  "    seen.set(prefix, (seen.get(prefix) || 0) + 1);",
  "  }",
  "  return count;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def subarray_sum_brute(nums, k):",
  "    count = 0",
  "    n = len(nums)",
  "    for i in range(n):",
  "        total = 0",
  "        for j in range(i, n):",
  "            total += nums[j]",
  "            if total == k:",
  "                count += 1",
  "    return count",
].join("\n");

const JS_CONTRAST = [
  "function subarraySumBrute(nums, k) {",
  "  let count = 0;",
  "  const n = nums.length;",
  "  for (let i = 0; i < n; i += 1) {",
  "    let total = 0;",
  "    for (let j = i; j < n; j += 1) {",
  "      total += nums[j];",
  "      if (total === k) {",
  "        count += 1;",
  "      }",
  "    }",
  "  }",
  "  return count;",
  "}",
].join("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");

/* ------------------------------ 视觉载荷 ------------------------------ */

function mapVisual(nums, i, prefix, seenMap, count, hot) {
  const entries = [...seenMap.entries()];
  return {
    type: "hash-map",
    buckets: entries.map(([key, times]) => ({
      key: String(key),
      items: [{ key: "次数", value: String(times), state: String(key) === String(hot) ? "active" : "done" }],
      state: String(key) === String(hot) ? "active" : "idle",
    })),
    hotKey: hot === null || hot === undefined ? undefined : String(hot),
    probePath: hot === null || hot === undefined ? [] : [{ key: String(hot), state: "active", label: "查找" }],
    sidePanel: [
      { label: "当前下标 i", value: String(i), state: "idle" },
      { label: "prefix", value: String(prefix), state: "active" },
      { label: "count", value: String(count), state: "done" },
      { label: "已看元素", value: i < 0 ? "0" : String(i + 1), state: "idle" },
    ],
    capacity: 8,
  };
}

function chartVisual(prefixes, j, matchI, k) {
  const points = prefixes.map((v, idx) => ({
    x: idx,
    label: String(idx),
    value: v,
    state: idx === j ? "active" : idx === matchI ? "swap" : idx < j ? "done" : "idle",
  }));
  return {
    type: "line-chart",
    points,
    series: [{ name: "prefix", values: prefixes.slice(), colorToken: "--accent" }],
    annotations:
      j >= 0
        ? [
            { x: matchI >= 0 ? matchI : j, label: matchI >= 0 ? `起点 ${matchI}：${prefixes[matchI]}` : `当前 ${j}：${prefixes[j]}` },
          ]
        : [],
    axis: { xLabel: "下标 i", yLabel: "前缀和" },
    mode: "line",
    k,
  };
}

/* ------------------------------ trace：前缀和 + 哈希计数 ------------------------------ */

function traceSteps(data) {
  const nums = data.nums;
  const k = data.k;
  const n = nums.length;
  const steps = [];
  const seenMap = new Map();
  let prefix = 0;
  let count = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：空数组的前缀和为 0",
    description: `nums 共 ${n} 个元素，k=${k}；prefix=0、count=0，seen 还未放入任何键。`,
    codeLines: { py: [lineOf(PY_T, "count = 0")], js: [lineOf(JS_T, "let count = 0")] },
    variables: [
      { name: "prefix", value: "0", changed: true },
      { name: "count", value: "0", changed: false },
      { name: "seen", value: "{}", changed: false },
    ],
    visual: mapVisual(nums, -1, 0, seenMap, 0, null),
  });

  seenMap.set(0, 1);
  push({
    title: "seen = {0: 1}：为什么先放 0",
    description: `把前缀和 0 当作“下标 -1 的前缀和”预先放入 1 次；这样当下标 i 的前缀和恰好等于 ${k} 时，prefix-${k}=0 能命中，对应从下标 0 开始的子数组。`,
    codeLines: { py: [lineOf(PY_T, "seen = {0: 1}")], js: [lineOf(JS_T, "new Map([[0, 1]])")] },
    variables: [
      { name: "seen", value: "{0:1}", changed: true },
      { name: "含义", value: "空前缀出现 1 次", changed: true },
    ],
    visual: mapVisual(nums, -1, 0, seenMap, 0, 0),
  });

  for (let i = 0; i < n; i += 1) {
    prefix += nums[i];
    const target = prefix - k;
    push({
      title: `i=${i}：prefix += ${nums[i]} → ${prefix}`,
      description: `加入 nums[${i}]=${nums[i]}，前缀和从 ${prefix - nums[i]} 变成 ${prefix}；接下来要查找之前出现过多少次前缀和 ${target} = ${prefix} - ${k}。`,
      codeLines: { py: [lineOf(PY_T, "prefix += x")], js: [lineOf(JS_T, "prefix += x")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(nums[i]), changed: true },
        { name: "prefix", value: String(prefix), changed: true },
      ],
      visual: mapVisual(nums, i, prefix, seenMap, count, null),
    });

    const hit = seenMap.get(target) || 0;
    count += hit;
    const frame = {
      title: hit ? `查表命中 ${target}：count += ${hit} → ${count}` : `查表 ${target} 未命中，count 保持 ${count}`,
      description: hit
        ? `之前有 ${hit} 个位置的前缀和等于 ${target}，每个位置到 ${i} 的子数组和都是 ${prefix} - ${target} = ${k}，所以答案增加 ${hit}，count 变为 ${count}。`
        : `seen 中没有前缀和 ${target}，说明没有以 ${i} 结尾、和为 ${k} 的子数组，count 保持 ${count}。`,
      codeLines: { py: [lineOf(PY_T, "count += seen")], js: [lineOf(JS_T, "count += seen.get")] },
      variables: [
        { name: "target", value: String(target), changed: true },
        { name: "命中次数", value: String(hit), changed: true },
        { name: "count", value: String(count), changed: hit > 0 },
      ],
      visual: mapVisual(nums, i, prefix, seenMap, count, target),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `当前 prefix=${prefix}，k=${k}，要在 seen 中查找什么？`,
        options: [`prefix + k = ${prefix + k}`, `prefix - k = ${target}`, "k 本身"],
        answerIndex: 1,
        explanation: `子数组和 = prefix[j] - prefix[i]，要等于 k，就需要更早的前缀和等于 prefix - k = ${target}。`,
      };
      quizDone = true;
    }
    push(frame);

    const before = seenMap.get(prefix) || 0;
    seenMap.set(prefix, before + 1);
    push({
      title: `记录 prefix=${prefix}：次数 ${before} → ${before + 1}`,
      description: `把当前前缀和 ${prefix} 的计数加 1（原为 ${before}），供后面的下标查找；同一个前缀和可能出现多次，所以存的是次数而不是布尔值。`,
      codeLines: { py: [lineOf(PY_T, "seen[prefix] = seen.get")], js: [lineOf(JS_T, "seen.set(prefix")] },
      variables: [
        { name: "prefix", value: String(prefix), changed: false },
        { name: "seen[prefix]", value: String(before + 1), changed: true },
        { name: "count", value: String(count), changed: false },
      ],
      visual: mapVisual(nums, i, prefix, seenMap, count, prefix),
    });
  }

  push({
    title: "结束：返回 count",
    description: `所有 ${n} 个元素处理完毕，共有 ${count} 个连续子数组的和等于 ${k}；每个下标只查表、入表各一次，时间 O(n)。`,
    codeLines: { py: [lineOf(PY_T, "return count")], js: [lineOf(JS_T, "return count;")] },
    variables: [
      { name: "count", value: String(count), changed: true },
      { name: "seen 大小", value: String(seenMap.size), changed: true },
    ],
    visual: mapVisual(nums, n - 1, prefix, seenMap, count, null),
  });

  return steps;
}

/* ------------------------------ contrast：前缀和折线与滑窗失效 ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const k = data.k;
  const n = nums.length;
  const steps = [];
  const prefixes = [0];
  for (const x of nums) prefixes.push(prefixes[prefixes.length - 1] + x);
  let count = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "先画出前缀和折线",
    description: `prefix[0]=0，之后 prefix[i+1]=prefix[i]+nums[i]，得到 [${prefixes.join(", ")}]；任意子数组 nums[i..j-1] 的和等于 prefix[j] - prefix[i]。`,
    codeLines: { py: [lineOf(PY_C, "n = len(nums)")], js: [lineOf(JS_C, "const n = nums.length")] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "prefix 点数", value: String(prefixes.length), changed: true },
    ],
    visual: chartVisual(prefixes, -1, -1, k),
  });

  for (let j = 1; j <= n; j += 1) {
    const target = prefixes[j] - k;
    let matchI = -1;
    for (let i = j - 1; i >= 0; i -= 1) {
      if (prefixes[i] === target) {
        matchI = i;
        break;
      }
    }
    push({
      title: `j=${j}：prefix=${prefixes[j]}，找更早的 ${target}`,
      description:
        matchI >= 0
          ? `prefix[${j}]=${prefixes[j]}，目标 ${target} 在 i=${matchI} 出现过，所以 nums[${matchI}..${j - 1}] 的和为 ${prefixes[j]} - ${prefixes[matchI]} = ${k}。`
          : `prefix[${j}]=${prefixes[j]}，更早的前缀和里没有 ${target}，以 ${j - 1} 结尾没有和为 ${k} 的子数组。`,
      codeLines: { py: [lineOf(PY_C, "total = 0")], js: [lineOf(JS_C, "let total = 0")] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "prefix[j]", value: String(prefixes[j]), changed: true },
        { name: "目标", value: String(target), changed: true },
      ],
      visual: chartVisual(prefixes, j, matchI, k),
    });
    if (matchI >= 0) {
      count += 1;
      push({
        title: `命中第 ${count} 段：区间 [${matchI}, ${j - 1}]`,
        description: `折线上 i=${matchI} 与 j=${j} 两点高度差为 ${prefixes[j]} - ${prefixes[matchI]} = ${k}，正是题目要求的子数组；把所有这样的点对累加得到 ${count}。`,
        codeLines: { py: [lineOf(PY_C, "count += 1")], js: [lineOf(JS_C, "count += 1")] },
        variables: [
          { name: "i / j", value: `${matchI} / ${j}`, changed: true },
          { name: "累计答案", value: String(count), changed: true },
        ],
        visual: chartVisual(prefixes, j, matchI, k),
      });
    }
    if (!quizDone) {
      // 在第一个 j 帧上放预测题
      const first = steps[steps.length - 1 - (matchI >= 0 ? 1 : 0)];
      if (first) {
        first.quizPrompt = {
          question: `j=${j} 时 prefix=${prefixes[j]}，怎么判断以 ${j - 1} 结尾的子数组？`,
          options: [`查找更早的前缀和 ${target}`, "把窗口右端再扩一格", "把 nums 排序"],
          answerIndex: 0,
          explanation: "子数组和 = 两个前缀和之差，固定右端后只需在更早的前缀和里找 prefix - k。",
        };
        quizDone = true;
      }
    }
  }

  push({
    title: "为什么含负数时滑动窗口会失效",
    description: `以 nums=[1,-1,1,-1]、k=0 为例：窗口右扩时和会 1 → 0 → 1 → 0 上下震荡，遇到和大于 k 就缩左边、小于 k 就扩右边这套规则会把合法窗口 [0,1]（和 0）缩掉，也会漏掉 [0,3]。前缀和做法不受正负影响，折线上任意等高两点都能配对。`,
    codeLines: { py: [lineOf(PY_C, "return count")], js: [lineOf(JS_C, "return count;")] },
    variables: [
      { name: "答案", value: String(count), changed: true },
      { name: "滑窗是否可靠", value: "含负数时不可靠", changed: true },
    ],
    visual: chartVisual(prefixes, n, -1, k),
  });

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="前缀和与哈希计数">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [1,1,1]，k = 2，prefix 依次为 1、2、3</text>
  <g data-hotspot="hs-prefix">
    <rect x="60" y="80" width="640" height="64" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">prefix 行：0 → 1 → 2 → 3</text>
    <text x="380" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">prefix[i+1] = prefix[i] + nums[i]，共 4 个点</text>
  </g>
  <g data-hotspot="hs-map">
    <rect x="60" y="166" width="310" height="80" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="215" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">seen 哈希桶</text>
    <text x="215" y="214" text-anchor="middle" font-size="12" fill="var(--text-secondary)">{0:1, 1:1, 2:1}</text>
    <text x="215" y="234" text-anchor="middle" font-size="11" fill="var(--text-muted)">键是前缀和，值是出现次数</text>
  </g>
  <g data-hotspot="hs-lookup">
    <rect x="390" y="166" width="310" height="80" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="545" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=2 时：prefix=3，查 3-2=1</text>
    <text x="545" y="214" text-anchor="middle" font-size="12" fill="var(--text-secondary)">seen[1]=1 → 命中 1 次</text>
    <text x="545" y="234" text-anchor="middle" font-size="11" fill="var(--text-muted)">对应子数组 [1,2]</text>
  </g>
  <g data-hotspot="hs-count">
    <rect x="60" y="268" width="640" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">count 累加每次命中的次数：i=1 命中 1、i=2 命中 1，共 2</text>
    <text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">答案是 2 个子数组：[0,1] 与 [1,2]</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="为什么 seen 先放 0">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">seen[0] = 1 处理“从下标 0 开始”的子数组</text>
  <g data-hotspot="hs-start-zero">
    <rect x="40" y="76" width="330" height="90" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="205" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">预先放 {0: 1}</text>
    <text x="205" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 -1 的前缀和视为 0</text>
    <text x="205" y="148" text-anchor="middle" font-size="11" fill="var(--text-muted)">prefix 恰为 k 时命中</text>
  </g>
  <g data-hotspot="hs-no-zero">
    <rect x="390" y="76" width="330" height="90" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="555" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">若不放 0</text>
    <text x="555" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2] 且 k=2 时查 0 失败</text>
    <text x="555" y="148" text-anchor="middle" font-size="11" fill="var(--text-muted)">答案会被漏成 0 个</text>
  </g>
  <g data-hotspot="hs-example">
    <rect x="40" y="190" width="680" height="64" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="216" text-anchor="middle" font-size="13" fill="var(--text-primary)">例：nums=[2]、k=2 → i=0 时 prefix=2，查 2-2=0，seen[0]=1</text>
    <text x="380" y="238" text-anchor="middle" font-size="11" fill="var(--text-secondary)">命中后 count=1，子数组 [0,0] 被正确统计</text>
  </g>
  <g data-hotspot="hs-invariant">
    <rect x="40" y="274" width="680" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="304" text-anchor="middle" font-size="13" fill="var(--text-primary)">不变量：进入下标 i 前，seen 恰好是 prefix[0..i] 各值的出现次数</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="前缀和折线两点差">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [3,4,7,2,-3,1,4,2]，k = 7，前缀和折线</text>
  <polyline points="70,250 140,220 210,180 280,110 350,140 420,180 490,150 560,120 630,90" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
  <g data-hotspot="hs-two-points">
    <circle cx="210" cy="180" r="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <circle cx="280" cy="110" r="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <line x1="210" y1="180" x2="280" y2="110" stroke="var(--algo-ptr-c)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="245" y="160" text-anchor="middle" font-size="11" fill="var(--algo-ptr-c)">两点差 = 7</text>
  </g>
  <g data-hotspot="hs-diff">
    <rect x="40" y="286" width="680" height="50" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="316" text-anchor="middle" font-size="13" fill="var(--text-primary)">prefix[3] - prefix[2] = 14 - 7 = 7 = k，对应子数组 nums[2..2] = [7]</text>
  </g>
  <g data-hotspot="hs-negative">
    <rect x="40" y="76" width="330" height="64" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="205" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">折线会上下起伏</text>
    <text x="205" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">含 -3 时 prefix 从 16 降到 13</text>
  </g>
  <g data-hotspot="hs-slide-fail">
    <rect x="390" y="76" width="330" height="64" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="555" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">折线不单调 → 滑窗失效</text>
    <text x="555" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">“和大了就缩”的规则不再成立</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="滑动窗口在含负数时失效">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [1,-1,1,-1]，k = 0：窗口和上下震荡</text>
  <g data-hotspot="hs-win-grow">
    <rect x="40" y="76" width="220" height="80" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="150" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">右扩：和 1 → 0</text>
    <text x="150" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">窗口 [0,1]，和 0 = k</text>
    <text x="150" y="146" text-anchor="middle" font-size="11" fill="var(--text-muted)">命中一次，答案 +1</text>
  </g>
  <g data-hotspot="hs-win-shrink">
    <rect x="270" y="76" width="220" height="80" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">继续右扩：和 0 → 1</text>
    <text x="380" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">窗口 [0,2]，和 1 &gt; k</text>
    <text x="380" y="146" text-anchor="middle" font-size="11" fill="var(--text-muted)">规则要求左缩：丢 1</text>
  </g>
  <g data-hotspot="hs-win-fail">
    <rect x="500" y="76" width="220" height="80" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="610" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">左缩后：和 0</text>
    <text x="610" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">窗口 [1,2]，又命中</text>
    <text x="610" y="146" text-anchor="middle" font-size="11" fill="var(--text-muted)">但 [0,3] 已无法回头</text>
  </g>
  <g data-hotspot="hs-win-counter">
    <rect x="40" y="190" width="680" height="70" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="380" y="216" text-anchor="middle" font-size="13" fill="var(--text-primary)">反例：正确答案是 3 段（[0,1]、[1,2]、[2,3]），滑窗只数到 2 段</text>
    <text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左指针一旦越过 0，就永远无法再考虑从 0 开始的窗口</text>
  </g>
  <g data-hotspot="hs-win-k" >
    <rect x="40" y="286" width="680" height="50" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="316" text-anchor="middle" font-size="13" fill="var(--text-primary)">结论：k 与元素可正可负时，请用前缀和 + 哈希计数，时间 O(n)</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0560",
  number: 560,
  title: "和为 K 的子数组",
  difficulty: "中等",
  categoryId: "substring",
  order: 10,
  oneLiner: "子数组和 = 两个前缀和之差；用哈希表数一数补数出现几次，就得到答案。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定整数数组 nums 和整数 k，统计<strong>和恰好等于 k</strong>的连续子数组个数。子数组必须连续，元素可正可负可为零；不同的起止下标算不同子数组，即使它们的和相同。返回计数这个整数。</p><p>关键恒等式：nums[i..j] 的和 = prefix[j+1] - prefix[i]。固定右端 j 后，问题变成“前面有多少个前缀和等于 prefix - k”，这正好用哈希表按次数累计。</p>",
    examples: [
      {
        input: "nums = [1,1,1], k = 2",
        output: "2",
        explanation:
          "子数组 [0,1] 与 [1,2] 的和都是 2；prefix 为 [0,1,2,3]，i=2 时查 2-2=0 命中 1 次，i=3 时查 3-2=1 命中 1 次，共 2。",
      },
      {
        input: "nums = [3,4,7,2,-3,1,4,2], k = 7",
        output: "4",
        explanation:
          "prefix = [0,3,7,14,16,13,14,18,20]。k=7 时：prefix=7 查 0（命中），14 查 7（命中两次），14 再查 7（再次命中），20 查 13（命中），合计 4。负数让窗口和来回震荡，但前缀和计数不受影响。",
      },
      {
        input: "nums = [1,-1,1,-1], k = 0",
        output: "3",
        explanation:
          "prefix = [0,1,0,1,0]，0 出现 3 次（下标 0、2、4），任意两个 0 之间和为 0，C(3,2)=3；滑动窗口在含负数时会把合法窗口缩掉，得到错误答案。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 2 * 10^4：长度上万，O(n²) 枚举所有子数组约 2 亿次，勉强但偏慢，需要 O(n) 的前缀和哈希。",
      "-1000 <= nums[i] <= 1000：元素有正有负，所以不能用“和大了就缩左边”的滑动窗口，必须用前缀和。",
      "k 可以是负数：目标值不一定是正数，查找 prefix-k 的逻辑仍然成立，不需要特判。",
      "答案可能很大：n 个元素最多有 n(n+1)/2 个子数组，n=2 万时约 2 亿，计数要用足够大的整数类型。",
      "动画演示限制 20 个元素：帧数有上限，但哈希计数算法对 2 万个元素同样成立。",
    ],
    terms: [
      "前缀和 prefix[i]：前 i 个元素之和，prefix[0]=0。",
      "子数组和：nums[i..j-1] 的和 = prefix[j] - prefix[i]。",
      "补数：固定当前 prefix 后，需要查找的历史前缀和 prefix - k。",
      "出现次数：同一个前缀和可能出现多次，每一对起点终点都算一个子数组，所以要存次数。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：题目要数“连续子数组的和等于 k”，元素含负数，不能用滑动窗口；看到“子数组和”先写 prefix[j] - prefix[i] = k，这就变成“两数之差固定”的配对计数。",
    "第 2 层 · 不变量（invariant）：遍历到下标 i 时，seen 恰好保存 prefix[0..i] 每个值出现的次数；把 prefix-k 的出现次数累加进 count，就统计了所有以 i 结尾的合法子数组。",
    "第 3 层 · 结构（structure）：哈希表 + 前缀和变量。seen 初始为 {0:1}，每轮先查 prefix-k 再加 prefix，顺序不能反，否则会把自己和自己配对。",
  ],

  analogyHtml:
    "<p>生活类比：你在爬一座有上有下的楼梯，每到一个平台记录当前海拔。想知道“哪一段路的海拔差正好是 k”，只要看之前有没有哪个平台正好比现在低 k 米；同一个海拔来过几次，就有几段不同的起点。先放一个海拔 0 的虚拟起点，才能统计从山脚出发的整段路。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有起点终点</div><div class=\"compare-body\"><ul><li>i 从 0 到 n-1，j 从 i 到 n-1，边加边判断和是否等于 k。</li><li>时间 O(n²)：n=20000 时约 2 亿次加法，慢且无法按需停止。</li><li>相邻起点之间的和没有复用，每个 i 都从头累加。</li></ul><div class=\"compare-highlight\">冗余来源：同一个 prefix 被反复计算多次。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前缀和 + 哈希计数</div><div class=\"compare-body\"><ul><li>一遍扫描，prefix 增量计算，seen 记录每个前缀和出现次数。</li><li>时间 O(n)、空间 O(n)，n=20000 只有两万次查表。</li><li>含负数、含零、k 为负都无需改代码，这是它优于滑动窗口的地方。</li></ul><div class=\"compare-highlight\">优化依据：prefix[j] - prefix[i] = k 等价于 prefix[i] = prefix[j] - k，历史值只需查表。</div></div></div>",

  insightHtml:
    "<p>状态定义：prefix 是当前下标的前缀和，seen 是“历史前缀和 → 出现次数”的哈希表，count 是答案。</p><p>转移规则：加入 nums[i] 得到新 prefix。以 i 结尾、和等于 k 的子数组起点 j 满足 prefix - prefix[j] = k，即 prefix[j] = prefix - k。所以 count += seen[prefix-k]，然后把 seen[prefix] 加一。</p><p>为什么先查后加：如果先加 prefix 再查，当 k=0 时会把“空子数组”也算进去，每个位置多算一次。先查保证查到的都是 i 之前的历史前缀，起点严格在终点左边。</p>",

  proofHtml:
    "<p>初始化：seen={0:1} 表示下标 -1 处的前缀和为 0、出现 1 次，覆盖所有从 0 开始的子数组。</p><p>保持：假设处理下标 i 前，seen 正好是 prefix[0..i] 的出现次数。查找 prefix[i+1]-k 得到所有满足 prefix[j] = prefix[i+1]-k 的 j ≤ i，每对 (j, i+1) 对应一个和等于 k 的子数组 nums[j..i]，且不重不漏地加了 seen 值那么多次。之后把 prefix[i+1] 计入 seen，不变量继续成立。</p><p>终止：所有下标处理完，count 等于所有合法 (i,j) 对的数量，即答案。含负数、k 为负都不影响这个等价推导，因为推导从未用到单调性。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,1,1]，k=2，seen={0:1}，prefix=0，count=0。</li><li>i=0：prefix=1，查 1-2=-1 未命中；seen 记录 1 → {0:1, 1:1}。</li><li>i=1：prefix=2，查 2-2=0 命中 1 次，count=1；seen 记录 2 → {0:1,1:1,2:1}。</li><li>i=2：prefix=3，查 3-2=1 命中 1 次，count=2；seen 记录 3 → {0:1,1:1,2:1,3:1}。</li><li>返回 2，对应子数组 [0,1] 与 [1,2]。</li><li>再看 [1,-1,1,-1]、k=0：prefix 依次为 1、0、1、0。i=1 查 1 命中 0 次？注意 seen 中 1 已出现 1 次（i=0 后），所以 i=1 查 0-0=0 命中 1 次，count=1；i=3 时查 0 命中 2 次（0 在初始与 i=1 各出现一次），count 变 3。</li><li>最终 3，对应 [0,1]、[1,2]、[2,3]，也验证了 C(3,2)=3 的组合解释。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)：无论如何都要扫一遍。",
    worst: "O(n)：哈希表查找平均 O(1)，最坏理论 O(n) 冲突但平均常数很小。",
    amortized: "O(n)：每个元素一次查表、一次插入。",
    reason: "一遍扫描 n 个元素，每次常数次哈希操作；seen 最多保存 n+1 个不同前缀和。空间 O(n) 来自哈希表，答案计数本身只占 O(1)。",
    prerequisites: ["前缀和可定义", "元素可为负数", "哈希表平均 O(1)"],
    signals: ["子数组求和", "前缀和差值", "含负数", "哈希表计数"],
  },

  figures: [
    {
      id: "fig-prefix-count",
      title: "前缀和 + 哈希计数",
      instruction: "切换“扫一遍 / 为什么先放 0”两个视角，点击热点查看 prefix、seen 与 count 的具体数值，并拖动前后对比滑杆。",
      caption: "固定右端，查历史前缀和 prefix-k 出现了几次。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-prefix-map",
          label: "扫描视角：prefix / seen / count",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-prefix",
              title: "prefix 行",
              detail: "prefix[i+1] = prefix[i] + nums[i]，[1,1,1] 得到 0、1、2、3 四个点。任意子数组 nums[i..j] 的和就是两点之差 prefix[j+1] - prefix[i]；前缀和只算一次，后面所有区间和都能复用，它也是区间和 O(1) 查询的基础。",
            },
            {
              id: "hs-map",
              title: "seen 哈希桶",
              detail: "键是出现过的前缀和，值是出现次数。i=2 前 seen={0:1,1:1,2:1}；同一个前缀和可能出现多次，例如全 0 数组里 0 会不断累加，最终出现 n+1 次。",
            },
            {
              id: "hs-lookup",
              title: "查找 prefix - k",
              detail: "i=2 时 prefix=3，k=2，查 3-2=1，seen[1]=1，说明有 1 个起点让子数组和为 2，对应 [1,2]。查找必须在插入当前 prefix 之前完成，否则 k=0 时会把自己配对成空子数组。",
            },
            {
              id: "hs-count",
              title: "count 累加",
              detail: "每次命中把 seen 中的次数整体加进 count：i=1 命中 1 次、i=2 命中 1 次，共 2。若某个前缀和出现 3 次，就会一次加 3，因为每对起点终点都是不同子数组。",
            },
          ],
          beforeAfter: {
            beforeLabel: "插入前",
            afterLabel: "插入后",
            sliderLabel: "拖动滑杆对比 prefix 入表前后",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"插入前\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">i=2 插入前：seen = {0:1, 1:1, 2:1}</text><rect x=\"80\" y=\"120\" width=\"180\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"170\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">0 → 1 次</text><rect x=\"290\" y=\"120\" width=\"180\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">1 → 1 次</text><rect x=\"500\" y=\"120\" width=\"180\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"590\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">2 → 1 次</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">当前 prefix=3，查 3-2=1 命中 1 次，count 从 1 变 2</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"插入后\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">i=2 插入后：seen = {0:1, 1:1, 2:1, 3:1}</text><rect x=\"80\" y=\"120\" width=\"140\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"150\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">0 → 1</text><rect x=\"235\" y=\"120\" width=\"140\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"305\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">1 → 1</text><rect x=\"390\" y=\"120\" width=\"140\" height=\"70\" rx=\"9\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"460\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">2 → 1</text><rect x=\"545\" y=\"120\" width=\"140\" height=\"70\" rx=\"9\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\" stroke-width=\"2\"/><text x=\"615\" y=\"162\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">3 → 1</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">prefix=3 入表后，后续下标可查 3 作为起点</text></svg>",
          },
        },
        {
          id: "mode-why-zero",
          label: "为什么先放 0",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-start-zero",
              title: "虚拟起点 0",
              detail: "seen 初始 {0:1} 等价于“下标 -1 的前缀和是 0”。任何从下标 0 开始的子数组 nums[0..i] 的和就是 prefix[i+1]，查 prefix-k 时会得到 0 并命中；这 1 次就是虚拟起点的贡献。",
            },
            {
              id: "hs-no-zero",
              title: "不放 0 的后果",
              detail: "nums=[2]、k=2 时 prefix=2，查 2-2=0；若 seen 为空则未命中，答案错误地变成 0。任何“整个前缀恰好等于 k”的情况都会被漏掉，例如 [1,1]、k=2 也会返回 0。",
            },
            {
              id: "hs-example",
              title: "完整例子",
              detail: "[2] 且 k=2：i=0 时 prefix=2，查 0 命中 seen[0]=1，count=1；随后 2 入表。答案 1 对应唯一子数组 [0,0]；若 k=3，则查 -1 不命中，答案 0，说明初始项既不多算也不乱算。初值看似多余，实际上决定了所有从 0 开始的答案。",
            },
            {
              id: "hs-invariant",
              title: "不变量",
              detail: "进入下标 i 前，seen 恰好是 prefix[0..i] 各值出现次数（含虚拟的 prefix[-1]=0）。这个不变量保证每次查找都不多不少：多一个会重复计数，少一个会漏答案。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-prefix-line",
      title: "前缀和折线：两点之差即子数组和",
      instruction: "切换“折线配对 / 滑窗失效”视角，点击热点查看两点差与负数带来的非单调性。",
      caption: "折线上任意两点的竖直差就是中间子数组的和；含负数时折线不单调，滑窗失效。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-line",
          label: "折线视角：两点差 = k",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-two-points",
              title: "两个配对点",
              detail: "下标 2 的 prefix=7 与下标 3 的 prefix=14 差为 7，对应 nums[2..2]=[7]；折线上每个点都可以和更早的点配对，配对数量正是哈希表里补数出现的次数。",
            },
            {
              id: "hs-diff",
              title: "差值为 k",
              detail: "prefix[j] - prefix[i] = 14 - 7 = 7 = k。反过来固定 j 后只需找 prefix[j]-k=7 的历史点，这正是哈希表在数的东西；把所有历史点的次数相加就是答案 4，这一步把区间和问题变成了查找问题。",
            },
            {
              id: "hs-negative",
              title: "负数让折线下降",
              detail: "元素 -3 使前缀和从 16 降到 13，折线出现下坡；这意味着“更靠右”不代表“前缀和更大”，任何依赖单调性的算法都要小心。",
            },
            {
              id: "hs-slide-fail",
              title: "滑窗为何失效",
              detail: "滑窗依赖“和大了缩左边一定更好”，但含负数时缩掉一个负数反而让和变大。折线不单调，这个前提不成立，[1,-1,1,-1] 就是反例。",
            },
          ],
        },
        {
          id: "mode-window-fail",
          label: "滑窗失效：反例演示",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-win-grow",
              title: "右扩阶段",
              detail: "窗口 [0,1] 的和为 1+(-1)=0，等于 k，命中一次；此时若继续右扩一个 1，和变成 1，超出 k，滑窗规则便要求左缩。和的大小并不随窗口变长而单调。",
            },
            {
              id: "hs-win-shrink",
              title: "左缩阶段",
              detail: "和 1 大于 k=0，滑窗规则要求左缩，丢掉 nums[0]=1，窗口变成 [1,2]，和又是 0。左指针一旦越过 0，就再也回不到以 0 为起点的窗口，这是滑窗漏答案的直接原因。",
            },
            {
              id: "hs-win-fail",
              title: "丢失的答案",
              detail: "正确答案是 [0,1]、[1,2]、[2,3] 共 3 段；滑窗在 [1,2] 命中后继续移动，最多只能数到 2 段，[0,3] 也因为左指针越过 0 而无法考虑，整整少算 1 段。",
            },
            {
              id: "hs-win-counter",
              title: "反例总结",
              detail: "只要数组含负数，就可能出现“扩大窗口后和反而变小”的情况：例如 [1,-1] 扩到 [1,-1,1] 时和从 0 变成 1，再缩回 [0] 又变成 1。所有基于和单调的收缩规则都不再正确，应改用前缀和 + 哈希计数。",
            },
            {
              id: "hs-win-k",
              title: "正确做法",
              detail: "前缀和 + 哈希计数时间 O(n)、空间 O(n)，对正负数与 k 的正负都成立；[1,-1,1,-1]、k=0 能得到正确结果 3，而滑窗只有 2，差 1 段。这是本题推荐解法，也是面试中最稳妥的答案。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-prefix-hash",
      title: "前缀和 + 哈希计数：先查补数，再入表",
      kind: "trace",
      visualizerType: "hash-map",
      summary:
        "演示和为 K 的子数组主解法：一遍扫描维护 prefix，每步在 seen 中查找 prefix-k 并累加次数，再把当前 prefix 入表。每帧显示 prefix、命中的哈希桶、count 与已看元素数，最后返回答案。与 contrast 场景相比，本场景直接计数，不画折线也不讨论滑窗。",
      presets: [
        { label: "常规：含负数", value: "3,4,7,2,-3,1,4,2|7", explanation: "答案 4，前缀和会重复出现，能观察同一键的计数累加。" },
        { label: "边界：五个 0", value: "0,0,0,0,0|0", explanation: "答案 10 = C(5,2)，所有子数组和都是 0；seen[0] 的计数一路涨到 6。" },
        { label: "反直觉：正负交替", value: "1,-1,1,-1|0", explanation: "答案 3，滑窗会数错；前缀和折线两次回到 0，说明等高点多于两个。" },
      ],
      inputHint: {
        hint: "输入格式为 nums|k，nums 为逗号分隔整数，例如：1,1,1|2",
        placeholder: "例如：1,1,1|2",
        example: "1,1,1|2",
        limits: "nums 1~20 个整数（-100000~100000），k 为 -100000~100000 的整数；空数组、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0560Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "count 记录答案。",
          3: "prefix 是当前前缀和。",
          4: "seen 预放 0 出现 1 次。",
          5: "逐个元素扫描。",
          6: "增量更新前缀和。",
          7: "查找补数是否出现过。",
          8: "按出现次数累加答案。",
          9: "当前前缀和计数加一。",
          10: "返回子数组个数。",
        },
        js: {
          2: "答案计数。",
          3: "前缀和变量。",
          4: "Map 预放 0 → 1。",
          5: "遍历每个元素。",
          6: "累加前缀和。",
          7: "判断补数是否存在。",
          8: "累加补数的出现次数。",
          10: "更新当前前缀和的次数。",
          12: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：进入下标 i 前，seen 恰好是 prefix[0..i] 各值的出现次数；count 是所有已处理右端的合法子数组总数。",
      quizPromptCount: 1,
      ariaLabel: "和为 K 的子数组动画舞台：前缀和哈希桶、当前 prefix 与 count。",
    },
    {
      id: "scene-contrast-prefix-line",
      title: "对照：前缀和折线配对，且含负数时滑窗失效",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "把前缀和画成折线：任意两点的竖直差就是中间子数组的和，固定右端只需找等高差为 k 的左点，对应 O(n²) 暴力枚举。帧里同时用反例 [1,-1,1,-1] 说明含负数时折线不单调、滑动窗口的收缩规则会漏答案，从而解释为什么要用哈希计数。",
      presets: [
        { label: "常规：含负数", value: "3,4,7,2,-3,1,4,2|7", explanation: "折线先升后降再升，配对点多次出现，答案 4。" },
        { label: "边界：五个 0", value: "0,0,0,0,0|0", explanation: "折线是一条水平线，任意两点都等高，答案 C(5,2)=10。" },
        { label: "反直觉：正负交替", value: "1,-1,1,-1|0", explanation: "折线 0→1→0→1→0 来回震荡，滑窗会把中间窗口缩掉，前缀和配对仍得 3。" },
      ],
      inputHint: {
        hint: "输入格式为 nums|k，例如：1,-1,1,-1|0",
        placeholder: "例如：1,-1,1,-1|0",
        example: "1,-1,1,-1|0",
        limits: "nums 1~20 个整数，k 为整数；非法输入返回 ok:false。",
      },
      parseInput: parseLc0560Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "答案从 0 开始。",
          3: "数组长度。",
          4: "枚举左端点。",
          5: "每个左端点重新累加。",
          6: "右端点从 i 开始。",
          7: "累加当前元素。",
          8: "和等于 k 就计数。",
          10: "返回答案。",
        },
        js: {
          2: "答案计数。",
          3: "数组长度。",
          4: "左端点循环。",
          5: "重置区间和。",
          6: "右端点循环。",
          7: "累加元素。",
          8: "判断是否等于 k。",
          9: "命中计数。",
          13: "返回答案。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：固定右端 j 时，任意 i<j 的 prefix 差 prefix[j]-prefix[i] 恰好是 nums[i..j-1] 的和。",
      quizPromptCount: 1,
      ariaLabel: "前缀和折线对照舞台：折线点、配对高亮与滑窗失效说明。",
    },
  ],

  pitfalls: [
    {
      title: "先插入当前前缀和再查找",
      badHtml: "<p>错误做法：seen[prefix]++ 之后再查 seen[prefix-k]。</p>",
      goodHtml: "<p>正确做法：先查 seen[prefix-k]，再把当前 prefix 入表。</p>",
      badCode: "seen.set(prefix, (seen.get(prefix) || 0) + 1);\nif (seen.has(prefix - k)) {\n  count += seen.get(prefix - k); // k=0 时会把自己算进去\n}",
      goodCode: "if (seen.has(prefix - k)) {\n  count += seen.get(prefix - k);\n}\nseen.set(prefix, (seen.get(prefix) || 0) + 1);",
      why: "k=0 时 prefix-k 等于 prefix 本身，先插入会把自己配对成一个长度为 0 的空子数组，每个下标多算一次；先查后插保证起点严格在终点左侧。",
    },
    {
      title: "忘记初始化 seen[0]=1",
      badHtml: "<p>错误做法：seen 初始为空。</p>",
      goodHtml: "<p>正确做法：seen = {0: 1}，表示虚拟起点 -1。</p>",
      badCode: "const seen = new Map();\nlet prefix = 0;",
      goodCode: "const seen = new Map([[0, 1]]);\nlet prefix = 0;",
      why: "从下标 0 开始的子数组没有更早的真实前缀可查，必须靠虚拟的 prefix[-1]=0；否则 [2]、k=2 这类输入会返回 0。",
    },
    {
      title: "用滑动窗口处理含负数的数组",
      badHtml: "<p>错误做法：和大于 k 就缩左边，小于 k 就扩右边。</p>",
      goodHtml: "<p>正确做法：含负数时改用前缀和 + 哈希计数。</p>",
      badCode: "while (right < n) {\n  sum += nums[right];\n  while (sum > k) { sum -= nums[left]; left += 1; } // 负数时 sum 可能越缩越大\n  if (sum === k) count += 1;\n  right += 1;\n}",
      goodCode: "for (const x of nums) {\n  prefix += x;\n  if (seen.has(prefix - k)) count += seen.get(prefix - k);\n  seen.set(prefix, (seen.get(prefix) || 0) + 1);\n}",
      why: "含负数时扩大窗口可能让和变小、缩小窗口可能让和变大，收缩规则的前提不再成立，[1,-1,1,-1] 会被漏数。",
    },
  ],

  interview: [
    {
      question: "为什么 seen 存的是次数而不是下标或布尔值？",
      answer: "同一个前缀和可能出现多次，每次出现都对应一个不同的起点，而每个起点与当前终点都构成一个不同的子数组；存次数才能一次把所有合法子数组都加进答案。",
      followUp: "如果题目要求返回具体子数组而不是个数，结构要怎么改？",
    },
    {
      question: "这道题和两数之和有什么联系？",
      answer: "两数之和找 nums[i]+nums[j]=target，本题找 prefix[j]-prefix[i]=k，也就是 prefix[i] = prefix[j]-k；两者都是“遍历时用哈希表查补数”，只是本题的“数”是前缀和。",
      followUp: "两数之和为什么可以先查后插也可以先插后查，而本题必须后插？",
    },
    {
      question: "如果元素全为正数，有什么更省空间的做法？",
      answer: "全为正数时子数组和随右端单调递增，可以用滑动窗口 O(1) 空间；含负数或 0 时单调性被破坏，只能用前缀和哈希。",
      followUp: "全为非负数时，滑动窗口如何统计“所有”和为 k 的子数组？",
    },
  ],

  quiz: [
    {
      question: "固定右端 j 后，要在哈希表里查找什么？",
      options: ["prefix + k", "prefix - k", "k - j", "当前元素 nums[j]"],
      answerIndex: 1,
      explanation: "子数组和 = prefix[j] - prefix[i] = k，所以需要 prefix[i] = prefix[j] - k。",
    },
    {
      question: "seen 为什么初始化为 {0: 1}？",
      options: ["为了让哈希表非空", "为了统计从下标 0 开始的子数组", "为了处理 k=0 的重复", "为了提高哈希性能"],
      answerIndex: 1,
      explanation: "它代表虚拟起点 -1 的前缀和 0；没有它，第一个元素就构成答案的情况会被漏掉。",
    },
    {
      question: "为什么含负数时不能用普通滑动窗口？",
      options: ["窗口长度会超限", "和不再随窗口扩大单调增加", "哈希表会冲突", "负数不能参与加法"],
      answerIndex: 1,
      explanation: "加入负数可能让和变小，收缩窗口可能让和变大，“和大了就缩”的规则不再正确。",
    },
    {
      question: "[1,-1,1,-1]、k=0 的答案是？",
      options: ["2", "3", "4", "1"],
      answerIndex: 1,
      explanation: "prefix=[0,1,0,1,0]，0 出现 3 次，C(3,2)=3 段子数组：[0,1]、[1,2]、[2,3]。",
    },
  ],

  relatedProblems: [
    { id: "lc0001", reason: "两数之和用哈希查补数，本题用哈希查前缀和补数，是同一思路的数组版升级。" },
    { id: "lc0003", reason: "滑动窗口最擅长无重复/最短覆盖这类单调条件，可与本题“含负数不能用滑窗”形成对照。" },
  ],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
};

export default PROBLEM_DATA;
