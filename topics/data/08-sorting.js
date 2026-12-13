/* ==========================================================================
   08-sorting.js — 专题 08：经典排序算法家族
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "08-sorting",
  order: 8,
  title: "经典排序算法家族",
  subtitle: "整理扑克牌 vs 军训分队合并，O(n²) 与 O(n log n) 的较量",
  level: "核心",
  estimatedTime: "60 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：整理扑克牌 vs 军训分队</p>
    <p>
      <strong>整理扑克牌（插入排序）</strong>：你一张张摸牌，把每张牌插入到已排好序的手牌区间里，通过前后比较前移实现排序。每一步只处理一个元素，就像整理手牌一样自然。
    </p>
    <p>
      <strong>军训分两队排好再合并（归并排序）</strong>：先把分队的士兵按身高排好队，然后从两队队首比较，谁矮就谁先走，直到两队都排完。分治的思想让大规模排序变得可控。
    </p>
    <ul>
      <li>插入排序：每一步把一个“未排”元素插入到“有序区间”，区间逐步扩大</li>
      <li>快速排序：选基准 pivot，把小的放左边大的放右边，递归 sort 每一半</li>
      <li>归并排序：分治递归拆分，再两两 merge 合并，需要辅助数组 temp</li>
    </ul>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 直觉误区：全靠“快”而忽视结构</div>
        <div class="compare-body">
          <ul>
            <li>冒泡/选择排序每次只移动一个元素，n 个元素可能需要 n² 次交换</li>
            <li>数据量达到 10⁵ 时，O(n²) 约需 10¹⁰ 次操作，直接 TLE</li>
          </ul>
          <div class="compare-highlight">必须升级到 O(n log n) 级别的算法才能应对大规模数据。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 核心直觉：分治降维</div>
        <div class="compare-body">
          <ul>
            <li>快速排序每次 partition 都能把规模砍掉一半，深度约 log n，每层 O(n) → O(n log n)</li>
            <li>归并排序始终保持 O(n log n)，稳定性更适合对顺序敏感的场景</li>
          </ul>
          <div class="compare-highlight">三大高效排序（快/归/堆）均为 O(n log n)，但各有适用场景与权衡。</div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "8 大排序算法时空复杂度与稳定性全景图",
    instruction: "查看 8 大排序的时间复杂度、空间复杂度与稳定性对比。点击热点了解每种算法的关键特性。",
    modes: [
      {
        id: "sorting-comparison",
        label: "8大排序速览对比",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="8大排序算法对比图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="bubble-sort" tabindex="0">
              <rect x="40" y="38" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-error-border)" stroke-width="2"/>
              <text x="125" y="64" font-size="12" font-weight="700" fill="var(--text-primary)">1. 冒泡排序</text>
              <text x="125" y="82" font-size="11" fill="var(--text-secondary)">时间 O(n²)，空间 O(1)，不稳定</text>
              <text x="125" y="104" font-size="10" fill="var(--algo-error-border)" class="diagram-hotspot-label">点击：为什么 O(n²)</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="selection-sort" tabindex="0">
              <rect x="230" y="38" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-error-border)" stroke-width="2"/>
              <text x="315" y="64" font-size="12" font-weight="700" fill="var(--text-primary)">2. 选择排序</text>
              <text x="315" y="82" font-size="11" fill="var(--text-secondary)">时间 O(n²)，空间 O(1)，不稳定</text>
              <text x="315" y="104" font-size="10" fill="var(--algo-error-border)" class="diagram-hotspot-label">点击：选最小放末尾</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="insertion-sort-diagram" tabindex="0">
              <rect x="420" y="38" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-active-border)" stroke-width="2"/>
              <text x="505" y="64" font-size="12" font-weight="700" fill="var(--text-primary)">3. 插入排序</text>
              <text x="505" y="82" font-size="11" fill="var(--text-secondary)">时间 O(n²)，空间 O(1)，稳定</text>
              <text x="505" y="104" font-size="10" fill="var(--algo-active-border)" class="diagram-hotspot-label">点击：元素前移插入</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="quick-sort-diagram" tabindex="0">
              <rect x="610" y="38" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="695" y="64" font-size="12" font-weight="700" fill="var(--text-primary)">4. 快速排序</text>
              <text x="695" y="82" font-size="11" fill="var(--text-secondary)">时间 O(n log n) 平均，O(n²) 最坏，空间 O(log n)，不稳定</text>
              <text x="695" y="104" font-size="10" fill="var(--algo-ptr-a)" class="diagram-hotspot-label">点击：pivot 分区</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="merge-sort-diagram" tabindex="0">
              <rect x="40" y="168" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="125" y="194" font-size="12" font-weight="700" fill="var(--text-primary)">5. 归并排序</text>
              <text x="125" y="210" font-size="11" fill="var(--text-secondary)">时间 O(n log n)，空间 O(n)，稳定</text>
              <text x="125" y="232" font-size="10" fill="var(--algo-ptr-c)" class="diagram-hotspot-label">点击：需要 temp 数组</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="heap-sort-diagram" tabindex="0">
              <rect x="230" y="168" width="170" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="315" y="194" font-size="12" font-weight="700" fill="var(--text-primary)">6. 堆排序</text>
              <text x="315" y="210" font-size="11" fill="var(--text-secondary)">时间 O(n log n)，空间 O(1)，不稳定</text>
              <text x="315" y="232" font-size="10" fill="var(--algo-ptr-b)" class="diagram-hotspot-label">点击：建堆/堆化</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="complexity-chart2" tabindex="0">
              <rect x="420" y="168" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>
              <text x="570" y="194" font-size="13" font-weight="700" fill="var(--accent)" text-anchor="middle">时间复杂度对比：O(n²) vs O(n log n)</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="stability-legend" tabindex="0">
              <rect x="70" y="288" width="620" height="66" rx="10" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>
              <text x="370" y="314" font-size="13" font-weight="700" fill="var(--accent)" text-anchor="middle">稳定性：★稳定（插入/归并） vs ★不稳定（快速/堆/冒泡/选择）</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "bubble-sort",
            title: "冒泡排序 O(n²)",
            detail: "每次相邻元素比较并交换，较大的元素像气泡一样浮到末尾。最差 O(n²)，最好 O(n)（已有序时可优化），空间 O(1)。不稳定（相等元素可能交换位置）。",
          },
          {
            id: "selection-sort",
            title: "选择排序 O(n²)",
            detail: "每次从未排区间选出最小元素，放到已排区间末尾。无论输入如何，始终 Θ(n²)，空间 O(1)。不稳定（较小元素的相对Order可能改变）。",
          },
          {
            id: "insertion-sort-diagram",
            title: "插入排序 O(n²)",
            detail: "每一步把当前元素插入到已排序的左侧区间，通过前后交换或前移实现。对近有序数组高效，最好 O(n)，最差 O(n²)，空间 O(1)，稳定。",
          },
          {
            id: "quick-sort-diagram",
            title: "快速排序 O(n log n) 平均 / O(n²) 最坏",
            detail: "选 pivot 进行分区，把小元素移到左边大元素移到右边，递归 sort 两半。平均 O(n log n)，最坏 O(n²)（如已有序且 pivot 为首元素），空间 O(log n)（递归栈），不稳定（交换可能改变相对顺序）。",
          },
          {
            id: "merge-sort-diagram",
            title: "归并排序 O(n log n)",
            detail: "分治递归不断拆分，直至单元素后两两 merge 合并。始终 O(n log n)，空间 O(n)（需要 temp 数组），稳定（合并时 prefer 左元素保持相对顺序）。",
          },
          {
            id: "heap-sort-diagram",
            title: "堆排序 O(n log n)",
            detail: "先建立大顶堆，反复交换堆顶(最大)到末尾并重新堆化。始终 O(n log n)，空间 O(1)（原地排序），不稳定（堆化操作可能改变相对顺序）。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "insertion-sort",
      title: "1. 插入排序",
      problemSummary:
        "如同整理扑克牌，每一步取出一个元素，从后往前与已排序区间比较，通过前移将其插入到正确位置。已排序区间 done 逐步扩大，当前摸到的牌 active 往前插。",
      visualizerType: "array",
      mode: "bars",
      presets: [
        { label: "常规用例 [5,2,9,1,5,6]", value: "5,2,9,1,5,6" },
        { label: "近有序 [1,3,2,4,5,6]", value: "1,3,2,4,5,6" },
        { label: "逆序 [6,5,4,3,2,1]", value: "6,5,4,3,2,1" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数（2 ~ 10 个），如：5,2,9,1,5,6",
        placeholder: "例如: 5,2,9,1,5,6",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 10) {
          return { ok: false, error: "请输入 2 到 10 个整数（用逗号分隔）。" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || Math.abs(v) > 1000) {
            return { ok: false, error: `非法数值 "${p}"：请输入 -1000 ~ 1000 的整数。` };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def insertion_sort(nums):",
          "    # 插入排序：每一步把当前元素插入到已排序区间",
          "    for i in range(1, len(nums)):",
          "        j = i",
          "        while j > 0 and nums[j] < nums[j-1]:",
          "            nums[j], nums[j-1] = nums[j-1], nums[j]",
          "            j -= 1",
          "    return nums",
        ].join("\n"),
        js: [
          "function insertionSort(nums) {",
          "  // 插入排序：每一步把当前元素插入到已排序区间",
          "  for (let i = 1; i < nums.length; i += 1) {",
          "    let j = i;",
          "    while (j > 0 && nums[j] < nums[j-1]) {",
          "      [nums[j], nums[j-1]] = [nums[j-1], nums[j]];",
          "      j -= 1;",
          "    }",
          "  }",
          "  return nums;",
          "}",
        ].join("\n"),
      },
      generateSteps(inputNums) {
        const nums = inputNums.slice();
        const steps = [];
        let n = nums.length;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual, extra) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
          ...(extra || {}),
        });

        // Initial frame: show unsorted array
        steps.push(makeFrame(
          0,
          "初始化 unsorted 数组",
          `数组 ${nums.join(",")}，长度 ${n}，将通过插入排序逐步有序。`,
          [1, 2], [1, 2],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [],
            windowRange: { start: 0, end: n - 1, label: "全数组待排序" },
          }
        ));

        // Main sorting loop
        for (let i = 1; i < n && steps.length < MAX_STEPS; i += 1) {
          let j = i;
          // Frame: start of inner loop for current i
          steps.push(makeFrame(
            steps.length,
            `第 ${i} 轮：取出 nums[${i}] 插入已排序区间`,
            `当前未排区间从下标 ${i} 开始，已排序区间是 nums[0..${i-1}]。我们需要把 nums[${i}] 往左插到合适位置。`,
            [3, 4], [3, 4],
            [
              { name: "i", value: String(i), changed: true },
              { name: "j", value: String(i) },
            ],
            {
              type: "array",
              mode: "bars",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === i ? "active" : idx < i ? "done" : "idle",
              })),
              pointers: [
                { index: i, name: "i", color: "a" },
                { index: j, name: "j", color: "b" },
              ],
              windowRange: { start: 0, end: i, label: "已排序区间 [0..i]" },
            }
          ));

          // Inner while loop
          let promptAdded = false;
          while (j > 0 && nums[j] < nums[j-1] && steps.length < MAX_STEPS) {
            const tmp = nums[j];
            nums[j] = nums[j-1];
            nums[j-1] = tmp;
            j -= 1;

            if (!promptAdded) {
              promptAdded = true;
              steps.push(makeFrame(
                steps.length,
                `交换 nums[${j+1}] 与 nums[${j}]`,
                `把较大元素 nums[${j+1}] = ${tmp} 向前交换到位。下一步元素将继续往左比较插入。`,
                [4, 5, 6], [4, 5, 6],
                [
                  { name: "i", value: String(i) },
                  { name: "j", value: String(j), changed: true },
                  { name: "nums[j]", value: String(nums[j]), changed: true },
                  { name: "nums[j+1]", value: String(nums[j+1]), changed: true },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx === j || idx === j + 1 ? "swap" : idx < j ? "done" : idx === i ? "active" : "idle",
                  })),
                  pointers: [
                    { index: i, name: "i", color: "a" },
                    { index: j, name: "j", color: "b" },
                    { index: j + 1, name: "j+1", color: "c" },
                  ],
                  windowRange: { start: 0, end: i, label: "排序进行中" },
                },
                {
                  quizPrompt: {
                    question: `当前 nums[${j+1}] = ${tmp} 与 nums[${j}] = ${nums[j]} 进行比较交换。为了把 nums[${j+1}] 插入到正确位置，我们需要把它向左移动比较。下一步应该如何继续？`,
                    options: [
                      "继续向左比较，如果比前一个元素小则继续交换",
                      "停止插入，当前位置已合适",
                    ],
                    answerIndex: 0,
                    explanation: `插入排序的核心思想是“哨兵向左比较前移”。当前元素需要与已排序区间的元素从后向前比较，如果比前一元素小，就交换位置，继续向左比较；如果比前一元素大或相等，说明已找到正确位置，停止插入。`,
                  }
                }
              ));
            } else {
              steps.push(makeFrame(
                steps.length,
                `交换 nums[${j+1}] 与 nums[${j}]`,
                `把较大元素 nums[${j+1}] = ${tmp} 向前交换到位。下一步元素将继续往左比较插入。`,
                [4, 5, 6], [4, 5, 6],
                [
                  { name: "i", value: String(i) },
                  { name: "j", value: String(j), changed: true },
                  { name: "nums[j]", value: String(nums[j]), changed: true },
                  { name: "nums[j+1]", value: String(nums[j+1]), changed: true },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx === j || idx === j + 1 ? "swap" : idx < j ? "done" : idx === i ? "active" : "idle",
                  })),
                  pointers: [
                    { index: i, name: "i", color: "a" },
                    { index: j, name: "j", color: "b" },
                    { index: j + 1, name: "j+1", color: "c" },
                  ],
                  windowRange: { start: 0, end: i, label: "排序进行中" },
                }
              ));
            }
          }

          // Final frame for this i iteration
          steps.push(makeFrame(
            steps.length,
            `第 ${i} 轮结束：nums[${i}] 已插入正确位置`,
            `经过 ${i} 次比较/交换，元素 nums[${i}]（值 ${nums[i]}}) 已插入到已排序区间的正确位置，已排序区间现在是 nums[0..${i}]。`,
            [7, 8], [7, 8],
            [
              { name: "i", value: String(i), changed: true },
              { name: "nums", value: `[${nums.join(",")}]`, changed: true },
            ],
            {
              type: "array",
              mode: "bars",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx <= i ? "done" : "idle",
              })),
              pointers: [{ index: i, name: "i", color: "a" }],
              windowRange: { start: 0, end: i, label: "已排序区间 [0..i]" },
            }
          ));
        }

        // Final sorted frame
        steps.push(makeFrame(
          steps.length,
          "排序完成！数组有序",
          `最终结果 [${nums.join(",")}]，所有元素已就位。`,
          [8], [8],
          [
            { name: "最终 nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v) => ({ value: v, state: "done" })),
            pointers: [],
            windowRange: { start: 0, end: n - 1, label: "全有序" },
          }
        ));

        return steps;
      },
    },
    {
      id: "quick-sort",
      title: "2. 快速排序",
      problemSummary:
        "选基准 pivot，把小元素移到左边大元素移到右边（分区），递归 sort 每一半。windowRange 标出当前分区范围，pivot/i/j 指针实时高亮。",
      visualizerType: "array",
      mode: "bars",
      presets: [
        { label: "常规用例 [6,3,8,5,2,7,4,1]", value: "6,3,8,5,2,7,4,1" },
        { label: "已排序 [1,2,3,4,5,6]", value: "1,2,3,4,5,6" },
        { label: "逆序 [5,4,3,2,1]", value: "5,4,3,2,1" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数（2 ~ 10 个），如：6,3,8,5,2,7,4,1",
        placeholder: "例如: 6,3,8,5,2,7,4,1",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 10) {
          return { ok: false, error: "请输入 2 到 10 个整数（用逗号分隔）。" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || Math.abs(v) > 1000) {
            return { ok: false, error: `非法数值 "${p}"：请输入 -1000 ~ 1000 的整数。` };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def quick_sort(nums):",
          "    def partition(left, right):",
          "        pivot = nums[right]",
          "        i = left - 1",
          "        for j in range(left, right):",
          "            if nums[j] <= pivot:",
          "                i += 1",
          "                nums[i], nums[j] = nums[j], nums[i]",
          "        nums[i+1], nums[right] = nums[right], nums[i+1]",
          "        return i + 1",
          "    def sort(left, right):",
          "        if left < right:",
          "            pivot_idx = partition(left, right)",
          "            sort(left, pivot_idx - 1)",
          "            sort(pivot_idx + 1, right)",
          "    sort(0, len(nums) - 1)",
          "    return nums",
        ].join("\n"),
        js: [
          "function quickSort(nums) {",
          "  function partition(left, right) {",
          "    const pivot = nums[right];",
          "    let i = left - 1;",
          "    for (let j = left; j < right; j += 1) {",
          "      if (nums[j] <= pivot) {",
          "        i += 1;",
          "        [nums[i], nums[j]] = [nums[j], nums[i]];",
          "      }",
          "    }",
          "    [nums[i + 1], nums[right]] = [nums[right], nums[i + 1]];",
          "    return i + 1;",
          "  }",
          "  function sort(left, right) {",
          "    if (left < right) {",
          "      const pivotIdx = partition(left, right);",
          "      sort(left, pivotIdx - 1);",
          "      sort(pivotIdx + 1, right);",
          "    }",
          "  }",
          "  sort(0, nums.length - 1);",
          "  return nums;",
          "}",
        ].join("\n"),
      },
      generateSteps(inputNums) {
        const nums = inputNums.slice();
        const steps = [];
        let n = nums.length;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual, extra) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
          ...(extra || {}),
        });

        // Initial frame
        steps.push(makeFrame(
          0,
          "初始化",
          `数组 ${nums.join(",")}，长度 ${n}，开始快速排序。`,
          [1, 2], [1, 2],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [],
            windowRange: { start: 0, end: n - 1, label: "全数组待排" },
          }
        ));

        // Main recursive sort - iterative using stack
        // We'll simulate the recursion with explicit steps
        // Using a stack to simulate recursion: each frame is {left, right}
        const stack = [[0, n - 1]];

        while (stack.length > 0 && steps.length < MAX_STEPS) {
          const [left, right] = stack.pop();
          if (left < right) {
            // Partition step
            const pivot = nums[right];
            let i = left - 1;
            let promptAdded = false;

            // Partition visualization frames
            // Frame: start partition
            steps.push(makeFrame(
              steps.length,
              `分区：左=${left}，右=${right}，pivot=${pivot}`,
              `在区间 [${left}..${right}] 中，选 pivot = nums[${right}] = ${pivot}，进行分区操作。`,
              [2, 3, 4, 5], [2, 3, 4, 5],
              [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right), changed: true },
                { name: "pivot", value: String(pivot), changed: true },
                { name: "i", value: "left - 1" },
              ],
              {
                type: "array",
                mode: "bars",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx >= left && idx <= right ? "idle" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                  { index: i, name: "i", color: "c" },
                ],
                windowRange: { start: left, end: right, label: "当前分区 [left..right]" },
              }
            ));

            // Partition steps: each inner loop iteration
            for (let j = left; j < right && steps.length < MAX_STEPS; j += 1) {
              const val = nums[j];

              if (!promptAdded) {
                promptAdded = true;
                steps.push(makeFrame(
                  steps.length,
                  `检查 nums[${j}] = ${val} <= pivot = ${pivot}`,
                  `比较 nums[${j}] = ${val} 与 pivot = ${pivot}。`,
                  [5, 6], [5, 6],
                  [
                    { name: "i", value: String(i) },
                    { name: "j", value: String(j), changed: true },
                    { name: "nums[j]", value: String(val), changed: true },
                    { name: "pivot", value: String(pivot) },
                  ],
                  {
                    type: "array",
                    mode: "bars",
                    items: nums.map((v, idx) => ({
                      value: v,
                      state: idx === j ? "active" : idx === i ? "swap" : "idle",
                    })),
                    pointers: [
                      { index: i, name: "i", color: "a" },
                      { index: j, name: "j", color: "b" },
                    ],
                    windowRange: { start: left, end: right, label: "分区进行中" },
                  },
                  {
                    quizPrompt: {
                      question: `当前比较 nums[${j}] = ${val} 与 pivot = ${pivot}，nums[${j}] <= pivot 吗？`,
                      options: [
                        `是，nums[${j}] <= pivot`,
                        `否，nums[${j}] > pivot`,
                      ],
                      answerIndex: val <= pivot ? 0 : 1,
                      explanation: `比较结果决定了元素是留在左侧（<= pivot）还是右侧（> pivot）。如果满足条件，我们把较小元素移到左侧的有序区间；否则它留在右侧等待下一轮比较。`,
                    }
                  }
                ));
              } else {
                steps.push(makeFrame(
                  steps.length,
                  `检查 nums[${j}] = ${val} <= pivot = ${pivot}`,
                  `比较 nums[${j}] = ${val} 与 pivot = ${pivot}。`,
                  [5, 6], [5, 6],
                  [
                    { name: "i", value: String(i) },
                    { name: "j", value: String(j), changed: true },
                    { name: "nums[j]", value: String(val), changed: true },
                    { name: "pivot", value: String(pivot) },
                  ],
                  {
                    type: "array",
                    mode: "bars",
                    items: nums.map((v, idx) => ({
                      value: v,
                      state: idx === j ? "active" : idx === i ? "swap" : "idle",
                    })),
                    pointers: [
                      { index: i, name: "i", color: "a" },
                      { index: j, name: "j", color: "b" },
                    ],
                    windowRange: { start: left, end: right, label: "分区进行中" },
                  }
                ));
              }

              if (val <= pivot) {
                i += 1;
                if (i !== j) {
                  // Swap nums[i] and nums[j]
                  [nums[i], nums[j]] = [nums[j], nums[i]];

                  steps.push(makeFrame(
                    steps.length,
                    `交换 nums[${i}] 与 nums[${j}]`,
                    `nums[${j}] = ${val} <= pivot，把较小元素交换到左侧。nums[${i}] 与 nums[${j}] 交换。`,
                    [6, 7, 8], [6, 7, 8],
                    [
                      { name: "i", value: String(i), changed: true },
                      { name: "j", value: String(j) },
                      { name: "nums[i]", value: String(nums[i]), changed: true },
                      { name: "nums[j]", value: String(nums[j]), changed: true },
                    ],
                    {
                      type: "array",
                      mode: "bars",
                      items: nums.map((v, idx) => ({
                        value: v,
                        state: idx === i ? "swap" : idx === j ? "swap" : "idle",
                      })),
                      pointers: [
                        { index: i, name: "i", color: "a" },
                        { index: j, name: "j", color: "b" },
                      ],
                      windowRange: { start: left, end: right, label: "交换进行中" },
                    }
                  ));
                }
              }
            }

            // Frame: final swap position
            const pivotIdx = i + 1;
            if (pivotIdx !== right) {
              [nums[pivotIdx], nums[right]] = [nums[right], nums[pivotIdx]];

              steps.push(makeFrame(
                steps.length,
                `交换 pivot 到位：nums[${pivotIdx}] <-> nums[${right}]`,
                `把 pivot ${pivot} 交换到正确位置下标 ${pivotIdx}。左边 ${left}..${pivotIdx-1} 都 <= pivot，右边 ${pivotIdx+1}..${right} 都 > pivot。`,
                [7, 8, 9], [7, 8, 9],
                [
                  { name: "pivotIdx", value: String(pivotIdx), changed: true },
                  { name: "nums", value: `[${nums.join(",")}]`, changed: true },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx === pivotIdx || idx === right ? "done" : "idle",
                  })),
                  pointers: [
                    { index: pivotIdx, name: "pivot", color: "a" },
                    { index: right, name: "pivot", color: "b" },
                  ],
                  windowRange: { start: left, end: right, label: "pivot 就位" },
                }
              ));
            } else {
              // pivot already at right position (no swap needed)
              steps.push(makeFrame(
                steps.length,
                `pivot 已在正确位置 ${pivotIdx}`,
                `下标 ${pivotIdx} 即为 pivot 位置，无需额外交换。左边 ${left}..${pivotIdx-1} 都 <= pivot，右边 ${pivotIdx+1}..${right} 都 > pivot。`,
                [8], [8],
                [
                  { name: "pivotIdx", value: String(pivotIdx) },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx === pivotIdx ? "done" : "idle",
                  })),
                  pointers: [{ index: pivotIdx, name: "pivot", color: "c" }],
                  windowRange: { start: left, end: right, label: "pivot 就位" },
                }
              ));
            }

            // Push subarrays to stack (right first, then left, so left processes first)
            if (pivotIdx + 1 < right) {
              stack.push([pivotIdx + 1, right]);
            }
            if (left < pivotIdx - 1) {
              stack.push([left, pivotIdx - 1]);
            }

            // Process left subarray first
            if (left < pivotIdx - 1) {
              steps.push(makeFrame(
                steps.length,
                `递归：排序左半段 [${left}..${pivotIdx - 1}]`,
                `现在对左半段 ${left}..${pivotIdx - 1} 进行快速排序。`,
                [13, 14], [14, 15],
                [
                  { name: "left", value: String(left) },
                  { name: "right", value: String(pivotIdx - 1) },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx >= left && idx <= pivotIdx - 1 ? "idle" : "done",
                  })),
                  pointers: [],
                  windowRange: { start: left, end: pivotIdx - 1, label: "左半段待排" },
                }
              ));
            }
            if (pivotIdx + 1 < right) {
              steps.push(makeFrame(
                steps.length,
                `递归：排序右半段 [${pivotIdx + 1}..${right}]`,
                `现在对右半段 ${pivotIdx + 1}..${right} 进行快速排序。`,
                [14, 15], [15, 16],
                [
                  { name: "left", value: String(pivotIdx + 1) },
                  { name: "right", value: String(right) },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx >= pivotIdx + 1 && idx <= right ? "idle" : "done",
                  })),
                  pointers: [],
                  windowRange: { start: pivotIdx + 1, end: right, label: "右半段待排" },
                }
              ));
            }
          }
        }

        // Final sorted frame
        steps.push(makeFrame(
          steps.length,
          "快速排序完成！",
          `最终结果 [${nums.join(",")}]，所有元素已排序完成。`,
          [11], [11],
          [
            { name: "最终 nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v) => ({ value: v, state: "done" })),
            pointers: [],
            windowRange: undefined,
          }
        ));

        return steps;
      },
    },
    {
      id: "merge-sort",
      title: "3. 归并排序",
      problemSummary:
        "分治递归不断拆分数组，直至单元素后两两 merge 合并。windowRange 标出当前合并区间，auxRows 展示合并临时缓存数组 temp 与双指针 i/j 步进。",
      visualizerType: "array",
      mode: "bars",
      presets: [
        { label: "常规用例 [8,4,5,7,1,3,6,2]", value: "8,4,5,7,1,3,6,2" },
        { label: "已排序 [1,2,3,4]", value: "1,2,3,4" },
        { label: "逆序 [4,3,2,1]", value: "4,3,2,1" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数（2 ~ 10 个），如：8,4,5,7,1,3,6,2",
        placeholder: "例如: 8,4,5,7,1,3,6,2",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 10) {
          return { ok: false, error: "请输入 2 到 10 个整数（用逗号分隔）。" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || Math.abs(v) > 1000) {
            return { ok: false, error: `非法数值 "${p}"：请输入 -1000 ~ 1000 的整数。` };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def merge_sort(nums):",
          "    if len(nums) <= 1:",
          "        return nums",
          "    mid = len(nums) // 2",
          "    left = merge_sort(nums[:mid])",
          "    right = merge_sort(nums[mid:])",
          "    return merge(left, right)",
          "",
          "def merge(left, right):",
          "    result = []",
          "    i = j = 0",
          "    while i < len(left) and j < len(right):",
          "        if left[i] <= right[j]:",
          "            result.append(left[i])",
          "            i += 1",
          "        else:",
          "            result.append(right[j])",
          "            j += 1",
          "    result.extend(left[i:])",
          "    result.extend(right[j:])",
          "    return result",
        ].join("\n"),
        js: [
          "function mergeSort(nums) {",
          "  if (nums.length <= 1) return nums;",
          "  const mid = Math.floor(nums.length / 2);",
          "  const left = mergeSort(nums.slice(0, mid));",
          "  const right = mergeSort(nums.slice(mid));",
          "  return merge(left, right);",
          "}",
          "",
          "function merge(left, right) {",
          "  const result = [];",
          "  let i = 0, j = 0;",
          "  while (i < left.length && j < right.length) {",
          "    if (left[i] <= right[j]) {",
          "      result.push(left[i]);",
          "      i += 1;",
          "    } else {",
          "      result.push(right[j]);",
          "      j += 1;",
          "    }",
          "  }",
          "  return result.concat(left.slice(i)).concat(right.slice(j));",
          "}",
        ].join("\n"),
      },
      generateSteps(inputNums) {
        const nums = inputNums.slice();
        const steps = [];
        let n = nums.length;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual, extra) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
          ...(extra || {}),
        });

        // Deep copy for merge sort (we'll build sorted result separately)
        // Actually, let's implement merge sort step by step

        // We'll simulate the recursive merge sort with explicit steps
        // Using a helper function approach

        // Initial: show the original array
        steps.push(makeFrame(
          0,
          "初始化",
          `数组 ${nums.join(",")}，长度 ${n}，开始归并排序。`,
          [1, 2], [1, 2],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [],
            windowRange: { start: 0, end: n - 1, label: "待排序数组" },
          }
        ));

        // Iterative bottom-up merge sort simulation
        // We'll track the merge passes
        const auxiliary = Array.from({ length: n }, () => 0);

        // Bottom-up: merge subarrays of size 1, 2, 4, 8, ...
        let width = 1;
        while (width < n && steps.length < MAX_STEPS) {
          let i = 0;
          while (i < n && steps.length < MAX_STEPS) {
            const left = i;
            const mid = Math.min(i + width, n);
            const right = Math.min(i + 2 * width, n);

            if (left < mid && mid < right) {
              // Merge the two subarrays: [left..mid-1] and [mid..right-1]
              // Frame: start merge
              steps.push(makeFrame(
                steps.length,
                `合并区间 [${left}..${right-1}]：左段 [${left}..${mid-1}], 右段 [${mid}..${right-1}]`,
                `合并两个有序子数组：左段 nums[${left}..${mid-1}] = [${nums.slice(left, mid).join(",")}]，右段 nums[${mid}..${right-1}] = [${nums.slice(mid, right).join(",")}]。`,
                [2, 3, 4], [2, 3, 4],
                [
                  { name: "left", value: String(left) },
                  { name: "mid", value: String(mid) },
                  { name: "right", value: String(right) },
                ],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((v, idx) => ({
                    value: v,
                    state: idx >= left && idx < right ? "idle" : "idle",
                  })),
                  pointers: [],
                  windowRange: { start: left, end: right - 1, label: "合并区间 [left..right-1]" },
                  auxRows: [
                    { title: "临时缓存 temp", items: Array.from({ length: right - left }, (_, k) => `{k=${k}}`) },
                  ],
                }
              ));

               // Merge step by step (like merge function execution)
              let li = left; // left subarray index
              let ri = mid;  // right subarray index
              const temp = [];
              let promptAdded = false;

              const renderTempRow = () =>
                Array.from({ length: right - left }, (_, k) => (k < temp.length ? String(temp[k]) : "_"));

              while (li < mid && ri < right && steps.length < MAX_STEPS) {
                const leftVal = nums[li];
                const rightVal = nums[ri];

                // Frame: compare left[li] and right[ri]
                if (!promptAdded) {
                  promptAdded = true;
                  steps.push(makeFrame(
                    steps.length,
                    `比较 nums[${li}] = ${leftVal} 与 nums[${ri}] = ${rightVal}`,
                    `比较左段下标 ${li} 的元素 ${leftVal} 与 右段下标 ${ri} 的元素 ${rightVal}。`,
                    [12, 13], [12, 13],
                    [
                      { name: "li", value: String(li), changed: true },
                      { name: "ri", value: String(ri), changed: true },
                      { name: "nums[li]", value: String(leftVal), changed: true },
                      { name: "nums[ri]", value: String(rightVal), changed: true },
                    ],
                    {
                      type: "array",
                      mode: "bars",
                      items: nums.map((v, idx) => ({
                        value: v,
                        state: idx === li ? "active" : idx === ri ? "active" : "idle",
                      })),
                      pointers: [
                        { index: li, name: "i", color: "a" },
                        { index: ri, name: "j", color: "b" },
                      ],
                      windowRange: { start: left, end: right - 1, label: "比较中" },
                      auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                    },
                    {
                      quizPrompt: {
                        question: `当前比较左段 nums[${li}] = ${leftVal} 与 右段 nums[${ri}] = ${rightVal}。根据大小关系，我们要把较小的元素放入临时数组。你认为应该先取哪个？`,
                        options: [
                          `取左段 nums[${li}] = ${leftVal}`,
                          `取右段 nums[${ri}] = ${rightVal}`,
                        ],
                        answerIndex: leftVal <= rightVal ? 0 : 1,
                        explanation: `如果左段元素 ${leftVal} <= 右段元素 ${rightVal}，我们取左段元素并放入 temp，以保持稳定性；否则取右段元素。这是归并排序 merge 步骤的核心决策点。`,
                      }
                    }
                  ));
                } else {
                  steps.push(makeFrame(
                    steps.length,
                    `比较 nums[${li}] = ${leftVal} 与 nums[${ri}] = ${rightVal}`,
                    `比较左段下标 ${li} 的元素 ${leftVal} 与 右段下标 ${ri} 的元素 ${rightVal}。`,
                    [12, 13], [12, 13],
                    [
                      { name: "li", value: String(li), changed: true },
                      { name: "ri", value: String(ri), changed: true },
                      { name: "nums[li]", value: String(leftVal), changed: true },
                      { name: "nums[ri]", value: String(rightVal), changed: true },
                    ],
                    {
                      type: "array",
                      mode: "bars",
                      items: nums.map((v, idx) => ({
                        value: v,
                        state: idx === li ? "active" : idx === ri ? "active" : "idle",
                      })),
                      pointers: [
                        { index: li, name: "i", color: "a" },
                        { index: ri, name: "j", color: "b" },
                      ],
                      windowRange: { start: left, end: right - 1, label: "比较中" },
                      auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                    }
                  ));
                }

                if (leftVal <= rightVal) {
                  temp.push(leftVal);
                  li += 1;

                  steps.push(makeFrame(
                    steps.length,
                    `取左段 ${leftVal} 放入 temp[${temp.length - 1}]`,
                    `因为 ${leftVal} <= ${rightVal}，把左段元素放入临时数组 temp[${temp.length - 1}]。`,
                    [14, 15], [14, 15],
                    [
                      { name: "temp长度", value: String(temp.length), changed: true },
                      { name: "放入值", value: String(leftVal), changed: true },
                    ],
                    {
                      type: "array",
                      mode: "bars",
                      items: nums.map((v, idx) => ({
                        value: v,
                        state: idx === li - 1 ? "done" : idx === ri ? "active" : "idle",
                      })),
                      pointers: [
                        { index: li, name: "i", color: "a" },
                        { index: ri, name: "j", color: "b" },
                      ],
                      windowRange: { start: left, end: right - 1, label: "已放入 temp" },
                      auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                    }
                  ));
                } else {
                  temp.push(rightVal);
                  ri += 1;

                  steps.push(makeFrame(
                    steps.length,
                    `取右段 ${rightVal} 放入 temp[${temp.length - 1}]`,
                    `因为 ${rightVal} < ${leftVal}，把右段元素放入临时数组 temp[${temp.length - 1}]。`,
                    [17, 18], [17, 18],
                    [
                      { name: "temp长度", value: String(temp.length), changed: true },
                      { name: "放入值", value: String(rightVal), changed: true },
                    ],
                    {
                      type: "array",
                      mode: "bars",
                      items: nums.map((v, idx) => ({
                        value: v,
                        state: idx === ri - 1 ? "done" : idx === li ? "active" : "idle",
                      })),
                      pointers: [
                        { index: li, name: "i", color: "a" },
                        { index: ri, name: "j", color: "b" },
                      ],
                      windowRange: { start: left, end: right - 1, label: "已放入 temp" },
                      auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                    }
                  ));
                }
              }

              // Copy remaining left elements
              while (li < mid && steps.length < MAX_STEPS) {
                const v = nums[li];
                temp.push(v);
                li += 1;

                steps.push(makeFrame(
                  steps.length,
                  `复制剩余左段 ${v} 到 temp[${temp.length - 1}]`,
                  `左段剩余元素 ${v} 直接追加到 temp[${temp.length - 1}]。`,
                  [19], [20],
                  [
                    { name: "temp长度", value: String(temp.length), changed: true },
                    { name: "放入值", value: String(v), changed: true },
                  ],
                  {
                    type: "array",
                    mode: "bars",
                    items: nums.map((val, idx) => ({
                      value: val,
                      state: idx === li - 1 ? "done" : "idle",
                    })),
                    pointers: [],
                    windowRange: { start: left, end: right - 1, label: "复制剩余左段" },
                    auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                  }
                ));
              }

              // Copy remaining right elements
              while (ri < right && steps.length < MAX_STEPS) {
                const v = nums[ri];
                temp.push(v);
                ri += 1;

                steps.push(makeFrame(
                  steps.length,
                  `复制剩余右段 ${v} 到 temp[${temp.length - 1}]`,
                  `右段剩余元素 ${v} 直接追加到 temp[${temp.length - 1}]。`,
                  [20], [20],
                  [
                    { name: "temp长度", value: String(temp.length), changed: true },
                    { name: "放入值", value: String(v), changed: true },
                  ],
                  {
                    type: "array",
                    mode: "bars",
                    items: nums.map((val, idx) => ({
                      value: val,
                      state: idx === ri - 1 ? "done" : "idle",
                    })),
                    pointers: [],
                    windowRange: { start: left, end: right - 1, label: "复制剩余右段" },
                    auxRows: [{ title: "临时缓存 temp", items: renderTempRow() }],
                  }
                ));
              }

              for (let k = 0; k < temp.length; k += 1) {
                nums[left + k] = temp[k];
              }
              steps.push(makeFrame(
                steps.length,
                `写回区间 [${left}..${right - 1}]：有序结果 [${temp.join(",")}]`,
                `将合并好的 temp = [${temp.join(",")}] 写回原数组 [${left}..${right - 1}]。`,
                [21], [20],
                [{ name: "写回结果", value: `[${temp.join(",")}]`, changed: true }],
                {
                  type: "array",
                  mode: "bars",
                  items: nums.map((val, idx) => ({
                    value: val,
                    state: idx >= left && idx < right ? "done" : "idle",
                  })),
                  pointers: [],
                  windowRange: { start: left, end: right - 1, label: "本段合并有序" },
                }
              ));
            }

            i += 2 * width;
          }
          width *= 2;
        }

        // Final sorted frame
        steps.push(makeFrame(
          steps.length,
          "归并排序完成！",
          `最终结果 [${nums.join(",")}]，所有元素已有序。`,
          [7], [7],
          [
            { name: "最终 nums", value: `[${nums.join(",")}]`, changed: true },
          ],
          {
            type: "array",
            mode: "bars",
            items: nums.map((v) => ({ value: v, state: "done" })),
            pointers: [],
            windowRange: { start: 0, end: n - 1, label: "全有序" },
          }
        ));

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：快速排序最坏情况 O(n²)",
      badHtml: "每次选 pivot 为第一个或最后一个元素，在已有序或近有序数组上会退化成 O(n²)。",
      badCode: "def quick_sort(nums): return quick_sort_helper(nums, 0, len(nums)-1)  # pivot 固定",
      goodHtml: "随机化 pivot 选择，或者采用「中间元素/三数取中」作为 pivot，可以在实践中避免最坏情况。",
      goodCode: "import random\ndef quick_sort(nums):\n    def sort(left, right):\n        if left < right:\n            # 随机选择 pivot 并交换到右端\n            pivot_idx = random.randint(left, right)\n            nums[pivot_idx], nums[right] = nums[right], nums[pivot_idx]\n            pivot_idx = partition(left, right)\n            sort(left, pivot_idx - 1)\n            sort(pivot_idx + 1, right)\n    sort(0, len(nums) - 1)",
      question: "面试追问：三数取中 pivot 策略是如何工作的？",
      answer: "取数组的左、中、右三个元素的中位数作为 pivot，可以有效规避有序/近有序情况下的最坏情况，使得 pivot 更接近真实中位数，分区更均匀。",
    },
    {
      title: "踩坑 2：归并排序的 O(n) 额外空间与稳定性",
      badHtml: "归并排序需要复制整个数组，空间复杂度是 O(n)，这在内存受限环境中可能是瓶颈。",
      badCode: "#  naive implementation that copies nums each merge step",
      goodHtml: "归并排序的额外空间 O(n) 是其权衡：换取了 O(n log n) 的时间保证和稳定性。稳定性意味着相等元素的相对顺序保持不变，这在需要保持原序的场景（如次键排序）非常重要。",
      goodCode: "辅助数组 temp 的大小正好是 n，每次 merge 操作复用同一 temp 数组，避免频繁分配。",
      question: "面试追问：在空间受限情况下，如何在 O(1) 空间内实现稳定的 O(n log n) 排序？",
      answer: "可以使用归并变体（如块归并 sort），但在实际中往往需要权衡：如果必须 O(1) 空间，可考虑堆排序（O(n log n) 时间，O(1) 空间，但不稳定）；如果需稳定，归并排序的 O(n) 空间是常见接受度的权衡。",
    },
  ],

  cheatsheet: [
    { name: "插入排序", time: "O(n²)", space: "O(1)", note: "近有序高效，原地稳定", signals: ["几乎有序", "数据量小", "要求稳定"] },
    { name: "快速排序", time: "O(n log n) 平均 / O(n²) 最坏", space: "O(log n)", note: "原地不稳定，随机 pivot 避免最坏", signals: ["大数据量", "无特殊顺序要求", "缓存友好"] },
    { name: "归并排序", time: "O(n log n)", space: "O(n)", note: "稳定，需要额外 temp 数组", signals: ["链表排序", "外部排序", "需要稳定"] },
    { name: "8大排序速览", time: "见上表", space: "见上表", note: "根据数据规模和稳定性需求选型", signals: ["n ≤ 10³ 用 O(n²)；n > 10⁴ 必须 O(n log n)", "稳定/不稳定需求", "内存受限"] },
  ],

  quiz: [
    {
      question: "在插入排序中，对于近有序的数组，其时间复杂度接近于？",
      options: ["O(n²)", "O(n log n)", "O(n)", "O(log n)"],
      answerIndex: 2,
      explanation: "插入排序的最好情况是 O(n），当数组已经近有序时，每个元素只需要很少的比较和交换即可插入到正确位置，接近线性时间。",
    },
    {
      question: "快速排序的最坏时间复杂度 O(n²) 是在什么情况下发生的？",
      options: [
        "每次选的 pivot 都是数组中的最小或最大元素",
        "数组长度小于 10",
        "使用了三数取中策略",
        "数组已经是降序排列",
      ],
      answerIndex: 0,
      explanation: "如果每次选的 pivot 都是数组中的最小或最大元素（如已有序数组且每次选第一个作为 pivot），每一步都只能剔除 1 个元素，导致递归深度达到 n，时间退化为 O(n²)。",
    },
    {
      question: "归并排序之所以稳定，是因为合并时的比较规则是？",
      options: [
        "总是选择较大的元素",
        "总是选择较小的元素",
        "比较时不交换相等元素的位置",
        "先复制左段再复制右段",
      ],
      answerIndex: 1,
      explanation: "在 merge 函数中，当 left[i] <= right[j] 时我们先取左元素，这保证了相等元素保持原有的相对顺序（左边的元素在前），从而实现稳定性。",
    },
    {
      question: "以下哪种排序算法是原地（空间复杂度 O(1)）且不稳定的？",
      options: ["归并排序", "插入排序", "快速排序", "计数排序"],
      answerIndex: 2,
      explanation: "快速排序是原地排序，只需要 O(log n) 的递归栈空间，但它通过交换元素的方式排序，可能会改变相等元素的相对顺序，因此是不稳定的。",
    },
  ],
};

export default TOPIC_DATA;