/* ==========================================================================
   lc0347.js — LeetCode Hot 100 内容模块（前 K 个高频元素）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function fail(message) {
  return { ok: false, error: message };
}

function parseLc0347Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return fail("请输入“逗号分隔的整数 | k”，例如：1,1,1,2,2,3 | 2");
    }
    if (s.length > 200) {
      return fail("输入过长：数组最多 30 个整数，k 只写一个正整数。");
    }
    const parts = s.split("|");
    if (parts.length !== 2) {
      return fail("格式错误：请用 “|” 分隔数组与 k，例如：1,1,1,2,2,3 | 2");
    }
    const arrStr = parts[0].trim();
    const kStr = parts[1].trim();
    if (!arrStr) return fail("数组部分为空，请至少输入 1 个整数。");
    if (!/^\d+$/.test(kStr)) return fail(`k "${kStr}" 无效，请输入正整数。`);
    const k = Number(kStr);
    const chunks = arrStr.split(/[,，\s]+/).filter((p) => p !== "");
    if (chunks.length < 1) return fail("数组至少需要 1 个整数。");
    if (chunks.length > 30) return fail("数组最多 30 个整数，请缩短输入。");
    for (const p of chunks) {
      if (!/^-?\d+$/.test(p)) return fail(`整数 "${p}" 无效，请只输入整数。`);
    }
    const nums = chunks.map(Number);
    const distinct = new Set(nums).size;
    if (k < 1 || k > distinct) {
      return fail(`k=${k} 越界：必须满足 1 ≤ k ≤ 不同元素个数 ${distinct}。`);
    }
    return { ok: true, data: { nums, k } };
  } catch (e) {
    return fail("输入格式有误，请按 “数组 | k” 的形式书写。");
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

function freqBuckets(freq, order, hotKey, opts) {
  const o = opts || {};
  return {
    type: "hash-map",
    buckets: order.map((key) => ({
      key: String(key),
      state: key === hotKey ? "active" : "idle",
      items: [
        {
          key: String(key),
          value: freq[key],
          state: key === hotKey ? "active" : "done",
        },
      ],
    })),
    hotKey: hotKey === null || hotKey === undefined ? undefined : String(hotKey),
    sidePanel: [
      { label: "已统计", value: String(order.length), state: "done" },
      { label: "当前元素", value: hotKey === null || hotKey === undefined ? "–" : String(hotKey), state: "active" },
      { label: "最大频率", value: String(o.maxFreq || 0), state: "idle" },
    ],
    capacity: o.capacity || 8,
  };
}

function heapHybridVisual(countEntries, heap, hotKey, operation) {
  const mapItems = countEntries.map((entry) => ({
    id: `m${entry.key}`,
    label: `${entry.key} → ${entry.count}`,
    value: entry.count,
    state: entry.key === hotKey ? "active" : "idle",
  }));
  const heapItems = heap.map((item, idx) => ({
    id: `h${item.key}`,
    label: `${item.key}(f=${item.count})`,
    value: item.count,
    state: idx === 0 ? "swap" : item.key === hotKey ? "active" : "done",
  }));
  return {
    type: "hybrid-structure",
    operation,
    panels: [
      { id: "map", title: "频率表", kind: "grid", items: mapItems, badge: `${mapItems.length} 个不同值` },
      { id: "heap", title: "大小为 k 的小顶堆", kind: "list", items: heapItems, badge: `size=${heap.length}` },
      {
        id: "ops",
        title: "操作日志",
        kind: "log",
        items: operation
          ? [{ id: "op0", label: operation, value: operation, state: "swap" }]
          : [{ id: "op0", label: "等待操作", value: "–", state: "idle" }],
      },
    ],
    links: heap.map((item) => ({
      fromPanel: "map",
      fromId: `m${item.key}`,
      toPanel: "heap",
      toId: `h${item.key}`,
      label: `f=${item.count}`,
      state: item.key === hotKey ? "active" : "idle",
    })),
  };
}

/* ------------------------------ 主解法 trace：计数 + 桶排序 ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const k = data.k;
  const n = nums.length;
  const steps = [];
  const freq = {};
  const order = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };
  const maxFreq = () => order.reduce((m, key) => Math.max(m, freq[key]), 0);

  push({
    title: "初始化：频率表为空",
    description: `数组 [${nums.join(", ")}]，k = ${k}。先用哈希表统计每个整数出现次数，freq 初始为空，已统计的不同元素 0 个。`,
    codeLines: { py: [4], js: [2] },
    variables: [
      { name: "nums", value: `[${nums.join(", ")}]`, changed: true },
      { name: "k", value: String(k), changed: true },
      { name: "不同元素", value: "0", changed: true },
    ],
    visual: freqBuckets(freq, order, null, { capacity: 8 }),
    invariant: "不变量：freq 中保存的是已扫描前缀里每个值的准确出现次数。",
  });

  for (let idx = 0; idx < n; idx += 1) {
    const x = nums[idx];
    push({
      title: `读入 nums[${idx}] = ${x}`,
      description: `扫描第 ${idx + 1} 个元素 ${x}：先查它是否已经在频率表中，再决定是新建计数还是加一。`,
      codeLines: { py: [5], js: [3] },
      variables: [
        { name: "idx", value: String(idx), changed: true },
        { name: "x", value: String(x), changed: true },
      ],
      visual: freqBuckets(freq, order, x, { maxFreq: maxFreq(), capacity: 8 }),
    });

    if (freq[x] === undefined) {
      freq[x] = 0;
      order.push(x);
    }
    freq[x] += 1;
    push({
      title: `freq[${x}] 更新为 ${freq[x]}`,
      description: `元素 ${x} 第 ${freq[x]} 次出现，freq[${x}] = ${freq[x]}；当前不同元素 ${order.length} 个，最大频率 ${maxFreq()}。`,
      codeLines: { py: [4, 5], js: [3] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: `freq[${x}]`, value: String(freq[x]), changed: true },
        { name: "不同元素", value: String(order.length), changed: true },
      ],
      visual: freqBuckets(freq, order, x, { maxFreq: maxFreq(), capacity: 8 }),
    });
  }

  push({
    title: `统计完成：${order.length} 个不同元素`,
    description: `频率表最终为 { ${order.map((key) => `${key}: ${freq[key]}`).join(", ")} }；出现次数最多的是 ${maxFreq()} 次，因此准备 ${n + 1} 个桶，下标就是频率。`,
    codeLines: { py: [5], js: [4] },
    variables: [
      { name: "桶数量", value: String(n + 1), changed: true },
      { name: "最大频率", value: String(maxFreq()), changed: true },
    ],
    visual: freqBuckets(freq, order, null, { maxFreq: maxFreq(), capacity: 8 }),
  });

  const buckets = Array.from({ length: n + 1 }, () => []);
  for (const key of order) {
    buckets[freq[key]].push(key);
    push({
      title: `把 ${key} 放进桶 ${freq[key]}`,
      description: `元素 ${key} 出现 ${freq[key]} 次，放进下标为 ${freq[key]} 的桶；桶数组按频率分组，避免对所有元素排序。`,
      codeLines: { py: [7], js: [5] },
      variables: [
        { name: "key", value: String(key), changed: true },
        { name: "桶下标", value: String(freq[key]), changed: true },
        { name: "桶内容", value: `[${buckets[freq[key]].join(", ")}]`, changed: true },
      ],
      visual: freqBuckets(freq, order, key, { maxFreq: maxFreq(), capacity: 8 }),
    });
  }

  const result = [];
  let done = false;
  for (let c = n; c >= 1 && !done; c -= 1) {
    if (buckets[c].length === 0) continue;
    push({
      title: `扫描桶 ${c}`,
      description: `从高到低检查频率桶，桶 ${c} 中有 [${buckets[c].join(", ")}]，它们出现 ${c} 次，是当前频率最高的一批。`,
      codeLines: { py: [9], js: [7] },
      variables: [
        { name: "频率", value: String(c), changed: true },
        { name: "桶内容", value: `[${buckets[c].join(", ")}]`, changed: true },
        { name: "result", value: `[${result.join(", ")}]`, changed: false },
      ],
      visual: freqBuckets(freq, order, null, { maxFreq: maxFreq(), capacity: 8 }),
    });
    for (const x of buckets[c]) {
      result.push(x);
      push({
        title: `取出 ${x}，result 长度 ${result.length}`,
        description: `把 ${x} 加入答案，result = [${result.join(", ")}]；需要 k = ${k} 个，${result.length === k ? "已取满，立即返回" : `还差 ${k - result.length} 个`}。`,
        codeLines: { py: [10, 11, 12, 13], js: [8, 9, 10] },
        variables: [
          { name: "x", value: String(x), changed: true },
          { name: "result", value: `[${result.join(", ")}]`, changed: true },
          { name: "已取", value: String(result.length), changed: true },
        ],
        visual: freqBuckets(freq, order, x, { maxFreq: maxFreq(), capacity: 8 }),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `为什么从最高的桶开始取，就能保证前 ${k} 个是最高频的？`,
              options: ["桶下标就是频率，从高到低遍历天然按频率降序", "因为桶里元素本来就是升序", "因为 k 决定了桶下标"],
              answerIndex: 0,
              explanation: `桶下标等于出现次数，遍历顺序从 ${n} 递减到 1，所以先取到的元素频率一定不低于后面桶里的元素。`,
            },
      });
      quizPlaced = true;
      if (result.length === k) {
        done = true;
        break;
      }
    }
  }

  push({
    title: `完成：答案 [${result.join(", ")}]`,
    description: `共取到 ${result.length} 个元素，答案 [${result.join(", ")}]；计数 O(n)，建桶 O(n)，收集不超过 O(n)，总时间 O(n)，空间 O(n)。`,
    codeLines: { py: [14], js: [13] },
    variables: [
      { name: "result", value: `[${result.join(", ")}]`, changed: true },
      { name: "时间复杂度", value: "O(n)", changed: true },
    ],
    visual: freqBuckets(freq, order, null, { maxFreq: maxFreq(), capacity: 8 }),
  });

  push({
    title: "不变量回顾",
    description: `每轮收集时，result 中的元素频率都大于等于尚未扫描桶中的所有元素；因此取满 ${k} 个时，它们必然是频率最高的 ${k} 个，桶排序不需要比较元素大小。`,
    codeLines: { py: [9], js: [7] },
    variables: [
      { name: "不变量", value: "按频率降序", changed: false },
      { name: "比较次数", value: "0 次排序", changed: false },
    ],
    visual: freqBuckets(freq, order, null, { maxFreq: maxFreq(), capacity: 8 }),
    invariant: "不变量：桶下标即频率，从高到低收集保证答案有序。",
  });

  return steps;
}

/* ------------------------------ 对照：大小为 K 的频率小顶堆 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums;
  const k = data.k;
  const steps = [];
  const count = {};
  const order = [];
  const heap = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };
  const entries = () => order.map((key) => ({ key, count: count[key] }));

  push({
    title: "初始化：先统计频率",
    description: `堆方案同样先计数，再用一个按频率比较的小顶堆保留前 ${k} 个。目前频率表为空、堆为空。`,
    codeLines: { py: [3, 4], js: [1, 2] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "heap", value: "[]", changed: true },
    ],
    visual: heapHybridVisual([], [], null, "初始化"),
  });

  for (let idx = 0; idx < nums.length; idx += 1) {
    const x = nums[idx];
    if (count[x] === undefined) {
      count[x] = 0;
      order.push(x);
    }
    count[x] += 1;
    push({
      title: `统计 ${x}：freq = ${count[x]}`,
      description: `第 ${idx + 1} 个元素是 ${x}，它的频率更新为 ${count[x]}；不同元素共 ${order.length} 个。`,
      codeLines: { py: [5, 6], js: [3] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: `freq[${x}]`, value: String(count[x]), changed: true },
      ],
      visual: heapHybridVisual(entries(), heap, x, `统计 ${x}`),
    });
  }

  for (const entry of entries()) {
    heap.push({ key: entry.key, count: entry.count });
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1].count > heap[i].count) {
      const p = (i - 1) >> 1;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
    push({
      title: `${entry.key} 入堆（f=${entry.count}）`,
      description: `把 ${entry.key}（频率 ${entry.count}）加入小顶堆并上浮；堆中现在是 ${heap.map((it) => `${it.key}:${it.count}`).join(", ")}，堆顶频率 ${heap[0].count}。`,
      codeLines: { py: [8, 9], js: [33, 34] },
      variables: [
        { name: "入堆", value: `${entry.key}(f=${entry.count})`, changed: true },
        { name: "堆大小", value: String(heap.length), changed: true },
        { name: "堆顶", value: `${heap[0].key}(f=${heap[0].count})`, changed: true },
      ],
      visual: heapHybridVisual(entries(), heap, entry.key, `${entry.key} 入堆`),
    });

    if (heap.length > k) {
      const removed = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let d = 0;
        while (true) {
          const l = 2 * d + 1;
          const r = l + 1;
          let m = d;
          if (l < heap.length && heap[l].count < heap[m].count) m = l;
          if (r < heap.length && heap[r].count < heap[m].count) m = r;
          if (m === d) break;
          const tmp = heap[d];
          heap[d] = heap[m];
          heap[m] = tmp;
          d = m;
        }
      }
      push({
        title: `堆大小 ${heap.length + 1} > k，淘汰 ${removed.key}`,
        description: `堆里超过 ${k} 个，堆顶 ${removed.key}（频率 ${removed.count}）是当前最小的，也就是第 ${k + 1} 高频，弹出它；末尾元素补位后下沉恢复堆序。`,
        codeLines: { py: [10, 11], js: [35] },
        variables: [
          { name: "淘汰", value: `${removed.key}(f=${removed.count})`, changed: true },
          { name: "堆大小", value: String(heap.length), changed: true },
        ],
        visual: heapHybridVisual(entries(), heap, removed.key, `淘汰 ${removed.key}`),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `为什么淘汰的是堆顶 ${removed.key}？`,
              options: ["它是堆中频率最小的，正好是第 k+1 高频", "它是最后入堆的", "它的值最小"],
              answerIndex: 0,
              explanation: `按频率建小顶堆，堆顶就是 k+1 个候选里频率最低的；保留 k 个就必须淘汰它。`,
            },
      });
      quizPlaced = true;
    }
  }

  push({
    title: `完成：堆中即前 ${k} 高频`,
    description: `堆中剩下 ${heap.map((it) => `${it.key}(${it.count})`).join(", ")}；顺序不重要，集合就是频率最高的 ${k} 个。时间 O(n log k)，空间 O(n)。`,
    codeLines: { py: [12], js: [37] },
    variables: [
      { name: "结果集合", value: `[${heap.map((it) => it.key).join(", ")}]`, changed: true },
      { name: "时间复杂度", value: "O(n log k)", changed: true },
    ],
    visual: heapHybridVisual(entries(), heap, null, "完成"),
  });

  return steps;
}

/* ------------------------------ 代码 ------------------------------ */

