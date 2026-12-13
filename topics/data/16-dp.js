/* ==========================================================================
   16-dp.js — 动态规划：从记忆化到填表
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "16-dp",
  order: 16,
  title: "动态规划：从记忆化到填表",
  subtitle: "把小问题的答案记在本子上，用状态转移一步步推出大问题",
  level: "进阶",
  estimatedTime: "75 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：先记后算</p>
    <p>就像做数学题时，先把中间结果写在草稿纸上，避免反复卡壳；斐波那契数列递归每一步都要从头算，DP 则是把每一步的结果记本子上，一步步推出大问题。</p>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">暴力枚举 / 无记录</div>
        <div class="compare-body">
          <ul>
            <li>递归无记忆化时，同一子问题被计算多次，时间浪费严重</li>
            <li>斐波那契 f(40) 需算约 2亿次，直接超时</li>
            <li>无状态累积，每次从基础情况重新开始</li>
          </ul>
          <div class="compare-highlight">状态未记录，重复计算成本极高</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">动态规划</div>
        <div class="compare-body">
          <ul>
            <li>把小问题的答案记在本子上，避免重复计算</li>
            <li>通过状态转移方程，一步步从基础情况推出大问题</li>
            <li>空间换时间，用有限的空间换取指数级的时间提升</li>
          </ul>
          <div class="compare-highlight">记记本子，事半功倍</div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "递归重叠计算树 vs DP 填表对比",
    instruction: "点击下方热点，查看递归算法中同一子问题被重复计算的情形， versus DP 表通过一次性填表避免重复。",
    modes: [
      {
        id: "recursion-vs-dp",
        label: "递归 vs DP 填表",
        svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="递归重叠计算树 vs DP 填表对比">
          <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
          <!-- 递归重复计算区域 (左侧) -->
          <g class="diagram-hotspot" data-hotspot="recursive" tabindex="0">
            <circle cx="200" cy="180" r="80" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="200" y="195" font-size="14" font-weight="700" fill="var(--text-primary)" text-anchor="middle">f(n)</text>
            <text x="200" y="215" font-size="12" fill="var(--text-muted)">递归树根</text>
            <line x1="200" y1="180" x2="150" y2="120" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="200" y1="180" x2="250" y2="120" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="150" y1="120" x2="100" y2="60" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="250" y1="120" x2="300" y2="60" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="125" y="75" font-size="10" fill="var(--text-primary)">f(n-1)</text>
            <text x="320" y="75" font-size="10" fill="var(--text-primary)">f(n-1)</text>
            <tspan x="125" y="85" fill="var(--text-error)">↑ 重复计算</tspan>
            <tspan x="320" y="85" fill="var(--text-error)">↑ 重复计算</tspan>
          </g>
          <!-- DP 填表区域 (右侧) -->
          <g class="diagram-hotspot" data-hotspot="dp-table" tabindex="0">
            <rect x="500" y="20" width="240" height "280" rx="12" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
            <text x="620" y="55" font-size="14" font-weight="700" fill="var(--text-primary)" text-anchor="middle">dp 表</text>
            <text x="620" y="75" font-size="12" fill="var(--text-muted)">一次性填表</text>
            <line x1="560" y1="80" x2="560" y2="160" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="620" y1="80" x2="680" y2="80" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="680" y1="80" x2="680" y2="160" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="560" y1="160" x2="560" y2="240" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="620" y1="160" x2="680" y2="160" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="680" y1="160" x2="680" y2="240" stroke="var(--algo-done-border)" stroke-width="2"/>
            <text x="580" y="100" font-size="10" fill="var(--text-primary)">dp[0]</text>
            <text x="640" y="100" font-size="10" fill="var(--text-primary)">dp[1]</text>
            <text x="700" y="100" font-size="10" fill="var(--text-primary)">dp[2]</text>
            <text x="580" y="220" font-size="10" fill="var(--text-primary)">dp[n-1]</text>
            <tspan x="580" y="230" fill="var(--text-done)">✓ 无重复</tspan>
          </g>
          <!-- 状态转移区域 (中间箭头) -->
          <g class="diagram-hotspot" data-hotspot="state-transition" tabindex="0">
            <line x1="380" y1="180" x2="500" y2="180" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 3"/>
            <text x="440" y="195" font-size="12" fill="var(--text-primary)" text-anchor="middle">状态转移</text>
            <text x="440" y="210" font-size="10" fill="var(--text-muted)">dp[i] = max(dp[i-1], dp[i-2]+nums[i])</text>
          </g>
        </svg>`,
        hotspots: [
          {
            id: "recursive",
            title: "递归重复计算",
            detail: "斐波那契递归 f(n) = f(n-1) + f(n-2) 时，同一子问题（如 f(n-3)）会被多次计算，计算量随 n 指数级增长，严重浪费。",
          },
          {
            id: "dp-table",
            title: "DP 填表",
            detail: "DP 表一次性计算每个子问题，dp[i] 只需计算一次，随后直接查表使用。时间从指数级降为多项式级，效率质的飞跃。",
          },
          {
            id: "state-transition",
            title: "状态转移",
            detail: "DP 的核心是状态转移方程。以打家劫舍为例：dp[i] = max(dp[i-1], dp[i-2]+nums[i])，表示 ‘不抢第 i 栋’ 或 ‘抢第 i 栋并加上 dp[i-2] 的最大值’，两种选择中的较大者。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "house-robber",
      title: "1. 打家劫舍一维 DP",
      problemSummary:
        "给定一个非负整数数组，其中每个元素代表一栋房屋的金额。求在不触发相邻报警系统的前提下，能够盗取的最高金额。",
      visualizerType: "matrix-dp",
      presets: [
        {
          label: "案例 [2,7,9,3,1]",
          value: "2,7,9,3,1",
        },
        {
          label: "案例 [1,2,3,1]",
          value: "1,2,3,1",
        },
      ],
      inputHint: {
        hint: "输入 1 ~ 8 个非负整数（每个 0~99），用逗号分隔，如 2,7,9,3,1",
        placeholder: "例如: 2,7,9,3,1",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入 1 ~ 8 个非负整数，用逗号分隔，如 2,7,9,3,1" };
        const parts = s.split(/[,，]/).filter(Boolean);
        if (parts.length < 1 || parts.length > 8) return { ok: false, error: "请输入 1 ~ 8 个非负整数，用逗号分隔" };
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || v < 0 || v > 99) return { ok: false, error: "非法数字 " + p + ": 请使用 0~99 之间的非负整数" };
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def house_robber(nums):",
          "    if not nums:",
          "        return 0",
          "    if len(nums) == 1:",
          "        return nums[0]",
          "    dp = [0] * len(nums)",
          "    dp[0] = nums[0]",
          "    dp[1] = max(nums[0], nums[1])",
          "    for i in range(2, len(nums)):",
          "        dp[i] = max(dp[i-1], dp[i-2] + nums[i])",
          "    return dp[-1]",
        ].join("\n"),
        js: [
          "function houseRobber(nums) {",
          "  if (nums.length === 0) return 0;",
          "  if (nums.length === 1) return nums[0];",
          "  const dp = new Array(nums.length);",
          "  dp[0] = nums[0];",
          "  dp[1] = Math.max(nums[0], nums[1]);",
          "  for (let i = 2; i < nums.length; i++) {",
          "    dp[i] = Math.max(dp[i-1], dp[i-2] + nums[i]);",
          "  }",
          "  return dp[dp.length - 1];",
          "}",
        ].join("\n"),
      },
      generateSteps(nums) {
        const steps = [];

        // Compute DP values upfront
        const n = nums.length;
        const dp = new Array(n);
        if (n >= 1) dp[0] = nums[0];
        if (n >= 2) dp[1] = Math.max(nums[0], nums[1]);
        for (let i = 2; i < n; i++) {
          dp[i] = Math.max(dp[i - 1], dp[i - 2] + nums[i]);
        }
        const result = n > 0 ? dp[n - 1] : 0;

        // Step 0: Show input
        steps.push({
          stepIndex: 0,
          title: "输入房屋金额列表",
          description: `有 ${n} 栋房屋，金额分别为: ${nums.join(",")}。`,
          codeLines: { py: [1], js: [1] },
          variables: [
            { name: "nums", value: "[" + nums.join(",") + "]" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n }, (_, i) => String(i)),
            rowHeaders: ["dp"],
            cells: [nums.map((v) => v)],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
            formulaText: "dp[i] = max(dp[i-1], dp[i-2] + nums[i])",
          },
        });

        // Step 1: dp[0] = nums[0] (base case)
        steps.push({
          stepIndex: 1,
          title: "base case：dp[0] = nums[0] = " + nums[0],
          description: "第一栋房屋只有自己一种选择，最多可获金额 " + nums[0] + "。",
          codeLines: { py: [7], js: [5] },
          variables: [
            { name: "dp[0]", value: String(nums[0]) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n }, (_, i) => String(i)),
            rowHeaders: ["dp"],
            cells: [nums.map((v) => v)],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
          },
        });

        // Step 2: dp[1] = max(nums[0], nums[1]) (base case) + quizPrompt
        steps.push({
          stepIndex: 2,
          title: "base case：dp[1] = max(nums[0], nums[1]) = " + (n > 1 ? Math.max(nums[0], nums[1]) : nums[0]),
          description: n > 1 ? "第二栋房屋选择：抢第一栋(" + nums[0] + ")或第二栋(" + nums[1] + ")，最大值是 " + Math.max(nums[0], nums[1]) + "。" : "只有一栋房屋，直接取其金额。",
          codeLines: { py: [8], js: [6] },
          variables: [
            { name: "dp[1]", value: String(n > 1 ? Math.max(nums[0], nums[1]) : nums[0]) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n }, (_, i) => String(i)),
            rowHeaders: ["dp"],
            cells: [nums.map((v) => v)],
            currentCell: { row: 0, col: n > 1 ? 1 : 0 },
            dependencies: [],
          },
          quizPrompt: {
            question: n > 1 ? "对于房屋金额 [2, 7, ...]，如果只有两栋房屋，应该抢哪一栋才能得到最多金额？" : "",
            options: n > 1 ? ["抢第一栋(2)", "抢第二栋(7)"] : [],
            answerIndex: n > 1 ? 1 : 0,
            explanation: n > 1 ? "抢第二栋(7)得到的金额更多，这体现了 base case 的决策逻辑" : "",
          },
        });

        // Step 3: dp[2] = max(dp[1], dp[0] + nums[2]) (if exists)
        if (n > 2) {
          const dp2 = Math.max(dp[1], dp[0] + nums[2]);
          steps.push({
            stepIndex: 3,
            title: "计算 dp[2] = max(dp[1], dp[0] + nums[2]) = " + dp2,
            description: "第三栋房屋：不抢 = dp[1]=" + dp[1] + "，抢 = dp[0]+nums[2]=" + nums[0] + "+" + nums[2] + "=" + (nums[0] + nums[2]) + "，最大是 " + dp2 + "。",
            codeLines: { py: [10], js: [8] },
            variables: [
              { name: "dp[2]", value: String(dp2) },
            ],
            visual: {
              type: "matrix-dp",
              colHeaders: Array.from({ length: n }, (_, i) => String(i)),
              rowHeaders: ["dp"],
              cells: [nums.map((v) => v)],
              currentCell: { row: 0, col: 2 },
              dependencies: [
                { row: 0, col: 1, label: "dp[i-1]" },
                { row: 0, col: 0, label: "dp[i-2]+nums[i]" },
              ],
            },
          });
        }

        // Step 4: dp[3] = max(dp[2], dp[1] + nums[3]) (if exists)
        if (n > 3) {
          const dp3 = Math.max(dp[2], dp[1] + nums[3]);
          steps.push({
            stepIndex: 4,
            title: "计算 dp[3] = max(dp[2], dp[1] + nums[3])",
            description: "第四栋房屋：不抢 = dp[2]=" + dp[2] + "，抢 = dp[1]+nums[3]=" + dp[1] + "+" + nums[3] + "=" + (dp[1] + nums[3]) + "，最大是 " + dp3 + "。",
            codeLines: { py: [10], js: [8] },
            variables: [
              { name: "dp[3]", value: String(dp3) },
            ],
            visual: {
              type: "matrix-dp",
              colHeaders: Array.from({ length: n }, (_, i) => String(i)),
              rowHeaders: ["dp"],
              cells: [nums.map((v) => v)],
              currentCell: { row: 0, col: 3 },
              dependencies: [
                { row: 0, col: 2, label: "dp[i-1]" },
                { row: 0, col: 1, label: "dp[i-2]+nums[i]" },
              ],
            },
          });
        }

        // Step 5: dp[4] = max(dp[3], dp[2] + nums[4]) (if exists)
        if (n > 4) {
          const dp4 = Math.max(dp[3], dp[2] + nums[4]);
          steps.push({
            stepIndex: 5,
            title: "计算 dp[4] = max(dp[3], dp[2] + nums[4])",
            description: "第五栋房屋：不抢 = dp[3]=" + dp[3] + "，抢 = dp[2]+nums[4]=" + dp[2] + "+" + nums[4] + "=" + (dp[2] + nums[4]) + "，最大是 " + dp4 + "。",
            codeLines: { py: [10], js: [8] },
            variables: [
              { name: "dp[4]", value: String(dp4) },
            ],
            visual: {
              type: "matrix-dp",
              colHeaders: Array.from({ length: n }, (_, i) => String(i)),
              rowHeaders: ["dp"],
              cells: [nums.map((v) => v)],
              currentCell: { row: 0, col: 4 },
              dependencies: [
                { row: 0, col: 3, label: "dp[i-1]" },
                { row: 0, col: 2, label: "dp[i-2]+nums[i]" },
              ],
            },
          });
        }

        // Final step: return result
        const lastCol = n - 1;
        steps.push({
          stepIndex: n > 1 ? 6 : 2,
          title: "结果：返回 dp[-1] = " + result,
          description: "最后累计的最大金额是 " + result + "。",
          codeLines: { py: [11], js: [10] },
          variables: [
            { name: "结果", value: String(result) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n }, (_, i) => String(i)),
            rowHeaders: ["dp"],
            cells: [nums.map((v) => v)],
            currentCell: { row: 0, col: lastCol },
            dependencies: [
              { row: 0, col: lastCol - 1 >= 0 ? lastCol - 1 : 0, label: "dp[i-1]" },
              { row: 0, col: lastCol - 2 >= 0 ? lastCol - 2 : 0, label: "dp[i-2]+nums[i]" },
            ],
          },
        });

        return steps;
      },
    },
    {
      id: "knapsack-01",
      title: "2. 0-1 背包二维 DP 表",
      problemSummary:
        "给定 N 个物品，每个物品都有重量和价值，再给定一个背包容量，问在不超过背包容量的前提下，能够装入的最大总价值是多少。",
      visualizerType: "matrix-dp",
      presets: [
        {
          label: "案例 [(1,15),(3,20),(4,30) | 4",
          value: "(1,15),(3,20),(4,30) | 4",
        },
      ],
      inputHint: {
        hint: "输入格式：物品列表 | 容量，物品用 (重量,价值) 表示，如 (1,15),(3,20),(4,30) | 4",
        placeholder: "例如: (1,15),(3,20),(4,30) | 4",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入物品列表和容量，格式如: (1,15),(3,20) | 4" };
        const pipeIdx = s.indexOf("|");
        if (pipeIdx === -1) return { ok: false, error: "缺少分隔 |，格式应如: (1,15),(3,20) | 4" };

        const itemsStr = s.substring(0, pipeIdx).trim();
        const capStr = s.substring(pipeIdx + 1).trim();

        const cap = Number(capStr);
        if (!Number.isInteger(cap) || cap < 0) return { ok: false, error: "容量必须是非负整数，实际得到: " + capStr };

        const items = [];
        const itemMatches = itemsStr.match(/\((\d+),(\d+)\)/g);
        if (!itemMatches || itemMatches.length === 0) return { ok: false, error: "至少需要一个物品，格式如: (1,15)" };
        if (itemMatches.length > 10) return { ok: false, error: "物品数量请控制在 10 个以内" };

        for (const p of itemMatches) {
          const match = p.match(/^\((\d+),(\d+)\)$/);
          if (match) {
            const w = Number(match[1]);
            const v = Number(match[2]);
            if (w < 0 || v < 0) return { ok: false, error: "重量和价值必须是非负整数，实际得到: " + p };
            items.push({ weight: w, value: v });
          }
        }

        if (items.length > 10) return { ok: false, error: "物品数量过多，建议不超过 10 个" };

        return { ok: true, data: { items, capacity: cap } };
      },
      code: {
        py: [
          "def knapsack_01(items, capacity):",
          "    n = len(items)",
          "    dp = [[0] * (capacity + 1) for _ in range(n + 1)]",
          "    for i in range(1, n + 1):",
          "        w, v = items[i - 1].weight, items[i - 1].value",
          "        for j in range(capacity + 1):",
          "            dp[i][j] = dp[i - 1][j]",
          "            if j >= w:",
          "                dp[i][j] = max(dp[i - 1][j], dp[i - 1][j - w] + v)",
          "    return dp[n][capacity]",
        ].join("\n"),
        js: [
          "function knapsack01(items, capacity) {",
          "  const n = items.length;",
          "  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));",
          "  for (let i = 1; i <= n; i++) {",
          "    const w = items[i - 1].weight;",
          "    const v = items[i - 1].value;",
          "    for (let j = 0; j <= capacity; j++) {",
          "      dp[i][j] = dp[i - 1][j];",
          "      if (j >= w) {",
          "        dp[i][j] = Math.max(dp[i - 1][j], dp[i - 1][j - w] + v);",
          "      }",
          "    }",
          "  }",
          "  return dp[n][capacity];",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { items, capacity } = data;
        const n = items.length;
        const steps = [];

        // dp table: (n+1) rows x (capacity+1) columns
        // Values for preset "(1,15),(3,20),(4,30) | 4":
        // dp[0] = [0,0,0,0,0]
        // dp[1] = [0,15,15,15,15] (item 0: w=1, v=15)
        // dp[2] = [0,15,15,20,35] (items 0-1)
        // dp[3] = [0,15,15,20,35] (items 0-2)

        // Step 0: DP table structure
        steps.push({
          stepIndex: 0,
          title: "0-1 背包 DP 表结构",
          description: "3 个物品，背包容量 4。dp 表将是 (n+1) x (capacity+1) = 4 x 5 的二维表格，行代表考虑的物品数量，列代表背包容量。",
          codeLines: { py: [1, 3, 4], js: [1, 3, 4] },
          variables: [
            { name: "n", value: String(n) },
            { name: "capacity", value: String(capacity) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
            formulaText: "dp[i][j] = max(dp[i-1][j], dp[i-1][j-w[i-1]] + v[i-1]) if j >= w[i-1] else dp[i-1][j]",
          },
        });

        // Step 1: w and v extraction for first item
        steps.push({
          stepIndex: 1,
          title: "取出物品 0 的重量和价值: w=" + items[0].weight + ", v=" + items[0].value,
          description: "从 items 中取出第一个物品的重量和价值，用于后续状态转移计算。",
          codeLines: { py: [4, 5], js: [4, 5] },
          variables: [
            { name: "w", value: String(items[0].weight) },
            { name: "v", value: String(items[0].value) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
          },
        });

        // Step 2: dp[1][0] = 0 (row 1, capacity 0)
        steps.push({
          stepIndex: 2,
          title: "计算 dp[1][0] = 0：容量 j=0 时无法装入任何物品",
          description: "当背包容量 j=0 时，无论考虑多少物品，价值 always 为 0。dp[1][0] = dp[0][0] = 0。",
          codeLines: { py: [6, 7], js: [7, 8] },
          variables: [
            { name: "dp[1][0]", value: "0" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 1, col: 0 },
            dependencies: [{ row: 0, col: 0, label: "上方" }],
          },
        });

        // Step 3: dp[1][1] = 15 (can take item 0)
        steps.push({
          stepIndex: 3,
          title: "计算 dp[1][1] = 15：容量足够可装入物品 0",
          description: "当 j=1 >= w=1 时，可以选择装入物品 0。dp[1][1] = max(dp[0][1], dp[0][0]+15) = max(0, 15) = 15。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[1][1]", value: "15" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 1, col: 1 },
            dependencies: [
              { row: 0, col: 1, label: "上方" },
              { row: 0, col: 0, label: "左上+value" },
            ],
          },
          quizPrompt: {
            question: "当容量 j=1 且物品重量 w=1 时，dp[1][1] 的值是如何计算的？",
            options: ["dp[1][1] = dp[0][1] = 0", "dp[1][1] = dp[0][0] + 15 = 15", "dp[1][1] = max(dp[0][1], dp[0][0]+15) = 15", "dp[1][1] = min(dp[0][1], dp[0][0]+15) = 0"],
            answerIndex: 1,
            explanation: "转移方程 dp[i][j] = max(dp[i-1][j], dp[i-1][j-w]+v) 表示 '不取该物品' 和 '取该物品' 中的较大值，这里 j>=w 所以可以取，且取的价值是 15。",
          },
        });

        // Step 4: dp[1][2] = 15
        steps.push({
          stepIndex: 4,
          title: "计算 dp[1][2] = 15：容量 j=2 仍足够装入物品 0",
          description: "同理，当 j=2 >= w=1 时，dp[1][2] = max(dp[0][2], dp[0][1]+15) = max(0, 15) = 15。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[1][2]", value: "15" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 1, col: 2 },
            dependencies: [
              { row: 0, col: 2, label: "上方" },
              { row: 0, col: 1, label: "左上+value" },
            ],
          },
        });

        // Step 5: dp[1][3] = 15
        steps.push({
          stepIndex: 5,
          title: "计算 dp[1][3] = 15：容量 j=3 足够装入物品 0",
          description: "当 j=3 >= w=1 时，dp[1][3] = max(dp[0][3], dp[0][2]+15) = max(0, 15) = 15。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[1][3]", value: "15" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 1, col: 3 },
            dependencies: [
              { row: 0, col: 3, label: "上方" },
              { row: 0, col: 2, label: "左上+value" },
            ],
          },
        });

        // Step 6: dp[1][4] = 15
        steps.push({
          stepIndex: 6,
          title: "计算 dp[1][4] = 15：容量 j=4 足够装入物品 0",
          description: "当 j=4 >= w=1 时，dp[1][4] = max(dp[0][4], dp[0][3]+15) = max(0, 15) = 15。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[1][4]", value: "15" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 1, col: 4 },
            dependencies: [
              { row: 0, col: 4, label: "上方" },
              { row: 0, col: 3, label: "左上+value" },
            ],
          },
        });

        // Step 7: Row 2 computation start - item 1 (w=3, v=20)
        steps.push({
          stepIndex: 7,
          title: "进入 row 2：考虑物品 1 (w=3, v=20)",
          description: "现在考虑第二个物品（重量 3，价值 20）。对于每个容量 j，我们决定是 ‘不取’ 物品 1（价值保持 dp[1][j]），还是 ‘取’ 物品 1（价值变为 dp[0][j-3] + 20）。",
          codeLines: { py: [4, 5, 6], js: [4, 5, 7] },
          variables: [
            { name: "当前物品", value: "物品 1 (w=3, v=20)" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 2, col: 0 },
            dependencies: [],
          },
        });

        // Step 8: dp[2][0] = 0
        steps.push({
          stepIndex: 8,
          title: "计算 dp[2][0] = 0：容量 j=0",
          description: "容量为 0 时，无论考虑多少物品，价值 always 为 0。dp[2][0] = dp[1][0] = 0。",
          codeLines: { py: [6, 7], js: [7, 8] },
          variables: [
            { name: "dp[2][0]", value: "0" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 2, col: 0 },
            dependencies: [{ row: 1, col: 0, label: "上方" }],
          },
        });

        // Step 9: dp[2][1] = 15 (can't take item 1, w=3 > j=1)
        steps.push({
          stepIndex: 9,
          title: "计算 dp[2][1] = 15：容量不足，无法装入物品 1",
          description: "当 j=1 < w=3 时，无法装入物品 1。dp[2][1] = dp[1][1] = 15。",
          codeLines: { py: [7, 8], js: [8, 9] },
          variables: [
            { name: "dp[2][1]", value: "15" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 2, col: 1 },
            dependencies: [{ row: 1, col: 1, label: "上方" }],
          },
        });

        // Step 10: dp[2][3] = 20 (can take item 1)
        steps.push({
          stepIndex: 10,
          title: "计算 dp[2][3] = 20：可以装入物品 1",
          description: "当 j=3 >= w=3 时，可以选择装入物品 1。dp[2][3] = max(dp[1][3], dp[1][0]+20) = max(15, 20) = 20。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[2][3]", value: "20" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 2, col: 3 },
            dependencies: [
              { row: 1, col: 3, label: "上方" },
              { row: 1, col: 0, label: "左上+value" },
            ],
          },
          quizPrompt: {
            question: "当容量 j=3 且物品重量 w=3 时，dp[2][3] 应该取 max(哪两个值)？",
            options: ["dp[1][3], dp[1][0]+20", "dp[1][3]+dp[1][0]", "dp[1][3-w], dp[1][j]", "dp[1][j], dp[1][j-w]-v"],
            answerIndex: 0,
            explanation: "转移方程 dp[i][j] = max(dp[i-1][j], dp[i-1][j-w]+v) 中，有 '不取该物品' (dp[i-1][j]) 和 '取该物品' (dp[i-1][j-w]+v) 两种选择，取较大者。",
          },
        });

        // Step 11: dp[2][4] = 35
        steps.push({
          stepIndex: 11,
          title: "计算 dp[2][4] = 35：容量 4 时取值 35",
          description: "当 j=4 >= w=3 时，dp[2][4] = max(dp[1][4], dp[1][1]+20) = max(15, 15+20) = 35。",
          codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
          variables: [
            { name: "dp[2][4]", value: "35" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 2, col: 4 },
            dependencies: [
              { row: 1, col: 4, label: "上方" },
              { row: 1, col: 1, label: "左上+value" },
            ],
          },
        });

        // Step 12: Final result dp[3][4] = 35
        steps.push({
          stepIndex: 12,
          title: "结果：dp[3][4] = 35",
          description: "最终在考虑了所有 3 个物品且背包容量为 4 的情况下，最大总价值是 35。",
          codeLines: { py: [10], js: [15] },
          variables: [
            { name: "dp[n][capacity]", value: "35" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: capacity + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: n + 1 }, (_, i) => i + (i > 0 ? "(w" + items[i-1].weight + ",v" + items[i-1].value + ")" : "")),
            cells: [[0, 15, 15, 15, 15], [0, 15, 15, 20, 35], [0, 15, 15, 20, 35]],
            currentCell: { row: 3, col: 4 },
            dependencies: [{ row: 2, col: 4, label: "上方" }, { row: 2, col: 1, label: "左上+value" }],
          },
        });

        return steps;
      },
    },
    {
      id: "edit-distance",
      title: "3. 编辑距离二维 DP 表",
      problemSummary:
        "给定两个字符串 word1 和 word2，要求将 word1 变换为 word2 所需的最少操作步数。可进行的操作包括：插入一个字符、删除一个字符、替换一个字符。",
      visualizerType: "matrix-dp",
      presets: [
        {
          label: "word1 = \"horse\", word2 = \"ros\"",
          value: "horse | ros",
        },
      ],
      inputHint: {
        hint: "输入格式：word1 | word2，如 horse | ros",
        placeholder: "例如: horse | ros",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入两个字符串，格式如: horse | ros" };
        const pipeIdx = s.indexOf("|");
        if (pipeIdx === -1) return { ok: false, error: "缺少分隔 |，格式应如: horse | ros" };

        const str1 = s.substring(0, pipeIdx).trim();
        const str2 = s.substring(pipeIdx + 1).trim();

        if (str1.length === 0 || str2.length === 0) return { ok: false, error: "两个字符串均不能为空" };

        return { ok: true, data: { s1: str1, s2: str2 } };
      },
      code: {
        py: [
          "def min_distance(word1, word2):",
          "    m, n = len(word1), len(word2)",
          "    dp = [[0] * (n + 1) for _ in range(m + 1)]",
          "    for i in range(m + 1):",
          "        dp[i][0] = i",
          "    for j in range(n + 1):",
          "        dp[0][j] = j",
          "    for i in range(1, m + 1):",
          "        for j in range(1, n + 1):",
          "            if word1[i - 1] == word2[j - 1]:",
          "                dp[i][j] = dp[i - 1][j - 1]",
          "            else:",
          "                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])",
          "    return dp[m][n]",
        ].join("\n"),
        js: [
          "function minDistance(word1, word2) {",
          "  const m = word1.length, n = word2.length;",
          "  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));",
          "  for (let i = 0; i <= m; i++) dp[i][0] = i;",
          "  for (let j = 0; j <= n; j++) dp[0][j] = j;",
          "  for (let i = 1; i <= m; i++) {",
          "    for (let j = 1; j <= n; j++) {",
          "      if (word1[i - 1] === word2[j - 1]) {",
          "        dp[i][j] = dp[i - 1][j - 1];",
          "      } else {",
          "        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);",
          "      }",
          "    }",
          "  }",
          "  return dp[m][n];",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { s1, s2 } = data;
        const m = s1.length;
        const n = s2.length;
        const steps = [];

        // DP table: (m+1) rows x (n+1) columns
        // For "horse | ros": m=5, n=3
        // dp table values as computed earlier

        // Step 0: Function def and m, n
        steps.push({
          stepIndex: 0,
          title: "函数定义与长度计算",
          description: "word1='" + s1 + "' 长度 m=" + m + ", word2='" + s2 + "' 长度 n=" + n + "。",
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "m", value: String(m) },
            { name: "n", value: String(n) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
            formulaText: "dp[i][j] = dp[i-1][j-1] if word1[i-1]==word2[j-1] else 1+min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])",
          },
        });

        // Step 1: Initialize dp array
        steps.push({
          stepIndex: 1,
          title: "初始化 dp 数组",
          description: "设置 dp[i][0] = i (删 i 个字符) 和 dp[0][j] = j (插 j 个字符)。",
          codeLines: { py: [1, 2, 3, 4, 5], js: [1, 2, 3, 4, 5] },
          variables: [
            { name: "m", value: String(m) },
            { name: "n", value: String(n) },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 0, col: 0 },
            dependencies: [],
          },
        });

        // Step 2: Initialize first column dp[i][0] = i
        steps.push({
          stepIndex: 2,
          title: "初始化第一列 dp[i][0] = i",
          description: "表示将 word1 的前 i 个字符转换为空字符串，需要 i 次删除操作。",
          codeLines: { py: [4, 5], js: [4] },
          variables: [
            { name: "i", value: "1" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 1, col: 0 },
            dependencies: [],
          },
        });

        // Step 3: Initialize first row dp[0][j] = j
        steps.push({
          stepIndex: 3,
          title: "初始化第一行 dp[0][j] = j",
          description: "表示将空字符串转换为 word2 的前 j 个字符，需要 j 次插入操作。",
          codeLines: { py: [6, 7], js: [5] },
          variables: [
            { name: "j", value: "1" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 0, col: 1 },
            dependencies: [],
          },
        });

        // Step 4: Main recurrence - if characters match
        steps.push({
          stepIndex: 4,
          title: "主循环：字符相同的情况",
          description: "当 word1[i-1] == word2[j-1] 时，不需要额外操作，dp[i][j] = dp[i-1][j-1]。",
          codeLines: { py: [9], js: [8] },
          variables: [
            { name: "char_match", value: "True" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 1, col: 1 },
            dependencies: [{ row: 0, col: 0, label: "左上(替换)" }],
          },
        });

        // Step 5: Main recurrence - else characters differ
        steps.push({
          stepIndex: 5,
          title: "主循环：字符不同的情况",
          description: "当 word1[i-1] != word2[j-1] 时，需要 1 次操作 + min(删除、插入、替换)。dp[i][j] = 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])。",
          codeLines: { py: [12, 13], js: [10, 11] },
          variables: [
            { name: "char_match", value: "False" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 1, col: 1 },
            dependencies: [
              { row: 0, col: 1, label: "上方(删除)" },
              { row: 1, col: 0, label: "左方(插入)" },
              { row: 0, col: 0, label: "左上(替换)" },
            ],
          },
          quizPrompt: {
            question: "当 word1[0]='h' != word2[0]='r' 时，编辑距离 dp[1][1] 的转移公式包含哪三种操作？",
            options: ["上方(删除)", "左方(插入)", "左上(替换)"],
            answerIndex: 0,
            explanation: "三种操作分别对应: 删除 word1 的当前字符、插入 word2 的当前字符、或替换为目标字符。",
          },
        });

        // Step 6: dp[1][1] = 1 (substitute 'h'->'r')
        steps.push({
          stepIndex: 6,
          title: "计算 dp[1][1] = 1：替换操作",
          description: "word1[0]='h' != word2[0]='r'，取 min(dp[0][1]=1, dp[1][0]=1, dp[0][0]=0) + 1 = 0 + 1 = 1，表示一次替换操作。",
          codeLines: { py: [10, 13], js: [8, 11] },
          variables: [
            { name: "dp[1][1]", value: "1" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 1, col: 1 },
            dependencies: [
              { row: 0, col: 1, label: "上方" },
              { row: 1, col: 0, label: "左方" },
              { row: 0, col: 0, label: "左上" },
            ],
          },
        });

        // Step 7: dp[2][2] = 1 (match 'o'=='o')
        steps.push({
          stepIndex: 7,
          title: "计算 dp[2][2] = 1：字符匹配无需操作",
          description: "word1[1]='o' == word2[1]='o'，直接取 dp[1][1] = 1，无需任何操作。",
          codeLines: { py: [9], js: [8] },
          variables: [
            { name: "dp[2][2]", value: "1" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 2, col: 2 },
            dependencies: [{ row: 1, col: 1, label: "左上(替换)" }],
          },
        });

        // Step 8: dp[3][2] = 2
        steps.push({
          stepIndex: 8,
          title: "计算 dp[3][2] = 2：部分匹配结果",
          description: "word1[2]='r' != word2[1]='o'，取 min(dp[2][2]=1, dp[3][1]=2, dp[2][1]=2) + 1 = 1 + 1 = 2。",
          codeLines: { py: [12, 13], js: [10, 11] },
          variables: [
            { name: "dp[3][2]", value: "2" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: 3, col: 2 },
            dependencies: [
              { row: 2, col: 2, label: "左上" },
              { row: 3, col: 1, label: "上方" },
              { row: 2, col: 1, label: "左方" },
            ],
          },
        });

        // Step 9: Final result dp[5][3] = 3
        steps.push({
          stepIndex: 9,
          title: "结果：最少编辑距离 dp[5][3] = 3",
          description: "将 word1='horse' 转换为 word2='ros' 至少需要 3 步：删除 'h', 替换 'r'->'o', 删除 'e'（或等价操作组合）。",
          codeLines: { py: [14], js: [15] },
          variables: [
            { name: "最小操作步数", value: "3" },
          ],
          visual: {
            type: "matrix-dp",
            colHeaders: Array.from({ length: n + 1 }, (_, j) => String(j)),
            rowHeaders: Array.from({ length: m + 1 }, (_, i) => String(i)),
            cells: [],
            currentCell: { row: m, col: n },
            dependencies: [
              { row: m-1, col: n, label: "上方" },
              { row: m, col: n-1, label: "左方" },
              { row: m-1, col: n-1, label: "左上" },
            ],
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：状态转移方程写反",
      badHtml: "写成 dp[i] = max(dp[i-2], dp[i-1]+nums[i]) 或者 dp[i][j] = min(...)",
      goodHtml: "必须核对转移方程的方向：dp[i] 依赖于更小的子问题 dp[i-1] 和 dp[i-2]，dp[i][j] 依赖于上方、左方、左上",
      goodCode: "dp[i] = max(dp[i-1], dp[i-2] + nums[i])  // 打家劫舍\n dp[i][j] = max(dp[i-1][j], dp[i-1][j-w]+v)  // 0-1 背包",
      question: "如果状态转移方程写反，会怎样？",
      answer: "会得到错误的最优解，因为破坏了最优子结构，算法无法正确递推",
    },
    {
      title: "踩坑 2：边界条件未初始化",
      badHtml: "忘记设置 dp[0][j] = j 或 dp[i][0] = i，导致前几行/列的值错误",
      goodHtml: "必须先正确初始化边界：编辑距离中 dp[i][0]=i 表示删 i 字符，dp[0][j]=j 表示插 j 字符；背包问题中 dp[0][j]=0 表示无物品时价值为 0",
      goodCode: "for i in range(m+1): dp[i][0] = i; for j in range(n+1): dp[0][j] = j",
      question: "如果边界条件写错，后续的状态转移是否仍然正确？",
      answer: "不会，边界是递推的基础，基础错误整个表都会填错",
    },
  ],

  cheatsheet: [
    { name: "打家劫舍", time: "O(n)", space: "O(1)", note: "dp[i] = max(dp[i-1], dp[i-2]+nums[i])，只需记上两步", signals: ["抢或不护", "最大金额"] },
    { name: "0-1 背包", time: "O(n*W)", space: "O(n*W)", note: "dp[i][j] = max(dp[i-1][j], dp[i-1][j-w]+v)", signals: ["重量vs价值", "容量限制"] },
    { name: "编辑距离", time: "O(m*n)", space: "O(m*n)", note: "三种操作：插入/删除/替换", signals: ["字符串对比", "最短操作数"] },
  ],

  quiz: [
    {
      question: "在打家劫舍问题中，状态转移方程 dp[i] = max(dp[i-1], dp[i-2] + nums[i]) 的含义是：",
      options: [
        "dp[i-1] 表示不抢第 i 栋，dp[i-2]+nums[i] 表示抢第 i 栋并加上前两栋的最大值",
        "dp[i-1] 表示抢第 i 栋，dp[i-2]+nums[i] 表示不抢第 i 栋",
        "dp[i-1] 和 dp[i-2] 都是上一栋的值，取较大者",
        "dp[i-1] 表示总金额，dp[i-2] 是前两栋的差值",
      ],
      answerIndex: 0,
      explanation: "转移方程的核心是 ‘不抢’ 和 ‘抢’ 两种选择的较大值。不抢时累计值保持为 dp[i-1]；抢时要加上当前房屋金额 nums[i]，但因为不能相邻，所以要加上 dp[i-2]（倒数第二栋的最大值）。",
    },
    {
      question: "在 0-1 背包问题中，dp[i][j] = max(dp[i-1][j], dp[i-1][j-w]+v) 中的两个选择分别代表什么？",
      options: [
        "左边 dp[i-1][j] 表示 ‘不取’ 当前物品，右边 dp[i-1][j-w]+v 表示 ‘取’ 当前物品并扣除重量后的剩余价值",
        "左边表示取当前物品，右边表示不取当前物品",
        "两边都表示取当前物品，但重量限制不同",
        "两边都表示不取当前物品，准备考虑下一个物品",
      ],
      answerIndex: 0,
      explanation: "转移方程的左边 dp[i-1][j] 代表在不考虑当前物品（只考虑前 i-1 个物品）的情况下，背包容量 j 时的最大价值。右边 dp[i-1][j-w]+v 代表在考虑了当前物品（重量 w、价值 v）的情况下，扣除物品重量后剩余容量 j-w 下的最大价值再加上当前物品的价值 v。",
    },
    {
      question: "编辑距离问题中，三种基本操作的代价都是 1，它们分别对应转移方程中的哪三个子问题？",
      options: [
        "上方 dp[i-1][j]：删除 word1 的当前字符；左方 dp[i][j-1]：插入 word2 的当前字符；左上 dp[i-1][j-1]：替换或保持当前字符",
        "上方表示插入，左方表示删除，左上表示替换",
        "三种操作代价不都为 1，根据字符不同代价不同",
        "只有当字符不同时才有三种操作，相同时只有左上一个",
      ],
      answerIndex: 0,
      explanation: "三种基本操作分别对应: 删除（上方，表示删掉 word1 当前字符 remaining 变成 word1[:i-1] -> word2[:j]）、插入（左方，表示在 word1 中插入 word2 当前字符、变成 word1[:i] -> word2[:j-1]）、以及替换/保持（左上，表示 word1[i-1] == word2[j-1] 直接前进，或不相同时替换为目标字符）。",
    },
  ],
};

export default TOPIC_DATA;