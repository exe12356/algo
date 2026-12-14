/* ==========================================================================
   lc0215.js — LeetCode Hot 100 内容模块（数组中的第 K 个最大元素）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function fail(message) {
  return { ok: false, error: message };
}

function parseLc0215Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return fail("请输入“逗号分隔的整数 | k”，例如：3,2,1,5,6,4 | 2");
    }
    if (s.length > 200) {
      return fail("输入过长：数组最多 30 个整数，k 只写一个正整数。");
    }
    const parts = s.split("|");
    if (parts.length !== 2) {
      return fail("格式错误：请用 “|” 分隔数组与 k，例如：3,2,1,5,6,4 | 2");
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
    if (k < 1 || k > nums.length) {
      return fail(`k=${k} 越界：必须满足 1 ≤ k ≤ ${nums.length}。`);
    }
    return { ok: true, data: { nums, k } };
  } catch (e) {
    return fail("输入格式有误，请按 “数组 | k” 的形式书写。");
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

function heapTreeVisual(heap, opts) {
  const o = opts || {};
  const nodes = heap.map((value, idx) => ({
    id: "n" + idx,
    label: String(value),
    parentId: idx === 0 ? null : "n" + Math.floor((idx - 1) / 2),
    side: idx === 0 ? null : idx % 2 === 1 ? "left" : "right",
    state: idx === o.compareIdx ? "swap" : idx === 0 ? "active" : idx === o.doneIdx ? "done" : "idle",
    badge: idx === 0 ? "堆顶" : `#${idx}`,
  }));
  return {
    type: "tree",
    nodes,
    sidePanel: [
      { title: "堆数组", items: heap.map(String) },
      { title: "门槛", items: [`k=${o.k || 0}`, `size=${heap.length}`] },
      { title: "说明", items: [o.note || ""] },
    ],
  };
}

function quickVisual(nums, lo, hi, p, i, pivot, opts) {
  const o = opts || {};
  return {
    type: "array",
    mode: "cells",
    items: nums.map((v, idx) => ({
      value: v,
      state:
        idx === i
          ? "swap"
          : idx === p
            ? "active"
            : idx === hi
              ? "error"
              : idx >= lo && idx <= hi
                ? "idle"
                : "done",
    })),
    pointers: [
      { index: lo, name: "lo", color: "a" },
      { index: hi, name: "hi", color: "b" },
      p >= lo && p <= hi ? { index: p, name: "p", color: "c" } : null,
      i >= lo && i <= hi ? { index: i, name: "i", color: "a" } : null,
    ].filter(Boolean),
    auxRows: [
      { title: "pivot", items: [String(pivot)] },
      { title: "target", items: [String(o.target)] },
      { title: "已锁定", items: o.locked || [] },
    ],
  };
}

/* ------------------------------ 主解法 trace：大小为 K 的小顶堆 ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums;
  const k = data.k;
  const steps = [];
  const heap = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：空的小顶堆",
    description: `数组 [${nums.join(", ")}]，k = ${k}。准备一个只保留“最大的 k 个数”的小顶堆：堆顶是这 k 个数里最小的，也就是第 k 大。`,
    codeLines: { py: [2, 4], js: [2] },
    variables: [
      { name: "nums", value: `[${nums.join(", ")}]`, changed: true },
      { name: "k", value: String(k), changed: true },
      { name: "heap", value: "[]", changed: true },
    ],
    visual: heapTreeVisual(heap, { k, note: "空堆" }),
    invariant: "不变量：堆中始终保存当前见过的最大的至多 k 个数，堆顶是其中最小者。",
  });

  for (let x = 0; x < nums.length; x += 1) {
    const value = nums[x];
    heap.push(value);
    push({
      title: `读入 ${value}，放到堆尾`,
      description: `处理 nums[${x}] = ${value}：先把它追加到堆数组末尾，堆大小变为 ${heap.length}；接着从末尾向上调整，恢复小顶堆性质。`,
      codeLines: { py: [25, 26, 27], js: [31, 32] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "value", value: String(value), changed: true },
        { name: "heap", value: `[${heap.join(", ")}]`, changed: true },
        { name: "size", value: String(heap.length), changed: true },
      ],
      visual: heapTreeVisual(heap, { k, compareIdx: heap.length - 1, note: "插入堆尾" }),
    });

    let i = heap.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      const childVal = heap[i];
      const parentVal = heap[parent];
      push({
        title: `上浮比较：父 ${parentVal} 与子 ${childVal}`,
        description: `下标 ${i} 的父节点是 ${parent}：父值 ${parentVal}，子值 ${childVal}；${parentVal > childVal ? "父大于子，需要交换" : "父不大于子，堆性质已满足，停止上浮"}。`,
        codeLines: { py: [5, 6, 7], js: [6] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "parent", value: String(parent), changed: true },
          { name: "父值", value: String(parentVal), changed: true },
          { name: "子值", value: String(childVal), changed: true },
        ],
        visual: heapTreeVisual(heap, { k, compareIdx: i, note: "上浮比较" }),
      });
      if (parentVal <= childVal) break;
      heap[parent] = childVal;
      heap[i] = parentVal;
      i = parent;
      push({
        title: `交换后继续：i = ${i}`,
        description: `交换父子后堆数组为 [${heap.join(", ")}]，较小的 ${childVal} 上移到下标 ${parent}；继续检查新的父节点，直到 i = 0 或父不大于子。`,
        codeLines: { py: [9, 10], js: [8, 9] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "heap", value: `[${heap.join(", ")}]`, changed: true },
        ],
        visual: heapTreeVisual(heap, { k, compareIdx: i, note: "交换完成" }),
      });
    }

    if (heap.length > k) {
      const top = heap[0];
      push({
        title: `堆大小 ${heap.length} > k=${k}，弹出堆顶 ${top}`,
        description: `现在堆里有 ${heap.length} 个数，超过门槛 k=${k}；堆顶 ${top} 是这些数里最小的，也就是第 k+1 大，必须淘汰，它不可能再进入前 k。`,
        codeLines: { py: [28, 29], js: [33] },
        variables: [
          { name: "堆顶", value: String(top), changed: true },
          { name: "size", value: String(heap.length), changed: true },
          { name: "k", value: String(k), changed: false },
        ],
        visual: heapTreeVisual(heap, { k, doneIdx: 0, note: "准备弹出堆顶" }),
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `为什么超过 k 个时弹出的偏偏是堆顶 ${top}？`,
              options: ["小顶堆的堆顶是当前 k+1 个数里最小的，正好是第 k+1 大", "堆顶是最后插入的数", "堆顶是最大的数，必须淘汰"],
              answerIndex: 0,
              explanation: `小顶堆保证堆顶最小；保留 k 个数时，最小的那个排在第 k 名之外，所以淘汰堆顶就能留下最大的 k 个。`,
            },
      });
      quizPlaced = true;

      const last = heap.pop();
      if (heap.length > 0) {
        heap[0] = last;
        push({
          title: `末尾 ${last} 移到堆顶，准备下沉`,
          description: `弹出堆顶后把末尾元素 ${last} 放到下标 0，堆大小回到 ${heap.length}；它可能比孩子大，需要向下调整。`,
          codeLines: { py: [30, 31], js: [34] },
          variables: [
            { name: "last", value: String(last), changed: true },
            { name: "heap", value: `[${heap.join(", ")}]`, changed: true },
            { name: "size", value: String(heap.length), changed: true },
          ],
          visual: heapTreeVisual(heap, { k, compareIdx: 0, note: "下沉起点" }),
        });

        let d = 0;
        while (true) {
          const l = 2 * d + 1;
          const r = l + 1;
          let m = d;
          if (l < heap.length && heap[l] < heap[m]) m = l;
          if (r < heap.length && heap[r] < heap[m]) m = r;
          push({
            title:
              m === d
                ? `下沉检查：${heap[d]} 不大于孩子，停止`
                : `下沉：${heap[d]} 与更小的孩子 ${heap[m]} 交换`,
            description:
              m === d
                ? `下标 ${d} 的值 ${heap[d]} 与孩子比较后仍是最小，小顶堆性质恢复，停止下沉。`
                : `下标 ${d} 的值 ${heap[d]} 比孩子下标 ${m} 的值 ${heap[m]} 大，交换两者以恢复小顶堆；交换后继续检查新的位置。`,
            codeLines: { py: [14, 15, 16, 17, 18, 19, 22, 23], js: [18, 19, 20, 21, 22, 23, 24, 25, 26] },
            variables: [
              { name: "d", value: String(d), changed: true },
              { name: "孩子", value: String(m), changed: true },
              { name: "heap", value: `[${heap.join(", ")}]`, changed: true },
            ],
            visual: heapTreeVisual(heap, { k, compareIdx: m, note: m === d ? "下沉结束" : "下沉交换" }),
          });
          if (m === d) break;
          const tmp = heap[d];
          heap[d] = heap[m];
          heap[m] = tmp;
          d = m;
        }
      }
    }
  }

  push({
    title: `完成：堆顶 ${heap[0]} 就是第 ${k} 大`,
    description: `全部 ${nums.length} 个数处理完毕，堆中保留了最大的 ${k} 个：[${heap.join(", ")}]；小顶堆的堆顶 ${heap[0]} 是其中最小的，也就是整个数组第 ${k} 大。`,
    codeLines: { py: [32], js: [35] },
    variables: [
      { name: "heap", value: `[${heap.join(", ")}]`, changed: true },
      { name: "答案", value: String(heap[0]), changed: true },
    ],
    visual: heapTreeVisual(heap, { k, note: "完成" }),
  });

  push({
    title: "不变量回顾",
    description: `每一步结束后，堆中都是已处理元素里最大的至多 ${k} 个数，堆顶是其中最小者；因此处理完全部元素后，堆顶就是第 ${k} 大，时间 O(n log k)，空间 O(${k})。`,
    codeLines: { py: [4], js: [2] },
    variables: [
      { name: "时间复杂度", value: "O(n log k)", changed: false },
      { name: "空间复杂度", value: `O(${k})`, changed: false },
    ],
    visual: heapTreeVisual(heap, { k, note: "不变量" }),
    invariant: "不变量：堆保存最大的至多 k 个数，堆顶即第 k 大。",
  });

  return steps;
}

/* ------------------------------ 对照：快速选择 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const k = data.k;
  const target = nums.length - k;
  const steps = [];
  let lo = 0;
  let hi = nums.length - 1;
  let answer = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：升序目标下标",
    description: `第 ${k} 大等价于升序排序后的下标 target = n - k = ${nums.length} - ${k} = ${target}；快速选择只需要让 target 位置上的元素就位，不必完整排序。`,
    codeLines: { py: [2, 3], js: [2, 3, 4] },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "lo", value: String(lo), changed: true },
      { name: "hi", value: String(hi), changed: true },
    ],
    visual: quickVisual(nums, lo, hi, lo, -1, nums[hi], { target }),
  });

  let guard = 0;
  while (lo <= hi && guard < 20) {
    guard += 1;
    const pivot = nums[hi];
    push({
      title: `区间 [${lo}, ${hi}]，pivot = ${pivot}`,
      description: `当前考察区间是下标 ${lo} 到 ${hi}，取最右元素 ${pivot} 作为基准；目标下标 ${target} 仍在这个区间内。`,
      codeLines: { py: [4, 5], js: [5, 6] },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
        { name: "pivot", value: String(pivot), changed: true },
      ],
      visual: quickVisual(nums, lo, hi, lo, -1, pivot, { target }),
    });

    let p = lo;
    for (let i = lo; i < hi; i += 1) {
      const smaller = nums[i] < pivot;
      push({
        title: `比较 nums[${i}] = ${nums[i]} 与 pivot ${pivot}`,
        description: `扫描下标 ${i}：${nums[i]} ${smaller ? "小于" : "不小于"}基准 ${pivot}，${smaller ? `因此与 nums[${p}] = ${nums[p]} 交换，p 右移到 ${p + 1}` : "留在右侧，p 不动"}。`,
        codeLines: { py: [7, 8], js: [8, 9] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "p", value: String(p), changed: smaller },
          { name: "nums[i]", value: String(nums[i]), changed: true },
          { name: "pivot", value: String(pivot), changed: false },
        ],
        visual: quickVisual(nums, lo, hi, p, i, pivot, { target, locked: answer === null ? [] : [String(answer)] }),
      });
      if (smaller) {
        const tmp = nums[p];
        nums[p] = nums[i];
        nums[i] = tmp;
        p += 1;
        push({
          title: `交换完成：p = ${p}`,
          description: `交换后 nums[${p - 1}] = ${nums[p - 1]}，小于基准的元素都被聚到左边；p 指向下一个待放置位置。`,
          codeLines: { py: [9, 10], js: [10, 11] },
          variables: [
            { name: "p", value: String(p), changed: true },
            { name: "nums", value: `[${nums.join(", ")}]`, changed: true },
          ],
          visual: quickVisual(nums, lo, hi, p, i, pivot, { target }),
        });
      }
    }

    const tmp = nums[p];
    nums[p] = nums[hi];
    nums[hi] = tmp;
    push({
      title: `基准归位：pivot ${pivot} 放到下标 ${p}`,
      description: `把基准换到 p = ${p} 的位置，此时它左边都小于它、右边都不小于它；基准的最终位置就是 ${p}。`,
      codeLines: { py: [11], js: [14] },
      variables: [
        { name: "p", value: String(p), changed: true },
        { name: "nums", value: `[${nums.join(", ")}]`, changed: true },
      ],
      visual: quickVisual(nums, lo, hi, p, -1, pivot, { target }),
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `基准归位到 p = ${p} 后，下一步应该看哪边？`,
            options: [`把 ${p} 与 target ${target} 比较，决定收缩哪一侧`, "两边都继续递归", "直接返回 nums[0]"],
            answerIndex: 0,
            explanation: `p 是基准的最终位置：若 p == target 答案就是它；p < target 说明答案在右边，p > target 在左边，每次只需处理一侧。`,
          },
    });
    quizPlaced = true;

    if (p === target) {
      answer = nums[p];
      push({
        title: `命中 target：答案 ${answer}`,
        description: `p = ${p} 正好等于目标下标 ${target}，nums[${p}] = ${answer} 就是第 ${k} 大，快速选择提前结束，无需继续排序。`,
        codeLines: { py: [12, 13], js: [15] },
        variables: [
          { name: "p", value: String(p), changed: true },
          { name: "答案", value: String(answer), changed: true },
        ],
        visual: quickVisual(nums, lo, hi, p, -1, nums[p], { target, locked: [String(answer)] }),
      });
      break;
    } else if (p < target) {
      lo = p + 1;
      push({
        title: `p=${p} < target=${target}，只保留右半区`,
        description: `基准位置 ${p} 在目标左侧，答案一定在 [${lo}, ${hi}] 中；左半区整体丢弃，lo 更新为 ${lo}。`,
        codeLines: { py: [14, 15], js: [16] },
        variables: [
          { name: "lo", value: String(lo), changed: true },
          { name: "hi", value: String(hi), changed: false },
        ],
        visual: quickVisual(nums, lo, hi, lo, -1, nums[hi], { target }),
      });
    } else {
      hi = p - 1;
      push({
        title: `p=${p} > target=${target}，只保留左半区`,
        description: `基准位置 ${p} 在目标右侧，答案一定在 [${lo}, ${hi}] 中；右半区整体丢弃，hi 更新为 ${hi}。`,
        codeLines: { py: [16, 17], js: [17] },
        variables: [
          { name: "lo", value: String(lo), changed: false },
          { name: "hi", value: String(hi), changed: true },
        ],
        visual: quickVisual(nums, lo, hi, lo, -1, nums[hi], { target }),
      });
    }
  }

  push({
    title: `快速选择结束：答案 ${answer}`,
    description: `最终得到第 ${k} 大 = ${answer}；平均时间 O(n)，最坏 O(n²)（每次基准都极不均衡），空间 O(1)（原地分区）。`,
    codeLines: { py: [18], js: [19] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "平均时间", value: "O(n)", changed: false },
    ],
    visual: quickVisual(nums, lo, hi, -1, -1, answer, { target, locked: [String(answer)] }),
  });

  return steps;
}

/* ------------------------------ 代码 ------------------------------ */

