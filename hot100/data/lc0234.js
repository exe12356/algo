/* ==========================================================================
   hot100/data/lc0234.js — LeetCode 234：回文链表（简单，链表）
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

/** 解析逗号分隔的节点值，例如 "1,2,2,1"；异常输入返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的节点值，例如：1,2,2,1" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个节点值，例如：1,2,2,1" };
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

/** linked-list 载荷：节点按原始顺序摆放，next 边按当前连接关系绘制。 */
function buildListVisual(values, links, opts) {
  const o = opts || {};
  const show = o.show || [];
  const stateOf = (index) => {
    if (show.indexOf("slow") >= 0 && index === o.slow) return "active";
    if (show.indexOf("fast") >= 0 && index === o.fast) return "swap";
    if (show.indexOf("left") >= 0 && index === o.left) return "active";
    if (show.indexOf("right") >= 0 && index === o.right) return "swap";
    if (show.indexOf("prev") >= 0 && index === o.prev) return "done";
    return "idle";
  };
  const nodes = values.map((value, index) => ({
    id: `n${index}`,
    value,
    nextId: links[index] === null || links[index] === undefined ? null : `n${links[index]}`,
    state: stateOf(index),
    row: 0
  }));
  const pointers = [];
  if (show.indexOf("slow") >= 0) pointers.push({ name: "slow", nodeId: o.slow === null || o.slow === undefined ? null : `n${o.slow}`, color: "a" });
  if (show.indexOf("fast") >= 0) pointers.push({ name: "fast", nodeId: o.fast === null || o.fast === undefined ? null : `n${o.fast}`, color: "b" });
  if (show.indexOf("prev") >= 0) pointers.push({ name: "prev", nodeId: o.prev === null || o.prev === undefined ? null : `n${o.prev}`, color: "c" });
  if (show.indexOf("left") >= 0) pointers.push({ name: "left", nodeId: o.left === null || o.left === undefined ? null : `n${o.left}`, color: "a" });
  if (show.indexOf("right") >= 0) pointers.push({ name: "right", nodeId: o.right === null || o.right === undefined ? null : `n${o.right}`, color: "b" });
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** array 载荷：把链表值摊平为数组，双指针从两端夹逼。 */
function buildArrayVisual(values, opts) {
  const o = opts || {};
  const left = clampInt(o.left, 0, values.length - 1);
  const right = clampInt(o.right, 0, values.length - 1);
  const items = values.map((value, index) => {
    let state = "idle";
    if (index < left || index > right) state = "done";
    else if (index === left) state = "active";
    else if (index === right) state = "swap";
    return { value: String(value), state, label: String(index) };
  });
  return {
    type: "array",
    items,
    pointers: [
      { name: "left", index: left, color: "a" },
      { name: "right", index: right, color: "b" }
    ],
    auxRows: [{ title: "镜像对", items: [`a[${left}]=${values[left]}`, `a[${right}]=${values[right]}`] }]
  };
}

/** 主场景：快慢指针找中点 → 反转后半段 → 逐位比较。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const steps = [];
  const links = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  let slow = 0;
  let fast = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：slow 与 fast 都在头节点",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；slow 每次走 1 步、fast 每次走 2 步，fast 到达末尾时 slow 正好在中间。`,
    codeLines: { py: [2], js: [2, 3] },
    variables: [
      { name: "slow", value: `0(${values[0]})`, changed: true },
      { name: "fast", value: `0(${values[0]})`, changed: true }
    ],
    visual: buildListVisual(values, links, { show: ["slow", "fast"], slow, fast }),
    invariant: "不变量：slow 走过的节点数是 fast 的一半。",
    annotation: "第一阶段：找中点"
  });

  while (fast !== null && fast + 1 < n) {
    if (steps.length >= MAX_STEPS) break;
    const oldSlow = slow;
    slow += 1;
    push({
      title: `slow 前进：${oldSlow} → ${slow}（值 ${values[slow]}）`,
      description: `slow 从节点 ${oldSlow} 走到节点 ${slow}，值为 ${values[slow]}；此时慢指针走过 ${slow} 步。`,
      codeLines: { py: [4], js: [5] },
      variables: [
        { name: "slow", value: `${slow}(${values[slow]})`, changed: true },
        { name: "fast", value: fast === null ? "null" : `${fast}(${values[fast]})`, changed: false }
      ],
      visual: buildListVisual(values, links, { show: ["slow", "fast"], slow, fast }),
      invariant: "不变量：slow 始终在 fast 的一半位置。"
    });
    const oldFast = fast;
    fast = fast + 2 < n ? fast + 2 : null;
    push({
      title: `fast 前进两格：${oldFast} → ${fast === null ? "null" : `${fast}（值 ${values[fast]}）`}`,
      description: `fast 从节点 ${oldFast} 连走两步，${fast === null ? "走出链表末尾变成 null，循环即将结束" : `到达节点 ${fast}，值为 ${values[fast]}`}；fast 每轮比 slow 多走一步。`,
      codeLines: { py: [5], js: [6] },
      variables: [
        { name: "slow", value: `${slow}(${values[slow]})`, changed: false },
        { name: "fast", value: fast === null ? "null" : `${fast}(${values[fast]})`, changed: true }
      ],
      visual: buildListVisual(values, links, { show: ["slow", "fast"], slow, fast }),
      invariant: "不变量：fast 恰好是 slow 的两倍位置。"
    });
  }

  push({
    title: `中点确定：slow = ${slow}`,
    description: `fast 已经到达末尾（${fast === null ? "null" : `节点 ${fast}`}），slow 停在节点 ${slow}（值 ${values[slow]}），它就是后半段的起点；前半段有 ${slow} 个节点，后半段有 ${n - slow} 个节点。`,
    codeLines: { py: [6], js: [7] },
    variables: [
      { name: "slow", value: `${slow}(${values[slow]})`, changed: false },
      { name: "后半段长度", value: String(n - slow), changed: true }
    ],
    visual: buildListVisual(values, links, { show: ["slow", "fast"], slow, fast }),
    invariant: "不变量：slow 之前是前半段，slow 之后（含 slow）是后半段。",
    annotation: "奇偶长度都适用"
  });

  let prev = null;
  while (slow !== null) {
    if (steps.length >= MAX_STEPS) break;
    const nxt = links[slow];
    links[slow] = prev;
    push({
      title: `反转后半段：节点 ${slow}（值 ${values[slow]}）指向 ${prev === null ? "null" : `节点 ${prev}`}`,
      description: `保存 next=${nxt === null ? "null" : `节点 ${nxt}`} 后，把节点 ${slow} 的 next 改成 ${prev === null ? "null" : `节点 ${prev}（值 ${values[prev]}）`}；后半段从 ${slow} 起已经反转了 ${prev === null ? 1 : "若干"} 个节点。`,
      codeLines: { py: [8, 9], js: [10, 11] },
      variables: [
        { name: "slow", value: `${slow}(${values[slow]})`, changed: false },
        { name: "prev", value: prev === null ? "null" : `${prev}(${values[prev]})`, changed: true },
        { name: "nxt", value: nxt === null ? "null" : String(nxt), changed: true }
      ],
      visual: buildListVisual(values, links, { show: ["prev", "slow"], slow, prev, highlightEdge: `n${slow}->${prev === null ? "null" : `n${prev}`}` }),
      invariant: "不变量：prev 开头是反转好的后半段，slow 开头是尚未反转的部分。",
      why: "反转后半段是为了让 right 从头到尾与 left 同向比较。"
    });
    prev = slow;
    slow = nxt;
    push({
      title: `prev 前进到 ${prev}，slow 前进到 ${slow === null ? "null" : slow}`,
      description: `prev 现在是节点 ${prev}（值 ${values[prev]}），它是反转后半段的头；slow 移到 ${slow === null ? "null，后半段反转完成" : `节点 ${slow}（值 ${values[slow]}）`}。`,
      codeLines: { py: [10, 11], js: [12, 13] },
      variables: [
        { name: "prev", value: `${prev}(${values[prev]})`, changed: true },
        { name: "slow", value: slow === null ? "null" : String(slow), changed: true }
      ],
      visual: buildListVisual(values, links, { show: ["prev"], prev }),
      invariant: "不变量：prev 是后半段反转后的头。"
    });
  }

  let left = 0;
  let right = prev;
  push({
    title: `开始比较：left = 0，right = ${right}`,
    description: `前半段从头 0 开始，后半段从 ${right} 开始（原尾节点）；left 向后走、right 沿反转后的指针向前走，逐一比较 ${values[0]} 与 ${values[right]}。`,
    codeLines: { py: [12], js: [14, 15] },
    variables: [
      { name: "left", value: `0(${values[0]})`, changed: true },
      { name: "right", value: `${right}(${values[right]})`, changed: true }
    ],
    visual: buildListVisual(values, links, { show: ["left", "right"], left, right }),
    invariant: "不变量：left 之前的元素与 right 之后的元素已经全部配对相等。",
    annotation: "第三阶段：逐位比较"
  });

  let pairs = 0;
  while (right !== null) {
    if (steps.length >= MAX_STEPS) break;
    const lv = values[left];
    const rv = values[right];
    const frame = {
      title: `比较第 ${pairs + 1} 对：left=${left}(${lv}) vs right=${right}(${rv})`,
      description: `left 指向节点 ${left} 值 ${lv}，right 指向节点 ${right} 值 ${rv}；${lv === rv ? "两者相等，继续向中间收拢。" : "两者不等，可以立即判定不是回文。"}`,
      codeLines: { py: [13, 14], js: [17, 18] },
      variables: [
        { name: "left", value: `${left}(${lv})`, changed: false },
        { name: "right", value: `${right}(${rv})`, changed: false },
        { name: "pairs", value: String(pairs + 1), changed: true }
      ],
      visual: buildListVisual(values, links, { show: ["left", "right"], left, right }),
      invariant: "不变量：已比较的每一对都相等。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `left 的值 ${lv} 与 right 的值 ${rv} 比较，下一步应该？`,
        options: lv === rv ? ["两个指针都向中间走一步", "立即返回 false", "重新找中点"] : ["立即返回 false", "两个指针都向中间走一步", "继续找中点"],
        answerIndex: 0,
        explanation: lv === rv ? "相等就继续比较下一对。" : "不相等就已经确定不是回文，可以提前返回。"
      };
    }
    push(frame);
    if (lv !== rv) {
      push({
        title: `不匹配：返回 false`,
        description: `节点 ${left} 的值 ${lv} 与节点 ${right} 的值 ${rv} 不相等，第 ${pairs + 1} 对就失败，函数返回 false；前面 ${pairs} 对已经相等但不足以证明回文。`,
        codeLines: { py: [15], js: [18] },
        variables: [{ name: "结果", value: "false", changed: true }],
        visual: buildListVisual(values, links, { show: ["left", "right"], left, right }),
        invariant: "终止：发现不匹配对，回文性质不成立。"
      });
      return steps;
    }
    left += 1;
    right = links[right];
    pairs += 1;
    push({
      title: `收拢：left=${left}，right=${right === null ? "null" : right}`,
      description: `这一对相等，left 前进到 ${left}，right 沿反转指针前进到 ${right === null ? "null" : right}；还剩 ${n - 1 - 2 * pairs} 个中间元素未比较。`,
      codeLines: { py: [16, 17], js: [19, 20] },
      variables: [
        { name: "left", value: String(left), changed: true },
        { name: "right", value: right === null ? "null" : String(right), changed: true }
      ],
      visual: buildListVisual(values, links, { show: ["left", "right"], left, right }),
      invariant: "不变量：配对区间缩小，外侧已全部相等。"
    });
  }

  push({
    title: "全部配对相等：返回 true",
    description: `right 变成 null，共比较 ${pairs} 对且全部相等，说明链表 [${values.join(", ")}] 是回文，返回 true。`,
    codeLines: { py: [18], js: [22] },
    variables: [{ name: "结果", value: "true", changed: true }],
    visual: buildListVisual(values, links, { show: ["left"], left, right: null }),
    invariant: "终止：所有镜像位置都相等。",
    annotation: "回文判定完成"
  });

  return steps;
}

/** 对照场景：复制到数组后用左右指针比较。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const n = values.length;
  const collected = [];
  const steps = [];
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (opts) => {
    const base = collected.length > 0 ? collected : values;
    return buildArrayVisual(base, opts);
  };

  push({
    title: "初始化：准备一个空数组",
    description: `链表 [${values.join(", ")}] 共 ${n} 个节点；第一遍把每个节点的值依次复制到数组，第二遍用左右指针从两端向中间比较。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [{ name: "values", value: "[]", changed: true }],
    visual: visual({ left: 0, right: 0 }),
    invariant: "不变量：数组保存链表的前缀值，顺序与原链表一致。",
    annotation: "第一遍：摊平为数组"
  });

  for (let i = 0; i < n; i += 1) {
    if (steps.length >= MAX_STEPS) break;
    collected.push(values[i]);
    push({
      title: `复制节点 ${i}：值为 ${values[i]}`,
      description: `把节点 ${i} 的值 ${values[i]} 追加到数组，数组变成 [${collected.join(", ")}]，长度 ${collected.length}。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "values", value: `[${collected.join(", ")}]`, changed: true }
      ],
      visual: visual({ left: 0, right: Math.max(0, collected.length - 1) }),
      invariant: `不变量：values[0..${i}] 与链表前 ${i + 1} 个节点一一对应。`
    });
  }

  push({
    title: `收集完成：共 ${n} 个值`,
    description: `数组 [${collected.join(", ")}] 已完整复制链表；接下来 left=0、right=${n - 1}，比较 a[0] 与 a[${n - 1}]。`,
    codeLines: { py: [8], js: [8, 9] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "right", value: String(n - 1), changed: true }
    ],
    visual: visual({ left: 0, right: n - 1 }),
    invariant: "不变量：left 左侧与 right 右侧已经配对。"
  });

  let left = 0;
  let right = n - 1;
  while (left < right) {
    if (steps.length >= MAX_STEPS) break;
    const lv = collected[left];
    const rv = collected[right];
    const frame = {
      title: `比较 a[${left}]=${lv} 与 a[${right}]=${rv}`,
      description: `左右指针分别指向 ${left} 与 ${right}，值 ${lv} 与 ${rv} ${lv === rv ? "相等，指针向中间收拢。" : "不等，立即返回 false。"}`,
      codeLines: { py: [10, 11], js: [11, 12] },
      variables: [
        { name: "left", value: String(left), changed: false },
        { name: "right", value: String(right), changed: false }
      ],
      visual: visual({ left, right }),
      invariant: "不变量：外侧元素全部相等。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `a[${left}]=${lv} 与 a[${right}]=${rv} 比较后，若相等应该？`,
        options: ["left 加一、right 减一", "只让 left 加一", "立即返回 true"],
        answerIndex: 0,
        explanation: "一对相等后要同时向中间收拢，才能继续比较下一对。"
      };
    }
    push(frame);
    if (lv !== rv) {
      push({
        title: "不匹配：返回 false",
        description: `a[${left}]=${lv} 与 a[${right}]=${rv} 不相等，数组不是回文，链表也不是，返回 false。`,
        codeLines: { py: [12], js: [12] },
        variables: [{ name: "结果", value: "false", changed: true }],
        visual: visual({ left, right }),
        invariant: "终止：存在不匹配的镜像对。"
      });
      return steps;
    }
    left += 1;
    right -= 1;
    push({
      title: `收拢：left=${left}，right=${right}`,
      description: `这一对相等，left 变成 ${left}、right 变成 ${right}；${left < right ? "继续比较下一对。" : "两指针相遇，全部配对完成。"}`,
      codeLines: { py: [11, 12], js: [13, 14] },
      variables: [
        { name: "left", value: String(left), changed: true },
        { name: "right", value: String(right), changed: true }
      ],
      visual: visual({ left, right }),
      invariant: "不变量：配对区间 [left,right] 缩小。"
    });
  }

  push({
    title: "全部配对相等：返回 true",
    description: `left=${left}、right=${right}，left 不小于 right，循环结束；所有镜像对都相等，链表 [${values.join(", ")}] 是回文。`,
    codeLines: { py: [13], js: [16] },
    variables: [{ name: "结果", value: "true", changed: true }],
    visual: visual({ left, right }),
    invariant: "终止：没有剩余的镜像对。",
    annotation: "第二遍：两端夹逼"
  });

  return steps;
}

const TRACE_CODE_PY = `def is_palindrome(head):
    slow, fast = head, head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    prev = None
    while slow:
        nxt = slow.next
        slow.next = prev
        prev = slow
        slow = nxt
    left, right = head, prev
    while right:
        if left.val != right.val:
            return False
        left = left.next
        right = right.next
    return True`;

const TRACE_CODE_JS = `function isPalindrome(head) {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let prev = null;
  while (slow) {
    const nxt = slow.next;
    slow.next = prev;
    prev = slow;
    slow = nxt;
  }
  let left = head;
  let right = prev;
  while (right) {
    if (left.val !== right.val) return false;
    left = left.next;
    right = right.next;
  }
  return true;
}`;

const CONTRAST_CODE_PY = `def is_palindrome_array(head):
    values = []
    curr = head
    while curr:
        values.append(curr.val)
        curr = curr.next
    left, right = 0, len(values) - 1
    while left < right:
        if values[left] != values[right]:
            return False
        left += 1
        right -= 1
    return True`;

const CONTRAST_CODE_JS = `function isPalindromeArray(head) {
  const values = [];
  let curr = head;
  while (curr) {
    values.push(curr.val);
    curr = curr.next;
  }
  let left = 0;
  let right = values.length - 1;
  while (left < right) {
    if (values[left] !== values[right]) return false;
    left += 1;
    right -= 1;
  }
  return true;
}`;

const PROBLEM_DATA = {
  id: "lc0234",
  number: 234,
  order: 24,
  title: "回文链表",
  difficulty: "简单",
  categoryId: "linked-list",
  estimatedTime: "20~35 分钟",
  signals: ["快慢指针找中点", "反转后半", "逐位比较", "恢复结构"],
  tags: ["链表", "双指针", "回文"],
  relatedTopicIds: ["03-linked-list"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0234",
  hrefHot: "problem.html?id=lc0234",
  dataFile: "hot100/data/lc0234.js",
  oneLiner: "快慢指针找中点，反转后半段，再与前半段逐位比较，O(1) 空间判定回文。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个单链表的头节点 head，判断它是否是回文链表：正着读和倒着读的值序列完全相同。</p><p>例 [1,2,2,1] 是回文，[1,2] 不是。难点在于单链表不能从后往前读，所以要么把值复制到数组再两头比较，要么先用快慢指针找中点、反转后半段、逐位比较。</p><p>进阶要求：用 O(n) 时间、O(1) 额外空间完成；面试时通常还会被要求比较完后恢复链表原结构。</p>",
    examples: [
      {
        input: "head = [1,2,2,1]",
        output: "true",
        explanation:
          "快慢指针结束时 slow 在第二个 2，反转后半段得到 1→2，前半段 1→2 与之逐位相等，返回 true。"
      },
      {
        input: "head = [1,2]",
        output: "false",
        explanation:
          "slow 停在节点 2，后半段反转后是 [2]，left=1 与 right=2 第一对就不同，返回 false。"
      }
    ],
    constraints: [
      "节点数 1~10^5：递归或 O(n) 数组都能过，但 O(1) 空间要求排除复制数组；快慢指针只多几个引用。",
      "0 <= Node.val <= 9：值范围很小会有大量重复，必须比较位置对应关系而不是“是否出现过”。",
      "要求尽量 O(1) 额外空间：不能新建等长数组，只能在原链表上反转再比较。",
      "可以修改链表但要能恢复：面试常追加“比较后还原结构”，因此反转前要记住切分点。",
      "单链表只能单向遍历：后半段必须反转成从尾向头的方向，才能与前半段同向比较。"
    ],
    terms: [
      "快慢指针：slow 走一步、fast 走两步，用于找中点。",
      "中点：后半段的起点；偶数长度偏右，奇数长度正好是正中间。",
      "反转后半段：把中点之后的 next 反向。",
      "镜像比较：left 从头、right 从尾，向中间收拢。",
      "恢复结构：比较完再反转一次，把链表还原。"
    ]
  },

  hints: [
    "识别题型：题目是“链表 + 回文 + 尽量 O(1) 空间”；数组回文用两头指针，链表不能倒着走，所以要先造出“从尾往头”的能力。",
    "找不变量：快慢指针保证 slow 始终在 fast 的一半；循环结束时 slow 就是后半段起点。反转后 prev 是原尾节点，left 与 right 分别向中间靠拢，外侧已配对的部分始终相等。",
    "选数据结构：不借助数组时，用三个指针完成反转（prev/slow/nxt），再用两个指针比较；若允许额外空间，复制到数组后直接双指针最简单。"
  ],

  analogyHtml:
    "<p>生活类比：检查一列火车是否是“回文车厢”。你派两个检查员：一个每次走一节（慢），一个每次走两节（快），快检查员到车尾时，慢检查员正好站在列车中间。然后把后半列车整体掉头，再从两端各站一人向中间逐节对车厢编号；编号全对就是回文。</p><p>如果允许把车厢编号全部抄到纸上（数组），那就更简单：两端对着纸比较即可，但要多用一张纸（O(n) 空间）。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：复制到数组</div><div class=\"compare-body\"><ul><li>把值全部存进数组再两头比较：时间 O(n)，但额外空间 O(n)。</li><li>或者每个节点都去递归对比另一端：时间 O(n²)，且递归栈 O(n)。</li></ul><div class=\"compare-highlight\">冗余来源：为了获得“倒序访问”，要么复制全部值，要么反复从头找。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：找中点 + 反转后半 + 比较</div><div class=\"compare-body\"><ul><li>快慢指针找中点 O(n)，反转后半 O(n/2)，比较 O(n/2)，总计 O(n)。</li><li>只用了几个引用，额外空间 O(1)；比较完可再反转一次恢复结构。</li></ul><div class=\"compare-highlight\">优化依据：只需让后半段方向反过来，就能与前半段同向比较，不需要复制任何值。</div></div></div>",

  insightHtml:
    "<p>状态定义：slow 是后半段起点，prev 是反转后半段的头，left 指向头，right 指向 prev。</p><p>三个阶段：① 快慢指针找中点；② 反转 slow 到结尾的节点；③ left 与 right 同时向中间走，比较值。</p><p>为什么正确：回文的定义是 a[i] 等于 a[n-1-i]；反转后半段后，right 走过第 j 步正好对应原链表的 a[n-1-j]，于是逐位比较等价于镜像比较。奇数长度时，中间的节点会与自己比较一次，不影响结论。</p><p>复杂度：时间 O(n)，空间 O(1)（不计调用栈）。</p>",

  proofHtml:
    "<p>初始化：slow=fast=head，前半段与后半段尚未划分。</p><p>保持：每轮 slow 加 1、fast 加 2，fast 的位置始终是 slow 的两倍；当 fast 无法再走两步时，slow 恰好在中间位置（偶数偏右、奇数正中）。</p><p>反转阶段：与反转链表相同的归纳，prev 最终是原尾节点，且后半段的 next 关系完全倒置。</p><p>比较阶段：left 从 0 递增、right 从 n-1 递减，每次比较 a[left] 与 a[right]；一旦不等即返回 false，全部相等则遍历完即返回 true。所以返回值与“是否回文”完全一致。</p>",

  walkthroughHtml:
    "<ol><li>初始：[1,2,2,1]，slow=0，fast=0。</li><li>第 1 轮：slow=1（值 2），fast=2（值 2），不相等。</li><li>第 2 轮：slow=2（值 2），fast 走出末尾变成 null。</li><li>中点：slow=2，后半段是 [2,1]，长度 2。</li><li>反转节点 2：2.next=null，prev=2。</li><li>反转节点 3：3.next=2，prev=3，后半段变成 1→2。</li><li>比较第 1 对：left=0（值 1）与 right=3（值 1），相等。</li><li>比较第 2 对：left=1（值 2）与 right=2（值 2），相等。</li><li>right 变成 null，全部相等，返回 true。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "找中点走 n/2 轮，反转后半段 n/2 步，比较 n/2 对，合计约 1.5n 次操作，仍是 O(n)。额外空间只有 slow、fast、prev、nxt、left、right 六个引用；复制数组的写法是 O(n) 空间。",
    prerequisites: ["单链表 next 指针", "允许暂时修改链表", "能比较节点值"],
    signals: ["回文链表", "O(1) 空间", "快慢指针", "反转后半段"]
  },

  figures: [
    {
      id: "fig-mid",
      title: "找中点 + 反转后半段",
      instruction:
        "点击 slow、fast、中点与反转热点；切换“快慢指针 / 反转前后”视角，拖动滑杆对比后半段反转前后的方向。",
      caption: "fast 的速度是 slow 的两倍，所以 slow 停在中点；反转后半段让 right 能反向走。",
      svgModes: [
        {
          id: "mode-mid",
          label: "快慢指针：slow 在中点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="快慢指针找中点">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">[1,2,2,1]：fast 到末尾时 slow=2</text>
  <g data-hotspot="hs-node0" tabindex="0"><rect x="90" y="90" width="80" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="130" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
  <g data-hotspot="hs-node1" tabindex="0"><rect x="210" y="90" width="80" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="250" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
  <g data-hotspot="hs-node2" tabindex="0"><rect x="330" y="90" width="80" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="370" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
  <g data-hotspot="hs-node3" tabindex="0"><rect x="450" y="90" width="80" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="490" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
  <g data-hotspot="hs-slow" tabindex="0">
    <polygon points="350,160 370,160 360,176" fill="var(--algo-ptr-a)"/>
    <text x="360" y="194" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow = 2（中点）</text>
  </g>
  <g data-hotspot="hs-fast" tabindex="0">
    <polygon points="560,160 580,160 570,176" fill="var(--algo-ptr-b)"/>
    <text x="570" y="194" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">fast = null（走完）</text>
  </g>
  <g data-hotspot="hs-half" tabindex="0">
    <rect x="90" y="240" width="200" height="34" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="190" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">前半段 [1,2]</text>
    <rect x="330" y="240" width="200" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="430" y="262" text-anchor="middle" font-size="12" fill="var(--text-primary)">后半段 [2,1]</text>
  </g>
  <text x="380" y="308" text-anchor="middle" font-size="12" fill="var(--text-secondary)">偶数长度：slow 偏右；奇数长度：slow 正好是正中间</text>
</svg>`,
          hotspots: [
            {
              id: "hs-node0",
              title: "节点 0：值 1",
              detail:
                "前半段的第一个节点，最终 left 会从它开始与右端比较；它的镜像位置是节点 3。"
            },
            {
              id: "hs-node1",
              title: "节点 1：值 2",
              detail:
                "前半段第二个节点，镜像位置是节点 2；快慢指针阶段它还被 fast 超过一次。"
            },
            {
              id: "hs-node2",
              title: "节点 2：后半段起点",
              detail:
                "slow 最终停在节点 2，它是后半段的起点；反转从这里开始，节点 2 会变成后半段的尾部。"
            },
            {
              id: "hs-node3",
              title: "节点 3：原尾节点",
              detail:
                "节点 3 是后半段反转后的新头，right 指针从它出发，沿反转后的 next 向中间走。"
            },
            {
              id: "hs-slow",
              title: "slow 指针",
              detail:
                "slow 每轮只走一步，所以 fast 走完时它恰好走了一半；偶数长度停在偏右的中点，奇数长度停在正中间。"
            },
            {
              id: "hs-fast",
              title: "fast 指针",
              detail:
                "fast 每轮走两步，速度快一倍；它走出末尾变成 null 时循环结束，slow 的位置就是分界点。"
            },
            {
              id: "hs-half",
              title: "两段划分",
              detail:
                "前半段 [1,2] 与后半段 [2,1]；反转后半段后两者方向一致，就可以从头逐位比较。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "反转前",
              afterLabel: "反转后",
              sliderLabel: "拖动滑杆对比后半段方向",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 2 → 1 → null</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">后半段 2 → 1 与前半段同向</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2   1 ← 2</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">后半段反向：right 从 1 出发向中间走</text></svg>"
            }
          ]
        },
        {
          id: "mode-reverse",
          label: "反转后半段：prev/slow/nxt",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="反转后半段">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">反转 [2,1]：prev=null，slow=2，nxt=1</text>
  <g data-hotspot="hs-rev-prev" tabindex="0">
    <rect x="110" y="100" width="90" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/>
    <text x="155" y="128" text-anchor="middle" font-size="14" fill="var(--text-primary)">null</text>
    <text x="155" y="164" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">prev</text>
  </g>
  <g data-hotspot="hs-rev-slow" tabindex="0">
    <rect x="290" y="100" width="90" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="335" y="128" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
    <text x="335" y="164" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow</text>
  </g>
  <g data-hotspot="hs-rev-next" tabindex="0">
    <rect x="470" y="100" width="90" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="515" y="128" text-anchor="middle" font-size="14" fill="var(--text-primary)">1</text>
    <text x="515" y="164" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">nxt</text>
  </g>
  <g data-hotspot="hs-rev-step" tabindex="0">
    <rect x="110" y="210" width="450" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="335" y="238" text-anchor="middle" font-size="13" fill="var(--text-primary)">① nxt = slow.next ② slow.next = prev ③ prev = slow ④ slow = nxt</text>
  </g>
  <g data-hotspot="hs-rev-result" tabindex="0">
    <rect x="110" y="278" width="450" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="335" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">反转完成：prev=1 → 2，right 从 1 出发</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-rev-prev",
              title: "prev 初始为 null",
              detail:
                "反转从后半段起点开始，prev 初始为 null；第一个被反转的节点（原中点）最终会成为后半段的尾，next 指向 null。"
            },
            {
              id: "hs-rev-slow",
              title: "slow 当前节点",
              detail:
                "slow 是正在反转的节点；每轮先保存 nxt，再把 slow.next 改指 prev，最后两个指针各前进一格。"
            },
            {
              id: "hs-rev-next",
              title: "nxt 暂存后继",
              detail:
                "nxt 保存 slow 原来的下一个节点；不保存的话，改完 slow.next 就找不到后半段剩余部分。"
            },
            {
              id: "hs-rev-step",
              title: "四步操作",
              detail:
                "保存后继、断链重连、prev 前进、slow 前进；与普通反转链表完全相同，只是范围限定在后半段。"
            },
            {
              id: "hs-rev-result",
              title: "反转结果",
              detail:
                "后半段 [2,1] 反转成 1→2；prev 指向 1（原尾节点），right 从它开始，向中间比较时正好对应原链表的倒序。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "原链表",
        afterLabel: "后半段反转",
        sliderLabel: "拖动滑杆对比结构变化",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原链表\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 2 → 2 → 1</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"反转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 → 2   1 ← 2</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "drag-token"],
      draggables: [{ id: "mid-handle", axis: "x", min: 130, max: 490, valueLabel: "中点位置" }],
      legend: [
        { name: "front", label: "前半段" },
        { name: "back", label: "后半段" }
      ],
      frameLinks: {
        "hs-rev-step": { sceneId: "scene-trace-mid", frame: 8 }
      }
    },
    {
      id: "fig-compare",
      title: "镜像比较与数组写法",
      instruction:
        "点击左右指针、镜像对与数组副本热点；切换“链表比较 / 数组视角”视角，查看两种写法如何一一对应。",
      caption: "链表反转后与数组两头夹逼等价，只是数组写法多了 O(n) 空间。",
      svgModes: [
        {
          id: "mode-compare",
          label: "链表：left 与 right 夹逼",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="镜像比较">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">第 1 对：left=0(1) vs right=3(1)</text>
  <g data-hotspot="hs-left" tabindex="0">
    <rect x="100" y="90" width="80" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text>
    <text x="140" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">left</text>
  </g>
  <g data-hotspot="hs-pair2" tabindex="0">
    <rect x="280" y="90" width="80" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="320" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text>
    <rect x="420" y="90" width="80" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="460" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text>
    <text x="370" y="156" text-anchor="middle" font-size="12" fill="var(--text-secondary)">第 2 对</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <rect x="600" y="90" width="80" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="640" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text>
    <text x="640" y="156" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">right</text>
  </g>
  <g data-hotspot="hs-equal" tabindex="0">
    <path d="M 180 112 Q 380 60 600 112" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 5"/>
    <text x="390" y="208" text-anchor="middle" font-size="12" fill="var(--accent)">1 = 1，相等 → 向中间收拢</text>
  </g>
  <g data-hotspot="hs-odd" tabindex="0">
    <rect x="100" y="240" width="560" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="265" text-anchor="middle" font-size="12" fill="var(--text-primary)">奇数长度时中间节点会与自己比较一次，结果仍正确</text>
  </g>
  <g data-hotspot="hs-restore" tabindex="0">
    <rect x="100" y="294" width="560" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="316" text-anchor="middle" font-size="12" fill="var(--text-primary)">进阶：比较完把后半段再反转一次即可恢复原结构</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-left",
              title: "left 指针",
              detail:
                "left 从原头节点出发，每比较一对就前进一格；它走过的是前半段，最多走 n/2 步。"
            },
            {
              id: "hs-pair2",
              title: "第 2 对：2 与 2",
              detail:
                "中间两个节点的值都是 2；即使值重复，比较的是位置对应的两个节点，不会因为重复而误判。"
            },
            {
              id: "hs-right",
              title: "right 指针",
              detail:
                "right 从反转后的后半段头（原尾节点）出发，沿反转后的 next 向中间走；它与 left 的步数完全相同。"
            },
            {
              id: "hs-equal",
              title: "相等后收拢",
              detail:
                "一对相等后 left 加一、right 沿 next 前进，配对区间从两端同时缩小；任一对不等就提前返回 false。"
            },
            {
              id: "hs-odd",
              title: "奇数长度的中点",
              detail:
                "奇数长度时 slow 正好是正中间，它被反转后 right 最终会走到它，与 left 比较一次；自己与自己必然相等，不影响结论。"
            },
            {
              id: "hs-restore",
              title: "恢复原结构",
              detail:
                "比较结束后可以再反转一次后半段，把链表还原；面试若要求“不得修改输入”，必须做这一步或改用复制数组的写法。"
            }
          ]
        },
        {
          id: "mode-array",
          label: "数组视角：摊平后两头夹逼",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="数组视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">values = [1,2,2,1]，left=0，right=3</text>
  <g data-hotspot="hs-arr-left" tabindex="0"><rect x="130" y="90" width="80" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="170" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
  <g data-hotspot="hs-arr-mid1" tabindex="0"><rect x="250" y="90" width="80" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="290" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
  <g data-hotspot="hs-arr-mid2" tabindex="0"><rect x="370" y="90" width="80" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="410" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
  <g data-hotspot="hs-arr-right" tabindex="0"><rect x="490" y="90" width="80" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/><text x="530" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
  <g data-hotspot="hs-arr-cost" tabindex="0">
    <rect x="130" y="190" width="440" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="350" y="215" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(n)：数组保存了全部 n 个值</text>
  </g>
  <g data-hotspot="hs-arr-fast" tabindex="0">
    <rect x="130" y="250" width="440" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="350" y="275" text-anchor="middle" font-size="13" fill="var(--text-primary)">优点：实现最短、不会破坏链表结构</text>
  </g>
  <g data-hotspot="hs-arr-end" tabindex="0">
    <rect x="130" y="310" width="440" height="28" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="350" y="329" text-anchor="middle" font-size="12" fill="var(--text-primary)">left &lt; right 时循环，相遇即全部比较完</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-arr-left",
              title: "左指针 0",
              detail:
                "数组写法的 left 从下标 0 开始，与链表写法的 left 完全对应；每次比较后加一。"
            },
            {
              id: "hs-arr-mid1",
              title: "下标 1",
              detail:
                "a[1]=2，是第 2 对的左端；它与 a[2] 比较，正好对应链表中间的两个节点。"
            },
            {
              id: "hs-arr-mid2",
              title: "下标 2",
              detail:
                "a[2]=2，是第 2 对的右端；数组下标直接可达，不需要反转，这是数组写法简单的原因。"
            },
            {
              id: "hs-arr-right",
              title: "右指针 3",
              detail:
                "right 从 n-1=3 开始，每次减一；left 与 right 相遇时所有镜像对都比较完毕。"
            },
            {
              id: "hs-arr-cost",
              title: "空间代价 O(n)",
              detail:
                "数组保存了全部 n 个值，额外空间 O(n)；链表反转法只用常数个引用，这是面试追问的关键差异。"
            },
            {
              id: "hs-arr-fast",
              title: "实现简单的优势",
              detail:
                "复制到数组不会修改原链表，代码短、不容易写错；如果题目不要求 O(1) 空间，这是工程上更稳妥的写法。"
            },
            {
              id: "hs-arr-end",
              title: "循环条件",
              detail:
                "left < right 而不是 left <= right：偶数长度时两指针会交错，奇数长度时中间元素不需要与自己比较。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "pair", label: "镜像对" },
        { name: "space", label: "空间代价" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-mid",
      title: "快慢指针 + 反转后半段",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景演示 O(1) 空间主解法：第一阶段 slow/fast 找中点，第二阶段从 slow 起反转后半段，第三阶段 left/right 逐位比较。每一帧显示当前连接关系与相关指针，并同步高亮 Python 与 JS 代码。与对照场景的数组写法相比，它不复制任何值。",
      presets: [
        {
          label: "常规：1,2,2,1",
          value: "1,2,2,1",
          explanation: "偶数长度回文：中点在第二个 2，反转后半段后两对都比较相等。"
        },
        {
          label: "边界：1,2",
          value: "1,2",
          explanation: "两个节点不是回文：第一对 1 与 2 不相等，立即返回 false。"
        },
        {
          label: "反直觉：1,2,3,2,1（奇数长度）",
          value: "1,2,3,2,1",
          explanation: "奇数长度回文：slow 停在正中间 3，最终中间节点与自己比较一次，返回 true。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,2,1",
        placeholder: "例如: 1,2,2,1",
        example: "1,2,2,1",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "快慢指针同时从头出发。",
          "3": "fast 还能走两步时循环。",
          "4": "slow 走一步。",
          "5": "fast 走两步。",
          "6": "后半段反转的 prev 初始为空。",
          "7": "反转后半段直到末尾。",
          "8": "保存后继。",
          "9": "断链重连。",
          "10": "prev 前进。",
          "11": "slow 前进。",
          "12": "左右指针分别指向头和反转后的尾。",
          "13": "right 为空即比较完毕。",
          "14": "值不同直接判否。",
          "15": "返回 false。",
          "16": "left 前进。",
          "17": "right 前进。",
          "18": "全部相等返回 true。"
        },
        js: {
          "2": "slow 从头开始。",
          "3": "fast 从头开始。",
          "4": "fast 有两个节点可走时循环。",
          "5": "slow 走一步。",
          "6": "fast 走两步。",
          "8": "prev 初始为 null。",
          "9": "反转后半段。",
          "10": "保存后继。",
          "11": "改指 prev。",
          "12": "prev 前进。",
          "13": "slow 前进。",
          "15": "left 指向头。",
          "16": "right 指向反转后的后半段头。",
          "17": "right 非空就继续比较。",
          "18": "不等立即返回 false。",
          "19": "left 前进。",
          "20": "right 前进。",
          "22": "全部相等返回 true。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：第一阶段 slow 在 fast 的一半；第二阶段 prev 是反转好的后半段；第三阶段 left 之前与 right 之后的元素已全部配对相等。",
      quizPromptCount: 1,
      ariaLabel: "回文链表动画舞台：快慢指针定位中点，后半段 next 箭头反向，左右指针逐对比较。"
    },
    {
      id: "scene-contrast-array",
      title: "对照：复制到数组再两头夹逼",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景演示最直观的对照解法：先把链表值全部复制到数组，再用 left/right 两个下标从两端向中间比较。它不修改链表、代码最短，但额外空间是 O(n)。每一帧显示数组内容与左右指针，用来与 O(1) 空间的链表写法对比。",
      presets: [
        {
          label: "常规：1,2,2,1",
          value: "1,2,2,1",
          explanation: "数组 [1,2,2,1]，两对都比较相等。"
        },
        {
          label: "边界：1,2,1",
          value: "1,2,1",
          explanation: "奇数长度：left 与 right 在中间相遇，只比较一对。"
        },
        {
          label: "反直觉：1,2,3,4",
          value: "1,2,3,4",
          explanation: "第一对 1 与 4 就不等，立即返回 false。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值，例如：1,2,2,1",
        placeholder: "例如: 1,2,2,1",
        example: "1,2,2,1",
        limits: `1~${MAX_NODES} 个 32 位整数；空串、非整数、超长输入会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "准备空数组。",
          "3": "从头遍历链表。",
          "5": "追加当前值。",
          "6": "下一个节点。",
          "8": "左右下标初始化。",
          "10": "两端未相遇时循环。",
          "11": "比较镜像值。",
          "12": "不等返回 False。",
          "13": "左下标右移。",
          "14": "右下标左移。",
          "15": "全部相等返回 True。"
        },
        js: {
          "2": "空数组。",
          "3": "当前节点。",
          "5": "压入值。",
          "6": "前进。",
          "8": "左下标。",
          "9": "右下标。",
          "10": "两端未相遇。",
          "11": "比较镜像值。",
          "12": "不等返回 false。",
          "13": "左移。",
          "14": "右移。",
          "16": "返回 true。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：数组完整保存链表值；left 左侧与 right 右侧的元素已经全部配对相等。",
      quizPromptCount: 1,
      ariaLabel: "回文数组动画舞台：链表值逐个复制进数组，左右指针从两端向中间比较。"
    }
  ],

  pitfalls: [
    {
      title: "反转后忘记 right 指针的起点",
      badHtml: "<p>错误做法：right 仍然指向 head 或 slow，而不是反转后的 prev。</p>",
      goodHtml: "<p>正确做法：right = prev（后半段反转后的头，即原尾节点）。</p>",
      badCode: "left, right = head, slow\nwhile right:\n    ...",
      goodCode: "left, right = head, prev\nwhile right:\n    ...",
      why: "反转后后半段的头是 prev；用 slow 会从中间开始，只能比较一半。"
    },
    {
      title: "只比较值不处理奇数中点",
      badHtml: "<p>错误做法：假设两段长度一定相等，奇数长度时越界或漏比。</p>",
      goodHtml: "<p>正确做法：以 right 是否为空作为循环条件，right 走完即结束。</p>",
      badCode: "for i in range(n // 2):\n    if a[i] != b[i]:\n        return False",
      goodCode: "while right:\n    if left.val != right.val:\n        return False\n    left, right = left.next, right.next",
      why: "奇数长度时后半段比前半段多一个中点节点；以 right 为准可以自然处理两种奇偶性。"
    },
    {
      title: "数组写法用 left <= right 造成重复比较",
      badHtml: "<p>错误做法：while left <= right，奇数长度时中间元素与自己比较。</p>",
      goodHtml: "<p>正确做法：while left < right，相遇即停。</p>",
      badCode: "while left <= right:\n    if values[left] != values[right]:\n        return False\n    left += 1\n    right -= 1",
      goodCode: "while left < right:\n    if values[left] != values[right]:\n        return False\n    left += 1\n    right -= 1",
      why: "left 与 right 相等时只剩中间一个元素，自己与自己必然相等，多比一次没有意义，还可能导致指针交错后的越界。"
    }
  ],

  interview: [
    {
      question: "为什么快慢指针能找到中点？",
      answer:
        "fast 的速度是 slow 的两倍，走完同样的时间 fast 的路程也是 slow 的两倍；fast 到末尾时 slow 恰好在一半处。偶数长度 slow 停在偏右中点，奇数长度停在正中间，两种都能正确划分。",
      followUp: "如果想让 slow 停在偏左的中点，循环条件怎么改？"
    },
    {
      question: "比较完如何恢复链表原结构？",
      answer:
        "记录反转后的尾（原中点）与新头（原尾），比较结束后从新头再反转一次并接回前半段即可；也可以在反转前保存中点的 next，恢复时直接拼接。空间仍是 O(1)。",
      followUp: "如果不允许修改输入链表，应该改用什么写法？"
    },
    {
      question: "递归写法怎么做？空间复杂度是多少？",
      answer:
        "递归到链表末尾，回溯时用一个外部 left 指针与当前节点比较；时间 O(n)，但递归栈深度 n，空间 O(n)，不满足进阶要求。链表很长时会栈溢出，所以 O(1) 方案更稳。",
      followUp: "递归与反转后半段哪种更适合 10^5 个节点？"
    }
  ],

  quiz: [
    {
      question: "快慢指针循环结束时 slow 位于？",
      options: ["链表的中点（奇数正中、偶数偏右）", "链表头", "链表尾"],
      answerIndex: 0,
      explanation: "fast 速度是 slow 的两倍，fast 到末尾时 slow 正好走了一半。"
    },
    {
      question: "为什么要反转后半段？",
      options: ["让 right 能从头向中间走，与 left 同向比较", "为了排序", "为了删除中点"],
      answerIndex: 0,
      explanation: "单链表不能倒着走，反转后 right 才能从尾向中间移动。"
    },
    {
      question: "链表写法中比较循环的条件是？",
      options: ["while right", "while left", "while left < right"],
      answerIndex: 0,
      explanation: "right 是较短或相等的后半段，它走完就说明所有镜像对都比完了。"
    },
    {
      question: "数组写法的额外空间是多少？",
      options: ["O(n)", "O(1)", "O(log n)"],
      answerIndex: 0,
      explanation: "数组保存了全部节点值，所以是 O(n)。"
    }
  ],

  relatedProblems: [
    { id: "lc0206", reason: "回文链表的第二阶段就是反转链表，可以先把 206 弄熟再看本题。" },
    { id: "lc0141", reason: "环形链表同样使用快慢指针，只是判定条件不同。" },
    { id: "lc0009", reason: "回文数用数学方式反转一半数字，与本题“反转一半再比较”的思想一致。" }
  ],

  relatedTopicIds: ["03-linked-list"]
};

export default PROBLEM_DATA;
