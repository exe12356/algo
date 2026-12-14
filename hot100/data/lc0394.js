/* ==========================================================================
   lc0394.js — LeetCode Hot 100 内容模块（字符串解码）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function fail(message) {
  return { ok: false, error: message };
}

/** 栈式估算展开后的总长度，超过上限立即停止累加，避免重复次数过大。 */
function expandedLength(s) {
  const frames = [{ repeat: 1, len: 0 }];
  let num = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch >= "0" && ch <= "9") {
      num = Math.min(100000, num * 10 + Number(ch));
    } else if (ch === "[") {
      frames.push({ repeat: Math.max(1, num), len: 0 });
      num = 0;
    } else if (ch === "]") {
      const top = frames.pop();
      const parent = frames[frames.length - 1];
      parent.len = Math.min(100000, parent.len + top.len * top.repeat);
    } else {
      const top = frames[frames.length - 1];
      top.len = Math.min(100000, top.len + 1);
    }
  }
  return frames[0].len;
}

function parseLc0394Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return fail("请输入像 3[a]2[bc] 这样的编码字符串。");
    }
    if (s.length > 120) {
      return fail(`输入长度 ${s.length} 超过上限 120，请缩短后再试。`);
    }
    if (!/^[0-9a-zA-Z\[\]]+$/.test(s)) {
      return fail("只允许字母、数字和方括号 [ ]，请检查是否混入了其他字符。");
    }
    let depth = 0;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (ch === "[") {
        depth += 1;
        if (i === 0 || !/[0-9]/.test(s[i - 1])) {
          return fail(`第 ${i + 1} 个字符是 "[", 它前面必须紧跟数字，例如 2[ab]。`);
        }
      } else if (ch === "]") {
        depth -= 1;
        if (depth < 0) {
          return fail(`第 ${i + 1} 个字符 "]" 没有匹配的 "["，请检查括号。`);
        }
      }
    }
    if (depth !== 0) {
      return fail(`方括号没有配对：还差 ${depth} 个 "]" 才能闭合。`);
    }
    const total = expandedLength(s);
    if (total > 400) {
      return fail(`按重复次数展开后长度约 ${total}，超过演示上限 400，请减少重复次数。`);
    }
    return { ok: true, data: { s } };
  } catch (e) {
    return fail("输入格式有误，请按 3[a]2[bc] 的形式书写。");
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

function shortText(text, max) {
  const value = String(text);
  if (value.length <= max) return value;
  return value.slice(0, Math.max(1, max - 1)) + "…";
}

function stackVisual(chars, i, stack, cur, num, opts) {
  const o = opts || {};
  const stackItems = stack.map((frame, pos) => ({
    value: `"${shortText(frame.prev, 8)}" × ${frame.k}`,
    subLabel: `第 ${pos + 1} 层`,
    state: pos === stack.length - 1 ? (o.pop ? "error" : "active") : "done",
  }));
  return {
    type: "stack-queue",
    inputArray: {
      items: chars.map((ch, idx) => ({
        value: ch,
        state: idx === i ? "active" : idx < i ? "done" : "idle",
      })),
      pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    },
    containers: [
      {
        kind: "stack",
        title: "辅助栈：外层字符串 × 重复次数",
        capacity: 5,
        items: stackItems,
      },
      {
        kind: "queue",
        title: "当前层状态",
        items: [
          { value: cur === "" ? "空串" : `"${shortText(cur, 10)}"`, subLabel: "cur", state: "active" },
          { value: String(num), subLabel: "num", state: num > 0 ? "swap" : "idle" },
        ],
      },
    ],
  };
}

function charRowVisual(chars, activeIndex, opts) {
  const o = opts || {};
  return {
    type: "array",
    mode: "cells",
    items: chars.map((ch, idx) => ({
      value: ch,
      state:
        idx === activeIndex
          ? "active"
          : idx === o.open || idx === o.close
            ? "swap"
            : idx < activeIndex
              ? "done"
              : "idle",
    })),
    pointers: activeIndex >= 0 ? [{ index: activeIndex, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "当前字符串", items: [chars.join("")] },
      { title: "已展开轮次", items: [String(o.pass || 0)] },
    ],
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const s = data.s;
  const chars = s.split("");
  const n = chars.length;
  const steps = [];
  const stack = [];
  let cur = "";
  let num = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：空栈、空串、计数 0",
    description: `输入 s = "${s}"，共 ${n} 个字符。辅助栈 stack 初始为空，当前层字符串 cur = ""，待用重复次数 num = 0。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "s", value: `"${s}"`, changed: true },
      { name: "stack", value: "[]", changed: true },
      { name: "cur", value: '""', changed: true },
      { name: "num", value: "0", changed: true },
    ],
    visual: stackVisual(chars, -1, stack, cur, num),
    invariant: "每一层栈帧都保存着进入该层前的外层字符串与重复次数。",
  });

  for (let i = 0; i < n; i += 1) {
    const ch = chars[i];
    push({
      title: `读取 s[${i}] = '${ch}'`,
      description: `扫描到第 ${i + 1} 个字符 '${ch}'，此时 cur = "${shortText(cur, 12)}"、num = ${num}、栈深 ${stack.length}，按字符类型决定走哪条分支。`,
      codeLines: { py: [5, 6], js: [5, 6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "ch", value: `'${ch}'`, changed: true },
        { name: "num", value: String(num), changed: false },
        { name: "栈深", value: String(stack.length), changed: false },
      ],
      visual: stackVisual(chars, i, stack, cur, num),
    });

    if (ch >= "0" && ch <= "9") {
      num = num * 10 + Number(ch);
      push({
        title: `数字 '${ch}' 并入 num = ${num}`,
        description: `字符 '${ch}' 是数字，执行 num = num × 10 + ${ch}，得到 num = ${num}。这样 10[a] 里的两位数字 1 和 0 才能拼成 10，而不是当成两次 1。`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "ch", value: `'${ch}'`, changed: true },
          { name: "num", value: String(num), changed: true },
        ],
        visual: stackVisual(chars, i, stack, cur, num),
      });
    } else if (ch === "[") {
      stack.push({ prev: cur, k: num });
      const pushedK = num;
      cur = "";
      num = 0;
      push({
        title: `遇到 '['：压入第 ${stack.length} 层，k = ${pushedK}`,
        description: `左括号表示进入新的一层：把外层字符串 "${shortText(stack[stack.length - 1].prev, 10)}" 和重复次数 ${pushedK} 压入栈中，随后把 cur 与 num 清零，开始收集括号里的内容。`,
        codeLines: { py: [8, 9, 10], js: [8, 9, 10, 11] },
        variables: [
          { name: "栈深", value: String(stack.length), changed: true },
          { name: "入栈 k", value: String(pushedK), changed: true },
          { name: "cur", value: '""', changed: true },
          { name: "num", value: "0", changed: true },
        ],
        visual: stackVisual(chars, i, stack, cur, num),
      });
    } else if (ch === "]") {
      const frame = stack.pop();
      const k = frame.k;
      const prev = frame.prev;
      const inner = cur;
      cur = prev + inner.repeat(k);
      push({
        title: `遇到 ']'：弹出 k = ${k}，展开 "${shortText(inner, 8)}"`,
        description: `右括号表示这一层结束：弹出栈顶帧，得到外层字符串 "${shortText(prev, 10)}" 与重复次数 ${k}；括号内收集到的是 "${shortText(inner, 10)}"，重复 ${k} 次后拼回外层，cur 变为 "${shortText(cur, 14)}"（长度 ${cur.length}）。`,
        codeLines: { py: [11, 12, 13], js: [12, 13, 14] },
        variables: [
          { name: "弹出 k", value: String(k), changed: true },
          { name: "括号内", value: `"${shortText(inner, 10)}"`, changed: true },
          { name: "cur", value: `"${shortText(cur, 12)}"`, changed: true },
          { name: "栈深", value: String(stack.length), changed: true },
        ],
        visual: stackVisual(chars, i, stack, cur, num, { pop: true }),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `弹出 k = ${k} 后，为什么是 prev + inner.repeat(k)，而不是 inner + prev？`,
              options: ["外层字符串在左，重复展开的内容拼在它右边", "内层内容更重要，必须放在最前", "两种顺序结果相同，可以随意"],
              answerIndex: 0,
              explanation: `栈帧里的 prev 是进入括号前已经拼好的外层前缀，展开结果必须接在它后面，才能保持原始顺序。`,
            },
      });
      quizPlaced = true;
    } else {
      cur += ch;
      push({
        title: `字母 '${ch}' 追加到 cur`,
        description: `字符 '${ch}' 是普通字母，直接拼到当前层字符串末尾，cur 从 ${cur.length - 1} 个字符变为 ${cur.length} 个字符：${shortText(cur, 14)}。`,
        codeLines: { py: [14, 15], js: [15, 16] },
        variables: [
          { name: "ch", value: `'${ch}'`, changed: true },
          { name: "cur", value: `"${shortText(cur, 12)}"`, changed: true },
          { name: "cur 长度", value: String(cur.length), changed: true },
        ],
        visual: stackVisual(chars, i, stack, cur, num),
      });
    }
  }

  push({
    title: `扫描结束：返回 "${shortText(cur, 16)}"`,
    description: `全部 ${n} 个字符处理完毕，栈已清空到 ${stack.length} 层，最终解码结果 cur = "${shortText(cur, 24)}"，长度 ${cur.length}。`,
    codeLines: { py: [16], js: [19, 20] },
    variables: [
      { name: "结果", value: `"${shortText(cur, 20)}"`, changed: true },
      { name: "结果长度", value: String(cur.length), changed: true },
    ],
    visual: stackVisual(chars, n - 1, stack, cur, num),
  });

  push({
    title: "不变量回顾",
    description: `整个过程中，栈里每一帧都对应一个尚未闭合的 "[": 帧中的 prev 是外层前缀，k 是重复次数；cur 始终是当前层已解码的内容，所以右括号弹出时直接把 cur 重复 ${1} 次拼回 prev 就能得到正确前缀。`,
    codeLines: { py: [9, 13], js: [9, 14] },
    variables: [
      { name: "总字符", value: String(n), changed: false },
      { name: "最大栈深", value: String(2), changed: false },
    ],
    visual: stackVisual(chars, n - 1, stack, cur, num),
    invariant: "不变量：栈帧自底向上对应外层到内层，cur 是当前最内层已收集的字符串。",
  });

  return steps;
}

/* ------------------------------ 对照：反复展开最内层 ------------------------------ */

function contrastGenerateSteps(data) {
  const original = data.s;
  let s = original;
  const steps = [];
  let pass = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  const charsOf = () => s.split("");

  push({
    title: "初始化：暴力展开最内层括号",
    description: `输入 "${original}"，长度 ${original.length}。暴力法不维护栈，而是每一轮都找到最靠右的左括号和它后面的第一个右括号，把这一小段展开后再从头扫描，直到没有括号为止。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "s", value: `"${shortText(s, 16)}"`, changed: true },
      { name: "长度", value: String(s.length), changed: true },
    ],
    visual: charRowVisual(charsOf(), -1, { pass }),
  });

  while (s.indexOf("[") >= 0 && pass < 40 && steps.length < MAX_STEPS - 10) {
    pass += 1;
    const close = s.indexOf("]");
    const chars = charsOf();
    for (let i = 0; i <= close; i += 1) {
      push({
        title: `第 ${pass} 轮：检查 s[${i}] = '${chars[i]}'`,
        description: `第 ${pass} 轮从左往右扫描，当前下标 ${i} 的字符是 '${chars[i]}'；第一个 ']' 出现在下标 ${close}，它左边最近的 '[' 就是本轮要展开的最内层。`,
        codeLines: { py: [3, 4], js: [3, 4] },
        variables: [
          { name: "轮次", value: String(pass), changed: true },
          { name: "i", value: String(i), changed: true },
          { name: "ch", value: `'${chars[i]}'`, changed: true },
          { name: "close", value: String(close), changed: false },
        ],
        visual: charRowVisual(chars, i, { pass, close }),
      });
    }

    const open = s.lastIndexOf("[", close);
    let j = open - 1;
    while (j >= 0 && s[j] >= "0" && s[j] <= "9") j -= 1;
    const k = Number(s.slice(j + 1, open));
    const inner = s.slice(open + 1, close);
    const expanded = inner.repeat(Math.max(1, k));
    push({
      title: `展开 ["${shortText(inner, 8)}"] × ${k}`,
      description: `本轮锁定下标 ${open} 的 '[' 与下标 ${close} 的 ']'，数字部分是 "${s.slice(j + 1, open)}"，即 k = ${k}；括号内是 "${shortText(inner, 10)}"，展开为 "${shortText(expanded, 12)}"（长度 ${expanded.length}）。`,
      codeLines: { py: [5, 6, 7, 8, 9], js: [5, 6, 7, 8] },
      variables: [
        { name: "open", value: String(open), changed: true },
        { name: "close", value: String(close), changed: true },
        { name: "k", value: String(k), changed: true },
        { name: "inner", value: `"${shortText(inner, 10)}"`, changed: true },
      ],
      visual: charRowVisual(chars, open, { pass, open, close }),
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `本轮为什么先找第一个 ']'，再回溯找它左边的 '['？`,
            options: ["第一个 ']' 一定属于最内层，它左边的 '[' 就是配对起点", "因为 '[' 总是出现在字符串开头", "因为这样可以把所有括号一起删掉"],
            answerIndex: 0,
            explanation: `最内层括号不会再嵌套别的括号，所以第一个 ']' 与它左边最近的 '[' 必定成对，展开它们不会破坏其他层。`,
          },
    });
    quizPlaced = true;

    const before = s;
    s = s.slice(0, j + 1) + expanded + s.slice(close + 1);
    push({
      title: `替换完成：长度 ${before.length} → ${s.length}`,
      description: `把从下标 ${j + 1} 到 ${close} 的片段替换为展开结果，字符串从 "${shortText(before, 16)}" 变为 "${shortText(s, 16)}"，长度由 ${before.length} 变为 ${s.length}；下一轮继续寻找新的最内层。`,
      codeLines: { py: [10], js: [9] },
      variables: [
        { name: "替换前长度", value: String(before.length), changed: true },
        { name: "替换后长度", value: String(s.length), changed: true },
        { name: "剩余括号", value: String((s.match(/\[/g) || []).length), changed: true },
      ],
      visual: charRowVisual(charsOf(), -1, { pass }),
    });
  }

  push({
    title: `暴力法结束：结果 "${shortText(s, 16)}"`,
    description: `共展开 ${pass} 轮后不再有括号，最终结果 "${shortText(s, 24)}"，长度 ${s.length}；与单栈解法结果相同，但每轮都要重新扫描字符串，重复劳动很多。`,
    codeLines: { py: [11], js: [11] },
    variables: [
      { name: "轮次", value: String(pass), changed: true },
      { name: "结果长度", value: String(s.length), changed: true },
    ],
    visual: charRowVisual(charsOf(), -1, { pass }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PY_TRACE = [
  "def decode_string(s):",
  "    stack = []              # 每层保存 (外层字符串, 重复次数)",
  '    cur = ""                # 当前层已拼好的字符串',
  "    num = 0                 # 当前层的重复次数",
  "    for ch in s:",
  "        if ch.isdigit():",
  "            num = num * 10 + int(ch)   # 支持多位数字",
  '        elif ch == "[":',
  "            stack.append((cur, num))  # 进入新一层",
  '            cur, num = "", 0',
  '        elif ch == "]":',
  "            prev, k = stack.pop()     # 回到外层",
  "            cur = prev + cur * k      # 展开并拼接",
  "        else:",
  "            cur += ch                 # 普通字母",
  "    return cur",
].join("\n");

const JS_TRACE = [
  "function decodeString(s) {",
  "  const stack = []; // 每层保存 [外层字符串, 重复次数]",
  '  let cur = "";',
  "  let num = 0;",
  "  for (const ch of s) {",
  '    if (ch >= "0" && ch <= "9") {',
  "      num = num * 10 + Number(ch); // 支持多位数字",
  '    } else if (ch === "[") {',
  "      stack.push([cur, num]); // 进入新一层",
  '      cur = "";',
  "      num = 0;",
  '    } else if (ch === "]") {',
  "      const [prev, k] = stack.pop(); // 回到外层",
  "      cur = prev + cur.repeat(k); // 展开并拼接",
  "    } else {",
  "      cur += ch; // 普通字母",
  "    }",
  "  }",
  "  return cur;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def decode_brute(s):",
  '    while "[" in s:',
  '        close = s.index("]")             # 最内层右括号',
  '        open_idx = s.rfind("[", 0, close)  # 与它配对的左括号',
  "        j = open_idx - 1",
  "        while j >= 0 and s[j].isdigit():",
  "            j -= 1",
  "        k = int(s[j + 1:open_idx])        # 左括号前的数字",
  "        inner = s[open_idx + 1:close]     # 最内层内容",
  "        s = s[:j + 1] + inner * k + s[close + 1:]",
  "    return s",
].join("\n");

const JS_CONTRAST = [
  "function decodeBrute(s) {",
  '  while (s.includes("[")) {',
  '    const close = s.indexOf("]"); // 最内层右括号',
  '    const open = s.lastIndexOf("[", close); // 配对的左括号',
  "    let j = open - 1;",
  '    while (j >= 0 && s[j] >= "0" && s[j] <= "9") j -= 1;',
  "    const k = Number(s.slice(j + 1, open)); // 左括号前的数字",
  "    const inner = s.slice(open + 1, close); // 最内层内容",
  "    s = s.slice(0, j + 1) + inner.repeat(k) + s.slice(close + 1);",
  "  }",
  "  return s;",
  "}",
].join("\n");

const PROBLEM_DATA = {
  id: "lc0394",
  number: 394,
  order: 71,
  title: "字符串解码",
  difficulty: "中等",
  categoryId: "stack",
  estimatedTime: "30~50 分钟",
  signals: ["k[encode]", "数字与括号分层", "单栈双栈", "展开前后"],
  tags: ["栈", "字符串", "递归"],
  relatedTopicIds: ["04-stack-queue"],
  primaryVisualizer: "stack-queue",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0394",
  hrefHot: "problem.html?id=lc0394",
  dataFile: "hot100/data/lc0394.js",
  oneLiner: "用栈保存每层的外层字符串与重复次数，遇到右括号就把当前内容展开并拼回外层。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个编码字符串，里面有字母、数字和方括号。规则是 k[encoded] 表示方括号里的内容重复 k 次，方括号可以嵌套，数字可能是多位数，例如 10[a] 表示十个 a。请把它还原成原始的普通字符串。</p><p>题目保证输入是合法的编码串：每个左括号都有数字前缀，括号成对出现。难点在于嵌套：内层要先展开，再把结果交给外层继续重复，因此需要一个能记住外层上下文的容器。</p>",
    examples: [
      {
        input: "3[a]2[bc]",
        output: "aaabcbc",
        explanation:
          "3[a] 展开成 aaa，2[bc] 展开成 bcbc，两段按顺序拼接得到 aaabcbc。",
      },
      {
        input: "3[a2[c]]",
        output: "accaccacc",
        explanation:
          "最内层 2[c] 先展开成 cc，于是 3[a2[c]] 变成 3[acc]，最终 a 加 cc 重复三次得到 accaccacc。",
      },
      {
        input: "2[abc]3[cd]ef",
        output: "abcabccdcdcdef",
        explanation: "2[abc] 是 abcabc，3[cd] 是 cdcdcd，末尾的 ef 不参与重复，直接拼接。",
      },
    ],
    constraints: [
      "1 ≤ s.length ≤ 120（教学演示上限）：输入越长，嵌套层数与展开结果越大，正是栈或递归擅长处理的结构。",
      "s 只由小写英文字母、数字和方括号组成：字母直接拼接，数字累加重复次数，方括号负责分层。",
      "s 保证是有效的编码字符串：每个 [ 前都有数字，括号成对闭合，因此不需要考虑残缺输入。",
      "1 ≤ k ≤ 300 且展开后长度可控：重复次数可能很大，实现时要避免逐字符深拷贝造成的冗余。",
    ],
    terms: [
      "编码串：由字母、数字与方括号组成的压缩表示。",
      "栈帧：保存外层字符串与重复次数的一层记录。",
      "当前层：最内层还没闭合的括号内部，正在收集内容。",
      "多位数字：10、25 这类由多个数字字符组成的重复次数。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>括号成对、内容层层嵌套、遇到右括号要回到外层，这是典型的“后进先出”结构，先想到栈或递归。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>栈里每一帧都保存着进入该层之前的外层字符串与重复次数；当前字符串 cur 始终是最内层已收集的内容。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>一个栈加两个变量 cur、num 就够了：数字累加 num，左括号压栈并清零，右括号弹出并执行 prev + cur × k，字母直接追加。</p>",
  ],

  analogyHtml:
    "<p>生活类比：想象整理嵌套的快递箱。外层箱子上写着“里面重复 3 份”，小箱子里还有一张纸条写着“这些内容重复 2 份”。你必须先打开最里面的箱子、把内容复制 2 份装好，再放回外层复制 3 份，最后才能得到完整包裹。</p><ul><li>箱子上的数字 = 重复次数 k。</li><li>台面上正在处理的箱子 = 当前层 cur。</li><li>身后寄存的已封箱包裹 = 栈里保存的外层字符串。</li></ul><p>配合第 1 张交互图“单栈解码：字符、栈帧与当前层”观察每一次压栈与弹出。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每轮重扫并展开最内层</div><div class=\"compare-body\"><ul><li>每一轮从头扫描，找到第一个右括号与它左边最近的左括号，展开后重新拼接字符串。</li><li>字符串被反复切片和复制，嵌套层数为 d 时要做 d 轮全量扫描。</li><li>最坏时间接近 O(d × L)，L 为展开后的长度。</li></ul><div class=\"compare-highlight\">冗余来源：外层信息没有被记住，每轮都要重新寻找括号。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 单栈：一次扫描</div><div class=\"compare-body\"><ul><li>每个字符只被访问一次，左括号压栈、右括号弹栈。</li><li>弹出时直接拿到外层字符串与重复次数，不需要回溯搜索。</li><li>时间 O(L)，空间 O(嵌套深度)。</li></ul><div class=\"compare-highlight\">优化依据：栈天然保存了外层的上下文，右括号弹出即可恢复。</div></div></div>",

  insightHtml:
    "<p>核心思想：把“外层还欠着什么”记在栈里。每遇到一个左括号，就说明进入新的一层，此时外层已经拼好的字符串 cur 和待用的重复次数 num 都必须暂存；右括号表示这一层结束，弹出暂存的信息，把内层结果重复 k 次接回外层。</p><p>状态定义：栈帧 = (prev, k)，其中 prev 是进入该层前的外层字符串，k 是该层的重复次数；cur 是当前层已收集的字符串，num 是正在读取的数字。转移：数字 → num 累加；'[' → 压栈并清零；']' → 弹出并 cur = prev + cur × k；字母 → cur 追加。</p><p>公式：右括号处的 cur = prev + inner × k，其中 inner 是括号内的完整内容；因为内层一定先于外层闭合，所以每次弹出时 inner 已经展开完毕。</p>",
  proofHtml:
    "<p>初始化：栈为空，cur 为空串，num 为 0，还没有任何未闭合的括号，状态成立。</p><p>保持：扫描到数字时 num 正确表示最近的重复次数；扫描到左括号时把外层 (cur, num) 完整压栈，并清零开始收集内层；扫描到右括号时，栈顶正好是这一层对应的外层信息，内层内容已经收集完整，所以 prev + cur × k 就是这一层展开后的结果；字母直接追加，不改变层次关系。</p><p>终止：字符串扫描完毕且括号全部闭合，栈为空，cur 就是最外层的结果。每个字符只处理一次，压栈与弹栈各不超过字符数，因此时间与展开长度同阶。</p>",

  walkthroughHtml:
    "<ol><li>默认预设 s = \"3[a]2[bc]\"，初始化 stack = []、cur = \"\"、num = 0。</li><li>i=0 读到 '3'：num = 0 × 10 + 3 = 3。</li><li>i=1 读到 '['：压入 (\"\", 3)，栈深 1，cur 与 num 清零。</li><li>i=2 读到 'a'：cur = \"a\"。</li><li>i=3 读到 ']'：弹出 k=3、prev=\"\"，cur = \"\" + \"a\" × 3 = \"aaa\"，栈深 0。</li><li>i=4 读到 '2'：num = 2。</li><li>i=5 读到 '['：压入 (\"aaa\", 2)，栈深 1，cur 与 num 清零。</li><li>i=6、i=7 读到 'b'、'c'：cur = \"bc\"。</li><li>i=8 读到 ']'：弹出 k=2、prev=\"aaa\"，cur = \"aaa\" + \"bc\" × 2 = \"aaabcbc\"，与动画最后一帧一致。</li></ol>",

  complexity: {
    time: "O(L)",
    space: "O(d)",
    best: "O(L)",
    worst: "O(L)",
    amortized: "O(1) 每字符",
    reason: "每个字符只入栈或出栈常数次，字符串拼接总量与展开后的长度 L 同阶；额外空间是栈的深度 d，即最大嵌套层数。",
    prerequisites: ["栈", "字符串拼接"],
    signals: ["括号嵌套", "重复次数", "后进先出"],
  },

  figures: [
    {
      id: "fig-394-stack",
      title: "单栈解码：字符、栈帧与当前层",
      instruction: "切换两个视角，点击 5 个热点，观察左括号如何压栈、右括号如何弹出并展开。",
      caption: "以 s = 3[a]2[bc] 为例：栈帧保存外层字符串与重复次数，cur 始终是当前层内容。",
      svgModes: [
        {
          id: "scan-mode",
          label: "扫描视角：逐字符处理",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="字符串解码扫描过程">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="chars" tabindex="0" role="button">
<rect x="40" y="36" width="680" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="65" text-anchor="middle" font-size="13" fill="var(--text-primary)">s = 3 [ a ] 2 [ b c ]，共 8 个字符</text>
</g>
<g class="diagram-hotspot" data-hotspot="digit" tabindex="0" role="button">
<rect x="40" y="100" width="210" height="76" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="145" y="126" text-anchor="middle" font-size="13" fill="var(--text-primary)">数字 '3'</text>
<text x="145" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">num = 0 × 10 + 3 = 3</text>
<text x="145" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">多位数字也靠累加</text>
</g>
<g class="diagram-hotspot" data-hotspot="open" tabindex="0" role="button">
<rect x="270" y="100" width="220" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="126" text-anchor="middle" font-size="13" fill="var(--text-primary)">'['：压栈</text>
<text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">push("", 3)，栈深变 1</text>
<text x="380" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">cur 与 num 清零</text>
</g>
<g class="diagram-hotspot" data-hotspot="letter" tabindex="0" role="button">
<rect x="510" y="100" width="210" height="76" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="615" y="126" text-anchor="middle" font-size="13" fill="var(--text-primary)">字母 'a'</text>
<text x="615" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">cur 从空串变 "a"</text>
<text x="615" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">直接追加，不入栈</text>
</g>
<g class="diagram-hotspot" data-hotspot="close" tabindex="0" role="button">
<rect x="40" y="196" width="680" height="126" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">']'：弹出 (prev="", k=3)，cur = "" + "a" × 3 = "aaa"</text>
<text x="380" y="250" text-anchor="middle" font-size="11" fill="var(--text-secondary)">若内层还有嵌套，此时内层已经全部展开完毕，可直接重复拼接</text>
<text x="380" y="274" text-anchor="middle" font-size="11" fill="var(--text-secondary)">随后继续处理 2[bc]：压入 ("aaa", 2)，最终 "aaa" + "bc" × 2 = "aaabcbc"</text>
<text x="380" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个字符只被处理一次，没有回头重扫</text>
</g>
</svg>`,
          hotspots: [
            { id: "chars", title: "输入串 s", detail: "s = \"3[a]2[bc]\" 共 8 个字符，包含 2 组方括号；扫描顺序严格从左到右，每个字符只处理一次，所以总代价与字符串长度成正比。", relatedFrame: "trace" },
            { id: "digit", title: "数字累加", detail: "读到 '3' 时执行 num = 0 × 10 + 3 = 3；如果数字是 '10'，会先得到 1 再得到 10，因此不能只取单个数字字符，必须乘 10 累加。", relatedFrame: "trace" },
            { id: "open", title: "左括号压栈", detail: "左括号代表进入新一层：把当前外层字符串 \"\" 与重复次数 3 压栈，然后把 cur 与 num 清零，开始收集括号内的内容。", relatedFrame: "trace" },
            { id: "letter", title: "字母追加", detail: "普通字母不做任何分层处理，直接拼到 cur 末尾：cur 从空串变成 \"a\"；当前层收集得越多，右括号展开时重复的内容就越长。", relatedFrame: "trace" },
            { id: "close", title: "右括号弹出", detail: "右括号弹出栈顶帧得到 prev 与 k，执行 cur = prev + cur × k：本例得到 \"\" + \"a\" × 3 = \"aaa\"，栈深回到 0，随后继续处理 2[bc]。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "frame-mode",
          label: "栈帧视角：外层上下文",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="栈帧结构">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="frame" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="84" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈帧 (prev, k)：处理 3[a2[c]] 时最深有 2 帧</text>
<text x="380" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">栈底 (prev="", k=3) → 栈顶 (prev="a", k=2)</text>
<text x="380" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右括号只和栈顶发生关系</text>
</g>
<g class="diagram-hotspot" data-hotspot="prev" tabindex="0" role="button">
<rect x="40" y="138" width="330" height="78" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">prev：外层已拼好的前缀</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">进入括号前的 cur 快照</text>
<text x="205" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">展开结果必须接在它后面</text>
</g>
<g class="diagram-hotspot" data-hotspot="k" tabindex="0" role="button">
<rect x="390" y="138" width="330" height="78" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">k：这一层的重复次数</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例如 2[c] 的 k = 2</text>
<text x="555" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">cur.repeat(k) 就是展开</text>
</g>
<g class="diagram-hotspot" data-hotspot="cur" tabindex="0" role="button">
<rect x="40" y="232" width="330" height="78" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">cur：当前层内容</text>
<text x="205" y="280" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只属于最内层未闭合括号</text>
<text x="205" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">弹出后立刻被新值覆盖</text>
</g>
<g class="diagram-hotspot" data-hotspot="expand" tabindex="0" role="button">
<rect x="390" y="232" width="330" height="78" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">展开公式</text>
<text x="555" y="280" text-anchor="middle" font-size="11" fill="var(--text-secondary)">cur = prev + cur × k</text>
<text x="555" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先重复，再接回外层</text>
</g>
</svg>`,
          hotspots: [
            { id: "frame", title: "栈帧顺序", detail: "处理 3[a2[c]] 时栈底是 (\"\", 3)，栈顶是 (\"a\", 2)；右括号永远只和栈顶交互，弹出后下一层自然成为新的栈顶，这是后进先出的直接体现。", relatedFrame: "trace" },
            { id: "prev", title: "prev 的作用", detail: "prev 是进入括号前已经拼好的外层前缀，例如处理 3[a2[c]] 的内层时 prev = \"a\"；展开结果必须接在它后面，顺序才不会被颠倒。", relatedFrame: "trace" },
            { id: "k", title: "k 的来源", detail: "k 是紧挨左括号的数字，可能是 2 也可能是 10；压栈前由 num 累加得到，弹出时直接使用，不需要再次解析数字字符。", relatedFrame: "trace" },
            { id: "cur", title: "cur 的生命周期", detail: "cur 只表示当前最内层的内容：压栈时被清零，收集字母时增长，右括号弹出时被 prev + cur × k 覆盖，因此它永远不会同时混入两层的内容。", relatedFrame: "trace" },
            { id: "expand", title: "展开公式", detail: "cur = prev + cur × k 是整套算法的核心：prev 保证前缀顺序，cur × k 完成重复，两者拼接后正好等于这一整段括号展开的结果。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
    },
    {
      id: "fig-394-before-after",
      title: "嵌套结构展开前后对比",
      instruction: "拖动前后对比滑杆，或切换视角，查看 3[a2[c]] 从嵌套编码到最终字符串的变化。",
      caption: "before 是带括号的编码串，after 是展开后的 9 个字符；内层先展开，外层再重复。",
      svgModes: [
        {
          id: "before-mode",
          label: "before：嵌套编码",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="嵌套编码结构">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="outer-k" tabindex="0" role="button">
<rect x="40" y="44" width="300" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="190" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">外层 3[ ... ]</text>
<text x="190" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最外层重复 3 次</text>
<text x="190" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最后才执行</text>
</g>
<g class="diagram-hotspot" data-hotspot="inner-k" tabindex="0" role="button">
<rect x="380" y="44" width="340" height="86" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="550" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">内层 2[ c ]</text>
<text x="550" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最先闭合，最先展开</text>
<text x="550" y="114" text-anchor="middle" font-size="11" fill="var(--text-secondary)">展开为 cc</text>
</g>
<g class="diagram-hotspot" data-hotspot="inner-str" tabindex="0" role="button">
<rect x="40" y="150" width="680" height="80" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一步：2[c] → cc，于是原串变为 3[acc]</text>
<text x="380" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">内层展开结果整体成为外层的内容</text>
</g>
<g class="diagram-hotspot" data-hotspot="depth" tabindex="0" role="button">
<rect x="40" y="250" width="680" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">嵌套深度 d = 2，栈最多同时保存 2 帧</text>
<text x="380" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">深度决定额外空间，长度决定总时间</text>
</g>
</svg>`,
          hotspots: [
            { id: "outer-k", title: "外层重复次数", detail: "最外层 3[ ... ] 的重复次数是 3，但它最后才执行：必须等内层全部展开完，才能把完整内容复制 3 份，顺序不能颠倒。", relatedFrame: "trace" },
            { id: "inner-k", title: "内层优先", detail: "内层 2[c] 的右括号更早出现，所以它先展开成 cc；这正好符合栈的后进先出：最后压入的帧最先弹出。", relatedFrame: "trace" },
            { id: "inner-str", title: "替换过程", detail: "内层展开后，3[a2[c]] 等价于 3[acc]；注意 a 留在括号内，因为它位于内层括号之前，属于外层内容的一部分。", relatedFrame: "trace" },
            { id: "depth", title: "深度与空间", detail: "本例嵌套深度为 2，栈最多同时保存 2 帧；若输入是 3[2[1[a]]]，深度为 3，额外空间随深度增长，而不是随展开长度增长。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "after-mode",
          label: "after：展开结果",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="展开后的字符串">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="inner-result" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="76" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">内层结果：cc</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">2[c] 展开后恰好 2 个字符</text>
</g>
<g class="diagram-hotspot" data-hotspot="outer-result" tabindex="0" role="button">
<rect x="40" y="136" width="680" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">外层结果：acc × 3 = accaccacc</text>
<text x="380" y="188" text-anchor="middle" font-size="11" fill="var(--text-secondary)">a 与 cc 一起被重复，而不是只重复 cc</text>
</g>
<g class="diagram-hotspot" data-hotspot="length" tabindex="0" role="button">
<rect x="40" y="232" width="330" height="78" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">最终长度 9</text>
<text x="205" y="280" text-anchor="middle" font-size="11" fill="var(--text-secondary)">(1 + 2) × 3 = 9</text>
<text x="205" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每层展开都做乘法</text>
</g>
<g class="diagram-hotspot" data-hotspot="order" tabindex="0" role="button">
<rect x="390" y="232" width="330" height="78" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="555" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">顺序：内层先、外层后</text>
<text x="555" y="280" text-anchor="middle" font-size="11" fill="var(--text-secondary)">错误顺序会得到 cca cca cca</text>
<text x="555" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">栈保证正确顺序</text>
</g>
</svg>`,
          hotspots: [
            { id: "inner-result", title: "内层结果 cc", detail: "内层 2[c] 展开成 cc，长度 2；这个结果整体成为外层括号内内容的一部分，不会丢失。", relatedFrame: "trace" },
            { id: "outer-result", title: "外层结果", detail: "外层重复的是 acc 而不是单独的 cc，因为 a 在内层括号之前、仍属于外层内容；共重复 3 次得到 accaccacc。", relatedFrame: "trace" },
            { id: "length", title: "长度计算", detail: "最终长度 = (1 + 2) × 3 = 9；若每层都重复，总长度等于各层内容的乘积，所以重复次数大时展开结果会迅速变长，解析时要限制上限。", relatedFrame: "trace" },
            { id: "order", title: "顺序的重要性", detail: "如果先把外层 3 次重复完再展开内层，会得到 cca cca cca 这类错误结果；必须内层先闭合、先展开，再用栈保证外层最后处理。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "before：3[a2[c]]",
        afterLabel: "after：accaccacc",
        sliderLabel: "拖动滑杆对比嵌套编码与最终展开结果",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"嵌套编码\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">3[a2[c]]</text><text x=\"380\" y=\"184\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">嵌套 2 层，内层先展开</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"展开结果\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">accaccacc</text><text x=\"380\" y=\"184\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">长度 9 = (1 + 2) × 3</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-stack",
      title: "主解法 trace：单栈解码",
      kind: "trace",
      visualizerType: "stack-queue",
      summary:
        "该场景逐字符演示单栈解码：数字累加 num、左括号压栈、字母追加 cur、右括号弹出并展开。每一步都显示栈深、栈帧内容与当前 cur，并在第一次弹出时提出预测问题。与 contrast 场景的反复展开相比，这里每个字符只处理一次。",
      presets: [
        { label: "常规：3[a]2[bc]", value: "3[a]2[bc]", explanation: "常规用例，结果 aaabcbc；两组并列括号各压栈一次。" },
        { label: "边界：2[ab]3[cd]ef", value: "2[ab]3[cd]ef", explanation: "边界用例，末尾 ef 没有括号，直接追加；两组括号先后展开。" },
        { label: "反直觉：3[a2[c]]", value: "3[a2[c]]", explanation: "嵌套用例，结果 accaccacc；栈深最大为 2，内层先弹出。" },
      ],
      inputHint: {
        hint: "输入编码字符串，例如：3[a]2[bc]",
        placeholder: "例如: 3[a]2[bc]",
        example: "3[a]2[bc]",
        limits: "长度 1~120，只允许字母、数字和方括号；括号必须配对，展开后长度不超过 400。",
      },
      parseInput: parseLc0394Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          "2": "栈里每一帧保存 (外层字符串, 重复次数)。",
          "7": "num × 10 + 当前数字，支持 10[a] 这种多位数字。",
          "9": "进入新一层前先把外层信息压栈。",
          "13": "prev 是外层前缀，cur × k 是括号内容重复 k 次。",
          "16": "扫描结束时栈为空，cur 就是最终结果。",
        },
        js: {
          "2": "用普通数组模拟栈，push / pop 都在末尾操作。",
          "7": "Number(ch) 把数字字符转成数值。",
          "9": "数组元素 [cur, num] 就是一层栈帧。",
          "14": "repeat(k) 完成重复，再与 prev 拼接。",
          "19": "返回 cur 即最外层的解码结果。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：栈帧自底向上对应外层到内层，cur 是当前最内层已收集的字符串，num 是待用重复次数。",
      quizPromptCount: 1,
      ariaLabel: "字符串解码动画舞台：字符扫描条、辅助栈与当前层状态同步变化。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：反复展开最内层括号",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示暴力法：每轮从左扫描到第一个右括号，再回溯找配对的左括号，展开这一小段并重新拼接。它和 trace 场景的单栈形成对照：暴力法不记忆外层信息，每轮都要重扫，而单栈一次扫描即可完成。",
      presets: [
        { label: "常规：2[ab]", value: "2[ab]", explanation: "常规用例，结果 abab；一轮展开即结束。" },
        { label: "边界：3[a]", value: "3[a]", explanation: "边界用例，只有一层括号，最短流程也要完整扫描一轮。" },
        { label: "反直觉：2[xy]2[z]", value: "2[xy]2[z]", explanation: "反直觉用例，每轮只展开一个最内层，字符串长度在被替换后反而变长。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：编码字符串",
        placeholder: "例如: 2[ab]",
        example: "2[ab]",
        limits: "长度 1~120，只允许字母、数字和方括号；展开后长度不超过 400。",
      },
      parseInput: parseLc0394Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          "3": "第一个右括号一定属于最内层。",
          "4": "在右括号左边找最近的左括号，两者必然配对。",
          "8": "左括号左侧连续的数字字符就是重复次数。",
          "10": "切片拼接：前缀 + 展开结果 + 后缀。",
        },
        js: {
          "3": "indexOf 找最内层右括号。",
          "4": "lastIndexOf 带起点参数，限定在右括号之前。",
          "6": "跳过所有数字字符，定位数字段的起点。",
          "9": "repeat 展开后拼回原串。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每一轮只展开当前最内层括号，展开后该片段的语义与外层其余部分拼接不变。",
      quizPromptCount: 1,
      ariaLabel: "暴力展开动画舞台：字符行高亮当前扫描位置与待展开的括号。",
    },
  ],

  pitfalls: [
    {
      title: "只支持一位数字",
      badHtml: "<p>错误做法：读到数字就写 num = Number(ch)，遇到 10[a] 只记成 1 次，结果少复制 9 次。</p>",
      goodHtml: "<p>正确做法：num = num × 10 + Number(ch)，让连续数字字符累积成完整整数。</p>",
      badCode: 'if (ch >= "0" && ch <= "9") {\n  num = Number(ch); // 10[a] 被当成 0[a] 或 1[a]\n}',
      goodCode: 'if (ch >= "0" && ch <= "9") {\n  num = num * 10 + Number(ch); // 1 再 0 得到 10\n}',
      why: "数字可能有多位，单字符转换会丢掉高位；累加公式与十进制读法一致。",
    },
    {
      title: "压栈时忘记保存外层 cur",
      badHtml: "<p>错误做法：栈里只存重复次数，右括号时 cur = cur.repeat(k)，外层前缀丢失。</p>",
      goodHtml: "<p>正确做法：栈帧同时保存 prev 与 k，弹出后 cur = prev + cur × k。</p>",
      badCode: 'stack.push(num);\ncur = "";\n// ...\ncur = cur.repeat(stack.pop()); // 外层前缀没了',
      goodCode: 'stack.push([cur, num]);\ncur = "";\n// ...\nconst [prev, k] = stack.pop();\ncur = prev + cur.repeat(k);',
      why: "括号前的外层内容必须原样保留，否则 3[a]2[bc] 会得到 bcbc 而丢掉 aaa。",
    },
  ],

  interview: [
    {
      question: "如果重复次数或嵌套深度非常大，单栈解法还需要注意什么？",
      answer:
        "时间仍然与最终展开长度同阶，因为每个字符最终都要写进结果；空间是栈深度。真正要防的是展开结果爆炸，所以工程上要限制输出长度，或用 rope / 分块结构避免反复复制大字符串。",
      followUp: "如何在解析阶段就预估展开后的总长度？",
    },
    {
      question: "递归写法与栈写法有什么对应关系？",
      answer:
        "递归函数 decode(i) 读到左括号就递归处理内层，返回展开结果与新的下标，这正是栈帧的隐式保存；递归深度等于嵌套深度，可能触发调用栈上限，所以生产代码更常用显式栈。",
      followUp: "什么情况下递归会比显式栈更清晰？",
    },
  ],

  quiz: [
    {
      question: "遇到 '[' 时应该做什么？",
      options: ["把 (cur, num) 压栈并清零", "直接把 cur 重复 num 次", "删除栈顶元素"],
      answerIndex: 0,
      explanation: "左括号代表进入新一层，必须暂存外层字符串与重复次数，再清零开始收集内层内容。",
    },
    {
      question: "遇到 ']' 时的展开公式是？",
      options: ["cur = cur + prev × k", "cur = prev + cur × k", "cur = prev × cur + k"],
      answerIndex: 1,
      explanation: "外层前缀 prev 在前，括号内容重复 k 次接在后面，顺序才是原串顺序。",
    },
    {
      question: "num = num × 10 + 数字 的作用是？",
      options: ["支持多位重复次数", "把数字转成字母", "统计括号层数"],
      answerIndex: 0,
      explanation: "连续数字字符按十进制累积，'1' 再 '0' 才能得到 10。",
    },
    {
      question: "单栈解法的时间复杂度是？",
      options: ["O(n²)", "O(L)，L 为展开后长度", "O(2^n)"],
      answerIndex: 1,
      explanation: "每个字符只处理一次，字符串拼接的总量不超过展开后的长度。",
    },
  ],

  relatedProblems: [
    { id: "lc0020", reason: "有效的括号同样用栈处理括号配对，可与本题的分层思想对照。" },
    { id: "lc0076", reason: "最小覆盖子串也是字符串窗口问题，可对比栈式解析与滑动窗口的不同。" },
  ],
  relatedTopicIds: ["04-stack-queue"],
};

export default PROBLEM_DATA;