const PY_TRACE = [
  "def find_kth_largest(nums, k):",
  "    heap = []  # 小顶堆，只保留最大的 k 个",
  "",
  "    def sift_up(i):",
  "        while i > 0:",
  "            p = (i - 1) // 2",
  "            if heap[p] <= heap[i]:",
  "                break",
  "            heap[p], heap[i] = heap[i], heap[p]",
  "            i = p",
  "",
  "    def sift_down(i):",
  "        n = len(heap)",
  "        while True:",
  "            l, r, m = 2 * i + 1, 2 * i + 2, i",
  "            if l < n and heap[l] < heap[m]:",
  "                m = l",
  "            if r < n and heap[r] < heap[m]:",
  "                m = r",
  "            if m == i:",
  "                break",
  "            heap[i], heap[m] = heap[m], heap[i]",
  "            i = m",
  "",
  "    for x in nums:",
  "        heap.append(x)",
  "        sift_up(len(heap) - 1)",
  "        if len(heap) > k:",
  "            heap[0] = heap[-1]",
  "            heap.pop()",
  "            sift_down(0)",
  "    return heap[0]",
].join("\n");

const JS_TRACE = [
  "function findKthLargest(nums, k) {",
  "  const heap = []; // 小顶堆，只保留最大的 k 个",
  "  const push = (x) => {",
  "    heap.push(x);",
  "    let i = heap.length - 1;",
  "    while (i > 0 && heap[(i - 1) >> 1] > heap[i]) {",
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
  "        if (l < heap.length && heap[l] < heap[m]) m = l;",
  "        if (r < heap.length && heap[r] < heap[m]) m = r;",
  "        if (m === i) break;",
  "        [heap[i], heap[m]] = [heap[m], heap[i]];",
  "        i = m;",
  "      }",
  "    }",
  "    return top;",
  "  };",
  "  for (const x of nums) {",
  "    push(x);",
  "    if (heap.length > k) pop();",
  "  }",
  "  return heap[0];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def find_kth_largest(nums, k):",
  "    target = len(nums) - k  # 升序下标",
  "    lo, hi = 0, len(nums) - 1",
  "    while lo <= hi:",
  "        pivot = nums[hi]",
  "        p = lo",
  "        for i in range(lo, hi):",
  "            if nums[i] < pivot:",
  "                nums[p], nums[i] = nums[i], nums[p]",
  "                p += 1",
  "        nums[p], nums[hi] = nums[hi], nums[p]",
  "        if p == target:",
  "            return nums[p]",
  "        if p < target:",
  "            lo = p + 1",
  "        else:",
  "            hi = p - 1",
  "    return -1",
].join("\n");

