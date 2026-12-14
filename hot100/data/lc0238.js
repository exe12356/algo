/* ==========================================================================
   hot100/data/lc0238.js — LeetCode 238：除自身以外数组的乘积（中等，普通数组）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无 async/sleep
   ========================================================================== */

const MAX_STEPS = 500;
const MIN_VALUE = -30;
const MAX_VALUE = 30;
const MAX_NUMBERS = 12;

/** 解析逗号分隔的整数；任何异常输入都返回温和中文错误，绝不抛出。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入逗号分隔的整数，例如：1,2,3,4" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请至少输入 2 个整数，例如：1,2,3,4" };
    }
    if (text.length > 300) {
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
        return { ok: false, error: `整数 ${value} 超出本题范围 ${MIN_VALUE}~${MAX_VALUE}，请换一个更小的数字。` };
      }
      nums.push(value);
    }
    if (nums.length < 2) {
      return { ok: false, error: "至少需要 2 个整数，否则“除自身以外”没有意义。" };
    }
    if (nums.length > MAX_NUMBERS) {
      return { ok: false, error: `整数个数 ${nums.length} 超过动画上限 ${MAX_NUMBERS} 个，请精简后再输入。` };
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“逗号分隔的整数”书写。" };
  }
}

/** 构造 array 渲染器载荷：主行显示 ans，辅助行显示 nums 与当前累计量。 */
function buildVisual(nums, ans, opts) {
  const o = opts || {};
  const n = nums.length;
  const i = Math.max(0, Math.min(n - 1, Number.isInteger(o.i) ? o.i : 0));
  const items = ans.map((value, index) => {
    let state = "idle";
    if (index < i) state = "done";
    else if (index === i) state = o.state || "active";
    return { value: String(value), state, label: `下标 ${index}` };
  });
  const pointers = [{ name: o.pointerName || "i", index: i, color: "a" }];
  const auxRows = [
    {
      title: "nums",
      items: nums.map((value, index) => (index === i ? `[${value}]` : String(value)))
    },
    { title: o.auxTitle || "累计量", items: o.auxItems || [] }
  ];
  return { type: "array", items, pointers, auxRows };
}

/** 主场景：前缀积 + 后缀积两次扫描，逐帧写出 ans 的数值。 */
function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const ans = new Array(n).fill(1);
  const steps = [];
  let prefix = 1;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：ans 全为 1，prefix=1",
    description: `nums=[${nums.join(", ")}]，长度 n=${n}；ans 先全部填 1，prefix=1 表示“左侧还没有任何元素”，所以 ans[0] 稍后会写入 1。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "prefix", value: "1", changed: true }
    ],
    visual: buildVisual(nums, ans, { i: 0, auxTitle: "prefix", auxItems: ["prefix=1"] }),
    invariant: "不变量：进入下标 i 的循环前，prefix 等于 nums[0..i-1] 的乘积。",
    annotation: "前缀阶段从左边开始"
  });

  for (let i = 0; i < n; i += 1) {
    ans[i] = prefix;
    const storeFrame = {
      title: `把 prefix=${prefix} 写入 ans[${i}]`,
      description: `下标 i=${i}：在乘入 nums[${i}]=${nums[i]} 之前，prefix=${prefix} 正好是 nums[0..${i - 1}] 的乘积，所以 ans[${i}]=${prefix}。`,
      codeLines: { py: [5, 6], js: [5, 6] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "prefix", value: String(prefix), changed: false },
        { name: "ans[i]", value: String(ans[i]), changed: true }
      ],
      visual: buildVisual(nums, ans, { i, auxTitle: "prefix", auxItems: [`prefix=${prefix}`] }),
      invariant: `不变量：ans[${i}] 已经保存左侧 ${i} 个元素的乘积。`,
      why: "prefix 是之前所有元素的累乘，直接赋值不会包含 nums[i] 自己。"
    };
    if (firstCheck) {
      firstCheck = false;
      storeFrame.quizPrompt = {
        question: "i=0 时 prefix=1，ans[0] 应该等于多少？",
        options: ["1（空乘积）", "0", "nums[0]"],
        answerIndex: 0,
        explanation: "0 个元素的乘积定义为 1，所以 ans[0]=1。"
      };
    }
    push(storeFrame);

    const oldPrefix = prefix;
    prefix *= nums[i];
    push({
      title: `prefix 乘入 nums[${i}]：${oldPrefix} × ${nums[i]} = ${prefix}`,
      description: `prefix 从 ${oldPrefix} 乘上 nums[${i}]=${nums[i]}，更新为 ${prefix}；它现在等于 nums[0..${i}] 的乘积，供下标 ${i + 1} 使用。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "prefix", value: String(prefix), changed: true }
      ],
      visual: buildVisual(nums, ans, { i, auxTitle: "prefix", auxItems: [`prefix=${prefix}`] }),
      invariant: `不变量：prefix=${prefix} 是前 ${i + 1} 个元素的乘积。`,
      annotation: `prefix 已覆盖到下标 ${i}`
    });
  }

  let suffix = 1;
  for (let i = n - 1; i >= 0; i -= 1) {
    const before = ans[i];
    ans[i] *= suffix;
    push({
      title: `ans[${i}] 乘上 suffix=${suffix}`,
      description: `从右往左处理下标 ${i}：suffix=${suffix} 是 nums[${i + 1}..${n - 1}] 的乘积，ans[${i}] 从 ${before} 变成 ${before} × ${suffix} = ${ans[i]}。`,
      codeLines: { py: [9, 10], js: [10, 11] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "suffix", value: String(suffix), changed: false },
        { name: "ans[i]", value: String(ans[i]), changed: true }
      ],
      visual: buildVisual(nums, ans, { i, pointerName: "suffix", auxTitle: "suffix", auxItems: [`suffix=${suffix}`] }),
      invariant: `不变量：ans[${i}] 现在等于左侧 ${i} 个元素与右侧 ${n - i - 1} 个元素的乘积。`,
      why: `左侧由前缀阶段写入，右侧 ${n - i - 1} 个元素恰好累乘成 suffix=${suffix}。`
    });

    const oldSuffix = suffix;
    suffix *= nums[i];
    push({
      title: `suffix 乘入 nums[${i}]：${oldSuffix} × ${nums[i]} = ${suffix}`,
      description: `suffix 从 ${oldSuffix} 乘上 nums[${i}]=${nums[i]}，更新为 ${suffix}；下一轮处理下标 ${i - 1} 时，右侧就包含 nums[${i}..${n - 1}]。`,
      codeLines: { py: [11], js: [12] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "suffix", value: String(suffix), changed: true }
      ],
      visual: buildVisual(nums, ans, { i, pointerName: "suffix", auxTitle: "suffix", auxItems: [`suffix=${suffix}`] }),
      invariant: `不变量：suffix=${suffix} 是下标 ${i} 及之后所有元素的乘积。`,
      annotation: `suffix 已覆盖到下标 ${i}`
    });
  }

  push({
    title: `结束：ans=[${ans.join(", ")}]`,
    description: `两个方向都走完，ans=[${ans.join(", ")}]；其中 ans[${n - 1}]=${ans[n - 1]} 只含左侧乘积，ans[0]=${ans[0]} 只含右侧乘积，中间每一项都恰好排除了自身。`,
    codeLines: { py: [12], js: [14] },
    variables: [
      { name: "prefix", value: String(prefix), changed: false },
      { name: "suffix", value: String(suffix), changed: false },
      { name: "ans", value: `[${ans.join(", ")}]`, changed: true }
    ],
    visual: buildVisual(nums, ans, { i: 0, state: "done", auxTitle: "结果", auxItems: [`[${ans.join(", ")}]`] }),
    invariant: `验证：ans[i] 等于除 nums[i] 外其余 ${n - 1} 个元素的乘积。`,
    annotation: "前缀与后缀在每一项汇合"
  });

  return steps;
}

