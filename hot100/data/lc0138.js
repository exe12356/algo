/* ==========================================================================
   hot100/data/lc0138.js — LeetCode 138：随机链表的复制（中等，链表 / 哈希）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 10;

function fail(message) {
  return { ok: false, error: message };
}

/** 解析整数列表；返回 { nums } 或 { error }。 */
function parseIntList(text) {
  const parts = text.split(",");
  const nums = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") return { error: "检测到空项（连续逗号或末尾逗号），请把每个值写完整。" };
    if (!/^-?\d+$/.test(token)) return { error: `“${token}” 不是合法整数，请用逗号分隔整数。` };
    const value = Number(token);
    if (!Number.isSafeInteger(value)) return { error: `值 ${token} 超出安全整数范围。` };
    nums.push(value);
  }
  return { nums };
}

/**
 * 解析 "节点值|random 下标"，例如 "7,13,11,10,1|0,3,1,0,4"。
 * random 用 -1 表示 null；两部分长度必须一致。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return fail("请输入“节点值|random 下标”，例如：7,13,11,10,1|0,3,1,0,4");
    }
    const text = String(raw).trim();
    if (text === "") {
      return fail("输入不能为空，请按“节点值|random 下标”书写，例如：7,13,11,10,1|0,3,1,0,4");
    }
    if (text.length > 400) return fail(`输入过长，请最多输入 ${MAX_NODES} 个节点。`);
    const normalized = text.replace(/，/g, ",").replace(/\s+/g, "");
    const parts = normalized.split("|");
    if (parts.length !== 2) return fail("请用 | 分隔节点值与 random 下标，例如：7,13|0,-1");
    const valuePart = parseIntList(parts[0]);
    if (valuePart.error) return fail(valuePart.error);
    const randomPart = parseIntList(parts[1]);
    if (randomPart.error) return fail(randomPart.error);
    const values = valuePart.nums;
    const random = randomPart.nums;
    if (values.length === 0) return fail("链表至少需要 1 个节点。");
    if (values.length > MAX_NODES) return fail(`节点数 ${values.length} 超过动画上限 ${MAX_NODES}。`);
    if (random.length !== values.length) {
      return fail(`random 下标个数 ${random.length} 与节点数 ${values.length} 不一致。`);
    }
    for (let i = 0; i < random.length; i += 1) {
      if (random[i] < -1 || random[i] >= values.length) {
        return fail(`random[${i}]=${random[i]} 越界：只能是 -1 或 0~${values.length - 1}。`);
      }
    }
    return { ok: true, data: { values, random } };
  } catch (error) {
    return fail("输入格式有误，请按“节点值|random 下标”书写。");
  }
}

/** hybrid-structure 载荷：原链表、哈希映射、新链表三个面板 + 跨面板连线。 */
function buildCloneVisual(values, random, opts) {
  const o = opts || {};
  const mapSize = o.mapSize === undefined ? 0 : o.mapSize;
  const cloneCount = o.cloneCount === undefined ? 0 : o.cloneCount;
  const curr = o.curr;

  const originalItems = values.map((value, index) => ({
    id: `o${index}`,
    label: `${value}`,
    value,
    state: index === curr ? "active" : index < (o.scanned === undefined ? 0 : o.scanned) ? "done" : "idle",
    badge: random[index] === -1 ? "r:null" : `r:${random[index]}`
  }));

  const mapItems = [];
  for (let i = 0; i < mapSize; i += 1) {
    mapItems.push({
      id: `m${i}`,
      label: `${i}→${i}'`,
      value: `${i}'`,
      state: i === curr ? "active" : mapItems.length > 0 ? "done" : "idle"
    });
  }

  const cloneItems = [];
  for (let i = 0; i < cloneCount; i += 1) {
    cloneItems.push({
      id: `c${i}`,
      label: `${values[i]}'`,
      value: values[i],
      state: i === curr ? "swap" : "done",
      badge: o.randomDone && o.randomDone[i] ? (random[i] === -1 ? "r:null" : `r:${random[i]}'`) : ""
    });
  }

  const links = [];
  if (cloneCount > 0 && mapSize > 0) {
    const i = Math.min(cloneCount - 1, mapSize - 1);
    links.push({ fromPanel: "map", fromId: `m${i}`, toPanel: "clone", toId: `c${i}`, label: "映射", state: "active" });
  }
  if (curr !== undefined && curr !== null && mapSize > curr) {
    links.push({ fromPanel: "orig", fromId: `o${curr}`, toPanel: "map", toId: `m${curr}`, label: "key", state: "active" });
  }

  return {
    type: "hybrid-structure",
    operation: o.operation || "",
    panels: [
      { id: "orig", title: "原链表", kind: "list", items: originalItems, badge: `n=${values.length}` },
      { id: "map", title: "哈希映射 old→new", kind: "grid", items: mapItems, badge: `size=${mapItems.length}` },
      { id: "clone", title: "新链表", kind: "list", items: cloneItems, badge: `copied=${cloneItems.length}` }
    ],
    links
  };
}

/** linked-list 载荷：交错克隆用上下两行展示原节点与副本节点。 */
function buildInterleaveVisual(values, opts) {
  const o = opts || {};
  const inserted = o.inserted === undefined ? 0 : o.inserted;
  const randomDone = o.randomDone === undefined ? 0 : o.randomDone;
  const splitDone = o.splitDone === undefined ? 0 : o.splitDone;

  const originalNodes = values.map((value, index) => ({
    id: `o${index}`,
    value: String(value),
    nextId: index + 1 < values.length ? `o${index + 1}` : null,
    prevId: null,
    state: index === o.curr ? "active" : index < splitDone ? "done" : "idle",
    row: 0
  }));
  const cloneNodes = values.map((value, index) => ({
    id: `c${index}`,
    value: `${value}'`,
    nextId: index + 1 < values.length ? `c${index + 1}` : null,
    prevId: null,
    state: index === o.curr ? "swap" : index < randomDone ? "done" : "idle",
    row: 1
  }));

  const pointers = [
    { name: "node", nodeId: o.curr === undefined || o.curr >= values.length ? null : `o${o.curr}`, color: "b", row: 0 },
    { name: "copy", nodeId: o.curr === undefined || o.curr >= inserted ? null : `c${o.curr}`, color: "c", row: 1 }
  ];

  return {
    type: "linked-list",
    nodes: originalNodes.concat(cloneNodes),
    pointers,
    highlightEdge: o.curr !== undefined && o.curr < inserted ? `o${o.curr}->c${o.curr}` : ""
  };
}

