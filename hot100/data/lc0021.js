/* ==========================================================================
   hot100/data/lc0021.js — LeetCode 21：合并两个有序链表（简单，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_NODES = 8;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

/**
 * 解析 "1,2,4; 1,3,4"：分号前是链表 l1，分号后是链表 l2，两者都必须非空且有序。
 * 非法、空、超长输入都返回 ok:false，不抛异常。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入两条有序链表，用分号隔开，例如：1,2,4; 1,3,4" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写成 1,2,4; 1,3,4 的形式。" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，每条链表最多 ${MAX_NODES} 个节点值。` };
    }
    const normalized = text.replace(/，/g, ",").replace(/；/g, ";");
    const parts = normalized.split(";");
    if (parts.length !== 2) {
      return { ok: false, error: "请用恰好一个分号隔开两条链表，例如：1,2,4; 1,3,4" };
    }
    const lists = [];
    for (let li = 0; li < 2; li += 1) {
      const tokenText = parts[li].trim();
      if (tokenText === "") {
        return { ok: false, error: `第 ${li + 1} 条链表为空；本题要求两条链表都至少有 1 个节点。` };
      }
      const nums = [];
      for (const part of tokenText.split(",")) {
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
        return { ok: false, error: `第 ${li + 1} 条链表有 ${nums.length} 个节点，超过动画上限 ${MAX_NODES}。` };
      }
      for (let k = 1; k < nums.length; k += 1) {
        if (nums[k - 1] > nums[k]) {
          return { ok: false, error: `第 ${li + 1} 条链表不是升序：${nums[k - 1]} 在 ${nums[k]} 前面。` };
        }
      }
      lists.push(nums);
    }
    return { ok: true, data: { a: lists[0], b: lists[1] } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“链表1; 链表2”书写。" };
  }
}

/** linked-list 载荷：l1 在第 0 行、l2 在第 1 行，ai/bj 是两条链表的当前头。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const nodes = [];
  data.a.forEach((value, index) => {
    nodes.push({
      id: `a${index}`,
      value,
      nextId: index + 1 < data.a.length ? `a${index + 1}` : null,
      state: index === o.ai ? "active" : index < o.ai ? "done" : "idle",
      row: 0
    });
  });
  data.b.forEach((value, index) => {
    nodes.push({
      id: `b${index}`,
      value,
      nextId: index + 1 < data.b.length ? `b${index + 1}` : null,
      state: index === o.bj ? "swap" : index < o.bj ? "done" : "idle",
      row: 1
    });
  });
  if (o.tailId) {
    const node = nodes.find((item) => item.id === o.tailId);
    if (node) node.state = "done";
  }
  const pointers = [
    { name: "i", nodeId: o.ai !== undefined && o.ai < data.a.length ? `a${o.ai}` : null, color: "a", row: 0 },
    { name: "j", nodeId: o.bj !== undefined && o.bj < data.b.length ? `b${o.bj}` : null, color: "b", row: 1 }
  ];
  if (o.tailId) pointers.push({ name: "tail", nodeId: o.tailId, color: "c", row: 0 });
  return {
    type: "linked-list",
    nodes,
    pointers,
    highlightEdge: o.highlightEdge || ""
  };
}

/** stack-queue 载荷：递归调用栈 + 已返回的合并结果。 */
function buildStackVisual(data, opts) {
  const o = opts || {};
  const stack = o.stack || [];
  const result = o.result || [];
  const stackItems = stack.map((frame, slot) => ({
    value: `merge(${frame.i},${frame.j})`,
    state: slot === stack.length - 1 ? "active" : "idle"
  }));
  const resultItems = result.map((item, slot) => ({
    value: item.value,
    state: slot === 0 ? "swap" : "done"
  }));
  return {
    type: "stack-queue",
    containers: [
      { title: "递归调用栈（栈顶在最上面）", kind: "stack", items: stackItems, capacity: 16 },
      { title: "已返回的合并结果（头部在左）", kind: "queue", items: resultItems, capacity: Math.max(4, result.length) }
    ]
  };
}

