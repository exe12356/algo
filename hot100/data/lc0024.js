/* ==========================================================================
   hot100/data/lc0024.js — LeetCode 24：两两交换链表中的节点（中等，链表）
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
 * 解析逗号分隔的节点值，例如 "1,2,3,4"。
 * 空串、非法字符、超长输入都返回 ok:false，不抛异常。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的节点值，例如：1,2,3,4" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个节点值，例如：1,2,3,4" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NODES} 个节点值。` };
    }
    const nums = [];
    for (const part of text.replace(/，/g, ",").split(",")) {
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
    if (nums.length === 0) {
      return { ok: false, error: "未解析到任何节点值。" };
    }
    if (nums.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。` };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的整数”书写。" };
  }
}

/** linked-list 载荷：dummy 在行首，next 指针按当前重连状态绘制。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const values = data.nums;
  const n = values.length;
  const links = o.links || values.map((_, i) => (i + 1 < n ? i + 1 : null));
  const dummyNext = links[-1] === undefined ? (n > 0 ? 0 : null) : links[-1];
  const nodeState = (index) => {
    if (index === o.first) return "active";
    if (index === o.second) return "swap";
    if (index === o.third) return "done";
    if (o.swapped && o.swapped.indexOf(index) >= 0) return "done";
    return "idle";
  };
  const nodes = [{ id: "d", value: "D", nextId: dummyNext === null ? null : `n${dummyNext}`, state: o.prev === -1 ? "active" : "idle", row: 0 }];
  values.forEach((value, index) => {
    const next = links[index];
    nodes.push({ id: `n${index}`, value, nextId: next === null || next === undefined ? null : `n${next}`, state: nodeState(index), row: 0 });
  });
  const idOf = (i) => (i === -1 ? "d" : i === null || i === undefined || i >= n ? null : `n${i}`);
  const pointers = [
    { name: "prev", nodeId: idOf(o.prev), color: "a", row: 0 },
    { name: "first", nodeId: idOf(o.first), color: "b", row: 0 },
    { name: "second", nodeId: idOf(o.second), color: "c", row: 0 }
  ];
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** array 载荷：当前递归层的一对节点 + 调用栈/已返回两条辅助行。 */
function buildArrayVisual(data, opts) {
  const o = opts || {};
  const n = data.nums.length;
  const head = o.head === undefined ? 0 : o.head;
  const done = o.done || [];
  return {
    type: "array",
    items: data.nums.map((value, index) => ({
      value,
      label: String(index),
      state:
        index === head
          ? "active"
          : index === head + 1
            ? "swap"
            : done.indexOf(index) >= 0
              ? "done"
              : "idle"
    })),
    pointers: [{ name: "head", index: clampInt(head, 0, Math.max(0, n - 1)), color: "b" }],
    auxRows: [
      { title: "调用栈", items: (o.stack || []).map((d) => `swap(${d})`) },
      { title: "已返回", items: (o.returned || []).map((v) => String(v)) }
    ]
  };
}

