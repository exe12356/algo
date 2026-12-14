/* ==========================================================================
   hot100/data/lc0023.js — LeetCode 23：合并 K 个升序链表（困难，链表 / 堆 / 分治）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_LISTS = 6;
const MAX_TOTAL = 18;

function fail(message) {
  return { ok: false, error: message };
}

/** 解析单条链表 "1,4,5"；空串表示空链表。 */
function parseOneList(text) {
  if (text === "") return { nums: [] };
  const parts = text.split(",");
  const nums = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") return { error: "检测到空项（连续逗号或末尾逗号），请把每个节点值写完整。" };
    if (!/^-?\d+$/.test(token)) return { error: `“${token}” 不是合法整数，请用逗号分隔整数。` };
    const value = Number(token);
    if (!Number.isSafeInteger(value)) return { error: `节点值 ${token} 超出安全整数范围。` };
    nums.push(value);
  }
  return { nums };
}

/**
 * 解析 "链表1;链表2;..."，例如 "1,4,5;1,3,4;2,6"。
 * 分号之间可以为空，表示该链表为空；但整体不能没有任何节点。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return fail("请输入用分号分隔的多条链表，例如：1,4,5;1,3,4;2,6");
    }
    const text = String(raw).trim();
    if (text === "") {
      return fail("输入不能为空，请用分号分隔链表，例如：1,4,5;1,3,4;2,6");
    }
    if (text.length > 500) return fail(`输入过长，请最多输入 ${MAX_LISTS} 条链表、共 ${MAX_TOTAL} 个节点。`);
    const chunks = text.replace(/，/g, ",").replace(/；/g, ";").split(";");
    if (chunks.length > MAX_LISTS) return fail(`链表条数 ${chunks.length} 超过动画上限 ${MAX_LISTS}。`);
    const lists = [];
    let total = 0;
    for (const chunk of chunks) {
      const parsed = parseOneList(chunk.trim());
      if (parsed.error) return fail(parsed.error);
      total += parsed.nums.length;
      lists.push(parsed.nums);
    }
    if (total === 0) return fail("至少需要 1 个节点，不能所有链表都为空。");
    if (total > MAX_TOTAL) return fail(`节点总数 ${total} 超过动画上限 ${MAX_TOTAL}。`);
    return { ok: true, data: { lists } };
  } catch (error) {
    return fail("输入格式有误，请用分号分隔链表、逗号分隔节点值。");
  }
}

/** 小顶堆：按 (val, listIndex) 比较，保证相同值时先取前面的链表。 */
function heapPush(heap, item) {
  heap.push(item);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent].val < heap[i].val || (heap[parent].val === heap[i].val && heap[parent].list <= heap[i].list)) break;
    const tmp = heap[parent];
    heap[parent] = heap[i];
    heap[i] = tmp;
    i = parent;
  }
}

function heapPop(heap) {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last;
    let i = 0;
    while (true) {
      const left = i * 2 + 1;
      const right = i * 2 + 2;
      let smallest = i;
      const better = (a, b) => heap[a].val < heap[b].val || (heap[a].val === heap[b].val && heap[a].list < heap[b].list);
      if (left < heap.length && better(left, smallest)) smallest = left;
      if (right < heap.length && better(right, smallest)) smallest = right;
      if (smallest === i) break;
      const tmp = heap[smallest];
      heap[smallest] = heap[i];
      heap[i] = tmp;
      i = smallest;
    }
  }
  return top;
}

/** hybrid-structure 载荷：堆、各链表头、合并结果三个面板。 */
function buildHeapVisual(heap, positions, merged, opts) {
  const o = opts || {};
  const heapItems = heap.map((item, slot) => ({
    id: `h${slot}`,
    label: `${item.val}`,
    value: item.val,
    state: slot === 0 ? "active" : "idle",
    badge: `L${item.list}`
  }));
  const headItems = positions.map((pos, index) => {
    const remaining = pos;
    return {
      id: `l${index}`,
      label: remaining.length === 0 ? `L${index}: 空` : `L${index}: ${remaining.join("→")}`,
      value: remaining.length === 0 ? "空" : remaining[0],
      state: o.activeList === index ? "active" : remaining.length === 0 ? "done" : "idle"
    };
  });
  const resultItems = merged.map((value, slot) => ({
    id: `r${slot}`,
    label: String(value),
    value,
    state: slot === merged.length - 1 ? "swap" : "done"
  }));
  const links = heap.map((item, slot) => ({
    fromPanel: "heap",
    fromId: `h${slot}`,
    toPanel: "heads",
    toId: `l${item.list}`,
    label: `L${item.list}`,
    state: slot === 0 ? "active" : "idle"
  }));
  return {
    type: "hybrid-structure",
    operation: o.operation || "",
    panels: [
      { id: "heap", title: "小顶堆（堆顶最小）", kind: "heap", items: heapItems, badge: `size=${heapItems.length}` },
      { id: "heads", title: "各链表当前头", kind: "grid", items: headItems, badge: `${headItems.filter((x) => x.state !== "done").length} 条非空` },
      { id: "result", title: "合并结果", kind: "list", items: resultItems, badge: `merged=${resultItems.length}` }
    ],
    links
  };
}

/** linked-list 载荷：逐两两合并时展示结果链与两条待合并链。 */
function buildMergeVisual(resultValues, listA, listB, opts) {
  const o = opts || {};
  const nodes = [];
  resultValues.forEach((value, index) => {
    nodes.push({
      id: `r${index}`,
      value: String(value),
      nextId: index + 1 < resultValues.length ? `r${index + 1}` : null,
      prevId: null,
      state: "done",
      row: 0
    });
  });
  const baseA = resultValues.length;
  listA.forEach((value, index) => {
    nodes.push({
      id: `a${index}`,
      value: String(value),
      nextId: index + 1 < listA.length ? `a${index + 1}` : null,
      prevId: null,
      state: index === 0 ? "active" : "idle",
      row: 0
    });
  });
  listB.forEach((value, index) => {
    nodes.push({
      id: `b${index}`,
      value: String(value),
      nextId: index + 1 < listB.length ? `b${index + 1}` : null,
      prevId: null,
      state: index === 0 ? "swap" : "idle",
      row: 0
    });
  });
  const pointers = [
    { name: "result", nodeId: resultValues.length ? `r${resultValues.length - 1}` : null, color: "a" },
    { name: "a", nodeId: listA.length ? "a0" : null, color: "b" },
    { name: "b", nodeId: listB.length ? "b0" : null, color: "c" }
  ];
  return {
    type: "linked-list",
    nodes,
    pointers,
    highlightEdge: o.highlightEdge || ""
  };
}

/** tree 载荷：分治归并树，叶子是原始链表，内部节点是合并结果。 */
function buildMergeTree(nodes) {
  return {
    type: "tree",
    nodes: nodes.map((node) => ({
      id: node.id,
      label: node.label,
      parentId: node.parentId,
      side: node.side || "child",
      state: node.state || "idle",
      badge: node.badge || ""
    }))
  };
}

/** 把多条有序链表拼成一个有序结果（用于展示，不产生帧）。 */
function mergeAll(lists) {
  const all = [];
  lists.forEach((list) => list.forEach((value) => all.push(value)));
  return all.sort((a, b) => a - b);
}

