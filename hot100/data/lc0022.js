/* ==========================================================================
   lc0022.js — LeetCode Hot 100 内容模块（括号生成）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;
const TRACE_BUDGET = 120;
const SIDE_BUDGET = 78;
const NODE_CAP = 320;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0022Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入括号对数 n（1~4），例如：3" };
    }
    if (s.length > 40) {
      return { ok: false, error: "输入过长：只需要一个 1~4 的整数 n。" };
    }
    if (!/^\d+$/.test(s)) {
      return { ok: false, error: "“" + s + "”不是非负整数，请输入 1~4 的整数。" };
    }
    const n = Number(s);
    if (n < 1) {
      return { ok: false, error: "n 至少为 1，否则没有括号可生成。" };
    }
    if (n > 4) {
      return { ok: false, error: "n = " + n + " 超出教学上限 4：合法串数量是卡特兰数，增长很快。" };
    }
    return { ok: true, data: { n } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请输入 1~4 的整数。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function treeVisual(nodes, panel) {
  return { type: "tree", nodes, sidePanel: panel };
}

function parenVisual(s, balance, valid, mask) {
  const chars = s.split("");
  return {
    type: "stack-queue",
    containers: [
      {
        title: "枚举串 s（左端第 1 位）",
        kind: "stack",
        items: chars.map((ch, i) => ({
          value: ch,
          state: i === chars.length - 1 ? "active" : ch === "(" ? "done" : "swap",
        })),
        capacity: 8,
      },
      {
        title: "检查状态：余额 " + balance + "，mask=" + mask,
        kind: "queue",
        items: [
          { value: "余额 " + balance, state: balance < 0 ? "error" : balance === 0 ? "done" : "active" },
          { value: valid ? "合法" : "非法", state: valid ? "done" : "error" },
        ],
        capacity: 4,
      },
    ],
  };
}

/* ------------------------------ 代码 ------------------------------ */

const TRACE_PY = `def generate_parenthesis(n):
    result = []

    def dfs(left, right, prefix):
        if len(prefix) == 2 * n:
            result.append(prefix)
            return
        if left < n:
            dfs(left + 1, right, prefix + "(")
        if right < left:
            dfs(left, right + 1, prefix + ")")

    dfs(0, 0, "")
    return result`;

const TRACE_JS = `function generateParenthesis(n) {
  const result = [];
  function dfs(left, right, prefix) {
    if (prefix.length === 2 * n) {
      result.push(prefix);
      return;
    }
    if (left < n) dfs(left + 1, right, prefix + "(");
    if (right < left) dfs(left, right + 1, prefix + ")");
  }
  dfs(0, 0, "");
  return result;
}`;

const CONTRAST_PY = `def generate_bruteforce(n):
    result = []
    for mask in range(1 << (2 * n)):
        s = ""
        for i in range(2 * n):
            s += "(" if (mask >> i) & 1 else ")"
        balance = 0
        valid = True
        for ch in s:
            balance += 1 if ch == "(" else -1
            if balance < 0:
                valid = False
                break
        if valid and balance == 0:
            result.append(s)
    return result`;

