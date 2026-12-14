/* ==========================================================================
   hot100/data/lc0206.js — LeetCode 206：反转链表（简单，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_NODES = 20;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

/** 解析逗号分隔的节点值，例如 "1,2,3,4,5"；异常输入返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的节点值，例如：1,2,3,4,5" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个节点值，例如：1,2,3,4,5" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NODES} 个节点值。` };
    }
    const parts = text.replace(/，/g, ",").split(",");
    const nums = [];
    for (const part of parts) {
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
    if (nums.length === 0) return { ok: false, error: "未解析到任何节点值。" };
    if (nums.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。` };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的整数”书写。" };
  }
}

/** linked-list 载荷：节点保持原始位置，next 指针按当前连接关系绘制。 */
function buildListVisual(values, links, opts) {
  const o = opts || {};
  const nodes = values.map((value, index) => {
    let state = "idle";
    if (index === o.curr) state = "active";
    else if (index === o.prev) state = "done";
    else if (index === o.next) state = "swap";
    return {
      id: `n${index}`,
      value,
      nextId: links[index] === null || links[index] === undefined ? null : `n${links[index]}`,
      state,
      row: 0
    };
  });
  const pointers = [
    { name: "prev", nodeId: o.prev === null || o.prev === undefined ? null : `n${o.prev}`, color: "a" },
    { name: "curr", nodeId: o.curr === null || o.curr === undefined ? null : `n${o.curr}`, color: "b" },
    { name: "next", nodeId: o.next === null || o.next === undefined ? null : `n${o.next}`, color: "c" }
  ];
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** stack-queue 载荷：栈里是待反转节点，新链表按出栈顺序增长。 */
function buildStackVisual(values, opts) {
  const o = opts || {};
  const stackItems = (o.stack || []).map((index, slot) => ({
    value: values[index],
    state: slot === (o.stack || []).length - 1 ? "active" : "idle"
  }));
  const resultItems = (o.result || []).map((index, slot) => ({
    value: values[index],
    state: slot === (o.result || []).length - 1 ? "swap" : "done"
  }));
  return {
    type: "stack-queue",
    inputArray: {
      items: values.map((v, i) => ({ value: v, state: o.scan === i ? "active" : o.scan > i ? "done" : "idle" })),
      pointers: o.scan === undefined ? [] : [{ name: "curr", index: clampInt(o.scan, 0, values.length - 1), color: "b" }]
    },
    containers: [
      { title: "栈：先压入，后弹出", kind: "stack", items: stackItems, capacity: values.length },
      { title: "反转后的新链表", kind: "queue", items: resultItems, capacity: values.length }
    ]
  };
}

/** 主场景：prev/curr/next 三指针迭代反转。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const links = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  let prev = null;
  let curr = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：prev = null，curr = 头节点",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；prev 是已经反转好的新链表头（初始为 null），curr 指向正在处理的第 0 个节点，值为 ${values[0]}。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "prev", value: "null", changed: true },
      { name: "curr", value: `节点0(${values[0]})`, changed: true },
      { name: "已反转个数", value: "0", changed: true }
    ],
    visual: buildListVisual(values, links, { prev, curr, next: 1 < n ? 1 : null }),
    invariant: "不变量：prev 指向已反转部分的头，curr 指向未反转部分的头。",
    annotation: "反转区在前，未处理区在后"
  });

  let processed = 0;
  while (curr !== null) {
    if (steps.length >= MAX_STEPS) break;
    const nextIndex = links[curr];
    const currValue = values[curr];
    const prevValue = prev === null ? "null" : `节点${prev}(${values[prev]})`;

    const frame = {
      title: `处理节点 ${curr}：先保存 next`,
      description: `curr 指向节点 ${curr}（值 ${currValue}），它的 next 是 ${nextIndex === null ? "null" : `节点 ${nextIndex}（值 ${values[nextIndex]}）`}；先保存 next，否则改完指针就找不到后面的节点了。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "prev", value: prevValue, changed: false },
        { name: "curr", value: `节点${curr}(${currValue})`, changed: false },
        { name: "next", value: nextIndex === null ? "null" : `节点${nextIndex}(${values[nextIndex]})`, changed: true }
      ],
      visual: buildListVisual(values, links, { prev, curr, next: nextIndex }),
      invariant: "不变量：next 保存了 curr 原来的后继，断链不会丢失剩余链表。",
      why: `curr 的 next 即将被改写，必须先把 ${nextIndex === null ? "null" : `节点 ${nextIndex}`} 存进临时变量。`
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `处理节点 ${curr} 时，为什么要先保存 next？`,
        options: ["因为马上要改写 curr.next，不保存就找不到后面的节点", "为了加快速度", "因为 next 一定是 null"],
        answerIndex: 0,
        explanation: "curr.next = prev 会覆盖原来的后继，先存 next 才能继续往后走。"
      };
    }
    push(frame);

    links[curr] = prev;
    push({
      title: `断链重连：节点 ${curr} 指向 ${prev === null ? "null" : `节点 ${prev}`}`,
      description: `执行 curr.next = prev：节点 ${curr}（值 ${currValue}）的 next 从 ${nextIndex === null ? "null" : `节点 ${nextIndex}`} 改成 ${prev === null ? "null" : `节点 ${prev}（值 ${values[prev]}）`}；此时它以 ${currValue} 为头接上了已反转部分。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "curr.next", value: prev === null ? "null" : `节点${prev}(${values[prev]})`, changed: true },
        { name: "prev", value: prevValue, changed: false }
      ],
      visual: buildListVisual(values, links, { prev, curr, next: nextIndex, highlightEdge: `n${curr}->${prev === null ? "null" : `n${prev}`}` }),
      invariant: "不变量：已处理节点全部指向更早的节点，不再指向未处理区。",
      annotation: "箭头反向：curr 接上 prev"
    });

    prev = curr;
    push({
      title: `prev 前进到节点 ${prev}`,
      description: `prev 从 ${prevValue} 前进到节点 ${prev}（值 ${values[prev]}），已反转部分从 ${processed} 个节点增加到 ${processed + 1} 个。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "prev", value: `节点${prev}(${values[prev]})`, changed: true },
        { name: "已反转个数", value: String(processed + 1), changed: true }
      ],
      visual: buildListVisual(values, links, { prev, curr, next: nextIndex }),
      invariant: `不变量：prev 始终是已反转部分的头，目前 ${processed + 1} 个节点。`
    });

    curr = nextIndex;
    processed += 1;
    push({
      title: `curr 前进到 ${curr === null ? "null" : `节点 ${curr}`}`,
      description: `curr 从节点 ${prev} 移到 next 保存的位置 ${curr === null ? "null" : `节点 ${curr}（值 ${values[curr]}）`}；未反转部分还剩 ${n - processed} 个节点。`,
      codeLines: { py: [8], js: [8] },
      variables: [
        { name: "curr", value: curr === null ? "null" : `节点${curr}(${values[curr]})`, changed: true },
        { name: "剩余", value: String(n - processed), changed: true }
      ],
      visual: buildListVisual(values, links, { prev, curr, next: curr === null ? null : links[curr] }),
      invariant: "不变量：prev 与 curr 把链表分成已反转、未反转两段。"
    });
  }

  push({
    title: `结束：返回 prev = 节点 ${prev}`,
    description: `curr 变成 null，未反转部分为空；prev 指向节点 ${prev}（值 ${values[prev]}），它是反转后链表的头，完整顺序为 ${values
      .slice()
      .reverse()
      .join("→")}。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "prev", value: `节点${prev}(${values[prev]})`, changed: false },
      { name: "curr", value: "null", changed: true },
      { name: "结果", value: values.slice().reverse().join("→"), changed: true }
    ],
    visual: buildListVisual(values, links, { prev, curr: null, next: null }),
    invariant: "终止：prev 是全部反转后的头，curr 为空。",
    annotation: "全部节点已反转"
  });

  return steps;
}

/** 对照场景：先用栈收集所有节点，再依次弹出重连。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const stack = [];
  const result = [];
  let scan = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：空栈 + 扫描指针",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；准备一个空栈，curr 从第 0 个节点开始，把所有节点依次压栈。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "栈大小", value: "0", changed: true },
      { name: " curr", value: `节点0(${values[0]})`, changed: true }
    ],
    visual: buildStackVisual(values, { stack, result, scan: 0 }),
    invariant: "不变量：栈里保存的是已扫描的节点，顺序与链表一致。",
    annotation: "第一遍：全部压栈"
  });

  while (scan < n) {
    if (steps.length >= MAX_STEPS) break;
    stack.push(scan);
    const frame = {
      title: `压栈：节点 ${scan}（值 ${values[scan]}）`,
      description: `把节点 ${scan} 压入栈，栈大小为 ${stack.length}；栈顶是值 ${values[scan]} 的节点，之后它会最先被弹出。`,
      codeLines: { py: [5], js: [6] },
      variables: [
        { name: "scan", value: String(scan), changed: true },
        { name: "栈", value: `[${stack.map((i) => values[i]).join(", ")}]`, changed: true }
      ],
      visual: buildStackVisual(values, { stack, result, scan }),
      invariant: `不变量：栈内顺序 [${stack.map((i) => values[i]).join(", ")}] 与链表前缀一致。`
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: "把所有节点压栈后，第一个弹出的是哪个？",
        options: ["链表最后一个节点", "链表头节点", "中间节点"],
        answerIndex: 0,
        explanation: "栈是后进先出，最后压入的尾节点最先弹出，正好用来倒序重建。"
      };
    }
    push(frame);
    scan += 1;
  }

  push({
    title: `压栈完成：栈里有 ${n} 个节点`,
    description: `栈顶是尾节点 ${values[n - 1]}，接下来逐个弹出并接到新链表后面；第一个弹出的节点将成为新头。`,
    codeLines: { py: [7, 8], js: [8, 9] },
    variables: [
      { name: "栈大小", value: String(stack.length), changed: true },
      { name: "newHead", value: `节点${stack[stack.length - 1]}`, changed: true }
    ],
    visual: buildStackVisual(values, { stack, result, scan: n }),
    invariant: "不变量：栈顶始终是尚未重连部分中最靠后的节点。"
  });

  const newHead = stack.pop();
  result.push(newHead);
  push({
    title: `弹出并作为新头：节点 ${newHead}（值 ${values[newHead]}）`,
    description: `弹出栈顶节点 ${newHead}，它是原链表尾节点；把它作为新链表头，结果链表目前是 [${result.map((i) => values[i]).join(", ")}]。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "newHead", value: `节点${newHead}`, changed: true },
      { name: "栈大小", value: String(stack.length), changed: true }
    ],
    visual: buildStackVisual(values, { stack, result, scan: n }),
    invariant: "不变量：结果链表从原尾节点开始，按倒序增长。"
  });

  while (stack.length > 0) {
    if (steps.length >= MAX_STEPS) break;
    const popped = stack.pop();
    result.push(popped);
    push({
      title: `弹出节点 ${popped}（值 ${values[popped]}）`,
      description: `从栈中弹出节点 ${popped}，接到结果链表末尾；结果变成 [${result.map((i) => values[i]).join(", ")}]，栈还剩 ${stack.length} 个节点。`,
      codeLines: { py: [11, 12], js: [12, 13] },
      variables: [
        { name: "弹出节点", value: String(values[popped]), changed: true },
        { name: "结果长度", value: String(result.length), changed: true },
        { name: "栈大小", value: String(stack.length), changed: true }
      ],
      visual: buildStackVisual(values, { stack, result, scan: n }),
      invariant: "不变量：结果链表是原链表的后缀倒序。"
    });
  }

  push({
    title: `收尾：尾节点 next 置空，返回新头 ${values[newHead]}`,
    description: `所有节点都已弹出，最后把尾节点的 next 设为 null，否则会指回旧节点形成环；最终链表是 ${result
      .map((i) => values[i])
      .join("→")}。`,
    codeLines: { py: [12, 13], js: [14, 15] },
    variables: [
      { name: "newHead", value: `节点${newHead}(${values[newHead]})`, changed: false },
      { name: "结果", value: result.map((i) => values[i]).join("→"), changed: true }
    ],
    visual: buildStackVisual(values, { stack: [], result, scan: n }),
    invariant: "终止：结果链表完整且无环。",
    annotation: "第二遍：出栈重连"
  });

  return steps;
}

const TRACE_CODE_PY = `def reverse_list(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`;

const TRACE_CODE_JS = `function reverseList(head) {
  let prev = null;
  let curr = head;
  while (curr) {
    const nxt = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  return prev;
}`;

const CONTRAST_CODE_PY = `def reverse_list_stack(head):
    stack = []
    curr = head
    while curr:
        stack.append(curr)
        curr = curr.next
    new_head = stack.pop()
    curr = new_head
    while stack:
        curr.next = stack.pop()
        curr = curr.next
    curr.next = None
    return new_head`;

const CONTRAST_CODE_JS = `function reverseListStack(head) {
  const stack = [];
  let curr = head;
  while (curr) {
    stack.push(curr);
    curr = curr.next;
  }
  let newHead = stack.pop();
  curr = newHead;
  while (stack.length > 0) {
    curr.next = stack.pop();
    curr = curr.next;
  }
  curr.next = null;
  return newHead;
}`;

const PROBLEM_DATA = {
  id: "lc0206",
  number: 206,
  order: 23,
  title: "反转链表",
  difficulty: "简单",
  categoryId: "linked-list",
  estimatedTime: "20~35 分钟",
  signals: ["next 改指", "prev/curr/next", "断链重连", "递归或迭代"],
  tags: ["链表", "递归", "迭代"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0206",
  hrefHot: "problem.html?id=lc0206",
  dataFile: "hot100/data/lc0206.js",
  oneLiner: "用 prev、curr、next 三个指针原地把每条 next 反向，一遍扫描完成反转。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个单链表的头节点 head，请把整条链表反转，并返回新的头节点。</p><p>单链表的每个节点只有一个 next 指针，反转就是把每个节点的 next 从“指向后一个”改成“指向前一个”。难点在于：一旦改写 next，就找不到后面的节点了，所以必须先用临时变量保存 next。</p><p>可以迭代（三指针）也可以递归；迭代只使用常数空间，是面试的标准答案。</p>",
    examples: [
      {
        input: "head = [1,2,3,4,5]",
        output: "[5,4,3,2,1]",
        explanation:
          "节点 1 的 next 改为 null，节点 2 的 next 改为 1，节点 3 的 next 改为 2，节点 4 的 next 改为 3，节点 5 的 next 改为 4；最后返回节点 5。"
      },
      {
        input: "head = [1,2]",
        output: "[2,1]",
        explanation:
          "只有两个节点：prev=null、curr=1、next=2；先让 1 指向 null，再让 2 指向 1，prev 前进到 2，curr 变成 null，返回 2。"
      }
    ],
    constraints: [
      "节点数 0~5000：数量可能很多，递归深度等于节点数，5000 层递归在部分语言会栈溢出，所以迭代更稳妥。",
      "-5000 <= Node.val <= 5000：值可能重复甚至为负数，反转只改指针，不需要比较值。",
      "必须原地反转：不能新建节点再复制值，否则返回的链表与原节点无关；额外空间应为 O(1)。",
      "返回新头：原尾节点变成新头，原头节点的 next 必须变成 null，否则会形成环。",
      "链表无环：保证每个节点只有一个后继，反转过程中不会遇到环。"
    ],
    terms: [
      "prev：已经反转好的那部分链表的头。",
      "curr：当前正在处理的节点。",
      "next：curr 原来的后继，必须先保存。",
      "断链重连：把 curr.next 改指 prev。",
      "新头：原链表的尾节点。"
    ]
  },

  hints: [
    "识别题型：题目要求“反转整条链表并返回新头”，结构是单链表、只允许改指针；看到“原地、O(1) 空间、前后关系翻转”，第一反应就是三指针迭代。",
    "找不变量：把链表分成两段：prev 开头是已反转段（内部指针都指向前一个），curr 开头是未处理段；每一步把 curr 接到 prev 前面，两段长度之和始终等于总节点数。",
    "选数据结构：只要三个引用 prev、curr、next；循环里顺序必须是“存 next → 改 curr.next → prev 前进 → curr 前进”，顺序错了就会丢链。"
  ],

  analogyHtml:
    "<p>生活类比：一列火车车厢之间用挂钩连成一串，现在要把整列车掉头。你站在车头，手里拿着一节“已经掉好头的车厢”（prev）。每处理一节车厢：先记住它后面挂的是谁（next），把它的挂钩改挂到手里的那节（curr.next = prev），然后把手里的车头换成它（prev = curr），再去处理下一节（curr = next）。走完时手里的就是新车头。</p><p>另一种做法是把所有车厢先推进一条死胡同（栈），再从最深处的尾车厢开始一节节拉出来重新挂钩；顺序自然倒过来，但需要额外的停车空间。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：复制节点或反复找前驱</div><div class=\"compare-body\"><ul><li>对每个节点都从头部重新扫描找前驱：时间 O(n²)。</li><li>或者新建一个等长的反向链表：时间 O(n) 但额外空间 O(n)，原链表没被反转。</li></ul><div class=\"compare-highlight\">冗余来源：前驱信息没有保存，每次都要重新找；或者用空间换顺序。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：三指针原地反转</div><div class=\"compare-body\"><ul><li>prev 记住已反转段的头，curr 扫描，next 暂存后继；每个节点只处理一次。</li><li>时间 O(n)，额外空间 O(1)，不新建节点。</li></ul><div class=\"compare-highlight\">优化依据：前驱就是 prev，顺手保存 next 就不会丢链，一次扫描完成。</div></div></div>",

  insightHtml:
    "<p>状态定义：prev 指向已反转链表的头，curr 指向未处理链表的头；两段互不重叠，合起来是全部节点。</p><p>转移：nxt = curr.next；curr.next = prev；prev = curr；curr = nxt。第一步保存后继，第二步断链重连，后两步推进两个指针。</p><p>为什么正确：每次只把一个节点从“未处理段头”搬到“已反转段头”，不改变其它节点的相对关系；已反转段内部每个节点都指向它的前一个，最终整段顺序完全倒过来。</p><p>终止：curr 为 null 时未处理段为空，prev 就是新头。</p>",

  proofHtml:
    "<p>初始化：prev=null 表示已反转段为空，curr=head 表示未处理段是整条链表，不变量成立。</p><p>保持：设 curr 的后继为 nxt。执行 curr.next=prev 后，curr 接到已反转段前面，已反转段变成以 curr 为头、长度加一；再令 prev=curr、curr=nxt，未处理段正好少一个节点，不变量保持。</p><p>终止：curr 为 null 时未处理段为空，全部节点都在已反转段中，且每个节点都指向前一个原节点，因此 prev 就是反转后链表的头。</p>",

  walkthroughHtml:
    "<ol><li>初始：链表 1→2→3→4→5，prev=null，curr=1，next 尚未保存。</li><li>处理节点 1：next=2；1.next=null；prev=1；curr=2。</li><li>处理节点 2：next=3；2.next=1；prev=2；curr=3。</li><li>处理节点 3：next=4；3.next=2；prev=3；curr=4。</li><li>处理节点 4：next=5；4.next=3；prev=4；curr=5。</li><li>处理节点 5：next=null；5.next=4；prev=5；curr=null。</li><li>结束：curr=null，返回 prev=5，链表变成 5→4→3→2→1。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "每个节点恰好被处理一次：保存 next、改一次指针、两次指针赋值，共常数次操作；无论链表多长都必须走完 n 个节点。额外空间只有 prev、curr、nxt 三个引用。栈写法时间也是 O(n)，但额外空间 O(n)。",
    prerequisites: ["单链表只有 next 指针", "允许原地修改指针", "能保存临时引用"],
    signals: ["反转链表", "原地修改", "三指针", "O(1) 空间"]
  },

  figures: [
    {
      id: "fig-pointers",
      title: "三指针：prev / curr / next 的分工",
      instruction:
        "点击 prev、curr、next 与断链热点；切换“指针快照 / 四步操作顺序”视角，拖动滑杆对比反转前后的链表。",
      caption: "顺序必须是“存 next → 改 curr.next → prev 前进 → curr 前进”。",
      svgModes: [
        {
          id: "mode-snapshot",
          label: "快照：处理节点 3 时",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三指针快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">链表 1→2→3→4→5，正在处理 curr=3</text>
  <g data-hotspot="hs-prev" tabindex="0">
    <rect x="90" y="90" width="90" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="135" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text>
    <text x="135" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">prev 已反转段头</text>
  </g>
  <g data-hotspot="hs-curr" tabindex="0">
    <rect x="290" y="90" width="90" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="335" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">3</text>
    <text x="335" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">curr 当前节点</text>
  </g>
  <g data-hotspot="hs-next" tabindex="0">
    <rect x="490" y="90" width="90" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="535" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">4</text>
    <text x="535" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">next 暂存后继</text>
  </g>
  <g data-hotspot="hs-relink" tabindex="0">
    <path d="M 290 112 Q 235 70 180 112" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="235" y="196" text-anchor="middle" font-size="12" fill="var(--accent)">待执行：3.next = prev(2)</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="500" y="220" width="180" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="590" y="245" text-anchor="middle" font-size="12" fill="var(--text-primary)">未处理：4→5→null</text>
  </g>
  <g data-hotspot="hs-result" tabindex="0">
    <rect x="80" y="220" width="360" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="260" y="245" text-anchor="middle" font-size="12" fill="var(--text-primary)">已反转：2→1→null（prev=2）</text>
  </g>
  <text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-secondary)">两段长度之和始终为 5：已反转 2 个 + 未处理 3 个</text>
</svg>`,
          hotspots: [
            {
              id: "hs-prev",
              title: "prev：已反转段头",
              detail:
                "prev 指向节点 2，已反转段是 2→1→null，内部每个节点都指向前一个；prev 永远是新链表的头，最后返回它。"
            },
            {
              id: "hs-curr",
              title: "curr：当前节点",
              detail:
                "curr 指向节点 3，它是未处理段的头；下一步要把 3 接到 2 前面，让已反转段变成 3→2→1。"
            },
            {
              id: "hs-next",
              title: "next：暂存后继",
              detail:
                "next 指向节点 4，是在改写 3.next 之前保存的；如果不保存，3.next 一旦改成 2，就再也找不到 4 和 5 了。"
            },
            {
              id: "hs-relink",
              title: "断链重连",
              detail:
                "即将执行 3.next = prev：把 3 的 next 从 4 改成 2。这一步之后，链表被分成两段，但 4 的位置已经被 next 记住，不会丢。"
            },
            {
              id: "hs-tail",
              title: "未处理段",
              detail:
                "未处理段是 4→5→null，共 3 个节点；每轮结束后 curr 前进，未处理段长度减一，已反转段长度加一。"
            },
            {
              id: "hs-result",
              title: "已反转段",
              detail:
                "已反转段是 2→1→null；注意它已经与原来的 3 断开，但通过 curr=3 与 prev=2 两个引用，两段仍然可以被分别访问和拼接。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "反转前",
              afterLabel: "反转后",
              sliderLabel: "拖动滑杆对比整条链表反转前后的顺序",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4 → 5 → null</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">5 → 4 → 3 → 2 → 1 → null</text></svg>"
            }
          ]
        },
        {
          id: "mode-order",
          label: "四步操作顺序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四步操作顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">循环体四步：顺序不能换</text>
  <g data-hotspot="hs-step1" tabindex="0">
    <rect x="70" y="72" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">① nxt = curr.next（先保存后继）</text>
  </g>
  <g data-hotspot="hs-step2" tabindex="0">
    <rect x="70" y="132" width="620" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">② curr.next = prev（断链重连）</text>
  </g>
  <g data-hotspot="hs-step3" tabindex="0">
    <rect x="70" y="192" width="620" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="220" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ prev = curr（已反转段扩张）</text>
  </g>
  <g data-hotspot="hs-step4" tabindex="0">
    <rect x="70" y="252" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">④ curr = nxt（进入下一个节点）</text>
  </g>
  <g data-hotspot="hs-step-swap" tabindex="0">
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若先执行 ②，① 里的 curr.next 已被改写，next 就会丢失</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-step1",
              title: "① 保存后继",
              detail:
                "nxt = curr.next 把 4 存起来；这是唯一能到达未处理段的入口，必须先做，不能等改完指针再取。"
            },
            {
              id: "hs-step2",
              title: "② 断链重连",
              detail:
                "curr.next = prev 让 3 指向 2；执行后 3 与 4 断开，但 4 已经在 nxt 里，所以不会丢失未处理段。"
            },
            {
              id: "hs-step3",
              title: "③ prev 前进",
              detail:
                "prev = curr 让已反转段的头从 2 变成 3；此时 3→2→1 已经是完整的新链表前缀。"
            },
            {
              id: "hs-step4",
              title: "④ curr 前进",
              detail:
                "curr = nxt 让 curr 回到 4；两段重新划分，循环继续。四步执行的先后顺序决定了正确性。"
            },
            {
              id: "hs-step-swap",
              title: "顺序错误的后果",
              detail:
                "如果先执行 curr.next = prev，再想读取 curr.next 得到后继，读到的就是 prev 而不是原来的 4，未处理段会整个丢失。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "链表原序",
        afterLabel: "反转后",
        sliderLabel: "拖动滑杆查看反转结果",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,4,5]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[5,4,3,2,1]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "done", label: "已反转段" },
        { name: "todo", label: "未处理段" }
      ],
      frameLinks: {
        "hs-relink": { sceneId: "scene-trace-iter", frame: 5 }
      }
    },
    {
      id: "fig-stack",
      title: "栈写法：先收集，再倒序重连",
      instruction:
        "点击栈、新链表与扫描指针热点；切换“压栈 / 出栈”视角，观察后进先出如何天然完成倒序。",
      caption: "栈写法时间相同但额外空间 O(n)，适合用来对比迭代法的空间优势。",
      svgModes: [
        {
          id: "mode-push",
          label: "压栈：1,2,3,4,5 依次入栈",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="压栈过程">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">压栈后：栈顶是 5，栈底是 1</text>
  <g data-hotspot="hs-stack" tabindex="0">
    <rect x="120" y="120" width="160" height="160" rx="10" fill="none" stroke="var(--algo-active-border)" stroke-width="2"/>
    <rect x="126" y="238" width="148" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="200" y="260" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <rect x="126" y="200" width="148" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="200" y="222" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <rect x="126" y="162" width="148" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="200" y="184" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
    <rect x="126" y="124" width="148" height="34" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="200" y="146" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <text x="200" y="304" text-anchor="middle" font-size="12" fill="var(--text-secondary)">栈（后进先出）</text>
  </g>
  <g data-hotspot="hs-top" tabindex="0">
    <polygon points="330,120 350,120 340,136" fill="var(--algo-ptr-b)"/>
    <text x="340" y="108" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">栈顶 5</text>
  </g>
  <g data-hotspot="hs-scan" tabindex="0">
    <rect x="420" y="120" width="240" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="540" y="148" text-anchor="middle" font-size="13" fill="var(--text-primary)">curr 扫描到 5 之后变成 null</text>
  </g>
  <g data-hotspot="hs-count" tabindex="0">
    <rect x="420" y="200" width="240" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="228" text-anchor="middle" font-size="13" fill="var(--text-primary)">栈大小 = 节点数 = 5</text>
  </g>
  <g data-hotspot="hs-first-pop" tabindex="0">
    <rect x="420" y="274" width="240" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="302" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一个弹出的将是 5（新头）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-stack",
              title: "栈的内容",
              detail:
                "栈从底到顶是 1、2、3、4、5，正好是链表顺序；后进先出意味着弹出顺序是 5、4、3、2、1，天然是反转后的顺序。"
            },
            {
              id: "hs-top",
              title: "栈顶 5",
              detail:
                "栈顶是尾节点 5，它是第一个被弹出的；弹出后它成为新链表的头，所以 newHead 就是原链表的尾节点。"
            },
            {
              id: "hs-scan",
              title: "扫描指针",
              detail:
                "curr 从 1 一路走到 null，把每个节点压栈；第一遍只做收集，不改任何 next 指针，因此不会丢链。"
            },
            {
              id: "hs-count",
              title: "栈大小",
              detail:
                "栈大小等于节点数 5；这也说明额外空间是 O(n)，与迭代法的 O(1) 形成对比。"
            },
            {
              id: "hs-first-pop",
              title: "第一个弹出",
              detail:
                "第一个弹出的是 5，它将成为新头；之后每次弹出都接到结果链表末尾，顺序自然倒过来。"
            }
          ]
        },
        {
          id: "mode-pop",
          label: "出栈：重连成 5→4→3→2→1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="出栈重连">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">出栈重连：结果链表逐节增长</text>
  <g data-hotspot="hs-newhead" tabindex="0">
    <rect x="80" y="90" width="120" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="140" y="118" text-anchor="middle" font-size="15" fill="var(--text-primary)">newHead=5</text>
    <text x="140" y="156" text-anchor="middle" font-size="11" fill="var(--algo-ptr-a)">新链表头</text>
  </g>
  <g data-hotspot="hs-chain" tabindex="0">
    <rect x="220" y="90" width="380" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="410" y="118" text-anchor="middle" font-size="14" fill="var(--text-primary)">结果：5 → 4 → 3 → 2 → 1</text>
  </g>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="80" y="190" width="520" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="340" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">每次弹出：curr.next = stack.pop(); curr = curr.next</text>
  </g>
  <g data-hotspot="hs-cut" tabindex="0">
    <rect x="80" y="258" width="520" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="340" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">最后必须 curr.next = null，否则尾节点指回旧节点成环</text>
  </g>
  <g data-hotspot="hs-cost" tabindex="0">
    <rect x="80" y="320" width="520" height="28" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="340" y="339" text-anchor="middle" font-size="12" fill="var(--text-primary)">时间 O(n)，额外空间 O(n)（栈）</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-newhead",
              title: "newHead 固定不动",
              detail:
                "newHead 是第一个弹出的 5，之后一直指向新链表头；结果链表的头永远不变，变的是它的 next 链。"
            },
            {
              id: "hs-chain",
              title: "结果链表",
              detail:
                "结果链表 5→4→3→2→1 是按弹出顺序拼起来的；每个新节点都接到当前尾节点的 next 上。"
            },
            {
              id: "hs-pop",
              title: "弹出与重连",
              detail:
                "循环体是 curr.next = stack.pop() 再 curr = curr.next：先接上新节点，再把尾指针移过去，与迭代法的“断链重连”思想一致。"
            },
            {
              id: "hs-cut",
              title: "收尾置空",
              detail:
                "原头节点 1 的 next 仍然指着 2，如果不置 null，新链表尾部会指回旧节点形成环；收尾这一步不能省。"
            },
            {
              id: "hs-cost",
              title: "复杂度",
              detail:
                "压栈一遍、出栈一遍，时间 O(n)；栈里保存了全部节点引用，额外空间 O(n)，这是它相对三指针迭代法的唯一劣势。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "stack", label: "栈" },
        { name: "result", label: "结果链表" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-iter",
      title: "三指针迭代：一遍扫描原地反转",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：prev 维护已反转段，curr 扫描未处理段，next 暂存后继。每处理一个节点执行四步：保存 next、断链重连、prev 前进、curr 前进。每一帧显示节点位置、当前连接关系与三个指针，并同步高亮 Python 与 JS 代码。",
      presets: [
        {
          label: "常规：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "5 个节点依次反转，最终返回原尾节点 5。"
        },
        {
          label: "边界：1,2",
          value: "1,2",
          explanation: "两个节点：1 指向 null，2 指向 1，返回 2。"
        },
        {
          label: "反直觉：1,1,1",
          value: "1,1,1",
          explanation: "值全部相同，但反转的是指针而不是值，结果仍是三个节点首尾倒置。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,3,4,5",
        placeholder: "例如: 1,2,3,4,5",
        example: "1,2,3,4,5",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "prev 初始为空，表示已反转段为空。",
          "3": "curr 从未处理段头开始。",
          "4": "还有节点就继续。",
          "5": "先保存后继。",
          "6": "断链重连到 prev。",
          "7": "已反转段扩张。",
          "8": "进入下一个节点。",
          "9": "返回新头。"
        },
        js: {
          "2": "prev 初始为 null。",
          "3": "curr 从 head 开始。",
          "4": "循环处理每个节点。",
          "5": "暂存 next。",
          "6": "改指 prev。",
          "7": "prev 前进。",
          "8": "curr 前进。",
          "10": "返回新头。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：prev 开头是已反转段（每个节点指向前一个），curr 开头是未处理段，两段长度之和等于总节点数。",
      quizPromptCount: 1,
      ariaLabel: "反转链表三指针动画舞台：节点 next 箭头逐步反向，prev、curr、next 指针同步移动。"
    },
    {
      id: "scene-contrast-stack",
      title: "对照：栈收集后倒序重连",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景演示另一种解法：先把所有节点压栈，再依次弹出接到新链表尾部。栈的后进先出天然给出倒序，代码直观，但额外空间 O(n)。每一帧显示栈内容、结果链表与扫描指针，用来对比迭代法的空间优势。",
      presets: [
        {
          label: "常规：1,2,3,4,5",
          value: "1,2,3,4,5",
          explanation: "压入 5 个节点，弹出顺序 5、4、3、2、1。"
        },
        {
          label: "边界：1,2,3",
          value: "1,2,3",
          explanation: "三个节点：栈顶 3 先弹出成为新头。"
        },
        {
          label: "反直觉：5,5,5,5",
          value: "5,5,5,5",
          explanation: "值全部相同，弹出后依然是 4 个节点，只能靠指针区分。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,3",
        placeholder: "例如: 1,2,3",
        example: "1,2,3",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "准备空栈。",
          "3": "从头部开始扫描。",
          "5": "节点压栈。",
          "6": "继续下一个。",
          "7": "弹出尾节点作为新头。",
          "9": "从新头开始重连。",
          "11": "接到弹出的节点。",
          "12": "尾指针前进。",
          "13": "最后置空防止成环。",
          "14": "返回新头。"
        },
        js: {
          "2": "空栈。",
          "3": "扫描指针。",
          "5": "压栈。",
          "6": "下一个。",
          "8": "弹出新头。",
          "9": "尾指针指向新头。",
          "11": "接上弹出的节点。",
          "12": "尾指针前进。",
          "14": "尾节点置空。",
          "15": "返回新头。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：栈中保存尚未重连的节点，结果链表是已弹出节点的倒序，两段合起来恰好是原链表全部节点。",
      quizPromptCount: 1,
      ariaLabel: "栈反转动画舞台：输入数组、栈容器与结果链表联动，节点逐个压入与弹出。"
    }
  ],

  pitfalls: [
    {
      title: "先改 curr.next 再取 next，丢链",
      badHtml: "<p>错误做法：先执行 curr.next = prev，再想通过 curr.next 找后继。</p>",
      goodHtml: "<p>正确做法：先用临时变量保存 next，再改 curr.next。</p>",
      badCode: "curr.next = prev;\nprev = curr;\ncurr = curr.next;  // 此时 curr.next 已经是 prev",
      goodCode: "const nxt = curr.next;\ncurr.next = prev;\nprev = curr;\ncurr = nxt;",
      why: "改指后 curr.next 指向已反转段，再读它就回到了前面，会死循环或丢失未处理段。"
    },
    {
      title: "忘记把原头的 next 置空",
      badHtml: "<p>错误做法：反转后原头节点仍指向第二个节点，形成环。</p>",
      goodHtml: "<p>正确做法：原头节点的 next 在第一次处理时就改成 null（prev 初始为 null）。</p>",
      badCode: "// 从头开始反转但保留了 head.next\nhead.next = second;",
      goodCode: "prev = null\ncurr = head\n# 第一个节点执行 curr.next = prev 后自然指向 null",
      why: "新链表尾必须是 null，否则遍历会进入环；三指针写法中 prev 初值 null 正好完成这一步。"
    },
    {
      title: "递归写法忘记连接返回值",
      badHtml: "<p>错误做法：递归到尾部后没有让当前节点的 next.next 指回自己。</p>",
      goodHtml: "<p>正确做法：newHead = reverse(head.next); head.next.next = head; head.next = null; return newHead。</p>",
      badCode: "def reverse(head):\n    if not head or not head.next:\n        return head\n    reverse(head.next)\n    return head",
      goodCode: "def reverse(head):\n    if not head or not head.next:\n        return head\n    new_head = reverse(head.next)\n    head.next.next = head\n    head.next = None\n    return new_head",
      why: "递归只反转了子链表，还要把当前节点接到子链表尾部，并断开原来的 next。"
    }
  ],

  interview: [
    {
      question: "递归反转怎么写？空间复杂度是多少？",
      answer:
        "递归到最后一个节点作为新头，回溯时执行 head.next.next = head、head.next = null，并一路返回新头。时间 O(n)，但递归深度 n 会占用 O(n) 的调用栈，5000 个节点时可能栈溢出，所以生产代码更推荐迭代。",
      followUp: "尾递归能消除栈开销吗？"
    },
    {
      question: "如何只反转区间 [m,n] 的节点？",
      answer:
        "用 dummy 节点定位 m 的前驱，记录区间前的 prev 与区间第一个节点，然后把区间内的节点逐个头插到 prev 后面；注意最后把区间尾接到 n 的后继上。时间 O(n)，空间 O(1)。",
      followUp: "m=1 或 n=长度时要注意什么？"
    },
    {
      question: "如果链表是双向链表，反转要注意什么？",
      answer:
        "每个节点同时有 prev 与 next，反转时要同时交换两个指针：next 与 prev 互换，最后把头指针指向原尾节点。三指针迭代的思路不变，只是每个节点多维护一个指针。",
      followUp: "双向链表反转后，原头的 prev 应该是什么？"
    }
  ],

  quiz: [
    {
      question: "三指针迭代中，循环体正确的执行顺序是？",
      options: ["存 next → 改 curr.next → prev 前进 → curr 前进", "改 curr.next → 存 next → curr 前进", "prev 前进 → 改 curr.next → 存 next"],
      answerIndex: 0,
      explanation: "必须先保存后继再改指针，否则未处理段会丢失。"
    },
    {
      question: "反转结束后应该返回哪个指针？",
      options: ["prev", "curr", "head"],
      answerIndex: 0,
      explanation: "curr 已经变成 null，prev 指向新链表的头（原尾节点）。"
    },
    {
      question: "栈写法相比迭代法的主要劣势是？",
      options: ["额外空间 O(n)", "时间 O(n²)", "不能处理重复值"],
      answerIndex: 0,
      explanation: "栈保存了全部节点引用，空间 O(n)；两者时间都是 O(n)。"
    },
    {
      question: "原头节点反转后的 next 应该是什么？",
      options: ["null", "原第二个节点", "它自己"],
      answerIndex: 0,
      explanation: "原头变成新链表尾，next 必须为 null，否则会形成环。"
    }
  ],

  relatedProblems: [
    { id: "lc0234", reason: "回文链表需要反转后半段再比较，是本题反转技巧的直接应用。" },
    { id: "lc0024", reason: "两两交换链表节点同样需要断链重连，只是按组处理。" },
    { id: "lc0141", reason: "环形链表与本题都强调指针引用与 next 关系，可对照理解链表结构。" }
  ],

  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
