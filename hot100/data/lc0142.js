/* ==========================================================================
   hot100/data/lc0142.js — LeetCode 142：环形链表 II（中等，链表）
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
 * 解析 "1,2,3,4,5; pos=1"：pos 是尾节点指回的下标，-1 表示无环。
 * 任何非法输入都返回 ok:false 与温和中文提示，不抛异常。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入节点值与环入口，例如：1,2,3,4,5; pos=1（无环写 pos=-1）" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个节点值，例如：1,2,3,4,5; pos=1" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NODES} 个节点值。` };
    }
    const normalized = text.replace(/，/g, ",").replace(/；/g, ";").replace(/：/g, ":");
    const parts = normalized.split(";");
    const listPart = (parts[0] || "").trim();
    let pos = -1;
    if (parts.length > 1) {
      const rest = parts.slice(1).join(";").trim();
      if (rest !== "") {
        const match = rest.match(/^pos\s*=\s*(-?\d+)$/i);
        if (!match) {
          return { ok: false, error: "环入口请写成 pos=整数，-1 表示没有环。" };
        }
        pos = Number(match[1]);
      }
    }
    if (listPart === "") {
      return { ok: false, error: "缺少节点值，请写成 1,2,3; pos=0 的形式。" };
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
    if (nums.length === 0) {
      return { ok: false, error: "未解析到任何节点值。" };
    }
    if (nums.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。` };
    }
    if (pos < -1 || pos >= nums.length) {
      return { ok: false, error: `pos=${pos} 越界：应写 -1（无环）或 0~${nums.length - 1} 之间的下标。` };
    }
    return { ok: true, data: { nums, pos } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的节点值; pos=下标”书写。" };
  }
}

/** 环链表中下标 i 的下一个下标：尾节点按 pos 指回，pos=-1 时指向 null。 */
function nextIndexOf(i, n, pos) {
  if (i === null || i === undefined) return null;
  if (i + 1 < n) return i + 1;
  return pos >= 0 ? pos : null;
}

/** linked-list 载荷：next 指回形成环时由渲染器自动画弧。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const values = data.nums;
  const n = values.length;
  const nodes = values.map((value, index) => {
    let state = "idle";
    if (index === o.entrance) state = "done";
    if (index === o.slow && index === o.fast) state = "error";
    else if (index === o.fast) state = "swap";
    else if (index === o.slow) state = "active";
    const next = nextIndexOf(index, n, data.pos);
    return {
      id: `n${index}`,
      value,
      nextId: next === null ? null : `n${next}`,
      state,
      row: 0
    };
  });
  const pointers = [];
  if (o.slow !== undefined && o.slow !== null) {
    pointers.push({ name: "slow", nodeId: `n${o.slow}`, color: "a" });
  }
  if (o.fast !== undefined && o.fast !== null) {
    pointers.push({ name: "fast", nodeId: `n${o.fast}`, color: "b" });
  }
  if (o.p1 !== undefined && o.p1 !== null) {
    pointers.push({ name: "p1", nodeId: `n${o.p1}`, color: "c" });
  }
  if (o.p2 !== undefined && o.p2 !== null) {
    pointers.push({ name: "p2", nodeId: `n${o.p2}`, color: "c" });
  }
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** interval-timeline 载荷：已访问下标区间 + 环区间，用来对照哈希集合的路线。 */
function buildTimelineVisual(data, opts) {
  const o = opts || {};
  const n = data.nums.length;
  const visited = Array.isArray(o.visited) ? o.visited : [];
  const intervals = visited.map((idx) => ({
    start: idx,
    end: idx + 1,
    label: `${idx}:${data.nums[idx]}`,
    state: idx === o.current ? "active" : "done"
  }));
  const lanes = [{ title: `已访问集合（${visited.length} 个）`, intervals }];
  if (data.pos >= 0) {
    lanes.push({
      title: "环区间",
      intervals: [
        { start: data.pos, end: n, label: `环 ${data.pos}~${n - 1}，长 ${n - data.pos}`, state: "swap" }
      ]
    });
  } else {
    lanes.push({
      title: "无环：一路走到 null",
      intervals: [{ start: 0, end: n, label: `路径长 ${n}`, state: "idle" }]
    });
  }
  return {
    type: "interval-timeline",
    lanes,
    sweepLine: clampInt(o.current, 0, n),
    pointers: [{ name: "node", pos: clampInt(o.current, 0, n), color: "b" }],
    axisLabel: `节点下标 0~${n - 1}`
  };
}