/** 主场景：dummy + prev/first/second/third 四指针重连。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const links = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  const swapped = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  let prev = -1;
  let first = null;
  let second = null;
  let third = null;
  let round = 0;
  let firstQuiz = true;
  const nextOf = (i) => {
    if (i === null || i === undefined) return null;
    if (i === -1) return links[-1] === undefined ? (n > 0 ? 0 : null) : links[-1];
    return links[i] === undefined ? null : links[i];
  };

  push({
    title: "初始化：dummy 指向头节点，prev = dummy",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；dummy 是假头，prev 指向“上一对交换后的尾节点”，初始为 dummy，第一对交换的起点就是 prev.next。`,
    codeLines: { py: [7, 8], js: [2, 3] },
    variables: [
      { name: "prev", value: "dummy", changed: true },
      { name: "待交换节点", value: String(n), changed: true }
    ],
    visual: buildListVisual(data, { prev, links, swapped }),
    invariant: "不变量：prev 之前的链表已经完成两两交换，prev.next 是下一对的第一个节点。",
    annotation: "dummy 让头节点也能被统一交换"
  });

  while (nextOf(prev) !== null && nextOf(nextOf(prev)) !== null) {
    if (steps.length >= MAX_STEPS) break;
    round += 1;
    first = nextOf(prev);
    second = nextOf(first);
    third = nextOf(second);

    push({
      title: `第 ${round} 对：first=${first}（值 ${values[first]}），second=${second}（值 ${values[second]}）`,
      description: `prev 在 ${prev === -1 ? "dummy" : `节点${prev}`}，它的 next 是 ${first}、再下一个是 ${second}；third=${third === null ? "null" : `节点${third}（值 ${values[third]}）`} 是这一段之后的位置。`,
      codeLines: { py: [10, 11], js: [5, 6] },
      variables: [
        { name: "first", value: `节点${first}`, changed: true },
        { name: "second", value: `节点${second}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, first, second, third, links, swapped }),
      invariant: "first 与 second 必须成对存在，否则循环条件不成立。"
    });

    push({
      title: `先保存 third = ${third === null ? "null" : third}`,
      description: `third 是 second（节点 ${second}）原来的后继，也就是交换之后 first 应该指向的位置；必须最先保存，否则改完指针就找不到它了。`,
      codeLines: { py: [12], js: [7] },
      variables: [
        { name: "third", value: third === null ? "null" : `节点${third}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, first, second, third, links, swapped }),
      invariant: "third 指向未处理部分，交换过程中不会丢链。",
      quizPrompt: firstQuiz
        ? {
            question: "交换一对节点时，为什么要先保存 third？",
            options: ["后面会改写 second.next 与 first.next，不保存就找不到未处理部分", "为了加快速度", "因为 third 一定是 null"],
            answerIndex: 0,
            explanation: "重连会覆盖原来的 next，先存 third 才能把 first 接回剩余链表。"
          }
        : undefined
    });
    firstQuiz = false;

    if (prev === -1) links[-1] = second;
    else links[prev] = second;
    push({
      title: `① prev.next = second：${prev === -1 ? "dummy" : prev} → ${second}`,
      description: `上一对的尾部（或 dummy）改为指向 ${second}，这样第二节点成为这一对的新头；此时 ${second} 同时被 prev 和它原来的位置指向。`,
      codeLines: { py: [13], js: [8] },
      variables: [
        { name: "prev.next", value: `节点${second}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, first, second, third, links, swapped, highlightEdge: `${prev === -1 ? "d" : `n${prev}`}->n${second}` }),
      invariant: "prev 之后的新头已经确定。"
    });

    links[second] = first;
    push({
      title: `② second.next = first：${second} → ${first}`,
      description: `把 ${second} 的 next 指回 ${first}，完成这一对的局部倒序；注意 ${first} 原来的 next 还指向 ${second}，暂时形成一个小环，下一步必须断开。`,
      codeLines: { py: [14], js: [9] },
      variables: [
        { name: "second.next", value: `节点${first}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, first, second, third, links, swapped, highlightEdge: `n${second}->n${first}` }),
      invariant: "一对内部已经变成 second → first。"
    });

    links[first] = third;
    push({
      title: `③ first.next = third：${first} → ${third === null ? "null" : third}`,
      description: `让 ${first} 指向 ${third === null ? "null" : `节点${third}（值 ${values[third]}）`}，接回剩余链表；这一步同时解开了上一步形成的小环。`,
      codeLines: { py: [15], js: [10] },
      variables: [
        { name: "first.next", value: third === null ? "null" : `节点${third}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, first, second, third, links, swapped, highlightEdge: `n${first}->${third === null ? "null" : `n${third}`}` }),
      invariant: "交换后的对子与剩余链表重新连成一条链。"
    });

    swapped.push(first, second);
    const oldPrev = prev;
    prev = first;
    push({
      title: `④ prev = first = ${first}，进入下一对`,
      description: `prev 从 ${oldPrev === -1 ? "dummy" : `节点${oldPrev}`} 移到 ${first}（值 ${values[first]}），它是这一对交换后的尾节点；下一对的起点是 prev.next = ${nextOf(first) === null ? "null" : nextOf(first)}。`,
      codeLines: { py: [16], js: [11] },
      variables: [
        { name: "prev", value: `节点${prev}`, changed: true },
        { name: "已交换", value: String(swapped.length), changed: true }
      ],
      visual: buildListVisual(data, { prev, links, swapped }),
      invariant: "prev 之前全部完成交换。"
    });

    push({
      title: `条件检查：prev.next ${nextOf(prev) === null ? "为 null" : "存在"}`,
      description: `while 要求 prev.next 与 prev.next.next 都存在：当前 prev.next = ${nextOf(prev) === null ? "null" : `节点${nextOf(prev)}`}，${nextOf(prev) === null ? "后面 0 个节点，循环结束。" : nextOf(nextOf(prev)) === null ? "只剩 1 个节点，不足一对，循环结束。" : "还能组成一对，继续。"}`,
      codeLines: { py: [9], js: [4] },
      variables: [
        { name: "prev.next", value: links[prev] === null || links[prev] === undefined ? "null" : `节点${links[prev]}`, changed: true }
      ],
      visual: buildListVisual(data, { prev, links, swapped }),
      invariant: "不足一对时保持原样，不再交换。"
    });
  }

  const remainHead = nextOf(prev);
  const result = [];
  let cursor = 0;
  let guard = 0;
  while (cursor !== null && cursor !== undefined && guard <= n) {
    result.push(values[cursor]);
    cursor = links[cursor];
    guard += 1;
  }
  push({
    title: `返回 dummy.next：结果 [${result.join(", ")}]`,
    description: `交换结束${remainHead === null || remainHead === undefined ? "" : `，剩余节点 ${remainHead} 保持原样`}；最终链表 [${result.join(", ")}]，共 ${result.length} 个节点，已交换 ${swapped.length} 个。`,
    codeLines: { py: [17], js: [13] },
    variables: [
      { name: "结果", value: `[${result.join(", ")}]`, changed: true },
      { name: "长度", value: String(result.length), changed: true }
    ],
    visual: buildListVisual(data, { prev, links, swapped }),
    invariant: "终止：dummy.next 是交换后的完整链表。",
    annotation: "奇数个时最后一个节点不动"
  });

  return steps;
}

/** 对照场景：递归交换，从尾部一路拼接回来。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const stack = [];
  const returned = [];
  const done = [];
  let head = 0;
  let firstQuiz = true;

  push({
    title: "初始化：调用 swap(0)",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；递归函数 swap(head) 返回“从 head 开始两两交换后的头节点”，第一层传入下标 0。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "head", value: "下标0", changed: true },
      { name: "stack", value: "[]", changed: true }
    ],
    visual: buildArrayVisual(data, { head, stack, returned, done }),
    invariant: "每一层都等待子问题 swap(second.next) 的返回值。",
    annotation: "递归：先深入，再回拼"
  });

  let guard = 0;
  while (head + 1 < n && guard < n + 2) {
    guard += 1;
    stack.push(head);
    push({
      title: `进入 swap(${head})：还成对`,
      description: `下标 ${head} 与 ${head + 1} 都存在（值 ${values[head]} 与 ${values[head + 1]}），所以不是基线；保存 first=${head}、second=${head + 1}，先去处理后面的部分。`,
      codeLines: { py: [4, 5, 6], js: [4, 5, 6] },
      variables: [
        { name: "first", value: String(head), changed: true },
        { name: "second", value: String(head + 1), changed: true },
        { name: "栈深", value: String(stack.length), changed: true }
      ],
      visual: buildArrayVisual(data, { head, stack, returned, done }),
      invariant: "当前层持有 first 与 second，等子结果回来后重连。",
      quizPrompt: firstQuiz
        ? {
            question: `swap(${head}) 里 first=${head}、second=${head + 1}，first.next 应该接什么？`,
            options: ["swap(second.next) 的返回值", "second", "null"],
            answerIndex: 0,
            explanation: "先递归处理 second 之后的链表，再把 first 接到它的结果上。"
          }
        : undefined
    });
    firstQuiz = false;
    head += 2;
    push({
      title: `递归到下一层：swap(${head})`,
      description: `head 从 ${head - 2} 前进两位到 ${head}；${head + 1 < n ? `下标 ${head} 与 ${head + 1} 仍成对，继续深入。` : `下标 ${head} ${head < n ? "只剩单个节点" : "已经越界"}，即将命中基线。`}`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "head", value: `下标${head}`, changed: true },
        { name: "栈深", value: String(stack.length), changed: true }
      ],
      visual: buildArrayVisual(data, { head, stack, returned, done }),
      invariant: "每深入一层，head 前进两位。"
    });
  }

  push({
    title: `基线：swap(${head}) 返回`,
    description: `${head >= n ? `head=${head} 已经越界（链表长度 ${n}）` : `只剩下标 ${head} 一个节点`}，没有一对可交换，直接返回${head < n ? `节点${head}` : "null"}；开始逐层回溯。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "head", value: head < n ? `下标${head}` : "null", changed: true },
      { name: "返回", value: head < n ? String(values[head]) : "null", changed: true }
    ],
    visual: buildArrayVisual(data, { head: Math.min(head, n - 1), stack, returned, done }),
    invariant: "基线返回的链表已经完成剩余部分的所有交换。"
  });

  let base = head < n ? head : null;
  if (base !== null) {
    returned.unshift(values[base]);
    done.push(base);
    push({
      title: `把 ${values[base]} 放进已返回结果`,
      description: `基线返回的单节点进入结果后缀，已返回 [${returned.join(", ")}]；它是整个结果链的尾部。`,
      codeLines: { py: [3], js: [3] },
      variables: [
        { name: "已返回", value: `[${returned.join(", ")}]`, changed: true }
      ],
      visual: buildArrayVisual(data, { head: Math.min(head, n - 1), stack, returned, done }),
      invariant: "已返回结果始终有序且完整覆盖尾部。"
    });
  }

  let count = 0;
  while (stack.length > 0) {
    if (steps.length >= MAX_STEPS) break;
    const level = stack.pop();
    const first = level;
    const second = level + 1;
    returned.unshift(values[first]);
    returned.unshift(values[second]);
    done.push(first, second);
    count += 1;
    push({
      title: `返回第 ${count} 层：${values[second]} → ${values[first]} → 子结果`,
      description: `子结果头是 ${returned[2] === undefined ? "null" : returned[2]}；执行 first.next = 子结果、second.next = first，然后返回 second=${values[second]}；已返回 [${returned.join(", ")}]。`,
      codeLines: { py: [6, 7, 8], js: [7, 8, 9] },
      variables: [
        { name: "first", value: String(first), changed: true },
        { name: "second", value: String(second), changed: true },
        { name: "已返回", value: `[${returned.join(", ")}]`, changed: true }
      ],
      visual: buildArrayVisual(data, { head: first, stack, returned, done }),
      invariant: "每层返回后，这一对顺序反转并接上子结果。"
    });
  }

  push({
    title: "递归完成：返回最终头节点",
    description: `全部 ${count} 层返回完毕，最终链表 [${returned.join(", ")}]；递归写法每层只处理一对，栈深约为节点数的一半。`,
    codeLines: { py: [8], js: [9] },
    variables: [
      { name: "结果", value: `[${returned.join(", ")}]`, changed: true },
      { name: "栈深", value: "0", changed: true }
    ],
    visual: buildArrayVisual(data, { head: 0, stack: [], returned, done }),
    invariant: "终止：栈空，结果完整。"
  });

  return steps;
}

const TRACE_CODE_PY = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def swap_pairs(head):
    dummy = ListNode(0, head)
    prev = dummy
    while prev.next and prev.next.next:
        first = prev.next
        second = first.next
        third = second.next
        prev.next = second
        second.next = first
        first.next = third
        prev = first
    return dummy.next`;

const TRACE_CODE_JS = `function swapPairs(head) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next && prev.next.next) {
    const first = prev.next;
    const second = first.next;
    const third = second.next;
    prev.next = second;
    second.next = first;
    first.next = third;
    prev = first;
  }
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def swap_pairs(head):
    if not head or not head.next:
        return head
    first = head
    second = head.next
    first.next = swap_pairs(second.next)
    second.next = first
    return second`;

const CONTRAST_CODE_JS = `function swapPairs(head) {
  if (!head || !head.next) {
    return head;
  }
  const first = head;
  const second = head.next;
  first.next = swapPairs(second.next);
  second.next = first;
  return second;
}`;

const PROBLEM_DATA = {
  id: "lc0024",
  number: 24,
  order: 30,
  title: "两两交换链表中的节点",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["两两反转", "四指针重连", "dummy 节点", "递归写法"],
  tags: ["链表", "递归", "节点交换"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0024",
  hrefHot: "problem.html?id=lc0024",
  dataFile: "hot100/data/lc0024.js",
  oneLiner: "dummy 打底，保存 third 后按 prev→second→first→third 的顺序重连。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一条单链表，请把相邻的两个节点两两交换，返回交换后的头节点。例如 [1,2,3,4] 变成 [2,1,4,3]；如果节点数是奇数，最后一个节点保持不动。</p><p>只能改指针，不能只交换值：交换节点本身的连接关系才是题目要求，也是面试考察的重点。</p><p>dummy 很关键：头节点也要参与交换，有了假头，第一对与后面每一对的操作完全一致。</p>",
    examples: [
      {
        input: "head = [1,2,3,4]",
        output: "[2,1,4,3]",
        explanation:
          "第一对 1、2 交换成 2→1，第二对 3、4 交换成 4→3，第一对的尾 1 指向第二对的新头 4，得到 2→1→4→3。"
      },
      {
        input: "head = [1,2,3]",
        output: "[2,1,3]",
        explanation:
          "第一对 1、2 交换成 2→1；剩下单个 3 不足一对，保持原样，最终 2→1→3。"
      }
    ],
    constraints: [
      "节点数 0~100：规模小，递归也安全；但空链表时直接返回 null，所以代码要先判断 head 是否为空。",
      "0 <= Node.val <= 100：值不重要，交换的是节点连接；重复值也不影响正确性。",
      "必须交换节点而不是值：面试官会检查你改的是 next 指针，而不是只交换 val。",
      "奇数个节点时最后一个不动：循环条件和“是否成对”的判断必须覆盖这一点。",
      "不允许修改节点值：只能改指针，返回新的头。"
    ],
    terms: [
      "first / second：当前这一对的两个节点。",
      "third：second 原来的后继，交换后接到 first 后面。",
      "prev：上一对交换后的尾节点，也是下一对的前驱。",
      "dummy：头节点之前的假节点，统一所有对的操作。",
      "重连顺序：prev→second、second→first、first→third。"
    ]
  },

  hints: [
    "识别题型：题目要求“两两交换节点、不能只换值”；看到链表 + 成对反转，就要想到四指针重连或递归。",
    "找不变量：prev 之前的部分已经完成交换；每轮先保存 third，再依次改 prev.next、second.next、first.next，最后 prev 前进到 first。",
    "选数据结构：迭代需要 dummy 和 prev/first/second/third 四个指针；递归则把 first.next 交给子问题，再让 second.next = first。"
  ],

  analogyHtml:
    "<p>生活类比：一排手拉手的小朋友，要求每两个人互换位置。你站在队伍前面，手里牵着已经排好的部分；每次抓住接下来两个小朋友，先记住第三个人在哪，再把第二个拉到前面、第一个放到第二个后面、第一个再牵住第三个人。做完这一对，你往前走两步，继续下一对。</p><p>如果最后只剩一个小朋友，他不参与交换，直接留在队尾即可。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：只交换节点值</div><div class=\"compare-body\"><ul><li>first.val 与 second.val 互换：看起来结果对了，但节点连接完全没变。</li><li>很多工程场景节点带有额外字段或外部引用，换值会破坏身份，面试官通常会直接判错。</li></ul><div class=\"compare-highlight\">冗余来源：题目要求交换节点，值只是节点的一个属性。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：四指针重连</div><div class=\"compare-body\"><ul><li>保存 third 后，按 prev→second→first→third 重连，prev 前进到 first。</li><li>时间 O(n)，空间 O(1)，每个节点只改一次 next。</li></ul><div class=\"compare-highlight\">优化依据：成对处理，局部重连不影响前面的结果，dummy 统一边界。</div></div></div>",

  insightHtml:
    "<p>状态定义：prev 是上一对的尾（初始 dummy），first = prev.next，second = first.next，third = second.next。</p><p>重连顺序：prev.next = second；second.next = first；first.next = third；prev = first。</p><p>为什么正确：三步改完后，局部顺序变成 prev → second → first → third，正好把这一对反转并接回剩余链表；prev 移到 first 后，已处理前缀仍然是完整正确的链表。</p>",

  proofHtml:
    "<p>初始化：prev = dummy，dummy.next = head，已处理部分为空。</p><p>保持：每轮选取 prev 后的一对 first、second，重连后 prev → second → first → third，其中 third 是原来的剩余部分；已交换前缀仍正确，prev 前进到 first，仍是前缀尾。</p><p>终止：当 prev.next 或 prev.next.next 为空时，剩余 0 或 1 个节点，不需要交换；返回 dummy.next 即完整结果，头节点交换也正确。</p>",

  walkthroughHtml:
    "<ol><li>初始：[1,2,3,4]，dummy→1，prev=dummy。</li><li>第 1 对：first=1，second=2，third=3。</li><li>prev.next=2：dummy→2；second.next=1：2→1；first.next=3：1→3。</li><li>prev=1，链表现为 2→1→3→4。</li><li>第 2 对：first=3，second=4，third=null。</li><li>prev.next=4：1→4；second.next=3：4→3；first.next=null：3→null。</li><li>prev=3，循环条件 prev.next 为 null，结束。</li><li>返回 dummy.next=2，结果 [2,1,4,3]。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（迭代）",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每对节点只做常数次指针赋值，共约 n/2 对，所以时间 O(n)；迭代只需要 dummy、prev、first、second、third 几个引用，空间 O(1)。递归写法时间相同，但调用栈约 n/2 层，空间 O(n)。",
    prerequisites: ["单链表", "允许改 next", "能访问任意节点引用"],
    signals: ["两两交换", "四指针", "dummy", "递归"]
  },

  figures: [
    {
      id: "fig-rewire",
      title: "四指针重连：先存 third，再改三条边",
      instruction:
        "点击 prev、first、second、third 与重连顺序热点；切换“快照 / 操作顺序”视角，拖动滑杆对比交换前后。",
      caption: "顺序是保存 third → prev→second → second→first → first→third，最后 prev 前进。",
      svgModes: [
        {
          id: "mode-snapshot",
          label: "快照：处理第一对 1、2 时",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四指针快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">链表 1→2→3→4：正在交换第一对</text>
  <rect x="60" y="92" width="70" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/><text x="95" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">D</text>
  <rect x="170" y="92" width="70" height="38" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="205" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">1</text>
  <rect x="280" y="92" width="70" height="38" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="315" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">2</text>
  <rect x="390" y="92" width="70" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="425" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">3</text>
  <rect x="500" y="92" width="70" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="535" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
  <g data-hotspot="hs-prev" tabindex="0">
    <polygon points="83,160 103,160 93,176" fill="var(--algo-ptr-a)"/>
    <text x="93" y="194" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">prev=dummy</text>
  </g>
  <g data-hotspot="hs-first" tabindex="0">
    <polygon points="193,160 213,160 203,176" fill="var(--algo-ptr-b)"/>
    <text x="203" y="194" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">first=1</text>
  </g>
  <g data-hotspot="hs-second" tabindex="0">
    <polygon points="303,160 323,160 313,176" fill="var(--algo-ptr-c)"/>
    <text x="313" y="194" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">second=2</text>
  </g>
  <g data-hotspot="hs-third" tabindex="0">
    <polygon points="413,160 433,160 423,176" fill="var(--algo-done-border)"/>
    <text x="423" y="194" text-anchor="middle" font-size="12" fill="var(--algo-done-border)">third=3</text>
  </g>
  <g data-hotspot="hs-why" tabindex="0">
    <rect x="100" y="240" width="560" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="265" text-anchor="middle" font-size="13" fill="var(--text-primary)">若先改 first.next，就再也找不到 third=3 了</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-prev",
              title: "prev：上一对尾部",
              detail:
                "prev 指向已经完成交换部分的最后一个节点，第一轮时它就是 dummy；每轮结束时 prev 会前进到这一对的 first，成为下一对的前驱。"
            },
            {
              id: "hs-first",
              title: "first：这一对第一个",
              detail:
                "first 等于 prev.next，是这一对里靠前的节点；交换完成后它会变成这一对的尾部，所以最后 prev 要移到它身上，下一对才能从它的后面接着处理。"
            },
            {
              id: "hs-second",
              title: "second：这一对第二个",
              detail:
                "second 等于 first.next，交换后它变成这一对的新头；前缀的尾节点要指向它，它自己的 next 再指回 first，这样一对内部就完成了倒序。"
            },
            {
              id: "hs-third",
              title: "third：剩余部分入口",
              detail:
                "third 是 second 原来的后继，也是交换后 first 应该指向的位置；它必须最先保存，因为后面两条赋值都会覆盖原指针。"
            },
            {
              id: "hs-why",
              title: "为什么先存 third",
              detail:
                "如果先执行对内倒序，second 与 third 的连接就断了；再想找 third 只能绕回 first，而 first 的 next 也即将被改，最后整段剩余链表都会丢失，后面所有节点都再也访问不到。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "交换前",
              afterLabel: "交换后",
              sliderLabel: "拖动滑杆对比两两交换前后的链表",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">2 → 1 → 4 → 3</text></svg>"
            }
          ]
        },
        {
          id: "mode-order",
          label: "操作顺序：四条赋值不能乱",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="操作顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">每对的固定流程</text>
  <g data-hotspot="hs-order-third" tabindex="0">
    <rect x="70" y="72" width="620" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">① third = second.next（保存剩余部分）</text>
  </g>
  <g data-hotspot="hs-order-prev" tabindex="0">
    <rect x="70" y="126" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="152" text-anchor="middle" font-size="13" fill="var(--text-primary)">② prev.next = second（新头就位）</text>
  </g>
  <g data-hotspot="hs-order-second" tabindex="0">
    <rect x="70" y="180" width="620" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="206" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ second.next = first（对内倒序）</text>
  </g>
  <g data-hotspot="hs-order-first" tabindex="0">
    <rect x="70" y="234" width="620" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">④ first.next = third（接回剩余链）</text>
  </g>
  <g data-hotspot="hs-order-advance" tabindex="0">
    <rect x="70" y="288" width="620" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-secondary)">⑤ prev = first，准备下一对</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-order-third",
              title: "① 保存 third",
              detail:
                "third 是剩余链表的唯一入口，必须先存下来；这一步不改变任何连接，只是把即将被覆盖的信息备份到临时变量。"
            },
            {
              id: "hs-order-prev",
              title: "② 新头就位",
              detail:
                "前缀尾节点的 next 改成 second，让这一对的新头接到已处理前缀后面；此时 second 被两个地方指向，但没关系，下一步会修正其中一个。"
            },
            {
              id: "hs-order-second",
              title: "③ 对内倒序",
              detail:
                "second.next 指回 first，这一对内部变成 second 在前、first 在后；此刻 first 仍然指向 second，形成临时的小环，必须靠下一步把 first 的 next 改成 third 才能断开这个小环。"
            },
            {
              id: "hs-order-first",
              title: "④ 接回剩余链",
              detail:
                "first.next 改成 third，既把 first 接到剩余链表，也解开了上一步的小环；到这里这一对彻底完成，链表重新是一条直线，可以安全进入下一对。"
            },
            {
              id: "hs-order-advance",
              title: "⑤ prev 前进",
              detail:
                "prev 移到 first，也就是这一对的尾部；下一轮从这里继续，已处理前缀始终完整正确，这也是整个算法不变量的维护方式。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "原链表",
        afterLabel: "两两交换后",
        sliderLabel: "拖动滑杆查看交换前后",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,4,5]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[2,1,4,3,5]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "pair", label: "当前对" },
        { name: "done", label: "已完成" }
      ],
      frameLinks: {
        "hs-order-first": { sceneId: "scene-trace-rewire", frame: 10 }
      }
    },
    {
      id: "fig-iter-rec",
      title: "迭代 vs 递归：两种重连视角",
      instruction:
        "点击迭代前缀、递归返回、栈深与奇数尾巴热点；切换“迭代 / 递归”视角，比较两种写法。",
      caption: "迭代从前往后改指针；递归先深入到底，再从后往前拼接。",
      svgModes: [
        {
          id: "mode-iter",
          label: "迭代：prev 前缀 + 当前对",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="迭代视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">迭代：已处理前缀不断增长</text>
  <g data-hotspot="hs-iter-done" tabindex="0">
    <rect x="60" y="84" width="300" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="210" y="111" text-anchor="middle" font-size="13" fill="var(--text-primary)">已完成：2→1→4→3…</text>
  </g>
  <g data-hotspot="hs-iter-pair" tabindex="0">
    <rect x="390" y="84" width="310" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="545" y="111" text-anchor="middle" font-size="13" fill="var(--text-primary)">当前对：first、second</text>
  </g>
  <g data-hotspot="hs-iter-odd" tabindex="0">
    <rect x="60" y="156" width="640" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="183" text-anchor="middle" font-size="13" fill="var(--text-primary)">奇数尾巴：prev.next.next 为空，单节点原样保留</text>
  </g>
  <g data-hotspot="hs-iter-space" tabindex="0">
    <rect x="60" y="228" width="640" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间 O(1)：只改指针，不新建节点</text>
  </g>
  <g data-hotspot="hs-iter-dummy" tabindex="0">
    <rect x="60" y="292" width="640" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-secondary)">dummy 让头节点交换与中间交换走同一段代码</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-iter-done",
              title: "已处理前缀",
              detail:
                "prev 之前的所有节点都已完成两两交换，顺序正确且与剩余部分连通；这是迭代法最重要的不变量，也是正确性证明的核心。"
            },
            {
              id: "hs-iter-pair",
              title: "当前对",
              detail:
                "first 与 second 是这一轮要交换的两个节点；交换后 second 在前、first 在后，first 成为新的 prev，而 second 成为这一对对外的新头，必须由前缀尾节点指向它。"
            },
            {
              id: "hs-iter-odd",
              title: "奇数尾巴",
              detail:
                "如果最后只剩一个节点，prev.next.next 为空，循环条件不成立，它保持原位；这正是题目要求的“奇数个时最后一个不动”。"
            },
            {
              id: "hs-iter-space",
              title: "空间常数",
              detail:
                "迭代只改现有节点的 next，不新建任何节点，指针变量也只有常数个；所以在原地操作这一点上它优于递归。"
            },
            {
              id: "hs-iter-dummy",
              title: "dummy 的作用",
              detail:
                "头节点没有前驱，如果不加 dummy，第一对交换必须单独处理；dummy 充当永久前驱，让所有对的操作完全一致，代码里只有一种分支。"
            }
          ]
        },
        {
          id: "mode-rec",
          label: "递归：先深入，再逐层拼接",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">递归：swap(head) = second → first → swap(third)</text>
  <g data-hotspot="hs-rec-base" tabindex="0">
    <rect x="60" y="84" width="640" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="111" text-anchor="middle" font-size="13" fill="var(--text-primary)">基线：head 为空或 head.next 为空，直接返回 head</text>
  </g>
  <g data-hotspot="hs-rec-call" tabindex="0">
    <rect x="60" y="156" width="640" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="183" text-anchor="middle" font-size="13" fill="var(--text-primary)">递归：first.next = swap(second.next)</text>
  </g>
  <g data-hotspot="hs-rec-return" tabindex="0">
    <rect x="60" y="228" width="640" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="255" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回：second.next = first，return second</text>
  </g>
  <g data-hotspot="hs-rec-depth" tabindex="0">
    <rect x="60" y="292" width="640" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-secondary)">栈深约 n/2：偶数节点时每层处理一对，奇数时最后一层是基线</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-rec-base",
              title: "基线",
              detail:
                "head 为空或只有一个节点时没有成对可换，直接返回 head；这一行同时覆盖了空链表与奇数长度的尾巴，是最重要的边界判断。"
            },
            {
              id: "hs-rec-call",
              title: "递归调用",
              detail:
                "先保存 first、second，再让 first.next 等于子问题的返回值；此时 first 已经指向交换后的剩余链表，等子结果回来就能直接拼接。"
            },
            {
              id: "hs-rec-return",
              title: "返回",
              detail:
                "把 second.next 指回 first，然后返回 second 作为这一层的新头；子问题返回值已经被 first 接住，不会丢失，逐层返回就得到完整链表。"
            },
            {
              id: "hs-rec-depth",
              title: "栈深",
              detail:
                "每层消耗两个节点，所以栈深约为节点数的一半；一百个节点也只有五十层，安全，但超长链表仍需迭代写法。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "iter", label: "迭代" },
        { name: "rec", label: "递归" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-rewire",
      title: "迭代重连：dummy + 四指针",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：prev 维护已交换前缀的尾部，每轮定位 first、second、third，先保存 third，再按 prev→second→first→third 重连，最后 prev 前进到 first。每一帧显示指针位置与当前连接，并同步高亮双语代码。",
      presets: [
        {
          label: "常规：1,2,3,4,5,6",
          value: "1,2,3,4,5,6",
          explanation: "三对全部交换，结果 [2,1,4,3,6,5]。"
        },
        {
          label: "边界：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "奇数长度：两对交换后剩 5，结果 [2,1,4,3,5]。"
        },
        {
          label: "反直觉：1,1,1,1",
          value: "1,1,1,1",
          explanation: "值全部相同，交换的仍是指针；结果节点顺序倒置但值不变。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,3,4",
        placeholder: "例如: 1,2,3,4",
        example: "1,2,3,4",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "7": "dummy 指向头节点。",
          "8": "prev 从 dummy 开始。",
          "9": "至少要有两个节点才成对。",
          "10": "这一对的第一个。",
          "11": "这一对的第二个。",
          "12": "先保存剩余部分入口。",
          "13": "前缀接到新头。",
          "14": "对内倒序。",
          "15": "接回剩余部分。",
          "16": "prev 前进到这一对尾部。",
          "17": "返回真正的头。"
        },
        js: {
          "2": "dummy。",
          "3": "prev 初始化。",
          "4": "成对条件。",
          "5": "first。",
          "6": "second。",
          "7": "third 备份。",
          "8": "前缀接新头。",
          "9": "对内倒序。",
          "10": "接回剩余链。",
          "11": "prev 前进。",
          "13": "返回 dummy.next。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：prev 之前的部分已完成两两交换；prev.next 是下一对的第一个节点；本轮重连不丢失剩余链表。",
      quizPromptCount: 1,
      ariaLabel: "两两交换链表动画舞台：dummy 与四指针协同重连，节点连接关系逐帧更新。"
    },
    {
      id: "scene-contrast-recursion",
      title: "对照：递归先深入再拼接",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景用数组视角展示递归写法：swap(head) 先保存 first、second，再递归处理 second.next，返回后执行 second.next = first。调用栈与已返回结果两条辅助行同步显示，帮助理解回溯拼接的顺序。",
      presets: [
        {
          label: "常规：1,2,3,4,5,6",
          value: "1,2,3,4,5,6",
          explanation: "递归三层后到达基线，返回时从尾部向前拼成 [2,1,4,3,6,5]。"
        },
        {
          label: "边界：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "最后一层只剩 5，基线直接返回，结果 [2,1,4,3,5]。"
        },
        {
          label: "反直觉：1,1,1,1",
          value: "1,1,1,1",
          explanation: "值相同，但每层返回的是不同的节点引用，顺序依然是 [1,1,1,1]。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,3,4",
        placeholder: "例如: 1,2,3,4",
        example: "1,2,3,4",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空或单节点是基线。",
          "3": "直接返回。",
          "4": "first 是当前头。",
          "5": "second 是下一个。",
          "6": "递归处理剩余部分。",
          "7": "first 接上子结果。",
          "8": "second 指回 first。",
          "9": "返回新头 second。"
        },
        js: {
          "2": "基线判断。",
          "3": "直接返回。",
          "5": "first。",
          "6": "second。",
          "7": "递归子问题。",
          "8": "first.next 接上。",
          "9": "second.next 指回。",
          "10": "返回 second。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：调用栈中每层保存 first、second；已返回结果是剩余部分交换后的完整链表头。",
      quizPromptCount: 1,
      ariaLabel: "递归交换动画舞台：数组节点高亮当前对，调用栈与已返回结果两条辅助行同步更新。"
    }
  ],

  pitfalls: [
    {
      title: "先改指针再保存 third",
      badHtml: "<p>错误做法：先执行 second.next = first 或 first.next = third 之前没存 third。</p>",
      goodHtml: "<p>正确做法：先 third = second.next。</p>",
      badCode: "prev.next = second\nsecond.next = first\nfirst.next = second.next  # 已经错了",
      goodCode: "third = second.next\nprev.next = second\nsecond.next = first\nfirst.next = third",
      why: "重连会覆盖原来的 next，不先保存 third 就找不到剩余链表，后半段全部丢失。"
    },
    {
      title: "prev 忘记前进",
      badHtml: "<p>错误做法：重连后不移动 prev。</p>",
      goodHtml: "<p>正确做法：prev = first。</p>",
      badCode: "first.next = third\n# 缺少 prev = first",
      goodCode: "first.next = third\nprev = first",
      why: "prev 不前进，下一轮会重复交换同一对，甚至形成死循环或覆盖已处理前缀。"
    },
    {
      title: "循环条件漏掉 prev.next.next",
      badHtml: "<p>错误做法：while prev.next。</p>",
      goodHtml: "<p>正确做法：while prev.next and prev.next.next。</p>",
      badCode: "while prev.next:\n    first = prev.next\n    second = first.next  # 奇数长度时 second 为 None",
      goodCode: "while prev.next and prev.next.next:\n    first = prev.next\n    second = first.next",
      why: "奇数长度时最后只剩一个节点，second 为 null，再取 second.next 会报错。"
    }
  ],

  interview: [
    {
      question: "递归写法为什么空间是 O(n)？",
      answer:
        "每层递归都保存 first、second 和返回地址，深度约为节点数的一半，所以是 O(n/2)=O(n)。迭代写法只用了常数个指针，空间 O(1)，在长链表上更稳妥。",
      followUp: "能否把递归改成尾递归以减少栈？"
    },
    {
      question: "如果是 K 个一组交换，思路怎么变？",
      answer:
        "先检查剩余是否够 K 个，不够就原样返回；够的话在组内反转 K 个节点，再把组头组尾与前后拼接，递归或迭代处理下一组。K=2 就是本题；核心仍是先保存组外入口再重连。",
      followUp: "K 不固定时如何高效判断剩余长度？"
    },
    {
      question: "为什么必须交换节点而不是值？",
      answer:
        "题目要求的是节点连接关系改变；真实场景节点可能带外部引用、额外字段或卫星数据，换值会让所有指向旧节点的引用错乱。面试中只交换值通常会被直接指出不符合要求。",
      followUp: "什么情况下交换值反而是合理的？"
    }
  ],

  quiz: [
    {
      question: "每对节点重连时，第一步应该做什么？",
      options: ["保存 third = second.next", "prev.next = second", "second.next = first"],
      answerIndex: 0,
      explanation: "后续赋值会覆盖 next，必须先保存剩余部分的入口。"
    },
    {
      question: "为什么需要 dummy 节点？",
      options: ["头节点也要交换，dummy 充当它的前驱", "为了让链表更长", "为了保存结果"],
      answerIndex: 0,
      explanation: "有 dummy 后，第一对与后面每一对的操作完全一致。"
    },
    {
      question: "节点数为奇数时，最后一个节点会怎样？",
      options: ["保持原样，不再交换", "被删除", "与 dummy 交换"],
      answerIndex: 0,
      explanation: "循环条件要求成对，剩余单个节点原样保留。"
    },
    {
      question: "迭代写法每轮结束后 prev 应该指向哪里？",
      options: ["这一对的尾部 first", "这一对的头部 second", "dummy"],
      answerIndex: 0,
      explanation: "prev 是已处理前缀的尾，交换后这一对尾部是 first。"
    }
  ],

  relatedProblems: [
    { id: "lc0025", reason: "K 个一组翻转是本题的推广：K=2 时就是两两交换，组内反转与组间拼接的思路一致。" },
    { id: "lc0206", reason: "反转链表是组内重连的基础，先掌握三指针反转再处理成对边界。" },
    { id: "lc0021", reason: "合并有序链表同样依赖 dummy 与尾指针，链表边界处理的套路相通。" }
  ],
  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
