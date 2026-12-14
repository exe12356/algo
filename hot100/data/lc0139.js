/* ==========================================================================
   lc0139.js — LeetCode Hot 100 内容模块（单词拆分）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：前缀可达 dp；contrast：记忆化 DFS + 字典集合
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0139Input(raw) {
  try {
    let s = null;
    let words = null;
    if (Array.isArray(raw)) {
      if (raw.length < 2) {
        return { ok: false, error: "数组输入至少需要 2 个元素：[字符串, 单词...] 或 [字符串, [单词...]]" };
      }
      s = String(raw[0]);
      if (Array.isArray(raw[1])) words = raw[1].map((w) => String(w));
      else words = raw.slice(1).map((w) => String(w));
    } else if (raw && typeof raw === "object") {
      s = raw.s !== undefined ? String(raw.s) : raw.string !== undefined ? String(raw.string) : null;
      const w = raw.wordDict !== undefined ? raw.wordDict : raw.words;
      if (Array.isArray(w)) words = w.map((x) => String(x));
      else if (typeof w === "string") words = w.split(/[,，\s]+/).filter((t) => t !== "");
    } else {
      const text = String(raw === null || raw === undefined ? "" : raw).trim();
      if (!text) {
        return { ok: false, error: "请输入 “字符串|单词1,单词2”，例如：leetcode|leet,code" };
      }
      if (text.length > 240) {
        return { ok: false, error: "输入过长：字符串最多 20 个字符，词典最多 8 个单词。" };
      }
      const parts = text.split("|");
      if (parts.length !== 2) {
        return { ok: false, error: "格式错误：请用 | 分隔字符串与词典，例如：leetcode|leet,code" };
      }
      s = parts[0].trim().replace(/^["'[]+|["'\]]+$/g, "");
      const wordText = parts[1].trim().replace(/^[[]+/, "").replace(/[]]+$/, "");
      words = wordText
        .split(/[,，\s]+/)
        .filter((t) => t !== "")
        .map((t) => t.replace(/^["']+|["']+$/g, ""));
    }

    if (typeof s !== "string" || s === "") {
      return { ok: false, error: "字符串 s 不能为空，例如：leetcode|leet,code" };
    }
    if (s.length > 20) {
      return { ok: false, error: "为便于动画演示，字符串 s 最多 20 个字符。" };
    }
    if (!/^[a-z]+$/.test(s)) {
      return { ok: false, error: "字符串 s 只能包含小写英文字母 a~z。" };
    }
    if (!Array.isArray(words) || words.length === 0) {
      return { ok: false, error: "词典至少需要 1 个单词，例如：leetcode|leet,code" };
    }
    if (words.length > 8) {
      return { ok: false, error: "为便于动画演示，词典最多 8 个单词。" };
    }
    const clean = [];
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) {
        return { ok: false, error: `单词 “${w}” 非法：只能包含小写英文字母。` };
      }
      if (w.length > 10) {
        return { ok: false, error: `单词 “${w}” 太长：每个单词最多 10 个字符。` };
      }
      if (!clean.includes(w)) clean.push(w);
    }
    return { ok: true, data: { s, words: clean } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请用 “字符串|单词1,单词2” 格式，例如：leetcode|leet,code" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def word_break(s, word_dict):",
  "    words = set(word_dict)",
  "    n = len(s)",
  "    dp = [False] * (n + 1)",
  "    dp[0] = True",
  "    for i in range(1, n + 1):",
  "        for j in range(i):",
  "            if dp[j] and s[j:i] in words:",
  "                dp[i] = True",
  "                break",
  "    return dp[n]",
].join("\n");

const JS_TRACE = [
  "function wordBreak(s, wordDict) {",
  "  const words = new Set(wordDict);",
  "  const n = s.length;",
  "  const dp = new Array(n + 1).fill(false);",
  "  dp[0] = true;",
  "  for (let i = 1; i <= n; i += 1) {",
  "    for (let j = 0; j < i; j += 1) {",
  "      if (dp[j] && words.has(s.slice(j, i))) {",
  "        dp[i] = true;",
  "        break;",
  "      }",
  "    }",
  "  }",
  "  return dp[n];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def can_break(s, words, pos, memo):",
  "    if pos == len(s):",
  "        return True",
  "    if pos in memo:",
  "        return memo[pos]",
  "    for w in words:",
  "        if s.startswith(w, pos):",
  "            if can_break(s, words, pos + len(w), memo):",
  "                memo[pos] = True",
  "                return True",
  "    memo[pos] = False",
  "    return False",
].join("\n");

const JS_CONTRAST = [
  "function canBreak(s, words, pos, memo = new Map()) {",
  "  if (pos === s.length) return true;",
  "  if (memo.has(pos)) return memo.get(pos);",
  "  for (const w of words) {",
  "    if (!s.startsWith(w, pos)) continue;",
  "    if (canBreak(s, words, pos + w.length, memo)) {",
  "      memo.set(pos, true);",
  "      return true;",
  "    }",
  "  }",
  "  memo.set(pos, false);",
  "  return false;",
  "}",
].join("\n");

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(s, words, dp, i, j) {
  const n = s.length;
  return {
    type: "array",
    items: dp.map((ok, k) => ({
      value: ok ? "T" : "F",
      label: String(k),
      state: k === i ? "active" : k === j ? "swap" : ok ? "done" : "idle",
    })),
    pointers:
      i >= 0
        ? [{ index: Math.min(i, n), name: "i", color: "a" }].concat(
            j >= 0 ? [{ index: Math.min(j, n), name: "j", color: "b" }] : []
          )
        : [],
    auxRows: [
      { title: "字符", items: ["#", ...s.split("")] },
      { title: "词典", items: words },
      { title: "区间", items: [i >= 0 && j >= 0 ? `s[${j}:${i}]="${s.slice(j, i)}"` : "-"] },
    ],
  };
}

function memoVisual(s, words, memo, pos, probing) {
  const entries = [...memo.entries()].sort((a, b) => a[0] - b[0]);
  return {
    type: "hash-map",
    buckets: entries.map(([k, v]) => ({
      key: `i=${k}`,
      items: [{ key: `i=${k}`, value: v ? "可拆分" : "不可", state: k === pos ? "active" : "done" }],
      state: k === pos ? "active" : "done",
    })),
    probePath: words.map((w) => ({
      key: w,
      label: w,
      state: probing && s.startsWith(w, pos) ? "active" : "idle",
    })),
    hotKey: probing || "",
    sidePanel: [
      { title: "字符串", items: [s] },
      { title: "当前位置", items: [`i=${pos}`] },
      { title: "memo 条目", items: entries.length ? entries.map(([k, v]) => `${k}:${v}`) : ["空"] },
    ],
    capacity: Math.max(4, s.length + 1),
  };
}

/* ------------------------------ trace：前缀可达 dp ------------------------------ */

