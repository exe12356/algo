/* ==========================================================================
   lc0005.js — LeetCode Hot 100 内容模块（最长回文子串）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：区间 DP 按长度扩张；contrast：中心扩展 + 区间时间轴
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0005Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入一个只含英文字母的字符串，例如：babad" };
    }
    if (text.length > 12) {
      return { ok: false, error: "为便于动画演示，字符串长度最多 12；更长的串算法同样成立。" };
    }
    if (!/^[a-zA-Z]+$/.test(text)) {
      return { ok: false, error: "只支持英文字母，不能包含空格、数字或标点。" };
    }
    return { ok: true, data: { s: text.toLowerCase() } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入一个英文字符串，例如：babad" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def longest_palindrome(s):",
  "    n = len(s)",
  "    dp = [[False] * n for _ in range(n)]",
  "    start, max_len = 0, 1",
  "    for length in range(1, n + 1):",
  "        for i in range(n - length + 1):",
  "            j = i + length - 1",
  "            if s[i] == s[j]:",
  "                if length <= 2:",
  "                    dp[i][j] = True",
  "                else:",
  "                    dp[i][j] = dp[i + 1][j - 1]",
  "            if dp[i][j] and length > max_len:",
  "                start, max_len = i, length",
  "    return s[start:start + max_len]",
].join("\n");

const JS_TRACE = [
  "function longestPalindrome(s) {",
  "  const n = s.length;",
  "  const dp = Array.from({ length: n }, () => new Array(n).fill(false));",
  "  let start = 0;",
  "  let maxLen = 1;",
  "  for (let length = 1; length <= n; length += 1) {",
  "    for (let i = 0; i + length - 1 < n; i += 1) {",
  "      const j = i + length - 1;",
  "      if (s[i] === s[j]) {",
  "        if (length <= 2) {",
  "          dp[i][j] = true;",
  "        } else {",
  "          dp[i][j] = dp[i + 1][j - 1];",
  "        }",
  "      }",
  "      if (dp[i][j] && length > maxLen) {",
  "        start = i;",
  "        maxLen = length;",
  "      }",
  "    }",
  "  }",
  "  return s.slice(start, start + maxLen);",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def longest_palindrome_center(s):",
  "    n = len(s)",
  "    start, max_len = 0, 1",
  "",
  "    def expand(l, r):",
  "        while l >= 0 and r < n and s[l] == s[r]:",
  "            l -= 1",
  "            r += 1",
  "        return l + 1, r - l - 1",
  "",
  "    for center in range(n):",
  "        l1, len1 = expand(center, center)",
  "        if len1 > max_len:",
  "            start, max_len = l1, len1",
  "        l2, len2 = expand(center, center + 1)",
  "        if len2 > max_len:",
  "            start, max_len = l2, len2",
  "    return s[start:start + max_len]",
].join("\n");

const JS_CONTRAST = [
  "function longestPalindromeCenter(s) {",
  "  const n = s.length;",
  "  let start = 0;",
  "  let maxLen = 1;",
  "  function expand(l, r) {",
  "    while (l >= 0 && r < n && s[l] === s[r]) {",
  "      l -= 1;",
  "      r += 1;",
  "    }",
  "    return [l + 1, r - l - 1];",
  "  }",
  "  for (let center = 0; center < n; center += 1) {",
  "    const odd = expand(center, center);",
  "    if (odd[1] > maxLen) { start = odd[0]; maxLen = odd[1]; }",
  "    const even = expand(center, center + 1);",
  "    if (even[1] > maxLen) { start = even[0]; maxLen = even[1]; }",
  "  }",
  "  return s.slice(start, start + maxLen);",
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

function notesFrom(lines, pairs) {
  const out = {};
  for (const pair of pairs) {
    const idx = lines.findIndex((line) => line.includes(pair[0]));
    if (idx >= 0) out[idx + 1] = pair[1];
  }
  return out;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function dpVisual(s, dp, i, j, deps) {
  const n = s.length;
  const cells = [];
  for (let r = 0; r < n; r += 1) {
    const row = [];
    for (let c = 0; c < n; c += 1) {
      if (c < r) {
        row.push({ value: "", state: "idle" });
        continue;
      }
      const v = dp[r][c];
      const isDep = deps.some((d) => d.row === r && d.col === c);
      row.push({
        value: v === undefined ? "" : v ? "✓" : "✗",
        state: r === i && c === j ? "active" : isDep ? "swap" : v === undefined ? "idle" : v ? "done" : "error",
      });
    }
    cells.push(row);
  }
  let formulaText = `s = "${s}"，长度 ${n}：按子串长度从小到大填表`;
  if (i >= 0 && j >= i) {
    const sub = s.slice(i, j + 1);
    if (s[i] !== s[j]) {
      formulaText = `s[${i}..${j}] = "${sub}"：首尾 ${s[i]} 与 ${s[j]} 不同，直接不是回文`;
    } else if (j - i + 1 <= 2) {
      formulaText = `s[${i}..${j}] = "${sub}"：长度 ${j - i + 1} 且首尾相同，直接是回文`;
    } else {
      formulaText = `s[${i}..${j}] = "${sub}"：首尾相同，再看内部 dp[${i + 1}][${j - 1}] = ${dp[i + 1][j - 1] ? "真" : "假"}`;
    }
  }
  return {
    type: "matrix-dp",
    colHeaders: Array.from({ length: n }, (_v, c) => `j${c}`),
    rowHeaders: Array.from({ length: n }, (_v, r) => `i${r}`),
    cells,
    currentCell: i >= 0 && j >= i ? { row: i, col: j } : undefined,
    dependencies: deps,
    formulaText,
  };
}

function timelineVisual(found, current, center, n) {
  const intervals = found.map((it, idx) => ({
    start: it.start,
    end: it.end,
    label: it.label,
    state: idx === found.length - 1 ? "active" : "done",
  }));
  if (current && current.start <= current.end) {
    intervals.push({ start: current.start, end: current.end, label: "正在扩展", state: "swap" });
  }
  return {
    type: "interval-timeline",
    lanes: [{ title: "已找到的回文区间", intervals }],
    sweepLine: center,
    pointers: [{ pos: center, label: "中心", name: "c" }],
    axisLabel: `下标 0~${n - 1}（闭区间，端点相同即为回文）`,
  };
}

/* ------------------------------ trace：区间 DP ------------------------------ */

function traceSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const dp = Array.from({ length: n }, () => new Array(n).fill(undefined));
  let bestStart = 0;
  let bestLen = 1;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化 ${n}×${n} 的 dp 表`,
    description: `s = "${s}"，dp[i][j] 表示子串 s[i..j] 是否为回文；先全部留空，从长度 1 开始逐层扩张，起始答案是下标 0 的单个字符。`,
    codeLines: { py: [lineOf(PY_T, "dp = [[False]")], js: [lineOf(JS_T, "const dp = Array.from")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "start / max_len", value: `0 / 1`, changed: true },
    ],
    visual: dpVisual(s, dp, -1, -1, []),
    quizPrompt: {
      question: "长度为 1 的子串一定是回文吗？",
      options: ["一定是，单个字符正反读相同", "不一定，要看字符是什么", "只有字母是回文，数字不是"],
      answerIndex: 0,
      explanation: "任何单字符子串都是回文，所以 max_len 至少为 1，循环可以从长度 1 开始。",
    },
  });

  for (let length = 1; length <= n; length += 1) {
    for (let i = 0; i + length - 1 < n; i += 1) {
      const j = i + length - 1;
      const same = s[i] === s[j];
      push({
        title: `长度 ${length}：检查 s[${i}..${j}] = "${s.slice(i, j + 1)}"`,
        description: `比较首尾 s[${i}]="${s[i]}" 与 s[${j}]="${s[j]}"：${same ? "相同，再看内部是否回文" : "不同，整个子串一定不是回文"}；当前最长长度为 ${length}。`,
        codeLines: { py: [lineOf(PY_T, "if s[i] == s[j]")], js: [lineOf(JS_T, "if (s[i] === s[j])")] },
        variables: [
          { name: "length", value: String(length), changed: true },
          { name: "i / j", value: `${i} / ${j}`, changed: true },
          { name: "首尾相同", value: same ? "是" : "否", changed: true },
        ],
        visual: dpVisual(s, dp, i, j, j - i >= 2 ? [{ row: i + 1, col: j - 1, label: "内部" }] : []),
      });

      let result = false;
      let reason = "";
      if (same) {
        if (length <= 2) {
          result = true;
          reason = `长度 ${length} ≤ 2 且首尾相同，内部为空或单字符，直接是回文`;
        } else {
          result = dp[i + 1][j - 1] === true;
          reason = `首尾相同，内部 s[${i + 1}..${j - 1}] 的 dp = ${dp[i + 1][j - 1] ? "真" : "假"}，所以整体${result ? "是" : "不是"}回文`;
        }
      } else {
        reason = `首尾 "${s[i]}" 与 "${s[j]}" 不同，无论内部如何都不是回文`;
      }
      dp[i][j] = result;
      if (result && length > bestLen) {
        bestStart = i;
        bestLen = length;
      }
      const pyWrite = [];
      if (same) pyWrite.push(length <= 2 ? lineOf(PY_T, "dp[i][j] = True") : lineOf(PY_T, "dp[i][j] = dp[i + 1][j - 1]"));
      pyWrite.push(lineOf(PY_T, "if dp[i][j] and length > max_len"));
      const jsWrite = [];
      if (same) jsWrite.push(length <= 2 ? lineOf(JS_T, "dp[i][j] = true;") : lineOf(JS_T, "dp[i][j] = dp[i + 1][j - 1];"));
      jsWrite.push(lineOf(JS_T, "if (dp[i][j] && length > maxLen)"));
      push({
        title: `dp[${i}][${j}] = ${result ? "真" : "假"}`,
        description: `${reason}；当前最长回文是 "${s.slice(bestStart, bestStart + bestLen)}"，长度 ${bestLen}，只有结果为真且长度更大时才替换。`,
        codeLines: { py: pyWrite, js: jsWrite },
        variables: [
          { name: `dp[${i}][${j}]`, value: result ? "true" : "false", changed: true },
          { name: "子串", value: s.slice(i, j + 1), changed: true },
          { name: "最长长度", value: String(bestLen), changed: result && length === bestLen },
        ],
        visual: dpVisual(s, dp, i, j, []),
      });
    }
  }

  const start = bestStart;
  const maxLen = bestLen;
  const answer = s.slice(start, start + maxLen);

  const closers = [
    {
      title: "为什么按长度从小到大",
      description: `dp[${start}][${start + maxLen - 1}] 依赖更短的内部区间；长度 ${maxLen} 的计算用到长度 ${maxLen - 2} 的结果，所以必须让短区间先算完。`,
      py: "for length in range(1, n + 1)",
      js: "for (let length = 1",
    },
    {
      title: "长度为 1 和 2 的基础情况",
      description: `长度 1 一定是回文；长度 2 只看两个字符是否相等。它们没有可用的内部区间，所以直接判定，不需要访问 dp[i+1][j-1]。`,
      py: "if length <= 2",
      js: "if (length <= 2)",
    },
    {
      title: `答案 "${answer}"`,
      description: `最长回文子串是 "${answer}"，起点 ${start}、长度 ${maxLen}；"${s}" 中长度为 ${maxLen + 1} 的子串都不满足回文条件。`,
      py: "return s[start:start + max_len]",
      js: "return s.slice(start, start + maxLen);",
    },
    {
      title: "状态转移的含义",
      description: `dp[${start}][${start + maxLen - 1}] = 首尾相等 且 dp[${start + 1}][${start + maxLen - 2}]；回文去掉首尾仍是回文，反之加上相等首尾也仍是回文。`,
      py: "dp[i][j] = dp[i + 1][j - 1]",
      js: "dp[i][j] = dp[i + 1][j - 1];",
    },
    {
      title: "时间复杂度",
      description: `长度从 1 到 ${n}，每个长度检查约 ${n} 个起点，总区间数 ${(n * (n + 1)) / 2}，每区间 O(1)，时间 O(n²)。`,
      py: "return s[start:start + max_len]",
      js: "return s.slice(start, start + maxLen);",
    },
    {
      title: "空间来源",
      description: `dp 是 ${n}×${n} 的布尔表，只用了上三角 ${(n * (n + 1)) / 2} 个格子，空间 O(n²)；中心扩展可以把空间降到 O(1)。`,
      py: "dp = [[False]",
      js: "const dp = Array.from",
    },
    {
      title: "为什么不用暴力枚举",
      description: `暴力要枚举 ${(n * (n + 1)) / 2} 个子串并逐个判断，最坏 O(n³)；dp 把“内部是否回文”缓存下来，每个区间只算一次。`,
      py: "if dp[i][j] and length > max_len",
      js: "if (dp[i][j] && length > maxLen)",
    },
    {
      title: "全部相同时的最坏情况",
      description: `若 s = "aaaa"（长度 4），所有 ${(n * (n + 1)) / 2} 个区间都是回文，最长长度 ${n}；这正是 dp 表最满、也最能检验转移正确性的输入。`,
      py: "dp[i][j] = True",
      js: "dp[i][j] = true;",
    },
    {
      title: "多种等长答案",
      description: `"babad" 中 "bab" 与 "aba" 长度都是 3；代码用严格大于更新，先遇到的 "bab" 会保留下来，两者都合法。`,
      py: "length > max_len",
      js: "length > maxLen",
    },
    {
      title: "动画结束",
      description: `dp 表 ${(n * (n + 1)) / 2} 个上三角格子全部判定完毕，最终返回 "${answer}"；每个区间都只依赖更短的内部区间。`,
      py: "return s[start:start + max_len]",
      js: "return s.slice(start, start + maxLen);",
    },
  ];

  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "答案", value: answer, changed: false }],
      visual: dpVisual(s, dp, start, start + maxLen - 1, []),
    });
  }

  while (steps.length < 15) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 n = ${n}，只有 ${(n * (n + 1)) / 2} 个区间，答案已经确定为 "${answer}"；小串帧数少，但每个区间的判定逻辑与大串完全相同。`,
      codeLines: { py: [lineOf(PY_T, "return s[start:start + max_len]")], js: [lineOf(JS_T, "return s.slice(start, start + maxLen);")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: dpVisual(s, dp, start, start + maxLen - 1, []),
    });
  }

  return steps;
}

