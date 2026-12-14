/* ==========================================================================
   lc0056.js — LeetCode Hot 100 内容模块（合并区间）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0056Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入分号分隔的区间，例如：1,3;2,6;8,10;15,18" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：最多 8 个区间。" };
    }
    const chunks = s.split(/[;；]+/).map((p) => p.trim()).filter((p) => p !== "");
    if (chunks.length < 1) return { ok: false, error: "至少需要 1 个区间。" };
    if (chunks.length > 8) return { ok: false, error: "最多 8 个区间，请缩短输入。" };
    const intervals = [];
    for (const chunk of chunks) {
      const pair = chunk.split(/[,，\s]+/).filter((p) => p !== "");
      if (pair.length !== 2) {
        return { ok: false, error: `区间 "${chunk}" 格式错误：请写成 起点,终点。` };
      }
      if (!/^-?\d+$/.test(pair[0]) || !/^-?\d+$/.test(pair[1])) {
        return { ok: false, error: `区间 "${chunk}" 含有非整数。` };
      }
      const start = Number(pair[0]);
      const end = Number(pair[1]);
      if (start > end) {
        return { ok: false, error: `区间 [${start},${end}] 的起点大于终点，请调整。` };
      }
      intervals.push([start, end]);
    }
    return { ok: true, data: { intervals } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 起点,终点;起点,终点 书写。" };
  }
}

/* ------------------------------ 工具 ------------------------------ */

function timelineVisual(sorted, i, merged, curStart, curEnd) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "排序后区间",
        intervals: sorted.map((iv, idx) => ({
          start: iv[0],
          end: iv[1],
          label: `#${idx}`,
          state: idx === i ? "active" : idx < i ? "done" : "idle",
        })),
      },
      {
        title: "已合并结果",
        intervals: merged.map((iv, idx) => ({
          start: iv[0],
          end: iv[1],
          label: `M${idx}`,
          state: idx === merged.length - 1 ? "swap" : "done",
        })),
      },
    ],
    sweepLine: i >= 0 ? sorted[i][0] : undefined,
    coverage: merged.map((iv) => ({ start: iv[0], end: iv[1], count: 1, state: "done" })),
    pointers:
      i >= 0
        ? [
            { pos: sorted[i][0], label: `i=${i}`, name: "i", color: "a" },
            { pos: curEnd, label: `curEnd=${curEnd}`, name: "curEnd", color: "b" },
          ]
        : [],
    axisLabel: "区间端点（排序后）",
  };
}

