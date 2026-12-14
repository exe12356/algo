// LC295 - 数据流的中位数 (Find Median from Data Stream)
// Generated according to HOT100_SPEC.md 5.2~5.5, 6.1~6.3, 7.5, 9

const MAX_STEPS = 500;

/* ------------------------------ 双语代码 ------------------------------ */

const tracePy = `import heapq

def median_stream(ops):
    small, large, out = [], [], []
    for op in ops:
        if op[0] == "add":
            x = op[1]
            heapq.heappush(small, -x)
            heapq.heappush(large, -heapq.heappop(small))
            if len(large) > len(small):
                heapq.heappush(small, -heapq.heappop(large))
        elif not small:
            out.append(None)
        elif len(small) > len(large):
            out.append(-small[0])
        else:
            out.append((-small[0] + large[0]) / 2)
    return out`;

const traceJs = `function medianStream(ops) {
  const small = []; // 大顶堆，存相反数
  const large = []; // 小顶堆
  const out = [];
  for (const op of ops) {
    if (op[0] === "add") {
      pushHeap(small, -op[1], (a, b) => a - b);
      pushHeap(large, -popHeap(small, (a, b) => a - b), (a, b) => a - b);
      if (large.length > small.length) {
        pushHeap(small, -popHeap(large, (a, b) => a - b), (a, b) => a - b);
      }
    } else if (small.length === 0) {
      out.push(null);
    } else if (small.length > large.length) {
      out.push(-small[0]);
    } else {
      out.push((-small[0] + large[0]) / 2);
    }
  }
  return out;
}

function pushHeap(heap, value, cmp) {
  heap.push(value);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (cmp(heap[i], heap[parent]) >= 0) break;
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    i = parent;
  }
}

function popHeap(heap, cmp) {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last;
    let i = 0;
    while (true) {
      let best = i;
      const left = 2 * i + 1;
      const right = left + 1;
      if (left < heap.length && cmp(heap[left], heap[best]) < 0) best = left;
      if (right < heap.length && cmp(heap[right], heap[best]) < 0) best = right;
      if (best === i) break;
      [heap[i], heap[best]] = [heap[best], heap[i]];
      i = best;
    }
  }
  return top;
}`;

const contrastPy = `import bisect

def median_sorted(ops):
    arr, out = [], []
    for op in ops:
        if op[0] == "add":
            pos = bisect.bisect_left(arr, op[1])
            arr.insert(pos, op[1])
        elif not arr:
            out.append(None)
        else:
            mid = len(arr) // 2
            if len(arr) % 2 == 1:
                out.append(arr[mid])
            else:
                out.append((arr[mid - 1] + arr[mid]) / 2)
    return out`;

const contrastJs = `function medianSorted(ops) {
  const arr = [];
  const out = [];
  for (const op of ops) {
    if (op[0] === "add") {
      let pos = 0;
      while (pos < arr.length && arr[pos] < op[1]) pos += 1;
      arr.splice(pos, 0, op[1]);
    } else if (arr.length === 0) {
      out.push(null);
    } else {
      const mid = Math.floor(arr.length / 2);
      if (arr.length % 2 === 1) out.push(arr[mid]);
      else out.push((arr[mid - 1] + arr[mid]) / 2);
    }
  }
  return out;
}`;

const variantPy = `import heapq

def median_curve(ops):
    small, large, curve = [], [], []
    for op in ops:
        if op[0] == "add":
            heapq.heappush(small, -op[1])
            heapq.heappush(large, -heapq.heappop(small))
            if len(large) > len(small):
                heapq.heappush(small, -heapq.heappop(large))
        if not small:
            curve.append(None)
        elif len(small) > len(large):
            curve.append(-small[0])
        else:
            curve.append((-small[0] + large[0]) / 2)
    return curve`;

