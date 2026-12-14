/* ==========================================================================
   lc0118.js — LeetCode Hot 100 内容模块（杨辉三角）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：二维表逐行填三角；contrast：一维数组倒序更新同一行
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0118Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入一个正整数 numRows，例如：5" };
    }
    if (text.length > 40) {
      return { ok: false, error: "输入过长：只需要一个 1~12 的整数 numRows。" };
    }
    if (!/^\d+$/.test(text)) {
      return { ok: false, error: `“${text}” 不是非负整数，请输入 1~12 的整数。` };
    }
    const rows = Number(text);
    if (!Number.isSafeInteger(rows) || rows < 1) {
      return { ok: false, error: "numRows 必须是至少为 1 的整数。" };
    }
    if (rows > 12) {
      return { ok: false, error: "为便于动画演示，numRows 最多 12；更大的行数算法同样成立。" };
    }
    return { ok: true, data: { rows } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入一个 1~12 的整数。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def generate(num_rows):",
  "    triangle = []",
  "    for r in range(num_rows):",
  "        row = [1] * (r + 1)",
  "        for c in range(1, r):",
  "            row[c] = triangle[r - 1][c - 1] + triangle[r - 1][c]",
  "        triangle.append(row)",
  "    return triangle",
].join("\n");

const JS_TRACE = [
  "function generate(numRows) {",
  "  const triangle = [];",
  "  for (let r = 0; r < numRows; r += 1) {",
  "    const row = new Array(r + 1).fill(1);",
  "    for (let c = 1; c < r; c += 1) {",
  "      row[c] = triangle[r - 1][c - 1] + triangle[r - 1][c];",
  "    }",
  "    triangle.push(row);",
  "  }",
  "  return triangle;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def row_k(k):",
  "    row = [1] * (k + 1)",
  "    for i in range(1, k):",
  "        for j in range(i, 0, -1):",
  "            row[j] = row[j] + row[j - 1]",
  "    return row",
].join("\n");

const JS_CONTRAST = [
  "function rowK(k) {",
  "  const row = new Array(k + 1).fill(1);",
  "  for (let i = 1; i < k; i += 1) {",
  "    for (let j = i; j > 0; j -= 1) {",
  "      row[j] = row[j] + row[j - 1];",
  "    }",
  "  }",
  "  return row;",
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

function triangleVisual(triangle, r, c, deps) {
  const rows = triangle.length;
  let cols = 1;
  for (const row of triangle) cols = Math.max(cols, row.length);
  const cells = [];
  for (let i = 0; i < rows; i += 1) {
    const line = [];
    for (let j = 0; j < cols; j += 1) {
      const raw = triangle[i] && triangle[i][j];
      const isDep = Array.isArray(deps) && deps.some((d) => d.row === i && d.col === j);
      line.push({
        value: raw === undefined ? "" : String(raw),
        state: i === r && j === c ? "active" : isDep ? "swap" : raw !== undefined ? "done" : "idle",
      });
    }
    cells.push(line);
  }
  const a = r >= 1 && triangle[r - 1] ? triangle[r - 1][c - 1] : undefined;
  const b = r >= 1 && triangle[r - 1] ? triangle[r - 1][c] : undefined;
  return {
    type: "matrix-dp",
    colHeaders: Array.from({ length: cols }, (_, j) => `c${j}`),
    rowHeaders: Array.from({ length: rows }, (_, i) => `r${i}`),
    cells,
    currentCell: r >= 0 ? { row: r, col: Math.max(0, Math.min(cols - 1, c)) } : undefined,
    dependencies: deps || [],
    formulaText:
      a !== undefined && b !== undefined
        ? `C(${r},${c}) = C(${r - 1},${c - 1}) + C(${r - 1},${c}) = ${a} + ${b} = ${a + b}`
        : `杨辉三角第 ${r} 行：首尾为 1，共 ${r + 1} 个数`,
  };
}

function rowVisual(row, j, n) {
  return {
    type: "array",
    items: row.map((v, idx) => ({
      value: String(v),
      label: String(idx),
      state: idx === j ? "active" : idx === j - 1 ? "swap" : idx < j ? "done" : "idle",
    })),
    pointers: j >= 0 ? [{ index: j, name: "j", color: "a" }] : [],
    auxRows: [
      { title: "row[j]", items: [j >= 0 ? String(row[j]) : "-"] },
      { title: "row[j-1]", items: [j >= 1 ? String(row[j - 1]) : "-"] },
      { title: "长度", items: [String(n)] },
    ],
  };
}

/* ------------------------------ trace：二维表 ------------------------------ */

