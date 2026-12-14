/* ==========================================================================
   lc0074.js — LeetCode Hot 100 内容模块（搜索二维矩阵）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：矩阵一维化后二分；对照：先按行首二分再行内二分
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_ROWS = 8;
const MAX_COLS = 8;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "1,3,5;10,11,16 | 3" 或 { matrix: [[...]], target }。
 * 分号分行、逗号分列；空串、非矩形、未排序、超长都返回温和中文错误。
 */
function parseLc0074Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入“分号分行、逗号分列的矩阵 | target”，例如：1,3,5;10,11,16 | 3" };
    }
    let matrix = null;
    let target = null;

    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.matrix)) {
        return { ok: false, error: "对象输入需要 matrix 二维数组与 target 整数，例如 { matrix: [[1,3],[5,7]], target: 5 }。" };
      }
      matrix = raw.matrix.map((row) => (Array.isArray(row) ? row.slice() : row));
      target = raw.target;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { matrix, target } 对象，或使用“1,3;5,7 | 5”字符串格式。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“矩阵 | target”书写，例如：1,3,5;10,11,16 | 3" };
      }
      if (text.length > 600) {
        return { ok: false, error: `输入过长：矩阵最多 ${MAX_ROWS} 行 × ${MAX_COLS} 列，请精简后再试。` };
      }
      const pieces = text.split("|");
      if (pieces.length !== 2) {
        return { ok: false, error: "格式错误：请用“|”分隔矩阵与 target，例如：1,3;5,7 | 5" };
      }
      const matrixText = pieces[0].trim();
      const targetText = pieces[1].trim();
      if (matrixText === "") {
        return { ok: false, error: "矩阵部分为空，请至少输入 1 行。" };
      }
      if (!/^-?\d+$/.test(targetText)) {
        return { ok: false, error: `target “${targetText}” 不是整数，请只输入一个整数。` };
      }
      matrix = [];
      const rowTexts = matrixText.replace(/；/g, ";").replace(/\]\s*,\s*\[/g, ";").replace(/[[\]]/g, "").split(";");
      for (const rowText of rowTexts) {
        if (rowText.trim() === "") {
          return { ok: false, error: "检测到空行（连续分号或末尾分号），请把每一行写完整。" };
        }
        const cells = rowText.replace(/，/g, ",").split(",");
        const row = [];
        for (const cell of cells) {
          const token = cell.trim();
          if (token === "") {
            return { ok: false, error: "检测到空单元格（连续逗号或末尾逗号），请把每个整数写完整。" };
          }
          if (!/^-?\d+$/.test(token)) {
            return { ok: false, error: `“${token}” 不是合法整数，请用逗号分隔整数。"` };
          }
          row.push(Number(token));
        }
        matrix.push(row);
      }
      target = Number(targetText);
    }

    if (!Array.isArray(matrix) || matrix.length === 0) {
      return { ok: false, error: "矩阵为空，请至少输入 1 行 1 列。" };
    }
    if (matrix.length > MAX_ROWS) {
      return { ok: false, error: `行数 ${matrix.length} 超过演示上限 ${MAX_ROWS}。` };
    }
    const cols = Array.isArray(matrix[0]) ? matrix[0].length : 0;
    if (cols === 0) {
      return { ok: false, error: "第一行为空，请至少输入 1 列。" };
    }
    if (cols > MAX_COLS) {
      return { ok: false, error: `列数 ${cols} 超过演示上限 ${MAX_COLS}。` };
    }
    for (let r = 0; r < matrix.length; r += 1) {
      const row = matrix[r];
      if (!Array.isArray(row) || row.length !== cols) {
        return { ok: false, error: `第 ${r + 1} 行不是 ${cols} 列，请保证每一行列数相同。` };
      }
      for (let c = 0; c < cols; c += 1) {
        if (!Number.isInteger(row[c]) || row[c] < MIN_VALUE || row[c] > MAX_VALUE) {
          return { ok: false, error: `单元格 (${r},${c}) 的值必须是 ${MIN_VALUE}~${MAX_VALUE} 的整数。` };
        }
        if (r > 0 && row[c] < matrix[r - 1][cols - 1]) {
          return { ok: false, error: `矩阵需整体升序：第 ${r} 行第 ${c + 1} 列 ${row[c]} 小于上一行末尾 ${matrix[r - 1][cols - 1]}。` };
        }
        if (c > 0 && row[c] < row[c - 1]) {
          return { ok: false, error: `每一行需升序：第 ${r + 1} 行第 ${c} 个元素 ${row[c - 1]} 大于 ${row[c]}。` };
        }
      }
    }
    if (!Number.isInteger(target)) {
      return { ok: false, error: "target 必须是整数。" };
    }
    if (target < MIN_VALUE || target > MAX_VALUE) {
      return { ok: false, error: `target 必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
    }
    return { ok: true, data: { matrix, target } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“分号分行、逗号分列的矩阵 | target”书写。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** matrix-grid 载荷：一维下标映射到 (r,c)，已淘汰格子变灰。 */
function matrixVisual(matrix, opts) {
  const o = opts || {};
  const rows = matrix.length;
  const cols = matrix[0].length;
  const flat = (r, c) => r * cols + c;
  const cells = matrix.map((row, r) =>
    row.map((value, c) => {
      const index = flat(r, c);
      let state = "idle";
      if (o.loFlat !== undefined && index < o.loFlat) state = "done";
      if (o.hiFlat !== undefined && index > o.hiFlat) state = "done";
      if (o.midR === r && o.midC === c) state = "swap";
      if (o.foundR === r && o.foundC === c) state = "active";
      if (o.rowPick === r) state = state === "idle" ? "active" : state;
      return { value: String(value), state, label: `#${index}` };
    })
  );
  const rowMarks = matrix.map((_, r) => ({
    index: r,
    label: `行 ${r}`,
    state: o.rowPick === r ? "active" : "idle"
  }));
  const colMarks = matrix[0].map((_, c) => ({
    index: c,
    label: `列 ${c}`,
    state: o.midC === c ? "swap" : "idle"
  }));
  const sidePanel = [];
  if (o.loFlat !== undefined) sidePanel.push({ label: "lo(一维)", value: String(o.loFlat), state: "active" });
  if (o.hiFlat !== undefined) sidePanel.push({ label: "hi(一维)", value: String(o.hiFlat), state: "active" });
  if (o.midFlat !== undefined) sidePanel.push({ label: "mid(一维)", value: String(o.midFlat), state: "swap" });
  if (o.midR !== undefined && o.midC !== undefined) {
    sidePanel.push({ label: "mid → (r,c)", value: `(${o.midR}, ${o.midC})`, state: "swap" });
    sidePanel.push({ label: "matrix[r][c]", value: String(matrix[o.midR][o.midC]), state: "swap" });
  }
  if (o.note) sidePanel.push({ label: "阶段", value: o.note, state: "idle" });
  return { type: "matrix-grid", cells, rowMarks, colMarks, sidePanel };
}

