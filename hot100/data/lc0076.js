/* ==========================================================================
   lc0076.js — LeetCode Hot 100 内容模块（最小覆盖子串）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0076Input(raw) {
  try {
    const s0 = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s0) {
      return { ok: false, error: "请输入 ‘主串 s | 模式串 t’ 格式，例如：ADOBECODEBANC | ABC" };
    }
    if (s0.length > 200) {
      return { ok: false, error: "输入过长：主串最多 40 个字母，模式串最多 20 个字母。" };
    }
    const parts = s0.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 ‘|’ 分隔主串 s 与模式串 t，例如：ADOBECODEBANC | ABC" };
    }
    const s = parts[0].trim();
    const t = parts[1].trim();
    if (!s) return { ok: false, error: "主串 s 为空：请至少输入 1 个字母。" };
    if (!t) return { ok: false, error: "模式串 t 为空：请至少输入 1 个字母。" };
    if (!/^[A-Za-z]+$/.test(s)) return { ok: false, error: "主串 s 只能包含英文字母。" };
    if (!/^[A-Za-z]+$/.test(t)) return { ok: false, error: "模式串 t 只能包含英文字母。" };
    if (s.length > 40) return { ok: false, error: "主串 s 最多 40 个字母，请缩短输入。" };
    if (t.length > 20) return { ok: false, error: "模式串 t 最多 20 个字母，请缩短输入。" };
    return { ok: true, data: { s: s.split(""), t: t.split("") } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 ‘主串 s | 模式串 t’ 书写。" };
  }
}

/* ------------------------------ 工具 ------------------------------ */

function needMap(t) {
  const need = {};
  t.forEach((ch) => {
    need[ch] = (need[ch] || 0) + 1;
  });
  return need;
}

function countMap(list) {
  const map = {};
  list.forEach((ch) => {
    map[ch] = (map[ch] || 0) + 1;
  });
  return map;
}

function charStates(chars, left, right, bestStart, bestEnd, hit) {
  return chars.map((_, index) => {
    if (index === hit) return "swap";
    if (bestStart >= 0 && index >= bestStart && index <= bestEnd) return "done";
    if (index >= left && index <= right) return "active";
    return "idle";
  });
}

function windowVisual(chars, left, right, bestStart, bestEnd, need, window, valid, hit) {
  const needItems = Object.keys(need).map((ch) => `${ch}:${need[ch]}`);
  const winItems = Object.keys(need).map((ch) => `${ch}:${window[ch] || 0}`);
  return {
    type: "array",
    mode: "cells",
    items: chars.map((ch, index) => ({
      value: ch,
      state: charStates(chars, left, right, bestStart, bestEnd, hit)[index],
    })),
    pointers: [
      { index: left, name: "left", color: "b" },
      { index: right, name: "right", color: "a" },
    ],
    windowRange: right >= left ? { start: Math.max(0, left), end: Math.max(0, right), label: "窗口" } : null,
    auxRows: [
      { title: "need", items: needItems },
      { title: "window", items: winItems },
      { title: "valid", items: [`${valid}/${Object.keys(need).length}`] },
      {
        title: "best",
        items: [bestStart < 0 ? "∞" : `${bestEnd - bestStart + 1} @ ${bestStart}`],
      },
    ],
  };
}

