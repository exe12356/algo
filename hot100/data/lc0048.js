/* ==========================================================================
   hot100/data/lc0048.js — LeetCode 48：旋转图像（中等，矩阵）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_SIZE = 5;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/** 解析 "行;行" 形式的方阵；任何异常输入都返回温和中文错误，绝不抛出。 */
function parseMatrix(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入用分号分行、逗号分列的方阵，例如：1,2,3;4,5,6;7,8,9" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 行，例如：1,2;3,4" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_SIZE} 行 × ${MAX_SIZE} 列。` };
    }
    const rowTexts = text.split(/[;；]/);
    if (rowTexts.length > MAX_SIZE) {
      return { ok: false, error: `行数 ${rowTexts.length} 超过演示上限 ${MAX_SIZE}，请精简后再输入。` };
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
      return { ok: false, error: "未解析到任何行，请输入形如 1,2;3,4 的方阵。" };
    }
    const n = matrix.length;
    for (let r = 0; r < n; r += 1) {
      if (matrix[r].length !== n) {
        return { ok: false, error: `这是 ${n} 行但第 ${r + 1} 行有 ${matrix[r].length} 列；旋转图像要求方阵（行数等于列数）。` };
      }
    }
    return { ok: true, data: { matrix } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“分号分行、逗号分列”书写方阵。" };
  }
}

function clampInt(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}

/** 构造 matrix-grid 载荷：当前交换对、已完成格、旋转弧线与侧栏。 */
function buildMatrixVisual(matrix, opts) {
  const o = opts || {};
  const n = matrix.length;
  const done = o.doneCells || [];
  const flipped = o.flippedRows || [];
  const cells = matrix.map((row, r) =>
    row.map((value, c) => {
      let state = "idle";
      if (done.some((entry) => entry[0] === r && entry[1] === c)) state = "done";
      if (flipped.includes(r)) state = "done";
      if (o.diagonal && r === c) state = "swap";
      if (o.i === r && o.j === c) state = "active";
      if (o.i === c && o.j === r) state = "active";
      if (o.row === r && (o.l === c || o.r === c)) state = "swap";
      return { value: String(value), state, label: "" };
    })
  );
  return {
    type: "matrix-grid",
    cells,
    rotations: o.rotations || [],
    arrows: o.arrows || [],
    sidePanel: o.sidePanel || [
      { label: "n", value: String(n), state: "idle" },
      { label: "阶段", value: o.phase || "转置", state: "active" }
    ]
  };
}

/** 主场景：先转置，再逐行反转。 */
function traceGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const n = matrix.length;
  const steps = [];
  const doneCells = [];
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：n×n 方阵",
    description: `矩阵是 ${n} × ${n} 的方阵，共 ${n * n} 个元素；顺时针旋转 90 度等价于“沿主对角线转置 + 每一行反转”，两个阶段都是原地操作。`,
    codeLines: { py: [2], js: [2] },
    variables: [{ name: "n", value: String(n), changed: true }],
    visual: buildMatrixVisual(matrix, { diagonal: true, phase: "准备", doneCells }),
    invariant: "不变量：旋转前后每个元素只换位置，不增不减。",
    annotation: "两步：转置 → 翻转"
  });

  push({
    title: "计划：转置上三角，再翻转每一行",
    description: `先把 ${n}×${n} 矩阵沿主对角线转置（共 ${(n * (n - 1)) / 2} 对对称元素），再对 ${n} 行各做一次反转；两步都不需要额外矩阵。`,
    codeLines: { py: [3, 6], js: [3, 10] },
    variables: [{ name: "对称对数", value: String((n * (n - 1)) / 2), changed: true }],
    visual: buildMatrixVisual(matrix, { diagonal: true, phase: "计划", doneCells }),
    invariant: "不变量：转置只动上三角，反转只动行内。",
    annotation: "两步计划"
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `转置第 ${i} 行：j 从 ${i + 1} 到 ${n - 1}`,
      description: `第 ${i} 行需要与下方 ${Math.max(0, n - 1 - i)} 个元素交换；i=${i} 时对角线 (${i},${i}) 不动，j 从 ${i + 1} 开始。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "j 起点", value: String(Math.min(n, i + 1)), changed: true }
      ],
      visual: buildMatrixVisual(matrix, { i, j: i + 1 < n ? i + 1 : i, diagonal: true, phase: "转置", doneCells }),
      invariant: `不变量：第 ${i} 行之前的对称对都已完成。`
    });
    for (let j = i + 1; j < n; j += 1) {
      const beforeIJ = matrix[i][j];
      const beforeJI = matrix[j][i];
      const checkFrame = {
        title: `转置：检查对称对 (${i},${j}) 与 (${j},${i})`,
        description: `只处理 j>i 的上三角：matrix[${i}][${j}]=${beforeIJ}，matrix[${j}][${i}]=${beforeJI}；交换后两者互换，对角线 r=c 不动。`,
        codeLines: { py: [3, 4], js: [3, 4] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "上三角值", value: String(beforeIJ), changed: true }
        ],
        visual: buildMatrixVisual(matrix, { i, j, diagonal: true, phase: "转置", doneCells }),
        invariant: `不变量：所有满足 r<c 且字典序小于 (${i},${j}) 的对称对都已交换。`
      };
      if (firstCheck) {
        firstCheck = false;
        checkFrame.quizPrompt = {
          question: `转置时 j 为什么从 i+1 开始，而不是 0？`,
          options: ["避免同一对被交换两次又换回去", "为了少用内存", "因为矩阵是空的"],
          answerIndex: 0,
          explanation: "j 从 0 开始会把 (i,j) 与 (j,i) 处理两遍，等于没换。"
        };
      }
      push(checkFrame);
      matrix[i][j] = beforeJI;
      matrix[j][i] = beforeIJ;
      doneCells.push([i, j]);
      doneCells.push([j, i]);
      push({
        title: `交换后：matrix[${i}][${j}]=${matrix[i][j]}，matrix[${j}][${i}]=${matrix[j][i]}`,
        description: `( ${i}, ${j} ) 现在放 ${matrix[i][j]}，( ${j}, ${i} ) 现在放 ${matrix[j][i]}；已完成的对称对共 ${doneCells.length / 2} 对。`,
        codeLines: { py: [5], js: [5, 6, 7] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "j", value: String(j), changed: false },
          { name: "已交换对", value: String(doneCells.length / 2), changed: true }
        ],
        visual: buildMatrixVisual(matrix, { i, j, diagonal: true, phase: "转置", doneCells }),
        invariant: `不变量：上三角 (${i},${j}) 及其之前的对称对都已正确转置。`
      });
    }
  }

  push({
    title: "转置完成：主对角线为轴翻转",
    description: `转置后矩阵为 ${matrix.map((row) => `[${row.join(",")}]`).join(" ")}；原来的第 i 行变成第 i 列，主对角线元素位置不变，接下来逐行反转。`,
    codeLines: { py: [3], js: [3] },
    variables: [{ name: "矩阵", value: matrix.map((row) => `[${row.join(",")}]`).join(""), changed: true }],
    visual: buildMatrixVisual(matrix, { diagonal: true, phase: "转置完成", doneCells }),
    invariant: "不变量：matrix[i][j] 等于原 matrix[j][i]。"
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `第 ${i} 行准备反转`,
      description: `第 ${i} 行当前是 [${matrix[i].join(", ")}]；反转后左右对称位置互换，行内顺序倒过来，这是顺时针 90 度的第二步。`,
      codeLines: { py: [6], js: [10] },
      variables: [{ name: "i", value: String(i), changed: true }],
      visual: buildMatrixVisual(matrix, { row: i, l: 0, r: n - 1, phase: "翻转", doneCells }),
      invariant: `不变量：第 ${i} 行之前的所有行都已翻转完成。`
    });
    let l = 0;
    let r = n - 1;
    while (l < r) {
      push({
        title: `检查第 ${i} 行：l=${l}，r=${r}`,
        description: `第 ${i} 行两端是 matrix[${i}][${l}]=${matrix[i][l]} 与 matrix[${i}][${r}]=${matrix[i][r]}；l<r 为 ${l < r ? "真" : "假"}，${l < r ? "需要交换" : "已经相遇，本行完成"}。`,
        codeLines: { py: [7], js: [11] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "l", value: String(l), changed: true },
          { name: "r", value: String(r), changed: true }
        ],
        visual: buildMatrixVisual(matrix, { row: i, l, r, phase: "翻转", doneCells }),
        invariant: `不变量：第 ${i} 行 l..r 之外的元素已就位。`
      });
      const leftValue = matrix[i][l];
      const rightValue = matrix[i][r];
      matrix[i][l] = rightValue;
      matrix[i][r] = leftValue;
      push({
        title: `反转：matrix[${i}][${l}] 与 matrix[${i}][${r}] 互换`,
        description: `第 ${i} 行的 ${leftValue} 与 ${rightValue} 互换，得到 [${matrix[i].join(", ")}]；指针 l=${l}、r=${r} 相向移动。`,
        codeLines: { py: [7], js: [11] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "l", value: String(l), changed: true },
          { name: "r", value: String(r), changed: true }
        ],
        visual: buildMatrixVisual(matrix, { row: i, l, r, phase: "翻转", doneCells }),
        invariant: `不变量：第 ${i} 行 l..r 之外的元素已经就位。`
      });
      l += 1;
      r -= 1;
    }
    push({
      title: `第 ${i} 行完成：[${matrix[i].join(", ")}]`,
      description: `第 ${i} 行反转完毕，最终为 [${matrix[i].join(", ")}]；它对应旋转后矩阵的第 ${i} 行。`,
      codeLines: { py: [7], js: [11] },
      variables: [{ name: "i", value: String(i), changed: false }],
      visual: buildMatrixVisual(matrix, { row: i, l: 0, r: n - 1, phase: "翻转", doneCells, flippedRows: Array.from({ length: i + 1 }, (_, k) => k) }),
      invariant: `不变量：前 ${i + 1} 行都已反转。`
    });
  }

  push({
    title: `结束：旋转结果为 ${matrix.map((row) => `[${row.join(",")}]`).join(" ")}`,
    description: `先转置再逐行反转，最终矩阵为 ${matrix.map((row) => `[${row.join(",")}]`).join(" ")}；每个元素恰好被移动两次，没有额外数组。`,
    codeLines: { py: [8], js: [13] },
    variables: [{ name: "结果", value: matrix.map((row) => `[${row.join(",")}]`).join(""), changed: true }],
    visual: buildMatrixVisual(matrix, { phase: "完成", doneCells, flippedRows: Array.from({ length: n }, (_, k) => k) }),
    invariant: "验证：顺时针旋转 90 度后，原 (i,j) 位于 (j, n-1-i)。",
    annotation: "原地完成旋转"
  });

  return steps;
}