/** partition-search 载荷：左行是各行首元素，右行是当前候选行，两条分割线对应行/列二分。 */
function partitionVisual(matrix, opts) {
  const o = opts || {};
  const rows = matrix.length;
  const cols = matrix[0].length;
  const row = Math.max(0, Math.min(rows - 1, Number.isInteger(o.row) ? o.row : 0));
  const top = Math.max(0, Math.min(rows, Number.isInteger(o.top) ? o.top : 0));
  const bottom = Math.max(0, Math.min(rows, Number.isInteger(o.bottom) ? o.bottom : rows - 1));
  const lo = Math.max(0, Math.min(cols, Number.isInteger(o.lo) ? o.lo : 0));
  const hi = Math.max(0, Math.min(cols, Number.isInteger(o.hi) ? o.hi : cols - 1));
  const leftSeq = matrix.map((r, index) => {
    let state = "idle";
    if (index < top || index > bottom) state = "error";
    if (index === row) state = "active";
    if (Number.isInteger(o.rowMid) && index === o.rowMid) state = "swap";
    return { value: r[0], label: `行${index}首`, state };
  });
  const rightSeq = matrix[row].map((value, index) => {
    let state = "idle";
    if (index < lo || index > hi) state = "error";
    if (Number.isInteger(o.mid) && index === o.mid) state = "swap";
    return { value, label: `a[${row}][${index}]`, state };
  });
  return {
    type: "partition-search",
    title: `先定行 [${top}, ${bottom}]，再在行 ${row} 内二分 [${lo}, ${hi}]`,
    leftSeq,
    rightSeq,
    cutLeft: row,
    cutRight: Math.min(cols, hi + 1),
    range: { seq: "left", lo: top, hi: Math.max(top, bottom), label: `行范围 [${top}, ${bottom}]` },
    candidate: { value: matrix[row][Math.max(0, Math.min(cols - 1, Number.isInteger(o.mid) ? o.mid : 0))], label: `行${row}候选`, seq: "right", index: Math.max(0, Math.min(cols - 1, Number.isInteger(o.mid) ? o.mid : 0)), state: "active" },
    pointers: [
      { name: "top", seq: "left", index: top, color: "a" },
      { name: "bottom", seq: "left", index: Math.max(0, bottom), color: "b" },
      { name: "lo", seq: "right", index: lo, color: "a" },
      { name: "hi", seq: "right", index: Math.max(0, Math.min(cols - 1, hi)), color: "b" }
    ],
    formulaText: `行首二分定出 row=${row}，再在该行二分 [${lo}, ${hi}]；目标 target=${o.target}`
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const matrix = data.matrix;
  const target = data.target;
  const m = matrix.length;
  const n = matrix[0].length;
  const total = m * n;
  const steps = [];
  let lo = 0;
  let hi = total - 1;
  let mid = null;
  let midR = null;
  let midC = null;
  let found = false;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：${m} × ${n} 矩阵，target=${target}`,
    description: `矩阵共 ${m} 行 ${n} 列、合计 ${total} 个元素；每行升序且下一行首元素大于上一行末尾，所以按行拼接后整体也是升序的。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "m", value: String(m), changed: true },
      { name: "n", value: String(n), changed: true },
      { name: "target", value: String(target), changed: true }
    ],
    visual: matrixVisual(matrix),
    invariant: "前提：行内升序 + 行间衔接，保证矩阵按行优先展开后整体有序。"
  });

  push({
    title: `一维化：下标 0 ~ ${total - 1}，lo=0，hi=${total - 1}`,
    description: `把二维矩阵想象成一维数组，第 k 个元素位于 (r,c) = (k / ${n}, k % ${n})；这样不需要特殊数据结构，直接用标准二分即可。`,
    codeLines: { py: [3], js: [4] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "元素总数", value: String(total), changed: true }
    ],
    visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi }),
    invariant: "不变量：答案若存在，其一维下标一定在 [lo, hi] 内。"
  });

  while (lo <= hi) {
    push({
      title: `检查 lo=${lo} ≤ hi=${hi}`,
      description: `当前一维区间 [${lo}, ${hi}] 还剩 ${hi - lo + 1} 个元素，对应矩阵中的一段连续区域；区间非空就继续。`,
      codeLines: { py: [4], js: [5] },
      variables: [
        { name: "lo", value: String(lo), changed: false },
        { name: "hi", value: String(hi), changed: false },
        { name: "区间长度", value: String(hi - lo + 1), changed: true }
      ],
      visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi }),
      invariant: "不变量：区间外的元素都已确认不可能等于 target。"
    });

    mid = Math.floor((lo + hi) / 2);
    push({
      title: `mid = ⌊(${lo}+${hi})/2⌋ = ${mid}`,
      description: `中点一维下标是 ${mid}，下一步要把它换算成行列坐标，才能访问真正的矩阵元素。`,
      codeLines: { py: [5], js: [6] },
      variables: [
        { name: "mid", value: String(mid), changed: true }
      ],
      visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi, midFlat: mid }),
      invariant: `不变量：mid=${mid} 落在 [${lo}, ${hi}] 内。`
    });

    midR = Math.floor(mid / n);
    midC = mid % n;
    push({
      title: `坐标换算：(${mid} / ${n}, ${mid} % ${n}) = (${midR}, ${midC})`,
      description: `一维下标 ${mid} 对应第 ${midR} 行第 ${midC} 列：每行 ${n} 个元素，整除得行号、取余得列号；matrix[${midR}][${midC}] = ${matrix[midR][midC]}。`,
      codeLines: { py: [6], js: [8, 9] },
      variables: [
        { name: "r", value: String(midR), changed: true },
        { name: "c", value: String(midC), changed: true },
        { name: "matrix[r][c]", value: String(matrix[midR][midC]), changed: true }
      ],
      visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi, midFlat: mid, midR, midC }),
      invariant: `映射不变量：(${midR} × ${n} + ${midC}) = ${mid}，一一对应不重不漏。`,
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `一维下标 mid=${mid} 在 ${m}×${n} 矩阵中的坐标是？`,
            options: [`(${midR}, ${midC})`, `(${midC}, ${midR})`, `(0, ${mid})`],
            answerIndex: 0,
            explanation: `mid / ${n} = ${midR} 是行号，mid % ${n} = ${midC} 是列号。`
          }
    });
    quizPlaced = true;

    push({
      title: `比较 matrix[${midR}][${midC}] = ${matrix[midR][midC]} 与 target=${target}`,
      description:
        matrix[midR][midC] === target
          ? `相等：第 ${midR} 行第 ${midC} 列正是 ${target}，可以立即返回 true。`
          : matrix[midR][midC] < target
            ? `${matrix[midR][midC]} < ${target}：下标 ${mid} 及其左侧都太小，答案只能更靠右。`
            : `${matrix[midR][midC]} > ${target}：下标 ${mid} 及其右侧都太大，答案只能更靠左。`,
      codeLines: { py: [7, 9], js: [10, 13] },
      variables: [
        { name: "matrix[r][c]", value: String(matrix[midR][midC]), changed: true },
        { name: "target", value: String(target), changed: false }
      ],
      visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi, midFlat: mid, midR, midC }),
      invariant: `不变量：比较后至少一半一维区间可以被排除。`
    });

    if (matrix[midR][midC] === target) {
      push({
        title: `命中：返回 true`,
        description: `matrix[${midR}][${midC}] = ${target}，在第 ${mid} 个一维位置命中；不必再继续搜索，直接返回 true。`,
        codeLines: { py: [8], js: [11] },
        variables: [
          { name: "命中坐标", value: `(${midR}, ${midC})`, changed: true }
        ],
        visual: matrixVisual(matrix, { foundR: midR, foundC: midC, midFlat: mid, midR, midC }),
        invariant: "终止：找到目标，答案确定为 true。"
      });
      found = true;
      break;
    }

    if (matrix[midR][midC] < target) {
      push({
        title: `lo = ${mid} + 1 = ${mid + 1}`,
        description: `matrix[${midR}][${midC}]=${matrix[midR][midC]} 小于 ${target}，一维下标 0~${mid} 都不可能是答案；lo 从 ${lo} 移到 ${mid + 1}。`,
        codeLines: { py: [10], js: [14] },
        variables: [
          { name: "lo", value: `${lo} → ${mid + 1}`, changed: true },
          { name: "hi", value: String(hi), changed: false }
        ],
        visual: matrixVisual(matrix, { loFlat: mid + 1, hiFlat: hi, midFlat: mid, midR, midC }),
        invariant: "不变量：新的 lo 左侧全部小于 target。"
      });
      lo = mid + 1;
    } else {
      push({
        title: `hi = ${mid} - 1 = ${mid - 1}`,
        description: `matrix[${midR}][${midC}]=${matrix[midR][midC]} 大于 ${target}，一维下标 ${mid}~${total - 1} 都太大；hi 从 ${hi} 移到 ${mid - 1}。`,
        codeLines: { py: [12], js: [16] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: `${hi} → ${mid - 1}`, changed: true }
        ],
        visual: matrixVisual(matrix, { loFlat: lo, hiFlat: mid - 1, midFlat: mid, midR, midC }),
        invariant: "不变量：新的 hi 右侧全部大于 target。"
      });
      hi = mid - 1;
    }
  }

  push({
    title: found
      ? `命中总结：找到 ${target}，提前结束`
      : `循环结束：lo=${lo} > hi=${hi}，返回 false`,
    description: found
      ? `在第 ${mid} 个一维位置命中 ${target}，总共只用了 ${steps.length} 帧；提前结束不会影响正确性，因为一旦相等就没有继续搜索的必要。`
      : `区间为空仍未命中，说明 ${target} 不在矩阵的 ${total} 个元素中；lo 恰好停在它应插入的位置 ${lo}。`,
    codeLines: found ? { py: [7, 8], js: [10, 11] } : { py: [4, 13], js: [5, 19] },
    variables: [
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
      { name: "结果", value: found ? "true" : "false", changed: true }
    ],
    visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi, foundR: found ? midR : undefined, foundC: found ? midC : undefined }),
    invariant: found ? "终止：命中即返回 true。" : "终止：区间为空且没有命中，答案确定为 false。"
  });

  push({
    title: "为什么不需要先找行",
    description: `因为矩阵整体有序，一维化后就是普通二分；行号只在访问元素时用一次除法 ${n} 得到，不需要额外的行搜索，总比较次数是 O(log(${m}×${n}))。`,
    codeLines: { py: [6], js: [8, 9] },
    variables: [
      { name: "时间", value: `O(log ${total})`, changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "总结：二维只是坐标包装，搜索本质仍是一维二分。"
  });

  push({
    title: "逐值验证",
    description: `以 target=${target} 为例：若命中，则 matrix[${midR}][${midC}] 恰好等于 ${target}；若未命中，则区间空时 lo=${lo}、hi=${hi}，且 lo 左侧都小于 ${target}、右侧都大于 ${target}，没有漏网元素。`,
    codeLines: { py: [7, 10, 12], js: [10, 14, 16] },
    variables: [
      { name: "target", value: String(target), changed: false },
      { name: "命中值", value: found ? String(matrix[midR][midC]) : "无", changed: true }
    ],
    visual: matrixVisual(matrix, { loFlat: lo, hiFlat: hi }),
    invariant: "验证：命中则相等，未命中则分界成立。"
  });

  push({
    title: "与两次二分对比",
    description: `两次二分是 O(log m + log n)，本例 m=${m}、n=${n}，两者同阶；一维化写法的 while 只有一份，边界只维护 lo 与 hi，写错的概率更低。`,
    codeLines: { py: [3, 4], js: [4, 5] },
    variables: [
      { name: "一次二分", value: `O(log ${total})`, changed: false },
      { name: "两次二分", value: "O(log m + log n)", changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "对比：复杂度同阶，代码复杂度一次二分更低。"
  });

  push({
    title: "边界清单",
    description: `1×1 矩阵（m=1、n=1）、target 小于最小值、target 大于最大值、target 落在两个元素之间，都由同一套 lo/hi 处理；不需要为每种情况写 if。`,
    codeLines: { py: [4], js: [5] },
    variables: [
      { name: "m", value: String(m), changed: false },
      { name: "n", value: String(n), changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "边界统一：空区间即答案。"
  });

  push({
    title: "常见错误提醒",
    description: `最容易错的是把 (r,c) 写成 (mid%n, mid/n)：那会访问转置位置，比较结果完全错误；其次是 hi 初始化为 m*n 而不是 m*n-1，导致访问越界。`,
    codeLines: { py: [5, 6], js: [6, 8, 9] },
    variables: [
      { name: "正确映射", value: "(mid/n, mid%n)", changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "提醒：先整除再取余，hi 从 mn-1 开始。"
  });

  push({
    title: "复杂度回顾",
    description: `${total} 个元素，每次比较淘汰一半，最多 ⌈log2(${total}+1)⌉ 轮；时间 O(log(mn))，空间 O(1)，只用了 lo、hi、mid 与行列换算。`,
    codeLines: { py: [5, 6], js: [6, 8, 9] },
    variables: [
      { name: "时间", value: "O(log(mn))", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "最好/最坏都是对数级，不随矩阵展开而线性增长。"
  });

  push({
    title: "一句话总结",
    description: `矩阵整体有序 ⇒ 按行展开是一维升序数组 ⇒ 用 mid 除以列数、对列数取余换回坐标 ⇒ 标准二分，时间 O(log(mn))、空间 O(1)。`,
    codeLines: { py: [2, 3], js: [3, 4, 5] },
    variables: [
      { name: "结论", value: "一维化二分", changed: false }
    ],
    visual: matrixVisual(matrix),
    invariant: "总结：识别整体有序，是把二维问题降成一维的关键。"
  });

  return steps;
}

/* ------------------------------ 对照：两次二分 ------------------------------ */

function contrastGenerateSteps(data) {
  const matrix = data.matrix;
  const target = data.target;
  const m = matrix.length;
  const n = matrix[0].length;
  const steps = [];
  let top = 0;
  let bottom = m - 1;
  let row = 0;
  let rowMid = null;
  let lo = 0;
  let hi = n - 1;
  let mid = null;
  let quizPlaced = false;
  let found = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `两次二分初始化：先定行，再定列`,
    description: `${m} 行 ${n} 列；第一阶段在“每行首元素”上二分，找最后一行满足首元素 ≤ ${target} 的行；第二阶段只在这一行内二分。`,
    codeLines: { py: [2, 3], js: [2, 3, 4] },
    variables: [
      { name: "top", value: String(top), changed: true },
      { name: "bottom", value: String(bottom), changed: true }
    ],
    visual: partitionVisual(matrix, { row, top, bottom, lo, hi, target }),
    invariant: "不变量：行范围 [top, bottom] 内还可能存在目标行。"
  });

  while (top <= bottom) {
    rowMid = Math.floor((top + bottom) / 2);
    push({
      title: `行二分：rowMid = ⌊(${top}+${bottom})/2⌋ = ${rowMid}`,
      description: `取中间行 ${rowMid}，它的首元素是 ${matrix[rowMid][0]}；拿它与 ${target} 比较，决定目标行在上半还是下半。`,
      codeLines: { py: [5], js: [7] },
      variables: [
        { name: "rowMid", value: String(rowMid), changed: true },
        { name: "首元素", value: String(matrix[rowMid][0]), changed: true }
      ],
      visual: partitionVisual(matrix, { row: rowMid, top, bottom, lo, hi, rowMid, target }),
      invariant: `不变量：目标行若存在，一定在 [${top}, ${bottom}] 内。`
    });

    push({
      title: `比较 matrix[${rowMid}][0] = ${matrix[rowMid][0]} 与 target=${target}`,
      description:
        matrix[rowMid][0] <= target
          ? `${matrix[rowMid][0]} ≤ ${target}：目标行至少是 ${rowMid}，可能更靠下，top 上移。`
          : `${matrix[rowMid][0]} > ${target}：目标行一定在 ${rowMid} 上方，bottom 下移。`,
      codeLines: { py: [6], js: [8] },
      variables: [
        { name: "matrix[rowMid][0]", value: String(matrix[rowMid][0]), changed: true },
        { name: "target", value: String(target), changed: false }
      ],
      visual: partitionVisual(matrix, { row: rowMid, top, bottom, lo, hi, rowMid, target }),
      invariant: "不变量：比较后行范围至少缩小一半。"
    });

    if (matrix[rowMid][0] <= target) {
      push({
        title: `top = ${rowMid} + 1 = ${rowMid + 1}`,
        description: `首元素不大于 ${target}，行 ${rowMid} 仍可能是目标行，所以先记录 bottom 候选，再把 top 推到 ${rowMid + 1}。`,
        codeLines: { py: [7], js: [9] },
        variables: [
          { name: "top", value: `${top} → ${rowMid + 1}`, changed: true }
        ],
        visual: partitionVisual(matrix, { row: rowMid, top: rowMid + 1, bottom, lo, hi, rowMid, target }),
        invariant: "不变量：top 上方的行首都 ≤ target。"
      });
      top = rowMid + 1;
    } else {
      push({
        title: `bottom = ${rowMid} - 1 = ${rowMid - 1}`,
        description: `首元素大于 ${target}，目标不可能在行 ${rowMid} 或更下方；bottom 收到 ${rowMid - 1}。`,
        codeLines: { py: [9], js: [11] },
        variables: [
          { name: "bottom", value: `${bottom} → ${rowMid - 1}`, changed: true }
        ],
        visual: partitionVisual(matrix, { row: rowMid, top, bottom: rowMid - 1, lo, hi, rowMid, target }),
        invariant: "不变量：bottom 下方的行首都 > target。"
      });
      bottom = rowMid - 1;
    }
  }

  if (bottom < 0) {
    push({
      title: `bottom=${bottom} < 0：目标比所有行首都小，返回 false`,
      description: `连第 0 行的首元素都大于 ${target}，矩阵中不可能存在目标；第二阶段无需进行。`,
      codeLines: { py: [10, 11], js: [14, 15] },
      variables: [
        { name: "bottom", value: String(bottom), changed: true }
      ],
      visual: partitionVisual(matrix, { row: 0, top, bottom: 0, lo, hi, target }),
      invariant: "终止：目标小于矩阵最小值。"
    });
  } else {
    row = bottom;
    push({
      title: `锁定行 row = bottom = ${row}`,
      description: `循环结束时 bottom 指向最后一行首元素 ≤ ${target} 的行；${target} 若存在，只可能在行 ${row}，因为下一行首元素已经大于它。`,
      codeLines: { py: [12], js: [19] },
      variables: [
        { name: "row", value: String(row), changed: true },
        { name: "matrix[row]", value: `[${matrix[row].join(", ")}]`, changed: true }
      ],
      visual: partitionVisual(matrix, { row, top, bottom, lo, hi, target }),
      invariant: `不变量：目标行唯一确定为 ${row}。`
    });

    while (lo <= hi) {
      mid = Math.floor((lo + hi) / 2);
      push({
        title: `行内二分：mid = ⌊(${lo}+${hi})/2⌋ = ${mid}`,
        description: `在行 ${row} 的 [${lo}, ${hi}] 中取中点 ${mid}，matrix[${row}][${mid}] = ${matrix[row][mid]}。`,
        codeLines: { py: [14], js: [20, 21] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: String(hi), changed: false },
          { name: "mid", value: String(mid), changed: true }
        ],
        visual: partitionVisual(matrix, { row, top, bottom, lo, hi, mid, target }),
        invariant: "不变量：目标若在本行，一定在 [lo, hi] 内。",
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `两次二分第一阶段结束后，为什么只需要检查 row=${row} 这一行？`,
              options: ["下一行首元素已大于 target，后面的行不可能有目标", "因为 row 是随机的", "因为矩阵只有一行"],
              answerIndex: 0,
              explanation: "bottom 是最后一行首元素 ≤ target 的行，下一行最小值都更大，目标不可能出现在后面。"
            }
      });
      quizPlaced = true;

      push({
        title: `比较 matrix[${row}][${mid}] = ${matrix[row][mid]} 与 target=${target}`,
        description:
          matrix[row][mid] === target
            ? `相等：第 ${row} 行第 ${mid} 列命中 ${target}，返回 true。`
            : matrix[row][mid] < target
              ? `${matrix[row][mid]} < ${target}：本行中点太小，lo 右移。`
              : `${matrix[row][mid]} > ${target}：本行中点太大，hi 左移。`,
        codeLines: { py: [15, 17], js: [22, 25] },
        variables: [
          { name: "matrix[row][mid]", value: String(matrix[row][mid]), changed: true },
          { name: "target", value: String(target), changed: false }
        ],
        visual: partitionVisual(matrix, { row, top, bottom, lo, hi, mid, target }),
        invariant: "不变量：行内区间每次减半。"
      });

      if (matrix[row][mid] === target) {
        found = true;
        push({
          title: `命中：返回 true`,
          description: `matrix[${row}][${mid}] = ${target}，两次二分在第一阶段锁定行、第二阶段锁定列，总共仍是 O(log m + log n)。`,
          codeLines: { py: [16], js: [23] },
          variables: [
            { name: "结果", value: "true", changed: true }
          ],
          visual: partitionVisual(matrix, { row, top, bottom, lo: mid, hi: mid, mid, target }),
          invariant: "终止：找到目标。"
        });
        break;
      }
      if (matrix[row][mid] < target) {
        push({
          title: `lo = ${mid} + 1 = ${mid + 1}`,
          description: `matrix[${row}][${mid}]=${matrix[row][mid]} 小于 ${target}，下标 0~${mid} 都不可能是答案。`,
          codeLines: { py: [18], js: [26] },
          variables: [
            { name: "lo", value: `${lo} → ${mid + 1}`, changed: true }
          ],
          visual: partitionVisual(matrix, { row, top, bottom, lo: mid + 1, hi, mid, target }),
          invariant: "不变量：lo 左侧全部小于 target。"
        });
        lo = mid + 1;
      } else {
        push({
          title: `hi = ${mid} - 1 = ${mid - 1}`,
          description: `matrix[${row}][${mid}]=${matrix[row][mid]} 大于 ${target}，下标 ${mid}~${hi} 都太大。`,
          codeLines: { py: [20], js: [28] },
          variables: [
            { name: "hi", value: `${hi} → ${mid - 1}`, changed: true }
          ],
          visual: partitionVisual(matrix, { row, top, bottom, lo, hi: mid - 1, mid, target }),
          invariant: "不变量：hi 右侧全部大于 target。"
        });
        hi = mid - 1;
      }
    }
  }

  push({
    title: found ? "两次二分完成：true" : "两次二分完成：false",
    description: found
      ? `目标 ${target} 在行 ${row} 内被找到；两个阶段各自最多 log 级，合计 O(log m + log n)，与一维化二分同阶。`
      : `行 ${row} 内也没有 ${target}，两阶段都未命中；返回 false。注意行锁定只保证“可能”，最终仍需行内二分确认。`,
    codeLines: { py: [21], js: [31] },
    variables: [
      { name: "结果", value: found ? "true" : "false", changed: true }
    ],
    visual: partitionVisual(matrix, { row, top, bottom, lo, hi, mid, target }),
    invariant: "终止：行与列都确定，答案唯一。"
  });

  push({
    title: "复杂度回顾",
    description: `行二分 O(log m)，行内二分 O(log n)，合计 O(log m + log n) = O(log(mn))；空间 O(1)。与一维化写法复杂度相同，但多了“先定位行”的直观性。`,
    codeLines: { py: [5], js: [7] },
    variables: [
      { name: "时间", value: "O(log m + log n)", changed: false },
      { name: "空间", value: "O(1)", changed: false }
    ],
    visual: partitionVisual(matrix, { row, top, bottom, lo, hi, target }),
    invariant: "两种二分殊途同归，复杂度同阶。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0074",
  number: 74,
  order: 64,
  title: "搜索二维矩阵",
  difficulty: "中等",
  categoryId: "binary-search",
  estimatedTime: "30~50 分钟",
  signals: ["二维有序", "一维化下标", "两次二分", "一次二分"],
  tags: ["二分查找", "矩阵", "坐标映射"],
  relatedTopicIds: ["07-binary-search"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["partition-search"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0074",
  hrefHot: "problem.html?id=lc0074",
  dataFile: "hot100/data/lc0074.js",
  oneLiner: "矩阵整体有序就把它当一维数组：mid 除以列数得行、取余得列，一次二分解决。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个 m 行 n 列的整数矩阵 matrix 和一个目标值 target，矩阵的每一行从左到右升序，且下一行的第一个数大于上一行的最后一个数。请判断 target 是否出现在矩阵中，返回 true 或 false。</p><p>因为行内有序且行间衔接，整个矩阵按行展开后就是一个升序数组；所以可以把它当成一维数组做二分，访问元素时再用 mid 除以 n、对 n 取余换回行列坐标。</p>",
    examples: [
      {
        input: "1,3,5,7;10,11,16,20;23,30,34,50 | 3",
        output: "true",
        explanation: "3 位于第 0 行第 1 列，一维下标 1。"
      },
      {
        input: "1,3,5,7;10,11,16,20;23,30,34,50 | 13",
        output: "false",
        explanation: "13 不在矩阵中；二分最终区间为空，返回 false。"
      },
      {
        input: "1 | 1",
        output: "true",
        explanation: "1×1 矩阵只有一个元素，mid=0 时直接命中。"
      }
    ],
    constraints: [
      "1 ≤ m, n ≤ 8（教学演示上限）：矩阵越小帧数越少，但二分轮数始终是对数级。",
      "每行升序、下一行首元素大于上一行末尾：这两个性质合起来保证按行展开整体有序。",
      "元素与 target 为整数：只做大小比较，不涉及浮点误差。",
      "要求 O(log(mn))：逐行扫描是 O(mn)，在矩阵很大时无法接受。"
    ],
    terms: [
      "一维化：把 matrix[r][c] 映射为下标 r*n+c。",
      "坐标换算：r = mid / n，c = mid % n。",
      "整体有序：按行优先展开后单调不减。",
      "两次二分：先按行首定行，再在行内定列。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“二维矩阵 + 整体有序 + 查找”先想二分；不要被二维外形吓到，关键是元素之间存在全序。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>一维下标区间 [lo, hi] 之外的矩阵元素都已经排除；mid 换算成 (r,c) 后比较，再按结果收缩。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要额外结构，只要 lo、hi、mid 与一次除法和取余；也可以用两次二分先定行再定列。</p>"
  ],

  analogyHtml:
    "<p>生活类比：一本按页码顺序装订的书，每一页从左到右有序，下一页的第一个字都比上一页最后字大。你要找一个词，不必逐页翻，而是把整本书看成一长串字符，直接翻到中间那一页的中间位置。</p><ul><li>中间位置的页码 = 总下标 / 每页字符数。</li><li>页内偏移 = 总下标 % 每页字符数。</li></ul><p>配合第 1 张交互图观察 mid 如何换算成行列坐标。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 逐行扫描</div><div class=\"compare-body\"><ul><li>外层遍历行，内层遍历列，等于看完全部 m×n 个元素。</li><li>时间 O(mn)，没有利用任何有序性。</li><li>代码简单，但在大矩阵上很慢。</li></ul><div class=\"compare-highlight\">冗余来源：每个元素都被检查，而有序性允许一次排除一半。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 一维化二分</div><div class=\"compare-body\"><ul><li>把矩阵当成长度 m×n 的升序数组。</li><li>每次比较 matrix[mid/n][mid%n]，淘汰一半。</li><li>时间 O(log(mn))，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：整体有序等价于一维升序，标准二分直接适用。</div></div></div>",

  insightHtml:
    "<p>状态定义：一维区间 [lo, hi] 是答案可能存在的下标范围。转移：mid=⌊(lo+hi)/2⌋，r=mid/n，c=mid%n；若 matrix[r][c] &lt; target 则 lo=mid+1，若大于则 hi=mid-1，相等直接返回 true。</p><p>为什么映射成立：行优先展开时第 r 行占据 [r*n, (r+1)*n)，所以 mid/n 唯一确定行、mid%n 唯一确定列，两者合起来不重不漏。</p>",

  proofHtml:
    "<p>初始化：lo=0、hi=mn-1，整个矩阵都在区间内。</p><p>保持：矩阵按行展开升序，所以若 matrix[r][c] &lt; target，mid 及其左边都更小，lo=mid+1 安全；若大于 target，mid 及其右边都更大，hi=mid-1 安全。两种更新都不会丢掉可能的答案。</p><p>终止：区间为空时没有剩余元素，若期间从未命中则 target 不存在；若命中则已返回 true。每轮区间严格变小，循环必然结束。</p>",

  walkthroughHtml:
    "<ol><li>matrix=[[1,3,5,7],[10,11,16,20],[23,30,34,50]]，target=3，共 12 个元素。</li><li>lo=0、hi=11，mid=5 → (1,1)，值 11 &gt; 3，hi=4。</li><li>mid=2 → (0,2)，值 5 &gt; 3，hi=1。</li><li>mid=0 → (0,0)，值 1 &lt; 3，lo=1。</li><li>mid=1 → (0,1)，值 3 命中，返回 true。</li><li>若 target=13：mid=5(11)&lt;13 → lo=6；mid=9(30)&gt;13 → hi=8；mid=7(20)&gt;13 → hi=6；mid=6(23)&gt;13 → hi=5；lo=6&gt;hi=5，返回 false。</li><li>1×1 矩阵 target=1：mid=0 → (0,0)，直接命中。</li></ol>",

  complexity: {
    time: "O(log(mn))",
    space: "O(1)",
    best: "O(1)：第一个 mid 就命中",
    worst: "O(log(mn))：区间减半到空",
    amortized: "不适用：没有均摊结构",
    reason: "每次比较把一维区间减半，共 log(mn) 轮；只用 lo、hi、mid 与行列临时变量。",
    prerequisites: ["矩阵整体有序", "一维下标与二维坐标互转"],
    signals: ["二维有序", "坐标映射", "二分查找"]
  },

  figures: [
    {
      id: "fig-74-mapping",
      title: "一维下标映射：mid 如何变成 (r, c)",
      instruction: "切换视角查看坐标换算与有序性来源，点击热点理解 mid/n 与 mid%n。",
      caption: "以 3×4 矩阵为例：一维下标 5 → (1,1)，值为 11。",
      svgModes: [
        {
          id: "mapping",
          label: "坐标换算视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="一维下标映射">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">3×4 矩阵：一维下标 = r × 4 + c</text>
<g>
<rect x="70" y="70" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="115" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">1 · #0</text>
<rect x="170" y="70" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="215" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">3 · #1</text>
<rect x="270" y="70" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="315" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">5 · #2</text>
<rect x="370" y="70" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="415" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">7 · #3</text>
<rect x="70" y="126" width="90" height="44" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="115" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">10 · #4</text>
<rect x="170" y="126" width="90" height="44" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="215" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">11 · #5</text>
<rect x="270" y="126" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="315" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">16 · #6</text>
<rect x="370" y="126" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="415" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">20 · #7</text>
</g>
<g class="diagram-hotspot" data-hotspot="div" tabindex="0" role="button">
<rect x="40" y="196" width="330" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="220" text-anchor="middle" font-size="12" fill="var(--text-primary)">行号 r = mid / n = 5 / 4 = 1</text>
<text x="205" y="242" text-anchor="middle" font-size="10" fill="var(--text-secondary)">整除：数出前面有几整行</text>
</g>
<g class="diagram-hotspot" data-hotspot="mod" tabindex="0" role="button">
<rect x="390" y="196" width="330" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="220" text-anchor="middle" font-size="12" fill="var(--text-primary)">列号 c = mid % n = 5 % 4 = 1</text>
<text x="555" y="242" text-anchor="middle" font-size="10" fill="var(--text-secondary)">取余：行内第几个元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="roundtrip" tabindex="0" role="button">
<rect x="40" y="272" width="330" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="296" text-anchor="middle" font-size="12" fill="var(--text-primary)">回代验证：1 × 4 + 1 = 5</text>
<text x="205" y="318" text-anchor="middle" font-size="10" fill="var(--text-secondary)">映射与逆映射一一对应</text>
</g>
<g class="diagram-hotspot" data-hotspot="bounds" tabindex="0" role="button">
<rect x="390" y="272" width="330" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="555" y="296" text-anchor="middle" font-size="12" fill="var(--text-primary)">合法范围：0 ≤ mid ≤ 11</text>
<text x="555" y="318" text-anchor="middle" font-size="10" fill="var(--text-secondary)">r ∈ [0,2]，c ∈ [0,3] 自动成立</text>
</g>
</svg>`,
          hotspots: [
            { id: "div", title: "整除得行号", detail: "每行恰好 n=4 个元素，所以 mid=5 前面有 1 整行，r=5/4=1；即使 mid 落在行边界（例如 8），整除也能得到正确的下一行行号，不会多算。", relatedFrame: "trace" },
            { id: "mod", title: "取余得列号", detail: "c=5%4=1 表示去掉整行后还剩 1 个，即第 1 列；行号与列号合起来唯一确定元素，不会重复或遗漏，这正是行优先存储的定义。", relatedFrame: "trace" },
            { id: "roundtrip", title: "映射可逆", detail: "r*n+c = 1*4+1 = 5 能还原原下标，说明除法与取余是一对互逆操作；二分中的任何 mid 都可以安全换算，再通过同一个公式验证。", relatedFrame: "trace" },
            { id: "bounds", title: "范围自动合法", detail: "mid 在 [0, mn-1] 内时，r 必然在 [0, m-1]、c 必然在 [0, n-1]，不会出现越界访问；这也是该映射比手写行列循环更安全的原因，边界完全由下标范围保证。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "sorted",
          label: "整体有序的来源",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="整体有序的来源">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">两个条件合起来 = 按行展开整体升序</text>
<g class="diagram-hotspot" data-hotspot="row-sorted" tabindex="0" role="button">
<rect x="40" y="70" width="330" height="90" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">条件一：每行升序</text>
<text x="205" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">行内不会出现逆序对</text>
<text x="205" y="142" text-anchor="middle" font-size="10" fill="var(--text-secondary)">保证同一行内可以二分</text>
</g>
<g class="diagram-hotspot" data-hotspot="row-gap" tabindex="0" role="button">
<rect x="390" y="70" width="330" height="90" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">条件二：行间衔接</text>
<text x="555" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下一行首 &gt; 上一行尾</text>
<text x="555" y="142" text-anchor="middle" font-size="10" fill="var(--text-secondary)">行与行之间也没有断点</text>
</g>
<g class="diagram-hotspot" data-hotspot="global-order" tabindex="0" role="button">
<rect x="40" y="186" width="680" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="210" text-anchor="middle" font-size="12" fill="var(--text-primary)">所以任意 i &lt; j 都有 flat[i] ≤ flat[j]</text>
<text x="380" y="232" text-anchor="middle" font-size="10" fill="var(--text-secondary)">一维二分的一切前提都成立，不需要额外的行搜索</text>
</g>
<g class="diagram-hotspot" data-hotspot="only-rows" tabindex="0" role="button">
<rect x="40" y="266" width="680" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="12" fill="var(--text-primary)">反例：只满足行内升序，行间无衔接</text>
<text x="380" y="312" text-anchor="middle" font-size="10" fill="var(--text-secondary)">[[1,5],[2,3]] 展开为 1,5,2,3，整体不有序，一维二分失效</text>
</g>
</svg>`,
          hotspots: [
            { id: "row-sorted", title: "行内升序", detail: "每一行从左到右不减，保证同一行内可以用普通二分；但仅有这一条还不够，因为行与行之间可能突然变小。", relatedFrame: "trace" },
            { id: "row-gap", title: "行间衔接", detail: "下一行第一个数大于上一行最后一个数，行与行之间没有“断崖”；它与行内升序一起，保证展开后任意前一个元素都不大于后一个。", relatedFrame: "trace" },
            { id: "global-order", title: "整体有序", detail: "两个条件合并后，按行优先展开得到完整升序数组，所以一维二分的正确性直接继承自普通二分，不需要任何矩阵特判。", relatedFrame: "trace" },
            { id: "only-rows", title: "反例警示", detail: "[[1,5],[2,3]] 每行都升序，但 5 大于下一行的 2，展开为 1,5,2,3 并不有序；此时一维二分可能漏掉 2，必须先补上行间条件才能使用。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "逐行扫描 O(mn)",
        afterLabel: "一维二分 O(log mn)",
        sliderLabel: "对比滑杆：拖动查看两种查找覆盖的元素数量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"逐行扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">逐行扫描：最多检查 m×n 个元素</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">3×4 矩阵最坏要看 12 个格子</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(mn)，有序性被浪费</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"一维二分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">一维二分：最多 ⌈log2(13)⌉ = 4 次比较</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">每次 mid 换算成 (r,c) 后淘汰一半</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">时间 O(log(mn))</text></svg>"
      }
    },
    {
      id: "fig-74-two-ways",
      title: "一次二分 vs 两次二分",
      instruction: "切换视角比较两种写法：一次二分把矩阵当一维数组，两次二分先定行再定列。",
      caption: "同一矩阵 target=3：一次二分 4 次比较命中；两次二分先锁行 0，再在行内命中。",
      svgModes: [
        {
          id: "once",
          label: "一次二分：一维化",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="一次二分">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">一次二分：lo=0，hi=11，每轮砍一半</text>
<g class="diagram-hotspot" data-hotspot="one-range" tabindex="0" role="button">
<rect x="40" y="70" width="680" height="54" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="92" text-anchor="middle" font-size="12" fill="var(--text-primary)">区间是一维下标 [lo, hi]</text>
<text x="380" y="112" text-anchor="middle" font-size="10" fill="var(--text-secondary)">不需要知道行边界，行列只在访问时换算</text>
</g>
<g class="diagram-hotspot" data-hotspot="one-mid" tabindex="0" role="button">
<rect x="40" y="138" width="330" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="12" fill="var(--text-primary)">mid = (lo+hi)//2</text>
<text x="205" y="184" text-anchor="middle" font-size="10" fill="var(--text-secondary)">r = mid/n，c = mid%n</text>
</g>
<g class="diagram-hotspot" data-hotspot="one-cmp" tabindex="0" role="button">
<rect x="390" y="138" width="330" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="12" fill="var(--text-primary)">比较 matrix[r][c] 与 target</text>
<text x="555" y="184" text-anchor="middle" font-size="10" fill="var(--text-secondary)">小则 lo=mid+1，大则 hi=mid-1</text>
</g>
<g class="diagram-hotspot" data-hotspot="one-cost" tabindex="0" role="button">
<rect x="40" y="216" width="680" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="242" text-anchor="middle" font-size="12" fill="var(--text-primary)">时间 O(log(mn))，空间 O(1)</text>
<text x="380" y="264" text-anchor="middle" font-size="10" fill="var(--text-secondary)">代码最短：一个 while + 一次除法一次取余</text>
<text x="380" y="282" text-anchor="middle" font-size="10" fill="var(--text-secondary)">推荐在面试中首答这种写法</text>
</g>
</svg>`,
          hotspots: [
            { id: "one-range", title: "单一区间", detail: "只维护一个一维区间，不需要分别记录行范围和列范围；行边界信息被编码进下标本身，逻辑更少、更不容易写错。", relatedFrame: "trace" },
            { id: "one-mid", title: "mid 换算", detail: "每次循环只多做一次整除和一次取余，代价是常数级；与两次二分相比，它把“找行”的 log m 次比较也纳入了同一个二分。", relatedFrame: "trace" },
            { id: "one-cmp", title: "统一比较", detail: "无论目标在哪个位置，都比较同一个 matrix[r][c]；不需要先判断目标属于哪一行，因此边界条件（目标在矩阵外）也自然由区间为空处理。", relatedFrame: "trace" },
            { id: "one-cost", title: "复杂度", detail: "共 mn 个元素，每轮减半，时间 O(log(mn))；只用了 lo、hi、mid、r、c 五个整数，空间 O(1)，是这道题最推荐、也最容易写对的写法，面试时可以优先给出它。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "twice",
          label: "两次二分：先行后列",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两次二分">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">两次二分：先锁定行，再在该行内二分</text>
<g class="diagram-hotspot" data-hotspot="row-phase" tabindex="0" role="button">
<rect x="40" y="70" width="330" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">阶段一：行首二分</text>
<text x="205" y="118" text-anchor="middle" font-size="10" fill="var(--text-secondary)">找最后一行首元素 ≤ target</text>
<text x="205" y="136" text-anchor="middle" font-size="10" fill="var(--text-secondary)">时间 O(log m)</text>
</g>
<g class="diagram-hotspot" data-hotspot="row-lock" tabindex="0" role="button">
<rect x="390" y="70" width="330" height="76" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">锁定 row = bottom</text>
<text x="555" y="118" text-anchor="middle" font-size="10" fill="var(--text-secondary)">下一行首元素已大于 target</text>
<text x="555" y="136" text-anchor="middle" font-size="10" fill="var(--text-secondary)">所以目标只可能在这一行</text>
</g>
<g class="diagram-hotspot" data-hotspot="col-phase" tabindex="0" role="button">
<rect x="40" y="162" width="330" height="76" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="188" text-anchor="middle" font-size="12" fill="var(--text-primary)">阶段二：行内二分</text>
<text x="205" y="210" text-anchor="middle" font-size="10" fill="var(--text-secondary)">标准一维二分 [0, n-1]</text>
<text x="205" y="228" text-anchor="middle" font-size="10" fill="var(--text-secondary)">时间 O(log n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="twice-cost" tabindex="0" role="button">
<rect x="390" y="162" width="330" height="76" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="555" y="188" text-anchor="middle" font-size="12" fill="var(--text-primary)">合计 O(log m + log n)</text>
<text x="555" y="210" text-anchor="middle" font-size="10" fill="var(--text-secondary)">等于 O(log(mn))，同阶</text>
<text x="555" y="228" text-anchor="middle" font-size="10" fill="var(--text-secondary)">但代码更长、边界更多</text>
</g>
</svg>`,
          hotspots: [
            { id: "row-phase", title: "行首二分", detail: "只比较每行第一个元素，找“最后一行首元素 ≤ target”的行；因为行首随行号单调递增，这一段同样可以用二分。", relatedFrame: "contrast" },
            { id: "row-lock", title: "锁定唯一行", detail: "下一行首元素已经大于 target，而下一行所有元素都不小于它的首元素，所以目标不可能出现在后面的行，行锁定是安全的。", relatedFrame: "contrast" },
            { id: "col-phase", title: "行内二分", detail: "在锁定行内做标准二分；即使行锁定正确，也必须再比较一次确认 target 真的存在，不能因为“目标只可能在这一行”就直接返回 true。", relatedFrame: "contrast" },
            { id: "twice-cost", title: "总复杂度", detail: "两段二分相加是 O(log m + log n)，由对数性质等于 O(log(mn))；与一次二分同阶，但代码更长、边界更多，面试中通常作为第二种解法补充。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-flatten",
      title: "主解法 trace：一维化二分",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "该场景用 matrix-grid 逐帧演示一维化二分：mid 先换算成行列坐标，再比较矩阵元素并淘汰一半。与两次二分对照场景相比，它只有一个区间，边界更少，并在坐标换算时提出预测问题。",
      presets: [
        { label: "常规：3×4 矩阵找 3", value: "1,3,5,7;10,11,16,20;23,30,34,50 | 3", explanation: "常规用例，mid 最终落在 (0,1)，返回 true。" },
        { label: "边界：1×1 命中", value: "1 | 1", explanation: "边界用例，只有一个元素，mid=0 直接命中。" },
        { label: "反直觉：目标在缝隙中", value: "1,3;5,7 | 4", explanation: "反直觉用例，4 看似在范围内却不存在，最终返回 false。" }
      ],
      inputHint: {
        hint: "输入格式：分号分行、逗号分列的矩阵 | target",
        placeholder: "例如: 1,3,5;10,11,16 | 3",
        example: "1,3,5,7;10,11,16,20;23,30,34,50 | 3",
        limits: "1~8 行、1~8 列，元素与 target 为 -1000~1000 的整数；矩阵必须整体升序，非法输入返回 ok:false。"
      },
      parseInput: parseLc0074Input,
      code: {
        py: "def search_matrix(matrix, target):\n    m, n = len(matrix), len(matrix[0])\n    lo, hi = 0, m * n - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        r, c = mid // n, mid % n\n        if matrix[r][c] == target:\n            return True\n        if matrix[r][c] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return False",
        js: "function searchMatrix(matrix, target) {\n  const m = matrix.length;\n  const n = matrix[0].length;\n  let lo = 0;\n  let hi = m * n - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    const r = Math.floor(mid / n);\n    const c = mid % n;\n    if (matrix[r][c] === target) {\n      return true;\n    }\n    if (matrix[r][c] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid - 1;\n    }\n  }\n  return false;\n}"
      },
      lineNotes: {
        py: {
          "2": "行列数，n 用于坐标换算。",
          "3": "一维区间覆盖全部元素。",
          "4": "闭区间循环。",
          "5": "标准中点。",
          "6": "整除得行、取余得列。",
          "7": "命中立即返回。",
          "10": "太小，右移左端。",
          "12": "太大，左移右端。",
          "13": "区间为空仍未命中。"
        },
        js: {
          "3": "n 是每行元素个数。",
          "4": "一维左端。",
          "5": "一维右端。",
          "8": "行号用整除。",
          "9": "列号用取余。",
          "11": "命中返回 true。",
          "14": "淘汰左半。",
          "16": "淘汰右半。",
          "19": "未找到。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：一维区间 [lo, hi] 外的元素都已确认不等于 target。",
      quizPromptCount: 1,
      ariaLabel: "搜索二维矩阵动画舞台：网格单元格、行列标记与一维下标侧栏同步。"
    },
    {
      id: "scene-contrast-twice",
      title: "对照：两次二分（先行后列）",
      kind: "contrast",
      visualizerType: "partition-search",
      summary:
        "该场景用 partition-search 演示两次二分：左行是各行首元素，右行是候选行，先用行首二分锁定唯一行，再在该行内二分。它与一维化 trace 形成对照：复杂度同阶，但思路更分层，边界条件也更多。",
      presets: [
        { label: "常规：3×4 矩阵找 3", value: "1,3,5,7;10,11,16,20;23,30,34,50 | 3", explanation: "常规用例，先锁行 0，再在行内找到 3。" },
        { label: "边界：1×1 命中", value: "1 | 1", explanation: "边界用例，行与列都只有 1 个候选。" },
        { label: "反直觉：目标在缝隙中", value: "1,3;5,7 | 4", explanation: "反直觉用例，行锁定后行内仍找不到 4。" }
      ],
      inputHint: {
        hint: "输入格式：分号分行、逗号分列的矩阵 | target",
        placeholder: "例如: 1,3;5,7 | 4",
        example: "1,3;5,7 | 4",
        limits: "1~8 行、1~8 列，元素与 target 为 -1000~1000 的整数；矩阵必须整体升序，非法输入返回 ok:false。"
      },
      parseInput: parseLc0074Input,
      code: {
        py: "def search_twice(matrix, target):\n    m, n = len(matrix), len(matrix[0])\n    top, bottom = 0, m - 1\n    while top <= bottom:\n        row = (top + bottom) // 2\n        if matrix[row][0] <= target:\n            top = row + 1\n        else:\n            bottom = row - 1\n    if bottom < 0:\n        return False\n    row, lo, hi = bottom, 0, n - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if matrix[row][mid] == target:\n            return True\n        if matrix[row][mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return False",
        js: "function searchTwice(matrix, target) {\n  const m = matrix.length;\n  const n = matrix[0].length;\n  let top = 0;\n  let bottom = m - 1;\n  while (top <= bottom) {\n    const row = Math.floor((top + bottom) / 2);\n    if (matrix[row][0] <= target) {\n      top = row + 1;\n    } else {\n      bottom = row - 1;\n    }\n  }\n  if (bottom < 0) {\n    return false;\n  }\n  let lo = 0;\n  let hi = n - 1;\n  const row = bottom;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (matrix[row][mid] === target) {\n      return true;\n    }\n    if (matrix[row][mid] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid - 1;\n    }\n  }\n  return false;\n}"
      },
      lineNotes: {
        py: {
          "3": "行区间两端。",
          "5": "行中点。",
          "6": "首元素不超过目标就继续向下。",
          "9": "否则目标行在上方。",
          "10": "目标比所有行首都小。",
          "12": "锁定行并初始化列区间。",
          "14": "行内二分中点。",
          "16": "命中返回。",
          "18": "列太小。",
          "20": "列太大。",
          "21": "两阶段都未命中。"
        },
        js: {
          "5": "bottom 初值 m-1。",
          "8": "行中点。",
          "10": "向上收缩。",
          "12": "向下收缩。",
          "16": "目标小于矩阵最小值。",
          "21": "行内闭区间。",
          "23": "行内中点。",
          "24": "命中。",
          "27": "右移。",
          "29": "左移。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：行区间 [top,bottom] 内才可能存在目标行，锁定后列区间 [lo,hi] 内才可能存在目标列。",
      quizPromptCount: 1,
      ariaLabel: "两次二分动画舞台：行首序列、候选行序列与行/列分割线同步。"
    }
  ],

  pitfalls: [
    {
      title: "每一行都单独二分但没有行间条件",
      badHtml: "<p>错误做法：只利用“每行升序”，逐行二分。</p>",
      goodHtml: "<p>正确做法：确认整体有序（行内升序 + 行间衔接）后再一维化二分，或按行首二分定位行。</p>",
      badCode: "for (const row of matrix) {\n  if (binarySearch(row, target)) return true;\n}\nreturn false; // 没有利用行间有序",
      goodCode: "const k = Math.floor((lo + hi) / 2);\nconst r = Math.floor(k / n);\nconst c = k % n;\nif (matrix[r][c] === target) return true;",
      why: "逐行二分虽然也正确，但最坏 O(m log n)，并且完全没有用上“下一行更大”的信息；一维化后直接 O(log(mn))。"
    },
    {
      title: "坐标写反：matrix[mid % n][mid / n]",
      badHtml: "<p>错误做法：把行号写成 mid % n、列号写成 mid / n。</p>",
      goodHtml: "<p>正确做法：行号 = mid / n（整除），列号 = mid % n。</p>",
      badCode: "const r = mid % n;\nconst c = Math.floor(mid / n);",
      goodCode: "const r = Math.floor(mid / n);\nconst c = mid % n;",
      why: "每行有 n 个元素，整除才是“跨过几整行”；写反后访问到转置位置，比较结果完全错误。"
    },
    {
      title: "1×1 矩阵时忘记 n 的存在",
      badHtml: "<p>错误做法：对 matrix[0].length 不做校验，或把空矩阵当 1×1。</p>",
      goodHtml: "<p>正确做法：先确认 matrix[0] 存在且非空，再计算 n；1×1 时 lo=hi=0 也应正常走一轮。</p>",
      badCode: "const n = matrix[0].length; // matrix[0] 可能是 undefined",
      goodCode: "if (!matrix.length || !matrix[0].length) return false;\nconst n = matrix[0].length;",
      why: "空矩阵会让 matrix[0] 变成 undefined，读取 length 直接抛异常；边界必须先判空。"
    }
  ],

  interview: [
    {
      question: "为什么一维化二分不需要先确定目标在哪一行？",
      answer:
        "因为整体有序，行优先展开后就是一维升序数组；标准二分只依赖全序关系，访问元素时用 mid/n 和 mid%n 换算即可。行信息被编码在下标里，不需要额外搜索。",
      followUp: "如果矩阵只有行内升序、行间无序，还能一维化吗？"
    },
    {
      question: "两次二分与一次二分的复杂度一样，面试中应该选哪个？",
      answer:
        "优先一次二分：代码短、边界少、常数小。两次二分适合讲解“定位行”的直观思路，或矩阵并非整体有序、但行首与行内分别有序的变体。",
      followUp: "如果矩阵行列都升序但行间无衔接（LC 240），应该用什么策略？"
    },
    {
      question: "mid / n 与 mid % n 分别代表什么？会不会越界？",
      answer:
        "mid/n 是完整行的数量，即行号；mid%n 是行内偏移，即列号。只要 mid 在 [0, mn-1]，r 必然在 [0, m-1]、c 必然在 [0, n-1]，不会越界。",
      followUp: "如果矩阵是列优先存储，公式要怎么改？"
    }
  ],

  quiz: [
    {
      question: "3×4 矩阵中一维下标 5 对应的行列是？",
      options: ["(1, 1)", "(1, 5)", "(5, 1)"],
      answerIndex: 0,
      explanation: "5/4=1 是行，5%4=1 是列。"
    },
    {
      question: "一维化二分的前提是？",
      options: ["矩阵按行展开整体升序", "只要每行升序", "只要第一列升序"],
      answerIndex: 0,
      explanation: "行内升序加行间衔接，合起来保证整体有序。"
    },
    {
      question: "两次二分第一阶段结束后，锁定的行是？",
      options: ["最后一行首元素 ≤ target 的行", "第一行", "首元素最小的行"],
      answerIndex: 0,
      explanation: "bottom 指向最后一个首元素不超过 target 的行。"
    },
    {
      question: "一维化二分的空间复杂度是？",
      options: ["O(1)", "O(mn)", "O(m+n)"],
      answerIndex: 0,
      explanation: "只用了 lo、hi、mid 和行列临时变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0240", reason: "同样是二维矩阵搜索，但只保证行列分别升序，必须用右上角淘汰而不是一维二分。" },
    { id: "lc0035", reason: "同为 lower_bound 思想的二分，只是本题在二维坐标上做映射。" }
  ],
  relatedTopicIds: ["07-binary-search"]
};

export default PROBLEM_DATA;