function hashVisual(need, window, valid, hotKey, bestText, left, right) {
  const buckets = Object.keys(need).map((ch) => ({
    key: ch,
    state: ch === hotKey ? "active" : "idle",
    items: [
      {
        key: ch,
        value: `need ${need[ch]} / win ${window[ch] || 0}`,
        state: (window[ch] || 0) >= need[ch] ? "done" : "idle",
      },
    ],
  }));
  return {
    type: "hash-map",
    buckets,
    hotKey,
    capacity: Math.max(1, Object.keys(need).length),
    probePath: Object.keys(need).map((ch) => ({
      key: ch,
      label: `${ch} ${window[ch] || 0}/${need[ch]}`,
      state: (window[ch] || 0) >= need[ch] ? "done" : "active",
    })),
    sidePanel: [
      { label: "valid / required", value: `${valid} / ${Object.keys(need).length}` },
      { label: "窗口", value: `[${left}, ${right}]` },
      { label: "最短答案", value: bestText },
    ],
    sidePanelTitle: "覆盖计数面板",
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const { s, t } = data;
  const n = s.length;
  const need = needMap(t);
  const required = Object.keys(need).length;
  const window = {};
  const steps = [];
  let left = 0;
  let valid = 0;
  let bestLen = Infinity;
  let bestStart = -1;
  let quizzed = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };
  const bestText = () => (bestStart < 0 ? "未找到" : `${s.slice(bestStart, bestStart + bestLen).join("")}（长度 ${bestLen}）`);
  const bestEnd = () => (bestStart < 0 ? -1 : bestStart + bestLen - 1);

  push({
    title: "初始化：need 计数与空窗口",
    description: `主串 s 长度 n=${n}，模式串 t=${t.join("")}；need 记录每个字符需要 ${required} 种中的若干次，window 为空，left=0，valid=0，best 尚未找到。`,
    codeLines: { py: [4, 5, 6, 7, 8, 9], js: [2, 3, 4, 5, 6, 7, 8] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "required", value: String(required), changed: true },
      { name: "left", value: "0", changed: true },
      { name: "valid", value: "0", changed: true },
    ],
    visual: windowVisual(s, left, -1, bestStart, bestEnd(), need, window, valid, -1),
    invariant: "不变量：valid 等于 window 中已经满足 need 的字符种类数。",
  });

  for (let right = 0; right < n; right += 1) {
    const ch = s[right];
    push({
      title: `右指针扩入 right=${right}，字符 ${ch}`,
      description: `right 从 ${right - 1} 移到 ${right}，把字符 ${ch} 纳入窗口；窗口暂时是 [${left}, ${right}]，长度 ${right - left + 1}。`,
      codeLines: { py: [10, 11], js: [9, 10, 11] },
      variables: [
        { name: "right", value: String(right), changed: true },
        { name: "ch", value: ch, changed: true },
      ],
      visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, right),
    });

    window[ch] = (window[ch] || 0) + 1;
    const reached = need[ch] !== undefined && window[ch] === need[ch];
    if (reached) valid += 1;
    push({
      title: `更新 window[${ch}] = ${window[ch]}`,
      description: `window[${ch}] 从 ${window[ch] - 1} 增到 ${window[ch]}；need[${ch}] = ${need[ch] === undefined ? "不存在" : need[ch]}，${
        reached ? `刚好相等，valid 增加到 ${valid}。` : `尚未满足或本来就超出，valid 保持 ${valid}。`
      }`,
      codeLines: { py: [12, 13], js: [12] },
      variables: [
        { name: `window[${ch}]`, value: String(window[ch]), changed: true },
        { name: "valid", value: String(valid), changed: reached },
        { name: "required", value: String(required), changed: false },
      ],
      visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, right),
    });

    push({
      title: `检查覆盖：valid=${valid}，required=${required}`,
      description:
        valid === required
          ? `valid=${valid} 已等于 required=${required}，窗口 [${left}, ${right}] 覆盖了 t 的全部字符，可以尝试收缩左端。`
          : `valid=${valid} 小于 required=${required}，窗口还缺 ${
              required - valid
            } 种字符，只能继续右扩。`,
      codeLines: { py: [14], js: [13] },
      variables: [
        { name: "valid", value: String(valid), changed: false },
        { name: "covered", value: String(valid === required), changed: true },
      ],
      visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, -1),
    });

    while (valid === required) {
      const len = right - left + 1;
      const prevBest = bestLen;
      const improved = len < bestLen;
      if (improved) {
        bestLen = len;
        bestStart = left;
      }
      const quiz = !quizzed;
      quizzed = true;
      push({
        title: `覆盖成立：窗口长度 ${len}${improved ? "，更新答案" : "，不更短"}`,
        description: `窗口 [${left}, ${right}] 长度 ${len}，当前最短 ${prevBest === Infinity ? "∞" : prevBest}；${
          improved ? `因为 ${len} < ${prevBest === Infinity ? "∞" : prevBest}，更新 bestStart=${bestStart}、bestLen=${bestLen}。` : `不短于已有答案，保持不变。`
        }`,
        codeLines: { py: [15, 16, 17], js: [14, 15, 16] },
        variables: [
          { name: "len", value: String(len), changed: true },
          { name: "bestLen", value: String(bestLen), changed: improved },
          { name: "bestStart", value: String(bestStart), changed: improved },
        ],
        visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, left),
        quizPrompt: quiz
          ? {
              question: `窗口 [${left}, ${right}] 已经覆盖 t，为什么还要尝试把 left 右移？`,
              options: ["为了找更短的覆盖子串", "因为窗口太长了，答案一定错", "为了让 valid 变大"],
              answerIndex: 0,
              explanation: "覆盖成立时继续收缩左端，才能找到长度更小的答案；收缩后若仍覆盖就继续缩小。",
            }
          : undefined,
      });

      const drop = s[left];
      const beforeValid = valid;
      window[drop] -= 1;
      if (need[drop] !== undefined && window[drop] < need[drop]) valid -= 1;
      left += 1;
      push({
        title: `左指针收缩 left=${left - 1} → ${left}，移出 ${drop}`,
        description: `移出字符 ${drop} 后 window[${drop}]=${window[drop]}；${
          valid < beforeValid
            ? `它低于 need[${drop}]=${need[drop]}，valid 从 ${beforeValid} 减到 ${valid}。`
            : `仍然满足 need[${drop}]=${need[drop]}，valid 保持 ${valid}。`
        } 窗口变成 [${left}, ${right}]。`,
        codeLines: { py: [18, 19, 20, 21, 22], js: [18, 19, 20, 21] },
        variables: [
          { name: "drop", value: drop, changed: true },
          { name: `window[${drop}]`, value: String(window[drop]), changed: true },
          { name: "valid", value: String(valid), changed: valid !== beforeValid },
          { name: "left", value: String(left), changed: true },
        ],
        visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, left - 1),
      });
    }

    push({
      title: `第 ${right + 1} 轮结束：valid=${valid}`,
      description: `本轮处理完下标 ${right}，窗口 [${left}, ${right}] 不再覆盖 t（valid=${valid} < ${required}），当前答案 ${bestText()}。`,
      codeLines: { py: [14], js: [13] },
      variables: [
        { name: "left", value: String(left), changed: false },
        { name: "valid", value: String(valid), changed: false },
      ],
      visual: windowVisual(s, left, right, bestStart, bestEnd(), need, window, valid, -1),
    });
  }

  push({
    title: "最终答案",
    description: bestStart < 0
      ? `扫描完 ${n} 个字符仍未覆盖 t，返回空串；bestLen 仍是无穷大。`
      : `最短覆盖子串是 ${bestText()}，起始下标 ${bestStart}，长度 ${bestLen}；返回 s[${bestStart}..${bestStart + bestLen - 1}]。`,
    codeLines: { py: [23], js: [24] },
    variables: [
      { name: "bestStart", value: String(bestStart), changed: true },
      { name: "bestLen", value: String(bestLen), changed: true },
      { name: "答案", value: bestStart < 0 ? '""' : s.slice(bestStart, bestStart + bestLen).join(""), changed: true },
    ],
    visual: windowVisual(s, left, n - 1, bestStart, bestEnd(), need, window, valid, -1),
  });

  push({
    title: "不变量回顾",
    description: `left 和 right 都只向右移动：right 走了 ${n} 步，left 最多也走 ${n} 步，所以每个字符最多进出窗口各 ${1} 次，总时间 O(${n})。bestLen 始终记录已见过的最短覆盖长度。`,
    codeLines: { py: [14], js: [13] },
    variables: [
      { name: "right 步数", value: String(n), changed: false },
      { name: "left 步数", value: `≤ ${n}`, changed: false },
    ],
    visual: windowVisual(s, left, n - 1, bestStart, bestEnd(), need, window, valid, -1),
    invariant: "两个指针只进不退，窗口内字符计数与 window 映射始终一致。",
  });

  return steps;
}

/* ------------------------------ 对照：暴力枚举 ------------------------------ */

function covers(sub, need) {
  const count = {};
  sub.forEach((ch) => {
    count[ch] = (count[ch] || 0) + 1;
  });
  return Object.keys(need).every((ch) => (count[ch] || 0) >= need[ch]);
}

