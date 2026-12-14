/* ==========================================================================
   hot100/data/lc0240.js — LeetCode 240：搜索二维矩阵 II（中等，矩阵）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_ROWS = 8;
const MAX_COLS = 8;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

/** 解析 "matrix=[[1,4],[2,5]]; target=5"；任何异常输入都返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入矩阵与目标值，例如：matrix=[[1,4,7],[2,5,8]]; target=5" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写 matrix=[[...]]; target=数字。" };
    }
    if (text.length > 800) {
      return { ok: false, error: `输入过长，请把矩阵控制在 ${MAX_ROWS}×${MAX_COLS} 以内。` };
    }
    const normalized = text
      .replace(/；/g, ";")
      .replace(/，/g, ",")
      .replace(/：/g, ":")
      .replace(/\s+/g, " ");
    const parts = normalized.split(";");
    let matrix = null;
    let target = null;
    for (const part of parts) {
      const piece = part.trim();
      if (piece === "") continue;
      const eq = piece.indexOf("=");
      if (eq < 0) {
        return { ok: false, error: `片段“${piece}”缺少等号，请写成 matrix=...; target=...` };
      }
      const key = piece.slice(0, eq).trim().toLowerCase();
      const valText = piece.slice(eq + 1).trim();
      if (key === "matrix") {
        if (matrix !== null) return { ok: false, error: "matrix 只能出现一次。" };
        try {
          matrix = JSON.parse(valText);
        } catch (error) {
          return { ok: false, error: "matrix 不是合法二维数组，请写成 [[1,4],[2,5]] 的形式。" };
        }
      } else if (key === "target") {
        if (target !== null) return { ok: false, error: "target 只能出现一次。" };
        if (!/^-?\d+$/.test(valText)) {
          return { ok: false, error: `target“${valText}”不是整数。` };
        }
        target = Number(valText);
      } else {
        return { ok: false, error: `未知字段“${key}”，只支持 matrix 与 target。` };
      }
    }
    if (matrix === null) return { ok: false, error: "缺少 matrix=[[...]] 片段。" };
    if (target === null) return { ok: false, error: "缺少 target=数字 片段。" };
    if (!Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0]) || matrix[0].length === 0) {
      return { ok: false, error: "matrix 必须是非空二维数组。" };
    }
    if (matrix.length > MAX_ROWS || matrix[0].length > MAX_COLS) {
      return { ok: false, error: `矩阵过大，请控制在 ${MAX_ROWS} 行 × ${MAX_COLS} 列以内。` };
    }
    const cols = matrix[0].length;
    for (let r = 0; r < matrix.length; r += 1) {
      const rowVals = matrix[r];
      if (!Array.isArray(rowVals) || rowVals.length !== cols) {
        return { ok: false, error: `第 ${r} 行不是长度 ${cols} 的数组，矩阵必须每行等长。` };
      }
      for (let c = 0; c < cols; c += 1) {
        const v = rowVals[c];
        if (!Number.isInteger(v)) {
          return { ok: false, error: `matrix[${r}][${c}]=${JSON.stringify(v)} 不是整数。` };
        }
        if (v < MIN_VALUE || v > MAX_VALUE) {
          return { ok: false, error: `matrix[${r}][${c}]=${v} 超出 32 位整数范围。` };
        }
        if (c > 0 && rowVals[c - 1] > v) {
          return { ok: false, error: `第 ${r} 行不是非递减：${rowVals[c - 1]} 在 ${v} 左边却更大。` };
        }
        if (r > 0 && matrix[r - 1][c] > v) {
          return { ok: false, error: `第 ${c} 列不是非递减：${matrix[r - 1][c]} 在 ${v} 上面却更大。` };
        }
      }
    }
    if (target < MIN_VALUE || target > MAX_VALUE) {
      return { ok: false, error: `target=${target} 超出 32 位整数范围。` };
    }
    return { ok: true, data: { matrix, target } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按 matrix=[[...]]; target=数字 书写。" };
  }
}

/** matrix-grid 载荷：右上角阶梯搜索的当前格、已淘汰行/列与侧栏。 */
function buildGridVisual(matrix, opts) {
  const o = opts || {};
  const rows = matrix.length;
  const cols = matrix[0].length;
  const row = clampInt(o.row, 0, rows - 1);
  const col = clampInt(o.col, 0, cols - 1);
  const target = o.target;
  const found = Boolean(o.found);

  const cells = matrix.map((rowVals, r) =>
    rowVals.map((v, c) => {
      let state = "idle";
      let label = "";
      if (r === row && c === col) {
        state = found ? "swap" : "active";
        label = found ? "命中" : "当前";
      } else if (r < row || c > col) {
        state = "done";
        label = "淘汰";
      }
      return { value: String(v), state, label };
    })
  );

  return {
    type: "matrix-grid",
    cells,
    rowMarks: matrix.map((_, r) => ({
      index: r,
      label: r < row ? `行${r} 已淘汰` : r === row ? `行${r} 当前` : `行${r} 待定`,
      state: r < row ? "done" : r === row ? "active" : "idle"
    })),
    colMarks: matrix[0].map((_, c) => ({
      index: c,
      label: c > col ? `列${c} 已淘汰` : c === col ? `列${c} 当前` : `列${c} 待定`,
      state: c > col ? "done" : c === col ? "active" : "idle"
    })),
    sidePanel: [
      { label: "target", value: String(target) },
      { label: "当前格子", value: `(${row},${col}) = ${matrix[row][col]}` },
      { label: "剩余搜索区", value: `${row}~${rows - 1} 行 × 0~${col} 列` }
    ]
  };
}

/** partition-search 载荷：逐行二分的当前区间、mid 候选与公式条。 */
function buildRowSearchVisual(matrix, opts) {
  const o = opts || {};
  const rows = matrix.length;
  const rowIndex = clampInt(o.row, 0, rows - 1);
  const rowVals = matrix[rowIndex];
  const left = clampInt(o.left, 0, rowVals.length - 1);
  const right = clampInt(o.right, 0, rowVals.length - 1);
  const mid = o.mid === undefined ? null : clampInt(o.mid, 0, rowVals.length - 1);
  const target = o.target;

  const seq = rowVals.map((v, i) => {
    let state = "idle";
    if (mid !== null && i === mid) state = "swap";
    else if (i < left || i > right) state = "done";
    return { value: v, label: `c${i}`, state };
  });

  return {
    type: "partition-search",
    leftSeq: seq,
    cutLeft: left,
    cutRight: right,
    range: { seq: "left", lo: left, hi: right, label: `第 ${rowIndex} 行区间 [${left},${right}]` },
    candidate:
      mid === null
        ? undefined
        : { value: rowVals[mid], label: `mid=${mid}`, seq: "left", index: mid, state: "swap" },
    pointers: [
      { name: "L", seq: "left", index: left, color: "a" },
      { name: "R", seq: "left", index: right, color: "b" }
    ],
    formulaText: `第 ${rowIndex} 行二分：row[mid]=${mid === null ? "?" : rowVals[mid]} 与 target=${target} 比较`
  };
}

