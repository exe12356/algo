/* ==========================================================================
   lc0438.js — LeetCode Hot 100 内容模块（找到字符串中所有字母异位词）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：定长窗口计数数组；contrast：暴力逐段排序比较
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0438Input(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入 “s|p” 格式，例如：cbaebabacd|abc" };
    }
    if (text.length > 120) {
      return { ok: false, error: "输入过长：s 最多 40 个字符，p 最多 10 个字符。" };
    }
    const parts = text.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 | 分隔 s 和 p，例如：cbaebabacd|abc" };
    }
    const s = parts[0].trim();
    const p = parts[1].trim();
    if (!s || !p) {
      return { ok: false, error: "s 与 p 都不能为空。" };
    }
    if (!/^[a-z]+$/.test(s) || !/^[a-z]+$/.test(p)) {
      return { ok: false, error: "s 与 p 只能包含小写字母 a~z。" };
    }
    if (s.length > 40) {
      return { ok: false, error: "s 最多 40 个字符，便于动画演示。" };
    }
    if (p.length > 10) {
      return { ok: false, error: "p 最多 10 个字符，便于动画演示。" };
    }
    if (p.length > s.length) {
      return { ok: false, error: "p 不能比 s 长，否则不可能存在异位词。" };
    }
    return { ok: true, data: { s, p } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请用 “s|p” 格式。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def find_anagrams(s, p):",
  "    m, n = len(p), len(s)",
  "    if m > n:",
  "        return []",
  "    need = [0] * 26",
  "    window = [0] * 26",
  "    for ch in p:",
  "        need[ord(ch) - 97] += 1",
  "    res = []",
  "    for i in range(n):",
  "        window[ord(s[i]) - 97] += 1",
  "        if i >= m:",
  "            window[ord(s[i - m]) - 97] -= 1",
  "        if i >= m - 1 and window == need:",
  "            res.append(i - m + 1)",
  "    return res",
].join("\n");

const JS_TRACE = [
  "function findAnagrams(s, p) {",
  "  const m = p.length;",
  "  const n = s.length;",
  "  if (m > n) return [];",
  "  const need = new Array(26).fill(0);",
  "  const window = new Array(26).fill(0);",
  "  for (const ch of p) {",
  "    need[ch.charCodeAt(0) - 97] += 1;",
  "  }",
  "  const res = [];",
  "  for (let i = 0; i < n; i += 1) {",
  "    window[s.charCodeAt(i) - 97] += 1;",
  "    if (i >= m) {",
  "      window[s.charCodeAt(i - m) - 97] -= 1;",
  "    }",
  "    if (i >= m - 1 && window.every((v, k) => v === need[k])) {",
  "      res.push(i - m + 1);",
  "    }",
  "  }",
  "  return res;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def find_anagrams_brute(s, p):",
  "    m, n = len(p), len(s)",
  "    target = sorted(p)",
  "    res = []",
  "    for start in range(n - m + 1):",
  "        piece = sorted(s[start:start + m])",
  "        if piece == target:",
  "            res.append(start)",
  "    return res",
].join("\n");

const JS_CONTRAST = [
  "function findAnagramsBrute(s, p) {",
  "  const m = p.length;",
  "  const n = s.length;",
  "  const target = p.split('').sort().join('');",
  "  const res = [];",
  "  for (let start = 0; start <= n - m; start += 1) {",
  "    const piece = s.slice(start, start + m).split('').sort().join('');",
  "    if (piece === target) {",
  "      res.push(start);",
  "    }",
  "  }",
  "  return res;",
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

/* ------------------------------ 视觉载荷 ------------------------------ */

function letterIndex(ch) {
  return ch.charCodeAt(0) - 97;
}

function windowVisual(s, i, start, m, need, win, matches, res) {
  const items = s.split("").map((ch, idx) => {
    let state = "idle";
    if (idx === i) state = "active";
    else if (start >= 0 && idx >= start && idx <= i) state = "done";
    return { value: ch, state, label: String(idx) };
  });
  const pointers = i >= 0 ? [{ index: i, name: "right", color: "b" }] : [];
  if (start >= 0) pointers.push({ index: start, name: "left", color: "a" });
  const letters = Object.keys(need).sort();
  return {
    type: "array",
    items,
    pointers,
    windowRange: start >= 0 ? { start, end: i, label: `定长窗口 ${m}，匹配 ${matches}/${letters.length}` } : null,
    auxRows: [
      {
        title: "need",
        items: letters.map((ch) => ({ value: `${ch}:${need[ch]}`, state: "idle" })),
      },
      {
        title: "window",
        items: letters.map((ch) => ({
          value: `${ch}:${win[ch] || 0}`,
          state: (win[ch] || 0) === need[ch] ? "done" : "swap",
        })),
      },
      {
        title: "答案",
        items: res.length ? res.map((v) => ({ value: String(v), state: "done" })) : [{ value: "[]", state: "idle" }],
      },
    ],
  };
}

function countVisual(p, need, win, hot) {
  const letters = Object.keys(need).sort();
  return {
    type: "hash-map",
    buckets: letters.map((ch) => ({
      key: ch,
      items: [
        { key: "need", value: String(need[ch]), state: "idle" },
        { key: "window", value: String(win[ch] || 0), state: (win[ch] || 0) === need[ch] ? "done" : "swap" },
      ],
      state: ch === hot ? "active" : "idle",
    })),
    hotKey: hot,
    sidePanel: [
      { label: "need 总数", value: String(Object.values(need).reduce((a, b) => a + b, 0)), state: "idle" },
      { label: "window 总数", value: String(Object.values(win).reduce((a, b) => a + b, 0)), state: "active" },
      { label: "不同字母数", value: String(letters.length), state: "done" },
    ],
    capacity: 8,
  };
}

/* ------------------------------ trace：定长窗口计数 ------------------------------ */

