/* ==========================================================================
   hot100/data/lc0160.js — LeetCode 160：相交链表（简单，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_NODES = 12;

function clampInt(value, lo, hi) {
  const num = Number(value);
  if (!Number.isFinite(num)) return lo;
  return Math.min(hi, Math.max(lo, Math.trunc(num)));
}

function parseNumberList(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!/^\[[\s\S]*\]$/.test(trimmed)) return null;
  try {
    const arr = JSON.parse(trimmed);
    return Array.isArray(arr) ? arr : null;
  } catch (error) {
    return null;
  }
}

/** 解析 "a=[4,1,8,4,5]; b=[5,6,1,8,4,5]; skipA=2; skipB=3"；skip 为 -1 表示不相交。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入两条链表与交点位置，例如：a=[4,1,8,4,5]; b=[5,6,1,8,4,5]; skipA=2; skipB=3" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写 a=[...]; b=[...]; skipA=数字; skipB=数字。" };
    }
    if (text.length > 600) {
      return { ok: false, error: `输入过长，每条链表最多 ${MAX_NODES} 个节点。` };
    }
    const normalized = text
      .replace(/；/g, ";")
      .replace(/，/g, ",")
      .replace(/：/g, ":")
      .replace(/\s+/g, " ");
    let a = null;
    let b = null;
    let skipA = null;
    let skipB = null;
    for (const part of normalized.split(";")) {
      const piece = part.trim();
      if (piece === "") continue;
      const eq = piece.indexOf("=");
      if (eq < 0) {
        return { ok: false, error: `片段“${piece}”缺少等号，请写成 a=[...]; b=[...]; skipA=0; skipB=0。` };
      }
      const key = piece.slice(0, eq).trim().toLowerCase();
      const valText = piece.slice(eq + 1).trim();
      if (key === "a" || key === "b") {
        const arr = parseNumberList(valText);
        if (!arr) {
          return { ok: false, error: `${key} 不是合法数组，请写成 [4,1,8] 的形式。` };
        }
        if (arr.length > MAX_NODES) {
          return { ok: false, error: `${key} 有 ${arr.length} 个节点，超过动画上限 ${MAX_NODES}。` };
        }
        for (const v of arr) {
          if (!Number.isInteger(v)) return { ok: false, error: `${key} 中出现非整数 ${JSON.stringify(v)}。` };
          if (v < MIN_VALUE || v > MAX_VALUE) return { ok: false, error: `${key} 中的 ${v} 超出 32 位整数范围。` };
        }
        if (key === "a") a = arr;
        else b = arr;
      } else if (key === "skipa" || key === "skipb") {
        if (!/^-?\d+$/.test(valText)) {
          return { ok: false, error: `${key}“${valText}”不是整数，-1 表示不相交。` };
        }
        if (key === "skipa") skipA = Number(valText);
        else skipB = Number(valText);
      } else {
        return { ok: false, error: `未知字段“${key}”，只支持 a、b、skipA、skipB。` };
      }
    }
    if (a === null || b === null) return { ok: false, error: "必须同时提供 a=[...] 与 b=[...]。" };
    if (skipA === null || skipB === null) return { ok: false, error: "必须同时提供 skipA 与 skipB，不相交请写 -1。" };
    if (skipA < -1 || skipA > a.length) return { ok: false, error: `skipA=${skipA} 越界，应在 -1~${a.length}。` };
    if (skipB < -1 || skipB > b.length) return { ok: false, error: `skipB=${skipB} 越界，应在 -1~${b.length}。` };
    if ((skipA === -1) !== (skipB === -1)) {
      return { ok: false, error: "skipA 与 skipB 必须同为 -1（不相交）或同为非负数（相交）。" };
    }
    if (skipA >= 0) {
      if (skipA === a.length || skipB === b.length) {
        return { ok: false, error: "交点下标必须小于链表长度。" };
      }
      if (a.length - skipA !== b.length - skipB) {
        return { ok: false, error: `交点之后应该是同一条尾巴：a 剩 ${a.length - skipA} 个，b 剩 ${b.length - skipB} 个。` };
      }
      for (let k = 0; k < a.length - skipA; k += 1) {
        if (a[skipA + k] !== b[skipB + k]) {
          return { ok: false, error: `交点后的第 ${k} 个节点不一致：a 是 ${a[skipA + k]}，b 是 ${b[skipB + k]}。` };
        }
      }
    }
    return { ok: true, data: { a, b, skipA, skipB } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按 a=[...]; b=[...]; skipA=0; skipB=0 书写。" };
  }
}

/** 节点身份：共享尾巴用 shared 编号表示，唯一前缀用 unique 编号表示。 */
function nodeInfo(data, pointer) {
  if (!pointer) return null;
  const arr = pointer.list === "a" ? data.a : data.b;
  if (pointer.index < 0 || pointer.index >= arr.length) return null;
  const skip = pointer.list === "a" ? data.skipA : data.skipB;
  const shared = skip >= 0 && pointer.index >= skip ? pointer.index - skip : null;
  return {
    list: pointer.list,
    index: pointer.index,
    value: arr[pointer.index],
    shared,
    id: shared === null ? `${pointer.list}${pointer.index}` : `s${shared}`
  };
}

function sameNode(data, pa, pb) {
  const A = nodeInfo(data, pa);
  const B = nodeInfo(data, pb);
  if (A === null && B === null) return true;
  if (A === null || B === null) return false;
  if (A.shared !== null && B.shared !== null) return A.shared === B.shared;
  if (A.shared === null && B.shared === null) return A.list === B.list && A.index === B.index;
  return false;
}

function advancePointer(data, pointer) {
  if (!pointer) {
    const other = data.a.length > 0 ? { list: "a", index: 0 } : data.b.length > 0 ? { list: "b", index: 0 } : null;
    return other;
  }
  const arr = pointer.list === "a" ? data.a : data.b;
  if (pointer.index + 1 < arr.length) return { list: pointer.list, index: pointer.index + 1 };
  return null;
}

