/* ==========================================================================
   lc0136.js — LeetCode Hot 100 内容模块（只出现一次的数字）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 代码文本 ------------------------------ */

const TRACE_PY = `def single_number(nums):
    # 异或满足交换律与结合律，成对的数会互相抵消
    xor = 0
    for x in nums:
        # 0 ^ x = x，xor ^ x 把当前数叠加进来
        xor = xor ^ x
    return xor`;

const TRACE_JS = `function singleNumber(nums) {
  // 异或满足交换律与结合律，成对的数会互相抵消
  let xor = 0;
  for (const x of nums) {
    // 0 ^ x = x，xor ^ x 把当前数叠加进来
    xor ^= x;
  }
  return xor;
}`;

const CONTRAST_PY = `def single_number_set(nums):
    seen = set()
    for x in nums:
        if x in seen:
            seen.remove(x)
        else:
            seen.add(x)
    return seen.pop()`;

const CONTRAST_JS = `function singleNumberSet(nums) {
  const seen = new Set();
  for (const x of nums) {
    if (seen.has(x)) {
      seen.delete(x);
    } else {
      seen.add(x);
    }
  }
  return [...seen][0];
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = TRACE_PY.split("\n");
const JS_T = TRACE_JS.split("\n");
const PY_C = CONTRAST_PY.split("\n");
const JS_C = CONTRAST_JS.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0136Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数，例如 4,1,2,1,2。" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：教学演示最多 30 个整数。" };
    }
    const body = s.replace(/^\[/, "").replace(/\]$/, "");
    const parts = body.split(/[,，\s]+/).filter((p) => p !== "");
    if (parts.length < 1) {
      return { ok: false, error: "至少需要 1 个整数。" };
    }
    if (parts.length > 30) {
      return { ok: false, error: `收到 ${parts.length} 个整数，超过演示上限 30 个。` };
    }
    const nums = [];
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) {
        return { ok: false, error: `“${p}”不是整数，请只输入整数并用逗号分隔。` };
      }
      nums.push(Number(p));
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 4,1,2,1,2 这样书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function bitsOf(n) {
  return n < 0 ? `-${Math.abs(n).toString(2)}` : n.toString(2);
}

function arrayVisual(nums, opts) {
  const o = opts || {};
  const i = Number.isInteger(o.i) ? o.i : -1;
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({
      value,
      state: index === i ? "active" : index < i ? "done" : "idle",
      label: `a[${index}]`,
    })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    auxRows: [
      { title: "xor", items: [o.xorText || "0"] },
      { title: "当前值", items: [o.xText || "·"] },
      { title: "阶段", items: [o.phase || "准备"] },
    ],
  };
}

function setBuckets(map, hotKey) {
  return [...map.entries()].map(([key, count]) => {
    const active = String(key) === String(hotKey);
    return {
      key: String(key),
      items: [{ key: "次数", value: String(count), state: active ? "active" : "done" }],
      state: active ? "active" : "done",
    };
  });
}

function setVisual(map, opts) {
  const o = opts || {};
  return {
    type: "hash-map",
    title: o.title || "集合中的计数",
    buckets: setBuckets(map, o.hotKey),
    hotKey: o.hotKey === undefined ? undefined : String(o.hotKey),
    probePath: o.hotKey === undefined ? [] : [String(o.hotKey)],
    sidePanel: [
      { label: "集合大小", value: String(map.size) },
      { label: "当前数", value: o.current === undefined ? "无" : String(o.current) },
      { label: "额外空间", value: `O(${map.size})` },
    ],
    capacity: 8,
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let xor = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：xor = 0，共 ${n} 个整数`,
    description: `数组为 [${nums.join(", ")}]，共 ${n} 个元素。xor 从 0 开始，因为 0 与任何数异或都等于那个数本身，0 是异或运算的单位元。`,
    codeLines: { py: [lineOf(PY_T, "xor = 0")], js: [lineOf(JS_T, "let xor")] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "xor", value: "0", changed: true },
    ],
    visual: arrayVisual(nums, { phase: "初始化", xorText: "0" }),
    invariant: "不变量：xor 等于已扫描元素中出现奇数次的那些数的异或。",
  });

  push({
    title: "为什么异或能找出落单的数",
    description: `异或满足交换律与结合律：a ^ b ^ a = (a ^ a) ^ b = 0 ^ b = b。把 ${n} 个数全部异或，成对出现的数两两抵消成 0，最后只剩出现一次的那个数。`,
    codeLines: { py: [lineOf(PY_T, "for x in nums")], js: [lineOf(JS_T, "for (const x")] },
    variables: [
      { name: "xor", value: "0", changed: false },
      { name: "待扫描", value: String(n), changed: true },
    ],
    visual: arrayVisual(nums, { phase: "推导", xorText: "0" }),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    push({
      title: `读入 nums[${i}] = ${x}`,
      description: `第 ${i + 1} 个元素是 ${x}，二进制为 ${bitsOf(x)}；当前累积异或 xor = ${xor}（二进制 ${bitsOf(xor)}）。准备把 ${x} 叠加进去。`,
      codeLines: { py: [lineOf(PY_T, "for x in nums")], js: [lineOf(JS_T, "for (const x")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "xor", value: `${xor} (${bitsOf(xor)})`, changed: false },
      ],
      visual: arrayVisual(nums, { i, xorText: `${xor} (${bitsOf(xor)})`, xText: `${x} (${bitsOf(x)})`, phase: "读取" }),
    });

    const before = xor;
    xor ^= x;
    push({
      title: `xor = ${before} ^ ${x} = ${xor}`,
      description: `执行 xor ^= x：${before}（${bitsOf(before)}）异或 ${x}（${bitsOf(x)}）得到 ${xor}（${bitsOf(xor)}）；相同位变成 0，不同位变成 1。`,
      codeLines: { py: [lineOf(PY_T, "xor = xor ^ x")], js: [lineOf(JS_T, "xor ^= x")] },
      variables: [
        { name: "before", value: String(before), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "xor", value: `${xor} (${bitsOf(xor)})`, changed: true },
      ],
      visual: arrayVisual(nums, { i, xorText: `${xor} (${bitsOf(xor)})`, xText: `${x} (${bitsOf(x)})`, phase: "异或" }),
      quizPrompt:
        i === 0
          ? {
              question: `读完第一个数 ${x} 后 xor = ${xor}，下一步应该？`,
              options: ["继续把下一个数异或进来", "把 xor 清零", "先对数组排序"],
              answerIndex: 0,
              explanation: "异或要一路累积到最后；中途清零会丢掉已经抵消好的结果，排序也不是必需步骤。",
            }
          : undefined,
    });

    push({
      title: `第 ${i + 1} 步后：${x} 的奇偶性被翻转`,
      description: `数字 ${x} 在已扫描部分出现了奇数次还是偶数次，正好决定 xor 里是否保留它的二进制位；目前 xor 的值为 ${xor}，继续扫描还剩 ${n - i - 1} 个元素。`,
      codeLines: { py: [lineOf(PY_T, "xor = xor ^ x")], js: [lineOf(JS_T, "xor ^= x")] },
      variables: [
        { name: "剩余元素", value: String(n - i - 1), changed: true },
        { name: "xor", value: `${xor} (${bitsOf(xor)})`, changed: false },
      ],
      visual: arrayVisual(nums, { i, xorText: `${xor} (${bitsOf(xor)})`, xText: `${x} (${bitsOf(x)})`, phase: "检查奇偶" }),
      invariant: `已扫描 ${i + 1} 个元素，xor 恰好是其中出现奇数次的数的异或。`,
    });

    push({
      title: `二进制对账：${x} = ${bitsOf(x)}`,
      description: `把 ${x} 写成二进制 ${bitsOf(x)} 后逐位看：某一位是 1 就翻转 xor 的对应位，是 0 就保持不变；当前 xor = ${xor}（${bitsOf(xor)}），下一位继续。`,
      codeLines: { py: [lineOf(PY_T, "xor = xor ^ x")], js: [lineOf(JS_T, "xor ^= x")] },
      variables: [
        { name: "x 的二进制", value: bitsOf(x), changed: true },
        { name: "xor 的二进制", value: bitsOf(xor), changed: true },
      ],
      visual: arrayVisual(nums, { i, xorText: `${xor} (${bitsOf(xor)})`, xText: `${x} (${bitsOf(x)})`, phase: "逐位对账" }),
    });
  }

  push({
    title: `最终结果：${xor}`,
    description: `全部 ${n} 个元素扫描完毕，xor = ${xor}；成对的数都抵消成 0，只有出现一次的 ${xor} 被保留，返回 ${xor}。`,
    codeLines: { py: [lineOf(PY_T, "return xor")], js: [lineOf(JS_T, "return xor")] },
    variables: [
      { name: "xor", value: String(xor), changed: true },
      { name: "答案", value: String(xor), changed: true },
    ],
    visual: arrayVisual(nums, { i: n - 1, xorText: `${xor} (${bitsOf(xor)})`, phase: "完成" }),
  });

  push({
    title: "复杂度回顾：O(n) 时间、O(1) 空间",
    description: `每个元素只参与一次异或，共 ${n} 次操作，时间 O(n)；只用了 xor 与循环下标两个变量，额外空间 O(1)，不随 ${n} 增长。`,
    codeLines: { py: [lineOf(PY_T, "xor = 0")], js: [lineOf(JS_T, "let xor")] },
    variables: [
      { name: "时间", value: `O(${n})`, changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: arrayVisual(nums, { xorText: `${xor} (${bitsOf(xor)})`, phase: "回顾" }),
    invariant: "异或的交换律与结合律保证答案与元素顺序无关。",
  });

  return steps;
}

/* ------------------------------ 对照：集合计数 ------------------------------ */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const map = new Map();
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：空集合，共 ${n} 个整数`,
    description: `集合 seen 初始为空。思路是“出现两次就互相删除”：扫描到 ${n} 个数后，集合里剩下的就是只出现一次的数。`,
    codeLines: { py: [lineOf(PY_C, "seen = set()")], js: [lineOf(JS_C, "const seen")] },
    variables: [
      { name: "seen", value: "{}", changed: true },
      { name: "n", value: String(n), changed: true },
    ],
    visual: setVisual(map, { title: "空集合", current: undefined }),
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    const exists = map.has(x);
    push({
      title: `检查 nums[${i}] = ${x} 是否已在集合中`,
      description: `第 ${i + 1} 个元素是 ${x}；集合当前有 ${map.size} 个键 ${map.size === 0 ? "（空）" : `[${[...map.keys()].join(", ")}]`}，查找结果为“${exists ? "已存在" : "不存在"}”。`,
      codeLines: { py: [lineOf(PY_C, "if x in seen")], js: [lineOf(JS_C, "if (seen.has")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "已存在", value: exists ? "是" : "否", changed: true },
      ],
      visual: setVisual(map, { hotKey: x, current: x, title: `查找 ${x}` }),
    });

    if (exists) {
      map.delete(x);
    } else {
      map.set(x, 1);
    }
    push({
      title: exists ? `${x} 第二次出现：从集合删除` : `${x} 第一次出现：加入集合`,
      description: exists
        ? `${x} 之前已经出现过一次，说明它是一对数中的第二个，执行删除；集合剩下 ${map.size} 个元素。`
        : `${x} 还没有出现过，把它加入集合等待配对；集合现在有 ${map.size} 个元素。`,
      codeLines: exists
        ? { py: [lineOf(PY_C, "seen.remove")], js: [lineOf(JS_C, "seen.delete")] }
        : { py: [lineOf(PY_C, "seen.add")], js: [lineOf(JS_C, "seen.add")] },
      variables: [
        { name: "x", value: String(x), changed: false },
        { name: "操作", value: exists ? "删除" : "加入", changed: true },
        { name: "集合大小", value: String(map.size), changed: true },
      ],
      visual: setVisual(map, { hotKey: x, current: x, title: exists ? `删除 ${x}` : `加入 ${x}` }),
      quizPrompt:
        i === 0
          ? {
              question: `第一个数 ${x} 不在集合中，应该执行哪一步？`,
              options: ["加入集合", "从集合删除", "直接返回 0"],
              answerIndex: 0,
              explanation: "还没出现过就加入，等第二次出现时再删除，这就是成对抵消。",
            }
          : undefined,
    });

    push({
      title: `第 ${i + 1} 步后：集合大小为 ${map.size}`,
      description: `已处理 ${i + 1} 个元素，集合里保留的都是“目前只出现奇数次”的数；未处理 ${n - i - 1} 个，最终集合大小会是 1。`,
      codeLines: { py: [lineOf(PY_C, "for x in nums")], js: [lineOf(JS_C, "for (const x")] },
      variables: [
        { name: "已处理", value: String(i + 1), changed: true },
        { name: "集合大小", value: String(map.size), changed: false },
      ],
      visual: setVisual(map, { current: x, title: "阶段性集合" }),
      invariant: "集合中的键恰好是已扫描部分里出现奇数次的数。",
    });
  }

  const answer = [...map.keys()][0];
  push({
    title: `集合只剩一个键：${answer}`,
    description: `扫描结束后集合为 {${[...map.keys()].join(", ")}}，大小为 ${map.size}；出现两次的数都被删掉，留下的 ${answer} 就是答案。`,
    codeLines: { py: [lineOf(PY_C, "return seen.pop()")], js: [lineOf(JS_C, "return [...seen]")] },
    variables: [
      { name: "集合", value: `{${[...map.keys()].join(", ")}}`, changed: true },
      { name: "答案", value: String(answer), changed: true },
    ],
    visual: setVisual(map, { current: answer, title: "剩余集合" }),
  });

  push({
    title: `结果校验：${answer} 只出现一次`,
    description: `在原数组 [${nums.join(", ")}] 中数一数，${answer} 出现 ${nums.filter((v) => v === answer).length} 次，其余数都出现偶数次，所以答案 ${answer} 正确。`,
    codeLines: { py: [lineOf(PY_C, "return seen.pop()")], js: [lineOf(JS_C, "return [...seen]")] },
    variables: [
      { name: "答案", value: String(answer), changed: false },
      { name: "出现次数", value: String(nums.filter((v) => v === answer).length), changed: true },
    ],
    visual: setVisual(map, { current: answer, title: "校验" }),
  });

  push({
    title: "空间对比：集合 O(k) vs 异或 O(1)",
    description: `集合法在过程中最多保存 ${n} 个键，额外空间 O(${n})；异或法只用一个整数，额外空间 O(1)。集合法更直观，也更容易改成“出现三次”等变体。`,
    codeLines: { py: [lineOf(PY_C, "seen = set()")], js: [lineOf(JS_C, "const seen")] },
    variables: [
      { name: "集合空间", value: `O(${n})`, changed: true },
      { name: "异或空间", value: "O(1)", changed: false },
    ],
    visual: setVisual(map, { current: answer, title: "空间对比" }),
  });

  push({
    title: "边界提醒：答案可能是 0 或负数",
    description: `若答案是 0，集合为 {0} 而不是空集合，不能用“集合为空”判断失败；若答案是负数，哈希键同样正常工作。本例答案 ${answer}，集合大小 ${map.size}。`,
    codeLines: { py: [lineOf(PY_C, "return seen.pop()")], js: [lineOf(JS_C, "return [...seen]")] },
    variables: [
      { name: "答案", value: String(answer), changed: false },
      { name: "集合大小", value: String(map.size), changed: false },
    ],
    visual: setVisual(map, { current: answer, title: "边界提醒" }),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0136",
  number: 136,
  order: 96,
  title: "只出现一次的数字",
  difficulty: "简单",
  categoryId: "tricks",
  estimatedTime: "20~35 分钟",
  signals: ["只出现一次", "异或抵消", "位运算", "集合计数"],
  tags: ["位运算", "数组", "哈希表"],
  relatedTopicIds: ["01-complexity"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0136",
  hrefHot: "problem.html?id=lc0136",
  dataFile: "hot100/data/lc0136.js",
  oneLiner: "成对的数异或后互相抵消，一个变量累积扫描即可找到落单的那个数。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个非空整数数组，除了某个元素只出现一次以外，其余每个元素都恰好出现两次。要求找出那个只出现一次的元素。</p><p>题目额外要求线性时间复杂度，并且尽量只使用常数额外空间。哈希表计数当然能做，但异或能把空间压到 O(1)：成对的数异或为 0，0 再异或任何数都等于那个数。</p>",
    examples: [
      {
        input: "4,1,2,1,2",
        output: "4",
        explanation: "1 与 2 各出现两次，异或后抵消为 0；4 只出现一次，最终 4 ^ 0 = 4。",
      },
      {
        input: "-3,5,-3",
        output: "5",
        explanation: "两个 -3 按补码异或为 0，剩下 5；负数同样遵循异或的交换律与结合律。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：元素越多，需要累积的异或次数越多，但仍是线性扫描。",
      "除一个元素外，其余元素都恰好出现两次：这是“两两抵消”成立的前提，也是异或法的核心条件。",
      "元素可以为负数：异或按二进制补码进行，负号不影响交换律与结合律。",
      "目标时间 O(n)、额外空间 O(1)：排序 O(n log n)、计数表 O(n) 空间都不满足最优要求。",
    ],
    terms: [
      "异或（XOR）：相同位得 0、不同位得 1，记作 ^。",
      "单位元：0 ^ x = x，所以累积变量从 0 开始。",
      "交换律与结合律：a ^ b = b ^ a，(a ^ b) ^ c = a ^ (b ^ c)。",
      "自逆性：x ^ x = 0，所以成对的数会互相抵消。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>题目说“其他元素都出现两次，只有一个出现一次”，关键词是“成对”与“落单”，先想有没有一种运算能让相同的数互相抵消。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>如果维护一个累积值 xor，并让 xor 始终等于“已扫描元素中出现奇数次的数的异或”，那么每读入一个数就翻转它的奇偶性：xor ^= x。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>不需要数据结构，一个整数变量就够；如果面试官追问“两个落单的数”，就按最低位的 1 把数组分成两组分别异或。</p>",
  ],

  analogyHtml:
    "<p>生活类比：把每双鞋放进仓库，配成对的鞋子会互相抵消，最后仓库里只剩一只找不到配对的鞋。异或就是“抵消”这个动作：同一个数进来两次就归零，剩下的就是落单者。</p><p>另一个类比是配对消消乐：两个相同的方块碰在一起就消失，顺序无关紧要，最后没被消掉的那块就是答案。配合第 1 张交互图的位级抵消视角观察每一对数字如何归零。</p>",

  bruteVsOptimalHtml:
    '<div class="compare-grid"><div class="compare-card is-bad"><div class="compare-title">✗ 计数哈希表：直观但占空间</div><div class="compare-body"><ul><li>遍历数组，用哈希表统计每个数出现次数。</li><li>再遍历一次找出次数为 1 的数。</li><li>时间 O(n)，但额外空间 O(n)。</li></ul><div class="compare-highlight">冗余来源：我们只关心“奇偶性”，不需要保存完整次数。</div></div><div class="compare-card is-good"><div class="compare-title">✓ 异或累积：O(1) 空间</div><div class="compare-body"><ul><li>xor = 0，遍历时执行 xor ^= x。</li><li>成对的数互相抵消，最后 xor 就是答案。</li><li>时间 O(n)，额外空间 O(1)。</li></ul><div class="compare-highlight">优化依据：异或自逆且满足交换律，出现两次等于没出现。</div></div></div>',

  insightHtml:
    "<p>核心思想：把数组看成若干对相同数字加上一个落单数字。异或的自逆性让每一对都变成 0，而 0 是单位元，于是最终结果就是落单数字。</p><p>状态定义：xor 表示已扫描前缀中所有“出现奇数次”的数的异或。转移：xor ← xor ^ x。正确性只需两条性质：x ^ x = 0 与 0 ^ x = x。</p><p>边界：数组只有一个元素时，xor 0 ^ x = x 直接返回；含负数时按补码逐位异或，结论不变。</p>",

  proofHtml:
    "<p>初始化：扫描 0 个元素时，没有任何数出现奇数次，xor = 0，不变量成立。</p><p>保持：假设处理完前 i 个元素后，xor 等于其中出现奇数次的数的异或。读入 x 后，x 的奇偶性翻转：若 x 原本出现奇数次，它从 xor 中消去；若原本出现偶数次，它被加入 xor。这正好是“异或 x”的效果，所以不变量继续成立。</p><p>终止：全部元素处理完，只有落单的数出现奇数次，其余数出现偶数次全部归零，因此 xor 就是答案。</p>",

  walkthroughHtml:
    "<ol><li>nums=[4,1,2,1,2]，xor=0。</li><li>异或 4：0^4=4（二进制 100）。</li><li>异或 1：4^1=5（101），1 暂时保留。</li><li>异或 2：5^2=7（111），2 暂时保留。</li><li>异或第二个 1：7^1=6（110），两个 1 抵消。</li><li>异或第二个 2：6^2=4（100），两个 2 抵消。</li><li>结束，xor=4，正好是唯一出现一次的数。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "每次异或 O(1)",
    reason: "每个元素恰好参与一次异或；只使用一个累积变量与循环下标，不随 n 增长。",
    prerequisites: ["位运算", "异或性质"],
    signals: ["成对出现", "只出现一次", "常数额外空间"],
  },

  figures: [
    {
      id: "fig-136-xor-cancel",
      title: "异或的位级抵消",
      instruction: "切换视角并点击热点：观察成对的数如何两两抵消，以及负数按补码参与运算。",
      caption: "以 [4,1,2,1,2] 为例：4^1^2^1^2 = 4，两个 1 与两个 2 都抵消成 0。",
      svgModes: [
        {
          id: "bit-view",
          label: "位视角：相同位抵消",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="异或位级抵消">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="step-1" tabindex="0" role="button">
<rect x="36" y="32" width="688" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="52" text-anchor="middle" font-size="13" fill="var(--text-primary)">0 ^ 4 = 4：000 ^ 100 = 100</text>
<text x="380" y="69" text-anchor="middle" font-size="11" fill="var(--text-secondary)">起始值 0，第一个数 4 原样保留</text>
</g>
<g class="diagram-hotspot" data-hotspot="step-2" tabindex="0" role="button">
<rect x="36" y="86" width="688" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 ^ 1 = 5：100 ^ 001 = 101</text>
<text x="380" y="123" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 1 个 1 进入累积值，暂时保留</text>
</g>
<g class="diagram-hotspot" data-hotspot="step-3" tabindex="0" role="button">
<rect x="36" y="140" width="688" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">5 ^ 2 = 7：101 ^ 010 = 111</text>
<text x="380" y="177" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 1 个 2 进入累积值</text>
</g>
<g class="diagram-hotspot" data-hotspot="cancel-1" tabindex="0" role="button">
<rect x="36" y="194" width="688" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">7 ^ 1 = 6：111 ^ 001 = 110</text>
<text x="380" y="231" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 2 个 1 到来，两个 1 互相抵消</text>
</g>
<g class="diagram-hotspot" data-hotspot="cancel-2" tabindex="0" role="button">
<rect x="36" y="248" width="688" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="268" text-anchor="middle" font-size="13" fill="var(--text-primary)">6 ^ 2 = 4：110 ^ 010 = 100</text>
<text x="380" y="285" text-anchor="middle" font-size="11" fill="var(--text-secondary)">第 2 个 2 到来，两个 2 也抵消</text>
</g>
<g class="diagram-hotspot" data-hotspot="result" tabindex="0" role="button">
<rect x="36" y="302" width="688" height="32" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="322" text-anchor="middle" font-size="13" fill="var(--text-primary)">最终 4（100）：成对元素归零，只剩落单者</text>
</g>
</svg>`,
          hotspots: [
            { id: "step-1", title: "第一步：0 ^ 4", detail: "0 是异或的单位元，0 ^ 4 = 4；把二进制 000 与 100 逐位比较，只有最高位不同，所以结果是 100，第一个数被完整保留下来，后续的抵消都围绕这些二进制位进行。", relatedFrame: "trace" },
            { id: "step-2", title: "第一个 1 进入", detail: "4 ^ 1 = 5，二进制 100 ^ 001 = 101；此时数字 1 只出现了一次，所以它的最低位暂时留在累积值里，等待第二个 1 到来后一起抵消，累积值因此看起来是 5。", relatedFrame: "trace" },
            { id: "step-3", title: "第一个 2 进入", detail: "5 ^ 2 = 7，二进制 101 ^ 010 = 111；此时累积值里同时有 1 和 2 两个尚未配对的位，看起来像一个混合体，但其实每一位都独立记录着该位出现次数的奇偶性。", relatedFrame: "trace" },
            { id: "cancel-1", title: "两个 1 抵消", detail: "7 ^ 1 = 6，二进制 111 ^ 001 = 110；第二个 1 与之前的 1 在最低位相遇，相同位异或得到 0，所以最低位被清零，数字 1 从累积值里彻底消失。", relatedFrame: "trace" },
            { id: "cancel-2", title: "两个 2 抵消", detail: "6 ^ 2 = 4，二进制 110 ^ 010 = 100；第二个 2 与之前的 2 在中间位抵消，该位清零，最后只剩下 4 的二进制位 100 完好保留，累积值回到 4，答案浮现。", relatedFrame: "trace" },
            { id: "result", title: "落单者保留", detail: "最终累积值是 4，恰好是唯一出现一次的元素；每个数出现两次就翻转两次二进制位，等于没翻转，只有出现一次的 4 翻转了一次。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "order-view",
          label: "顺序视角：重排不改变结果",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="异或顺序无关">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="reorder" tabindex="0" role="button">
<rect x="36" y="34" width="688" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="58" text-anchor="middle" font-size="13" fill="var(--text-primary)">原顺序：4 ^ 1 ^ 2 ^ 1 ^ 2 = 4</text>
<text x="380" y="80" text-anchor="middle" font-size="11" fill="var(--text-secondary)">重排：4 ^ 1 ^ 1 ^ 2 ^ 2 仍然是 4</text>
</g>
<g class="diagram-hotspot" data-hotspot="assoc" tabindex="0" role="button">
<rect x="36" y="112" width="688" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="136" text-anchor="middle" font-size="13" fill="var(--text-primary)">结合律分组：(1 ^ 1) ^ (2 ^ 2) ^ 4 = 0 ^ 0 ^ 4</text>
<text x="380" y="158" text-anchor="middle" font-size="11" fill="var(--text-secondary)">把成对的数先分组，等价于先抵消</text>
</g>
<g class="diagram-hotspot" data-hotspot="negative" tabindex="0" role="button">
<rect x="36" y="190" width="688" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="214" text-anchor="middle" font-size="13" fill="var(--text-primary)">负数按补码异或：-3 ^ 5 ^ -3 = 5</text>
<text x="380" y="236" text-anchor="middle" font-size="11" fill="var(--text-secondary)">两个 -3 的补码完全相同时互相抵消</text>
</g>
<g class="diagram-hotspot" data-hotspot="odd-even" tabindex="0" role="button">
<rect x="36" y="268" width="688" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="292" text-anchor="middle" font-size="13" fill="var(--text-primary)">本质：每一位只记录出现次数的奇偶性</text>
<text x="380" y="314" text-anchor="middle" font-size="11" fill="var(--text-secondary)">出现偶数次归零，出现奇数次保留</text>
</g>
</svg>`,
          hotspots: [
            { id: "reorder", title: "交换顺序", detail: "异或满足交换律，把 [4,1,2,1,2] 重排成 [4,1,1,2,2] 后结果仍是 4；这意味着实现时不需要排序，也不需要记住元素原来的位置。", relatedFrame: "trace" },
            { id: "assoc", title: "结合律分组", detail: "把成对的数先括在一起：(1^1) ^ (2^2) ^ 4 = 0 ^ 0 ^ 4 = 4；这正是“成对抵消”的形式化表达，也是正确性证明里初始化、保持、终止三步的核心依据。", relatedFrame: "trace" },
            { id: "negative", title: "负数与补码", detail: "负数在计算机里用补码表示，-3 ^ 5 ^ -3：两个 -3 的位模式完全相同，异或为 0，结果就是 5；符号位也按同样规则参与运算。", relatedFrame: "trace" },
            { id: "odd-even", title: "奇偶性本质", detail: "对任意一位来说，异或相当于把该位的 1 累加后对 2 取模：出现偶数次该位为 0，出现奇数次为 1；所以答案与数值大小无关，只与出现次数的奇偶性有关。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "原顺序累加",
        afterLabel: "成对分组后累加",
        sliderLabel: "对比滑杆：拖动查看两种顺序的中间值",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="原顺序"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">4 → 5 → 7 → 6 → 4</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">原顺序 4,1,2,1,2 的累积过程</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分组顺序"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">4 → 0 → 0 → 4</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">先抵消 1^1 与 2^2，结果同样是 4</text></svg>`,
      },
    },
    {
      id: "fig-136-xor-vs-set",
      title: "异或 vs 集合计数",
      instruction: "切换视角并点击热点：比较两种解法的空间占用、查找代价与适用变体。",
      caption: "异或只要 O(1) 空间；集合计数需要 O(k) 空间，但更容易扩展。",
      svgModes: [
        {
          id: "xor-side",
          label: "异或：一个变量",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="异或解法">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="o1-space" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(1)：只有 xor 一个整数</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">与数组长度 n 无关，n 再大也不多占内存</text>
</g>
<g class="diagram-hotspot" data-hotspot="linear-time" tabindex="0" role="button">
<rect x="36" y="114" width="688" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间 O(n)：每个元素一次异或</text>
<text x="380" y="162" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只需一遍扫描，不需要排序或二次遍历</text>
</g>
<g class="diagram-hotspot" data-hotspot="bit-width" tabindex="0" role="button">
<rect x="36" y="192" width="688" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">每次异或是固定位宽的位运算</text>
<text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">整数 32 或 64 位，可视为 O(1) 操作</text>
</g>
<g class="diagram-hotspot" data-hotspot="limitation" tabindex="0" role="button">
<rect x="36" y="270" width="688" height="62" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">限制：只适用于“成对 + 落单”的结构</text>
<text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">若其他数出现三次，需要改成逐位取模 3</text>
</g>
</svg>`,
          hotspots: [
            { id: "o1-space", title: "O(1) 空间", detail: "整个算法只维护 xor 一个整数与循环下标，额外空间是常数；无论数组有 5 个还是 30 个数，内存占用都完全一样。", relatedFrame: "trace" },
            { id: "linear-time", title: "O(n) 时间", detail: "每个元素恰好参与一次异或，总共 n 次位运算；没有嵌套循环，也没有排序与二次遍历，因此是严格的线性时间，元素顺序也不会影响总次数。", relatedFrame: "trace" },
            { id: "bit-width", title: "位宽常数", detail: "整数在现代机器上是 32 或 64 位，一次异或的代价固定；即使数值很大，也只是固定位数的位运算，可以当作 O(1) 操作。", relatedFrame: "trace" },
            { id: "limitation", title: "适用条件", detail: "异或法依赖“其余元素恰好出现两次”；如果其余元素出现三次，两个相同的数异或不为 0，需要用逐位计数对 3 取模的变体。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "set-side",
          label: "集合计数：直观但占空间",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="集合计数解法">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="on-space" tabindex="0" role="button">
<rect x="36" y="36" width="688" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="62" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(k)：最坏保存 n 个键</text>
<text x="380" y="84" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[4,1,2,1,2] 过程中集合最多 3 个元素</text>
</g>
<g class="diagram-hotspot" data-hotspot="lookup-cost" tabindex="0" role="button">
<rect x="36" y="114" width="688" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">查找/插入平均 O(1)，常数比异或大</text>
<text x="380" y="162" text-anchor="middle" font-size="11" fill="var(--text-secondary)">哈希函数与冲突处理带来额外开销</text>
</g>
<g class="diagram-hotspot" data-hotspot="cancel-rule" tabindex="0" role="button">
<rect x="36" y="192" width="688" height="66" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">规则：已存在就删除，否则加入</text>
<text x="380" y="240" text-anchor="middle" font-size="11" fill="var(--text-secondary)">本质上也是“成对抵消”，只是显式保存</text>
</g>
<g class="diagram-hotspot" data-hotspot="variant" tabindex="0" role="button">
<rect x="36" y="270" width="688" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">优势：容易扩展成计数或多次出现</text>
<text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">要统计出现次数时，哈希表是更自然的选择</text>
</g>
</svg>`,
          hotspots: [
            { id: "on-space", title: "O(k) 空间", detail: "集合最多保存已经出现过奇数次的键；示例 [4,1,2,1,2] 过程中集合大小依次为 1、2、3、2、1，峰值为 3，最坏情况下可以达到数组长度 n，因此空间是 O(k)。", relatedFrame: "contrast" },
            { id: "lookup-cost", title: "哈希开销", detail: "每次查找与插入平均是 O(1)，但哈希函数、冲突处理与内存分配让常数明显大于一次异或；数据量大时差异会被放大。", relatedFrame: "contrast" },
            { id: "cancel-rule", title: "显式抵消", detail: "“已存在就删除、否则加入”与异或的抵消规则完全对应，只是集合把每个数单独存起来，而异或把它们压缩进了一个整数。", relatedFrame: "contrast" },
            { id: "variant", title: "可扩展性", detail: "如果题目改成“其余出现三次”或要求返回所有出现奇数次的数，哈希计数只需小改；异或法则要换成逐位取模或分组异或，扩展成本更高。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "集合计数 O(n) 空间",
        afterLabel: "异或累积 O(1) 空间",
        sliderLabel: "对比滑杆：拖动查看两种解法的空间差异",
        beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="集合"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">集合：{4, 1, 2}</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">峰值 3 个键，最坏 n 个</text></svg>`,
        afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="异或"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/><text x="380" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">xor：一个整数 4</text><text x="380" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">O(1) 空间，与 n 无关</text></svg>`,
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-xor",
      title: "主解法 trace：异或累积",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示异或累积：每读入一个数就显示二进制位的变化，并解释成对的数如何抵消。与 contrast 的集合法相比，它只用一个整数变量，空间是 O(1)，并在第一个元素后提出“下一步做什么”的预测问题。",
      presets: [
        { label: "常规：5 个数含两对", value: "4,1,2,1,2", explanation: "常规用例，两个 1 与两个 2 抵消，答案是 4。" },
        { label: "边界：答案是 0", value: "5,5,0", explanation: "边界用例，两个 5 抵消后 xor=0，答案是 0，容易被误判成“没找到”。" },
        { label: "反直觉：含负数", value: "-3,5,-3", explanation: "反直觉用例，两个 -3 按补码抵消，答案是 5。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 4,1,2,1,2",
        example: "4,1,2,1,2",
        limits: "1~30 个整数，可为负数；空串、非整数与超长输入返回 ok:false。",
      },
      parseInput: parseLc0136Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "3": "xor 从单位元 0 开始。",
          "4": "遍历每个元素。",
          "6": "核心操作：把当前数异或进累积值。",
          "7": "返回唯一保留的数。",
        },
        js: {
          "3": "let 声明累积变量。",
          "4": "for...of 逐个读取。",
          "6": "xor ^= x 等价于 xor = xor ^ x。",
          "8": "最终结果就是落单的数。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：xor 等于已扫描元素中出现奇数次的数的异或。",
      quizPromptCount: 1,
      ariaLabel: "只出现一次的数字动画舞台：数组格子、当前下标与 xor 辅助行同步。",
    },
    {
      id: "scene-contrast-set",
      title: "对照：集合计数法",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "该场景用哈希集合演示“已存在就删除、否则加入”的抵消过程，每一步显示集合大小与键。它与 trace 的异或法结果相同，但额外空间是 O(k)，适合对比“省空间”与“更直观、易扩展”的取舍。",
      presets: [
        { label: "常规：5 个数含两对", value: "4,1,2,1,2", explanation: "常规用例，集合最终只剩 {4}。" },
        { label: "边界：答案是 0", value: "5,5,0", explanation: "边界用例，两个 5 抵消，集合只剩 {0}，答案 0 不能被当成空集合。" },
        { label: "反直觉：含负数", value: "-3,5,-3", explanation: "反直觉用例，-3 加入后又被删除，剩 5。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数",
        placeholder: "例如: 4,1,2,1,2",
        example: "-3,5,-3",
        limits: "1~30 个整数；空串、非法字符与超长输入返回 ok:false。",
      },
      parseInput: parseLc0136Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "空集合，保存目前出现奇数次的数。",
          "4": "成员判断决定加入还是删除。",
          "5": "第二次出现：删除，完成抵消。",
          "7": "第一次出现：加入等待配对。",
          "8": "剩下的唯一元素就是答案。",
        },
        js: {
          "2": "Set 与数组不同，键唯一。",
          "4": "has 判断是否已经存在。",
          "5": "delete 删除已配对的数。",
          "7": "add 加入尚未配对的数。",
          "10": "展开集合取第一个元素。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：集合中的键恰好是已扫描部分里出现奇数次的数。",
      quizPromptCount: 1,
      ariaLabel: "集合计数动画舞台：哈希桶、当前数与集合大小面板同步。",
    },
  ],

  pitfalls: [
    {
      title: "把累积写成覆盖",
      badHtml: "<p>错误做法：<code>xor = x</code>，每次都用当前数覆盖，前面的抵消结果全部丢失。</p>",
      goodHtml: "<p>正确做法：<code>xor ^= x</code>，把当前数异或进累积值。</p>",
      badCode: "let xor = 0;\nfor (const x of nums) {\n  xor = x; // 错误：覆盖而不是累积\n}",
      goodCode: "let xor = 0;\nfor (const x of nums) {\n  xor ^= x;\n}",
      why: "异或法依赖历史累积：4^1^2^1^2 必须一步一步叠加；覆盖后只剩最后一个数，答案完全错误。",
    },
    {
      title: "用计数数组却忽略负数",
      badHtml: "<p>错误做法：<code>count[x] += 1</code>，x 为负数时下标越界。</p>",
      goodHtml: "<p>正确做法：用 Map 计数，或直接使用异或。</p>",
      badCode: "const count = [];\nfor (const x of nums) count[x] = (count[x] || 0) + 1; // x 可能为负",
      goodCode: "const count = new Map();\nfor (const x of nums) count.set(x, (count.get(x) || 0) + 1);",
      why: "数组下标必须是非负整数；元素可能是负数或很大的数，Map 才能安全地以任意整数为键。",
    },
    {
      title: "以为异或结果与顺序有关",
      badHtml: "<p>错误做法：先排序再异或，或者担心顺序不同答案会变。</p>",
      goodHtml: "<p>正确做法：直接一遍扫描，异或满足交换律与结合律。</p>",
      badCode: "nums.sort((a, b) => a - b); // 多此一举\nlet xor = 0;\nfor (const x of nums) xor ^= x;",
      goodCode: "let xor = 0;\nfor (const x of nums) xor ^= x;",
      why: "排序把时间从 O(n) 变成 O(n log n)，而异或本来就与顺序无关，排序不会改变结果。",
    },
  ],

  interview: [
    {
      question: "如果有两个数只出现一次，其余都出现两次，怎么找？",
      answer:
        "先全部异或得到 a^b，它非零；取最低位的 1 作为分组依据，把数组分成两组分别异或，就得到 a 与 b。分组保证 a、b 落在不同组，而成对的数总是同组。",
      followUp: "为什么用 lowest set bit 分组而不是随便一位？",
    },
    {
      question: "如果其余每个数都出现三次呢？",
      answer:
        "逐位统计 1 的个数并对 3 取模：每一位上出现三次的数贡献 3k 个 1，模 3 后只剩落单数的位。也可以排序后三三检查，或使用两个状态变量的位运算写法。",
      followUp: "两个状态变量 one/two 的转移式如何推导？",
    },
    {
      question: "异或还有哪些常见用途？",
      answer:
        "交换两个变量（a^=b; b^=a; a^=b）、简单校验与奇偶校验、找数组中缺失的数、以及在加密与哈希中的混合运算；它们都依赖自逆与交换律。",
      followUp: "用异或交换变量有什么溢出或陷阱？",
    },
  ],

  quiz: [
    {
      question: "成对的数在异或累积中会变成什么？",
      options: ["0", "它们本身的两倍", "1"],
      answerIndex: 0,
      explanation: "x ^ x = 0，两个相同的数互相抵消。",
    },
    {
      question: "累积变量应该从哪个值开始？",
      options: ["0", "数组第一个元素", "1"],
      answerIndex: 0,
      explanation: "0 是异或的单位元，0 ^ x = x。",
    },
    {
      question: "异或法的额外空间复杂度是？",
      options: ["O(1)", "O(n)", "O(log n)"],
      answerIndex: 0,
      explanation: "只用一个累积变量与循环下标。",
    },
    {
      question: "数组只有一个元素 [7] 时返回？",
      options: ["7", "0", "14"],
      answerIndex: 0,
      explanation: "0 ^ 7 = 7，直接返回该元素。",
    },
  ],

  relatedProblems: [
    { id: "lc0169", reason: "多数元素同样用“成对抵消”的投票思想，只是候选数与计数代替了异或。" },
    { id: "lc0287", reason: "寻找重复数可以利用数值的位信息与环结构，和本题一样强调不变量。" },
  ],
  relatedTopicIds: ["01-complexity"],
};

export default PROBLEM_DATA;
