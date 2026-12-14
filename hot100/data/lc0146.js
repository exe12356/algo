/* ==========================================================================
   hot100/data/lc0146.js — LeetCode 146：LRU 缓存（中等，链表 / 哈希 / 设计）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_OPS = 12;
const MAX_CAP = 4;

function fail(message) {
  return { ok: false, error: message };
}

/** 把操作串解析为 { ops } 或 { error }；支持 put(k,v) 与 get(k)。 */
function parseOps(text) {
  const ops = [];
  const re = /(put|get)\((-?\d+)(?:,(-?\d+))?\)/gi;
  let match;
  let consumed = 0;
  while ((match = re.exec(text))) {
    if (match.index !== consumed) {
      const gap = text.slice(consumed, match.index).replace(/[;,]/g, "");
      if (gap !== "") {
        return { error: `无法识别“${gap.slice(0, 20)}”，操作只支持 put(k,v) 或 get(k)。` };
      }
    }
    consumed = match.index + match[0].length;
    const kind = match[1].toLowerCase();
    const key = Number(match[2]);
    if (!Number.isSafeInteger(key)) return { error: `键 ${match[2]} 超出安全整数范围。` };
    if (kind === "get") {
      if (match[3] !== undefined) return { error: "get 只接受一个参数，例如 get(1)。" };
      ops.push({ kind: "get", key });
    } else {
      if (match[3] === undefined) return { error: "put 需要两个参数，例如 put(1,1)。" };
      const value = Number(match[3]);
      if (!Number.isSafeInteger(value)) return { error: `值 ${match[3]} 超出安全整数范围。` };
      ops.push({ kind: "put", key, value });
    }
  }
  const rest = text.slice(consumed).replace(/[;,]/g, "");
  if (rest !== "") return { error: `末尾有无法识别的内容“${rest.slice(0, 20)}”。` };
  if (ops.length === 0) return { error: "没有识别到任何操作，请写 put(1,1) 或 get(1)。" };
  return { ops };
}

/**
 * 解析 "容量|操作序列"，例如 "2|put(1,1),put(2,2),get(1)"。
 * 容量 1~4，操作 1~12 条；空串、非法操作、超长输入都返回 ok:false。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return fail("请输入“容量|操作序列”，例如：2|put(1,1),put(2,2),get(1)");
    }
    const text = String(raw).trim();
    if (text === "") {
      return fail("输入不能为空，请按“容量|操作序列”书写，例如：2|put(1,1),get(1)");
    }
    if (text.length > 400) return fail("输入过长，请把操作控制在 12 条以内。");
    const normalized = text.replace(/，/g, ",").replace(/；/g, ";").replace(/\s+/g, "");
    const parts = normalized.split("|");
    if (parts.length !== 2) return fail("请用 | 分隔容量与操作序列，例如：2|put(1,1),get(1)");
    if (!/^\d+$/.test(parts[0])) return fail(`容量必须是正整数，收到的是“${parts[0]}”。`);
    const capacity = Number(parts[0]);
    if (capacity < 1 || capacity > MAX_CAP) return fail(`容量需在 1~${MAX_CAP} 之间（动画上限）。`);
    const parsed = parseOps(parts[1]);
    if (parsed.error) return fail(parsed.error);
    if (parsed.ops.length > MAX_OPS) return fail(`操作数 ${parsed.ops.length} 超过动画上限 ${MAX_OPS}。`);
    return { ok: true, data: { capacity, ops: parsed.ops } };
  } catch (error) {
    return fail("输入格式有误，请按“容量|put(k,v),get(k)”书写。");
  }
}

/** hybrid-structure 载荷：哈希表、双向链表顺序、操作日志三个面板。 */
function buildLruVisual(order, values, opts) {
  const o = opts || {};
  const capacity = o.capacity || 1;
  const hotKey = o.hotKey;
  const listItems = order.map((key, index) => ({
    id: `k${key}`,
    label: `${key}=${values[key] === undefined ? "?" : values[key]}`,
    value: key,
    state: index === 0 ? "active" : index === order.length - 1 ? "swap" : "idle",
    badge: index === 0 ? "MRU" : index === order.length - 1 ? "LRU" : ""
  }));
  const mapItems = order.map((key) => ({
    id: `m${key}`,
    label: `${key} → ${key}=${values[key] === undefined ? "?" : values[key]}`,
    value: key,
    state: key === hotKey ? "active" : "idle"
  }));
  const log = (o.opLog || []).slice(-5);
  const opItems = log.map((line, index) => ({
    id: `op${index}`,
    label: line,
    value: line,
    state: index === log.length - 1 ? "swap" : "done"
  }));
  const links = order.map((key) => ({
    fromPanel: "map",
    fromId: `m${key}`,
    toPanel: "list",
    toId: `k${key}`,
    label: "",
    state: key === hotKey ? "active" : "idle"
  }));
  return {
    type: "hybrid-structure",
    operation: o.operation || "",
    panels: [
      { id: "map", title: "哈希表 key→节点", kind: "grid", items: mapItems, badge: `size=${mapItems.length}/${capacity}` },
      { id: "list", title: "双向链表（MRU→LRU）", kind: "list", items: listItems, badge: `cap=${capacity}` },
      { id: "ops", title: "操作与返回", kind: "log", items: opItems, badge: `${opItems.length} 条` }
    ],
    links
  };
}

/** linked-list 载荷：数组实现时把缓存顺序画成单链，扫描指针从 MRU 向后找。 */
function buildArrayLruVisual(items, opts) {
  const o = opts || {};
  const nodes = items.map((item, index) => ({
    id: `a${index}`,
    value: `${item.key}=${item.value}`,
    nextId: index + 1 < items.length ? `a${index + 1}` : null,
    prevId: null,
    state: index === o.scan ? "active" : index === 0 ? "done" : "idle",
    row: 0
  }));
  return {
    type: "linked-list",
    nodes,
    pointers: [
      { name: "MRU", nodeId: items.length ? "a0" : null, color: "a" },
      { name: "scan", nodeId: o.scan === undefined || o.scan >= items.length ? null : `a${o.scan}`, color: "b" },
      { name: "LRU", nodeId: items.length ? `a${items.length - 1}` : null, color: "c" }
    ],
    highlightEdge: ""
  };
}

