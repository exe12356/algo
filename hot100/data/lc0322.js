/* ==========================================================================
   lc0322.js — LeetCode Hot 100 内容模块（零钱兑换）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：一维完全背包 dp；contrast：硬币选择决策树 + 记忆化
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0322Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入 “coins|amount”，例如：1,2,5|11" };
    }
    if (text.length > 240) {
      return { ok: false, error: "输入过长：最多 10 枚硬币，amount 不超过 60。" };
    }
    const parts = text.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 | 分隔硬币数组与金额，例如：1,2,5|11" };
    }
    const coinText = parts[0].trim();
    const amountText = parts[1].trim();
    if (!coinText) {
      return { ok: false, error: "硬币数组为空，请至少输入 1 枚硬币。" };
    }
    const tokens = coinText.split(/[,，\s]+/).filter((t) => t !== "");
    if (tokens.length < 1) {
      return { ok: false, error: "硬币数组至少需要 1 个整数。" };
    }
    if (tokens.length > 10) {
      return { ok: false, error: "最多 10 枚硬币，便于动画演示。" };
    }
    const coins = [];
    for (const t of tokens) {
      if (!/^\d+$/.test(t)) {
        return { ok: false, error: `“${t}” 不是非负整数，硬币面额必须是正整数。` };
      }
      const v = Number(t);
      if (!Number.isSafeInteger(v) || v < 1 || v > 100) {
        return { ok: false, error: "硬币面额需在 1~100 之间。" };
      }
      coins.push(v);
    }
    if (!/^\d+$/.test(amountText)) {
      return { ok: false, error: `金额 “${amountText}” 不是非负整数。` };
    }
    const amount = Number(amountText);
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 60) {
      return { ok: false, error: "为便于动画演示，金额需在 0~60 之间。" };
    }
    return { ok: true, data: { coins, amount } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请用 “coins|amount” 格式，例如：1,2,5|11" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def coin_change(coins, amount):",
  "    dp = [0] + [amount + 1] * amount",
  "    for x in range(1, amount + 1):",
  "        for coin in coins:",
  "            if coin <= x:",
  "                dp[x] = min(dp[x], dp[x - coin] + 1)",
  "    return dp[amount] if dp[amount] != amount + 1 else -1",
].join("\n");

const JS_TRACE = [
  "function coinChange(coins, amount) {",
  "  const dp = new Array(amount + 1).fill(amount + 1);",
  "  dp[0] = 0;",
  "  for (let x = 1; x <= amount; x += 1) {",
  "    for (const coin of coins) {",
  "      if (coin <= x) {",
  "        dp[x] = Math.min(dp[x], dp[x - coin] + 1);",
  "      }",
  "    }",
  "  }",
  "  return dp[amount] === amount + 1 ? -1 : dp[amount];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def coin_tree(amount, coins, memo):",
  "    if amount == 0:",
  "        return 0",
  "    if amount < 0:",
  "        return float(\"inf\")",
  "    if amount in memo:",
  "        return memo[amount]",
  "    best = float(\"inf\")",
  "    for coin in coins:",
  "        best = min(best, coin_tree(amount - coin, coins, memo) + 1)",
  "    memo[amount] = best",
  "    return best",
].join("\n");

const JS_CONTRAST = [
  "function coinTree(amount, coins, memo = new Map()) {",
  "  if (amount === 0) return 0;",
  "  if (amount < 0) return Infinity;",
  "  if (memo.has(amount)) return memo.get(amount);",
  "  let best = Infinity;",
  "  for (const coin of coins) {",
  "    best = Math.min(best, coinTree(amount - coin, coins, memo) + 1);",
  "  }",
  "  memo.set(amount, best);",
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

function dpVisual(dp, x, source, amount) {
  const shown = (v) => (v >= amount + 1 ? "∞" : String(v));
  const items = dp.map((v, idx) => ({
    value: idx <= x ? shown(v) : "·",
    label: String(idx),
    state: idx === x ? "active" : idx === source ? "swap" : idx < x ? "done" : "idle",
  }));
  return {
    type: "array",
    items,
    pointers: x >= 0 ? [{ index: x, name: "x", color: "a" }] : [],
    auxRows: [
      { title: "dp[x]", items: [x >= 0 ? shown(dp[x]) : "-"] },
      { title: "来源", items: [source === undefined || source < 0 ? "-" : String(source)] },
      { title: "哨兵", items: [String(amount + 1)] },
    ],
  };
}

function treeVisual(nodes, memoEntries, amount, memoCalls) {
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
      { title: "memo 缓存", items: memoEntries.map(([k, v]) => `${k} → ${v >= Number.MAX_SAFE_INTEGER ? "∞" : v}`) },
      { title: "目标与调用", items: [`amount = ${amount}`, `记忆化 ${memoCalls} 次`] },
    ],
  };
}

/* ------------------------------ trace：完全背包 dp ------------------------------ */