const PY_TRACE = [
  "from collections import Counter",
  "",
  "def top_k_frequent(nums, k):",
  "    count = Counter(nums)          # 1. 统计频率",
  "    buckets = [[] for _ in range(len(nums) + 1)]",
  "    for x, c in count.items():",
  "        buckets[c].append(x)       # 2. 按频率入桶",
  "    result = []",
  "    for c in range(len(buckets) - 1, 0, -1):",
  "        for x in buckets[c]:",
  "            result.append(x)       # 3. 从高频往低频取",
  "            if len(result) == k:",
  "                return result",
  "    return result",
].join("\n");

const JS_TRACE = [
  "function topKFrequent(nums, k) {",
  "  const count = new Map(); // 1. 统计频率",
  "  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);",
  "  const buckets = Array.from({ length: nums.length + 1 }, () => []);",
  "  for (const [x, c] of count) buckets[c].push(x); // 2. 按频率入桶",
  "  const result = [];",
  "  for (let c = buckets.length - 1; c >= 1; c -= 1) {",
  "    for (const x of buckets[c]) {",
  "      result.push(x); // 3. 从高频往低频取",
  "      if (result.length === k) return result;",
  "    }",
  "  }",
  "  return result;",
  "}",
].join("\n");

const PY_CONTRAST = [
  "import heapq",
  "",
  "def top_k_heap(nums, k):",
  "    count = {}",
  "    for x in nums:",
  "        count[x] = count.get(x, 0) + 1",
  "    heap = []  # (频率, 值)",
  "    for x, c in count.items():",
  "        heapq.heappush(heap, (c, x))",
  "        if len(heap) > k:",
  "            heapq.heappop(heap)  # 淘汰频率最低的",
  "    return [x for _, x in heap]",
].join("\n");

