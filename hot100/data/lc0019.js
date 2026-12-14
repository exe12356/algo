/* ==========================================================================
   hot100/data/lc0019.js — LeetCode 19：删除链表的倒数第 N 个结点（中等，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_NODES = 10;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

/**
 * 解析 "1,2,3,4,5; n=2"：n 是要删除的倒数名次，必须 1 <= n <= 节点数。
 * 空串、非法字符、越界 n、超长输入都返回 ok:false，不抛异常。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入节点值与 n，例如：1,2,3,4,5; n=2" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个节点值，例如：1,2,3,4,5; n=2" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NODES} 个节点值。` };
    }
    const normalized = text.replace(/，/g, ",").replace(/；/g, ";").replace(/：/g, ":");
    const parts = normalized.split(";");
    const listPart = (parts[0] || "").trim();
    if (listPart === "") {
      return { ok: false, error: "缺少节点值，请写成 1,2,3,4,5; n=2 的形式。" };
    }
    let n = null;
    if (parts.length > 1) {
      const rest = parts.slice(1).join(";").trim();
      if (rest !== "") {
        const match = rest.match(/^n\s*=\s*(\d+)$/i);
        if (!match) {
          return { ok: false, error: "请把删除名次写成 n=正整数，例如 n=2。" };
        }
        n = Number(match[1]);
      }
    }
    if (n === null) {
      return { ok: false, error: "缺少 n：请在分号后写 n=2 这样的删除名次。" };
    }
    const nums = [];
    for (const part of listPart.split(",")) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个节点值写完整。" };
      }
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
      }
      const value = Number(token);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `节点值 ${value} 超出 32 位整数范围。` };
      }
      nums.push(value);
    }
    if (nums.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。` };
    }
    if (n < 1 || n > nums.length) {
      return { ok: false, error: `n=${n} 越界：应在 1~${nums.length} 之间（1 表示删最后一个，${nums.length} 表示删头）。` };
    }
    return { ok: true, data: { nums, n } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的节点值; n=正整数”书写。" };
  }
}

/** linked-list 载荷：dummy 也是节点（值为 D），方便快慢指针指向它。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const values = data.nums;
  const n = values.length;
  const deleted = o.deletedIndex;
  const nodes = [
    {
      id: "d",
      value: "D",
      nextId: n > 0 ? "n0" : null,
      state: o.slow === -1 ? "active" : o.fast === -1 ? "swap" : "idle",
      row: 0
    }
  ];
  values.forEach((value, index) => {
    let next = index + 1 < n ? `n${index + 1}` : null;
    if (deleted !== undefined && deleted !== null && index === deleted - 1) {
      next = index + 2 < n ? `n${index + 2}` : null;
    }
    let state = "idle";
    if (index === deleted) state = "error";
    else if (index === o.slow) state = "active";
    else if (index === o.fast) state = "swap";
    nodes.push({ id: `n${index}`, value, nextId: next, state, row: 0 });
  });
  const idOf = (i) => (i === -1 ? "d" : i === null || i === undefined || i >= n ? null : `n${i}`);
  const pointers = [
    { name: "slow", nodeId: idOf(o.slow), color: "a", row: 0 },
    { name: "fast", nodeId: idOf(o.fast), color: "b", row: 0 }
  ];
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** interval-timeline 载荷：整条链表区间 + 倒数 n 个区间 + 待删位置。 */
function buildTimelineVisual(data, opts) {
  const o = opts || {};
  const n = data.nums.length;
  const target = n - data.n;
  const counted = o.counted === undefined ? 0 : o.counted;
  const intervals = data.nums.map((value, index) => ({
    start: index,
    end: index + 1,
    label: `${index}:${value}`,
    state:
      index === o.current
        ? "active"
        : index < counted
          ? "done"
          : index === target && o.showTarget
            ? "error"
            : "idle"
  }));
  return {
    type: "interval-timeline",
    lanes: [
      { title: `链表区间（已数 ${counted} / ${n}）`, intervals },
      {
        title: `倒数 ${data.n} 个：下标 ${target}~${n - 1}`,
        intervals: [{ start: target, end: n, label: `待删 ${target}:${data.nums[target]}`, state: "swap" }]
      }
    ],
    sweepLine: clampInt(o.current, 0, n),
    pointers: [{ name: "cur", pos: clampInt(o.current, 0, n), color: "b" }],
    axisLabel: `下标 0~${n - 1}，n=${data.n}`
  };
}