/** 主场景：从右上角出发，大于目标左移、小于目标下移。 */
function traceGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const target = data.target;
  const rows = matrix.length;
  const cols = matrix[0].length;
  const steps = [];
  let row = 0;
  let col = cols - 1;
  let comparisons = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：从右上角出发",
    description: `矩阵是 ${rows} 行 × ${cols} 列，target=${target}；起点是右上角 (0,${cols - 1})，值为 ${matrix[0][cols - 1]}。向左列号减小，向下行号增大，所以每一步都能整行或整列地淘汰。`,
    codeLines: { py: [4], js: [3, 4] },
    variables: [
      { name: "row", value: "0", changed: true },
      { name: "col", value: String(cols - 1), changed: true },
      { name: "target", value: String(target), changed: true }
    ],
    visual: buildGridVisual(matrix, { row: 0, col: cols - 1, target }),
    invariant: "不变量：[0,row) 行全部小于 target，(col,cols) 列全部大于 target。",
    annotation: "右上角同时是所在行最大、所在列最小"
  });

  while (row < rows && col >= 0) {
    if (steps.length >= MAX_STEPS) break;
    const value = matrix[row][col];
    comparisons += 1;
    const frame = {
      title: `比较第 ${comparisons} 次：(${row},${col}) = ${value}`,
      description: `当前格子 (${row},${col}) 的值是 ${value}，target=${target}；${
        value === target
          ? "两者相等，直接命中。"
          : value > target
          ? `${value} 比目标大，这一列下方的数只会更大，整列可以淘汰。`
          : `${value} 比目标小，这一行右边的数只会更大但本行左侧更小，整行可以淘汰。`
      }`,
      codeLines: { py: [5, 6], js: [5, 6] },
      variables: [
        { name: "row", value: String(row), changed: false },
        { name: "col", value: String(col), changed: false },
        { name: "matrix[row][col]", value: String(value), changed: true },
        { name: "comparisons", value: String(comparisons), changed: true }
      ],
      visual: buildGridVisual(matrix, { row, col, target }),
      invariant: `不变量：已淘汰 ${row} 行与 ${cols - 1 - col} 列，剩余区域是 ${row}~${rows - 1} 行 × 0~${col} 列。`,
      why: `x=${value} 与 target=${target} 的差为 ${value - target}，正负号决定淘汰行还是列。`
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt =
        value === target
          ? {
              question: `(0,${col}) 的值 ${value} 恰好等于 target=${target}，下一步应该？`,
              options: ["立即返回找到", "继续向左移动", "继续向下移动"],
              answerIndex: 0,
              explanation: "相等就是命中，不需要再淘汰任何行列。"
            }
          : value > target
          ? {
              question: `(0,${col}) 的值 ${value} 大于 target=${target}，下一步应该？`,
              options: ["向左移动一列", "向下移动一行", "从左上角重新开始"],
              answerIndex: 0,
              explanation: "该列从上到下非递减，当前格已经大于目标，下面的只会更大，所以整列淘汰。"
            }
          : {
              question: `(0,${col}) 的值 ${value} 小于 target=${target}，下一步应该？`,
              options: ["向下移动一行", "向左移动一列", "立即返回没找到"],
              answerIndex: 0,
              explanation: "该行从左到右非递减，当前格已经小于目标，左边的只会更小，所以整行淘汰。"
            };
    }
    push(frame);

    if (value === target) {
      push({
        title: `命中：(${row},${col}) = ${target}`,
        description: `第 ${comparisons} 次比较时 (${row},${col}) 的值正好等于 target=${target}，返回 true；整个过程最多走 ${rows + cols - 1} 步，本例实际走了 ${comparisons} 次比较。`,
        codeLines: { py: [7, 8], js: [7] },
        variables: [
          { name: "row", value: String(row), changed: false },
          { name: "col", value: String(col), changed: false },
          { name: "结果", value: "true", changed: true }
        ],
        visual: buildGridVisual(matrix, { row, col, target, found: true }),
        invariant: "终止：找到 target，提前结束。",
        annotation: "命中后直接返回"
      });
      return steps;
    }

    if (value > target) {
      col -= 1;
      push({
        title: `淘汰第 ${col + 1} 列：col 减到 ${col}`,
        description: `因为 ${value} > ${target}，第 ${col + 1} 列的所有元素都不小于 ${value}，全部大于目标，于是 col 从 ${col + 1} 减到 ${col}；剩余区域变成 0~${col} 列。`,
        codeLines: { py: [9, 10], js: [8, 9] },
        variables: [
          { name: "col", value: String(col), changed: true },
          { name: "row", value: String(row), changed: false },
          { name: "已淘汰列数", value: String(cols - 1 - col), changed: true }
        ],
        visual: buildGridVisual(matrix, { row, col: Math.max(0, col), target }),
        invariant: `不变量：第 ${col + 1} 列起全部大于 target，剩余搜索区右边界收缩到 ${col}。`,
        why: `列内元素从上到下非递减，${value} 已是该列最小可见值，仍大于 ${target}。`
      });
    } else {
      row += 1;
      push({
        title: `淘汰第 ${row - 1} 行：row 增到 ${row}`,
        description: `因为 ${value} < ${target}，第 ${row - 1} 行所有元素都不大于 ${value}，全部小于目标，于是 row 从 ${row - 1} 增到 ${row}；剩余区域从第 ${row} 行开始。`,
        codeLines: { py: [11, 12], js: [10, 11] },
        variables: [
          { name: "row", value: String(row), changed: true },
          { name: "col", value: String(col), changed: false },
          { name: "已淘汰行数", value: String(row), changed: true }
        ],
        visual: buildGridVisual(matrix, { row: Math.min(rows - 1, row), col, target }),
        invariant: `不变量：第 0~${row - 1} 行全部小于 target，剩余搜索区上边界收缩到 ${row}。`,
        why: `行内元素从左到右非递减，${value} 已是该行最大可见值，仍小于 ${target}。`
      });
    }
  }

  push({
    title: `搜索区为空：返回 false`,
    description: `row=${row}、col=${col}，循环条件 row < ${rows} 且 col >= 0 不再成立，说明剩余区域为空，矩阵中不存在 target=${target}；共比较 ${comparisons} 次。`,
    codeLines: { py: [13], js: [14] },
    variables: [
      { name: "row", value: String(row), changed: true },
      { name: "col", value: String(col), changed: true },
      { name: "结果", value: "false", changed: true }
    ],
    visual: buildGridVisual(matrix, { row: rows - 1, col: 0, target }),
    invariant: "终止：剩余搜索区为空，所有可能位置都被淘汰。",
    annotation: "行列指针越界即结束"
  });

  return steps;
}

