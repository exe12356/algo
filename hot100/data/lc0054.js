/* ==========================================================================
   hot100/data/lc0054.js — LeetCode 54：螺旋矩阵（中等，矩阵）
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
      return { ok: false, error: "请输入用分号分行、逗号分列的矩阵，例如：1,2,3;4,5,6;7,8,9" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 行，例如：1,2,3;4,5,6;7,8,9" };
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

function clampInt(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}

/** 构造 matrix-grid 载荷：已访问路径 + 当前格 + 边界标记 + 侧栏。 */
function buildMatrixVisual(matrix, opts) {
  const o = opts || {};
  const m = matrix.length;
  const n = matrix[0].length;
  const visited = o.visited || [];
  const path = o.path || [];
  const current = o.current || null;
  const cells = matrix.map((row, r) =>
    row.map((value, c) => {
      const seen = visited.some((entry) => entry[0] === r && entry[1] === c);
      let state = seen ? "done" : "idle";
      if (current && current[0] === r && current[1] === c) state = "active";
      return { value: String(value), state, label: "" };
    })
  );
  const top = clampInt(o.top, 0, m - 1);
  const bottom = clampInt(o.bottom, 0, m - 1);
  const left = clampInt(o.left, 0, n - 1);
  const right = clampInt(o.right, 0, n - 1);
  const rowMarks = [{ index: top, label: `top=${top}`, state: "active" }];
  if (bottom !== top) rowMarks.push({ index: bottom, label: `bottom=${bottom}`, state: "swap" });
  const colMarks = [{ index: left, label: `left=${left}`, state: "active" }];
  if (right !== left) colMarks.push({ index: right, label: `right=${right}`, state: "swap" });
  const sidePanel = [
    { label: "边界", value: `T${top} B${bottom} L${left} R${right}`, state: "active" },
    { label: "已输出", value: `${visited.length} 个`, state: visited.length > 0 ? "done" : "idle" },
    { label: "顺序", value: visited.length ? visited.map((entry) => matrix[entry[0]][entry[1]]).join("→") : "空", state: "idle" }
  ];
  return {
    type: "matrix-grid",
    cells,
    path,
    layerBounds: Number.isInteger(o.layerCount) && o.layerCount > 0 ? o.layerCount : undefined,
    rowMarks,
    colMarks,
    sidePanel
  };
}

/** 构造 interval-timeline 载荷：行/列边界区间随层数收缩。 */
function buildBoundaryVisual(matrix, opts) {
  const o = opts || {};
  const m = matrix.length;
  const n = matrix[0].length;
  const top = clampInt(o.top, 0, m - 1);
  const bottom = clampInt(o.bottom, 0, m - 1);
  const left = clampInt(o.left, 0, n - 1);
  const right = clampInt(o.right, 0, n - 1);
  const output = o.output || 0;
  const lanes = [
    {
      title: "行边界 [top, bottom]",
      intervals: [
        { start: top, end: bottom, label: `行 ${top}..${bottom}`, state: top <= bottom ? "active" : "error" }
      ]
    },
    {
      title: "列边界 [left, right]",
      intervals: [
        { start: left, end: right, label: `列 ${left}..${right}`, state: left <= right ? "active" : "error" }
      ]
    },
    {
      title: "已输出个数",
      intervals: output > 0 ? [{ start: 0, end: output - 1, label: `${output} 个元素`, state: "done" }] : []
    }
  ];
  return {
    type: "interval-timeline",
    lanes,
    sweepLine: top,
    pointers: [
      { pos: top, label: "top", color: "a" },
      { pos: bottom, label: "bottom", color: "b" },
      { pos: left, label: "left", color: "c" }
    ],
    axisLabel: "矩阵下标 / 已输出长度"
  };
}