function contrastGenerateSteps(data) {
  const { s, t } = data;
  const n = s.length;
  const need = needMap(t);
  const steps = [];
  let best = "";
  let bestStart = -1;
  let comparisons = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：暴力枚举所有子串",
    description: `s 长度 ${n}，t=${t.join("")}；暴力法从每个起点 i 出发，逐个延长终点 j，并对子串 s[i..j] 做一次覆盖检查，共约 ${(n * (n + 1)) / 2} 个子串。`,
    codeLines: { py: [10, 11], js: [11, 12] },
    variables: [
      { name: "子串总数", value: String((n * (n + 1)) / 2), changed: true },
      { name: "best", value: '""', changed: true },
    ],
    visual: {
      type: "array",
      mode: "cells",
      items: s.map((ch) => ({ value: ch, state: "idle" })),
      auxRows: [{ title: "best", items: ["空串"] }],
    },
  });

  for (let i = 0; i < n; i += 1) {
    let foundEnd = -1;
    push({
      title: `起点 i=${i} 开始向后延长`,
      description: `从下标 ${i}（字符 ${s[i]}）出发，终点 j 从 ${i} 试到 ${n - 1}；一旦子串覆盖 t 就停下，记录本起点的最短覆盖长度。`,
      codeLines: { py: [15], js: [14] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "起点字符", value: s[i], changed: true },
        { name: "best", value: best || '""', changed: false },
      ],
      visual: {
        type: "array",
        mode: "cells",
        items: s.map((ch, index) => ({ value: ch, state: index === i ? "active" : "idle" })),
        pointers: [{ index: i, name: "i", color: "a" }],
        auxRows: [{ title: "best", items: [best || "空串"] }],
      },
    });
    for (let j = i; j < n; j += 1) {
      comparisons += 1;
      if (covers(s.slice(i, j + 1), need)) {
        foundEnd = j;
        break;
      }
    }
    const sub = foundEnd >= 0 ? s.slice(i, foundEnd + 1) : [];
    const better = foundEnd >= 0 && (best === "" || sub.length < best.length);
    if (better) {
      best = sub.join("");
      bestStart = i;
    }
    push({
      title: `起点 i=${i}：${foundEnd >= 0 ? `找到覆盖子串长度 ${sub.length}` : "无覆盖子串"}`,
      description: `从 i=${i} 开始逐个延长 j，共检查 ${foundEnd >= 0 ? foundEnd - i + 1 : n - i} 个子串；${
        foundEnd >= 0 ? `第一个覆盖子串是 s[${i}..${foundEnd}]，长度 ${sub.length}。` : "直到末尾都不覆盖。"
      }${better ? `它比之前的 best 更短，更新为 ${best}。` : `已有 best=${best || "空"}，不更新。`}`,
      codeLines: { py: [12, 13, 14], js: [13, 14, 15] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "j", value: String(foundEnd >= 0 ? foundEnd : n - 1), changed: true },
        { name: "best", value: best || '""', changed: better },
        { name: "累计检查", value: String(comparisons), changed: true },
      ],
      visual: {
        type: "array",
        mode: "cells",
        items: s.map((ch, index) => ({
          value: ch,
          state:
            index === i
              ? "active"
              : foundEnd >= 0 && index > i && index <= foundEnd
                ? "swap"
                : bestStart >= 0 && index >= bestStart && index < bestStart + best.length
                  ? "done"
                  : "idle",
        })),
        pointers: [{ index: i, name: "i", color: "a" }],
        windowRange: foundEnd >= 0 ? { start: i, end: foundEnd, label: "覆盖子串" } : null,
        auxRows: [{ title: "best", items: [best || "空串"] }],
      },
      quizPrompt:
        i === 0
          ? {
              question: `起点 i=0 找到覆盖子串后，为什么还要继续尝试 i=1？`,
              options: ["可能存在更短的覆盖子串", "i=0 的答案一定错", "必须枚举完所有起点才符合语法"],
              answerIndex: 0,
              explanation: "更靠右的起点可能得到更短的覆盖子串，所以每个起点都要检查。",
            }
          : undefined,
    });
  }

  push({
    title: "暴力法结束",
    description: `所有起点检查完毕，共做了 ${comparisons} 次覆盖检查，最短答案 best=${best || "空串"}；每次检查还要扫描子串，总时间达到 O(${n}² × |t|)。`,
    codeLines: { py: [14], js: [16] },
    variables: [
      { name: "best", value: best || '""', changed: false },
      { name: "覆盖检查", value: String(comparisons), changed: true },
    ],
    visual: {
      type: "array",
      mode: "cells",
      items: s.map((ch) => ({ value: ch, state: "idle" })),
      auxRows: [{ title: "best", items: [best || "空串"] }],
    },
  });

  push({
    title: "暴力法痛点回顾",
    description: `每个起点都从 ${0} 开始重新扫描，子串之间大量重叠却互不复用；n=${n} 时子串总数 ${(n * (n + 1)) / 2}，而滑动窗口只需要 O(${n}) 次进出。`,
    codeLines: { py: [11], js: [12] },
    variables: [{ name: "时间复杂度", value: "O(n²|t|)", changed: false }],
    visual: {
      type: "array",
      mode: "cells",
      items: s.map((ch) => ({ value: ch, state: "idle" })),
    },
  });

  push({
    title: "暴力法不变量回顾",
    description: `best 始终是已检查子串中最短的覆盖串，最终 best=${best || "空串"}；它没有利用任何窗口重叠信息，所以检查次数随 n 增长到 ${(n * (n + 1)) / 2} 个子串级别。`,
    codeLines: { py: [14], js: [16] },
    variables: [{ name: "best", value: best || '""', changed: false }],
    visual: {
      type: "array",
      mode: "cells",
      items: s.map((ch) => ({ value: ch, state: "idle" })),
      auxRows: [{ title: "best", items: [best || "空串"] }],
    },
  });

  return steps;
}

/* ------------------------------ 变式：valid 计数 ------------------------------ */

