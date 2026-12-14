/* ==========================================================================
   hot100/data/lc0002.js — LeetCode 2：两数相加（中等，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_DIGITS = 8;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

/**
 * 解析 "2,4,3; 5,6,4"：两条链表按“个位在头”存储，分号隔开。
 * 空串、非法字符、越界数字、前导零、超长输入都返回 ok:false，不抛异常。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入两条数字链表，用分号隔开，例如：2,4,3; 5,6,4" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写成 2,4,3; 5,6,4 的形式（个位在左）。" };
    }
    if (text.length > 300) {
      return { ok: false, error: `输入过长，每条链表最多 ${MAX_DIGITS} 位数字。` };
    }
    const normalized = text.replace(/，/g, ",").replace(/；/g, ";");
    const parts = normalized.split(";");
    if (parts.length !== 2) {
      return { ok: false, error: "请用恰好一个分号隔开两条链表，例如：2,4,3; 5,6,4" };
    }
    const lists = [];
    for (let li = 0; li < 2; li += 1) {
      const tokenText = parts[li].trim();
      if (tokenText === "") {
        return { ok: false, error: `第 ${li + 1} 条链表为空，至少需要 1 位数字。` };
      }
      const digits = [];
      for (const part of tokenText.split(",")) {
        const token = part.trim();
        if (token === "") {
          return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每一位数字写完整。" };
        }
        if (!/^\d$/.test(token)) {
          return { ok: false, error: `“${token}” 不是单个数字，每一位只能是 0~9 的整数。` };
        }
        digits.push(Number(token));
      }
      if (digits.length > MAX_DIGITS) {
        return { ok: false, error: `第 ${li + 1} 条链表有 ${digits.length} 位，超过动画上限 ${MAX_DIGITS}。` };
      }
      if (digits.length > 1 && digits[digits.length - 1] === 0) {
        return { ok: false, error: `第 ${li + 1} 条链表最高位是 0，数字不应该有前导零（单独的 0 除外）。` };
      }
      lists.push(digits);
    }
    return { ok: true, data: { a: lists[0], b: lists[1] } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“链表1; 链表2”书写，每一位是 0~9。" };
  }
}

/** linked-list 载荷：第 0 行放 l1 与结果链，第 1 行放 l2。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const nodes = [];
  data.a.forEach((value, index) => {
    nodes.push({
      id: `a${index}`,
      value,
      nextId: index + 1 < data.a.length ? `a${index + 1}` : null,
      state: index === o.i ? "active" : index < o.i ? "done" : "idle",
      row: 0
    });
  });
  const res = o.res || [];
  res.forEach((value, index) => {
    nodes.push({
      id: `r${index}`,
      value,
      nextId: index + 1 < res.length ? `r${index + 1}` : null,
      state: index === res.length - 1 ? "swap" : "done",
      row: 0
    });
  });
  data.b.forEach((value, index) => {
    nodes.push({
      id: `b${index}`,
      value,
      nextId: index + 1 < data.b.length ? `b${index + 1}` : null,
      state: index === o.j ? "active" : index < o.j ? "done" : "idle",
      row: 1
    });
  });
  const pointers = [
    { name: "i", nodeId: o.i !== undefined && o.i < data.a.length ? `a${o.i}` : null, color: "a", row: 0 },
    { name: "j", nodeId: o.j !== undefined && o.j < data.b.length ? `b${o.j}` : null, color: "b", row: 1 },
    { name: "tail", nodeId: res.length ? `r${res.length - 1}` : null, color: "c", row: 0 }
  ];
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** array 载荷：当前列的两个数字、进位、和，以及三条辅助行。 */
function buildArrayVisual(data, opts) {
  const o = opts || {};
  const res = o.res || [];
  return {
    type: "array",
    items: [
      { value: o.x === undefined ? 0 : o.x, label: "l1", state: "active" },
      { value: o.y === undefined ? 0 : o.y, label: "l2", state: "swap" },
      { value: o.carryIn === undefined ? 0 : o.carryIn, label: "进位", state: "done" },
      { value: o.total === undefined ? 0 : o.total, label: "和", state: "done" }
    ],
    pointers: [],
    auxRows: [
      { title: "l1 各位", items: data.a.map(String) },
      { title: "l2 各位", items: data.b.map(String) },
      { title: "结果", items: res.map(String) }
    ]
  };
}