/** 主场景：四条边界收缩的标准螺旋遍历。 */
function traceGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const m = matrix.length;
  const n = matrix[0].length;
  const steps = [];
  const result = [];
  const visited = [];
  const path = [];
  let top = 0;
  let bottom = m - 1;
  let left = 0;
  let right = n - 1;
  let round = 0;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (opts) =>
    buildMatrixVisual(matrix, Object.assign({ top, bottom, left, right, visited, path, layerCount: round }, opts));

  push({
    title: "读取矩阵尺寸",
    description: `输入矩阵为 ${m} 行 × ${n} 列，共 ${m * n} 个元素；行数和列数可能不同，所以边界判断必须分别进行，不能只写一个循环。`,
    codeLines: { py: [5, 6], js: [4, 5, 6, 7] },
    variables: [
      { name: "m", value: String(m), changed: true },
      { name: "n", value: String(n), changed: true }
    ],
    visual: buildMatrixVisual(matrix, { top: 0, bottom: m - 1, left: 0, right: n - 1, visited, path }),
    invariant: `不变量：初始矩形包含全部 ${m * n} 个元素。`,
    annotation: "先确定矩形范围"
  });

  push({
    title: "初始化：四条边界包住整个矩阵",
    description: `矩阵是 ${m} 行 × ${n} 列；top=0、bottom=${m - 1}、left=0、right=${n - 1}，四条边界围成的矩形恰好覆盖全部 ${m * n} 个元素。`,
    codeLines: { py: [2, 5, 6], js: [2, 4, 5, 6, 7] },
    variables: [
      { name: "top", value: "0", changed: true },
      { name: "bottom", value: String(m - 1), changed: true },
      { name: "left", value: "0", changed: true },
      { name: "right", value: String(n - 1), changed: true }
    ],
    visual: visual({ current: [0, 0] }),
    invariant: "不变量：尚未访问的元素恰好是 [top..bottom] × [left..right] 围成的矩形。",
    annotation: "边界围住未访问区域"
  });

  while (top <= bottom && left <= right) {
    round += 1;
    push({
      title: `第 ${round} 层：top=${top}，bottom=${bottom}，left=${left}，right=${right}`,
      description: `进入第 ${round} 层循环：行范围 [${top}, ${bottom}]、列范围 [${left}, ${right}] 都非空，按“右→下→左→上”的顺序遍历这一圈的边界。`,
      codeLines: { py: [7], js: [8] },
      variables: [
        { name: "top", value: String(top), changed: false },
        { name: "bottom", value: String(bottom), changed: false },
        { name: "left", value: String(left), changed: false },
        { name: "right", value: String(right), changed: false }
      ],
      visual: visual({ current: [top, left] }),
      invariant: `不变量：第 ${round} 层的四角是 (${top},${left})、(${top},${right})、(${bottom},${right})、(${bottom},${left})。`
    });

    push({
      title: `向右：遍历首行 top=${top}，列 ${left}..${right}`,
      description: `从 (${top}, ${left}) 向右走到 (${top}, ${right})，这一行共 ${right - left + 1} 个元素；走完后整行 top 都访问过，可以把 top 加 1。`,
      codeLines: { py: [8], js: [9] },
      variables: [{ name: "top", value: String(top), changed: false }],
      visual: visual({ current: [top, left] }),
      invariant: `不变量：行 ${top} 将从矩形中移除。`
    });
    for (let j = left; j <= right; j += 1) {
      result.push(matrix[top][j]);
      visited.push([top, j]);
      path.push([top, j]);
      push({
        title: `输出 (${top}, ${j}) = ${matrix[top][j]}`,
        description: `向右阶段取到 matrix[${top}][${j}]=${matrix[top][j]}，这是第 ${result.length} 个输出；该格加入路径，后续箭头会把它连起来。`,
        codeLines: { py: [9], js: [9] },
        variables: [
          { name: "top", value: String(top), changed: false },
          { name: "j", value: String(j), changed: true },
          { name: "result", value: `[${result.join(",")}]`, changed: true }
        ],
        visual: visual({ current: [top, j] }),
        invariant: `不变量：首行 0..${j} 列已按从左到右输出。`
      });
    }
    top += 1;
    push({
      title: `top 收缩到 ${top}`,
      description: `首行已经全部输出，top 从 ${top - 1} 增加到 ${top}；行范围变成 [${top}, ${bottom}]，共 ${Math.max(0, bottom - top + 1)} 行。`,
      codeLines: { py: [10], js: [10] },
      variables: [{ name: "top", value: String(top), changed: true }],
      visual: visual({ current: [top <= bottom ? top : bottom, right] }),
      invariant: "不变量：已访问的行不会再进入矩形。"
    });

    push({
      title: `向下：遍历右列 right=${right}，行 ${top}..${bottom}`,
      description: `从 (${top}, ${right}) 向下走到 (${bottom}, ${right})，这一列共 ${Math.max(0, bottom - top + 1)} 个元素；走完后 right 减 1。`,
      codeLines: { py: [11], js: [11] },
      variables: [{ name: "right", value: String(right), changed: false }],
      visual: visual({ current: [top, right] }),
      invariant: `不变量：列 ${right} 将从矩形中移除。`
    });
    for (let i = top; i <= bottom; i += 1) {
      result.push(matrix[i][right]);
      visited.push([i, right]);
      path.push([i, right]);
      push({
        title: `输出 (${i}, ${right}) = ${matrix[i][right]}`,
        description: `向下阶段取到 matrix[${i}][${right}]=${matrix[i][right]}，这是第 ${result.length} 个输出；行 ${i} 的最右列已处理。`,
        codeLines: { py: [12], js: [11] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "right", value: String(right), changed: false },
          { name: "result", value: `[${result.join(",")}]`, changed: true }
        ],
        visual: visual({ current: [i, right] }),
        invariant: `不变量：右列 0..${i} 行已按从上到下输出。`
      });
    }
    right -= 1;
    push({
      title: `right 收缩到 ${right}`,
      description: `右列已经全部输出，right 从 ${right + 1} 减少到 ${right}；列范围变成 [${left}, ${right}]，共 ${Math.max(0, right - left + 1)} 列。`,
      codeLines: { py: [13], js: [12] },
      variables: [{ name: "right", value: String(right), changed: true }],
      visual: visual({ current: [bottom, right >= left ? right : left] }),
      invariant: "不变量：已访问的列不会再进入矩形。"
    });

    push({
      title: `检查：top=${top} 是否 ≤ bottom=${bottom}`,
      description: `向左遍历底行之前先判断 top ≤ bottom；当前 ${top} ≤ ${bottom} 为 ${top <= bottom ? "真，底行还没被访问过" : "假，说明矩阵只剩一列，底行已在向下阶段走过，不能再走"}。`,
      codeLines: { py: [14], js: [13] },
      variables: [
        { name: "top", value: String(top), changed: false },
        { name: "bottom", value: String(bottom), changed: false }
      ],
      visual: visual({ current: [bottom, right >= left ? right : left] }),
      invariant: "不变量：只有未访问的底行才允许向左。"
    });
    if (top <= bottom) {
      push({
        title: `向左：遍历底行 bottom=${bottom}，列 ${right}..${left}`,
        description: `从 (${bottom}, ${right}) 向左走到 (${bottom}, ${left})，共 ${right - left + 1} 个元素；走完后 bottom 减 1。`,
        codeLines: { py: [15], js: [14] },
        variables: [{ name: "bottom", value: String(bottom), changed: false }],
        visual: visual({ current: [bottom, right] }),
        invariant: `不变量：行 ${bottom} 将从矩形中移除。`
      });
      for (let j = right; j >= left; j -= 1) {
        result.push(matrix[bottom][j]);
        visited.push([bottom, j]);
        path.push([bottom, j]);
        push({
          title: `输出 (${bottom}, ${j}) = ${matrix[bottom][j]}`,
          description: `向左阶段取到 matrix[${bottom}][${j}]=${matrix[bottom][j]}，这是第 ${result.length} 个输出；底行从右到左逐个访问。`,
          codeLines: { py: [16], js: [14] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "bottom", value: String(bottom), changed: false },
            { name: "result", value: `[${result.join(",")}]`, changed: true }
          ],
          visual: visual({ current: [bottom, j] }),
          invariant: `不变量：底行 ${right}..${j} 列已按从右到左输出。`
        });
      }
      bottom -= 1;
      push({
        title: `bottom 收缩到 ${bottom}`,
        description: `底行已经全部输出，bottom 从 ${bottom + 1} 减少到 ${bottom}；行范围变成 [${top}, ${bottom}]。`,
        codeLines: { py: [17], js: [15] },
        variables: [{ name: "bottom", value: String(bottom), changed: true }],
        visual: visual({ current: [top <= bottom ? bottom : top, left] }),
        invariant: "不变量：底行已离开矩形。"
      });
    } else {
      push({
        title: "跳过向左：底行已被访问",
        description: `top=${top} 大于 bottom=${bottom}，说明只剩一行且已在向右阶段输出；若再向左就会重复输出，所以跳过并保持 bottom=${bottom}。`,
        codeLines: { py: [14], js: [13] },
        variables: [
          { name: "top", value: String(top), changed: false },
          { name: "bottom", value: String(bottom), changed: false }
        ],
        visual: visual({ current: [top, left] }),
        invariant: "不变量：没有未访问的底行。"
      });
    }

    push({
      title: `检查：left=${left} 是否 ≤ right=${right}`,
      description: `向上遍历左列之前先判断 left ≤ right；当前 ${left} ≤ ${right} 为 ${left <= right ? "真，左列还没被访问过" : "假，说明矩阵只剩一行，左列已在向右阶段走过"}。`,
      codeLines: { py: [18], js: [16] },
      variables: [
        { name: "left", value: String(left), changed: false },
        { name: "right", value: String(right), changed: false }
      ],
      visual: visual({ current: [top, left] }),
      invariant: "不变量：只有未访问的左列才允许向上。"
    });
    if (left <= right) {
      push({
        title: `向上：遍历左列 left=${left}，行 ${bottom}..${top}`,
        description: `从 (${bottom}, ${left}) 向上走到 (${top}, ${left})，共 ${Math.max(0, bottom - top + 1)} 个元素；走完后 left 加 1。`,
        codeLines: { py: [19], js: [17] },
        variables: [{ name: "left", value: String(left), changed: false }],
        visual: visual({ current: [bottom, left] }),
        invariant: `不变量：列 ${left} 将从矩形中移除。`
      });
      for (let i = bottom; i >= top; i -= 1) {
        result.push(matrix[i][left]);
        visited.push([i, left]);
        path.push([i, left]);
        push({
          title: `输出 (${i}, ${left}) = ${matrix[i][left]}`,
          description: `向上阶段取到 matrix[${i}][${left}]=${matrix[i][left]}，这是第 ${result.length} 个输出；左列从下往上逐个访问。`,
          codeLines: { py: [20], js: [17] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "left", value: String(left), changed: false },
            { name: "result", value: `[${result.join(",")}]`, changed: true }
          ],
          visual: visual({ current: [i, left] }),
          invariant: `不变量：左列 ${bottom}..${i} 行已按从下到上输出。`
        });
      }
      left += 1;
      push({
        title: `left 收缩到 ${left}`,
        description: `左列已经全部输出，left 从 ${left - 1} 增加到 ${left}；列范围变成 [${left}, ${right}]。`,
        codeLines: { py: [21], js: [18] },
        variables: [{ name: "left", value: String(left), changed: true }],
        visual: visual({ current: [top, left <= right ? left : right] }),
        invariant: "不变量：左列已离开矩形。"
      });
    } else {
      push({
        title: "跳过向上：左列已被访问",
        description: `left=${left} 大于 right=${right}，说明矩阵只剩一列且已在向下阶段输出；若再向上就会重复，所以跳过并保持 left=${left}。`,
        codeLines: { py: [18], js: [16] },
        variables: [
          { name: "left", value: String(left), changed: false },
          { name: "right", value: String(right), changed: false }
        ],
        visual: visual({ current: [top, right] }),
        invariant: "不变量：没有未访问的左列。"
      });
    }

    const summaryFrame = {
      title: `第 ${round} 层结束：已输出 ${result.length} 个`,
      description: `本层四边处理完，边界变为 top=${top}、bottom=${bottom}、left=${left}、right=${right}；目前结果 [${result.join(",")}]，剩余元素数是 ${Math.max(0, bottom - top + 1) * Math.max(0, right - left + 1)}。`,
      codeLines: { py: [7], js: [8] },
      variables: [
        { name: "top", value: String(top), changed: false },
        { name: "bottom", value: String(bottom), changed: false },
        { name: "left", value: String(left), changed: false },
        { name: "right", value: String(right), changed: false }
      ],
      visual: visual({ current: [clampInt(top, 0, m - 1), clampInt(left, 0, n - 1)] }),
      invariant: "不变量：矩形 [top..bottom] × [left..right] 恰好是剩余未访问元素。"
    };
    if (firstCheck) {
      firstCheck = false;
      summaryFrame.quizPrompt = {
        question: `第 ${round} 层结束后，为什么 top 和 right 都变化了？`,
        options: ["首行和右列都已经输出，必须收缩边界避免重复", "为了让矩阵变大", "因为数组长度变了"],
        answerIndex: 0,
        explanation: "每走完一条边就收缩对应边界，剩余矩形只保留未访问元素。"
      };
    }
    push(summaryFrame);
  }

  push({
    title: "边界交叉：循环结束",
    description: `top=${top}、bottom=${bottom}、left=${left}、right=${right}，行或列区间已经为空，矩形里没有未访问元素；共输出 ${result.length} 个，正好等于 ${m}×${n}=${m * n}。`,
    codeLines: { py: [7], js: [8] },
    variables: [
      { name: "top", value: String(top), changed: false },
      { name: "bottom", value: String(bottom), changed: false }
    ],
    visual: visual({ current: [clampInt(top, 0, m - 1), clampInt(left, 0, n - 1)] }),
    invariant: `验证：已输出 ${result.length} = ${m * n} 个元素。`
  });

  push({
    title: `答案：[${result.join(", ")}]`,
    description: `螺旋顺序为 [${result.join(", ")}]；它恰好包含矩阵中每个元素一次，没有重复也没有遗漏，这也是边界收缩必须成对判断的原因。`,
    codeLines: { py: [22], js: [22] },
    variables: [{ name: "result", value: `[${result.join(",")}]`, changed: true }],
    visual: visual({ current: [m - 1, n - 1] }),
    invariant: "验证：输出长度等于元素总数，顺序为右→下→左→上。",
    annotation: "完整螺旋路径"
  });

  return steps;
}

