/* ==========================================================================
   lc0084.js — LeetCode Hot 100 内容模块（柱状图中最大的矩形）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   - 困难题：trace / contrast / variant 三个场景
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function fail(message) {
  return { ok: false, error: message };
}

function parseLc0084Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return fail("请输入逗号分隔的柱子高度，例如：2,1,5,6,2,3");
    }
    if (s.length > 200) {
      return fail("输入过长：最多 20 根柱子，请缩短后再试。");
    }
    const chunks = s.split(/[,，\s]+/).filter((p) => p !== "");
    if (chunks.length === 0) {
      return fail("没有识别到任何高度，请输入正整数。");
    }
    if (chunks.length > 20) {
      return fail(`柱子数量为 ${chunks.length}，超过演示上限 20，请减少。`);
    }
    for (const p of chunks) {
      if (!/^\d+$/.test(p)) {
        return fail(`高度 "${p}" 无效：请只输入正整数。`);
      }
    }
    const heights = chunks.map(Number);
    for (let i = 0; i < heights.length; i += 1) {
      if (heights[i] < 1 || heights[i] > 50) {
        return fail(`第 ${i + 1} 根柱子高度 ${heights[i]} 越界：必须在 1~50 之间。`);
      }
    }
    return { ok: true, data: { heights } };
  } catch (e) {
    return fail("输入格式有误，请按 2,1,5,6,2,3 的形式书写。");
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

function barsVisual(heights, i, stack, best, opts) {
  const o = opts || {};
  return {
    type: "array",
    mode: "bars",
    items: heights.map((h, idx) => ({
      value: h,
      label: String(idx),
      state:
        idx === i
          ? "active"
          : idx === o.popIndex
            ? "swap"
            : stack.indexOf(idx) >= 0
              ? "done"
              : "idle",
    })),
    pointers: i >= 0 && i < heights.length ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "单调栈（下标）", items: stack.map(String) },
      { title: "栈中高度", items: stack.map((idx) => `${heights[idx]}`) },
      { title: "最大面积", items: [String(best)] },
    ],
    windowRange: o.width
      ? { start: o.left + 1, end: i - 1, label: `宽 ${o.width}` }
      : undefined,
  };
}

function stackVisual(heights, i, stack, best, phase) {
  return {
    type: "stack-queue",
    inputArray: {
      items: heights.map((h, idx) => ({
        value: h,
        state: idx === i ? "active" : idx < i ? "done" : "idle",
      })),
      pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    },
    containers: [
      {
        kind: "stack",
        title: `高度递增栈（存下标）· ${phase}`,
        capacity: 6,
        items: stack.map((idx, pos) => ({
          value: idx,
          subLabel: `h=${heights[idx]}`,
          state: pos === stack.length - 1 ? "active" : "done",
        })),
      },
      {
        kind: "queue",
        title: "当前最大面积",
        items: [{ value: best, subLabel: "best", state: "swap" }],
      },
    ],
  };
}

function intervalVisual(heights, i, left, right, stack, best) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "每根柱子的有效区间 [left, right)",
        intervals: heights.map((h, idx) => ({
          start: left[idx],
          end: Math.max(left[idx], right[idx] - 1),
          label: `${idx}号 h=${h} 宽${Math.max(0, right[idx] - left[idx])}`,
          state: idx === i ? "active" : stack.indexOf(idx) >= 0 ? "swap" : right[idx] < heights.length ? "done" : "idle",
        })),
      },
    ],
    sweepLine: i,
    pointers: [{ pos: i, label: `i=${i}`, name: "i", color: "a" }],
    axisLabel: `best=${best} · 弹出时确定右边界，栈中左邻居确定左边界`,
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const heights = data.heights;
  const n = heights.length;
  const hs = heights.concat([0]);
  const steps = [];
  const stack = [];
  let best = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：末尾补 0 哨兵",
    description: `柱子高度 [${heights.join(", ")}]，共 ${n} 根。在末尾补一个高度 0 的哨兵，得到 [${hs.join(", ")}]；栈为空，最大面积 best = 0。哨兵保证所有柱子最终都会弹出。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "heights", value: `[${heights.join(", ")}]`, changed: true },
      { name: "stack", value: "[]", changed: true },
      { name: "best", value: "0", changed: true },
    ],
    visual: barsVisual(heights, -1, stack, best),
    invariant: "不变量：栈中下标递增，对应高度严格递增。",
  });

  for (let i = 0; i < hs.length; i += 1) {
    const h = hs[i];
    const isSentinel = i === n;
    push({
      title: isSentinel ? "i=哨兵：高度 0" : `i=${i}，高度 ${h}`,
      description: isSentinel
        ? `i=${n} 是哨兵，高度 0：它比栈中所有高度都小，所以栈中剩余柱子会全部弹出并结算。`
        : `右指针来到 i=${i}，当前柱子高度 h=${h}；只要栈顶高度大于 h，就说明栈顶柱子的右边界就是 i。`,
      codeLines: { py: [5], js: [5, 6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "h", value: String(h), changed: true },
        { name: "栈深", value: String(stack.length), changed: false },
      ],
      visual: barsVisual(heights, i, stack, best),
    });

    while (stack.length > 0 && hs[stack[stack.length - 1]] > h) {
      const j = stack.pop();
      const left = stack.length > 0 ? stack[stack.length - 1] : -1;
      const width = i - left - 1;
      const area = hs[j] * width;
      const before = best;
      best = Math.max(best, area);
      push({
        title: `弹出 ${j} 号：高 ${hs[j]} × 宽 ${width} = ${area}`,
        description: `栈顶下标 ${j} 的高度 ${hs[j]} 大于当前 ${h}，它的右边界确定为 ${i}；弹出后新的栈顶是 ${left}，所以左边界是 ${left}，宽度 = ${i} - ${left} - 1 = ${width}，面积 = ${hs[j]} × ${width} = ${area}，best 从 ${before} 变为 ${best}。`,
        codeLines: { py: [6, 7, 8, 9, 10], js: [7, 8, 9, 10, 11] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "高度", value: String(hs[j]), changed: true },
          { name: "左边界", value: String(left), changed: true },
          { name: "宽度", value: String(width), changed: true },
          { name: "面积", value: String(area), changed: true },
          { name: "best", value: String(best), changed: best !== before },
        ],
        visual: barsVisual(heights, i, stack, best, { popIndex: j, left, width }),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `弹出 ${j} 号后，宽度为什么是 i - left - 1 = ${width}，而不是 i - ${j}？`,
              options: ["左边界由新的栈顶决定，柱子可以向左边扩展到 left+1", "因为 j 号柱子左边没有元素", "宽度总是等于高度"],
              answerIndex: 0,
              explanation: `栈中保存的是递增高度，新的栈顶 ${left} 是左边第一个比 ${hs[j]} 矮的柱子，所以 ${j} 号能向左右扩展到 (${left}, ${i})，宽度是 ${i} - ${left} - 1。`,
            },
      });
      quizPlaced = true;
    }

    if (!isSentinel) {
      stack.push(i);
      push({
        title: `下标 ${i} 入栈`,
        description: `高度 ${h} 不小于当前栈顶高度，暂时无法确定右边界，把下标 ${i} 压入栈；此时栈为 [${stack.join(", ")}]，高度依次为 [${stack.map((idx) => hs[idx]).join(", ")}]，保持递增。`,
        codeLines: { py: [11], js: [13] },
        variables: [
          { name: "stack", value: `[${stack.join(", ")}]`, changed: true },
          { name: "栈顶高度", value: String(h), changed: false },
        ],
        visual: barsVisual(heights, i, stack, best),
      });
    }
  }

  push({
    title: `完成：最大矩形面积 ${best}`,
    description: `哨兵把所有柱子弹出并结算完毕，最终最大面积 best = ${best}；每根柱子恰好入栈一次、出栈一次，总操作不超过 ${2 * n + 2} 次。`,
    codeLines: { py: [12], js: [15] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "总操作", value: `≤ ${2 * n + 2}`, changed: true },
    ],
    visual: barsVisual(heights, -1, [], best),
  });

  push({
    title: "不变量回顾",
    description: `任何时刻栈中高度严格递增：若下标 a 在 b 下面，则 heights[a] < heights[b]；所以弹出 j 时，新的栈顶就是 j 左边第一个更矮的柱子，左边界与右边界同时确定，宽度公式 i - left - 1 恒成立，每根柱子均摊 O(1)。`,
    codeLines: { py: [6, 8, 9], js: [7, 9, 10] },
    variables: [
      { name: "不变量", value: "高度递增", changed: false },
      { name: "均摊", value: "O(1)", changed: false },
    ],
    visual: barsVisual(heights, -1, [], best),
    invariant: "不变量：栈中高度递增，弹出即确定左右边界。",
  });

  return steps;
}

/* ------------------------------ 对照：无哨兵写法 ------------------------------ */