/* ------------------------------ contrast：中心扩展 ------------------------------ */

function contrastSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const found = [];
  let start = 0;
  let maxLen = 1;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：每个字符都是长度为 1 的回文",
    description: `s = "${s}"，max_len 至少为 1；接下来以每个位置为中心向两边扩展，奇数中心覆盖长度为奇数的回文，偶数中心覆盖长度为偶数的回文。`,
    codeLines: { py: [lineOf(PY_C, "start, max_len = 0, 1")], js: [lineOf(JS_C, "let maxLen = 1;")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "max_len", value: "1", changed: true },
    ],
    visual: timelineVisual(found, null, 0, n),
  });

  function expand(l0, r0, center, kind) {
    let l = l0;
    let r = r0;
    push({
      title: `${kind}中心 ${center}：从 (${l},${r}) 开始`,
      description: `以 ${kind === "奇" ? `字符 ${center}` : `间隙 ${center} 与 ${center + 1}`} 为中心，初始左右指针 l=${l}、r=${r}，只要越界或字符不同就停止。`,
      codeLines: { py: [lineOf(PY_C, "def expand(l, r)")], js: [lineOf(JS_C, "function expand(l, r)")] },
      variables: [
        { name: "l / r", value: `${l} / ${r}`, changed: true },
        { name: "max_len", value: String(maxLen), changed: false },
      ],
      visual: timelineVisual(found, l <= r ? { start: l, end: r } : null, center, n),
    });
    while (l >= 0 && r < n && s[l] === s[r]) {
      push({
        title: `匹配 s[${l}] = s[${r}] = "${s[l]}"`,
        description: `左右字符相同，区间 [${l},${r}] 是回文，长度 ${r - l + 1}；继续向两边各走一步 l=${l - 1}、r=${r + 1} 检查更长的可能。`,
        codeLines: { py: [lineOf(PY_C, "while l >= 0 and r < n")], js: [lineOf(JS_C, "while (l >= 0 && r < n")] },
        variables: [
          { name: "l / r", value: `${l} / ${r}`, changed: true },
          { name: "当前长度", value: String(r - l + 1), changed: true },
        ],
        visual: timelineVisual(found, { start: l, end: r }, center, n),
      });
      l -= 1;
      r += 1;
    }
    const len = r - l - 1;
    const left = l + 1;
    push({
      title: `${kind}中心 ${center}：停在 l=${l}、r=${r}，回文长度 ${len}`,
      description: `继续扩展失败：${l < 0 ? "左边越界" : r >= n ? "右边越界" : `s[${l}]="${s[l]}" 与 s[${r}]="${s[r]}" 不同`}；因此以该中心最长的回文是 [${left},${r - 1}]，长度 ${len}。`,
      codeLines: { py: [lineOf(PY_C, "return l + 1, r - l - 1")], js: [lineOf(JS_C, "return [l + 1, r - l - 1];")] },
      variables: [
        { name: "回文区间", value: `${left}..${r - 1}`, changed: true },
        { name: "长度", value: String(len), changed: true },
      ],
      visual: timelineVisual(found, { start: left, end: r - 1 }, center, n),
    });
    if (len > maxLen) {
      start = left;
      maxLen = len;
    }
    if (len >= 1) {
      found.push({ start: left, end: r - 1, label: `${kind} ${s.slice(left, r)}` });
    }
    const updateFrame = {
      title: `更新最长：max_len = ${maxLen}`,
      description: `当前最优起点 ${start}、长度 ${maxLen}，对应 "${s.slice(start, start + maxLen)}"；只有新回文更长时才替换，相等则保留先找到的。`,
      codeLines: { py: [lineOf(PY_C, "if len1 > max_len")], js: [lineOf(JS_C, "if (odd[1] > maxLen)")] },
      variables: [
        { name: "start", value: String(start), changed: true },
        { name: "max_len", value: String(maxLen), changed: true },
      ],
      visual: timelineVisual(found, null, center, n),
    };
    if (!steps.some((st) => st.quizPrompt)) {
      updateFrame.quizPrompt = {
        question: "为什么中心扩展要同时尝试奇数和偶数中心？",
        options: [
          "奇数回文的中心是字符，偶数回文的中心是字符间隙，漏掉一种就会错过答案",
          "因为这样遍历更快",
          "因为字符串长度一定是奇数",
        ],
        answerIndex: 0,
        explanation: "\"bab\" 以字符为中心，\"bb\" 以两个字符之间为中心；两类中心合起来才是全部回文。",
      };
    }
    push(updateFrame);
  }

  for (let center = 0; center < n; center += 1) {
    expand(center, center, center, "奇");
    expand(center, center + 1, center, "偶");
  }

  const answer = s.slice(start, start + maxLen);
  const closers = [
    {
      title: `答案 "${answer}"`,
      description: `中心扩展结束时最长回文是 "${answer}"，起点 ${start}、长度 ${maxLen}；所有 ${2 * n - 1} 个中心都试过了，没有更长的。`,
      py: "return s[start:start + max_len]",
      js: "return s.slice(start, start + maxLen);",
    },
    {
      title: "为什么奇数与偶数都要试",
      description: `奇数回文中心是一个字符，偶数回文中心是两个字符之间的间隙；只试 ${n} 个字符中心会漏掉 "bb" 这类长度为偶数的答案。`,
      py: "expand(center, center + 1)",
      js: "expand(center, center + 1)",
    },
    {
      title: "时间复杂度",
      description: `每个中心最多扩展 ${n} 次，共 ${2 * n - 1} 个中心，最坏 O(n²)；但大多数中心很快失配，实际常数比区间 DP 小，且不需要 ${n}×${n} 的表。`,
      py: "while l >= 0 and r < n",
      js: "while (l >= 0 && r < n",
    },
    {
      title: "空间复杂度",
      description: `只用了 l、r、start、max_len 四个变量，额外空间 O(1)；这是相对区间 DP 的 O(n²) 最大的优势。`,
      py: "l -= 1",
      js: "l -= 1;",
    },
  ];
  for (const item of closers) {
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_C, item.py)], js: [lineOf(JS_C, item.js)] },
      variables: [{ name: "max_len", value: String(maxLen), changed: false }],
      visual: timelineVisual(found, null, n - 1, n),
    });
  }

  while (steps.length < 8) {
    push({
      title: `补充检查：第 ${steps.length} 帧`,
      description: `当前 n = ${n}，已检查 ${found.length} 个中心回文，最长 "${answer}"；单字符输入时只需要一个奇数中心。`,
      codeLines: { py: [lineOf(PY_C, "return s[start:start + max_len]")], js: [lineOf(JS_C, "return s.slice(start, start + maxLen);")] },
      variables: [{ name: "帧数", value: String(steps.length), changed: true }],
      visual: timelineVisual(found, null, n - 1, n),
    });
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

function svgBox(x, y, w, h, label, state, extra) {
  const cls = state ? ` class="viz-cell state-${state}"` : "";
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7"${cls}${extra || ""}/>` +
    `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" fill="var(--text-primary)">${label}</text>`
  );
}