function traceSteps(data) {
  const s = data.s;
  const p = data.p;
  const n = s.length;
  const m = p.length;
  const steps = [];
  const need = {};
  const win = {};
  for (const ch of p) need[ch] = (need[ch] || 0) + 1;
  const letters = Object.keys(need).sort();
  const res = [];
  let matches = 0;
  let quizDone = false;

  const countMatches = () => letters.filter((ch) => (win[ch] || 0) === need[ch]).length;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：统计 p 的字符需求",
    description: `s="${s}" 共 ${n} 个字符，p="${p}" 共 ${m} 个字符；need 初始为空，定长窗口长度固定为 ${m}。`,
    codeLines: { py: [lineOf(PY_T, "m, n = len(p)")], js: [lineOf(JS_T, "const m = p.length")] },
    variables: [
      { name: "n / m", value: `${n} / ${m}`, changed: true },
      { name: "need", value: "{}", changed: false },
      { name: "答案", value: "[]", changed: false },
    ],
    visual: windowVisual(s, -1, -1, m, need, win, 0, res),
  });

  for (const ch of letters) {
    push({
      title: `need['${ch}'] = ${need[ch]}`,
      description: `p 中字符 '${ch}' 出现 ${need[ch]} 次，窗口里也必须恰好出现 ${need[ch]} 次，这个字符才算匹配。`,
      codeLines: { py: [lineOf(PY_T, "need[ord(ch)")], js: [lineOf(JS_T, "need[ch.charCodeAt")] },
      variables: [
        { name: "ch", value: ch, changed: true },
        { name: "need", value: `{${letters.map((k) => `${k}:${need[k]}`).join(",")}}`, changed: true },
      ],
      visual: windowVisual(s, -1, -1, m, need, win, 0, res),
    });
  }

  for (let i = 0; i < n; i += 1) {
    const inCh = s[i];
    win[inCh] = (win[inCh] || 0) + 1;
    matches = countMatches();
    push({
      title: `i=${i}：'${inCh}' 进入窗口`,
      description: `窗口右端扩展到 ${i}，'${inCh}' 的计数变成 ${win[inCh]}；need 中 '${inCh}' 需要 ${need[inCh] || 0} 个，当前匹配 ${matches}/${letters.length} 个字符。`,
      codeLines: { py: [lineOf(PY_T, "window[ord(s[i])")], js: [lineOf(JS_T, "window[s.charCodeAt(i)")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "进入", value: inCh, changed: true },
        { name: "匹配字符数", value: `${matches}/${letters.length}`, changed: true },
      ],
      visual: windowVisual(s, i, Math.max(0, i - m + 1), m, need, win, matches, res),
    });

    if (i >= m) {
      const outCh = s[i - m];
      win[outCh] -= 1;
      matches = countMatches();
      push({
        title: `i=${i}：'${outCh}' 离开窗口`,
        description: `窗口长度必须保持 ${m}，所以把下标 ${i - m} 的 '${outCh}' 计数减 1，变成 ${win[outCh]}；匹配字符数更新为 ${matches}/${letters.length}。`,
        codeLines: { py: [lineOf(PY_T, "window[ord(s[i - m])")], js: [lineOf(JS_T, "window[s.charCodeAt(i - m)")] },
        variables: [
          { name: "移出下标", value: String(i - m), changed: true },
          { name: "离开", value: outCh, changed: true },
          { name: "匹配字符数", value: `${matches}/${letters.length}`, changed: true },
        ],
        visual: windowVisual(s, i, i - m + 1, m, need, win, matches, res),
      });
    }

    if (i >= m - 1) {
      const start = i - m + 1;
      const hit = matches === letters.length;
      if (hit) res.push(start);
      const frame = {
        title: hit ? `窗口 [${start}, ${i}] 命中，答案加入 ${start}` : `窗口 [${start}, ${i}] 不匹配`,
        description: hit
          ? `窗口 "${s.slice(start, i + 1)}" 的计数与 need 完全一致，是 p 的异位词，答案追加 ${start}，当前答案 [${res.join(", ")}]。`
          : `窗口 "${s.slice(start, i + 1)}" 有 ${matches}/${letters.length} 个字符计数匹配，还差 ${letters.length - matches} 个，不记录。`,
        codeLines: { py: [lineOf(PY_T, "if i >= m - 1")], js: [lineOf(JS_T, "if (i >= m - 1")] },
        variables: [
          { name: "窗口起点", value: String(start), changed: true },
          { name: "匹配字符数", value: `${matches}/${letters.length}`, changed: true },
          { name: "答案", value: `[${res.join(",")}]`, changed: hit },
        ],
        visual: windowVisual(s, i, start, m, need, win, matches, res),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `窗口 [${start}, ${i}] 匹配了 ${matches}/${letters.length} 个字符，下一步应该？`,
          options: ["继续右移窗口", "清空答案", "把 i 退回 0"],
          answerIndex: 0,
          explanation: "定长窗口每轮先右扩一格、再左缩一格，匹配与不匹配都继续滑动，直到遍历完 s。",
        };
        quizDone = true;
      }
      push(frame);
    }
  }

  for (const start of res) {
    const piece = s.slice(start, start + m).split("").sort().join("");
    const target = p.split("").sort().join("");
    push({
      title: `回验答案 ${start}：排序后 "${piece}" 与 p 的 "${target}" 比较`,
      description: `把命中窗口 "${s.slice(start, start + m)}" 排序得到 "${piece}"，p 排序得到 "${target}"，两者${piece === target ? "一致" : "不一致"}，答案 ${start} 得到二次确认。`,
      codeLines: { py: [lineOf(PY_T, "res.append")], js: [lineOf(JS_T, "res.push")] },
      variables: [
        { name: "start", value: String(start), changed: true },
        { name: "排序后窗口", value: piece, changed: true },
        { name: "排序后 p", value: target, changed: false },
      ],
      visual: windowVisual(s, start + m - 1, start, m, need, win, matches, res),
    });
  }

  push({
    title: "扫描结束：返回全部起点",
    description: `遍历完 ${n} 个字符，共匹配 ${res.length} 个起点 [${res.join(", ")}]；每个窗口只进出各一次，总操作 O(n)。`,
    codeLines: { py: [lineOf(PY_T, "return res")], js: [lineOf(JS_T, "return res;")] },
    variables: [
      { name: "答案", value: `[${res.join(",")}]`, changed: true },
      { name: "答案个数", value: String(res.length), changed: true },
    ],
    visual: windowVisual(s, n - 1, n - m, m, need, win, matches, res),
  });

  return steps;
}