/** 主场景：两遍扫描 + 哈希映射。 */
function traceGenerateSteps(data) {
  const values = data.values.slice();
  const random = data.random.slice();
  const n = values.length;
  const steps = [];
  let quizUsed = false;
  const randomDone = values.map(() => false);
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) => buildCloneVisual(values, random, Object.assign({ randomDone }, opts));

  push({
    title: "初始化：空映射 + 原链表",
    description: `原链表共 ${n} 个节点，值依次为 ${values.join(", ")}；random 指向 ${random.map((r) => (r === -1 ? "null" : r)).join(", ")}。准备一个哈希表 mapping，键是原节点，值是它的副本。`,
    codeLines: { py: [2, 3, 4, 5], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "mapping", value: "{}", changed: true }
    ],
    visual: visual({ mapSize: 0, cloneCount: 0 }),
    invariant: "不变量：mapping 里每个键值对都满足“原节点 → 值相同的新节点”。"
  });

  push({
    title: "计划：两遍扫描",
    description: `第一遍只复制值和建映射（${n} 个节点），第二遍再补 next 与 random。random 可能指向前面或后面的节点，所以必须先把映射建完整。`,
    codeLines: { py: [5, 6], js: [4, 5] },
    variables: [
      { name: "第一遍", value: "复制 + 映射", changed: true },
      { name: "第二遍", value: "next + random", changed: true }
    ],
    visual: visual({ mapSize: 0, cloneCount: 0 }),
    invariant: "不变量：第二遍需要的映射在第一遍结束后全部就绪。"
  });

  let node = 0;
  while (node < n) {
    push({
      title: `第一遍：为节点 ${node} 创建副本 ${node}'`,
      description: `读取原节点 ${node} 的值 ${values[node]}，新建一个值相同的节点 ${node}'；此时副本还没有接入任何 next 或 random 指针。`,
      codeLines: { py: [7], js: [6] },
      variables: [
        { name: "node", value: `节点${node}`, changed: true },
        { name: "副本值", value: String(values[node]), changed: true }
      ],
      visual: visual({ mapSize: node, cloneCount: node, curr: node }),
      invariant: "不变量：副本的值与原节点完全一致。"
    });

    push({
      title: `第一遍：mapping[${node}] = ${node}'`,
      description: `把键 ${node}（值 ${values[node]}）映射到副本 ${node}'，映射大小为 ${node + 1}；这一步让 random 的“查表”成为 O(1)。`,
      codeLines: { py: [7], js: [6] },
      variables: [
        { name: "mapping size", value: String(node + 1), changed: true },
        { name: "键", value: `节点${node}`, changed: false }
      ],
      visual: visual({ mapSize: node + 1, cloneCount: node, curr: node }),
      invariant: "不变量：mapping 的大小等于已复制的节点数。"
    });

    node += 1;
    push({
      title: `第一遍：node 前进到 ${node === n ? "null" : `节点 ${node}`}`,
      description: `原链表指针前进，已复制 ${Math.min(node, n)} 个节点；第一遍结束后 mapping 覆盖全部 ${n} 个原节点。`,
      codeLines: { py: [8], js: [7] },
      variables: [
        { name: "node", value: node === n ? "null" : `节点${node}`, changed: true },
        { name: "已复制", value: String(Math.min(node, n)), changed: true }
      ],
      visual: visual({ mapSize: Math.min(node, n), cloneCount: Math.min(node, n), curr: node >= n ? undefined : node }),
      invariant: "不变量：已扫描前缀的映射全部就绪。"
    });
  }

  node = 0;
  while (node < n) {
    const nextTarget = node + 1 < n ? `${node + 1}'` : "null";
    push({
      title: `第二遍：设置副本 ${node}' 的 next = ${nextTarget}`,
      description: `原节点 ${node} 的 next 是 ${node + 1 < n ? `节点 ${node + 1}` : "null"}，查映射得到 ${nextTarget}；若原节点 next 为空，副本 next 也为空。`,
      codeLines: { py: [11], js: [12] },
      variables: [
        { name: "node", value: `节点${node}`, changed: true },
        { name: "clone.next", value: nextTarget, changed: true }
      ],
      visual: visual({ mapSize: n, cloneCount: n, curr: node, operation: `next[${node}']=${nextTarget}` }),
      invariant: "不变量：副本的 next 与原节点 next 一一对应。"
    });

    const target = random[node];
    randomDone[node] = true;
    const frame = {
      title: `第二遍：设置副本 ${node}' 的 random = ${target === -1 ? "null" : `${target}'`}`,
      description: `原节点 ${node} 的 random ${target === -1 ? "是 null" : `指向节点 ${target}（值 ${values[target]}）`}；查映射得到 ${target === -1 ? "null" : `副本 ${target}'`}，赋给副本的 random。`,
      codeLines: { py: [12, 13], js: [13, 14] },
      variables: [
        { name: "random[" + node + "]", value: target === -1 ? "null" : `节点${target}`, changed: true },
        { name: "clone.random", value: target === -1 ? "null" : `副本${target}'`, changed: true }
      ],
      visual: visual({ mapSize: n, cloneCount: n, curr: node, operation: `random[${node}']=${target === -1 ? "null" : target + "'"}` }),
      invariant: "不变量：已处理副本的 random 都指向映射中的正确副本。"
    };
    if (!quizUsed) {
      quizUsed = true;
      frame.quizPrompt = {
        question: `原节点 ${node} 的 random 指向 ${target === -1 ? "null" : `节点 ${target}`}，副本 ${node}' 的 random 应该指向谁？`,
        options: [target === -1 ? "null" : `副本 ${target}'（mapping 里查到的）`, `原节点 ${target}`, "副本 0'（固定）"],
        answerIndex: 0,
        explanation: "副本之间要互相指向，不能指回原节点；通过 mapping 查原节点对应的副本即可。"
      };
    }
    push(frame);
    node += 1;
  }

  push({
    title: "结束：返回 mapping[head]",
    description: `全部 ${n} 个副本的 next 与 random 都设置完毕，返回 mapping[节点 0] 即副本 0'。新链表与原链表值相同、random 拓扑相同，但节点完全独立。`,
    codeLines: { py: [14], js: [16] },
    variables: [
      { name: "返回", value: "副本0'", changed: true },
      { name: "映射大小", value: String(n), changed: false }
    ],
    visual: visual({ mapSize: n, cloneCount: n, operation: "完成" }),
    invariant: "终止：映射完整、指针完整，新旧链表互不共享节点。"
  });

  return steps;
}

