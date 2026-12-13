/* ==========================================================================
   05-monotonic-stack.js — 专题 05：单调栈与单调队列
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "05-monotonic-stack",
  order: 5,
  title: "单调栈与单调队列",
  subtitle: "利用单调递增/递减单序，高效解决区间最值、最大矩形等问题",
  level: "核心",
  estimatedTime: "60 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：装车重量 vs 滑动窗口最大值</p>
    <p>
      单调栈像是一排<span class="keyterm">递减的重物</span>：新来的东西如果比栈顶大，把较小的弹出来，保持顺序不变。这就像装车时只保留重货，轻的自动被压下去；而单调队列则像<span class="keyterm">滑动窗口</span>：保持队头永远是当前窗口的最大值，旧的落后自动出队。
    </p>
    <ul>
      <li><strong>单调递减栈</strong>：每次新元素进栈前，把栈顶比它小的弹出。求“上一个比我大的元素”等价于“栈顶弹出后的新顶”。</li>
      <li><strong>单调递增栈</strong>：每次新元素进栈前，把栈顶比它大的弹出。常用于柱状图最大矩形——柱子高度就是“高”，宽度由下标差决定。</li>
      <li><strong>滑动窗口队列</strong>：队头永远是当前窗口的最大值。新元素进队前把队尾比它小的砍掉；窗口滑动时若队头已过期就弹出。始终保持队列单调递减。</li>
    </ul>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 误区：用普通数组当栈/队列进行单调维护</div>
        <div class="compare-body">
          <ul>
            <li>直接用 <code>arr.push()</code> / <code>arr.shift()</code> 在头部删除的做法，每次 <code>shift</code> 都要把后面所有元素前移，退化成 <strong>O(n)</strong> 单次操作。</li>
            <li>柱状图最大矩形如果不使用单调栈而暴力枚举每个高度 × 每个宽度，时间复杂度达到 <strong>O(n²)</strong>，完全失去单调栈的优势。</li>
            <li>滑动窗口最大值如果每次都重新遍历窗口内的 k 个元素求最大值，也是 O(n·k) 而非 O(n)。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“比我小的出去 / 超时的自然退</strong>；<strong>队头过期及时弹</strong>，单次操作才是真 O(1)！</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 正确实践：单调单序 + O(1) 入出</div>
        <div class="compare-body">
          <ul>
            <li>单调栈中每个元素最多进栈一次、出栈一次，总操作次数最多 2n，均摊每次 O(1)。</li>
            <li>单调队列维护单调递减序列，新元素进队前砍掉队尾更小的，保证队头永远是窗口最大。</li>
            <li>出队时检查队头下标是否已超出窗口范围，是则弹出，否则保持不变。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“最近相关性 / 滑动最大</strong>想单调；<strong>柱状图最大</strong>想单调递增栈。</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "单调栈/单调队列原理示意",
    instruction: "切换“单调递减栈 / 单调递增栈 / 滑动窗口队列”，点击热点了解核心维护规则。",
    modes: [
      {
        id: "mono-stack-dec",
        label: "单调递减栈",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="单调递减栈原理图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="stack-items" tabindex="0">
              <g transform="translate(200, 180)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">50</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">40</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">30</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">20</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">10</text>
              </g>
              <text x="200" y="160" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">top</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="450" y="18" width="260" height="120" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="450" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)">单调递减栈规则</text>
              <text x="480" y="70" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">新元素进栈前：</text>
              <text x="480" y="90" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">把栈顶比它小的全部弹出</text>
              <text x="480" y="110" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">保持栈永远递减</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "stack-items",
            title: "单调递减栈中的元素",
            detail: "栈底是最大的元素，栈顶是最小的。每当有一个新元素要入栈，先把所有比它小的栈顶元素弹出，这样栈就永远保持递减顺序。这样做的好处是，栈顶永远是当前区间的「候选答案」（比如最近比当前元素大的最近距离）。",
          },
          {
            id: "rule",
            title: "核心维护规则",
            detail: "1. 新元素来临前，while 栈不为栈顶元素 < 新元素，弹出栈顶。\n2. 将新元素压入栈顶。\n3. 栈始终保持递减（从栈底到栈顶）。",
          },
        ],
      },
      {
        id: "mono-stack-inc",
        label: "单调递增栈",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="单调递增栈原理图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="stack-items" tabindex="0">
              <g transform="translate(200, 180)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">0</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">1</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">3</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">2</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">5</text>
              </g>
              <text x="200" y="160" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">top</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="450" y="18" width="260" height="120" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="450" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)">单调递增栈规则</text>
              <text x="480" y="70" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">新元素进栈前：</text>
              <text x="480" y="90" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">把栈顶比它大的全部弹出</text>
              <text x="480" y="110" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">保持栈永远递增</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "stack-items",
            title: "单调递增栈中的元素",
            detail: "栈底是最小的元素，栈顶是最大的。每当有一个新元素要入栈，先把所有比它大的栈顶元素弹出，这样栈就永远保持递增顺序。这样做的好处是，对于柱状图问题，栈顶的高度加上当前下标的距离可以计算出以该柱子为高的最大矩形面积。",
          },
          {
            id: "rule",
            title: "核心维护规则",
            detail: "1. 新元素来临前，while 栈不为空 且 栈顶元素 > 新元素，弹出栈顶。\n2. 将新元素压入栈顶。\n3. 栈始终保持递增（从栈底到栈顶）。",
          },
        ],
      },
      {
        id: "mono-queue",
        label: "滑动窗口单调队列",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="滑动窗口单调队列原理图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="queue-items" tabindex="0">
              <g transform="translate(230, 180)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">10</text>
                <line x1="0" y1="-20" x2="0" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="60" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="60" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">5</text>
                <line x1="60" y1="-20" x2="60" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="120" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="120" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)">3</text>
                <line x1="120" y1="-20" x2="120" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="180" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="180" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">2</text>
                <line x1="180" y1="-20" x2="180" y2="-30" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="240" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="240" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">1</text>
              </g>
              <text x="230" y="160" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">front →</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="500" y="18" width="260" height="120" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="500" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)">滑动窗口队列规则</text>
              <text x="530" y="70" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">1. 新元素进队前：</text>
              <text x="530" y="90" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">把队尾比它小的全部砍掉</text>
              <text x="530" y="110" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">保持队列单调递减</text>
              <text x="530" y="130" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">2. 队头过期检查：</text>
              <text x="530" y="150" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">若队头下标已超出窗口，弹出队头</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "queue-items",
            title: "单调递减队列中的元素",
            detail: "队头永远是当前窗口的最大值。新元素进队前，while 队尾元素 < 新元素，弹出队尾。这样可以保证队列永远单调递减。出队时如果队头的下标等于左窗口边界-1，则表示它已经过期，必须弹出。",
          },
          {
            id: "rule",
            title: "核心维护规则",
            detail: "1. 入队前：while 队列不为空 且 队尾元素 < 新元素，弹出队尾。\n2. 将新元素压入队尾。\n3. 出队时：若队头下标 < 左边界，弹出队头。\n4. 队头永远是当前窗口的最大值。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "daily-temperatures",
      title: "1. 每日温度（每日温度）",
      problemSummary:
        "给定一个整数数组 temperatures，表示每天的温度，返回一个数组 answer，其中 answer[i] 为必须经过的天数，直到出现的比 temperatures[i] 更高的温度。如果之后不存在更高的温度，则 answer[i] = 0。",
      visualizerType: "stack-queue",
      inputArray: { type: "array", items: [], pointerType: "index", pointerColor: "a" },
      presets: [
        { label: '73,74,75,71,69,72,76,73 → [1,1,4,2,1,1,0,0]', value: "73,74,75,71,69,72,76,73" },
        { label: '30,40,50,60 → [1,1,1,0]', value: "30,40,50,60" },
        { label: '60,50,40,30 → [0,0,0,0]', value: "60,50,40,30" },
      ],
      inputHint: {
        hint: "输入逗号分隔的温度整数序列（每个温度范围 0 ~ 100），如：73,74,75,71,69,72,76,73",
        placeholder: "例如: 73,74,75,71,69,72,76,73",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入逗号分隔的温度整数序列。" };
        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (parts.length === 0 || parts.length > 100) {
          return { ok: false, error: "请输入 1 到 100 个温度整数，用逗号分隔。" };
        }
        for (const p of parts) {
          const n = Number(p);
          if (isNaN(n) || n < 0 || n > 100) {
            return { ok: false, error: `温度 "${p}" 无效，请输入 0 ~ 100 之间的整数。` };
          }
        }
        return { ok: true, data: parts.map((p) => Number(p)) };
      },
      code: {
        py: [
          "def daily_temperatures(temperatures):",
          "    n = len(temperatures)",
          "    ans = [0] * n",
          "    stack = []",
          "    for i in range(n):",
          "        cur = temperatures[i]",
          "        while stack and temperatures[stack[-1]] < cur:",
          "            prev_i = stack.pop()",
          "            ans[prev_i] = i - prev_i",
          "        stack.append(i)",
          "    return ans",
        ].join("\n"),
        js: [
          "function dailyTemperatures(temperatures) {",
          "  const n = temperatures.length;",
          "  const ans = new Array(n).fill(0);",
          "  const stack = [];", // 下标，对应的温度单调递减
          "  for (let i = 0; i < n; i += 1) {",
          "    const cur = temperatures[i];",
          "    while (stack.length && temperatures[stack[stack.length - 1]] < cur) {",
          "      const prevI = stack.pop();",
          "      ans[prevI] = i - prevI;",
          "    }",
          "    stack.push(i);",
          "  }",
          "  return ans;",
          "}",
        ].join("\n"),
      },
      generateSteps(arr) {
        const n = arr.length;
        const steps = [];
        const stack = []; // stores indices, temperature is arr[idx]
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：结果数组 ans 全 0，单调栈空",
          description: `要计算每日温度需要经过的天数，直到出现更高的温度。结果数组 ans 初始全为 0，单调栈 stack 存储“下标”，对应的温度 arr[stack[idx]] 保持单调递减。`,
          codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "ans", value: `[${Array(n).fill(0).join(",")}]`, changed: true },
            { name: "stack", value: "[]", changed: true },
          ],
          visual: {
            type: "stack-queue",
            kind: "stack",
            items: [],
            pointers: [],
          },
          quizPrompt: {
            question: "每日温度问题的核心是单调递减栈，请问栈顶元素代表什么？",
            options: ["当前温度", "之前比当前温度高的温度", "之前比当前温度低的温度", "温度差"],
            answerIndex: 2,
            explanation: "单调递减栈的核心思路是：把之前比当前温度低的下标弹出计算天数差，比当前温度高的保留在栈顶。",
          }
        });

        for (let i = 0; i < n && steps.length < MAX_STEPS; i += 1) {
          const cur = arr[i];
          // check if we need to add quiz prompt for the first meaningful step
          if (stack.length > 0 && !promptAdded) {
            promptAdded = true;
            steps[steps.length - 1].quizPrompt = {
              question: `当前温度是 ${cur}，栈里存着下标 ${stack.map((idx) => arr[idx]).join(",")}（对应温度），此时应该？`,
              options: [
                "弹出栈顶元素，计算天数差",
                "把当前温度压入栈顶",
                "清空栈重新开始",
              ],
              answerIndex: 1,
              explanation: "单调递减栈的核心思路：比当前温度高的下留在栈里，比它低的弹出来计算天数差，然后把当前温度压入。",
            };
          }

          if (stack.length > 0 && steps.length < MAX_STEPS) {
            // peek at current top
            const topIdx = stack[stack.length - 1];
            const topTemp = arr[topIdx];
            steps.push({
              stepIndex: steps.length,
              title: `遍历到第 ${i + 1} 个温度 ${cur}，栈顶是 ${topTemp}`,
              description: `当前温度 ${cur} 与栈顶温度 ${topTemp} 比较。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "cur", value: String(cur), changed: true },
                { name: "stack[-1]", value: String(topTemp), changed: true },
              ],
              visual: {
                type: "stack-queue",
                kind: "stack",
                items: stack.map((idx) => ({
                  value: `(${idx})${arr[idx]}`,
                  state: idx === topIdx ? "active" : "idle",
                })),
                pointers: [{ index: i, name: "ch", color: "a" }],
              },
            });
          }

          // now process the while loop
          const processWhile = () => {
            if (stack.length === 0) return false;

            const topIdx = stack[stack.length - 1];
            const topTemp = arr[topIdx];

            if (topTemp < cur) {
              const prevIdx = stack.pop();
              const days = i - prevIdx;
              steps.push({
                stepIndex: steps.length,
                title: `栈顶 ${topTemp} < ${cur}，弹出下标 ${prevIdx}，答案 ${prevIdx} → ${days}`,
                description: `因为 ${topTemp} 比当前 ${cur} 低，所以第 ${prevIdx + 1} 天到今天过去了 ${days} 天才遇到更高温度。`,
                codeLines: { py: [5, 6], js: [5, 6] },
                variables: [
                  { name: "prev_i", value: String(prevIdx), changed: true },
                  { name: "days", value: String(days), changed: true },
                  { name: "ans[prev_idx]", value: String(days), changed: true },
                ],
                visual: {
                  type: "stack-queue",
                  kind: "stack",
                  items: stack.map((idx) => ({
                    value: `(${idx})${arr[idx]}`,
                    state: "idle",
                  })),
                  pointers: [{ index: i, name: "ch", color: "a" }],
                },
              });
              return true;
            }
            return false;
          };

          let processed = false;
          while (processWhile() && steps.length < MAX_STEPS) {
            // continue processing
          }

          // after while loop, push current index
          steps.push({
            stepIndex: steps.length,
            title: `把当前下标 ${i} 压入单调栈`,
            description: `当前温度 ${cur} 比栈顶都高（或栈空了），把下标 ${i} 压入栈顶，保持单调递减。`,
            codeLines: { py: [7], js: [7] },
            variables: [
              { name: "stack", value: `[${stack.concat(i).join(",")}]`, changed: true },
            ],
            visual: {
              type: "stack-queue",
              kind: "stack",
              items: stack.concat(i).map((idx) => ({
                value: `(${idx})${arr[idx]}`,
                state: idx === i ? "active" : "idle",
              })),
              pointers: [{ index: i, name: "ch", color: "a" }],
            },
          });
        }

        // remaining elements in stack have no warmer day ahead
        while (stack.length > 0 && steps.length < MAX_STEPS) {
          const prevIdx = stack.pop();
          steps.push({
            stepIndex: steps.length,
            title: `栈剩下的 ${arr[prevIdx]} 后面再无更高温度，答案保持 0`,
            description: `遍历结束，栈里剩下的元素没有后面比他们高的温度，它们的答案保持为 0（已初始化）。`,
            codeLines: { py: [5], js: [5] },
            variables: [
              { name: "stack", value: `[${stack.join(",")}]`, changed: true },
            ],
            visual: {
              type: "stack-queue",
              kind: "stack",
              items: stack.map((idx) => ({
                value: `(${idx})${arr[idx]}`,
                state: "error",
              })),
            },
          });
        }

        return steps;
      },
    },
    {
      id: "largest-rectangle",
      title: "2. 柱状图中最大矩形（柱状图中最大矩形）",
      problemSummary:
        "给定一个直方图，其中每个柱子的宽度为 1，找出直方图中能形成的最大矩形面积。",
      visualizerType: "array",
      mode: "bars",
      inputArray: { type: "array", items: [], auxRows: [], barHeights: [] },
      presets: [
        { label: '2,1,5,6,2,3 → 10', value: "2,1,5,6,2,3" },
        { label: '2,4 → 4', value: "2,4" },
        { label: '1,2,3,4,5 → 9', value: "1,2,3,4,5" },
      ],
      inputHint: {
        hint: "输入逗号分隔的柱子高度整数序列（每个高度 1 ~ 100），如：2,1,5,6,2,3",
        placeholder: "例如: 2,1,5,6,2,3",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入逗号分隔的柱子高度整数序列。" };
        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (parts.length === 0 || parts.length > 100) {
          return { ok: false, error: "请输入 1 到 100 个柱子高度，用逗号分隔。" };
        }
        for (const p of parts) {
          const n = Number(p);
          if (isNaN(n) || n < 1 || n > 100) {
            return { ok: false, error: `高度 "${p}" 无效，请输入 1 ~ 100 之间的整数。` };
          }
        }
        return { ok: true, data: parts.map((p) => Number(p)) };
      },
      code: {
        py: [
          "def largest_rectangle_area(heights):",
          "    n = len(heights)",
          "    max_area = 0",
          "    stack = []",
          "    for i in range(n + 1):",
          "        cur = heights[i] if i < n else 0",
          "        while stack and cur < heights[stack[-1]]:",
          "            h = heights[stack.pop()]",
          "            w = i if not stack else i - stack[-1] - 1",
          "            max_area = max(max_area, h * w)",
          "        stack.append(i)",
          "    return max_area",
        ].join("\n"),
        js: [
          "function largestRectangleArea(heights) {",
          "  const n = heights.length;",
          "  let maxArea = 0;",
          "  const stack = [];", // indices, heights[stack] monotonic increasing
          "  for (let i = 0; i <= n; i += 1) {",
          "    const cur = heights[i] !== undefined ? heights[i] : 0;",
          "    while (stack.length && cur < heights[stack[stack.length - 1]]) {",
          "      const h = heights[stack.pop()];",
          "      const w = stack.length ? i - stack[stack.length - 1] - 1 : i;",
          "      maxArea = Math.max(maxArea, h * w);",
          "    }",
          "    stack.push(i);",
          "  }",
          "  return maxArea;",
          "}",
        ].join("\n"),
      },
      generateSteps(arr) {
        const n = arr.length;
        const steps = [];
        const stack = []; // monotonic increasing stack of indices
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：最大面积 0，单调递增栈空",
          description: `计算直方图中能形成的最大矩形面积。栈 stack 存储柱子下标，heights[stack[idx]] 保持单调递增。在 i = n 时用高度 0 作哨兵强空栈。`,
          codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "max_area", value: "0", changed: true },
            { name: "stack", value: "[]", changed: true },
          ],
          visual: {
            type: "array",
            mode: "bars",
            items: arr.map((h, idx) => ({ value: h, state: "idle", idx })),
            auxRows: [
              { title: "单调递增栈 (下标)", items: [] },
            ],
            pointers: [],
          },
        });

        // add quiz prompt for first bar that triggers a pop
        if (n >= 1 && !promptAdded) {
          promptAdded = true;
          // find first i where a pop would happen
          steps[0].quizPrompt = {
            question: `第一个会导致栈弹出的情况是当遇到比栈顶小的高度时。例如在 ${arr[0]} 之后，当遇到比它小的柱子时，栈顶的柱子可以形成矩形。你认为第一个弹出的高度是多少？`,
            options: [
              "第一个弹出的高度是 " + arr[0],
              "没有元素会被弹出",
              "第二个元素会被弹出",
            ],
            answerIndex: 0,
            explanation: "当遇到的新高度 cur < heights[stack[-1]] 时，栈顶高度 h = heights[stack.pop()] 可以作为矩形高度，宽度由当前下标 i 和新栈顶决定。",
          };
        }

        // process all i from 0 to n (including sentinel 0 at i = n)
        for (let i = 0; i <= n && steps.length < MAX_STEPS; i += 1) {
          const cur = i < n ? arr[i] : 0;

          // before pushing cur, pop all higher elements
          let didPop = false;
          while (stack.length > 0 && cur < arr[stack[stack.length - 1]]) {
            didPop = true;
            const hIdx = stack.pop();
            const h = arr[hIdx];
            const w = stack.length ? i - stack[stack.length - 1] - 1 : i;
            const area = h * w;

            // determine if we should add quiz prompt
            if (!promptAdded && arr.length > 0) {
              promptAdded = true;
              steps[steps.length].quizPrompt = {
                question: `高度 ${h} 作为矩形高度，宽度是 ${w}（从下标 0 到 ${i - 1}），面积是 ${area}。这是由哪根柱子决定的高度？`,
                options: [
                  "由下标 ${hIdx} 的柱子决定（高度 ${h}）",
                  "由区间内所有柱子的最小高度决定",
                  "由最近的左边比它高的柱子决定",
                ],
                answerIndex: 0,
                explanation: `弹出的栈顶下标 ${hIdx} 对应的高度 ${h} 加上当前索引 ${i} 与新栈顶之间的距离 ${w}，即为以该柱子为高的最大矩形面积。`,
              };
            }

            steps.push({
              stepIndex: steps.length,
              title: `高度 ${h} 出栈，计算以该高度为高的最大矩形`,
              description: `当前高度 ${cur} 比栈顶 ${h} 小，所以栈顶 ${h} 为高的最大矩形宽度是 ${w}，面积 ${area}。`,
              codeLines: { py: [5, 6, 7], js: [5, 6, 7] },
              variables: [
                { name: "h", value: String(h), changed: true },
                { name: "w", value: String(w), changed: true },
                { name: "area", value: String(area), changed: true },
              ],
              visual: {
                type: "array",
                mode: "bars",
                items: arr.map((height, idx) => ({
                  value: height,
                  state: idx === hIdx || idx === i - 1 || idx === stack[stack.length - 1] ? "active" : "idle",
                  idx,
                })),
                auxRows: [
                  { title: "单调递增栈 (下标)", items: stack.map((idx) => `(${idx})${arr[idx]}`) },
                ],
                pointers: [
                  { index: hIdx, name: "h", color: "a" },
                  { index: i, name: "cur", color: "b" },
                ],
              },
            });
          }

          // push current index (or sentinel i = n with cur = 0)
          steps.push({
            stepIndex: steps.length,
            title: `把下标 ${i}（高度 ${cur}）压入单调栈`,
            description: `保持单调递增栈的性质。如果 i = n（哨兵 0），则代表强制弹出所有剩余柱子。`,
            codeLines: { py: [8], js: [8] },
            variables: [
              { name: "stack", value: `[${stack.concat(i).join(",")}]`, changed: true },
            ],
            visual: {
              type: "array",
                mode: "bars",
                items: arr.map((height, idx) => ({
                  value: height,
                  state: idx === i || idx === stack[stack.length - 1] ? "active" : "idle",
                  idx,
                })),
                auxRows: [
                  { title: "单调递增栈 (下标)", items: stack.concat(i).map((idx) => idx === i ? `(${idx})<b>${arr[idx]}</b>` : `(${idx})${arr[idx]}`) },
                ],
                pointers: [
                  { index: i, name: "cur", color: "b" },
                ],
              },
            });
        }

        return steps;
      },
    },
    {
      id: "sliding-max",
      title: "3. 滑动窗口最大值（滑动窗口最大值）",
      problemSummary:
        "给定一个整数数组 nums 和滑动窗口大小 k，从数组左侧滑动窗口到右侧，每次向右滑动 1 位，返回每一步的窗口最大值。",
      visualizerType: "stack-queue",
      inputArray: { type: "array", items: [], windowRange: {}, kind: "deque" },
      presets: [
        { label: '1,3,-1,-3,5,3,6,7 | 3 → [3,3,5,5,6,7]', value: "1,3,-1,-3,5,3,6,7 | 3" },
        { label: '1 | 1', value: "1 | 1" },
        { label: '9,8,7,6 | 2', value: "9,8,7,6 | 2" },
      ],
      inputHint: {
        hint: "输入‘数组元素 | 窗口大小 k’，用逗号分隔元素，如：1,3,-1,-3,5,3,6,7 | 3",
        placeholder: "例如: 1,3,-1,-3,5,3,6,7 | 3",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入 ‘数组元素 | 窗口大小 k’ 格式，如：1,3,-1,-3,5,3,6,7 | 3" };
        const parts = s.split("|").map((p) => p.trim());
        if (parts.length !== 2) {
          return { ok: false, error: "格式错误，请用 ‘|’ 分隔数组和窗口大小，如：1,3,-1,-3,5,3,6,7 | 3" };
        }
        const arrStr = parts[0];
        const kStr = parts[1];

        // parse array
        const arrParts = arrStr.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (arrParts.length === 0 || arrParts.length > 100) {
          return { ok: false, error: "请输入 1 到 100 个整数作为数组元素，用逗号分隔。" };
        }
        const arr = [];
        for (const p of arrParts) {
          const n = Number(p);
          if (isNaN(n)) {
            return { ok: false, error: `元素 "${p}" 无效，请输入整数。` };
          }
          arr.push(n);
        }

        // parse k
        const k = Number(kStr);
        if (isNaN(k) || k < 1 || k > arr.length) {
          return { ok: false, error: `窗口大小 k 必须是 1 到 ${arr.length} 之间的整数。` };
        }

        return { ok: true, data: { arr, k } };
      },
      code: {
        py: [
          "def max_sliding_window(nums, k):",
          "    from collections import deque",
          "    q = deque()",
          "    ans = []",
          "    for i in range(len(nums)):",
          "        # remove out-of-window from front",
          "        if q and q[0] <= i - k:",
          "            q.popleft()",
          "        # remove smaller from back",
          "        while q and nums[q[-1]] < nums[i]:",
          "            q.pop()",
          "        q.append(i)",
          "        # start outputting when first full window is ready",
          "        if i >= k - 1:",
          "            ans.append(nums[q[0]])",
          "    return ans",
        ].join("\n"),
        js: [
          "function maxSlidingWindow(nums, k) {",
          "  const q = [];", // store indices, monotonic decreasing: nums[q[0]] is max
          "  const ans = [];",
          "  for (let i = 0; i < nums.length; i += 1) {",
          "    // remove out-of-window from front",
          "    if (q[0] <= i - k) {",
          "      q.shift();",
          "    }",
          "    // remove smaller from back",
          "    while (q.length && nums[q[q.length - 1]] < nums[i]) {",
          "      q.pop();",
          "    }",
          "    q.push(i);",
          "    // start outputting when first full window is ready",
          "    if (i >= k - 1) {",
          "      ans.push(nums[q[0]]);",
          "    }",
          "  }",
          "  return ans;",
          "}",
        ].join("\n"),
      },
      generateSteps({ arr, k }) {
        const n = arr.length;
        const steps = [];
        const deque = []; // stores indices, monotonic decreasing: arr[deque[0]] is max
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：空单调队列，结果数组空",
          description: `滑动窗口最大值问题。单调队列 deque 永远保持单调递减：队头永远是当前窗口的最大值，队尾是较小的元素即将被淘汰。`,
          codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
          variables: [
            { name: "k", value: String(k), changed: true },
            { name: "q", value: "[]", changed: true },
            { name: "ans", value: "[]", changed: true },
          ],
          visual: {
            type: "stack-queue",
            kind: "deque",
            inputArray: {
              type: "array",
              items: arr.map((v) => ({ value: v })),
              pointerType: "index",
            },
            windowRange: { start: 0, end: k - 1, label: "窗口范围" },
            auxRows: [
              { title: "单调队列 (下标)", items: [] },
            ],
          },
        });

        // add quiz prompt for first window
        if (!promptAdded && k >= 1) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `单调队列的核心规则是：新进来的元素如果比队尾大，把队尾弹出。这样队头永远是当前窗口的最大值。请问当窗口大小是 ${k} 时，第一个完整的窗口输出的最大值应该是多少？`,
            options: [
              "nums 中前 ${k} 个元素的最大值",
              "nums 中所有元素的最大值",
              "nums[0]",
            ],
            answerIndex: 0,
            explanation: "单调队列保证队头永远是当前窗口的最大值，所以每次窗口滑动一步后输出 nums[q[0]]。",
          };
        }

        for (let i = 0; i < n && steps.length < MAX_STEPS; i += 1) {
          const cur = arr[i];

          // 1. remove out-of-window from front
          if (deque.length > 0 && deque[0] <= i - k) {
            steps.push({
              stepIndex: steps.length,
              title: `下标 ${deque[0]} 已过期，从队头弹出`,
              description: `窗口左边界是 ${i - k + 1}，下标 ${deque[0]} 已经超出窗口，弹出队头。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "出队下标", value: String(deque.shift()), changed: true },
              ],
              visual: {
                type: "stack-queue",
                kind: "deque",
                inputArray: {
                  type: "array",
                  items: arr.map((v) => ({ value: v })),
                  pointerType: "index",
                },
                windowRange: { start: i - k + 1, end: i, label: "窗口范围" },
                auxRows: [
                  { title: "单调队列 (下标)", items: deque.map((idx) => `(${idx})${arr[idx]}`) },
                ],
              },
            });
          }

          // 2. remove smaller from back
          let didPop = false;
          while (deque.length > 0 && arr[deque[deque.length - 1]] < cur) {
            didPop = true;
            const poppedIdx = deque.pop();
            steps.push({
              stepIndex: steps.length,
              title: `下标 ${poppedIdx} (值 ${arr[poppedIdx]}) 被淘汰（比 ${cur} 小）`,
              description: `新元素 ${cur} 进来，比队尾 ${arr[poppedIdx]} 大，队尾元素被淘汰，保持单调递减。`,
              codeLines: { py: [6], js: [6] },
              variables: [
                { name: "出队下标", value: String(poppedIdx), changed: true },
              ],
              visual: {
                type: "stack-queue",
                kind: "deque",
                inputArray: {
                  type: "array",
                  items: arr.map((v) => ({ value: v })),
                  pointerType: "index",
                },
                windowRange: { start: i - k + 1, end: i, label: "窗口范围" },
                auxRows: [
                  { title: "单调队列 (下标)", items: deque.map((idx) => `(${idx})${arr[idx]}`) },
                ],
              },
            });
          }

          // 3. push current index
          steps.push({
            stepIndex: steps.length,
            title: `下标 ${i} (值 ${cur}) 进队`,
            description: `将下标 ${i} 压入单调队列尾部，保持单调递减顺序。`,
            codeLines: { py: [7], js: [7] },
            variables: [
              { name: "入队下标", value: String(i), changed: true },
            ],
            visual: {
              type: "stack-queue",
              kind: "deque",
              inputArray: {
                type: "array",
                items: arr.map((v) => ({ value: v })),
                pointerType: "index",
              },
              windowRange: { start: i - k + 1, end: i, label: "窗口范围" },
              auxRows: [
                { title: "单调队列 (下标)", items: deque.concat(i).map((idx) => `(${idx})${arr[idx]}`) },
              ],
            },
          });
          deque.push(i);

          // 4. output max if window is full
          if (i >= k - 1) {
            const maxVal = arr[deque[0]];
            steps.push({
              stepIndex: steps.length,
              title: `输出窗口 [${i - k + 1}..${i}] 的最大值 ${maxVal}`,
              description: `窗口已滑满，单调队列队头 ${deque[0]} 对应的值 ${maxVal} 为当前窗口最大值。`,
              codeLines: { py: [8], js: [8] },
              variables: [
                { name: "最大值", value: String(maxVal), changed: true },
              ],
              visual: {
                type: "stack-queue",
                kind: "deque",
                inputArray: {
                  type: "array",
                  items: arr.map((v) => ({ value: v })),
                  pointerType: "index",
                },
                windowRange: { start: i - k + 1, end: i, label: "窗口范围" },
                auxRows: [
                  { title: "步数对比", items: [`窗口最大值: ${maxVal}`] },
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
      title: "踩坑 1：单调栈/队列中漏掉边界条件",
      badHtml: "在柱状图最大矩形里不加哨兵高度 0，导致栈里剩余元素无法被计算面积，或者在滑动窗口里不检查队头是否过期，导致窗口范围计算错误。",
      badCode: "while stack and heights[stack[-1]] < cur:  # 漏掉了 i = n 时的强制弹出\n    ...\n# forget to handle remaining stack",
      goodHtml: "单调栈必须有明确的终止条件。柱状图问题用高度 0 作哨兵强制空栈；滑动窗口每次操作后检查队头下标是否 < 左边界，及时弹出。",
      goodCode: "for i in range(n + 1): cur = heights[i] if i < n else 0\nwhile stack and cur < heights[stack[-1]]: ...\nif q[0] <= i - k: q.popleft()",
      question: "面试追问：单调栈在求‘下一个比我大的元素’时，如果用递增栈还是递减栈？",
      answer: "求‘下一个比我大的’用递减栈（从栈底大到顶），求‘上一个比我大的’用递增栈（从栈底小到顶），视具体问题定义而定。",
    },
    {
      title: "踩坑 2：单调队列里只维护值，忘记同时维护下标",
      badHtml: "在滑动窗口最大值里只存 nums[q[-1]] 的值，没有存下标，就无法知道元素什么时候过期需要从队头弹出。",
      badCode: "while q and nums[q[-1]] < nums[i]: q.pop()  # 漏掉了下标检查\nif i >= k - 1: ans.push(nums[q[0]])  # 不知道什么时候弹出",
      goodHtml: "必须同时存下标，出队时通过比较下标 i - k + 1 判断是否过期。下标是判断窗口有效性的关键。",
      goodCode: "if q[0] <= i - k: q.popleft()\nwhile q and nums[q[-1]] < nums[i]: q.pop()\nq.append(i)",
      question: "面试追问：如果题目要求滑动窗口的最小值，单调队列该怎么维护？",
      answer: "把单调条件从 '<' 变成 '>'，保持队列单调递增：队头永远是当前窗口的最小值。其他逻辑完全一致。",
    },
  ],

  cheatsheet: [
    { name: "单调递减栈", time: "O(1) 入出", space: "O(n)", note: "每个元素最多进出一次", signals: ["每日温度", "下一个更大元素"] },
    { name: "单调递增栈", time: "O(1) 入出", space: "O(n)", note: "柱状图最大矩形", signals: ["柱状图最大矩形", "接雨水"] },
    { name: "单调递减队列", time: "O(1) 入出", space: "O(k)", note: "滑动窗口最大值", signals: ["滑动窗口最大值", "滑动窗口最小值"] },
    { name: "单调递增队列", time: "O(1) 入出", space: "O(k)", note: "滑动窗口最小值", signals: ["滑动窗口最小值"] },
  ],

  quiz: [
    {
      question: "在每日温度问题中，单调递减栈的核心思路是什么？",
      options: [
        "每次都遍历剩余数组找更高温度",
        "比当前温度低的下标弹出并计算天数差，比它高的留在栈里",
        "把所有下标压进栈，最后再一次性计算",
        "只保留温度最高的那个下标",
      ],
      answerIndex: 1,
      explanation: "单调递减栈的核心思路是：每次遍历到新温度，把栈顶比它低的下标弹出并计天数差，比它高的留在栈里，这样每个下标最多进出一次，均摊 O(1)。",
    },
    {
      question: "在柱状图最大矩形中，为什么要在循环末尾加入高度为 0 的哨兵？",
      options: [
        "为了让代码更简短",
        "强制把栈里剩余的柱子一个个弹出计算面积，相当于每个柱子的右边界都是数组末尾",
        "为了防止数组越界",
        "因为题目保证最后一定有一个高度为 0 的柱子",
      ],
      answerIndex: 1,
      explanation: "哨兵高度 0 可以保证栈里剩余的所有柱子都能被弹出并计算以其为高的最大矩形面积，右边界全部是数组末尾，漂亮地处理了边界情况。",
    },
    {
      question: "在滑动窗口最大值中，单调队列为什么要在新元素进队前把队尾比它小的元素砍掉？",
      options: [
        "为了节省内存",
        "为了保证队头永远是当前窗口的最大值，较小的元素永远不可能成为窗口最大值",
        "为了避免队列溢出",
        "因为题目要求队列必须降序",
      ],
      answerIndex: 1,
      explanation: "如果保留比新元素小的元素，它们永远排在队头前面，永远不可能是窗口最大值。砍掉它们可以让队头始终是当前窗口的真最大值。",
    },
  ],
};

export default TOPIC_DATA;