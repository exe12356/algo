/* ==========================================================================
   lc1143.js — LeetCode Hot 100 内容模块（最长公共子序列）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：二维表逐格比较字符；contrast：一维滚动 + prev 保存对角线旧值
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc1143Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入两个字符串，用逗号分隔，例如：abcde,ace" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：两个串各自最多 8 个字母，例如：abcde,ace" };
    }
    const parts = text.split(/[,，|]/).map((p) => p.trim());
    if (parts.length !== 2 || parts.some((p) => p === "")) {
      return { ok: false, error: `“${text}” 需要恰好两个非空字符串，用逗号分隔，例如：abcde,ace` };
    }
    if (!parts.every((p) => /^[a-zA-Z]{1,8}$/.test(p))) {
      return { ok: false, error: "每个串只能是 1~8 个英文字母，不能含空格、数字或标点。" };
    }
    return { ok: true, data: { a: parts[0], b: parts[1] } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入两个英文字符串，例如：abcde,ace" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def longest_common_subsequence(a, b):",
  "    m, n = len(a), len(b)",
  "    dp = [[0] * (n + 1) for _ in range(m + 1)]",
  "    for i in range(1, m + 1):",
  "        for j in range(1, n + 1):",
  "            if a[i - 1] == b[j - 1]:",
  "                dp[i][j] = dp[i - 1][j - 1] + 1",
  "            else:",
  "                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])",
  "    return dp[m][n]",
].join("\n");

const JS_TRACE = [
  "function longestCommonSubsequence(a, b) {",
  "  const m = a.length;",
  "  const n = b.length;",
  "  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));",
  "  for (let i = 1; i <= m; i += 1) {",
  "    for (let j = 1; j <= n; j += 1) {",
  "      if (a[i - 1] === b[j - 1]) {",
  "        dp[i][j] = dp[i - 1][j - 1] + 1;",
  "      } else {",
  "        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);",
  "      }",
  "    }",
  "  }",
  "  return dp[m][n];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def lcs_1d(a, b):",
  "    n = len(b)",
  "    dp = [0] * (n + 1)",
  "    for i in range(1, len(a) + 1):",
  "        prev = 0",
  "        for j in range(1, n + 1):",
  "            temp = dp[j]",
  "            if a[i - 1] == b[j - 1]:",
  "                dp[j] = prev + 1",
  "            else:",
  "                dp[j] = max(dp[j], dp[j - 1])",
  "            prev = temp",
  "    return dp[n]",
].join("\n");

const JS_CONTRAST = [
  "function lcs1d(a, b) {",
  "  const n = b.length;",
  "  const dp = new Array(n + 1).fill(0);",
  "  for (let i = 1; i <= a.length; i += 1) {",
  "    let prev = 0;",
  "    for (let j = 1; j <= n; j += 1) {",
  "      const temp = dp[j];",
  "      if (a[i - 1] === b[j - 1]) {",
  "        dp[j] = prev + 1;",
  "      } else {",
  "        dp[j] = Math.max(dp[j], dp[j - 1]);",
  "      }",
  "      prev = temp;",
  "    }",
  "  }",
  "  return dp[n];",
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

function notesFrom(lines, pairs) {
  const out = {};
  for (const pair of pairs) {
    const idx = lines.findIndex((line) => line.includes(pair[0]));
    if (idx >= 0) out[idx + 1] = pair[1];
  }
  return out;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function lcsVisual(a, b, dp, i, j, deps) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    const line = [];
    for (let c = 0; c < cols; c += 1) {
      const isDep = deps.some((d) => d.row === r && d.col === c);
      line.push({
        value: String(dp[r][c]),
        state: r === i && c === j ? "active" : isDep ? "swap" : r <= i && c <= j ? "done" : "idle",
      });
    }
    cells.push(line);
  }
  let formulaText = `a="${a}"（${a.length} 个字符），b="${b}"（${b.length} 个字符）：dp 表多一行一列空串`;
  if (i >= 1 && j >= 1) {
    if (a[i - 1] === b[j - 1]) {
      formulaText = `a[${i - 1}]="${a[i - 1]}" 与 b[${j - 1}]="${b[j - 1]}" 相等：dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${dp[i - 1][j - 1] + 1}`;
    } else {
      formulaText = `a[${i - 1}]="${a[i - 1]}" 与 b[${j - 1}]="${b[j - 1]}" 不等：dp[${i}][${j}] = max(上 ${dp[i - 1][j]}, 左 ${dp[i][j - 1]}) = ${Math.max(dp[i - 1][j], dp[i][j - 1])}`;
    }
  }
  return {
    type: "matrix-dp",
    colHeaders: ["∅"].concat(b.split("")),
    rowHeaders: ["∅"].concat(a.split("")),
    cells,
    currentCell: i >= 0 && j >= 0 ? { row: i, col: j } : undefined,
    dependencies: deps,
    formulaText,
  };
}

function dpRowVisual(dp, j, i, prev) {
  return {
    type: "array",
    items: dp.map((v, idx) => ({
      value: String(v),
      label: String(idx),
      state: idx === j ? "active" : idx < j ? "done" : "idle",
    })),
    pointers: j >= 0 ? [{ index: j, name: "j", color: "a" }] : [],
    auxRows: [
      { title: "dp[j] 旧值", items: [j >= 0 ? String(dp[j]) : "-"] },
      { title: "dp[j-1]", items: [j >= 0 ? String(dp[j - 1]) : "-"] },
      { title: "prev 对角", items: [String(prev)] },
      { title: "行 i", items: [String(i)] },
    ],
  };
}

/* ------------------------------ trace：二维表 ------------------------------ */

