/* ==========================================================================
   lc0239.js — LeetCode Hot 100 内容模块（滑动窗口最大值）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0239Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入 ‘逗号分隔的整数 | 窗口大小 k’ 格式，例如：1,3,-1,-3,5,3,6,7 | 3" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：数组最多 30 个整数，窗口大小只写一个正整数。" };
    }
    const parts = s.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 ‘|’ 分隔数组与窗口大小 k，例如：1,3,-1,-3,5,3,6,7 | 3" };
    }
    const arrStr = parts[0].trim();
    const kStr = parts[1].trim();
    if (!arrStr) return { ok: false, error: "数组部分为空，请至少输入 2 个整数。" };
    if (!/^\d+$/.test(kStr)) return { ok: false, error: `窗口大小 "${kStr}" 无效，请输入正整数。` };
    const k = Number(kStr);
    const chunks = arrStr.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
    if (chunks.length < 2) return { ok: false, error: "数组至少需要 2 个整数。" };
    if (chunks.length > 30) return { ok: false, error: "数组最多 30 个整数，请缩短输入。" };
    for (const p of chunks) {
      if (!/^-?\d+$/.test(p)) return { ok: false, error: `整数 "${p}" 无效，请只输入整数。` };
    }
    const nums = chunks.map(Number);
    if (k < 1 || k > nums.length) {
      return { ok: false, error: `窗口大小 k=${k} 越界：必须满足 1 ≤ k ≤ ${nums.length}。` };
    }
    return { ok: true, data: { nums, k } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 ‘逗号分隔的整数 | 窗口大小 k’ 书写。" };
  }
}

/* ------------------------------ 工具 ------------------------------ */

function numsVisual(nums, states, windowRange, pointers, auxRows) {
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({ value, state: states[index] || "idle" })),
    pointers: pointers || [],
    windowRange,
    auxRows: auxRows || [],
  };
}

function dequeVisual(nums, dq, i, k, extraState) {
  const start = Math.max(0, i - k + 1);
  return {
    type: "stack-queue",
    inputArray: {
      items: nums.map((value, index) => ({
        value,
        state: index === i ? "active" : index >= start && index <= i ? "done" : "idle",
      })),
      pointers: [
        { index: i, name: "right", color: "a" },
        { index: start, name: "left", color: "b" },
      ],
      windowRange: { start, end: i, label: "窗口" },
    },
    containers: [
      {
        kind: "deque",
        title: "单调队列（存下标，值递减）",
        capacity: Math.max(4, k + 1),
        items: dq.map((idx, pos) => ({
          value: idx,
          subLabel: "值 " + nums[idx],
          state:
            pos === 0 && extraState === "expire"
              ? "error"
              : pos === dq.length - 1
                ? "active"
                : pos === 0
                  ? "done"
                  : "idle",
        })),
      },
    ],
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const { nums, k } = data;
  const n = nums.length;
  const steps = [];
  const dq = [];
  const result = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：空的双端队列",
    description: `nums 共有 ${n} 个数，窗口大小 k=${k}；单调队列 dq 初始为空，它只存下标，并且从队头到队尾对应的值严格递减。`,
    codeLines: { py: [4, 5], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "k", value: String(k), changed: true },
      { name: "dq", value: "[]", changed: true },
    ],
    visual: dequeVisual(nums, dq, -1, k),
    invariant: "不变量：dq 中的下标都在当前窗口内，且对应值从队头到队尾递减。",
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    const start = Math.max(0, i - k + 1);
    push({
      title: `右指针扩入 i=${i}，x=${x}`,
      description: `右指针 i=${i}，读入 nums[${i}]=${x}；当前窗口范围为 [${start}, ${i}]，先准备维护队列的单调性。`,
      codeLines: { py: [6], js: [4, 5] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "dq", value: JSON.stringify(dq), changed: false },
      ],
      visual: dequeVisual(nums, dq, i, k),
    });

    while (dq.length && nums[dq[dq.length - 1]] <= x) {
      const back = dq[dq.length - 1];
      const backVal = nums[back];
      dq.pop();
      push({
        title: `弹出队尾下标 ${back}（值 ${backVal}）`,
        description: `队尾下标 ${back} 的值 ${backVal} ≤ 新元素 ${x}，它不可能再成为任何包含 ${i} 的窗口最大值，因此弹出；dq 变为 ${JSON.stringify(dq)}。`,
        codeLines: { py: [7, 8], js: [6, 7] },
        variables: [
          { name: "back", value: String(back), changed: true },
          { name: "nums[back]", value: String(backVal), changed: true },
          { name: "dq", value: JSON.stringify(dq), changed: true },
        ],
        visual: dequeVisual(nums, dq, i, k, "expire"),
      });
    }

    dq.push(i);
    push({
      title: `下标 ${i} 入队尾`,
      description: `把下标 ${i}（值 ${x}）压入队尾；此时 dq = ${JSON.stringify(dq)}，对应值依次为 ${dq.map((idx) => nums[idx]).join(", ")}，保持递减。`,
      codeLines: { py: [9], js: [9] },
      variables: [
        { name: "dq", value: JSON.stringify(dq), changed: true },
        { name: "队头值", value: String(nums[dq[0]]), changed: false },
      ],
      visual: dequeVisual(nums, dq, i, k),
    });

    if (dq[0] <= i - k) {
      const old = dq.shift();
      push({
        title: `队头下标 ${old} 越界，弹出`,
        description: `队头下标 ${old} ≤ i-k = ${i - k}，说明它已经滑出窗口 [${start}, ${i}]，必须从队头弹出；dq 变为 ${JSON.stringify(dq)}。`,
        codeLines: { py: [10, 11], js: [10, 11] },
        variables: [
          { name: "i - k", value: String(i - k), changed: true },
          { name: "弹出下标", value: String(old), changed: true },
          { name: "dq", value: JSON.stringify(dq), changed: true },
        ],
        visual: dequeVisual(nums, dq, i, k, "expire"),
      });
    }

    if (i >= k - 1) {
      const maxVal = nums[dq[0]];
      result.push(maxVal);
      push({
        title: `记录窗口 [${start}, ${i}] 最大值 ${maxVal}`,
        description: `窗口已满 ${k} 个元素，队头下标 ${dq[0]} 的值 ${maxVal} 就是窗口 [${start}, ${i}] 的最大值，写入结果；result = [${result.join(", ")}]。`,
        codeLines: { py: [12, 13], js: [13, 14] },
        variables: [
          { name: "窗口", value: `[${start}, ${i}]`, changed: true },
          { name: "最大值", value: String(maxVal), changed: true },
          { name: "result", value: `[${result.join(", ")}]`, changed: true },
        ],
        visual: dequeVisual(nums, dq, i, k),
        quizPrompt:
          i === k - 1
            ? {
                question: `第一个窗口 [0, ${k - 1}] 的最大值是 ${maxVal}，下一步右指针移到 ${k} 时，窗口最左侧的下标 ${0} 会怎样？`,
                options: ["如果它在队头，会被判越界并弹出", "它仍然留在队头，因为值最大", "整个队列会被清空"],
                answerIndex: 0,
                explanation: `窗口左端从 0 移到 1 后，下标 0 ≤ i-k = ${k - 1}，若它还在队头就必须弹出，这就是越界淘汰。`,
              }
            : undefined,
      });
    }
  }

  push({
    title: "遍历结束：返回全部窗口最大值",
    description: `右指针已经走到 i=${n - 1}，共产生 ${result.length} 个窗口最大值，result = [${result.join(", ")}]，算法结束。`,
    codeLines: { py: [14], js: [17] },
    variables: [
      { name: "result", value: `[${result.join(", ")}]`, changed: true },
      { name: "窗口数", value: String(result.length), changed: false },
    ],
    visual: dequeVisual(nums, dq, n - 1, k),
  });

  push({
    title: "不变量回顾",
    description: `整个过程中 dq 始终满足：下标单调递增、值单调递减、且队头就是当前窗口最大值；每个下标最多入队和出队各 ${1} 次，所以总操作数是 O(${n})。`,
    codeLines: { py: [4], js: [2] },
    variables: [
      { name: "总入队", value: String(n), changed: false },
      { name: "总弹出", value: `≤ ${n}`, changed: false },
    ],
    visual: dequeVisual(nums, dq, n - 1, k),
    invariant: "每个下标最多经历一次入队与一次出队，均摊 O(1)。",
  });

  return steps;
}