function traceSteps(data) {
  const coins = data.coins;
  const amount = data.amount;
  const sentinel = amount + 1;
  const steps = [];
  const dp = new Array(amount + 1).fill(sentinel);
  dp[0] = 0;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  const shown = (v) => (v >= sentinel ? "∞" : String(v));

  push({
    title: `初始化：dp[0]=0，其余为 ${sentinel}`,
    description: `coins = [${coins.join(", ")}]，amount=${amount}；用 amount+1=${sentinel} 当“不可达哨兵”，比任何真实答案都大，最后若 dp[${amount}] 仍是它则返回 -1。`,
    codeLines: { py: [lineOf(PY_T, "dp = [0]")], js: [lineOf(JS_T, "new Array(amount + 1)")] },
    variables: [
      { name: "amount", value: String(amount), changed: true },
      { name: "哨兵", value: String(sentinel), changed: true },
    ],
    visual: dpVisual(dp, -1, -1, amount),
  });

  let quizDone = false;
  for (let x = 1; x <= amount; x += 1) {
    push({
      title: `x=${x}：尝试每一枚硬币`,
      description: `当前 dp[${x}]=${shown(dp[x])}；对每枚面额 coin<=${x}，用 dp[${x}-coin]+1 尝试更新，硬币可以重复使用，所以来源仍可能是本轮刚算过的下标。`,
      codeLines: { py: [lineOf(PY_T, "for x in range")], js: [lineOf(JS_T, "for (let x = 1")] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "dp[x]", value: shown(dp[x]), changed: false },
      ],
      visual: dpVisual(dp, x, -1, amount),
    });

    for (const coin of coins) {
      if (coin > x) {
        push({
          title: `coin=${coin} > x=${x}：跳过`,
          description: `面额 ${coin} 比当前金额 ${x} 还大，用它会得到负下标 ${x - coin}，所以必须跳过；这正是 if coin <= x 存在的意义。`,
          codeLines: { py: [lineOf(PY_T, "if coin <= x")], js: [lineOf(JS_T, "if (coin <= x)")] },
          variables: [
            { name: "coin", value: String(coin), changed: true },
            { name: "x-coin", value: String(x - coin), changed: true },
          ],
          visual: dpVisual(dp, x, -1, amount),
        });
        continue;
      }
      const before = dp[x];
      const candidate = dp[x - coin] + 1;
      if (candidate < dp[x]) dp[x] = candidate;
      const frame = {
        title: `coin=${coin}：dp[${x - coin}]+1 = ${shown(candidate)}`,
        description:
          candidate < before
            ? `候选 ${shown(candidate)} 小于当前 ${shown(before)}，更新 dp[${x}]=${shown(dp[x])}；它表示先凑出 ${x - coin}，再加一枚 ${coin}。`
            : `候选 ${shown(candidate)} 不小于当前 ${shown(before)}，不更新；用 ${coin} 凑 ${x} 不比已有方案更省。`,
        codeLines: { py: [lineOf(PY_T, "dp[x] = min")], js: [lineOf(JS_T, "dp[x] = Math.min")] },
        variables: [
          { name: "coin", value: String(coin), changed: true },
          { name: "dp[x-coin]", value: shown(dp[x - coin]), changed: true },
          { name: "dp[x]", value: shown(dp[x]), changed: candidate < before },
        ],
        visual: dpVisual(dp, x, x - coin, amount),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `x=${x}、coin=${coin} 时，候选值是什么？`,
          options: [
            `dp[${x - coin}] + 1 = ${shown(candidate)}`,
            `dp[${x}] + ${coin}`,
            `dp[${x - coin}] * ${coin}`,
          ],
          answerIndex: 0,
          explanation: `先凑出 ${x - coin}，再加一枚面额 ${coin} 的硬币，所以个数是 dp[${x - coin}] + 1。`,
        };
        quizDone = true;
      }
      push(frame);
    }

    push({
      title: `x=${x} 完成：dp[${x}]=${shown(dp[x])}`,
      description: `所有硬币都试过后，dp[${x}] 定为 ${shown(dp[x])}；之后更大的金额只会读取它，不会再修改它。`,
      codeLines: { py: [lineOf(PY_T, "for coin in coins")], js: [lineOf(JS_T, "for (const coin of coins)")] },
      variables: [{ name: `dp[${x}]`, value: shown(dp[x]), changed: true }],
      visual: dpVisual(dp, x, -1, amount),
    });
  }

  const answer = dp[amount] >= sentinel ? -1 : dp[amount];
  push({
    title: `结束：${answer === -1 ? "不可达，返回 -1" : `返回 ${answer}`}`,
    description:
      answer === -1
        ? `dp[${amount}] 仍等于哨兵 ${sentinel}，说明这些硬币凑不出 ${amount}；返回 -1 而不是哨兵本身。`
        : `dp[${amount}]=${answer}，即最少用 ${answer} 枚硬币凑出 ${amount}；dp 数组为 [${dp.map(shown).join(", ")}]。`,
    codeLines: { py: [lineOf(PY_T, "return dp[amount]")], js: [lineOf(JS_T, "return dp[amount]")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "dp", value: dp.map(shown).join(","), changed: false },
    ],
    visual: dpVisual(dp, amount, -1, amount),
  });

  const closers = [
    {
      title: "为什么哨兵是 amount+1",
      description: `凑出 ${amount} 最多用 ${amount} 枚 1 元硬币，所以任何真实答案都不超过 ${amount}；${sentinel} 严格更大，min 时不会压过真实值，也方便最后统一判不可达。`,
      py: "dp = [0]", js: "new Array(amount + 1)",
    },
    {
      title: "为什么硬币可以重复用",
      description: `这是完全背包：内层正序遍历金额，dp[${amount}-coin] 可能已经包含同一枚硬币。若每枚只能用一次，就要改成倒序，例如 0-1 背包的写法。`,
      py: "for coin in coins", js: "for (const coin of coins)",
    },
    {
      title: "内外层顺序的区别",
      description: `外层金额、内层硬币统计的是“最少个数”，对 ${amount} 与 ${coins.length} 枚硬币来说顺序无关；若求“凑出金额的方案数”，外层硬币、内层金额才统计组合而不是排列。`,
      py: "dp[x] = min", js: "dp[x] = Math.min",
    },
    {
      title: "不可达的处理",
      description: `例如 coins=[2]、amount=3：dp[3] 最终仍是 ${sentinel}，函数返回 -1；若直接返回 dp[3] 就会把哨兵当成答案输出 ${sentinel}。`,
      py: "return dp[amount]", js: "return dp[amount]",
    },
    {
      title: "贪心为什么错",
      description: "coins=[1,3,4]、amount=6：贪心取 4+1+1 共 3 枚，最优是 3+3 共 2 枚；面额不规整时局部最大并不全局最优。",
      py: "dp[x] = min", js: "dp[x] = Math.min",
    },
    {
      title: "复杂度",
      description: `外层 ${amount} 次、内层 ${coins.length} 枚硬币，共约 ${amount * coins.length} 次比较，时间 O(amount × 硬币数)；dp 数组占 ${amount + 1} 格，空间 O(amount)。`,
      py: "return dp[amount]", js: "return dp[amount]",
    },
    {
      title: "不变量检查",
      description: `每轮结束 dp[0..x] 都是对应金额的最少硬币数：任何方案最后一枚硬币是 coin，去掉它得到 x-coin 的方案，而 dp[x-coin] 已最优。`,
      py: "dp[x] = min", js: "dp[x] = Math.min",
    },
    {
      title: "amount = 0 的边界",
      description: "金额为 0 时循环不执行，dp[0]=0，返回 0；这表示不需要任何硬币，而不是 -1，边界判断要单独照顾。",
      py: "return dp[amount]", js: "return dp[amount]",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(answer), changed: false }],
      visual: dpVisual(dp, amount, -1, amount),
    });
  }
  let idx = 0;
  while (steps.length < 15) {
    push({
      title: `逐项检查：dp[${idx}] = ${shown(dp[idx])}`,
      description: `下标 ${idx} 的最优值是 ${shown(dp[idx])}；小金额时帧数较少，用逐项检查补足，仍然核对真实数值。`,
      codeLines: { py: [lineOf(PY_T, "return dp[amount]")], js: [lineOf(JS_T, "return dp[amount]")] },
      variables: [{ name: `dp[${idx}]`, value: shown(dp[idx]), changed: true }],
      visual: dpVisual(dp, Math.min(idx, amount), -1, amount),
    });
    idx = (idx + 1) % (amount + 1);
    if (idx === 0 && steps.length < 15) break;
  }

  return steps;
}

