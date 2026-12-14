// LC763 - 划分字母区间 (Partition Labels)
// Generated according to HOT100_SPEC.md 5.2~5.5, 6.1~6.3, 7.5, 9

const MAX_STEPS = 500;

/* ------------------------------ 双语代码 ------------------------------ */

const tracePy = `def partition_labels(s):
    last = {}
    for i, ch in enumerate(s):
        last[ch] = i
    res = []
    start = 0
    end = 0
    for i, ch in enumerate(s):
        end = max(end, last[ch])
        if i == end:
            res.append(end - start + 1)
            start = i + 1
    return res`;

const traceJs = `function partitionLabels(s) {
  const last = new Map();
  for (let i = 0; i < s.length; i += 1) {
    last.set(s[i], i);
  }
  const res = [];
  let start = 0;
  let end = 0;
  for (let i = 0; i < s.length; i += 1) {
    end = Math.max(end, last.get(s[i]));
    if (i === end) {
      res.push(end - start + 1);
      start = i + 1;
    }
  }
  return res;
}`;

const contrastPy = `def merge_parts(s):
    spans = {}
    for i, ch in enumerate(s):
        if ch not in spans:
            spans[ch] = [i, i]
        else:
            spans[ch][1] = i
    intervals = sorted(spans.values())
    res = []
    cur_start, cur_end = intervals[0]
    for start, end in intervals[1:]:
        if start <= cur_end:
            cur_end = max(cur_end, end)
        else:
            res.append(cur_end - cur_start + 1)
            cur_start, cur_end = start, end
    res.append(cur_end - cur_start + 1)
    return res`;

