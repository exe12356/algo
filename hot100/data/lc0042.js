/* ==========================================================================
   lc0042.js — LeetCode Hot 100 内容模块（接雨水）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - 三段动画：双指针 trace、前后缀最大值 contrast、单调栈 variant
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0042Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的柱子高度，例如：0,1,0,2,1,0,1,3,2,1,2,1" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：最多 16 根柱子，每根高度不超过 4 位数字。" };
    }
    const tokens = s.split(/[,，\s]+/).filter((t) => t !== "");
    if (tokens.length < 1) {
      return { ok: false, error: "至少需要 1 根柱子。" };
    }
    if (tokens.length > 16) {
      return { ok: false, error: "最多 16 根柱子，便于动画演示。" };
    }
    const heights = [];
    for (const t of tokens) {
      if (!/^\d+$/.test(t)) {
        return { ok: false, error: `“${t}” 不是非负整数，柱子高度必须 ≥ 0。` };
      }
      const v = Number(t);
      if (!Number.isSafeInteger(v) || v > 10000) {
        return { ok: false, error: "每根柱子高度需在 0 到 10000 之间。" };
      }
      heights.push(v);
    }
    return { ok: true, data: { heights } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请用逗号分隔非负整数。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def trap(height):",
  "    left, right = 0, len(height) - 1",
  "    max_left = max_right = 0",
  "    water = 0",
  "    while left < right:",
  "        if height[left] <= height[right]:",
  "            max_left = max(max_left, height[left])",
  "            water += max_left - height[left]",
  "            left += 1",
  "        else:",
  "            max_right = max(max_right, height[right])",
  "            water += max_right - height[right]",
  "            right -= 1",
  "    return water",
].join("\n");

const JS_TRACE = [
  "function trap(height) {",
  "  let left = 0;",
  "  let right = height.length - 1;",
  "  let maxLeft = 0;",
  "  let maxRight = 0;",
  "  let water = 0;",
  "  while (left < right) {",
  "    if (height[left] <= height[right]) {",
  "      maxLeft = Math.max(maxLeft, height[left]);",
  "      water += maxLeft - height[left];",
  "      left += 1;",
  "    } else {",
  "      maxRight = Math.max(maxRight, height[right]);",
  "      water += maxRight - height[right];",
  "      right -= 1;",
  "    }",
  "  }",
  "  return water;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def trap_dp(height):",
  "    n = len(height)",
  "    if n == 0:",
  "        return 0",
  "    left_max = [0] * n",
  "    right_max = [0] * n",
  "    left_max[0] = height[0]",
  "    for i in range(1, n):",
  "        left_max[i] = max(left_max[i - 1], height[i])",
  "    right_max[n - 1] = height[n - 1]",
  "    for i in range(n - 2, -1, -1):",
  "        right_max[i] = max(right_max[i + 1], height[i])",
  "    water = 0",
  "    for i in range(n):",
  "        water += min(left_max[i], right_max[i]) - height[i]",
  "    return water",
].join("\n");

const JS_CONTRAST = [
  "function trapDp(height) {",
  "  const n = height.length;",
  "  if (n === 0) return 0;",
  "  const leftMax = new Array(n).fill(0);",
  "  const rightMax = new Array(n).fill(0);",
  "  leftMax[0] = height[0];",
  "  for (let i = 1; i < n; i += 1) {",
  "    leftMax[i] = Math.max(leftMax[i - 1], height[i]);",
  "  }",
  "  rightMax[n - 1] = height[n - 1];",
  "  for (let i = n - 2; i >= 0; i -= 1) {",
  "    rightMax[i] = Math.max(rightMax[i + 1], height[i]);",
  "  }",
  "  let water = 0;",
  "  for (let i = 0; i < n; i += 1) {",
  "    water += Math.min(leftMax[i], rightMax[i]) - height[i];",
  "  }",
  "  return water;",
  "}",
].join("\n");

const PY_VARIANT = [
  "def trap_stack(height):",
  "    stack = []",
  "    water = 0",
  "    for i in range(len(height)):",
  "        while stack and height[i] > height[stack[-1]]:",
  "            bottom = stack.pop()",
  "            if not stack:",
  "                break",
  "            left = stack[-1]",
  "            width = i - left - 1",
  "            level = min(height[left], height[i]) - height[bottom]",
  "            water += width * level",
  "        stack.append(i)",
  "    return water",
].join("\n");

const JS_VARIANT = [
  "function trapStack(height) {",
  "  const stack = [];",
  "  let water = 0;",
  "  for (let i = 0; i < height.length; i += 1) {",
  "    while (stack.length && height[i] > height[stack[stack.length - 1]]) {",
  "      const bottom = stack.pop();",
  "      if (stack.length === 0) break;",
  "      const left = stack[stack.length - 1];",
  "      const width = i - left - 1;",
  "      const level = Math.min(height[left], height[i]) - height[bottom];",
  "      water += width * level;",
  "    }",
  "    stack.push(i);",
  "  }",
  "  return water;",
  "}",
].join("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");
const PY_V = PY_VARIANT.split("\n");
const JS_V = JS_VARIANT.split("\n");

/* ------------------------------ 视觉载荷 ------------------------------ */

function barsVisual(h, left, right, maxLeft, maxRight, water) {
  const items = h.map((v, idx) => ({
    value: v,
    state: idx === left || idx === right ? "active" : idx < left || idx > right ? "done" : "idle",
    label: String(idx),
  }));
  const pointers = [];
  if (left >= 0) pointers.push({ index: left, name: "left", color: "a" });
  if (right >= 0) pointers.push({ index: right, name: "right", color: "b" });
  const level = Math.min(maxLeft, maxRight);
  return {
    type: "array",
    mode: "bars",
    items,
    pointers,
    waterArea: level > 0 && left <= right ? { leftIdx: left, rightIdx: right, height: level, area: water } : null,
  };
}

function dpVisual(h, i, leftMax, rightMax, water) {
  return {
    type: "array",
    items: h.map((v, idx) => ({ value: v, state: idx === i ? "active" : "idle", label: String(idx) })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "leftMax", items: leftMax.map((v, idx) => ({ value: v, state: idx === i ? "active" : "done" })) },
      { title: "rightMax", items: rightMax.map((v, idx) => ({ value: v, state: idx === i ? "active" : "done" })) },
    ],
    windowRange: { start: 0, end: Math.max(0, h.length - 1), label: `water=${water}` },
  };
}

function stackVisual(h, i, stack, water, op) {
  return {
    type: "stack-queue",
    inputArray: {
      items: h.map((v, idx) => ({ value: v, state: idx === i ? "active" : "idle", label: String(idx) })),
      pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    },
    containers: [
      {
        title: `单调栈（存下标）· water=${water} · ${op}`,
        kind: "stack",
        items: stack.map((idx, pos) => ({
          value: `${idx}:${h[idx]}`,
          state: pos === stack.length - 1 ? "active" : "idle",
        })),
      },
    ],
  };
}

/* ------------------------------ trace：双指针 ------------------------------ */