/** 对照场景：逐行做普通二分查找。 */
function contrastGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const target = data.target;
  const steps = [];
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：准备逐行二分",
    description: `矩阵共 ${matrix.length} 行，target=${target}；对每一行单独做二分查找，行内有序即可，不利用列的有序性。`,
    codeLines: { py: [1], js: [1] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "行数", value: String(matrix.length), changed: true }
    ],
    visual: buildRowSearchVisual(matrix, { row: 0, left: 0, right: matrix[0].length - 1, target }),
    invariant: "不变量：每一行内部有序，二分只依赖行内顺序。",
    annotation: "逐行二分不利用列信息"
  });

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    if (steps.length >= MAX_STEPS) break;
    const rowVals = matrix[rowIndex];
    let left = 0;
    let right = rowVals.length - 1;
    let rowComparisons = 0;
    push({
      title: `进入第 ${rowIndex} 行：区间 [0,${right}]`,
      description: `第 ${rowIndex} 行是 [${rowVals.join(", ")}]，长度 ${rowVals.length}；二分区间初始为 [0,${right}]，目标仍然是 ${target}。`,
      codeLines: { py: [2, 3], js: [2, 3, 4] },
      variables: [
        { name: "rowIndex", value: String(rowIndex), changed: true },
        { name: "left", value: "0", changed: true },
        { name: "right", value: String(right), changed: true }
      ],
      visual: buildRowSearchVisual(matrix, { row: rowIndex, left, right, target }),
      invariant: `不变量：第 ${rowIndex} 行内 target 若存在，一定在 [${left},${right}] 中。`
    });

    while (left <= right) {
      if (steps.length >= MAX_STEPS) break;
      const mid = (left + right) >> 1;
      const value = rowVals[mid];
      rowComparisons += 1;
      const frame = {
        title: `第 ${rowIndex} 行：mid=${mid}，值 ${value}`,
        description: `在 [${left},${right}] 中取中点 mid=${mid}，row[mid]=${value} 与 target=${target} 比较；${
          value === target ? "相等，命中。" : value < target ? "小于目标，左半区连同 mid 一起淘汰。" : "大于目标，右半区连同 mid 一起淘汰。"
        }`,
        codeLines: { py: [4, 5, 6], js: [5, 6, 7] },
        variables: [
          { name: "rowIndex", value: String(rowIndex), changed: false },
          { name: "left", value: String(left), changed: false },
          { name: "right", value: String(right), changed: false },
          { name: "mid", value: String(mid), changed: true },
          { name: "row[mid]", value: String(value), changed: true }
        ],
        visual: buildRowSearchVisual(matrix, { row: rowIndex, left, right, mid, target }),
        invariant: `不变量：target 若在本行，只能位于 [${left},${right}]。`,
        why: `区间中点 mid=${mid} 把候选范围切成两半，比较一次即可丢掉一半。`
      };
      if (firstQuiz) {
        firstQuiz = false;
        frame.quizPrompt =
          value < target
            ? {
                question: `row[mid]=${value} 小于 target=${target}，left 应该变成？`,
                options: [`left = ${mid + 1}`, `left = ${mid}`, "left 不动，right 减一"],
                answerIndex: 0,
                explanation: "mid 及其左侧都小于等于 row[mid] < target，可以整体淘汰，所以 left = mid + 1。"
              }
            : value > target
            ? {
                question: `row[mid]=${value} 大于 target=${target}，right 应该变成？`,
                options: [`right = ${mid - 1}`, `right = ${mid}`, "right 不动，left 加一"],
                answerIndex: 0,
                explanation: "mid 及其右侧都大于等于 row[mid] > target，可以整体淘汰，所以 right = mid - 1。"
              }
            : {
                question: `row[mid]=${value} 等于 target=${target}，应该？`,
                options: ["返回 true", "继续二分", "把 left 加一"],
                answerIndex: 0,
                explanation: "相等即命中，无需继续。"
              };
      }
      push(frame);

      if (value === target) {
        push({
          title: `第 ${rowIndex} 行命中：row[${mid}] = ${target}`,
          description: `在第 ${rowIndex} 行第 ${mid} 列找到 target=${target}，返回 true；本行只比较了 ${rowComparisons} 次，前 ${rowIndex} 行均已排除。`,
          codeLines: { py: [7], js: [7] },
          variables: [
            { name: "rowIndex", value: String(rowIndex), changed: false },
            { name: "mid", value: String(mid), changed: false },
            { name: "结果", value: "true", changed: true }
          ],
          visual: buildRowSearchVisual(matrix, { row: rowIndex, left: mid, right: mid, mid, target }),
          invariant: "终止：命中目标。",
          annotation: "行内二分命中"
        });
        return steps;
      }

      if (value < target) {
        left = mid + 1;
        push({
          title: `第 ${rowIndex} 行：left 移到 ${left}`,
          description: `row[${mid}]=${value} < ${target}，下标 0~${mid} 全部淘汰，left 从 ${mid} 变成 ${left}；新区间是 [${left},${right}]。`,
          codeLines: { py: [8, 9], js: [8, 9] },
          variables: [
            { name: "left", value: String(left), changed: true },
            { name: "right", value: String(right), changed: false }
          ],
          visual: buildRowSearchVisual(matrix, { row: rowIndex, left, right, mid, target }),
          invariant: `不变量：候选区间收缩为 [${left},${right}]。`
        });
      } else {
        right = mid - 1;
        push({
          title: `第 ${rowIndex} 行：right 移到 ${right}`,
          description: `row[${mid}]=${value} > ${target}，下标 ${mid}~${rowVals.length - 1} 全部淘汰，right 从 ${mid} 变成 ${right}；新区间是 [${left},${right}]。`,
          codeLines: { py: [10, 11], js: [10, 11] },
          variables: [
            { name: "left", value: String(left), changed: false },
            { name: "right", value: String(right), changed: true }
          ],
          visual: buildRowSearchVisual(matrix, { row: rowIndex, left, right: Math.max(0, right), mid, target }),
          invariant: `不变量：候选区间收缩为 [${left},${right}]。`
        });
      }
    }

    push({
      title: `第 ${rowIndex} 行搜索结束：没有找到`,
      description: `left=${left} 已经大于 right=${right}，第 ${rowIndex} 行不包含 ${target}；进入下一行继续二分。`,
      codeLines: { py: [2], js: [2] },
      variables: [
        { name: "rowIndex", value: String(rowIndex), changed: false },
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true }
      ],
      visual: buildRowSearchVisual(matrix, { row: rowIndex, left: 0, right: rowVals.length - 1, target }),
      invariant: `第 ${rowIndex} 行的候选区间为空，本行排除。`
    });
  }

  push({
    title: "所有行都排除：返回 false",
    description: `${matrix.length} 行全部二分完毕仍未找到 target=${target}，返回 false；总比较次数约为 ${matrix.length} × log2(列数)。`,
    codeLines: { py: [12], js: [15] },
    variables: [
      { name: "行数", value: String(matrix.length), changed: false },
      { name: "结果", value: "false", changed: true }
    ],
    visual: buildRowSearchVisual(matrix, { row: matrix.length - 1, left: 0, right: matrix[matrix.length - 1].length - 1, target }),
    invariant: "终止：每一行的候选区间都为空。",
    annotation: "逐行二分全部结束"
  });

  return steps;
}

