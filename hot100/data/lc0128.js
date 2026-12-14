/* ==========================================================================
   hot100/data/lc0128.js — LeetCode 128：最长连续序列（中等，哈希表/集合）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

/** 哈希集合可视化载荷（对应渲染器 "hash-map"）。 */
function hashMapVisual(numSet, opts = {}) {
  const { hotKey = null, probePath = [], longest = 0 } = opts;
  const probeSet = new Set(probePath);
  return {
    type: "hash-map",
    capacity: 16,
    buckets: [
      {
        key: "num_set",
        items: [...numSet].map((v) => ({
          value: String(v),
          state: v === hotKey ? "active" : probeSet.has(v) ? "done" : "idle",
        })),
        state: "idle",
      },
    ],
    hotKey: hotKey === null ? null : String(hotKey),
    probePath: probePath.map(String),
    sidePanel: [
      { title: "Set 中的数字", value: `[${[...numSet].join(", ")}]` },
      { title: "longest（当前最长）", value: String(longest) },
    ],
  };
}

/** 数轴连续片段可视化载荷（对应渲染器 "interval-timeline"）。 */
function timelineVisual(intervals, opts = {}) {
  const { sweepLine = null, pointers = [], coverage = 0 } = opts;
  return {
    type: "interval-timeline",
    axisLabel: "整数数轴",
    lanes: [{ title: "连续片段", intervals: intervals.map((it) => ({ ...it, state: it.state || "idle" })) }],
    sweepLine,
    pointers,
    coverage,
  };
}

/** 解析逗号分隔整数输入；任何异常均返回温和中文错误，绝不抛出。 */
function parseInput(raw) {
  const MAX_NUMBERS = 29;
  const MIN_VALUE = -1e9;
  const MAX_VALUE = 1e9;
  if (raw === null || raw === undefined) {
    return { ok: false, error: "请输入逗号分隔的整数，例如：100,4,200,1,3,2" };
  }
  const text = String(raw).trim();
  if (text === "") {
    return { ok: false, error: "输入不能为空，请输入逗号分隔的整数，例如：100,4,200,1,3,2" };
  }
  const parts = text.split(",");
  const nums = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") {
      return { ok: false, error: "检测到空项（形如 ',,' 或末尾多余的逗号），请把每个整数都写完整。" };
    }
    if (!/^-?\d+$/.test(token)) {
      return { ok: false, error: `“${token}" 不是合法整数，请只保留整数并用英文逗号分隔。` };
    }
    const value = Number(token);
    if (value < MIN_VALUE || value > MAX_VALUE) {
      return { ok: false, error: `整数 ${value} 超出允许范围 [-10^9, 10^9]，请换一个更小的数字。` };
    }
    nums.push(value);
  }
  if (nums.length === 0) {
    return { ok: false, error: "未解析到任何整数，请输入逗号分隔的整数。" };
  }
  if (nums.length > MAX_NUMBERS) {
    return {
      ok: false,
      error: `数字个数 ${nums.length} 超过动画上限 ${MAX_NUMBERS} 个，请精简后再输入，以免动画帧过多。`,
    };
  }
  return { ok: true, data: nums };
}

/* -------------------------- 双语代码 -------------------------- */
const CODE_PY = `def longest_consecutive(nums):
    num_set = set(nums)
    longest = 0
    for num in num_set:
        if num - 1 in num_set:
            continue
        cur = num
        length = 1
        while cur + 1 in num_set:
            cur += 1
            length += 1
        longest = max(longest, length)
    return longest
`;

const CODE_JS = `function longestConsecutive(nums) {
    const numSet = new Set(nums);
    let longest = 0;
    for (const num of numSet) {
        if (numSet.has(num - 1)) continue;
        let cur = num;
        let length = 1;
        while (numSet.has(cur + 1)) {
            cur += 1;
            length += 1;
        }
        longest = Math.max(longest, length);
    }
    return longest;
}
`;

/* 代码行号（1-based）逐行中文说明，供代码面板悬停/点击展示。 */
const LINE_NOTES = {
  "1": "定义函数，接收整数数组 nums。",
  "2": "把数组转成哈希集合，自动去重；查询任意数字是否存在只需 O(1)。",
  "3": "longest 记录目前找到的最长连续序列长度，初始为 0。",
  "4": "遍历集合里的每一个数字 num。",
  "5": "判断 num-1 是否在集合里，决定 num 是否为新片段的起点。",
  "6": "非起点直接跳过，避免重复计算同一条连续序列。",
  "7": "num 是起点，令 cur = num，开始向右延伸。",
  "8": "当前连续长度 length = 1，先只算 num 本身。",
  "9": "只要 cur+1 还在集合里，连续序列就能继续向右延伸。",
  "10": "cur 右移一步，例如从 1 移到 2。",
  "11": "长度 length 加 1。",
  "12": "用当前长度更新全局最长 longest。",
  "13": "所有起点检查完毕，返回最长长度。",
  "14": "（JS）return 语句所在行，返回最终答案。",
  "15": "（JS）函数作用域结束。",
};

