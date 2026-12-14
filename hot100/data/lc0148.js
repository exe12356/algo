/* ==========================================================================
   hot100/data/lc0148.js — LeetCode 148：排序链表（中等，链表 / 归并）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 16;

function fail(message) {
  return { ok: false, error: message };
}

/** 解析逗号分隔的整数列表。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return fail("请输入逗号分隔的节点值，例如：4,2,1,3");
    }
    const text = String(raw).trim();
    if (text === "") return fail("输入不能为空，请至少输入 1 个节点值，例如：4,2,1,3");
    if (text.length > 400) return fail(`输入过长，请最多输入 ${MAX_NODES} 个节点值。`);
    const parts = text.replace(/，/g, ",").split(",");
    const nums = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") return fail("检测到空项（连续逗号或末尾逗号），请把每个节点值写完整。");
      if (!/^-?\d+$/.test(token)) return fail(`“${token}” 不是合法整数，请只保留整数并用逗号分隔。`);
      const value = Number(token);
      if (!Number.isSafeInteger(value)) return fail(`节点值 ${token} 超出安全整数范围。`);
      nums.push(value);
    }
    if (nums.length === 0) return fail("链表至少需要 1 个节点。");
    if (nums.length > MAX_NODES) return fail(`节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。`);
    return { ok: true, data: { nums } };
  } catch (error) {
    return fail("输入格式有误，请按“逗号分隔的整数”书写。");
  }
}

/**
 * linked-list 载荷：按当前顺序 order 从左到右排列节点，
 * 节点 id 仍用原始下标，next 指针按 order 连接。
 */
function buildSortVisual(values, order, opts) {
  const o = opts || {};
  const nodes = order.map((origin, pos) => {
    let state = "idle";
    if (o.mergedEnd !== undefined && pos < o.mergedEnd) state = "done";
    if (o.leftStart !== undefined && pos >= o.leftStart && pos < o.leftEnd) state = "active";
    if (o.rightStart !== undefined && pos >= o.rightStart && pos < o.rightEnd) state = "swap";
    if (o.cursorPos === pos) state = "error";
    return {
      id: `n${origin}`,
      value: String(values[origin]),
      nextId: pos + 1 < order.length ? `n${order[pos + 1]}` : null,
      prevId: null,
      state,
      row: 0
    };
  });
  const pointers = [];
  if (o.leftPos !== undefined && o.leftPos < order.length) {
    pointers.push({ name: "left", nodeId: `n${order[o.leftPos]}`, color: "a" });
  }
  if (o.rightPos !== undefined && o.rightPos < order.length) {
    pointers.push({ name: "right", nodeId: `n${order[o.rightPos]}`, color: "b" });
  }
  if (o.tailPos !== undefined && o.tailPos < order.length) {
    pointers.push({ name: "tail", nodeId: `n${order[o.tailPos]}`, color: "c" });
  }
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** interval-timeline 载荷：拆分区间与合并区间两条泳道。 */
function buildIntervalVisual(values, splitIntervals, mergeIntervals, sweep, pointers) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "拆分区间",
        intervals: splitIntervals.map((it) => ({
          start: it.start,
          end: it.end,
          label: it.label,
          state: it.state || "idle"
        }))
      },
      {
        title: "合并区间",
        intervals: mergeIntervals.map((it) => ({
          start: it.start,
          end: it.end,
          label: it.label,
          state: it.state || "done"
        }))
      }
    ],
    sweepLine: sweep,
    pointers: pointers || [],
    axisLabel: "链表下标轴（归并区间）"
  };
}