const TRACE_CODE_PY = `def search_matrix(matrix, target):
    if not matrix or not matrix[0]:
        return False
    row, col = 0, len(matrix[0]) - 1
    while row < len(matrix) and col >= 0:
        value = matrix[row][col]
        if value == target:
            return True
        if value > target:
            col -= 1
        else:
            row += 1
    return False`;

const TRACE_CODE_JS = `function searchMatrix(matrix, target) {
  if (matrix.length === 0 || matrix[0].length === 0) return false;
  let row = 0;
  let col = matrix[0].length - 1;
  while (row < matrix.length && col >= 0) {
    const value = matrix[row][col];
    if (value === target) return true;
    if (value > target) {
      col -= 1;
    } else {
      row += 1;
    }
  }
  return false;
}`;

const CONTRAST_CODE_PY = `def search_rows(matrix, target):
    for row in matrix:
        left, right = 0, len(row) - 1
        while left <= right:
            mid = (left + right) // 2
            if row[mid] == target:
                return True
            if row[mid] < target:
                left = mid + 1
            else:
                right = mid - 1
    return False`;

const CONTRAST_CODE_JS = `function searchRows(matrix, target) {
  for (const row of matrix) {
    let left = 0;
    let right = row.length - 1;
    while (left <= right) {
      const mid = (left + right) >> 1;
      if (row[mid] === target) return true;
      if (row[mid] < target) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }
  return false;
}`;