/** 对照场景：用零的个数与总乘积做除法写法，展示 0 为什么让除法失效。 */
function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const ans = new Array(n).fill(0);
  const steps = [];
  let zeros = 0;
  let product = 1;
  let firstCheck = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：zeros=0，product=1",
    description: `nums=[${nums.join(", ")}]；先统计 0 的个数 zeros=0，再累乘非零元素 product=1，这样除法时不会除以 0。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "zeros", value: "0", changed: true },
      { name: "product", value: "1", changed: true }
    ],
    visual: buildVisual(nums, ans, { i: 0, auxTitle: "统计", auxItems: ["zeros=0", "product=1"] }),
    invariant: "不变量：product 只累乘非零元素，zeros 记录已经遇到的 0 的个数。",
    annotation: "先统计，再决定怎么算"
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    const readFrame = {
      title: `读取 nums[${i}]=${x}`,
      description: `下标 ${i} 的值是 ${x}；当前 zeros=${zeros}、product=${product}，根据它是否为 0 更新统计量。`,
      codeLines: { py: [4, 5], js: [4, 5] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "x", value: String(x), changed: true },
        { name: "zeros", value: String(zeros), changed: false },
        { name: "product", value: String(product), changed: false }
      ],
      visual: buildVisual(nums, ans, { i, auxTitle: "统计", auxItems: [`zeros=${zeros}`, `product=${product}`] }),
      invariant: `不变量：处理完前 ${i} 个数，zeros 与 product 都只反映这些数。`
    };
    if (firstCheck) {
      firstCheck = false;
      readFrame.quizPrompt = {
        question: `读到 nums[0]=${x}，如果它是 0，product 会变吗？`,
        options: ["不会，只有 zeros 加 1", "会，product 乘以 0", "会，product 减 1"],
        answerIndex: 0,
        explanation: "0 不能进入 product，否则后面任何除法都会被 0 污染；所以只把 zeros 加 1。"
      };
    }
    push(readFrame);

    if (x === 0) {
      zeros += 1;
      push({
        title: `遇到 0：zeros 变为 ${zeros}`,
        description: `nums[${i}]=0，所以 zeros 从 ${zeros - 1} 增加到 ${zeros}；product 保持 ${product}，避免出现“乘积为 0”后无法区分是哪一个 0。`,
        codeLines: { py: [6], js: [5] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "zeros", value: String(zeros), changed: true },
          { name: "product", value: String(product), changed: false }
        ],
        visual: buildVisual(nums, ans, { i, auxTitle: "统计", auxItems: [`zeros=${zeros}`, `product=${product}`] }),
        invariant: "product 始终是非零元素的乘积。",
        why: "跳过 0 才能保留其余元素的乘积。"
      });
    } else {
      const oldProduct = product;
      product *= x;
      push({
        title: `非零：product ${oldProduct} × ${x} = ${product}`,
        description: `nums[${i}]=${x} 不是 0，product 从 ${oldProduct} 乘上 ${x} 变成 ${product}；zeros 仍是 ${zeros}。`,
        codeLines: { py: [8], js: [6] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "product", value: String(product), changed: true }
        ],
        visual: buildVisual(nums, ans, { i, auxTitle: "统计", auxItems: [`zeros=${zeros}`, `product=${product}`] }),
        invariant: `product=${product} 是已扫描的非零元素乘积。`
      });
    }
  }

  push({
    title: "统计完成，准备逐个填写答案",
    description: `扫描结束后 zeros=${zeros}、product=${product}；答案数组初始化为 ${n} 个 0，接下来按 0 的个数分成三种情况。`,
    codeLines: { py: [9], js: [8] },
    variables: [
      { name: "zeros", value: String(zeros), changed: false },
      { name: "product", value: String(product), changed: false }
    ],
    visual: buildVisual(nums, ans, { i: 0, auxTitle: "统计", auxItems: [`zeros=${zeros}`, `product=${product}`] }),
    invariant: "三种情况：0 个零、1 个零、至少 2 个零。",
    annotation: "除法写法的分支从这里开始"
  });

  for (let i = 0; i < n; i += 1) {
    const x = nums[i];
    let value = 0;
    let branchPy = [12];
    let branchJs = [11];
    if (zeros > 1) {
      value = 0;
      branchPy = [11, 12];
      branchJs = [11];
    } else if (zeros === 1) {
      value = x === 0 ? product : 0;
      branchPy = [13, 14];
      branchJs = [12];
    } else {
      value = product / x;
      branchPy = [15, 16];
      branchJs = [13];
    }
    const before = ans[i];
    ans[i] = value;
    push({
      title: `填写 ans[${i}]：${before} → ${value}`,
      description: `下标 ${i}，nums[${i}]=${x}，zeros=${zeros}；按分支算出 ${value} 并写入 ans[${i}]，此时答案为 [${ans.join(", ")}]。`,
      codeLines: { py: branchPy.concat([10]), js: branchJs.concat([9]) },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "zeros", value: String(zeros), changed: false },
        { name: "ans[i]", value: String(value), changed: true }
      ],
      visual: buildVisual(nums, ans, { i, auxTitle: "统计", auxItems: [`zeros=${zeros}`, `product=${product}`] }),
      invariant: `不变量：ans[0..${i}] 都已按规则填好。`,
      why:
        zeros > 1
          ? "至少两个 0：每个位置都会包含一个 0，答案全是 0。"
          : zeros === 1
            ? x === 0
              ? "唯一的 0 就在当前位置：答案是其余元素的乘积。"
              : "唯一的 0 在别处：任何非零位置的乘积都包含它，所以是 0。"
            : "没有 0：总乘积除以自己即可。"
    });
  }

  push({
    title: `结束：ans=[${ans.join(", ")}]`,
    description: `最终 ans=[${ans.join(", ")}]；它和前缀后缀写法的结果一致，但只要出现 0，就必须小心分支，直接写 product / nums[i] 会在 nums[${nums.indexOf(0) >= 0 ? nums.indexOf(0) : 0}]=${nums[nums.indexOf(0) >= 0 ? nums.indexOf(0) : 0]} 处出错。`,
    codeLines: { py: [17], js: [15] },
    variables: [
      { name: "zeros", value: String(zeros), changed: false },
      { name: "product", value: String(product), changed: false },
      { name: "ans", value: `[${ans.join(", ")}]`, changed: true }
    ],
    visual: buildVisual(nums, ans, { i: 0, state: "done", auxTitle: "结果", auxItems: [`[${ans.join(", ")}]`] }),
    invariant: "验证：每个 ans[i] 都不包含 nums[i]。",
    annotation: "除法写法必须处理 0 的分支"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0238",
  number: 238,
  order: 16,
  title: "除自身以外数组的乘积",
  difficulty: "中等",
  categoryId: "array",
  estimatedTime: "30~50 分钟",
  signals: ["自身除外乘积", "前缀后缀积", "禁用除法", "零值边界"],
  tags: ["数组", "前缀和", "乘积"],
  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0238",
  hrefHot: "problem.html?id=lc0238",
  dataFile: "hot100/data/lc0238.js",
  oneLiner: "先从左往右存前缀积，再从右往左乘后缀积，一次扫描就把“除自己外”的乘积拼出来。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组 nums，要返回一个同样长度的数组 ans，其中 ans[i] 等于“把 nums[i] 拿掉之后，其余所有元素的乘积”。</p><p>例如 nums = [1,2,3,4]，ans[0] 是 2×3×4=24，ans[1] 是 1×3×4=12，ans[2] 是 1×2×4=8，ans[3] 是 1×2×3=6，所以答案是 [24,12,8,6]。</p><p>关键限制是不能用除法，而且要求 O(n) 时间；如果允许除法，遇到 0 还要特判，反而容易写错。最稳的思路是把每个位置的答案拆成“左边所有数的乘积”乘“右边所有数的乘积”。</p>",
    examples: [
      {
        input: "nums = [1,2,3,4]",
        output: "[24,12,8,6]",
        explanation:
          "前缀积依次是 [1,1,2,6]，后缀积依次是 [24,12,4,1]，两者逐项相乘得到 [24,12,8,6]。每一项都恰好排除了自己。"
      },
      {
        input: "nums = [-1,1,0,-3,3]",
        output: "[0,0,9,0,0]",
        explanation:
          "唯一的 0 在下标 2，所以只有 ans[2] 不含 0，它是 (-1)×1×(-3)×3=9；其余位置都包含这个 0，结果全是 0。"
      }
    ],
    constraints: [
      "2 <= nums.length <= 10^5：长度可能很大，所以不能对每个位置都重新遍历一遍其余元素，必须做到 O(n)。",
      "-30 <= nums[i] <= 30：数值小但可能有负数与 0，乘积的符号会变化；0 会让除法写法失效。",
      "题目数据保证所有前缀积与后缀积都在 32 位整数范围内：可以用普通整数保存，不必担心中间溢出。",
      "不要使用除法：除法在遇到 0 时需要复杂分支，而且面试官通常希望看到前缀后缀的分解思路。",
      "可以在 O(1) 额外空间内完成（输出数组不计入空间）：先用 ans 存前缀积，再用一个 suffix 变量从右往左乘。"
    ],
    terms: [
      "前缀积：prefix[i] = nums[0] × … × nums[i-1]，即下标 i 左侧所有元素的乘积。",
      "后缀积：suffix[i] = nums[i+1] × … × nums[n-1]，即下标 i 右侧所有元素的乘积。",
      "答案分解：ans[i] = 前缀积 × 后缀积。",
      "0 的分支：有一个 0 时只有 0 所在位置非零；有两个及以上 0 时答案全为 0。"
    ]
  },

  hints: [
    "识别题型：题目要求“除自身以外”的结果，并且禁用除法，这几乎在提示你把答案拆成左侧乘积与右侧乘积两部分，也就是前缀积与后缀积。",
    "找不变量：从左往右扫描时维护 prefix = nums[0..i-1] 的乘积，先写 ans[i] = prefix 再把 nums[i] 乘进去；从右往左扫描时维护 suffix = nums[i+1..n-1] 的乘积，把 ans[i] 乘上 suffix 即可。",
    "选数据结构：只需要一个长度为 n 的答案数组和两个整数变量 prefix、suffix；如果面试官允许额外数组，也可以分别建前缀数组和后缀数组，再相乘。"
  ],

  analogyHtml:
    "<p>生活类比：一排同学站成一列，每个人要报出“除了我之外，其他人手里糖果数的乘积”。最笨的方法是每个人挨个去问别人，O(n²)。聪明的做法是先让左边的人把“我左边所有人的糖果乘积”传过来，再从右往左让右边的人把“我右边所有人的乘积”传回来；每人把手里的左边乘积乘以右边乘积，就知道排除了自己的结果。</p><p>前缀阶段像从左往右传递的接力棒，后缀阶段像从右往左传回来的第二根接力棒，两根棒在每个人手里汇合一次，整列只走两遍。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：每个位置重算一遍</div><div class=\"compare-body\"><ul><li>对每个 i，再遍历一次数组，把除 nums[i] 外的元素乘起来，时间 O(n²)。</li><li>n=10^5 时大约要做 10^10 次乘法，远超限制；而且大量乘积被重复计算。</li></ul><div class=\"compare-highlight\">冗余来源：计算 ans[i] 与 ans[i+1] 时，绝大部分乘法完全一样，只差被排除的那个元素。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前缀积 × 后缀积</div><div class=\"compare-body\"><ul><li>第一遍从左往右把前缀积写进 ans，第二遍从右往左用 suffix 变量乘进去，时间 O(n)。</li><li>除输出数组外只用 prefix、suffix 两个变量，额外空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：左侧乘积与右侧乘积都可以递增地维护，每个元素只被乘一次到答案里。</div></div></div>",

  insightHtml:
    "<p>状态定义：令 L[i] = nums[0] × … × nums[i-1]，R[i] = nums[i+1] × … × nums[n-1]，那么 ans[i] = L[i] × R[i]。</p><p>为什么可以只用两个变量：L[i+1] = L[i] × nums[i]，R[i-1] = R[i] × nums[i]，两个方向都是“上一步的结果再乘一个元素”，所以不需要保存整个前缀数组。</p><p>实现顺序很关键：先写 ans[i] = prefix，再执行 prefix *= nums[i]；如果先乘后写，ans[i] 就会包含 nums[i] 自己。后缀阶段同理，先乘进答案，再更新 suffix。</p><p>0 的边界：如果数组里有 0，乘积会整体变成 0；前缀后缀写法天然正确，因为 0 只会出现在“被排除”的那一项里一次，而除法写法必须额外统计 0 的个数。</p>",

  proofHtml:
    "<p>初始化：prefix=1、suffix=1，恰好是“空集合的乘积”，所以处理第一个元素时 ans[0] 得到 1，再乘上右侧乘积就等于除 nums[0] 外的乘积。</p><p>保持：处理下标 i 时，prefix 已经等于 nums[0..i-1] 的乘积，把它写入 ans[i]；随后 prefix 乘上 nums[i]，变为 nums[0..i] 的乘积，供下一个下标使用。后缀阶段同理，suffix 始终是 nums[i+1..n-1] 的乘积，乘进 ans[i] 后更新为 nums[i..n-1] 的乘积。</p><p>终止：两个循环都结束后，每个 ans[i] 都恰好被乘过一次左侧乘积和一次右侧乘积，且不包含 nums[i]，所以答案正确。每个元素只参与常数次乘法，总时间为 O(n)。</p>",

  walkthroughHtml:
    "<ol><li>初始：nums=[1,2,3,4]，ans=[1,1,1,1]，prefix=1。</li><li>i=0：ans[0]=1，prefix=1×1=1。</li><li>i=1：ans[1]=1，prefix=1×2=2。</li><li>i=2：ans[2]=2，prefix=2×3=6。</li><li>i=3：ans[3]=6，prefix=6×4=24。</li><li>后缀开始：suffix=1；i=3 时 ans[3]=6×1=6，suffix=1×4=4。</li><li>i=2：ans[2]=2×4=8，suffix=4×3=12。</li><li>i=1：ans[1]=1×12=12，suffix=12×2=24。</li><li>i=0：ans[0]=1×24=24，suffix=24×1=24。</li><li>结束：ans=[24,12,8,6]，与逐个排除自己的计算结果一致。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)（不计输出数组）",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "前缀循环与后缀循环各扫描 n 个元素，每个元素只做常数次乘法；输出数组 ans 是题目要求返回的结果，不计入额外空间，额外只有 prefix、suffix 与下标变量。",
    prerequisites: ["数组支持下标访问", "整数乘法满足结合律"],
    signals: ["前缀积", "后缀积", "禁用除法", "零值边界"]
  },

  figures: [
    {
      id: "fig-prefix-suffix",
      title: "前后缀分解：左右乘积在每一项汇合",
      instruction:
        "点击热点查看 nums、前缀行、后缀行与指针的含义；切换视角，或拖动对比滑杆查看“只有前缀”与“乘上后缀”的差别。",
      caption: "ans[i] 等于左侧所有元素乘积乘右侧所有元素乘积，中间恰好排除了 nums[i]。",
      svgModes: [
        {
          id: "mode-prefix",
          label: "视角 1：前缀阶段",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="前缀积视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">前缀阶段：ans[i] = nums[0..i-1] 的乘积</text>
  <g data-hotspot="hs-nums-row" tabindex="0">
    <rect x="80" y="80" width="600" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="108" text-anchor="middle" font-size="16" fill="var(--text-primary)">nums = [1, 2, 3, 4]</text>
  </g>
  <g data-hotspot="hs-prefix-row" tabindex="0">
    <rect x="80" y="150" width="600" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="178" text-anchor="middle" font-size="16" fill="var(--text-primary)">ans（前缀后）= [1, 1, 2, 6]</text>
  </g>
  <g data-hotspot="hs-pointer" tabindex="0">
    <polygon points="360,214 372,214 366,226" fill="var(--algo-ptr-a)"/>
    <text x="366" y="244" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">i = 2，prefix = 2</text>
  </g>
  <g data-hotspot="hs-rule" tabindex="0">
    <rect x="80" y="262" width="600" height="52" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="284" text-anchor="middle" font-size="13" fill="var(--text-primary)">先写 ans[i] = prefix，再执行 prefix *= nums[i]</text>
    <text x="380" y="304" text-anchor="middle" font-size="12" fill="var(--text-secondary)">顺序不能反：先写后乘，ans[i] 才不包含 nums[i] 自己</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-nums-row",
              title: "原始数组 nums",
              detail:
                "nums=[1,2,3,4]，每个位置的值都会在之后被乘进 prefix。下标 2 的值为 3，它在 i=2 这一轮还没被乘进 prefix，所以当前 prefix=1×2=2，正好不含 nums[2]。这也说明 prefix 只覆盖指针左边的元素，与“除自身以外”的要求完全一致。"
            },
            {
              id: "hs-prefix-row",
              title: "前缀结果行",
              detail:
                "前缀阶段结束后 ans=[1,1,2,6]：ans[0]=1 是空乘积，ans[1]=1，ans[2]=1×2=2，ans[3]=1×2×3=6。每个 ans[i] 都只含左侧元素，还缺右侧的因子。注意 ans[0] 永远是 1，因为下标 0 左边没有任何元素。"
            },
            {
              id: "hs-pointer",
              title: "指针 i 与 prefix",
              detail:
                "i=2 时 prefix=2，表示 nums[0..1]=[1,2] 的乘积。指针左边的元素都已进入 prefix，指针所在位置及其右边还没有，这正是“除自己”的关键。等 i 走到 3，prefix 会变成 6，覆盖前三个元素。"
            },
            {
              id: "hs-rule",
              title: "先写后乘的顺序",
              detail:
                "如果写成 prefix *= nums[i] 再 ans[i] = prefix，那么 ans[2] 会变成 1×2×3=6，把 nums[2] 自己也算进去了；正确顺序是先写 ans[i]=prefix，再更新 prefix。这个顺序差异在面试中非常容易被追问，值得手动推演一遍。"
            }
          ]
        },
        {
          id: "mode-suffix",
          label: "视角 2：后缀回填",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="后缀积视角">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">后缀阶段：ans[i] *= nums[i+1..n-1] 的乘积</text>
  <g data-hotspot="hs-suffix-row" tabindex="0">
    <rect x="80" y="80" width="600" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="108" text-anchor="middle" font-size="16" fill="var(--text-primary)">suffix 行 = [24, 12, 4, 1]</text>
  </g>
  <g data-hotspot="hs-final-row" tabindex="0">
    <rect x="80" y="150" width="600" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="178" text-anchor="middle" font-size="16" fill="var(--text-primary)">最终 ans = [24, 12, 8, 6]</text>
  </g>
  <g data-hotspot="hs-suffix-ptr" tabindex="0">
    <polygon points="492,214 504,214 498,226" fill="var(--algo-ptr-b)"/>
    <text x="498" y="244" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">i = 1，suffix = 12</text>
  </g>
  <g data-hotspot="hs-merge" tabindex="0">
    <rect x="80" y="262" width="600" height="52" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="284" text-anchor="middle" font-size="13" fill="var(--text-primary)">ans[1] = 前缀 1 × 后缀 12 = 12</text>
    <text x="380" y="304" text-anchor="middle" font-size="12" fill="var(--text-secondary)">左右因子在 ans[1] 汇合，nums[1]=2 被排除在外</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-suffix-row",
              title: "后缀行",
              detail:
                "后缀积 [24,12,4,1] 中，suffix[i] 是 nums[i+1..3] 的乘积：suffix[0]=2×3×4=24，suffix[1]=3×4=12，suffix[2]=4，suffix[3]=1。它从右往左递增维护，每一轮只多乘一个元素，因此不需要额外数组，也不会重复计算。"
            },
            {
              id: "hs-final-row",
              title: "最终答案行",
              detail:
                "把前缀行 [1,1,2,6] 与后缀行 [24,12,4,1] 逐项相乘，得到 [24,12,8,6]。例如下标 2 是 2×4=8，恰好排除了 nums[2]=3；下标 0 是 1×24，下标 3 是 6×1，四个位置都不含自己，结果与暴力逐一相乘完全一致。"
            },
            {
              id: "hs-suffix-ptr",
              title: "后缀指针",
              detail:
                "i=1 时 suffix=12，表示 nums[2..3]=[3,4] 的乘积。乘进 ans[1] 之后，suffix 会再乘上 nums[1]=2 变成 24，供 i=0 使用；换言之 suffix 始终覆盖指针右侧的全部元素，指针本身不进入后缀。"
            },
            {
              id: "hs-merge",
              title: "左右汇合",
              detail:
                "ans[1] 在前缀阶段是 1（只有 nums[0]），后缀阶段乘上 12（nums[2]×nums[3]），最终 12。左侧 1 个元素、右侧 2 个元素，加起来正好是除自己外的 3 个元素。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "只有前缀",
        afterLabel: "乘上后缀",
        sliderLabel: "拖动滑杆对比前缀阶段与最终答案",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"只有前缀\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">前缀后：[1, 1, 2, 6]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每项只含左侧元素</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"乘上后缀\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">最终：[24, 12, 8, 6]</text><text x=\"380\" y=\"196\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每项排除自己，左右乘积汇合</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "click-cell"]
    },
    {
      id: "fig-zero-boundary",
      title: "零值边界：除法写法为什么要分支",
      instruction:
        "点击四张情况卡与下面的数组热点，切换视角查看“统计零的个数”与“直接除法”两种思路的差异。",
      caption: "0 个零直接除；1 个零只有零位非零；至少 2 个零答案全零。",
      svgModes: [
        {
          id: "mode-zero-cases",
          label: "视角 1：三种零的情况",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="零的三种情况">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums 中 0 的个数决定除法写法的分支</text>
  <g data-hotspot="hs-zero-none" tabindex="0">
    <rect x="50" y="70" width="320" height="100" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="210" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">0 个零：[1,2,3,4]</text>
    <text x="210" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">product=24，ans[i]=24/nums[i]</text>
    <text x="210" y="150" text-anchor="middle" font-size="12" fill="var(--text-secondary)">结果 [24,12,8,6]，最省事的情况</text>
  </g>
  <g data-hotspot="hs-zero-one" tabindex="0">
    <rect x="390" y="70" width="320" height="100" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="550" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">1 个零：[0,1,2,3]</text>
    <text x="550" y="126" text-anchor="middle" font-size="12" fill="var(--text-secondary)">product=6（跳过 0）</text>
    <text x="550" y="150" text-anchor="middle" font-size="12" fill="var(--text-secondary)">只有零位是 6，其余全是 0</text>
  </g>
  <g data-hotspot="hs-zero-many" tabindex="0">
    <rect x="50" y="196" width="320" height="100" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="210" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">至少 2 个零：[0,0,2,3]</text>
    <text x="210" y="252" text-anchor="middle" font-size="12" fill="var(--text-secondary)">每个位置都至少含一个 0</text>
    <text x="210" y="276" text-anchor="middle" font-size="12" fill="var(--text-secondary)">答案 [0,0,0,0]</text>
  </g>
  <g data-hotspot="hs-zero-mask" tabindex="0">
    <rect x="390" y="196" width="320" height="100" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="550" y="226" text-anchor="middle" font-size="13" fill="var(--text-primary)">共同点：0 被“排除”才有意义</text>
    <text x="550" y="252" text-anchor="middle" font-size="12" fill="var(--text-secondary)">前缀后缀写法不关心零的个数</text>
    <text x="550" y="276" text-anchor="middle" font-size="12" fill="var(--text-secondary)">因为每个位置天然排除自己一次</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-zero-none",
              title: "没有 0",
              detail:
                "数组 [1,2,3,4] 没有 0，总乘积 24，每个位置直接 24/nums[i]，得到 [24,12,8,6]。这是除法写法唯一不需要分支的情况；只要出现 0，就必须先统计零的个数，否则会除以零。"
            },
            {
              id: "hs-zero-one",
              title: "恰好一个 0",
              detail:
                "数组 [0,1,2,3] 只有一个 0，非零乘积 6。只有下标 0 的答案不含这个 0，等于 6；其余位置都包含它，答案全为 0，所以结果是 [6,0,0,0]。"
            },
            {
              id: "hs-zero-many",
              title: "至少两个 0",
              detail:
                "数组 [0,0,2,3] 有两个 0，任何位置排除自己后仍至少含一个 0，所以答案全是 0；如果直接做总乘积除法，会得到 0/0 这样的未定义结果。"
            },
            {
              id: "hs-zero-mask",
              title: "前缀后缀天然正确",
              detail:
                "前缀后缀写法里，0 只会出现在被排除位置之外的乘积中：如果唯一 0 在 i，则 ans[i] 是其余元素乘积，其他位置都含这个 0；不需要显式数零的个数。"
            }
          ]
        },
        {
          id: "mode-division",
          label: "视角 2：除法写法的中间量",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="除法写法中间量">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [0, 1, 2, 3] 的除法中间量</text>
  <g data-hotspot="hs-div-nums" tabindex="0">
    <rect x="80" y="76" width="600" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="105" text-anchor="middle" font-size="16" fill="var(--text-primary)">nums = [0, 1, 2, 3]</text>
  </g>
  <g data-hotspot="hs-div-zero" tabindex="0">
    <rect x="80" y="146" width="290" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="225" y="172" text-anchor="middle" font-size="13" fill="var(--text-primary)">zeros = 1</text>
    <text x="225" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">唯一的 0 在下标 0</text>
  </g>
  <g data-hotspot="hs-div-product" tabindex="0">
    <rect x="390" y="146" width="290" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="535" y="172" text-anchor="middle" font-size="13" fill="var(--text-primary)">product = 6</text>
    <text x="535" y="192" text-anchor="middle" font-size="12" fill="var(--text-secondary)">1 × 2 × 3，跳过 0</text>
  </g>
  <g data-hotspot="hs-div-answer" tabindex="0">
    <rect x="80" y="236" width="600" height="72" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="264" text-anchor="middle" font-size="14" fill="var(--text-primary)">答案：ans[0]=6，其余位置 = 0</text>
    <text x="380" y="290" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若直接 6/0 会得到 Infinity，必须分支：x==0 时给 product</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-div-nums",
              title: "带零数组",
              detail:
                "nums=[0,1,2,3] 有一个 0。除法思路必须先把 0 排除在 product 之外，否则 product 直接变成 0，后面所有除法都失去信息。所以统计阶段要同时维护 zeros 和 product 两个量。"
            },
            {
              id: "hs-div-zero",
              title: "zeros 计数",
              detail:
                "zeros=1 表示只有一个 0。这个计数决定分支：zeros>1 全零；zeros==1 时零位拿 product、非零位拿 0；zeros==0 才可以直接除。三种情况必须写全，漏掉任何一种都会在特定输入上出错。"
            },
            {
              id: "hs-div-product",
              title: "非零乘积",
              detail:
                "product=1×2×3=6，只统计非零元素。它既不是整个数组的乘积（那是 0），也不是某个位置的答案，而是一个中间量：唯一零位直接用它，其他位置则必须丢弃它。"
            },
            {
              id: "hs-div-answer",
              title: "分支后的答案",
              detail:
                "最终答案 [6,0,0,0]：下标 0 是唯一的 0，得到 6；其余位置排除自己后仍包含下标 0 的 0，所以都是 0。直接写 product/nums[i] 会在下标 0 处除以 0。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-prefix-suffix",
      title: "主解法：前缀积 + 后缀积两次扫描",
      kind: "trace",
      visualizerType: "array",
      summary:
        "本场景演示不使用除法的标准解法：第一遍从左往右把前缀积写进 ans，第二遍从右往左用 suffix 变量乘进去。每一帧都显示当前下标、prefix 或 suffix 的具体数值与 ans 的变化，并同步高亮 Python 与 JS 代码。与对照场景的除法写法相比，它不需要统计 0 的个数。",
      presets: [
        {
          label: "常规：1,2,3,4",
          value: "1,2,3,4",
          explanation: "前缀 [1,1,2,6]，后缀 [24,12,4,1]，最终 [24,12,8,6]。"
        },
        {
          label: "边界：0,1,2,3",
          value: "0,1,2,3",
          explanation: "只有一个 0：零位得到 6，其余位置含 0 所以为 0，最终 [6,0,0,0]。"
        },
        {
          label: "反直觉：-1,1,0,-3,3",
          value: "-1,1,0,-3,3",
          explanation: "负数与 0 混合：零位得到 (-1)×1×(-3)×3=9，其余为 0，最终 [0,0,9,0,0]。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：1,2,3,4",
        placeholder: "例如: 1,2,3,4",
        example: "1,2,3,4",
        limits: "2~12 个 -30~30 的整数；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def product_except_self(nums):
    n = len(nums)
    ans = [1] * n
    prefix = 1
    for i in range(n):
        ans[i] = prefix
        prefix *= nums[i]
    suffix = 1
    for i in range(n - 1, -1, -1):
        ans[i] *= suffix
        suffix *= nums[i]
    return ans`,
        js: `function productExceptSelf(nums) {
  const n = nums.length;
  const ans = new Array(n).fill(1);
  let prefix = 1;
  for (let i = 0; i < n; i += 1) {
    ans[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i -= 1) {
    ans[i] *= suffix;
    suffix *= nums[i];
  }
  return ans;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：返回除自身外的乘积数组。",
          "2": "n 为数组长度。",
          "3": "ans 初始化为全 1，占位。",
          "4": "prefix 初始为 1，表示空乘积。",
          "5": "从左往右扫描。",
          "6": "先把左侧乘积写进 ans[i]。",
          "7": "再把 nums[i] 乘进 prefix，供下一项使用。",
          "8": "suffix 初始为 1。",
          "9": "从右往左扫描。",
          "10": "把右侧乘积乘进 ans[i]。",
          "11": "更新 suffix，包含 nums[i]。",
          "12": "返回答案。"
        },
        js: {
          "1": "函数定义：返回除自身外的乘积数组。",
          "2": "n 为数组长度。",
          "3": "创建全 1 的答案数组。",
          "4": "prefix 初始为 1。",
          "5": "从左往右扫描。",
          "6": "先写入左侧乘积。",
          "7": "再更新 prefix。",
          "9": "suffix 初始为 1。",
          "10": "从右往左扫描。",
          "11": "乘入右侧乘积。",
          "12": "更新 suffix。",
          "14": "返回答案。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：前缀阶段 prefix 是 nums[0..i-1] 的乘积；后缀阶段 suffix 是 nums[i+1..n-1] 的乘积。",
      quizPromptCount: 1,
      ariaLabel: "前缀后缀动画舞台：数组行显示 ans，辅助行显示 nums 与 prefix/suffix，逐帧展示两次扫描。"
    },
    {
      id: "scene-contrast-division",
      title: "对照解法：统计零的除法写法",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "本场景演示除法写法：先统计 0 的个数与非零元素乘积，再按三种情况填答案。它比前缀后缀少一次遍历，但必须处理 0 的分支。每一帧显示 zeros、product 与 ans 的具体数值，用同一组输入与主场景对照，帮助理解“为什么题目禁用除法”。",
      presets: [
        {
          label: "常规：1,2,3,4",
          value: "1,2,3,4",
          explanation: "没有 0，product=24，直接 24/nums[i]，结果 [24,12,8,6]。"
        },
        {
          label: "边界：0,1,2,3",
          value: "0,1,2,3",
          explanation: "一个 0，product=6：零位是 6，其余是 0，结果 [6,0,0,0]。"
        },
        {
          label: "反直觉：0,0,2,3",
          value: "0,0,2,3",
          explanation: "两个 0：所有位置都含 0，结果 [0,0,0,0]，除法分支全部走 zeros>1。"
        }
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，例如：0,1,2,3",
        placeholder: "例如: 0,1,2,3",
        example: "0,1,2,3",
        limits: "2~12 个 -30~30 的整数；空串、非整数、超长输入会返回温和错误"
      },
      parseInput,
      code: {
        py: `def product_by_division(nums):
    zeros = 0
    product = 1
    for x in nums:
        if x == 0:
            zeros += 1
        else:
            product *= x
    ans = [0] * len(nums)
    for i, x in enumerate(nums):
        if zeros > 1:
            ans[i] = 0
        elif zeros == 1:
            ans[i] = product if x == 0 else 0
        else:
            ans[i] = product // x
    return ans`,
        js: `function productByDivision(nums) {
  let zeros = 0;
  let product = 1;
  for (const x of nums) {
    if (x === 0) zeros += 1;
    else product *= x;
  }
  const ans = new Array(nums.length).fill(0);
  for (let i = 0; i < nums.length; i += 1) {
    const x = nums[i];
    if (zeros > 1) ans[i] = 0;
    else if (zeros === 1) ans[i] = x === 0 ? product : 0;
    else ans[i] = product / x;
  }
  return ans;
}`
      },
      lineNotes: {
        py: {
          "1": "函数定义：除法写法的完整分支。",
          "2": "zeros 统计 0 的个数。",
          "3": "product 只累乘非零元素。",
          "4": "遍历数组。",
          "5": "遇到 0。",
          "6": "只增加零计数。",
          "8": "非零才乘进 product。",
          "9": "答案先初始化为 0。",
          "10": "逐位决定答案。",
          "11": "至少两个 0：所有位置都是 0。",
          "12": "直接写 0。",
          "13": "恰好一个 0。",
          "14": "零位拿 product，非零位拿 0。",
          "15": "没有 0。",
          "16": "总乘积除以自己。",
          "17": "返回答案。"
        },
        js: {
          "1": "函数定义：除法写法的完整分支。",
          "2": "zeros 统计 0 的个数。",
          "3": "product 只累乘非零元素。",
          "4": "遍历数组。",
          "5": "遇到 0 时只增加计数，否则乘入 product。",
          "8": "答案初始化为 0。",
          "9": "逐位填答案。",
          "11": "至少两个 0：答案为 0。",
          "12": "恰好一个 0：零位拿 product，其余拿 0。",
          "13": "没有 0：可以直接除。",
          "15": "返回答案。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：product 始终是非零元素的乘积，zeros 是已扫描到的 0 的个数。",
      quizPromptCount: 1,
      ariaLabel: "除法对照动画舞台：辅助行显示 zeros 与 product，答案行逐位展示三种分支。"
    }
  ],

  pitfalls: [
    {
      title: "先乘后写，把 nums[i] 自己算进去了",
      badHtml: "<p>错误做法：先执行 prefix *= nums[i]，再写 ans[i] = prefix，结果 ans[i] 包含自身。</p>",
      goodHtml: "<p>正确做法：先写 ans[i] = prefix，再更新 prefix。</p>",
      badCode: "for (let i = 0; i < n; i += 1) {\n  prefix *= nums[i];\n  ans[i] = prefix;\n}",
      goodCode: "for (let i = 0; i < n; i += 1) {\n  ans[i] = prefix;\n  prefix *= nums[i];\n}",
      why: "ans[i] 的定义是“除自己外”，更新后的 prefix 恰好包含 nums[i]，顺序反了就多乘了一个自己。"
    },
    {
      title: "后缀变量忘记更新，右侧乘积重复",
      badHtml: "<p>错误做法：后缀循环里只写 ans[i] *= suffix，却没有 suffix *= nums[i]。</p>",
      goodHtml: "<p>正确做法：每轮结束后更新 suffix，让下一轮包含当前元素。</p>",
      badCode: "let suffix = 1;\nfor (let i = n - 1; i >= 0; i -= 1) {\n  ans[i] *= suffix;\n}",
      goodCode: "let suffix = 1;\nfor (let i = n - 1; i >= 0; i -= 1) {\n  ans[i] *= suffix;\n  suffix *= nums[i];\n}",
      why: "suffix 必须表示 nums[i+1..n-1]，不把 nums[i] 乘进去，下一轮就会漏掉它。"
    },
    {
      title: "除法写法不特判 0",
      badHtml: "<p>错误做法：直接 ans[i] = total / nums[i]，遇到 0 会得到 Infinity 或 NaN。</p>",
      goodHtml: "<p>正确做法：先数 0 的个数，再按 0 个、1 个、多个分支处理。</p>",
      badCode: "const total = nums.reduce((a, b) => a * b, 1);\nconst ans = nums.map((x) => total / x);",
      goodCode: "// 先统计 zeros 与 product，再按三种情况填 ans\nif (zeros > 1) ans[i] = 0;\nelse if (zeros === 1) ans[i] = x === 0 ? product : 0;\nelse ans[i] = product / x;",
      why: "0 不能做除数；而且总乘积为 0 后，无法区分是哪一个 0 造成的。"
    }
  ],

  interview: [
    {
      question: "如果面试官要求只能用 O(1) 额外空间（输出数组不算），你会怎么解释？",
      answer:
        "把 ans 当作前缀数组使用：第一遍直接写 ans[i]=prefix；第二遍只维护一个 suffix 整数，从右往左把 ans[i] 乘上 suffix。除输出数组外只用了 prefix、suffix 与下标，空间 O(1)。",
      followUp: "如果连输出数组也不能用，还能做到 O(1) 吗？"
    },
    {
      question: "乘积溢出怎么办？",
      answer:
        "题目保证结果在 32 位内，所以本题可以直接用普通整数。若数值更大，可以用 BigInt，或按面试官要求只返回模某个数的结果；关键是前缀后缀的分解不依赖具体数值类型。",
      followUp: "在 JS 里什么时候需要 BigInt？"
    },
    {
      question: "如果数组里有多个 0，前缀后缀写法需要特判吗？",
      answer:
        "不需要。0 只在“被排除”的那一项之外出现：若唯一 0 在 i，ans[i] 是其余元素乘积，其它位置都含这个 0；若有多个 0，每个位置排除自己后仍含至少一个 0，答案自然全为 0。",
      followUp: "为什么除法写法反而更复杂？"
    }
  ],

  quiz: [
    {
      question: "前缀阶段写入 ans[i] 的值是什么？",
      options: ["nums[0..i-1] 的乘积", "nums[0..i] 的乘积", "nums[i+1..n-1] 的乘积"],
      answerIndex: 0,
      explanation: "必须先写后乘，ans[i] 才只含左侧元素。"
    },
    {
      question: "后缀阶段每轮的正确顺序是？",
      options: ["先 ans[i] *= suffix，再 suffix *= nums[i]", "先 suffix *= nums[i]，再 ans[i] *= suffix", "只更新 suffix"],
      answerIndex: 0,
      explanation: "先乘进答案再更新，保证 suffix 表示 i 右侧的元素。"
    },
    {
      question: "数组 [0,0,2,3] 的答案是什么？",
      options: ["[0,0,0,0]", "[6,6,0,0]", "[0,0,6,6]"],
      answerIndex: 0,
      explanation: "有两个 0，任何位置排除自己后仍含一个 0，所以全为 0。"
    },
    {
      question: "该算法的时间与额外空间复杂度是？",
      options: ["O(n) 时间、O(1) 额外空间", "O(n²) 时间、O(1) 空间", "O(n log n) 时间、O(n) 空间"],
      answerIndex: 0,
      explanation: "两遍线性扫描，只用两个累乘变量。"
    }
  ],

  relatedProblems: [
    { id: "lc0560", reason: "和为 K 的子数组同样用前缀和差值，只是把乘积换成了加法与计数。" },
    { id: "lc0041", reason: "另一道要求原地/低额外空间的数组题，都用下标与值之间的关系做文章。" },
    { id: "lc0189", reason: "轮转数组也强调原地修改与区间顺序，可与本题的空间优化思路对照。" }
  ],

  relatedTopicIds: ["02-array-two-pointers", "06-hash-table"]
};

export default PROBLEM_DATA;