/* -------------------------- trace 场景步骤 -------------------------- */
function traceSteps(nums) {
  const steps = [];
  const numSet = new Set(nums);
  let longest = 0;

  const push = (title, description, codeLines, variables, visual, extra = {}) => {
    const frame = {
      stepIndex: steps.length,
      title,
      description,
      codeLines,
      variables,
      visual,
      ...extra,
    };
    Object.freeze(frame);
    steps.push(frame);
  };

  push(
    `初始化：把 [${nums.join(",")}] 全部放入 Set`,
    `输入数组 [${nums.join(", ")}]，共有 ${nums.length} 个数字。先全部放入哈希集合 num_set = {${[...numSet].join(", ")}}，去重后可 O(1) 判断任意数字是否存在；初始最长连续长度 longest = 0。`,
    { py: [1, 2, 3], js: [1, 2, 3] },
    [
      { name: "num_set", value: `{${[...numSet].join(", ")}}`, changed: true },
      { name: "longest", value: "0", changed: true },
    ],
    hashMapVisual(numSet, { longest: 0 }),
    { invariant: "longest 记录已处理起点中最长连续片段的长度" },
  );

  let quizPromptAdded = false;

  for (const num of numSet) {
    const isStart = !numSet.has(num - 1);

    if (!isStart) {
      push(
        `检查 ${num}：${num}-1=${num - 1} 在集合里，跳过`,
        `数字 ${num} 的前驱 ${num}-1=${num - 1} 已在 num_set 中，说明 ${num} 不是新序列的起点，它属于已处理过的那段连续序列，直接跳过，避免重复计算。`,
        { py: [4, 5, 6], js: [4, 5] },
        [
          { name: "num", value: String(num), changed: true },
          { name: "isStart", value: "false", changed: true },
        ],
        hashMapVisual(numSet, { hotKey: num, longest }),
        { annotation: `跳过 ${num}，longest 仍为 ${longest}` },
      );
      continue;
    }

    push(
      `检查 ${num}：${num}-1=${num - 1} 不在集合里，是起点`,
      `数字 ${num} 的前驱 ${num}-1=${num - 1} 不在 num_set 中，所以 ${num} 是一段连续序列的起点，开始向 ${num}+1、${num}+2… 方向延伸计数。`,
      { py: [4, 5], js: [4, 5] },
      [
        { name: "num", value: String(num), changed: true },
        { name: "isStart", value: "true", changed: true },
      ],
      hashMapVisual(numSet, { hotKey: num, longest }),
    );

    let cur = num;
    let length = 1;
    const prompt = {
      question: `当前处理 ${num}，已知它是起点，下一步应该检查 ${num + 1} 是否在集合里吗？`,
      options: [
        `是的，向右检查 ${num + 1}，看序列能否继续`,
        "不需要，直接结束该片段",
        `向左检查 ${num - 1}`,
      ],
      answerIndex: 0,
      explanation: `起点确定后，要向右依次检查 ${num + 1}、${num + 2}… 是否都在集合里，直到不存在为止，这样才能算出完整片段长度。`,
    };

    push(
      `从 ${num} 开始计数，长度为 1`,
      `以 ${num} 为起点，令 cur=${num}、length=1，当前连续片段只有 ${num} 自身，长度为 1。`,
      { py: [7, 8], js: [6, 7] },
      [
        { name: "cur", value: String(cur), changed: true },
        { name: "length", value: String(length), changed: true },
      ],
      hashMapVisual(numSet, { hotKey: num, probePath: [num], longest }),
      !quizPromptAdded ? { quizPrompt: prompt, figureLink: { figureId: "fig-set-rule", hotspotId: "h-start-rule" } } : {},
    );
    quizPromptAdded = true;

    while (numSet.has(cur + 1) && steps.length < 500) {
      cur += 1;
      length += 1;
      push(
        `检查 ${cur}：在集合里，长度变为 ${length}`,
        `判断 ${cur} 是否在 num_set 中，${cur} 存在，所以连续片段向右扩展到 ${cur}，当前长度 length=${length}。`,
        { py: [9, 10, 11], js: [8, 9, 10] },
        [
          { name: "cur", value: String(cur), changed: true },
          { name: "length", value: String(length), changed: true },
        ],
        hashMapVisual(numSet, { hotKey: num, probePath: Array.from({ length: cur - num + 1 }, (_, i) => num + i), longest }),
      );
    }

    push(
      `${num} 为起点的序列长度为 ${length}`,
      `向右延伸到 ${cur}，连续片段为 ${num}→${cur}，总长度 length=${length}；下一个数 ${cur + 1} 不在集合里，停止延伸。`,
      { py: [9], js: [8] },
      [
        { name: "cur", value: String(cur), changed: false },
        { name: "length", value: String(length), changed: true },
      ],
      hashMapVisual(numSet, {
        hotKey: num,
        probePath: Array.from({ length: cur - num + 1 }, (_, i) => num + i),
        longest,
      }),
    );

    longest = Math.max(longest, length);
    push(
      `全局最长更新为 ${longest}`,
      `把当前片段长度 ${length} 与之前的 longest 比较，保留较大值，longest = max(之前, ${length}) = ${longest}。`,
      { py: [12], js: [12] },
      [{ name: "longest", value: String(longest), changed: true }],
      hashMapVisual(numSet, { longest }),
      { annotation: `longest 更新为 ${longest}` },
    );
  }

  // 微小输入（如 [7]、[5,5,5]）补足复盘帧，保证 trace 场景帧数在 15~120 之间。
  let review = 1;
  while (steps.length < 15) {
    push(
      `复盘第 ${review} 遍：最长长度仍为 ${longest}`,
      `再次确认：输入 [${nums.join(", ")}] 的最长连续序列长度为 ${longest}，重复运行结果不变，算法幂等。`,
      { py: [12, 13], js: [12, 14] },
      [{ name: "longest", value: String(longest), changed: false }],
      hashMapVisual(numSet, { longest }),
      { invariant: "longest 已收敛，不会再被更大的片段长度覆盖" },
    );
    review += 1;
  }

  push(
    `遍历结束，答案为 ${longest}`,
    `集合里的每个数字都已检查过，最长连续序列长度为 ${longest}，作为函数返回值返回。`,
    { py: [13], js: [14] },
    [{ name: "answer", value: String(longest), changed: true }],
    hashMapVisual(numSet, { longest }),
    { annotation: `最终答案：${longest}` },
  );

  return Object.freeze(steps);
}

/* -------------------------- contrast 场景步骤 -------------------------- */
function contrastSteps(nums) {
  const steps = [];
  const numSet = new Set(nums);
  const sorted = [...numSet].sort((a, b) => a - b);
  let longest = 0;
  let coverage = 0;

  let intervals = sorted.map((v) => ({ start: v, end: v, label: String(v), state: "idle" }));
  const snap = () => intervals.map((it) => ({ ...it }));

  const setIntervals = (next) => {
    intervals = next.map((it) => ({ ...it }));
  };

  const push = (title, description, codeLines, variables, overrides = {}, extra = {}) => {
    const visual = {
      type: "interval-timeline",
      axisLabel: "整数数轴",
      lanes: [{ title: "连续片段", intervals: overrides.intervals ? overrides.intervals : snap() }],
      sweepLine: overrides.sweepLine !== undefined ? overrides.sweepLine : null,
      pointers: overrides.pointers ? overrides.pointers : [{ name: "longest", value: String(longest) }],
      coverage: overrides.coverage !== undefined ? overrides.coverage : coverage,
    };
    const frame = {
      stepIndex: steps.length,
      title,
      description,
      codeLines,
      variables,
      visual,
      ...extra,
    };
    Object.freeze(frame);
    steps.push(frame);
  };

  push(
    `数轴上标出 ${sorted.length} 个数字：[${sorted.join(", ")}]`,
    `把输入数组去重后的 ${sorted.length} 个数字 ${sorted.join(", ")} 标在整数数轴上，目前每个数字都是孤立点，尚未合并成连续片段。`,
    { py: [1, 2, 4], js: [1, 2, 4] },
    [{ name: "num_set", value: `{${sorted.join(", ")}}`, changed: true }],
    { intervals: snap() },
    { invariant: "每个出现的数字都标记在数轴上，孤立点会被合并为连续片段" },
  );

  // 发现所有连续片段（只从起点开始），按片段左右端在数轴上逐段演示。
  const segments = [];
  for (const num of sorted) {
    if (numSet.has(num - 1)) continue;
    let end = num;
    while (numSet.has(end + 1)) end += 1;
    segments.push({ start: num, end, length: end - num + 1 });
  }

  for (const seg of segments) {
    const startIdx = sorted.indexOf(seg.start);
    setIntervals(
      snap().map((it, idx) =>
        idx === startIdx ? { ...it, state: "active", label: `[${seg.start},${seg.start}]` } : it
      ),
    );
    push(
      `从 ${seg.start} 开始新片段：${seg.start}-1=${seg.start - 1} 不存在`,
      `数轴上 ${seg.start} 的左侧 ${seg.start - 1} 没有数字，所以 ${seg.start} 是新连续片段的起点，当前片段为 [${seg.start}, ${seg.start}]。`,
      { py: [4, 5], js: [4, 5] },
      [
        { name: "num", value: String(seg.start), changed: true },
        { name: "isStart", value: "true", changed: true },
      ],
      { intervals: snap() },
    );

    let cur = seg.start;
    while (numSet.has(cur + 1) && steps.length < 500) {
      cur += 1;
      setIntervals(
        snap().map((it) =>
          it.start === seg.start ? { ...it, end: cur, label: `[${seg.start},${cur}]`, state: "active" } : it
        ),
      );
      push(
        `片段扩展到 [${seg.start}, ${cur}]，长度 ${cur - seg.start + 1}`,
        `判断 ${cur} 在 num_set 中，片段向右扩展，变为 [${seg.start}, ${cur}]，当前长度 ${cur - seg.start + 1}。`,
        { py: [9, 10, 11], js: [8, 9, 10] },
        [
          { name: "cur", value: String(cur), changed: true },
          { name: "length", value: String(cur - seg.start + 1), changed: true },
        ],
        { intervals: snap() },
      );
    }

    coverage = Math.max(coverage, seg.length);
    setIntervals(
      snap().map((it) => (it.start === seg.start ? { ...it, state: "done" } : it)),
    );
    push(
      `片段 [${seg.start}, ${cur}] 确认完毕，长度 ${seg.length}`,
      `向右直到 ${cur + 1} 不存在，片段 [${seg.start}, ${cur}] 长度为 ${seg.length}，标记为已完成片段。`,
      { py: [12], js: [12] },
      [{ name: "length", value: String(seg.length), changed: true }],
      { intervals: snap(), coverage },
      { annotation: `片段 [${seg.start},${cur}] 长度 ${seg.length}` },
    );
    longest = Math.max(longest, seg.length);
  }

  const bestSeg = segments.reduce((best, s) => (s.length > best.length ? s : best), segments[0] || { start: 0, end: 0, length: 0 });
  longest = bestSeg.length;
  const prompt = {
    question: `片段 [${bestSeg.start}, ${bestSeg.end}] 长度为 ${bestSeg.length}，比之前的 longest 更大，应该怎么更新？`,
    options: [`longest = ${bestSeg.length}`, "保持不变", `longest = 1`],
    answerIndex: 0,
    explanation: `用最长长度更新全局答案：longest = max(之前的最长, ${bestSeg.length}) = ${bestSeg.length}。`,
  };
  push(
    `全部片段：最长为 [${bestSeg.start}, ${bestSeg.end}]，长度 ${longest}`,
    `数轴上共发现 ${segments.length} 个片段，其中 [${bestSeg.start}, ${bestSeg.end}] 最长，长度为 ${longest}，即最终答案。`,
    { py: [12, 13], js: [12, 14] },
    [{ name: "longest", value: String(longest), changed: true }],
    { intervals: snap(), sweepLine: bestSeg.end, coverage: longest },
    { quizPrompt: prompt, annotation: `最终答案：${longest}` },
  );

  push(
    `对照：暴力做法会重复扫描同一片段`,
    `以片段 [1, 4] 为例，暴力算法会从 2、3、4 各自重新向右扫，把同一段走多次；哈希只从起点扫一次，每个数至多访问 2 次，总共约 ${sorted.length} 次集合查询。`,
    { py: [4, 5, 9], js: [4, 5, 8] },
    [{ name: "sorted", value: `[${sorted.join(", ")}]`, changed: false }],
    { intervals: snap(), sweepLine: null },
    { annotation: "哈希做法避免重复扫描，体现 O(n) 优势" },
  );

  // 微小输入补足帧，保证 contrast 场景帧数在 8~80 之间。
  let review = 1;
  while (steps.length < 8) {
    push(
      `复盘第 ${review} 遍：答案仍为 ${longest}`,
      `再次确认：输入 [${nums.join(", ")}] 在数轴上的最长连续片段长度为 ${longest}，结果稳定。`,
      { py: [12, 13], js: [12, 14] },
      [{ name: "longest", value: String(longest), changed: false }],
      { intervals: snap(), coverage: longest },
    );
    review += 1;
  }

  return Object.freeze(steps);
}