const PROBLEM_DATA = {
  id: "lc0240",
  number: 240,
  order: 21,
  title: "搜索二维矩阵 II",
  difficulty: "中等",
  categoryId: "matrix",
  estimatedTime: "30~50 分钟",
  signals: ["右上起点", "淘汰行或列", "行列有序", "线性搜索"],
  tags: ["矩阵", "二分查找", "搜索"],
  relatedTopicIds: ["11-graph-traversal"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0240",
  hrefHot: "problem.html?id=lc0240",
  dataFile: "hot100/data/lc0240.js",
  oneLiner: "从右上角出发，每次比较都能整行或整列地淘汰，最多 m+n 步锁定目标。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个 m 行 n 列的整数矩阵，它有两个性质：每一行从左到右递增，每一列从上到下递增。再给一个目标整数 target，判断 target 是否出现在矩阵里。</p><p>这道题的关键不是“遍历所有格子”，而是利用两个方向的有序性：右上角的元素是“本行最大、本列最小”的特殊位置，把它与 target 比较，就能一次排除一整行或一整列。</p><p>注意矩阵的行列都非严格递增，允许重复值；只要存在一个等于 target 的格子就算找到。</p>",
    examples: [
      {
        input:
          "matrix = [[1,4,7,11,15],[2,5,8,12,19],[3,6,9,16,22],[10,13,14,17,24],[18,21,23,26,30]], target = 5",
        output: "true",
        explanation:
          "从右上角 (0,4)=15 出发：15 大于 5，淘汰第 4 列；接着 (0,3)=11 大于 5，淘汰第 3 列；(0,2)=7 大于 5，淘汰第 2 列；(0,1)=4 小于 5，淘汰第 0 行；(1,1)=5 命中，返回 true。共 5 次比较。"
      },
      {
        input:
          "matrix = [[1,4,7,11,15],[2,5,8,12,19],[3,6,9,16,22],[10,13,14,17,24],[18,21,23,26,30]], target = 20",
        output: "false",
        explanation:
          "同样从右上角出发，逐次淘汰：15 小于 20 淘汰第 0 行，19 小于 20 淘汰第 1 行，22 大于 20 淘汰第 4 列，16 小于 20 淘汰第 2 行，17 小于 20 淘汰第 3 行，24 大于 20 淘汰第 3 列，23 大于 20 淘汰第 2 列，21 大于 20 淘汰第 1 列，最后 (4,0)=18 小于 20 淘汰第 4 行，行列指针越界，返回 false。"
      }
    ],
    constraints: [
      "m == matrix.length，n == matrix[i].length，1 <= m, n <= 300：矩阵可能很大，逐个扫描是 9 万格；右上角搜索最多 m+n-1 步（约 600 步），所以必须利用有序性而不是暴力枚举。",
      "-10^9 <= matrix[i][j], target <= 10^9：数值范围大且可能为负，不能用“值当数组下标”之类的技巧；比较只需整数大小，不会溢出。",
      "每行从左到右非递减：这是“大于目标就淘汰列”的依据——当前格是本列最小值，它都大于目标，下面的元素只会更大。",
      "每列从上到下非递减：这是“小于目标就淘汰行”的依据——当前格是本行最大值，它都小于目标，左边的元素只会更小。",
      "matrix[i][j] 可以是重复值：比较时用等号严格判断，遇到相等立即返回，重复值不影响正确性。"
    ],
    terms: [
      "右上角起点：位置 (0, n-1)，它是第 0 行的最大值、第 n-1 列的最小值。",
      "淘汰：确定一整行或一整列不可能包含目标后，把指针移过它。",
      "搜索区：尚未淘汰的行区间 [row, m-1] 与列区间 [0, col] 的交集。",
      "阶梯搜索：每次只向左或向下走一步，路径像下楼梯。",
      "逐行二分：对每一行单独二分，正确但浪费了列的有序信息。"
    ]
  },

  hints: [
    "识别题型：题目同时给出“行有序”和“列有序”，这不是普通矩阵；第一反应不该是双层循环，而是找一个“同时卡住行和列”的观察点，让一次比较能排除一整条线。",
    "找不变量：如果从左下角或右上角出发，当前格同时是“某行最大”和“某列最小”；于是大于目标就整列淘汰，小于目标就整行淘汰，剩余搜索区始终是原矩阵的一个左上/右下子矩形。",
    "选数据结构：不需要额外容器，只要两个整数 row、col 表示搜索区边界；用 while (row < m && col >= 0) 控制，命中直接返回，越界说明不存在。"
  ],

  analogyHtml:
    "<p>生活类比：图书馆的还书车按“行从左到右变大、列从上到下变大”码放。你要找一本编号为 target 的书，管理员站在右上角：手里的书编号偏大，就说明这一整列（下面的都比它更大）都不用看，往左挪一格；编号偏小，就说明这一整行（右边的都比它更大）也不用看，往下挪一格。每挪一次，待查区域就少一条边，最多挪 m+n 次就能给出结论。</p><p>对比之下，逐行二分像在每一排书架前都从头找一遍：每排确实更快，但排与排之间的信息完全没被利用。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：逐格检查</div><div class=\"compare-body\"><ul><li>两层循环扫描全部 m×n 个格子，时间 O(mn)；300×300 时是 9 万次比较。</li><li>它完全没有利用“行有序、列有序”，每个格子都要单独看。</li></ul><div class=\"compare-highlight\">冗余来源：同一行里比当前格更小的元素不可能是答案，却仍被逐个检查。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：右上角阶梯淘汰</div><div class=\"compare-body\"><ul><li>从 (0,n-1) 出发，大于目标 col 减一，小于目标 row 加一，最多 m+n-1 次比较。</li><li>每次比较都扔掉一整行或一整列，剩余区域始终是矩形。</li></ul><div class=\"compare-highlight\">优化依据：右上角同时是行最大与列最小，一次比较能给出“整列偏大”或“整行偏小”的确定结论。</div></div></div>",

  insightHtml:
    "<p>状态定义：row 是当前行，col 是当前列，搜索区为 [row,m-1] 行 × [0,col] 列。初始 row=0、col=n-1，正好覆盖整个矩阵。</p><p>转移：设 v = matrix[row][col]。若 v == target，命中；若 v > target，则第 col 列所有元素 ≥ v > target，col 减一；若 v < target，则第 row 行所有元素 ≤ v < target，row 加一。</p><p>为什么每一步都安全：列非递减保证“当前格是该列当前可行部分的最小值”，行非递减保证“当前格是该行当前可行部分的最大值”。淘汰的整行/整列一定不含目标，所以不会漏解。</p><p>复杂度：每条路径只向左或向下，col 最多减 n 次、row 最多加 m 次，因此 O(m+n) 时间、O(1) 额外空间。</p>",

  proofHtml:
    "<p>初始化：row=0、col=n-1 时搜索区是整个矩阵，目标若存在必然在区内，不变量成立。</p><p>保持：比较 matrix[row][col] 与 target。若大于，则第 col 列从 row 往下都 ≥ 当前值 > target，整列可删，col 减一后不变量仍成立；若小于，则第 row 行从 0 到 col 都 ≤ 当前值 < target，整行可删，row 加一后不变量仍成立。</p><p>终止：要么相等返回 true，要么 row=m 或 col=-1，此时搜索区为空。所有被删除的行列都不含目标，因此返回 false 是正确的。</p>",

  walkthroughHtml:
    "<ol><li>初始：matrix 为 5×5，target=18，row=0，col=4，当前格 (0,4)=15。</li><li>15 < 18：第 0 行最大值才 15，整行淘汰，row 变成 1。</li><li>(1,4)=19 > 18：第 4 列最小值已超 18，整列淘汰，col 变成 3。</li><li>(1,3)=12 < 18：第 1 行淘汰，row 变成 2。</li><li>(2,3)=16 < 18：第 2 行淘汰，row 变成 3。</li><li>(3,3)=17 < 18：第 3 行淘汰，row 变成 4。</li><li>(4,3)=24 > 18：第 3 列淘汰，col 变成 2。</li><li>(4,2)=23 > 18：第 2 列淘汰，col 变成 1。</li><li>(4,1)=21 > 18：第 1 列淘汰，col 变成 0。</li><li>(4,0)=18 命中，返回 true；共 9 次比较，正好等于 m+n-1。</li></ol>",

  complexity: {
    time: "O(m+n)",
    space: "O(1)",
    best: "O(1)",
    worst: "O(m+n)",
    amortized: "O(m+n)",
    reason:
      "row 只增不减，最多增加 m 次；col 只减不增，最多减少 n 次；每次比较必然让其中一个指针移动，所以总比较次数不超过 m+n-1。额外空间只用了 row、col 两个整数。最好情况是右上角恰好等于目标，只比较 1 次。",
    prerequisites: ["矩阵每行非递减", "矩阵每列非递减", "能通过下标随机访问任意格子"],
    signals: ["行列都有序", "查找目标值", "矩阵搜索", "可淘汰整行整列"]
  },

  figures: [
    {
      id: "fig-staircase",
      title: "右上角阶梯：一次比较淘汰一条线",
      instruction:
        "点击网格热点查看起点、淘汰行列与目标位置；切换“快照 / 不变量”视角，并拖动滑杆对比淘汰前后的搜索区。",
      caption: "右上角同时是行最大与列最小，所以比较结果能直接决定淘汰行还是列。",
      svgModes: [
        {
          id: "mode-grid-snapshot",
          label: "快照：从 (0,4) 出发",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="右上角阶梯搜索快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">5×5 矩阵，target = 18，起点 (0,4) = 15</text>
  <g data-hotspot="hs-start" tabindex="0">
    <rect x="486" y="64" width="64" height="40" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="518" y="89" text-anchor="middle" font-size="16" fill="var(--text-primary)">15</text>
  </g>
  <g data-hotspot="hs-row0" tabindex="0">
    <rect x="90" y="64" width="456" height="40" rx="4" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-dasharray="5 4"/>
    <text x="318" y="89" text-anchor="middle" font-size="12" fill="var(--text-secondary)">第 0 行全部 ≤ 15 &lt; 18，整行淘汰</text>
  </g>
  <g data-hotspot="hs-col4" tabindex="0">
    <rect x="486" y="108" width="64" height="184" rx="4" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-dasharray="5 4"/>
    <text x="518" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 4 列 ≥ 15</text>
  </g>
  <g data-hotspot="hs-target" tabindex="0">
    <rect x="154" y="228" width="64" height="40" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="186" y="253" text-anchor="middle" font-size="16" fill="var(--text-primary)">18</text>
  </g>
  <g data-hotspot="hs-path" tabindex="0">
    <path d="M 518 104 L 518 120 L 454 120 L 454 164 L 390 164 L 390 208 L 326 208 L 326 248 L 218 248" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 5"/>
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-primary)">阶梯路径：下 → 左 → 下 → 下 → 下 → 左 → 左 → 左 → 命中</text>
  </g>
  <g data-hotspot="hs-side" tabindex="0">
    <rect x="596" y="64" width="124" height="180" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="658" y="88" text-anchor="middle" font-size="12" fill="var(--text-secondary)">剩余搜索区</text>
    <text x="658" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">行 0~4</text>
    <text x="658" y="144" text-anchor="middle" font-size="13" fill="var(--text-primary)">列 0~4</text>
    <text x="658" y="176" text-anchor="middle" font-size="12" fill="var(--text-secondary)">最多 m+n-1 步</text>
    <text x="658" y="202" text-anchor="middle" font-size="12" fill="var(--text-secondary)">此处 9 次比较</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-start",
              title: "起点 (0,4)=15",
              detail:
                "右上角 (0,4) 的值是 15：它是第 0 行的最大值，也是第 4 列的最小值。因为 15 小于 target=18，第 0 行不可能再藏着 18，整行可以淘汰。"
            },
            {
              id: "hs-row0",
              title: "整行淘汰的理由",
              detail:
                "第 0 行是 [1,4,7,11,15]，从左到右非递减，最大值 15 都小于 18；所以这一行每个元素都小于目标，直接删除，row 从 0 变成 1。"
            },
            {
              id: "hs-col4",
              title: "整列淘汰的理由",
              detail:
                "第 4 列是 [15,19,22,24,30]，从上到下非递减，最小值 15 大于 target=5 时整列可删；本例 target=18 时最小值 15 还不够大，要等走到 19 才淘汰这一列。"
            },
            {
              id: "hs-target",
              title: "目标 (4,0)=18",
              detail:
                "目标 18 位于左下角 (4,0)。路径必须先下到第 4 行、再一路左移才能命中，这正是阶梯搜索的最坏形态，共 9 次比较，等于 m+n-1=9。"
            },
            {
              id: "hs-path",
              title: "阶梯路径",
              detail:
                "路径只允许“向下”或“向左”：下 4 次、左 4 次，加起点共 9 个格子。路径长度恰好是行跨度加列跨度，说明每一步都真实淘汰了一条边，没有重复检查。"
            },
            {
              id: "hs-side",
              title: "侧栏：剩余搜索区",
              detail:
                "侧栏显示当前剩余的行区间与列区间。每走一步，要么上边界加一，要么右边界减一；两个边界相遇时搜索区为空，就能断定 target 不存在。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "淘汰前",
              afterLabel: "淘汰前",
              sliderLabel: "拖动滑杆对比起点与剩余搜索区",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"淘汰前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">搜索区：5 行 × 5 列</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">row=0，col=4，当前格 15</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"淘汰后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">搜索区：4 行 × 5 列</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">row=1，col=4，第 0 行已淘汰</text></svg>"
            }
          ]
        },
        {
          id: "mode-invariant",
          label: "不变量：剩余矩形",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="阶梯搜索不变量">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">不变量：被淘汰的行列一定不含 target</text>
  <g data-hotspot="hs-inv-top" tabindex="0">
    <rect x="80" y="70" width="600" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">上方 [0,row) 行：每行最大值都 &lt; target</text>
  </g>
  <g data-hotspot="hs-inv-right" tabindex="0">
    <rect x="80" y="126" width="600" height="42" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="152" text-anchor="middle" font-size="13" fill="var(--text-primary)">右侧 (col,n) 列：每列最小值都 &gt; target</text>
  </g>
  <g data-hotspot="hs-inv-remain" tabindex="0">
    <rect x="80" y="182" width="600" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">剩余 [row,m) 行 × [0,col] 列：target 只可能在这里</text>
  </g>
  <g data-hotspot="hs-inv-corner" tabindex="0">
    <rect x="80" y="238" width="600" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">角点 (row,col)：本行最大 + 本列最小，一次比较定方向</text>
  </g>
  <g data-hotspot="hs-inv-end" tabindex="0">
    <rect x="80" y="294" width="600" height="38" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="318" text-anchor="middle" font-size="13" fill="var(--text-primary)">行或列越界 ⇒ 矩形为空 ⇒ 返回 false</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-inv-top",
              title: "上方的行为什么安全",
              detail:
                "被淘汰的行都有一个共同点：走到它时，当前格已是该行最右的可行元素，却仍小于 target；行内非递减，所以整行都小于目标，删掉不会漏解。"
            },
            {
              id: "hs-inv-right",
              title: "右侧的列为什么安全",
              detail:
                "被淘汰的列同理：当前格是该列最上的可行元素，却已大于 target；列内非递减，所以整列都大于目标，删掉不会漏解。"
            },
            {
              id: "hs-inv-remain",
              title: "剩余矩形",
              detail:
                "每步之后剩余区域仍是一个矩形 [row,m-1] × [0,col]，左上角原点不动，只收缩下边界与右边界；target 若存在，必然被夹在这个矩形里。"
            },
            {
              id: "hs-inv-corner",
              title: "角点的双重身份",
              detail:
                "角点 (row,col) 同时是剩余区域里“第 row 行的最右端”与“第 col 列的最上端”；正因为它同时卡住两条边，一次比较才能淘汰一整条线。"
            },
            {
              id: "hs-inv-end",
              title: "终止条件",
              detail:
                "当 row 等于行数或 col 小于 0，剩余矩形没有格子，target 不可能存在；这比“遍历完所有格子”的终止条件强得多，最多 m+n 步就到达。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "初始搜索区",
        afterLabel: "淘汰一行后",
        sliderLabel: "拖动滑杆对比淘汰前后的搜索区大小",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"初始搜索区\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">5 × 5 = 25 个候选格</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"淘汰一行后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">4 × 5 = 20 个候选格</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"],
      legend: [
        { name: "eliminated", label: "已淘汰行列" },
        { name: "remain", label: "剩余搜索区" }
      ],
      frameLinks: {
        "hs-path": { sceneId: "scene-trace-staircase", frame: 10 }
      }
    },
    {
      id: "fig-row-binary",
      title: "逐行二分：正确但没用到列信息",
      instruction:
        "点击每一行的区间框、mid 与左右指针热点，查看二分区间如何收缩；切换视角对比“逐行二分”和“右上角阶梯”的比较次数。",
      caption: "逐行二分只利用行内有序，阶梯搜索同时利用行与列，因此更少比较。",
      svgModes: [
        {
          id: "mode-row-range",
          label: "第 r 行：区间 [L,R]",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="逐行二分区间">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">第 2 行 [3,6,9,16,22]，target = 16</text>
  <g data-hotspot="hs-row" tabindex="0">
    <rect x="60" y="66" width="640" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">row = [3, 6, 9, 16, 22]</text>
  </g>
  <g data-hotspot="hs-range" tabindex="0">
    <rect x="60" y="132" width="640" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-dasharray="6 4"/>
    <text x="380" y="158" text-anchor="middle" font-size="13" fill="var(--text-primary)">区间 [L=0, R=4]：候选范围</text>
  </g>
  <g data-hotspot="hs-mid" tabindex="0">
    <rect x="316" y="184" width="128" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="212" text-anchor="middle" font-size="13" fill="var(--text-primary)">mid = 2，值 9</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <polygon points="88,250 108,250 98,266" fill="var(--algo-ptr-a)"/>
    <text x="98" y="282" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">L = 0</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <polygon points="652,250 672,250 662,266" fill="var(--algo-ptr-b)"/>
    <text x="662" y="282" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">R = 4</text>
  </g>
  <g data-hotspot="hs-next" tabindex="0">
    <rect x="180" y="304" width="400" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="326" text-anchor="middle" font-size="13" fill="var(--text-primary)">9 &lt; 16 ⇒ L = mid + 1 = 3</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-row",
              title: "第 2 行的值",
              detail:
                "第 2 行是 [3,6,9,16,22]，行内非递减。逐行二分只关心这一行的顺序，完全不知道上面一行和下面一行的值，因此列的有序性被浪费了。"
            },
            {
              id: "hs-range",
              title: "候选区间 [L,R]",
              detail:
                "区间 [L=0,R=4] 表示 target 若在本行一定落在下标 0~4 之间；每一轮二分都把区间砍掉一半，缩到空区间就说明本行没有目标。"
            },
            {
              id: "hs-mid",
              title: "中点 mid=2",
              detail:
                "mid = (0+4)>>1 = 2，row[2]=9。9 小于 target=16，说明下标 0~2 都不可能是答案，可以直接淘汰。"
            },
            {
              id: "hs-left",
              title: "左指针 L",
              detail:
                "L 指向候选区间左端。比较后若 row[mid] < target，就执行 L = mid + 1；L 只增不减，最多增加列数次。"
            },
            {
              id: "hs-right",
              title: "右指针 R",
              detail:
                "R 指向候选区间右端。若 row[mid] > target，就执行 R = mid - 1；R 只减不增。L > R 时本行搜索结束。"
            },
            {
              id: "hs-next",
              title: "下一步更新",
              detail:
                "因为 9 < 16，新的区间是 [3,4]；下一轮 mid = (3+4)>>1 = 3，row[3]=16 命中。本行共用 3 次比较，而阶梯搜索全局只需 9 次。"
            }
          ]
        },
        {
          id: "mode-cost",
          label: "比较次数对比",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两种算法比较次数对比">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">m=5，n=5 时的比较次数</text>
  <g data-hotspot="hs-cost-brute" tabindex="0">
    <rect x="70" y="76" width="600" height="36" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="370" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">逐格扫描：25 次（最坏 m×n）</text>
  </g>
  <g data-hotspot="hs-cost-row" tabindex="0">
    <rect x="70" y="128" width="600" height="36" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="151" text-anchor="middle" font-size="13" fill="var(--text-primary)">逐行二分：约 5 × 3 = 15 次（m×log n）</text>
  </g>
  <g data-hotspot="hs-cost-stair" tabindex="0">
    <rect x="70" y="180" width="600" height="36" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="203" text-anchor="middle" font-size="13" fill="var(--text-primary)">右上角阶梯：最多 9 次（m+n-1）</text>
  </g>
  <g data-hotspot="hs-cost-why" tabindex="0">
    <rect x="70" y="232" width="600" height="36" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么更少：每步同时利用行与列两条信息</text>
  </g>
  <g data-hotspot="hs-cost-space" tabindex="0">
    <rect x="70" y="284" width="600" height="36" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="307" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间：阶梯 O(1)，逐行二分 O(1)，都无需新数组</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-cost-brute",
              title: "逐格扫描 25 次",
              detail:
                "两层循环要检查每一个格子，5×5 时是 25 次比较；矩阵放大到 300×300 就是 9 万次，完全没有利用有序性。"
            },
            {
              id: "hs-cost-row",
              title: "逐行二分约 15 次",
              detail:
                "每行长度 5，二分最多 3 次比较，5 行合计约 15 次；它比逐格扫描快，但仍然把每一行当成独立问题，没有利用“列也有序”。"
            },
            {
              id: "hs-cost-stair",
              title: "阶梯搜索最多 9 次",
              detail:
                "m+n-1 = 9：每步不是淘汰一行就是淘汰一列，行列各最多淘汰 4 次，加上命中那一步，总共不超过 9 次比较。"
            },
            {
              id: "hs-cost-why",
              title: "为什么更少",
              detail:
                "阶梯搜索的每次比较同时携带两条信息：当前格大于目标说明整列偏大，小于目标说明整行偏小；逐行二分一次只看一行，信息量只有一半。"
            },
            {
              id: "hs-cost-space",
              title: "空间开销",
              detail:
                "两种方法都只用几个整数下标，额外空间 O(1)；差别只在时间复杂度 m+n 与 m·log n 上，矩阵越扁长差别越明显。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "range", label: "候选区间" },
        { name: "cost", label: "比较次数" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-staircase",
      title: "右上角阶梯搜索：淘汰行或列",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "本场景演示主解法：从右上角出发，当前格大于目标就左移一列、小于目标就下移一行，直到命中或越界。每一帧同步显示已淘汰的行列、剩余搜索区与行号列号，并高亮 Python 与 JS 代码。与对照场景的逐行二分不同，它同时利用行与列两条有序信息。",
      presets: [
        {
          label: "常规：5×5，target=18",
          value:
            "matrix=[[1,4,7,11,15],[2,5,8,12,19],[3,6,9,16,22],[10,13,14,17,24],[18,21,23,26,30]]; target=18",
          explanation: "目标在左下角，需要下 4 次、左 4 次，共 9 次比较，正好是最坏路径。"
        },
        {
          label: "边界：单行 8 列，target=0",
          value: "matrix=[[1,2,3,4,5,6,7,8]]; target=0",
          explanation: "只有一行，target 比所有元素都小，列从 7 一路减到 -1，共 8 次比较后返回 false。"
        },
        {
          label: "反直觉：4×4，target=13",
          value: "matrix=[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16]]; target=13",
          explanation: "目标在左下角，先下 3 次再左 3 次，最后命中；路径贴着阶梯边缘。"
        }
      ],
      inputHint: {
        hint: "格式：matrix=[[1,4],[2,5]]; target=5，矩阵每行等长且行列非递减。",
        placeholder: "例如: matrix=[[1,4],[2,5]]; target=5",
        example: "matrix=[[1,4],[2,5]]; target=5",
        limits: `最多 ${MAX_ROWS} 行 × ${MAX_COLS} 列，元素为 32 位整数；空串、非整数、行不等长、行列不有序都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空矩阵保护：没有行或没有列时直接返回 False。",
          "4": "起点是右上角：第 0 行、最后一列。",
          "5": "行没越界且列没越界时继续搜索。",
          "6": "取出当前角点的值。",
          "7": "与目标相等就命中。",
          "9": "当前值偏大：整列淘汰。",
          "10": "列号减一，搜索区右边界收缩。",
          "12": "当前值偏小：整行淘汰，行号加一。",
          "13": "搜索区为空，说明不存在。"
        },
        js: {
          "2": "空矩阵保护。",
          "3": "行指针从 0 开始。",
          "4": "列指针从最后一列开始。",
          "5": "搜索区非空时循环。",
          "6": "读取角点值。",
          "7": "相等立即返回 true。",
          "8": "角点偏大时执行第 9 行。",
          "9": "整列淘汰。",
          "10": "否则角点偏小。",
          "11": "整行淘汰。",
          "14": "越界返回 false。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：[0,row) 行全部小于 target，(col,n) 列全部大于 target，target 若存在只能位于剩余矩形 [row,m) × [0,col]。",
      quizPromptCount: 1,
      ariaLabel: "右上角阶梯搜索动画舞台：行号列号指针沿矩阵阶梯移动，已淘汰行列着色，剩余搜索区逐帧收缩。"
    },
    {
      id: "scene-contrast-row-binary",
      title: "对照：逐行二分查找",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "本场景演示对照解法：不利用列信息，对每一行单独做标准二分，区间 [left,right] 用 L、R 指针表示，mid 作为候选高亮。它证明了“行有序”本身就足够正确，但比较次数明显多于阶梯搜索，用来说明为什么主解法更好。",
      presets: [
        {
          label: "常规：4 行 3 列，target=13",
          value: "matrix=[[1,4,7],[2,5,8],[3,6,9],[10,13,14]]; target=13",
          explanation: "前三行二分都没找到，第 4 行 mid 命中 13。"
        },
        {
          label: "边界：2×2，target=3",
          value: "matrix=[[1,2],[3,4]]; target=3",
          explanation: "第一行区间收缩为空，第二行第一个中点就命中。"
        },
        {
          label: "反直觉：3×3，target=99",
          value: "matrix=[[1,2,3],[4,5,6],[7,8,9]]; target=99",
          explanation: "target 比所有元素都大，每行都完整二分到空区间，比较次数最多。"
        }
      ],
      inputHint: {
        hint: "格式与主场景相同：matrix=[[1,4],[2,5]]; target=5。",
        placeholder: "例如: matrix=[[1,2],[3,4]]; target=3",
        example: "matrix=[[1,2],[3,4]]; target=3",
        limits: "最多 8 行 × 8 列；每行必须非递减，列也必须非递减，否则给出温和错误。"
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "逐行处理，每行独立。",
          "3": "每行重置左右边界。",
          "4": "区间非空时继续二分。",
          "5": "取中点。",
          "6": "与目标比较。",
          "7": "相等返回 True。",
          "9": "中点偏小，淘汰左半区。",
          "11": "中点偏大，淘汰右半区。",
          "12": "所有行都没找到则返回 False。"
        },
        js: {
          "2": "遍历每一行。",
          "3": "左边界从 0 开始。",
          "4": "右边界是行尾。",
          "5": "二分循环。",
          "6": "位移取中点。",
          "7": "命中直接返回 true。",
          "9": "偏小则左边界右移。",
          "11": "偏大则右边界左移。",
          "15": "全部行结束仍未命中。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：对当前行，target 若存在一定位于 [left,right]；每轮比较后区间至少缩小一半。",
      quizPromptCount: 1,
      ariaLabel: "逐行二分动画舞台：每行显示候选区间、左右指针与中点候选，区间逐帧收缩。"
    }
  ],

  pitfalls: [
    {
      title: "从左下角出发却按右上角的规则移动",
      badHtml: "<p>错误做法：站在左下角 (m-1,0)，仍用“大于目标左移、小于目标下移”。</p>",
      goodHtml: "<p>正确做法：左下角要反过来：大于目标上移，小于目标右移；或者统一改为右上角起点。</p>",
      badCode: "row, col = m - 1, 0\nwhile row >= 0 and col < n:\n    if matrix[row][col] > target:\n        col -= 1   # 错误：左下角左移已经越界\n    else:\n        row += 1",
      goodCode: "row, col = m - 1, 0\nwhile row >= 0 and col < n:\n    if matrix[row][col] > target:\n        row -= 1   # 左下角：偏大就上移\n    elif matrix[row][col] < target:\n        col += 1   # 偏小就右移\n    else:\n        return True",
      why: "左下角是“本行最小、本列最大”，淘汰方向与右上角正好相反；方向搞反会越界或漏解。"
    },
    {
      title: "用双层循环内的 break 只跳出内层",
      badHtml: "<p>错误做法：找到后在内层 break，外层仍继续，甚至把行列指针改乱。</p>",
      goodHtml: "<p>正确做法：找到就直接 return true，或用一个 found 标志控制两层循环。</p>",
      badCode: "for row in range(m):\n    for col in range(n):\n        if matrix[row][col] == target:\n            break  # 只跳出内层",
      goodCode: "for row in range(m):\n    for col in range(n):\n        if matrix[row][col] == target:\n            return True\nreturn False",
      why: "break 只结束最内层循环，外层会继续执行，容易把已经命中的结果覆盖掉。"
    },
    {
      title: "行列有序性校验缺失导致错误输入也能跑",
      badHtml: "<p>错误做法：自定义输入不检查行列是否非递减，算法在无序矩阵上给出错误结论。</p>",
      goodHtml: "<p>正确做法：输入阶段校验 matrix[r][c-1] <= matrix[r][c] 且 matrix[r-1][c] <= matrix[r][c]。</p>",
      badCode: "matrix = JSON.parse(text)\n# 直接开始搜索，假设一定有序",
      goodCode: "for r in range(m):\n    for c in range(n):\n        if c > 0 and matrix[r][c - 1] > matrix[r][c]:\n            return error('第 r 行不有序')\n        if r > 0 and matrix[r - 1][c] > matrix[r][c]:\n            return error('第 c 列不有序')",
      why: "阶梯搜索的正确性完全依赖行列有序；无序输入下淘汰行的结论不再成立。"
    }
  ],

  interview: [
    {
      question: "为什么选右上角而不是左上角作为起点？",
      answer:
        "左上角同时是整张矩阵的最小值，比它大的目标既可能来自右边也可能来自下边，无法一次确定淘汰哪条边。右上角是“本行最大、本列最小”，大于目标只能是列偏大，小于目标只能是行偏小，方向唯一。",
      followUp: "如果矩阵是“每行递增、每列递减”，应该从哪个角出发？"
    },
    {
      question: "如果要返回所有出现位置而不是布尔值，怎么做？",
      answer:
        "因为存在重复值，命中后不能立即停止：记下当前位置，然后继续向左或向下搜索相邻的相同值（或从命中点分别向两边扩展），也可以继续按原规则走完剩余矩形。时间复杂度仍是 O(m+n+答案个数)。",
      followUp: "重复值很多时，复杂度会退化吗？"
    },
    {
      question: "阶梯搜索和二分有什么工程上的取舍？",
      answer:
        "阶梯搜索 O(m+n) 且 O(1) 空间、代码短，适合 m 与 n 同量级；逐行二分 O(m log n) 在 n 很大、m 很小时更优。还可以对行数多的一维做二分、再在对角线上迭代，得到 O(log) 级别的变体，但常数更大、更难写对。",
      followUp: "m=1 或 n=1 时两种算法的复杂度分别是什么？"
    }
  ],

  quiz: [
    {
      question: "右上角搜索中，matrix[row][col] > target 时应该？",
      options: ["col 减一", "row 加一", "同时减 col 加 row"],
      answerIndex: 0,
      explanation: "该列从上到下非递减，当前格已是该列最小值，仍大于目标，整列淘汰。"
    },
    {
      question: "阶梯搜索的最坏比较次数是多少？",
      options: ["m+n-1", "m×n", "log(mn)"],
      answerIndex: 0,
      explanation: "每步淘汰一行或一列，行最多淘汰 m-1 次、列最多 n-1 次，加上命中或终止那一步。"
    },
    {
      question: "为什么逐行二分在本题中不是最优？",
      options: ["它没有利用列的有序性", "它的空间复杂度是 O(n)", "它不能处理重复值"],
      answerIndex: 0,
      explanation: "逐行二分只看行内顺序，阶梯搜索同时利用行与列，比较次数更少。"
    },
    {
      question: "从左下角出发时，matrix[row][col] < target 应该？",
      options: ["col 加一（向右）", "row 减一（向上）", "col 减一"],
      answerIndex: 0,
      explanation: "左下角是“本行最小、本列最大”：偏小说明该列都太小，向右淘汰一列。"
    }
  ],

  relatedProblems: [
    { id: "lc0074", reason: "搜索二维矩阵把整个矩阵拉平后整体有序，可以用一次二分；本题只是行列有序，必须用阶梯淘汰。" },
    { id: "lc0048", reason: "旋转图像同样研究矩阵行列与下标的对应关系，矩阵类题目的基本功。" },
    { id: "lc0001", reason: "两数之和用哈希把“查找目标”降为 O(1)，本题靠有序性把查找降为 O(m+n)，都是消除冗余比较。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
