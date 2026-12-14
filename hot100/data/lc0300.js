/* ==========================================================================
   lc0300.js — LeetCode Hot 100 内容模块（最长递增子序列）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：O(n²) dp；contrast：贪心 + 二分维护 tails
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0300Input(raw) {
  try {
    let tokens = null;
    if (Array.isArray(raw)) {
      tokens = raw.map((v) => String(v));
    } else if (raw && typeof raw === "object") {
      const arr = raw.nums !== undefined ? raw.nums : raw.array;
      if (!Array.isArray(arr)) {
        return { ok: false, error: "对象输入需要包含 nums 数组，例如：{ nums: [10, 9, 2, 5] }" };
      }
      tokens = arr.map((v) => String(v));
    } else {
      const text = String(raw === null || raw === undefined ? "" : raw).trim();
      if (!text) {
        return { ok: false, error: "请输入整数数组，例如：10,9,2,5,3,7,101,18" };
      }
      if (text.length > 240) {
        return { ok: false, error: "输入过长：为便于动画演示，最多 12 个整数。" };
      }
      const inner = text.replace(/^\[\s*/, "").replace(/\s*\]$/, "");
      if (inner === "") {
        return { ok: false, error: "数组不能为空，请至少输入 1 个整数。" };
      }
      tokens = inner.split(/[,，\s]+/).filter((t) => t !== "");
    }

    if (!Array.isArray(tokens) || tokens.length === 0) {
      return { ok: false, error: "数组不能为空，请至少输入 1 个整数。" };
    }
    if (tokens.length > 12) {
      return { ok: false, error: "为便于动画演示，最多 12 个整数。" };
    }
    const nums = [];
    for (const t of tokens) {
      const clean = String(t).trim();
      if (!/^-?\d+$/.test(clean)) {
        return { ok: false, error: `“${t}” 不是整数，请输入逗号分隔的整数。` };
      }
      const v = Number(clean);
      if (!Number.isSafeInteger(v) || v < -10000 || v > 10000) {
        return { ok: false, error: "每个整数需在 -10000~10000 之间。" };
      }
      nums.push(v);
    }
    return { ok: true, data: { nums } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入逗号分隔的整数，例如：10,9,2,5,3,7,101,18" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def length_of_lis(nums):",
  "    n = len(nums)",
  "    dp = [1] * n",
  "    best = 1",
  "    for i in range(n):",
  "        for j in range(i):",
  "            if nums[j] < nums[i]:",
  "                dp[i] = max(dp[i], dp[j] + 1)",
  "        best = max(best, dp[i])",
  "    return best",
].join("\n");

const JS_TRACE = [
  "function lengthOfLIS(nums) {",
  "  const n = nums.length;",
  "  const dp = new Array(n).fill(1);",
  "  let best = 1;",
  "  for (let i = 0; i < n; i += 1) {",
  "    for (let j = 0; j < i; j += 1) {",
  "      if (nums[j] < nums[i]) {",
  "        dp[i] = Math.max(dp[i], dp[j] + 1);",
  "      }",
  "    }",
  "    best = Math.max(best, dp[i]);",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def lis_patience(nums):",
  "    tails = []",
  "    for x in nums:",
  "        lo, hi = 0, len(tails)",
  "        while lo < hi:",
  "            mid = (lo + hi) // 2",
  "            if tails[mid] < x:",
  "                lo = mid + 1",
  "            else:",
  "                hi = mid",
  "        if lo == len(tails):",
  "            tails.append(x)",
  "        else:",
  "            tails[lo] = x",
  "    return len(tails)",
].join("\n");

const JS_CONTRAST = [
  "function lisPatience(nums) {",
  "  const tails = [];",
  "  for (const x of nums) {",
  "    let lo = 0;",
  "    let hi = tails.length;",
  "    while (lo < hi) {",
  "      const mid = (lo + hi) >> 1;",
  "      if (tails[mid] < x) lo = mid + 1;",
  "      else hi = mid;",
  "    }",
  "    if (lo === tails.length) tails.push(x);",
  "    else tails[lo] = x;",
  "  }",
  "  return tails.length;",
  "}",
].join("\n");

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(nums, dp, i, j, best) {
  return {
    type: "array",
    items: dp.map((v, k) => ({
      value: String(v),
      label: String(k),
      state: k === i ? "active" : k === j ? "swap" : k < i ? "done" : "idle",
    })),
    pointers:
      i >= 0
        ? [{ index: i, name: "i", color: "a" }].concat(j >= 0 ? [{ index: j, name: "j", color: "b" }] : [])
        : [],
    auxRows: [
      { title: "nums", items: nums.map(String) },
      { title: "比较", items: [i >= 0 && j >= 0 ? `nums[${j}]=${nums[j]} < nums[${i}]=${nums[i]}` : "-"] },
      { title: "best", items: [String(best)] },
    ],
  };
}

function tailsVisual(nums, tails, x, lo, hi, done) {
  const len = tails.length;
  const last = Math.max(0, len - 1);
  const rightItems = tails.length
    ? tails.map((v, k) => ({
        value: String(v),
        label: String(k),
        state: k === Math.min(lo, last) ? "active" : k < done ? "done" : "idle",
      }))
    : [{ value: "空", label: "-", state: "idle" }];
  return {
    type: "partition-search",
    leftSeq: nums.map((v, k) => ({
      value: String(v),
      label: String(k),
      state: k === done ? "active" : k < done ? "done" : "idle",
    })),
    rightSeq: rightItems,
    range: { seq: "right", lo: Math.min(lo, last), hi: Math.min(Math.max(hi - 1, 0), last), label: `搜索区间 [${lo}, ${hi})` },
    candidate: { value: String(x), label: `x=${x}`, seq: "right", index: Math.min(lo, last), state: "swap" },
    pointers: [
      { name: "lo", seq: "right", index: Math.min(lo, last), color: "a" },
      { name: "hi", seq: "right", index: Math.min(Math.max(hi - 1, 0), last), color: "b" },
    ],
    formulaText: `tails[mid] < ${x} ? lo = mid + 1 : hi = mid`,
  };
}

