/* ==========================================================================
   lc0072.js — LeetCode Hot 100 内容模块（编辑距离）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：二维表三来源取最小；contrast：一维滚动 + prev 保存对角线
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0072Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入两个单词，用逗号分隔，例如：horse,ros" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：两个单词各自最多 8 个字母，例如：horse,ros" };
    }
    const parts = text.split(/[,，|]/).map((p) => p.trim());
    if (parts.length !== 2 || parts.some((p) => p === "")) {
      return { ok: false, error: `“${text}” 需要恰好两个非空单词，用逗号分隔，例如：horse,ros` };
    }
    if (!parts.every((p) => /^[a-zA-Z]{1,8}$/.test(p))) {
      return { ok: false, error: "每个单词只能是 1~8 个英文字母，不能含空格、数字或标点。" };
    }
    const m = parts[0].length;
    const n = parts[1].length;
    if (m * n > 42) {
      return { ok: false, error: "为便于动画演示，两个单词长度的乘积不超过 42，例如：kitten,sitting 恰好 42。" };
    }
    return { ok: true, data: { a: parts[0], b: parts[1] } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入两个英文单词，例如：horse,ros" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def min_distance(word1, word2):",
  "    m, n = len(word1), len(word2)",
  "    dp = [[0] * (n + 1) for _ in range(m + 1)]",
  "    for i in range(m + 1):",
  "        dp[i][0] = i",
  "    for j in range(n + 1):",
  "        dp[0][j] = j",
  "    for i in range(1, m + 1):",
  "        for j in range(1, n + 1):",
  "            cost = 0 if word1[i - 1] == word2[j - 1] else 1",
  "            dp[i][j] = min(",
  "                dp[i - 1][j] + 1,",
  "                dp[i][j - 1] + 1,",
  "                dp[i - 1][j - 1] + cost,",
  "            )",
  "    return dp[m][n]",
].join("\n");

const JS_TRACE = [
  "function minDistance(word1, word2) {",
  "  const m = word1.length;",
  "  const n = word2.length;",
  "  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));",
  "  for (let i = 0; i <= m; i += 1) dp[i][0] = i;",
  "  for (let j = 0; j <= n; j += 1) dp[0][j] = j;",
  "  for (let i = 1; i <= m; i += 1) {",
  "    for (let j = 1; j <= n; j += 1) {",
  "      const cost = word1[i - 1] === word2[j - 1] ? 0 : 1;",
  "      dp[i][j] = Math.min(",
  "        dp[i - 1][j] + 1,",
  "        dp[i][j - 1] + 1,",
  "        dp[i - 1][j - 1] + cost,",
  "      );",
  "    }",
  "  }",
  "  return dp[m][n];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def min_distance_1d(word1, word2):",
  "    n = len(word2)",
  "    dp = list(range(n + 1))",
  "    for i in range(1, len(word1) + 1):",
  "        prev = dp[0]",
  "        dp[0] = i",
  "        for j in range(1, n + 1):",
  "            temp = dp[j]",
  "            if word1[i - 1] == word2[j - 1]:",
  "                dp[j] = prev",
  "            else:",
  "                dp[j] = min(dp[j], dp[j - 1], prev) + 1",
  "            prev = temp",
  "    return dp[n]",
].join("\n");

const JS_CONTRAST = [
  "function minDistance1d(word1, word2) {",
  "  const n = word2.length;",
  "  const dp = Array.from({ length: n + 1 }, (_v, j) => j);",
  "  for (let i = 1; i <= word1.length; i += 1) {",
  "    let prev = dp[0];",
  "    dp[0] = i;",
  "    for (let j = 1; j <= n; j += 1) {",
  "      const temp = dp[j];",
  "      if (word1[i - 1] === word2[j - 1]) {",
  "        dp[j] = prev;",
  "      } else {",
  "        dp[j] = Math.min(dp[j], dp[j - 1], prev) + 1;",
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

function edVisual(a, b, dp, i, j, deps) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    const line = [];
    for (let c = 0; c < cols; c += 1) {
      const isDep = deps.some((d) => d.row === r && d.col === c);
      line.push({
        value: String(dp[r][c]),
        state: r === i && c === j ? "active" : isDep ? "swap" : r < i || (r === i && c <= j) ? "done" : "idle",
      });
    }
    cells.push(line);
  }
  let formulaText = `word1="${a}"（${a.length}），word2="${b}"（${b.length}）：dp[i][j] 是前 i、前 j 个字符的编辑距离`;
  if (i >= 1 && j >= 1) {
    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
    formulaText = `dp[${i}][${j}] = min(删 ${dp[i - 1][j]}+1, 插 ${dp[i][j - 1]}+1, 换 ${dp[i - 1][j - 1]}+${cost}) = ${Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)}`;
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
      { title: "dp[j-1]", items: [j >= 1 ? String(dp[j - 1]) : "-"] },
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
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化 ${m + 1}×${n + 1} 的 dp 表`,
    description: `word1="${a}"、word2="${b}"；第 0 行是空串变成 b 的前缀，需要 ${n} 次插入；第 0 列是 a 的前缀变成空串，需要 ${m} 次删除。`,
    codeLines: { py: [lineOf(PY_T, "dp[0][j] = j")], js: [lineOf(JS_T, "dp[0][j] = j;")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "dp[0][*]", value: Array.from({ length: n + 1 }, (_v, j) => j).join(","), changed: true },
    ],
    visual: edVisual(a, b, dp, 0, 0, []),
  });

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const equal = a[i - 1] === b[j - 1];
      const cost = equal ? 0 : 1;
      const del = dp[i - 1][j] + 1;
      const ins = dp[i][j - 1] + 1;
      const sub = dp[i - 1][j - 1] + cost;
      const deps = [
        { row: i - 1, col: j, label: "删" },
        { row: i, col: j - 1, label: "插" },
        { row: i - 1, col: j - 1, label: "换" },
      ];
      push({
        title: `(${i},${j}) 比较 "${a[i - 1]}" 与 "${b[j - 1]}"`,
        description: `${equal ? "两字符相等，替换代价为 0" : "两字符不同，替换代价为 1"}：删除候选 ${del}、插入候选 ${ins}、替换候选 ${sub}，三者取最小。`,
        codeLines: { py: [lineOf(PY_T, "cost = 0 if")], js: [lineOf(JS_T, "const cost =")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "cost", value: String(cost), changed: true },
        ],
        visual: edVisual(a, b, dp, i, j, deps),
      });

      dp[i][j] = Math.min(del, ins, sub);
      const best = dp[i][j] === del ? "删除" : dp[i][j] === ins ? "插入" : "替换";
      const frame = {
        title: `写入 dp[${i}][${j}] = ${dp[i][j]}`,
        description: `三个候选分别是 ${del}、${ins}、${sub}，最小值为 ${dp[i][j]}，来源是“${best}”；这表示把 "${a.slice(0, i)}" 变成 "${b.slice(0, j)}" 至少要 ${dp[i][j]} 步。`,
        codeLines: {
          py: [lineOf(PY_T, "dp[i - 1][j] + 1"), lineOf(PY_T, "dp[i][j - 1] + 1"), lineOf(PY_T, "dp[i - 1][j - 1] + cost")],
          js: [lineOf(JS_T, "dp[i - 1][j] + 1,"), lineOf(JS_T, "dp[i][j - 1] + 1,"), lineOf(JS_T, "dp[i - 1][j - 1] + cost,")],
        },
        variables: [
          { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true },
          { name: "最小来源", value: best, changed: true },
        ],
        visual: edVisual(a, b, dp, i, j, []),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `dp[${i}][${j}] 应该取哪个值？`,
          options: [
            `min(删 ${del}, 插 ${ins}, 换 ${sub}) = ${Math.min(del, ins, sub)}`,
            `max(${del}, ${ins}, ${sub})`,
            `三个相加 = ${del + ins + sub}`,
          ],
          answerIndex: 0,
          explanation: "三种操作都是合法选择，要找最少步数，所以取最小而不是最大或相加。",
        };
      }
      push(frame);
    }
  }

  const answer = dp[m][n];
  const closers = [
    {
      title: "状态定义",
      description: `dp[i][j] 是把 word1 前 i 个字符变成 word2 前 j 个字符的最少操作数；它同时包含插入、删除、替换三种手段。`,
      py: "dp[i - 1][j - 1] + cost",
      js: "dp[i - 1][j - 1] + cost,",
    },
    {
      title: "三种操作的来源",
      description: `删除对应 dp[i-1][j]+1（word1 少一个字符），插入对应 dp[i][j-1]+1（word2 多一个字符），替换/匹配对应 dp[i-1][j-1]+cost。`,
      py: "dp[i - 1][j] + 1",
      js: "dp[i - 1][j] + 1,",
    },
    {
      title: "边界为什么是下标本身",
      description: `dp[i][0] 等于 i：把 i 个字符全删掉，代价恰好 i；dp[0][j] 等于 j：全插入 j 个字符，代价恰好 j。这两条边界是所有内部格的地基。`,
      py: "dp[i][0] = i",
      js: "dp[i][0] = i;",
    },
    {
      title: `答案 ${answer}`,
      description: `把 "${a}" 变成 "${b}" 最少需要 ${answer} 步；例如保留最长公共部分，其余字符各做一次插入、删除或替换。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
    {
      title: "时间复杂度",
      description: `内部格 ${m}×${n} = ${m * n} 个，每格三次候选与一次取最小，时间 O(mn)=O(${m * n})；没有重复展开。`,
      py: "return dp[m][n]",
      js: "return dp[m][n];",
    },
    {
      title: "空间来源",
      description: `二维表保存 ${(m + 1) * (n + 1)} 个数，空间 O(mn)；每格只依赖上、左、左上，可以用一行加 prev 压到 O(n)。`,
      py: "dp = [[0]",
      js: "const dp = Array.from",
    },
    {
      title: "相等时 cost 为 0",
      description: `字符相等时不需要替换，候选退化为 dp[i-1][j-1]；它通常是最小的，所以匹配字符会被“免费”保留下来。`,
      py: "cost = 0 if",
      js: "const cost =",
    },
    {
      title: "空串边界",
      description: `若 a 或 b 为空，答案分别是另一个串的长度；本题输入限制为非空，但 dp 的第 0 行第 0 列已经完整覆盖了这种情况。`,
      py: "dp[0][j] = j",
      js: "dp[0][j] = j;",
    },
    {
      title: "全不同字符",
      description: `若 a 与 b 完全没有公共字符，例如 "abc" 与 "xyz"（各 3 个），答案是 3：逐个替换即可；若长度不同还要补上插入或删除。`,
      py: "dp[i][j] = min(",
      js: "dp[i][j] = Math.min(",
    },
    {
      title: "动画结束",
      description: `dp 表 ${(m + 1) * (n + 1)} 个格子全部填完，右下角 ${answer} 就是编辑距离；每一格都取了三种操作的最优值。`,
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
      visual: edVisual(a, b, dp, m, n, []),
    });
  }

  while (steps.length < 15) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 m×n = ${m}×${n}，只有 ${m * n} 个内部格，答案已经确定为 ${answer}；小输入帧数少，但三来源取最小的逻辑与大输入完全相同。`,
      codeLines: { py: [lineOf(PY_T, "return dp[m][n]")], js: [lineOf(JS_T, "return dp[m][n];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: edVisual(a, b, dp, m, n, []),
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
  const dp = Array.from({ length: n + 1 }, (_v, j) => j);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化长度 ${n + 1} 的一维数组`,
    description: `dp = [${dp.join(", ")}]，等价于二维表第 0 行：空串变成 b 的前 j 个字符需要 j 次插入；prev 稍后保存左上对角线的旧值。`,
    codeLines: { py: [lineOf(PY_C, "dp = list(range(n + 1))")], js: [lineOf(JS_C, "Array.from({ length: n + 1 }")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "dp", value: dp.join(","), changed: true },
    ],
    visual: dpRowVisual(dp, -1, 0, 0),
  });

  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    push({
      title: `i=${i}：dp[0] 从 ${prev} 变成 ${i}`,
      description: `第一列只能靠删除：把 a 的前 ${i} 个字符变成空串需要 ${i} 步；同时把旧的 dp[0]=${prev} 交给 prev，供 j=1 当对角线使用。`,
      codeLines: { py: [lineOf(PY_C, "dp[0] = i")], js: [lineOf(JS_C, "dp[0] = i;")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dp[0]", value: String(dp[0]), changed: true },
        { name: "prev", value: String(prev), changed: true },
      ],
      visual: dpRowVisual(dp, 0, i, prev),
    });
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const top = dp[j];
      const left = dp[j - 1];
      push({
        title: `i=${i}, j=${j}：读上 ${top}、左 ${left}、对角 ${prev}`,
        description: `dp[${j}] 还是上一行的值（删除候选），dp[${j - 1}] 是本行新值（插入候选），prev=${prev} 是左上对角线（替换候选）；更新前先把 ${top} 存进 temp。`,
        codeLines: { py: [lineOf(PY_C, "temp = dp[j]")], js: [lineOf(JS_C, "const temp = dp[j];")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "上", value: String(top), changed: true },
          { name: "左", value: String(left), changed: true },
          { name: "prev", value: String(prev), changed: true },
        ],
        visual: dpRowVisual(dp, j, i, prev),
      });
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = a[i - 1] === b[j - 1] ? prev : Math.min(top, left, prev) + 1;
      prev = temp;
      const frame = {
        title: `写入 dp[${j}] = ${dp[j]}，prev 更新为 ${prev}`,
        description: `两字符${cost === 0 ? "相等，直接继承对角值" : "不同，取 min(上, 左, 对角) + 1"}，得到 ${dp[j]}；dp = [${dp.join(", ")}]，temp 旧值 ${prev} 留给下一列。`,
        codeLines: cost === 0
          ? { py: [lineOf(PY_C, "dp[j] = prev")], js: [lineOf(JS_C, "dp[j] = prev;")] }
          : { py: [lineOf(PY_C, "dp[j] = min(dp[j], dp[j - 1], prev) + 1")], js: [lineOf(JS_C, "dp[j] = Math.min(dp[j], dp[j - 1], prev) + 1;")] },
        variables: [
          { name: `dp[${j}]`, value: String(dp[j]), changed: true },
          { name: "dp", value: dp.join(","), changed: true },
        ],
        visual: dpRowVisual(dp, j, i, prev),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `一维滚动时，替换候选来自哪个变量？`,
          options: ["prev（对角线旧值）", "dp[j] 本身", "dp[j-1]", "数组长度 n"],
          answerIndex: 0,
          explanation: "dp[j] 是上面、dp[j-1] 是左边，只有 prev 保存左上对角线。",
        };
      }
      push(frame);
    }
  }

  const closers = [
    {
      title: "为什么可以只留一行",
      description: `每格只依赖上、左、左上三个邻居；一行数组保存“上”和“左”，prev 保存“左上”，所以 ${(a.length + 1) * (n + 1)} 个状态可以压成 ${n + 1} 个。`,
      py: "dp[j] = min(dp[j], dp[j - 1], prev) + 1",
      js: "dp[j] = Math.min(dp[j], dp[j - 1], prev) + 1;",
    },
    {
      title: "第一列必须单独处理",
      description: `j=0 时没有左边与对角线，dp[0] 只能等于 i（全部删除）；若也套 min 公式，会用到未定义的 prev 或错误的值。`,
      py: "dp[0] = i",
      js: "dp[0] = i;",
    },
    {
      title: "空间与时间",
      description: `数组长度 ${n + 1}，空间 O(n)=O(${n})；更新 ${a.length * n} 次，时间仍是 O(mn)，与二维表相同。`,
      py: "return dp[n]",
      js: "return dp[n];",
    },
    {
      title: `结果 ${dp[n]}`,
      description: `最终 dp = [${dp.join(", ")}]，最后一项 ${dp[n]} 与二维表右下角一致；压缩只改变存储，没有改变三种操作的取最小逻辑。`,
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
      description: `当前 dp = [${dp.join(", ")}]，长度为 ${n + 1}；当 a 只有 ${a.length} 个字符时没有更多可更新格，最后一项就是编辑距离。`,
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

const ED_TABLE = [
  [0, 1, 2, 3],
  [1, 1, 2, 3],
  [2, 2, 1, 2],
  [3, 2, 2, 2],
  [4, 3, 3, 2],
  [5, 4, 4, 3],
];

function fig1Mode1Svg() {
  const w = 56;
  const h = 36;
  const ox = 262;
  const oy = 70;
  let cells = "";
  for (let r = 0; r < ED_TABLE.length; r += 1) {
    for (let c = 0; c < ED_TABLE[r].length; c += 1) {
      const x = ox + c * (w + 6);
      const y = oy + r * (h + 5);
      const v = ED_TABLE[r][c];
      let state = "done";
      let hot = "";
      if (r === 2 && c === 2) {
        state = "active";
        hot = "hs-cell";
      } else if (r === 1 && c === 2) {
        state = "swap";
        hot = "hs-del";
      } else if (r === 2 && c === 1) {
        state = "swap";
        hot = "hs-ins";
      } else if (r === 1 && c === 1) {
        state = "swap";
        hot = "hs-sub";
      } else if (r === 0 || c === 0) {
        state = "idle";
        hot = "hs-base";
      }
      const box = svgCell(x, y, w, h, v, state);
      cells += hot ? `<g data-hotspot="${hot}">${box}</g>` : box;
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="编辑距离二维表与三个来源">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">horse → ros：dp[2][2] = min(删 2+1, 插 2+1, 换 1+0) = 1</text>
  ${cells}
  <g data-hotspot="hs-min">
    <text x="380" y="322" text-anchor="middle" font-size="12" fill="var(--accent)">三种操作各来自一个邻居，取最小就是当前格的最优值</text>
  </g>
</svg>`;
}

function fig1Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="插入删除替换三种操作">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">把 "ho" 变成 "r" 的三种手段：代价都是 1</text>
  <g data-hotspot="hs-delete">
    <rect x="44" y="84" width="210" height="110" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="149" y="114" text-anchor="middle" font-size="14" fill="var(--text-primary)">删除 h</text>
    <text x="149" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">"ho" → "o"</text>
    <text x="149" y="166" text-anchor="middle" font-size="12" fill="var(--text-muted)">来自上 dp[i-1][j] + 1</text>
  </g>
  <g data-hotspot="hs-insert">
    <rect x="275" y="84" width="210" height="110" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="114" text-anchor="middle" font-size="14" fill="var(--text-primary)">插入 r</text>
    <text x="380" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">"ho" → "rho"</text>
    <text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-muted)">来自左 dp[i][j-1] + 1</text>
  </g>
  <g data-hotspot="hs-replace">
    <rect x="506" y="84" width="210" height="110" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="611" y="114" text-anchor="middle" font-size="14" fill="var(--text-primary)">替换 h→r</text>
    <text x="611" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">"ho" → "ro"</text>
    <text x="611" y="166" text-anchor="middle" font-size="12" fill="var(--text-muted)">来自左上 dp[i-1][j-1]+1</text>
  </g>
  <g data-hotspot="hs-match">
    <rect x="140" y="226" width="480" height="44" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="254" text-anchor="middle" font-size="13" fill="var(--text-primary)">若 h 与 r 相同则替换代价为 0，直接继承左上</text>
  </g>
  <g data-hotspot="hs-cost">
    <text x="380" y="304" text-anchor="middle" font-size="12" fill="var(--text-muted)">三种操作代价都为 1，取最小等价于“最短编辑序列”</text>
  </g>
</svg>`;
}

function fig2Mode1Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="编辑距离递归决策树与记忆化">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">递归 (i,j) 会分出三个子问题，记忆化避免重复计算</text>
  <g data-hotspot="hs-node">
    <circle cx="380" cy="96" r="26" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="101" text-anchor="middle" font-size="12" fill="var(--text-primary)">(2,2)</text>
  </g>
  <g data-hotspot="hs-branches">
    <path d="M362 116 L280 160" stroke="var(--algo-ptr-a)" stroke-width="2"/>
    <path d="M398 116 L480 160" stroke="var(--algo-ptr-b)" stroke-width="2"/>
    <path d="M380 122 L380 160" stroke="var(--algo-ptr-c)" stroke-width="2"/>
    <circle cx="266" cy="184" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="266" y="189" text-anchor="middle" font-size="11" fill="var(--text-primary)">(1,2)</text>
    <circle cx="494" cy="184" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="494" y="189" text-anchor="middle" font-size="11" fill="var(--text-primary)">(2,1)</text>
    <circle cx="380" cy="184" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="189" text-anchor="middle" font-size="11" fill="var(--text-primary)">(1,1)</text>
  </g>
  <g data-hotspot="hs-redundant">
    <path d="M244 200 L226 250" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M472 200 L490 250" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="220" cy="272" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="220" y="277" text-anchor="middle" font-size="10" fill="var(--text-primary)">(1,1)</text>
    <circle cx="496" cy="272" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="496" y="277" text-anchor="middle" font-size="10" fill="var(--text-primary)">(1,1)</text>
    <text x="380" y="286" text-anchor="middle" font-size="11" fill="var(--text-secondary)">同一个 (1,1) 被两条分支重复展开</text>
  </g>
  <g data-hotspot="hs-memo">
    <rect x="120" y="306" width="520" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="326" text-anchor="middle" font-size="12" fill="var(--text-primary)">记忆化：每个 (i,j) 只算一次，复杂度降到 O(mn)</text>
  </g>
  <g data-hotspot="hs-base">
    <text x="640" y="120" font-size="11" fill="var(--text-muted)">(0,j)=j</text>
    <text x="640" y="140" font-size="11" fill="var(--text-muted)">(i,0)=i</text>
  </g>
</svg>`;
}

function fig2Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="回溯编辑操作序列">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">从 (m,n) 倒推：每步选产生最小值的那个来源</text>
  <g data-hotspot="hs-end">
    <rect x="520" y="250" width="120" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="580" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">终点 3</text>
  </g>
  <g data-hotspot="hs-diag">
    <path d="M520 262 L470 210" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <text x="446" y="244" font-size="11" fill="var(--accent)">替换/匹配</text>
  </g>
  <g data-hotspot="hs-up">
    <path d="M470 210 L410 150" stroke="var(--algo-ptr-a)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <text x="404" y="190" font-size="11" fill="var(--text-secondary)">删除</text>
  </g>
  <g data-hotspot="hs-left">
    <path d="M410 150 L330 96" stroke="var(--algo-ptr-b)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <text x="330" y="134" font-size="11" fill="var(--text-secondary)">插入</text>
  </g>
  <g data-hotspot="hs-ops">
    <rect x="90" y="120" width="190" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="185" y="152" text-anchor="middle" font-size="12" fill="var(--text-primary)">操作序列：替换、删除…</text>
  </g>
  <g data-hotspot="hs-tie">
    <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-muted)">多个来源并列最小时，任选一个都能得到等长的操作序列</text>
  </g>
</svg>`;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0072",
  number: 72,
  title: "编辑距离",
  difficulty: "中等",
  categoryId: "multi-dp",
  order: 95,
  oneLiner: "把两个前缀对齐：字符相等免费继承对角，否则插入、删除、替换三选一取最小。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定两个单词 word1 与 word2，允许三种操作：插入一个字符、删除一个字符、替换一个字符，每次代价都是 1。求把 word1 变成 word2 的最少操作次数。例如 \"horse\" → \"ros\" 可以先把 h 换成 r，再删掉 o 和 e，共 3 步。</p><p>与最长公共子序列类似，我们只看两个前缀：dp[i][j] 表示把 word1 的前 i 个字符变成 word2 的前 j 个字符的最小代价。比较两个前缀的末尾字符，就能把问题拆成三个更小的子问题。</p>",
    examples: [
      {
        input: 'word1 = "horse", word2 = "ros"',
        output: "3",
        explanation: "horse → rorse（替换 h）→ rose（删除 o）→ ros（删除 e），共 3 步。",
      },
      {
        input: 'word1 = "a", word2 = "a"',
        output: "0",
        explanation: "已经相同，不需要任何操作；dp[1][1] 由对角 0 加 cost 0 得到。",
      },
      {
        input: 'word1 = "kitten", word2 = "sitting"',
        output: "3",
        explanation: "k→s 替换、e→i 替换、末尾插入 g，共 3 步；这也是动画允许的最大规模。",
      },
    ],
    constraints: [
      "1 <= word1.length, word2.length <= 500（原题）：O(mn) 的二维 DP 在规模内可行，暴力枚举操作序列则是指数级。",
      "只含小写英文字母（原题）：字符可直接比较；若含 Unicode 需按码点或字素处理。",
      "三种操作代价相同：这保证了转移可以统一写成三种候选取最小；若代价不同，需要用加权最短路径。",
      "输入非空：若允许空串，答案就是另一个串的长度，dp 的第 0 行第 0 列已经覆盖。",
      "动画演示限制每个单词不超过 8 个字母且长度乘积不超过 42：只为控制帧数，算法对 500 长度同样成立。",
    ],
    terms: [
      "编辑距离：把一字符串变成另一字符串的最少单字符操作数。",
      "插入：在 word2 侧多一个字符，对应 dp[i][j-1]+1。",
      "删除：在 word1 侧少一个字符，对应 dp[i-1][j]+1。",
      "替换：两个字符对齐，对应 dp[i-1][j-1]+cost。",
      "匹配：字符相同，替换代价为 0。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：两个字符串、允许三种对齐操作、求最少步数，是双序列二维 DP；与 LCS 同族，只是多了一个替换分支。",
    "第 2 层 · 不变量（invariant）：dp[i][j] 只依赖上、左、左上三个已完成状态；边界 dp[i][0]=i、dp[0][j]=j。",
    "第 3 层 · 结构（structure）：完整 (m+1)×(n+1) 表最直观；滚动时一行数组加 prev 即可，空间 O(n)。",
  ],

  analogyHtml:
    "<p>生活类比：把一份手写稿改成终稿，你只能做三种动作：删掉多余的字、插入漏掉的字、把错字改写成正确的字，每次都要花一格稿纸的力气。最好的改法是先对齐两段文字的末尾：如果末尾一个字相同，就一起划掉，不花力气；如果不同，就分别尝试删、插、改，看哪种最省。每个前缀组合的最优结果记在便签上，下次遇到同一段就不用重做。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有操作序列</div><div class=\"compare-body\"><ul><li>每一步有 3 种操作，深度可达 m+n，分支数指数级。</li><li>不同的操作顺序经常回到同一对前缀，被反复搜索。</li><li>没有利用“最少步数”的最优子结构。</li></ul><div class=\"compare-highlight\">冗余来源：同一 (i,j) 子问题被多条路径重复求解。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：三来源取最小</div><div class=\"compare-body\"><ul><li>每对前缀只算一次，共 m×n 个状态，时间 O(mn)。</li><li>三种操作恰好对应上、左、左上三个邻居。</li><li>可滚动压缩到 O(n)，也能回溯出具体操作序列。</li></ul><div class=\"compare-highlight\">优化依据：最优操作序列的最后一步必是三种之一，删去最后一步仍是子问题的最优解。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i][j] 表示 word1 前 i 个字符变成 word2 前 j 个字符的最少操作数。</p><p>转移：cost = (word1[i-1]==word2[j-1]) ? 0 : 1；dp[i][j] = min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1]+cost)。</p><p>为什么正确：任何最优序列的最后一步只能是删除（对应 i-1）、插入（对应 j-1）或替换/匹配（对应两者同时减一）。三种情况覆盖全部可能，且各自留下的是子问题的最优解，所以取最小即可。</p>",

  proofHtml:
    "<p>初始化：dp[i][0]=i（删光），dp[0][j]=j（插入全部），正确。</p><p>保持：假设所有更小的前缀对都正确。最优序列的最后一步必属三种之一：若是删除，前段必须把 i-1 个字符变成 j 个，代价至少 dp[i-1][j]；插入与替换同理。三种候选都可达，取最小即为 dp[i][j]。</p><p>终止：dp[m][n] 即把完整 word1 变成完整 word2 的最少操作数。</p>",

  walkthroughHtml:
    "<ol><li>\"horse\"→\"ros\"：初始化第 0 行 0、1、2、3，第 0 列 0、1、2、3、4、5。</li><li>(1,1)：h 与 r 不同，min(1+1, 1+1, 0+1)=1。</li><li>(2,1)：o 与 r 不同，min(上 1+1, 左 2+1, 对角 1+1)=2；但 dp[2][2] 时 o 与 o 相等，min(2+1, 2+1, 1+0)=1。</li><li>(3,1)：r 与 r 相等，直接继承 dp[2][0]=2，所以 dp[3][1]=2。</li><li>(4,3)：s 与 s 相等，继承 dp[3][2]=2，dp[4][3]=2。</li><li>(5,3)：e 与 s 不同，min(上 2+1, 左 4+1, 对角 3+1)=3，右下角答案 3。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)（二维表）/ O(n)（一维滚动）",
    best: "O(mn)：即使两串相同也要逐格确认。",
    worst: "O(mn)：每格常数次操作。",
    amortized: "O(1) 均摊到每个格子。",
    reason: "状态数是 m×n，每格由三个邻居合并；二维表存全部状态，滚动时只保留一行和对角变量。",
    prerequisites: ["动态规划", "字符串前缀", "滚动数组"],
    signals: ["编辑距离", "插入删除替换", "两个字符串", "三来源取最小"],
  },

  figures: [
    {
      id: "fig-three-sources",
      title: "三种操作与三来源",
      instruction: "切换“dp 表 / 操作含义”两个视角，点击热点查看删除、插入、替换分别来自哪个邻居。",
      caption: "上=删除，左=插入，左上=替换或匹配。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-table",
          label: "dp 表：三个邻居",
          svgMarkup: fig1Mode1Svg(),
          hotspots: [
            {
              id: "hs-cell",
              title: "当前格 (2,2)",
              detail: "它表示把 \"ho\" 变成 \"ro\" 的编辑距离，值为 1；三个候选分别是删除 3、插入 3、替换 1，取最小后得到 1，这也是整张表的核心转移。",
            },
            {
              id: "hs-del",
              title: "删除：上面格",
              detail: "从 dp[1][2] 加一步删除来到当前格，候选值为 2+1=3；含义是先处理完前一行，再把 word1 多出的字符删掉，删除不会消耗 word2 的字符。",
            },
            {
              id: "hs-ins",
              title: "插入：左边格",
              detail: "从 dp[2][1] 加一步插入，候选值 2+1=3；含义是先处理完前一列，再补上 word2 需要的字符，插入不会消耗 word1 的字符，它是三条路里并列最慢的。",
            },
            {
              id: "hs-sub",
              title: "替换：左上格",
              detail: "从 dp[1][1]=1 加替换代价：o 与 o 相同，代价为 0，候选值 1；它是三个候选中最小的，所以最终答案由它决定，匹配时这一步完全免费。",
            },
            {
              id: "hs-base",
              title: "第 0 行与第 0 列",
              detail: "第 0 行是 0、1、2、3，代表空串变成 \"ros\" 各前缀需要的插入次数；第 0 列代表删除次数，都是下标本身，两行共同构成递推地基。",
            },
            {
              id: "hs-min",
              title: "三候选取最小",
              detail: "当前格的答案 = min(上面 + 删, 左边 + 插, 左上 + 换/匹配)。三种操作各来自一个邻居，取最小就是当前格的最优值；只要有一个候选更小，就说明有更短的编辑序列。",
            },
          ],
        },
        {
          id: "mode-ops",
          label: "操作含义：删插改",
          svgMarkup: fig1Mode2Svg(),
          hotspots: [
            {
              id: "hs-delete",
              title: "删除",
              detail: "删掉 word1 的一个字符，word2 指针不动，所以 i 减一、j 不变，对应上面格 dp[i-1][j] 加一，这就是“删除走上”的记忆方法，删除和插入的候选通常对称。",
            },
            {
              id: "hs-insert",
              title: "插入",
              detail: "在结果中补一个 word2 的字符，word1 指针不动，所以 j 减一、i 不变，对应左边格 dp[i][j-1] 加一，插入因此走左，与删除正好镜像。",
            },
            {
              id: "hs-replace",
              title: "替换",
              detail: "把 word1 当前字符改成 word2 当前字符，两个指针同时前移，对应左上格 dp[i-1][j-1] 加一，替换走左上对角线，两个指针同时动。",
            },
            {
              id: "hs-match",
              title: "匹配（cost=0）",
              detail: "若两个字符本来就相同，替换代价为 0，等价于免费对齐，直接继承左上格；这是 DP 中最省的一步，匹配越多编辑距离越小。",
            },
            {
              id: "hs-cost",
              title: "三种操作同权",
              detail: "插入、删除、替换的代价都为 1，所以每格只需比较三个候选；若操作代价不同，就要改成加权转移，本题默认三者同权。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-memo-backtrack",
      title: "递归记忆化与回溯操作",
      instruction: "切换“递归树 / 回溯”两个视角，点击热点查看重复子问题与操作来源，并拖动滑杆比较递归与迭代的空间。",
      caption: "记忆化把重复子树合并；回溯则从终点还原出一串操作。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "朴素递归：重复展开",
        afterLabel: "记忆化/DP：每状态一次",
        sliderLabel: "拖动滑杆对比计算量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"朴素递归\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">朴素递归：同一个 (i,j) 被多条路径重复计算</text><g fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"><circle cx=\"280\" cy=\"140\" r=\"30\"/><circle cx=\"480\" cy=\"140\" r=\"30\"/><circle cx=\"280\" cy=\"240\" r=\"30\"/><circle cx=\"480\" cy=\"240\" r=\"30\"/></g><text x=\"280\" y=\"146\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-primary)\">(1,1)</text><text x=\"480\" y=\"146\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-primary)\">(1,1)</text><text x=\"280\" y=\"246\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-primary)\">(1,1)</text><text x=\"480\" y=\"246\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-primary)\">(1,1)</text><text x=\"380\" y=\"312\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">分支指数增长，长串几乎跑不完</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"记忆化\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">记忆化：每个 (i,j) 只保留一份结果</text><g fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"><circle cx=\"380\" cy=\"160\" r=\"36\"/></g><text x=\"380\" y=\"166\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">(1,1)</text><text x=\"380\" y=\"250\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">查表命中直接返回，不再展开</text></svg>",
      },
      svgModes: [
        {
          id: "mode-tree",
          label: "递归树：重复子问题",
          svgMarkup: fig2Mode1Svg(),
          hotspots: [
            {
              id: "hs-node",
              title: "根子问题 (2,2)",
              detail: "从 (m,n) 出发，每次递归把 i、j 或两者减一，树会迅速展开；根节点的答案就是最终编辑距离，它对应整张 dp 表，也是递归的入口。",
            },
            {
              id: "hs-branches",
              title: "三个分支",
              detail: "删除走向 (i-1,j)，插入走向 (i,j-1)，替换/匹配走向 (i-1,j-1)；每条边代价为 1 或 0，取最小就是当前答案，这与 dp 的三个来源一一对应。",
            },
            {
              id: "hs-redundant",
              title: "重复的 (1,1)",
              detail: "两条不同分支都走到 (1,1)，朴素递归会把它算两遍；子问题规模越小，重复越多，这正是指数复杂度的来源。",
            },
            {
              id: "hs-memo",
              title: "记忆化",
              detail: "第一次算出 (1,1) 就存入缓存，第二次直接返回；总状态数是 (m+1)×(n+1)，复杂度降到 O(mn)，缓存本质上就是二维表，没有缓存就会指数爆炸。",
            },
            {
              id: "hs-base",
              title: "递归边界",
              detail: "(0,j) 返回 j、(i,0) 返回 i：一个串为空时只能不断插入或删除，这是唯一没有分支的情况，递归到它就开始返回，边界值不再展开。",
            },
          ],
        },
        {
          id: "mode-backtrack",
          label: "回溯：还原操作序列",
          svgMarkup: fig2Mode2Svg(),
          hotspots: [
            {
              id: "hs-end",
              title: "从 (m,n) 出发",
              detail: "右下角是最终答案，回溯时从它开始，每步根据 dp 值判断当前字符来自哪种操作，直到 i 或 j 为 0，终点值就是整题答案。",
            },
            {
              id: "hs-diag",
              title: "替换/匹配来源",
              detail: "若 dp[i][j] == dp[i-1][j-1] + cost，说明最后一步是对齐两个字符；cost 为 0 记“匹配”，为 1 记“替换”，回溯时优先检查这一项，如果它不成立，再试上面和左边两项。",
            },
            {
              id: "hs-up",
              title: "删除来源",
              detail: "若 dp[i][j] == dp[i-1][j] + 1，说明最后一步删掉了 word1 的字符；记录删除后 i 减一，删除操作不改变 j，回溯指针只向上移动一行，这样就不会漏掉操作。",
            },
            {
              id: "hs-left",
              title: "插入来源",
              detail: "若 dp[i][j] == dp[i][j-1] + 1，说明最后一步插入了 word2 的字符；记录插入后 j 减一，插入操作不改变 i，回溯指针只向左移动一列，这样就不会漏掉操作。",
            },
            {
              id: "hs-ops",
              title: "反向收集再反转",
              detail: "回溯得到的操作是倒序的，最后反转即为从 word1 到 word2 的操作序列；并列最小时任选一个都合法，序列长度恰好等于编辑距离。",
            },
            {
              id: "hs-tie",
              title: "并列最小时任选一个",
              detail: "多个来源的 dp 值并列最小时，选删除、插入或替换都能得到同样长度的操作序列，只是具体路径不同；回溯时固定一种优先级即可，不会影响最终长度。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-ed",
      title: "二维填表：三来源取最小",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示编辑距离的主解法：先初始化第 0 行第 0 列，再逐格比较两个字符，分别计算删除、插入、替换三个候选并取最小。每帧显示三个来源箭头与公式；与 contrast 场景相比，本场景保留完整二维表。",
      presets: [
        { label: "常规：horse,ros", value: "horse,ros", explanation: "15 个内部格，答案 3，最优操作是替换、删除、删除。" },
        { label: "边界：a,a", value: "a,a", explanation: "1 个内部格，字符相同则答案 0，用来检查 cost=0 分支。" },
        { label: "反直觉：kitten,sitting", value: "kitten,sitting", explanation: "42 个内部格，答案 3；长度差 1 需要插入，其余靠替换。" },
      ],
      inputHint: {
        hint: "输入两个英文单词，用逗号分隔。",
        placeholder: "例如：horse,ros",
        example: "horse,ros",
        limits: "每个单词 1~8 个英文字母且长度乘积不超过 42；空串、含数字或标点、乘积过大、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0072Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: notesFrom(PY_T, [
          ["def min_distance", "函数入口。"],
          ["m, n = len(word1)", "两个串长度。"],
          ["dp = [[0]", "多一行一列的 dp 表。"],
          ["for i in range(m + 1)", "枚举行初始化。"],
          ["dp[i][0] = i", "第 0 列：全部删除。"],
          ["for j in range(n + 1)", "枚举列初始化。"],
          ["dp[0][j] = j", "第 0 行：全部插入。"],
          ["cost = 0 if", "字符相同代价 0，否则 1。"],
          ["dp[i - 1][j] + 1", "删除候选。"],
          ["dp[i][j - 1] + 1", "插入候选。"],
          ["dp[i - 1][j - 1] + cost", "替换或匹配候选。"],
          ["return dp[m][n]", "返回答案。"],
        ]),
        js: notesFrom(JS_T, [
          ["function minDistance", "函数入口。"],
          ["const m = word1.length;", "word1 长度。"],
          ["const n = word2.length;", "word2 长度。"],
          ["const dp = Array.from(", "初始化 dp 表。"],
          ["dp[i][0] = i;", "第 0 列为下标。"],
          ["dp[0][j] = j;", "第 0 行为下标。"],
          ["const cost =", "替换代价。"],
          ["dp[i - 1][j] + 1,", "删除候选。"],
          ["dp[i][j - 1] + 1,", "插入候选。"],
          ["dp[i - 1][j - 1] + cost,", "替换候选。"],
          ["return dp[m][n];", "返回答案。"],
        ]),
      },
      generateSteps: traceSteps,
      invariantText: "不变量：填到 (i,j) 时，上、左、左上三个邻居都已正确，dp[i][j] 是三种操作候选中的最小值。",
      quizPromptCount: 1,
      ariaLabel: "编辑距离二维 DP 动画舞台：当前字符对、删除/插入/替换三来源与公式。",
    },
    {
      id: "scene-contrast-rolling",
      title: "对照：一维滚动与 prev 对角变量",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "只保留一行：dp 长度为 n+1，先初始化为 0..n；逐行扫描时 dp[0]=i，每格暂存 dp[j] 到 temp，按相等/不等更新，再用 prev 保存左上对角线。场景逐帧显示上、左、对角三个来源；与 trace 相比，空间从 O(mn) 降到 O(n)。",
      presets: [
        { label: "常规：horse,ros", value: "horse,ros", explanation: "最终 dp 最后一项为 3，与二维表一致。" },
        { label: "边界：a,a", value: "a,a", explanation: "字符相同，dp[1] 直接继承 prev 0，答案 0。" },
        { label: "反直觉：abcde,edcba", value: "abcde,edcba", explanation: "25 次更新，两个串互为反转，答案 4（保留中间 c，其余替换）。" },
      ],
      inputHint: {
        hint: "输入两个英文单词，与主场景格式一致。",
        placeholder: "例如：horse,ros",
        example: "horse,ros",
        limits: "每个单词 1~8 个字母且乘积不超过 42；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0072Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: notesFrom(PY_C, [
          ["def min_distance_1d", "一维入口。"],
          ["dp = list(range(n + 1))", "初始为 0..n。"],
          ["for i in range(1, len(word1) + 1)", "逐行。"],
          ["prev = dp[0]", "保存对角线旧值。"],
          ["dp[0] = i", "第一列等于行号。"],
          ["for j in range(1, n + 1)", "逐列。"],
          ["temp = dp[j]", "暂存上方的旧值。"],
          ["if word1[i - 1] == word2[j - 1]", "字符比较。"],
          ["dp[j] = prev", "相等继承对角。"],
          ["dp[j] = min(dp[j], dp[j - 1], prev) + 1", "不等三来源加一。"],
          ["prev = temp", "更新对角。"],
          ["return dp[n]", "返回答案。"],
        ]),
        js: notesFrom(JS_C, [
          ["function minDistance1d", "一维入口。"],
          ["const dp = Array.from(", "初始 0..n。"],
          ["for (let i = 1", "行循环。"],
          ["let prev = dp[0];", "对角变量。"],
          ["dp[0] = i;", "第一列。"],
          ["for (let j = 1", "列循环。"],
          ["const temp = dp[j];", "暂存上方旧值。"],
          ["if (word1[i - 1] === word2[j - 1])", "字符比较。"],
          ["dp[j] = prev;", "相等分支。"],
          ["dp[j] = Math.min(dp[j], dp[j - 1], prev) + 1;", "不等分支。"],
          ["prev = temp;", "更新对角。"],
          ["return dp[n];", "返回答案。"],
        ]),
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：处理 (i,j) 前，dp[0..j-1] 是当前行新值，dp[j..n] 是上一行旧值，prev 是 dp[i-1][j-1]。",
      quizPromptCount: 1,
      ariaLabel: "编辑距离一维滚动动画舞台：dp 数组、prev 对角变量与三个来源。",
    },
  ],

  pitfalls: [
    {
      title: "边界忘记初始化",
      badHtml: "<p>错误做法：dp 全 0，直接从 (1,1) 开始。</p>",
      goodHtml: "<p>正确做法：dp[i][0]=i，dp[0][j]=j。</p>",
      badCode: "const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));\n// 直接进入双重循环",
      goodCode: "for (let i = 0; i <= m; i += 1) dp[i][0] = i;\nfor (let j = 0; j <= n; j += 1) dp[0][j] = j;",
      why: "第 0 行第 0 列代表一个串为空，只能全插入或全删除，代价是下标本身；写成 0 会让所有结果偏小。",
    },
    {
      title: "替换候选忘了 cost",
      badHtml: "<p>错误做法：三个候选都加一，或相等时也加一。</p>",
      goodHtml: "<p>正确做法：替换候选加 cost，相等时 cost 为 0。</p>",
      badCode: "dp[i][j] = Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1;",
      goodCode: "const cost = word1[i - 1] === word2[j - 1] ? 0 : 1;\ndp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);",
      why: "删除和插入一定增加一个字符，必须加一；替换在字符相同时不需要操作，加一会把匹配也算成一步。",
    },
    {
      title: "滚动数组忘记 prev 的更新",
      badHtml: "<p>错误做法：dp[0] 改成 i 后仍用旧的 dp[0] 当对角。</p>",
      goodHtml: "<p>正确做法：进 j 循环前 prev=dp[0]，再用 temp 滚动。</p>",
      badCode: "dp[0] = i;\nfor (let j = 1; j <= n; j += 1) dp[j] = Math.min(dp[j], dp[j - 1], dp[0]) + 1;",
      goodCode: "let prev = dp[0];\ndp[0] = i;\nfor (let j = 1; j <= n; j += 1) {\n  const temp = dp[j];\n  dp[j] = Math.min(dp[j], dp[j - 1], prev) + 1;\n  prev = temp;\n}",
      why: "dp[0] 在每行开头已被改成 i，不再是左上对角；只有 prev 保存着旧 dp[j-1]，不更新会把错误的值一路传下去。",
    },
  ],

  interview: [
    {
      question: "如果插入、删除、替换的代价不同，DP 怎么改？",
      answer: "把三个候选分别加上对应代价：dp[i-1][j]+delCost、dp[i][j-1]+insCost、dp[i-1][j-1]+(equal?0:repCost)，其余不变；这就是加权编辑距离。",
      followUp: "这样还能用滚动数组吗？",
    },
    {
      question: "如何输出一条具体的编辑操作序列？",
      answer: "保留完整二维表，从 (m,n) 回溯：若来自左上就记录匹配或替换，来自上记录删除，来自左记录插入；最后反转序列。",
      followUp: "并列最小时如何保证输出稳定？",
    },
    {
      question: "编辑距离与最长公共子序列有什么关系？",
      answer: "只允许插入和删除时，距离 = m+n-2×LCS；允许替换后关系不再直接成立，因为替换可以一次改一个字符，而不必删一个再插一个。",
      followUp: "举一个替换让距离比 LCS 公式更小的例子？",
    },
  ],

  quiz: [
    {
      question: "删除操作对应哪个邻居？",
      options: ["上面 dp[i-1][j]", "左边 dp[i][j-1]", "左上 dp[i-1][j-1]", "当前格自身"],
      answerIndex: 0,
      explanation: "删除 word1 的字符后 i 减一、j 不变，所以是上面格加一。",
    },
    {
      question: "两个字符相同时，替换候选等于？",
      options: ["dp[i-1][j-1] + 1", "dp[i-1][j-1]", "dp[i-1][j] + 1", "0"],
      answerIndex: 1,
      explanation: "cost 为 0，所以替换候选就是左上对角值，相当于免费对齐。",
    },
    {
      question: "dp[0][j] 为什么等于 j？",
      options: ["因为 j 从 0 开始", "空串变成 j 个字符需要 j 次插入", "因为第 0 行不参与计算", "因为替换代价是 j"],
      answerIndex: 1,
      explanation: "一个字符都没有时，只能逐个插入目标字符，共 j 次。",
    },
    {
      question: '"horse" 到 "ros" 的编辑距离是？',
      options: ["2", "3", "4", "5"],
      answerIndex: 1,
      explanation: "替换 h→r、删除 o、删除 e，共 3 步；dp 表右下角也是 3。",
    },
  ],

  relatedProblems: [
    { id: "lc1143", reason: "LCS 同样是双序列前缀 DP，但只有相等/不等两种来源；编辑距离多了一个替换候选，可直接对照。" },
    { id: "lc0064", reason: "最小路径和也在一张二维表上从三个方向合并最优值，可用于对比“取最小”的通用模式。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
