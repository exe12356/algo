/* ==========================================================================
   lc0001.js — LeetCode Hot 100 内容模块（两数之和）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖
   ========================================================================== */

const MAX_STEPS = 500;

function parseLc0001Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入 ‘逗号分隔的整数 | 目标值’ 格式，如：2,7,11,15 | 9" };
    }
    if (s.length > 120) {
      return { ok: false, error: "输入过长，数组长度不能超过 20 个整数。" };
    }
    const parts = s.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误，请用 ‘|’ 分隔数组和目标值，如：2,7,11,15 | 9" };
    }
    const arrStr = parts[0].trim();
    const targetStr = parts[1].trim();
    if (!arrStr) {
      return { ok: false, error: "数组部分为空，请至少输入 2 个整数。" };
    }
    const arr = arrStr.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
    if (arr.length < 2) {
      return { ok: false, error: "数组至少需要 2 个整数。" };
    }
    if (arr.length > 20) {
      return { ok: false, error: "数组长度不能超过 20 个整数。" };
    }
    for (const p of arr) {
      if (!/^-?\d+$/.test(p)) {
        return { ok: false, error: `整数 "${p}" 无效，请输入整数。` };
      }
    }
    if (!/^-?\d+$/.test(targetStr)) {
      return { ok: false, error: `目标值 "${targetStr}" 无效，请输入整数。` };
    }
    return { ok: true, data: { nums: arr.map(Number), target: Number(targetStr) } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 “逗号分隔的整数 | 目标值” 书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(nums, target, seen, frame) {
  const opts = frame || {};
  const i = opts.i === undefined ? -1 : opts.i;
  const x = opts.x === undefined ? null : opts.x;
  const complement = opts.complement === undefined ? null : opts.complement;
  const hit = opts.hit === true;
  const stored = opts.stored === undefined ? null : opts.stored;
  const phase = opts.phase || "check";
  const seenKeys = Object.keys(seen);

  // 数组部分：每个下标一个桶，桶头显示下标，胶囊显示 nums[i]
  const arrayBuckets = nums.map((value, index) => {
    let state = "idle";
    if (phase === "end") state = "done";
    else if (index === i) state = "active";
    else if (i >= 0 && index < i) state = "done";
    return {
      key: String(index),
      state,
      items: [{ key: String(value), state }]
    };
  });

  // seen 部分：键值对桶，最多保留最近的条目以适配 15 桶上限
  const room = Math.max(1, 15 - arrayBuckets.length);
  const seenBuckets = seenKeys.slice(-room).map((key) => {
    const active = hit && String(key) === String(complement);
    return {
      key: "seen[" + key + "]",
      state: active ? "active" : "idle",
      items: [{ key, value: String(seen[key]), state: active ? "active" : "done" }]
    };
  });

  let probePath;
  if (phase === "init") {
    probePath = [{ key: "init", label: "seen = {}", state: "idle" }];
  } else if (phase === "end") {
    probePath = [
      { key: "end", label: "遍历 " + nums.length + " 个数", state: "done" },
      { key: "seen", label: "seen " + seenKeys.length + " 项", state: "done" }
    ];
  } else {
    probePath = [
      { key: "i", label: "i=" + i, state: "active" },
      { key: "x", label: "x=" + x, state: "active" },
      { key: "c", label: "补数=" + complement, state: hit ? "done" : "idle" }
    ];
  }

  const sidePanel = [
    { label: "i", value: i >= 0 && i < nums.length ? String(i) : "–", state: "active" },
    { label: "x = nums[i]", value: x === null ? "–" : String(x), state: x === null ? "idle" : "active" },
    { label: "补数 " + target + "-x", value: complement === null ? "–" : String(complement), state: hit ? "done" : "idle" },
    { label: "target", value: String(target) },
    { label: "seen 条目", value: String(seenKeys.length) },
    { label: "答案", value: hit ? "[" + seen[complement] + ", " + i + "]" : "未命中", state: hit ? "done" : "idle" }
  ];

  return {
    type: "hash-map",
    capacity: Math.max(16, nums.length + 8),
    buckets: arrayBuckets.concat(seenBuckets),
    probePath,
    hotKey: phase === "check" || phase === "store" || phase === "hit" ? String(i) : null,
    highlightEntry:
      hit ? { key: String(complement), index: 0 } : stored === null ? null : { key: String(stored), index: 0 },
    sidePanelTitle: "遍历状态",
    sidePanel
  };
}

function contrastVisual(nums, target, pair, sum, phase) {
  const items = nums.map((value, index) => {
    let state = "idle";
    if (pair && (index === pair[0] || index === pair[1])) {
      if (phase === "found" || phase === "end") state = "done";
      else state = index === pair[0] ? "active" : "swap";
    }
    return { value: String(value), label: String(index), state };
  });
  const pointers = pair
    ? [
        { index: pair[0], name: "i", color: "a" },
        { index: pair[1], name: "j", color: "b" }
      ]
    : [];
  const auxRows = [
    { title: "pair", items: pair ? ["i=" + pair[0], "j=" + pair[1]] : ["未开始"] },
    { title: "和值", items: pair ? ["和 " + sum, "目标 " + target] : ["目标 " + target] }
  ];
  return { type: "array", items, pointers, auxRows };
}

function traceGenerateSteps(data) {
  const { nums, target } = data;
  const steps = [];
  const seen = {};
  let found = false;

  // 帧 0：初始化
  steps.push({
    stepIndex: 0,
    title: "初始化：seen 映射为空",
    description: `nums 共有 ${nums.length} 个数，target 为 ${target}；seen 初始为空，遍历到每个下标 i 时，当前数 x 会以 seen[x]=i 的形式入表。`,
    codeLines: { py: [3], js: [3] },
    variables: [
      { name: "nums", value: String(nums.length), changed: false },
      { name: "target", value: String(target), changed: true },
      { name: "seen", value: "{}", changed: true }
    ],
    visual: traceVisual(nums, target, {}, { phase: "init" })
  });

  for (let i = 0; i < nums.length; i += 1) {
    const x = nums[i];
    const complement = target - x;

    // 检查帧：当前数 x，补数 complement
    const checkFrame = {
      stepIndex: steps.length,
      title: `下标 ${i}，当前数 x=${x}，补数 complement=${complement}`,
      description: `遍历到下标 ${i}，当前数是 ${x}，补数是 target - ${x} = ${complement}，检查 seen 中是否存在 ${complement}。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "complement", value: String(complement), changed: true },
        { name: "seen", value: JSON.stringify(seen), changed: false }
      ],
      visual: traceVisual(nums, target, seen, { i, x, complement, phase: "check" })
    };
    steps.push(checkFrame);
    if (i === 0) {
      checkFrame.quizPrompt = {
        question: `当前 x=${x}，补数=${complement}，seen 中还没有 ${complement}，下一步应该？`,
        options: ["存入 seen[" + x + "]=" + 0, "返回答案 [0, 1]", "直接输出 null"],
        answerIndex: 0,
        explanation: "补数还没出现，先把当前数 x 存入 seen，给后面的数查补数。"
      };
    }

    if (Object.prototype.hasOwnProperty.call(seen, complement)) {
      const j = seen[complement];
      steps.push({
        stepIndex: steps.length,
        title: `找到答案：补数 ${complement} 已出现，下标 ${j}`,
        description: `当前数 ${x}，补数 ${complement} 在 seen 下标 ${j}；${x} + ${complement} = ${target}，所以返回 [${j}, ${i}]。`,
        codeLines: { py: [8], js: [8] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "答案", value: `[${j}, ${i}]`, changed: true }
        ],
        visual: traceVisual(nums, target, seen, { i, x, complement, hit: true, phase: "hit" })
      });
      found = true;
      break;
    }

    // 存入帧：seen[x] = i
    seen[x] = i;
    steps.push({
      stepIndex: steps.length,
      title: `存入 seen：seen[${x}] = ${i}`,
      description: `补数 ${complement} 不在 seen 中，所以把当前数 ${x} 和下标 ${i} 存入 seen，seen[${x}] = ${i}。`,
      codeLines: { py: [9], js: [10] },
      variables: [
        { name: "seen", value: JSON.stringify(seen), changed: true }
      ],
      visual: traceVisual(nums, target, seen, { i, x, complement, stored: x, phase: "store" })
    });
  }

  if (!found) {
    steps.push({
      stepIndex: steps.length,
      title: "遍历结束，未找到答案",
      description: `已遍历所有 ${nums.length} 个数，没有两个数的和等于 ${target}，所以无解。`,
      codeLines: { py: [10], js: [12] },
      variables: [
        { name: "seen", value: JSON.stringify(seen), changed: false }
      ],
      visual: traceVisual(nums, target, seen, { i: nums.length, phase: "end" })
    });
  }

  return steps;
}

function contrastGenerateSteps(data) {
  const { nums, target } = data;
  const steps = [];
  const pairs = [];
  for (let i = 0; i < nums.length; i += 1) {
    for (let j = i + 1; j < nums.length; j += 1) {
      pairs.push([i, j]);
    }
  }

  // 帧 0：初始化暴力枚举
  steps.push({
    stepIndex: 0,
    title: "初始化：暴力枚举所有 pair",
    description: `nums 共有 ${nums.length} 个数，target 为 ${target}；暴力方法枚举所有 i<j 的 pair 并比较和。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "nums", value: String(nums.length), changed: false },
      { name: "target", value: String(target), changed: true }
    ],
    visual: contrastVisual(nums, target, null, null, "init")
  });

  let found = null;
  pairs.forEach((p, idx) => {
    const sum = nums[p[0]] + nums[p[1]];
    const frame = {
      stepIndex: steps.length,
      title: `比较 pair (${p[0]}, ${p[1]})，和 sum=${sum}`,
      description: `暴力枚举第 ${idx + 1} 个 pair：下标 ${p[0]} 的值 ${nums[p[0]]} 与下标 ${p[1]} 的值 ${nums[p[1]]}，和为 ${sum}；继续检查后面的 pair。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "i", value: String(p[0]), changed: true },
        { name: "j", value: String(p[1]), changed: true },
        { name: "sum", value: String(sum), changed: true }
      ],
      visual: contrastVisual(nums, target, p, sum, "check")
    };
    steps.push(frame);
    if (idx === 0) {
      frame.quizPrompt = {
        question: `当前比较的 pair 是 (${p[0]}, ${p[1]})，和为 ${sum}，target 为 ${target}，下一步应该？`,
        options: ["继续枚举下一个 pair", "返回当前 pair", "直接输出 null"],
        answerIndex: 0,
        explanation: "当前 pair 的和还没有等于 target，暴力应该继续枚举下一个 pair。"
      };
    }
    if (sum === target && found === null) {
      found = p;
    }
  });

  if (found !== null) {
    steps.push({
      stepIndex: steps.length,
      title: `找到答案：pair (${found[0]}, ${found[1]})，和等于 target`,
      description: `下标 ${found[0]} 的值 ${nums[found[0]]} 与下标 ${found[1]} 的值 ${nums[found[1]]}，和为 ${nums[found[0]] + nums[found[1]]}，等于 target ${target}，所以暴力也找到 pair [${found[0]}, ${found[1]}]。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "答案", value: `[${found[0]}, ${found[1]}]`, changed: true }
      ],
      visual: contrastVisual(nums, target, found, nums[found[0]] + nums[found[1]], "found")
    });
  }

  steps.push({
    stepIndex: steps.length,
    title: "所有组合检查完成",
    description: `共检查 ${pairs.length} 个 pair，没有或有一个 pair 的和等于 target ${target}，暴力枚举结束。`,
    codeLines: { py: [7], js: [10] },
    variables: [
      { name: "pair总数", value: String(pairs.length), changed: false }
    ],
    visual: contrastVisual(
      nums,
      target,
      found,
      found === null ? null : nums[found[0]] + nums[found[1]],
      "end"
    )
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0001",
  number: 1,
  order: 1,
  title: "两数之和",
  difficulty: "简单",
  categoryId: "hash",
  estimatedTime: "20~35 分钟",
  signals: ["两个数和为目标", "找互补搭档", "一次遍历", "空间换时间"],
  tags: ["哈希表", "数组", "查找", "补数"],
  relatedTopicIds: ["06-hash-table"],
  primaryVisualizer: "hash-map",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0001",
  hrefHot: "problem.html?id=lc0001",
  dataFile: "hot100/data/lc0001.js",
  oneLiner: "用哈希表一次遍历，把暴力 O(n²) 的两数之和降成 O(n)。",
  statement: {
    descriptionHtml: "<p>通俗重述：给定一个整数数组 nums 和一个目标值 target，找出数组中两个不同下标处的数，使得这两个数的和正好等于 target；如果存在，返回这两个下标，否则返回 null。</p><p>例子见 examples，约束逐条解释见 constraints，专业词汇见 terms。</p>",
    examples: [
      {
        input: "2,7,11,15,23,31,42,50 | 92",
        output: "[6, 7]",
        explanation: "42 + 50 = 92，下标 6 的值是 42，下标 7 的值是 50，所以返回 [6, 7]。"
      },
      {
        input: "1,2,3,4,5,6,7,8 | 100",
        output: "null（无解）",
        explanation: "遍历所有数后，没有任何两个数的和等于 100，所以无解。"
      }
    ],
    constraints: [
      "nums 至少需要 2 个数，否则不存在两个不同的下标，无解。",
      "nums 中的每个元素与 target 都是整数，允许重复值，重复值也可能组成答案。",
      "nums 长度有上限，超过部分会被解析层拒绝（parseInput 返回 ok:false）。",
      "题目没有保证答案唯一，可能存在多个 pair 满足条件。"
    ],
    terms: ["nums：整数数组", "target：目标和", "下标：元素在 nums 中的位置", "补数：target 减当前元素"]
  },
  hints: [
    "识别题型（recognition）：看到“两个数求和、返回下标”，第一反应是补数：target - x。",
    "找不变量（invariant）：seen 只包含已遍历下标处的数，且每个数只插入一次，不会出现下标重复的条目。",
    "选数据结构（structure）：先遍历一次 nums，对每个 x 查补数，命中则立即返回 [seen[complement], i]，否则把 x 存入 seen。"
  ],
  analogyHtml: "<p>生活类比：你要在两件商品的合计刚好是 target 时找出它们。最省事的方式是用一张“已买清单”——把已经看过的价格记下来，再看当前价格能不能找到补的价格。</p><ul><li>键是价格，值是下标；查补数就是问“这个补的价格已经出现过吗”。</li><li>冲突只是同一个价格出现多次，哈希表仍能查到其中一个下标。</li><li>暴力是把所有组合都列一遍，价格越多越慢。</li></ul>",
  bruteVsOptimalHtml: "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：暴力枚举所有 pair</div><div class=\"compare-body\"><ul><li>两数之和如果用双重循环枚举所有 pair，最坏时间复杂度 O(n²)，n 从 10 涨到 1000 时组合数级下降 100 倍。</li><li>没有利用“直接定位”这一优势，完全忽略了哈希表的核心价值。</li></ul><div class=\"compare-highlight\">冗余来源：枚举 pair 的重复劳动，每个数被多次参与。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：哈希映射一次遍历</div><div class=\"compare-body\"><ul><li>对于每个数 x，查补数 target - x 是否已出现，出现则立即返回 [seen[complement], i]。</li><li>每个数最多查一次补数、存入一次 seen，时间复杂度 O(n)。</li><li>空间用 O(n) 存储 seen 的键与下标。</li></ul><div class=\"compare-highlight\">优化依据：把“是否存在补数”从 O(n) 变成 O(1)。</div></div></div>",
  insightHtml: "<p>核心思想：对每个遍历到的数 x，它的补数是 target - x。如果补数已经在 seen 中，那么 x + 补数 = target，就是答案。</p><p>状态定义：seen 是 { 值 → 下标 } 的映射。转移：遍历下标 i 的数 x 时，先查 target - x，再把 x 以 seen[x]=i 加入 seen。不变量：seen 中的键都是已遍历过的数，且下标唯一且递增。</p><p>为什么正确：假设存在 pair [j, i] 满足 nums[j] + nums[i] = target，且 j < i。到下标 i 时，补数 nums[j] 已经在 seen 中（下标 j），所以会在第 i 个检查处命中，返回 [j, i]。公式：nums[j] + nums[i] = target ⇔ target - nums[i] = nums[j]。</p>",
  proofHtml: "<p>初始化：seen 为空 {}，target 与 nums 已给定。</p><p>保持：每处理一个下标 i 的数 x，先查补数 target - x，命中则返回下标对，否则把 x 存入 seen 映射。</p><p>终止：遍历到数组末尾或命中答案即终止；最坏情况下仍只遍历一次。等价论证：若存在 pair [j, i]，则 target - nums[i] = nums[j] ∈ seen，命中必然发生。</p>",
  walkthroughHtml: "<ol><li>初始化：nums 共有 8 个数，target=92，seen 为空 {}。</li><li>下标 0，x=2，补数 target-2=90，seen 中没有 90。</li><li>存入 seen：seen[2]=0，seen 变为 {\"2\":0}。</li><li>下标 1，x=7，补数=85，seen 中没有 85。</li><li>下标 2，x=11，补数=81，seen 中没有 81。</li><li>下标 6，x=42，补数=50，seen 中还没有 50。</li><li>下标 7，x=50，补数=42，seen 中有 42（下标 6），返回 [6, 7]。</li></ol>",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason: "一次遍历，每个数最多查一次补数并存入一次 seen，总操作数线性增长。",
    prerequisites: ["hash-map"],
    signals: ["两个数和为目标", "找互补搭档", "一次遍历", "空间换时间"]
  },

  figures: [
    {
      id: "fig-two-sum-hash",
      title: "两数之和：哈希映射与遍历视角",
      instruction: "切换以下视角，点击热点查看关键位置的解释。",
      caption: "哈希表把“找补数”变成一次 O(1) 查询，并保留一次遍历的步骤。",
      svgModes: [
        {
          id: "hash-basic",
          label: "哈希映射：seen 与补数",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希映射视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="nums" tabindex="0"><rect x="60" y="70" width="300" height="200" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="210" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">nums：2, 7, 11, 15, 23, 31, 42, 50</text><text x="210" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">target=92，共 8 个数</text></g>
<g class="diagram-hotspot" data-hotspot="seen" tabindex="0"><rect x="400" y="70" width="300" height="200" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="550" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">seen：{}（初始为空）</text><text x="550" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">遍历到下标 0 前</text></g>
<g class="diagram-hotspot" data-hotspot="complement" tabindex="0"><rect x="60" y="290" width="640" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">当前 x=2，补数 complement=90，seen 中没有 90</text></g>
<g class="diagram-hotspot" data-hotspot="target" tabindex="0"><rect x="60" y="18" width="640" height="40" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="42" text-anchor="middle" font-size="12" fill="var(--text-primary)">目标 target=92，两个数之和必须等于 92</text></g>
</svg>`,
          hotspots: [
            { id: "nums", title: "nums 数组", detail: "nums 共 8 个数：2、7、11、15、23、31、42、50，对应下标 0 到 7，每个数都只对应一个下标。target 是 92，其中下标 6 的 42 与下标 7 的 50 相加正好等于 92，所以最终返回下标对 [6, 7]。", relatedFrame: "trace" },
            { id: "seen", title: "seen 映射", detail: "seen 初始为空 {}；遍历时每个数依次入表：seen[2]=0、seen[7]=1、seen[11]=2、seen[15]=3、seen[23]=4、seen[31]=5、seen[42]=6。键是数值，值是下标，查补数时直接按键访问；到下标 7 查 42 时命中 seen[42]=6，返回 [6, 7]。", relatedFrame: "trace" },
            { id: "complement", title: "补数规则", detail: "当前 x=2，补数 complement=92-2=90；90 不在 seen 中，所以这一轮不能命中，只能把 2 以 seen[2]=0 存入哈希表。接着处理下标 1 的数 7，它的补数是 85，同样要再查一次 seen。", relatedFrame: "trace" },
            { id: "target", title: "目标值", detail: "target=92 是本题固定的目标和：任意两个不同下标的数相加必须恰好等于 92。例如 42+50=92 满足条件并返回 [6, 7]；而 2+7=9、11+15=26 都不等于 92，不能作为答案。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        },
        {
          id: "hash-iteration",
          label: "遍历顺序：先查补数，再入 seen",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="遍历顺序视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="iterate" tabindex="0"><rect x="60" y="70" width="640" height="200" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="95" text-anchor="middle" font-size="13" fill="var(--text-primary)">遍历下标 0，x=2，补数=90</text><text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先查补数，再把 x 存入 seen</text></g>
<g class="diagram-hotspot" data-hotspot="store" tabindex="0"><rect x="60" y="290" width="640" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">存入 seen：seen[2]=0</text></g>
<g class="diagram-hotspot" data-hotspot="found" tabindex="0"><rect x="400" y="290" width="300" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="550" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">补数 42 已出现，返回 [6, 7]</text></g>
<g class="diagram-hotspot" data-hotspot="target-iteration" tabindex="0"><rect x="60" y="18" width="640" height="40" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="42" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=92，命中即停止</text></g>
</svg>`,
          hotspots: [
            { id: "iterate", title: "遍历步", detail: "遍历从下标 0 开始：x=2，补数=92-2=90；先在 seen 中查 90，没有找到，所以本轮不返回答案，接着把 x=2 存入 seen，再让下标加一，去处理下一个数 7。", relatedFrame: "trace" },
            { id: "store", title: "入表步", detail: "把当前数 2 和下标 0 写成 seen[2]=0，哈希表从 {} 变成 {2:0}；下一个数 7 的补数是 85，查表时只会比较已有的键 2，因此不会误命中，随后 seen[7]=1 也入表。", relatedFrame: "trace" },
            { id: "found", title: "命中步", detail: "走到下标 7 时 x=50，补数=92-50=42；seen 中已有 seen[42]=6，于是立即返回 [6, 7]。验证一下：42+50=92，而且两个下标 6 和 7 互不相同；这也说明补数先入表、当前数后查询的顺序是正确的。", relatedFrame: "trace" },
            { id: "target-iteration", title: "目标值", detail: "target=92 决定每次查询的补数：x=2 查 90、x=7 查 85、x=11 查 81，一直到 x=50 查 42 才命中。一旦两个数之和等于 92 就停止遍历，不再检查剩余元素。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      beforeAfter: {
        beforeLabel: "哈希映射",
        afterLabel: "遍历顺序",
        sliderLabel: "对比滑杆：拖动查看两种视角的关键位置差异",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"哈希映射\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"遍历顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      legend: [
        { name: "未处理", label: "未处理" },
        { name: "已处理", label: "已处理" }
      ]
    },
    {
      id: "fig-brute-vs-hash",
      title: "暴力枚举 vs 哈希查找",
      instruction: "切换以下视角，并使用前后对比滑杆查看暴力与哈希的结果差异。",
      caption: "暴力枚举是 O(n²) 的重复劳动，哈希查找是 O(n) 的一次遍历。",
      svgModes: [
        {
          id: "brute",
          label: "暴力：枚举所有 pair",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="pairs" tabindex="0"><rect x="60" y="70" width="640" height="200" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="95" text-anchor="middle" font-size="13" fill="var(--text-primary)">暴力枚举 28 个 pair（n=8）</text><text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个 pair 都计算和，然后与 target 比较</text></g>
<g class="diagram-hotspot" data-hotspot="sum" tabindex="0"><rect x="60" y="290" width="640" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">所有 pair 的和都不等于 target=92</text></g>
<g class="diagram-hotspot" data-hotspot="target-brute" tabindex="0"><rect x="60" y="18" width="640" height="40" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="42" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=92，暴力会检查全部 pair</text></g>
<g class="diagram-hotspot" data-hotspot="none" tabindex="0"><rect x="400" y="290" width="300" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="550" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">无匹配，必须检查全部 pair</text></g>
</svg>`,
          hotspots: [
            { id: "pairs", title: "pair 列表", detail: "n=8 时双重循环枚举全部 i<j 的组合，共 C(8,2)=28 个 pair：i=0 时从 (0,1) 排到 (0,7)，再换 i=1 从 (1,2) 排到 (1,7)，依此类推直到最后的 (6,7)。每取一个 pair 就把两个数相加：例如 (0,1) 得 2+7=9、(0,2) 得 2+11=13、(2,3) 得 11+15=26，28 个和逐个算出、一个不漏。", relatedFrame: "contrast" },
            { id: "sum", title: "和比较", detail: "每算出一个和就立刻与 target=92 比较：2+7=9，9≠92；2+11=13，13≠92；11+15=26，26≠92；31+42=73，73≠92。只要不相等就换下一个 pair，直到 (6,7) 算出 42+50=92 才相等并返回 [6, 7]；前面的 27 次加法都白算了，这正是暴力最浪费的地方。", relatedFrame: "contrast" },
            { id: "target-brute", title: "目标值", detail: "在暴力枚举视角下，target=92 是每一轮比较的判定标准：算完 sum 后检查 sum===92，成立才 return [i, j]，否则继续下一对。由于 pair 按字典序排列，42+50=92 恰好落在最后一个 (6,7)，所以即使答案唯一，命中也无法让前面的 27 个 pair 提前结束。", relatedFrame: "contrast" },
            { id: "none", title: "无匹配", detail: "最坏情况是 28 个 pair 的和全都不等于 92：双重循环一对不落地比较完仍无命中，函数返回 null（空答案）。这正对应 O(n²) 的全扫描：n=8 要算 28 次加法，n 翻倍时 pair 数约翻四倍；哈希解法只需 8 次查表就能确认无解，暴力在无匹配时最吃亏。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        },
        {
          id: "hash",
          label: "哈希：seen 中找补数",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="seen" tabindex="0"><rect x="60" y="70" width="640" height="200" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="95" text-anchor="middle" font-size="13" fill="var(--text-primary)">seen 最终包含 7 个键值对</text><text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个数最多存入一次，O(n)</text></g>
<g class="diagram-hotspot" data-hotspot="complement" tabindex="0"><rect x="60" y="290" width="640" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">下标 7，x=50，补数=42 已在 seen，返回 [6, 7]</text></g>
<g class="diagram-hotspot" data-hotspot="found" tabindex="0"><rect x="400" y="290" width="300" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="550" y="310" text-anchor="middle" font-size="12" fill="var(--text-primary)">找到 pair [6, 7]，和=92</text></g>
<g class="diagram-hotspot" data-hotspot="target-hash" tabindex="0"><rect x="60" y="18" width="640" height="40" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="42" text-anchor="middle" font-size="12" fill="var(--text-primary)">target=92，O(n) 即在第 8 步停止</text></g>
</svg>`,
          hotspots: [
            { id: "seen", title: "seen 映射", detail: "seen 最终保存 7 个键值对：2→0、7→1、11→2、15→3、23→4、31→5、42→6；键是已经出现的数值，值是它的下标。下标 7 的 50 查补数 42 时，直接用键 42 定位到 seen[42]=6 并命中，不需要遍历整个映射。", relatedFrame: "trace" },
            { id: "complement", title: "补数查找", detail: "当前 x=50，补数=92-50=42；seen 中已有键 42，对应下标 6，因此立即返回 [6, 7]。对比暴力枚举，哈希只用了 8 次查表和 7 次入表就结束了。", relatedFrame: "trace" },
            { id: "found", title: "命中", detail: "命中的 pair 是 [6, 7]：42+50=92，恰好等于 target。因为 42 在下标 6 时已经存入 seen，下标 7 的 50 只需一次 O(1) 查询就能确定答案，不必回头扫描数组，也不用再比较其他组合。", relatedFrame: "trace" },
            { id: "target-hash", title: "目标值", detail: "target=92 让哈希查找有了明确方向：每遇到一个数 x 就只查 92-x。下标 7 的 50 查 42 命中即停止，不需要像暴力那样再检查其他组合，这就是 O(n) 的来源。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "暴力枚举",
        afterLabel: "哈希查找",
        sliderLabel: "对比滑杆：拖动查看暴力与哈希哪种更快",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力枚举\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"180\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">暴力：枚举 28 个 pair，O(n²)</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"哈希查找\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"180\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">哈希：一次遍历，O(n)，第 8 步命中</text></svg>"
      }
    }
  ],

  scenes: [
    {
      id: "scene-trace-hash",
      title: "哈希映射遍历：seen 记录已遍历的数",
      kind: "trace",
      visualizerType: "hash-map",
      summary: "该场景演示两数之和的哈希映射解法：遍历 nums 一次，用 seen 记录已遍历的数与下标，查补数 target - x 是否已有，并在每个检查帧显示当前补数是否命中。与 contrast 场景暴力枚举所有 pair 的区别在于，哈希解法在每个数上只做一次 O(1) 查询，而暴力解法需要枚举所有组合。",
      presets: [
        { label: "常规：8 个数 target=92", value: "2,7,11,15,23,31,42,50 | 92", explanation: "常规用例，答案 [6,7]，hash 与暴力在最后一步同时命中。" },
        { label: "边界：8 个数 target=15", value: "1,2,3,4,5,6,7,8 | 15", explanation: "边界用例，7+8=15，答案 [6,7]，重复值没有影响查找。" },
        { label: "反直觉：无答案 target=100", value: "1,2,3,4,5,6,7,8 | 100", explanation: "反直觉用例，没有任何两个数之和等于 100，应返回无解 null。" }
      ],
      inputHint: {
        hint: "输入为 逗号分隔的整数 | 目标值，如：2,7,11,15,23,31,42,50 | 92",
        placeholder: "例如: 2,7,11,15,23,31,42,50 | 92",
        example: "2,7,11,15,23,31,42,50 | 92",
        limits: "数组长度 2~20，每个元素与 target 为整数，超出或非法输入返回 ok:false"
      },
      parseInput: parseLc0001Input,
      code: {
        py: "def two_sum_hash(nums, target):\n# 用哈希表 seen 记录每个已遍历数对应的下标\nseen = {}\nfor i, x in enumerate(nums):\n# 当前数 x 的补数是 target - x\ncomplement = target - x\nif complement in seen:\n    return [seen[complement], i]\nseen[x] = i\nreturn None",
        js: "function twoSumHash(nums, target) {\n  // seen 记录每个已遍历数对应的下标\n  const seen = {};\n  for (let i = 0; i < nums.length; i += 1) {\n    const x = nums[i];\n    const complement = target - x;\n    if (complement in seen) {\n      return [seen[complement], i];\n    }\n    seen[x] = i;\n  }\n  return null;\n}"
      },
      lineNotes: {
        py: { "2": "seen 初始化为空字典，后续每处理一个数就写入一个键值对。", "6": "complement = target - x 是补数查找的关键表达式。", "8": "return [seen[complement], i] 在补数已出现时返回下标对。", "9": "seen[x] = i 把当前数与下标存入哈希表。", "10": "return None 表示没有找到答案。" },
        js: { "3": "const seen = {} 初始化为空对象。", "6": "const complement = target - x 计算补数。", "8": "return [seen[complement], i] 返回下标对。", "10": "seen[x] = i 存入当前数和下标。", "12": "return null 表示无解。" }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：seen 只包含已遍历下标处的数，且每个数只插入一次，下标唯一且递增。",
      quizPromptCount: 1,
      ariaLabel: "哈希映射遍历动画舞台：遍历 nums 并维护 seen 映射。"
    },
    {
      id: "scene-contrast-brute",
      title: "暴力枚举 vs 哈希查找",
      kind: "contrast",
      visualizerType: "array",
      summary: "该场景演示暴力枚举与哈希查找的对比：暴力方法按 pair 顺序枚举所有 i<j，逐个比较和，而哈希方法只遍历一次并用 seen 查补数，找到后立即停止。两种方法都能解决问题，但暴力最坏 O(n²)，哈希最坏 O(n)。该场景使用 array 渲染器，每个帧的 visual 类型为 array，适合观察 pair 的顺序与和的变化。",
      presets: [
        { label: "常规：4 个数 target=5", value: "1,2,3,4 | 5", explanation: "常规用例，暴力与哈希都找到 pair [0, 3]，因为 1+4=5。" },
        { label: "边界：4 个 1 target=2", value: "1,1,1,1 | 2", explanation: "边界用例，所有 pair 的和都是 2，暴力找到 pair [0, 1]。" },
        { label: "反直觉：无答案 target=100", value: "1,2,3,4 | 100", explanation: "反直觉用例，4 个数的所有 pair 和都不等于 100，无解。" }
      ],
      inputHint: {
        hint: "输入为 逗号分隔的整数 | 目标值，如：1,2,3,4 | 5",
        placeholder: "例如: 1,2,3,4 | 5",
        example: "1,2,3,4 | 5",
        limits: "数组长度 2~20，每个元素与 target 为整数，超出或非法输入返回 ok:false"
      },
      parseInput: parseLc0001Input,
      code: {
        py: "def find_pair_brute(nums, target):\n    n = len(nums)\n    for i in range(n):\n        for j in range(i + 1, n):\n            if nums[i] + nums[j] == target:\n                return [i, j]\n    return None",
        js: "function findPairBrute(nums, target) {\n  const n = nums.length;\n  for (let i = 0; i < n; i += 1) {\n    for (let j = i + 1; j < n; j += 1) {\n      if (nums[i] + nums[j] === target) {\n        return [i, j];\n      }\n    }\n  }\n  return null;\n}"
      },
      lineNotes: {
        py: { "2": "n = len(nums) 取出数组长度。", "5": "if nums[i] + nums[j] == target 判断 pair 的和。", "6": "return [i, j] 在找到匹配时返回下标对。", "7": "return None 表示没有匹配。" },
        js: { "2": "const n = nums.length 取出数组长度。", "5": "if (nums[i] + nums[j] === target) 判断 pair 的和。", "6": "return [i, j] 返回下标对。", "10": "return null 表示无解。" }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：暴力枚举按字典序覆盖所有 i<j 的 pair，每个 pair 都被比较一次。",
      quizPromptCount: 1,
      ariaLabel: "暴力枚举对比动画舞台：逐个比较 pair 的和。"
    }
  ],

  pitfalls: [
    {
      title: "误以为必须先排序再找",
      badHtml: "<p>错误做法：把 nums 排序后，用双指针从两端向中间移动，试图找到和为 target 的一对数。</p>",
      goodHtml: "<p>正确做法：遍历一次 nums，对每个 x 查补数 target - x 是否已出现，出现则立即返回下标对。</p>",
      badCode: "nums.sort((a, b) => a - b);\nfor (let i = 0, j = nums.length - 1; i < j; i++, j--) {\n  const sum = nums[i] + nums[j];\n  if (sum === target) return [i, j];\n}",
      goodCode: "function twoSumHash(nums, target) {\n  const seen = {};\n  for (let i = 0; i < nums.length; i += 1) {\n    const complement = target - nums[i];\n    if (complement in seen) return [seen[complement], i];\n    seen[nums[i]] = i;\n  }\n}",
      why: "排序会改变下标，而本题要求返回原数组中的下标；而且排序后两端收缩的复杂度也是 O(n log n + n)，没有利用哈希表的 O(1) 查询优势。"
    },
    {
      title: "用嵌套循环 O(n²)",
      badHtml: "<p>错误做法：双重循环枚举所有 pair，再找和为 target 的 pair。</p>",
      goodHtml: "<p>正确做法：哈希表一次遍历，每个数只查一次补数，总复杂度 O(n)。</p>",
      badCode: "for (let i = 0; i < nums.length; i += 1) {\n  for (let j = i + 1; j < nums.length; j += 1) {\n    if (nums[i] + nums[j] === target) return [i, j];\n  }\n}",
      goodCode: "function twoSumHash(nums, target) {\n  const seen = {};\n  for (let i = 0; i < nums.length; i += 1) {\n    const complement = target - nums[i];\n    if (complement in seen) return [seen[complement], i];\n    seen[nums[i]] = i;\n  }\n}",
      why: "n=1000 时暴力 pair 数约 50 万，每个都做加法比较，成本远高于哈希表；而哈希表每个数最多查一次补数，总操作数线性增长。"
    }
  ],
  interview: [
    {
      question: "请用一句话说清两数之和的哈希表思路。",
      answer: "遍历 nums 一次，对每个数 x 查补数 target - x 是否已出现在 seen 中，出现则立即返回 [seen[complement], i]，否则把 x 存入 seen。",
      followUp: "为什么要在存入 x 之前先查补数，而不是先存再查？"
    },
    {
      question: "如果 nums 中有重复元素，例如 [3, 3] target=6，返回什么？",
      answer: "返回 [0, 1]，因为下标 0 的数 3 已经在 seen 中，下标 1 的数 3 的补数 3 存在，所以答案是两个下标。",
      followUp: "重复元素是否会让 seen 的下标冲突？"
    }
  ],
  quiz: [
    {
      question: "两数之和中，遍历到当前数 x 时，应该先查补数 target - x 还是先把 x 存入 seen？",
      options: ["先查补数", "先存入 seen", "两者都做"],
      answerIndex: 0,
      explanation: "补数已经出现过时才能构成答案；还没有出现的补数，先入表才能让后面的下标找到。"
    },
    {
      question: "两数之和的时间复杂度是多少？",
      options: ["O(n)", "O(n log n)", "O(n²)"],
      answerIndex: 0,
      explanation: "每个数最多查一次补数并存入一次 seen，总操作数随 n 线性增长。"
    },
    {
      question: "nums 中有重复值时，例如 [3, 3] target=6，答案的下标是？",
      options: ["[0, 1]", "[1, 0]", "不存在答案"],
      answerIndex: 0,
      explanation: "下标 0 的 3 先入 seen，下标 1 的 3 的补数 3 已出现，返回 [0, 1]。"
    },
    {
      question: "暴力枚举所有 pair 的时间复杂度是多少？",
      options: ["O(n)", "O(n²)", "O(1)"],
      answerIndex: 1,
      explanation: "n 个元素的所有 pair 数约为 n(n-1)/2，最坏 O(n²)。"
    }
  ],
  relatedProblems: [
    { id: "lc0049", reason: "字母异位词分组也是用哈希表一次遍历建立映射并分组计数。" },
    { id: "lc0283", reason: "移动零也是数组操作，需要一次遍历并维护元素相对顺序。" }
  ],
  relatedTopicIds: ["06-hash-table"]
};

export default PROBLEM_DATA;