/** linked-list 载荷：两行链表 + pa/pb 指针 + 共享尾巴高亮。 */
function buildListVisual(data, opts) {
  const o = opts || {};
  const nodes = [];
  data.a.forEach((v, i) => {
    nodes.push({
      id: `a${i}`,
      value: v,
      nextId: i + 1 < data.a.length ? `a${i + 1}` : null,
      state: data.skipA >= 0 && i >= data.skipA ? "done" : "idle",
      row: 0
    });
  });
  data.b.forEach((v, i) => {
    nodes.push({
      id: `b${i}`,
      value: v,
      nextId: i + 1 < data.b.length ? `b${i + 1}` : null,
      state: data.skipB >= 0 && i >= data.skipB ? "done" : "idle",
      row: 1
    });
  });
  const pa = nodeInfo(data, o.pa);
  const pb = nodeInfo(data, o.pb);
  if (pa) {
    const target = nodes.find((n) => n.id === (pa.shared === null ? pa.id : `${pa.list}${pa.index}`));
    if (target) target.state = "active";
  }
  if (pb) {
    const target = nodes.find((n) => n.id === (pb.shared === null ? pb.id : `${pb.list}${pb.index}`));
    if (target) target.state = "swap";
  }
  const pointers = [
    { name: "pa", nodeId: pa ? `${pa.list}${pa.index}` : null, color: "a", row: pa ? (pa.list === "b" ? 1 : 0) : 0 },
    { name: "pb", nodeId: pb ? `${pb.list}${pb.index}` : null, color: "b", row: pb ? (pb.list === "a" ? 0 : 1) : 1 }
  ];
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** interval-timeline 载荷：两条“总路程”以及当前已走距离。 */
function buildPathVisual(data, opts) {
  const o = opts || {};
  const lenA = data.a.length;
  const lenB = data.b.length;
  const hasCross = data.skipA >= 0;
  const secondA = hasCross ? data.skipB : lenB;
  const secondB = hasCross ? data.skipA : lenA;
  const totalA = lenA + secondA;
  const totalB = lenB + secondB;
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "pa 的路线：A + B",
        intervals: [
          { start: 0, end: lenA, label: `A ${lenA}`, state: "active" },
          { start: lenA, end: totalA, label: hasCross ? `B 前缀 ${secondA}` : `B ${secondB}`, state: "done" }
        ]
      },
      {
        title: "pb 的路线：B + A",
        intervals: [
          { start: 0, end: lenB, label: `B ${lenB}`, state: "swap" },
          { start: lenB, end: totalB, label: hasCross ? `A 前缀 ${secondB}` : `A ${secondB}`, state: "done" }
        ]
      }
    ],
    sweepLine: clampInt(o.sweep, 0, Math.max(totalA, totalB)),
    pointers: [
      { name: "pa", pos: clampInt(o.distA, 0, totalA), color: "a" },
      { name: "pb", pos: clampInt(o.distB, 0, totalB), color: "b" }
    ],
    axisLabel: `总路程 ${totalA}`
  };
}

/** 主场景：pa/pb 各自走完自己再换轨，路径等长所以会在交点相遇。 */
function traceGenerateSteps(data) {
  const steps = [];
  let pa = data.a.length > 0 ? { list: "a", index: 0 } : null;
  let pb = data.b.length > 0 ? { list: "b", index: 0 } : null;
  let moves = 0;
  let switches = 0;
  let firstQuiz = true;
  const maxIterations = data.a.length + data.b.length + 2;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const describe = (pointer) => {
    if (!pointer) return "null";
    const info = nodeInfo(data, pointer);
    return `${pointer.list === "a" ? "A" : "B"} 链表的第 ${pointer.index} 个节点（值 ${info.value}）`;
  };

  push({
    title: "初始化：pa 指向 A 头，pb 指向 B 头",
    description: `A 有 ${data.a.length} 个节点 [${data.a.join(", ")}]，B 有 ${data.b.length} 个节点 [${data.b.join(", ")}]；${
      data.skipA >= 0
        ? `它们从 A 的下标 ${data.skipA} 与 B 的下标 ${data.skipB} 开始共享长度为 ${data.a.length - data.skipA} 的尾巴。`
        : "两条链表没有公共节点，最终两个指针会同时变成 null。"
    }`,
    codeLines: { py: [7], js: [9, 10] },
    variables: [
      { name: "pa", value: describe(pa), changed: true },
      { name: "pb", value: describe(pb), changed: true },
      { name: "moves", value: "0", changed: true }
    ],
    visual: buildListVisual(data, { pa, pb }),
    invariant: "不变量：pa 与 pb 各自走完“自己 + 对方”后总路程相同，所以要么在交点相遇，要么同时为 null。",
    annotation: "两个指针各自从自己的头出发"
  });

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    if (sameNode(data, pa, pb)) break;
    if (steps.length >= MAX_STEPS) break;

    const infoA = nodeInfo(data, pa);
    const infoB = nodeInfo(data, pb);
    const frame = {
      title: `第 ${iteration + 1} 轮比较：pa 在 ${infoA ? infoA.value : "null"}，pb 在 ${infoB ? infoB.value : "null"}`,
      description: `pa 指向 ${describe(pa)}，pb 指向 ${describe(pb)}，两者${
        infoA && infoB ? `的值分别是 ${infoA.value} 与 ${infoB.value}` : "中至少一个已经为空"
      }，不相等，需要继续移动；目前 pa 换了 ${switches > 0 ? "轨" : "0 次轨"}，共走了 ${moves} 步。`,
      codeLines: { py: [8], js: [11] },
      variables: [
        { name: "pa", value: describe(pa), changed: false },
        { name: "pb", value: describe(pb), changed: false },
        { name: "iteration", value: String(iteration + 1), changed: true }
      ],
      visual: buildListVisual(data, { pa, pb }),
      invariant: "不变量：两个指针走过的总步数始终相同，因为每轮各走一步（或换轨到对方头部）。",
      why: "路径等长是关键：A 的长度 + B 的长度 = B 的长度 + A 的长度。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = pa
        ? {
            question: `pa 当前在 ${infoA ? infoA.value : "null"}，它的下一步是？`,
            options: ["沿 A 的 next 前进一个节点", "立刻跳到 B 的头", "停下不动"],
            answerIndex: 0,
            explanation: "pa 非空时只走自己链表的下一个节点；只有走到 null 才会换轨到对方头部。"
          }
        : {
            question: "pa 已经走到 null，下一步它应该？",
            options: ["指向 B 链表的头", "指向 null 并结束", "回到 A 的头"],
            answerIndex: 0,
            explanation: "代码写的是 pa = pa.next if pa else b：pa 为空时跳到 B 的头，继续走对方的路。"
          };
    }
    push(frame);

    if (!pa) {
      pa = advancePointer(data, null);
      switches += 1;
      push({
        title: `pa 换轨：从 A 的末尾跳到 B 的头`,
        description: `pa 在 A 上已经走完 ${data.a.length} 个节点变成 null，于是执行 pa = b，跳到 B 的头（值 ${data.b[0]}）；这样 pa 之后走的路正好补上 B 比 A 多出的部分。`,
        codeLines: { py: [9], js: [12] },
        variables: [
          { name: "pa", value: describe(pa), changed: true },
          { name: "switches", value: String(switches), changed: true }
        ],
        visual: buildListVisual(data, { pa, pb }),
        invariant: "换轨后 pa 的总路程 = A 长度 + B 已走部分，与 pb 保持同步。",
        annotation: "指针换轨到另一条链"
      });
    } else {
      pa = advancePointer(data, pa);
      moves += 1;
      push({
        title: `pa 前进到 ${describe(pa)}`,
        description: `pa 沿 A 的 next 走一步，现在指向 ${describe(pa)}；已累计走 ${moves} 步。`,
        codeLines: { py: [9], js: [12] },
        variables: [
          { name: "pa", value: describe(pa), changed: true },
          { name: "moves", value: String(moves), changed: true }
        ],
        visual: buildListVisual(data, { pa, pb }),
        invariant: "pa 每轮只前进一个节点，不会跳过交点。"
      });
    }

    if (!pb) {
      pb = advancePointer(data, null);
      switches += 1;
      push({
        title: `pb 换轨：从 B 的末尾跳到 A 的头`,
        description: `pb 在 B 上已经走完 ${data.b.length} 个节点变成 null，于是执行 pb = a，跳到 A 的头（值 ${data.a[0]}）；两条路径至此完全等长。`,
        codeLines: { py: [10], js: [13] },
        variables: [
          { name: "pb", value: describe(pb), changed: true },
          { name: "switches", value: String(switches), changed: true }
        ],
        visual: buildListVisual(data, { pa, pb }),
        invariant: "换轨后 pb 的总路程 = B 长度 + A 已走部分，与 pa 一致。",
        annotation: "另一个指针也换轨"
      });
    } else {
      pb = advancePointer(data, pb);
      moves += 1;
      push({
        title: `pb 前进到 ${describe(pb)}`,
        description: `pb 沿 B 的 next 走一步，现在指向 ${describe(pb)}；已累计走 ${moves} 步。`,
        codeLines: { py: [10], js: [13] },
        variables: [
          { name: "pb", value: describe(pb), changed: true },
          { name: "moves", value: String(moves), changed: true }
        ],
        visual: buildListVisual(data, { pa, pb }),
        invariant: "pb 每轮只前进一个节点，不会跳过交点。"
      });
    }
  }

  const infoA = nodeInfo(data, pa);
  const infoB = nodeInfo(data, pb);
  const met = sameNode(data, pa, pb);
  push({
    title: met ? `相遇：返回交点 ${infoA ? infoA.value : "null"}` : "结束：返回 null",
    description: met
      ? `pa 与 pb 同时指向同一个节点（值 ${infoA.value}），循环结束并返回它；总共走了 ${moves} 步、换轨 ${switches} 次。`
      : `pa 与 pb 同时变成 null，说明两条链表没有公共节点，返回 null；总共走了 ${moves} 步、换轨 ${switches} 次。`,
    codeLines: { py: [11], js: [15] },
    variables: [
      { name: "pa", value: describe(pa), changed: true },
      { name: "pb", value: describe(pb), changed: true },
      { name: "结果", value: met && infoA ? String(infoA.value) : "null", changed: true }
    ],
    visual: buildListVisual(data, { pa, pb }),
    invariant: "终止：pa 与 pb 相等（包括同时为 null），结果就是交点。",
    annotation: met ? "两指针在交点会合" : "两指针同时到达 null"
  });

  return steps;
}

