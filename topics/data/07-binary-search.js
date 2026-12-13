/* ==========================================================================
   07-binary-search.js — 专题 07：二分查找与边界不变量
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "07-binary-search",
  order: 7,
  title: "二分查找与边界不变量",
  subtitle: "猜价格游戏每次砍掉一半，寻找边界与旋转数组的最小值",
  level: "核心",
  estimatedTime: "45 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：猜价格游戏</p>
    <p>
      电视节目“猜奖价格”：主持人给出一个价格范围，你每次猜一个价格，
      系统告诉你“太贵了”还是“太便宜”。每次只能砍掉一半不可能的范围，
      这就是二分查找的核心直觉——每一步都消除一半的候选可能。
    </p>
    <ul>
      <li><strong>太贵</strong>：价格太高，直接把右边界砍掉一半</li>
      <li><strong>太便宜</strong>：价格太低，直接把左边界砍掉一半</li>
      <li>关键点：如何计算中点、何时收缩左边界、何时收缩右边界，取决于我们使用的模板</li>
    </ul>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 直觉误区：每次只排除一个元素</div>
        <div class="compare-body">
          <ul>
            <li>线性扫描每次只排除 1 个元素，n 个元素最坏需要 n 步 → O(n)</li>
            <li>如果不利用“有序”这一特性，就会退化成“一步一步猜”的暴力办法</li>
          </ul>
          <div class="compare-highlight">二分查找的核心价值就在于：每一步砍掉约一半候选区间，把时间从 O(n) 降成 O(log n)。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 核心直觉：每次砍掉一半</div>
        <div class="compare-body">
          <ul>
            <li>有序数组每次比较一次，就能排除一半元素</li>
            <li>10亿个元素，最多只需要约 30 次比较</li>
            <li>关键三要素：循环条件（left<=right vs left<right）、mid计算方式、边界收缩方向</li>
          </ul>
          <div class="compare-highlight">掌握好这三要素，就是掌握了二分查找的精髓。</div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "二分查找两种模板对比：[left, right] vs [left, right)",
    instruction: "切换两种区间模板，查看循环条件、mid计算公式与边界收缩规则的区别。点击热点了解细节。",
    modes: [
      {
        id: "closed-interval",
        label: "闭区间模板 [left, right]",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="二分查找闭区间模板图解">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="loop-condition" tabindex="0">
              <rect x="40" y="38" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="190" y="64" font-size="14" font-weight="700" fill="var(--text-primary)">1. 循环条件：while (left <= right)</text>
              <text x="190" y="88" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">左右指针可重合，包含单元素搜索</text>
              <text x="190" y="110" font-size="12" fill="var(--algo-ptr-a)" class="diagram-hotspot-label">点击：为什么要等于？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="mid-calc" tabindex="0">
              <rect x="360" y="38" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="510" y="64" font-size="14" font-weight="700" fill="var(--text-primary)">2. mid 计算：mid = (left + right) // 2</text>
              <text x="510" y="88" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">整数除法向下取整</text>
              <text x="510" y="110" font-size="12" fill="var(--algo-ptr-c)" class="diagram-hotspot-label">点击：溢出风险与修正</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="shrink-right" tabindex="0">
              <rect x="70" y="168" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="220" y="194" font-size="14" font-weight="700" fill="var(--text-primary)">3. 缩右边界：nums[mid] > target → right = mid - 1</text>
              <text x="220" y="218" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">命中后向左收缩，搜索左半段</text>
              <text x="220" y="240" font-size="12" fill="var(--algo-ptr-b)" class="diagram-hotspot-label">点击：为什么是 mid - 1？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="shrink-left" tabindex="0">
              <rect x="410" y="168" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="550" y="194" font-size="14" font-weight="700" fill="var(--text-primary)">3. 缩左边界：nums[mid] < target → left = mid + 1</text>
              <text x="550" y="218" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">命中后向右收缩，搜索右半段</text>
              <text x="550" y="240" font-size="12" fill="var(--algo-ptr-b)" class="diagram-hotspot-label">点击：为什么是 mid + 1？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="boundary-compare" tabindex="0">
              <rect x="70" y="288" width="620" height="66" rx="10" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>
              <text x="370" y="314" font-size="13" font-weight="700" fill="var(--accent)" text-anchor="middle">闭区间模板：循环 while (left <= right)，最多砍掉 ~50% 候选</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "loop-condition",
            title: "循环条件 left <= right",
            detail: "在闭区间模板 [left, right] 中，当 left == right 时仍然有效，表示剩下 1 个元素还没检查。如果写成 while (left < right)，当只剩 1 个元素时会直接退出循环，可能漏掉最后一个候选。",
          },
          {
            id: "mid-calc",
            title: "mid = (left + right) // 2",
            detail: "整数除法向下取整。注意 left + right 可能溢出（特别是在大规模数组时），实际生产中常用 `left + (right - left) // 2` 来规避。当 mid 向下取整时，左半段长度 >= 右半段长度，这决定了收缩方向的选择。",
          },
          {
            id: "shrink-right",
            title: "right = mid - 1",
            detail: "当 nums[mid] > target 时，mid 一定不是目标，且由于向下取整，mid 右侧的所有元素都一定比 target 大，可以全部舍弃。因此令 right = mid - 1，搜索区间变为 [left, mid-1]。",
          },
          {
            id: "shrink-left",
            title: "left = mid + 1",
            detail: "当 nums[mid] < target 时，mid 一定不是目标，且由于向下取整，mid 左侧的所有元素都一定比 target 小，可以全部舍弃。因此令 left = mid + 1，搜索区间变为 [mid+1, right]。",
          },
        ],
      },
      {
        id: "open-interval",
        label: "左闭右开模板 [left, right)",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="二分查找左闭右开模板图解">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="loop-condition-ro" tabindex="0">
              <rect x="40" y="38" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="190" y="64" font-size="14" font-weight="700" fill="var(--text-primary)">1. 循环条件：while (left < right)</text>
              <text x="190" y="88" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">left 与 right 不能重合，right 指向的是“下一个元素”的位置</text>
              <text x="190" y="110" font-size="12" fill="var(--algo-ptr-a)" class="diagram-hotspot-label">点击：设为 left=right 会怎样？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="mid-calc-ro" tabindex="0">
              <rect x="360" y="38" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="510" y="64" font-size="14" font-weight="700" fill="var(--text-primary)">2. mid 计算：mid = (left + right) // 2</text>
              <text x="510" y="88" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">整数除法向下取整，right 始终比最后一个元素的下标大 1</text>
              <text x="510" y="110" font-size="12" fill="var(--algo-ptr-c)" class="diagram-hotspot-label">点击：右开区间的好处</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="shrink-right-ro" tabindex="0">
              <rect x="70" y="168" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="220" y="194" font-size="14" font-weight="700" fill="var(--text-primary)">3. 缩右边界：nums[mid] >= target → right = mid</text>
              <text x="220" y="218" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">命中后收缩到 mid，搜索区间变为 [left, mid)，保留 mid 以便后续检查</text>
              <text x="220" y="240" font-size="12" fill="var(--algo-ptr-b)" class="diagram-hotspot-label">点击：保留 mid 的意义</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="shrink-left-ro" tabindex="0">
              <rect x="410" y="168" width="300" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="550" y="194" font-size="14" font-weight="700" fill="var(--text-primary)">3. 缩左边界：nums[mid] < target → left = mid + 1</text>
              <text x="550" y="218" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">未命中时向右移动，排除 mid，搜索区间变为 [mid+1, right)</text>
              <text x="550" y="240" font-size="12" fill="var(--algo-ptr-b)" class="diagram-hotspot-label">点击：为什么不减 1</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="boundary-compare-ro" tabindex="0">
              <rect x="70" y="288" width="620" height="66" rx="10" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="6 4"/>
              <text x="370" y="314" font-size="13" font-weight="700" fill="var(--accent)" text-anchor="middle">左闭右开模板：循环 while (left < right)，边界一致无需额外 +1/-1 修正</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "loop-condition-ro",
            title: "循环条件 left < right",
            detail: "在左闭右开区间 [left, right) 中，right 指向的是第一个‘不在候选区间’的位置。循环在 left == right 时停止，正好检查完所有元素。这种写法避免了必须手动减 1 的错误，代码更简洁。",
          },
          {
            id: "mid-calc-ro",
            title: "mid = (left + right) // 2 (右开区间)",
            detail: "同样的 mid 计算公式，但语义不同：right 是‘哨兵’位置。当 nums[mid] >= target 时，把 right 移到 mid，因为 mid 可能就是目标，不能直接丢弃，需要保留给后续检查。",
          },
          {
            id: "shrink-right-ro",
            title: "right = mid (在 >= 的条件下)",
            detail: "当 nums[mid] >= target 时，令 right = mid。因为区间是左闭右开，新区间 [left, mid) 仍然包含 mid 的左侧元素，但排除了 mid 本身。这样可以保证当 mid 就是目标时也能找到它。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "binary-search-std",
      title: "1. 标准二分查找",
      problemSummary:
        "在有序数组中查找目标值的标准实现，展示 L / mid / R 指针变化过程和区间收缩规则。",
      visualizerType: "array",
      presets: [
        { label: "预设 1：找到目标 9", value: "1,3,5,7,9,11,13 | 9" },
        { label: "预设 2：目标不存在 6", value: "1,3,5,7,9 | 6" },
        { label: "预设 3：单元素数组", value: "5 | 5" },
      ],
      inputHint: {
        hint: "输入“数组元素（逗号分隔） | 目标值”，例如：1,3,5,7,9,11,13 | 9",
        placeholder: "例如: 1,3,5,7,9,11,13 | 9",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|").map((s) => s.trim());
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
          return { ok: false, error: "请使用“数组元素 | 目标值”格式，例如：1,3,5,7,9,11,13 | 9" };
        }
        const arrStr = parts[0].replace(/^\[|\]$/g, "");
        const targetStr = parts[1];

        // Parse array
        const arrParts = arrStr.split(/[,，\s]+/).filter(Boolean);
        if (arrParts.length === 0 || arrParts.length > 16) {
          return { ok: false, error: "请输入 1 到 16 个整数。" };
        }

        const nums = [];
        for (const p of arrParts) {
          const v = Number(p);
          if (!Number.isInteger(v)) {
            return { ok: false, error: `非法数值 "${p}"：请输入整数。` };
          }
          nums.push(v);
        }

        // Parse target
        const target = Number(targetStr);
        if (!Number.isInteger(target)) {
          return { ok: false, error: `非法目标值 "${targetStr}"：请输入整数。` };
        }

        // Check array is sorted
        for (let i = 1; i < nums.length; i += 1) {
          if (nums[i] < nums[i - 1]) {
            return { ok: false, error: "数组必须是升序排列的。" };
          }
        }

        return { ok: true, data: { nums, target } };
      },
      code: {
        py: [
          "def binary_search_std(nums, target):",
          "    # 标准二分查找，闭区间模板 [left, right]",
          "    left, right = 0, len(nums) - 1",
          "    while left <= right:",
          "        mid = (left + right) // 2",
          "        if nums[mid] == target:",
          "            return mid    # found",
          "        elif nums[mid] < target:",
          "            left = mid + 1",
          "        else:",
          "            right = mid - 1    # 砍掉右半边",
          "    return -1    # not found",
        ].join("\n"),
        js: [
          "function binarySearchStd(nums, target) {",
          "  // 标准二分查找，闭区间模板 [left, right]",
          "  let left = 0, right = nums.length - 1;",
          "  while (left <= right) {",
          "    const mid = Math.floor((left + right) / 2);",
          "    if (nums[mid] === target) {",
          "      return mid;",
          "    } else if (nums[mid] < target) {",
          "      left = mid + 1;",
          "    } else {",
          "      right = mid - 1;",
          "    }",
          "  }",
          "  return -1;",
          "}",
        ].join("\n"),
      },
      generateSteps({ nums, target }) {
        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let stepsCount = 0;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
        });

        // Initial frame
        steps.push(makeFrame(
          0,
          "初始化搜索区间",
          `数组 ${nums.join(",")}，长度 ${nums.length}，要查找的目标值 ${target}。`,
          [1, 2], [1, 2],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
            { name: "left", value: "0", changed: true },
            { name: "right", value: String(right) },
            { name: "mid", value: "—" },
          ],
          {
            type: "array",
            mode: "cells",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [
              { index: left, name: "L", color: "a" },
              { index: right, name: "R", color: "b" },
            ],
            windowRange: { start: left, end: right, label: "当前搜索区间 [left, right]" },
          }
        ));

        while (left <= right && steps.length < MAX_STEPS) {
          stepsCount += 1;
          const mid = Math.floor((left + right) / 2);
          const midVal = nums[mid];

          const checkFrame = makeFrame(
            steps.length,
            `第 ${stepsCount} 次比较：检查 mid = ${mid}`,
            `计算中点 mid = (${left} + ${right}) // 2 = ${mid}，对应元素 nums[${mid}] = ${midVal}，与目标 ${target} 比较。`,
            [4, 5, 6, 7], [4, 5, 6, 7],
            [
              { name: "left", value: String(left) },
              { name: "right", value: String(right) },
              { name: "mid", value: String(mid), changed: true },
              { name: "nums[mid]", value: String(midVal), changed: true },
              { name: "比较结果", value: midVal === target ? "命中" : midVal < target ? "太小" : "太大" },
            ],
            {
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
            }
          );

          // Quiz prompt on first check (if not already found)
          if (stepsCount === 1 && midVal !== target) {
            checkFrame.quizPrompt = {
              question: `当前 nums[${mid}] = ${midVal}，目标 target = ${target}。下一步应该如何收缩搜索区间？`,
              options: [
                "nums[mid] < target 则 left = mid + 1；否则 right = mid - 1",
                "始终只向右缩一步 right -= 1",
                "把 left 和 right 同时向中间移动 1 步",
              ],
              answerIndex: 0,
              explanation: `比较后如果目标更大，丢弃左半边令 left = mid + 1；如果目标更小，丢弃右半边令 right = mid - 1，每次砍掉约一半候选区间。`,
            };
          }

          steps.push(checkFrame);

          if (midVal === target) {
            // Found frame
            steps.push(makeFrame(
              steps.length,
              `命中目标！下标 ${mid}`,
              `在下标 ${mid} 找到目标 ${target}！二分查找共 ${stepsCount} 次比较。`,
              [7, 8], [7, 8],
              [
                { name: "结果下标", value: String(mid), changed: true },
                { name: "比较次数", value: String(stepsCount) },
              ],
              {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx === mid ? "done" : "idle",
                })),
                pointers: [{ index: mid, name: "命中", color: "c" }],
                windowRange: undefined,
              }
            ));
            break;
          } else if (midVal < target) {
            left = mid + 1;
            steps.push(makeFrame(
              steps.length,
              `${midVal} < ${target}，舍弃左半边`,
              `由于 nums[${mid}] = ${midVal} 比 ${target} 小，它和它左边全都不可能是答案，令 left = mid + 1 = ${left}。`,
              [8, 9], [8, 9],
              [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right) },
                { name: "比较结果", value: "太小" },
              ],
              {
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
              }
            ));
          } else {
            right = mid - 1;
            steps.push(makeFrame(
              steps.length,
              `${midVal} > ${target}，舍弃右半边`,
              `由于 nums[${mid}] = ${midVal} 比 ${target} 大，它和它右边全都不可能是答案，令 right = mid - 1 = ${right}。`,
              [9, 10], [9, 10],
              [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
                { name: "比较结果", value: "太大" },
              ],
              {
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
              }
            ));
          }
        }

        // Not found frame (for presets where target doesn't exist in the array)
        // Check if the last frame is not a "found" frame
        const lastFrame = steps[steps.length - 1];
        if (lastFrame && lastFrame.title && !lastFrame.title.includes("命中目标")) {
          // Already has a final frame from the last iteration
          // Add a "not found" indication by checking if we should add extra context
          // The loop naturally ends, the last comparison frame already shows the final state
        }

        return steps;
      },
    },
    {
      id: "left-bound-search",
      title: "2. 寻找左边界（第一个 ≥ target）",
      problemSummary:
        "在含有重复元素的有序数组中查找第一个大于等于 target 的元素的下标。展示命中后不急着返回，而是继续收缩 right 逼近最左位置。",
      visualizerType: "array",
      presets: [
        { label: "重复元素查找 [1,2,2,2,3,5] target=2", value: "1,2,2,2,3,5 | 2" },
        { label: "无重复元素 [1,3,5,7] target=5", value: "1,3,5,7 | 5" },
        { label: "target 小于所有元素 [2,4,6] target=1", value: "2,4,6 | 1" },
      ],
      inputHint: {
        hint: "输入“数组元素（逗号分隔） | 目标值”，例如：1,2,2,2,3,5 | 2",
        placeholder: "例如: 1,2,2,2,3,5 | 2",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|").map((s) => s.trim());
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
          return { ok: false, error: "请使用“数组元素 | 目标值”格式，例如：1,2,2,2,3,5 | 2" };
        }
        const arrStr = parts[0].replace(/^\[|\]$/g, "");
        const targetStr = parts[1];

        // Parse array
        const arrParts = arrStr.split(/[,，\s]+/).filter(Boolean);
        if (arrParts.length === 0 || arrParts.length > 16) {
          return { ok: false, error: "请输入 1 到 16 个整数。" };
        }

        const nums = [];
        for (const p of arrParts) {
          const v = Number(p);
          if (!Number.isInteger(v)) {
            return { ok: false, error: `非法数值 "${p}"：请输入整数。` };
          }
          nums.push(v);
        }

        // Parse target
        const target = Number(targetStr);
        if (!Number.isInteger(target)) {
          return { ok: false, error: `非法目标值 "${targetStr}"：请输入整数。` };
        }

        // Check array is sorted
        for (let i = 1; i < nums.length; i += 1) {
          if (nums[i] < nums[i - 1]) {
            return { ok: false, error: "数组必须是升序排列的。" };
          }
        }

        return { ok: true, data: { nums, target } };
      },
      code: {
        py: [
          "def left_bound_search(nums, target):",
          "    # 寻找第一个 >= target 的元素下标（左边界搜索）",
          "    left, right = 0, len(nums) - 1",
          "    result = -1",
          "    while left <= right:",
          "        mid = (left + right) // 2",
          "        if nums[mid] >= target:",
          "            result = mid    # potential answer，记录下来",
          "            right = mid - 1   # 收缩 right 逼近最左位置",
          "        else:",
          "            left = mid + 1",
          "    return result",
        ].join("\n"),
        js: [
          "function leftBoundSearch(nums, target) {",
          "  // 寻找第一个 >= target 的元素下标（左边界搜索）",
          "  let left = 0, right = nums.length - 1;",
          "  let result = -1;",
          "  while (left <= right) {",
          "    const mid = Math.floor((left + right) / 2);",
          "    if (nums[mid] >= target) {",
          "      result = mid;  // potential answer，记录下来",
          "      right = mid - 1;  // 收缩 right 逼近最左位置",
          "    } else {",
          "      left = mid + 1;",
          "    }",
          "  }",
          "  return result;",
          "}",
        ].join("\n"),
      },
      generateSteps({ nums, target }) {
        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let result = -1;
        let stepsCount = 0;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
        });

        // Initial frame
        steps.push(makeFrame(
          0,
          "初始化搜索区间",
          `数组 ${nums.join(",")}，长度 ${nums.length}，要查找的目标值 ${target}。我们要找的第一个 “≥ target” 的元素下标。`,
          [1, 2, 3], [1, 2, 3],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
            { name: "left", value: "0", changed: true },
            { name: "right", value: String(right) },
            { name: "mid", value: "—" },
            { name: "result", value: "-1" },
          ],
          {
            type: "array",
            mode: "cells",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [
              { index: left, name: "L", color: "a" },
              { index: right, name: "R", color: "b" },
            ],
            windowRange: { start: left, end: right, label: "当前搜索区间 [left, right]" },
          }
        ));

        while (left <= right && steps.length < MAX_STEPS) {
          stepsCount += 1;
          const mid = Math.floor((left + right) / 2);
          const midVal = nums[mid];

          const checkFrame = makeFrame(
            steps.length,
            `第 ${stepsCount} 次比较：检查 mid = ${mid}`,
            `计算中点 mid = (${left} + ${right}) // 2 = ${mid}，对应元素 nums[${mid}] = ${midVal}，与目标 ${target} 比较。`,
            [4, 5, 6, 7], [4, 5, 6, 7],
            [
              { name: "left", value: String(left) },
              { name: "right", value: String(right) },
              { name: "mid", value: String(mid), changed: true },
              { name: "nums[mid]", value: String(midVal), changed: true },
              { name: "比较结果", value: midVal >= target ? "≥ target" : "< target" },
              { name: "result", value: result === -1 ? "-1" : String(result) },
            ],
            {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === mid ? "active" : "idle",
              })),
              pointers: [
                { index: left, name: "L", color: "a" },
                { index: mid, name: "mid", color: "c" },
                { index: right, name: "R", color: "b" },
              ],
              windowRange: { start: left, end: right, label: `区间长度 ${right - left + 1}` },
            }
          );

          // Quiz prompt on first comparison
          if (stepsCount === 1) {
            checkFrame.quizPrompt = {
              question: `当前检查 nums[${mid}] = ${midVal} ${midVal >= target ? "≥ target" : "< target"}。命中后我们要继续搜索左边找更左边的符合条件的元素，还是直接返回？`,
              options: [
                "记录 result = mid，继续向左搜索（right = mid - 1）",
                "直接返回 result",
              ],
              answerIndex: 0,
              explanation: `为了找到“第一个” ≥ target 的元素，我们不能直接返回。即使找到了 nums[mid] >= target，左边可能还有更早的符合条件元素。所以要记录 result = mid，然后令 right = mid - 1，继续在左半边搜索。`,
            };
          }

          steps.push(checkFrame);

          if (midVal >= target) {
            result = mid;
            right = mid - 1;
            steps.push(makeFrame(
              steps.length,
              `记录候选下标 ${mid}，缩右边界`,
              `nums[${mid}] = ${midVal} >= target，将其记录为潜在结果 ${result}，并令 right = mid - 1 在左半边继续搜索，看是否有更左边的 ≥ target 元素。`,
              [5, 6, 7], [5, 6, 7],
              [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
                { name: "result", value: String(result), changed: true },
              ],
              {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx === mid ? "done" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: mid, name: "候选", color: "c" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: { start: left, end: right, label: "缩小搜索区间" },
              }
            ));
          } else {
            left = mid + 1;
            steps.push(makeFrame(
              steps.length,
              `${midVal} < target，舍弃左半边`,
              `由于 nums[${mid}] = ${midVal} 比 ${target} 小，它和它左边全都不可能是答案，令 left = mid + 1 = ${left}。`,
              [8, 9], [8, 9],
              [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right) },
                { name: "比较结果", value: "< target" },
              ],
              {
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
                windowRange: left <= right ? { start: left, end: right, label: "剩余区间" } : undefined,
              }
            ));
          }
        }

        // Final frame: result
        if (steps.length > 0 && !steps[steps.length - 1].title.includes("最终结果")) {
          steps.push(makeFrame(
            steps.length,
            "最终结果",
            `在数组 ${nums.join(",")} 中，第一个 ≥ ${target} 的元素下标为 ${result}（对应元素 nums[${result}] = ${
              result >= 0 && result < nums.length ? nums[result] : "N/A"
            }）。`,
            [7], [7],
            [
              { name: "结果下标", value: String(result) },
              { name: "对应元素", value: result >= 0 && result < nums.length ? String(nums[result]) : "N/A" },
            ],
            {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === result && result >= 0 ? "done" : "idle",
              })),
              pointers: [{ index: result, name: "左边界", color: "c" }],
              windowRange: result >= 0 ? { start: result, end: result, label: "左边界位置" } : undefined,
            }
          ));
        }

        return steps;
      },
    },
    {
      id: "rotated-array-min",
      title: "3. 旋转排序数组找最小值",
      problemSummary:
        "在旋转排序数组中找到最小值元素。核心思路是比较 nums[mid] 与 nums[right] 判断哪半边有序，舍弃无序一半。",
      visualizerType: "array",
      presets: [
        { label: "预设 1：[4,5,6,7,0,1,2]", value: "4,5,6,7,0,1,2" },
        { label: "预设 2：[3,4,5,1,2]", value: "3,4,5,1,2" },
        { label: "预设 3：无旋转 [1,2,3,4]", value: "1,2,3,4" },
      ],
      inputHint: {
        hint: "输入“旋转后的数组元素（逗号分隔）”，例如：4,5,6,7,0,1,2",
        placeholder: "例如: 4,5,6,7,0,1,2",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|").map((s) => s.trim());
        if (parts.length !== 1 || !parts[0]) {
          return { ok: false, error: "请输入旋转后的数组元素（用逗号分隔），例如：4,5,6,7,0,1,2" };
        }
        const arrStr = parts[0].replace(/^\[|\]$/g, "");

        // Parse array
        const arrParts = arrStr.split(/[,，\s]+/).filter(Boolean);
        if (arrParts.length === 0 || arrParts.length > 16) {
          return { ok: false, error: "请输入 1 到 16 个整数。" };
        }

        const nums = [];
        for (const p of arrParts) {
          const v = Number(p);
          if (!Number.isInteger(v)) {
            return { ok: false, error: `非法数值 "${p}"：请输入整数。` };
          }
          nums.push(v);
        }

        // Check array is rotated sorted (optionally, just basic check)
        // For now, just validate it's integers
        return { ok: true, data: { nums } };
      },
      code: {
        py: [
          "def find_min_rotated(nums):",
          "    # 旋转排序数组找最小值",
          "    left, right = 0, len(nums) - 1",
          "    while left < right:",
          "        mid = (left + right) // 2",
          "        if nums[mid] > nums[right]:",
          "            # 中间元素比右端大，说明最小值在右半边（mid+1 ~ right）",
          "            left = mid + 1",
          "        else:",
          "            # nums[mid] <= nums[right]，说明右半边有序，最小值在左半边（含 mid）",
          "            right = mid",
          "    return nums[left]",
        ].join("\n"),
        js: [
          "function findMinRotated(nums) {",
          "  // 旋转排序数组找最小值",
          "  let left = 0, right = nums.length - 1;",
          "  while (left < right) {",
          "    const mid = Math.floor((left + right) / 2);",
          "    if (nums[mid] > nums[right]) {",
          "      // 中间元素比右端大，说明最小值在右半边（mid+1 ~ right）",
          "      left = mid + 1;",
          "    } else {",
          "      // nums[mid] <= nums[right]，说明右半边有序，最小值在左半边（含 mid）",
          "      right = mid;",
          "    }",
          "  }",
          "  return nums[left];",
          "}",
        ].join("\n"),
      },
      generateSteps({ nums }) {
        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let stepsCount = 0;

        // Helper to create a visual frame
        const makeFrame = (stepIndex, title, description,
          pyCodeLines, jsCodeLines,
          variables, visual) => ({
          stepIndex,
          title,
          description,
          codeLines: {
            py: pyCodeLines,
            js: jsCodeLines,
          },
          variables,
          visual,
        });

        // Initial frame
        steps.push(makeFrame(
          0,
          "初始化搜索区间",
          `旋转排序数组 ${nums.join(",")}，长度 ${nums.length}，使用双指针 left/right 寻找最小值。`,
          [1, 2, 3], [1, 2, 3],
          [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
            { name: "left", value: "0", changed: true },
            { name: "right", value: String(right) },
            { name: "mid", value: "—" },
          ],
          {
            type: "array",
            mode: "cells",
            items: nums.map((v, idx) => ({ value: v, state: "idle" })),
            pointers: [
              { index: left, name: "L", color: "a" },
              { index: right, name: "R", color: "b" },
            ],
            windowRange: { start: left, end: right, label: "当前搜索区间 [left, right]" },
          }
        ));

        while (left < right && steps.length < MAX_STEPS) {
          stepsCount += 1;
          const mid = Math.floor((left + right) / 2);
          const midVal = nums[mid];
          const rightVal = nums[right];

          const checkFrame = makeFrame(
            steps.length,
            `第 ${stepsCount} 次比较：检查 mid = ${mid}`,
            `计算中点 mid = (${left} + ${right}) // 2 = ${mid}，对应元素 nums[${mid}] = ${midVal}，与 nums[right] = ${rightVal} 比较。`,
            [4, 5, 6, 7], [4, 5, 6, 7],
            [
              { name: "left", value: String(left) },
              { name: "right", value: String(right) },
              { name: "mid", value: String(mid), changed: true },
              { name: "nums[mid]", value: String(midVal), changed: true },
              { name: "nums[right]", value: String(rightVal) },
              { name: "比较判断", value: midVal > rightVal ? "nums[mid] > nums[right]" : "nums[mid] <= nums[right]" },
            ],
            {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === mid || idx === right ? "active" : "idle",
              })),
              pointers: [
                { index: left, name: "L", color: "a" },
                { index: mid, name: "mid", color: "c" },
                { index: right, name: "R", color: "b" },
              ],
              windowRange: { start: left, end: right, label: `区间长度 ${right - left + 1}` },
            }
          );

          // Quiz prompt on first comparison
          if (stepsCount === 1) {
            checkFrame.quizPrompt = {
              question: `当前 nums[${mid}] = ${midVal} 与 nums[${right}] = ${rightVal} 的关系是 ${midVal > rightVal ? "mid > right" : "mid <= right"}。根据关系，我们要舍弃哪一半？`,
              options: [
                "舍弃左半段，最小值在右半段（left = mid + 1）",
                "舍弃右半段，最小值在左半段含 mid（right = mid）",
              ],
              answerIndex: midVal > rightVal ? 0 : 1,
              explanation: `如果 nums[mid] > nums[right]，说明中间元素比右端大，说明右半段（mid+1 ~ right）是无序的、必含最小值。如果 nums[mid] <= nums[right]，说明右半段有序，最小值一定在左半段（left ~ mid）里。`,
            };
          }

          steps.push(checkFrame);

          if (midVal > rightVal) {
            left = mid + 1;
            steps.push(makeFrame(
              steps.length,
              "舍弃左半段，最小值在右半段",
              `由于 nums[${mid}] = ${midVal} > nums[${right}] = ${rightVal}，中间元素比右端大，说明最小值一定在右半段（下标 mid+1 ~ right），令 left = mid + 1。`,
              [5, 6], [5, 6],
              [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right) },
              ],
              {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx >= left && idx <= right ? "idle" : "done",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: { start: left, end: right, label: "剩余搜索区间" },
              }
            ));
          } else {
            right = mid;
            steps.push(makeFrame(
              steps.length,
              "舍弃右半段（含 mid），最小值在左半段",
              `由于 nums[${mid}] = ${midVal} <= nums[${right}] = ${rightVal}，右半段有序，最小值一定在左半段（下标 left ~ mid）内，令 right = mid。`,
              [7, 8], [7, 8],
              [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
              ],
              {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx <= right ? "done" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: { start: left, end: right, label: "剩余搜索区间" },
              }
            ));
          }
        }

        // Final frame
        steps.push(makeFrame(
          steps.length,
          "找到最小值",
          `循环结束，left = right = ${left}，最小值为 nums[${left}] = ${nums[left]}。`,
          [7], [7],
          [
            { name: "最小值下标", value: String(left) },
            { name: "最小值", value: String(nums[left]), changed: true },
          ],
          {
            type: "array",
            mode: "cells",
            items: nums.map((v, idx) => ({
              value: v,
              state: idx === left ? "done" : "idle",
            })),
            pointers: [{ index: left, name: "最小值", color: "c" }],
            windowRange: undefined,
          }
        ));

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：(left + right) 溢出",
      badHtml: "在计算 mid 时直接使用 <code>(left + right) / 2</code>，当 left 和 right 都很大时可能导致整数溢出。",
      badCode: "mid = (left + right) / 2",
      goodHtml: "使用 <code>left + (right - left) / 2</code> 或 <code>Math.floor((left + right) / 2)</code>，避免溢出风险。",
      goodCode: "mid = left + Math.floor((right - left) / 2)",
      question: "面试追问：在 JavaScript 中整数溢出会怎样？JS 数字是 64 位浮点数，实际操作中通常安全，但在其他语言（如 Java/C++）中这非常重要。",
      answer: "在 Java/C++/Python 等语言中，(left + right) 可能超过 32/64 位整数范围导致溢出取反。通用写法 `left + (right - left) // 2` 可以规避这个问题，即使在 JS 中也推荐用于展示对边界情况的 awareness。",
    },
    {
      title: "踩坑 2：left = mid 导致的死循环",
      badHtml: "在收缩边界时写 <code>right = mid</code>（闭区间模板）而非 <code>right = mid - 1</code>，导致当目标不存在且 mid 靠近 right 时陷入死循环。",
      badCode: "if nums[mid] > target: right = mid",
      goodHtml: "在闭区间模板 [left, right] 中，必须写 <code>right = mid - 1</code>；在左闭右开模板 [left, right) 中，可以写 <code>right = mid</code>。",
      goodCode: "if nums[mid] > target: right = mid - 1",
      question: "面试追问：为什么左闭右开模板可以写 right = mid 而不死循环？",
      answer: "在 [left, right) 区间中，right 指向的是‘哨兵’位置（最后一个元素的下一个），令 right = mid 时可以排除 mid，且区间始终收缩因为 left < right 的终止条件保证了收缩。而闭区间 [left, right] 中 right 指向最后一个元素，直接令 right = mid 会保留 mid，导致循环可能不收缩。",
    },
  ],

  cheatsheet: [
    { name: "二分查找", time: "O(log n)", space: "O(1)", note: "要求数组有序", signals: ["有序数组", "每次砍半", "log 级别缩减"] },
    { name: "左边界查找", time: "O(log n)", space: "O(1)", note: "找第一个 ≥ target", signals: ["有序+重复元素", "命中继续左搜"] },
    { name: "旋转数组最小值", time: "O(log n)", space: "O(1)", note: "比较 mid 与 right", signals: ["旋转有序", "mid > right 判断"] },
    { name: "三种常见二分模板", time: "O(log n)", space: "O(1)", note: "闭区间[left,right] / 左闭右开[left,right) / 变体", signals: ["loop 条件", "mid计算", "边界收缩"] },
  ],

  quiz: [
    {
      question: "在闭区间二分查找模板 [left, right] 中，循环条件写成 `while (left < right)` 而不是 `while (left <= right)` 的后果是什么？",
      options: [
        "当只剩 1 个元素时会直接退出循环，可能漏掉最后一个候选",
        "计算 mid 时会溢出",
        "无法正确处理空数组",
        "无法处理单元素数组",
      ],
      answerIndex: 0,
      explanation: "在闭区间模板中，`left <= right` 表示即使 left 与 right 重合，仍然表示剩下 1 个元素还没检查。写成 `left < right` 会在只剩 1 个元素时直接退出，漏掉该元素的检查。",
    },
    {
      question: "在寻找‘第一个 ≥ target’的左边界二分时，命中目标后为什么要继续收缩 right = mid - 1 而不是直接返回？",
      options: [
        "为了找到更左边的第一个符合条件元素",
        "直接返回会浪费已有计算",
        "这样可以减少比较次数",
        "否则数组越界",
      ],
      answerIndex: 0,
      explanation: "为了找到‘第一个’ ≥ target 的元素，必须继续在左半边搜索。即便找到了 nums[mid] >= target，左边可能还有更早的符合条件元素。只会返回第一个遇到的，而不是真正的第一个。",
    },
    {
      question: "在旋转排序数组中找最小值，当 nums[mid] > nums[right] 时，最小值在哪一半？",
      options: [
        "左半段（含 mid）",
        "右半段（mid+1 ~ right）",
        "整个数组都是最小值",
        "无法判断",
      ],
      answerIndex: 1,
      explanation: "如果 nums[mid] > nums[right]，说明中间元素比右端大，这说明中间和右端之间的区间是无序的（是旋转点的右边），最小值一定在右半段（mid+1 ~ right）。",
    },
    {
      question: "以下哪项是避免二分查找中 (left + right) 溢出的通用写法？",
      options: [
        "left + (right - left) // 2",
        "(left + right) >>> 0",
        "Math.floor(left / 2) + Math.floor(right / 2)",
        "right - (right - left) // 2",
      ],
      answerIndex: 0,
      explanation: "`left + (right - left) // 2` 是经典的溢出规避写法。因为 `right - left` 一定小于或等于 `left + right`，不会导致整数溢出。在大多数语言中都是推荐做法。",
    },
  ],
};

export default TOPIC_DATA;