/** 主场景：小顶堆 K 路合并。 */
function traceGenerateSteps(data) {
  const lists = data.lists.map((list) => list.slice());
  const positions = lists.map((list) => list.slice());
  const heap = [];
  const merged = [];
  const steps = [];
  let quizCount = 0;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) => buildHeapVisual(heap.slice(), positions.map((p) => p.slice()), merged.slice(), opts);

  push({
    title: "初始化：空堆 + 空结果链",
    description: `共有 ${lists.length} 条升序链表，节点总数 ${lists.reduce((sum, l) => sum + l.length, 0)}；准备一个小顶堆和 dummy 结果链，堆里只放每条链表的当前头节点。`,
    codeLines: { py: [3, 7, 8], js: [2, 6, 7] },
    variables: [
      { name: "K", value: String(lists.length), changed: true },
      { name: "堆大小", value: "0", changed: true }
    ],
    visual: visual({ operation: "init" }),
    invariant: "不变量：堆中包含每条非空链表的一个头节点，堆顶是全局最小值。"
  });

  push({
    title: "计划：每次取堆顶最小头",
    description: `把 K 个头入堆后，每次弹出最小节点接到结果链，再把该节点的后继入堆；共弹出 ${lists.reduce((sum, l) => sum + l.length, 0)} 次，每次 O(log K)。`,
    codeLines: { py: [4, 5, 6], js: [3, 4, 5] },
    variables: [
      { name: "总弹出次数", value: String(lists.reduce((sum, l) => sum + l.length, 0)), changed: true },
      { name: "每次代价", value: "O(log K)", changed: true }
    ],
    visual: visual({ operation: "plan" }),
    invariant: "不变量：结果链已合并的节点全局有序。"
  });

  for (let i = 0; i < positions.length; i += 1) {
    if (positions[i].length === 0) continue;
    const val = positions[i][0];
    heapPush(heap, { val, list: i });
    push({
      title: `L${i} 的头 ${val} 入堆`,
      description: `链表 L${i} 当前头是 ${val}，入堆后堆大小为 ${heap.length}；堆按值排序，堆顶是 ${heap[0].val}。`,
      codeLines: { py: [4, 5, 6], js: [3, 4] },
      variables: [
        { name: "入堆值", value: String(val), changed: true },
        { name: "堆大小", value: String(heap.length), changed: true },
        { name: "堆顶", value: String(heap[0].val), changed: true }
      ],
      visual: visual({ activeList: i, operation: `push L${i}=${val}` }),
      invariant: "不变量：堆顶始终是当前所有链表头中的最小值。"
    });
  }

  let popNo = 0;
  while (heap.length > 0) {
    const top = heap[0];
    push({
      title: `堆顶最小：${top.val}（来自 L${top.list}）`,
      description: `当前堆顶是 ${top.val}，它是所有链表头中的最小值，来自 L${top.list}；下一步弹出它接到结果链。`,
      codeLines: { py: [10], js: [9] },
      variables: [
        { name: "堆顶", value: String(top.val), changed: true },
        { name: "来源", value: `L${top.list}`, changed: true },
        { name: "堆大小", value: String(heap.length), changed: false }
      ],
      visual: visual({ activeList: top.list, operation: `peek ${top.val}` }),
      invariant: "不变量：堆顶不大于堆中任何其它元素。"
    });

    heapPop(heap);
    positions[top.list].shift();
    merged.push(top.val);
    popNo += 1;
    const frame = {
      title: `弹出 ${top.val}，接到结果第 ${popNo} 个位置`,
      description: `弹出 ${top.val} 后堆大小为 ${heap.length}；结果链变成 [${merged.join("→")}]，L${top.list} 前进到 ${positions[top.list].length ? positions[top.list][0] : "空"}。`,
      codeLines: { py: [10, 11, 12], js: [9, 10, 11] },
      variables: [
        { name: "弹出值", value: String(top.val), changed: true },
        { name: "结果长度", value: String(merged.length), changed: true },
        { name: "堆大小", value: String(heap.length), changed: true }
      ],
      visual: visual({ activeList: top.list, operation: `pop ${top.val}` }),
      invariant: "不变量：结果链前缀是全体节点中最小的若干个，且有序。"
    };
    if (quizCount < 2) {
      quizCount += 1;
      frame.quizPrompt = {
        question: `刚弹出堆顶 ${top.val}，接下来应该把谁入堆？`,
        options: [`L${top.list} 的下一个节点 ${positions[top.list].length ? positions[top.list][0] : "（空，不入堆）"}`, "其它链表的最大值", "不需要再入堆"],
        answerIndex: 0,
        explanation: "每条链表内部有序，弹出头之后只需把它的后继入堆，保证每条链表仍有一个代表。"
      };
    }
    push(frame);

    if (positions[top.list].length > 0) {
      const nextVal = positions[top.list][0];
      heapPush(heap, { val: nextVal, list: top.list });
      push({
        title: `L${top.list} 的后继 ${nextVal} 入堆`,
        description: `L${top.list} 还有节点，把它的新头 ${nextVal} 入堆；堆大小回到 ${heap.length}，堆顶是 ${heap[0].val}。`,
        codeLines: { py: [13, 14], js: [12, 13] },
        variables: [
          { name: "入堆值", value: String(nextVal), changed: true },
          { name: "堆大小", value: String(heap.length), changed: true },
          { name: "堆顶", value: String(heap[0].val), changed: true }
        ],
        visual: visual({ activeList: top.list, operation: `push ${nextVal}` }),
        invariant: "不变量：每条非空链表恰好有一个头在堆中。"
      });
    } else {
      push({
        title: `L${top.list} 已空：不再入堆`,
        description: `L${top.list} 的所有节点都已取出，堆大小保持 ${heap.length}；接下来继续弹堆顶，直到堆为空。`,
        codeLines: { py: [13], js: [12] },
        variables: [
          { name: "L" + top.list, value: "空", changed: true },
          { name: "堆大小", value: String(heap.length), changed: false }
        ],
        visual: visual({ activeList: top.list, operation: `L${top.list} empty` }),
        invariant: "不变量：空链表不再占用堆。"
      });
    }
  }

  push({
    title: "结束：返回 dummy.next",
    description: `堆已空，${popNo} 个节点全部合并完成，结果 [${merged.join("→")}] 非降序；返回 dummy.next 即合并后的头节点。`,
    codeLines: { py: [15], js: [16] },
    variables: [
      { name: "结果", value: merged.join("→"), changed: true },
      { name: "节点数", value: String(merged.length), changed: false }
    ],
    visual: visual({ operation: "done" }),
    invariant: "终止：所有链表耗尽，结果链完整有序。"
  });

  return steps;
}

