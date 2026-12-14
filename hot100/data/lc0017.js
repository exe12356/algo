/* ==========================================================================
   lc0017.js — LeetCode Hot 100 内容模块（电话号码的字母组合）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;
const TRACE_BUDGET = 120;
const SIDE_BUDGET = 78;

const LETTERS = {
  2: "abc",
  3: "def",
  4: "ghi",
  5: "jkl",
  6: "mno",
  7: "pqrs",
  8: "tuv",
  9: "wxyz",
};

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0017Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim().replace(/[\s-]+/g, "");
    if (!s) {
      return { ok: false, error: "请输入 1~3 位数字（2~9），例如：23" };
    }
    if (s.length > 8) {
      return { ok: false, error: "输入过长：最多 3 位数字，请缩短后再试。" };
    }
    if (!/^[0-9]+$/.test(s)) {
      return { ok: false, error: "只接受数字 0~9，请检查是否混入了字母或符号。" };
    }
    if (s.length > 3) {
      return { ok: false, error: "最多 3 位数字，当前有 " + s.length + " 位，请减少。" };
    }
    for (const ch of s) {
      if (ch === "0" || ch === "1") {
        return { ok: false, error: "数字 " + ch + " 没有对应字母；可用的是 2~9。" };
      }
    }
    let combos = 1;
    for (const ch of s) combos *= LETTERS[ch].length;
    if (combos > 32) {
      return { ok: false, error: "组合数 " + combos + " 过多（上限 32），请换一组更短的数字。" };
    }
    return { ok: true, data: { digits: s } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请输入 2~9 组成的数字串。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function treeVisual(nodes, panel) {
  return { type: "tree", nodes, sidePanel: panel };
}

function queueVisual(queue, results, hot, note) {
  return {
    type: "stack-queue",
    containers: [
      {
        title: "队列：待扩展的组合（头部在左）",
        kind: "queue",
        items: queue.map((item, i) => ({ value: item === "" ? "空串" : item, state: i === hot ? "active" : "idle" })),
        capacity: 18,
      },
      {
        title: "已生成结果（" + results.length + " 个）",
        kind: "queue",
        items: results.map((item, i) => ({ value: item, state: i === results.length - 1 ? "swap" : "done" })),
        capacity: 18,
      },
    ],
    pointers: [],
    note,
  };
}

/* ------------------------------ 代码 ------------------------------ */

const TRACE_PY = `def letter_combinations(digits):
    if not digits:
        return []
    table = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
             "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    result = []

    def dfs(i, prefix):
        if i == len(digits):
            result.append(prefix)
            return
        for ch in table[digits[i]]:
            dfs(i + 1, prefix + ch)

    dfs(0, "")
    return result`;

const TRACE_JS = `function letterCombinations(digits) {
  if (!digits) return [];
  const table = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl",
    6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  const result = [];
  function dfs(i, prefix) {
    if (i === digits.length) {
      result.push(prefix);
      return;
    }
    for (const ch of table[digits[i]]) {
      dfs(i + 1, prefix + ch);
    }
  }
  dfs(0, "");
  return result;
}`;

const CONTRAST_PY = `def letter_combinations_bfs(digits):
    if not digits:
        return []
    table = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
             "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    queue = [""]
    for d in digits:
        nxt = []
        for prefix in queue:
            for ch in table[d]:
                nxt.append(prefix + ch)
        queue = nxt
    return queue`;

const CONTRAST_JS = `function letterCombinationsBfs(digits) {
  if (!digits) return [];
  const table = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl",
    6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  let queue = [""];
  for (const d of digits) {
    const next = [];
    for (const prefix of queue) {
      for (const ch of table[d]) {
        next.push(prefix + ch);
      }
    }
    queue = next;
  }
  return queue;
}`;

function lineOf(code, marker) {
  const lines = String(code).split("\n");
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx >= 0 ? idx + 1 : 1;
}

const PY_TOTAL = TRACE_PY.split("\n").length;
const JS_TOTAL = TRACE_JS.split("\n").length;
const PY_SIDE = CONTRAST_PY.split("\n").length;
const JS_SIDE = CONTRAST_JS.split("\n").length;

function clampLine(line, total) {
  return Math.max(1, Math.min(total, line));
}

/* ------------------------------ trace：决策树 ------------------------------ */

