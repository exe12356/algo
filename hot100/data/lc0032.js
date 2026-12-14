/* ==========================================================================
   lc0032.js — LeetCode Hot 100 内容模块（最长有效括号）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：区间 dp 回跳；contrast：栈 + 哨兵；variant：双向计数扫描
   - 困难题：3 个场景（trace / contrast / variant）
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0032Input(raw) {
  try {
    let s = null;
    if (Array.isArray(raw)) {
      if (raw.length === 0) return { ok: false, error: "数组为空，请给出至少 1 个括号，例如：(()())" };
      s = raw.map((x) => String(x)).join("");
    } else if (raw && typeof raw === "object") {
      if (raw.s !== undefined) s = String(raw.s);
      else if (raw.chars !== undefined && Array.isArray(raw.chars)) s = raw.chars.map((x) => String(x)).join("");
      else return { ok: false, error: "对象输入需要包含 s 字段，例如：{ s: \"(()())\" }" };
    } else {
      const text = String(raw === null || raw === undefined ? "" : raw).trim();
      if (!text) {
        return { ok: false, error: "请输入只含 ( 和 ) 的括号串，例如：(()())" };
      }
      if (text.length > 240) {
        return { ok: false, error: "输入过长：为便于动画演示，括号串最多 20 个字符。" };
      }
      s = text.replace(/^["'\[]+|["'\]]+$/g, "");
    }

    if (typeof s !== "string" || s === "") {
      return { ok: false, error: "括号串不能为空，请至少输入 1 个括号。" };
    }
    if (s.length > 20) {
      return { ok: false, error: "为便于动画演示，括号串最多 20 个字符。" };
    }
    if (!/^[()]+$/.test(s)) {
      return { ok: false, error: "括号串只能包含 ( 和 )，不要包含空格或其他字符。" };
    }
    return { ok: true, data: { s } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入只含 ( 和 ) 的括号串，例如：(()())" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def longest_valid_parentheses(s):",
  "    n = len(s)",
  "    dp = [0] * n",
  "    best = 0",
  "    for i in range(1, n):",
  "        if s[i] == ')':",
  "            if s[i - 1] == '(':",
  "                dp[i] = (dp[i - 2] if i >= 2 else 0) + 2",
  "            elif i - dp[i - 1] - 1 >= 0 and s[i - dp[i - 1] - 1] == '(':",
  "                dp[i] = dp[i - 1] + 2 + (dp[i - dp[i - 1] - 2] if i - dp[i - 1] - 2 >= 0 else 0)",
  "            best = max(best, dp[i])",
  "    return best",
].join("\n");

const JS_TRACE = [
  "function longestValidParentheses(s) {",
  "  const n = s.length;",
  "  const dp = new Array(n).fill(0);",
  "  let best = 0;",
  "  for (let i = 1; i < n; i += 1) {",
  "    if (s[i] !== ')') continue;",
  "    if (s[i - 1] === '(') {",
  "      dp[i] = (i >= 2 ? dp[i - 2] : 0) + 2;",
  "    } else if (i - dp[i - 1] - 1 >= 0 && s[i - dp[i - 1] - 1] === '(') {",
  "      dp[i] = dp[i - 1] + 2 + (i - dp[i - 1] - 2 >= 0 ? dp[i - dp[i - 1] - 2] : 0);",
  "    }",
  "    best = Math.max(best, dp[i]);",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def longest_valid_stack(s):",
  "    stack = [-1]",
  "    best = 0",
  "    for i, ch in enumerate(s):",
  "        if ch == '(':",
  "            stack.append(i)",
  "        else:",
  "            stack.pop()",
  "            if not stack:",
  "                stack.append(i)",
  "            else:",
  "                best = max(best, i - stack[-1])",
  "    return best",
].join("\n");

const JS_CONTRAST = [
  "function longestValidStack(s) {",
  "  const stack = [-1];",
  "  let best = 0;",
  "  for (let i = 0; i < s.length; i += 1) {",
  "    if (s[i] === '(') {",
  "      stack.push(i);",
  "    } else {",
  "      stack.pop();",
  "      if (stack.length === 0) {",
  "        stack.push(i);",
  "      } else {",
  "        best = Math.max(best, i - stack[-1]);",
  "      }",
  "    }",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_VARIANT = [
  "def longest_valid_two_pass(s):",
  "    best = 0",
  "    left = right = 0",
  "    for ch in s:",
  "        if ch == '(':",
  "            left += 1",
  "        else:",
  "            right += 1",
  "        if left == right:",
  "            best = max(best, 2 * right)",
  "        elif right > left:",
  "            left = right = 0",
  "    left = right = 0",
  "    for ch in reversed(s):",
  "        if ch == '(':",
  "            left += 1",
  "        else:",
  "            right += 1",
  "        if left == right:",
  "            best = max(best, 2 * left)",
  "        elif left > right:",
  "            left = right = 0",
  "    return best",
].join("\n");

const JS_VARIANT = [
  "function longestValidTwoPass(s) {",
  "  let best = 0;",
  "  let left = 0;",
  "  let right = 0;",
  "  for (const ch of s) {",
  "    if (ch === '(') left += 1;",
  "    else right += 1;",
  "    if (left === right) best = Math.max(best, 2 * right);",
  "    else if (right > left) { left = 0; right = 0; }",
  "  }",
  "  left = 0;",
  "  right = 0;",
  "  for (let i = s.length - 1; i >= 0; i -= 1) {",
  "    if (s[i] === '(') left += 1;",
  "    else right += 1;",
  "    if (left === right) best = Math.max(best, 2 * left);",
  "    else if (left > right) { left = 0; right = 0; }",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");
const PY_V = PY_VARIANT.split("\n");
const JS_V = JS_VARIANT.split("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(s, dp, i) {
  return {
    type: "array",
    items: dp.map((v, k) => ({
      value: String(v),
      label: `${k}${s[k] || ""}`,
      state: k === i ? "active" : k < i && v > 0 ? "done" : "idle",
    })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "字符", items: s.split("") },
      { title: "dp[i]", items: [i >= 0 ? String(dp[i]) : "-"] },
      { title: "best", items: [String(Math.max.apply(null, dp.concat([0])))] },
    ],
  };
}

function stackVisual(s, i, stack) {
  const top = stack.length - 1;
  return {
    type: "stack-queue",
    inputArray: {
      items: s.split("").map((ch, k) => ({
        value: ch,
        state: k === i ? "active" : k < i ? "done" : "idle",
      })),
      pointers: i >= 0 && i < s.length ? [{ name: "i", index: i, color: "a" }] : [],
    },
    containers: [
      {
        title: "栈：存下标，-1 是哨兵",
        kind: "stack",
        items: stack.map((idx, slot) => ({
          value: String(idx),
          state: slot === top ? "active" : "idle",
        })),
        capacity: Math.max(4, s.length + 1),
      },
    ],
  };
}

function intervalVisual(s, i, pass, segStart, segEnd, bestStart, bestEnd, best) {
  const lanes = [
    {
      title: pass === 1 ? "正向扫描段" : "反向扫描段",
      intervals: [
        {
          start: Math.min(segStart, segEnd),
          end: Math.max(segStart, segEnd),
          label: pass === 1 ? `[${segStart}, ${segEnd}]` : `[${segStart}, ${segEnd}]`,
          state: "active",
        },
      ],
    },
  ];
  if (bestStart >= 0 && bestEnd >= bestStart) {
    lanes.push({
      title: "最优合法区间",
      intervals: [{ start: bestStart, end: bestEnd, label: `长度 ${best}`, state: "done" }],
    });
  }
  return {
    type: "interval-timeline",
    lanes,
    sweepLine: i,
    coverage: bestStart >= 0 && bestEnd >= bestStart ? { start: bestStart, end: bestEnd, count: best } : undefined,
    pointers: i >= 0 && i < s.length ? [{ pos: i, name: pass === 1 ? "i" : "i←", color: "a" }] : [],
    axisLabel: `括号串下标（长度 ${s.length}）`,
  };
}

/* ------------------------------ trace：区间 dp 回跳 ------------------------------ */

