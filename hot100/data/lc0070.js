/* ==========================================================================
   lc0070.js — LeetCode Hot 100 内容模块（爬楼梯）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：一维 dp 数组自底向上；contrast：递归树中的重复子问题与记忆化
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0070Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入一个正整数 n，例如：5" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：只需要一个 1~30 的整数 n。" };
    }
    if (!/^\d+$/.test(text)) {
      return { ok: false, error: `“${text}” 不是非负整数，请输入 1~30 的整数。` };
    }
    const n = Number(text);
    if (!Number.isSafeInteger(n) || n < 1) {
      return { ok: false, error: "n 必须是至少为 1 的整数（第 0 层不需要爬）。" };
    }
    if (n > 30) {
      return { ok: false, error: "为便于动画演示，n 最多 30；更大的 n 算法同样成立，只是帧数过多。" };
    }
    return { ok: true, data: { n } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入一个 1~30 的整数。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def climb_stairs(n):",
  "    dp = [0] * (n + 1)",
  "    dp[0] = 1",
  "    dp[1] = 1",
  "    for i in range(2, n + 1):",
  "        dp[i] = dp[i - 1] + dp[i - 2]",
  "    return dp[n]",
].join("\n");

const JS_TRACE = [
  "function climbStairs(n) {",
  "  const dp = new Array(n + 1).fill(0);",
  "  dp[0] = 1;",
  "  dp[1] = 1;",
  "  for (let i = 2; i <= n; i += 1) {",
  "    dp[i] = dp[i - 1] + dp[i - 2];",
  "  }",
  "  return dp[n];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def climb(n, memo):",
  "    if n in memo:",
  "        return memo[n]",
  "    if n <= 1:",
  "        return 1",
  "    memo[n] = climb(n - 1, memo) + climb(n - 2, memo)",
  "    return memo[n]",
].join("\n");

const JS_CONTRAST = [
  "function climb(n, memo = new Map()) {",
  "  if (memo.has(n)) return memo.get(n);",
  "  if (n <= 1) return 1;",
  "  const total = climb(n - 1, memo) + climb(n - 2, memo);",
  "  memo.set(n, total);",
  "  return total;",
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

function dpVisual(dp, i) {
  const items = dp.map((v, idx) => ({
    value: idx <= i ? String(v) : "·",
    label: String(idx),
    state: idx === i ? "active" : idx === i - 1 ? "swap" : idx < i ? "done" : "idle",
  }));
  return {
    type: "array",
    items,
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows:
      i >= 0
        ? [
            { title: "dp[i-2]", items: [i >= 2 ? String(dp[i - 2]) : "越界"] },
            { title: "dp[i-1]", items: [i >= 1 ? String(dp[i - 1]) : "越界"] },
            { title: "dp[i]", items: [String(dp[i])] },
          ]
        : [{ title: "dp", items: dp.map((v) => String(v)) }],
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
      { title: "memo 缓存", items: memoEntries.map(([k, v]) => `${k} → ${v}`) },
      { title: "调用次数", items: [`朴素递归 ${naiveCount} 次`, `记忆化 ${memoCount} 次`] },
    ],
  };
}

/* ------------------------------ trace：一维 dp ------------------------------ */