/** 主场景：哈希表 + 双向链表实现 get/put。 */
function traceGenerateSteps(data) {
  const capacity = data.capacity;
  const ops = data.ops;
  const values = {};
  const order = [];
  const opLog = [];
  const steps = [];
  let quizUsed = 0;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) =>
    buildLruVisual(order.slice(), Object.assign({}, values), Object.assign({ capacity, opLog: opLog.slice() }, opts));

  push({
    title: "初始化：容量 " + capacity + "，空哈希表 + 空双向链表",
    description: `容量为 ${capacity}；哈希表负责 O(1) 找到节点，双向链表头部是最近使用 MRU，尾部是最久未用 LRU。所有节点初始为空。`,
    codeLines: { py: [2, 3, 4, 5, 6, 7, 8], js: [2, 3, 4, 5, 6, 7, 8] },
    variables: [
      { name: "capacity", value: String(capacity), changed: true },
      { name: "size", value: "0", changed: true }
    ],
    visual: visual({ operation: "init" }),
    invariant: "不变量：链表顺序就是使用顺序，头部最新、尾部最旧；哈希表与链表节点一一对应。"
  });

  push({
    title: `计划：执行 ${ops.length} 条操作`,
    description: `操作序列共 ${ops.length} 条：get 命中要移到头部并返回值，未命中返回 -1；put 已存在则更新并移到头部，不存在则插入并在超容量时淘汰尾部。`,
    codeLines: { py: [10, 16], js: [10, 16] },
    variables: [
      { name: "操作数", value: String(ops.length), changed: true },
      { name: "capacity", value: String(capacity), changed: false }
    ],
    visual: visual({ operation: "plan" }),
    invariant: "不变量：每次操作后链表与哈希表保持同步。"
  });

  for (let oi = 0; oi < ops.length; oi += 1) {
    const op = ops[oi];
    push({
      title: `操作 ${oi + 1}/${ops.length}：${op.kind}(${op.key}${op.kind === "put" ? "," + op.value : ""})`,
      description: `当前缓存 [${order.join(",")}]（大小 ${order.length}/${capacity}）；接下来执行 ${op.kind}，先看它是否命中，再决定移动、插入还是淘汰。`,
      codeLines: op.kind === "get" ? { py: [10], js: [10] } : { py: [16], js: [16] },
      variables: [
        { name: "操作", value: `${op.kind}(${op.key})`, changed: true },
        { name: "size", value: `${order.length}/${capacity}`, changed: false }
      ],
      visual: visual({ operation: `${op.kind}(${op.key})`, hotKey: op.key }),
      invariant: "不变量：缓存大小不超过容量，链表顺序即使用顺序。"
    });
    if (op.kind === "get") {
      const key = op.key;
      const hit = Object.prototype.hasOwnProperty.call(values, key);
      if (!hit) {
        opLog.push(`get(${key}) → -1`);
        push({
          title: `get(${key})：哈希表未命中`,
          description: `哈希表中没有键 ${key}，说明缓存里从来没有它；直接返回 -1，链表顺序不变。当前缓存 [${order.join(",")}]。`,
          codeLines: { py: [10, 11], js: [11] },
          variables: [
            { name: "key", value: String(key), changed: true },
            { name: "返回", value: "-1", changed: true },
            { name: "size", value: String(order.length), changed: false }
          ],
          visual: visual({ operation: `get(${key})`, hotKey: key }),
          invariant: "不变量：未命中不会改变缓存内容。"
        });
        continue;
      }
      const idx = order.indexOf(key);
      push({
        title: `get(${key})：命中，值是 ${values[key]}`,
        description: `哈希表以 O(1) 找到键 ${key}（值 ${values[key]}，当前在下标 ${idx}）；命中后必须把它移到 MRU，否则淘汰顺序会错。`,
        codeLines: { py: [12, 13], js: [12, 13] },
        variables: [
          { name: "key", value: String(key), changed: true },
          { name: "值", value: String(values[key]), changed: true },
          { name: "原位置", value: String(idx), changed: true }
        ],
        visual: visual({ operation: `get(${key}) hit`, hotKey: key }),
        invariant: "不变量：命中后该节点成为最近使用。"
      });
      order.splice(idx, 1);
      order.unshift(key);
      opLog.push(`get(${key}) → ${values[key]}`);
      const frame = {
        title: `get(${key})：移动到 MRU，返回 ${values[key]}`,
        description: `把键 ${key} 从下标 ${idx} 移到头部 0，链表变成 [${order.join(",")}]；返回值为 ${values[key]}。`,
        codeLines: { py: [13, 14], js: [13, 14] },
        variables: [
          { name: "返回", value: String(values[key]), changed: true },
          { name: "MRU", value: String(order[0]), changed: true }
        ],
        visual: visual({ operation: `move ${key} to front`, hotKey: key }),
        invariant: "不变量：刚访问的节点在链表头。"
      };
      if (quizUsed < 1) {
        quizUsed += 1;
        frame.quizPrompt = {
          question: `get(${key}) 命中后为什么还要移动节点？`,
          options: ["维护最近使用顺序，决定淘汰谁", "为了让哈希表变小", "因为返回值会改变"],
          answerIndex: 0,
          explanation: "LRU 按使用顺序淘汰最久未用的节点，命中即使用，必须移到 MRU。"
        };
      }
      push(frame);
    } else {
      const key = op.key;
      const value = op.value;
      const exists = Object.prototype.hasOwnProperty.call(values, key);
      if (exists) {
        const idx = order.indexOf(key);
        values[key] = value;
        push({
          title: `put(${key},${value})：键已存在，更新值`,
          description: `键 ${key} 已在缓存中，旧值被改成 ${value}；更新同样算一次使用，需要把节点移到 MRU。`,
          codeLines: { py: [16, 17, 18], js: [17, 18, 19] },
          variables: [
            { name: "key", value: String(key), changed: true },
            { name: "新值", value: String(value), changed: true },
            { name: "原位置", value: String(idx), changed: true }
          ],
          visual: visual({ operation: `put(${key},${value}) update`, hotKey: key }),
          invariant: "不变量：更新不改变缓存大小。"
        });
        order.splice(idx, 1);
        order.unshift(key);
        opLog.push(`put(${key},${value}) update`);
        push({
          title: `put(${key},${value})：移到 MRU`,
          description: `键 ${key} 移到头部，链表变成 [${order.join(",")}]；大小仍是 ${order.length}，没有淘汰。`,
          codeLines: { py: [19, 20], js: [20] },
          variables: [
            { name: "MRU", value: String(order[0]), changed: true },
            { name: "size", value: String(order.length), changed: false }
          ],
          visual: visual({ operation: `move ${key} to front`, hotKey: key }),
          invariant: "不变量：更新的键成为最近使用。"
        });
      } else {
        values[key] = value;
        order.unshift(key);
        opLog.push(`put(${key},${value}) insert`);
        push({
          title: `put(${key},${value})：新节点插到 MRU`,
          description: `键 ${key} 是新的：创建节点、写入哈希表、插到链表头部；当前大小 ${order.length}/${capacity}。`,
          codeLines: { py: [25, 26, 27], js: [28, 29, 30] },
          variables: [
            { name: "key", value: String(key), changed: true },
            { name: "size", value: `${order.length}/${capacity}`, changed: true }
          ],
          visual: visual({ operation: `put(${key},${value}) insert`, hotKey: key }),
          invariant: "不变量：新节点是最新使用的。"
        });
        if (order.length > capacity) {
          const lru = order[order.length - 1];
          order.pop();
          delete values[lru];
          opLog.push(`淘汰 LRU(${lru})`);
          push({
            title: `超出容量：淘汰 LRU ${lru}`,
            description: `大小 ${order.length + 1} 超过容量 ${capacity}；链表尾 ${lru} 是最久未用，删除它的哈希表项并从链表摘除。现在 [${order.join(",")}]。`,
            codeLines: { py: [21, 22, 23, 24], js: [23, 24, 25, 26, 27] },
            variables: [
              { name: "淘汰键", value: String(lru), changed: true },
              { name: "size", value: `${order.length}/${capacity}`, changed: true }
            ],
            visual: visual({ operation: `evict ${lru}`, hotKey: lru }),
            invariant: "不变量：缓存大小始终不超过容量。"
          });
        }
      }
    }
  }

  const finalGets = ops.filter((op) => op.kind === "get").map((op) => op.key);
  push({
    title: "结束：缓存最终状态",
    description: `全部 ${ops.length} 条操作执行完毕，缓存顺序 [${order.join("→")}]，共 ${order.length} 项；期间处理了 ${finalGets.length} 次 get，最久未用淘汰始终发生在尾部。`,
    codeLines: { py: [28, 29, 30], js: [32, 33, 34] },
    variables: [
      { name: "最终顺序", value: order.join("→"), changed: true },
      { name: "size", value: String(order.length), changed: false }
    ],
    visual: visual({ operation: "done" }),
    invariant: "终止：所有操作完成，链表与哈希表一致。"
  });

  return steps;
}