/** 对照场景：先对齐长度，再齐步走。 */
function contrastGenerateSteps(data) {
  const steps = [];
  const lenA = data.a.length;
  const lenB = data.b.length;
  let pa = lenA > 0 ? { list: "a", index: 0 } : null;
  let pb = lenB > 0 ? { list: "b", index: 0 } : null;
  let distA = 0;
  let distB = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const describe = (pointer) => {
    if (!pointer) return "null";
    const info = nodeInfo(data, pointer);
    return `${pointer.list === "a" ? "A" : "B"}[${pointer.index}]=${info.value}`;
  };

  push({
    title: "初始化：先数两条链表的长度",
    description: `A 有 ${lenA} 个节点，B 有 ${lenB} 个节点，长度差是 ${Math.abs(lenA - lenB)}；让较长的一条先走差值步，之后两条指针到交点的剩余距离就相等了。`,
    codeLines: { py: [2, 3], js: [2, 3, 4, 5] },
    variables: [
      { name: "lenA", value: String(lenA), changed: true },
      { name: "lenB", value: String(lenB), changed: true },
      { name: "差值", value: String(Math.abs(lenA - lenB)), changed: true }
    ],
    visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
    invariant: "不变量：对齐后 pa 与 pb 到交点的剩余距离相同。",
    annotation: "先对齐起点，再齐步走"
  });

  push({
    title: `长度比较：${lenA >= lenB ? "A" : "B"} 更长`,
    description: `${lenA} 与 ${lenB} 比较，${lenA >= lenB ? `A 多 ${lenA - lenB} 个节点，先让 pa 走 ${lenA - lenB} 步` : `B 多 ${lenB - lenA} 个节点，先让 pb 走 ${lenB - lenA} 步`}。`,
    codeLines: { py: [4], js: [6] },
    variables: [
      { name: "lenA - lenB", value: String(lenA - lenB), changed: true }
    ],
    visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
    invariant: "对齐阶段只移动较长链表上的指针。"
  });

  while (pa && pb && (lenA - distA) > (lenB - distB)) {
    if (steps.length >= MAX_STEPS) break;
    pa = advancePointer(data, pa);
    distA += 1;
    push({
      title: `pa 先走一步到 ${describe(pa)}`,
      description: `A 比 B 长，pa 先前进到 ${describe(pa)}；已对齐 ${distA} 步，还差 ${Math.abs(lenA - lenB) - distA} 步。`,
      codeLines: { py: [5], js: [7] },
      variables: [
        { name: "pa", value: describe(pa), changed: true },
        { name: "distA", value: String(distA), changed: true }
      ],
      visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
      invariant: `剩余长度：A ${lenA - distA}，B ${lenB - distB}。`
    });
  }

  while (pa && pb && (lenB - distB) > (lenA - distA)) {
    if (steps.length >= MAX_STEPS) break;
    pb = advancePointer(data, pb);
    distB += 1;
    push({
      title: `pb 先走一步到 ${describe(pb)}`,
      description: `B 比 A 长，pb 先前进到 ${describe(pb)}；已对齐 ${distB} 步，还差 ${Math.abs(lenB - lenA) - distB} 步。`,
      codeLines: { py: [7], js: [10] },
      variables: [
        { name: "pb", value: describe(pb), changed: true },
        { name: "distB", value: String(distB), changed: true }
      ],
      visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
      invariant: `剩余长度：A ${lenA - distA}，B ${lenB - distB}。`
    });
  }

  let iterations = 0;
  while (!sameNode(data, pa, pb)) {
    if (steps.length >= MAX_STEPS) break;
    iterations += 1;
    const infoA = nodeInfo(data, pa);
    const infoB = nodeInfo(data, pb);
    const frame = {
      title: `齐步走第 ${iterations} 次：${infoA ? infoA.value : "null"} vs ${infoB ? infoB.value : "null"}`,
      description: `对齐后 pa 在 ${describe(pa)}，pb 在 ${describe(pb)}；${
        infoA && infoB ? `值 ${infoA.value} 与 ${infoB.value} 不相等` : "至少一个为空"
      }，两个指针同时前进一步。`,
      codeLines: { py: [8], js: [12] },
      variables: [
        { name: "pa", value: describe(pa), changed: false },
        { name: "pb", value: describe(pb), changed: false },
        { name: "iterations", value: String(iterations), changed: true }
      ],
      visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
      invariant: "对齐后剩余长度相同，所以两个指针会同时到达交点或同时变成 null。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: "长度对齐之后，为什么两个指针同时走就能相遇？",
        options: ["剩余到交点的距离相同", "两条链表长度一定相等", "指针速度不同"],
        answerIndex: 0,
        explanation: "对齐后 pa 与 pb 距离交点的节点数相同，同速前进必然同时到达。"
      };
    }
    push(frame);
    pa = advancePointer(data, pa);
    pb = advancePointer(data, pb);
    distA += 1;
    distB += 1;
    push({
      title: `同步前进：pa=${describe(pa)}，pb=${describe(pb)}`,
      description: `两个指针各走一步，累计距离分别是 ${distA} 与 ${distB}；${sameNode(data, pa, pb) ? "此时已经相等。" : "继续比较。"}`,
      codeLines: { py: [9, 10], js: [13, 14] },
      variables: [
        { name: "pa", value: describe(pa), changed: true },
        { name: "pb", value: describe(pb), changed: true },
        { name: "distA", value: String(distA), changed: true },
        { name: "distB", value: String(distB), changed: true }
      ],
      visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
      invariant: "distA - distB 保持不变，直到相遇。"
    });
  }

  const info = nodeInfo(data, pa);
  push({
    title: info ? `相遇：返回交点 ${info.value}` : "结束：返回 null",
    description: info
      ? `pa 与 pb 同时指向值 ${info.value} 的节点，返回它；对齐用了 ${Math.abs(lenA - lenB)} 步，齐步走用了 ${iterations} 轮。`
      : `两条链表没有公共节点，两个指针同时变成 null，返回 null；总步数 ${distA} 与 ${distB}。`,
    codeLines: { py: [11], js: [16] },
    variables: [
      { name: "结果", value: info ? String(info.value) : "null", changed: true }
    ],
    visual: buildPathVisual(data, { distA, distB, sweep: Math.max(distA, distB) }),
    invariant: "终止：两指针相等（含同时为 null）。"
  });

  return steps;
}