const contrastJs = `function mergeParts(s) {
  const spans = new Map();
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (!spans.has(ch)) spans.set(ch, [i, i]);
    else spans.get(ch)[1] = i;
  }
  const intervals = [...spans.values()].sort((a, b) => a[0] - b[0]);
  const res = [];
  let [curStart, curEnd] = intervals[0];
  for (let k = 1; k < intervals.length; k += 1) {
    const [start, end] = intervals[k];
    if (start <= curEnd) {
      curEnd = Math.max(curEnd, end);
    } else {
      res.push(curEnd - curStart + 1);
      curStart = start;
      curEnd = end;
    }
  }
  res.push(curEnd - curStart + 1);
  return res;
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = tracePy.split("\n");
const JS_T = traceJs.split("\n");
const PY_C = contrastPy.split("\n");
const JS_C = contrastJs.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0763Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入由小写字母组成的字符串，例如 ababcbacadefegdehijhklij。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长，请控制在 200 个字符以内。" };
  }
  let body = text;
  if ((body.startsWith('"') && body.endsWith('"')) || (body.startsWith("'") && body.endsWith("'"))) {
    body = body.slice(1, -1);
  }
  body = body.replace(/[\s,，]+/g, "");
  if (!body) {
    return { ok: false, error: "去掉空格后为空，请至少输入 1 个小写字母。" };
  }
  if (body.length > 40) {
    return { ok: false, error: `字符串长度为 ${body.length}，超过演示上限 40。` };
  }
  if (!/^[a-z]+$/.test(body)) {
    return { ok: false, error: "只允许小写字母 a~z，请不要输入数字、大写或符号。" };
  }
  return { ok: true, data: body };
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function lastIndexMap(s) {
  const map = new Map();
  for (let i = 0; i < s.length; i += 1) map.set(s[i], i);
  return map;
}

function traceVisual(s, i, start, end, parts) {
  const last = lastIndexMap(s);
  const chars = [...last.keys()];
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "字母最后位置",
        intervals: chars.map((ch) => ({
          start: s.indexOf(ch),
          end: last.get(ch),
          label: `${ch}:${last.get(ch)}`,
          state: i >= 0 && s[i] === ch ? "active" : "idle",
        })),
      },
      {
        title: "已切出的片段",
        intervals: parts.map((len, idx) => ({
          start: parts.slice(0, idx).reduce((a, b) => a + b, 0),
          end: parts.slice(0, idx + 1).reduce((a, b) => a + b, 0) - 1,
          label: String(len),
          state: "done",
        })),
      },
    ],
    sweepLine: i,
    pointers: [
      ...(i >= 0 ? [{ pos: i, label: `i=${i}`, color: "a" }] : []),
      { pos: end, label: `end=${end}`, color: "b" },
      { pos: start, label: `start=${start}`, color: "c" },
    ],
    axisLabel: "字符串下标",
  };
}

function mergeVisual(s, spans, merged, activeCh) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "每个字母的区间",
        intervals: [...spans.entries()].map(([ch, se]) => ({
          start: se[0],
          end: se[1],
          label: `${ch}[${se[0]},${se[1]}]`,
          state: ch === activeCh ? "active" : "idle",
        })),
      },
      {
        title: "合并后的片段",
        intervals: merged.map((m) => ({
          start: m.start,
          end: m.end,
          label: String(m.end - m.start + 1),
          state: "done",
        })),
      },
    ],
    pointers: [...spans.keys()].length > 0 ? [{ pos: [...spans.values()][0][0], label: "扫描", color: "a" }] : [],
    axisLabel: "字符串下标",
  };
}

/* ------------------------------ trace：最后位置 + 扫描 ------------------------------ */

function traceSteps(s) {
  const steps = [];
  const n = s.length;
  const last = lastIndexMap(s);
  const parts = [];
  let start = 0;
  let end = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：字符串长度 ${n}`,
    description: `字符串 "${s}" 共 ${n} 个字符；先统计每个字母最后出现的下标，再用 start/end 维护当前片段的范围。`,
    codeLines: {
      py: [lineOf(PY_T, "last = {}")],
      js: [lineOf(JS_T, "const last = new Map()")],
    },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "start", value: "0", changed: true },
      { name: "end", value: "0", changed: true },
    ],
    visual: traceVisual(s, -1, start, end, parts),
  });

  for (let i = 0; i < n; i += 1) {
    const ch = s[i];
    const oldEnd = end;
    end = Math.max(end, last.get(ch));
    push({
      title: `i=${i} 字符 ${ch}：end 更新为 ${end}`,
      description: `第 ${i} 位是字母 ${ch}，它最后出现在 ${last.get(ch)}；旧 end=${oldEnd}，取最大值后 end=${end}，表示当前片段至少要延伸到下标 ${end}。`,
      codeLines: {
        py: [lineOf(PY_T, "for i, ch in enumerate(s)"), lineOf(PY_T, "end = max")],
        js: [lineOf(JS_T, "for (let i = 0"), lineOf(JS_T, "end = Math.max")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "ch", value: ch, changed: true },
        { name: "last[ch]", value: String(last.get(ch)), changed: true },
        { name: "end", value: String(end), changed: end !== oldEnd },
        { name: "start", value: String(start), changed: false },
      ],
      visual: traceVisual(s, i, start, end, parts),
      ...(i === 1 && !quizDone
        ? {
            quizDone: true,
            quizPrompt: {
              question: `i=1、当前 end=${end}，下一步应该比较什么？`,
              options: ["i 是否等于 end", "start 是否等于 0", "字符串长度是否为偶数"],
              answerIndex: 0,
              explanation: "end 是当前片段必须覆盖到的最右端，只有当 i 走到 end 时才能安全切分。",
            },
          }
        : {}),
    });

    push({
      title: `比较 i=${i} 与 end=${end}`,
      description: `判断 ${i} 是否等于 ${end}：${i === end ? "相等，说明片段内所有字母的最后出现位置都不超过这里，可以切分" : "不相等，说明后面还有当前片段内字母的出现，必须继续向右扩展"}。`,
      codeLines: {
        py: [lineOf(PY_T, "if i == end")],
        js: [lineOf(JS_T, "if (i === end)")],
      },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "end", value: String(end), changed: false },
        { name: "可以切分", value: i === end ? "是" : "否", changed: true },
      ],
      visual: traceVisual(s, i, start, end, parts),
    });

    if (i === end) {
      const len = end - start + 1;
      parts.push(len);
      push({
        title: `切出片段 [${start}, ${end}]，长度 ${len}`,
        description: `因为 i=${i} 恰好等于 end=${end}，当前片段 [${start}, ${end}] 内所有字母都不会再出现在右侧，切出长度 ${len}；start 更新为 ${i + 1}。`,
        codeLines: {
          py: [lineOf(PY_T, "res.append"), lineOf(PY_T, "start = i + 1")],
          js: [lineOf(JS_T, "res.push"), lineOf(JS_T, "start = i + 1")],
        },
        variables: [
          { name: "片段", value: `[${start},${end}]`, changed: true },
          { name: "长度", value: String(len), changed: true },
          { name: "start", value: String(i + 1), changed: true },
        ],
        visual: traceVisual(s, i, start, end, parts),
      });
      start = i + 1;
    } else {
      push({
        title: `暂不切分：继续扫描到 ${end}`,
        description: `i=${i} 还没到 end=${end}，当前片段尚未闭合；保持 start=${start}，继续检查下标 ${i + 1}。`,
        codeLines: {
          py: [lineOf(PY_T, "if i == end")],
          js: [lineOf(JS_T, "if (i === end)")],
        },
        variables: [
          { name: "start", value: String(start), changed: false },
          { name: "end", value: String(end), changed: false },
        ],
        visual: traceVisual(s, i, start, end, parts),
      });
    }
  }

  push({
    title: `扫描结束：共 ${parts.length} 段`,
    description: `全部 ${n} 个字符处理完毕，得到 ${parts.length} 个片段 [${parts.join(",")}]；每段都是满足“字母不跨段”的最短划分。`,
    codeLines: {
      py: [lineOf(PY_T, "return res")],
      js: [lineOf(JS_T, "return res")],
    },
    variables: [
      { name: "段数", value: String(parts.length), changed: true },
      { name: "各段长度", value: parts.join(","), changed: true },
    ],
    visual: traceVisual(s, n - 1, start, end, parts),
  });

  push({
    title: "不变量总结：为什么切分是安全的",
    description: `当 i 等于 end 时，当前片段内每个字母的最后出现位置都 <= end，右侧不会再有它们的出现；因此 [${start}, ${end}] 可以独立成段，且是最短的合法切分。`,
    codeLines: {
      py: [lineOf(PY_T, "return res")],
      js: [lineOf(JS_T, "return res")],
    },
    variables: [
      { name: "切分次数", value: String(parts.length), changed: false },
    ],
    visual: traceVisual(s, n - 1, start, end, parts),
  });

  return steps;
}

/* ------------------------------ contrast：区间合并 ------------------------------ */