/** 对照场景：逐两两合并（顺序归并）。 */
function contrastGenerateSteps(data) {
  const lists = data.lists.map((list) => list.slice());
  let acc = [];
  const steps = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：result = 空",
    description: `共有 ${lists.length} 条链表；准备一个空结果 result，然后依次把第 i 条链表与 result 两两合并，共合并 ${lists.length} 次。`,
    codeLines: { py: [16, 17], js: [17, 18] },
    variables: [
      { name: "result", value: "空", changed: true },
      { name: "待合并", value: String(lists.length), changed: true }
    ],
    visual: buildMergeVisual(acc, [], lists[0] || []),
    invariant: "不变量：result 始终有序。"
  });

  for (let i = 0; i < lists.length; i += 1) {
    const other = lists[i];
    push({
      title: `第 ${i + 1} 次：result 与 L${i} 合并`,
      description: `result 当前有 ${acc.length} 个节点，L${i} 有 ${other.length} 个节点；用双指针比较两段头部，谁小先接谁。`,
      codeLines: { py: [18], js: [19] },
      variables: [
        { name: "result 长度", value: String(acc.length), changed: true },
        { name: "L" + i + " 长度", value: String(other.length), changed: true }
      ],
      visual: buildMergeVisual(acc, other, []),
      invariant: "不变量：两段各自有序。"
    });

    let ai = 0;
    let bi = 0;
    const merged = [];
    while (ai < acc.length || bi < other.length) {
      const av = ai < acc.length ? acc[ai] : null;
      const bv = bi < other.length ? other[bi] : null;
      const takeA = bi >= other.length || (ai < acc.length && av <= bv);
      const frame = {
        title: `比较 a=${av === null ? "空" : av}，b=${bv === null ? "空" : bv}`,
        description: `左段当前 ${av === null ? "已取完" : av}，右段当前 ${bv === null ? "已取完" : bv}；${takeA ? "取左" : "取右"}，合并段已有 ${merged.length} 个节点。`,
        codeLines: { py: [4, 5], js: [4, 5] },
        variables: [
          { name: "a", value: av === null ? "空" : String(av), changed: true },
          { name: "b", value: bv === null ? "空" : String(bv), changed: true },
          { name: "已合并", value: String(merged.length), changed: false }
        ],
        visual: buildMergeVisual(merged, acc.slice(ai), other.slice(bi)),
        invariant: "不变量：合并段有序。"
      };
      if (!quizUsed) {
        quizUsed = true;
        frame.quizPrompt = {
          question: `a=${av === null ? "空" : av}，b=${bv === null ? "空" : bv}，下一步取谁？`,
          options: [takeA ? "取 a" : "取 b", takeA ? "取 b" : "取 a", "都取"],
          answerIndex: 0,
          explanation: "两段有序，比较当前头部，较小者先接；一段为空时取另一段。"
        };
      }
      push(frame);

      if (takeA) {
        merged.push(av);
        ai += 1;
      } else {
        merged.push(bv);
        bi += 1;
      }
      push({
        title: `取 ${merged[merged.length - 1]}，合并段长度 ${merged.length}`,
        description: `把 ${merged[merged.length - 1]} 接到合并段末尾；${takeA ? "a" : "b"} 指针前进，剩余 ${acc.length - ai + other.length - bi} 个节点待处理。`,
        codeLines: takeA ? { py: [6, 7], js: [6, 7] } : { py: [9, 10], js: [9, 10] },
        variables: [
          { name: "取用值", value: String(merged[merged.length - 1]), changed: true },
          { name: "已合并", value: String(merged.length), changed: true }
        ],
        visual: buildMergeVisual(merged, acc.slice(ai), other.slice(bi)),
        invariant: "不变量：合并段是两段前缀排序后的结果。"
      });
    }

    acc = merged;
    push({
      title: `第 ${i + 1} 次合并完成：result = [${acc.join(",")}]`,
      description: `result 与 L${i} 合并后长度 ${acc.length}，仍非降序；继续与下一条链表合并。`,
      codeLines: { py: [11, 12, 13], js: [12, 14] },
      variables: [
        { name: "result 长度", value: String(acc.length), changed: true }
      ],
      visual: buildMergeVisual(acc, [], []),
      invariant: "不变量：result 有序且包含已处理链表的所有节点。"
    });
  }

  push({
    title: "结束：返回 result",
    description: `全部 ${lists.length} 条链表合并完成，结果 [${acc.join("→")}] 共 ${acc.length} 个节点，返回它的头节点。`,
    codeLines: { py: [19], js: [20] },
    variables: [
      { name: "结果", value: acc.join("→"), changed: true }
    ],
    visual: buildMergeVisual(acc, [], []),
    invariant: "终止：result 是所有节点的有序合并。"
  });

  return steps;
}