const TRACE_CODE_PY = `class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def get_intersection(a, b):
    pa, pb = a, b
    while pa is not pb:
        pa = pa.next if pa else b
        pb = pb.next if pb else a
    return pa`;

const TRACE_CODE_JS = `class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function getIntersection(a, b) {
  let pa = a;
  let pb = b;
  while (pa !== pb) {
    pa = pa ? pa.next : b;
    pb = pb ? pb.next : a;
  }
  return pa;
}`;

const CONTRAST_CODE_PY = `def get_intersection_by_length(a, b):
    len_a, len_b = length(a), length(b)
    pa, pb = a, b
    for _ in range(len_a - len_b):
        pa = pa.next
    for _ in range(len_b - len_a):
        pb = pb.next
    while pa is not pb:
        pa = pa.next
        pb = pb.next
    return pa`;

const CONTRAST_CODE_JS = `function getIntersectionByLength(a, b) {
  const lenA = length(a);
  const lenB = length(b);
  let pa = a;
  let pb = b;
  for (let i = 0; i < lenA - lenB; i += 1) {
    pa = pa.next;
  }
  for (let i = 0; i < lenB - lenA; i += 1) {
    pb = pb.next;
  }
  while (pa !== pb) {
    pa = pa.next;
    pb = pb.next;
  }
  return pa;
}`;

