/* ==========================================================================
   lc0739.js — LeetCode Hot 100 内容模块（每日温度）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function fail(message) {
  return { ok: false, error: message };
}

function parseLc0739Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return fail("请输入逗号分隔的温度，例如：73,74,75,71,69,72,76,73");
    }
    if (s.length > 200) {
      return fail("输入过长：最多 30 个温度，请缩短后再试。");
    }
    const chunks = s.split(/[,，\s]+/).filter((p) => p !== "");
    if (chunks.length === 0) {
      return fail("没有识别到任何温度，请输入整数。");
    }
    if (chunks.length > 30) {
      return fail(`温度数量为 ${chunks.length}，超过演示上限 30，请减少。`);
    }
    for (const p of chunks) {
      if (!/^\d+$/.test(p)) {
        return fail(`温度 "${p}" 无效：请只输入 0~100 的整数。`);
      }
    }
    const temps = chunks.map(Number);
    for (let i = 0; i < temps.length; i += 1) {
      if (temps[i] < 0 || temps[i] > 100) {
        return fail(`第 ${i + 1} 个温度 ${temps[i]} 越界：必须在 0~100 之间。`);
      }
    }
    return { ok: true, data: { temps } };
  } catch (e) {
    return fail("输入格式有误，请按 73,74,75,71 的形式书写。");
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

function stackVisual(temps, i, stack, answer, opts) {
  const o = opts || {};
  const stackItems = stack.map((idx, pos) => ({
    value: idx,
    subLabel: `${temps[idx]}°`,
    state: pos === stack.length - 1 ? (o.pop ? "error" : "active") : "done",
  }));
  const answerItems = answer.map((days, idx) => ({
    value: days,
    subLabel: `${idx}号`,
    state: days > 0 ? "done" : idx === i ? "active" : "idle",
  }));
  return {
    type: "stack-queue",
    inputArray: {
      items: temps.map((t, idx) => ({
        value: `${t}°`,
        state: idx === i ? "active" : idx < i ? "done" : "idle",
      })),
      pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    },
    containers: [
      {
        kind: "stack",
        title: "单调栈：存下标，温度从栈底到栈顶递减",
        capacity: 6,
        items: stackItems,
      },
      {
        kind: "queue",
        title: "answer：还要等几天",
        items: answerItems,
      },
    ],
  };
}

function tempsVisual(temps, i, j, answer, opts) {
  const o = opts || {};
  return {
    type: "array",
    mode: "cells",
    items: temps.map((t, idx) => ({
      value: `${t}°`,
      state: idx === j ? "swap" : idx === i ? "active" : idx < i ? "done" : "idle",
    })),
    pointers: [
      i >= 0 ? { index: i, name: "i", color: "a" } : null,
      j >= 0 ? { index: j, name: "j", color: "b" } : null,
    ].filter(Boolean),
    auxRows: [
      { title: "answer", items: answer.map(String) },
      { title: "说明", items: [o.note || ""] },
    ],
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const temps = data.temps;
  const n = temps.length;
  const steps = [];
  const answer = new Array(n).fill(0);
  const stack = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：空栈与全 0 答案",
    description: `共有 ${n} 个温度 [${temps.join(", ")}]。answer 初始为 [${answer.join(", ")}]，单调栈 stack 为空；栈里只存下标，对应温度从栈底到栈顶严格递减。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "stack", value: "[]", changed: true },
      { name: "answer", value: `[${answer.join(", ")}]`, changed: true },
    ],
    visual: stackVisual(temps, -1, stack, answer),
    invariant: "不变量：栈中下标递增，对应温度递减；每个下标都在等待比自己更高的温度。",
  });

  for (let i = 0; i < n; i += 1) {
    const t = temps[i];
    push({
      title: `i=${i}，今天 ${t}°`,
      description: `右指针来到第 ${i + 1} 天，温度 temps[${i}] = ${t}°；先看栈顶那些还没等到更暖日子的下标。`,
      codeLines: { py: [5], js: [5, 6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "t", value: `${t}°`, changed: true },
        { name: "栈深", value: String(stack.length), changed: false },
      ],
      visual: stackVisual(temps, i, stack, answer),
    });

    while (stack.length > 0 && temps[stack[stack.length - 1]] < t) {
      const j = stack[stack.length - 1];
      const topTemp = temps[j];
      stack.pop();
      answer[j] = i - j;
      push({
        title: `弹出 ${j} 号：${topTemp}° < ${t}°，等到了 ${i - j} 天`,
        description: `栈顶下标 ${j} 的温度 ${topTemp}° 小于今天的 ${t}°，它终于等到更暖的一天：answer[${j}] = ${i} - ${j} = ${i - j}；弹出后栈深变为 ${stack.length}。`,
        codeLines: { py: [6, 7, 8], js: [7, 8, 9] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "temps[j]", value: `${topTemp}°`, changed: true },
          { name: "answer[j]", value: String(i - j), changed: true },
          { name: "栈深", value: String(stack.length), changed: true },
        ],
        visual: stackVisual(temps, i, stack, answer, { pop: true }),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `为什么 ${j} 号可以从栈顶弹出，而它后面的下标不受影响？`,
              options: ["它已经找到最近的更暖日，且栈中温度仍保持递减", "因为它的温度最低", "因为栈只能存一个元素"],
              answerIndex: 0,
              explanation: `栈顶是最晚入栈、温度最低的等待者；今天 ${t}° 比它暖，所以它的答案确定为 ${i - j} 天，弹出后新的栈顶温度更高，单调性依然成立。`,
            },
      });
      quizPlaced = true;
    }

    stack.push(i);
    push({
      title: `下标 ${i} 入栈`,
      description: `把下标 ${i}（${t}°）压入栈顶；此时栈为 [${stack.join(", ")}]，对应温度 [${stack.map((idx) => temps[idx] + "°").join(", ")}]，从栈底到栈顶递减。`,
      codeLines: { py: [9], js: [11] },
      variables: [
        { name: "stack", value: `[${stack.join(", ")}]`, changed: true },
        { name: "栈顶温度", value: `${t}°`, changed: false },
      ],
      visual: stackVisual(temps, i, stack, answer),
    });
  }

  const leftovers = stack.slice();
  for (const idx of leftovers) {
    stack.pop();
    push({
      title: `收尾：${idx} 号永远等不到更暖日`,
      description: `遍历结束后下标 ${idx} 仍留在栈里，说明它右边没有更高的温度，answer[${idx}] 保持 0；弹出后栈深为 ${stack.length}。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "剩余下标", value: String(idx), changed: true },
        { name: "answer", value: `[${answer.join(", ")}]`, changed: false },
      ],
      visual: stackVisual(temps, n - 1, stack, answer, { pop: true }),
    });
  }

  push({
    title: `完成：answer = [${answer.join(", ")}]`,
    description: `全部 ${n} 天处理完毕，最终 answer = [${answer.join(", ")}]；每个下标最多入栈一次、出栈一次，总操作不超过 ${2 * n} 次。`,
    codeLines: { py: [10], js: [13] },
    variables: [
      { name: "answer", value: `[${answer.join(", ")}]`, changed: true },
      { name: "总操作", value: `≤ ${2 * n}`, changed: true },
    ],
    visual: stackVisual(temps, n - 1, stack, answer),
  });

  push({
    title: "不变量回顾",
    description: `整个过程栈中温度始终递减：若某个下标 ${1} 在栈中位于另一个下标之上，它的温度一定更低、位置更靠右；因此今天的温度一旦更高，能弹出的必然是栈顶连续的一段。`,
    codeLines: { py: [6], js: [7] },
    variables: [
      { name: "栈深上限", value: String(n), changed: false },
      { name: "均摊操作", value: "O(1)", changed: false },
    ],
    visual: stackVisual(temps, n - 1, stack, answer),
    invariant: "不变量：栈中温度递减，每个下标最多进出栈一次，均摊线性。",
  });

  return steps;
}

/* ------------------------------ 对照：向右暴力扫描 ------------------------------ */

