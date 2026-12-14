/* ==========================================================================
   lc0152.js — LeetCode Hot 100 内容模块（乘积最大子数组）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：交换 max/min 的一维 dp；contrast：显式三候选 + 折线图
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0152Input(raw) {
  try {
    let tokens = null;
    if (Array.isArray(raw)) {
      tokens = raw.map((v) => String(v));
    } else if (raw && typeof raw === "object") {
      const arr = raw.nums !== undefined ? raw.nums : raw.array;
      if (!Array.isArray(arr)) {
        return { ok: false, error: "对象输入需要包含 nums 数组，例如：{ nums: [2, 3, -2, 4] }" };
      }
      tokens = arr.map((v) => String(v));
    } else {
      const text = String(raw === null || raw === undefined ? "" : raw).trim();
      if (!text) {
        return { ok: false, error: "请输入整数数组，例如：2,3,-2,4" };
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
      if (!Number.isSafeInteger(v) || v < -100 || v > 100) {
        return { ok: false, error: "每个整数需在 -100~100 之间。" };
      }
      nums.push(v);
    }
    return { ok: true, data: { nums } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入逗号分隔的整数，例如：2,3,-2,4" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def max_product(nums):",
  "    best = cur_max = cur_min = nums[0]",
  "    for x in nums[1:]:",
  "        if x < 0:",
  "            cur_max, cur_min = cur_min, cur_max",
  "        cur_max = max(x, cur_max * x)",
  "        cur_min = min(x, cur_min * x)",
  "        best = max(best, cur_max)",
  "    return best",
].join("\n");

const JS_TRACE = [
  "function maxProduct(nums) {",
  "  let best = nums[0];",
  "  let curMax = nums[0];",
  "  let curMin = nums[0];",
  "  for (let i = 1; i < nums.length; i += 1) {",
  "    const x = nums[i];",
  "    if (x < 0) [curMax, curMin] = [curMin, curMax];",
  "    curMax = Math.max(x, curMax * x);",
  "    curMin = Math.min(x, curMin * x);",
  "    best = Math.max(best, curMax);",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def max_product_lines(nums):",
  "    max_end = [nums[0]]",
  "    min_end = [nums[0]]",
  "    best = nums[0]",
  "    for i in range(1, len(nums)):",
  "        x = nums[i]",
  "        prev_max, prev_min = max_end[-1], min_end[-1]",
  "        max_end.append(max(x, prev_max * x, prev_min * x))",
  "        min_end.append(min(x, prev_max * x, prev_min * x))",
  "        best = max(best, max_end[-1])",
  "    return best",
].join("\n");

const JS_CONTRAST = [
  "function maxProductLines(nums) {",
  "  const maxEnd = [nums[0]];",
  "  const minEnd = [nums[0]];",
  "  let best = nums[0];",
  "  for (let i = 1; i < nums.length; i += 1) {",
  "    const x = nums[i];",
  "    const prevMax = maxEnd[i - 1];",
  "    const prevMin = minEnd[i - 1];",
  "    maxEnd.push(Math.max(x, prevMax * x, prevMin * x));",
  "    minEnd.push(Math.min(x, prevMax * x, prevMin * x));",
  "    best = Math.max(best, maxEnd[i]);",
  "  }",
  "  return best;",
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

function traceVisual(nums, i, curMax, curMin, best) {
  return {
    type: "array",
    items: nums.map((v, k) => ({
      value: String(v),
      label: String(k),
      state: k === i ? "active" : k < i ? "done" : "idle",
    })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "以 i 结尾最大", items: [i >= 0 ? String(curMax) : "-"] },
      { title: "以 i 结尾最小", items: [i >= 0 ? String(curMin) : "-"] },
      { title: "全局 best", items: [String(best)] },
    ],
  };
}

function lineVisual(nums, i, maxArr, minArr, bestArr, bestStart, bestEnd) {
  const pad = (arr) => arr.concat(new Array(nums.length - arr.length).fill(null));
  const all = nums.concat(maxArr, minArr, bestArr).filter((v) => Number.isFinite(v));
  const lo = Math.min.apply(null, all);
  const hi = Math.max.apply(null, all);
  const span = Math.max(1, hi - lo);
  return {
    type: "line-chart",
    points: nums.map((v, k) => ({
      x: k,
      label: `a[${k}]`,
      value: v,
      state: k === i ? "active" : k < i ? "done" : "idle",
    })),
    series: [
      { name: "以 i 结尾最大", values: pad(maxArr), colorToken: "ptr-a" },
      { name: "以 i 结尾最小", values: pad(minArr), colorToken: "ptr-b" },
      { name: "全局最优", values: pad(bestArr), colorToken: "accent" },
    ],
    segments:
      bestStart >= 0 && bestEnd >= bestStart
        ? [{ start: bestStart, end: bestEnd, label: `最优区间 [${bestStart}, ${bestEnd}]`, state: "done" }]
        : [],
    annotations:
      i >= 0 && Number.isFinite(maxArr[i])
        ? [{ x: i, y: maxArr[i], text: `max=${maxArr[i]}`, state: "active" }]
        : [],
    axis: { xLabel: "下标", yLabel: "乘积", xMin: 0, xMax: Math.max(1, nums.length - 1), yMin: lo - span, yMax: hi + span },
  };
}

/* ------------------------------ trace：交换 max/min ------------------------------ */

function traceSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  let curMax = nums[0];
  let curMin = nums[0];
  let best = nums[0];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  push({
    title: `初始化：max=min=best=${nums[0]}`,
    description: `nums=[${nums.join(", ")}]，以 0 结尾的子数组只有 [${nums[0]}]，最大最小都是 ${nums[0]}，全局答案也先设为 ${nums[0]}。`,
    codeLines: { py: [lineOf(PY_T, "best = cur_max")], js: [lineOf(JS_T, "let best = nums[0]")] },
    variables: [
      { name: "curMax", value: String(curMax), changed: true },
      { name: "curMin", value: String(curMin), changed: true },
      { name: "best", value: String(best), changed: true },
    ],
    visual: traceVisual(nums, 0, curMax, curMin, best),
  });

  for (let i = 1; i < n; i += 1) {
    const x = nums[i];
    push({
      title: `i=${i}：x=${x}，准备更新双状态`,
      description: `上一个位置的最大乘积是 ${curMax}、最小乘积是 ${curMin}；以 ${i} 结尾的子数组要么从 ${i} 重新开始，要么接在上一个位置后面。`,
      codeLines: { py: [lineOf(PY_T, "for x in nums[1:]")], js: [lineOf(JS_T, "for (let i = 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
      ],
      visual: traceVisual(nums, i, curMax, curMin, best),
    });

    if (x < 0) {
      const oldMax = curMax;
      curMax = curMin;
      curMin = oldMax;
      const frame = {
        title: `x=${x} < 0：交换 max=${curMax} 与 min=${curMin}`,
        description: `乘以负数会翻转大小：原来最小的 ${curMin} 乘 ${x} 后反而最大，原来最大的 ${curMax} 乘 ${x} 后反而最小，所以先交换再各自乘。`,
        codeLines: { py: [lineOf(PY_T, "cur_max, cur_min = cur_min, cur_max")], js: [lineOf(JS_T, "[curMax, curMin]")] },
        variables: [
          { name: "x", value: String(x), changed: true },
          { name: "curMax", value: String(curMax), changed: true },
          { name: "curMin", value: String(curMin), changed: true },
        ],
        visual: traceVisual(nums, i, curMax, curMin, best),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `遇到负数 x=${x} 时，为什么要先交换 curMax 与 curMin？`,
          options: ["负数会让最大最小角色互换", "为了让数组排序", "因为 curMax 一定更大"],
          answerIndex: 0,
          explanation: "乘以同一个负数后，较大的数变小、较小的数变大，所以原来的最小值才可能产生新的最大值。",
        };
        quizDone = true;
      }
      push(frame);
    }

    const oldMax = curMax;
    const oldMin = curMin;
    curMax = Math.max(x, oldMax * x);
    curMin = Math.min(x, oldMin * x);
    push({
      title: `候选：max=${curMax}，min=${curMin}`,
      description: `从 ${x} 重新开始，或接在旧序列后：旧最大 ${oldMax}×${x}=${oldMax * x}，旧最小 ${oldMin}×${x}=${oldMin * x}；取最大得 ${curMax}，取最小得 ${curMin}。`,
      codeLines: { py: [lineOf(PY_T, "cur_max = max")], js: [lineOf(JS_T, "curMax = Math.max")] },
      variables: [
        { name: "旧 max", value: String(oldMax), changed: false },
        { name: "旧 min", value: String(oldMin), changed: false },
        { name: "curMax", value: String(curMax), changed: true },
        { name: "curMin", value: String(curMin), changed: true },
      ],
      visual: traceVisual(nums, i, curMax, curMin, best),
    });

    const before = best;
    best = Math.max(best, curMax);
    push({
      title: `best：${before} → ${best}`,
      description: `以 ${i} 结尾的最大乘积是 ${curMax}，与全局答案 ${before} 比较后取较大者，得到 ${best}；答案可能来自任意结尾，所以要每轮更新。`,
      codeLines: { py: [lineOf(PY_T, "best = max")], js: [lineOf(JS_T, "best = Math.max")] },
      variables: [{ name: "best", value: String(best), changed: best !== before }],
      visual: traceVisual(nums, i, curMax, curMin, best),
    });
  }

  push({
    title: `结束：返回 ${best}`,
    description: `遍历完 ${n} 个元素，全局最大乘积是 ${best}；注意它不是最后一个位置的最大值 ${curMax}，而是所有位置中的最大者。`,
    codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "curMax", value: String(curMax), changed: false },
    ],
    visual: traceVisual(nums, n - 1, curMax, curMin, best),
  });

  const closers = [
    {
      title: "为什么不能只维护最大值",
      description: `nums=[-2,3,-4]：只看最大会在 i=1 丢掉 -6，从而错过 (-2)×3×(-4)=24；保留最小值 ${curMin} 才能在负数到来时翻转。`,
      py: "cur_min = min",
      js: "curMin = Math.min",
    },
    {
      title: "为什么要和 x 本身比较",
      description: `当旧乘积比 x 小时，从 x 重新开始更好；例如 [0,5] 在 0 之后必须重新起头，max(5, 0×5)=5，否则答案会被 0 拖住。`,
      py: "cur_max = max(x",
      js: "curMax = Math.max(x",
    },
    {
      title: "不变量",
      description: `处理到 i 时，curMax 与 curMin 分别是所有以 i 结尾子数组乘积的最大值与最小值；best 是所有已处理位置里的全局最大。当前数组共 ${n} 个位置，每一步都满足这个描述。`,
      py: "for x in nums[1:]",
      js: "for (let i = 1",
    },
    {
      title: "复杂度",
      description: `每个元素只做常数次乘法与比较，共 ${n} 个元素，时间 O(n)；只保存 3 个变量，空间 O(1)，不需要额外数组。`,
      py: "return best",
      js: "return best",
    },
    {
      title: "边界：单元素",
      description: `n=1 时循环不执行，直接返回 nums[0]=${best}；如果初始化 best=0，[-2] 会被错答成 0，所以必须用第一个元素初始化。`,
      py: "best = cur_max",
      js: "let best = nums[0]",
    },
    {
      title: "边界：含 0",
      description: "0 会把乘积清零：curMax 与 curMin 都被 max/min 中的 x 拉回 0，下一个元素相当于重新开始，天然处理了“子数组不能跨 0”的语义。",
      py: "cur_min = min",
      js: "curMin = Math.min",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(best), changed: false }],
      visual: traceVisual(nums, n - 1, curMax, curMin, best),
    });
  }
  let k = 0;
  while (steps.length < 15) {
    push({
      title: `逐项复核：nums[${k}] = ${nums[k]}`,
      description: `下标 ${k} 的值为 ${nums[k]}；短输入主循环帧数较少，用真实元素补足展示，不改变任何状态。`,
      codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
      variables: [{ name: `nums[${k}]`, value: String(nums[k]), changed: true }],
      visual: traceVisual(nums, Math.min(k, n - 1), curMax, curMin, best),
    });
    k = (k + 1) % n;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `单元素 [-2] 的答案是多少？`,
      options: ["-2", "0", "2"],
      answerIndex: 0,
      explanation: "子数组必须非空，[-2] 本身就是答案；用 0 初始化会得到错误结果。",
    };
  }

  return steps;
}