const PROBLEM_DATA = {
  id: "lc0160",
  number: 160,
  order: 22,
  title: "相交链表",
  difficulty: "简单",
  categoryId: "linked-list",
  estimatedTime: "20~35 分钟",
  signals: ["两链表交点", "双指针换轨", "路径等长", "先算长度"],
  tags: ["链表", "双指针", "路径长度"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["interval-timeline"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0160",
  hrefHot: "problem.html?id=lc0160",
  dataFile: "hot100/data/lc0160.js",
  oneLiner: "两个指针各走“自己 + 对方”，总路程相等，必在交点或 null 处会合。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：有两条单链表 A 和 B，它们可能在某一个节点开始共享同一条尾巴（从那个节点起指针完全相同）。请找出第一个公共节点；如果没有公共节点，返回 null。</p><p>关键点是“共享”，不是“值相等”：两条链表里可以出现相同的值，但只有真正指向同一个节点才算相交。题目通常用 skipA、skipB 描述交点：A 的前 skipA 个节点是独有前缀，之后与 B 的后半段共享。</p><p>要求不修改链表结构，最好只用 O(1) 额外空间。</p>",
    examples: [
      {
        input: "a = [4,1,8,4,5], b = [5,6,1,8,4,5], skipA = 2, skipB = 3",
        output: "值为 8 的节点",
        explanation:
          "A 的前 2 个节点是 4、1，B 的前 3 个节点是 5、6、1，从 A[2] 与 B[3] 开始共享尾巴 8→4→5。两个指针换轨后都会在值 8 的节点相遇。"
      },
      {
        input: "a = [2,6,4], b = [1,5], skipA = -1, skipB = -1",
        output: "null",
        explanation:
          "两条链表没有共享节点。pa 走完 A 换到 B、pb 走完 B 换到 A，最终两个指针同时变成 null，返回 null。"
      }
    ],
    constraints: [
      "两条链表的节点数在 1~3×10^4：规模很大，任何“把 A 的节点全部存进哈希集合再扫 B”的做法都要 O(n) 额外空间；O(1) 空间的双指针更适合。",
      "1 <= skipA < m 或 skipA = -1：交点下标必须合法；题目保证交点之后两条链表的尾巴完全一致，所以“值相等”在尾巴上是必要条件但单独使用时不够。",
      "链表无环：每个节点只有一个 next，指针不会绕圈，所以“走到底换轨”最多走两轮就会结束。",
      "不能修改链表：不能像回文链表那样反转后再比较，只能在指针层面移动。",
      "返回值要求是第一个公共节点：从交点起整条尾巴共享，不能返回尾巴中间的节点。"
    ],
    terms: [
      "交点：两条链表第一次指向同一个节点的位置。",
      "共享尾巴：交点之后两条链表完全重合的部分。",
      "换轨：一个指针走到 null 后跳到另一条链表的头部。",
      "路径等长：A 长度 + B 长度 = B 长度 + A 长度，是一切的基础。",
      "长度对齐：先让长链表多走长度差，再同步前进。"
    ]
  },

  hints: [
    "识别题型：题目问“两条链表第一个公共节点”，并且要求 O(1) 空间；看到“两条路径、公共部分、不修改结构”，就要想到双指针而不是哈希集合。",
    "找不变量：设 A 独有前缀长 a、B 独有前缀长 b、共享尾巴长 c。pa 走 a+c 后再走 b，pb 走 b+c 后再走 a，两者总路程都是 a+b+c；只要让它们在走完自己后换到对方头部，步数就永远同步。",
    "选数据结构：不需要容器，只要两个指针 pa、pb；循环条件 pa !== pb，每次 pa = pa ? pa.next : b，pb = pb ? pb.next : a，最多两轮必结束。"
  ],

  analogyHtml:
    "<p>生活类比：两个人在两条不同的跑步道上跑，前方有一段汇合后的共同跑道。甲先跑自己的道再跑乙的道，乙先跑自己的道再跑甲的道；两人的总路程完全一样，所以会在汇合点同时出现。如果根本没有汇合点，两人也会在同一时刻跑完全部路程、同时停下。</p><p>另一种做法是先量出两条跑道差多少米，让长的那条先跑差值，再并肩跑；效果相同，但需要先量长度。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：哈希集合或双重循环</div><div class=\"compare-body\"><ul><li>先把 A 的所有节点放进集合，再遍历 B 查第一个命中的节点：时间 O(m+n)，额外空间 O(m)。</li><li>对 B 的每个节点扫描 A：时间 O(m×n)，30000 个节点时是 9 亿级操作。</li></ul><div class=\"compare-highlight\">冗余来源：为了判断“是否同一个节点”，要么存下整条 A，要么反复重扫。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：双指针换轨</div><div class=\"compare-body\"><ul><li>pa、pb 每轮各走一步，走完自己就换到对方头部，最多两轮必相遇。</li><li>时间 O(m+n)，额外空间 O(1)，不修改链表。</li></ul><div class=\"compare-highlight\">优化依据：a+c+b = b+c+a，两条路径等长，交点（或 null）就是同步的“终点”。</div></div></div>",

  insightHtml:
    "<p>状态定义：pa 从 A 头出发，pb 从 B 头出发；每轮各前进一步，若已到 null 则跳到对方头部。</p><p>不变量：每轮结束时，pa 走过的总步数等于 pb 走过的总步数（换轨不消耗步数，只是切换到另一条链的起点）。</p><p>为什么正确：设共享尾巴长 c。pa 的完整路线是 a+c 再接 b，pb 是 b+c 再接 a，两条路线长度都是 a+b+c，而且后半段完全重合；两个指针同步前进，第一次同时踏进共享尾巴时就会相等。若 c=0，两者同时到达 null。</p><p>复杂度：每个指针最多走 m+n 步，时间 O(m+n)，空间 O(1)。</p>",

  proofHtml:
    "<p>初始化：pa=a、pb=b，两个指针都在各自链表头部，走过的步数都是 0。</p><p>保持：每轮 pa 与 pb 各走一步（或换轨），所以两者走过的步数始终相等；并且 pa 的路线恰好是“A 的全部 + B 的全部”的一个前缀，pb 是“B 的全部 + A 的全部”的同长度前缀。</p><p>终止：两条路线总长都是 m+n，走满之前必然出现相等：若共享尾巴长度 c>0，两者在进入尾巴的第 a+b+c 步前同时到达交点；若 c=0，两者在第 m+n 步同时变成 null。所以循环一定结束且返回值正确。</p>",

  walkthroughHtml:
    "<ol><li>初始：A=[4,1,8,4,5]（a=2），B=[5,6,1,8,4,5]（b=3），共享尾巴 8→4→5（c=3）。pa 在 4，pb 在 5。</li><li>第 1 轮：pa 前进到 1，pb 前进到 6，不相等。</li><li>第 2 轮：pa 前进到 8，pb 前进到 1，不相等。</li><li>第 3 轮：pa 前进到 4，pb 前进到 8，不相等。</li><li>第 4 轮：pa 前进到 5，pb 前进到 4，不相等。</li><li>第 5 轮：pa 走到 null，pb 前进到 5，不相等。</li><li>第 6 轮：pa 换轨到 B 头 5，pb 走到 null，不相等。</li><li>第 7 轮：pa 前进到 6，pb 换轨到 A 头 4，不相等。</li><li>第 8 轮：pa 前进到 1，pb 前进到 1（A 的第二个节点）？注意两者仍是不同节点，继续。</li><li>继续前进，pa 与 pb 会在第 a+b+c 步同时到达值 8 的共享节点，返回它。</li></ol>",

  complexity: {
    time: "O(m+n)",
    space: "O(1)",
    best: "O(m+n)",
    worst: "O(m+n)",
    amortized: "O(m+n)",
    reason:
      "每个指针最多走 m+n 步（先走完自己再走完对方），两个指针合计 O(m+n)；额外空间只有 pa、pb 两个引用。最好情况是两条链表头就是交点，1 次比较即可；最坏情况是无交点，两人都走满 m+n 步。",
    prerequisites: ["单链表只有 next 指针", "允许读指针但不能改结构", "节点身份用引用比较而不是值比较"],
    signals: ["两条链表找交点", "O(1) 空间", "路径长度互补", "可换轨"]
  },

  figures: [
    {
      id: "fig-track",
      title: "换轨双指针：a+c+b = b+c+a",
      instruction:
        "点击 pa、pb、共享尾巴与公式热点；切换“链表快照 / 路径等式”视角，拖动滑杆查看换轨前后的指针位置。",
      caption: "两条路线的总长度相同，所以指针一定同步到达交点或 null。",
      svgModes: [
        {
          id: "mode-lists",
          label: "快照：两行链表与共享尾巴",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="相交链表快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">A=[4,1,8,4,5]，B=[5,6,1,8,4,5]，交点在 8</text>
  <g data-hotspot="hs-a-row" tabindex="0">
    <rect x="60" y="72" width="88" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="104" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <rect x="156" y="72" width="88" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="200" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
    <rect x="252" y="72" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="296" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">8</text>
    <rect x="348" y="72" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="392" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <rect x="444" y="72" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="488" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <text x="60" y="64" font-size="12" fill="var(--text-secondary)">A 行</text>
  </g>
  <g data-hotspot="hs-b-row" tabindex="0">
    <rect x="60" y="152" width="88" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="104" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <rect x="156" y="152" width="88" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="200" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">6</text>
    <rect x="252" y="152" width="88" height="38" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="296" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
    <rect x="348" y="152" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="392" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">8</text>
    <rect x="444" y="152" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="488" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">4</text>
    <rect x="540" y="152" width="88" height="38" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="584" y="176" text-anchor="middle" font-size="15" fill="var(--text-primary)">5</text>
    <text x="60" y="144" font-size="12" fill="var(--text-secondary)">B 行</text>
  </g>
  <g data-hotspot="hs-shared" tabindex="0">
    <path d="M 296 118 Q 380 140 392 146" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="380" y="222" text-anchor="middle" font-size="12" fill="var(--accent)">共享尾巴：从值 8 开始两条链表是同一批节点</text>
  </g>
  <g data-hotspot="hs-pa" tabindex="0">
    <polygon points="248,240 268,240 258,256" fill="var(--algo-ptr-a)"/>
    <text x="258" y="274" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">pa 在 A[0]=4</text>
  </g>
  <g data-hotspot="hs-pb" tabindex="0">
    <polygon points="540,240 560,240 550,256" fill="var(--algo-ptr-b)"/>
    <text x="550" y="274" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">pb 在 B[0]=5</text>
  </g>
  <g data-hotspot="hs-formula" tabindex="0">
    <rect x="140" y="296" width="480" height="34" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="318" text-anchor="middle" font-size="13" fill="var(--text-primary)">a + c + b = b + c + a = 2+3+3 = 8 步</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-a-row",
              title: "A 行：4→1→8→4→5",
              detail:
                "A 的前 2 个节点 4、1 是独有前缀，从下标 2 的 8 开始进入共享尾巴；所以 A 的长度是 a+c=2+3=5，其中 c=3 是与 B 共用的节点数。"
            },
            {
              id: "hs-b-row",
              title: "B 行：5→6→1→8→4→5",
              detail:
                "B 的前 3 个节点 5、6、1 是独有前缀，从下标 3 的 8 开始与 A 共享尾巴；B 的长度是 b+c=3+3=6，比 A 多 1 个独有节点。"
            },
            {
              id: "hs-shared",
              title: "共享尾巴",
              detail:
                "共享尾巴 8→4→5 的节点在两个链表里是同一批对象，指针 8 在 A 里是第 3 个节点、在 B 里是第 4 个，但地址完全相同，所以 pa === pb 会在它身上成立。"
            },
            {
              id: "hs-pa",
              title: "pa 指针",
              detail:
                "pa 从 A 头出发，走完 A 的 5 个节点后换轨到 B 头，再走 3 步到达交点；总步数 5+3=8，正好等于 a+c+b。"
            },
            {
              id: "hs-pb",
              title: "pb 指针",
              detail:
                "pb 从 B 头出发，走完 B 的 6 个节点后换轨到 A 头，再走 2 步到达交点；总步数 6+2=8，与 pa 完全同步。"
            },
            {
              id: "hs-formula",
              title: "路径等式",
              detail:
                "a+c+b 与 b+c+a 都等于 2+3+3=8：两条路线只是把三段顺序换了位置，总长度不变，所以两个指针会同时到达共享尾巴的起点。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "换轨前",
              afterLabel: "换轨后",
              sliderLabel: "拖动滑杆对比换轨前后两个指针的位置",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"换轨前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">pa 在 A 末尾，pb 在 B 中间</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">两人走过的步数相同，但都还没到交点</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"换轨后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">pa 跳到 B 头，pb 跳到 A 头</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">路线互补后，剩余距离相等</text></svg>"
            }
          ]
        },
        {
          id: "mode-formula",
          label: "路径等式与相对位置",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="路径等式">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">pa 路线 = A 独有 + 共享 + B 独有</text>
  <g data-hotspot="hs-eq-a" tabindex="0">
    <rect x="70" y="72" width="140" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="140" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">a = 2</text>
  </g>
  <g data-hotspot="hs-eq-c" tabindex="0">
    <rect x="220" y="72" width="140" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="290" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">c = 3</text>
  </g>
  <g data-hotspot="hs-eq-b" tabindex="0">
    <rect x="370" y="72" width="140" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="440" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">b = 3</text>
  </g>
  <g data-hotspot="hs-eq-sum" tabindex="0">
    <rect x="70" y="140" width="440" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="290" y="165" text-anchor="middle" font-size="13" fill="var(--text-primary)">a + c + b = 2 + 3 + 3 = 8</text>
  </g>
  <g data-hotspot="hs-eq-swap" tabindex="0">
    <rect x="70" y="200" width="440" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="290" y="225" text-anchor="middle" font-size="13" fill="var(--text-primary)">b + c + a = 3 + 3 + 2 = 8</text>
  </g>
  <g data-hotspot="hs-eq-null" tabindex="0">
    <rect x="70" y="260" width="440" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="290" y="285" text-anchor="middle" font-size="13" fill="var(--text-primary)">若 c = 0：两人同时到 null，返回 null</text>
  </g>
  <g data-hotspot="hs-eq-note" tabindex="0">
    <rect x="540" y="72" width="160" height="228" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)"/>
    <text x="620" y="100" text-anchor="middle" font-size="12" fill="var(--text-secondary)">为什么一定相遇</text>
    <text x="620" y="130" text-anchor="middle" font-size="12" fill="var(--text-primary)">两条路线等长</text>
    <text x="620" y="156" text-anchor="middle" font-size="12" fill="var(--text-primary)">且后半段重合</text>
    <text x="620" y="182" text-anchor="middle" font-size="12" fill="var(--text-primary)">同步前进 ⇒</text>
    <text x="620" y="208" text-anchor="middle" font-size="12" fill="var(--text-primary)">第一次同时进入</text>
    <text x="620" y="234" text-anchor="middle" font-size="12" fill="var(--text-primary)">尾巴就相等</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-eq-a",
              title: "a = 2",
              detail:
                "a 是 A 在交点之前的独有节点数，本例 A 的前缀是 4、1，共 2 个；a 只影响 pa 的路线长度，不影响交点的位置。"
            },
            {
              id: "hs-eq-c",
              title: "c = 3",
              detail:
                "c 是共享尾巴长度，本例 8、4、5 共 3 个；两个指针都会走进这段尾巴，所以相遇点一定在这里（c 大于 0 时）。"
            },
            {
              id: "hs-eq-b",
              title: "b = 3",
              detail:
                "b 是 B 的独有前缀长度，本例 5、6、1 共 3 个；A 比 B 短 1，所以 pa 换轨后只需再走 3 步，而 pb 换轨后要走 2 步。"
            },
            {
              id: "hs-eq-sum",
              title: "pa 路线 = 8",
              detail:
                "pa 先走 A 的全部 5 个节点（a+c），换轨后再走 B 的前缀 b=3，合计 8；这正是“自己 + 对方前缀”的完整路线。"
            },
            {
              id: "hs-eq-swap",
              title: "pb 路线 = 8",
              detail:
                "pb 先走 B 的全部 6 个节点（b+c），换轨后再走 A 的前缀 a=2，合计也是 8；两条路线只是把 a、b 换了顺序。"
            },
            {
              id: "hs-eq-null",
              title: "c = 0 的情形",
              detail:
                "若两条链表不相交，c=0：pa 路线是 a+b，pb 路线是 b+a，仍然等长；两者会在走满后同时变成 null，函数返回 null，循环不会死循环。"
            },
            {
              id: "hs-eq-note",
              title: "为什么一定相遇",
              detail:
                "两条路线等长且后半段完全重合，两个指针同速前进，所以在走过公共前缀后必然同时踏入共享部分；这是“同步 + 等长”的直接结果。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "路径分解",
        afterLabel: "换序后",
        sliderLabel: "拖动滑杆对比 a+c+b 与 b+c+a",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"路径分解\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">pa：a + c + b</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"换序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">pb：b + c + a（等长）</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "shared", label: "共享尾巴" },
        { name: "unique", label: "独有前缀" }
      ],
      frameLinks: {
        "hs-pa": { sceneId: "scene-trace-switch", frame: 8 }
      }
    },
    {
      id: "fig-length",
      title: "先算长度再对齐：另一种 O(1) 解法",
      instruction:
        "点击两条路线条与差值热点；切换“路线长度 / 对齐后同步”视角，查看长链表先走差值后剩余距离如何相等。",
      caption: "先对齐能让两个指针剩余到交点的距离相同，但需要额外遍历一次求长度。",
      svgModes: [
        {
          id: "mode-lanes",
          label: "路线条：A 长 5，B 长 6",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两条路径长度">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">A 长 5，B 长 6，差值 1</text>
  <g data-hotspot="hs-lane-a" tabindex="0">
    <rect x="80" y="90" width="350" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="255" y="112" text-anchor="middle" font-size="13" fill="var(--text-primary)">A：4 1 8 4 5（5 个节点）</text>
  </g>
  <g data-hotspot="hs-lane-b" tabindex="0">
    <rect x="80" y="160" width="420" height="34" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="290" y="182" text-anchor="middle" font-size="13" fill="var(--text-primary)">B：5 6 1 8 4 5（6 个节点）</text>
  </g>
  <g data-hotspot="hs-diff" tabindex="0">
    <rect x="430" y="160" width="70" height="34" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="465" y="182" text-anchor="middle" font-size="12" fill="var(--text-primary)">多 1</text>
  </g>
  <g data-hotspot="hs-align" tabindex="0">
    <rect x="80" y="230" width="570" height="34" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="365" y="252" text-anchor="middle" font-size="13" fill="var(--text-primary)">让 pb 先走 1 步：剩余长度都变成 5</text>
  </g>
  <g data-hotspot="hs-sync" tabindex="0">
    <rect x="80" y="286" width="570" height="34" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="365" y="308" text-anchor="middle" font-size="13" fill="var(--text-primary)">之后同步前进，第一次相等即交点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-lane-a",
              title: "A 的长度 5",
              detail:
                "A 有 5 个节点：2 个独有前缀加 3 个共享节点；长度只用于对齐，不需要知道哪一段是共享的。"
            },
            {
              id: "hs-lane-b",
              title: "B 的长度 6",
              detail:
                "B 有 6 个节点：3 个独有前缀加 3 个共享节点；比 A 多 1 个，所以对齐阶段让 pb 先走 1 步。"
            },
            {
              id: "hs-diff",
              title: "差值 1",
              detail:
                "长度差 = |6-5| = 1；差值恰好是两条独有前缀之差 b-a = 1，先走掉它，两个指针到交点的剩余距离就相同。"
            },
            {
              id: "hs-align",
              title: "对齐阶段",
              detail:
                "pb 从 B 头走 1 步到节点 6；此时 pb 距离交点还剩 5 个节点，pa 距离交点也是 5 个节点，剩余长度相等。"
            },
            {
              id: "hs-sync",
              title: "同步阶段",
              detail:
                "对齐后两个指针每轮各走一步，剩余距离同步减少；第一次指向同一节点就是交点，若无交点则同时变成 null。"
            }
          ]
        },
        {
          id: "mode-tradeoff",
          label: "两种 O(1) 解法的取舍",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两种解法对比">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">换轨法 vs 长度对齐法</text>
  <g data-hotspot="hs-trade-switch" tabindex="0">
    <rect x="70" y="76" width="620" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">换轨法：一趟走完，最多 m+n 步，代码 3 行</text>
  </g>
  <g data-hotspot="hs-trade-length" tabindex="0">
    <rect x="70" y="144" width="620" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="176" text-anchor="middle" font-size="13" fill="var(--text-primary)">长度法：先数长度再对齐，最坏仍 m+n，但多一次遍历</text>
  </g>
  <g data-hotspot="hs-trade-space" tabindex="0">
    <rect x="70" y="212" width="620" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="244" text-anchor="middle" font-size="13" fill="var(--text-primary)">两者额外空间都是 O(1)，都不修改链表</text>
  </g>
  <g data-hotspot="hs-trade-choose" tabindex="0">
    <rect x="70" y="280" width="620" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="305" text-anchor="middle" font-size="13" fill="var(--text-primary)">面试建议：先写换轨法，再提长度法作为可读性备选</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-trade-switch",
              title: "换轨法的优点",
              detail:
                "不需要先求长度，两个指针一路走到底；代码只有三行，且对空链表天然安全（同时为 null 直接返回）。"
            },
            {
              id: "hs-trade-length",
              title: "长度法的优点",
              detail:
                "思路直白：先对齐起点再齐步走，容易向面试官解释；缺点是要求长度，需要额外一次遍历，且链表为空时要额外判空。"
            },
            {
              id: "hs-trade-space",
              title: "空间对比",
              detail:
                "两种方法都只保存两个指针，额外空间 O(1)；相比之下哈希集合要 O(m) 空间，在 3 万节点时差距明显。"
            },
            {
              id: "hs-trade-choose",
              title: "如何选择",
              detail:
                "面试中先给换轨法展示对“路径等长”的理解，再补充长度法说明可读性；若题目不允许修改结构，两者都满足。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "route", label: "路线长度" },
        { name: "tradeoff", label: "解法取舍" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-switch",
      title: "换轨双指针：走完自己走对方",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示主解法：pa、pb 各从自己的头出发，每轮各走一步，走到 null 就换到对方头部。由于两条路线总长都是 m+n，指针走过的步数始终相同，最终在交点或 null 处会合。每一帧显示两行链表、共享尾巴与两个指针的位置，并同步高亮 Python 与 JS 代码。",
      presets: [
        {
          label: "常规：A 5 节点，B 6 节点，交点 8",
          value: "a=[4,1,8,4,5]; b=[5,6,1,8,4,5]; skipA=2; skipB=3",
          explanation: "a=2、b=3、c=3，两个指针各走 8 步后在 8 相遇。"
        },
        {
          label: "边界：交点靠近尾部",
          value: "a=[1,9,1,2,4,6]; b=[3,2,4,6]; skipA=3; skipB=1",
          explanation: "A 比 B 长 2，pa 先走完 A 换轨，两个指针仍在共享的 2→4→6 上会合。"
        },
        {
          label: "反直觉：两条链表不相交",
          value: "a=[2,6,4,7]; b=[1,5,9]; skipA=-1; skipB=-1",
          explanation: "没有共享节点，两个指针换轨后同时变成 null，返回 null，循环不会死循环。"
        }
      ],
      inputHint: {
        hint: "格式：a=[4,1,8]; b=[5,6,1,8]; skipA=2; skipB=3；不相交写 skipA=-1; skipB=-1。",
        placeholder: "例如: a=[4,1,8]; b=[5,6,1,8]; skipA=2; skipB=3",
        example: "a=[4,1,8]; b=[5,6,1,8]; skipA=2; skipB=3",
        limits: `每条链表最多 ${MAX_NODES} 个节点；skip 必须在 -1~长度之间；交点后的尾巴必须完全一致，否则给出温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "7": "两个指针分别从 A、B 的头出发。",
          "8": "只要不是同一个节点就继续。",
          "9": "pa 非空走 next，为空换到 B 头。",
          "10": "pb 非空走 next，为空换到 A 头。",
          "11": "返回交点（或 null）。"
        },
        js: {
          "9": "pa 从 A 头出发。",
          "10": "pb 从 B 头出发。",
          "11": "引用比较循环。",
          "12": "pa 的三元表达式：非空前进，否则跳到 B。",
          "13": "pb 同理，跳到 A。",
          "15": "返回相遇节点或 null。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：每轮 pa 与 pb 走过的步数相同；pa 的路线是 A+B 的前缀，pb 的路线是 B+A 的同长度前缀。",
      quizPromptCount: 1,
      ariaLabel: "相交链表换轨动画舞台：两行链表与共享尾巴，pa、pb 指针逐步移动并在交点会合。"
    },
    {
      id: "scene-contrast-length",
      title: "对照：先算长度再对齐",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "本场景演示另一种 O(1) 解法：先求两条链表长度，让较长的一条先走差值步，然后两个指针同步前进。路线条显示 pa 与 pb 的累计路程，滑杆位置表示已走距离；当两者剩余长度相等时，第一次相同就是交点。它与换轨法结论一致，但多了一次求长度的遍历。",
      presets: [
        {
          label: "常规：A 5 节点，B 6 节点",
          value: "a=[4,1,8,4,5]; b=[5,6,1,8,4,5]; skipA=2; skipB=3",
          explanation: "B 更长，pb 先走 1 步，随后同步走到 8。"
        },
        {
          label: "边界：共享尾巴较长",
          value: "a=[1,2,7,3,4,5]; b=[9,8,3,4,5]; skipA=3; skipB=2",
          explanation: "A 更长，pa 先走 1 步；分享尾巴 3→4→5 共 3 个节点。"
        },
        {
          label: "反直觉：无交点",
          value: "a=[2,6,4,7]; b=[1,5,9]; skipA=-1; skipB=-1",
          explanation: "对齐后同步前进，两个指针同时变成 null，返回 null。"
        }
      ],
      inputHint: {
        hint: "格式与主场景相同：a=[...]; b=[...]; skipA=...; skipB=...。",
        placeholder: "例如: a=[1,2,3]; b=[2,3]; skipA=1; skipB=0",
        example: "a=[1,2,3]; b=[2,3]; skipA=1; skipB=0",
        limits: "最多 12 个节点；skipA 与 skipB 必须同为 -1 或同为非负数，交点后的节点必须一致。"
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "分别求两条链表长度。",
          "3": "指针从头出发。",
          "4": "A 更长时先让 pa 走差值步。",
          "5": "对齐 A。",
          "6": "B 更长时先让 pb 走差值步。",
          "7": "对齐 B。",
          "8": "对齐后同步比较。",
          "9": "pa 前进。",
          "10": "pb 前进。",
          "11": "返回交点或 null。"
        },
        js: {
          "2": "求 A 长度。",
          "3": "求 B 长度。",
          "4": "pa 从 A 头出发。",
          "5": "pb 从 B 头出发。",
          "6": "A 比 B 长的循环。",
          "7": "pa 先走。",
          "9": "B 比 A 长的循环。",
          "10": "pb 先走。",
          "12": "同步比较。",
          "13": "pa 前进。",
          "14": "pb 前进。",
          "16": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：对齐之后，pa 与 pb 距离交点的剩余节点数相同；同步前进时两者始终保持相同的剩余距离。",
      quizPromptCount: 1,
      ariaLabel: "长度对齐动画舞台：两条路线条与已走距离指针，先对齐再同步前进。"
    }
  ],

  pitfalls: [
    {
      title: "用值比较代替节点身份",
      badHtml: "<p>错误做法：while (pa.val !== pb.val) 判断相等。</p>",
      goodHtml: "<p>正确做法：while (pa !== pb)，比较的是节点引用。</p>",
      badCode: "while (pa && pb && pa.val !== pb.val) {\n  pa = pa.next;\n  pb = pb.next;\n}",
      goodCode: "while (pa !== pb) {\n  pa = pa ? pa.next : b;\n  pb = pb ? pb.next : a;\n}",
      why: "两条链表可能有重复值但不是同一个节点；值相等不代表相交，引用相等才是。"
    },
    {
      title: "只换轨一次就停止",
      badHtml: "<p>错误做法：走到 null 后直接返回 null，不再换到对方链表。</p>",
      goodHtml: "<p>正确做法：pa 为空时跳到 B，pb 为空时跳到 A，继续循环。</p>",
      badCode: "if (!pa || !pb) return null;",
      goodCode: "pa = pa ? pa.next : b;\npb = pb ? pb.next : a;",
      why: "不相交时确实会同时到 null，但相交时指针需要先走完对方的那一段，提前返回会漏掉交点。"
    },
    {
      title: "换轨后没有重新检查相等",
      badHtml: "<p>错误做法：换轨后先无条件再走一步，跳过了刚到达的节点。</p>",
      goodHtml: "<p>正确做法：每轮赋值后回到 while 条件重新比较。</p>",
      badCode: "pa = pa ? pa.next : b;\npb = pb ? pb.next : a;\npa = pa.next;",
      goodCode: "pa = pa ? pa.next : b;\npb = pb ? pb.next : a;\n// 回到 while (pa !== pb) 重新判断",
      why: "换轨后的节点可能就是交点，必须重新比较，不能多走一步。"
    }
  ],

  interview: [
    {
      question: "如果链表可能有环，双指针换轨还正确吗？",
      answer:
        "不正确。换轨法依赖“走到底再换轨”，有环时指针永远走不到 null。需要先用 Floyd 判环并找到入环点，再把问题转化成两条链表是否相交；本题明确保证无环。",
      followUp: "如何把判环与相交检测组合起来？"
    },
    {
      question: "为什么换轨法的空间是 O(1)，哈希集合却是 O(m)？",
      answer:
        "换轨法只保存两个指针引用，与节点数无关；哈希集合要存下 A 的所有节点引用，最坏 m 个。3 万节点时 O(m) 内存约几百 KB，虽然不大，但 O(1) 在嵌入式或超大数据上更稳。",
      followUp: "如果允许 O(m) 空间，哪种写法最简单？"
    },
    {
      question: "如果要求返回交点之后还有多少个节点，代码怎么改？",
      answer:
        "在找到交点后，从交点出发沿 next 一直走到 null 并计数即可；也可以在换轨前先算两条链表长度，用 (m+n - 交点前步数) 推出来。整体时间仍是 O(m+n)。",
      followUp: "无交点时应该返回什么？"
    }
  ],

  quiz: [
    {
      question: "换轨法中 pa 与 pb 的循环条件是什么？",
      options: ["pa !== pb", "pa.val !== pb.val", "pa.next !== pb.next"],
      answerIndex: 0,
      explanation: "比较节点引用，而不是值；只有引用相同才是交点。"
    },
    {
      question: "为什么两条路线一定等长？",
      options: ["a+c+b = b+c+a", "两条链表长度一定相同", "指针速度一快一慢"],
      answerIndex: 0,
      explanation: "两条路线只是把 a、b 的顺序互换，三段总长度不变。"
    },
    {
      question: "无交点时换轨法会怎样？",
      options: ["两个指针同时变成 null，返回 null", "死循环", "返回 A 的最后一个节点"],
      answerIndex: 0,
      explanation: "两条路线总长都是 m+n，走满后同时为 null，循环条件相等而退出。"
    },
    {
      question: "长度对齐法的主要缺点是什么？",
      options: ["需要额外一次遍历求长度", "额外空间是 O(n)", "不能处理无交点"],
      answerIndex: 0,
      explanation: "它多一次求长度的遍历，但空间仍是 O(1)，无交点也能正确返回 null。"
    }
  ],

  relatedProblems: [
    { id: "lc0141", reason: "环形链表也用快慢指针处理链表中的“相遇”问题，可以对照理解引用相等。" },
    { id: "lc0142", reason: "环形链表 II 需要推导相遇点到入环点的距离，与本题的路径长度等式思路相近。" },
    { id: "lc0234", reason: "回文链表先用快慢指针找中点，再反转比较，同属链表双指针技巧。" }
  ],

  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