function traceSteps(data) {
  const rows = data.rows;
  const steps = [];
  const triangle = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：要生成 ${rows} 行`,
    description: `准备一个空的 triangle 列表，第 r 行将有 r+1 个数；总共要写入 ${(rows * (rows + 1)) / 2} 个格子，每个格子只由上一行的两个邻居决定。`,
    codeLines: { py: [lineOf(PY_T, "triangle = []")], js: [lineOf(JS_T, "const triangle = []")] },
    variables: [
      { name: "numRows", value: String(rows), changed: true },
      { name: "已生成行", value: "0", changed: false },
    ],
    visual: triangleVisual(triangle.length ? triangle : [[1]], -1, -1, []),
  });

  for (let r = 0; r < rows; r += 1) {
    const row = new Array(r + 1).fill(1);
    triangle.push(row);
    push({
      title: `第 ${r} 行：先放 ${r + 1} 个 1`,
      description: `第 ${r} 行长度为 ${r + 1}；最左和最右都固定为 1，中间的 ${Math.max(0, r - 1)} 个位置稍后用上一行相加得到，此时 triangle 已有 ${triangle.length} 行。`,
      codeLines: { py: [lineOf(PY_T, "row = [1]")], js: [lineOf(JS_T, "new Array(r + 1)")] },
      variables: [
        { name: "r", value: String(r), changed: true },
        { name: "行长", value: String(r + 1), changed: true },
      ],
      visual: triangleVisual(triangle, r, 0, []),
    });

    push({
      title: `第 ${r} 行：确认首尾为 1`,
      description: `row[0] 与 row[${r}] 都是 1；它们是边界，不参与加法。第 0 行只有 1 个数，第 1 行有两个 1，所以从第 2 行才出现第一个中间值。`,
      codeLines: { py: [lineOf(PY_T, "row = [1]")], js: [lineOf(JS_T, "new Array(r + 1)")] },
      variables: [
        { name: "row[0]", value: "1", changed: false },
        { name: `row[${r}]`, value: "1", changed: false },
      ],
      visual: triangleVisual(triangle, r, r, []),
    });

    for (let c = 1; c < r; c += 1) {
      const left = triangle[r - 1][c - 1];
      const right = triangle[r - 1][c];
      const deps = [
        { row: r - 1, col: c - 1, label: "左肩" },
        { row: r - 1, col: c, label: "右肩" },
      ];
      push({
        title: `r=${r}, c=${c}：读取肩上两数 ${left} 与 ${right}`,
        description: `第 ${r} 行第 ${c} 个位置的上方，是第 ${r - 1} 行的第 ${c - 1} 个（${left}）和第 ${c} 个（${right}）；两个箭头从上一行指向当前格，说明依赖只跨一行。`,
        codeLines: { py: [lineOf(PY_T, "row[c] = triangle")], js: [lineOf(JS_T, "row[c] = triangle")] },
        variables: [
          { name: "r / c", value: `${r} / ${c}`, changed: true },
          { name: "左肩", value: String(left), changed: true },
          { name: "右肩", value: String(right), changed: true },
        ],
        visual: triangleVisual(triangle, r, c, deps),
      });

      triangle[r][c] = left + right;
      const frame = {
        title: `写入 row[${c}] = ${left} + ${right} = ${left + right}`,
        description: `第 ${r} 行变成 [${triangle[r].join(", ")}]；这个值等于 ${left} + ${right}，也就是组合数 C(${r},${c})，它只由上一行决定，写好之后不会再改。`,
        codeLines: { py: [lineOf(PY_T, "row[c] = triangle")], js: [lineOf(JS_T, "row[c] = triangle")] },
        variables: [
          { name: `row[${c}]`, value: String(triangle[r][c]), changed: true },
          { name: "当前行", value: triangle[r].join(","), changed: true },
        ],
        visual: triangleVisual(triangle, r, c, deps),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        frame.quizPrompt = {
          question: `第 ${r} 行第 ${c} 个数应该由谁相加得到？`,
          options: [
            `上一行的 ${left} 与 ${right}`,
            `同一行的 ${triangle[r][c - 1]} 与 ${triangle[r][c + 1] === undefined ? "空" : triangle[r][c + 1]}`,
            `固定的 1 + 1`,
          ],
          answerIndex: 0,
          explanation: `杨辉三角的每个内部格等于肩上两数之和，这里是 ${left} + ${right} = ${left + right}。`,
        };
      }
      push(frame);
    }

    push({
      title: `第 ${r} 行完成：[${row.join(", ")}]`,
      description: `把第 ${r} 行加入 triangle，共 ${row.length} 个数；它们的和是 ${row.reduce((a, b) => a + b, 0)}，行内左右对称，下一行会用到这一行的每一对相邻数。`,
      codeLines: { py: [lineOf(PY_T, "triangle.append")], js: [lineOf(JS_T, "triangle.push")] },
      variables: [
        { name: "已完成行", value: String(triangle.length), changed: true },
        { name: "行和", value: String(row.reduce((a, b) => a + b, 0)), changed: true },
      ],
      visual: triangleVisual(triangle, r, r, []),
    });
  }

  const last = triangle[triangle.length - 1];
  const closers = [
    {
      title: "行边界：首尾恒为 1",
      description: `每一行都是 1 开头、1 结尾；它们代表“从 ${rows} 个元素里选 0 个或全选”只有一种方式，因此不需要从上一行取数。`,
      py: "row = [1]", js: "new Array(r + 1)",
    },
    {
      title: "对称性：C(r,c) = C(r,r-c)",
      description: `最后一行 [${last.join(", ")}] 左右对称：第 1 个与倒数第 1 个都是 ${last[1] === undefined ? 1 : last[1]}，第 2 个与倒数第 2 个都是 ${last[2] === undefined ? 1 : last[2]}；从 ${rows} 个里选 c 个和选 r-c 个是一一对应的。`,
      py: "row[c] = triangle", js: "row[c] = triangle",
    },
    {
      title: "与组合数的关系",
      description: `第 r 行第 c 个数正是 C(r,c)；本行最大的是中间那个 ${Math.max(...last)}，它对应从 ${rows - 1} 个里选一半，也是组合数增长最快的位置。`,
      py: "return triangle", js: "return triangle",
    },
    {
      title: "为什么每格只依赖上一行",
      description: `第 ${rows - 1} 行的每个值只读取第 ${rows - 2} 行的相邻两项，更早的行已经不会再被访问；这保证了可以按行从上到下依次计算。`,
      py: "row[c] = triangle", js: "row[c] = triangle",
    },
    {
      title: "复杂度：O(numRows²)",
      description: `共 ${(rows * (rows + 1)) / 2} 个格子，每个格子一次加法，时间 O(numRows²)；二维三角形本身就要保存这么多数，空间也是 O(numRows²)。`,
      py: "return triangle", js: "return triangle",
    },
    {
      title: "一维写法预告",
      description: `若只想要第 ${rows - 1} 行，可以把上一行的结果放在一个长度 ${rows} 的数组里，从右往左倒序更新，就能避免覆盖还没用到的旧值。`,
      py: "triangle.append", js: "triangle.push",
    },
    {
      title: "边界：numRows = 1",
      description: `当 numRows=1 时只生成第 0 行 [1]，循环里的内层一次也不执行；返回的二维数组长度为 1、第一行长度为 1。`,
      py: "for r in range", js: "for (let r = 0",
    },
    {
      title: "结果检查",
      description: `最终共 ${triangle.length} 行，最后一行长度 ${last.length}、和 ${last.reduce((a, b) => a + b, 0)}；每行长度依次为 ${triangle.map((row) => row.length).join(", ")}。`,
      py: "return triangle", js: "return triangle",
    },
    {
      title: "相邻两行的和翻倍",
      description: `第 r 行的和等于 2 的 r 次方：第 0 行和 1，第 ${rows - 1} 行和 ${last.reduce((a, b) => a + b, 0)} = 2^${rows - 1}；因为每个数会被下一行左右各加一次。`,
      py: "row[c] = triangle", js: "row[c] = triangle",
    },
    {
      title: "动画结束",
      description: `所有 ${rows} 行都已生成，函数返回包含 ${(rows * (rows + 1)) / 2} 个数的二维数组；每一格都能在三角里找到对应的组合数位置。`,
      py: "return triangle", js: "return triangle",
    },
  ];

  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "已完成行", value: String(triangle.length), changed: false }],
      visual: triangleVisual(triangle, triangle.length - 1, triangle.length - 1, []),
    });
  }

  return steps;
}

/* ------------------------------ contrast：一维倒序 ------------------------------ */

function contrastSteps(data) {
  const rows = data.rows;
  const k = rows - 1;
  const steps = [];
  const row = new Array(k + 1).fill(1);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：长度 ${k + 1} 的数组`,
    description: `目标是只生成第 ${k} 行（共 ${k + 1} 个数），先全部填 1；之后按 i=1..${Math.max(0, k - 1)} 一轮轮更新，每轮只改动下标 1..i。`,
    codeLines: { py: [lineOf(PY_C, "row = [1]")], js: [lineOf(JS_C, "new Array(k + 1)")] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "row", value: row.join(","), changed: true },
    ],
    visual: rowVisual(row, -1, k + 1),
  });

  for (let i = 1; i < k; i += 1) {
    push({
      title: `第 ${i} 轮：只更新下标 ${i} 到 1`,
      description: `第 ${i} 轮结束后，row 的前 ${i + 1} 个数正好是第 ${i} 行的值；本轮从 j=${i} 倒着走到 j=1，每个 row[j] 都加上它左边的旧值。`,
      codeLines: { py: [lineOf(PY_C, "for i in range")], js: [lineOf(JS_C, "for (let i = 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "row", value: row.join(","), changed: false },
      ],
      visual: rowVisual(row, i, k + 1),
    });

    for (let j = i; j > 0; j -= 1) {
      const before = row[j];
      const left = row[j - 1];
      push({
        title: `j=${j}：读取 row[${j}]=${before} 与 row[${j - 1}]=${left}`,
        description: `倒序时 row[${j - 1}] 还是上一轮的旧值 ${left}，正是第 ${i - 1} 行第 ${j - 1} 个数；如果正序扫描，这个位置会先被更新成新值，导致 ${before} + ${left} 被重复累加。`,
        codeLines: { py: [lineOf(PY_C, "row[j] = row[j]")], js: [lineOf(JS_C, "row[j] = row[j]")] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "row[j]", value: String(before), changed: false },
          { name: "row[j-1]", value: String(left), changed: false },
        ],
        visual: rowVisual(row, j, k + 1),
      });

      row[j] = before + left;
      const writeFrame = {
        title: `写入 row[${j}] = ${before} + ${left} = ${row[j]}`,
        description: `更新后 row = [${row.join(", ")}]；因为从右往左走，右边的格子已经处理完，左边的旧值还没被覆盖，所以每个数恰好被加一次。`,
        codeLines: { py: [lineOf(PY_C, "row[j] = row[j]")], js: [lineOf(JS_C, "row[j] = row[j]")] },
        variables: [
          { name: `row[${j}]`, value: String(row[j]), changed: true },
          { name: "row", value: row.join(","), changed: true },
        ],
        visual: rowVisual(row, j, k + 1),
      };
      if (!steps.some((s) => s.quizPrompt)) {
        writeFrame.quizPrompt = {
          question: `这一轮为什么要先算 j=${j}，而不是从 j=1 开始？`,
          options: [
            `因为要先用 row[${j - 1}]=${left} 的旧值，倒序能避免它被本轮覆盖`,
            "因为大的下标一定更小",
            "因为数组只能从右往左读",
          ],
          answerIndex: 0,
          explanation: `row[${j}] 依赖左边的旧值；若正序，row[${j - 1}] 会先被更新成新值，导致重复累加。`,
        };
      }
      push(writeFrame);
    }
  }

  const closers = [
    {
      title: "正序为什么错",
      description: `若 j 从 1 到 ${k} 正序更新，row[1] 先变成新值，计算 row[2] 时就会把新值再加一遍，等于把同一项用了两次；倒序保证读到的左边值仍是旧行。`,
      py: "for j in range", js: "for (let j = i",
    },
    {
      title: "结果与二维表一致",
      description: `最终 row = [${row.join(", ")}]，与逐行二维填表得到的第 ${k} 行完全相同，但只用了 ${k + 1} 个格子。`,
      py: "return row", js: "return row",
    },
    {
      title: "空间复杂度",
      description: `一维数组长度 ${k + 1}，空间 O(k)；二维表要保存 ${(rows * (rows + 1)) / 2} 个数，这里只保留一行。`,
      py: "return row", js: "return row",
    },
    {
      title: "时间复杂度",
      description: `更新次数为 1+2+...+${Math.max(0, k - 1)} = ${((Math.max(0, k - 1) * Math.max(0, k)) / 2)}，时间 O(k²)，与二维填表相同，只是常数更小。`,
      py: "row[j] = row[j]", js: "row[j] = row[j]",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "row", value: row.join(","), changed: false }],
      visual: rowVisual(row, -1, k + 1),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 row = [${row.join(", ")}]，长度 ${k + 1}，与第 ${k} 行的理论值一致；小输入时更新次数少，但每个下标仍然只被正确累加一次。`,
      codeLines: { py: [lineOf(PY_C, "return row")], js: [lineOf(JS_C, "return row")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: rowVisual(row, -1, k + 1),
    });
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="杨辉三角肩上两数之和">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">每一格 = 上一行左肩 + 右肩，例如 6 = 3 + 3</text>
  <g fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)">
    <rect x="353" y="60" width="54" height="28" rx="6"/>
    <rect x="322" y="108" width="54" height="28" rx="6"/><rect x="384" y="108" width="54" height="28" rx="6"/>
    <rect x="291" y="156" width="54" height="28" rx="6"/><rect x="353" y="156" width="54" height="28" rx="6"/><rect x="415" y="156" width="54" height="28" rx="6"/>
    <rect x="260" y="204" width="54" height="28" rx="6"/><rect x="322" y="204" width="54" height="28" rx="6"/><rect x="384" y="204" width="54" height="28" rx="6"/><rect x="446" y="204" width="54" height="28" rx="6"/>
  </g>
  <g fill="var(--text-primary)" font-size="13" text-anchor="middle">
    <text x="380" y="79">1</text>
    <text x="349" y="127">1</text><text x="411" y="127">1</text>
    <text x="318" y="175">1</text><text x="380" y="175">2</text><text x="442" y="175">1</text>
    <text x="287" y="223">1</text><text x="349" y="223">3</text><text x="411" y="223">3</text><text x="473" y="223">1</text>
  </g>
  <g data-hotspot="hs-cell">
    <rect x="229" y="252" width="54" height="30" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="256" y="272" text-anchor="middle" font-size="13" fill="var(--text-primary)">1</text>
    <rect x="291" y="252" width="54" height="30" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="318" y="272" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
    <rect x="353" y="252" width="54" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="3"/>
    <text x="380" y="272" text-anchor="middle" font-size="13" fill="var(--text-primary)">6</text>
    <rect x="415" y="252" width="54" height="30" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="442" y="272" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
    <rect x="477" y="252" width="54" height="30" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="504" y="272" text-anchor="middle" font-size="13" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-parents">
    <line x1="349" y1="232" x2="370" y2="252" stroke="var(--algo-ptr-a)" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="411" y1="232" x2="390" y2="252" stroke="var(--algo-ptr-b)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 + 3 = 6，两条虚线就是两个来源</text>
  </g>
  <g data-hotspot="hs-row-edge">
    <text x="100" y="272" text-anchor="middle" font-size="11" fill="var(--text-muted)">行首</text>
    <text x="640" y="272" text-anchor="middle" font-size="11" fill="var(--text-muted)">行尾</text>
  </g>
  <g data-hotspot="hs-symmetry">
    <text x="380" y="334" text-anchor="middle" font-size="11" fill="var(--accent)">左右对称：4 与 4、1 与 1 一一对应</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="一维数组倒序更新">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">只保留一行：[1,4,6,4,1]，从右往左更新</text>
  <g data-hotspot="hs-1d-row">
    <rect x="120" y="76" width="100" height="48" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="170" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="240" y="76" width="100" height="48" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="290" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="360" y="76" width="100" height="48" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="410" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">6</text>
    <rect x="480" y="76" width="100" height="48" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="530" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="600" y="76" width="100" height="48" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="650" y="106" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <text x="380" y="146" text-anchor="middle" font-size="11" fill="var(--text-muted)">下标 0 ~ 4，j 从右往左走</text>
  </g>
  <g data-hotspot="hs-forward-bad">
    <rect x="60" y="170" width="310" height="80" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="215" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">正序：j=1 先用新值</text>
    <text x="215" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">row[2] += row[1] 时 row[1] 已被污染</text>
    <text x="215" y="238" text-anchor="middle" font-size="11" fill="var(--text-muted)">结果偏大，同一项被加两次</text>
  </g>
  <g data-hotspot="hs-reverse-good">
    <rect x="390" y="170" width="310" height="80" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="545" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">倒序：j 从 i 到 1</text>
    <text x="545" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">读到的 row[j-1] 仍是旧行</text>
    <text x="545" y="238" text-anchor="middle" font-size="11" fill="var(--text-muted)">每项只加一次，结果正确</text>
  </g>
  <g data-hotspot="hs-why-reverse">
    <rect x="60" y="270" width="640" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="293" text-anchor="middle" font-size="13" fill="var(--text-primary)">和 0-1 背包一维压缩同理：倒序保证用的是“上一行”的旧值</text>
    <text x="380" y="313" text-anchor="middle" font-size="11" fill="var(--text-secondary)">二维表天然分行，一维表必须靠遍历顺序区分新旧</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="杨辉三角行边界">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">第 5 行共 6 个数：首尾固定为 1，中间由上一行相加</text>
  <g data-hotspot="hs-left-edge">
    <rect x="100" y="86" width="80" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text>
    <text x="140" y="160" text-anchor="middle" font-size="11" fill="var(--text-muted)">行首</text>
  </g>
  <g data-hotspot="hs-right-edge">
    <rect x="580" y="86" width="80" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="620" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text>
    <text x="620" y="160" text-anchor="middle" font-size="11" fill="var(--text-muted)">行尾</text>
  </g>
  <g data-hotspot="hs-mid-cells">
    <rect x="196" y="86" width="80" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="236" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">5</text>
    <rect x="292" y="86" width="80" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="332" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">10</text>
    <rect x="388" y="86" width="80" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="428" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">10</text>
    <rect x="484" y="86" width="80" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="524" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">5</text>
    <text x="380" y="160" text-anchor="middle" font-size="11" fill="var(--text-muted)">4 个内部值 = 上一行相邻两项之和</text>
  </g>
  <g data-hotspot="hs-row-len">
    <rect x="100" y="200" width="560" height="60" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 r 行长度恒为 r+1：第 5 行有 6 个数</text>
    <text x="380" y="246" text-anchor="middle" font-size="11" fill="var(--text-secondary)">总和 32 = 2^5，每行和都是上一行的两倍</text>
  </g>
  <g data-hotspot="hs-combo">
    <rect x="100" y="282" width="560" height="42" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 5 行就是 C(5,k)：1、5、10、10、5、1</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="杨辉三角对称性">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">第 6 行 [1,6,15,20,15,6,1]：C(6,k) = C(6,6-k)</text>
  <g data-hotspot="hs-pair">
    <rect x="96" y="80" width="72" height="46" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="132" y="109" text-anchor="middle" font-size="14" fill="var(--text-primary)">6</text>
    <rect x="592" y="80" width="72" height="46" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="628" y="109" text-anchor="middle" font-size="14" fill="var(--text-primary)">6</text>
    <line x1="168" y1="103" x2="592" y2="103" stroke="var(--algo-swap-border)" stroke-width="1.5" stroke-dasharray="6 5"/>
    <text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">C(6,1) = C(6,5) = 6</text>
  </g>
  <g data-hotspot="hs-palindrome">
    <rect x="188" y="150" width="72" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="224" y="179" text-anchor="middle" font-size="14" fill="var(--text-primary)">15</text>
    <rect x="500" y="150" width="72" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="536" y="179" text-anchor="middle" font-size="14" fill="var(--text-primary)">15</text>
    <line x1="260" y1="173" x2="500" y2="173" stroke="var(--algo-done-border)" stroke-width="1.5" stroke-dasharray="6 5"/>
  </g>
  <g data-hotspot="hs-odd-center">
    <rect x="344" y="220" width="72" height="46" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="249" text-anchor="middle" font-size="14" fill="var(--text-primary)">20</text>
    <text x="380" y="288" text-anchor="middle" font-size="11" fill="var(--text-secondary)">行长为 7，中心 C(6,3) 没有配对者，独自最大</text>
  </g>
  <g data-hotspot="hs-formula">
    <rect x="60" y="300" width="640" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="322" text-anchor="middle" font-size="12" fill="var(--text-primary)">选 k 个等于“留下 6-k 个”，所以左右必然对称</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0118",
  number: 118,
  title: "杨辉三角",
  difficulty: "简单",
  categoryId: "dp",
  order: 82,
  oneLiner: "每一格等于上一行左右两肩之和，行首行尾固定为 1，按行填表即可。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定行数 numRows，生成杨辉三角的前 numRows 行并返回。第 0 行是 [1]；之后每一行的第一个和最后一个数都是 1，中间的每个数等于上一行它左上方与右上方两个数之和。第 r 行恰好有 r+1 个数。</p><p>也可以从组合数理解：第 r 行第 c 个数等于从 r 个元素里选 c 个的方案数 C(r,c)，而 C(r,c)=C(r-1,c-1)+C(r-1,c)，这正是“肩上两数之和”的数学依据。</p>",
    examples: [
      {
        input: "numRows = 5",
        output: "[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]]",
        explanation: "第 4 行的 6 来自第 3 行的 3 与 3；每行首尾都是 1，行长依次为 1 到 5。",
      },
      {
        input: "numRows = 1",
        output: "[[1]]",
        explanation: "只有第 0 行，一个数 1；没有内部格，内层循环一次也不执行。",
      },
      {
        input: "numRows = 3",
        output: "[[1],[1,1],[1,2,1]]",
        explanation: "第 2 行中间的 2 = 第 1 行的 1 + 1；第 2 行首尾仍是 1，共 3 个数。",
      },
    ],
    constraints: [
      "1 <= numRows <= 30：行数有上限，答案是一个二维数组，元素总数为 numRows(numRows+1)/2，30 行时共 465 个数。",
      "每行首尾必须是 1：边界没有两个肩，不能从上一行取数，否则会越界。",
      "第 r 行长度必须是 r+1：长度由行号唯一决定，写错会导致下一行取到 undefined。",
      "数值随行数增大：第 29 行中间的数接近 7.7 亿，仍在 32 位整数范围内，但用浮点数计算组合数会损失精度，所以逐行相加更稳。",
      "动画演示限制 1~12 行：帧数有上限，算法本身对 30 行同样成立。",
    ],
    terms: [
      "杨辉三角：第 r 行是二项式 (a+b)^r 展开的系数。",
      "肩上两数：上一行下标 c-1 与 c 的两个数。",
      "行边界：每行下标 0 与 r 的位置，恒为 1。",
      "倒序更新：一维数组从右往左改，避免读到本轮的新值。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：每个格子只依赖上一行的两个格子，且行与行之间有清晰的先后顺序，这是标准的表格型动态规划；不用搜索，也不用阶乘。",
    "第 2 层 · 不变量（invariant）：填第 r 行时，第 r-1 行已经完整且正确；第 r 行第 c 格等于 triangle[r-1][c-1] + triangle[r-1][c]，行首行尾直接是 1。",
    "第 3 层 · 结构（structure）：二维数组最直观；若只保留一行，用一个长度 numRows 的数组并从右往左更新，空间降到 O(numRows)。",
  ],

  analogyHtml:
    "<p>生活类比：一队人站成三角形报数，每个人只把自己左肩和右肩上的两个数相加，然后报给下一排。最外侧的人没有两个肩膀，就固定报 1。因为每一排只依赖前一排，队长可以从上往下一排排抄写，不需要回头修改已经报过的数字。若只在一张纸上滚动记录，就必须从右往左写，否则右边的人会读到已经被改过的新数字。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每格单独算组合数</div><div class=\"compare-body\"><ul><li>对每个 (r,c) 用阶乘公式计算 C(r,c)=r!/(c!(r-c)!)。</li><li>阶乘数值巨大，浮点计算会损失精度，整数实现又要大整数乘法。</li><li>相邻格子共享大量因子，却被反复从头算，时间高且实现复杂。</li></ul><div class=\"compare-highlight\">冗余来源：C(r,c) 与 C(r,c+1) 共享分子分母的大部分乘积。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：逐行相加填表</div><div class=\"compare-body\"><ul><li>每格一次加法，整张三角共 numRows(numRows+1)/2 次。</li><li>只用整数加法，结果精确，不涉及阶乘与除法。</li><li>一维倒序还能把空间从 O(numRows²) 降到 O(numRows)。</li></ul><div class=\"compare-highlight\">优化依据：C(r,c)=C(r-1,c-1)+C(r-1,c)，上一行的结果可以复用。</div></div></div>",

  insightHtml:
    "<p>状态定义：triangle[r][c] 表示第 r 行第 c 个数。</p><p>转移：triangle[r][c] = triangle[r-1][c-1] + triangle[r-1][c]（1<=c<r），边界 triangle[r][0]=triangle[r][r]=1。</p><p>为什么正确：从 r 个元素中选 c 个，按“第 r 个元素选不选”分成两类：不选它，要从剩下 r-1 个里选 c 个（C(r-1,c)）；选它，要从剩下 r-1 个里再选 c-1 个（C(r-1,c-1)）。两类互斥且穷尽，所以相加。</p>",

  proofHtml:
    "<p>初始化：第 0 行 [1]，C(0,0)=1，正确。</p><p>保持：假设第 r-1 行每格都等于 C(r-1,c)。第 r 行首尾设为 1，等于 C(r,0) 与 C(r,r)；中间格按转移得到 C(r-1,c-1)+C(r-1,c)=C(r,c)。因此整行都正确。</p><p>终止：循环生成 numRows 行后返回；每一行都由上一行的正确结果推出，没有使用未经验证的假设。</p>",

  walkthroughHtml:
    "<ol><li>第 0 行：[1]。</li><li>第 1 行：先放 [1,1]，没有内部格。</li><li>第 2 行：先放 [1,1,1]；c=1 时读肩上 1 与 1，写入 2，得到 [1,2,1]。</li><li>第 3 行：先放 [1,1,1,1]；c=1 读 1 与 2 写 3；c=2 读 2 与 1 写 3，得到 [1,3,3,1]。</li><li>第 4 行：c=1 得 4，c=2 得 3+3=6，c=3 得 4，得到 [1,4,6,4,1]。</li><li>一维视角：k=4 时数组初始 [1,1,1,1,1]；i=1 后 [1,2,1,1,1]；i=2 倒序后 [1,3,3,1,1]；i=3 后 [1,4,6,4,1]，与二维表最后一行一致。</li></ol>",

  complexity: {
    time: "O(numRows²)",
    space: "O(numRows²)（二维）/ O(numRows)（一维）",
    best: "O(numRows²)：每个格子都必须写出来。",
    worst: "O(numRows²)：加法次数固定为 numRows(numRows+1)/2。",
    amortized: "O(1) 均摊到每个格子：每格恰好一次加法。",
    reason: "元素总数是 1+2+...+numRows = numRows(numRows+1)/2；二维返回结构本身就要存这么多数，若只返回最后一行可用一维数组倒序更新。",
    prerequisites: ["加法原理", "组合数递推", "倒序遍历"],
    signals: ["肩上两数之和", "三角形表格", "组合数", "一维倒序"],
  },

  figures: [
    {
      id: "fig-row-add",
      title: "每格 = 肩上两数之和",
      instruction: "切换“二维表 / 一维倒序”两个视角，点击热点查看某个格子的来源，并拖动滑杆对比正序与倒序更新。",
      caption: "二维表按行复用上一行；一维表必须从右往左，才能读到旧值。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-2d",
          label: "二维表：肩上两数",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-cell",
              title: "目标格 6",
              detail: "第 4 行第 2 个格子是 6；它只由第 3 行的第 1、2 个格子决定，和同一行的其他格子无关，所以每行可以独立计算。",
            },
            {
              id: "hs-parents",
              title: "两个来源",
              detail: "左肩 3、右肩 3，3+3=6；若把任一来源写错，6 以及它下面的所有后代都会连带出错，这就是要保证上一行完整正确的原因。",
            },
            {
              id: "hs-row-edge",
              title: "行首与行尾",
              detail: "每行第一个和最后一个数都是 1，没有两个肩可取；代码里用数组初始化为 1 来覆盖边界，循环只处理 1<=c<r。",
            },
            {
              id: "hs-symmetry",
              title: "左右对称",
              detail: "第 4 行 [1,4,6,4,1] 关于中心对称：4 与 4、1 与 1 一一对应；因为 C(4,c)=C(4,4-c)，选 c 个等于留下 4-c 个，数量必然相等，这也是对称性最直观的解释。",
            },
          ],
        },
        {
          id: "mode-1d",
          label: "一维倒序：只保留一行",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-1d-row",
              title: "一行数组",
              detail: "长度 5 的数组 [1,4,6,4,1] 就是第 4 行；j 从右往左走，当前处理下标 2 的 6，它左边的 4 仍然保留着第 3 行的旧值，等待被读取。",
            },
            {
              id: "hs-forward-bad",
              title: "正序的后果",
              detail: "若 j 从左往右，row[1] 先变成新值 4，计算 row[2] 时又把这个 4 加进去，等于同一项用了两次，结果会比正确值偏大，越往后误差越大。",
            },
            {
              id: "hs-reverse-good",
              title: "倒序的正确性",
              detail: "j 从 i 递减到 1，读取 row[j-1] 时它还没被本轮修改，仍是第 i-1 行的旧值；每个数恰好被加一次，结果与二维表逐格计算完全一致。",
            },
            {
              id: "hs-why-reverse",
              title: "与 0-1 背包同款",
              detail: "一维压缩的关键都是“本轮只读上一轮的值”；倒序保证旧值存活，正序则会让新值污染后续计算，这与 0-1 背包倒序背包容量完全同理。",
            },
          ],
          beforeAfter: {
            beforeLabel: "正序：旧值被覆盖",
            afterLabel: "倒序：读到旧行",
            sliderLabel: "拖动滑杆对比更新方向",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"正序更新\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">正序 [1,1,1,1,1] → j=1 先变 2</text><rect x=\"90\" y=\"110\" width=\"110\" height=\"54\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\" stroke-width=\"2\"/><text x=\"145\" y=\"144\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">2（新）</text><rect x=\"230\" y=\"110\" width=\"110\" height=\"54\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\" stroke-width=\"2\"/><text x=\"285\" y=\"144\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">3（错）</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">row[2] += row[1] 时读到的是刚更新的 2，正确值应为 2</text><text x=\"380\" y=\"250\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-muted)\">新值被重复使用，整行越算越大</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"倒序更新\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">倒序：先算最右，再往左</text><rect x=\"90\" y=\"110\" width=\"110\" height=\"54\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\" stroke-width=\"2\"/><text x=\"145\" y=\"144\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">1（旧）</text><rect x=\"230\" y=\"110\" width=\"110\" height=\"54\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\" stroke-width=\"2\"/><text x=\"285\" y=\"144\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">2（对）</text><text x=\"380\" y=\"220\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">row[2] += row[1] 时 row[1] 仍是旧值 1，结果恰好 2</text><text x=\"380\" y=\"250\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-muted)\">每个旧值只被读一次，结果与二维表相同</text></svg>",
          },
        },
      ],
    },
    {
      id: "fig-boundary-symmetry",
      title: "行边界与对称性",
      instruction: "切换“行边界 / 对称性”两个视角，点击热点查看首尾 1、行长与组合数的关系。",
      caption: "第 r 行有 r+1 个数、首尾为 1、整体左右对称。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-edges",
          label: "行边界：首尾恒为 1",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-left-edge",
              title: "行首 1",
              detail: "每行下标 0 的位置都是 1，对应 C(r,0)=1：从 r 个元素里一个都不选只有一种方式；它没有左肩，所以不能参与加法。",
            },
            {
              id: "hs-right-edge",
              title: "行尾 1",
              detail: "每行最后一个位置也是 1，对应 C(r,r)=1：全部选中也只有一种方式；它没有右肩，代码用初始化覆盖这个边界。",
            },
            {
              id: "hs-mid-cells",
              title: "内部格",
              detail: "第 5 行的内部值是 5、10、10、5，分别等于上一行相邻两数之和；内部格数量为 r-1，第 5 行有 4 个，两端的 1 不参与加法，相加时也不需要跨行取数。",
            },
            {
              id: "hs-row-len",
              title: "行长 r+1",
              detail: "第 5 行有 6 个数，总和 32 等于 2 的 5 次方；每行和都是上一行的两倍，因为上一行每个数会被下一行左右各加一次，这个规律对任意 r 都成立。",
            },
            {
              id: "hs-combo",
              title: "组合数身份",
              detail: "第 5 行就是 C(5,k)：1、5、10、10、5、1；因此杨辉三角第 r 行正好是 (a+b)^r 展开的系数，最大项出现在中间位置，这也是二项式定理的几何来源。",
            },
          ],
        },
        {
          id: "mode-symmetry",
          label: "对称性：C(r,c)=C(r,r-c)",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-pair",
              title: "配对 6 与 6",
              detail: "第 6 行下标 1 和下标 5 都是 6；选 1 个与留下 5 个（即排除 1 个）是一一对应的，所以两处的数值必然相等，这种配对关系在整行都成立。",
            },
            {
              id: "hs-palindrome",
              title: "配对 15 与 15",
              detail: "下标 2 与下标 4 都是 15；一般地，第 r 行第 c 个数等于第 r-c 个数，整行从前往后读与从后往前读完全相同，所以整行是回文序列。",
            },
            {
              id: "hs-odd-center",
              title: "中心项",
              detail: "第 6 行长度 7，中心下标 3 的 20 没有配对者，也是本行最大值；偶数长度的行则有两个相等的中心项，例如第 5 行的 10 与 10。",
            },
            {
              id: "hs-formula",
              title: "组合解释",
              detail: "C(6,k) 表示从 6 个里选 k 个；选 k 个等价于留下 6-k 个，所以 C(6,k)=C(6,6-k)，对称性来自这个一一对应，不需要额外记忆公式也能推出。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-triangle",
      title: "二维填表：逐行生成杨辉三角",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示杨辉三角主解法：第 r 行先放 r+1 个 1，再对每个内部位置 c 读取上一行的 c-1 与 c，相加写回。每帧显示当前格、两个依赖来源与整行结果，最后返回完整的二维数组。与 contrast 场景相比，本场景保留全部行。",
      presets: [
        { label: "常规：numRows=5", value: "5", explanation: "生成 5 行，最后一行为 1、4、6、4、1，包含 3 个内部格。" },
        { label: "边界：numRows=2", value: "2", explanation: "只有两行且没有内部格，用来检查行首行尾的边界处理。" },
        { label: "反直觉：numRows=8", value: "8", explanation: "最后一行和为 128，最大项 35；行数越多，中间数值增长越快。" },
      ],
      inputHint: {
        hint: "输入一个整数 numRows（1~12），表示要生成的行数。",
        placeholder: "例如：5",
        example: "5",
        limits: "numRows 为 1~12 的整数；空串、非整数、负数、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0118Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "结果二维数组。",
          3: "逐行生成。",
          4: "当前行先全部放 1。",
          5: "只遍历内部位置。",
          6: "肩上两数相加。",
          7: "整行加入结果。",
          8: "返回三角。",
        },
        js: {
          2: "结果数组。",
          3: "行循环。",
          4: "长度为 r+1 并填 1。",
          5: "内部列循环。",
          6: "上一行相邻两项相加。",
          8: "整行入结果。",
          10: "返回三角。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：进入第 r 行时，前 r 行都已完整正确，且第 r 行的每个值只依赖第 r-1 行。",
      quizPromptCount: 1,
      ariaLabel: "杨辉三角动画舞台：二维三角表、当前格与两个肩上来源。",
    },
    {
      id: "scene-contrast-1d",
      title: "对照：一维数组倒序更新",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "只保留一行：长度 numRows 的数组初始全为 1，按 i 从 1 到 k-1 一轮轮更新，每轮 j 从 i 倒着走到 1，执行 row[j] += row[j-1]。场景逐帧展示读到的旧值与写入的新值，并与正序更新会造成的污染作对照，最终得到与二维表相同的最后一行。",
      presets: [
        { label: "常规：numRows=5", value: "5", explanation: "k=4，6 次更新后得到 1、4、6、4、1。" },
        { label: "边界：numRows=2", value: "2", explanation: "k=1，只有 1 次更新，得到 1、1。" },
        { label: "反直觉：numRows=8", value: "8", explanation: "更新 28 次，最终 1、7、21、35、35、21、7、1。" },
      ],
      inputHint: {
        hint: "输入一个整数 numRows（1~12），与主场景一致。",
        placeholder: "例如：5",
        example: "5",
        limits: "numRows 为 1~12 的整数；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0118Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "一行数组初始全为 1。",
          3: "逐轮扩展。",
          4: "倒序遍历。",
          5: "加上左边的旧值。",
          6: "返回这一行。",
        },
        js: {
          2: "长度 k+1 并填 1。",
          3: "轮次循环。",
          4: "j 从 i 递减到 1。",
          5: "一行完成累加。",
          8: "返回结果。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：第 i 轮开始时，row[0..i] 恰好是杨辉三角第 i-1 行；倒序保证本轮读取的左侧值仍是旧行。",
      quizPromptCount: 1,
      ariaLabel: "杨辉三角一维数组动画舞台：当前 j、左右相邻值与倒序方向。",
    },
  ],

  pitfalls: [
    {
      title: "一维数组正序更新",
      badHtml: "<p>错误做法：for j 从 1 到 i 正序执行 row[j] += row[j-1]。</p>",
      goodHtml: "<p>正确做法：for j 从 i 到 1 倒序执行。</p>",
      badCode: "for (let j = 1; j <= i; j += 1) {\n  row[j] += row[j - 1]; // row[j-1] 已被本轮改过\n}",
      goodCode: "for (let j = i; j >= 1; j -= 1) {\n  row[j] += row[j - 1];\n}",
      why: "正序时 row[j-1] 是刚算出的新行值，会被重复累加；倒序时它还是旧行值，每个数恰好加一次。",
    },
    {
      title: "行长度写成 numRows 或忘记首尾 1",
      badHtml: "<p>错误做法：每行都 new Array(numRows)，或只填内部值。</p>",
      goodHtml: "<p>正确做法：第 r 行长度为 r+1，并整体初始化为 1。</p>",
      badCode: "const row = [];\nfor (let c = 0; c < numRows; c += 1) row.push(1);",
      goodCode: "const row = new Array(r + 1).fill(1);",
      why: "第 r 行有 r+1 个数；长度不对会让下一行读到越界或错位的值，首尾不是 1 则破坏了组合数定义。",
    },
    {
      title: "用阶乘直接算组合数",
      badHtml: "<p>错误做法：每格计算 r!/(c!(r-c)!)。</p>",
      goodHtml: "<p>正确做法：复用上一行相邻两数相加。</p>",
      badCode: "let v = 1;\nfor (let x = 1; x <= r; x += 1) v *= x;\n// 再除两次阶乘，数值很快溢出",
      goodCode: "row[c] = prev[c - 1] + prev[c];",
      why: "阶乘增长极快，浮点会丢精度、大整数又慢；而相邻格子本就共享因子，逐行相加只做整数加法，既精确又快。",
    },
  ],

  interview: [
    {
      question: "为什么杨辉三角第 r 行恰好是 (a+b)^r 的系数？",
      answer: "展开 (a+b)^r 时，每一项 a^(r-c)b^c 的系数等于从 r 个括号里选 c 个取 b 的方案数 C(r,c)，而 C(r,c) 正是杨辉三角第 r 行第 c 个数。",
      followUp: "如何用这个性质快速求第 r 行所有系数？",
    },
    {
      question: "只返回第 k 行时，一维做法为什么必须倒序？",
      answer: "一维数组同时承担“上一行旧值”和“当前行新值”两种角色；倒序保证 row[j-1] 在被读取前还没被本轮覆盖。",
      followUp: "这和 0-1 背包一维压缩的倒序是同一个原因吗？",
    },
    {
      question: "如果只要第 k 行，空间还能更小吗？",
      answer: "一维数组已经是最小 O(k)；若只需要某个单独的值 C(k,c)，可以边走边乘：C(k,c)=C(k,c-1)*(k-c+1)/c，时间 O(c)、空间 O(1)。",
      followUp: "边乘边除时如何避免整数除法误差？",
    },
  ],

  quiz: [
    {
      question: "第 r 行一共有多少个数？",
      options: ["r", "r+1", "2r", "numRows"],
      answerIndex: 1,
      explanation: "从第 0 行 1 个数开始，每行多 1 个，第 r 行就是 r+1 个。",
    },
    {
      question: "triangle[4][2] 等于哪两个数之和？",
      options: ["triangle[3][1] 与 triangle[3][2]", "triangle[4][1] 与 triangle[4][3]", "triangle[2][1] 与 triangle[2][2]", "固定的 1+1"],
      answerIndex: 0,
      explanation: "每个内部格只读上一行的左肩与右肩：3 + 3 = 6。",
    },
    {
      question: "一维倒序更新的根本原因是？",
      options: ["倒序更快", "避免读到本轮已更新的新值", "数组必须从大到小", "防止下标越界"],
      answerIndex: 1,
      explanation: "row[j] 依赖 row[j-1] 的旧值；倒序让左边的值在被覆盖前先被使用。",
    },
    {
      question: "第 5 行的和是多少？",
      options: ["16", "32", "64", "10"],
      answerIndex: 1,
      explanation: "第 r 行和为 2^r，第 5 行是 32；1+5+10+10+5+1 = 32。",
    },
  ],

  relatedProblems: [
    { id: "lc0070", reason: "爬楼梯同样是“当前项 = 前两项相加”的递推，可与杨辉三角的行内相加对照。" },
    { id: "lc0279", reason: "完全平方数也在一维 dp 行上逐格填表，都涉及状态行与来源依赖。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