/* ------------------------------ 对照：暴力枚举 ------------------------------ */

function contrastGenerateSteps(data) {
  const { nums, k } = data;
  const n = nums.length;
  const steps = [];
  const result = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：暴力窗口扫描",
    description: `nums 共 ${n} 个数，k=${k}，共有 ${n - k + 1} 个窗口；暴力法对每个窗口都重新扫描 ${k} 个元素求最大值。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "窗口数", value: String(n - k + 1), changed: true },
      { name: "每窗扫描", value: String(k), changed: true },
    ],
    visual: numsVisual(nums, [], { start: 0, end: k - 1, label: "第 1 个窗口" }, [], [
      { title: "已得结果", items: [] },
    ]),
  });

  for (let start = 0; start + k <= n; start += 1) {
    push({
      title: `窗口 [${start}, ${start + k - 1}] 开始`,
      description: `第 ${start + 1} 个窗口是 [${start}, ${start + k - 1}]，暴力法把 cur 初始化为 nums[${start}]=${nums[start]}，准备逐个比较 ${k} 个数。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "start", value: String(start), changed: true },
        { name: "cur", value: String(nums[start]), changed: true },
      ],
      visual: numsVisual(
        nums,
        nums.map((_, idx) => (idx >= start && idx < start + k ? "active" : "idle")),
        { start, end: start + k - 1, label: "当前窗口" },
        [{ index: start, name: "start", color: "a" }]
      ),
    });

    let cur = nums[start];
    for (let j = start; j < start + k; j += 1) {
      const before = cur;
      cur = Math.max(cur, nums[j]);
      push({
        title: `比较 nums[${j}]=${nums[j]}`,
        description: `扫描窗口内下标 ${j}：当前最大值 cur=${before}，与 nums[${j}]=${nums[j]} 比较后 cur=${cur}${cur === before ? "（没有变大）" : "（更新为更大值）"}。`,
        codeLines: { py: [5, 6], js: [5, 6] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "nums[j]", value: String(nums[j]), changed: true },
          { name: "cur", value: String(cur), changed: cur !== before },
        ],
        visual: numsVisual(
          nums,
          nums.map((_, idx) => (idx === j ? "swap" : idx >= start && idx < start + k ? "active" : "idle")),
          { start, end: start + k - 1, label: "当前窗口" },
          [{ index: j, name: "j", color: "a" }]
        ),
        quizPrompt:
          start === 0 && j === start
            ? {
                question: `暴力法在窗口 [0, ${k - 1}] 内已经比较了下标 ${j}，下一步应该？`,
                options: ["继续比较窗口内下一个下标", "直接跳到下一个窗口", "把 cur 清零"],
                answerIndex: 0,
                explanation: "窗口还没扫完，必须把剩下 k-1 个元素都比较一遍，才能确定最大值。",
              }
            : undefined,
      });
    }

    result.push(cur);
    push({
      title: `记录第 ${start + 1} 个窗口最大值 ${cur}`,
      description: `窗口 [${start}, ${start + k - 1}] 扫描完毕，最大值是 ${cur}，追加到结果；result = [${result.join(", ")}]。`,
      codeLines: { py: [7], js: [8] },
      variables: [
        { name: "最大值", value: String(cur), changed: true },
        { name: "result", value: `[${result.join(", ")}]`, changed: true },
      ],
      visual: numsVisual(nums, [], { start, end: start + k - 1, label: "已完成窗口" }, [], [
        { title: "已得结果", items: result.map(String) },
      ]),
    });
  }

  push({
    title: "暴力法结束",
    description: `共扫描 ${(n - k + 1) * k} 次元素比较，结果 result = [${result.join(", ")}]；同样是正确答案，但每个元素被重复看了约 k 次。`,
    codeLines: { py: [8], js: [10] },
    variables: [
      { name: "比较次数", value: String((n - k + 1) * k), changed: true },
      { name: "result", value: `[${result.join(", ")}]`, changed: false },
    ],
    visual: numsVisual(nums, [], null, [], [{ title: "已得结果", items: result.map(String) }]),
  });

  push({
    title: "暴力法不变量回顾",
    description: `每个窗口的最大值都由 ${k} 次完整比较得到，不依赖上一个窗口的信息；所以最坏时间是 O(${n} × ${k}) = O(nk)，而单调队列只用了 O(n)。`,
    codeLines: { py: [5], js: [5] },
    variables: [
      { name: "时间复杂度", value: "O(nk)", changed: false },
    ],
    visual: numsVisual(nums, [], null, []),
  });

  return steps;
}