/** 主场景：迭代 + dummy + 尾指针。 */
function traceGenerateSteps(data) {
  const A = data.a.slice();
  const B = data.b.slice();
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  let i = 0;
  let j = 0;
  let merged = [];
  let tailId = null;
  let firstQuiz = true;

  push({
    title: "初始化：dummy 哨兵 + tail 尾指针",
    description: `l1=[${A.join(", ")}] 有 ${A.length} 个节点，l2=[${B.join(", ")}] 有 ${B.length} 个节点；dummy 是假头，tail 起初指向 dummy，合并结果从 dummy.next 开始。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "i", value: "0", changed: true },
      { name: "j", value: "0", changed: true },
      { name: "merged", value: "[]", changed: true }
    ],
    visual: buildListVisual(data, { ai: 0, bj: 0 }),
    invariant: "不变量：tail 之后是已合并的有序前缀，i、j 之前是已消费的节点。",
    annotation: "dummy 让空结果也有节点可挂"
  });

  while (i < A.length && j < B.length) {
    if (steps.length >= MAX_STEPS) break;
    const aVal = A[i];
    const bVal = B[j];
    push({
      title: `比较：l1 的 ${aVal} 与 l2 的 ${bVal}`,
      description: `i=${i} 指向 ${aVal}，j=${j} 指向 ${bVal}；${
        aVal <= bVal ? `${aVal} 不大于 ${bVal}，选 l1 的节点` : `${bVal} 更小，选 l2 的节点`
      }，相等时优先取 l1 可以保持稳定性。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "l1.val", value: String(aVal), changed: true },
        { name: "l2.val", value: String(bVal), changed: true },
        { name: "选择", value: aVal <= bVal ? "l1" : "l2", changed: true }
      ],
      visual: buildListVisual(data, { ai: i, bj: j, tailId }),
      invariant: "两条链表各自有序，所以只需比较两个头就能决定下一个最小节点。",
      quizPrompt: firstQuiz
        ? {
            question: `l1 当前 ${aVal}、l2 当前 ${bVal}，下一个接谁？`,
            options: [`接 ${Math.min(aVal, bVal)}（${aVal <= bVal ? "l1" : "l2"} 的头）`, "接 l2 的尾节点", "随机选一个"],
            answerIndex: 0,
            explanation: "有序链表的最小值一定在两个头之一，比较后接较小的那个。"
          }
        : undefined
    });
    firstQuiz = false;

    if (aVal <= bVal) {
      merged.push(aVal);
      const fromId = tailId;
      tailId = `a${i}`;
      i += 1;
      push({
        title: `接上 l1 的 ${aVal}：i 前进到 ${i}`,
        description: `tail.next 指向 l1 的 ${aVal}，tail 移到它，i 从 ${i - 1} 变成 ${i}；已合并 [${merged.join(", ")}]，共 ${merged.length} 个节点。`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "merged", value: `[${merged.join(", ")}]`, changed: true },
          { name: "i", value: String(i), changed: true },
          { name: "tail", value: `a${i - 1}`, changed: true }
        ],
        visual: buildListVisual(data, { ai: i, bj: j, tailId, highlightEdge: fromId ? `${fromId}->a${i - 1}` : `dummy->a${i - 1}` }),
        invariant: `已合并前缀 [${merged.join(", ")}] 保持升序。`
      });
    } else {
      merged.push(bVal);
      const fromId = tailId;
      tailId = `b${j}`;
      j += 1;
      push({
        title: `接上 l2 的 ${bVal}：j 前进到 ${j}`,
        description: `tail.next 指向 l2 的 ${bVal}，tail 移到它，j 从 ${j - 1} 变成 ${j}；已合并 [${merged.join(", ")}]，共 ${merged.length} 个节点。`,
        codeLines: { py: [9, 10], js: [9, 10] },
        variables: [
          { name: "merged", value: `[${merged.join(", ")}]`, changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "tail", value: `b${j - 1}`, changed: true }
        ],
        visual: buildListVisual(data, { ai: i, bj: j, tailId, highlightEdge: fromId ? `${fromId}->b${j - 1}` : `dummy->b${j - 1}` }),
        invariant: `已合并前缀 [${merged.join(", ")}] 保持升序。`
      });
    }

    const needMore = i < A.length && j < B.length;
    push({
      title: `tail 前进：已合并 ${merged.length} 个节点`,
      description: `tail 移到 [${merged.join(", ")}] 的最后一个节点，此时 i=${i}、j=${j}；${
        needMore
          ? `两条链表都还有剩余（l1 剩 ${A.length - i} 个，l2 剩 ${B.length - j} 个），下一轮继续比较。`
          : "至少一条链表已空，准备把另一条剩余段整体拼接。"
      }`,
      codeLines: { py: [11], js: [12] },
      variables: [
        { name: "tail", value: merged.length ? String(merged[merged.length - 1]) : "dummy", changed: true },
        { name: "merged", value: `[${merged.join(", ")}]`, changed: false },
        { name: "i / j", value: `${i} / ${j}`, changed: true }
      ],
      visual: buildListVisual(data, { ai: i, bj: j, tailId }),
      invariant: "tail 永远指向已合并段的最后一个节点。"
    });

    push({
      title: `循环条件检查：i=${i}，j=${j}`,
      description: `while 要求 i 与 j 都未越界：l1 剩 ${A.length - i} 个、l2 剩 ${B.length - j} 个；${
        needMore ? `条件成立，进入下一轮比较。` : `条件不成立，退出循环，剩余段长度为 ${Math.max(A.length - i, B.length - j)}。`
      }`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "i < len1", value: String(i < A.length), changed: true },
        { name: "j < len2", value: String(j < B.length), changed: true }
      ],
      visual: buildListVisual(data, { ai: i, bj: j, tailId }),
      invariant: "只要两条链表都非空，就还能比较两个头。"
    });
  }

  const remainA = A.slice(i);
  const remainB = B.slice(j);
  const remain = remainA.length ? remainA : remainB;
  const remainFrom = remainA.length ? "l1" : "l2";
  const oldTail = tailId;
  if (remain.length) {
    merged = merged.concat(remain);
    tailId = remainFrom === "l1" ? `a${A.length - 1}` : `b${B.length - 1}`;
  }
  push({
    title: `拼接剩余：${remainFrom} 还有 ${remain.length} 个节点`,
    description: `一条链表已空：${remainFrom === "l1" ? "l2 先空" : "l1 先空"}，剩下 [${remain.join(", ")}] 直接整段接到 tail 后面；它们本来就有序，无需再比较。最终 [${merged.join(", ")}]。`,
    codeLines: { py: [12], js: [14] },
    variables: [
      { name: "剩余来源", value: remainFrom, changed: true },
      { name: "剩余节点", value: `[${remain.join(", ")}]`, changed: true },
      { name: "merged", value: `[${merged.join(", ")}]`, changed: true }
    ],
    visual: buildListVisual(data, { ai: i, bj: j, tailId, highlightEdge: oldTail && tailId ? `${oldTail}->${tailId}` : "" }),
    invariant: "剩余段整体有序，直接拼接不会破坏整体升序。",
    annotation: "剩余段一次性接上"
  });

  push({
    title: "返回 dummy.next：合并完成",
    description: `dummy 只是哨兵，真正的头是 dummy.next；最终合并结果 [${merged.join(", ")}]，共 ${merged.length} 个节点，全部来自 l1 的 ${A.length} 个与 l2 的 ${B.length} 个。`,
    codeLines: { py: [13], js: [15] },
    variables: [
      { name: "dummy.next", value: merged.length ? String(merged[0]) : "null", changed: true },
      { name: "长度", value: String(merged.length), changed: true }
    ],
    visual: buildListVisual(data, { ai: A.length, bj: B.length, tailId }),
    invariant: "终止：两条链表都为空，dummy.next 是完整的有序合并链表。",
    annotation: "dummy.next 才是真正的头"
  });

  return steps;
}