/** 主场景：Floyd 判环 + 第二阶段找入口。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const pos = data.pos;
  const steps = [];
  const nextOf = (i) => nextIndexOf(i, n, pos);
  const label = (i) => (i === null || i === undefined ? "null" : `节点${i}(值${values[i]})`);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  let slow = 0;
  let fast = 0;
  let firstQuiz = true;
  let iterations = 0;
  let met = false;

  push({
    title: "初始化：slow 与 fast 都在头节点",
    description: `链表共 ${n} 个节点 [${values.join(", ")}]，${
      pos >= 0 ? `尾节点指回下标 ${pos}，环长为 ${n - pos}` : "没有环（pos=-1）"
    }；slow 与 fast 都从节点 0（值 ${values[0]}）出发，fast 每轮走 2 步。`,
    codeLines: { py: [7], js: [2, 3] },
    variables: [
      { name: "slow", value: label(slow), changed: true },
      { name: "fast", value: label(fast), changed: true },
      { name: "环长", value: pos >= 0 ? String(n - pos) : "无环", changed: true }
    ],
    visual: buildListVisual(data, { slow, fast }),
    invariant: "不变量：fast 每轮走 2 步、slow 走 1 步，两者速度差恒为 1。",
    annotation: "第一阶段：先判断有没有环"
  });

  while (fast !== null && nextOf(fast) !== null) {
    if (steps.length >= MAX_STEPS) break;
    iterations += 1;

    const slowBefore = slow;
    slow = nextOf(slow);
    push({
      title: `第 ${iterations} 轮：slow 前进到节点 ${slow}`,
      description: `slow 走 1 步：${label(slowBefore)} → ${label(slow)}；此时 fast 还在 ${label(fast)}，两者相距若干节点，速度差保证距离每轮缩小 1。`,
      codeLines: { py: [9], js: [5] },
      variables: [
        { name: "slow", value: label(slow), changed: true },
        { name: "fast", value: label(fast), changed: false },
        { name: "轮数", value: String(iterations), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "slow 每轮只走 1 步，永远不会跳过相遇点。"
    });

    const fastBefore = fast;
    fast = nextOf(fast);
    push({
      title: `fast 第 1 步：${fast === null ? "到达 null" : `到节点 ${fast}`}`,
      description: `fast 先走 1 步：${label(fastBefore)} → ${label(fast)}；fast 的总步数此刻是 ${2 * iterations - 1}，比 slow 多走了 ${iterations - 1} 步。`,
      codeLines: { py: [10], js: [6] },
      variables: [
        { name: "fast", value: label(fast), changed: true },
        { name: "fast 总步数", value: String(2 * iterations - 1), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "fast 在环内绕圈时不会越界，因为进入环后 next 永远非空。"
    });

    const fastMid = fast;
    fast = nextOf(fast);
    push({
      title: `fast 第 2 步：${fast === null ? "到达 null" : `到节点 ${fast}`}`,
      description: `fast 再走 1 步：${label(fastMid)} → ${label(fast)}；两轮下来 fast 共走 ${2 * iterations} 步，slow 共走 ${iterations} 步，步数差 ${iterations} 恰好是环内相遇所需的偏移。`,
      codeLines: { py: [10], js: [6] },
      variables: [
        { name: "fast", value: label(fast), changed: true },
        { name: "slow 步数", value: String(iterations), changed: false },
        { name: "fast 步数", value: String(2 * iterations), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "在环内，fast 每次靠近 slow 1 个节点，最多绕一圈必追上。"
    });

    if (slow === fast) {
      met = true;
      push({
        title: `相遇：slow 与 fast 都在节点 ${slow}`,
        description: `第 ${iterations} 轮后两者相等，都在 ${label(slow)}：slow 走了 ${iterations} 步、fast 走了 ${2 * iterations} 步。设头到入口为 x、入口到相遇点为 y、环长为 c，则 x = c - y，第二阶段会验证它。`,
        codeLines: { py: [11], js: [7] },
        variables: [
          { name: "相遇点", value: label(slow), changed: true },
          { name: "x = c - y", value: `${n - pos} - ${(slow - pos + (n - pos)) % (n - pos)} = ${(pos - slow + (n - pos)) % (n - pos)}`, changed: true }
        ],
        visual: buildListVisual(data, { slow, fast }),
        invariant: "相遇点不一定在入口，但它到入口的距离恰好等于头到入口的距离。",
        quizPrompt: {
          question: `slow 与 fast 在节点 ${slow} 相遇，接下来第二步应该做什么？`,
          options: ["让 p1 回头部、p2 留在相遇点，两者同速前进", "让 fast 继续走两格直到 null", "把相遇点直接当作入口返回"],
          answerIndex: 0,
          explanation: "相遇点一般不是入口；需要 p1 从头、p2 从相遇点同速走，第一次相等才是入口。"
        }
      });
      break;
    }

    push({
      title: `比较：slow=${slow}，fast=${fast}，未相遇`,
      description: `slow 在 ${label(slow)}，fast 在 ${label(fast)}，两者不相等；第 ${iterations} 轮结束，继续下一轮。`,
      codeLines: { py: [11], js: [7] },
      variables: [
        { name: "slow", value: label(slow), changed: false },
        { name: "fast", value: label(fast), changed: false },
        { name: "已比较轮数", value: String(iterations), changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "只要 fast 还能走两步，循环就继续。"
    });
  }

  if (!met) {
    push({
      title: "fast 无处可走：链表无环，返回 null",
      description: `fast 已经到达 ${label(fast)} 且它的 next 为 null，说明从节点 0 出发永远到不了重复节点；总共比较 ${iterations} 轮，slow 走了 ${iterations} 步，函数返回 null。`,
      codeLines: { py: [18], js: [16] },
      variables: [
        { name: "fast", value: label(fast), changed: true },
        { name: "slow", value: label(slow), changed: false },
        { name: "结果", value: "null", changed: true }
      ],
      visual: buildListVisual(data, { slow, fast }),
      invariant: "终止：fast 或 fast.next 为空，说明无环。",
      annotation: "无环时第一阶段就结束"
    });
    return steps;
  }

  let p1 = 0;
  let p2 = slow;
  let phaseSteps = 0;

  push({
    title: "第二阶段：p1 回头部，p2 留在相遇点",
    description: `p1 从节点 0（值 ${values[0]}）重新出发，p2 从相遇点 ${label(p2)} 出发；两者都每次走 1 步，头到入口的距离 x 与相遇点到入口的距离 c - y 相等，所以必在入口相遇。`,
    codeLines: { py: [12, 13], js: [8, 9] },
    variables: [
      { name: "p1", value: label(p1), changed: true },
      { name: "p2", value: label(p2), changed: true },
      { name: "阶段", value: "2", changed: true }
    ],
    visual: buildListVisual(data, { p1, p2 }),
    invariant: "不变量：p1 走过 x 步时，p2 恰好走过 c - y 步，两者同时到达入口。",
    annotation: "第二阶段：找入口"
  });

  while (p1 !== p2) {
    if (steps.length >= MAX_STEPS) break;
    const from1 = p1;
    const from2 = p2;
    p1 = nextOf(p1);
    p2 = nextOf(p2);
    phaseSteps += 1;
    push({
      title: `第二阶段第 ${phaseSteps} 步：p1=${p1}，p2=${p2}`,
      description: `p1：${label(from1)} → ${label(p1)}；p2：${label(from2)} → ${label(p2)}；两者同速，剩余距离同时减少 1，${p1 === p2 ? `第 ${phaseSteps} 步后相等。` : "继续前进。"}`,
      codeLines: { py: [15, 16], js: [11, 12] },
      variables: [
        { name: "p1", value: label(p1), changed: true },
        { name: "p2", value: label(p2), changed: true },
        { name: "第二阶段步数", value: String(phaseSteps), changed: true }
      ],
      visual: buildListVisual(data, { p1, p2 }),
      invariant: "p1 与 p2 到入口的剩余距离始终相等。"
    });
  }

  push({
    title: `找到入口：节点 ${p1}（值 ${values[p1]}）`,
    description: `p1 与 p2 在 ${label(p1)} 会合，这就是环的入口；头到入口 x=${p1}，入口到相遇点 y=${(slow - p1 + (n - pos)) % (n - pos)}，环长 c=${n - pos}，验证 x=${p1} = c - y = ${n - pos} - ${(slow - p1 + (n - pos)) % (n - pos)}。`,
    codeLines: { py: [17], js: [14] },
    variables: [
      { name: "入口", value: label(p1), changed: true },
      { name: "x", value: String(p1), changed: true },
      { name: "c - y", value: String(n - pos - ((slow - p1 + (n - pos)) % (n - pos))), changed: true }
    ],
    visual: buildListVisual(data, { entrance: p1, p1, p2 }),
    invariant: "终止：p1 === p2，返回入口节点。",
    annotation: "两指针在入口会合"
  });

  return steps;
}

/** 对照场景：哈希集合记录访问过的节点，第一个重复节点就是入口。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const pos = data.pos;
  const steps = [];
  const nextOf = (i) => nextIndexOf(i, n, pos);
  const label = (i) => (i === null || i === undefined ? "null" : `节点${i}(值${values[i]})`);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const seen = [];
  let node = 0;
  let firstQuiz = true;

  push({
    title: "初始化：空集合 + node 指向头节点",
    description: `链表共 ${n} 个节点，${pos >= 0 ? `尾节点指回下标 ${pos}` : "没有环"}；准备一个空集合，node 从节点 0（值 ${values[0]}）开始逐个访问。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "集合大小", value: "0", changed: true },
      { name: "node", value: label(node), changed: true }
    ],
    visual: buildTimelineVisual(data, { visited: seen, current: node }),
    invariant: "集合里保存的是从头部出发已经见过的全部节点。",
    annotation: "哈希集合：第一个重复节点就是入口"
  });

  while (node !== null) {
    if (steps.length >= MAX_STEPS) break;
    if (seen.indexOf(node) >= 0) {
      push({
        title: `节点 ${node} 已在集合中：它就是入口`,
        description: `再次遇到 ${label(node)}，它之前已经被访问过一次；在单链表里能第二次到达的节点只能是环入口，返回节点 ${node}（值 ${values[node]}）。`,
        codeLines: { py: [6], js: [6] },
        variables: [
          { name: "重复节点", value: label(node), changed: true },
          { name: "集合大小", value: String(seen.length), changed: false },
          { name: "结果", value: String(values[node]), changed: true }
        ],
        visual: buildTimelineVisual(data, { visited: seen, current: node }),
        invariant: "终止：第一个重复出现的节点就是入口。",
        annotation: "集合命中：返回入口"
      });
      return steps;
    }

    const frame = {
      title: `检查节点 ${node}：不在集合中`,
      description: `${label(node)} 没有在集合里出现过（当前集合有 ${seen.length} 个节点），说明它还是路径上的新节点；接着把它加入集合。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "node", value: label(node), changed: true },
        { name: "集合大小", value: String(seen.length), changed: false }
      ],
      visual: buildTimelineVisual(data, { visited: seen, current: node }),
      invariant: "未命中说明还没进入环，或者还在环的第一圈。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `检查节点 ${node} 时集合里没有它，下一步应该？`,
        options: ["把它加入集合，再沿 next 前进", "立刻返回 null", "把它从集合删除"],
        answerIndex: 0,
        explanation: "先记录访问过的节点；当某个节点第二次出现时，它就是入口。"
      };
    }
    push(frame);

    seen.push(node);
    push({
      title: `把节点 ${node} 加入集合（共 ${seen.length} 个）`,
      description: `集合变成 {${seen.map((i) => values[i]).join(", ")}}；node 沿 next 从 ${label(node)} 前进到 ${label(nextOf(node))}。`,
      codeLines: { py: [7, 8], js: [8, 9] },
      variables: [
        { name: "集合大小", value: String(seen.length), changed: true },
        { name: "下一个", value: label(nextOf(node)), changed: true }
      ],
      visual: buildTimelineVisual(data, { visited: seen, current: node }),
      invariant: "集合大小等于已访问的不同节点数。"
    });

    node = nextOf(node);
  }

  push({
    title: "node 变成 null：无环，返回 null",
    description: `一路访问了 ${seen.length} 个节点都没有重复，node 最终变成 null，说明链表无环，返回 null。`,
    codeLines: { py: [9], js: [11] },
    variables: [
      { name: "集合大小", value: String(seen.length), changed: false },
      { name: "结果", value: "null", changed: true }
    ],
    visual: buildTimelineVisual(data, { visited: seen, current: n }),
    invariant: "终止：node 为空，路径走完。"
  });

  return steps;
}

const TRACE_CODE_PY = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            p1 = head
            p2 = slow
            while p1 is not p2:
                p1 = p1.next
                p2 = p2.next
            return p1
    return None`;

const TRACE_CODE_JS = `function detectCycle(head) {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let p1 = head;
      let p2 = slow;
      while (p1 !== p2) {
        p1 = p1.next;
        p2 = p2.next;
      }
      return p1;
    }
  }
  return null;
}`;

const CONTRAST_CODE_PY = `def detect_cycle_set(head):
    seen = set()
    node = head
    while node:
        if node in seen:
            return node
        seen.add(node)
        node = node.next
    return None`;

const CONTRAST_CODE_JS = `function detectCycleSet(head) {
  const seen = new Set();
  let node = head;
  while (node) {
    if (seen.has(node)) {
      return node;
    }
    seen.add(node);
    node = node.next;
  }
  return null;
}`;

const PROBLEM_DATA = {
  id: "lc0142",
  number: 142,
  order: 26,
  title: "环形链表 II",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["找入环点", "相遇点等式", "两阶段", "快慢指针"],
  tags: ["链表", "双指针", "环检测"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0142",
  hrefHot: "problem.html?id=lc0142",
  dataFile: "hot100/data/lc0142.js",
  oneLiner: "快慢指针先相遇，再让两个指针同速走，必在环入口会合。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一条单链表的头节点 head，它可能带环：某个节点的 next 指回了前面的节点。请返回环的入口节点；如果链表无环，返回 null。</p><p>题目里的 pos 只是描述方式：尾节点的 next 指向下标为 pos 的节点，pos=-1 表示无环。真正要写的函数只拿到 head，不能读取 pos，所以必须靠指针自己判断。</p><p>要求最好用 O(1) 额外空间完成；哈希集合的 O(n) 写法可以作为对照理解。</p>",
    examples: [
      {
        input: "head = [3,2,0,-4], pos = 1",
        output: "返回下标 1 的节点（值 2）",
        explanation:
          "链表为 3→2→0→-4→2（尾节点 -4 指回值 2 的节点）。slow 与 fast 先在下标 3（值 -4）相遇，再让 p1 从头、p2 从相遇点同速走，第一步后都在下标 1，所以入口是值 2 的节点。"
      },
      {
        input: "head = [1,2], pos = -1",
        output: "null",
        explanation:
          "链表 1→2→null 没有环。fast 走到 null 之前只比较了 1 轮，循环结束返回 null；哈希集合写法则访问完 2 个节点后 node 变 null。"
      }
    ],
    constraints: [
      "节点数 0~10^4：规模足够大，O(n) 额外空间的哈希集合能过，但面试更希望 O(1) 空间，所以需要快慢指针。",
      "-10^5 <= Node.val <= 10^5：值可以重复，判断“同一个节点”必须比较引用而不是值，这一点直接决定算法正确性。",
      "pos 为 -1 或有效下标：pos=-1 表示无环；有环时尾节点指向 pos，环长为 n-pos。",
      "不允许修改链表：不能先断开环再数长度，Floyd 两阶段完全不动结构。",
      "空间要求 O(1)：只有 slow、fast、p1、p2 四个引用，满足要求。"
    ],
    terms: [
      "环入口：从头部走第一次进入环的那个节点。",
      "相遇点：slow 与 fast 第一次相等的节点，不一定是入口。",
      "x：头节点到入口的距离。",
      "y：入口到相遇点的距离。",
      "c：环长，等于节点数减去入口下标。"
    ]
  },

  hints: [
    "识别题型：题目问“环的入口”，并且只给头节点；看到“链表可能成环、要求 O(1) 空间、返回入口”，第一反应就是 Floyd 判环加第二阶段双指针。",
    "找不变量：设头到入口 x、入口到相遇点 y、环长 c。相遇时 slow 走了 x+y，fast 走了 x+y+k·c，而 fast 是 slow 的两倍，所以 x+y = k·c，即 x = c - y（k=1 时）。",
    "选数据结构：只需要两个指针；第一阶段 slow 走 1、fast 走 2 找相遇，第二阶段一个指针回头部、一个留在相遇点，同速前进直到相等。"
  ],

  analogyHtml:
    "<p>生活类比：操场有一条直道接一圈环形跑道。甲每单位时间跑 1 米，乙跑 2 米；乙迟早会从后面追上甲，追上地点不一定在跑道入口。神奇的是：此时让丙从直道起点出发、甲从追上点出发，两人都用 1 米每单位时间走，丙与甲会刚好在跑道入口碰面。</p><p>原因是甲从入口到追上点跑过的距离，加上追上点回到入口的剩余距离，正好是一整圈；直道长度等于“一整圈减去入口到追上点”，所以两边同步到达。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：哈希集合记录节点</div><div class=\"compare-body\"><ul><li>从头遍历，把节点放进集合；第一个重复出现的节点就是入口。</li><li>时间 O(n)，额外空间 O(n)，10^4 个节点要存 10^4 个引用。</li></ul><div class=\"compare-highlight\">冗余来源：为了记住“见过谁”，不得不保存整条路径；数据量大时空间代价明显。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：Floyd 两阶段</div><div class=\"compare-body\"><ul><li>第一阶段 slow 走 1、fast 走 2，相遇后进入第二阶段。</li><li>第二阶段 p1 回头部、p2 留相遇点，同速前进，首次相等即入口。</li></ul><div class=\"compare-highlight\">优化依据：x = c - y 保证两段距离相等，不需要保存任何节点，空间 O(1)。</div></div></div>",

  insightHtml:
    "<p>状态定义：slow 与 fast 都从 head 出发，fast 速度是 slow 的两倍。</p><p>相遇时的等式：slow 走了 x+y 步；fast 走了 x+y+k·c 步（k 为正整数，可能绕了 k 圈）。因为 fast = 2×slow，所以 x+y = k·c，即 x = k·c - y。取 k=1 就得到 x = c - y：头到入口的距离，等于相遇点继续走到入口的距离。</p><p>第二阶段把 p1 放在头部、p2 放在相遇点，两者都每次走 1 步：p1 走 x 步到入口，p2 走 c-y 步也到入口，而 x = c - y，所以同时到达。k 大于 1 时同理，只是 p2 多绕几圈。</p>",

  proofHtml:
    "<p>初始化：slow 与 fast 都在头节点，若链表有环，fast 一定先进入环。</p><p>保持（第一阶段）：在环内 fast 与 slow 的距离每轮缩小 1，距离取值 0~c-1，所以最多 c 轮必然相等；slow 从不越界，fast 只在无环时才可能变成 null。</p><p>终止（第二阶段）：p1 与 p2 到入口的剩余距离都等于 x 与 c - y，而两者相等，所以同速前进必定同时到达入口，循环返回入口节点；若第一阶段 fast 先到 null，则说明无环，返回 null。</p>",

  walkthroughHtml:
    "<ol><li>初始：链表 1→2→3→4→5，尾节点 5 指回下标 1（值 2），入口是下标 1，环长 c=4；slow=fast=0。</li><li>第 1 轮：slow 走 1 步到下标 1；fast 走 2 步到下标 2。</li><li>第 2 轮：slow 到下标 2；fast 从 2 走两步（3、4）到下标 4。</li><li>第 3 轮：slow 到下标 3；fast 从 4 走两步（尾节点回到 1、再到 2）到下标 2。</li><li>第 4 轮：slow 到下标 4；fast 从 2 走两步（3、4）到下标 4，两者相遇，相遇点下标 4。</li><li>第二阶段：p1 回到下标 0，p2 留在下标 4。</li><li>第 1 步：p1 到下标 1，p2 从 4 沿尾节点回到下标 1，两者相等。</li><li>返回下标 1 的节点：x=1，y=3，c=4，验证 x = c - y = 4 - 3 = 1。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(1)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "第一阶段 slow 最多走 n 步、fast 最多 2n 步；第二阶段最多再走环长 c ≤ n 步。总步数不超过 4n，所以时间 O(n)。空间只有 slow、fast、p1、p2 四个引用，与节点数无关；哈希集合写法时间是 O(n)，但额外空间 O(n)。",
    prerequisites: ["单链表只有 next 指针", "允许用引用相等判断同一节点", "不修改链表结构"],
    signals: ["环入口", "O(1) 空间", "相遇点等式", "两阶段指针"]
  },

  figures: [
    {
      id: "fig-floyd",
      title: "Floyd 两阶段：先相遇，再找入口",
      instruction:
        "点击 slow、fast、相遇点、环弧与等式热点；切换“相遇快照 / 距离等式”视角，拖动滑杆对比相遇点与入口。",
      caption: "相遇点不是入口；x = c - y 才是第二阶段能会合的原因。",
      svgModes: [
        {
          id: "mode-meet",
          label: "快照：slow 与 fast 在节点 5 相遇",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="环形链表相遇快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">1→2→3→4→5→2：环从下标 1 开始，环长 4</text>
  <rect x="60" y="96" width="76" height="40" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="98" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  <rect x="166" y="96" width="76" height="40" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="204" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  <rect x="272" y="96" width="76" height="40" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="310" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">3</text>
  <rect x="378" y="96" width="76" height="40" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="416" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  <rect x="484" y="96" width="76" height="40" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="522" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  <text x="98" y="86" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 0</text>
  <text x="204" y="86" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 1</text>
  <text x="310" y="86" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 2</text>
  <text x="416" y="86" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 3</text>
  <text x="522" y="86" text-anchor="middle" font-size="11" fill="var(--text-secondary)">下标 4</text>
  <g data-hotspot="hs-cycle-arc" tabindex="0">
    <path d="M 522 136 Q 310 248 98 136" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="310" y="246" text-anchor="middle" font-size="12" fill="var(--accent)">尾节点（值 5）的 next 指回下标 1（值 2）</text>
  </g>
  <g data-hotspot="hs-slow" tabindex="0">
    <polygon points="510,180 530,180 520,196" fill="var(--algo-ptr-a)"/>
    <text x="520" y="214" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow 在此（走了 4 步）</text>
  </g>
  <g data-hotspot="hs-fast" tabindex="0">
    <polygon points="546,180 566,180 556,196" fill="var(--algo-ptr-b)"/>
    <text x="556" y="232" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">fast 也在此（走了 8 步）</text>
  </g>
  <g data-hotspot="hs-meet" tabindex="0">
    <circle cx="522" cy="116" r="48" fill="none" stroke="var(--algo-error-border)" stroke-width="2.5"/>
    <text x="640" y="120" font-size="12" fill="var(--algo-error-border)">相遇点：下标 4</text>
  </g>
  <g data-hotspot="hs-equation" tabindex="0">
    <rect x="120" y="286" width="520" height="36" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="309" text-anchor="middle" font-size="13" fill="var(--text-primary)">x = c - y：头→入口 1 = 环长 4 - 入口→相遇 3</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-cycle-arc",
              title: "环弧",
              detail:
                "尾节点（下标 4，值 5）的 next 指回下标 1（值 2），于是形成 2→3→4→5→2 的环，环上恰好 4 个节点；环长 c = 5 - 1 = 4，从头部第一次踏入环的位置就是入口下标 1。"
            },
            {
              id: "hs-slow",
              title: "slow：每轮 1 步",
              detail:
                "slow 从下标 0 出发，每轮只走 1 步，4 轮后到达下标 4；它一旦进入环就再也出不去，所以相遇必然发生在环内，而且 slow 最多绕一圈就会被追上。"
            },
            {
              id: "hs-fast",
              title: "fast：每轮 2 步",
              detail:
                "fast 同时走了 8 步，正好是 slow 的两倍；它先在环里转了一整圈，然后在下标 4 从后面追上 slow，两者步数差 4 恰好等于环长。"
            },
            {
              id: "hs-meet",
              title: "相遇点不等于入口",
              detail:
                "两者在下标 4 相等，但真正的入口在下标 1；相遇点只是环内某处，它到入口的距离恰好等于头到入口的距离，必须靠第二阶段同速前进才能定位入口。"
            },
            {
              id: "hs-equation",
              title: "x = c - y",
              detail:
                "慢指针走的路程是头到入口加入口到相遇点，共四步；快指针走了八步，正好是两倍，也就是多绕了整整一圈。把两倍关系写成等式再消去相同部分，就得到头到入口等于相遇点回到入口，所以第二阶段只走一步。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "相遇时",
              afterLabel: "第二阶段后",
              sliderLabel: "拖动滑杆对比相遇点与找到入口后的指针位置",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"相遇时\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">slow = fast = 下标 4（相遇点）</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">还不知道入口在哪里</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"找到入口\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">p1 = p2 = 下标 1（入口）</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">x = c - y 让两者同时到达</text></svg>"
            }
          ]
        },
        {
          id: "mode-equation",
          label: "距离等式：x、y、c 如何拼成两段",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="距离等式">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">把路径拆成 x、y、c 三段</text>
  <g data-hotspot="hs-x" tabindex="0">
    <rect x="60" y="80" width="160" height="36" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="140" y="103" text-anchor="middle" font-size="13" fill="var(--text-primary)">x = 1（头→入口）</text>
  </g>
  <g data-hotspot="hs-y" tabindex="0">
    <rect x="240" y="80" width="160" height="36" rx="7" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="320" y="103" text-anchor="middle" font-size="13" fill="var(--text-primary)">y = 3（入口→相遇）</text>
  </g>
  <g data-hotspot="hs-c" tabindex="0">
    <rect x="420" y="80" width="160" height="36" rx="7" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="500" y="103" text-anchor="middle" font-size="13" fill="var(--text-primary)">c = 4（环长）</text>
  </g>
  <g data-hotspot="hs-formula" tabindex="0">
    <rect x="60" y="150" width="520" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="320" y="178" text-anchor="middle" font-size="14" fill="var(--text-primary)">2(x + y) = x + y + c  ⇒  x = c - y = 1</text>
  </g>
  <g data-hotspot="hs-phase2" tabindex="0">
    <rect x="60" y="220" width="520" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="320" y="248" text-anchor="middle" font-size="13" fill="var(--text-primary)">第二阶段：p1 走 x=1 步，p2 走 c-y=1 步，同时到入口</text>
  </g>
  <g data-hotspot="hs-extra" tabindex="0">
    <rect x="60" y="288" width="640" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="310" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若 fast 多绕 k 圈：x = k·c - y，p2 多走几圈仍会在入口会合</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-x",
              title: "x = 1",
              detail:
                "头节点到入口的距离是 1，本例从头下标 0 走到入口下标 1；x 只与入口位置有关，与相遇点在哪无关，因此第二阶段 p1 只需要走 x 步。"
            },
            {
              id: "hs-y",
              title: "y = 3",
              detail:
                "入口到相遇点的距离是三：下标一、二、三、四依次走过去；慢指针在环内走的正是这三步，而快指针在同一段时间里走了它的两倍六步，所以快指针多绕的一圈刚好被这段距离抵消。"
            },
            {
              id: "hs-c",
              title: "c = 4",
              detail:
                "环长 4，由节点数 5 减去入口下标 1 得到；相遇时 fast 比 slow 多走的步数一定是环长的整数倍，本例正好多走一圈。"
            },
            {
              id: "hs-formula",
              title: "等式推导",
              detail:
                "慢指针走头到入口加入口到相遇点；快指针走它的两倍，同时它比慢指针多绕了整圈。把两倍关系写成等式，两边消去相同的部分，就得到头到入口等于环长减入口到相遇点。"
            },
            {
              id: "hs-phase2",
              title: "第二阶段的正确性",
              detail:
                "p1 从头走 x 步到入口；p2 从相遇点走 c-y 步也到入口；两者同速且 x = c-y，所以必然同时抵达，第一次相等就是答案，这就是第二阶段一定收敛的原因。"
            },
            {
              id: "hs-extra",
              title: "k 圈的情形",
              detail:
                "如果 fast 在相遇前多绕了 k 圈，等式变成 x = k·c - y；p2 从相遇点走 k·c-y 步仍然到达入口，所以结论对任意圈数都成立，因此任意圈数都不影响答案。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "相遇点",
        afterLabel: "入口",
        sliderLabel: "拖动滑杆查看相遇点与入口的关系",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"相遇点\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">相遇点：slow 与 fast 相等</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"入口\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">入口：p1 与 p2 相等</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "slow", label: "慢指针" },
        { name: "fast", label: "快指针" }
      ],
      frameLinks: {
        "hs-meet": { sceneId: "scene-trace-floyd", frame: 17 },
        "hs-phase2": { sceneId: "scene-trace-floyd", frame: 19 }
      }
    },
    {
      id: "fig-set-compare",
      title: "哈希集合对照：第一个重复节点就是入口",
      instruction:
        "点击集合、重复节点、入口与复杂度热点；切换“集合快照 / 两种解法对比”视角，观察集合命中的一瞬间。",
      caption: "集合写法直观但占 O(n) 空间；Floyd 用两个指针就完成了同样的事。",
      svgModes: [
        {
          id: "mode-set",
          label: "集合快照：访问到下标 4 后命中下标 1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希集合快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">集合 = {下标 0, 1, 2, 3, 4}，下一个节点是下标 1</text>
  <g data-hotspot="hs-set" tabindex="0">
    <rect x="60" y="90" width="640" height="60" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="126" text-anchor="middle" font-size="14" fill="var(--text-primary)">{ 0:1, 1:2, 2:3, 3:4, 4:5 }</text>
  </g>
  <g data-hotspot="hs-repeat" tabindex="0">
    <path d="M 520 160 Q 380 220 220 160" fill="none" stroke="var(--algo-error-border)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="370" y="238" text-anchor="middle" font-size="12" fill="var(--algo-error-border)">尾节点 5 的 next 又指向下标 1，命中集合</text>
  </g>
  <g data-hotspot="hs-entrance" tabindex="0">
    <rect x="150" y="270" width="220" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="260" y="295" text-anchor="middle" font-size="13" fill="var(--text-primary)">入口 = 下标 1（值 2）</text>
  </g>
  <g data-hotspot="hs-space" tabindex="0">
    <rect x="400" y="270" width="200" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="500" y="295" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(n)</text>
  </g>
  <g data-hotspot="hs-time" tabindex="0">
    <rect x="60" y="178" width="240" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="180" y="201" text-anchor="middle" font-size="12" fill="var(--text-primary)">时间 O(n)，只走一遍</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-set",
              title: "集合内容",
              detail:
                "集合里存的是节点引用而不是值：{下标0, 下标1, 下标2, 下标3, 下标4}；即使节点值重复，引用也能区分它们，所以判断是否见过必须用引用。"
            },
            {
              id: "hs-repeat",
              title: "命中重复节点",
              detail:
                "从下标 4 沿 next 又回到下标 1，而下标 1 已经在集合中；这是遍历中第一次重复出现的节点，因此它就是环入口。"
            },
            {
              id: "hs-entrance",
              title: "入口",
              detail:
                "第一个重复节点就是环入口：在它之前都是每条路径只能经过一次的前缀，从它开始才会无限循环。"
            },
            {
              id: "hs-space",
              title: "空间代价",
              detail:
                "最坏要保存全部 n 个节点的引用，额外空间是 O(n)；10^4 个节点时仍然可观，这正是 Floyd 只用几个指针的优势所在。"
            },
            {
              id: "hs-time",
              title: "时间代价",
              detail:
                "每个节点最多访问一次，集合插入与查询平均 O(1)，总时间是 O(n)；Floyd 同样是 O(n)，但常数更小而且完全不占额外空间。"
            }
          ]
        },
        {
          id: "mode-compare",
          label: "两种解法对比表",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两种解法对比">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">哈希集合 vs Floyd</text>
  <g data-hotspot="hs-row-time" tabindex="0">
    <rect x="60" y="74" width="640" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间：两者都是 O(n)</text>
  </g>
  <g data-hotspot="hs-row-space" tabindex="0">
    <rect x="60" y="128" width="640" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间：集合 O(n) vs Floyd O(1)</text>
  </g>
  <g data-hotspot="hs-row-modify" tabindex="0">
    <rect x="60" y="182" width="640" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">修改链表：都不修改，只移动指针</text>
  </g>
  <g data-hotspot="hs-row-best" tabindex="0">
    <rect x="60" y="236" width="640" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">面试推荐：先讲集合思路，再优化成 Floyd</text>
  </g>
  <g data-hotspot="hs-row-quiz" tabindex="0">
    <rect x="60" y="290" width="640" height="34" rx="8" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="380" y="312" text-anchor="middle" font-size="12" fill="var(--text-secondary)">追问：如何求环长？相遇后继续走一圈计数即可</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-row-time",
              title: "时间相同",
              detail:
                "集合写法每个节点一次查询加一次插入；Floyd 第一阶段最多 2n 步、第二阶段最多 n 步，两者总时间都是 O(n)，没有本质差别。"
            },
            {
              id: "hs-row-space",
              title: "空间差异",
              detail:
                "集合最坏需要 O(n) 个引用；Floyd 只有 slow、fast、p1、p2 四个指针变量，额外空间 O(1)，这是面试官最想听到的差异，这一点最值得强调。"
            },
            {
              id: "hs-row-modify",
              title: "都不改结构",
              detail:
                "两种写法都只移动指针、不修改 next；先断环再数长度的做法虽然也能找入口，但会破坏链表结构，必须记得恢复。"
            },
            {
              id: "hs-row-best",
              title: "推荐顺序",
              detail:
                "先给出集合的直观解说明思路，再写出 Floyd 并推导 x = c - y，最后补充复杂度与空间对比，层次最清晰，面试时按这个顺序讲最稳。"
            },
            {
              id: "hs-row-quiz",
              title: "延伸追问",
              detail:
                "求环长：相遇后让一个指针继续走并计数，回到相遇点时的步数就是环长 c；也可以用节点总数减去入口下标来验证。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "visited", label: "已访问节点" },
        { name: "cycle", label: "环" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-floyd",
      title: "Floyd 两阶段：快慢相遇后找入口",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：slow 每轮 1 步、fast 每轮 2 步，先判断有没有环；相遇后 p1 回头部、p2 留相遇点，同速前进找到入口。每一帧显示两个指针的位置、步数与当前等式，并同步高亮 Python 与 JS 代码。",
      presets: [
        {
          label: "常规：1,2,3,4,5; pos=1",
          value: "1,2,3,4,5; pos=1",
          explanation: "5 个节点、入口下标 1、环长 4；第 4 轮在下标 4 相遇，第二阶段 1 步后找到入口。"
        },
        {
          label: "边界：1~8; pos=-1",
          value: "1,2,3,4,5,6,7,8; pos=-1",
          explanation: "无环：fast 先到 null，第一阶段直接返回 null。"
        },
        {
          label: "反直觉：5,5,5,5,5; pos=2",
          value: "5,5,5,5,5; pos=2",
          explanation: "值全部相同，但入口由引用决定；入口下标 2，环长 3。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，再写 pos=环入口下标（-1 表示无环），例如：1,2,3,4,5; pos=1",
        placeholder: "例如: 1,2,3,4,5; pos=1",
        example: "1,2,3,4,5; pos=1",
        limits: `1~${MAX_NODES} 个 32 位整数；pos 取 -1 或有效下标；空串、非整数、越界 pos、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "7": "slow 与 fast 同时从头节点出发。",
          "8": "fast 和 fast.next 都存在才继续。",
          "9": "slow 每轮走 1 步。",
          "10": "fast 每轮走 2 步。",
          "11": "相等即相遇，进入第二阶段。",
          "12": "p1 回到头节点。",
          "13": "p2 留在相遇点。",
          "15": "两个指针同速前进。",
          "16": "同时走一步。",
          "17": "相等时就是入口。",
          "18": "fast 走到尽头说明无环。"
        },
        js: {
          "2": "slow 从头开始。",
          "3": "fast 从头开始。",
          "4": "保证 fast 能走两步。",
          "5": "slow 走一步。",
          "6": "fast 走两步。",
          "7": "相遇判断。",
          "8": "p1 回头部。",
          "9": "p2 留相遇点。",
          "10": "第二阶段循环。",
          "11": "p1 走一步。",
          "12": "p2 走一步。",
          "14": "返回入口。",
          "16": "无环返回 null。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：第一阶段 fast 速度是 slow 的两倍；第二阶段 p1 与 p2 到入口的剩余距离相等（x = c - y）。",
      quizPromptCount: 1,
      ariaLabel: "环形链表 Floyd 动画舞台：快慢指针在环内相遇，随后双指针在入口会合，节点与指针同步高亮。"
    },
    {
      id: "scene-contrast-set",
      title: "对照：哈希集合记录访问路径",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景演示 O(n) 空间的集合写法：每访问一个节点就加入集合，第一个重复出现的节点就是入口。区间时间轴把已访问下标画成区间条，并与环区间对照，帮助理解“重复即入口”。",
      presets: [
        {
          label: "常规：1,2,3,4,5; pos=1",
          value: "1,2,3,4,5; pos=1",
          explanation: "访问下标 0~4 后，next 又回到下标 1，命中集合。"
        },
        {
          label: "边界：1~8; pos=-1",
          value: "1,2,3,4,5,6,7,8; pos=-1",
          explanation: "无环：访问 8 个节点后 node 变成 null。"
        },
        {
          label: "反直觉：5,5,5,5,5; pos=2",
          value: "5,5,5,5,5; pos=2",
          explanation: "值全相同，但集合按引用记录，仍然在下标 2 命中。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，再写 pos=环入口下标（-1 表示无环），例如：1,2,3; pos=0",
        placeholder: "例如: 1,2,3; pos=0",
        example: "1,2,3; pos=0",
        limits: `1~${MAX_NODES} 个 32 位整数；pos 取 -1 或有效下标；空串、非整数、越界 pos、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "准备空集合。",
          "3": "node 从头节点开始。",
          "5": "检查是否已经访问过。",
          "6": "重复即入口，直接返回。",
          "7": "第一次访问，加入集合。",
          "8": "沿 next 前进。",
          "9": "走完说明无环。"
        },
        js: {
          "2": "空集合。",
          "3": "从头开始。",
          "5": "集合查询。",
          "6": "命中即返回入口。",
          "8": "插入集合。",
          "9": "前进一个节点。",
          "11": "无环返回 null。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：集合保存从头出发已访问过的全部不同节点；第一个命中集合的节点就是环入口。",
      quizPromptCount: 1,
      ariaLabel: "哈希集合对照动画舞台：区间时间轴显示已访问下标与环区间，节点重复时命中入口。"
    }
  ],

  pitfalls: [
    {
      title: "把相遇点当成入口",
      badHtml: "<p>错误做法：slow 与 fast 相等时直接返回 slow。</p>",
      goodHtml: "<p>正确做法：相遇后进入第二阶段，p1 回头部、p2 留相遇点，同速走到相等。</p>",
      badCode: "if slow is fast:\n    return slow",
      goodCode: "if slow is fast:\n    p1, p2 = head, slow\n    while p1 is not p2:\n        p1, p2 = p1.next, p2.next\n    return p1",
      why: "相遇点只说明两个指针速度差绕了一圈，它一般不是入口；x = c - y 才给出入口位置。"
    },
    {
      title: "用值比较代替引用比较",
      badHtml: "<p>错误做法：用 node.val == other.val 判断同一节点。</p>",
      goodHtml: "<p>正确做法：用 node is other / node === other 比较引用。</p>",
      badCode: "if slow.val == fast.val:\n    return slow",
      goodCode: "if slow is fast:\n    ...",
      why: "链表里值可以重复（本例 5,5,5,5,5），值相等不代表同一个节点，会把入口判错。"
    },
    {
      title: "忘记检查 fast.next",
      badHtml: "<p>错误做法：while fast: 里直接 fast = fast.next.next。</p>",
      goodHtml: "<p>正确做法：while fast and fast.next: 才走两步。</p>",
      badCode: "while fast:\n    fast = fast.next.next",
      goodCode: "while fast and fast.next:\n    fast = fast.next.next",
      why: "无环链表长度为偶数时 fast 可能落在最后一个节点，再取 next.next 会访问空指针。"
    }
  ],

  interview: [
    {
      question: "为什么 x = c - y？请给出推导。",
      answer:
        "相遇时 slow 走了 x+y；fast 走了 x+y+k·c，且 fast 是 slow 的两倍：2(x+y) = x+y+k·c，化简得 x+y = k·c，即 x = k·c - y。取 k=1 就是 x = c-y：头到入口的距离等于相遇点回到入口的距离。",
      followUp: "如果 fast 走了不止一圈，第二阶段还成立吗？"
    },
    {
      question: "如何求环的长度？",
      answer:
        "两种方法：其一，相遇后让一个指针继续走并计数，再次回到相遇点时的步数就是环长；其二，先找到入口，再从入口走一圈数节点。也可以利用 n - 入口下标直接得到（但函数本身拿不到 n）。",
      followUp: "能否在 O(1) 空间里同时求入口与环长？"
    },
    {
      question: "哈希集合与 Floyd 如何取舍？",
      answer:
        "集合写法代码短、直观，适合先讲思路；但额外空间 O(n)。Floyd 时间同为 O(n)、空间 O(1)，是面试的标准答案。实际工程里若链表很短，集合更易读；若内存敏感或数据量大，用 Floyd。",
      followUp: "如果链表可能被并发修改，Floyd 会有什么风险？"
    }
  ],

  quiz: [
    {
      question: "相遇后第二阶段，两个指针应该从哪里出发？",
      options: ["p1 从头节点，p2 从相遇点", "两个都从相遇点", "两个都从头节点"],
      answerIndex: 0,
      explanation: "x = c - y 要求一段走头到入口、另一段走相遇点到入口，所以 p1 回头部、p2 留守。"
    },
    {
      question: "fast 每轮走 2 步、slow 走 1 步，若链表有环，为什么一定会相遇？",
      options: ["fast 在环内每轮把与 slow 的距离缩小 1，距离最终变为 0", "因为 fast 会先到 null", "因为环一定是 2 的倍数"],
      answerIndex: 0,
      explanation: "在环内两者距离取值 0~c-1，每轮缩小 1，最多 c 轮就相等。"
    },
    {
      question: "无环时第一阶段的循环会因为什么结束？",
      options: ["fast 或 fast.next 变成 null", "slow 变成 null", "fast 追上 slow"],
      answerIndex: 0,
      explanation: "无环时 fast 先到尽头，循环条件 fast and fast.next 不再满足。"
    },
    {
      question: "为什么不能用节点值判断入口？",
      options: ["值可以重复，必须比较节点引用", "值一定是负数", "链表不能存储整数"],
      answerIndex: 0,
      explanation: "例如 5,5,5,5,5，所有值相同，只有引用能区分不同节点。"
    }
  ],

  relatedProblems: [
    { id: "lc0141", reason: "环形链表 I 只判断有没有环，本题在此基础上找入口，是同一套 Floyd 的第二阶段。" },
    { id: "lc0287", reason: "寻找重复数把数组下标当 next，本质也是找隐式链表的环入口，可以互相迁移。" },
    { id: "lc0160", reason: "相交链表同样用“两段路径等长”的双指针论证，思路相通。" }
  ],
  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
