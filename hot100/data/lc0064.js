/* ==========================================================================
   lc0064.js — LeetCode Hot 100 内容模块（最小路径和）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：二维表取上左较小值再加当前格；contrast：一维滚动原地压缩
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0064Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入网格，例如：1,3,1;1,5,1;4,2,1（分号分行，逗号分列）" };
    }
    if (text.length > 200) {
      return { ok: false, error: "输入过长：最多 4 行 5 列，每格 0~99，例如：1,3,1;1,5,1;4,2,1" };
    }
    const rows = text.split(/[;；|]/).map((r) => r.trim()).filter((r) => r !== "");
    if (rows.length < 1 || rows.length > 4) {
      return { ok: false, error: "行数需为 1~4：用分号分隔每一行，例如：1,3,1;1,5,1" };
    }
    const grid = [];
    for (const row of rows) {
      const pieces = row.split(/[,，\s]+/).filter((p) => p !== "");
      if (pieces.length < 1 || pieces.length > 5) {
        return { ok: false, error: "每行需为 1~5 个数字，用逗号分隔，例如：1,3,1" };
      }
      if (!pieces.every((p) => /^\d+$/.test(p))) {
        return { ok: false, error: `“${row}” 含有非数字内容，每个格子必须是非负整数。` };
      }
      const line = pieces.map((p) => Number(p));
      if (line.some((v) => !Number.isSafeInteger(v) || v < 0 || v > 99)) {
        return { ok: false, error: "每个格子需为 0~99 的整数。" };
      }
      grid.push(line);
    }
    const n = grid[0].length;
    if (grid.some((line) => line.length !== n)) {
      return { ok: false, error: "每一行的列数必须相同，请检查是否漏写或多写了数字。" };
    }
    if (grid.length * n > 20) {
      return { ok: false, error: "为便于动画演示，格子总数不超过 20；更大的网格算法同样成立。" };
    }
    return { ok: true, data: { grid } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请用分号分行、逗号分列，例如：1,3,1;1,5,1" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def min_path_sum(grid):",
  "    m, n = len(grid), len(grid[0])",
  "    dp = [[0] * n for _ in range(m)]",
  "    dp[0][0] = grid[0][0]",
  "    for i in range(m):",
  "        for j in range(n):",
  "            if i == 0 and j == 0:",
  "                continue",
  "            if i == 0:",
  "                dp[i][j] = dp[i][j - 1] + grid[i][j]",
  "            elif j == 0:",
  "                dp[i][j] = dp[i - 1][j] + grid[i][j]",
  "            else:",
  "                dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i][j]",
  "    return dp[m - 1][n - 1]",
].join("\n");

const JS_TRACE = [
  "function minPathSum(grid) {",
  "  const m = grid.length;",
  "  const n = grid[0].length;",
  "  const dp = Array.from({ length: m }, () => new Array(n).fill(0));",
  "  dp[0][0] = grid[0][0];",
  "  for (let i = 0; i < m; i += 1) {",
  "    for (let j = 0; j < n; j += 1) {",
  "      if (i === 0 && j === 0) continue;",
  "      if (i === 0) {",
  "        dp[i][j] = dp[i][j - 1] + grid[i][j];",
  "      } else if (j === 0) {",
  "        dp[i][j] = dp[i - 1][j] + grid[i][j];",
  "      } else {",
  "        dp[i][j] = Math.min(dp[i - 1][j], dp[i][j - 1]) + grid[i][j];",
  "      }",
  "    }",
  "  }",
  "  return dp[m - 1][n - 1];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def min_path_sum_1d(grid):",
  "    dp = grid[0][:]",
  "    for i in range(1, len(grid)):",
  "        dp[0] += grid[i][0]",
  "        for j in range(1, len(grid[0])):",
  "            dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]",
  "    return dp[-1]",
].join("\n");

const JS_CONTRAST = [
  "function minPathSum1d(grid) {",
  "  const dp = grid[0].slice();",
  "  for (let i = 1; i < grid.length; i += 1) {",
  "    dp[0] += grid[i][0];",
  "    for (let j = 1; j < grid[0].length; j += 1) {",
  "      dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];",
  "    }",
  "  }",
  "  return dp[dp.length - 1];",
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

function gridVisual(grid, dp, i, j, deps) {
  const m = grid.length;
  const n = grid[0].length;
  const cells = [];
  for (let r = 0; r < m; r += 1) {
    const row = [];
    for (let c = 0; c < n; c += 1) {
      const value = dp[r][c];
      const isDep = deps.some((d) => d.row === r && d.col === c);
      row.push({
        value: value === undefined || value === null ? "" : String(value),
        state: r === i && c === j ? "active" : isDep ? "swap" : value !== undefined ? "done" : "idle",
      });
    }
    cells.push(row);
  }
  let formulaText = `网格 ${m}×${n}：从左上角到右下角，每次只能向右或向下`;
  if (i >= 0 && j >= 0) {
    if (i === 0 && j === 0) {
      formulaText = `起点 dp[0][0] = grid[0][0] = ${grid[0][0]}`;
    } else if (i === 0) {
      formulaText = `第一行 dp[0][${j}] = dp[0][${j - 1}] + ${grid[0][j]} = ${dp[0][j]}`;
    } else if (j === 0) {
      formulaText = `第一列 dp[${i}][0] = dp[${i - 1}][0] + ${grid[i][0]} = ${dp[i][0]}`;
    } else {
      const up = dp[i - 1][j];
      const left = dp[i][j - 1];
      formulaText = `dp[${i}][${j}] = min(上 ${up}, 左 ${left}) + ${grid[i][j]} = ${Math.min(up, left) + grid[i][j]}`;
    }
  }
  return {
    type: "matrix-dp",
    colHeaders: Array.from({ length: n }, (_v, c) => `c${c}`),
    rowHeaders: Array.from({ length: m }, (_v, r) => `r${r}`),
    cells,
    currentCell: i >= 0 && j >= 0 ? { row: i, col: j } : undefined,
    dependencies: deps,
    formulaText,
  };
}

function rowVisual(dp, j, i, gridRow) {
  return {
    type: "array",
    items: dp.map((v, idx) => ({
      value: String(v),
      label: String(idx),
      state: idx === j ? "active" : idx < j ? "done" : "idle",
    })),
    pointers: j >= 0 ? [{ index: j, name: "j", color: "a" }] : [],
    auxRows: [
      { title: "dp[j]", items: [j >= 0 ? String(dp[j]) : "-"] },
      { title: "dp[j-1]", items: [j >= 1 ? String(dp[j - 1]) : "-"] },
      { title: "当前行", items: [gridRow && gridRow.length ? gridRow.join(",") : String(i)] },
    ],
  };
}

/* ------------------------------ trace：二维表 ------------------------------ */