/** 对照场景：用数组/单链表实现，每次访问线性查找并移动，O(n)。 */
function contrastGenerateSteps(data) {
  const capacity = data.capacity;
  const ops = data.ops;
  const items = [];
  const steps = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：一个数组 items",
    description: `容量 ${capacity}，只用数组 items 保存 (key, value)，下标 0 是 MRU、末尾是 LRU；没有哈希表，查找只能从头扫描。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "capacity", value: String(capacity), changed: true },
      { name: "items", value: "[]", changed: true }
    ],
    visual: buildArrayLruVisual(items, {}),
    invariant: "不变量：items 按使用顺序排列，长度不超过容量。"
  });

  for (let oi = 0; oi < ops.length; oi += 1) {
    const op = ops[oi];
    const foundIndex = items.findIndex((item) => item.key === op.key);
    push({
      title: `${op.kind}(${op.key}${op.kind === "put" ? "," + op.value : ""})：线性扫描`,
      description: `从下标 0 开始找键 ${op.key}，当前数组 [${items.map((item) => `${item.key}=${item.value}`).join(",") || "空"}]；最多要扫 ${items.length} 个元素。`,
      codeLines: { py: [6, 7], js: [6, 7] },
      variables: [
        { name: "key", value: String(op.key), changed: true },
        { name: "扫描长度", value: String(items.length), changed: true }
      ],
      visual: buildArrayLruVisual(items, { scan: Math.max(0, foundIndex) }),
      invariant: "不变量：扫描过的元素都不是目标。"
    });

    if (op.kind === "get") {
      if (foundIndex === -1) {
        push({
          title: `get(${op.key})：未找到，返回 -1`,
          description: `扫完 ${items.length} 个元素都没找到键 ${op.key}，返回 -1；数组不变。`,
          codeLines: { py: [11], js: [9] },
          variables: [
            { name: "返回", value: "-1", changed: true }
          ],
          visual: buildArrayLruVisual(items, {}),
          invariant: "不变量：数组内容不变。"
        });
      } else {
        const item = items.splice(foundIndex, 1)[0];
        items.unshift(item);
        const frame = {
          title: `get(${op.key})：找到 ${item.value}，移到头部`,
          description: `在下标 ${foundIndex} 找到 ${op.key}=${item.value}，删除后插到下标 0；数组变成 [${items.map((x) => `${x.key}=${x.value}`).join(",")}]。`,
          codeLines: { py: [8, 9, 10], js: [10, 11, 12] },
          variables: [
            { name: "命中下标", value: String(foundIndex), changed: true },
            { name: "返回", value: String(item.value), changed: true }
          ],
          visual: buildArrayLruVisual(items, { scan: 0 }),
          invariant: "不变量：命中的元素移动到 MRU。"
        };
        if (!quizUsed) {
          quizUsed = true;
          frame.quizPrompt = {
            question: "数组实现每次 get 的主要代价是什么？",
            options: ["线性查找 + 移动元素 O(n)", "哈希 O(1)", "排序 O(n log n)"],
            answerIndex: 0,
            explanation: "没有哈希表，只能从头扫描；移动元素还要整体挪位，最坏 O(n)。"
          };
        }
        push(frame);
      }
    } else {
      if (foundIndex !== -1) {
        items.splice(foundIndex, 1);
        push({
          title: `put(${op.key},${op.value})：先删除旧项`,
          description: `键 ${op.key} 已存在（下标 ${foundIndex}），先删除旧项，稍后再把新值插到头部；长度暂时变成 ${items.length}。`,
          codeLines: { py: [13, 14, 15, 16], js: [15, 16, 17] },
          variables: [
            { name: "旧下标", value: String(foundIndex), changed: true },
            { name: "长度", value: String(items.length), changed: true }
          ],
          visual: buildArrayLruVisual(items, { scan: foundIndex }),
          invariant: "不变量：同一键不会出现两次。"
        });
      }
      items.unshift({ key: op.key, value: op.value });
      push({
        title: `put(${op.key},${op.value})：插到头部`,
        description: `新项 ${op.key}=${op.value} 插到下标 0，数组长度 ${items.length}（容量 ${capacity}）；头是最新使用。`,
        codeLines: { py: [17], js: [18] },
        variables: [
          { name: "长度", value: `${items.length}/${capacity}`, changed: true }
        ],
        visual: buildArrayLruVisual(items, { scan: 0 }),
        invariant: "不变量：新项位于 MRU。"
      });
      if (items.length > capacity) {
        const removed = items.pop();
        push({
          title: `超出容量：删除尾部 ${removed.key}`,
          description: `长度 ${items.length + 1} 超过 ${capacity}，删除最久未用的尾部 ${removed.key}=${removed.value}；现在长度 ${items.length}。`,
          codeLines: { py: [18, 19], js: [17] },
          variables: [
            { name: "删除键", value: String(removed.key), changed: true },
            { name: "长度", value: String(items.length), changed: true }
          ],
          visual: buildArrayLruVisual(items, {}),
          invariant: "不变量：长度不超过容量。"
        });
      }
    }
  }

  push({
    title: "结束：数组最终状态",
    description: `全部操作完成，数组为 [${items.map((item) => `${item.key}=${item.value}`).join(",")}]，共 ${items.length} 项；每次操作平均 O(n)，而哈希表 + 双向链表是 O(1)。`,
    codeLines: { py: [19], js: [19] },
    variables: [
      { name: "最终数组", value: items.map((item) => `${item.key}=${item.value}`).join(","), changed: true }
    ],
    visual: buildArrayLruVisual(items, {}),
    invariant: "终止：数组顺序即使用顺序。"
  });

  return steps;
}

const TRACE_CODE_PY = `class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.map = {}
        self.head = Node(0, 0)
        self.tail = Node(0, 0)
        self.head.next = self.tail
        self.tail.prev = self.head
    def get(self, key):
        if key not in self.map:
            return -1
        node = self.map[key]
        self.move_to_front(node)
        return node.val
    def put(self, key, value):
        if key in self.map:
            node = self.map[key]
            node.val = value
            self.move_to_front(node)
            return
        if len(self.map) == self.cap:
            lru = self.tail.prev
            self.remove(lru)
            del self.map[lru.key]
        node = Node(key, value)
        self.map[key] = node
        self.add_to_front(node)
    def move_to_front(self, node):
        self.remove(node)
        self.add_to_front(node)
    def remove(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev
    def add_to_front(self, node):
        node.next = self.head.next
        node.prev = self.head
        self.head.next.prev = node
        self.head.next = node`;

const TRACE_CODE_JS = `class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
    this.head = new Node(0, 0);
    this.tail = new Node(0, 0);
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  get(key) {
    if (!this.map.has(key)) return -1;
    const node = this.map.get(key);
    this.moveToFront(node);
    return node.val;
  }
  put(key, value) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.val = value;
      this.moveToFront(node);
      return;
    }
    if (this.map.size === this.cap) {
      const lru = this.tail.prev;
      this.remove(lru);
      this.map.delete(lru.key);
    }
    const node = new Node(key, value);
    this.map.set(key, node);
    this.addToFront(node);
  }
  moveToFront(node) {
    this.remove(node);
    this.addToFront(node);
  }
  remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }
  addToFront(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  }
}`;

const CONTRAST_CODE_PY = `class LRUCacheArray:
    def __init__(self, capacity):
        self.cap = capacity
        self.items = []
    def get(self, key):
        for i, (k, v) in enumerate(self.items):
            if k == key:
                item = self.items.pop(i)
                self.items.insert(0, item)
                return v
        return -1
    def put(self, key, value):
        for i, (k, v) in enumerate(self.items):
            if k == key:
                self.items.pop(i)
                break
        self.items.insert(0, (key, value))
        if len(self.items) > self.cap:
            self.items.pop()`;

const CONTRAST_CODE_JS = `class LRUCacheArray {
  constructor(capacity) {
    this.cap = capacity;
    this.items = [];
  }
  get(key) {
    const i = this.items.findIndex((it) => it.key === key);
    if (i === -1) return -1;
    const item = this.items.splice(i, 1)[0];
    this.items.unshift(item);
    return item.value;
  }
  put(key, value) {
    const i = this.items.findIndex((it) => it.key === key);
    if (i !== -1) this.items.splice(i, 1);
    this.items.unshift({ key, value });
    if (this.items.length > this.cap) this.items.pop();
  }
}`;

const PROBLEM_DATA = {
  id: "lc0146",
  number: 146,
  order: 35,
  title: "LRU 缓存",
  difficulty: "中等",
  categoryId: "linked-list",
  estimatedTime: "30~50 分钟",
  signals: ["最近最少使用", "哈希定位", "双向链表", "容量淘汰"],
  tags: ["哈希表", "链表", "设计"],
  relatedTopicIds: ["03-linked-list", "06-hash-table"],
  primaryVisualizer: "hybrid-structure",
  secondaryVisualizers: ["linked-list", "hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0146",
  hrefHot: "problem.html?id=lc0146",
  dataFile: "hot100/data/lc0146.js",
  oneLiner: "哈希表负责 O(1) 定位，双向链表维护使用顺序：每次访问移到头部，超容量就淘汰尾部。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：设计一个 LRU（最近最少使用）缓存，支持 get(key) 与 put(key, value)，容量固定。get 命中时返回对应的值并把它标记为“最近使用”；put 时若键已存在就更新并标记最近使用，若不存在就插入，超出容量时淘汰最久未使用的键。</p><p>get 和 put 都必须 O(1)。只用一个哈希表无法知道“谁最久未用”，只用一个链表查找又太慢，所以经典做法是“哈希表 + 双向链表”：哈希表存 key 到节点，链表维护使用顺序。</p><p>链表头是 MRU（最近使用），尾部是 LRU（最久未用）。访问一个节点就把 it 摘下来插到头，淘汰时删尾。</p>",
    examples: [
      {
        input: "capacity = 2, put(1,1), put(2,2), get(1), put(3,3), get(2)",
        output: "get(1) = 1；get(2) = -1",
        explanation:
          "put 1、put 2 后缓存 2,1（头 MRU）；get(1) 命中并把 1 移到头；put(3,3) 超容量淘汰尾部 2；所以 get(2) 返回 -1。"
      },
      {
        input: "capacity = 1, put(2,1), get(2), put(3,2), get(2), get(3)",
        output: "get(2)=1（第一次），get(2)=-1，get(3)=2",
        explanation: "容量 1：put(3,2) 会淘汰 2；之后 get(2) 未命中，get(3) 命中。"
      }
    ],
    constraints: [
      "1 <= capacity <= 3000：容量可以很大，但动画限制在 1~4 以便观察淘汰。",
      "0 <= key <= 10000，0 <= value <= 100000：键值范围大，哈希表必须按 key 直接定位。",
      "最多调用 2*10^5 次 get 和 put：必须 O(1)，O(n) 的数组移动会超时。",
      "get 未命中返回 -1：-1 是哨兵，真实 value 不会为负。",
      "put 已存在的 key 必须更新值并刷新使用顺序：更新也算一次使用。"
    ],
    terms: [
      "LRU：最久未使用的项，优先淘汰。",
      "MRU：最近使用的项，放在链表头。",
      "双向链表：支持 O(1) 摘除任意节点。",
      "容量：缓存最多保存的键数。",
      "哨兵头尾：避免删除时判空。"
    ]
  },

  hints: [
    "识别题型：题目要求“O(1) 读写 + 按最近使用淘汰”，同时需要查找和顺序两种能力；看到这种组合，第一反应是哈希表 + 双向链表。",
    "找不变量：链表顺序就是使用顺序，头部 MRU、尾部 LRU；哈希表里每个 key 恰好对应链表中的一个节点，两者集合一致。",
    "选数据结构：哈希表负责定位，双向链表负责 O(1) 摘除与插入；get/put 命中后都要把节点移到头部，超容量时删除尾部并同步删除哈希表项。"
  ],

  analogyHtml:
    "<p>生活类比：书桌旁只有固定几个格子放常用资料。每次用到一份，就把它抽出来放到最上面；要找资料时按名字查索引（哈希表）立刻知道它在不在；桌子满了，就扔掉最底下最久没碰过的那份。索引告诉你“在哪”，叠放顺序告诉你“多久没用了”，两者缺一不可。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：数组保存顺序</div><div class=\"compare-body\"><ul><li>get 需要线性找 key，命中后还要把元素移动到头部，整体 O(n)。</li><li>put 同样要查找与搬移，最坏 O(n)；n 大时超时。</li></ul><div class=\"compare-highlight\">冗余来源：查找和移动都依赖线性扫描，没有把“位置”直接记下来。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：哈希表 + 双向链表</div><div class=\"compare-body\"><ul><li>哈希表 O(1) 定位节点，双向链表 O(1) 摘除/插入。</li><li>get/put 都是 O(1)，额外空间 O(capacity)。</li></ul><div class=\"compare-highlight\">优化依据：哈希表补“查找”，双向链表补“顺序”，各司其职。</div></div></div>",

  insightHtml:
    "<p>状态定义：哈希表 map 把 key 映射到节点；双向链表按使用顺序排列，head.next 是 MRU，tail.prev 是 LRU；节点同时保存 key 与 value。</p><p>转移：get(key) 命中 → moveToFront(node) → 返回 value；put 已存在 → 更新 value 并 moveToFront；put 不存在 → 若满则删除 tail.prev（并从 map 删除它的 key）→ 新建节点插到头部。</p><p>为什么正确：每次访问都让节点成为最新，链表尾部就是最久未用；淘汰尾部符合 LRU 定义。哈希表与链表同步增删，查询和顺序始终一致。</p><p>哨兵 head/tail 让插入删除不需要判断空链表，所有操作都是固定几步。</p>",

  proofHtml:
    "<p>初始化：map 为空，head 与 tail 互指，链表无真实节点；不变量“map 的键集合等于链表节点集合”成立。</p><p>保持：get 命中只调整链表顺序，不改变集合；put 更新只改 value；put 新增先（必要时）删除尾部节点并同步删除 map 项，再插入新节点并写入 map。每种操作后两个集合仍一致，且链表头部是最新使用。</p><p>终止：所有操作完成后，若再 get，命中则返回正确 value 并刷新顺序；未命中返回 -1；若再 put，淘汰的仍是尾部最久未用节点。</p>",

  walkthroughHtml:
    "<p>capacity=2，操作 put(1,1)、put(2,2)、get(1)、put(3,3)、get(2)：</p><ol><li>put(1,1)：缓存 [1]；链表 1（MRU=LRU）。</li><li>put(2,2)：缓存 [2,1]；2 是 MRU，1 是 LRU。</li><li>get(1)：命中 1，返回 1，移到头部 → [1,2]；此时 2 是最久未用。</li><li>put(3,3)：3 是新键，插入 → [3,1,2] 大小 3 超容量 2；淘汰尾部 2 → [3,1]。</li><li>get(2)：哈希表已无 2，返回 -1。</li><li>若再 get(1)：命中，返回 1，并移到头部 → [1,3]。</li></ol>",

  complexity: {
    time: "O(1)",
    space: "O(capacity)",
    best: "O(1)",
    worst: "O(1)",
    amortized: "O(1)",
    reason:
      "get 与 put 都只做常数次哈希表操作和双向链表指针操作：查找 O(1)、摘除 O(1)、插入头部 O(1)、删除尾部 O(1)。额外空间是哈希表与链表各保存最多 capacity 个节点，共 O(capacity)。数组实现则是 O(n)。",
    prerequisites: ["双向链表可 O(1) 摘除节点", "哈希表 O(1) 平均查找", "容量固定"],
    signals: ["LRU", "get/put O(1)", "哈希 + 双向链表", "容量淘汰"]
  },

  figures: [
    {
      id: "fig-hash-dll",
      title: "哈希表 + 双向链表：定位与移动",
      instruction:
        "点击哈希条目、MRU/LRU 节点、摘除与插入热点；切换“结构快照 / get 命中四步”视角，再拖动滑杆对比访问前后的顺序。",
      caption: "哈希表回答“在哪”，双向链表回答“多久没用”，两个结构必须同步更新。",
      svgModes: [
        {
          id: "mode-structure",
          label: "结构快照：capacity=2",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="LRU 结构快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">map: 1→节点A，2→节点B；链表 A ⇄ B</text>
  <g data-hotspot="hs-map" tabindex="0">
    <rect x="50" y="80" width="200" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="150" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">哈希表</text>
    <text x="150" y="130" text-anchor="middle" font-size="11" fill="var(--text-primary)">1 → A</text>
    <text x="150" y="150" text-anchor="middle" font-size="11" fill="var(--text-primary)">2 → B</text>
  </g>
  <g data-hotspot="hs-head" tabindex="0">
    <rect x="310" y="80" width="120" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="370" y="107" text-anchor="middle" font-size="13" fill="var(--text-primary)">head 哨兵</text>
  </g>
  <g data-hotspot="hs-mru" tabindex="0">
    <rect x="460" y="80" width="110" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="515" y="107" text-anchor="middle" font-size="13" fill="var(--text-primary)">A: 1</text>
  </g>
  <g data-hotspot="hs-lru" tabindex="0">
    <rect x="600" y="80" width="110" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="655" y="107" text-anchor="middle" font-size="13" fill="var(--text-primary)">B: 2</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="460" y="180" width="250" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="585" y="207" text-anchor="middle" font-size="12" fill="var(--text-primary)">tail 哨兵：淘汰时删 tail.prev</text>
  </g>
  <g data-hotspot="hs-sync" tabindex="0">
    <rect x="50" y="270" width="660" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="297" text-anchor="middle" font-size="12" fill="var(--text-primary)">map 与链表集合必须一致：删链表节点时同步删 map[key]</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-map",
              title: "哈希表：key → 节点",
              detail:
                "map 的键是缓存 key，值是链表节点引用；有了它，get(key) 不用扫描链表，直接 O(1) 拿到节点。删除节点时也要同步删除对应的键，两边永远是同一批对象。"
            },
            {
              id: "hs-head",
              title: "head 哨兵",
              detail:
                "head 是虚拟节点，head.next 永远是最新使用的节点；插入头部就是插在 head 与 head.next 之间，不需要判空。插入新节点时只需改 head 和 head.next 两条边。"
            },
            {
              id: "hs-mru",
              title: "MRU：最近使用 A",
              detail:
                "A 保存 key=1、value=1，是最近使用的节点；每次 get 或 put 命中 1，都要把 A 摘下来插到 head 后面。它的位置决定下一次淘汰的边界，必须随访问更新。"
            },
            {
              id: "hs-lru",
              title: "LRU：最久未用 B",
              detail:
                "B 在链表尾部，是最久未使用的节点；缓存超容量时，淘汰的永远是 B，并同步 delete map[2]。容量满时先删它，再把新节点插到头部。"
            },
            {
              id: "hs-tail",
              title: "tail 哨兵",
              detail:
                "tail 是虚拟尾，tail.prev 是真正的 LRU；删除尾部时用 tail.prev.prev 与 tail 重新相连，避免空指针判断。双向链表的好处就是能从尾部直接 O(1) 摘除。"
            },
            {
              id: "hs-sync",
              title: "两结构同步",
              detail:
                "哈希表和链表是同一批节点的两种索引：只删链表不删 map 会留下幽灵节点，只删 map 不删链表会浪费容量。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "get(1) 之前",
              afterLabel: "get(1) 之后",
              sliderLabel: "拖动滑杆对比访问前后的链表顺序",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"访问前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">MRU [2] ⇄ [1] LRU</text><text x=\"380\" y=\"194\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">2 最新，1 最旧</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"访问后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">MRU [1] ⇄ [2] LRU</text><text x=\"380\" y=\"194\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">1 被访问后变成最新</text></svg>"
            }
          ]
        },
        {
          id: "mode-get",
          label: "get 命中四步",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="get 命中四步">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">get(1)：查表 → 摘除 → 插头 → 返回值</text>
  <g data-hotspot="hs-step-lookup" tabindex="0">
    <rect x="60" y="72" width="620" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">① map.has(1)：命中，拿到节点 A</text>
  </g>
  <g data-hotspot="hs-step-remove" tabindex="0">
    <rect x="60" y="128" width="620" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="155" text-anchor="middle" font-size="13" fill="var(--text-primary)">② 从链表摘除 A：A.prev.next = A.next</text>
  </g>
  <g data-hotspot="hs-step-insert" tabindex="0">
    <rect x="60" y="184" width="620" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="211" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ 插到 head 之后：A.next = head.next</text>
  </g>
  <g data-hotspot="hs-step-return" tabindex="0">
    <rect x="60" y="240" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="267" text-anchor="middle" font-size="13" fill="var(--text-primary)">④ 返回 A.value；map 不变</text>
  </g>
  <g data-hotspot="hs-step-miss" tabindex="0">
    <rect x="60" y="300" width="620" height="30" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="320" text-anchor="middle" font-size="12" fill="var(--text-primary)">未命中则直接返回 -1，不移动任何节点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-step-lookup",
              title: "① 查表",
              detail:
                "map.has(key) 判断是否存在，map.get(key) 拿到节点；哈希平均 O(1)，不需要遍历链表。哈希表的键是整数 key，值是链表节点引用，所以平均 O(1) 就能定位任意节点。"
            },
            {
              id: "hs-step-remove",
              title: "② 摘除",
              detail:
                "双向链表摘除只需改两个指针：node.prev.next = node.next，node.next.prev = node.prev；这也是必须用双向链表的原因。摘除时要保证前后两个节点直接相连，不能留下悬空指针。"
            },
            {
              id: "hs-step-insert",
              title: "③ 插到头部",
              detail:
                "把节点插到哨兵 head 与 head.next 之间：node.next = head.next；node.prev = head；再修两条反向指针。插入后 head.next 指向新 MRU，原来的 MRU 变成第二个节点，整个过程只有常数次赋值。"
            },
            {
              id: "hs-step-return",
              title: "④ 返回值",
              detail:
                "最后返回 node.value；哈希表内容不变，只是链表顺序变了，所以 O(1)。返回值来自节点保存的 value，不是 key，也不是哈希表本身。"
            },
            {
              id: "hs-step-miss",
              title: "未命中分支",
              detail:
                "key 不在 map 时直接返回 -1，不能创建节点，也不能移动任何指针；否则会污染缓存顺序。未命中是纯读操作，缓存内容和顺序都保持不变。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "mru", label: "最近使用" },
        { name: "lru", label: "最久未用" }
      ]
    },
    {
      id: "fig-capacity",
      title: "容量与淘汰顺序",
      instruction:
        "点击容量 2、容量 3、淘汰项与命中项热点；切换两个容量视角，开关图例查看 MRU 与 LRU 的颜色。",
      caption: "容量决定链表最多几个节点；淘汰永远发生在尾部，与容量大小无关。",
      svgModes: [
        {
          id: "mode-cap2",
          label: "capacity=2：插第三个就淘汰",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="容量 2">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">put(3,3) 前：[1] ⇄ [2]，容量 2</text>
  <g data-hotspot="hs-cap2-mru" tabindex="0">
    <rect x="100" y="90" width="160" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="180" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">1（MRU）</text>
  </g>
  <g data-hotspot="hs-cap2-lru" tabindex="0">
    <rect x="300" y="90" width="160" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">2（LRU）</text>
  </g>
  <g data-hotspot="hs-cap2-new" tabindex="0">
    <rect x="500" y="90" width="160" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="580" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">put(3,3)</text>
  </g>
  <g data-hotspot="hs-cap2-evict" tabindex="0">
    <rect x="100" y="190" width="560" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="217" text-anchor="middle" font-size="12" fill="var(--text-primary)">超容量：删除尾部 2 与 map[2]，结果 [3] ⇄ [1]</text>
  </g>
  <g data-hotspot="hs-cap2-hit" tabindex="0">
    <rect x="100" y="260" width="560" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="287" text-anchor="middle" font-size="12" fill="var(--text-primary)">之后 get(2) 未命中返回 -1；get(1) 命中并移到头部</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-cap2-mru",
              title: "MRU：1",
              detail:
                "1 刚被 put 或 get，位于头部；容量满时它最安全，不会被淘汰。如果马上 get(1)，它还会被移到头部，位置不变，所以最安全。"
            },
            {
              id: "hs-cap2-lru",
              title: "LRU：2",
              detail:
                "2 在最久未用的尾部；再插入新键时它就是第一个被淘汰的对象。它也是链表尾，删除时直接改 tail.prev 即可。"
            },
            {
              id: "hs-cap2-new",
              title: "put(3,3)",
              detail:
                "新键 3 先插入头部，大小暂时变成 3；发现超过容量 2 后，再删除尾部。插入后大小暂时是 3，必须马上检查容量。"
            },
            {
              id: "hs-cap2-evict",
              title: "淘汰尾部",
              detail:
                "删除尾部节点 2，并同步 map.delete(2)；结果为 [3] ⇄ [1]，大小回到 2。淘汰与插入是一条完整操作，任何一步都不能少，否则大小失控。"
            },
            {
              id: "hs-cap2-hit",
              title: "淘汰后的查询",
              detail:
                "get(2) 返回 -1；get(1) 命中并把 1 移到头部。淘汰与命中互不影响，顺序始终由访问更新，所以命中后 1 又变成 MRU，LRU 变成 3，下一次淘汰会删 3。"
            }
          ]
        },
        {
          id: "mode-cap3",
          label: "capacity=3：更晚才淘汰",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="容量 3">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">容量 3：[1] ⇄ [2] ⇄ [3]</text>
  <g data-hotspot="hs-cap3-list" tabindex="0">
    <rect x="80" y="90" width="600" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">MRU 1 ← 2 ← 3 LRU（双向）</text>
  </g>
  <g data-hotspot="hs-cap3-insert" tabindex="0">
    <rect x="80" y="160" width="600" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="187" text-anchor="middle" font-size="13" fill="var(--text-primary)">put(4,4)：暂时 4 项，仍淘汰尾部 3</text>
  </g>
  <g data-hotspot="hs-cap3-hit" tabindex="0">
    <rect x="80" y="230" width="600" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="257" text-anchor="middle" font-size="13" fill="var(--text-primary)">get(3)：命中后 3 移到头部，尾部换成 2</text>
  </g>
  <g data-hotspot="hs-cap3-note" tabindex="0">
    <rect x="80" y="300" width="600" height="30" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="320" text-anchor="middle" font-size="12" fill="var(--text-primary)">容量越大命中率越高，但占用空间也越大</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-cap3-list",
              title: "容量 3 的链表",
              detail:
                "链表最多 3 个真实节点；头部 1 最新、尾部 3 最旧，所有节点都在哈希表中有对应项。头和尾都是哨兵，真实节点夹在中间。"
            },
            {
              id: "hs-cap3-insert",
              title: "插入第 4 项",
              detail:
                "put(4,4) 后大小为 4 超过 3，淘汰尾部 3；容量越大，淘汰发生得越晚。容量大时，同样的操作序列可能一次都不淘汰，缓存命中率更高。"
            },
            {
              id: "hs-cap3-hit",
              title: "命中改变淘汰顺序",
              detail:
                "get(3) 命中后，3 被移到头部，尾部变成 2；下一次淘汰的就是 2，而不是 3。这也说明 LRU 的顺序完全由访问决定，与 key 大小无关。"
            },
            {
              id: "hs-cap3-note",
              title: "容量与命中率",
              detail:
                "容量越大，缓存命中率通常越高，但内存占用也越大；LRU 只是在给定容量下尽量保留最近使用的数据。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "mru", label: "MRU" },
        { name: "lru", label: "LRU" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-lru",
      title: "主解法：哈希表 + 双向链表",
      kind: "trace",
      visualizerType: "hybrid-structure",
      summary:
        "本场景用三个面板同步展示哈希表、双向链表（MRU→LRU）和操作日志：get 命中后移到头部，put 更新或插入，超容量淘汰尾部并同步删除哈希项。每一帧显示当前键值、命中位置与返回结果，并高亮对应代码行。",
      presets: [
        {
          label: "常规：容量 2，命中 + 淘汰",
          value: "2|put(1,1),put(2,2),get(1),put(3,3),get(2),put(4,4),get(1),get(3),get(4)",
          explanation: "经典 LRU 用例，包含命中、淘汰与未命中。"
        },
        {
          label: "边界：容量 1",
          value: "1|put(1,1),get(1),put(2,2),get(1),get(2)",
          explanation: "每次 put 新键都会淘汰旧键。"
        },
        {
          label: "反直觉：先未命中再重复 get",
          value: "2|get(9),put(1,1),get(1),get(1),put(2,2),put(3,3),get(2)",
          explanation: "重复 get 只刷新顺序，不改变大小。"
        }
      ],
      inputHint: {
        hint: "输入“容量|操作”，操作为 put(k,v) 或 get(k)，用逗号分隔，例如：2|put(1,1),get(1)",
        placeholder: "例如: 2|put(1,1),put(2,2),get(1)",
        example: "1|put(1,1),get(1),put(2,2),get(1)",
        limits: `容量 1~${MAX_CAP}，操作 1~${MAX_OPS} 条；键值必须是整数；非法操作与超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "构造函数。",
          "3": "保存容量。",
          "4": "哈希表。",
          "5": "哨兵头。",
          "6": "哨兵尾。",
          "7": "头指向尾。",
          "8": "尾指回头。",
          "10": "get 入口。",
          "11": "未命中返回 -1。",
          "12": "取出节点。",
          "13": "移到头部。",
          "14": "返回 value。",
          "16": "put 入口。",
          "17": "键已存在。",
          "18": "更新值。",
          "19": "刷新顺序。",
          "21": "超出容量。",
          "22": "取尾部 LRU。",
          "23": "从链表摘除。",
          "24": "同步删哈希项。",
          "25": "新建节点。",
          "26": "写入哈希表。",
          "27": "插到头部。",
          "28": "移动节点。",
          "29": "先摘除。",
          "30": "再插头。",
          "31": "摘除函数。",
          "32": "前驱接后继。",
          "33": "后继接前驱。",
          "34": "插入函数。",
          "35": "新节点接旧头。",
          "36": "新节点前驱是 head。",
          "37": "旧头前驱更新。",
          "38": "head 指向新节点。"
        },
        js: {
          "3": "保存容量。",
          "4": "哈希表。",
          "5": "哨兵头。",
          "6": "哨兵尾。",
          "7": "头尾相连。",
          "8": "尾指回头。",
          "11": "未命中返回 -1。",
          "12": "取出节点。",
          "13": "移到头部。",
          "17": "键已存在。",
          "18": "更新值。",
          "20": "刷新顺序。",
          "23": "超出容量。",
          "24": "尾部 LRU。",
          "25": "摘除。",
          "26": "删哈希项。",
          "28": "新节点。",
          "29": "写入哈希表。",
          "30": "插到头部。",
          "32": "移动函数。",
          "33": "先摘除。",
          "34": "再插头。",
          "36": "摘除函数。",
          "37": "前驱接后继。",
          "38": "后继接前驱。",
          "40": "插入函数。",
          "41": "新节点接旧头。",
          "42": "前驱是 head。",
          "43": "旧头前驱更新。",
          "44": "head 指向新节点。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：链表顺序即使用顺序（头 MRU、尾 LRU）；哈希表键集合与链表节点集合完全一致。",
      quizPromptCount: 1,
      ariaLabel: "LRU 主场景：哈希表、双向链表与操作日志三个面板随 get/put 同步更新。"
    },
    {
      id: "scene-contrast-array",
      title: "对照：数组 / 单链表的线性实现",
      kind: "contrast",
      visualizerType: "linked-list",
      summary:
        "本场景不用哈希表，只用数组保存 (key,value) 顺序：每次操作从头线性查找，命中后删除并插到头部，超容量删除尾部。每一帧显示扫描指针与数组顺序，用来对比 O(n) 与主解法的 O(1)。",
      presets: [
        {
          label: "常规：容量 2",
          value: "2|put(1,1),put(2,2),get(1),put(3,3),get(2)",
          explanation: "同样用例，但每次 get/put 都要扫描与搬移。"
        },
        {
          label: "边界：容量 1",
          value: "1|put(1,1),get(1),put(2,2),get(1)",
          explanation: "数组长度始终不超过 1。"
        },
        {
          label: "反直觉：多次未命中",
          value: "2|get(1),get(2),put(1,1),get(1)",
          explanation: "未命中也要扫完全部元素。"
        }
      ],
      inputHint: {
        hint: "输入“容量|操作”，例如：2|put(1,1),get(1)",
        placeholder: "例如: 2|put(1,1),put(2,2),get(1)",
        example: "1|put(1,1),get(1)",
        limits: `容量 1~${MAX_CAP}，操作 1~${MAX_OPS} 条；数组实现最坏 O(n)，动画限制规模以便观察。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "构造函数。",
          "3": "容量。",
          "4": "数组保存顺序。",
          "6": "get 入口。",
          "7": "线性查找。",
          "8": "命中。",
          "9": "取出元素。",
          "10": "插到头部。",
          "11": "返回 value。",
          "12": "未命中。",
          "13": "put 入口。",
          "14": "先查找旧键。",
          "15": "命中旧键。",
          "16": "删除旧项。",
          "17": "插入新项。",
          "18": "超容量。",
          "19": "删除尾部。"
        },
        js: {
          "2": "容量。",
          "3": "数组。",
          "6": "get 入口。",
          "7": "线性查找。",
          "8": "未命中。",
          "9": "取出命中项。",
          "10": "插到头部。",
          "11": "返回 value。",
          "13": "put 入口。",
          "14": "查找旧键。",
          "15": "删除旧项。",
          "16": "插入新项。",
          "17": "超容量。",
          "18": "删除尾部。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：数组按使用顺序排列，下标 0 是 MRU、末尾是 LRU，长度不超过容量。",
      quizPromptCount: 1,
      ariaLabel: "数组实现对照场景：单链顺序条与扫描指针联动，展示线性查找和搬移。"
    }
  ],

  pitfalls: [
    {
      title: "命中后忘记移动到头部",
      badHtml: "<p>错误做法：get 命中只返回 value，不调整链表顺序。</p>",
      goodHtml: "<p>正确做法：命中后先 moveToFront，再返回 value。</p>",
      badCode: "if key in cache:\n    return cache[key].val",
      goodCode: "if key in cache:\n    node = cache[key]\n    move_to_front(node)\n    return node.val",
      why: "get 也是“使用”，不刷新顺序会让真正最久未用的节点留在中间，淘汰出错。"
    },
    {
      title: "淘汰时只删链表不删哈希表",
      badHtml: "<p>错误做法：删除 tail.prev 后没有 del map[key]。</p>",
      goodHtml: "<p>正确做法：删除链表节点的同时删除哈希表项。</p>",
      badCode: "lru = tail.prev\nremove(lru)",
      goodCode: "lru = tail.prev\nremove(lru)\ndel map[lru.key]",
      why: "哈希表残留会导致 get 命中一个已经不在链表里的节点，缓存大小与内容不一致。"
    },
    {
      title: "put 已存在的键又新建节点",
      badHtml: "<p>错误做法：不判断 key 是否存在，直接新建节点插头。</p>",
      goodHtml: "<p>正确做法：存在则更新 value 并 moveToFront，直接返回。</p>",
      badCode: "node = Node(key, value)\nmap[key] = node\nadd_to_front(node)",
      goodCode: "if key in map:\n    node = map[key]\n    node.val = value\n    move_to_front(node)\n    return",
      why: "同一键会出现两个节点，哈希表指向新的、旧节点仍占容量，淘汰顺序错乱。"
    }
  ],

  interview: [
    {
      question: "为什么必须用双向链表，单向链表行不行？",
      answer:
        "淘汰和移动都要在 O(1) 内把节点从当前位置摘下来。单链表删除节点需要前驱，命中节点时无法 O(1) 找到前驱；双向链表有 prev 指针，摘除只改两条边。也可以用额外哈希存前驱，但本质还是双向。",
      followUp: "如果用有序字典（Python dict）呢？"
    },
    {
      question: "并发场景下 LRU 缓存要注意什么？",
      answer:
        "哈希表与链表的更新必须原子，通常用一把互斥锁包住 get/put；高并发可以分片，每个分片一把锁，但要接受全局 LRU 变成近似。还要注意 get 会写链表，所以读操作也需要写锁。",
      followUp: "读写锁为什么不能直接用于 get？"
    },
    {
      question: "如何把淘汰策略换成 LFU？",
      answer:
        "每个 key 维护频率计数，再用“频率桶 + 双向链表”或者小顶堆找最小频率；访问时频率加一并移动桶。复杂度可以做到 O(1)，但结构比 LRU 复杂，需要额外维护频率到桶的映射。",
      followUp: "频率相同的键按什么顺序淘汰？"
    }
  ],

  quiz: [
    {
      question: "LRU 缓存的核心数据结构组合是？",
      options: ["哈希表 + 双向链表", "数组 + 栈", "堆 + 队列"],
      answerIndex: 0,
      explanation: "哈希表定位，双向链表维护顺序并支持 O(1) 摘除。"
    },
    {
      question: "get 命中后必须做什么？",
      options: ["把节点移到 MRU", "删除节点", "清空哈希表"],
      answerIndex: 0,
      explanation: "访问即使用，要刷新顺序，否则淘汰的不是最久未用。"
    },
    {
      question: "容量满时淘汰哪个节点？",
      options: ["链表尾部 LRU", "链表头部 MRU", "哈希表第一个键"],
      answerIndex: 0,
      explanation: "尾部最久未用，符合 LRU 定义；同时要删除哈希项。"
    },
    {
      question: "put 遇到已存在的 key 应该？",
      options: ["更新值并移到头部", "再新建一个节点", "忽略本次调用"],
      answerIndex: 0,
      explanation: "更新也是一次使用，不能产生重复节点。"
    }
  ],

  relatedProblems: [
    { id: "lc0138", reason: "随机链表复制同样用哈希表 + 链表，可对照混合结构的设计。" },
    { id: "lc0206", reason: "双向链表的摘除与插入建立在单链表指针操作之上。" },
    { id: "lc0025", reason: "K 个一组翻转链表也强调组内重连与组间拼接。" }
  ],

  relatedTopicIds: ["03-linked-list", "06-hash-table"]
};

export default PROBLEM_DATA;