function traceSteps(data) {
  const s = data.s;
  const words = data.words;
  const dict = new Set(words);
  const n = s.length;
  const dp = new Array(n + 1).fill(false);
  dp[0] = true;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：dp[0] = true",
    description: `s="${s}"，词典 {${words.join(", ")}}；dp[0]=true 表示空前缀永远可拆分，其余 ${n} 个位置先标记为 false。`,
    codeLines: { py: [lineOf(PY_T, "dp = [False]")], js: [lineOf(JS_T, "new Array(n + 1)")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "dp[0]", value: "true", changed: true },
    ],
    visual: traceVisual(s, words, dp, -1, -1),
  });

  let quizDone = false;
  for (let i = 1; i <= n; i += 1) {
    push({
      title: `i=${i}：检查前 ${i} 个字符`,
      description: `目标判断 dp[${i}]（前缀 "${s.slice(0, i)}" 能否拆分）；枚举切分点 j 从 0 到 ${i - 1}，只要有一个 dp[j]=true 且 s[${i - 1}] 结尾的单词在词典中即可。`,
      codeLines: { py: [lineOf(PY_T, "for i in range")], js: [lineOf(JS_T, "for (let i = 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dp[i]", value: String(dp[i]), changed: false },
      ],
      visual: traceVisual(s, words, dp, i, -1),
    });

    let matched = false;
    for (let j = 0; j < i; j += 1) {
      const sub = s.slice(j, i);
      if (!dp[j]) {
        push({
          title: `j=${j}：dp[${j}] = false，跳过`,
          description: `切分点 j=${j} 的前缀 "${s.slice(0, j)}" 本身不可拆分，所以即使 s[${j}:${i}]="${sub}" 在词典里，也无法拼成完整前缀，直接跳过。`,
          codeLines: { py: [lineOf(PY_T, "if dp[j]")], js: [lineOf(JS_T, "if (dp[j]")] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "dp[j]", value: "false", changed: false },
          ],
          visual: traceVisual(s, words, dp, i, j),
        });
        continue;
      }
      if (dict.has(sub)) {
        dp[i] = true;
        const frame = {
          title: `j=${j}：dp[${j}]=true 且 "${sub}" 在词典，dp[${i}]=true`,
          description: `前缀 "${s.slice(0, j)}" 可拆分，余下 "${sub}" 恰好是一个单词，所以 dp[${i}] 置为 true 并 break；不需要再检查更小的 j。`,
          codeLines: { py: [lineOf(PY_T, "dp[i] = True")], js: [lineOf(JS_T, "dp[i] = true")] },
          variables: [
            { name: "j", value: String(j), changed: true },
            { name: "子串", value: sub, changed: true },
            { name: "dp[i]", value: "true", changed: true },
          ],
          visual: traceVisual(s, words, dp, i, j),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `i=${i}、j=${j} 时，为什么可以直接把 dp[${i}] 设为 true？`,
            options: [
              `dp[${j}]=true 且 "${sub}" 是词典里的单词`,
              `"${sub}" 的长度等于 ${i}`,
              `dp[${j}] 是最后一个 false`,
            ],
            answerIndex: 0,
            explanation: `前 j 个字符已经能拆分，剩下 ${sub} 又是一个完整单词，拼接起来就是前缀 ${i} 的合法拆分。`,
          };
          quizDone = true;
        }
        push(frame);
        matched = true;
        break;
      }
      push({
        title: `j=${j}："${sub}" 不在词典`,
        description: `dp[${j}]=true，但子串 s[${j}:${i}]="${sub}" 不是词典中的单词，这条切分不成立，继续尝试下一个 j。`,
        codeLines: { py: [lineOf(PY_T, "s[j:i] in words")], js: [lineOf(JS_T, "words.has")] },
        variables: [
          { name: "j", value: String(j), changed: true },
          { name: "子串", value: sub, changed: true },
        ],
        visual: traceVisual(s, words, dp, i, j),
      });
    }

    push({
      title: `i=${i} 结束：dp[${i}] = ${dp[i]}`,
      description: matched
        ? `dp[${i}] 已被某个切分点置为 true，后续位置可以直接利用它，无需再回头检查这个前缀。`
        : `所有 j 都试过仍没有合法切分，dp[${i}] 保持 false，表示前缀 "${s.slice(0, i)}" 无法由词典拼出。`,
      codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
      variables: [{ name: `dp[${i}]`, value: String(dp[i]), changed: true }],
      visual: traceVisual(s, words, dp, i, -1),
    });
  }

  push({
    title: `结束：返回 dp[${n}] = ${dp[n]}`,
    description: dp[n]
      ? `dp[${n}]=true，整个字符串可拆分；dp 数组为 [${dp.map((v) => (v ? "T" : "F")).join(", ")}]。`
      : `dp[${n}]=false，整个字符串不可拆分；dp 数组为 [${dp.map((v) => (v ? "T" : "F")).join(", ")}]。`,
    codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
    variables: [
      { name: "答案", value: String(dp[n]), changed: true },
      { name: "dp", value: dp.map((v) => (v ? "T" : "F")).join(""), changed: false },
    ],
    visual: traceVisual(s, words, dp, n, -1),
  });

  const closers = [
    {
      title: "为什么 dp[0] 必须是 true",
      description: `dp[0]=true 是唯一已知事实：空串不需要任何单词就能拼出。若把它设成 false，任何从下标 0 开始的单词都无法被选中，例如 i=4、j=0 的 "leet" 也会被跳过。`,
      py: "dp[0] = True",
      js: "dp[0] = true",
    },
    {
      title: "为什么找到就可以 break",
      description: `dp[${n}] 只关心“是否存在”一种拆分，不关心方案数；一旦某个 j 让 dp[i]=true，再试其他 j 也不会改变布尔值，提前结束能省掉后续比较。`,
      py: "break",
      js: "break",
    },
    {
      title: "不变量",
      description: `外层进行到 i 时，dp[0..i-1] 都已经确定；每个 dp[k] 恰好表示前缀长度为 k 的字符串能否被词典拼出，后续计算只读不改，所以不会出现依赖未完成状态的情况。`,
      py: "for j in range(i)",
      js: "for (let j = 0",
    },
    {
      title: "复杂度",
      description: `两层循环共 ${(n * (n + 1)) / 2} 对 (i, j)，每对做一次最长 ${n} 的子串比较，时间 O(n² × 子串比较)；dp 数组占 ${n + 1} 格，空间 O(n)。`,
      py: "return dp[n]",
      js: "return dp[n]",
    },
    {
      title: "边界：单字符",
      description: `s="${s}" 长度为 1 时只有 i=1、j=0 一对：dp[0]=true 且 s[0:1] 若在词典中，dp[1] 立即为 true；否则保持 false，整个循环只执行 1 次。`,
      py: "s[j:i] in words",
      js: "words.has(s.slice(j, i))",
    },
    {
      title: "重复单词的处理",
      description: `词典中的重复单词先被去重，例如 ["a","a"] 只保留 1 个 "a"；Set 只关心成员是否存在，去重不改变任何 dp 值，却能让辅助面板更干净。`,
      py: "words = set(word_dict)",
      js: "new Set(wordDict)",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "已确认前缀", value: String(n), changed: false }],
      visual: traceVisual(s, words, dp, n, -1),
    });
  }
  let k = 0;
  while (steps.length < 15) {
    push({
      title: `逐项复核：dp[${k}] = ${dp[k]}`,
      description: `下标 ${k} 的 dp 值为 ${dp[k]}，对应前缀 "${s.slice(0, k)}"；短输入的主循环帧数较少，用逐项复核补足，读到的仍是真实状态。`,
      codeLines: { py: [lineOf(PY_T, "return dp[n]")], js: [lineOf(JS_T, "return dp[n]")] },
      variables: [{ name: `dp[${k}]`, value: String(dp[k]), changed: true }],
      visual: traceVisual(s, words, dp, Math.min(k, n), -1),
    });
    k = (k + 1) % (n + 1);
  }

  return steps;
}