/** 对照场景：交错克隆（插入副本 → 设置 random → 拆分），额外空间 O(1)。 */
function contrastGenerateSteps(data) {
  const values = data.values.slice();
  const random = data.random.slice();
  const n = values.length;
  const steps = [];
  let quizUsed = false;
  let inserted = 0;
  let randomDone = 0;
  let splitDone = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) => buildInterleaveVisual(values, Object.assign({ inserted, randomDone, splitDone }, opts));

  push({
    title: "初始化：原链表",
    description: `原链表 ${values.map((v) => v).join("→")} 共 ${n} 个节点；交错克隆不建哈希表，而是把副本直接插在原节点后面，形成 A→A'→B→B' 的长链。`,
    codeLines: { py: [2, 3, 4], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "额外空间", value: "O(1)", changed: true }
    ],
    visual: visual({ curr: 0 }),
    invariant: "不变量：原链表结构暂时保持不变。"
  });

  push({
    title: "计划：插入 → random → 拆分",
    description: `三步走：先把每个副本插到原节点后面（${n} 次），再让副本的 random = 原节点 random 的 next，最后把长链拆成两条。总时间 O(n)，不用哈希表。`,
    codeLines: { py: [5], js: [4] },
    variables: [
      { name: "阶段", value: "插入", changed: true },
      { name: "预计操作", value: String(3 * n), changed: true }
    ],
    visual: visual({ curr: 0 }),
    invariant: "不变量：每个原节点后面最多跟一个副本。"
  });

  for (let i = 0; i < n; i += 1) {
    push({
      title: `插入：创建 ${i}' 并接在 ${i} 后面`,
      description: `为节点 ${i}（值 ${values[i]}）创建副本 ${i}'，先让副本的 next 指向原节点的 next（${i + 1 < n ? `节点 ${i + 1}` : "null"}）。`,
      codeLines: { py: [6, 7], js: [5, 6] },
      variables: [
        { name: "curr", value: `节点${i}`, changed: true },
        { name: "clone", value: `副本${i}'`, changed: true }
      ],
      visual: visual({ curr: i }),
      invariant: "不变量：副本的值与原节点相同。"
    });
    inserted = i + 1;
    push({
      title: `插入：${i}.next = ${i}'`,
      description: `把节点 ${i} 的 next 改成副本 ${i}'，副本的 next 是 ${i + 1 < n ? `节点 ${i + 1}` : "null"}；长链长度从 ${n} 变成 ${n + inserted}。`,
      codeLines: { py: [8, 9], js: [7, 8] },
      variables: [
        { name: "已插入", value: String(inserted), changed: true },
        { name: "长链长度", value: String(n + inserted), changed: true }
      ],
      visual: visual({ curr: i }),
      invariant: "不变量：插入后仍是单链，每个副本紧跟原节点。"
    });
  }

  for (let i = 0; i < n; i += 1) {
    const target = random[i];
    randomDone = i + 1;
    const frame = {
      title: `random：副本 ${i}' 指向 ${target === -1 ? "null" : `${target}'`}`,
      description: `原节点 ${i} 的 random ${target === -1 ? "是 null" : `指向节点 ${target}`}；交错结构中，原节点 ${target} 的 next 正好是副本 ${target}'，所以 ${target === -1 ? "保持 null" : `让 ${i}'.random = ${target}'.next 即可`}。`,
      codeLines: { py: [12, 13], js: [12] },
      variables: [
        { name: "random[" + i + "]", value: target === -1 ? "null" : `节点${target}`, changed: true },
        { name: "已处理 random", value: String(randomDone), changed: true }
      ],
      visual: visual({ curr: i, operation: `random[${i}']=${target === -1 ? "null" : target + "'"}` }),
      invariant: "不变量：副本的 random 总是指向另一个副本。"
    };
    if (!quizUsed) {
      quizUsed = true;
      frame.quizPrompt = {
        question: "交错克隆中，副本 i' 的 random 应该怎么求？",
        options: ["原节点 i 的 random 的 next（即它的副本）", "原节点 i 的 random 本身", "固定指向副本 0'"],
        answerIndex: 0,
        explanation: "原节点的 random 指向某个原节点，而该原节点的 next 就是它的副本，所以取 random.next 得到副本。"
      };
    }
    push(frame);
  }

  for (let i = 0; i < n; i += 1) {
    splitDone = i + 1;
    push({
      title: `拆分：恢复 ${i}.next 并取出副本 ${i}'`,
      description: `节点 ${i} 的 next 是副本 ${i}'，副本的 next 是 ${i + 1 < n ? `节点 ${i + 1}` : "null"}；让原节点直接指向 ${i + 1 < n ? `节点 ${i + 1}` : "null"}，副本则接上 ${i + 1 < n ? `副本 ${i + 1}'` : "null"}。`,
      codeLines: { py: [18, 19, 20, 21], js: [17, 18, 19, 20] },
      variables: [
        { name: "原链 next", value: i + 1 < n ? `节点${i + 1}` : "null", changed: true },
        { name: "副本链 next", value: i + 1 < n ? `副本${i + 1}'` : "null", changed: true }
      ],
      visual: visual({ curr: i, operation: `拆分第 ${i + 1} 对` }),
      invariant: "不变量：已拆分的部分恢复成两条独立的链。"
    });
  }

  push({
    title: "结束：返回 cloneHead",
    description: `长链拆成两条：原链表恢复 ${values.join("→")}，副本链为 ${values.map((v) => `${v}'`).join("→")}；没有使用哈希表，额外空间 O(1)。`,
    codeLines: { py: [22], js: [23] },
    variables: [
      { name: "返回", value: "副本0'", changed: true },
      { name: "额外空间", value: "O(1)", changed: false }
    ],
    visual: visual({ curr: undefined }),
    invariant: "终止：两条链互不共享节点，random 拓扑一致。"
  });

  return steps;
}

const TRACE_CODE_PY = `def copy_random_list(head):
    if not head:
        return None
    mapping = {}
    node = head
    while node:
        mapping[node] = Node(node.val)
        node = node.next
    node = head
    while node:
        mapping[node].next = mapping[node.next] if node.next else None
        mapping[node].random = mapping[node.random] if node.random else None
        node = node.next
    return mapping[head]`;

const TRACE_CODE_JS = `function copyRandomList(head) {
  if (!head) return null;
  const mapping = new Map();
  let node = head;
  while (node) {
    mapping.set(node, new Node(node.val));
    node = node.next;
  }
  node = head;
  while (node) {
    const clone = mapping.get(node);
    clone.next = node.next ? mapping.get(node.next) : null;
    clone.random = node.random ? mapping.get(node.random) : null;
    node = node.next;
  }
  return mapping.get(head);
}`;