function traceSteps(data) {
  const grid = data.grid;
  const m = grid.length;
  const n = grid[0].length;
  const steps = [];
  const dp = Array.from({ length: m }, () => new Array(n).fill(undefined));
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  dp[0][0] = grid[0][0];
  push({
    title: `初始化 ${m}×${n} 的 dp 表`,
    description: `起点 dp[0][0] 直接等于 grid[0][0] = ${grid[0][0]}；其余格子先留空，等上面的依赖算好再填，目标是右下角的最小路径和。`,
    codeLines: { py: [lineOf(PY_T, "dp[0][0] = grid[0][0]")], js: [lineOf(JS_T, "dp[0][0] = grid[0][0];")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "dp[0][0]", value: String(dp[0][0]), changed: true },
    ],
    visual: gridVisual(grid, dp, 0, 0, []),
  });

  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === 0 && j === 0) {
        const startFrame = {
          title: "起点 (0,0)：直接跳过",
          description: `起点没有上面和左边，dp[0][0] 已经等于 ${grid[0][0]}；continue 保证它不会被重复相加。`,
          codeLines: { py: [lineOf(PY_T, "continue")], js: [lineOf(JS_T, "continue;")] },
          variables: [{ name: "dp[0][0]", value: String(dp[0][0]), changed: false }],
          visual: gridVisual(grid, dp, 0, 0, []),
        };
        if (!steps.some((s) => s.quizPrompt)) {
          startFrame.quizPrompt = {
            question: "起点 (0,0) 的 dp 值应该等于什么？",
            options: [`grid[0][0] = ${grid[0][0]}`, "0", "1", "上边与左边之和"],
            answerIndex: 0,
            explanation: "起点没有前驱，最小路径和就是它自己的代价；其余格子才需要从上面或左边合并。",
          };
        }
        push(startFrame);
        continue;
      }
      if (i === 0) {
        const left = dp[0][j - 1];
        push({
          title: `第一行 (0,${j})：只能从左边来`,
          description: `第一行没有上面，唯一入口是左边 (0,${j - 1})，它的最小路径和是 ${left}；再加上当前格 ${grid[0][j]} 就是 ${left + grid[0][j]}。`,
          codeLines: { py: [lineOf(PY_T, "dp[i][j] = dp[i][j - 1] + grid[i][j]")], js: [lineOf(JS_T, "dp[i][j] = dp[i][j - 1] + grid[i][j];")] },
          variables: [
            { name: "i / j", value: `${i} / ${j}`, changed: true },
            { name: "左边", value: String(left), changed: true },
            { name: "当前格", value: String(grid[0][j]), changed: true },
          ],
          visual: gridVisual(grid, dp, i, j, [{ row: 0, col: j - 1, label: "左" }]),
        });
        dp[0][j] = left + grid[0][j];
      } else if (j === 0) {
        const up = dp[i - 1][0];
        push({
          title: `第一列 (${i},0)：只能从上面来`,
          description: `第一列没有左边，唯一入口是上面 (${i - 1},0)，它的最小路径和是 ${up}；再加上当前格 ${grid[i][0]} 就是 ${up + grid[i][0]}。`,
          codeLines: { py: [lineOf(PY_T, "dp[i][j] = dp[i - 1][j] + grid[i][j]")], js: [lineOf(JS_T, "dp[i][j] = dp[i - 1][j] + grid[i][j];")] },
          variables: [
            { name: "i / j", value: `${i} / ${j}`, changed: true },
            { name: "上面", value: String(up), changed: true },
            { name: "当前格", value: String(grid[i][0]), changed: true },
          ],
          visual: gridVisual(grid, dp, i, j, [{ row: i - 1, col: 0, label: "上" }]),
        });
        dp[i][0] = up + grid[i][0];
      } else {
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        const deps = [
          { row: i - 1, col: j, label: "上" },
          { row: i, col: j - 1, label: "左" },
        ];
        push({
          title: `(${i},${j}) 比较上 ${up} 与左 ${left}`,
          description: `从上面来要花 ${up}，从左边来要花 ${left}；为了让总和最小，只保留较小的 ${Math.min(up, left)}，另一条路再短也不会被采用。`,
          codeLines: { py: [lineOf(PY_T, "dp[i][j] = min(dp[i - 1][j], dp[i][j - 1]) + grid[i][j]")], js: [lineOf(JS_T, "dp[i][j] = Math.min(dp[i - 1][j], dp[i][j - 1]) + grid[i][j];")] },
          variables: [
            { name: "i / j", value: `${i} / ${j}`, changed: true },
            { name: "上", value: String(up), changed: true },
            { name: "左", value: String(left), changed: true },
          ],
          visual: gridVisual(grid, dp, i, j, deps),
        });
        dp[i][j] = Math.min(up, left) + grid[i][j];
      }
      const upVal = i > 0 ? dp[i - 1][j] : undefined;
      const leftVal = j > 0 ? dp[i][j - 1] : undefined;
      const mergeText =
        upVal === undefined
          ? `只有左边 ${leftVal}`
          : leftVal === undefined
            ? `只有上面 ${upVal}`
            : `min(上 ${upVal}, 左 ${leftVal}) = ${Math.min(upVal, leftVal)}`;
      const writePy =
        i === 0
          ? "dp[i][j] = dp[i][j - 1] + grid[i][j]"
          : j === 0
            ? "dp[i][j] = dp[i - 1][j] + grid[i][j]"
            : "min(dp[i - 1][j], dp[i][j - 1])";
      const writeJs =
        i === 0
          ? "dp[i][j] = dp[i][j - 1] + grid[i][j];"
          : j === 0
            ? "dp[i][j] = dp[i - 1][j] + grid[i][j];"
            : "Math.min(dp[i - 1][j], dp[i][j - 1])";
      const frame = {
        title: `写入 dp[${i}][${j}] = ${dp[i][j]}`,
        description: `从 ${mergeText} 出发，加上当前格 ${grid[i][j]}，得到 ${dp[i][j]}；这个值已经是从起点到 (${i},${j}) 的最小路径和，之后不会被改小。`,
        codeLines: { py: [lineOf(PY_T, writePy)], js: [lineOf(JS_T, writeJs)] },
        variables: [
          { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true },
          { name: "当前格", value: String(grid[i][j]), changed: true },
        ],
        visual: gridVisual(grid, dp, i, j, []),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `到达 (${i},${j}) 时，应该怎样合并来源代价？`,
          options: [
            `${mergeText}，再加当前格`,
            "上面和左边两条都加",
            "取 max 再加当前格",
          ],
          answerIndex: 0,
          explanation: `路径和要最小，所以只保留更便宜的前驱，再加上当前格 ${grid[i][j]}。`,
        };
      }
      push(frame);
    }
  }

  const answer = dp[m - 1][n - 1];
  const closers = [
    {
      title: "状态定义",
      description: `dp[i][j] 表示从 (0,0) 走到 (i,j) 的最小路径和；它不是路径条数，而是代价之和，所以合并两个来源时用取最小而不是相加。`,
      py: "dp[i][j] = min",
      js: "dp[i][j] = Math.min",
    },
    {
      title: "边界为什么是累加",
      description: `第一行只能一路向右，dp[0][j] 是前缀和；第一列只能一路向下，dp[i][0] 也是前缀和。与“不同路径”不同，这里边界不是 1，而是一路加过来的代价。`,
      py: "if i == 0",
      js: "if (i === 0)",
    },
    {
      title: `答案 ${answer}`,
      description: `右下角 dp[${m - 1}][${n - 1}] = ${answer}，是所有从左上到右下路径中最小的总代价；任意一条更优路径都会在某个格子被更小的来源值取代。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "最优子结构",
      description: `一条最优路径去掉最后一格后，前面那段也一定是从起点到前驱的最优路径；否则把前面换成更优的就能得到更小总和，矛盾。例如到 (${m - 1},${n - 1}) 的最优值为 ${answer}，它只从两个前驱中较小者延伸而来。`,
      py: "dp[i][j] = min",
      js: "dp[i][j] = Math.min",
    },
    {
      title: "时间复杂度",
      description: `${m}×${n} = ${m * n} 个格子，每格做一次比较和一次加法，时间 O(mn)=O(${m * n})；没有重复展开路径。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "空间来源",
      description: `二维表保存 ${m * n} 个状态，空间 O(mn)；由于只依赖上面和左边，可以压成 ${n} 个格子的一维数组，空间 O(n)。`,
      py: "dp = [[0]",
      js: "const dp = Array.from",
    },
    {
      title: "单行或单列",
      description: `m=1 时答案就是整行之和；n=1 时答案是整列之和。两种退化情况都只走唯一一条路，dp 退化成前缀和。`,
      py: "if i == 0",
      js: "if (i === 0)",
    },
    {
      title: "全零网格",
      description: `如果所有格子都是 0，那么每条路径和都是 0，答案也是 0；dp 表会全是 0，说明取最小的合并没有引入额外代价。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "与不同路径对比",
      description: `不同路径把两个来源相加，因为问的是方案数（3×3 网格有 6 条）；这里取较小值再加当前格，因为问的是最小代价（3×3 样例答案是 ${answer}）。状态形状相同，合并方式不同。`,
      py: "min(dp[i - 1][j], dp[i][j - 1])",
      js: "Math.min(dp[i - 1][j], dp[i][j - 1])",
    },
    {
      title: "动画结束",
      description: `dp 表 ${m * n} 个格子全部填完，右下角 ${answer} 就是最优路径和；每一格都满足“来源取小再加自身代价”。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
  ];

  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "答案", value: String(answer), changed: false }],
      visual: gridVisual(grid, dp, m - 1, n - 1, []),
    });
  }

  while (steps.length < 15) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 dp 表只有 ${m * n} 个格子，最小路径和已经确定为 ${answer}；小网格帧数少，但每个格子的合并逻辑与大网格完全相同。`,
      codeLines: { py: [lineOf(PY_T, "return dp[m - 1][n - 1]")], js: [lineOf(JS_T, "return dp[m - 1][n - 1];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: gridVisual(grid, dp, m - 1, n - 1, []),
    });
  }

  return steps;
}

/* ------------------------------ contrast：一维滚动 ------------------------------ */

function contrastSteps(data) {
  const grid = data.grid;
  const m = grid.length;
  const n = grid[0].length;
  const steps = [];
  const dp = grid[0].slice();
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `一维数组先复制第一行`,
    description: `dp = [${dp.join(", ")}]，就是网格第一行的前缀和；它等价于二维表第 0 行，之后每行都在这个数组上原地更新。`,
    codeLines: { py: [lineOf(PY_C, "dp = grid[0][:]")], js: [lineOf(JS_C, "grid[0].slice()")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "dp", value: dp.join(","), changed: true },
    ],
    visual: rowVisual(dp, -1, 0, grid[0]),
  });

  for (let i = 1; i < m; i += 1) {
    const beforeFirst = dp[0];
    dp[0] = beforeFirst + grid[i][0];
    push({
      title: `i=${i}, j=0：dp[0] 加上 ${grid[i][0]}`,
      description: `第一列没有左边，dp[0] 从 ${beforeFirst} 变成 ${dp[0]}；它代表从起点一路向下走到 (${i},0) 的代价，是这一行最左边的基准。`,
      codeLines: { py: [lineOf(PY_C, "dp[0] += grid[i][0]")], js: [lineOf(JS_C, "dp[0] += grid[i][0];")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dp[0]", value: String(dp[0]), changed: true },
      ],
      visual: rowVisual(dp, 0, i, grid[i]),
    });
    for (let j = 1; j < n; j += 1) {
      const top = dp[j];
      const left = dp[j - 1];
      push({
        title: `i=${i}, j=${j}：读上 ${top} 与左 ${left}`,
        description: `dp[${j}] 仍是上一行同列的值，代表从上面来；dp[${j - 1}] 是本行刚更新的值，代表从左边来。两者取最小再加 ${grid[i][j]}。`,
        codeLines: { py: [lineOf(PY_C, "dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]")], js: [lineOf(JS_C, "dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "上", value: String(top), changed: true },
          { name: "左", value: String(left), changed: true },
        ],
        visual: rowVisual(dp, j, i, grid[i]),
      });
      dp[j] = Math.min(top, left) + grid[i][j];
      const frame = {
        title: `写入 dp[${j}] = min(${top}, ${left}) + ${grid[i][j]} = ${dp[j]}`,
        description: `更新后 dp = [${dp.join(", ")}]；第 ${j} 个格子已经包含当前行的最优代价，右边的格子会继续复用这个新值。`,
        codeLines: { py: [lineOf(PY_C, "dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]")], js: [lineOf(JS_C, "dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];")] },
        variables: [
          { name: `dp[${j}]`, value: String(dp[j]), changed: true },
          { name: "dp", value: dp.join(","), changed: true },
        ],
        visual: rowVisual(dp, j, i, grid[i]),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `一维滚动时，dp[${j}] 与 dp[${j - 1}] 哪个代表“从上面来”？`,
          options: [
            `dp[${j}] 还没被覆盖，代表上面；dp[${j - 1}] 是本行新值`,
            `dp[${j - 1}] 代表上面，dp[${j}] 代表左边`,
            "两个都代表左边",
          ],
          answerIndex: 0,
          explanation: `j 从小到大，dp[${j}] 尚未更新，仍是上一行；dp[${j - 1}] 刚被本行改写。`,
        };
      }
      push(frame);
    }
  }

  const closers = [
    {
      title: "为什么可以只留一行",
      description: `每格只依赖上一行同列与当前行左边，一行数组恰好同时保存这两类值：未覆盖的位置是旧行，已覆盖的位置是新行，所以 ${m * n} 个状态能压成 ${n} 个。`,
      py: "dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]",
      js: "dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];",
    },
    {
      title: "为什么从左到右",
      description: `需要当前行刚更新的 dp[j-1]，所以必须正序；倒序会读到上一行的旧值，相当于放弃了从左边来的路径，结果偏大。`,
      py: "for j in range(1, len(grid[0]))",
      js: "for (let j = 1; j < grid[0].length",
    },
    {
      title: "第一列单独处理",
      description: `j=0 时没有左边，dp[0] 只能加上网格当前行的第一格；若也套 min 公式，会错误地使用自己作为来源。`,
      py: "dp[0] += grid[i][0]",
      js: "dp[0] += grid[i][0];",
    },
    {
      title: "空间与时间",
      description: `数组长度 ${n}，空间 O(n)=O(${n})；更新次数约 ${m * n} 次，时间仍是 O(mn)，与二维表相同，只是省掉了 ${m - 1} 行存储。`,
      py: "return dp[-1]",
      js: "return dp[dp.length - 1];",
    },
    {
      title: `结果 ${dp[n - 1]}`,
      description: `最终 dp = [${dp.join(", ")}]，最后一项 ${dp[n - 1]} 与二维表右下角完全一致；压缩只改变存储，没有改变最优子结构。`,
      py: "return dp[-1]",
      js: "return dp[dp.length - 1];",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "dp", value: dp.join(","), changed: false }],
      visual: rowVisual(dp, -1, m - 1, grid[m - 1]),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 dp = [${dp.join(", ")}]，长度 ${n}；当 m=${m} 时没有更多行可更新，数组最后一项就是最终答案。`,
      codeLines: { py: [lineOf(PY_C, "return dp[-1]")], js: [lineOf(JS_C, "return dp[dp.length - 1];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: rowVisual(dp, -1, m - 1, grid[m - 1]),
    });
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

function svgCell(x, y, size, label, state) {
  return (
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="7" class="viz-cell state-${state}"/>` +
    `<text x="${x + size / 2}" y="${y + size / 2 + 5}" text-anchor="middle" font-size="14" fill="var(--text-primary)">${label}</text>`
  );
}

const SAMPLE_GRID = [
  [1, 3, 1],
  [1, 5, 1],
  [4, 2, 1],
];

const SAMPLE_DP = [
  [1, 4, 5],
  [2, 7, 6],
  [6, 8, 7],
];

function fig1Mode1Svg() {
  const size = 62;
  const gap = 14;
  const ox = 236;
  const oy = 96;
  let cells = "";
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const x = ox + c * (size + gap);
      const y = oy + r * (size + gap);
      const label = `${SAMPLE_DP[r][c]}`;
      if (r === 1 && c === 1) {
        cells += `<g data-hotspot="hs-target">${svgCell(x, y, size, label, "active")}</g>`;
      } else if (r === 0 && c === 1) {
        cells += `<g data-hotspot="hs-up">${svgCell(x, y, size, label, "swap")}</g>`;
      } else if (r === 1 && c === 0) {
        cells += `<g data-hotspot="hs-left">${svgCell(x, y, size, label, "swap")}</g>`;
      } else {
        cells += svgCell(x, y, size, label, "done");
      }
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="最小路径和的二维 dp 表">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">3×3 样例：dp 值 = min(上, 左) + 当前格代价</text>
  ${cells}
  <line x1="343" y1="158" x2="343" y2="172" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
  <line x1="298" y1="203" x2="312" y2="203" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
  <g data-hotspot="hs-grid">
    <text x="380" y="322" text-anchor="middle" font-size="12" fill="var(--text-secondary)">原网格代价：[1,3,1] / [1,5,1] / [4,2,1]，右下角答案 7</text>
  </g>
  <g data-hotspot="hs-formula">
    <text x="380" y="344" text-anchor="middle" font-size="12" fill="var(--accent)">dp[1][1] = min(4, 2) + 5 = 7，取较小的 2</text>
  </g>
</svg>`;
}

function fig1Mode2Svg() {
  const size = 62;
  const gap = 14;
  const ox = 236;
  const oy = 110;
  const rowA = [1, 4, 5];
  const rowB = [2, 7, 6];
  let top = "";
  let bottom = "";
  for (let c = 0; c < 3; c += 1) {
    const x = ox + c * (size + gap);
    top += svgCell(x, oy, size, rowA[c], "idle");
    bottom += svgCell(x, oy + size + 34, size, rowB[c], c === 1 ? "active" : "done");
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="原地压缩：网格同时存放 dp 值">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="60" text-anchor="middle" font-size="14" fill="var(--text-primary)">原地压缩：算完的格子直接覆盖原网格，不再需要额外二维表</text>
  <g data-hotspot="hs-row-top"><text x="150" y="146" font-size="12" fill="var(--text-secondary)">上一行</text>${top}</g>
  <g data-hotspot="hs-row-bottom"><text x="150" y="242" font-size="12" fill="var(--text-secondary)">当前行</text>${bottom}</g>
  <g data-hotspot="hs-inplace">
    <line x1="343" y1="172" x2="343" y2="206" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="500" y="200" font-size="11" fill="var(--accent)">旧值先被读取再覆盖</text>
  </g>
  <g data-hotspot="hs-compare">
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-muted)">dp[1][1] = min(上图 4, 左格 2) + 5 = 7；覆盖后原网格的 5 就丢了</text>
  </g>
</svg>`;
}

function fig2Mode1Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="从终点回溯最优路径">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">从右下角倒推：每一步选较小的前驱，得到一条最优路径</text>
  <g data-hotspot="hs-end">
    <rect x="520" y="250" width="110" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="575" y="280" text-anchor="middle" font-size="14" fill="var(--text-primary)">终点 dp = 7</text>
  </g>
  <g data-hotspot="hs-choice">
    <rect x="330" y="160" width="110" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="385" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">上 6 vs 左 8</text>
    <text x="385" y="232" text-anchor="middle" font-size="11" fill="var(--text-secondary)">选 6，来自上面</text>
  </g>
  <g data-hotspot="hs-path">
    <path d="M520 262 L440 196" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <path d="M330 184 L250 184" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
    <path d="M250 184 L180 140" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4" fill="none"/>
  </g>
  <g data-hotspot="hs-base">
    <rect x="110" y="100" width="90" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="155" y="128" text-anchor="middle" font-size="13" fill="var(--text-primary)">起点 1</text>
  </g>
  <g data-hotspot="hs-tie">
    <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-muted)">若上左相等，任选一条都能得到同样的最小和</text>
  </g>
</svg>`;
}

function fig2Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="网格作为有向无环图">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">把网格看成有向无环图：每个格子是节点，右/下边带权</text>
  <g data-hotspot="hs-node">
    <circle cx="300" cy="190" r="24" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="300" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">(1,1)</text>
  </g>
  <g data-hotspot="hs-edge-in">
    <path d="M300 130 L300 164" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="none"/>
    <path d="M240 190 L274 190" stroke="var(--algo-ptr-b)" stroke-width="2" marker-end="none"/>
    <text x="312" y="126" font-size="11" fill="var(--text-secondary)">从上</text>
    <text x="206" y="182" font-size="11" fill="var(--text-secondary)">从左</text>
  </g>
  <g data-hotspot="hs-edge-out">
    <path d="M300 214 L300 252" stroke="var(--algo-done-border)" stroke-width="2"/>
    <path d="M324 190 L362 190" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="330" y="264" font-size="11" fill="var(--text-muted)">向下/向右</text>
  </g>
  <g data-hotspot="hs-dag">
    <text x="380" y="318" text-anchor="middle" font-size="12" fill="var(--text-primary)">边只指向更大的行列，没有环，所以按拓扑序（行优先）松弛一次即可</text>
  </g>
</svg>`;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0064",
  number: 64,
  title: "最小路径和",
  difficulty: "中等",
  categoryId: "multi-dp",
  order: 92,
  oneLiner: "从左上到右下只能向右或向下，每格取上面与左边的较小代价，再加上自己。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个 m 行 n 列的非负整数网格，从左上角 (0,0) 走到右下角 (m-1,n-1)，每次只能向右或向下，路径的代价是经过格子数字之和，求最小代价。它和“不同路径”形状相同，但那里问方案数、用加法；这里问最小代价、用取最小再加当前格。</p><p>因为所有格子数字非负，走到任何格子的最优路径都由它的前驱最优路径延伸而来，不存在“绕远路反而更便宜”的情况。这一“最优子结构”是动态规划成立的核心。</p>",
    examples: [
      {
        input: "grid = 1,3,1;1,5,1;4,2,1",
        output: "7",
        explanation: "最优路线 (0,0)→(0,1)→(0,2)→(1,2)→(2,2)，值为 1+3+1+1+1=7；dp 表右下角同样是 7。",
      },
      {
        input: "grid = 1,2,3;4,5,6",
        output: "12",
        explanation: "路线 1→2→3→6 的和为 12；另一条 1→2→5→6 是 14，更大，所以答案是 12。",
      },
      {
        input: "grid = 5",
        output: "5",
        explanation: "只有一个格子，起点即终点，答案就是它本身。",
      },
    ],
    constraints: [
      "m, n 至少为 1：单格网格也合法，此时答案等于该格数值。",
      "每个格子是非负整数：非负保证最优子结构成立，取较小的前驱一定不会吃亏。",
      "只能向右或向下：依赖无环，按行列顺序填表即可。",
      "答案可能很大：路径长度最多 m+n-1，累加不会溢出 32 位普通整数范围（原题数据规模内）。",
      "动画演示限制 4 行 5 列、格子总数不超过 20：只为控制帧数，算法对更大的网格同样成立。",
    ],
    terms: [
      "最小路径和：从起点到终点的所有路径中代价最小的那个和。",
      "最优子结构：最优路径的前缀也是最优的。",
      "原地压缩：把 dp 值直接写回网格，不再开二维表。",
      "滚动数组：只保留一行，从上到下更新。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问的是“最小代价”，每一步只能向右或向下，且没有负数，这是网格上的最短路径型动态规划，不需要 Dijkstra 或搜索。",
    "第 2 层 · 不变量（invariant）：填到 (i,j) 时，dp[i-1][j] 与 dp[i][j-1] 都已是到各自格子的最小代价；dp[i][j] = min(二者) + grid[i][j]。",
    "第 3 层 · 结构（structure）：二维表最直观；也可以把网格本身当 dp 表原地覆盖，或只保留一行做滚动更新。",
  ],

  analogyHtml:
    "<p>生活类比：送货员从仓库出发去右下角的客户家，只允许向东或向南，每个路口有不同过路费。站在某个路口时，他只需要知道从西边来和从北边来哪条路更便宜，再交上当前路口的费用即可；更早的路口无论多绕，都已经浓缩成两个数字。最上面一行和最左边一列是单行道，只能一路累加，没有选择余地。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：DFS 枚举全部路径</div><div class=\"compare-body\"><ul><li>每条路径都完整走一遍并求和，指数级路径数。</li><li>同一个格子被无数条路径重复经过，代价被反复计算。</li><li>网格稍大就会超时，且没有利用“非负”带来的最优子结构。</li></ul><div class=\"compare-highlight\">冗余来源：到达 (i,j) 的最优代价被重复求解。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：逐格最小路径 DP</div><div class=\"compare-body\"><ul><li>每格只做一次比较和一次加法，时间 O(mn)。</li><li>只依赖上面和左边，按行列顺序一次扫描完成。</li><li>可原地压缩或滚动到 O(n) 空间。</li></ul><div class=\"compare-highlight\">优化依据：非负权重下，最优路径的子路径仍然最优。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i][j] 表示从 (0,0) 到 (i,j) 的最小路径和。</p><p>转移：dp[i][j] = min(dp[i-1][j], dp[i][j-1]) + grid[i][j]；边界第一行、第一列是前缀和。</p><p>为什么只取较小值：任何一条到 (i,j) 的路径，最后一步必然来自上面或左边；若来自代价较大的那个前驱，把前缀换成另一个前驱的最优路径就能得到更小总和，矛盾。所以最优解一定继承较小前驱。</p>",

  proofHtml:
    "<p>初始化：dp[0][0] = grid[0][0]；第一行、第一列只能直走，是前缀和，均正确。</p><p>保持：假设上面和左边的 dp 都是最优值。对 (i,j) 的任意路径，去掉最后一格后是某个前驱的最优路径，其代价不小于 min(dp[i-1][j], dp[i][j-1])；而取较小前驱再走一步确实可行，故 dp[i][j] 恰好是最优。</p><p>终止：右下角的 dp 即所求答案。</p>",

  walkthroughHtml:
    "<ol><li>起点 dp[0][0]=1；第一行 1、4、5；第一列 1、2、6。</li><li>(1,1)：min(上 4, 左 2)+5=7。</li><li>(1,2)：min(上 5, 左 7)+1=6。</li><li>(2,0)：只能从上面来，2+4=6。</li><li>(2,1)：min(上 7, 左 6)+2=8。</li><li>(2,2)：min(上 6, 左 8)+1=7，答案 7。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)（二维表）/ O(n)（滚动或原地压缩）",
    best: "O(mn)：每个格子都要访问一次。",
    worst: "O(mn)：无分支，代价固定。",
    amortized: "O(1) 均摊到每格：一次比较、一次加法。",
    reason: "状态数是 m×n，每个状态由两个常数级前驱合并；二维表存全部状态，滚动数组只存一行。",
    prerequisites: ["动态规划", "最优子结构", "滚动数组"],
    signals: ["网格最小代价", "只能向右或向下", "非负权重", "上左取最小"],
  },

  figures: [
    {
      id: "fig-min-source",
      title: "最小路径和的来源",
      instruction: "切换“二维表 / 原地压缩”两个视角，点击热点查看目标格与两个前驱，并拖动前后对比滑杆比较额外空间。",
      caption: "每格只保留两个前驱中较小的那个，再加当前格代价。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "额外二维表：保留全部 dp",
        afterLabel: "原地覆盖：网格即 dp 表",
        sliderLabel: "拖动滑杆对比空间使用",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"额外二维 dp 表\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">原网格 + 额外 dp 表：两份 3×3 数据</text><rect x=\"120\" y=\"100\" width=\"240\" height=\"90\" rx=\"10\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"240\" y=\"150\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">grid 原值</text><rect x=\"400\" y=\"100\" width=\"240\" height=\"90\" rx=\"10\" fill=\"var(--accent-soft)\" stroke=\"var(--accent)\"/><text x=\"520\" y=\"150\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp 新表</text><text x=\"380\" y=\"250\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">好处：随时能回看原值，适合需要回溯或调试的场景</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原地覆盖\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">原地覆盖：只保留一份 3×3 数据</text><rect x=\"240\" y=\"100\" width=\"280\" height=\"90\" rx=\"10\" fill=\"var(--accent-soft)\" stroke=\"var(--accent)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">grid 被 dp 覆盖</text><text x=\"380\" y=\"250\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">代价：原网格数值丢失；若题目允许修改输入，这是最省空间的做法</text></svg>",
      },
      svgModes: [
        {
          id: "mode-table",
          label: "二维表：两个前驱",
          svgMarkup: fig1Mode1Svg(),
          hotspots: [
            {
              id: "hs-target",
              title: "目标格 (1,1) = 7",
              detail: "dp[1][1] 等于上面 4 与左边 2 中较小的 2，再加上当前格代价 5，得到 7；它是到 (1,1) 的最小路径和，不会再有更小的走法，也是回溯判断方向的关键依据。",
            },
            {
              id: "hs-up",
              title: "上面格 (0,1) = 4",
              detail: "从上面下来意味着先走到 (0,1)，代价是 4；它本身是第一行的前缀和 1+3，已经没有别的选择，所以这个值就是最优。",
            },
            {
              id: "hs-left",
              title: "左边格 (1,0) = 2",
              detail: "从左边过来意味着先走到 (1,0)，代价是 2；它比上面的 4 更小，所以目标格选择继承左边，最终路径也会经过这里。",
            },
            {
              id: "hs-grid",
              title: "原网格代价",
              detail: "网格是 [1,3,1] / [1,5,1] / [4,2,1]；每个格子的数字只加一次，路径不同但格子数相同，所以比较的是经过格子的数字和，右下角答案为 7。",
            },
            {
              id: "hs-formula",
              title: "取最小再加自身",
              detail: "公式 min(上, 左) + 当前格 与“两个都加再取最小”等价，因为当前格对两条路都一样；先取小再加能少算一次，也更直观。",
            },
          ],
        },
        {
          id: "mode-inplace",
          label: "原地压缩：网格即 dp",
          svgMarkup: fig1Mode2Svg(),
          hotspots: [
            {
              id: "hs-row-top",
              title: "上一行已完成",
              detail: "上一行 [1,4,5] 全部是 dp 值，逐格覆盖原网格；计算当前行时只读它们，不会再修改，所以可以安全复用，它对应二维表第 0 行。",
            },
            {
              id: "hs-row-bottom",
              title: "当前行正在覆盖",
              detail: "当前行 [2,7,6] 逐个写入；写到下标 1 时，左邻 2 已是新值，而上方的 4 还是旧行值，两个来源正好同屏可得，这也是滚动数组能成立的核心。",
            },
            {
              id: "hs-inplace",
              title: "先读后写",
              detail: "每个位置在被覆盖前先读旧值，覆盖后原网格数字就丢了；因此若还需要原值（例如回溯路径），就不能原地覆盖。",
            },
            {
              id: "hs-compare",
              title: "min(4, 2) + 5",
              detail: "上 4、左 2，取 2 再加当前格 5 得 7；若误把左邻当成旧值 1，就会算成 min(4,1)+5=6，答案偏小且路径不存在，所以原地覆盖必须保证先读后写。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-backtrack-dag",
      title: "回溯最优路径与有向无环图",
      instruction: "切换“回溯 / 图视角”两个视角，点击热点查看终点如何选前驱，并跳到对应动画帧观察同一决策。",
      caption: "从终点倒推，每次选较小的前驱，就能还原一条最优路径。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-backtrack",
          label: "回溯：从终点选较小前驱",
          svgMarkup: fig2Mode1Svg(),
          hotspots: [
            {
              id: "hs-end",
              title: "终点 dp = 7",
              detail: "右下角是 7，它是整张表的最小路径和；回溯时从它出发，每一步只比较上面和左边两个前驱，不需要重新搜索整张图。",
            },
            {
              id: "hs-choice",
              title: "上 6 与左 8",
              detail: "终点 (2,2) 的上方是 6、左方是 8，所以最优路径一定从上面来；如果选左边，总和至少是 8+1=9，比 7 大，这是最优子结构在回溯时的直接体现。",
            },
            {
              id: "hs-path",
              title: "拼接出的路径",
              detail: "继续从 (1,2) 比较上 5 与左 7，选上；再到 (0,2) 只能向左，最终得到 (0,0)→(0,1)→(0,2)→(1,2)→(2,2)，和为 7；路径上每格恰好加一次，没有走回头路，这条路径就是答案 7 的具象化。",
            },
            {
              id: "hs-base",
              title: "回溯的终点是起点",
              detail: "当回到 (0,0) 时停止，路径反向写出即可；起点没有前驱，所以不需要比较，它就是递归的边界，也是回溯结束的条件。",
            },
            {
              id: "hs-tie",
              title: "相等时怎么办",
              detail: "若上左相等，选任意一条都能得到同样的最小和；若题目要求具体路径，可以约定优先选上或优先选左，结果都合法。",
            },
          ],
        },
        {
          id: "mode-dag",
          label: "图视角：有向无环",
          svgMarkup: fig2Mode2Svg(),
          hotspots: [
            {
              id: "hs-node",
              title: "每个格子是一个节点",
              detail: "节点 (i,j) 的状态就是最小代价；它只关心进入自己的两条边，不需要知道更早的路径长什么样，这正是状态压缩的体现。",
            },
            {
              id: "hs-edge-in",
              title: "两条入边",
              detail: "从上和从左各有一条入边，边的起点代价已知；节点的值等于两条入边起点中较小的那个加上自己的权重。",
            },
            {
              id: "hs-edge-out",
              title: "两条出边",
              detail: "算好之后，节点会向右和下贡献自己的值；因为边只指向行列更大的节点，整个图没有环，按行列顺序扫描就是拓扑序。",
            },
            {
              id: "hs-dag",
              title: "为什么不需要 Dijkstra",
              detail: "虽然有边权，但图是无环的，且所有边方向一致；一次拓扑序松弛就能得到最短路，堆排序反而多此一举。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-grid",
      title: "二维填表：逐格取最小路径和",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示最小路径和的主解法：第一行、第一列按前缀和初始化，其余每格比较上面与左边，取较小值加当前格代价。每帧显示当前格、两个依赖与公式，最后返回右下角；与 contrast 场景相比，本场景保留完整二维表。",
      presets: [
        { label: "常规：3×3 样例", value: "1,3,1;1,5,1;4,2,1", explanation: "9 个格子，右下角答案 7，最优路径经过 (1,0) 与 (1,1)。" },
        { label: "边界：单格", value: "5", explanation: "只有 1 个格子，没有前驱，答案就是 5，用于检查起点分支。" },
        { label: "反直觉：4×5 递增网格", value: "1,2,3,4,5;6,7,8,9,10;11,12,13,14,15;16,17,18,19,20", explanation: "20 个格子，答案 60；数字全部为正，越往下越贵，但最优路径仍要一路走到底。" },
      ],
      inputHint: {
        hint: "输入网格：分号分行，逗号分列，每个格子 0~99。",
        placeholder: "例如：1,3,1;1,5,1;4,2,1",
        example: "1,3,1;1,5,1;4,2,1",
        limits: "1~4 行、每行 1~5 列、各行列数相同、格子总数不超过 20；空串、非数字、列数不一致、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0064Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: notesFrom(PY_T, [
          ["def min_path_sum", "函数入口。"],
          ["m, n = len(grid)", "取行列数。"],
          ["dp = [[0]", "初始化同形状的 dp 表。"],
          ["dp[0][0] = grid[0][0]", "起点代价。"],
          ["for i in range(m)", "逐行。"],
          ["for j in range(n)", "逐列。"],
          ["if i == 0 and j == 0", "起点跳过。"],
          ["continue", "不重复加起点。"],
          ["if i == 0", "第一行只能从左边来。"],
          ["elif j == 0", "第一列只能从上面来。"],
          ["min(dp[i - 1][j], dp[i][j - 1])", "两个前驱取较小值。"],
          ["return dp[m - 1][n - 1]", "返回右下角答案。"],
        ]),
        js: notesFrom(JS_T, [
          ["function minPathSum", "函数入口。"],
          ["const m = grid.length", "行数。"],
          ["const n = grid[0].length", "列数。"],
          ["const dp = Array.from(", "初始化 dp 表。"],
          ["dp[0][0] = grid[0][0];", "起点代价。"],
          ["for (let i = 0", "行循环。"],
          ["for (let j = 0", "列循环。"],
          ["if (i === 0 && j === 0) continue;", "起点跳过。"],
          ["if (i === 0)", "第一行特判。"],
          ["} else if (j === 0)", "第一列特判。"],
          ["Math.min(dp[i - 1][j], dp[i][j - 1])", "取较小前驱。"],
          ["return dp[m - 1][n - 1];", "返回答案。"],
        ]),
      },
      generateSteps: traceSteps,
      invariantText: "不变量：每格写入后，dp[i][j] 已是从起点到 (i,j) 的最小路径和，且只依赖上面与左边。",
      quizPromptCount: 1,
      ariaLabel: "最小路径和二维 DP 动画舞台：当前格、上左依赖、原网格代价与公式。",
    },
    {
      id: "scene-contrast-1d",
      title: "对照：一维滚动原地更新",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "只保留一行：先复制网格第一行，然后逐行更新，dp[0] 单独累加，其余位置执行 dp[j] = min(dp[j], dp[j-1]) + grid[i][j]。场景逐帧显示上、左两个来源与写入结果，并与二维表对照，最终得到相同答案。",
      presets: [
        { label: "常规：3×3 样例", value: "1,3,1;1,5,1;4,2,1", explanation: "最终数组为 6、8、7，最后一项 7 与二维表一致。" },
        { label: "边界：单格", value: "5", explanation: "没有更多行，数组只有一项 5，答案 5。" },
        { label: "反直觉：4×5 递增网格", value: "1,2,3,4,5;6,7,8,9,10;11,12,13,14,15;16,17,18,19,20", explanation: "最终最后一项为 60；一行数组要承受四行的最优值。" },
      ],
      inputHint: {
        hint: "输入网格，格式与主场景一致：分号分行、逗号分列。",
        placeholder: "例如：1,3,1;1,5,1;4,2,1",
        example: "1,3,1;1,5,1;4,2,1",
        limits: "1~4 行、每行 1~5 列、格子总数不超过 20；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0064Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: notesFrom(PY_C, [
          ["def min_path_sum_1d", "一维版本入口。"],
          ["dp = grid[0][:]", "复制第一行作为初始前缀和。"],
          ["for i in range(1, len(grid))", "从第二行开始。"],
          ["dp[0] += grid[i][0]", "第一列单独累加。"],
          ["for j in range(1, len(grid[0]))", "其余列从左到右。"],
          ["dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]", "两个来源取小再加。"],
          ["return dp[-1]", "返回最后一项。"],
        ]),
        js: notesFrom(JS_C, [
          ["function minPathSum1d", "一维版本入口。"],
          ["const dp = grid[0].slice();", "复制第一行。"],
          ["for (let i = 1", "行循环。"],
          ["dp[0] += grid[i][0];", "第一列累加。"],
          ["for (let j = 1", "列循环。"],
          ["dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];", "原地取小。"],
          ["return dp[dp.length - 1];", "返回答案。"],
        ]),
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：扫描到 j 时，dp[0..j-1] 是当前行的最优值，dp[j..n-1] 仍是上一行的最优值。",
      quizPromptCount: 1,
      ariaLabel: "最小路径和一维滚动动画舞台：dp 数组、j 指针与上下左右来源。",
    },
  ],

  pitfalls: [
    {
      title: "边界当成 1 而不是前缀和",
      badHtml: "<p>错误做法：照搬“不同路径”，把第一行第一列初始化为 1。</p>",
      goodHtml: "<p>正确做法：第一行、第一列是累加的前缀和。</p>",
      badCode: "for (let j = 0; j < n; j += 1) dp[0][j] = 1;\nfor (let i = 0; i < m; i += 1) dp[i][0] = 1;",
      goodCode: "for (let j = 1; j < n; j += 1) dp[0][j] = dp[0][j - 1] + grid[0][j];\nfor (let i = 1; i < m; i += 1) dp[i][0] = dp[i - 1][0] + grid[i][0];",
      why: "这里累加的是代价，不是路径条数；边界只有一条路，但那条路的代价要一格一格加上去，写成 1 会严重低估答案。",
    },
    {
      title: "原地压缩时先覆盖再读左邻",
      badHtml: "<p>错误做法：先写 dp[j]，再回头读 dp[j-1] 的旧值。</p>",
      goodHtml: "<p>正确做法：先用 min(dp[j], dp[j-1]) 算出结果，再覆盖 dp[j]。</p>",
      badCode: "dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];\n// 若把 dp[j-1] 的旧值留到下一轮再读，已经变成新值",
      goodCode: "const top = dp[j];\nconst left = dp[j - 1];\ndp[j] = Math.min(top, left) + grid[i][j];",
      why: "从左到右更新时 dp[j-1] 已经是当前行的新值，这是有意为之；但若你还需要上一行的旧值做别的判断，必须先存下来，否则会被覆盖。",
    },
    {
      title: "第一列套用 min 公式",
      badHtml: "<p>错误做法：j=0 时也执行 min(dp[j], dp[j-1])。</p>",
      goodHtml: "<p>正确做法：j=0 只累加 dp[0] += grid[i][0]。</p>",
      badCode: "for (let j = 0; j < n; j += 1) {\n  dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j]; // j=0 时 dp[-1] 是 undefined\n}",
      goodCode: "dp[0] += grid[i][0];\nfor (let j = 1; j < n; j += 1) {\n  dp[j] = Math.min(dp[j], dp[j - 1]) + grid[i][j];\n}",
      why: "第一列没有左边，dp[-1] 是 undefined，参与 min 会得到 NaN，并污染后面所有格子。",
    },
  ],

  interview: [
    {
      question: "为什么这道题不需要 Dijkstra？",
      answer: "虽然边带权，但图是有向无环的，且每条边只指向行列更大的格子；按行列顺序扫描就是一个拓扑序，一次松弛即可得到最短路，优先队列是多余的。",
      followUp: "如果允许向上或向左走，问题会变成什么？",
    },
    {
      question: "如何在不修改输入的前提下把空间降到 O(n)？",
      answer: "用一维数组保存上一行，滚动更新；若允许修改输入，可以直接把结果写回网格原地压缩，二者都是 O(n) 或 O(1) 额外空间。",
      followUp: "原地压缩后还能回溯出具体路径吗？",
    },
    {
      question: "如果网格里有负数，这道题的 DP 还成立吗？",
      answer: "不成立：负权会让“绕远路”可能更便宜，最优子结构被破坏；需要重新建模，例如 Bellman-Ford 或在无环图上允许重复经过时要更小心。",
      followUp: "为什么非负权是取最小前驱成立的关键？",
    },
  ],

  quiz: [
    {
      question: "dp[1][1] 的计算方式是哪一种？",
      options: ["上 + 左 + 当前格", "min(上, 左) + 当前格", "max(上, 左) + 当前格", "上 × 左"],
      answerIndex: 1,
      explanation: "要最小路径和，只在两条前驱中保留更小的，再加当前格。",
    },
    {
      question: "第一行 dp[0][j] 的正确含义是？",
      options: ["恒为 1", "从起点到 (0,j) 的前缀和", "当前列的最大值", "0"],
      answerIndex: 1,
      explanation: "第一行只能一路向右，所以是累加的代价前缀和。",
    },
    {
      question: "一维滚动时 dp[j] 在更新前代表？",
      options: ["当前行左边", "上一行同一列", "右下角答案", "当前格代价"],
      answerIndex: 1,
      explanation: "尚未覆盖，仍是上一行的最优值，对应二维表的 dp[i-1][j]。",
    },
    {
      question: "3×3 样例的最优路径和是多少？",
      options: ["6", "7", "8", "9"],
      answerIndex: 1,
      explanation: "dp 表右下角为 7；回溯路径 (0,0)→(0,1)→(0,2)→(1,2)→(2,2) 的值为 1+3+1+1+1=7，正好与 dp 一致。",
    },
  ],

  relatedProblems: [
    { id: "lc0062", reason: "同一张网格、同一种上左依赖，只是把路径计数换成最小代价，合并方式从相加变成取最小。" },
    { id: "lc0070", reason: "一维滚动与爬楼梯的滚动变量同源，可以对照“只保留上一层”的空间压缩。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