/* ------------------------------ trace：O(n²) dp ------------------------------ */

function traceSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const dp = new Array(n).fill(1);
  let best = 1;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  push({
    title: "初始化：每个位置至少是长度 1 的子序列",
    description: `nums=[${nums.join(", ")}]，n=${n}；dp[i] 表示以 i 结尾的最长递增子序列长度，先全部设为 1，best=1。`,
    codeLines: { py: [lineOf(PY_T, "dp = [1] * n")], js: [lineOf(JS_T, "new Array(n).fill(1)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "best", value: "1", changed: true },
    ],
    visual: traceVisual(nums, dp, -1, -1, best),
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `i=${i}：以 nums[${i}]=${nums[i]} 结尾`,
      description: `当前 dp[${i}]=${dp[i]}；向左看所有 j<${i}，只有 nums[j] < ${nums[i]} 才能把 ${nums[i]} 接在 j 的序列后面。`,
      codeLines: { py: [lineOf(PY_T, "for i in range")], js: [lineOf(JS_T, "for (let i = 0")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
      ],
      visual: traceVisual(nums, dp, i, -1, best),
    });

    for (let j = 0; j < i; j += 1) {
      if (nums[j] < nums[i]) {
        const before = dp[i];
        const candidate = dp[j] + 1;
        if (candidate > dp[i]) dp[i] = candidate;
        const frame = {
          title: `j=${j}：${nums[j]} < ${nums[i]}，候选 ${candidate}`,
          description:
            candidate > before
              ? `nums[${j}]=${nums[j]} 小于 nums[${i}]=${nums[i]}，可以接上，dp[${i}] 从 ${before} 更新为 ${dp[i]}。`
              : `nums[${j}]=${nums[j]} 可以接上，但候选 ${candidate} 不大于当前 dp[${i}]=${before}，保持不变。`,
          codeLines: { py: [lineOf(PY_T, "dp[i] = max")], js: [lineOf(JS_T, "dp[i] = Math.max")] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "dp[j]", value: String(dp[j]), changed: false },
            { name: "dp[i]", value: String(dp[i]), changed: candidate > before },
          ],
          visual: traceVisual(nums, dp, i, j, best),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `j=${j}、i=${i} 时，为什么 dp[${i}] 可以是 dp[${j}]+1？`,
            options: [
              `nums[${j}]=${nums[j]} < nums[${i}]=${nums[i]}，能接在后面`,
              `因为 j 一定等于 i-1`,
              `因为 dp[j] 永远是 1`,
            ],
            answerIndex: 0,
            explanation: `以 j 结尾的递增子序列末尾是 ${nums[j]}，严格小于 ${nums[i]}，接上 nums[${i}] 仍然递增，长度增加 1。`,
          };
          quizDone = true;
        }
        push(frame);
      } else {
        push({
          title: `j=${j}：${nums[j]} >= ${nums[i]}，不能接`,
          description: `nums[${j}]=${nums[j]} 不小于 nums[${i}]=${nums[i]}，接上会破坏严格递增，所以跳过这个 j，dp[${i}] 不受影响。`,
          codeLines: { py: [lineOf(PY_T, "if nums[j] < nums[i]")], js: [lineOf(JS_T, "if (nums[j] < nums[i])")] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "比较", value: `${nums[j]} >= ${nums[i]}`, changed: true },
          ],
          visual: traceVisual(nums, dp, i, j, best),
        });
      }
    }

    best = Math.max(best, dp[i]);
    push({
      title: `i=${i} 完成：dp[${i}]=${dp[i]}，best=${best}`,
      description: `以 ${nums[i]} 结尾的最长长度确定为 ${dp[i]}，全局答案更新为 ${best}；之后不会再修改 dp[${i}]。`,
      codeLines: { py: [lineOf(PY_T, "best = max")], js: [lineOf(JS_T, "best = Math.max")] },
      variables: [
        { name: `dp[${i}]`, value: String(dp[i]), changed: true },
        { name: "best", value: String(best), changed: true },
      ],
      visual: traceVisual(nums, dp, i, -1, best),
    });
  }

  push({
    title: `结束：返回 ${best}`,
    description: `best=${best} 是所有 dp 值的最大者；dp=[${dp.join(", ")}]，对应每个结尾位置的最长递增长度。`,
    codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "dp", value: dp.join(","), changed: false },
    ],
    visual: traceVisual(nums, dp, -1, -1, best),
  });

  const closers = [
    {
      title: "为什么答案不是 dp[n-1]",
      description: `最长递增子序列不一定以最后一个元素结尾，例如 nums=[${nums.join(",")}] 中 dp 的最大值是 ${best}，而 dp[${n - 1}]=${dp[n - 1]}；所以必须维护全局 best。`,
      py: "best = max",
      js: "best = Math.max",
    },
    {
      title: "严格递增的含义",
      description: "比较用 nums[j] < nums[i] 而不是 <=；相等元素不能接在一起，例如 [7,7] 的答案是 1 而不是 2。",
      py: "if nums[j] < nums[i]",
      js: "if (nums[j] < nums[i])",
    },
    {
      title: "不变量",
      description: `外层到 i 时，dp[0..i] 都已经是以各自位置结尾的最优长度；每个 dp[i] 只需要读取更小的 j，因此不会被后续修改影响。`,
      py: "for j in range(i)",
      js: "for (let j = 0",
    },
    {
      title: "复杂度",
      description: `两层循环共 ${(n * (n - 1)) / 2} 对 (i, j)，时间 O(n²)；dp 数组占 ${n} 格，空间 O(n)，没有递归栈。`,
      py: "return best",
      js: "return best",
    },
    {
      title: "边界：单元素",
      description: `n=1 时内层不执行，dp[0]=best=1，直接返回 1；空数组按题意不存在，本页的 parseInput 会把它当作非法输入。`,
      py: "dp = [1] * n",
      js: "new Array(n).fill(1)",
    },
    {
      title: "如何还原序列",
      description: "记录 prev[i]=j（更新的来源），最后从 best 对应的下标不断向前跳，最多跳 best 步，就能得到一条最长递增子序列；例如 best=4 时跳 4 次，得到 4 个元素。本题只问长度，所以不需要 prev。",
      py: "dp[i] = max",
      js: "dp[i] = Math.max",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(best), changed: false }],
      visual: traceVisual(nums, dp, -1, -1, best),
    });
  }
  let k = 0;
  while (steps.length < 15) {
    push({
      title: `逐项复核：dp[${k}] = ${dp[k]}`,
      description: `下标 ${k} 的 nums 值为 ${nums[k]}，以它结尾的最长递增长度是 ${dp[k]}；短输入帧数不足，用真实 dp 值补足展示。`,
      codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
      variables: [{ name: `dp[${k}]`, value: String(dp[k]), changed: true }],
      visual: traceVisual(nums, dp, Math.min(k, n - 1), -1, best),
    });
    k = (k + 1) % n;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `n=${n} 时，答案 best 至少是多少？`,
      options: ["1", "0", String(n)],
      answerIndex: 0,
      explanation: "每个元素自身就是长度 1 的递增子序列，所以单元素或全相等数组的答案都是 1。",
    };
  }

  return steps;
}

