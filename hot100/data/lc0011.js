// LC11 - 盛最多水的容器 (Container With Most Water)
// Generated according to HOT100_SPEC.md v5.2~5.5, 6.1~6.3, 7.5, 9

const tracePy = `def max_area(height):
    left, right = 0, len(height) - 1
    ans = 0
    while left < right:
        width = right - left
        h = min(height[left], height[right])
        area = h * width
        ans = max(ans, area)
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
    return ans`;

const traceJs = `function maxArea(height) {
  let left = 0;
  let right = height.length - 1;
  let ans = 0;
  while (left < right) {
    const width = right - left;
    const h = Math.min(height[left], height[right]);
    const area = h * width;
    ans = Math.max(ans, area);
    if (height[left] < height[right]) {
      left += 1;
    } else {
      right -= 1;
    }
  }
  return ans;
}`;

const contrastPy = `def max_area_brute(height):
    best = 0
    n = len(height)
    for i in range(n):
        for j in range(i + 1, n):
            area = min(height[i], height[j]) * (j - i)
            best = max(best, area)
    return best`;

const contrastJs = `function maxAreaBrute(height) {
  let best = 0;
  const n = height.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const area = Math.min(height[i], height[j]) * (j - i);
      best = Math.max(best, area);
    }
  }
  return best;
}`;

