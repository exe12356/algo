/* ==========================================================================
   lc0279.js — LeetCode Hot 100 内容模块（完全平方数）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：一维 dp 枚举平方数；contrast：BFS 逐层最短路
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0279Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入一个正整数 n，例如：12" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：只需要一个 1~20 的整数 n。" };
    }
    if (!/^\d+$/.test(text)) {
      return { ok: false, error: `“${text}” 不是非负整数，请输入 1~20 的整数。` };
    }
    const n = Number(text);
    if (!Number.isSafeInteger(n) || n < 1) {
      return { ok: false, error: "n 必须是至少为 1 的整数。" };
    }
    if (n > 20) {
      return { ok: false, error: "为便于动画演示，n 最多 20；更大的 n 算法同样成立，只是帧数过多。" };
    }
    return { ok: true, data: { n } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入一个 1~20 的整数。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def num_squares(n):",
  "    dp = [0] + [float(\"inf\")] * n",
  "    for i in range(1, n + 1):",
  "        j = 1",
  "        while j * j <= i:",
  "            dp[i] = min(dp[i], dp[i - j * j] + 1)",
  "            j += 1",
  "    return dp[n]",
].join("\n");

const JS_TRACE = [
  "function numSquares(n) {",
  "  const dp = new Array(n + 1).fill(Infinity);",
  "  dp[0] = 0;",
  "  for (let i = 1; i <= n; i += 1) {",
  "    for (let j = 1; j * j <= i; j += 1) {",
  "      dp[i] = Math.min(dp[i], dp[i - j * j] + 1);",
  "    }",
  "  }",
  "  return dp[n];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def num_squares_bfs(n):",
  "    queue = [(n, 0)]",
  "    seen = {n}",
  "    while queue:",
  "        value, dist = queue.pop(0)",
  "        if value == 0:",
  "            return dist",
  "        k = 1",
  "        while k * k <= value:",
  "            nxt = value - k * k",
  "            if nxt not in seen:",
  "                seen.add(nxt)",
  "                queue.append((nxt, dist + 1))",
  "            k += 1",
  "    return 0",
].join("\n");

const JS_CONTRAST = [
  "function numSquaresBfs(n) {",
  "  const queue = [[n, 0]];",
  "  const seen = new Set([n]);",
  "  while (queue.length) {",
  "    const [value, dist] = queue.shift();",
  "    if (value === 0) return dist;",
  "    for (let k = 1; k * k <= value; k += 1) {",
  "      const next = value - k * k;",
  "      if (!seen.has(next)) {",
  "        seen.add(next);",
  "        queue.push([next, dist + 1]);",
  "      }",
  "    }",
  "  }",
  "  return 0;",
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

function squaresOf(i) {
  const out = [];
  for (let j = 1; j * j <= i; j += 1) out.push(j * j);
  return out;
}

function dpVisual(dp, i, source) {
  const items = dp.map((v, idx) => ({
    value: idx <= i ? (v === Infinity ? "∞" : String(v)) : "·",
    label: String(idx),
    state: idx === i ? "active" : idx === source ? "swap" : idx < i ? "done" : "idle",
  }));
  return {
    type: "array",
    items,
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "平方候选", items: i >= 0 ? squaresOf(i).map((s) => String(s)) : [] },
      { title: "dp[i]", items: [i >= 0 ? (dp[i] === Infinity ? "∞" : String(dp[i])) : "-"] },
      { title: "来源", items: [source === undefined || source < 0 ? "-" : String(source)] },
    ],
  };
}

function bfsVisual(layers, current, queue) {
  const buckets = [...layers.entries()].map(([dist, values]) => ({
    key: `第 ${dist} 层`,
    items: values.map((v) => ({ key: String(v), value: v === current ? "当前" : "已访问", state: v === current ? "active" : "done" })),
    state: values.includes(current) ? "active" : "idle",
  }));
  return {
    type: "hash-map",
    buckets,
    hotKey: current === undefined ? undefined : `第 ${layers.size - 1} 层`,
    probePath: current === undefined ? [] : [{ key: String(current), state: "active", label: "取出" }],
    sidePanel: [
      { label: "当前值", value: current === undefined ? "-" : String(current), state: "active" },
      { label: "队列", value: queue.length ? queue.map((x) => x[0]).join(",") : "空", state: "idle" },
      { label: "层数", value: String(layers.size), state: "done" },
    ],
    capacity: 12,
  };
}

/* ------------------------------ trace：dp 枚举平方数 ------------------------------ */