/** 主场景：逐位相加 + carry + dummy 尾插。 */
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
  let carry = 0;
  let res = [];
  let firstQuiz = true;

  push({
    title: "初始化：dummy、tail、carry=0",
    description: `l1=[${A.join(",")}] 表示数字 ${A.slice().reverse().join("")}，l2=[${B.join(",")}] 表示 ${B.slice().reverse().join("")}；个位都在头部，所以可以从左往右逐位相加，carry 初始为 0。`,
    codeLines: { py: [7, 8, 9], js: [2, 3, 4] },
    variables: [
      { name: "i", value: "0", changed: true },
      { name: "j", value: "0", changed: true },
      { name: "carry", value: "0", changed: true },
      { name: "res", value: "[]", changed: true }
    ],
    visual: buildListVisual(data, { i: 0, j: 0, res }),
    invariant: "不变量：结果链的前 res.length 位等于两个数前 res.length 位之和（已处理进位）。",
    annotation: "个位在头，直接从左往右加"
  });

  let guard = 0;
  const maxGuard = A.length + B.length + 3;
  while ((i < A.length || j < B.length || carry !== 0) && guard < maxGuard) {
    if (steps.length >= MAX_STEPS) break;
    guard += 1;
    const x = i < A.length ? A[i] : 0;
    const y = j < B.length ? B[j] : 0;
    const carryIn = carry;
    const total = x + y + carryIn;
    const digit = total % 10;
    const carryOut = Math.floor(total / 10);

    push({
      title: `第 ${guard} 位：读取 l1=${x}、l2=${y}、进位=${carryIn}`,
      description: `i=${i}、j=${j}：${i < A.length ? `l1 取 ${x}` : "l1 已空补 0"}，${j < B.length ? `l2 取 ${y}` : "l2 已空补 0"}，上一位留下的进位是 ${carryIn}。`,
      codeLines: { py: [11, 12], js: [6, 7] },
      variables: [
        { name: "x", value: String(x), changed: true },
        { name: "y", value: String(y), changed: true },
        { name: "carry", value: String(carryIn), changed: false }
      ],
      visual: buildListVisual(data, { i, j, res }),
      invariant: "位数不足时补 0，保证两条链表等长参与计算。"
    });

    push({
      title: `求和：${x} + ${y} + ${carryIn} = ${total}`,
      description: `把两个数字与进位相加得到 total=${total}；它可能大于 9（例如 ${x}+${y}+${carryIn}），所以下一步必须拆分个位与进位。`,
      codeLines: { py: [13], js: [8] },
      variables: [
        { name: "total", value: String(total), changed: true }
      ],
      visual: buildListVisual(data, { i, j, res }),
      invariant: "total 一定等于当前位的真实和，不会丢进位。",
      quizPrompt: firstQuiz
        ? {
            question: `total = ${total}，当前位应该写几？`,
            options: [`${digit}（total 的个位）`, `${total}（原样写）`, `${carryOut}（进位）`],
            answerIndex: 0,
            explanation: "当前位只保留个位，十位作为进位传给下一位。"
          }
        : undefined
    });
    firstQuiz = false;

    push({
      title: `当前位：${total} % 10 = ${digit}`,
      description: `取 total 的个位 ${digit} 作为结果节点的值；例如 10 的个位是 0，11 的个位是 1，这样每一位都保持在 0~9。`,
      codeLines: { py: [15], js: [10] },
      variables: [
        { name: "digit", value: String(digit), changed: true }
      ],
      visual: buildListVisual(data, { i, j, res }),
      invariant: "digit 恒在 0~9，是合法的十进制数字。"
    });

    carry = carryOut;
    push({
      title: `进位：${total} // 10 = ${carryOut}`,
      description: `total=${total} 的十位是 ${carryOut}，更新 carry=${carryOut}；${carryOut > 0 ? "下一位相加时要把它加进去。" : "没有进位，下一位从 0 开始。"}`,
      codeLines: { py: [14], js: [9] },
      variables: [
        { name: "carry", value: String(carryOut), changed: true }
      ],
      visual: buildListVisual(data, { i, j, res }),
      invariant: "carry 只可能是 0 或 1，因为 9+9+1=19。"
    });

    res = res.concat([digit]);
    const fromId = res.length >= 2 ? `r${res.length - 2}` : null;
    i += 1;
    j += 1;
    push({
      title: `挂上新节点 ${digit}：i=${i}，j=${j}`,
      description: `tail.next 指向新节点 ${digit}，tail 移到它，i 与 j 各前进一位；结果链目前 [${res.join(",")}]，表示数字 ${res.slice().reverse().join("")}。`,
      codeLines: { py: [16, 17, 18], js: [11, 12, 13] },
      variables: [
        { name: "res", value: `[${res.join(",")}]`, changed: true },
        { name: "i", value: String(i), changed: true },
        { name: "j", value: String(j), changed: true }
      ],
      visual: buildListVisual(data, { i, j, res, highlightEdge: fromId ? `${fromId}->r${res.length - 1}` : "" }),
      invariant: `结果链 [${res.join(",")}] 与已处理位完全一致。`
    });
  }

  push({
    title: "返回 dummy.next：结果链完成",
    description: `两条链表与进位都处理完了，结果 [${res.join(",")}] 表示数字 ${res.slice().reverse().join("")}；一共产生 ${res.length} 个节点，其中来自 l1 的 ${A.length} 位、来自 l2 的 ${B.length} 位。`,
    codeLines: { py: [19], js: [15] },
    variables: [
      { name: "res", value: `[${res.join(",")}]`, changed: true },
      { name: "carry", value: String(carry), changed: false },
      { name: "节点数", value: String(res.length), changed: true }
    ],
    visual: buildListVisual(data, { i: A.length, j: B.length, res }),
    invariant: "终止：i、j 越界且 carry=0，dummy.next 是完整的和。",
    annotation: "最高位进位也处理完了"
  });

  return steps;
}