/* ------------------------------ contrast：显式三候选 + 折线 ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const maxEnd = [nums[0]];
  const minEnd = [nums[0]];
  const bestArr = [nums[0]];
  let best = nums[0];
  let bestEnd = 0;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  const bestStart = () => {
    let start = bestEnd;
    let product = 1;
    while (start >= 0) {
      if (nums[start] === 0 && start !== bestEnd) break;
      product *= nums[start];
      if (product === best) return start;
      start -= 1;
    }
    return bestEnd;
  };

  push({
    title: `折线起点：max=${maxEnd[0]}，min=${minEnd[0]}`,
    description: `nums=[${nums.join(", ")}]；maxEnd[i] 与 minEnd[i] 分别是以 i 结尾的最大、最小乘积，best 是全局最优，三者都从下标 0 开始。`,
    codeLines: { py: [lineOf(PY_C, "max_end = [nums[0]]")], js: [lineOf(JS_C, "const maxEnd = [nums[0]]")] },
    variables: [
      { name: "maxEnd[0]", value: String(maxEnd[0]), changed: true },
      { name: "best", value: String(best), changed: true },
    ],
    visual: lineVisual(nums, 0, maxEnd, minEnd, bestArr, 0, 0),
  });

  for (let i = 1; i < nums.length; i += 1) {
    const x = nums[i];
    const prevMax = maxEnd[i - 1];
    const prevMin = minEnd[i - 1];
    push({
      title: `i=${i}：读取 x=${x} 与上一列 max=${prevMax}、min=${prevMin}`,
      description: `在折线图上，上一列的两个端点分别是 ${prevMax} 与 ${prevMin}；乘上 ${x} 之前先看清它们的符号，才能理解下一步为何翻转。`,
      codeLines: { py: [lineOf(PY_C, "prev_max, prev_min")], js: [lineOf(JS_C, "const prevMax")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "prevMax", value: String(prevMax), changed: false },
        { name: "prevMin", value: String(prevMin), changed: false },
      ],
      visual: lineVisual(nums, i, maxEnd, minEnd, bestArr, 0, bestEnd),
    });

    const a = prevMax * x;
    const b = prevMin * x;
    maxEnd.push(Math.max(x, a, b));
    minEnd.push(Math.min(x, a, b));
    const frame = {
      title: `候选：${x}、${a}、${b} → max=${maxEnd[i]}，min=${minEnd[i]}`,
      description: `三种来源：从 ${x} 重新开始、接最大前缀得到 ${a}、接最小前缀得到 ${b}；取最大 ${maxEnd[i]}，取最小 ${minEnd[i]}，折线各加一个点。`,
      codeLines: { py: [lineOf(PY_C, "max_end.append")], js: [lineOf(JS_C, "maxEnd.push")] },
      variables: [
        { name: `maxEnd[${i}]`, value: String(maxEnd[i]), changed: true },
        { name: `minEnd[${i}]`, value: String(minEnd[i]), changed: true },
      ],
      visual: lineVisual(nums, i, maxEnd, minEnd, bestArr, 0, bestEnd),
    };
    if (i === 1) {
      frame.quizPrompt = {
        question: `i=${i} 时，maxEnd 为什么可能来自 minEnd[${i - 1}] × ${x}？`,
        options: ["负数相乘会变大，最小前缀也可能是最大来源", "minEnd 永远等于 maxEnd", "因为 x 一定是正数"],
        answerIndex: 0,
        explanation: "两个负数相乘得正数，最小的负乘积乘负数后可能变成最大，所以两个候选都要比较。",
      };
    }
    push(frame);

    const before = best;
    if (maxEnd[i] > best) {
      best = maxEnd[i];
      bestEnd = i;
    }
    bestArr.push(best);
    push({
      title: `best：${before} → ${best}`,
      description: `以 ${i} 结尾的最大乘积 ${maxEnd[i]} 与旧答案 ${before} 比较，得到 ${best}；折线上的“全局最优”因此只增不减。`,
      codeLines: { py: [lineOf(PY_C, "best = max")], js: [lineOf(JS_C, "best = Math.max")] },
      variables: [{ name: "best", value: String(best), changed: best !== before }],
      visual: lineVisual(nums, i, maxEnd, minEnd, bestArr, bestStart(), bestEnd),
    });
  }

  push({
    title: `结束：返回 ${best}`,
    description: `三条折线记录全过程：最大结尾 ${maxEnd.join("、")}，最小结尾 ${minEnd.join("、")}，全局最优 ${bestArr.join("、")}；答案是 ${best}。`,
    codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "最优区间", value: `${bestStart()}~${bestEnd}`, changed: true },
    ],
    visual: lineVisual(nums, nums.length - 1, maxEnd, minEnd, bestArr, bestStart(), bestEnd),
  });

  const padNotes = [
    {
      title: "两条线为什么都要画",
      description: `只看最大线会漏掉负数翻转：当 maxEnd 为负而 minEnd 更负时，乘以下一个负数会得到更大的正数；两条线共同决定下一步，当前共 ${nums.length} 个元素。`,
    },
    {
      title: "best 线为什么单调",
      description: `best 每轮只与当前 maxEnd 取较大值，共 ${nums.length} 轮，因此不会下降；它记录的是“历史最优”，不是“当前结尾最优”。`,
    },
    {
      title: "与交换写法等价",
      description: "trace 场景用交换技巧，本场景显式比较三个候选；两种写法在每一列都得到相同的 maxEnd 与 minEnd，例如单元素 [-2] 时都得到 -2，答案也一样。",
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
      variables: [{ name: "best", value: String(best), changed: false }],
      visual: lineVisual(nums, 0, maxEnd, minEnd, bestArr, 0, bestEnd),
    });
  }
  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充核对：maxEnd[${idx}] = ${maxEnd[idx]}`,
      description: `下标 ${idx} 的最大结尾是 ${maxEnd[idx]}、最小结尾是 ${minEnd[idx]}；短输入时折线点少，用真实值补足帧数。`,
      codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
      variables: [{ name: `maxEnd[${idx}]`, value: String(maxEnd[idx]), changed: true }],
      visual: lineVisual(nums, idx, maxEnd, minEnd, bestArr, 0, bestEnd),
    });
    idx = (idx + 1) % maxEnd.length;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `nums 只有一个元素时，答案是多少？`,
      options: [String(nums[0]), "0", "1"],
      answerIndex: 0,
      explanation: "非空子数组只能取该元素本身，因此答案就是它，不能初始化为 0。",
    };
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="乘积双状态">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [2,3,-2,4]：以每个位置结尾的最大/最小乘积</text>
  <g data-hotspot="hs-i1">
    <rect x="50" y="70" width="150" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="125" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">i=1，x=3</text>
    <text x="125" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">max=6，min=3</text>
  </g>
  <g data-hotspot="hs-i2">
    <rect x="215" y="70" width="150" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="290" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">i=2，x=-2</text>
    <text x="290" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">max=-2，min=-12</text>
  </g>
  <g data-hotspot="hs-i3">
    <rect x="380" y="70" width="150" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="455" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">i=3，x=4</text>
    <text x="455" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">max=4，min=-48</text>
  </g>
  <g data-hotspot="hs-flip">
    <rect x="545" y="70" width="165" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="627" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">负数翻转</text>
    <text x="627" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">min×(-2) 变最大</text>
  </g>
  <g data-hotspot="hs-swap-rule">
    <rect x="50" y="158" width="660" height="54" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="181" text-anchor="middle" font-size="13" fill="var(--text-primary)">x &lt; 0 时先交换 max/min：(-12)×(-2)=24 才是 i=2 之后真正的最大来源</text>
    <text x="380" y="201" text-anchor="middle" font-size="11" fill="var(--text-secondary)">交换后 curMax=max(x, curMax*x)，curMin=min(x, curMin*x)</text>
  </g>
  <g data-hotspot="hs-best">
    <rect x="50" y="232" width="660" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">best 每轮取 max(best, curMax)：最终 6，来自 [2,3]</text>
    <text x="380" y="273" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=2 的 curMax 只有 -2，但 best 仍然是 6</text>
  </g>
  <g data-hotspot="hs-zero">
    <rect x="50" y="304" width="660" height="28" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="322" text-anchor="middle" font-size="12" fill="var(--text-primary)">若出现 0：max/min 都被拉回 0，相当于在该位置重新开始</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="负数前后对比">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">遇到 x = -2：交换之前与交换之后</text>
  <g data-hotspot="hs-before">
    <rect x="50" y="70" width="320" height="110" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换前</text>
    <text x="210" y="122" text-anchor="middle" font-size="12" fill="var(--text-secondary)">curMax = 6</text>
    <text x="210" y="146" text-anchor="middle" font-size="12" fill="var(--text-secondary)">curMin = 3</text>
    <text x="210" y="168" text-anchor="middle" font-size="11" fill="var(--text-muted)">直接用 6×(-2) 会得到 -12</text>
  </g>
  <g data-hotspot="hs-after">
    <rect x="390" y="70" width="320" height="110" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换后</text>
    <text x="550" y="122" text-anchor="middle" font-size="12" fill="var(--text-secondary)">curMax = 3</text>
    <text x="550" y="146" text-anchor="middle" font-size="12" fill="var(--text-secondary)">curMin = 6</text>
    <text x="550" y="168" text-anchor="middle" font-size="11" fill="var(--text-muted)">3×(-2) 与 (-2) 比较，最大仍是 -2</text>
  </g>
  <g data-hotspot="hs-why">
    <rect x="50" y="202" width="660" height="54" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="225" text-anchor="middle" font-size="13" fill="var(--text-primary)">乘以负数会把大小关系整体翻转：大的变小，小的变大</text>
    <text x="380" y="245" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以先交换身份，再统一做 max/min，代码更短且不易漏分支</text>
  </g>
  <g data-hotspot="hs-example">
    <rect x="50" y="276" width="660" height="46" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="297" text-anchor="middle" font-size="12" fill="var(--text-primary)">反例 [-2,3,-4]：i=2 时 prevMin=-6，乘 -4 得 24，是正确答案</text>
    <text x="380" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只保留最大值会丢掉 -6，最终错答 3</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="暴力子数组">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">暴力：枚举所有子数组 [l, r] 并累乘</text>
  <g data-hotspot="hs-l0">
    <rect x="50" y="70" width="660" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="99" text-anchor="middle" font-size="12" fill="var(--text-primary)">l=0：[2]=2，[2,3]=6，[2,3,-2]=-12，[2,3,-2,4]=-48</text>
  </g>
  <g data-hotspot="hs-l1">
    <rect x="50" y="132" width="660" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="161" text-anchor="middle" font-size="12" fill="var(--text-primary)">l=1：[3]=3，[3,-2]=-6，[3,-2,4]=-24</text>
  </g>
  <g data-hotspot="hs-l2">
    <rect x="50" y="194" width="660" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="223" text-anchor="middle" font-size="12" fill="var(--text-primary)">l=2：[-2]=-2，[-2,4]=-8；l=3：[4]=4</text>
  </g>
  <g data-hotspot="hs-count">
    <rect x="50" y="264" width="660" height="50" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">n=4 共 4×5/2=10 个子数组，每个都重新累乘</text>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=12 时是 78 个，大量前缀乘积被重复计算</text>
  </g>
  <g data-hotspot="hs-answer">
    <rect x="50" y="322" width="660" height="20" rx="6" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="336" text-anchor="middle" font-size="11" fill="var(--text-primary)">最大值为 6，来自 [2,3]</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="dp 折线">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp：只保留“以 i 结尾”的两个极值，线性推进</text>
  <g data-hotspot="hs-max-line">
    <rect x="50" y="70" width="660" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="99" text-anchor="middle" font-size="12" fill="var(--text-primary)">maxEnd = [2,6,-2,4]：每个位置的最大结尾乘积</text>
  </g>
  <g data-hotspot="hs-min-line">
    <rect x="50" y="132" width="660" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="161" text-anchor="middle" font-size="12" fill="var(--text-primary)">minEnd = [2,3,-12,-48]：最小结尾，负数来临时会翻身</text>
  </g>
  <g data-hotspot="hs-best-line">
    <rect x="50" y="194" width="660" height="50" rx="8" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="223" text-anchor="middle" font-size="12" fill="var(--text-primary)">best = [2,6,6,6]：只增不减的历史最优</text>
  </g>
  <g data-hotspot="hs-linear">
    <rect x="50" y="264" width="660" height="50" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">每个 i 只读 i-1 的两条线：时间 O(n)，空间 O(1)（滚动变量）</text>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对比暴力 10 次子数组，n=4 时只做 3 轮更新</text>
  </g>
  <g data-hotspot="hs-tradeoff">
    <rect x="50" y="322" width="660" height="20" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="336" text-anchor="middle" font-size="11" fill="var(--text-primary)">折线便于观察趋势；真正提交时只需三个变量</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0152",
  number: 152,
  title: "乘积最大子数组",
  difficulty: "中等",
  categoryId: "dp",
  order: 88,
  oneLiner: "负数会翻转大小，所以同时维护以 i 结尾的最大与最小乘积，答案取历史最大。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定整数数组 nums，找出乘积最大的非空连续子数组，返回这个最大乘积。与“最大子数组和”不同，乘法的正负号会翻转大小：一个很小的负数乘以负数后会变成很大的正数，因此只维护最大值是不够的。</p><p>例如 nums=[2,3,-2,4]，最大乘积是 2×3=6，而不是包含 -2 的 -12 或 -48；nums=[-2,3,-4] 的答案是 24 = (-2)×3×(-4)，它恰好来自“最小乘积”在负数处的翻转。 nums=[-2] 的答案是 -2，不能把答案初始化为 0。</p>",
    examples: [
      {
        input: "nums = [2,3,-2,4]",
        output: "6",
        explanation: "子数组 [2,3] 的乘积是 6；[2,3,-2,4] 是 -48，反而更小。",
      },
      {
        input: "nums = [-2,0,-1]",
        output: "0",
        explanation: "0 把数组切成两段，单元素 [-2] 与 [-1] 都不如 0 大，答案是 0。",
      },
      {
        input: "nums = [-2,3,-4]",
        output: "24",
        explanation: "(-2)×3×(-4)=24；i=2 时最小乘积 -6 乘 -4 后翻成 24。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 2×10^4：必须 O(n)，不能枚举所有子数组；本页动画最多 12 个元素。",
      "-10 <= nums[i] <= 10：乘积绝对值最多 10^n，JS 用 Number 在本页规模下安全。",
      "子数组必须连续且非空：0 会切断乘积，答案可能是 0 或负数。",
      "可能全为负数：答案为负时也要正确，不能初始化 best=0。",
      "可能含 0：max/min 都会被拉回 0，相当于重新开始。",
    ],
    terms: [
      "以 i 结尾的子数组：右端点固定为 i 的连续段。",
      "curMax / curMin：所有这些子数组乘积的最大值与最小值。",
      "翻转：乘以负数后，最大与最小的角色互换。",
      "best：历史所有位置的最大乘积，即最终答案。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：求连续子数组的最优乘积，先想以 i 结尾的状态；但乘法有符号翻转，单状态不够。",
    "第 2 层 · 不变量（invariant）：处理到 i 时，curMax 与 curMin 分别是以 i 结尾的全部乘积的最大值与最小值，best 是历史最优。",
    "第 3 层 · 结构（structure）：每个 x 用 max(x, curMax×x, curMin×x) 与 min(...) 更新；遇负数可先交换两变量，空间压到 O(1)。",
  ],

  analogyHtml:
    "<p>生活类比：你在记账，有一串正负收益连乘。你既要知道“目前最好的一笔”，也要知道“目前最惨的一笔”，因为下一次如果遇到负号，最惨的一笔可能瞬间变成最好的。只记住最好的一笔，就会在负号出现时错过翻身机会。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子数组</div><div class=\"compare-body\"><ul><li>左端点 l、右端点 r，累乘并记录最大，共 n(n+1)/2 段。</li><li>时间 O(n²)，n=2×10^4 时约 2 亿段，太慢。</li><li>同一前缀 [0..r] 被不同 l 反复累乘。</li></ul><div class=\"compare-highlight\">冗余来源：相同右端点的乘积被重复计算。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：双状态滚动</div><div class=\"compare-body\"><ul><li>每步只保留以 i 结尾的最大与最小乘积。</li><li>时间 O(n)，空间 O(1)。</li><li>负数时交换两状态，或显式比较三个候选。</li></ul><div class=\"compare-highlight\">优化依据：未来只依赖两个极值，不依赖具体子数组。</div></div></div>",

  insightHtml:
    "<p>状态定义：curMax(i) 与 curMin(i) 分别是以 i 结尾的所有非空子数组乘积的最大值与最小值。</p><p>转移（x=nums[i]）：curMax(i)=max(x, curMax(i-1)×x, curMin(i-1)×x)，curMin(i)=min(x, curMax(i-1)×x, curMin(i-1)×x)。</p><p>为什么正确：以 i 结尾的子数组要么只有 x，要么是某个以 i-1 结尾的子数组再接上 x；它的乘积来自上一列的某个值乘以 x。由于 x 固定，最大的来源只能来自上一列最大或最小值（负数会翻转），三个候选取极值就覆盖全部情况。答案再对所有 i 的 curMax 取最大。</p>",

  proofHtml:
    "<p>初始化：i=0 时只有一个子数组 [nums[0]]，curMax=curMin=best=nums[0]。</p><p>保持：假设 i-1 列的 curMax/curMin 正确。以 i 结尾的任一子数组，去掉 x 后是以 i-1 结尾的某个子数组（或为空），其乘积 ≤ curMax(i-1) 且 ≥ curMin(i-1)。乘以 x 后，所有候选都落在三个值的最大/最小之间，因此更新公式得到本列真正的极值。</p><p>终止：遍历结束后 best 是 max over i of curMax(i)，即所有非空连续子数组的最大乘积。</p>",

  walkthroughHtml:
    "<ol><li>nums=[2,3,-2,4]，初始化 max=min=best=2。</li><li>i=1，x=3：candidates 3、6、6 → max=6，min=3，best=6。</li><li>i=2，x=-2：负数先交换 → max=3，min=6；candidates -2、-6、-12 → max=-2，min=-12，best 仍 6。</li><li>i=3，x=4：candidates 4、-8、-48 → max=4，min=-48，best 仍 6。</li><li>返回 6，对应子数组 [2,3]。</li><li>再看反例 [-2,3,-4]：i=1 后 max=3、min=-6；i=2 遇 -4 交换 → max=-6、min=3；candidates -4、24、-12 → max=24，答案 24。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（滚动变量）",
    best: "O(n)：无论正负都必须扫一遍。",
    worst: "O(n)：每个元素常数次乘法和比较。",
    amortized: "均摊 O(1) 每个元素。",
    reason: "单层循环 n-1 轮，每轮固定几次运算；只保存 curMax、curMin、best 三个数，折线版本额外 O(n) 用于画图。",
    prerequisites: ["线性 DP", "负数符号翻转", "滚动变量"],
    signals: ["乘积最大", "连续子数组", "正负翻转", "最大最小双状态"],
  },

  figures: [
    {
      id: "fig-dual-state",
      title: "双状态与负数翻转",
      instruction: "切换“双状态 / 交换前后”两个视角，点击热点查看 i=2 时最小乘积如何翻身。",
      caption: "最大与最小乘积缺一不可，负数会让它们互换角色。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-states",
          label: "双状态：逐列极值",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-i1",
              title: "i=1：max=6，min=3",
              detail: "以 3 结尾的子数组是 [3] 与 [2,3]，乘积 3 和 6，所以最大是 6、最小是 3；此时两者都为正，顺序与大小一致。若后面再乘负数，这两个值会一起翻转，因此都要保留。",
            },
            {
              id: "hs-i2",
              title: "i=2：max=-2，min=-12",
              detail: "以 -2 结尾的子数组有 [-2]、[3,-2]、[2,3,-2]，乘积分别是 -2、-6、-12；最大是 -2，最小是 -12。虽然最大值是负数，但它仍比 -6 和 -12 大；最小值的绝对值更大，正是后续负数的翻身来源。",
            },
            {
              id: "hs-i3",
              title: "i=3：max=4，min=-48",
              detail: "接上 4 后，最大来自 [4] 本身等于 4，最小来自整段乘积 -48；可见最小值可能非常负，为将来的负数翻身做准备。",
            },
            {
              id: "hs-flip",
              title: "翻转点",
              detail: "在 i=2 处，上一列的 min=3 乘 -2 得 -6，而 max=6 乘 -2 得 -12；乘负数后原来较大的反而更小，这就是需要交换的原因。它说明 max 与 min 会随乘数符号互换身份。",
            },
            {
              id: "hs-swap-rule",
              title: "交换规则",
              detail: "x<0 时先交换 curMax 与 curMin，再统一做 max(x, curMax*x) 与 min(x, curMin*x)；如果不交换，就会把 -12 当成最大来源。交换保证两个公式都只读上一列的旧值，避免来源重复。",
            },
            {
              id: "hs-best",
              title: "best 不等于 curMax",
              detail: "i=2 时 curMax 只有 -2，但 best 仍是 6，因为 [2,3] 在前一列已经取得 6；答案必须单独维护，不能直接返回最后一列的 curMax。每轮都要用 best=max(best,curMax) 更新。",
            },
            {
              id: "hs-zero",
              title: "0 的作用",
              detail: "出现 0 时，max 与 min 都被候选 0 拉回 0，等于在该位置切断；[-2,0,-1] 的答案因此是 0，而不是整段相乘的 0 或更小的负数。若数组全为 0，答案就是 0，初始化和更新都不会出错。",
            },
          ],
          beforeAfter: {
            beforeLabel: "只维护最大值（错误）",
            afterLabel: "最大 + 最小双状态",
            sliderLabel: "拖动滑杆对比单状态与双状态",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"单状态\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">只维护最大值：[-2,3,-4]</text><rect x=\"70\" y=\"96\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"127\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=0：max=-2</text><rect x=\"70\" y=\"170\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"201\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=1：max=max(3, -2×3)=3，(-6) 被丢掉</text><rect x=\"70\" y=\"244\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"275\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=2：max=max(-4, 3×-4)=-4，最终错答 3</text><text x=\"380\" y=\"324\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">正确答案是 24，来自 (-2)×3×(-4)</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"双状态\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">双状态：同时保留最大与最小</text><rect x=\"70\" y=\"96\" width=\"300\" height=\"50\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"220\" y=\"127\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=1：max=3，min=-6</text><rect x=\"390\" y=\"96\" width=\"300\" height=\"50\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"540\" y=\"127\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=2：min×(-4)=24</text><rect x=\"70\" y=\"180\" width=\"620\" height=\"50\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\"/><text x=\"380\" y=\"211\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">max=max(-4, -6×-4, 3×-4)=24，正确</text><text x=\"380\" y=\"276\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">最小值不是垃圾，它是负数翻转的燃料</text></svg>",
          },
        },
        {
          id: "mode-swap",
          label: "交换前后：x=-2",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-before",
              title: "交换前",
              detail: "curMax=6、curMin=3；如果直接用 curMax 乘 -2，得到 -12，会误以为这是最大候选，实际上它只是三者中最小的。交换前看不出哪一个才是未来的最大来源。",
            },
            {
              id: "hs-after",
              title: "交换后",
              detail: "curMax=3、curMin=6；再乘 -2 得到 -6 与 -12，加上 x=-2 本身，最大是 -2、最小是 -12，与显式三候选完全一致。交换只调整计算顺序，不改变真实子数组。",
            },
            {
              id: "hs-why",
              title: "为什么交换",
              detail: "乘以同一个负数，不等式方向反转：若 a≥b，则 a×x≤b×x（x<0）。所以上一列的最大值乘完后变成最小值来源，最小值反而变成最大值来源。",
            },
            {
              id: "hs-example",
              title: "反例",
              detail: "[-2,3,-4] 中 i=2 的 prevMin=-6，乘 -4 得 24，正是正确答案；只保留最大值的版本会丢掉 -6，最终错答 3。这个反例说明最小值不是垃圾，而是负数翻转的燃料。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-brute-dp",
      title: "暴力枚举与 dp 折线",
      instruction: "切换“暴力子数组 / dp 折线”两个视角，点击热点比较 10 段与 3 轮更新的差异。",
      caption: "暴力重复累乘，dp 只保留两个极值，时间从 O(n²) 降到 O(n)。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-brute",
          label: "暴力：枚举 [l, r]",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-l0",
              title: "l=0",
              detail: "固定左端 0，右端从 0 扩到 3，乘积依次是 2、6、-12、-48；同一段前缀被反复乘以新元素，但每次都从头累乘就浪费了，前缀乘积本可以复用。",
            },
            {
              id: "hs-l1",
              title: "l=1",
              detail: "左端换成 1 后，又要重新乘 3、-2、4；其中 [3] 与 [2,3] 的后缀完全重复，暴力却无法复用之前的计算结果，这就是平方级冗余的来源。",
            },
            {
              id: "hs-l2",
              title: "l=2 与 l=3",
              detail: "最后一轮只有 [-2]、[-2,4]、[4] 三段；全部枚举结束后最大值为 6，来自 [2,3]，与 dp 的结果一致，说明 dp 没有漏掉任何最优段，暴力可以作为小数据对拍。",
            },
            {
              id: "hs-count",
              title: "数量",
              detail: "n=4 时共 10 个子数组；n=12 时是 78 个，n=2×10^4 时约 2 亿个，平方级增长是暴力不可用的根本原因。dp 把每个右端点的信息压成两个极值，才把时间降到线性。",
            },
            {
              id: "hs-answer",
              title: "答案",
              detail: "暴力法的唯一优点是直观、绝不出错；它适合做小数据对拍，用随机数组验证 dp 的正确性，而不是作为正式解法。",
            },
          ],
        },
        {
          id: "mode-dp",
          label: "dp：三条折线",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-max-line",
              title: "maxEnd 折线",
              detail: "maxEnd=[2,6,-2,4]；它不是单调的，遇到负数会骤降，但每个点都代表以该下标结尾的真实最优值，所以不能把它当作答案，只作为下一列的来源之一。",
            },
            {
              id: "hs-min-line",
              title: "minEnd 折线",
              detail: "minEnd=[2,3,-12,-48]；它越走越负，为后续负数提供翻身可能；没有这条线，[-2,3,-4] 的 24 就无从得到。最小线不是“最差答案”，而是最有潜力的状态。",
            },
            {
              id: "hs-best-line",
              title: "best 折线",
              detail: "best=[2,6,6,6] 单调不减，是每个位置 maxEnd 的历史最大值；最终答案读最后一个点即可，它只增不减，不会受最后一列下降影响。",
            },
            {
              id: "hs-linear",
              title: "线性更新",
              detail: "每个 i 只读 i-1 的两条线，n=4 时只需 3 轮；空间上真正提交的代码只保存三个变量，折线只是为了讲解，数组版本可以随时滚动覆盖。",
            },
            {
              id: "hs-tradeoff",
              title: "取舍",
              detail: "折线便于观察趋势与调试，但数据量大时画图是额外开销；实际算法只用滚动变量，O(1) 空间，这也是面试中应该写出的最终版本。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-swap",
      title: "主解法：max/min 双状态 + 负数交换",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示乘积最大子数组的主解法：以 i 结尾的最大、最小乘积同时维护，遇到负数先交换二者，再用 x 与旧值乘积更新，best 记录历史最大。每帧显示数组、双状态与全局答案，最后返回 best。对照场景用显式三候选和折线图展示同一状态。",
      presets: [
        { label: "常规：[2,3,-2,4]", value: "2,3,-2,4", explanation: "答案 6，来自 [2,3]；i=2 的负数交换只影响中间状态。" },
        { label: "边界：单元素 [-2]", value: "-2", explanation: "答案 -2；若 best 初始化为 0 就会错成 0。" },
        { label: "反直觉：[-2,3,-4]", value: "-2,3,-4", explanation: "答案 24；最小乘积 -6 在负数处翻身。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，也支持 [..] 或数组，例如：2,3,-2,4",
        placeholder: "例如：2,3,-2,4",
        example: "2,3,-2,4",
        limits: "1~12 个整数，每个 -100~100；空数组、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0152Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "三个变量都用首元素初始化。",
          3: "从第 2 个元素开始。",
          4: "负数需要特殊处理。",
          5: "交换最大与最小。",
          6: "最大候选：重开或接最大。",
          7: "最小候选：重开或接最小。",
          8: "更新历史答案。",
          9: "返回全局最大。",
        },
        js: {
          2: "best 不能初始化为 0。",
          3: "当前最大。",
          4: "当前最小。",
          5: "从下标 1 开始。",
          6: "取出当前元素。",
          7: "负数时交换。",
          8: "更新最大。",
          9: "更新最小。",
          10: "更新答案。",
          12: "返回。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每轮结束时 curMax/curMin 是以 i 结尾子数组乘积的最大/最小值，best 是历史最优。",
      quizPromptCount: 1,
      ariaLabel: "乘积最大子数组动画舞台：数组单元、当前下标、最大最小双状态与 best。",
    },
    {
      id: "scene-contrast-lines",
      title: "对照：显式三候选 + 折线图",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "不交换变量，而是显式比较 x、prevMax×x、prevMin×x 三个候选来更新 maxEnd 与 minEnd，并用三条折线展示每一列的演变：最大线、最小线与历史最优线。它与 trace 场景状态完全等价，区别在于不依赖交换技巧，更适合解释负数翻转。",
      presets: [
        { label: "常规：[2,3,-2,4]", value: "2,3,-2,4", explanation: "三条折线交叉变化，best 在 i=1 后保持 6。" },
        { label: "边界：单元素 [-2]", value: "-2", explanation: "折线只有一个点，答案 -2。" },
        { label: "反直觉：[-2,3,-4]", value: "-2,3,-4", explanation: "minEnd 到 -6 后在 i=2 翻成 24。" },
      ],
      inputHint: {
        hint: "与主场景相同的整数数组格式。",
        placeholder: "例如：-2,3,-4",
        example: "-2,3,-4",
        limits: "1~12 个整数，每个 -100~100；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0152Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "最大结尾序列。",
          3: "最小结尾序列。",
          4: "全局答案。",
          5: "逐列推进。",
          6: "当前元素。",
          7: "读取上一列两个极值。",
          8: "三个候选取最大。",
          9: "三个候选取最小。",
          10: "更新历史最优。",
          11: "返回答案。",
        },
        js: {
          2: "最大数组。",
          3: "最小数组。",
          4: "答案。",
          5: "循环。",
          6: "当前 x。",
          7: "上一列最大。",
          8: "上一列最小。",
          9: "追加最大候选。",
          10: "追加最小候选。",
          11: "更新答案。",
          13: "返回。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：maxEnd[i]/minEnd[i] 是以 i 结尾的最大/最小乘积，best 是所有已处理列的最大值。",
      quizPromptCount: 1,
      ariaLabel: "乘积折线舞台：maxEnd、minEnd、best 三条折线、最优点与最优区间。",
    },
  ],

  pitfalls: [
    {
      title: "只维护最大值",
      badHtml: "<p>错误做法：cur = max(x, cur×x)，只保留一个状态。</p>",
      goodHtml: "<p>正确做法：同时维护 curMax 与 curMin。</p>",
      badCode: "cur = Math.max(x, cur * x);",
      goodCode: "curMax = Math.max(x, curMax * x, curMin * x);\ncurMin = Math.min(x, curMax * x, curMin * x);",
      why: "[-2,3,-4]：只看最大会在 i=1 丢掉 -6，i=2 无法乘出 24；最小值是负数翻转的必要信息。",
    },
    {
      title: "best 初始化为 0",
      badHtml: "<p>错误做法：let best = 0。</p>",
      goodHtml: "<p>正确做法：用第一个元素初始化。</p>",
      badCode: "let best = 0;",
      goodCode: "let best = nums[0];",
      why: "全负数数组的最大乘积是负数，0 会永远压过它；例如 [-2] 会被错答成 0。",
    },
    {
      title: "交换后仍用旧的 max 计算 min",
      badHtml: "<p>错误做法：交换后 curMin 仍乘旧 curMax。</p>",
      goodHtml: "<p>正确做法：交换后两个变量都已更新，再分别乘。</p>",
      badCode: "if (x < 0) [curMax, curMin] = [curMin, curMax];\ncurMin = Math.min(x, curMax * x); // 用的是新 curMax",
      goodCode: "const oldMax = curMax, oldMin = curMin;\ncurMax = Math.max(x, oldMax * x, oldMin * x);\ncurMin = Math.min(x, oldMax * x, oldMin * x);",
      why: "交换后 curMax 已变成旧最小值，若 min 再用它就会重复使用同一个来源；显式保存旧值或直接三候选最稳。",
    },
  ],

  interview: [
    {
      question: "如果要求输出乘积最大的子数组，而不只是乘积，怎么做？",
      answer: "记录每个位置达到 curMax 与 curMin 时的起点 startMax[i]/startMin[i]；更新极值时同步继承来源的起点，最后用 best 对应的区间还原 [start, i]。",
      followUp: "空间能否仍是 O(1)？",
    },
    {
      question: "为什么不能像最大子数组和那样用 Kadane 单状态？",
      answer: "加法中负数只会让和变小，最大值的来源仍是最大值；乘法中负数会让最小值翻成最大值，所以必须保留最小值，相当于两个相互翻转的 Kadane。",
      followUp: "如果元素只含 0 和正数，还需要最小值吗？",
    },
    {
      question: "乘积会溢出时怎么办？",
      answer: "可以改用浮点数只比较对数值，或用大整数/BigInt；本页限制 12 个 ±100 的元素，Number 足够精确。工程上还要注意 0 与符号对对数的影响。",
      followUp: "BigInt 版本的时间复杂度如何变化？",
    },
  ],

  quiz: [
    {
      question: "为什么要同时维护最小乘积？",
      options: ["数组一定有负数", "负数相乘会翻转大小，最小值可能变最大值", "为了减少循环次数", "因为最大值一定为正"],
      answerIndex: 1,
      explanation: "乘负数后大小关系反转，最小值是翻转的来源。",
    },
    {
      question: "curMax 的候选来源不包括哪一项？",
      options: ["x 本身", "curMax × x", "curMin × x", "best × x"],
      answerIndex: 3,
      explanation: "best 是历史最优，不是以 i-1 结尾的子数组乘积，不能作为本列来源。",
    },
    {
      question: "nums=[-2] 的答案是多少？",
      options: ["0", "-2", "2", "-1"],
      answerIndex: 1,
      explanation: "非空子数组只能是 [-2]，答案 -2；用 0 初始化会出错。",
    },
    {
      question: "遇到 0 时会发生什么？",
      options: ["max 与 min 都被拉回 0，相当于重新开始", "必须跳过 0", "答案一定是负数", "需要额外删除 0"],
      answerIndex: 0,
      explanation: "0 乘任何数都是 0，max/min 中的 x=0 会让状态归零，后续自然重新起头。",
    },
  ],

  relatedProblems: [
    { id: "lc0300", reason: "LIS 同样维护以 i 结尾的最优值，但只需单状态；可对比为什么乘积需要双状态。" },
    { id: "lc0416", reason: "分割等和子集也是连续/不连续的选择型 DP，可对照“当前元素取或不取”的状态设计。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
