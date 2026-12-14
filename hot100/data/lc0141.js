/* ==========================================================================
   hot100/data/lc0141.js — LeetCode 141：环形链表（简单，链表）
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

function parseValueList(text) {
  const parts = text.split(",");
  const nums = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") return { error: "检测到空项（连续逗号或末尾逗号）。" };
    if (!/^-?\d+$/.test(token)) return { error: `“${token}”不是合法整数。` };
    const value = Number(token);
    if (value < MIN_VALUE || value > MAX_VALUE) return { error: `节点值 ${value} 超出 32 位整数范围。` };
    nums.push(value);
  }
  return { nums };
}

/** 解析 "3,2,0,-4|pos=1"；pos 为 -1 表示无环，否则是尾节点指向的下标。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入节点值与环入口，例如：3,2,0,-4|pos=1；无环写 pos=-1。" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请写“节点值列表|pos=环入口下标”。" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，最多 ${MAX_NODES} 个节点。` };
    }
    const normalized = text.replace(/；/g, "|").replace(/，/g, ",").replace(/：/g, ":");
    const pipeParts = normalized.split("|");
    if (pipeParts.length > 2) {
      return { ok: false, error: "只允许一个“|”分隔节点值与 pos。" };
    }
    const listText = pipeParts[0].trim();
    if (listText === "") return { ok: false, error: "缺少节点值列表。" };
    const parsed = parseValueList(listText);
    if (parsed.error) return { ok: false, error: parsed.error };
    const nums = parsed.nums;
    if (nums.length === 0) return { ok: false, error: "节点列表不能为空。" };
    if (nums.length > MAX_NODES) {
      return { ok: false, error: `节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。` };
    }
    let pos = -1;
    if (pipeParts.length === 2) {
      const posText = pipeParts[1].trim();
      const m = posText.match(/^pos\s*=\s*(-?\d+)$/i);
      if (!m) {
        return { ok: false, error: `“${posText}”格式不对，请写 pos=数字。` };
      }
      pos = Number(m[1]);
    }
    if (pos < -1 || pos > nums.length - 1) {
      return { ok: false, error: `pos=${pos} 越界，应在 -1~${nums.length - 1}。` };
    }
    return { ok: true, data: { nums, pos } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“节点值列表|pos=环入口下标”书写。" };
  }
}

function nextIndex(index, length, pos) {
  if (index === null || index === undefined) return null;
  if (index + 1 < length) return index + 1;
  return pos >= 0 ? pos : null;
}

/** linked-list 载荷：尾节点 next 指回环入口，形成回弧。 */
function buildCycleVisual(values, pos, opts) {
  const o = opts || {};
  const n = values.length;
  const nodes = values.map((value, index) => {
    let state = "idle";
    if (index === o.slow && index === o.fast) state = "swap";
    else if (index === o.slow) state = "active";
    else if (index === o.fast) state = "swap";
    else if (o.meet !== undefined && o.meet !== null && index === o.meet) state = "done";
    return {
      id: `n${index}`,
      value,
      nextId: nextIndex(index, n, pos) === null ? null : `n${nextIndex(index, n, pos)}`,
      state,
      row: 0
    };
  });
  const pointers = [];
  if (o.slow !== undefined && o.slow !== null) pointers.push({ name: "slow", nodeId: `n${o.slow}`, color: "a" });
  if (o.fast !== undefined && o.fast !== null) pointers.push({ name: "fast", nodeId: `n${o.fast}`, color: "b" });
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** hash-map 载荷：已访问节点集合，每访问一个节点新增一个桶。 */
function buildSetVisual(values, opts) {
  const o = opts || {};
  const visited = o.visited || [];
  const buckets = visited.map((index) => ({
    key: `节点${index}`,
    items: [{ key: "值", value: String(values[index]), state: index === o.current ? "active" : "done" }],
    state: index === o.current ? "active" : "done"
  }));
  return {
    type: "hash-map",
    buckets,
    hotKey: o.current === undefined ? undefined : `节点${o.current}`,
    probePath: o.current === undefined ? [] : [`节点${o.current}`],
    sidePanel: [
      { label: "已访问", value: String(visited.length) },
      { label: "当前", value: o.current === undefined ? "无" : `节点${o.current}(${values[o.current]})` },
      { label: "额外空间", value: `O(${visited.length})` }
    ],
    capacity: Math.max(4, visited.length)
  };
}

/** 主场景：Floyd 快慢指针。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const pos = data.pos;
  const n = values.length;
  const steps = [];
  let slow = 0;
  let fast = 0;
  let iterations = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：slow 与 fast 都在头节点",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点，环入口 pos=${pos}（${pos < 0 ? "无环" : `尾节点指向节点 ${pos}`}）；slow 每轮走 1 步，fast 每轮走 2 步。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "slow", value: `0(${values[0]})`, changed: true },
      { name: "fast", value: `0(${values[0]})`, changed: true },
      { name: "pos", value: String(pos), changed: true }
    ],
    visual: buildCycleVisual(values, pos, { slow, fast }),
    invariant: "不变量：fast 的位置始终是 slow 的两倍步数；有环时两者必在环内相遇。",
    annotation: "同一起点，速度不同"
  });

  push({
    title: "相对速度：fast 每轮比 slow 多走 1 步",
    description: `把 slow 看作静止，fast 每轮净靠近 1 个节点；环长 L 有限，所以最多 L 轮就会追上，不会跳过。${pos < 0 ? "若没有环，fast 会先到达 null。" : `本例环长约为 ${n - pos}。`}`,
    codeLines: { py: [4], js: [4] },
    variables: [
      { name: "相对速度", value: "1 节点/轮", changed: true },
      { name: "slow", value: "0", changed: false },
      { name: "fast", value: "0", changed: false }
    ],
    visual: buildCycleVisual(values, pos, { slow, fast }),
    invariant: "不变量：相对速度恒为 1，追及时不会越过。",
    annotation: "追及问题的核心"
  });

  while (fast !== null && nextIndex(fast, n, pos) !== null) {
    if (steps.length >= MAX_STEPS) break;
    iterations += 1;
    push({
      title: `第 ${iterations} 轮：检查 fast=${fast} 与 fast.next=${nextIndex(fast, n, pos)}`,
      description: `fast 指向节点 ${fast}（值 ${values[fast]}），它的下一个是节点 ${nextIndex(fast, n, pos)}；两者都非空，可以安全地走两步。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "fast", value: `${fast}(${values[fast]})`, changed: false },
        { name: "fast.next", value: String(nextIndex(fast, n, pos)), changed: false }
      ],
      visual: buildCycleVisual(values, pos, { slow, fast }),
      invariant: "不变量：进入循环前 fast 与 fast.next 都非空。"
    });

    slow = nextIndex(slow, n, pos);
    push({
      title: `slow 走一步到 ${slow}（值 ${values[slow]}）`,
      description: `slow 从上一位置前进到节点 ${slow}，值为 ${values[slow]}；slow 走过的步数等于轮数 ${iterations}。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "slow", value: `${slow}(${values[slow]})`, changed: true },
        { name: "fast", value: `${fast}(${values[fast]})`, changed: false }
      ],
      visual: buildCycleVisual(values, pos, { slow, fast }),
      invariant: "slow 始终在环内或进入环的路径上。"
    });

    fast = nextIndex(nextIndex(fast, n, pos), n, pos);
    push({
      title: `fast 走两步到 ${fast === null ? "null" : `${fast}（值 ${values[fast]}）`}`,
      description: `fast 连走两步，${fast === null ? `到达 null（第 ${iterations} 轮，fast 共走了 ${iterations * 2} 步），说明链表没有环。` : `到达节点 ${fast}，值为 ${values[fast]}；fast 走过的步数是 slow 的两倍。`}`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "slow", value: `${slow}(${values[slow]})`, changed: false },
        { name: "fast", value: fast === null ? "null" : `${fast}(${values[fast]})`, changed: true }
      ],
      visual: buildCycleVisual(values, pos, { slow, fast }),
      invariant: "不变量：fast 的位置是 slow 的两倍步数。"
    });

    if (fast === null) break;

    const met = slow === fast;
    const compareFrame = {
      title: met ? `相遇！slow = fast = ${slow}` : `比较：slow=${slow}，fast=${fast}，不相等`,
      description: met
        ? `slow 与 fast 同时指向节点 ${slow}（值 ${values[slow]}），第 ${iterations} 轮追上，证明存在环，返回 true。`
        : `slow 在 ${slow}、fast 在 ${fast}，两者不同；继续下一轮，fast 每轮净靠近 1 个节点。`,
      codeLines: { py: [7, 8], js: [7, 8] },
      variables: [
        { name: "slow", value: String(slow), changed: false },
        { name: "fast", value: String(fast), changed: false },
        { name: "相遇", value: String(met), changed: true }
      ],
      visual: buildCycleVisual(values, pos, { slow, fast, meet: met ? slow : null }),
      invariant: "不变量：若存在环，slow 与 fast 最终必相等。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      compareFrame.quizPrompt = {
        question: `slow 在 ${slow}、fast 在 ${fast}，下一轮两者的距离会怎么变？`,
        options: ["fast 净靠近 slow 1 个节点", "slow 会跳过 fast", "两者距离保持不变"],
        answerIndex: 0,
        explanation: "fast 每轮走 2 步、slow 走 1 步，环内相对距离每轮减 1，所以最终必然相遇。"
      };
    }
    push(compareFrame);

    if (met) {
      let walker = slow;
      const seen = [];
      for (let k = 0; k < n; k += 1) {
        seen.push(walker);
        walker = nextIndex(walker, n, pos);
        if (walker === slow) break;
      }
      for (let k = 0; k < seen.length; k += 1) {
        push({
          title: `环内验证第 ${k + 1} 步：节点 ${seen[k]}（值 ${values[seen[k]]}）`,
          description: `从相遇点 ${slow} 沿 next 走，第 ${k + 1} 步到达节点 ${seen[k]}；再走 ${seen.length - k - 1} 步就会回到相遇点，环长 ${seen.length}。`,
          codeLines: { py: [8], js: [8] },
          variables: [
            { name: "walker", value: String(seen[k]), changed: true },
            { name: "环长", value: String(seen.length), changed: false }
          ],
          visual: buildCycleVisual(values, pos, { slow, fast, meet: seen[k] }),
          invariant: "不变量：沿 next 一直走会回到相遇点，环闭合。"
        });
      }
      push({
        title: "结论：有环，返回 true",
        description: `相遇后沿 next 绕一圈回到节点 ${slow}，环长 ${seen.length}；快慢指针共走了 ${iterations} 轮，返回 true。`,
        codeLines: { py: [8], js: [8] },
        variables: [{ name: "结果", value: "true", changed: true }],
        visual: buildCycleVisual(values, pos, { slow, fast, meet: slow }),
        invariant: "终止：已证明存在环。",
        annotation: "有环判定完成"
      });
      return steps;
    }
  }

  push({
    title: "fast 到达 null：没有环，返回 false",
    description: `fast 走到 null（或 fast.next 为 null），说明链表在某处终止，不存在环；共走了 ${iterations} 轮，返回 false。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "fast", value: "null", changed: true },
      { name: "结果", value: "false", changed: true }
    ],
    visual: buildCycleVisual(values, pos, { slow }),
    invariant: "终止：fast 无法再走两步，链表中没有环。",
    annotation: "无环：fast 先到终点"
  });

  return steps;
}

/** 对照场景：哈希集合记录访问过的节点。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const pos = data.pos;
  const n = values.length;
  const steps = [];
  const visited = [];
  let curr = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：空集合，curr 指向头节点",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点，pos=${pos}；用一个集合记录访问过的节点引用，沿 next 逐个前进，遇到重复节点即有环。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "seen", value: "{}", changed: true },
      { name: "curr", value: `0(${values[0]})`, changed: true }
    ],
    visual: buildSetVisual(values, { visited, current: 0 }),
    invariant: "不变量：集合里恰好保存从头部到 curr 之前访问过的节点。",
    annotation: "用空间换思路直观"
  });

  for (let guard = 0; guard < n + 1; guard += 1) {
    if (steps.length >= MAX_STEPS) break;
    const already = visited.indexOf(curr) >= 0;
    const frame = {
      title: already ? `节点 ${curr} 已在集合中` : `检查节点 ${curr}（值 ${values[curr]}）`,
      description: already
        ? `curr 回到节点 ${curr}（值 ${values[curr]}），它之前访问过，说明 next 指回了旧节点，存在环，返回 true。`
        : `节点 ${curr}（值 ${values[curr]}）不在集合里；把它加入集合，然后沿 next 前进。`,
      codeLines: { py: [4, 5], js: [4, 5] },
      variables: [
        { name: "curr", value: `${curr}(${values[curr]})`, changed: true },
        { name: "seen.size", value: String(visited.length), changed: false }
      ],
      visual: buildSetVisual(values, { visited, current: curr }),
      invariant: "不变量：集合内都是到过且不重复的节点。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: "沿 next 前进时，什么时候可以断定有环？",
        options: ["遇到一个已经在集合里的节点", "节点值重复", "走到链表中间"],
        answerIndex: 0,
        explanation: "集合按节点引用判重；再次遇到同一节点说明路径绕回来了。"
      };
    }
    push(frame);
    if (already) {
      push({
        title: "结论：有环，返回 true",
        description: `节点 ${curr} 第二次被访问，集合大小 ${visited.length}，返回 true；这就是用 O(n) 空间换来的直观判定。`,
        codeLines: { py: [5, 6], js: [5, 6] },
        variables: [{ name: "结果", value: "true", changed: true }],
        visual: buildSetVisual(values, { visited, current: curr }),
        invariant: "终止：重复访问即存在环。"
      });
      return steps;
    }
    visited.push(curr);
    push({
      title: `加入集合：节点 ${curr}`,
      description: `把节点 ${curr} 放入集合，集合大小从 ${visited.length - 1} 变成 ${visited.length}；curr 前进到 ${nextIndex(curr, n, pos) === null ? "null" : `节点 ${nextIndex(curr, n, pos)}`}。`,
      codeLines: { py: [6, 7], js: [7, 8] },
      variables: [
        { name: "seen.size", value: String(visited.length), changed: true },
        { name: "next", value: String(nextIndex(curr, n, pos)), changed: true }
      ],
      visual: buildSetVisual(values, { visited, current: curr }),
      invariant: "不变量：集合大小等于已访问的不重复节点数。"
    });
    curr = nextIndex(curr, n, pos);
    if (curr === null) break;
  }

  push({
    title: "curr 到达 null：没有环，返回 false",
    description: `curr 变成 null，说明从头部出发的路径自然结束，没有回到任何旧节点；集合里保存了 ${visited.length} 个节点，返回 false。`,
    codeLines: { py: [9], js: [10] },
    variables: [
      { name: "curr", value: "null", changed: true },
      { name: "seen.size", value: String(visited.length), changed: false },
      { name: "结果", value: "false", changed: true }
    ],
    visual: buildSetVisual(values, { visited }),
    invariant: "终止：路径结束且没有重复节点。",
    annotation: "无环：走到 null"
  });

  return steps;
}

const TRACE_CODE_PY = `def has_cycle(head):
    slow = head
    fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False`;

const TRACE_CODE_JS = `function hasCycle(head) {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      return true;
    }
  }
  return false;
}`;

const CONTRAST_CODE_PY = `def has_cycle_set(head):
    seen = set()
    curr = head
    while curr:
        if curr in seen:
            return True
        seen.add(curr)
        curr = curr.next
    return False`;

const CONTRAST_CODE_JS = `function hasCycleSet(head) {
  const seen = new Set();
  let curr = head;
  while (curr) {
    if (seen.has(curr)) return true;
    seen.add(curr);
    curr = curr.next;
  }
  return false;
}`;

const PROBLEM_DATA = {
  id: "lc0141",
  number: 141,
  order: 25,
  title: "环形链表",
  difficulty: "简单",
  categoryId: "linked-list",
  estimatedTime: "20~35 分钟",
  signals: ["判断有环", "快慢指针", "Set 判重", "追及问题"],
  tags: ["链表", "双指针", "哈希"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0141",
  hrefHot: "problem.html?id=lc0141",
  dataFile: "hot100/data/lc0141.js",
  oneLiner: "快慢指针在环内做追及：相对速度恒为 1，有环必相遇，无环 fast 先到 null。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个链表的头节点 head，判断链表中是否有环。所谓环，就是某个节点的 next 沿着走能回到之前出现过的节点，而不是 null。</p><p>题目常用 pos 表示环入口：尾节点的 next 指向下标为 pos 的节点；pos = -1 表示没有环。注意 pos 只用于描述测试数据，函数本身拿不到它。</p><p>进阶要求：用 O(1) 额外空间解决，也就是 Floyd 快慢指针。</p>",
    examples: [
      {
        input: "head = [3,2,0,-4], pos = 1",
        output: "true",
        explanation:
          "尾节点 -4 的 next 指回下标 1 的节点 2，形成 2→0→-4→2 的环；快慢指针在节点 3 处相遇。"
      },
      {
        input: "head = [1,2], pos = -1",
        output: "false",
        explanation:
          "尾节点 2 的 next 是 null，链表终止；fast 走两步就到 null，返回 false。"
      }
    ],
    constraints: [
      "节点数 0~10^4：规模大，O(n²) 的“每个节点向后找一圈”不可取；O(n) 的快慢指针或哈希集合更合适。",
      "-10^5 <= Node.val <= 10^5：值可能重复，不能用值判断是否访问过，必须用节点引用。",
      "pos 为 -1 或 0~n-1：pos 只描述数据结构，算法本身不能读取它，必须靠指针走。",
      "链表结构不允许修改：不能给节点加 visited 标记，也不能反转链表来判环。",
      "要求 O(1) 空间：哈希集合是 O(n) 空间，只能作为对照解法。"
    ],
    terms: [
      "环：从某节点出发沿 next 能回到自己。",
      "相遇：slow 与 fast 指向同一个节点。",
      "相对速度：fast 比 slow 每轮多走 1 步。",
      "追及：在同一条环上，速度差为 1 时必然追上。",
      "pos：测试数据里尾节点指向的下标，仅用于描述。"
    ]
  },

  hints: [
    "识别题型：题目是“链表是否有环 + O(1) 空间”；看到“重复访问”“绕圈”且不能存集合，就该想到用两个速度不同的指针。",
    "找不变量：fast 每轮走两步、slow 走一步，fast 的位置始终是 slow 的两倍步数；若两者进入同一个环，fast 相对 slow 每轮净追 1 个节点，环长有限，所以一定追上且不会跳过。",
    "选数据结构：不需要容器，两个引用 slow、fast 即可；循环条件 fast && fast.next 同时保证走两步不越界，无环时 fast 先到 null。"
  ],

  analogyHtml:
    "<p>生活类比：操场跑道上，一个跑者速度是另一个的两倍，两人同时从同一个入口出发。如果跑道是环形（或者有一段闭环），快的人一定会在某一刻从后面追上慢的人；如果跑道是一条有尽头的直道，快的人会先跑到终点停下。关键不在他们跑了多远，而在于“快的人每轮净追上一格”，所以不会从旁边跳过去。</p><p>另一种做法是沿途在每根柱子上贴名字（集合），一旦看到柱子已经有名字，就说明绕回来了；这需要随身带很多贴纸（O(n) 空间）。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：逐节点向后扫 / 哈希集合</div><div class=\"compare-body\"><ul><li>对每个节点沿 next 走最多 n 步，看是否回到自己：时间 O(n²)。</li><li>哈希集合记录访问过的节点：时间 O(n)，但额外空间 O(n)。</li></ul><div class=\"compare-highlight\">冗余来源：要么重复走同一段路，要么把整条路径都存下来。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：Floyd 快慢指针</div><div class=\"compare-body\"><ul><li>slow 一步、fast 两步，有环必定相遇，无环 fast 先到 null。</li><li>时间 O(n)，额外空间 O(1)，不修改链表。</li></ul><div class=\"compare-highlight\">优化依据：相对速度恒为 1，追及过程不需要保存任何历史节点。</div></div></div>",

  insightHtml:
    "<p>状态定义：slow 与 fast 是当前两个指针的位置；每轮 slow 走一步、fast 走两步。</p><p>不变量：fast 走过的步数始终是 slow 的两倍。</p><p>为什么有环必相遇：设环长为 L。一旦两者都进入环，fast 相对 slow 每轮靠近 1 个节点；在 L 轮之内必然重合，因为相对距离在 0~L-1 之间循环递减，不会跳过 0。</p><p>为什么无环必结束：没有环时 fast 每轮前进 2，最多 n/2 轮就到达 null（或 next 为 null），循环条件 fast && fast.next 不再成立。</p><p>复杂度：时间 O(n)，空间 O(1)。</p>",

  proofHtml:
    "<p>初始化：slow=fast=head，两者都未进入环，不变量“fast 步数是 slow 两倍”成立。</p><p>保持：每轮 slow 走 1、fast 走 2，步数比例保持 2:1；若两者都在环内，设相对距离为 d（fast 落后 slow d 个节点），下一轮 d 变成 (d-1) mod L，始终向 0 靠近。</p><p>终止：有环时 d 最终为 0，返回 true；无环时 fast 或 fast.next 为 null，返回 false。两种终止都与定义一致。</p>",

  walkthroughHtml:
    "<ol><li>初始：[3,2,0,-4]，pos=1，slow=0，fast=0。</li><li>第 1 轮：slow=1（值 2），fast=2（值 0），不相等。</li><li>第 2 轮：slow=2（值 0），fast=1（值 2），不相等。</li><li>第 3 轮：slow=3（值 -4），fast=3（值 -4），相遇，返回 true。</li><li>验证环：从相遇点 3 沿 next 回到 1、2、3，环长 3，闭合。</li><li>另一个例子 [1,2], pos=-1：第 1 轮 slow=1、fast=null，循环条件失败，返回 false。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(1)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "无环时 fast 最多走 n/2 轮到达 null；有环时两者进入环后最多再走 L 轮相遇，总步数也不超过 2n。额外空间只有 slow、fast 两个引用；集合写法是 O(n)。最好情况是头节点自环，第一轮就相遇。",
    prerequisites: ["单链表 next 指针", "允许只读遍历", "节点引用可比较"],
    signals: ["判断有环", "O(1) 空间", "快慢指针", "追及"]
  },

  figures: [
    {
      id: "fig-speed",
      title: "追及问题：相对速度恒为 1",
      instruction:
        "点击 slow、fast、环与相遇点热点；切换“链表快照 / 相对距离”视角，拖动滑杆对比相遇前后的位置。",
      caption: "fast 每轮净追 1 格，所以一定追上，且不会跳过。",
      svgModes: [
        {
          id: "mode-track",
          label: "快照：slow=2，fast=0",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="环形链表快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="38" text-anchor="middle" font-size="14" fill="var(--text-primary)">[3,2,0,-4]，pos=1：尾节点 -4 指回节点 2</text>
  <g data-hotspot="hs-node0" tabindex="0"><rect x="90" y="100" width="80" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="130" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">3</text></g>
  <g data-hotspot="hs-node1" tabindex="0"><rect x="210" y="100" width="80" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="250" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
  <g data-hotspot="hs-node2" tabindex="0"><rect x="330" y="100" width="80" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="370" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text></g>
  <g data-hotspot="hs-node3" tabindex="0"><rect x="450" y="100" width="80" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/><text x="490" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">-4</text></g>
  <g data-hotspot="hs-cycle" tabindex="0">
    <path d="M 490 148 Q 380 250 250 148" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 5"/>
    <polygon points="250,148 262,138 262,158" fill="var(--accent)"/>
    <text x="380" y="240" text-anchor="middle" font-size="12" fill="var(--accent)">尾节点 -4 的 next 指回节点 2，形成环</text>
  </g>
  <g data-hotspot="hs-slow" tabindex="0">
    <polygon points="350,64 370,64 360,80" fill="var(--algo-ptr-a)"/>
    <text x="360" y="56" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow（1 步/轮）</text>
  </g>
  <g data-hotspot="hs-fast" tabindex="0">
    <polygon points="470,64 490,64 480,80" fill="var(--algo-ptr-b)"/>
    <text x="480" y="56" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">fast（2 步/轮）</text>
  </g>
  <g data-hotspot="hs-meet" tabindex="0">
    <rect x="90" y="286" width="580" height="34" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-primary)">第 3 轮：slow 与 fast 都到节点 3（-4），相遇返回 true</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-node0",
              title: "节点 0：值 3",
              detail:
                "头节点，不在环上；它是进入环之前的路径，指针从它出发，但只经过一次。"
            },
            {
              id: "hs-node1",
              title: "环入口：节点 1",
              detail:
                "尾节点指向节点 1（pos=1），它是环的入口；从它开始 2→0→-4→2 循环，环长 3。"
            },
            {
              id: "hs-node2",
              title: "节点 2",
              detail:
                "环内节点，fast 在某轮会跳过它，但 slow 会逐个经过；相对距离每轮减 1，不会因为 fast 跳格而漏掉相遇。"
            },
            {
              id: "hs-node3",
              title: "相遇节点：3",
              detail:
                "第 3 轮 slow 与 fast 同时到达节点 3（值 -4），这是两者第一次重合的位置。"
            },
            {
              id: "hs-cycle",
              title: "回弧：尾指回入口",
              detail:
                "尾节点 -4 的 next 不是 null 而是节点 1，画成一条回弧；有环的判定本质上就是看沿着 next 是否回到旧节点。"
            },
            {
              id: "hs-slow",
              title: "slow：每轮 1 步",
              detail:
                "slow 每轮只走一步，所以它不会跳过环内任何节点；它的位置也是“轮数”的计数器。"
            },
            {
              id: "hs-fast",
              title: "fast：每轮 2 步",
              detail:
                "fast 每轮走两步，位置是 slow 的两倍；无环时它会更快到达 null，有环时它在环内追上 slow。"
            },
            {
              id: "hs-meet",
              title: "相遇即结论",
              detail:
                "相遇时直接返回 true，不需要知道环入口；如果要找入口（LC 142），再从头部与相遇点同步走即可。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "第 2 轮",
              afterLabel: "第 3 轮",
              sliderLabel: "拖动滑杆对比相遇前后",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"第2轮\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">slow=2，fast=1</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">相对距离 1</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"第3轮\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">slow=3，fast=3</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">相对距离 0：相遇</text></svg>"
            }
          ]
        },
        {
          id: "mode-relative",
          label: "相对距离：每轮减 1",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="相对距离">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">环长 L=3：相对距离 d 的变化</text>
  <g data-hotspot="hs-d2" tabindex="0"><rect x="90" y="80" width="150" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="165" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">d = 2</text></g>
  <g data-hotspot="hs-d1" tabindex="0"><rect x="270" y="80" width="150" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="345" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">d = 1</text></g>
  <g data-hotspot="hs-d0" tabindex="0"><rect x="450" y="80" width="150" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="525" y="108" text-anchor="middle" font-size="14" fill="var(--text-primary)">d = 0 相遇</text></g>
  <g data-hotspot="hs-rel-why" tabindex="0">
    <rect x="90" y="160" width="510" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="345" y="188" text-anchor="middle" font-size="13" fill="var(--text-primary)">fast 走 2 步、slow 走 1 步 ⇒ 相对靠近 2-1 = 1</text>
  </g>
  <g data-hotspot="hs-rel-mod" tabindex="0">
    <rect x="90" y="228" width="510" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="345" y="256" text-anchor="middle" font-size="13" fill="var(--text-primary)">d 降到 0 前按环长取模：0 → L-1 → ... → 0，必然经过 0</text>
  </g>
  <g data-hotspot="hs-rel-nocycle" tabindex="0">
    <rect x="90" y="296" width="510" height="34" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="345" y="318" text-anchor="middle" font-size="12" fill="var(--text-primary)">无环时没有“取模”，fast 直接到 null</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-d2",
              title: "相对距离 d=2",
              detail:
                "d 表示 fast 落后 slow 的节点数（沿环方向）。每轮 fast 多走 1 步，d 就减 1。"
            },
            {
              id: "hs-d1",
              title: "d=1",
              detail:
                "再走一轮 d 变成 0；因为速度差恰好是 1，d 只会逐个减少，不会从 1 跳到 L-1 以外的值。"
            },
            {
              id: "hs-d0",
              title: "d=0：相遇",
              detail:
                "相对距离为 0 意味着两个指针指向同一个节点，直接返回 true；这就是追及问题的终点。"
            },
            {
              id: "hs-rel-why",
              title: "速度差 1",
              detail:
                "fast 两步、slow 一步，差值恒为 1；这是“不会跳过”的关键，若 fast 走三步就可能跳过 slow。"
            },
            {
              id: "hs-rel-mod",
              title: "取模循环",
              detail:
                "在环上距离是模 L 意义下的：d 从 2 到 1 到 0；如果 d=0 之前经过 L-1，也只是说明 fast 在环上落后一整圈，最终仍会到 0。"
            },
            {
              id: "hs-rel-nocycle",
              title: "无环时没有取模",
              detail:
                "没有环时，fast 走到 null 就停止，不存在“绕回来追及”的过程；所以循环条件必须同时检查 fast 与 fast.next。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "drag-token"],
      draggables: [{ id: "fast-speed", axis: "x", min: 1, max: 3, valueLabel: "fast 每轮步数" }],
      legend: [
        { name: "cycle", label: "环" },
        { name: "path", label: "入环前路径" }
      ],
      frameLinks: {
        "hs-meet": { sceneId: "scene-trace-floyd", frame: 14 }
      }
    },
    {
      id: "fig-set",
      title: "集合判重：用空间换直观",
      instruction:
        "点击集合条目、当前节点与空间热点；切换“集合快照 / 空间对比”视角，查看每次访问如何新增条目。",
      caption: "集合写法时间 O(n) 但空间 O(n)，快慢指针只用两个引用。",
      svgModes: [
        {
          id: "mode-set",
          label: "集合：已存节点 0、1、2",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="集合判重">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">seen = {节点0, 节点1, 节点2}，当前 curr = 节点3</text>
  <g data-hotspot="hs-set0" tabindex="0"><rect x="90" y="90" width="110" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="145" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点0 (3)</text></g>
  <g data-hotspot="hs-set1" tabindex="0"><rect x="220" y="90" width="110" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="275" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点1 (2)</text></g>
  <g data-hotspot="hs-set2" tabindex="0"><rect x="350" y="90" width="110" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="405" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点2 (0)</text></g>
  <g data-hotspot="hs-curr" tabindex="0"><rect x="500" y="90" width="140" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="570" y="118" text-anchor="middle" font-size="13" fill="var(--text-primary)">curr = 节点3</text></g>
  <g data-hotspot="hs-dup" tabindex="0">
    <rect x="90" y="180" width="550" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="365" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">节点3 的 next 指回节点1 ⇒ 节点1 已在集合 ⇒ 有环</text>
  </g>
  <g data-hotspot="hs-space" tabindex="0">
    <rect x="90" y="250" width="550" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="365" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(n)：集合保存每个访问过的节点引用</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-set0",
              title: "集合条目：节点0",
              detail:
                "把节点引用作为键，而不是值；节点 0 的值是 3，集合里保存的是这个对象的身份。"
            },
            {
              id: "hs-set1",
              title: "集合条目：节点1",
              detail:
                "节点 1 是环入口；当 curr 再次到达它时，seen.has(curr) 返回 true。"
            },
            {
              id: "hs-set2",
              title: "集合条目：节点2",
              detail:
                "节点 2 也在集合里；集合大小随访问节点数线性增长，这正是 O(n) 空间的来源。"
            },
            {
              id: "hs-curr",
              title: "当前节点 3",
              detail:
                "curr 正在节点 3；检查它不在集合后加入，再沿 next 前进。"
            },
            {
              id: "hs-dup",
              title: "重复访问即判环",
              detail:
                "节点 3 的 next 回到节点 1，而节点 1 已在集合中，于是立即返回 true；判定直观但依赖保存历史。"
            },
            {
              id: "hs-space",
              title: "空间代价",
              detail:
                "集合最多保存 n 个节点引用，额外空间 O(n)；快慢指针只用两个引用，因此进阶要求更偏好 Floyd。"
            }
          ]
        },
        {
          id: "mode-compare",
          label: "两种判环方式对比",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="两种判环方式">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">Floyd vs 哈希集合</text>
  <g data-hotspot="hs-cmp-time" tabindex="0"><rect x="70" y="76" width="620" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="380" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间：两者都是 O(n)</text></g>
  <g data-hotspot="hs-cmp-space" tabindex="0"><rect x="70" y="136" width="620" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="380" y="164" text-anchor="middle" font-size="13" fill="var(--text-primary)">空间：Floyd O(1)，集合 O(n)</text></g>
  <g data-hotspot="hs-cmp-modify" tabindex="0"><rect x="70" y="196" width="620" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="380" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">两者都不修改链表结构</text></g>
  <g data-hotspot="hs-cmp-why" tabindex="0"><rect x="70" y="256" width="620" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="380" y="284" text-anchor="middle" font-size="13" fill="var(--text-primary)">Floyd 依赖“相对速度 1”，集合依赖“重复引用”</text></g>
  <g data-hotspot="hs-cmp-choose" tabindex="0"><rect x="70" y="308" width="620" height="28" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="380" y="327" text-anchor="middle" font-size="12" fill="var(--text-primary)">面试首选 Floyd，集合写法用于快速验证</text></g>
</svg>`,
          hotspots: [
            {
              id: "hs-cmp-time",
              title: "时间相同",
              detail:
                "集合写法每个节点最多访问一次，Floyd 每个节点也最多被走常数次，两者都是 O(n)。"
            },
            {
              id: "hs-cmp-space",
              title: "空间差异",
              detail:
                "这是核心区别：集合要保存所有访问过的节点，Floyd 只维护两个指针，所以进阶要求 O(1) 时只能选 Floyd。"
            },
            {
              id: "hs-cmp-modify",
              title: "都不改结构",
              detail:
                "两种方法都只读遍历，不修改 next；这与“标记访问过”的写法不同，后者会破坏输入。"
            },
            {
              id: "hs-cmp-why",
              title: "原理不同",
              detail:
                "Floyd 靠追及（相对速度 1），集合靠重复引用；前者是几何/数论直觉，后者是空间换直观。"
            },
            {
              id: "hs-cmp-choose",
              title: "如何选择",
              detail:
                "面试优先 Floyd 并说明正确性；集合写法可作为对照或用于需要返回环入口的场景（LC 142 也可以直接用集合）。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "seen", label: "已访问集合" },
        { name: "space", label: "空间代价" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-floyd",
      title: "Floyd 快慢指针：追及判环",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示 O(1) 空间主解法：slow 每轮一步、fast 每轮两步；有环时进入环后相对速度恒为 1，必然相遇；无环时 fast 先到 null。每一帧显示两个指针的位置、回弧与相遇判定，并同步高亮 Python 与 JS 代码；相遇后还会沿 next 走一圈验证环闭合。",
      presets: [
        {
          label: "常规：4 节点，环入口 1",
          value: "3,2,0,-4|pos=1",
          explanation: "第 3 轮在节点 3 相遇，环长 3。"
        },
        {
          label: "边界：6 节点无环",
          value: "1,2,3,4,5,6|pos=-1",
          explanation: "fast 先到 null，循环结束返回 false。"
        },
        {
          label: "反直觉：值全相同，头节点成环",
          value: "1,1,1|pos=0",
          explanation: "三个节点值相同且尾节点指回头部；靠引用而不是值判断，仍在环内相遇。"
        }
      ],
      inputHint: {
        hint: "格式：节点值逗号分隔|pos=环入口下标，例如：3,2,0,-4|pos=1；无环写 pos=-1。",
        placeholder: "例如: 3,2,0,-4|pos=1",
        example: "3,2,0,-4|pos=1",
        limits: `最多 ${MAX_NODES} 个节点；pos 必须在 -1~节点数-1；空串、非整数、超长输入返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "slow 从头开始。",
          "3": "fast 从头开始。",
          "4": "fast 与 fast.next 都非空才能走两步。",
          "5": "slow 走一步。",
          "6": "fast 走两步。",
          "7": "引用相等即相遇。",
          "8": "有环返回 True。",
          "9": "无环返回 False。"
        },
        js: {
          "2": "slow 指针。",
          "3": "fast 指针。",
          "4": "循环条件同时保护两步。",
          "5": "slow 前进一格。",
          "6": "fast 前进两格。",
          "7": "判断是否同一节点。",
          "8": "有环返回 true。",
          "10": "无环返回 false。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：fast 走过的步数是 slow 的两倍；若存在环，两者进入环后相对距离每轮减 1，必然到达 0。",
      quizPromptCount: 1,
      ariaLabel: "环形链表快慢指针动画舞台：节点与回弧，slow、fast 逐步移动并在环内相遇。"
    },
    {
      id: "scene-contrast-set",
      title: "对照：哈希集合判重",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "本场景演示最直观的对照解法：用集合保存访问过的节点引用，沿 next 前进，遇到已存在的节点即有环，走到 null 则无环。每一帧显示集合内容与当前节点，用来对比 Floyd 的 O(1) 空间优势。",
      presets: [
        {
          label: "常规：4 节点，环入口 1",
          value: "3,2,0,-4|pos=1",
          explanation: "访问 0、1、2、3 后回到 1，集合命中返回 true。"
        },
        {
          label: "边界：6 节点无环",
          value: "1,2,3,4,5,6|pos=-1",
          explanation: "集合增长到 6 后 curr 变成 null，返回 false。"
        },
        {
          label: "反直觉：3 节点头环",
          value: "1,1,1|pos=0",
          explanation: "值全相同，但只有节点引用重复才算环；集合在第 4 次访问节点 0 时命中。"
        }
      ],
      inputHint: {
        hint: "格式与主场景相同：节点值列表|pos=环入口下标。",
        placeholder: "例如: 1,2|pos=-1",
        example: "1,2|pos=-1",
        limits: `最多 ${MAX_NODES} 个节点；pos 越界或格式错误会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "空集合。",
          "3": "从头节点开始。",
          "4": "沿 next 遍历。",
          "5": "已在集合中说明有环。",
          "6": "命中返回 True。",
          "7": "否则加入集合。",
          "8": "前进。",
          "9": "走到 null 返回 False。"
        },
        js: {
          "2": "用 Set 保存引用。",
          "3": "当前节点。",
          "4": "还有节点就继续。",
          "5": "重复访问即有环。",
          "6": "加入集合。",
          "7": "前进到 next。",
          "9": "无环返回 false。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：集合中恰好保存从头部到当前节点之前访问过的所有不重复节点；集合大小等于已走步数。",
      quizPromptCount: 1,
      ariaLabel: "哈希集合判环动画舞台：集合桶随访问增长，当前节点高亮，重复访问时命中。"
    }
  ],

  pitfalls: [
    {
      title: "循环条件漏掉 fast.next",
      badHtml: "<p>错误做法：while (fast) 就执行 fast.next.next。</p>",
      goodHtml: "<p>正确做法：while (fast && fast.next)，保证两步都不越界。</p>",
      badCode: "while (fast) {\n  slow = slow.next;\n  fast = fast.next.next;\n}",
      goodCode: "while (fast && fast.next) {\n  slow = slow.next;\n  fast = fast.next.next;\n}",
      why: "fast 非空但 fast.next 为空时，fast.next.next 会访问 null.next，直接报错。"
    },
    {
      title: "用值比较代替引用比较",
      badHtml: "<p>错误做法：if (slow.val === fast.val) return true。</p>",
      goodHtml: "<p>正确做法：if (slow === fast) return true。</p>",
      badCode: "if (slow.val === fast.val) return true;",
      goodCode: "if (slow === fast) return true;",
      why: "值相同的不同节点不代表相遇，本例 [1,1,1] 的节点值全相同，但只有引用相等才说明在环上重合。"
    },
    {
      title: "无环时死循环",
      badHtml: "<p>错误做法：不检查 fast 是否为 null，一直走两步。</p>",
      goodHtml: "<p>正确做法：循环条件包含 fast && fast.next，无环时自然退出。</p>",
      badCode: "while (true) {\n  fast = fast.next.next;\n  if (fast === slow) break;\n}",
      goodCode: "while (fast && fast.next) {\n  slow = slow.next;\n  fast = fast.next.next;\n  if (fast === slow) return true;\n}\nreturn false;",
      why: "无环时 fast 会变成 null，继续取 next 会出错或死循环；条件检查是终止的保证。"
    }
  ],

  interview: [
    {
      question: "为什么快慢指针一定会在环内相遇，而不会跳过？",
      answer:
        "因为相对速度恰好是 1：每轮 fast 只比 slow 多走一个节点，环上的相对距离逐个递减（模环长），从 d 到 d-1 一直到 0，不可能从 1 跳到环长的另一边。若 fast 每轮走 3 步，相对速度是 2，就可能跳过 slow。",
      followUp: "如果 fast 每轮走 3 步，还能保证相遇吗？"
    },
    {
      question: "如何找到环的入口（LC 142）？",
      answer:
        "相遇后，让一个指针回到头部，另一个留在相遇点，两者都每次走一步，再次相遇处就是环入口。依据是：a + c 与环长之间的关系，头部到入口距离 a 等于相遇点继续走到入口的距离。",
      followUp: "为什么第二次相遇一定在入口而不是别处？"
    },
    {
      question: "集合写法在工程上什么场景更合适？",
      answer:
        "当需要保存更多信息（例如检测重复对象、需要实际返回重复节点、或链表节点很少）时，集合写法更直接；但链表可能很长时 O(n) 内存不可忽视，Floyd 的 O(1) 空间更鲁棒。",
      followUp: "如果节点可以被修改，还有什么 O(1) 空间的判环方法？"
    }
  ],

  quiz: [
    {
      question: "快慢指针写法中，fast 每轮走几步？",
      options: ["2 步", "1 步", "3 步"],
      answerIndex: 0,
      explanation: "fast 走两步、slow 走一步，相对速度 1 保证不会跳过。"
    },
    {
      question: "无环时循环靠什么终止？",
      options: ["fast 或 fast.next 变成 null", "slow 追上 fast", "步数达到 n"],
      answerIndex: 0,
      explanation: "无环时 fast 先到达链表末尾，循环条件不再成立。"
    },
    {
      question: "集合判环的空间复杂度是？",
      options: ["O(n)", "O(1)", "O(log n)"],
      answerIndex: 0,
      explanation: "集合最多保存全部 n 个节点引用。"
    },
    {
      question: "相遇后要判断“有环”还需要做什么？",
      options: ["什么都不用做，相遇即有环", "必须找到环入口", "必须计算环长"],
      answerIndex: 0,
      explanation: "LC 141 只问是否有环，相遇即可返回 true；找入口是 LC 142 的要求。"
    }
  ],

  relatedProblems: [
    { id: "lc0142", reason: "环形链表 II 在相遇后继续推导环入口，是本题的直接进阶。" },
    { id: "lc0160", reason: "相交链表也用两个指针在路径上“相遇”，可以对照路径等长的思想。" },
    { id: "lc0287", reason: "寻找重复数把数组下标当 next，同样是隐式链表上的判环问题。" }
  ],

  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