function mergeSteps(s) {
  const steps = [];
  const spans = new Map();
  const merged = [];
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：收集每个字母的区间",
    description: `把字符串 "${s}"（长度 ${s.length}）中每个字母看作一个区间 [首次出现, 最后出现]，划分字母区间等价于把这些区间合并后求每段长度。`,
    codeLines: {
      py: [lineOf(PY_C, "spans = {}")],
      js: [lineOf(JS_C, "const spans = new Map()")],
    },
    variables: [{ name: "区间数", value: "0", changed: true }],
    visual: mergeVisual(s, spans, merged, ""),
  });

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    const existed = spans.has(ch);
    if (!existed) spans.set(ch, [i, i]);
    else spans.get(ch)[1] = i;
    push({
      title: `i=${i} 字母 ${ch}：${existed ? "扩展右端" : "新建区间"}`,
      description: `第 ${i} 位字母 ${ch} ${existed ? `已存在，区间右端从 ${spans.get(ch)[0] === i ? i : i - 1} 扩展到 ${i}` : `首次出现，新建区间 [${i}, ${i}]`}；当前共 ${spans.size} 个字母区间。`,
      codeLines: {
        py: [lineOf(PY_C, "for i, ch in enumerate(s)"), lineOf(PY_C, "spans[ch][1] = i")],
        js: [lineOf(JS_C, "for (let i = 0"), lineOf(JS_C, "else spans.get(ch)[1] = i")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "ch", value: ch, changed: true },
        { name: "区间数", value: String(spans.size), changed: !existed },
      ],
      visual: mergeVisual(s, spans, merged, ch),
    });
  }

  const intervals = [...spans.entries()]
    .map(([ch, se]) => ({ ch, start: se[0], end: se[1] }))
    .sort((a, b) => a.start - b.start);

  push({
    title: `按起点排序：共 ${intervals.length} 个区间`,
    description: `排序后区间依次为 ${intervals.map((it) => `${it.ch}[${it.start},${it.end}]`).join("、")}；接下来像合并区间一样扫描，重叠的区间会被合成一段。`,
    codeLines: {
      py: [lineOf(PY_C, "intervals = sorted")],
      js: [lineOf(JS_C, "const intervals = [...spans.values()]")],
    },
    variables: [{ name: "区间数", value: String(intervals.length), changed: true }],
    visual: mergeVisual(s, spans, merged, ""),
  });

  let curStart = intervals[0].start;
  let curEnd = intervals[0].end;
  push({
    title: `从 ${intervals[0].ch}[${curStart},${curEnd}] 开始`,
    description: `先以第一个区间 ${intervals[0].ch}[${curStart},${curEnd}] 作为当前合并块，左端 ${curStart}、右端 ${curEnd}；后续区间若起点不超过右端就并入。`,
    codeLines: {
      py: [lineOf(PY_C, "cur_start, cur_end = intervals[0]")],
      js: [lineOf(JS_C, "let [curStart, curEnd] = intervals[0]")],
    },
    variables: [
      { name: "curStart", value: String(curStart), changed: true },
      { name: "curEnd", value: String(curEnd), changed: true },
    ],
    visual: mergeVisual(s, spans, merged, intervals[0].ch),
  });

  for (let k = 1; k < intervals.length; k += 1) {
    const it = intervals[k];
    const overlaps = it.start <= curEnd;
    push({
      title: `区间 ${it.ch}[${it.start},${it.end}]：${overlaps ? "重叠" : "相离"}`,
      description: `第 ${k + 1} 个区间 ${it.ch} 从 ${it.start} 开始，当前合并块右端是 ${curEnd}；因为 ${it.start} ${overlaps ? "<=" : ">"} ${curEnd}，${overlaps ? "两者相交，应扩展右端" : "两者相离，应结算当前块并另起一段"}。`,
      codeLines: {
        py: [lineOf(PY_C, "for start, end in intervals[1:]"), lineOf(PY_C, "if start <= cur_end")],
        js: [lineOf(JS_C, "for (let k = 1"), lineOf(JS_C, "if (start <= curEnd)")],
      },
      variables: [
        { name: "区间", value: `${it.ch}[${it.start},${it.end}]`, changed: true },
        { name: "curEnd", value: String(curEnd), changed: false },
        { name: "重叠", value: overlaps ? "是" : "否", changed: true },
      ],
      visual: mergeVisual(s, spans, merged, it.ch),
    });

    if (overlaps) {
      const oldEnd = curEnd;
      curEnd = Math.max(curEnd, it.end);
      push({
        title: `右端扩展为 ${curEnd}`,
        description: `区间 ${it.ch} 的右端是 ${it.end}，与旧右端 ${oldEnd} 取最大值得到 ${curEnd}；当前块继续向右吞并，直到遇到相离区间。`,
        codeLines: {
          py: [lineOf(PY_C, "cur_end = max")],
          js: [lineOf(JS_C, "curEnd = Math.max")],
        },
        variables: [{ name: "curEnd", value: String(curEnd), changed: curEnd !== oldEnd }],
        visual: mergeVisual(s, spans, merged, it.ch),
      });
    } else {
      const len = curEnd - curStart + 1;
      merged.push({ start: curStart, end: curEnd });
      push({
        title: `结算一段：长度 ${len}`,
        description: `当前块 [${curStart}, ${curEnd}] 无法再被 ${it.ch} 并入，结算为长度 ${len}；新区间块改为 [${it.start}, ${it.end}]。`,
        codeLines: {
          py: [lineOf(PY_C, "res.append"), lineOf(PY_C, "cur_start, cur_end = start, end")],
          js: [lineOf(JS_C, "res.push"), lineOf(JS_C, "curStart = start")],
        },
        variables: [
          { name: "片段长度", value: String(len), changed: true },
          { name: "curStart", value: String(it.start), changed: true },
          { name: "curEnd", value: String(it.end), changed: true },
        ],
        visual: mergeVisual(s, spans, merged, it.ch),
        ...(!quizDone
          ? {
              quizDone: true,
              quizPrompt: {
                question: `当前块右端 ${curEnd} 小于新区间起点 ${it.start}，应该怎么做？`,
                options: ["结算当前块并另起一段", "继续把新区间并入当前块", "直接返回空数组"],
                answerIndex: 0,
                explanation: "区间已经相离，继续合并会错误地把两段连在一起；必须先结算再另起。",
              },
            }
          : {}),
      });
      curStart = it.start;
      curEnd = it.end;
    }
  }

  const lastLen = curEnd - curStart + 1;
  merged.push({ start: curStart, end: curEnd });
  push({
    title: `最后一段：长度 ${lastLen}`,
    description: `扫描结束后还剩 [${curStart}, ${curEnd}]，补上长度 ${lastLen}；最终各段为 [${merged.map((m) => m.end - m.start + 1).join(",")}]，与主解法一致。`,
    codeLines: {
      py: [lineOf(PY_C, "res.append"), lineOf(PY_C, "return res")],
      js: [lineOf(JS_C, "res.push"), lineOf(JS_C, "return res")],
    },
    variables: [
      { name: "最后一段", value: String(lastLen), changed: true },
      { name: "答案", value: merged.map((m) => m.end - m.start + 1).join(","), changed: true },
    ],
    visual: mergeVisual(s, spans, merged, ""),
    ...(!quizDone
      ? {
          quizDone: true,
          quizPrompt: {
            question: `没有出现相离区间时，最后一段 [${curStart}, ${curEnd}] 的长度是？`,
            options: ["curEnd - curStart + 1", "curEnd - curStart", "curStart + curEnd"],
            answerIndex: 0,
            explanation: "闭区间 [l, r] 的长度是 r - l + 1，漏掉加一就会少算一个字符。",
          },
        }
      : {}),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0763",
  number: 763,
  title: "划分字母区间",
  difficulty: "中等",
  categoryId: "greedy",
  order: 80,
  oneLiner: "记录每个字母的最后位置，扫描时不断扩展右端，走到右端就切出一段。",

  statement: {
    descriptionHtml:
      "给定一个由小写字母组成的字符串 s，请把它划分成尽可能多的片段，并返回每个片段的长度列表。要求同一个字母不能出现在两个不同的片段中，也就是说，只要某个字母在某段里出现过，它在字符串中的所有出现都必须落在同一段内。所有片段按顺序拼接后必须恰好等于原字符串。",
    examples: [
      {
        input: "s = \"ababcbacadefegdehijhklij\"",
        output: "[9,7,8]",
        explanation:
          "输入：s = \"ababcbacadefegdehijhklij\"\n输出：[9,7,8]\n解释：划分为 \"ababcbaca\"、\"defegde\"、\"hijhklij\" 三段，a~c 都在第一段，d~g 都在第二段，h~l 都在第三段。",
      },
      {
        input: "s = \"eccbbbbdec\"",
        output: "[10]",
        explanation:
          "输入：s = \"eccbbbbdec\"\n输出：[10]\n解释：e 出现在首尾，b、c、d 都被夹在 e 的范围内，整个字符串只能算一段。",
      },
    ],
    constraints: [
      "1 <= s.length <= 500：长度最多 500，O(n²) 的逐段检查仍可接受，但 O(n) 的贪心更优雅也更快。",
      "s 仅由小写英文字母组成：字母表只有 26 个，可以用长度为 26 的数组或哈希表记录最后位置。",
      "同一字母不能跨段：这是切分的唯一依据，也是贪心右端必须取最大值的根本原因。",
    ],
    terms: [
      { term: "最后出现位置", definition: "某个字母在字符串中最右侧的下标，决定它所在片段至少要延伸到哪。" },
      { term: "片段右端 end", definition: "当前片段内所有字母最后出现位置的最大值。" },
      { term: "切分点", definition: "满足 i == end 的下标，此时片段内所有字母都不会再出现在右侧。" },
    ],
  },

  hints: [
    "识别题型：要求把字符串切成尽量多的段，且同一字母不能跨段。看到“每个元素有最远影响范围”，就应该想到先统计最后位置，再用右端扩展的贪心。",
    "不变量：扫描到下标 i 时，当前片段 [start, end] 内所有字母的最后出现位置都不超过 end。若 i == end，说明这段已经闭合，可以安全切分。",
    "数据结构：一个长度 26 的数组或 Map 记录每个字母的最后下标，再用 start、end 两个整数维护当前片段，空间是 O(1)（字母表大小固定）。",
  ],

  analogyHtml:
    "生活类比：把字符串想成一排房间，每个字母是一个访客，访客可能在多个房间出现。你要把走廊切成若干段，保证同一个访客的所有出现都在同一段里。最省事的办法是先记下每个访客最远会走到哪个房间，然后从左往右看：当前段必须延伸到段内所有访客的最远房间，只有走到那个最远房间时才能关门。",

  bruteVsOptimalHtml:
    "暴力解法：对每个候选切分点逐一检查两边的字母集合是否相交，若相交则不可切，需要重复扫描很多次，最坏 O(n²) 甚至更慢，而且很难保证“尽可能多”。\n优化方案：先花 O(n) 统计每个字母的最后位置，再花 O(n) 扫描：end = max(end, last[ch])，当 i == end 时切分。每个字符只处理两次，总时间 O(n)，空间 O(1)（26 个字母）。",

  insightHtml:
    "状态定义：start 为当前片段左端，end 为当前片段必须覆盖到的最右端。\n转移：扫描到 i 时，end = max(end, last[s[i]])；若 i == end，则切出长度 end-start+1，并令 start = i+1、end 继续由后续字符决定。\n为什么最优：i == end 时，片段内所有字母的最后出现位置都 <= end，右侧不可能再出现它们，所以此处必须切；不切只会让片段更长、段数更少，因此贪心得到的就是最多段数。",

  proofHtml:
    "初始化：start=0，end=0，第一个字符会立刻把 end 扩展到它的最后位置。\n保持：假设当前片段 [start, end] 内所有字母的最后出现位置都不超过 end。扫描下一个字符时，用 max 扩展 end，这个性质继续成立；若 i == end，说明段内所有字母都已处理完。\n终止：扫描完整个字符串后，每段都在 i == end 处闭合，拼接恰好覆盖原串；由于每次切分都是“必须切”的位置，段数不可能更多。",

  walkthroughHtml:
    "默认预设逐数值演练（s = \"ababcbacadefegdehijhklij\"）：\n最后位置：a=8，b=5，c=7，d=14，e=15，f=11，g=13，h=19，i=22，j=23，k=20，l=21。\n下标 0 字母 a：end=8；i≠8，继续。\n下标 4 字母 c：end=max(8,7)=8；仍未闭合。\n下标 8 字母 a：end=8，i==end，切出 [0,8] 长度 9，start=9。\n下标 14 字母 d：end=15；继续到下标 15 字母 e，i==end，切出 [9,15] 长度 7，start=16。\n下标 23 字母 j：end=23，i==end，切出 [16,23] 长度 8。\n最终 [9,7,8]。",

  complexity: {
    time: "O(n)：统计最后位置一次扫描，切分再扫描一次。",
    space: "O(1)：字母表固定 26 个，哈希表或数组大小不随 n 增长。",
    best: "O(n)：无论如何都要读完整个字符串。",
    worst: "O(n)：所有字母各不相同时，每段长度为 1，仍只扫描两遍。",
    amortized: "O(1)：每个字符的 end 更新与比较都是常数操作。",
    reason: "切分只依赖每个字母的最后位置和当前右端，不需要回头看更早的内容。",
    prerequisites: ["哈希计数", "区间右端扩展", "贪心切分"],
    signals: ["字母最后位置", "片段右端扩展", "合并区间类比", "最多片段"],
  },

  figures: [
    {
      id: "fig1",
      title: "最后出现位置与片段闭合",
      instruction: "点击字母卡片或扫描线上的热点，查看每个字母的最后位置如何把 end 推大；切换“最后位置表 / 扫描闭合”两个视角。",
      caption: "end 是当前片段内所有字母最后位置的最大值，i 追上 end 时片段闭合。",
      interactions: ["hotspot-click", "mode-switch", "click-cell"],
      svgModes: [
        {
          id: "mode-last-table",
          label: "最后位置表",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="字母最后位置表"><g data-hotspot="hs-a"><rect x="60" y="60" width="100" height="54" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="110" y="84" text-anchor="middle" font-size="14">a</text><text x="110" y="104" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=8</text></g><g data-hotspot="hs-b"><rect x="180" y="60" width="100" height="54" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="230" y="84" text-anchor="middle" font-size="14">b</text><text x="230" y="104" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=5</text></g><g data-hotspot="hs-c"><rect x="300" y="60" width="100" height="54" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="350" y="84" text-anchor="middle" font-size="14">c</text><text x="350" y="104" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=7</text></g><g data-hotspot="hs-d"><rect x="420" y="60" width="100" height="54" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="470" y="84" text-anchor="middle" font-size="14">d</text><text x="470" y="104" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=14</text></g><g data-hotspot="hs-e"><rect x="540" y="60" width="100" height="54" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="590" y="84" text-anchor="middle" font-size="14">e</text><text x="590" y="104" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=15</text></g><g data-hotspot="hs-j"><rect x="60" y="150" width="100" height="54" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="110" y="174" text-anchor="middle" font-size="14">j</text><text x="110" y="194" text-anchor="middle" font-size="13" fill="var(--text-muted)">last=23</text></g><g data-hotspot="hs-note"><text x="360" y="260" text-anchor="middle" font-size="13" fill="var(--text-muted)">字母表只有 26 个键，统计一次即可复用</text></g></svg>`,
          hotspots: [
            {
              id: "hs-a",
              title: "字母 a：last=8",
              detail: "a 出现在 0、2、6、8，最后一次是 8；只要片段里包含 a，右端至少要到 8，否则 a 就会跨段，所以第一段的边界由它主导，它也是第一个把 end 推到 8 的字母。",
            },
            {
              id: "hs-b",
              title: "字母 b：last=5",
              detail: "b 的最后位置是 5，小于 a 的 8；它的区间被 a 完全包含，合并时不会扩大右端，这也说明不是每个字母都会影响边界。",
            },
            {
              id: "hs-c",
              title: "字母 c：last=7",
              detail: "c 出现在 4、7，最后位置 7 也小于 8；a、b、c 三个字母共同决定第一段右端为 8，切出的长度是 9，后续字母的起点都大于 8，必须另起一段。",
            },
            {
              id: "hs-d",
              title: "字母 d：last=14",
              detail: "d 出现在 9、14，第一次越过第一段的 8；它开启第二段，并把右端至少推到 14，是区间合并里第一个“相离”的起点。",
            },
            {
              id: "hs-e",
              title: "字母 e：last=15",
              detail: "e 的最后位置是 15，比 d 的 14 更靠右；第二段因此延伸到 15，长度从 6 变成 7，说明右端扩展必须用最大值，不能只看最近的区间。",
            },
            {
              id: "hs-j",
              title: "字母 j：last=23",
              detail: "j 的最后位置是 23，等于字符串末尾；第三段必须覆盖到这里，所以最后一段长度为 8，切分点恰好落在最后一个字符上。",
            },
            {
              id: "hs-note",
              title: "固定字母表",
              detail: "只有 26 个小写字母，哈希表最多 26 个键，因此空间不随字符串长度增长，可以视为 O(1)，这也是题目限定小写字母的好处。",
            },
          ],
        },
        {
          id: "mode-scan",
          label: "扫描闭合视角",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="扫描闭合示意"><line x1="60" y1="180" x2="720" y2="180" stroke="var(--border-color)"/><g data-hotspot="hs-scan-i"><circle cx="180" cy="180" r="8" fill="var(--algo-ptr-a)"/><text x="180" y="210" text-anchor="middle" font-size="12" fill="var(--text-muted)">i=4</text></g><g data-hotspot="hs-scan-end"><circle cx="380" cy="180" r="8" fill="var(--algo-ptr-b)"/><text x="380" y="210" text-anchor="middle" font-size="12" fill="var(--text-muted)">end=8</text></g><g data-hotspot="hs-scan-start"><circle cx="60" cy="180" r="8" fill="var(--algo-ptr-c)"/><text x="60" y="210" text-anchor="middle" font-size="12" fill="var(--text-muted)">start=0</text></g><g data-hotspot="hs-scan-close"><rect x="380" y="90" width="140" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="450" y="115" text-anchor="middle" font-size="13">i==8 时闭合</text></g><g data-hotspot="hs-scan-part"><rect x="60" y="250" width="320" height="26" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="220" y="268" text-anchor="middle" font-size="12">第一段 [0,8]，长度 9</text></g></svg>`,
          hotspots: [
            {
              id: "hs-scan-i",
              title: "扫描指针 i",
              detail: "i 从左往右逐字符前进，当前在 4 号位字母 c；每前进一步都要用该字母的最后位置尝试扩展 end，所以扫描指针是驱动整个算法的动力。",
            },
            {
              id: "hs-scan-end",
              title: "片段右端 end",
              detail: "end 目前是 8，由字母 a 的最后位置决定；只要 i 还没到 8，就说明段内还有字母可能出现在右侧，不能提前切分。",
            },
            {
              id: "hs-scan-start",
              title: "片段左端 start",
              detail: "start 固定为 0，表示第一段从字符串开头算起；切分后它会被更新为 i+1，指向下一段的起点，长度公式始终是 end-start+1。",
            },
            {
              id: "hs-scan-close",
              title: "闭合条件 i==end",
              detail: "当 i 走到 8 时与 end 相等，说明第一段内所有字母都不会再出现，此时切分是安全且必要的，晚切只会让段数变少。",
            },
            {
              id: "hs-scan-part",
              title: "切出的第一段",
              detail: "第一段覆盖 [0,8]，长度 9；它包含 a、b、c 三个字母的全部出现，因此不可能再缩短，任何更短的切法都会让某个字母跨段。",
            },
          ],
        },
      ],
    },
    {
      id: "fig2",
      title: "字母区间合并：与合并区间等价",
      instruction: "切换“独立区间 / 合并结果”视角，点击每个字母区间或合并段，拖动滑杆比较合并前后。",
      caption: "每个字母的 [首次, 最后] 区间合并后，恰好就是划分出的片段。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-spans",
          label: "独立字母区间",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="独立字母区间"><line x1="60" y1="60" x2="60" y2="300" stroke="var(--border-color)"/><g data-hotspot="hs-span-a"><rect x="60" y="80" width="240" height="26" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="180" y="98" text-anchor="middle" font-size="12">a [0,8]</text></g><g data-hotspot="hs-span-b"><rect x="90" y="120" width="150" height="26" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="165" y="138" text-anchor="middle" font-size="12">b [1,5]</text></g><g data-hotspot="hs-span-d"><rect x="330" y="180" width="180" height="26" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="420" y="198" text-anchor="middle" font-size="12">d [9,14]</text></g><g data-hotspot="hs-span-e"><rect x="360" y="220" width="180" height="26" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="450" y="238" text-anchor="middle" font-size="12">e [10,15]</text></g><g data-hotspot="hs-span-j"><rect x="600" y="260" width="120" height="26" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="660" y="278" text-anchor="middle" font-size="12">j [18,23]</text></g></svg>`,
          hotspots: [
            {
              id: "hs-span-a",
              title: "a 的区间 [0,8]",
              detail: "a 首次在 0、最后在 8；合并算法的第一条区间就是它，后续只要起点不超过 8 都会被并进来，直到遇见起点 9 的 d。",
            },
            {
              id: "hs-span-b",
              title: "b 的区间 [1,5]",
              detail: "b 的区间完全落在 a 内，起点 1 <= 8，右端 5 也不超过 8，所以合并后没有任何变化，当前块的右端仍是 8，这说明被包含的区间不会改变答案。",
            },
            {
              id: "hs-span-d",
              title: "d 的区间 [9,14]",
              detail: "d 的起点 9 大于第一段右端 8，是第一个相离区间；因此第一段在 8 处结算，第二段从 9 开始，这就是合并区间的基本判断。",
            },
            {
              id: "hs-span-e",
              title: "e 的区间 [10,15]",
              detail: "e 与 d 重叠且右端更远，把第二段右端从 14 扩展到 15，因此第二段长度为 7；如果漏掉这次扩展，第二段会被错误地切成两半。",
            },
            {
              id: "hs-span-j",
              title: "j 的区间 [18,23]",
              detail: "j 的最后位置 23 是右端最远的区间；它把第三段一路扩展到字符串末尾，长度为 8，也说明最后一段总是由剩余区间中最大右端决定。",
            },
          ],
          beforeAfter: {
            beforeLabel: "未合并",
            afterLabel: "合并后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="未合并"><rect x="60" y="120" width="240" height="22" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><rect x="90" y="150" width="150" height="22" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><rect x="330" y="180" width="180" height="22" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-muted)">12 个互相重叠的字母区间</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="合并后"><rect x="60" y="120" width="240" height="22" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><rect x="330" y="120" width="180" height="22" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><rect x="540" y="120" width="180" height="22" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-muted)">合并成 3 段：[0,8]、[9,15]、[16,23]</text></svg>`,
            sliderLabel: "拖动查看合并效果",
          },
        },
        {
          id: "mode-merged",
          label: "合并结果",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="合并结果"><g data-hotspot="hs-p1"><rect x="60" y="100" width="216" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="168" y="125" text-anchor="middle" font-size="13">第 1 段：9</text></g><g data-hotspot="hs-p2"><rect x="300" y="100" width="168" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="384" y="125" text-anchor="middle" font-size="13">第 2 段：7</text></g><g data-hotspot="hs-p3"><rect x="492" y="100" width="192" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="588" y="125" text-anchor="middle" font-size="13">第 3 段：8</text></g><g data-hotspot="hs-sum"><text x="380" y="220" text-anchor="middle" font-size="14" fill="var(--text-muted)">9 + 7 + 8 = 24，恰好等于原串长度</text></g></svg>`,
          hotspots: [
            {
              id: "hs-p1",
              title: "第 1 段：9",
              detail: "覆盖下标 0 到 8，包含 a、b、c 的全部出现；右端 8 是这三个字母最后位置的最大值，因此这一段不可能再短，任何更短的切法都会让某个字母跨段。",
            },
            {
              id: "hs-p2",
              title: "第 2 段：7",
              detail: "覆盖下标 9 到 15，包含 d、e、f、g；其中 e 的最后位置 15 决定右端，所以长度是 7，而不是 d 单独决定的 6，这也说明段边界由最远的字母说了算。",
            },
            {
              id: "hs-p3",
              title: "第 3 段：8",
              detail: "覆盖下标 16 到 23，包含 h、i、j、k、l；j 的最后位置 23 决定右端，长度是 8，正好落在字符串末尾，也是三段中最长的一段，说明最后一段由最远的字母收尾。",
            },
            {
              id: "hs-sum",
              title: "长度之和等于原串",
              detail: "9 + 7 + 8 = 24，与字符串长度 24 完全一致；这说明三段既没有重叠也没有遗漏，是合法划分，也是合并算法正确性的直接证据。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-greedy",
      title: "贪心切分：最后位置 + 右端扩展",
      kind: "trace",
      visualizerType: "interval-timeline",
      summary:
        "该场景演示主解法：先统计每个字母的最后位置，再从左到右扫描，用 end 维护当前片段必须覆盖的最右端，i 追上 end 时切分。它与区间合并场景的区别在于，主解法不需要排序，只靠扫描与最大值就能完成切分。",
      presets: [
        { label: "常规：经典样例", value: "ababcbacadefegdehijhklij", explanation: "对应示例，答案是 [9,7,8]。" },
        { label: "边界：全部相同", value: "aaaa", explanation: "只有一种字母，最后位置是 3，整串只能算一段 [4]。" },
        { label: "反直觉：对称字符串", value: "abccba", explanation: "看起来可以从中间切开，但 a 在首尾出现，必须整段合并为 [6]。" },
      ],
      inputHint: {
        hint: "输入由小写字母组成的字符串，如 ababcbacadefegdehijhklij。",
        placeholder: "ababcbacadefegdehijhklij",
        example: "eccbbbbdec",
        limits: "长度 1~40，仅允许 a~z，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0763Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: {
          [lineOf(PY_T, "last = {}")]: "哈希表记录每个字母最后出现的下标。",
          [lineOf(PY_T, "last[ch] = i")]: "反复覆盖，留下最大值。",
          [lineOf(PY_T, "start = 0")]: "当前片段左端。",
          [lineOf(PY_T, "end = max")]: "片段右端取所有字母最后位置的最大值。",
          [lineOf(PY_T, "if i == end")]: "走到右端即可安全切分。",
          [lineOf(PY_T, "return res")]: "返回各段长度。",
        },
        js: {
          [lineOf(JS_T, "last.set(s[i], i)")]: "Map 记录最后位置。",
          [lineOf(JS_T, "let start = 0")]: "片段左端。",
          [lineOf(JS_T, "end = Math.max")]: "右端只增不减。",
          [lineOf(JS_T, "if (i === end)")]: "闭合条件。",
          [lineOf(JS_T, "res.push")]: "记录当前段长度。",
          [lineOf(JS_T, "return res")]: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText:
        "不变量：当前片段 [start, end] 内所有字母的最后出现位置都 <= end；i == end 时该片段闭合。",
      quizPromptCount: 1,
      ariaLabel: "区间时间轴动画舞台：扫描字符串并扩展片段右端，闭合时切分。",
    },
    {
      id: "scene-contrast-merge",
      title: "对照：把字母区间合并",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "该场景用“合并区间”做对照：每个字母构成 [首次, 最后] 区间，按起点排序后依次合并重叠区间，合并出的段长与原问题答案完全相同。它比主解法多了一次排序，但更容易看出“同一字母不能跨段”与“区间不相交”的等价关系。",
      presets: [
        { label: "常规：经典样例", value: "ababcbacadefegdehijhklij", explanation: "12 个字母区间合并成 3 段，答案 [9,7,8]。" },
        { label: "边界：全部相同", value: "aaaa", explanation: "只有一个区间 [0,3]，合并后 [4]。" },
        { label: "反直觉：对称字符串", value: "abccba", explanation: "a、b 区间首尾包住 c，三个区间全部重叠，合并为 [6]。" },
      ],
      inputHint: {
        hint: "输入由小写字母组成的字符串，如 ababcbacadefegdehijhklij。",
        placeholder: "ababcbacadefegdehijhklij",
        example: "abccba",
        limits: "长度 1~40，仅允许 a~z，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0763Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: {
          [lineOf(PY_C, "spans = {}")]: "每个字母的区间。",
          [lineOf(PY_C, "spans[ch][1] = i")]: "不断更新右端。",
          [lineOf(PY_C, "intervals = sorted")]: "按起点排序。",
          [lineOf(PY_C, "if start <= cur_end")]: "重叠就合并。",
          [lineOf(PY_C, "return res")]: "返回各段长度。",
        },
        js: {
          [lineOf(JS_C, "const spans = new Map()")]: "记录字母区间。",
          [lineOf(JS_C, "const intervals = [...spans.values()]")]: "取区间并按起点排序。",
          [lineOf(JS_C, "if (start <= curEnd)")]: "相交判断。",
          [lineOf(JS_C, "curEnd = Math.max")]: "扩展当前合并块。",
          [lineOf(JS_C, "return res")]: "返回结果。",
        },
      },
      generateSteps: mergeSteps,
      invariantText:
        "不变量：已合并的片段两两不相交，当前块 [curStart, curEnd] 覆盖所有起点不超过 curEnd 的字母区间。",
      quizPromptCount: 1,
      ariaLabel: "区间时间轴动画舞台：把字母区间按起点排序并合并成片段。",
    },
  ],

  pitfalls: [
    {
      title: "切分后忘记更新 start",
      badHtml: "<p>错误做法：i == end 时只记录长度，没有把 start 改成 i+1。</p>",
      goodHtml: "<p>正确做法：切分的同时执行 start = i + 1，下一段从新位置开始。</p>",
      badCode: "if (i === end) res.push(end - start + 1);",
      goodCode: "if (i === end) { res.push(end - start + 1); start = i + 1; }",
      why: "start 不更新会让下一段长度把上一段重复计入，例如 ab 会得到 [2,1] 而不是 [1,1]。",
    },
    {
      title: "end 不取最大值而被覆盖",
      badHtml: "<p>错误做法：end = last[ch]，直接覆盖成当前字母的最后位置。</p>",
      goodHtml: "<p>正确做法：end = max(end, last[ch])，因为段内更早的字母可能伸得更远。</p>",
      badCode: "end = last.get(ch);",
      goodCode: "end = Math.max(end, last.get(ch));",
      why: "例如 ababcbaca 中 b 的最后位置 5 小于 a 的 8，覆盖会把 end 缩回 5，导致 a 跨段。",
    },
  ],

  interview: [
    {
      question: "为什么 i == end 时切分一定是最优的？",
      answer:
        "因为此时段内所有字母的最后出现位置都不超过 end，右侧不会再出现这些字母，所以此处切分合法。同时，任何不切的方案都会让这一段更长，段数只可能更少；贪心每一步都取最短合法段，因此段数最多。",
      followUp: "如果要求每段长度尽量均匀，贪心还适用吗？",
    },
    {
      question: "如果字符串包含 Unicode 字符或大小写混合，应该怎么改？",
      answer:
        "把 26 个字母的假设换成通用哈希表（Map 或 dict），键用字符本身；遍历时注意按码点而不是 UTF-16 码元处理，避免代理对被拆开。时间仍是 O(n)，空间是 O(不同字符数)。",
      followUp: "为什么说空间是 O(1) 而 O(字符集大小) 也有道理？",
    },
  ],

  quiz: [
    {
      question: "end 表示什么？",
      options: ["当前片段内所有字母最后位置的最大值", "当前字母的最后位置", "字符串长度", "已切出的段数"],
      answerIndex: 0,
      explanation: "end 必须覆盖段内所有字母，所以取最大值。",
    },
    {
      question: "什么时候可以切分？",
      options: ["i == end 时", "i == start 时", "遇到重复字母时", "end 等于字符串长度时"],
      answerIndex: 0,
      explanation: "i 追上 end 说明段内字母不会出现在右侧了。",
    },
    {
      question: "该解法的时间复杂度是？",
      options: ["O(n)", "O(n²)", "O(n log n)", "O(26n)"],
      answerIndex: 0,
      explanation: "两次线性扫描，字母表固定，哈希操作视为常数。",
    },
  ],

  relatedProblems: [
    { id: "lc0056", title: "合并区间", reason: "同样的区间合并母题，只是本题的区间来自字母首末位置。" },
    { id: "lc0045", title: "跳跃游戏 II", reason: "同样维护右端边界，到达边界时切分或计数。" },
  ],

  relatedTopicIds: ["15-greedy-intervals"],
};

export default PROBLEM_DATA;