/* ------------------------------ contrast：贪心 + 二分 tails ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const tails = [];
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  push({
    title: "初始化：tails 为空",
    description: `tails[k] 表示“长度为 k+1 的递增子序列”能取到的最小结尾值；tails 越长，说明已找到的答案越大，初始长度为 0。`,
    codeLines: { py: [lineOf(PY_C, "tails = []")], js: [lineOf(JS_C, "const tails = []")] },
    variables: [{ name: "tails 长度", value: "0", changed: true }],
    visual: tailsVisual(nums, tails, nums[0], 0, 0, 0),
  });

  for (let k = 0; k < nums.length; k += 1) {
    const x = nums[k];
    push({
      title: `x=${x}：在 tails 中找第一个 >= ${x} 的位置`,
      description: `当前 tails=[${tails.join(", ")}]；二分查找下界 lower_bound：如果 tails[mid] < ${x}，答案一定在右半，否则在左半。`,
      codeLines: { py: [lineOf(PY_C, "for x in nums")], js: [lineOf(JS_C, "for (const x of nums)")] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "tails", value: `[${tails.join(",")}]`, changed: false },
      ],
      visual: tailsVisual(nums, tails, x, 0, tails.length, k),
    });

    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const less = tails[mid] < x;
      if (less) lo = mid + 1;
      else hi = mid;
      push({
        title: `mid=${mid}：tails[${mid}]=${tails[mid]} ${less ? "<" : ">="} ${x}`,
        description: less
          ? `tails[${mid}]=${tails[mid]} 小于 ${x}，长度 ${mid + 1} 的结尾还能更小，答案在右侧，lo 变为 ${lo}。`
          : `tails[${mid}]=${tails[mid]} 不小于 ${x}，用 ${x} 替换它可以让同长度的结尾更小，答案在左侧，hi 变为 ${hi}。`,
        codeLines: {
          py: [lineOf(PY_C, less ? "lo = mid + 1" : "hi = mid")],
          js: [lineOf(JS_C, less ? "lo = mid + 1" : "else hi = mid")],
        },
        variables: [
          { name: "mid", value: String(mid), changed: true },
          { name: "lo", value: String(lo), changed: true },
          { name: "hi", value: String(hi), changed: true },
        ],
        visual: tailsVisual(nums, tails, x, lo, hi, k),
      });
    }

    if (lo === tails.length) {
      tails.push(x);
      const frame = {
        title: `追加：tails[${lo}]=${x}，长度变为 ${tails.length}`,
        description: `没有 tails 元素 >= ${x}，说明 ${x} 比所有结尾都大，可以延长最长递增子序列，直接追加，答案至少为 ${tails.length}。`,
        codeLines: { py: [lineOf(PY_C, "tails.append(x)")], js: [lineOf(JS_C, "tails.push(x)")] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "tails 长度", value: String(tails.length), changed: true },
        ],
        visual: tailsVisual(nums, tails, x, lo, lo, k + 1),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `x=${x} 为什么可以追加到 tails？`,
          options: [
            "它比所有 tails 元素都大，能延长答案",
            "它是最小的元素",
            "tails 必须保持降序",
          ],
          answerIndex: 0,
          explanation: `lower_bound 返回 ${lo}=tails 长度，说明没有元素 >= ${x}，${x} 可以接在最长序列后面，长度加 1。`,
        };
        quizDone = true;
      }
      push(frame);
    } else {
      const old = tails[lo];
      tails[lo] = x;
      const frame = {
        title: `替换：tails[${lo}] ${old} → ${x}`,
        description: `用 ${x} 替换 ${old}：长度 ${lo + 1} 的递增子序列结尾从 ${old} 降到 ${x}，更小的结尾更容易被后续元素延长，长度不变。`,
        codeLines: { py: [lineOf(PY_C, "tails[lo] = x")], js: [lineOf(JS_C, "tails[lo] = x")] },
        variables: [
          { name: "lo", value: String(lo), changed: true },
          { name: "tails", value: `[${tails.join(",")}]`, changed: true },
        ],
        visual: tailsVisual(nums, tails, x, lo, lo, k + 1),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `为什么要用 ${x} 替换 tails[${lo}]=${old}？`,
          options: [
            "更小的结尾更容易被后续元素延长",
            "为了保持 tails 递减",
            "因为 old 已经不在数组里",
          ],
          answerIndex: 0,
          explanation: "同长度下结尾越小，后面能接的元素越多；替换不会改变长度，只会让状态更优。",
        };
        quizDone = true;
      }
      push(frame);
    }
  }

  push({
    title: `结束：tails=[${tails.join(", ")}]，答案 ${tails.length}`,
    description: `tails 的长度 ${tails.length} 就是最长递增子序列长度；注意 tails 本身不一定是原数组中的子序列，它只是每个长度对应的最小结尾值。`,
    codeLines: { py: [lineOf(PY_C, "return len(tails)")], js: [lineOf(JS_C, "return tails.length")] },
    variables: [
      { name: "答案", value: String(tails.length), changed: true },
      { name: "tails", value: tails.join(","), changed: false },
    ],
    visual: tailsVisual(nums, tails, nums[nums.length - 1], tails.length, tails.length, nums.length),
  });

  const padNotes = [
    {
      title: "为什么 tails 长度就是答案",
      description: `长度为 L 的递增子序列存在，当且仅当 tails 至少有 L 项；当前 tails 长度为 ${tails.length}，每次追加都对应一个真实长度，替换只降低结尾不改变长度。`,
    },
    {
      title: "tails 不是 LIS 本身",
      description: `例如 nums=[${nums.join(",")}] 的 tails 是 [${tails.join(",")}]；它可能由不同位置的元素拼成，所以不能直接当作答案序列输出。`,
    },
    {
      title: "二分下界",
      description: `查找第一个 >= x 的位置，等于用 x 覆盖同等长度里最差的结尾；若不存在则追加，整个过程每个元素只处理一次，共 ${nums.length} 个元素。`,
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_C, "return len(tails)")], js: [lineOf(JS_C, "return tails.length")] },
      variables: [{ name: "tails 长度", value: String(tails.length), changed: false }],
      visual: tailsVisual(nums, tails, nums[0], 0, tails.length, nums.length),
    });
  }
  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充核对：tails[${idx}] = ${tails[idx]}`,
      description: `下标 ${idx} 的最小结尾值是 ${tails[idx]}；短输入时二分次数少，用真实 tails 值补足帧数。`,
      codeLines: { py: [lineOf(PY_C, "return len(tails)")], js: [lineOf(JS_C, "return tails.length")] },
      variables: [{ name: `tails[${idx}]`, value: String(tails[idx]), changed: true }],
      visual: tailsVisual(nums, tails, tails[idx], idx, idx + 1, nums.length),
    });
    idx = (idx + 1) % tails.length;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `tails 长度为 ${tails.length} 时，答案是多少？`,
      options: [String(tails.length), "0", String(nums.length)],
      answerIndex: 0,
      explanation: "tails 的每个槽位对应一个合法长度，最终长度就是最长递增子序列长度。",
    };
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="LIS dp 来源">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [10,9,2,5,3,7,101,18]，dp[i] 以 i 结尾</text>
  <g data-hotspot="hs-dp5">
    <rect x="250" y="70" width="220" height="54" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="360" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=5，nums[5]=7，dp[5]=3</text>
    <text x="360" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">来源 j=4：dp[4]+1 = 3</text>
  </g>
  <g data-hotspot="hs-sources">
    <rect x="60" y="148" width="640" height="64" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="172" text-anchor="middle" font-size="13" fill="var(--text-primary)">j=2（nums=2）、j=3（nums=5）、j=4（nums=3）都小于 7</text>
    <text x="380" y="194" text-anchor="middle" font-size="11" fill="var(--text-secondary)">候选分别是 2、3、3，取最大得到 dp[5]=3</text>
  </g>
  <g data-hotspot="hs-reject">
    <rect x="60" y="232" width="640" height="52" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">j=0（10）、j=1（9）大于 7：不能接，保持原值</text>
    <text x="380" y="273" text-anchor="middle" font-size="11" fill="var(--text-secondary)">严格递增要求 nums[j] &lt; nums[i]，相等也不行</text>
  </g>
  <g data-hotspot="hs-best">
    <rect x="60" y="306" width="640" height="26" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-primary)">全局 best = max(dp) = 4，不一定在最后一个位置</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="O(n²) 与 tails 对比">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">两种视角：dp 表 vs tails 数组</text>
  <g data-hotspot="hs-dp-table">
    <rect x="50" y="70" width="320" height="120" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp：每个位置一个答案</text>
    <text x="210" y="122" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp = [1,1,1,2,2,3,4,4]</text>
    <text x="210" y="146" text-anchor="middle" font-size="11" fill="var(--text-secondary)">时间 O(n²)，可还原具体序列</text>
    <text x="210" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">空间 O(n)</text>
  </g>
  <g data-hotspot="hs-tails">
    <rect x="390" y="70" width="320" height="120" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">tails：每个长度一个最小结尾</text>
    <text x="550" y="122" text-anchor="middle" font-size="11" fill="var(--text-secondary)">tails = [2,3,7,18]</text>
    <text x="550" y="146" text-anchor="middle" font-size="11" fill="var(--text-secondary)">时间 O(n log n)，长度即答案</text>
    <text x="550" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不能直接还原序列</text>
  </g>
  <g data-hotspot="hs-same-answer">
    <rect x="50" y="216" width="660" height="50" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="238" text-anchor="middle" font-size="13" fill="var(--text-primary)">两种方法答案都是 4，因为 tails 的长度等于最优长度</text>
    <text x="380" y="256" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp 显式枚举所有结尾，tails 只保留每个长度的最优结尾</text>
  </g>
  <g data-hotspot="hs-tradeoff">
    <rect x="50" y="286" width="660" height="46" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="307" text-anchor="middle" font-size="12" fill="var(--text-primary)">要长度选 tails；要序列或方案数，dp + prev 更直接</text>
    <text x="380" y="324" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=2500 时 O(n²) 仍可接受，n 很大时 tails 更稳</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="tails 二分查找">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">x = 3，在 tails = [2,5,7,101] 中找第一个 >= 3</text>
  <g data-hotspot="hs-tails-row">
    <rect x="90" y="70" width="130" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="155" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">tails[0]=2</text>
    <text x="155" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">&lt; 3，去右半</text>
    <rect x="240" y="70" width="130" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="305" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">tails[1]=5</text>
    <text x="305" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">&gt;= 3，去左半</text>
    <rect x="390" y="70" width="130" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="455" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">tails[2]=7</text>
    <text x="455" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">暂不看</text>
    <rect x="540" y="70" width="130" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="605" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">tails[3]=101</text>
    <text x="605" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">暂不看</text>
  </g>
  <g data-hotspot="hs-mid1">
    <rect x="90" y="150" width="580" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一次 mid = 1：tails[1]=5 >= 3 → hi = 1</text>
  </g>
  <g data-hotspot="hs-mid2">
    <rect x="90" y="214" width="580" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="242" text-anchor="middle" font-size="13" fill="var(--text-primary)">第二次 mid = 0：tails[0]=2 &lt; 3 → lo = 1</text>
  </g>
  <g data-hotspot="hs-result">
    <rect x="90" y="278" width="580" height="46" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="299" text-anchor="middle" font-size="13" fill="var(--text-primary)">lo = hi = 1：用 3 替换 tails[1]=5</text>
    <text x="380" y="317" text-anchor="middle" font-size="11" fill="var(--text-secondary)">长度 2 的结尾从 5 降到 3，更容易延长</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="追加与替换">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">tails 的两种操作：追加延长，替换降尾</text>
  <g data-hotspot="hs-append">
    <rect x="50" y="70" width="320" height="100" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">追加：x 比所有 tails 都大</text>
    <text x="210" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2,3] 遇到 7 → [2,3,7]</text>
    <text x="210" y="144" text-anchor="middle" font-size="11" fill="var(--text-secondary)">长度 +1，答案至少变大 1</text>
  </g>
  <g data-hotspot="hs-replace">
    <rect x="390" y="70" width="320" height="100" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">替换：找到第一个 >= x</text>
    <text x="550" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2,5,7] 遇到 3 → [2,3,7]</text>
    <text x="550" y="144" text-anchor="middle" font-size="11" fill="var(--text-secondary)">长度不变，结尾更小</text>
  </g>
  <g data-hotspot="hs-why-min">
    <rect x="50" y="192" width="660" height="52" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="215" text-anchor="middle" font-size="13" fill="var(--text-primary)">同长度下结尾越小，后面能接的元素越多，状态越优</text>
    <text x="380" y="234" text-anchor="middle" font-size="11" fill="var(--text-secondary)">这就是贪心选择的正确性依据：只保留“最宽松”的结尾</text>
  </g>
  <g data-hotspot="hs-not-subseq">
    <rect x="50" y="266" width="660" height="52" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="289" text-anchor="middle" font-size="13" fill="var(--text-primary)">注意：tails 里的元素可能来自不同位置，不能直接当子序列输出</text>
    <text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">要输出序列需额外记录 prev 或每个 tails 槽位的历史</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0300",
  number: 300,
  title: "最长递增子序列",
  difficulty: "中等",
  categoryId: "dp",
  order: 87,
  oneLiner: "dp[i] 表示以 i 结尾的最长递增长度，向前找更小的 j 取 dp[j]+1 最大值。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定整数数组 nums，找出最长严格递增子序列（LIS）的长度。子序列不要求连续，但元素相对顺序不能改变；严格递增意味着相等元素不能相邻，例如 [7,7] 的答案是 1。</p><p>例如 nums=[10,9,2,5,3,7,101,18]，最长可以取 2,3,7,101 或 2,3,7,18，长度都是 4；nums=[0,1,0,3,2,3] 的答案是 4（0,1,2,3）。题目只问长度，不要求输出具体序列，这让我们可以选择更轻量的状态。</p>",
    examples: [
      {
        input: "nums = [10,9,2,5,3,7,101,18]",
        output: "4",
        explanation: "2,3,7,101 或 2,3,7,18 都是最长递增子序列，dp 最大值为 4。",
      },
      {
        input: "nums = [0,1,0,3,2,3]",
        output: "4",
        explanation: "0,1,2,3 长度为 4；中间重复的 0 不会让答案变长。",
      },
      {
        input: "nums = [7,7,7,7]",
        output: "1",
        explanation: "严格递增不允许相等，所有 dp 都是 1，答案是 1。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 2500：O(n²) 的 2500² 约 625 万次比较可以接受；本页为动画限制最多 12 个元素。",
      "-10^4 <= nums[i] <= 10^4：可能为负数，比较只看大小关系，不影响算法。",
      "子序列不连续：不能滑动窗口，必须考虑“接在哪个 j 后面”。",
      "严格递增：比较用 < 而不是 <=，相等元素会互相排斥。",
      "只求长度：不需要记录方案，但若需要序列可加 prev 指针。",
    ],
    terms: [
      "子序列：按下标递增选出若干元素，不要求相邻。",
      "dp[i]：以 nums[i] 结尾的最长递增子序列长度。",
      "tails[k]：长度为 k+1 的递增子序列能取到的最小结尾值。",
      "lower_bound：第一个 >= x 的位置，二分查找的目标。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问“最长递增”且元素不连续，先想以 i 结尾的状态；暴力枚举所有子序列是指数级，必须用 dp 去重。",
    "第 2 层 · 不变量（invariant）：dp[i] 只依赖 j<i 且 nums[j]<nums[i] 的位置；算到 i 时所有更小的 j 都已经最优。",
    "第 3 层 · 结构（structure）：O(n²) 用 dp 数组；若只要长度，可用 tails 数组 + 二分下界，把每个元素降到 O(log n)。",
  ],

  analogyHtml:
    "<p>生活类比：你在整理一排不同高度的积木，想从中按原顺序挑出越来越高的一摞。每拿到一块新积木，你会回头看前面所有比它矮的积木：如果某摞的最高点比它矮，就能把它接上去，长度加一。为了让答案最长，你在每个位置只记录“以它结尾能搭多高”，最后取所有位置的最大值。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子序列</div><div class=\"compare-body\"><ul><li>每个元素选或不选，检查是否递增，共 2^n 种。</li><li>n=20 就超过百万，n=2500 完全不可行。</li><li>大量子序列共享相同前缀，却重复检查。</li></ul><div class=\"compare-highlight\">冗余来源：同一结尾位置的最优长度被反复计算。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：dp 或 tails</div><div class=\"compare-body\"><ul><li>dp：O(n²)，能还原序列，思路直接。</li><li>tails：O(n log n)，只求长度时最快。</li><li>两者答案一致，tails 的长度等于 dp 最大值。</li></ul><div class=\"compare-highlight\">优化依据：每个长度只需要保留最小结尾。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示以 nums[i] 结尾的最长递增子序列长度，初始为 1。</p><p>转移：dp[i] = max(dp[i], dp[j] + 1)，对所有 j&lt;i 且 nums[j]&lt;nums[i]。</p><p>为什么正确：以 i 结尾的任一递增子序列，去掉最后的 nums[i] 后必然以某个 j 结尾且整体递增；反过来，把 nums[i] 接在 j 的最优序列后面仍然递增。枚举所有合法 j 取最大，既不遗漏也不会重复。tails 版本则把“同长度”的序列压缩成最小结尾，二分找到第一个可替换的位置。</p>",

  proofHtml:
    "<p>初始化：每个元素单独成序列，dp[i]=1，best=1。</p><p>保持：假设 dp[0..i-1] 已经最优。对 i，任何以它结尾的序列前驱是某个 j<i 且 nums[j]<nums[i]，其长度为 dp[j]+1；取最大即为 dp[i]。若存在更长的前驱，那个 dp[j] 会更大，与归纳矛盾。</p><p>终止：遍历完所有 i 后，best 是所有 dp 的最大值，也就是全局最长长度。</p><p>tails 版本：追加只在 x 大于所有结尾时发生，长度必然增加；替换保持长度且让结尾更小，不会破坏“每个长度存在合法序列”的事实，最终长度即答案。</p>",

  walkthroughHtml:
    "<ol><li>nums=[10,9,2,5,3,7,101,18]，dp=[1,1,1,1,1,1,1,1]。</li><li>i=1（9）：j=0 的 10 不小于 9，dp[1]=1。</li><li>i=2（2）：前面的 10、9 都更大，dp[2]=1。</li><li>i=3（5）：j=2 的 2&lt;5，dp[3]=2。</li><li>i=4（3）：j=2 的 2&lt;3，dp[4]=2。</li><li>i=5（7）：j=2 得 2，j=3 得 3，j=4 得 3，dp[5]=3。</li><li>i=6（101）：j=5 的 dp=3，得 4，dp[6]=4。</li><li>i=7（18）：j=5 得 4，j=6 的 101 更大不能接，dp[7]=4；最终 best=4。</li></ol>",

  complexity: {
    time: "O(n²)（dp） / O(n log n)（tails）",
    space: "O(n)",
    best: "O(n log n)：tails 版本每个元素一次二分。",
    worst: "O(n²)：dp 版本内层要扫完所有 j。",
    amortized: "每个元素均摊一次二分，约 log n 次比较。",
    reason: "dp 版本两层循环；tails 版本每个元素一次 lower_bound。空间来自 dp 数组或 tails 数组，均为 O(n)。",
    prerequisites: ["线性 DP", "二分查找下界", "贪心替换"],
    signals: ["最长递增", "子序列不连续", "dp[i] 以 i 结尾", "tails 数组"],
  },

  figures: [
    {
      id: "fig-dp-source",
      title: "dp[i] 的来源与两种视角",
      instruction: "切换“来源箭头 / dp 与 tails”两个视角，点击热点查看 i=5 的候选与两种算法的时间差异。",
      caption: "dp 枚举所有前驱；tails 只保留每个长度的最小结尾。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-source",
          label: "dp：i=5 的来源",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-dp5",
              title: "dp[5]=3",
              detail: "i=5 的元素是 7，它能接在 2、5、3 后面，其中 j=3 与 j=4 的 dp 都是 2，加一得到 3；最终 dp[5]=3，表示以 7 结尾的最长递增长度。它不一定是全局最长，但一定以 7 收尾。",
            },
            {
              id: "hs-sources",
              title: "合法前驱",
              detail: "只有 nums[j] 严格小于 7 的 j 才能接上：j=2、3、4 满足，候选分别是 dp[2]+1=2、dp[3]+1=3、dp[4]+1=3，取最大得到 3；候选值越大说明前面的序列越长，与数值本身大小无关。",
            },
            {
              id: "hs-reject",
              title: "被拒绝的前驱",
              detail: "j=0 的 10 与 j=1 的 9 都大于 7，接上会变成递减；即使它们的 dp 更大也不能用，这说明 dp 值大不代表能接，必须同时满足数值更小。",
            },
            {
              id: "hs-best",
              title: "全局 best",
              detail: "答案不是 dp[n-1]：本例如 dp[7]=4，恰好等于 best，但一般最后一个元素可能很小，所以每轮都要用 best = max(best, dp[i]) 更新，最后返回 best；例如 [1,2,3,0] 的答案在中间。",
            },
          ],
          beforeAfter: {
            beforeLabel: "O(n²)：枚举所有前驱",
            afterLabel: "O(n log n)：tails + 二分",
            sliderLabel: "拖动滑杆对比两种算法",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"平方 dp\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp：每个 i 都向左看全部 j</text><rect x=\"70\" y=\"92\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"380\" y=\"123\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=0..7，共 28 对 (i,j) 比较</text><rect x=\"70\" y=\"164\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"195\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">每对做一次 &lt; 比较，可记录 prev 还原序列</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">n=2500 时约 312 万对，仍在可接受范围</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"tails 二分\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">tails：每个元素一次二分</text><rect x=\"70\" y=\"92\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"123\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">8 个元素，每个约 2 次 mid 比较</text><rect x=\"70\" y=\"164\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\"/><text x=\"380\" y=\"195\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">tails 最终 [2,3,7,18]，长度 4 即答案</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">n 很大时 O(n log n) 明显更快，但无法直接还原序列</text></svg>",
          },
        },
        {
          id: "mode-compare",
          label: "dp 表 vs tails",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-dp-table",
              title: "dp 表",
              detail: "dp 保存每个位置作为结尾的最优长度，信息完整，可以通过 prev 还原具体序列；代价是每个 i 都要扫描全部前驱，时间 O(n²)。",
            },
            {
              id: "hs-tails",
              title: "tails 数组",
              detail: "tails 只保存每个长度对应的最小结尾，长度即答案；它丢掉了位置信息，所以无法直接输出序列，但每个元素只需一次二分。",
            },
            {
              id: "hs-same-answer",
              title: "答案一致",
              detail: "两种方法都得到 4：tails 的每一项都对应某个长度的合法序列，而 dp 的最大值也是 4，二者从不同角度刻画同一个最优值。",
            },
            {
              id: "hs-tradeoff",
              title: "取舍",
              detail: "只要长度时 tails 更快；需要序列、方案数或带权 LIS 时，dp + prev 更灵活。面试里通常两种都要会写，并能说明 n=2500 时 O(n²) 也够用。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-tails-binary",
      title: "tails 的二分与两种操作",
      instruction: "切换“二分查找 / 追加与替换”两个视角，点击热点查看 mid 每次如何缩小范围。",
      caption: "lower_bound 找到第一个 >= x 的位置：存在则替换，不存在则追加。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-binary",
          label: "二分：x=3",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-tails-row",
              title: "tails = [2,5,7,101]",
              detail: "tails 每一格代表对应长度下的最小结尾：长度 1 最小是 2，长度 2 最小是 5，长度 3 是 7，长度 4 是 101；数组本身保持严格递增，所以可以直接二分。",
            },
            {
              id: "hs-mid1",
              title: "mid=1",
              detail: "lo=0、hi=4，mid=1，tails[1]=5 不小于 3，说明答案不可能在 mid 右边，于是 hi=1；搜索范围从 4 格缩到 1 格，减少了一半以上，这正是二分能到 O(log n) 的原因。",
            },
            {
              id: "hs-mid2",
              title: "mid=0",
              detail: "lo=0、hi=1，mid=0，tails[0]=2 小于 3，说明 0 号位置不满足下界，lo=1；此时 lo=hi=1，循环结束，二分最多比较 3 次就锁定位置。最终下界指向第一个不小于目标值的位置，用它替换可以让同长度的结尾尽量小。",
            },
            {
              id: "hs-result",
              title: "结果 lo=1",
              detail: "下界是 1，用 3 替换 tails[1]=5；长度 2 的结尾从 5 降到 3，答案长度不变，但状态更优，后续元素 4 或 6 就更容易接上，这就是贪心替换的收益。",
            },
          ],
        },
        {
          id: "mode-ops",
          label: "追加 vs 替换",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-append",
              title: "追加",
              detail: "当 x 比所有 tails 元素都大时，下界等于长度，直接追加；这表示找到了更长的递增子序列，答案增加 1，历史长度全部保留。",
            },
            {
              id: "hs-replace",
              title: "替换",
              detail: "当存在 tails[k] >= x 时，替换第一个这样的位置；长度 k+1 的序列结尾变小，不会影响其他长度，也不会让答案变小，最终长度保持不变。",
            },
            {
              id: "hs-why-min",
              title: "为什么保留最小结尾",
              detail: "结尾越小，能接上的后续元素越多；所以同一长度只保留最小结尾不会丢解，这就是贪心选择成立的交换论证。",
            },
            {
              id: "hs-not-subseq",
              title: "常见误解",
              detail: "tails 可能由不同位置的元素拼成，例如 [2,3,7,18] 恰好是子序列，但一般情况下不是；要输出序列必须另存每个槽位的历史或 prev。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "主解法：O(n²) 线性 dp",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示最长递增子序列的经典 dp：dp[i] 以 i 结尾，内层枚举 j<i，只有 nums[j] 严格小于 nums[i] 才用 dp[j]+1 更新，每轮再用 best 记录全局最大。每帧显示 dp 行、i/j 指针、nums 辅助行与当前比较，最后返回 best。对照场景用 tails 把时间降到 O(n log n)。",
      presets: [
        { label: "常规：8 个元素", value: "10,9,2,5,3,7,101,18", explanation: "答案 4，来源箭头多次更新 dp[5]、dp[6]。" },
        { label: "边界：单元素", value: "7", explanation: "n=1，内层不执行，答案 1。" },
        { label: "反直觉：全相等", value: "2,2,2", explanation: "严格递增不允许相等，答案仍是 1。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，也支持 [..] 或数组，例如：10,9,2,5,3,7,101,18",
        placeholder: "例如：10,9,2,5,3,7,101,18",
        example: "10,9,2,5,3,7,101,18",
        limits: "1~12 个整数，每个 -10000~10000；空数组、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0300Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "n 为数组长度。",
          3: "每个位置至少是 1。",
          4: "全局答案。",
          5: "枚举结尾 i。",
          6: "枚举前驱 j。",
          7: "严格递增才可接。",
          8: "取更长的候选。",
          9: "更新全局答案。",
          10: "返回最长长度。",
        },
        js: {
          2: "长度。",
          3: "dp 初始化为 1。",
          4: "best 初始 1。",
          5: "外层 i。",
          6: "内层 j。",
          7: "严格小于。",
          8: "候选与当前取最大。",
          11: "每轮更新 best。",
          13: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：外层到 i 时，dp[0..i] 都是以各自位置结尾的最优长度，best 是其中最大值。",
      quizPromptCount: 1,
      ariaLabel: "最长递增子序列动画舞台：dp 行、i/j 指针、nums 辅助行与 best。",
    },
    {
      id: "scene-contrast-tails",
      title: "对照：贪心 + 二分 tails",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "把每个元素 x 插入 tails：二分找第一个 >= x 的位置，存在则替换，不存在则追加。上方 nums 扫描条、下方 tails 序列与搜索区间同步高亮，每帧显示 lo/hi/mid 与公式。与 trace 相比，本场景不保留每个位置的 dp，只保留每个长度的最小结尾，因此是 O(n log n)。",
      presets: [
        { label: "常规：8 个元素", value: "10,9,2,5,3,7,101,18", explanation: "tails 最终 [2,3,7,18]，长度 4。" },
        { label: "边界：单元素", value: "7", explanation: "空 tails 直接追加，长度 1。" },
        { label: "反直觉：全相等", value: "2,2,2", explanation: "每次都用 2 替换 tails[0]，长度始终 1。" },
      ],
      inputHint: {
        hint: "与主场景相同的数组格式。",
        placeholder: "例如：0,1,0,3,2,3",
        example: "0,1,0,3,2,3",
        limits: "1~12 个整数，每个 -10000~10000；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0300Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "tails 初始为空。",
          3: "逐个处理元素。",
          4: "二分区间 [lo, hi)。",
          5: "直到区间为空。",
          6: "取中点。",
          7: "中点太小则去右半。",
          8: "左边界右移。",
          10: "否则右边界左移。",
          11: "下界等于长度。",
          12: "追加，长度加一。",
          14: "否则替换。",
          15: "返回长度。",
        },
        js: {
          2: "tails 数组。",
          3: "遍历每个 x。",
          4: "lo 起点。",
          5: "hi 起点。",
          6: "二分循环。",
          7: "中点。",
          8: "太小去右半。",
          9: "否则去左半。",
          11: "末尾则追加。",
          12: "否则替换。",
          14: "返回长度。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：tails 严格递增，且 tails[k] 是所有长度为 k+1 的递增子序列中最小的结尾。",
      quizPromptCount: 1,
      ariaLabel: "tails 动画舞台：nums 扫描行、tails 序列、二分区间、lo/hi 指针与公式条。",
    },
  ],

  pitfalls: [
    {
      title: "用 <= 比较",
      badHtml: "<p>错误做法：nums[j] &lt;= nums[i] 也允许接上。</p>",
      goodHtml: "<p>正确做法：严格小于才接。</p>",
      badCode: "if (nums[j] <= nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);",
      goodCode: "if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);",
      why: "题目要求严格递增；[7,7] 用 <= 会得到 2，正确答案是 1。相等元素不能相邻。",
    },
    {
      title: "返回 dp[n-1]",
      badHtml: "<p>错误做法：直接返回最后一个位置的 dp。</p>",
      goodHtml: "<p>正确做法：返回所有 dp 的最大值。</p>",
      badCode: "return dp[n - 1];",
      goodCode: "return best;",
      why: "最长子序列不一定以最后一个元素结尾，例如 [1,2,3,0] 的 dp 是 [1,2,3,1]，答案 3 在中间。",
    },
    {
      title: "把 tails 当答案序列",
      badHtml: "<p>错误做法：直接输出 tails 作为 LIS。</p>",
      goodHtml: "<p>正确做法：只用 tails 求长度，序列另存 prev。</p>",
      badCode: "return tails;",
      goodCode: "return tails.length; // 序列需额外记录来源",
      why: "tails 的每个槽位可能被后面的元素替换，拼起来不一定对应原数组中的子序列；它只保证长度正确。",
    },
  ],

  interview: [
    {
      question: "tails 算法为什么正确？",
      answer: "tails[k] 是长度 k+1 的递增子序列的最小结尾。用 x 替换第一个 >= x 的槽位，不改变长度且让结尾更小；x 更大时追加，说明存在更长的序列。归纳可证每个槽位始终合法，最终长度即答案。",
      followUp: "如果要同时输出序列，tails 需要额外维护什么？",
    },
    {
      question: "如何在 O(n log n) 内还原具体序列？",
      answer: "为每个元素记录它被放进 tails 的槽位 pos[i] 与前一槽位的元素下标 prev[i]；处理完后从最后一个槽位的下标向前跳，即可得到一条最长递增子序列。",
      followUp: "为什么不能只在 tails 里保存值？",
    },
    {
      question: "带权最长递增子序列怎么做？",
      answer: "dp[i] = weight[i] + max(dp[j])，j<i 且 nums[j]<nums[i]；可用树状数组按值域维护前缀最大，把 O(n²) 降到 O(n log n)。",
      followUp: "如果要求最长递减或最长非递减，代码需要改哪里？",
    },
  ],

  quiz: [
    {
      question: "dp[i] 的定义是什么？",
      options: ["以 i 结尾的最长递增长度", "前 i 个元素的最长长度", "i 之前比 nums[i] 小的个数", "整个数组的答案"],
      answerIndex: 0,
      explanation: "以 i 结尾才能保证转移时只需比较 nums[j] 与 nums[i]。",
    },
    {
      question: "为什么答案要取 max(dp) 而不是 dp[n-1]？",
      options: ["因为 dp 会溢出", "最长子序列可能不以最后一个元素结尾", "因为 n-1 下标越界", "因为 dp 是降序的"],
      answerIndex: 1,
      explanation: "最后一个元素可能很小，无法代表全局最长。",
    },
    {
      question: "tails 中替换操作的目的是什么？",
      options: ["让数组变短", "让同长度的结尾更小，便于后续延长", "删除重复元素", "保持降序"],
      answerIndex: 1,
      explanation: "更小的结尾能接更多元素，长度不变但状态更优。",
    },
    {
      question: "tails 版本的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(n log n)", "O(2^n)"],
      answerIndex: 2,
      explanation: "每个元素一次二分查找，共 n 次，每次 O(log n)。",
    },
  ],

  relatedProblems: [
    { id: "lc0139", reason: "单词拆分同样用一维状态表示前缀可行性，可对照“按位置推进”的 dp 思维。" },
    { id: "lc0152", reason: "乘积最大子数组也维护以 i 结尾的最优值，但需要最大最小双状态，可对比“单状态 vs 双状态”。" },
  ],
  relatedTopicIds: ["16-dp", "07-binary-search"],
};

export default PROBLEM_DATA;