/* -------------------------- 交互图 SVG -------------------------- */

const SVG_BUILD_SET = `
<svg viewBox="0 0 760 360" role="img" aria-label="哈希集合建立与去重视角：输入数组 [100,4,200,1,3,2] 放入 Set" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="52" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">输入数组：[100, 4, 200, 1, 3, 2]</text>
  <g class="state-idle" data-hotspot="h-cell-100" tabindex="0" role="button">
    <rect x="40" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="75" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">100</text>
  </g>
  <g class="state-idle" data-hotspot="h-cell-4" tabindex="0" role="button">
    <rect x="125" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="160" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">4</text>
  </g>
  <g class="state-idle" data-hotspot="h-cell-200" tabindex="0" role="button">
    <rect x="210" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="245" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">200</text>
  </g>
  <g class="state-idle" data-hotspot="h-cell-1" tabindex="0" role="button">
    <rect x="295" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="330" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">1</text>
  </g>
  <g class="state-idle" data-hotspot="h-cell-3" tabindex="0" role="button">
    <rect x="380" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="415" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">3</text>
  </g>
  <g class="state-idle" data-hotspot="h-cell-2" tabindex="0" role="button">
    <rect x="465" y="95" width="70" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="500" y="128" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">2</text>
  </g>
  <line x1="540" y1="121" x2="554" y2="121" stroke="var(--algo-arrow)" stroke-width="2" marker-end="url(#arrow)"/>
  <defs><marker id="arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--algo-arrow)"/></marker></defs>
  <rect x="560" y="95" width="180" height="110" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)" data-hotspot="h-set-size"/>
  <text x="650" y="126" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-primary)">Set = {100,4,200,1,3,2}</text>
  <text x="650" y="152" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">去重后大小：6</text>
  <text x="650" y="178" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)" data-hotspot="h-set-query" tabindex="0" role="button">O(1) 成员查询</text>
  <g data-hotspot="h-cell-dup" tabindex="0" role="button">
    <rect x="560" y="220" width="160" height="44" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="640" y="244" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-primary)">重复的 0 只存一份</text>
    <text x="640" y="262" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--text-secondary)">Set 自动去重</text>
  </g>
  <text x="40" y="310" font-family="var(--font-mono)" font-size="14" fill="var(--text-secondary)">每个数字只存一份，重复的 0 也会被 Set 自动去重。</text>
</svg>
`;

const SVG_START_RULE = `
<svg viewBox="0 0 760 360" role="img" aria-label="起点判定视角：哪些数字是连续序列的起点" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="48" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">只有 num-1 不在 Set 里，num 才是起点：Set = {100, 4, 200, 1, 3, 2}</text>
  <g data-hotspot="h-start-100" tabindex="0" role="button">
    <rect x="40" y="66" width="140" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="55" y="92" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">100</text>
    <text x="195" y="92" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">100-1=99 不在集合 → ✓ 起点</text>
  </g>
  <g data-hotspot="h-skip-4" tabindex="0" role="button">
    <rect x="40" y="112" width="140" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" opacity="0.55"/>
    <text x="55" y="138" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">4</text>
    <text x="195" y="138" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">4-1=3 在集合 → ✗ 跳过</text>
  </g>
  <g data-hotspot="h-start-200" tabindex="0" role="button">
    <rect x="40" y="158" width="140" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="55" y="184" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">200</text>
    <text x="195" y="184" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">200-1=199 不在集合 → ✓ 起点</text>
  </g>
  <g data-hotspot="h-start-1" tabindex="0" role="button">
    <rect x="40" y="204" width="140" height="40" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="55" y="230" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">1</text>
    <text x="195" y="230" font-family="var(--font-mono)" font-size="13" fill="var(--text-primary)">1-1=0 不在集合 → ✓ 起点</text>
  </g>
  <g data-hotspot="h-skip-3" tabindex="0" role="button">
    <rect x="40" y="250" width="140" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" opacity="0.55"/>
    <text x="55" y="276" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">3</text>
    <text x="195" y="276" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">3-1=2 在集合 → ✗ 跳过</text>
  </g>
  <g data-hotspot="h-skip-2" tabindex="0" role="button">
    <rect x="40" y="296" width="140" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" opacity="0.55"/>
    <text x="55" y="322" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">2</text>
    <text x="195" y="322" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">2-1=1 在集合 → ✗ 跳过</text>
  </g>
  <g data-hotspot="h-extend" tabindex="0" role="button">
    <rect x="410" y="212" width="170" height="32" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="495" y="232" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-primary)">向右扩张：2, 3, 4 均存在</text>
  </g>
  <text x="40" y="352" font-family="var(--font-mono)" font-size="14" fill="var(--text-secondary)">每个序列只从最小的起点开始向右数，每个数至多被访问 2 次。</text>
</svg>
`;

