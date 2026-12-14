/* ==========================================================================
   lc0062.js — LeetCode Hot 100 内容模块（不同路径）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：二维表逐格统计路径数；contrast：一维滚动数组原地累加
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0062Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入 m,n，例如：3,7" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：只需要两个 1~8 的整数，例如：3,7" };
    }
    const parts = text.split(/[,，xX*\s]+/).filter((p) => p !== "");
    if (parts.length !== 2) {
      return { ok: false, error: `“${text}” 需要恰好两个整数，用逗号分隔，例如：3,7` };
    }
    if (!parts.every((p) => /^\d+$/.test(p))) {
      return { ok: false, error: "m 与 n 都必须是非负整数，不能带字母或符号。" };
    }
    const m = Number(parts[0]);
    const n = Number(parts[1]);
    if (!Number.isSafeInteger(m) || !Number.isSafeInteger(n) || m < 1 || n < 1) {
      return { ok: false, error: "m 与 n 都必须至少为 1。" };
    }
    if (m > 8 || n > 8 || m * n > 36) {
      return { ok: false, error: "为便于动画演示，m、n 最多 8 且 m×n 不超过 36；更大的网格算法同样成立。" };
    }
    return { ok: true, data: { m, n } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入两个正整数，例如：3,7" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def unique_paths(m, n):",
  "    dp = [[0] * n for _ in range(m)]",
  "    for i in range(m):",
  "        for j in range(n):",
  "            if i == 0 or j == 0:",
  "                dp[i][j] = 1",
  "            else:",
  "                dp[i][j] = dp[i - 1][j] + dp[i][j - 1]",
  "    return dp[m - 1][n - 1]",
].join("\n");

const JS_TRACE = [
  "function uniquePaths(m, n) {",
  "  const dp = Array.from({ length: m }, () => new Array(n).fill(0));",
  "  for (let i = 0; i < m; i += 1) {",
  "    for (let j = 0; j < n; j += 1) {",
  "      if (i === 0 || j === 0) {",
  "        dp[i][j] = 1;",
  "      } else {",
  "        dp[i][j] = dp[i - 1][j] + dp[i][j - 1];",
  "      }",
  "    }",
  "  }",
  "  return dp[m - 1][n - 1];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def unique_paths_1d(m, n):",
  "    dp = [1] * n",
  "    for i in range(1, m):",
  "        for j in range(1, n):",
  "            dp[j] = dp[j] + dp[j - 1]",
  "    return dp[n - 1]",
].join("\n");

const JS_CONTRAST = [
  "function uniquePaths1d(m, n) {",
  "  const dp = new Array(n).fill(1);",
  "  for (let i = 1; i < m; i += 1) {",
  "    for (let j = 1; j < n; j += 1) {",
  "      dp[j] += dp[j - 1];",
  "    }",
  "  }",
  "  return dp[n - 1];",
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

function dpVisual(m, n, dp, i, j, deps) {
  const cells = [];
  for (let r = 0; r < m; r += 1) {
    const row = [];
    for (let c = 0; c < n; c += 1) {
      const value = dp[r][c];
      const isDep = deps.some((d) => d.row === r && d.col === c);
      row.push({
        value: value === 0 ? "" : String(value),
        state: r === i && c === j ? "active" : isDep ? "swap" : value > 0 ? "done" : "idle",
      });
    }
    cells.push(row);
  }
  const up = i > 0 ? dp[i - 1][j] : undefined;
  const left = j > 0 ? dp[i][j - 1] : undefined;
  let formulaText = `m=${m}, n=${n}：从左上角走到右下角，只能向右或向下`;
  if (i >= 0 && j >= 0) {
    if (i === 0 || j === 0) {
      formulaText = `边界 dp[${i}][${j}] = 1：贴着上边或左边，只有一条直路`;
    } else {
      formulaText = `dp[${i}][${j}] = 上 ${up} + 左 ${left} = ${up + left}`;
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

function rowVisual(dp, j, i) {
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
      { title: "行号 i", items: [String(i)] },
    ],
  };
}

/* ------------------------------ trace：二维表 ------------------------------ */