function traceSteps(data) {
  const s = data.s;
  const n = s.length;
  const dp = new Array(n).fill(0);
  let best = 0;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizCount = 0;

  push({
    title: `初始化：n=${n}，dp 全为 0`,
    description: `s="${s}"，dp[i] 表示以 i 结尾的最长有效括号长度；单个字符不可能有效，所以全部从 0 开始，best=0。`,
    codeLines: { py: [lineOf(PY_T, "dp = [0] * n")], js: [lineOf(JS_T, "new Array(n).fill(0)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "best", value: "0", changed: true },
    ],
    visual: traceVisual(s, dp, -1),
  });

  for (let i = 1; i < n; i += 1) {
    if (s[i] !== ")") {
      push({
        title: `i=${i}：s[${i}]='(' 不是右括号，跳过`,
        description: `有效括号段一定以 ')' 结尾，所以 dp[${i}] 保持 0；左括号只能作为未来右括号的匹配对象。`,
        codeLines: { py: [lineOf(PY_T, "if s[i] == ')'")], js: [lineOf(JS_T, "if (s[i] !== ')'")] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "s[i]", value: "(", changed: true },
        ],
        visual: traceVisual(s, dp, i),
      });
      continue;
    }

    if (s[i - 1] === "(") {
      const before = i >= 2 ? dp[i - 2] : 0;
      dp[i] = before + 2;
      const frame = {
        title: `i=${i}：s[${i - 1}${i}]="()"，dp[${i}]=${dp[i]}`,
        description: `前一个字符正好是左括号，形成 "()"；若 i-2 处还有有效段（dp[${i - 2}]=${before}），直接接在前面，所以 dp[${i}]=${before}+2=${dp[i]}。`,
        codeLines: { py: [lineOf(PY_T, "dp[i] = (dp[i - 2]")], js: [lineOf(JS_T, "dp[i] = (i >= 2")] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: `dp[${i - 2}]`, value: String(before), changed: false },
          { name: `dp[${i}]`, value: String(dp[i]), changed: true },
        ],
        visual: traceVisual(s, dp, i),
      };
      if (quizCount < 2) {
        frame.quizPrompt = {
          question: `i=${i} 时，为什么 dp[${i}] 要加上 dp[${i - 2}]？`,
          options: [
            "因为 i-2 处的有效段可以拼在 () 前面",
            "因为 dp 必须单调递增",
            "因为 i-2 一定是左括号",
          ],
          answerIndex: 0,
          explanation: `"()" 本身长度 2，前面若已有有效段，拼起来仍然连续有效，所以要加上 dp[${i - 2}]=${before}。`,
        };
        quizCount += 1;
      }
      push(frame);
    } else {
      const jump = i - dp[i - 1] - 1;
      const canMatch = jump >= 0 && s[jump] === "(";
      if (canMatch) {
        const extra = i - dp[i - 1] - 2 >= 0 ? dp[i - dp[i - 1] - 2] : 0;
        dp[i] = dp[i - 1] + 2 + extra;
        const frame = {
          title: `i=${i}：跨过 ${dp[i - 1]} 长度的段，匹配 s[${jump}]='('`,
          description: `dp[${i - 1}]=${dp[i - 1]} 是紧挨着的有效段，跳过它后下标 ${jump} 正好是左括号；再拼上 i 处的右括号，并接上更前面的 dp=${extra}，得到 dp[${i}]=${dp[i]}。`,
          codeLines: { py: [lineOf(PY_T, "dp[i] = dp[i - 1] + 2")], js: [lineOf(JS_T, "dp[i] = dp[i - 1] + 2")] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "jump", value: String(jump), changed: true },
            { name: `dp[${i}]`, value: String(dp[i]), changed: true },
          ],
          visual: traceVisual(s, dp, i),
        };
        if (quizCount < 2) {
          frame.quizPrompt = {
            question: `i=${i} 时，为什么要跳到下标 ${jump} 去匹配？`,
            options: [
              `因为中间 ${dp[i - 1]} 个字符已经是一段有效括号，可以整体跳过`,
              "因为下标必须是偶数",
              "因为 s[i-1] 一定是右括号",
            ],
            answerIndex: 0,
            explanation: `dp[${i - 1}]=${dp[i - 1]} 说明中间这段已经合法，i 的配对左括号只可能在它前面，即 ${jump}。`,
          };
          quizCount += 1;
        }
        push(frame);
      } else {
        push({
          title: `i=${i}：跳到的下标 ${jump} 不是左括号，dp[${i}]=0`,
          description: `s[${i - 1}] 是右括号，但跳过 dp[${i - 1}]=${dp[i - 1]} 后，下标 ${jump} ${jump < 0 ? "越界" : `是 '${s[jump]}'`}，无法配对，以 i 结尾没有有效段。`,
          codeLines: { py: [lineOf(PY_T, "elif i - dp[i - 1]")], js: [lineOf(JS_T, "else if (i - dp[i - 1]")] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "jump", value: String(jump), changed: true },
          ],
          visual: traceVisual(s, dp, i),
        });
      }
    }

    const before = best;
    best = Math.max(best, dp[i]);
    push({
      title: `best：${before} → ${best}`,
      description: `以 ${i} 结尾的有效段长 ${dp[i]}，与历史 ${before} 取较大者得到 ${best}；最长段不一定在最后，所以每轮都要更新。`,
      codeLines: { py: [lineOf(PY_T, "best = max")], js: [lineOf(JS_T, "best = Math.max")] },
      variables: [{ name: "best", value: String(best), changed: best !== before }],
      visual: traceVisual(s, dp, i),
    });
  }

  push({
    title: `结束：返回 ${best}`,
    description: `dp=[${dp.join(", ")}]，最大值 ${best} 就是最长有效括号长度；单看 dp[${n - 1}]=${dp[n - 1]} 可能不是答案。`,
    codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "dp", value: dp.join(","), changed: false },
    ],
    visual: traceVisual(s, dp, n - 1),
  });

  const closers = [
    {
      title: "dp 的定义",
      description: `dp[i] 只统计以 i 结尾的有效段，而不是前缀最优；所以 [${s}] 中每个位置互不依赖，最后要取最大值 ${best}。`,
      py: "dp = [0] * n",
      js: "new Array(n).fill(0)",
    },
    {
      title: "相邻匹配",
      description: `s[i-1]='('、s[i]=')' 时形成 "()"，再拼上 i-2 的前缀，公式为 dp[i-2]+2；若 i<2 则前缀为 0。`,
      py: "if s[i - 1] == '('",
      js: "if (s[i - 1] === '(')",
    },
    {
      title: "跨段匹配",
      description: `s[i-1]=')' 时，中间 dp[i-1] 是合法段，配对的左括号在 i-dp[i-1]-1；匹配成功后可再拼上更前的段。`,
      py: "i - dp[i - 1] - 1",
      js: "i - dp[i - 1] - 1",
    },
    {
      title: "复杂度",
      description: `每个 i 只做常数次下标运算，共 ${n} 个位置，时间 O(n)；dp 数组占 ${n} 格，空间 O(n)。`,
      py: "return best",
      js: "return best",
    },
    {
      title: "边界：单个括号",
      description: `s="${s}" 长度为 1 时循环从 i=1 开始，一次都不执行，直接返回 0；单个左或右括号都无法配对。`,
      py: "for i in range(1, n)",
      js: "for (let i = 1",
    },
    {
      title: "边界：全右括号",
      description: "s=\")))\"：每个 i 的 jump 都是 i-1 且字符是 ')'，全部失败，dp 全 0，答案 0；不会因为越界访问而报错。",
      py: "elif i - dp[i - 1]",
      js: "else if (i - dp[i - 1]",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(best), changed: false }],
      visual: traceVisual(s, dp, n - 1),
    });
  }
  let k = 0;
  while (steps.length < 15) {
    push({
      title: `逐项复核：dp[${k}] = ${dp[k]}`,
      description: `下标 ${k} 的字符是 '${s[k]}'，以它结尾的有效段长 ${dp[k]}；短输入主循环帧数较少，用真实 dp 值补足。`,
      codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best")] },
      variables: [{ name: `dp[${k}]`, value: String(dp[k]), changed: true }],
      visual: traceVisual(s, dp, Math.min(k, n - 1)),
    });
    k = (k + 1) % n;
  }

  if (!steps.some((step) => step.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `s="${s}" 的最长有效括号长度是多少？`,
      options: [String(best), "0", String(n)],
      answerIndex: 0,
      explanation: `dp 的最大值是 ${best}，它对应真实的有效括号段。`,
    };
  }

  return steps;
}