const CONTRAST_JS = `function generateBruteforce(n) {
  const result = [];
  for (let mask = 0; mask < (1 << (2 * n)); mask += 1) {
    let s = "";
    for (let i = 0; i < 2 * n; i += 1) {
      s += (mask >> i) & 1 ? "(" : ")";
    }
    let balance = 0;
    let valid = true;
    for (const ch of s) {
      balance += ch === "(" ? 1 : -1;
      if (balance < 0) { valid = false; break; }
    }
    if (valid && balance === 0) result.push(s);
  }
  return result;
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

function catalan(n) {
  let value = 1;
  for (let i = 0; i < n; i += 1) value = (value * (2 * (2 * i + 1))) / (i + 2);
  return Math.round(value);
}

/* ------------------------------ trace：left/right ------------------------------ */

function traceGenerateSteps(data) {
  const n = data.n;
  const need = 2 * n;
  const expected = catalan(n);
  const steps = [];
  const nodes = [];
  const answers = [];
  let seq = 0;
  let visited = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= TRACE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addNode = (label, parentId, state, badge, edgeLabel) => {
    const id = "n" + seq;
    seq += 1;
    nodes.push({ id, label, parentId: parentId || null, side: "child", edgeLabel: edgeLabel || "", state, badge });
    return id;
  };

  const panel = (left, right, prefix) => [
    { title: "计数", items: ["left = " + left + "，right = " + right] },
    { title: "当前串", items: [prefix === "" ? "空串" : prefix] },
    { title: "已找到合法串", items: answers.length ? answers : ["（还没有）"] },
  ];

  const rootId = addNode("∅", null, "active", "(0,0)", "");
  push({
    title: "初始化：n = " + n + "，需要 " + n + " 个左括号与 " + n + " 个右括号",
    description:
      "目标长度是 2 × " + n + " = " + need + "；left 记录已用左括号数，right 记录已用右括号数，初始都是 0。合法串的总数是卡特兰数 C(" + n + ") = " + expected + "。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "def generate_parenthesis"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "result = []"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "function generateParenthesis"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "const result"), JS_TOTAL)],
    },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "left", value: "0", changed: true },
      { name: "right", value: "0", changed: true },
      { name: "目标长度", value: String(need), changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel(0, 0, "")),
    invariant: "不变量：任何时刻 right ≤ left，且两者都不超过 " + n + "。",
    annotation: "先放左括号，再考虑右括号",
  });

  const dfs = (left, right, prefix, parentId) => {
    if (steps.length >= TRACE_BUDGET - 4 || visited >= NODE_CAP) return;
    visited += 1;

    if (prefix.length === need) {
      addNode(prefix, parentId, "done", "合法", ")");
      answers.push(prefix);
      push({
        title: "完整串 " + answers.length + "：" + prefix,
        description:
          "长度达到 " + need + "，且 left = right = " + n + "，余额为 0，说明 " + prefix + " 是合法串；收下第 " + answers.length + " 个，目标是 " + expected + " 个。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if len(prefix) == 2 * n"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "result.append"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (prefix.length === 2 * n)"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "result.push"), JS_TOTAL)],
        },
        variables: [
          { name: "left", value: String(left), changed: true },
          { name: "right", value: String(right), changed: true },
          { name: "答案数", value: String(answers.length), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(left, right, prefix)),
        quizPrompt:
          answers.length === 1
            ? {
                question: "长度到 " + need + " 时，为什么 " + prefix + " 一定合法？",
                options: ["left = right = " + n + "，余额为 0", "只要长度对就合法", "因为最后一位是右括号"],
                answerIndex: 0,
                explanation: "right ≤ left 始终成立，长度满时两者都只能是 " + n + "，余额恰好为 0。",
              }
            : undefined,
        annotation: "第 " + answers.length + " 个合法串",
      });
      return;
    }

    const nodeId = addNode(prefix === "" ? "∅" : prefix, parentId, "active", "(" + left + "," + right + ")", prefix.slice(-1));
    for (const node of nodes) if (node.id !== nodeId && node.state === "active") node.state = "done";
    push({
      title: "节点 " + (prefix === "" ? "空串" : prefix) + "：left=" + left + "，right=" + right,
      description:
        "当前串 " + (prefix === "" ? "空串" : prefix) + "，已用左括号 " + left + " 个、右括号 " + right + " 个；还能加左括号 " + (n - left) + " 个，还能加右括号 " + (left - right) + " 个（受未闭合左括号数限制）。",
      codeLines: {
        py: [clampLine(lineOf(TRACE_PY, "def dfs"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "if len(prefix) == 2 * n"), PY_TOTAL)],
        js: [clampLine(lineOf(TRACE_JS, "function dfs"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "if (prefix.length === 2 * n)"), JS_TOTAL)],
      },
      variables: [
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true },
        { name: "未闭合", value: String(left - right), changed: true },
      ],
      visual: treeVisual(nodes.slice(), panel(left, right, prefix)),
      invariant: "不变量：已放右括号数不会超过左括号数，余额 left - right 不小于 0。",
      annotation: "余额 " + (left - right) + " 个左括号未闭合",
    });

    if (left < n) {
      dfs(left + 1, right, prefix + "(", nodeId);
    } else if (steps.length < TRACE_BUDGET - 4) {
      addNode("+左✗", nodeId, "error", "left=n", "(");
      push({
        title: "剪枝：left 已达 " + n + "，不能再加左括号",
        description:
          "left 已经等于 " + n + "，再加左括号会超过总数；此时串 " + prefix + " 还剩 " + (need - prefix.length) + " 个位置，只能全部用右括号填。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if left < n"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (left < n)"), JS_TOTAL)],
        },
        variables: [
          { name: "left", value: String(left), changed: true },
          { name: "原因", value: "左括号已用完", changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(left, right, prefix)),
        annotation: "红色：左括号上限",
      });
    }

    if (right < left) {
      dfs(left, right + 1, prefix + ")", nodeId);
    } else if (steps.length < TRACE_BUDGET - 4) {
      addNode("+右✗", nodeId, "error", "right=left", ")");
      push({
        title: "剪枝：right 不能超过 left",
        description:
          "right = " + right + " 已经等于 left = " + left + "，再加右括号就会出现前缀 " + prefix + ") 中右括号多于左括号，余额变成 -1，永远无法补救。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if right < left"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (right < left)"), JS_TOTAL)],
        },
        variables: [
          { name: "right", value: String(right), changed: true },
          { name: "left", value: String(left), changed: true },
          { name: "余额", value: String(left - right - 1), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(left, right, prefix)),
        why: "右括号只能与前面未配对的左括号配对；没有未配对的左括号时加右括号一定非法。",
        annotation: "红色：右括号超量",
      });
    }
  };

  dfs(0, 0, "", rootId);

  push({
    title: "完成：共 " + answers.length + " 个合法串",
    description:
      "结果 " + (answers.length ? answers.join("、") : "（空）") + "，共 " + answers.length + " 个，正好等于卡特兰数 C(" + n + ") = " + expected + "；访问节点 " + visited + " 个。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "dfs(0, 0, \"\")"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "return result"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "dfs(0, 0, \"\")"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "return result"), JS_TOTAL)],
    },
    variables: [
      { name: "合法串", value: String(answers.length), changed: true },
      { name: "卡特兰数", value: String(expected), changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel(n, n, "")),
  });

  const closers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "余额 left - right 始终不小于 0 且不超过 " + n + "，这正是“任意前缀左括号不少于右括号”的形式化表达；长度满时余额必为 0，所以不会生成非法串。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "if right < left"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "if (right < left)"), JS_TOTAL)] },
      variables: [{ name: "余额范围", value: "0 ~ " + n, changed: false }],
      visual: treeVisual(nodes.slice(), panel(n, n, "")),
      invariant: "0 ≤ left - right ≤ n。",
    }),
    (k) => ({
      title: "计数视角 " + (k + 1),
      description:
        "所有长度为 " + need + " 的括号串有 2^" + need + " = " + (1 << need) + " 个，其中合法的只有 " + expected + " 个；剪枝把非法分支在生成时就丢掉，而不是事后检查。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "if left < n"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "if (left < n)"), JS_TOTAL)] },
      variables: [
        { name: "全部串", value: String(1 << need), changed: false },
        { name: "合法串", value: String(expected), changed: false },
      ],
      visual: treeVisual(nodes.slice(), panel(n, n, "")),
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "递归树只在合法前缀上展开，节点数与第 4n 个卡特兰数同阶，时间指数级但远小于 2^" + need + " = " + (1 << need) + "；递归深度最多 " + need + " 层，空间 O(" + need + ")。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "result.append"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "result.push"), JS_TOTAL)] },
      variables: [{ name: "递归深度", value: String(need), changed: false }],
      visual: treeVisual(nodes.slice(), panel(n, n, "")),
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

/* ------------------------------ contrast：暴力枚举 ------------------------------ */

function contrastGenerateSteps(data) {
  const n = data.n;
  const len = 2 * n;
  const all = 1 << len;
  const steps = [];
  const found = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= SIDE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "对照：枚举全部 2^" + len + " = " + all + " 个括号串",
    description:
      "长度为 " + len + " 的括号串共 2^" + len + " = " + all + " 个；从 mask 0 数到 " + (all - 1) + "，再逐个检查余额是否全程非负且最终为 0。合法串只有卡特兰数 " + catalan(n) + " 个。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "def generate_bruteforce"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "for mask"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "function generateBruteforce"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "for (let mask"), JS_SIDE)],
    },
    variables: [
      { name: "全部串", value: String(all), changed: true },
      { name: "合法串", value: String(catalan(n)), changed: true },
    ],
    visual: parenVisual("", 0, true, 0),
    invariant: "不变量：mask 的每一位对应一位括号，0 为左、1 为右。",
  });

  for (let mask = 0; mask < all; mask += 1) {
    if (steps.length >= SIDE_BUDGET - 2) break;
    let s = "";
    for (let i = 0; i < len; i += 1) s += (mask >> i) & 1 ? "(" : ")";
    let balance = 0;
    let valid = true;
    for (const ch of s) {
      balance += ch === "(" ? 1 : -1;
      if (balance < 0) {
        valid = false;
        break;
      }
    }
    const isAnswer = valid && balance === 0;
    if (isAnswer) found.push(s);
    push({
      title: "mask " + mask + "：" + s + (isAnswer ? " ✓" : " ✗"),
      description:
        "二进制 " + mask.toString(2).padStart(len, "0") + " 展开为 " + s + "，检查余额最终为 " + balance + "；" + (isAnswer ? "余额全程非负且归零，是合法串" : "中途为负或最终非 0，被淘汰") + "。累计合法 " + found.length + " 个。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for ch in s"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "if valid and balance == 0"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (const ch of s)"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "if (valid && balance === 0)"), JS_SIDE)],
      },
      variables: [
        { name: "mask", value: String(mask), changed: true },
        { name: "最终余额", value: String(balance), changed: true },
        { name: "合法数", value: String(found.length), changed: true },
      ],
      visual: parenVisual(s, balance, isAnswer, mask),
      quizPrompt:
        mask === 1
          ? {
              question: "mask=1 展开为 " + s + "，它的余额最终是 " + balance + "，合法吗？",
              options: ["不合法：余额为负", "合法", "要看长度"],
              answerIndex: 0,
              explanation: "第一位就是右括号，余额立刻变负，前缀条件被破坏。",
            }
          : undefined,
    });
  }

  push({
    title: "对照结束：合法串 " + found.length + " 个",
    description:
      "暴力枚举检查了 " + all + " 个串，只留下 " + found.length + " 个：" + (found.length ? found.join("、") : "（无）") + "；大量时间花在中途余额就为负的串上。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "return result"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "return result"), JS_SIDE)],
    },
    variables: [
      { name: "检查总数", value: String(all), changed: true },
      { name: "合法数", value: String(found.length), changed: true },
    ],
    visual: parenVisual(found[found.length - 1] || "", 0, true, all - 1),
  });

  push({
    title: "差别：事后检查 vs 边生成边剪枝",
    description:
      "暴力版先生成全部 " + all + " 个串再检查；回溯版在加右括号前就判断 right < left，非法前缀根本不会出现。n = " + n + " 时前者检查 " + all + " 次，后者只走合法前缀。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "if balance < 0"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "if (balance < 0)"), JS_SIDE)],
    },
    variables: [{ name: "省下的分支", value: String(all - found.length), changed: false }],
    visual: parenVisual("", 0, true, 0),
  });

  const sideClosers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "合法性等价于两个条件：任意前缀余额非负，最终余额为 0。暴力版把两个条件都放在生成之后检查，回溯版把第一个条件变成加右括号前的判断。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "if balance < 0"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "if (balance < 0)"), JS_SIDE)],
      },
      variables: [{ name: "条件数", value: "2", changed: false }],
      visual: parenVisual("", 0, true, 0),
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "暴力版时间 O(" + all + " × " + len + ")，回溯版只枚举合法前缀，节点数远小于 " + all + "；n 越大差距越大，这正是剪枝的意义。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for mask"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (let mask"), JS_SIDE)],
      },
      variables: [{ name: "暴力上限", value: String(all), changed: false }],
      visual: parenVisual("", 0, true, 0),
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
  id: "lc0022",
  number: 22,
  order: 59,
  title: "括号生成",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["合法括号", "left/right 计数", "合法分支", "剪枝"],
  tags: ["回溯", "递归", "字符串"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0022",
  hrefHot: "problem.html?id=lc0022",
  dataFile: "hot100/data/lc0022.js",
  oneLiner: "右括号只有在还有未闭合左括号时才允许追加，计数就是剪枝条件。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你 n 对括号，请生成所有由 n 个左括号和 n 个右括号组成、且<b>合法配对</b>的字符串，顺序不限。</p><p>合法指：任意前缀中右括号都不多于左括号，并且最终两者数量相等。例如 n=2 时有 (()) 与 ()()；n=3 时有 5 个，数量正好是卡特兰数 C(3)=5。关键直觉：把括号串看成一条余额曲线，“(” 加一、“)” 减一，曲线任何时候不能低于 0，最后必须回到 0。</p>",
    examples: [
      {
        input: "3",
        output: "[\"((()))\",\"(()())\",\"(())()\",\"()(())\",\"()()()\"]",
        explanation: "5 个合法串，等于卡特兰数 C(3)=5；每个串余额曲线都不低于 0 且最终为 0。",
      },
      {
        input: "1",
        output: "[\"()\"]",
        explanation: "唯一合法串；先加左括号得到余额 1，再加右括号回到 0。",
      },
    ],
    constraints: [
      "1 ≤ n ≤ 4（教学演示上限）：合法串数量是卡特兰数，n=4 时已有 14 个，n=8 时超过 1400 个。",
      "结果必须左右括号数量相等：长度固定为 2n，少一个都不行。",
      "任意前缀右括号不多于左括号：这是合法性的核心，也是剪枝条件。",
      "答案顺序不限：先加左括号再尝试右括号的递归顺序只是约定。",
    ],
    terms: [
      "合法括号串：可以完整配对，且任何前缀都不“欠”右括号。",
      "余额：左括号数减右括号数，始终在 0~n 之间。",
      "卡特兰数：合法括号串的数量，第 n 项为 C(2n,n)/(n+1)。",
      "剪枝：right 已经等于 left 时不再尝试右括号。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>要求“生成全部合法串”，每个位置二选一但有约束，这是带回溯的枚举，需要记录已经用了多少左右括号。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>任何时刻 right ≤ left ≤ n；长度达到 2n 时三者同时取等，余额恰好为 0，所以长度满即合法。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>两个整数 left、right 加一个 prefix 字符串就够了；加左括号前判断 left &lt; n，加右括号前判断 right &lt; left。</p>",
  ],

  analogyHtml:
    "<p>生活类比：一群人排队进电梯，左括号是“进”，右括号是“出”。电梯里的人数是余额：进的人可以比出的多，但出来的人绝不能比进去的还多，否则就凭空多出人了。</p><ul><li>left = 已进去的人数。</li><li>right = 已出来的人数。</li><li>right &lt; left 才能出来。</li></ul><p>配合第 1 张交互图的“合法/非法分支”视角一起看，能清楚看到余额低于 0 的分支为什么必死。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：生成全部 2^(2n) 个串再检查</div><div class=\"compare-body\"><ul><li>n=3 要检查 64 个串，n=8 时超过 65000 个。</li><li>绝大多数串在中途余额就为负，白生成了。</li><li>检查和生成两遍循环，代码更长。</li></ul><div class=\"compare-highlight\">冗余来源：先造出非法串，再逐个淘汰。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 回溯：只走合法前缀</div><div class=\"compare-body\"><ul><li>加右括号前先判断 right &lt; left。</li><li>加左括号前判断 left &lt; n。</li><li>叶子数恰好是卡特兰数，没有浪费。</li></ul><div class=\"compare-highlight\">优化依据：把事后检查变成生成时的分支条件。</div></div></div>",

  insightHtml:
    "<p>核心思想：合法串的每个前缀都满足“左括号不少于右括号”。于是可以把生成过程看成一棵只在合法前缀上生长的树：节点是 (left, right, prefix)，两条可能的边分别是加 “(” 和加 “)”。</p><p>转移：若 left &lt; n，可以加左括号；若 right &lt; left，可以加右括号。终止：prefix 长度等于 2n 时收下。</p><p>为什么正确：任何合法串的每个前缀都合法，因此它一定在树中；树中每条完整路径都满足前缀条件且左右数量相等，因而合法。两边互相包含，结果不重不漏。</p>",

  proofHtml:
    "<p>初始化：left=right=0、prefix 为空，余额 0，条件成立。</p><p>保持：加左括号后 left 加一，余额加一，仍不超过 n；加右括号前要求 right &lt; left，加完后余额减一但不会小于 0。所以每个节点都对应合法前缀。</p><p>终止：长度到 2n 时，left 不可能小于 n（否则长度里右括号会超过左括号，与合法性矛盾），所以 left=right=n，余额为 0。每条合法串都由唯一的一串选择生成，故答案不重不漏，数量为卡特兰数。</p>",

  walkthroughHtml:
    "<ol><li>n=2，从 (0,0) 开始，余额 0。</li><li>加 “(”：left=1，余额 1。</li><li>再加 “(”：left=2，余额 2；此时不能再加左括号。</li><li>加 “)”：right=1，余额 1；再加 “)”，right=2，得到 (())。</li><li>回到 left=1 的节点，加 “)”：余额 0，得到 ()。</li><li>再加 “(”：left=2，余额 1；最后加 “)”，得到 ()()。</li><li>共 2 个答案，等于 C(2)=2；每个前缀的余额都不为负。</li></ol>",

  complexity: {
    time: "O(4^n / √n)，即第 n 个卡特兰数级别",
    space: "O(n)（递归深度） + O(答案总长)",
    best: "n=1 时只有 1 个答案",
    worst: "n 越大，卡特兰数增长越快",
    amortized: "每个合法串平均 O(n) 拼接",
    reason: "搜索树只包含合法前缀，节点数与卡特兰数同阶；每一步拼接字符串还要 O(n)。",
    prerequisites: ["回溯", "计数剪枝", "卡特兰数"],
    signals: ["合法括号", "left/right 计数", "剪枝"],
  },

  figures: [
    {
      id: "fig-22-counts",
      title: "left/right 计数与合法分支",
      instruction: "切换两个视角并点击热点：先看计数如何限制分支，再对比合法串与非法串的余额曲线。",
      caption: "以 n=2 为例：合法串只有 (()) 与 ()()。",
      svgModes: [
        {
          id: "mode-counts",
          label: "计数视角：两条规则",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="left right 计数规则">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">n = 2：left 最多 2，right 最多追平 left</text>
  <g data-hotspot="f1-left" tabindex="0" role="button">
    <rect x="50" y="72" width="310" height="90" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="205" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">规则 1：left &lt; n 才能加 “(”</text>
    <text x="205" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">left=0,1 可以；left=2 不可以</text>
    <text x="205" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">保证左括号不超过 2 个</text>
  </g>
  <g data-hotspot="f1-right" tabindex="0" role="button">
    <rect x="400" y="72" width="310" height="90" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="555" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">规则 2：right &lt; left 才能加 “)”</text>
    <text x="555" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">right 永远追不上 left</text>
    <text x="555" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">保证余额不为负</text>
  </g>
  <g data-hotspot="f1-prune" tabindex="0" role="button">
    <rect x="50" y="186" width="660" height="64" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="212" text-anchor="middle" font-size="13" fill="var(--text-primary)">非法分支示例：串 “())” 在第三位时 right=2 &gt; left=1</text>
    <text x="380" y="234" text-anchor="middle" font-size="11" fill="var(--text-secondary)">余额 -1，再多左括号也救不回来，直接剪掉</text>
  </g>
  <g data-hotspot="f1-leaf" tabindex="0" role="button">
    <rect x="50" y="270" width="660" height="46" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">长度到 4 且 right = left = 2：一定是合法串</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-left",
              title: "左括号规则",
              detail:
                "只有 left 小于 n 时才允许加左括号：n=2 时 left 为 0 或 1 都可以，等于 2 就必须停止；否则会生成超过 2 个左括号的串，长度和配对都不可能正确。",
            },
            {
              id: "f1-right",
              title: "右括号规则",
              detail:
                "只有 right 小于 left 时才允许加右括号：未闭合的左括号数量是 left 减 right，加一个右括号就消耗一个；没有未闭合左括号时加右括号会让余额变成负数。",
            },
            {
              id: "f1-prune",
              title: "非法分支",
              detail:
                "串 () 之后如果再加右括号得到 () )，第三位 right=2 大于 left=1，余额 -1；之后无论加什么都无法把前缀的负数补回来，因此整条分支剪掉。",
            },
            {
              id: "f1-leaf",
              title: "叶子一定合法",
              detail:
                "长度达到 2n 时，left 不可能小于 n，否则右括号数会超过左括号数与合法性矛盾；所以左右都等于 n，余额为 0，叶子天然合法，不需要再检查。",
            },
          ],
        },
        {
          id: "mode-balance",
          label: "余额曲线：合法 vs 非法",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="余额曲线">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">“（”加一，“）”减一：曲线不能低于 0，最后要回到 0</text>
  <line x1="80" y1="250" x2="700" y2="250" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="f1-legal" tabindex="0" role="button">
    <polyline points="100,250 200,190 300,190 400,250" fill="none" stroke="var(--algo-done-border)" stroke-width="3"/>
    <circle cx="100" cy="250" r="5" fill="var(--algo-done-border)"/>
    <circle cx="200" cy="190" r="5" fill="var(--algo-done-border)"/>
    <circle cx="300" cy="190" r="5" fill="var(--algo-done-border)"/>
    <circle cx="400" cy="250" r="5" fill="var(--algo-done-border)"/>
    <text x="250" y="170" text-anchor="middle" font-size="12" fill="var(--algo-done-border)">合法 (())：0→1→2→1→0</text>
  </g>
  <g data-hotspot="f1-illegal" tabindex="0" role="button">
    <polyline points="440,250 520,190 600,250 680,310" fill="none" stroke="var(--algo-error-border)" stroke-width="3" stroke-dasharray="6 4"/>
    <circle cx="440" cy="250" r="5" fill="var(--algo-error-border)"/>
    <circle cx="520" cy="190" r="5" fill="var(--algo-error-border)"/>
    <circle cx="600" cy="250" r="5" fill="var(--algo-error-border)"/>
    <circle cx="680" cy="310" r="5" fill="var(--algo-error-border)"/>
    <text x="560" y="170" text-anchor="middle" font-size="12" fill="var(--algo-error-border)">非法 ())：0→1→0→-1</text>
  </g>
  <g data-hotspot="f1-zero" tabindex="0" role="button">
    <rect x="80" y="288" width="620" height="40" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="390" y="313" text-anchor="middle" font-size="12" fill="var(--text-primary)">纵轴 0 是红线：低于它说明右括号超量，永远不可能补齐</text>
  </g>
  <g data-hotspot="f1-end" tabindex="0" role="button">
    <rect x="420" y="72" width="290" height="60" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="565" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">终点的余额必须为 0</text>
    <text x="565" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">否则左右数量不相等</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-legal",
              title: "合法曲线",
              detail:
                "(()) 的余额依次是 0、1、2、1、0：全程不低于 0，最终回到 0；这说明两个条件同时满足，是合法串的标准形状，也像一座对称的小山。",
            },
            {
              id: "f1-illegal",
              title: "非法曲线",
              detail:
                "()) 的余额依次是 0、1、0、-1：第三步跌到 0 以下，说明右括号比左括号多了；之后再补左括号也只能让曲线回升，无法消除前缀已经非法的历史。",
            },
            {
              id: "f1-zero",
              title: "0 是红线",
              detail:
                "余额低于 0 意味着某个前缀右括号多于左括号，无论后面加什么都无法改变这个前缀，因此整条分支必须剪掉，而不是等结束时再判断。",
            },
            {
              id: "f1-end",
              title: "终点归零",
              detail:
                "长度固定为 2n 时，最终余额为 0 等价于左右括号各 n 个；若只保证前缀非负但终点不为 0，说明右括号还没用完，串不完整。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "只看长度：2n 就收",
              afterLabel: "还要余额非负且归零",
              sliderLabel: "拖动滑杆对比放宽条件与真正合法条件",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"只看长度\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">只看长度：())) 也会被收下</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">4 个字符，但不是合法括号串</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合法条件\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">余额全程非负且终点为 0</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">(()) 与 ()() 才合法</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-22-brute-prune",
      title: "2^(2n) 暴力 vs 合法前缀",
      instruction: "切换视角并点击热点：看暴力枚举要检查多少串，而回溯只走合法前缀。",
      caption: "n=3：暴力 64 个串，合法只有 5 个。",
      svgModes: [
        {
          id: "mode-brute",
          label: "暴力：64 个里挑 5 个",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力枚举规模">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">n = 3：长度 6，全部串 2^6 = 64 个</text>
  <g data-hotspot="f2-all" tabindex="0" role="button">
    <rect x="50" y="72" width="660" height="56" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="105" text-anchor="middle" font-size="14" fill="var(--text-primary)">64 个候选串，从 (((((( 到 )))))) </text>
  </g>
  <g data-hotspot="f2-valid" tabindex="0" role="button">
    <rect x="50" y="148" width="330" height="76" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="215" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">合法：5 个</text>
    <text x="215" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">((())) (()()) (())()</text>
    <text x="215" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">()(()) ()()()</text>
  </g>
  <g data-hotspot="f2-waste" tabindex="0" role="button">
    <rect x="400" y="148" width="310" height="76" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="555" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">被淘汰：59 个</text>
    <text x="555" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">中途余额为负或最终非 0</text>
    <text x="555" y="216" text-anchor="middle" font-size="11" fill="var(--text-secondary)">全部先造出来再检查</text>
  </g>
  <g data-hotspot="f2-check" tabindex="0" role="button">
    <rect x="50" y="252" width="660" height="64" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个串都要扫一遍余额：64 × 6 ≈ 384 次字符判断</text>
    <text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">而真正有用的只有 5 个</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-all",
              title: "全部候选",
              detail:
                "长度 6 的括号串共有 2^6=64 个，从全左到全右；暴力法把它们一个一个造出来，绝大多数在第一位或第二位就已经不合法了。",
            },
            {
              id: "f2-valid",
              title: "合法结果",
              detail:
                "真正合法的只有 5 个：((()))、(()())、(())()、()(())、()()()，数量等于卡特兰数 C(3)=5；它们只是 64 个中的一小部分，比例不到百分之十，其余 59 个都是无效串。",
            },
            {
              id: "f2-waste",
              title: "被淘汰的 59 个",
              detail:
                "其余 59 个串要么中途余额为负、要么最终不为 0；暴力法先完整生成再检查，这 59 个的生成时间完全是浪费。",
            },
            {
              id: "f2-check",
              title: "检查成本",
              detail:
                "每个串最多扫 6 个字符，64 个串约 384 次判断；n 增大时 2^(2n) 增长极快，n=8 时就是 65536 个串，靠事后检查无法承受，必须在生成时剪枝。",
            },
          ],
        },
        {
          id: "mode-prune",
          label: "回溯：只走合法前缀",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="回溯树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">n = 3 的回溯树：灰色分支不会生长</text>
  <g data-hotspot="f2-root" tabindex="0" role="button">
    <circle cx="380" cy="80" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="85" text-anchor="middle" font-size="12" fill="var(--text-primary)">(0,0)</text>
  </g>
  <g data-hotspot="f2-left-edge" tabindex="0" role="button">
    <line x1="360" y1="100" x2="290" y2="150" stroke="var(--algo-ptr-a)" stroke-width="2"/>
    <text x="300" y="130" font-size="11" fill="var(--algo-ptr-a)">“(”</text>
    <circle cx="270" cy="168" r="20" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="270" y="173" text-anchor="middle" font-size="11" fill="var(--text-primary)">(1,0)</text>
  </g>
  <g data-hotspot="f2-right-edge" tabindex="0" role="button">
    <line x1="400" y1="100" x2="470" y2="150" stroke="var(--algo-ptr-b)" stroke-width="2"/>
    <text x="452" y="130" font-size="11" fill="var(--algo-ptr-b)">“)”</text>
    <circle cx="490" cy="168" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="490" y="173" text-anchor="middle" font-size="11" fill="var(--text-secondary)">✗</text>
  </g>
  <g data-hotspot="f2-count" tabindex="0" role="button">
    <rect x="60" y="240" width="640" height="76" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">合法前缀节点数与卡特兰数同阶</text>
    <text x="380" y="290" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右分支只在 right &lt; left 时存在：根节点 right=0，直接没有右孩子</text>
    <text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">非法前缀从不进入树，省掉 59 个无效串</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-root",
              title: "根 (0,0)",
              detail:
                "根节点左右括号都是 0，余额 0；它只能长出左括号分支，因为 right 不小于 left，右括号分支在根上就被规则挡住。",
            },
            {
              id: "f2-left-edge",
              title: "“（”分支",
              detail:
                "加左括号后变成 (1,0)，余额 1；只要 left 小于 3 就继续允许左括号，所以树会沿着左分支一直长到 (3,0) 再开始加右括号。",
            },
            {
              id: "f2-right-edge",
              title: "“）”分支被剪",
              detail:
                "根节点的右括号分支标着叉号：right=0 不小于 left=0，加了就会变成余额 -1；这条边在回溯树里根本不存在，正是它省掉了暴力法的大量无效串。",
            },
            {
              id: "f2-count",
              title: "节点数对比",
              detail:
                "回溯树只包含合法前缀，n=3 时远少于 64 个完整串；每个节点都对应一个合法前缀，叶子只有 5 个，与卡特兰数一致，剪枝发生在生成时而非检查时。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "暴力：先造 64 个串",
              afterLabel: "回溯：只长合法前缀",
              sliderLabel: "拖动滑杆对比两种搜索空间",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力空间\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">64 个完整串逐个检查</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只有 5 个合法，其余 59 个白造</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"回溯空间\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">只扩展合法前缀</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">非法分支在加右括号前就被挡住</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "valid", label: "合法前缀" },
        { name: "pruned", label: "被剪分支" },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-parens",
      title: "主解法 trace：left/right 剪枝树",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用决策树逐帧演示括号回溯：只有 left&lt;n 才加左括号，只有 right&lt;left 才加右括号，非法分支标红。与对照场景的暴力枚举相比，它从源头避免非法前缀，并在第一个合法串和左括号上限处提出预测问题。",
      presets: [
        { label: "常规：n=3", value: "3", explanation: "5 个合法串，剪枝与答案都完整可见。" },
        { label: "边界：n=1", value: "1", explanation: "只有 ()，树最小，用来检查根节点的右分支被剪。" },
        { label: "反直觉：n=4", value: "4", explanation: "14 个合法串，树更深，帧数更多但受上限保护。" },
      ],
      inputHint: {
        hint: "输入格式：一个整数 n（1~4）。",
        placeholder: "例如: 3",
        example: "3",
        limits: "只接受 1~4 的整数；空串、非整数、0、超过 4、超长文本都会返回温和错误。",
      },
      parseInput: parseLc0022Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "结果容器。",
          "4": "left/right 是已用数量，prefix 是当前串。",
          "5": "长度满了就是合法串。",
          "6": "收下答案。",
          "8": "左括号还有配额。",
          "9": "加左括号。",
          "10": "右括号不能超过左括号。",
          "11": "加右括号。",
        },
        js: {
          "2": "结果数组。",
          "3": "递归函数。",
          "4": "终止条件。",
          "5": "收答案。",
          "7": "左括号配额。",
          "8": "右括号条件。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：0 ≤ right ≤ left ≤ n，余额 left - right 始终非负。",
      quizPromptCount: 2,
      ariaLabel: "括号生成动画舞台：决策树节点显示 left/right，红色节点为被剪分支。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：2^(2n) 暴力枚举",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "该场景用栈容器演示暴力枚举：mask 从 0 数到 2^(2n)-1，展开成括号串后逐个字符检查余额。它与 trace 的剪枝树形成对照，直观说明“先造出非法串再淘汰”有多浪费，以及 stack-queue 如何表现余额检查。",
      presets: [
        { label: "常规：n=3", value: "3", explanation: "64 个串全部检查，只有 5 个合法。" },
        { label: "边界：n=1", value: "1", explanation: "4 个串，2 个合法？实际只有 () 1 个合法。" },
        { label: "反直觉：n=4", value: "4", explanation: "256 个串，帧数达到上限，只展示前面一部分。" },
      ],
      inputHint: {
        hint: "输入格式：一个整数 n（1~4）。",
        placeholder: "例如: 3",
        example: "3",
        limits: "只接受 1~4 的整数；非法输入返回温和错误。",
      },
      parseInput: parseLc0022Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "结果。",
          "3": "遍历全部 mask。",
          "4": "按位展开成串。",
          "5": "逐位生成括号。",
          "8": "余额检查。",
          "11": "中途为负立即淘汰。",
          "13": "两个条件都满足才收。",
        },
        js: {
          "2": "结果。",
          "3": "全部 mask。",
          "4": "当前串。",
          "5": "展开每一位。",
          "8": "余额。",
          "11": "负数即淘汰。",
          "12": "收合法串。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：合法串 ⇔ 任意前缀余额非负且最终余额为 0。",
      quizPromptCount: 1,
      ariaLabel: "暴力括号枚举动画舞台：栈容器显示当前串，状态容器显示余额与合法性。",
    },
  ],

  pitfalls: [
    {
      title: "只在最后检查左右数量相等",
      badHtml: "<p>错误做法：长度满时只判断 left == right，不管中间是否出现过负数。</p>",
      goodHtml: "<p>正确做法：加右括号时就要求 right &lt; left。</p>",
      badCode: "if len(prefix) == 2*n and left == right:\n    result.append(prefix)",
      goodCode: "if right < left:\n    dfs(left, right + 1, prefix + \")\")",
      why: "()) ( 这种串最终左右相等，但中间余额为负，不合法；必须在生成时保证前缀条件。",
    },
    {
      title: "右括号条件写成 right < n",
      badHtml: "<p>错误做法：<code>if right &lt; n</code> 就加右括号。</p>",
      goodHtml: "<p>正确做法：<code>if right &lt; left</code>。</p>",
      badCode: "if right < n:\n    dfs(left, right + 1, prefix + \")\")",
      goodCode: "if right < left:\n    dfs(left, right + 1, prefix + \")\")",
      why: "right 小于 n 只保证总数没超，却不保证有可配对的左括号；根节点就会生成右括号开头。",
    },
    {
      title: "把长度条件写成 prefix.length == n",
      badHtml: "<p>错误做法：长度等于 n 就收答案。</p>",
      goodHtml: "<p>正确做法：长度等于 2n。</p>",
      badCode: "if len(prefix) == n:\n    result.append(prefix)",
      goodCode: "if len(prefix) == 2 * n:\n    result.append(prefix)",
      why: "每个合法串有 n 个左括号和 n 个右括号，总长度是 2n；少一半会收下一堆非法前缀。",
    },
  ],

  interview: [
    {
      question: "合法括号串的数量为什么是卡特兰数？",
      answer:
        "长度 2n 的括号串总数为 C(2n,n)，其中合法比例为 1/(n+1)，所以合法数为 C(2n,n)/(n+1)=C(n)，即第 n 个卡特兰数。也可以用反射法：非法串与“从 1 开始计数”的串一一对应。",
      followUp: "如何用公式直接算出第 n 个卡特兰数？",
    },
    {
      question: "如何判断一个括号串是否合法？",
      answer:
        "扫一遍，余额加一减一，任何时刻为负即非法，最后余额必须为 0。时间 O(n)、空间 O(1)。如果只有一种括号，这就是全部条件；多种括号则需要栈。",
      followUp: "如果有 ()[]{} 三种括号，为什么要用栈？",
    },
    {
      question: "如何按字典序输出并只取第 k 个？",
      answer:
        "在树上按 “(” 先 “)” 后 的顺序遍历，每个子树能产生的合法串数可以用卡特兰数计算；用 k 与子树大小比较，决定进入哪一支，时间 O(n)。",
      followUp: "子树大小如何快速计算？",
    },
  ],

  quiz: [
    {
      question: "加右括号的条件是？",
      options: ["right < left", "right < n", "left < n"],
      answerIndex: 0,
      explanation: "必须还有未闭合的左括号，即 right 小于 left。",
    },
    {
      question: "n=3 时合法串的数量是？",
      options: ["5", "6", "8"],
      answerIndex: 0,
      explanation: "第 3 个卡特兰数是 5。",
    },
    {
      question: "长度达到 2n 时，为什么一定是合法串？",
      options: ["left = right = n 且余额为 0", "因为长度是偶数", "因为最后一位是右括号"],
      answerIndex: 0,
      explanation: "过程中余额非负，长度满时左右都达到 n，余额必为 0。",
    },
    {
      question: "暴力枚举的全部串数量是？",
      options: ["2^(2n)", "2^n", "n!"],
      answerIndex: 0,
      explanation: "每个位置两种括号，共 2n 个位置。",
    },
  ],

  relatedProblems: [
    { id: "lc0017", reason: "同为定长路径回溯：电话号码每层字母数不同，括号每位二选一但有计数约束。" },
    { id: "lc0039", reason: "都用剪枝控制搜索树：组合总和剪 remain，括号剪 left/right。" },
    { id: "lc0078", reason: "子集是每个元素二选一，括号是每个位置二选一，可对比两棵决策树的分支规则。" },
  ],
  relatedTopicIds: ["14-backtracking"],
};

export default PROBLEM_DATA;