function traceSteps(data) {
  const h = data.heights;
  const n = h.length;
  const steps = [];
  let left = 0;
  let right = n - 1;
  let maxLeft = 0;
  let maxRight = 0;
  let water = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：left=0，right=n-1",
    description: `柱子共 ${n} 根，最高 ${Math.max(...h)}；left=${left}、right=${right}，两侧最大值 maxLeft=0、maxRight=0，累计接水 water=0。`,
    codeLines: { py: [lineOf(PY_T, "left, right = 0")], js: [lineOf(JS_T, "let left = 0")] },
    variables: [
      { name: "left / right", value: `${left} / ${right}`, changed: true },
      { name: "maxLeft / maxRight", value: `0 / 0`, changed: false },
      { name: "water", value: "0", changed: false },
    ],
    visual: barsVisual(h, left, right, maxLeft, maxRight, water),
  });

  while (left < right) {
    const compareFrame = {
      title: `比较 height[${left}]=${h[left]} 与 height[${right}]=${h[right]}`,
      description: `left=${left} 的柱高 ${h[left]}，right=${right} 的柱高 ${h[right]}，${h[left] <= h[right] ? "左柱更矮，处理 left" : "右柱更矮，处理 right"}；较矮的一侧决定了水位上限。`,
      codeLines: { py: [lineOf(PY_T, "if height[left] <= height[right]")], js: [lineOf(JS_T, "if (height[left] <= height[right])")] },
      variables: [
        { name: "left / right", value: `${left} / ${right}`, changed: true },
        { name: "h[left] / h[right]", value: `${h[left]} / ${h[right]}`, changed: true },
        { name: "water", value: String(water), changed: false },
      ],
      visual: barsVisual(h, left, right, maxLeft, maxRight, water),
    };
    if (!quizDone) {
      compareFrame.quizPrompt = {
        question: `left=${left} 高 ${h[left]}，right=${right} 高 ${h[right]}，下一步应该处理哪一侧？`,
        options: [
          h[left] <= h[right] ? "处理 left：更新 maxLeft 并右移" : "处理 right：更新 maxRight 并左移",
          "同时移动两侧",
          "直接返回 water",
        ],
        answerIndex: 0,
        explanation: "较矮的一侧决定了能接多少水，且它的最大值已经确定，可以安全结算并移动；较高一侧还可能遇到更高的柱子，不能先动。",
      };
      quizDone = true;
    }
    push(compareFrame);

    if (h[left] <= h[right]) {
      maxLeft = Math.max(maxLeft, h[left]);
      push({
        title: `更新 maxLeft = max(${maxLeft === h[left] ? maxLeft : maxLeft}, ${h[left]}) = ${maxLeft}`,
        description: `左侧历史最高为 ${maxLeft}，当前柱高 ${h[left]}；水位上限只由 maxLeft 与右侧最高中较小者决定，所以先把 maxLeft 记录准确。`,
        codeLines: { py: [lineOf(PY_T, "max_left = max")], js: [lineOf(JS_T, "maxLeft = Math.max")] },
        variables: [
          { name: "maxLeft", value: String(maxLeft), changed: true },
          { name: "maxRight", value: String(maxRight), changed: false },
        ],
        visual: barsVisual(h, left, right, maxLeft, maxRight, water),
      });
      const add = maxLeft - h[left];
      water += add;
      left += 1;
      push({
        title: `left=${left - 1} 能接 ${add} 单位水，left 移到 ${left}`,
        description: `水位 = maxLeft = ${maxLeft}，柱高 ${h[left - 1]}，所以这一格接 ${maxLeft} - ${h[left - 1]} = ${add} 单位；water 累计为 ${water}，left 右移。`,
        codeLines: { py: [lineOf(PY_T, "water += max_left")], js: [lineOf(JS_T, "water += maxLeft")] },
        variables: [
          { name: "本格接水", value: String(add), changed: true },
          { name: "water", value: String(water), changed: true },
          { name: "left", value: String(left), changed: true },
        ],
        visual: barsVisual(h, left, right, maxLeft, maxRight, water),
      });
    } else {
      maxRight = Math.max(maxRight, h[right]);
      push({
        title: `更新 maxRight = ${maxRight}`,
        description: `右侧历史最高为 ${maxRight}，当前柱高 ${h[right]}；右柱更矮时，它的水位上限由 maxRight 决定，与左侧还能不能再高无关。`,
        codeLines: { py: [lineOf(PY_T, "max_right = max")], js: [lineOf(JS_T, "maxRight = Math.max")] },
        variables: [
          { name: "maxLeft", value: String(maxLeft), changed: false },
          { name: "maxRight", value: String(maxRight), changed: true },
        ],
        visual: barsVisual(h, left, right, maxLeft, maxRight, water),
      });
      const add = maxRight - h[right];
      water += add;
      right -= 1;
      push({
        title: `right=${right + 1} 能接 ${add} 单位水，right 移到 ${right}`,
        description: `水位 = maxRight = ${maxRight}，柱高 ${h[right + 1]}，这一格接 ${maxRight} - ${h[right + 1]} = ${add} 单位；water 累计为 ${water}，right 左移。`,
        codeLines: { py: [lineOf(PY_T, "water += max_right")], js: [lineOf(JS_T, "water += maxRight")] },
        variables: [
          { name: "本格接水", value: String(add), changed: true },
          { name: "water", value: String(water), changed: true },
          { name: "right", value: String(right), changed: true },
        ],
        visual: barsVisual(h, left, right, maxLeft, maxRight, water),
      });
    }
  }

  push({
    title: "指针相遇，返回 water",
    description: `left=${left} 与 right=${right} 相遇，所有柱子都已结算，累计接水 water=${water}；时间复杂度 O(n)，只用了 4 个变量。`,
    codeLines: { py: [lineOf(PY_T, "return water")], js: [lineOf(JS_T, "return water;")] },
    variables: [
      { name: "water", value: String(water), changed: true },
      { name: "left / right", value: `${left} / ${right}`, changed: true },
    ],
    visual: barsVisual(h, left, right, maxLeft, maxRight, water),
  });

  return steps;
}

/* ------------------------------ contrast：前后缀最大值 ------------------------------ */