function traceSteps(data) {
  const m = data.m;
  const n = data.n;
  const steps = [];
  const dp = Array.from({ length: m }, () => new Array(n).fill(0));
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化 ${m}×${n} 的 dp 表`,
    description: `dp 有 ${m} 行 ${n} 列，全部先置 0；目标是统计从 (0,0) 到 (${m - 1},${n - 1}) 的路径数，每一步只能向右或向下。`,
    codeLines: { py: [lineOf(PY_T, "dp = [[0]")], js: [lineOf(JS_T, "const dp = Array.from")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "已填格", value: "0", changed: false },
    ],
    visual: dpVisual(m, n, dp, -1, -1, []),
  });

  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === 0 || j === 0) {
        push({
          title: `边界格 (${i},${j})：只有一条路`,
          description: `i=${i} 或 j=${j} 贴着上边或左边，只能一直向右或一直向下走过来，所以到 (${i},${j}) 的路径数固定为 1。`,
          codeLines: { py: [lineOf(PY_T, "if i == 0")], js: [lineOf(JS_T, "if (i === 0")] },
          variables: [
            { name: "i / j", value: `${i} / ${j}`, changed: true },
            { name: "判定", value: "i=0 或 j=0", changed: true },
          ],
          visual: dpVisual(m, n, dp, i, j, []),
        });
        dp[i][j] = 1;
        push({
          title: `写入 dp[${i}][${j}] = 1`,
          description: `边界格直接写 1；此时 dp 表已填 ${i * n + j + 1} 个格子，它们都贴着上边或左边，没有岔路。`,
          codeLines: { py: [lineOf(PY_T, "dp[i][j] = 1")], js: [lineOf(JS_T, "dp[i][j] = 1;")] },
          variables: [{ name: `dp[${i}][${j}]`, value: "1", changed: true }],
          visual: dpVisual(m, n, dp, i, j, []),
        });
      } else {
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        const deps = [
          { row: i - 1, col: j, label: "上" },
          { row: i, col: j - 1, label: "左" },
        ];
        push({
          title: `(${i},${j}) 读取上 ${up} 与左 ${left}`,
          description: `到达 (${i},${j}) 的最后一步只有两种：从上面 (${i - 1},${j}) 下来有 ${up} 条路，从左边 (${i},${j - 1}) 过来有 ${left} 条路；两类路径的最后一步方向不同，互不重叠。`,
          codeLines: {
            py: [lineOf(PY_T, "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]")],
            js: [lineOf(JS_T, "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]")],
          },
          variables: [
            { name: "i / j", value: `${i} / ${j}`, changed: true },
            { name: "上", value: String(up), changed: true },
            { name: "左", value: String(left), changed: true },
          ],
          visual: dpVisual(m, n, dp, i, j, deps),
        });
        dp[i][j] = up + left;
        const frame = {
          title: `写入 dp[${i}][${j}] = ${up} + ${left} = ${dp[i][j]}`,
          description: `把两类路径相加得到 ${dp[i][j]}；这是到 (${i},${j}) 的全部走法，之后右下方的格子会直接复用这个值。`,
          codeLines: {
            py: [lineOf(PY_T, "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]")],
            js: [lineOf(JS_T, "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]")],
          },
          variables: [
            { name: `dp[${i}][${j}]`, value: String(dp[i][j]), changed: true },
            { name: "已填格", value: String(i * n + j + 1), changed: true },
          ],
          visual: dpVisual(m, n, dp, i, j, deps),
        };
        if (!steps.some((s) => s.quizPrompt)) {
          frame.quizPrompt = {
            question: `dp[${i}][${j}] 应该等于哪两个数之和？`,
            options: [`上 ${up} 与左 ${left}`, `上 ${up} 与右 ${left}`, `固定的 1 + 1`],
            answerIndex: 0,
            explanation: `只能从上面或左边进入 (${i},${j})，所以是上 ${up} + 左 ${left} = ${up + left}。`,
          };
        }
        push(frame);
      }
    }
  }

  const last = dp[m - 1][n - 1];
  const closers = [
    {
      title: "为什么边界是 1",
      description: `第 0 行与第 0 列都只有一条直路：例如到 (0,${n - 1}) 只能一路向右，到 (${m - 1},0) 只能一路向下，没有第二种选择，所以初值为 1 而不是 0。`,
      py: "dp[i][j] = 1",
      js: "dp[i][j] = 1;",
    },
    {
      title: "最后一步分类",
      description: `到达 (${m - 1},${n - 1}) 的最后一步要么从 (${m - 2},${n - 1}) 下来，要么从 (${m - 1},${n - 2}) 向右来；两类走法按最后一步区分，既不重复也不遗漏。`,
      py: "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]",
      js: "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]",
    },
    {
      title: `答案 ${last}`,
      description: `右下角 dp[${m - 1}][${n - 1}] = ${last}，就是从 (0,0) 到 (${m - 1},${n - 1}) 的全部路径数；用组合数验算：共 ${m + n - 2} 步，选 ${m - 1} 步向下，C(${m + n - 2},${m - 1}) = ${last}。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "为什么按行列顺序填",
      description: `每个格子只依赖上面和左边，这两者都已在更早的行或更早的列算好；按 i 从小到大、j 从小到大遍历，就不会读到 0 这种未填值。`,
      py: "for i in range",
      js: "for (let i = 0",
    },
    {
      title: "时间复杂度",
      description: `${m}×${n} = ${m * n} 个格子，每个格子一次加法，时间 O(mn)=O(${m * n})；没有重复计算，每个状态只算一次。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "空间来源",
      description: `二维 dp 表保存 ${m * n} 个数，空间 O(mn)；若只保留上一行，可以压缩到 ${n} 个数，也就是 O(n)。`,
      py: "dp = [[0]",
      js: "const dp = Array.from",
    },
    {
      title: "单行或单列的边界",
      description: `当 m=1 时只有一行，每个格子都是边界，答案恒为 1，与 n=${n} 无关；同理 n=1 时答案也是 1，循环里的加法一次都不会执行。`,
      py: "if i == 0",
      js: "if (i === 0",
    },
    {
      title: "数值增长",
      description: `路径数按组合数增长：4×4 时右下角是 20，5×5 时是 70，6×6 时是 252；本题范围内答案远小于 2^31，普通整数足够。`,
      py: "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]",
      js: "dp[i][j] = dp[i - 1][j] + dp[i][j - 1]",
    },
    {
      title: "对称性",
      description: `把网格转置，m 与 n 互换，答案不变：例如 3×7 与 7×3 都是 28，因为向右和向下的步数只是交换了角色。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
    {
      title: "动画结束",
      description: `dp 表 ${m * n} 个格子全部填完，右下角是 ${last}；每一格都满足“边界为 1，内部等于上加左”的规律。`,
      py: "return dp[m - 1][n - 1]",
      js: "return dp[m - 1][n - 1];",
    },
  ];

  for (const item of closers) {
    if (steps.length >= MAX_STEPS) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "答案", value: String(last), changed: false }],
      visual: dpVisual(m, n, dp, m - 1, n - 1, []),
    });
  }

  return steps;
}

/* ------------------------------ contrast：一维滚动 ------------------------------ */