/** 主场景：dummy + fast 先走 n+1 步 + 同步前进。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const k = data.n;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const idOf = (i) => (i === -1 ? "dummy" : `节点${i}(值${values[i]})`);
  let fast = -1;
  let slow = -1;
  let firstQuiz = true;
  const target = n - k;

  push({
    title: "初始化：dummy → 链表，fast 与 slow 都指向 dummy",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点，要删除倒数第 ${k} 个，也就是正数下标 ${target}（值 ${values[target]}）；dummy 是假头，fast 与 slow 都从它出发。`,
    codeLines: { py: [7, 8, 9], js: [2, 3, 4] },
    variables: [
      { name: "slow", value: idOf(slow), changed: true },
      { name: "fast", value: idOf(fast), changed: true },
      { name: "n", value: String(k), changed: true }
    ],
    visual: buildListVisual(data, { slow, fast }),
    invariant: "不变量：fast 与 slow 之间的距离稍后会固定为 n+1 个节点。",
    annotation: "dummy 保证删头节点也不用特判"
  });

  for (let step = 1; step <= k + 1; step += 1) {
    if (steps.length >= MAX_STEPS) break;
    const before = fast;
    fast = fast === -1 ? 0 : fast + 1;
    push({
      title: `fast 先走第 ${step} 步：${idOf(before)} → ${idOf(fast === n ? null : fast)}`,
      description: `fast 从 ${idOf(before)} 前进到 ${fast >= n ? "null" : idOf(fast)}，这是第 ${step} 步，共需要走 ${k + 1} 步；先拉开距离，之后 slow 才会停在待删节点的前驱。`,
      codeLines: { py: [11], js: [6] },
      variables: [
        { name: "fast", value: fast >= n ? "null" : idOf(fast), changed: true },
        { name: "已走步数", value: String(step), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "fast 多走的步数就是 slow 与 fast 的间距。"
    });
    push({
      title: `间距检查：fast 领先 ${step} 个节点`,
      description: `slow 仍在 ${idOf(slow)}，fast 在 ${fast >= n ? "null" : idOf(fast)}，间距为 ${step} 个节点；走满 ${k + 1} 步后，slow 与 fast 之间恰好隔着待删节点。`,
      codeLines: { py: [10], js: [5] },
      variables: [
        { name: "间距", value: String(step), changed: true },
        { name: "目标间距", value: String(k + 1), changed: false }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: `间距达到 ${k + 1} 时，slow.next 就是倒数第 ${k} 个。`
    });
  }

  let rounds = 0;
  while (fast !== null && fast < n) {
    if (steps.length >= MAX_STEPS) break;
    rounds += 1;
    const slowBefore = slow;
    slow = slow === -1 ? 0 : slow + 1;
    push({
      title: `同步第 ${rounds} 轮：slow 前进到 ${idOf(slow)}`,
      description: `slow 从 ${idOf(slowBefore)} 走到 ${idOf(slow)}；fast 还在 ${idOf(fast)}，两者一起移动，间距始终保持 ${k + 1} 个节点。`,
      codeLines: { py: [13], js: [9] },
      variables: [
        { name: "slow", value: idOf(slow), changed: true },
        { name: "fast", value: idOf(fast), changed: false }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "slow 永远落后 fast n+1 个节点，正好停在待删节点的前一个。"
    });
    const fastBefore = fast;
    fast = fast + 1 < n ? fast + 1 : null;
    push({
      title: `fast 前进：${idOf(fastBefore)} → ${fast === null ? "null" : idOf(fast)}`,
      description: `fast 从 ${idOf(fastBefore)} 走到 ${fast === null ? "null" : idOf(fast)}；${fast === null ? "fast 到尾了，slow 正好在待删节点的前驱。" : `还没到尾，继续第 ${rounds + 1} 轮。`}`,
      codeLines: { py: [14], js: [10] },
      variables: [
        { name: "fast", value: fast === null ? "null" : idOf(fast), changed: true },
        { name: "slow", value: idOf(slow), changed: false }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "fast 到 null 时循环结束，slow 的位置就是答案。"
    });
    push({
      title: `条件检查：fast ${fast === null ? "为 null，退出" : "非空，继续"}`,
      description: `while 条件只检查 fast：${fast === null ? "它已经走到链表末尾，剩余 0 个节点，同步阶段结束。" : `它还在 ${idOf(fast)}，剩余 ${n - fast} 个节点，继续同步。`}`,
      codeLines: { py: [12], js: [8] },
      variables: [
        { name: "剩余", value: String(fast === null ? 0 : n - fast), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "剩余节点数每轮减少 1。",
      quizPrompt: firstQuiz
        ? {
            question: `fast 走到 null 时，slow 停在哪里？`,
            options: ["待删节点的前一个节点", "待删节点本身", "链表头"],
            answerIndex: 0,
            explanation: "间距是 n+1，fast 到尾时 slow 正好在倒数第 n+1 个，也就是待删节点的前驱。"
          }
        : undefined
    });
    firstQuiz = false;
  }

  const delIndex = slow + 1;
  push({
    title: `定位：slow 在 ${idOf(slow)}，待删节点是 ${idOf(delIndex)}`,
    description: `slow 停在待删节点的前驱，slow.next 即 ${idOf(delIndex)}（值 ${values[delIndex]}）；倒数第 ${k} 个正是正数第 ${delIndex + 1} 个。`,
    codeLines: { py: [15], js: [12] },
    variables: [
      { name: "slow", value: idOf(slow), changed: false },
      { name: "待删", value: idOf(delIndex), changed: true }
    ],
    visual: buildListVisual(data, { slow, fast }),
    invariant: "待删节点下标 = n - k = 链表长度 - 倒数名次。"
  });

  const remain = values.filter((_, index) => index !== delIndex);
  push({
    title: `删除：${idOf(slow)}.next = ${delIndex + 1 < n ? idOf(delIndex + 1) : "null"}`,
    description: `执行 slow.next = slow.next.next，跳过 ${idOf(delIndex)}；结果 [${remain.join(", ")}]，长度从 ${n} 变成 ${remain.length}。`,
    codeLines: { py: [15], js: [12] },
    variables: [
      { name: "结果", value: `[${remain.join(", ")}]`, changed: true },
      { name: "长度", value: String(remain.length), changed: true }
    ],
    visual: buildListVisual(data, { slow, fast, deletedIndex: delIndex }),
    invariant: "删除只改一个 next 指针，其余节点不变。",
    annotation: "slow.next 跳过待删节点"
  });

  push({
    title: "返回 dummy.next",
    description: `dummy 是假头，真正的头是 dummy.next；最终链表 [${remain.join(", ")}]${delIndex === 0 ? "，删除的是原头节点，dummy 让这一步无需特判。" : "。"}`,
    codeLines: { py: [16], js: [13] },
    variables: [
      { name: "dummy.next", value: remain.length ? String(remain[0]) : "null", changed: true }
    ],
    visual: buildListVisual(data, { slow, fast, deletedIndex: delIndex }),
    invariant: "终止：dummy.next 是删除后的完整链表。"
  });

  return steps;
}

/** 对照场景：两次遍历，先数长度再走到待删前驱。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const k = data.n;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const target = n - k;
  let counted = 0;
  let current = 0;
  let firstQuiz = true;

  push({
    title: "第一遍：数出链表长度",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点，要删除倒数第 ${k} 个，即下标 ${target}；第一次遍历只做计数，不记任何指针。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "length", value: "0", changed: true },
      { name: "target", value: String(target), changed: true }
    ],
    visual: buildTimelineVisual(data, { counted, current }),
    invariant: "计数阶段与 n 无关，只统计节点总数。"
  });

  while (current < n) {
    if (steps.length >= MAX_STEPS) break;
    counted += 1;
    push({
      title: `数到第 ${counted} 个：下标 ${current}`,
      description: `length 从 ${counted - 1} 增加到 ${counted}；当前节点值 ${values[current]}，下标 ${current}，第一遍结束后就能算出待删下标 ${n} - ${k} = ${target}。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "length", value: String(counted), changed: true },
        { name: "node", value: `下标${current}`, changed: true }
      ],
      visual: buildTimelineVisual(data, { counted, current }),
      invariant: `length 等于已经数过的节点数 ${counted}。`,
      quizPrompt: firstQuiz
        ? {
            question: `数完长度 ${n} 后，倒数第 ${k} 个的下标是？`,
            options: [`${target}`, `${k}`, `${n}`],
            answerIndex: 0,
            explanation: "下标从 0 开始：n - k 就是倒数第 k 个的正数下标。"
          }
        : undefined
    });
    firstQuiz = false;
    current += 1;
  }

  push({
    title: `长度确定：${n}，待删下标 ${target}`,
    description: `第一遍得到 length=${n}；用 length - n 得到待删下标 ${target}，第二遍从 dummy 走 ${target} 步就能停在前驱上。`,
    codeLines: { py: [7, 8], js: [8, 9] },
    variables: [
      { name: "length", value: String(n), changed: false },
      { name: "prev", value: "dummy", changed: true }
    ],
    visual: buildTimelineVisual(data, { counted, current: 0, showTarget: true }),
    invariant: "dummy 让第二遍也统一处理删头的情况。"
  });

  let prev = -1;
  for (let step = 0; step < target; step += 1) {
    if (steps.length >= MAX_STEPS) break;
    prev = prev === -1 ? 0 : prev + 1;
    push({
      title: `第二遍第 ${step + 1} 步：prev 到下标 ${prev}`,
      description: `prev 从 ${step === 0 ? "dummy" : `下标${prev - 1}`} 走到下标 ${prev}（值 ${values[prev]}）；还需要走 ${target - step - 1} 步才到待删前驱。`,
      codeLines: { py: [10], js: [11] },
      variables: [
        { name: "prev", value: `下标${prev}`, changed: true },
        { name: "剩余步数", value: String(target - step - 1), changed: true }
      ],
      visual: buildTimelineVisual(data, { counted, current: prev, showTarget: true }),
      invariant: `prev 走过 ${step + 1} 步，最终要走 ${target} 步。`
    });
  }

  const delIndex = target;
  const remain = values.filter((_, index) => index !== delIndex);
  push({
    title: `删除下标 ${delIndex}：${values[delIndex]}`,
    description: `prev 停在下标 ${prev}，prev.next 就是下标 ${delIndex}（值 ${values[delIndex]}）；执行 prev.next = prev.next.next，结果 [${remain.join(", ")}]。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "prev.next", value: delIndex + 1 < n ? `下标${delIndex + 1}` : "null", changed: true },
      { name: "结果", value: `[${remain.join(", ")}]`, changed: true }
    ],
    visual: buildTimelineVisual(data, { counted, current: delIndex, showTarget: true }),
    invariant: "第二遍只走了 target 步，总步数 2n - k 量级，仍是线性。",
    annotation: "两次遍历也能删，但多走一遍"
  });

  push({
    title: "返回 dummy.next",
    description: `第二遍用 dummy 起头，删头节点时 prev 就是 dummy，逻辑统一；最终链表 [${remain.join(", ")}]，长度 ${remain.length}。`,
    codeLines: { py: [12], js: [14] },
    variables: [
      { name: "结果", value: `[${remain.join(", ")}]`, changed: false }
    ],
    visual: buildTimelineVisual(data, { counted, current: n, showTarget: true }),
    invariant: "终止：返回删除后的链表头。"
  });

  return steps;
}

const TRACE_CODE_PY = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    fast = dummy
    slow = dummy
    for _ in range(n + 1):
        fast = fast.next
    while fast:
        slow = slow.next
        fast = fast.next
    slow.next = slow.next.next
    return dummy.next`;

const TRACE_CODE_JS = `function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy;
  let slow = dummy;
  for (let k = 0; k < n + 1; k += 1) {
    fast = fast.next;
  }
  while (fast) {
    slow = slow.next;
    fast = fast.next;
  }
  slow.next = slow.next.next;
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def remove_nth_from_end(head, n):
    length = 0
    node = head
    while node:
        length += 1
        node = node.next
    dummy = ListNode(0, head)
    prev = dummy
    for _ in range(length - n):
        prev = prev.next
    prev.next = prev.next.next
    return dummy.next`;

const CONTRAST_CODE_JS = `function removeNthFromEnd(head, n) {
  let length = 0;
  let node = head;
  while (node) {
    length += 1;
    node = node.next;
  }
  const dummy = new ListNode(0, head);
  let prev = dummy;
  for (let k = 0; k < length - n; k += 1) {
    prev = prev.next;
  }
  prev.next = prev.next.next;
  return dummy.next;
}`;

const PROBLEM_DATA = {
  id: "lc0019",
  number: 19,
  order: 29,
  title: "删除链表的倒数第 N 个结点",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["倒数第 N", "fast 先走 N 步", "dummy 防删头", "一次遍历"],
  tags: ["链表", "双指针", "倒数节点"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0019",
  hrefHot: "problem.html?id=lc0019",
  dataFile: "hot100/data/lc0019.js",
  oneLiner: "dummy 起头，fast 先走 n+1 步，再同步前进，slow 停在前驱上完成删除。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一条单链表和一个整数 n，请删除倒数第 n 个节点，并返回头节点。例如 [1,2,3,4,5]、n=2，要删的是 4，结果是 [1,2,3,5]。</p><p>难点在于链表不能从尾部倒数：如果先数长度再走一遍，需要两次遍历；用快慢指针可以一次遍历完成。</p><p>关键是 fast 先走 n+1 步而不是 n 步：这样当 fast 到 null 时，slow 正好停在待删节点的前一个，才能执行 slow.next = slow.next.next。</p>",
    examples: [
      {
        input: "head = [1,2,3,4,5], n = 2",
        output: "[1,2,3,5]",
        explanation:
          "fast 先走 3 步到节点 3；同步前进，fast 到尾时 slow 在节点 3（值 3），它的下一个是 4，跳过后得到 [1,2,3,5]。"
      },
      {
        input: "head = [1], n = 1",
        output: "[]",
        explanation:
          "只有一个节点且要删它：dummy 指向 1，fast 走 2 步到 null，slow 停在 dummy，dummy.next = dummy.next.next 得到 null，返回空链表。"
      }
    ],
    constraints: [
      "节点数 1~30：规模很小，但面试会追问 n 很大时的越界处理，所以 n 的合法性必须在解析时检查。",
      "1 <= n <= size：n 一定合法，不会超过链表长度；如果允许越界，需要额外判断。",
      "0 <= Node.val <= 100：值不重要，删除只依赖位置；重复值也不影响正确性。",
      "要求返回头节点：删的可能是头节点本身，所以必须用 dummy，否则要单独特判。",
      "进阶要求一次遍历：快慢指针方案只走一遍，两次遍历方案也线性但不是最优常数。"
    ],
    terms: [
      "倒数第 n 个：从尾部数第 n 个，正数下标为 size - n。",
      "dummy：指向原头的假节点，让删头与删中间统一。",
      "前驱：待删节点的前一个，slow 最终停在它上面。",
      "间距：fast 与 slow 之间相隔的节点数，固定为 n+1。",
      "跳链：slow.next = slow.next.next。"
    ]
  },

  hints: [
    "识别题型：题目要求删除倒数第 n 个节点，并且进阶要求一次遍历；看到“倒数、链表、一次遍历”就该想到快慢指针加固定间距。",
    "找不变量：fast 与 slow 同时出发，fast 先走 n+1 步；之后两者同速前进，间距永远保持 n+1，所以 fast 到尾时 slow 恰好在待删节点的前驱。",
    "选数据结构：dummy 指向头节点，fast、slow 都从 dummy 出发；循环结束后执行 slow.next = slow.next.next，返回 dummy.next。"
  ],

  analogyHtml:
    "<p>生活类比：一列火车，你想拆掉倒数第 n 节车厢，但只能从头开始走。你让助手先向前走 n+1 节，然后两人以同样的速度一起走；助手走到车尾外面时，你刚好站在待拆车厢的前一节，伸手就能把它摘掉。</p><p>为什么不先走 n 节？那样你最终会站在待拆车厢本身，而单链表没有 prev 指针，摘不掉自己。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 两次遍历：先数长度再走一遍</div><div class=\"compare-body\"><ul><li>第一遍数出长度 L，第二遍从头走 L-n 步找到前驱。</li><li>时间 O(L) 但走两遍，常数是快慢指针的两倍。</li></ul><div class=\"compare-highlight\">冗余来源：长度信息在第二遍其实是多余的前缀，快慢指针用间距代替了它。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：fast 先走 n+1 步</div><div class=\"compare-body\"><ul><li>fast 与 slow 保持 n+1 的间距同速前进，fast 到尾时 slow 就是前驱。</li><li>时间 O(L)，空间 O(1)，只遍历一遍。</li></ul><div class=\"compare-highlight\">优化依据：不需要知道总长度，间距本身就编码了“倒数第 n 个”的信息。</div></div></div>",

  insightHtml:
    "<p>状态定义：fast 与 slow 都从 dummy 出发，间距固定为 n+1。</p><p>转移：先让 fast 单独走 n+1 步；然后每轮 slow 与 fast 各走一步，间距不变。</p><p>为什么正确：设链表长 L。fast 从 dummy 出发走 L+1 步到达 null；slow 比 fast 少走 n+1 步，所以 slow 停在 L-n 的位置。dummy 是下标 -1，因此 slow 指向下标 L-n-1 的节点，也就是原链表倒数第 n+1 个，即待删节点的前驱。</p>",

  proofHtml:
    "<p>初始化：fast = slow = dummy，间距 0；fast 先走 n+1 步后间距为 n+1。</p><p>保持：同步循环里两者都走一步，间距始终为 n+1；fast 不会越过 null 后继续访问。</p><p>终止：fast 为 null 时，slow 与尾部的距离是 n，所以 slow.next 就是倒数第 n 个；删除它后返回 dummy.next，即使删的是头节点也正确。</p>",

  walkthroughHtml:
    "<ol><li>初始：链表 [1,2,3,4,5]，n=2，dummy→1，fast=slow=dummy。</li><li>fast 走 3 步：dummy→1→2→3，fast 在 3。</li><li>同步第 1 轮：slow 到 1，fast 到 4。</li><li>同步第 2 轮：slow 到 2，fast 到 5。</li><li>同步第 3 轮：slow 到 3，fast 到 null，退出。</li><li>slow.next 是 4：执行 slow.next = slow.next.next，3 直接指向 5。</li><li>结果 [1,2,3,5]，长度从 5 变成 4。</li></ol>",

  complexity: {
    time: "O(L)",
    space: "O(1)",
    best: "O(L)",
    worst: "O(L)",
    amortized: "O(L)",
    reason:
      "fast 先走 n+1 步，随后两指针合计再走 2(L-n) 步，总步数约 2L，仍是 O(L)；两次遍历方案也是 O(L) 但常数更大。空间只有 dummy、fast、slow 三个引用，O(1)。",
    prerequisites: ["单链表", "n 合法", "允许改 next 指针"],
    signals: ["删除倒数第 n 个", "dummy", "快慢指针", "一次遍历"]
  },

  figures: [
    {
      id: "fig-gap",
      title: "固定间距 n+1：fast 到尾，slow 在前驱",
      instruction:
        "点击 fast、slow、间距、dummy 与待删节点热点；切换“间距快照 / 删除前后”视角，拖动滑杆对比删除前后的链表。",
      caption: "间距是 n+1 而不是 n：slow 要停在前驱上，才能改 next。",
      svgModes: [
        {
          id: "mode-gap",
          label: "快照：fast 已领先 3 个节点（n=2）",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="固定间距快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">链表 1→2→3→4→5，n=2：fast 与 slow 间距 3</text>
  <rect x="50" y="96" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="80" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">D</text>
  <rect x="130" y="96" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="160" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">1</text>
  <rect x="210" y="96" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="240" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">2</text>
  <rect x="290" y="96" width="60" height="38" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="320" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">3</text>
  <rect x="370" y="96" width="60" height="38" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="400" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
  <rect x="450" y="96" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="480" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">5</text>
  <g data-hotspot="hs-fast" tabindex="0">
    <polygon points="306,150 326,150 316,166" fill="var(--algo-ptr-b)"/>
    <text x="316" y="184" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">fast 已走 3 步</text>
  </g>
  <g data-hotspot="hs-slow" tabindex="0">
    <polygon points="66,150 86,150 76,166" fill="var(--algo-ptr-a)"/>
    <text x="76" y="184" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow 在 dummy</text>
  </g>
  <g data-hotspot="hs-gap" tabindex="0">
    <path d="M 90 220 L 306 220" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="198" y="244" text-anchor="middle" font-size="12" fill="var(--accent)">间距 = n + 1 = 3</text>
  </g>
  <g data-hotspot="hs-dummy" tabindex="0">
    <rect x="50" y="270" width="180" height="34" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="140" y="292" text-anchor="middle" font-size="12" fill="var(--text-primary)">dummy 让删头无需特判</text>
  </g>
  <g data-hotspot="hs-target" tabindex="0">
    <rect x="400" y="270" width="280" height="34" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="540" y="292" text-anchor="middle" font-size="12" fill="var(--text-primary)">目标：倒数第 2 个，即节点 4</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-fast",
              title: "fast 领先",
              detail:
                "fast 已经从 dummy 走了三步，到达值为三的节点；这三步等于 n 加一，是后面同步前进时保持间距的关键，少走一步就会停在待删节点本身。"
            },
            {
              id: "hs-slow",
              title: "slow 在起点",
              detail:
                "slow 还停在 dummy 上，它负责最终指向待删节点的前驱；dummy 的存在让删除头节点时 slow 依然有实体节点可以操作，不需要额外判断。"
            },
            {
              id: "hs-gap",
              title: "间距 n+1",
              detail:
                "两个指针之间相隔三个节点，恰好是 n 加一；同步前进时这个间距不变，所以 fast 触底时 slow 距离尾部正好是 n，停在前驱上。"
            },
            {
              id: "hs-dummy",
              title: "dummy 的意义",
              detail:
                "如果没有 dummy，删除头节点时 slow 无处可停，还要单独判断；有了假头，删头与删中间完全一样，代码更短也更不容易错。"
            },
            {
              id: "hs-target",
              title: "待删节点",
              detail:
                "倒数第二个是值为四的节点，正数下标三；slow 最终会停在它前面的值三上，然后执行跳链完成删除，整个过程只改一个指针。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "删除前",
              afterLabel: "删除后",
              sliderLabel: "拖动滑杆对比删除前后的链表",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"删除前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4 → 5</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"删除后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 2 → 3 → 5</text></svg>"
            }
          ]
        },
        {
          id: "mode-delete",
          label: "删除动作：slow.next = slow.next.next",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="删除动作">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">只改一个指针：前驱跳过待删节点</text>
  <rect x="80" y="110" width="90" height="44" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="125" y="138" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  <rect x="240" y="110" width="90" height="44" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="285" y="138" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  <rect x="400" y="110" width="90" height="44" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="445" y="138" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  <path d="M 170 132 L 236 132" stroke="var(--text-muted)" stroke-width="2"/>
  <path d="M 330 132 L 396 132" stroke="var(--text-muted)" stroke-width="2"/>
  <g data-hotspot="hs-prev" tabindex="0">
    <text x="125" y="96" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow（前驱）</text>
  </g>
  <g data-hotspot="hs-del" tabindex="0">
    <text x="285" y="96" text-anchor="middle" font-size="12" fill="var(--algo-error-border)">待删节点</text>
  </g>
  <g data-hotspot="hs-relink" tabindex="0">
    <path d="M 170 132 Q 285 220 400 132" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="285" y="244" text-anchor="middle" font-size="12" fill="var(--accent)">新链接：3 直接指向 5</text>
  </g>
  <g data-hotspot="hs-return" tabindex="0">
    <rect x="120" y="280" width="520" height="36" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="303" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回 dummy.next，而不是被删节点或 dummy</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-prev",
              title: "前驱 slow",
              detail:
                "slow 停在值为三的节点上，它是待删节点的前一个；只有站在前驱位置，才能通过修改它的 next 把目标节点摘掉。"
            },
            {
              id: "hs-del",
              title: "待删节点",
              detail:
                "值为四的节点是倒数第二个，删除后不再出现在链表里；它的 next 仍然指向五，但没有任何节点再指向它，会被回收。"
            },
            {
              id: "hs-relink",
              title: "跳链重连",
              detail:
                "执行跳链赋值，让值为三的节点直接指向值为五的节点；这是常数时间的一步，也是链表删除与数组删除最大的区别，后者还要搬运大量元素。"
            },
            {
              id: "hs-return",
              title: "返回正确的头",
              detail:
                "必须返回假头的下一个节点：如果删的是头节点，原头已经被跳过，只有假头的下一个节点才是新头；返回被删节点更是完全错误，会让结果断链。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "原链表",
        afterLabel: "删除后",
        sliderLabel: "拖动滑杆查看删除前后",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,4,5]，n=2</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"删除后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,5]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "slow", label: "前驱指针" },
        { name: "fast", label: "探路指针" }
      ],
      frameLinks: {
        "hs-relink": { sceneId: "scene-trace-two-pointers", frame: 18 }
      }
    },
    {
      id: "fig-two-pass",
      title: "一次遍历 vs 两次遍历",
      instruction:
        "点击 fast/slow、长度、第二遍与总步数热点；切换“一次遍历 / 两次遍历”视角，对比两种方案的路径。",
      caption: "一次遍历用间距代替长度；两次遍历先数再走，思路更直白但多走一遍。",
      svgModes: [
        {
          id: "mode-onepass",
          label: "一次遍历：间距编码长度",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="一次遍历">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">一趟扫描：先拉开距离，再同步走</text>
  <g data-hotspot="hs-one-fast" tabindex="0">
    <rect x="70" y="84" width="620" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">① fast 单独走 n+1 步，slow 原地不动</text>
  </g>
  <g data-hotspot="hs-one-slow" tabindex="0">
    <rect x="70" y="140" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="166" text-anchor="middle" font-size="13" fill="var(--text-primary)">② fast 与 slow 同速前进，间距保持 n+1</text>
  </g>
  <g data-hotspot="hs-one-end" tabindex="0">
    <rect x="70" y="196" width="620" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="222" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ fast 到 null：slow 在前驱，删除并返回</text>
  </g>
  <g data-hotspot="hs-one-cost" tabindex="0">
    <rect x="70" y="262" width="620" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="288" text-anchor="middle" font-size="13" fill="var(--text-primary)">总步数约 2L - n，时间 O(L)，空间 O(1)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-one-fast",
              title: "先拉开距离",
              detail:
                "fast 先单独走 n 加一步，slow 原地不动；这一步建立了固定间距，也顺便检查了 n 是否越界，因为 fast 若提前变成空值就说明倒数名次超过了链表长度。"
            },
            {
              id: "hs-one-slow",
              title: "同步前进",
              detail:
                "之后两个指针每轮各走一步，间距保持恒定；因为 fast 已经领先，slow 永远落后同样的距离，直到 fast 走到尾部之外，此时 slow 正好停在目标前驱。"
            },
            {
              id: "hs-one-end",
              title: "收尾删除",
              detail:
                "fast 为空时 slow 正好是待删节点的前驱；执行一次跳链并返回假头的下一个节点，整个过程只遍历一遍，不需要预先知道链表长度。"
            },
            {
              id: "hs-one-cost",
              title: "步数分析",
              detail:
                "fast 先走 n 加一步，同步阶段 fast 再走剩余距离、slow 同样走剩余距离，合计约两倍长度，仍然是线性时间，常数比两次遍历小，而且只扫描一趟。"
            }
          ]
        },
        {
          id: "mode-twopass",
          label: "两次遍历：先数长度，再走 L-n 步",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两次遍历">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">两趟扫描：信息更直白</text>
  <g data-hotspot="hs-two-count" tabindex="0">
    <rect x="70" y="84" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一遍：数出长度 L = 5</text>
  </g>
  <g data-hotspot="hs-two-walk" tabindex="0">
    <rect x="70" y="140" width="620" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="166" text-anchor="middle" font-size="13" fill="var(--text-primary)">第二遍：dummy 起走 L-n = 3 步到前驱</text>
  </g>
  <g data-hotspot="hs-two-delete" tabindex="0">
    <rect x="70" y="196" width="620" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="222" text-anchor="middle" font-size="13" fill="var(--text-primary)">删除：prev.next = prev.next.next</text>
  </g>
  <g data-hotspot="hs-two-space" tabindex="0">
    <rect x="70" y="262" width="620" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="288" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(1)，但第二遍多走了 L-n 步</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-two-count",
              title: "第一遍数长度",
              detail:
                "从头到尾走一遍只做计数，得到长度五；这一步不保存任何指针，纯信息收集，也可以顺便检查 n 是否合法。"
            },
            {
              id: "hs-two-walk",
              title: "第二遍定位",
              detail:
                "从假头走长度减 n 步，也就是三步，停在下标二的位置；因为已经知道总长度，所以不需要双指针来维持间距，逻辑更直白。"
            },
            {
              id: "hs-two-delete",
              title: "删除",
              detail:
                "与一次遍历完全相同的跳链操作；区别只在前驱是怎么找到的，删除本身永远是一步，所以两种方案的删除部分可以共用同一段代码。"
            },
            {
              id: "hs-two-space",
              title: "代价对比",
              detail:
                "空间同样常数，但总步数约两倍长度；在链表很长时比快慢指针多走一遍，面试中通常作为基础解先讲，再优化到一次遍历。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "one", label: "一次遍历" },
        { name: "two", label: "两次遍历" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-two-pointers",
      title: "一次遍历：固定间距的双指针",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：fast 先从 dummy 走 n+1 步拉开间距，随后 fast 与 slow 同速前进；fast 到尾时 slow 停在待删前驱，执行跳链并返回 dummy.next。每一帧显示两指针位置、间距与待删目标，并同步高亮双语代码。",
      presets: [
        {
          label: "常规：1,2,3,4,5; n=2",
          value: "1,2,3,4,5; n=2",
          explanation: "删除 4，结果 [1,2,3,5]，slow 停在 3 上。"
        },
        {
          label: "边界：1,2,3,4,5,6,7; n=7",
          value: "1,2,3,4,5,6,7; n=7",
          explanation: "删除头节点 1：fast 直接走到 null，slow 停在 dummy，结果 [2,3,4,5,6,7]。"
        },
        {
          label: "反直觉：1,1,1,1,1; n=2",
          value: "1,1,1,1,1; n=2",
          explanation: "值全相同，只有位置能区分；删除正数第 4 个，结果 [1,1,1,1]。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，再写 n=倒数名次，例如：1,2,3,4,5; n=2",
        placeholder: "例如: 1,2,3,4,5; n=2",
        example: "1,2,3,4,5; n=2",
        limits: `1~${MAX_NODES} 个 32 位整数；n 必须 1~节点数；空串、非整数、越界 n、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "7": "dummy 指向头节点。",
          "8": "fast 从 dummy 出发。",
          "9": "slow 从 dummy 出发。",
          "10": "先走 n+1 步。",
          "11": "fast 单独前进。",
          "12": "直到 fast 到尾。",
          "13": "slow 同步前进。",
          "14": "fast 同步前进。",
          "15": "跳过待删节点。",
          "16": "返回真正的头。"
        },
        js: {
          "2": "dummy 指向头。",
          "3": "fast 起点。",
          "4": "slow 起点。",
          "5": "n+1 步循环。",
          "6": "fast 前进。",
          "8": "同步循环。",
          "9": "slow 前进。",
          "10": "fast 前进。",
          "12": "删除节点。",
          "13": "返回 dummy.next。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：fast 与 slow 间距恒为 n+1；fast 到 null 时 slow 是待删节点的前驱。",
      quizPromptCount: 1,
      ariaLabel: "删除倒数第 N 个节点动画舞台：快慢指针保持固定间距，slow 在前驱处执行跳链删除。"
    },
    {
      id: "scene-contrast-two-pass",
      title: "对照：先数长度，再定位删除",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景用两次遍历完成同样的删除：第一遍数长度 L，第二遍从 dummy 走 L-n 步到前驱。区间时间轴同时显示整条链表、倒数 n 个区间与当前扫描位置，帮助把“长度信息”与“间距信息”对应起来。",
      presets: [
        {
          label: "常规：1,2,3,4,5; n=2",
          value: "1,2,3,4,5; n=2",
          explanation: "长度 5，第二遍走 3 步到下标 2，删除下标 3。"
        },
        {
          label: "边界：1,2,3,4,5,6,7; n=7",
          value: "1,2,3,4,5,6,7; n=7",
          explanation: "长度 7，第二遍走 0 步，prev 就是 dummy，删除头节点。"
        },
        {
          label: "反直觉：1,1,1,1,1; n=2",
          value: "1,1,1,1,1; n=2",
          explanation: "长度 5，第二遍走 3 步，删除下标 3；值重复不影响下标的计算。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，再写 n=倒数名次，例如：1,2,3,4,5; n=2",
        placeholder: "例如: 1,2,3,4,5; n=2",
        example: "1,2,3,4,5; n=2",
        limits: `1~${MAX_NODES} 个 32 位整数；n 必须 1~节点数；空串、非整数、越界 n、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "长度计数从 0 开始。",
          "3": "从头扫描。",
          "5": "每访问一个节点加 1。",
          "6": "前进。",
          "7": "dummy 便于删头。",
          "8": "prev 从 dummy 开始。",
          "10": "走到待删前驱。",
          "11": "跳过待删节点。",
          "12": "返回新头。"
        },
        js: {
          "2": "长度初始 0。",
          "3": "扫描指针。",
          "5": "计数加一。",
          "6": "前进。",
          "8": "dummy。",
          "9": "prev。",
          "11": "走 L-n 步。",
          "13": "删除。",
          "14": "返回新头。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：第一遍后 length 等于节点总数；第二遍 prev 走过 k 步后停在正数下标 k-1，最终停在 L-n-1（前驱）。",
      quizPromptCount: 1,
      ariaLabel: "两次遍历动画舞台：区间时间轴显示链表区间、倒数 n 个区间与扫描位置。"
    }
  ],

  pitfalls: [
    {
      title: "fast 只走 n 步",
      badHtml: "<p>错误做法：for _ in range(n)。</p>",
      goodHtml: "<p>正确做法：for _ in range(n + 1)。</p>",
      badCode: "for _ in range(n):\n    fast = fast.next",
      goodCode: "for _ in range(n + 1):\n    fast = fast.next",
      why: "走 n 步时 fast 到尾后 slow 停在待删节点本身，单链表没有 prev，无法删除自己。"
    },
    {
      title: "不用 dummy，删除头节点时崩溃",
      badHtml: "<p>错误做法：slow 从 head 开始，删除头节点时找不到前驱。</p>",
      goodHtml: "<p>正确做法：slow 与 fast 都从 dummy 开始，最后返回 dummy.next。</p>",
      badCode: "slow = head\nfast = head\n# n == 长度时要删除 head，slow 无前驱",
      goodCode: "dummy = ListNode(0, head)\nslow = fast = dummy\n# slow 可以是 dummy，删除 head 也安全",
      why: "dummy 是头节点的前驱，保证 slow.next 永远是被删节点，不需要特判。"
    },
    {
      title: "返回被删节点或 dummy",
      badHtml: "<p>错误做法：return slow 或 return dummy。</p>",
      goodHtml: "<p>正确做法：return dummy.next。</p>",
      badCode: "slow.next = slow.next.next\nreturn slow",
      goodCode: "slow.next = slow.next.next\nreturn dummy.next",
      why: "slow 只是前驱，dummy 是假头；只有 dummy.next 才是删除后的真正头节点。"
    }
  ],

  interview: [
    {
      question: "为什么 fast 要先走 n+1 步而不是 n 步？",
      answer:
        "要删除节点必须拿到它的前驱。fast 领先 n+1 个节点时，fast 到 null 后 slow 距离 fast 也是 n+1，从 dummy（下标 -1）算起正好停在待删节点（下标 L-n）的前一个，即下标 L-n-1，可以直接修改 next。若只领先 n 步，slow 会停在待删节点本身。",
      followUp: "如果题目改成“删除正数第 n 个”，还要 dummy 吗？"
    },
    {
      question: "n 不合法（大于链表长度）时怎么处理？",
      answer:
        "先数长度或让 fast 在先行阶段检测：如果 fast 在走满 n+1 步之前变成 null，说明 n 超过长度，应返回原链表或报错。LeetCode 保证 1 <= n <= size，但工程代码必须防御。",
      followUp: "如果 n 是 0 或负数呢？"
    },
    {
      question: "能否用递归实现？",
      answer:
        "可以：递归到尾部，回溯时用计数变量从 1 开始加，等于 n 时把当前节点的 next 指向 next.next。时间 O(L)，空间 O(L) 调用栈，不如双指针 O(1) 空间。",
      followUp: "递归写法如何删除头节点？"
    }
  ],

  quiz: [
    {
      question: "fast 应该先走多少步？",
      options: ["n + 1", "n", "n - 1"],
      answerIndex: 0,
      explanation: "多走一步，slow 才会停在待删节点的前驱上。"
    },
    {
      question: "为什么必须使用 dummy？",
      options: ["删除头节点时也有前驱，逻辑统一", "为了让链表更长", "为了提高速度"],
      answerIndex: 0,
      explanation: "头节点没有前驱，dummy 充当它的前驱，避免特判。"
    },
    {
      question: "fast 到 null 时，slow 指向哪里？",
      options: ["待删节点的前一个", "待删节点", "尾节点"],
      answerIndex: 0,
      explanation: "间距为 n+1，fast 触底时 slow 距离尾部 n，正好在前驱。"
    },
    {
      question: "删除操作是哪一行？",
      options: ["slow.next = slow.next.next", "slow = slow.next", "fast = fast.next"],
      answerIndex: 0,
      explanation: "让前驱跳过待删节点，是链表删除的标准写法。"
    }
  ],

  relatedProblems: [
    { id: "lc0021", reason: "合并有序链表同样以 dummy 为主角，dummy 处理边界的思路完全一致。" },
    { id: "lc0206", reason: "反转链表练习 next 指针的改写，是理解“跳链删除”的前置技能。" },
    { id: "lc0142", reason: "环形链表 II 同样用快慢指针的相对距离推导位置，思路相通。" }
  ],
  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