function contrastSteps(data) {
  const h = data.heights;
  const n = h.length;
  const steps = [];
  const leftMax = new Array(n).fill(0);
  const rightMax = new Array(n).fill(0);
  let water = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：准备 leftMax 与 rightMax 两个数组",
    description: `柱子 [${h.join(", ")}] 共 ${n} 根；先从左往右填 leftMax，再从右往左填 rightMax，最后逐格取 min 减柱高。`,
    codeLines: { py: [lineOf(PY_C, "left_max = [0]")], js: [lineOf(JS_C, "const leftMax")] },
    variables: [
      { name: "leftMax", value: `[${leftMax.join(",")}]`, changed: true },
      { name: "rightMax", value: `[${rightMax.join(",")}]`, changed: true },
      { name: "water", value: "0", changed: false },
    ],
    visual: dpVisual(h, -1, leftMax, rightMax, water),
  });

  leftMax[0] = h[0];
  push({
    title: `leftMax[0] = height[0] = ${h[0]}`,
    description: `下标 0 左边没有柱子，左侧最高就是自己 ${h[0]}；leftMax 初始化为 [${leftMax.join(", ")}]。`,
    codeLines: { py: [lineOf(PY_C, "left_max[0] = height[0]")], js: [lineOf(JS_C, "leftMax[0] = height[0]")] },
    variables: [{ name: "leftMax[0]", value: String(leftMax[0]), changed: true }],
    visual: dpVisual(h, 0, leftMax, rightMax, water),
  });
  for (let i = 1; i < n; i += 1) {
    leftMax[i] = Math.max(leftMax[i - 1], h[i]);
    push({
      title: `leftMax[${i}] = max(${leftMax[i - 1]}, ${h[i]}) = ${leftMax[i]}`,
      description: `下标 ${i} 的左侧最高等于前一个 leftMax[${i - 1}]=${leftMax[i - 1]} 与当前柱高 ${h[i]} 的较大者，结果为 ${leftMax[i]}。`,
      codeLines: { py: [lineOf(PY_C, "left_max[i] = max")], js: [lineOf(JS_C, "leftMax[i] = Math.max")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "leftMax", value: `[${leftMax.join(",")}]`, changed: true },
      ],
      visual: dpVisual(h, i, leftMax, rightMax, water),
    });
  }

  rightMax[n - 1] = h[n - 1];
  push({
    title: `rightMax[${n - 1}] = height[${n - 1}] = ${h[n - 1]}`,
    description: `最右下标 ${n - 1} 的右侧最高就是自己 ${h[n - 1]}；接下来从右往左填 rightMax。`,
    codeLines: { py: [lineOf(PY_C, "right_max[n - 1]")], js: [lineOf(JS_C, "rightMax[n - 1]")] },
    variables: [{ name: `rightMax[${n - 1}]`, value: String(rightMax[n - 1]), changed: true }],
    visual: dpVisual(h, n - 1, leftMax, rightMax, water),
  });
  for (let i = n - 2; i >= 0; i -= 1) {
    rightMax[i] = Math.max(rightMax[i + 1], h[i]);
    push({
      title: `rightMax[${i}] = max(${rightMax[i + 1]}, ${h[i]}) = ${rightMax[i]}`,
      description: `下标 ${i} 的右侧最高等于后一个 rightMax[${i + 1}]=${rightMax[i + 1]} 与当前柱高 ${h[i]} 的较大者，结果为 ${rightMax[i]}。`,
      codeLines: { py: [lineOf(PY_C, "right_max[i] = max")], js: [lineOf(JS_C, "rightMax[i] = Math.max")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "rightMax", value: `[${rightMax.join(",")}]`, changed: true },
      ],
      visual: dpVisual(h, i, leftMax, rightMax, water),
    });
  }

  for (let i = 0; i < n; i += 1) {
    const add = Math.min(leftMax[i], rightMax[i]) - h[i];
    water += add;
    const frame = {
      title: `下标 ${i}：min(${leftMax[i]}, ${rightMax[i]}) - ${h[i]} = ${add}`,
      description: `左右最高分别是 ${leftMax[i]} 与 ${rightMax[i]}，水位取较小者 ${Math.min(leftMax[i], rightMax[i])}，减去柱高 ${h[i]} 得到本格接水 ${add}；water 累计 ${water}。`,
      codeLines: { py: [lineOf(PY_C, "min(left_max[i]")], js: [lineOf(JS_C, "Math.min(leftMax[i]")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "本格接水", value: String(add), changed: true },
        { name: "water", value: String(water), changed: true },
      ],
      visual: dpVisual(h, i, leftMax, rightMax, water),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `下标 ${i} 的 leftMax=${leftMax[i]}、rightMax=${rightMax[i]}、柱高=${h[i]}，本格能接多少水？`,
        options: [`${add} 单位`, `${leftMax[i] + rightMax[i]} 单位`, "0 单位，因为两侧不相等"],
        answerIndex: 0,
        explanation: `水位由两侧较矮者决定：min(${leftMax[i]}, ${rightMax[i]}) = ${Math.min(leftMax[i], rightMax[i])}，再减去柱高 ${h[i]} 得到 ${add}。`,
      };
      quizDone = true;
    }
    push(frame);
  }

  push({
    title: "前后缀扫描结束",
    description: `leftMax=[${leftMax.join(", ")}]，rightMax=[${rightMax.join(", ")}]，逐格累加后 water=${water}；时间 O(n)、空间 O(n)。`,
    codeLines: { py: [lineOf(PY_C, "return water")], js: [lineOf(JS_C, "return water;")] },
    variables: [
      { name: "water", value: String(water), changed: true },
      { name: "额外空间", value: `${2 * n} 个整数`, changed: false },
    ],
    visual: dpVisual(h, -1, leftMax, rightMax, water),
  });

  return steps;
}

/* ------------------------------ variant：单调栈 ------------------------------ */