const CONTRAST_CODE_PY = `def copy_random_list_o1(head):
    if not head:
        return None
    node = head
    while node:
        clone = Node(node.val)
        clone.next = node.next
        node.next = clone
        node = clone.next
    node = head
    while node:
        if node.random:
            node.next.random = node.random.next
        node = node.next.next
    node = head
    clone_head = head.next
    while node:
        clone = node.next
        node.next = clone.next
        clone.next = clone.next.next if clone.next else None
        node = node.next
    return clone_head`;

const CONTRAST_CODE_JS = `function copyRandomListO1(head) {
  if (!head) return null;
  let node = head;
  while (node) {
    const clone = new Node(node.val);
    clone.next = node.next;
    node.next = clone;
    node = clone.next;
  }
  node = head;
  while (node) {
    if (node.random) node.next.random = node.random.next;
    node = node.next.next;
  }
  node = head;
  const cloneHead = head.next;
  while (node) {
    const clone = node.next;
    node.next = clone.next;
    clone.next = clone.next ? clone.next.next : null;
    node = node.next;
  }
  return cloneHead;
}`;

const PROBLEM_DATA = {
  id: "lc0138",
  number: 138,
  order: 32,
  title: "随机链表的复制",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["复制带 random", "哈希表映射", "交错克隆", "跨节点弧线"],
  tags: ["链表", "哈希表", "克隆"],
  relatedTopicIds: ["03-linked-list", "06-hash-table"],
  primaryVisualizer: "hybrid-structure",
  secondaryVisualizers: ["linked-list", "hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0138",
  hrefHot: "problem.html?id=lc0138",
  dataFile: "hot100/data/lc0138.js",
  oneLiner: "先用哈希表把每个原节点映射到值相同的副本，再按映射补 next 和 random，新旧节点完全不共享。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个链表，每个节点除了 next 之外还有一个 random 指针，可以指向链表中任意节点或 null。请深拷贝这条链表，返回全新链表的头节点。</p><p>“深拷贝”意味着新链表中的每个节点都是新建的，不能与旧链表共享任何节点；新链表的 next 和 random 关系要与旧链表完全同构。</p><p>难点在于 random 可以指向任意位置：复制到某个节点时，它 random 指向的节点可能还没创建。哈希表可以把“原节点”映射到“副本”，从而在两遍扫描中解决顺序问题。</p>",
    examples: [
      {
        input: "head = [[7,null],[13,0],[11,4],[10,2],[1,0]]",
        output: "[[7,null],[13,0],[11,4],[10,2],[1,0]]",
        explanation:
          "5 个节点，random 分别指向 null、节点 0、节点 4、节点 2、节点 0；复制后拓扑完全相同，但所有节点都是新的。"
      },
      {
        input: "head = [[1,1],[2,1]]",
        output: "[[1,1],[2,1]]",
        explanation: "两个节点的 random 都指向节点 1（第二个节点）；映射建好后，两个副本的 random 都指向副本 1。"
      },
      {
        input: "head = [[3,null],[3,0],[3,null]]",
        output: "[[3,null],[3,0],[3,null]]",
        explanation: "值全部相同，只能靠节点身份区分；哈希表以原节点对象为键，不会把不同节点混在一起。"
      }
    ],
    constraints: [
      "节点数在 [0, 1000] 之间：允许空链表，空链表直接返回 null；数量大时递归会受调用栈限制。",
      "-10000 <= Node.val <= 10000：值可能重复，不能靠值区分节点，必须靠节点身份建映射。",
      "random 指向链表中的节点或 null：可能指向前面的节点、后面的节点甚至自己。",
      "新链表不能引用旧链表的任何节点：必须真正新建节点，浅拷贝会共享节点。",
      "返回新链表的头节点：原链表结构不能被破坏（交错克隆在拆分后必须恢复原链）。"
    ],
    terms: [
      "random 指针：可指向任意节点或 null 的额外指针。",
      "深拷贝：新建所有节点，不与原链表共享对象。",
      "哈希映射：键是原节点，值是副本节点。",
      "交错克隆：把副本插在原节点后面，用位置关系代替哈希表。",
      "拆分：恢复原链表并取出副本链。"
    ]
  },

  hints: [
    "识别题型：题目要求“复制带 random 的链表”，random 可以指向任意节点；看到“复制 + 任意指针 + 新旧不共享”，第一反应是哈希表建立原节点到副本的映射。",
    "找不变量：mapping 中每个键值对都满足“键是原节点、值是值相同的新节点”；第二遍扫描时，next 和 random 都通过 mapping 查到副本，绝不会指回原节点。",
    "选数据结构：哈希表（Map）是最直接的选择；如果想省空间，可以用交错克隆把副本插在原节点后面，用 next 关系充当映射。"
  ],

  analogyHtml:
    "<p>生活类比：你要给一份“每个人都有一个好友指针”的通讯录做完全独立的复印件。第一遍先把每个人名抄到新纸上，并做一张“旧纸人 → 新纸人”的对照表；第二遍再按对照表填写每个新人的好友指针。因为对照表已经建好，哪怕好友指针指向前面的页，也能立刻查到对应的新纸人。</p><p>另一种更巧的做法：把复印件直接插在原件的下一页，原件的好友指针指向谁，谁的下页就是他的复印件；最后再把装订拆开，得到两本完全独立的册子。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每复制一个节点都重扫链表找 random</div><div class=\"compare-body\"><ul><li>复制节点后，为了定位 random 指向的副本，从头部重新数一遍：时间 O(n²)。</li><li>或者用值当键建映射：值重复时会串台，[[3,null],[3,0],[3,null]] 就会出错。</li></ul><div class=\"compare-highlight\">冗余来源：没有保存“原节点 → 副本”的身份映射，只能反复扫描或靠值猜。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：哈希映射两遍扫描</div><div class=\"compare-body\"><ul><li>第一遍建映射，第二遍用 O(1) 查表补 next 与 random。</li><li>时间 O(n)，额外空间 O(n)；交错克隆可把空间降到 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：节点身份是稳定的键，映射一次建好，之后所有指针都能直接查。</div></div></div>",

  insightHtml:
    "<p>状态定义：mapping 是 Map，键为原节点，值为新建的副本节点。第一遍扫描后，所有副本都已存在，但 next 与 random 尚未设置。</p><p>转移：第二遍对每个原节点 node，执行 mapping[node].next = mapping[node.next]（若 node.next 为空则 null），以及 mapping[node].random = mapping[node.random]（若为空则 null）。</p><p>为什么正确：random 指向的无论是前面、后面还是自己，对应副本都已在 mapping 中，查表不会失败；所有赋值只发生在副本之间，原链表完全不被触碰。</p><p>交错克隆的等价思路：原节点 node 的 next 是副本 node'，于是“原节点 random 的副本”就是 random.next，用位置关系代替哈希表。</p>",

  proofHtml:
    "<p>初始化：mapping 为空；第一遍开始前没有任何副本，不变量“映射中的每个值都是新建节点”成立。</p><p>保持：每处理一个原节点 node，就新建副本并写入 mapping[node]。由于键是对象身份而不是值，重复值不会覆盖；第一遍结束时，每个原节点恰好有一个副本。</p><p>第二遍：node 的 next 和 random 要么为 null，要么是某个原节点，二者都在 mapping 中，因此查表一定成功，且赋给副本的也是副本。</p><p>终止：所有副本的 next/random 与原链表同构；新旧节点集合不相交，返回 mapping[head] 即为深拷贝的新头。</p>",

  walkthroughHtml:
    "<p>以 values=[7,13,11,10,1]、random=[0,3,1,0,4] 为例：</p><ol><li>第一遍：依次创建 0'、1'、2'、3'、4'，映射大小为 5。</li><li>第二遍处理节点 0：0'.next=1'；random[0]=0，所以 0'.random=0'（自指）。</li><li>处理节点 1：1'.next=2'；random[1]=3，所以 1'.random=3'。</li><li>处理节点 2：2'.next=3'；random[2]=1，所以 2'.random=1'。</li><li>处理节点 3：3'.next=4'；random[3]=0，所以 3'.random=0'。</li><li>处理节点 4：4'.next=null；random[4]=4，所以 4'.random=4'。</li><li>返回 0'；新链表的值序列与 random 拓扑和原链表完全一致，但节点对象全部是新的。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "两遍扫描各访问 n 个节点，哈希表查询均摊 O(1)，总时间 O(n)。额外空间来自哈希表：n 个键值对，加上 n 个新节点，共 O(n)；交错克隆把映射藏在原链表的 next 里，额外空间降为 O(1)（不含返回的新链表本身）。",
    prerequisites: ["能按对象身份建映射", "理解 next 与 random 两种指针", "允许修改原链表再恢复（交错克隆）"],
    signals: ["random 指针", "深拷贝", "哈希映射", "交错克隆"]
  },

  figures: [
    {
      id: "fig-hash-clone",
      title: "哈希映射：原节点 → 副本",
      instruction:
        "点击原节点、映射条目、副本节点与 random 弧线热点；切换“映射快照 / random 拓扑”视角，拖动滑杆对比原链表与副本链。",
      caption: "映射先完整建立，第二遍才能安全地补 next 与 random。",
      svgModes: [
        {
          id: "mode-map",
          label: "映射快照：5 个键值对",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="哈希映射快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">mapping：原节点（键） → 副本（值）</text>
  <g data-hotspot="hs-orig" tabindex="0">
    <rect x="50" y="80" width="180" height="70" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="140" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">原链表</text>
    <text x="140" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">7 → 13 → 11 → 10 → 1</text>
  </g>
  <g data-hotspot="hs-map" tabindex="0">
    <rect x="280" y="80" width="200" height="150" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">Map（5 项）</text>
    <text x="380" y="132" text-anchor="middle" font-size="11" fill="var(--text-primary)">0 → 0'</text>
    <text x="380" y="152" text-anchor="middle" font-size="11" fill="var(--text-primary)">1 → 1'</text>
    <text x="380" y="172" text-anchor="middle" font-size="11" fill="var(--text-primary)">2 → 2'</text>
    <text x="380" y="192" text-anchor="middle" font-size="11" fill="var(--text-primary)">3 → 3'</text>
    <text x="380" y="212" text-anchor="middle" font-size="11" fill="var(--text-primary)">4 → 4'</text>
  </g>
  <g data-hotspot="hs-clone" tabindex="0">
    <rect x="530" y="80" width="180" height="70" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="620" y="108" text-anchor="middle" font-size="13" fill="var(--text-primary)">新链表</text>
    <text x="620" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">7' → 13' → 11' → 10' → 1'</text>
  </g>
  <g data-hotspot="hs-random" tabindex="0">
    <path d="M 620 160 Q 500 210 380 240" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="500" y="258" text-anchor="middle" font-size="12" fill="var(--accent)">random 也要查表：mapping[random]</text>
  </g>
  <g data-hotspot="hs-null" tabindex="0">
    <rect x="50" y="270" width="660" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="297" text-anchor="middle" font-size="12" fill="var(--text-primary)">random = null 时，副本 random 也必须是 null，不能凭空造节点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-orig",
              title: "原链表：键的来源",
              detail:
                "哈希表的键是原节点的对象身份，不是它的值；即使三个节点的值都是 3，它们也是三个不同的键，映射互不覆盖。"
            },
            {
              id: "hs-map",
              title: "Map：5 个键值对",
              detail:
                "第一遍结束后映射大小为 5，每个原节点恰好对应一个副本；第二遍无论 random 指向前、后还是自己，都能查到副本。"
            },
            {
              id: "hs-clone",
              title: "新链表：值的来源",
              detail:
                "副本节点的值与原节点相同，但对象是新建的；新链表的 next 与 random 都只在副本之间连接，不会指回原链表。"
            },
            {
              id: "hs-random",
              title: "random 查表",
              detail:
                "对原节点 i，副本 i' 的 random 等于 mapping[random[i]]；如果 random[i] 为 -1（null），副本 random 也设为 null。若 random 为 null，则直接赋 null，跳过查表。先判断原节点的 random 是否为空，再决定要不要去映射里取值，这个顺序能避免把空值当成键。"
            },
            {
              id: "hs-null",
              title: "null 的边界",
              detail:
                "random 允许为 null，且空链表要直接返回 null；查表前先判断是否为空，否则 mapping[null] 会得到 undefined。这也是空链表要单独返回 null 的原因。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "原链表",
              afterLabel: "副本链",
              sliderLabel: "拖动滑杆对比原链表与副本链的 random 拓扑",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">7 → 13 → 11 → 10 → 1</text><text x=\"380\" y=\"184\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">random：0,3,1,0,4</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"副本链\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">7' → 13' → 11' → 10' → 1'</text><text x=\"380\" y=\"184\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">random：0',3',1',0',4'</text></svg>"
            }
          ]
        },
        {
          id: "mode-random",
          label: "random 拓扑：跨节点弧线",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="random 拓扑">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">random 可以向前、向后甚至指向自己</text>
  <g data-hotspot="hs-arc-self" tabindex="0">
    <path d="M 130 120 Q 160 70 190 120" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
    <text x="160" y="62" text-anchor="middle" font-size="11" fill="var(--accent)">自指 0→0</text>
  </g>
  <g data-hotspot="hs-arc-fwd" tabindex="0">
    <path d="M 250 120 Q 380 40 510 120" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2.5"/>
    <text x="380" y="72" text-anchor="middle" font-size="11" fill="var(--text-secondary)">向后 1→3</text>
  </g>
  <g data-hotspot="hs-arc-back" tabindex="0">
    <path d="M 470 150 Q 350 250 230 150" fill="none" stroke="var(--algo-ptr-c)" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="350" y="262" text-anchor="middle" font-size="11" fill="var(--text-secondary)">向前 2→1</text>
  </g>
  <g data-hotspot="hs-arc-null" tabindex="0">
    <line x1="590" y1="120" x2="680" y2="120" stroke="var(--text-muted)" stroke-width="2" stroke-dasharray="4 4"/>
    <text x="635" y="110" text-anchor="middle" font-size="11" fill="var(--text-secondary)">指向 null</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="80" y="290" width="600" height="36" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="313" text-anchor="middle" font-size="12" fill="var(--text-primary)">因为 random 方向任意，必须先建全映射，再统一补指针</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-arc-self",
              title: "自指 random",
              detail:
                "节点 0 的 random 指向自己；副本 0' 的 random 也应指向 0'，查 mapping[0] 得到的正是 0'，不会指回原节点。自指是最容易写错的边界，需要特判。"
            },
            {
              id: "hs-arc-fwd",
              title: "向后 random",
              detail:
                "节点 1 的 random 指向后面的节点 3；复制到 1 时 3' 可能还没设置 next，但映射里已经有 3'，所以随时可以引用。映射先行正是为了这种前向引用。"
            },
            {
              id: "hs-arc-back",
              title: "向前 random",
              detail:
                "节点 2 的 random 指向前面的节点 1；这要求 1' 已经存在，而第一遍已经建好全部副本，所以第二遍不会有顺序问题。"
            },
            {
              id: "hs-arc-null",
              title: "null 分支",
              detail:
                "random 为 null 时不做映射查询，直接把副本 random 设为 null；这个分支写错会把 undefined 当成节点。真实链表里 random 为 null 的情况相当常见。"
            },
            {
              id: "hs-order",
              title: "为什么两遍",
              detail:
                "如果边复制边设 random，遇到还没创建的节点就只能重扫查找；先建全映射再做第二遍，每个指针都是 O(1) 查表。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "原链表指针",
        afterLabel: "副本链指针",
        sliderLabel: "拖动滑杆查看复制前后的节点集合",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表指针\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">原节点 {0,1,2,3,4}</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"副本链指针\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">新节点 {0',1',2',3',4'} 互不共享</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "orig", label: "原链表" },
        { name: "clone", label: "副本链" }
      ]
    },
    {
      id: "fig-interleave",
      title: "交错克隆：插入、random、拆分",
      instruction:
        "点击插入位置、random 跳转、拆分热点；切换“插入阶段 / 拆分阶段”视角，开关图例查看原节点与副本节点。",
      caption: "把副本插在原节点后面，用 next 关系代替哈希表，最后拆成两条链。",
      svgModes: [
        {
          id: "mode-insert",
          label: "插入阶段：A→A'→B→B'",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="交错插入">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">长链：1 → 1' → 2 → 2' → 3 → 3'</text>
  <g data-hotspot="hs-insert-a" tabindex="0">
    <rect x="80" y="96" width="120" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="140" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-insert-a2" tabindex="0">
    <rect x="230" y="96" width="120" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="290" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">1'</text>
  </g>
  <g data-hotspot="hs-insert-b" tabindex="0">
    <rect x="380" y="96" width="120" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="440" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-insert-b2" tabindex="0">
    <rect x="530" y="96" width="120" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="590" y="121" text-anchor="middle" font-size="14" fill="var(--text-primary)">2'</text>
  </g>
  <g data-hotspot="hs-insert-order" tabindex="0">
    <rect x="80" y="220" width="570" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="365" y="247" text-anchor="middle" font-size="12" fill="var(--text-primary)">插入顺序：clone.next = node.next；node.next = clone；node = clone.next</text>
  </g>
  <g data-hotspot="hs-insert-cost" tabindex="0">
    <rect x="80" y="284" width="570" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="365" y="307" text-anchor="middle" font-size="12" fill="var(--text-primary)">只改指针：没有新建哈希表，额外空间 O(1)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-insert-a",
              title: "原节点 1",
              detail:
                "原节点 1 的 next 原本指向节点 2；插入阶段先记住 2，再把 1 的 next 改成副本 1'，最后让 1' 的 next 指向 2。插入后原节点依然可达，只是中间多了一个副本。"
            },
            {
              id: "hs-insert-a2",
              title: "副本 1'",
              detail:
                "副本 1' 的值与节点 1 相同，它紧跟在 1 后面；以后要找 1 的副本，只要访问 1.next 即可，这就是 O(1) 映射，也是整个算法省掉哈希表的核心观察。"
            },
            {
              id: "hs-insert-b",
              title: "原节点 2",
              detail:
                "节点 2 同样先保存 next，再插入 2'；插入完成后长链长度正好是原来的两倍，原节点与副本交替出现。每个原节点都执行同样的三步。"
            },
            {
              id: "hs-insert-b2",
              title: "副本 2'",
              detail:
                "副本 2' 接在节点 2 后面；如果节点 2 的 random 指向节点 1，那么 2' 的 random 就应该是 1'，也就是 1.next。random 设置阶段会反复用到这条关系。"
            },
            {
              id: "hs-insert-order",
              title: "三步顺序",
              detail:
                "先 clone.next = node.next，再 node.next = clone，最后 node = clone.next；顺序反了会丢掉原链表的后半段。建议先在纸上画一遍 A→A'→B→B'。只要保证原节点仍然能被找到，插入就不会破坏原链表。"
            },
            {
              id: "hs-insert-cost",
              title: "空间优势",
              detail:
                "整个插入阶段没有创建哈希表，只用了一个 clone 引用；额外空间是 O(1)，代价是原链表被暂时改长，最后必须拆回去。"
            }
          ]
        },
        {
          id: "mode-split",
          label: "拆分阶段：恢复原链 + 取出副本链",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="拆分阶段">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">拆分：一条长链变两条独立链</text>
  <g data-hotspot="hs-split-orig" tabindex="0">
    <rect x="80" y="90" width="570" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="365" y="115" text-anchor="middle" font-size="13" fill="var(--text-primary)">原链：1 → 2 → 3 → null（恢复）</text>
  </g>
  <g data-hotspot="hs-split-clone" tabindex="0">
    <rect x="80" y="156" width="570" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="365" y="181" text-anchor="middle" font-size="13" fill="var(--text-primary)">副本链：1' → 2' → 3' → null（返回）</text>
  </g>
  <g data-hotspot="hs-split-random" tabindex="0">
    <path d="M 290 156 Q 200 120 140 90" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="230" y="216" text-anchor="middle" font-size="11" fill="var(--accent)">2'.random 已指向 1'</text>
  </g>
  <g data-hotspot="hs-split-edge" tabindex="0">
    <rect x="80" y="252" width="570" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="365" y="279" text-anchor="middle" font-size="12" fill="var(--text-primary)">node.next = clone.next；clone.next = clone.next.next</text>
  </g>
  <g data-hotspot="hs-split-null" tabindex="0">
    <rect x="80" y="312" width="570" height="26" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="365" y="330" text-anchor="middle" font-size="11" fill="var(--text-primary)">最后一个副本的 next 必须置 null，否则会拖回原链</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-split-orig",
              title: "恢复原链",
              detail:
                "对每个原节点 node，执行 node.next = clone.next；这样 1 直接指向 2、2 直接指向 3，原链表恢复原状。恢复原链是为了不破坏调用方的数据。"
            },
            {
              id: "hs-split-clone",
              title: "取出副本链",
              detail:
                "副本 clone 的 next 要指向下一个副本：clone.next = clone.next ? clone.next.next : null；最后一个副本置 null。副本链的头在一开始就保存为 cloneHead。如果最后一个副本忘记置空，副本链就会拖回原链表，遍历时出现环。"
            },
            {
              id: "hs-split-random",
              title: "random 已就位",
              detail:
                "拆分只改 next，不动 random；此前 2'.random 已经指向 1'，拆分后它仍然是副本，不会指回原节点。所以拆分阶段完全不需要再碰 random。"
            },
            {
              id: "hs-split-edge",
              title: "两条赋值",
              detail:
                "先 node.next = clone.next 恢复原链，再 clone.next = clone.next.next 取副本链；顺序反了 clone.next 会被覆盖。两行赋值的顺序固定，不能交换。先恢复原链还是先取副本，取决于你有没有提前保存 clone.next。"
            },
            {
              id: "hs-split-null",
              title: "尾部置空",
              detail:
                "最后一个副本的 next 原本是 null，若写成 clone.next.next 会访问 null 的属性；必须先判断 clone.next 是否存在。这是交错克隆最常见的运行时错误。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "orig", label: "原节点" },
        { name: "clone", label: "副本节点" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-map",
      title: "主解法：哈希映射两遍扫描",
      kind: "trace",
      visualizerType: "hybrid-structure",
      summary:
        "本场景用三个面板同步展示原链表、哈希映射和新链表：第一遍逐个创建副本并写入映射，第二遍用映射补齐 next 与 random。每一帧都能看到映射大小、已复制节点数和当前指针，配合 Python / JS 代码行理解两遍扫描的分工。",
      presets: [
        { label: "常规：5 个节点", value: "7,13,11,10,1|0,3,1,0,4", explanation: "random 覆盖自指、向前、向后与 null 多种情况。" },
        { label: "边界：3 个节点含 null", value: "1,2,3|-1,0,1", explanation: "random 含 null 与前向引用。" },
        { label: "反直觉：值全相同", value: "3,3,3,3|3,3,3,3", explanation: "值相同但节点不同，映射以身份为键才不会串台。" }
      ],
      inputHint: {
        hint: "输入“节点值|random 下标”，random 用 -1 表示 null，例如：7,13,11,10,1|0,3,1,0,4",
        placeholder: "例如: 7,13,11,10,1|0,3,1,0,4",
        example: "1,2,3|-1,0,1",
        limits: `1~${MAX_NODES} 个节点；random 每个值必须是 -1 或合法下标；空串、长度不一致、越界与超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "空链表特判。",
          "3": "直接返回 None。",
          "4": "哈希映射。",
          "5": "从原链表头开始。",
          "6": "第一遍遍历。",
          "7": "创建副本并写入映射。",
          "8": "继续下一个。",
          "9": "回到头部准备第二遍。",
          "10": "第二遍遍历。",
          "11": "补 next。",
          "12": "补 random。",
          "13": "继续下一个。",
          "14": "返回副本头。"
        },
        js: {
          "2": "空链表返回 null。",
          "3": "用 Map 保存身份映射。",
          "4": "从头开始。",
          "5": "第一遍。",
          "6": "创建副本并映射。",
          "7": "下一个。",
          "8": "回到头部。",
          "9": "第二遍。",
          "10": "取当前副本。",
          "12": "补 next。",
          "13": "补 random。",
          "14": "下一个。",
          "16": "返回副本头。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：映射中每个键值对都是“原节点 → 值相同的新节点”；第二遍所有 next/random 赋值都只在副本之间发生。",
      quizPromptCount: 1,
      ariaLabel: "随机链表复制主场景：原链表、哈希映射与新链表三个面板随扫描同步增长，跨面板连线显示映射关系。"
    },
    {
      id: "scene-contrast-interleave",
      title: "对照：交错克隆，额外空间 O(1)",
      kind: "contrast",
      visualizerType: "linked-list",
      summary:
        "本场景不用哈希表：先把每个副本插在原节点后面，形成交错的长链；再利用“原节点 random 的 next 就是副本”设置 random；最后拆成两条链。上下两行分别显示原节点和副本节点，用来对比主解法的空间开销。",
      presets: [
        { label: "常规：4 个节点", value: "7,13,11,10|3,0,2,1", explanation: "random 前后交错，拆分后两条链都完整。" },
        { label: "边界：3 个节点含 null", value: "1,2,3|-1,0,1", explanation: "random 含 null，插入与拆分都要判空。" },
        { label: "反直觉：全指向自己", value: "5,5,5|0,1,2", explanation: "每个副本的 random 都指向自己，交错关系依然成立。" }
      ],
      inputHint: {
        hint: "输入“节点值|random 下标”，random 用 -1 表示 null",
        placeholder: "例如: 7,13,11,10|3,0,2,1",
        example: "1,2,3|-1,0,1",
        limits: `1~${MAX_NODES} 个节点；random 必须是 -1 或合法下标；交错克隆会临时修改原链表，拆分后恢复。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空链表特判。",
          "4": "从头开始。",
          "5": "第一遍：插入副本。",
          "6": "新建副本。",
          "7": "副本接上原 next。",
          "8": "原节点指向副本。",
          "9": "跳到下一个原节点。",
          "10": "回到头部。",
          "11": "第二遍：设 random。",
          "12": "random 非空才处理。",
          "13": "原 random 的 next 就是副本。",
          "14": "一次跳两步。",
          "15": "准备拆分。",
          "16": "副本链头。",
          "17": "第三遍：拆分。",
          "18": "当前副本。",
          "19": "恢复原链。",
          "20": "副本链前进。",
          "21": "原链前进。",
          "22": "返回副本头。"
        },
        js: {
          "2": "空链表返回 null。",
          "3": "从头开始。",
          "4": "第一遍插入。",
          "5": "新建副本。",
          "6": "副本接原 next。",
          "7": "原节点指向副本。",
          "8": "跳到下一个原节点。",
          "10": "回到头部。",
          "11": "第二遍 random。",
          "12": "random 非空才处理。",
          "13": "跳两步。",
          "15": "准备拆分。",
          "16": "副本链头。",
          "17": "第三遍拆分。",
          "18": "当前副本。",
          "19": "恢复原链。",
          "20": "副本链前进。",
          "21": "原链前进。",
          "23": "返回副本头。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：交错长链中每个原节点后面紧跟它的副本；拆分后原链恢复、副本链独立。",
      quizPromptCount: 1,
      ariaLabel: "交错克隆对照场景：上下两行链表、node/copy 指针与插入拆分状态同步变化。"
    }
  ],

  pitfalls: [
    {
      title: "用节点的值当哈希键",
      badHtml: "<p>错误做法：以 node.val 为键建映射，值重复时后一个节点覆盖前一个。</p>",
      goodHtml: "<p>正确做法：以节点对象本身为键，值只用于显示。</p>",
      badCode: "mapping[node.val] = Node(node.val)",
      goodCode: "mapping.set(node, new Node(node.val))",
      why: "链表允许重复值，例如三个节点的值都是 3；值相同不代表是同一个节点，必须按对象身份映射。"
    },
    {
      title: "random 为 null 时直接查表",
      badHtml: "<p>错误做法：mapping[node.random] 不判空。</p>",
      goodHtml: "<p>正确做法：node.random ? mapping.get(node.random) : null。</p>",
      badCode: "clone.random = mapping[node.random]",
      goodCode: "clone.random = node.random ? mapping[node.random] : None",
      why: "null 不是映射里的键，查出来是 undefined；副本的 random 会变成一个非法值而不是 null。"
    },
    {
      title: "交错克隆拆分时忘记置空尾节点",
      badHtml: "<p>错误做法：clone.next = clone.next.next，不判断是否为空。</p>",
      goodHtml: "<p>正确做法：clone.next = clone.next ? clone.next.next : null。</p>",
      badCode: "clone.next = clone.next.next",
      goodCode: "clone.next = clone.next ? clone.next.next : None",
      why: "最后一个副本的 next 是 null，再访问 .next 会抛异常；即使不抛，也可能把副本链拖回原链。"
    }
  ],

  interview: [
    {
      question: "为什么不能只复制值，必须在第二遍使用映射？",
      answer:
        "random 可以指向任意节点，复制到某个节点时目标副本可能还没创建；只靠一次扫描无法同时确定 next 和 random。哈希映射在第一遍就把所有副本建好，第二遍查表即可 O(1) 定位，保证 random 指向前后都不会失败。",
      followUp: "如果 random 只允许指向后面的节点，还需要两遍吗？"
    },
    {
      question: "交错克隆的空间复杂度为什么是 O(1)？",
      answer:
        "它没有额外容器，副本直接复用原链表的 next 指针位置，映射关系由“原节点后面就是副本”隐含表示；额外只用几个引用。返回的新链表本身不算额外空间，所以是 O(1)。",
      followUp: "如果调用方不允许修改原链表，交错克隆还能用吗？"
    },
    {
      question: "如果链表有环，这个复制算法会怎样？",
      answer:
        "两遍扫描都按 next 前进，有环会死循环；需要先用哈希集合记录访问过的节点，或在复制时维护 seen 映射，遇到已访问节点就复用副本。题目保证无环，但面试可能追问。",
      followUp: "环上的 random 如何正确复制？"
    }
  ],

  quiz: [
    {
      question: "哈希映射方案中，mapping 的键和值分别是什么？",
      options: ["原节点 → 新建的副本节点", "节点的值 → 下标", "下标 → 节点的值"],
      answerIndex: 0,
      explanation: "键必须是原节点对象，值是对应副本，才能处理重复值。"
    },
    {
      question: "为什么第二遍赋值时 next 和 random 都要查 mapping？",
      options: ["因为副本的指针只能指向副本", "为了加快运行速度", "因为原节点已经被删除"],
      answerIndex: 0,
      explanation: "新链表不能引用旧节点，next/random 的目标都必须换成对应副本。"
    },
    {
      question: "交错克隆中，副本 i' 的 random 等于？",
      options: ["原节点 i 的 random 的 next", "原节点 i 的 random", "副本 (i+1)'"],
      answerIndex: 0,
      explanation: "原节点 random 指向的原节点，其 next 就是该原节点的副本。"
    },
    {
      question: "两个方案的额外空间复杂度分别是？",
      options: ["O(n) 与 O(1)", "O(1) 与 O(1)", "O(n) 与 O(n)"],
      answerIndex: 0,
      explanation: "哈希表方案需要 n 个映射项；交错克隆复用链表指针，额外空间常数。"
    }
  ],

  relatedProblems: [
    { id: "lc0206", reason: "反转链表同样是指针重连，先把 next 操作练熟再看 random。" },
    { id: "lc0146", reason: "LRU 缓存同时用哈希表和双向链表，与本题的混合结构思路相通。" },
    { id: "lc0141", reason: "环形链表考察 next 指针的引用关系，可对照理解节点身份。" }
  ],

  relatedTopicIds: ["03-linked-list", "06-hash-table"]
};

export default PROBLEM_DATA;