function contrastSteps(data) {
  const m = data.m;
  const n = data.n;
  const steps = [];
  const dp = new Array(n).fill(1);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `一维数组初始化为 1`,
    description: `只保留一行，长度 n=${n}，全部初始为 1；它等价于二维表的第 0 行，因为贴着上边的每个格子都只有 1 条路。`,
    codeLines: { py: [lineOf(PY_C, "dp = [1] * n")], js: [lineOf(JS_C, "new Array(n).fill(1)")] },
    variables: [
      { name: "m / n", value: `${m} / ${n}`, changed: true },
      { name: "dp", value: dp.join(","), changed: true },
    ],
    visual: rowVisual(dp, -1, 0),
  });

  for (let i = 1; i < m; i += 1) {
    for (let j = 1; j < n; j += 1) {
      const before = dp[j];
      const left = dp[j - 1];
      push({
        title: `i=${i}, j=${j}：读 dp[${j}]=${before} 与 dp[${j - 1}]=${left}`,
        description: `dp[${j}] 还是上一行的值，代表从上面下来；dp[${j - 1}] 是当前行刚算出的值，代表从左边过来。两个数相加正好是到 (${i},${j}) 的路径数。`,
        codeLines: { py: [lineOf(PY_C, "dp[j] = dp[j] + dp[j - 1]")], js: [lineOf(JS_C, "dp[j] += dp[j - 1]")] },
        variables: [
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "dp[j] 旧值", value: String(before), changed: true },
          { name: "dp[j-1]", value: String(left), changed: true },
        ],
        visual: rowVisual(dp, j, i),
      });
      dp[j] = before + left;
      const frame = {
        title: `写入 dp[${j}] = ${before} + ${left} = ${dp[j]}`,
        description: `更新后 dp = [${dp.join(", ")}]；第 ${j} 个位置已经包含从上面和左边来的全部路径，右边的格子会继续复用这个新值。`,
        codeLines: { py: [lineOf(PY_C, "dp[j] = dp[j] + dp[j - 1]")], js: [lineOf(JS_C, "dp[j] += dp[j - 1]")] },
        variables: [
          { name: `dp[${j}]`, value: String(dp[j]), changed: true },
          { name: "dp", value: dp.join(","), changed: true },
        ],
        visual: rowVisual(dp, j, i),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `一维滚动时，dp[${j}] 与 dp[${j - 1}] 分别代表哪个方向来的路径？`,
          options: [
            `dp[${j}] 来自上面，dp[${j - 1}] 来自左边`,
            `dp[${j}] 来自左边，dp[${j - 1}] 来自上面`,
            "两者都来自上面",
          ],
          answerIndex: 0,
          explanation: `dp[${j}] 尚未被本行覆盖，是上一行留下的值；dp[${j - 1}] 已在本行更新，代表左边。`,
        };
      }
      push(frame);
    }
  }

  const closers = [
    {
      title: "为什么可以只留一行",
      description: `算 (i,j) 只用到 (i-1,j) 和 (i,j-1)：前者是 dp[j] 的旧值，后者是 dp[j-1] 的新值，一行数组同时保存了这两类信息，所以 ${m * n} 个格子的表可以压成 ${n} 个格子。`,
      py: "dp[j] = dp[j] + dp[j - 1]",
      js: "dp[j] += dp[j - 1];",
    },
    {
      title: "为什么从左到右",
      description: `这里需要的是本行刚刚更新的 dp[j-1]，所以必须从左往右；如果像 0-1 背包那样倒序，dp[j-1] 还是上一行的旧值，结果会偏小。`,
      py: "for j in range(1, n)",
      js: "for (let j = 1",
    },
    {
      title: "单行或单列",
      description: `m=1 时外层循环一次也不执行，dp 保持全 1，答案 dp[${n - 1}]=1；n=1 时数组只有一个 1，答案同样是 1，两种退化情况都正确。`,
      py: "return dp[n - 1]",
      js: "return dp[n - 1];",
    },
    {
      title: "空间与时间",
      description: `数组长度 ${n}，空间 O(n)=O(${n})；内层更新 ${(m - 1) * (n - 1)} 次，时间仍是 O(mn)，与二维表相同，只是省掉了 ${m - 1} 行。`,
      py: "return dp[n - 1]",
      js: "return dp[n - 1];",
    },
    {
      title: `结果 ${dp[n - 1]}`,
      description: `最终 dp = [${dp.join(", ")}]，最后一项 ${dp[n - 1]} 与二维表右下角完全一致；说明压缩只改变了存储方式，没有改变状态转移。`,
      py: "return dp[n - 1]",
      js: "return dp[n - 1];",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "dp", value: dp.join(","), changed: false }],
      visual: rowVisual(dp, -1, m - 1),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 dp = [${dp.join(", ")}]，长度为 ${n}；当 m=${m} 时没有更多可更新格，数组已经就是最终答案。`,
      codeLines: { py: [lineOf(PY_C, "return dp[n - 1]")], js: [lineOf(JS_C, "return dp[n - 1];")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: rowVisual(dp, -1, m - 1),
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

const GRID_4 = [
  [1, 1, 1, 1],
  [1, 2, 3, 4],
  [1, 3, 6, 10],
  [1, 4, 10, 20],
];

function fig1Mode1Svg() {
  const size = 54;
  const gap = 12;
  const ox = 250;
  const oy = 92;
  let cells = "";
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const x = ox + c * (size + gap);
      const y = oy + r * (size + gap);
      if (r === 2 && c === 2) {
        cells += `<g data-hotspot="hs-target">${svgCell(x, y, size, GRID_4[r][c], "active")}</g>`;
      } else if (r === 1 && c === 2) {
        cells += `<g data-hotspot="hs-up">${svgCell(x, y, size, GRID_4[r][c], "swap")}</g>`;
      } else if (r === 2 && c === 1) {
        cells += `<g data-hotspot="hs-left">${svgCell(x, y, size, GRID_4[r][c], "swap")}</g>`;
      } else if (r === 3 && c === 3) {
        cells += `<g data-hotspot="hs-corner">${svgCell(x, y, size, GRID_4[r][c], "done")}</g>`;
      } else if (r === 0 || c === 0) {
        cells += `<g data-hotspot="hs-border">${svgCell(x, y, size, GRID_4[r][c], "idle")}</g>`;
      } else {
        cells += svgCell(x, y, size, GRID_4[r][c], "done");
      }
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="4×4 网格路径计数与上左依赖">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">每个内部格 = 上面格 + 左边格，贴边格固定为 1</text>
  ${cells}
  <line x1="409" y1="212" x2="409" y2="224" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
  <line x1="343" y1="251" x2="370" y2="251" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
  <text x="470" y="120" font-size="12" fill="var(--text-secondary)">上：3</text>
  <text x="150" y="258" font-size="12" fill="var(--text-secondary)">左：3</text>
  <g data-hotspot="hs-sum">
    <text x="380" y="332" text-anchor="middle" font-size="12" fill="var(--accent)">3 + 3 = 6，右下角 20 就是 4×4 的最终答案</text>
  </g>
</svg>`;
}