/** 主场景：自底向上（宽度 1,2,4...）的两两归并。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const order = values.map((_, index) => index);
  const steps = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：先把链表拍成顺序数组",
    description: `链表 [${values.join("→")}] 共 ${n} 个节点；动画用下标数组 order=[${order.join(",")}] 表示当前顺序，next 指针按 order 依次连接，排序就是不断重排这个数组。`,
    codeLines: { py: [2, 3, 4, 7, 8], js: [2, 3, 4, 7, 8] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "order", value: order.join(","), changed: true }
    ],
    visual: buildSortVisual(values, order, {}),
    invariant: "不变量：order 是链表当前从左到右的节点下标顺序。"
  });

  push({
    title: "计划：宽度从 1 开始翻倍",
    description: `width=1 时每个 run 长 1，两两归并后 run 长 2；width=2 时再两两归并成 4……最多 ${Math.ceil(Math.log2(Math.max(1, n)))} 轮，每轮都完整扫描一遍链表。`,
    codeLines: { py: [9, 10], js: [9, 10] },
    variables: [
      { name: "width", value: "1", changed: true },
      { name: "轮数", value: String(Math.ceil(Math.log2(Math.max(1, n)))), changed: true }
    ],
    visual: buildSortVisual(values, order, {}),
    invariant: "不变量：每轮开始时，长度为 width 的 run 内部已经有序。"
  });

  for (let width = 1; width < n; width *= 2) {
    push({
      title: `第 ${Math.log2(width) + 1} 轮：width=${width}`,
      description: `把链表切成若干长 ${width} 的 run，相邻两个 run 归并成一个长 ${2 * width} 的有序段；本轮要处理 ${Math.ceil(n / (2 * width))} 对。`,
      codeLines: { py: [10, 11, 12], js: [10, 11, 12] },
      variables: [
        { name: "width", value: String(width), changed: true },
        { name: "对数", value: String(Math.ceil(n / (2 * width))), changed: true }
      ],
      visual: buildSortVisual(values, order, {}) ,
      invariant: `不变量：本轮开始前，每个长度 ${width} 的 run 都有序。`
    });

    for (let lo = 0; lo < n; lo += 2 * width) {
      const mid = Math.min(lo + width, n);
      const hi = Math.min(lo + 2 * width, n);
      if (mid >= hi) {
        push({
          title: `剩余段 [${lo}, ${hi - 1}] 不足一对：直接保留`,
          description: `从位置 ${lo} 开始只剩 ${hi - lo} 个节点，不足两个 run；它们已经有序，直接接到已合并部分后面。`,
          codeLines: { py: [27, 28], js: [27, 28] },
          variables: [
            { name: "剩余长度", value: String(hi - lo), changed: true }
          ],
          visual: buildSortVisual(values, order, { mergedEnd: lo, leftStart: lo, leftEnd: hi }),
          invariant: "不变量：剩余段内部有序。"
        });
        continue;
      }

      push({
        title: `切出左段 [${lo}, ${mid - 1}] 与右段 [${mid}, ${hi - 1}]`,
        description: `左段长度 ${mid - lo}，右段长度 ${hi - mid}；两段各自有序，接下来逐元素比较，谁小就先接谁。`,
        codeLines: { py: [12, 13, 14, 15, 18, 19, 20], js: [13, 14, 15, 16, 17] },
        variables: [
          { name: "左段", value: `[${order.slice(lo, mid).join(",")}]`, changed: true },
          { name: "右段", value: `[${order.slice(mid, hi).join(",")}]`, changed: true }
        ],
        visual: buildSortVisual(values, order, { mergedEnd: lo, leftStart: lo, leftEnd: mid, rightStart: mid, rightEnd: hi, leftPos: lo, rightPos: mid }),
        invariant: "不变量：左右两段分别有序。"
      });

      let li = lo;
      let ri = mid;
      const merged = [];
      while (li < mid || ri < hi) {
        const leftVal = li < mid ? values[order[li]] : null;
        const rightVal = ri < hi ? values[order[ri]] : null;
        const takeLeft = ri >= hi || (li < mid && leftVal <= rightVal);
        const pickPos = takeLeft ? li : ri;
        const pickVal = takeLeft ? leftVal : rightVal;
        const compareFrame = {
          title: `比较：left=${leftVal === null ? "空" : leftVal}，right=${rightVal === null ? "空" : rightVal}`,
          description: `左段当前值 ${leftVal === null ? "已取完" : leftVal}，右段当前值 ${rightVal === null ? "已取完" : rightVal}；${takeLeft ? `左值 ${leftVal} 不大于右值，取左边` : `右值 ${rightVal} 更小，取右边`}，放到合并段第 ${merged.length} 个位置。`,
          codeLines: { py: [21, 22], js: [21, 22] },
          variables: [
            { name: "left", value: leftVal === null ? "空" : String(leftVal), changed: true },
            { name: "right", value: rightVal === null ? "空" : String(rightVal), changed: true },
            { name: "已合并", value: String(merged.length), changed: false }
          ],
          visual: buildSortVisual(values, order, { mergedEnd: lo + merged.length, leftStart: lo, leftEnd: mid, rightStart: mid, rightEnd: hi, leftPos: li, rightPos: ri }),
          invariant: "不变量：合并段已按非降序排列。"
        };
        if (!quizUsed) {
          quizUsed = true;
          compareFrame.quizPrompt = {
            question: `当前 left=${leftVal === null ? "空" : leftVal}，right=${rightVal === null ? "空" : rightVal}，下一步应该取谁？`,
            options: [takeLeft ? "取左段当前节点" : "取右段当前节点", takeLeft ? "取右段当前节点" : "取左段当前节点", "两边都取"],
            answerIndex: 0,
            explanation: "两段各自有序，只需比较当前头部，较小者先接；一段为空时取另一段。"
          };
        }
        push(compareFrame);

        merged.push(order[pickPos]);
        if (takeLeft) li += 1;
        else ri += 1;
        push({
          title: `取 ${pickVal} 接到末尾（已合并 ${merged.length} 个）`,
          description: `${takeLeft ? "左段" : "右段"}的 ${pickVal} 被接到合并段末尾；${takeLeft ? "左" : "右"}指针前进，合并段长度变成 ${merged.length}。`,
          codeLines: takeLeft ? { py: [23], js: [23, 24] } : { py: [25], js: [26] },
          variables: [
            { name: "取用值", value: String(pickVal), changed: true },
            { name: "已合并", value: String(merged.length), changed: true }
          ],
          visual: buildSortVisual(values, order, { mergedEnd: lo + merged.length, leftStart: lo, leftEnd: mid, rightStart: mid, rightEnd: hi, leftPos: li, rightPos: ri, tailPos: lo + merged.length - 1 }),
          invariant: "不变量：合并段是左右两段当前前缀排序后的结果。"
        });
      }

      for (let t = 0; t < merged.length; t += 1) order[lo + t] = merged[t];
      push({
        title: `合并完成：[${lo}, ${hi - 1}] 变成 [${merged.map((idx) => values[idx]).join(",")}]`,
        description: `这一段 ${merged.length} 个节点重新接好，长度为 ${hi - lo}；它现在整体有序，可以作为一个长 run 参与下一轮。`,
        codeLines: { py: [26, 27, 28], js: [26, 27, 28] },
        variables: [
          { name: "合并段长度", value: String(merged.length), changed: true },
          { name: "合并段", value: merged.map((idx) => values[idx]).join(","), changed: true }
        ],
        visual: buildSortVisual(values, order, { mergedEnd: hi }),
        invariant: "不变量：长度翻倍的 run 内部有序。"
      });
    }
  }

  push({
    title: "结束：整条链表有序",
    description: `所有轮次结束，最终顺序 [${order.map((idx) => values[idx]).join("→")}]；返回 dummy.next，即排好序的链表头。`,
    codeLines: { py: [30], js: [30] },
    variables: [
      { name: "结果", value: order.map((idx) => values[idx]).join("→"), changed: true }
    ],
    visual: buildSortVisual(values, order, { mergedEnd: n }),
    invariant: "终止：order 全段有序，链表排序完成。"
  });

  return steps;
}

/** 对照场景：自顶向下归并（快慢指针拆中点 + 递归合并），用区间图展示拆分与合并。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const splitIntervals = [];
  const mergeIntervals = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：整个区间 [0, " + (n - 1) + "]",
    description: `链表 [${values.join("→")}] 共 ${n} 个节点；自顶向下归并先递归拆成单节点，再一层层合并回来，区间图记录每次拆分与合并的范围。`,
    codeLines: { py: [2, 3, 4, 5, 6, 7, 8, 9], js: [2, 3, 4, 5, 6, 7, 8, 9] },
    variables: [
      { name: "区间", value: `[0, ${n - 1}]`, changed: true }
    ],
    visual: buildIntervalVisual(values, [{ start: 0, end: n - 1, label: "全部", state: "active" }], [], 0, [{ pos: 0, label: "head", color: "a" }]),
    invariant: "不变量：每个待处理区间都是一段连续的子链表。"
  });

  const split = (lo, hi, depth) => {
    if (steps.length >= MAX_STEPS) return;
    if (lo >= hi) {
      push({
        title: `叶子区间 [${lo}, ${lo}]：单节点天然有序`,
        description: `区间只剩节点 ${lo}（值 ${values[lo]}），长度 1，不需要再拆；递归开始回溯合并。`,
        codeLines: { py: [2, 3], js: [2, 3] },
        variables: [
          { name: "区间", value: `[${lo}, ${lo}]`, changed: true },
          { name: "深度", value: String(depth), changed: true }
        ],
        visual: buildIntervalVisual(values, splitIntervals.concat([{ start: lo, end: lo, label: "叶子", state: "done" }]), mergeIntervals, lo, [{ pos: lo, label: "head", color: "a" }]),
        invariant: "不变量：单元素区间有序。"
      });
      return;
    }
    const mid = (lo + hi) >> 1;
    splitIntervals.push({ start: lo, end: mid, label: `左 ${lo}~${mid}`, state: "active" });
    splitIntervals.push({ start: mid + 1, end: hi, label: `右 ${mid + 1}~${hi}`, state: "swap" });
    const splitFrame = {
      title: `快慢指针拆中点：mid=${mid}`,
      description: `slow 走到下标 ${mid}，fast 走到末尾；从 slow 后面断开，得到左区间 [${lo}, ${mid}] 与右区间 [${mid + 1}, ${hi}]，两段长度最多差 1。`,
      codeLines: { py: [4, 5, 6, 7, 8, 9], js: [4, 5, 6, 7, 8, 9] },
      variables: [
        { name: "mid", value: String(mid), changed: true },
        { name: "左区间", value: `[${lo}, ${mid}]`, changed: true },
        { name: "右区间", value: `[${mid + 1}, ${hi}]`, changed: true }
      ],
      visual: buildIntervalVisual(values, splitIntervals.slice(), mergeIntervals, mid, [{ pos: lo, label: "lo", color: "a" }, { pos: mid, label: "mid", color: "b" }, { pos: hi, label: "hi", color: "c" }]),
      invariant: "不变量：左右区间合起来恰好是原区间，且不重叠。"
    };
    if (!quizUsed) {
      quizUsed = true;
      splitFrame.quizPrompt = {
        question: `区间 [${lo}, ${hi}] 的中点 mid=${mid}，断开后右区间的起点是？`,
        options: [`mid + 1 = ${mid + 1}`, `mid = ${mid}`, `hi = ${hi}`],
        answerIndex: 0,
        explanation: "slow 本身属于左段，右段从 slow.next 开始，所以右区间起点是 mid+1。"
      };
    }
    push(splitFrame);
    split(lo, mid, depth + 1);
    split(mid + 1, hi, depth + 1);
    if (steps.length >= MAX_STEPS) return;
    mergeIntervals.push({ start: lo, end: hi, label: `合并 ${lo}~${hi}`, state: "done" });
    push({
      title: `合并区间 [${lo}, ${hi}]`,
      description: `左右两段都已有序，用双指针合并成 [${lo}, ${hi}] 共 ${hi - lo + 1} 个节点；合并后的区间整体有序，供上层继续合并。`,
      codeLines: { py: [10, 11, 12], js: [10, 11, 12] },
      variables: [
        { name: "合并长度", value: String(hi - lo + 1), changed: true },
        { name: "合并区间", value: `[${lo}, ${hi}]`, changed: true }
      ],
      visual: buildIntervalVisual(values, splitIntervals.slice(), mergeIntervals.slice(), hi, [{ pos: lo, label: "left", color: "a" }, { pos: hi, label: "right", color: "b" }]),
      invariant: "不变量：合并区间内部有序。"
    });
  };

  split(0, n - 1, 0);

  push({
    title: "结束：返回排序后的头节点",
    description: `递归回溯到最外层，整条链表有序，顺序为 [${values.slice().sort((a, b) => a - b).join("→")}]；递归深度约 ${Math.ceil(Math.log2(n + 1))} 层。`,
    codeLines: { py: [12], js: [12] },
    variables: [
      { name: "结果", value: values.slice().sort((a, b) => a - b).join("→"), changed: true }
    ],
    visual: buildIntervalVisual(values, splitIntervals.slice(), mergeIntervals.slice(), n - 1, []),
    invariant: "终止：整个区间有序。"
  });

  return steps;
}

const TRACE_CODE_PY = `def sort_list(head):
    n = 0
    node = head
    while node:
        n += 1
        node = node.next
    dummy = ListNode(0)
    dummy.next = head
    width = 1
    while width < n:
        prev, curr = dummy, dummy.next
        while curr:
            left, right = curr, curr
            for _ in range(width):
                if right:
                    right = right.next
            lc = width
            rc = 0
            probe = right
            for _ in range(width):
                if probe:
                    rc += 1
                    probe = probe.next
            while lc > 0 or rc > 0:
                if rc == 0 or (lc > 0 and left.val <= right.val):
                    prev.next = left
                    left = left.next
                    lc -= 1
                else:
                    prev.next = right
                    right = right.next
                    rc -= 1
                prev = prev.next
            prev.next = probe
            curr = probe
        width *= 2
    return dummy.next`;

const TRACE_CODE_JS = `function sortList(head) {
  let n = 0;
  let node = head;
  while (node) {
    n += 1;
    node = node.next;
  }
  const dummy = new ListNode(0);
  dummy.next = head;
  let width = 1;
  while (width < n) {
    let prev = dummy;
    let curr = dummy.next;
    while (curr) {
      let left = curr;
      let right = curr;
      for (let i = 0; i < width; i++) {
        if (right) right = right.next;
      }
      let lc = width;
      let rc = 0;
      let probe = right;
      for (let i = 0; i < width; i++) {
        if (probe) {
          rc += 1;
          probe = probe.next;
        }
      }
      while (lc > 0 || rc > 0) {
        if (rc === 0 || (lc > 0 && left.val <= right.val)) {
          prev.next = left;
          left = left.next;
          lc -= 1;
        } else {
          prev.next = right;
          right = right.next;
          rc -= 1;
        }
        prev = prev.next;
      }
      prev.next = probe;
      curr = probe;
    }
    width *= 2;
  }
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def sort_list(head):
    if not head or not head.next:
        return head
    slow, fast = head, head.next
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    mid = slow.next
    slow.next = None
    left = sort_list(head)
    right = sort_list(mid)
    return merge(left, right)

def merge(a, b):
    dummy = ListNode(0)
    tail = dummy
    while a and b:
        if a.val <= b.val:
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next`;

const CONTRAST_CODE_JS = `function sortList(head) {
  if (!head || !head.next) return head;
  let slow = head;
  let fast = head.next;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  const mid = slow.next;
  slow.next = null;
  const left = sortList(head);
  const right = sortList(mid);
  return merge(left, right);
}

function merge(a, b) {
  const dummy = new ListNode(0);
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a || b;
  return dummy.next;
}`;

const PROBLEM_DATA = {
  id: "lc0148",
  number: 148,
  order: 33,
  title: "排序链表",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["链表排序", "归并", "快慢指针拆中", "自底向上"],
  tags: ["链表", "排序", "归并"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0148",
  hrefHot: "problem.html?id=lc0148",
  dataFile: "hot100/data/lc0148.js",
  oneLiner: "归并排序最适合链表：快慢指针拆中点、递归排好两段，再双指针合并，时间 O(n log n)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个单链表的头节点 head，请把它按节点值升序排列，并返回排序后的头节点。</p><p>链表不能像数组那样随机访问，所以快排的分区、堆排序的堆结构都不方便；归并排序只需要顺序扫描与断链重连，是最自然的选择。</p><p>可以用自顶向下（递归拆中点）或自底向上（宽度 1、2、4 两两归并），两者时间都是 O(n log n)，前者代码短，后者递归深度 O(1)。</p>",
    examples: [
      {
        input: "head = [4,2,1,3]",
        output: "[1,2,3,4]",
        explanation:
          "宽度 1：4 与 2 合并成 2,4，1 与 3 合并成 1,3；宽度 2：2,4 与 1,3 合并成 1,2,3,4。"
      },
      {
        input: "head = [-1,5,3,4,0]",
        output: "[-1,0,3,4,5]",
        explanation: "含负数与重复大小的值，归并只比较大小，不需要额外假设。"
      },
      {
        input: "head = [1]",
        output: "[1]",
        explanation: "单节点天然有序，直接返回即可。"
      }
    ],
    constraints: [
      "链表节点数在 [0, 5000] 之间：允许空链表；节点多时递归写法深度约 log n，仍要注意栈上限。",
      "-100000 <= Node.val <= 100000：值可为负、可重复；合并时用 <= 保证稳定排序。",
      "要求 O(n log n) 时间：快排最坏 O(n²)，不适合链表。",
      "尽量 O(1) 额外空间：自底向上不递归，最省栈空间；递归写法栈开销 O(log n)。",
      "必须返回新的头节点：排序会改变 head，不能假设头不变。"
    ],
    terms: [
      "run：已经有序的一段链表。",
      "width：自底向上每轮 run 的长度。",
      "快慢指针：slow 一步、fast 两步，用来找中点。",
      "dummy：合并时固定结果链的入口。",
      "稳定排序：相等元素保持原有相对顺序。"
    ]
  },

  hints: [
    "识别题型：题目要求“链表排序”，不能随机访问；看到“链表 + 排序 + O(n log n)”，第一反应是归并排序，而不是快排或堆排。",
    "找不变量：自底向上时，每轮开始前所有长度为 width 的 run 都有序；每轮把所有相邻 run 两两合并，width 翻倍，不变量始终成立。",
    "选数据结构：只需要 dummy、prev、curr、left、right、probe 几个引用；合并阶段用 <= 保证稳定，最后把剩余段直接接上。"
  ],

  analogyHtml:
    "<p>生活类比：把一叠按乱序放好的编号卡片分成两堆，各自整理好，再合成一堆——这就是归并。链表就像一列不能随机跳的车厢：你只能从头走到尾，所以“先把小段排好，再两两合并”比“随便挑一节比较交换”更合适。自顶向下是不断对半拆，自底向上是先把每节看成一段，再一段段翻倍合并。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：转数组排序再重建</div><div class=\"compare-body\"><ul><li>把节点值读进数组，调用排序，再新建节点写回：时间 O(n log n)，但额外空间 O(n)。</li><li>或者对链表做插入排序：时间 O(n²)，节点一多就非常慢。</li></ul><div class=\"compare-highlight\">冗余来源：数组排序要多一份存储；插入排序每次都要从头找位置，重复扫描。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：归并排序</div><div class=\"compare-body\"><ul><li>自顶向下递归拆半，或自底向上按宽度两两合并。</li><li>时间 O(n log n)，递归写法空间 O(log n)，自底向上 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：链表归并只需要改 next，不需要随机访问或搬移元素。</div></div></div>",

  insightHtml:
    "<p>状态定义：自底向上时，order 是当前链表顺序，width 是每个 run 的长度；每轮把 order 切成长度 width 的若干段，两两归并写回 order。</p><p>转移：合并两个有序段时，比较两段当前值，较小者先接到合并段末尾；某段取完后，另一段剩余部分整体接上。</p><p>为什么正确：长度 1 的 run 天然有序；若长度为 width 的 run 都有序，两两归并后长度为 2*width 的 run 也有序；宽度翻倍直到覆盖 n，整条链表有序。</p><p>稳定性：比较用 <=，左边相等元素先取，相等值的相对顺序不变。</p>",

  proofHtml:
    "<p>初始化：width=1，每个单节点 run 都有序，不变量成立。</p><p>保持：假设本轮开始前所有长 width 的 run 有序。合并相邻两段时，每次取两段当前头部较小的元素，合并段始终有序；某段耗尽后直接接上另一段，剩余部分本身有序，所以合并段整体有序且长度为两段之和。所有对处理完后，长 2*width 的 run 都有序。</p><p>终止：width 翻倍直到不小于 n，此时只有一个长度 n 的 run，整条链表有序，返回 dummy.next 即可。</p>",

  walkthroughHtml:
    "<p>以 [4,2,1,3] 为例：</p><ol><li>width=1：左段 [4]、右段 [2]；比较 4 与 2，取 2，再取 4，合并成 [2,4]。</li><li>同一轮：左段 [1]、右段 [3]；取 1，再取 3，合并成 [1,3]。</li><li>链表顺序变为 2→4→1→3。</li><li>width=2：左段 [2,4]、右段 [1,3]；比较 2 与 1，取 1；比较 2 与 3，取 2；比较 4 与 3，取 3；最后取 4。</li><li>合并成 [1,2,3,4]，width=4 不小于 n=4，结束。</li><li>返回头节点 1，链表 1→2→3→4。</li></ol>",

  complexity: {
    time: "O(n log n)",
    space: "O(1)",
    best: "O(n log n)",
    worst: "O(n log n)",
    amortized: "O(n log n)",
    reason:
      "每轮扫描全部 n 个节点做合并，宽度从 1 翻倍到 n 共 log n 轮，所以 O(n log n)；归并的合并次数与元素总数线性相关。自底向上只用常数个指针，额外空间 O(1)；自顶向下递归需要 O(log n) 调用栈（不含返回的新链表本身）。",
    prerequisites: ["单链表只能顺序访问", "归并只需要改 next", "比较操作 O(1)"],
    signals: ["链表排序", "归并", "快慢指针", "O(n log n)"]
  },

  figures: [
    {
      id: "fig-merge-sort",
      title: "归并排序链表：先拆半，再合并",
      instruction:
        "点击中点、左段、右段与合并结果热点；切换“快慢指针拆分 / 双指针合并”视角，拖动滑杆对比排序前后的链表。",
      caption: "拆分保证两段独立，合并保证结果有序；归并是链表排序的主干。",
      svgModes: [
        {
          id: "mode-split",
          label: "拆分：快慢指针找中点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="快慢指针拆分">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">4 → 2 → 1 → 3：slow 一步，fast 两步</text>
  <g data-hotspot="hs-slow" tabindex="0">
    <rect x="80" y="96" width="110" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="135" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">slow=2</text>
    <text x="135" y="156" text-anchor="middle" font-size="11" fill="var(--text-secondary)">中点候选</text>
  </g>
  <g data-hotspot="hs-fast" tabindex="0">
    <rect x="230" y="96" width="110" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="285" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">fast=3</text>
    <text x="285" y="156" text-anchor="middle" font-size="11" fill="var(--text-secondary)">走到末尾</text>
  </g>
  <g data-hotspot="hs-cut" tabindex="0">
    <line x1="200" y1="80" x2="200" y2="180" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="200" y="200" text-anchor="middle" font-size="11" fill="var(--accent)">slow.next = null 断开</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <rect x="70" y="230" width="260" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="200" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">左段：[4,2]</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <rect x="380" y="230" width="260" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="510" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">右段：[1,3]</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-slow",
              title: "slow：中点候选",
              detail:
                "slow 每次走一步、fast 每次走两步；当 fast 到末尾时，slow 正好在中点，左段长度与右段最多差 1。左段的长度是 floor(n/2)，右段是 ceil(n/2)。两段长度平衡。"
            },
            {
              id: "hs-fast",
              title: "fast：定界",
              detail:
                "fast 从 head.next 出发，走两步，避免偶数个节点时 slow 停在中点偏左的位置；这样左右两段都非空。fast 每次跳过两个节点，循环条件是 fast 和 fast.next 都非空。"
            },
            {
              id: "hs-cut",
              title: "断链：slow.next = null",
              detail:
                "找到中点后必须把 slow.next 置空，否则左段还会连着右段，递归永远拆不到单节点，会无限递归。断链后 head 到 slow 是左段，mid 到末尾是右段，两段互不相连。"
            },
            {
              id: "hs-left",
              title: "左段 [4,2]",
              detail:
                "左段包含前半部分节点，递归排序后变成 [2,4]；它的长度是 floor(n/2)，最坏情况下递归深度 log n。递归调用 sortList 后长度是 2。递归深度因此是对数级。"
            },
            {
              id: "hs-right",
              title: "右段 [1,3]",
              detail:
                "右段包含后半部分节点，递归排序后变成 [1,3]；两段独立后，才能用双指针线性合并。递归调用后长度是 2，与左段长度相同。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "排序前",
              afterLabel: "排序后",
              sliderLabel: "拖动滑杆对比 4→2→1→3 与 1→2→3→4",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">4 → 2 → 1 → 3</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4</text></svg>"
            }
          ]
        },
        {
          id: "mode-merge",
          label: "合并：双指针取较小者",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="双指针合并">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">合并 [2,4] 与 [1,3]</text>
  <g data-hotspot="hs-ptr-a" tabindex="0">
    <rect x="90" y="90" width="220" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="200" y="115" text-anchor="middle" font-size="13" fill="var(--text-primary)">左段：2 → 4（a）</text>
  </g>
  <g data-hotspot="hs-ptr-b" tabindex="0">
    <rect x="430" y="90" width="220" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="115" text-anchor="middle" font-size="13" fill="var(--text-primary)">右段：1 → 3（b）</text>
  </g>
  <g data-hotspot="hs-compare" tabindex="0">
    <rect x="90" y="170" width="560" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="370" y="197" text-anchor="middle" font-size="13" fill="var(--text-primary)">比较 2 与 1：1 更小，取 1；比较 2 与 3：取 2；比较 4 与 3：取 3；最后取 4</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="90" y="244" width="560" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="269" text-anchor="middle" font-size="12" fill="var(--text-primary)">某段耗尽后：tail.next 直接接另一段剩余部分</text>
  </g>
  <g data-hotspot="hs-stable" tabindex="0">
    <rect x="90" y="304" width="560" height="26" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="370" y="322" text-anchor="middle" font-size="11" fill="var(--text-primary)">用 &lt;= 比较：相等时先取左段，排序保持稳定</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-ptr-a",
              title: "左指针 a",
              detail:
                "a 指向左段当前节点 2；每次取走一个节点后 a 前进，左段耗尽后它的值为 null。左段耗尽后 a 为 null，循环条件只剩右段。"
            },
            {
              id: "hs-ptr-b",
              title: "右指针 b",
              detail:
                "b 指向右段当前节点 1；比较 a 与 b 的值，较小者接到合并段，相等时取左边以保持稳定。右段耗尽后同理，剩余左段直接整体接上。"
            },
            {
              id: "hs-compare",
              title: "比较与取用",
              detail:
                "2 与 1 比较取 1，2 与 3 比较取 2，4 与 3 比较取 3，最后取 4；每步只移动一个指针，总步数等于两段长度之和。比较次数最多为两段长度之和，合并总代价 O(m+n)。"
            },
            {
              id: "hs-tail",
              title: "剩余段直连",
              detail:
                "当一段为空时，另一段本身有序，直接 tail.next = 剩余段即可，不需要继续逐个比较，这也是归并线性的原因。这一步是归并保持线性的关键，不能省略。"
            },
            {
              id: "hs-stable",
              title: "稳定性",
              detail:
                "条件写成 a.val <= b.val，相等时取左段；这样相同值的节点保持原相对顺序，对带卫星数据的链表很重要。如果写成小于，相等元素会先取右边，顺序被打乱。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "原链表",
        afterLabel: "归并排序后",
        sliderLabel: "拖动滑杆查看排序结果",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[4,2,1,3]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,4]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "sorted", label: "已排序段" },
        { name: "pending", label: "待合并段" }
      ]
    },
    {
      id: "fig-bottom-up",
      title: "自底向上：宽度 1 → 2 → 4",
      instruction:
        "点击 width=1、width=2、相邻 run 与剩余段热点；切换两个宽度视角，开关节省空间的图例。",
      caption: "宽度翻倍、每轮完整扫描，时间复杂度固定为 O(n log n)，不需要递归。",
      svgModes: [
        {
          id: "mode-w1",
          label: "width=1：两两合并",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="宽度 1">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">每个 run 长 1：[4] [2] [1] [3]</text>
  <g data-hotspot="hs-run-a" tabindex="0">
    <rect x="60" y="96" width="130" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="125" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">run: 4</text>
  </g>
  <g data-hotspot="hs-run-b" tabindex="0">
    <rect x="210" y="96" width="130" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="275" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">run: 2</text>
  </g>
  <g data-hotspot="hs-run-c" tabindex="0">
    <rect x="360" y="96" width="130" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="425" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">run: 1</text>
  </g>
  <g data-hotspot="hs-run-d" tabindex="0">
    <rect x="510" y="96" width="130" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="575" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">run: 3</text>
  </g>
  <g data-hotspot="hs-pair" tabindex="0">
    <rect x="60" y="200" width="280" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="200" y="225" text-anchor="middle" font-size="13" fill="var(--text-primary)">合并成 [2,4]</text>
  </g>
  <g data-hotspot="hs-pair2" tabindex="0">
    <rect x="360" y="200" width="280" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="500" y="225" text-anchor="middle" font-size="13" fill="var(--text-primary)">合并成 [1,3]</text>
  </g>
  <g data-hotspot="hs-width-cost" tabindex="0">
    <rect x="60" y="280" width="580" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="350" y="303" text-anchor="middle" font-size="12" fill="var(--text-primary)">每轮扫描 n 个节点，共 log n 轮：O(n log n)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-run-a",
              title: "run 长 1：4",
              detail:
                "宽度为 1 时每个节点自成一个 run，单个元素天然有序；相邻两个 run 组成一对准备合并。每一对 run 通过 next 相连，不需要额外数组。"
            },
            {
              id: "hs-run-b",
              title: "run 长 1：2",
              detail:
                "第二个 run 是 2；4 与 2 比较后合并成 [2,4]，合并段长度等于两个 run 长度之和。合并后这一段长度翻倍，供下一轮使用。"
            },
            {
              id: "hs-run-c",
              title: "run：1",
              detail:
                "第三段 1 与第四段 3 配对；如果节点数是奇数，最后一个 run 不配对，直接保留到下一轮。奇数个节点时最后一个 run 会单独留下。"
            },
            {
              id: "hs-run-d",
              title: "run：3",
              detail:
                "第四段 3 与 1 合并成 [1,3]；每对处理完后，当前指针跳过整对，继续下一对。它和 1 比较后得到 [1,3]，长度翻倍为 2。合并段保持有序。"
            },
            {
              id: "hs-pair",
              title: "第一对结果 [2,4]",
              detail:
                "合并后这一段长度为 2 且有序；下一轮 width=2 时，它作为一个整体 run 参与合并。下一轮它会作为完整 run 参与比较。"
            },
            {
              id: "hs-pair2",
              title: "第二对结果 [1,3]",
              detail:
                "两对都完成后链表顺序是 2→4→1→3；注意此时整体还没序，只是每个 run 内部有序。两对都完成后整体顺序是 2、4、1、3，尚未全局有序。"
            },
            {
              id: "hs-width-cost",
              title: "时间账本",
              detail:
                "每轮都要走完 n 个节点，宽度从 1 翻倍到 n 需要 log n 轮（这里 4 个节点 2 轮），总时间 O(n log n)。log n 轮乘以每轮 n 个节点，正好得到 n log n。这就是归并的代价上界。"
            }
          ]
        },
        {
          id: "mode-w2",
          label: "width=2：合并成整条有序链",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="宽度 2">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">run 长 2：[2,4] 与 [1,3] 合并</text>
  <g data-hotspot="hs-left-run" tabindex="0">
    <rect x="80" y="96" width="280" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="220" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">左 run：[2,4]</text>
  </g>
  <g data-hotspot="hs-right-run" tabindex="0">
    <rect x="400" y="96" width="280" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">右 run：[1,3]</text>
  </g>
  <g data-hotspot="hs-merge-order" tabindex="0">
    <rect x="80" y="190" width="600" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="217" text-anchor="middle" font-size="13" fill="var(--text-primary)">取 1 → 2 → 3 → 4，合并成 [1,2,3,4]</text>
  </g>
  <g data-hotspot="hs-no-tail" tabindex="0">
    <rect x="80" y="260" width="600" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="285" text-anchor="middle" font-size="12" fill="var(--text-primary)">width=4 不小于 n=4：不再有下一轮，整条链表有序</text>
  </g>
  <g data-hotspot="hs-space" tabindex="0">
    <rect x="80" y="316" width="600" height="26" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="334" text-anchor="middle" font-size="11" fill="var(--text-primary)">只用常数指针：额外空间 O(1)，不占递归栈</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-left-run",
              title: "左 run [2,4]",
              detail:
                "上一轮合并出的有序段，长度 2；它和右 run 共享一条链，通过宽度切分而不是新数组。它来自上一轮 [2,4] 的合并结果。"
            },
            {
              id: "hs-right-run",
              title: "右 run [1,3]",
              detail:
                "右 run 同样长度 2；两段用双指针比较，依次取 1、2、3、4，写回原链。右 run 同样来自上一轮的 [1,3]，两段长度相等，合并时从各自头部开始比较。"
            },
            {
              id: "hs-merge-order",
              title: "合并顺序",
              detail:
                "1 小于 2 取 1，2 小于 3 取 2，3 小于 4 取 3，最后取 4；每取一个都接到 prev 后面并前移 prev。合并游标每次都前移，保证已合并段连续。"
            },
            {
              id: "hs-no-tail",
              title: "结束条件",
              detail:
                "width 从 1 翻倍：1、2、4；当 width 不小于节点数 4 时结束，此时只剩一个 run，整条链表有序。如果 n 不是 2 的幂，最后一轮会有单独 run，但不影响有序性。"
            },
            {
              id: "hs-space",
              title: "空间优势",
              detail:
                "自底向上只用 prev、curr、left、right、probe 等常数引用，没有递归栈；这是它在工程上优于递归写法的地方。与递归写法的 O(log n) 栈开销相比，这是实际优势。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "run", label: "当前 run" },
        { name: "merged", label: "已合并段" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-bottom-up",
      title: "主解法：自底向上归并（宽度翻倍）",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景逐帧演示自底向上归并：宽度从 1 开始，每轮把所有相邻 run 两两合并，宽度翻倍直到覆盖全链。每一帧显示当前链表顺序、左右段与合并游标，并同步高亮 Python / JS 代码行。",
      presets: [
        { label: "常规：4,2,1,3", value: "4,2,1,3", explanation: "两轮合并完成排序。" },
        { label: "边界：2,1,3", value: "2,1,3", explanation: "奇数个节点，最后一轮有单独 run。" },
        { label: "反直觉：-1,5,3,4,0", value: "-1,5,3,4,0", explanation: "含负数与重复大小关系，宽度 1→2→4 三轮。" }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：4,2,1,3",
        placeholder: "例如: 4,2,1,3",
        example: "-1,5,3,4,0",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "统计节点数。",
          "4": "遍历计数。",
          "7": "dummy 固定结果入口。",
          "8": "接上原链表。",
          "9": "初始 run 长度。",
          "10": "宽度小于 n 就继续。",
          "11": "每轮从头开始。",
          "12": "当前段起点。",
          "13": "left 与 right 从当前开始。",
          "14": "先走 width 步。",
          "15": "right 前进。",
          "17": "左段长度。",
          "18": "右段计数。",
          "19": "探测右段末尾。",
          "20": "最多 width 个。",
          "21": "两段至少一个非空。",
          "22": "比较左右当前值。",
          "23": "取左节点。",
          "24": "左指针前进。",
          "25": "取右节点。",
          "26": "右指针前进。",
          "27": "合并游标前进。",
          "28": "接上剩余段。",
          "29": "跳到下一对。",
          "30": "返回排序后的头。"
        },
        js: {
          "2": "统计节点数。",
          "5": "遍历计数。",
          "8": "dummy 入口。",
          "9": "接原链。",
          "10": "初始宽度。",
          "11": "每轮。",
          "12": "合并游标。",
          "13": "当前段。",
          "14": "左段。",
          "15": "右段。",
          "16": "先走 width 步。",
          "17": "right 前进。",
          "19": "左段剩余。",
          "20": "右段计数。",
          "21": "探测指针。",
          "22": "最多 width 个。",
          "23": "计数加一。",
          "24": "探测前进。",
          "26": "两段至少一个非空。",
          "27": "比较左右。",
          "28": "取左。",
          "29": "左前进。",
          "31": "取右。",
          "32": "右前进。",
          "34": "游标前进。",
          "36": "接剩余段。",
          "37": "下一对。",
          "39": "宽度翻倍。",
          "41": "返回结果。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：每轮开始时所有长度为 width 的 run 内部有序；本轮结束后所有长度为 2*width 的 run 有序。",
      quizPromptCount: 1,
      ariaLabel: "排序链表主场景：链表节点顺序随归并过程重排，left/right/tail 指针与合并段状态同步变化。"
    },
    {
      id: "scene-contrast-top-down",
      title: "对照：自顶向下归并（快慢指针拆中）",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景用区间图演示递归版归并：快慢指针找到中点、断开、左右递归，回溯时再合并区间。每条区间条对应一段子链表，扫描线标出当前 mid 或合并右端，用来和自底向上的非递归写法对比。",
      presets: [
        { label: "常规：4,2,1,3", value: "4,2,1,3", explanation: "两次二分，回溯时逐层合并。" },
        { label: "边界：1,3,2", value: "1,3,2", explanation: "中点偏左，右段更长。" },
        { label: "反直觉：5,-1,3,3,0", value: "5,-1,3,3,0", explanation: "含重复值，合并需稳定。" }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：4,2,1,3",
        placeholder: "例如: 4,2,1,3",
        example: "1,3,2",
        limits: `1~${MAX_NODES} 个 32 位整数；递归深度约 log n，输入越界会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空或单节点直接返回。",
          "4": "fast 从第二个节点出发。",
          "5": "fast 还能走两步。",
          "6": "slow 走一步。",
          "7": "fast 走两步。",
          "8": "中点后的头。",
          "9": "断开链表。",
          "10": "递归排左段。",
          "11": "递归排右段。",
          "12": "合并两段。",
          "15": "合并用 dummy。",
          "16": "尾指针。",
          "17": "两段都非空。",
          "18": "左值更小。",
          "19": "接左节点。",
          "20": "左前进。",
          "22": "否则接右节点。",
          "23": "右前进。",
          "24": "尾指针前进。",
          "25": "剩余段直接接上。",
          "26": "返回合并结果。"
        },
        js: {
          "2": "空或单节点。",
          "3": "slow 从头开始。",
          "4": "fast 从第二个开始。",
          "5": "fast 还能走两步。",
          "6": "slow 一步。",
          "7": "fast 两步。",
          "9": "中点后。",
          "10": "断开。",
          "11": "排左段。",
          "12": "排右段。",
          "13": "合并。",
          "17": "dummy。",
          "18": "尾指针。",
          "19": "两段都非空。",
          "20": "左值更小。",
          "21": "接左。",
          "22": "左前进。",
          "24": "接右。",
          "25": "右前进。",
          "27": "尾前进。",
          "29": "剩余段。",
          "30": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：递归区间互不重叠、并集是整条链表；每个区间在合并返回后内部有序。",
      quizPromptCount: 1,
      ariaLabel: "自顶向下归并对照场景：区间时间轴上拆分与合并区间逐层叠加，扫描线标出中点。"
    }
  ],

  pitfalls: [
    {
      title: "拆分时忘记 slow.next = null",
      badHtml: "<p>错误做法：找到中点后直接递归，左右两段仍然相连。</p>",
      goodHtml: "<p>正确做法：mid = slow.next；slow.next = null；再分别递归。</p>",
      badCode: "mid = slow.next\nleft = sort_list(head)\nright = sort_list(mid)",
      goodCode: "mid = slow.next\nslow.next = None\nleft = sort_list(head)\nright = sort_list(mid)",
      why: "不断链时左段递归会包含右段，区间永远不缩小，最终栈溢出。"
    },
    {
      title: "fast 从 head 出发导致偶数节点拆歪",
      badHtml: "<p>错误做法：slow=fast=head，循环 fast and fast.next。</p>",
      goodHtml: "<p>正确做法：fast=head.next，保证 slow 停在中间偏左，两段都非空。</p>",
      badCode: "slow = fast = head\nwhile fast and fast.next:\n    slow = slow.next\n    fast = fast.next.next",
      goodCode: "slow, fast = head, head.next\nwhile fast and fast.next:\n    slow = slow.next\n    fast = fast.next.next",
      why: "两个节点时，fast 从 head 出发会让 slow 停在第二个节点，左段变成整条链，无法拆分。"
    },
    {
      title: "自底向上合并后忘记接剩余段",
      badHtml: "<p>错误做法：合并循环结束后不处理 probe，剩下的节点丢失。</p>",
      goodHtml: "<p>正确做法：循环结束后 prev.next = probe，再让 curr = probe。</p>",
      badCode: "while lc > 0 or rc > 0:\n    ...\n# 忘记 prev.next = probe",
      goodCode: "while lc > 0 or rc > 0:\n    ...\nprev.next = probe\ncurr = probe",
      why: "一对 run 的右段可能比左段长，剩余部分必须整体接上，否则链表被截断。"
    }
  ],

  interview: [
    {
      question: "为什么链表排序首选归并而不是快排？",
      answer:
        "快排依赖随机访问来选 pivot 和分区，链表只能顺序走，分区要反复遍历；归并只需要断链、合并两条有序链，天然适合链表，且最坏也是 O(n log n)。堆排序同样需要随机访问调整堆，也不方便。",
      followUp: "如果要求 O(1) 额外空间呢？"
    },
    {
      question: "自顶向下和自底向上怎么选？",
      answer:
        "自顶向下代码短、易读，但递归栈 O(log n)；自底向上用宽度循环，没有递归，额外空间 O(1)，适合节点特别多或栈受限的环境。两者时间都是 O(n log n)。",
      followUp: "宽度循环为什么不会漏掉奇数个 run？"
    },
    {
      question: "如何保证排序稳定？",
      answer:
        "合并时用 a.val <= b.val 判断，相等时优先取左段；这样相同值的节点保持原有相对顺序。归并本身是稳定排序，只要比较条件不写成 <。",
      followUp: "稳定性对什么样的节点数据有意义？"
    }
  ],

  quiz: [
    {
      question: "链表排序最适合的算法是？",
      options: ["归并排序", "快速排序", "堆排序"],
      answerIndex: 0,
      explanation: "归并只依赖顺序访问和改指针，最坏 O(n log n)。"
    },
    {
      question: "自底向上归并中 width 的变化是？",
      options: ["1 → 2 → 4 → …", "1 → 3 → 5 → …", "n → n/2 → …"],
      answerIndex: 0,
      explanation: "每轮合并相邻 run，run 长度翻倍。"
    },
    {
      question: "递归拆分时 mid 之后必须做什么？",
      options: ["slow.next = null 断开", "把 mid 节点删除", "重新排序左段"],
      answerIndex: 0,
      explanation: "不断开左右段会一直递归同一条链。"
    },
    {
      question: "合并两个有序段时，剩余段怎么处理？",
      options: ["直接接到 tail.next", "继续逐个比较", "丢弃"],
      answerIndex: 0,
      explanation: "剩余段本身有序，整体接上即可，保证线性时间。"
    }
  ],

  relatedProblems: [
    { id: "lc0023", reason: "合并 K 个有序链表是归并的推广，先掌握两路合并。" },
    { id: "lc0206", reason: "反转链表与本题都靠断链重连，可对照指针操作。" },
    { id: "lc0141", reason: "快慢指针在环形链表中判环，在本题中拆中点，用法不同但技巧相同。" }
  ],

  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