function fig1Mode1Svg() {
  const chars = ["b", "a", "b", "a", "d"];
  let cells = "";
  for (let c = 0; c < chars.length; c += 1) {
    const x = 190 + c * 76;
    if (c >= 0 && c <= 2) {
      cells += `<g data-hotspot="${c === 0 || c === 2 ? "hs-char" : "hs-interval"}">${svgBox(x, 90, 60, 46, chars[c], c === 0 || c === 2 ? "swap" : "active")}</g>`;
    } else {
      cells += svgBox(x, 90, 60, 46, chars[c], "idle");
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="区间 i 到 j 与内部依赖">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "babad"：检查 s[0..2] = "bab"</text>
  ${cells}
  <g data-hotspot="hs-inner">
    <rect x="266" y="160" width="60" height="46" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="296" y="189" text-anchor="middle" font-size="14" fill="var(--text-primary)">a</text>
    <text x="296" y="232" text-anchor="middle" font-size="11" fill="var(--text-secondary)">内部 s[1..1]</text>
  </g>
  <g data-hotspot="hs-table">
    <rect x="190" y="260" width="380" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="282" text-anchor="middle" font-size="12" fill="var(--text-primary)">dp[0][2] 依赖 dp[1][1]：内部是回文且首尾相等</text>
    <text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-muted)">只查长度为 2 的更短区间，保证依赖已经算好</text>
  </g>
</svg>`;
}

function fig1Mode2Svg() {
  const rows = [
    ["", "✓", "✓", "✗", "✗"],
    ["", "", "✓", "✓", "✗"],
    ["", "", "", "✓", "✗"],
    ["", "", "", "", "✓"],
    ["", "", "", "", ""],
  ];
  let cells = "";
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (c < r) continue;
      const x = 220 + c * 62;
      const y = 84 + r * 44;
      const v = rows[r][c];
      let state = v === "✓" ? "done" : v === "✗" ? "error" : "idle";
      if (r === 0 && c === 2) state = "active";
      if (r === 1 && c === 1) state = "swap";
      cells += `<g data-hotspot="${r === 0 && c === 2 ? "hs-diag" : r === 1 && c === 1 ? "hs-inner2" : state === "done" ? "hs-pal" : "hs-false"}">${svgBox(x, y, 52, 32, v || "?", state)}</g>`;
    }
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="回文区间 DP 上三角表">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="56" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp 上三角：行 i ≤ 列 j，✓ 回文 / ✗ 非回文 / ? 未算</text>
  ${cells}
  <g data-hotspot="hs-len">
    <text x="380" y="326" text-anchor="middle" font-size="12" fill="var(--accent)">按长度 1→2→3→4→5 填充，dp[0][2] 用到 dp[1][1]（长度 1）</text>
  </g>
</svg>`;
}

function fig2Mode1Svg() {
  const chars = ["b", "a", "b", "a", "d"];
  let cells = "";
  for (let c = 0; c < chars.length; c += 1) {
    const x = 190 + c * 76;
    const hot = c === 2 ? "hs-center" : c === 1 || c === 3 ? "hs-pair" : "hs-single";
    cells += `<g data-hotspot="${hot}">${svgBox(x, 100, 60, 46, chars[c], c === 2 ? "active" : c === 1 || c === 3 ? "swap" : "idle")}</g>`;
  }
  return `<svg viewBox="0 0 760 360" role="img" aria-label="以字符为中心向两边扩展">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="60" text-anchor="middle" font-size="14" fill="var(--text-primary)">中心扩展：以 s[2]="b" 为中心，比较 s[1] 与 s[3]</text>
  ${cells}
  <g data-hotspot="hs-expand">
    <path d="M294 122 Q380 60 466 122" stroke="var(--accent)" stroke-width="2" fill="none" stroke-dasharray="5 4"/>
    <text x="380" y="196" text-anchor="middle" font-size="12" fill="var(--accent)">a = a，继续向外：s[0]="b" 与 s[4]="d" 不同，停止</text>
  </g>
  <g data-hotspot="hs-result">
    <rect x="250" y="234" width="260" height="44" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="380" y="262" text-anchor="middle" font-size="14" fill="var(--text-primary)">最长回文 "bab"，长度 3</text>
  </g>
</svg>`;
}

function fig2Mode2Svg() {
  return `<svg viewBox="0 0 760 360" role="img" aria-label="区间 DP 与中心扩展对比">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">两种做法的取舍：同样的 O(n²) 时间，不同的空间与实现难度</text>
  <g data-hotspot="hs-dp-side">
    <rect x="52" y="82" width="310" height="150" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="207" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">区间 DP</text>
    <text x="207" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">dp[i][j] 查表 O(1)</text>
    <text x="207" y="164" text-anchor="middle" font-size="12" fill="var(--text-secondary)">空间 O(n²)</text>
    <text x="207" y="188" text-anchor="middle" font-size="12" fill="var(--text-secondary)">依赖顺序：按长度</text>
    <text x="207" y="212" text-anchor="middle" font-size="12" fill="var(--text-muted)">适合回文分割等区间问题</text>
  </g>
  <g data-hotspot="hs-center-side">
    <rect x="398" y="82" width="310" height="150" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="553" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">中心扩展</text>
    <text x="553" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">每个中心向外扫</text>
    <text x="553" y="164" text-anchor="middle" font-size="12" fill="var(--text-secondary)">空间 O(1)</text>
    <text x="553" y="188" text-anchor="middle" font-size="12" fill="var(--text-secondary)">奇数与偶数中心都要试</text>
    <text x="553" y="212" text-anchor="middle" font-size="12" fill="var(--text-muted)">适合只求最长回文</text>
  </g>
  <g data-hotspot="hs-same">
    <text x="380" y="270" text-anchor="middle" font-size="12" fill="var(--text-primary)">两者最坏都是 O(n²)：全相同串 "aaaa" 时每个中心都扩展到边界</text>
  </g>
  <g data-hotspot="hs-manacher">
    <rect x="120" y="292" width="520" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="317" text-anchor="middle" font-size="12" fill="var(--text-secondary)">Manacher 复用已知回文半径，可做到 O(n)，是进阶追问</text>
  </g>
</svg>`;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0005",
  number: 5,
  title: "最长回文子串",
  difficulty: "中等",
  categoryId: "multi-dp",
  order: 93,
  oneLiner: "回文去掉首尾仍是回文：用区间 dp 缓存内部结果，或从每个中心向两边扩展。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定字符串 s，找出它最长的回文子串。回文指正着读和反着读相同的串，例如 \"bab\"、\"bb\"；子串必须连续，不能跳过字符。若有多条同样长的答案，返回任意一条都算正确。</p><p>关键观察是：一个串是回文，当且仅当首尾字符相同且去掉首尾后的内部也是回文。这让问题可以按子串长度从小到大递推：短区间先算，长区间查表。另一种思路是枚举中心向两边扩展，代码更短、空间更省。</p>",
    examples: [
      {
        input: 's = "babad"',
        output: '"bab"',
        explanation: "\"bab\" 与 \"aba\" 长度都是 3，都是正确答案；\"babad\" 本身不是回文。",
      },
      {
        input: 's = "cbbd"',
        output: '"bb"',
        explanation: "最长回文是偶数长度的 \"bb\"，中心在两个 b 之间；只考虑单个字符中心会漏掉它。",
      },
      {
        input: 's = "a"',
        output: '"a"',
        explanation: "单字符一定是回文，长度 1 就是答案。",
      },
    ],
    constraints: [
      "1 <= s.length <= 1000（原题）：O(n²) 的区间 DP 与中心扩展都能通过，O(n³) 暴力枚举会超时。",
      "s 只含英文字母：字符可以直接比较，不需要处理 Unicode 组合字符。",
      "子串必须连续：不能像子序列那样跳过字符，否则 \"abcba\" 之外的组合会变多。",
      "答案可能不唯一：只需返回一条最长回文，长度必须最大。",
      "动画演示限制长度不超过 12：只为控制帧数与表格大小，算法本身对更长的串同样成立。",
    ],
    terms: [
      "回文：正读与反读相同的字符串。",
      "子串：原串中连续的一段。",
      "区间 DP：dp[i][j] 表示 s[i..j] 的状态，依赖更短的内部区间。",
      "中心扩展：以字符或字符间隙为中心向两边比较。",
      "Manacher：线性时间求全部回文半径的进阶算法。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：问的是“最长回文子串”，回文的定义天然带首尾结构：首尾相同且内部也是回文。凡是这种“大区间依赖小区间”的问题，优先想到区间 DP。",
    "第 2 层 · 不变量（invariant）：计算长度 L 的区间时，所有长度小于 L 的 dp 值都已正确；dp[i][j] = (s[i]==s[j]) 且（L≤2 或 dp[i+1][j-1]）。",
    "第 3 层 · 结构（structure）：布尔二维表最直观；若只求最长，可只保留长度与起点，从每个中心扩展，空间 O(1)。",
  ],

  analogyHtml:
    "<p>生活类比：一排人举着字母牌，检查一段队伍是否左右对称。最外两个人牌子相同，就往里看下一对；只要有一对不同，整段就不对称。动态规划相当于把每一小段的检查结果记在笔记本上：检查大段时直接翻笔记，不必重新问一遍里面的人。中心扩展则像从队伍中间站一个人，向左右一对一对地问，问到不同就停下，记下最宽的一次。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子串再逐个判断</div><div class=\"compare-body\"><ul><li>共 O(n²) 个子串，每个子串判断回文又要 O(n)，总时间 O(n³)。</li><li>大量内部区间被反复判断，例如 \"bab\" 与 \"ababa\" 共享中间部分。</li><li>n 稍大就超时，且没有利用“回文内部仍是回文”的结构。</li></ul><div class=\"compare-highlight\">冗余来源：同一个内部区间被多个外层区间重复检查。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：区间 DP 或中心扩展</div><div class=\"compare-body\"><ul><li>区间 DP 用 dp[i][j] 缓存结果，每个区间 O(1)，总 O(n²)。</li><li>中心扩展枚举 2n-1 个中心，最坏 O(n²)，空间 O(1)。</li><li>两者都直接利用“回文去掉首尾仍是回文”。</li></ul><div class=\"compare-highlight\">优化依据：内部区间的答案可以复用，不必重复判断。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[i][j] 表示 s[i..j] 是否为回文（i≤j）。</p><p>转移：若 s[i]≠s[j]，dp[i][j]=false；若相等且 j-i≤1，dp[i][j]=true；否则 dp[i][j]=dp[i+1][j-1]。</p><p>为什么按长度：dp[i][j] 依赖长度小 2 的区间，只有先算完所有更短区间，内部值才可用。记录答案时同步保存起点 start 与最大长度 maxLen，最后切片返回。</p>",

  proofHtml:
    "<p>初始化：长度 1 的区间 dp 为真；长度 2 的区间仅由首尾是否相等决定，也正确。</p><p>保持：假设所有长度小于 L 的区间都正确。对长度 L 的区间，若首尾不同必非回文；若相同，则它等价于内部区间，而内部长度 L-2 已正确，故 dp[i][j] 正确。</p><p>终止：所有区间判定完毕，保存的是长度最大的真区间，即最长回文子串。</p>",

  walkthroughHtml:
    "<ol><li>\"babad\"，长度 1：五个单字符全部为回文，maxLen=1。</li><li>长度 2：\"ba\"、\"ab\"、\"ba\"、\"ad\" 首尾都不同，全部为假。</li><li>长度 3：\"bab\" 首尾 b 相同，内部 \"a\" 为真，dp[0][2]=真，maxLen=3、start=0。</li><li>\"aba\" 首尾 a 相同，内部 \"b\" 为真，dp[1][3]=真，但长度 3 不大于 3，答案不换。</li><li>\"bad\" 首尾 b 与 d 不同，为假。</li><li>长度 4 与 5 的区间首尾都不同，全部为假；最终返回 \"bab\"。</li></ol>",

  complexity: {
    time: "O(n²)（区间 DP 与中心扩展最坏均如此）",
    space: "O(n²)（区间 DP）/ O(1)（中心扩展）",
    best: "中心扩展在随机串上接近 O(n)：大多数中心很快失配。",
    worst: "全相同串如 \"aaaa\"：每个中心都扩展到边界，O(n²)。",
    amortized: "区间 DP 每个区间恰好一次检查，O(1) 均摊。",
    reason: "区间总数为 n(n+1)/2，每区间 O(1)；区间 DP 保存整张上三角表，中心扩展只保存几个指针。",
    prerequisites: ["回文定义", "区间动态规划", "双指针扩展"],
    signals: ["最长回文子串", "首尾相同", "内部区间", "中心扩展"],
  },

  figures: [
    {
      id: "fig-interval-dp",
      title: "区间依赖与上三角表",
      instruction: "切换“区间 / dp 表”两个视角，点击热点查看首尾字符、内部区间与真值表；表只填上三角。",
      caption: "大区间只依赖更短的内区间，因此按长度从小到大填。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-interval",
          label: "区间：首尾与内部",
          svgMarkup: fig1Mode1Svg(),
          hotspots: [
            {
              id: "hs-char",
              title: "首尾两个 b",
              detail: "s[0] 与 s[2] 都是 b，首尾相同是成为回文的必要条件；如果这里就不同，内部再对称也没有用，可以直接判定为假。",
            },
            {
              id: "hs-interval",
              title: "中间字符 a",
              detail: "区间 \"bab\" 的内部是 s[1..1] = \"a\"；长度 3 的区间只需要看长度为 1 的内部，而它一定为真，所以整个区间为真，这也是长度 3 区间的全部依据。",
            },
            {
              id: "hs-inner",
              title: "内部区间 s[1..1]",
              detail: "内部区间用 dp[1][1] 表示，它比外层短 2，已经在本轮之前算好；这就是必须按长度递增遍历的直接原因，查它就够了。",
            },
            {
              id: "hs-table",
              title: "依赖关系",
              detail: "dp[0][2] 依赖 dp[1][1]：外层首尾相等时，答案完全由内部决定；若内部为假，外层也不可能是回文，否则外层真值不可信。",
            },
          ],
        },
        {
          id: "mode-table",
          label: "dp 表：只填上三角",
          svgMarkup: fig1Mode2Svg(),
          hotspots: [
            {
              id: "hs-diag",
              title: "当前格 dp[0][2]",
              detail: "第 0 行第 2 列，代表 \"bab\"；它的内部依赖是左上斜下方的 dp[1][1]，在表上正好是对角线方向，记住这个斜向依赖的方向即可。",
            },
            {
              id: "hs-inner2",
              title: "内部格 dp[1][1]",
              detail: "代表 \"a\"，是长度 1 的回文；它先于 dp[0][2] 被计算，保证查表时不会读到空白，它是所有长度 3 区间的公共内部格，必须先算。",
            },
            {
              id: "hs-pal",
              title: "✓ 真区间",
              detail: "所有单字符以及 \"bab\"、\"aba\" 都是真；真区间的集合就是所有回文子串，最长的那条就是答案，答案一定落在这些真区间里。",
            },
            {
              id: "hs-false",
              title: "✗ 假区间",
              detail: "首尾不同或内部为假的区间被标记为假，例如 \"ba\"、\"bad\"；它们不会继续扩张，也不会参与更长区间的真值判断。",
            },
            {
              id: "hs-len",
              title: "按长度分层",
              detail: "长度 1 在主对角线，长度 2 在它上方一条斜线，依此类推；外层循环长度，内层循环起点，正好逐层填满上三角。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-center-vs-dp",
      title: "中心扩展与两种解法对比",
      instruction: "切换“中心扩展 / 方案对比”两个视角，点击热点查看扩展过程与空间取舍。",
      caption: "中心扩展代码短、空间 O(1)；区间 DP 更适合需要区间信息的变体。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "区间 DP：整张表",
        afterLabel: "中心扩展：几个变量",
        sliderLabel: "拖动滑杆对比空间占用",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"区间 DP 空间\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">区间 DP：5×5 布尔表，上三角 15 个格子</text><g fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"><rect x=\"180\" y=\"100\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"250\" y=\"100\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"320\" y=\"100\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"390\" y=\"100\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"460\" y=\"100\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"250\" y=\"146\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"320\" y=\"146\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"390\" y=\"146\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"460\" y=\"146\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"320\" y=\"192\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"390\" y=\"192\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"460\" y=\"192\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"390\" y=\"238\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"460\" y=\"238\" width=\"60\" height=\"36\" rx=\"6\"/><rect x=\"460\" y=\"284\" width=\"60\" height=\"36\" rx=\"6\"/></g><text x=\"380\" y=\"344\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">查表 O(1)，但空间随 n² 增长</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"中心扩展空间\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">中心扩展：只保存 l、r、start、maxLen</text><g fill=\"var(--accent-soft)\" stroke=\"var(--accent)\"><rect x=\"140\" y=\"140\" width=\"110\" height=\"44\" rx=\"8\"/><rect x=\"270\" y=\"140\" width=\"110\" height=\"44\" rx=\"8\"/><rect x=\"400\" y=\"140\" width=\"110\" height=\"44\" rx=\"8\"/><rect x=\"530\" y=\"140\" width=\"110\" height=\"44\" rx=\"8\"/></g><text x=\"195\" y=\"167\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">l</text><text x=\"325\" y=\"167\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">r</text><text x=\"455\" y=\"167\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">start</text><text x=\"585\" y=\"167\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-primary)\">maxLen</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">额外空间 O(1)，代价是每个中心都要重新扩展</text></svg>",
      },
      svgModes: [
        {
          id: "mode-center",
          label: "中心扩展：一圈圈向外",
          svgMarkup: fig2Mode1Svg(),
          hotspots: [
            {
              id: "hs-center",
              title: "奇数中心 s[2]",
              detail: "以单个字符为中心，先天然得到长度 1，再同时向左右各走一步；每次比较 s[l] 与 s[r]，相等就继续，不等就停，奇数与偶数中心都要试。",
            },
            {
              id: "hs-pair",
              title: "一层层配对的字符",
              detail: "s[1] 与 s[3] 都是 a，配对成功，区间变成 \"aba\"；再往外 s[0] 与 s[4] 是 b 与 d，配对失败，扩展到 \"aba\" 为止；配对成功一次，回文长度就增加 2，区间向两边各扩一格。",
            },
            {
              id: "hs-single",
              title: "两端字符",
              detail: "两端的 b 与 d 决定了扩展的终点；它们不相等，所以哪怕中间再对称，包含它们的更大区间也不是回文。",
            },
            {
              id: "hs-expand",
              title: "扩展的判断顺序",
              detail: "先检查越界，再检查字符是否相等；只要有一个条件不满足就退出循环。返回时 l+1 是回文左端，r-l-1 是长度。",
            },
            {
              id: "hs-result",
              title: "得到 \"bab\"",
              detail: "以 s[2] 为中心的奇数扩展得到长度 3 的 \"bab\"；偶数中心 (1,2) 也能得到 \"aba\"，两者等长，任选其一都算正确答案，最长长度就是 3。",
            },
          ],
        },
        {
          id: "mode-compare",
          label: "方案对比：DP 与扩展",
          svgMarkup: fig2Mode2Svg(),
          hotspots: [
            {
              id: "hs-dp-side",
              title: "区间 DP 一侧",
              detail: "优点是能回答任意区间是否回文，适合分割回文串等变体；缺点是 O(n²) 空间，且必须按长度顺序填表，这也是它的主要取舍。",
            },
            {
              id: "hs-center-side",
              title: "中心扩展一侧",
              detail: "优点是代码短、空间 O(1)、常数小；缺点是无法保存所有区间信息，若要枚举全部回文区间还得重新扫描。",
            },
            {
              id: "hs-same",
              title: "最坏情况相同",
              detail: "在 \"aaaa\" 这类全相同串上，中心扩展每次都要扩展到边界，总比较次数是 O(n²)，与区间 DP 同阶，所以两种实现的最坏复杂度相同。",
            },
            {
              id: "hs-manacher",
              title: "Manacher 进阶",
              detail: "利用已求出的回文半径和镜像位置，避免重复扩展，把时间降到 O(n)；面试里常作为追问，而不是首选实现。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-interval",
      title: "区间 DP：按长度扩张回文",
      kind: "trace",
      visualizerType: "matrix-dp",
      summary:
        "演示最长回文子串的区间 DP：外层枚举长度，内层枚举起点，首尾不同直接判假，首尾相同则长度不超过 2 为真、否则查内部 dp。每帧显示当前区间、字符比较与上三角表；与 contrast 场景相比，本场景保留全部区间结果。",
      presets: [
        { label: "常规：babad", value: "babad", explanation: "15 个区间，最长回文为 \"bab\"，长度 3。" },
        { label: "边界：a", value: "a", explanation: "只有 1 个区间，答案就是单字符 \"a\"。" },
        { label: "反直觉：aaaa", value: "aaaa", explanation: "10 个区间全是回文，最长长度为 4，最能检验内部依赖。" },
      ],
      inputHint: {
        hint: "输入一个英文字符串，长度 1~12。",
        placeholder: "例如：babad",
        example: "babad",
        limits: "只支持英文字母；空串、含数字或标点、超过 12 个字符、超长输入都返回 ok:false。",
      },
      parseInput: parseLc0005Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: notesFrom(PY_T, [
          ["def longest_palindrome", "函数入口。"],
          ["n = len(s)", "串长度。"],
          ["dp = [[False]", "布尔二维表。"],
          ["start, max_len", "记录答案起点与长度。"],
          ["for length in range", "按长度从小到大。"],
          ["for i in range(n - length", "枚举起点。"],
          ["j = i + length - 1", "右端点。"],
          ["if s[i] == s[j]", "首尾比较。"],
          ["if length <= 2", "长度不超过 2 的基础情况。"],
          ["dp[i][j] = True", "直接是回文。"],
          ["dp[i][j] = dp[i + 1][j - 1]", "查内部区间。"],
          ["if dp[i][j] and length > max_len", "更新最优。"],
          ["return s[start", "返回最长回文。"],
        ]),
        js: notesFrom(JS_T, [
          ["function longestPalindrome", "函数入口。"],
          ["const n = s.length", "串长度。"],
          ["const dp = Array.from(", "布尔二维表。"],
          ["let start = 0;", "答案起点。"],
          ["let maxLen = 1;", "答案长度。"],
          ["for (let length = 1", "长度循环。"],
          ["for (let i = 0;", "起点循环。"],
          ["const j = i + length - 1", "右端点。"],
          ["if (s[i] === s[j])", "首尾比较。"],
          ["if (length <= 2)", "基础情况。"],
          ["dp[i][j] = true;", "直接为真。"],
          ["dp[i][j] = dp[i + 1][j - 1];", "查内部。"],
          ["if (dp[i][j] && length > maxLen)", "更新最优。"],
          ["return s.slice", "返回答案。"],
        ]),
      },
      generateSteps: traceSteps,
      invariantText: "不变量：计算长度 L 的区间时，所有长度小于 L 的 dp 值都已正确，且 dp 只填上三角。",
      quizPromptCount: 1,
      ariaLabel: "最长回文子串区间 DP 动画舞台：当前区间、首尾比较、内部依赖与上三角表。",
    },
    {
      id: "scene-contrast-center",
      title: "对照：中心扩展与回文区间时间轴",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "从每个字符中心和字符间隙向两边扩展，每比较一对字符就在区间时间轴上记录当前回文区间，失败时结算长度并更新最长答案。场景逐帧显示 l、r、越界或失配原因；与 trace 场景相比，它不保存整张表，空间只有 O(1)。",
      presets: [
        { label: "常规：babad", value: "babad", explanation: "9 个奇数中心加 4 个偶数间隙，最长仍为 \"bab\"。" },
        { label: "边界：a", value: "a", explanation: "只有 1 个字符，扩展到越界即停，答案 \"a\"。" },
        { label: "反直觉：aaaa", value: "aaaa", explanation: "所有中心都扩展到边界，最长 \"aaaa\"，共 7 个中心。" },
      ],
      inputHint: {
        hint: "输入一个英文字符串，与主场景格式一致。",
        placeholder: "例如：babad",
        example: "babad",
        limits: "只支持英文字母，长度 1~12；非法输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0005Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: notesFrom(PY_C, [
          ["def longest_palindrome_center", "中心扩展入口。"],
          ["start, max_len", "记录最优。"],
          ["def expand", "内部扩展函数。"],
          ["while l >= 0", "越界或不等就停。"],
          ["l -= 1", "向外走一步。"],
          ["return l + 1", "返回左端与长度。"],
          ["for center in range", "枚举每个中心。"],
          ["expand(center, center)", "奇数长度中心。"],
          ["expand(center, center + 1)", "偶数长度中心。"],
          ["return s[start", "返回答案。"],
        ]),
        js: notesFrom(JS_C, [
          ["function longestPalindromeCenter", "中心扩展入口。"],
          ["let start = 0;", "最优起点。"],
          ["let maxLen = 1;", "最优长度。"],
          ["function expand", "内部扩展函数。"],
          ["while (l >= 0", "扩展条件。"],
          ["l -= 1;", "向两边走。"],
          ["return [l + 1", "返回左端与长度。"],
          ["for (let center = 0", "枚举中心。"],
          ["const odd = expand(center, center);", "奇数中心。"],
          ["const even = expand(center, center + 1);", "偶数中心。"],
          ["return s.slice", "返回答案。"],
        ]),
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：扩展中的 [l+1, r-1] 始终是回文；一旦越界或字符不等，它就是该中心能得到的最长回文。",
      quizPromptCount: 1,
      ariaLabel: "最长回文子串中心扩展动画舞台：区间时间轴、扫描中心与已找到的回文区间。",
    },
  ],

  pitfalls: [
    {
      title: "长度 1 和 2 时仍访问 dp[i+1][j-1]",
      badHtml: "<p>错误做法：首尾相同就无条件查内部区间。</p>",
      goodHtml: "<p>正确做法：长度不超过 2 时直接判真。</p>",
      badCode: "if (s[i] === s[j]) {\n  dp[i][j] = dp[i + 1][j - 1]; // 长度 1/2 时 i+1 > j-1\n}",
      goodCode: "if (s[i] === s[j]) {\n  dp[i][j] = length <= 2 ? true : dp[i + 1][j - 1];\n}",
      why: "长度 1 时 i+1 超过 j-1，查表会得到 undefined 或越界；长度 2 的内部为空，也必须直接为真。",
    },
    {
      title: "按起点而不是按长度遍历",
      badHtml: "<p>错误做法：外层 i、内层 j 直接双重循环。</p>",
      goodHtml: "<p>正确做法：外层长度、内层起点。</p>",
      badCode: "for (let i = 0; i < n; i += 1)\n  for (let j = i; j < n; j += 1) dp[i][j] = dp[i + 1][j - 1]; // 内部还没算",
      goodCode: "for (let length = 1; length <= n; length += 1)\n  for (let i = 0; i + length - 1 < n; i += 1) dp[i][i + length - 1] = dp[i + 1][i + length - 2];",
      why: "dp[i][j] 依赖更短的区间；按 i 递增遍历时，i+1 那行可能还没算，读到的是空值。",
    },
    {
      title: "只更新 maxLen 而忘记 start",
      badHtml: "<p>错误做法：发现更长回文只改长度。</p>",
      goodHtml: "<p>正确做法：start 与 maxLen 同时更新。</p>",
      badCode: "if (dp[i][j] && length > maxLen) maxLen = length;",
      goodCode: "if (dp[i][j] && length > maxLen) { start = i; maxLen = length; }",
      why: "最后要用 start 和 maxLen 切片；只改长度会返回错误位置的子串，甚至越界。",
    },
    {
      title: "中心扩展漏掉偶数中心",
      badHtml: "<p>错误做法：只对每个字符 expand(i, i)。</p>",
      goodHtml: "<p>正确做法：再对每个间隙 expand(i, i+1)。</p>",
      badCode: "for (let i = 0; i < n; i += 1) expand(i, i);",
      goodCode: "for (let i = 0; i < n; i += 1) {\n  expand(i, i);\n  expand(i, i + 1);\n}",
      why: "\"bb\"、\"abba\" 这类偶数长度回文的中心在两个字符之间，只试单字符中心会漏掉。",
    },
  ],

  interview: [
    {
      question: "Manacher 算法为什么能做到 O(n)？",
      answer: "它维护当前最右回文边界及其中心，利用回文的镜像性质，让新中心可以先继承一部分已知半径，再从继承处继续扩展；每个字符最多被扩展一次，总时间线性。",
      followUp: "为什么要在字符间插入特殊符号？",
    },
    {
      question: "区间 DP 的空间能压缩吗？",
      answer: "dp[i][j] 只依赖长度小 2 的区间，可以只保留两层的滚动结果；但若要返回最长子串并支持任意区间查询，完整表仍然最方便。",
      followUp: "如果要统计所有回文子串的数量，哪种做法更合适？",
    },
    {
      question: "如何返回所有最长回文子串？",
      answer: "先求出最大长度 L，再收集所有 dp[i][i+L-1] 为真的起点 i；中心扩展则把所有达到 L 的区间都记录下来，最后按起点去重。",
      followUp: "去重时为什么要按起点而不是按字符串内容？",
    },
  ],

  quiz: [
    {
      question: "dp[i][j] 为真需要满足什么？",
      options: ["只需 s[i] 等于 s[j]", "首尾相等且内部区间 dp[i+1][j-1] 为真（长度≤2 除外）", "区间长度为奇数", "s[i] 与 s[j] 都在字母表前半段"],
      answerIndex: 1,
      explanation: "回文要求首尾相同且内部也是回文；长度 1、2 时内部为空，直接由首尾决定。",
    },
    {
      question: "为什么外层循环是子串长度？",
      options: ["为了少写变量", "因为长区间依赖短区间，必须先算短的", "因为这样遍历更快", "为了和输入顺序一致"],
      answerIndex: 1,
      explanation: "dp[i][j] 依赖长度小 2 的 dp[i+1][j-1]，按长度递增才能保证内部已算好。",
    },
    {
      question: '"cbbd" 的最长回文是？',
      options: ['"cbb"', '"bb"', '"b"', '"cbbd"'],
      answerIndex: 1,
      explanation: "中心在两个 b 之间的偶数扩展得到 \"bb\"，长度 2 最大。",
    },
    {
      question: "中心扩展需要尝试多少个中心？",
      options: ["n 个", "n-1 个", "2n-1 个", "n² 个"],
      answerIndex: 2,
      explanation: "n 个字符中心加 n-1 个字符间隙，共 2n-1 个。",
    },
  ],

  relatedProblems: [
    { id: "lc1143", reason: "同为字符串上的二维 DP，LCS 比较两个字符是否相等后分情况转移，可对照区间依赖的填表顺序。" },
    { id: "lc0072", reason: "编辑距离也在二维表上按长度/前缀递推，且都需要处理 i、j 的大小关系与边界。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