/* ------------------------------ contrast：暴力逐段排序 ------------------------------ */

function contrastSteps(data) {
  const s = data.s;
  const p = data.p;
  const n = s.length;
  const m = p.length;
  const steps = [];
  const target = p.split("").sort().join("");
  const res = [];
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：把 p 排序作为基准",
    description: `p="${p}" 排序后为 "${target}"；暴力法对 s 的每个长度为 ${m} 的窗口排序后与之比较，共 ${n - m + 1} 个窗口。`,
    codeLines: { py: [lineOf(PY_C, "target = sorted(p)")], js: [lineOf(JS_C, "const target")] },
    variables: [
      { name: "target", value: target, changed: true },
      { name: "窗口数", value: String(n - m + 1), changed: true },
    ],
    visual: countVisual(p, Object.fromEntries([...p].map((ch) => [ch, (p.split(ch).length - 1)])), {}, ""),
  });

  for (let start = 0; start <= n - m; start += 1) {
    const piece = s.slice(start, start + m);
    const sortedPiece = piece.split("").sort().join("");
    push({
      title: `窗口 ${start}："${piece}" 排序为 "${sortedPiece}"`,
      description: `取出 s[${start}..${start + m - 1}] = "${piece}"，排序后 "${sortedPiece}"；排序成本约 ${m} log ${m}，每个窗口都要重做。`,
      codeLines: { py: [lineOf(PY_C, "piece = sorted")], js: [lineOf(JS_C, "const piece")] },
      variables: [
        { name: "start", value: String(start), changed: true },
        { name: "窗口", value: piece, changed: true },
        { name: "排序后", value: sortedPiece, changed: true },
      ],
      visual: countVisual(p, Object.fromEntries([...p].map((ch) => [ch, (p.split(ch).length - 1)])), Object.fromEntries([...piece].map((ch) => [ch, (piece.split(ch).length - 1)])), ""),
    });
    const hit = sortedPiece === target;
    if (hit) res.push(start);
    const frame = {
      title: hit ? `窗口 ${start} 命中，记录` : `窗口 ${start} 不匹配`,
      description: hit
        ? `"${sortedPiece}" 与 "${target}" 相同，说明 "${piece}" 是 p 的异位词，记录 ${start}，答案 [${res.join(", ")}]。`
        : `"${sortedPiece}" 与 "${target}" 不同，字符计数不一致，跳过 ${start}。`,
      codeLines: { py: [lineOf(PY_C, "if piece == target")], js: [lineOf(JS_C, "if (piece === target)")] },
      variables: [
        { name: "start", value: String(start), changed: false },
        { name: "命中", value: hit ? "是" : "否", changed: true },
        { name: "答案", value: `[${res.join(",")}]`, changed: hit },
      ],
      visual: countVisual(p, Object.fromEntries([...p].map((ch) => [ch, (p.split(ch).length - 1)])), Object.fromEntries([...piece].map((ch) => [ch, (piece.split(ch).length - 1)])), hit ? p[0] : ""),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `窗口 "${piece}" 排序后是 "${sortedPiece}"，基准是 "${target}"，下一步？`,
        options: ["比较后继续下一个窗口", "直接返回", "把窗口扩大一格"],
        answerIndex: 0,
        explanation: "暴力法必须检查所有窗口才能收集全部答案，命中与否都继续。",
      };
      quizDone = true;
    }
    push(frame);
  }

  push({
    title: "暴力结束：答案是所有命中起点",
    description: `共比较 ${n - m + 1} 个窗口，得到 [${res.join(", ")}]；每个窗口排序 O(m log m)，总 O(n·m log m)，而计数窗口只需 O(n)。`,
    codeLines: { py: [lineOf(PY_C, "return res")], js: [lineOf(JS_C, "return res;")] },
    variables: [
      { name: "答案", value: `[${res.join(",")}]`, changed: true },
      { name: "比较次数", value: String(n - m + 1), changed: true },
    ],
    visual: countVisual(p, Object.fromEntries([...p].map((ch) => [ch, (p.split(ch).length - 1)])), {}, ""),
  });

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="定长窗口一进一出">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "cbaebabacd"，p = "abc"，窗口长度固定 3</text>
  <rect x="60" y="96" width="50" height="50" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="85" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">c</text>
  <rect x="120" y="96" width="50" height="50" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="145" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">b</text>
  <g data-hotspot="hs-out">
    <rect x="180" y="96" width="50" height="50" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="205" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">a</text>
    <text x="205" y="86" text-anchor="middle" font-size="11" fill="var(--algo-ptr-a)">left 移出</text>
  </g>
  <rect x="240" y="96" width="50" height="50" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="265" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">e</text>
  <rect x="300" y="96" width="50" height="50" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="325" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">b</text>
  <g data-hotspot="hs-in">
    <rect x="360" y="96" width="50" height="50" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="385" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">a</text>
    <text x="385" y="86" text-anchor="middle" font-size="11" fill="var(--algo-ptr-b)">right 进入</text>
  </g>
  <g data-hotspot="hs-need">
    <rect x="60" y="190" width="300" height="60" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="210" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">need = { a:1, b:1, c:1 }</text>
    <text x="210" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">p 的每个字符各需 1 个</text>
  </g>
  <g data-hotspot="hs-valid">
    <rect x="390" y="190" width="310" height="60" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="545" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">window = { a:2, b:2, e:1 }</text>
    <text x="545" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">匹配 1/3 个字符：只有 b 相等</text>
  </g>
  <g data-hotspot="hs-match">
    <rect x="60" y="276" width="640" height="50" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">当 3/3 个字符都匹配时，窗口起点 i-3+1 就是答案；本例答案 [0, 6]</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="计数差与 valid">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">用 valid 记录“计数恰好相等的字符个数”</text>
  <g data-hotspot="hs-diff-zero">
    <rect x="40" y="80" width="210" height="80" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="145" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">need=window</text>
    <text x="145" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">差值为 0，该字符计入 valid</text>
    <text x="145" y="148" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：b 两边都是 1</text>
  </g>
  <g data-hotspot="hs-diff-pos">
    <rect x="275" y="80" width="210" height="80" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">window &gt; need</text>
    <text x="380" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">多进了字符，valid 不加</text>
    <text x="380" y="148" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：a 窗口 2、需要 1</text>
  </g>
  <g data-hotspot="hs-diff-neg">
    <rect x="510" y="80" width="210" height="80" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="615" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">window &lt; need</text>
    <text x="615" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">还缺字符，valid 不加</text>
    <text x="615" y="148" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：c 窗口 0、需要 1</text>
  </g>
  <g data-hotspot="hs-valid-count">
    <rect x="40" y="196" width="330" height="70" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="205" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">valid = 1（只有 b 相等）</text>
    <text x="205" y="246" text-anchor="middle" font-size="11" fill="var(--text-secondary)">valid == 不同字母数 3 时才命中</text>
  </g>
  <g data-hotspot="hs-match-index">
    <rect x="390" y="196" width="330" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="555" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">命中起点 = right - m + 1</text>
    <text x="555" y="246" text-anchor="middle" font-size="11" fill="var(--text-secondary)">right=8、m=3 时起点为 6</text>
  </g>
  <g data-hotspot="hs-wrong-window">
    <rect x="40" y="286" width="680" height="44" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="380" y="313" text-anchor="middle" font-size="12" fill="var(--text-primary)">易错：进入和移出的顺序要“先加后减”，否则窗口会短暂变成 m+1 长</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="计数窗口线性做法">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">计数窗口：每个字符进出各一次，O(n)</text>
  <g data-hotspot="hs-linear-cost">
    <rect x="40" y="76" width="680" height="76" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">n=10 时最多 10 次进入 + 8 次移出 = 18 次计数操作</text>
    <text x="380" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">与 p 的长度无关（p 固定时），只随 n 线性增长</text>
    <text x="380" y="144" text-anchor="middle" font-size="11" fill="var(--text-muted)">比较只需要看 valid 是否等于不同字母数</text>
  </g>
  <g data-hotspot="hs-compare-cost">
    <rect x="40" y="176" width="330" height="76" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="205" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">每步比较成本 O(1)</text>
    <text x="205" y="226" text-anchor="middle" font-size="11" fill="var(--text-secondary)">维护 valid 计数器，相等字符数</text>
    <text x="205" y="244" text-anchor="middle" font-size="11" fill="var(--text-muted)">不必逐字符比较 26 个桶</text>
  </g>
  <g data-hotspot="hs-space-cost">
    <rect x="390" y="176" width="330" height="76" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="555" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(字符集)</text>
    <text x="555" y="226" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个长度 26 的计数数组</text>
    <text x="555" y="244" text-anchor="middle" font-size="11" fill="var(--text-muted)">外加答案列表 O(答案数)</text>
  </g>
  <g data-hotspot="hs-slide-rule">
    <rect x="40" y="276" width="680" height="50" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">窗口规则：i 进入；i ≥ m 时移出 i-m；i ≥ m-1 时判 valid 并记录 i-m+1</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="暴力逐段排序">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">暴力：每个窗口排序后与排序后的 p 比较</text>
  <g data-hotspot="hs-sort-each">
    <rect x="40" y="76" width="680" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个窗口都执行一次排序：O(m log m)</text>
    <text x="380" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=10、m=3 时有 8 个窗口，共约 8 × 3 log 3 次比较</text>
  </g>
  <g data-hotspot="hs-sort-total">
    <rect x="40" y="170" width="330" height="76" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="205" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">总时间 O(n·m log m)</text>
    <text x="205" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">m 接近 n 时退化到 O(n² log n)</text>
    <text x="205" y="238" text-anchor="middle" font-size="11" fill="var(--text-muted)">重复排序了大量相同字符</text>
  </g>
  <g data-hotspot="hs-sort-reuse">
    <rect x="390" y="170" width="330" height="76" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="555" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">可复用的信息</text>
    <text x="555" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相邻窗口只差一进一出</text>
    <text x="555" y="238" text-anchor="middle" font-size="11" fill="var(--text-muted)">计数数组增量更新即可</text>
  </g>
  <g data-hotspot="hs-sort-space">
    <rect x="40" y="270" width="680" height="56" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间：每个窗口的排序副本 O(m)，不保存中间结果</text>
    <text x="380" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">与计数窗口的 O(26) 空间形成对比</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0438",
  number: 438,
  title: "找到字符串中所有字母异位词",
  difficulty: "中等",
  categoryId: "sliding-window",
  order: 9,
  oneLiner: "窗口长度固定为 p 的长度，一进一出维护字符计数，计数与 p 全等时记录起点。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定字符串 s 和 p，找出 s 中所有是 p 的<strong>字母异位词</strong>的子串起始下标。异位词指字母组成完全相同、只是顺序不同的字符串，例如 \"abc\" 的异位词有 \"bca\"、\"cab\" 等。答案按升序返回所有起点，子串长度必须等于 p 的长度。</p><p>关键点：窗口长度固定，所以每次滑动都是“右进一个、左出一个”，计数数组只需增量更新，不需要重新统计整段。</p>",
    examples: [
      {
        input: "s = \"cbaebabacd\", p = \"abc\"",
        output: "[0, 6]",
        explanation:
          "下标 0 的子串 \"cba\" 与下标 6 的子串 \"bac\" 都恰好含一个 a、一个 b、一个 c，是 \"abc\" 的异位词；其余窗口计数不同。",
      },
      {
        input: "s = \"abab\", p = \"ab\"",
        output: "[0, 1, 2]",
        explanation:
          "长度为 2 的窗口分别是 \"ab\"、\"ba\"、\"ab\"，而 \"ba\" 也是 \"ab\" 的异位词，所以三个起点全部命中，这是“看起来不像但全中”的反直觉例子。",
      },
      {
        input: "s = \"aaaa\", p = \"aa\"",
        output: "[0, 1, 2]",
        explanation:
          "所有窗口都是 \"aa\"，与 p 计数完全一致；说明重复字符不会导致漏判，答案数量是 n-m+1 = 3。",
      },
    ],
    constraints: [
      "1 <= s.length, p.length <= 3 * 10^4：长度上万时，每个窗口重新排序的 O(n·m log m) 会超时，需要 O(n) 的计数滑动窗口。",
      "s 和 p 仅由小写英文字母组成：字符集只有 26 个，可以用长度为 26 的计数数组，空间是常数。",
      "p 可能比 s 长：此时不可能有匹配窗口，应直接返回空数组，代码要先判断。",
      "答案要求返回所有起点且按升序：从左到右滑动窗口，天然按升序收集。",
      "异位词要求长度相同：窗口长度必须固定为 p.length，不能用普通伸缩窗口。",
    ],
    terms: [
      "异位词：字符计数完全相同、顺序可不同的两个字符串。",
      "定长窗口：窗口长度固定为 m，每次右进一个、左出一个。",
      "valid：计数恰好相等的字符种类数，等于 p 的不同字母数时窗口命中。",
      "need / window：p 的目标计数与当前窗口计数两个数组。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：题目说“所有异位词、子串、长度相同”，异位词只和字符计数有关，窗口长度又固定，典型的定长滑动窗口 + 计数数组。",
    "第 2 层 · 不变量（invariant）：窗口 [i-m+1, i] 的计数数组恰好是 s 这一段各字符出现次数；每轮先加入 s[i]、再移除 s[i-m]，长度永远保持 m。valid 记录 need 与 window 相等的字符种类数。",
    "第 3 层 · 结构（structure）：need[26] + window[26] + valid 计数器 + 答案数组。每步 O(1) 更新 valid：某字符计数变化前后分别判断是否相等，相等则加减 1。",
  ],

  analogyHtml:
    "<p>生活类比：你拿着一张配料表（p）在长长的流水线（s）上逐段检查每盒点心。盒子长度固定，每次只往前挪一格：新的一盒进来、最旧的一盒出去，你只需要更新“每种配料现在有多少”，而不用把整盒重新拆开数一遍。当每种配料的数量与配料表完全一致时，就记下这一盒的起始位置。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：逐窗口排序</div><div class=\"compare-body\"><ul><li>对每个起点截取 m 个字符，排序后与排序后的 p 比较。</li><li>时间 O(n·m log m)，m 接近 n 时接近 O(n² log n)。</li><li>相邻窗口有 m-1 个字符完全相同，排序结果却被反复重算，冗余极大。</li></ul><div class=\"compare-highlight\">冗余来源：没有复用上一个窗口的字符计数。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：定长计数窗口</div><div class=\"compare-body\"><ul><li>维护 need、window 两个 26 长计数数组和 valid 计数器。</li><li>每次滑动只做一次加一、一次减一，比较 O(1)，总时间 O(n)。</li><li>空间 O(26) = O(1)，答案列表除外。</li></ul><div class=\"compare-highlight\">优化依据：窗口只移动一格，计数数组可以增量更新，异位词判定就是计数相等。</div></div></div>",

  insightHtml:
    "<p>状态定义：window[c] 是当前长度为 m 的窗口内字符 c 的出现次数，need[c] 是 p 中 c 的出现次数，valid 是满足 window[c] == need[c] 的字符种类数。</p><p>转移规则：i 从 0 到 n-1，(1) 加入 s[i]：若加之前 window[c] == need[c]，valid 减 1；加之后若相等，valid 加 1。(2) 当 i >= m，移除 s[i-m]，同样在变化前后比较是否相等来调整 valid。(3) 当 i >= m-1 且 valid == need 中不同字母数时，起点 i-m+1 命中。</p><p>为什么有效：异位词的充要条件是长度相同且每个字符计数相同。窗口长度永远是 m，所以只需检查计数；valid 把“逐字符比较 26 个桶”压缩成 O(1) 的一次判断。</p>",

  proofHtml:
    "<p>初始化：need 由 p 统计得到；window 为空；valid=0；i 从 0 开始。</p><p>保持：每轮加入 s[i]，窗口右端扩展一格；若 i >= m 再移除 s[i-m]，窗口左端收缩一格，长度恒为 m。valid 在每次计数变化前后比较“是否与 need 相等”，因此始终等于当前相等字符的种类数，不多不少。</p><p>终止：i 遍历完 s。对任意起点 start，当 i = start+m-1 时窗口恰好是 s[start..start+m-1]；它被记录当且仅当 valid 等于不同字母数，即所有字符计数都相等，也就是它是 p 的异位词。因此记录的集合恰好是全部答案，且按 start 升序。</p>",

  walkthroughHtml:
    "<ol><li>s=\"cbaebabacd\"，p=\"abc\"，need={a:1,b:1,c:1}，不同字母数 3。</li><li>i=0 'c'：window={c:1}，valid=1；i=1 'b'：valid=2；i=2 'a'：valid=3，窗口 \"cba\" 命中，记录 0。</li><li>i=3 'e'：加入 e，valid 仍 3；移除 s[0]='c'，window 里 c 变成 0，valid 降为 2。</li><li>i=4 'b'：加入后 b=2，valid 降为 1；移除 s[1]='b'，b 回到 1，valid 升回 2。</li><li>i=5 'a'：加入后 a=2，valid 降为 1；移除 s[2]='a'，a 回到 1，valid 升回 2。</li><li>i=6 'b'：加入后 b=2，valid 降为 1；移除 s[3]='e'，e 变成 0，valid 不变（e 不在 need 中）。</li><li>i=7 'a'：加入后 a=2，valid 降为 1；移除 s[4]='b'，b 回到 1，valid 升回 2。</li><li>i=8 'c'：加入后 c=1，valid 升为 3，窗口 \"bac\" 命中，记录 6；i=9 'd' 之后窗口不再相等。最终答案 [0, 6]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（26 个计数桶）",
    best: "O(n)：即使第一个窗口就命中也要滑完。",
    worst: "O(n)：每个字符进入一次、离开一次。",
    amortized: "O(n)：valid 的增减都是常数操作。",
    reason: "i 走 n 步，每步常数次数组访问；need 和 window 各 26 个整数，与 n 无关。答案列表最多 O(n) 个起点。",
    prerequisites: ["字符集有限", "窗口长度固定", "异位词等价于计数相等"],
    signals: ["定长窗口", "字母计数一致", "一进一出", "找所有位置"],
  },

  figures: [
    {
      id: "fig-fixed-window",
      title: "定长窗口：一进一出与 valid",
      instruction: "切换“窗口视角 / 计数差”两个视角，点击热点查看 need、window 与 valid 的关系，并拖动前后对比滑杆观察窗口滑动一格。",
      caption: "窗口长度固定为 p 的长度，计数相等即异位词。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-window",
          label: "窗口视角：一进一出",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-in",
              title: "right 进入的字符",
              detail: "i=5 时 'a' 进入窗口，window['a'] 从 1 变 2。进入前若它已等于 need，valid 要减 1；进入后若重新相等，valid 再加 1，保证计数器始终准确。若进入的字符不在 need 中，valid 完全不受影响，例如 'e' 进出时计数器不变。",
            },
            {
              id: "hs-out",
              title: "left 移出的字符",
              detail: "窗口长度固定 3，i=5 时要移除下标 2 的 'a'，window['a'] 从 2 回到 1。移出同样要在计数变化前后比较 need，否则 valid 会多算或少算；移出顺序与进入顺序对称，二者共同保证窗口计数始终等于 s 这一段真实计数。",
            },
            {
              id: "hs-need",
              title: "need 目标计数",
              detail: "need 由 p 统计：a、b、c 各 1 个。它是整个算法的基准，不随窗口移动而变化；窗口必须与它逐项相等，而不是总数相等。",
            },
            {
              id: "hs-valid",
              title: "valid 匹配种类数",
              detail: "valid 表示有多少种字符的窗口计数恰好等于 need。图示窗口只有 b 相等，valid=1；当 valid=3（等于不同字母数）时窗口才是异位词。",
            },
            {
              id: "hs-match",
              title: "命中与答案",
              detail: "valid=3 时窗口起点 = i-m+1。i=2 时起点 0，i=8 时起点 6，所以答案是 [0, 6]；答案天然升序，因为 i 单调递增。两个命中窗口分别是 \"cba\" 与 \"bac\"，都恰好含 a、b、c 各一个。",
            },
          ],
          beforeAfter: {
            beforeLabel: "滑动前",
            afterLabel: "滑动后",
            sliderLabel: "拖动滑杆对比窗口滑动一格前后",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"滑动前\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">滑动前：窗口 [2,4] = \"aeb\" 不匹配</text><rect x=\"180\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"210\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">a</text><rect x=\"260\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"290\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">e</text><rect x=\"340\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"370\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">b</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">window = {a:1, e:1, b:1}，valid=2（a、b 相等，e 不在 need）</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"滑动后\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">滑动后：窗口 [3,5] = \"eba\"，加入 a、移出 a</text><rect x=\"180\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\" stroke-dasharray=\"5 4\"/><text x=\"210\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-muted)\">a</text><rect x=\"260\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"290\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">e</text><rect x=\"340\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"370\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">b</text><rect x=\"420\" y=\"130\" width=\"60\" height=\"60\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\"/><text x=\"450\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">a</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">window = {e:1, b:1, a:1}，valid 仍为 2，窗口长度保持 3</text></svg>",
          },
        },
        {
          id: "mode-count-diff",
          label: "计数差：valid 如何变化",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-diff-zero",
              title: "差值为 0",
              detail: "window[c] == need[c] 时该字符计入 valid。例如 b 在窗口和 p 中都出现 1 次，它贡献 1；一旦窗口里 b 变成 2，差值不再是 0，valid 立刻减 1。只有 need 中所有字母的差值都为 0，窗口才是异位词。",
            },
            {
              id: "hs-diff-pos",
              title: "窗口计数偏多",
              detail: "window[c] > need[c]，说明窗口里该字符多了，valid 不计入。常见于刚加入一个 need 中已有的字符、但还没来得及移出旧字符的瞬间，例如 need[a]=1、window[a]=2 时差值为 +1。",
            },
            {
              id: "hs-diff-neg",
              title: "窗口计数偏少",
              detail: "window[c] < need[c]，说明还缺字符，valid 也不计入。初始窗口还没建满时大量字符处于这个状态，随着右扩逐步补齐；例如 need[c]=1、window[c]=0 时差值为 -1，至少还差 1 个 c 才能相等。",
            },
            {
              id: "hs-valid-count",
              title: "valid 总数",
              detail: "valid 等于三类中“差值恰好为 0”的字符个数。只有 valid 等于 need 中不同字母数（本例 a、b、c 共 3 种）时，窗口才与 p 计数完全一致。",
            },
            {
              id: "hs-match-index",
              title: "命中的起点",
              detail: "起点 = right - m + 1。right=8、m=3 时起点 6，对应子串 s[6..8]=\"bac\"；若 right=2、m=3，则起点为 0，对应 s[0..2]。起点公式与窗口范围一一对应，且保证答案按升序产生，例如本例最终答案为 [0, 6]。",
            },
            {
              id: "hs-wrong-window",
              title: "顺序易错点",
              detail: "每轮要先加入 s[i] 再移除 s[i-m]，窗口长度才是 m；若先移除再加入，中间会出现长度 m-1 的瞬间，valid 的判断时机会错位并漏掉答案。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-window-vs-brute",
      title: "计数窗口 vs 逐段排序",
      instruction: "切换“计数窗口 / 暴力排序”视角，点击热点比较两种做法的成本与可复用信息。",
      caption: "同样是找异位词，计数窗口 O(n)，逐段排序 O(n·m log m)。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-count",
          label: "计数窗口：O(n)",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-linear-cost",
              title: "线性操作数",
              detail: "n=10 时最多 10 次进入 + 8 次移出 = 18 次计数操作，与 p 的长度无关；n 翻倍操作数也只翻倍，严格线性。对比暴力：n=10、m=3 时排序约 40 次字符比较，计数窗口只要 18 次数组加减。",
            },
            {
              id: "hs-compare-cost",
              title: "O(1) 比较",
              detail: "用 valid 计数器后，每步只比较 valid 与不同字母数，不需要逐桶比较 26 次；26 次全比与 1 次整数比较的常数相差 26 倍，这是把 O(26n) 压成 O(n) 的关键常数优化。",
            },
            {
              id: "hs-space-cost",
              title: "空间常数",
              detail: "两个 26 长数组和几个整数，与输入规模无关；即便 n=30000，52 个计数格子也不会增长。答案列表最多 n-m+1 个起点，属于输出空间。",
            },
            {
              id: "hs-slide-rule",
              title: "窗口三条规则",
              detail: "i 进入；i ≥ m 时移出 i-m；i ≥ m-1 时判断并记录 i-m+1。三条规则顺序固定，缺一不可；若写成“先移出再加”，i=m-1 的第一个窗口会少一个字符，起点 0 的答案会被漏掉。",
            },
          ],
        },
        {
          id: "mode-brute",
          label: "暴力：逐段排序",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-sort-each",
              title: "每窗排序",
              detail: "n=10、m=3 时有 8 个窗口，每个窗口排序约 3 log 3 次比较，共约 8×5=40 次；m=100 时单个窗口就要约 700 次比较。排序的字符大多与上一窗口重复，真正变化的只有进出两个字符。",
            },
            {
              id: "hs-sort-total",
              title: "总复杂度",
              detail: "O(n·m log m)：m 接近 n 时退化到 O(n² log n)。n=30000、m=15000 时约 6.5 亿次比较，而计数窗口只需约 3 万次数组加减，相差约 2 万倍；n 和 m 同时翻倍时工作量约变 4 倍，这就是平方级增长的直观来源。",
            },
            {
              id: "hs-sort-reuse",
              title: "可复用的信息",
              detail: "相邻窗口只差一进一出，排序却把 m-1 个共同字符全部重排；计数数组只需两次加减就能复用这些信息，这正是优化的来源。",
            },
            {
              id: "hs-sort-space",
              title: "空间对比",
              detail: "排序副本每次 O(m)，但不保存中间结果；计数窗口固定 O(26)。两者空间都不大，差距主要体现在时间上：n=30000 时一个约 3 万次操作、另一个约 6.5 亿次。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-count-window",
      title: "定长窗口：need / window 计数，valid 判定",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示找到所有异位词的主解法：先统计 p 的 need，再用长度为 p.length 的窗口在 s 上滑动，右进左出并维护 valid，valid 等于不同字母数时记录起点。每帧显示窗口范围、need 与 window 两行计数和答案，最后回验每个答案。与 contrast 场景相比，本场景是 O(n) 的最优做法。",
      presets: [
        { label: "常规：cbaebabacd|abc", value: "cbaebabacd|abc", explanation: "LeetCode 原样例，答案 [0,6]，窗口经历多次命中与非命中。" },
        { label: "边界：aaaa|aa", value: "aaaa|aa", explanation: "全部字符相同，每个窗口都命中，答案 [0,1,2]；重点观察计数相等时 valid 恒为 1。" },
        { label: "反直觉：abab|ab", value: "abab|ab", explanation: "看起来只有 \"ab\" 命中，但 \"ba\" 也是异位词，所以 [0,1,2] 全中。" },
      ],
      inputHint: {
        hint: "输入格式为 s|p，两段都只含小写字母，例如：cbaebabacd|abc",
        placeholder: "例如：cbaebabacd|abc",
        example: "cbaebabacd|abc",
        limits: "s 1~40 个字符、p 1~10 个字符且 p 不长于 s；空段、大写、符号、超长输入返回 ok:false。",
      },
      parseInput: parseLc0438Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "取出 p 与 s 的长度。",
          3: "p 比 s 长时不可能匹配。",
          5: "need 是 26 个字母的目标计数。",
          6: "window 是当前窗口计数。",
          8: "统计 p 中每个字符出现次数。",
          10: "i 是窗口右端。",
          11: "新字符进入窗口。",
          12: "窗口超过 m 时开始移出。",
          13: "移出左端字符。",
          14: "长度已满且计数全等时命中。",
          15: "记录窗口起点。",
        },
        js: {
          2: "p 的长度即窗口长度。",
          4: "p 更长直接返回空。",
          5: "目标计数数组。",
          6: "窗口计数数组。",
          8: "统计 need。",
          11: "右端逐格前进。",
          12: "加入当前字符。",
          13: "判断是否需要移出。",
          14: "移出 i-m 位置。",
          16: "逐桶比较计数的简洁写法。",
          17: "记录命中起点。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：窗口长度恒为 m，valid 等于 window 与 need 计数相等的字符种类数；答案中的起点都满足计数完全一致。",
      quizPromptCount: 1,
      ariaLabel: "字母异位词定长窗口动画舞台：字符数组、窗口范围、need 与 window 计数行。",
    },
    {
      id: "scene-contrast-brute-sort",
      title: "对照：暴力逐段排序比较",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "演示暴力解法：对每个长度为 m 的窗口取子串、排序，再与排序后的 p 比较，相等就记录起点。每帧显示窗口内容、排序结果与字符计数面板，最后汇总比较次数，说明它为什么是 O(n·m log m) 以及计数窗口复用了哪些信息。",
      presets: [
        { label: "常规：cbaebabacd|abc", value: "cbaebabacd|abc", explanation: "8 个窗口逐个排序比较，答案 [0,6]，与计数窗口一致。" },
        { label: "边界：aaaa|aa", value: "aaaa|aa", explanation: "每个窗口排序后都是 \"aa\"，全部命中，答案 [0,1,2]。" },
        { label: "反直觉：abab|ab", value: "abab|ab", explanation: "排序后 \"ab\" 与 \"ba\" 都变成 \"ab\"，三个窗口全中，说明异位词不看顺序。" },
      ],
      inputHint: {
        hint: "输入格式为 s|p，例如：abab|ab",
        placeholder: "例如：abab|ab",
        example: "abab|ab",
        limits: "s 1~40、p 1~10 且 p 不长于 s；非法输入返回 ok:false。",
      },
      parseInput: parseLc0438Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "取出两段长度。",
          3: "p 排序作为基准。",
          5: "枚举所有窗口起点。",
          6: "截取窗口并排序。",
          7: "排序结果相等即异位词。",
          8: "记录起点。",
        },
        js: {
          2: "窗口长度。",
          4: "排序后的 p 作为基准字符串。",
          6: "枚举起点。",
          7: "截取并排序窗口。",
          8: "字符串相等即命中。",
          9: "记录起点。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：每个窗口都被完整排序并与同一基准比较，命中集合与异位词定义等价。",
      quizPromptCount: 1,
      ariaLabel: "暴力排序对照舞台：窗口字符、排序结果与 need/window 计数桶。",
    },
  ],

  pitfalls: [
    {
      title: "窗口长度写成可伸缩",
      badHtml: "<p>错误做法：套用最长无重复子串的 while 收缩，窗口长度不固定。</p>",
      goodHtml: "<p>正确做法：窗口长度固定为 p.length，右进一个就必须左出一个。</p>",
      badCode: "for (let i = 0; i < n; i += 1) {\n  window[s.charCodeAt(i) - 97] += 1;\n  while (/* 某种条件 */) {\n    window[s.charCodeAt(left) - 97] -= 1;\n    left += 1;\n  }\n}",
      goodCode: "for (let i = 0; i < n; i += 1) {\n  window[s.charCodeAt(i) - 97] += 1;\n  if (i >= m) {\n    window[s.charCodeAt(i - m) - 97] -= 1;\n  }\n  if (i >= m - 1 && window.every((v, k) => v === need[k])) {\n    res.push(i - m + 1);\n  }\n}",
      why: "异位词要求长度相同，窗口必须是定长 m；用伸缩窗口会把长度不同的子串也纳入比较，计数永远不可能与 p 相等，还可能漏掉答案。",
    },
    {
      title: "valid 更新时机错误",
      badHtml: "<p>错误做法：计数加减完才判断，或只在一个方向调整 valid。</p>",
      goodHtml: "<p>正确做法：在计数变化前后各判断一次是否等于 need，相等则对应加/减 valid。</p>",
      badCode: "window[c] += 1;\nif (window[c] === need[c]) valid += 1; // 加之前已相等的情况没处理，valid 会多算",
      goodCode: "if (window[c] === need[c]) valid -= 1;\nwindow[c] += 1;\nif (window[c] === need[c]) valid += 1;",
      why: "若加之前就相等（例如 need=1、window=1），加完后变成 2 不再相等，valid 必须减 1；只判断加之后会漏掉这次减少，valid 偏高导致误判命中。",
    },
    {
      title: "用字符总数相等代替逐项计数",
      badHtml: "<p>错误做法：只比较窗口字符数和 p 的长度，或只比较某种哈希总和。</p>",
      goodHtml: "<p>正确做法：逐字符比较 26 个桶（或用 valid 精确维护相等种类数）。</p>",
      badCode: "if (windowTotal === p.length) res.push(start); // \"aab\" 与 \"abb\" 总数相同却不是异位词",
      goodCode: "if (i >= m - 1 && window.every((v, k) => v === need[k])) {\n  res.push(i - m + 1);\n}",
      why: "异位词要求每个字符的出现次数都相同，总数相同远远不够；\"aab\" 与 \"abb\" 长度都是 3，但计数不同，必须逐项比较。",
    },
  ],

  interview: [
    {
      question: "这道题为什么不用普通伸缩窗口？",
      answer: "异位词要求长度与 p 相同，窗口长度是固定的；伸缩窗口适合“最长/最短满足某条件”的区间，而定长窗口只需一进一出，逻辑更简单也更快。",
      followUp: "如果题目改成“包含 p 所有字符的最短子串”，窗口还能定长吗？",
    },
    {
      question: "valid 计数器的作用是什么？",
      answer: "它把“逐桶比较 26 个计数”压缩成 O(1)：只维护与 need 相等的字符种类数，等于不同字母数时窗口即异位词。更新时在计数变化前后各比较一次即可。",
      followUp: "如果不用 valid，每次比较 26 个桶，复杂度会变成多少？",
    },
    {
      question: "如果字符集不止 26 个小写字母，代码怎么改？",
      answer: "把计数数组换成哈希表（Map），need 与 window 以字符为键，valid 用 need 的键数判断；时间复杂度仍是 O(n)，空间 O(字符集大小)。",
      followUp: "哈希表版本在大字符集下有什么常数开销？",
    },
  ],

  quiz: [
    {
      question: "异位词判定的充要条件是？",
      options: ["长度相同且每个字符计数相同", "长度相同即可", "字符总数相同", "首字母相同"],
      answerIndex: 0,
      explanation: "异位词是同一组字符的不同排列，长度与逐字符计数都必须一致。",
    },
    {
      question: "定长窗口中 i >= m 时为什么必须移出 s[i-m]？",
      options: ["为了去重", "为了保持窗口长度恰好为 m", "为了更新 need", "为了让答案升序"],
      answerIndex: 1,
      explanation: "i 进入后窗口有 m+1 个字符，必须移出最左的 i-m 才能保持定长，计数才可能与 p 相等。",
    },
    {
      question: "\"abab\" 中 p=\"ab\" 的异位词起点有几个？",
      options: ["1", "2", "3", "4"],
      answerIndex: 2,
      explanation: "窗口 \"ab\"、\"ba\"、\"ab\" 都是 \"ab\" 的异位词，起点 0、1、2 共 3 个。",
    },
    {
      question: "计数窗口的总时间复杂度是？",
      options: ["O(n)", "O(n·m)", "O(n·m log m)", "O(n²)"],
      answerIndex: 0,
      explanation: "每个字符最多进入一次、离开一次，valid 更新 O(1)，总 O(n)。",
    },
  ],

  relatedProblems: [
    { id: "lc0003", reason: "同为滑动窗口，但 3 是伸缩窗口维护无重复，438 是定长窗口维护计数，可对比两种窗口思路。" },
    { id: "lc0076", reason: "最小覆盖子串同样用 need/window 计数，只是窗口可伸缩并求最短。" },
    { id: "lc0049", reason: "字母异位词分组用排序或计数键判断异位词，与本题的计数判定同源。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