function contrastGenerateSteps(data) {
  const heights = data.heights;
  const n = heights.length;
  const steps = [];
  const stack = [];
  let best = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：无哨兵版本",
    description: `同样处理 [${heights.join(", ")}]，但这次不补哨兵：遍历只在 i < ${n} 时进行，结束后栈里可能还剩柱子，必须再写一个收尾循环，把右边界当作 n 逐个弹出。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "stack", value: "[]", changed: true },
      { name: "best", value: "0", changed: true },
    ],
    visual: stackVisual(heights, -1, stack, best, "初始化"),
  });

  for (let i = 0; i < n; i += 1) {
    const h = heights[i];
    push({
      title: `i=${i}，高度 ${h}`,
      description: `读入第 ${i} 根柱子，高度 ${h}；与哨兵写法一样，栈顶更高就弹出结算，右边界是当前的 i。`,
      codeLines: { py: [5], js: [5, 6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "h", value: String(h), changed: true },
      ],
      visual: stackVisual(heights, i, stack, best, "扫描中"),
    });

    while (stack.length > 0 && heights[stack[stack.length - 1]] > h) {
      const j = stack.pop();
      const left = stack.length > 0 ? stack[stack.length - 1] : -1;
      const width = i - left - 1;
      const area = heights[j] * width;
      const before = best;
      best = Math.max(best, area);
      push({
        title: `弹出 ${j} 号：${heights[j]} × ${width} = ${area}`,
        description: `栈顶 ${j} 号高度 ${heights[j]} 大于 ${h}，右边界为 ${i}、左边界为 ${left}，宽度 ${width}，面积 ${area}；best 从 ${before} 更新为 ${best}。`,
        codeLines: { py: [6, 7, 8, 9], js: [6, 7, 8, 9] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "宽度", value: String(width), changed: true },
          { name: "面积", value: String(area), changed: true },
          { name: "best", value: String(best), changed: best !== before },
        ],
        visual: stackVisual(heights, i, stack, best, `弹出 ${j}`),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `遍历结束后为什么还要一个收尾循环？`,
              options: ["栈中剩余柱子的右边界是 n，还没结算", "为了清空 best", "因为栈会溢出"],
              answerIndex: 0,
              explanation: `没有哨兵时，递增的柱子永远不会被弹出，它们的右边界只能取 n；收尾循环负责把它们的面积补算完整。`,
            },
      });
      quizPlaced = true;
    }
    stack.push(i);
  }

  while (stack.length > 0) {
    const j = stack.pop();
    const left = stack.length > 0 ? stack[stack.length - 1] : -1;
    const width = n - left - 1;
    const area = heights[j] * width;
    const before = best;
    best = Math.max(best, area);
    push({
      title: `收尾弹出 ${j} 号：${heights[j]} × ${width} = ${area}`,
      description: `收尾阶段右边界固定为 n=${n}，左边界为 ${left}，宽度 ${width}，面积 ${area}；best 从 ${before} 变为 ${best}。`,
      codeLines: { py: [11, 12, 13, 14], js: [13, 14, 15, 16] },
      variables: [
        { name: "j", value: String(j), changed: true },
        { name: "右边界", value: String(n), changed: true },
        { name: "宽度", value: String(width), changed: true },
        { name: "best", value: String(best), changed: best !== before },
      ],
      visual: stackVisual(heights, n - 1, stack, best, "收尾"),
    });
  }

  push({
    title: `对照完成：best = ${best}`,
    description: `结果与哨兵写法一致，都是 ${best}；区别在于收尾循环是额外的代码路径，容易忘记，而哨兵把这段逻辑统一进主循环。`,
    codeLines: { py: [15], js: [18] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "收尾次数", value: String(n), changed: false },
    ],
    visual: stackVisual(heights, -1, stack, best, "完成"),
  });

  return steps;
}

/* ------------------------------ 变式：左右边界区间 ------------------------------ */

function variantGenerateSteps(data) {
  const heights = data.heights;
  const n = heights.length;
  const steps = [];
  const left = new Array(n).fill(0);
  const right = new Array(n).fill(n);
  const stack = [];
  let best = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：左右边界待定",
    description: `left 全为 0、right 全为 ${n}，表示每根柱子暂时可以扩展到最左与最右。用递增栈一次扫描确定每根柱子的真实边界。`,
    codeLines: { py: [2, 3, 4, 5], js: [2, 3, 4, 5] },
    variables: [
      { name: "left", value: `[${left.join(", ")}]`, changed: true },
      { name: "right", value: `[${right.join(", ")}]`, changed: true },
    ],
    visual: intervalVisual(heights, -1, left, right, stack, best),
  });

  for (let i = 0; i < n; i += 1) {
    const h = heights[i];
    let popped = 0;
    while (stack.length > 0 && heights[stack[stack.length - 1]] >= h) {
      const j = stack.pop();
      right[j] = i;
      popped += 1;
      push({
        title: `i=${i}：${j} 号右边界定为 ${i}`,
        description: `栈顶 ${j} 号高度 ${heights[j]} 大于等于 ${h}，所以 ${i} 是它右边第一个更矮的位置，right[${j}] = ${i}；有效区间变为 [${left[j]}, ${i})，宽度 ${i - left[j]}。`,
        codeLines: { py: [7, 8], js: [7, 8, 9] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "right[j]", value: String(i), changed: true },
          { name: "宽度", value: String(i - left[j]), changed: true },
        ],
        visual: intervalVisual(heights, i, left, right, stack, best),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `这里为什么用 >= 而不是 >？`,
              options: ["相等高度也要让右边那个成为新的左边界，避免区间重叠", "因为题目要求严格递增", "为了减少一次比较"],
              answerIndex: 0,
              explanation: `相等高度时，右边柱子至少能覆盖同样的区间；弹掉左边那根、让右边成为新的栈顶，每根柱子仍有正确的 left/right，不会漏解。`,
            },
      });
      quizPlaced = true;
    }
    left[i] = stack.length > 0 ? stack[stack.length - 1] + 1 : 0;
    stack.push(i);
    push({
      title: `i=${i}：left[${i}] = ${left[i]}`,
      description: `弹出 ${popped} 个元素后，新的栈顶是 ${stack.length > 1 ? stack[stack.length - 2] : -1}，所以 ${i} 号的左边界 left[${i}] = ${left[i]}；它入栈继续等待右边界。`,
      codeLines: { py: [9, 10], js: [10, 11] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "left[i]", value: String(left[i]), changed: true },
        { name: "弹出数", value: String(popped), changed: true },
      ],
      visual: intervalVisual(heights, i, left, right, stack, best),
    });
  }

  for (let i = 0; i < n; i += 1) {
    const width = right[i] - left[i];
    const area = heights[i] * width;
    const before = best;
    best = Math.max(best, area);
    push({
      title: `结算 ${i} 号：${heights[i]} × ${width} = ${area}`,
      description: `第 ${i} 根柱子高度 ${heights[i]}，有效宽度 right[${i}] - left[${i}] = ${right[i]} - ${left[i]} = ${width}，面积 ${area}；best 从 ${before} 变为 ${best}。`,
      codeLines: { py: [11, 12, 13], js: [13, 14, 15] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "宽度", value: String(width), changed: true },
        { name: "面积", value: String(area), changed: true },
        { name: "best", value: String(best), changed: best !== before },
      ],
      visual: intervalVisual(heights, i, left, right, stack, best),
    });
  }

  push({
    title: `区间视角完成：best = ${best}`,
    description: `所有柱子都结算完毕，最终最大面积 ${best}；left 与 right 精确描述了每根柱子能向两边扩展的范围，宽度 = right - left。`,
    codeLines: { py: [14], js: [17] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "left", value: `[${left.join(", ")}]`, changed: false },
      { name: "right", value: `[${right.join(", ")}]`, changed: false },
    ],
    visual: intervalVisual(heights, -1, left, right, stack, best),
  });

  return steps;
}

/* ------------------------------ 代码 ------------------------------ */

const PY_TRACE = [
  "def largest_rectangle(heights):",
  "    heights = heights + [0]   # 末尾哨兵，保证栈能清空",
  "    stack = []               # 存下标，对应高度递增",
  "    best = 0",
  "    for i, h in enumerate(heights):",
  "        while stack and heights[stack[-1]] > h:",
  "            j = stack.pop()",
  "            left = stack[-1] if stack else -1",
  "            width = i - left - 1",
  "            best = max(best, heights[j] * width)",
  "        stack.append(i)",
  "    return best",
].join("\n");

const JS_TRACE = [
  "function largestRectangle(heights) {",
  "  const hs = heights.concat([0]); // 末尾哨兵",
  "  const stack = []; // 存下标，高度递增",
  "  let best = 0;",
  "  for (let i = 0; i < hs.length; i += 1) {",
  "    const h = hs[i];",
  "    while (stack.length && hs[stack[stack.length - 1]] > h) {",
  "      const j = stack.pop();",
  "      const left = stack.length ? stack[stack.length - 1] : -1;",
  "      const width = i - left - 1;",
  "      best = Math.max(best, hs[j] * width);",
  "    }",
  "    stack.push(i);",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def largest_no_sentinel(heights):",
  "    stack = []",
  "    best = 0",
  "    n = len(heights)",
  "    for i in range(n):",
  "        while stack and heights[stack[-1]] > heights[i]:",
  "            j = stack.pop()",
  "            left = stack[-1] if stack else -1",
  "            best = max(best, heights[j] * (i - left - 1))",
  "        stack.append(i)",
  "    while stack:  # 收尾：右边界是 n",
  "        j = stack.pop()",
  "        left = stack[-1] if stack else -1",
  "        best = max(best, heights[j] * (n - left - 1))",
  "    return best",
].join("\n");

const JS_CONTRAST = [
  "function largestNoSentinel(heights) {",
  "  const stack = [];",
  "  let best = 0;",
  "  const n = heights.length;",
  "  for (let i = 0; i < n; i += 1) {",
  "    while (stack.length && heights[stack[stack.length - 1]] > heights[i]) {",
  "      const j = stack.pop();",
  "      const left = stack.length ? stack[stack.length - 1] : -1;",
  "      best = Math.max(best, heights[j] * (i - left - 1));",
  "    }",
  "    stack.push(i);",
  "  }",
  "  while (stack.length) { // 收尾：右边界是 n",
  "    const j = stack.pop();",
  "    const left = stack.length ? stack[stack.length - 1] : -1;",
  "    best = Math.max(best, heights[j] * (n - left - 1));",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_VARIANT = [
  "def boundaries(heights):",
  "    n = len(heights)",
  "    left = [0] * n",
  "    right = [n] * n",
  "    stack = []",
  "    for i, h in enumerate(heights):",
  "        while stack and heights[stack[-1]] >= h:",
  "            right[stack.pop()] = i",
  "        left[i] = stack[-1] + 1 if stack else 0",
  "        stack.append(i)",
  "    best = 0",
  "    for i in range(n):",
  "        best = max(best, heights[i] * (right[i] - left[i]))",
  "    return best, left, right",
].join("\n");

const JS_VARIANT = [
  "function boundaries(heights) {",
  "  const n = heights.length;",
  "  const left = new Array(n).fill(0);",
  "  const right = new Array(n).fill(n);",
  "  const stack = [];",
  "  for (let i = 0; i < n; i += 1) {",
  "    while (stack.length && heights[stack[stack.length - 1]] >= heights[i]) {",
  "      right[stack.pop()] = i;",
  "    }",
  "    left[i] = stack.length ? stack[stack.length - 1] + 1 : 0;",
  "    stack.push(i);",
  "  }",
  "  let best = 0;",
  "  for (let i = 0; i < n; i += 1) {",
  "    best = Math.max(best, heights[i] * (right[i] - left[i]));",
  "  }",
  "  return { best, left, right };",
  "}",
].join("\n");

const PROBLEM_DATA = {
  id: "lc0084",
  number: 84,
  order: 73,
  title: "柱状图中最大的矩形",
  difficulty: "困难",
  categoryId: "stack",
  estimatedTime: "50~80 分钟",
  signals: ["最大矩形", "单调栈", "弹出定边界", "哨兵"],
  tags: ["栈", "单调栈", "数组"],
  relatedTopicIds: ["05-monotonic-stack"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["stack-queue", "interval-timeline"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0084",
  hrefHot: "problem.html?id=lc0084",
  dataFile: "hot100/data/lc0084.js",
  oneLiner: "用递增栈保存下标，弹出时由左右边界算出宽度，一次扫描求出最大矩形。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一排宽度都是 1 的柱子，高度各不相同。请在里面找出一块最大的矩形：它必须完全落在柱子内部，可以横跨连续的多根柱子，但高度不能超过其中任意一根。</p><p>例如 [2,1,5,6,2,3] 中，下标 2 与 3 的柱子高 5 和 6，取高度 5、宽度 2，面积 10，就是最大矩形。关键问题是：对每根柱子，它能向左右扩展到多远，取决于两侧第一个比它矮的柱子。</p>",
    examples: [
      {
        input: "2,1,5,6,2,3",
        output: "10",
        explanation: "5 与 6 组成宽 2、高 5 的矩形，面积 10；另外高 6 的单柱面积 6，高 2 的宽 4 面积 8。",
      },
      {
        input: "2,4",
        output: "4",
        explanation: "单根 4 高柱子面积 4；两根组成的高度只能取 2、宽 2，面积也是 4。",
      },
      {
        input: "6,5,4,3,2",
        output: "9",
        explanation: "递减数组中，任意区间的高度由最左端决定：3 与 2 组成宽 3、高 3 的矩形，面积 9。",
      },
    ],
    constraints: [
      "1 ≤ heights.length ≤ 20（教学演示上限）：柱子越多，暴力枚举的区间数量平方增长。",
      "1 ≤ heights[i] ≤ 50：高度都是正整数，宽度固定为 1；矩形高度不能超过区间内最矮柱子。",
      "矩形必须由连续的柱子组成：不能跳着选，因此宽度等于右边界减左边界。",
      "答案可能来自单根柱子，也可能横跨很多根：必须同时考虑高而窄与矮而宽两种形态。",
    ],
    terms: [
      "有效宽度：柱子能向左右扩展的范围，等于 right - left。",
      "左边界：左边第一个比当前柱子矮的位置加一。",
      "右边界：右边第一个比当前柱子矮的位置。",
      "哨兵：末尾补的高度 0 柱子，保证栈能被清空。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“最大矩形”需要为每根柱子确定左右第一个更矮的位置，这种“找下一个更小元素”就是单调栈信号。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护一个高度递增的栈；当新柱子更矮时，栈顶柱子的右边界确定，弹出后新的栈顶就是它的左边界。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>栈存下标，弹出时 width = i - left - 1、area = heights[j] × width；末尾补 0 哨兵可以省掉收尾循环。</p>",
  ],

  analogyHtml:
    "<p>生活类比：一排高低不同的书架紧挨着放，你想在一面墙上贴一张尽可能大的海报。海报的宽度受两侧更高书架夹住的区间限制，高度又受区间内最矮书架限制。每当你遇到一个更矮的书架，左边那些更高的书架就只能到此为止，可以立刻结算它们的最大张贴面积。</p><ul><li>书架高度 = 柱子高度。</li><li>更矮的书架 = 右边界。</li><li>左邻书架 = 左边界。</li></ul><p>配合第 1 张交互图“弹出定边界：宽度从哪里来”观察一次弹出。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有区间</div><div class=\"compare-body\"><ul><li>枚举左端点 l 与右端点 r，扫描区间最小值，面积 = 最小高度 × 宽度。</li><li>共 O(n²) 个区间，每个区间求最小值 O(n)，最坏 O(n³)；加技巧也只能到 O(n²)。</li><li>大量区间共享同一个最小值，重复计算严重。</li></ul><div class=\"compare-highlight\">冗余来源：同一根较矮柱子限制了很多区间的最大高度。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 单调栈：一次扫描</div><div class=\"compare-body\"><ul><li>每根柱子只入栈、出栈一次，弹出时一次算出面积。</li><li>时间 O(n)，空间 O(n)（最坏递增时栈满）。</li><li>哨兵统一处理收尾，代码更短。</li></ul><div class=\"compare-highlight\">优化依据：左边界与右边界都在栈中自然确定，无需枚举区间。</div></div></div>",

  insightHtml:
    "<p>核心思想：以每根柱子为“最矮限制”，求它能扩展出的最大矩形。左边界是左边第一个更矮的柱子，右边界是右边第一个更矮的柱子；两者之间的宽度乘以自身高度就是该柱子的最佳答案。</p><p>状态定义：栈中存下标，且高度严格递增。遍历到 i 时，若 heights[栈顶] &gt; heights[i]，说明栈顶柱子的右边界就是 i；弹出后新的栈顶就是它左边第一个更矮的柱子，于是 left = 新栈顶（或 -1），width = i - left - 1。</p><p>公式：area = heights[j] × (i - left - 1)；末尾补 0 后，所有柱子保证在循环内被结算，最终 best 即答案。</p>",
  proofHtml:
    "<p>初始化：栈为空，best = 0，哨兵已补，不变量“栈中高度递增”成立。</p><p>保持：每次入栈前，所有高度大于当前 h 的栈顶都会被弹出；弹出时，i 是它们右边第一个更矮的位置，新的栈顶是它们左边第一个更矮的位置，所以宽度公式精确。弹出结束后，栈顶高度不大于 h，再把 i 入栈，递增性保持。</p><p>终止：哨兵高度 0 会让全部元素弹出，每根柱子恰好结算一次；best 取遍所有候选面积，因此是全局最大。总入栈 n+1 次、出栈 n 次，时间是线性的。</p>",

  walkthroughHtml:
    "<ol><li>默认 [2,1,5,6,2,3]，补哨兵得到 [2,1,5,6,2,3,0]，stack = []，best = 0。</li><li>i=0，h=2：入栈 → [0]。</li><li>i=1，h=1：弹出 0，left=-1，宽 1-(-1)-1 = 1，面积 2×1 = 2；入栈 → [1]。</li><li>i=2，h=5：入栈 → [1,2]；i=3，h=6：入栈 → [1,2,3]。</li><li>i=4，h=2：弹出 3，left=2，宽 4-2-1 = 1，面积 6；再弹出 2，left=1，宽 4-1-1 = 2，面积 10，best = 10；入栈 → [1,4]。</li><li>i=5，h=3：入栈 → [1,4,5]。</li><li>i=6，哨兵 h=0：弹出 5（高 3，宽 1，面积 3）；弹出 4（高 2，宽 4，面积 8）；弹出 1（高 1，宽 6，面积 6）；best 仍为 10。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(1) 每次入栈/出栈",
    reason: "每根柱子入栈一次、出栈一次，while 总弹出次数不超过 n；额外空间为栈，最坏（严格递增）保存 n 个下标。",
    prerequisites: ["单调栈", "区间边界"],
    signals: ["最大矩形", "下一个更小元素", "哨兵"],
  },

  figures: [
    {
      id: "fig-84-pop",
      title: "弹出定边界：宽度从哪里来",
      instruction: "切换两个视角，点击热点查看弹出时左右边界与面积的计算细节。",
      caption: "以 [2,1,5,6,2,3] 为例：弹出 6 高柱子时宽 1，弹出 5 高柱子时宽 2。",
      svgModes: [
        {
          id: "pop-mode",
          label: "弹出视角：左右边界",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="弹出确定边界">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="bar-j" tabindex="0" role="button">
<rect x="40" y="40" width="300" height="96" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="190" y="66" text-anchor="middle" font-size="13" fill="var(--text-primary)">被弹出的柱子 j=2</text>
<text x="190" y="88" text-anchor="middle" font-size="11" fill="var(--text-secondary)">高度 heights[2] = 5</text>
<text x="190" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=4 的 h=2 比它矮</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-bound" tabindex="0" role="button">
<rect x="360" y="40" width="360" height="96" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="540" y="66" text-anchor="middle" font-size="13" fill="var(--text-primary)">左边界 left = 1</text>
<text x="540" y="88" text-anchor="middle" font-size="11" fill="var(--text-secondary)">弹出后新栈顶是 1 号（高 1）</text>
<text x="540" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左边第一个更矮的柱子</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-bound" tabindex="0" role="button">
<rect x="40" y="150" width="300" height="96" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="190" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">右边界 i = 4</text>
<text x="190" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右侧第一个更矮的位置</text>
<text x="190" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">h=2 &lt; 5，触发弹出</text>
</g>
<g class="diagram-hotspot" data-hotspot="width" tabindex="0" role="button">
<rect x="360" y="150" width="360" height="96" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="540" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">宽度 = i - left - 1</text>
<text x="540" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 - 1 - 1 = 2</text>
<text x="540" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">覆盖下标 2、3 两根柱子</text>
</g>
<g class="diagram-hotspot" data-hotspot="area" tabindex="0" role="button">
<rect x="40" y="260" width="680" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">面积 = 5 × 2 = 10，best 更新为 10</text>
<text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先弹出 6 高柱子（宽 1，面积 6），再弹出 5 高柱子（宽 2，面积 10）</text>
</g>
</svg>`,
          hotspots: [
            { id: "bar-j", title: "被弹出的柱子", detail: "j=2 的高度是 5；i=4 的高度 2 更矮，所以 j=2 不可能再向右扩展，此时结算它的最佳矩形。", relatedFrame: "trace" },
            { id: "left-bound", title: "左边界", detail: "弹出 j 后新栈顶是下标 1（高 1），它是 j 左边第一个更矮的柱子，因此 j 的矩形只能从下标 2 开始，left = 1。", relatedFrame: "trace" },
            { id: "right-bound", title: "右边界", detail: "i=4 是右边第一个比 5 矮的位置，所以矩形到下标 3 为止，右边界是 4；左右边界共同夹出宽度 2。", relatedFrame: "trace" },
            { id: "width", title: "宽度公式", detail: "宽度 = i - left - 1 = 4 - 1 - 1 = 2，正好覆盖下标 2 与 3 两根柱子；若误写成 i - left 会多算一格。", relatedFrame: "trace" },
            { id: "area", title: "面积与 best", detail: "5 × 2 = 10 超过之前的 6，best 更新为 10；每根柱子只结算一次，最终 best 就是全局最大面积。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "stack-mode",
          label: "栈视角：递增与哨兵",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递增栈与哨兵">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="increasing" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈中高度严格递增：1 &lt; 2 &lt; 3</text>
<text x="380" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标递增：1 &lt; 4 &lt; 5</text>
</g>
<g class="diagram-hotspot" data-hotspot="push" tabindex="0" role="button">
<rect x="40" y="132" width="330" height="78" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="158" text-anchor="middle" font-size="13" fill="var(--text-primary)">更高就入栈</text>
<text x="205" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">h=3 时栈顶 2 &lt; 3</text>
<text x="205" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右边界仍未确定</text>
</g>
<g class="diagram-hotspot" data-hotspot="sentinel" tabindex="0" role="button">
<rect x="390" y="132" width="330" height="78" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="158" text-anchor="middle" font-size="13" fill="var(--text-primary)">哨兵 0 清空栈</text>
<text x="555" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最后 3、2、1 全部弹出</text>
<text x="555" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">省掉收尾循环</text>
</g>
<g class="diagram-hotspot" data-hotspot="best-tracking" tabindex="0" role="button">
<rect x="40" y="230" width="680" height="92" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">best 只增不减：0 → 2 → 6 → 10</text>
<text x="380" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每次弹出都尝试用当前面积刷新 best</text>
<text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最终答案 10 来自 5 高、宽 2 的矩形</text>
</g>
</svg>`,
          hotspots: [
            { id: "increasing", title: "递增性", detail: "栈中保存的下标对应高度严格递增，例如 1、2、3；这保证弹出 j 后，新栈顶一定是 j 左边第一个更矮的柱子。", relatedFrame: "trace" },
            { id: "push", title: "入栈时机", detail: "当前 h 不低于栈顶高度时无法确定右边界，只能把 i 入栈；相等时也入栈，后弹出的柱子宽度自然包含前者。", relatedFrame: "trace" },
            { id: "sentinel", title: "哨兵作用", detail: "末尾补高度 0 的哨兵后，最后 3、2、1 三根柱子会在同一个 i 连续弹出并结算，不需要单独写收尾循环。", relatedFrame: "trace" },
            { id: "best-tracking", title: "best 更新", detail: "best 依次从 0 变到 2、6、10，只增不减；每次弹出都用当前面积尝试刷新，最终保留最大值。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
    },
    {
      id: "fig-84-brute-vs-stack",
      title: "暴力枚举 vs 单调栈",
      instruction: "拖动前后对比滑杆，或切换视角，比较两种做法在递增数组上的工作量。",
      caption: "递增数组最坏：暴力枚举 O(n²)，单调栈每根柱子只进出一次。",
      svgModes: [
        {
          id: "brute-mode",
          label: "暴力：枚举区间",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力枚举区间">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="all-pairs" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">枚举所有 [l, r]：4 根柱子共 4×5/2 = 10 个区间</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个区间都要找最小高度</text>
</g>
<g class="diagram-hotspot" data-hotspot="min-scan" tabindex="0" role="button">
<rect x="40" y="134" width="680" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">区间 [1,3] 的最小高度是 4</text>
<text x="380" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">为了它又扫描了 3 根柱子</text>
</g>
<g class="diagram-hotspot" data-hotspot="worst-cubic" tabindex="0" role="button">
<rect x="40" y="224" width="330" height="86" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="205" y="252" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏 O(n³)</text>
<text x="205" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=4 时约 20 次比较</text>
<text x="205" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">剪枝后仍 O(n²)</text>
</g>
<g class="diagram-hotspot" data-hotspot="correct-brute" tabindex="0" role="button">
<rect x="390" y="224" width="330" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="252" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案正确：16</text>
<text x="555" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2,4,6,8] 的最大矩形</text>
<text x="555" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">高 4、宽 4 或高 8、宽 1</text>
</g>
</svg>`,
          hotspots: [
            { id: "all-pairs", title: "区间数量", detail: "4 根柱子有 10 个连续区间；n 根柱子有 n(n+1)/2 个，规模翻倍区间数约翻四倍。", relatedFrame: "contrast" },
            { id: "min-scan", title: "区间最小值", detail: "区间 [1,3] 的高度是 4、6、8，最小值为 4，面积 4×3=12；为了得到这个最小值又扫描了 3 次。", relatedFrame: "contrast" },
            { id: "worst-cubic", title: "最坏复杂度", detail: "枚举 O(n²) 个区间、每个区间 O(n) 求最小值，最坏 O(n³)；预处理最小值可降到 O(n²)，但仍远慢于单调栈。", relatedFrame: "contrast" },
            { id: "correct-brute", title: "答案正确", detail: "[2,4,6,8] 的最大矩形是 16：高 4 宽 4，或高 8 宽 1；暴力法能算对，只是重复太多。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "mono-mode",
          label: "单调栈：一次扫描",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="单调栈工作量">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="one-pass" tabindex="0" role="button">
<rect x="40" y="44" width="330" height="84" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">一次从左到右扫描</text>
<text x="205" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 根柱子 + 1 个哨兵</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop-once" tabindex="0" role="button">
<rect x="390" y="44" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">每根柱子只弹出一次</text>
<text x="555" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">哨兵处连续弹出 4 次</text>
</g>
<g class="diagram-hotspot" data-hotspot="width-now" tabindex="0" role="button">
<rect x="40" y="148" width="680" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出即得宽度：不需要再找边界</text>
<text x="380" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左边界来自新栈顶，右边界就是当前 i</text>
</g>
<g class="diagram-hotspot" data-hotspot="space-cost" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(n)：递增数组栈保存全部下标</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">时间从 O(n²) 降到 O(n)</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">用栈换掉枚举</text>
</g>
</svg>`,
          hotspots: [
            { id: "one-pass", title: "一次扫描", detail: "4 根柱子加 1 个哨兵共 5 次迭代；每次只做常数次比较和栈操作。", relatedFrame: "trace" },
            { id: "pop-once", title: "弹出一次", detail: "每根柱子入栈一次、出栈一次；哨兵处 8、6、4、2 连续弹出，总弹出 4 次。", relatedFrame: "trace" },
            { id: "width-now", title: "宽度即时可得", detail: "弹出时右边界是 i、左边界是新栈顶，宽度直接相减；暴力法要重新扫描才能知道边界。", relatedFrame: "trace" },
            { id: "space-cost", title: "空间代价", detail: "递增数组时栈保存全部下标，需要 O(n) 空间；这是用线性空间换取线性时间的取舍。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "暴力：枚举区间",
        afterLabel: "单调栈：一次扫描",
        sliderLabel: "拖动滑杆对比 [2,4,6,8] 上的计算量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力工作量\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">暴力：10 个区间 × 平均 2.5 次扫描</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">最坏 O(n³)，剪枝后 O(n²)</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"单调栈工作量\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">单调栈：5 次入栈 + 4 次弹出</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(n) 时间，O(n) 空间</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-stack",
      title: "主解法 trace：递增栈 + 哨兵",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景用柱状图与栈辅助行演示主解法：新柱子更矮时连续弹出并结算面积，否则入栈；末尾哨兵清空栈。每帧显示被弹下标、左右边界、宽度与 best 的具体数值，并在第一次弹出时提出宽度公式的预测问题。",
      presets: [
        { label: "常规：2,1,5,6,2,3", value: "2,1,5,6,2,3", explanation: "常规用例，答案 10；既有连续弹出也有哨兵清空。" },
        { label: "边界：递增 2,4,6,8", value: "2,4,6,8", explanation: "边界用例，答案 16；栈增长到 4 个元素，哨兵处一次性全部弹出。" },
        { label: "反直觉：递减 6,5,4,3,2", value: "6,5,4,3,2", explanation: "反直觉用例，答案 9；每根新柱子都比栈顶矮，入栈后立刻被下一根弹出。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的柱子高度，例如：2,1,5,6,2,3",
        placeholder: "例如: 2,1,5,6,2,3",
        example: "2,1,5,6,2,3",
        limits: "1~20 根柱子，高度 1~50；空串、非整数、越界值都会返回温和的中文错误。",
      },
      parseInput: parseLc0084Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          "2": "末尾补 0，保证所有柱子最终都会弹出。",
          "3": "栈存下标，对应高度严格递增。",
          "6": "栈顶更高就说明右边界已确定。",
          "8": "弹出后的新栈顶就是左边界。",
          "9": "宽度 = 右 - 左 - 1，恰好覆盖柱子。",
        },
        js: {
          "2": "concat 生成新数组，不修改原输入。",
          "7": "while 处理连续弹出。",
          "9": "栈空时左边界取 -1。",
          "11": "用当前面积刷新 best。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：栈中高度严格递增；弹出 j 时左右边界同时确定，宽度公式恒成立。",
      quizPromptCount: 1,
      ariaLabel: "柱状图动画舞台：柱子、单调栈辅助行与最大面积同步变化。",
    },
    {
      id: "scene-contrast-no-sentinel",
      title: "对照：无哨兵写法",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "该场景用 stack-queue 渲染器演示不补哨兵的版本：主循环结束后栈里可能仍有柱子，必须再写一个收尾循环，把右边界当作 n 逐个弹出。它与 trace 场景的哨兵写法形成对照：逻辑相同，但收尾是独立代码路径，容易遗漏。",
      presets: [
        { label: "常规：2,1,5,6,2,3", value: "2,1,5,6,2,3", explanation: "常规用例，答案 10；收尾阶段弹出 3、2、1 三根柱子。" },
        { label: "边界：递增 2,4,6,8", value: "2,4,6,8", explanation: "边界用例，答案 16；主循环一次都不弹，全靠收尾循环。" },
        { label: "反直觉：递减 6,5,4,3,2", value: "6,5,4,3,2", explanation: "反直觉用例，答案 9；主循环频繁弹出，收尾只剩 1 根。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的柱子高度",
        placeholder: "例如: 2,1,5,6,2,3",
        example: "2,1,5,6,2,3",
        limits: "1~20 根柱子，高度 1~50；非法输入返回 ok:false。",
      },
      parseInput: parseLc0084Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          "11": "收尾循环：右边界固定为 n。",
          "13": "左边界仍然来自栈中剩余元素。",
          "15": "与哨兵写法结果完全相同。",
        },
        js: {
          "13": "while 清空剩余栈。",
          "16": "宽度用 n - left - 1。",
          "18": "返回最大面积。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：主循环与收尾循环使用同一宽度公式，只是右边界分别是 i 与 n。",
      quizPromptCount: 1,
      ariaLabel: "无哨兵写法动画舞台：高度数组、递增栈与最大面积。",
    },
    {
      id: "scene-variant-boundaries",
      title: "变式：左右边界区间图",
      kind: "variant",
      visualizerType: "interval-timeline",
      summary:
        "该场景把镜头对准“边界”本身：用区间时间轴展示每根柱子的 [left, right) 如何被确定，最后逐根结算面积。它补充了 trace 场景中一带而过的边界来源，也是理解宽度公式最直观的视角。",
      presets: [
        { label: "常规：2,1,5,6,2,3", value: "2,1,5,6,2,3", explanation: "常规用例，区间宽度依次为 1、6、2、1、4、1。" },
        { label: "边界：递增 2,4,6,8", value: "2,4,6,8", explanation: "边界用例，所有右边界都是 n，区间向右全部展开。" },
        { label: "反直觉：递减 6,5,4,3,2", value: "6,5,4,3,2", explanation: "反直觉用例，每根柱子的左边界都是 0，宽度从 1 递增到 5。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的柱子高度",
        placeholder: "例如: 2,1,5,6,2,3",
        example: "2,1,5,6,2,3",
        limits: "1~20 根柱子，高度 1~50；非法输入返回 ok:false。",
      },
      parseInput: parseLc0084Input,
      code: { py: PY_VARIANT, js: JS_VARIANT },
      lineNotes: {
        py: {
          "7": "相等也弹出，让右侧柱子成为新的左边界。",
          "8": "弹出时右边界确定。",
          "9": "左边界取新栈顶加一。",
          "13": "宽度 = right - left。",
        },
        js: {
          "7": ">= 处理相等高度。",
          "8": "记录右边界。",
          "10": "栈空时左边界为 0。",
          "15": "逐根结算面积。",
        },
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：left[i] 与 right[i] 是 i 能扩展到的最远范围，任何包含 i 的矩形都不超过该宽度。",
      quizPromptCount: 1,
      ariaLabel: "区间时间轴动画舞台：每根柱子的有效区间与扫描线。",
    },
  ],

  pitfalls: [
    {
      title: "宽度算成 i - j",
      badHtml: "<p>错误做法：弹出 j 后直接用 i - j 当宽度，忽略了 j 还能向左扩展。</p>",
      goodHtml: "<p>正确做法：宽度 = i - 新栈顶 - 1，新栈顶是 j 左边第一个更矮的柱子。</p>",
      badCode: "const j = stack.pop();\nconst width = i - j; // 少算了左边可扩展的部分",
      goodCode: "const j = stack.pop();\nconst left = stack.length ? stack[stack.length - 1] : -1;\nconst width = i - left - 1;",
      why: "j 左边的柱子如果比它高，也能一起构成矩形；只有遇到更矮的柱子才停止扩展。",
    },
    {
      title: "忘记收尾导致漏解",
      badHtml: "<p>错误做法：不补哨兵，主循环结束后直接返回 best，栈里剩下的柱子没被结算。</p>",
      goodHtml: "<p>正确做法：末尾补 0 哨兵，或在循环后再写一个收尾循环。</p>",
      badCode: "for (let i = 0; i < n; i += 1) { /* ... */ }\nreturn best; // 递增数组会漏掉答案",
      goodCode: "for (let i = 0; i <= n; i += 1) {\n  const h = i < n ? heights[i] : 0;\n  /* ... */\n}",
      why: "递增数组里主循环一次都不弹，不处理剩余栈就会把最大矩形全部漏掉。",
    },
    {
      title: "哨兵下标越界",
      badHtml: "<p>错误做法：直接在原数组上 push 0，或循环到 i ≤ n 却仍访问 heights[i]。</p>",
      goodHtml: "<p>正确做法：复制新数组再补哨兵，循环内用 hs[i] 访问。</p>",
      badCode: "heights.push(0);\nfor (let i = 0; i < heights.length; i += 1) { /* 原数组被改 */ }",
      goodCode: "const hs = heights.concat([0]);\nfor (let i = 0; i < hs.length; i += 1) { const h = hs[i]; }",
      why: "修改调用方数组会带来隐蔽副作用，循环边界也必须以新数组为准。",
    },
  ],

  interview: [
    {
      question: "为什么弹出的柱子一定能得到最优的宽度？",
      answer:
        "对柱子 j，任何包含它的矩形，高度不超过 heights[j]，宽度也不能越过左右第一个更矮的柱子。弹出时右边界 i 与左边界（新栈顶）正好是这两个更矮位置，所以以 j 为最矮柱子的最大矩形就是该宽度；取所有 j 的最大值即全局最优。",
      followUp: "如果矩形高度不是由最矮柱子决定，而是可以任意取，结论还成立吗？",
    },
    {
      question: "这道题与接雨水、每日温度有什么共同点？",
      answer:
        "它们都维护单调结构：接雨水用单调栈找凹槽、每日温度找下一个更大元素、本题找下一个更小元素。区别在于弹栈时要计算什么：凹槽算积水，温度算距离，本题算宽度乘高度。",
      followUp: "接雨水还能用双指针，本题为什么更适合栈？",
    },
    {
      question: "如果柱子宽度不固定，算法要怎么改？",
      answer:
        "把宽度从下标差改成区间内宽度之和：预先计算前缀宽度，弹出时 width = prefix[i] - prefix[left + 1]，其余逻辑不变；复杂度仍是 O(n)。",
      followUp: "二维矩阵的最大矩形（LC 85）如何复用本题？",
    },
  ],

  quiz: [
    {
      question: "栈中保存的是什么？",
      options: ["柱子高度", "柱子下标", "已算出的面积"],
      answerIndex: 1,
      explanation: "存下标才能同时取高度并计算宽度 i - left - 1。",
    },
    {
      question: "弹出 j 号柱子时，宽度等于？",
      options: ["i - j", "i - 新栈顶 - 1", "新栈顶 + 1"],
      answerIndex: 1,
      explanation: "左边界是新栈顶，矩形覆盖 (left, i)，宽度为 i - left - 1。",
    },
    {
      question: "末尾哨兵的作用是？",
      options: ["让栈在循环内被清空", "减少一次比较", "把答案加一"],
      answerIndex: 0,
      explanation: "高度 0 比所有柱子矮，保证剩余柱子全部弹出结算。",
    },
    {
      question: "单调栈解法的复杂度是？",
      options: ["O(n²) 时间 O(1) 空间", "O(n) 时间 O(n) 空间", "O(n log n) 时间 O(n) 空间"],
      answerIndex: 1,
      explanation: "每根柱子进出栈一次，时间 O(n)；栈最坏保存 n 个下标。",
    },
  ],

  relatedProblems: [
    { id: "lc0739", reason: "每日温度也是单调栈，区别是弹出时记录距离而不是宽度。" },
    { id: "lc0042", reason: "接雨水用单调栈找凹槽并累加积水，可与本题的边界计算对照。" },
    { id: "lc0215", reason: "第 K 大元素可用快速选择，与单调栈都是原地扫描的技巧题。" },
  ],
  relatedTopicIds: ["05-monotonic-stack"],
};

export default PROBLEM_DATA;