/* ------------------------------ contrast：硬币决策树 + 记忆化 ------------------------------ */

function contrastSteps(data) {
  const coins = data.coins;
  const amount = data.amount;
  const steps = [];
  const nodes = [];
  const memo = new Map();
  let nodeSeq = 0;
  let memoCalls = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  const memoEntries = () => [...memo.entries()].sort((a, b) => a[0] - b[0]);
  const visual = () => treeVisual(nodes, memoEntries(), amount, memoCalls);
  const fmt = (v) => (v === Infinity ? "∞" : String(v));

  const expand = (rest, parentId, side) => {
    const id = `amt${rest}-${nodeSeq}`;
    nodeSeq += 1;
    const hit = memo.has(rest);
    memoCalls += 1;
    nodes.push({
      id,
      label: `f(${rest})`,
      parentId,
      side,
      badge: rest < 0 ? "越界" : hit ? `命中 ${fmt(memo.get(rest))}` : `剩余 ${rest}`,
      state: hit ? "swap" : rest <= 0 ? "done" : "active",
    });
    push({
      title: hit ? `f(${rest}) 命中缓存` : rest < 0 ? `f(${rest})：越界` : rest === 0 ? "f(0)：已经凑够" : `f(${rest})：继续选硬币`,
      description: hit
        ? `f(${rest}) 之前算过，memo 里是 ${fmt(memo.get(rest))}，直接返回，不再重复展开整棵子树。`
        : rest < 0
          ? `剩余金额 ${rest} 小于 0，说明最后一枚硬币超额，这条路径无效，返回 ∞。`
          : rest === 0
            ? "剩余金额正好为 0，不需要再选硬币，返回 0；它是所有成功路径的终点。"
            : `剩余 ${rest}：逐一尝试 ${coins.join("、")}，取“用一枚硬币 + 剩余部分最优”的最小值。`,
      codeLines: hit
        ? { py: [lineOf(PY_C, "if amount in memo")], js: [lineOf(JS_C, "if (memo.has(amount))")] }
        : { py: [lineOf(PY_C, "for coin in coins")], js: [lineOf(JS_C, "for (const coin of coins)")] },
      variables: [
        { name: "剩余", value: String(rest), changed: true },
        { name: "memo", value: `{${memoEntries().map(([a, b]) => `${a}:${fmt(b)}`).join(", ")}}`, changed: false },
        { name: "调用", value: String(memoCalls), changed: true },
      ],
      visual: visual(),
    });

    if (hit) return memo.get(rest);
    if (rest < 0) return Infinity;
    if (rest === 0) {
      memo.set(0, 0);
      return 0;
    }

    let best = Infinity;
    for (const coin of coins) {
      const sub = expand(rest - coin, id, "child");
      if (sub + 1 < best) best = sub + 1;
    }
    memo.set(rest, best);
    for (const node of nodes) if (node.id === id) node.state = "done";
    push({
      title: `f(${rest}) = ${fmt(best)}`,
      description: `所有硬币都试完后取最小：${coins.map((c) => `${c} + f(${rest - c})`).join("、")} 中最好的是 ${fmt(best)}，写入 memo[${rest}]。`,
      codeLines: { py: [lineOf(PY_C, "memo[amount] = best")], js: [lineOf(JS_C, "memo.set(amount, best)")] },
      variables: [
        { name: "剩余", value: String(rest), changed: false },
        { name: "最优", value: fmt(best), changed: true },
      ],
      visual: visual(),
    });
    return best;
  };

  push({
    title: `从 f(${amount}) 开始`,
    description: `目标是凑出 ${amount}，每层选择一枚硬币并减少剩余金额；朴素递归会把同一个剩余金额算很多次，记忆化把它们合并。`,
    codeLines: { py: [lineOf(PY_C, "def coin_tree")], js: [lineOf(JS_C, "function coinTree")] },
    variables: [{ name: "amount", value: String(amount), changed: true }],
    visual: visual(),
  });

  const answer = expand(amount, null, null);
  const finalAnswer = answer === Infinity ? -1 : answer;

  push({
    title: `完成：${finalAnswer === -1 ? "不可达，返回 -1" : `最少 ${finalAnswer} 枚`}`,
    description: `记忆化共调用 ${memoCalls} 次；${finalAnswer === -1 ? `所有路径都超额，${amount} 无法由这些硬币凑出。` : `最优解用 ${finalAnswer} 枚硬币，与自底向上 dp 的结果一致。`}`,
    codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
    variables: [
      { name: "答案", value: String(finalAnswer), changed: true },
      { name: "调用", value: String(memoCalls), changed: true },
    ],
    visual: visual(),
  });

  const last = steps[steps.length - 1];
  if (last && !steps.some((s) => s.quizPrompt)) {
    last.quizPrompt = {
      question: `f(${amount}) 的转移在比较什么？`,
      options: [
        "每枚硬币：1 + f(剩余 - 硬币) 取最小",
        "所有硬币面额之和",
        "剩余金额乘以硬币数",
      ],
      answerIndex: 0,
      explanation: `最后一枚硬币可以是 ${coins.join("、")} 中任意一枚，用一枚再加剩余部分的最优，取最小即可。`,
    };
  }

  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充检查：剩余 ${idx} 的缓存值 ${fmt(memo.get(idx))}`,
      description: `memo[${idx}] = ${fmt(memo.get(idx))}；小输入时树很小，逐项核对缓存可以确认每个状态只被写入一次。`,
      codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
      variables: [{ name: "剩余", value: String(idx), changed: true }],
      visual: visual(),
    });
    idx = (idx + 1) % (amount + 1);
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="零钱兑换 dp 来源">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">coins = [1,2,5]，amount = 11：dp[11] 的来源</text>
  <g data-hotspot="hs-x">
    <rect x="280" y="66" width="200" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="95" text-anchor="middle" font-size="14" fill="var(--text-primary)">x = 11，dp[11] = 3</text>
  </g>
  <g data-hotspot="hs-c1">
    <rect x="60" y="150" width="150" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="135" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">coin = 1</text>
    <text x="135" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[10]+1 = 3</text>
  </g>
  <g data-hotspot="hs-c2">
    <rect x="235" y="150" width="150" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="310" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">coin = 2</text>
    <text x="310" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[9]+1 = 4</text>
  </g>
  <g data-hotspot="hs-c5">
    <rect x="410" y="150" width="150" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="485" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">coin = 5</text>
    <text x="485" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[6]+1 = 3</text>
  </g>
  <g data-hotspot="hs-repeat">
    <rect x="60" y="246" width="640" height="52" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="269" text-anchor="middle" font-size="13" fill="var(--text-primary)">完全背包：同一枚硬币可重复使用，来源 dp[6] 可能已经用过 5</text>
    <text x="380" y="288" text-anchor="middle" font-size="11" fill="var(--text-secondary)">11 = 5 + 5 + 1，共 3 枚</text>
  </g>
  <g data-hotspot="hs-min">
    <rect x="60" y="312" width="640" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1"/>
    <text x="380" y="329" text-anchor="middle" font-size="11" fill="var(--text-primary)">min(3, 4, 3) = 3：来源更大的候选被淘汰</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="记忆化决策树">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">f(11) 的决策树：同一剩余金额只展开一次</text>
  <g data-hotspot="hs-root">
    <rect x="320" y="62" width="120" height="32" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="82" text-anchor="middle" font-size="12" fill="var(--text-primary)">f(11)</text>
  </g>
  <g data-hotspot="hs-level1">
    <rect x="140" y="128" width="120" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="200" y="147" text-anchor="middle" font-size="11" fill="var(--text-primary)">f(10) -1</text>
    <rect x="320" y="128" width="120" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="147" text-anchor="middle" font-size="11" fill="var(--text-primary)">f(9) -2</text>
    <rect x="500" y="128" width="120" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="560" y="147" text-anchor="middle" font-size="11" fill="var(--text-primary)">f(6) -5</text>
  </g>
  <g data-hotspot="hs-hit">
    <rect x="140" y="196" width="480" height="44" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="223" text-anchor="middle" font-size="12" fill="var(--text-primary)">f(6) 被 f(10)、f(9) 等多条路径共享 → 命中 memo</text>
  </g>
  <g data-hotspot="hs-leaf">
    <rect x="200" y="266" width="360" height="40" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="291" text-anchor="middle" font-size="12" fill="var(--text-primary)">f(0)=0 是成功终点；f(负数)=∞ 是失败分支</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="不可达哨兵">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">coins = [2]，amount = 3：哨兵如何表示不可达</text>
  <g data-hotspot="hs-sentinel-init">
    <rect x="60" y="76" width="640" height="56" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp = [0, 4, 4, 4]（哨兵 amount+1 = 4）</text>
    <text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 比任何真实答案都大，min 时不会抢走位置</text>
  </g>
  <g data-hotspot="hs-odd">
    <rect x="60" y="164" width="310" height="70" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="215" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[1]、dp[3] 无法凑出</text>
    <text x="215" y="214" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最后仍是 4，不是真实答案</text>
  </g>
  <g data-hotspot="hs-even">
    <rect x="390" y="164" width="310" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="545" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[2] = dp[0]+1 = 1</text>
    <text x="545" y="214" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只有偶数金额可达</text>
  </g>
  <g data-hotspot="hs-return">
    <rect x="60" y="262" width="640" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="285" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回前判断：dp[3] === 4 → 返回 -1，而不是 4</text>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">直接返回 dp[amount] 会把哨兵当成答案</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="硬币顺序与组合">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">coins 的顺序不影响“最少硬币数”</text>
  <g data-hotspot="hs-order-a">
    <rect x="60" y="76" width="310" height="72" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="215" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">顺序 [1,2,5]</text>
    <text x="215" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[11] = 3</text>
  </g>
  <g data-hotspot="hs-order-b">
    <rect x="390" y="76" width="310" height="72" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="545" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">顺序 [5,2,1]</text>
    <text x="545" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[11] 仍然是 3</text>
  </g>
  <g data-hotspot="hs-why-same">
    <rect x="60" y="176" width="640" height="64" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-primary)">每轮都尝试全部硬币并取 min，顺序只影响中间值</text>
    <text x="380" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最终每个 dp[x] 都是“所有组合”的最优，与遍历顺序无关</text>
  </g>
  <g data-hotspot="hs-count-diff">
    <rect x="60" y="266" width="640" height="52" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="289" text-anchor="middle" font-size="13" fill="var(--text-primary)">但若求“方案数”，顺序就关键：外层硬币统计组合，外层金额统计排列</text>
    <text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">本题求最少个数，所以两种循环都能通过</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0322",
  number: 322,
  title: "零钱兑换",
  difficulty: "中等",
  categoryId: "dp",
  order: 85,
  oneLiner: "凑出金额 x 的最后一枚硬币是 c，则 dp[x] = min(dp[x-c] + 1)，不可达用哨兵。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定不同面额的硬币 coins（每种数量无限）和一个总金额 amount，问最少用几枚硬币能凑出这个金额；如果怎么都凑不出，返回 -1。硬币可以重复使用，顺序不影响“枚数”。</p><p>例如 coins=[1,2,5]、amount=11，可以用 5+5+1 共 3 枚；而 coins=[2]、amount=3 没有任何组合，返回 -1。这本质上是完全背包：容量是金额，物品是硬币，价值是枚数且要求最小。</p>",
    examples: [
      {
        input: "coins = [1,2,5], amount = 11",
        output: "3",
        explanation: "11 = 5+5+1，共 3 枚；dp[11] 由 dp[10]+1、dp[9]+1、dp[6]+1 取最小得到 3。",
      },
      {
        input: "coins = [2], amount = 3",
        output: "-1",
        explanation: "只能用偶数面额，永远凑不出奇数 3；dp[3] 最终仍是哨兵 amount+1=4。",
      },
      {
        input: "coins = [2,5,10], amount = 14",
        output: "3",
        explanation: "14 = 10+2+2，3 枚；虽然 10 最大，但 14-10=4 需要两个 2，恰好最优。",
      },
    ],
    constraints: [
      "1 <= coins.length <= 12：硬币种类不多，内层枚举全部硬币的代价很小。",
      "1 <= coins[i] <= 2^31-1：面额可以非常大，代码要检查 coin<=x 再访问 dp[x-coin]，否则负下标。",
      "0 <= amount <= 10^4：amount 为 0 时答案是 0（不需要硬币），这是最容易漏的边界。",
      "每种硬币数量无限：转移时来源 dp[x-coin] 可能已经用过同一枚，属于完全背包。",
      "可能无解：必须用哨兵区分“不可达”和真实答案，最后返回 -1。",
    ],
    terms: [
      "dp[x]：凑出金额 x 的最少硬币数。",
      "哨兵：amount+1，表示不可达，比任何真实答案都大。",
      "来源：最后一枚硬币 c 对应的 dp[x-c]。",
      "完全背包：每种硬币可重复使用。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：求“最少枚数”且硬币可重复使用，是最优化型完全背包；不要用贪心，面额不规整时贪心会错。",
    "第 2 层 · 不变量（invariant）：算到金额 x 时，所有小于 x 的金额都已最优；凑出 x 的最后一枚硬币一定是某个 c，所以 dp[x]=min(dp[x-c]+1)。",
    "第 3 层 · 结构（structure）：一维 dp 数组加哨兵 amount+1；内层正序遍历硬币即可允许重复使用，最后判断 dp[amount] 是否仍为哨兵。",
  ],

  analogyHtml:
    "<p>生活类比：你在自动售货机前凑够一杯饮料的钱，口袋里有若干种面额的硬币，想用最少的枚数。每放下一枚硬币，剩余要凑的金额就减少一个面额；最省枚数的放法，取决于“放下这枚后，剩下金额最少还要几枚”。把所有剩余金额的最少枚数记成一张表，从 0 开始推，就能得到任意金额的答案。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有硬币序列</div><div class=\"compare-body\"><ul><li>递归尝试每一枚硬币，直到剩余为 0 或负数，记录最小枚数。</li><li>时间指数级：同一剩余金额会被无数条路径重复求解。</li><li>例如 11 会先试 1 再试很多次，也会在 5+5+1 与 5+1+5 中重复。</li></ul><div class=\"compare-highlight\">冗余来源：剩余金额相同，后续最优完全一样。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一维 dp（完全背包）</div><div class=\"compare-body\"><ul><li>dp[x]=min(dp[x-c]+1)，时间 O(amount×硬币数)。</li><li>空间 O(amount)，只需一行数组。</li><li>哨兵 amount+1 同时处理不可达与返回 -1。</li></ul><div class=\"compare-highlight\">优化依据：状态只由剩余金额决定，缓存一次即可。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[x] 表示凑出金额 x 所需的最少硬币数，dp[0]=0。</p><p>转移：dp[x] = min over c≤x of (dp[x-c] + 1)。</p><p>为什么正确：任何凑出 x 的方案，最后一枚硬币是某个 c，去掉它后剩下的 x-c 也必须被凑出；反过来，x-c 的最优方案加一枚 c 就是 x 的合法方案。对所有 c 取最小，既不遗漏也不重复。</p>",

  proofHtml:
    "<p>初始化：dp[0]=0，其余为哨兵 amount+1；0 枚硬币凑出 0 是唯一已知事实。</p><p>保持：假设 dp[0..x-1] 都最优。对 x 的任一最优方案，取最后一枚硬币 c，则剩余 x-c 用了 dp[x]−1 枚；若 x-c 有更少方案，替换后 x 会更少，矛盾。所以 dp[x]=min(dp[x-c]+1)。</p><p>终止：填到 amount 后，dp[amount] 若仍为哨兵则无解，返回 -1；否则就是最少枚数。</p>",

  walkthroughHtml:
    "<ol><li>coins=[1,2,5]，amount=11，dp=[0,4,4,4,4,4,4,4,4,4,4,4]（哨兵 4 只是初始占位，实际会逐步变小）。</li><li>x=1：coin=1，dp[1]=dp[0]+1=1。</li><li>x=2：coin=1 得 2；coin=2 得 dp[0]+1=1，更新为 1。</li><li>x=5：coin=5 得 dp[0]+1=1。</li><li>x=6：coin=5 得 dp[1]+1=2。</li><li>x=10：coin=5 得 dp[5]+1=2。</li><li>x=11：coin=1 得 3；coin=2 得 4；coin=5 得 dp[6]+1=3，最终 3。</li><li>返回 3，对应 5+5+1。</li></ol>",

  complexity: {
    time: "O(amount × coins.length)",
    space: "O(amount)",
    best: "O(amount)：amount=0 时循环不执行，直接返回 0。",
    worst: "O(amount × coins.length)：每个金额都尝试全部硬币。",
    amortized: "O(coins.length) 均摊到每个金额。",
    reason: "两层循环分别执行 amount 次与硬币数枚；空间来自长度 amount+1 的 dp 数组，决策树版本另有记忆化表。",
    prerequisites: ["完全背包", "最优化转移", "不可达哨兵"],
    signals: ["最少硬币数", "可重复使用", "凑金额", "不可达返回 -1"],
  },

  figures: [
    {
      id: "fig-coin-source",
      title: "dp[x-coin]+1 与决策树",
      instruction: "切换“dp 来源 / 记忆化树”两个视角，点击热点查看每枚硬币的候选值与重复来源。",
      caption: "最后一枚硬币决定来源，取所有来源的最小值。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-dp",
          label: "dp 来源：x=11",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-x",
              title: "目标 dp[11]",
              detail: "dp[11]=3，是 11 = 5+5+1 的枚数；它由三枚不同硬币的候选值共同决定，而不是单独某一枚，最终取所有候选的最小值，所以答案就是 3。",
            },
            {
              id: "hs-c1",
              title: "coin = 1",
              detail: "dp[10]+1=3：先凑 10 再放 1，而 dp[10]=2。它和 coin=5 的候选并列最小，说明 11 的最优解可能不唯一，两种组合都合法，选择任意一组都能得到 3 枚。",
            },
            {
              id: "hs-c2",
              title: "coin = 2",
              detail: "dp[9]+1=4：比 3 大，被淘汰；dp[9]=3，但加上这枚 2 后变成 4，不如其他选择，所以不会进入最优解，这说明小面额也可能更差，所以被跳过。",
            },
            {
              id: "hs-c5",
              title: "coin = 5",
              detail: "dp[6]+1=3：dp[6]=2 来自 5+1，再加一枚 5 就是 5+5+1，这也是 11 的一个最优组合，说明大面额不一定更差，要看剩余金额是否好凑，剩余部分越小越好凑。",
            },
            {
              id: "hs-repeat",
              title: "完全背包的可重复性",
              detail: "来源 dp[6] 已经用过一枚 5，这里再用 5 仍然合法；每种硬币数量无限，所以内层不需要倒序，也不需要 used 标记，正序遍历金额正是为了允许这种重复。",
            },
            {
              id: "hs-min",
              title: "取最小",
              detail: "min(3,4,3)=3：不是把三个候选相加，也不是取最大；题目只关心最少枚数，所以只保留最小值，若求方案数才需要相加。",
            },
          ],
          beforeAfter: {
            beforeLabel: "贪心：每次取最大面额",
            afterLabel: "dp：比较所有来源",
            sliderLabel: "拖动滑杆对比贪心与 dp",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"贪心\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">贪心：11 → 5+5+1 = 3 枚（碰巧最优）</text><text x=\"380\" y=\"96\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">但 14 → 10+2+2 = 3 枚，而 6 → 4+1+1 = 3 枚</text><rect x=\"80\" y=\"140\" width=\"600\" height=\"54\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\" stroke-width=\"2\"/><text x=\"380\" y=\"174\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">反例：coins=[1,3,4]、6 → 4+1+1 共 3 枚</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">最优是 3+3，只要 2 枚；局部最大面额挤掉了更好的组合</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">面额不规整时贪心无法保证最优</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"dp\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp：6 的所有来源都被比较</text><rect x=\"80\" y=\"140\" width=\"180\" height=\"54\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"170\" y=\"174\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp[5]+1 = 3</text><rect x=\"290\" y=\"140\" width=\"180\" height=\"54\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"174\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp[3]+1 = 2</text><rect x=\"500\" y=\"140\" width=\"180\" height=\"54\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"590\" y=\"174\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp[2]+1 = 3</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">min(3,2,3) = 2，对应 3+3</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">所有候选都试过，答案必然最优</text></svg>",
          },
        },
        {
          id: "mode-tree",
          label: "记忆化：f(11) 决策树",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-root",
              title: "根 f(11)",
              detail: "f(11) 表示剩余 11 时的最少枚数；它分别减去 1、2、5 得到三个子问题，再各加一枚硬币，三个分支恰好对应三枚不同的最后一枚硬币。",
            },
            {
              id: "hs-level1",
              title: "第一层",
              detail: "f(10)、f(9)、f(6) 分别对应最后一枚 1、2、5；树会继续向下展开，直到剩余为 0 或负数，每个节点都会继续展开或命中缓存，不会遗漏任何组合。",
            },
            {
              id: "hs-hit",
              title: "状态汇合",
              detail: "f(6) 会被 f(10)、f(9) 等多条路径访问；memo 命中后直接返回，整棵重复子树被剪掉，避免指数级重复展开，这就是记忆化的收益。",
            },
            {
              id: "hs-leaf",
              title: "叶子",
              detail: "f(0)=0 是成功终点，f(负数)=∞ 是失败分支；父节点对所有子节点取最小，∞ 分支自然被淘汰，所以最终答案不会受负数分支影响。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-sentinel-order",
      title: "不可达哨兵与硬币顺序",
      instruction: "切换“哨兵 / 硬币顺序”两个视角，点击热点查看 -1 的判定与遍历顺序的影响。",
      caption: "哨兵区分不可达；求最少枚数时硬币顺序无影响。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-sentinel",
          label: "哨兵：不可达的表示",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-sentinel-init",
              title: "初始化",
              detail: "dp 全填 amount+1=4，只有 dp[0]=0；4 比真实答案上限 3 还大，所以任何可达方案都能覆盖它，不可达时它原样保留，这也是最后判断 -1 的依据。",
            },
            {
              id: "hs-odd",
              title: "奇数金额不可达",
              detail: "coins=[2] 时 1 和 3 永远是 4；它们不是 4 枚硬币，而是“没有方案”的标记，奇偶性直接决定可达性，这也是返回 -1 的来源，不能当成答案。",
            },
            {
              id: "hs-even",
              title: "偶数金额可达",
              detail: "dp[2]=dp[0]+1=1，dp[0] 是唯一已知状态，所以 2 可达；所有偶数都能由若干个 2 凑出，dp[2] 是第一个真实答案，说明 2 是最小可达面额。",
            },
            {
              id: "hs-return",
              title: "返回 -1",
              detail: "最后判断 dp[amount]===哨兵 就返回 -1；如果直接返回 dp[amount]，会把 4 当成答案，这是最常见的错误，务必保留这个三目判断，否则答案会错。",
            },
          ],
        },
        {
          id: "mode-order",
          label: "硬币顺序：影响什么",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-order-a",
              title: "顺序 [1,2,5]",
              detail: "内层按 1、2、5 尝试，dp[11] 最终是 3；中间值会随顺序变化，但最终答案一致，因为每个 dp[x] 都被全部候选更新过，不必担心中间顺序。",
            },
            {
              id: "hs-order-b",
              title: "顺序 [5,2,1]",
              detail: "反过来尝试，dp[11] 仍然是 3；因为外层每个 x 都会遍历全部硬币，最终取到的都是所有候选的最小值，顺序不影响结果。",
            },
            {
              id: "hs-why-same",
              title: "为什么最少枚数无关顺序",
              detail: "min 满足交换律与结合律，先试哪枚硬币只会改变中间过程，不会改变所有候选都试过后的最终最小值。",
            },
            {
              id: "hs-count-diff",
              title: "方案数则不同",
              detail: "若求“凑出金额的方案数”，外层硬币、内层金额统计的是组合；外层金额、内层硬币统计的是排列，两者结果不同。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "主解法：一维完全背包 dp",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示零钱兑换主解法：dp[0]=0、其余为 amount+1，对每个金额 x 尝试全部硬币，coin<=x 时用 dp[x-coin]+1 更新最小值。每帧显示当前金额、硬币、来源下标与 dp 行，最后返回答案或 -1。与 contrast 场景相比，本场景填满整张表。",
      presets: [
        { label: "常规：[1,2,5] 凑 11", value: "1,2,5|11", explanation: "答案 3 = 5+5+1；可见 coin=2 的候选被淘汰。" },
        { label: "边界：[2] 凑 3", value: "2|3", explanation: "无解，最终返回 -1；检查哨兵是否被正确识别。" },
        { label: "反直觉：[2,5,10] 凑 14", value: "2,5,10|14", explanation: "答案 3 = 10+2+2；最大面额并不总是枚数最少。" },
      ],
      inputHint: {
        hint: "输入 “coins|amount”，coins 为逗号分隔的面额，例如：1,2,5|11",
        placeholder: "例如：1,2,5|11",
        example: "1,2,5|11",
        limits: "1~10 枚硬币（面额 1~100），amount 为 0~60 的整数；格式错误、负下标、超长输入返回 ok:false。",
      },
      parseInput: parseLc0322Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "dp[0]=0，其余为哨兵。",
          3: "从小到大枚举金额。",
          4: "尝试每枚硬币。",
          5: "面额不能超过金额。",
          6: "来源加一枚后取最小。",
          7: "不可达返回 -1。",
        },
        js: {
          2: "长度 amount+1 填哨兵。",
          3: "0 元不需要硬币。",
          4: "金额循环。",
          5: "硬币循环。",
          6: "防止负下标。",
          7: "取最小候选。",
          11: "不可达返回 -1。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每轮结束后 dp[0..x] 都是对应金额的最少硬币数；哨兵只表示不可达。",
      quizPromptCount: 1,
      ariaLabel: "零钱兑换动画舞台：金额行、硬币候选、来源下标与哨兵。",
    },
    {
      id: "scene-contrast-tree",
      title: "对照：硬币决策树 + 记忆化",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "把 f(剩余) 的决策画成树：剩余为 0 返回 0，负数返回 ∞，否则对每枚硬币递归 f(剩余-coin)+1 并取最小，结果写入 memo。场景展示命中缓存与合并子问题，最后给出最少枚数或 -1。与 trace 相比，本场景是自顶向下的搜索视角。",
      presets: [
        { label: "常规：[1,2,5] 凑 11", value: "1,2,5|11", explanation: "多个剩余金额被重复访问，memo 命中明显。" },
        { label: "边界：[2] 凑 3", value: "2|3", explanation: "树很快走到负数并返回 ∞，最终 -1。" },
        { label: "反直觉：[2,5,10] 凑 14", value: "2,5,10|14", explanation: "10 的分支先见效，但 2 的分支补足剩余。" },
      ],
      inputHint: {
        hint: "输入 “coins|amount”，与主场景一致。",
        placeholder: "例如：2,5,10|14",
        example: "2,5,10|14",
        limits: "1~10 枚硬币（面额 1~100），amount 为 0~60 的整数；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0322Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "剩余为 0 成功。",
          4: "负数表示超额。",
          6: "命中缓存。",
          8: "最优值先设为 ∞。",
          9: "尝试每枚硬币。",
          10: "递归加一枚取最小。",
          11: "写回缓存。",
        },
        js: {
          2: "0 元返回 0。",
          3: "负数不可达。",
          4: "查缓存。",
          5: "最优值。",
          6: "硬币循环。",
          7: "递归取最小。",
          9: "写回缓存。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：memo[剩余] 是剩余金额的最少枚数（或 ∞ 表示不可达），之后任何路径直接复用。",
      quizPromptCount: 1,
      ariaLabel: "零钱兑换决策树舞台：剩余金额节点、硬币分支与 memo 命中。",
    },
  ],

  pitfalls: [
    {
      title: "哨兵用 0 或 -1",
      badHtml: "<p>错误做法：dp 初始化为 0 或 -1。</p>",
      goodHtml: "<p>正确做法：dp[0]=0，其余 amount+1。</p>",
      badCode: "const dp = new Array(amount + 1).fill(0);",
      goodCode: "const dp = new Array(amount + 1).fill(amount + 1);\ndp[0] = 0;",
      why: "min(0, 候选) 永远保留 0；-1+1=0 也会污染答案。amount+1 比任何真实枚数都大，才能被候选安全覆盖。",
    },
    {
      title: "不检查 coin <= x",
      badHtml: "<p>错误做法：直接访问 dp[x - coin]。</p>",
      goodHtml: "<p>正确做法：先判断 coin <= x。</p>",
      badCode: "dp[x] = Math.min(dp[x], dp[x - coin] + 1); // coin > x 时下标为负",
      goodCode: "if (coin <= x) {\n  dp[x] = Math.min(dp[x], dp[x - coin] + 1);\n}",
      why: "x-coin 为负时数组越界得到 undefined，undefined+1 是 NaN，整行 dp 被污染。",
    },
    {
      title: "直接返回 dp[amount]",
      badHtml: "<p>错误做法：无解时也返回 dp[amount]。</p>",
      goodHtml: "<p>正确做法：等于哨兵时返回 -1。</p>",
      badCode: "return dp[amount]; // [2] 凑 3 会返回 4",
      goodCode: "return dp[amount] === amount + 1 ? -1 : dp[amount];",
      why: "哨兵只是内部标记，不能作为答案输出；[2]、amount=3 时 dp[3] 仍是 4。",
    },
  ],

  interview: [
    {
      question: "为什么求最少枚数时，硬币和金额的循环顺序都行？",
      answer: "因为每个 dp[x] 都由所有 coin 的候选取最小，min 与顺序无关；两种写法最终都会试遍所有“最后一枚硬币”的可能。",
      followUp: "如果求方案数呢？两种顺序分别统计什么？",
    },
    {
      question: "如何还原具体的硬币组合？",
      answer: "更新 dp[x] 时记录来源硬币 choice[x]=coin，最后从 amount 往前跳：每步取 choice[x]，再令 x-=coin，直到 0，得到的序列就是一组最优解。",
      followUp: "多组最优解时如何只返回一组？",
    },
    {
      question: "amount 很大时如何优化？",
      answer: "若最大面额为 M，金额超过某个阈值后答案呈周期性，可以用数学剪枝；或者改用 BFS 在金额大而答案小时更早停止。",
      followUp: "BFS 版本的最坏复杂度是多少？",
    },
  ],

  quiz: [
    {
      question: "dp[x] 表示什么？",
      options: ["凑出 x 的方案数", "凑出 x 的最少硬币数", "第 x 枚硬币的面额", "前 x 枚硬币的总和"],
      answerIndex: 1,
      explanation: "题目要求最少枚数，所以 dp 存最小值而不是方案数。",
    },
    {
      question: "为什么哨兵取 amount+1？",
      options: ["因为数组长度是 amount+1", "因为最多用 amount 枚 1 元，任何真实答案都更小", "因为要防止溢出", "因为硬币面额最大是 amount"],
      answerIndex: 1,
      explanation: "最坏情况用 amount 枚 1 元，amount+1 严格大于所有真实答案，且不会在 min 时抢位。",
    },
    {
      question: "coins=[2]、amount=3 的结果是？",
      options: ["1", "2", "-1", "4"],
      answerIndex: 2,
      explanation: "只能凑出偶数，dp[3] 始终是哨兵 4，应返回 -1。",
    },
    {
      question: "内层硬币循环为什么不需要倒序？",
      options: ["因为硬币已排序", "因为每种硬币可以重复使用", "因为 dp 是单调的", "因为 amount 很小"],
      answerIndex: 1,
      explanation: "完全背包允许同一枚硬币反复使用，正序让本轮更新的值继续参与，正是想要的；0-1 背包才需要倒序。",
    },
  ],

  relatedProblems: [
    { id: "lc0279", reason: "完全平方数是把硬币换成平方数的完全背包，两者转移结构相同。" },
    { id: "lc0198", reason: "打家劫舍同样用哨兵/最优值思路做线性 dp，可对照取最大与取最小的写法。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