function parseLc0011Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入高度数组，例如 1,8,6,2,5,4,8,3,7。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长，请控制在 200 个字符以内，例如 1,8,6,2,5,4,8,3,7。" };
  }
  let body = text;
  if (body.startsWith("[")) {
    try {
      const parsed = JSON.parse(body.replace(/'/g, '"'));
      if (!Array.isArray(parsed)) {
        return { ok: false, error: "JSON 格式需要是数字数组，例如 [1,8,6,2,5,4,8,3,7]。" };
      }
      body = parsed.join(",");
    } catch (e) {
      return { ok: false, error: "无法解析数组格式，请使用 1,8,6,2,5,4,8,3,7 或 [1,8,6,2,5,4,8,3,7]。" };
    }
  }
  const parts = body.split(/[\s,，]+/).filter((p) => p !== "");
  if (parts.length < 2) {
    return { ok: false, error: "至少需要 2 根柱子才能构成容器。" };
  }
  if (parts.length > 20) {
    return { ok: false, error: `柱子数量为 ${parts.length} 根，超过演示上限 20 根。` };
  }
  const height = [];
  for (let i = 0; i < parts.length; i += 1) {
    if (!/^\d+$/.test(parts[i])) {
      return { ok: false, error: `第 ${i + 1} 个高度 "${parts[i]}" 不是非负整数。` };
    }
    height.push(Number(parts[i]));
  }
  return { ok: true, data: height };
}

function traceGenerateSteps(height) {
  const steps = [];
  const n = height.length;
  let left = 0;
  let right = n - 1;
  let ans = 0;
  let round = 0;

  function push(step) {
    steps.push({
      stepIndex: steps.length,
      title: step.title,
      description: step.description,
      codeLines: step.codeLines,
      variables: step.variables,
      visual: { type: "array" },
      ...(step.quizPrompt ? { quizPrompt: step.quizPrompt } : {}),
    });
  }

  push({
    title: "初始化双指针",
    description: `height 共有 ${n} 根柱子，left=0 指向最左柱（高 ${height[0]}），right=${n - 1} 指向最右柱（高 ${height[n - 1]}），当前最大面积 ans=0。`,
    codeLines: { py: [2, 3], js: [2, 3, 4] },
    variables: [
      { name: "left", value: "0", changed: true },
      { name: "right", value: String(n - 1), changed: true },
      { name: "ans", value: "0", changed: true },
    ],
  });

  while (left < right) {
    round += 1;
    const width = right - left;
    const h = Math.min(height[left], height[right]);
    const area = h * width;
    const prevAns = ans;
    if (area > ans) ans = area;
    push({
      title: `第 ${round} 轮：计算面积 ${area}`,
      description: `第 ${round} 轮：left=${left}（高 ${height[left]}），right=${right}（高 ${height[right]}），宽度=${width}，水位=min(${height[left]}, ${height[right]})=${h}，面积=${h}×${width}=${area}；ans 从 ${prevAns} 更新为 ${ans}。`,
      codeLines: { py: [5, 6, 7, 8], js: [6, 7, 8, 9] },
      variables: [
        { name: "left", value: String(left), changed: false },
        { name: "right", value: String(right), changed: false },
        { name: "width", value: String(width), changed: true },
        { name: "h", value: String(h), changed: true },
        { name: "area", value: String(area), changed: true },
        { name: "ans", value: String(ans), changed: true },
      ],
      ...(round === 1 ? {
        quizPrompt: {
          question: `当前 left=0、right=${n - 1}，较矮的柱子高度为 ${h}，下一步应该移动哪边？`,
          options: ["移动较矮的一侧", "移动较高的一侧", "两边同时移动"],
          answerIndex: 0,
          explanation: "宽度只会变小，移动较高的一侧不可能让水位上升，只有移动较矮的一侧才有机会得到更大面积。",
        },
      } : {}),
    });
    if (height[left] < height[right]) {
      push({
        title: `移动左指针 ${left} → ${left + 1}`,
        description: `height[${left}]=${height[left]} 小于 height[${right}]=${height[right]}，保留较高右柱，左指针从 ${left} 移到 ${left + 1}，宽度将变为 ${right - left - 1}。`,
        codeLines: { py: [9, 10], js: [10, 11] },
        variables: [
          { name: "left", value: String(left + 1), changed: true },
          { name: "right", value: String(right), changed: false },
        ],
      });
      left += 1;
    } else {
      push({
        title: `移动右指针 ${right} → ${right - 1}`,
        description: `height[${right}]=${height[right]} 不大于 height[${left}]=${height[left]}，保留较高左柱，右指针从 ${right} 移到 ${right - 1}，宽度将变为 ${right - 1 - left}。`,
        codeLines: { py: [11, 12], js: [10, 13] },
        variables: [
          { name: "left", value: String(left), changed: false },
          { name: "right", value: String(right - 1), changed: true },
        ],
      });
      right -= 1;
    }
  }

  push({
    title: "双指针相遇，返回最大面积",
    description: `left=${left} 与 right=${right} 相遇，共进行 ${round} 轮比较，最终最大面积 ans=${ans}。`,
    codeLines: { py: [13], js: [16] },
    variables: [
      { name: "ans", value: String(ans), changed: true },
      { name: "rounds", value: String(round), changed: true },
    ],
  });

  return steps;
}

function contrastGenerateSteps(height) {
  const steps = [];
  const n = height.length;
  let best = 0;
  let bestPair = [0, 1];
  let count = 0;

  function push(step) {
    steps.push({
      stepIndex: steps.length,
      title: step.title,
      description: step.description,
      codeLines: step.codeLines,
      variables: step.variables,
      visual: { type: "array" },
      ...(step.quizPrompt ? { quizPrompt: step.quizPrompt } : {}),
    });
  }

  push({
    title: "初始化暴力枚举",
    description: `height 共有 ${n} 根柱子，暴力方法将枚举全部 ${(n * (n - 1)) / 2} 个柱子对，逐一计算面积并维护最大值 best=0。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "best", value: "0", changed: true },
    ],
  });

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      count += 1;
      const width = j - i;
      const h = Math.min(height[i], height[j]);
      const area = h * width;
      const improved = area > best;
      if (improved) {
        best = area;
        bestPair = [i, j];
      }
      push({
        title: `枚举 pair (${i}, ${j})：面积 ${area}`,
        description: `第 ${count} 个 pair：i=${i}（高 ${height[i]}），j=${j}（高 ${height[j]}），宽度=${width}，面积=${h}×${width}=${area}；当前最优面积 best=${best}${improved ? `，由 pair (${i}, ${j}) 刷新` : "，未超过当前最优"}。`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "area", value: String(area), changed: true },
          { name: "best", value: String(best), changed: true },
        ],
        ...(count === 1 ? {
          quizPrompt: {
            question: `第一个 pair 是 (0, 1)，面积 ${area}；接下来暴力法应该做什么？`,
            options: ["继续枚举下一个 pair", "立即返回这个面积", "移动较矮的柱子"],
            answerIndex: 0,
            explanation: "暴力法必须检查所有柱子对才能确认最大值，所以继续枚举下一个 pair。",
          },
        } : {}),
      });
    }
  }

  push({
    title: "枚举结束，返回最大面积",
    description: `共枚举 ${count} 个 pair，最优容器由 pair (${bestPair[0]}, ${bestPair[1]}) 构成，最大面积 best=${best}。`,
    codeLines: { py: [8], js: [10] },
    variables: [
      { name: "pairCount", value: String(count), changed: false },
      { name: "best", value: String(best), changed: true },
    ],
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0011",
  number: 11,
  title: "盛最多水的容器",
  difficulty: "中等",
  categoryId: "two-pointers",
  order: 5,
  oneLiner: "利用双指针从两端向中间收缩，每步移动较短的板子以寻找最大面积容器的核心思路。",

  statement: {
    descriptionHtml: "给定一个长度为 n 的整数数组 height 。数组中的每个元素代表一条在坐标原点处竖立的垂线，第 i 条垂线的两个端点坐标为 (i, 0) 和 (i, height[i])。请找出两条垂线，使得它们与 x 轴共同构成的容器容纳的水量最大。",
    examples: [
      {
        input: "height = [1,8,6,2,5,4,8,3,7]",
        output: "49",
        explanation: "输入：height = [1,8,6,2,5,4,8,3,7]\n输出：49\n解释：图中垂线代表的数组 [1,8,6,2,5,4,8,3,7]。其中第一根柱子 height[1]=8 与最后一根柱子 height[8]=7 之间形成的容器，可以容纳的最大水量为 49（底边长度 7 × min(8,7) = 7 × 7）。"
      },
      {
        input: "height = [1,1]",
        output: "1",
        explanation: "输入：height = [1,1]\n输出：1\n解释：只有两根柱子，它们之间的距离为 1，两根柱子高度均为 1，容器面积为 min(1,1) × 1 = 1。"
      }
    ],
    constraints: [
      "2 <= height.length <= 10^5：至少需要两根柱子构成容器，数组长度可达 10^5 的规模，直接枚举所有 pair 计算将耗时过久。",
      "0 <= height[i] <= 10^5：每根柱子的高度非负整数，可达到 10^5 的规模，极高的柱子会显著影响可能的最大面积，也决定了移动策略的上限。",
      "n = height.length：输入数组的长度即为柱子的数量，直接决定了可选柱子对的组合数量 C(n,2)，约束了算法的下界时间复杂度。"
    ],
    terms: [
      { term: "柱子高度 height[i]", definition: "第 i 根垂线的高度，容器水位取两根柱子高度的较小值。" },
      { term: "容器面积", definition: "两根柱子之间的水量，等于 min(height[left], height[right]) × (right - left)。" },
      { term: "双指针夹逼", definition: "left 与 right 从数组两端出发，每轮移动较矮的一侧，把 O(n²) 枚举压缩成 O(n) 扫描。" }
    ]
  },

  hints: [
    "识别题型：本题本质是在有序下标空间中寻找最大面积，不同于 '最大子段和' 的是面积受限于 min(h[i], h[j]) 且随下标距离 (j-i) 变化的双指针变种；识别为双指针问题的关键信号是 '两端夹逼' 与 '较短板子优先移动'。",
    "不变量维护：当前已扫描区间 [left, right] 内的最大可能面积始终受限于 min(height[left], height[right]) × (right - left)。每移动一步，区间长度缩短 1，但较短板子的移动可能带来更高的高度从而产生更大面积，这是本算法的核心不变量。",
    "数据结构选择：利用数组随机访问特性，双指针 left/right 从数组两端出发向中间移动，无需额外数据结构，只用常数级 left/right 变量和 ans 即可完成 O(n) 线性扫描，空间复杂度 O(1)。"
  ],

  analogyHtml: "生活类比：两位身高不同的徒步者站在两座山峰之间想接水，只有较矮那边的山峰决定了接水的上限，因此每次行动应优先尝试从较矮一边向上移动，而非较高一边，以寻找更接的水源。",

  bruteVsOptimalHtml: "暴力解法：枚举所有 C(n,2) 种柱子对，计算每对 min(height[i], height[j]) × (j-i) 的面积，时间复杂度 O(n²)。对于 n=10^5 规模输入，需进行约 5×10^9 次面积计算，完全不可接受。\n优化方案：关键观察是 '较短的板子决定了面积下限'。每步若移动较高的板子，高度仍受较低板子限制，且下标距离已缩短，不可能得到更大面积；因此每步只需移动较短板子的指针，舍弃不可能最优的柱子，将时间复杂度降至 O(n) 仅一次扫描。",

  insightHtml: "状态定义：令 left 指针指向下标 left 的柱子，right 指针指向下标 right 的柱子，当前面积 A = min(height[left], height[right]) × (right - left)。\n转移规则：每步比较 height[left] 与 height[right]，若 height[left] < height[right] 则 left++，否则 right--。\n不变量：每一步舍弃的柱子一定不可能参与形成比当前已知最大面积更大的容器，因为其高度已不足以超过当前面积的底边长度，移动它才可能发现更高的板子。\n正确性：较短板子的移动保证了不会丢失最优解，因为任意舍弃的柱子高度已不足以在剩余区间内形成更大面积，而较高板子的保留确保了下一步仍有可能获得更高的高度。",

  proofHtml: "初始化：left = 0, right = n-1，初始面积为 min(height[0], height[n-1]) × (n-1)。\n保持：每步根据 height[left] 与 height[right] 的比较移动较短板子的指针，始终维持 left < right 的有效区间，更新 ans = max(ans, 当前面积)。\n终止：循环在 left >= right 时结束，此时所有可行的柱子对已遍历，ans 即为最大可能面积。",

  walkthroughHtml: "默认预设逐数值演练（height = [1,8,6,2,5,4,8,3,7]）：\n步骤 1：left=0(height=1), right=8(height=7)，计算面积 min(1,7) × (8-0) = 1 × 8 = 8，ans = 8，因为 height[left]=1 < height[right]=7，移动 left→1。\n步骤 2：left=1(height=8), right=8(height=7)，计算面积 min(8,7) × (8-1) = 7 × 7 = 49，ans = 49（更新），因为 height[left]=8 > height[right]=7，移动 right→7。\n步骤 3：left=1(height=8), right=7(height=3)，计算面积 min(8,3) × (7-1) = 3 × 6 = 18，ans 保持 49，因为 height[left]=8 > height[right]=3，移动 right→6。\n步骤 4：left=1(height=8), right=6(height=8)，计算面积 min(8,8) × (6-1) = 8 × 5 = 40，ans 保持 49，因为 height[left]=8 ≥ height[right]=8，移动 right→5。\n步骤 5：left=1(height=8), right=5(height=4)，计算面积 min(8,4) × (5-1) = 4 × 4 = 16，ans 保持 49，因为 height[left]=8 > height[right]=4，移动 right→4。\n步骤 6：left=1(height=8), right=4(height=5)，计算面积 min(8,5) × (4-1) = 5 × 3 = 15，ans 保持 49，因为 height[left]=8 > height[right]=5，移动 right→3。\n步骤 7：left=1(height=8), right=3(height=2)，计算面积 min(8,2) × (3-1) = 2 × 2 = 4，ans 保持 49，因为 height[left]=8 > height[right]=2，移动 right→2。\n步骤 8：left=1(height=8), right=2(height=6)，计算面积 min(8,6) × (2-1) = 6 × 1 = 6，ans 保持 49，因为 height[left]=8 > height[right]=6，移动 right→1，此时 left=right=1 循环终止。最终答案 ans = 49。",

  complexity: {
    time: "O(n)：单次双指针扫描，每步移动一个指针，总共最多移动 n-1 步。",
    space: "O(1)：仅使用 left、right、ans 三个变量，不分配随输入规模增长的结构。",
    best: "O(n)：即使最先找到最优解，仍需完成一轮线性扫描。",
    worst: "O(n)：柱子高度单调递增或递减时也只需 n-1 步。",
    amortized: "O(1)：每步产生的临时面积结果都在常数时间内丢弃，摊还空间为常数。",
    reason: "每步都舍弃一定长度且高度受限的柱子，无需回溯或重复计算，单次扫描即可得到最优解。",
    prerequisites: ["数组随机访问", "双指针", "贪心收缩"],
    signals: ["两端夹逼式遍历", "较短板子优先移动策略", "无需额外堆栈或缓存"]
  },

  figures: [
    {
      id: "fig1",
      title: "双指针可视化 - 水位变化与面积演示",
      instruction: "拖动左/右挡板或点击热点查看水位高度和面积计算过程，观察较短板子移动后面积如何变化",
      caption: "左右挡板间的水面高度由较短板子高度决定，面积 = min(左高, 右高) × 宽度",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-left-right",
          label: "初始布局 - 双挡板",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><!-- 彩色柱子使用状态类，水位填充使用 Tokens 蓝色 --><g transform="translate(60, 40)"><rect x="0" y="200" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="200" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><!-- 水位填充区域 --><rect x="0" y="200" width="710" height="120" fill="var(--token-fill)" data-hotspot data-id="9" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积可视化演示</text><g data-hotspot="hs-left-start"></g><g data-hotspot="hs-right-end"></g><g data-hotspot="hs-water-level"></g><g data-hotspot="hs-area-value"></g></svg>`,
          hotspots: [
            { id: "hs-left-start", title: "左端柱子下标0", detail: "下标0对应高度 height[0]=1，位于数组最左端，作为容器的左边界，宽度从0开始随右指针递增而扩展，当前高度1是本例中最短的板子，每步移动的首选目标，舍弃它才可能发现更高的板子" },
            { id: "hs-right-end", title: "右端柱子下标8", detail: "下标8对应高度 height[8]=7，位于数组最右端，作为容器的右边界，当前高度7较左端高，是决定本轮面积下限的较高板子，移动它会缩短宽度但可能获得更高高度，舍弃较短板子才能移动它" },
            { id: "hs-water-level", title: "当前水位线", detail: "水位高度由 min(height[left], height[right]) 决定，本例步骤1中水位为 min(1,7)=1，视觉上对应柱子间填充的水面高度，面积 = 1 × (8-0) = 8 平方单位，每步移动后水位随较短板子变化" },
            { id: "hs-area-value", title: "当前面积数值", detail: "当前计算面积 min(height[left], height[right]) × (right-left)，步骤1中面积为 min(1,7) × 8 = 8，后续步骤中随着指针移动面积数值变化，最大值 49 在步骤2达成，每次更新 ans 的关键步骤" }
          ],
          beforeAfter: {
            beforeLabel: "移动前",
            afterLabel: "移动后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="200" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="200" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><rect x="0" y="200" width="710" height="120" fill="var(--token-fill)" data-hotspot data-id="9" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积可视化演示</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><!-- 移动 left→1 后：height[1]=8 成为新左端 --><rect x="0" y="200" width="60" height="-height[1]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-swap"/><rect x="80" y="200" width="80" height="-height[2]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><rect x="0" y="200" width="710" height="120" fill="var(--token-fill)" data-hotspot data-id="9" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积可视化演示</text></svg>`,
            sliderLabel: "调整挡板位置"
          },
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "mode-water-area",
          label: "水位与面积详情",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="200" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="200" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><rect x="50" y="180" width="660" height="90" fill="var(--token-fill)" data-hotspot data-id="10" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">水面高度由 min(左柱高, 右柱高) 决定</text><g data-hotspot="hs-left-height"></g><g data-hotspot="hs-right-height"></g><g data-hotspot="hs-width-distance"></g><g data-hotspot="hs-max-area"></g></svg>`,
          hotspots: [
            { id: "hs-left-height", title: "左柱高度 height[left]", detail: "left指针当前指向的柱子高度 height[left]，数值直接决定当前面积的上限，左柱高8在步骤2~7中作为较高板子锁定下限，而左柱高1在步骤1中作为最短板子限制水位，移动左指针才可能获得更高的面积" },
            { id: "hs-right-height", title: "右柱高度 height[right]", detail: "right指针当前指向的柱子高度 height[right]，同左柱共同决定 min(height[left], height[right])，右柱高7在步骤1中与左柱高1构成面积8，后续移动右指针会逐步降低或维持水位，舍弃较短板子才能移动右指针" },
            { id: "hs-width-distance", title: "下标距离 right-left", detail: "当前有效区间的宽度 right-left，数值随指针移动而单调递减，步骤1中宽度为8，步骤8中宽度缩减至1，面积受限于高度与宽度的乘积，宽度每减少1面积可能相应减少" },
            { id: "hs-max-area", title: "当前最大面积记录", detail: "全局已遍历过的最大面积 ans，初始为 0，每步计算当前面积后与 ans 比较取大者，最终 ans=49 为本例的最优解，所有中间计算的面积均小于或等于该值，是算法收敛的目标" }
          ],
          beforeAfter: {
            beforeLabel: "移动前",
            afterLabel: "移动后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="200" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="200" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><rect x="50" y="180" width="660" height="90" fill="var(--token-fill)" data-hotspot data-id="10" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">水面高度由 min(左柱高, 右柱高) 决定</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><!-- 移动 right→7 后：新的右柱高度 height[7]=3 --><rect x="0" y="200" width="60" height="-height[1]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-swap"/><rect x="80" y="200" width="80" height="-height[2]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="200" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="200" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="200" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="200" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="200" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="200" width="50" height="-height[7]" fill="var(--token-accent)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="200" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/></g><rect x="50" y="180" width="660" height="90" fill="var(--token-fill)" data-hotspot data-id="10" data-state="state-idle"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">水面高度由 min(左柱高, 右柱高) 决定</text></svg>`,
            sliderLabel: "水位调整"
          },
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
    },
    {
      id: "fig2",
      title: "双指针区间变化对比",
      instruction: "观察左右挡板移动过程中区间长度和水位的变化规律，点击热点查看每一步的具体数值",
      caption: "区间宽度 right-left 与水面高度 min(左高, 右高) 的相关变化",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-interval",
          label: "区间变化图",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="150" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="150" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="150" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="150" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="150" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="150" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="150" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="150" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="150" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><line x1="60" y1="150" x2="610" y2="150" stroke="var(--token-label)" stroke-width="2" data-hotspot data-id="11"/><line x1="60" y1="150" x2="60" y2="50" stroke="var(--token-label)" stroke-width="2" data-hotspot data-id="12"/><line x1="60" y1="50" x2="610" y2="50" stroke="var(--token-label)" stroke-width="2" data-hotspot data-id="13"/><!-- 箭头指示移动方向 --><polygon points="60,5 60,15 70,10" fill="var(--token-accent)" data-hotspot data-id="14"/><polygon points="610,5 610,15 600,10" fill="var(--token-accent)" data-hotspot data-id="15"/><text x="340" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">区间 [left, right] 变化可视化</text><g data-hotspot="hs-interval-start"></g><g data-hotspot="hs-interval-end"></g><g data-hotspot="hs-width-value"></g><g data-hotspot="hs-water-level"></g></svg>`,
          hotspots: [
            { id: "hs-interval-start", title: "区间起始 left", detail: "当前左指针下标 left，区间起点，数值0在步骤1表示容器最宽，随着右指针左移区间缩短，是计算面积的基准点，舍弃左侧柱子才可能获得更高的面积" },
            { id: "hs-interval-end", title: "区间结束 right", detail: "当前右指针下标 right，区间终点，数值8在步骤1表示容器最宽，随着左指针右移或右指针左移区间缩短，面积的关键边界，移动较短板子才能缩短区间" },
            { id: "hs-width-value", title: "当前宽度 right-left", detail: "区间的水平宽度，步骤1中宽度为8（right=8-left=0），随指针移动每减少1宽度减1，面积 = 高度 × 当前宽度，宽度每减少1面积可能相应减少" },
            { id: "hs-water-level", title: "水位高度", detail: "当前水面高度由 min(height[left], height[right]) 决定，视觉上对应柱子之间填充的水位高度，决定了在当前宽度下能盛多少水，水位高度随较短板子移动而变化" }
          ],
          beforeAfter: {
            beforeLabel: "移动前",
            afterLabel: "移动后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="150" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="150" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="150" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="150" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="150" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="150" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="150" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="150" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="150" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><line x1="60" y1="150" x2="610" y2="150" stroke="var(--token-label)" stroke-width="2"/><line x1="60" y1="150" x2="60" y2="50" stroke="var(--token-label)" stroke-width="2"/><line x1="60" y1="50" x2="610" y2="50" stroke="var(--token-label)" stroke-width="2"/><polygon points="60,5 60,15 70,10" fill="var(--token-accent)"/><polygon points="610,5 610,15 600,10" fill="var(--token-accent)"/><text x="340" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">区间 [left, right] 变化可视化</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><!-- 移动 left→1 后：新的左高度 height[1]=8 --><rect x="0" y="150" width="60" height="-height[1]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-swap"/><rect x="80" y="150" width="80" height="-height[2]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="150" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="150" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="150" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="150" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="150" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="150" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="150" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><line x1="60" y1="150" x2="610" y2="150" stroke="var(--token-label)" stroke-width="2"/><line x1="60" y1="150" x2="60" y2="50" stroke="var(--token-label)" stroke-width="2"/><line x1="60" y1="50" x2="610" y2="50" stroke="var(--token-label)" stroke-width="2"/><polygon points="60,5 60,15 70,10" fill="var(--token-accent)"/><polygon points="610,5 610,15 600,10" fill="var(--token-accent)"/><text x="340" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">区间 [left, right] 变化可视化</text></svg>`,
            sliderLabel: "调整挡板位置"
          },
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "mode-area-bar",
          label: "面积条形展示",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="120" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="120" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="120" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="120" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="120" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="120" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="120" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="120" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="120" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><rect x="50" y="180" width="660" height="30" fill="var(--token-fill)" data-hotspot data-id="9"/><!-- 最大面积高亮 --><rect x="150" y="130" width="49" height="10" fill="var(--token-accent)" data-hotspot data-id="10"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积随高度和宽度变化</text><g data-hotspot="hs-bar-height-left"></g><g data-hotspot="hs-bar-height-right"></g><g data-hotspot="hs-max-area-bar"></g><g data-hotspot="hs-area-formula"></g></svg>`,
          hotspots: [
            { id: "hs-bar-height-left", title: "左柱高度 bar", detail: "左柱在面积条形图中的高度表示，数值 height[0]=1 表示最短板子，高度直接对应面积的下限，柱子越高可能的面积越大，柱高决定面积下限" },
            { id: "hs-bar-height-right", title: "右柱高度 bar", detail: "右柱在面积条形图中的高度表示，数值 height[8]=7 表示较高板子，同左柱共同决定 min(h[l],h[r]) 的下限，右柱高度共同决定面积下限" },
            { id: "hs-max-area-bar", title: "最大面积 bar 高亮", detail: "当前已发现的最大面积 ans=49 在条形图中对应的高度位置，长度 49 表示面积数值，其他较小面积在同一图中显示为较短的条形，最大面积标记为收敛目标" },
            { id: "hs-area-formula", title: "面积公式说明", detail: "面积 = min(左柱高, 右柱高) × (右下标-左下标)，公式中 min() 为关键限制因子，乘数为区间宽度，两者共同决定最终面积大小，min() 为面积的瓶颈因子" }
          ],
          beforeAfter: {
            beforeLabel: "移动前",
            afterLabel: "移动后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><rect x="0" y="120" width="60" height="-height[0]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-idle"/><rect x="80" y="120" width="80" height="-height[1]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="120" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="120" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="120" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="120" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="120" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="120" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="120" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><rect x="50" y="180" width="660" height="30" fill="var(--token-fill)"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积随高度和宽度变化</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light"><g transform="translate(60, 40)"><!-- 移动后：高度变化显示新的最大面积 --><rect x="0" y="120" width="60" height="-height[1]" fill="var(--token-primary)" data-hotspot data-id="0" data-state="state-swap"/><rect x="80" y="120" width="80" height="-height[2]" fill="var(--token-secondary)" data-hotspot data-id="1" data-state="state-idle"/><rect x="180" y="120" width="40" height="-height[2]" fill="var(--token-accent)" data-hotspot data-id="2" data-state="state-idle"/><rect x="240" y="120" width="70" height="-height[3]" fill="var(--token-primary)" data-hotspot data-id="3" data-state="state-idle"/><rect x="330" y="120" width="50" height="-height[4]" fill="var(--token-secondary)" data-hotspot data-id="4" data-state="state-idle"/><rect x="400" y="120" width="60" height="-height[5]" fill="var(--token-accent)" data-hotspot data-id="5" data-state="state-idle"/><rect x="480" y="120" width="50" height="-height[6]" fill="var(--token-primary)" data-hotspot data-id="6" data-state="state-idle"/><rect x="550" y="120" width="40" height="-height[7]" fill="var(--token-secondary)" data-hotspot data-id="7" data-state="state-idle"/><rect x="610" y="120" width="30" height="-height[8]" fill="var(--token-accent)" data-hotspot data-id="8" data-state="state-idle"/><rect x="50" y="180" width="660" height="30" fill="var(--token-fill)"/><text x="355" y="340" text-anchor="middle" fill="var(--token-label)" font-size="14">面积随高度和宽度变化</text></svg>`,
            sliderLabel: "调整挡板位置"
          },
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
    }
  ],

  scenes: [
    {
      id: "scene-trace-two-pointers",
      title: "双指针收缩：每轮移动较短板",
      kind: "trace",
      visualizerType: "array",
      summary: "该场景演示盛最多水的容器的双指针主解：left 与 right 从两端夹逼，每轮计算 min(height[left], height[right]) × (right - left)，然后移动较矮的一侧。由于宽度单调减小，移动较高的一侧不可能让水位上升，因此每轮都能安全地舍弃一根柱子，把 O(n²) 的枚举压缩为 O(n) 扫描。",
      presets: [
        { label: "常规：9 根柱子", value: "1,8,6,2,5,4,8,3,7", explanation: "经典示例，最大面积为 49，由下标 1 与下标 8 的柱子构成。" },
        { label: "边界：5 根递增柱子", value: "1,2,3,4,5", explanation: "高度单调递增，每轮都移动左指针，观察宽度缩短时面积如何变化。" },
        { label: "反直觉：5 根递减柱子", value: "5,4,3,2,1", explanation: "高度单调递减，每轮都移动右指针，验证保留较高一侧的策略。" }
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数高度，如 1,8,6,2,5,4,8,3,7，也支持 JSON 数组格式。",
        placeholder: "1,8,6,2,5,4,8,3,7",
        example: "[1,8,6,2,5,4,8,3,7]",
        limits: "柱子数量 2~20，每个高度为非负整数，超出或非法输入返回 ok:false"
      },
      parseInput: parseLc0011Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: { "2": "left/right 分别指向数组两端。", "4": "只要区间还没相遇就继续收缩。", "6": "水位由较矮的柱子决定。", "7": "面积 = 水位 × 宽度。", "8": "更新历史最大面积。", "9": "比较两侧高度，移动较矮的一侧。", "13": "区间相遇后返回最大面积。" },
        js: { "2": "left 从下标 0 开始。", "3": "right 指向最后一根柱子。", "4": "ans 记录当前最大面积。", "6": "宽度等于 right - left。", "7": "Math.min 取较矮柱高。", "8": "面积 = 高 × 宽。", "9": "更新最大面积。", "10": "只有较矮的一侧值得移动。", "16": "返回最终答案。" }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：当前区间 [left, right] 之外的柱子都已不可能与区间内任意柱子组成更大面积的容器。",
      quizPromptCount: 1,
      ariaLabel: "双指针收缩动画舞台：计算面积并移动较矮的柱子。"
    },
    {
      id: "scene-contrast-brute",
      title: "暴力枚举 vs 双指针",
      kind: "contrast",
      visualizerType: "array",
      summary: "该场景用暴力枚举所有柱子对作为对照：对每个 i<j 计算 min(height[i], height[j]) × (j - i) 并维护最大值。它与双指针主解的差别在于，暴力法不会舍弃任何柱子，必须检查全部 C(n,2) 个组合，而双指针每轮只保留可能有贡献的一侧，因此从 O(n²) 降到 O(n)。",
      presets: [
        { label: "常规：9 根柱子", value: "1,8,6,2,5,4,8,3,7", explanation: "经典示例，暴力枚举 36 个 pair 后得到最大面积 49。" },
        { label: "边界：5 根递增柱子", value: "1,2,3,4,5", explanation: "递增高度下暴力仍需枚举全部 10 个 pair，用于对比双指针的 4 轮。" },
        { label: "反直觉：5 根递减柱子", value: "5,4,3,2,1", explanation: "递减高度下最优 pair 在最左端，暴力法要检查完才能确认。" }
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数高度，如 1,8,6,2,5,4,8,3,7，也支持 JSON 数组格式。",
        placeholder: "1,8,6,2,5,4,8,3,7",
        example: "1,8,6,2,5,4,8,3,7",
        limits: "柱子数量 2~20，每个高度为非负整数，超出或非法输入返回 ok:false"
      },
      parseInput: parseLc0011Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: { "2": "best 记录最大面积。", "3": "n 是柱子数量。", "6": "对每个 pair 计算面积。", "7": "更新历史最大值。", "8": "返回最优面积。" },
        js: { "2": "best 从 0 开始。", "3": "n 是数组长度。", "6": "Math.min 取水位，再乘宽度。", "7": "更新最大面积。", "10": "返回最优面积。" }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：枚举完前 k 个 pair 后，best 等于这 k 个 pair 中的最大面积，且没有遗漏任何组合。",
      quizPromptCount: 1,
      ariaLabel: "暴力枚举对比动画舞台：逐对计算面积并维护最大值。"
    }
  ],

  pitfalls: [
    {
      title: "每次同时移动两侧指针",
      badHtml: "<p>错误做法：每轮把 left 和 right 同时向中间移动一格，认为这样更快。</p>",
      goodHtml: "<p>正确做法：只移动较矮的一侧。较高的一侧要保留，因为它可能和更远的柱子形成更大面积。</p>",
      badCode: "left += 1;\nright -= 1;",
      goodCode: "if (height[left] < height[right]) {\n  left += 1;\n} else {\n  right -= 1;\n}",
      why: "同时移动两侧会跳过潜在的更优组合。宽度本来就在缩小，只有移动较矮的一侧才可能让水位上升，从而补偿宽度损失。"
    },
    {
      title: "用高度和代替 min 计算面积",
      badHtml: "<p>错误做法：把面积写成 (height[left] + height[right]) × width，误以为两侧高度都能装水。</p>",
      goodHtml: "<p>正确做法：水位由较矮的柱子决定，面积 = min(height[left], height[right]) × (right - left)。</p>",
      badCode: "const area = (height[left] + height[right]) * (right - left);",
      goodCode: "const area = Math.min(height[left], height[right]) * (right - left);",
      why: "容器会被较矮的一侧挡住，水只能装到短板的高度，用高度和会高估面积。"
    }
  ],

  interview: [
    {
      question: "为什么移动较矮的一侧是安全的？",
      answer: "当前区间内，较高一侧与任何更近的柱子组成的容器宽度更小，而水位又不会超过较矮的那根，所以较矮柱子参与的最优解只可能是当前这对。把它舍弃不会错过更优解。",
      followUp: "如果两侧高度相等，移动哪一边？"
    },
    {
      question: "双指针解法的时间与空间复杂度是多少？",
      answer: "每轮移动一个指针，最多 n-1 轮，因此时间 O(n)；只用了 left、right、ans 三个变量，空间 O(1)。",
      followUp: "如果要求返回具体的两根柱子下标，代码需要怎么改？"
    }
  ],

  quiz: [
    {
      question: "盛最多水的容器中，面积由什么决定？",
      options: ["min(左高, 右高) × 宽度", "左高 × 右高", "(左高 + 右高) × 宽度", "max(左高, 右高) × 宽度"],
      answerIndex: 0,
      explanation: "水面高度受较矮的柱子限制，宽度是两根柱子的下标差。"
    },
    {
      question: "每轮应该移动哪一侧指针？",
      options: ["较矮的一侧", "较高的一侧", "两侧同时", "随机一侧"],
      answerIndex: 0,
      explanation: "移动较高的一侧不会让水位上升，只有移动较矮的一侧才可能找到更大的面积。"
    },
    {
      question: "双指针解法的空间复杂度是？",
      options: ["O(1)", "O(n)", "O(n log n)", "O(n²)"],
      answerIndex: 0,
      explanation: "只需要 left、right、ans 等常数个变量，不需要额外数组。"
    }
  ],

  relatedProblems: [
    { id: "lc0042", title: "接雨水", reason: "同样在柱状数组上计算水量，但接雨水要累计每个位置的存水量，常用双指针或单调栈。" },
    { id: "lc0015", title: "三数之和", reason: "同属双指针夹逼题型，排序后固定一个数再收缩左右指针。" }
  ],

  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;