function variantGenerateSteps(data) {
  const { s, t } = data;
  const n = s.length;
  const need = {};
  const window = {};
  t.forEach((ch) => {
    need[ch] = (need[ch] || 0) + 1;
  });
  const required = Object.keys(need).length;
  let valid = 0;
  let left = 0;
  let bestLen = Infinity;
  let bestStart = -1;
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };
  const bestText = () => (bestStart < 0 ? "未找到" : `${s.slice(bestStart, bestStart + bestLen).join("")}（${bestLen}）`);

  push({
    title: "变式初始化：用数组计数",
    description: `把 need/window 换成定长计数数组（演示里用对象代替），required=${required} 表示 t 中不同字符的种数；valid 记录“刚好达标”的种数。`,
    codeLines: { py: [2, 3, 4, 5, 6, 7], js: [2, 3, 4, 5, 6, 7] },
    variables: [
      { name: "required", value: String(required), changed: true },
      { name: "valid", value: "0", changed: true },
    ],
    visual: hashVisual(need, window, valid, s[0] || "", bestText(), left, -1),
  });

  for (let right = 0; right < n; right += 1) {
    const ch = s[right];
    window[ch] = (window[ch] || 0) + 1;
    const hit = need[ch] !== undefined && window[ch] === need[ch];
    if (hit) valid += 1;
    push({
      title: `扩入 ${ch}：window=${window[ch]}，valid=${valid}`,
      description: `right=${right} 读入 ${ch}，window[${ch}] 变为 ${window[ch]}；need[${ch}]=${need[ch] === undefined ? "无" : need[ch]}，${
        hit ? "刚好达标，valid 加 1。" : "未达标或已超出，valid 不变。"
      }`,
      codeLines: { py: [11, 12, 13, 14, 15], js: [10, 11, 12, 13] },
      variables: [
        { name: "right", value: String(right), changed: true },
        { name: `window[${ch}]`, value: String(window[ch]), changed: true },
        { name: "valid", value: String(valid), changed: hit },
      ],
      visual: hashVisual(need, window, valid, ch, bestText(), left, right),
      quizPrompt:
        right === 0
          ? {
              question: `扩入第一个字符 ${ch} 后，valid 什么时候才会加 1？`,
              options: ["window[ch] 刚好等于 need[ch]", "只要字符出现过就加 1", "窗口长度超过 t 就加 1"],
              answerIndex: 0,
              explanation: "只有某种字符的窗口计数刚好等于需求计数时，才算这一种字符达标。",
            }
          : undefined,
    });

    push({
      title: `valid 检查：${valid} / ${required}`,
      description: `扩入 ${ch} 后 valid=${valid}，required=${required}；${
        valid === required ? "全部种数达标，进入收缩循环。" : `还差 ${required - valid} 种，继续右扩。`
      } window[${ch}]=${window[ch]}，need[${ch}]=${need[ch] === undefined ? "无" : need[ch]}。`,
      codeLines: { py: [16], js: [14] },
      variables: [
        { name: "valid", value: String(valid), changed: false },
        { name: "required", value: String(required), changed: false },
        { name: "covered", value: String(valid === required), changed: true },
      ],
      visual: hashVisual(need, window, valid, ch, bestText(), left, right),
    });

    while (valid === required) {
      const len = right - left + 1;
      if (len < bestLen) {
        bestLen = len;
        bestStart = left;
      }
      push({
        title: `覆盖成立：len=${len}，bestLen=${bestLen}`,
        description: `valid=${valid} 等于 required=${required}，窗口 [${left}, ${right}] 覆盖 t；长度 ${len}，当前最短 ${bestLen}，${
          bestStart === left ? "答案更新为当前窗口。" : "答案保持之前的更短窗口。"
        }`,
        codeLines: { py: [16, 17, 18, 19], js: [14, 15, 16, 17] },
        variables: [
          { name: "len", value: String(len), changed: true },
          { name: "bestLen", value: String(bestLen), changed: true },
        ],
        visual: hashVisual(need, window, valid, s[left], bestText(), left, right),
      });

      const drop = s[left];
      const before = valid;
      if (need[drop] !== undefined && window[drop] === need[drop]) valid -= 1;
      window[drop] -= 1;
      left += 1;
      push({
        title: `移出 ${drop}：valid ${before} → ${valid}`,
        description: `左端字符 ${drop} 离开窗口，window[${drop}] 从 ${window[drop] + 1} 减到 ${window[drop]}；${
          valid < before ? `它不再达标（need=${need[drop]}），valid 减 1。` : "它仍然达标，valid 不变。"
        } left 变为 ${left}。`,
        codeLines: { py: [20, 21, 22, 23, 24], js: [18, 19, 20, 21] },
        variables: [
          { name: "drop", value: drop, changed: true },
          { name: `window[${drop}]`, value: String(window[drop]), changed: true },
          { name: "valid", value: String(valid), changed: valid !== before },
          { name: "left", value: String(left), changed: true },
        ],
        visual: hashVisual(need, window, valid, drop, bestText(), left, right),
      });
    }
  }

  push({
    title: "变式结束：最短答案",
    description: `扫描完毕，bestLen=${bestLen === Infinity ? "∞" : bestLen}，答案 ${bestText()}；valid 计数让“是否覆盖”从每次 O(|t|) 降到 O(1)。`,
    codeLines: { py: [25], js: [24] },
    variables: [
      { name: "bestStart", value: String(bestStart), changed: true },
      { name: "bestLen", value: String(bestLen), changed: true },
    ],
    visual: hashVisual(need, window, valid, "", bestText(), left, n - 1),
  });

  push({
    title: "变式不变量回顾",
    description: `任意时刻 valid 恰好等于满足 window[ch] ≥ need[ch] 的字符种数；窗口只增不减地向右移动，所以总时间 O(${n})，空间为不同字符数。`,
    codeLines: { py: [16], js: [14] },
    variables: [{ name: "时间复杂度", value: "O(n)", changed: false }],
    visual: hashVisual(need, window, valid, "", bestText(), left, n - 1),
    invariant: "valid 只统计刚好达标的字符种数，收缩时同一种字符最多让 valid 减 1。",
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0076",
  number: 76,
  order: 12,
  title: "最小覆盖子串",
  difficulty: "困难",
  categoryId: "substring",
  estimatedTime: "50~80 分钟",
  signals: ["最短覆盖", "need 与 window", "右扩左缩", "更新答案"],
  tags: ["滑动窗口", "哈希表", "字符串"],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0076",
  hrefHot: "problem.html?id=lc0076",
  dataFile: "hot100/data/lc0076.js",
  oneLiner: "右扩补足 need、左缩逼近最短，valid 计数让覆盖判断变成 O(1)，整体 O(n)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你两个字符串 s 和 t，请在 s 中找一个最短的连续子串，使它包含 t 中的全部字符（同一种字符的数量也要够）。如果有多个同样短，返回任意一个；如果根本找不到，返回空串。</p><p>“覆盖”不是“包含 t 作为连续片段”，而是 s 的这段子串里每种 t 字符的个数都不少于 t 中出现的次数。窗口可以右扩直到覆盖，再左缩直到不覆盖，如此往复。</p>",
    examples: [
      {
        input: "ADOBECODEBANC | ABC",
        output: "BANC",
        explanation: "BANC 包含 A、B、C 各一次，长度 4，是最短的覆盖子串；更短的子串都缺至少一种字符。",
      },
      {
        input: "a | a",
        output: "a",
        explanation: "只有一个字符，它刚好覆盖 t，窗口长度 1 就是答案。",
      },
      {
        input: "a | aa",
        output: "（空串）",
        explanation: "s 中只有一个 a，但 t 需要两个 a，永远无法覆盖，返回空串。",
      },
    ],
    constraints: [
      "1 ≤ |s| ≤ 40（教学演示上限）：主串越长，窗口伸缩次数越多，但总操作仍是线性的。",
      "1 ≤ |t| ≤ 20：t 越短越容易覆盖，t 比 s 还长时直接无解。",
      "s 与 t 只由英文字母组成：字符种类有限，所以计数表可以用映射或定长数组。",
      "答案保证唯一或允许返回任意最短者：多个同长答案时，先更新到的那个即可。",
    ],
    terms: [
      "need：t 中每个字符需要的次数。",
      "window：当前窗口内每个字符出现的次数。",
      "valid：已经满足 need 的字符种数。",
      "覆盖：window[ch] ≥ need[ch] 对所有 t 中字符成立。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>看到“最短的连续子串且要包含某些字符”，就是可变长度滑动窗口：右端负责补足条件，左端负责压缩长度。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>valid 始终等于“window 计数已达到 need 的字符种数”；valid === required 等价于窗口覆盖 t。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用两个计数映射 need 与 window，右扩时更新 window 并维护 valid，覆盖时记录长度并左缩，直到不覆盖。</p>",
  ],

  analogyHtml:
    "<p>生活类比：采购清单式购物。你推着购物车在货架间前进（右指针），清单上每样东西都要买到规定数量；当清单全部凑齐（valid 达标），你尝试把最早拿的商品放回去（左缩），只要清单仍齐全就继续放，以此让购物车尽量短。</p><ul><li>清单 = need，购物车 = window。</li><li>已凑齐的品类数 = valid。</li><li>放回商品后某样不足 = valid 减 1，必须停止收缩。</li></ul><p>配合第 1 张交互图“need / window 计数面板与窗口伸缩”阅读，效果更好。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子串</div><div class=\"compare-body\"><ul><li>起点 i 有 n 种，终点 j 有 n-i 种，共约 n²/2 个子串。</li><li>每个子串都要重新统计字符并检查是否覆盖 t，成本再乘 |t|。</li><li>相邻子串高度重叠，计数却被反复重算。</li></ul><div class=\"compare-highlight\">冗余来源：同一个字符在大量子串中被重复统计。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 滑动窗口 + valid 计数</div><div class=\"compare-body\"><ul><li>right 扩入时只更新一个字符的计数；left 缩出时同理。</li><li>valid 记录达标种类数，覆盖判断 O(1)。</li><li>每个指针最多走 n 步，总时间 O(n)，空间 O(|t|)。</li></ul><div class=\"compare-highlight\">优化依据：窗口计数可增量维护，不需要重新扫描子串。</div></div></div>",

  insightHtml:
    "<p>核心思想：固定右端 right 时，如果窗口 [left, right] 已经覆盖 t，那么任何更靠右的 left' 只会让窗口更短；因此可以一直左缩到刚好不覆盖，再右扩。两个指针都只向右，这正是 O(n) 的来源。</p><p>状态定义：window 为窗口字符计数，valid 为满足 window[ch] ≥ need[ch] 的字符种数。转移：右扩 ch → window[ch] 加 1，若正好等于 need[ch] 则 valid 加 1；左缩 drop → window[drop] 减 1，若减后小于 need[drop] 则 valid 减 1。</p><p>公式：valid === required ⇔ 对每个 ch ∈ t 都有 window[ch] ≥ need[ch] ⇔ 窗口覆盖 t。</p>",

  proofHtml:
    "<p>初始化：窗口为空，window 全为 0，valid=0，不覆盖任何非空 t，不变量成立。</p><p>保持：扩入字符时，只有 window[ch] 从 need[ch]-1 变成 need[ch] 才让 valid 加 1，恰好对应“这种字符刚达标”；缩出时只有 window[drop] 从 need[drop] 变成 need[drop]-1 才减 1，恰好对应“这种字符不再达标”。其他情况 valid 不变，所以 valid 始终等于达标种类数。</p><p>终止：右指针走完 s。每次覆盖成立都先更新答案再收缩，因此最短的覆盖窗口一定在某次 while 的第一次迭代中被记录，答案正确。</p>",

  walkthroughHtml:
    "<ol><li>s=ADOBECODEBANC，t=ABC，need={A:1,B:1,C:1}，required=3。</li><li>right=0..4 依次扩入 A、D、O、B、E：valid 从 0 到 1（A）再到 2（B），窗口 [0,4] 仍未覆盖。</li><li>right=5 扩入 C：window[C]=1=need[C]，valid=3，窗口 [0,5] 覆盖，长度 6，best=ADOBEC。</li><li>左缩：移出 A 后 window[A]=0&lt;1，valid=2，窗口 [1,5] 不再覆盖，停止。</li><li>right 继续到 10（第二个 C）：窗口 [1,10]，长度 10，不如 6，不更新。</li><li>left 缩到 5 时移出 B，valid 降到 2，窗口 [5,10]=CODEBA 不覆盖。</li><li>right 继续到 12，扩入 C：窗口 [5,12]=CODEBANC 覆盖，长度 8，不更新。</li><li>持续左缩到 [9,12]=BANC，长度 4 &lt; 6，best 更新为 BANC；再移出 B 后不覆盖，结束。</li></ol>",

  complexity: {
    time: "O(|s| + |t|)",
    space: "O(|t|)",
    best: "O(|s| + |t|)",
    worst: "O(|s| + |t|)",
    amortized: "O(1) 每个字符",
    reason: "right 与 left 各最多移动 |s| 次，每次只做常数次计数操作；空间来自 need/window 两个映射。",
    prerequisites: ["滑动窗口", "计数映射"],
    signals: ["最短覆盖", "need 与 window", "右扩左缩"],
  },

  figures: [
    {
      id: "fig-76-counts",
      title: "need / window 计数面板与窗口伸缩",
      instruction: "切换视角并点击热点：查看 need、window、valid 三者如何协同判断覆盖。",
      caption: "以 s=ADOBECODEBANC、t=ABC 为例，valid 达标时窗口才允许左缩。",
      svgModes: [
        {
          id: "counts",
          label: "计数视角：need 与 window 对照",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="need 与 window 计数对照">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="need" tabindex="0" role="button">
<rect x="40" y="40" width="330" height="110" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">need：A:1  B:1  C:1</text>
<text x="205" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">t=ABC 的目标计数，全程不变</text>
<text x="205" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">required = 3 种字符</text>
</g>
<g class="diagram-hotspot" data-hotspot="window" tabindex="0" role="button">
<rect x="390" y="40" width="330" height="110" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="555" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">window：A:1  B:1  C:0</text>
<text x="555" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">当前窗口 [0,4] = ADOBE</text>
<text x="555" y="118" text-anchor="middle" font-size="11" fill="var(--text-secondary)">C 还没出现，差 1 种</text>
</g>
<g class="diagram-hotspot" data-hotspot="valid" tabindex="0" role="button">
<rect x="40" y="176" width="330" height="110" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">valid = 2 / 3</text>
<text x="205" y="230" text-anchor="middle" font-size="11" fill="var(--text-secondary)">A 与 B 达标，C 未达标</text>
<text x="205" y="254" text-anchor="middle" font-size="11" fill="var(--text-secondary)">valid &lt; required，只能右扩</text>
</g>
<g class="diagram-hotspot" data-hotspot="best" tabindex="0" role="button">
<rect x="390" y="176" width="330" height="110" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">best：尚未找到</text>
<text x="555" y="230" text-anchor="middle" font-size="11" fill="var(--text-secondary)">覆盖成立时用长度挑战 bestLen</text>
<text x="555" y="254" text-anchor="middle" font-size="11" fill="var(--text-secondary)">right=5 后第一次得到 ADOBEC（6）</text>
</g>
<g class="diagram-hotspot" data-hotspot="formula" tabindex="0" role="button">
<rect x="40" y="302" width="680" height="26" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.2"/>
<text x="380" y="320" text-anchor="middle" font-size="12" fill="var(--text-primary)">覆盖判定：valid === required ⇔ 对每个 ch ∈ t 都有 window[ch] ≥ need[ch]</text>
</g>
</svg>`,
          hotspots: [
            { id: "need", title: "need 目标计数", detail: "need 由 t=ABC 得到 {A:1, B:1, C:1}，required 是不同字符种数 3；它在整个算法中保持不变，是覆盖判断的唯一标准，窗口计数只与它逐项比较。", relatedFrame: "trace" },
            { id: "window", title: "window 窗口计数", detail: "窗口 [0,4]=ADOBE 时 window 为 {A:1, D:1, O:1, B:1, E:1}，其中 A、B 已达到 need，C 仍是 0，所以还差 1 种字符，valid=2；D、O、E 不属于模式串，多出来也不影响覆盖判断，它只用于计数，不参与是否覆盖的判定。", relatedFrame: "trace" },
            { id: "valid", title: "valid 达标种数", detail: "valid 只数“已达标”的种类：此刻 A 与 B 达标、C 未达标，所以 valid=2；它小于 required=3，窗口只能继续右扩，必须等 C 出现才能进入 while 收缩。", relatedFrame: "trace" },
            { id: "best", title: "best 最短答案", detail: "best 在第一次覆盖时被写成 ADOBEC（长度 6），之后只有更短的覆盖窗口才会替换它；最终答案是长度 4 的 BANC，bestLen 从 6 降到 4，这说明最短答案不一定来自第一次覆盖。", relatedFrame: "trace" },
            { id: "formula", title: "覆盖判定公式", detail: "valid 等于 required 当且仅当每种 t 字符的窗口计数都不少于 need；这比每次重新扫描子串快得多，是 O(1) 判断覆盖的核心公式。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "expand-shrink",
          label: "伸缩视角：右扩补足、左缩变短",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="窗口右扩左缩">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="right" tabindex="0" role="button">
<rect x="40" y="60" width="220" height="90" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="150" y="88" text-anchor="middle" font-size="13" fill="var(--text-primary)">right 右扩</text>
<text x="150" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">补足 window 计数</text>
<text x="150" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">valid 可能 +1</text>
</g>
<g class="diagram-hotspot" data-hotspot="left" tabindex="0" role="button">
<rect x="280" y="60" width="220" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="390" y="88" text-anchor="middle" font-size="13" fill="var(--text-primary)">left 左缩</text>
<text x="390" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只在覆盖成立时进行</text>
<text x="390" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">valid 可能 -1</text>
</g>
<g class="diagram-hotspot" data-hotspot="covered" tabindex="0" role="button">
<rect x="520" y="60" width="200" height="90" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="620" y="88" text-anchor="middle" font-size="13" fill="var(--text-primary)">覆盖成立</text>
<text x="620" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">valid = required</text>
<text x="620" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">进入 while 收缩</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0" role="button">
<rect x="40" y="180" width="680" height="120" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="210" text-anchor="middle" font-size="13" fill="var(--text-primary)">每次 while 迭代：先比较长度，再移出 s[left]</text>
<text x="380" y="238" text-anchor="middle" font-size="11" fill="var(--text-secondary)">ADOBEC（6）→ 不覆盖；CODEBANC（8）→ 不覆盖；BANC（4）→ 更新</text>
<text x="380" y="264" text-anchor="middle" font-size="11" fill="var(--text-secondary)">移出后 valid 下降时立即停止，窗口回到“刚好不覆盖”</text>
<text x="380" y="286" text-anchor="middle" font-size="11" fill="var(--text-secondary)">答案长度只减不增，所以 best 一旦更新就是更优解</text>
</g>
</svg>`,
          hotspots: [
            { id: "right", title: "右扩", detail: "right 每前进一步就扩入 1 个字符，更新 window 计数；如果该字符刚好达到 need，valid 加 1，窗口向“覆盖”靠近，right 一共最多走 n 步，不会回头。", relatedFrame: "trace" },
            { id: "left", title: "左缩", detail: "left 只在覆盖成立时移动：先记录当前长度，再移出左端字符；一旦某种字符低于 need，valid 减 1 并退出 while，left 也最多走 n 步。", relatedFrame: "trace" },
            { id: "covered", title: "覆盖成立", detail: "valid 等于 required 时窗口覆盖 t，例如 [5,12]=CODEBANC 时 valid=3；此时不能继续右扩（只会更长），而应尽量左缩寻找更短答案，这是窗口长度可以继续变小的唯一时机。", relatedFrame: "trace" },
            { id: "answer", title: "答案更新", detail: "每次 while 迭代都比较 right-left+1 与 bestLen：ADOBEC 是 6，CODEBANC 是 8，BANC 是 4；4 最小，所以 bestLen 最终停在 4，每次收缩前都先比较，避免错过刚刚覆盖的窗口，这就是先记录后收缩的原因。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      legend: [
        { name: "covered", label: "已覆盖窗口" },
        { name: "uncovered", label: "未覆盖窗口" },
      ],
      beforeAfter: {
        beforeLabel: "右扩：valid 未达标",
        afterLabel: "左缩：覆盖后压缩",
        sliderLabel: "对比滑杆：拖动查看“补足计数”与“压缩窗口”两种状态",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"右扩状态\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">右扩：窗口 [0,4]，valid=2 &lt; 3</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">缺 C，还不能收缩</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"左缩状态\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">左缩：窗口 [5,12]，valid=3 = 3</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">覆盖成立，长度 8，继续压缩到 BANC</text></svg>",
      },
    },
    {
      id: "fig-76-brute-vs-window",
      title: "暴力逐段比较 vs 滑动窗口",
      instruction: "切换视角并点击热点，比较两种做法在每个子串上的成本差异。",
      caption: "暴力对每个子串重新统计；滑动窗口只维护增量计数。",
      svgModes: [
        {
          id: "brute",
          label: "暴力：每个子串重新统计",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="暴力枚举子串">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="starts" tabindex="0" role="button">
<rect x="50" y="50" width="660" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="78" text-anchor="middle" font-size="13" fill="var(--text-primary)">起点 i 从 0 到 12：13 个起点</text>
<text x="380" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个起点都要重新向后延长 j</text>
</g>
<g class="diagram-hotspot" data-hotspot="substrings" tabindex="0" role="button">
<rect x="50" y="140" width="660" height="70" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">子串总数 = 13 × 14 / 2 = 91</text>
<text x="380" y="192" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个子串都检查一次是否覆盖</text>
</g>
<g class="diagram-hotspot" data-hotspot="recount" tabindex="0" role="button">
<rect x="50" y="230" width="320" height="80" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="210" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">重复统计</text>
<text x="210" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">相邻子串共享大量字符</text>
<text x="210" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">计数却从零重算</text>
</g>
<g class="diagram-hotspot" data-hotspot="cost" tabindex="0" role="button">
<rect x="390" y="230" width="320" height="80" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="550" y="258" text-anchor="middle" font-size="13" fill="var(--text-primary)">总成本 O(n²·|t|)</text>
<text x="550" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=13 时仍有 91 个子串</text>
<text x="550" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=1000 时约 50 万</text>
</g>
</svg>`,
          hotspots: [
            { id: "starts", title: "起点枚举", detail: "暴力从每个下标 i 出发，i 可以取 0 到 n-1，共 n=13 个起点；每个起点都要独立地重新延长终点，起点之间没有任何信息共享。", relatedFrame: "contrast" },
            { id: "substrings", title: "子串数量", detail: "长度为 n 的串共有 n(n+1)/2 个连续子串，n=13 时是 91 个；每个子串都要做一次覆盖检查，规模一大就难以承受，n=1000 时约 50 万个。", relatedFrame: "contrast" },
            { id: "recount", title: "重复统计", detail: "子串 ADOBE 与 ADOBEC 只差一个字符，暴力却把前面 5 个字符重新数一遍；这种重复是滑动窗口要消除的核心浪费。", relatedFrame: "contrast" },
            { id: "cost", title: "复杂度", detail: "总成本约为子串数乘以检查成本，即 O(n²·|t|)；滑动窗口把每个字符的进出摊到常数次，降到 O(n+|t|)，n=13 时约 26 次操作，两者的差距会随 n 和 |t| 增大。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "window",
          label: "滑动窗口：增量维护",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="滑动窗口增量维护">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="enter" tabindex="0" role="button">
<rect x="50" y="50" width="320" height="80" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="210" y="78" text-anchor="middle" font-size="13" fill="var(--text-primary)">进入：只加 1 个字符</text>
<text x="210" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">window[ch] += 1</text>
<text x="210" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">必要时 valid += 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="leave" tabindex="0" role="button">
<rect x="390" y="50" width="320" height="80" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="550" y="78" text-anchor="middle" font-size="13" fill="var(--text-primary)">离开：只减 1 个字符</text>
<text x="550" y="102" text-anchor="middle" font-size="11" fill="var(--text-secondary)">window[ch] -= 1</text>
<text x="550" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">必要时 valid -= 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="each-once" tabindex="0" role="button">
<rect x="50" y="150" width="660" height="70" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个字符最多被 right 加入一次、被 left 移出一次</text>
<text x="380" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">总操作 ≤ 2n = 26 次（n=13），与子串数量 91 无关</text>
</g>
<g class="diagram-hotspot" data-hotspot="best-only" tabindex="0" role="button">
<rect x="50" y="240" width="660" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案只增不减地比较：bestLen 从 ∞ 到 6 再到 4</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不回溯，因此不需要保存所有子串</text>
</g>
</svg>`,
          hotspots: [
            { id: "enter", title: "进入窗口", detail: "右扩时只处理 1 个新字符：window 计数加一，如果刚好达到 need 就让 valid 加一；其他字符完全不受影响，单步成本是常数。", relatedFrame: "trace" },
            { id: "leave", title: "离开窗口", detail: "左缩时也只处理 1 个字符：window 计数减一，如果因此低于 need 就让 valid 减一；这就是增量维护的全部成本，不需要重扫窗口。", relatedFrame: "trace" },
            { id: "each-once", title: "每个字符只进出一次", detail: "right 从 0 走到 n-1，left 也最多走 n 步，所以 n=13 时总操作不超过 26 次，而暴力要面对 91 个子串，差距随 n 增大而拉大，均摊到每个字符是常数时间。", relatedFrame: "trace" },
            { id: "best-only", title: "只记录最短", detail: "bestLen 初始为无穷大，第一次覆盖得到 6，后来得到 4；它只减不增，所以不需要保存所有子串再比较，额外空间只剩计数映射。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "暴力：91 个子串",
        afterLabel: "窗口：≤26 次操作",
        sliderLabel: "对比滑杆：拖动查看两种做法的操作规模",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力规模\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">暴力：91 个子串 × 每次覆盖检查</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(n²·|t|)，大量重复统计</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"窗口规模\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">滑动窗口：26 次进出 + O(1) 覆盖判断</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(n+|t|)，答案 BANC</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-window",
      title: "主解法 trace：右扩补足、左缩求最短",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示可变窗口：right 扩入字符并更新 need/window 与 valid，覆盖成立后 left 收缩并挑战最短长度。与 contrast 场景的暴力枚举相比，它从不重扫子串，只做增量计数，并在第一次窗口覆盖时给出“为什么还要左缩”的预测问题。",
      presets: [
        { label: "常规：ADOBECODEBANC | ABC", value: "ADOBECODEBANC | ABC", explanation: "常规用例，答案 BANC（长度 4），经历多次覆盖与收缩。" },
        { label: "边界：模式串在末尾 abc | c", value: "abc | c", explanation: "边界用例，覆盖窗口只能从最后一个字符开始，答案 c。" },
        { label: "反直觉：一长串 a 才等到 b", value: "aaaaaaaab | ab", explanation: "反直觉用例，b 出现前 valid 一直是 1，出现后连续收缩 8 次。" },
      ],
      inputHint: {
        hint: "输入格式：主串 s | 模式串 t（只含英文字母）",
        placeholder: "例如: ADOBECODEBANC | ABC",
        example: "ADOBECODEBANC | ABC",
        limits: "主串最多 40 个字母、模式串最多 20 个字母；空串、数字、缺少分隔符都会返回温和错误。",
      },
      parseInput: parseLc0076Input,
      code: {
        py: "from collections import Counter\n\ndef min_window(s, t):\n    need = Counter(t)\n    window = {}\n    left = 0\n    valid = 0\n    best_len = float(\"inf\")\n    best_start = 0\n    for right, ch in enumerate(s):\n        window[ch] = window.get(ch, 0) + 1\n        if ch in need and window[ch] == need[ch]:\n            valid += 1\n        while valid == len(need):\n            if right - left + 1 < best_len:\n                best_len = right - left + 1\n                best_start = left\n            drop = s[left]\n            window[drop] -= 1\n            if drop in need and window[drop] < need[drop]:\n                valid -= 1\n            left += 1\n    return \"\" if best_len == float(\"inf\") else s[best_start:best_start + best_len]",
        js: "function minWindow(s, t) {\n  const need = new Map();\n  for (const ch of t) need.set(ch, (need.get(ch) || 0) + 1);\n  const window = new Map();\n  let left = 0;\n  let valid = 0;\n  let bestLen = Infinity;\n  let bestStart = 0;\n  for (let right = 0; right < s.length; right += 1) {\n    const ch = s[right];\n    window.set(ch, (window.get(ch) || 0) + 1);\n    if (need.has(ch) && window.get(ch) === need.get(ch)) valid += 1;\n    while (valid === need.size) {\n      if (right - left + 1 < bestLen) {\n        bestLen = right - left + 1;\n        bestStart = left;\n      }\n      const drop = s[left];\n      window.set(drop, window.get(drop) - 1);\n      if (need.has(drop) && window.get(drop) < need.get(drop)) valid -= 1;\n      left += 1;\n    }\n  }\n  return bestLen === Infinity ? \"\" : s.slice(bestStart, bestStart + bestLen);\n}",
      },
      lineNotes: {
        py: {
          "4": "need 是目标计数，之后不再修改。",
          "7": "valid 记录已满足 need 的字符种数。",
          "12": "只有刚好等于 need 时才加 1，超过不算新种类。",
          "14": "while 保证每次覆盖都尝试收缩。",
          "20": "移出后低于 need 才减 1。",
          "23": "无解时返回空串。",
        },
        js: {
          "3": "用 Map 建立 need 计数。",
          "12": "刚好达标时 valid 加一。",
          "13": "覆盖成立就进入收缩循环。",
          "20": "低于 need 时 valid 减一。",
          "24": "无解返回空串。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：valid 等于 window 计数满足 need 的字符种数；窗口内计数与 window 映射一致。",
      quizPromptCount: 2,
      ariaLabel: "最小覆盖子串动画舞台：字符数组、左右指针与 need/window 计数行同步。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力枚举所有子串",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示暴力法：每个起点都向后延长终点，并对每个子串重新统计字符。与 trace 的滑动窗口相比，它能说明“重叠子串被反复计数”这一冗余，并量化检查次数。",
      presets: [
        { label: "常规：ADOBECODEBANC | ABC", value: "ADOBECODEBANC | ABC", explanation: "常规用例，暴力得到与窗口相同的 BANC，但检查次数多得多。" },
        { label: "边界：ab | b", value: "ab | b", explanation: "边界用例，最短覆盖只有一个字符，起点 0 需要延长到 b。" },
        { label: "反直觉：abcabc | abc", value: "abcabc | abc", explanation: "反直觉用例，多个起点都能覆盖，答案长度都是 3。" },
      ],
      inputHint: {
        hint: "输入格式：主串 s | 模式串 t",
        placeholder: "例如: ADOBECODEBANC | ABC",
        example: "abcabc | abc",
        limits: "主串最多 40 个字母、模式串最多 20 个字母；非法字符或空串返回 ok:false。",
      },
      parseInput: parseLc0076Input,
      code: {
        py: "def covers(sub, need):\n    count = {}\n    for ch in sub:\n        count[ch] = count.get(ch, 0) + 1\n    for ch, k in need.items():\n        if count.get(ch, 0) < k:\n            return False\n    return True\n\ndef min_window_brute(s, t):\n    need = {}\n    for ch in t:\n        need[ch] = need.get(ch, 0) + 1\n    best = \"\"\n    for i in range(len(s)):\n        for j in range(i, len(s)):\n            sub = s[i:j + 1]\n            if covers(sub, need) and (not best or len(sub) < len(best)):\n                best = sub\n    return best",
        js: "function covers(sub, need) {\n  const count = {};\n  for (const ch of sub) count[ch] = (count[ch] || 0) + 1;\n  for (const [ch, k] of need) {\n    if ((count[ch] || 0) < k) return false;\n  }\n  return true;\n}\n\nfunction minWindowBrute(s, t) {\n  const need = new Map();\n  for (const ch of t) need.set(ch, (need.get(ch) || 0) + 1);\n  let best = \"\";\n  for (let i = 0; i < s.length; i += 1) {\n    for (let j = i; j < s.length; j += 1) {\n      const sub = s.slice(i, j + 1);\n      if (covers(sub, need) && (!best || sub.length < best.length)) best = sub;\n    }\n  }\n  return best;\n}",
      },
      lineNotes: {
        py: {
          "2": "count 每次从空对象开始统计子串。",
          "6": "任意字符不足就返回 False。",
          "15": "双重循环枚举起点与终点。",
          "17": "每个子串都重新调用 covers。",
        },
        js: {
          "2": "计数对象从零开始。",
          "5": "逐字符检查是否满足 need。",
          "15": "i 为起点，j 为终点。",
          "17": "covers 对每个子串重新计数。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：best 始终是已检查过的覆盖子串中最短的那个。",
      quizPromptCount: 1,
      ariaLabel: "暴力枚举动画舞台：数组高亮起点与覆盖子串。",
    },
    {
      id: "scene-variant-valid",
      title: "变式：valid 计数与哈希面板",
      kind: "variant",
      visualizerType: "hash-map",
      summary:
        "该场景换成 hash-map 渲染器，把 need 与 window 的每个字符计数摊在桶里，重点演示 valid 何时加减。它补充 trace 场景里“计数面板”的可视化细节，并在第一步询问 valid 何时才会增加。",
      presets: [
        { label: "常规：ADOBECODEBANC | ABC", value: "ADOBECODEBANC | ABC", explanation: "常规用例，valid 三次达到 3，答案 BANC。" },
        { label: "边界：ab | b", value: "ab | b", explanation: "边界用例，一次达标、一次收缩，valid 从 0 到 1 再到 0。" },
        { label: "反直觉：aaab | ab", value: "aaab | ab", explanation: "反直觉用例，a 的窗口计数超过 need，valid 不受超出影响。" },
      ],
      inputHint: {
        hint: "输入格式：主串 s | 模式串 t",
        placeholder: "例如: aaab | ab",
        example: "aaab | ab",
        limits: "主串最多 40 个字母、模式串最多 20 个字母；空串与非法字符返回 ok:false。",
      },
      parseInput: parseLc0076Input,
      code: {
        py: "def min_window_count(s, t):\n    need = [0] * 128\n    for ch in t:\n        need[ord(ch)] += 1\n    window = [0] * 128\n    required = len(set(t))\n    valid = 0\n    left = 0\n    best_len = 10 ** 9\n    best_start = 0\n    for right in range(len(s)):\n        c = ord(s[right])\n        window[c] += 1\n        if need[c] > 0 and window[c] == need[c]:\n            valid += 1\n        while valid == required:\n            if right - left + 1 < best_len:\n                best_len = right - left + 1\n                best_start = left\n            d = ord(s[left])\n            if need[d] > 0 and window[d] == need[d]:\n                valid -= 1\n            window[d] -= 1\n            left += 1\n    return \"\" if best_len == 10 ** 9 else s[best_start:best_start + best_len]",
        js: "function minWindowCount(s, t) {\n  const need = new Array(128).fill(0);\n  for (const ch of t) need[ch.charCodeAt(0)] += 1;\n  const window = new Array(128).fill(0);\n  const required = new Set(t).size;\n  let valid = 0;\n  let left = 0;\n  let bestLen = Infinity;\n  let bestStart = 0;\n  for (let right = 0; right < s.length; right += 1) {\n    const c = s.charCodeAt(right);\n    window[c] += 1;\n    if (need[c] > 0 && window[c] === need[c]) valid += 1;\n    while (valid === required) {\n      if (right - left + 1 < bestLen) {\n        bestLen = right - left + 1;\n        bestStart = left;\n      }\n      const d = s.charCodeAt(left);\n      if (need[d] > 0 && window[d] === need[d]) valid -= 1;\n      window[d] -= 1;\n      left += 1;\n    }\n  }\n  return bestLen === Infinity ? \"\" : s.slice(bestStart, bestStart + bestLen);\n}",
      },
      lineNotes: {
        py: {
          "2": "定长数组按字符编码计数。",
          "6": "required 是不同字符种数。",
          "14": "刚好等于 need 才算达标。",
          "21": "减之前判断是否刚好达标。",
        },
        js: {
          "2": "128 个 ASCII 槽位。",
          "5": "Set 去重得到种数。",
          "13": "刚好达到 need 时 valid 加一。",
          "21": "先判断再减计数。",
        },
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：valid 等于 window[ch] ≥ need[ch] 的字符种数，超出不会重复计数。",
      quizPromptCount: 1,
      ariaLabel: "哈希计数动画舞台：need/window 桶与 valid 侧栏同步更新。",
    },
  ],

  pitfalls: [
    {
      title: "窗口计数减成负数后仍让 valid 保持达标",
      badHtml: "<p>错误做法：左缩时先减 window，再用 window[drop] ≥ need[drop] 判断是否减 valid，导致减完后比较的对象已经变了。</p>",
      goodHtml: "<p>正确做法：先在减之前判断 window[drop] 是否刚好等于 need[drop]，达标才让 valid 减 1，然后才减计数。</p>",
      badCode: "window[drop] -= 1;\nif (window[drop] >= need[drop]) valid -= 1; // 条件反了",
      goodCode: "if (need[drop] && window[drop] === need[drop]) valid -= 1;\nwindow[drop] -= 1;",
      why: "valid 统计的是“刚好达标”的种数；减计数之后再比较会得到错误的状态，甚至把未达标的字符也算进去。",
    },
    {
      title: "右扩时只要出现过就加 valid",
      badHtml: "<p>错误做法：window[ch] ≥ need[ch] 就 valid 加 1，超出的重复字符会重复计数。</p>",
      goodHtml: "<p>正确做法：只有 window[ch] === need[ch] 的那一次才加 1，之后再多也不算新种类。</p>",
      badCode: "if (need.has(ch) && window.get(ch) >= need.get(ch)) valid += 1;",
      goodCode: "if (need.has(ch) && window.get(ch) === need.get(ch)) valid += 1;",
      why: "用 ≥ 会让同一字符反复加 1，valid 虚高，窗口还没覆盖就被误判为覆盖。",
    },
  ],

  interview: [
    {
      question: "为什么 valid 可以用“种数”而不是“总次数”？",
      answer:
        "覆盖条件要求每种字符各自达标，不同字符之间互不替代；把每种字符压缩成一个“是否达标”的布尔量，valid 就是这些布尔量之和，等于种数即可判断全部达标。",
      followUp: "如果 t 中有重复字符，required 应该是什么？",
    },
    {
      question: "如何把返回最短子串改成返回最短长度？",
      answer:
        "不需要保存 bestStart，只需在覆盖时更新 bestLen = min(bestLen, right-left+1)，返回时无解给 0，有解给 bestLen；空间仍是 O(|t|)。",
      followUp: "如果要返回所有最短覆盖子串，需要改哪里？",
    },
    {
      question: "字符集很大（Unicode）时计数结构怎么选？",
      answer:
        "用哈希映射最稳妥；ASCII 场景可以用 128 定长数组换取常数速度；Unicode 建议 Map 或对象，避免分配巨大的码点数组。",
      followUp: "Map 与定长数组在这个算法中的复杂度差别是什么？",
    },
  ],

  quiz: [
    {
      question: "valid 在什么时刻加 1？",
      options: ["window[ch] 刚好等于 need[ch]", "window[ch] 大于 need[ch]", "只要扩入 ch"],
      answerIndex: 0,
      explanation: "刚好达标那一次才代表这种字符从“不满足”变成“满足”，之后再多也不增加种数。",
    },
    {
      question: "覆盖成立后为什么先比较长度再左缩？",
      options: ["先记录当前窗口，避免错过最短答案", "左缩之后窗口一定更短", "为了增加 valid"],
      answerIndex: 0,
      explanation: "当前窗口是覆盖的，先挑战 bestLen 再收缩；收缩后可能不再覆盖。",
    },
    {
      question: "left 和 right 总共移动多少次？",
      options: ["各最多 n 次，总计 O(n)", "O(n²)", "取决于 t 的长度"],
      answerIndex: 0,
      explanation: "两个指针都只向右，每步移动一次，总移动次数不超过 2n。",
    },
    {
      question: "s=a、t=aa 时返回什么？",
      options: ["空串", "a", "aa"],
      answerIndex: 0,
      explanation: "s 中只有一个 a，无法满足 t 需要两个 a 的覆盖条件，返回空串。",
    },
  ],

  relatedProblems: [
    { id: "lc0239", reason: "同为滑动窗口，固定窗口用单调队列，可变窗口用计数与 valid。" },
    { id: "lc0438", reason: "找到所有字母异位词也是定长窗口 + 计数，可与本题的伸缩窗口对照。" },
    { id: "lc0560", reason: "和为 K 的子数组用前缀和差值，是“子串/子数组”家族的另一思路。" },
  ],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
};

export default PROBLEM_DATA;