const JS_CONTRAST = [
  "function topKHeap(nums, k) {",
  "  const count = new Map();",
  "  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);",
  "  const heap = []; // [频率, 值]，按频率小顶堆",
  "  const push = (item) => {",
  "    heap.push(item);",
  "    let i = heap.length - 1;",
  "    while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) {",
  "      const p = (i - 1) >> 1;",
  "      [heap[p], heap[i]] = [heap[i], heap[p]];",
  "      i = p;",
  "    }",
  "  };",
  "  const pop = () => {",
  "    const top = heap[0];",
  "    const last = heap.pop();",
  "    if (heap.length) {",
  "      heap[0] = last;",
  "      let i = 0;",
  "      while (true) {",
  "        const l = 2 * i + 1;",
  "        const r = l + 1;",
  "        let m = i;",
  "        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;",
  "        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;",
  "        if (m === i) break;",
  "        [heap[i], heap[m]] = [heap[m], heap[i]];",
  "        i = m;",
  "      }",
  "    }",
  "    return top;",
  "  };",
  "  for (const [x, c] of count) {",
  "    push([c, x]);",
  "    if (heap.length > k) pop();",
  "  }",
  "  return heap.map((item) => item[1]);",
  "}",
].join("\n");

const PROBLEM_DATA = {
  id: "lc0347",
  number: 347,
  order: 75,
  title: "前 K 个高频元素",
  difficulty: "中等",
  categoryId: "heap",
  estimatedTime: "30~50 分钟",
  signals: ["前 K 高频", "频率桶", "小顶堆淘汰", "哈希计数"],
  tags: ["堆", "哈希表", "桶排序"],
  relatedTopicIds: ["10-heap", "06-hash-table"],
  primaryVisualizer: "hash-map",
  secondaryVisualizers: ["hybrid-structure"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0347",
  hrefHot: "problem.html?id=lc0347",
  dataFile: "hot100/data/lc0347.js",
  oneLiner: "先哈希计数，再把频率当桶下标从高到低收集，或用大小为 k 的频率小顶堆。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给一个整数数组和一个整数 k，返回出现次数最多的 k 个元素。顺序不作要求，只要集合正确即可。题目保证答案唯一：不会出现第 k 名与第 k+1 名频率相同、难以取舍的情况。</p><p>例如 [1,1,1,2,2,3] 中 1 出现 3 次、2 出现 2 次、3 出现 1 次，k=2 时返回 [1,2]。核心是先统计频率，再按频率选出前 k 名。</p>",
    examples: [
      {
        input: "1,1,1,2,2,3 | 2",
        output: "[1,2]（顺序不限）",
        explanation: "频率分别为 1→3、2→2、3→1，前两名是 1 和 2。",
      },
      {
        input: "4,4,2,2,2 | 1",
        output: "[2]",
        explanation: "2 出现 3 次，4 出现 2 次，k=1 时取 2。",
      },
      {
        input: "1,2,3,4 | 4",
        output: "[1,2,3,4]（顺序不限）",
        explanation: "每个元素都只出现 1 次，k 等于不同元素个数，全部返回。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：计数与桶的数量都随之线性增长。",
      "1 ≤ k ≤ 不同元素的个数：k 合法保证一定能取满 k 个，不会出现空答案。",
      "元素为整数，可能重复也可能相同：必须按键统计次数，不能按位置。",
      "答案保证唯一：不会出现第 k 名与第 k+1 名频率相同的情况。",
    ],
    terms: [
      "频率：某个值在数组中出现的次数。",
      "频率桶：下标为频率、内部存放该频率元素的数组。",
      "门槛堆：大小为 k 的小顶堆，堆顶是当前第 k+1 高频。",
      "哈希计数：用 Map 或对象记录每个值的出现次数。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“出现次数最多的 k 个”先要计数，再按次数排序或分桶，这是哈希 + 堆/桶的组合信号。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>频率表始终准确；桶排序中桶下标就是频率；小顶堆中始终保存频率最高的至多 k 个元素，堆顶是其中最低的。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>哈希表计数后，频率范围只有 0~n，可以直接用桶数组 O(n)；也可以维护大小为 k 的堆 O(n log k)。</p>",
  ],

  analogyHtml:
    "<p>生活类比：统计全班同学最常去的小卖部。先在签到表上每个人每去一次就画一笔（哈希计数），再按“去过几次”把同学贴到对应的榜单格子里（频率桶），最后从最高那一列往下数，数够 k 个人就是答案。</p><ul><li>签到表 = 频率表。</li><li>榜单格子 = 频率桶。</li><li>从高往下数 = 收集前 k。</li></ul><p>配合第 1 张交互图“频率表与桶：先计数再分组”观察整个过程。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：排序全部元素</div><div class=\"compare-body\"><ul><li>先计数得到 d 个不同元素，再按频率整体排序，O(d log d)。</li><li>排序会调整所有元素的位置，而只需要前 k 名。</li><li>比较器还要处理频率相同的二级排序。</li></ul><div class=\"compare-highlight\">冗余来源：只需要前 k 名，却排了全部 d 个。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 桶排序 / 小顶堆</div><div class=\"compare-body\"><ul><li>桶排序：频率范围 0~n，O(n) 收集。</li><li>小顶堆：O(n log k)，适合 k 小或流式数据。</li><li>都避免了完整排序。</li></ul><div class=\"compare-highlight\">优化依据：频率是有限的整数，可以直接当下标。</div></div></div>",

  insightHtml:
    "<p>核心思想：频率是 0 到 n 之间的整数，天然可以当下标。把所有元素按频率放进桶后，从 n 到 1 扫描，先取到的元素频率一定更高，取满 k 个即可。</p><p>状态定义：freq[x] 是 x 的出现次数；buckets[c] 是恰好出现 c 次的元素列表。转移：统计每个 x 后 buckets[freq[x]].push(x)；收集时倒序遍历桶。堆方案的状态则是按频率比较的小顶堆，元素入堆后若超过 k 个就弹出堆顶。</p><p>公式：堆顶 = k+1 个候选里频率最小者 = 第 k+1 高频，因此保留 k 个后堆顶之外都是前 k。</p>",
  proofHtml:
    "<p>桶排序正确性：任意两个元素若频率 f1 &gt; f2，则 f1 所在桶的扫描顺序一定在 f2 之前，所以收集顺序按频率不增；取满 k 个时，不可能有更高频元素被漏掉。</p><p>堆正确性：归纳假设堆中是已处理元素里频率最高的至多 k 个，且堆顶是其中最低者。加入新元素后若超过 k，堆顶就是 k+1 个里最低的，淘汰它后剩下的仍是前 k；处理完毕，堆集合即答案。</p><p>两者的计数阶段都正确，区别只在选取阶段：桶 O(n)、堆 O(n log k)。</p>",

  walkthroughHtml:
    "<ol><li>[1,1,1,2,2,3]，k=2，freq={}。</li><li>读 1：freq[1]=1；再读 1：2；再读 1：3。</li><li>读 2：freq[2]=1；再读 2：2。</li><li>读 3：freq[3]=1；统计完成，不同元素 3 个。</li><li>建 7 个桶：桶 3 = [1]，桶 2 = [2]，桶 1 = [3]。</li><li>从桶 6 向下扫：桶 3 取出 1，result=[1]；桶 2 取出 2，result=[1,2]，已满 k=2，返回。</li></ol>",

  complexity: {
    time: "O(n)（桶排序）；O(n log k)（堆）",
    space: "O(n)（桶）；O(n + k)（堆）",
    best: "O(n)",
    worst: "O(n)（桶）；O(n log k)（堆）",
    amortized: "O(1) 每次计数/入桶",
    reason: "计数 O(n)，桶初始化 O(n)，收集 O(n)；堆方案每个不同元素入堆一次、每次 O(log k)。空间主要来自频率表与桶/堆。",
    prerequisites: ["哈希表", "桶排序", "二叉堆"],
    signals: ["前 K 高频", "频率桶", "小顶堆"],
  },

  figures: [
    {
      id: "fig-347-count-bucket",
      title: "频率表与桶：先计数再分组",
      instruction: "切换两个视角，点击热点查看频率更新与按频率入桶的过程。",
      caption: "以 [1,1,1,2,2,3]、k=2 为例：桶 3 放 1，桶 2 放 2，从高到低取满 2 个。",
      svgModes: [
        {
          id: "count-mode",
          label: "计数视角：哈希表",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希计数">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="map" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="76" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">freq = { 1: 3, 2: 2, 3: 1 }</text>
<text x="380" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">键是元素值，值是出现次数</text>
</g>
<g class="diagram-hotspot" data-hotspot="new-key" tabindex="0" role="button">
<rect x="40" y="136" width="330" height="82" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">首次出现：新建键</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">freq[x] = 0 再 +1</text>
<text x="205" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例如 3 第一次出现</text>
</g>
<g class="diagram-hotspot" data-hotspot="repeat-key" tabindex="0" role="button">
<rect x="390" y="136" width="330" height="82" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">再次出现：计数 +1</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">1 连续出现 3 次</text>
<text x="555" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">freq[1] 从 2 变 3</text>
</g>
<g class="diagram-hotspot" data-hotspot="max-freq" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">最大频率 = 3，决定桶数组长度 6+1 = 7</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">桶下标范围 0~6，实际使用 1~3</text>
<text x="380" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">频率一定是整数，才能直接当下标</text>
</g>
</svg>`,
          hotspots: [
            { id: "map", title: "频率表", detail: "处理完所有元素后 freq = {1:3, 2:2, 3:1}；哈希表让每次查询与更新都是均摊 O(1)。", relatedFrame: "trace" },
            { id: "new-key", title: "首次出现", detail: "元素第一次出现时表中还没有这个键，先建 freq[x]=0 再加一；例如 3 从未出现过，最终为 1。", relatedFrame: "trace" },
            { id: "repeat-key", title: "重复出现", detail: "1 第二次出现时 freq[1] 从 1 变 2，第三次变 3；计数只关心值，不关心位置。", relatedFrame: "trace" },
            { id: "max-freq", title: "最大频率", detail: "最大频率 3 说明桶下标最多用到 3；桶数组长度取 n+1=7 更省心，0 号桶留空不用。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "bucket-mode",
          label: "桶视角：按频率分组",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="频率桶">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="bucket-3" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="66" text-anchor="middle" font-size="13" fill="var(--text-primary)">桶 3：[1]  ← 先取</text>
<text x="380" y="88" text-anchor="middle" font-size="11" fill="var(--text-secondary)">出现 3 次的元素，频率最高</text>
</g>
<g class="diagram-hotspot" data-hotspot="bucket-2" tabindex="0" role="button">
<rect x="40" y="118" width="680" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="144" text-anchor="middle" font-size="13" fill="var(--text-primary)">桶 2：[2]  ← 取满 k=2</text>
<text x="380" y="166" text-anchor="middle" font-size="11" fill="var(--text-secondary)">出现 2 次的元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="bucket-1" tabindex="0" role="button">
<rect x="40" y="196" width="680" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="222" text-anchor="middle" font-size="13" fill="var(--text-primary)">桶 1：[3]  ← 不会取到</text>
<text x="380" y="244" text-anchor="middle" font-size="11" fill="var(--text-secondary)">k 已满，提前返回</text>
</g>
<g class="diagram-hotspot" data-hotspot="collect-order" tabindex="0" role="button">
<rect x="40" y="274" width="330" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="300" text-anchor="middle" font-size="13" fill="var(--text-primary)">倒序扫描 c = 6 → 1</text>
<text x="205" y="322" text-anchor="middle" font-size="11" fill="var(--text-secondary)">空桶直接跳过</text>
</g>
<g class="diagram-hotspot" data-hotspot="k-limit" tabindex="0" role="button">
<rect x="390" y="274" width="330" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="300" text-anchor="middle" font-size="13" fill="var(--text-primary)">取满 k 立即停止</text>
<text x="555" y="322" text-anchor="middle" font-size="11" fill="var(--text-secondary)">无需处理更低频的桶</text>
</g>
</svg>`,
          hotspots: [
            { id: "bucket-3", title: "最高频桶", detail: "桶 3 存放出现 3 次的元素 [1]；倒序扫描先遇到它，所以 1 一定在答案里。", relatedFrame: "trace" },
            { id: "bucket-2", title: "次高频桶", detail: "桶 2 存放 [2]，取出后答案达到 k=2 个，立即返回 [1,2]。", relatedFrame: "trace" },
            { id: "bucket-1", title: "低频桶", detail: "桶 1 的 [3] 不会被取到，因为 k 已满；这体现了“只取前 k”可以提前终止。", relatedFrame: "trace" },
            { id: "collect-order", title: "扫描顺序", detail: "从 c=n 递减到 1，桶下标越大频率越高；空桶直接跳过，总扫描不超过 n 次。", relatedFrame: "trace" },
            { id: "k-limit", title: "提前停止", detail: "result 长度等于 k 时立刻返回，不需要把更低的桶也收集完，平均只处理一部分。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
    },
    {
      id: "fig-347-heap-vs-bucket",
      title: "频率小顶堆 vs 桶排序",
      instruction: "拖动前后对比滑杆，或切换视角，比较两种选取方案。",
      caption: "堆适合 k 小或流式；桶利用频率是整数，做到线性。",
      svgModes: [
        {
          id: "heap-mode",
          label: "堆：O(n log k)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="频率堆">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="heap-top" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">堆顶 = k+1 个候选里频率最低者</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">它是第 k+1 高频，必须淘汰</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-push" tabindex="0" role="button">
<rect x="40" y="134" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">不同元素逐个入堆</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">按频率比较，不按值</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-evict" tabindex="0" role="button">
<rect x="390" y="134" width="330" height="84" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">超过 k 就 pop</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">堆大小恒为 k</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-stream" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">优点是可以用在数据流上</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不需要知道全部频率即可维护候选</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">代价是每次 O(log k)</text>
</g>
</svg>`,
          hotspots: [
            { id: "heap-top", title: "堆顶语义", detail: "小顶堆按频率排序，堆顶是当前候选里频率最低的；超过 k 个时它正好是第 k+1 高频。", relatedFrame: "contrast" },
            { id: "heap-push", title: "入堆", detail: "每个不同元素入堆一次，上浮高度不超过 log k，因此总代价 O(d log k)。", relatedFrame: "contrast" },
            { id: "heap-evict", title: "淘汰", detail: "堆大小超过 k 时弹出堆顶，剩下的始终是频率最高的 k 个集合。", relatedFrame: "contrast" },
            { id: "heap-stream", title: "流式优势", detail: "若数据不断到来、无法保存全部频率，堆仍然可以增量维护候选；桶排序则要求先知道完整频率。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "bucket-mode",
          label: "桶：O(n)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="频率桶排序">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="int-key" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">频率是 0~n 的整数，可直接当下标</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不需要比较元素之间的大小</text>
</g>
<g class="diagram-hotspot" data-hotspot="bucket-build" tabindex="0" role="button">
<rect x="40" y="134" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">O(n) 建桶</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个不同元素放一次</text>
</g>
<g class="diagram-hotspot" data-hotspot="bucket-collect" tabindex="0" role="button">
<rect x="390" y="134" width="330" height="84" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">O(n) 收集</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">倒序扫描桶，取满即停</text>
</g>
<g class="diagram-hotspot" data-hotspot="bucket-limit" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">适用前提：能一次性拿到全部数据</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">空间 O(n)，换取线性时间</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">k 很大时优势明显</text>
</g>
</svg>`,
          hotspots: [
            { id: "int-key", title: "整数下标", detail: "频率一定是整数且不超过 n，所以能直接作为数组下标；这是桶排序成立的关键前提。", relatedFrame: "trace" },
            { id: "bucket-build", title: "建桶", detail: "遍历频率表，把元素放进 buckets[频率]；每个元素只放一次，总代价 O(d)。", relatedFrame: "trace" },
            { id: "bucket-collect", title: "收集", detail: "从高到低扫描桶，取满 k 个就停止；最坏扫描 n 个桶、收集 k 个元素。", relatedFrame: "trace" },
            { id: "bucket-limit", title: "适用性", detail: "桶排序要求先知道完整频率并额外 O(n) 空间；数据流场景更适合堆。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "频率小顶堆：O(n log k)",
        afterLabel: "频率桶：O(n)",
        sliderLabel: "拖动滑杆对比两种选取方案的代价",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"堆方案\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">小顶堆：O(n log k)，O(n+k) 空间</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">适合流式数据与 k 较小的场景</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"桶方案\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">频率桶：O(n)，O(n) 空间</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">一次拿到全部数据、追求线性时首选</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-bucket",
      title: "主解法 trace：哈希计数 + 频率桶",
      kind: "trace",
      visualizerType: "hash-map",
      summary:
        "该场景用哈希表演示完整流程：逐个元素更新频率，再按频率入桶，最后从高频桶往低频收集。每帧显示当前元素、频率与桶内容，并在第一次收集时提出“为什么倒序扫描”的预测问题。与 contrast 的频率堆相比，这里不需要比较排序。",
      presets: [
        { label: "常规：6 个数 k=2", value: "1,1,1,2,2,3 | 2", explanation: "常规用例，答案 [1,2]；桶 3 与桶 2 各取一个。" },
        { label: "边界：最高频唯一", value: "4,4,2,2,2 | 1", explanation: "边界用例，答案 [2]；k=1 只取频率最高的 2。" },
        { label: "反直觉：k 等于不同元素数", value: "1,2,3,4 | 4", explanation: "反直觉用例，所有频率都是 1，必须按桶顺序全部取出。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | k，例如：1,1,1,2,2,3 | 2",
        placeholder: "例如: 1,1,1,2,2,3 | 2",
        example: "1,1,1,2,2,3 | 2",
        limits: "数组 1~30 个整数，1 ≤ k ≤ 不同元素个数；空串、非整数、k 越界都会返回温和的中文错误。",
      },
      parseInput: parseLc0347Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          "4": "Counter 一行完成计数。",
          "5": "桶下标是频率，长度 n+1。",
          "7": "同一频率的元素放进同一个桶。",
          "9": "从最高频桶倒序扫描。",
          "12": "取满 k 立即返回。",
        },
        js: {
          "2": "Map 计数，保持插入顺序。",
          "4": "长度为 n+1 的桶数组。",
          "5": "按频率入桶。",
          "7": "倒序扫描频率。",
          "10": "取满即返回。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：桶下标即频率；倒序收集保证已取元素的频率不低于未取元素。",
      quizPromptCount: 1,
      ariaLabel: "前 K 高频动画舞台：哈希频率表、当前元素与桶分组同步变化。",
    },
    {
      id: "scene-contrast-heap",
      title: "对照：大小为 K 的频率小顶堆",
      kind: "contrast",
      visualizerType: "hybrid-structure",
      summary:
        "该场景用 hybrid-structure 同时展示频率表、频率小顶堆与操作日志：不同元素逐个入堆，堆超过 k 就淘汰堆顶。它与 trace 的桶排序形成对照：堆 O(n log k) 但适合流式，桶 O(n) 但需要完整数据。",
      presets: [
        { label: "常规：6 个数 k=2", value: "1,1,1,2,2,3 | 2", explanation: "常规用例，答案集合 {1,2}；3 入堆后被淘汰。" },
        { label: "边界：最高频唯一", value: "4,4,2,2,2 | 1", explanation: "边界用例，答案 {2}；4 先入堆，随后被频率更高的 2 淘汰。" },
        { label: "反直觉：k 等于不同元素数", value: "1,2,3,4 | 4", explanation: "反直觉用例，堆大小为 4，永远不会发生淘汰。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的整数 | k",
        placeholder: "例如: 1,1,1,2,2,3 | 2",
        example: "1,1,1,2,2,3 | 2",
        limits: "数组 1~30 个整数，1 ≤ k ≤ 不同元素个数；非法输入返回 ok:false。",
      },
      parseInput: parseLc0347Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          "6": "先完整计数。",
          "9": "按 (频率, 值) 入堆。",
          "10": "超过 k 个就淘汰。",
          "11": "弹出的永远是频率最低者。",
        },
        js: {
          "3": "Map 计数。",
          "4": "堆元素是 [频率, 值]。",
          "24": "比较左孩子频率。",
          "35": "超过 k 就 pop。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：堆中保存频率最高的至多 k 个元素，堆顶是其中频率最低者。",
      quizPromptCount: 1,
      ariaLabel: "频率堆动画舞台：频率表面板、小顶堆面板与操作日志联动。",
    },
  ],

  pitfalls: [
    {
      title: "桶数组开小了",
      badHtml: "<p>错误做法：桶长度取不同元素个数，频率大于它时数组越界。</p>",
      goodHtml: "<p>正确做法：桶长度取 nums.length + 1，频率最大不可能超过 n。</p>",
      badCode: "const buckets = Array.from({ length: count.size }, () => []);\n// 频率 3 > 2 时 buckets[3] 越界",
      goodCode: "const buckets = Array.from({ length: nums.length + 1 }, () => []);\n// 频率最多为 n，安全",
      why: "频率上限由元素总数决定，与不同元素个数无关。",
    },
    {
      title: "堆里比较的是值而不是频率",
      badHtml: "<p>错误做法：小顶堆按元素值排序，淘汰的可能不是低频元素。</p>",
      goodHtml: "<p>正确做法：堆元素是 (频率, 值)，按频率比较，频率相同再按键稳定处理。</p>",
      badCode: "heap.push(x); // 只存值，无法比较频率",
      goodCode: "heap.push([count.get(x), x]); // 先比频率",
      why: "前 k 高频依据的是出现次数，元素本身的大小与名次无关。",
    },
    {
      title: "收集时从低频往高频扫",
      badHtml: "<p>错误做法：c 从 1 递增到 n，先取到的是低频元素。</p>",
      goodHtml: "<p>正确做法：c 从 n 递减到 1，保证先取高频。</p>",
      badCode: "for (let c = 1; c <= n; c += 1) { /* 先取低频 */ }",
      goodCode: "for (let c = n; c >= 1; c -= 1) { /* 先取高频 */ }",
      why: "桶下标越大频率越高，方向反了答案就变成“前 k 低频”。",
    },
  ],

  interview: [
    {
      question: "如果数据是持续到来的流，应该用哪种方案？",
      answer:
        "用频率哈希表加大小为 k 的小顶堆：每来一个元素更新频率，若该元素已在堆中需要更新其位置（可用带索引的堆），否则入堆并在超过 k 时弹出堆顶。桶排序需要完整频率，不适合流式。",
      followUp: "带索引的堆如何在频率变化时保持正确？",
    },
    {
      question: "桶排序为什么能做到 O(n)，而比较排序下界是 O(n log n)？",
      answer:
        "比较排序只利用元素之间的大小关系，下界 Ω(n log n)；桶排序利用了“频率是 0~n 的整数”这一额外信息，直接用值当下标，不做比较，因此突破下界。",
      followUp: "如果频率不是整数，还能用桶吗？",
    },
  ],

  quiz: [
    {
      question: "桶数组的下标代表什么？",
      options: ["元素值", "出现频率", "元素下标"],
      answerIndex: 1,
      explanation: "把频率当下标，同一频率的元素放进同一个桶。",
    },
    {
      question: "收集答案时应该从哪个方向扫描桶？",
      options: ["从低频到高频", "从高频到低频", "随机顺序"],
      answerIndex: 1,
      explanation: "从高到低保证先取到的元素频率不低于后面。",
    },
    {
      question: "频率小顶堆的堆顶代表？",
      options: ["第 k+1 高频", "最高频元素", "最小值元素"],
      answerIndex: 0,
      explanation: "保留 k 个时，堆顶是 k+1 个候选里频率最低的，即第 k+1 高频。",
    },
    {
      question: "两种方案的复杂度分别是？",
      options: ["桶 O(n)、堆 O(n log k)", "桶 O(n log n)、堆 O(n)", "都是 O(n²)"],
      answerIndex: 0,
      explanation: "桶利用整数频率线性收集；堆每次操作 O(log k)。",
    },
  ],

  relatedProblems: [
    { id: "lc0215", reason: "第 K 大元素同样用大小为 k 的小顶堆，可与本题的频率堆对照。" },
    { id: "lc0001", reason: "两数之和也用哈希表做 O(1) 查找，是本题计数阶段的基础。" },
  ],
  relatedTopicIds: ["10-heap", "06-hash-table"],
};

export default PROBLEM_DATA;