/** 变式场景：分治归并树，两两配对、层层合并。 */
function variantGenerateSteps(data) {
  const lists = data.lists.map((list) => list.slice());
  const steps = [];
  const treeNodes = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  lists.forEach((list, index) => {
    treeNodes.push({
      id: `L${index}`,
      label: `L${index}: ${list.length ? list.join("→") : "空"}`,
      parentId: null,
      state: "idle"
    });
  });

  push({
    title: "初始化：K 个叶子节点",
    description: `把 ${lists.length} 条链表看作归并树的叶子：${lists.map((l, i) => `L${i}=[${l.join(",")}]`).join("，")}；分治就是自底向上两两合并。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "叶子数", value: String(lists.length), changed: true }
    ],
    visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: "active" }))),
    invariant: "不变量：每个叶子是一条有序链表。"
  });

  push({
    title: "策略：每轮相邻两两合并",
    description: `第 1 轮把 L0 与 L1、L2 与 L3……配对，得到约 ${Math.ceil(lists.length / 2)} 条更长的有序链；下一轮继续配对，直到只剩 1 条。`,
    codeLines: { py: [3, 4, 5], js: [3, 4, 5] },
    variables: [
      { name: "轮数", value: String(Math.ceil(Math.log2(Math.max(1, lists.length)))), changed: true }
    ],
    visual: buildMergeTree(treeNodes.slice()),
    invariant: "不变量：每轮结束后链表条数减半。"
  });

  for (let i = 0; i < lists.length; i += 1) {
    push({
      title: `登记叶子 L${i}（长度 ${lists[i].length}）`,
      description: `L${i} 是归并树的第 ${i + 1} 个叶子，长度 ${lists[i].length}；叶子之间互不依赖，合并顺序只由配对规则决定。`,
      codeLines: { py: [1, 2], js: [1, 2] },
      variables: [
        { name: "叶子", value: `L${i}`, changed: true },
        { name: "长度", value: String(lists[i].length), changed: true }
      ],
      visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === `L${i}` ? "active" : "idle" }))),
      invariant: "不变量：每个叶子都是一条有序链。"
    });
  }

  let level = lists.map((list, index) => ({ id: `L${index}`, values: list.slice() }));
  let round = 1;
  while (level.length > 1) {
    const nextLevel = [];
    push({
      title: `第 ${round} 轮开始：${level.length} 条链`,
      description: `本轮有 ${level.length} 条有序链要两两配对，预计产生 ${Math.ceil(level.length / 2)} 条新链；轮数增加后树高增加一层。`,
      codeLines: { py: [6], js: [5] },
      variables: [
        { name: "轮次", value: String(round), changed: true },
        { name: "当前链数", value: String(level.length), changed: true }
      ],
      visual: buildMergeTree(treeNodes.slice()),
      invariant: "不变量：本层的链都已有序。"
    });
    for (let i = 0; i < level.length; i += 2) {
      const a = level[i];
      const b = level[i + 1];
      if (!b) {
        nextLevel.push(a);
        push({
          title: `第 ${round} 轮：${a.id} 轮空`,
          description: `${a.id} 没有配对对象，直接进入下一轮；它的长度 ${a.values.length} 保持不变。`,
          codeLines: { py: [4], js: [4] },
          variables: [
            { name: "轮空", value: a.id, changed: true }
          ],
          visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === a.id ? "swap" : node.state }))),
          invariant: "不变量：轮空链表仍有序。"
        });
        continue;
      }
      const merged = mergeAll([a.values, b.values]);
      const id = `M${round}-${i / 2}`;
      const mergeFrame = {
        title: `第 ${round} 轮：合并 ${a.id}（${a.values.length}）与 ${b.id}（${b.values.length}）`,
        description: `两条链表分别有 ${a.values.length} 和 ${b.values.length} 个节点；合并后得到 ${merged.length} 个节点，仍保持升序。`,
        codeLines: { py: [4, 5], js: [4, 5] },
        variables: [
          { name: "左", value: a.id, changed: true },
          { name: "右", value: b.id, changed: true }
        ],
        visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === a.id || node.id === b.id ? "active" : node.state }))),
        invariant: "不变量：待合并的两条链各自有序。"
      };
      if (!quizUsed) {
        quizUsed = true;
        mergeFrame.quizPrompt = {
          question: `分治这一轮要合并 ${a.id} 与 ${b.id}，为什么不直接一条条顺序合并？`,
          options: ["两两合并每层总代价 O(N)，总 O(N log K)", "两两合并不需要比较", "顺序合并空间更大"],
          answerIndex: 0,
          explanation: "分治每层只扫 N 个节点、共 log K 层；顺序合并会让长链被反复扫描。"
        };
      }
      push(mergeFrame);
      treeNodes.forEach((node) => {
        if (node.id === a.id || node.id === b.id) {
          node.parentId = id;
          node.state = "done";
        }
      });
      treeNodes.push({
        id,
        label: `${id}: [${merged.join(",")}]`,
        parentId: null,
        state: "swap"
      });
      push({
        title: `得到 ${id}：[${merged.join(",")}]`,
        description: `合并结果 ${id} 长度 ${merged.length}，它是下一轮的输入；树中 ${a.id} 与 ${b.id} 的父节点都指向它。`,
        codeLines: { py: [5], js: [5] },
        variables: [
          { name: "新链表", value: id, changed: true },
          { name: "长度", value: String(merged.length), changed: true }
        ],
        visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === id ? "active" : node.state }))),
        invariant: "不变量：内部节点是其两个子节点合并后的有序链。"
      });
      nextLevel.push({ id, values: merged });
    }
    level = nextLevel;
    round += 1;
  }

  push({
    title: "确认树根",
    description: `归并树只剩一个根节点 ${level[0].id}，它覆盖全部 ${level[0].values.length} 个节点；没有其它未合并的链，树高 ${Math.ceil(Math.log2(Math.max(1, lists.length)))} 层。`,
    codeLines: { py: [5], js: [5] },
    variables: [
      { name: "根", value: level[0].id, changed: true },
      { name: "覆盖节点", value: String(level[0].values.length), changed: true }
    ],
    visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === level[0].id ? "active" : node.state }))),
    invariant: "不变量：根包含所有节点。"
  });

  push({
    title: "结束：根节点就是答案",
    description: `只剩 1 条链表 [${level[0].values.join("→")}]，共 ${level[0].values.length} 个节点；归并树根即最终合并结果。`,
    codeLines: { py: [6], js: [6] },
    variables: [
      { name: "根", value: level[0].id, changed: true },
      { name: "结果", value: level[0].values.join("→"), changed: true }
    ],
    visual: buildMergeTree(treeNodes.map((node) => Object.assign({}, node, { state: node.id === level[0].id ? "active" : node.state }))),
    invariant: "终止：根节点包含全部节点且有序。"
  });

  return steps;
}

const TRACE_CODE_PY = `import heapq
def merge_k_lists(lists):
    heap = []
    for i, node in enumerate(lists):
        if node:
            heapq.heappush(heap, (node.val, i, node))
    dummy = ListNode(0)
    tail = dummy
    while heap:
        val, i, node = heapq.heappop(heap)
        tail.next = node
        tail = tail.next
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    return dummy.next`;

const TRACE_CODE_JS = `function mergeKLists(lists) {
  const heap = new MinHeap();
  lists.forEach((node, i) => {
    if (node) heap.push({ val: node.val, i, node });
  });
  const dummy = new ListNode(0);
  let tail = dummy;
  while (heap.size() > 0) {
    const { i, node } = heap.pop();
    tail.next = node;
    tail = tail.next;
    if (node.next) {
      heap.push({ val: node.next.val, i, node: node.next });
    }
  }
  return dummy.next;
}`;

const CONTRAST_CODE_PY = `def merge_two(a, b):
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
    return dummy.next

def merge_k_lists(lists):
    result = None
    for node in lists:
        result = merge_two(result, node)
    return result`;

const CONTRAST_CODE_JS = `function mergeTwo(a, b) {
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
}
function mergeKLists(lists) {
  let result = null;
  for (const node of lists) result = mergeTwo(result, node);
  return result;
}`;

const VARIANT_CODE_PY = `def merge_k(lists):
    if not lists:
        return None
    while len(lists) > 1:
        merged = []
        for i in range(0, len(lists), 2):
            a = lists[i]
            b = lists[i + 1] if i + 1 < len(lists) else None
            merged.append(merge_two(a, b))
        lists = merged
    return lists[0]`;

const VARIANT_CODE_JS = `function mergeK(lists) {
  if (lists.length === 0) return null;
  while (lists.length > 1) {
    const merged = [];
    for (let i = 0; i < lists.length; i += 2) {
      const a = lists[i];
      const b = i + 1 < lists.length ? lists[i + 1] : null;
      merged.push(mergeTwo(a, b));
    }
    lists = merged;
  }
  return lists[0];
}`;

const PROBLEM_DATA = {
  id: "lc0023",
  number: 23,
  order: 34,
  title: "合并 K 个升序链表",
  difficulty: "困难",
  categoryId: "linked-list",
  estimatedTime: "50~80 分钟",
  signals: ["K 路合并", "小顶堆", "分治归并", "优先队列"],
  tags: ["链表", "堆", "分治", "优先队列"],
  relatedTopicIds: ["03-linked-list", "10-heap"],
  primaryVisualizer: "hybrid-structure",
  secondaryVisualizers: ["linked-list", "tree"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0023",
  hrefHot: "problem.html?id=lc0023",
  dataFile: "hot100/data/lc0023.js",
  oneLiner: "把小顶堆放上每条链表的当前头，反复取堆顶最小节点接到结果链，K 路归并只需 O(N log K)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你 K 条已经升序排列的单链表，请把它们合并成一条升序链表，返回合并后的头节点。</p><p>K 条链表可能有空链，也可能 K 为 0；节点总数为 N。最直接的思路是每次从 K 个头里找最小，但 K 大时线性找最小会退化成 O(N·K)。</p><p>用小顶堆维护这 K 个头，取最小变成 O(log K)，总时间 O(N log K)；也可以两两合并或分治归并，达到相近甚至更优的常数。</p>",
    examples: [
      {
        input: "lists = [[1,4,5],[1,3,4],[2,6]]",
        output: "[1,1,2,3,4,4,5,6]",
        explanation:
          "三个头 1、1、2 中取 1（L0），L0 变成 4；再取 1（L1），L1 变成 3；依此类推，最终全部 8 个节点有序。"
      },
      {
        input: "lists = []",
        output: "[]",
        explanation: "没有任何链表，直接返回空。"
      },
      {
        input: "lists = [[]]",
        output: "[]",
        explanation: "只有一条空链表，合并结果仍为空。"
      }
    ],
    constraints: [
      "k == lists.length，0 <= k <= 10^4：K 可能很大，所以要避免每步线性扫描 K 个头。",
      "0 <= lists[i].length <= 500：单条链表最多 500 个节点，总和可能很大。",
      "-10^4 <= lists[i][j] <= 10^4：值可为负、可重复，堆比较需稳定处理相等值。",
      "lists[i] 按升序排列：这是能用堆/归并的前提，否则必须先排序。",
      "总节点数在 32 位整数范围内：总时间复杂度按 N 计。"
    ],
    terms: [
      "K 路合并：同时合并 K 条有序链。",
      "小顶堆：堆顶始终是最小元素。",
      "堆顶：当前 K 个头中的最小值。",
      "分治归并：两两合并、层层减半。",
      "dummy：结果链的固定入口。"
    ]
  },

  hints: [
    "识别题型：题目是“K 条有序链表合并成一条”，每条链只能顺序访问；看到“K 路 + 每次取最小”，第一反应是小顶堆或分治归并。",
    "找不变量：堆中始终包含每条非空链表的一个头节点，且堆顶是全体头中的最小值；结果链前缀是已取出的最小若干个节点且有序。",
    "选数据结构：堆里存 (值, 链表下标, 节点) 三元组，相等值时按下标打破平局；每次弹出后只把该链表的后继入堆，保证堆大小不超过 K。"
  ],

  analogyHtml:
    "<p>生活类比：K 个窗口各自排着一条有序的队伍，你要把所有队伍按号码顺序合成一条大队。每个窗口只露出当前排在最前面的人；你从 K 个窗口号码牌里挑最小的那个叫出来，然后那个窗口的下一个人补上号码牌。用小顶堆管理号码牌，就不需要每次都把 K 个号码看一遍。</p><p>另一种做法是把相邻两个窗口先合成一个，再两两合成，像淘汰赛一样层层归并，最后只剩一个窗口。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每步线性扫 K 个头</div><div class=\"compare-body\"><ul><li>每次从 K 个头里找最小：O(K)，共 N 步，总时间 O(N·K)。</li><li>K 接近 N 时退化到 O(N²)。</li></ul><div class=\"compare-highlight\">冗余来源：上一步的最小值信息没有被保留，每次都要重新比较全部头。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：小顶堆 / 分治归并</div><div class=\"compare-body\"><ul><li>堆：每次 O(log K)，总时间 O(N log K)，额外空间 O(K)。</li><li>分治：两两合并，总时间 O(N log K)，额外空间 O(log K) 递归栈。</li></ul><div class=\"compare-highlight\">优化依据：只需维护 K 个候选头，取最小和插入后继都是对数代价。</div></div></div>",

  insightHtml:
    "<p>状态定义：堆 H 保存每条非空链表的当前头，元素为 (val, listIndex, node)；结果链 result 已包含全局最小的若干个节点。</p><p>转移：弹出 H 的堆顶 x，接到 result 末尾；若 x.node.next 非空，把 (next.val, listIndex, next) 入堆。堆大小始终不超过 K。</p><p>为什么正确：每条链表内部升序，所以未取出的最小值一定在某个链表头；堆包含所有链表头，堆顶就是全局最小值。每次取走最小值后，只用它的后继替换它，堆仍然包含所有链表头。</p><p>终止：堆为空时所有链表都已耗尽，result 包含全部节点且有序。</p>",

  proofHtml:
    "<p>初始化：把所有非空链表的头入堆，堆顶是这些头中的最小值；result 为空，不变量成立。</p><p>保持：设当前堆顶为 m。因为每条未取出的节点都不小于所在链表的头，而所有头都在堆中，所以 m 是全部未取节点中的最小值。把 m 接到 result 后，result 仍有序；若 m 有后继，用后继替换 m，该链表仍有一个头在堆中。其它链表不受影响。</p><p>终止：每条链表取完一个节点就少一个，最终堆为空；此时没有未取节点，result 有序且完整，返回 dummy.next。</p>",

  walkthroughHtml:
    "<p>以 lists=[[1,4,5],[1,3,4],[2,6]] 为例：</p><ol><li>入堆：1(L0)、1(L1)、2(L2)，堆顶是 1(L0)。</li><li>弹出 1(L0)，结果 [1]；L0 后继 4 入堆，堆为 1(L1)、2(L2)、4(L0)。</li><li>弹出 1(L1)，结果 [1,1]；L1 后继 3 入堆，堆为 2(L2)、3(L1)、4(L0)。</li><li>弹出 2(L2)，结果 [1,1,2]；L2 后继 6 入堆，堆为 3(L1)、4(L0)、6(L2)。</li><li>弹出 3(L1)，结果 [1,1,2,3]；L1 后继 4 入堆。</li><li>依次弹出 4(L0)、4(L1)、5(L0)、6(L2)，结果 [1,1,2,3,4,4,5,6]。</li></ol>",

  complexity: {
    time: "O(N log K)",
    space: "O(K)",
    best: "O(N log K)",
    worst: "O(N log K)",
    amortized: "O(N log K)",
    reason:
      "每个节点入堆、出堆各一次，堆大小不超过 K，单次操作 O(log K)，共 N 个节点，所以 O(N log K)。额外空间是堆中的 K 个头（以及结果指针），为 O(K)；分治写法的额外空间是 O(log K) 递归栈，逐两两合并则是 O(1) 指针但常数更大。",
    prerequisites: ["每条链表升序", "能比较节点值", "堆或归并可增量维护"],
    signals: ["K 路合并", "小顶堆", "分治", "优先队列"]
  },

  figures: [
    {
      id: "fig-heap-kway",
      title: "小顶堆 K 路合并：堆顶就是下一个输出",
      instruction:
        "点击堆顶、堆数组、链表头与结果链热点；切换“堆快照 / 弹出与补位”视角，观察堆大小如何始终不超过 K。",
      caption: "弹出最小值后只用它的后继补位，堆里始终每条非空链一个代表。",
      svgModes: [
        {
          id: "mode-heap-snapshot",
          label: "堆快照：3 条链表 3 个候选",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="堆快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">K=3：堆中恰好 3 个头，堆顶最小</text>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="200" cy="110" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="200" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <text x="200" y="152" text-anchor="middle" font-size="11" fill="var(--text-secondary)">堆顶 L0</text>
  </g>
  <g data-hotspot="hs-child1" tabindex="0">
    <circle cx="130" cy="220" r="22" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="130" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">1</text>
    <text x="130" y="258" text-anchor="middle" font-size="11" fill="var(--text-secondary)">L1</text>
  </g>
  <g data-hotspot="hs-child2" tabindex="0">
    <circle cx="270" cy="220" r="22" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="270" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">2</text>
    <text x="270" y="258" text-anchor="middle" font-size="11" fill="var(--text-secondary)">L2</text>
  </g>
  <g data-hotspot="hs-array" tabindex="0">
    <rect x="380" y="90" width="320" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="540" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">堆数组：[1(L0), 1(L1), 2(L2)]</text>
  </g>
      <g data-hotspot="hs-tie" tabindex="0">
    <rect x="380" y="156" width="320" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="540" y="183" text-anchor="middle" font-size="13" fill="var(--text-primary)">相等时比链表下标：L0 先于 L1</text>
  </g>
  <g data-hotspot="hs-result" tabindex="0">
    <rect x="380" y="222" width="320" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="540" y="249" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果链：已弹出的最小值</text>
  </g>
  <g data-hotspot="hs-size" tabindex="0">
    <rect x="60" y="300" width="640" height="30" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="320" text-anchor="middle" font-size="12" fill="var(--text-primary)">堆大小 ≤ K：每条非空链表只放一个头，不会爆炸</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "堆顶：全局最小头",
              detail:
                "堆顶 1 来自 L0，是所有链表头中的最小值；它一定是下一个要输出的节点，因为每条链表内部升序，后面的节点只会更大。"
            },
            {
              id: "hs-child1",
              title: "孩子：1 来自 L1",
              detail:
                "L1 的头也是 1，与堆顶相等；堆按值和链表下标比较，L0 先出，L1 紧随其后，这样相等值的输出顺序稳定。堆不保证兄弟之间有序。"
            },
            {
              id: "hs-child2",
              title: "孩子：2 来自 L2",
              detail:
                "L2 的头是 2，比 1 大，所以排在堆的更深层；堆只保证父节点不大于孩子，并不保证整体有序。它只在父节点被弹出后才可能上浮到根。"
            },
            {
              id: "hs-array",
              title: "堆数组表示",
              detail:
                "堆用数组存储：下标 i 的孩子是 2i+1 与 2i+2，父节点是 (i-1)/2；入堆上浮、出堆下沉都只走一条路径，代价 O(log K)。数组长度就是堆大小，不需要链表指针。"
            },
            {
              id: "hs-tie",
              title: "相等值怎么办",
              detail:
                "比较时先比 val，相等再比链表下标；这样相同值不会在堆里反复交换，输出顺序也可预测，便于调试与稳定合并。"
            },
            {
              id: "hs-result",
              title: "结果链",
              detail:
                "每次弹出堆顶就把它接到结果链尾部；结果链前缀始终是全局最小的若干个节点，并且保持非降序。"
            },
            {
              id: "hs-size",
              title: "堆大小上界",
              detail:
                "每条非空链表在堆里恰好一个头，所以堆大小不超过 K；弹出后立刻用后继补位，大小不会增长，空间 O(K)。"
            }
          ]
        },
        {
          id: "mode-pop-push",
          label: "弹出与补位：一次操作两步",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="弹出与补位">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">pop 最小值 → push 它的后继</text>
  <g data-hotspot="hs-pop" tabindex="0">
    <rect x="60" y="80" width="620" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">① 弹出堆顶 1(L0)，接到结果链；堆大小 K → K-1</text>
  </g>
  <g data-hotspot="hs-push" tabindex="0">
    <rect x="60" y="142" width="620" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="170" text-anchor="middle" font-size="13" fill="var(--text-primary)">② L0 的后继 4 入堆；堆大小 K-1 → K</text>
  </g>
  <g data-hotspot="hs-sift" tabindex="0">
    <rect x="60" y="204" width="620" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="232" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ 新元素上浮：与父节点比较，最多 log K 层</text>
  </g>
  <g data-hotspot="hs-empty" tabindex="0">
    <rect x="60" y="266" width="620" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">若后继为空则只弹出：堆逐渐变小，最后为空结束</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pop",
              title: "① 弹出堆顶",
              detail:
                "堆顶是最小头，弹出后接到结果链；为了保持完全二叉树形状，通常把最后一个元素放到根再下沉，而不是直接删除根。"
            },
            {
              id: "hs-push",
              title: "② 后继补位",
              detail:
                "被弹出的节点来自某条链表，它的后继一定不小于它；把后继入堆，该链表仍有一个代表，堆大小恢复为 K。"
            },
            {
              id: "hs-sift",
              title: "③ 上浮 / 下沉",
              detail:
                "入堆时与父节点比较，比父小就交换上浮；出堆时根与孩子中较小者交换下沉。两条路径长度都不超过树高 log K。"
            },
            {
              id: "hs-empty",
              title: "堆空的时刻",
              detail:
                "当所有链表都耗尽，堆为空，循环结束；结果链已包含全部节点，直接返回 dummy.next 即可。结束前记得返回 dummy 的下一个节点。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "heap", label: "小顶堆" },
        { name: "result", label: "结果链" }
      ]
    },
    {
      id: "fig-merge-tree",
      title: "分治归并树 vs 逐两两合并",
      instruction:
        "点击叶子、内部节点、轮空节点与根热点；切换“归并树 / 顺序合并”视角，再拖动滑杆对比合并前后的链表集合。",
      caption: "分治让每层总工作量 O(N)，共 log K 层；顺序合并则是 1+2+… 的累积。",
      svgModes: [
        {
          id: "mode-tree",
          label: "归并树：两两配对",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="归并树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">K=4：第 1 轮两对，第 2 轮一个根</text>
  <g data-hotspot="hs-leaf" tabindex="0">
    <rect x="60" y="250" width="140" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="130" y="273" text-anchor="middle" font-size="12" fill="var(--text-primary)">L0 / L1 / L2 / L3</text>
  </g>
  <g data-hotspot="hs-level1" tabindex="0">
    <rect x="240" y="170" width="140" height="36" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="310" y="193" text-anchor="middle" font-size="12" fill="var(--text-primary)">M01 / M23</text>
  </g>
  <g data-hotspot="hs-root2" tabindex="0">
    <rect x="420" y="90" width="140" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="490" y="113" text-anchor="middle" font-size="12" fill="var(--text-primary)">根：全部</text>
  </g>
  <g data-hotspot="hs-odd" tabindex="0">
    <rect x="580" y="170" width="120" height="36" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="640" y="193" text-anchor="middle" font-size="12" fill="var(--text-primary)">奇数时轮空</text>
  </g>
  <g data-hotspot="hs-depth" tabindex="0">
    <rect x="60" y="310" width="640" height="26" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="328" text-anchor="middle" font-size="11" fill="var(--text-primary)">树高 ceil(log2 K)：每层总节点数 N，总时间 O(N log K)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-leaf",
              title: "叶子：原始链表",
              detail:
                "每条链表是一个叶子，长度为该链节点数；叶子本身有序，是分治的最小单元。空链表叶子长度为 0，不影响合并。"
            },
            {
              id: "hs-level1",
              title: "第 1 轮：两两合并",
              detail:
                "L0 与 L1 合成 M01，L2 与 L3 合成 M23；每条新链长度是两者之和，条数减半。同层的合并互不依赖，理论上可以并行执行，这也是分治的并行优势。"
            },
            {
              id: "hs-root2",
              title: "根：最终答案",
              detail:
                "下一轮 M01 与 M23 合成根，根包含全部节点且有序；分治结束时只剩一个节点，直接返回它。返回根即可代表全部节点。"
            },
            {
              id: "hs-odd",
              title: "奇数轮空",
              detail:
                "如果 K 是奇数，最后一条链表没有配对对象，直接进入下一轮；轮空不增加任何合并代价。轮空节点直接晋升，不会丢失。"
            },
            {
              id: "hs-depth",
              title: "复杂度账本",
              detail:
                "每层所有合并加起来只遍历 N 个节点，树高约 log2 K，所以总时间 O(N log K)；递归栈或迭代层数也是 O(log K)。每个节点恰好被合并 log K 次。"
            }
          ]
        },
        {
          id: "mode-sequential",
          label: "顺序合并：1+2+… 的代价",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="顺序合并">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">result = merge(result, Li) 逐个累积</text>
  <g data-hotspot="hs-seq1" tabindex="0">
    <rect x="60" y="80" width="620" height="42" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="106" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 1 次：合并 L0 → 长度 n0</text>
  </g>
  <g data-hotspot="hs-seq2" tabindex="0">
    <rect x="60" y="134" width="620" height="42" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="160" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 2 次：合并 L1 → 长度 n0+n1</text>
  </g>
  <g data-hotspot="hs-seq3" tabindex="0">
    <rect x="60" y="188" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="214" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 3 次：合并 L2 → 长度 n0+n1+n2</text>
  </g>
  <g data-hotspot="hs-seq-cost" tabindex="0">
    <rect x="60" y="252" width="620" height="42" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="278" text-anchor="middle" font-size="12" fill="var(--text-primary)">最坏 O(N·K)：前面的长链被反复扫描</text>
  </g>
  <g data-hotspot="hs-seq-space" tabindex="0">
    <rect x="60" y="306" width="620" height="28" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="324" text-anchor="middle" font-size="11" fill="var(--text-primary)">空间 O(1)：只改指针，不建新节点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-seq1",
              title: "第 1 次合并",
              detail:
                "result 初始为空，第一次直接得到 L0；此后每次都要把越来越长的 result 与下一条链表重新扫一遍。第一次合并其实只是赋值。"
            },
            {
              id: "hs-seq2",
              title: "第 2 次合并",
              detail:
                "result 长度 n0，与 L1 合并成 n0+n1；L1 的每个节点最多被比较一次，但 result 的节点又被扫了一次。结果越长，后续每次合并的扫描代价越大。"
            },
            {
              id: "hs-seq3",
              title: "第 3 次合并",
              detail:
                "result 已经是 n0+n1，再与 L2 合并；越靠后的链表，前面的长链被重复扫描的次数越多。这就是顺序合并最坏情况的来源。"
            },
            {
              id: "hs-seq-cost",
              title: "最坏代价",
              detail:
                "如果每条链表长度相近，总工作量约为 N·K/2；K 很大时远慢于分治或堆的 O(N log K)。K 大时与堆的差距非常明显，应该改用堆或分治。"
            },
            {
              id: "hs-seq-space",
              title: "空间优势",
              detail:
                "顺序合并只改 next 指针，不需要堆或递归，额外空间 O(1)；这是它在 K 很小时的实用优势。不需要堆数组或递归栈。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "K 条链表",
        afterLabel: "合并后",
        sliderLabel: "拖动滑杆查看多条链表合并成一条",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合并前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">L0: 1 → 4 → 5</text><text x=\"380\" y=\"176\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">L1: 1 → 3 → 4</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">L2: 2 → 6</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"合并后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"176\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">1 → 1 → 2 → 3 → 4 → 4 → 5 → 6</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "tree", label: "归并树" },
        { name: "seq", label: "顺序合并" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-heap",
      title: "主解法：小顶堆 K 路归并",
      kind: "trace",
      visualizerType: "hybrid-structure",
      summary:
        "本场景用三个面板同步展示小顶堆、各链表当前头和合并结果：先把 K 个头入堆，再反复弹出堆顶、接到结果链、把后继入堆。每一帧显示堆数组、堆顶来源与结果长度，并同步高亮 Python / JS 代码行。",
      presets: [
        { label: "常规：三条链表", value: "1,4,5;1,3,4;2,6", explanation: "8 个节点，堆大小最多 3。" },
        { label: "边界：三个单节点", value: "1;2;3", explanation: "每个链表只有一个节点，弹出后不必补位。" },
        { label: "反直觉：K=5 递减头", value: "5;4;3;2;1", explanation: "链表头看起来递减，但堆每次只取全局最小。" }
      ],
      inputHint: {
        hint: "用分号分隔链表、逗号分隔节点值，例如：1,4,5;1,3,4;2,6",
        placeholder: "例如: 1,4,5;1,3,4;2,6",
        example: "1;2;3",
        limits: `1~${MAX_LISTS} 条链表、节点总数 1~${MAX_TOTAL}；允许空链表段（如 1,2;;3），但至少要有 1 个节点。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "1": "堆模块。",
          "2": "合并函数。",
          "3": "空堆。",
          "4": "枚举每条链表。",
          "5": "只处理非空头。",
          "6": "头入堆。",
          "7": "dummy 结果入口。",
          "8": "结果尾指针。",
          "9": "堆非空就继续。",
          "10": "弹出最小头。",
          "11": "接到结果链。",
          "12": "尾指针前进。",
          "13": "还有后继。",
          "14": "后继入堆。",
          "15": "返回结果头。"
        },
        js: {
          "2": "小顶堆实例。",
          "3": "枚举链表。",
          "4": "非空头入堆。",
          "5": "结束枚举。",
          "6": "dummy 入口。",
          "7": "结果尾。",
          "8": "堆非空。",
          "9": "弹出最小。",
          "10": "接到结果。",
          "11": "尾前进。",
          "12": "有后继。",
          "13": "后继入堆。",
          "15": "循环结束。",
          "16": "返回结果头。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：堆中包含每条非空链表的一个头，堆顶是全局最小；结果链前缀有序且为全局最小的若干个节点。",
      quizPromptCount: 2,
      ariaLabel: "合并 K 个链表主场景：小顶堆、链表头与结果链三个面板随弹出和补位同步变化。"
    },
    {
      id: "scene-contrast-sequential",
      title: "对照：逐两两合并（顺序归并）",
      kind: "contrast",
      visualizerType: "linked-list",
      summary:
        "本场景把第 i 条链表依次并入 result：每次用双指针比较两段头，较小者接到合并段。它代码短、额外空间 O(1)，但前面的长链会被反复扫描，最坏 O(N·K)，用来对比堆和分治的效率。",
      presets: [
        { label: "常规：三条链表", value: "1,4,5;1,3,4;2,6", explanation: "result 依次变长。" },
        { label: "边界：两条单节点", value: "1;2", explanation: "只合并一次。" },
        { label: "反直觉：K=4 短链", value: "5;4;3;2", explanation: "顺序合并时每次都要重扫前面的结果。" }
      ],
      inputHint: {
        hint: "用分号分隔链表、逗号分隔节点值",
        placeholder: "例如: 1,4,5;1,3,4;2,6",
        example: "5;4;3;2",
        limits: `1~${MAX_LISTS} 条链表、节点总数 1~${MAX_TOTAL}；空链表段会被跳过。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "1": "合并两条有序链。",
          "2": "dummy 入口。",
          "3": "尾指针。",
          "4": "两段都非空。",
          "5": "比较头值。",
          "6": "接左节点。",
          "7": "左前进。",
          "9": "接右节点。",
          "10": "右前进。",
          "11": "尾前进。",
          "12": "剩余段整体接上。",
          "13": "返回合并头。",
          "15": "K 路合并。",
          "16": "空结果。",
          "17": "逐条链表。",
          "18": "两两合并。",
          "19": "返回结果。"
        },
        js: {
          "1": "合并两条链。",
          "2": "dummy。",
          "3": "尾指针。",
          "4": "两段都非空。",
          "5": "比较头值。",
          "6": "接左。",
          "7": "左前进。",
          "9": "接右。",
          "10": "右前进。",
          "12": "尾前进。",
          "14": "接剩余段。",
          "15": "返回。",
          "17": "K 路合并。",
          "18": "空结果。",
          "19": "逐条合并。",
          "20": "返回结果。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：result 包含已处理链表的全部节点且有序；两段合并时只比较当前头部。",
      quizPromptCount: 1,
      ariaLabel: "顺序归并对照场景：结果链、左段与右段在同一行链表上联动，双指针逐个取用。"
    },
    {
      id: "scene-variant-divide",
      title: "变式：分治归并树，层层减半",
      kind: "variant",
      visualizerType: "tree",
      summary:
        "本场景把 K 条链表画成归并树的叶子，每轮相邻两两合并生成父节点，奇数时最后一条轮空，直到只剩根节点。它展示分治的配对顺序与轮空规则，并与堆的“每次取一个”形成对照。",
      presets: [
        { label: "常规：三条链表", value: "1,4,5;1,3,4;2,6", explanation: "第 1 轮一对 + 一个轮空，第 2 轮合成根。" },
        { label: "边界：两条链表", value: "1;2", explanation: "一轮合并成根，树高 1。" },
        { label: "反直觉：五条链表", value: "5;4;3;2;1", explanation: "两轮配对，多次出现轮空。" }
      ],
      inputHint: {
        hint: "用分号分隔链表、逗号分隔节点值",
        placeholder: "例如: 1,4,5;1,3,4;2,6",
        example: "5;4;3;2;1",
        limits: `1~${MAX_LISTS} 条链表、节点总数 1~${MAX_TOTAL}；树高约 log2 K。`
      },
      parseInput,
      code: { py: VARIANT_CODE_PY, js: VARIANT_CODE_JS },
      lineNotes: {
        py: {
          "1": "分治合并。",
          "2": "没有链表。",
          "3": "返回空。",
          "4": "多于一条就继续。",
          "5": "本轮结果。",
          "6": "每两条一组。",
          "7": "左链。",
          "8": "右链可能不存在。",
          "9": "合并后放入下一轮。",
          "10": "更新链表数组。",
          "11": "返回根。"
        },
        js: {
          "1": "分治合并。",
          "2": "没有链表返回空。",
          "3": "多于一条。",
          "4": "本轮结果。",
          "5": "每两条一组。",
          "6": "左链。",
          "7": "右链。",
          "8": "合并入下一轮。",
          "9": "更新数组。",
          "11": "返回根。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText:
        "不变量：每轮结束后链表条数减半；每个内部节点是其子树全部节点的有序合并。",
      quizPromptCount: 1,
      ariaLabel: "分治归并树变式场景：叶子与内部节点逐层生成，轮空节点高亮显示。"
    }
  ],

  pitfalls: [
    {
      title: "堆里存节点却不存链表下标",
      badHtml: "<p>错误做法：只把节点值入堆，弹出后不知道来自哪条链表。</p>",
      goodHtml: "<p>正确做法：堆元素带链表下标 i，弹出后才知道该把哪个后继入堆。</p>",
      badCode: "heapq.heappush(heap, node.val)",
      goodCode: "heapq.heappush(heap, (node.val, i, node))",
      why: "合并需要沿原链表前进；没有来源下标就无法找到后继，只能重新扫描。"
    },
    {
      title: "堆元素比较到节点对象",
      badHtml: "<p>错误做法：元组 (val, node) 在值相等时比较节点对象，Python 会抛 TypeError。</p>",
      goodHtml: "<p>正确做法：加入唯一的链表下标 i，元组变成 (val, i, node)。</p>",
      badCode: "heapq.heappush(heap, (node.val, node))",
      goodCode: "heapq.heappush(heap, (node.val, i, node))",
      why: "值相等时元组会继续比较下一项；节点对象不可比较，必须用下标打破平局。"
    },
    {
      title: "空链表也入堆",
      badHtml: "<p>错误做法：不判断 node 是否为空就入堆。</p>",
      goodHtml: "<p>正确做法：if node: 才入堆；空链表不占堆。</p>",
      badCode: "for node in lists:\n    heapq.heappush(heap, (node.val, node))",
      goodCode: "for i, node in enumerate(lists):\n    if node:\n        heapq.heappush(heap, (node.val, i, node))",
      why: "访问空节点的 val 会直接抛异常；而且空链表本来就没有候选。"
    }
  ],

  interview: [
    {
      question: "堆和分治两种解法的复杂度与取舍？",
      answer:
        "都是 O(N log K)。堆的额外空间 O(K)，实现短、适合流式合并（链表源源不断到来也能处理）；分治额外空间 O(log K) 递归栈，缓存友好、常数更小。K 很小用顺序合并 O(1) 空间也够用。",
      followUp: "如果是数据流，只能看到不断到来的链表头，选哪种？"
    },
    {
      question: "为什么堆里每条链表只需要一个头？",
      answer:
        "每条链表内部升序，所以该链未取出的最小值就是它的头；弹出头之后，新的最小值是后继。因此每条链表只需一个代表，堆大小不超过 K。",
      followUp: "如果链表不是升序，这个结论还成立吗？"
    },
    {
      question: "K=0 或全是空链表时怎么处理？",
      answer:
        "初始化时堆为空，循环不执行，直接返回 dummy.next（null）；不需要特判。若题目要求返回 null，这个流程自然满足。",
      followUp: "dummy 节点在返回前需要断开吗？"
    }
  ],

  quiz: [
    {
      question: "小顶堆 K 路合并的时间复杂度是？",
      options: ["O(N log K)", "O(N·K)", "O(K²)"],
      answerIndex: 0,
      explanation: "每个节点进出堆各一次，堆大小 K，单次 O(log K)。"
    },
    {
      question: "堆中元素的比较键通常怎么设计？",
      options: ["(节点值, 链表下标)", "只比较节点对象", "只比较链表长度"],
      answerIndex: 0,
      explanation: "值相等时需要下标打破平局，避免比较不可比较的节点对象。"
    },
    {
      question: "弹出堆顶后为什么要立刻补入它的后继？",
      options: ["保证该链表仍有代表在堆中", "让堆变大", "为了删除链表"],
      answerIndex: 0,
      explanation: "每条非空链表需要一个头在堆中，否则后继节点永远取不到。"
    },
    {
      question: "分治归并相比顺序合并的优势是？",
      options: ["避免长链被反复扫描", "不需要比较", "额外空间一定更小"],
      answerIndex: 0,
      explanation: "分治每层总工作量 O(N)，共 log K 层；顺序合并会重复扫描前面的结果。"
    }
  ],

  relatedProblems: [
    { id: "lc0148", reason: "排序链表的归并合并是本题目两两合并的基础。" },
    { id: "lc0025", reason: "K 个一组翻转链表同样需要分组的断开与重连。" },
    { id: "lc0215", reason: "堆的弹出/入堆操作与 Top K 问题相通，可对照练习。" }
  ],

  relatedTopicIds: ["03-linked-list", "10-heap"]
};

export default PROBLEM_DATA;