/* ------------------------------ 变式：越界下标淘汰 ------------------------------ */

function variantGenerateSteps(data) {
  const { nums, k } = data;
  const n = nums.length;
  const steps = [];
  const dq = [];
  const result = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "变式初始化：队列只放下标",
    description: `这次把注意力放在越界淘汰：dq 初始为空；窗口右端为 i 时，合法下标范围是 [i-k+1, i]，小于左端的队头必须弹出。`,
    codeLines: { py: [4, 5], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "k", value: String(k), changed: true },
      { name: "dq", value: "[]", changed: true },
    ],
    visual: dequeVisual(nums, dq, -1, k),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    while (dq.length && nums[dq[dq.length - 1]] <= x) {
      dq.pop();
    }
    dq.push(i);
    push({
      title: `i=${i} 入队后 dq=${JSON.stringify(dq)}`,
      description: `下标 ${i}（值 ${x}）入队，先保持值递减；此时 dq = ${JSON.stringify(dq)}，队头是 ${dq[0]}，它的值 ${nums[dq[0]]} 暂时是窗口内最大。`,
      codeLines: { py: [6, 7, 8, 9], js: [4, 5, 6, 7] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dq", value: JSON.stringify(dq), changed: true },
        { name: "队头值", value: String(nums[dq[0]]), changed: false },
      ],
      visual: dequeVisual(nums, dq, i, k),
    });

    if (dq[0] <= i - k) {
      const old = dq.shift();
      push({
        title: `越界淘汰：弹出 ${old}`,
        description: `窗口右端 i=${i}，左端是 i-k+1=${i - k + 1}；队头下标 ${old} 小于左端，说明它已经离开窗口，必须弹出，dq 变为 ${JSON.stringify(dq)}。`,
        codeLines: { py: [10, 11], js: [8, 9] },
        variables: [
          { name: "左端", value: String(i - k + 1), changed: true },
          { name: "弹出", value: String(old), changed: true },
          { name: "dq", value: JSON.stringify(dq), changed: true },
        ],
        visual: dequeVisual(nums, dq, i, k, "expire"),
        quizPrompt:
          i === k
            ? {
                question: `i=${i} 时窗口左端是 ${i - k + 1}，队头下标 ${old} 为什么必须弹出？`,
                options: ["它已经小于窗口左端，不再属于窗口", "它的值太小", "队列超过容量"],
                answerIndex: 0,
                explanation: `下标 ${old} 对应的元素位置已经滑出窗口，即使值很大也不能再作为当前窗口最大值。`,
              }
            : undefined,
      });
    }

    if (i >= k - 1) {
      result.push(nums[dq[0]]);
      push({
        title: `记录窗口最大值 ${nums[dq[0]]}`,
        description: `窗口 [${i - k + 1}, ${i}] 的最大值是队头下标 ${dq[0]} 的值 ${nums[dq[0]]}；result = [${result.join(", ")}]。`,
        codeLines: { py: [12, 13], js: [10, 11] },
        variables: [
          { name: "窗口", value: `[${i - k + 1}, ${i}]`, changed: true },
          { name: "最大值", value: String(nums[dq[0]]), changed: true },
        ],
        visual: dequeVisual(nums, dq, i, k),
      });
    }
  }

  push({
    title: "变式结束：答案与下标轨迹",
    description: `result = [${result.join(", ")}]；整个过程中每个下标最多入队一次、出队一次，越界判断只比较队头，因此总时间是 O(${n})。`,
    codeLines: { py: [14], js: [13] },
    variables: [
      { name: "result", value: `[${result.join(", ")}]`, changed: true },
      { name: "总操作", value: `${2 * n} 次以内`, changed: false },
    ],
    visual: dequeVisual(nums, dq, n - 1, k),
  });

  push({
    title: "变式不变量回顾",
    description: `任意时刻 dq 中下标都落在窗口 [i-k+1, i] 内，且值递减；越界淘汰只可能发生在队头，所以一次比较就能判断，均摊成本 O(${1})。`,
    codeLines: { py: [10], js: [8] },
    variables: [{ name: "均摊成本", value: "O(1)", changed: false }],
    visual: dequeVisual(nums, dq, n - 1, k),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0239",
  number: 239,
  order: 11,
  title: "滑动窗口最大值",
  difficulty: "困难",
  categoryId: "substring",
  estimatedTime: "50~80 分钟",
  signals: ["窗口最大值", "单调队列", "队头淘汰", "越界下标"],
  tags: ["单调队列", "滑动窗口", "数组"],
  relatedTopicIds: ["02-array-two-pointers", "05-monotonic-stack", "06-hash-table"],
  primaryVisualizer: "stack-queue",
  secondaryVisualizers: ["array"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0239",
  hrefHot: "problem.html?id=lc0239",
  dataFile: "hot100/data/lc0239.js",
  oneLiner: "用存下标的单调队列维护窗口最大值，每个元素只进出队一次，把 O(nk) 压成 O(n)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组 nums 和一个窗口大小 k，窗口从数组最左端开始，每次整体向右滑动一格。请输出每个窗口里的最大数，最终得到一列长度等于窗口数量的最大值。</p><p>窗口里可能有负数、重复值，k 也可能等于 1 或等于整个数组长度。暴力做法每滑一次就重新扫一遍窗口，慢在重复比较；本题要求用更聪明的方式复用上一次的结果。</p>",
    examples: [
      {
        input: "1,3,-1,-3,5,3,6,7 | 3",
        output: "[3,3,5,5,6,7]",
        explanation:
          "窗口依次为 [1,3,-1]、[3,-1,-3]、[-1,-3,5]、[-3,5,3]、[5,3,6]、[3,6,7]，对应最大值 3、3、5、5、6、7。",
      },
      {
        input: "9,8,7,6 | 2",
        output: "[9,8,7]",
        explanation: "数组整体递减，每个窗口的最大值都是左端元素；队列里始终只有一个下标，新元素无法淘汰旧的最大值。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：数组越长，暴力与单调队列的差距越明显。",
      "1 ≤ k ≤ nums.length：k 决定了窗口宽度；k=1 时每个元素都是窗口最大值，k=n 时答案只有一个。",
      "nums[i] 可以是任意整数：负数不能当成“空位”，比较时必须使用真实的数值。",
      "元素允许重复：相等时是否弹出一律按 ≤ 处理，保证队列中不会有值相同的冗余下标。",
    ],
    terms: [
      "滑动窗口：长度固定为 k、逐格右移的连续区间。",
      "单调队列：从队头到队尾元素值单调递减的双端队列。",
      "队头：队列最左端，也就是当前窗口最大值的下标。",
      "越界下标：小于窗口左端的下标，必须从队头淘汰。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>看到“固定长度窗口的最大值”且窗口不断右移，就要想到复用旧信息：不需要每个窗口都重新扫描一遍。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>维护一个存下标的双端队列，下标递增、对应值递减；队头永远是当前窗口最大值，队尾用来淘汰再也不可能成为最大值的元素。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>右指针扩入时先弹掉队尾所有不大于新值的下标，再把新下标入队；检查队头是否越界；窗口满 k 个后记录队头值。</p>",
  ],

  analogyHtml:
    "<p>生活类比：考虑排队购物的“VIP 候补名单”。新来的人如果比名单末尾的人更有资格，末尾那个人就永远轮不到优先位置，可以直接请出名单；而名单最前面的人一旦离开有效区域（窗口左移），也必须请走。</p><ul><li>名单最前面 = 队头 = 当前窗口最大值。</li><li>名单末尾被更强的新人淘汰 = 队尾弹出。</li><li>最前面的人过期 = 越界下标淘汰。</li></ul><p>配合第 1 张交互图“单调队列：队头与队尾的淘汰规则”一起看，能更直观地理解这三种动作。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个窗口重新扫描</div><div class=\"compare-body\"><ul><li>对每个窗口起点 start，遍历窗口内 k 个元素求最大值，比较次数约为 (n-k+1)×k。</li><li>相邻窗口只移动一格，却重复比较了 k-1 个相同元素，这是最大的冗余。</li></ul><div class=\"compare-highlight\">冗余来源：窗口之间大量重叠，旧最大值没有复用。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 单调队列：只保留候选人</div><div class=\"compare-body\"><ul><li>队列存下标，值从队头到队尾递减；队头就是当前窗口最大值。</li><li>每个下标最多入队一次、出队一次，总操作数 O(n)。</li><li>空间 O(k)，队列最长时保存 k 个下标。</li></ul><div class=\"compare-highlight\">优化依据：被更大值压住的下标永远不可能成为最大值，提前淘汰。</div></div></div>",

  insightHtml:
    "<p>核心思想：如果一个下标 j 在 i 的左边，且 nums[j] ≤ nums[i]，那么只要 i 还在窗口里，j 就永远不可能是最大值，可以直接删掉。于是队列里留下的是一串“值递减、下标递增”的候选人。</p><p>状态定义：dq 为下标双端队列。转移分三步：1）扩入 i 时，while 队尾值 ≤ nums[i] 就弹出；2）把 i 入队尾；3）若队头 ≤ i-k 则弹出队头（越界）。窗口满 k 个后，答案就是 nums[dq[0]]。</p><p>公式：窗口 [i-k+1, i] 的最大值 = nums[dq[0]]，因为队头是队列中最大的，而队列包含了所有“仍有可能成为最大值”的下标。</p>",
  proofHtml:
    "<p>初始化：dq 为空，还没有任何窗口，不变量“下标递增、值递减、全部在窗口内”成立。</p><p>保持：每次入队前弹掉队尾所有不大于新值的下标，它们被新值支配，不可能再成为最大值；入队后值仍然递减。队头若越界立即弹出，所以队列中剩余下标都在窗口内。队头没有被弹出时，它就是窗口内最大值的下标。</p><p>终止：右指针走完数组，所有窗口都被记录，结果数量正好 n-k+1 个。每个下标最多入队一次、出队一次，因此总时间是线性的。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,3,-1,-3,5,3,6,7]，k=3，dq=[]。</li><li>i=0，x=1：dq 为空，入队后 dq=[0]，对应值 [1]。</li><li>i=1，x=3：队尾 1≤3，弹出 0；入队 1，dq=[1]，对应值 [3]。</li><li>i=2，x=-1：队尾 3≤-1 不成立；入队 2，dq=[1,2]，对应值 [3,-1]；窗口 [0,2] 最大值是 nums[1]=3。</li><li>i=3，x=-3：入队 3，dq=[1,2,3]；队头 1 不小于 i-k+1=1，不越界；窗口 [1,3] 最大值仍是 3。</li><li>i=4，x=5：依次弹出队尾 3、2、1，dq=[4]；窗口 [2,4] 最大值是 5。</li><li>i=5，x=3：入队 5，dq=[4,5]；队头 4 不小于 3，不越界；窗口 [3,5] 最大值是 nums[4]=5。</li><li>i=6，x=6：弹出 5、4，入队 6，dq=[6]；窗口 [4,6] 最大值是 6。</li><li>i=7，x=7：弹出 6，入队 7，dq=[7]；窗口 [5,7] 最大值是 7；最终结果 [3,3,5,5,6,7]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(k)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(1) 每次入队/出队",
    reason: "每个下标最多入队一次、出队一次，while 循环的总弹出次数不超过 n，所以总操作数线性。",
    prerequisites: ["双端队列", "单调性"],
    signals: ["窗口最大值", "单调队列", "队头淘汰"],
  },

  figures: [
    {
      id: "fig-239-deque-rule",
      title: "单调队列：队头与队尾的淘汰规则",
      instruction: "切换两个视角，点击 4 个热点查看队头、队尾与越界淘汰的具体数值。",
      caption: "以 nums=[1,3,-1,-3,5,3,6,7]、k=3 为例：队头是最大值，队尾负责淘汰更小的候选。",
      svgModes: [
        {
          id: "deque-rule",
          label: "规则视角：队头最大、队尾淘汰",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="单调队列淘汰规则">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="nums" tabindex="0" role="button">
<rect x="40" y="36" width="680" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="67" text-anchor="middle" font-size="13" fill="var(--text-primary)">nums = [1, 3, -1, -3, 5, 3, 6, 7]，k = 3，共 6 个窗口</text>
</g>
<g class="diagram-hotspot" data-hotspot="front" tabindex="0" role="button">
<rect x="40" y="112" width="320" height="88" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="200" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">队头 front：下标 4，值 5</text>
<text x="200" y="164" text-anchor="middle" font-size="11" fill="var(--text-secondary)">窗口 [2,4] 的最大值</text>
<text x="200" y="184" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左端右移后若越界，从这里弹出</text>
</g>
<g class="diagram-hotspot" data-hotspot="rear" tabindex="0" role="button">
<rect x="400" y="112" width="320" height="88" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="560" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">队尾 rear：下标 3，值 -3</text>
<text x="560" y="164" text-anchor="middle" font-size="11" fill="var(--text-secondary)">新元素从队尾比较</text>
<text x="560" y="184" text-anchor="middle" font-size="11" fill="var(--text-secondary)">值 ≤ 新元素就弹出</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop-back" tabindex="0" role="button">
<rect x="40" y="222" width="680" height="96" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="250" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=4 遇到 x=5：队尾 -3 ≤ 5 弹出，接着 3 ≤ 5 弹出，最后 5 ≤ 5 也弹出</text>
<text x="380" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">被弹出的下标永远不可能再成为最大值，因为右边有更大且更晚过期的 5</text>
<text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dq 从 [1,2,3] 变为 [4]，对应值从 [3,-1,-3] 变为 [5]</text>
</g>
</svg>`,
          hotspots: [
            { id: "nums", title: "nums 与 k", detail: "nums 共 8 个数 [1, 3, -1, -3, 5, 3, 6, 7]，k=3 时一共有 8-3+1=6 个窗口，答案长度也正好是 6；每个窗口宽度固定为 3，右端从下标 2 开始才算完整窗口。", relatedFrame: "trace" },
            { id: "front", title: "队头 front", detail: "队头保存当前窗口最大值的下标；图中窗口 [2,4] 时队头是下标 4、值 5，窗口左端一旦超过 4 就要把它弹出。它左边的所有下标都已经过期，右边的下标都比它小。", relatedFrame: "trace" },
            { id: "rear", title: "队尾 rear", detail: "队尾是最近入队的候选下标 3、值 -3；新元素 5 从队尾开始比较，所有不大于 5 的下标都会被淘汰。如果新元素更大，队尾就会连续弹出，直到队列重新递减。", relatedFrame: "trace" },
            { id: "pop-back", title: "队尾淘汰规则", detail: "i=4 时 x=5，队尾依次是 -3、3、5 对应的值，全部 ≤ 5，因此连续弹出 3 个下标，dq 从 [1,2,3] 变成 [4]。这三个下标被 5 支配：值更小且更早过期，留着只会增加比较。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "window-drag",
          label: "窗口视角：越界下标淘汰",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="窗口滑动与越界淘汰">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="window" tabindex="0" role="button">
<rect x="40" y="110" width="360" height="80" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="2"/>
<text x="220" y="142" text-anchor="middle" font-size="13" fill="var(--text-primary)">窗口 [2, 4]，宽度 k=3</text>
<text x="220" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左端 2，右端 4，队头下标 4 仍在窗口内</text>
</g>
<g class="diagram-hotspot" data-hotspot="out-index" tabindex="0" role="button">
<rect x="420" y="110" width="300" height="80" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="570" y="142" text-anchor="middle" font-size="13" fill="var(--text-primary)">越界下标：1 &lt; 左端 2</text>
<text x="570" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">即使值很大也要从队头弹出</text>
</g>
<g class="diagram-hotspot" data-hotspot="expire-check" tabindex="0" role="button">
<rect x="40" y="218" width="680" height="100" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="246" text-anchor="middle" font-size="13" fill="var(--text-primary)">判断式：dq[0] ≤ i - k 时弹出队头</text>
<text x="380" y="272" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=3、k=3 时 i-k=0，队头 1 不小于 0，不弹出；i=4 时 i-k=1，队头 1 ≤ 1，弹出</text>
<text x="380" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只检查队头，因为队列下标递增，越界不可能出现在队尾</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0" role="button">
<rect x="40" y="334" width="680" height="0" rx="0" fill="none" stroke="none"/>
<text x="380" y="342" text-anchor="middle" font-size="11" fill="var(--text-secondary)">答案序列：[3, 3, 5, 5, 6, 7]</text>
</g>
</svg>`,
          hotspots: [
            { id: "window", title: "窗口 [2,4]", detail: "窗口右端 i=4、k=3 时左端是 2，窗口包含下标 2、3、4 三个元素，队头下标 4 仍在窗口内，所以最大值是 5；窗口宽度固定为 3，左右端同时右移。", relatedFrame: "trace" },
            { id: "out-index", title: "越界下标", detail: "下标 1 虽然值很大，但 1 小于窗口左端 2，已经离开窗口；它只能从队头被弹出，不能继续参与最大值竞争。队列下标递增，所以越界只可能出现在队头。", relatedFrame: "variant" },
            { id: "expire-check", title: "弹出条件", detail: "判断式 dq[0] ≤ i-k：i=3 时 i-k=0，队头 1 不弹出；i=4 时 i-k=1，队头 1 ≤ 1 立即弹出，窗口左端与判断式一一对应，不需要额外记录左指针，也不用修改队列中的其他下标。", relatedFrame: "variant" },
            { id: "answer", title: "答案序列", detail: "6 个窗口依次得到最大值 3、3、5、5、6、7，长度与窗口数量一致；每一步只追加队头的值，不需要重新扫描窗口。结果长度等于窗口数量 n-k+1=6。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "in-window", label: "窗口内" },
        { name: "expired", label: "已越界" },
      ],
    },
    {
      id: "fig-239-brute-vs-deque",
      title: "暴力 max vs 单调队列",
      instruction: "拖动前后对比滑杆，切换视角查看两种做法在每个窗口上的工作量差异。",
      caption: "暴力每个窗口比较 k 次，单调队列每个下标只进出一次。",
      svgModes: [
        {
          id: "brute",
          label: "暴力：每窗重扫",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力窗口扫描">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="scan" tabindex="0" role="button">
<rect x="50" y="80" width="660" height="80" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">窗口 [2,4] 内逐个比较：-1、-3、5</text>
<text x="380" y="138" text-anchor="middle" font-size="11" fill="var(--text-secondary)">比较 3 次得到最大值 5</text>
</g>
<g class="diagram-hotspot" data-hotspot="repeat" tabindex="0" role="button">
<rect x="50" y="180" width="660" height="70" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">下一个窗口 [3,5] 又重新比较：-3、5、3</text>
<text x="380" y="232" text-anchor="middle" font-size="11" fill="var(--text-secondary)">-3 与 5 被重复比较，旧信息完全浪费</text>
</g>
<g class="diagram-hotspot" data-hotspot="count" tabindex="0" role="button">
<rect x="50" y="266" width="320" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="210" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">总比较次数 = 6 × 3 = 18</text>
<text x="210" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最坏 O(nk)</text>
</g>
<g class="diagram-hotspot" data-hotspot="correct" tabindex="0" role="button">
<rect x="390" y="266" width="320" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="550" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案正确：[3,3,5,5,6,7]</text>
<text x="550" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只是代价高</text>
</g>
</svg>`,
          hotspots: [
            { id: "scan", title: "单窗口扫描", detail: "窗口 [2,4] 的三个值是 -1、-3、5，暴力依次比较 3 次，最终得到最大值 5，过程正确但没有复用任何旧结果；下一个窗口仍要从头再来。", relatedFrame: "contrast" },
            { id: "repeat", title: "重复比较", detail: "窗口右移一格后，-3 和 5 又被重新比较一次；相邻窗口重叠 k-1=2 个元素，这些比较全是重复劳动，窗口越大浪费越多。", relatedFrame: "contrast" },
            { id: "count", title: "总比较次数", detail: "6 个窗口 × 每窗 3 次 = 18 次比较；如果数组长 1000、窗口宽 500，就会接近 50 万次比较，而单调队列只要约 2000 次操作，差距会随规模迅速拉大。", relatedFrame: "contrast" },
            { id: "correct", title: "答案正确", detail: "暴力法最终同样得到 [3,3,5,5,6,7]，说明它的问题不是正确性，而是时间：每个窗口都从零开始扫描，没有利用窗口之间的重叠。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "deque",
          label: "单调队列：每个下标只进出一次",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="单调队列工作量">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="push" tabindex="0" role="button">
<rect x="50" y="80" width="320" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="210" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个下标入队 1 次</text>
<text x="210" y="138" text-anchor="middle" font-size="11" fill="var(--text-secondary)">8 个下标 → 8 次入队</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop" tabindex="0" role="button">
<rect x="390" y="80" width="320" height="80" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="550" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个下标最多出队 1 次</text>
<text x="550" y="138" text-anchor="middle" font-size="11" fill="var(--text-secondary)">队尾弹出 + 队头越界 ≤ 8 次</text>
</g>
<g class="diagram-hotspot" data-hotspot="total" tabindex="0" role="button">
<rect x="50" y="180" width="660" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">总操作 ≤ 2n = 16 次，而不是 18 次比较</text>
<text x="380" y="232" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个元素只被检查常数次，O(n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="front-max" tabindex="0" role="button">
<rect x="50" y="266" width="660" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">队头即答案：nums[dq[0]] = 5（窗口 [2,4]）</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(1) 取最大值</text>
</g>
</svg>`,
          hotspots: [
            { id: "push", title: "入队次数", detail: "8 个下标每个恰好入队一次，共 8 次入队；这是所有操作里最基础的一步，不受窗口大小 k 影响，也不会有下标被重复入队。", relatedFrame: "trace" },
            { id: "pop", title: "出队次数", detail: "每个下标最多被弹出一次：要么被更大的新值从队尾淘汰，要么越界从队头弹出；所以出队总数不超过 8 次，均摊到每次入队是常数。", relatedFrame: "trace" },
            { id: "total", title: "总操作数", detail: "入队 8 次 + 出队不超过 8 次 = 不超过 16 次操作，与 k 无关；而暴力是 18 次比较，k 越大差距越大，这就是 O(n) 与 O(nk) 的本质区别，也是本题值得用队列的原因。", relatedFrame: "trace" },
            { id: "front-max", title: "队头取最大", detail: "窗口 [2,4] 时队头下标 4、值 5，直接读取 nums[dq[0]] 就是答案，不需要再扫描窗口内其他元素，取最大值只需一次数组访问，常数时间完成。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "暴力：每窗重扫",
        afterLabel: "单调队列：O(n)",
        sliderLabel: "对比滑杆：拖动查看同一窗口下暴力与单调队列的工作量",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力工作量\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">暴力：6 个窗口 × 3 次比较 = 18 次</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">每个窗口都从零扫描，O(nk)</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"单调队列工作量\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">单调队列：8 次入队 + ≤8 次出队</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">每个下标只处理常数次，O(n)</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-deque",
      title: "主解法 trace：单调队列维护窗口最大值",
      kind: "trace",
      visualizerType: "stack-queue",
      summary:
        "该场景逐步演示单调队列：右指针扩入、队尾弹出更小值、越界队头弹出、记录答案。每一步都显示 dq 中的具体下标与对应值，并在第一个窗口完成时提出“预测下一步”的问题。与 contrast 场景的暴力重扫相比，这里每个下标只进出队一次。",
      presets: [
        { label: "常规：8 个数 k=3", value: "1,3,-1,-3,5,3,6,7 | 3", explanation: "常规用例，答案 [3,3,5,5,6,7]；中途队尾与队头都会发生弹出。" },
        { label: "边界：4 个数 k=1", value: "5,1,4,2 | 1", explanation: "边界用例，窗口宽度为 1，每个元素入队后立即记录，队头会因越界被弹出。" },
        { label: "反直觉：递减数组 k=3", value: "9,8,7,6,5 | 3", explanation: "反直觉用例，数组递减时队尾从不弹出，队列会一直保留所有下标，只有队头越界时弹出。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | 窗口大小 k，例如：1,3,-1,-3,5,3,6,7 | 3",
        placeholder: "例如: 1,3,-1,-3,5,3,6,7 | 3",
        example: "1,3,-1,-3,5,3,6,7 | 3",
        limits: "数组长度 2~30，k 为 1~数组长度的整数；空串、非整数、k 越界都会返回温和的中文错误。",
      },
      parseInput: parseLc0239Input,
      code: {
        py: "from collections import deque\n\ndef max_sliding_window(nums, k):\n    dq = deque()  # 存下标，对应值从大到小\n    result = []\n    for i, x in enumerate(nums):\n        while dq and nums[dq[-1]] <= x:\n            dq.pop()  # 队尾更小的值不可能再当最大值\n        dq.append(i)\n        if dq[0] <= i - k:\n            dq.popleft()  # 队头下标已滑出窗口\n        if i >= k - 1:\n            result.append(nums[dq[0]])\n    return result",
        js: "function maxSlidingWindow(nums, k) {\n  const dq = []; // 存下标，对应值从大到小\n  const result = [];\n  for (let i = 0; i < nums.length; i += 1) {\n    const x = nums[i];\n    while (dq.length && nums[dq[dq.length - 1]] <= x) {\n      dq.pop(); // 队尾更小的值不可能再当最大值\n    }\n    dq.push(i);\n    if (dq[0] <= i - k) {\n      dq.shift(); // 队头下标已滑出窗口\n    }\n    if (i >= k - 1) {\n      result.push(nums[dq[0]]);\n    }\n  }\n  return result;\n}",
      },
      lineNotes: {
        py: {
          "4": "dq 只存下标，不存值；比较时用 nums[dq[-1]] 取值。",
          "7": "while 条件是队尾值 ≤ 新值 x，保证弹出后仍然递减。",
          "8": "被弹出的下标永远不可能成为最大值，因为右边有更大且更晚过期的新值。",
          "10": "dq[0] ≤ i-k 表示队头已经滑出窗口左端。",
          "13": "窗口满 k 个后，队头就是当前窗口最大值。",
        },
        js: {
          "2": "用普通数组模拟双端队列，队头用 shift，队尾用 pop。",
          "6": "while 比较队尾值与新值 x。",
          "7": "弹出队尾，保持值递减。",
          "10": "越界判断只检查队头。",
          "14": "把队头值写入结果。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：dq 下标递增、对应值递减，且都在当前窗口 [i-k+1, i] 内；队头即最大值。",
      quizPromptCount: 2,
      ariaLabel: "单调队列动画舞台：数组窗口、指针与双端队列同步变化。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力扫描每个窗口",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示暴力法：对每个窗口起点重新扫描 k 个元素并记录最大值。它和 trace 场景的单调队列形成对照：暴力正确但会重复比较相邻窗口重叠的部分，而单调队列复用旧信息。",
      presets: [
        { label: "常规：6 个数 k=3", value: "2,1,5,3,6,4 | 3", explanation: "常规用例，答案 [5,5,6,6]；每个窗口都完整扫描 3 次。" },
        { label: "边界：2 个数 k=1", value: "4,7 | 1", explanation: "边界用例，窗口只有 1 个元素，暴力仍需为每个窗口单独初始化。" },
        { label: "反直觉：递增数组 k=4", value: "1,2,3,4,5 | 4", explanation: "反直觉用例，最大値总在窗口右端，暴力每次都要比较到最后一个元素才发现。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的整数 | 窗口大小 k",
        placeholder: "例如: 2,1,5,3,6,4 | 3",
        example: "2,1,5,3,6,4 | 3",
        limits: "数组长度 2~30，k 为 1~数组长度的整数；非法输入返回 ok:false。",
      },
      parseInput: parseLc0239Input,
      code: {
        py: "def max_window_brute(nums, k):\n    result = []\n    for i in range(len(nums) - k + 1):\n        cur = nums[i]\n        for j in range(i, i + k):\n            cur = max(cur, nums[j])\n        result.append(cur)\n    return result",
        js: "function maxWindowBrute(nums, k) {\n  const result = [];\n  for (let i = 0; i + k <= nums.length; i += 1) {\n    let cur = nums[i];\n    for (let j = i; j < i + k; j += 1) {\n      cur = Math.max(cur, nums[j]);\n    }\n    result.push(cur);\n  }\n  return result;\n}",
      },
      lineNotes: {
        py: {
          "3": "窗口起点 i 的范围是 0 ~ n-k，共 n-k+1 个窗口。",
          "5": "内层循环把窗口内 k 个元素全部扫一遍。",
          "6": "逐个取最大值，没有复用任何旧结果。",
        },
        js: {
          "3": "i + k ≤ nums.length 保证窗口完整。",
          "5": "内层 j 从 i 扫到 i+k-1。",
          "8": "每个窗口的最大值追加到 result。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每个窗口的最大值由该窗口内 k 个元素的完整比较得到，不依赖其他窗口。",
      quizPromptCount: 1,
      ariaLabel: "暴力窗口扫描动画舞台：高亮当前窗口与正在比较的元素。",
    },
    {
      id: "scene-variant-expiry",
      title: "变式：越界下标淘汰",
      kind: "variant",
      visualizerType: "stack-queue",
      summary:
        "该场景刻意弱化队尾淘汰，把镜头对准“队头下标越界”：每帧显示窗口左端 i-k+1 与队头下标，演示为什么只检查队头就够了。它补充了 trace 场景里容易一带而过的下标生命周期。",
      presets: [
        { label: "常规：8 个数 k=3", value: "1,3,-1,-3,5,3,6,7 | 3", explanation: "常规用例，i=4 起队头开始频繁越界。" },
        { label: "边界：2 个数 k=1", value: "5,1 | 1", explanation: "边界用例，窗口每步都左移，队头每步都要检查越界。" },
        { label: "反直觉：全相同 k=2", value: "3,3,3,3 | 2", explanation: "反直觉用例，相等值按 ≤ 弹出队尾，队列长度始终不超过 1。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | 窗口大小 k",
        placeholder: "例如: 1,3,-1,-3,5,3,6,7 | 3",
        example: "1,3,-1,-3,5,3,6,7 | 3",
        limits: "数组长度 2~30，k 为 1~数组长度的整数；超长或非法输入返回 ok:false。",
      },
      parseInput: parseLc0239Input,
      code: {
        py: "from collections import deque\n\ndef max_window_by_index(nums, k):\n    dq = deque()\n    result = []\n    for i, x in enumerate(nums):\n        while dq and nums[dq[-1]] <= x:\n            dq.pop()\n        dq.append(i)\n        while dq and dq[0] <= i - k:\n            dq.popleft()  # 用下标判断是否越界\n        if i >= k - 1:\n            result.append(nums[dq[0]])\n    return result",
        js: "function maxWindowByIndex(nums, k) {\n  const dq = [];\n  const result = [];\n  for (let i = 0; i < nums.length; i += 1) {\n    const x = nums[i];\n    while (dq.length && nums[dq[dq.length - 1]] <= x) {\n      dq.pop();\n    }\n    dq.push(i);\n    while (dq.length && dq[0] <= i - k) {\n      dq.shift(); // 下标越界就弹出队头\n    }\n    if (i >= k - 1) {\n      result.push(nums[dq[0]]);\n    }\n  }\n  return result;\n}",
      },
      lineNotes: {
        py: {
          "10": "while 而不是 if：一次可能弹出多个越界下标，虽然本例每次最多一个。",
          "11": "popleft 只作用于队头，因为队列下标递增，最小的下标在最前面。",
          "13": "越界清理完成后再读队头，保证答案属于当前窗口。",
        },
        js: {
          "9": "while 检查队头是否越界。",
          "10": "shift 弹出队头。",
          "13": "窗口满了才记录答案。",
        },
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：dq 中所有下标都满足 i-k+1 ≤ idx ≤ i，队头是其中值最大的下标。",
      quizPromptCount: 1,
      ariaLabel: "越界下标淘汰动画舞台：双端队列队头与窗口左端对比。",
    },
  ],

  pitfalls: [
    {
      title: "队列里存值而不是下标，无法判断越界",
      badHtml: "<p>错误做法：队列只保存数值，窗口左移时不知道该弹出哪一个元素，只能猜测或清空队列。</p>",
      goodHtml: "<p>正确做法：队列保存下标，越界时用 idx ≤ i-k 精确判断，取值时再用 nums[idx]。</p>",
      badCode: "const dq = [];\nfor (let i = 0; i < nums.length; i += 1) {\n  while (dq.length && dq[dq.length - 1] <= nums[i]) dq.pop();\n  dq.push(nums[i]);\n  // 无法知道 dq[0] 是哪个下标，窗口左移时无从弹出\n}",
      goodCode: "const dq = [];\nfor (let i = 0; i < nums.length; i += 1) {\n  while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();\n  dq.push(i);\n  if (dq[0] <= i - k) dq.shift();\n}",
      why: "只存值时，重复元素和越界判断都会失效：你既不知道队头对应哪个位置，也无法区分两个相同的最大值。",
    },
    {
      title: "用 < 而不是 ≤ 比较队尾",
      badHtml: "<p>错误做法：while 条件写成 nums[dq[back]] < x，相等值时保留旧下标。</p>",
      goodHtml: "<p>正确做法：使用 ≤，相等时弹出旧下标，保留更晚过期的新下标。</p>",
      badCode: "while (dq.length && nums[dq[dq.length - 1]] < nums[i]) {\n  dq.pop();\n}",
      goodCode: "while (dq.length && nums[dq[dq.length - 1]] <= nums[i]) {\n  dq.pop();\n}",
      why: "相等时旧下标更早过期，保留它没有任何好处；用 ≤ 能让队列更短，也避免重复最大值占位。",
    },
  ],

  interview: [
    {
      question: "为什么单调队列的均摊复杂度是 O(1) 每次入队，而不是 O(k)？",
      answer:
        "while 循环虽然一次可能弹出多个下标，但每个下标一生只会被弹出一次，总弹出次数不超过 n；把总成本摊到 n 次入队上，每次均摊 O(1)。",
      followUp: "如果窗口大小 k 非常大甚至等于 n，复杂度会变吗？",
    },
    {
      question: "除了单调队列，还能用什么数据结构求滑动窗口最大值？",
      answer:
        "可以用大顶堆保存 (值, 下标)，每步懒删除堆顶越界元素，时间 O(n log n)；也可以用分块（每块前缀/后缀最大值）做到 O(n) 但空间更大。单调队列是时间与空间都最优的写法。",
      followUp: "堆写法中如何判断堆顶已经过期？",
    },
  ],

  quiz: [
    {
      question: "单调队列中保存的是什么？",
      options: ["数组元素的值", "数组元素的下标", "窗口内所有元素的和"],
      answerIndex: 1,
      explanation: "保存下标才能判断越界，也能通过 nums[idx] 取值；存值无法区分重复元素的位置。",
    },
    {
      question: "队尾弹出条件 nums[dq[back]] ≤ x 的含义是？",
      options: ["队尾值比新值小或相等，永远不可能再成为最大值", "队尾下标已经越界", "队列容量不足"],
      answerIndex: 0,
      explanation: "新值更大且更晚过期，队尾旧值被它完全支配，可以安全删除。",
    },
    {
      question: "窗口最大值应该从哪里读取？",
      options: ["队尾", "队头", "队列中间"],
      answerIndex: 1,
      explanation: "队列值递减，队头最大，且队头一定是当前窗口内未过期的下标。",
    },
    {
      question: "暴力法与单调队列的时间复杂度分别是？",
      options: ["O(n) 与 O(k)", "O(nk) 与 O(n)", "O(n²) 与 O(n log n)"],
      answerIndex: 1,
      explanation: "暴力每个窗口扫描 k 个元素，共 O(nk)；单调队列每个下标只进出一次，O(n)。",
    },
  ],

  relatedProblems: [
    { id: "lc0076", reason: "最小覆盖子串同样是滑动窗口，但窗口长度可变，需要 need/window 计数。" },
    { id: "lc0003", reason: "无重复字符的最长子串也是窗口伸缩，可与固定窗口最大值对比。" },
  ],
  relatedTopicIds: ["02-array-two-pointers", "05-monotonic-stack", "06-hash-table"],
};

export default PROBLEM_DATA;