function traceGenerateSteps(data) {
  const digits = data.digits;
  const d = digits.length;
  let total = 1;
  for (const ch of digits) total *= LETTERS[ch].length;
  const steps = [];
  const nodes = [];
  const answers = [];
  let seq = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= TRACE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addNode = (label, parentId, edgeLabel, state, badge) => {
    const id = "n" + seq;
    seq += 1;
    nodes.push({ id, label, parentId: parentId || null, side: "child", edgeLabel, state, badge });
    return id;
  };

  const panel = (prefix, i) => [
    { title: "当前前缀", items: [prefix === "" ? "空串" : prefix] },
    { title: "正在处理第几位", items: ["i = " + i + " / " + d + (i < d ? "，数字 " + digits[i] : "，已到底")] },
    { title: "已生成组合", items: answers.length ? answers : ["（还没有）"] },
  ];

  const rootId = addNode("∅", null, "", "active", "i=0");
  push({
    title: "初始化：数字串 " + digits + " 共 " + d + " 位",
    description:
      "digits = " + digits + "，每位数字对应一组字母：" + digits.split("").map((ch) => ch + "→" + LETTERS[ch]).join("，") + "；组合总数是各组长度的乘积，等于 " + total + "。从空前缀开始递归。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "def letter_combinations"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "result = []"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "function letterCombinations"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "const result"), JS_TOTAL)],
    },
    variables: [
      { name: "位数", value: String(d), changed: true },
      { name: "组合总数", value: String(total), changed: true },
      { name: "prefix", value: "空串", changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel("", 0)),
    invariant: "不变量：进入第 i 层时，prefix 的长度恰好是 i，且由前 i 位数字各取一个字母拼成。",
    annotation: "每一位数字展开成一组字母",
  });

  const dfs = (i, prefix, parentId) => {
    if (steps.length >= TRACE_BUDGET - 4) return;
    if (i === d) {
      addNode(prefix, parentId, "取字母", "done", "答案");
      answers.push(prefix);
      push({
        title: "叶子：第 " + answers.length + " 个组合 " + prefix,
        description:
          "i 走到 " + d + "，前缀 " + prefix + " 已经用满 " + d + " 位数字，是一个完整组合；收下后还有 " + (total - answers.length) + " 个组合待生成。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if i == len(digits)"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "result.append"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (i === digits.length)"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "result.push"), JS_TOTAL)],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "prefix", value: prefix, changed: true },
          { name: "答案数", value: String(answers.length), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(prefix, i)),
        quizPrompt:
          answers.length === 1
            ? {
                question: "前缀 " + prefix + " 长度已经等于 " + d + "，它还需要继续拼吗？",
                options: ["不需要，已经是完整组合", "需要，再拼第 " + (d + 1) + " 位", "需要，直到前缀为空"],
                answerIndex: 0,
                explanation: "每一位数字只取一个字母，长度达到 " + d + " 就是完整组合。",
              }
            : undefined,
        annotation: "组合 " + prefix + " 入账",
      });
      return;
    }

    const nodeId = addNode(prefix === "" ? "∅" : prefix, parentId, parentId ? "取字母" : "", "active", "i=" + i);
    for (const node of nodes) if (node.id !== nodeId && node.state === "active") node.state = "done";
    const letters = LETTERS[digits[i]];
    push({
      title: "第 " + i + " 位数字 " + digits[i] + "：" + letters.split("").join(" / "),
      description:
        "当前前缀 " + (prefix === "" ? "空串" : prefix) + "，第 " + i + " 位数字是 " + digits[i] + "，它有 " + letters.length + " 个字母可选；这一层会分出 " + letters.length + " 条边，每条边拼一个字母。",
      codeLines: {
        py: [clampLine(lineOf(TRACE_PY, "for ch in table"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "dfs(i + 1, prefix + ch)"), PY_TOTAL)],
        js: [clampLine(lineOf(TRACE_JS, "for (const ch of table"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "dfs(i + 1, prefix + ch)"), JS_TOTAL)],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "数字", value: digits[i], changed: true },
        { name: "可选字母", value: letters, changed: true },
        { name: "prefix", value: prefix === "" ? "空串" : prefix, changed: false },
      ],
      visual: treeVisual(nodes.slice(), panel(prefix, i)),
      invariant: "不变量：本节点的每条出边只追加一个字母，所以子节点前缀长度恰好是 i+1。",
      annotation: "第 " + (i + 1) + " 位：" + letters.length + " 个字母分支",
    });

    for (const ch of letters) {
      if (steps.length >= TRACE_BUDGET - 4) break;
      dfs(i + 1, prefix + ch, nodeId);
    }
  };

  dfs(0, "", rootId);

  push({
    title: "完成：共 " + answers.length + " 个组合",
    description:
      "所有分支走完，result = [" + answers.join(", ") + "]，共 " + answers.length + " 个，正好等于 " + digits.split("").map((ch) => LETTERS[ch].length).join("×") + " = " + total + "。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "dfs(0, \"\")"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "return result"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "dfs(0, \"\")"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "return result"), JS_TOTAL)],
    },
    variables: [
      { name: "组合数", value: String(answers.length), changed: true },
      { name: "时间复杂度", value: "O(" + total + " × " + d + ")", changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel("", d)),
  });

  const closers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "第 i 层的每个节点前缀长度都是 i，因此从根到叶子的路径长度恒为 " + d + "；叶子与组合一一对应，共 " + total + " 个，不会重复也不会遗漏。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "dfs(i + 1, prefix + ch)"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "dfs(i + 1, prefix + ch)"), JS_TOTAL)] },
      variables: [{ name: "层数", value: String(d), changed: false }],
      visual: treeVisual(nodes.slice(), panel("", d)),
      invariant: "每层只追加一个字母，路径长度等于层数。",
    }),
    (k) => ({
      title: "复杂度拆解 " + (k + 1),
      description:
        "叶子有 " + total + " 个，每个叶子拼串的代价最多 " + d + "，所以时间 O(" + total + " × " + d + ")；递归深度 " + d + "，加上输出本身共占 O(" + total + " × " + d + ") 空间。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "result.append"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "result.push"), JS_TOTAL)] },
      variables: [{ name: "递归深度", value: String(d), changed: false }],
      visual: treeVisual(nodes.slice(), panel("", d)),
    }),
    (k) => ({
      title: "与队列迭代对照 " + (k + 1),
      description:
        "同一个问题也能用队列解决：第 k 轮把队列里长度为 k 的每个前缀分别拼上第 k 位数字的字母，队列长度从 1 扩到 " + total + "；两种写法结果一致，区别只是深度优先还是逐层扩展。",
      codeLines: { py: [clampLine(lineOf(CONTRAST_PY, "queue = nxt"), PY_SIDE)], js: [clampLine(lineOf(CONTRAST_JS, "queue = next"), JS_SIDE)] },
      variables: [{ name: "队列最终长度", value: String(total), changed: false }],
      visual: treeVisual(nodes.slice(), panel("", d)),
    }),
  ];

  let k = 0;
  while (steps.length < 15) {
    const frame = closers[k % closers.length](k);
    frame.stepIndex = steps.length;
    steps.push(frame);
    k += 1;
  }

  return steps;
}