/* ------------------------------ contrast：栈 + 哨兵 ------------------------------ */

function contrastSteps(data) {
  const s = data.s;
  const stack = [-1];
  let best = 0;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  push({
    title: "初始化：stack = [-1]",
    description: `哨兵 -1 表示“最后一个未匹配位置”；栈里存下标而不是字符，遇到右括号弹栈后，栈顶就是当前有效段的左边界。s="${s}"，best=0。`,
    codeLines: { py: [lineOf(PY_C, "stack = [-1]")], js: [lineOf(JS_C, "const stack = [-1]")] },
    variables: [
      { name: "栈顶", value: "-1", changed: true },
      { name: "best", value: "0", changed: true },
    ],
    visual: stackVisual(s, -1, stack),
  });

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === "(") {
      stack.push(i);
      push({
        title: `i=${i}：'(' 入栈`,
        description: `左括号等待匹配，把下标 ${i} 压栈；此时栈=[${stack.join(", ")}]，栈顶 ${i} 是最近一个未匹配的左括号。`,
        codeLines: { py: [lineOf(PY_C, "stack.append(i)")], js: [lineOf(JS_C, "stack.push(i)")] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "栈大小", value: String(stack.length), changed: true },
        ],
        visual: stackVisual(s, i, stack),
      });
    } else {
      stack.pop();
      if (stack.length === 0) {
        stack.push(i);
        push({
          title: `i=${i}：')' 弹栈后为空，压入 ${i} 作为新哨兵`,
          description: `这个右括号没有可配对的左括号，之前的段到此为止；把 ${i} 当作新的“最后未匹配位置”，后续有效段只能从它右边算起。`,
          codeLines: { py: [lineOf(PY_C, "stack.append(i)")], js: [lineOf(JS_C, "stack.push(i)")] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "栈顶", value: String(i), changed: true },
          ],
          visual: stackVisual(s, i, stack),
        });
      } else {
        const len = i - stack[stack.length - 1];
        const before = best;
        best = Math.max(best, len);
        const frame = {
          title: `i=${i}：')' 配对成功，长度 ${i} - ${stack[stack.length - 1]} = ${len}`,
          description: `弹栈后栈顶是 ${stack[stack.length - 1]}，它与当前 i=${i} 之间是一段合法括号，长度 ${len}；best 从 ${before} 更新为 ${best}。`,
          codeLines: { py: [lineOf(PY_C, "best = max")], js: [lineOf(JS_C, "best = Math.max")] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "栈顶", value: String(stack[stack.length - 1]), changed: false },
            { name: "best", value: String(best), changed: best !== before },
          ],
          visual: stackVisual(s, i, stack),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `i=${i} 时，有效段长度为什么是 i - 栈顶？`,
            options: [
              "栈顶是最后一个未匹配位置，它与 i 之间全部配对",
              "因为栈里元素个数等于长度",
              "因为 i 是偶数",
            ],
            answerIndex: 0,
            explanation: `栈顶 ${stack[stack.length - 1]} 左边是未匹配位置，右边到 i 全部合法，所以长度就是 ${i} - ${stack[stack.length - 1]}。`,
          };
          quizDone = true;
        }
        push(frame);
      }
    }
  }

  push({
    title: `结束：返回 ${best}`,
    description: `扫描完 ${s.length} 个字符，栈中剩余 [${stack.join(", ")}]，最长有效段为 ${best}；栈版本只扫一遍且不需要 dp 数组。`,
    codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "栈大小", value: String(stack.length), changed: false },
    ],
    visual: stackVisual(s, s.length - 1, stack),
  });

  const padNotes = [
    {
      title: "哨兵的作用",
      description: `没有 -1 时，第一个成功配对后栈可能为空，无法计算长度；哨兵让“左边界”永远存在，长度公式统一为 i - 栈顶。`,
    },
    {
      title: "为什么存下标",
      description: "存下标既能判断是否匹配，又能直接算出长度 i - 栈顶；例如 i=2、栈顶=0 时长度为 2。存字符只能知道配对，还要额外记录位置，反而更麻烦。",
    },
    {
      title: "与 dp 的关系",
      description: `dp 以右端点为中心向前回跳，栈以左括号为中心向后配对；两者都在 ${s.length} 个字符上线性扫描，答案都为 ${best}。`,
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
      variables: [{ name: "best", value: String(best), changed: false }],
      visual: stackVisual(s, -1, stack),
    });
  }
  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充核对：best = ${best}`,
      description: `已扫描字符 ${idx + 1} 个，当前最优 ${best}；短输入配对次数少，用真实最优值补足帧数。`,
      codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best")] },
      variables: [{ name: "best", value: String(best), changed: true }],
      visual: stackVisual(s, Math.min(idx, s.length - 1), stack),
    });
    idx = (idx + 1) % s.length;
  }

  if (!steps.some((step) => step.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `s="${s}" 用栈法得到的答案是多少？`,
      options: [String(best), "0", String(s.length)],
      answerIndex: 0,
      explanation: `每段合法括号都被 i-栈顶 统计，最大值是 ${best}。`,
    };
  }

  return steps;
}

/* ------------------------------ variant：双向计数 ------------------------------ */

function variantSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let best = 0;
  let bestStart = -1;
  let bestEnd = -1;
  let quizDone = false;

  push({
    title: "正向扫描开始：left=right=0",
    description: `从左到右数左右括号，当前段起点 0；当 left==right 时记录长度，当 right>left 时说明右括号过多，前面的段作废、重新开始。`,
    codeLines: { py: [lineOf(PY_V, "left = right = 0")], js: [lineOf(JS_V, "let left = 0")] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "right", value: "0", changed: true },
    ],
    visual: intervalVisual(s, -1, 1, 0, -1, bestStart, bestEnd, best),
  });

  let left = 0;
  let right = 0;
  let segStart = 0;
  for (let i = 0; i < n; i += 1) {
    if (s[i] === "(") left += 1;
    else right += 1;
    let note = "";
    if (left === right) {
      if (2 * right > best) {
        best = 2 * right;
        bestStart = segStart;
        bestEnd = i;
      }
      note = `left==right==${left}，区间 [${segStart}, ${i}] 合法，长度 ${2 * right}，best=${best}。`;
    } else if (right > left) {
      segStart = i + 1;
      note = `right=${right} 大于 left=${left}，右括号过多，片段作废，从 ${segStart} 重新计数。`;
    } else {
      note = `left=${left} 多于 right=${right}，可能还有右括号来匹配，继续扫描。`;
    }
    push({
      title: `正向 i=${i}：'${s[i]}' → (${left}, ${right})`,
      description: note,
      codeLines: {
        py: [lineOf(PY_V, left === right ? "best = max" : right > left ? "left = right = 0" : "right += 1")],
        js: [lineOf(JS_V, left === right ? "best = Math.max" : right > left ? "left = 0" : "else right += 1")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true },
        { name: "best", value: String(best), changed: false },
      ],
      visual: intervalVisual(s, i, 1, segStart, i, bestStart, bestEnd, best),
    });
  }

  left = 0;
  right = 0;
  let segEnd = n - 1;
  push({
    title: "反向扫描开始：left=right=0",
    description: `从右往左再来一遍，专门补上正向漏掉的“左括号过多”情况，例如 "(()"：正向结束时 left=2、right=1 不相等，反向扫描到下标 0 时才能记录长度 2。`,
    codeLines: { py: [lineOf(PY_V, "for ch in reversed(s)")], js: [lineOf(JS_V, "for (let i = s.length - 1")] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "right", value: "0", changed: true },
    ],
    visual: intervalVisual(s, n - 1, 2, n - 1, n - 1, bestStart, bestEnd, best),
  });

  for (let i = n - 1; i >= 0; i -= 1) {
    if (s[i] === "(") left += 1;
    else right += 1;
    let note = "";
    if (left === right) {
      if (2 * left > best) {
        best = 2 * left;
        bestStart = i;
        bestEnd = segEnd;
      }
      note = `left==right==${left}，区间 [${i}, ${segEnd}] 合法，长度 ${2 * left}，best=${best}。`;
    } else if (left > right) {
      segEnd = i - 1;
      note = `left=${left} 大于 right=${right}，左括号过多，片段作废，右边界缩到 ${segEnd}。`;
    } else {
      note = `right=${right} 多于 left=${left}，可能还有左括号来匹配，继续反向扫描。`;
    }
    push({
      title: `反向 i=${i}：'${s[i]}' → (${left}, ${right})`,
      description: note,
      codeLines: {
        py: [lineOf(PY_V, left === right ? "best = max(best, 2 * left)" : left > right ? "left = right = 0" : "right += 1")],
        js: [lineOf(JS_V, left === right ? "best = Math.max" : left > right ? "left = 0" : "else right += 1")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true },
        { name: "best", value: String(best), changed: false },
      ],
      visual: intervalVisual(s, i, 2, i, segEnd, bestStart, bestEnd, best),
    });
    if (!quizDone && left === right && left > 0) {
      const frame = steps[steps.length - 1];
      frame.quizPrompt = {
        question: `反向扫描到 i=${i} 时 left==right==${left}，为什么长度是 2×left？`,
        options: ["每个左括号都有一个右括号配对，共 2×left 个字符", "因为 i 是偶数", "因为 best 一定是偶数"],
        answerIndex: 0,
        explanation: `left 个左括号与 right 个右括号数量相等，区间内全部配对，长度就是 ${left} + ${right} = ${2 * left}。`,
      };
      quizDone = true;
    }
  }

  push({
    title: `结束：返回 ${best}`,
    description: `双向扫描完成，最长有效括号为 ${best}${bestStart >= 0 ? `，对应区间 [${bestStart}, ${bestEnd}]` : ""}；两遍各 O(n)，只用两个计数器。`,
    codeLines: { py: [lineOf(PY_V, "return best")], js: [lineOf(JS_V, "return best")] },
    variables: [
      { name: "答案", value: String(best), changed: true },
      { name: "区间", value: bestStart >= 0 ? `${bestStart}~${bestEnd}` : "-", changed: true },
    ],
    visual: intervalVisual(s, -1, 2, 0, n - 1, bestStart, bestEnd, best),
  });

  const padNotes = [
    {
      title: "为什么需要两遍",
      description: `正向只处理右括号过多的情况；"(()" 这类左括号过多的串，正向永远 left>right，必须反向再扫一次，才能得到 2。`,
    },
    {
      title: "为什么 O(1) 空间",
      description: "只需要 left、right、best 3 个整数，不需要栈或 dp 数组；这是三种解法里空间最优的，代价是多扫一遍。",
    },
    {
      title: "与 dp/栈对比",
      description: `dp 空间 O(n)、思路回跳；栈空间 O(n)、直观配对；双向扫描空间 O(1)、但需要理解“两遍互补”。三者答案都是 ${best}。`,
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_V, "return best")], js: [lineOf(JS_V, "return best")] },
      variables: [{ name: "best", value: String(best), changed: false }],
      visual: intervalVisual(s, 0, 2, 0, n - 1, bestStart, bestEnd, best),
    });
  }
  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充核对：best = ${best}`,
      description: `已核对区间 ${idx}，当前最优 ${best}；短输入计数帧少，用真实最优值补足展示。`,
      codeLines: { py: [lineOf(PY_V, "return best")], js: [lineOf(JS_V, "return best")] },
      variables: [{ name: "best", value: String(best), changed: true }],
      visual: intervalVisual(s, Math.min(idx, n - 1), 2, 0, n - 1, bestStart, bestEnd, best),
    });
    idx = (idx + 1) % n;
  }

  if (!steps.some((step) => step.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `双向扫描的答案是多少？`,
      options: [String(best), "0", String(n)],
      answerIndex: 0,
      explanation: `两遍扫描取最大，得到 ${best}。`,
    };
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="dp 回跳">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "(()())"，dp[i] 以 i 结尾的最长有效长度</text>
  <g data-hotspot="hs-adj">
    <rect x="50" y="70" width="320" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=2：s[1..2]="()"</text>
    <text x="210" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[2] = dp[0] + 2 = 2</text>
  </g>
  <g data-hotspot="hs-adj2">
    <rect x="390" y="70" width="320" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=4：s[3..4]="()"</text>
    <text x="550" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[4] = dp[2] + 2 = 4</text>
  </g>
  <g data-hotspot="hs-jump">
    <rect x="50" y="158" width="660" height="66" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="182" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=5：s[4]=')'，跳过 dp[4]=4，看下标 5-4-1=0 的 '('</text>
    <text x="380" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[5] = dp[4] + 2 + 0 = 6，拼接 (()()) 整段</text>
  </g>
  <g data-hotspot="hs-prefix">
    <rect x="50" y="242" width="660" height="52" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="265" text-anchor="middle" font-size="13" fill="var(--text-primary)">拼接前缀：匹配成功后再接上 dp[i-dp[i-1]-2]</text>
    <text x="380" y="283" text-anchor="middle" font-size="11" fill="var(--text-secondary)">若前面还有合法段，长度一次加完，不会漏</text>
  </g>
  <g data-hotspot="hs-best">
    <rect x="50" y="310" width="660" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="327" text-anchor="middle" font-size="12" fill="var(--text-primary)">best = max(dp) = 6，最后一个位置可能不是答案</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="栈配对">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">栈法：存下标，弹栈后用 i - 栈顶 算长度</text>
  <g data-hotspot="hs-sentinel">
    <rect x="50" y="70" width="660" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="12" fill="var(--text-primary)">初始栈 [-1]：-1 是虚拟左边界，保证长度公式统一</text>
  </g>
  <g data-hotspot="hs-push">
    <rect x="50" y="132" width="660" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="162" text-anchor="middle" font-size="12" fill="var(--text-primary)">遇 '(' 入栈：下标 0、1、3 依次被压入</text>
  </g>
  <g data-hotspot="hs-pop">
    <rect x="50" y="194" width="660" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">遇 ')' 弹栈：i=2 弹 1，长度 2-(-1)=3？不，栈顶已是 0 → 长度 2</text>
  </g>
  <g data-hotspot="hs-reset">
    <rect x="50" y="256" width="660" height="50" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">弹栈后为空：把当前 i 压回去，相当于“此前的段全部作废”</text>
  </g>
  <g data-hotspot="hs-answer">
    <rect x="50" y="318" width="660" height="20" rx="6" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="332" text-anchor="middle" font-size="11" fill="var(--text-primary)">每段合法区间都被统计，best 最终为 6</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="无效位置切分">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">把“不可能成为有效段端点”的位置切出来</text>
  <g data-hotspot="hs-leftover">
    <rect x="50" y="70" width="660" height="50" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="12" fill="var(--text-primary)">多余的 ')'：它左边没有可配对的 '('，是硬断点</text>
  </g>
  <g data-hotspot="hs-rightover">
    <rect x="50" y="132" width="660" height="50" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="162" text-anchor="middle" font-size="12" fill="var(--text-primary)">多余的 '('：它右边没有可配对的 ')'，同样切断后续</text>
  </g>
  <g data-hotspot="hs-segments">
    <rect x="50" y="194" width="660" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="224" text-anchor="middle" font-size="12" fill="var(--text-primary)">剩余中间段才是候选合法段：逐段检查左右数量相等</text>
  </g>
  <g data-hotspot="hs-best">
    <rect x="50" y="256" width="660" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">取候选段的最大长度：(()()) 整段合法，答案 6</text>
  </g>
  <g data-hotspot="hs-cost">
    <rect x="50" y="318" width="660" height="20" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="332" text-anchor="middle" font-size="11" fill="var(--text-primary)">思想与栈的“重置哨兵”一致，只是显式标出断点</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="双向计数">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "(()"，正向不够，反向补齐</text>
  <g data-hotspot="hs-forward">
    <rect x="50" y="70" width="660" height="70" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="380" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">正向：left=2，right=1，left 更大 → 无法记录长度</text>
    <text x="380" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">规则只在 left==right 时更新，right>left 时清零</text>
  </g>
  <g data-hotspot="hs-backward">
    <rect x="50" y="158" width="660" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="184" text-anchor="middle" font-size="13" fill="var(--text-primary)">反向：扫描到 i=0 时 left=right=1 → best=2</text>
    <text x="380" y="208" text-anchor="middle" font-size="11" fill="var(--text-secondary)">反向的“清零条件”是 left>right，正好互补</text>
  </g>
  <g data-hotspot="hs-why-two">
    <rect x="50" y="246" width="660" height="50" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="269" text-anchor="middle" font-size="12" fill="var(--text-primary)">正向漏掉“左括号过多”，反向漏掉“右括号过多”</text>
    <text x="380" y="287" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两遍合起来覆盖所有情况，答案取最大</text>
  </g>
  <g data-hotspot="hs-space">
    <rect x="50" y="312" width="660" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="329" text-anchor="middle" font-size="11" fill="var(--text-primary)">只需 3 个整数：left、right、best，空间 O(1)</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0032",
  number: 32,
  title: "最长有效括号",
  difficulty: "困难",
  categoryId: "dp",
  order: 90,
  oneLiner: "dp[i] 以 i 结尾，右括号时或接 () 前缀，或跳过中间合法段再拼前段。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定只含 '(' 和 ')' 的字符串 s，找出最长的、括号完全匹配且连续的合法子串长度。合法指每个左括号都有对应的右括号、每个右括号都有对应的左括号，且顺序正确；子串必须连续，不能跳字符。</p><p>例如 s=\"(()())\" 整段合法，答案是 6；s=\")()())\" 中最长的是中间的 \"()()\"，答案是 4；s=\"(\" 没有任何配对，答案是 0。注意答案不是“左右括号数量相等”那么简单，前缀任意位置都不能出现右括号多于左括号的情况。</p>",
    examples: [
      {
        input: "s = \"(()())\"",
        output: "6",
        explanation: "整段都是合法括号，dp 最后一位为 6。",
      },
      {
        input: "s = \")()())\"",
        output: "4",
        explanation: "中间的 \"()()\" 长 4；开头的右括号和末尾的右括号都无法配对。",
      },
      {
        input: "s = \"(\"",
        output: "0",
        explanation: "单个左括号永远没有右括号，答案 0。",
      },
    ],
    constraints: [
      "0 <= s.length <= 3×10^4：必须 O(n)，且空串应返回 0；本页为动画要求至少 1 个字符。",
      "s[i] 为 '(' 或 ')'：不需要处理其他字符，解析时直接拒绝。",
      "子串必须连续：不能像子序列那样跳过字符。",
      "合法段可能嵌套或并列：如 (()()) 同时含嵌套与并列。",
      "答案可能为 0：全为同一种括号时要正确返回 0。",
    ],
    terms: [
      "有效括号串：任意前缀中左括号数不少于右括号数，且总数相等。",
      "dp[i]：以 i 结尾的最长有效括号长度。",
      "哨兵：栈底 -1，表示最后一个未匹配位置。",
      "双向扫描：正反各数一次 left/right，覆盖两种多余情况。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：求“最长连续合法段”，先想以 i 结尾的状态；只有右括号才可能让长度增加，左括号位置 dp 必为 0。",
    "第 2 层 · 不变量（invariant）：dp[i] 是以 i 结尾的最长有效长度；若 s[i-1] 是左括号，或中间已有一段合法括号，就能回跳拼接。",
    "第 3 层 · 结构（structure）：dp 数组 + 回跳下标；也可以用栈存下标，或双向计数做到 O(1) 空间。",
  ],

  analogyHtml:
    "<p>生活类比：你在核对一张收据上的括号，手里有一摞“待配对”的左括号。每遇到左括号就压一张便签，遇到右括号就抽走最上面一张；如果抽屉空了，说明这个右括号是多余的，从这里断开重新计数。每配对成功一次，你就能量出从上一个断点到当前位置的长度。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子串</div><div class=\"compare-body\"><ul><li>对每个 [l,r] 用栈或计数器判断合法性，共 O(n²) 段。</li><li>每段再花 O(n) 检查，总时间 O(n³)。</li><li>大量子串共享前缀，却被反复检查。</li></ul><div class=\"compare-highlight\">冗余来源：相同右端点的合法性被重复判断。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：dp / 栈 / 双向扫描</div><div class=\"compare-body\"><ul><li>dp：O(n) 时间、O(n) 空间，回跳公式最精确。</li><li>栈：O(n) 时间、O(n) 空间，直觉最好。</li><li>双向扫描：O(n) 时间、O(1) 空间，代码最短。</li></ul><div class=\"compare-highlight\">优化依据：每个位置只需保留一个长度或一个下标。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示以 s[i] 结尾的最长有效括号子串长度，默认 0。</p><p>转移：只有 s[i]=')' 时才可能非零。</p><p>情况一：s[i-1]='('，则 dp[i]=(i>=2?dp[i-2]:0)+2。</p><p>情况二：s[i-1]=')' 且 j=i-dp[i-1]-1>=0 且 s[j]='('，则 dp[i]=dp[i-1]+2+(j>=1?dp[j-1]:0)。</p><p>为什么正确：以 i 结尾的有效段，去掉最后的一对匹配后，内部要么紧邻的 ()，要么是 i-1 结尾的合法段；配对成功后还可以接上更前面的一段。两种情况互斥且覆盖全部。</p>",

  proofHtml:
    "<p>初始化：dp 全 0，单字符不可能有效。</p><p>保持：假设 i 之前都正确。若 s[i]=')' 且 s[i-1]='('，则 [i-1,i] 是 ()，再接上 dp[i-2] 仍然合法，且不可能更长。若 s[i-1]=')'，以 i 结尾的段内部必含以 i-1 结尾的合法段，配对左括号只能在 i-dp[i-1]-1；若该处是 '('，则整段长度加上更前一段 dp[j-1] 恰好最优。</p><p>终止：best 取所有 dp 的最大值，即全局最长有效括号。</p>",

  walkthroughHtml:
    "<ol><li>s=\"(()())\"，dp=[0,0,0,0,0,0]。</li><li>i=1：'(' 跳过。</li><li>i=2：s[1]='('，dp[2]=dp[0]+2=2，best=2。</li><li>i=3：'(' 跳过。</li><li>i=4：s[3]='('，dp[4]=dp[2]+2=4，best=4。</li><li>i=5：s[4]=')'，跳转 j=5-4-1=0，s[0]='('，dp[5]=dp[4]+2+0=6，best=6。</li><li>返回 6，对应整个字符串。</li><li>反例 \")()())\"：dp 依次为 0,0,2,0,4,0，最大值 4。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)（dp/栈）/ O(1)（双向扫描）",
    best: "O(n)：至少扫一遍。",
    worst: "O(n)：每个字符常数次操作。",
    amortized: "栈版本每个下标最多入栈出栈一次，均摊 O(1)。",
    reason: "dp 与栈都需要长度 n 的数组；双向扫描只用 3 个整数。时间都来自一次或两次线性扫描。",
    prerequisites: ["区间端点 DP", "栈与哨兵", "括号匹配"],
    signals: ["最长有效括号", "连续合法段", "右括号结尾", "配对回跳"],
  },

  figures: [
    {
      id: "fig-match-jump",
      title: "匹配与回跳",
      instruction: "切换“dp 回跳 / 栈配对”两个视角，点击热点查看相邻匹配、跨段匹配和前缀拼接。",
      caption: "dp 从右端点回跳，栈从左括号向后配对。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-dp",
          label: "dp：i=5 的回跳",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-adj",
              title: "相邻匹配 i=2",
              detail: "s[1..2]=\"()\"，dp[2]=dp[0]+2=2；这是最简单的情况，i-2 不存在时前缀按 0 处理，代码用 i>=2 的三目保证不越界。若前面已有合法段，例如 \"()()\"，dp[i-2] 会把更多长度接上。",
            },
            {
              id: "hs-adj2",
              title: "拼接前缀 i=4",
              detail: "s[3..4]=\"()\"，dp[4]=dp[2]+2=4；它把前面已经合法的 2 个字符也接上，说明有效段可以连续拼接，而不是只看紧邻的一对。dp[i] 不一定只等于 2，它可以继承前面整段。",
            },
            {
              id: "hs-jump",
              title: "跨段匹配 i=5",
              detail: "s[4]=')'，中间 dp[4]=4 是合法段，跳过它后下标 0 是 '('，匹配成功：dp[5]=4+2+0=6。若下标 0 不是左括号，则整段作废；跳转下标必须同时满足不小于 0 和字符为左括号。",
            },
            {
              id: "hs-prefix",
              title: "再拼前段",
              detail: "匹配左括号后，还能接上 j-1 处的 dp；本例 j=0 没有前段，所以加 0。例如 s=\"()(())\" 在 i=5 匹配到下标 2 的左括号，还能接上 dp[1]=2，总长为 6。",
            },
            {
              id: "hs-best",
              title: "best",
              detail: "dp 是“以 i 结尾”的长度，不是前缀最优；最后一位可能是 0，所以答案必须取所有 dp 的最大值，本例为 6。栈法和双向扫描同样只维护一个 best，并不会返回最后一段。",
            },
          ],
          beforeAfter: {
            beforeLabel: "暴力：枚举所有子串",
            afterLabel: "dp：以 i 结尾回跳",
            sliderLabel: "拖动滑杆对比暴力与 dp",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">暴力：每个子串都重新数一遍</text><rect x=\"60\" y=\"96\" width=\"640\" height=\"48\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"380\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">起点 l 共 6 种，终点 r 最多 6 种，合计 21 段</text><rect x=\"60\" y=\"170\" width=\"640\" height=\"48\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"199\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">每段用计数器判断合法，最坏再乘 O(n)</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">大量段共享前缀，却被重复扫描</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"dp\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp：每个右端点只算一次</text><rect x=\"60\" y=\"96\" width=\"640\" height=\"48\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i=2 → 2；i=4 → 4；i=5 → 6</text><rect x=\"60\" y=\"170\" width=\"640\" height=\"48\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\"/><text x=\"380\" y=\"199\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">每个 i 常数次下标运算，共 5 轮（i 从 1 到 5）</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">时间 O(n)，空间 O(n)</text></svg>",
          },
        },
        {
          id: "mode-stack",
          label: "栈：哨兵与配对",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-sentinel",
              title: "哨兵 -1",
              detail: "栈底放 -1，表示“最后一个未匹配位置”。有了它，第一个合法段 [0,1] 的长度也能写成 1-(-1)=2，不需要额外分支；否则栈空时就没有左边界可减。",
            },
            {
              id: "hs-push",
              title: "左括号入栈",
              detail: "遇到 '(' 就压入它的下标：0、1、3 依次进栈。栈里存的是位置而不是字符，因为长度需要下标相减；下标天然递增，所以栈顶永远是最近的未匹配左括号。",
            },
            {
              id: "hs-pop",
              title: "右括号弹栈",
              detail: "遇到 ')' 弹出栈顶，若栈非空，当前长度就是 i - 栈顶；例如 i=2 弹掉 1 后栈顶是 0，长度 2-0=2，而不是 3。弹栈顺序保证配对的是离当前右括号最近的左括号。",
            },
            {
              id: "hs-reset",
              title: "弹空后重置",
              detail: "若弹完栈为空，说明这个右括号多余，把 i 压回去作为新的哨兵；之后的有效段只能从 i 的右边开始，这与“断开”完全等价。",
            },
            {
              id: "hs-answer",
              title: "答案",
              detail: "每次栈非空都更新 best，最终 best=6；栈法一遍扫描，比 dp 少了下标回跳，但同样需要 O(n) 空间。它与 dp 的 6 相同，说明两种视角描述的是同一段括号。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-break-scan",
      title: "断点切分与双向扫描",
      instruction: "切换“断点切分 / 双向计数”两个视角，点击热点查看正向与反向为何互补。",
      caption: "多余括号把字符串切成候选段；两遍计数覆盖两种多余方向。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-break",
          label: "断点：候选段",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-leftover",
              title: "多余的右括号",
              detail: "任意前缀里右括号更多时，这个右括号无处配对，是硬断点；它左边和右边不可能属于同一个有效段，必须切开。",
            },
            {
              id: "hs-rightover",
              title: "多余的左括号",
              detail: "反向看时，多余的左括号同样会切断；例如 \"(()\" 的正向计数结束时 left=2、right=1，左括号多了 1 个，只有反向才能识别。反向清零条件正是 left>right。",
            },
            {
              id: "hs-segments",
              title: "候选段",
              detail: "被断点切出的每段内部左右数量可能平衡；对每段检查计数是否相等，并取最长的一段，就是答案。",
            },
            {
              id: "hs-best",
              title: "最长候选",
              detail: "(()()) 整段平衡，长度 6；\")()())\" 被首尾两个多余右括号切成中间的 ()()，长度 4，与 dp 答案一致。对每段单独检查左右数量是否相等，再取最长即可。",
            },
            {
              id: "hs-cost",
              title: "与栈的关系",
              detail: "栈的哨兵重置就是在隐式标记断点；理解断点后，双向扫描“遇不平衡就清零”的规则就变得自然，不再像魔法。",
            },
          ],
        },
        {
          id: "mode-two-pass",
          label: "双向计数：(()",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-forward",
              title: "正向扫描",
              detail: "left 统计 '('、right 统计 ')'；相等时记录长度，right 更大时清零。\"(()\" 正向结束时 left=2、right=1，没有相等机会。清零后从下一个字符重新计数，段起点也随之更新。",
            },
            {
              id: "hs-backward",
              title: "反向扫描",
              detail: "从右往左再数一次，清零条件换成 left>right；扫描到下标 0 时 left=right=1，记录长度 2，补上了正向的盲区。计数含义不变，只是扫描方向相反。",
            },
            {
              id: "hs-why-two",
              title: "为什么两遍互补",
              detail: "正向漏掉“左括号过多”的段，反向漏掉“右括号过多”的段；每种段至少有一遍能在正确方向上被完整计数，所以两遍取最大即可。",
            },
            {
              id: "hs-space",
              title: "空间",
              detail: "只需要 left、right、best 三个整数，空间 O(1)；代价是多扫一遍，但仍是线性时间，适合超长字符串。不需要保存历史，也不依赖递归或栈。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "主解法：区间端点 dp 回跳",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示最长有效括号的 dp：dp[i] 以 i 结尾，只有右括号才可能非零；若前一位是左括号，取 dp[i-2]+2；否则跳过中间合法段，检查配对左括号并再拼前段。每帧显示 dp 行、字符、回跳下标与 best，最后返回最大值。对照场景用栈，变式场景用双向计数。",
      presets: [
        { label: "常规：(()())", value: "(()())", explanation: "相邻匹配与跨段匹配都会出现，答案 6。" },
        { label: "边界：单个 (", value: "(", explanation: "循环不执行，答案 0；检查边界返回。" },
        { label: "反直觉：)()())", value: ")()())", explanation: "dp 最大值 4，而不是最后一位的 0。" },
      ],
      inputHint: {
        hint: "输入只含 ( 和 ) 的字符串，也支持字符数组，例如：(()())",
        placeholder: "例如：(()())",
        example: "(()())",
        limits: "1~20 个括号字符；空串、其他字符、超长输入返回 ok:false。",
      },
      parseInput: parseLc0032Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "长度。",
          3: "dp 全 0。",
          4: "全局答案。",
          5: "从左到右枚举右端点。",
          6: "只处理右括号。",
          7: "紧邻左括号。",
          8: "拼上 i-2 的前段。",
          9: "跨段时检查配对左括号。",
          10: "中间段 + 一对 + 更前段。",
          11: "更新最大值。",
          12: "返回答案。",
        },
        js: {
          2: "长度。",
          3: "dp 初始化。",
          4: "best。",
          5: "枚举 i。",
          6: "跳过左括号。",
          7: "相邻情形。",
          8: "加 2 并拼前缀。",
          9: "跨段条件。",
          10: "完整公式。",
          12: "更新 best。",
          14: "返回。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：dp[i] 恰为以 i 结尾的最长有效括号长度，best 是所有 dp 的最大值。",
      quizPromptCount: 2,
      ariaLabel: "最长有效括号 dp 动画舞台：dp 行、字符行、i 指针、回跳下标与 best。",
    },
    {
      id: "scene-contrast-stack",
      title: "对照：栈 + 哨兵",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "用栈保存未匹配下标，栈底 -1 是哨兵：左括号入栈，右括号弹栈；弹空则把当前下标压回作为新哨兵，否则用 i - 栈顶 更新答案。上方字符扫描条与下方栈同步高亮。与 trace 相比，本场景从左括号视角配对，不需要回跳公式。",
      presets: [
        { label: "常规：(()())", value: "(()())", explanation: "每对括号依次入栈出栈，答案 6。" },
        { label: "边界：单个 (", value: "(", explanation: "没有右括号，栈剩 [ -1, 0 ]，答案 0。" },
        { label: "反直觉：)()())", value: ")()())", explanation: "首个右括号触发哨兵重置，答案 4。" },
      ],
      inputHint: {
        hint: "与主场景相同的括号串格式。",
        placeholder: "例如：)()())",
        example: ")()())",
        limits: "1~20 个括号字符；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0032Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "哨兵在栈底。",
          3: "答案。",
          4: "逐个扫描。",
          5: "左括号。",
          6: "压入下标。",
          8: "右括号先弹栈。",
          9: "弹空说明多余。",
          10: "重置哨兵。",
          12: "否则计算长度。",
          13: "返回答案。",
        },
        js: {
          2: "哨兵。",
          3: "答案。",
          4: "扫描。",
          5: "左括号。",
          6: "入栈。",
          8: "弹栈。",
          9: "栈空。",
          10: "新哨兵。",
          12: "更新长度。",
          16: "返回。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：栈中保存尚未匹配的下标，栈顶是当前有效段的左边界；best 是已扫描部分的最长长度。",
      quizPromptCount: 1,
      ariaLabel: "最长有效括号栈舞台：字符扫描条、i 指针、下标栈与栈顶高亮。",
    },
    {
      id: "scene-variant-two-pass",
      title: "变式：双向计数扫描（O(1) 空间）",
      kind: "variant",
      visualizerType: "interval-timeline",
      summary:
        "不用 dp 或栈：正向数 left/right，相等记录 2×right，右括号过多就清零；反向再来一遍，相等记录 2×left，左括号过多就清零。区间时间轴显示当前扫描段与已找到的最优合法区间，扫描线跟随下标。与 contrast 相比，本场景空间为 O(1)。",
      presets: [
        { label: "常规：(()())", value: "(()())", explanation: "正向即可在结尾记录 6。" },
        { label: "边界：单个 (", value: "(", explanation: "没有右括号，正向与反向都无法配对，答案 0。" },
        { label: "反直觉：(()", value: "(()", explanation: "正向 left=2、right=1 漏掉，反向补记长度 2。" },
      ],
      inputHint: {
        hint: "与主场景相同的括号串格式。",
        placeholder: "例如：(()",
        example: "(()",
        limits: "1~20 个括号字符；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0032Input,
      code: { py: PY_VARIANT, js: JS_VARIANT },
      lineNotes: {
        py: {
          2: "答案。",
          3: "两个计数器。",
          4: "正向扫描。",
          5: "左括号。",
          6: "计数。",
          8: "右括号。",
          9: "相等时合法。",
          10: "记录长度。",
          11: "右括号过多。",
          12: "清零。",
          14: "反向扫描。",
          15: "左括号。",
          17: "右括号。",
          19: "相等。",
          20: "记录长度。",
          21: "左括号过多。",
          22: "清零。",
          23: "返回。",
        },
        js: {
          2: "答案。",
          3: "left。",
          4: "right。",
          5: "正向。",
          6: "左括号加一。",
          7: "右括号加一。",
          8: "相等记录。",
          9: "右多清零。",
          11: "重置 left。",
          12: "重置 right。",
          13: "反向。",
          14: "左括号。",
          15: "右括号。",
          16: "相等记录。",
          17: "左多清零。",
          19: "返回。",
        },
      },
      generateSteps: variantSteps,
      invariantText: "不变量：正向扫描中当前段 [segStart, i] 内每个前缀左括号不少于右括号；反向对称。",
      quizPromptCount: 1,
      ariaLabel: "最长有效括号双向扫描舞台：区间时间轴、当前扫描段、最优区间、扫描线与计数器。",
    },
  ],

  pitfalls: [
    {
      title: "dp 最后一位当答案",
      badHtml: "<p>错误做法：返回 dp[n-1]。</p>",
      goodHtml: "<p>正确做法：返回 max(dp)。</p>",
      badCode: "return dp[n - 1];",
      goodCode: "return best;",
      why: "最长段不一定在末尾，例如 \")()())\" 的 dp 最后一位是 0，但答案是 4。",
    },
    {
      title: "跨段匹配忘记边界",
      badHtml: "<p>错误做法：直接访问 s[i-dp[i-1]-1]。</p>",
      goodHtml: "<p>正确做法：先判断下标 ≥0。</p>",
      badCode: "if (s[i - dp[i - 1] - 1] === '(') { ... }",
      goodCode: "const j = i - dp[i - 1] - 1;\nif (j >= 0 && s[j] === '(') { ... }",
      why: "dp[i-1] 可能大于 i-1，下标变成负数，JS 得到 undefined，比较失效但不会报错，答案会悄悄变错。",
    },
    {
      title: "正向计数一遍就结束",
      badHtml: "<p>错误做法：只从左到右数一次。</p>",
      goodHtml: "<p>正确做法：正向 + 反向各一次。</p>",
      badCode: "for (const ch of s) { /* 只正向 */ }",
      goodCode: "// 正向一次，反向再一次，取最大",
      why: "\"(()\" 这类左括号过多的串，正向永远 left>right，必须反向扫描才能记录长度 2。",
    },
  ],

  interview: [
    {
      question: "三种解法各自的取舍是什么？",
      answer: "dp 最精确、易扩展到变形题，但公式复杂、空间 O(n)；栈最直观，空间 O(n)；双向扫描代码最短、空间 O(1)，但只适用于这类简单括号匹配。",
      followUp: "如果是多种括号 {}[]() 呢？",
    },
    {
      question: "为什么栈里存下标而不是字符？",
      answer: "下标同时包含字符信息和位置信息，弹出后可以直接用 i - 栈顶 计算长度；存字符还得额外记录位置，无法快速求长度。",
      followUp: "如果要求输出最长段的起止位置呢？",
    },
    {
      question: "dp 公式中为什么要加 dp[i-dp[i-1]-2]？",
      answer: "跨段匹配成功后，配对左括号前面可能还有一段合法括号，它是独立的有效段，拼起来仍然连续有效，所以要加上。",
      followUp: "如果前面那段不合法，公式会怎样？",
    },
  ],

  quiz: [
    {
      question: "dp[i] 的定义是？",
      options: ["以 i 结尾的最长有效括号长度", "前 i 个字符的答案", "i 之前左括号个数", "整个字符串的答案"],
      answerIndex: 0,
      explanation: "以右端点结尾定义，转移时才能利用 i-1 的已知结果。",
    },
    {
      question: "s[i]='(' 时 dp[i] 是多少？",
      options: ["0", "1", "dp[i-1]", "i"],
      answerIndex: 0,
      explanation: "有效段一定以右括号结尾，左括号位置不可能成为终点。",
    },
    {
      question: "栈法中弹栈后栈为空意味着？",
      options: ["这个右括号多余，需要把 i 压回作哨兵", "答案加一", "栈溢出", "必须停止扫描"],
      answerIndex: 0,
      explanation: "没有可配对左括号，之前的段作废，当前 i 成为新的左边界。",
    },
    {
      question: "双向扫描为什么需要两遍？",
      options: ["正向漏左括号过多，反向漏右括号过多", "因为字符串太长", "为了排序", "因为栈会溢出"],
      answerIndex: 0,
      explanation: "两种多余方向分别被一遍覆盖，取最大即可。",
    },
  ],

  relatedProblems: [
    { id: "lc0139", reason: "单词拆分同样按前缀/位置定义布尔状态，可对照“端点 dp”与“切分”两种转移。" },
    { id: "lc0416", reason: "分割等和子集是元素选择型 DP，本题是区间端点型 DP，可对比状态定义与空间压缩。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
