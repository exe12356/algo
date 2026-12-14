/* ==========================================================================
   hot100/data/lc0073.js — LeetCode 73：矩阵置零（中等，矩阵）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_ROWS = 5;
const MAX_COLS = 5;
const MIN_VALUE = -100;
const MAX_VALUE = 100;

/** 解析 "行;行;行" 形式的矩阵；任何异常输入都返回温和中文错误，绝不抛出。 */
function parseMatrix(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入用分号分行、逗号分列的矩阵，例如：1,1,1;1,0,1;1,1,1" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 行，例如：1,1,1;1,0,1;1,1,1" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_ROWS} 行 × ${MAX_COLS} 列。` };
    }
    const rowTexts = text.split(/[;；]/);
    if (rowTexts.length > MAX_ROWS) {
      return { ok: false, error: `行数 ${rowTexts.length} 超过演示上限 ${MAX_ROWS} 行，请精简后再输入。` };
    }
    const matrix = [];
    for (const rowText of rowTexts) {
      const trimmed = rowText.trim();
      if (trimmed === "") {
        return { ok: false, error: "检测到空行（例如连续的分号），请把每一行都写完整。" };
      }
      const cells = trimmed.split(/[,，]/);
      const row = [];
      for (const cell of cells) {
        const token = cell.trim();
        if (token === "") {
          return { ok: false, error: "检测到空元素（例如连续的逗号），请把每个整数写完整。" };
        }
        if (!/^-?\d+$/.test(token)) {
          return { ok: false, error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
        }
        const value = Number(token);
        if (value < MIN_VALUE || value > MAX_VALUE) {
          return { ok: false, error: `整数 ${value} 超出演示范围 ${MIN_VALUE}~${MAX_VALUE}，请换一个更小的数字。` };
        }
        row.push(value);
      }
      matrix.push(row);
    }
    if (matrix.length === 0) {
      return { ok: false, error: "未解析到任何行，请输入形如 1,2;3,4 的矩阵。" };
    }
    const cols = matrix[0].length;
    if (cols === 0) {
      return { ok: false, error: "第一行没有任何元素，请至少输入 1 列。" };
    }
    if (cols > MAX_COLS) {
      return { ok: false, error: `列数 ${cols} 超过演示上限 ${MAX_COLS} 列，请精简后再输入。` };
    }
    for (let r = 1; r < matrix.length; r += 1) {
      if (matrix[r].length !== cols) {
        return { ok: false, error: `第 ${r + 1} 行有 ${matrix[r].length} 个元素，但第一行有 ${cols} 个，请保证每一行列数相同。` };
      }
    }
    return { ok: true, data: { matrix } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“分号分行、逗号分列”书写。" };
  }
}

/** 构造 matrix-grid 渲染器载荷：网格 + 行列标记 + 侧栏。 */
function buildMatrixVisual(matrix, opts) {
  const o = opts || {};
  const zeroed = o.zeroed || [];
  const cells = matrix.map((row, r) =>
    row.map((value, c) => {
      let state = "idle";
      if (zeroed.some((entry) => entry[0] === r && entry[1] === c)) state = "done";
      if (value === 0) state = "swap";
      if (r === o.i && c === o.j) state = "active";
      const isMarker = (r === 0 || c === 0) && value === 0;
      return { value: String(value), state, label: isMarker ? "标记" : "" };
    })
  );
  const rowMarks = (o.rowMarks || []).map((entry) => ({ index: entry.index, label: entry.label, state: entry.state }));
  const colMarks = (o.colMarks || []).map((entry) => ({ index: entry.index, label: entry.label, state: entry.state }));
  const sidePanel = o.sidePanel || [];
  const arrows = o.arrows || [];
  return { type: "matrix-grid", cells, rowMarks, colMarks, sidePanel, arrows };
}

/** 主场景：首行首列做标记的 O(1) 空间算法。 */
function traceGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const m = matrix.length;
  const n = matrix[0].length;
  const steps = [];
  const zeroed = [];
  let row0Zero = false;
  let col0Zero = false;
  let markerCount = 0;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const marks = () => ({
    rowMarks: matrix.map((row, r) => ({
      index: r,
      label: r === 0 ? "首行标记" : matrix[r][0] === 0 ? `行${r}标记` : `行${r}`,
      state: matrix[r][0] === 0 ? "active" : "idle"
    })),
    colMarks: matrix[0].map((value, c) => ({
      index: c,
      label: c === 0 ? "首列标记" : matrix[0][c] === 0 ? `列${c}标记` : `列${c}`,
      state: matrix[0][c] === 0 ? "active" : "idle"
    })),
    sidePanel: [
      { label: "首行有 0", value: row0Zero ? "是" : "否", state: row0Zero ? "swap" : "idle" },
      { label: "首列有 0", value: col0Zero ? "是" : "否", state: col0Zero ? "swap" : "idle" },
      { label: "标记数", value: String(markerCount), state: markerCount > 0 ? "active" : "idle" }
    ]
  });

  push(
    Object.assign(
      {
        title: "初始化：先记住首行/首列是否含 0",
        description: `矩阵是 ${m} 行 × ${n} 列；首行与首列要兼职当“标记数组”，所以先把它们自身是否含 0 记到 row0Zero、col0Zero，避免后面被覆盖。`,
        codeLines: { py: [2, 3, 4], js: [2, 3, 4, 5] },
        variables: [
          { name: "m", value: String(m), changed: true },
          { name: "n", value: String(n), changed: true },
          { name: "row0Zero", value: "false", changed: true },
          { name: "col0Zero", value: "false", changed: true }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0, zeroed }, marks())),
        invariant: "不变量：首行与首列先被当作标记区，它们自身的零信息保存在两个布尔变量里。",
        annotation: "先保存首行首列的信息"
      },
      {}
    )
  );

  for (let j = 0; j < n; j += 1) {
    if (matrix[0][j] === 0) row0Zero = true;
    push({
      title: `检查首行第 ${j} 列：${matrix[0][j]}`,
      description: `matrix[0][${j}]=${matrix[0][j]}，${matrix[0][j] === 0 ? "首行含 0，row0Zero 置为 true" : "不是 0，row0Zero 暂时保持"}；row0Zero 最终为 ${row0Zero}。`,
      codeLines: { py: [3], js: [6] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "row0Zero", value: String(row0Zero), changed: matrix[0][j] === 0 }
      ],
      visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j, zeroed }, marks())),
      invariant: "不变量：row0Zero 记录首行是否出现过 0。"
    });
  }

  for (let i = 0; i < m; i += 1) {
    if (matrix[i][0] === 0) col0Zero = true;
    push({
      title: `检查首列第 ${i} 行：${matrix[i][0]}`,
      description: `matrix[${i}][0]=${matrix[i][0]}，${matrix[i][0] === 0 ? "首列含 0，col0Zero 置为 true" : "不是 0，col0Zero 暂时保持"}；col0Zero 最终为 ${col0Zero}。`,
      codeLines: { py: [4], js: [7] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "col0Zero", value: String(col0Zero), changed: matrix[i][0] === 0 }
      ],
      visual: buildMatrixVisual(matrix, Object.assign({ i, j: 0, zeroed }, marks())),
      invariant: "不变量：col0Zero 记录首列是否出现过 0。"
    });
  }

  push({
    title: "第一遍开始：只写标记，不动内部",
    description: `首行首列的原始信息已保存在 row0Zero=${row0Zero}、col0Zero=${col0Zero}。接下来扫描内部 ${(m - 1) * (n - 1)} 个单元格，只把 0 的位置编码到边缘，绝不修改内部值。`,
    codeLines: { py: [5], js: [8] },
    variables: [
      { name: "row0Zero", value: String(row0Zero), changed: false },
      { name: "col0Zero", value: String(col0Zero), changed: false }
    ],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 1, j: 1, zeroed }, marks())),
    invariant: "不变量：第一遍只读内部、只写边缘。",
    annotation: "标记阶段"
  });

  for (let i = 1; i < m; i += 1) {
    for (let j = 1; j < n; j += 1) {
      const value = matrix[i][j];
      const checkFrame = {
        title: `第一遍：检查 (${i}, ${j}) = ${value}`,
        description: `内部单元格 (${i}, ${j}) 的值是 ${value}；${value === 0 ? "它是 0，需要在首列第 " + i + " 行和首行第 " + j + " 列打标记" : "它不是 0，不需要打标记"}。`,
        codeLines: { py: [5, 6, 7], js: [8, 9, 10] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "matrix[i][j]", value: String(value), changed: true }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i, j, zeroed }, marks())),
        invariant: `不变量：已检查的内部单元格不超过 (${i}, ${j}) 的字典序。`
      };
      if (firstCheck) {
        firstCheck = false;
        checkFrame.quizPrompt = {
          question: `发现 matrix[${i}][${j}]=0 时，标记应该写在哪里？`,
          options: [`matrix[${i}][0] 与 matrix[0][${j}]`, "只写 matrix[0][0]", "直接清空整行"],
          answerIndex: 0,
          explanation: "首列第 i 行标记“第 i 行要清零”，首行第 j 列标记“第 j 列要清零”。"
        };
      }
      push(checkFrame);

      if (value === 0) {
        matrix[i][0] = 0;
        markerCount += 1;
        push({
          title: `标记行：matrix[${i}][0] = 0`,
          description: `第 ${i} 行含 0，把首列第 ${i} 行写成 0；第 0 列是行标记区，第 ${i} 行以后会被整行清零。当前标记数 ${markerCount}。`,
          codeLines: { py: [8], js: [11] },
          variables: [
            { name: "i", value: String(i), changed: false },
            { name: "matrix[i][0]", value: "0", changed: true }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j: 0, zeroed, arrows: [{ from: { r: i, c: j }, to: { r: i, c: 0 }, label: "行标记", state: "active" }] }, marks())),
          invariant: `不变量：matrix[${i}][0]=0 表示第 ${i} 行需要清零。`
        });
        matrix[0][j] = 0;
        markerCount += 1;
        push({
          title: `标记列：matrix[0][${j}] = 0`,
          description: `第 ${j} 列含 0，把首行第 ${j} 列写成 0；第 0 行是列标记区，第 ${j} 列以后会被整列清零。当前标记数 ${markerCount}。`,
          codeLines: { py: [9], js: [12] },
          variables: [
            { name: "j", value: String(j), changed: false },
            { name: "matrix[0][j]", value: "0", changed: true }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j, zeroed, arrows: [{ from: { r: i, c: j }, to: { r: 0, c: j }, label: "列标记", state: "active" }] }, marks())),
          invariant: `不变量：matrix[0][${j}]=0 表示第 ${j} 列需要清零。`
        });
      } else {
        push({
          title: `(${i}, ${j}) = ${value} 不是 0，无需标记`,
          description: `内部单元格 (${i}, ${j}) 的值 ${value} 不是 0，首行首列不需要为它写标记；标记总数保持 ${markerCount}，继续检查下一个格子。`,
          codeLines: { py: [7], js: [10] },
          variables: [
            { name: "i", value: String(i), changed: false },
            { name: "j", value: String(j), changed: false },
            { name: "标记数", value: String(markerCount), changed: false }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j, zeroed }, marks())),
          invariant: `不变量：(${i}, ${j}) 不需要清零。`
        });
      }
    }
  }

  push({
    title: "第一遍结束：标记区已就绪",
    description: `首列与首行的标记已写好，共 ${markerCount} 个标记；接下来用这些标记决定内部单元格是否清零，注意这一步不能再看原始 0，而要看标记。`,
    codeLines: { py: [10], js: [16] },
    variables: [{ name: "标记数", value: String(markerCount), changed: true }],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 1, j: 1, zeroed }, marks())),
    invariant: "不变量：matrix[i][0]==0 或 matrix[0][j]==0 等价于第 i 行或第 j 列含 0。"
  });

  push({
    title: "第二遍开始：只读标记",
    description: `标记区现在保存了 ${markerCount} 个 0。第二遍扫描内部 ${(m - 1) * (n - 1)} 个格子，只读 matrix[i][0] 与 matrix[0][j]，不再看原始值，因此清零不会制造新的判断依据。`,
    codeLines: { py: [10], js: [16] },
    variables: [{ name: "标记数", value: String(markerCount), changed: false }],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 1, j: 1, zeroed }, marks())),
    invariant: "不变量：第二遍的所有决定都来自标记区。",
    annotation: "应用阶段"
  });

  for (let i = 1; i < m; i += 1) {
    for (let j = 1; j < n; j += 1) {
      const rowMark = matrix[i][0];
      const colMark = matrix[0][j];
      const shouldZero = rowMark === 0 || colMark === 0;
      push({
        title: `第二遍：(${i}, ${j}) 行标记 ${rowMark}，列标记 ${colMark}`,
        description: `查看 (${i}, ${j}) 的标记：matrix[${i}][0]=${rowMark}，matrix[0][${j}]=${colMark}；${shouldZero ? "至少一个为 0，所以该格要置 0" : "两个都不是 0，该格保持不变"}。`,
        codeLines: { py: [11, 12], js: [17, 18] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "行标记", value: String(rowMark), changed: false },
          { name: "列标记", value: String(colMark), changed: false }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i, j, zeroed }, marks())),
        invariant: `不变量：(${i}, ${j}) 的清零决定只依赖标记区。`
      });
      if (shouldZero) {
        matrix[i][j] = 0;
        zeroed.push([i, j]);
        push({
          title: `清零：( ${i}, ${j} ) = 0`,
          description: `因为行标记 ${rowMark} 或列标记 ${colMark} 为 0，把 matrix[${i}][${j}] 置为 0；已清零 ${zeroed.length} 个内部单元格。`,
          codeLines: { py: [13], js: [19] },
          variables: [
            { name: "i", value: String(i), changed: false },
            { name: "j", value: String(j), changed: false },
            { name: "matrix[i][j]", value: "0", changed: true }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j, zeroed }, marks())),
          invariant: `不变量：(${i}, ${j}) 已按标记清零。`
        });
      } else {
        push({
          title: `保持：( ${i}, ${j} ) = ${matrix[i][j]}`,
          description: `行标记 ${rowMark} 与列标记 ${colMark} 都不是 0，说明第 ${i} 行与第 ${j} 列都不含原始 0，因此 matrix[${i}][${j}] 保持 ${matrix[i][j]}，已清零数仍是 ${zeroed.length}。`,
          codeLines: { py: [12], js: [18] },
          variables: [
            { name: "i", value: String(i), changed: false },
            { name: "j", value: String(j), changed: false },
            { name: "matrix[i][j]", value: String(matrix[i][j]), changed: false }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j, zeroed }, marks())),
          invariant: `不变量：(${i}, ${j}) 的两个标记都非 0，保持原值。`
        });
      }
    }
  }

  push({
    title: "内部清零完成，处理首行与首列",
    description: `内部单元格已处理完；若 row0Zero=${row0Zero} 则首行整行清零，若 col0Zero=${col0Zero} 则首列整列清零。这两个布尔值来自最开始保存的信息，不能被标记区覆盖。`,
    codeLines: { py: [14, 17], js: [23, 24] },
    variables: [
      { name: "row0Zero", value: String(row0Zero), changed: false },
      { name: "col0Zero", value: String(col0Zero), changed: false }
    ],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0, zeroed }, marks())),
    invariant: "不变量：首行/首列最终是否清零由最初保存的布尔值决定。"
  });

  if (row0Zero) {
    for (let j = 0; j < n; j += 1) {
      matrix[0][j] = 0;
      push({
        title: `首行清零：matrix[0][${j}] = 0`,
        description: `row0Zero 为 true，首行第 ${j} 列置 0；首行原本含 0，所以整行都要清掉，共 ${n} 个位置。`,
        codeLines: { py: [15, 16], js: [23] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "row0Zero", value: "true", changed: false }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j, zeroed }, marks())),
        invariant: "不变量：首行已全部清零。"
      });
    }
  } else {
    push({
      title: "首行无需清零",
      description: `row0Zero 为 false，首行原本没有 0，所以保留原值；首行里的标记 0 只是标记，不能误当成“原矩阵含 0”。`,
      codeLines: { py: [14], js: [23] },
      variables: [{ name: "row0Zero", value: "false", changed: false }],
      visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0, zeroed }, marks())),
      invariant: "不变量：首行保留原值。"
    });
  }

  if (col0Zero) {
    for (let i = 0; i < m; i += 1) {
      matrix[i][0] = 0;
      push({
        title: `首列清零：matrix[${i}][0] = 0`,
        description: `col0Zero 为 true，首列第 ${i} 行置 0；首列原本含 0，所以整列都要清掉，共 ${m} 个位置。`,
        codeLines: { py: [18, 19], js: [24] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "col0Zero", value: "true", changed: false }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i, j: 0, zeroed }, marks())),
        invariant: "不变量：首列已全部清零。"
      });
    }
  } else {
    push({
      title: "首列无需清零",
      description: `col0Zero 为 false，首列原本没有 0，所以保留原值；首列里的标记 0 同样只是标记，不能触发整列清零。`,
      codeLines: { py: [17], js: [24] },
      variables: [{ name: "col0Zero", value: "false", changed: false }],
      visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0, zeroed }, marks())),
      invariant: "不变量：首列保留原值。"
    });
  }

  push({
    title: "结束：矩阵置零完成",
    description: `最终矩阵为 ${matrix.map((row) => `[${row.join(", ")}]`).join(" ")}；每个原本含 0 的行与列都被清零，其余单元格保持原值，额外空间只有两个布尔变量。`,
    codeLines: { py: [19], js: [25] },
    variables: [{ name: "矩阵", value: matrix.map((row) => `[${row.join(",")}]`).join(""), changed: true }],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0, zeroed }, marks())),
    invariant: "验证：含 0 的每个行/列都清零，其余保持。",
    annotation: "O(1) 额外空间完成"
  });

  return steps;
}

/** 对照场景：额外 rows/cols 数组，思路直观但占 O(m+n) 空间。 */
function contrastGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const m = matrix.length;
  const n = matrix[0].length;
  const rowsFlag = new Array(m).fill(false);
  const colsFlag = new Array(n).fill(false);
  const steps = [];
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const flags = () => ({
    rowMarks: rowsFlag.map((flag, r) => ({ index: r, label: flag ? `行${r}=0` : `行${r}`, state: flag ? "error" : "idle" })),
    colMarks: colsFlag.map((flag, c) => ({ index: c, label: flag ? `列${c}=0` : `列${c}`, state: flag ? "error" : "idle" })),
    sidePanel: [
      { label: "rows", value: rowsFlag.map((x) => (x ? "1" : "0")).join(""), state: "active" },
      { label: "cols", value: colsFlag.map((x) => (x ? "1" : "0")).join(""), state: "active" }
    ]
  });

  push(Object.assign({
    title: "初始化：rows 与 cols 全为 false",
    description: `矩阵 ${m} 行 × ${n} 列；额外准备 rows（长度 ${m}）与 cols（长度 ${n}）两个布尔数组，先全部置 false，表示还没有发现需要清零的行或列。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4, 5] },
    variables: [
      { name: "rows", value: rowsFlag.map((x) => (x ? "1" : "0")).join(""), changed: true },
      { name: "cols", value: colsFlag.map((x) => (x ? "1" : "0")).join(""), changed: true }
    ],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0 }, flags())),
    invariant: "不变量：rows[i] 为 true 表示第 i 行含 0。"
  }, {}));

  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const value = matrix[i][j];
      const checkFrame = {
        title: `第一遍：检查 (${i}, ${j}) = ${value}`,
        description: `扫描 (${i}, ${j})，值是 ${value}；${value === 0 ? `是 0，于是 rows[${i}] 与 cols[${j}] 都要置 true` : "不是 0，两个标记都不变"}。`,
        codeLines: { py: [5, 6, 7], js: [6, 7, 8] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "值", value: String(value), changed: true }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i, j }, flags())),
        invariant: `不变量：rows/cols 已记录 (0,0)..(${i},${j}) 中出现的 0。`
      };
      if (firstCheck) {
        firstCheck = false;
        checkFrame.quizPrompt = {
          question: "额外数组写法中，发现 0 时要更新什么？",
          options: ["rows[i] 与 cols[j]", "只更新 rows[i]", "matrix[0][0]"],
          answerIndex: 0,
          explanation: "行标记与列标记各记一份，第二遍才能按行列清零。"
        };
      }
      push(checkFrame);
      if (value === 0) {
        rowsFlag[i] = true;
        colsFlag[j] = true;
        push({
          title: `标记：rows[${i}]=true，cols[${j}]=true`,
          description: `( ${i}, ${j} ) 是 0，所以第 ${i} 行与第 ${j} 列都要在最终被清零；两个布尔数组同时更新，互不影响。`,
          codeLines: { py: [8, 9], js: [9, 10] },
          variables: [
            { name: "rows[i]", value: "true", changed: true },
            { name: "cols[j]", value: "true", changed: true }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j }, flags())),
          invariant: `不变量：rows[${i}] 与 cols[${j}] 已置 true。`
        });
      }
    }
  }

  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const shouldZero = rowsFlag[i] || colsFlag[j];
      push({
        title: `第二遍：(${i}, ${j}) rows=${rowsFlag[i] ? 1 : 0} cols=${colsFlag[j] ? 1 : 0}`,
        description: `查看额外数组：rows[${i}]=${rowsFlag[i]}，cols[${j}]=${colsFlag[j]}；${shouldZero ? "至少一个为 true，本格置 0" : "都为 false，本格保留原值"}。`,
        codeLines: { py: [10, 11, 12], js: [14, 15, 16] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "rows[i]", value: String(rowsFlag[i]), changed: false },
          { name: "cols[j]", value: String(colsFlag[j]), changed: false }
        ],
        visual: buildMatrixVisual(matrix, Object.assign({ i, j }, flags())),
        invariant: `不变量：(${i}, ${j}) 的清零决定只依赖额外数组。`
      });
      if (shouldZero) {
        matrix[i][j] = 0;
        push({
          title: `清零：( ${i}, ${j} ) = 0`,
          description: `rows[${i}] 或 cols[${j}] 为 true，所以把 matrix[${i}][${j}] 置 0；因为标记是独立的，不会被原矩阵的修改破坏。`,
          codeLines: { py: [13], js: [16] },
          variables: [
            { name: "i", value: String(i), changed: false },
            { name: "j", value: String(j), changed: false },
            { name: "matrix[i][j]", value: "0", changed: true }
          ],
          visual: buildMatrixVisual(matrix, Object.assign({ i, j }, flags())),
          invariant: `不变量：(${i}, ${j}) 已按额外数组清零。`
        });
      }
    }
  }

  push(Object.assign({
    title: "结束：额外数组写法完成",
    description: `最终矩阵为 ${matrix.map((row) => `[${row.join(", ")}]`).join(" ")}；结果与 O(1) 写法一致，但多用了长度 ${m} 与 ${n} 的两个数组，空间 O(m+n)。`,
    codeLines: { py: [13], js: [19] },
    variables: [{ name: "矩阵", value: matrix.map((row) => `[${row.join(",")}]`).join(""), changed: true }],
    visual: buildMatrixVisual(matrix, Object.assign({ i: 0, j: 0 }, flags())),
    invariant: "验证：每一处 0 都让其行与列清零。"
  }, {}));

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0073",
  number: 73,
  order: 18,
  title: "矩阵置零",
  difficulty: "中等",
  categoryId: "matrix",
  estimatedTime: "30~50 分钟",
  signals: ["遇到零整行整列清零", "首行首列标记", "O(1) 空间", "两遍扫描"],
  tags: ["矩阵", "数组", "原地修改"],
  relatedTopicIds: ["11-graph-traversal"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0073",
  hrefHot: "problem.html?id=lc0073",
  dataFile: "hot100/data/lc0073.js",
  oneLiner: "用首行首列当标记板：第一遍记下哪些行列出 0，第二遍按标记清零。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个 m×n 的整数矩阵，如果某个元素是 0，就把它所在的整行和整列都变成 0；必须原地修改，不能返回新矩阵。</p><p>例如 [[1,1,1],[1,0,1],[1,1,1]] 中 (1,1) 是 0，处理后第 2 行与第 2 列全为 0，得到 [[1,0,1],[0,0,0],[1,0,1]]。</p><p>最直观的写法是用两个数组记住哪些行、哪些列含 0；进阶要求是 O(1) 额外空间，这时可以让矩阵自己的首行与首列充当那两个数组。</p>",
    examples: [
      {
        input: "matrix = [[1,1,1],[1,0,1],[1,1,1]]",
        output: "[[1,0,1],[0,0,0],[1,0,1]]",
        explanation:
          "唯一的 0 在 (1,1)，所以第 2 行与第 2 列全部清零；四个角 (0,0)、(0,2)、(2,0)、(2,2) 不在该行该列，保持 1。"
      },
      {
        input: "matrix = [[0,1,2,0],[3,4,5,2],[1,3,1,5]]",
        output: "[[0,0,0,0],[0,4,5,0],[0,3,1,0]]",
        explanation:
          "0 出现在 (0,0) 与 (0,3)，所以第 1 行整行清零，第 1 列与第 4 列整列清零；其余元素如 (1,1)=4 保持原值。"
      }
    ],
    constraints: [
      "m == matrix.length，n == matrix[i].length：行列数都至少为 1，所以首行首列必然存在，可以用作标记区。",
      "1 <= m, n <= 200：矩阵可能很大，O(mn) 的扫描是必要的，但不能额外复制整个矩阵。",
      "-2^31 <= matrix[i][j] <= 2^31 - 1：元素是 32 位整数，0 与其它值要能区分；标记时直接写 0 是安全的，因为 0 本来就是合法的标记值。",
      "必须原地修改：不能返回新矩阵，额外空间越小越好；O(1) 写法只用两个布尔变量。",
      "含 0 的行列可能重叠：一个单元格可能同时被行标记和列标记命中，置 0 一次即可。"
    ],
    terms: [
      "标记区：借用的首行与首列，用 0 表示对应行列需要清零。",
      "首行/首列自身：它们也可能原本含 0，需要额外两个布尔变量保存，否则会被标记覆盖。",
      "第二遍扫描：只读标记区，不再依赖原始 0 的位置。",
      "额外数组写法：rows 与 cols 两个布尔数组，空间 O(m+n)。"
    ]
  },

  hints: [
    "识别题型：题目要求“整行整列清零”且尽量原地，典型思路是先标记后清零，关键是标记存在哪里。",
    "找不变量：matrix[i][0]==0 代表第 i 行要清零，matrix[0][j]==0 代表第 j 列要清零；首行首列自身的零信息必须先用两个布尔变量保存。",
    "选数据结构：不需要额外大数组，直接用矩阵的首行首列当哈希标记板；注意第一遍只扫描内部 (1..m-1, 1..n-1)，第二遍再统一处理首行首列。"
  ],

  analogyHtml:
    "<p>生活类比：一栋大楼每层每户都贴着号码牌，如果某户发生火警（值为 0），整层楼和整列住户都要疏散。物业先在每层楼梯口和每列电梯口挂一面小旗（首行首列标记），再按小旗逐户通知；挂旗时不能把旗插到已经疏散的住户里，否则会把“本来是旗”的信息弄丢。</p><p>额外数组写法像另拿一张纸记录楼层与列号，写起来简单，但多了一张纸；O(1) 写法则把这张纸写在建筑的边缘上。",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：边扫描边清零</div><div class=\"compare-body\"><ul><li>遇到 0 立刻把整行整列改成 0，后面会读到被改出来的 0，引发连锁清零。</li><li>或者复制整个矩阵再对照，额外空间 O(mn)。</li></ul><div class=\"compare-highlight\">冗余来源：原始 0 与“被清零出来的 0”混在一起，无法区分。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：先标记，后清零</div><div class=\"compare-body\"><ul><li>第一遍只记录哪些行列出 0，第二遍统一清零，时间 O(mn)。</li><li>首行首列兼职标记区，额外空间 O(1)（两个布尔变量 + 下标）。</li></ul><div class=\"compare-highlight\">优化依据：行列标记是布尔信息，矩阵边缘的格子足够存放。</div></div></div>",

  insightHtml:
    "<p>状态定义：rowZero[i] 表示第 i 行含 0，colZero[j] 表示第 j 列含 0；O(1) 写法把它们分别存在 matrix[i][0] 与 matrix[0][j]。</p><p>为什么需要两个布尔变量：首行和首列既当标记区又可能是需要清零的对象，若直接原地标记，会把自己的原始信息覆盖掉；所以先扫描一遍保存 row0Zero 与 col0Zero。</p><p>扫描顺序：第一遍只处理内部单元格 (i≥1, j≥1)，把标记写到边缘；第二遍再读边缘标记清零内部；最后根据两个布尔变量处理首行首列。</p><p>复杂度：每个单元格被常数次访问，时间 O(mn)，额外空间 O(1)。</p>",

  proofHtml:
    "<p>初始化：row0Zero、col0Zero 正确记录了首行首列是否含 0；标记区还没有被改动。</p><p>保持：第一遍扫描内部单元格，若 matrix[i][j]==0，则写 matrix[i][0]=0 与 matrix[0][j]=0，行列标记与真实情况一致；因为只写边缘，不会破坏还未检查的内部值。</p><p>第二遍：对内部单元格，行列标记任一为 0 就清零；此时标记只可能来自原始 0（或首行首列的原始 0，但那些已由布尔变量单独处理），不会漏也不会多。</p><p>终止：最后按 row0Zero、col0Zero 清零首行首列，所有含 0 的行列都被处理，其余单元格不变，算法正确。</p>",

  walkthroughHtml:
    "<ol><li>初始矩阵：[[1,1,1],[1,0,1],[1,1,1]]，m=n=3。</li><li>首行扫描：[1,1,1] 无 0，row0Zero=false。</li><li>首列扫描：[1,1,1] 无 0，col0Zero=false。</li><li>内部检查 (1,1)=0：写 matrix[1][0]=0、matrix[0][1]=0，标记数 2。</li><li>内部检查 (1,2)=1、(2,1)=1、(2,2)=1：都不打标记。</li><li>第二遍：(1,1) 行标记 0 → 清零；(1,2) 列标记 0 → 清零；(2,1) 行标记 0 → 清零；(2,2) 两个标记都非 0 → 保持 1。</li><li>首行首列都无需清零，最终 [[1,0,1],[0,0,0],[1,0,1]]。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(1)",
    best: "O(mn)",
    worst: "O(mn)",
    amortized: "O(mn)",
    reason:
      "第一遍扫描内部单元格、第二遍再扫描一次，最后处理首行首列，总计常数遍 mn 个格子；额外只用 row0Zero、col0Zero 两个布尔变量和下标变量。",
    prerequisites: ["矩阵可原地读写", "0 是合法的标记值"],
    signals: ["首行首列标记", "两遍扫描", "原地修改", "O(1) 空间"]
  },

  figures: [
    {
      id: "fig-marker",
      title: "标记板：首行首列如何记录行列信息",
      instruction:
        "点击零单元格、行标记、列标记与首行首列热点，切换“标记视角”和“扫描顺序视角”，并拖动滑杆对比置零前后的矩阵。",
      caption: "matrix[i][0] 记行，matrix[0][j] 记列；首行首列自身的 0 用布尔变量另外保存。",
      svgModes: [
        {
          id: "mode-markers",
          label: "视角 1：标记区",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="标记区视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">[[1,1,1],[1,0,1],[1,1,1]]：内部 0 写到边缘</text>
  <g data-hotspot="hs-zero-cell" tabindex="0">
    <rect x="290" y="96" width="80" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="330" y="133" text-anchor="middle" font-size="20" fill="var(--text-primary)">0</text>
  </g>
  <g data-hotspot="hs-row-marker" tabindex="0">
    <rect x="100" y="96" width="80" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="133" text-anchor="middle" font-size="20" fill="var(--text-primary)">0</text>
  </g>
  <g data-hotspot="hs-col-marker" tabindex="0">
    <rect x="390" y="60" width="80" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="430" y="84" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text>
  </g>
  <g data-hotspot="hs-first-row" tabindex="0">
    <rect x="100" y="60" width="270" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="235" y="84" text-anchor="middle" font-size="13" fill="var(--text-primary)">首行：列标记区，另存 row0Zero</text>
  </g>
  <g data-hotspot="hs-first-col" tabindex="0">
    <rect x="60" y="96" width="40" height="200" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="80" y="200" text-anchor="middle" font-size="11" fill="var(--text-primary)" transform="rotate(-90 80 200)">首列：行标记区 + col0Zero</text>
  </g>
  <g data-hotspot="hs-second-pass" tabindex="0">
    <rect x="100" y="220" width="600" height="52" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="243" text-anchor="middle" font-size="13" fill="var(--text-primary)">第二遍：只看标记，行 1 或列 1 的标记为 0 就清零</text>
    <text x="380" y="262" text-anchor="middle" font-size="12" fill="var(--text-secondary)">标记不会被清零过程破坏，因为清零只发生在内部</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-zero-cell",
              title: "内部零单元格",
              detail:
                "内部 0 位于 (1,1)，它是触发行列清零的源头。第一遍扫描时它不直接清零，而是把信息写到首列第 1 行与首行第 1 列，避免连锁反应。"
            },
            {
              id: "hs-row-marker",
              title: "行标记 matrix[1][0]",
              detail:
                "matrix[1][0] 被写成 0，表示第 1 行含 0；第二遍扫描到第 1 行任意列时，只要看到这个标记就把该格清零，不管原始值是什么。"
            },
            {
              id: "hs-col-marker",
              title: "列标记 matrix[0][1]",
              detail:
                "matrix[0][1] 被写成 0，表示第 1 列含 0；行标记与列标记相互独立，一个格子可能同时被两者命中，置 0 一次即可。第二遍扫描时，列标记只影响对应的这一列，不会波及别的列。"
            },
            {
              id: "hs-first-row",
              title: "首行的双重身份",
              detail:
                "首行既是数据又是列标记区。如果首行原本就有 0，直接把它当标记会丢失信息，所以必须先用 row0Zero 记录下来，最后再整行清零。"
            },
            {
              id: "hs-first-col",
              title: "首列的双重身份",
              detail:
                "首列同理：matrix[i][0] 是行标记，而 matrix[0][0] 同时属于首行与首列，最容易写错。通常先处理首行与首列，再处理内部，最后用布尔变量收尾。"
            },
            {
              id: "hs-second-pass",
              title: "第二遍扫描",
              detail:
                "第二遍只看标记区：matrix[i][0]==0 或 matrix[0][j]==0 就把 (i,j) 置 0。因为不再读取原始 0，清零操作不会制造新的“假标记”，这正是两遍法与边扫边清的本质区别。"
            }
          ]
        },
        {
          id: "mode-order",
          label: "视角 2：为什么不能边扫边清",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="扫描顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">边扫边清：新产生的 0 会被再次读取</text>
  <g data-hotspot="hs-scan-order" tabindex="0">
    <rect x="60" y="72" width="620" height="52" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="103" text-anchor="middle" font-size="13" fill="var(--text-primary)">扫描顺序 (0,0) → (0,1) → … → (m-1,n-1)</text>
  </g>
  <g data-hotspot="hs-destroyed" tabindex="0">
    <rect x="60" y="144" width="620" height="70" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="370" y="170" text-anchor="middle" font-size="13" fill="var(--text-primary)">原始 0 在 (0,0)：立即清空第 0 行与第 0 列</text>
    <text x="370" y="194" text-anchor="middle" font-size="12" fill="var(--text-secondary)">后面每个格子都变成 0，整个矩阵被连锁清空</text>
  </g>
  <g data-hotspot="hs-two-pass" tabindex="0">
    <rect x="60" y="234" width="620" height="52" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="265" text-anchor="middle" font-size="13" fill="var(--text-primary)">两遍法：第一遍只记标记，第二遍才修改</text>
  </g>
  <g data-hotspot="hs-preserve" tabindex="0">
    <rect x="60" y="300" width="620" height="32" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="321" text-anchor="middle" font-size="12" fill="var(--text-primary)">原始信息在修改前全部读完，不会被自己制造的数据污染</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-scan-order",
              title: "扫描顺序",
              detail:
                "两遍法都按从左到右、从上到下的顺序扫描，顺序本身不重要，重要的是第一遍绝不修改内部单元格，只写边缘标记。"
            },
            {
              id: "hs-destroyed",
              title: "连锁清零",
              detail:
                "若遇到 0 立即清空整行整列，后续扫描会读到这些新 0，再清空更多行列，最终整个矩阵都变成 0，结果完全错误。"
            },
            {
              id: "hs-two-pass",
              title: "两遍分离",
              detail:
                "第一遍收集信息，第二遍应用信息；这是处理“原地修改会影响后续判断”类问题的通用模式，和原地置换、原地去重是同一思想。"
            },
            {
              id: "hs-preserve",
              title: "信息隔离",
              detail:
                "修改前把原始的零信息读完并编码到边缘标记与两个布尔变量中，后续操作只依赖这些编码，不再依赖原始矩阵，因果链就清晰了。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "置零前",
        afterLabel: "置零后",
        sliderLabel: "拖动滑杆对比 3×3 矩阵置零前后的样子",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"置零前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[[1,1,1],[1,0,1],[1,1,1]]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只有中心是 0</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"置零后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[[1,0,1],[0,0,0],[1,0,1]]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">中心行与中心列全部清零</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"]
    },
    {
      id: "fig-space",
      title: "空间对比：额外数组 vs 首行首列",
      instruction:
        "点击额外数组与标记区热点，切换视角比较 O(m+n) 与 O(1) 两种写法的代价与适用场景。",
      caption: "额外数组简单但费空间；首行首列省空间，但要额外照顾首行首列自己。",
      svgModes: [
        {
          id: "mode-extra",
          label: "视角 1：额外数组 O(m+n)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="额外数组写法">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">rows 与 cols：一眼看懂，但多占 m+n 个格子</text>
  <g data-hotspot="hs-rows-array" tabindex="0">
    <rect x="80" y="80" width="600" height="52" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">rows = [false, true, false]</text>
    <text x="380" y="123" text-anchor="middle" font-size="12" fill="var(--text-secondary)">第 1 行含 0</text>
  </g>
  <g data-hotspot="hs-cols-array" tabindex="0">
    <rect x="80" y="150" width="600" height="52" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="175" text-anchor="middle" font-size="14" fill="var(--text-primary)">cols = [false, true, false]</text>
    <text x="380" y="193" text-anchor="middle" font-size="12" fill="var(--text-secondary)">第 1 列含 0</text>
  </g>
  <g data-hotspot="hs-cost" tabindex="0">
    <rect x="80" y="222" width="600" height="52" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="247" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(m+n)：3 行 + 3 列 = 6 个布尔值</text>
    <text x="380" y="265" text-anchor="middle" font-size="12" fill="var(--text-secondary)">思路最直接，适合先写出正确版本</text>
  </g>
  <g data-hotspot="hs-when" tabindex="0">
    <rect x="80" y="294" width="600" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="316" text-anchor="middle" font-size="12" fill="var(--text-primary)">面试可先写额外数组版，再优化到 O(1) 展示思路</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-rows-array",
              title: "rows 数组",
              detail:
                "rows 长度等于行数 m，rows[i]=true 表示第 i 行含 0。第一遍扫描时遇到 matrix[i][j]==0 就置 rows[i]=true，第二遍直接按它清零，不需要再关心 0 原来在哪个位置。"
            },
            {
              id: "hs-cols-array",
              title: "cols 数组",
              detail:
                "cols 长度等于列数 n，cols[j]=true 表示第 j 列含 0。行列两个数组互相独立，因此一个格子可以同时被两者命中，语义非常清晰。"
            },
            {
              id: "hs-cost",
              title: "空间代价",
              detail:
                "额外空间是 O(m+n)，当矩阵为 200×200 时就是 400 个布尔值。数值上不大，但面试官往往继续追问能否做到 O(1)，这就是进阶版本的动力。"
            },
            {
              id: "hs-when",
              title: "适用场景",
              detail:
                "如果只要求正确、不要求极致空间，额外数组写法最稳；如果题目明确要求原地或 O(1)，就必须用首行首列标记，同时处理首行首列自身的边界。"
            }
          ]
        },
        {
          id: "mode-o1",
          label: "视角 2：首行首列 O(1)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="O(1) 标记">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">把 rows/cols 搬进矩阵边缘，只多两个布尔值</text>
  <g data-hotspot="hs-o1-row0" tabindex="0">
    <rect x="80" y="76" width="600" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="105" text-anchor="middle" font-size="13" fill="var(--text-primary)">首行 = 原来的 cols 数组 + row0Zero 布尔值</text>
  </g>
  <g data-hotspot="hs-o1-col0" tabindex="0">
    <rect x="80" y="140" width="600" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="169" text-anchor="middle" font-size="13" fill="var(--text-primary)">首列 = 原来的 rows 数组 + col0Zero 布尔值</text>
  </g>
  <g data-hotspot="hs-o1-inner" tabindex="0">
    <rect x="80" y="204" width="600" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="228" text-anchor="middle" font-size="13" fill="var(--text-primary)">内部单元格 (1..m-1, 1..n-1) 两遍扫描</text>
    <text x="380" y="246" text-anchor="middle" font-size="12" fill="var(--text-secondary)">第一遍写标记，第二遍按标记清零</text>
  </g>
  <g data-hotspot="hs-o1-tradeoff" tabindex="0">
    <rect x="80" y="272" width="600" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">代价：首行首列的处理顺序更绕</text>
    <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-secondary)">省下 O(m+n) 空间，换来两个布尔变量与更细的顺序</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-o1-row0",
              title: "首行当列标记",
              detail:
                "matrix[0][j] 记录第 j 列是否需要清零，等价于原来的 cols[j]；但首行自己是否含 0 必须另存为 row0Zero，否则标记会把它覆盖，最后整行清零就会漏掉或误清。"
            },
            {
              id: "hs-o1-col0",
              title: "首列当行标记",
              detail:
                "matrix[i][0] 记录第 i 行是否需要清零，等价于原来的 rows[i]；首列自己的零信息保存在 col0Zero。matrix[0][0] 同时被两者共享，处理顺序要小心。"
            },
            {
              id: "hs-o1-inner",
              title: "内部两遍",
              detail:
                "内部单元格不参与标记存储，只负责“读原始值 → 写边缘标记”和“读边缘标记 → 清零”。两遍之间不修改标记区，因果关系保持干净。"
            },
            {
              id: "hs-o1-tradeoff",
              title: "权衡",
              detail:
                "O(1) 写法省下空间，但首行首列的处理顺序更绕，容易漏掉 col0Zero 或把 matrix[0][0] 用错；面试中先讲清不变量，再写代码更稳。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-markers",
      title: "主解法：首行首列标记 + 两遍扫描",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "本场景演示 O(1) 空间的矩阵置零：先保存首行/首列是否含 0，再把内部 0 标记到首行首列，最后按标记清零内部并处理首行首列。每一帧显示当前单元格、标记区状态与矩阵快照，并同步高亮 Python/JS 代码。",
      presets: [
        {
          label: "常规：中心 0",
          value: "1,1,1;1,0,1;1,1,1",
          explanation: "中心 0 让第 1 行与第 1 列清零，首行首列自身不含 0，最终十字形。"
        },
        {
          label: "边界：角落 0",
          value: "0,1;2,3",
          explanation: "matrix[0][0]=0 同时让 row0Zero 与 col0Zero 为真，首行首列都要清零。"
        },
        {
          label: "反直觉：没有 0",
          value: "1,2;3,4",
          explanation: "没有任何 0，标记始终为 false，矩阵保持原样；但标记区仍是原值，不能误清。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的矩阵，例如：1,1,1;1,0,1;1,1,1",
        placeholder: "例如: 1,1,1;1,0,1;1,1,1",
        example: "1,1,1;1,0,1;1,1,1",
        limits: "1~5 行、1~5 列，元素为 -100~100 的整数；空串、非整数、行列不齐会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def set_zeroes(matrix):
    m, n = len(matrix), len(matrix[0])
    row0 = any(matrix[0][j] == 0 for j in range(n))
    col0 = any(matrix[i][0] == 0 for i in range(m))
    for i in range(1, m):
        for j in range(1, n):
            if matrix[i][j] == 0:
                matrix[i][0] = 0
                matrix[0][j] = 0
    for i in range(1, m):
        for j in range(1, n):
            if matrix[i][0] == 0 or matrix[0][j] == 0:
                matrix[i][j] = 0
    if row0:
        for j in range(n):
            matrix[0][j] = 0
    if col0:
        for i in range(m):
            matrix[i][0] = 0`,
        js: `function setZeroes(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  let row0Zero = false;
  let col0Zero = false;
  for (let j = 0; j < n; j += 1) if (matrix[0][j] === 0) row0Zero = true;
  for (let i = 0; i < m; i += 1) if (matrix[i][0] === 0) col0Zero = true;
  for (let i = 1; i < m; i += 1) {
    for (let j = 1; j < n; j += 1) {
      if (matrix[i][j] === 0) {
        matrix[i][0] = 0;
        matrix[0][j] = 0;
      }
    }
  }
  for (let i = 1; i < m; i += 1) {
    for (let j = 1; j < n; j += 1) {
      if (matrix[i][0] === 0 || matrix[0][j] === 0) {
        matrix[i][j] = 0;
      }
    }
  }
  if (row0Zero) for (let j = 0; j < n; j += 1) matrix[0][j] = 0;
  if (col0Zero) for (let i = 0; i < m; i += 1) matrix[i][0] = 0;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：原地置零。",
          "2": "取行列数。",
          "3": "首行是否含 0。",
          "4": "首列是否含 0。",
          "5": "第一遍只扫内部行。",
          "6": "内部列。",
          "7": "发现 0。",
          "8": "行标记写到首列。",
          "9": "列标记写到首行。",
          "10": "第二遍扫内部行。",
          "11": "内部列。",
          "12": "任一标记为 0。",
          "13": "清零当前格。",
          "14": "首行原本含 0。",
          "15": "逐列处理首行。",
          "16": "首行清零。",
          "17": "首列原本含 0。",
          "18": "逐行处理首列。",
          "19": "首列清零。"
        },
        js: {
          "1": "函数定义：原地置零。",
          "2": "行数。",
          "3": "列数。",
          "4": "首行零标记。",
          "5": "首列零标记。",
          "6": "扫描首行。",
          "7": "扫描首列。",
          "8": "第一遍：内部行。",
          "9": "内部列。",
          "10": "发现 0。",
          "11": "写行标记。",
          "12": "写列标记。",
          "16": "第二遍：内部行。",
          "17": "内部列。",
          "18": "读取行列标记。",
          "19": "清零。",
          "23": "首行按布尔值处理。",
          "24": "首列按布尔值处理。",
          "25": "函数结束，矩阵已原地修改。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：matrix[i][0] 是第 i 行的标记，matrix[0][j] 是第 j 列的标记；row0Zero/col0Zero 单独保存首行首列原始信息。",
      quizPromptCount: 1,
      ariaLabel: "矩阵标记动画舞台：网格显示当前值与标记，侧栏显示首行首列布尔值和标记数。"
    },
    {
      id: "scene-contrast-extra",
      title: "对照解法：额外 rows/cols 数组",
      kind: "contrast",
      visualizerType: "matrix-grid",
      summary:
        "本场景用两个布尔数组记录含 0 的行与列，再统一清零。每一帧显示 rows、cols 的内容与当前单元格；它比 O(1) 写法直白，但空间 O(m+n)，用来解释“标记信息放在哪里”这一核心取舍。",
      presets: [
        {
          label: "常规：中心 0",
          value: "1,1,1;1,0,1;1,1,1",
          explanation: "rows=[0,1,0]，cols=[0,1,0]，第二遍把第 1 行第 1 列全部清零。"
        },
        {
          label: "边界：角落 0",
          value: "0,1;2,3",
          explanation: "rows=[1,0]，cols=[1,0]，第 0 行与第 0 列清零，结果 [[0,0],[0,3]]。"
        },
        {
          label: "反直觉：没有 0",
          value: "1,2;3,4",
          explanation: "两个数组全为 false，第二遍一个格子都不改，矩阵保持 [[1,2],[3,4]]。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的矩阵，例如：1,1,1;1,0,1;1,1,1",
        placeholder: "例如: 1,1,1;1,0,1;1,1,1",
        example: "1,1,1;1,0,1;1,1,1",
        limits: "1~5 行、1~5 列，元素为 -100~100 的整数；空串、非整数、行列不齐会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def set_zeroes_extra(matrix):
    m, n = len(matrix), len(matrix[0])
    rows = [False] * m
    cols = [False] * n
    for i in range(m):
        for j in range(n):
            if matrix[i][j] == 0:
                rows[i] = True
                cols[j] = True
    for i in range(m):
        for j in range(n):
            if rows[i] or cols[j]:
                matrix[i][j] = 0`,
        js: `function setZeroesExtra(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const rows = new Array(m).fill(false);
  const cols = new Array(n).fill(false);
  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (matrix[i][j] === 0) {
        rows[i] = true;
        cols[j] = true;
      }
    }
  }
  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (rows[i] || cols[j]) matrix[i][j] = 0;
    }
  }
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：额外数组写法。",
          "2": "行列数。",
          "3": "行标记数组。",
          "4": "列标记数组。",
          "5": "遍历每一行。",
          "6": "遍历每一列。",
          "7": "发现 0。",
          "8": "标记该行。",
          "9": "标记该列。",
          "10": "第二遍遍历行。",
          "11": "第二遍遍历列。",
          "12": "任一标记为真。",
          "13": "清零。"
        },
        js: {
          "1": "函数定义：额外数组写法。",
          "2": "行数。",
          "3": "列数。",
          "4": "行标记数组。",
          "5": "列标记数组。",
          "6": "第一遍遍历行。",
          "7": "遍历列。",
          "8": "发现 0。",
          "9": "标记行。",
          "10": "标记列。",
          "14": "第二遍遍历行。",
          "15": "遍历列。",
          "16": "按标记清零。",
          "19": "函数结束。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：rows[i] 表示第 i 行含 0，cols[j] 表示第 j 列含 0；第二遍只依赖这两个数组。",
      quizPromptCount: 1,
      ariaLabel: "额外数组对照动画舞台：网格上方显示行列标记数组，逐帧展示标记与清零。"
    }
  ],

  pitfalls: [
    {
      title: "边扫描边清零，引发连锁反应",
      badHtml: "<p>错误做法：遇到 0 立即把整行整列改成 0。</p>",
      goodHtml: "<p>正确做法：第一遍只记录行列标记，第二遍再统一清零。</p>",
      badCode: "for (let i = 0; i < m; i += 1)\n  for (let j = 0; j < n; j += 1)\n    if (matrix[i][j] === 0) clearRowAndCol(i, j);",
      goodCode: "// 第一遍：只写标记\n// 第二遍：按标记清零\nfor (let i = 1; i < m; i += 1)\n  for (let j = 1; j < n; j += 1)\n    if (matrix[i][0] === 0 || matrix[0][j] === 0) matrix[i][j] = 0;",
      why: "新写出的 0 会被后续扫描当成原始 0，行列不断扩散，最终几乎整个矩阵都变 0。"
    },
    {
      title: "忘记首行/首列自己的零信息",
      badHtml: "<p>错误做法：直接用首行首列当标记，却没有 row0Zero、col0Zero。</p>",
      goodHtml: "<p>正确做法：先扫描首行首列保存两个布尔值，最后再按它们清零。</p>",
      badCode: "matrix[0][j] = 0; // 覆盖首行原始值，之后无法判断首行是否含 0\nmatrix[i][0] = 0;",
      goodCode: "let row0Zero = false;\nlet col0Zero = false;\nfor (let j = 0; j < n; j += 1) if (matrix[0][j] === 0) row0Zero = true;\nfor (let i = 0; i < m; i += 1) if (matrix[i][0] === 0) col0Zero = true;",
      why: "标记会覆盖首行首列的原始 0，若不提前保存，就可能漏掉首行或首列的清零。"
    },
    {
      title: "第二遍仍看原始值而不是标记",
      badHtml: "<p>错误做法：第二遍写成 if (matrix[i][j] === 0) 再清零，等于什么也没做。</p>",
      goodHtml: "<p>正确做法：第二遍看 matrix[i][0] 与 matrix[0][j] 两个标记。</p>",
      badCode: "if (matrix[i][j] === 0) matrix[i][j] = 0;",
      goodCode: "if (matrix[i][0] === 0 || matrix[0][j] === 0) matrix[i][j] = 0;",
      why: "第二遍的职责是“应用标记”，原始 0 在第一遍已经被编码到边缘，直接看自己不会有新信息。"
    }
  ],

  interview: [
    {
      question: "为什么首行首列可以当标记数组，需要额外保存什么？",
      answer:
        "因为第 i 行是否需要清零可以存在 matrix[i][0]，第 j 列可以存在 matrix[0][j]，位置刚好一一对应。唯一的问题是两个标记区本身也是数据，必须先用 row0Zero、col0Zero 保存它们是否含 0，最后再处理。",
      followUp: "matrix[0][0] 同时属于首行和首列，你会怎么安排顺序避免混乱？"
    },
    {
      question: "如果矩阵非常大，例如 10^5 × 10^5 但只有少量 0，怎么优化？",
      answer:
        "可以先用哈希集合只记录含 0 的行号与列号，遍历非零元素时按集合清零；空间与 0 的个数成正比，而不是与行列数成正比。也可以只保存行列集合，再对每行每列批量处理。",
      followUp: "这种稀疏做法的最坏空间是多少？"
    },
    {
      question: "为什么不能只扫一遍就完成？",
      answer:
        "因为清零会制造新的 0，如果边扫边清，后续无法区分原始 0 与派生 0。两遍法把“收集信息”和“应用信息”分开，保证第二遍读到的标记只来自原始数据。",
      followUp: "如果允许 O(mn) 额外空间，能一遍完成吗？"
    }
  ],

  quiz: [
    {
      question: "O(1) 写法中，matrix[i][0] 表示什么？",
      options: ["第 i 行是否需要清零", "第 i 列的原始值", "首行是否含 0"],
      answerIndex: 0,
      explanation: "首列被借用作行标记。"
    },
    {
      question: "为什么需要 row0Zero 与 col0Zero？",
      options: ["首行首列的原始零信息会被标记覆盖", "为了加速循环", "为了去重"],
      answerIndex: 0,
      explanation: "标记区和数据重叠，必须先把自身信息另存。"
    },
    {
      question: "第二遍扫描内部单元格时依据什么判断？",
      options: ["matrix[i][0] 与 matrix[0][j]", "matrix[i][j] 自己", "i 与 j 的大小"],
      answerIndex: 0,
      explanation: "第二遍是应用标记，而不是重新发现 0。"
    },
    {
      question: "额外数组写法与 O(1) 写法的空间复杂度分别是？",
      options: ["O(m+n) 与 O(1)", "O(1) 与 O(m+n)", "都是 O(mn)"],
      answerIndex: 0,
      explanation: "额外数组版需要 rows 与 cols；标记版只多两个布尔变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0054", reason: "螺旋矩阵同样需要在二维网格中维护边界与访问状态，可对照标记区的思想。" },
    { id: "lc0048", reason: "旋转图像也是原地修改矩阵，必须在覆盖前保存信息，与首行首列标记的取舍相同。" },
    { id: "lc0238", reason: "另一道强调 O(1) 额外空间的数组题，用前后缀分解替代额外数组。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
