/* ==========================================================================
   lc0198.js — LeetCode Hot 100 内容模块（打家劫舍）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：滚动变量 dp；contrast：选/不选决策树 + 记忆化
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0198Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入每家的金额，用逗号分隔，例如：2,7,9,3,1" };
    }
    if (text.length > 240) {
      return { ok: false, error: "输入过长：最多 20 个整数，每个在 0~1000 之间。" };
    }
    const tokens = text.split(/[,，\s]+/).filter((t) => t !== "");
    if (tokens.length < 1) {
      return { ok: false, error: "至少需要 1 户人家的金额。" };
    }
    if (tokens.length > 20) {
      return { ok: false, error: "最多 20 户，便于动画演示。" };
    }
    const nums = [];
    for (const t of tokens) {
      if (!/^\d+$/.test(t)) {
        return { ok: false, error: `“${t}” 不是非负整数，金额只能是非负整数。` };
      }
      const v = Number(t);
      if (!Number.isSafeInteger(v) || v > 1000) {
        return { ok: false, error: "每户金额需在 0~1000 之间。" };
      }
      nums.push(v);
    }
    return { ok: true, data: { nums } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请用逗号分隔的非负整数，例如：2,7,9,3,1" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def rob(nums):",
  "    prev2 = 0",
  "    prev1 = 0",
  "    for i, x in enumerate(nums):",
  "        cur = max(prev1, prev2 + x)",
  "        prev2 = prev1",
  "        prev1 = cur",
  "    return prev1",
].join("\n");

const JS_TRACE = [
  "function rob(nums) {",
  "  let prev2 = 0;",
  "  let prev1 = 0;",
  "  for (let i = 0; i < nums.length; i += 1) {",
  "    const cur = Math.max(prev1, prev2 + nums[i]);",
  "    prev2 = prev1;",
  "    prev1 = cur;",
  "  }",
  "  return prev1;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def rob_tree(i, nums, memo):",
  "    if i >= len(nums):",
  "        return 0",
  "    if i in memo:",
  "        return memo[i]",
  "    skip = rob_tree(i + 1, nums, memo)",
  "    take = nums[i] + rob_tree(i + 2, nums, memo)",
  "    memo[i] = max(skip, take)",
  "    return memo[i]",
].join("\n");

const JS_CONTRAST = [
  "function robTree(i, nums, memo = new Map()) {",
  "  if (i >= nums.length) return 0;",
  "  if (memo.has(i)) return memo.get(i);",
  "  const skip = robTree(i + 1, nums, memo);",
  "  const take = nums[i] + robTree(i + 2, nums, memo);",
  "  const best = Math.max(skip, take);",
  "  memo.set(i, best);",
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

function housesVisual(nums, i, dp, cur) {
  const items = nums.map((v, idx) => ({
    value: String(v),
    label: String(idx),
    state: idx === i ? "active" : idx === i - 1 ? "swap" : idx < i ? "done" : "idle",
  }));
  return {
    type: "array",
    items,
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "dp[i-2]", items: [i >= 2 ? String(dp[i - 2]) : "0"] },
      { title: "dp[i-1]", items: [i >= 1 ? String(dp[i - 1]) : "0"] },
      { title: "dp[i]", items: [cur === undefined ? (i >= 0 ? String(dp[i]) : "-") : String(cur)] },
    ],
  };
}

function treeVisual(nodes, memoEntries, naiveCount, memoCount) {
  return {
    type: "tree",
    nodes: nodes.map((node) => ({
      id: node.id,
      label: node.label,
      parentId: node.parentId,
      side: node.side,
      state: node.state,
      badge: node.badge,
    })),
    sidePanel: [
      { title: "memo 缓存", items: memoEntries.map(([k, v]) => `rob(${k}) = ${v}`) },
      { title: "调用次数", items: [`重复展开 ${naiveCount} 次`, `记忆化 ${memoCount} 次`] },
    ],
  };
}

/* ------------------------------ trace：滚动变量 ------------------------------ */

function traceSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  const dp = new Array(n + 1).fill(0);
  let prev2 = 0;
  let prev1 = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：共 ${n} 户`,
    description: `nums = [${nums.join(", ")}]；dp[0]=0 表示一户都不看，prev2 与 prev1 都设为 0，它们分别代表 dp[i-2] 与 dp[i-1]。`,
    codeLines: { py: [lineOf(PY_T, "prev2 = 0")], js: [lineOf(JS_T, "let prev2 = 0")] },
    variables: [
      { name: "户数", value: String(n), changed: true },
      { name: "prev2", value: "0", changed: true },
      { name: "prev1", value: "0", changed: true },
    ],
    visual: housesVisual(nums, -1, dp, 0),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    push({
      title: `i=${i}：看第 ${i} 户，金额 ${x}`,
      description: `站在第 ${i} 户门口：不偷它，最多拿到 prev1=${prev1}；偷它，就要跳过第 ${i - 1} 户，拿到 prev2 + ${x} = ${prev2 + x}。`,
      codeLines: { py: [lineOf(PY_T, "for i, x")], js: [lineOf(JS_T, "for (let i = 0")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "prev1", value: String(prev1), changed: false },
        { name: "prev2", value: String(prev2), changed: false },
      ],
      visual: housesVisual(nums, i, dp, prev1),
    });

    const cur = Math.max(prev1, prev2 + x);
    const take = prev2 + x;
    const frame = {
      title: `比较：不偷 ${prev1} vs 偷 ${prev2}+${x}=${take} → cur=${cur}`,
      description: `两者取较大值 ${cur}：${take >= prev1 ? `偷这户更划算（${take} >= ${prev1}）` : `不偷更划算（${prev1} > ${take}）`}；dp[${i + 1}] 记录前 ${i + 1} 户能拿到的最大金额。`,
      codeLines: { py: [lineOf(PY_T, "cur = max")], js: [lineOf(JS_T, "const cur = Math.max")] },
      variables: [
        { name: "不偷", value: String(prev1), changed: false },
        { name: "偷", value: String(take), changed: true },
        { name: "cur", value: String(cur), changed: true },
      ],
      visual: housesVisual(nums, i, dp, cur),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `第 ${i} 户金额 ${x}，为什么“偷”的方案是 prev2 + ${x} 而不是 prev1 + ${x}？`,
        options: [
          `偷了第 ${i} 户就不能偷第 ${i - 1} 户，只能接 dp[i-2]=prev2=${prev2}`,
          "因为 prev1 一定更大",
          "因为金额要取平方",
        ],
        answerIndex: 0,
        explanation: `相邻房屋会触发警报，偷第 ${i} 户必须跳过第 ${i - 1} 户，所以接的是 prev2=${prev2}，得到 ${take}。`,
      };
      quizDone = true;
    }
    push(frame);

    dp[i + 1] = cur;
    prev2 = prev1;
    prev1 = cur;
    push({
      title: `滚动：prev2=${prev2}，prev1=${prev1}`,
      description: `把 prev1 的旧值 ${prev2} 交给 prev2，再把 cur=${cur} 交给 prev1；下一户 i=${i + 1} 会用到这两个新值，dp 数组此时为 [${dp.slice(0, i + 2).join(", ")}]。`,
      codeLines: { py: [lineOf(PY_T, "prev2 = prev1")], js: [lineOf(JS_T, "prev2 = prev1")] },
      variables: [
        { name: "prev2", value: String(prev2), changed: true },
        { name: "prev1", value: String(prev1), changed: true },
      ],
      visual: housesVisual(nums, i, dp, cur),
    });
  }

  push({
    title: `结束：返回 ${prev1}`,
    description: `所有 ${n} 户都考虑完，prev1=${prev1} 就是答案；dp 数组为 [${dp.join(", ")}]，每一项都不小于前一项，说明金额只会累积不会减少。`,
    codeLines: { py: [lineOf(PY_T, "return prev1")], js: [lineOf(JS_T, "return prev1")] },
    variables: [
      { name: "答案", value: String(prev1), changed: true },
      { name: "dp", value: dp.join(","), changed: false },
    ],
    visual: housesVisual(nums, n - 1, dp, prev1),
  });

  const closers = [
    {
      title: "为什么状态只需要两个数",
      description: `dp[i] 只依赖 dp[i-1] 与 dp[i-2]，更早的值不会再被读取；所以 ${n + 1} 个格子的 dp 数组可以压缩成 prev2、prev1 两个变量。`,
      py: "prev2 = prev1", js: "prev2 = prev1",
    },
    {
      title: "为什么不能贪心偷最大",
      description: `以 [2,7,9,3,1] 为例，贪心先偷 9 会错过 2+9+1=12；当前最优 ${prev1} 来自整体权衡，而不是每一户单独的最大值。`,
      py: "cur = max", js: "const cur = Math.max",
    },
    {
      title: "相邻约束的含义",
      description: "偷了第 i 户就不能偷第 i-1 户，但可以偷第 i-2 户；这正是转移里“偷”的分支接 prev2 而不是 prev1 的原因。",
      py: "cur = max", js: "const cur = Math.max",
    },
    {
      title: "首户与空集",
      description: `第 0 户时 prev2=0、prev1=0，偷与不偷分别是 ${nums[0]} 和 0；若没有任何房屋，答案就是 0，代码同样成立。`,
      py: "prev1 = cur", js: "prev1 = cur",
    },
    {
      title: "不变量检查",
      description: `每轮结束，prev1 = dp[i+1]，prev2 = dp[i]；当前 prev1=${prev1}、prev2=${prev2}，与 dp 数组最后两项一致。`,
      py: "prev1 = cur", js: "prev1 = cur",
    },
    {
      title: "复杂度",
      description: `n=${n} 户只扫一遍，时间 O(n)；只用了两个额外变量，空间 O(1)，dp 数组仅用于演示。`,
      py: "return prev1", js: "return prev1",
    },
    {
      title: "全部为零",
      description: "若每户金额都是 0，偷与不偷都得 0，答案保持 0；代码不会把空集误算成有收益。",
      py: "cur = max", js: "const cur = Math.max",
    },
    {
      title: "结果与决策树一致",
      description: `递归版枚举所有不偷相邻的组合，最优值同样是 ${prev1}；滚动 DP 只是把重复子问题合并，答案不会变。`,
      py: "return prev1", js: "return prev1",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(prev1), changed: false }],
      visual: housesVisual(nums, n - 1, dp, prev1),
    });
  }

  return steps;
}

/* ------------------------------ contrast：决策树 + 记忆化 ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  const nodes = [];
  const memo = new Map();
  const multiplicity = new Map();
  let nodeSeq = 0;
  let memoCalls = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  // 朴素决策树的节点数：每个状态 i 出现次数 mult(i) = mult(i-1) + mult(i-2)
  const countMult = (i) => {
    if (i >= n) return 1;
    if (multiplicity.has(i)) return multiplicity.get(i);
    const v = countMult(i + 1) + countMult(i + 2);
    multiplicity.set(i, v);
    return v;
  };
  countMult(0);
  const naiveCount = multiplicity.get(0) || 1;

  const memoEntries = () => [...memo.entries()].sort((a, b) => a[0] - b[0]);
  const visual = () => treeVisual(nodes, memoEntries(), naiveCount, memoCalls);

  const expand = (i, parentId, side) => {
    const id = `rob${i}-${nodeSeq}`;
    nodeSeq += 1;
    const hit = memo.has(i);
    memoCalls += 1;
    nodes.push({
      id,
      label: `rob(${i})`,
      parentId,
      side,
      badge: i >= n ? "越界=0" : hit ? `命中 ${memo.get(i)}` : `区间 ${i}..${n - 1}`,
      state: hit ? "swap" : i >= n ? "done" : "active",
    });
    push({
      title: hit ? `rob(${i}) 命中缓存` : i >= n ? `rob(${i})：越界，返回 0` : `rob(${i})：考虑第 ${i} 户起`,
      description: hit
        ? `rob(${i}) 之前已经算过，memo 里存着 ${memo.get(i)}，直接返回；若不缓存，这棵子树在朴素递归里会重复展开 ${multiplicity.get(i) || 1} 次。`
        : i >= n
          ? `下标 ${i} 已经超出 ${n} 户的范围，没有房子可偷，返回 0；这是递归的终止条件。`
          : `从第 ${i} 户开始：不偷它转到 rob(${i + 1})，偷它拿到 ${nums[i]} 并转到 rob(${i + 2})，两者取最大。`,
      codeLines: hit
        ? { py: [lineOf(PY_C, "if i in memo")], js: [lineOf(JS_C, "if (memo.has(i))")] }
        : { py: [lineOf(PY_C, "skip = rob_tree")], js: [lineOf(JS_C, "const skip")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "memo", value: `{${memoEntries().map(([a, b]) => `${a}:${b}`).join(", ")}}`, changed: false },
        { name: "记忆化调用", value: String(memoCalls), changed: true },
      ],
      visual: visual(),
    });

    if (hit) return memo.get(i);
    if (i >= n) {
      memo.set(i, 0);
      return 0;
    }

    const skip = expand(i + 1, id, "left");
    const take = nums[i] + expand(i + 2, id, "right");
    const best = Math.max(skip, take);
    memo.set(i, best);
    for (const node of nodes) if (node.id === id) node.state = "done";
    push({
      title: `rob(${i}) = max(不偷 ${skip}, 偷 ${nums[i]}+${take - nums[i]}=${take}) = ${best}`,
      description: `左分支不偷第 ${i} 户得到 ${skip}，右分支偷第 ${i} 户得到 ${nums[i]} + ${take - nums[i]} = ${take}；取较大者 ${best} 写回 memo[${i}]。`,
      codeLines: { py: [lineOf(PY_C, "memo[i] = max")], js: [lineOf(JS_C, "memo.set(i, best)")] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "skip", value: String(skip), changed: true },
        { name: "take", value: String(take), changed: true },
        { name: "best", value: String(best), changed: true },
      ],
      visual: visual(),
    });
    return best;
  };

  push({
    title: `从 rob(0) 开始，共 ${n} 户`,
    description: `决策树把“偷/不偷”的每种组合都列出来，不同分支会在同一个下标汇合；朴素展开约 ${naiveCount} 个节点，记忆化后每个下标只算一次。`,
    codeLines: { py: [lineOf(PY_C, "def rob_tree")], js: [lineOf(JS_C, "function robTree")] },
    variables: [
      { name: "户数", value: String(n), changed: true },
      { name: "朴素节点", value: String(naiveCount), changed: true },
    ],
    visual: visual(),
  });

  const answer = expand(0, null, null);

  push({
    title: `完成：最大金额 ${answer}`,
    description: `记忆化只调用 ${memoCalls} 次，朴素展开需要 ${naiveCount} 个节点；最终答案 ${answer} 与滚动 dp 的结果一致。`,
    codeLines: { py: [lineOf(PY_C, "return memo[i]")], js: [lineOf(JS_C, "return best")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "记忆化调用", value: String(memoCalls), changed: true },
    ],
    visual: visual(),
  });

  const last = steps[steps.length - 1];
  if (last && !steps.some((s) => s.quizPrompt)) {
    last.quizPrompt = {
      question: `rob(${0}) 的两个分支分别是什么？`,
      options: [
        `不偷第 0 户：rob(1)；偷第 0 户：${nums[0]} + rob(2)`,
        "只偷第 0 户，不考虑后面",
        "先偷第 1 户再偷第 0 户",
      ],
      answerIndex: 0,
      explanation: `相邻不能同偷，所以偷第 0 户后只能从第 2 户继续；不偷则从第 1 户继续，两者取最大得到 ${answer}。`,
    };
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="打家劫舍决策树">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [2,7,9,3,1]：每层决定“偷”或“不偷”</text>
  <g data-hotspot="hs-root">
    <rect x="320" y="62" width="120" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="83" text-anchor="middle" font-size="12" fill="var(--text-primary)">rob(0) 区间 0~4</text>
  </g>
  <line x1="380" y1="96" x2="280" y2="134" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="96" x2="480" y2="134" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-skip">
    <rect x="200" y="134" width="160" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="280" y="155" text-anchor="middle" font-size="12" fill="var(--text-primary)">不偷 0 → 看 rob(1)</text>
  </g>
  <g data-hotspot="hs-take">
    <rect x="400" y="134" width="190" height="34" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="495" y="155" font-size="12" fill="var(--text-primary)" text-anchor="middle">偷 0：得 2 → 看 rob(2)</text>
  </g>
  <g data-hotspot="hs-merge">
    <rect x="120" y="206" width="240" height="52" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="240" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">rob(2) 被两条路径共享</text>
    <text x="240" y="246" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不偷 1 与偷 0 都会到这里</text>
  </g>
  <g data-hotspot="hs-best">
    <text x="640" y="200" font-size="13" fill="var(--text-primary)" text-anchor="middle">最优：2 + 9 + 1 = 12</text>
    <text x="640" y="222" font-size="11" fill="var(--text-secondary)" text-anchor="middle">对应下标 0、2、4</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="打家劫舍状态定义">
  <text x="380" y="30" text-anchor="middle" font-size="16" fill="#333" font-weight="700">状态与转移</text>
  <g>
    <rect x="60" y="70" width="180" height="70" rx="10" fill="#e8f0fe" stroke="#4a7bd0" stroke-width="2"/>
    <text x="150" y="98" text-anchor="middle" font-size="13" fill="#1a3a6b">dp[i-2]</text>
    <text x="150" y="120" text-anchor="middle" font-size="11" fill="#3a5a8b">前 i-2 户最优</text>
  </g>
  <g data-hotspot="hs-state-def">
    <rect x="290" y="70" width="180" height="70" rx="10" fill="#fff3e0" stroke="#d08a2e" stroke-width="2"/>
    <text x="380" y="98" text-anchor="middle" font-size="13" fill="#5a3a0b">dp[i-1]</text>
    <text x="380" y="120" text-anchor="middle" font-size="11" fill="#7a5a2b">前 i-1 户最优</text>
  </g>
  <g data-hotspot="hs-state-cur">
    <rect x="520" y="70" width="180" height="70" rx="10" fill="#e6f4ea" stroke="#3a8a4a" stroke-width="2"/>
    <text x="610" y="98" text-anchor="middle" font-size="13" fill="#1a4a2b">dp[i]</text>
    <text x="610" y="120" text-anchor="middle" font-size="11" fill="#3a6a4b">前 i 户最优</text>
  </g>
  <g data-hotspot="hs-no-take">
    <rect x="60" y="180" width="300" height="60" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="210" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">不偷第 i 户：dp[i] = dp[i-1]</text>
    <text x="210" y="224" text-anchor="middle" font-size="11" fill="var(--text-secondary)">直接继承前一户的最优</text>
  </g>
  <g data-hotspot="hs-take">
    <rect x="400" y="180" width="300" height="60" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="550" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">偷第 i 户：dp[i] = dp[i-2] + nums[i]</text>
    <text x="550" y="224" text-anchor="middle" font-size="11" fill="var(--text-secondary)">跳过相邻的第 i-1 户</text>
  </g>
  <g data-hotspot="hs-max">
    <rect x="60" y="272" width="640" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="302" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[i] = max(dp[i-1], dp[i-2] + nums[i])，两分支取最大</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="打家劫舍 dp 数组">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [2,7,9,3,1] 对应的 dp：0、2、7、11、11、12</text>
  <g data-hotspot="hs-dp-row">
    <rect x="60" y="70" width="100" height="46" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="110" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">0</text>
    <text x="110" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[0]</text>
    <rect x="170" y="70" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="220" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <text x="220" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[1]</text>
    <rect x="280" y="70" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="330" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
    <text x="330" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[2]</text>
    <rect x="390" y="70" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="440" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">11</text>
    <text x="440" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[3]</text>
    <rect x="500" y="70" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="550" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">11</text>
    <text x="550" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[4]</text>
    <rect x="610" y="70" width="100" height="46" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="660" y="99" text-anchor="middle" font-size="14" fill="var(--text-primary)">12</text>
    <text x="660" y="134" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[5]</text>
  </g>
  <g data-hotspot="hs-dp-source">
    <text x="380" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[3] = max(dp[2]=7, dp[1]+9=11) = 11</text>
    <text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[5] = max(dp[4]=11, dp[3]+1=12) = 12</text>
  </g>
  <g data-hotspot="hs-dp-why">
    <rect x="60" y="240" width="300" height="58" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="210" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[i-1]：不偷 i</text>
    <text x="210" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">保留前 i-1 户的最优</text>
  </g>
  <g data-hotspot="hs-dp-take">
    <rect x="380" y="240" width="320" height="58" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[i-2] + nums[i-1]：偷 i</text>
    <text x="540" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">跳过 i-1，接上 i-2</text>
  </g>
  <g data-hotspot="hs-dp-monotone">
    <rect x="60" y="312" width="640" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1"/>
    <text x="380" y="329" text-anchor="middle" font-size="11" fill="var(--text-primary)">dp 单调不减：多一户最多多一种选择，不会变差</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="滚动变量">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">两个变量滚动：prev2 = dp[i-2]，prev1 = dp[i-1]</text>
  <g data-hotspot="hs-roll-before">
    <rect x="70" y="80" width="280" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="210" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">prev2 = 7</text>
    <text x="210" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对应 dp[3] 之前的值</text>
  </g>
  <g data-hotspot="hs-roll-prev1">
    <rect x="410" y="80" width="280" height="70" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="550" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">prev1 = 11</text>
    <text x="550" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对应 dp[4] 的值</text>
  </g>
  <g data-hotspot="hs-roll-cur">
    <rect x="240" y="180" width="280" height="64" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="206" text-anchor="middle" font-size="14" fill="var(--text-primary)">cur = max(11, 7 + 3) = 11</text>
    <text x="380" y="226" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 3 户金额 3：偷不偷都是 11</text>
  </g>
  <g data-hotspot="hs-roll-assign">
    <rect x="70" y="270" width="620" height="46" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">更新：prev2 ← prev1(11)，prev1 ← cur(11)，下一户从这两个值继续</text>
  </g>
  <g data-hotspot="hs-roll-space">
    <text x="380" y="340" text-anchor="middle" font-size="11" fill="var(--text-muted)">只占 3 个变量，空间 O(1)，与 dp 数组结果相同</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0198",
  number: 198,
  title: "打家劫舍",
  difficulty: "中等",
  categoryId: "dp",
  order: 83,
  oneLiner: "每户只有偷或不偷，偷了就不能偷相邻户，于是 dp[i] 取两种选择的最大值。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：一条街上排列着若干户人家，第 i 户藏有金额 nums[i]。小偷不能进入相邻的两户（否则触发警报），问一夜最多能偷到多少钱。可以一家都不偷，也可以跳过任意多户，只要没有两户相邻。</p><p>关键是把“偷到第 i 户为止”的最优值记下来：对第 i 户，要么不偷，答案继承前 i-1 户的最优；要么偷，就跳过第 i-1 户，接上前 i-2 户的最优再加上本户金额。两者取最大。</p>",
    examples: [
      {
        input: "nums = [2,7,9,3,1]",
        output: "12",
        explanation: "偷下标 0、2、4：2+9+1=12；也可以偷 1、3 得 10，都不如 12。",
      },
      {
        input: "nums = [5,5]",
        output: "5",
        explanation: "两户相邻只能偷一户，取最大值 5；dp[1]=5，dp[2]=max(5, 0+5)=5。",
      },
      {
        input: "nums = [2,1,1,2]",
        output: "4",
        explanation: "偷首尾两户 2+2=4；中间两户相邻不能同时偷。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 100：线性规模，O(n) 的 DP 足够；动画最多演示 20 户。",
      "0 <= nums[i] <= 400：金额非负，所以 dp 单调不减，多考虑一户不会让答案变差。",
      "不能偷相邻两户：这是转移中“偷”的分支只能接 dp[i-2] 的原因。",
      "答案可能为 0：所有金额为 0（或只有 0）时返回 0，不偷也是一种合法方案。",
      "只需要返回最大金额，不需要给出具体偷了哪几户；若需要方案，可以额外记录选择。",
    ],
    terms: [
      "dp[i]：只考虑前 i 户（下标 0~i-1）能偷到的最大金额。",
      "不偷转移：dp[i] = dp[i-1]。",
      "偷转移：dp[i] = dp[i-2] + nums[i-1]。",
      "滚动变量：dp[i] 只依赖前两项，可用 prev2、prev1 代替整个数组。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：每户只有“选/不选”两种决策，且选择之间有相邻限制，是典型的线性动态规划；不要试图贪心选当前最大金额。",
    "第 2 层 · 不变量（invariant）：处理到第 i 户时，dp[i-1] 是前 i-1 户的最优，dp[i-2] 是前 i-2 户的最优；本轮答案一定由这两个值之一推出。",
    "第 3 层 · 结构（structure）：一个 dp 数组即可；由于只依赖前两项，用两个变量滚动更新，注意先保存旧 prev1 再赋值。",
  ],

  analogyHtml:
    "<p>生活类比：你沿着一条街逐户拜访，手里只有两个数字：上上户之前的最优收获、上一户之前的最优收获。走到当前户时，你只需比较“不进这一户（保持上一户的收获）”与“进这一户（用上上户的收获加上本户金额）”。街道是单向的，走过一户就不再回头，所以两个数字足够，不需要记住整条街的选择。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有不相邻子集</div><div class=\"compare-body\"><ul><li>对每户决定偷或不偷，检查是否相邻，取金额最大的合法方案。</li><li>时间约 O(2^n)：n=100 时完全不可行。</li><li>大量分支在同一个下标汇合，却各自从头计算。</li></ul><div class=\"compare-highlight\">冗余来源：从第 i 户往后的最优只与 i 有关，与之前怎么选无关。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：线性 dp / 滚动变量</div><div class=\"compare-body\"><ul><li>dp[i]=max(dp[i-1], dp[i-2]+nums[i-1])。</li><li>时间 O(n)、空间 O(1)，100 户只需 100 轮。</li><li>无后效性：一旦确定到第 i 户，前缀的最优值就是唯一需要携带的信息。</li></ul><div class=\"compare-highlight\">优化依据：每个状态只依赖前两个状态，重复子树被合并成一次计算。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示只考虑下标 0~i-1 的房屋时能偷到的最大金额。</p><p>转移：第 i-1 户有两种命运。不偷它：dp[i]=dp[i-1]；偷它：第 i-2 户必须没偷，dp[i]=dp[i-2]+nums[i-1]。取最大。</p><p>为什么正确：任何合法方案对最后一户要么偷要么不偷，恰好落入两类之一；两类的最优值分别由 dp[i-1] 与 dp[i-2] 给出，因此取最大覆盖全部合法方案，且不会产生相邻冲突。</p>",

  proofHtml:
    "<p>初始化：dp[0]=0（没有房子，金额 0），dp[1]=nums[0]（只有第一户，偷它最优）。</p><p>保持：假设 dp[i-1]、dp[i-2] 都是对应前缀的最优。对第 i 户，任何合法方案若不包含它，金额不超过 dp[i-1]；若包含它，则不能包含第 i-1 户，金额不超过 dp[i-2]+nums[i-1]。两者取最大恰好覆盖所有方案。</p><p>终止：i=n 时 dp[n] 就是全部房屋的最优值；整个过程没有遗漏相邻约束。</p>",

  walkthroughHtml:
    "<ol><li>nums=[2,7,9,3,1]，prev2=0、prev1=0。</li><li>i=0，x=2：cur=max(0, 0+2)=2；prev2=0、prev1=2。</li><li>i=1，x=7：cur=max(2, 0+7)=7；prev2=2、prev1=7。</li><li>i=2，x=9：cur=max(7, 2+9)=11；prev2=7、prev1=11。</li><li>i=3，x=3：cur=max(11, 7+3)=11；prev2=11、prev1=11。</li><li>i=4，x=1：cur=max(11, 11+1)=12；prev2=11、prev1=12。</li><li>返回 12，对应下标 0、2、4 的 2+9+1。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（滚动变量）/ O(n)（dp 数组）",
    best: "O(n)：每户都要看一次。",
    worst: "O(n)：每户常数次比较。",
    amortized: "O(n)：每户恰好一次转移。",
    reason: "循环 n 次，每次一次加法一次比较；滚动变量只占常数空间，dp 数组版本额外占 n+1 个格子。",
    prerequisites: ["无后效性", "相邻约束", "取最大转移"],
    signals: ["不能连续选择", "最大金额", "选或不选", "线性 dp"],
  },

  figures: [
    {
      id: "fig-decision-tree",
      title: "选或不选：决策树与状态定义",
      instruction: "切换“决策树 / 状态转移”两个视角，点击热点查看偷与不偷的分支，并拖动滑杆对比朴素枚举与记忆化。",
      caption: "同一后缀状态被多条路径共享，缓存后只需算一次。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-tree",
          label: "决策树：偷/不偷分支",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-root",
              title: "根状态 rob(0)",
              detail: "从下标 0 开始，区间是 0~4；根的答案等于“不偷第 0 户”和“偷第 0 户”两条分支的最大值，而不是单独某一户的金额。",
            },
            {
              id: "hs-skip",
              title: "不偷分支",
              detail: "不偷第 0 户时，第 1 户仍可偷，问题变成 rob(1)；这条分支不会增加金额，但保留了后面所有选择，它与偷分支会在 rob(2) 之后共享同一批子问题。",
            },
            {
              id: "hs-take",
              title: "偷分支",
              detail: "偷第 0 户立即得到 2，同时第 1 户被禁止，只能从第 2 户继续 rob(2)；所以偷分支的金额是 2 + rob(2)，两条分支在下标 2 处汇合。",
            },
            {
              id: "hs-merge",
              title: "状态汇合",
              detail: "rob(2) 既可能来自“不偷 1”，也可能来自“偷 0 后跳过 1”；同一个下标的后缀最优只算一次，这就是记忆化能省时间的根本原因，两种路径答案必然一致。",
            },
            {
              id: "hs-best",
              title: "最优方案",
              detail: "整棵树的最优值是 12，来自偷下标 0、2、4 的 2+9+1；决策树会枚举所有合法组合，而 dp 只保留每个下标的最优值，两者最终答案完全相同。",
            },
          ],
          beforeAfter: {
            beforeLabel: "朴素决策树",
            afterLabel: "记忆化",
            sliderLabel: "拖动滑杆对比重复展开与缓存",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"朴素决策树\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">朴素枚举：同一后缀被反复展开</text><rect x=\"90\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"175\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(2) × 2</text><rect x=\"295\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(3) × 3</text><rect x=\"500\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"585\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(4) × 5</text><text x=\"380\" y=\"230\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">节点数随户数指数增长，n=100 时无法计算</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"记忆化\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">记忆化：每个下标只展开一次</text><rect x=\"90\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"175\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(2) × 1</text><rect x=\"295\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(3) × 1</text><rect x=\"500\" y=\"100\" width=\"170\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"585\" y=\"135\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">rob(4) × 1</text><text x=\"380\" y=\"230\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">memo 命中后直接返回，复杂度降到 O(n)</text></svg>",
          },
        },
        {
          id: "mode-state",
          label: "状态转移：偷与不偷",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-state-def",
              title: "dp[i-1] 的含义",
              detail: "dp[i-1] 是只考虑前 i-1 户的最优金额；它已经包含了“第 i-2 户偷没偷”的所有决策，所以可以直接作为不偷第 i 户时的答案。",
            },
            {
              id: "hs-state-cur",
              title: "dp[i] 的含义",
              detail: "dp[i] 是前 i 户的最优金额；它要么等于 dp[i-1]，要么等于 dp[i-2] 加上第 i 户金额，取两者较大者，因此每一格只需要左侧两格的信息。",
            },
            {
              id: "hs-no-take",
              title: "不偷第 i 户",
              detail: "不偷时第 i-1 户的约束完全不受影响，最优值原样继承：dp[i]=dp[i-1]。例如 [2,7,9] 中不偷 9 仍能得到 7，这一项保证不会因为当前户而丢掉更早的更好方案。",
            },
            {
              id: "hs-take",
              title: "偷第 i 户",
              detail: "偷第 i 户就不能偷第 i-1 户，只能接 dp[i-2]：dp[i]=dp[i-2]+nums[i-1]。例如第 3 户金额 9 时是 2+9=11，而不是 7+9=16，因为 7 那户与 9 相邻；这就是无后效性，只要知道前 i-2 户的最优，就不必关心中间那户的具体选择。",
            },
            {
              id: "hs-max",
              title: "取最大",
              detail: "两类方案互斥且覆盖全部合法方案，所以 dp[i]=max(...) 既不重复也不遗漏；这也是无后效性的体现：只需要前两个状态。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-dp-rolling",
      title: "dp 数组与两个变量",
      instruction: "切换“dp 数组 / 滚动变量”两个视角，点击热点查看每个值的来源与更新顺序。",
      caption: "dp 单调不减，每格只需前两格。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-dp",
          label: "dp 数组：每格来源",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-dp-row",
              title: "dp 行",
              detail: "dp = [0,2,7,11,11,12]；dp[0]=0 是空集，dp[1]=2 只考虑第 0 户，dp[2]=7 表示前两户最多偷 7 而不是 2+7，因为两户相邻只能选一户；数组长度是户数加一，最后一项就是答案。",
            },
            {
              id: "hs-dp-source",
              title: "来源对照",
              detail: "dp[3]=max(dp[2]=7, dp[1]+9=11)=11；dp[5]=max(dp[4]=11, dp[3]+1=12)=12；每格只读前两格，箭头不需要跨更远，也不会出现环；如果某一格反而小于前一格，就说明转移写错了。",
            },
            {
              id: "hs-dp-why",
              title: "不偷的来源",
              detail: "不偷第 i 户时答案至少是前 i-1 户的最优 dp[i-1]；这一项保证我们不会因为要偷当前户而丢掉更早的更好方案。",
            },
            {
              id: "hs-dp-take",
              title: "偷的来源",
              detail: "偷第 i 户必须跳过第 i-1 户，所以接 dp[i-2] 再加本户金额；若接 dp[i-1] 就会把相邻两户都算进去，触发警报，答案也会偏大。",
            },
            {
              id: "hs-dp-monotone",
              title: "单调性",
              detail: "金额非负，多一户最多多一个选择，dp 不会变小；图中 0、2、7、11、11、12 确实单调不减，可以用这一点检查实现是否出错。",
            },
          ],
        },
        {
          id: "mode-rolling",
          label: "滚动变量：更新顺序",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-roll-before",
              title: "prev2",
              detail: "prev2 保存 dp[i-2]；处理第 3 户时它是 dp[2]=7，正好是“偷第 3 户”时要接上的旧值，也解释了为什么偷的分支要跳过一户；它只会在更新时被 prev1 覆盖。",
            },
            {
              id: "hs-roll-prev1",
              title: "prev1",
              detail: "prev1 保存 dp[i-1]=11；处理第 3 户时它是“不偷”分支的候选值，也是更新后要交给 prev2 的值，两个变量一前一后像传送带，每轮结束后它都等于当前最优。",
            },
            {
              id: "hs-roll-cur",
              title: "cur",
              detail: "cur=max(11, 7+3)=11；第 3 户金额 3，偷它得 10 反而更小，所以答案保持 11，说明并不是每一户都值得偷；这就是当前户的最终贡献。",
            },
            {
              id: "hs-roll-assign",
              title: "赋值顺序",
              detail: "先 prev2=prev1，再 prev1=cur；顺序反了会让 prev2 丢掉 dp[i-2]，下一轮“偷”的分支就用错值，答案可能偏大；必要时可以用临时变量先保存旧值。",
            },
            {
              id: "hs-roll-space",
              title: "空间收益",
              detail: "dp 数组需要 n+1 个格子，滚动变量只要 3 个；对 n=100 来说节省 98 个格子，且每一步结果与数组版本完全相同，内存占用与户数无关。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-rob",
      title: "主解法：滚动变量线性 dp",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示打家劫舍主解法：逐户计算“不偷=prev1”与“偷=prev2+金额”，取最大得到 cur，再滚动更新 prev2、prev1。每帧显示当前户、两个分支与 dp 前缀，最后返回最大金额。与 contrast 场景相比，本场景是自底向上的一遍扫描。",
      presets: [
        { label: "常规：[2,7,9,3,1]", value: "2,7,9,3,1", explanation: "答案 12，来自下标 0、2、4 的 2+9+1。" },
        { label: "边界：两户相同", value: "5,5", explanation: "相邻只能偷一户，答案 5；验证 prev2 与 prev1 的交接。" },
        { label: "反直觉：[2,1,1,2]", value: "2,1,1,2", explanation: "答案 4，首尾两户都偷；中间的 1 再大也不能连偷。" },
      ],
      inputHint: {
        hint: "输入每户金额，用逗号分隔，例如：2,7,9,3,1",
        placeholder: "例如：2,7,9,3,1",
        example: "2,7,9,3,1",
        limits: "1~20 个非负整数（0~1000）；空串、非整数、负数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0198Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "dp[i-2] 的滚动值。",
          3: "dp[i-1] 的滚动值。",
          4: "逐户扫描。",
          5: "偷与不偷取最大。",
          6: "旧 prev1 交给 prev2。",
          7: "cur 成为新的 prev1。",
          8: "返回最终答案。",
        },
        js: {
          2: "dp[i-2] 初值。",
          3: "dp[i-1] 初值。",
          4: "逐户遍历。",
          5: "两类选择取最大。",
          6: "滚动 prev2。",
          7: "滚动 prev1。",
          9: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每轮结束时 prev1 = 前 i+1 户最优，prev2 = 前 i 户最优，且两者都来自合法方案。",
      quizPromptCount: 1,
      ariaLabel: "打家劫舍动画舞台：房屋金额行、当前户、偷与不偷两个分支及 dp 前缀。",
    },
    {
      id: "scene-contrast-tree",
      title: "对照：选/不选决策树与记忆化",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "把 rob(i) 的“偷/不偷”决策画成树：不偷转到 rob(i+1)，偷转到 rob(i+2)。同一个下标会在多条路径中汇合，场景逐步展开并写入 memo，命中缓存时直接返回，最后对比朴素节点数与记忆化调用数。与 trace 场景相比，本场景解释为什么会重复、缓存省了什么。",
      presets: [
        { label: "常规：[2,7,9,3,1]", value: "2,7,9,3,1", explanation: "多个后缀状态重复出现，记忆化后每个下标只展开一次。" },
        { label: "边界：两户相同", value: "5,5", explanation: "最短的相邻约束，树很小但仍能观察命中。" },
        { label: "反直觉：[2,1,1,2]", value: "2,1,1,2", explanation: "首尾最优 4，中间的 1 会被两条分支重复访问。" },
      ],
      inputHint: {
        hint: "输入每户金额，用逗号分隔，与主场景一致。",
        placeholder: "例如：2,1,1,2",
        example: "2,1,1,2",
        limits: "1~20 个非负整数（0~1000）；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0198Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "越界就没有房子可偷。",
          4: "命中缓存直接返回。",
          6: "不偷分支。",
          7: "偷分支，跳到 i+2。",
          8: "两分支取最大写入 memo。",
        },
        js: {
          2: "越界终止。",
          3: "查缓存。",
          4: "不偷：下一户。",
          5: "偷：跳过一户。",
          6: "取最大。",
          7: "写回缓存。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：memo[i] 保存从第 i 户开始能偷到的最大金额，之后任何到达 i 的路径都直接复用。",
      quizPromptCount: 1,
      ariaLabel: "打家劫舍决策树舞台：偷/不偷分支、memo 命中与调用次数。",
    },
  ],

  pitfalls: [
    {
      title: "偷的分支接 dp[i-1]",
      badHtml: "<p>错误做法：dp[i] = dp[i-1] + nums[i-1]。</p>",
      goodHtml: "<p>正确做法：dp[i] = dp[i-2] + nums[i-1]。</p>",
      badCode: "cur = prev1 + x; // 相邻两户都被算进去",
      goodCode: "cur = max(prev1, prev2 + x);",
      why: "偷了第 i 户就不能偷第 i-1 户，必须接前 i-2 户的最优；接 prev1 等于把相邻两户都偷了。",
    },
    {
      title: "滚动变量赋值顺序写反",
      badHtml: "<p>错误做法：先 prev1 = cur，再 prev2 = prev1。</p>",
      goodHtml: "<p>正确做法：先 prev2 = prev1，再 prev1 = cur。</p>",
      badCode: "prev1 = cur;\nprev2 = prev1; // 两个变量都变成 cur",
      goodCode: "prev2 = prev1;\nprev1 = cur;",
      why: "先改 prev1 会让 prev2 拿到新值，dp[i-2] 的旧信息丢失，下一轮“偷”的分支算错。",
    },
    {
      title: "认为可以贪心偷当前最大户",
      badHtml: "<p>错误做法：每次挑剩余里金额最大且不相邻的户。</p>",
      goodHtml: "<p>正确做法：用 dp 比较“偷/不偷”，让全局最优决定。",
      badCode: "// 贪心：先偷 9，剩下只能偷 2 或 0，总数 11",
      goodCode: "// dp：2 + 9 + 1 = 12，比贪心的 11 更优",
      why: "局部最大会挤掉两侧的机会；[2,7,9,3,1] 中先偷 9 就错失 2+9+1=12。",
    },
  ],

  interview: [
    {
      question: "为什么这道题不能用贪心？",
      answer: "贪心只根据当前户判断，而某户金额大可能挤占两侧更多收益；dp 把“偷/不偷”两种未来都保留下来，用状态携带前缀最优，保证全局最优。",
      followUp: "什么条件下贪心会正确？",
    },
    {
      question: "如何还原具体偷了哪几户？",
      answer: "在 dp 决策时记录 choice[i] 表示是否偷了第 i 户，最后从 n 往前跳：若 choice[i] 为偷，记下 i 并跳到 i-2，否则跳到 i-1。",
      followUp: "多解时如何返回任意一个最优解？",
    },
    {
      question: "如果房屋围成一圈（首尾也相邻）怎么办？",
      answer: "分两种情况：不偷第 0 户时对 1~n-1 做一次；不偷第 n-1 户时对 0~n-2 做一次；取两者最大。这样就把环形约束拆成两个线性问题。",
      followUp: "如果限制最多偷 k 户呢？",
    },
  ],

  quiz: [
    {
      question: "dp[i] 的含义是？",
      options: ["第 i 户的金额", "前 i 户能偷到的最大金额", "偷第 i 户时一定包含它的最优", "前 i 户的金额总和"],
      answerIndex: 1,
      explanation: "dp[i] 表示只考虑下标 0~i-1 的房屋时的最大金额，不强制包含第 i-1 户。",
    },
    {
      question: "偷第 i 户时，应该接哪个状态？",
      options: ["dp[i-1]", "dp[i-2]", "dp[i-3]", "dp[0]"],
      answerIndex: 1,
      explanation: "偷第 i 户后第 i-1 户被禁止，只能接前 i-2 户的最优，再加本户金额。",
    },
    {
      question: "[2,1,1,2] 的答案是？",
      options: ["3", "4", "5", "2"],
      answerIndex: 1,
      explanation: "偷首尾两户 2+2=4；中间两户相邻不能同时偷。",
    },
    {
      question: "dp 数组为什么可以压缩成两个变量？",
      options: ["因为金额都很小", "因为每格只依赖前两格", "因为可以排序", "因为答案单调"],
      answerIndex: 1,
      explanation: "计算 dp[i] 只读取 dp[i-1] 与 dp[i-2]，更早的值不再需要。",
    },
  ],

  relatedProblems: [
    { id: "lc0070", reason: "爬楼梯同样只依赖前两项，是滚动变量结构的入门对照。" },
    { id: "lc0322", reason: "零钱兑换也是按状态取最优的线性 dp，但转移要枚举多种硬币。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