function pairVisual(items, i, j, merged, note) {
  return {
    type: "array",
    mode: "cells",
    items: items.map((iv, idx) => ({
      value: `${iv[0]}~${iv[1]}`,
      state: idx === i || idx === j ? "active" : idx < i ? "done" : "idle",
    })),
    pointers: [
      { index: Math.max(0, i), name: "i", color: "a" },
      { index: Math.max(0, j), name: "j", color: "b" },
    ],
    auxRows: [
      { title: "重叠?", items: [note] },
      { title: "已合并", items: merged.map((iv) => `${iv[0]}~${iv[1]}`) },
    ],
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const { intervals } = data;
  const sorted = intervals
    .map((iv) => [iv[0], iv[1]])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const steps = [];
  const merged = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "读入区间并准备排序",
    description: `共 ${sorted.length} 个区间：${intervals.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")}；先按起点升序排序，起点相同再按终点升序。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "区间数", value: String(sorted.length), changed: true },
      { name: "merged", value: "[]", changed: true },
    ],
    visual: timelineVisual(sorted, -1, merged, 0, 0),
    invariant: "不变量：merged 中任意两个区间互不重叠，且右端严格递增。",
  });

  push({
    title: `排序完成：${sorted.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")}`,
    description: `排序后起点依次为 ${sorted.map((iv) => iv[0]).join(", ")}；只有相邻区间才可能重叠，因此后续只需比较“上一个已合并区间的右端”。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "排序首区间", value: `[${sorted[0][0]},${sorted[0][1]}]`, changed: true },
      { name: "merged", value: "[]", changed: false },
    ],
    visual: timelineVisual(sorted, -1, merged, 0, 0),
  });

  for (let i = 0; i < sorted.length; i += 1) {
    const [start, end] = sorted[i];
    push({
      title: `扫描线移到区间 ${i} 的起点 ${start}`,
      description: `扫描线定位到排序后第 ${i} 个区间的起点 ${start}；它不会小于前面任何区间的起点，所以只需与 merged 的最后一段比较。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "扫描线", value: String(start), changed: true },
        { name: "merged 段数", value: String(merged.length), changed: false },
      ],
      visual: timelineVisual(sorted, i, merged, start, end),
    });
    push({
      title: `读取第 ${i} 个区间 [${start},${end}]`,
      description: `当前区间起点 start=${start}、终点 end=${end}；merged 目前为 ${merged.length ? merged.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ") : "空"}。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "start", value: String(start), changed: true },
        { name: "end", value: String(end), changed: true },
      ],
      visual: timelineVisual(sorted, i, merged, start, end),
    });

    const last = merged[merged.length - 1];
    const overlaps = last !== undefined && last[1] >= start;
    push({
      title: overlaps ? `重叠：${last[1]} ≥ ${start}` : `相离：${last ? last[1] : "无"} < ${start}`,
      description: last
        ? `比较上一个已合并区间右端 ${last[1]} 与当前起点 ${start}：${last[1]} ≥ ${start} 表示有交集，可以合并；否则新区间必须另起一段。`
        : `merged 为空，当前区间 [${start},${end}] 直接成为第一个合并结果。`,
      codeLines: { py: [5], js: [5, 6] },
      variables: [
        { name: "lastEnd", value: last ? String(last[1]) : "无", changed: true },
        { name: "start", value: String(start), changed: false },
        { name: "重叠", value: String(overlaps), changed: true },
      ],
      visual: timelineVisual(sorted, i, merged, start, end),
      quizPrompt:
        i === 1
          ? {
              question: `当前区间起点 ${start}，上一个合并区间右端 ${last ? last[1] : "无"}，应该合并还是新开一段？`,
              options: ["看右端是否 ≥ 起点", "永远合并", "永远新开"],
              answerIndex: 0,
              explanation: "排序后只需比较右端与起点：右端 ≥ 起点就重叠，否则相离。",
            }
          : undefined,
    });

    if (!last || last[1] < start) {
      merged.push([start, end]);
      push({
        title: `新开一段：[${start},${end}]`,
        description: `当前区间与上一段不相交，把它原样加入 merged；现在 merged 有 ${merged.length} 段：${merged.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")}。`,
        codeLines: { py: [6], js: [7] },
        variables: [
          { name: "merged 段数", value: String(merged.length), changed: true },
          { name: "新区间", value: `[${start},${end}]`, changed: true },
        ],
        visual: timelineVisual(sorted, i, merged, start, end),
      });
    } else {
      const oldEnd = last[1];
      last[1] = Math.max(last[1], end);
      push({
        title: `合并：右端 ${oldEnd} → ${last[1]}`,
        description: `区间 [${start},${end}] 与上一段重叠，把右端更新为 max(${oldEnd}, ${end}) = ${last[1]}；左端保持 ${last[0]}，因为已排序保证它最小。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [
          { name: "旧右端", value: String(oldEnd), changed: true },
          { name: "新右端", value: String(last[1]), changed: true },
          { name: "合并段", value: `[${last[0]},${last[1]}]`, changed: true },
        ],
        visual: timelineVisual(sorted, i, merged, start, end),
      });
    }
  }

  push({
    title: "返回合并结果",
    description: `扫描结束，merged 共 ${merged.length} 段：${merged.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")}；每段互不重叠且按起点升序。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "段数", value: String(merged.length), changed: true },
      { name: "结果", value: merged.map((iv) => `[${iv[0]},${iv[1]}]`).join(" "), changed: true },
    ],
    visual: timelineVisual(sorted, sorted.length - 1, merged, 0, 0),
  });

  push({
    title: "不变量回顾",
    description: `因为排序后起点递增，任何与 merged 末尾重叠的新区间都只能延长右端，不会影响更早的段；所以 ${sorted.length} 个区间只需一次线性扫描。`,
    codeLines: { py: [5], js: [6] },
    variables: [{ name: "时间复杂度", value: "O(n log n)", changed: false }],
    visual: timelineVisual(sorted, sorted.length - 1, merged, 0, 0),
    invariant: "merged 内区间两两不重叠，且右端随段号严格递增。",
  });

  return steps;
}

/* ------------------------------ 对照：不排序两两合并 ------------------------------ */