const JS_CONTRAST = [
  "function findKthLargest(nums, k) {",
  "  const target = nums.length - k;",
  "  let lo = 0;",
  "  let hi = nums.length - 1;",
  "  while (lo <= hi) {",
  "    const pivot = nums[hi];",
  "    let p = lo;",
  "    for (let i = lo; i < hi; i += 1) {",
  "      if (nums[i] < pivot) {",
  "        [nums[p], nums[i]] = [nums[i], nums[p]];",
  "        p += 1;",
  "      }",
  "    }",
  "    [nums[p], nums[hi]] = [nums[hi], nums[p]];",
  "    if (p === target) return nums[p];",
  "    if (p < target) lo = p + 1;",
  "    else hi = p - 1;",
  "  }",
  "  return -1;",
  "}",
].join("\n");

const PROBLEM_DATA = {
  id: "lc0215",
  number: 215,
  order: 74,
  title: "数组中的第 K 个最大元素",
  difficulty: "中等",
  categoryId: "heap",
  estimatedTime: "30~50 分钟",
  signals: ["第 K 大", "大小为 K 小顶堆", "快速选择", "排序"],
  tags: ["堆", "优先队列", "数组", "分治"],
  relatedTopicIds: ["10-heap"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0215",
  hrefHot: "problem.html?id=lc0215",
  dataFile: "hot100/data/lc0215.js",
  oneLiner: "维护大小为 k 的小顶堆，堆顶就是第 k 大；或用快速选择只分区一侧。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组和一个整数 k，请找出数组中第 k 大的元素。注意是排序后的第 k 大，而不是第 k 个不同的值：重复元素各占一个名次。</p><p>例如 [3,2,1,5,6,4] 中排序后是 [6,5,4,3,2,1]，第 2 大是 5。题目允许修改数组顺序（快速选择会原地交换），但必须返回正确的值。</p>",
    examples: [
      {
        input: "3,2,1,5,6,4 | 2",
        output: "5",
        explanation: "降序为 6、5、4、3、2、1，第 2 个是 5。",
      },
      {
        input: "3,3,3,3 | 2",
        output: "3",
        explanation: "全部相同，第 2 大仍是 3；堆中始终保留两个 3。",
      },
      {
        input: "5,1,3 | 1",
        output: "5",
        explanation: "第 1 大就是最大值 5，k=1 时小顶堆只保留 1 个元素。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：数组越长，排序与堆的差距越明显。",
      "1 ≤ k ≤ nums.length：k 合法保证一定有答案；k=1 是最大值，k=n 是最小值。",
      "-10⁴ ≤ nums[i] ≤ 10⁴：允许负数，比较时不能用 0 当哨兵。",
      "元素可以重复：第 k 大按排序名次计数，重复值不合并。",
    ],
    terms: [
      "第 k 大：降序排列后第 k 个元素（从 1 开始数）。",
      "小顶堆：父节点不大于孩子，堆顶是全局最小值。",
      "门槛堆：只保留 k 个元素的小顶堆，堆顶即第 k 大。",
      "快速选择：借用快排分区，只递归目标所在的一侧。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“第 k 大”不需要完整排序：维护 k 个候选，或只对一个分区继续，都是常见信号。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>小顶堆里始终是当前最大的 k 个数，堆顶是其中最小的，也就是第 k 大；快速选择则保证目标下标所在区间不断缩小。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>数据流或 n 很大时用大小为 k 的堆（O(n log k)）；允许原地修改时用快速选择（平均 O(n)）。</p>",
  ],

  analogyHtml:
    "<p>生活类比：赛场上只发 k 张晋级卡。每来一位选手，就把他放进只有 k 个座位的候补区；座位满了以后，候补区里最弱的那位被请出去。等所有人都比完，候补区最弱的那个恰好就是第 k 名。</p><ul><li>候补区 = 小顶堆。</li><li>最弱座位 = 堆顶。</li><li>请出最弱者 = 超过 k 个时弹出堆顶。</li></ul><p>配合第 1 张交互图“大小为 K 的门槛堆”观察堆的形状变化。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：完整排序</div><div class=\"compare-body\"><ul><li>把数组整体排序后取 nums[n-k]，时间 O(n log n)，还要搬动所有元素。</li><li>当 n 很大、k 很小时，为了第 k 名却排了全部数据。</li><li>空间取决于排序实现，可能额外 O(n)。</li></ul><div class=\"compare-highlight\">冗余来源：只需要确认 k 个名次，却整理了全部顺序。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 堆 / 快速选择</div><div class=\"compare-body\"><ul><li>大小为 k 的小顶堆：O(n log k)，适合流式数据。</li><li>快速选择：平均 O(n)，原地分区。</li><li>两者都只维护“必要的信息”。</li></ul><div class=\"compare-highlight\">优化依据：第 k 大只依赖一部分元素，无需全局有序。</div></div></div>",

  insightHtml:
    "<p>核心思想一（堆）：保留“最大的 k 个数”这个集合，并让小顶堆的堆顶始终是集合最小值。新元素进来先入堆，超过 k 个就弹出堆顶；处理完毕，堆顶就是第 k 大。</p><p>核心思想二（快速选择）：快排分区后，基准的最终位置 p 是确定的。若 p == target 直接返回；p &lt; target 只处理右半区；p &gt; target 只处理左半区。每次平均砍掉一半，总期望代价 O(n)。</p><p>公式：target = n - k 是第 k 大在升序数组中的下标；堆顶则是小顶堆的最小值。</p>",
  proofHtml:
    "<p>堆的正确性：初始化堆为空。每次加入新元素后，若堆大小超过 k，弹出堆顶（当前 k+1 个里最小的），剩下的必然是最大的 k 个；归纳可知处理完所有元素后堆中就是全局最大的 k 个，堆顶是其中最小者，即第 k 大。</p><p>快速选择的正确性：分区保证基准左侧都小于它、右侧都不小于它，所以基准位置 p 是最终位置。目标 target 若等于 p 立即命中；否则只可能在 p 的某一侧，丢弃另一侧不会丢掉答案。区间最终收缩到 target，返回值正确。</p><p>终止：堆版本遍历 n 个元素；快速选择每次区间至少缩小 1，最坏 O(n²)，平均 O(n)。</p>",

  walkthroughHtml:
    "<ol><li>[3,2,1,5,6,4]，k=2，heap=[]。</li><li>入 3：heap=[3]；入 2：上浮后 heap=[2,3]。</li><li>入 1：heap=[1,3,2]，size=3 &gt; 2，弹出 1，末尾 2 移到堆顶，heap=[2,3]。</li><li>入 5：heap=[2,3,5]，弹 2，heap=[3,5]。</li><li>入 6：heap=[3,5,6]，弹 3，heap=[5,6]。</li><li>入 4：heap=[4,6,5]，弹 4，heap=[5,6]。</li><li>最终堆顶 5 就是第 2 大；全程堆大小不超过 2。</li></ol>",

  complexity: {
    time: "O(n log k)（堆）；平均 O(n)（快速选择）",
    space: "O(k)（堆）；O(1)（快速选择）",
    best: "O(n)",
    worst: "O(n log k)；快速选择最坏 O(n²)",
    amortized: "每次堆操作 O(log k)",
    reason: "堆版本每个元素入堆一次、最多弹出一次，每次调整高度不超过 log k；快速选择每轮分区 O(区间长度)，期望区间折半。",
    prerequisites: ["二叉堆", "分区"],
    signals: ["第 K 大", "大小为 K 的堆", "快速选择"],
  },

  figures: [
    {
      id: "fig-215-gate-heap",
      title: "大小为 K 的门槛堆",
      instruction: "切换两个视角，点击热点查看堆顶、淘汰规则与下沉过程。",
      caption: "以 [3,2,1,5,6,4]、k=2 为例：堆中始终只有 2 个数，堆顶就是第 2 大。",
      svgModes: [
        {
          id: "shape-mode",
          label: "形状视角：完全二叉树",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="门槛堆形状">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="root" tabindex="0" role="button">
<circle cx="380" cy="80" r="34" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="380" y="86" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
<text x="380" y="130" text-anchor="middle" font-size="11" fill="var(--text-secondary)">堆顶 = 第 2 大</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-child" tabindex="0" role="button">
<circle cx="270" cy="180" r="30" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
<text x="270" y="186" text-anchor="middle" font-size="14" fill="var(--text-primary)">6</text>
<text x="270" y="224" text-anchor="middle" font-size="11" fill="var(--text-secondary)">左孩子（下标 1）</text>
</g>
<g class="diagram-hotspot" data-hotspot="array-map" tabindex="0" role="button">
<rect x="420" y="150" width="300" height="80" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="570" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">数组表示：[5, 6]</text>
<text x="570" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">父 i → 孩子 2i+1、2i+2</text>
<text x="570" y="218" text-anchor="middle" font-size="11" fill="var(--text-secondary)">完全二叉树与数组一一对应</text>
</g>
<g class="diagram-hotspot" data-hotspot="size-k" tabindex="0" role="button">
<rect x="40" y="260" width="320" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="200" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">堆大小 ≤ k = 2</text>
<text x="200" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">超过就弹出堆顶</text>
</g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0" role="button">
<rect x="400" y="260" width="320" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="560" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">答案 = heap[0] = 5</text>
<text x="560" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">无需完整排序</text>
</g>
</svg>`,
          hotspots: [
            { id: "root", title: "堆顶", detail: "小顶堆的堆顶是堆中最小值；当堆恰好保存最大的 k 个数时，堆顶就是第 k 大，也就是最终答案 5。", relatedFrame: "trace" },
            { id: "left-child", title: "左孩子", detail: "数组下标 1 是堆顶的左孩子，值 6 大于父 5，满足小顶堆性质；若孩子更小就要下沉交换。", relatedFrame: "trace" },
            { id: "array-map", title: "数组映射", detail: "完全二叉树可以直接存数组：下标 i 的孩子是 2i+1 与 2i+2，父节点是 (i-1)/2，不需要指针。", relatedFrame: "trace" },
            { id: "size-k", title: "门槛 k", detail: "堆大小永远不会超过 k=2：一旦插入后变成 3 个，就弹出堆顶，保证只留下最大的 2 个。", relatedFrame: "trace" },
            { id: "answer", title: "答案", detail: "全部元素处理完后直接返回 heap[0]；不需要再排序，也不关心中间弹出过哪些值。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "evict-mode",
          label: "淘汰视角：弹顶与下沉",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="弹顶与下沉">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="new-x" tabindex="0" role="button">
<rect x="40" y="40" width="330" height="84" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">新元素 4 入堆</text>
<text x="205" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">heap 从 [5,6] 变 [4,6,5]</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop-top" tabindex="0" role="button">
<rect x="390" y="40" width="330" height="84" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="555" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">size=3 &gt; k=2，弹出 4</text>
<text x="555" y="92" text-anchor="middle" font-size="11" fill="var(--text-secondary)">4 是 3 个数里最小的</text>
</g>
<g class="diagram-hotspot" data-hotspot="move-last" tabindex="0" role="button">
<rect x="40" y="144" width="680" height="70" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="172" text-anchor="middle" font-size="13" fill="var(--text-primary)">末尾 5 移到堆顶：heap = [5, 6]</text>
<text x="380" y="196" text-anchor="middle" font-size="11" fill="var(--text-secondary)">末尾元素不一定是最大值，必须下沉调整</text>
</g>
<g class="diagram-hotspot" data-hotspot="sift-down" tabindex="0" role="button">
<rect x="40" y="234" width="680" height="92" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">下沉：比较自己与两个孩子，与更小者交换</text>
<text x="380" y="286" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[5,6] 中 5 小于孩子 6，不再交换</text>
<text x="380" y="308" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最多走树高 log k 步</text>
</g>
</svg>`,
          hotspots: [
            { id: "new-x", title: "新元素入堆", detail: "4 入堆后数组是 [4,6,5]，堆顶变成 4；此时元素个数超过 k=2，必须淘汰一个。", relatedFrame: "trace" },
            { id: "pop-top", title: "弹出堆顶", detail: "堆顶 4 是 3 个数里最小的，也就是第 3 大，不可能是第 2 大，所以弹出它。", relatedFrame: "trace" },
            { id: "move-last", title: "末尾补位", detail: "弹出堆顶后把末尾的 5 移到下标 0，得到 [5,6]；这个值可能比孩子大，需要下沉修正。", relatedFrame: "trace" },
            { id: "sift-down", title: "下沉", detail: "从下标 0 开始比较自己与两个孩子，本轮 5 小于 6，无需交换；若孩子更小则交换并继续向下，最多 log k 层。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
    },
    {
      id: "fig-215-heap-vs-quick",
      title: "小顶堆 vs 快速选择",
      instruction: "拖动前后对比滑杆，或切换视角，比较两种做法的取舍。",
      caption: "堆适合流式数据、稳定 O(n log k)；快速选择平均 O(n)，但最坏会退化。",
      svgModes: [
        {
          id: "heap-mode",
          label: "堆：维护 k 个候选",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="堆方案">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="heap-online" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">流式友好：来一个处理一个</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不需要保存全部数据，只要 k 个候选</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-cost" tabindex="0" role="button">
<rect x="40" y="134" width="330" height="84" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间 O(n log k)</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每次调整高度 ≤ log k</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-space" tabindex="0" role="button">
<rect x="390" y="134" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(k)</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只需 k 个元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="heap-stable" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏仍是 O(n log k)</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不依赖输入顺序，表现稳定</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">适合 n 很大或数据不断到来的场景</text>
</g>
</svg>`,
          hotspots: [
            { id: "heap-online", title: "流式处理", detail: "堆版本来一个数处理一个，不需要一次性拿到全部数组；这也是“数据流中位数”等题的基础。", relatedFrame: "trace" },
            { id: "heap-cost", title: "时间", detail: "每个元素入堆一次、最多弹出一次，每次 O(log k)；总共 O(n log k)。", relatedFrame: "trace" },
            { id: "heap-space", title: "空间", detail: "只保留 k 个候选，空间 O(k)；k 远小于 n 时非常省内存。", relatedFrame: "trace" },
            { id: "heap-stable", title: "稳定性", detail: "无论输入如何排列，堆版本都是 O(n log k)，没有最坏退化问题。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "quick-mode",
          label: "快速选择：只分区一侧",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="快速选择">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="partition" tabindex="0" role="button">
<rect x="40" y="44" width="680" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="72" text-anchor="middle" font-size="13" fill="var(--text-primary)">分区后基准位置 p 是最终位置</text>
<text x="380" y="96" text-anchor="middle" font-size="11" fill="var(--text-secondary)">p 与 target 比较，只保留一侧</text>
</g>
<g class="diagram-hotspot" data-hotspot="discard" tabindex="0" role="button">
<rect x="40" y="134" width="330" height="84" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">平均 O(n)</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n + n/2 + n/4 … = 2n</text>
</g>
<g class="diagram-hotspot" data-hotspot="in-place" tabindex="0" role="button">
<rect x="390" y="134" width="330" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(1)</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">原地交换，不额外开堆</text>
</g>
<g class="diagram-hotspot" data-hotspot="worst-case" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="86" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏 O(n²)：基准总是极不均衡</text>
<text x="380" y="292" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例如已排序数组固定取最右元素</text>
<text x="380" y="312" text-anchor="middle" font-size="11" fill="var(--text-secondary)">随机化基准可避免</text>
</g>
</svg>`,
          hotspots: [
            { id: "partition", title: "分区", detail: "以最右元素为基准分区，基准归位后位置 p 就是它在最终排序中的下标。", relatedFrame: "contrast" },
            { id: "discard", title: "平均代价", detail: "每轮只处理目标所在的一侧，期望区间长度折半：n + n/2 + n/4 + … = 2n，因此平均 O(n)。", relatedFrame: "contrast" },
            { id: "in-place", title: "原地", detail: "所有交换都在原数组内完成，不需要额外堆或辅助数组，空间 O(1)。", relatedFrame: "contrast" },
            { id: "worst-case", title: "最坏情况", detail: "已排序数组且固定取最右为基准时，每次只缩小 1 个元素，退化成 O(n²)；随机选基准或三数取中可大幅降低概率。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "小顶堆：O(n log k)",
        afterLabel: "快速选择：平均 O(n)",
        sliderLabel: "拖动滑杆对比两种方案的复杂度与适用场景",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"堆方案\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">小顶堆：O(n log k) 时间，O(k) 空间</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">流式数据、k 较小、表现稳定</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"快速选择\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">快速选择：平均 O(n)，最坏 O(n²)</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">允许原地修改、追求平均性能</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-heap",
      title: "主解法 trace：大小为 K 的小顶堆",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用完全二叉树演示门槛堆：每个元素入堆后上浮，堆大小超过 k 时弹出堆顶并下沉。每帧显示堆数组、比较的下标与具体数值，并在第一次弹出时提出“为什么弹堆顶”的预测问题。与 contrast 的快速选择相比，这里不修改原数组顺序。",
      presets: [
        { label: "常规：6 个数 k=2", value: "3,2,1,5,6,4 | 2", explanation: "常规用例，答案 5；既有上浮也有多次弹顶下沉。" },
        { label: "边界：k=1", value: "5,1,3,2 | 1", explanation: "边界用例，答案 5；堆大小永远只有 1，弹出后立刻比较孩子。" },
        { label: "反直觉：全相同", value: "3,3,3,3 | 2", explanation: "反直觉用例，答案 3；相等时不交换，但超过 k 仍要弹出堆顶。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | k，例如：3,2,1,5,6,4 | 2",
        placeholder: "例如: 3,2,1,5,6,4 | 2",
        example: "3,2,1,5,6,4 | 2",
        limits: "数组 1~30 个整数，1 ≤ k ≤ 数组长度；空串、非整数、k 越界都会返回温和的中文错误。",
      },
      parseInput: parseLc0215Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          "2": "heap 是小顶堆，只保留最大的 k 个。",
          "7": "父不大于子就停止上浮。",
          "15": "下沉时在左右孩子中找更小者。",
          "28": "超过 k 个就淘汰堆顶。",
          "32": "堆顶就是第 k 大。",
        },
        js: {
          "2": "用数组表示完全二叉树。",
          "6": "上浮条件：(i-1)/2 位置更大。",
          "22": "比较左孩子。",
          "23": "比较右孩子。",
          "35": "返回堆顶。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：堆中保存当前最大的至多 k 个数，堆顶是其中最小者。",
      quizPromptCount: 1,
      ariaLabel: "小顶堆动画舞台：完全二叉树、堆数组与门槛 k 同步变化。",
    },
    {
      id: "scene-contrast-quickselect",
      title: "对照：快速选择",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示快速选择：以最右元素为基准分区，基准归位后与目标下标比较，只保留一侧继续。它与 trace 的门槛堆形成对照：前者原地修改数组、平均 O(n)，后者稳定 O(n log k) 且适合流式数据。",
      presets: [
        { label: "常规：6 个数 k=2", value: "3,2,1,5,6,4 | 2", explanation: "常规用例，答案 5；可能经历多次分区收缩。" },
        { label: "边界：k=n", value: "2,1,4 | 3", explanation: "边界用例，答案 1；k 等于长度时目标是最小值，区间不断向左收缩。" },
        { label: "反直觉：全相同", value: "7,7,7 | 2", explanation: "反直觉用例，答案 7；相等元素不会被判为小于基准，分区仍然有效。" },
      ],
      inputHint: {
        hint: "输入格式与主场景相同：逗号分隔的整数 | k",
        placeholder: "例如: 3,2,1,5,6,4 | 2",
        example: "3,2,1,5,6,4 | 2",
        limits: "数组 1~30 个整数，1 ≤ k ≤ 数组长度；非法输入返回 ok:false。",
      },
      parseInput: parseLc0215Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          "2": "第 k 大对应升序下标 n-k。",
          "5": "取最右元素作为基准。",
          "8": "小于基准的交换到左侧。",
          "11": "基准归位到 p。",
          "14": "根据 p 与 target 收缩区间。",
        },
        js: {
          "2": "target 是最终要命中的下标。",
          "9": "分区扫描。",
          "14": "基准放到最终位置。",
          "15": "命中直接返回。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：答案始终位于 [lo, hi] 内，区间外的元素已确定不在目标位置。",
      quizPromptCount: 1,
      ariaLabel: "快速选择动画舞台：数组、lo/hi/p/i 指针与 pivot 辅助行。",
    },
  ],

  pitfalls: [
    {
      title: "用了大顶堆",
      badHtml: "<p>错误做法：维护大小为 k 的大顶堆，最后堆顶是最大的，而不是第 k 大。</p>",
      goodHtml: "<p>正确做法：用小顶堆，堆顶是 k 个候选里最小的，正好是第 k 大。</p>",
      badCode: "// 大顶堆：堆顶是最大值\nif (heap.length > k) heap.pop();\nreturn heap[0]; // 得到最大值而不是第 k 大",
      goodCode: "// 小顶堆：堆顶是 k 个候选中的最小值\nif (heap.length > k) heap.pop();\nreturn heap[0];",
      why: "要淘汰的是“第 k+1 大”，它一定是最小候选，因此必须用最小堆。",
    },
    {
      title: "弹出后忘记下沉",
      badHtml: "<p>错误做法：弹出堆顶后直接把末尾元素放在堆顶，不恢复堆性质。</p>",
      goodHtml: "<p>正确做法：末尾补位后从 0 开始下沉，直到不大于两个孩子。</p>",
      badCode: "heap[0] = heap.pop();\n// 缺少 sift_down，堆顶可能不是最小值",
      goodCode: "heap[0] = heap.pop();\nsiftDown(0); // 恢复小顶堆",
      why: "末尾元素通常较大，不重排会让堆顶失去“最小值”语义，后续答案全错。",
    },
    {
      title: "快速选择把 target 算反",
      badHtml: "<p>错误做法：target 直接取 k，把第 k 大当成升序第 k 个。</p>",
      goodHtml: "<p>正确做法：target = n - k，第 k 大是升序数组的第 n-k 个下标。</p>",
      badCode: "const target = k; // 错：这是第 k 小",
      goodCode: "const target = nums.length - k; // 第 k 大的升序下标",
      why: "降序第 k 个对应升序第 n-k+1 个，下标是 n-k。",
    },
  ],

  interview: [
    {
      question: "为什么堆的大小要限制在 k，而不是全部入堆？",
      answer:
        "限制在 k 可以只用 O(k) 空间，并让每次调整高度不超过 log k；如果全部入堆再取第 k 大，空间 O(n) 且没有收益。限制大小后堆顶始终是第 k 大，处理完就能直接返回。",
      followUp: "如果 k 接近 n，堆和排序哪个更合适？",
    },
    {
      question: "快速选择最坏 O(n²) 是怎么产生的？如何规避？",
      answer:
        "当每次基准都是区间最值（例如已排序数组固定取最右），分区后只缩小 1 个元素，总代价 n + (n-1) + … = O(n²)。随机选基准、三数取中或改用 introselect 可让最坏情况接近 O(n log n)。",
      followUp: "堆版本在同样的最坏输入上表现如何？",
    },
  ],

  quiz: [
    {
      question: "门槛堆为什么必须是小顶堆？",
      options: ["堆顶是 k 个候选里最小的，正好第 k 大", "小顶堆更快", "因为数组元素都是正数"],
      answerIndex: 0,
      explanation: "超过 k 个时要淘汰最小的候选，它正是第 k+1 大；堆顶必须是最小值。",
    },
    {
      question: "堆大小超过 k 时应该？",
      options: ["弹出堆顶", "弹出堆底", "清空堆"],
      answerIndex: 0,
      explanation: "堆顶是 k+1 个候选里最小的，也就是第 k+1 大，必须淘汰。",
    },
    {
      question: "快速选择中 target 等于？",
      options: ["k", "n - k", "n + k"],
      answerIndex: 1,
      explanation: "第 k 大对应升序数组下标 n-k。",
    },
    {
      question: "堆解法的复杂度是？",
      options: ["O(n log k)", "O(n²)", "O(k log n)"],
      answerIndex: 0,
      explanation: "每个元素入堆一次，每次调整 O(log k)，总时间 O(n log k)。",
    },
  ],

  relatedProblems: [
    { id: "lc0347", reason: "前 K 个高频元素同样用大小为 k 的堆，但比较的是频率。" },
    { id: "lc0084", reason: "柱状图最大矩形也使用栈式扫描，可与快速选择的单侧收缩对照。" },
  ],
  relatedTopicIds: ["10-heap"],
};

export default PROBLEM_DATA;