/** 对照场景：递归合并，调用栈逐层压入再逐层返回。 */
function contrastGenerateSteps(data) {
  const A = data.a.slice();
  const B = data.b.slice();
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const stack = [];
  const result = [];
  let i = 0;
  let j = 0;
  let firstQuiz = true;
  let guard = 0;
  const maxGuard = A.length + B.length + 4;

  push({
    title: "初始化：空调用栈，准备 merge(0,0)",
    description: `两条链表分别有 ${A.length} 与 ${B.length} 个节点；递归函数 merge(i,j) 返回“从 i、j 开始合并后的头节点”，先压入第一层调用。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "stack", value: "[]", changed: true },
      { name: "result", value: "[]", changed: true }
    ],
    visual: buildStackVisual(data, { stack, result }),
    invariant: "调用栈里的每一层都还没拿到返回值，栈顶是正在执行的调用。",
    annotation: "递归：先一路压栈"
  });

  while (guard < maxGuard) {
    guard += 1;
    if (i >= A.length || j >= B.length) break;
    stack.push({ i, j });
    push({
      title: `压栈：调用 merge(${i},${j})`,
      description: `处理 l1 的 ${A[i]} 与 l2 的 ${B[j]}，比较后先不急着返回，而是继续递归处理剩下的部分；调用栈深度 ${stack.length}。`,
      codeLines: { py: [7, 9], js: [7, 9] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "j", value: String(j), changed: true },
        { name: "栈深", value: String(stack.length), changed: true }
      ],
      visual: buildStackVisual(data, { stack, result }),
      invariant: "每一层都保存了自己的 i、j，返回时按原样恢复。",
      quizPrompt: firstQuiz
        ? {
            question: `merge(${i},${j}) 里 A[i]=${A[i]}、B[j]=${B[j]}，下一步为什么先递归而不是直接返回？`,
            options: ["要先拿到子链表的头，才能把自己节点接到后面", "递归更快", "因为链表一定更长"],
            answerIndex: 0,
            explanation: "当前节点要指向“剩下部分合并后的头”，所以必须先递归求出子结果。"
          }
        : undefined
    });
    firstQuiz = false;
    if (A[i] <= B[j]) i += 1;
    else j += 1;
  }

  const baseA = i >= A.length;
  const remaining = baseA ? B.slice(j) : A.slice(i);
  push({
    title: `命中基线：merge(${i},${j}) 直接返回剩余链`,
    description: `${baseA ? `l1 已用完（i=${i}）` : `l2 已用完（j=${j}）`}，剩余 [${remaining.join(", ")}] 或空，直接返回它，不再递归；调用栈有 ${stack.length} 层等待返回。`,
    codeLines: { py: [3, 5], js: [3, 5] },
    variables: [
      { name: "i", value: String(i), changed: true },
      { name: "j", value: String(j), changed: true },
      { name: "base", value: baseA ? "not a" : "not b", changed: true }
    ],
    visual: buildStackVisual(data, { stack, result }),
    invariant: "基线返回的链表已经有序，可以直接当作后续拼接的尾巴。"
  });

  for (const item of remaining.slice()) result.unshift({ value: item });
  if (remaining.length) {
    push({
      title: `先接上剩余 [${remaining.join(", ")}]`,
      description: `基线把剩余 ${remaining.length} 个节点原样返回，它们成为结果链表的尾部；当前结果从头部看是 [${result.map((x) => x.value).join(", ")}]。`,
      codeLines: { py: [3, 5], js: [3, 5] },
      variables: [
        { name: "返回", value: `[${remaining.join(", ")}]`, changed: true },
        { name: "result", value: `[${result.map((x) => x.value).join(", ")}]`, changed: true }
      ],
      visual: buildStackVisual(data, { stack, result }),
      invariant: "结果后缀保持升序。"
    });
  }

  const returns = stack.slice().reverse();
  let count = 0;
  for (const frame of returns) {
    if (steps.length >= MAX_STEPS) break;
    stack.pop();
    const takeA = A[frame.i] <= B[frame.j];
    const value = takeA ? A[frame.i] : B[frame.j];
    result.unshift({ value });
    count += 1;
    push({
      title: `返回第 ${count} 层：把 ${value} 接到结果前面`,
      description: `merge(${frame.i},${frame.j}) 拿到子结果后，令 ${takeA ? `a${frame.i}` : `b${frame.j}`}.next = 子结果，再返回自己；结果从头部看是 [${result.map((x) => x.value).join(", ")}]，栈还剩 ${stack.length} 层。`,
      codeLines: takeA ? { py: [8, 9], js: [9, 10] } : { py: [10, 11], js: [12, 13] },
      variables: [
        { name: "返回节点", value: String(value), changed: true },
        { name: "result", value: `[${result.map((x) => x.value).join(", ")}]`, changed: true },
        { name: "栈深", value: String(stack.length), changed: true }
      ],
      visual: buildStackVisual(data, { stack, result }),
      invariant: `已返回的 ${count} 层拼成的后缀 [${result.map((x) => x.value).join(", ")}] 有序。`
    });
  }

  push({
    title: "递归完成：返回合并后的头节点",
    description: `所有 ${count} 层调用都返回，最终链表 [${result.map((x) => x.value).join(", ")}]，共 ${result.length} 个节点；递归写法代码更短，但调用栈最深 ${A.length + B.length} 层。`,
    codeLines: { py: [11], js: [15] },
    variables: [
      { name: "result", value: `[${result.map((x) => x.value).join(", ")}]`, changed: true },
      { name: "最大栈深", value: String(A.length + B.length), changed: true }
    ],
    visual: buildStackVisual(data, { stack: [], result }),
    invariant: "终止：栈空，结果就是完整合并链表。"
  });

  return steps;
}

const TRACE_CODE_PY = `def merge_two_lists(l1, l2):
    dummy = ListNode(0)
    tail = dummy
    while l1 and l2:
        if l1.val <= l2.val:
            tail.next = l1
            l1 = l1.next
        else:
            tail.next = l2
            l2 = l2.next
        tail = tail.next
    tail.next = l1 if l1 else l2
    return dummy.next`;

const TRACE_CODE_JS = `function mergeTwoLists(l1, l2) {
  const dummy = new ListNode(0);
  let tail = dummy;
  while (l1 && l2) {
    if (l1.val <= l2.val) {
      tail.next = l1;
      l1 = l1.next;
    } else {
      tail.next = l2;
      l2 = l2.next;
    }
    tail = tail.next;
  }
  tail.next = l1 ? l1 : l2;
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def merge(a, b):
    if not a:
        return b
    if not b:
        return a
    if a.val <= b.val:
        a.next = merge(a.next, b)
        return a
    else:
        b.next = merge(a, b.next)
        return b`;

const CONTRAST_CODE_JS = `function merge(a, b) {
  if (!a) {
    return b;
  }
  if (!b) {
    return a;
  }
  if (a.val <= b.val) {
    a.next = merge(a.next, b);
    return a;
  } else {
    b.next = merge(a, b.next);
    return b;
  }
}`;

const PROBLEM_DATA = {
  id: "lc0021",
  number: 21,
  order: 27,
  title: "合并两个有序链表",
  difficulty: "简单",
  categoryId: "linked-list",
  estimatedTime: "20~35 分钟",
  signals: ["合并有序链", "dummy 节点", "尾指针拼接", "递归写法"],
  tags: ["链表", "递归", "双指针"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0021",
  hrefHot: "problem.html?id=lc0021",
  dataFile: "hot100/data/lc0021.js",
  oneLiner: "dummy 哨兵加尾指针，每次接上两条链表里更小的头，剩余段直接拼。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你两条升序排列的单链表 l1 和 l2，请把它们合并成一条升序链表并返回头节点。合并时必须复用原来的节点，不能新建一堆节点再复制值。</p><p>核心观察：两条链表各自有序，所以整条结果链表的下一个最小节点，一定在 l1 的头或 l2 的头之中；每次比较两个头、接走较小的那个，问题规模就缩小一格。</p><p>当其中一条走完后，另一条剩下的部分整体有序，直接接到尾部即可，不需要再逐个比较。</p>",
    examples: [
      {
        input: "l1 = [1,2,4], l2 = [1,3,4]",
        output: "[1,1,2,3,4,4]",
        explanation:
          "先比较 1 与 1 取 l1 的 1；再比较 2 与 1 取 l2 的 1；接着 2 与 3 取 2，4 与 3 取 3，4 与 4 取 l1 的 4；l1 耗尽后把 l2 剩余的 4 接上，得到 [1,1,2,3,4,4]。"
      },
      {
        input: "l1 = [0], l2 = []（概念演示：其中一条为空）",
        output: "[0]",
        explanation:
          "一条链表为空时不需要比较，直接返回另一条即可；这也是递归写法的第一条基线。本题的动画输入要求两条都非空，空链表情形在代码里由基线处理。"
      }
    ],
    constraints: [
      "两条链表的节点数在 0~50：规模很小，递归不会栈溢出；但面试仍会追问 10^4 级别时的栈深度问题。",
      "-100 <= Node.val <= 100：值可能为负也可能相等，相等时先取 l1 可保持稳定顺序。",
      "两条链表均按非递减顺序排列：这是“只比较两个头”能成立的根本原因。",
      "必须复用原节点：返回的链表由输入节点拼接而成，不能复制值到新节点。",
      "结果也必须非递减：尾指针拼接法天然保持有序。"
    ],
    terms: [
      "dummy：假头节点，避免“结果为空”时还要特判头指针。",
      "tail：已合并部分的最后一个节点，新节点都接在它后面。",
      "i / j：两条链表当前待比较的头节点。",
      "剩余段：一条链表耗尽后另一条还没处理的部分。",
      "稳定性：值相等时先取 l1，保持原有相对顺序。"
    ]
  },

  hints: [
    "识别题型：题目给两条已经有序的链表，要求合并成一条有序链表；看到“有序输入、合并、保持顺序”，就要想到归并式的双指针扫描。",
    "找不变量：已合并前缀始终有序；tail 指向它的最后一个节点；i、j 之前的所有节点都已被消费，剩余部分仍然各自有序。",
    "选数据结构：用 dummy 哨兵加 tail 尾指针，循环里比较 i、j 的值并接走较小者，最后把非空剩余段整体接到 tail 后面。"
  ],

  analogyHtml:
    "<p>生活类比：两队已经按身高排好队的小朋友要合成一队。你只需要看两队最前面的人，谁矮谁先走；一队走完后，另一队剩下的人本来就从矮到高，直接整队接在后面即可。</p><p>dummy 相当于你手里先拿了一个“假人”占位，所有真人都排在它后面；最后把假人拿掉，它后面的人就是完整的队伍。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：全部取出来再排序</div><div class=\"compare-body\"><ul><li>把所有节点值放进数组，排序后新建链表：时间 O((m+n)log(m+n))，额外空间 O(m+n)。</li><li>丢弃了“两条链表本身有序”这一现成信息，还要新建节点。</li></ul><div class=\"compare-highlight\">冗余来源：没有利用有序性，每次都要做全局比较。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：dummy + 尾指针归并</div><div class=\"compare-body\"><ul><li>每次只比较两个头，接走较小者，指针各前进一次。</li><li>时间 O(m+n)，额外空间 O(1)，完全复用原节点。</li></ul><div class=\"compare-highlight\">优化依据：有序意味着全局最小值一定在某个头，局部比较就能得到全局最优。</div></div></div>",

  insightHtml:
    "<p>状态定义：i 指向 l1 剩余部分的头，j 指向 l2 剩余部分的头，tail 指向已合并部分的尾。</p><p>转移：若 A[i] ≤ B[j]，令 tail.next = A[i]、i 前进；否则 tail.next = B[j]、j 前进；随后 tail 前进。</p><p>为什么正确：两条剩余链表都有序，所以两者的头覆盖了所有剩余节点的最小值；接走它之后，新的剩余部分仍有序，不变量保持。循环结束时至少一条为空，另一条整体有序，直接接上即可。</p>",

  proofHtml:
    "<p>初始化：tail = dummy，i = j = 0，已合并部分为空，前缀有序这一性质成立。</p><p>保持：假设已合并前缀有序且不超过剩余所有节点。由于 l1、l2 剩余部分各自升序，全局最小值必是 A[i] 或 B[j] 之一；接走较小者后，前缀仍然有序且仍是全局最小的若干节点。</p><p>终止：i 或 j 越界时，另一条链表剩余部分整体升序且都不小于前缀尾，拼接后整条链表有序；返回 dummy.next 即完整结果。</p>",

  walkthroughHtml:
    "<ol><li>初始：l1=[1,2,4]，l2=[1,3,4]，dummy 空，tail=dummy，i=j=0。</li><li>比较 1 与 1：取 l1 的 1，merged=[1]，i=1。</li><li>比较 2 与 1：取 l2 的 1，merged=[1,1]，j=1。</li><li>比较 2 与 3：取 2，merged=[1,1,2]，i=2。</li><li>比较 4 与 3：取 3，merged=[1,1,2,3]，j=2。</li><li>比较 4 与 4：取 l1 的 4，merged=[1,1,2,3,4]，i=3 耗尽。</li><li>剩余段：l2 的 [4] 整体接上，merged=[1,1,2,3,4,4]。</li><li>返回 dummy.next，长度 6 = 3 + 3。</li></ol>",

  complexity: {
    time: "O(m+n)",
    space: "O(1)（迭代）",
    best: "O(m+n)",
    worst: "O(m+n)",
    amortized: "O(m+n)",
    reason:
      "每个节点恰好被接走一次，比较次数最多 m+n-1 次，所以迭代写法时间 O(m+n)；额外空间只有 dummy、tail、i、j 几个引用，O(1)。递归写法时间相同，但调用栈深 O(m+n)，最坏 m+n 层。",
    prerequisites: ["两条链表均有序", "可复用原节点", "只改 next 指针"],
    signals: ["合并有序链表", "dummy", "尾指针", "递归或迭代"]
  },

  figures: [
    {
      id: "fig-dummy-tail",
      title: "dummy + tail：把较小头节点接到尾部",
      instruction:
        "点击 dummy、tail、比较与剩余段热点；切换“合并快照 / 三步操作顺序”视角，拖动滑杆对比合并前后。",
      caption: "dummy 解决空结果的头指针问题，tail 解决“往哪里接”的问题。",
      svgModes: [
        {
          id: "mode-snapshot",
          label: "快照：合并到 [1,1,2] 时",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="合并快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">已合并 [1,1,2]，接下来比较 4 与 3</text>
  <text x="48" y="100" font-size="12" fill="var(--text-secondary)">l1 剩余</text>
  <rect x="120" y="80" width="64" height="36" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="152" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  <text x="48" y="170" font-size="12" fill="var(--text-secondary)">l2 剩余</text>
  <rect x="120" y="150" width="64" height="36" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="152" y="174" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  <rect x="200" y="150" width="64" height="36" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="232" y="174" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  <g data-hotspot="hs-dummy" tabindex="0">
    <rect x="60" y="246" width="80" height="40" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/>
    <text x="100" y="271" text-anchor="middle" font-size="13" fill="var(--text-primary)">dummy</text>
    <text x="100" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">假头，最后丢弃</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="180" y="246" width="90" height="40" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="225" y="271" text-anchor="middle" font-size="13" fill="var(--text-primary)">tail=2</text>
    <text x="225" y="302" text-anchor="middle" font-size="11" fill="var(--text-secondary)">已合并段尾</text>
  </g>
  <g data-hotspot="hs-compare" tabindex="0">
    <rect x="320" y="80" width="250" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="445" y="105" text-anchor="middle" font-size="13" fill="var(--text-primary)">比较 4 与 3：3 更小</text>
  </g>
  <g data-hotspot="hs-attach" tabindex="0">
    <rect x="320" y="150" width="250" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="445" y="175" text-anchor="middle" font-size="13" fill="var(--text-primary)">tail.next = 3；tail 移到 3</text>
  </g>
  <g data-hotspot="hs-remain" tabindex="0">
    <rect x="320" y="246" width="380" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="510" y="271" text-anchor="middle" font-size="13" fill="var(--text-primary)">剩余段 [4] 直接拼到尾部，无需比较</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-dummy",
              title: "dummy 哨兵",
              detail:
                "dummy 是一个不参与结果的假节点，它让“结果为空”和“结果非空”两种情况都统一成 tail.next 赋值，最后返回 dummy.next 即可，省掉大量头指针特判。"
            },
            {
              id: "hs-tail",
              title: "tail 尾指针",
              detail:
                "tail 始终指向已合并部分的最后一个节点，目前是值 2 的节点；下一个被选中的节点永远接在 tail 后面，然后 tail 跟着前移一格。"
            },
            {
              id: "hs-compare",
              title: "比较两个头",
              detail:
                "两条剩余链表都有序，所以全局最小值只可能是 4 或 3；比较后 3 更小，选它一定不会漏掉更小的节点，这就是归并的核心。"
            },
            {
              id: "hs-attach",
              title: "接走较小者",
              detail:
                "执行 tail.next = 3 后，3 成为已合并段的新尾；再把 tail 移到 3、j 前进一步，剩余部分仍然有序，问题规模减少一个节点，这就是归并每轮只做常数次操作的原因。"
            },
            {
              id: "hs-remain",
              title: "剩余段整体拼接",
              detail:
                "当一条链表耗尽时，另一条剩下的节点已经升序且都不小于已合并段尾，直接 tail.next = 剩余头即可，不需要再逐个比较，这一步常被写漏。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "合并前",
              afterLabel: "合并后",
              sliderLabel: "拖动滑杆对比两条有序链表与合并结果",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合并前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">l1：1 → 2 → 4</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">l2：1 → 3 → 4</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合并后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 1 → 2 → 3 → 4 → 4</text></svg>"
            }
          ]
        },
        {
          id: "mode-order",
          label: "三步操作顺序：比较 → 接上 → 前进",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三步操作顺序">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">循环体：顺序固定，最后处理剩余段</text>
  <g data-hotspot="hs-step-compare" tabindex="0">
    <rect x="70" y="72" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">① 比较 A[i] 与 B[j]，相等时取 A（稳定）</text>
  </g>
  <g data-hotspot="hs-step-attach" tabindex="0">
    <rect x="70" y="132" width="620" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">② tail.next 指向较小节点，并移动对应的 i 或 j</text>
  </g>
  <g data-hotspot="hs-step-advance" tabindex="0">
    <rect x="70" y="192" width="620" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="220" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ tail = tail.next，保持 tail 是已合并段尾</text>
  </g>
  <g data-hotspot="hs-step-remain" tabindex="0">
    <rect x="70" y="252" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">循环结束后：tail.next = 非空的那条剩余链</text>
  </g>
  <g data-hotspot="hs-step-note" tabindex="0">
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若把 ② 的 tail.next 写成 tail，已合并段会断掉</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-step-compare",
              title: "① 比较",
              detail:
                "比较两个剩余头节点的值，相等时优先取 l1，可以保持输入中相等元素的相对顺序，也就是归并排序所要求的稳定性质。"
            },
            {
              id: "hs-step-attach",
              title: "② 接上",
              detail:
                "把较小节点接到 tail.next，再让对应链表的头指针前进一步；被接走的节点从此属于已合并段，不会再被访问。"
            },
            {
              id: "hs-step-advance",
              title: "③ tail 前进",
              detail:
                "tail 必须跟着移到新接上的节点，否则下一轮会覆盖掉刚才的 next 指针，把已合并段截断成孤链，前面接好的节点就全部丢失了。"
            },
            {
              id: "hs-step-remain",
              title: "收尾拼接",
              detail:
                "循环结束时至少一条链表为空；另一条剩余段整体有序，直接接到尾部，是 O(1) 的一步，却决定结果是否完整。"
            },
            {
              id: "hs-step-note",
              title: "常见写错",
              detail:
                "如果把 tail.next 写成 tail = 较小节点，会丢失已合并段与它的连接；正确做法是先改 next 再移动 tail，两步的顺序不能交换。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "两条链表",
        afterLabel: "合并结果",
        sliderLabel: "拖动滑杆查看合并前后",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"两条链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,4] 与 [1,3,4]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合并结果\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,1,2,3,4,4]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "merged", label: "已合并前缀" },
        { name: "todo", label: "待处理剩余段" }
      ],
      frameLinks: {
        "hs-attach": { sceneId: "scene-trace-iter", frame: 5 }
      }
    },
    {
      id: "fig-recursion",
      title: "递归视角：先压栈到底，再逐层返回拼接",
      instruction:
        "点击调用栈、基线、返回热点；切换“调用栈快照 / 迭代与递归对比”视角，观察返回值如何一层层接成完整链表。",
      caption: "递归代码短，但栈深度等于节点数；迭代只用常数空间。",
      svgModes: [
        {
          id: "mode-stack",
          label: "调用栈：merge(0,0) → merge(1,0) → …",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归调用栈">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">栈顶是正在执行的调用，底部是入口</text>
  <rect x="120" y="78" width="240" height="180" rx="10" fill="none" stroke="var(--algo-active-border)" stroke-width="2"/>
  <g data-hotspot="hs-call" tabindex="0">
    <rect x="128" y="82" width="224" height="30" rx="5" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="240" y="102" text-anchor="middle" font-size="12" fill="var(--text-primary)">merge(0,0)：1 vs 1</text>
    <rect x="128" y="116" width="224" height="30" rx="5" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="240" y="136" text-anchor="middle" font-size="12" fill="var(--text-primary)">merge(1,0)：2 vs 1</text>
    <rect x="128" y="150" width="224" height="30" rx="5" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="240" y="170" text-anchor="middle" font-size="12" fill="var(--text-primary)">merge(1,1)：2 vs 3</text>
    <rect x="128" y="184" width="224" height="30" rx="5" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="240" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">merge(2,1)：4 vs 3</text>
    <rect x="128" y="218" width="224" height="30" rx="5" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="240" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">merge(2,2)：4 vs 4</text>
  </g>
  <g data-hotspot="hs-base" tabindex="0">
    <rect x="420" y="80" width="270" height="50" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="555" y="110" text-anchor="middle" font-size="12" fill="var(--text-primary)">基线：i 或 j 越界 → 返回剩余链</text>
  </g>
  <g data-hotspot="hs-unwind" tabindex="0">
    <rect x="420" y="150" width="270" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="555" y="180" text-anchor="middle" font-size="12" fill="var(--text-primary)">返回：逐层 pop 并接上自己</text>
  </g>
  <g data-hotspot="hs-depth" tabindex="0">
    <rect x="420" y="220" width="270" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="555" y="250" text-anchor="middle" font-size="12" fill="var(--text-primary)">最深 6 层 = 两链表节点总数</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-call",
              title: "调用链",
              detail:
                "每一层 merge(i,j) 都先比较两个头，然后递归处理“去掉较小头”的子问题；栈顶的 merge(2,2) 是最后一层，它还没拿到返回值。"
            },
            {
              id: "hs-base",
              title: "基线条件",
              detail:
                "当 i 或 j 越界时，一条链表已空，直接返回另一条的剩余头；这正是迭代写法里“剩余段直接拼接”的递归版本。"
            },
            {
              id: "hs-unwind",
              title: "返回阶段",
              detail:
                "每层返回时执行 a.next = 子结果或 b.next = 子结果，再返回自己；从栈顶到栈底依次拼接，最终得到完整有序链表，调用栈也随之清空。"
            },
            {
              id: "hs-depth",
              title: "栈深度",
              detail:
                "最坏深度等于两条链表节点总数 m+n；每个节点对应一层调用，所以递归写法的额外空间是 O(m+n)，而迭代写法只有 O(1)。"
            }
          ]
        },
        {
          id: "mode-compare",
          label: "迭代 vs 递归",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="迭代与递归对比">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">同一算法的两种写法</text>
  <g data-hotspot="hs-cmp-time" tabindex="0">
    <rect x="60" y="74" width="640" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间：都是 O(m+n)，每个节点只处理一次</text>
  </g>
  <g data-hotspot="hs-cmp-space" tabindex="0">
    <rect x="60" y="128" width="640" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间：迭代 O(1) vs 递归 O(m+n) 调用栈</text>
  </g>
  <g data-hotspot="hs-cmp-read" tabindex="0">
    <rect x="60" y="182" width="640" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">可读性：递归更贴近定义，迭代更工程化</text>
  </g>
  <g data-hotspot="hs-cmp-risk" tabindex="0">
    <rect x="60" y="236" width="640" height="42" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">风险：递归在超长链表上可能栈溢出</text>
  </g>
  <g data-hotspot="hs-cmp-note" tabindex="0">
    <rect x="60" y="290" width="640" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="312" text-anchor="middle" font-size="12" fill="var(--text-secondary)">面试建议：先写递归，再给迭代并说明空间差异</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-cmp-time",
              title: "时间相同",
              detail:
                "两种写法每个节点都只被访问和拼接一次，总比较次数不超过 m+n-1，所以时间复杂度都是 O(m+n)，没有快慢之分。"
            },
            {
              id: "hs-cmp-space",
              title: "空间差异",
              detail:
                "迭代只用了 dummy、tail、i、j 几个引用，额外空间 O(1)；递归每一层都要保存参数和返回地址，栈深度最多 m+n，空间 O(m+n)，节点越多差距越大。"
            },
            {
              id: "hs-cmp-read",
              title: "可读性",
              detail:
                "递归与“合并两个有序序列”的数学定义几乎一一对应，代码短且好讲；迭代更贴近工程实现，不依赖调用栈，面试时两者都值得会。"
            },
            {
              id: "hs-cmp-risk",
              title: "递归风险",
              detail:
                "LeetCode 这题节点数最多五十，递归安全；但生产环境链表可能上百万节点，每节点一层调用会栈溢出，所以工程代码优先迭代。"
            },
            {
              id: "hs-cmp-note",
              title: "面试策略",
              detail:
                "先说递归展示对问题的理解，再写迭代展示工程能力，最后主动比较空间复杂度，通常能覆盖面试官想听的重点。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "stack", label: "调用栈" },
        { name: "result", label: "返回结果" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-iter",
      title: "迭代归并：dummy + tail 拼接",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：i、j 分别指向两条链表剩余部分的头，每轮比较并接走较小者，tail 始终指向已合并段尾；一条链表耗尽后把另一条整体拼接。每一帧显示两行链表、指针与已合并前缀，并同步高亮双语代码。",
      presets: [
        {
          label: "常规：1,2,4; 1,3,4",
          value: "1,2,4; 1,3,4",
          explanation: "交替取较小头，最后剩 l2 的 4，结果 [1,1,2,3,4,4]。"
        },
        {
          label: "边界：1,3,5,7; 2,4,6,8",
          value: "1,3,5,7; 2,4,6,8",
          explanation: "完全交错，每轮都要比较，剩余段为空。"
        },
        {
          label: "反直觉：1,1,1; 1,1,1",
          value: "1,1,1; 1,1,1",
          explanation: "值全部相等：<= 让 l1 先被取完，再拼接 l2，结果长度 6。"
        }
      ],
      inputHint: {
        hint: "输入两条升序链表，用分号隔开，例如：1,2,4; 1,3,4",
        placeholder: "例如: 1,2,4; 1,3,4",
        example: "1,2,4; 1,3,4",
        limits: `每条链表 1~${MAX_NODES} 个 32 位整数且必须升序；空串、缺分号、非整数、乱序、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "dummy 假头，避免头指针特判。",
          "3": "tail 指向已合并段尾。",
          "4": "两条都非空才比较。",
          "5": "比较两个头。",
          "6": "接上 l1 的头。",
          "7": "l1 前进。",
          "9": "接上 l2 的头。",
          "10": "l2 前进。",
          "11": "tail 前进到新尾。",
          "12": "剩余段整体拼接。",
          "13": "返回真正的头。"
        },
        js: {
          "2": "创建 dummy。",
          "3": "tail 初始化。",
          "4": "双指针循环。",
          "5": "比较大小。",
          "6": "接 l1。",
          "7": "i 前进。",
          "9": "接 l2。",
          "10": "j 前进。",
          "12": "tail 前进。",
          "14": "剩余段拼接。",
          "15": "返回 dummy.next。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：已合并前缀有序；tail 是它的最后一个节点；i、j 之前都已消费，剩余两条链表仍各自有序。",
      quizPromptCount: 1,
      ariaLabel: "合并两个有序链表动画舞台：两行链表与 tail 指针联动，较小节点逐个接入已合并段。"
    },
    {
      id: "scene-contrast-recursion",
      title: "对照：递归合并与调用栈",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景演示递归写法：merge(i,j) 比较两个头，递归求子结果后再把自己接上；调用栈显示每层保存的 i、j，返回时逐层拼接。用它与迭代法对比空间开销。",
      presets: [
        {
          label: "常规：1,2,4; 1,3,4",
          value: "1,2,4; 1,3,4",
          explanation: "递归深度最多 6 层，返回时依次拼成 [1,1,2,3,4,4]。"
        },
        {
          label: "边界：1,3,5,7; 2,4,6,8",
          value: "1,3,5,7; 2,4,6,8",
          explanation: "深度 8 层，正好等于节点总数，展示最坏栈深。"
        },
        {
          label: "反直觉：1,1,1; 1,1,1",
          value: "1,1,1; 1,1,1",
          explanation: "值全部相等时 <= 恒取 a，递归只沿 a 前进，最后拼接 b 的剩余。"
        }
      ],
      inputHint: {
        hint: "输入两条升序链表，用分号隔开，例如：1,2,4; 1,3,4",
        placeholder: "例如: 1,2,4; 1,3,4",
        example: "1,2,4; 1,3,4",
        limits: `每条链表 1~${MAX_NODES} 个 32 位整数且必须升序；空串、缺分号、非整数、乱序、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "a 空则返回 b。",
          "3": "基线一。",
          "4": "b 空则返回 a。",
          "5": "基线二。",
          "6": "比较两个头。",
          "7": "a 接上子结果。",
          "8": "返回 a。",
          "10": "b 接上子结果。",
          "11": "返回 b。"
        },
        js: {
          "2": "a 为空。",
          "3": "返回 b。",
          "4": "b 为空。",
          "5": "返回 a。",
          "7": "比较。",
          "8": "递归求子结果。",
          "9": "a.next 接上。",
          "10": "返回 a。",
          "12": "b.next 接上。",
          "13": "返回 b。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：调用栈中每一层都保存了自己的 i、j；已返回的后缀是从尾部到头部的有序拼接。",
      quizPromptCount: 1,
      ariaLabel: "递归合并动画舞台：调用栈逐层压入，合并结果从尾部逐层增长。"
    }
  ],

  pitfalls: [
    {
      title: "忘记拼接剩余段",
      badHtml: "<p>错误做法：while 结束后直接返回 dummy.next。</p>",
      goodHtml: "<p>正确做法：tail.next = l1 ? l1 : l2 再返回。</p>",
      badCode: "while l1 and l2:\n    ...\nreturn dummy.next",
      goodCode: "while l1 and l2:\n    ...\ntail.next = l1 if l1 else l2\nreturn dummy.next",
      why: "循环结束时必有一条链表还有剩余节点，不拼接就会丢掉它们；本例 l2 的最后一个 4 就会消失。"
    },
    {
      title: "用 head 代替 dummy",
      badHtml: "<p>错误做法：结果为空时没有节点可挂，直接对 head 操作。</p>",
      goodHtml: "<p>正确做法：先建 dummy，最后返回 dummy.next。</p>",
      badCode: "head = None\ntail = head\ntail.next = node  # head 仍为 None",
      goodCode: "dummy = ListNode(0)\ntail = dummy\ntail.next = node\nreturn dummy.next",
      why: "空结果时 tail 没有实体节点，赋值无效；dummy 提供稳定的起点，消除所有头指针特判。"
    },
    {
      title: "tail 忘记前进",
      badHtml: "<p>错误做法：只改 tail.next，不让 tail 移动。</p>",
      goodHtml: "<p>正确做法：每次接上新节点后 tail = tail.next。</p>",
      badCode: "tail.next = node\n# 缺少 tail = tail.next",
      goodCode: "tail.next = node\ntail = tail.next",
      why: "tail 不前进，下一轮会覆盖上一轮的 next，已合并段被截断，只剩最后一个节点。"
    }
  ],

  interview: [
    {
      question: "递归版本的空间复杂度是多少？",
      answer:
        "递归深度最坏为两条链表节点总数 m+n（每次只消耗一个节点），每层保存参数与返回地址，所以额外空间 O(m+n)。节点数五十时没有问题，但生产环境长链表可能栈溢出，工程上更推荐迭代的 O(1) 写法。",
      followUp: "能否用尾递归消除栈开销？"
    },
    {
      question: "如何合并 K 条有序链表？",
      answer:
        "两种常用做法：用大小为 K 的小顶堆，每次弹出最小头并压入它的后继，时间 O(N log K)；或分治两两合并，每轮链表数减半，时间同样 O(N log K) 但常数更小。K=2 时就是本题。",
      followUp: "堆法和分治法在什么场景下各有优势？"
    },
    {
      question: "合并时 <= 和 < 有什么区别？",
      answer:
        "使用 <= 时，值相等的节点优先取 l1，保持 l1 在前，这是稳定的；使用 < 时相等的节点会取 l2，相对顺序翻转。对只要求有序的结果两者都正确，但归并排序等场景需要稳定，所以习惯写 <=。",
      followUp: "如果要求结果中相等元素按原链表交替排列，怎么改？"
    }
  ],

  quiz: [
    {
      question: "dummy 节点在本题的作用是？",
      options: ["统一处理空结果，避免头指针特判", "加快比较速度", "保存合并结果的尾节点"],
      answerIndex: 0,
      explanation: "dummy 提供一个稳定的起点，所有节点都通过 tail.next 挂上，最后返回 dummy.next。"
    },
    {
      question: "while 循环结束后还必须做什么？",
      options: ["把非空链表的剩余段接到 tail 后面", "把 tail 置空", "重新排序结果"],
      answerIndex: 0,
      explanation: "一条链表可能还有剩余节点，它们整体有序，直接拼接即可。"
    },
    {
      question: "迭代写法的额外空间复杂度是？",
      options: ["O(1)", "O(m+n)", "O(log(m+n))"],
      answerIndex: 0,
      explanation: "只用了 dummy、tail、i、j 等常数个引用；递归写法才是 O(m+n) 栈空间。"
    },
    {
      question: "为什么每轮只比较两个头就够了？",
      options: ["两条链表各自有序，全局最小值必在某个头", "因为链表很短", "因为值都相同"],
      answerIndex: 0,
      explanation: "每条链表的最小值在它的头，全局最小值就是两个头中较小的那个。"
    }
  ],

  relatedProblems: [
    { id: "lc0023", reason: "合并 K 条有序链表是本题的多路版本，可以用堆或分治反复调用两两合并。" },
    { id: "lc0148", reason: "排序链表就是“快慢找中点 + 本题的归并合并”，先练合并再练整体排序。" },
    { id: "lc0002", reason: "两数相加同样用 dummy + 尾指针逐位构建结果链表，骨架完全相通。" }
  ],
  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