function traceSteps(data) {
  const n = data.n;
  const steps = [];
  const dp = new Array(n + 1).fill(Infinity);
  dp[0] = 0;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：dp[0]=0，其余为 ∞`,
    description: `n=${n}；dp[0]=0 表示凑出 0 需要 0 个平方数，其余位置先放不可达哨兵 ∞，等待被更小的候选值替换。`,
    codeLines: { py: [lineOf(PY_T, "dp = [0]")], js: [lineOf(JS_T, "new Array(n + 1)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "dp[0]", value: "0", changed: true },
      { name: "dp[1..n]", value: "∞", changed: false },
    ],
    visual: dpVisual(dp, -1, -1),
  });

  let quizDone = false;
  for (let i = 1; i <= n; i += 1) {
    const squares = squaresOf(i);
    push({
      title: `i=${i}：枚举 j*j <= ${i}`,
      description: `候选平方数为 ${squares.join("、")}；对每个候选 s，用 dp[${i}-s]+1 尝试更新 dp[${i}]，当前 dp[${i}]=${dp[i] === Infinity ? "∞" : dp[i]}。`,
      codeLines: { py: [lineOf(PY_T, "for i in range")], js: [lineOf(JS_T, "for (let i = 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "候选", value: squares.join(","), changed: true },
      ],
      visual: dpVisual(dp, i, -1),
    });

    for (const s of squares) {
      const before = dp[i];
      const j = Math.sqrt(s);
      const candidate = dp[i - s] + 1;
      if (candidate < dp[i]) dp[i] = candidate;
      const frame = {
        title: `j=${j}，s=${s}：dp[${i - s}]+1 = ${candidate === Infinity ? "∞" : candidate}`,
        description:
          candidate === Infinity
            ? `dp[${i - s}] 仍是 ∞，说明 ${i - s} 还不可达，这个候选被跳过；dp[${i}] 保持 ${before === Infinity ? "∞" : before}。`
            : candidate < before
              ? `候选 ${candidate} 小于当前 ${before === Infinity ? "∞" : before}，更新 dp[${i}]=${candidate}；它对应 ${i - s} 的最优解再加一个平方数 ${s}。`
              : `候选 ${candidate} 不小于当前 ${before}，不更新；dp[${i}] 已经由更优的平方数组合得到。`,
        codeLines: { py: [lineOf(PY_T, "dp[i] = min")], js: [lineOf(JS_T, "dp[i] = Math.min")] },
        variables: [
          { name: "s", value: String(s), changed: true },
          { name: "dp[i-s]", value: dp[i - s] === Infinity ? "∞" : String(dp[i - s]), changed: true },
          { name: "dp[i]", value: dp[i] === Infinity ? "∞" : String(dp[i]), changed: candidate < before },
        ],
        visual: dpVisual(dp, i, i - s),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `i=${i}、候选平方数 s=${s} 时，为什么用 dp[${i - s}] + 1？`,
          options: [
            `先凑出 ${i - s}，再加一个平方数 ${s} 就得到 ${i}`,
            `因为 ${s} 是偶数`,
            `因为 dp[${i - s}] 一定最大`,
          ],
          answerIndex: 0,
          explanation: `${i} = (${i - s}) + ${s}，最后一步用一个平方数 ${s}，所以方案数是 dp[${i - s}] + 1。`,
        };
        quizDone = true;
      }
      push(frame);
    }

    push({
      title: `i=${i} 完成：dp[${i}]=${dp[i] === Infinity ? "∞" : dp[i]}`,
      description: `所有平方候选都试过后，dp[${i}] 确定为 ${dp[i] === Infinity ? "∞" : dp[i]}；后续更大的 i 只会读取它，不会再修改它。`,
      codeLines: { py: [lineOf(PY_T, "j += 1")], js: [lineOf(JS_T, "for (let j = 1")] },
      variables: [{ name: `dp[${i}]`, value: dp[i] === Infinity ? "∞" : String(dp[i]), changed: true }],
      visual: dpVisual(dp, i, -1),
    });
  }

  push({
    title: `结束：返回 dp[${n}] = ${dp[n]}`,
    description: `最少需要 ${dp[n]} 个完全平方数凑出 ${n}；dp 数组为 [${dp.map((v) => (v === Infinity ? "∞" : v)).join(", ")}]，每一项都是对应下标的最优值。`,
    codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
    variables: [
      { name: "答案", value: String(dp[n]), changed: true },
      { name: "dp", value: dp.join(","), changed: false },
    ],
    visual: dpVisual(dp, n, -1),
  });

  const closers = [
    {
      title: "为什么用 ∞ 作哨兵",
      description: `若初始值为 0，dp[${n}] 永远会被 min 保持为 0，答案错成 0 个；∞ 表示“尚未凑出”，任何真实候选 ${n} 都会比它小。`,
      py: "dp = [0]", js: "new Array(n + 1)",
    },
    {
      title: "为什么枚举平方数而不是所有数",
      description: `题目只允许完全平方数，候选为 1、4、9、16；对 n=${n} 最多只有 ${squaresOf(n).length} 个候选，远少于逐个枚举 ${n} 个数字。`,
      py: "while j * j", js: "j * j <= i",
    },
    {
      title: "贪心为什么会错",
      description: "每次都减最大的平方数：12 先减 9 得 3，再 1+1+1，共 4 个；最优是 4+4+4，只要 3 个。局部最大不等于全局最少。",
      py: "dp[i] = min", js: "dp[i] = Math.min",
    },
    {
      title: "与 BFS 的关系",
      description: `从 ${n} 出发每次减去一个平方数，BFS 第一次到 0 的层数就是最少个数 ${dp[n]}；dp 是自底向上，BFS 是自顶向下，答案一致。`,
      py: "return dp[n]", js: "return dp[n]",
    },
    {
      title: "四平方和定理",
      description: "每个正整数都能写成至多 4 个平方数之和，所以答案只可能是 1、2、3、4；本输入 n=" + String(n) + " 的答案是 " + String(dp[n]) + "。",
      py: "return dp[n]", js: "return dp[n]",
    },
    {
      title: "完全平方数的特判",
      description: `若 n 本身是平方数，j 循环在 j*j=i 时会取到 dp[0]+1=1，答案自然是 1；例如 n=9 或 n=16 都不需要额外分支。`,
      py: "while j * j", js: "j * j <= i",
    },
    {
      title: "复杂度",
      description: `外层 n 次，内层约 √i 次，总次数约 ${n}×${Math.max(1, Math.round(Math.sqrt(n)))}，时间 O(n√n)；dp 数组占 n+1 格，空间 O(n)。`,
      py: "return dp[n]", js: "return dp[n]",
    },
    {
      title: "不变量检查",
      description: `每轮结束后 dp[0..i] 都是最优：任何凑出 i 的方案，最后一步一定是个平方数 s，去掉它得到 i-s 的方案，而 dp[i-s] 已最优。`,
      py: "dp[i] = min", js: "dp[i] = Math.min",
    },
    {
      title: "结果验证",
      description: `dp[${n}]=${dp[n]}；例如 ${n} 若等于 ${dp[n]} 个平方数之和，可以从 dp 的来源一路回溯出一个具体组合，长度正好 ${dp[n]}。`,
      py: "return dp[n]", js: "return dp[n]",
    },
    {
      title: "动画结束",
      description: `所有下标 0~${n} 都已填完，没有 ∞ 残留（除不可能的下标），最终答案 ${dp[n]}。`,
      py: "return dp[n]", js: "return dp[n]",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(dp[n]), changed: false }],
      visual: dpVisual(dp, n, -1),
    });
  }

  return steps;
}

/* ------------------------------ contrast：BFS 最短路 ------------------------------ */

function contrastSteps(data) {
  const n = data.n;
  const steps = [];
  const layers = new Map();
  const seen = new Set([n]);
  const queue = [[n, 0]];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  const addLayer = (dist, value) => {
    if (!layers.has(dist)) layers.set(dist, []);
    layers.get(dist).push(value);
  };
  addLayer(0, n);

  push({
    title: `开始：从 ${n} 出发`,
    description: `队列里只有 (${n}, 0)，seen={${n}}；每一层表示“再减去一个平方数”，第一次得到 0 的层数就是最少个数。`,
    codeLines: { py: [lineOf(PY_C, "queue = [(n, 0)]")], js: [lineOf(JS_C, "const queue = [[n, 0]]")] },
    variables: [
      { name: "起点", value: String(n), changed: true },
      { name: "距离", value: "0", changed: true },
    ],
    visual: bfsVisual(layers, n, queue),
  });

  let answer = -1;
  let quizDone = false;
  while (queue.length && steps.length < MAX_STEPS) {
    const [value, dist] = queue.shift();
    push({
      title: `取出 ${value}（距离 ${dist}）`,
      description: `当前队列剩余 ${queue.length} 个元素；若 ${value} 为 0 就返回 ${dist}，否则枚举 k*k<=${value}，把 ${value}-k*k 中没见过的数加入下一层。`,
      codeLines: { py: [lineOf(PY_C, "value, dist")], js: [lineOf(JS_C, "const [value, dist]")] },
      variables: [
        { name: "value", value: String(value), changed: true },
        { name: "dist", value: String(dist), changed: true },
        { name: "队列长度", value: String(queue.length), changed: true },
      ],
      visual: bfsVisual(layers, value, queue),
    });
    if (value === 0) {
      answer = dist;
      push({
        title: `到达 0：最短距离 ${dist}`,
        description: `BFS 按层扩展，第一次弹出 0 时的距离 ${dist} 就是最少平方数个数；所有 ${dist - 1} 层的组合都已尝试过，不可能更短。`,
        codeLines: { py: [lineOf(PY_C, "return dist")], js: [lineOf(JS_C, "return dist")] },
        variables: [{ name: "答案", value: String(dist), changed: true }],
        visual: bfsVisual(layers, 0, queue),
      });
      break;
    }
    const squares = squaresOf(value);
    for (const s of squares) {
      const next = value - s;
      const isNew = !seen.has(next);
      if (isNew) {
        seen.add(next);
        queue.push([next, dist + 1]);
        addLayer(dist + 1, next);
      }
      const frame = {
        title: `k=${Math.sqrt(s)}，s=${s}：${value} - ${s} = ${next}`,
        description: isNew
          ? `${next} 第一次出现，加入第 ${dist + 1} 层与队列；同一个数只入队一次，保证每个状态只扩展一遍。`
          : `${next} 已经在 seen 中，距离不会比现在更短，直接跳过；这就是 BFS 去重的关键。`,
        codeLines: isNew
          ? { py: [lineOf(PY_C, "seen.add")], js: [lineOf(JS_C, "seen.add")] }
          : { py: [lineOf(PY_C, "if nxt not in seen")], js: [lineOf(JS_C, "if (!seen.has(next))")] },
        variables: [
          { name: "next", value: String(next), changed: true },
          { name: "新状态", value: isNew ? "是" : "否", changed: true },
          { name: "seen 大小", value: String(seen.size), changed: isNew },
        ],
        visual: bfsVisual(layers, value, queue),
      };
      if (!quizDone && isNew) {
        frame.quizPrompt = {
          question: `为什么 ${next} 只入队一次？`,
          options: [
            "第一次到达它的距离已经最短，之后再到达不会更优",
            "因为队列满了",
            "因为平方数只能是 4 个",
          ],
          answerIndex: 0,
          explanation: "BFS 按距离从小到大扩展，第一次访问即最短；重复入队只会增加无效工作。",
        };
        quizDone = true;
      }
      push(frame);
    }
  }

  if (answer < 0) {
    push({
      title: "未找到路径",
      description: `队列耗尽仍未到达 0，返回 0；对于 n=${n} 这不会发生，因为 n 个 1 总是合法分解。`,
      codeLines: { py: [lineOf(PY_C, "return 0")], js: [lineOf(JS_C, "return 0")] },
      variables: [{ name: "答案", value: "0", changed: true }],
      visual: bfsVisual(layers, undefined, queue),
    });
  }

  const closers = [
    {
      title: "BFS 的正确性",
      description: `每个数是一个节点，减去平方数是边；边权都为 1，BFS 分层扩展，第一次到达 0 的距离 ${answer < 0 ? "?" : answer} 必然最短。`,
      py: "return dist", js: "return dist",
    },
    {
      title: "与 dp 的对比",
      description: `dp 从 1 填到 ${n} 算每个数的答案，BFS 从 ${n} 向下只扩展可能更优的状态；对 n=${n}，BFS 只用 ${layers.size} 层就到达 0，而 dp 要填 ${n + 1} 个格子。`,
      py: "queue.pop(0)", js: "queue.shift()",
    },
    {
      title: "空间换时间",
      description: `seen 最多保存 ${n + 1} 个数，队列同量级；距离只存一次，所以空间 O(n)，时间每个状态 O(√n)。`,
      py: "seen = {n}", js: "new Set([n])",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "层数", value: String(layers.size), changed: false }],
      visual: bfsVisual(layers, undefined, queue),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充：第 ${steps.length} 帧`,
      description: `seen 已包含 ${seen.size} 个数，队列长度 ${queue.length}；小输入时扩展很快结束，但分层与去重逻辑不变。`,
      codeLines: { py: [lineOf(PY_C, "return 0")], js: [lineOf(JS_C, "return 0")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: bfsVisual(layers, undefined, queue),
    });
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="dp 来源转移">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">i = 12：dp[12] = min(dp[11], dp[8], dp[3]) + 1</text>
  <g data-hotspot="hs-source">
    <rect x="60" y="76" width="130" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="125" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[11]</text>
    <text x="125" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">加 1</text>
    <rect x="215" y="76" width="130" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="280" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[8]</text>
    <text x="280" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">加 4</text>
    <rect x="370" y="76" width="130" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="435" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[3]</text>
    <text x="435" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">加 9</text>
    <line x1="125" y1="132" x2="380" y2="180" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="5 4"/>
    <line x1="280" y1="132" x2="380" y2="180" stroke="var(--algo-swap-border)" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="435" y1="132" x2="380" y2="180" stroke="var(--algo-done-border)" stroke-width="1.5" stroke-dasharray="5 4"/>
  </g>
  <g data-hotspot="hs-min">
    <rect x="280" y="180" width="200" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="203" text-anchor="middle" font-size="13" fill="var(--text-primary)">min = 2（来自 dp[8]）</text>
    <text x="380" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[12] = 2 + 1 = 3</text>
  </g>
  <g data-hotspot="hs-sentinel">
    <rect x="60" y="258" width="310" height="60" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="215" y="282" text-anchor="middle" font-size="13" fill="var(--text-primary)">未初始化：dp[i] = 0</text>
    <text x="215" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">min(0, 任何候选) 永远是 0</text>
  </g>
  <g data-hotspot="hs-init">
    <rect x="390" y="258" width="310" height="60" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="545" y="282" text-anchor="middle" font-size="13" fill="var(--text-primary)">正确：dp[i] = ∞</text>
    <text x="545" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第一个真实候选就能替换它</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 分层">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">BFS：从 12 出发，每次减一个平方数</text>
  <g data-hotspot="hs-layer0">
    <rect x="60" y="70" width="120" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="120" y="98" text-anchor="middle" font-size="14" fill="var(--text-primary)">12</text>
    <text x="120" y="136" text-anchor="middle" font-size="11" fill="var(--text-muted)">第 0 层</text>
  </g>
  <g data-hotspot="hs-layer1">
    <rect x="220" y="70" width="100" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="270" y="98" text-anchor="middle" font-size="14" fill="var(--text-primary)">11</text>
    <rect x="340" y="70" width="100" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="390" y="98" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
    <rect x="460" y="70" width="100" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="510" y="98" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
    <text x="390" y="136" text-anchor="middle" font-size="11" fill="var(--text-muted)">第 1 层：减去 1、4、9</text>
  </g>
  <g data-hotspot="hs-layer2">
    <rect x="220" y="166" width="340" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="390" y="194" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 层继续扩展：8-4=4、8-1=7 …</text>
    <text x="390" y="232" text-anchor="middle" font-size="11" fill="var(--text-muted)">seen 去重，已访问的不再入队</text>
  </g>
  <g data-hotspot="hs-zero">
    <rect x="280" y="262" width="200" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="285" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一次弹出 0：距离 3</text>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">12 = 4 + 4 + 4</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="平方数候选">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">n = 12 的所有平方候选：1、4、9</text>
  <g data-hotspot="hs-cand1">
    <rect x="60" y="80" width="190" height="70" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="155" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = 1 = 1²</text>
    <text x="155" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[11] + 1</text>
  </g>
  <g data-hotspot="hs-cand4">
    <rect x="285" y="80" width="190" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = 4 = 2²</text>
    <text x="380" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[8] + 1 = 3</text>
  </g>
  <g data-hotspot="hs-cand9">
    <rect x="510" y="80" width="190" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="605" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = 9 = 3²</text>
    <text x="605" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[3] + 1 = 4</text>
  </g>
  <g data-hotspot="hs-loop-bound">
    <rect x="60" y="190" width="640" height="60" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">循环条件 j*j &lt;= i：n=12 时 j 取 1、2、3</text>
    <text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">写成 j*j &lt; i 会漏掉 i 本身是平方数的情况</text>
  </g>
  <g data-hotspot="hs-best-combo">
    <rect x="60" y="276" width="640" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">最优组合 4 + 4 + 4 = 12，共 3 个平方数</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="不可达哨兵">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">∞ 哨兵：表示“还没凑出来”</text>
  <g data-hotspot="hs-inf-init">
    <rect x="60" y="76" width="640" height="60" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp = [0, ∞, ∞, ∞, ...]</text>
    <text x="380" y="122" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只有 dp[0] 已知，其余等待候选值</text>
  </g>
  <g data-hotspot="hs-first-hit">
    <rect x="60" y="166" width="310" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="215" y="194" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=4：候选 s=4</text>
    <text x="215" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[0]+1 = 1 → 替换 ∞</text>
  </g>
  <g data-hotspot="hs-no-hit">
    <rect x="390" y="166" width="310" height="70" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="545" y="194" text-anchor="middle" font-size="13" fill="var(--text-primary)">若 dp[0] 也是 ∞</text>
    <text x="545" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">∞+1 仍是 ∞，永远填不出来</text>
  </g>
  <g data-hotspot="hs-min-safe">
    <rect x="60" y="262" width="640" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="285" text-anchor="middle" font-size="13" fill="var(--text-primary)">min(∞, 3) = 3：哨兵足够大，不会压过真实答案</text>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最后若仍是 ∞，说明无法凑出（本题不会发生）</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0279",
  number: 279,
  title: "完全平方数",
  difficulty: "中等",
  categoryId: "dp",
  order: 84,
  oneLiner: "凑出 i 的最后一步一定是一个平方数 s，所以 dp[i] = min(dp[i-s]) + 1。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定正整数 n，把它写成若干个完全平方数（1、4、9、16……）之和，要求使用的平方数个数最少，返回这个最少的个数。同一个平方数可以使用任意多次，顺序不影响结果。</p><p>例如 12 = 4 + 4 + 4，答案是 3；虽然 12 = 9 + 1 + 1 + 1 也合法，但用了 4 个，不是最优。问题等价于：在“每次减去一个平方数”的图上，从 n 走到 0 的最短步数。</p>",
    examples: [
      {
        input: "n = 12",
        output: "3",
        explanation: "12 = 4+4+4，3 个平方数；不存在 2 个平方数之和为 12 的组合（9+1、4+4 之外没有），所以答案是 3。",
      },
      {
        input: "n = 13",
        output: "2",
        explanation: "13 = 9+4，恰好两个平方数；dp[13] 由 dp[4]+1（s=9）或 dp[9]+1（s=4）得到最小值 2。",
      },
      {
        input: "n = 1",
        output: "1",
        explanation: "1 = 1，本身就是平方数；候选只有 s=1，dp[1]=dp[0]+1=1。",
      },
    ],
    constraints: [
      "1 <= n <= 10^4：规模不大，O(n√n) 的 dp 与 BFS 都能轻松通过；动画限制在 1~20。",
      "完全平方数可以重复使用：这是完全背包式的转移，不需要“每个平方数只能用一次”的标记。",
      "要求最少个数：所以取 min 而不是累加方案数，哨兵 ∞ 表示不可达。",
      "答案至少为 1：n 为正整数，不可能用 0 个平方数凑出非零数。",
      "由四平方和定理，答案至多为 4：可以在 dp 之外做数学特判，但通用 dp 不需要这个定理。",
    ],
    terms: [
      "完全平方数：形如 k² 的非负整数，如 1、4、9、16。",
      "dp[i]：凑出 i 所需的最少平方数个数。",
      "来源状态：对候选平方数 s，来源是 dp[i-s]。",
      "不可达哨兵：初始值 ∞，任何真实答案都比它小。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：求“最少个数”且可以重复使用元素，是完全背包型最优化问题；也可以看成无权图最短路。",
    "第 2 层 · 不变量（invariant）：算到 i 时，所有更小的下标都已最优；凑出 i 的方案最后一步必然加了一个平方数 s，所以 dp[i] ≤ dp[i-s]+1。",
    "第 3 层 · 结构（structure）：一维 dp 数组加一层平方数枚举即可；若想更快得到小答案，可以用 BFS 从 n 向下分层搜索。",
  ],

  analogyHtml:
    "<p>生活类比：你有一把面值为 1、4、9、16……的邮票，要凑出总面值 n，且想用尽可能少的张数。每贴一张邮票，剩余面额就减少一个平方数；最省张数的贴法，取决于“贴完这一张后，剩下的面额最少还要几张”。把所有剩余面额的最少张数记在一张表里，就能从 0 开始一路推到 n。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有平方数组合</div><div class=\"compare-body\"><ul><li>递归尝试减去每个平方数，直到 0，记录最小个数。</li><li>同一剩余面额会被无数条路径重复计算，时间指数级。</li><li>不做记忆化时，12 会被 9+1+1+1、4+4+4 等多条路径反复展开。</li></ul><div class=\"compare-highlight\">冗余来源：剩余面额相同，后续最优解完全相同。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一维 dp 或 BFS</div><div class=\"compare-body\"><ul><li>dp 从小到大：dp[i]=min(dp[i-s]+1)，时间 O(n√n)。</li><li>BFS 从 n 出发，第一次到 0 即最短，适合 n 很大但答案小时。</li><li>两者都只把每个状态处理一次，不会重复展开。</li></ul><div class=\"compare-highlight\">优化依据：状态只与剩余面额有关，缓存一次即可。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示凑出 i 所需的最少平方数个数。</p><p>转移：枚举所有 s=j² ≤ i，dp[i] = min(dp[i], dp[i-s]+1)。边界 dp[0]=0。</p><p>为什么正确：任何凑出 i 的方案，最后一个平方数一定是某个 s，去掉它后剩下的 i-s 也必须是合法方案；反过来，i-s 的最优方案加上 s 就得到 i 的一个方案。对所有 s 取最小，正好覆盖全部方案的最优值。</p>",

  proofHtml:
    "<p>初始化：dp[0]=0，其余为 ∞；空方案凑出 0，其他面额暂时视为不可达。</p><p>保持：假设 dp[0..i-1] 都已最优。对 i 的任一最优方案，取最后一个平方数 s，则剩余 i-s 用了 dp[i]−1 个平方数；若 i-s 有更少的方案，替换后 i 的方案会更少，矛盾。因此 dp[i]=min(dp[i-s]+1)。</p><p>终止：填到 n 时 dp[n] 就是最优值；∞ 表示不可达，而由于 1 总是可用，n 一定可达。</p>",

  walkthroughHtml:
    "<ol><li>n=12，dp=[0,∞,∞,...,∞]。</li><li>i=1：s=1，dp[1]=dp[0]+1=1。</li><li>i=2：s=1，dp[2]=dp[1]+1=2。</li><li>i=3：s=1，dp[3]=dp[2]+1=3。</li><li>i=4：s=1 得 4；s=4 得 dp[0]+1=1，更新为 1。</li><li>i=8：s=4 得 dp[4]+1=2；s=1 得 3，最终 2。</li><li>i=12：s=1 得 dp[11]+1=4；s=4 得 dp[8]+1=3；s=9 得 dp[3]+1=4，最终 3。</li><li>返回 3，对应 4+4+4。</li></ol>",

  complexity: {
    time: "O(n√n)",
    space: "O(n)",
    best: "O(n√n)：与输入无关，总要填完 0~n。",
    worst: "O(n√n)：内层最多 √n 个平方数。",
    amortized: "O(√n) 均摊到每个下标：每个 i 枚举 floor(√i) 个候选。",
    reason: "总操作数为 Σ√i ≈ (2/3)n^(3/2)；空间来自长度 n+1 的 dp 数组（BFS 版本是 seen 与队列）。",
    prerequisites: ["完全背包", "最优化转移", "可达性哨兵"],
    signals: ["最少个数", "平方数之和", "可重复使用", "最短路"],
  },

  figures: [
    {
      id: "fig-dp-source",
      title: "dp 来源与哨兵",
      instruction: "在“dp 来源 / BFS 分层”之间切换，点击热点查看 i=12 的候选来源，并拖动滑杆对比错误初始化与正确哨兵。",
      caption: "dp[i] 来自 dp[i-s]+1 的最小值；∞ 保证第一次真实候选就能覆盖。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-dp-source",
          label: "dp 来源：i=12",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-source",
              title: "三个来源",
              detail: "i=12 的候选平方数是 1、4、9，对应来源 dp[11]、dp[8]、dp[3]；每个来源加 1 就是一个完整方案，分别用了 4、3、4 个平方数。这也是完全背包的转移：同一个平方数可以被反复使用。",
            },
            {
              id: "hs-min",
              title: "取最小",
              detail: "min(1+dp[11], 1+dp[8], 1+dp[3]) 中 dp[8]=2 最小，所以 dp[12]=2+1=3，对应 4+4+4；取最小而不是求和，因为题目只问最少个数，不问方案总数，这也是最优子结构的体现。",
            },
            {
              id: "hs-sentinel",
              title: "错误初始化",
              detail: "若 dp 全部初始化为 0，min(0, 任何候选) 永远是 0，最终答案会错成 0；所有格子都会停留在初始值，哪怕 n 是 12 也一样，且没有任何候选能覆盖它。",
            },
            {
              id: "hs-init",
              title: "正确初始化",
              detail: "dp[0]=0、其余 ∞：0 是唯一已知的可达状态，∞ 表示尚未凑出；第一个真实候选出现时就能替换它，之后逐步收紧为最优值。",
            },
          ],
          beforeAfter: {
            beforeLabel: "dp 全为 0",
            afterLabel: "dp 用 ∞ 哨兵",
            sliderLabel: "拖动滑杆对比初始化方式",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"全 0 初始化\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">错误：dp 全为 0</text><rect x=\"80\" y=\"110\" width=\"600\" height=\"50\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"141\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">0  0  0  0  0 … 0</text><text x=\"380\" y=\"210\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">min(0, dp[i-s]+1) 恒为 0，dp[12] 错成 0</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"无穷哨兵\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">正确：dp[0]=0，其余 ∞</text><rect x=\"80\" y=\"110\" width=\"600\" height=\"50\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"141\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">0  ∞  ∞  ∞  ∞ … ∞</text><text x=\"380\" y=\"210\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">第一个候选 1 就能把 dp[4] 更新为 1</text></svg>",
          },
        },
        {
          id: "mode-bfs",
          label: "BFS 分层：12 → 0",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-layer0",
              title: "第 0 层",
              detail: "起点 12，距离 0；它还不是答案，需要减去平方数继续扩展，队列里只放了一个状态，所以第 0 层只有一个数。",
            },
            {
              id: "hs-layer1",
              title: "第 1 层",
              detail: "12 减去 1、4、9 得到 11、8、3，距离都是 1；这一层所有数都表示“用 1 个平方数能到达的面额”，它们会在下一轮被依次弹出。",
            },
            {
              id: "hs-layer2",
              title: "第 2 层",
              detail: "从 8 减 4 得到 4，从 8 减 1 得到 7……每个数只入队一次；seen 去重避免同一状态被不同路径重复扩展，队列长度因此可控。",
            },
            {
              id: "hs-zero",
              title: "第一次到 0",
              detail: "0 第一次被弹出时距离为 3，对应 12=4+4+4；BFS 按距离递增，所以不可能存在更短的 2 步方案，答案确定为 3，可以立即停止。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-square-candidates",
      title: "平方候选与不可达哨兵",
      instruction: "切换“平方候选 / ∞ 哨兵”两个视角，点击热点查看每个候选的贡献与哨兵的作用。",
      caption: "只枚举 j²，不枚举所有 j；∞ 让不可达状态可以被安全覆盖。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-candidates",
          label: "平方候选：1、4、9",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-cand1",
              title: "候选 1",
              detail: "s=1 对应 dp[11]+1=4；它总是存在，保证任何 n 都能被凑出，也解释了为什么 dp[n] 最终不会是 ∞，因为最坏也能用 n 个 1，所以最坏情况也有解。",
            },
            {
              id: "hs-cand4",
              title: "候选 4",
              detail: "s=4 对应 dp[8]+1=3，是三个候选里最小的；dp[8]=2 来自 4+4，所以 12 的最优解是 4+4+4，共三个平方数，三个 4 恰好凑满 12，这就是最少个数的来源。",
            },
            {
              id: "hs-cand9",
              title: "候选 9",
              detail: "s=9 对应 dp[3]+1=4，比 3 大，被 min 淘汰；9+1+1+1 虽然合法，但不是最少个数，多一个平方数就多一步，这正是需要比较所有候选的原因。",
            },
            {
              id: "hs-loop-bound",
              title: "循环边界",
              detail: "条件必须是 j*j<=i：n=12 时 j 取 1、2、3；若写成 j*j<i，当 i 本身是平方数（如 9）时会漏掉 s=i，dp[9] 会被算大，边界条件写错最难发现，建议用 while 并写明 j*j <= i。",
            },
            {
              id: "hs-best-combo",
              title: "最优组合",
              detail: "12 的最优是 4+4+4，共 3 个平方数；dp 只记录个数，若需要具体组合，可以在更新时记录来源 s 并回溯，长度正好等于 dp[12]。",
            },
          ],
        },
        {
          id: "mode-sentinel",
          label: "∞ 哨兵：不可达与覆盖",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-inf-init",
              title: "初始只有 dp[0] 已知",
              detail: "dp[0]=0 是唯一确定可达的状态，其余都是 ∞；任何真实候选值都小于 ∞，所以第一次命中必然能覆盖它，之后再逐步变小。",
            },
            {
              id: "hs-first-hit",
              title: "第一次覆盖",
              detail: "i=4、s=4 时 dp[0]+1=1，把 ∞ 替换成 1；若没有哨兵而是 0，这一步就变成 min(0,1)=0，答案彻底错误，所以初始化决定了整个算法是否成立。",
            },
            {
              id: "hs-no-hit",
              title: "∞ 传播",
              detail: "如果某个状态不可达，∞+1 仍是 ∞，不会伪装成有限答案；最后检查 dp[n] 是否为 ∞ 就能判断是否可凑出，本题因为有 1 所以一定可达。",
            },
            {
              id: "hs-min-safe",
              title: "min 的安全性",
              detail: "min(∞,3)=3：哨兵足够大，不会压过真实答案，也不会因为加法溢出；在 JS 中 Infinity+1 仍是 Infinity，行为与数学期望一致，不会出现 NaN 或负数。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "主解法：一维 dp 枚举平方数",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示完全平方数主解法：dp[0]=0、其余为 ∞，对每个 i 枚举 j² ≤ i，用 dp[i-j²]+1 更新 dp[i]。每帧显示当前 i、候选平方数与来源格，最后返回 dp[n]。与 contrast 场景相比，本场景是自底向上填满整张表。",
      presets: [
        { label: "常规：n=12", value: "12", explanation: "答案 3，最优组合 4+4+4；能看到 9 的候选被淘汰。" },
        { label: "边界：n=1", value: "1", explanation: "只有一个候选 s=1，dp[1]=1，检验最小规模。" },
        { label: "反直觉：n=13", value: "13", explanation: "答案 2 = 9+4，比 12 还少；说明答案不随 n 单调增加。" },
      ],
      inputHint: {
        hint: "输入一个整数 n（1~20），表示要凑出的目标数。",
        placeholder: "例如：12",
        example: "12",
        limits: "n 为 1~20 的整数；空串、非整数、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0279Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "dp[0]=0，其余为 ∞。",
          3: "从小到大填表。",
          4: "平方数从 1 开始。",
          5: "只枚举 j*j<=i。",
          6: "候选来源加一后取最小。",
          7: "下一个平方数。",
          8: "返回目标答案。",
        },
        js: {
          2: "长度 n+1，填 ∞。",
          3: "唯一的已知状态。",
          4: "外层遍历目标。",
          5: "内层枚举平方数。",
          6: "取最小候选。",
          9: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每轮结束后 dp[0..i] 都是对应下标的最少平方数个数。",
      quizPromptCount: 1,
      ariaLabel: "完全平方数动画舞台：dp 行、当前 i、平方候选与来源格。",
    },
    {
      id: "scene-contrast-bfs",
      title: "对照：BFS 分层求最短路",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "把每个数看成节点、减去平方数看成边，从 n 出发做 BFS：同一层的距离相同，第一次弹出 0 时的距离就是最少个数。场景按层展示 seen 集合、队列与当前值，并说明为什么重复状态只入队一次。与 trace 相比，这是自顶向下、可以提前停止的做法。",
      presets: [
        { label: "常规：n=12", value: "12", explanation: "三层到达 0，对应 4+4+4。" },
        { label: "边界：n=1", value: "1", explanation: "一步到 0，距离 1。" },
        { label: "反直觉：n=13", value: "13", explanation: "两层到 0，比 12 更快，展示答案不单调。" },
      ],
      inputHint: {
        hint: "输入一个整数 n（1~20），与主场景一致。",
        placeholder: "例如：13",
        example: "13",
        limits: "n 为 1~20 的整数；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0279Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "队列元素为（面额，距离）。",
          3: "起点标记已访问。",
          4: "队列非空就继续。",
          5: "按层取出。",
          6: "到 0 即最短。",
          9: "枚举平方数。",
          10: "下一个面额。",
          11: "没见过才入队。",
          12: "标记访问。",
          13: "距离加一。",
        },
        js: {
          2: "队列存 [面额, 距离]。",
          3: "Set 去重。",
          5: "取出队首。",
          6: "到达 0 返回距离。",
          8: "平方数扩展。",
          9: "下一个面额。",
          10: "去重判断。",
          11: "标记已访问。",
          12: "入队并加一层。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：队列中的状态按距离非递减排列；任何状态第一次被访问时距离就是最短。",
      quizPromptCount: 1,
      ariaLabel: "完全平方数 BFS 动画舞台：分层集合、当前面额与队列状态。",
    },
  ],

  pitfalls: [
    {
      title: "dp 数组初始化为 0",
      badHtml: "<p>错误做法：dp 全部填 0，直接 min。</p>",
      goodHtml: "<p>正确做法：dp[0]=0，其余填 ∞。</p>",
      badCode: "const dp = new Array(n + 1).fill(0);",
      goodCode: "const dp = new Array(n + 1).fill(Infinity);\ndp[0] = 0;",
      why: "min(0, 候选) 永远保留 0，所有格子都不会被更新，答案错成 0。",
    },
    {
      title: "平方数循环写成 j*j < i",
      badHtml: "<p>错误做法：while (j*j < i)。</p>",
      goodHtml: "<p>正确做法：while (j*j <= i)。</p>",
      badCode: "for (let j = 1; j * j < i; j += 1) { /* 漏掉 s=i */ }",
      goodCode: "for (let j = 1; j * j <= i; j += 1) { /* 保留 s=i */ }",
      why: "i 本身是平方数时（如 9、16），s=i 对应 dp[0]+1=1，是答案 1 的唯一来源；漏掉它会把 dp[9] 算成 4 而不是 1。",
    },
    {
      title: "贪心每次减最大平方数",
      badHtml: "<p>错误做法：每次减去不超过剩余数的最大平方数。</p>",
      goodHtml: "<p>正确做法：对所有平方候选取 dp 最小。",
      badCode: "let left = 12, count = 0;\nwhile (left > 0) { const s = Math.floor(Math.sqrt(left)) ** 2; left -= s; count += 1; }\n// 12 → 9+1+1+1，count=4",
      goodCode: "dp[i] = Math.min(dp[i], dp[i - s] + 1);\n// dp[12]=3，对应 4+4+4",
      why: "局部最大的平方数会让剩余部分更难凑，答案偏大；最少个数必须由全局 dp 决定。",
    },
  ],

  interview: [
    {
      question: "四平方和定理能怎样优化？",
      answer: "定理保证答案只可能是 1、2、3、4。先判 n 是否为平方数（1）；再判 n 是否形如 4^a(8b+7)（4）；再枚举一个平方数看剩余是否为平方（2）；否则为 3。这样可以做到 O(√n)。",
      followUp: "为什么 4^a(8b+7) 的数是 4 个平方数？",
    },
    {
      question: "BFS 与 dp 各自的适用场景？",
      answer: "BFS 从 n 出发，答案小的时候层数少、可提前停止；dp 要填完 0~n，适合需要多次查询同一目标或要返回整张表。两者最坏都是 O(n√n)。",
      followUp: "如果要求返回具体组合而不是个数呢？",
    },
    {
      question: "dp 转移为什么是完全背包而不是 0-1 背包？",
      answer: "平方数可以重复使用，内层枚举平方数时 dp[i-s] 可能已经用过同一个 s，这正是完全背包的允许重复；若是 0-1 背包则要倒序并限制每个物品只用一次。",
      followUp: "如果每个平方数最多用一次，答案会怎样变化？",
    },
  ],

  quiz: [
    {
      question: "dp[i] 的定义是？",
      options: ["凑出 i 的方案数", "凑出 i 的最少平方数个数", "i 的最大平方因子", "前 i 个平方数的和"],
      answerIndex: 1,
      explanation: "题目求最少个数，dp[i] 记录最优值而不是方案数。",
    },
    {
      question: "dp 的初始值应该如何设置？",
      options: ["全部 0", "全部 1", "dp[0]=0，其余 ∞", "全部 n"],
      answerIndex: 2,
      explanation: "只有 0 已知可达，其余用 ∞ 表示尚未凑出，避免 min 永远取 0。",
    },
    {
      question: "12 的最少平方数个数是？",
      options: ["2", "3", "4", "1"],
      answerIndex: 1,
      explanation: "12 = 4+4+4，共 3 个；两个平方数之和无法得到 12。",
    },
    {
      question: "内层循环条件为什么是 j*j <= i？",
      options: ["为了更快", "为了包含 s=i 的情况", "为了避开 0", "为了只取偶数"],
      answerIndex: 1,
      explanation: "当 i 本身是平方数时，j²=i 能让 dp[i]=dp[0]+1=1，漏掉就错了。",
    },
  ],

  relatedProblems: [
    { id: "lc0322", reason: "零钱兑换把平方数换成硬币，都是“可重复使用 + 最少个数”的完全背包 dp。" },
    { id: "lc0198", reason: "打家劫舍也是线性 dp 取最优，但转移来源是前两格而非全部平方候选。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