function contrastGenerateSteps(data) {
  const temps = data.temps;
  const n = temps.length;
  const steps = [];
  const answer = new Array(n).fill(0);
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：暴力右扫",
    description: `共 ${n} 天 [${temps.join(", ")}]。暴力法对每个 i 都向右逐个比较，直到遇到第一个更高温度或走到数组末尾，answer 全为 0。`,
    codeLines: { py: [2, 3], js: [1, 2] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "answer", value: `[${answer.join(", ")}]`, changed: true },
    ],
    visual: tempsVisual(temps, -1, -1, answer, { note: "准备从 i=0 开始" }),
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `i=${i}：从 ${temps[i]}° 向右找`,
      description: `第 ${i + 1} 天温度 ${temps[i]}°，从 j = ${i + 1} 开始向右比较，目标是找到第一个严格大于 ${temps[i]}° 的温度。`,
      codeLines: { py: [4, 5], js: [3, 4, 5] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "temps[i]", value: `${temps[i]}°`, changed: true },
        { name: "j 起点", value: String(i + 1), changed: true },
      ],
      visual: tempsVisual(temps, i, -1, answer, { note: `等待更暖日` }),
    });

    let found = false;
    for (let j = i + 1; j < n; j += 1) {
      const warmer = temps[j] > temps[i];
      push({
        title: `比较 j=${j}：${temps[j]}° 与 ${temps[i]}°`,
        description: `检查下标 ${j} 的温度 ${temps[j]}°：它${warmer ? "大于" : "不大于"} ${temps[i]}°，${warmer ? `所以 answer[${i}] = ${j} - ${i} = ${j - i}` : "继续向右"}。`,
        codeLines: { py: [6, 7, 8], js: [6, 7, 8] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "j", value: String(j), changed: true },
          { name: "temps[j]", value: `${temps[j]}°`, changed: true },
          { name: "更暖?", value: warmer ? "是" : "否", changed: true },
        ],
        visual: tempsVisual(temps, i, j, answer, { note: warmer ? "命中" : "继续" }),
        quizPrompt:
          !quizPlaced && warmer
            ? {
                question: `为什么找到第一个更暖的 j=${j} 就可以停止扫描？`,
                options: ["要求的是最近的那天，第一个更暖日就是最近距离", "后面的温度一定更低", "因为 j 已经到达数组末尾"],
                answerIndex: 0,
                explanation: `从左往右扫描，第一个满足 temps[j] > temps[i] 的下标就是最近的更暖日，距离 j-i = ${j - i} 天，继续扫描只会更远。`,
              }
            : undefined,
      });
      if (warmer) {
        answer[i] = j - i;
        quizPlaced = true;
        found = true;
        push({
          title: `记录 answer[${i}] = ${j - i}`,
          description: `写入 answer[${i}] = ${j - i} 后跳出内层循环，answer 变为 [${answer.join(", ")}]；下一个 i 重新从右边开始扫描。`,
          codeLines: { py: [7, 8], js: [7, 8] },
          variables: [
            { name: "answer[i]", value: String(j - i), changed: true },
            { name: "answer", value: `[${answer.join(", ")}]`, changed: true },
          ],
          visual: tempsVisual(temps, i, j, answer, { note: "已记录" }),
        });
        break;
      }
    }

    if (!found) {
      push({
        title: `i=${i}：右边没有更暖日`,
        description: `扫描到数组末尾也没有比 ${temps[i]}° 更高的温度，answer[${i}] 保持 0；暴力法在这里白白比较了 ${n - i - 1} 次。`,
        codeLines: { py: [3], js: [4] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "无效比较", value: String(n - i - 1), changed: true },
        ],
        visual: tempsVisual(temps, i, n - 1, answer, { note: "无更暖日" }),
      });
    }
  }

  push({
    title: `暴力法结束：answer = [${answer.join(", ")}]`,
    description: `最终 answer = [${answer.join(", ")}]，与单调栈结果一致；但最坏情况下每个 i 都要向右扫到末尾，总比较次数约为 ${(n * (n - 1)) / 2} 次。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "answer", value: `[${answer.join(", ")}]`, changed: true },
      { name: "最坏比较", value: `约 ${(n * (n - 1)) / 2} 次`, changed: true },
    ],
    visual: tempsVisual(temps, -1, -1, answer, { note: "完成" }),
  });

  return steps;
}

/* ------------------------------ 代码 ------------------------------ */

const PY_TRACE = [
  "def daily_temperatures(temps):",
  "    n = len(temps)",
  "    answer = [0] * n",
  "    stack = []  # 存下标，对应温度从栈底到栈顶递减",
  "    for i, t in enumerate(temps):",
  "        while stack and temps[stack[-1]] < t:",
  "            j = stack.pop()",
  "            answer[j] = i - j  # 等了多少天",
  "        stack.append(i)",
  "    return answer",
].join("\n");

const JS_TRACE = [
  "function dailyTemperatures(temps) {",
  "  const n = temps.length;",
  "  const answer = new Array(n).fill(0);",
  "  const stack = []; // 存下标，温度从栈底到栈顶递减",
  "  for (let i = 0; i < n; i += 1) {",
  "    const t = temps[i];",
  "    while (stack.length && temps[stack[stack.length - 1]] < t) {",
  "      const j = stack.pop();",
  "      answer[j] = i - j; // 等了多少天",
  "    }",
  "    stack.push(i);",
  "  }",
  "  return answer;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def daily_brute(temps):",
  "    n = len(temps)",
  "    answer = [0] * n",
  "    for i in range(n):",
  "        for j in range(i + 1, n):",
  "            if temps[j] > temps[i]:",
  "                answer[i] = j - i",
  "                break",
  "    return answer",
].join("\n");

const JS_CONTRAST = [
  "function dailyBrute(temps) {",
  "  const answer = [];",
  "  for (let i = 0; i < temps.length; i += 1) {",
  "    answer.push(0);",
  "    for (let j = i + 1; j < temps.length; j += 1) {",
  "      if (temps[j] > temps[i]) {",
  "        answer[i] = j - i;",
  "        break;",
  "      }",
  "    }",
  "  }",
  "  return answer;",
  "}",
].join("\n");

const PROBLEM_DATA = {
  id: "lc0739",
  number: 739,
  order: 72,
  title: "每日温度",
  difficulty: "中等",
  categoryId: "stack",
  estimatedTime: "30~50 分钟",
  signals: ["下一个更高温度", "单调栈", "栈中存下标", "弹出更新答案"],
  tags: ["栈", "单调栈", "数组"],
  relatedTopicIds: ["05-monotonic-stack"],
  primaryVisualizer: "stack-queue",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0739",
  hrefHot: "problem.html?id=lc0739",
  dataFile: "hot100/data/lc0739.js",
  oneLiner: "用单调栈存还没等到更暖日的下标，今天一更暖就连续弹出并写入距离。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一串每天的温度，请对每一天回答：还要等几天才会出现比今天更暖的日子？如果之后再也没有更暖的日子，就填 0。</p><p>例如温度 73,74,75,71,69,72,76,73：第 1 天 73° 只需等 1 天就升到 74°；第 3 天 75° 要等 4 天才遇到 76°；最后两天后面没有更暖的天气，答案是 0。要求的是最近的更暖日，而不是随便一个更暖日。</p>",
    examples: [
      {
        input: "73,74,75,71,69,72,76,73",
        output: "[1,1,4,2,1,1,0,0]",
        explanation:
          "75° 后面依次是 71、69、72，都比它低，直到下标 6 的 76° 才更高，因此距离 6-2=4 天。",
      },
      {
        input: "30,40,50,60",
        output: "[1,1,1,0]",
        explanation: "严格递增时每天都只需等 1 天，只有最后一天没有更暖日，答案为 0。",
      },
      {
        input: "90,80,70,60,50",
        output: "[0,0,0,0,0]",
        explanation: "严格递减时后面永远更冷，所有答案都是 0，单调栈会一直增长到数组末尾。",
      },
    ],
    constraints: [
      "1 ≤ temperatures.length ≤ 30（教学演示上限）：数组越长，暴力右扫的重复比较越多。",
      "0 ≤ temperatures[i] ≤ 100：温度范围有限，但不影响算法选择，比较只关心严格大于。",
      "要求“第一个更暖日”：等于今天的温度不算更暖，所以比较必须用严格大于。",
      "没有更暖日时输出 0：栈中剩余下标在遍历结束后仍需保留 0。",
    ],
    terms: [
      "下一个更大元素：右边第一个严格大于当前值的位置。",
      "单调栈：从栈底到栈顶数值递减的栈，本题存的是下标。",
      "等待者：已经入栈、还没找到更暖日的下标集合。",
      "距离：更暖日下标减去当前下标。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“右边第一个更大”是经典的下一个更大元素信号，一旦看到这种描述就应想到单调栈。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>还没等到答案的下标按入栈顺序排列，它们的温度从栈底到栈顶递减；今天温度更高时，栈顶连续一段都能结算。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>栈中存下标而不是温度，这样弹出时既能读温度，又能用 i - j 算出等待天数；遍历结束后栈中剩余下标答案保持 0。</p>",
  ],

  analogyHtml:
    "<p>生活类比：一群人站在山坡上排队等太阳。队伍从山脚到山顶，越往山顶的人站得越高、越“冷门”。突然来了一阵更暖的阳光，站在最上面、最怕冷的人先被晒到，依次往下传递；一直没等到阳光的人，最后依然留在队伍里。</p><ul><li>排队的人 = 栈中的下标。</li><li>越靠山顶越冷 = 栈顶温度最低。</li><li>阳光到来 = 今天温度更高，连续弹出。</li></ul><p>配合第 1 张交互图“单调栈：谁在等更暖的一天”观察弹出顺序。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每天向右扫到底</div><div class=\"compare-body\"><ul><li>对每个 i，从 i+1 开始逐个比较，直到遇到更高温度或数组末尾。</li><li>严格递减数组最吃亏：每一天都要扫到末尾，总比较约 n×(n-1)/2 次。</li><li>时间 O(n²)，空间 O(1)（不计答案数组）。</li></ul><div class=\"compare-highlight\">冗余来源：同一个更暖日会被很多天的扫描重复检查。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 单调栈：一次遍历</div><div class=\"compare-body\"><ul><li>每个下标入栈一次、出栈一次，弹出时立即写入答案。</li><li>栈中温度递减，今天更高就连续结算栈顶。</li><li>时间 O(n)，空间 O(n)（最坏递减时栈满）。</li></ul><div class=\"compare-highlight\">优化依据：比今天更冷的等待者，今天就是它们最近的更暖日。</div></div></div>",

  insightHtml:
    "<p>核心思想：维护一组“还没等到答案”的下标。若下标 a 在 b 之前入栈且温度更低，那么 b 会先过期吗？不会：b 在 a 右边，若 b 都等不到更暖日，a 更等不到。所以栈中温度递减，栈顶最冷、最容易被今天结算。</p><p>状态定义：stack 存下标，满足 temps[stack[0]] > temps[stack[1]] > … > temps[栈顶]；answer[i] 表示 i 还要等几天。转移：遍历到 i 时，while 栈顶温度 < temps[i]，弹出 j 并写 answer[j] = i - j；然后把 i 入栈。</p><p>公式：弹出时的 i - j 就是最近距离，因为 i 是第一个让 j 满足条件的下标；遍历结束后栈中剩余下标的 answer 保持 0。</p>",
  proofHtml:
    "<p>初始化：栈为空，answer 全 0，没有等待者，不变量成立。</p><p>保持：今天温度 t 到来时，所有栈顶温度小于 t 的等待者都找到了第一个更暖日 i，因为若中间存在更早的更暖日，它当时就会把该下标弹出；弹出后新栈顶温度不小于 t，再把 i 入栈，温度递减的不变量继续成立。</p><p>终止：遍历结束后，栈中下标右侧没有任何更高温度，答案保持 0。每个下标最多入栈一次、出栈一次，所以总操作数是线性的。</p>",

  walkthroughHtml:
    "<ol><li>temps = [73,74,75,71,69,72,76,73]，stack = []，answer 全 0。</li><li>i=0，73°：栈空，入栈 → [0]。</li><li>i=1，74°：栈顶 73° &lt; 74°，弹出 0，answer[0] = 1 - 0 = 1；入栈 1 → [1]。</li><li>i=2，75°：栈顶 74° &lt; 75°，弹出 1，answer[1] = 1；入栈 2 → [2]。</li><li>i=3，71°：栈顶 75° 不小于 71°，直接入栈 → [2,3]。</li><li>i=4，69°：入栈 → [2,3,4]。</li><li>i=5，72°：弹出 4（69°），answer[4] = 1；弹出 3（71°），answer[3] = 2；栈顶 75° 不小于 72°，入栈 5 → [2,5]。</li><li>i=6，76°：弹出 5（72°），answer[5] = 1；弹出 2（75°），answer[2] = 4；入栈 6 → [6]。</li><li>i=7，73°：入栈 → [6,7]；结束，剩余 6、7 的 answer 为 0，最终 [1,1,4,2,1,1,0,0]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(1) 每次入栈/出栈",
    reason: "每个下标最多入栈一次、出栈一次，while 的总弹出次数不超过 n；额外空间是栈，最坏（严格递减）时同时保存 n 个下标。",
    prerequisites: ["栈", "单调性"],
    signals: ["下一个更大元素", "等待更暖日", "栈存下标"],
  },

  figures: [
    {
      id: "fig-739-stack",
      title: "单调栈：谁在等更暖的一天",
      instruction: "切换两个视角，点击热点查看栈顶、弹出规则与 answer 写入时机。",
      caption: "以 73,74,75,71,69,72,76,73 为例：栈中温度递减，今天更暖就连续弹出。",
      svgModes: [
        {
          id: "rule-mode",
          label: "规则视角：栈顶最冷",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="单调栈规则">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="top" tabindex="0" role="button">
<rect x="40" y="40" width="320" height="110" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="200" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈顶：最晚入栈、温度最低</text>
<text x="200" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=5 时栈顶是下标 4（69°）</text>
<text x="200" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最容易被今天弹出</text>
<text x="200" y="136" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先结算它，再结算下面</text>
</g>
<g class="diagram-hotspot" data-hotspot="new-temp" tabindex="0" role="button">
<rect x="380" y="40" width="340" height="110" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="550" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">今天 i=5：72°</text>
<text x="550" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">72° &gt; 69° 且 72° &gt; 71°</text>
<text x="550" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">连续弹出 4 与 3</text>
<text x="550" y="136" text-anchor="middle" font-size="11" fill="var(--text-secondary)">遇到 75° 停止</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop-rule" tabindex="0" role="button">
<rect x="40" y="172" width="680" height="76" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出条件：temps[栈顶] &lt; 今天温度</text>
<text x="380" y="224" text-anchor="middle" font-size="11" fill="var(--text-secondary)">严格大于才更暖，相等不弹；弹出后立刻比较新的栈顶</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer-fill" tabindex="0" role="button">
<rect x="40" y="268" width="330" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">answer[j] = i - j</text>
<text x="205" y="316" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 号：5-4=1；3 号：5-3=2</text>
</g>
<g class="diagram-hotspot" data-hotspot="leftover" tabindex="0" role="button">
<rect x="390" y="268" width="330" height="70" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="555" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">剩余下标答案保持 0</text>
<text x="555" y="316" text-anchor="middle" font-size="11" fill="var(--text-secondary)">结束后 6、7 号没有更暖日</text>
</g>
</svg>`,
          hotspots: [
            { id: "top", title: "栈顶最冷", detail: "栈顶是最晚入栈、温度最低的等待者；例如 i=5 时栈是 [2,3,4]，对应 75°、71°、69°，栈顶 69° 最先被 72° 结算。", relatedFrame: "trace" },
            { id: "new-temp", title: "今天的温度", detail: "i=5 的 72° 同时高于 69° 与 71°，所以连续弹出两个下标；遇到 75° 时 72° 不再更高，循环停止，72° 自己入栈继续等待。", relatedFrame: "trace" },
            { id: "pop-rule", title: "弹出条件", detail: "条件是严格小于：temps[栈顶] < 今天温度；相等时不算更暖，不能弹出。每次弹出后都要重新检查新栈顶，因此用 while 而不是 if。", relatedFrame: "trace" },
            { id: "answer-fill", title: "写入距离", detail: "弹出 j 时写 answer[j] = i - j：4 号得到 1 天，3 号得到 2 天；只有弹出那一刻才知道最近距离，晚一天写都不行。", relatedFrame: "trace" },
            { id: "leftover", title: "剩余下标", detail: "遍历结束后仍在栈中的下标右侧没有更高温度，例如最后的 6、7 号，answer 保持 0；不需要额外清理逻辑。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "index-mode",
          label: "下标视角：距离从哪来",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="下标距离">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="indices" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">下标：0 1 2 3 4 5 6 7</text>
<text x="380" y="90" text-anchor="middle" font-size="11" fill="var(--text-secondary)">温度：73 74 75 71 69 72 76 73</text>
</g>
<g class="diagram-hotspot" data-hotspot="distance" tabindex="0" role="button">
<rect x="40" y="122" width="330" height="90" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="150" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=5 弹出 j=4</text>
<text x="205" y="174" text-anchor="middle" font-size="11" fill="var(--text-secondary)">距离 = 5 - 4 = 1 天</text>
<text x="205" y="196" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不是几天后，而是下标差</text>
</g>
<g class="diagram-hotspot" data-hotspot="decreasing" tabindex="0" role="button">
<rect x="390" y="122" width="330" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="150" text-anchor="middle" font-size="13" fill="var(--text-primary)">温度递减：75 &gt; 71 &gt; 69</text>
<text x="555" y="174" text-anchor="middle" font-size="11" fill="var(--text-secondary)">栈内顺序与下标顺序一致</text>
<text x="555" y="196" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以只需检查栈顶</text>
</g>
<g class="diagram-hotspot" data-hotspot="zero" tabindex="0" role="button">
<rect x="40" y="230" width="680" height="96" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">answer = [1, 1, 4, 2, 1, 1, 0, 0]</text>
<text x="380" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">2 号 75° 等到下标 6 的 76°，距离 4；6、7 号永远等不到</text>
<text x="380" y="304" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个非零答案都来自一次弹出</text>
</g>
</svg>`,
          hotspots: [
            { id: "indices", title: "下标与温度", detail: "数组下标 0~7 对应温度 73、74、75、71、69、72、76、73；栈存的是下标，比较时再取值，这样距离直接用下标相减。", relatedFrame: "trace" },
            { id: "distance", title: "距离计算", detail: "i=5 弹出 j=4 时，距离是 5-4=1 天；如果栈存温度而不是下标，就无法区分两个相同的温度值，也拿不到距离。", relatedFrame: "trace" },
            { id: "decreasing", title: "为什么递减", detail: "若后入栈的下标温度更高，它会把前面的等待者提前结算掉，所以栈中剩下的温度必然递减；75°、71°、69° 正是这种顺序。", relatedFrame: "trace" },
            { id: "zero", title: "答案为 0 的位置", detail: "最终 answer 中 6、7 号为 0，因为 76° 与 73° 右侧没有更高温度；它们留在栈中直到遍历结束，答案无需额外处理。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
    },
    {
      id: "fig-739-brute-vs-stack",
      title: "暴力右扫 vs 单调栈",
      instruction: "拖动前后对比滑杆，或切换视角，比较两种做法在递减数组上的工作量。",
      caption: "递减数组最坏：暴力每天扫到末尾，单调栈每个下标只进出一次。",
      svgModes: [
        {
          id: "brute-mode",
          label: "暴力：每天向右扫",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力右扫">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="scan-i" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=0，从 j=1 一直扫到 j=4</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">90° 后面全是更冷的 80°、70°、60°、50°</text>
</g>
<g class="diagram-hotspot" data-hotspot="repeat-scan" tabindex="0" role="button">
<rect x="40" y="134" width="680" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=1 又把 70°、60°、50° 重看一遍</text>
<text x="380" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">同一段后缀被反复比较</text>
</g>
<g class="diagram-hotspot" data-hotspot="worst-count" tabindex="0" role="button">
<rect x="40" y="224" width="330" height="86" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="205" y="252" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏比较次数</text>
<text x="205" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n(n-1)/2 = 10 次（n=5）</text>
<text x="205" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(n²)</text>
</g>
<g class="diagram-hotspot" data-hotspot="correct-brute" tabindex="0" role="button">
<rect x="390" y="224" width="330" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="252" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案正确：全 0</text>
<text x="555" y="276" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只是做了大量无效比较</text>
<text x="555" y="296" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个 i 都扫到底</text>
</g>
</svg>`,
          hotspots: [
            { id: "scan-i", title: "单次扫描", detail: "i=0 的 90° 向右扫描，j 从 1 到 4 全部比它冷，一次都没命中，却比较了 4 次。", relatedFrame: "contrast" },
            { id: "repeat-scan", title: "重复劳动", detail: "i=1 又从 j=2 开始重看 70°、60°、50°，同一段后缀被不同起点反复检查，这是 O(n²) 的来源。", relatedFrame: "contrast" },
            { id: "worst-count", title: "最坏次数", detail: "n=5 时最坏比较 4+3+2+1=10 次；n=1000 时接近 50 万次，而单调栈只要约 2000 次操作。", relatedFrame: "contrast" },
            { id: "correct-brute", title: "答案正确", detail: "递减数组的正确答案是全 0，暴力法最终也能得到，但代价是每个起点都扫到末尾。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "stack-mode",
          label: "单调栈：一次扫描",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="单调栈工作量">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="push-once" tabindex="0" role="button">
<rect x="40" y="44" width="330" height="84" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个下标入栈 1 次</text>
<text x="205" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">5 个元素 → 5 次入栈</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop-once" tabindex="0" role="button">
<rect x="390" y="44" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个下标最多出栈 1 次</text>
<text x="555" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">递减数组一次都不弹</text>
</g>
<g class="diagram-hotspot" data-hotspot="total-ops" tabindex="0" role="button">
<rect x="40" y="148" width="680" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">总操作 ≤ 2n = 10 次，而暴力最坏也是 10 次</text>
<text x="380" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n 变大时单调栈保持 2n，暴力是 n²/2</text>
</g>
<g class="diagram-hotspot" data-hotspot="stack-space" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间：最坏递减时栈保存全部下标</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(n) 额外空间换取 O(n) 时间</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">暴力只需 O(1) 辅助空间</text>
</g>
</svg>`,
          hotspots: [
            { id: "push-once", title: "入栈次数", detail: "5 个下标各入栈一次；即使数组递增导致频繁弹出，每个下标也只入栈一次。", relatedFrame: "trace" },
            { id: "pop-once", title: "出栈次数", detail: "每个下标出栈后不会再回来；递减数组里一次都不弹，最坏也只是 5 次。", relatedFrame: "trace" },
            { id: "total-ops", title: "总操作", detail: "入栈 5 次加出栈不超过 5 次，合计不超过 10 次；n=1000 时约 2000 次，而暴力约 50 万次。", relatedFrame: "trace" },
            { id: "stack-space", title: "空间代价", detail: "单调栈最坏保存 n 个下标（严格递减），需要 O(n) 额外空间；这是用空间换时间的典型取舍。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "暴力：O(n²)",
        afterLabel: "单调栈：O(n)",
        sliderLabel: "拖动滑杆对比递减数组上的比较次数",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力比较次数\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">暴力：n(n-1)/2 次比较</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">n=5 时 10 次，n=1000 时约 50 万次</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"单调栈操作次数\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">单调栈：≤ 2n 次操作</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">n=5 时 10 次，n=1000 时约 2000 次</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-stack",
      title: "主解法 trace：单调栈存下标",
      kind: "trace",
      visualizerType: "stack-queue",
      summary:
        "该场景逐步演示单调栈：读入今天的温度，连续弹出更冷的栈顶并写入距离，再把今天入栈，最后处理剩余下标。每一步显示栈内容与 answer 的具体数值，并在第一次弹出时提出预测问题。与 contrast 场景的右扫相比，这里每个下标只进出栈一次。",
      presets: [
        { label: "常规：8 天混合温度", value: "73,74,75,71,69,72,76,73", explanation: "常规用例，answer [1,1,4,2,1,1,0,0]，既有连续弹出也有遗留。" },
        { label: "边界：严格递增", value: "30,40,50,60", explanation: "边界用例，answer [1,1,1,0]；栈始终只有 1 个元素，最后统一清空。" },
        { label: "反直觉：严格递减", value: "90,80,70,60,50", explanation: "反直觉用例，answer 全 0；栈增长到 5 个元素，一次也不弹出。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的温度，例如：73,74,75,71,69,72,76,73",
        placeholder: "例如: 73,74,75,71,69,72,76,73",
        example: "73,74,75,71,69,72,76,73",
        limits: "1~30 个 0~100 的整数；空串、非整数、越界值都会返回温和的中文错误。",
      },
      parseInput: parseLc0739Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          "4": "栈中只存下标，温度通过 temps 下标读取。",
          "6": "严格小于才弹出：相等不算更暖。",
          "8": "距离就是下标差 i - j。",
          "9": "今天处理完后自己也要等待。",
        },
        js: {
          "3": "answer 先全部填 0，未结算的保持 0。",
          "4": "用普通数组模拟栈，末尾是栈顶。",
          "7": "while 保证连续弹出多个更冷的等待者。",
          "9": "写入等待天数。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：栈中下标递增、温度递减；每个下标最多进出栈一次，answer 在弹出时一次写对。",
      quizPromptCount: 1,
      ariaLabel: "每日温度动画舞台：温度数组、单调栈与 answer 队列同步变化。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：向右暴力扫描",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示暴力法：对每个 i 向右逐个比较，命中第一个更高温度就记录距离，扫到末尾则保持 0。它和 trace 场景的单调栈形成对照：暴力法重复检查同一段后缀，而单调栈把这些等待者一次性结算。",
      presets: [
        { label: "常规：73,74,75,71", value: "73,74,75,71", explanation: "常规用例，answer [1,1,0,0]；前两个很快命中，后两个扫到末尾。" },
        { label: "边界：全相同 50,50,50", value: "50,50,50", explanation: "边界用例，answer [0,0,0]；相等不算更暖，每次都要扫到末尾。" },
        { label: "反直觉：90,80,70", value: "90,80,70", explanation: "反直觉用例，严格递减，每个 i 都白白扫完剩余部分。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的温度",
        placeholder: "例如: 73,74,75,71",
        example: "73,74,75,71",
        limits: "1~30 个 0~100 的整数；非法输入返回 ok:false。",
      },
      parseInput: parseLc0739Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          "5": "内层 j 从 i+1 向右扫描。",
          "6": "严格大于才是更暖日。",
          "7": "记录距离后立即 break。",
        },
        js: {
          "5": "j 从 i+1 开始。",
          "6": "命中条件与题目一致。",
          "8": "break 跳出内层循环。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：answer[i] 只由 i 右侧第一个更暖日决定，与其它起点无关。",
      quizPromptCount: 1,
      ariaLabel: "暴力右扫动画舞台：温度数组、i/j 指针与 answer 辅助行。",
    },
  ],

  pitfalls: [
    {
      title: "用 ≤ 比较导致相等温度被弹出",
      badHtml: "<p>错误做法：while 条件写成 temps[栈顶] ≤ 今天温度，相等时也弹出。</p>",
      goodHtml: "<p>正确做法：使用严格小于，相等温度不算更暖，应继续等待。</p>",
      badCode: "while (stack.length && temps[stack[stack.length - 1]] <= t) {\n  answer[stack.pop()] = i;\n}",
      goodCode: "while (stack.length && temps[stack[stack.length - 1]] < t) {\n  const j = stack.pop();\n  answer[j] = i - j;\n}",
      why: "题目要求严格更高温度；相等时弹出会得到错误的等待天数。",
    },
    {
      title: "栈里存温度而不是下标",
      badHtml: "<p>错误做法：栈只存温度值，弹出时无法知道对应哪一天，也算不出距离。</p>",
      goodHtml: "<p>正确做法：栈存下标，比较时用 temps[idx]，距离用 i - idx。</p>",
      badCode: "const stack = [];\n// ...\nif (stack.length && stack[stack.length - 1] < t) {\n  stack.pop();\n  // 不知道这是第几天，无法写 answer\n}",
      goodCode: "const stack = [];\n// ...\nwhile (stack.length && temps[stack[stack.length - 1]] < t) {\n  const j = stack.pop();\n  answer[j] = i - j;\n}",
      why: "距离依赖下标差，重复温度也让“存值”无法区分先后。",
    },
  ],

  interview: [
    {
      question: "为什么单调栈的均摊复杂度是 O(1) 每次操作？",
      answer:
        "每个下标入栈一次、出栈一次，while 的总弹出次数不超过 n；把总代价摊到 n 次遍历上，每次均摊常数。即使某一天连续弹出很多个，也只是把之前“存起来”的工作一次性还清。",
      followUp: "如果要求左边第一个更高温度，栈和遍历方向要怎么改？",
    },
    {
      question: "这道题还能用什么方法？各自复杂度如何？",
      answer:
        "暴力 O(n²)；单调栈 O(n)；也可以从右往左用另一种单调栈或线段树/树状数组做区间最值查询，O(n log n)。温度范围只有 0~100 时甚至可以用“下一个出现位置”数组做到近似 O(100n)，但通用性最好的仍是单调栈。",
      followUp: "温度范围有限这个条件能怎样利用？",
    },
  ],

  quiz: [
    {
      question: "栈中保存的是什么？",
      options: ["温度值", "还没等到更暖日的下标", "已经算完答案的下标"],
      answerIndex: 1,
      explanation: "存下标才能读温度并计算距离 i - j；算完的下标会立刻弹出。",
    },
    {
      question: "弹出条件应该使用哪种比较？",
      options: ["temps[栈顶] ≤ 今天", "temps[栈顶] < 今天", "temps[栈顶] > 今天"],
      answerIndex: 1,
      explanation: "严格更高才算更暖，相等温度不能弹出。",
    },
    {
      question: "遍历结束后栈中剩余下标的 answer 是？",
      options: ["0", "n - i", "必须清空为 -1"],
      answerIndex: 0,
      explanation: "它们右侧没有更高温度，答案保持初始值 0。",
    },
    {
      question: "单调栈解法的空间复杂度是？",
      options: ["O(1)", "O(n)", "O(n²)"],
      answerIndex: 1,
      explanation: "最坏（严格递减）时栈保存全部下标，需要 O(n) 额外空间。",
    },
  ],

  relatedProblems: [
    { id: "lc0084", reason: "柱状图中最大的矩形同样用单调栈，但弹出时计算的是宽度与面积。" },
    { id: "lc0239", reason: "滑动窗口最大值使用单调队列，可与单调栈的弹出规则对照。" },
  ],
  relatedTopicIds: ["05-monotonic-stack"],
};

export default PROBLEM_DATA;