/* ------------------------------ contrast：记忆化 DFS ------------------------------ */

function contrastSteps(data) {
  const s = data.s;
  const words = data.words;
  const n = s.length;
  const memo = new Map();
  const steps = [];
  let calls = 0;
  let quizDone = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `从 can(0) 开始，n=${n}`,
    description: `目标是从位置 0 出发，每次选一个词典单词向后跳，看能否正好跳到 n=${n}；朴素递归会重复访问同一位置，memo 把结果缓存下来。`,
    codeLines: { py: [lineOf(PY_C, "def can_break")], js: [lineOf(JS_C, "function canBreak")] },
    variables: [{ name: "n", value: String(n), changed: true }],
    visual: memoVisual(s, words, memo, 0, ""),
  });

  const visit = (pos) => {
    calls += 1;
    if (pos === n) {
      push({
        title: `can(${pos})：已到结尾，返回 true`,
        description: `pos=${pos} 恰好等于 n=${n}，说明前面选的单词刚好覆盖整个字符串，这是一条成功路径，直接返回 true。`,
        codeLines: { py: [lineOf(PY_C, "return True")], js: [lineOf(JS_C, "return true")] },
        variables: [
          { name: "pos", value: String(pos), changed: true },
          { name: "返回", value: "true", changed: true },
        ],
        visual: memoVisual(s, words, memo, pos, ""),
      });
      return true;
    }
    if (memo.has(pos)) {
      push({
        title: `can(${pos}) 命中 memo = ${memo.get(pos)}`,
        description: `位置 ${pos} 之前算过，缓存值是 ${memo.get(pos)}；同一位置的后续最优完全一样，直接返回，跳过整棵重复子树。`,
        codeLines: { py: [lineOf(PY_C, "if pos in memo")], js: [lineOf(JS_C, "if (memo.has(pos))")] },
        variables: [
          { name: "pos", value: String(pos), changed: true },
          { name: "memo", value: String(memo.get(pos)), changed: false },
        ],
        visual: memoVisual(s, words, memo, pos, ""),
      });
      return memo.get(pos);
    }

    push({
      title: `can(${pos})：展开剩余 "${s.slice(pos)}"`,
      description: `pos=${pos} 没有缓存，需要逐一尝试 ${words.length} 个单词：只有 s.startsWith(w, ${pos}) 的单词才可能成为下一步。`,
      codeLines: { py: [lineOf(PY_C, "for w in words")], js: [lineOf(JS_C, "for (const w of words)")] },
      variables: [
        { name: "pos", value: String(pos), changed: true },
        { name: "调用", value: String(calls), changed: true },
      ],
      visual: memoVisual(s, words, memo, pos, ""),
    });

    for (const w of words) {
      if (!s.startsWith(w, pos)) {
        push({
          title: `w="${w}" 不以位置 ${pos} 开头，跳过`,
          description: `位置 ${pos} 的剩余字符串是 "${s.slice(pos)}"，而 "${w}" 不是它的前缀，选它无法覆盖当前位置，直接跳过，不做递归。`,
          codeLines: { py: [lineOf(PY_C, "if s.startswith")], js: [lineOf(JS_C, "if (!s.startsWith")] },
          variables: [
            { name: "pos", value: String(pos), changed: false },
            { name: "w", value: w, changed: true },
          ],
          visual: memoVisual(s, words, memo, pos, w),
        });
        continue;
      }
      push({
        title: `w="${w}" 匹配：尝试 can(${pos + w.length})`,
        description: `"${w}" 是位置 ${pos} 的前缀，长度 ${w.length}，所以下一步检查位置 ${pos + w.length}；如果那条路径成功，当前位置也成功。`,
        codeLines: { py: [lineOf(PY_C, "can_break(s, words, pos + len(w)")], js: [lineOf(JS_C, "canBreak(s, words, pos + w.length")] },
        variables: [
          { name: "pos", value: String(pos), changed: false },
          { name: "下一位置", value: String(pos + w.length), changed: true },
        ],
        visual: memoVisual(s, words, memo, pos, w),
      });
      if (visit(pos + w.length)) {
        memo.set(pos, true);
        const frame = {
          title: `memo[${pos}] = true`,
          description: `从位置 ${pos} 走 "${w}" 之后能到达结尾，所以位置 ${pos} 可拆分，写入 memo[${pos}]=true 并逐层返回。`,
          codeLines: { py: [lineOf(PY_C, "memo[pos] = True")], js: [lineOf(JS_C, "memo.set(pos, true)")] },
          variables: [
            { name: "pos", value: String(pos), changed: true },
            { name: "memo", value: "true", changed: true },
          ],
          visual: memoVisual(s, words, memo, pos, w),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `can(${pos}) 在 "${w}" 分支成功后，memo[${pos}] 应写什么？`,
            options: ["true", "false", `${w.length}`],
            answerIndex: 0,
            explanation: `从 ${pos} 出发存在一条到达 ${n} 的路径，所以位置 ${pos} 是可拆分的，缓存为 true。`,
          };
          quizDone = true;
        }
        push(frame);
        return true;
      }
    }

    memo.set(pos, false);
    push({
      title: `memo[${pos}] = false`,
      description: `所有以位置 ${pos} 开头的单词都试过，没有一条能到达结尾，因此位置 ${pos} 不可拆分，缓存 false 供其他路径复用。`,
      codeLines: { py: [lineOf(PY_C, "memo[pos] = False")], js: [lineOf(JS_C, "memo.set(pos, false)")] },
      variables: [
        { name: "pos", value: String(pos), changed: true },
        { name: "memo", value: "false", changed: true },
      ],
      visual: memoVisual(s, words, memo, pos, ""),
    });
    return false;
  };

  const answer = visit(0);

  push({
    title: `结束：can(0) = ${answer}`,
    description: `共调用 ${calls} 次，memo 中有 ${memo.size} 条记录；${answer ? "存在合法拆分，返回 true。" : "不存在合法拆分，返回 false。"}`,
    codeLines: { py: [lineOf(PY_C, "return False")], js: [lineOf(JS_C, "return false")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "调用", value: String(calls), changed: true },
    ],
    visual: memoVisual(s, words, memo, 0, ""),
  });

  const padNotes = [
    {
      title: "memo 的意义",
      description: `同一个位置 ${n > 0 ? 1 : 0} 可能被不同单词路径多次到达；第一次算完后缓存，后续直接返回，最坏把指数级搜索压成 O(n × 单词数 × 匹配代价)。`,
    },
    {
      title: "为什么从后往前也可以",
      description: "本题也可以定义 can(i) 为“后缀 i..n-1 能否拆分”，从 n 往 0 递推；方向只影响下标含义，不影响答案。",
    },
    {
      title: "与 dp 的关系",
      description: `dp 版本按前缀长度从小到大填表，本场景按位置递归并缓存；两者状态都是 ${n + 1} 个位置，只是访问顺序不同。`,
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_C, "return False")], js: [lineOf(JS_C, "return false")] },
      variables: [{ name: "memo 条数", value: String(memo.size), changed: false }],
      visual: memoVisual(s, words, memo, 0, ""),
    });
  }
  let idx = 0;
  while (steps.length < 8) {
    push({
      title: `补充核对：位置 ${idx}`,
      description: `位置 ${idx} 的缓存值为 ${memo.has(idx) ? memo.get(idx) : "未访问"}；短输入时递归树很小，用真实缓存值补足帧数。`,
      codeLines: { py: [lineOf(PY_C, "return False")], js: [lineOf(JS_C, "return false")] },
      variables: [{ name: `memo[${idx}]`, value: String(memo.has(idx) ? memo.get(idx) : "未访问"), changed: true }],
      visual: memoVisual(s, words, memo, idx, ""),
    });
    idx = (idx + 1) % (n + 1);
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="单词拆分 dp 切分">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "leetcode"，dp[i] 表示前 i 个字符能否拆分</text>
  <g data-hotspot="hs-dp4">
    <rect x="70" y="70" width="120" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="130" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[4] = true</text>
    <text x="130" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">"leet" 在词典</text>
  </g>
  <g data-hotspot="hs-dp8">
    <rect x="570" y="70" width="120" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="630" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[8] = true</text>
    <text x="630" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">"code" 接上</text>
  </g>
  <g data-hotspot="hs-split">
    <rect x="70" y="150" width="620" height="58" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="174" text-anchor="middle" font-size="13" fill="var(--text-primary)">切分箭头：dp[4] ── "code" ──▶ dp[8]</text>
    <text x="380" y="194" text-anchor="middle" font-size="11" fill="var(--text-secondary)">le e t | c o d e：两段都必须是词典单词</text>
  </g>
  <g data-hotspot="hs-scan">
    <rect x="70" y="232" width="620" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">i=8 时 j 从 0 扫到 7：只有 j=4 同时满足 dp[j] 与词典命中</text>
    <text x="380" y="273" text-anchor="middle" font-size="11" fill="var(--text-secondary)">j=0..3 的 dp 为 false，j=5..7 的子串不在词典</text>
  </g>
  <g data-hotspot="hs-answer">
    <rect x="70" y="306" width="620" height="26" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-primary)">返回 dp[8] = true：leetcode = leet + code</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="词典集合查找">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">把词典放进 Set：每次只问“这个子串在不在”</text>
  <g data-hotspot="hs-set">
    <rect x="60" y="70" width="290" height="120" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="205" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">Set {"leet", "code"}</text>
    <text x="205" y="122" text-anchor="middle" font-size="11" fill="var(--text-secondary)">成员判断平均 O(1)</text>
    <text x="205" y="148" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不关心单词顺序</text>
    <text x="205" y="172" text-anchor="middle" font-size="11" fill="var(--text-secondary)">重复单词自动去重</text>
  </g>
  <g data-hotspot="hs-sub">
    <rect x="400" y="70" width="300" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="550" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">子串 s[4:8] = "code"</text>
    <text x="550" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">j=4、i=8 切片</text>
  </g>
  <g data-hotspot="hs-hit">
    <rect x="400" y="150" width="300" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="550" y="173" text-anchor="middle" font-size="13" fill="var(--text-primary)">"code" ∈ Set → 命中</text>
    <text x="550" y="192" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[8] 置 true 并 break</text>
  </g>
  <g data-hotspot="hs-miss">
    <rect x="60" y="222" width="640" height="52" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="245" text-anchor="middle" font-size="13" fill="var(--text-primary)">反例："codex" ∉ Set，即使 dp[4]=true 也不能让 dp[9] 变 true</text>
    <text x="380" y="263" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先看 dp[j]，再看子串，两个条件缺一不可</text>
  </g>
  <g data-hotspot="hs-cost">
    <rect x="60" y="292" width="640" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-primary)">切片本身要 O(len)，所以整体是 O(n² × len)，Set 只省掉线性查找</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="记忆化搜索树">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">can(pos)：同一位置只展开一次</text>
  <g data-hotspot="hs-root">
    <rect x="310" y="66" width="140" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="89" text-anchor="middle" font-size="12" fill="var(--text-primary)">can(0)</text>
  </g>
  <g data-hotspot="hs-child">
    <rect x="220" y="130" width="130" height="32" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="285" y="150" text-anchor="middle" font-size="11" fill="var(--text-primary)">can(4) -"leet"</text>
    <rect x="410" y="130" width="130" height="32" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="475" y="150" text-anchor="middle" font-size="11" fill="var(--text-primary)">can(4) -"code"</text>
  </g>
  <g data-hotspot="hs-base">
    <rect x="280" y="196" width="200" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="218" text-anchor="middle" font-size="12" fill="var(--text-primary)">can(8) = true（到达结尾）</text>
  </g>
  <g data-hotspot="hs-write">
    <rect x="120" y="256" width="520" height="42" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="281" text-anchor="middle" font-size="12" fill="var(--text-primary)">回溯写缓存：memo[4]=true，memo[0]=true</text>
  </g>
  <g data-hotspot="hs-fail">
    <rect x="120" y="310" width="520" height="24" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="327" text-anchor="middle" font-size="11" fill="var(--text-primary)">全部单词失败时写 memo[pos]=false，别的路径也不会再展开</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="边界与反例">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">三种输入：常规、单字符、看似可拆却失败</text>
  <g data-hotspot="hs-normal">
    <rect x="50" y="70" width="210" height="72" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="155" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">leetcode | leet,code</text>
    <text x="155" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[8]=true，答案 true</text>
  </g>
  <g data-hotspot="hs-single">
    <rect x="275" y="70" width="210" height="72" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">a | a</text>
    <text x="380" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最短输入，dp[1]=true</text>
  </g>
  <g data-hotspot="hs-trap">
    <rect x="500" y="70" width="210" height="72" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="605" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">catsandog</text>
    <text x="605" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">前缀可达但结尾 og 失败</text>
  </g>
  <g data-hotspot="hs-prefix">
    <rect x="50" y="170" width="660" height="56" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="193" text-anchor="middle" font-size="13" fill="var(--text-primary)">catsandog：dp[3]=true（cat）、dp[7]=true（catsand），但 dp[9]=false</text>
    <text x="380" y="212" text-anchor="middle" font-size="11" fill="var(--text-secondary)">前缀可达 ≠ 整体可达，答案只由 dp[n] 决定</text>
  </g>
  <g data-hotspot="hs-nomatch">
    <rect x="50" y="250" width="660" height="44" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="277" text-anchor="middle" font-size="12" fill="var(--text-primary)">最后一个字符 "g" 不是任何单词的开头，所以结尾永远接不上</text>
  </g>
  <g data-hotspot="hs-empty">
    <rect x="50" y="308" width="660" height="26" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="326" text-anchor="middle" font-size="11" fill="var(--text-primary)">本页把空串当作非法输入：动画需要至少 1 个字符才能展示切分</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0139",
  number: 139,
  title: "单词拆分",
  difficulty: "中等",
  categoryId: "dp",
  order: 86,
  oneLiner: "dp[i] 表示前 i 个字符能否拆分，枚举切分点 j，只要 dp[j] 且 s[j:i] 是单词就成立。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定字符串 s 和一个词典 wordDict，判断能否把 s 切成若干段，使每一段都恰好是词典里的单词。单词可以重复使用，切分顺序必须保持原字符串从左到右的顺序，不需要用光词典里的所有单词。</p><p>例如 s=\"leetcode\"、词典 [\"leet\",\"code\"]，切成 leet + code 两段即可，返回 true；s=\"catsandog\"、词典 [\"cats\",\"dog\",\"sand\",\"and\"] 虽然前缀 catsand 能拆，但结尾 og 不是单词，返回 false。核心问题是：每个前缀是否可达，以及从哪个切分点转移过来。</p>",
    examples: [
      {
        input: "s = \"leetcode\", wordDict = [\"leet\", \"code\"]",
        output: "true",
        explanation: "leetcode = leet + code；dp[4] 由 leet 得到，dp[8] 再由 code 得到。",
      },
      {
        input: "s = \"applepenapple\", wordDict = [\"apple\", \"pen\"]",
        output: "true",
        explanation: "apple + pen + apple，同一个单词 apple 可以重复使用，dp 只记录可达性不记录次数。",
      },
      {
        input: "s = \"catsandog\", wordDict = [\"cats\", \"dog\", \"sand\", \"and\"]",
        output: "false",
        explanation: "catsand 可达（cat 不在词典，但 cats + and），然而剩下的 og 无法匹配，dp[9] 最终是 false。",
      },
    ],
    constraints: [
      "1 <= s.length <= 300：字符串不长，O(n²) 枚举切分点并配合集合查找足够。",
      "1 <= wordDict.length <= 1000：词典可能很大，必须用 Set 把成员判断降到平均 O(1)。",
      "1 <= wordDict[i].length <= 20：单词有长度上限，切片比较的最坏代价可控。",
      "s 与 wordDict[i] 只含小写英文字母：不需要处理空格或大小写，切片下标就是字符下标。",
      "词典中的单词互不相同（本题按常见约定）：即便重复，Set 也会自动去重，不影响结果。",
    ],
    terms: [
      "前缀：s[0:i]，长度为 i。",
      "dp[i]：前缀 s[0:i] 能否被词典拼出，布尔值。",
      "切分点 j：把前缀 i 分成 s[0:j] 与 s[j:i] 两部分。",
      "转移：dp[i] = 存在 j，使 dp[j] 为真且 s[j:i] 在词典中。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问“能不能拆”而不是“怎么拆”，是典型的可行性 DP；只要前缀可达性，不需要记录具体方案。",
    "第 2 层 · 不变量（invariant）：算到 i 时，dp[0..i-1] 都已确定；任何合法拆分在 i 处的最后一段一定是某个 s[j:i]，所以只需检查所有 j。",
    "第 3 层 · 结构（structure）：布尔 dp 数组 + 词典 Set；外层 i、内层 j，命中即 break；若追求更快，可以只枚举词典中的单词长度而不是全部 j。",
  ],

  analogyHtml:
    "<p>生活类比：你在读一封没有空格的电报，手边有一本词典。你从左往右读，每读到一个位置就想：“前面的内容我已经确认能读懂，剩下这一段是否恰好是一个词？”如果前面某个位置已经读懂，并且它到当前位置的片段在词典里，那么当前位置也读懂了。你不需要记住具体是怎么分的，只需要记住每个位置“读懂 / 没读懂”两种状态。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有切分</div><div class=\"compare-body\"><ul><li>从位置 0 递归，每次尝试所有单词，能匹配就跳过去，直到结尾或失败。</li><li>时间指数级：catsand 这样的前缀会被不同路径反复展开。</li><li>同一位置的最优结论完全一样，重复计算纯属浪费。</li></ul><div class=\"compare-highlight\">冗余来源：相同位置被多条切分路径重复访问。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前缀 dp 或记忆化</div><div class=\"compare-body\"><ul><li>dp[i]=存在 j 使 dp[j] 且 s[j:i] 在词典，时间 O(n² × 长度)。</li><li>空间 O(n)；词典 Set 额外 O(单词总长度)。</li><li>记忆化搜索与 dp 是同一个状态表的两种访问顺序。</li></ul><div class=\"compare-highlight\">优化依据：每个前缀位置只需要一个布尔结论。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i] 表示前缀 s[0:i] 能否被拆成若干词典单词，dp[0]=true。</p><p>转移：dp[i] = OR over 0≤j&lt;i of (dp[j] AND s[j:i] ∈ wordDict)。</p><p>为什么正确：任何拆出前缀 i 的方案，最后一段一定是 s[j:i]（某个 j），且前 j 个字符必须已经可拆；反过来，若 dp[j] 为真且 s[j:i] 是单词，把两段拼起来就是 i 的合法方案。对所有 j 取“或”，既不遗漏也不重复。</p>",

  proofHtml:
    "<p>初始化：dp[0]=true，因为空串不需要任何单词；其余为 false。</p><p>保持：假设 dp[0..i-1] 已经正确。若 dp[i] 被置为 true，说明存在 j：dp[j] 为真且 s[j:i] 是单词，由归纳假设 j 的拆分合法，再拼上 s[j:i]，i 也可拆。若 dp[i] 为 false，则对所有 j，要么 dp[j] 为假，要么 s[j:i] 不是单词，任何方案的最后一段都无法落脚，所以 i 不可拆。</p><p>终止：循环结束时 dp[n] 就是整个字符串的结论，直接返回即可。</p>",

  walkthroughHtml:
    "<ol><li>s=\"leetcode\"，词典 {leet, code}，dp=[T,F,F,F,F,F,F,F,F]。</li><li>i=1：j=0，子串 \"l\" 不在词典，dp[1]=F。</li><li>i=2：j=0 子串 \"le\" 不在，j=1 的 dp[1]=F 跳过，dp[2]=F。</li><li>i=3：j=0 \"lee\" 不在，j=1、j=2 的 dp 都是 F，dp[3]=F。</li><li>i=4：j=0，dp[0]=T 且 \"leet\" ∈ 词典，dp[4]=T 并 break。</li><li>i=5..7：j=0 的子串都不在词典，j=1..3 为 F，j=4 但 \"c\"、\"co\"、\"cod\" 不是单词，dp[5..7]=F。</li><li>i=8：j=0 \"leetcode\" 不在；j=4 时 dp[4]=T 且 \"code\" ∈ 词典，dp[8]=T。</li><li>返回 dp[8]=T，对应 leet + code。</li></ol>",

  complexity: {
    time: "O(n² × L)，L 为切片比较长度",
    space: "O(n + 词典总字符数)",
    best: "O(n)：词典只有一个长度相同的单词时，每个 i 只命中一次。",
    worst: "O(n² × L)：每个 i 都枚举全部 j，并且切片比较到很晚才失败。",
    amortized: "Set 查询平均 O(1)，但切片 s[j:i] 的创建仍是 O(L)。",
    reason: "两层循环共 n(n+1)/2 对 (i,j)，每对构造并查找长度最多 n 的子串；空间来自长度 n+1 的 dp、Set 中的词典，以及记忆化版本的 memo 表。",
    prerequisites: ["一维布尔 DP", "字符串切片", "哈希集合"],
    signals: ["能否拆分", "词典匹配", "前缀可达", "单词可重复使用"],
  },

  figures: [
    {
      id: "fig-prefix-split",
      title: "前缀可达与切分点",
      instruction: "切换“dp 切分 / 词典 Set”两个视角，点击热点查看 dp[4]、dp[8] 的来源与两个必要条件。",
      caption: "最后一段 s[j:i] 命中词典，且 dp[j] 已经可达，dp[i] 才成立。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-dp",
          label: "dp：i=8 的切分点",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-dp4",
              title: "dp[4] = true",
              detail: "dp[4] 表示前缀 \"leet\" 可拆；它由 i=4、j=0、dp[0]=true 且 \"leet\" 命中词典得到，是整个答案的关键中转站。如果 dp[4] 为假，后面的 code 再合法也无法接上，所以这个位置必须为真。",
            },
            {
              id: "hs-dp8",
              title: "dp[8] = true",
              detail: "dp[8] 是最终答案；它只在 j=4 时满足两个条件，因为 dp[4] 为 true 且 s[4:8]=\"code\" 在词典中。其余 j 要么前缀不可拆，要么子串不是单词，所以都不会让 dp[8] 成立。",
            },
            {
              id: "hs-split",
              title: "切分箭头",
              detail: "箭头表示“前 4 个字符的拆法 + code”拼成前 8 个字符；注意箭头不是单词顺序，而是前缀长度的转移，方向永远从小到大。",
            },
            {
              id: "hs-scan",
              title: "j 的枚举",
              detail: "i=8 时 j 从 0 到 7 共 8 个候选：j=0 到 3 的 dp 为 false 被跳过，j=5 到 7 的子串也都不是单词，最终只有 j=4 同时满足两个条件。这个枚举顺序保证不会漏掉任何切分点。",
            },
            {
              id: "hs-answer",
              title: "返回 dp[8]",
              detail: "题目只问整体能否拆分，所以返回 dp[n] 即可；如果需要输出具体方案，还要额外记录每个 i 选中的 j，再从 n 倒推。",
            },
          ],
          beforeAfter: {
            beforeLabel: "暴力：递归所有切分",
            afterLabel: "dp：前缀只判断一次",
            sliderLabel: "拖动滑杆对比暴力与 dp",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力切分\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">暴力：从 0 递归，每个单词都试一遍</text><rect x=\"70\" y=\"90\" width=\"620\" height=\"44\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"117\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">catsandog：cats → and → 卡住；dog 又不能接上 og</text><rect x=\"70\" y=\"154\" width=\"620\" height=\"44\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\"/><text x=\"380\" y=\"181\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">同一位置 4 被不同路径反复展开，重复计算</text><rect x=\"70\" y=\"218\" width=\"620\" height=\"44\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"380\" y=\"245\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">最坏分支数随长度指数增长，n=20 就已经很慢</text><text x=\"380\" y=\"300\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">缺少“位置结论只算一次”的缓存</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"dp\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">dp：位置 i 只由更小的 j 推出</text><rect x=\"60\" y=\"96\" width=\"140\" height=\"48\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"130\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">dp[0]=T</text><rect x=\"240\" y=\"96\" width=\"140\" height=\"48\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"310\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">dp[4]=T</text><rect x=\"420\" y=\"96\" width=\"140\" height=\"48\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"490\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">dp[8]=T</text><rect x=\"60\" y=\"190\" width=\"620\" height=\"48\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"380\" y=\"219\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">每个 i 都向左看所有 j：共 36 对，而不是指数条路径</text><text x=\"380\" y=\"286\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">n=8 时只有 9 个位置、36 次比较</text></svg>",
          },
        },
        {
          id: "mode-set",
          label: "词典 Set",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-set",
              title: "Set {leet, code}",
              detail: "词典被放进哈希集合，成员判断平均 O(1)；集合不保存顺序，也不关心同一个单词出现几次，正好符合“能否匹配”的需求。",
            },
            {
              id: "hs-sub",
              title: "子串 s[4:8]",
              detail: "在 j=4、i=8 时切片得到 \"code\"；切片本身会复制 4 个字符，这一步的代价是 O(长度)，Set 只能省掉之后的线性查找。若词典很大，切片开销仍然存在，可以用 Trie 从前缀匹配来避免。",
            },
            {
              id: "hs-hit",
              title: "命中",
              detail: "\"code\" 在集合中，并且 dp[4] 已经为 true，两个条件同时满足，dp[8] 才被置为 true；少任何一个都不行。反过来说，只要有一个 j 满足，就可以立刻 break，不必继续检查。",
            },
            {
              id: "hs-miss",
              title: "未命中",
              detail: "若子串是 \"codex\"，即使 dp[4] 为 true 也不能让 dp[9] 成立；这说明“前缀可达”只是必要条件，最后一段必须完整命中词典。两个条件分别检查，顺序可以互换，但都不能省略。",
            },
            {
              id: "hs-cost",
              title: "真实代价",
              detail: "整体是 O(n² × 切片长度)：n=8 时约 36 次切片，每次最多 8 个字符；若改为只枚举词典中出现的单词长度，可以把大量无效切片直接跳过，实际运行会更快。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-memo-boundary",
      title: "记忆化搜索与边界",
      instruction: "切换“记忆化树 / 边界对比”两个视角，点击热点查看缓存写入时机与三类输入的差别。",
      caption: "同一位置只展开一次；答案只由 dp[n] 或 can(0) 决定。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-memo",
          label: "记忆化：can(0)",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-root",
              title: "can(0)",
              detail: "从位置 0 开始，含义是“从 0 到结尾能否用单词拼出”；它与 dp[n] 等价，只是按位置递归而不是按前缀长度填表。",
            },
            {
              id: "hs-child",
              title: "两个 can(4)",
              detail: "左分支来自单词 leet，右分支来自 code；两者都到达位置 4，但第一次算完后 memo[4] 已有结论，第二次直接命中缓存，不再展开。这正是记忆化把指数搜索压成多项式的原因。",
            },
            {
              id: "hs-base",
              title: "can(8) = true",
              detail: "位置 8 等于字符串长度，说明恰好覆盖完整字符串，这是递归的唯一成功基例；没有越界，也不需要再选单词。",
            },
            {
              id: "hs-write",
              title: "回溯写缓存",
              detail: "子问题成功后，当前位置写入 true：memo[4]=true，再由它推出 memo[0]=true；写入发生在返回途中，所以叫回溯写入。写入之后，任何再次到达该位置的路径都能直接复用结论。",
            },
            {
              id: "hs-fail",
              title: "失败也缓存",
              detail: "如果位置 p 的所有单词都失败，就写 memo[p]=false；其他路径再来 p 时直接返回 false，避免重复展开整棵失败子树。成功和失败都缓存，才能保证每个位置最多被完整处理一次。",
            },
          ],
        },
        {
          id: "mode-boundary",
          label: "边界与反例",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-normal",
              title: "常规输入",
              detail: "leetcode 与 {leet, code}：dp[8]=true，路径唯一；动画里 i=8、j=4 的成功帧就是这一步。常规用例用来确认两个条件都写对，也方便对照 dp 数组的每一位。",
            },
            {
              id: "hs-single",
              title: "单字符",
              detail: "a | a：n=1，只有 i=1、j=0 一对，dp[0]=true 且 \"a\" 命中，dp[1]=true；这是最短的合法输入，用来检查循环边界有没有写成 i 从 0 开始或者漏掉最后一个位置。",
            },
            {
              id: "hs-trap",
              title: "看似可拆",
              detail: "catsandog：dp[3] 与 dp[7] 都为 true，但结尾 og 接不上任何单词，所以 dp[9]=false；只看部分前缀就返回会误判，必须等到整个表填完再读最后一位。",
            },
            {
              id: "hs-prefix",
              title: "前缀可达 ≠ 整体可达",
              detail: "dp 记录的是每个前缀，而不是整个串；最后答案必须取 dp[n]，不能看到某个中间 true 就提前返回。这个反例专门提醒：局部可达与整体可达是两件事，答案只由最后一个位置决定。",
            },
            {
              id: "hs-nomatch",
              title: "结尾判据",
              detail: "最后一个字符 g 不是任何单词的开头，所以不存在以 n 结尾的匹配；这类反例能有效检验代码有没有漏掉最后的判断。",
            },
            {
              id: "hs-empty",
              title: "空串规则",
              detail: "数学上空串可以拆成 0 个单词，但本页把空串视为非法输入：动画至少需要 1 个字符，parseInput 会返回 ok:false 并给出提示。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-dp",
      title: "主解法：前缀可达 dp",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示单词拆分主解法：dp[0]=true，外层前缀长度 i，内层切分点 j，只要 dp[j] 为真且 s[j:i] 是词典单词，就把 dp[i] 置真并 break。每帧显示 dp 行、i/j 指针、当前子串与词典，最后返回 dp[n]。与对照场景相比，本场景自底向上填满整张表。",
      presets: [
        { label: "常规：leetcode", value: "leetcode|leet,code", explanation: "dp[4] 由 leet 得到，dp[8] 再由 code 得到，返回 true。" },
        { label: "边界：单字符 a", value: "a|a", explanation: "最短输入：i=1、j=0 一次命中，dp[1]=true。" },
        { label: "反直觉：catsandog", value: "catsandog|cats,dog,sand,and", explanation: "前缀 catsand 可达，但结尾 og 无法切分，最终 false。" },
      ],
      inputHint: {
        hint: "输入 “字符串|单词1,单词2”，字符串只含小写字母，例如：leetcode|leet,code",
        placeholder: "例如：leetcode|leet,code",
        example: "leetcode|leet,code",
        limits: "字符串 1~20 个字符，词典 1~8 个单词（每个最多 10 字符）；也支持数组 [s, words]；空串、非法字符、超长输入返回 ok:false。",
      },
      parseInput: parseLc0139Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "词典转集合，成员判断更快。",
          3: "n 为字符串长度。",
          4: "dp 长度 n+1，覆盖空前缀到全长。",
          5: "空前缀永远可拆。",
          6: "按前缀长度从小到大推进。",
          7: "枚举切分点 j。",
          8: "两个条件：前缀可达且子串是单词。",
          9: "命中即标记。",
          10: "无需再试其他 j。",
          11: "返回整体结论。",
        },
        js: {
          2: "Set 化词典。",
          3: "长度。",
          4: "布尔数组初始化为 false。",
          5: "基例。",
          6: "外层 i。",
          7: "内层 j。",
          8: "dp[j] 与词典命中同时成立。",
          9: "置 true。",
          10: "提前结束内层。",
          14: "返回 dp[n]。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：外层进行到 i 时，dp[0..i-1] 已确定；dp[k] 恰表示前缀长度 k 能否被词典拼出。",
      quizPromptCount: 1,
      ariaLabel: "单词拆分动画舞台：dp 可达行、i/j 指针、当前子串与词典辅助行。",
    },
    {
      id: "scene-contrast-memo",
      title: "对照：记忆化 DFS + 字典集合",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "把 can(pos) 的递归画在哈希面板上：memo 以位置为键，值是可拆分与否；每帧展示当前位置、正在尝试的单词与缓存条目。命中缓存时整棵子树被剪掉，最后 can(0) 给出答案。与 trace 相比，本场景是自顶向下的访问顺序，但状态集合完全相同。",
      presets: [
        { label: "常规：leetcode", value: "leetcode|leet,code", explanation: "can(0)→can(4)→can(8)，成功路径很短。" },
        { label: "边界：单字符 a", value: "a|a", explanation: "最短递归：can(0)→can(1) 基例，返回 true。" },
        { label: "反直觉：catsandog", value: "catsandog|cats,dog,sand,and", explanation: "多个位置被写入 false，最终 can(0)=false。" },
      ],
      inputHint: {
        hint: "与主场景相同的 “字符串|单词1,单词2” 格式。",
        placeholder: "例如：catsandog|cats,dog,sand,and",
        example: "catsandog|cats,dog,sand,and",
        limits: "字符串 1~20 个字符，词典 1~8 个单词；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0139Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          1: "pos 为当前位置，memo 缓存结论。",
          2: "到达结尾即成功。",
          3: "返回 true。",
          4: "查缓存。",
          5: "直接复用。",
          6: "尝试每个单词。",
          7: "必须是当前位置的前缀。",
          8: "递归检查剩余部分。",
          9: "成功后写 true。",
          10: "立即返回。",
          11: "全部失败写 false。",
          12: "返回失败。",
        },
        js: {
          1: "默认参数创建 memo。",
          2: "基例。",
          3: "缓存命中。",
          4: "单词循环。",
          5: "前缀不匹配就跳过。",
          6: "递归。",
          7: "写 true。",
          8: "返回。",
          11: "写 false。",
          12: "返回。",
          13: "结束。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：memo[pos] 一旦写入，就是“从 pos 到结尾能否拆分”的最终结论，后续访问直接复用。",
      quizPromptCount: 1,
      ariaLabel: "单词拆分记忆化舞台：memo 哈希桶、当前位置、探测单词与字典面板。",
    },
  ],

  pitfalls: [
    {
      title: "只检查单词，不检查 dp[j]",
      badHtml: "<p>错误做法：只要 s[j:i] 在词典就把 dp[i] 置真。</p>",
      goodHtml: "<p>正确做法：dp[j] 与词典命中必须同时成立。</p>",
      badCode: "if (words.has(s.slice(j, i))) dp[i] = true;",
      goodCode: "if (dp[j] && words.has(s.slice(j, i))) dp[i] = true;",
      why: "前缀 j 本身若不可拆，后面的单词再合法也拼不出完整前缀；例如 catsandog 中 \"dog\" 是单词，但位置 7 的前缀不可拆，dp[9] 不能因此为真。",
    },
    {
      title: "把 dp[i] 初始化为 true",
      badHtml: "<p>错误做法：dp 全部初始化为 true，只负责“找反例”。</p>",
      goodHtml: "<p>正确做法：dp[0]=true，其余 false。</p>",
      badCode: "const dp = new Array(n + 1).fill(true);",
      goodCode: "const dp = new Array(n + 1).fill(false);\ndp[0] = true;",
      why: "可行性 DP 必须从“只有空前缀已知”出发；若全为 true，任何未验证的位置都会被当成可达，答案恒为 true。",
    },
    {
      title: "命中后不 break 或提前返回",
      badHtml: "<p>错误做法：看到中间某个 dp 为 true 就返回 true。</p>",
      goodHtml: "<p>正确做法：填完整张表，最后返回 dp[n]。</p>",
      badCode: "if (dp[i]) return true;",
      goodCode: "return dp[n];",
      why: "中间前缀可达不代表整体可达；catsandog 的 dp[7] 为 true，但 dp[9] 才是答案，提前返回会误判。",
    },
  ],

  interview: [
    {
      question: "如何从 dp 还原一种具体切分？",
      answer: "记录 choice[i]=j（使 dp[i] 成立的那个切分点），填完后从 n 开始：取 j=choice[i]，记录 s[j:i]，再令 i=j，直到 0；得到的就是一组单词序列。",
      followUp: "如果要求字典序最小的切分方案，choice 该怎么选？",
    },
    {
      question: "为什么可以用记忆化搜索替代 dp？",
      answer: "两者的状态都是“位置 pos”，转移都是尝试单词并递归；记忆化把每个位置的结果缓存，访问顺序不同但状态图相同，时间与空间同阶。",
      followUp: "递归深度最大是多少？有没有爆栈风险？",
    },
    {
      question: "如何把内层 j 的 O(n) 枚举再优化？",
      answer: "只枚举词典中单词的长度：对每个长度 L，检查 s[i-L:i] 是否在词典；若词典长度种类很少，可显著减少切片。也可以用 Trie 从 i 向前匹配。",
      followUp: "Trie 版本的最坏复杂度是多少？",
    },
  ],

  quiz: [
    {
      question: "dp[i] 表示什么？",
      options: ["前 i 个字符能否拆分", "用了几种单词", "第 i 个单词的位置", "以 i 结尾的最长单词长度"],
      answerIndex: 0,
      explanation: "题目问可行性，dp 是布尔值：前缀 s[0:i] 能否被拼出。",
    },
    {
      question: "转移成立需要哪两个条件？",
      options: ["dp[j] 为真且 s[j:i] 在词典", "dp[j] 为假且 s[j:i] 在词典", "j 等于 i-1", "词典非空即可"],
      answerIndex: 0,
      explanation: "前缀 j 可拆，且剩下的一段是单词，二者缺一不可。",
    },
    {
      question: "catsandog 在词典 {cats,dog,sand,and} 下为什么是 false？",
      options: ["字符串太长", "结尾 og 无法匹配任何单词", "cats 不是单词", "dog 不是单词"],
      answerIndex: 1,
      explanation: "前缀 catsand 可达，但剩下的 og 不是词典单词，dp[9] 无法成立。",
    },
    {
      question: "空间复杂度主要来自哪里？",
      options: ["递归调用栈只占 O(1)", "长度 n+1 的 dp 与词典 Set", "i 和 j 两个整数", "切片总长度"],
      answerIndex: 1,
      explanation: "dp 需要 O(n)，Set 需要词典总字符数；切片是临时对象，不计入渐进空间。",
    },
  ],

  relatedProblems: [
    { id: "lc0416", reason: "分割等和子集同样是“可行性”背包，状态都是布尔可达性，可对照目标和的剪枝与倒序遍历。" },
    { id: "lc0322", reason: "零钱兑换是完全背包最优化，单词拆分可看成“单词长度不定”的可行性拼接，转移结构相似。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