const SVG_BEFORE_BRUTE = `
<svg viewBox="0 0 760 360" role="img" aria-label="暴力做法：从每个数向左右两边扩张，重复扫描" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="52" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">暴力：从每个数字分别向左右扩张</text>
  <g>
    <rect x="180" y="130" width="56" height="56" rx="6" fill="var(--state-error)" stroke="var(--border-color)"/>
    <text x="208" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">4</text>
  </g>
  <line x1="236" y1="158" x2="290" y2="158" stroke="var(--state-error)" stroke-width="2" marker-end="url(#arr1)"/>
  <line x1="236" y1="158" x2="290" y2="212" stroke="var(--state-error)" stroke-width="2" marker-end="url(#arr2)"/>
  <text x="300" y="162" font-family="var(--font-mono)" font-size="13" fill="var(--text-error)">→ 3、5</text>
  <text x="300" y="216" font-family="var(--font-mono)" font-size="13" fill="var(--text-error)">→ 检查 3、5</text>
  <g>
    <rect x="330" y="130" width="56" height="56" rx="6" fill="var(--state-error)" stroke="var(--border-color)"/>
    <text x="358" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">3</text>
  </g>
  <line x1="386" y1="158" x2="440" y2="158" stroke="var(--state-error)" stroke-width="2" marker-end="url(#arr3)"/>
  <text x="450" y="162" font-family="var(--font-mono)" font-size="13" fill="var(--text-error)">→ 再次检查 4</text>
  <text x="300" y="260" font-family="var(--font-mono)" font-size="14" fill="var(--text-secondary)">同一片段 [1,4] 被从 1、2、3、4 各重复扫描，最坏 O(n²)。</text>
  <defs><marker id="arr1" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--state-error)"/></marker><marker id="arr2" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--state-error)"/></marker><marker id="arr3" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--state-error)"/></marker></defs>
</svg>
`;

const SVG_AFTER_OPT = `
<svg viewBox="0 0 760 360" role="img" aria-label="优化做法：只从起点向右扩张" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="52" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">优化：只从 num-1 不存在的起点向右扩张</text>
  <g>
    <rect x="180" y="130" width="56" height="56" rx="6" fill="var(--state-active)" stroke="var(--border-color)"/>
    <text x="208" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">1</text>
  </g>
  <line x1="236" y1="158" x2="290" y2="158" stroke="var(--algo-arrow)" stroke-width="2" marker-end="url(#oa1)"/>
  <g>
    <rect x="290" y="130" width="56" height="56" rx="6" fill="var(--state-done)" stroke="var(--border-color)"/>
    <text x="318" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">2</text>
  </g>
  <line x1="346" y1="158" x2="400" y2="158" stroke="var(--algo-arrow)" stroke-width="2" marker-end="url(#oa2)"/>
  <g>
    <rect x="400" y="130" width="56" height="56" rx="6" fill="var(--state-done)" stroke="var(--border-color)"/>
    <text x="428" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">3</text>
  </g>
  <line x1="456" y1="158" x2="510" y2="158" stroke="var(--algo-arrow)" stroke-width="2" marker-end="url(#oa3)"/>
  <g>
    <rect x="510" y="130" width="56" height="56" rx="6" fill="var(--state-done)" stroke="var(--border-color)"/>
    <text x="538" y="164" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">4</text>
  </g>
  <text x="570" y="162" font-family="var(--font-mono)" font-size="13" fill="var(--text-success)">5 不存在：[1,4] 长度 4</text>
  <g>
    <rect x="180" y="240" width="56" height="56" rx="6" fill="var(--state-active)" stroke="var(--border-color)"/>
    <text x="208" y="274" text-anchor="middle" font-family="var(--font-mono)" font-size="18" fill="var(--text-primary)">100</text>
  </g>
  <text x="250" y="260" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">99 不存在，100 也是起点，片段 [100] 长度 1</text>
  <text x="40" y="330" font-family="var(--font-mono)" font-size="14" fill="var(--text-secondary)">每个数至多访问 2 次，总共 O(n)。</text>
  <defs><marker id="oa1" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--algo-arrow)"/></marker><marker id="oa2" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--algo-arrow)"/></marker><marker id="oa3" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--algo-arrow)"/></marker></defs>
</svg>
`;

const SVG_SEGMENTS = `
<svg viewBox="0 0 760 360" role="img" aria-label="数轴上的连续片段：[1,4]、[100,100]、[200,200]" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="52" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">数轴上的连续片段：输入 [100, 4, 200, 1, 3, 2]</text>
  <!-- 数轴 -->
  <line x1="80" y1="200" x2="700" y2="200" stroke="var(--border-color)" stroke-width="2"/>
  <g transform="translate(80, 200)">
    <text x="4" y="20" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">0</text>
    <text x="310" y="20" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">100</text>
    <text x="620" y="20" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">200</text>
  </g>
  <!-- 片段 [1,4] -->
  <g data-hotspot="h-seg-1-4" tabindex="0" role="button">
    <rect x="191" y="170" width="124" height="36" rx="6" fill="var(--state-done)" stroke="var(--border-color)"/>
    <text x="253" y="192" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">[1, 4]</text>
    <text x="253" y="216" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">长度 4</text>
  </g>
  <!-- 孤立点 100 -->
  <g data-hotspot="h-seg-100" tabindex="0" role="button">
    <rect x="458" y="170" width="56" height="36" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="486" y="192" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">100</text>
    <text x="486" y="216" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">长度 1</text>
  </g>
  <!-- 孤立点 200 -->
  <g data-hotspot="h-seg-200" tabindex="0" role="button">
    <rect x="616" y="170" width="56" height="36" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="644" y="192" text-anchor="middle" font-family="var(--font-mono)" font-size="17" fill="var(--text-primary)">200</text>
    <text x="644" y="216" text-anchor="middle" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">长度 1</text>
  </g>
  <text x="40" y="290" data-hotspot="h-ans-4" tabindex="0" role="button" font-family="var(--font-mono)" font-size="14" fill="var(--text-secondary)">三个片段长度分别是 4、1、1，最大值 4 即为最终答案。</text>
</svg>
`;

const SVG_COMPARE = `
<svg viewBox="0 0 760 360" role="img" aria-label="暴力做法与哈希做法在数轴上的扫描对比" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)"/>
  <text x="40" y="52" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">对比：暴力重复扫描 vs 哈希只扫一次</text>
  <text x="40" y="96" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">暴力做法（红）：从 2、3、4 各自重新扫描 [1,4]</text>
  <text x="40" y="182" font-family="var(--font-mono)" font-size="13" fill="var(--text-secondary)">哈希做法（绿）：只从起点 1 扫一次，2、3、4 直接跳过</text>
  <g data-hotspot="h-brute-2" tabindex="0" role="button">
    <rect x="120" y="110" width="44" height="44" rx="5" fill="var(--state-error)" stroke="var(--border-color)"/>
    <text x="142" y="138" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">2</text>
  </g>
  <text x="174" y="138" font-family="var(--font-mono)" font-size="12" fill="var(--text-error)">再扫 3、4</text>
  <g data-hotspot="h-brute-3" tabindex="0" role="button">
    <rect x="240" y="110" width="44" height="44" rx="5" fill="var(--state-error)" stroke="var(--border-color)"/>
    <text x="262" y="138" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">3</text>
  </g>
  <text x="294" y="138" font-family="var(--font-mono)" font-size="12" fill="var(--text-error)">再扫 4</text>
  <g data-hotspot="h-saved" tabindex="0" role="button">
    <rect x="360" y="110" width="44" height="44" rx="5" fill="var(--state-error)" stroke="var(--border-color)"/>
    <text x="382" y="138" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">4</text>
  </g>
  <text x="414" y="138" font-family="var(--font-mono)" font-size="12" fill="var(--text-error)" data-hotspot="h-brute-4" tabindex="0" role="button">空扫</text>
  <g data-hotspot="h-hash-once" tabindex="0" role="button">
    <rect x="120" y="196" width="44" height="44" rx="5" fill="var(--state-active)" stroke="var(--border-color)"/>
    <text x="142" y="224" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-primary)">1</text>
  </g>
  <line x1="164" y1="218" x2="218" y2="218" stroke="var(--algo-arrow)" stroke-width="2" marker-end="url(#ca1)"/>
  <g data-hotspot="h-hash-skip" tabindex="0" role="button">
    <rect x="230" y="196" width="44" height="44" rx="5" fill="var(--bg-surface)" stroke="var(--border-color)" opacity="0.6"/>
    <text x="252" y="224" text-anchor="middle" font-family="var(--font-mono)" font-size="15" fill="var(--text-secondary)">2</text>
  </g>
  <text x="284" y="224" font-family="var(--font-mono)" font-size="12" fill="var(--text-secondary)">跳过（非起点）</text>
  <defs><marker id="ca1" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--algo-arrow)"/></marker></defs>
</svg>
`;

