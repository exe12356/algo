/* ==========================================================================
   hot100/data/lc0283.js — LeetCode 283：移动零（简单，双指针/数组）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;
const MAX_NUMBERS = 30;

/** 解析逗号分隔的整数；任何异常输入都返回温和中文错误，绝不抛出。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的整数，例如：0,1,0,3,12" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 1 个整数，例如：0,1,0,3,12" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多输入 ${MAX_NUMBERS} 个整数。` };
    }
    const parts = text.split(/[,，]/);
    const nums = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（例如连续的逗号或末尾逗号），请把每个整数写完整。" };
      }
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
      }
      const value = Number(token);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `整数 ${value} 超出 32 位整数范围，请换一个更小的数字。` };
      }
      nums.push(value);
    }
    if (nums.length === 0) {
      return { ok: false, error: "未解析到任何整数，请输入逗号分隔的整数。" };
    }
    if (nums.length > MAX_NUMBERS) {
      return { ok: false, error: `整数个数 ${nums.length} 超过动画上限 ${MAX_NUMBERS} 个，请精简后再输入。` };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的整数”书写。" };
  }
}

/** 构造 array 渲染器载荷：交换视角显示 slow/fast，覆盖视角显示 write/read。 */
function buildArrayVisual(nums, opts) {
  const options = opts || {};
  const mode = options.mode === "overwrite" ? "overwrite" : "swap";
  const n = nums.length;
  const slow = mode === "swap" ? Math.max(0, Math.min(n, options.slow || 0)) : 0;
  const fast = mode === "swap" ? Math.max(0, Math.min(n, options.fast || 0)) : 0;
  const write = mode === "overwrite" ? Math.max(0, Math.min(n, options.write || 0)) : 0;
  const read = mode === "overwrite" ? Math.max(0, Math.min(n, options.read || 0)) : 0;

  const items = nums.map((value, index) => {
    let state = "idle";
    if (mode === "swap") {
      if (index < slow) state = "done";
      else if (index < fast) state = "active";
      else if (index === fast) state = "swap";
    } else {
      if (index < write) state = "done";
      else if (index < read) state = "active";
      else if (index === read) state = "swap";
    }
    return { value: String(value), state, label: String(index) };
  });

  const pointers =
    mode === "swap"
      ? [
          { name: "slow", index: slow, color: "a" },
          { name: "fast", index: fast, color: "b" }
        ]
      : [
          { name: "write", index: write, color: "a" },
          { name: "read", index: read, color: "b" }
        ];

  const auxRows =
    mode === "swap"
      ? [{ title: "指针", items: [`s${slow}`, `f${fast}`, `n${n}`] }]
      : [{ title: "指针", items: [`w${write}`, `r${read}`, `n${n}`] }];

  return { type: "array", items, pointers, auxRows };
}

/** 主场景：快慢指针交换写法，逐帧展示三段区间。 */
function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let slow = 0;
  let swaps = 0;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：slow=0，fast 从下标 0 开始",
    description: `数组 [${nums.join(", ")}] 共 ${n} 个元素；slow=0 表示非零区 [0,0) 为空，fast=0 表示还没检查任何元素，零区 [0,0) 也为空。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "slow", value: "0", changed: true },
      { name: "fast", value: "0", changed: true },
      { name: "swaps", value: "0", changed: true }
    ],
    visual: buildArrayVisual(nums, { mode: "swap", slow: 0, fast: 0 }),
    invariant: "不变量：[0,slow) 是非零区，[slow,fast) 是零区，[fast,n) 未处理。",
    annotation: "两个区间初始都为空"
  });

  for (let fast = 0; fast < n; fast += 1) {
    if (steps.length >= MAX_STEPS) break;
    const value = nums[fast];
    const checkFrame = {
      title: `检查 fast=${fast}：nums[${fast}]=${value}`,
      description: `fast=${fast} 读到 nums[${fast}]=${value}；此时 slow=${slow}，非零区是 [0,${slow})，零区是 [${slow},${fast})。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "slow", value: String(slow), changed: false },
        { name: "fast", value: String(fast), changed: true },
        { name: "nums[fast]", value: String(value), changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "swap", slow, fast }),
      invariant: `不变量：下标小于 ${slow} 的位置全为非零，[${slow},${fast}) 内全为 0。`,
      annotation: `正在看下标 ${fast}`
    };
    if (firstCheck) {
      firstCheck = false;
      checkFrame.quizPrompt =
        value === 0
          ? {
              question: "fast=0 读到 nums[0]=0，下一步 slow 应该怎么动？",
              options: ["slow 保持不动，fast 前进", "slow 加 1", "把 nums[0] 与 nums[1] 交换"],
              answerIndex: 0,
              explanation: "读到 0 时它已经在零区里，slow 不需要移动，只让 fast 继续扫描。"
            }
          : {
              question: `fast=0 读到非零的 nums[0]=${value}，下一步应该？`,
              options: ["交换 nums[slow] 与 nums[fast]，再让 slow 加 1", "直接跳过，只让 fast 前进", "把 0 写到数组末尾"],
              answerIndex: 0,
              explanation: "读到非零数就要把它换到 slow 位置，保证 [0,slow) 始终是非零区。"
            };
    }
    push(checkFrame);

    if (value === 0) {
      push({
        title: `nums[${fast}]=0：零区扩张到 [${slow},${fast + 1})`,
        description: `下标 ${fast} 的值是 0，slow 保持 ${slow}；零区从 [${slow},${fast}) 变成 [${slow},${fast + 1})，长度从 ${fast - slow} 增加到 ${fast + 1 - slow}。`,
        codeLines: { py: [3], js: [3] },
        variables: [
          { name: "slow", value: String(slow), changed: false },
          { name: "fast", value: String(fast + 1), changed: true },
          { name: "零区长度", value: String(fast + 1 - slow), changed: true }
        ],
        visual: buildArrayVisual(nums, { mode: "swap", slow, fast: fast + 1 }),
        invariant: `[${slow},${fast + 1}) 全是 0，slow 保持 ${slow}。`,
        why: "0 本来就是零区成员，不需要搬运。"
      });
      continue;
    }

    const oldSlowValue = nums[slow];
    nums[slow] = nums[fast];
    nums[fast] = oldSlowValue;
    swaps += 1;
    push({
      title: `交换 nums[${slow}]=${oldSlowValue} 与 nums[${fast}]=${value}`,
      description: `下标 ${fast} 的值 ${value} 不是 0，把它与 nums[${slow}]=${oldSlowValue} 交换；交换后数组为 [${nums.join(", ")}]，下标 ${slow} 变成 ${value}。`,
      codeLines: { py: [5], js: [5, 6, 7] },
      variables: [
        { name: "slow", value: String(slow), changed: false },
        { name: "fast", value: String(fast), changed: false },
        { name: "swaps", value: String(swaps), changed: true },
        { name: "nums", value: `[${nums.join(", ")}]`, changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "swap", slow, fast }),
      invariant: `交换保证 [0,${slow + 1}) 是非零区且顺序不变。`,
      why: `nums[${slow}] 原来的 ${oldSlowValue} 是 0（或 slow 与 fast 重合），换走它不会丢失非零数。`,
      figureLink: "fig-swap#hs-inv-swap"
    });

    slow += 1;
    push({
      title: `slow 前进到 ${slow}：非零区变为 [0,${slow})`,
      description: `非零区从 [0,${slow - 1}) 扩张为 [0,${slow})，新加入的下标 ${slow - 1} 的值是 ${nums[slow - 1]}；零区变为 [${slow},${fast + 1})。`,
      codeLines: { py: [6], js: [8] },
      variables: [
        { name: "slow", value: String(slow), changed: true },
        { name: "fast", value: String(fast), changed: false },
        { name: "非零区长度", value: String(slow), changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "swap", slow, fast: fast + 1 }),
      invariant: `[0,${slow}) 非零且保持原顺序，[${slow},${fast + 1}) 全为 0。`,
      annotation: `非零区右端到达 ${slow}`
    });
  }

  push({
    title: `结束：slow=${slow}，前 ${slow} 个非零，后 ${n - slow} 个为 0`,
    description: `fast 已经走完 ${n} 个下标；最终数组 [${nums.join(", ")}]，[0,${slow}) 是原顺序的非零数，[${slow},${n}) 全是 0，共交换 ${swaps} 次。`,
    codeLines: { py: [7], js: [11] },
    variables: [
      { name: "slow", value: String(slow), changed: false },
      { name: "fast", value: String(n), changed: false },
      { name: "swaps", value: String(swaps), changed: false },
      { name: "结果", value: `[${nums.join(", ")}]`, changed: true }
    ],
    visual: buildArrayVisual(nums, { mode: "swap", slow, fast: n }),
    invariant: `验证：[0,${slow}) 全非零，[${slow},${n}) 全为 0。`,
    annotation: "结束时两段区间刚好覆盖整个数组"
  });

  return steps;
}

