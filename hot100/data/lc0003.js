/* ==========================================================================
   lc0003.js — LeetCode Hot 100 内容模块（无重复字符的最长子串）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：Set 滑动窗口；contrast：位置表一步跳转 vs 逐字符左移
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0003Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入一个只含小写字母的字符串，例如：abcabcbb" };
    }
    if (s.length > 40) {
      return { ok: false, error: "输入过长：最多 40 个字符，便于动画演示。" };
    }
    if (!/^[a-z]+$/.test(s)) {
      return { ok: false, error: "只支持小写英文字母 a~z，不要包含空格、数字或符号。" };
    }
    return { ok: true, data: { s } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请只输入小写字母。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def length_of_longest_substring(s):",
  "    seen = set()",
  "    left = 0",
  "    best = 0",
  "    for right, ch in enumerate(s):",
  "        while ch in seen:",
  "            seen.remove(s[left])",
  "            left += 1",
  "        seen.add(ch)",
  "        best = max(best, right - left + 1)",
  "    return best",
].join("\n");

const JS_TRACE = [
  "function lengthOfLongestSubstring(s) {",
  "  const seen = new Set();",
  "  let left = 0;",
  "  let best = 0;",
  "  for (let right = 0; right < s.length; right += 1) {",
  "    const ch = s[right];",
  "    while (seen.has(ch)) {",
  "      seen.delete(s[left]);",
  "      left += 1;",
  "    }",
  "    seen.add(ch);",
  "    best = Math.max(best, right - left + 1);",
  "  }",
  "  return best;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def longest_substring_jump(s):",
  "    last = {}",
  "    left = 0",
  "    best = 0",
  "    for right, ch in enumerate(s):",
  "        if ch in last and last[ch] >= left:",
  "            left = last[ch] + 1",
  "        last[ch] = right",
  "        best = max(best, right - left + 1)",
  "    return best",
].join("\n");

const JS_CONTRAST = [
  "function longestSubstringJump(s) {",
  "  const last = new Map();",
  "  let left = 0;",
  "  let best = 0;",
  "  for (let right = 0; right < s.length; right += 1) {",
  "    const ch = s[right];",
  "    if (last.has(ch) && last.get(ch) >= left) {",
  "      left = last.get(ch) + 1;",
  "    }",
  "    last.set(ch, right);",
  "    best = Math.max(best, right - left + 1);",
  "  }",
  "  return best;",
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

function windowVisual(s, left, right, best) {
  const chars = s.split("");
  const items = chars.map((ch, idx) => {
    let state = "idle";
    if (idx === right) state = "active";
    else if (idx === left) state = "swap";
    else if (idx > left && idx < right) state = "done";
    return { value: ch, state, label: String(idx) };
  });
  const pointers = [];
  if (right >= 0) {
    pointers.push({ index: left, name: "left", color: "a" });
    pointers.push({ index: right, name: "right", color: "b" });
  }
  return {
    type: "array",
    items,
    pointers,
    windowRange: right >= left && right >= 0 ? { start: left, end: right, label: `窗口 ${right - left + 1} 个字符，best=${best}` } : null,
  };
}

function mapVisual(s, right, lastMap, left, best, hot) {
  const entries = [...lastMap.entries()];
  return {
    type: "hash-map",
    buckets: entries.map(([key, pos]) => ({
      key,
      items: [{ key, value: String(pos), state: key === hot ? "active" : "idle" }],
      state: key === hot ? "active" : "idle",
    })),
    hotKey: hot,
    sidePanel: [
      { label: "left", value: String(left), state: "active" },
      { label: "best", value: String(best), state: "done" },
      { label: "窗口长度", value: String(Math.max(0, right - left + 1)), state: "idle" },
    ],
    capacity: 8,
  };
}

/* ------------------------------ trace：Set 滑动窗口 ------------------------------ */

function traceSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const seen = new Set();
  let left = 0;
  let best = 0;
  let bestEnd = -1;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：空窗口 [0,-1]",
    description: `字符串 "${s}" 共 ${n} 个字符；left=0、right=-1，窗口为空，seen 集合为空，best=0。`,
    codeLines: { py: [lineOf(PY_T, "seen = set()")], js: [lineOf(JS_T, "const seen")] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "seen", value: "{}", changed: false },
      { name: "best", value: "0", changed: false },
    ],
    visual: windowVisual(s, 0, -1, best),
  });

  for (let right = 0; right < n; right += 1) {
    const ch = s[right];
    push({
      title: `右指针扩展到 ${right}，字符 '${ch}'`,
      description: `把 right 从 ${right - 1} 移到 ${right}，尝试把 '${ch}' 纳入窗口；当前窗口为 [${left}, ${right - 1}]，长度为 ${right - left}。`,
      codeLines: { py: [lineOf(PY_T, "for right, ch")], js: [lineOf(JS_T, "for (let right")] },
      variables: [
        { name: "right", value: String(right), changed: true },
        { name: "ch", value: ch, changed: true },
        { name: "left", value: String(left), changed: false },
      ],
      visual: windowVisual(s, left, right, best),
    });

    while (seen.has(ch)) {
      const removed = s[left];
      seen.delete(removed);
      left += 1;
      push({
        title: `'${ch}' 已在集合中：移除 s[${left - 1}]='${removed}'，left=${left}`,
        description: `seen 里已经有 '${ch}'，窗口 [${left - 1}, ${right - 1}] 不合法；删除最左字符 '${removed}' 并把 left 移到 ${left}，窗口变成 [${left}, ${right - 1}]。`,
        codeLines: { py: [lineOf(PY_T, "seen.remove")], js: [lineOf(JS_T, "seen.delete")] },
        variables: [
          { name: "移除", value: removed, changed: true },
          { name: "left", value: String(left), changed: true },
          { name: "seen", value: `{${[...seen].join(",")}}`, changed: true },
        ],
        visual: windowVisual(s, left, right, best),
      });
    }

    seen.add(ch);
    const len = right - left + 1;
    const improved = len > best;
    if (improved) {
      best = len;
      bestEnd = right;
    }
    const frame = {
      title: improved ? `加入 '${ch}'，窗口长度 ${len} 刷新 best=${best}` : `加入 '${ch}'，窗口长度 ${len} 未超过 best=${best}`,
      description: improved
        ? `'${ch}' 不在集合中，加入后窗口为 [${left}, ${right}]，长度 ${len} 大于旧 best，更新为 ${best}。`
        : `'${ch}' 不在集合中，加入后窗口为 [${left}, ${right}]，长度 ${len} 不超过已有 best=${best}，保持不变。`,
      codeLines: { py: [lineOf(PY_T, "best = max")], js: [lineOf(JS_T, "best = Math.max")] },
      variables: [
        { name: "seen", value: `{${[...seen].join(",")}}`, changed: true },
        { name: "窗口长度", value: String(len), changed: true },
        { name: "best", value: String(best), changed: improved },
      ],
      visual: windowVisual(s, left, right, best),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `加入 '${ch}' 后窗口 [${left}, ${right}] 长度为 ${len}，下一步应该？`,
        options: ["继续把 right 右移一位", "把 left 左移", "直接结束"],
        answerIndex: 0,
        explanation: "外层循环固定右移 right，窗口只在出现重复字符时才收缩 left；当前窗口合法，继续扩展。",
      };
      quizDone = true;
    }
    push(frame);
  }

  push({
    title: "扫描结束：返回 best",
    description: `所有 ${n} 个字符处理完毕，最长无重复子串长度为 best=${best}，结束下标为 ${bestEnd}（子串 "${bestEnd >= 0 ? s.slice(bestEnd - best + 1, bestEnd + 1) : ""}"）。`,
    codeLines: { py: [lineOf(PY_T, "return best")], js: [lineOf(JS_T, "return best;")] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "最终窗口左端", value: String(left), changed: false },
    ],
    visual: windowVisual(s, left, n - 1, best),
  });

  return steps;
}

/* ------------------------------ contrast：位置表跳转 ------------------------------ */

function contrastSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const lastMap = new Map();
  let left = 0;
  let best = 0;
  let naiveMoves = 0;
  let jumpMoves = 0;
  let lastNaiveNeed = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：位置表 last 为空",
    description: `字符串 "${s}" 共 ${n} 个字符；last 记录每个字符最近一次出现的下标，left=0、best=0，两种写法的左移次数都从 0 开始。`,
    codeLines: { py: [lineOf(PY_C, "last = {}")], js: [lineOf(JS_C, "new Map()")] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "last", value: "{}", changed: false },
      { name: "逐字符左移", value: "0", changed: false },
      { name: "一步跳转", value: "0", changed: false },
    ],
    visual: mapVisual(s, -1, lastMap, left, best, ""),
  });

  for (let right = 0; right < n; right += 1) {
    const ch = s[right];
    const prev = lastMap.has(ch) ? lastMap.get(ch) : -1;
    const duplicated = prev >= left;
    const oneShrinkEnough = duplicated && prev === left;
    push({
      title: `right=${right}，'${ch}' 上次出现在 ${prev}`,
      description: duplicated
        ? `'${ch}' 上次出现在下标 ${prev}，仍在窗口 [${left}, ${right - 1}] 内，必须把 left 移过 ${prev}；若只 left++ 一次，${oneShrinkEnough ? "恰好" : "仍需再移 " + (prev + 1 - left) + " 次"}。`
        : `'${ch}' 上次出现在 ${prev}，不在当前窗口 [${left}, ${right - 1}] 内（或从未出现），left 不用动。`,
      codeLines: { py: [lineOf(PY_C, "if ch in last")], js: [lineOf(JS_C, "if (last.has")] },
      variables: [
        { name: "right", value: String(right), changed: true },
        { name: "prev", value: String(prev), changed: true },
        { name: "left", value: String(left), changed: false },
      ],
      visual: mapVisual(s, right, lastMap, left, best, ch),
    });

    if (duplicated) {
      const naiveNeed = prev + 1 - left;
      naiveMoves += naiveNeed;
      jumpMoves += 1;
      left = prev + 1;
      lastNaiveNeed = naiveNeed;
    } else {
      lastNaiveNeed = 0;
    }
    lastMap.set(ch, right);
    const len = right - left + 1;
    if (len > best) best = len;
    const frame = {
      title: duplicated ? `left 一步跳到 ${left}（若逐字符要移 ${lastNaiveNeed} 次）` : `记录 last['${ch}']=${right}，窗口长度 ${len}`,
      description: duplicated
        ? `把 left 直接设为 prev+1=${left}，窗口变成 [${left}, ${right}]，长度 ${len}；逐字符写法要重复删除 ${lastNaiveNeed} 次才能到达同一位置，跳转写法只花 1 次。`
        : `'${ch}' 无冲突，last['${ch}'] 更新为 ${right}，窗口 [${left}, ${right}] 长度 ${len}，best 保持 ${best}。`,
      codeLines: { py: [lineOf(PY_C, "best = max")], js: [lineOf(JS_C, "best = Math.max")] },
      variables: [
        { name: "last", value: `{${[...lastMap.entries()].map(([k, v]) => `${k}:${v}`).join(",")}}`, changed: true },
        { name: "left", value: String(left), changed: duplicated },
        { name: "best", value: String(best), changed: true },
        { name: "逐字符左移累计", value: String(naiveMoves), changed: duplicated },
        { name: "一步跳转累计", value: String(jumpMoves), changed: duplicated },
      ],
      visual: mapVisual(s, right, lastMap, left, best, ch),
    };
    if (!quizDone) {
      frame.quizPrompt = {
        question: `'${ch}' 上次出现在 ${prev}，当前 left=${duplicated ? prev : left}，应该怎么移动 left？`,
        options: [duplicated ? `一步跳到 ${prev + 1}` : "保持 left 不变", "left 加 2", "把 right 退回 0"],
        answerIndex: 0,
        explanation: duplicated
          ? "重复字符在窗口内时，left 必须越过它的旧位置，直接跳到 prev+1 与逐字符删除效果相同但更快。"
          : "旧位置不在窗口内时，窗口本身没有重复，left 不需要移动。",
      };
      quizDone = true;
    }
    push(frame);
  }

  push({
    title: "结束：两种写法答案一致",
    description: `最终 best=${best}；一步跳转只移动 left ${jumpMoves} 次，逐字符写法累计移动 ${naiveMoves} 次，两者结果相同但跳转更省。`,
    codeLines: { py: [lineOf(PY_C, "return best")], js: [lineOf(JS_C, "return best;")] },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "逐字符左移累计", value: String(naiveMoves), changed: false },
      { name: "一步跳转累计", value: String(jumpMoves), changed: false },
    ],
    visual: mapVisual(s, n - 1, lastMap, left, best, ""),
  });

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="滑动窗口示意">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "abcabcbb"，窗口 [left=0, right=2] = "abc"，best=3</text>
  <g data-hotspot="hs-right">
    <rect x="430" y="90" width="56" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="458" y="126" text-anchor="middle" font-size="18" fill="var(--text-primary)">c</text>
    <text x="458" y="82" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">right=2</text>
  </g>
  <g data-hotspot="hs-left">
    <rect x="70" y="90" width="56" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="98" y="126" text-anchor="middle" font-size="18" fill="var(--text-primary)">a</text>
    <text x="98" y="82" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">left=0</text>
  </g>
  <rect x="130" y="90" width="56" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
  <text x="158" y="126" text-anchor="middle" font-size="18" fill="var(--text-primary)">b</text>
  <g data-hotspot="hs-window-len">
    <rect x="64" y="84" width="428" height="68" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="2"/>
    <text x="278" y="176" text-anchor="middle" font-size="12" fill="var(--text-primary)">窗口长度 = right - left + 1 = 3</text>
  </g>
  <g data-hotspot="hs-dup">
    <rect x="490" y="90" width="56" height="56" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="518" y="126" text-anchor="middle" font-size="18" fill="var(--text-primary)">a</text>
    <text x="518" y="82" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 3 重复</text>
  </g>
  <g data-hotspot="hs-set">
    <rect x="64" y="206" width="428" height="56" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="278" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">seen = { a, b, c }</text>
    <text x="278" y="250" text-anchor="middle" font-size="11" fill="var(--text-secondary)">集合大小 3 与窗口长度一致，无重复</text>
  </g>
  <g data-hotspot="hs-next-shrink">
    <rect x="510" y="206" width="186" height="56" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="603" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">right 到下标 3 的 a</text>
    <text x="603" y="250" text-anchor="middle" font-size="11" fill="var(--text-secondary)">'a' 已在集合 → 收缩</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="为什么必须 while 收缩">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">反例 s = "abcba"：right=4 的 'b' 与下标 1 重复，只缩一次不够</text>
  <g data-hotspot="hs-one-shrink">
    <rect x="40" y="80" width="320" height="90" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="200" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">只做一次 left++：left 0 → 1</text>
    <text x="200" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">删掉 'a' 后集合仍是 {b, c}，'b' 还在</text>
    <text x="200" y="152" text-anchor="middle" font-size="11" fill="var(--text-muted)">窗口 [1,4] = "bcb" 仍重复</text>
  </g>
  <g data-hotspot="hs-while-shrink">
    <rect x="400" y="80" width="320" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="560" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">while 收缩：left 0 → 1 → 2</text>
    <text x="560" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">删 'a' 后仍重复，再删 'b'</text>
    <text x="560" y="152" text-anchor="middle" font-size="11" fill="var(--text-muted)">窗口 [2,4] = "cba" 合法</text>
  </g>
  <g data-hotspot="hs-old-pos">
    <rect x="40" y="196" width="680" height="56" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="220" text-anchor="middle" font-size="13" fill="var(--text-primary)">旧位置记录：'b' 上一次出现在下标 1</text>
    <text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只要旧位置 ≥ left，就说明重复字符还在窗口内</text>
  </g>
  <g data-hotspot="hs-result">
    <rect x="40" y="272" width="680" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">"abcba" 的最长无重复子串是 "abc" 或 "cba"，长度 3</text>
    <text x="380" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">while 保证窗口始终合法，一次只缩一格并不会多算</text>
  </g>
  <g data-hotspot="hs-proof">
    <rect x="40" y="80" width="320" height="90" rx="10" fill="none"/>
    <text x="200" y="190" text-anchor="middle" font-size="11" fill="var(--text-muted)">每轮删除一个左字符，left 单调不减</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="Set 集合视角">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">Set 视角：只关心“字符在不在窗口里”</text>
  <g data-hotspot="hs-set-add">
    <circle cx="180" cy="150" r="70" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="180" y="146" text-anchor="middle" font-size="15" fill="var(--text-primary)">add(ch)</text>
    <text x="180" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(1) 插入</text>
  </g>
  <g data-hotspot="hs-set-has">
    <circle cx="380" cy="150" r="70" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="146" text-anchor="middle" font-size="15" fill="var(--text-primary)">has(ch)</text>
    <text x="380" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(1) 查询重复</text>
  </g>
  <g data-hotspot="hs-set-delete">
    <circle cx="580" cy="150" r="70" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="580" y="146" text-anchor="middle" font-size="15" fill="var(--text-primary)">delete(s[left])</text>
    <text x="580" y="170" text-anchor="middle" font-size="11" fill="var(--text-secondary)">O(1) 删除左字符</text>
  </g>
  <g data-hotspot="hs-set-size">
    <rect x="80" y="258" width="600" height="50" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="288" text-anchor="middle" font-size="13" fill="var(--text-primary)">集合大小恒等于窗口长度 right - left + 1：没有重复时两者相等</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="位置表跳转视角">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">last 位置表：直接跳到重复字符的下一位</text>
  <g data-hotspot="hs-map-entry">
    <rect x="40" y="76" width="680" height="60" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">last = { a: 0, b: 1, c: 2 }</text>
    <text x="380" y="122" text-anchor="middle" font-size="11" fill="var(--text-secondary)">键是字符，值是它最近一次出现的下标</text>
  </g>
  <g data-hotspot="hs-map-hit">
    <rect x="40" y="164" width="330" height="76" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="205" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">命中：last['b']=1 ≥ left=0</text>
    <text x="205" y="212" text-anchor="middle" font-size="11" fill="var(--text-secondary)">left 直接跳到 1+1=2</text>
    <text x="205" y="228" text-anchor="middle" font-size="11" fill="var(--text-muted)">一步完成，不用逐个删除</text>
  </g>
  <g data-hotspot="hs-map-miss">
    <rect x="390" y="164" width="330" height="76" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
    <text x="555" y="192" text-anchor="middle" font-size="13" fill="var(--text-primary)">未命中：last['d'] 不存在</text>
    <text x="555" y="212" text-anchor="middle" font-size="11" fill="var(--text-secondary)">left 保持 0 不变</text>
    <text x="555" y="228" text-anchor="middle" font-size="11" fill="var(--text-muted)">窗口继续右扩</text>
  </g>
  <g data-hotspot="hs-map-update">
    <rect x="40" y="266" width="680" height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">每轮 last[ch] = right：位置表只保留“最近一次”</text>
    <text x="380" y="310" text-anchor="middle" font-size="11" fill="var(--text-secondary)">旧位置被覆盖，下一次判断 left 时只比较最近位置</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0003",
  number: 3,
  title: "无重复字符的最长子串",
  difficulty: "中等",
  categoryId: "sliding-window",
  order: 8,
  oneLiner: "用滑动窗口维护一段无重复字符，右扩遇重复就左缩，直到窗口重新合法。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个只含小写字母的字符串 s，请找出其中<strong>不含重复字符</strong>的连续子串的最大长度。注意是子串（连续）而不是子序列，答案只返回长度这个整数。</p><p>例如 \"abcabcbb\" 中 \"abc\" 长度为 3；\"bbbbb\" 中任意一个 b 长度都是 1；\"pwwkew\" 中 \"pwke\" 虽然是子序列但中间跳过了字符，合法的连续子串是 \"wke\" 或 \"kew\"，长度 3。</p>",
    examples: [
      {
        input: "s = \"abcabcbb\"",
        output: "3",
        explanation:
          "窗口先扩到 \"abc\"（长度 3）；right 遇到第二个 a 时，left 收缩到下标 1；之后每次遇到重复都左缩一格，最长窗口始终是 3。",
      },
      {
        input: "s = \"bbbbb\"",
        output: "1",
        explanation:
          "每个 b 都与窗口里的 b 重复，right 每前进一步 left 就跟进一步，窗口长度始终为 1。",
      },
      {
        input: "s = \"pwwkew\"",
        output: "3",
        explanation:
          "扩到 \"pw\" 后遇到第二个 w：删 p 仍重复，再删 w，窗口变成 \"w\"；随后扩成 \"wke\"，长度达到 3，最后 \"kew\" 也是 3。",
      },
    ],
    constraints: [
      "0 <= s.length <= 5 * 10^4：字符串可能很长，O(n²) 的“每个起点再向后扫”会超时，需要 O(n) 的滑动窗口。",
      "s 只由英文字母、数字、符号和空格组成：字符集大小有限（本题动画限定小写字母），可以用 Set 或定长计数数组当窗口容器。",
      "答案是长度而不是具体子串：这让我们不必保存窗口内容，只需维护窗口边界和最大值。",
      "空串返回 0：没有字符时最长无重复子串长度为 0，代码要能处理 n=0 的边界。",
    ],
    terms: [
      "子串：原字符串中连续的一段，不能跳过字符。",
      "滑动窗口：用 left、right 两个指针框住一段区间，右指针扩张、左指针收缩。",
      "合法窗口：窗口内没有重复字符。",
      "Set：只保存窗口内出现过的字符，支持 O(1) 的增删查。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：题目问“最长 / 连续 / 不含重复”，三个关键词都是滑动窗口的信号；窗口合法性与“有没有重复”直接相关，适合用集合或计数维护。",
    "第 2 层 · 不变量（invariant）：任意时刻窗口 [left, right] 内没有重复字符。right 每次只加一个字符，如果它重复，就反复删左端，直到重复消失；left 只增不减，所以每个字符最多进出窗口一次。",
    "第 3 层 · 结构（structure）：Set 记录窗口字符 + left/right 双指针 + best 最大值。进阶版用 last 位置表，让 left 直接跳到重复字符的下一位，省掉逐个删除。",
  ],

  analogyHtml:
    "<p>生活类比：一条传送带上不断送进新的珠子，你手里拿着一根可伸缩的夹子，要求夹子里不能出现两颗同样的珠子。新珠子进来时，如果夹子里已有同款，就从夹子最左边开始一颗颗丢掉，直到同款消失；夹子最长时的长度就是答案。夹子左端只往前收、从不后退，所以每颗珠子最多被丢一次。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子串</div><div class=\"compare-body\"><ul><li>起点 i 从 0 到 n-1，终点 j 从 i 到 n-1，对每个子串再用 Set 判重。</li><li>子串有 O(n²) 个，判重平均 O(n)，最坏 O(n³)；n=5 万时不可行。</li><li>相邻子串之间大量重复扫描，前一个子串的判重结果完全浪费。</li></ul><div class=\"compare-highlight\">冗余来源：每个起点都从头判重，没有复用已有窗口的信息。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：滑动窗口</div><div class=\"compare-body\"><ul><li>right 只进不退，left 只删不回头，每个字符最多进出窗口一次。</li><li>时间 O(n)，空间 O(字符集大小)，本题小写字母最多 26。</li><li>若用 last 位置表，left 可一步跳转，删除次数更少，答案不变。</li></ul><div class=\"compare-highlight\">优化依据：窗口合法时只需右扩；非法时只可能是新字符与窗口内某个旧字符重复，删到它消失即可。</div></div></div>",

  insightHtml:
    "<p>状态定义：窗口 [left, right] 是当前最长的无重复区间，seen 是窗口内字符集合，best 是历史最大长度。</p><p>转移规则：right 右移加入 ch。若 ch 已在 seen 中，就循环执行 seen.remove(s[left])、left++，直到 ch 不再重复；然后 seen.add(ch)，更新 best = max(best, right-left+1)。</p><p>为什么 while 而不是 if：重复字符的旧位置可能在 left 右边很远，例如 s=\"abcba\"，right=4 时 b 的旧位置是 1，只删一个 a 后 b 仍在窗口，必须继续删。while 保证每轮结束时窗口一定合法。</p>",

  proofHtml:
    "<p>初始化：窗口为空，seen 为空，best=0，合法性成立。</p><p>保持：每轮先加入 s[right]。若出现重复，while 不断删除左端并右移 left，直到重复字符离开窗口；由于 left 只增不减，循环必然终止，且终止时窗口 [left,right] 无重复。best 记录的是所有已出现合法窗口长度的最大值。</p><p>终止：right 遍历完整个字符串。对任意最长无重复子串 [i,j]，当 right=j 时，left 若小于 i 则窗口内仍有重复（否则 [left,j] 会比 [i,j] 更长，矛盾），所以 left 必然已经收缩到至少 i，窗口长度 j-left+1 ≥? 注意 left 只会因为重复而右移，而 [i,j] 本身合法，意味着 left ≤ i，因此 right-left+1 ≥ j-i+1，best 至少记录了最优长度；另一方面窗口始终合法，best 不会超过真实最优。两者相等。</p>",

  walkthroughHtml:
    "<ol><li>s=\"abcabcbb\"，left=0，seen={}，best=0。</li><li>right=0 'a'：加入，窗口 \"a\"，best=1；right=1 'b'：best=2；right=2 'c'：best=3。</li><li>right=3 'a'：重复，删 s[0]='a'，left=1；加入后窗口 \"bca\"，长度 3，best 保持 3。</li><li>right=4 'b'：重复，删 s[1]='b'，left=2；窗口 \"cab\"，长度 3。</li><li>right=5 'c'：重复，删 s[2]='c'，left=3；窗口 \"abc\"，长度 3。</li><li>right=6 'b'：重复，删 s[3]='a'，left=4；仍重复，删 s[4]='b'，left=5；窗口 \"cb\"，长度 2。</li><li>right=7 'b'：重复，删 s[5]='c'，left=6；窗口 \"bb\"？删除后为 \"b\"，长度 1。</li><li>最终 best=3，对应 \"abc\" / \"bca\" / \"cab\" 等窗口。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(min(n, 字符集大小))",
    best: "O(n)：即使全不重复也要扫完。",
    worst: "O(n)：每个字符最多被 right 加入一次、被 left 删除一次，while 总次数 ≤ n。",
    amortized: "O(n)：while 看似嵌套，但 left 单调递增，总删除次数不超过 n。",
    reason: "right 走 n 步，left 总共走不超过 n 步；Set 的增删查平均 O(1)。额外空间是窗口内字符集合，最多 26 个小写字母。",
    prerequisites: ["字符串可按下标访问", "字符集有限", "求最长连续区间"],
    signals: ["最长无重复", "伸缩窗口", "右扩左缩", "字符去重"],
  },

  figures: [
    {
      id: "fig-sliding-window",
      title: "滑动窗口伸缩尺",
      instruction: "切换“窗口视角 / 为什么 while”两个视角，点击热点查看 left、right、集合与长度的数值关系，并拖动前后对比滑杆。",
      caption: "右指针扩张、左指针只在重复时收缩，窗口始终无重复。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-window",
          label: "窗口视角：left / right / seen",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-right",
              title: "右指针 right=2",
              detail: "right 是扩张指针，每次循环 +1，指向刚进入窗口的字符 'c'。它是唯一主动前进的指针，n 个字符恰好扩张 n 次，因此外层循环固定 O(n)。",
            },
            {
              id: "hs-left",
              title: "左指针 left=0",
              detail: "left 是收缩指针，只在窗口出现重复时右移。它从不左移，所以每个字符最多被删除一次；图中 left=0 表示窗口从下标 0 开始，长度 right-left+1=3。",
            },
            {
              id: "hs-dup",
              title: "下标 3 的重复 a",
              detail: "下标 3 的 'a' 与窗口内下标 0 的 'a' 重复。若不先删掉旧的 'a' 就加入新的，窗口内会有两个 a，长度 4 的结论就是错的，所以必须先收缩。",
            },
            {
              id: "hs-window-len",
              title: "窗口长度 3",
              detail: "长度 = right - left + 1 = 2 - 0 + 1 = 3，与 best=3 相等。每次加入新字符后都要用这个公式更新 best，答案只记录最大值；窗口长度永远等于 right 减 left 加一，不会因为集合内容变化而不同。",
            },
            {
              id: "hs-set",
              title: "集合 seen = {a,b,c}",
              detail: "集合里恰好是窗口内的 3 个字符，大小与窗口长度相等，这说明当前窗口无重复。一旦集合大小小于窗口长度，就说明有字符被删除后仍残留旧值，逻辑写错了。",
            },
            {
              id: "hs-next-shrink",
              title: "下一步：收缩",
              detail: "right 移到下标 3 时 'a' 已在集合中，while 条件成立：先删 s[0]='a'、left 变 1，集合变成 {b,c}，再加入新的 'a'。这一步是窗口保持合法的关键动作。",
            },
          ],
          beforeAfter: {
            beforeLabel: "收缩前",
            afterLabel: "收缩后",
            sliderLabel: "拖动滑杆对比 left 收缩前后",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"收缩前\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">收缩前：窗口 [0,3] = \"abca\"，seen = {a,b,c} 但出现两个 a</text><rect x=\"80\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"115\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">a</text><rect x=\"170\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"205\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">b</text><rect x=\"260\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"295\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">c</text><rect x=\"350\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-error-bg)\" stroke=\"var(--algo-error-border)\" stroke-width=\"2\"/><text x=\"385\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">a</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">两个 a 同时存在，窗口非法，长度 4 不能更新 best</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"收缩后\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"56\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">收缩后：left=1，窗口 [1,3] = \"bca\"，seen = {a,b,c}，长度 3</text><rect x=\"80\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\" stroke-dasharray=\"5 4\"/><text x=\"115\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-muted)\">a</text><rect x=\"170\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"205\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">b</text><rect x=\"260\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"295\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">c</text><rect x=\"350\" y=\"130\" width=\"70\" height=\"60\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\" stroke-width=\"2\"/><text x=\"385\" y=\"168\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">a</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">旧的 a 被移出窗口，新的 a 可以安全加入，best 仍为 3</text></svg>",
          },
        },
        {
          id: "mode-why-while",
          label: "为什么 while 而不是 if",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-one-shrink",
              title: "只缩一次的后果",
              detail: "反例 s=\"abcba\"：right=4 的 'b' 与下标 1 的 'b' 重复。若只执行一次 left++，left 从 0 变 1，删掉的是 'a'，集合里仍有 'b'，窗口 \"bcb\" 依然非法，best 会被错误地算成 3 以上的长度。",
            },
            {
              id: "hs-while-shrink",
              title: "while 直到合法",
              detail: "while 循环先删 'a'（left=1），发现 'b' 仍重复，再删 'b'（left=2），此时集合 {c}，加入新 'b' 后窗口 \"cba\" 合法。总共删 2 个字符，而不是 1 个；若用 if 只删一次，集合里仍会留下 'b'，后续长度会被高估。",
            },
            {
              id: "hs-old-pos",
              title: "旧位置判定",
              detail: "位置表写法中，只有当 last['b']=1 大于等于 left 时才说明重复字符仍在窗口内。若 last 位置小于 left，说明它早已被移出，不需要跳转。",
            },
            {
              id: "hs-result",
              title: "最终答案",
              detail: "\"abcba\" 的最长无重复子串是 \"abc\" 或 \"cba\"，长度 3。while 保证每个时刻窗口都合法，因此 best 只会被合法长度刷新，不会出现高估。",
            },
            {
              id: "hs-proof",
              title: "为什么不会多删",
              detail: "while 的终止条件是 ch 不在集合中，一旦满足立即停止；每轮至少删一个字符，left 单调递增，所以总共最多删 n 次，均摊仍是 O(n)，不会因为 while 而退化。例如 \"abcba\" 中 left 从 0 移到 2 只花了 2 次删除，n=5 时全部删除量也不超过 5。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-set-vs-map",
      title: "Set 集合 vs last 位置表",
      instruction: "切换“Set / 位置表”视角，点击热点比较两种窗口容器的查询与移动方式。",
      caption: "Set 负责合法性判断，位置表负责一步跳转；两者答案相同。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-set",
          label: "Set：判断在不在",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-set-add",
              title: "add(ch)",
              detail: "每个新字符加入集合，平均 O(1)。集合只保存窗口内的字符，窗口收缩时必须同步删除，否则集合与窗口不一致，重复判断会失真。",
            },
            {
              id: "hs-set-has",
              title: "has(ch)",
              detail: "判断新字符是否已在窗口内，平均 O(1)。这是 while 的条件，也是整个算法唯一需要查询的东西；查询结果为真就必须收缩。",
            },
            {
              id: "hs-set-delete",
              title: "delete(s[left])",
              detail: "收缩时删除窗口最左字符，平均 O(1)。删除顺序必须从 left 往右，不能跳着删，否则会漏掉中间的重复字符；例如删除 s[0]='a' 后集合从 {a,b,c} 变成 {b,c}。",
            },
            {
              id: "hs-set-size",
              title: "大小等于窗口长度",
              detail: "窗口合法时 |seen| = right-left+1。例如窗口 [0,2] 长度为 3，集合 {a,b,c} 大小也是 3；如果发现集合大小小于窗口长度，说明删除或加入的逻辑有 bug，这个等式是很好的调试断言。",
            },
          ],
        },
        {
          id: "mode-last-map",
          label: "last 位置表：一步跳转",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-map-entry",
              title: "键值含义",
              detail: "last 的键是字符、值是最近一次出现的下标，例如 a:0、b:1、c:2。每轮只保留最近位置，旧位置会被覆盖，所以空间最多 26 个小写字母。",
            },
            {
              id: "hs-map-hit",
              title: "命中并跳转",
              detail: "若 last['b']=1 且 1 >= left=0，说明 b 还在窗口里，left 直接设为 2。与逐字符删除相比，跳转写法一步到位，移动次数从逐字符的 2 次降为 1 次。",
            },
            {
              id: "hs-map-miss",
              title: "未命中",
              detail: "若字符从未出现或 last 位置小于 left（已出窗口），left 保持不变，窗口继续右扩。例如 \"abba\" 处理最后的 a 时 last['a']=0 小于 left=2，说明旧 a 已经不在窗口内，不需要跳转。这个判定条件比“只要出现过”更精确。",
            },
            {
              id: "hs-map-update",
              title: "更新位置",
              detail: "每轮结束都执行 last[ch]=right，覆盖旧位置，例如 last['b'] 会从 1 覆盖为 4。若忘记更新，下一次判断会用到过期下标，left 可能跳错方向；位置表永远只存最近一次。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-sliding-window",
      title: "滑动窗口：右扩左缩，Set 维护无重复",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示无重复最长子串的主解法：right 逐个扩张，遇到集合里已有的字符就 while 删除左端，直到窗口重新合法，再更新 best。每帧显示窗口范围、集合内容和当前长度，最后返回最大长度。与 contrast 场景相比，本场景逐个删除，过程更直观。",
      presets: [
        { label: "常规：abcabcbb", value: "abcabcbb", explanation: "经典样例，答案 3；重复字符交替出现，能观察多次左缩。" },
        { label: "边界：全是 b", value: "bbbbb", explanation: "最坏重复情形，窗口长度始终为 1，每轮都收缩一次。" },
        { label: "反直觉：pwwkew", value: "pwwkew", explanation: "答案 3 而不是 4：\"pwke\" 不是连续子串，窗口必须连续。" },
      ],
      inputHint: {
        hint: "输入只含小写字母的字符串，例如：abcabcbb",
        placeholder: "例如：abcabcbb",
        example: "abcabcbb",
        limits: "1~40 个小写字母；空串、大写、数字、符号或超长输入返回 ok:false。",
      },
      parseInput: parseLc0003Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "集合记录窗口内字符。",
          3: "左指针初始为 0。",
          4: "best 记录历史最大长度。",
          5: "right 逐个扩张。",
          6: "新字符重复就持续收缩。",
          7: "删除窗口最左字符。",
          8: "左指针右移。",
          9: "合法后加入新字符。",
          10: "用当前窗口长度刷新 best。",
        },
        js: {
          2: "Set 记录窗口字符。",
          3: "left 初始为 0。",
          5: "right 从 0 扫到末尾。",
          6: "取出当前字符。",
          7: "重复则进入收缩循环。",
          8: "删除最左字符。",
          9: "left 右移。",
          11: "加入当前字符。",
          12: "更新最大长度。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：窗口 [left, right] 内无重复字符；left 只增不减，每个字符最多进出窗口一次。",
      quizPromptCount: 1,
      ariaLabel: "无重复最长子串滑动窗口动画舞台：字符数组、窗口范围与左右指针。",
    },
    {
      id: "scene-contrast-last-map",
      title: "对照：位置表一步跳转 vs 逐字符左移",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "用哈希位置表演示另一种窗口维护方式：last 记录每个字符最近出现的下标，遇到重复时 left 直接跳到旧位置加一，而不是逐个删除。每帧对比“逐字符写法需要移动的次数”和“跳转写法实际移动的次数”，说明两者答案相同、跳转更省。",
      presets: [
        { label: "常规：abcabcbb", value: "abcabcbb", explanation: "答案 3，位置表不断覆盖旧下标，可观察跳转与逐删的次数差。" },
        { label: "边界：全是 b", value: "bbbbb", explanation: "每次 last['b'] 都等于 left，跳转与逐删都只移 1 次，二者持平。" },
        { label: "反直觉：abcba", value: "abcba", explanation: "答案 3；right=4 时一次跳转等价于逐删 2 次，最能体现差别。" },
      ],
      inputHint: {
        hint: "输入只含小写字母的字符串，例如：abcba",
        placeholder: "例如：abcba",
        example: "abcba",
        limits: "1~40 个小写字母；非法输入返回 ok:false。",
      },
      parseInput: parseLc0003Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "字典保存字符最近位置。",
          3: "left 初始为 0。",
          5: "right 逐个扫描。",
          6: "只有旧位置仍在窗口内才需要跳。",
          7: "left 一步跳到旧位置右边。",
          8: "更新字符最近位置。",
          9: "更新最大长度。",
        },
        js: {
          2: "Map 保存最近位置。",
          3: "left 初始为 0。",
          6: "取出当前字符。",
          7: "判断旧位置是否在窗口内。",
          8: "一步跳转。",
          10: "覆盖最近位置。",
          11: "更新最大长度。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：last 只保存各字符最近一次出现的下标；left 始终等于“最近一次冲突位置 + 1”的历史最大值。",
      quizPromptCount: 1,
      ariaLabel: "位置表对照舞台：字符桶、最近下标与 left、best 面板。",
    },
  ],

  pitfalls: [
    {
      title: "用 if 代替 while 收缩",
      badHtml: "<p>错误做法：发现重复只删一个左字符。</p>",
      goodHtml: "<p>正确做法：while 循环删到新字符不再重复为止。</p>",
      badCode: "if (seen.has(ch)) {\n  seen.delete(s[left]);\n  left += 1;\n}",
      goodCode: "while (seen.has(ch)) {\n  seen.delete(s[left]);\n  left += 1;\n}",
      why: "重复字符的旧位置可能离 left 很远，例如 \"abcba\" 在 right=4 时要删 2 次；只删一次窗口仍非法，长度会被高估。",
    },
    {
      title: "位置表跳转忘记判断旧位置是否在窗口内",
      badHtml: "<p>错误做法：last 里只要出现过该字符就跳转。</p>",
      goodHtml: "<p>正确做法：仅当 last.get(ch) >= left 时才跳。</p>",
      badCode: "if (last.has(ch)) {\n  left = last.get(ch) + 1; // 旧位置已在窗口外时会跳错方向\n}",
      goodCode: "if (last.has(ch) && last.get(ch) >= left) {\n  left = last.get(ch) + 1;\n}",
      why: "旧位置小于 left 说明该字符早已出窗口，此时跳转会越过合法区间、漏掉字符；例如 \"abba\" 处理最后的 a 时旧位置 0 已不在窗口。",
    },
    {
      title: "收缩后忘记同步删除集合元素",
      badHtml: "<p>错误做法：只移动 left，不删除 s[left]。</p>",
      goodHtml: "<p>正确做法：先 seen.delete(s[left])，再 left++。</p>",
      badCode: "while (seen.has(ch)) {\n  left += 1; // 集合没删，while 可能死循环\n}",
      goodCode: "while (seen.has(ch)) {\n  seen.delete(s[left]);\n  left += 1;\n}",
      why: "集合不删元素，while 条件永远为真，循环无法结束；而且集合大小与窗口长度不再一致，后续判断全部失真。",
    },
  ],

  interview: [
    {
      question: "滑动窗口里 while 收缩的总复杂度为什么仍是 O(n)？",
      answer: "left 单调递增，每个字符最多被删除一次，while 的全部迭代次数不超过 n；与 right 的 n 次扩张合计 O(n)。",
      followUp: "如果字符集很大（例如 Unicode），空间复杂度怎么写？",
    },
    {
      question: "位置表跳转写法与 Set 写法有什么区别？",
      answer: "Set 写法每次重复逐个删除，移动次数等于 left 的总位移；位置表写法直接跳到旧位置加一，left 的移动次数更少，但需要保存每个字符的最近下标，判定条件也更容易写错。",
      followUp: "为什么跳转时用 max(left, last+1) 也可以？",
    },
    {
      question: "如果要求返回最长子串本身而不是长度，怎么改？",
      answer: "在 best 更新时同时记录 bestStart 与 bestEnd（或当前 left 和 right），最后用 s.slice(bestStart, bestEnd+1) 返回即可，复杂度不变。",
      followUp: "如果有多条最长子串，返回哪一条？",
    },
  ],

  quiz: [
    {
      question: "滑动窗口遇到重复字符时应该？",
      options: ["right 回退", "while 删除左端直到不重复", "直接清空集合", "把 best 清零"],
      answerIndex: 1,
      explanation: "left 只增不减，while 删除左端直到新字符不再重复，窗口重新合法后再继续右扩。",
    },
    {
      question: "\"pwwkew\" 的答案为什么是 3 而不是 4？",
      options: ["因为 \"pwke\" 不是连续子串", "因为 w 出现了两次", "因为字符串太短", "因为集合最大为 3"],
      answerIndex: 0,
      explanation: "\"pwke\" 跳过了下标 3 的 k 之前的字符，不是连续子串；最长的合法连续子串是 \"wke\" 或 \"kew\"，长度 3。",
    },
    {
      question: "本算法的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(n log n)", "O(26n)"],
      answerIndex: 0,
      explanation: "right 走 n 步，left 总共最多走 n 步，均摊 O(n)。O(26n) 与 O(n) 等价，但 26 不是增长因子。",
    },
    {
      question: "位置表写法中 last.get(ch) < left 意味着？",
      options: ["字符从未出现", "字符上次出现的位置已不在窗口内", "字符一定重复", "left 必须回退"],
      answerIndex: 1,
      explanation: "旧位置在 left 左边说明它已经被移出窗口，当前窗口内没有这个字符，left 不需要跳转。",
    },
  ],

  relatedProblems: [
    { id: "lc0438", reason: "同为滑动窗口，但 438 是定长窗口 + 计数比较，可以对比“定长”和“伸缩”两种窗口维护方式。" },
    { id: "lc0560", reason: "和为 K 的子数组用前缀和 + 哈希，说明并非所有子数组题都适合滑动窗口。" },
    { id: "lc0076", reason: "最小覆盖子串是伸缩窗口的进阶版，用 need/window 计数处理多字符约束。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