/** 对照场景：一次四格环交换，用临时变量完成 90 度旋转。 */
function contrastGenerateSteps(data) {
  const matrix = data.matrix.map((row) => row.slice());
  const n = matrix.length;
  const steps = [];
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：按层处理四格环",
    description: `方阵边长 n=${n}；第 layer 层的四个角是 (layer,layer)、(layer,n-1-layer)、(n-1-layer,n-1-layer)、(n-1-layer,layer)，每层只需处理 ${Math.max(0, n - 1 - 2 * 0)} 组四格环。`,
    codeLines: { py: [2], js: [2] },
    variables: [{ name: "n", value: String(n), changed: true }],
    visual: buildMatrixVisual(matrix, { phase: "四格环" }),
    invariant: "不变量：外层已旋转正确，内层还未处理。",
    annotation: "四个格子一循环"
  });

  for (let layer = 0; layer < Math.floor(n / 2); layer += 1) {
    const first = layer;
    const last = n - 1 - layer;
    push({
      title: `第 ${layer + 1} 层：first=${first}，last=${last}`,
      description: `第 ${layer + 1} 层边界为 ${first} 到 ${last}；这一层有 ${last - first} 组四格环，每组把四个边上的格子同时旋转。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "layer", value: String(layer), changed: true },
        { name: "first", value: String(first), changed: true },
        { name: "last", value: String(last), changed: true }
      ],
      visual: buildMatrixVisual(matrix, { phase: "四格环", i: first, j: first }),
      invariant: `不变量：第 ${layer + 1} 层之外都已旋转完成。`
    });

    for (let i = first; i < last; i += 1) {
      const offset = i - first;
      const top = matrix[first][i];
      const rightValue = matrix[i][last];
      const bottomValue = matrix[last][last - offset];
      const leftValue = matrix[last - offset][first];
      const ringFrame = {
        title: `四格环 offset=${offset}：上 ${top}，右 ${rightValue}，下 ${bottomValue}，左 ${leftValue}`,
        description: `四格位置是 (${first},${i})、( ${i},${last} )、( ${last},${last - offset} )、( ${last - offset},${first} )；顺时针旋转让左→上、下→左、右→下、上→右。`,
        codeLines: { py: [5, 6, 7], js: [6, 7, 8] },
        variables: [
          { name: "offset", value: String(offset), changed: true },
          { name: "top", value: String(top), changed: true }
        ],
        visual: buildMatrixVisual(matrix, {
          phase: "四格环",
          i: first,
          j: i,
          rotations: [{ r: first, c: i, radius: 34, fromAngle: -90, toAngle: 0, label: "四格环", state: "swap" }],
          arrows: [
            { from: { r: first, c: i }, to: { r: i, c: last }, label: "上→右", state: "active" },
            { from: { r: i, c: last }, to: { r: last, c: last - offset }, label: "右→下", state: "active" },
            { from: { r: last, c: last - offset }, to: { r: last - offset, c: first }, label: "下→左", state: "active" },
            { from: { r: last - offset, c: first }, to: { r: first, c: i }, label: "左→上", state: "active" }
          ]
        }),
        invariant: `不变量：四格环 ${offset} 之前的组都已旋转完成。`
      };
      if (firstCheck) {
        firstCheck = false;
        ringFrame.quizPrompt = {
          question: "四格环交换为什么必须先用临时变量保存 top？",
          options: ["左上角会被第一次赋值覆盖", "为了节省循环次数", "因为矩阵是二维的"],
          answerIndex: 0,
          explanation: "matrix[first][i] 最先被覆盖，不保存就丢失原值。"
        };
      }
      push(ringFrame);

      matrix[first][i] = leftValue;
      push({
        title: `第 1 步：左上 = 左下的 ${leftValue}`,
        description: `matrix[${first}][${i}] 被左下的 ${leftValue} 覆盖；此时左上已经正确，但原来的 ${top} 只保存在临时变量 top 中。`,
        codeLines: { py: [8], js: [9] },
        variables: [{ name: "matrix[first][i]", value: String(leftValue), changed: true }],
        visual: buildMatrixVisual(matrix, { phase: "四格环", i: first, j: i }),
        invariant: "不变量：左上角已就位。"
      });

      matrix[last - offset][first] = bottomValue;
      push({
        title: `第 2 步：左下 = 右下的 ${bottomValue}`,
        description: `matrix[${last - offset}][${first}] 被右下的 ${bottomValue} 覆盖；左下就位，左下的旧值 ${leftValue} 已在第 1 步用掉。`,
        codeLines: { py: [9], js: [10] },
        variables: [{ name: "matrix[last-offset][first]", value: String(bottomValue), changed: true }],
        visual: buildMatrixVisual(matrix, { phase: "四格环", i: first, j: i }),
        invariant: "不变量：左下角已就位。"
      });

      matrix[last][last - offset] = rightValue;
      push({
        title: `第 3 步：右下 = 右上的 ${rightValue}`,
        description: `matrix[${last}][${last - offset}] 被右上的 ${rightValue} 覆盖；右下就位，右下的旧值 ${bottomValue} 已在第 2 步用掉。`,
        codeLines: { py: [10], js: [11] },
        variables: [{ name: "matrix[last][last-offset]", value: String(rightValue), changed: true }],
        visual: buildMatrixVisual(matrix, { phase: "四格环", i: first, j: i }),
        invariant: "不变量：右下角已就位。"
      });

      matrix[i][last] = top;
      push({
        title: `第 4 步：右上 = 临时保存的 ${top}`,
        description: `matrix[${i}][${last}] 写入临时变量 top=${top}；四格环闭合，四个位置全部正确。`,
        codeLines: { py: [11], js: [12] },
        variables: [{ name: "matrix[i][last]", value: String(top), changed: true }],
        visual: buildMatrixVisual(matrix, { phase: "四格环", i: first, j: i }),
        invariant: `不变量：四格环 offset=${offset} 已完成。`
      });
    }
  }

  push({
    title: `结束：旋转结果为 ${matrix.map((row) => `[${row.join(",")}]`).join(" ")}`,
    description: `所有层处理完，最终矩阵为 ${matrix.map((row) => `[${row.join(",")}]`).join(" ")}；每个元素只被写一次、读一次，额外空间只有几个临时变量。`,
    codeLines: { py: [12], js: [15] },
    variables: [{ name: "结果", value: matrix.map((row) => `[${row.join(",")}]`).join(""), changed: true }],
    visual: buildMatrixVisual(matrix, { phase: "完成" }),
    invariant: "验证：旋转后原 (i,j) 位于 (j, n-1-i)。"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0048",
  number: 48,
  order: 20,
  title: "旋转图像",
  difficulty: "中等",
  categoryId: "matrix",
  estimatedTime: "30~50 分钟",
  signals: ["原地旋转", "转置加翻转", "四格环交换", "九十度"],
  tags: ["矩阵", "原地修改", "标记法"],
  relatedTopicIds: ["11-graph-traversal"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0048",
  hrefHot: "problem.html?id=lc0048",
  dataFile: "hot100/data/lc0048.js",
  oneLiner: "顺时针 90 度 = 沿主对角线转置 + 每行反转；或者一次四格环交换，四个角一起转。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个 n×n 的方阵，把它顺时针旋转 90 度，必须原地修改，不能返回一个新矩阵。</p><p>例如 [[1,2,3],[4,5,6],[7,8,9]] 旋转后是 [[7,4,1],[8,5,2],[9,6,3]]：原来的第一列 7、4、1 变成了新的第一行。</p><p>两种常见做法：先沿主对角线转置，再把每一行左右反转；或者按层做四格环交换，一次把四个格子放到正确位置。两种都是 O(n²) 时间、O(1) 额外空间。</p>",
    examples: [
      {
        input: "matrix = [[1,2,3],[4,5,6],[7,8,9]]",
        output: "[[7,4,1],[8,5,2],[9,6,3]]",
        explanation:
          "转置得到 [[1,4,7],[2,5,8],[3,6,9]]，再把每行反转得到 [[7,4,1],[8,5,2],[9,6,3]]；也可以直接看规律：原 (i,j) 到了 (j, n-1-i)。"
      },
      {
        input: "matrix = [[5,1,9,11],[2,4,8,10],[13,3,6,7],[15,14,12,16]]",
        output: "[[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]",
        explanation:
          "4×4 方阵旋转后，原来的第一列 15、13、2、5 成为新的第一行；四个角 5→11→16→15→5 构成一个四格环。"
      }
    ],
    constraints: [
      "n == matrix.length == matrix[i].length：必须是方阵，否则原地旋转会改变形状，无法用同一块存储表示。",
      "1 <= n <= 20：规模很小，O(n²) 的模拟完全足够，重点在于原地与下标正确。",
      "-1000 <= matrix[i][j] <= 1000：元素可能为负，但旋转只与位置有关，与数值无关。",
      "必须原地修改：不能用第二个矩阵再复制回去，额外空间 O(1)。",
      "旋转方向是顺时针 90 度：原 (i,j) 最终位于 (j, n-1-i)。"
    ],
    terms: [
      "转置：交换 matrix[i][j] 与 matrix[j][i]，主对角线不动。",
      "行反转：把每一行左右对称交换。",
      "四格环：一层中四个边上的格子构成一个循环，交换顺序为左→上、下→左、右→下、上→右。",
      "层：第 layer 层边界是 layer 到 n-1-layer。"
    ]
  },

  hints: [
    "识别题型：题目要求方阵原地顺时针 90 度，典型突破口是把旋转拆成两个简单变换，或者按层找四个格子的循环关系。",
    "找不变量：原位置 (i,j) 旋转后到 (j, n-1-i)；转置把 (i,j) 变成 (j,i)，再反转行把 (j,i) 变成 (j, n-1-i)，两步恰好复合出旋转。",
    "选数据结构：不需要额外容器；转置时 j 从 i+1 开始只处理上三角，四格环写法则用 first、last、offset 加一个临时变量。"
  ],

  analogyHtml:
    "<p>生活类比：一张方形照片顺时针转 90 度。最稳的做法是先把照片沿对角线翻面（转置），再左右翻一下（反转每一行），两次翻面合成 90 度旋转；另一种做法是抓住照片一圈的四个角，把四个角同时挪到下一个位置，一圈一圈往里收。</p><p>四格环像四把椅子上的四个人同时顺时针换座：必须先让一个人站起来（临时变量），否则第一个坐下的人会压掉别人的位置。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：新矩阵再复制</div><div class=\"compare-body\"><ul><li>新建 n×n 矩阵，把 (i,j) 写到 (j,n-1-i)，再用 O(n²) 复制回原矩阵。</li><li>时间 O(n²) 没问题，但额外空间 O(n²)，不满足原地要求。</li></ul><div class=\"compare-highlight\">冗余来源：其实每个元素只需要在四个位置之间循环，不需要整块新存储。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：转置+翻转 / 四格环</div><div class=\"compare-body\"><ul><li>转置只处理上三角，共 n(n-1)/2 对；行反转共 n²/2 次交换，时间 O(n²)。</li><li>四格环每层每组一次完成四个位置，额外空间只有一个临时变量 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：旋转是位置的循环置换，可以在原矩阵内完成。</div></div></div>",

  insightHtml:
    "<p>坐标变换：顺时针 90 度把 (i,j) 映到 (j, n-1-i)。</p><p>分解：转置 T(i,j)=(j,i)，行反转 R(j,i)=(j,n-1-i)，所以 R∘T 恰好等于旋转。</p><p>四格环：在某一层取偏移 offset，四个位置 A=(first,i)、B=(i,last)、C=(last,last-offset)、D=(last-offset,first)，旋转后 D→A、C→D、B→C、A→B，用一个临时变量保存 A 即可依次赋值。</p><p>为什么 j 从 i+1 开始：转置是对称操作，若 j 从 0 开始，(i,j) 与 (j,i) 会被交换两次，等于没换。</p>",

  proofHtml:
    "<p>转置阶段：对每个 i<j 交换一次，所有对称对恰好交换一次，因此最终 matrix[i][j] 等于原 matrix[j][i]，且对角线不变。</p><p>反转阶段：每行左右两端向中间交换，最终第 i 行等于转置后第 i 行的倒序，即原第 i 列的倒序。</p><p>复合：原 (i,j) 转置到 (j,i)，再在行内反转到 (j, n-1-i)，正是顺时针旋转 90 度的坐标公式。</p><p>四格环写法：每次循环把四个位置按循环顺序赋值，临时变量保证 A 的原值不丢失；每层每组恰好处理一次，互不重叠，最终所有位置都正确。</p>",

  walkthroughHtml:
    "<ol><li>初始：[[1,2,3],[4,5,6],[7,8,9]]，n=3。</li><li>转置 (0,1)：交换 2 与 4 → [[1,4,3],[2,5,6],[7,8,9]]。</li><li>转置 (0,2)：交换 3 与 7 → [[1,4,7],[2,5,6],[3,8,9]]。</li><li>转置 (1,2)：交换 6 与 8 → [[1,4,7],[2,5,8],[3,6,9]]。</li><li>第 0 行反转：[1,4,7] → [7,4,1]。</li><li>第 1 行反转：[2,5,8] → [8,5,2]。</li><li>第 2 行反转：[3,6,9] → [9,6,3]。</li><li>最终：[[7,4,1],[8,5,2],[9,6,3]]。</li></ol>",

  complexity: {
    time: "O(n²)",
    space: "O(1)",
    best: "O(n²)",
    worst: "O(n²)",
    amortized: "O(n²)",
    reason:
      "转置处理 n(n-1)/2 对，行反转处理 n²/2 次交换，四格环每层每组处理 4 个位置，总量都是 n² 的常数倍；额外只用下标与一个临时变量。",
    prerequisites: ["方阵", "矩阵可原地读写"],
    signals: ["原地旋转", "转置", "行反转", "四格环"]
  },

  figures: [
    {
      id: "fig-transpose-flip",
      title: "两步合成 90 度：转置 + 行反转",
      instruction:
        "点击对角线、对称对与行热点，切换“转置视角”和“翻转视角”，拖动滑杆对比 2×2 矩阵旋转前后。",
      caption: "转置沿主对角线交换，行反转再左右翻，两次复合等于顺时针 90 度。",
      svgModes: [
        {
          id: "mode-transpose",
          label: "视角 1：转置",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="转置视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">转置：matrix[i][j] ↔ matrix[j][i]，只处理 j&gt;i</text>
  <g data-hotspot="hs-diagonal" tabindex="0">
    <rect x="150" y="86" width="72" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <rect x="242" y="178" width="72" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <rect x="334" y="270" width="72" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="186" y="128" text-anchor="middle" font-size="18" fill="var(--text-primary)">1</text>
    <text x="278" y="220" text-anchor="middle" font-size="18" fill="var(--text-primary)">5</text>
    <text x="370" y="312" text-anchor="middle" font-size="18" fill="var(--text-primary)">9</text>
  </g>
  <g data-hotspot="hs-pair-01" tabindex="0">
    <rect x="242" y="86" width="72" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <rect x="150" y="178" width="72" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="278" y="128" text-anchor="middle" font-size="18" fill="var(--text-primary)">2</text>
    <text x="186" y="220" text-anchor="middle" font-size="18" fill="var(--text-primary)">4</text>
  </g>
  <g data-hotspot="hs-pair-02" tabindex="0">
    <rect x="334" y="86" width="72" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <rect x="150" y="270" width="72" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="128" text-anchor="middle" font-size="18" fill="var(--text-primary)">3</text>
    <text x="186" y="312" text-anchor="middle" font-size="18" fill="var(--text-primary)">7</text>
  </g>
  <g data-hotspot="hs-pair-12" tabindex="0">
    <rect x="334" y="178" width="72" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <rect x="242" y="270" width="72" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="220" text-anchor="middle" font-size="18" fill="var(--text-primary)">6</text>
    <text x="278" y="312" text-anchor="middle" font-size="18" fill="var(--text-primary)">8</text>
  </g>
  <g data-hotspot="hs-transposed" tabindex="0">
    <rect x="470" y="120" width="230" height="150" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="585" y="152" text-anchor="middle" font-size="13" fill="var(--text-primary)">转置结果</text>
    <text x="585" y="180" text-anchor="middle" font-size="14" fill="var(--text-primary)">[1,4,7]</text>
    <text x="585" y="204" text-anchor="middle" font-size="14" fill="var(--text-primary)">[2,5,8]</text>
    <text x="585" y="228" text-anchor="middle" font-size="14" fill="var(--text-primary)">[3,6,9]</text>
    <text x="585" y="254" text-anchor="middle" font-size="11" fill="var(--text-secondary)">行列互换，对角线不变</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-diagonal",
              title: "主对角线",
              detail:
                "主对角线满足 i=j，转置时不动，所以 1、5、9 保持原位。循环里 j 从 i+1 开始，本质上就是跳过对角线以及下三角，避免重复。"
            },
            {
              id: "hs-pair-01",
              title: "对称对 (0,1) 与 (1,0)",
              detail:
                "2 与 4 交换一次后，matrix[0][1]=4、matrix[1][0]=2。这对元素只处理一次，若 j 从 0 开始会被换回原样，是转置最常见的错误之一；可以记住“只走上三角”这句口诀。"
            },
            {
              id: "hs-pair-02",
              title: "对称对 (0,2) 与 (2,0)",
              detail:
                "3 与 7 交换后，(0,2) 变成 7、(2,0) 变成 3。转置把所有行变成同号列，是旋转的第一步；这一对离对角线最远，交换后 7 会出现在第一行末尾。"
            },
            {
              id: "hs-pair-12",
              title: "对称对 (1,2) 与 (2,1)",
              detail:
                "6 与 8 互换，得到 (1,2)=8、(2,1)=6。三对全部换完后，矩阵恰好是原矩阵的转置，主对角线 1、5、9 保持原位；此时只需再反转每一行。"
            },
            {
              id: "hs-transposed",
              title: "转置结果",
              detail:
                "转置后 [[1,4,7],[2,5,8],[3,6,9]]：原第一行 [1,2,3] 变成第一列 [1,2,3]，原第一列 [1,4,7] 变成第一行 [1,4,7]。行与列的互换就是转置的全部含义，主对角线元素位置保持不变。"
            }
          ]
        },
        {
          id: "mode-flip",
          label: "视角 2：行反转",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="行反转视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">行反转：每行左右对称交换，等价于 reverse()</text>
  <g data-hotspot="hs-row-0" tabindex="0">
    <rect x="100" y="80" width="520" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="360" y="111" text-anchor="middle" font-size="15" fill="var(--text-primary)">[1,4,7] → [7,4,1]</text>
  </g>
  <g data-hotspot="hs-row-1" tabindex="0">
    <rect x="100" y="146" width="520" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="360" y="177" text-anchor="middle" font-size="15" fill="var(--text-primary)">[2,5,8] → [8,5,2]</text>
  </g>
  <g data-hotspot="hs-row-2" tabindex="0">
    <rect x="100" y="212" width="520" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="360" y="243" text-anchor="middle" font-size="15" fill="var(--text-primary)">[3,6,9] → [9,6,3]</text>
  </g>
  <g data-hotspot="hs-flip-result" tabindex="0">
    <rect x="100" y="282" width="520" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="360" y="309" text-anchor="middle" font-size="13" fill="var(--text-primary)">最终 [[7,4,1],[8,5,2],[9,6,3]]：顺时针 90 度</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-row-0",
              title: "第 0 行反转",
              detail:
                "转置后的 [1,4,7] 反转成 [7,4,1]。它成为旋转结果的第一行，正好是原矩阵第一列的倒序，这说明“转置+反转”组合出了列到行的映射。"
            },
            {
              id: "hs-row-1",
              title: "第 1 行反转",
              detail:
                "中间一行 [2,5,8] 反转成 [8,5,2]，中心 5 不动。反转只需交换 l 与 r 两个指针，l≥r 时停止，每次交换都让两端各就位一个元素。"
            },
            {
              id: "hs-row-2",
              title: "第 2 行反转",
              detail:
                "最后一行 [3,6,9] 反转成 [9,6,3]。三行都反转后，整个矩阵就完成了顺时针 90 度旋转，不需要任何额外数组；每行反转的交换次数是 floor(n/2)。"
            },
            {
              id: "hs-flip-result",
              title: "复合结果",
              detail:
                "最终 [[7,4,1],[8,5,2],[9,6,3]]。用坐标验证：原 (0,1)=2 转置到 (1,0)，再反转到 (1,2)，而顺时针旋转公式 (j,n-1-i)=(1,2)，一致。这说明两步复合没有偏差，也解释了为什么顺序不能随意调换。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "旋转前",
        afterLabel: "旋转后",
        sliderLabel: "拖动滑杆对比 2×2 矩阵旋转前后",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"旋转前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[[1,2],[3,4]]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">2×2 方阵</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"旋转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">[[3,1],[4,2]]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">原 (i,j) → (j, n-1-i)</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"]
    },
    {
      id: "fig-ring",
      title: "四格环：一层四个角同时旋转",
      instruction:
        "点击四格位置、临时变量与层数热点，切换视角比较 3×3 的一层与 4×4 的两层。",
      caption: "四格环用临时变量按循环顺序赋值，每层每组四个位置恰好各处理一次。",
      svgModes: [
        {
          id: "mode-ring",
          label: "视角 1：四格环",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四格环">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">3×3 第 1 层：offset=0 的四格环</text>
  <g data-hotspot="hs-ring-cells" tabindex="0">
    <rect x="160" y="76" width="80" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <rect x="340" y="76" width="80" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <rect x="340" y="256" width="80" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <rect x="160" y="256" width="80" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="200" y="122" text-anchor="middle" font-size="18" fill="var(--text-primary)">A</text>
    <text x="380" y="122" text-anchor="middle" font-size="18" fill="var(--text-primary)">B</text>
    <text x="380" y="302" text-anchor="middle" font-size="18" fill="var(--text-primary)">C</text>
    <text x="200" y="302" text-anchor="middle" font-size="18" fill="var(--text-primary)">D</text>
  </g>
  <g data-hotspot="hs-temp" tabindex="0">
    <rect x="460" y="86" width="250" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="585" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">temp = A 的值（先保存）</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="460" y="156" width="250" height="120" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="585" y="182" text-anchor="middle" font-size="13" fill="var(--text-primary)">赋值顺序</text>
    <text x="585" y="206" text-anchor="middle" font-size="12" fill="var(--text-primary)">A ← D</text>
    <text x="585" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">D ← C</text>
    <text x="585" y="250" text-anchor="middle" font-size="12" fill="var(--text-primary)">C ← B</text>
    <text x="585" y="268" text-anchor="middle" font-size="12" fill="var(--text-primary)">B ← temp</text>
  </g>
  <g data-hotspot="hs-layer" tabindex="0">
    <rect x="160" y="176" width="80" height="80" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="200" y="222" text-anchor="middle" font-size="18" fill="var(--text-primary)">E</text>
    <text x="250" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">中心下一层</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-ring-cells",
              title: "四个格子 A/B/C/D",
              detail:
                "A=(first,i) 左上，B=(i,last) 右上，C=(last,last-offset) 右下，D=(last-offset,first) 左下。顺时针旋转后 D→A、C→D、B→C、A→B，四个位置构成一个闭环，每层每组只处理一次，不会重叠也不会遗漏。"
            },
            {
              id: "hs-temp",
              title: "临时变量",
              detail:
                "先把 A 的值存进 temp，因为 A 会被第一次赋值覆盖。之后依次用 D 覆盖 A、C 覆盖 D、B 覆盖 C，最后用 temp 覆盖 B，环就闭合了；顺序错一步就可能丢值。"
            },
            {
              id: "hs-order",
              title: "赋值顺序",
              detail:
                "顺序 A←D、D←C、C←B、B←temp 每一步都用到一个尚未被覆盖的旧值；若顺序颠倒，就会读到已经被改写的值，导致元素丢失或重复。"
            },
            {
              id: "hs-layer",
              title: "中心层",
              detail:
                "3×3 的中心是 1×1，不需要旋转；层循环只到 n//2=1，所以中心 E 保持不变。4×4 时有两层，外层 12 个元素、内层 4 个元素都要处理。"
            }
          ]
        },
        {
          id: "mode-layers",
          label: "视角 2：层数与循环",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="层数">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">4×4 方阵：layer=0 与 layer=1 两层</text>
  <g data-hotspot="hs-layer0" tabindex="0">
    <rect x="70" y="76" width="600" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="101" text-anchor="middle" font-size="13" fill="var(--text-primary)">layer 0：first=0，last=3，i=0,1,2 共 3 组四格环</text>
    <text x="380" y="119" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每组处理外层 4 个格子，共 12 个</text>
  </g>
  <g data-hotspot="hs-layer1" tabindex="0">
    <rect x="70" y="142" width="600" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="167" text-anchor="middle" font-size="13" fill="var(--text-primary)">layer 1：first=1，last=2，i=1 共 1 组四格环</text>
    <text x="380" y="185" text-anchor="middle" font-size="11" fill="var(--text-secondary)">内层 4 个格子，共 4 个</text>
  </g>
  <g data-hotspot="hs-layer-rule" tabindex="0">
    <rect x="70" y="208" width="600" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="233" text-anchor="middle" font-size="13" fill="var(--text-primary)">每层处理 4 × (last - first) 个元素</text>
    <text x="380" y="251" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4×4：4×3 + 4×1 = 16，恰好覆盖全矩阵</text>
  </g>
  <g data-hotspot="hs-stop" tabindex="0">
    <rect x="70" y="274" width="600" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="301" text-anchor="middle" font-size="13" fill="var(--text-primary)">层循环条件 layer &lt; n//2：奇数边的中心行/列不需要旋转</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-layer0",
              title: "第 0 层",
              detail:
                "4×4 的最外层 first=0、last=3，i 取 0、1、2 三组四格环；每组 4 个位置，共 12 个元素，恰好是外圈全部格子，没有重叠也没有遗漏，i 每增加 1 就沿上边右移一格。"
            },
            {
              id: "hs-layer1",
              title: "第 1 层",
              detail:
                "第二层 first=1、last=2，i 只取 1，一组四格环覆盖内圈 4 个元素。层号增加 1，first 和 last 分别向中间收一格，因此每层的边长减少 2，直到 first 不小于 last 为止。"
            },
            {
              id: "hs-layer-rule",
              title: "元素计数",
              detail:
                "每层有 last-first 组，每组 4 个元素，所以每层 4(last-first) 个。4×4 是 4×3+4×1=16，正好等于 n²，说明没有重叠也没有遗漏，这也是四格环写法正确性的计数证明。"
            },
            {
              id: "hs-stop",
              title: "停止条件",
              detail:
                "layer < n//2 保证每层只处理一次；当 n 为奇数时，最中心的一行/列只剩单个元素，不需要移动，所以直接停止。4×4 走两层，3×3 只走一层，中心 5 不动。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-transpose",
      title: "主解法：转置 + 逐行反转",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "本场景演示两步法：先只交换上三角的对称对完成转置，再逐行左右反转。每一帧显示当前交换的两个格子、已完成的对称对与矩阵快照，并同步高亮 Python/JS 代码。与四格环对照场景相比，它的下标更简单。",
      presets: [
        {
          label: "常规：3×3",
          value: "1,2,3;4,5,6;7,8,9",
          explanation: "转置 3 对，再反转 3 行，最终 [[7,4,1],[8,5,2],[9,6,3]]。"
        },
        {
          label: "边界：2×2",
          value: "1,2;3,4",
          explanation: "只有 1 对需要转置，两行各反转一次，最终 [[3,1],[4,2]]。"
        },
        {
          label: "反直觉：4×4",
          value: "1,2,3,4;5,6,7,8;9,10,11,12;13,14,15,16",
          explanation: "上三角有 6 对，行反转每行 2 次交换，帧数明显更多，但仍是 O(n²)。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的方阵，例如：1,2,3;4,5,6;7,8,9",
        placeholder: "例如: 1,2,3;4,5,6;7,8,9",
        example: "1,2,3;4,5,6;7,8,9",
        limits: "1~5 行且行列相等的方阵，元素为 -1000~1000 的整数；非方阵、非整数会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def rotate(matrix):
    n = len(matrix)
    for i in range(n):
        for j in range(i + 1, n):
            matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
    for i in range(n):
        matrix[i].reverse()
    return matrix`,
        js: `function rotate(matrix) {
  const n = matrix.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const tmp = matrix[i][j];
      matrix[i][j] = matrix[j][i];
      matrix[j][i] = tmp;
    }
  }
  for (let i = 0; i < n; i += 1) {
    matrix[i].reverse();
  }
  return matrix;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：原地顺时针旋转。",
          "2": "方阵边长。",
          "3": "处理每一行。",
          "4": "只走上三角 j>i。",
          "5": "交换对称对，完成转置。",
          "6": "逐行处理。",
          "7": "行内左右反转。",
          "8": "返回原矩阵引用。"
        },
        js: {
          "1": "函数定义：原地顺时针旋转。",
          "2": "方阵边长。",
          "3": "处理每一行。",
          "4": "只走上三角 j>i。",
          "5": "暂存左上值。",
          "6": "把下三角值写到上三角。",
          "7": "把暂存值写到下三角。",
          "10": "逐行处理。",
          "11": "行内反转。",
          "13": "返回原矩阵引用。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：转置阶段已处理的上三角对称对都正确；翻转阶段前 i 行都已反转。",
      quizPromptCount: 1,
      ariaLabel: "转置加翻转动画舞台：矩阵网格显示当前交换对、对角线与已完成格。"
    },
    {
      id: "scene-contrast-rings",
      title: "对照解法：四格环一次旋转",
      kind: "contrast",
      visualizerType: "matrix-grid",
      summary:
        "本场景按层做四格环交换：用临时变量保存左上角，再依次把左下、右下、右上搬到上一个位置。每一帧显示四个环位置、赋值顺序与矩阵快照，用同一组输入与两步法对照，额外空间只有一个临时变量。",
      presets: [
        {
          label: "常规：3×3",
          value: "1,2,3;4,5,6;7,8,9",
          explanation: "一层两组环，每组 4 次赋值，共 8 次赋值完成旋转。"
        },
        {
          label: "边界：2×2",
          value: "1,2;3,4",
          explanation: "只有一层一组环，4 次赋值得到 [[3,1],[4,2]]。"
        },
        {
          label: "反直觉：4×4",
          value: "1,2,3,4;5,6,7,8;9,10,11,12;13,14,15,16",
          explanation: "两层共 4 组环，赋值 16 次，覆盖全部 16 个元素。"
        }
      ],
      inputHint: {
        hint: "输入分号分行、逗号分列的方阵，例如：1,2;3,4",
        placeholder: "例如: 1,2;3,4",
        example: "1,2;3,4",
        limits: "1~5 行且行列相等的方阵，元素为 -1000~1000 的整数；非方阵、非整数会返回温和错误"
      },
      parseInput: parseMatrix,
      code: {
        py: `def rotate_rings(matrix):
    n = len(matrix)
    for layer in range(n // 2):
        first, last = layer, n - 1 - layer
        for i in range(first, last):
            offset = i - first
            top = matrix[first][i]
            matrix[first][i] = matrix[last - offset][first]
            matrix[last - offset][first] = matrix[last][last - offset]
            matrix[last][last - offset] = matrix[i][last]
            matrix[i][last] = top
    return matrix`,
        js: `function rotateRings(matrix) {
  const n = matrix.length;
  for (let layer = 0; layer < Math.floor(n / 2); layer += 1) {
    const first = layer;
    const last = n - 1 - layer;
    for (let i = first; i < last; i += 1) {
      const offset = i - first;
      const top = matrix[first][i];
      matrix[first][i] = matrix[last - offset][first];
      matrix[last - offset][first] = matrix[last][last - offset];
      matrix[last][last - offset] = matrix[i][last];
      matrix[i][last] = top;
    }
  }
  return matrix;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：四格环旋转。",
          "2": "方阵边长。",
          "3": "层循环，最多 n//2 层。",
          "4": "当前层四条边界。",
          "5": "沿上边走 i。",
          "6": "偏移量。",
          "7": "先保存左上值。",
          "8": "左上 ← 左下。",
          "9": "左下 ← 右下。",
          "10": "右下 ← 右上。",
          "11": "右上 ← 保存的左上。",
          "12": "返回原矩阵。"
        },
        js: {
          "1": "函数定义：四格环旋转。",
          "2": "方阵边长。",
          "3": "层循环。",
          "4": "上边界。",
          "5": "下边界。",
          "6": "沿上边走 i。",
          "7": "偏移量。",
          "8": "先保存左上值。",
          "9": "左上 ← 左下。",
          "10": "左下 ← 右下。",
          "11": "右下 ← 右上。",
          "12": "右上 ← 保存的左上。",
          "15": "返回原矩阵。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：第 layer 层之外的环都已正确旋转；当前四格环按循环顺序赋值，临时变量保证不丢值。",
      quizPromptCount: 1,
      ariaLabel: "四格环动画舞台：矩阵网格高亮四个环位置，显示旋转弧线与赋值顺序。"
    }
  ],

  pitfalls: [
    {
      title: "转置时 j 从 0 开始，交换两次等于没换",
      badHtml: "<p>错误做法：内层写 for j in range(n)，每个对称对被交换两次。</p>",
      goodHtml: "<p>正确做法：内层写 for j in range(i + 1, n)，只走上三角。</p>",
      badCode: "for (let j = 0; j < n; j += 1) {\n  swap(matrix[i][j], matrix[j][i]);\n}",
      goodCode: "for (let j = i + 1; j < n; j += 1) {\n  swap(matrix[i][j], matrix[j][i]);\n}",
      why: "(i,j) 与 (j,i) 是一对，处理两次就回到原样；只处理 j>i 才能保证每对恰好一次。"
    },
    {
      title: "四格环赋值顺序错误，元素被覆盖",
      badHtml: "<p>错误做法：不保存左上角，直接按 A←B、B←C 的顺序写。</p>",
      goodHtml: "<p>正确做法：先 temp=A，再 A←D、D←C、C←B、B←temp。</p>",
      badCode: "matrix[first][i] = matrix[i][last];\nmatrix[i][last] = matrix[last][last - offset];",
      goodCode: "const top = matrix[first][i];\nmatrix[first][i] = matrix[last - offset][first];\nmatrix[i][last] = top;",
      why: "第一个赋值就覆盖了 A，若没有 temp，A 的原值无法再放回 B。"
    },
    {
      title: "把逆时针顺序当成顺时针",
      badHtml: "<p>错误做法：先反转行再转置，得到的是逆时针 90 度。</p>",
      goodHtml: "<p>正确做法：先转置再反转行，才是顺时针 90 度。</p>",
      badCode: "matrix.forEach((row) => row.reverse());\n// 然后转置",
      goodCode: "// 先转置\nfor (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) swap(i, j);\n// 再反转行\nfor (let i = 0; i < n; i += 1) matrix[i].reverse();",
      why: "两次变换的复合顺序不同，结果正好相差一个旋转方向；写完用 2×2 手算验证。"
    }
  ],

  interview: [
    {
      question: "如何改成逆时针 90 度？",
      answer:
        "可以先反转每一行再转置，或者先转置再逐行反转的顺序互换；也可以按层做四格环的反向赋值（A←B、B←C、C←D、D←temp）。建议固定一种写法，用 2×2 例子手动验证。",
      followUp: "顺时针 180 度可以怎么做？"
    },
    {
      question: "四格环与转置+翻转各自的优缺点？",
      answer:
        "转置+翻转下标简单、代码短，但需要两次完整扫描；四格环一次循环完成四个位置，缓存局部性更好，但赋值顺序容易写错。两者都是 O(n²) 时间、O(1) 额外空间。",
      followUp: "如果 n 很大，哪种对缓存更友好？"
    },
    {
      question: "如果矩阵不是方阵怎么办？",
      answer:
        "m×n 矩阵旋转后变成 n×m，形状改变，无法在原存储中原地完成，必须返回新矩阵。原地旋转的前提是方阵，所以题目明确 n×n。",
      followUp: "非方阵旋转的时间与空间复杂度是多少？"
    }
  ],

  quiz: [
    {
      question: "顺时针 90 度时原 (i,j) 的新位置是？",
      options: ["(j, n-1-i)", "(n-1-i, j)", "(i, n-1-j)"],
      answerIndex: 0,
      explanation: "行变成列 j，列由 i 变成 n-1-i。"
    },
    {
      question: "转置内层循环为什么从 i+1 开始？",
      options: ["避免对称对被交换两次", "为了少访问对角线", "因为数组从 1 开始"],
      answerIndex: 0,
      explanation: "只处理上三角，每对恰好交换一次。"
    },
    {
      question: "四格环中临时变量保存的是哪个值？",
      options: ["左上角 A 的旧值", "右下角 C 的旧值", "中心值"],
      answerIndex: 0,
      explanation: "A 最先被覆盖，必须保存。"
    },
    {
      question: "算法的时间与额外空间复杂度是？",
      options: ["O(n²) 与 O(1)", "O(n) 与 O(n)", "O(n log n) 与 O(1)"],
      answerIndex: 0,
      explanation: "所有 n² 个元素都要移动，额外只有一个临时变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0054", reason: "螺旋矩阵同样按层处理矩阵边界，可对照层与环的坐标关系。" },
    { id: "lc0073", reason: "矩阵置零也要求原地修改，并需要在覆盖前保存信息。" },
    { id: "lc0238", reason: "另一道用两遍扫描与不变量组织的数组题，可作为线性扫描思路的延伸。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