/** 对照场景：按层显式遍历四条边，用区间图展示边界收缩。 */
function contrastGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const m = matrix.length;
  const n = matrix[0].length;
  const steps = [];
  const result = [];
  let layer = 0;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const bounds = () => {
    const top = layer;
    const bottom = m - 1 - layer;
    const left = layer;
    const right = n - 1 - layer;
    return {
      top: clampInt(top, 0, m - 1),
      bottom: clampInt(bottom, 0, m - 1),
      left: clampInt(left, 0, n - 1),
      right: clampInt(right, 0, n - 1)
    };
  };

  const visual = (opts) => {
    const b = bounds();
    return buildBoundaryVisual(matrix, Object.assign({ top: b.top, bottom: b.bottom, left: b.left, right: b.right, output: result.length }, opts));
  };

  push({
    title: "初始化：按层剥洋葱",
    description: `矩阵 ${m} 行 × ${n} 列；第 ${layer} 层的边界是 top=${layer}、bottom=${m - 1 - layer}、left=${layer}、right=${n - 1 - layer}，每层独立遍历四条边。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4, 5] },
    variables: [{ name: "layer", value: "0", changed: true }],
    visual: visual(),
    invariant: "不变量：第 layer 层之外的所有元素都已输出。",
    annotation: "边界用区间条表示"
  });

  while (layer * 2 < m && layer * 2 < n) {
    const top = layer;
    const bottom = m - 1 - layer;
    const left = layer;
    const right = n - 1 - layer;
    push({
      title: `第 ${layer + 1} 层：行 ${top}..${bottom}，列 ${left}..${right}`,
      description: `进入第 ${layer + 1} 层：top=${top}、bottom=${bottom}、left=${left}、right=${right}；行区间长度 ${bottom - top + 1}，列区间长度 ${right - left + 1}。`,
      codeLines: { py: [5, 6, 7], js: [6, 7, 8, 9, 10] },
      variables: [
        { name: "top", value: String(top), changed: true },
        { name: "bottom", value: String(bottom), changed: true },
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true }
      ],
      visual: visual(),
      invariant: `不变量：第 ${layer + 1} 层矩形为 [${top}..${bottom}] × [${left}..${right}]。`
    });

    push({
      title: `上边：行 ${top}，列 ${left}..${right}`,
      description: `沿第 ${top} 行从左到右输出 ${right - left + 1} 个元素；这条边的两个端点是 (${top},${left}) 与 (${top},${right})。`,
      codeLines: { py: [8], js: [11] },
      variables: [{ name: "top", value: String(top), changed: false }],
      visual: visual(),
      invariant: "不变量：上边即将完成。"
    });
    for (let j = left; j <= right; j += 1) {
      result.push(matrix[top][j]);
      push({
        title: `上边输出 (${top}, ${j}) = ${matrix[top][j]}`,
        description: `取到 matrix[${top}][${j}]=${matrix[top][j]}，累计输出 ${result.length} 个；上边按列递增，方向固定。`,
        codeLines: { py: [9], js: [11] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "输出数", value: String(result.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：上边 0..${j} 列已输出。`
      });
    }

    push({
      title: `右边：列 ${right}，行 ${top + 1}..${bottom}`,
      description: `沿第 ${right} 列从上到下输出，起点是 (${top + 1},${right})，避免重复上边最后一个元素；共 ${Math.max(0, bottom - top)} 个。`,
      codeLines: { py: [10], js: [12] },
      variables: [{ name: "right", value: String(right), changed: false }],
      visual: visual(),
      invariant: "不变量：右边即将完成。"
    });
    for (let i = top + 1; i <= bottom; i += 1) {
      result.push(matrix[i][right]);
      push({
        title: `右边输出 (${i}, ${right}) = ${matrix[i][right]}`,
        description: `取到 matrix[${i}][${right}]=${matrix[i][right]}，累计输出 ${result.length} 个；右边按行递增。`,
        codeLines: { py: [11], js: [12] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "输出数", value: String(result.length), changed: true }
        ],
        visual: visual(),
        invariant: `不变量：右边 ${top + 1}..${i} 行已输出。`
      });
    }

    push({
      title: `下边检查：top=${top} < bottom=${bottom}？`,
      description: `只有 ${top} < ${bottom} 时才走底行，当前为 ${top < bottom ? "真" : "假"}；否则说明只剩一行，上边已经把它走完。`,
      codeLines: { py: [12], js: [13] },
      variables: [{ name: "top", value: String(top), changed: false }, { name: "bottom", value: String(bottom), changed: false }],
      visual: visual(),
      invariant: "不变量：底行只在未访问时输出。"
    });
    if (top < bottom) {
      for (let j = right - 1; j >= left; j -= 1) {
        result.push(matrix[bottom][j]);
        push({
          title: `下边输出 (${bottom}, ${j}) = ${matrix[bottom][j]}`,
          description: `底行从右往左，起点 ${right - 1} 跳过右边最后一个元素；取到 ${matrix[bottom][j]}，累计 ${result.length} 个。`,
          codeLines: { py: [13, 14], js: [14] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "输出数", value: String(result.length), changed: true }
          ],
          visual: visual(),
          invariant: `不变量：底行 ${right - 1}..${j} 列已输出。`
        });
      }
    }

    push({
      title: `左边检查：left=${left} < right=${right}？`,
      description: `只有 ${left} < ${right} 时才走左列，当前为 ${left < right ? "真" : "假"}；否则说明只剩一列，右边已经把它走完。`,
      codeLines: { py: [15], js: [16] },
      variables: [{ name: "left", value: String(left), changed: false }, { name: "right", value: String(right), changed: false }],
      visual: visual(),
      invariant: "不变量：左列只在未访问时输出。"
    });
    if (left < right) {
      for (let i = bottom - 1; i > top; i -= 1) {
        result.push(matrix[i][left]);
        push({
          title: `左边输出 (${i}, ${left}) = ${matrix[i][left]}`,
          description: `左列从下往上，起点 ${bottom - 1} 跳过下边最后一个元素；取到 ${matrix[i][left]}，累计 ${result.length} 个。`,
          codeLines: { py: [16, 17], js: [17] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "输出数", value: String(result.length), changed: true }
          ],
          visual: visual(),
          invariant: `不变量：左列 ${bottom - 1}..${i} 行已输出。`
        });
      }
    }

    layer += 1;
    const summaryFrame = {
      title: `第 ${layer} 层完成：累计 ${result.length} 个`,
      description: `layer 增加到 ${layer}，剩余矩形是 [${layer}..${m - 1 - layer}] × [${layer}..${n - 1 - layer}]；已输出 [${result.join(",")}]。`,
      codeLines: { py: [18], js: [19] },
      variables: [{ name: "layer", value: String(layer), changed: true }],
      visual: visual(),
      invariant: "不变量：比 layer 更外层的元素全部输出完毕。"
    };
    if (firstCheck) {
      firstCheck = false;
      summaryFrame.quizPrompt = {
        question: "按层写法里，什么时候停止进入下一层？",
        options: ["layer*2 达到行数或列数时", "结果为空时", "矩阵元素全为偶数时"],
        answerIndex: 0,
        explanation: "layer*2 不小于 m 或 n，说明没有内层矩形了。"
      };
    }
    push(summaryFrame);
  }

  push({
    title: `答案：[${result.join(", ")}]`,
    description: `所有层处理完，输出 [${result.join(", ")}]，共 ${result.length} 个元素；按层写法与四边界写法得到相同顺序，只是边界表达方式不同。`,
    codeLines: { py: [19], js: [21] },
    variables: [{ name: "result", value: `[${result.join(",")}]`, changed: true }],
    visual: visual(),
    invariant: "验证：输出覆盖矩阵每个元素一次。"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0054",
  number: 54,
  order: 19,
  title: "螺旋矩阵",
  difficulty: "中等",
  categoryId: "matrix",
  estimatedTime: "30~50 分钟",
  signals: ["螺旋顺序", "四边界收缩", "逐层遍历", "按层输出"],
  tags: ["矩阵", "模拟", "数组"],
  relatedTopicIds: ["11-graph-traversal"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0054",
  hrefHot: "problem.html?id=lc0054",
  dataFile: "hot100/data/lc0054.js",
  oneLiner: "用上下左右四条边界围住未访问区域，按右、下、左、上的顺序走一圈就收缩一圈。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个 m×n 矩阵，请按螺旋顺序返回其中所有元素：先从左到右走完第一行，再从上到下走最后一列，再从右到左走最后一行，再从下到上走第一列，然后进入内层重复。</p><p>例如 [[1,2,3],[4,5,6],[7,8,9]] 的螺旋顺序是 [1,2,3,6,9,8,7,4,5]。当只剩一行或一列时，某些方向的遍历会和上一步重复，必须跳过。</p>",
    examples: [
      {
        input: "matrix = [[1,2,3],[4,5,6],[7,8,9]]",
        output: "[1,2,3,6,9,8,7,4,5]",
        explanation:
          "外圈：上边 1,2,3，右边 6,9，下边 8,7，左边 4；内圈只剩中心 5，最终拼接为 [1,2,3,6,9,8,7,4,5]。"
      },
      {
        input: "matrix = [[1,2,3,4],[5,6,7,8],[9,10,11,12]]",
        output: "[1,2,3,4,8,12,11,10,9,5,6,7]",
        explanation:
          "先走 2×4 的外圈：1,2,3,4,8,12,11,10,9,5；剩下内层 [6,7] 一行，从左到右输出 6,7，不能再用下边和左边重复走。"}
    ],
    constraints: [
      "m == matrix.length，n == matrix[i].length：可能只有一行或一列，所以每条边遍历前都要检查边界是否仍然有效。",
      "1 <= m, n <= 10：规模不大，模拟即可，时间 O(mn) 足够。",
      "-100 <= matrix[i][j] <= 100：元素可能为负，输出顺序只看位置，与数值大小无关。",
      "输出必须恰好包含每个元素一次：边界收缩错误最容易造成重复或遗漏。",
      "矩阵可能非方阵：行数与列数不同，层数上限是 min(m, n) 的一半（向上取整）。"
    ],
    terms: [
      "四条边界：top、bottom、left、right 围成尚未访问的矩形。",
      "一圈四条边：上边（左→右）、右边（上→下）、下边（右→左）、左边（下→上）。",
      "退化情况：只剩一行或一列时，后两条边可能重复，需要条件跳过。",
      "层：从外到内第 k 层，边界是 [k..m-1-k] × [k..n-1-k]。"
    ]
  },

  hints: [
    "识别题型：题目要求“按螺旋顺序输出矩阵”，没有复杂的最优子结构，典型做法是模拟四条边界，重点在于收缩顺序与重复判断。",
    "找不变量：任何时候，尚未输出的元素恰好是 [top..bottom] × [left..right] 这个矩形；每走完一条边就收缩对应边界。",
    "选数据结构：只需要四个整数边界和一个结果数组；若想按层写，则用 layer 同时推导四条边界，注意单行/单列的条件判断。"
  ],

  analogyHtml:
    "<p>生活类比：削苹果皮。刀从顶部第一行的最左边开始，沿外圈一圈一圈往里削：先向右、再向下、再向左、再向上，削完一圈苹果就小一圈。当苹果只剩一条窄边时，如果还坚持走四个方向，就会把同一段皮削两次，所以要检查“还剩一行吗”“还剩一列吗”。</p><p>四条边界就像苹果皮的四个边缘，每次走完一条边就把那条边缘往里推一格，直到两个边缘相遇。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：无条件走四条边</div><div class=\"compare-body\"><ul><li>每层都固定输出上、右、下、左四条边，不看边界是否交叉。</li><li>single row / single column 时底行或左列会被重复输出，结果长度大于 mn。</li></ul><div class=\"compare-highlight\">冗余来源：只剩一行时，上边和底行是同一行；只剩一列时，右边和左列是同一列。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：边界收缩 + 条件判断</div><div class=\"compare-body\"><ul><li>每走完一条边就收缩，向下前无需判断，向左前检查 top≤bottom，向上前检查 left≤right。</li><li>时间 O(mn)，每个元素恰好访问一次；空间 O(1)（不计输出数组）。</li></ul><div class=\"compare-highlight\">优化依据：用两个额外条件消除单行/单列带来的重复。</div></div></div>",

  insightHtml:
    "<p>状态定义：矩形 [top..bottom] × [left..right] 是尚未访问的区域，result 是已输出序列。</p><p>转移：输出上边后 top++；输出右边后 right--；若 top≤bottom 输出底行后 bottom--；若 left≤right 输出左列后 left++。</p><p>为什么需要两个 if：当矩阵只剩一行时，top 已经超过 bottom，底行就是刚才的上边；当只剩一列时，right 已经小于 left，左列就是刚才的右边。条件判断保证每条边只走一次。</p><p>终止：矩形为空时 while 结束，result 恰好包含 mn 个元素。</p>",

  proofHtml:
    "<p>初始化：top=0、bottom=m-1、left=0、right=n-1，矩形包含全部元素，不变量成立。</p><p>保持：上边输出的是矩形第一行，输出后去掉这一行，top 加 1；右边输出的是剩余矩形的最后一列，输出后 right 减 1；底行和左列同理，且条件保证它们仍在矩形内。每一步都只输出尚未访问的元素，不变量保持。</p><p>终止：每轮至少收缩一条边界，矩形面积严格减小，最终为空。由于每个元素在它所在的边上恰好被输出一次，总输出长度为 mn，没有重复也没有遗漏。</p>",

  walkthroughHtml:
    "<ol><li>初始 3×3：top=0，bottom=2，left=0，right=2。</li><li>上边：输出 1、2、3，top 变成 1。</li><li>右边：输出 6、9，right 变成 1。</li><li>底边：输出 8、7，bottom 变成 1。</li><li>左边：输出 4，left 变成 1。</li><li>第 2 层：top=1，bottom=1，left=1，right=1。</li><li>上边：输出 5，top 变成 2。</li><li>右边：范围为空；底边检查 2≤1 为假，跳过；左列检查 1≤1 为真，但行范围为空，也不输出。</li><li>结束：[1,2,3,6,9,8,7,4,5]。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(1)（不计输出数组）",
    best: "O(mn)",
    worst: "O(mn)",
    amortized: "O(mn)",
    reason:
      "每个矩阵元素恰好被输出一次，四条边的循环总共访问 mn 个元素；额外只用 top、bottom、left、right 与几个下标变量。",
    prerequisites: ["矩阵支持下标访问", "边界区间可以单调收缩"],
    signals: ["螺旋顺序", "四边界", "模拟", "退化单行单列"]
  },

  figures: [
    {
      id: "fig-boundaries",
      title: "四条边界：矩形的收缩过程",
      instruction:
        "点击上、下、左、右边界热点查看各自作用，切换“边界视角”与“遍历顺序视角”，并拖动滑杆对比外圈与内圈。",
      caption: "走完一条边就收缩对应边界，矩形始终只包含未访问元素。",
      svgModes: [
        {
          id: "mode-edges",
          label: "视角 1：四条边界",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四条边界">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">3×3 矩阵：top=0，bottom=2，left=0，right=2</text>
  <g data-hotspot="hs-edge-top" tabindex="0">
    <rect x="150" y="70" width="180" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="240" y="97" text-anchor="middle" font-size="14" fill="var(--text-primary)">上边 top=0：左→右</text>
  </g>
  <g data-hotspot="hs-edge-right" tabindex="0">
    <rect x="350" y="70" width="180" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="440" y="97" text-anchor="middle" font-size="14" fill="var(--text-primary)">右边 right=2：上→下</text>
  </g>
  <g data-hotspot="hs-edge-bottom" tabindex="0">
    <rect x="150" y="130" width="180" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="240" y="157" text-anchor="middle" font-size="14" fill="var(--text-primary)">下边 bottom=2：右→左</text>
  </g>
  <g data-hotspot="hs-edge-left" tabindex="0">
    <rect x="350" y="130" width="180" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="440" y="157" text-anchor="middle" font-size="14" fill="var(--text-primary)">左边 left=0：下→上</text>
  </g>
  <g data-hotspot="hs-inner" tabindex="0">
    <rect x="150" y="200" width="380" height="52" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="340" y="223" text-anchor="middle" font-size="13" fill="var(--text-primary)">内层：top=1，bottom=1，left=1，right=1</text>
    <text x="340" y="242" text-anchor="middle" font-size="12" fill="var(--text-secondary)">只剩中心 5，四条边都指向同一格</text>
  </g>
  <g data-hotspot="hs-guard" tabindex="0">
    <rect x="150" y="272" width="460" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="299" text-anchor="middle" font-size="13" fill="var(--text-primary)">没有 top≤bottom / left≤right 判断就会重复输出</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-edge-top",
              title: "上边",
              detail:
                "上边是第 top 行，从左到右遍历 left..right。走完后这一行全部访问过，top 加 1，矩形少一行；这是唯一不需要额外判断的边，因为进入循环时 left≤right 已保证有元素。"
            },
            {
              id: "hs-edge-right",
              title: "右边",
              detail:
                "右边是第 right 列，从 top 到 bottom 从上到下遍历。起点是 top（此时已加 1），所以不会重复上边最后一个元素；走完后 right 减 1，矩形少一列。"
            },
            {
              id: "hs-edge-bottom",
              title: "下边",
              detail:
                "下边是第 bottom 行，从右到左遍历。它必须在 top≤bottom 时才执行：如果只剩一行，bottom 已经小于 top，底行就是刚才的上边，再走就重复了。"
            },
            {
              id: "hs-edge-left",
              title: "左边",
              detail:
                "左边是第 left 列，从下到上遍历。它必须在 left≤right 时才执行：如果只剩一列，right 已经小于 left，左列就是刚才的右边，再走就重复了。"
            },
            {
              id: "hs-inner",
              title: "内层矩形",
              detail:
                "外圈走完后，内层是 [1..1]×[1..1]，只剩中心 5。上边输出 5 后 top=2，后面三条边都因边界交叉被跳过，所以最终不会重复输出 5。"
            },
            {
              id: "hs-guard",
              title: "两个保护条件",
              detail:
                "top≤bottom 保护底行，left≤right 保护左列。没有它们，单行矩阵会在上边和底边各输出一次，单列矩阵会在右边和左边各输出一次，结果长度就会超过 mn。"
            }
          ]
        },
        {
          id: "mode-order",
          label: "视角 2：遍历顺序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="遍历顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">每一圈的固定顺序：右 → 下 → 左 → 上</text>
  <g data-hotspot="hs-order-right" tabindex="0">
    <rect x="70" y="76" width="140" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="140" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">1 向右</text>
    <text x="140" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">然后 top++</text>
  </g>
  <g data-hotspot="hs-order-down" tabindex="0">
    <rect x="230" y="76" width="140" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="300" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 向下</text>
    <text x="300" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">然后 right--</text>
  </g>
  <g data-hotspot="hs-order-left" tabindex="0">
    <rect x="390" y="76" width="140" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="460" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">3 向左</text>
    <text x="460" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">需 top≤bottom</text>
  </g>
  <g data-hotspot="hs-order-up" tabindex="0">
    <rect x="550" y="76" width="140" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="620" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 向上</text>
    <text x="620" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">需 left≤right</text>
  </g>
  <g data-hotspot="hs-path-example" tabindex="0">
    <rect x="70" y="170" width="620" height="70" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">3×3 的输出：1,2,3 → 6,9 → 8,7 → 4 → 5</text>
    <text x="380" y="220" text-anchor="middle" font-size="12" fill="var(--text-secondary)">每段方向固定，段与段之间靠边界推进衔接</text>
  </g>
  <g data-hotspot="hs-why-guard" tabindex="0">
    <rect x="70" y="270" width="620" height="46" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">单行时“向左”与“向右”重叠，单列时“向上”与“向下”重叠</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-order-right",
              title: "第一步：向右",
              detail:
                "向右总是先执行，因为初始 top 行一定存在。它把整行输出后 top 加 1，相当于“削掉苹果皮的上边缘”，后续步骤都在更小的矩形里进行。"
            },
            {
              id: "hs-order-down",
              title: "第二步：向下",
              detail:
                "向下沿 right 列执行，起点是新的 top，所以不会重复右上角。输出后 right 减 1；如果初始只有一列，这一步的循环范围也是空的，不会出错。"
            },
            {
              id: "hs-order-left",
              title: "第三步：向左",
              detail:
                "向左之前必须确认 top≤bottom。若矩阵只有一行，top 已经越过 bottom，底行就是刚才的上边；不判断就会把同一行再输出一遍，导致结果变长。"
            },
            {
              id: "hs-order-up",
              title: "第四步：向上",
              detail:
                "向上之前必须确认 left≤right。若矩阵只有一列，right 已经小于 left，左列就是刚才的右边；不判断就会重复输出同一列。"
            },
            {
              id: "hs-path-example",
              title: "3×3 实例",
              detail:
                "3×3 的外圈依次输出 1,2,3（右）、6,9（下）、8,7（左）、4（上），内圈中心 5（右）；拼接后恰好 9 个元素，覆盖每个格子一次，没有任何重复也没有遗漏。"
            },
            {
              id: "hs-why-guard",
              title: "退化重叠",
              detail:
                "单行时上边与底边是同一条线，单列时右边与左边是同一条线。两个 if 把“是否还存在另一条边”显式表达出来，是本题最容易漏的细节。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "外圈",
        afterLabel: "内层",
        sliderLabel: "拖动滑杆对比第 1 层与第 2 层的边界",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"外圈\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">外圈：T0 B2 L0 R2</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">输出 8 个元素：1,2,3,6,9,8,7,4</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"内层\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">内层：T1 B1 L1 R1</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只剩中心 5</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"]
    },
    {
      id: "fig-layer",
      title: "层号视角：非方阵与退化情况",
      instruction:
        "点击各层热点查看层号与边界公式，切换视角观察单行、单列与非方阵的差异。",
      caption: "层数上限是 ceil(min(m,n)/2)；每层用 layer 同时推导四条边界。",
      svgModes: [
        {
          id: "mode-layers",
          label: "视角 1：层号与边界",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="层号">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">5×5 的三层：每层一个环</text>
  <g data-hotspot="hs-layer-0" tabindex="0">
    <rect x="60" y="76" width="600" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 层：top=0，bottom=4，left=0，right=4</text>
    <text x="380" y="119" text-anchor="middle" font-size="11" fill="var(--text-secondary)">外周 16 个元素</text>
  </g>
  <g data-hotspot="hs-layer-1" tabindex="0">
    <rect x="60" y="144" width="600" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="169" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 层：top=1，bottom=3，left=1，right=3</text>
    <text x="380" y="187" text-anchor="middle" font-size="11" fill="var(--text-secondary)">内环 8 个元素</text>
  </g>
  <g data-hotspot="hs-layer-2" tabindex="0">
    <rect x="60" y="212" width="600" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="237" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 3 层：top=2，bottom=2，left=2，right=2</text>
    <text x="380" y="255" text-anchor="middle" font-size="11" fill="var(--text-secondary)">中心 1 个元素</text>
  </g>
  <g data-hotspot="hs-layer-rule" tabindex="0">
    <rect x="60" y="286" width="600" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="311" text-anchor="middle" font-size="12" fill="var(--text-primary)">层数上限 = ceil(min(5,5)/2) = 3；每层边界 = layer 与 m-1-layer、n-1-layer</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-layer-0",
              title: "第 1 层",
              detail:
                "最外层边界是 top=0、bottom=m-1、left=0、right=n-1。它负责矩阵四周的一整圈，元素个数是 2(m+n)-4，在 5×5 时等于 16，也是唯一一层一定包含四个角的层。"
            },
            {
              id: "hs-layer-1",
              title: "第 2 层",
              detail:
                "第二层四条边界各向内缩 1：top=1、bottom=3、left=1、right=3。5×5 的第二层是 3×3 的外圈，共 8 个元素，中心 3×3 里的 2×2 还留给下一层，层与层之间不会重叠。"
            },
            {
              id: "hs-layer-2",
              title: "第 3 层",
              detail:
                "第三层 top=2、bottom=2、left=2、right=2，只剩中心一个元素。此时四条边重合，必须靠两个 if 保证只输出一次；若省略条件，同一个中心会被输出四次。"
            },
            {
              id: "hs-layer-rule",
              title: "层数公式",
              detail:
                "每层消耗两行两列，所以最多 ceil(min(m,n)/2) 层。5×5 是 3 层；若 m=2、n=6，则只有 1 层，第二层会因 layer*2=2 不小于 m=2 而停止，剩余 2×4 的内部其实已经遍历完。"
            }
          ]
        },
        {
          id: "mode-degenerate",
          label: "视角 2：单行与单列",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="退化情况">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">非方阵与退化输入：条件判断救场</text>
  <g data-hotspot="hs-single-row" tabindex="0">
    <rect x="60" y="76" width="600" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">单行 1×4：[1,2,3,4]</text>
    <text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">上边输出完 top=1 &gt; bottom=0，底边必须跳过</text>
  </g>
  <g data-hotspot="hs-single-col" tabindex="0">
    <rect x="60" y="148" width="600" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="173" text-anchor="middle" font-size="13" fill="var(--text-primary)">单列 4×1：[1,2,3,4]</text>
    <text x="380" y="192" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右边输出完 right=-1 &lt; left=0，左边必须跳过</text>
  </g>
  <g data-hotspot="hs-non-square" tabindex="0">
    <rect x="60" y="220" width="600" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="245" text-anchor="middle" font-size="13" fill="var(--text-primary)">2×3：[1,2,3;4,5,6] → 1,2,3,6,5,4</text>
    <text x="380" y="263" text-anchor="middle" font-size="11" fill="var(--text-secondary)">外圈之后没有内层，循环条件直接结束</text>
  </g>
  <g data-hotspot="hs-dup-risk" tabindex="0">
    <rect x="60" y="288" width="600" height="38" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="312" text-anchor="middle" font-size="12" fill="var(--text-primary)">去掉两个 if：1×4 会输出 1,2,3,4,4,3,2,1 共 8 个</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-single-row",
              title: "单行矩阵",
              detail:
                "1×4 时上边输出 1,2,3,4，top 变成 1，bottom 仍是 0。底边条件 1≤0 为假，跳过；否则会把 4,3,2,1 再输出一遍，结果长度变成 8 而不是 4，后面左列还会继续重复。"
            },
            {
              id: "hs-single-col",
              title: "单列矩阵",
              detail:
                "4×1 时上边输出 1，右边输出 2,3,4，right 变成 -1，left 仍是 0。左列条件 0≤-1 为假，跳过；否则会重复输出整列，长度变成 8 而不是 4，边界条件正是为此存在。"
            },
            {
              id: "hs-non-square",
              title: "非方阵",
              detail:
                "2×3 走完外圈后 top=1、bottom=0，行区间已空，循环结束，不存在内层。层数公式 min(m,n) 正好反映这种“先发生行耗尽还是列耗尽”的情况。"
            },
            {
              id: "hs-dup-risk",
              title: "重复风险",
              detail:
                "如果没有两个 if，单行输入会先向右再向左、单列会先向下再向上，输出长度超过 mn。检查输出长度是否等于 m×n 是发现这类 bug 的快速方法。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-bounds",
      title: "主解法：四条边界收缩",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "本场景用 top/bottom/left/right 四条边界模拟螺旋遍历：每走完一条边就收缩，并用两个 if 防止单行、单列时重复输出。每一帧显示当前边界、访问路径与输出序列，并同步高亮 Python/JS 代码。",
      presets: [
        {
          label: "常规：3×3",
          value: "1,2,3;4,5,6;7,8,9",
          explanation: "外圈输出 1,2,3,6,9,8,7,4，内圈中心 5，最终 9 个元素。"
        },
        {
          label: "边界：1×1",
          value: "5",
          explanation: "只有一个元素：上边输出 5 后 top=1，后面三条边都被跳过。"
        },
        {
          label: "反直觉：单行 1×4",
          value: "1,2,3,4",
          explanation: "上边输出全部 4 个元素后，top 越过 bottom，底边必须跳过，否则会倒着再输出一遍。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的矩阵，例如：1,2,3;4,5,6;7,8,9",
        placeholder: "例如: 1,2,3;4,5,6;7,8,9",
        example: "1,2,3;4,5,6;7,8,9",
        limits: "1~5 行、1~5 列，元素为 -100~100 的整数；空串、非整数、行列不齐会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def spiral_order(matrix):
    result = []
    if not matrix or not matrix[0]:
        return result
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    while top <= bottom and left <= right:
        for j in range(left, right + 1):
            result.append(matrix[top][j])
        top += 1
        for i in range(top, bottom + 1):
            result.append(matrix[i][right])
        right -= 1
        if top <= bottom:
            for j in range(right, left - 1, -1):
                result.append(matrix[bottom][j])
            bottom -= 1
        if left <= right:
            for i in range(bottom, top - 1, -1):
                result.append(matrix[i][left])
            left += 1
    return result`,
        js: `function spiralOrder(matrix) {
  const result = [];
  if (!matrix.length || !matrix[0].length) return result;
  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j += 1) result.push(matrix[top][j]);
    top += 1;
    for (let i = top; i <= bottom; i += 1) result.push(matrix[i][right]);
    right -= 1;
    if (top <= bottom) {
      for (let j = right; j >= left; j -= 1) result.push(matrix[bottom][j]);
      bottom -= 1;
    }
    if (left <= right) {
      for (let i = bottom; i >= top; i -= 1) result.push(matrix[i][left]);
      left += 1;
    }
  }
  return result;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：返回螺旋顺序。",
          "2": "结果数组。",
          "3": "空矩阵保护。",
          "5": "上下边界。",
          "6": "左右边界。",
          "7": "矩形非空时循环。",
          "8": "上边从左到右。",
          "9": "收集上边元素。",
          "10": "上边界下移。",
          "11": "右边从上到下。",
          "12": "收集右边元素。",
          "13": "右边界左移。",
          "14": "底行是否还存在。",
          "15": "下边从右到左。",
          "16": "收集下边元素。",
          "17": "下边界上移。",
          "18": "左列是否还存在。",
          "19": "左边从下到上。",
          "20": "收集左边元素。",
          "21": "左边界右移。",
          "22": "返回结果。"
        },
        js: {
          "1": "函数定义：返回螺旋顺序。",
          "2": "结果数组。",
          "3": "空矩阵保护。",
          "4": "上边界。",
          "5": "下边界。",
          "6": "左边界。",
          "7": "右边界。",
          "8": "矩形非空时循环。",
          "9": "上边从左到右。",
          "10": "上边界下移。",
          "11": "右边从上到下。",
          "12": "右边界左移。",
          "13": "底行保护。",
          "14": "下边从右到左。",
          "15": "下边界上移。",
          "16": "左列保护。",
          "17": "左边从下到上。",
          "18": "左边界右移。",
          "22": "返回结果。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：未访问元素恰好是 [top..bottom] × [left..right]；每走完一条边就收缩对应边界。",
      quizPromptCount: 1,
      ariaLabel: "螺旋矩阵动画舞台：网格显示访问路径与当前元素，侧栏显示四条边界和输出序列。"
    },
    {
      id: "scene-contrast-layers",
      title: "对照解法：按层剥洋葱",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景按层显式遍历四条边，用行/列边界区间图展示每层如何收缩。每一帧显示 top、bottom、left、right 与已输出个数；与主场景相比，它把“层”作为循环变量，边界由 layer 推导，更容易看出非方阵何时停止。",
      presets: [
        {
          label: "常规：3×3",
          value: "1,2,3;4,5,6;7,8,9",
          explanation: "第 1 层输出 8 个，第 2 层输出中心 5，共 9 个。"
        },
        {
          label: "边界：1×1",
          value: "5",
          explanation: "只有 1 层，上边输出 5 后其余边都因条件跳过。"
        },
        {
          label: "反直觉：2×3",
          value: "1,2,3;4,5,6",
          explanation: "外圈输出 1,2,3,6,5,4；layer*2=2 不小于 m=2，循环结束。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的矩阵，例如：1,2,3;4,5,6",
        placeholder: "例如: 1,2,3;4,5,6",
        example: "1,2,3;4,5,6",
        limits: "1~5 行、1~5 列，元素为 -100~100 的整数；空串、非整数、行列不齐会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def spiral_layers(matrix):
    result = []
    m, n = len(matrix), len(matrix[0])
    layer = 0
    while layer * 2 < m and layer * 2 < n:
        top, bottom = layer, m - 1 - layer
        left, right = layer, n - 1 - layer
        for j in range(left, right + 1):
            result.append(matrix[top][j])
        for i in range(top + 1, bottom + 1):
            result.append(matrix[i][right])
        if top < bottom:
            for j in range(right - 1, left - 1, -1):
                result.append(matrix[bottom][j])
        if left < right:
            for i in range(bottom - 1, top, -1):
                result.append(matrix[i][left])
        layer += 1
    return result`,
        js: `function spiralLayers(matrix) {
  const result = [];
  const m = matrix.length;
  const n = matrix[0].length;
  let layer = 0;
  while (layer * 2 < m && layer * 2 < n) {
    const top = layer;
    const bottom = m - 1 - layer;
    const left = layer;
    const right = n - 1 - layer;
    for (let j = left; j <= right; j += 1) result.push(matrix[top][j]);
    for (let i = top + 1; i <= bottom; i += 1) result.push(matrix[i][right]);
    if (top < bottom) {
      for (let j = right - 1; j >= left; j -= 1) result.push(matrix[bottom][j]);
    }
    if (left < right) {
      for (let i = bottom - 1; i > top; i -= 1) result.push(matrix[i][left]);
    }
    layer += 1;
  }
  return result;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：按层遍历。",
          "2": "结果数组。",
          "3": "行列数。",
          "4": "当前层号。",
          "5": "层号未超过一半时继续。",
          "6": "由层号推导上下边界。",
          "7": "由层号推导左右边界。",
          "8": "上边从左到右。",
          "9": "收集上边。",
          "10": "右边从上到下（跳过右上角）。",
          "11": "收集右边。",
          "12": "底行存在才走。",
          "13": "下边从右到左。",
          "14": "收集下边。",
          "15": "左列存在才走。",
          "16": "左边从下到上。",
          "17": "收集左边。",
          "18": "进入下一层。",
          "19": "返回结果。"
        },
        js: {
          "1": "函数定义：按层遍历。",
          "2": "结果数组。",
          "3": "行数。",
          "4": "列数。",
          "5": "当前层号。",
          "6": "层号未超过一半时继续。",
          "7": "上边界。",
          "8": "下边界。",
          "9": "左边界。",
          "10": "右边界。",
          "11": "上边输出。",
          "12": "右边输出。",
          "13": "底行保护。",
          "14": "下边输出。",
          "16": "左列保护。",
          "17": "左边输出。",
          "19": "进入下一层。",
          "21": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：第 layer 层之外的元素都已输出；行/列边界区间随 layer 单调收缩。",
      quizPromptCount: 1,
      ariaLabel: "按层遍历动画舞台：区间时间轴显示行边界、列边界与输出进度，随层号收缩。"
    }
  ],

  pitfalls: [
    {
      title: "无条件走四条边，单行/单列重复输出",
      badHtml: "<p>错误做法：每层固定执行上、右、下、左四个循环。</p>",
      goodHtml: "<p>正确做法：底行前判断 top≤bottom，左列前判断 left≤right。</p>",
      badCode: "for (...) top row;\nfor (...) right col;\nfor (...) bottom row;\nfor (...) left col;",
      goodCode: "for (...) top row;\nfor (...) right col;\nif (top <= bottom) for (...) bottom row;\nif (left <= right) for (...) left col;",
      why: "单行时底行就是刚走过的上边，单列时左列就是刚走过的右边，不判断会各多走一遍。"
    },
    {
      title: "忘记更新边界，外层循环死循环",
      badHtml: "<p>错误做法：走完上边却没有 top += 1。</p>",
      goodHtml: "<p>正确做法：每走完一条边立即收缩对应边界。</p>",
      badCode: "for (let j = left; j <= right; j += 1) result.push(matrix[top][j]);\n// 缺少 top += 1",
      goodCode: "for (let j = left; j <= right; j += 1) result.push(matrix[top][j]);\ntop += 1;",
      why: "边界不收缩，while 条件永远成立，重复输出同一圈。"
    },
    {
      title: "起点没有跳过已走元素",
      badHtml: "<p>错误做法：右边仍从 top 开始，右下角与右上角重复。</p>",
      goodHtml: "<p>正确做法：右边从 top+1 开始，左列从 bottom-1 开始，底行从 right-1 开始。</p>",
      badCode: "for (let i = top; i <= bottom; i += 1) result.push(matrix[i][right]);",
      goodCode: "for (let i = top + 1; i <= bottom; i += 1) result.push(matrix[i][right]);",
      why: "上边已经输出了 (top,right)，右边若从 top 开始就重复。"
    }
  ],

  interview: [
    {
      question: "为什么向左和向上需要额外的 if，而向右和向下不需要？",
      answer:
        "进入 while 时 top≤bottom 且 left≤right，所以上边和右边一定至少有一个元素。走完上边后 top 可能超过 bottom（只剩一行），走完右边后 right 可能小于 left（只剩一列），此时底行/左列已经走过，必须跳过。",
      followUp: "如果改成逆时针螺旋，四条边的顺序与判断条件会怎么变？"
    },
    {
      question: "如何把算法改成逆时针螺旋？",
      answer:
        "把四条边的顺序改为左列（下→上）、底行（右→左）、右边（下→上）、上边（左→右），并相应调整收缩与保护条件。更稳妥的做法是保持框架不变，只调换“输出哪条边”的顺序，再用单行/单列用例验证。",
      followUp: "逆时针时哪两条边需要保护条件？"
    },
    {
      question: "时间与空间复杂度分别是多少？",
      answer:
        "时间 O(mn)：每个元素恰好输出一次。空间 O(1)（不计输出数组）：只有四个边界和循环下标。输出数组本身需要 O(mn)，但那是返回值，不算额外空间。",
      followUp: "如果矩阵是 1×10^5 的长条，算法会退化吗？"
    }
  ],

  quiz: [
    {
      question: "向右走完上边之后，下一步应该更新哪个边界？",
      options: ["top += 1", "bottom -= 1", "left += 1"],
      answerIndex: 0,
      explanation: "上边是第 top 行，走完就把 top 下移。"
    },
    {
      question: "为什么底行遍历前要判断 top <= bottom？",
      options: ["防止单行时重复输出", "为了让矩阵转置", "为了减少空间"],
      answerIndex: 0,
      explanation: "只剩一行时底行就是上边，已经走过。"
    },
    {
      question: "3×3 矩阵的螺旋输出第二个元素是什么？",
      options: ["2", "6", "4"],
      answerIndex: 0,
      explanation: "上边从左到右：1,2,3，所以第二个是 2。"
    },
    {
      question: "算法的时间复杂度是？",
      options: ["O(mn)", "O(m+n)", "O(log(mn))"],
      answerIndex: 0,
      explanation: "每个元素恰好访问一次。"
    }
  ],

  relatedProblems: [
    { id: "lc0048", reason: "旋转图像同样处理矩阵边界与原地修改，可对照层与环的概念。" },
    { id: "lc0073", reason: "矩阵置零也需要区分“原始信息”与“派生信息”，与边界收缩避免重复的思想相通。" },
    { id: "lc0238", reason: "另一道用扫描方向与不变量组织的数组题，可作为线性扫描思路的延伸。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
