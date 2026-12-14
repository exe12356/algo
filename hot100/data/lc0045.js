// LC45 - 跳跃游戏 II (Jump Game II)
// Generated according to HOT100_SPEC.md 5.2~5.5, 6.1~6.3, 7.5, 9

const MAX_STEPS = 500;

/* ------------------------------ 双语代码 ------------------------------ */

const tracePy = `def jump(nums):
    jumps = 0
    cur_end = 0
    far = 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == cur_end:
            jumps += 1
            cur_end = far
    return jumps`;

const traceJs = `function jump(nums) {
  let jumps = 0;
  let curEnd = 0;
  let far = 0;
  for (let i = 0; i < nums.length - 1; i += 1) {
    far = Math.max(far, i + nums[i]);
    if (i === curEnd) {
      jumps += 1;
      curEnd = far;
    }
  }
  return jumps;
}`;

const contrastPy = `def jump_dp(nums):
    n = len(nums)
    dp = [float("inf")] * n
    dp[n - 1] = 0
    for i in range(n - 2, -1, -1):
        for j in range(i + 1, min(n, i + nums[i] + 1)):
            dp[i] = min(dp[i], dp[j] + 1)
    return dp[0]`;

const contrastJs = `function jumpDp(nums) {
  const n = nums.length;
  const dp = new Array(n).fill(Infinity);
  dp[n - 1] = 0;
  for (let i = n - 2; i >= 0; i -= 1) {
    for (let j = i + 1; j < Math.min(n, i + nums[i] + 1); j += 1) {
      dp[i] = Math.min(dp[i], dp[j] + 1);
    }
  }
  return dp[0];
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = tracePy.split("\n");
const JS_T = traceJs.split("\n");
const PY_C = contrastPy.split("\n");
const JS_C = contrastJs.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0045Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入跳跃数组，例如 2,3,1,1,4。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长，请控制在 200 个字符以内，例如 2,3,1,1,4。" };
  }
  let body = text;
  if (body.startsWith("[")) {
    try {
      const parsed = JSON.parse(body.replace(/'/g, '"'));
      if (!Array.isArray(parsed)) {
        return { ok: false, error: "JSON 格式需要是数字数组，例如 [2,3,1,1,4]。" };
      }
      body = parsed.join(",");
    } catch (e) {
      return { ok: false, error: "无法解析数组格式，请使用 2,3,1,1,4 或 [2,3,1,1,4]。" };
    }
  }
  const parts = body.split(/[\s,，]+/).filter((p) => p !== "");
  if (parts.length < 1) {
    return { ok: false, error: "至少需要 1 个跳跃长度。" };
  }
  if (parts.length > 30) {
    return { ok: false, error: `元素数量为 ${parts.length}，超过演示上限 30。` };
  }
  const nums = [];
  for (let i = 0; i < parts.length; i += 1) {
    if (!/^\d+$/.test(parts[i])) {
      return { ok: false, error: `第 ${i + 1} 个元素 "${parts[i]}" 不是非负整数。` };
    }
    nums.push(Number(parts[i]));
  }
  return { ok: true, data: nums };
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function layerVisual(nums, i, curEnd, far, jumps) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "每格跳跃范围",
        intervals: nums.map((v, idx) => ({
          start: idx,
          end: idx + v,
          label: `${idx}→${idx + v}`,
          state: idx === i ? "active" : idx <= curEnd ? "done" : "idle",
        })),
      },
      {
        title: `第 ${jumps} 跳覆盖`,
        intervals: [{ start: 0, end: Math.max(0, curEnd), label: `[0, ${curEnd}]`, state: "active" }],
      },
    ],
    sweepLine: i,
    pointers: [
      { pos: i, label: `i=${i}`, color: "a" },
      { pos: curEnd, label: `curEnd=${curEnd}`, color: "b" },
      { pos: far, label: `far=${far}`, color: "c" },
    ],
    axisLabel: "数组下标",
  };
}

function dpVisual(nums, dp, i, j, reach) {
  return {
    type: "array",
    items: nums.map((v, idx) => ({
      value: v,
      state: idx === i ? "active" : idx === j ? "swap" : idx <= reach ? "done" : "idle",
      label: String(idx),
    })),
    pointers: [
      ...(i >= 0 ? [{ index: i, name: "i", color: "a" }] : []),
      ...(j >= 0 ? [{ index: j, name: "j", color: "b" }] : []),
    ],
    auxRows: [
      {
        title: "dp：到达终点的最少跳跃数",
        items: dp.map((v, idx) => ({
          value: v === Infinity ? "∞" : v,
          state: idx === i ? "active" : idx === j ? "swap" : v !== Infinity ? "done" : "idle",
        })),
      },
    ],
    windowRange: { start: i >= 0 ? i : 0, end: Math.max(0, reach), label: `dp[${i}]=${dp[i] === Infinity ? "∞" : dp[i]}` },
  };
}

/* ------------------------------ trace：分层贪心 ------------------------------ */

function traceSteps(nums) {
  const steps = [];
  const n = nums.length;
  let jumps = 0;
  let curEnd = 0;
  let far = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：jumps=0，curEnd=0，far=0",
    description: `数组 [${nums.join(",")}] 共 ${n} 个位置；curEnd 是当前这一跳能覆盖的最右端，far 是下一跳能覆盖的最右端，jumps 记录已经跳了几次。`,
    codeLines: {
      py: [lineOf(PY_T, "jumps = 0"), lineOf(PY_T, "cur_end = 0")],
      js: [lineOf(JS_T, "let jumps"), lineOf(JS_T, "let curEnd")],
    },
    variables: [
      { name: "jumps", value: "0", changed: true },
      { name: "curEnd", value: "0", changed: true },
      { name: "far", value: "0", changed: true },
    ],
    visual: layerVisual(nums, -1, curEnd, far, jumps),
  });

  for (let i = 0; i < n - 1; i += 1) {
    const candidate = i + nums[i];
    push({
      title: `下标 ${i}：读取 nums[${i}]=${nums[i]}`,
      description: `当前在 i=${i}，nums[${i}]=${nums[i]}，从这里起跳最远到 ${i} + ${nums[i]} = ${candidate}；far 目前是 ${far}，下一跳边界可能被它抬高。`,
      codeLines: {
        py: [lineOf(PY_T, "for i in range")],
        js: [lineOf(JS_T, "for (let i")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "candidate", value: String(candidate), changed: true },
        { name: "far", value: String(far), changed: false },
      ],
      visual: layerVisual(nums, i, curEnd, far, jumps),
      ...(i === 1 && !quizDone
        ? {
            quizDone: true,
            quizPrompt: {
              question: `i=1、curEnd=${curEnd}、far=${far} 时，下一跳边界应该取什么？`,
              options: ["max(far, 1 + nums[1])", "curEnd + 1", "nums[1]"],
              answerIndex: 0,
              explanation: "下一跳能到的最远处，等于当前 far 与本格起跳落点 i + nums[i] 的较大者。",
            },
          }
        : {}),
    });

    const oldFar = far;
    far = Math.max(far, candidate);
    push({
      title: far > oldFar ? `far 扩展到 ${far}` : `far 保持 ${far}`,
      description: `候选落点 ${candidate} 与旧 far=${oldFar} 取最大值，far 变为 ${far}；far 只增不减，代表下一跳能覆盖的最右端。`,
      codeLines: {
        py: [lineOf(PY_T, "far = max")],
        js: [lineOf(JS_T, "far = Math.max")],
      },
      variables: [
        { name: "far", value: String(far), changed: far !== oldFar },
        { name: "旧 far", value: String(oldFar), changed: false },
      ],
      visual: layerVisual(nums, i, curEnd, far, jumps),
    });

    const atEnd = i === curEnd;
    push({
      title: atEnd ? `i=${i} 到达当前层边界` : `i=${i} 尚未到达边界 ${curEnd}`,
      description: `比较 i=${i} 与 curEnd=${curEnd}：${atEnd ? "相等，说明当前这一跳的覆盖范围已经用完，必须再跳一次" : "不相等，当前这一跳还能覆盖更远的位置，继续扫描即可"}。`,
      codeLines: {
        py: [lineOf(PY_T, "if i == cur_end")],
        js: [lineOf(JS_T, "if (i === curEnd)")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "curEnd", value: String(curEnd), changed: false },
        { name: "atEnd", value: atEnd ? "true" : "false", changed: true },
      ],
      visual: layerVisual(nums, i, curEnd, far, jumps),
    });

    if (atEnd) {
      jumps += 1;
      curEnd = far;
      push({
        title: `完成第 ${jumps} 跳：curEnd=${curEnd}`,
        description: `jumps 从 ${jumps - 1} 增加到 ${jumps}，curEnd 更新为 far=${curEnd}；这表示第 ${jumps} 跳最多能覆盖到下标 ${curEnd}，下一层从下一格开始。`,
        codeLines: {
          py: [lineOf(PY_T, "jumps += 1"), lineOf(PY_T, "cur_end = far")],
          js: [lineOf(JS_T, "jumps += 1"), lineOf(JS_T, "curEnd = far")],
        },
        variables: [
          { name: "jumps", value: String(jumps), changed: true },
          { name: "curEnd", value: String(curEnd), changed: true },
          { name: "far", value: String(far), changed: false },
        ],
        visual: layerVisual(nums, i, curEnd, far, jumps),
      });
    }
  }

  push({
    title: `扫描到终点前一位：返回 ${jumps}`,
    description: `循环只走到 n-2=${n - 2}，因为到达最后一格无需再跳；最终 jumps=${jumps}，curEnd=${curEnd} 已覆盖终点 ${n - 1}。`,
    codeLines: {
      py: [lineOf(PY_T, "return jumps")],
      js: [lineOf(JS_T, "return jumps")],
    },
    variables: [
      { name: "jumps", value: String(jumps), changed: true },
      { name: "curEnd", value: String(curEnd), changed: false },
    ],
    visual: layerVisual(nums, n - 2, curEnd, far, jumps),
  });

  push({
    title: `答案：最少 ${jumps} 跳`,
    description: `分层贪心每到一个层边界才增加一次跳跃，因此 jumps=${jumps} 一定是最少跳跃次数；每一层都覆盖了从上一层末尾能到达的全部位置，没有遗漏。`,
    codeLines: {
      py: [lineOf(PY_T, "return jumps")],
      js: [lineOf(JS_T, "return jumps")],
    },
    variables: [
      { name: "答案", value: String(jumps), changed: true },
      { name: "层数", value: String(jumps), changed: false },
    ],
    visual: layerVisual(nums, -1, curEnd, far, jumps),
  });

  return steps;
}

/* ------------------------------ contrast：从右往左 DP ------------------------------ */

function dpSteps(nums) {
  const steps = [];
  const n = nums.length;
  const dp = new Array(n).fill(Infinity);
  dp[n - 1] = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化 dp：dp[${n - 1}]=0`,
    description: `dp[i] 表示从下标 i 到终点所需的最少跳跃数；站在终点不需要再跳，所以 dp[${n - 1}]=0，其余位置先设为无穷大。`,
    codeLines: {
      py: [lineOf(PY_C, "dp = [float"), lineOf(PY_C, "dp[n - 1] = 0")],
      js: [lineOf(JS_C, "const dp"), lineOf(JS_C, "dp[n - 1] = 0")],
    },
    variables: [
      { name: "dp[4]", value: "0", changed: true },
      { name: "其他 dp", value: "∞", changed: false },
    ],
    visual: dpVisual(nums, dp, -1, -1, n - 1),
  });

  for (let i = n - 2; i >= 0; i -= 1) {
    push({
      title: `开始计算 dp[${i}]`,
      description: `从右往左处理下标 ${i}；它能跳到 ${i + 1} 到 ${Math.min(n - 1, i + nums[i])} 之间的所有位置，要在这些后继里找 dp 最小者再加 1。`,
      codeLines: {
        py: [lineOf(PY_C, "for i in range")],
        js: [lineOf(JS_C, "for (let i")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "dp[i]", value: dp[i] === Infinity ? "∞" : String(dp[i]), changed: false },
      ],
      visual: dpVisual(nums, dp, i, -1, Math.min(n - 1, i + nums[i])),
    });

    const limit = Math.min(n - 1, i + nums[i]);
    for (let j = i + 1; j <= limit; j += 1) {
      const before = dp[i];
      const candidate = dp[j] === Infinity ? Infinity : dp[j] + 1;
      if (candidate < dp[i]) dp[i] = candidate;
      push({
        title: `尝试 ${i} → ${j}`,
        description: `从 ${i} 跳到 ${j}，后继 dp[${j}]=${dp[j] === Infinity ? "∞" : dp[j]}，候选为 ${candidate === Infinity ? "∞" : candidate}；dp[${i}] 从 ${before === Infinity ? "∞" : before} 变为 ${dp[i] === Infinity ? "∞" : dp[i]}。`,
        codeLines: {
          py: [lineOf(PY_C, "for j in range"), lineOf(PY_C, "dp[i] = min")],
          js: [lineOf(JS_C, "for (let j"), lineOf(JS_C, "dp[i] = Math.min")],
        },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "j", value: String(j), changed: true },
          { name: "dp[j]", value: dp[j] === Infinity ? "∞" : String(dp[j]), changed: true },
          { name: "dp[i]", value: dp[i] === Infinity ? "∞" : String(dp[i]), changed: true },
        ],
        visual: dpVisual(nums, dp, i, j, limit),
        ...(!quizDone
          ? {
              quizDone: true,
              quizPrompt: {
                question: `dp[${j}]=${dp[j] === Infinity ? "∞" : dp[j]} 时，dp[${i}] 的候选值是多少？`,
                options: ["dp[j] + 1", "dp[j]", "dp[j] - 1"],
                answerIndex: 0,
                explanation: "从 i 跳到 j 消耗一次跳跃，所以候选是后继的答案再加 1。",
              },
            }
          : {}),
      });
    }

    push({
      title: `dp[${i}] 确定为 ${dp[i] === Infinity ? "∞" : dp[i]}`,
      description: `下标 ${i} 的所有后继都检查完毕，最终 dp[${i}]=${dp[i] === Infinity ? "∞（跳不到终点）" : `${dp[i]}，表示从这里出发最少 ${dp[i]} 跳`}。`,
      codeLines: {
        py: [lineOf(PY_C, "return dp[0]")],
        js: [lineOf(JS_C, "return dp[0]")],
      },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "dp[i]", value: dp[i] === Infinity ? "∞" : String(dp[i]), changed: true },
      ],
      visual: dpVisual(nums, dp, i, -1, limit),
    });
  }

  push({
    title: `返回 dp[0]=${dp[0] === Infinity ? "∞" : dp[0]}`,
    description: `所有位置计算完成，起点 dp[0]=${dp[0] === Infinity ? "∞" : dp[0]}；与分层贪心得到的答案一致，说明两种思路描述的是同一个最优值。`,
    codeLines: {
      py: [lineOf(PY_C, "return dp[0]")],
      js: [lineOf(JS_C, "return dp[0]")],
    },
    variables: [
      { name: "dp[0]", value: dp[0] === Infinity ? "∞" : String(dp[0]), changed: true },
      { name: "答案", value: dp[0] === Infinity ? "∞" : String(dp[0]), changed: false },
    ],
    visual: dpVisual(nums, dp, 0, -1, nums[0]),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0045",
  number: 45,
  title: "跳跃游戏 II",
  difficulty: "中等",
  categoryId: "greedy",
  order: 79,
  oneLiner: "按跳跃层数切分区间：走到当前层边界才加一跳，同时用最远落点确定下一层。",

  statement: {
    descriptionHtml:
      "给定一个非负整数数组 nums，你站在下标 0，nums[i] 表示从下标 i 最多可以向前跳多少步。题目保证一定能够到达最后一个下标，请返回到达终点所需的最少跳跃次数。每一跳可以选择 1 到 nums[i] 之间的任意步数，目标是让跳数尽可能少。",
    examples: [
      {
        input: "nums = [2,3,1,1,4]",
        output: "2",
        explanation:
          "输入：nums = [2,3,1,1,4]\n输出：2\n解释：从下标 0 跳 1 步到下标 1，再从下标 1 跳 3 步到下标 4，共 2 跳，少于其他走法。",
      },
      {
        input: "nums = [2,3,0,1,4]",
        output: "2",
        explanation:
          "输入：nums = [2,3,0,1,4]\n输出：2\n解释：第一跳到下标 1，第二跳直接到下标 4；中间的 0 不影响，因为不需要落在它上面。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 10^4：规模一万级，指数级枚举每一条跳跃路径不可行，需要 O(n) 或 O(n log n) 的解法。",
      "0 <= nums[i] <= 1000：可能出现 0，但题目保证终点可达，因此一定能从别的位置跨过去。",
      "题目保证可以到达最后一个下标：不需要处理不可达情况，但仍要注意循环只走到 n-2，避免多算一跳。",
    ],
    terms: [
      { term: "curEnd", definition: "当前这一跳最多覆盖到的最右下标。" },
      { term: "far", definition: "下一跳最多能覆盖到的最右下标。" },
      { term: "层", definition: "同一跳数可以到达的下标集合，等价于 BFS 的一层。" },
    ],
  },

  hints: [
    "识别题型：要求最少跳跃次数，且每格给出最大步长，这是“分层 BFS + 贪心”的组合。看到最少次数就要想到按跳数分层，而不是枚举路径。",
    "不变量：扫描到 i 时，jumps 是到达当前层所需的最少跳数，[0, curEnd] 都能在 jumps 跳内到达，而 far 是下一层能到达的最右端。i 到达 curEnd 时必须开新层。",
    "数据结构：只需要 jumps、curEnd、far 三个整数。若用 DP 对照，则需要一个长度为 n 的 dp 数组，从右往左枚举所有可达后继。",
  ],

  analogyHtml:
    "生活类比：你在一段路上跳格子，每格写着最远能跳多远。你把路分成一层一层：先把当前这一层内所有格子的最远落点都看一遍，等走到这一层尽头时再统一跳到下一层。这样每一层就是一次跳跃，层数自然最少，因为你在同一层里已经把所有可能的落点都算过了。",

  bruteVsOptimalHtml:
    "暴力解法：从起点做 DFS 枚举每一条跳跃路径，取跳数最少的，指数级不可行；或者从右往左做 DP，对每个 i 枚举它能到的所有 j，复杂度 O(n²)。\n优化方案：发现“同一跳数能到达的位置”构成连续区间，于是用 curEnd 表示当前层右端、far 表示下一层右端。只有走到 curEnd 才增加跳数，每个下标只处理一次，时间 O(n)、空间 O(1)。",

  insightHtml:
    "状态定义：jumps 为已完成的跳数，curEnd 为第 jumps 跳能覆盖的最右端，far 为第 jumps+1 跳能覆盖的最右端。\n转移：每到一个 i，far = max(far, i + nums[i])；若 i == curEnd，说明当前层耗尽，jumps += 1，curEnd = far。\n为什么最优：第 jumps 跳能到达的位置恰好是 [0, curEnd]，其中所有位置的跳跃范围都已并入 far，因此第 jumps+1 跳的最右端就是 far，不会漏掉任何更优落点。",

  proofHtml:
    "初始化：还没跳，jumps=0，站在 0，所以 curEnd=0、far=0。\n保持：假设处理到 i 时，[0, curEnd] 都能在 jumps 跳内到达，far 是这些位置能跳到的最大下标。若 i < curEnd，说明本层还没走完，不需要加跳；若 i == curEnd，本层所有位置都已考虑，下一跳的最右端就是 far，于是一定要加一跳并令 curEnd=far。\n终止：循环在 i=n-2 结束，此时 curEnd 已覆盖 n-1，jumps 就是最少跳数；由于每层都必须完整走完才加跳，不可能用更少跳数到达终点。",

  walkthroughHtml:
    "默认预设逐数值演练（nums = [2,3,1,1,4]）：\n初始：jumps=0，curEnd=0，far=0。\n下标 0：候选 0+2=2，far=2；i==curEnd，完成第 1 跳，curEnd=2。\n下标 1：候选 1+3=4，far=4；i=1 不等于 curEnd=2，继续。\n下标 2：候选 2+1=3，far 保持 4；i==curEnd，完成第 2 跳，curEnd=4。\n下标 3：候选 3+1=4，far 保持 4；i=3 不等于 curEnd=4，继续。\n循环结束（只到 n-2=3），返回 jumps=2。",

  complexity: {
    time: "O(n)：每个下标只被扫描一次。",
    space: "O(1)：只维护 jumps、curEnd、far 三个变量。",
    best: "O(n)：即使第一跳就能到终点，也要扫描到边界。",
    worst: "O(n)：每格只能跳一步时，需要 n-1 跳，但仍只扫描一遍。",
    amortized: "O(1)：每次边界更新都是常数操作。",
    reason: "同一层的所有落点可以合并成一个最远边界，具体路径不影响最少跳数。",
    prerequisites: ["BFS 分层", "贪心边界", "区间覆盖"],
    signals: ["最少跳跃次数", "当前跳边界", "下一跳最远", "层式贪心"],
  },

  figures: [
    {
      id: "fig1",
      title: "跳跃层级与最远边界",
      instruction: "点击层边界、最远落点和扫描指针，查看每一跳覆盖的区间；切换“层边界 / 最远覆盖”视角理解 jumps 何时增加。",
      caption: "curEnd 是当前层右端，far 是下一层右端；只有走到 curEnd 才会开新层。",
      interactions: ["hotspot-click", "mode-switch", "drag-token"],
      svgModes: [
        {
          id: "mode-layers",
          label: "层边界视角",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="跳跃层级示意"><line x1="60" y1="260" x2="720" y2="260" stroke="var(--border-color)"/><g data-hotspot="hs-layer1"><rect x="60" y="180" width="200" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="160" y="205" text-anchor="middle" font-size="13">第 1 跳：[0,2]</text></g><g data-hotspot="hs-layer2"><rect x="260" y="120" width="260" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="390" y="145" text-anchor="middle" font-size="13">第 2 跳：[0,4]</text></g><g data-hotspot="hs-curend"><circle cx="260" cy="260" r="7" fill="var(--algo-ptr-b)"/><text x="260" y="290" text-anchor="middle" font-size="12" fill="var(--text-muted)">curEnd=2</text></g><g data-hotspot="hs-far"><circle cx="520" cy="260" r="7" fill="var(--algo-ptr-c)"/><text x="520" y="290" text-anchor="middle" font-size="12" fill="var(--text-muted)">far=4</text></g><g data-hotspot="hs-jumps"><text x="380" y="60" text-anchor="middle" font-size="14" fill="var(--text-muted)">jumps=2：两层覆盖终点</text></g></svg>`,
          hotspots: [
            {
              id: "hs-layer1",
              title: "第 1 跳：[0,2]",
              detail: "从下标 0 起跳最多 2 步，所以第 1 跳能覆盖 0 到 2；这一层结束时 jumps 变为 1，curEnd 也从 0 更新为 2，后续位置都在新层里，层内扫描不会重复计数。",
            },
            {
              id: "hs-layer2",
              title: "第 2 跳：[0,4]",
              detail: "第 2 层的最右端由 far 决定：下标 1 的 3 步把边界推到 4，于是第 2 跳直接覆盖终点，总跳数为 2，不需要第 3 层，也不存在更短的路径。",
            },
            {
              id: "hs-curend",
              title: "curEnd=2",
              detail: "curEnd 是当前层的右端，只有扫描到 i=2 时才会开新层；在此之前所有位置都属于同一跳，不需要增加跳数，这正是分层的含义。",
            },
            {
              id: "hs-far",
              title: "far=4",
              detail: "far 收集当前层所有位置的最远落点，取最大值 4；它是下一层的新 curEnd，也是“提前规划下一跳”的关键变量，只在层结束时被采用。",
            },
            {
              id: "hs-jumps",
              title: "jumps=2",
              detail: "jumps 只在到达层边界时加一，因此它等于层数；两层就覆盖终点，说明最少需要 2 跳，而不是逐个位置累加。",
            },
          ],
        },
        {
          id: "mode-far",
          label: "最远覆盖视角",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="最远覆盖示意"><line x1="60" y1="280" x2="720" y2="280" stroke="var(--border-color)"/><g data-hotspot="hs-i0"><rect x="80" y="140" width="80" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="120" y="177" text-anchor="middle" font-size="16">2</text></g><g data-hotspot="hs-i1"><rect x="200" y="140" width="80" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="240" y="177" text-anchor="middle" font-size="16">3</text></g><g data-hotspot="hs-i2"><rect x="320" y="140" width="80" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="360" y="177" text-anchor="middle" font-size="16">1</text></g><g data-hotspot="hs-candidates"><path d="M120 200 Q170 230 240 200" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/><path d="M240 200 Q340 250 440 200" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2"/></g><g data-hotspot="hs-max"><text x="380" y="80" text-anchor="middle" font-size="14" fill="var(--text-muted)">far = max(0+2, 1+3, 2+1) = 4</text></g></svg>`,
          hotspots: [
            {
              id: "hs-i0",
              title: "下标 0：2",
              detail: "0 + 2 = 2，是第一个候选落点；此时 far 从 0 变成 2，curEnd 也是 0，于是立刻完成第 1 跳并把 curEnd 更新为 2，这就是“边界一到就切层”的具体过程。",
            },
            {
              id: "hs-i1",
              title: "下标 1：3",
              detail: "1 + 3 = 4，把 far 从 2 推到 4；这一格虽然还在第 1 层内，却决定了第 2 层的右端，是本题最关键的落点，也是答案从 3 降到 2 的原因。",
            },
            {
              id: "hs-i2",
              title: "下标 2：1",
              detail: "2 + 1 = 3，小于 far=4，不产生更新；说明同一层里较小的候选会被最大值吸收，边界只保留最有价值的那一个，后面的比较也不会让它回退。",
            },
            {
              id: "hs-candidates",
              title: "候选落点弧线",
              detail: "每条弧线从一个下标指向它的最远落点，far 取所有弧线右端的最大值；只有最大者会成为下一层的边界。",
            },
            {
              id: "hs-max",
              title: "far = 4",
              detail: "max(0+2, 1+3, 2+1) = 4，正好覆盖终点下标 4；所以第 2 跳结束，答案是最少 2 跳，而不是按位置累加的 3 或 4，这正是贪心优于逐步推进的地方。",
            },
          ],
        },
      ],
    },
    {
      id: "fig2",
      title: "分层贪心 vs 从右往左 DP",
      instruction: "切换“贪心层级 / DP 表格”视角，点击每一层或每个 dp 单元格，比较两种算法如何得到同一个最少跳数。",
      caption: "贪心按层推进，DP 按位置倒推；两者都利用了“后继最优 + 1”的结构。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-greedy",
          label: "贪心：三层推进",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="贪心层级推进"><g data-hotspot="hs-g0"><rect x="80" y="80" width="140" height="50" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="150" y="111" text-anchor="middle" font-size="13">jumps=0：[0]</text></g><g data-hotspot="hs-g1"><rect x="260" y="160" width="200" height="50" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="360" y="191" text-anchor="middle" font-size="13">jumps=1：[0,2]</text></g><g data-hotspot="hs-g2"><rect x="500" y="240" width="200" height="50" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="600" y="271" text-anchor="middle" font-size="13">jumps=2：[0,4]</text></g><g data-hotspot="hs-g-answer"><text x="380" y="330" text-anchor="middle" font-size="14" fill="var(--text-muted)">终点在第 2 层内，答案 2</text></g></svg>`,
          hotspots: [
            {
              id: "hs-g0",
              title: "第 0 层：只有起点",
              detail: "还没跳时只能站在下标 0，curEnd=0；这一层在 i=0 时就结束了，所以立刻产生第 1 跳，并让 curEnd 变成 far=2，第 0 层只包含起点一个位置。",
            },
            {
              id: "hs-g1",
              title: "第 1 层：[0,2]",
              detail: "第 1 跳能覆盖 0 到 2 的所有位置；在这层内扫描时不断更新 far，但 jumps 保持不变，直到走到右端 2 才切换，因此层内不会重复加跳。",
            },
            {
              id: "hs-g2",
              title: "第 2 层：[0,4]",
              detail: "第 2 层右端是 far=4，已经包含终点；因此到 i=2 时 jumps 变为 2，之后不再需要新层，循环到 n-2 即可结束，最后一格不会被多算一次。",
            },
            {
              id: "hs-g-answer",
              title: "答案 2",
              detail: "层数与跳数一一对应，终点落在第 2 层，所以最少 2 跳；层内所有落点都被考虑过，不可能找到更少跳数的路径。",
            },
          ],
          beforeAfter: {
            beforeLabel: "只看当前层",
            afterLabel: "同时规划下一层",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="只看当前层"><rect x="120" y="150" width="220" height="30" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="230" y="200" text-anchor="middle" font-size="13" fill="var(--text-muted)">curEnd 内逐个扫描，不知道下一层在哪</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="同时规划下一层"><rect x="120" y="150" width="220" height="30" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><rect x="360" y="150" width="280" height="30" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="500" y="200" text-anchor="middle" font-size="13" fill="var(--text-muted)">far 同步收集，层边界一到就切换</text></svg>`,
            sliderLabel: "拖动查看规划范围",
          },
        },
        {
          id: "mode-dp",
          label: "DP：从右往左填表",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="DP 表格"><g data-hotspot="hs-dp4"><rect x="560" y="100" width="100" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="610" y="125" text-anchor="middle" font-size="12">dp[4]</text><text x="610" y="147" text-anchor="middle" font-size="16">0</text></g><g data-hotspot="hs-dp3"><rect x="440" y="100" width="100" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="490" y="125" text-anchor="middle" font-size="12">dp[3]</text><text x="490" y="147" text-anchor="middle" font-size="16">1</text></g><g data-hotspot="hs-dp2"><rect x="320" y="100" width="100" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/><text x="370" y="125" text-anchor="middle" font-size="12">dp[2]</text><text x="370" y="147" text-anchor="middle" font-size="16">2</text></g><g data-hotspot="hs-dp1"><rect x="200" y="100" width="100" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="250" y="125" text-anchor="middle" font-size="12">dp[1]</text><text x="250" y="147" text-anchor="middle" font-size="16">1</text></g><g data-hotspot="hs-dp0"><rect x="80" y="100" width="100" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="130" y="125" text-anchor="middle" font-size="12">dp[0]</text><text x="130" y="147" text-anchor="middle" font-size="16">2</text></g><g data-hotspot="hs-dp-arrow"><path d="M560 200 L200 200" stroke="var(--text-muted)" stroke-dasharray="5 4" fill="none"/><text x="380" y="230" text-anchor="middle" font-size="13" fill="var(--text-muted)">从右往左：dp[i] = min(dp[j] + 1)</text></g></svg>`,
          hotspots: [
            {
              id: "hs-dp4",
              title: "dp[4]=0",
              detail: "终点不需要再跳，dp 值为 0；它是所有递推的基准，其他位置都直接或间接依赖它，因此必须最先确定，否则逆序填表无法进行。",
            },
            {
              id: "hs-dp3",
              title: "dp[3]=1",
              detail: "下标 3 只能到 4，所以 dp[3] = dp[4] + 1 = 1；从下标 3 出发一步就能到达终点，没有其他后继可选，因此这是最直接的一格，也是 dp 表里第一个被确定的位置。",
            },
            {
              id: "hs-dp2",
              title: "dp[2]=2",
              detail: "下标 2 只能到 3，dp[2] = dp[3] + 1 = 2；虽然 nums[2] 是 1，但路径被拉长，说明跳跃长度不等于跳数，必须看后继的 dp 值才能判断优劣，这也体现了局部最优与全局最优的差别。",
            },
            {
              id: "hs-dp1",
              title: "dp[1]=1",
              detail: "下标 1 能跳到 2、3、4，其中 dp[4]=0 最小，所以 dp[1] = 0 + 1 = 1；它在所有后继中选了最优的那一个，而不是最近的那一个，这就是最优子结构。",
            },
            {
              id: "hs-dp0",
              title: "dp[0]=2",
              detail: "下标 0 能到 1、2，dp[1]=1 更小，所以 dp[0] = 1 + 1 = 2，与贪心答案一致；这也验证了最优子结构：起点的答案由某个后继的答案加一得到。",
            },
            {
              id: "hs-dp-arrow",
              title: "递推方向",
              detail: "箭头从右指向左，表示先算离终点更近的位置；每个 dp[i] 只依赖它右侧的后继，因此不会有循环依赖，填表顺序必须严格逆序。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-greedy",
      title: "分层贪心：走到层边界才加一跳",
      kind: "trace",
      visualizerType: "interval-timeline",
      summary:
        "该场景演示主解法：用 curEnd 表示当前跳的右端，far 表示下一跳的右端。扫描每个位置时先更新 far，再判断是否到达 curEnd；到达就增加跳数并切换到下一层。它与 DP 场景的区别在于，贪心只保留两个边界，不需要长度为 n 的状态数组。",
      presets: [
        { label: "常规：经典样例", value: "2,3,1,1,4", explanation: "第 1 跳到 2，第 2 跳到 4，答案为 2。" },
        { label: "边界：每步只能跳一格", value: "1,1,1,1,1", explanation: "每层只前进一格，需要 4 跳，用来观察层边界频繁切换。" },
        { label: "反直觉：首跳巨大", value: "5,0,0,0,0,0", explanation: "第一跳直接覆盖终点，后面全是 0，答案为 1。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，如 2,3,1,1,4，也支持 JSON 数组格式。",
        placeholder: "2,3,1,1,4",
        example: "[2,3,1,1,4]",
        limits: "元素数量 1~30，每个元素为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0045Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: {
          [lineOf(PY_T, "jumps = 0")]: "跳数从 0 开始。",
          [lineOf(PY_T, "cur_end = 0")]: "当前层右端。",
          [lineOf(PY_T, "for i in range")]: "只扫到 n-2，最后一格无需再跳。",
          [lineOf(PY_T, "far = max")]: "收集下一层最远落点。",
          [lineOf(PY_T, "if i == cur_end")]: "走到层边界才开新层。",
          [lineOf(PY_T, "return jumps")]: "返回最少跳数。",
        },
        js: {
          [lineOf(JS_T, "let jumps")]: "已完成跳数。",
          [lineOf(JS_T, "let curEnd")]: "当前层右端。",
          [lineOf(JS_T, "let far")]: "下一层右端。",
          [lineOf(JS_T, "far = Math.max")]: "取所有落点最大值。",
          [lineOf(JS_T, "if (i === curEnd)")]: "层结束就加一跳。",
          [lineOf(JS_T, "return jumps")]: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText:
        "不变量：[0, curEnd] 都能在 jumps 跳内到达，far 是这些位置能跳到的最大下标。",
      quizPromptCount: 1,
      ariaLabel: "区间时间轴动画舞台：按层扫描并维护 curEnd 与 far 两个边界。",
    },
    {
      id: "scene-contrast-dp",
      title: "对照：从右往左的动态规划",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 DP 做对照：dp[i] 表示从 i 到终点的最少跳数，从右往左依次枚举 i 能到达的所有后继 j，取 dp[j]+1 的最小值。它比贪心多用了 O(n) 空间，但每一步都显式比较所有后继，更容易看清“最优子结构”在哪里。",
      presets: [
        { label: "常规：经典样例", value: "2,3,1,1,4", explanation: "dp 依次填出 2,1,2,1,0，起点答案 2。" },
        { label: "边界：每步只能跳一格", value: "1,1,1,1,1", explanation: "每个 dp[i] 只能是 dp[i+1]+1，最终答案 4。" },
        { label: "反直觉：首跳巨大", value: "5,0,0,0,0,0", explanation: "dp[0] 直接取 dp[5]+1=1，中间位置全是无穷大也无妨。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，如 2,3,1,1,4，也支持 JSON 数组格式。",
        placeholder: "2,3,1,1,4",
        example: "[2,3,1,1,4]",
        limits: "元素数量 1~30，每个元素为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0045Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: {
          [lineOf(PY_C, "dp = [float")]: "先全部设为无穷大。",
          [lineOf(PY_C, "dp[n - 1] = 0")]: "终点不需要跳。",
          [lineOf(PY_C, "for i in range")]: "从右往左填表。",
          [lineOf(PY_C, "for j in range")]: "枚举所有可达后继。",
          [lineOf(PY_C, "dp[i] = min")]: "取最小候选。",
          [lineOf(PY_C, "return dp[0]")]: "起点即答案。",
        },
        js: {
          [lineOf(JS_C, "const dp")]: "dp 数组初始为无穷大。",
          [lineOf(JS_C, "dp[n - 1] = 0")]: "基准值。",
          [lineOf(JS_C, "for (let i")]: "逆序处理。",
          [lineOf(JS_C, "for (let j")]: "遍历跳跃范围内的后继。",
          [lineOf(JS_C, "dp[i] = Math.min")]: "更新最优。",
          [lineOf(JS_C, "return dp[0]")]: "返回起点答案。",
        },
      },
      generateSteps: dpSteps,
      invariantText:
        "不变量：计算 dp[i] 时，所有 j > i 的 dp[j] 都已是最优值，因此 dp[i] 可以由它们直接推出。",
      quizPromptCount: 1,
      ariaLabel: "数组动画舞台：从右往左填 dp 表并枚举每个位置的所有后继。",
    },
  ],

  pitfalls: [
    {
      title: "循环写到 n-1 导致多算一跳",
      badHtml: "<p>错误做法：for i in range(n)，把最后一格也纳入循环。</p>",
      goodHtml: "<p>正确做法：只扫到 n-2，因为到达最后一格后不需要再跳。</p>",
      badCode: "for (let i = 0; i < n; i += 1) { ... }",
      goodCode: "for (let i = 0; i < n - 1; i += 1) { ... }",
      why: "最后一格上 i 可能恰好等于 curEnd，从而多加一次跳；例如 [1] 会返回 1 而不是 0。",
    },
    {
      title: "在更新 far 之前判断层边界",
      badHtml: "<p>错误做法：先判断 i === curEnd 并切换层，再用当前格更新 far。</p>",
      goodHtml: "<p>正确做法：先用 i + nums[i] 更新 far，再判断是否到达层边界。</p>",
      badCode: "if (i === curEnd) { jumps += 1; curEnd = far; }\nfar = Math.max(far, i + nums[i]);",
      goodCode: "far = Math.max(far, i + nums[i]);\nif (i === curEnd) { jumps += 1; curEnd = far; }",
      why: "层边界处的这一格也属于当前层，它的落点必须计入下一层，否则 curEnd 会偏小，跳数被高估。",
    },
  ],

  interview: [
    {
      question: "为什么这道题的贪心可以保证最少跳数？",
      answer:
        "因为同一跳能到达的位置恰好构成连续区间 [0, curEnd]。在走完这个区间之前，下一跳的最右端未知，必须把所有落点都看一遍；一旦走到 curEnd，下一跳的最优右端就是 far。因此按层推进等价于 BFS，层数就是最短路径长度。",
      followUp: "如果每跳有不同代价，分层贪心还成立吗？",
    },
    {
      question: "DP 与贪心的时间空间复杂度差别在哪？",
      answer:
        "DP 对每个 i 枚举它所有可达的 j，最坏 O(n²) 时间、O(n) 空间；贪心只扫描一遍，O(n) 时间、O(1) 空间。DP 的优势是能处理“不可达”“带权代价”等更一般的变体，而贪心依赖“每跳代价相同且区间连续”的结构。",
      followUp: "在什么条件下可以把 DP 优化成贪心？",
    },
  ],

  quiz: [
    {
      question: "curEnd 表示什么？",
      options: ["当前这一跳能覆盖的最右端", "下一跳能覆盖的最右端", "已经跳过的次数", "数组长度"],
      answerIndex: 0,
      explanation: "curEnd 是当前层的右边界，i 走到它就要开新层。",
    },
    {
      question: "为什么循环只走到 n-2？",
      options: ["到达最后一格后不需要再跳", "最后一格一定不可达", "为了节省空间", "防止数组越界"],
      answerIndex: 0,
      explanation: "站在终点即完成任务，再处理最后一格会多算一跳。",
    },
    {
      question: "far 的更新公式是？",
      options: ["max(far, i + nums[i])", "min(far, i + nums[i])", "curEnd + nums[i]", "i + 1"],
      answerIndex: 0,
      explanation: "下一跳的最远落点是所有当前层位置落点的最大值。",
    },
  ],

  relatedProblems: [
    { id: "lc0055", title: "跳跃游戏", reason: "同一组跳跃数组，只需判断可达性，维护一个最远覆盖边界即可。" },
    { id: "lc0763", title: "划分字母区间", reason: "同样是贪心维护右端边界，到达边界时切分/计数。" },
  ],

  relatedTopicIds: ["15-greedy-intervals"],
};

export default PROBLEM_DATA;