const variantJs = `function medianCurve(ops) {
  const small = []; // 大顶堆，复用主解法的 pushHeap / popHeap
  const large = []; // 小顶堆
  const curve = [];
  for (const op of ops) {
    if (op[0] === "add") {
      pushHeap(small, -op[1], (a, b) => a - b);
      pushHeap(large, -popHeap(small, (a, b) => a - b), (a, b) => a - b);
      if (large.length > small.length) {
        pushHeap(small, -popHeap(large, (a, b) => a - b), (a, b) => a - b);
      }
    }
    if (small.length === 0) curve.push(null);
    else if (small.length > large.length) curve.push(-small[0]);
    else curve.push((-small[0] + large[0]) / 2);
  }
  return curve;
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = tracePy.split("\n");
const JS_T = traceJs.split("\n");
const PY_C = contrastPy.split("\n");
const JS_C = contrastJs.split("\n");
const PY_V = variantPy.split("\n");
const JS_V = variantJs.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0295Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入操作序列，例如 add 1, add 2, median。" };
  }
  if (text.length > 300) {
    return { ok: false, error: "输入过长，请控制在 300 个字符以内。" };
  }
  const tokens = text
    .split(/[,;，；\n]+/)
    .map((t) => t.trim())
    .filter((t) => t !== "");
  if (tokens.length === 0) {
    return { ok: false, error: "没有识别到任何操作。" };
  }
  if (tokens.length > 40) {
    return { ok: false, error: `操作数量为 ${tokens.length}，超过演示上限 40。` };
  }
  const ops = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const m = t.match(/^add(?:Num)?\s*\(?\s*(-?\d+)\s*\)?$/i);
    if (m) {
      const v = Number(m[1]);
      if (v < -100000 || v > 100000) {
        return { ok: false, error: `第 ${i + 1} 个操作的数值 ${v} 超出 -100000~100000。` };
      }
      ops.push(["add", v]);
      continue;
    }
    if (/^(findMedian|median)\s*\(?\s*\)?$/i.test(t)) {
      ops.push(["median"]);
      continue;
    }
    return { ok: false, error: `第 ${i + 1} 个操作 "${t}" 无法识别，请使用 add 数字 或 median。` };
  }
  return { ok: true, data: ops };
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function fmtMedian(v) {
  if (v === null || v === undefined) return "无";
  if (Number.isInteger(v)) return String(v);
  return String(Math.round(v * 10) / 10);
}

function hybridVisual(small, large, operation) {
  const panels = [
    {
      id: "small",
      title: "大顶堆 small（较小一半）",
      kind: "heap",
      badge: `size=${small.length}`,
      items: small.map((v, idx) => ({
        id: `s${idx}`,
        label: String(v),
        value: String(v),
        state: idx === 0 ? "active" : "idle",
      })),
    },
    {
      id: "large",
      title: "小顶堆 large（较大一半）",
      kind: "heap",
      badge: `size=${large.length}`,
      items: large.map((v, idx) => ({
        id: `l${idx}`,
        label: String(v),
        value: String(v),
        state: idx === 0 ? "active" : "idle",
      })),
    },
  ];
  const links =
    small.length > 0 && large.length > 0
      ? [
          {
            fromPanel: "small",
            fromId: "s0",
            toPanel: "large",
            toId: "l0",
            label: "中位数区间",
            state: "active",
          },
        ]
      : [];
  return { type: "hybrid-structure", operation, panels, links };
}

function sortedVisual(arr, mid, operation) {
  return {
    type: "hybrid-structure",
    operation,
    panels: [
      {
        id: "sorted",
        title: "有序数组（插入排序维护）",
        kind: "list",
        badge: `size=${arr.length}`,
        items: arr.map((v, idx) => ({
          id: `a${idx}`,
          label: String(v),
          value: String(v),
          state: idx === mid ? "active" : idx < mid ? "done" : "idle",
        })),
      },
      {
        id: "mid",
        title: "中位数指针",
        kind: "marker",
        badge: mid >= 0 ? `mid=${mid}` : "mid=–",
        items:
          mid >= 0
            ? [
                { id: "m1", label: `arr[${mid}]`, value: String(arr[mid]), state: "active" },
                { id: "m2", label: "下标", value: String(mid), state: "idle" },
              ]
            : [{ id: "m1", label: "无元素", value: "–", state: "error" }],
      },
    ],
    links:
      mid >= 0
        ? [{ fromPanel: "sorted", fromId: `a${mid}`, toPanel: "mid", toId: "m1", label: "取中", state: "active" }]
        : [],
  };
}

function curveVisual(points, medians, idx, median) {
  return {
    type: "line-chart",
    points: points.map((p, k) => ({
      x: p.x,
      label: p.label,
      value: p.value,
      state: k === idx ? "active" : k < idx ? "done" : "idle",
    })),
    series: [{ name: "运行中位数", values: medians, colorToken: "accent" }],
    annotations:
      idx >= 0 && median !== null
        ? [{ x: idx, y: median, text: `中位数=${fmtMedian(median)}`, state: "active" }]
        : [],
    axis: { xLabel: "操作序号", yLabel: "中位数" },
  };
}

/* ------------------------------ trace：双堆 ------------------------------ */

function traceSteps(ops) {
  const steps = [];
  const small = [];
  const large = [];
  const out = [];
  let quizDone = false;
  let addCount = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  const sortSmall = () => small.sort((a, b) => b - a);
  const sortLarge = () => large.sort((a, b) => a - b);
  const medNow = () => {
    if (small.length === 0) return null;
    if (small.length > large.length) return small[0];
    return (small[0] + large[0]) / 2;
  };

  push({
    title: "初始化：两个空堆",
    description: `共 ${ops.length} 个操作；small 是大顶堆保存较小一半，large 是小顶堆保存较大一半，目标是不等式 small.length - large.length 只能取 0 或 1。`,
    codeLines: {
      py: [lineOf(PY_T, "small, large, out")],
      js: [lineOf(JS_T, "const small"), lineOf(JS_T, "const large")],
    },
    variables: [
      { name: "small.size", value: "0", changed: true },
      { name: "large.size", value: "0", changed: true },
    ],
    visual: hybridVisual(small, large, "初始化空堆"),
  });

  for (let k = 0; k < ops.length; k += 1) {
    const op = ops[k];
    if (op[0] === "add") {
      const x = op[1];
      addCount += 1;
      small.push(x);
      sortSmall();
      push({
        title: `addNum(${x})：压入大顶堆`,
        description: `第 ${k + 1} 个操作把 ${x} 压入 small；大顶堆堆顶变为 ${small[0]}，此时 small 有 ${small.length} 个元素、large 有 ${large.length} 个。`,
        codeLines: {
          py: [lineOf(PY_T, "heapq.heappush(small"), lineOf(PY_T, "x = op[1]")],
          js: [lineOf(JS_T, "pushHeap(small, -op[1]")],
        },
        variables: [
          { name: "x", value: String(x), changed: true },
          { name: "small.top", value: String(small[0]), changed: true },
          { name: "large.size", value: String(large.length), changed: false },
        ],
        visual: hybridVisual(small, large, `addNum(${x}) → small`),
      });

      const moved = small.shift();
      large.push(moved);
      sortLarge();
      push({
        title: `把 small 堆顶 ${moved} 移入 large`,
        description: `small 的堆顶 ${moved} 是较小一半里的最大值，必须交给 large 保管；移动后 large 堆顶为 ${large[0]}，small 还剩 ${small.length} 个元素。`,
        codeLines: {
          py: [lineOf(PY_T, "heapq.heappush(large")],
          js: [lineOf(JS_T, "pushHeap(large, -popHeap(small")],
        },
        variables: [
          { name: "移动值", value: String(moved), changed: true },
          { name: "small.size", value: String(small.length), changed: true },
          { name: "large.top", value: String(large[0]), changed: true },
        ],
        visual: hybridVisual(small, large, `移动堆顶 ${moved} → large`),
      });

      if (large.length > small.length) {
        const back = large.shift();
        small.push(back);
        sortSmall();
        push({
          title: `失衡：把 ${back} 移回 small`,
          description: `large 有 ${large.length} 个、small 只有 ${small.length} 个，差超过 1；把 large 堆顶 ${back} 移回 small，恢复 small.length >= large.length 的平衡条件。`,
          codeLines: {
            py: [lineOf(PY_T, "if len(large) > len(small)"), lineOf(PY_T, "heapq.heappush(small, -heapq.heappop(large))")],
            js: [lineOf(JS_T, "if (large.length > small.length)"), lineOf(JS_T, "pushHeap(small, -popHeap(large")],
          },
          variables: [
            { name: "移回值", value: String(back), changed: true },
            { name: "small.size", value: String(small.length), changed: true },
            { name: "large.size", value: String(large.length), changed: true },
          ],
          visual: hybridVisual(small, large, `平衡：${back} 移回 small`),
        });
      } else {
        push({
          title: "平衡检查通过",
          description: `small 有 ${small.length} 个、large 有 ${large.length} 个，差值 ${small.length - large.length} 属于 {0,1}，不需要再移动元素。`,
          codeLines: {
            py: [lineOf(PY_T, "if len(large) > len(small)")],
            js: [lineOf(JS_T, "if (large.length > small.length)")],
          },
          variables: [
            { name: "small.size", value: String(small.length), changed: false },
            { name: "large.size", value: String(large.length), changed: false },
          ],
          visual: hybridVisual(small, large, "平衡检查通过"),
        });
      }

      push({
        title: `当前结构中位数：${fmtMedian(medNow())}`,
        description: `small=[${small.join(",")}]，large=[${large.join(",")}]；若 small 更多则中位数是 small 堆顶 ${small.length ? small[0] : "–"}，否则取两堆顶平均 ${fmtMedian(medNow())}。`,
        codeLines: {
          py: [lineOf(PY_T, "elif len(small) > len(large)")],
          js: [lineOf(JS_T, "} else if (small.length > large.length)")],
        },
        variables: [
          { name: "median", value: fmtMedian(medNow()), changed: true },
          { name: "small", value: `[${small.join(",")}]`, changed: false },
          { name: "large", value: `[${large.join(",")}]`, changed: false },
        ],
        visual: hybridVisual(small, large, "结构摘要"),
        ...(addCount === 2 && !quizDone
          ? {
              quizDone: true,
              quizPrompt: {
                question: `small 有 ${small.length} 个、large 有 ${large.length} 个时，中位数应取什么？`,
                options: [
                  small.length > large.length ? "small 堆顶" : "两个堆顶的平均",
                  "large 堆顶",
                  "两个堆顶之差的绝对值",
                ],
                answerIndex: 0,
                explanation: "元素总数为奇数时中位数是较多一堆的堆顶；偶数时是两个堆顶的平均。",
              },
            }
          : {}),
      });
    } else {
      const med = medNow();
      out.push(med);
      push({
        title: `findMedian() = ${fmtMedian(med)}`,
        description: `当前 small=[${small.join(",")}]、large=[${large.join(",")}]；${small.length === 0 ? "数据流为空，返回空值" : small.length > large.length ? `总数 ${small.length + large.length} 为奇数，中位数是 small 堆顶 ${small[0]}` : `总数 ${small.length + large.length} 为偶数，中位数是 (${small[0]} + ${large[0]}) / 2 = ${fmtMedian(med)}`}。`,
        codeLines: {
          py: [lineOf(PY_T, "out.append((-small[0]")],
          js: [lineOf(JS_T, "out.push((-small[0]")],
        },
        variables: [
          { name: "median", value: fmtMedian(med), changed: true },
          { name: "small.top", value: small.length ? String(small[0]) : "–", changed: false },
          { name: "large.top", value: large.length ? String(large[0]) : "–", changed: false },
        ],
        visual: hybridVisual(small, large, `findMedian() = ${fmtMedian(med)}`),
      });
    }
  }

  push({
    title: `全部操作完成：输出 [${out.map(fmtMedian).join(",")}]`,
    description: `共处理 ${ops.length} 个操作，得到 ${out.length} 个中位数结果；每次 addNum 最多做常数次堆调整，每次 findMedian 只看两个堆顶。`,
    codeLines: {
      py: [lineOf(PY_T, "return out")],
      js: [lineOf(JS_T, "return out")],
    },
    variables: [
      { name: "输出个数", value: String(out.length), changed: true },
      { name: "small.size", value: String(small.length), changed: false },
      { name: "large.size", value: String(large.length), changed: false },
    ],
    visual: hybridVisual(small, large, "完成"),
  });

  return steps;
}

/* ------------------------------ contrast：有序数组 ------------------------------ */

function sortedSteps(ops) {
  const steps = [];
  const arr = [];
  const out = [];
  let quizDone = false;
  let medianCount = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：空的有序数组",
    description: `共 ${ops.length} 个操作；对照解法用一个始终有序的数组保存数据，addNum 需要先找位置再插入，代价是 O(n) 搬移。`,
    codeLines: {
      py: [lineOf(PY_C, "arr, out = []")],
      js: [lineOf(JS_C, "const arr = []")],
    },
    variables: [{ name: "size", value: "0", changed: true }],
    visual: sortedVisual(arr, -1, "初始化"),
  });

  for (let k = 0; k < ops.length; k += 1) {
    const op = ops[k];
    if (op[0] === "add") {
      const x = op[1];
      let pos = 0;
      while (pos < arr.length && arr[pos] < x) pos += 1;
      push({
        title: `addNum(${x})：找到插入位置 ${pos}`,
        description: `在有序数组 [${arr.join(",")}] 中线性查找，${x} 应插入下标 ${pos}；后面的 ${arr.length - pos} 个元素都要整体右移一格。`,
        codeLines: {
          py: [lineOf(PY_C, "pos = bisect"), lineOf(PY_C, "for op in ops")],
          js: [lineOf(JS_C, "let pos = 0"), lineOf(JS_C, "while (pos < arr.length")],
        },
        variables: [
          { name: "x", value: String(x), changed: true },
          { name: "pos", value: String(pos), changed: true },
          { name: "size", value: String(arr.length), changed: false },
        ],
        visual: sortedVisual(arr, -1, `查找 ${x} 的插入位置`),
      });
      arr.splice(pos, 0, x);
      const midIdx = arr.length % 2 === 1 ? (arr.length - 1) / 2 : arr.length / 2;
      push({
        title: `插入完成，数组长度 ${arr.length}`,
        description: `把 ${x} 放到下标 ${pos} 后得到 [${arr.join(",")}]；长度变为 ${arr.length}，中位数指针移到下标 ${midIdx} 附近。`,
        codeLines: {
          py: [lineOf(PY_C, "arr.insert(pos, op[1])")],
          js: [lineOf(JS_C, "arr.splice(pos, 0, op[1])")],
        },
        variables: [
          { name: "size", value: String(arr.length), changed: true },
          { name: "pos", value: String(pos), changed: false },
        ],
        visual: sortedVisual(arr, midIdx, `插入 ${x}`),
      });
    } else {
      let med = null;
      let mid = -1;
      if (arr.length === 0) {
        med = null;
      } else {
        mid = Math.floor(arr.length / 2);
        if (arr.length % 2 === 1) med = arr[mid];
        else med = (arr[mid - 1] + arr[mid]) / 2;
      }
      out.push(med);
      medianCount += 1;
      push({
        title: `findMedian() = ${fmtMedian(med)}`,
        description: `数组 [${arr.join(",")}] 长度为 ${arr.length}；${arr.length === 0 ? "空数组没有中位数" : arr.length % 2 === 1 ? `奇数个元素，直接取中间下标 ${mid} 的值 ${arr[mid]}` : `偶数个元素，取下标 ${mid - 1} 与 ${mid} 的平均值 ${fmtMedian(med)}`}。`,
        codeLines: {
          py: [lineOf(PY_C, "mid = len(arr)"), lineOf(PY_C, "if len(arr) % 2 == 1")],
          js: [lineOf(JS_C, "const mid = Math.floor"), lineOf(JS_C, "if (arr.length % 2 === 1)")],
        },
        variables: [
          { name: "size", value: String(arr.length), changed: false },
          { name: "median", value: fmtMedian(med), changed: true },
        ],
        visual: sortedVisual(arr, mid, `中位数 ${fmtMedian(med)}`),
        ...(medianCount === 1 && !quizDone
          ? {
              quizDone: true,
              quizPrompt: {
                question: `有序数组长度为 ${arr.length} 时，中位数下标怎么取？`,
                options: [
                  arr.length % 2 === 1 ? "中间一个元素" : "中间两个元素的平均",
                  "永远是第一个元素",
                  "永远是最后一个元素",
                ],
                answerIndex: 0,
                explanation: "奇数取正中间，偶数取中间两个的平均，这与双堆的两个堆顶完全对应。",
              },
            }
          : {}),
      });
    }
  }

  push({
    title: `对照结果 [${out.map(fmtMedian).join(",")}]`,
    description: `有序数组解法的输出为 [${out.map(fmtMedian).join(",")}]，共 ${out.length} 次查询，与双堆结果完全一致；但数组长度为 ${arr.length}，每次插入都要搬移 O(n) 个元素，而双堆只需 O(log n) 的堆调整。`,
    codeLines: {
      py: [lineOf(PY_C, "return out")],
      js: [lineOf(JS_C, "return out")],
    },
    variables: [
      { name: "size", value: String(arr.length), changed: false },
      { name: "输出个数", value: String(out.length), changed: true },
    ],
    visual: sortedVisual(arr, arr.length ? Math.floor(arr.length / 2) : -1, "完成"),
  });

  return steps;
}

/* ------------------------------ variant：中位数折线 ------------------------------ */

function curveSteps(ops) {
  const steps = [];
  const small = [];
  const large = [];
  const points = [];
  const medians = [];
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  const sortSmall = () => small.sort((a, b) => b - a);
  const sortLarge = () => large.sort((a, b) => a - b);
  const medNow = () => {
    if (small.length === 0) return null;
    if (small.length > large.length) return small[0];
    return (small[0] + large[0]) / 2;
  };

  push({
    title: "初始化：中位数折线为空",
    description: `共 ${ops.length} 个操作；本场景在每次操作后记录当前中位数，画出它随数据流变化的折线，用来观察中位数的漂移。`,
    codeLines: {
      py: [lineOf(PY_V, "small, large, curve")],
      js: [lineOf(JS_V, "const small"), lineOf(JS_V, "const curve")],
    },
    variables: [{ name: "points", value: "0", changed: true }],
    visual: curveVisual(points, medians, -1, null),
  });

  for (let k = 0; k < ops.length; k += 1) {
    const op = ops[k];
    if (op[0] === "add") {
      const x = op[1];
      small.push(x);
      sortSmall();
      const moved = small.shift();
      large.push(moved);
      sortLarge();
      if (large.length > small.length) {
        const back = large.shift();
        small.push(back);
        sortSmall();
      }
      push({
        title: `addNum(${x})：重平衡完成`,
        description: `插入 ${x} 后 small=[${small.join(",")}]、large=[${large.join(",")}]；两堆大小差为 ${small.length - large.length}，中位数变为 ${fmtMedian(medNow())}。`,
        codeLines: {
          py: [lineOf(PY_V, "if len(large) > len(small)")],
          js: [lineOf(JS_V, "if (large.length > small.length)")],
        },
        variables: [
          { name: "x", value: String(x), changed: true },
          { name: "median", value: fmtMedian(medNow()), changed: true },
        ],
        visual: curveVisual(points, medians, points.length - 1, medNow()),
      });
    }
    const med = medNow();
    points.push({ x: points.length, label: `第${points.length + 1}次`, value: med === null ? 0 : med });
    medians.push(med === null ? 0 : med);
    push({
      title: `记录折线点：${fmtMedian(med)}`,
      description: `第 ${points.length} 个折线点记录当前中位数 ${fmtMedian(med)}；${med === null ? "此时数据流为空，用 0 占位" : `纵轴高度就是 ${fmtMedian(med)}，相邻点的变化反映插入对中位数的影响`}。`,
      codeLines: {
        py: [lineOf(PY_V, "curve.append((-small[0]")],
        js: [lineOf(JS_V, "curve.push((-small[0]")],
      },
      variables: [
        { name: "pointIndex", value: String(points.length - 1), changed: true },
        { name: "median", value: fmtMedian(med), changed: true },
      ],
      visual: curveVisual(points, medians, points.length - 1, med),
      ...(points.length === 1
        ? {
            quizPrompt: {
              question: "折线上的新点高度代表什么？",
              options: ["当前数据流的中位数", "当前堆的大小", "已经插入的元素总数"],
              answerIndex: 0,
              explanation: "折线纵轴是中位数，横轴是操作序号，点的变化反映中位数的漂移。",
            },
          }
        : {}),
    });
  }

  push({
    title: "折线观察：中位数只会在相邻值之间移动",
    description: `全部 ${points.length} 个点完成；中位数每次最多跳到新插入值或堆顶调整后的位置，折线不会剧烈震荡，这也是双堆结构稳定的体现。`,
    codeLines: {
      py: [lineOf(PY_V, "return curve")],
      js: [lineOf(JS_V, "return curve")],
    },
    variables: [
      { name: "points", value: String(points.length), changed: false },
      { name: "最后中位数", value: fmtMedian(medNow()), changed: true },
    ],
    visual: curveVisual(points, medians, points.length - 1, medNow()),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0295",
  number: 295,
  title: "数据流的中位数",
  difficulty: "困难",
  categoryId: "heap",
  order: 76,
  oneLiner: "用大顶堆存较小一半、小顶堆存较大一半，两个堆顶就夹出了动态中位数。",

  statement: {
    descriptionHtml:
      "设计一个支持以下操作的数据结构：addNum(num) 从数据流中读入一个整数并加入结构；findMedian() 返回目前所有元素的中位数。元素个数为奇数时，中位数是排序后正中间的那个数；为偶数时，是中间两个数的平均值。数据流可能包含负数、重复值，操作次数可达数万次，因此不能每次查询都重新排序。",
    examples: [
      {
        input: "addNum(1), addNum(2), findMedian, addNum(3), findMedian",
        output: "1.5, 2",
        explanation:
          "输入：先加入 1、2，查询返回 (1+2)/2 = 1.5；再加入 3，数据为 1、2、3，查询返回中间值 2。",
      },
      {
        input: "addNum(5), findMedian, addNum(5), findMedian",
        output: "5, 5",
        explanation:
          "输入：加入 5 后只有 1 个元素，返回 5；再加入一个 5，中位数是 (5+5)/2 = 5，重复值不影响结构。",
      },
    ],
    constraints: [
      "-10^5 <= num <= 10^5：数值可正可负，堆中不能假设非负，也不能用计数数组之外的有序结构替代。",
      "最多 5×10^4 次 addNum 与 findMedian：每次查询都排序会达到 O(n² log n)，必须让插入与查询都接近 O(log n) 或 O(1)。",
      "findMedian 时数据流至少有一个元素：不需要处理真正的空查询，但演示中仍保留空数据流的友好分支。",
    ],
    terms: [
      { term: "大顶堆 small", definition: "保存较小的一半元素，堆顶是这一半的最大值。" },
      { term: "小顶堆 large", definition: "保存较大的一半元素，堆顶是这一半的最小值。" },
      { term: "平衡条件", definition: "small 的元素个数等于 large，或比 large 多 1。" },
    ],
  },

  hints: [
    "识别题型：需要反复插入并随时取中位数，关键信号是“动态”“第 k 大”“中间值”。中位数只取决于排序后中间的一两个元素，不需要维护完整有序序列。",
    "不变量：small 中所有元素都小于等于 large 中所有元素，且 small 的大小与 large 相等或只多 1。满足它时，中位数只由两个堆顶决定。",
    "数据结构：用两个二叉堆，小的一半用大顶堆，大的一半用小顶堆。插入时先入 small，再把 small 堆顶送给 large，最后按大小关系补一次平衡，每次 O(log n)。",
  ],

  analogyHtml:
    "生活类比：把一队人按身高分成两排，左边一排最矮的人站在队首，右边一排最高的人站在队首，但两排人数尽量相等。想知道全体身高中的中间值时，只需要看左边最高和右边最矮这两个人；新来一个人时，只要保证两排人数差不超过一，并让左边所有人都比右边矮，中间值就随时可得。",

  bruteVsOptimalHtml:
    "暴力解法：把元素放进一个数组，每次 findMedian 前排序再取中间值，单次查询 O(n log n)，总代价可达 O(n² log n)；或者维护有序数组，插入时 O(n) 搬移元素。\n优化方案：用一个 max-heap 保存较小一半、一个 min-heap 保存较大一半，让两个堆的大小差不超过一。插入时做常数次堆操作 O(log n)，查询只看两个堆顶 O(1)，额外空间 O(n)。",

  insightHtml:
    "状态定义：small 为大顶堆，存较小的一半；large 为小顶堆，存较大的一半。\n转移：addNum 时先入 small，再把 small 堆顶弹给 large，若 large 比 small 大则把 large 堆顶弹回 small。\n不变量：small.size == large.size 或 small.size == large.size + 1，且 small 的最大值 <= large 的最小值。\n查询公式：奇数个元素时中位数为 small 堆顶；偶数时为 (small 堆顶 + large 堆顶) / 2。",

  proofHtml:
    "初始化：两个堆都为空，大小差 0，不变量成立。\n保持：每次插入先让 small 多一个，再把最大者送入 large，此时若 large 反而更多，就送回最小者，大小差重新落回 {0,1}；由于只在两堆顶之间搬运，左边所有元素仍不大于右边。\n终止：任意时刻 findMedian 取堆顶，排序后中间的一两个元素必然就是两个堆顶，因为 small 恰好覆盖前一半、large 覆盖后一半。",

  walkthroughHtml:
    "默认预设逐数值演练（add 1, add 2, median, add 3, median, add 4, median）：\nadd 1：small=[1]，移给 large → large=[1]，再平衡回 small=[1]，中位数 1。\nadd 2：small=[2,1]，堆顶 2 移给 large → large=[2]，中位数 (1+2)/2 = 1.5。\nadd 3：small=[3,1]，堆顶 3 移给 large → large=[2,3]，large 更多，移回 2 → small=[2,1]，large=[3]，中位数 2。\nadd 4：small=[4,2,1]，堆顶 4 移给 large → large=[3,4]，中位数 (2+3)/2 = 2.5。\n最终三次查询依次得到 1.5、2、2.5。",

  complexity: {
    time: "addNum 为 O(log n)：最多三次堆操作；findMedian 为 O(1)，只读堆顶。",
    space: "O(n)：两个堆合计保存所有元素，各占一半左右。",
    best: "addNum O(1)：新元素直接成为堆顶且无需搬运时，调整沿常数层完成。",
    worst: "addNum O(log n)：元素在堆中下沉/上浮到叶子或根部。",
    amortized: "O(log n)：每次插入的堆调整摊还到单次操作仍是对数级。",
    reason: "中位数只依赖中间的一两个元素，双堆把这两者分别放在两个堆顶，其余元素只需满足大小关系。",
    prerequisites: ["二叉堆", "优先队列", "有序分割"],
    signals: ["动态中位数", "大小堆平衡", "奇偶返回路径", "数据流"],
  },

  figures: [
    {
      id: "fig1",
      title: "双堆平衡与中位数公式",
      instruction: "点击两个堆顶、搬运箭头或平衡条件，查看它们的具体数值；切换“addNum 流程 / findMedian 公式”视角，并拖动前后对比滑杆观察失衡修复。",
      caption: "small 的堆顶与 large 的堆顶夹住中位数，大小差始终保持在 0 或 1。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-add",
          label: "addNum 流程",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="双堆平衡示意"><g data-hotspot="hs-small-box"><rect x="60" y="70" width="240" height="130" rx="12" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="180" y="100" text-anchor="middle" font-size="14">大顶堆 small</text><text x="180" y="130" text-anchor="middle" font-size="13" fill="var(--text-muted)">堆顶 2 · size 2</text><text x="180" y="160" text-anchor="middle" font-size="13" fill="var(--text-muted)">存较小一半</text></g><g data-hotspot="hs-large-box"><rect x="460" y="70" width="240" height="130" rx="12" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="580" y="100" text-anchor="middle" font-size="14">小顶堆 large</text><text x="580" y="130" text-anchor="middle" font-size="13" fill="var(--text-muted)">堆顶 3 · size 2</text><text x="580" y="160" text-anchor="middle" font-size="13" fill="var(--text-muted)">存较大一半</text></g><g data-hotspot="hs-move-arrow"><path d="M300 120 Q380 90 460 120" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/><text x="380" y="85" text-anchor="middle" font-size="12" fill="var(--text-muted)">先送最大者→</text></g><g data-hotspot="hs-balance"><rect x="250" y="250" width="260" height="44" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="380" y="277" text-anchor="middle" font-size="13">平衡条件：size 差 ∈ {0,1}</text></g></svg>`,
          hotspots: [
            {
              id: "hs-small-box",
              title: "small：大顶堆",
              detail: "small 保存较小的一半元素，堆顶是这一半的最大值 2；它直接决定奇数个元素时的中位数，也参与偶数时的平均计算。",
            },
            {
              id: "hs-large-box",
              title: "large：小顶堆",
              detail: "large 保存较大的一半元素，堆顶是这一半的最小值 3；small 的所有元素都不大于 large 的所有元素，两个堆顶夹住中位数。",
            },
            {
              id: "hs-move-arrow",
              title: "搬运方向",
              detail: "插入时先把新元素放进 small，再把 small 的最大值送给 large；若 large 反而更多，就把 large 的最小值送回 small，最多搬运两次，每次都是堆操作。",
            },
            {
              id: "hs-balance",
              title: "平衡条件",
              detail: "small 的大小等于 large，或恰好比它多 1；只有满足这个条件，两个堆顶才正好是排序后中间的一两个元素，否则中位数公式会失效。",
            },
          ],
          beforeAfter: {
            beforeLabel: "失衡：small 3 / large 1",
            afterLabel: "平衡：small 2 / large 2",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="失衡"><rect x="100" y="100" width="220" height="90" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="210" y="150" text-anchor="middle" font-size="14">small = 3</text><rect x="440" y="100" width="220" height="90" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="550" y="150" text-anchor="middle" font-size="14">large = 1</text><text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-muted)">差值 2：中位数会偏向 small</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="平衡"><rect x="100" y="100" width="220" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="210" y="150" text-anchor="middle" font-size="14">small = 2</text><rect x="440" y="100" width="220" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="550" y="150" text-anchor="middle" font-size="14">large = 2</text><text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-muted)">差值 0：两个堆顶平均即中位数</text></svg>`,
            sliderLabel: "拖动查看失衡修复",
          },
        },
        {
          id: "mode-median",
          label: "findMedian 公式",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="中位数公式"><g data-hotspot="hs-odd"><rect x="60" y="70" width="300" height="90" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="210" y="105" text-anchor="middle" font-size="14">奇数：small 多 1</text><text x="210" y="135" text-anchor="middle" font-size="13" fill="var(--text-muted)">median = small 堆顶</text></g><g data-hotspot="hs-even"><rect x="400" y="70" width="300" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="550" y="105" text-anchor="middle" font-size="14">偶数：两堆相等</text><text x="550" y="135" text-anchor="middle" font-size="13" fill="var(--text-muted)">median = (顶+顶)/2</text></g><g data-hotspot="hs-empty"><rect x="200" y="220" width="360" height="50" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="380" y="250" text-anchor="middle" font-size="13">空数据流：返回空值并提示</text></g><g data-hotspot="hs-formula"><text x="380" y="320" text-anchor="middle" font-size="14" fill="var(--text-muted)">查询只读堆顶，O(1) 完成</text></g></svg>`,
          hotspots: [
            {
              id: "hs-odd",
              title: "奇数个元素",
              detail: "small 比 large 多 1 时，总数为奇数，中位数就是 small 的堆顶；它不需要访问 large，也不需要遍历任何元素，因此查询是常数时间。",
            },
            {
              id: "hs-even",
              title: "偶数个元素",
              detail: "两堆大小相等时，总数为偶数，中位数是 (small 堆顶 + large 堆顶) / 2；结果可能是小数，例如 1.5 或 2.5，不能把除法省略成整数。",
            },
            {
              id: "hs-empty",
              title: "空数据流",
              detail: "题面保证查询时至少有一个元素，但演示代码仍保留空堆分支：返回空值并给出提示，而不是抛出异常。",
            },
            {
              id: "hs-formula",
              title: "查询复杂度",
              detail: "两种公式都只读取堆顶，不涉及堆的调整，因此 findMedian 是 O(1)；真正的代价全部集中在插入时的 O(log n) 重平衡，这也是双堆结构最大的优势。",
            },
          ],
        },
      ],
    },
    {
      id: "fig2",
      title: "运行中位数折线与有序数组对照",
      instruction: "点击折线上的点或有序数组中的元素，查看每一步的中位数；切换“折线走势 / 有序数组”视角，并用图例开关控制显示。",
      caption: "同一串操作下，双堆查询与有序数组查询得到完全相同的中位数序列。",
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      svgModes: [
        {
          id: "mode-curve",
          label: "中位数折线",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="中位数折线"><line x1="70" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><line x1="70" y1="40" x2="70" y2="300" stroke="var(--border-color)"/><g data-hotspot="hs-point1"><circle cx="120" cy="210" r="7" fill="var(--algo-ptr-a)"/><text x="120" y="325" text-anchor="middle" font-size="12" fill="var(--text-muted)">1</text></g><g data-hotspot="hs-point2"><circle cx="260" cy="160" r="7" fill="var(--algo-ptr-b)"/><text x="260" y="325" text-anchor="middle" font-size="12" fill="var(--text-muted)">1.5</text></g><g data-hotspot="hs-point3"><circle cx="400" cy="120" r="7" fill="var(--algo-ptr-c)"/><text x="400" y="325" text-anchor="middle" font-size="12" fill="var(--text-muted)">2</text></g><g data-hotspot="hs-point4"><circle cx="540" cy="150" r="7" fill="var(--algo-done-border)"/><text x="540" y="325" text-anchor="middle" font-size="12" fill="var(--text-muted)">2.5</text></g><g data-hotspot="hs-polyline"><polyline points="120,210 260,160 400,120 540,150" fill="none" stroke="var(--accent)" stroke-width="3"/></g></svg>`,
          hotspots: [
            {
              id: "hs-point1",
              title: "第 1 点：中位数 1",
              detail: "加入第一个元素后 small 只有 1，中位数为 1；折线从这一点开始，之后每次插入都会让它上下移动，是整条曲线的起点。",
            },
            {
              id: "hs-point2",
              title: "第 2 点：中位数 1.5",
              detail: "加入 2 后两堆各有一个元素，取平均 (1+2)/2=1.5；折线上升，说明中位数被较大的新元素抬高，但还没有超过 2，变化是平滑的。",
            },
            {
              id: "hs-point3",
              title: "第 3 点：中位数 2",
              detail: "加入 3 后 small 多一个，中位数取 small 堆顶 2；折线继续上升，但幅度比上一点小，说明中位数正在向新值靠拢而不是突跳。",
            },
            {
              id: "hs-point4",
              title: "第 4 点：中位数 2.5",
              detail: "加入 4 后两堆再次相等，中位数是 (2+3)/2=2.5；折线缓慢变化，体现双堆结构即使插入大值也不会剧烈震荡，整体走势保持单调。",
            },
            {
              id: "hs-polyline",
              title: "折线整体走势",
              detail: "折线整体单调上升，因为测试数据递增；若插入负数或乱序值，折线会回落，但相邻点的跳变始终受控。",
            },
          ],
        },
        {
          id: "mode-sorted",
          label: "有序数组对照",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="有序数组对照"><g data-hotspot="hs-arr1"><rect x="60" y="100" width="80" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="100" y="131" text-anchor="middle" font-size="15">1</text></g><g data-hotspot="hs-arr2"><rect x="160" y="100" width="80" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="200" y="131" text-anchor="middle" font-size="15">2</text></g><g data-hotspot="hs-arr3"><rect x="260" y="100" width="80" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="300" y="131" text-anchor="middle" font-size="15">3</text></g><g data-hotspot="hs-arr4"><rect x="360" y="100" width="80" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="400" y="131" text-anchor="middle" font-size="15">4</text></g><g data-hotspot="hs-mid-pointer"><polygon points="190,170 210,170 200,185" fill="var(--algo-ptr-b)"/><text x="200" y="205" text-anchor="middle" font-size="12" fill="var(--text-muted)">mid 指向 2 与 3</text></g><g data-hotspot="hs-cost"><text x="380" y="270" text-anchor="middle" font-size="14" fill="var(--text-muted)">插入要搬移元素：O(n)；双堆只需 O(log n)</text></g></svg>`,
          hotspots: [
            {
              id: "hs-arr1",
              title: "有序数组：1",
              detail: "有序数组的第一个元素，插入时若新值更小，它会整体右移；搬移成本随数组长度线性增长，这是有序数组方案最大的瓶颈。",
            },
            {
              id: "hs-arr2",
              title: "有序数组：2",
              detail: "偶数长度时中位数取中间两个的平均，2 是左中位数；它和 3 一起构成 (2+3)/2=2.5，与双堆的两个堆顶一一对应，结果完全相同。",
            },
            {
              id: "hs-arr3",
              title: "有序数组：3",
              detail: "3 是右中位数，正好对应 small 的堆顶 2 与 large 的堆顶 3；两种结构的中位数来源完全一致，只是维护成本一个是 O(n)、一个是 O(log n)。",
            },
            {
              id: "hs-arr4",
              title: "有序数组：4",
              detail: "4 位于最右端，插入位置在末尾时不需要搬移，这是有序数组少数比较快的边界情况，但平均和最坏情况仍是线性的。",
            },
            {
              id: "hs-mid-pointer",
              title: "中位数指针",
              detail: "长度为偶数时指针停在中间两个元素之间，长度为奇数时指向正中间；下标公式是 mid = len // 2，与双堆的奇偶分支完全对应。",
            },
            {
              id: "hs-cost",
              title: "复杂度对照",
              detail: "有序数组插入 O(n)、查询 O(1)；双堆插入 O(log n)、查询 O(1)。数据量大时双堆明显更快，但代码更复杂，需要处理堆的搬运与平衡。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-two-heaps",
      title: "主解法：大小双堆维护中位数",
      kind: "trace",
      visualizerType: "hybrid-structure",
      summary:
        "该场景演示主解法：small 为大顶堆保存较小一半，large 为小顶堆保存较大一半。每次 addNum 先入 small，再把最大者送入 large，必要时补一次平衡；findMedian 只读两个堆顶。它与有序数组场景的区别在于，插入只花 O(log n)，不搬移整段数组。",
      presets: [
        { label: "常规：交替插入", value: "add 1, add 2, median, add 3, median, add 4, median", explanation: "经典序列，依次得到 1、1.5、2、2.5。" },
        { label: "边界：全部相同", value: "add 5, median, add 5, median, add 5, median", explanation: "重复值不破坏平衡，中位数恒为 5。" },
        { label: "反直觉：乱序插入", value: "add 4, add 1, add 3, median, add 2, median", explanation: "插入顺序打乱，堆顶多次互相搬运，中位数仍正确。" },
      ],
      inputHint: {
        hint: "逗号分隔的操作序列，支持 add 数字、addNum(数字)、median、findMedian()。",
        placeholder: "add 1, add 2, median",
        example: "addNum(3), findMedian",
        limits: "操作数量 1~40，数值 -100000~100000，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0295Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: {
          [lineOf(PY_T, "small, large, out")]: "两个堆加结果列表。",
          [lineOf(PY_T, "heapq.heappush(small")]: "新元素先入大顶堆。",
          [lineOf(PY_T, "heapq.heappush(large")]: "把较小一半的最大值交给 large。",
          [lineOf(PY_T, "if len(large) > len(small)")]: "large 不能比 small 多。",
          [lineOf(PY_T, "elif len(small) > len(large)")]: "奇数个元素时取 small 堆顶。",
          [lineOf(PY_T, "out.append((-small[0]")]: "偶数个元素时取两个堆顶平均。",
          [lineOf(PY_T, "return out")]: "返回所有查询结果。",
        },
        js: {
          [lineOf(JS_T, "pushHeap(small, -op[1]")]: "入小顶堆（存相反数）。",
          [lineOf(JS_T, "pushHeap(large, -popHeap(small")]: "搬运最大者。",
          [lineOf(JS_T, "if (large.length > small.length)")]: "失衡时再搬回。",
          [lineOf(JS_T, "} else if (small.length === 0)")]: "空数据流分支。",
          [lineOf(JS_T, "} else if (small.length > large.length)")]: "奇数取堆顶。",
          [lineOf(JS_T, "out.push((-small[0]")]: "偶数取平均。",
          [lineOf(JS_T, "function pushHeap")]: "堆的上浮实现。",
          [lineOf(JS_T, "function popHeap")]: "堆的下沉实现。",
        },
      },
      generateSteps: traceSteps,
      invariantText:
        "不变量：small.size == large.size 或 small.size == large.size + 1，且 small 的最大值 <= large 的最小值。",
      quizPromptCount: 2,
      ariaLabel: "双堆结构动画舞台：插入后搬运并重新平衡两个堆，查询时读取堆顶。",
    },
    {
      id: "scene-contrast-sorted",
      title: "对照：有序数组插入",
      kind: "contrast",
      visualizerType: "hybrid-structure",
      summary:
        "该场景用有序数组做对照：每次插入先线性查找位置，再把后面的元素整体右移，查询时直接取中间下标。思路直白、查询 O(1)，但插入 O(n)；与双堆的 O(log n) 插入形成鲜明对比。",
      presets: [
        { label: "常规：交替插入", value: "add 1, add 2, median, add 3, median, add 4, median", explanation: "输出与双堆一致，但每次插入都搬移数组。" },
        { label: "边界：全部相同", value: "add 5, median, add 5, median, add 5, median", explanation: "相同元素插在末尾，搬移较少。" },
        { label: "反直觉：乱序插入", value: "add 4, add 1, add 3, median, add 2, median", explanation: "乱序插入时每次都要把大量元素右移，成本明显上升。" },
      ],
      inputHint: {
        hint: "逗号分隔的操作序列，支持 add 数字、addNum(数字)、median、findMedian()。",
        placeholder: "add 1, add 2, median",
        example: "addNum(3), findMedian",
        limits: "操作数量 1~40，数值 -100000~100000，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0295Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: {
          [lineOf(PY_C, "arr, out = []")]: "有序数组与结果。",
          [lineOf(PY_C, "pos = bisect")]: "二分找插入点。",
          [lineOf(PY_C, "arr.insert(pos, op[1])")]: "插入并搬移后续元素。",
          [lineOf(PY_C, "mid = len(arr)")]: "中间下标。",
          [lineOf(PY_C, "return out")]: "返回结果。",
        },
        js: {
          [lineOf(JS_C, "let pos = 0")]: "线性查找插入点。",
          [lineOf(JS_C, "arr.splice(pos, 0, op[1])")]: "splice 插入并搬移。",
          [lineOf(JS_C, "const mid = Math.floor")]: "中间下标。",
          [lineOf(JS_C, "if (arr.length % 2 === 1)")]: "奇数直接取中间。",
          [lineOf(JS_C, "return out")]: "返回结果。",
        },
      },
      generateSteps: sortedSteps,
      invariantText:
        "不变量：数组始终升序；长度为奇数时中位数是 arr[mid]，偶数时是 arr[mid-1] 与 arr[mid] 的平均。",
      quizPromptCount: 1,
      ariaLabel: "有序数组动画舞台：定位插入点、搬移元素并读取中位数。",
    },
    {
      id: "scene-variant-curve",
      title: "变式：中位数折线走势",
      kind: "variant",
      visualizerType: "line-chart",
      summary:
        "该场景在每次操作后记录中位数，画出随时间变化的折线。它不改变算法，只把“中位数漂移”可视化：可以直观看到插入大值抬高折线、插入小值压低折线，以及平衡调整如何让跳变保持平滑。",
      presets: [
        { label: "常规：交替插入", value: "add 1, add 2, median, add 3, median, add 4, median", explanation: "折线依次经过 1、1.5、2、2.5。" },
        { label: "边界：全部相同", value: "add 5, median, add 5, median, add 5, median", explanation: "折线是一条水平线，验证重复值不引起漂移。" },
        { label: "反直觉：乱序插入", value: "add 4, add 1, add 3, median, add 2, median", explanation: "折线先降后升，体现乱序对中位数的影响。" },
      ],
      inputHint: {
        hint: "逗号分隔的操作序列，支持 add 数字、addNum(数字)、median、findMedian()。",
        placeholder: "add 1, add 2, median",
        example: "addNum(3), findMedian",
        limits: "操作数量 1~40，数值 -100000~100000，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0295Input,
      code: { py: variantPy, js: variantJs },
      lineNotes: {
        py: {
          [lineOf(PY_V, "small, large, curve")]: "曲线只记录中位数。",
          [lineOf(PY_V, "if len(large) > len(small)")]: "与主解法相同的平衡逻辑。",
          [lineOf(PY_V, "curve.append(-small[0])")]: "奇数时取堆顶。",
          [lineOf(PY_V, "return curve")]: "返回整条折线。",
        },
        js: {
          [lineOf(JS_V, "const curve = []")]: "折线数据。",
          [lineOf(JS_V, "if (large.length > small.length)")]: "平衡检查。",
          [lineOf(JS_V, "else if (small.length > large.length)")]: "奇数分支。",
          [lineOf(JS_V, "return curve")]: "返回折线。",
        },
      },
      generateSteps: curveSteps,
      invariantText:
        "不变量：折线第 k 个点等于前 k 个操作全部执行后的中位数，与双堆查询结果完全一致。",
      quizPromptCount: 1,
      ariaLabel: "折线图动画舞台：每次操作后记录中位数并观察其漂移。",
    },
  ],

  pitfalls: [
    {
      title: "把中位数写成两个堆顶之差",
      badHtml: "<p>错误做法：偶数时用 Math.abs(small[0] - large[0]) 求中位数。</p>",
      goodHtml: "<p>正确做法：偶数时取平均值 (small[0] + large[0]) / 2。</p>",
      badCode: "const median = Math.abs(small[0] - large[0]);",
      goodCode: "const median = (small[0] + large[0]) / 2;",
      why: "中位数是两个中间值的平均，不是差值；例如中间值为 2 和 3 时应得 2.5，差值却是 1。",
    },
    {
      title: "只往一个堆插入而忘记平衡",
      badHtml: "<p>错误做法：addNum 只执行 small.push(x)，从不搬运元素。</p>",
      goodHtml: "<p>正确做法：插入后把 small 堆顶送给 large，若 large 更多再送回 small。</p>",
      badCode: "small.push(x);",
      goodCode: "small.push(x);\nlarge.push(small.pop());\nif (large.length > small.length) small.push(large.pop());",
      why: "不搬运会破坏大小关系与平衡条件，堆顶不再代表中间元素，查询结果随之错误。",
    },
  ],

  interview: [
    {
      question: "如果数据流中 99% 的元素都落在某个小区间，能否优化？",
      answer:
        "可以在双堆之外维护一个值域计数或平衡树，对高频区间做桶计数，把堆操作换成 O(1) 的计数更新；但最坏情况仍需 O(log n) 的结构来定位中位数。工程上常用 Fenwick 树或有序多重集合。",
      followUp: "值域固定为 -10^5~10^5 时，用计数数组能做到多快？",
    },
    {
      question: "为什么 small 允许比 large 多 1，而不是反过来？",
      answer:
        "这只是约定：让奇数个元素时中位数直接是 small 的堆顶，查询分支更简单。反过来让 large 多 1 也完全可行，只需把查询公式对调；关键是约定必须始终一致。",
      followUp: "如果约定每次 large 多 1，findMedian 的代码要怎么改？",
    },
  ],

  quiz: [
    {
      question: "small 和 large 分别是什么堆？",
      options: ["small 是大顶堆，large 是小顶堆", "两个都是小顶堆", "small 是小顶堆，large 是大顶堆", "两个都是大顶堆"],
      answerIndex: 0,
      explanation: "small 需要快速取较小一半的最大值，large 需要取较大一半的最小值。",
    },
    {
      question: "偶数个元素时中位数怎么算？",
      options: ["(small 堆顶 + large 堆顶) / 2", "small 堆顶 - large 堆顶", "large 堆顶", "任意一个堆顶"],
      answerIndex: 0,
      explanation: "两个堆顶就是排序后中间的两个元素。",
    },
    {
      question: "addNum 的时间复杂度是？",
      options: ["O(log n)", "O(1)", "O(n)", "O(n log n)"],
      answerIndex: 0,
      explanation: "最多三次堆操作，每次 O(log n)。",
    },
    {
      question: "为什么不能只用一个堆？",
      options: ["一个堆只能取一端，无法同时得到中间的两个元素", "一个堆不能存负数", "一个堆的空间是 O(n²)", "一个堆不支持重复值"],
      answerIndex: 0,
      explanation: "中位数位于中间，需要两侧的极值，所以要用方向相反的两个堆。",
    },
  ],

  relatedProblems: [
    { id: "lc0215", title: "数组中的第 K 个最大元素", reason: "同属堆/快速选择母题，都是维护一部分极值来定位第 k 个元素。" },
    { id: "lc0347", title: "前 K 个高频元素", reason: "同样用堆维护候选集合，只是比较键换成了频率。" },
  ],

  relatedTopicIds: ["10-heap"],
};

export default PROBLEM_DATA;