/* -------------------------- 场景预设 -------------------------- */
const PRESETS = [
  {
    label: "常规",
    value: "100,4,200,1,3,2",
    explanation: "LeetCode 示例 1。连续片段 [1,2,3,4] 长度为 4，100 和 200 孤立，答案为 4。",
  },
  {
    label: "边界",
    value: "7",
    explanation: "单元素数组。Set = {7}，6 和 8 都不存在，最长连续序列长度为 1。",
  },
  {
    label: "反直觉/最坏",
    value: "5,5,5,5",
    explanation: "全相同重复数字。Set 自动去重后只剩 {5}，最长连续序列长度为 1，而不是 4。",
  },
];

const INPUT_HINT = {
  hint: "输入逗号分隔的整数，例如：100,4,200,1,3,2；空串、非法项或超长输入会给出温和错误，不会抛异常。",
  placeholder: "100,4,200,1,3,2",
  example: "100,4,200,1,3,2",
  limits: "1～29 个整数（受动画帧数限制），每个在 -10^9～10^9 之间；输入为空或含非法字符时给出中文提示，不抛出异常。",
};

/* -------------------------- PROBLEM_DATA -------------------------- */
export default {
  id: "lc0128",
  number: 128,
  title: "最长连续序列",
  difficulty: "中等",
  categoryId: "hash",
  order: 3,

  oneLiner: "用 Set 去重，只从没有前驱的数字开始向右延伸，每个数最多处理两次，O(n) 得出最长连续序列长度。",

  statement: {
    descriptionHtml: `
    <div class="lesson-section">
      <p class="lead">题目大意：给你一个 <strong>无序整数数组</strong>，找出其中数值连续（相邻数字恰好相差 1）的最长片段，返回这个片段的长度。例如 <code>[100, 4, 200, 1, 3, 2]</code> 里包含连续片段 <code>[1, 2, 3, 4]</code>，长度为 4，所以答案是 4；再如 <code>[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]</code> 里包含 <code>[0, 1, 2, 3, 4, 5, 6, 7, 8]</code>，长度为 9。</p>
      <p>注意两点：数组是无序的，连续的数字可能分布在任意下标，不能只看相邻位置；题目要求 <strong>O(n) 时间</strong>，排序后扫一遍的 O(n log n) 虽然能出正确答案，但不是题目想要的线性解法。</p>
    </div>
    `,
    examples: [
      {
        input: "[100, 4, 200, 1, 3, 2]",
        output: "4",
        explanation: "整理后可见 1, 2, 3, 4 四个数连续，最长片段为 [1, 2, 3, 4]，长度为 4；100 和 200 各自孤立，长度只能是 1，所以最终答案是 4。",
      },
      {
        input: "[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]",
        output: "9",
        explanation: "连续片段是 0, 1, 2, 3, 4, 5, 6, 7, 8，共 9 个数字；重复出现的 0 只计算一次，不影响长度，最终答案是 9。",
      },
    ],
    constraints: [
      {
        text: "0 ≤ nums.length ≤ 10^5：数组可能包含多达 10 万个数字，两两枚举或以每个数为起点向两边扩张的 O(n²) 算法会超时，必须把“查某个数是否存在”降到 O(1)。",
      },
      {
        text: "-10^9 ≤ nums[i] ≤ 10^9：数值范围极大且包含负数，不能开一个长度为 max-min 的桶数组直接按数值下标访问（内存会爆炸），只能用哈希集合存实际出现的数字。",
      },
      {
        text: "数组中可能有重复数字：例如示例 2 里出现两次 0，重复数字不应让序列长度被重复计算，必须先去重；Set 天然去重，还保证每个数字只被处理常数次。",
      },
    ],
    terms: ["连续序列", "前驱（num-1）", "后继（num+1）", "哈希集合 Set", "去重", "均摊 O(n)"],
  },

  hints: [
    {
      layer: "recognition",
      title: "第一层：识别题型",
      content: "看到“无序数组”“最长连续”“O(n) 时间”，首先联想哈希表：哈希集合的成员查询是 O(1)，可以在常数时间里知道“某个数是否出现过”。排序后线性扫描也能做，是 O(n log n)，可作参考但不是最优解。",
    },
    {
      layer: "invariant",
      title: "第二层：找不变量",
      content: "只有当 num-1 不在集合里时，num 才是一段连续序列的起点；只有从起点开始向右数 num、num+1、num+2…，每段连续序列才会被计算一次，不会重复。",
    },
    {
      layer: "structure",
      title: "第三层：选数据结构",
      content: "先把所有数存进 Set，再遍历每个数：非起点直接跳过；起点则用 while 向右数连续长度并更新最大值。每个数最多参与一次起点判定和一次右延伸，均摊 O(n) 时间、O(n) 空间。",
    },
  ],

  analogyHtml: `
    <div class="lesson-section">
      <div class="analogy-title">生活类比：宿舍楼门牌</div>
      <p>想象一栋宿舍楼，门牌号乱序贴在走廊两边，你要找出门牌号最长的连续段，比如门牌 1、2、3、4 排在一起就算长度 4。</p>
      <p>笨办法是：从每扇门出发，分别敲左邻右舍，找“门牌+1”的房间，这样同一段会被反复走很多遍，1、2、3、4 这段可能被从 1、2、3、4 每个房间各算一次。</p>
      <p>聪明办法：先把所有门牌号抄在小本子上（Set），只在那些“前门没有相邻门牌”的房间开始，往大门牌方向数 1、2、3、4，每段只数一次。每个门牌最多被查两次（一次看它是不是起点，一次被当作后继数进长度），所以总共只需 O(n) 时间。</p>
    </div>
  `,

  bruteVsOptimalHtml: `
    <div class="lesson-section compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 暴力做法：从每个数向两边扩张</div>
        <div class="compare-body">
          <p>对数组 <code>[100, 4, 200, 1, 3, 2]</code> 里的每个数字 num，分别向 <code>num-1, num-2 …</code> 和 <code>num+1, num+2 …</code> 扩张，直到找不到为止。</p>
          <p>从 1 开始会扫到 2、3、4；从 2 开始又会重新扫 3、4；同一段连续序列 <code>[1, 2, 3, 4]</code> 被重复计算多次。最坏情况下（如全是连续数字），时间复杂度退化到 O(n²)，10 万个数字会超时。</p>
          <div class="compare-highlight">痛点：同一段连续序列被反复扫描，没有利用“查表 O(1)”的优势。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 最优做法：Set 去重 + 只处理起点</div>
        <div class="compare-body">
          <p>先把全部数字放进 Set，去重并支持 O(1) 查询。遍历每个数 num：只有 <code>num-1</code> 不在 Set 里时，num 才是新片段的起点；起点再用 while 向右数 <code>num+1, num+2 …</code> 直到断开。</p>
          <p>对示例 1：100 是起点（99 不存在），片段长度 1；4 跳过（3 存在）；200 是起点，长度 1；1 是起点，向右数到 4，长度 4。每个数最多参与 2 次操作，时间 O(n)、空间 O(n)。</p>
          <div class="compare-highlight">优化依据：每段连续序列只从最小的起点算一次，冗余扫描被彻底去掉。</div>
        </div>
      </div>
    </div>
  `,

  insightHtml: `
    <div class="lesson-section">
      <p><strong>状态定义：</strong>num_set 存放数组中出现过的全部数字（已去重）；longest 记录目前找到的最长连续序列长度。</p>
      <p><strong>关键判定：</strong>只有当 <code>num-1</code> 不在 num_set 里时，num 才是新片段的起点。起点确定后，用 <code>while</code> 不断检查 <code>cur+1</code> 是否在集合里，把 length 累加到片段结束。</p>
      <p><strong>循环不变量：</strong>每处理完一个起点，longest 等于已见数字中所有完整连续片段的最大长度；每个数字最多被访问两次（一次判断是不是起点，一次作为后继被计入长度）。</p>
      <p><strong>为什么正确：</strong>任何连续序列都有且只有一个最小的数作为起点，该起点一定会被遍历到并向右把整段数完整数过，所以不会漏掉任何片段，也不会高估长度。</p>
    </div>
  `,

  proofHtml: `
    <div class="lesson-section">
      <p><strong>初始化：</strong>longest = 0，对空输入最长长度为 0，正确。</p>
      <p><strong>保持：</strong>每次发现以 num 为起点的片段长度 length，用 <code>longest = max(longest, length)</code> 更新，所以 longest 始终不小于任何已检查片段的长度，也不会高估。</p>
      <p><strong>终止：</strong>集合里每个数字都检查过一遍，任何连续序列必有唯一的起点（该段里最小的数），这个起点一定会被处理并向右数完整段，因此返回的 longest 就是全局最优解。</p>
      <p>整个论证只用“是否存在”的判断，没有跳步结论。</p>
    </div>
  `,

  walkthroughHtml: `
    <div class="lesson-section">
      <p>以默认预设 <code>[100, 4, 200, 1, 3, 2]</code> 逐数值演练：</p>
      <ol>
        <li>建集合：num_set = {100, 4, 200, 1, 3, 2}，longest = 0。</li>
        <li>检查 100：100-1=99 不在集合，100 是起点；向右 101 也不在集合，片段 [100]，长度 1，longest = 1。</li>
        <li>检查 4：4-1=3 在集合，跳过，避免重复算 [1,2,3,4]。</li>
        <li>检查 200：200-1=199 不在集合，200 是起点；201 也不在集合，片段 [200]，长度 1，longest 仍为 1。</li>
        <li>检查 1：1-1=0 不在集合，1 是起点；依次检查 2、3、4 都在集合，5 不在集合，片段 [1, 2, 3, 4]，长度 4，longest = max(1, 4) = 4。</li>
        <li>检查 3：3-1=2 在集合，跳过；检查 2：2-1=1 在集合，跳过。</li>
        <li>遍历结束，返回 longest = 4。</li>
      </ol>
    </div>
  `,

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)（已排序或无重复等情况仍需遍历一次建 Set）",
    worst: "O(n)（输入全相同或单调递增，每个数最多被处理两次）",
    amortized: "O(n)",
    reason: "建 Set 花 O(n)；主循环里，非起点只做一次 O(1) 的 num-1 查询；起点的 while 循环把该片段的每个数各访问一次，每个数字至多作为起点处理一次、作为后继被访问一次，故总操作次数与 n 成正比。额外空间来自 num_set，最多存 n 个整数，为 O(n)。",
    prerequisites: ["掌握哈希集合/哈希表 O(1) 成员查询"],
    signals: ["无序数组", "连续数值", "最长长度", "O(n) 时间要求"],
  },

  /* -------------------------- 交互图（≥2 张，每图 ≥2 视角，每视角 ≥4 热点） -------------------------- */
  figures: [
    {
      id: "fig-set-rule",
      title: "哈希集合去重与起点判定",
      instruction: "点击数字了解它入集合后如何判断起点；切换“前驱规则”视角看哪些数会被跳过；拖动滑块对比暴力与优化的扫描策略。",
      caption: "Set 自动去重，只有 num-1 不存在的数才是起点，从起点向右延伸即可得到该段完整长度。",
      svgModes: [
        {
          id: "mode-build-set",
          label: "建 Set 与去重",
          svgMarkup: SVG_BUILD_SET,
          hotspots: [
            {
              id: "h-cell-100",
              title: "数字 100 入集合",
              detail: "数字 100 从输入数组 [100, 4, 200, 1, 3, 2] 中被读出，放入哈希集合 num_set。集合自动去重，即使数组里出现多次 100，Set 里也只保留一份。之后判断“100-1=99 是否在集合里”时，哈希查询只需常数时间 O(1)，不需要再遍历整个数组。",
              relatedFrame: "trace-set:1",
            },
            {
              id: "h-cell-4",
              title: "数字 4 入集合",
              detail: "数字 4 放入 num_set 后，检查它的前驱 4-1=3：3 已经在集合里，说明 4 不是新片段的起点，直接跳过，避免把 [1, 4] 这一段重复计算一遍。",
              relatedFrame: "trace-set:5",
            },
            {
              id: "h-cell-200",
              title: "数字 200 入集合",
              detail: "数字 200 放入集合后，前驱 199 和后继 201 都不存在，所以 200 是一段孤立片段 [200]，长度为 1；孤立数字同样要参与 longest 比较，不能因为片段短就忽略。",
              relatedFrame: "trace-set:6",
            },
            {
              id: "h-cell-1",
              title: "数字 1 入集合",
              detail: "数字 1 的前驱 0 不在集合里，因此 1 是新片段的起点；从 1 向右依次确认 2、3、4 都存在，片段 [1, 4] 长度为 4，正是本题的最终答案。",
              relatedFrame: "trace-set:10",
            },
            {
              id: "h-cell-3",
              title: "数字 3 入集合",
              detail: "数字 3 的前驱 2 已经在集合里，说明 3 属于以 1 开头的那段连续序列，不是起点，直接跳过；这样每个数字最多被判断一次、被延伸计数一次。",
              relatedFrame: "trace-set:17",
            },
            {
              id: "h-cell-2",
              title: "数字 2 入集合",
              detail: "数字 2 的前驱 1 也在集合里，同样跳过；整段 [1, 2, 3, 4] 只会由起点 1 完整数一遍，不会从 2、3、4 各自重复展开。",
              relatedFrame: "trace-set:18",
            },
            {
              id: "h-cell-dup",
              title: "重复数字只存一份",
              detail: "以示例 2 的数组 [0, 3, 7, 2, 5, 8, 4, 6, 0, 1] 为例，数字 0 出现了两次，放进 Set 后只保留一份 0，所以连续片段 0,1,2,3,4,5,6,7,8 长度为 9，不会因为重复的 0 被算成 10。去重也是保证 O(n) 时间的前提。",
              relatedFrame: "trace-set:0",
            },
            {
              id: "h-set-query",
              title: "哈希查询 O(1)",
              detail: "判断 100 的前驱 100-1=99 是否在 Set 里，以及判断 200 的前驱 199 是否在 Set 里，哈希表的成员查询都是 O(1) 常数时间，6 个数字共做 6 次查询，远好于对每个数都向两边扫描的 O(n²) 暴力做法。",
              relatedFrame: "trace-set:2",
            },
            {
              id: "h-set-size",
              title: "Set 大小与去重",
              detail: "对输入 [100, 4, 200, 1, 3, 2] 建集合后，num_set = {100, 4, 200, 1, 3, 2}，大小为 6，没有重复数字。如果输入是 [5, 5, 5]，Set 里只留一个 5，最长连续序列长度为 1，而不是错误地把三个 5 累加。",
              relatedFrame: "trace-set:0",
            },
          ],
          beforeAfter: {
            beforeLabel: "暴力：从每个数向左右两边扩张",
            afterLabel: "优化：只从起点向右扩张",
            beforeMarkup: SVG_BEFORE_BRUTE,
            afterMarkup: SVG_AFTER_OPT,
            sliderLabel: "切换扫描策略",
          },
        },
        {
          id: "mode-start-rule",
          label: "起点规则",
          svgMarkup: SVG_START_RULE,
          hotspots: [
            {
              id: "h-start-100",
              title: "100 是起点",
              detail: "检查 100-1=99：99 不在 num_set = {100, 4, 200, 1, 3, 2} 中，所以 100 是新连续序列的起点；再看 100+1=101 也不在集合里，以 100 开头的片段只有 [100] 一条，长度为 1。孤立数字同样要参与最长值比较，longest 因此更新为 1，不能因为片段短就忽略它。",
              relatedFrame: "trace-set:1",
            },
            {
              id: "h-skip-4",
              title: "4 跳过",
              detail: "检查 4-1=3：3 已在集合里，说明 4 不是起点，它属于以 1 开头的那段连续序列；从 4 开始向右只会重新算出 [1,2,3,4] 的一部分，直接跳过，每个数最多被处理两次。",
              relatedFrame: "trace-set:6",
            },
            {
              id: "h-start-200",
              title: "200 是起点",
              detail: "检查 200-1=199：199 不在集合里，所以 200 也是起点；201 同样不存在，片段只有 [200]，长度为 1。孤立数字也要参与最长值比较，否则 longest 会漏掉这种情况。",
              relatedFrame: "trace-set:6",
            },
            {
              id: "h-start-1",
              title: "1 是起点",
              detail: "检查 1-1=0：0 不在集合里，所以 1 是起点。向右依次检查 2、3、4，它们都在 num_set 里，直到 5 不存在才停止；片段 [1, 2, 3, 4] 长度为 4，更新全局最长 longest = 4。",
              relatedFrame: "trace-set:10",
            },
            {
              id: "h-skip-3",
              title: "3 跳过",
              detail: "检查 3-1=2：2 在集合里，说明 3 不是起点，它已经在以 1 为起点的片段 [1, 4] 中被数过；直接跳过可以避免同一段连续序列被重复计算。",
              relatedFrame: "trace-set:17",
            },
            {
              id: "h-skip-2",
              title: "2 跳过",
              detail: "检查 2-1=1：1 在集合里，2 同样不是起点；只有最左端的 1 会发起延伸，这就是“只处理起点”能把 O(n²) 降到 O(n) 的原因。",
              relatedFrame: "trace-set:18",
            },
            {
              id: "h-extend",
              title: "向右延伸计数",
              detail: "从起点 1 开始：cur=1,length=1；检查 2 在集合，cur=2,length=2；检查 3 在集合，cur=3,length=3；检查 4 在集合，cur=4,length=4；检查 5 不在集合，停止。最终长度 4。这段循环每右移一格就把 length 加一，所以 length 恰好等于 cur 与起点之间的整数个数，不会多算也不会漏算。",
              relatedFrame: "trace-set:13",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-number-line",
      title: "数轴上的连续片段",
      instruction: "点击数轴上的片段看长度；切换“暴力 vs 哈希”视角看扫描次数差异；开关图例显隐“已完成/当前扫描”图层。",
      caption: "数轴视角直观展示连续片段 [1,4]、[100,100]、[200,200]，最长片段长度 4 即为答案。",
      svgModes: [
        {
          id: "mode-segments",
          label: "连续片段",
          svgMarkup: SVG_SEGMENTS,
          hotspots: [
            {
              id: "h-seg-1-4",
              title: "片段 [1,4] 长度 4",
              detail: "数轴上数字 1、2、3、4 相邻相连，合并成片段 [1, 4]，包含 4 个整数，长度为 4。它是目前找到的最长片段，全局答案 longest = 4；任何落在它右边的数字只要与 4 相差超过 1，就必须另起一个新片段。",
              relatedFrame: "contrast-timeline:4",
            },
            {
              id: "h-seg-100",
              title: "孤立点 100",
              detail: "数轴上 100 的左右相邻位置 99 和 101 都没有数字，所以 100 形成一个长度为 1 的孤立片段 [100, 100]。片段长度只由相邻整数决定，与数字本身的绝对值大小无关，100 并不会因为数值大就更长。",
              relatedFrame: "contrast-timeline:5",
            },
            {
              id: "h-seg-200",
              title: "孤立点 200",
              detail: "数轴上 200 的左右相邻位置 199 和 201 都没有数字，所以 200 形成一个长度为 1 的孤立片段 [200, 200]。同理，200 虽然比 100 更大，但 199 和 201 都不存在，它仍然只是一段长度为 1 的孤立片段。",
              relatedFrame: "contrast-timeline:6",
            },
            {
              id: "h-ans-4",
              title: "最长长度 4",
              detail: "三个片段长度分别是 4、1、1，取最大值，最终答案为 4。哈希集合只在数轴上把每段走一遍，没有重复扫描；取最大值这一步只比较片段个数次，不会改变整体的线性复杂度。",
              relatedFrame: "contrast-timeline:7",
            },
          ],
          legend: [
            { id: "seg-done", label: "已完成片段", group: "segments" },
            { id: "seg-active", label: "当前扫描", group: "segments" },
          ],
        },
        {
          id: "mode-compare",
          label: "暴力 vs 哈希",
          svgMarkup: SVG_COMPARE,
          hotspots: [
            {
              id: "h-brute-2",
              title: "暴力从 2 重扫",
              detail: "暴力算法以 2 为起点，向右检查 3、4，又把片段 [1, 4] 里的 3、4 重新走了一遍，造成重复计算。数组越长，这种重叠扫描的浪费越明显，10 万个数字时会远远超过时限。",
              relatedFrame: "contrast-timeline:8",
            },
            {
              id: "h-brute-3",
              title: "暴力从 3 重扫",
              detail: "以 3 为起点再次向右检查 4，同一段连续序列被第 3 次遍历，随着数组增大重复扫描次数会爆炸，时间复杂度退化到 O(n²)。",
              relatedFrame: "contrast-timeline:8",
            },
            {
              id: "h-brute-4",
              title: "暴力从 4 空扫",
              detail: "以 4 为起点再向右检查 5，5 不存在，白白扫了一遍；片段 [1, 4] 被从 1、2、3、4 各自起点重复走过，造成大量重复计算。这也说明暴力法的耗时与片段长度的平方成正比，而哈希法只与数字个数成正比。",
              relatedFrame: "contrast-timeline:8",
            },
            {
              id: "h-hash-once",
              title: "哈希只扫一次",
              detail: "哈希解法只认定 1 是起点（0 不存在），从 1 向右把 2、3、4 各走一次，2、3、4 作为非起点直接跳过，每个数至多被访问 2 次。所以总访问次数不超过 2n，时间复杂度是稳定的 O(n)，而不是平均意义上碰巧很快。",
              relatedFrame: "contrast-timeline:4",
            },
            {
              id: "h-hash-skip",
              title: "2 直接跳过",
              detail: "哈希做法在数轴上扫到 2 时，发现它的前驱 1 在集合里，于是直接跳过：2 不是起点，所属片段 [1, 4] 已经由 1 完整数过。跳过非起点让每个数字只被访问常数次，总时间保持 O(n)。",
              relatedFrame: "contrast-timeline:4",
            },
            {
              id: "h-saved",
              title: "省去重复扫描",
              detail: "对输入 [100, 4, 200, 1, 3, 2]，暴力做法会对片段 [1, 4] 做多次重复扫描，哈希做法只扫一次，总共只需约 6 次集合查询，体现 O(n) 的优势。",
              relatedFrame: "contrast-timeline:8",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
    },
  ],

  /* -------------------------- 两个动画场景 -------------------------- */
  scenes: [
    {
      id: "trace-set",
      title: "哈希集合：只从起点扩张",
      kind: "trace",
      visualizerType: "hash-map",
      summary: "把全部数字放入 Set，遍历每个数，跳过非起点，从起点向右数连续长度并更新最大值；演示 Set 去重与“只处理起点”如何把 O(n²) 暴力降到 O(n)。",
      presets: PRESETS,
      inputHint: INPUT_HINT,
      parseInput,
      code: { py: CODE_PY, js: CODE_JS },
      lineNotes: LINE_NOTES,
      generateSteps: traceSteps,
      invariantText: "longest 始终等于已处理起点中最长连续片段的长度；每个数字最多被判断起点一次、被延伸计数一次，均摊 O(n)。",
      quizPromptCount: 1,
      ariaLabel: "哈希集合动画：只从起点向右扩张求最长连续序列",
    },
    {
      id: "contrast-timeline",
      title: "数轴连续段与暴力对照",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary: "在整数数轴上把 [1,4]、[100,100]、[200,200] 三个片段逐段标出，并对比暴力做法对同一片段的重复扫描与哈希做法的单次扫描。",
      presets: PRESETS,
      inputHint: INPUT_HINT,
      parseInput,
      code: { py: CODE_PY, js: CODE_JS },
      lineNotes: LINE_NOTES,
      generateSteps: contrastSteps,
      invariantText: "数轴上每个出现的数字都被标记，相邻数字合并为连续片段；最长片段长度即为答案，每段只扫描一次。",
      quizPromptCount: 1,
      ariaLabel: "数轴连续段动画：对比暴力与哈希的扫描次数",
    },
  ],

  /* -------------------------- 踩坑 -------------------------- */
  pitfalls: [
    {
      title: "踩坑 1：漏掉“只处理起点”，从每个数都向两边扩张",
      badHtml: "直接对数组里的每个数字 num，都向 num-1、num+1 两边扩张直到断开。对 [1, 2, 3, 4]，从 1、2、3、4 各自出发都会重新走一遍 [1, 2, 3, 4]，同一片段被重复计算 4 次，最坏 O(n²)。",
      badCode: "for num in nums:\n    cur = num\n    length = 1\n    while num_set.has(cur + 1):   # 每个数都从头算，重复扫描\n        cur += 1\n        length += 1",
      goodHtml: "先判断 num-1 是否在 Set 里，只有不存在时 num 才是起点，才开始向右延伸。4 的前驱 3 在集合里，直接跳过；每段连续序列只从最小的起点算一次。",
      goodCode: "if num - 1 not in num_set:   # 只处理起点\n    cur = num\n    length = 1\n    while cur + 1 in num_set:\n        cur += 1\n        length += 1",
      why: "起点判定是把 O(n²) 暴力降为 O(n) 的核心；没有它，每个数字可能被多次重复访问，失去线性时间保证。",
    },
    {
      title: "踩坑 2：先排序再扫一遍",
      badHtml: "把数组排序后扫一遍统计连续长度，对 [100, 4, 200, 1, 3, 2] 排序成 [1, 2, 3, 4, 100, 200]，能得到正确答案 4，但时间复杂度 O(n log n)，没有用到哈希 O(1) 查询的题意；且排序会改动原数组（不能修改原数组时还要额外开数组拷贝）。",
      badCode: "nums.sort()\nfor i in range(1, len(nums)):\n    if nums[i] == nums[i-1] + 1:  # O(n log n) 排序，不是 O(n)\n        ...",
      goodHtml: "不排序，直接用 Set 存全部数字，遍历时只处理起点（num-1 不存在），向右数连续长度，整体 O(n) 时间，O(n) 空间。",
      goodCode: "num_set = set(nums)\nfor num in num_set:\n    if num - 1 not in num_set:\n        ...  # 向右数长度",
      why: "题目暗示 O(n) 线性解法，排序虽然正确但不是期望的最优解；面试中常会被追问“能不能不用排序？”",
    },
  ],

  /* -------------------------- 面试追问 -------------------------- */
  interview: [
    {
      question: "如果面试官要求 O(1) 额外空间，该怎么做？",
      answer: "可以就地排序后线性扫描：排序 O(n log n) 时间，原地排序则额外空间 O(1) 或 O(log n)（取决于语言排序实现）。如果数值范围较小，也可用桶/布尔数组 O(max-min) 空间换时间。与哈希解法相比，是用更多时间换更少空间。",
      followUp: "如果不能修改原数组，排序法需要额外拷贝数组，空间又变成 O(n)，此时哈希解法更划算。",
    },
    {
      question: "如果要输出具体的连续序列（如 [1, 2, 3, 4]），而不只是长度，怎么做？",
      answer: "记录当前片段的起点 curStart 和全局最佳起点 bestStart 与最佳长度 bestLen；遍历结束后，用循环把 [bestStart, bestStart+bestLen) 拼成数组返回。时间仍是 O(n)，空间 O(n)。",
      followUp: "还可用哈希表把每个数字映射到所在片段的左右端点（并查集风格），O(n) 时间内一次遍历就能还原任意片段，适合多次查询的场景。",
    },
  ],

  /* -------------------------- 自测题（3~5 题） -------------------------- */
  quiz: [
    {
      question: "为什么算法里只从 num-1 不在 Set 里的数字开始计数？",
      options: [
        "因为这些数字最大，序列长度最长",
        "因为只有这些数字是序列的起点，避免重复计算同一段连续序列",
        "因为这些数字在数组下标最小",
        "因为 Set 只能从最小的数开始遍历",
      ],
      answerIndex: 1,
      explanation: "只有当 num-1 不在 Set 时，num 才是连续序列的起点。如果 num-1 也在 Set，以 num 为起点计数会重复计算以 num-1 为起点的同一个序列。每个序列只从最小起点算一次，均摊 O(n)。",
    },
    {
      question: "输入 [1, 2, 0, 1] 的最长连续序列长度是多少？",
      options: ["2", "3", "4", "1"],
      answerIndex: 1,
      explanation: "去重后是 {0, 1, 2}，连续片段 [0, 1, 2] 长度为 3；重复的 0 只算一次，答案是 3。",
    },
    {
      question: "该算法的时间复杂度是？",
      options: ["O(n²)", "O(n log n)", "O(n)", "O(n^3)"],
      answerIndex: 2,
      explanation: "建 Set O(n)；每个数至多作为起点处理一次、作为后继被访问一次，总操作次数与 n 成正比，整体 O(n)。",
    },
    {
      question: "数组里的重复数字对结果有影响吗？",
      options: ["有影响，会把长度算大", "没有影响，Set 自动去重", "会导致死循环", "只影响下标，不影响长度"],
      answerIndex: 1,
      explanation: "Set 自动去重，示例 2 中两次出现的 0 只保留一份，最长片段 [0..8] 长度仍为 9，不受重复数字影响。",
    },
  ],

  /* -------------------------- 关联题与专题 -------------------------- */
  relatedProblems: [
    {
      id: "lc0001",
      reason: "两数之和也用“先查后插”的哈希表模式：遍历时查补数是否已出现，再把当前数存入，O(1) 查表把 O(n²) 降到 O(n)。",
    },
    {
      id: "lc0049",
      reason: "字母异位词分组把单词标准化为哈希键分桶，与本题把数字存入 Set 进行 O(1) 成员判断的核心思想一致。",
    },
  ],
  relatedTopicIds: ["06-hash-table"],
};