/** 对照场景：覆盖写法，先把非零数写到前面，再把 [write,n) 补零。 */
function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  let write = 0;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：write=0，read 从下标 0 开始",
    description: `数组 [${nums.join(", ")}] 共 ${n} 个元素；write=0 表示最终非零前缀 [0,0) 为空，read=0 表示还没有读取任何元素。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "write", value: "0", changed: true },
      { name: "read", value: "0", changed: true }
    ],
    visual: buildArrayVisual(nums, { mode: "overwrite", write: 0, read: 0 }),
    invariant: "不变量：write <= read，[0,write) 是已写好的非零前缀。",
    annotation: "覆盖写法不维护中间段为零"
  });

  for (let read = 0; read < n; read += 1) {
    if (steps.length >= MAX_STEPS) break;
    const value = nums[read];
    const checkFrame = {
      title: `读取 read=${read}：nums[${read}]=${value}`,
      description: `read=${read} 读到 nums[${read}]=${value}；此时 write=${write}，已写前缀是 [0,${write})，待覆盖区是 [${write},${read})。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "write", value: String(write), changed: false },
        { name: "read", value: String(read), changed: true },
        { name: "nums[read]", value: String(value), changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "overwrite", write, read }),
      invariant: `不变量：write=${write} <= read=${read}，写操作不会碰到未读元素。`,
      annotation: `正在读下标 ${read}`
    };
    if (firstCheck) {
      firstCheck = false;
      checkFrame.quizPrompt =
        value === 0
          ? {
              question: "read=0 读到 nums[0]=0，write 会变化吗？",
              options: ["不变，仍然是 0", "加 1", "减 1"],
              answerIndex: 0,
              explanation: "读到 0 时直接跳过，write 只在写入非零数后前进。"
            }
          : {
              question: `read=0 读到非零数 ${value}，应该写到哪里？`,
              options: ["写到 nums[write]，也就是 nums[0]", "写到数组末尾", "跳过不写"],
              answerIndex: 0,
              explanation: "非零数要写到当前 write 位置，写完后 write 才加 1。"
            };
    }
    push(checkFrame);

    if (value === 0) continue;

    nums[write] = nums[read];
    write += 1;
    push({
      title: `写入：nums[${write - 1}] = ${value}，write 变为 ${write}`,
      description: `把读到的非零数 ${value} 写到下标 ${write - 1}；数组变为 [${nums.join(", ")}]，已写前缀扩张为 [0,${write})，read 仍是 ${read}。`,
      codeLines: { py: [5, 6], js: [5, 6] },
      variables: [
        { name: "write", value: String(write), changed: true },
        { name: "read", value: String(read), changed: false },
        { name: "nums", value: `[${nums.join(", ")}]`, changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "overwrite", write, read }),
      invariant: `[0,${write}) 已按原顺序保存了 ${write} 个非零数。`,
      why: `write=${write - 1} 小于等于 read=${read}，写入位置一定在已读区间内，不会覆盖后面的元素。`
    });
  }

  for (let i = write; i < n; i += 1) {
    if (steps.length >= MAX_STEPS) break;
    nums[i] = 0;
    push({
      title: `补零：nums[${i}] = 0`,
      description: `第一遍扫描结束，write=${write}；从下标 ${i} 开始补零，写入后数组为 [${nums.join(", ")}]，剩余待补位置是 ${i + 1} 到 ${n - 1}。`,
      codeLines: { py: [7, 8], js: [9, 10] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "write", value: String(write), changed: false },
        { name: "nums", value: `[${nums.join(", ")}]`, changed: true }
      ],
      visual: buildArrayVisual(nums, { mode: "overwrite", write, read: n }),
      invariant: `[0,${write}) 是非零前缀，[${write},${i + 1}) 已补 0。`,
      annotation: "第二遍只负责补零"
    });
  }

  push({
    title: `结束：write=${write}，数组为 [${nums.join(", ")}]`,
    description: `read 走完 ${n} 个下标，补零循环也结束；最终 [0,${write}) 是原顺序的非零数，[${write},${n}) 全是 0，数组为 [${nums.join(", ")}]。`,
    codeLines: { py: [9], js: [12] },
    variables: [
      { name: "write", value: String(write), changed: false },
      { name: "read", value: String(n), changed: false },
      { name: "结果", value: `[${nums.join(", ")}]`, changed: true }
    ],
    visual: buildArrayVisual(nums, { mode: "overwrite", write, read: n }),
    invariant: `验证：[0,${write}) 非零，[${write},${n}) 全为 0。`,
    annotation: "两遍扫描完成"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0283",
  number: 283,
  order: 4,
  title: "移动零",
  difficulty: "简单",
  categoryId: "two-pointers",
  estimatedTime: "20~35 分钟",
  signals: ["原地调整", "保持相对顺序", "非零前移", "覆盖写法"],
  tags: ["数组", "双指针", "原地修改"],
  relatedTopicIds: ["02-array-two-pointers"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0283",
  hrefHot: "problem.html?id=lc0283",
  dataFile: "hot100/data/lc0283.js",
  oneLiner: "用快慢指针把非零元素按原顺序挤到前面，再把剩下的位置补零，全程原地完成。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个整数数组 nums，请把所有的 0 都移动到数组末尾，同时保持所有非零元素的相对顺序不变；必须直接在原数组上修改，不能返回一个新数组。</p><p>例如 nums = [0,1,0,3,12]，处理后应变成 [1,3,12,0,0]：三个非零数 1、3、12 的先后顺序与原数组一致，三个 0 全部集中在末尾。</p><p>注意“原地”意味着额外空间要尽量少，“保持相对顺序”意味着不能只把非零数扔到前面就完事，必须按它们第一次出现的顺序排列。</p>",
    examples: [
      {
        input: "nums = [0,1,0,3,12]",
        output: "[1,3,12,0,0]",
        explanation:
          "输入：[0,1,0,3,12]，输出：[1,3,12,0,0]。下标 1 的 1 被换到下标 0，下标 3 的 3 被换到下标 1，下标 4 的 12 被换到下标 2；三个 0 最终落在下标 3 和 4。非零数之间的顺序仍是 1、3、12。"
      },
      {
        input: "nums = [0,0,1]",
        output: "[1,0,0]",
        explanation:
          "输入：[0,0,1]，输出：[1,0,0]。下标 2 的 1 被搬到下标 0，原来的两个 0 依次后移；非零区只有 [1] 一个元素，零区是下标 1 到 2。"
      }
    ],
    constraints: [
      "1 <= nums.length <= 10^4：数组至少 1 个元素、最多 1 万个；若用“每遇到一个 0 就整体后移”的写法，最大规模下会达到 10^8 级别操作，所以必须用 O(n) 的双指针一次扫描。",
      "-2^31 <= nums[i] <= 2^31 - 1：元素是 32 位整数，可能为负；负数也是“非零”，所以判断必须写成 nums[i] !== 0，不能写成 nums[i] > 0。",
      "必须原地修改：不能新建等长数组再返回；额外空间应为 O(1)，只允许 slow、fast、write、read 这样的指针变量。",
      "非零元素的相对顺序不能改变：交换或覆盖时都要保证先出现的非零数先被放到前面。",
      "零元素必须全部集中在末尾：处理完后 [0, slow) 全为非零，[slow, n) 全为 0。"
    ],
    terms: [
      "快指针 fast：从左到右扫描整个数组的下标。",
      "慢指针 slow：指向下一个非零元素应当放置的位置。",
      "原地：直接修改 nums，不额外拷贝整个数组。",
      "相对顺序：非零元素之间原来的先后关系保持不变。",
      "覆盖写法：先把非零数写到前面，再把剩余位置统一补 0。"
    ]
  },

  hints: [
    "识别题型：题目同时出现“原地修改”“保持相对顺序”“把某类元素集中到一端”三个信号，典型做法是快慢指针（也叫读写指针）：一个指针扫描，另一个指针记录已经整理好的区域边界。",
    "找不变量：维护 [0, slow) 全是已归位的非零元素且顺序不变，[slow, fast) 全是 0，[fast, n) 还没检查；fast 每走一步，要么零区扩张 1，要么把非零数换到 slow 处让非零区扩张 1。",
    "选数据结构：数组本身支持下标读写，不需要额外容器；交换写法用 nums[slow] 与 nums[fast] 互换，覆盖写法先把非零数写到 write 位置，最后把 [write, n) 统一置 0。"
  ],

  analogyHtml:
    "<p>生活类比：把一列混着空盒子和商品的传送带整理成“商品在前、空盒子在后”。管理员左手（slow）按住“下一个商品该放的位置”，右手（fast）逐个检查盒子：右手拿到商品，就和左手位置互换；左手遇到空盒子就跳过。整条传送带只走一遍，商品之间的先后顺序不会被弄乱。</p><p>另一种做法是抄写员（覆盖写法）：先把商品依次抄到货架开头，抄完后把剩下的格子全部写上“空”。两种做法都能得到同样的货架，但中间过程的货架状态并不一样。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：逐个 0 整体后移</div><div class=\"compare-body\"><ul><li>每遇到一个 0，就把后面的所有元素左移一格，再把这个 0 放到末尾，最坏时间复杂度 O(n²)。</li><li>更常见的是新建一个数组：先放非零数再补 0，时间 O(n) 但额外空间 O(n)，不满足原地要求。</li></ul><div class=\"compare-highlight\">冗余来源：同一个非零数可能被反复搬移，或者为了一个 0 复制整段后缀。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：快慢指针原地整理</div><div class=\"compare-body\"><ul><li>fast 扫描一次，slow 记录非零区右端；遇到非零就交换，数组只在 O(1) 额外空间内变化。</li><li>覆盖写法先写非零前缀再补零，同样两遍线性扫描，写操作次数更少。</li></ul><div class=\"compare-highlight\">优化依据：每个元素最多被检查一次、最多被搬运一次，时间 O(n)、空间 O(1)。</div></div></div>",

  insightHtml:
    "<p>状态定义：slow 是“下一个非零数该放的位置”，fast 是“当前扫描位置”；三段区间 [0,slow)、[slow,fast)、[fast,n) 分别是非零区、零区、未看区。</p><p>转移：fast 每步看 nums[fast]；等于 0 就只让 fast 前进，不等于 0 就交换 nums[slow] 与 nums[fast]，再让 slow 前进。</p><p>为什么正确：交换不会丢失元素，只是把 0 挪到后面、把非零数按出现顺序挪到前面；fast 走完时所有元素都被检查过，零区恰好是 [slow,n)。</p><p>另一种写法：write 记录写入位置，read 扫描；非零就执行 nums[write]=nums[read] 并 write++，最后把 [write,n) 置 0。公式：最终数组 = 原数组的非零子序列 + (n - 非零个数) 个 0。</p>",

  proofHtml:
    "<p>初始化：slow=0、fast=0 时，[0,0) 与 [0,0) 都是空区间，不变量成立。</p><p>保持：若 nums[fast]=0，它加入零区，slow 不动，[slow,fast) 仍全为 0；若 nums[fast]≠0，把 nums[slow] 与它交换，slow 加 1，原来在 slow 的 0（或与 fast 重合的元素）被换到 fast，零区长度不变，非零区新增一个保持原顺序的非零数。</p><p>终止：fast=n 时 [fast,n) 为空，整个数组被分成 [0,slow) 非零与 [slow,n) 全 0；由于每次交换都按 fast 递增的顺序放入非零数，相对顺序与原来一致。</p>",

  walkthroughHtml:
    "<ol><li>初始：nums=[0,1,0,3,12]，slow=0，fast=0，非零区与零区都是空区间。</li><li>fast=0：nums[0]=0，跳过，零区变成 [0,1)，slow 仍为 0。</li><li>fast=1：nums[1]=1 非零，交换 nums[0]=0 与 nums[1]=1，数组变成 [1,0,0,3,12]，slow 前进到 1。</li><li>fast=2：nums[2]=0，跳过，零区变成 [1,3)，长度为 2。</li><li>fast=3：nums[3]=3 非零，交换 nums[1]=0 与 nums[3]=3，数组变成 [1,3,0,0,12]，slow 前进到 2。</li><li>fast=4：nums[4]=12 非零，交换 nums[2]=0 与 nums[4]=12，数组变成 [1,3,12,0,0]，slow 前进到 3。</li><li>结束：fast=5=n，[0,3) 是 [1,3,12]，[3,5) 是两个 0，共交换 3 次。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "fast 指针从左到右只走 n 步，每个元素最多被检查一次、最多被交换一次；覆盖写法读一遍、写完再补一遍零，仍是 2n 级别的线性操作。",
    prerequisites: ["数组支持下标随机访问", "能原地读写 nums"],
    signals: ["原地修改", "保持相对顺序", "非零前移", "快慢指针"]
  },

  figures: [
    {
      id: "fig-swap",
      title: "交换写法：快慢指针三段分区",
      instruction:
        "点击热点查看 slow、fast 与三段区间的含义；切换视角、拖动 fast 手柄或拉动对比滑杆，观察一次交换前后的数组。",
      caption: "slow 左边全是非零数，slow 与 fast 之间全是 0，fast 右边还没检查。",
      svgModes: [
        {
          id: "mode-swap-snapshot",
          label: "快照：slow=1，fast=3",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="交换写法快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">交换写法快照：nums = [1, 0, 0, 3, 12]，slow = 1，fast = 3</text>
  <g data-hotspot="hs-slow" tabindex="0">
    <polygon points="266,132 278,132 272,144" fill="var(--algo-ptr-a)"/>
    <text x="272" y="122" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">slow = 1</text>
  </g>
  <g data-hotspot="hs-fast" tabindex="0">
    <polygon points="482,132 494,132 488,144" fill="var(--algo-ptr-b)"/>
    <text x="488" y="122" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">fast = 3</text>
  </g>
  <g>
    <rect x="118" y="146" width="92" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="164" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-cell-slow" tabindex="0">
    <rect x="226" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="272" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">0</text>
  </g>
  <g>
    <rect x="334" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">0</text>
  </g>
  <g>
    <rect x="442" y="146" width="92" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="488" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">3</text>
  </g>
  <g>
    <rect x="550" y="146" width="92" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="596" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">12</text>
  </g>
  <g fill="var(--text-muted)" font-size="11" text-anchor="middle">
    <text x="164" y="228">下标 0</text>
    <text x="272" y="228">下标 1</text>
    <text x="380" y="228">下标 2</text>
    <text x="488" y="228">下标 3</text>
    <text x="596" y="228">下标 4</text>
  </g>
  <g data-hotspot="hs-nonzero-zone" data-legend-group="nonzero" tabindex="0">
    <rect x="114" y="246" width="100" height="12" rx="4" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="164" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[0,slow) 非零</text>
  </g>
  <g data-hotspot="hs-zero-zone" data-legend-group="zeros" tabindex="0">
    <rect x="222" y="246" width="208" height="12" rx="4" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="326" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[slow,fast) 全为 0</text>
  </g>
  <g data-hotspot="hs-unseen-zone" tabindex="0">
    <rect x="438" y="246" width="208" height="12" rx="4" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="542" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[fast,n) 未检查</text>
  </g>
  <circle data-draggable="fast-handle" cx="488" cy="100" r="7" fill="var(--algo-ptr-b)"/>
  <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-primary)">fast 遇到非零 3：交换 nums[1] 与 nums[3] 后得到 [1, 3, 0, 0, 12]</text>
</svg>`,
          hotspots: [
            {
              id: "hs-slow",
              title: "slow 指针",
              detail:
                "slow=1 指向下标 1，它是“下一个非零数应该放的位置”。此刻 [0,1) 里只有 nums[0]=1 一个非零数，所以 slow 正好停在 1，等待 fast 找到下一个非零数。"
            },
            {
              id: "hs-fast",
              title: "fast 指针",
              detail:
                "fast=3 指向下标 3，值为 nums[3]=3。fast 负责扫描全部 5 个下标；它左边的 [1,3) 是两个 0，正好等于零区 [slow,fast)，说明零区长度是 fast-slow=2，右段还剩 2 个元素没有检查。"
            },
            {
              id: "hs-cell-slow",
              title: "slow 指向的格子",
              detail:
                "下标 1 当前是 0，这也是 slow 指向它的原因：一旦 fast 遇到非零数 3，就把 nums[1]=0 与 nums[3]=3 交换，让下标 1 变成非零，slow 再前进到 2，零区缩短为 [2,3)。"
            },
            {
              id: "hs-nonzero-zone",
              title: "非零区 [0,slow)",
              detail:
                "[0,slow)=[0,1) 是已归位的非零区，里面只有 nums[0]=1，相对顺序与原数组一致；这个区间的长度恒等于 slow，最终 slow 会等于非零元素的总数 3。"
            },
            {
              id: "hs-zero-zone",
              title: "零区 [slow,fast)",
              detail:
                "[slow,fast)=[1,3) 是零区，两个元素 nums[1]=0、nums[2]=0 都为 0；它的长度是 fast-slow=2，fast 每跳过一个 0，这个长度就增加 1，slow 交换成功后它又减少 1。这段里的每个元素都会被 fast 依次越过，交换时只把最左端的 0 换出去。"
            },
            {
              id: "hs-unseen-zone",
              title: "未看区 [fast,n)",
              detail:
                "[fast,n)=[3,5) 是还没检查的区域，包含 nums[3]=3 与 nums[4]=12；fast 会依次读到它们，其中 3 会先与 slow 位置交换，12 随后也会被换到前面，右段长度从 2 逐步减到 0。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "交换前",
              afterLabel: "交换后",
              sliderLabel: "拖动滑杆对比 nums[1] 与 nums[3] 交换前后的数组",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">交换前：[1, 0, 0, 3, 12]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">slow=1 指向 0，fast=3 指向 3</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">交换后：[1, 3, 0, 0, 12]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">slow 前进到 2，零区变成 [2,3)</text></svg>"
            }
          ]
        },
        {
          id: "mode-invariant",
          label: "不变量：三段区间",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="区间不变量">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">不变量：三段区间恰好覆盖整个数组</text>
  <g data-hotspot="hs-inv-formula" tabindex="0">
    <rect x="80" y="66" width="600" height="52" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="98" text-anchor="middle" font-size="13" fill="var(--text-primary)">[0, slow) 非零 · [slow, fast) 零 · [fast, n) 未看</text>
  </g>
  <g data-hotspot="hs-inv-left" tabindex="0">
    <rect x="80" y="160" width="120" height="48" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="140" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">[0,1)</text>
  </g>
  <g data-hotspot="hs-inv-mid" tabindex="0">
    <rect x="200" y="160" width="240" height="48" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="320" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">[1,3) 零区</text>
  </g>
  <g data-hotspot="hs-inv-right" tabindex="0">
    <rect x="440" y="160" width="240" height="48" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="560" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">[3,5) 未看</text>
  </g>
  <g data-hotspot="hs-inv-swap" tabindex="0">
    <rect x="80" y="244" width="600" height="72" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="380" y="274" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换前：[1, 0, 0, 3, 12]（slow=1，fast=3）</text>
    <text x="380" y="300" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换后：[1, 3, 0, 0, 12]，slow 前进到 2</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-inv-formula",
              title: "不变量公式",
              detail:
                "不变量公式：[0,slow) 非零、[slow,fast) 为零、[fast,n) 未看。三段首尾相接覆盖整个数组，slow=1、fast=3、n=5 时长度分别是 1、2、2，加起来正好 5，没有重叠也没有遗漏。"
            },
            {
              id: "hs-inv-left",
              title: "左段：非零区",
              detail:
                "左段 [0,slow)=[0,1) 是绿色非零区，元素 1 保持原顺序；slow 只会增加，所以这段一旦写成就不会再被改坏，最终它会包含全部 3 个非零数。"
            },
            {
              id: "hs-inv-mid",
              title: "中段：零区",
              detail:
                "中段 [slow,fast)=[1,3) 是黄色零区，两个元素都是 0；交换时把 nums[slow] 的 0 换到 fast，再把 slow 加 1，中段长度就从 2 减少到 1。黄色区域里的元素全部等于 0，所以 slow 指向的位置一定可以安全地与 fast 交换。"
            },
            {
              id: "hs-inv-right",
              title: "右段：未看区",
              detail:
                "右段 [fast,n)=[3,5) 是灰色未看区，下标 3 的值 3 与下标 4 的值 12 还没被处理；fast 每前进一步，右段缩短 1，中段或左段相应变长。当 fast 走到 5 时右段为空，扫描结束。"
            },
            {
              id: "hs-inv-swap",
              title: "一次交换",
              detail:
                "一次交换的例子：slow=1、fast=3 时，nums[1]=0 与 nums[3]=3 互换，数组从 [1,0,0,3,12] 变成 [1,3,0,0,12]；随后 slow 加 1 变为 2，零区从 [1,3) 缩短为 [2,3)，非零区则从 [0,1) 扩张为 [0,2)，交换前后元素总数不变。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "交换前",
        afterLabel: "交换后",
        sliderLabel: "拖动滑杆对比一次交换前后的数组",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1, 0, 0, 3, 12]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"交换后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1, 3, 0, 0, 12]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "drag-token", "jump-to-frame"],
      draggables: [
        { id: "fast-handle", axis: "x", min: 164, max: 596, valueLabel: "fast 指针的水平位置" }
      ],
      legend: [
        { name: "nonzero", label: "非零区" },
        { name: "zeros", label: "零区" }
      ],
      frameLinks: {
        "hs-inv-swap": { sceneId: "scene-trace-swap", frame: 5 }
      }
    },
    {
      id: "fig-overwrite",
      title: "覆盖写法：写入前缀与统一补零",
      instruction:
        "点击数组格与区间热点，对比 [0,write)、[write,read)、[read,n) 三段的不同含义，并拖动滑杆查看覆盖加补零的最终结果。",
      caption: "覆盖写法不维护中间段为 0，只保证 [0,write) 是正确的非零前缀。",
      svgModes: [
        {
          id: "mode-overwrite-snapshot",
          label: "快照：write=1，read=3",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="覆盖写法快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">覆盖写法快照：nums = [1, 1, 0, 3, 12]，write = 1，read = 3</text>
  <g data-hotspot="hs-write" tabindex="0">
    <polygon points="266,132 278,132 272,144" fill="var(--algo-ptr-a)"/>
    <text x="272" y="122" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">write = 1</text>
  </g>
  <g data-hotspot="hs-read" tabindex="0">
    <polygon points="482,132 494,132 488,144" fill="var(--algo-ptr-b)"/>
    <text x="488" y="122" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">read = 3</text>
  </g>
  <g>
    <rect x="118" y="146" width="92" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="164" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">1</text>
  </g>
  <g>
    <rect x="226" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="272" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-cell-stale" tabindex="0">
    <rect x="334" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">0</text>
  </g>
  <g>
    <rect x="442" y="146" width="92" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="488" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">3</text>
  </g>
  <g>
    <rect x="550" y="146" width="92" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="596" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">12</text>
  </g>
  <g fill="var(--text-muted)" font-size="11" text-anchor="middle">
    <text x="164" y="228">下标 0</text>
    <text x="272" y="228">下标 1</text>
    <text x="380" y="228">下标 2</text>
    <text x="488" y="228">下标 3</text>
    <text x="596" y="228">下标 4</text>
  </g>
  <g data-hotspot="hs-written" data-legend-group="written" tabindex="0">
    <rect x="114" y="246" width="100" height="12" rx="4" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="164" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[0,write) 已写好</text>
  </g>
  <g data-hotspot="hs-pending" data-legend-group="pending" tabindex="0">
    <rect x="222" y="246" width="208" height="12" rx="4" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="326" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[write,read) 待覆盖，不是零区</text>
  </g>
  <g data-hotspot="hs-unread" tabindex="0">
    <rect x="438" y="246" width="208" height="12" rx="4" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="542" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[read,n) 未读</text>
  </g>
  <text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-primary)">中间段保存的是旧值 1 和 0，覆盖写法只保证前缀正确</text>
</svg>`,
          hotspots: [
            {
              id: "hs-write",
              title: "write 指针",
              detail:
                "write=1 是下一个非零数要写入的位置；[0,1) 已经写好 nums[0]=1。覆盖写法只往前写，不关心 [write,read) 里原来的值是什么，也不要求它们是 0。"
            },
            {
              id: "hs-read",
              title: "read 指针",
              detail:
                "read=3 正在读 nums[3]=3，它非零，所以下一步会执行 nums[write]=3，也就是把 3 写到下标 1，然后 write 变成 2，待覆盖区缩短为 [2,3)。读指针只向右移动，永远不会回头，因此每个元素最多被读取一次。"
            },
            {
              id: "hs-written",
              title: "已写前缀 [0,write)",
              detail:
                "[0,write)=[0,1) 是最终前缀的一部分，里面只有 1；这段的值与最终数组 [1,3,12,0,0] 的前 1 位完全一致，之后 read 再往后扫也不会改动它。"
            },
            {
              id: "hs-pending",
              title: "待覆盖区 [write,read)",
              detail:
                "[write,read)=[1,3) 不是零区！它保存的是旧值 1 和 0，只是等待被覆盖；覆盖写法的这个细节最容易让人误以为中间段一定是 0。"
            },
            {
              id: "hs-unread",
              title: "未读区 [read,n)",
              detail:
                "[read,n)=[3,5) 还没读过，nums[3]=3、nums[4]=12；只要 write<=read，写操作就不会覆盖到这些未读元素，这也是覆盖写法能保持相对顺序的关键。如果 write 超过 read，就会把还没读的数覆盖掉，所以循环里必须保证 write 不大于 read。"
            },
            {
              id: "hs-cell-stale",
              title: "下标 2 的旧值",
              detail:
                "下标 2 现在是 0，但它只是旧值；read=3 时 write=1，下标 1 和 2 都属于待覆盖区，等后面读到 12 时它会被写成 12，所以中间段不是零区。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "覆盖前",
              afterLabel: "补零后",
              sliderLabel: "拖动滑杆对比原始数组与最终数组",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"覆盖前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">原始：[0, 1, 0, 3, 12]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">write=0，read=0</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"补零后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">最终：[1, 3, 12, 0, 0]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">write=3，后两位补 0</text></svg>"
            }
          ]
        },
        {
          id: "mode-final",
          label: "最终结果与补零",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="覆盖写法最终结果">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">最终结果：nums = [1, 3, 12, 0, 0]，write = 3</text>
  <g data-hotspot="hs-write-end" tabindex="0">
    <polygon points="482,132 494,132 488,144" fill="var(--algo-ptr-a)"/>
    <text x="488" y="122" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">write = 3</text>
  </g>
  <g>
    <rect x="118" y="146" width="92" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="164" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">1</text>
  </g>
  <g>
    <rect x="226" y="146" width="92" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="272" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">3</text>
  </g>
  <g>
    <rect x="334" y="146" width="92" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">12</text>
  </g>
  <g data-hotspot="hs-final-zero" tabindex="0">
    <rect x="442" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="488" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">0</text>
    <rect x="550" y="146" width="92" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="596" y="186" text-anchor="middle" font-size="22" fill="var(--text-primary)">0</text>
  </g>
  <g data-hotspot="hs-final-nonzero" tabindex="0">
    <rect x="114" y="246" width="316" height="12" rx="4" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="272" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[0,write) 非零前缀</text>
  </g>
  <g data-hotspot="hs-fill" tabindex="0">
    <rect x="438" y="246" width="208" height="12" rx="4" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="542" y="278" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[write,n) 统一补 0</text>
  </g>
  <g data-hotspot="hs-cost" tabindex="0">
    <rect x="80" y="296" width="600" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="318" text-anchor="middle" font-size="12" fill="var(--text-primary)">成本：写非零 3 次 + 补零 2 次 = 5 次赋值；交换写法本例交换 3 次</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-write-end",
              title: "结束时 write=3",
              detail:
                "结束时 write=3，正好等于非零元素的个数；三个非零数 1、3、12 依次占据下标 0、1、2，顺序与它们在原数组中出现的一致。补零循环从这里开始，因此 write 同时是零区的起点。"
            },
            {
              id: "hs-fill",
              title: "补零区间 [write,n)",
              detail:
                "补零循环从 write=3 走到 n-1=4，把 nums[3] 和 nums[4] 都设为 0，于是 [3,5) 变成两个 0，数组最终为 [1,3,12,0,0]，这一步共写入 2 次。补零循环的次数等于数组中 0 的个数，本例是 2 次，全部落在末尾。"
            },
            {
              id: "hs-final-nonzero",
              title: "非零前缀 [0,write)",
              detail:
                "[0,write)=[0,3) 是最终非零前缀 [1,3,12]；它由第一遍扫描直接写入，没有交换，所以每个非零数只写一次，顺序与原数组一致。"
            },
            {
              id: "hs-final-zero",
              title: "末尾两个 0",
              detail:
                "[write,n)=[3,5) 在补零后全为 0；如果忘记这一步，数组会保留旧值，例如 [1,3,12,3,12]，末尾就错了，所以补零循环不能省。末尾的 0 不需要保持任何顺序，它们本来就是同一类元素。"
            },
            {
              id: "hs-cost",
              title: "赋值次数对比",
              detail:
                "成本对比：交换写法本例交换 3 次；覆盖写法写非零 3 次、补零 2 次，共 5 次赋值。两种都是 O(n) 时间、O(1) 额外空间，差异只在写操作的常数。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "覆盖前",
        afterLabel: "补零后",
        sliderLabel: "拖动滑杆对比原始数组与最终数组",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"覆盖前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[0, 1, 0, 3, 12]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"补零后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1, 3, 12, 0, 0]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"],
      legend: [
        { name: "written", label: "已写前缀" },
        { name: "pending", label: "待覆盖区" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-swap",
      title: "快慢指针交换：非零前移，零后置",
      kind: "trace",
      visualizerType: "array",
      summary:
        "本场景用快慢指针演示交换写法：fast 从左到右扫描，遇到非零数就与 slow 位置互换，slow 只在交换后前进。每一帧都显示 [0,slow) 非零区、[slow,fast) 零区与 [fast,n) 未看区，并同步高亮 Python 与 JS 代码。与对照场景的覆盖写法不同，交换写法直接在现场完成搬运，不需要最后补零。",
      presets: [
        {
          label: "常规：0,1,0,3,12",
          value: "0,1,0,3,12",
          explanation: "三个非零数 1、3、12 依次被换到前面，slow 最终为 3，数组变成 [1,3,12,0,0]。"
        },
        {
          label: "边界：7 个 0",
          value: "0,0,0,0,0,0,0",
          explanation: "7 个元素全是 0，slow 一直停在 0，fast 走完后数组不变，零区长度为 7。"
        },
        {
          label: "反直觉：没有 0",
          value: "1,2,3,4,5",
          explanation: "没有 0 时每一步都在自己位置上交换，slow 与 fast 同步前进，数组保持不变。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：0,1,0,3,12",
        placeholder: "例如: 0,1,0,3,12",
        example: "0,1,0,3,12",
        limits: "1~30 个 32 位整数；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def move_zeroes_swap(nums):
    slow = 0
    for fast in range(len(nums)):
        if nums[fast] != 0:
            nums[slow], nums[fast] = nums[fast], nums[slow]
            slow += 1
    return nums`,
        js: `function moveZeroesSwap(nums) {
  let slow = 0;
  for (let fast = 0; fast < nums.length; fast += 1) {
    if (nums[fast] !== 0) {
      const tmp = nums[slow];
      nums[slow] = nums[fast];
      nums[fast] = tmp;
      slow += 1;
    }
  }
  return nums;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：原地修改 nums 并返回它。",
          "2": "slow 指向下一个非零元素应放的位置。",
          "3": "fast 从下标 0 扫描到 n-1。",
          "4": "只有非零元素才需要搬运。",
          "5": "交换后 nums[slow] 变成非零，nums[fast] 接住原来的值。",
          "6": "非零区右端扩张一格。",
          "7": "返回同一个数组引用。"
        },
        js: {
          "1": "函数定义：原地修改 nums 并返回它。",
          "2": "slow 指向下一个非零元素应放的位置。",
          "3": "fast 从下标 0 扫描到 n-1。",
          "4": "只有非零元素才需要搬运。",
          "5": "先暂存 nums[slow]，避免覆盖丢失。",
          "6": "把非零数写到 slow 位置。",
          "7": "把暂存的旧值放回 fast 位置。",
          "8": "非零区右端扩张一格。",
          "11": "返回同一个数组引用。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：[0,slow) 全为非零且保持原相对顺序，[slow,fast) 全为 0，[fast,n) 未处理。",
      quizPromptCount: 1,
      ariaLabel: "交换写法动画舞台：fast 扫描数组，slow 维护非零区，逐帧显示三段区间与交换过程。"
    },
    {
      id: "scene-contrast-overwrite",
      title: "覆盖写法：非零前移后统一补零",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景演示覆盖写法：第一遍用 read 扫描、write 记录写入位置，把非零数按原顺序写到前面；第二遍把 [write,n) 全部置 0。它不维护中间段为零，只保证 [0,write) 是最终非零前缀，因此与交换写法的中间状态不同，但最终数组一致。",
      presets: [
        {
          label: "常规：0,1,0,3,12",
          value: "0,1,0,3,12",
          explanation: "write 依次写下 1、3、12，最后从下标 3 开始补两个 0。"
        },
        {
          label: "边界：3 个 0",
          value: "0,0,0",
          explanation: "3 个元素全是 0，write 始终为 0，补零循环把下标 0、1、2 全部置 0。"
        },
        {
          label: "反直觉：零夹在中间",
          value: "4,0,0,5,0,6",
          explanation: "write 落后 read，中间旧值会被覆盖；最后两个位置需要补零。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：0,1,0,3,12",
        placeholder: "例如: 0,1,0,3,12",
        example: "0,1,0,3,12",
        limits: "1~30 个 32 位整数；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def move_zeroes_overwrite(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write] = nums[read]
            write += 1
    for i in range(write, len(nums)):
        nums[i] = 0
    return nums`,
        js: `function moveZeroesOverwrite(nums) {
  let write = 0;
  for (let read = 0; read < nums.length; read += 1) {
    if (nums[read] !== 0) {
      nums[write] = nums[read];
      write += 1;
    }
  }
  for (let i = write; i < nums.length; i += 1) {
    nums[i] = 0;
  }
  return nums;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：原地修改 nums 并返回它。",
          "2": "write 指向下一个非零数要写入的位置。",
          "3": "read 从左到右读取每个元素。",
          "4": "只处理非零元素。",
          "5": "把非零数写到前面的目标位置。",
          "6": "写入位置后移一格。",
          "7": "从 write 到末尾逐个补零。",
          "8": "把当前位置置 0。",
          "9": "返回同一个数组引用。"
        },
        js: {
          "1": "函数定义：原地修改 nums 并返回它。",
          "2": "write 指向下一个非零数要写入的位置。",
          "3": "read 从左到右读取每个元素。",
          "4": "只处理非零元素。",
          "5": "把非零数写到前面的目标位置。",
          "6": "写入位置后移一格。",
          "9": "第二遍从 write 扫描到末尾。",
          "10": "把当前位置置 0。",
          "12": "返回同一个数组引用。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：write <= read；[0,write) 是按原顺序写好的非零前缀，[read,n) 仍是未被覆盖的原始元素。",
      quizPromptCount: 1,
      ariaLabel: "覆盖写法动画舞台：read 扫描数组，write 记录写入位置，最后统一补零。"
    }
  ],

  pitfalls: [
    {
      title: "忘记补零，数组尾部残留旧值",
      badHtml: "<p>错误做法：只把非零数写到前面，没有处理 [write,n)，数组会变成 [1,3,12,3,12]。</p>",
      goodHtml: "<p>正确做法：写完非零前缀后，再从 write 到 n-1 逐个置 0，得到 [1,3,12,0,0]。</p>",
      badCode:
        "let write = 0;\nfor (let read = 0; read < nums.length; read += 1) {\n  if (nums[read] !== 0) {\n    nums[write] = nums[read];\n    write += 1;\n  }\n}",
      goodCode:
        "let write = 0;\nfor (let read = 0; read < nums.length; read += 1) {\n  if (nums[read] !== 0) {\n    nums[write] = nums[read];\n    write += 1;\n  }\n}\nfor (let i = write; i < nums.length; i += 1) {\n  nums[i] = 0;\n}",
      why: "覆盖只保证前缀正确，后面的位置仍是旧值；不补零就会把 3 和 12 留在末尾。"
    },
    {
      title: "用 > 0 判断非零，负数被当成 0",
      badHtml: "<p>错误做法：if (nums[fast] &gt; 0) 才交换，负数会被跳过。</p>",
      goodHtml: "<p>正确做法：if (nums[fast] !== 0)，负数与正数一样都是非零元素。</p>",
      badCode: "if (nums[fast] > 0) {\n  // 只处理正数\n}",
      goodCode: "if (nums[fast] !== 0) {\n  // 正数、负数都要搬运\n}",
      why: "本题的非零包括负数；-5 用 > 0 判断会被跳过，最后被错误地丢到零区。"
    },
    {
      title: "交换时先覆盖导致值丢失",
      badHtml: "<p>错误做法：先把 nums[fast] 赋给 nums[slow]，再把 nums[slow] 赋回 nums[fast]。</p>",
      goodHtml: "<p>正确做法：用临时变量保存 nums[slow]，或使用解构赋值一次完成交换。</p>",
      badCode: "nums[slow] = nums[fast];\nnums[fast] = nums[slow];",
      goodCode: "const tmp = nums[slow];\nnums[slow] = nums[fast];\nnums[fast] = tmp;",
      why: "第一行就把 nums[slow] 改掉了，第二行赋回去的是同一个值，原来的 0 丢失。"
    }
  ],

  interview: [
    {
      question: "如果要求把 0 移到前面、非零数移到后面，代码怎么改？",
      answer:
        "把判断反过来：fast 遇到 0 就与 slow 交换并让 slow 前进；或者仍然收集非零数，但从数组末尾倒着写，最后把 [0,write) 补零。两种改法都保持 O(n) 时间与 O(1) 额外空间。",
      followUp: "两种改法的时间复杂度会变吗？"
    },
    {
      question: "交换写法和覆盖写法各自的优缺点是什么？",
      answer:
        "交换写法一轮完成、零不需要最后补，但交换次数可能多；覆盖写法写操作更少、逻辑直观，但需要第二遍补零，而且中间段不是零。若要求“最少写操作”，覆盖写法通常更优。",
      followUp: "如果数组里 0 非常多，哪种写法的赋值次数更少？"
    },
    {
      question: "如果元素不是整数而是浮点数，判断零要注意什么？",
      answer:
        "浮点数有 -0.0 和精度误差，最好用 Math.abs(x) < EPS 判断；本题是整数，可以直接用 x !== 0。NaN 与任何数比较都是 false，需要单独处理。",
      followUp: "NaN 与 0 比较会发生什么？"
    }
  ],

  quiz: [
    {
      question: "交换写法中，fast 遇到 0 时 slow 会怎样？",
      options: ["保持不动", "加 1", "减 1"],
      answerIndex: 0,
      explanation: "0 属于零区，slow 只在交换非零数后前进。"
    },
    {
      question: "覆盖写法在写完所有非零数后还必须做什么？",
      options: ["把 [write,n) 全部置 0", "把数组反转", "再排序一次"],
      answerIndex: 0,
      explanation: "不补零的话，[write,n) 会保留旧值，结果就不正确。"
    },
    {
      question: "为什么判断条件不能写成 nums[i] > 0？",
      options: ["负数会被误当成 0", "会越界", "会改变相对顺序"],
      answerIndex: 0,
      explanation: "-5 也是非零元素，用 > 0 会把它跳过并丢进零区。"
    },
    {
      question: "两种写法的时间与额外空间复杂度分别是？",
      options: ["O(n) 时间、O(1) 额外空间", "O(n log n) 时间、O(n) 空间", "O(n²) 时间、O(1) 空间"],
      answerIndex: 0,
      explanation: "每个元素最多被检查、搬运一次，只用了几个指针变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0189", reason: "轮转数组同样要求在原地调整下标与元素，并保持区间内的顺序。" },
    { id: "lc0075", reason: "颜色分类也是原地三区间划分，只是用覆盖/交换把元素分到两侧。" },
    { id: "lc0011", reason: "盛最多水的容器同样用双指针扫描数组，区别是移动依据为较短的挡板。" }
  ],

  relatedTopicIds: ["02-array-two-pointers"]
};

export default PROBLEM_DATA;