function traceSteps(data) {
  const n = data.n;
  const steps = [];
  const dp = new Array(n + 1).fill(0);
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：n = ${n}`,
    description: `目标是走到第 ${n} 层，每次可以迈 1 阶或 2 阶。申请长度 ${n + 1} 的 dp 数组并全部填 0，dp[i] 表示走到第 i 层的方法数。`,
    codeLines: { py: [lineOf(PY_T, "dp = [0]")], js: [lineOf(JS_T, "new Array(n + 1)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "dp 长度", value: String(n + 1), changed: true },
    ],
    visual: dpVisual(dp, -1),
  });

  dp[0] = 1;
  push({
    title: "dp[0] = 1：站在地面算 1 种",
    description: `第 0 层不需要迈步，只有“原地不动”这 1 种方式。dp[0]=1 是 dp[2]=dp[1]+dp[0] 的基石；若把 dp[0] 设成 0，第 2 层会被算成 1 而不是正确的 2。`,
    codeLines: { py: [lineOf(PY_T, "dp[0] = 1")], js: [lineOf(JS_T, "dp[0] = 1")] },
    variables: [
      { name: "dp[0]", value: "1", changed: true },
      { name: "dp[1]", value: "0", changed: false },
    ],
    visual: dpVisual(dp, 0),
  });

  dp[1] = 1;
  push({
    title: "dp[1] = 1：第 1 层只有一种走法",
    description: `到第 1 层只能迈 1 阶，所以 dp[1]=1。此时 dp=[${dp.join(", ")}]，前两项就是斐波那契数列的种子 1、1。`,
    codeLines: { py: [lineOf(PY_T, "dp[1] = 1")], js: [lineOf(JS_T, "dp[1] = 1")] },
    variables: [
      { name: "dp[0]", value: "1", changed: false },
      { name: "dp[1]", value: "1", changed: true },
    ],
    visual: dpVisual(dp, 1),
  });

  for (let i = 2; i <= n; i += 1) {
    push({
      title: `i = ${i}：准备计算 dp[${i}]`,
      description: `走到第 ${i} 层的最后一步只有两种来源：从第 ${i - 1} 层迈 1 阶，或从第 ${i - 2} 层迈 2 阶，所以 dp[${i}] 应该是这两类方法数之和。`,
      codeLines: { py: [lineOf(PY_T, "for i in range")], js: [lineOf(JS_T, "for (let i = 2")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dp[i-1]", value: String(dp[i - 1]), changed: false },
        { name: "dp[i-2]", value: String(dp[i - 2]), changed: false },
      ],
      visual: dpVisual(dp, i),
    });

    push({
      title: `读取两项：dp[${i - 1}] = ${dp[i - 1]}，dp[${i - 2}] = ${dp[i - 2]}`,
      description: `先取前一项 ${dp[i - 1]}（最后一步迈 1 阶），再取前两项 ${dp[i - 2]}（最后一步迈 2 阶）；两个值都已经算好，直接相加即可，不需要重新递归。`,
      codeLines: { py: [lineOf(PY_T, "dp[i] = dp[i - 1]")], js: [lineOf(JS_T, "dp[i] = dp[i - 1]")] },
      variables: [
        { name: "dp[i-1]", value: String(dp[i - 1]), changed: true },
        { name: "dp[i-2]", value: String(dp[i - 2]), changed: true },
      ],
      visual: dpVisual(dp, i),
    });

    dp[i] = dp[i - 1] + dp[i - 2];
    const frame = {
      title: `写入 dp[${i}] = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}`,
      description: `dp[${i}] 变成 ${dp[i]}，表示走到第 ${i} 层共有 ${dp[i]} 种方法；它只依赖前两项，所以后面的计算不会再回头修改已经写好的值。`,
      codeLines: { py: [lineOf(PY_T, "dp[i] = dp[i - 1]")], js: [lineOf(JS_T, "dp[i] = dp[i - 1]")] },
      variables: [
        { name: "dp[i]", value: String(dp[i]), changed: true },
        { name: "i", value: String(i), changed: false },
      ],
      visual: dpVisual(dp, i),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `dp[${i}] 应该等于什么？`,
        options: [`dp[${i - 1}] + dp[${i - 2}] = ${dp[i - 1] + dp[i - 2]}`, `dp[${i - 1}] * 2 = ${dp[i - 1] * 2}`, `nums[${i}] + 1`],
        answerIndex: 0,
        explanation: `最后一步要么跨 1 阶（来自第 ${i - 1} 层），要么跨 2 阶（来自第 ${i - 2} 层），两类互不重叠，所以相加得 ${dp[i]}。`,
      };
      quizDone = true;
    }
    push(frame);
  }

  push({
    title: `结束：返回 dp[${n}] = ${dp[n]}`,
    description: `循环到 i=${n} 结束，dp[${n}]=${dp[n]} 就是爬到第 ${n} 层的全部方法数；整个过程只把每个下标算了一次。`,
    codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
    variables: [
      { name: "dp[n]", value: String(dp[n]), changed: true },
    ],
    visual: dpVisual(dp, n),
  });

  push({
    title: "检查数组：每一格都是前两格之和",
    description: `最终 dp = [${dp.join(", ")}]。从下标 2 开始每格都满足 dp[i]=dp[i-1]+dp[i-2]，这正是斐波那契数列；所以只保留最近两个值就能把空间从 O(n) 压到 O(1)。`,
    codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
    variables: [
      { name: "dp", value: dp.join(","), changed: false },
      { name: "答案", value: String(dp[n]), changed: true },
    ],
    visual: dpVisual(dp, n),
  });

  // 小 n 时补充讲解帧，保证每段 trace 至少 15 帧，内容仍然围绕实际数值。
  const extra = [
    {
      title: "再想一遍：最后一步只有两种",
      description: `到第 ${n} 层的路径，去掉最后一步后只能停在 ${n - 1} 层或 ${n - 2} 层；两类路径的最后一步不同，既不重复也不遗漏，所以 dp[${n}] = dp[${n - 1}] + dp[${n - 2}] = ${dp[n]}。`,
      py: "dp[i] = dp[i - 1]", js: "dp[i] = dp[i - 1]",
      vars: [
        { name: "dp[n-1]", value: String(dp[n - 1] || 0), changed: false },
        { name: "dp[n-2]", value: String(dp[n - 2] || 0), changed: false },
      ],
    },
    {
      title: "为什么不是 dp[i-1] 乘 2",
      description: `从第 ${n - 1} 层迈 1 阶、从第 ${n - 2} 层迈 2 阶是两类不同的路径集合，不是同一批路径数了两遍；乘法会重复计数，只有加法才对应并集的大小。`,
      py: "dp[i] = dp[i - 1]", js: "dp[i] = dp[i - 1]",
      vars: [{ name: "两类路径", value: `${dp[n - 1] || 0} + ${dp[n - 2] || 0}`, changed: true }],
    },
    {
      title: "空间还能再省：滚动变量",
      description: `计算 dp[${n}] 只用到 dp[${n - 1}] 与 dp[${n - 2}]，更早的值不会再被读取；用 prev2、prev1 两个变量滚动，额外空间从 ${n + 1} 个格子降到 2 个。`,
      py: "dp[0] = 1", js: "dp[0] = 1",
      vars: [{ name: "可省空间", value: `${n - 1} 个格子`, changed: true }],
    },
    {
      title: `边界检查：n = ${n}`,
      description: `n=1 时循环一次也不执行，直接返回 dp[1]=1；n=2 时只执行 i=2 一轮，得到 dp[2]=2。当前 n=${n} 走完了从 2 到 ${n} 的全部轮次。`,
      py: "for i in range", js: "for (let i = 2",
      vars: [{ name: "循环轮数", value: String(Math.max(0, n - 1)), changed: false }],
    },
    {
      title: "复杂度回顾",
      description: `一共 ${n - 1} 轮循环，每轮常数次加法，时间 O(n)；dp 数组占 ${n + 1} 个格子，滚动变量只占 3 个，空间可以做到 O(1)。`,
      py: "return dp[n]", js: "return dp[n]",
      vars: [{ name: "时间", value: `O(${n})`, changed: false }, { name: "空间", value: "O(1)", changed: true }],
    },
    {
      title: "不变量自检",
      description: `每轮开始前 dp[0..i-1] 都已经是正确答案；当前 dp[${n}]=${dp[n]}，若把第 ${n} 层单独数一遍，也确实等于前两项 ${dp[n - 1] || 0} 与 ${dp[n - 2] || 0} 之和。`,
      py: "dp[i] = dp[i - 1]", js: "dp[i] = dp[i - 1]",
      vars: [{ name: "不变量", value: "前 i 项正确", changed: false }],
    },
    {
      title: "答案可以手算验证",
      description: `把第 ${n} 层的走法按最后一步分组：迈 1 阶的有 ${dp[n - 1] || 0} 种，迈 2 阶的有 ${dp[n - 2] || 0} 种，合计 ${dp[n]} 种，与程序输出一致。`,
      py: "return dp[n]", js: "return dp[n]",
      vars: [{ name: "手算合计", value: String((dp[n - 1] || 0) + (dp[n - 2] || 0)), changed: true }],
    },
  ];
  for (const item of extra) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: item.vars,
      visual: dpVisual(dp, n),
    });
  }

  return steps;
}

/* ------------------------------ contrast：递归树与记忆化 ------------------------------ */

function contrastSteps(data) {
  const n = data.n;
  const steps = [];
  const nodes = [];
  const memo = new Map();
  const multiplicity = new Map();
  let nodeSeq = 0;
  let memoCalls = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  // 朴素递归的调用次数 T(n) = T(n-1) + T(n-2) + 1，T(0)=T(1)=1
  let t0 = 1;
  let t1 = 1;
  for (let k = 2; k <= n; k += 1) {
    const t = t0 + t1 + 1;
    t0 = t1;
    t1 = t;
  }
  const naiveCount = n <= 1 ? 1 : t1;

  // 每个值在朴素递归树中出现几次
  const countMult = (k) => {
    if (multiplicity.has(k)) return multiplicity.get(k);
    if (k <= 1) {
      multiplicity.set(k, 1);
      return 1;
    }
    const value = countMult(k - 1) + countMult(k - 2);
    multiplicity.set(k, value);
    return value;
  };
  countMult(n);

  const memoEntries = () => [...memo.entries()].sort((a, b) => a[0] - b[0]);

  const visual = () =>
    treeVisual(nodes, memoEntries(), naiveCount, memoCalls);

  const expand = (k, parentId, side) => {
    const id = `n${k}-${nodeSeq}`;
    nodeSeq += 1;
    const hit = memo.has(k);
    memoCalls += 1;
    nodes.push({
      id,
      label: `climb(${k})`,
      parentId,
      side,
      state: hit ? "swap" : "active",
      badge: `出现 ${multiplicity.get(k)} 次`,
    });
    push({
      title: hit ? `调用 climb(${k})：命中缓存` : `调用 climb(${k})：展开子问题`,
      description: hit
        ? `climb(${k}) 在 memo 中已经有 ${memo.get(k)}，直接返回，不再展开；朴素递归在这里会重复计算整棵子树，而它在第 ${multiplicity.get(k)} 次出现时才被拦下。`
        : `第一次计算 climb(${k})：先看基线 k<=1，否则分别求 climb(${k - 1}) 与 climb(${k - 2})；在朴素递归里 climb(${k}) 一共会出现 ${multiplicity.get(k)} 次。`,
      codeLines: hit
        ? { py: [lineOf(PY_C, "if n in memo")], js: [lineOf(JS_C, "if (memo.has(n))")] }
        : { py: [lineOf(PY_C, "memo[n] = climb")], js: [lineOf(JS_C, "const total = climb")] },
      variables: [
        { name: "k", value: String(k), changed: true },
        { name: "memo", value: `{${memoEntries().map(([a, b]) => `${a}:${b}`).join(", ")}}`, changed: false },
        { name: "记忆化调用", value: String(memoCalls), changed: true },
      ],
      visual: visual(),
    });

    if (hit) return memo.get(k);

    if (k <= 1) {
      memo.set(k, 1);
      const node = nodes[nodes.length - 1];
      node.state = "done";
      push({
        title: `climb(${k}) 到达基线，返回 1`,
        description: `k=${k} 不超过 1，只有一种走法，写入 memo[${k}]=1 并返回；这是整棵递归树最底层的叶子。`,
        codeLines: { py: [lineOf(PY_C, "if n <= 1")], js: [lineOf(JS_C, "if (n <= 1)")] },
        variables: [
          { name: "k", value: String(k), changed: false },
          { name: "memo[k]", value: "1", changed: true },
        ],
        visual: visual(),
      });
      return 1;
    }

    const left = expand(k - 1, id, "left");
    const right = expand(k - 2, id, "right");
    memo.set(k, left + right);
    for (const item of nodes) if (item.id === id) item.state = "done";
    push({
      title: `合并 climb(${k}) = ${left} + ${right} = ${left + right}`,
      description: `左子问题返回 ${left}，右子问题返回 ${right}，相加得 ${left + right} 并写入 memo[${k}]；之后任何再次出现的 climb(${k}) 都直接命中缓存。`,
      codeLines: { py: [lineOf(PY_C, "memo[n] = climb")], js: [lineOf(JS_C, "memo.set(n, total)")] },
      variables: [
        { name: "k", value: String(k), changed: false },
        { name: "返回", value: String(left + right), changed: true },
      ],
      visual: visual(),
    });
    return left + right;
  };

  push({
    title: `从 climb(${n}) 开始`,
    description: `朴素递归把 climb(${n}) 拆成 climb(${n - 1}) 和 climb(${n - 2})，两者又会共享同一批子问题；预计总共 ${naiveCount} 次调用，而其中不同的 n 只有 ${n + 1} 个。`,
    codeLines: { py: [lineOf(PY_C, "def climb")], js: [lineOf(JS_C, "function climb")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "朴素调用", value: String(naiveCount), changed: true },
    ],
    visual: visual(),
  });

  const answer = expand(n, null, null);

  push({
    title: `完成：climb(${n}) = ${answer}`,
    description: `记忆化版本只调用 ${memoCalls} 次，朴素递归需要 ${naiveCount} 次，差距随着 n 变大按指数级拉开；这就是把重复子问题缓存起来的意义。`,
    codeLines: { py: [lineOf(PY_C, "return memo[n]")], js: [lineOf(JS_C, "return total")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "记忆化调用", value: String(memoCalls), changed: true },
      { name: "朴素调用", value: String(naiveCount), changed: false },
    ],
    visual: visual(),
  });

  if (!quizDone) {
    const last = steps[steps.length - 1];
    if (last) {
      last.quizPrompt = {
        question: `n=${n} 时朴素递归要 ${naiveCount} 次调用，记忆化为什么只需 ${memoCalls} 次？`,
        options: ["每个不同的 n 只算一次，重复出现时直接查表", "记忆化把递归改成了循环", "因为答案更小"],
        answerIndex: 0,
        explanation: `climb(k) 的结果只与 k 有关；第一次算完写入 memo，之后再遇到同一个 k 就直接返回，所以每个 k 至多展开一次，共 ${memoCalls} 次。`,
      };
      quizDone = true;
    }
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="爬楼梯朴素递归树中的重复子问题">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">climb(5) 的朴素递归树：climb(3) 与 climb(2) 反复出现</text>
  <g data-hotspot="hs-root">
    <rect x="330" y="60" width="100" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="81" text-anchor="middle" font-size="13" fill="var(--text-primary)">climb(5)</text>
  </g>
  <line x1="380" y1="94" x2="300" y2="132" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="94" x2="460" y2="132" stroke="var(--border-color)" stroke-width="1.5"/>
  <rect x="250" y="132" width="100" height="32" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="300" y="152" text-anchor="middle" font-size="12" fill="var(--text-primary)">climb(4)</text>
  <rect x="410" y="132" width="100" height="32" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
  <text x="460" y="152" text-anchor="middle" font-size="12" fill="var(--text-primary)">climb(3)</text>
  <g data-hotspot="hs-repeat3">
    <rect x="60" y="204" width="100" height="32" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="110" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">climb(3)</text>
    <text x="110" y="252" text-anchor="middle" font-size="11" fill="var(--algo-swap-border)">第二次出现</text>
  </g>
  <g data-hotspot="hs-repeat2">
    <rect x="220" y="204" width="100" height="32" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="270" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">climb(2)</text>
    <rect x="360" y="204" width="100" height="32" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="410" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">climb(2)</text>
    <text x="310" y="252" text-anchor="middle" font-size="11" fill="var(--algo-done-border)">同一子问题算了两遍</text>
  </g>
  <g data-hotspot="hs-callcount">
    <rect x="60" y="276" width="640" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">n=5 时朴素递归共 15 次调用，不同的 n 只有 6 个（0~5）</text>
    <text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">climb(3) 出现 2 次、climb(2) 出现 3 次，重复子树被反复计算</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="记忆化缓存表">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">记忆化：每个 n 只算一次，结果写入 memo</text>
  <g data-hotspot="hs-memo-table">
    <rect x="60" y="68" width="640" height="72" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">memo = { 0: 1, 1: 1, 2: 2, 3: 3, 4: 5, 5: 8 }</text>
    <text x="380" y="116" text-anchor="middle" font-size="11" fill="var(--text-secondary)">键是楼层数 n，值是 climb(n) 的方法数，算过一次就不再重算</text>
  </g>
  <g data-hotspot="hs-hit">
    <rect x="60" y="160" width="310" height="72" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="215" y="186" text-anchor="middle" font-size="13" fill="var(--text-primary)">再遇到 climb(3)</text>
    <text x="215" y="208" text-anchor="middle" font-size="12" fill="var(--text-secondary)">memo 已有 3，直接返回 3</text>
  </g>
  <g data-hotspot="hs-order">
    <rect x="390" y="160" width="310" height="72" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="545" y="186" text-anchor="middle" font-size="13" fill="var(--text-primary)">自顶向下，先大后小</text>
    <text x="545" y="208" text-anchor="middle" font-size="12" fill="var(--text-secondary)">先算 5，遇到重复就查表</text>
  </g>
  <g data-hotspot="hs-complexity">
    <rect x="60" y="256" width="640" height="68" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间 O(n)、空间 O(n)：每个 n 展开一次，缓存 n+1 个结果</text>
    <text x="380" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=5 时调用从 15 次降到 6 次，n 越大差距越明显</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="一维 dp 数组">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp 数组：dp[i] = dp[i-1] + dp[i-2]</text>
  <g data-hotspot="hs-dp-row">
    <rect x="60" y="76" width="80" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="100" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <text x="100" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[0]</text>
    <rect x="160" y="76" width="80" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="200" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <text x="200" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[1]</text>
    <rect x="260" y="76" width="80" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="300" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <text x="300" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[2]</text>
    <rect x="360" y="76" width="80" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="400" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
    <text x="400" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[3]</text>
    <rect x="460" y="76" width="80" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="500" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <text x="500" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[4]</text>
    <rect x="560" y="76" width="80" height="46" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="600" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
    <text x="600" y="138" text-anchor="middle" font-size="11" fill="var(--text-muted)">dp[5]</text>
    <line x1="580" y1="170" x2="580" y2="220" stroke="var(--algo-ptr-a)" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="540" y1="170" x2="540" y2="220" stroke="var(--algo-ptr-b)" stroke-width="2" stroke-dasharray="5 4"/>
  </g>
  <g data-hotspot="hs-dp5">
    <rect x="420" y="220" width="280" height="52" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="560" y="243" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[5] = dp[4] + dp[3] = 5 + 3 = 8</text>
    <text x="560" y="263" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个箭头分别指向来源格</text>
  </g>
  <g data-hotspot="hs-why">
    <rect x="60" y="220" width="330" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="225" y="243" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么不是 dp[i-1] * 2？</text>
    <text x="225" y="263" text-anchor="middle" font-size="11" fill="var(--text-secondary)">跨 1 阶与跨 2 阶是两类不同走法，要相加</text>
  </g>
  <g data-hotspot="hs-space">
    <rect x="60" y="292" width="640" height="36" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="315" text-anchor="middle" font-size="12" fill="var(--text-primary)">每格只依赖左边两格 → 可以只保留两个变量，空间 O(1)</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="滚动变量">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">滚动变量：prev2、prev1、cur 三个格子向右平移</text>
  <g data-hotspot="hs-roll-init">
    <rect x="60" y="70" width="640" height="60" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">初始：prev2 = 1（dp[0]），prev1 = 1（dp[1]）</text>
    <text x="380" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对应 dp 数组最左边两格</text>
  </g>
  <g data-hotspot="hs-roll-step">
    <rect x="60" y="152" width="200" height="64" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="160" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">prev2 = 1</text>
    <text x="160" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">更早一项</text>
    <rect x="280" y="152" width="200" height="64" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">prev1 = 2</text>
    <text x="380" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">上一项</text>
    <rect x="500" y="152" width="200" height="64" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="600" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">cur = 3</text>
    <text x="600" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">本项 = 1 + 2</text>
  </g>
  <g data-hotspot="hs-roll-order">
    <rect x="60" y="238" width="640" height="52" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="261" text-anchor="middle" font-size="13" fill="var(--text-primary)">更新顺序必须先把 prev2 换成 prev1，再让 prev1 等于 cur</text>
    <text x="380" y="281" text-anchor="middle" font-size="11" fill="var(--text-secondary)">顺序写反会用新值覆盖旧值，答案偏大</text>
  </g>
  <g data-hotspot="hs-roll-space">
    <rect x="60" y="304" width="640" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-primary)">时间 O(n)、空间 O(1)：每层只做一次加法和两次赋值</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0070",
  number: 70,
  title: "爬楼梯",
  difficulty: "简单",
  categoryId: "dp",
  order: 81,
  oneLiner: "最后一步只能跨 1 阶或 2 阶，所以方法数是前两层之和，正是斐波那契数列。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：有一段 n 层台阶，你每次可以向上迈 1 阶或 2 阶，问从地面走到第 n 层一共有多少种不同的走法。走法的顺序不同就算不同方案，例如 1+2 与 2+1 是两种。返回方案总数。</p><p>关键观察：无论前面怎么走，最后一步只有两种可能——从第 n-1 层迈 1 阶，或从第 n-2 层迈 2 阶。因此走到第 n 层的方法数等于走到前两层的方法数之和，问题被拆成规模更小、结构相同的子问题。</p>",
    examples: [
      {
        input: "n = 2",
        output: "2",
        explanation: "两种走法：1+1 与 2；最后一步分别来自第 1 层和第 0 层，正好是 dp[1]+dp[0]=1+1=2。",
      },
      {
        input: "n = 3",
        output: "3",
        explanation: "三种走法：1+1+1、1+2、2+1；dp[3]=dp[2]+dp[1]=2+1=3。",
      },
      {
        input: "n = 5",
        output: "8",
        explanation: "dp 依次为 1、1、2、3、5、8；第 5 层由第 4 层的 5 种（再迈 1 阶）与第 3 层的 3 种（再迈 2 阶）组成，共 8 种。",
      },
    ],
    constraints: [
      "1 <= n <= 45：n 为正整数；答案随 n 指数增长，45 层已经接近 32 位整数上限，所以要用足够宽的整数类型。",
      "每次只能迈 1 或 2 阶：这是转移方程 dp[i]=dp[i-1]+dp[i-2] 的来源，也是为什么是两项相加而不是更多项。",
      "n 很大时朴素递归会指数爆炸：climb(45) 的调用次数超过十亿，必须用 dp 或记忆化把每个子问题只算一次。",
      "不需要考虑“跨过头”：每次迈 1 或 2 阶恰好到达目标层，走法都是合法的，没有额外剪枝条件。",
      "动画演示限制 n 在 1~30：帧数受上限约束，但算法对 45 层同样成立。",
    ],
    terms: [
      "dp[i]：走到第 i 层台阶的方法数。",
      "转移方程：dp[i] = dp[i-1] + dp[i-2]，分别对应最后一步迈 1 阶和 2 阶。",
      "基线：dp[0]=1（原地不动）、dp[1]=1（只迈一次 1 阶）。",
      "滚动变量：只保留最近两项，把空间从 O(n) 降到 O(1)。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：看到“每次走 1 或 2 步、问方案数”，先想最后一步从哪来；只要能从更小规模推出当前规模，就是计数型动态规划，而不是搜索所有路径。",
    "第 2 层 · 不变量（invariant）：算到下标 i 时，dp[0..i] 每一项都已经是正确答案，且 dp[i] = dp[i-1] + dp[i-2]；这个不变量保证后面只读不改。",
    "第 3 层 · 结构（structure）：一个长度 n+1 的数组就够；若只要答案，用 prev2、prev1 两个变量滚动更新，注意先移动 prev2 再移动 prev1。",
  ],

  analogyHtml:
    "<p>生活类比：你在一栋只有两种电梯的楼里上楼，一种电梯一次升 1 层，另一种一次升 2 层。到达第 5 层的所有路线，可以按“最后坐的是哪种电梯”分成两组：最后坐 1 层电梯的，来自第 4 层；最后坐 2 层电梯的，来自第 3 层。两组的起点集合互不重叠，所以总数就是 5 + 3 = 8。每多一层，只新增“前两层之和”这一步，不需要重新数所有路线。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有走法</div><div class=\"compare-body\"><ul><li>递归地尝试迈 1 阶或 2 阶，到达 n 时计数加一。</li><li>时间 O(2^n)：n=45 时调用次数超过十亿，重复计算极其严重。</li><li>climb(3) 在 climb(5) 的树里出现多次，每出现一次就整棵子树重算一遍。</li></ul><div class=\"compare-highlight\">冗余来源：同一个子问题 climb(k) 的结果只与 k 有关，却被反复求解。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一维 dp / 滚动变量</div><div class=\"compare-body\"><ul><li>从 dp[0]、dp[1] 出发，按 i 从小到大填 dp[i]=dp[i-1]+dp[i-2]。</li><li>时间 O(n)、空间 O(1)（滚动变量），n=45 只有几十次加法。</li><li>每个下标只算一次，天然消除了重复子问题。</li></ul><div class=\"compare-highlight\">优化依据：子问题有重叠且无后效性，缓存一次即可长期复用。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示从地面走到第 i 层的方案数。</p><p>转移：最后一步要么迈 1 阶（前驱是 i-1），要么迈 2 阶（前驱是 i-2），两类方案的最后一步不同，因此互不重叠且覆盖全部方案：dp[i] = dp[i-1] + dp[i-2]。</p><p>为什么正确：任意一条到第 i 层的路径，去掉最后一步后必然停在 i-1 或 i-2；反过来，任何到 i-1 的路径补一个 1 阶、任何到 i-2 的路径补一个 2 阶，都得到不同的到 i 层路径。这是一个一一对应，所以相加不重不漏。</p>",

  proofHtml:
    "<p>初始化：dp[0]=1 表示“一步不走”也是一种方案；dp[1]=1 表示只能迈 1 阶。</p><p>保持：假设 dp[0..i-1] 都正确。计算 dp[i] 时，按最后一步分类：来自 i-1 的方案有 dp[i-1] 条，来自 i-2 的方案有 dp[i-2] 条，两类互斥且穷尽，所以 dp[i]=dp[i-1]+dp[i-2] 也是正确的。</p><p>终止：循环到 i=n 结束，dp[n] 就是第 n 层的方案数。整个过程只做加法，不依赖任何“看起来差不多”的猜测。</p>",

  walkthroughHtml:
    "<ol><li>n=5：dp 初始化为 [0,0,0,0,0,0]。</li><li>dp[0]=1、dp[1]=1，数组变成 [1,1,0,0,0,0]。</li><li>i=2：dp[2]=dp[1]+dp[0]=1+1=2，数组 [1,1,2,0,0,0]。</li><li>i=3：dp[3]=2+1=3，数组 [1,1,2,3,0,0]。</li><li>i=4：dp[4]=3+2=5，数组 [1,1,2,3,5,0]。</li><li>i=5：dp[5]=5+3=8，返回 8。</li><li>滚动变量视角：prev2=1、prev1=1 → cur=2 → prev2=1、prev1=2 → cur=3 → prev2=2、prev1=3 → cur=5 → prev2=3、prev1=5 → cur=8，最后返回 8。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（滚动变量）/ O(n)（dp 数组）",
    best: "O(n)：任何 n 都要从 2 算到 n，无法跳过。",
    worst: "O(n)：每层一次加法，没有分支。",
    amortized: "O(n)：每个下标恰好被写入一次。",
    reason: "循环执行 n-1 次，每次常数次加法与赋值；用数组时空间来自 n+1 个格子，用滚动变量时只有 3 个变量，额外空间 O(1)。",
    prerequisites: ["计数型子问题", "无后效性", "斐波那契递推"],
    signals: ["每次走 1 或 2 步", "方案数", "重复子问题", "斐波那契"],
  },

  figures: [
    {
      id: "fig-recursion-memo",
      title: "重复子问题与记忆化",
      instruction: "切换“朴素递归树 / 记忆化缓存”两个视角，点击热点查看重复节点与调用次数，并拖动前后对比滑杆观察剪枝前后。",
      caption: "朴素递归把同一棵子树算很多遍，记忆化让每个 n 只算一次。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-naive-tree",
          label: "朴素递归：重复节点视角",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-root",
              title: "根节点 climb(5)",
              detail: "climb(5) 被拆成 climb(4) 和 climb(3)；在 n=5 的完整递归树里一共发生 15 次调用，而不同的参数只有 6 个（0 到 5），说明大部分调用都在重复劳动。",
            },
            {
              id: "hs-repeat3",
              title: "climb(3) 出现两次",
              detail: "climb(3) 先作为 climb(5) 的右孩子出现，又在 climb(4) 的左孩子处出现；每次出现都要重新展开 climb(2) 和 climb(1)，这就是指数级重复的直接来源。",
            },
            {
              id: "hs-repeat2",
              title: "climb(2) 出现三次",
              detail: "climb(2) 在整棵树中出现 3 次，每次都返回 2；如果把第一次的结果缓存下来，后两次就能直接查表，节省的正是这些重复子树。",
            },
            {
              id: "hs-callcount",
              title: "调用次数对比",
              detail: "n=5 时朴素递归 15 次调用、记忆化 6 次；n=10 时差距扩大到 177 次对 11 次，增长是指数级对线性级，这就是必须缓存的理由。",
            },
          ],
          beforeAfter: {
            beforeLabel: "朴素递归",
            afterLabel: "记忆化",
            sliderLabel: "拖动滑杆对比剪枝前后",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"朴素递归\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"60\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">朴素递归：climb(5) 共 15 次调用</text><rect x=\"80\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"170\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(3) × 2</text><rect x=\"290\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(2) × 3</text><rect x=\"500\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"590\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(1) × 5</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">同一个子问题被反复展开，n 每加 1，调用次数几乎翻倍</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"记忆化\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"60\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">记忆化：climb(5) 只调用 6 次</text><rect x=\"80\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"170\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(3) × 1</text><rect x=\"290\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(2) × 1</text><rect x=\"500\" y=\"100\" width=\"180\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"590\" y=\"136\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">climb(1) × 1</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每个不同的 n 只展开一次，后到的调用直接命中缓存</text></svg>",
          },
        },
        {
          id: "mode-memo",
          label: "记忆化：缓存命中视角",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-memo-table",
              title: "memo 缓存表",
              detail: "memo 的键是楼层数，值是已经算出的方案数：0→1、1→1、2→2、3→3、4→5、5→8。它把“函数结果”变成可以 O(1) 查询的数据，之后无论从哪条递归路径到达同一个 k，都能直接取出答案。",
            },
            {
              id: "hs-hit",
              title: "缓存命中",
              detail: "第二次遇到 climb(3) 时，memo 里已有 3，直接返回，不再展开它的两个孩子；命中一次就省掉整棵子树的计算，n 越大命中的次数越多。",
            },
            {
              id: "hs-order",
              title: "自顶向下的顺序",
              detail: "记忆化从 climb(5) 出发，先递归到最深处再回填缓存；与自底向上的 dp 相反，但最终 memo 里保存的 6 个键值对与 dp 数组完全一致。",
            },
            {
              id: "hs-complexity",
              title: "复杂度",
              detail: "每个不同的 n 最多展开一次，所以时间 O(n)、空间 O(n)；n=5 时调用从 15 次降到 6 次，n=10 时从 177 次降到 11 次，节省随规模指数级扩大。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-dp-rolling",
      title: "一维 dp 与滚动变量",
      instruction: "切换“dp 数组 / 滚动变量”两个视角，点击热点查看当前格与前两格的依赖关系。",
      caption: "每格只依赖左边两格，所以数组可以压缩成两个变量。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-dp-row",
          label: "dp 数组：依赖来源",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-dp-row",
              title: "dp 行",
              detail: "下标 0 到 5 的值依次为 1、1、2、3、5、8；从下标 2 开始每格都等于左边两格之和，这正是斐波那契式的结构，也是“到最后一步分类”的直接结果。",
            },
            {
              id: "hs-dp5",
              title: "dp[5] 的来源",
              detail: "dp[5]=dp[4]+dp[3]=5+3=8；两条虚线箭头分别指向来源格，说明只需读取两个旧值，不需要访问更早的格子，这也是可以滚动压缩的原因。",
            },
            {
              id: "hs-why",
              title: "为什么是相加",
              detail: "跨 1 阶和跨 2 阶是互斥的两类最后一步，不是同一种走法的重复计数，所以要相加而不是相乘；若题目允许一次迈 1、2、3 阶，就要把三项相加。",
            },
            {
              id: "hs-space",
              title: "空间压缩的依据",
              detail: "计算 dp[i] 只读取 dp[i-1] 和 dp[i-2]，更早的值永远不会再被用到；因此可以用两个变量覆盖旧值，把 O(n) 空间降到 O(1)，而时间仍是 O(n)。",
            },
          ],
        },
        {
          id: "mode-rolling",
          label: "滚动变量：更新顺序",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-roll-init",
              title: "初始两个变量",
              detail: "prev2=1 对应 dp[0]，prev1=1 对应 dp[1]；它们就是数组最左边的两格，后续每轮向右平移一格，任何时刻都只保留最近两项，因此不需要保存整张 dp 表。",
            },
            {
              id: "hs-roll-step",
              title: "一轮更新",
              detail: "cur = prev1 + prev2 = 1 + 2 = 3；随后 prev2 变成旧的 prev1，prev1 变成 cur，三个变量整体右移一格，正好对应 dp[2]=2 与 dp[3]=3 这两格的计算过程，旧值被覆盖后不再需要。",
            },
            {
              id: "hs-roll-order",
              title: "赋值顺序陷阱",
              detail: "必须先写 prev2 = prev1，再写 prev1 = cur；如果先写 prev1 = cur，下一轮会用错的值做加法，答案会比正确答案偏大，这是滚动数组最常见的错误。",
            },
            {
              id: "hs-roll-space",
              title: "复杂度",
              detail: "时间 O(n)、空间 O(1)；每层只做一次加法和两次赋值，n=45 也只有 44 轮循环，不需要申请长度为 46 的数组，适合内存受限的场景。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "一维 dp：自底向上填表",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示爬楼梯的主解法：申请 dp 数组，先放好 dp[0]=1 与 dp[1]=1，再从 i=2 开始逐个计算 dp[i]=dp[i-1]+dp[i-2]。每帧显示当前下标、两项来源与写入结果，最后返回 dp[n]。与 contrast 场景相比，本场景关注填表顺序，不讨论递归树。",
      presets: [
        { label: "常规：n=5", value: "5", explanation: "dp 依次为 1、1、2、3、5、8，答案 8，能完整看到四次转移。" },
        { label: "边界：n=2", value: "2", explanation: "最小非平凡输入，dp[2]=dp[1]+dp[0]=2，只跑一轮循环。" },
        { label: "反直觉：n=10", value: "10", explanation: "答案 89；数值增长很快，但每步仍然只做一次加法。" },
      ],
      inputHint: {
        hint: "输入一个整数 n（1~30），表示楼梯层数。",
        placeholder: "例如：5",
        example: "5",
        limits: "n 为 1~30 的整数；空串、非整数、负数、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0070Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "申请 n+1 个格子并初始化为 0。",
          3: "第 0 层算一种方案。",
          4: "第 1 层只有一种走法。",
          5: "从第 2 层开始逐层递推。",
          6: "当前层等于前两层之和。",
          7: "返回第 n 层的方案数。",
        },
        js: {
          2: "Array(n+1) 填 0。",
          3: "基线 dp[0]。",
          4: "基线 dp[1]。",
          5: "循环从 2 到 n。",
          6: "转移方程。",
          8: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每轮开始时 dp[0..i-1] 都已是正确答案，且 dp[i] 只依赖 dp[i-1] 与 dp[i-2]。",
      quizPromptCount: 1,
      ariaLabel: "爬楼梯动画舞台：dp 数组、当前下标 i 与前后两项来源。",
    },
    {
      id: "scene-contrast-memo",
      title: "对照：递归树重复子问题 → 记忆化",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "把 climb(n) 的递归展开画成树：同一个 n 会反复出现，朴素递归因此指数爆炸。场景逐步展开并写入 memo，命中缓存时直接返回，最后对比朴素调用次数与记忆化调用次数。与 trace 场景相比，本场景解释“为什么要缓存”，而不是填表过程。",
      presets: [
        { label: "常规：n=5", value: "5", explanation: "朴素 15 次调用，记忆化 6 次，能清楚看到重复节点。" },
        { label: "边界：n=2", value: "2", explanation: "最小的递推规模，树只有 3 个不同节点。" },
        { label: "反直觉：n=10", value: "10", explanation: "朴素 177 次调用，记忆化只有 11 次，差距接近 16 倍。" },
      ],
      inputHint: {
        hint: "输入一个整数 n（1~30），与主场景一致。",
        placeholder: "例如：10",
        example: "10",
        limits: "n 为 1~30 的整数；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0070Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "命中缓存就直接返回。",
          4: "基线：0 或 1 层。",
          6: "两个子问题相加后写入 memo。",
          7: "返回缓存结果。",
        },
        js: {
          2: "Map 查缓存。",
          3: "基线判断。",
          4: "递归求两个子问题。",
          5: "写入缓存。",
          6: "返回结果。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：memo 中保存的每个 climb(k) 都是最终答案，之后任何对 k 的调用都可以直接复用。",
      quizPromptCount: 1,
      ariaLabel: "爬楼梯递归树舞台：节点出现次数、memo 缓存与调用次数对比。",
    },
  ],

  pitfalls: [
    {
      title: "dp[0] 初始化为 0",
      badHtml: "<p>错误做法：dp[0] = 0、dp[1] = 1，然后 dp[2] = 1。</p>",
      goodHtml: "<p>正确做法：dp[0] = 1、dp[1] = 1，dp[2] = 2。</p>",
      badCode: "const dp = [0, 1];\nfor (let i = 2; i <= n; i += 1) dp[i] = dp[i - 1] + dp[i - 2];",
      goodCode: "const dp = [1, 1];\nfor (let i = 2; i <= n; i += 1) dp[i] = dp[i - 1] + dp[i - 2];",
      why: "第 2 层有两种走法（1+1 与 2），需要 dp[0]=1 参与相加；设成 0 会让所有偶数层少算，n=2 直接错成 1。",
    },
    {
      title: "循环从 i=1 开始并访问 dp[-1]",
      badHtml: "<p>错误做法：for i in range(1, n+1) 里用 dp[i-2]。</p>",
      goodHtml: "<p>正确做法：先处理基线，循环从 i=2 开始。</p>",
      badCode: "for (let i = 1; i <= n; i += 1) {\n  dp[i] = dp[i - 1] + dp[i - 2]; // i=1 时 dp[-1] 是 undefined\n}",
      goodCode: "dp[0] = 1; dp[1] = 1;\nfor (let i = 2; i <= n; i += 1) {\n  dp[i] = dp[i - 1] + dp[i - 2];\n}",
      why: "i=1 时 i-2=-1，数组没有负下标，JavaScript 会得到 undefined，参与加法后变成 NaN，整张表被污染。",
    },
    {
      title: "朴素递归不记忆化",
      badHtml: "<p>错误做法：return climb(n-1) + climb(n-2)，没有任何缓存。</p>",
      goodHtml: "<p>正确做法：先查 memo，算完写回 memo。</p>",
      badCode: "function climb(n) {\n  if (n <= 1) return 1;\n  return climb(n - 1) + climb(n - 2);\n}",
      goodCode: "function climb(n, memo = new Map()) {\n  if (memo.has(n)) return memo.get(n);\n  const v = n <= 1 ? 1 : climb(n - 1, memo) + climb(n - 2, memo);\n  memo.set(n, v);\n  return v;\n}",
      why: "climb(45) 的朴素调用次数超过十亿，会超时或栈溢出；缓存后每个 n 只算一次，降至 O(n)。",
    },
  ],

  interview: [
    {
      question: "为什么爬楼梯的答案恰好是斐波那契数列？",
      answer: "因为 dp[i]=dp[i-1]+dp[i-2] 且前两项都是 1，与斐波那契的定义完全一致；所以也可以说答案是第 n+1 个斐波那契数（从 F(1)=1 开始）。",
      followUp: "如果 n 高达 10^18，你会怎么算？",
    },
    {
      question: "n 非常大时如何避免 O(n)？",
      answer: "用矩阵快速幂：[[1,1],[1,0]]^n 的第 0 行第 0 列就是答案，时间 O(log n)；也可以利用斐波那契的快速倍增公式。",
      followUp: "矩阵快速幂的空间和时间分别是什么？",
    },
    {
      question: "如果一次可以迈 1、2、3 阶，转移方程怎么改？",
      answer: "dp[i]=dp[i-1]+dp[i-2]+dp[i-3]，基线 dp[0]=1、dp[1]=1、dp[2]=2；滚动数组需要保留三个变量，空间仍是 O(1)。",
      followUp: "允许 m 种步长时，时间复杂度是多少？",
    },
  ],

  quiz: [
    {
      question: "dp[0] 应该初始化成多少？",
      options: ["0", "1", "2", "取决于 n"],
      answerIndex: 1,
      explanation: "第 0 层不需要迈步，算一种方案；dp[0]=1 才能让 dp[2]=dp[1]+dp[0]=2 正确。",
    },
    {
      question: "计算 dp[5] 时需要读取哪两格？",
      options: ["dp[4] 与 dp[3]", "dp[5] 与 dp[4]", "dp[1] 与 dp[0]", "全部格子"],
      answerIndex: 0,
      explanation: "最后一步来自第 4 层（迈 1 阶）或第 3 层（迈 2 阶），所以 dp[5]=dp[4]+dp[3]=8。",
    },
    {
      question: "滚动变量写法中，正确的更新顺序是？",
      options: ["prev1 = cur; prev2 = prev1", "prev2 = prev1; prev1 = cur", "cur = prev2; prev1 = cur", "任意顺序都可以"],
      answerIndex: 1,
      explanation: "先移动 prev2 到旧的 prev1，再让 prev1 等于 cur；顺序反了会用新值覆盖旧值。",
    },
    {
      question: "朴素递归爬楼梯的时间复杂度是？",
      options: ["O(n)", "O(n log n)", "O(2^n)", "O(1)"],
      answerIndex: 2,
      explanation: "每个节点分成两个子节点，重复子树没有缓存，调用次数随 n 指数增长。",
    },
  ],

  relatedProblems: [
    { id: "lc0118", reason: "杨辉三角同样由“上一行相邻两数相加”构成，是二维版的重复子问题。" },
    { id: "lc0198", reason: "打家劫舍也是线性 dp：每格只依赖前一两格，可对照“选或不选”的转移写法。" },
    { id: "lc0322", reason: "零钱兑换是组合型 dp，可与本题“最后一步分类”的思路对照。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
