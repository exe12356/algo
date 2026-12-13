/* ==========================================================================
   01-complexity.js — 专题 01：时间与空间复杂度
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "01-complexity",
  order: 1,
  title: "时间与空间复杂度",
  subtitle: "用增长曲线和真实步骤数，看懂代码到底快在哪、慢在哪",
  level: "基础",
  estimatedTime: "40 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：查字典 vs 逐页翻找</p>
    <p>
      想象你在一部 <strong>1000 页的厚字典</strong>里找“算法”两个字：
    </p>
    <ul>
      <li><strong>做法 A（线性扫描 O(n)）</strong>：从第 1 页开始一页页往后翻，最坏要翻 <strong>1000 次</strong>。字典加厚到 2000 页，你就要翻 2000 次。</li>
      <li><strong>做法 B（折半翻找 O(log n)）</strong>：直接翻到中间第 500 页，看拼音偏大还是偏小，每次把范围砍掉一半。1000 页最多只需 <strong>10 次</strong>；就算字典变成 <strong>10 亿页</strong>，也只需要约 <strong>30 次</strong>！</li>
    </ul>
    <p>
      <strong>大 O 复杂度</strong>不是用来算你的电脑几毫秒跑完，而是衡量<strong>“当数据规模 n 变大时，工作量增长得有多快”</strong>。面试官问复杂度，本质上是在问你的算法能不能扛住 10 倍、1000 倍的数据量。
    </p>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 直觉误区：只看“单机跑了几毫秒”</div>
        <div class="compare-body">
          <ul>
            <li>n = 10 时，O(n²) 和 O(n log n) 都不到 1 毫秒，根本看不出差距。</li>
            <li>一旦线上或面试评测把数据拉到 <code>n = 100,000</code>：O(n²) 需要 <strong>100 亿次</strong>操作（直接超时几分钟），而 O(n log n) 只需要约 <strong>166 万次</strong>（几十毫秒完成）。</li>
            <li>同样，递归代码看似“没开数组”，但每层递归都在调用栈上占空间，深度为 n 时空间复杂度就是 <strong>O(n)</strong>。</li>
          </ul>
          <div class="compare-highlight">记住经验线：现代评测机 1 秒大约能执行 <strong>10⁷ ~ 10⁸</strong> 次简单操作。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 核心直觉：看最高次项的增长趋势</div>
        <div class="compare-body">
          <ul>
            <li><strong>忽略常数与低次项</strong>：<code>3n² + 20n + 5</code> 在 n 变大后由 <code>n²</code> 主导，记作 <strong>O(n²)</strong>。</li>
            <li><strong>乘法法则（嵌套）</strong>：外层跑 n 次，内层每次跑 m 次 → <strong>O(n × m)</strong>。</li>
            <li><strong>折半即对数</strong>：每次规模乘以或除以 2（如 <code>i *= 2</code> 或二分）→ <strong>O(log n)</strong>。</li>
          </ul>
          <div class="compare-highlight">实战口诀：<strong>n ≤ 10³ 想 O(n²)；n ≤ 10⁵ 必须 O(n log n) 或 O(n)；有序/单调想 O(log n)。</strong></div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "常见代码结构与递归栈空间解剖图",
    instruction: "切换“循环嵌套 vs 折半”或“递归调用栈空间”，点击图形中的热点区域查看复杂度推导。",
    modes: [
      {
        id: "loops",
        label: "循环嵌套 vs 每次折半",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="循环嵌套与折半复杂度拆解">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="loop-single" tabindex="0">
              <rect x="42" y="42" width="210" height="128" rx="10" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="147" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">单层循环 O(n)</text>
              <text x="147" y="98" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">for i in range(n):</text>
              <text x="147" y="120" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">  ans += nums[i]</text>
              <text x="147" y="150" text-anchor="middle" font-size="12" fill="var(--algo-done-border)" class="diagram-hotspot-label">点击查看线性累加规则</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="loop-nested" tabindex="0">
              <rect x="275" y="42" width="210" height="128" rx="10" fill="var(--bg-surface)" stroke="var(--algo-swap-border)" stroke-width="2"/>
              <text x="380" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">双重嵌套 O(n²)</text>
              <text x="380" y="98" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">for i in range(n):</text>
              <text x="380" y="120" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">  for j in range(i, n):</text>
              <text x="380" y="150" text-anchor="middle" font-size="12" fill="var(--algo-swap-border)" class="diagram-hotspot-label">j 从 i 开始也是 n² 吗？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="loop-log" tabindex="0">
              <rect x="508" y="42" width="210" height="128" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="613" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">倍增 / 折半 O(log n)</text>
              <text x="613" y="98" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">step = 1</text>
              <text x="613" y="120" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">while step &lt; n: step *= 2</text>
              <text x="613" y="150" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)" class="diagram-hotspot-label">为什么不是 O(n)？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="n-scale" tabindex="0">
              <rect x="42" y="196" width="676" height="122" rx="10" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>
              <text x="380" y="226" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">当 n = 100,000 时三者工作量对比</text>
              <text x="155" y="262" text-anchor="middle" font-size="13" font-family="var(--font-mono)" fill="var(--algo-done-border)">O(n) ≈ 100,000 次</text>
              <text x="380" y="262" text-anchor="middle" font-size="13" font-family="var(--font-mono)" fill="var(--algo-swap-border)">O(n²) ≈ 5,000,000,000 次</text>
              <text x="605" y="262" text-anchor="middle" font-size="13" font-family="var(--font-mono)" fill="var(--algo-ptr-c)">O(log n) ≈ 17 次</text>
              <text x="380" y="295" text-anchor="middle" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击查看面试评测超时红线与算法选型对照</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "loop-single",
            title: "单层循环（以及并列循环）：相加取最大",
            detail: "如果代码里有两段互不嵌套的循环，第一段跑 n 次，第二段跑 2n 次，总操作数是 3n。去掉常数系数 3 后仍是 O(n)。大 O 只关心数量级，不关心跑了 1 遍还是 3 遍。",
          },
          {
            id: "loop-nested",
            title: "为什么内层 j 从 i 开始依然是 O(n²)？",
            detail: "内层执行次数分别是 n, n-1, n-2, ..., 1，这是一个等差数列，总和是 n(n+1)/2 = 0.5n² + 0.5n。忽略系数 0.5 和低次项 0.5n，主导项依然是 n²，所以严格来说仍是 O(n²)！",
          },
          {
            id: "loop-log",
            title: "每次乘 2 或除以 2 = 对数 O(log n)",
            detail: "step 依次为 1, 2, 4, 8, ..., 2ᵏ。当 2ᵏ ≥ n 时循环结束，解得 k = log₂n。只要每次把搜索空间砍掉一个固定比例（比如二分砍一半），时间就是 O(log n)。",
          },
          {
            id: "n-scale",
            title: "面试倒推法：从数据范围 n 反推目标复杂度",
            detail: "刷题看清题目给的 n 范围能直接猜出解法：\n• n ≤ 20：通常是回溯/状态压缩 O(2ⁿ) 或 O(n!)\n• n ≤ 10³：允许 O(n²)\n• n ≤ 10⁵：必须 O(n log n) 或 O(n)\n• n ≥ 10⁷：往往要 O(log n) 或 O(1) 数学公式。",
          },
        ],
      },
      {
        id: "recursion-space",
        label: "递归调用栈空间复杂度",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="递归调用栈空间复杂度图解">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="stack-depth" tabindex="0">
              <rect x="44" y="42" width="320" height="276" rx="12" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="2"/>
              <text x="204" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">单链递归：空间 O(n)</text>
              <rect x="114" y="92" width="180" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
              <text x="204" y="114" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">sum(4) 等待下层返回</text>
              <rect x="114" y="138" width="180" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
              <text x="204" y="160" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">sum(3) 等待下层返回</text>
              <rect x="114" y="184" width="180" height="34" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
              <text x="204" y="206" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">sum(2) 等待下层返回</text>
              <rect x="114" y="230" width="180" height="34" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
              <text x="204" y="252" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">sum(1) 触底返回 1</text>
              <text x="204" y="294" text-anchor="middle" font-size="12" fill="var(--accent)" class="diagram-hotspot-label">同时压在栈里的帧数 = 递归深度</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="tree-space" tabindex="0">
              <rect x="396" y="42" width="320" height="276" rx="12" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="556" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">二叉树递归：时间 O(2ⁿ) 但空间 O(n)</text>
              <circle cx="556" cy="116" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="556" y="121" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">f(4)</text>
              <line x1="542" y1="130" x2="496" y2="170" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <line x1="570" y1="130" x2="616" y2="170" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <circle cx="484" cy="184" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
              <text x="484" y="189" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">f(3)</text>
              <circle cx="628" cy="184" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <text x="628" y="189" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">f(2)</text>
              <line x1="472" y1="199" x2="444" y2="238" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <circle cx="436" cy="252" r="16" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
              <text x="436" y="257" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-primary)">f(2)</text>
              <text x="556" y="294" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)" class="diagram-hotspot-label">左边算完会退栈复用，空间只看最大深度</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "stack-depth",
            title: "为什么没写数组，空间复杂度也是 O(n)？",
            detail: "函数每递归调用一次，操作系统就要在调用栈（Call Stack）上开辟一块栈帧保存参数和返回地址。如果连续递归 n 层才触底，栈上同时存在 n 块内存，因此空间复杂度是 O(n)。",
          },
          {
            id: "tree-space",
            title: "经典面试陷阱：斐波那契递归的空间复杂度是 O(n) 还是 O(2ⁿ)？",
            detail: "是 O(n)！时间是 O(2ⁿ) 因为总节点数是指数级；但 CPU 同一时刻只沿着一条根到叶子的路径往下走，左子树算完后栈帧立刻释放给右子树复用，所以内存峰值只等于树的最大高度 n。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "growth-curves",
      title: "1. 复杂度增长曲线交互对比",
      problemSummary:
        "输入一个数据规模 n（1 ~ 50），通过步进演示观察 n 从小到大变化时，O(1)、O(log n)、O(n)、O(n log n)、O(n²) 和 O(2ⁿ) 操作次数的惊人差距。",
      visualizerType: "complexity-chart",
      presets: [
        { label: "小规模到中等 (n=16)", value: "16" },
        { label: "中等规模 (n=32)", value: "32" },
        { label: "较大规模 (n=50)", value: "50" },
      ],
      inputHint: {
        hint: "输入目标规模 n（1 到 50 之间的整数），例如：20",
        placeholder: "例如: 16",
      },
      parseInput(raw) {
        const trimmed = String(raw || "").trim();
        if (!trimmed) return { ok: false, error: "请输入 1 到 50 之间的整数 n。" };
        if (!/^\d+$/.test(trimmed)) return { ok: false, error: "格式有误：请输入纯正整数（例如 16）。" };
        const n = Number(trimmed);
        if (n < 1 || n > 50) return { ok: false, error: "超出范围：请输入 1 ~ 50 的整数以便图表清晰展示。" };
        return { ok: true, data: n };
      },
      code: {
        py: [
          "def compare_growth(n):",
          "    # 展示随着规模 n 增大，不同算法的工作量",
          "    o_1 = 1",
          "    o_log = n.bit_length()",
          "    o_n = n",
          "    o_nlogn = n * n.bit_length()",
          "    o_n2 = n * n",
          "    o_2n = 2 ** n",
          "    return o_1, o_log, o_n, o_nlogn, o_n2, o_2n",
        ].join("\n"),
        js: [
          "function compareGrowth(n) {",
          "  // 展示随着规模 n 增大，不同算法的工作量",
          "  const o1 = 1;",
          "  const oLog = Math.log2(n);",
          "  const oN = n;",
          "  const oNLogN = n * Math.log2(n);",
          "  const oN2 = n * n;",
          "  const o2N = 2 ** n;",
          "  return { o1, oLog, oN, oNLogN, oN2, o2N };",
          "}",
        ].join("\n"),
      },
      generateSteps(targetN) {
        const allCurves = ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n^2)", "O(2^n)"];
        const checkpoints = [1, 2, 4, 8, 12, 16, 24, 32, 40, 50].filter((x) => x < targetN);
        checkpoints.push(targetN);

        const steps = [];
        const midIdx = Math.floor(checkpoints.length / 2);

        for (let i = 0; i < checkpoints.length && steps.length < MAX_STEPS; i += 1) {
          const n = checkpoints[i];
          const logN = Math.round(Math.log2(n) * 10) / 10;
          const nLogN = Math.round(n * Math.log2(n));
          const n2 = n * n;
          const exp2 = Math.pow(2, n);
          const expStr = exp2 > 1e9 ? exp2.toExponential(2) : String(exp2);

          const frame = {
            stepIndex: i,
            title: i === checkpoints.length - 1 ? `到达目标规模 n = ${n}` : `观察数据规模 n = ${n}`,
            description:
              n <= 4
                ? `当 n = ${n} 时，所有复杂度几乎没有差距（O(n²) = ${n2}，O(2ⁿ) = ${expStr}），此时优化并不明显。`
                : n <= 12
                ? `当 n = ${n} 时，O(2ⁿ) 已经达到 ${expStr} 步，开始明显甩开其他曲线；而 O(log n) 只有约 ${logN} 步。`
                : `当 n = ${n} 时，O(n²) 需要 ${n2} 次操作，O(2ⁿ) 高达 ${expStr} 次早已超出坐标；而 O(log n) 仅需约 ${logN} 次！`,
            codeLines: {
              py: i === 0 ? [1, 3] : n <= 8 ? [4, 5, 6] : [7, 8, 9],
              js: i === 0 ? [1, 3] : n <= 8 ? [4, 5, 6] : [7, 8, 9],
            },
            variables: [
              { name: "n", value: String(n), changed: true },
              { name: "O(log n)", value: String(logN), changed: i > 0 },
              { name: "O(n log n)", value: String(nLogN), changed: i > 0 },
              { name: "O(n²)", value: String(n2), changed: i > 0 },
              { name: "O(2ⁿ)", value: expStr, changed: i > 0 },
            ],
            visual: {
              type: "complexity-chart",
              n,
              activeCurves: allCurves,
            },
          };

          if (i === midIdx && checkpoints.length >= 3) {
            frame.quizPrompt = {
              question: "如果某道面试题的数据规模是 n = 100,000（10⁵），下面哪种复杂度大概率会超时（TLE）？",
              options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
              answerIndex: 2,
              explanation: "n = 10⁵ 时，n² = 10¹⁰（100 亿次），远超评测机每秒 10⁸ 次的上限；而 O(n log n) ≈ 1.6×10⁶ 次可轻松通过。",
            };
          }

          steps.push(frame);
        }
        return steps;
      },
    },

    {
      id: "linear-vs-binary-steps",
      title: "2. 实战感受：线性扫描 vs 折半查找步数对比",
      problemSummary:
        "在有序数组中查找目标值（默认查找最右侧元素以体现最坏情况），对比 O(n) 逐个扫描与 O(log n) 折半查找各自实际走了多少步。",
      visualizerType: "array",
      presets: [
        { label: "16 个数找末尾 (最坏情况)", value: "16 | 16" },
        { label: "12 个数找第 10 个", value: "12 | 10" },
        { label: "8 个数找第 1 个", value: "8 | 1" },
      ],
      inputHint: {
        hint: "输入“数组长度 n | 目标值 target”（n 为 4~20，target 为 1~n），例如：16 | 16",
        placeholder: "例如: 16 | 16",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|").map((s) => s.trim());
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
          return { ok: false, error: "请使用“长度 | 目标”格式，例如：16 | 16" };
        }
        const n = Number(parts[0]);
        const target = Number(parts[1]);
        if (!Number.isInteger(n) || n < 4 || n > 20) {
          return { ok: false, error: "数组长度 n 必须是 4 ~ 20 之间的整数。" };
        }
        if (!Number.isInteger(target) || target < 1 || target > n) {
          return { ok: false, error: `目标值 target 必须是 1 ~ ${n} 之间的整数。` };
        }
        return { ok: true, data: { n, target } };
      },
      code: {
        py: [
          "def compare_search(nums, target):",
          "    # 二分查找每步把区间砍掉一半",
          "    left, right = 0, len(nums) - 1",
          "    steps = 0",
          "    while left <= right:",
          "        steps += 1",
          "        mid = (left + right) // 2",
          "        if nums[mid] == target:",
          "            return mid, steps",
          "        elif nums[mid] < target:",
          "            left = mid + 1",
          "        else:",
          "            right = mid - 1",
          "    return -1, steps",
        ].join("\n"),
        js: [
          "function compareSearch(nums, target) {",
          "  // 二分查找每步把区间砍掉一半",
          "  let left = 0, right = nums.length - 1;",
          "  let steps = 0;",
          "  while (left <= right) {",
          "    steps += 1;",
          "    const mid = (left + right) >> 1;",
          "    if (nums[mid] === target) {",
          "      return [mid, steps];",
          "    } else if (nums[mid] < target) {",
          "      left = mid + 1;",
          "    } else {",
          "      right = mid - 1;",
          "    }",
          "  }",
          "  return [-1, steps];",
          "}",
        ].join("\n"),
      },
      generateSteps({ n, target }) {
        const nums = Array.from({ length: n }, (_, i) => i + 1);
        const steps = [];
        let left = 0;
        let right = n - 1;
        let binSteps = 0;
        let linSteps = 0;
        let foundIdx = -1;

        steps.push({
          stepIndex: 0,
          title: "初始化有序数组与对比指标",
          description: `数组共有 ${n} 个有序元素 [1..${n}]，要查找 target = ${target}。下方辅助行同时统计“线性遍历假设已查步数”与“二分实际步数”。`,
          codeLines: { py: [3, 4], js: [3, 4] },
          variables: [
            { name: "target", value: String(target) },
            { name: "left", value: String(left), changed: true },
            { name: "right", value: String(right), changed: true },
            { name: "二分步数", value: "0" },
            { name: "线性需步数", value: String(target) },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: nums.map((v) => ({ value: v, state: "idle" })),
            pointers: [
              { index: left, name: "L", color: "a" },
              { index: right, name: "R", color: "b" },
            ],
            windowRange: { start: left, end: right, label: "当前候选区间" },
            auxRows: [
              { title: "对比", items: [`二分步数: 0`, `线性需要: ${target} 步`] },
            ],
          },
        });

        while (left <= right && steps.length < MAX_STEPS) {
          binSteps += 1;
          linSteps = Math.min(target, binSteps);
          const mid = Math.floor((left + right) / 2);
          const midVal = nums[mid];
          const isFirstCheck = binSteps === 1;

          const checkFrame = {
            stepIndex: steps.length,
            title: `第 ${binSteps} 次折半：检查 mid = ${mid}`,
            description: `计算中点 mid = (${left} + ${right}) // 2 = ${mid}，对应元素 nums[${mid}] = ${midVal}，与目标 ${target} 比较。`,
            codeLines: { py: [5, 6, 7, 8], js: [5, 6, 7, 8] },
            variables: [
              { name: "left", value: String(left) },
              { name: "right", value: String(right) },
              { name: "mid", value: String(mid), changed: true },
              { name: "nums[mid]", value: String(midVal), changed: true },
              { name: "二分步数", value: String(binSteps), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === mid ? "active" : idx < left || idx > right ? "idle" : "idle",
              })),
              pointers: [
                { index: left, name: "L", color: "a" },
                { index: mid, name: "mid", color: "c" },
                { index: right, name: "R", color: "b" },
              ],
              windowRange: { start: left, end: right, label: `区间长度 ${right - left + 1}` },
              auxRows: [
                { title: "步数对比", items: [`二分已用 ${binSteps} 步`, `线性找 ${target} 需 ${target} 步`] },
              ],
            },
          };

          if (isFirstCheck && midVal !== target) {
            checkFrame.quizPrompt = {
              question: `当前区间长度为 ${right - left + 1}，这一步没命中后，二分查找会排除掉多少个元素？`,
              options: ["只排除 1 个", "排除大约一半", "排除 2 个", "全部排除"],
              answerIndex: 1,
              explanation: `因为数组有序，比较 nums[mid]=${midVal} 和 ${target} 后，可以一次性安全扔掉左边或右边一整半候选元素！`,
            };
          }

          steps.push(checkFrame);

          if (midVal === target) {
            foundIdx = mid;
            steps.push({
              stepIndex: steps.length,
              title: `命中目标！二分共 ${binSteps} 步 vs 线性 ${target} 步`,
              description: `在下标 ${mid} 找到 ${target}！折半查找只用了 ${binSteps} 次比较，而从头线性扫描需要 ${target} 次。`,
              codeLines: { py: [8, 9], js: [8, 9] },
              variables: [
                { name: "结果下标", value: String(foundIdx), changed: true },
                { name: "二分总步数", value: String(binSteps) },
                { name: "线性总步数", value: String(target) },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx === mid ? "done" : "idle",
                })),
                pointers: [{ index: mid, name: "命中", color: "c" }],
                auxRows: [
                  { title: "最终对比", items: [`二分: ${binSteps} 步`, `线性: ${target} 步`] },
                ],
              },
            });
            break;
          } else if (midVal < target) {
            left = mid + 1;
            steps.push({
              stepIndex: steps.length,
              title: `${midVal} < ${target}，舍弃左半边`,
              description: `由于 nums[${mid}] = ${midVal} 比 ${target} 小，它和它左边全都不可能是答案，令 left = mid + 1 = ${left}。`,
              codeLines: { py: [10, 11], js: [10, 11] },
              variables: [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right) },
                { name: "二分步数", value: String(binSteps) },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx <= mid ? "error" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: left <= right ? { start: left, end: right, label: "剩余一半" } : undefined,
                auxRows: [
                  { title: "步数对比", items: [`二分已用 ${binSteps} 步`, `线性仍需 ${target} 步`] },
                ],
              },
            });
          } else {
            right = mid - 1;
            steps.push({
              stepIndex: steps.length,
              title: `${midVal} > ${target}，舍弃右半边`,
              description: `由于 nums[${mid}] = ${midVal} 比 ${target} 大，它和它右边全都不可能是答案，令 right = mid - 1 = ${right}。`,
              codeLines: { py: [12, 13], js: [12, 13] },
              variables: [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
                { name: "二分步数", value: String(binSteps) },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx >= mid ? "error" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: left <= right ? { start: left, end: right, label: "剩余一半" } : undefined,
                auxRows: [
                  { title: "步数对比", items: [`二分已用 ${binSteps} 步`, `线性仍需 ${target} 步`] },
                ],
              },
            });
          }
        }
        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "误区 1：把动态数组的“偶尔扩容”当成每次都是 O(n)",
      badHtml: "认为往动态数组（Python list / JS Array）末尾 append n 次，因为扩容要拷贝旧数组，所以总时间一定是 O(n²)。",
      badCode: "# 每次都按最坏扩容拷贝 O(n) 算\n# n 次 append => 误算成 O(n²)",
      goodHtml: "动态数组采用<strong>倍增扩容（capacity × 2）</strong>，拷贝总次数是 1 + 2 + 4 + ... + n ≈ 2n，平摊到每次 append 上只有 <strong>均摊 O(1)</strong>！",
      goodCode: "# 均摊分析：n 次 append 总代价 < 3n\n# 单次均摊时间复杂度 = O(1)",
      question: "面试追问：既然动态数组 append 均摊是 O(1)，为什么在头部插入 insert(0, x) 却是 O(n)？",
      answer: "因为在头部插入元素后，后面所有 n 个已有元素都必须整体向右挪动 1 个位置，每次都会触发移动，无法通过倍增均摊掉。",
    },
    {
      title: "误区 2：递归算法不显式建数组就以为空间复杂度是 O(1)",
      badHtml: "看到递归函数里只有几个整数变量，直接回答“没有额外数据结构，空间复杂度 O(1)”。",
      badCode: "def dfs(n):\n    if n == 0: return 0\n    return n + dfs(n - 1)  # 误判为 O(1) 空间",
      goodHtml: "必须把<strong>系统调用栈的最大深度</strong>计入空间复杂度！递归深度是多少层，至少就需要 O(深度) 的栈帧空间。",
      goodCode: "# 递归深度 = n 层，调用栈同时保存 n 个栈帧\n# 时间 O(n)，空间 O(n)",
      question: "面试追问：那在二叉树中用递归做 DFS，最坏空间复杂度和平均空间复杂度分别是多少？",
      answer: "空间复杂度等于树的高度 h：平衡树时 h = O(log n)；如果二叉树退化成一条单链，h = O(n)，所以最坏空间复杂度是 O(n)。",
    },
  ],

  cheatsheet: [
    { name: "哈希/数组下标访问", time: "O(1)", space: "O(1)", note: "与数据规模无关", signals: ["直接查表", "数组下标", "数学公式"] },
    { name: "二分查找 / 树高遍历", time: "O(log n)", space: "O(1) 或 O(log n)", note: "要求有序或单调性", signals: ["有序数组", "每次砍半", "10⁹ 级别规模"] },
    { name: "单层扫描 / 双指针", time: "O(n)", space: "O(1)", note: "指针不回退", signals: ["一次遍历", "滑动窗口", "线性时间"] },
    { name: "高效排序 / 分治", time: "O(n log n)", space: "O(log n) ~ O(n)", note: "比较排序理论下界", signals: ["先排序再处理", "n ≤ 10⁵", "归并/堆/快排"] },
    { name: "双重循环 / 区间DP", time: "O(n²)", space: "O(1) ~ O(n²)", note: "n 一般不超过 3000", signals: ["所有数对", "二维表填表", "n ≤ 10³"] },
    { name: "子集 / 暴力递归搜索", time: "O(2ⁿ)", space: "O(n)", note: "指数爆炸需剪枝", signals: ["选或不选", "枚举子集", "n ≤ 20"] },
  ],

  quiz: [
    {
      question: "下面这段代码的时间复杂度是多少？\nfor i in range(n):\n    j = 1\n    while j < n:\n        j *= 2",
      options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
      answerIndex: 1,
      explanation: "外层循环执行 n 次；内层每次把 j 乘以 2，大约执行 log₂n 次。两者相乘，总复杂度为 O(n log n)。",
    },
    {
      question: "在一次算法面试中，题目给出数组长度 n 最大可达 10⁵，如果写了一个 O(n²) 解法，大概率会怎样？",
      options: ["100 毫秒内通过", "超时（TLE），因为 10¹⁰ 次操作远超 1 秒极限", "空间超限（MLE）", "比 O(n log n) 更快"],
      answerIndex: 1,
      explanation: "评测机 1 秒大约只能处理 10⁷ ~ 10⁸ 次操作，n = 10⁵ 时 O(n²) ≈ 10¹⁰ 次操作必然超时，应优化到 O(n log n) 或 O(n)。",
    },
    {
      question: "用递归计算斐波那契数列 f(n) = f(n-1) + f(n-2)（无记忆化），其空间复杂度是？",
      options: ["O(1)", "O(log n)", "O(n)", "O(2ⁿ)"],
      answerIndex: 2,
      explanation: "虽然总调用次数（时间）是 O(2ⁿ)，但递归栈在任意时刻只保存当前正在走的那一条从 f(n) 到 f(1) 的路径，最大深度为 n，所以空间复杂度是 O(n)。",
    },
    {
      question: "关于大 O 记法，以下哪句话是正确的？",
      options: [
        "O(2n + 100) 严格大于 O(n)",
        "O(n²) 算法在 n=3 时一定比 O(n) 慢",
        "大 O 描述的是规模趋于无穷时的增长率上界，忽略常数因子与低次项",
        "只要代码没有创建数组，空间复杂度就一定是 O(1)",
      ],
      answerIndex: 2,
      explanation: "大 O 表示渐进增长趋势：常数和低次项都会被省略，因此 O(2n + 100) = O(n)；且递归调用栈同样占用空间。",
    },
  ],
};

export default TOPIC_DATA;