function fig1Mode2Svg() {
  const size = 58;
  const gap = 16;
  const ox = 216;
  const prevValues = [1, 2, 3, 4];
  const curValues = [1, 3, 6, 10];
  let prevRow = "";
  let curRow = "";
  for (let c = 0; c < 4; c += 1) {
    const x = ox + c * (size + gap);
    prevRow += svgCell(x, 96, size, prevValues[c], "idle");
    curRow += svgCell(x, 214, size, curValues[c], c === 2 ? "active" : "done");
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="一维滚动数组与上一行关系">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">只保留一行：dp[j] 旧值来自上面，dp[j-1] 已是本行新值</text>
  <g data-hotspot="hs-prev"><text x="140" y="130" font-size="12" fill="var(--text-secondary)">上一行</text>${prevRow}</g>
  <g data-hotspot="hs-cur"><text x="140" y="248" font-size="12" fill="var(--text-secondary)">当前行</text>${curRow}</g>
  <g data-hotspot="hs-diag">
    <line x1="403" y1="154" x2="403" y2="214" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="416" y="188" font-size="11" fill="var(--accent)">dp[j] 旧值 = 2</text>
  </g>
  <g data-hotspot="hs-left">
    <line x1="290" y1="243" x2="329" y2="243" stroke="var(--algo-ptr-a)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="300" y="278" font-size="11" fill="var(--text-secondary)">dp[j-1] = 3</text>
  </g>
  <g data-hotspot="hs-order">
    <text x="380" y="330" text-anchor="middle" font-size="12" fill="var(--text-muted)">j 从左到右：2 + 3 写入 dp[2] 变成 6，再继续向右</text>
  </g>
</svg>`;
}

function fig2Mode1Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="路径计数状态转移公式">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">状态转移：到达 (i,j) = 从上来 + 从左来</text>
  <g data-hotspot="hs-formula">
    <rect x="150" y="110" width="460" height="56" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="145" text-anchor="middle" font-size="18" fill="var(--text-primary)">dp[i][j] = dp[i-1][j] + dp[i][j-1]</text>
  </g>
  <g data-hotspot="hs-up-term">
    <rect x="196" y="196" width="170" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="281" y="223" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp[i-1][j] 上面</text>
  </g>
  <g data-hotspot="hs-left-term">
    <rect x="394" y="196" width="170" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="479" y="223" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp[i][j-1] 左边</text>
  </g>
  <g data-hotspot="hs-meaning">
    <text x="380" y="278" text-anchor="middle" font-size="12" fill="var(--text-secondary)">两类路径按最后一步方向区分，互不重叠也不遗漏</text>
  </g>
  <g data-hotspot="hs-boundary">
    <rect x="150" y="296" width="460" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="318" text-anchor="middle" font-size="12" fill="var(--text-primary)">i=0 或 j=0 时没有两个来源，dp 直接等于 1</text>
  </g>
</svg>`;
}

function fig2Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="边界格只有一条路径">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">贴边格：只能一直向右或一直向下，所以都是 1</text>
  <g data-hotspot="hs-row">
    <text x="120" y="112" font-size="12" fill="var(--text-secondary)">第 0 行</text>
    <rect x="180" y="88" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="216" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="264" y="88" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="300" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="348" y="88" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="384" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="432" y="88" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="468" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-col">
    <text x="120" y="188" font-size="12" fill="var(--text-secondary)">第 0 列</text>
    <rect x="180" y="160" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="216" y="184" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="180" y="204" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="216" y="228" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="180" y="248" width="72" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="216" y="272" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-corner">
    <rect x="540" y="150" width="120" height="90" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="600" y="186" text-anchor="middle" font-size="14" fill="var(--text-primary)">起点 (0,0)</text>
    <text x="600" y="212" text-anchor="middle" font-size="12" fill="var(--text-secondary)">也是边界：dp = 1</text>
  </g>
  <g data-hotspot="hs-why">
    <text x="380" y="326" text-anchor="middle" font-size="12" fill="var(--text-muted)">若把边界初始化为 0，整张表都会变成 0，答案就错了</text>
  </g>
</svg>`;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0062",
  number: 62,
  title: "不同路径",
  difficulty: "中等",
  categoryId: "multi-dp",
  order: 91,
  oneLiner: "机器人只能向右或向下，每个格子的路径数等于上面与左边之和，边界恒为 1。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：有一个 m 行 n 列的网格，机器人从左上角 (0,0) 出发，每次只能向右走一格或向下走一格，问走到右下角 (m-1,n-1) 一共有多少条不同的路径。路径只关心拐弯的顺序，不关心经过的时间。由于每一步都让行号或列号增加，路线不会绕回来，所有路径长度都恰好是 m+n-2 步，其中 m-1 步向下、n-1 步向右。</p><p>这提示了两种等价视角：一是把到达每个格子的方案数记下来，逐格相加；二是直接算组合数 C(m+n-2, m-1)。动画演示第一种，因为它能迁移到带障碍物、带权路径等变体。</p>",
    examples: [
      {
        input: "m = 3, n = 7",
        output: "28",
        explanation: "共 8 步，选 2 步向下，C(8,2)=28；dp 表最后一行是 1、7、28。",
      },
      {
        input: "m = 3, n = 2",
        output: "3",
        explanation: "只有 3 条路：下下右、下右下、右下下；右下角 dp[2][1]=3。",
      },
      {
        input: "m = 1, n = 1",
        output: "1",
        explanation: "起点就是终点，什么都不用走也算一条路径；边界初始化直接得到 1。",
      },
    ],
    constraints: [
      "1 <= m, n <= 100：网格最大一万格，O(mn) 的填表完全够用，不需要枚举指数级的路径。",
      "答案不超过 2×10^9：题目保证结果在 32 位有符号整数内，但中间组合数增长很快，用普通整数即可，不必取模。",
      "机器人只能向右或向下：这保证依赖是无环的，按行列顺序填表不会读到未来状态。",
      "起点与终点分别是左上角和右下角：边界行、边界列天然只有一条直路，这是递推的初始条件。",
      "动画演示限制 m、n 不超过 8 且 m×n 不超过 36：只为控制帧数，算法本身对 100×100 同样成立。",
    ],
    terms: [
      "路径数：从 (0,0) 走到某个格子的不同走法总数。",
      "边界格：第 0 行与第 0 列，只有一条直路。",
      "状态转移：dp[i][j] = dp[i-1][j] + dp[i][j-1]。",
      "滚动数组：只保留一行，把二维表压缩成一维。",
      "组合数：C(m+n-2, m-1)，与 dp 答案恒相等。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问的是“有多少种走法”，每一步只改变行或列，且只能增大，这是典型的网格计数动态规划，不需要搜索所有路径。",
    "第 2 层 · 不变量（invariant）：填到 (i,j) 时，dp[i-1][j] 与 dp[i][j-1] 都已经是从起点出发的正确路径数；dp[i][j] 等于二者之和，边界行列为 1。",
    "第 3 层 · 结构（structure）：二维数组最直观；由于每行只依赖上一行与左边的值，可以用长度 n 的一维数组从左到右滚动更新。",
  ],

  analogyHtml:
    "<p>生活类比：快递员从左上角的仓库出发，要去右下角的小区，只能向东或向南。每个路口立着一块牌子，写着“从仓库到这里共有几种走法”。一个路口只能从西边或北边的路口过来，所以牌子上的数字就是西边牌子和北边牌子相加。最上面一行和最左边一列是一条笔直的大道，没有岔路，牌子上永远写 1。快递员一路贴着墙走，只要按顺序抄牌子，就不会漏掉任何路线。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：DFS 枚举每条路径</div><div class=\"compare-body\"><ul><li>从 (0,0) 出发，每一步尝试向右或向下，走到终点计数加一。</li><li>路径数本身是指数级：6×6 就有 252 条，所有路径的节点访问量约 2^(m+n)。</li><li>同一个格子会被无数条路径反复经过，却每次都从头再搜索一遍。</li></ul><div class=\"compare-highlight\">冗余来源：到达 (i,j) 的方案被重复展开。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：逐格填表</div><div class=\"compare-body\"><ul><li>dp[i][j] 只由上面和左边两个已知状态相加，每格一次加法。</li><li>总共 m×n 个格子，时间 O(mn)，没有重复展开。</li><li>还能压成一行，空间从 O(mn) 降到 O(n)。</li></ul><div class=\"compare-highlight\">优化依据：路径数满足可加性，后到的格子可以复用前人的结果。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i][j] 表示从 (0,0) 走到 (i,j) 的路径数。</p><p>转移：dp[i][j] = dp[i-1][j] + dp[i][j-1]（i>0 且 j>0）；dp[0][j] = dp[i][0] = 1。</p><p>为什么正确：任意一条到 (i,j) 的路径，最后一步要么是从上面下来，要么是从左边向右来，二者按最后一步分类，互不重叠、覆盖全部；所以总数就是两类之和。这与组合数的加法公式 C(m+n-2,m-1)=C(m+n-3,m-2)+C(m+n-3,m-1) 完全一致。</p>",

  proofHtml:
    "<p>初始化：第 0 行与第 0 列只有一条直路，dp 值为 1，正确。</p><p>保持：假设所有 i' < i 或 (i'=i 且 j'&lt;j) 的格子都正确。计算 (i,j) 时，上面与左边已经正确，按最后一步分类得到 dp[i][j] 也正确。</p><p>终止：填满 m×n 个格子后返回 dp[m-1][n-1]，它正是从起点到终点的全部路径数。</p>",

  walkthroughHtml:
    "<ol><li>3×7 初始化：第 0 行全 1，第 0 列全 1。</li><li>第 1 行：dp[1][1]=1+1=2，dp[1][2]=2+1=3，dp[1][3]=3+1=4，一直加到 dp[1][6]=7。</li><li>第 2 行开头：dp[2][1]=2+1=3，dp[2][2]=3+3=6，dp[2][3]=6+4=10。</li><li>继续第 2 行：dp[2][4]=10+5=15，dp[2][5]=15+6=21。</li><li>终点：dp[2][6]=21+7=28，其中 21 是左边，7 是上面。</li><li>对照组合数：共 8 步、选 2 步向下，C(8,2)=28，与 dp 表右下角一致。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)（二维表）/ O(n)（一维滚动）",
    best: "O(mn)：即使 m=1 也要走完 n 个格子，每个格子至少写一次。",
    worst: "O(mn)：每个格子恰好一次加法，没有分支。",
    amortized: "O(1) 均摊到每个格子：一次加法与一次写入。",
    reason: "状态数是 m×n，每个状态由两个常数级来源合并；二维表本身需要保存全部状态，若只保留一行则空间降到 n。",
    prerequisites: ["递推", "计数原理", "滚动数组"],
    signals: ["网格路径", "只能向右或向下", "路径计数", "上左依赖"],
  },

  figures: [
    {
      id: "fig-grid-deps",
      title: "上左依赖与滚动数组",
      instruction: "切换“二维网格 / 一维滚动”两个视角，点击热点查看目标格、两个来源与边界；拖动网格尺寸滑块观察 dp 表大小变化。",
      caption: "每个内部格等于上面加左边；滚动时一行数组同时保存上一行与当前行。",
      interactions: ["hotspot-click", "mode-switch", "drag-token"],
      draggables: [
        {
          id: "grid-size",
          axis: "x",
          min: 1,
          max: 8,
          valueLabel: "网格边长",
          onValueText: "边长变化只改变 dp 表的规模，转移公式 dp[i][j]=dp[i-1][j]+dp[i][j-1] 不变。",
        },
      ],
      svgModes: [
        {
          id: "mode-grid",
          label: "二维网格：上左两来源",
          svgMarkup: fig1Mode1Svg(),
          hotspots: [
            {
              id: "hs-target",
              title: "目标格 (2,2) = 6",
              detail: "从 (0,0) 到 (2,2) 的路径数是 6，等于上面格 3 与左边格 3 之和；只要两个来源正确，这个格子就一定正确，不需要回头检查更早的格子。",
            },
            {
              id: "hs-up",
              title: "上面格 (1,2) = 3",
              detail: "所有先到 (1,2) 的路径都从这里向下走一步进入目标格，共 3 条；它们是目标格路径中以“向下”收尾的那一半。",
            },
            {
              id: "hs-left",
              title: "左边格 (2,1) = 3",
              detail: "所有先到 (2,1) 的路径都从这里向右走一步，共 3 条；与上面来的路径不会重复，因为最后一步方向不同，两类合起来正好是 6 条。",
            },
            {
              id: "hs-border",
              title: "边界行与边界列",
              detail: "最上行和最左列全是 1：只能一直向右或一直向下，没有第二种走法；它们就是递推的初始条件，写错会传染整张表。",
            },
            {
              id: "hs-corner",
              title: "右下角 (3,3) = 20",
              detail: "4×4 网格的最终答案是 20，等于 C(6,3)：总共 6 步，选 3 步向下；也可以用 dp 表逐格加出来，两种算法必须一致，这正是组合数与动态规划互相验证的地方。",
            },
            {
              id: "hs-sum",
              title: "相加的含义",
              detail: "3 + 3 = 6 不是普通求和，而是两组互斥路径集合的并集大小；把“最后一步向下”和“最后一步向右”分开数，正好覆盖全部路径。",
            },
          ],
        },
        {
          id: "mode-rolling",
          label: "一维滚动：一行顶两行",
          svgMarkup: fig1Mode2Svg(),
          hotspots: [
            {
              id: "hs-prev",
              title: "上一行旧值",
              detail: "上一行 [1,2,3,4] 留在数组里；当 j 走到 2 时，dp[2] 仍是 2，代表从上面下来的路径数，还没被本行覆盖，所以它能充当二维表的 dp[i-1][j]。",
            },
            {
              id: "hs-cur",
              title: "当前行新值",
              detail: "当前行已更新为 [1,3,6,10]；dp[2] 从 2 变成 6，说明它已经加上了左边刚算好的 3，继续向右就能把这个新值传递给下一个格子。",
            },
            {
              id: "hs-diag",
              title: "来自上面的旧值",
              detail: "dp[j] 在更新前保存的是上一行同一列的值，正好对应二维表的 dp[i-1][j]；一旦执行加法它就被覆盖，所以必须先读旧值再写新值。",
            },
            {
              id: "hs-left",
              title: "来自左边的新值",
              detail: "dp[j-1] 在本轮已经被写成当前行的值，对应二维表的 dp[i][j-1]；这正是内层循环必须从左往右遍历、而不能倒序的原因。",
            },
            {
              id: "hs-order",
              title: "遍历方向",
              detail: "从左到右时，左边是当前行新值、自己是上一行旧值，两个方向的信息同时可得；若倒序，左边会退回上一行旧值，结果偏小。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-formula-boundary",
      title: "转移公式与边界",
      instruction: "切换“公式 / 边界”两个视角，点击热点查看每一项的含义，并拖动前后对比滑杆比较二维表与一维数组的存储。",
      caption: "公式只有两个来源；边界写 1 是整个递推的起点。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "二维表：保存 m×n 个状态",
        afterLabel: "一维滚动：只保存 n 个状态",
        sliderLabel: "拖动滑杆对比存储规模",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二维表存储\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">二维表：3 行 × 7 列 = 21 个格子</text><g fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"> <rect x=\"120\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"200\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"280\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"360\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"440\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"520\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"600\" y=\"100\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"120\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"200\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"280\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"360\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"440\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"520\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"600\" y=\"170\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"120\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"200\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"280\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"360\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"440\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"520\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/><rect x=\"600\" y=\"240\" width=\"70\" height=\"46\" rx=\"7\"/></g><text x=\"380\" y=\"322\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">每一行都完整保留，随时可以回看任意格子</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"一维滚动存储\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">一维滚动：只保留 1 行 × 7 列 = 7 个格子</text><g fill=\"var(--accent-soft)\" stroke=\"var(--accent)\"><rect x=\"120\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"200\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"280\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"360\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"440\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"520\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/><rect x=\"600\" y=\"150\" width=\"70\" height=\"52\" rx=\"7\"/></g><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">旧值被覆盖前先被读取，空间从 21 降到 7</text><text x=\"380\" y=\"272\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-muted)\">代价是无法再回看更早的行，只适合只求最终答案的场景</text></svg>",
      },
      svgModes: [
        {
          id: "mode-formula",
          label: "公式：两个来源",
          svgMarkup: fig2Mode1Svg(),
          hotspots: [
            {
              id: "hs-formula",
              title: "转移公式",
              detail: "dp[i][j] = dp[i-1][j] + dp[i][j-1]：到达当前格的全部路径，等于从上面下来与从左边过来两类之和，没有第三种入口，因此只需两个来源。",
            },
            {
              id: "hs-up-term",
              title: "上面一项",
              detail: "dp[i-1][j] 是上一行同一列的路径数；它已经算好，因为按行从上往下填表，上一行总是完整的，读取它不会拿到未定义的值。",
            },
            {
              id: "hs-left-term",
              title: "左边一项",
              detail: "dp[i][j-1] 是同一行前一列的路径数；它刚在本行算好，所以内层循环必须从左向右，否则读到的是上一行的旧值。",
            },
            {
              id: "hs-meaning",
              title: "为什么不会重复",
              detail: "两条路径若最后一步都是向下，就都归入上面一项；若最后一步都是向右，就都归入左边一项。最后一步只能有一种方向，所以两个集合不相交。",
            },
            {
              id: "hs-boundary",
              title: "边界特判",
              detail: "i=0 或 j=0 时并不存在两个来源：例如 (0,3) 只能一路向右，若仍套公式会读到越界的负下标，所以必须先判边界。",
            },
          ],
        },
        {
          id: "mode-border",
          label: "边界：递推的起点",
          svgMarkup: fig2Mode2Svg(),
          hotspots: [
            {
              id: "hs-row",
              title: "第 0 行",
              detail: "第 0 行每个格子都只能从左边来，路径数恒为 1；这一行就是内层循环的初始值，滚动数组一开始全是 1 正是这个原因。",
            },
            {
              id: "hs-col",
              title: "第 0 列",
              detail: "第 0 列每个格子都只能从上面来，路径数也恒为 1；二维表里它表现为每行的第一个格子始终是 1，一维数组里则是 dp[0] 从不被修改。",
            },
            {
              id: "hs-corner",
              title: "起点 (0,0)",
              detail: "起点同时属于第 0 行与第 0 列，按边界规则取 1；从语义上看，站在原地不动的空路径也算一条，所以是 1 而不是 0。",
            },
            {
              id: "hs-why",
              title: "初值写错的后果",
              detail: "若边界初始化为 0，所有内部格都会变成 0，最终答案也会是 0；这类错误不会报错，只能靠小样例手算发现，所以一定要先验证 m=1 或 n=1。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-grid",
      title: "二维填表：逐格累计路径数",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示不同路径的主解法：按行优先遍历 m×n 的 dp 表，边界格写 1，内部格读取上面与左边两个依赖并相加。每帧显示当前格、两个来源箭头与公式，最后返回右下角答案；与 contrast 场景相比，本场景保留整张二维表。",
      presets: [
        { label: "常规：m=3, n=7", value: "3,7", explanation: "21 个格子，最终右下角为 28，等于 C(8,2)。" },
        { label: "边界：m=1, n=8", value: "1,8", explanation: "只有一行，全部是边界格，答案恒为 1，用来检查边界分支。" },
        { label: "反直觉：m=6, n=6", value: "6,6", explanation: "36 个格子，右下角 252；路径数比格子数增长快得多。" },
      ],
      inputHint: {
        hint: "输入两个正整数 m,n，用逗号分隔，表示网格的行数与列数。",
        placeholder: "例如：3,7",
        example: "3,7",
        limits: "m、n 为 1~8 的整数且 m×n 不超过 36；空串、非整数、超过范围、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0062Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: notesFrom(PY_T, [
          ["def unique_paths", "函数入口：m 行 n 列。"],
          ["dp = [[0]", "二维表全部初始化为 0。"],
          ["for i in range(m)", "逐行遍历。"],
          ["for j in range(n)", "逐列遍历。"],
          ["if i == 0", "边界判断：第一行或第一列。"],
          ["dp[i][j] = 1", "边界只有一条直路。"],
          ["dp[i][j] = dp[i - 1][j] + dp[i][j - 1]", "上面加左边。"],
          ["return dp[m - 1][n - 1]", "返回右下角答案。"],
        ]),
        js: notesFrom(JS_T, [
          ["function uniquePaths", "函数入口。"],
          ["const dp = Array.from(", "构造 m×n 的二维数组并填 0。"],
          ["for (let i = 0", "行循环。"],
          ["for (let j = 0", "列循环。"],
          ["if (i === 0", "边界判断。"],
          ["dp[i][j] = 1;", "边界写 1。"],
          ["dp[i][j] = dp[i - 1][j] + dp[i][j - 1];", "两个来源相加。"],
          ["return dp[m - 1][n - 1];", "返回答案。"],
        ]),
      },
      generateSteps: traceSteps,
      invariantText: "不变量：填到 (i,j) 时，上面与左边的所有格子都已是正确路径数，且边界格恒为 1。",
      quizPromptCount: 1,
      ariaLabel: "不同路径二维 DP 动画舞台：当前格、上面与左边两个依赖、公式与答案。",
    },
    {
      id: "scene-contrast-1d",
      title: "对照：一维滚动数组",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "只保留一行：长度 n 的数组初始全为 1，按 i 从 1 到 m-1 逐行扫描，每个 j 执行 dp[j] += dp[j-1]。场景逐帧显示 dp[j] 的旧值（来自上面）与 dp[j-1] 的新值（来自左边），并与二维表对照，最终得到与右下角相同的答案。",
      presets: [
        { label: "常规：m=3, n=7", value: "3,7", explanation: "更新 12 次，最终数组为 1、7、28，最后一项就是答案。" },
        { label: "边界：m=1, n=8", value: "1,8", explanation: "外层一次也不执行，数组保持全 1，答案 1。" },
        { label: "反直觉：m=6, n=6", value: "6,6", explanation: "更新 25 次，最终 252；一行数组要承受 6 行的累计信息。" },
      ],
      inputHint: {
        hint: "输入两个正整数 m,n，与主场景格式一致。",
        placeholder: "例如：3,7",
        example: "3,7",
        limits: "m、n 为 1~8 的整数且 m×n 不超过 36；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0062Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: notesFrom(PY_C, [
          ["def unique_paths_1d", "一维版本入口。"],
          ["dp = [1] * n", "一行全部初始化为 1。"],
          ["for i in range(1, m)", "从第二行开始。"],
          ["for j in range(1, n)", "每行从左到右。"],
          ["dp[j] = dp[j] + dp[j - 1]", "旧值加上左边新值。"],
          ["return dp[n - 1]", "最后一项就是答案。"],
        ]),
        js: notesFrom(JS_C, [
          ["function uniquePaths1d", "一维版本入口。"],
          ["new Array(n).fill(1)", "构造全 1 数组。"],
          ["for (let i = 1", "行循环。"],
          ["for (let j = 1", "列循环。"],
          ["dp[j] += dp[j - 1];", "原地累加。"],
          ["return dp[n - 1];", "返回答案。"],
        ]),
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：每轮 j 扫描到一半时，dp[0..j-1] 是当前行的值，dp[j..n-1] 仍是上一行的值。",
      quizPromptCount: 1,
      ariaLabel: "不同路径一维滚动动画舞台：dp 数组、j 指针与左右两个来源值。",
    },
  ],

  pitfalls: [
    {
      title: "边界忘写 1 或写成 0",
      badHtml: "<p>错误做法：dp 全初始化为 0，直接对所有格子套转移公式。</p>",
      goodHtml: "<p>正确做法：先把第 0 行与第 0 列写成 1，再处理内部格。</p>",
      badCode: "const dp = Array.from({ length: m }, () => new Array(n).fill(0));\nfor (let i = 0; i < m; i += 1)\n  for (let j = 0; j < n; j += 1)\n    dp[i][j] = (dp[i - 1][j] || 0) + (dp[i][j - 1] || 0);",
      goodCode: "for (let i = 0; i < m; i += 1) dp[i][0] = 1;\nfor (let j = 0; j < n; j += 1) dp[0][j] = 1;\nfor (let i = 1; i < m; i += 1)\n  for (let j = 1; j < n; j += 1)\n    dp[i][j] = dp[i - 1][j] + dp[i][j - 1];",
      why: "边界没有两个来源，若套公式会读到越界或 0；把它们设为 1 才能让内部格继承“直路只有一条”的事实。",
    },
    {
      title: "一维滚动时倒序遍历",
      badHtml: "<p>错误做法：一维数组按 j 从 n-1 到 1 更新。</p>",
      goodHtml: "<p>正确做法：j 从 1 到 n-1，从左往右更新。</p>",
      badCode: "for (let j = n - 1; j >= 1; j -= 1) {\n  dp[j] += dp[j - 1]; // dp[j-1] 还是上一行的旧值\n}",
      goodCode: "for (let j = 1; j < n; j += 1) {\n  dp[j] += dp[j - 1]; // dp[j-1] 已是当前行新值\n}",
      why: "这里需要的是当前行左边的值；倒序会让 dp[j-1] 停留在上一行，相当于少加了从左边来的路径，答案偏小。这与 0-1 背包的倒序要求正好相反。",
    },
    {
      title: "行列写反或返回错位置",
      badHtml: "<p>错误做法：循环写成 j 外层、i 内层，或返回 dp[n-1][m-1]。</p>",
      goodHtml: "<p>正确做法：按 i 行、j 列遍历，返回 dp[m-1][n-1]。</p>",
      badCode: "for (let j = 0; j < n; j += 1)\n  for (let i = 0; i < m; i += 1) dp[i][j] = dp[i - 1][j] + dp[i][j - 1];\nreturn dp[n - 1][m - 1];",
      goodCode: "for (let i = 0; i < m; i += 1)\n  for (let j = 0; j < n; j += 1) dp[i][j] = dp[i - 1][j] + dp[i][j - 1];\nreturn dp[m - 1][n - 1];",
      why: "恰好对正方形网格不报错，但长方形网格会越界或答错；行列顺序与维度必须和输入一一对应。",
    },
  ],

  interview: [
    {
      question: "为什么不同路径的答案等于组合数 C(m+n-2, m-1)？",
      answer: "任何一条路径都恰好走 m+n-2 步，其中 m-1 步向下、n-1 步向右；只要决定哪几步向下，路线就唯一确定了，所以方案数是 C(m+n-2, m-1)。",
      followUp: "如果网格里有障碍物，组合数公式还成立吗？该怎么改？",
    },
    {
      question: "一维滚动为什么从左到右，而 0-1 背包必须从右到左？",
      answer: "这里 dp[j] 需要本行刚更新的 dp[j-1]（左边），所以正序；0-1 背包每个物品只能用一次，必须读上一轮的旧值，所以倒序。判断方向的关键是看转移依赖的是“新值”还是“旧值”。",
      followUp: "完全背包为什么又回到正序？",
    },
    {
      question: "如果只能向下或向右且要求路径带权最小，状态怎么改？",
      answer: "把求和换成取最小：dp[i][j] = min(dp[i-1][j], dp[i][j-1]) + grid[i][j]，边界用累加而不是 1；这正是下一题最小路径和。",
      followUp: "如何回溯出一条具体的最优路径？",
    },
  ],

  quiz: [
    {
      question: "dp[2][3] 的来源是哪两个格子？",
      options: ["(1,3) 与 (2,2)", "(2,4) 与 (3,3)", "(1,2) 与 (3,2)", "只有 (1,3)"],
      answerIndex: 0,
      explanation: "到达 (2,3) 的最后一步只能从上面 (1,3) 或左边 (2,2) 进入。",
    },
    {
      question: "边界 dp[0][j] 为什么恒为 1？",
      options: ["因为 j 从 0 开始", "因为贴着上边只能一路向右，只有一条路", "因为第一行不参与计算", "因为组合数 C(n,0)=n"],
      answerIndex: 1,
      explanation: "第 0 行没有向上的入口，只能一直向右走，路线唯一。",
    },
    {
      question: "一维滚动时 dp[j] 在更新前代表什么？",
      options: ["当前行左边的值", "上一行同一列的值", "右下角的答案", "dp[j-1] 的副本"],
      answerIndex: 1,
      explanation: "尚未被本行覆盖，所以它还是上一行同一列的值，对应二维表的 dp[i-1][j]。",
    },
    {
      question: "3×7 网格的答案是多少？",
      options: ["21", "28", "35", "56"],
      answerIndex: 1,
      explanation: "C(8,2)=28；也可以从 dp 表最后一行 1、7、28 读出。",
    },
    {
      question: "若把边界初始化成 0，会发生什么？",
      options: ["答案不变", "答案全为 0", "程序崩溃", "只有第一行错"],
      answerIndex: 1,
      explanation: "所有内部格都从边界累加而来，边界为 0 会让整张表都是 0。",
    },
  ],

  relatedProblems: [
    { id: "lc0064", reason: "同为网格路径 DP，只是把路径计数换成最小路径和，转移从相加变成取最小再加当前格。" },
    { id: "lc0070", reason: "爬楼梯也是一维滚动递推的典型题，可以对照“一行数组保存前两项”的空间压缩思路。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