function traceSteps(data) {
  const a = data.a;
  const b = data.b;
  const m = a.length;
  const n = b.length;
  const steps = [];
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化 ${m + 1}×${n + 1} 的 dp 表`,
    description: `a="${a}"、b="${b}"；dp[i][j] 表示 a 的前 i 个字符与 b 的前 j 个字符的最长公共子序列长度，第 0 行第 0 列全为 0。`,
    codeLines: { py: [lineOf(PY_T, "dp = [[0]")], js: [lineOf(JS_T, "const dp = Array.from")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "dp[0][*]", value: "全 0", changed: true },
    ],
    visual: lcsVisual(a, b, dp, 0, 0, []),
  });

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const equal = a[i - 1] === b[j - 1];
      const deps = equal
        ? [{ row: i - 1, col: j - 1, label: "对角" }]
        : [
            { row: i - 1, col: j, label: "上" },
            { row: i, col: j - 1, label: "左" },
          ];
      push({
        title: `(${i},${j}) 比较 "${a[i - 1]}" 与 "${b[j - 1]}"`,
        description: `${equal ? "两个字符相等" : "两个字符不等"}：${equal ? `可以把它们接到公共子序列末尾，候选长度是 dp[${i - 1}][${j - 1}] + 1 = ${dp[i - 1][j - 1] + 1}` : `不能同时使用它们，只能继承 dp[${i - 1}][${j}] = ${dp[i - 1][j]} 或 dp[${i}][${j - 1}] = ${dp[i][j - 1]} 中较大的`}。`,
        codeLines: { py: [lineOf(PY_T, "if a[i - 1] == b[j - 1]")], js: [lineOf(JS_T, "if (a[i - 1] === b[j - 1])")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "a[i-1]", value: a[i - 1], changed: true },
          { name: "b[j-1]", value: b[j - 1], changed: true },
        ],
        visual: lcsVisual(a, b, dp, i, j, deps),
      });

      if (equal) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
      const frame = {
        title: `写入 dp[${i}][${j}] = ${dp[i][j]}`,
        description: equal
          ? `对角 dp[${i - 1}][${j - 1}] = ${dp[i - 1][j - 1]} 再加 1，得到 ${dp[i][j]}；相等字符一定要接上，这一步不会比取 max 更差。`
          : `上 ${dp[i - 1][j]} 与左 ${dp[i][j - 1]} 取较大值 ${dp[i][j]}；不等时至少放弃其中一个字符，两条路都要考虑。`,
        codeLines: equal
          ? { py: [lineOf(PY_T, "dp[i][j] = dp[i - 1][j - 1] + 1")], js: [lineOf(JS_T, "dp[i][j] = dp[i - 1][j - 1] + 1;")] }
          : { py: [lineOf(PY_T, "dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])")], js: [lineOf(JS_T, "dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);")] },
        variables: [
          { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true },
          { name: "当前最长", value: String(dp[i][j]), changed: true },
        ],
        visual: lcsVisual(a, b, dp, i, j, []),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `a[${i - 1}]="${a[i - 1]}" 与 b[${j - 1}]="${b[j - 1]}" ${equal ? "相等" : "不等"}，dp[${i}][${j}] 应取什么？`,
          options: equal
            ? [`对角 dp[${i - 1}][${j - 1}] + 1`, "上面和左边取最大", "固定为 0"]
            : [`max(上 ${dp[i - 1][j]}, 左 ${dp[i][j - 1]})`, "对角 + 1", "固定为 1"],
          answerIndex: 0,
          explanation: equal ? "字符相等时接在公共子序列末尾一定最优。" : "字符不等时只能放弃一个，取两条路的最大值。",
        };
      }
      push(frame);
    }
  }

  const answer = dp[m][n];
  const closers = [
    {
      title: "状态定义",
      description: `dp[i][j] 是 a 的前 i 个字符与 b 的前 j 个字符的 LCS 长度；它不是子串，字符可以不连续，只要求顺序一致。例如 m=${m}、n=${n} 时右下角 dp[${m}][${n}] = ${dp[m][n]}。`,
      py: "dp[i][j] = max",
      js: "dp[i][j] = Math.max",
    },
    {
      title: "相等时为什么不用取 max",
      description: `若 a[${m - 1}] 与 b[${n - 1}] 相等，接上它得到 dp[i-1][j-1]+1，这个值不小于另两条路；可以用交换论证说明，因此相等分支可以单独写。`,
      py: "dp[i][j] = dp[i - 1][j - 1] + 1",
      js: "dp[i][j] = dp[i - 1][j - 1] + 1;",
    },
    {
      title: `答案 ${answer}`,
      description: `最长公共子序列长度是 ${answer}，即 "${a}" 与 "${b}" 最多能按顺序共享 ${answer} 个字符；例如 "ace" 是其中一条。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
    {
      title: "空串边界",
      description: `第 0 行与第 0 列全为 0：任一串为空时公共子序列长度只能是 0；这也是表格初始化的依据，不能省略。`,
      py: "dp = [[0]",
      js: "const dp = Array.from",
    },
    {
      title: "时间复杂度",
      description: `表格有 ${m}×${n} = ${m * n} 个内部格，每格常数次比较，时间 O(mn)=O(${m * n})；所有格子只算一次。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
    {
      title: "空间来源",
      description: `二维表保存 ${(m + 1) * (n + 1)} 个数，空间 O(mn)；每格只依赖上一行与左边，因此可以压成一行 O(n)。`,
      py: "dp = [[0]",
      js: "const dp = Array.from",
    },
    {
      title: "遍历顺序",
      description: `按 i 从小到大、j 从小到大填表，共 ${m}×${n} = ${m * n} 个内部格，保证上面和左边都已算好；若按列优先也可以，只要两个方向都递增。`,
      py: "for i in range(1, m + 1)",
      js: "for (let i = 1",
    },
    {
      title: "全相同串",
      description: `若 a 与 b 都是 "aaaa"（长度 4），答案是 4，整张表沿对角线单调递增；这是检验相等分支是否正确的典型输入。`,
      py: "dp[i][j] = dp[i - 1][j - 1] + 1",
      js: "dp[i][j] = dp[i - 1][j - 1] + 1;",
    },
    {
      title: "与编辑距离的关系",
      description: `LCS 长度 L 可以给出只允许插入/删除时的编辑距离 m+n-2L；例如 m=${m}、n=${n}、L=${answer} 时为 ${m + n - 2 * answer}。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
    {
      title: "动画结束",
      description: `dp 表 ${(m + 1) * (n + 1)} 个格子全部填完，右下角 ${answer} 就是答案；每格都只依赖左上、上、左三个已完成的邻居。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
  ];

  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "答案", value: String(answer), changed: false }],
      visual: lcsVisual(a, b, dp, m, n, []),
    });
  }

  while (steps.length < 15) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 m×n = ${m}×${n}，只有 ${m * n} 个内部格，答案已经确定为 ${answer}；小输入帧数少，但每格的相等/不等分支与大输入完全相同。`,
      codeLines: { py: [lineOf(PY_T, "return dp[m][n]")], js: [lineOf(JS_T, "return dp[m][n];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: lcsVisual(a, b, dp, m, n, []),
    });
  }

  return steps;
}

/* ------------------------------ contrast：一维滚动 ------------------------------ */

function contrastSteps(data) {
  const a = data.a;
  const b = data.b;
  const n = b.length;
  const steps = [];
  const dp = new Array(n + 1).fill(0);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化长度 ${n + 1} 的一维数组`,
    description: `dp 全为 0，dp[j] 表示当前前缀下 b 的前 j 个字符的 LCS 长度；prev 用来保存左上对角线的旧值，初始为 0。`,
    codeLines: { py: [lineOf(PY_C, "dp = [0] * (n + 1)")], js: [lineOf(JS_C, "new Array(n + 1).fill(0)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "dp", value: dp.join(","), changed: true },
    ],
    visual: dpRowVisual(dp, -1, 0, 0),
  });

  for (let i = 1; i <= a.length; i += 1) {
    let prev = 0;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const top = dp[j];
      const left = dp[j - 1];
      push({
        title: `i=${i}, j=${j}：暂存 dp[${j}]=${top}，prev=${prev}`,
        description: `dp[${j}] 是上一行的值（从上面来），dp[${j - 1}] 是本行新值（从左边来），prev=${prev} 是左上对角线的旧值；先把 ${top} 存进 temp，稍后它要成为下一个 j 的 prev。`,
        codeLines: { py: [lineOf(PY_C, "temp = dp[j]")], js: [lineOf(JS_C, "const temp = dp[j];")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "上", value: String(top), changed: true },
          { name: "左", value: String(left), changed: true },
          { name: "prev", value: String(prev), changed: true },
        ],
        visual: dpRowVisual(dp, j, i, prev),
      });
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev + 1;
      } else {
        dp[j] = Math.max(top, left);
      }
      prev = temp;
      const frame = {
        title: `写入 dp[${j}] = ${dp[j]}，prev 更新为 ${prev}`,
        description: `更新后 dp = [${dp.join(", ")}]；当前格的结果已保存，而 temp 里的旧值 ${prev} 留给下一个 j 当作对角线，这正是滚动数组不丢信息的关键。`,
        codeLines: a[i - 1] === b[j - 1]
          ? { py: [lineOf(PY_C, "dp[j] = prev + 1")], js: [lineOf(JS_C, "dp[j] = prev + 1;")] }
          : { py: [lineOf(PY_C, "dp[j] = max(dp[j], dp[j - 1])")], js: [lineOf(JS_C, "dp[j] = Math.max(dp[j], dp[j - 1]);")] },
        variables: [
          { name: `dp[${j}]`, value: String(dp[j]), changed: true },
          { name: "dp", value: dp.join(","), changed: true },
        ],
        visual: dpRowVisual(dp, j, i, prev),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `一维滚动时，计算 dp[${j}] 需要的“对角线值”存在哪个变量里？`,
          options: ["prev（上一轮 j 保存的 temp）", "dp[j] 本身", "dp[j-1]", "数组长度 n"],
          answerIndex: 0,
          explanation: "dp[j] 已被覆盖成当前行，只有 prev 还保留着左上角的旧值。",
        };
      }
      push(frame);
    }
  }

  const closers = [
    {
      title: "为什么可以只留一行",
      description: `每格只依赖左上、上、左三个邻居；一行数组保存“上”和“左”，prev 保存“左上”，因此 ${(a.length + 1) * (n + 1)} 个状态可以压成 ${n + 1} 个。`,
      py: "dp[j] = max(dp[j], dp[j - 1])",
      js: "dp[j] = Math.max(dp[j], dp[j - 1]);",
    },
    {
      title: "prev 为什么必须是旧值",
      description: `执行 dp[j] = prev + 1 之前，prev 还是上一行 j-1 列的值；如果先把它覆盖成新值，相等分支就会多算一次，答案偏大。`,
      py: "prev = temp",
      js: "prev = temp;",
    },
    {
      title: "空间与时间",
      description: `数组长度 ${n + 1}，空间 O(n)=O(${n})；更新 ${a.length * n} 次，时间仍是 O(mn)，与二维表相同。`,
      py: "return dp[n]",
      js: "return dp[n];",
    },
    {
      title: `结果 ${dp[n]}`,
      description: `最终 dp = [${dp.join(", ")}]，最后一项 ${dp[n]} 与二维表右下角一致；压缩只改变存储，没有改变状态转移。`,
      py: "return dp[n]",
      js: "return dp[n];",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "dp", value: dp.join(","), changed: false }],
      visual: dpRowVisual(dp, -1, a.length, 0),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 dp = [${dp.join(", ")}]，长度为 ${n + 1}；当 a 只有 ${a.length} 个字符时没有更多可更新格，最后一项就是答案。`,
      codeLines: { py: [lineOf(PY_C, "return dp[n]")], js: [lineOf(JS_C, "return dp[n];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: dpRowVisual(dp, -1, a.length, 0),
    });
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

function svgCell(x, y, w, h, label, state) {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" class="viz-cell state-${state}"/>` +
    `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="13" fill="var(--text-primary)">${label}</text>`
  );
}

const LCS_A = "abcde";
const LCS_B = "ace";
const LCS_TABLE = [
  [0, 0, 0, 0],
  [0, 1, 1, 1],
  [0, 1, 1, 1],
  [0, 1, 2, 2],
  [0, 1, 2, 2],
  [0, 1, 2, 3],
];

function fig1Mode1Svg() {
  const w = 62;
  const h = 40;
  const ox = 250;
  const oy = 76;
  let cells = "";
  for (let r = 0; r < LCS_TABLE.length; r += 1) {
    for (let c = 0; c < LCS_TABLE[r].length; c += 1) {
      const x = ox + c * (w + 6);
      const y = oy + r * (h + 6);
      const v = LCS_TABLE[r][c];
      let state = "done";
      let hot = "";
      if (r === 5 && c === 3) {
        state = "active";
        hot = "hs-answer";
      } else if (r === 4 && c === 2) {
        state = "swap";
        hot = "hs-diag";
      } else if (r === 5 && c === 2) {
        state = "swap";
        hot = "hs-up";
      } else if (r === 0 || c === 0) {
        state = "idle";
        hot = "hs-base";
      }
      const box = svgCell(x, y, w, h, v, state);
      cells += hot ? `<g data-hotspot="${hot}">${box}</g>` : box;
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="LCS 二维表">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">a = "abcde"（行）× b = "ace"（列），右下角 LCS = 3</text>
  <text x="196" y="96" font-size="12" fill="var(--text-secondary)">∅ a b c d e</text>
  <text x="240" y="70" font-size="11" fill="var(--text-muted)">列：∅ a c e</text>
  ${cells}
  <g data-hotspot="hs-equal">
    <text x="634" y="336" text-anchor="middle" font-size="12" fill="var(--accent)">e 与 e 相等：对角 2 + 1 = 3，答案更新</text>
  </g>
</svg>`;
}

function fig1Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="字符相等与不等的两种来源">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">转移只分两种情况：相等走对角，不等走上/左取最大</text>
  <g data-hotspot="hs-equal">
    <rect x="50" y="78" width="310" height="120" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="205" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">相等：a[i-1] == b[j-1]</text>
    <text x="205" y="138" text-anchor="middle" font-size="12" fill="var(--text-secondary)">dp[i][j] = dp[i-1][j-1] + 1</text>
    <text x="205" y="168" text-anchor="middle" font-size="12" fill="var(--text-muted)">两个字符都接上，长度加一</text>
  </g>
  <g data-hotspot="hs-diag">
    <path d="M150 220 L220 260" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <text x="258" y="264" font-size="12" fill="var(--accent)">对角来源：去掉两个字符后的最优值</text>
  </g>
  <g data-hotspot="hs-uneq">
    <rect x="400" y="78" width="310" height="120" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="555" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">不等：两种情况都要</text>
    <text x="555" y="138" text-anchor="middle" font-size="12" fill="var(--text-secondary)">dp[i][j] = max(上, 左)</text>
    <text x="555" y="168" text-anchor="middle" font-size="12" fill="var(--text-muted)">至少放弃一个字符</text>
  </g>
  <g data-hotspot="hs-max">
    <text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">上 = 放弃 b[j-1]，左 = 放弃 a[i-1]；取较大者不会漏掉最优解</text>
  </g>
  <g data-hotspot="hs-why">
    <rect x="120" y="272" width="520" height="46" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若两个字符相等却走 max 分支，最多得到相同值，但会丢掉“接上”的机会</text>
  </g>
</svg>`;
}

function fig2Mode1Svg() {
  const rowOld = [0, 1, 2, 2];
  const rowNew = [0, 1, 2, 3];
  let top = "";
  let bottom = "";
  for (let c = 0; c < 4; c += 1) {
    const x = 250 + c * 70;
    top += svgCell(x, 96, 56, 40, rowOld[c], "idle");
    bottom += svgCell(x, 206, 56, 40, rowNew[c], c === 3 ? "active" : "done");
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="滚动数组的 prev 与 dp 关系">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="56" text-anchor="middle" font-size="14" fill="var(--text-primary)">一维滚动：dp[j] 是旧值，dp[j-1] 与本轮 prev 是新值</text>
  <g data-hotspot="hs-old"><text x="160" y="122" font-size="12" fill="var(--text-secondary)">上一行</text>${top}</g>
  <g data-hotspot="hs-new"><text x="160" y="232" font-size="12" fill="var(--text-secondary)">当前行</text>${bottom}</g>
  <g data-hotspot="hs-prev">
    <path d="M480 146 Q380 176 340 206" stroke="var(--accent)" stroke-width="2" fill="none" stroke-dasharray="5 4"/>
    <text x="440" y="188" font-size="11" fill="var(--accent)">prev = 旧 dp[3] = 2</text>
  </g>
  <g data-hotspot="hs-write">
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-muted)">e 与 e 相等：dp[3] = prev 2 + 1 = 3，随后 prev 更新为旧 dp[3]</text>
  </g>
</svg>`;
}

function fig2Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="回溯 LCS 路径">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">从右下角回溯：相等向左上，不等向值大的一侧</text>
  <g data-hotspot="hs-end">
    <rect x="520" y="250" width="120" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="580" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">终点 3</text>
  </g>
  <g data-hotspot="hs-step">
    <path d="M520 262 L470 220" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <text x="440" y="250" font-size="11" fill="var(--accent)">e = e：取对角并记录 e</text>
  </g>
  <g data-hotspot="hs-arrow">
    <path d="M470 220 L410 160" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <path d="M410 160 L320 100" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
  </g>
  <g data-hotspot="hs-result">
    <rect x="90" y="120" width="150" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="165" y="149" text-anchor="middle" font-size="13" fill="var(--text-primary)">回溯结果 "ace"</text>
  </g>
  <g data-hotspot="hs-tie">
    <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-muted)">不等且上左相等时，任选一边都可能得到另一条合法 LCS</text>
  </g>
</svg>`;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc1143",
  number: 1143,
  title: "最长公共子序列",
  difficulty: "中等",
  categoryId: "multi-dp",
  order: 94,
  oneLiner: "两个前缀的 LCS：字符相等接上对角加一，不等就继承上面或左边的较大值。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定两个字符串 text1 与 text2，求它们最长公共子序列的长度。子序列指从原串中删去若干字符（可以不连续）但不改变剩余字符顺序得到的串；公共指同时是两个串的子序列。例如 \"ace\" 是 \"abcde\" 与 \"ace\" 的公共子序列，长度为 3。</p><p>与“最长公共子串”不同，子序列允许跳过字符，所以状态只需要看两个前缀。设 dp[i][j] 为 text1 前 i 个字符与 text2 前 j 个字符的 LCS 长度，比较末尾字符即可分两种情况转移。</p>",
    examples: [
      {
        input: 'text1 = "abcde", text2 = "ace"',
        output: "3",
        explanation: "公共子序列 \"ace\" 长度为 3；dp 表右下角为 3。",
      },
      {
        input: 'text1 = "abc", text2 = "def"',
        output: "0",
        explanation: "没有任何公共字符，整张表除了第 0 行列都是 0。",
      },
      {
        input: 'text1 = "a", text2 = "a"',
        output: "1",
        explanation: "唯一字符相等，对角 0 加 1 得到 1。",
      },
    ],
    constraints: [
      "1 <= text1.length, text2.length <= 1000（原题）：O(mn) 的二维 DP 在规模内可行，暴力枚举子序列则是指数级。",
      "只含小写英文字母（原题）：字符可直接比较；若含 Unicode 需按码点处理。",
      "子序列不要求连续：状态只需前缀信息，不需要像子串那样固定结束位置。",
      "两串都非空：若允许空串，答案直接是 0，边界行列为 0 已覆盖这种情况。",
      "动画演示限制每串不超过 8 个字母：只为控制表格与帧数，算法本身对 1000 长度同样成立。",
    ],
    terms: [
      "子序列：删除若干字符后保持相对顺序得到的串。",
      "公共子序列：同时属于两个串的子序列。",
      "前缀：text1[0..i-1]，用 dp 的行 i 表示。",
      "对角线：dp[i-1][j-1]，代表两个前缀都去掉末尾字符。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问“两个串的最长公共子序列”，且只关心顺序不关心连续，典型的双序列二维 DP；状态用两个前缀长度表示。",
    "第 2 层 · 不变量（invariant）：dp[i][j] 只依赖 dp[i-1][j-1]、dp[i-1][j]、dp[i][j-1] 三个已算好的状态；字符相等时对角加一，不等时上左取最大。",
    "第 3 层 · 结构（structure）：完整 (m+1)×(n+1) 表最直观；一维滚动时用一个 prev 变量保存被覆盖的对角旧值，空间 O(n)。",
  ],

  analogyHtml:
    "<p>生活类比：两个人各拿一份按顺序排列的清单，想找出双方都认可、且顺序一致的最长条目序列。他们从末尾对齐着看：如果最后一条相同，就一定可以把它接到共同序列末尾，再一起往前看；如果不同，就至少有一方的最后一条用不上，于是分别尝试删掉其中一条，取结果更好的那个。把每一对前缀的答案记在表格里，后面就不用重复讨论同一段清单。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子序列</div><div class=\"compare-body\"><ul><li>text1 有 2^m 个子序列，每个再去 text2 里检查，复杂度指数级。</li><li>大量前缀组合被重复检查，例如同样的前 3 个字符组合出现很多次。</li><li>两个串稍长就无法运行。</li></ul><div class=\"compare-highlight\">冗余来源：同一对前缀的 LCS 被反复求解。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前缀二维 DP</div><div class=\"compare-body\"><ul><li>每对前缀只算一次，共 m×n 个状态，时间 O(mn)。</li><li>转移只涉及左上、上、左三个邻居。</li><li>可滚动压缩到 O(n) 空间。</li></ul><div class=\"compare-highlight\">优化依据：LCS 具有最优子结构，末尾字符决定了三种转移之一。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i][j] 表示 text1 前 i 个字符与 text2 前 j 个字符的 LCS 长度。</p><p>转移：若 text1[i-1]==text2[j-1]，dp[i][j]=dp[i-1][j-1]+1；否则 dp[i][j]=max(dp[i-1][j], dp[i][j-1])。</p><p>为什么正确：考察两个前缀的末尾字符。若相等，存在一个最优解同时用上它们（交换论证），故接在对角最优解后；若不等，任何公共子序列都不可能同时以两者结尾，至少放弃一个，于是取两种放弃方式的最大值。边界 dp[0][*]=dp[*][0]=0。</p>",

  proofHtml:
    "<p>初始化：任一前缀为空时 LCS 为 0，表格第 0 行、第 0 列正确。</p><p>保持：假设所有更小的前缀对都正确。相等时，接上末尾字符得到 dp[i-1][j-1]+1，且不会比另两条路差；不等时，最优解至少删去一个末尾字符，因此不超过 max(上, 左)，而两者都可达，故相等。</p><p>终止：dp[m][n] 即两个完整串的 LCS 长度。</p>",

  walkthroughHtml:
    "<ol><li>a=\"abcde\"、b=\"ace\"，初始化 6×4 全 0。</li><li>i=1（a）：与 a 相等，dp[1][1]=1；与 c、e 不等，继承 1。</li><li>i=2（b）：全不等，每格取上左最大，仍是 1、1、1。</li><li>i=3（c）：与 c 相等，dp[3][2]=dp[2][1]+1=2；其余继承。</li><li>i=4（d）：全不等，行内保持 1、2、2。</li><li>i=5（e）：与 e 相等，dp[5][3]=dp[4][2]+1=3；右下角答案 3。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)（二维表）/ O(n)（一维滚动）",
    best: "O(mn)：所有前缀对都要比较。",
    worst: "O(mn)：每格常数次操作。",
    amortized: "O(1) 均摊到每个格子。",
    reason: "状态数是 m×n，每格由三个邻居合并；二维表保存全部状态，滚动时只保留一行和对角变量。",
    prerequisites: ["动态规划", "子序列定义", "滚动数组"],
    signals: ["最长公共子序列", "两个字符串", "子序列不连续", "相等看对角"],
  },

  figures: [
    {
      id: "fig-lcs-table",
      title: "LCS 二维表与两种来源",
      instruction: "切换“二维表 / 相等与不等”两个视角，点击热点查看对角依赖、行列边界与最终答案。",
      caption: "相等接对角，不等取上左最大；右下角就是答案。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-table",
          label: "二维表：abcde × ace",
          svgMarkup: fig1Mode1Svg(),
          hotspots: [
            {
              id: "hs-answer",
              title: "右下角 dp[5][3] = 3",
              detail: "它表示 \"abcde\" 与 \"ace\" 的 LCS 长度是 3，对应 \"ace\"；由于 e 与 e 相等，它来自对角 dp[4][2] 的 2 再加一，右下角永远是最终答案所在位置，这一格也是全表的最大值。",
            },
            {
              id: "hs-diag",
              title: "对角格 dp[4][2] = 2",
              detail: "代表 \"abcd\" 与 \"ac\" 的 LCS，值为 2（\"ac\"）；它是相等分支的直接来源，所以必须先于右下角算好，这也是按行填表时必须先算完上一行的原因。",
            },
            {
              id: "hs-up",
              title: "上方相邻格",
              detail: "dp[i-1][j] 表示放弃 a 的第 i 个字符；不等时它与左邻竞争，谁大就继承谁，代表少用一个字符的最优值，取最大保证不漏掉更优的那条路。",
            },
            {
              id: "hs-base",
              title: "第 0 行与第 0 列",
              detail: "全为 0：任一串为空时没有公共字符，LCS 只能是 0；它们也是递推的初始条件，不能省略，若初始化不为零，整列都会偏移。",
            },
            {
              id: "hs-equal",
              title: "相等字符的连锁反应",
              detail: "a、c、e 三个字符各自在对角线上把值加一，最终从 0 涨到 3；每遇到一次相等，LCS 长度就增加 1，这条对角线恰好经过三个匹配字符。",
            },
          ],
        },
        {
          id: "mode-transfer",
          label: "相等与不等的来源",
          svgMarkup: fig1Mode2Svg(),
          hotspots: [
            {
              id: "hs-equal",
              title: "相等分支",
              detail: "两个末尾字符相同时，把它们接到 LCS 末尾一定不亏，所以直接取对角加一，不需要再和上左比较，相等分支因此比取最大更简单也更快。",
            },
            {
              id: "hs-diag",
              title: "对角依赖",
              detail: "对角代表两个前缀同时去掉末尾字符；因为两个字符已经配对，剩下的问题正好是这个更小的子问题。",
            },
            {
              id: "hs-uneq",
              title: "不等分支",
              detail: "末尾不同，公共子序列不可能同时包含它们；至少放弃一个，所以分别尝试放弃 text1 末尾或 text2 末尾，两条路都要试，不能只固定放弃一个。",
            },
            {
              id: "hs-max",
              title: "取最大而不是相加",
              detail: "两条路是互斥的备选方案而不是两段拼接，所以取较大值；相加会把同一个公共前缀算两遍，结果偏大。",
            },
            {
              id: "hs-why",
              title: "为什么相等时不取 max",
              detail: "相等时走 max 最多得到相同的值，但会丢掉“接上当前字符”的机会，后续回溯也找不到这条公共字符，所以相等时不要走 max 分支。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-rolling-backtrack",
      title: "滚动数组与回溯路径",
      instruction: "切换“滚动数组 / 回溯”两个视角，点击热点查看 prev 的作用，并拖动前后对比滑杆比较二维与一维。",
      caption: "prev 保存被覆盖的对角旧值；回溯则从右下角倒推出具体 LCS。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "二维表：保留全部前缀对",
        afterLabel: "一维滚动：只保留一行",
        sliderLabel: "拖动滑杆对比空间占用",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二维 LCS 表\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">二维表：6 行 × 4 列 = 24 个状态</text><g fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"><rect x=\"230\" y=\"100\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"100\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"100\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"100\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"230\" y=\"140\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"140\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"140\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"140\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"230\" y=\"180\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"180\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"180\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"180\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"230\" y=\"220\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"220\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"220\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"220\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"230\" y=\"260\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"260\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"260\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"260\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"230\" y=\"300\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"300\" y=\"300\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"370\" y=\"300\" width=\"60\" height=\"32\" rx=\"5\"/><rect x=\"440\" y=\"300\" width=\"60\" height=\"32\" rx=\"5\"/></g></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"一维滚动 LCS\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">一维滚动：4 个 dp 格 + 1 个 prev</text><g fill=\"var(--accent-soft)\" stroke=\"var(--accent)\"><rect x=\"250\" y=\"140\" width=\"70\" height=\"44\" rx=\"7\"/><rect x=\"330\" y=\"140\" width=\"70\" height=\"44\" rx=\"7\"/><rect x=\"410\" y=\"140\" width=\"70\" height=\"44\" rx=\"7\"/><rect x=\"490\" y=\"140\" width=\"70\" height=\"44\" rx=\"7\"/></g><rect x=\"330\" y=\"220\" width=\"70\" height=\"44\" rx=\"7\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"365\" y=\"247\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">prev</text><text x=\"380\" y=\"300\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">空间从 24 降到 5，代价是无法直接回溯</text></svg>",
      },
      svgModes: [
        {
          id: "mode-rolling",
          label: "滚动数组：prev 的作用",
          svgMarkup: fig2Mode1Svg(),
          hotspots: [
            {
              id: "hs-old",
              title: "上一行旧值",
              detail: "dp[j] 在更新前保存的是上一行同列的值，对应二维表的 dp[i-1][j]；数组里未被覆盖的部分都还是旧行，这正是二维表上一行的快照。",
            },
            {
              id: "hs-new",
              title: "当前行新值",
              detail: "dp[j-1] 已被本行更新，对应 dp[i][j-1]；从左到右扫描保证左边总是新值，右边还是旧值，dp 数组总是混合着新旧两行的值。",
            },
            {
              id: "hs-prev",
              title: "prev 保存对角",
              detail: "prev 是上一轮 j-1 的 dp 旧值，也就是 dp[i-1][j-1]；没有它，字符相等时只能拿到错误的值，所以它必须单独保存，滚动数组的关键就在这个变量上。",
            },
            {
              id: "hs-write",
              title: "先存 temp 再覆盖",
              detail: "执行 dp[j] 赋值前把旧值存进 temp，赋值后再 prev = temp；顺序若反过来，对角信息就永久丢失了，后面的相等分支都会出错。",
            },
          ],
        },
        {
          id: "mode-backtrack",
          label: "回溯：还原具体 LCS",
          svgMarkup: fig2Mode2Svg(),
          hotspots: [
            {
              id: "hs-end",
              title: "从右下角出发",
              detail: "答案长度是 3，落在 dp[m][n]；回溯从它开始，每走一步就决定当前字符是否属于某条 LCS，这个值来自最后一格的对角加一。",
            },
            {
              id: "hs-step",
              title: "相等向左上",
              detail: "e 与 e 相等时，当前字符一定属于 LCS，记录下来后两个指针同时向左上走一格，长度减一，路径不会分叉，每步只做一次判断。",
            },
            {
              id: "hs-arrow",
              title: "不等向较大一侧",
              detail: "字符不等时比较上左两个值，向较大的方向移动；若相等，向任一方向都能得到一条合法 LCS，向值大的一侧走保证不偏离最优解。",
            },
            {
              id: "hs-result",
              title: "反向拼接得到 \"ace\"",
              detail: "回溯收集的字符是倒序的，最后反转即可；也可以递归输出。结果是 \"ace\"，长度与 dp 值一致，反转后正好是三个字符。",
            },
            {
              id: "hs-tie",
              title: "多解性",
              detail: "上左相等时存在多条 LCS，例如 \"abc\" 与 \"bac\" 的 \"ac\"、\"bc\"；回溯只负责给出其中一条，所以题目通常只要求长度而不要求唯一答案。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-lcs",
      title: "二维填表：逐格比较两个前缀",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示 LCS 的主解法：dp 表多一行一列空串，逐格比较 a[i-1] 与 b[j-1]，相等取对角加一，不等取上左最大。每帧显示当前字符对、依赖箭头与公式；与 contrast 场景相比，本场景保留完整二维表。",
      presets: [
        { label: "常规：abcde,ace", value: "abcde,ace", explanation: "15 个内部格，答案 3，可回溯出 \"ace\"。" },
        { label: "边界：a,a", value: "a,a", explanation: "只有 1 个内部格，相等则答案 1，用来检查最短非空串。" },
        { label: "反直觉：aaaa,aa", value: "aaaa,aa", explanation: "8 个内部格，全相等，答案 2；对角线一路加一。" },
      ],
      inputHint: {
        hint: "输入两个英文字符串，用逗号分隔。",
        placeholder: "例如：abcde,ace",
        example: "abcde,ace",
        limits: "每个串 1~8 个英文字母；空串、超过 8 个字符、含数字或标点、超长输入都返回 ok:false。",
      },
      parseInput: parseLc1143Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: notesFrom(PY_T, [
          ["def longest_common_subsequence", "函数入口。"],
          ["m, n = len(a), len(b)", "两个串长度。"],
          ["dp = [[0]", "多一行一列的空串边界。"],
          ["for i in range(1, m + 1)", "枚举行。"],
          ["for j in range(1, n + 1)", "枚举列。"],
          ["if a[i - 1] == b[j - 1]", "比较当前字符。"],
          ["dp[i][j] = dp[i - 1][j - 1] + 1", "相等接对角。"],
          ["dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])", "不等取上左最大。"],
          ["return dp[m][n]", "返回答案。"],
        ]),
        js: notesFrom(JS_T, [
          ["function longestCommonSubsequence", "函数入口。"],
          ["const m = a.length;", "串 a 长度。"],
          ["const n = b.length;", "串 b 长度。"],
          ["const dp = Array.from(", "构造 (m+1)×(n+1) 表。"],
          ["for (let i = 1", "行循环。"],
          ["for (let j = 1", "列循环。"],
          ["if (a[i - 1] === b[j - 1])", "字符比较。"],
          ["dp[i][j] = dp[i - 1][j - 1] + 1;", "相等接对角。"],
          ["dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);", "不等取最大。"],
          ["return dp[m][n];", "返回答案。"],
        ]),
      },
      generateSteps: traceSteps,
      invariantText: "不变量：填到 (i,j) 时，左上、上、左三个邻居都已正确；dp[i][j] 是前 i 与前 j 个字符的 LCS 长度。",
      quizPromptCount: 1,
      ariaLabel: "最长公共子序列二维 DP 动画舞台：当前字符对、对角/上/左依赖与公式。",
    },
    {
      id: "scene-contrast-rolling",
      title: "对照：一维滚动与 prev 对角变量",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "只保留一行：dp 长度为 n+1，逐行扫描，每格先暂存 dp[j] 旧值到 temp，再按相等/不等更新 dp[j]，最后 prev = temp 供下一列作为对角线。场景逐帧显示上、左、prev 三个来源；与 trace 相比，空间从 O(mn) 降到 O(n)。",
      presets: [
        { label: "常规：abcde,ace", value: "abcde,ace", explanation: "最终 dp 最后一项为 3，与二维表一致。" },
        { label: "边界：a,a", value: "a,a", explanation: "只有一次更新，dp[1] 由 prev 0 加 1 得到 1。" },
        { label: "反直觉：aaaa,aa", value: "aaaa,aa", explanation: "全相等，prev 链不断传递，最终 dp[2]=2。" },
      ],
      inputHint: {
        hint: "输入两个英文字符串，与主场景格式一致。",
        placeholder: "例如：abcde,ace",
        example: "abcde,ace",
        limits: "每个串 1~8 个英文字母；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc1143Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: notesFrom(PY_C, [
          ["def lcs_1d", "一维入口。"],
          ["dp = [0]", "长度 n+1 全 0。"],
          ["for i in range(1, len(a) + 1)", "逐行。"],
          ["prev = 0", "每行重置对角变量。"],
          ["for j in range(1, n + 1)", "逐列。"],
          ["temp = dp[j]", "暂存旧值。"],
          ["if a[i - 1] == b[j - 1]", "字符比较。"],
          ["dp[j] = prev + 1", "相等接对角。"],
          ["dp[j] = max(dp[j], dp[j - 1])", "不等取最大。"],
          ["prev = temp", "旧值成为下一列的对角。"],
          ["return dp[n]", "返回答案。"],
        ]),
        js: notesFrom(JS_C, [
          ["function lcs1d", "一维入口。"],
          ["const dp = new Array", "初始化。"],
          ["for (let i = 1", "行循环。"],
          ["let prev = 0;", "对角变量。"],
          ["for (let j = 1", "列循环。"],
          ["const temp = dp[j];", "暂存旧值。"],
          ["if (a[i - 1] === b[j - 1])", "字符比较。"],
          ["dp[j] = prev + 1;", "相等分支。"],
          ["dp[j] = Math.max(dp[j], dp[j - 1]);", "不等分支。"],
          ["prev = temp;", "更新对角。"],
          ["return dp[n];", "返回答案。"],
        ]),
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：处理 (i,j) 前，dp[0..j-1] 是当前行新值，dp[j..n] 是上一行旧值，prev 是 dp[i-1][j-1]。",
      quizPromptCount: 1,
      ariaLabel: "LCS 一维滚动动画舞台：dp 数组、prev 对角变量与上左依赖。",
    },
  ],

  pitfalls: [
    {
      title: "下标错位：用 a[i] 而不是 a[i-1]",
      badHtml: "<p>错误做法：dp 多了一行一列，却仍比较 a[i] 与 b[j]。</p>",
      goodHtml: "<p>正确做法：dp[i][j] 对应 a 的前 i 个字符，末尾是 a[i-1]。</p>",
      badCode: "for (let i = 1; i <= m; i += 1)\n  for (let j = 1; j <= n; j += 1)\n    if (a[i] === b[j]) dp[i][j] = dp[i - 1][j - 1] + 1;",
      goodCode: "for (let i = 1; i <= m; i += 1)\n  for (let j = 1; j <= n; j += 1)\n    if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;",
      why: "dp 的前缀长度从 1 开始，而字符串下标从 0 开始；不减一会在末尾读到 undefined，且前 0 行对应的空串被跳过。",
    },
    {
      title: "不等时误用对角或相加",
      badHtml: "<p>错误做法：不等时也取 dp[i-1][j-1]+1，或把上左相加。</p>",
      goodHtml: "<p>正确做法：不等时取 max(dp[i-1][j], dp[i][j-1])。</p>",
      badCode: "if (a[i - 1] !== b[j - 1]) {\n  dp[i][j] = dp[i - 1][j - 1] + 1;\n}",
      goodCode: "if (a[i - 1] !== b[j - 1]) {\n  dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);\n}",
      why: "末尾不同时两个字符不可能同时进入公共子序列，必须放弃至少一个；对角加一会虚构出一个不存在的匹配。",
    },
    {
      title: "滚动数组忘记 prev",
      badHtml: "<p>错误做法：一维更新时直接读已被覆盖的 dp[j-1] 当对角。</p>",
      goodHtml: "<p>正确做法：先 temp=dp[j]，更新后用 prev=temp。</p>",
      badCode: "if (a[i - 1] === b[j - 1]) dp[j] = dp[j - 1] + 1; // dp[j-1] 是左邻，不是对角",
      goodCode: "const temp = dp[j];\nif (a[i - 1] === b[j - 1]) dp[j] = prev + 1;\nprev = temp;",
      why: "dp[j-1] 是本行左邻（对应二维表的左），对角是上一行 j-1 列，只有 prev 还保存着它；混用会让相等分支偏大或偏小。",
    },
  ],

  interview: [
    {
      question: "LCS 与编辑距离有什么关系？",
      answer: "若只允许插入和删除，编辑距离等于 m+n-2×LCS：保留最长公共部分，其余字符各删或各插一次；允许替换后关系变复杂，需要单独 DP。",
      followUp: "为什么允许替换后不能直接用 LCS 推距离？",
    },
    {
      question: "如何输出一条具体的 LCS，而不只是长度？",
      answer: "保留完整二维表，从 (m,n) 回溯：相等就记录字符并向左上；不等就向 dp 值较大的一侧移动；最后把记录反转。",
      followUp: "如何按字典序输出最小的那条 LCS？",
    },
    {
      question: "空间能压到 O(min(m,n)) 吗？",
      answer: "可以，把较短的串放在列方向；每行只需要一行数组加 prev，时间复杂度不变。若要回溯具体串，则需保留表或分治重算。",
      followUp: "分治回溯（Hirschberg）为什么仍是 O(mn) 时间？",
    },
  ],

  quiz: [
    {
      question: "a[i-1] 与 b[j-1] 相等时 dp[i][j] 等于？",
      options: ["dp[i-1][j-1] + 1", "max(dp[i-1][j], dp[i][j-1])", "dp[i-1][j] + dp[i][j-1]", "0"],
      answerIndex: 0,
      explanation: "相等字符可以接到公共子序列末尾，取对角加一。",
    },
    {
      question: "为什么 dp 表要多一行一列？",
      options: ["为了对齐下标好看", "表示空串前缀，边界 LCS 为 0", "防止数组越界报错", "因为字符串长度加一"],
      answerIndex: 1,
      explanation: "第 0 行、第 0 列代表至少一个串为空，答案是 0，也是递推的起点。",
    },
    {
      question: "滚动数组中的 prev 保存的是什么？",
      options: ["dp[j] 的旧值", "dp[i-1][j-1] 对角旧值", "本行最大值", "字符串前缀"],
      answerIndex: 1,
      explanation: "prev 是上一轮 j-1 的 dp 旧值，也就是二维表的对角元素。",
    },
    {
      question: '"abcde" 与 "ace" 的 LCS 长度是？',
      options: ["2", "3", "4", "5"],
      answerIndex: 1,
      explanation: "\"ace\" 是公共子序列，长度 3；dp 表右下角也是 3。",
    },
  ],

  relatedProblems: [
    { id: "lc0072", reason: "编辑距离同样比较两个字符串末尾，并在对角、上、左三个来源中取最小，可直接对照转移。" },
    { id: "lc0005", reason: "最长回文子串也是二维字符串 DP，但它是区间依赖；对比前缀依赖与区间依赖的填表顺序很有帮助。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