function variantSteps(data) {
  const h = data.heights;
  const n = h.length;
  const steps = [];
  const stack = [];
  let water = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：空栈，water=0",
    description: `柱子 [${h.join(", ")}] 共 ${n} 根；单调栈保存“还没找到右边界”的下标，栈内高度从底到顶递减。`,
    codeLines: { py: [lineOf(PY_V, "stack = []")], js: [lineOf(JS_V, "const stack = []")] },
    variables: [
      { name: "stack", value: "[]", changed: true },
      { name: "water", value: "0", changed: false },
    ],
    visual: stackVisual(h, -1, stack, water, "初始化"),
  });

  for (let i = 0; i < n; i += 1) {
    while (stack.length && h[i] > h[stack[stack.length - 1]]) {
      const bottom = stack.pop();
      if (stack.length === 0) {
        push({
          title: `i=${i} 弹出下标 ${bottom}，栈空无法接水`,
          description: `h[${i}]=${h[i]} 高于 h[${bottom}]=${h[bottom]}，弹出 ${bottom} 后栈为空，说明左侧没有更高的柱子兜底，这一格接不了水。`,
          codeLines: { py: [lineOf(PY_V, "if not stack")], js: [lineOf(JS_V, "if (stack.length === 0)")] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "弹出", value: String(bottom), changed: true },
            { name: "stack", value: `[${stack.join(",")}]`, changed: true },
          ],
          visual: stackVisual(h, i, stack, water, "弹出后栈空"),
        });
        break;
      }
      const left = stack[stack.length - 1];
      const width = i - left - 1;
      const level = Math.min(h[left], h[i]) - h[bottom];
      const add = width * level;
      water += add;
      const frame = {
        title: `凹槽 ${left}~${i}：宽 ${width} × 高 ${level} = ${add}`,
        description: `弹出 ${bottom}（高 ${h[bottom]}）后，左边界 ${left}（高 ${h[left]}），右边界 ${i}（高 ${h[i]}）；宽度 ${i}-${left}-1=${width}，水位 min(${h[left]},${h[i]})=${Math.min(h[left], h[i])}，净高 ${level}，接水 ${add}，累计 ${water}。`,
        codeLines: { py: [lineOf(PY_V, "water += width")], js: [lineOf(JS_V, "water += width")] },
        variables: [
          { name: "left / bottom / i", value: `${left} / ${bottom} / ${i}`, changed: true },
          { name: "width × level", value: `${width} × ${level}`, changed: true },
          { name: "water", value: String(water), changed: true },
        ],
        visual: stackVisual(h, i, stack, water, "结算凹槽"),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `凹槽的左边界 ${left}、底 ${bottom}、右边界 ${i}，宽度和净高分别是多少？`,
          options: [`宽 ${width}，高 ${level}`, `宽 ${i - bottom}，高 ${h[bottom]}`, "宽 1，高 0"],
          answerIndex: 0,
          explanation: `宽度只看左右边界之间：i - left - 1 = ${width}；净高 = min(左高, 右高) - 底高 = ${level}。`,
        };
        quizDone = true;
      }
      push(frame);
    }
    stack.push(i);
    push({
      title: `i=${i}（高 ${h[i]}）入栈`,
      description: `当前柱子 ${i} 比栈顶都矮或栈已空，先入栈等待右侧更高的柱子；栈内下标 [${stack.join(", ")}] 对应高度从底到顶递减。`,
      codeLines: { py: [lineOf(PY_V, "stack.append(i)")], js: [lineOf(JS_V, "stack.push(i)")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "stack", value: `[${stack.join(",")}]`, changed: true },
      ],
      visual: stackVisual(h, i, stack, water, "入栈"),
    });
  }

  push({
    title: "扫描结束：返回 water",
    description: `所有下标处理完毕，栈内还剩 [${stack.join(", ")}] 没有右边界，接不到水；最终 water=${water}。`,
    codeLines: { py: [lineOf(PY_V, "return water")], js: [lineOf(JS_V, "return water;")] },
    variables: [
      { name: "water", value: String(water), changed: true },
      { name: "剩余栈", value: `[${stack.join(",")}]`, changed: false },
    ],
    visual: stackVisual(h, -1, stack, water, "结束"),
  });

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="双指针对撞接雨水示意">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">height = [0,1,0,2,1,0,1,3,2,1,2,1]，left=3，right=10</text>
  <line x1="60" y1="300" x2="700" y2="300" stroke="var(--border-color)" stroke-width="2"/>
  <rect x="60" y="260" width="44" height="40" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="110" y="220" width="44" height="80" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="160" y="260" width="44" height="40" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <g data-hotspot="hs-left">
    <rect x="210" y="180" width="44" height="120" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="232" y="172" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">left=3</text>
  </g>
  <rect x="260" y="220" width="44" height="80" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="310" y="260" width="44" height="40" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="360" y="220" width="44" height="80" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="410" y="140" width="44" height="160" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="460" y="220" width="44" height="80" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <rect x="510" y="260" width="44" height="40" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <g data-hotspot="hs-right">
    <rect x="560" y="220" width="44" height="80" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="582" y="212" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">right=10</text>
  </g>
  <rect x="610" y="260" width="44" height="40" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <g data-hotspot="hs-maxleft">
    <line x1="60" y1="180" x2="600" y2="180" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="90" y="174" font-size="12" fill="var(--accent)">maxLeft=2</text>
  </g>
  <g data-hotspot="hs-maxright">
    <line x1="60" y1="220" x2="700" y2="220" stroke="var(--algo-ptr-b)" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="630" y="214" font-size="12" fill="var(--algo-ptr-b)">maxRight=2</text>
  </g>
  <g data-hotspot="hs-water">
    <rect x="210" y="220" width="350" height="80" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/>
    <text x="385" y="268" text-anchor="middle" font-size="12" fill="var(--text-primary)">已结算 water=6（阴影为已接水区）</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="为什么只移动较矮一侧">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">关键论证：较矮一侧的水位已经确定，移动它不会丢最优解</text>
  <g data-hotspot="hs-short">
    <rect x="40" y="90" width="320" height="90" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="200" y="120" text-anchor="middle" font-size="14" fill="var(--text-primary)">矮侧：height[left] = 2</text>
    <text x="200" y="146" text-anchor="middle" font-size="12" fill="var(--text-secondary)">它决定水位上限 min(左最高, 右最高)</text>
    <text x="200" y="166" text-anchor="middle" font-size="11" fill="var(--text-muted)">无论右侧多高，这一格最多接 maxLeft - 2</text>
  </g>
  <g data-hotspot="hs-tall">
    <rect x="400" y="90" width="320" height="90" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="560" y="120" text-anchor="middle" font-size="14" fill="var(--text-primary)">高侧：height[right] = 8</text>
    <text x="560" y="146" text-anchor="middle" font-size="12" fill="var(--text-secondary)">它还可能遇到更高的柱子</text>
    <text x="560" y="166" text-anchor="middle" font-size="11" fill="var(--text-muted)">先移动它会丢掉“右侧更高”的信息</text>
  </g>
  <g data-hotspot="hs-counter">
    <rect x="40" y="206" width="680" height="60" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="232" text-anchor="middle" font-size="13" fill="var(--text-primary)">反例：若先移动高侧 right，maxRight 从 8 降到 3，后续矮柱的水位会被低估</text>
    <text x="380" y="252" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例如 [5,0,4] 先丢右端 4 就会把中间 0 的水位算成 0 而不是 4</text>
  </g>
  <g data-hotspot="hs-proof">
    <rect x="40" y="282" width="680" height="52" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="304" text-anchor="middle" font-size="13" fill="var(--text-primary)">结论：每步处理较矮一侧，该格水量 = maxSide - height，随后移动；两侧各最多走 n 步</text>
    <text x="380" y="324" text-anchor="middle" font-size="11" fill="var(--text-secondary)">这就是 O(n) 时间、O(1) 空间的双指针正确性来源</text>
  </g>
  <g data-hotspot="hs-water-level">
    <rect x="40" y="70" width="680" height="10" rx="4" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/>
    <text x="380" y="66" text-anchor="middle" font-size="11" fill="var(--text-secondary)">水位线 = min(maxLeft, maxRight)</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="单调栈结算凹槽">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">单调栈：height = [4,2,0,3,2,5]，i=5 时连续弹出结算</text>
  <g data-hotspot="hs-stack-bottom">
    <rect x="40" y="70" width="200" height="90" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="140" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈底：下标 0（高 4）</text>
    <text x="140" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最左边界，最后才被结算</text>
    <text x="140" y="140" text-anchor="middle" font-size="11" fill="var(--text-muted)">栈内高度从底到顶递减</text>
  </g>
  <g data-hotspot="hs-stack-left">
    <rect x="270" y="70" width="200" height="90" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="370" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">左边界：下标 4（高 2）</text>
    <text x="370" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">弹出底部后的新栈顶</text>
    <text x="370" y="140" text-anchor="middle" font-size="11" fill="var(--text-muted)">left = stack[-1]</text>
  </g>
  <g data-hotspot="hs-stack-width">
    <rect x="500" y="70" width="220" height="90" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="610" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">右边界：i=5（高 5）</text>
    <text x="610" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">宽度 = i - left - 1</text>
    <text x="610" y="140" text-anchor="middle" font-size="11" fill="var(--text-muted)">例题中 5 - 4 - 1 = 0</text>
  </g>
  <g data-hotspot="hs-stack-level">
    <rect x="40" y="190" width="680" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">净高 = min(height[left], height[i]) - height[bottom]</text>
    <text x="380" y="242" text-anchor="middle" font-size="12" fill="var(--text-secondary)">例子：min(2, 5) - 0 = 2，若宽度为 3 则这一层接 6 单位水</text>
  </g>
  <g data-hotspot="hs-stack-water">
    <rect x="40" y="280" width="680" height="52" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="302" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个下标最多入栈、出栈各一次，总时间 O(n)，空间 O(n)</text>
    <text x="380" y="322" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[4,2,0,3,2,5] 最终接水 9 单位</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="前后缀最大值数组">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">height = [4,2,0,3,2,5]，leftMax = [4,4,4,4,4,5]</text>
  <g data-hotspot="hs-prefix">
    <text x="60" y="90" font-size="13" fill="var(--text-primary)">leftMax（从左往右取最大）</text>
    <rect x="60" y="100" width="100" height="46" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="110" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="170" y="100" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="220" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="280" y="100" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="330" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="390" y="100" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="440" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="500" y="100" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="550" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="610" y="100" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="660" y="129" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <g data-hotspot="hs-suffix">
    <text x="60" y="190" font-size="13" fill="var(--text-primary)">rightMax（从右往左取最大）</text>
    <rect x="60" y="200" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="110" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="170" y="200" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="220" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="280" y="200" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="330" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="390" y="200" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="440" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="500" y="200" width="100" height="46" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="550" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="610" y="200" width="100" height="46" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="660" y="229" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <g data-hotspot="hs-min">
    <rect x="60" y="272" width="300" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="210" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">水位 = min(leftMax[i], rightMax[i])</text>
    <text x="210" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两侧较矮者才是真正的天花板</text>
  </g>
  <g data-hotspot="hs-water-cell">
    <rect x="380" y="272" width="340" height="54" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="550" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">本格接水 = 水位 - height[i]</text>
    <text x="550" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例：i=2 时 min(4,5) - 0 = 4 单位</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0042",
  number: 42,
  title: "接雨水",
  difficulty: "困难",
  categoryId: "two-pointers",
  order: 7,
  oneLiner: "每一格的水位由左右两侧最高柱子的较小者决定；双指针、前后缀与单调栈都能在线性或近线性内算清。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定 n 个非负整数表示每根柱子的高度，柱子宽度都是 1，想象下雨后雨水填满所有凹槽，请计算一共能接住多少单位的水。水会从两端流走，所以下标 0 和 n-1 上方永远存不住水；每个位置的水面高度由它左右两侧最高柱子的<strong>较小者</strong>决定。</p><p>答案是一个整数。柱子可能有 0 高、也可能全一样高，这些都对应不同边界。</p>",
    examples: [
      {
        input: "height = [0,1,0,2,1,0,1,3,2,1,2,1]",
        output: "6",
        explanation:
          "下标 2（高 0）左右最高分别是 1 与 3，水位 1，接 1；下标 4 接 1；下标 5 左右最高 2 与 3，水位 2，接 2；下标 6 接 1；下标 9 接 1。合计 1+1+2+1+1 = 6。",
      },
      {
        input: "height = [4,2,0,3,2,5]",
        output: "9",
        explanation:
          "下标 1（高 2）水位 min(4,5)=4，接 2；下标 2（高 0）接 4；下标 3（高 3）接 1；下标 4（高 2）接 2。合计 2+4+1+2 = 9。",
      },
      {
        input: "height = [6,5,4,3,2,1]",
        output: "0",
        explanation:
          "高度单调递减，每一格右侧都没有比它更高的柱子兜底，水会顺着右边流走；任何位置的水位都不超过自身柱高，所以接水为 0。",
      },
    ],
    constraints: [
      "1 <= n <= 2 * 10^4：柱子数量上万，O(n²) 的逐格向两侧找最高会到 4 亿次，需要 O(n) 或 O(n log n) 的做法。",
      "0 <= height[i] <= 10^5：柱子可以是 0（纯凹地），也可以很高；水位计算要用 min 而不是 max，否则会高估。",
      "宽度恒为 1：每格的接水量就是“水位减柱高”，答案等于所有格子接水量之和。",
      "两端不能存水：下标 0 与 n-1 外侧没有柱子，水位等于自身高度，接水必为 0。",
      "动画演示限制 16 根柱子：帧数有上限，但三种算法对 2 万根柱子同样成立。",
    ],
    terms: [
      "水位：某一格上方水面的高度，等于左右两侧最高柱子的较小值。",
      "凹槽：左右都有更高柱子、中间较低的区间，是接水的必要条件。",
      "maxLeft / maxRight：从左/右扫到目前为止遇到的最高柱子。",
      "单调栈：栈内下标对应的高度从底到顶递减，用来发现“右边界更高”的凹槽。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：题目按“每根柱子上面能存多少水”求和，关键词是凹槽、两侧最高、min；先想清楚单格公式 water[i] = min(leftMax[i], rightMax[i]) - height[i]。",
    "第 2 层 · 不变量（invariant）：双指针时，[0,left) 的最高是 maxLeft、(right,n-1] 的最高是 maxRight；较矮一侧的水位已经由已知最大值确定，移动它不会影响另一侧，也不会丢最优解。",
    "第 3 层 · 结构（structure）：三种载体任选其一：双指针（O(1) 空间）、前后缀数组（O(n) 空间、最直观）、单调栈（按凹槽结算、适合“柱状图最大矩形”一类题）。",
  ],

  analogyHtml:
    "<p>生活类比：一排高低不同的城墙围出山谷，下雨时水会积在低处，但从两端开口流走。对任意一段墙，水面高度由“左右两侧较矮的那堵墙”决定：如果左边只有 2 米、右边有 8 米，水最多积到 2 米。于是我们只要盯住较矮的一侧，先把它那一格的水算清楚，再往里走；高的一侧先留着，因为里面可能还有更高的墙。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每格向两侧找最高</div><div class=\"compare-body\"><ul><li>对每个 i，分别向左、向右扫一遍求最高，再算 min - height[i]。</li><li>时间 O(n²)：n=20000 时约 4 亿次比较，还要重复扫描同一段。</li><li>思路直白，但没有复用“已经见过的最高值”，信息被反复丢弃。</li></ul><div class=\"compare-highlight\">冗余来源：每个 i 都重新扫描两侧，而最高值可以边走边维护。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：双指针一次扫描</div><div class=\"compare-body\"><ul><li>left、right 从两端出发，维护 maxLeft、maxRight，每步处理较矮的一侧。</li><li>时间 O(n)、空间 O(1)：每根柱子恰好被访问一次。</li><li>前后缀数组版本是同一公式的直译，O(n) 空间更容易理解；单调栈则按凹槽结算，适合扩展题。</li></ul><div class=\"compare-highlight\">优化依据：较矮一侧的水位由已知最大值唯一确定，可以立即结算并丢弃。</div></div></div>",

  insightHtml:
    "<p>状态定义：对每个下标 i，水位 = min(leftMax[i], rightMax[i])，其中 leftMax[i] = max(height[0..i])、rightMax[i] = max(height[i..n-1])。</p><p>双指针转移：left 与 right 相向而行，maxLeft 只统计 [0,left] 的最高，maxRight 只统计 [right,n-1] 的最高。若 height[left] &lt;= height[right]，则 maxLeft &lt;= maxRight 必然成立（右侧至少有一个不矮于左柱的柱子），所以 left 处的水位 = maxLeft - height[left]，可以立即结算。</p><p>反例提醒：如果先移动较高一侧，maxRight 会提前丢掉右侧更高的可能，后续矮柱被低估，例如 [5,0,4] 会在第一步就把 4 丢掉，把中间 0 的水算成 0。</p>",

  proofHtml:
    "<p>初始化：left=0、right=n-1，maxLeft=maxRight=0，区间外没有柱子，两个最大值都正确。</p><p>保持：假设当前 maxLeft、maxRight 分别是 [0,left] 与 [right,n-1] 的真实最高。若 height[left] &lt;= height[right]，则 maxLeft &lt;= max(height[right], maxRight) = maxRight（因为 height[right] 在右区间内），于是 left 处的水位 min(maxLeft,maxRight)=maxLeft 已被确定，结算 maxLeft-height[left] 后 left 右移是安全的。反之对 right 同理。</p><p>终止：left 与 right 相遇时，每根柱子都被处理过一次，且每次结算都用到了真实水位，所以 water 等于所有格子接水量之和，即正确答案。</p>",

  walkthroughHtml:
    "<ol><li>height=[0,1,0,2,1,0,1,3,2,1,2,1]，left=0、right=11、maxLeft=maxRight=0、water=0。</li><li>0 &lt;= 1：maxLeft=max(0,0)=0，接 0，left=1。</li><li>1 &lt;= 1：maxLeft=1，接 0，left=2。</li><li>0 &lt;= 1：maxLeft=1，接 1，left=3，water=1。</li><li>2 &gt; 1：maxRight=1，接 0，right=10。</li><li>2 &lt;= 2：maxLeft=2，接 0，left=4。</li><li>1 &lt;= 2：maxLeft=2，接 1，left=5，water=2。</li><li>0 &lt;= 2：maxLeft=2，接 2，left=6，water=4；随后 1 接 1，left=7，water=5。</li><li>3 &gt; 2：maxRight=2，接 1（right=9）、0（right=8），water=6，最终 left=right=7，返回 6。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（双指针版本）",
    best: "O(n)：无论柱形如何都要扫完。",
    worst: "O(n)：每根柱子最多被 left 或 right 访问一次。",
    amortized: "O(n)：前后缀版本三次线性扫描，单调栈每个下标入栈出栈各一次。",
    reason: "双指针只移动 left/right 共 n-1 次，每次常数运算；额外空间只有 4 个变量。前后缀版本需要两个长度 n 的数组，单调栈最坏 O(n) 栈空间。",
    prerequisites: ["数组非负", "宽度为 1", "两端开口"],
    signals: ["按柱接水", "左右最高", "单调栈", "逐柱计算"],
  },

  figures: [
    {
      id: "fig-water-level",
      title: "水位由较矮一侧决定",
      instruction: "切换“双指针 / 为什么只移矮侧”视角，点击热点查看 maxLeft、maxRight 与水位的关系，并拖动前后对比滑杆观察移动前后。",
      caption: "水位 = min(左侧最高, 右侧最高)，较矮一侧的水位先被确定。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-pointers",
          label: "双指针：左右最大值",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-left",
              title: "左指针 left=3",
              detail: "left 指向下标 3，柱高 2，是当前待结算的格子。它左侧 [0,3] 的最高是 maxLeft=2，右侧 [3,11] 的最高是 maxRight=2，所以这一格水位为 min(2,2)=2，正好等于柱高，接水 0 单位。",
            },
            {
              id: "hs-right",
              title: "右指针 right=10",
              detail: "right 指向下标 10，柱高 2。右指针只在右柱更矮时左移；本例 left 与 right 高度相等，按规则处理 left，保证相等时也只会动一侧，指针不会相撞。",
            },
            {
              id: "hs-maxleft",
              title: "maxLeft=2",
              detail: "maxLeft 是 [0,left] 内见过的最高柱，下标 7 的 3 还不属于左区间，所以此时是 2。它只会增大，永不减小；每轮用 max(maxLeft, height[left]) 更新，结算 left 时直接把 maxLeft 当作水位上限。",
            },
            {
              id: "hs-maxright",
              title: "maxRight=2",
              detail: "maxRight 是 [right,n-1] 内见过的最高柱。right=10 时区间是 [10,11]，最高为 2；随着 right 左移，它可能变大，但绝不减小，这是“水位不会回头”的关键。",
            },
            {
              id: "hs-water",
              title: "已结算 water=6",
              detail: "阴影是已经结算过的区间，累计 6 单位：下标 2 接 1、4 接 1、5 接 2、6 接 1、9 接 1。每个位置只结算一次，所以总和就是最终答案 6。",
            },
          ],
          beforeAfter: {
            beforeLabel: "移动前",
            afterLabel: "移动后",
            sliderLabel: "拖动滑杆对比 left 移动前后的指针与水位",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"移动前\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">移动前：left=3（高 2），right=10（高 2），maxLeft=2，maxRight=2</text><rect x=\"200\" y=\"140\" width=\"60\" height=\"140\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\" stroke-width=\"2\"/><text x=\"230\" y=\"130\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--algo-ptr-a)\">left=3</text><rect x=\"520\" y=\"140\" width=\"60\" height=\"140\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\" stroke-width=\"2\"/><text x=\"550\" y=\"130\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--algo-ptr-b)\">right=10</text><rect x=\"200\" y=\"140\" width=\"380\" height=\"80\" fill=\"var(--algo-window-fill)\" stroke=\"var(--algo-window-stroke)\"/><text x=\"380\" y=\"186\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">水位 2，本格接水 0，water=6</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"移动后\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">移动后：left=4（高 1），maxLeft=max(2,2)=2，water 仍为 6</text><rect x=\"280\" y=\"180\" width=\"60\" height=\"100\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\" stroke-width=\"2\"/><text x=\"310\" y=\"170\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--algo-ptr-a)\">left=4</text><rect x=\"520\" y=\"140\" width=\"60\" height=\"140\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\" stroke-width=\"2\"/><text x=\"550\" y=\"130\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--algo-ptr-b)\">right=10</text><rect x=\"280\" y=\"180\" width=\"300\" height=\"40\" fill=\"var(--algo-window-fill)\" stroke=\"var(--algo-window-stroke)\"/><text x=\"430\" y=\"206\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">下一格水位 2，预计接水 1</text></svg>",
          },
        },
        {
          id: "mode-why-short",
          label: "为什么只移动较矮一侧",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-short",
              title: "矮侧水位已确定",
              detail: "当 height[left]=2 小于等于 height[right]=8 时，左区间的最高 maxLeft 一定不超过右区间最高 maxRight，因此 left 处水位就是 maxLeft，与右侧以后怎么变无关，可以立即结算。",
            },
            {
              id: "hs-tall",
              title: "高侧仍有希望",
              detail: "右侧柱高 8 只是当前右端，右侧内部还可能有更矮或更高的柱子；先移动高侧会让 maxRight 变小，可能把后面的水位算低，所以高侧必须留着当“兜底墙”。",
            },
            {
              id: "hs-counter",
              title: "反例 [5,0,4]",
              detail: "若先移动右端的 4，maxRight 从 4 变成 0，中间 0 的水位会被算成 min(5,0)-0=0，而正确水位是 min(5,4)=4。错误顺序直接少算 4 单位水，说明“只移矮侧”不是可选项而是正确性要求。",
            },
            {
              id: "hs-proof",
              title: "正确性总结",
              detail: "每步结算较矮一侧后丢掉该端点，被丢掉的格子水位已被两个真实最大值确定，不可能再变。两侧合计最多走 n-1 步，因此时间 O(n)、空间 O(1)。",
            },
            {
              id: "hs-water-level",
              title: "水位线",
              detail: "水位线画在 min(maxLeft,maxRight) 的高度上，本例为 min(2,2)=2；它只会由较矮一侧的最大值决定。若左矮，水位就是 maxLeft；若右矮，水位就是 maxRight，两种情况都不会用到尚未扫描的柱子。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-three-solutions",
      title: "三种解法：双指针 / 前后缀 / 单调栈",
      instruction: "切换“单调栈 / 前后缀数组”视角，点击热点对比不同数据结构维护“左右最高”的方式。",
      caption: "同一水位公式的三种实现：双指针省空间，前后缀最直观，单调栈按凹槽结算。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-stack",
          label: "单调栈：按凹槽结算",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-stack-bottom",
              title: "栈底 0:4",
              detail: "栈底保存下标 0、高度 4，是整个数组最左的兜底墙。单调栈从底到顶高度递减，所以栈底永远是最高的“左边界”，最后才会被弹出。",
            },
            {
              id: "hs-stack-left",
              title: "左边界 4:2",
              detail: "弹出底部后新栈顶是下标 4、高度 2，它成为凹槽的左边界。若弹出后栈空，说明左边没有更高的墙，这一格的水会流走，直接 break。",
            },
            {
              id: "hs-stack-width",
              title: "右边界与宽度",
              detail: "当前 i=5、高度 5 是右边界，宽度 = i - left - 1。例如 left=4、i=5 时宽度为 0，说明左右相邻、没有可积水的格子；若 left=2、i=5 则宽度为 2，对应下标 3 与 4 两个格子。",
            },
            {
              id: "hs-stack-level",
              title: "净高公式",
              detail: "净高 = min(height[left], height[i]) - height[bottom]。底越高、两侧越矮，净高越小；若底高 2、左高 2、右高 5，则净高 = min(2,5) - 2 = 0，这一层不加水；底高 0 时同一凹槽可以加 2 层水。",
            },
            {
              id: "hs-stack-water",
              title: "复杂度与结果",
              detail: "每个下标最多入栈一次、出栈一次，总时间 O(n)，栈空间 O(n)。[4,2,0,3,2,5] 逐层结算后总接水为 9，与双指针版本完全一致；最坏情况如单调递减数组，栈里会同时存下全部 n 个下标。",
            },
          ],
        },
        {
          id: "mode-dp",
          label: "前后缀：两张最大值表",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-prefix",
              title: "leftMax 行",
              detail: "leftMax[0]=4，之后每格取 max(前一格, 当前柱高)，得到 [4,4,4,4,4,5]。它只依赖左边，一遍从左到右就能填完，时间复杂度 O(n)；与 rightMax 不同，它不受右侧影响，可以先独立填完。",
            },
            {
              id: "hs-suffix",
              title: "rightMax 行",
              detail: "rightMax[n-1]=5，从右往左取 max，得到 [5,5,5,5,5,5]。它只依赖右边，与 leftMax 完全对称；两行都填完后，任意下标 i 都有确定的左右最高，公式不再需要边界特判。",
            },
            {
              id: "hs-min",
              title: "min 取水位",
              detail: "水位 = min(leftMax[i], rightMax[i])。以 i=2 为例：min(4,5)=4，两侧较矮的是左边 4，所以水面不会超过 4，哪怕右边有 5 米高的墙；若两侧相等，例如 [2,0,2]，水位就是 2，中间 0 高柱接 2 单位。",
            },
            {
              id: "hs-water-cell",
              title: "本格接水",
              detail: "本格接水 = 水位 - height[i]。i=1 时 min(4,5)-2=2；i=2 时 4-0=4；i=3 时 4-3=1；i=4 时 4-2=2。全部逐格相加 0+2+4+1+2+0 = 9，与单调栈、双指针三种实现完全一致。这个公式对每根柱子都成立，最左和最右的边界柱子因为水位等于自身高度而贡献 0。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-two-pointers",
      title: "双指针：维护 maxLeft / maxRight，每步结算较矮一侧",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示接雨水的主解法：left、right 相向而行，比较两侧柱高后只处理较矮的一侧，更新该侧最大值、结算本格水量并移动指针。每帧显示柱高、两侧最大值、累计水量与条形水位，最后返回总接水量。与 contrast 场景相比，本场景只用一个数组和常数变量。",
      presets: [
        { label: "常规：经典柱形", value: "0,1,0,2,1,0,1,3,2,1,2,1", explanation: "LeetCode 原样例，答案 6，左右两侧都会轮到，能完整观察两种分支。" },
        { label: "边界：两端高墙", value: "4,2,0,3,2,5", explanation: "两端分别为 4 和 5，中间有 0 与 2，答案 9；重点观察 0 高柱接 4 单位水。" },
        { label: "反直觉：单调递减", value: "6,5,4,3,2,1", explanation: "看起来像大坑，但右侧一路走低、没有兜底墙，答案 0；说明“有低洼”不等于“能接水”。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，至少 1 根柱子，例如：0,1,0,2,1,0,1,3,2,1,2,1",
        placeholder: "例如：4,2,0,3,2,5",
        example: "4,2,0,3,2,5",
        limits: "1~16 根柱子，每根 0~10000；空串、负数、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0042Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "左右指针从两端出发。",
          3: "两侧历史最高初始为 0。",
          5: "指针相遇即结束。",
          6: "较矮一侧决定水位，先处理它。",
          7: "更新左侧最高。",
          8: "水位减柱高就是本格接水。",
          9: "结算后左指针右移。",
          11: "右侧对称地更新最高。",
          12: "本格接水累加。",
          13: "右指针左移。",
        },
        js: {
          2: "left 从 0 开始。",
          3: "right 从末尾开始。",
          7: "循环直到两指针相遇。",
          8: "比较两侧柱高。",
          9: "更新 maxLeft。",
          10: "累加本格接水。",
          11: "左指针右移。",
          13: "更新 maxRight。",
          14: "累加右侧接水。",
          15: "右指针左移。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：maxLeft 是 [0,left] 的最高、maxRight 是 [right,n-1] 的最高；已结算格子的水位不会再变化。",
      quizPromptCount: 1,
      ariaLabel: "接雨水双指针动画舞台：条形图、左右最大值与累计水量。",
    },
    {
      id: "scene-contrast-prefix-suffix",
      title: "对照：前后缀最大值数组，逐格套公式",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "用两层辅助行演示前后缀做法：先从左右各扫一遍得到 leftMax 与 rightMax，再逐格计算 min(左,右)-柱高。每帧都能看到两张最大值表的变化，最后与双指针的 O(1) 空间做对比，说明“公式相同、空间不同”。",
      presets: [
        { label: "常规：经典柱形", value: "0,1,0,2,1,0,1,3,2,1,2,1", explanation: "答案 6，左右最大值表都非平凡，适合观察 min 的来源。" },
        { label: "边界：两端高墙", value: "4,2,0,3,2,5", explanation: "答案 9，左表几乎恒为 4，右表几乎恒为 5，0 高柱贡献最大。" },
        { label: "反直觉：阶梯下降", value: "6,5,4,3,2,1", explanation: "答案 0，右表一路等于 6，但每格 min 都等于自身柱高，接水全为 0。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，例如：0,1,0,2,1,0,1,3,2,1,2,1",
        placeholder: "例如：0,1,0,2,1,0,1,3,2,1,2,1",
        example: "0,1,0,2,1,0,1,3,2,1,2,1",
        limits: "1~16 根柱子，每根 0~10000；非法输入返回 ok:false。",
      },
      parseInput: parseLc0042Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          5: "leftMax 数组，长度 n。",
          6: "rightMax 数组，长度 n。",
          8: "从左往右填左表。",
          11: "从右往左填右表。",
          13: "water 从 0 开始。",
          15: "逐格套 min 公式。",
          16: "返回总接水。",
        },
        js: {
          4: "左表初始化。",
          5: "右表初始化。",
          7: "左表正向扫描。",
          11: "右表反向扫描。",
          14: "water 初始化。",
          16: "逐格累加 min 公式。",
          18: "返回答案。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：填表时 leftMax[i] 是 [0,i] 的最高、rightMax[i] 是 [i,n-1] 的最高，逐格公式不会用到未填的部分。",
      quizPromptCount: 1,
      ariaLabel: "接雨水前后缀对照舞台：柱形数组与 leftMax、rightMax 两行辅助值。",
    },
    {
      id: "scene-variant-monotonic-stack",
      title: "变式：单调栈按凹槽结算",
      kind: "variant",
      visualizerType: "stack-queue",
      summary:
        "第三视角用单调栈解决同一道题：栈中保存下标且高度递减，遇到更高的右柱就弹出栈顶作为凹槽底部，用新栈顶作左边界结算“宽度 × 净高”。每帧显示栈内容、当前下标与累计水量，帮助理解“按凹槽”而非“按格子”的思维。",
      presets: [
        { label: "常规：经典柱形", value: "0,1,0,2,1,0,1,3,2,1,2,1", explanation: "答案 6，会多次弹出并结算，是观察凹槽宽高的最佳样例。" },
        { label: "边界：两端高墙", value: "4,2,0,3,2,5", explanation: "答案 9，最后 i=5 会连续弹出多个下标，能看清左边界逐步左移。" },
        { label: "反直觉：单调递减", value: "6,5,4,3,2,1", explanation: "答案 0，永远没有更高的右柱，栈一直增长、一次都不结算。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，例如：4,2,0,3,2,5",
        placeholder: "例如：4,2,0,3,2,5",
        example: "4,2,0,3,2,5",
        limits: "1~16 根柱子，每根 0~10000；非法输入返回 ok:false。",
      },
      parseInput: parseLc0042Input,
      code: { py: PY_VARIANT, js: JS_VARIANT },
      lineNotes: {
        py: {
          2: "栈保存下标。",
          5: "右柱更高时持续弹出。",
          6: "弹出栈顶作为凹槽底。",
          7: "栈空说明左边没有兜底墙。",
          9: "新栈顶是左边界。",
          10: "宽度由左右边界下标决定。",
          11: "净高取两侧较矮者减底高。",
          12: "累加这一层的水。",
          13: "当前下标入栈。",
        },
        js: {
          2: "栈初始化。",
          5: "比较右柱与栈顶。",
          6: "弹出凹槽底。",
          7: "栈空则无法接水。",
          9: "取左边界。",
          10: "计算宽度。",
          11: "计算净高。",
          12: "累加水量。",
          14: "入栈等待右边界。",
        },
      },
      generateSteps: variantSteps,
      invariantText: "不变量：栈内下标对应的高度从底到顶严格递减；每个弹出的下标都找到了右边界并结算完毕。",
      quizPromptCount: 1,
      ariaLabel: "接雨水单调栈变式舞台：输入柱形、栈容器与累计水量。",
    },
  ],

  pitfalls: [
    {
      title: "把水位写成 max(左高, 右高)",
      badHtml: "<p>错误做法：water += max(leftMax, rightMax) - height[i]。</p>",
      goodHtml: "<p>正确做法：water += min(leftMax, rightMax) - height[i]。</p>",
      badCode: "water += Math.max(leftMax[i], rightMax[i]) - height[i];",
      goodCode: "water += Math.min(leftMax[i], rightMax[i]) - height[i];",
      why: "水会从较低的一侧溢出，水位只能到较矮的那堵墙；用 max 会把水算到高墙之上，[4,2,0,3,2,5] 会把 0 高柱算成 5 而不是 4。",
    },
    {
      title: "双指针时先移动较高一侧",
      badHtml: "<p>错误做法：不管哪边高，固定先移动 left。</p>",
      goodHtml: "<p>正确做法：比较 height[left] 与 height[right]，只处理较矮的一侧。</p>",
      badCode: "while (left < right) {\n  maxLeft = Math.max(maxLeft, height[left]);\n  water += maxLeft - height[left];\n  left += 1; // 右柱更矮时也动左指针，水位可能被高估或低估\n}",
      goodCode: "while (left < right) {\n  if (height[left] <= height[right]) {\n    maxLeft = Math.max(maxLeft, height[left]);\n    water += maxLeft - height[left];\n    left += 1;\n  } else {\n    maxRight = Math.max(maxRight, height[right]);\n    water += maxRight - height[right];\n    right -= 1;\n  }\n}",
      why: "只有较矮一侧的水位被两侧最大值确定；移动较高一侧会提前改变另一侧的最大值，导致后续水位算错，例如 [5,0,4] 会少算 4 单位。",
    },
    {
      title: "单调栈忘记判断栈空",
      badHtml: "<p>错误做法：弹出后直接 stack[stack.length-1] 当左边界。</p>",
      goodHtml: "<p>正确做法：弹出后若栈空就 break，说明左边没有更高的墙。</p>",
      badCode: "const bottom = stack.pop();\nconst left = stack[stack.length - 1]; // 栈空时 left 是 undefined\nwater += (i - left - 1) * (Math.min(height[left], height[i]) - height[bottom]);",
      goodCode: "const bottom = stack.pop();\nif (stack.length === 0) break;\nconst left = stack[stack.length - 1];\nwater += (i - left - 1) * (Math.min(height[left], height[i]) - height[bottom]);",
      why: "栈空意味着左侧没有兜底墙，水会流出边界；此时下标为 -1 会得到 NaN 或错误宽度，必须直接结束本层结算。",
    },
  ],

  interview: [
    {
      question: "双指针接雨水为什么可以 O(1) 空间？",
      answer: "因为每次只结算较矮的一侧，而这一侧的水位只依赖已知的该侧最大值；较高一侧的最大值还没用到，所以不需要提前存下整张前后缀表。",
      followUp: "如果要求同时输出每一格的接水量而不是总和，双指针还够用吗？",
    },
    {
      question: "单调栈版本和双指针版本分别适合什么场景？",
      answer: "单调栈按凹槽结算，天然适合“柱状图中最大矩形”“接雨水 II 的二维扩展”等需要左右边界的题；双指针适合一维且只求和、追求 O(1) 空间的场景。",
      followUp: "二维接雨水（Trapping Rain Water II）为什么需要用最小堆？",
    },
    {
      question: "如果柱子宽度不全是 1，公式怎么改？",
      answer: "每格的接水量要乘宽度：water += (min(leftMax,rightMax) - height[i]) * width[i]；双指针仍然成立，只是结算时要带上下标差或宽度数组。",
      followUp: "宽度不等时单调栈的宽度计算要注意什么？",
    },
  ],

  quiz: [
    {
      question: "某一格的水位由什么决定？",
      options: ["左右两侧最高柱子的较大者", "左右两侧最高柱子的较小者", "当前柱子的高度", "整根数组的最大值"],
      answerIndex: 1,
      explanation: "水会从较矮的一侧溢出，所以水位 = min(leftMax, rightMax)，再减去柱高才是接水量。",
    },
    {
      question: "双指针版本中，height[left] <= height[right] 时应？",
      options: ["移动 right", "移动 left 并更新 maxLeft", "同时移动两侧", "直接返回 water"],
      answerIndex: 1,
      explanation: "左柱更矮，左格水位由 maxLeft 确定，可以立即结算并右移 left。",
    },
    {
      question: "前后缀做法的时间与空间复杂度是？",
      options: ["O(n) / O(1)", "O(n) / O(n)", "O(n²) / O(1)", "O(log n) / O(n)"],
      answerIndex: 1,
      explanation: "三次线性扫描 O(n)，但需要 leftMax 与 rightMax 两个长度 n 的数组，空间 O(n)。",
    },
    {
      question: "单调栈中弹出栈顶后栈为空，意味着？",
      options: ["右侧还有更高的墙", "左侧没有兜底墙，这一格接不了水", "栈已满", "必须重新入栈"],
      answerIndex: 1,
      explanation: "栈空说明弹出的是最左的柱子，左边没有更高边界，宽度和净高都无从谈起，应该 break。",
    },
    {
      question: "height = [6,5,4,3,2,1] 的接水量是？",
      options: ["0", "5", "10", "15"],
      answerIndex: 0,
      explanation: "高度单调递减，右侧一路更低，没有任何格子两侧都被更高柱子夹住，水位等于柱高，接水为 0。",
    },
  ],

  relatedProblems: [
    { id: "lc0011", reason: "盛最多水的容器同样用左右挡板与 min 高度，可以对比“面积”与“水位”两种公式。" },
    { id: "lc0015", reason: "三数之和也依赖排序后的双指针夹逼与“丢弃一侧”的单调性证明。" },
    { id: "lc0084", reason: "柱状图中最大的矩形与接雨水的单调栈思路同源，都在找左右更高的边界。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