/** 对照场景：数组视角，逐列竖式相加。 */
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
  const n = Math.max(A.length, B.length);
  const res = [];
  let carry = 0;
  let firstQuiz = true;

  push({
    title: `初始化：共 ${n} 列，carry=0`,
    description: `把两个数按位对齐：l1=[${A.join(",")}]，l2=[${B.join(",")}]，列数取较长者 ${n}；从第 0 列（个位）开始逐列相加，carry 记录上一列溢出的十位。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "carry", value: "0", changed: true },
      { name: "res", value: "[]", changed: true }
    ],
    visual: buildArrayVisual(data, { res, x: A[0], y: B[0], carryIn: 0, total: A[0] + B[0] }),
    invariant: "不变量：res 是前 k 列的和（去掉进位后的低位部分）。",
    annotation: "竖式加法：一列一列来"
  });

  for (let k = 0; k < n; k += 1) {
    if (steps.length >= MAX_STEPS) break;
    const x = k < A.length ? A[k] : 0;
    const y = k < B.length ? B[k] : 0;
    const total = x + y + carry;
    push({
      title: `第 ${k} 列：${x} + ${y} + ${carry} = ${total}`,
      description: `第 ${k} 列取 l1 的 ${x}${k < A.length ? "" : "（越界补 0）"}、l2 的 ${y}${k < B.length ? "" : "（越界补 0）"}，加上进位 ${carry}，得到 ${total}。`,
      codeLines: { py: [6, 7, 8], js: [6, 7, 8] },
      variables: [
        { name: "k", value: String(k), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "y", value: String(y), changed: true },
        { name: "total", value: String(total), changed: true }
      ],
      visual: buildArrayVisual(data, { res, x, y, carryIn: carry, total }),
      invariant: "每一列都满足 total = x + y + carry。",
      quizPrompt: firstQuiz
        ? {
            question: `第 ${k} 列 total=${total}，结果数组应该追加什么？`,
            options: [`${total % 10}`, `${total}`, `${carry}`],
            answerIndex: 0,
            explanation: "追加个位，十位留给下一列的 carry。"
          }
        : undefined
    });
    firstQuiz = false;

    res.push(total % 10);
    const oldCarry = carry;
    carry = Math.floor(total / 10);
    push({
      title: `写 ${total % 10}，进位${carry ? "变成 " + carry : "清零"}`,
      description: `res 追加 ${total % 10}，变成 [${res.join(",")}]；carry 从 ${oldCarry} 更新为 ${carry}，下一列会用到它。`,
      codeLines: { py: [9, 10], js: [9, 10] },
      variables: [
        { name: "res", value: `[${res.join(",")}]`, changed: true },
        { name: "carry", value: String(carry), changed: true }
      ],
      visual: buildArrayVisual(data, { res, x, y, carryIn: oldCarry, total }),
      invariant: "res 与 carry 合起来等于已处理列的真实和。"
    });
  }

  if (carry !== 0) {
    res.push(carry);
    push({
      title: `最高位还有进位 ${carry}，补一位`,
      description: `所有列处理完后 carry 仍为 ${carry}，说明两数之和比最长链表多一位；把 ${carry} 追加到 res，得到 [${res.join(",")}]。`,
      codeLines: { py: [11, 12], js: [12, 13] },
      variables: [
        { name: "res", value: `[${res.join(",")}]`, changed: true },
        { name: "carry", value: "0", changed: true }
      ],
      visual: buildArrayVisual(data, { res, x: 0, y: 0, carryIn: carry, total: carry }),
      invariant: "补位后 res 完整表示两数之和。"
    });
  }

  push({
    title: "返回 res：数组视角完成",
    description: `最终结果 [${res.join(",")}]，表示数字 ${res.slice().reverse().join("")}；它与链表视角的答案完全一致，只是用数组保存。`,
    codeLines: { py: [13], js: [15] },
    variables: [
      { name: "res", value: `[${res.join(",")}]`, changed: true }
    ],
    visual: buildArrayVisual(data, { res, x: 0, y: 0, carryIn: 0, total: 0 }),
    invariant: "终止：所有列与进位都处理完。"
  });

  return steps;
}

const TRACE_CODE_PY = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def add_two_lists(l1, l2):
    dummy = ListNode(0)
    tail = dummy
    carry = 0
    while l1 or l2 or carry:
        x = l1.val if l1 else 0
        y = l2.val if l2 else 0
        total = x + y + carry
        carry = total // 10
        tail.next = ListNode(total % 10)
        tail = tail.next
        l1 = l1.next if l1 else None
        l2 = l2.next if l2 else None
    return dummy.next`;

const TRACE_CODE_JS = `function addTwoLists(l1, l2) {
  const dummy = new ListNode(0);
  let tail = dummy;
  let carry = 0;
  while (l1 || l2 || carry) {
    const x = l1 ? l1.val : 0;
    const y = l2 ? l2.val : 0;
    const total = x + y + carry;
    carry = Math.floor(total / 10);
    tail.next = new ListNode(total % 10);
    tail = tail.next;
    l1 = l1 ? l1.next : null;
    l2 = l2 ? l2.next : null;
  }
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def add_two_numbers(a, b):
    n = max(len(a), len(b))
    carry = 0
    res = []
    for k in range(n):
        x = a[k] if k < len(a) else 0
        y = b[k] if k < len(b) else 0
        total = x + y + carry
        res.append(total % 10)
        carry = total // 10
    if carry:
        res.append(carry)
    return res`;

const CONTRAST_CODE_JS = `function addTwoNumbers(a, b) {
  const n = Math.max(a.length, b.length);
  let carry = 0;
  const res = [];
  for (let k = 0; k < n; k += 1) {
    const x = k < a.length ? a[k] : 0;
    const y = k < b.length ? b[k] : 0;
    const total = x + y + carry;
    res.push(total % 10);
    carry = Math.floor(total / 10);
  }
  if (carry) {
    res.push(carry);
  }
  return res;
}`;

const PROBLEM_DATA = {
  id: "lc0002",
  number: 2,
  order: 28,
  title: "两数相加",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["逐位相加", "进位 carry", "链表倒序", "dummy 节点"],
  tags: ["链表", "数学", "进位"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0002",
  hrefHot: "problem.html?id=lc0002",
  dataFile: "hot100/data/lc0002.js",
  oneLiner: "个位在链表头，逐位相加并传递进位，dummy 尾插构造结果。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你两个非负整数，它们用单链表表示，每个节点是一位数字，并且是倒序存放的：头节点是个位，尾节点是最高位。请返回表示两数之和的链表，同样倒序存放。</p><p>因为个位就在头部，两个链表可以从左往右同步遍历，正好是从低位到高位的加法顺序，不需要先反转。</p><p>注意两条链表长度可能不同，也可能在最高位之后还有进位，所以循环条件要写成“l1 或 l2 或 carry”。</p>",
    examples: [
      {
        input: "l1 = [2,4,3], l2 = [5,6,4]",
        output: "[7,0,8]",
        explanation:
          "342 + 465 = 807：个位 2+5=7；十位 4+6=10 写 0 进 1；百位 3+4+1=8；结果 807 倒序存为 [7,0,8]。"
      },
      {
        input: "l1 = [9,9,9], l2 = [1]",
        output: "[0,0,0,1]",
        explanation:
          "999 + 1 = 1000：前三列都是 9+0+进位=10，写 0 进 1；最后 carry 仍为 1，再补一个节点，得到 [0,0,0,1]。"
      }
    ],
    constraints: [
      "每个链表节点数 1~100：规模不大但可能很长，逐位扫描 O(n) 足够；递归写法在 100 位时也安全，但迭代更稳。",
      "0 <= Node.val <= 9：每一位都是合法十进制数字，所以进位只可能是 0 或 1（9+9+1=19）。",
      "数字不含前导零（单独的 0 除外）：倒序存储意味着尾节点不是 0，否则最高位无意义；解析时会拒绝这种输入。",
      "两个数非负：不需要处理符号，直接按无符号加法即可。",
      "结果可能比输入多一位：最高位进位必须单独补节点，循环条件里不能漏掉 carry。"
    ],
    terms: [
      "倒序存储：头节点是个位，尾节点是最高位。",
      "carry：上一位相加溢出的十位，最多为 1。",
      "dummy：结果链表的假头，最后返回 dummy.next。",
      "tail：结果链表当前尾节点。",
      "补位：长度不足时把缺失的数字当作 0。"
    ]
  },

  hints: [
    "识别题型：两个数用链表倒序表示，要求求和；看到“逐位、进位、链表”就应想到模拟竖式加法。",
    "找不变量：结果链前 k 位与 carry 合起来，恰好等于两个数前 k 位的和；每处理一位都要同时更新 digit 与 carry。",
    "选数据结构：dummy 加 tail 尾插构造结果，carry 用整数保存；循环条件写成 l1 或 l2 或 carry，天然处理位数不等与最高位进位。"
  ],

  analogyHtml:
    "<p>生活类比：小时候做竖式加法，个位对齐个位，从最右边算起；每一位算出和，个位写在下面，十位进位写到前一位的头顶。链表倒序存储恰好把个位放在最左边，于是从左往右就是竖式从右往左的顺序。</p><p>dummy 相当于先在纸上画一个空行占位，每算出一位就往后写一格；最后把占位行擦掉，剩下的就是答案。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：先转成整数再相加</div><div class=\"compare-body\"><ul><li>把链表转成整数相加，再拆回链表：大数会溢出（JavaScript 安全整数只有 2^53），而且白白转换两次。</li><li>额外空间 O(n)，还得处理超长数字。</li></ul><div class=\"compare-highlight\">冗余来源：数字本来就是逐位存储的，转成整体反而引入溢出风险。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：逐位模拟竖式</div><div class=\"compare-body\"><ul><li>同时遍历两条链表，x+y+carry 得到当前位，个位入链、十位留作进位。</li><li>时间 O(max(m,n))，额外空间 O(1)（不算结果链表）。</li></ul><div class=\"compare-highlight\">优化依据：倒序存储让低位在前，天然与加法的进位方向一致。</div></div></div>",

  insightHtml:
    "<p>状态定义：i、j 是两条链表当前位置，carry 是上一位的进位，tail 是结果链尾。</p><p>转移：x = i 越界 ? 0 : A[i]；y 同理；total = x + y + carry；digit = total % 10；carry = total // 10；把 digit 挂到 tail 后面并前进。</p><p>为什么正确：每一位的 total 等于该位真实和加上必要进位，digit 保留个位、carry 保留十位，二者合起来不丢信息；循环条件包含 carry，保证最高位进位也会补节点。</p>",

  proofHtml:
    "<p>初始化：i=j=0，carry=0，结果链为空，前缀和为 0，不变量成立。</p><p>保持：假设前 k 位的真值和为 carry×10^k + 结果链表示的数。处理第 k 位时 total = x+y+carry，写入 total%10、新 carry = total//10，恰好等于真值和除以 10^k 后的表示，不变量保持。</p><p>终止：i、j 越界且 carry=0 时，结果链表示的数等于两数之和；若 carry 非 0，循环会再跑一次把它写成最高位，所以返回值完整。</p>",

  walkthroughHtml:
    "<ol><li>初始：l1=[2,4,3]（342），l2=[5,6,4]（465），carry=0，res=[]。</li><li>第 0 位：2+5+0=7，写 7，carry=0，res=[7]。</li><li>第 1 位：4+6+0=10，写 0，carry=1，res=[7,0]。</li><li>第 2 位：3+4+1=8，写 8，carry=0，res=[7,0,8]。</li><li>结束：两条链表都空且 carry=0，返回 [7,0,8]。</li><li>验证：807 = 342 + 465，倒序读 [7,0,8] 正是 807。</li></ol>",

  complexity: {
    time: "O(max(m,n))",
    space: "O(1)（不含结果链表）",
    best: "O(max(m,n))",
    worst: "O(max(m,n)+1)",
    amortized: "O(max(m,n))",
    reason:
      "每一位恰好处理一次，循环次数为 max(m,n) 或 max(m,n)+1（最高位进位）；额外空间只有 i、j、carry、tail 几个变量，结果链表本身是必须返回的输出，不计入额外空间。",
    prerequisites: ["链表倒序存储数字", "每位 0~9", "非负整数"],
    signals: ["两数相加", "进位", "dummy", "链表模拟"]
  },

  figures: [
    {
      id: "fig-column",
      title: "竖式加法：对齐、求和、写位、进位",
      instruction:
        "点击进位、和、当前位与 dummy 热点；切换“逐列相加 / 连续进位链”视角，拖动滑杆对比两个加数与结果。",
      caption: "个位在头，所以从左往右就是竖式从右往左，进位方向与遍历方向一致。",
      svgModes: [
        {
          id: "mode-columns",
          label: "列：342 + 465 的第 2 列",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="竖式加法">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">342 + 465：个位在最左，逐列向右</text>
  <g data-hotspot="hs-l1" tabindex="0">
    <rect x="120" y="80" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="150" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <rect x="190" y="80" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="220" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
    <rect x="260" y="80" width="60" height="38" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="290" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  </g>
  <g data-hotspot="hs-l2" tabindex="0">
    <rect x="120" y="128" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="150" y="152" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
    <rect x="190" y="128" width="60" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="220" y="152" text-anchor="middle" font-size="14" fill="var(--text-primary)">6</text>
    <rect x="260" y="128" width="60" height="38" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="290" y="152" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  </g>
  <g data-hotspot="hs-carry-in" tabindex="0">
    <text x="290" y="70" text-anchor="middle" font-size="13" fill="var(--algo-error-border)">进位 1</text>
    <path d="M 250 58 Q 270 52 282 62" fill="none" stroke="var(--algo-error-border)" stroke-width="2"/>
  </g>
  <g data-hotspot="hs-sum" tabindex="0">
    <rect x="360" y="104" width="150" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="435" y="129" text-anchor="middle" font-size="13" fill="var(--text-primary)">3+4+1 = 8</text>
  </g>
  <g data-hotspot="hs-digit" tabindex="0">
    <rect x="120" y="190" width="60" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="150" y="214" text-anchor="middle" font-size="14" fill="var(--text-primary)">7</text>
    <rect x="190" y="190" width="60" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="220" y="214" text-anchor="middle" font-size="14" fill="var(--text-primary)">0</text>
    <rect x="260" y="190" width="60" height="38" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="290" y="214" text-anchor="middle" font-size="14" fill="var(--text-primary)">8</text>
  </g>
  <g data-hotspot="hs-dummy" tabindex="0">
    <rect x="120" y="262" width="420" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="330" y="287" text-anchor="middle" font-size="13" fill="var(--text-primary)">dummy → 7 → 0 → 8，返回 dummy.next</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-l1",
              title: "l1 的当前位",
              detail:
                "l1 节点依次是 2、4、3，表示三百四十二；当前正在处理第三位 3，所以前面的 2、4 已经变成已处理状态，指针 i 停在 3 上。"
            },
            {
              id: "hs-l2",
              title: "l2 的当前位",
              detail:
                "l2 是 5、6、4，表示四百六十五；长度与 l1 恰好相同，但若长度不同，越界的一侧必须补零，这一点由取位时的空值判断保证，否则会访问空指针。"
            },
            {
              id: "hs-carry-in",
              title: "进位 1",
              detail:
                "十位相加得到十，因此产生进位一，它被带到百位参与下一列计算；进位只可能是零或一，因为每一位最大也就是九加九再加一，等于十九。"
            },
            {
              id: "hs-sum",
              title: "当前列的和 8",
              detail:
                "当前列的数字与进位相加等于八，小于十，所以这一列不再产生新进位；如果和是十八，则写八并继续进一，区别就在是否满十。"
            },
            {
              id: "hs-digit",
              title: "结果位",
              detail:
                "结果链头到尾是 7、0、8，读作八百零七；注意它是倒序的，个位 7 在最左，最高位 8 在最右，正好与输入风格一致。"
            },
            {
              id: "hs-dummy",
              title: "dummy 与返回",
              detail:
                "dummy 不存任何真实数字，只是让第一位也能用统一方式挂到尾指针后面；最后返回 dummy.next，就得到真正的结果头节点，避免到处特判头指针。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "两个加数",
              afterLabel: "和",
              sliderLabel: "拖动滑杆对比加数与结果",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"两个加数\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[2,4,3] 与 [5,6,4]</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-secondary)\">342 + 465</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"和\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[7,0,8]</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-secondary)\">807</text></svg>"
            }
          ]
        },
        {
          id: "mode-carry-chain",
          label: "连续进位：999 + 1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="连续进位">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">999 + 1：每一位都是 10，写 0 进 1</text>
  <g data-hotspot="hs-chain-1" tabindex="0">
    <rect x="90" y="90" width="130" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="155" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">9 + 1 = 10</text>
  </g>
  <g data-hotspot="hs-chain-2" tabindex="0">
    <rect x="240" y="90" width="130" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="305" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">9 + 0 + 1 = 10</text>
  </g>
  <g data-hotspot="hs-chain-3" tabindex="0">
    <rect x="390" y="90" width="130" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="455" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">9 + 0 + 1 = 10</text>
  </g>
  <g data-hotspot="hs-chain-4" tabindex="0">
    <rect x="540" y="90" width="130" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="605" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">carry = 1 补位</text>
  </g>
  <g data-hotspot="hs-chain-result" tabindex="0">
    <rect x="240" y="200" width="280" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="228" text-anchor="middle" font-size="14" fill="var(--text-primary)">结果 [0,0,0,1] = 1000</text>
  </g>
  <g data-hotspot="hs-chain-note" tabindex="0">
    <rect x="140" y="272" width="480" height="36" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="295" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若 while 条件漏掉 carry，最高位的 1 会丢失</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-chain-1",
              title: "第一位 9+1",
              detail:
                "个位九加一等于十，写零进一；这是整条进位链的起点，之后每一位都要把这个一加进去，长度不足的一侧补零，进位就这样一路向左传递。"
            },
            {
              id: "hs-chain-2",
              title: "第二位 9+0+1",
              detail:
                "十位的九加补位的零再加进位一，仍然是十，继续写零进一；可以看到进位让原本的九变成十，连锁反应一直传递到最高位，没有任何一位能提前结束。"
            },
            {
              id: "hs-chain-3",
              title: "第三位 9+0+1",
              detail:
                "百位同样九加零再加一等于十，写零进一；此时结果已有三个零，而进位还悬在最高位之外，必须靠循环条件里的进位变量再跑一次，否则答案就少一位。"
            },
            {
              id: "hs-chain-4",
              title: "最高位补 1",
              detail:
                "两条链表都已空，但进位仍是一：循环条件包含进位，所以仍然成立，于是再执行一轮，两个加数都补零，总和为一，挂上新节点一。"
            },
            {
              id: "hs-chain-result",
              title: "最终结果",
              detail:
                "结果链 [0,0,0,1] 读作一千，正好等于九百九十九加一；如果漏掉最后的进位就会得到 0，这是本题最经典的错误。"
            },
            {
              id: "hs-chain-note",
              title: "循环条件的重要性",
              detail:
                "把循环条件只写成两条链表非空，会丢掉最高位的进位；把进位也写进条件才能覆盖所有情况，这个细节经常被面试官追问，也是本题最常见的失分点。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "加数",
        afterLabel: "结果",
        sliderLabel: "拖动滑杆查看逐位相加的结果",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"加数\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[2,4,3] + [5,6,4]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"结果\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[7,0,8]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "active", label: "当前位" },
        { name: "done", label: "已进位" }
      ],
      frameLinks: {
        "hs-sum": { sceneId: "scene-trace-add", frame: 4 }
      }
    },
    {
      id: "fig-build",
      title: "结果链表怎么建：dummy 尾插 vs 复用原节点",
      instruction:
        "点击 dummy、tail、空结果与复用风险热点；切换“尾插构造 / 原地复用”视角，观察两种写法的差别。",
      caption: "dummy 尾插最稳；原地复用省空间但容易把输入链表改坏。",
      svgModes: [
        {
          id: "mode-dummy",
          label: "dummy + tail：统一的尾插",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="dummy 尾插">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">dummy 让第一位与后面每一位走同一条路径</text>
  <g data-hotspot="hs-head" tabindex="0">
    <rect x="80" y="90" width="100" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/>
    <text x="130" y="117" text-anchor="middle" font-size="14" fill="var(--text-primary)">dummy</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="220" y="90" width="100" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="270" y="117" text-anchor="middle" font-size="14" fill="var(--text-primary)">tail</text>
  </g>
  <g data-hotspot="hs-append" tabindex="0">
    <rect x="360" y="90" width="300" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="510" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">tail.next = 新节点；tail = tail.next</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="80" y="180" width="580" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="370" y="205" text-anchor="middle" font-size="13" fill="var(--text-primary)">两数都是 0 时结果仍有一个节点 0：dummy.next 不为空</text>
  </g>
  <g data-hotspot="hs-return" tabindex="0">
    <rect x="80" y="250" width="580" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="370" y="275" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回 dummy.next，而不是 dummy 本身</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-head",
              title: "dummy 假头",
              detail:
                "dummy 不参与结果，它的唯一作用是提供固定的起点；这样“结果为空”时尾指针也有节点可以挂，不需要针对头指针写特判，代码因此短很多。"
            },
            {
              id: "hs-tail",
              title: "tail 尾指针",
              detail:
                "tail 始终指向结果链最后一个真实节点，新节点永远接在它的后面；挂完后尾指针立刻前移，保证下一次仍然是尾插，不会覆盖之前的节点。"
            },
            {
              id: "hs-append",
              title: "统一的尾插",
              detail:
                "无论当前是第几位，操作都是先改 tail.next 再移动 tail；这种一致性让代码短、边界少，也是链表题最常用的套路。"
            },
            {
              id: "hs-empty",
              title: "全零输入",
              detail:
                "即使两个数都是零，循环也会执行一次，产生节点零；返回假头的下一个节点得到只含零的链表而不是空值，符合题目对结果的约定。"
            },
            {
              id: "hs-return",
              title: "返回真正的头",
              detail:
                "dummy 是假节点，必须返回它的下一个节点；如果直接返回假头，结果会多出一个无意义的零，这是新手最常见的错误之一，也会让后续计算全部错位。"
            }
          ]
        },
        {
          id: "mode-reuse",
          label: "原地复用：把和写回 l1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="原地复用">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">复用 l1 节点：省空间但会破坏输入</text>
  <g data-hotspot="hs-reuse-l1" tabindex="0">
    <rect x="80" y="84" width="560" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="360" y="109" text-anchor="middle" font-size="13" fill="var(--text-primary)">l1.val = (l1.val + l2.val + carry) % 10</text>
  </g>
  <g data-hotspot="hs-reuse-l2" tabindex="0">
    <rect x="80" y="144" width="560" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="360" y="169" text-anchor="middle" font-size="13" fill="var(--text-primary)">l2 只读不写；l1 更短时要接到 l2 的剩余节点</text>
  </g>
  <g data-hotspot="hs-reuse-carry" tabindex="0">
    <rect x="80" y="204" width="560" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="360" y="229" text-anchor="middle" font-size="13" fill="var(--text-primary)">carry 仍要单独补节点：999 + 1 会多一位</text>
  </g>
  <g data-hotspot="hs-reuse-risk" tabindex="0">
    <rect x="80" y="264" width="560" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="360" y="289" text-anchor="middle" font-size="13" fill="var(--text-primary)">风险：调用方还想用原链表时会拿到被改过的数据</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-reuse-l1",
              title: "把和写回 l1",
              detail:
                "原地复用把计算结果直接写进 l1 的节点，节省了新节点的内存；但 l1 的原值被覆盖，调用方之后再也读不到原始加数。"
            },
            {
              id: "hs-reuse-l2",
              title: "l2 只读",
              detail:
                "l2 通常只读，但当 l1 比 l2 短时，结果尾部要借用 l2 的剩余节点；此时必须把剩余部分接到已用节点的尾部，否则高位会整段丢失。"
            },
            {
              id: "hs-reuse-carry",
              title: "进位仍要补位",
              detail:
                "即使复用节点，最高位进位也可能超出两条链表的长度；仍然需要新建一个节点，不能假设结果一定放得下。"
            },
            {
              id: "hs-reuse-risk",
              title: "副作用风险",
              detail:
                "复用会修改输入链表，如果调用方还持有原链表引用，就会看到被污染的数据；面试里要主动说明这个副作用，再决定是否复用。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "result", label: "结果链" },
        { name: "input", label: "输入链" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-add",
      title: "逐位相加：carry 与 dummy 尾插",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：两条链表同步前进，x+y+carry 得到当前位，个位入结果链、十位留作进位；循环条件包含 carry，最高位进位也会补节点。每一帧显示两行链表、结果链与进位，并同步高亮双语代码。",
      presets: [
        {
          label: "常规：2,4,3; 5,6,4",
          value: "2,4,3; 5,6,4",
          explanation: "342 + 465 = 807，结果 [7,0,8]，中间十位产生一次进位。"
        },
        {
          label: "边界：9,9,9; 1",
          value: "9,9,9; 1",
          explanation: "999 + 1 = 1000，连续进位后还要补最高位的 1。"
        },
        {
          label: "反直觉：5,5,5; 5,5,5",
          value: "5,5,5; 5,5,5",
          explanation: "每一位相加都超过 9，进位一路传递，结果 [0,1,1,1]。"
        }
      ],
      inputHint: {
        hint: "输入两条数字链表，用分号隔开，个位在左，例如：2,4,3; 5,6,4",
        placeholder: "例如: 2,4,3; 5,6,4",
        example: "2,4,3; 5,6,4",
        limits: `每条链表 1~${MAX_DIGITS} 位、每位 0~9；空串、缺分号、非单个数字、前导零、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "7": "dummy 假头。",
          "8": "tail 尾指针。",
          "9": "进位初始为 0。",
          "10": "任一非空或还有进位就继续。",
          "11": "l1 越界补 0。",
          "12": "l2 越界补 0。",
          "13": "当前位之和。",
          "14": "十位留给下一位。",
          "15": "个位写成新节点。",
          "16": "尾指针前进。",
          "17": "l1 前进。",
          "18": "l2 前进。",
          "19": "返回真正的头。"
        },
        js: {
          "2": "创建 dummy。",
          "3": "tail 初始化。",
          "4": "carry 初始为 0。",
          "5": "循环条件含 carry。",
          "6": "l1 取位或补 0。",
          "7": "l2 取位或补 0。",
          "8": "当前位之和。",
          "9": "更新进位。",
          "10": "新建节点存个位。",
          "11": "tail 前进。",
          "12": "l1 前进。",
          "13": "l2 前进。",
          "15": "返回 dummy.next。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：已生成的结果位与 carry 合起来，恰好等于两个数已处理位的真实和。",
      quizPromptCount: 1,
      ariaLabel: "两数相加动画舞台：两条数字链表与结果链同步，进位在节点之间传递。"
    },
    {
      id: "scene-contrast-column",
      title: "对照：数组竖式视角",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景把链表各位摊平成数组，按列演示竖式加法：当前列的两个数字、进位与和放在主行，三条辅助行显示 l1、l2 与结果。它帮助把“链表操作”与“纯计算”分开理解。",
      presets: [
        {
          label: "常规：2,4,3; 5,6,4",
          value: "2,4,3; 5,6,4",
          explanation: "三列：7、0、8，只有第二列产生进位。"
        },
        {
          label: "边界：9,9,9; 1",
          value: "9,9,9; 1",
          explanation: "三列都是 10，最后额外补进位 1。"
        },
        {
          label: "反直觉：5,5,5; 5,5,5",
          value: "5,5,5; 5,5,5",
          explanation: "每列都超过 9，进位连续三轮。"
        }
      ],
      inputHint: {
        hint: "输入两条数字链表，用分号隔开，个位在左，例如：2,4,3; 5,6,4",
        placeholder: "例如: 2,4,3; 5,6,4",
        example: "2,4,3; 5,6,4",
        limits: `每条链表 1~${MAX_DIGITS} 位、每位 0~9；空串、缺分号、非单个数字、前导零、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "列数取较长者。",
          "3": "进位初始为 0。",
          "4": "结果数组。",
          "5": "逐列处理。",
          "6": "l1 越界补 0。",
          "7": "l2 越界补 0。",
          "8": "当前列之和。",
          "9": "保存个位。",
          "10": "更新进位。",
          "11": "最高位进位。",
          "12": "补一位。",
          "13": "返回结果。"
        },
        js: {
          "2": "列数。",
          "3": "进位。",
          "4": "结果。",
          "5": "逐列循环。",
          "6": "l1 取位。",
          "7": "l2 取位。",
          "8": "求和。",
          "9": "存个位。",
          "10": "更新进位。",
          "12": "还有进位。",
          "13": "补一位。",
          "15": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：结果数组加上未处理的进位，等于两个数已处理列的真实和。",
      quizPromptCount: 1,
      ariaLabel: "数组竖式加法动画舞台：当前列数字、进位、和与三条辅助行同步刷新。"
    }
  ],

  pitfalls: [
    {
      title: "循环条件漏掉 carry",
      badHtml: "<p>错误做法：while l1 or l2。</p>",
      goodHtml: "<p>正确做法：while l1 or l2 or carry。</p>",
      badCode: "while l1 or l2:\n    ...",
      goodCode: "while l1 or l2 or carry:\n    ...",
      why: "999 + 1 的最后一位进位会丢失：两条链表都空了，但 carry 还是 1，必须再跑一轮补节点。"
    },
    {
      title: "忘记把 carry 加进当前位",
      badHtml: "<p>错误做法：total = x + y。</p>",
      goodHtml: "<p>正确做法：total = x + y + carry。</p>",
      badCode: "total = x + y\ndigit = total % 10",
      goodCode: "total = x + y + carry\ndigit = total % 10\ncarry = total // 10",
      why: "上一位的进位属于当前位，漏加会导致 4+6 写成 0 而不是 10，后续全错。"
    },
    {
      title: "长度不等时直接取 val",
      badHtml: "<p>错误做法：l1.val + l2.val 不做空判断。</p>",
      goodHtml: "<p>正确做法：越界的一侧补 0。</p>",
      badCode: "total = l1.val + l2.val",
      goodCode: "x = l1.val if l1 else 0\ny = l2.val if l2 else 0\ntotal = x + y + carry",
      why: "两条链表长度可能不同，较短的一条先变成 null，直接取 val 会访问空指针。"
    }
  ],

  interview: [
    {
      question: "如果数字是正序存储（最高位在头），怎么做？",
      answer:
        "两种做法：先反转两条链表，用本题方法相加后再反转结果；或者用栈把各位压入，再从栈顶（个位）弹出相加，结果头插。前者代码简单但要改动输入，后者不修改输入但需要 O(n) 空间。",
      followUp: "如何在不修改输入的前提下用 O(1) 额外空间完成？"
    },
    {
      question: "为什么不用 parseInt 再相加？",
      answer:
        "JavaScript 的安全整数上限是 2^53，链表可以有 100 位，远超范围会导致精度丢失；而且转换本身是 O(n) 的额外工作。逐位模拟没有溢出问题，也不依赖语言的大数支持。",
      followUp: "Python 的整数不会溢出，为什么面试仍要求逐位模拟？"
    },
    {
      question: "进位为什么只可能是 0 或 1？",
      answer:
        "每一位最大 9+9+1=19，十位最多是 1；即使连续进位，carry 也只会是 0 或 1，所以可以用整数保存，也可以用布尔值。",
      followUp: "如果链表节点存的不是 0~9，而是任意整数呢？"
    }
  ],

  quiz: [
    {
      question: "两数相加的循环条件应该是什么？",
      options: ["l1 或 l2 或 carry", "l1 且 l2", "只看 carry"],
      answerIndex: 0,
      explanation: "任一链表还有位或最高位还有进位，都要继续。"
    },
    {
      question: "当前位的结果数字和新的 carry 分别怎么算？",
      options: ["total % 10 与 total // 10", "total // 10 与 total % 10", "都是 total"],
      answerIndex: 0,
      explanation: "个位留在当前节点，十位作为进位传给下一位。"
    },
    {
      question: "返回结果时应该返回哪个节点？",
      options: ["dummy.next", "dummy", "tail"],
      answerIndex: 0,
      explanation: "dummy 是假头，真正的头是它的下一个节点。"
    },
    {
      question: "两条链表长度不同时怎么处理？",
      options: ["较短的一侧越界时补 0", "直接报错", "把较长的一侧截断"],
      answerIndex: 0,
      explanation: "补 0 不改变数值，又能让循环统一处理每一位。"
    }
  ],

  relatedProblems: [
    { id: "lc0021", reason: "合并有序链表同样使用 dummy + 尾指针构造结果，是本题链表演练的基础。" },
    { id: "lc0206", reason: "反转链表是“正序数字相加”变体的第一步：先反转再相加，最后再反转结果。" },
    { id: "lc0019", reason: "删除倒数第 N 个结点同样依赖 dummy 处理头节点边界，套路相通。" }
  ],
  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