function contrastGenerateSteps(data) {
  const { intervals } = data;
  const items = intervals.map((iv) => [iv[0], iv[1]]);
  const steps = [];
  const merged = items.map((iv) => [iv[0], iv[1]]);
  let comparisons = 0;
  let changed = true;
  let guard = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：保持原顺序",
    description: `共 ${items.length} 个区间，不排序，直接两两比较：只要两个区间相交就把它们合并，然后重新扫描，直到一轮没有变化。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "区间数", value: String(items.length), changed: true },
      { name: "changed", value: "true", changed: true },
    ],
    visual: pairVisual(items, 0, 1, merged, "准备比较"),
  });

  while (changed && guard < 12) {
    changed = false;
    guard += 1;
    for (let i = 0; i < merged.length && !changed; i += 1) {
      for (let j = i + 1; j < merged.length; j += 1) {
        comparisons += 1;
        const a = merged[i];
        const b = merged[j];
        const hit = a[0] <= b[1] && b[0] <= a[1];
        push({
          title: `比较 #${i} 与 #${j}：${hit ? "相交" : "相离"}`,
          description: `第 ${guard} 轮比较 [${a[0]},${a[1]}] 与 [${b[0]},${b[1]}]：${hit ? "它们有交集，合并成一个区间" : "它们没有交集，继续下一对"}；累计比较 ${comparisons} 次。`,
          codeLines: { py: [9], js: [8, 9, 10] },
          variables: [
            { name: "i", value: String(i), changed: true },
            { name: "j", value: String(j), changed: true },
            { name: "相交", value: String(hit), changed: true },
            { name: "比较次数", value: String(comparisons), changed: true },
          ],
          visual: pairVisual(merged.map((iv) => [iv[0], iv[1]]), i, j, merged, hit ? "相交" : "相离"),
          quizPrompt:
            comparisons === 1
              ? {
                  question: `第一对区间 [${a[0]},${a[1]}] 与 [${b[0]},${b[1]}] ${hit ? "相交" : "相离"}，接下来？`,
                  options: ["相交就合并并重新扫描", "无论结果都只扫一轮", "直接返回"],
                  answerIndex: 0,
                  explanation: "不排序时，合并可能产生新的相交关系，必须反复扫描直到一轮没有变化。",
                }
              : undefined,
        });
        if (hit) {
          const before = `${a[0]}~${a[1]} + ${b[0]}~${b[1]}`;
          merged[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
          merged.splice(j, 1);
          changed = true;
          push({
            title: `合并后：${before} → [${merged[i][0]},${merged[i][1]}]`,
            description: `两个区间合并为 [${merged[i][0]},${merged[i][1]}]，总数从 ${merged.length + 1} 降到 ${merged.length}；因为顺序被打乱，可能还需要再扫一轮。`,
            codeLines: { py: [10, 11, 12], js: [11, 12, 13] },
            variables: [
              { name: "合并结果", value: `[${merged[i][0]},${merged[i][1]}]`, changed: true },
              { name: "剩余区间", value: String(merged.length), changed: true },
            ],
            visual: pairVisual(merged, i, Math.max(i, j - 1), merged, "已合并"),
          });
          break;
        }
      }
    }
    if (!changed) {
      push({
        title: `第 ${guard} 轮没有变化，停止`,
        description: `这一轮 ${merged.length} 个区间两两都比较过，没有任何一对相交，最终结果 ${merged.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")}。`,
        codeLines: { py: [4, 5], js: [4, 5] },
        variables: [{ name: "轮数", value: String(guard), changed: true }],
        visual: pairVisual(merged, 0, merged.length > 1 ? 1 : 0, merged, "无变化"),
      });
    }
  }

  push({
    title: "对照结束：结果正确但成本高",
    description: `最终得到 ${merged.length} 段，与排序法相同；但两两比较了 ${comparisons} 次，最坏还要多轮扫描，时间复杂度 O(n²) 级别。`,
    codeLines: { py: [16], js: [18] },
    variables: [
      { name: "总比较", value: String(comparisons), changed: true },
      { name: "轮数", value: String(guard), changed: false },
    ],
    visual: pairVisual(merged, 0, Math.max(0, merged.length - 1), merged, "完成"),
  });

  push({
    title: "为什么不排序会反复",
    description: `原顺序 ${items.map((iv) => `[${iv[0]},${iv[1]}]`).join(" ")} 中，后出现的区间可能与前一段相交，合并后区间变大又可能与更早的相交，所以必须反复扫描。`,
    codeLines: { py: [4], js: [4] },
    variables: [{ name: "时间复杂度", value: "O(n²)", changed: false }],
    visual: pairVisual(items, 0, Math.max(0, items.length - 1), merged, "重复扫描"),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0056",
  number: 56,
  order: 14,
  title: "合并区间",
  difficulty: "中等",
  categoryId: "array",
  estimatedTime: "30~50 分钟",
  signals: ["区间重叠", "排序后合并", "右端取最大", "原地压缩"],
  tags: ["区间", "排序", "数组"],
  relatedTopicIds: ["02-array-two-pointers", "15-greedy-intervals"],
  primaryVisualizer: "interval-timeline",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0056",
  hrefHot: "problem.html?id=lc0056",
  dataFile: "hot100/data/lc0056.js",
  oneLiner: "按起点排序后，只需比较上一个合并区间的右端，一次扫描完成合并。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一组闭区间 [start, end]，请合并所有有交集的区间，返回互不重叠的结果，并按起点升序排列。</p><p>两个区间只要有公共点（包括端点相接）就合并，例如 [1,3] 与 [3,6] 合并为 [1,6]。暴力做法需要反复两两比较，排序后则只需一次线性扫描。</p>",
    examples: [
      {
        input: "1,3;2,6;8,10;15,18",
        output: "[[1,6],[8,10],[15,18]]",
        explanation: "[1,3] 与 [2,6] 重叠合并为 [1,6]；[8,10] 与 [15,18] 互不相交，保持原样。",
      },
      {
        input: "5,6;1,10;2,3",
        output: "[[1,10]]",
        explanation: "排序后 [1,10] 包含 [2,3] 与 [5,6]，最终合并成一段。",
      },
    ],
    constraints: [
      "1 ≤ intervals.length ≤ 8（教学演示上限）：区间数决定两两比较的组合数。",
      "start ≤ end：每个区间合法，起点不会大于终点。",
      "端点相接也算重叠：比较时必须用 lastEnd ≥ start，而不是严格大于。",
      "区间顺序任意且可能互相包含：所以必须排序，且合并时右端要取最大值。",
    ],
    terms: [
      "闭区间：包含起点与终点两个端点。",
      "重叠：两个区间有公共点，包括端点相接。",
      "包含：一个区间完全落在另一个区间内部。",
      "相离：两个区间没有公共点。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>看到“合并所有重叠区间”，先想到按起点排序，排序后重叠关系只可能发生在相邻区间之间。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>已合并结果中任意两段互不重叠且右端递增；新来的区间只要与最后一段相交，就只会影响最后一段。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用结果数组保存合并段，逐个读取排序后的区间：右端 ≥ 起点就更新右端为最大值，否则追加新段。</p>",
  ],

  analogyHtml:
    "<p>生活类比：把一堆散乱的会议时间条贴到一条时间线上。先按开始时间排好，然后从左往右扫：如果下一场会议在你当前这一段的结束时间之前或正好开始，就把它并进来，并把结束时间延长到两者较晚的那个；否则当前这一段结束，另起一段。</p><ul><li>排序 = 把会议条按开始时间摆好。</li><li>右端取最大 = 包含关系时也不缩短。</li><li>另起一段 = 中间出现了空档。</li></ul><p>配合第 1 张交互图“重叠 / 包含 / 相离 与扫描线”一起看，三种关系会更加清晰。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：不排序反复两两合并</div><div class=\"compare-body\"><ul><li>任意两个区间都可能相交，必须枚举所有 pair。</li><li>合并后区间变大，可能又与别的区间相交，需要反复扫描。</li><li>最坏时间达到 O(n²) 甚至更多轮。</li></ul><div class=\"compare-highlight\">冗余来源：顺序混乱导致同一对区间被反复检查。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 排序 + 一次扫描</div><div class=\"compare-body\"><ul><li>按起点排序后，只有相邻区间可能重叠。</li><li>只需维护结果数组最后一段的右端。</li><li>排序 O(n log n)，扫描 O(n)，总时间 O(n log n)。</li></ul><div class=\"compare-highlight\">优化依据：排序把“任意对”压缩成“相邻对”。</div></div></div>",

  insightHtml:
    "<p>核心思想：若区间按起点升序排列，那么当前区间 [start, end] 之前的每一段都满足“起点更小”。因此它只可能与最后一段相交：若 lastEnd ≥ start，就把最后一段的右端更新为 max(lastEnd, end)；否则它和所有已有段都相离，直接追加。</p><p>状态定义：merged 是已处理区间合并后的结果，且内部两两不重叠、右端递增。转移：对每个排序后的区间执行上述两种操作之一。</p><p>三种关系：重叠（lastEnd ≥ start 且 end ≥ lastEnd）、包含（end ≤ lastEnd）、相离（lastEnd &lt; start）。前两种都走合并，第三种走追加。</p>",

  proofHtml:
    "<p>初始化：merged 为空，不变量成立。</p><p>保持：设处理到区间 k 时 merged 已正确合并前 k-1 个区间。因为排序保证 start_k 不小于之前任何起点，若它与 merged 最后一段相交，也绝不可能与更早的段相交（更早段的右端更小且不重叠）；所以只更新最后一段就足够。若不相交，则它与所有段都相离，追加是正确的。</p><p>终止：所有区间处理完，merged 覆盖全部区间且两两不重叠，即为答案。</p>",

  walkthroughHtml:
    "<ol><li>原区间：[1,3][2,6][8,10][15,18]，排序后起点 1、2、8、15。</li><li>i=0：[1,3]，merged 为空，直接放入 → [[1,3]]。</li><li>i=1：[2,6]，lastEnd=3 ≥ 2，重叠，右端取 max(3,6)=6 → [[1,6]]。</li><li>i=2：[8,10]，lastEnd=6 &lt; 8，相离，追加 → [[1,6],[8,10]]。</li><li>i=3：[15,18]，lastEnd=10 &lt; 15，相离，追加 → [[1,6],[8,10],[15,18]]。</li><li>反直觉例：排序后 [1,10][2,3][5,6]；i=1 时 end=3 ≤ 10，右端保持 10（包含）；i=2 时 5 ≤ 10，仍保持 10。</li><li>最终 [[1,10]]，段数为 1。</li></ol>",

  complexity: {
    time: "O(n log n)",
    space: "O(log n) ~ O(n)",
    best: "O(n log n)",
    worst: "O(n log n)",
    amortized: "扫描部分 O(1) 每区间",
    reason: "排序占主导，合并扫描线性；空间取决于排序实现与结果数组。",
    prerequisites: ["排序", "区间比较"],
    signals: ["区间重叠", "排序后合并", "右端取最大"],
  },

  figures: [
    {
      id: "fig-56-relations",
      title: "重叠 / 包含 / 相离 与扫描线",
      instruction: "切换两个视角并点击热点：查看三种区间关系，以及排序后扫描线的位置。",
      caption: "以 [1,3][2,6][8,10][15,18] 与包含例 [1,10][2,3] 为例。",
      svgModes: [
        {
          id: "relations",
          label: "关系视角：重叠、包含、相离",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="区间三种关系">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="overlap" tabindex="0" role="button">
<rect x="40" y="42" width="680" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<rect x="120" y="70" width="180" height="20" rx="4" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/>
<rect x="240" y="98" width="220" height="20" rx="4" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2"/>
<text x="620" y="82" text-anchor="middle" font-size="12" fill="var(--text-primary)">重叠：[1,3] 与 [2,6] → [1,6]</text>
</g>
<g class="diagram-hotspot" data-hotspot="contained" tabindex="0" role="button">
<rect x="40" y="130" width="680" height="76" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<rect x="100" y="158" width="420" height="20" rx="4" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/>
<rect x="220" y="186" width="90" height="20" rx="4" fill="none" stroke="var(--algo-ptr-c)" stroke-width="2"/>
<text x="620" y="170" text-anchor="middle" font-size="12" fill="var(--text-primary)">包含：[2,3] 落在 [1,10] 内</text>
</g>
<g class="diagram-hotspot" data-hotspot="separate" tabindex="0" role="button">
<rect x="40" y="218" width="680" height="76" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<rect x="100" y="246" width="120" height="20" rx="4" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2"/>
<rect x="330" y="274" width="140" height="20" rx="4" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2"/>
<text x="600" y="258" text-anchor="middle" font-size="12" fill="var(--text-primary)">相离：[8,10] 与 [15,18] 不合并</text>
</g>
<g class="diagram-hotspot" data-hotspot="sort-key" tabindex="0" role="button">
<rect x="40" y="306" width="680" height="26" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.2"/>
<text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-primary)">排序键：先 start 升序，start 相同再 end 升序，保证只需比较相邻段</text>
</g>
</svg>`,
          hotspots: [
            { id: "overlap", title: "重叠", detail: "两个区间有公共部分，例如 [1,3] 与 [2,6] 在 [2,3] 相交；合并后左端取 1、右端取较大的 6，得到 [1,6]，区间总数减少 1，这正是合并的触发条件。", relatedFrame: "trace" },
            { id: "contained", title: "包含", detail: "一个区间完全落在另一个内部，例如 [2,3] 在 [1,10] 里；合并时右端取 max(10,3)=10，左端保持 1，结果仍是 [1,10]，右端不能被缩短，否则会丢数据。", relatedFrame: "trace" },
            { id: "separate", title: "相离", detail: "两个区间没有公共点，例如 [8,10] 与 [15,18] 之间有空档 11~14；此时不能合并，必须把后一个区间作为新的一段追加进结果数组。", relatedFrame: "trace" },
            { id: "sort-key", title: "排序键", detail: "按起点升序排列后，后面的区间起点一定不小于前面；因此任何重叠都只能发生在与最后一段之间，排序键的选择直接决定了线性扫描的正确性，这是线性扫描的前提。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "sweep",
          label: "扫描线视角：一次向右扫",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="区间扫描线">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="sorted" tabindex="0" role="button">
<rect x="40" y="42" width="680" height="70" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="70" text-anchor="middle" font-size="13" fill="var(--text-primary)">排序后：[1,3] [2,6] [8,10] [15,18]</text>
<text x="380" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">起点 1、2、8、15 单调递增</text>
</g>
<g class="diagram-hotspot" data-hotspot="sweep-line" tabindex="0" role="button">
<rect x="40" y="126" width="320" height="120" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="2"/>
<text x="200" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">扫描线 t = 2</text>
<text x="200" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">正在处理 [2,6]</text>
<text x="200" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">t 落在 [1,3] 与 [2,6] 的交叠处</text>
<text x="200" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">覆盖计数为 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="last-end" tabindex="0" role="button">
<rect x="390" y="126" width="330" height="120" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">lastEnd = 3，start = 2</text>
<text x="555" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 ≥ 2，判定重叠</text>
<text x="555" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">新右端 = max(3, 6) = 6</text>
<text x="555" y="222" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只改最后一段</text>
</g>
<g class="diagram-hotspot" data-hotspot="result" tabindex="0" role="button">
<rect x="40" y="266" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">最终结果：[[1,6], [8,10], [15,18]]</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 段互不重叠，按起点升序</text>
</g>
</svg>`,
          hotspots: [
            { id: "sorted", title: "排序后的顺序", detail: "起点依次为 1、2、8、15，单调递增；这保证当前区间不可能与更早的段相交，只需关注最后一段，这是线性扫描的前提。", relatedFrame: "trace" },
            { id: "sweep-line", title: "扫描线", detail: "扫描线 t=2 落在 [1,3] 与 [2,6] 的交叠处，覆盖计数为 2；覆盖计数大于 1 的地方就是需要合并的区域，覆盖越高说明重叠越多。", relatedFrame: "trace" },
            { id: "last-end", title: "只比较 lastEnd", detail: "lastEnd=3 大于等于 start=2，判定重叠；新右端取 max(3,6)=6，只修改最后一段，其余段无需再看，因为它们右端更小且不重叠，线性时间正来自这一点。", relatedFrame: "trace" },
            { id: "result", title: "合并结果", detail: "最终 [[1,6],[8,10],[15,18]]，共 3 段，互不重叠且按起点升序；总区间数从 4 降到 3，说明合并只减少了一段，结果长度等于合并后的连通块数量。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "未排序：关系混乱",
        afterLabel: "排序后：相邻比较",
        sliderLabel: "对比滑杆：拖动查看排序前后的区间顺序",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"未排序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[5,6] [1,10] [2,3]：顺序混乱</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">任意两个都可能在后面相交，需反复扫描</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[1,10] [2,3] [5,6]：起点递增</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">只需比较最后一段右端，一次扫描</text></svg>",
      },
    },
    {
      id: "fig-56-one-pass-vs-pairwise",
      title: "一次扫描 vs 两两反复合并",
      instruction: "切换视角并点击热点，比较排序扫描与不排序两两合并的工作量。",
      caption: "排序扫描每段只处理一次，两两合并可能重复检查同一对区间。",
      svgModes: [
        {
          id: "one-pass",
          label: "一次扫描：只改最后一段",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="一次扫描合并">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="compare-last" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="70" text-anchor="middle" font-size="13" fill="var(--text-primary)">比较：merged[-1][1] ≥ start ?</text>
<text x="380" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">3 ≥ 2 成立，说明 [2,6] 与 [1,3] 相交</text>
</g>
<g class="diagram-hotspot" data-hotspot="extend" tabindex="0" role="button">
<rect x="40" y="128" width="330" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">合并：右端取最大</text>
<text x="205" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">max(3, 6) = 6</text>
<text x="205" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左端保持 1（已排序）</text>
</g>
<g class="diagram-hotspot" data-hotspot="push-new" tabindex="0" role="button">
<rect x="390" y="128" width="330" height="90" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">相离：追加新段</text>
<text x="555" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">10 &lt; 15，[15,18] 另起一段</text>
<text x="555" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">结果数组长度加 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="invariant" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="80" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">不变量：结果段两两不重叠，右端严格递增</text>
<text x="380" y="290" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以新区间只可能碰到最后一段</text>
<text x="380" y="310" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个区间最多被处理一次，扫描 O(n)</text>
</g>
</svg>`,
          hotspots: [
            { id: "compare-last", title: "只比较最后一段", detail: "排序后当前起点 2 不小于更早段的起点，而更早段右端更小且不重叠，所以只需检查 merged[-1] 的右端 3 是否大于等于 2。", relatedFrame: "trace" },
            { id: "extend", title: "延长右端", detail: "重叠时右端取 max(3,6)=6，左端保持 1；即使新区间被完全包含（如 [2,3] 在 [1,10] 内），右端也不会被错误缩短，这是包含关系的关键。", relatedFrame: "trace" },
            { id: "push-new", title: "追加新段", detail: "lastEnd=10 小于 start=15，说明中间有空档，[15,18] 必须另起一段；结果数组长度从 2 变成 3，每段仍然互不重叠，追加后右端递增的不变量继续成立。", relatedFrame: "trace" },
            { id: "invariant", title: "不变量", detail: "结果段两两不重叠且右端严格递增，是“只比较最后一段”成立的根本原因；每个区间最多被处理一次，扫描部分只需 O(n)。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "pairwise",
          label: "两两合并：重复扫描",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两两合并">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="any-order" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="70" text-anchor="middle" font-size="13" fill="var(--text-primary)">不排序：[5,6] [1,10] [2,3]</text>
<text x="380" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">任意两个都可能相交，必须枚举所有 pair</text>
</g>
<g class="diagram-hotspot" data-hotspot="repeat" tabindex="0" role="button">
<rect x="40" y="128" width="330" height="90" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="205" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">合并后要重扫</text>
<text x="205" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[5,6]+[1,10] → [1,10]</text>
<text x="205" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[1,10] 又和 [2,3] 相交</text>
</g>
<g class="diagram-hotspot" data-hotspot="count" tabindex="0" role="button">
<rect x="390" y="128" width="330" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">3 个区间先比 3 对</text>
<text x="555" y="180" text-anchor="middle" font-size="11" fill="var(--text-secondary)">合并后区间数变化，还要再比</text>
<text x="555" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最坏 O(n²)</text>
</g>
<g class="diagram-hotspot" data-hotspot="cost" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="80" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">排序一次 O(n log n) + 扫描 O(n)</text>
<text x="380" y="290" text-anchor="middle" font-size="11" fill="var(--text-secondary)">对比两两反复扫描的 O(n²)</text>
<text x="380" y="310" text-anchor="middle" font-size="11" fill="var(--text-secondary)">区间越多，排序法的优势越大</text>
</g>
</svg>`,
          hotspots: [
            { id: "any-order", title: "不排序的问题", detail: "原顺序 [5,6]、[1,10]、[2,3] 中任意两个都可能相交，无法只比较相邻项，只能枚举所有 pair，成本随区间数平方增长，也无法预测比较顺序。", relatedFrame: "contrast" },
            { id: "repeat", title: "合并后重扫", detail: "[5,6] 与 [1,10] 合并成 [1,10] 后，它又和 [2,3] 相交；一次扫描不够，必须反复扫描直到没有变化，这就是不排序最坏情况的原因。", relatedFrame: "contrast" },
            { id: "count", title: "比较次数", detail: "3 个区间第一轮就有 3 对，合并后数量变化还要再比；最坏情况下每个 pair 被检查多轮，总复杂度 O(n²)，因此需要反复检查。", relatedFrame: "contrast" },
            { id: "cost", title: "与排序法对比", detail: "排序法只需排一次 O(n log n) 再加线性扫描 O(n)，而两两合并最坏 O(n²)；区间越多，排序法的优势越大，大规模时差距明显。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "两两反复合并",
        afterLabel: "排序后一次扫描",
        sliderLabel: "对比滑杆：拖动查看两种做法的扫描方式",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"两两合并\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">两两合并：每轮枚举所有 pair</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">合并后还要重扫，最坏 O(n²)</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序扫描\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">排序 + 扫描：每段只处理一次</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(n log n)，只需 lastEnd 一个变量</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-merge",
      title: "主解法 trace：排序后一次合并",
      kind: "trace",
      visualizerType: "interval-timeline",
      summary:
        "该场景用区间时间轴逐帧演示排序合并：读取区间、比较最后一段右端、决定延长还是追加。与 contrast 场景的不排序两两合并相比，它只扫描一遍，并在第二个区间处提出“合并还是新开”的预测问题。",
      presets: [
        { label: "常规：四段区间", value: "1,3;2,6;8,10;15,18", explanation: "常规用例，结果 [[1,6],[8,10],[15,18]]，一次合并一次追加。" },
        { label: "边界：三段首尾相接", value: "1,4;2,5;9,12", explanation: "边界用例，前两段合并成 [1,5]，第三段相离，共 3 段。" },
        { label: "反直觉：大区间包含小区间", value: "5,6;1,10;2,3", explanation: "反直觉用例，排序后 [1,10] 依次包含其余两段，右端始终是 10。" },
      ],
      inputHint: {
        hint: "输入格式：起点,终点;起点,终点;…（分号分隔区间）",
        placeholder: "例如: 1,3;2,6;8,10;15,18",
        example: "1,3;2,6;8,10;15,18",
        limits: "1~8 个区间，start ≤ end，均为整数；格式错误、起点大于终点都会返回温和错误。",
      },
      parseInput: parseLc0056Input,
      code: {
        py: "def merge(intervals):\n    intervals.sort(key=lambda x: x[0])\n    merged = []\n    for start, end in intervals:\n        if not merged or merged[-1][1] < start:\n            merged.append([start, end])\n        else:\n            merged[-1][1] = max(merged[-1][1], end)\n    return merged",
        js: "function merge(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  const merged = [];\n  for (const [start, end] of intervals) {\n    const last = merged[merged.length - 1];\n    if (!last || last[1] < start) {\n      merged.push([start, end]);\n    } else {\n      last[1] = Math.max(last[1], end);\n    }\n  }\n  return merged;\n}",
      },
      lineNotes: {
        py: {
          "2": "按起点排序是整个算法成立的前提。",
          "5": "只比较最后一段右端与当前起点。",
          "6": "相离时原样追加。",
          "8": "重叠时右端取最大值，兼容包含关系。",
        },
        js: {
          "2": "排序比较器只需起点，终点用于稳定性。",
          "5": "取最后一段。",
          "6": "无最后一段或相离。",
          "9": "延长右端。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：merged 中任意两段互不重叠，且右端随段号严格递增。",
      quizPromptCount: 1,
      ariaLabel: "合并区间动画舞台：区间条、扫描线与已合并结果同步。",
    },
    {
      id: "scene-contrast-pairwise",
      title: "对照：不排序的两两合并",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示不排序的做法：每次取一对区间比较，相交就合并并重新扫描。它与 trace 的一次扫描形成对照，直观说明“排序把任意对压成相邻对”的价值，也展示了反复扫描的额外成本。",
      presets: [
        { label: "常规：四段区间", value: "1,3;2,6;8,10;15,18", explanation: "常规用例，第一对就合并，需要多轮扫描。" },
        { label: "边界：四段互不相交", value: "1,2;4,5;7,8;10,11", explanation: "边界用例，没有任何 pair 相交，一轮扫描后结束。" },
        { label: "反直觉：逆序互相包含", value: "5,6;1,10;2,3", explanation: "反直觉用例，合并后区间变大，又触发新的相交。" },
      ],
      inputHint: {
        hint: "输入格式：起点,终点;起点,终点;…",
        placeholder: "例如: 5,6;1,10;2,3",
        example: "5,6;1,10;2,3",
        limits: "1~8 个区间，start ≤ end；非法输入返回 ok:false。",
      },
      parseInput: parseLc0056Input,
      code: {
        py: "def merge_unsorted(intervals):\n    items = [list(x) for x in intervals]\n    changed = True\n    while changed:\n        changed = False\n        for i in range(len(items)):\n            for j in range(i + 1, len(items)):\n                a, b = items[i], items[j]\n                if a[0] <= b[1] and b[0] <= a[1]:\n                    items[i] = [min(a[0], b[0]), max(a[1], b[1])]\n                    items.pop(j)\n                    changed = True\n                    break\n            if changed:\n                break\n    return items",
        js: "function mergeUnsorted(intervals) {\n  const items = intervals.map((x) => [x[0], x[1]]);\n  let changed = true;\n  while (changed) {\n    changed = false;\n    for (let i = 0; i < items.length && !changed; i += 1) {\n      for (let j = i + 1; j < items.length; j += 1) {\n        const a = items[i];\n        const b = items[j];\n        if (a[0] <= b[1] && b[0] <= a[1]) {\n          items[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];\n          items.splice(j, 1);\n          changed = true;\n          break;\n        }\n      }\n    }\n  }\n  return items;\n}",
      },
      lineNotes: {
        py: {
          "4": "while changed 反复扫描，直到一整轮无合并。",
          "9": "相交判定：两个区间有公共点。",
          "10": "合并后左右端分别取最小与最大。",
          "11": "移除被合并的区间。",
        },
        js: {
          "4": "只要上一轮有变化就继续。",
          "10": "相交判定。",
          "11": "合并成更大的区间。",
          "19": "返回最终结果。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：只要还存在相交的区间对，循环就不会结束。",
      quizPromptCount: 1,
      ariaLabel: "两两合并动画舞台：区间格子与已合并辅助行同步。",
    },
  ],

  pitfalls: [
    {
      title: "合并时直接赋值为当前右端",
      badHtml: "<p>错误做法：重叠时写 merged[-1][1] = end，遇到包含关系会把右端改小。</p>",
      goodHtml: "<p>正确做法：merged[-1][1] = max(merged[-1][1], end)。</p>",
      badCode: "if (last[1] >= start) {\n  last[1] = end; // [1,10] 遇到 [2,3] 会变成 [1,3]\n}",
      goodCode: "if (last[1] >= start) {\n  last[1] = Math.max(last[1], end);\n}",
      why: "当前区间可能被已合并段完全包含，直接赋值会缩短右端并丢失后面的区间。",
    },
    {
      title: "用严格大于判断重叠",
      badHtml: "<p>错误做法：if (last[1] &gt; start) 才合并，端点相接的区间被漏掉。</p>",
      goodHtml: "<p>正确做法：使用 last[1] &gt;= start，闭区间端点相接也算重叠。</p>",
      badCode: "if (last[1] > start) {\n  merge();\n}",
      goodCode: "if (last[1] >= start) {\n  merge();\n}",
      why: "[1,3] 与 [3,6] 在点 3 相接，闭区间下应合并为 [1,6]；严格大于会错误地分成两段。",
    },
  ],

  interview: [
    {
      question: "如果区间数量非常大且已经按起点有序，合并的复杂度是多少？",
      answer: "O(n)：无需排序，只需一次扫描并维护最后一段右端，空间 O(1)（不计输出数组）。",
      followUp: "如果区间是流式到达且乱序，该怎么办？",
    },
    {
      question: "如何插入一个新区间到已合并的有序区间列表中？",
      answer:
        "先二分找到插入位置，再向左向右吞并所有重叠区间，最后替换成一个大区间；时间 O(log n + k)，k 为被合并的区间数。",
      followUp: "这与本题的差异在哪里？",
    },
    {
      question: "为什么排序比较器在起点相同时建议再比较终点？",
      answer:
        "起点相同时顺序不影响正确性（右端取 max），但按终点升序能让更长区间在后、减少一次 max 判断，也让动画更稳定。",
      followUp: "排序稳定性对结果有影响吗？",
    },
  ],

  quiz: [
    {
      question: "排序后判断两个区间是否重叠的条件是？",
      options: ["lastEnd ≥ start", "lastEnd > end", "start ≥ end"],
      answerIndex: 0,
      explanation: "闭区间下右端大于等于起点即有公共点。",
    },
    {
      question: "合并时右端应更新为？",
      options: ["max(lastEnd, end)", "end", "start + end"],
      answerIndex: 0,
      explanation: "包含关系时 end 可能更小，必须取最大值。",
    },
    {
      question: "不排序的两两合并最坏复杂度是？",
      options: ["O(n²)", "O(n)", "O(log n)"],
      answerIndex: 0,
      explanation: "任意 pair 都可能相交，且合并后需要重复扫描。",
    },
    {
      question: "本题总时间复杂度是？",
      options: ["O(n log n)", "O(n)", "O(n²)"],
      answerIndex: 0,
      explanation: "排序 O(n log n) 占主导，扫描 O(n)。",
    },
  ],

  relatedProblems: [
    { id: "lc0189", reason: "同为数组操作题：本题依赖排序后的顺序，轮转数组依赖下标映射。" },
    { id: "lc0239", reason: "滑动窗口与扫描线都维护一个动态区间，可与合并区间的右端扩展对照。" },
  ],
  relatedTopicIds: ["02-array-two-pointers", "15-greedy-intervals"],
};

export default PROBLEM_DATA;