/* ------------------------------ contrast：队列迭代 ------------------------------ */

function contrastGenerateSteps(data) {
  const digits = data.digits;
  const d = digits.length;
  let total = 1;
  for (const ch of digits) total *= LETTERS[ch].length;
  const steps = [];
  let queue = [""];
  const results = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= SIDE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "对照：队列从空串开始",
    description:
      "队列初始只有 1 个元素：空串；每处理一位数字，就把队列里每个前缀扩展成 " + digits[0] + " 对应的 " + LETTERS[digits[0]].length + " 个新前缀，逐层变长，最终长度是 " + total + "。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "def letter_combinations_bfs"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "queue = [\"\"]"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "function letterCombinationsBfs"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "let queue = [\"\"]"), JS_SIDE)],
    },
    variables: [
      { name: "队列长度", value: "1", changed: true },
      { name: "已生成结果", value: "0", changed: true },
    ],
    visual: queueVisual(queue, results, 0, "初始队列只有一个空串"),
    invariant: "不变量：处理完第 k 位后，队列里全是长度为 k 的前缀，没有别的长度。",
  });

  for (let i = 0; i < d; i += 1) {
    const letters = LETTERS[digits[i]];
    const base = queue.slice();
    push({
      title: "第 " + (i + 1) + " 轮：数字 " + digits[i] + " 展开 " + letters.length + " 个字母",
      description:
        "队列里有 " + base.length + " 个长度为 " + i + " 的前缀；数字 " + digits[i] + " 有 " + letters.length + " 个字母，所以这一轮会生成 " + base.length * letters.length + " 个长度为 " + (i + 1) + " 的新前缀。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for d in digits"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "nxt = []"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (const d of digits)"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "const next = []"), JS_SIDE)],
      },
      variables: [
        { name: "轮次", value: String(i + 1), changed: true },
        { name: "队列长度", value: String(base.length), changed: true },
        { name: "本轮产出", value: String(base.length * letters.length), changed: true },
      ],
      visual: queueVisual(base, results, 0, "取出整层统一扩展"),
    });

    for (let qi = 0; qi < base.length; qi += 1) {
      if (steps.length >= SIDE_BUDGET - 3) break;
      const prefix = base[qi];
      const extended = letters.split("").map((ch) => prefix + ch);
      queue = base.slice(qi + 1).concat(extended);
      push({
        title: "弹出 " + (prefix === "" ? "空串" : prefix) + "，拼出 " + extended.join(" / "),
        description:
          "前缀 " + (prefix === "" ? "空串" : prefix) + " 与 " + letters.split("").join("、") + " 分别拼接，得到 " + extended.length + " 个新前缀：" + extended.join("、") + "；它们排到队列尾部。",
        codeLines: {
          py: [clampLine(lineOf(CONTRAST_PY, "for prefix in queue"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "nxt.append(prefix + ch)"), PY_SIDE)],
          js: [clampLine(lineOf(CONTRAST_JS, "for (const prefix of queue)"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "next.push(prefix + ch)"), JS_SIDE)],
        },
        variables: [
          { name: "弹出", value: prefix === "" ? "空串" : prefix, changed: true },
          { name: "新前缀数", value: String(extended.length), changed: true },
          { name: "队列长度", value: String(queue.length), changed: true },
        ],
        visual: queueVisual(queue, results, 0, "先进先出，逐个扩展"),
        quizPrompt:
          i === 0 && qi === 0
            ? {
                question: "前缀 " + (prefix === "" ? "空串" : prefix) + " 与数字 " + digits[i] + " 的 " + letters.length + " 个字母拼接后，会得到几个新前缀？",
                options: [String(extended.length) + " 个", "1 个", String(letters.length + 1) + " 个"],
                answerIndex: 0,
                explanation: "每个字母拼一次，所以是 " + letters.length + " 个新前缀。",
              }
            : undefined,
      });
    }
    queue = base.flatMap((prefix) => letters.split("").map((ch) => prefix + ch));
  }

  results.push(...queue);
  push({
    title: "结束：队列里就是全部 " + queue.length + " 个组合",
    description:
      "最后一位处理完，队列中的 " + queue.length + " 个元素全部是完整组合：" + queue.join("、") + "；与递归写法的答案完全一致，只是顺序按层排列。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "return queue"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "return queue"), JS_SIDE)],
    },
    variables: [
      { name: "组合数", value: String(queue.length), changed: true },
      { name: "时间复杂度", value: "O(" + total + " × " + d + ")", changed: false },
    ],
    visual: queueVisual(queue, results, -1, "队列即答案"),
  });

  push({
    title: "为什么队列写法不需要回溯",
    description:
      "队列按层保存“长度相同的前缀”，每轮整体替换成更长的前缀，旧前缀自然被丢弃，所以没有撤销动作；代价是要同时保存整层 " + total + " 个前缀，空间比递归栈大。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "queue = nxt"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "queue = next"), JS_SIDE)],
    },
    variables: [
      { name: "最大队列", value: String(total), changed: false },
      { name: "递归写法最大栈", value: String(d), changed: false },
    ],
    visual: queueVisual(queue, results, -1, "层序扩展，不需撤销"),
  });

  const sideClosers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "每轮结束时队列里的字符串长度都等于已处理的数字位数 " + d + "，所以最后一个元素一定是完整组合；这条不变量保证队列不会混入半成品。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "queue = nxt"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "queue = next"), JS_SIDE)],
      },
      variables: [{ name: "队列长度", value: String(queue.length), changed: false }],
      visual: queueVisual(queue, results, -1, "同层同长"),
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "时间同样是 O(" + total + " × " + d + ")：每个组合都要被拼出来；额外空间是队列中最宽一层的 " + total + " 个字符串，而递归写法只需要 " + d + " 层栈。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "return queue"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "return queue"), JS_SIDE)],
      },
      variables: [
        { name: "最宽队列", value: String(total), changed: false },
        { name: "递归栈", value: String(d), changed: false },
      ],
      visual: queueVisual(queue, results, -1, "空间换写法"),
    }),
  ];
  let ck = 0;
  while (steps.length < 8) {
    const frame = sideClosers[ck % sideClosers.length](ck);
    frame.stepIndex = steps.length;
    steps.push(frame);
    ck += 1;
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0017",
  number: 17,
  order: 57,
  title: "电话号码的字母组合",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["数字映射字母", "组合枚举", "路径拼接", "递归或队列"],
  tags: ["回溯", "哈希表", "字符串"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0017",
  hrefHot: "problem.html?id=lc0017",
  dataFile: "hot100/data/lc0017.js",
  oneLiner: "每位数字对应一组字母，把每一位的字母依次拼进路径，叶子就是全部组合。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：老式手机键盘上，数字 2~9 各对应几个字母（2 对应 abc，7 对应 pqrs 等）。给一个只含 2~9 的数字串，请列出它能拼出的<b>所有</b>字母组合，顺序不限。</p><p>例如输入 23：2 有 a、b、c 三个字母，3 有 d、e、f 三个字母，组合就是 ad、ae、af、bd、be、bf、cd、ce、cf，共 3×3=9 个。关键直觉是：组合数等于各位数字字母个数的乘积，枚举时“每一位取一个字母”，长度正好等于数字位数。</p>",
    examples: [
      {
        input: "23",
        output: "[ad, ae, af, bd, be, bf, cd, ce, cf]",
        explanation: "2→abc 与 3→def 做笛卡尔积，共 3×3=9 个组合，每个长度都是 2。",
      },
      {
        input: "79",
        output: "16 个组合，例如 pw、px、py、pz、ww …",
        explanation: "7→pqrs 有 4 个字母，9→wxyz 有 4 个字母，共 4×4=16 个组合。",
      },
    ],
    constraints: [
      "1 ≤ digits.length ≤ 3（教学演示上限）：组合数是各位字母数的乘积，太长的数字串会让决策树迅速膨胀。",
      "digits 只含 2~9：0 与 1 没有字母，遇到时直接返回错误提示，而不是空组合。",
      "每位数字至少 2 个字母：7 和 9 有 4 个，其余多是 3 个，所以组合数并不等于 3 的位数次方。",
      "答案顺序不限：递归给出深度优先顺序，队列给出层序，两者集合相同。",
    ],
    terms: [
      "笛卡尔积：从每一位的字母集合中各取一个，拼成一个组合。",
      "前缀：已经拼好的前几位字母。",
      "决策树：第 i 层对应第 i 位数字，每个子节点代表选一个字母。",
      "层序遍历：按长度从短到长处理，对应队列写法。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>答案数量是各位字母数的乘积，且每个答案长度固定，这说明是“按位扩展”的组合枚举，典型回溯或队列。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>递归到第 i 层时，前缀长度恰好为 i，并且由前 i 位数字各取一个字母拼成；这个不变量保证不会多拼也不会少拼。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用哈希表把数字映射到字母串，递归时用 prefix + ch 生成新串；如果不想递归，就用队列保存当前层全部前缀，整层替换。</p>",
  ],

  analogyHtml:
    "<p>生活类比：套餐点单。主食有三种选择、饮料有三种选择、甜点有三种选择，你要列出所有搭配。办法是先把主食选好，再在它后面接饮料，最后接甜点；每接一次，单子就长一行。</p><ul><li>数字对应“餐品类目”。</li><li>字母对应“具体菜品”。</li><li>前缀就是“已经点好的部分”，叶子就是“完整套餐”。</li></ul><p>配合第 1 张交互图的“数字→字母映射”视角一起看，能更直观地理解为什么组合数是乘积。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：先枚举所有数字串再替换</div><div class=\"compare-body\"><ul><li>把数字串展开成字母全集后做多重循环，层数不固定时循环根本写不出来。</li><li>若先枚举 26 个字母的所有长度 k 字符串再过滤，绝大多数都被浪费。</li><li>还要额外检查每个字母是否属于对应数字。</li></ul><div class=\"compare-highlight\">冗余来源：先造出大量非法串，再逐个淘汰。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 按位扩展：每层只取合法字母</div><div class=\"compare-body\"><ul><li>第 i 层只遍历 digits[i] 对应的字母。</li><li>路径长度天然等于层数，到叶子即答案。</li><li>时间 O(组合数 × 位数)，没有无效分支。</li></ul><div class=\"compare-highlight\">优化依据：把“先枚举再过滤”换成“枚举时只走合法边”。</div></div></div>",

  insightHtml:
    "<p>核心思想：答案是一个长度为 d 的字符串，第 i 位只能取 digits[i] 对应字母集合中的某一个。于是把所有答案看成 d 层决策树的叶子：第 i 层有 letters(digits[i]) 个分支，叶子数就是各位字母数的乘积。</p><p>状态定义：dfs(i, prefix) 表示“前 i 位已经选好，保存在 prefix 中”。转移：对第 i 位的每个字母 ch，调用 dfs(i+1, prefix+ch)。终止：i == d 时把 prefix 收进结果。</p><p>为什么正确：每个组合对每一位都有一个确定的字母，因此对应唯一一条路径；反过来每条路径也唯一确定一个组合，叶子与组合一一对应。</p>",

  proofHtml:
    "<p>初始化：i=0、prefix 为空串，长度等于 i，不变量成立。</p><p>保持：假设进入第 i 层时 prefix 长度为 i 且每位字母都合法。循环只遍历 digits[i] 的字母，每拼接一个就进入第 i+1 层，长度加一，合法性也保持。</p><p>终止：i=d 时不再有数字可拼，prefix 就是一个完整组合；由于每条路径的每一位选择不同，结果不会重复。所有路径都被遍历，所以结果也不会遗漏，恰好是各位字母数的乘积个。</p>",

  walkthroughHtml:
    "<ol><li>digits=23，d=2，组合总数 3×3=9，从 dfs(0, \"\") 开始。</li><li>i=0 数字 2，可选 a/b/c；先取 a，prefix=a。</li><li>i=1 数字 3，可选 d/e/f；依次得到 ad、ae、af。</li><li>回到 i=0 取 b，得到 bd、be、bf。</li><li>回到 i=0 取 c，得到 cd、ce、cf。</li><li>i=2 时每次收一个答案，累计 9 个，正好等于 3×3。</li><li>若 digits=79，7 有 4 个字母、9 有 4 个字母，叶子数是 4×4=16。</li></ol>",

  complexity: {
    time: "O(4^d) 上界，实际为组合总数 × 位数",
    space: "O(d)（递归栈） + O(组合数 × d)（输出）",
    best: "每位数字 2 个字母时最省",
    worst: "全是 7 或 9 时最多，4^d 个组合",
    amortized: "每个叶子拼接成本 O(d)",
    reason: "叶子数等于各位字母数的乘积，最多 4^d；每个叶子要生成长度为 d 的字符串，所以时间与输出规模同阶。",
    prerequisites: ["哈希表", "递归", "字符串拼接"],
    signals: ["数字映射字母", "组合枚举", "路径拼接"],
  },

  figures: [
    {
      id: "fig-17-map-tree",
      title: "数字→字母映射与决策树",
      instruction: "切换两个视角并点击热点：先看键盘映射，再看 23 如何展开成 9 个组合。",
      caption: "以 23 为例：2→abc、3→def，两层各 3 个分支，共 9 个叶子。",
      svgModes: [
        {
          id: "mode-map",
          label: "映射视角：数字→字母",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="电话键盘映射">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">每个数字对应一组字母，7 与 9 有 4 个</text>
  <g data-hotspot="f1-d2" tabindex="0" role="button">
    <rect x="50" y="70" width="150" height="80" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="125" y="102" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text>
    <text x="125" y="128" text-anchor="middle" font-size="13" fill="var(--text-secondary)">abc（3 个）</text>
  </g>
  <g data-hotspot="f1-d7" tabindex="0" role="button">
    <rect x="220" y="70" width="150" height="80" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="295" y="102" text-anchor="middle" font-size="16" fill="var(--text-primary)">7</text>
    <text x="295" y="128" text-anchor="middle" font-size="13" fill="var(--text-secondary)">pqrs（4 个）</text>
  </g>
  <g data-hotspot="f1-d9" tabindex="0" role="button">
    <rect x="390" y="70" width="150" height="80" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="465" y="102" text-anchor="middle" font-size="16" fill="var(--text-primary)">9</text>
    <text x="465" y="128" text-anchor="middle" font-size="13" fill="var(--text-secondary)">wxyz（4 个）</text>
  </g>
  <g data-hotspot="f1-d0" tabindex="0" role="button">
    <rect x="560" y="70" width="150" height="80" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="635" y="102" text-anchor="middle" font-size="16" fill="var(--text-primary)">0 / 1</text>
    <text x="635" y="128" text-anchor="middle" font-size="13" fill="var(--text-secondary)">没有字母</text>
  </g>
  <g data-hotspot="f1-count" tabindex="0" role="button">
    <rect x="50" y="180" width="660" height="130" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-primary)">组合数 = 各位字母数的乘积</text>
    <text x="380" y="240" text-anchor="middle" font-size="12" fill="var(--text-secondary)">23 → 3×3 = 9；79 → 4×4 = 16；999 → 4×4×4 = 64</text>
    <text x="380" y="268" text-anchor="middle" font-size="12" fill="var(--text-secondary)">不是简单的 3^位数，因为 7 与 9 有 4 个字母</text>
    <text x="380" y="294" text-anchor="middle" font-size="12" fill="var(--text-secondary)">这就是为什么输入要限长：组合数增长得比位数快</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-d2",
              title: "数字 2 → abc",
              detail:
                "数字 2 对应 a、b、c 三个字母，是大多数数字的典型情况；递归在这一层会分出 3 条边，每条边把一个字母拼到前缀后面，前缀长度从 0 变 1。",
            },
            {
              id: "f1-d7",
              title: "数字 7 → pqrs",
              detail:
                "数字 7 对应 4 个字母 pqrs，比普通数字多一个；所以输入 79 的组合数是 4×4=16，而不是 3×3=9。写代码时不能把字母数硬编码成 3。",
            },
            {
              id: "f1-d9",
              title: "数字 9 → wxyz",
              detail:
                "数字 9 同样有 4 个字母 wxyz；如果数字串里同时出现 7 和 9，组合数就是 4×4=16，再乘其他位。这个乘积正是决策树的叶子数。",
            },
            {
              id: "f1-d0",
              title: "0 与 1 没有字母",
              detail:
                "数字 0 和 1 在电话键盘上没有字母，遇到时应提示输入非法或直接返回空结果；本动画的解析器会给出温和错误，而不是静默生成空组合。",
            },
            {
              id: "f1-count",
              title: "组合数是乘积",
              detail:
                "每一位独立选择，所以总数是各位字母数的乘积：23 是 9，79 是 16，999 是 64；位数只决定层数，真正让树变大的是每层的分支数与乘积。",
            },
          ],
        },
        {
          id: "mode-tree",
          label: "决策树：23 的 9 个叶子",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="23 的决策树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">digits = 23：第 1 层 3 个字母，第 2 层每个再分 3 个</text>
  <g data-hotspot="f1-root" tabindex="0" role="button">
    <circle cx="380" cy="78" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="83" text-anchor="middle" font-size="12" fill="var(--text-primary)">""</text>
  </g>
  <g data-hotspot="f1-level1" tabindex="0" role="button">
    <circle cx="180" cy="160" r="20" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="180" y="165" text-anchor="middle" font-size="12" fill="var(--text-primary)">a</text>
    <circle cx="380" cy="160" r="20" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="380" y="165" text-anchor="middle" font-size="12" fill="var(--text-primary)">b</text>
    <circle cx="580" cy="160" r="20" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="580" y="165" text-anchor="middle" font-size="12" fill="var(--text-primary)">c</text>
    <text x="380" y="196" text-anchor="middle" font-size="11" fill="var(--text-secondary)">数字 2 的三个分支</text>
  </g>
  <g data-hotspot="f1-leaf" tabindex="0" role="button">
    <rect x="50" y="236" width="660" height="78" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">9 个叶子：ad ae af　bd be bf　cd ce cf</text>
    <text x="380" y="288" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个叶子的长度都是 2，正好等于数字位数</text>
    <text x="380" y="306" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 个分支 × 3 个分支 = 9</text>
  </g>
  <g data-hotspot="f1-path" tabindex="0" role="button">
    <path d="M 380 102 L 380 140" stroke="var(--algo-ptr-a)" stroke-width="2" fill="none"/>
    <path d="M 380 180 L 380 226" stroke="var(--algo-ptr-b)" stroke-width="2" fill="none"/>
    <text x="410" y="124" font-size="11" fill="var(--algo-ptr-a)">取一个字母</text>
    <text x="410" y="210" font-size="11" fill="var(--algo-ptr-b)">再取一个字母</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-root",
              title: "根：空前缀",
              detail:
                "根节点前缀是空串，代表还没有取任何字母；它的孩子数量等于第 1 位数字 2 的字母数 3，所以树的第 1 层就有 3 个节点。",
            },
            {
              id: "f1-level1",
              title: "第 1 层：a / b / c",
              detail:
                "第 1 层三个节点分别是 a、b、c，每个节点代表“已取第 1 位”的一个前缀；它们各自还要面对数字 3，再分 3 个分支，于是下一层共 9 个节点。",
            },
            {
              id: "f1-leaf",
              title: "叶子：9 个组合",
              detail:
                "叶子是 ad、ae、af、bd、be、bf、cd、ce、cf，共 9 个；每个叶子长度都是 2，等于数字位数，也等于路径深度，三者一致是决策树正确性的直接体现。",
            },
            {
              id: "f1-path",
              title: "路径即组合",
              detail:
                "从根到叶子的路径每经过一层就拼一个字母：先取 b 再取 e 得到 be；路径与组合一一对应，所以枚举全部路径就等于枚举全部组合，不会重复也不会遗漏。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "输入：数字串 23",
              afterLabel: "输出：9 个组合",
              sliderLabel: "拖动滑杆对比输入与输出",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"输入 23\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">输入：23</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">2→abc，3→def，共 2 层</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"输出 9 个组合\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">输出：ad ae af bd be bf cd ce cf</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">9 = 3 × 3，每个长度都是 2</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-17-rec-queue",
      title: "递归栈 vs 队列层序",
      instruction: "切换视角并点击热点：看递归如何一路拼到底，再看队列如何逐层扩展。",
      caption: "同一个输入 23：递归深度 2，队列最大长度 9。",
      svgModes: [
        {
          id: "mode-rec",
          label: "递归：一条路走到底",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">处理到前缀 ad 时的递归栈</text>
  <g data-hotspot="f2-enter" tabindex="0" role="button">
    <rect x="100" y="220" width="300" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="250" y="247" text-anchor="middle" font-size="13" fill="var(--text-primary)">dfs(0, "")：等待 a 的子树</text>
  </g>
  <g data-hotspot="f2-choose" tabindex="0" role="button">
    <rect x="100" y="166" width="300" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="250" y="193" text-anchor="middle" font-size="13" fill="var(--text-primary)">dfs(1, "a")：等待 d 的子树</text>
  </g>
  <g data-hotspot="f2-leaf" tabindex="0" role="button">
    <rect x="100" y="112" width="300" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="250" y="139" text-anchor="middle" font-size="13" fill="var(--text-primary)">dfs(2, "ad")：栈顶，收答案</text>
  </g>
  <g data-hotspot="f2-back" tabindex="0" role="button">
    <path d="M 430 134 L 520 134" stroke="var(--algo-ptr-b)" stroke-width="2" fill="none"/>
    <polygon points="520,128 532,134 520,140" fill="var(--algo-ptr-b)"/>
    <text x="548" y="130" font-size="12" fill="var(--algo-ptr-b)">返回</text>
    <text x="548" y="150" font-size="11" fill="var(--text-secondary)">回到 a 换下一个字母</text>
  </g>
  <g data-hotspot="f2-depth" tabindex="0" role="button">
    <rect x="430" y="220" width="230" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="545" y="246" text-anchor="middle" font-size="12" fill="var(--text-primary)">栈深度 = 数字位数</text>
    <text x="545" y="268" text-anchor="middle" font-size="11" fill="var(--text-secondary)">23 时最多 3 层（含叶子）</text>
    <text x="545" y="288" text-anchor="middle" font-size="11" fill="var(--text-secondary)">空间只与位数有关</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-enter",
              title: "第 0 层：空前缀",
              detail:
                "栈底是 dfs(0, \"\")，它正在遍历数字 2 的字母；每进入一个字母就压一层新的调用，栈底要等整棵子树完成才会继续，这就是深度优先。",
            },
            {
              id: "f2-choose",
              title: "第 1 层：拼上 a",
              detail:
                "dfs(1, \"a\") 表示已经取 a，正在遍历数字 3 的字母；此时栈里保存着两层前缀，每层都知道自己下一个要试的字母，返回后继续下一个。",
            },
            {
              id: "f2-leaf",
              title: "第 2 层：收答案",
              detail:
                "dfs(2, \"ad\") 的前缀长度等于位数 2，直接收进结果；收完立刻返回上一层，不需要再拼任何字母，这就是终止条件 i == d 的作用。",
            },
            {
              id: "f2-back",
              title: "返回与换字母",
              detail:
                "叶子返回后，dfs(1, \"a\") 继续尝试 e、f，分别得到 ae、af；前缀不是可变数组，而是每次新建字符串，所以没有显式撤销动作，返回即恢复。",
            },
            {
              id: "f2-depth",
              title: "栈深度只有位数",
              detail:
                "递归最大深度等于数字位数 d（23 时为 2，加上叶子调用 3 层）；空间 O(d)，与组合总数无关，这是递归写法相对队列写法的最大优势。",
            },
          ],
        },
        {
          id: "mode-queue",
          label: "队列：一层一层扩展",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="队列层序扩展">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">23 的层序扩展：队列长度 1 → 3 → 9</text>
  <g data-hotspot="f2-q1" tabindex="0" role="button">
    <rect x="50" y="70" width="660" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 0 轮队列：[""]　长度 1</text>
  </g>
  <g data-hotspot="f2-q2" tabindex="0" role="button">
    <rect x="50" y="136" width="660" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 轮队列：[a, b, c]　长度 3</text>
  </g>
  <g data-hotspot="f2-q3" tabindex="0" role="button">
    <rect x="50" y="202" width="660" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="234" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 轮队列：[ad, ae, af, bd, be, bf, cd, ce, cf]　长度 9</text>
  </g>
  <g data-hotspot="f2-mem" tabindex="0" role="button">
    <rect x="50" y="272" width="660" height="46" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="300" text-anchor="middle" font-size="12" fill="var(--text-primary)">队列同时保存整层前缀：最大长度 9，而递归栈最多 3 层</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-q1",
              title: "初始队列",
              detail:
                "队列一开始只有空串一个元素，代表“长度为 0 的前缀集合”；每轮结束时队列里的元素长度都一样，这是层序扩展最重要的性质。",
            },
            {
              id: "f2-q2",
              title: "第 1 轮后",
              detail:
                "空串被数字 2 的 a、b、c 扩展成 3 个长度为 1 的前缀；旧空串被弹出，队列长度从 1 变成 3，没有元素被重复保存，也没有元素被遗漏。",
            },
            {
              id: "f2-q3",
              title: "第 2 轮后",
              detail:
                "3 个前缀各自拼上 d、e、f，得到 9 个长度为 2 的组合；此时队列就是最终答案，直接返回即可，不需要额外的结果数组。",
            },
            {
              id: "f2-mem",
              title: "空间对比",
              detail:
                "队列在最宽的一层要保存 9 个字符串，而递归栈只保存 3 层前缀；当组合数很大时，队列写法空间明显更差，这是选择写法时要权衡的点。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "递归：深度优先",
              afterLabel: "队列：逐层扩展",
              sliderLabel: "拖动滑杆对比两种遍历顺序",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"递归顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">递归：ad → ae → af → bd …</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">一条路走到底，栈深度 O(d)</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"队列顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">队列：a,b,c → ad,ae,af,bd,…</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">按层推进，队列最宽 O(组合数)</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
  ],

  scenes: [
    {
      id: "scene-trace-letters",
      title: "主解法 trace：按位拼字母",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用决策树逐帧演示递归回溯：第 i 层对应第 i 位数字，每取一个字母就压入新前缀，长度等于位数时收答案。与对照场景的队列写法相比，它只有一条活动路径，栈深度小，并在第一个叶子处提出“还需不需要继续拼”的预测问题。",
      presets: [
        { label: "常规：23", value: "23", explanation: "两位数字各 3 个字母，共 9 个组合。" },
        { label: "边界：2", value: "2", explanation: "单位数字，只有 3 个组合，用来检查叶子条件。" },
        { label: "反直觉：79", value: "79", explanation: "7 与 9 各有 4 个字母，组合数 16，不是 3×3。" },
      ],
      inputHint: {
        hint: "输入格式：1~3 位数字，每位在 2~9 之间。",
        placeholder: "例如: 23",
        example: "23",
        limits: "0 与 1 没有字母；组合数上限 32；空串、非数字、超过 3 位都会返回温和错误。",
      },
      parseInput: parseLc0017Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "空输入直接返回空列表。",
          "4": "数字到字母的映射表。",
          "6": "结果容器。",
          "8": "i 是层号，prefix 是当前前缀。",
          "9": "长度等于位数就是完整组合。",
          "10": "收下前缀。",
          "12": "只遍历当前数字的字母。",
          "13": "拼一个字母进入下一层。",
        },
        js: {
          "2": "空输入边界。",
          "3": "映射表。",
          "5": "结果数组。",
          "6": "递归函数。",
          "7": "终止条件。",
          "8": "收答案。",
          "11": "当前数字的字母集合。",
          "12": "递归下一层。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：进入第 i 层时 prefix 长度为 i，且由前 i 位数字各取一个字母拼成。",
      quizPromptCount: 1,
      ariaLabel: "电话号码决策树动画舞台：数字逐层展开字母，前缀与答案同步。",
    },
    {
      id: "scene-contrast-queue",
      title: "对照：队列逐层扩展",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "该场景用队列容器演示层序写法：每轮取出整层前缀，分别拼上当前数字的字母后再放回队列。它与 trace 的递归形成对照：不需要撤销，但最宽一层要同时保存全部前缀，空间换来了写法上的简单。",
      presets: [
        { label: "常规：23", value: "23", explanation: "队列 1 → 3 → 9。" },
        { label: "边界：2", value: "2", explanation: "单轮扩展，队列 1 → 3。" },
        { label: "反直觉：79", value: "79", explanation: "每轮 4 个分支，最终 16 个组合。" },
      ],
      inputHint: {
        hint: "输入格式：1~3 位数字，每位在 2~9 之间。",
        placeholder: "例如: 79",
        example: "79",
        limits: "0 与 1 没有字母；组合数上限 32；空串、非数字、超过 3 位都会返回温和错误。",
      },
      parseInput: parseLc0017Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "空输入边界。",
          "4": "映射表。",
          "6": "队列从空串开始。",
          "7": "逐位处理。",
          "8": "下一层容器。",
          "9": "取出每个前缀。",
          "10": "拼上当前数字的字母。",
          "11": "整层替换。",
        },
        js: {
          "2": "空输入边界。",
          "3": "映射表。",
          "5": "初始队列。",
          "6": "逐位处理。",
          "7": "下一层数组。",
          "8": "遍历当前层。",
          "10": "拼字母入队。",
          "14": "整层替换。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：每轮结束后，队列中所有字符串长度相同，等于已处理的数字位数。",
      quizPromptCount: 1,
      ariaLabel: "队列层序动画舞台：两层容器显示待扩展前缀与已生成结果。",
    },
  ],

  pitfalls: [
    {
      title: "把 7 和 9 的字母数当成 3",
      badHtml: "<p>错误做法：假设每位数字都有 3 个字母，用 3^位数 估组合数。</p>",
      goodHtml: "<p>正确做法：从映射表读取实际长度，7 与 9 是 4 个字母。</p>",
      badCode: "total = 3 ** len(digits)  # 79 时算出 9，实际是 16",
      goodCode: "total = 1\nfor ch in digits:\n    total *= len(table[ch])  # 79 → 16",
      why: "pqrs 与 wxyz 各有 4 个字母，硬编码 3 会低估组合数，也可能让循环边界写错。",
    },
    {
      title: "忘记处理空输入",
      badHtml: "<p>错误做法：空串时仍返回 [\"\"]，答案多了一个空组合。</p>",
      goodHtml: "<p>正确做法：空输入直接返回 []。</p>",
      badCode: "def f(digits):\n    result = [\"\"]\n    # 空输入时错误地返回 [\"\"]",
      goodCode: "def f(digits):\n    if not digits:\n        return []",
      why: "题目约定空数字串没有组合；不特判会在队列或递归里留下一个多余的空串。",
    },
    {
      title: "递归时把 prefix 改回共享变量",
      badHtml: "<p>错误做法：用可变数组保存前缀，却在同层继续追加而不撤销。</p>",
      goodHtml: "<p>正确做法：用 prefix + ch 生成新字符串，或追加后立刻撤销。</p>",
      badCode: "path.append(ch)\ndfs(i + 1, path)\n# 少了 path.pop()",
      goodCode: "dfs(i + 1, prefix + ch)",
      why: "字符串拼接返回新值，天然不会污染兄弟分支；若用可变数组，必须成对 push/pop。",
    },
  ],

  interview: [
    {
      question: "如果数字串非常长，如何避免指数级输出？",
      answer:
        "输出规模本身就是各位字母数的乘积，无法在保留全部答案时低于它；可以改成返回迭代器或按需生成第 k 个组合，用“混合进制”把 k 转成各位的字母下标，单次 O(d)。",
      followUp: "如何按字典序生成全部组合？",
    },
    {
      question: "递归与队列两种写法各适合什么场景？",
      answer:
        "递归栈深度只有 d，空间省，写法自然；队列保存整层，最宽可达组合数，但不需要递归，适合限制调用栈深度的环境。组合数很大时优先递归或显式栈。",
      followUp: "如果要求边生成边输出，哪种更合适？",
    },
    {
      question: "如何把 0 和 1 也纳入映射？",
      answer:
        "可以给 0 映射空格、1 映射标点，具体取决于业务约定；算法框架不变，只需改映射表，并在解析时决定是接受还是拒绝这些数字。",
      followUp: "映射表用对象还是数组更合适？",
    },
  ],

  quiz: [
    {
      question: "输入 79 的组合数是？",
      options: ["16", "9", "6"],
      answerIndex: 0,
      explanation: "7→pqrs 与 9→wxyz 各有 4 个字母，4×4=16。",
    },
    {
      question: "递归写法的空间复杂度主要由什么决定？",
      options: ["递归深度 d 与输出", "队列长度", "字母表大小"],
      answerIndex: 0,
      explanation: "调用栈深度等于数字位数，输出另占组合数×位数。",
    },
    {
      question: "数字 0 和 1 应该怎么处理？",
      options: ["它们没有字母，应提示非法或跳过", "映射到 a", "映射到空字母"],
      answerIndex: 0,
      explanation: "电话键盘上 0 与 1 不对应字母，不能参与拼接。",
    },
    {
      question: "决策树的叶子数量等于？",
      options: ["各位字母数的乘积", "位数", "2 的位数次方"],
      answerIndex: 0,
      explanation: "每层独立选择一个字母，叶子数是乘积。",
    },
  ],

  relatedProblems: [
    { id: "lc0078", reason: "同为逐层扩展的决策树：子集每层二选一，电话号码每层从数字的字母集合中挑一个。" },
    { id: "lc0039", reason: "组合总和也用回溯扩展路径，但每层可重复选择并靠 remain 剪枝，可与本题的定长路径对照。" },
    { id: "lc0022", reason: "括号生成同样是定长路径的回溯，区别是分支要满足左右括号计数约束。" },
  ],
  relatedTopicIds: ["14-backtracking"],
};

export default PROBLEM_DATA;
