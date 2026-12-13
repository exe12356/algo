/* ==========================================================================
   02-array-two-pointers.js — 专题 02：数组、双指针与滑动窗口
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "02-array-two-pointers",
  order: 2,
  title: "数组、双指针与滑动窗口",
  subtitle: "把 O(n²) 暴力枚举降维成 O(n) 线性扫描的利器",
  level: "基础",
  estimatedTime: "50 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：两人夹逼 vs 伸缩尺</p>
    <p>
      双指针其实就干两件事，把原本“站在原地一个一个配对”的笨办法变成“两个指针默契配合”：
    </p>
    <ul>
      <li><strong>对撞指针（左右夹逼）</strong>：两个朋友站在走廊两端（L 和 R）往中间走，根据当前条件判断“哪一边不可能变得更好”，就把那一边往里挪一步，绝不走回头路。</li>
      <li><strong>快慢指针（读写分离）</strong>：一个“侦察兵（fast）”在前面探路找合格的元素，一个“记录员（slow）”负责把合格的元素原地抄写到前面，顺便把垃圾元素甩在后面。</li>
      <li><strong>滑动窗口（伸缩尺）</strong>：像一根弹性尺子在尺子上向右滑：<strong>右边吃进新元素</strong>，一旦发现窗口“超标/违规”，<strong>左边吐出旧元素</strong>直到重新合法。</li>
    </ul>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 暴力枚举：两层循环枚举所有 (i, j)</div>
        <div class="compare-body">
          <ul>
            <li>找最大盛水容器：枚举所有左右挡板组合 <code>(i, j)</code>，总共约 <code>n² / 2</code> 对。</li>
            <li>找最长无重复子串：枚举所有起点 <code>i</code> 和终点 <code>j</code>，再检查中间有没有重复，高达 <strong>O(n³)</strong> 或 <strong>O(n²)</strong>。</li>
            <li>问题根源：没有利用“单调性”或“窗口状态复用”，每次都从头算一遍。</li>
          </ul>
          <div class="compare-highlight">两层嵌套导致大量状态被反复判断，时间复杂度卡在 O(n²)。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 双指针 / 滑动窗口：指针单向不回头</div>
        <div class="compare-body">
          <ul>
            <li><strong>对撞指针</strong>：<code>L</code> 只向右、<code>R</code> 只向左，最多共走 <code>n</code> 步 → <strong>O(n)</strong>。</li>
            <li><strong>快慢指针</strong>：原地交换/覆盖，不需要额外数组 → <strong>空间 O(1)</strong>。</li>
            <li><strong>滑动窗口</strong>：<code>left</code> 和 <code>right</code> 都只往右走，每个元素最多进窗口 1 次、出窗口 1 次 → <strong>总操作 ≤ 2n = O(n)</strong>！</li>
          </ul>
          <div class="compare-highlight">核心原则：看清楚“为什么移动这个指针不会错过最优解”。</div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "三类双指针模板对比图",
    instruction: "切换不同双指针模型，点击图形中的热点了解移动规则和适用条件。",
    modes: [
      {
        id: "three-patterns",
        label: "三种经典双指针模型",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="对撞指针、快慢指针与滑动窗口对比图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="collide" tabindex="0">
              <rect x="40" y="38" width="680" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="60" y="64" font-size="14" font-weight="700" fill="var(--text-primary)">1. 对撞指针（L →   ← R）</text>
              <text x="60" y="88" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">[ 1 , 8 , 6 , 2 , 5 , 4 , 8 , 3 , 7 ]</text>
              <text x="480" y="64" font-size="12" fill="var(--algo-ptr-a)" font-weight="700">典型：盛水容器 / 有序两数之和</text>
              <text x="480" y="88" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击看：为什么只移较短的一边？</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="fast-slow" tabindex="0">
              <rect x="40" y="138" width="680" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="60" y="164" font-size="14" font-weight="700" fill="var(--text-primary)">2. 同向快慢指针（slow →   fast →→）</text>
              <text x="60" y="188" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">[ 已整理区 0..slow-1 ]  |  fast 向前探路</text>
              <text x="480" y="164" font-size="12" fill="var(--algo-done-border)" font-weight="700">典型：移动零 / 原地去重</text>
              <text x="480" y="188" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击看：slow 指针的区间不变量</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="sliding-win" tabindex="0">
              <rect x="40" y="238" width="680" height="86" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="60" y="264" font-size="14" font-weight="700" fill="var(--text-primary)">3. 滑动窗口（[left ... right] 伸缩尺）</text>
              <text x="60" y="288" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">右扩进窗口 → 不合法时 while 左缩 → 更新答案</text>
              <text x="480" y="264" font-size="12" fill="var(--algo-ptr-c)" font-weight="700">典型：无重复最长子串 / 最小覆盖子串</text>
              <text x="480" y="288" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击看：滑动窗口四步固定模板</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "collide",
            title: "对撞指针不变量：移动短板才有可能变大",
            detail: "面积 = min(height[L], height[R]) × (R - L)。假设左边更短，如果把右边 R 往左移，宽度肯定变小，而新高度最多还是等于左边高度，面积一定更小！因此移动长边毫无意义，只能把短边 L 往里移。",
          },
          {
            id: "fast-slow",
            title: "快慢指针不变量：[0, slow) 全是已处理好的合法元素",
            detail: "以“移动零”为例：fast 每次向右走 1 步；只要遇到非零数，就把它和 nums[slow] 交换，然后 slow += 1。这样始终保证 [0, slow) 全是非零数，[slow, fast) 全是零。",
          },
          {
            id: "sliding-win",
            title: "滑动窗口万能模板：右进 → while 缩左 → 记录答案",
            detail: "当要求“满足某条件的最长子串/子数组”时：\n1. right 右移 1 步，把 s[right] 纳入窗口状态；\n2. while 窗口内出现违规（比如某字符计数 > 1）：移出 s[left] 并 left += 1；\n3. 此时窗口必定合法，用 right - left + 1 更新最大长度。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "container-with-most-water",
      title: "1. 对撞指针：盛最多水的容器",
      problemSummary:
        "给定一个整数数组 height，每条垂线高度为 height[i]。找出两条线与 x 轴构成的容器，使其能容纳最多的水（水量 = 两线较短高度 × 水平间距）。",
      visualizerType: "array",
      presets: [
        { label: "经典用例 [1,8,6,2,5,4,8,3,7]", value: "1,8,6,2,5,4,8,3,7" },
        { label: "对称双峰 [4,3,2,1,4]", value: "4,3,2,1,4" },
        { label: "单调递增 [1,2,3,4,5,6]", value: "1,2,3,4,5,6" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数（2 ~ 14 个），如：1,8,6,2,5,4,8,3,7",
        placeholder: "例如: 1,8,6,2,5,4,8,3,7",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 14) {
          return { ok: false, error: "请输入 2 到 14 个非负整数（用逗号分隔）。" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || v < 0 || v > 99) {
            return { ok: false, error: `非法数值 "${p}"：请使用 0 ~ 99 的整数。` };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def max_area(height):",
          "    left, right = 0, len(height) - 1",
          "    best = 0",
          "    while left < right:",
          "        h = min(height[left], height[right])",
          "        best = max(best, h * (right - left))",
          "        if height[left] < height[right]:",
          "            left += 1",
          "        else:",
          "            right -= 1",
          "    return best",
        ].join("\n"),
        js: [
          "function maxArea(height) {",
          "  let left = 0, right = height.length - 1;",
          "  let best = 0;",
          "  while (left < right) {",
          "    const h = Math.min(height[left], height[right]);",
          "    best = Math.max(best, h * (right - left));",
          "    if (height[left] < height[right]) {",
          "      left += 1;",
          "    } else {",
          "      right -= 1;",
          "    }",
          "  }",
          "  return best;",
          "}",
        ].join("\n"),
      },
      generateSteps(height) {
        const steps = [];
        let left = 0;
        let right = height.length - 1;
        let best = 0;
        let bestPair = null;
        let promptAdded = false;

        steps.push({
          stepIndex: 0,
          title: "初始化左右指针在数组两端",
          description: `把 L 放在最左端 0（高度 ${height[left]}），R 放在最右端 ${right}（高度 ${height[right]}），此时宽度最大。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "left", value: String(left), changed: true },
            { name: "right", value: String(right), changed: true },
            { name: "best", value: "0", changed: true },
          ],
          visual: {
            type: "array",
            mode: "bars",
            items: height.map((v) => ({ value: v, state: "idle" })),
            pointers: [
              { index: left, name: "L", color: "a" },
              { index: right, name: "R", color: "b" },
            ],
          },
        });

        while (left < right && steps.length < MAX_STEPS) {
          const h = Math.min(height[left], height[right]);
          const width = right - left;
          const area = h * width;
          const isNewBest = area > best;
          if (isNewBest) {
            best = area;
            bestPair = [left, right];
          }

          const calcFrame = {
            stepIndex: steps.length,
            title: `计算当前容器水量：${h} × ${width} = ${area}`,
            description: `左边 height[${left}]=${height[left]}，右边 height[${right}]=${height[right]}。水面受短板限制取 min = ${h}，宽度为 ${width}，水量 = ${area}。${
              isNewBest ? `刷新最大水量 best = ${best}！` : `未超过当前最大水量 best = ${best}。`
            }`,
            codeLines: { py: [4, 5, 6], js: [4, 5, 6] },
            variables: [
              { name: "left", value: String(left) },
              { name: "right", value: String(right) },
              { name: "area", value: String(area), changed: true },
              { name: "best", value: String(best), changed: isNewBest },
            ],
            visual: {
              type: "array",
              mode: "bars",
              items: height.map((v, idx) => ({
                value: v,
                state: idx === left || idx === right ? (isNewBest ? "done" : "active") : "idle",
              })),
              pointers: [
                { index: left, name: "L", color: "a" },
                { index: right, name: "R", color: "b" },
              ],
              waterArea: { leftIdx: left, rightIdx: right, height: h, area },
            },
          };

          if (!promptAdded && height[left] !== height[right]) {
            promptAdded = true;
            const moveLeft = height[left] < height[right];
            calcFrame.quizPrompt = {
              question: `当前 height[${left}] = ${height[left]}，height[${right}] = ${height[right]}。下一步应该移动哪个指针，为什么？`,
              options: [
                "移动较短的那一侧指针",
                "移动较长的那一侧指针",
                "同时移动 L 和 R",
              ],
              answerIndex: 0,
              explanation: `应该移动较短的一侧（${moveLeft ? "L 右移" : "R 左移"}）。因为宽度肯定会变小，如果保留短板，水位高度不可能增加，面积只会更小！`,
            };
          }

          steps.push(calcFrame);

          if (height[left] < height[right]) {
            left += 1;
            steps.push({
              stepIndex: steps.length,
              title: "左边较短，L 向右移动一步",
              description: `因为 height[L] < height[R]，把短板 L 右移到 ${left} 寻找更高的柱子。`,
              codeLines: { py: [7, 8], js: [7, 8] },
              variables: [
                { name: "left", value: String(left), changed: true },
                { name: "right", value: String(right) },
                { name: "best", value: String(best) },
              ],
              visual: {
                type: "array",
                mode: "bars",
                items: height.map((v, idx) => ({
                  value: v,
                  state: idx === left || idx === right ? "active" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
              },
            });
          } else {
            right -= 1;
            steps.push({
              stepIndex: steps.length,
              title: "右边较短或相等，R 向左移动一步",
              description: `把 R 左移到 ${right} 寻找更高的柱子。`,
              codeLines: { py: [9, 10], js: [9, 10] },
              variables: [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
                { name: "best", value: String(best) },
              ],
              visual: {
                type: "array",
                mode: "bars",
                items: height.map((v, idx) => ({
                  value: v,
                  state: idx === left || idx === right ? "active" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
              },
            });
          }
        }

        const finalH = bestPair ? Math.min(height[bestPair[0]], height[bestPair[1]]) : 0;
        steps.push({
          stepIndex: steps.length,
          title: `双指针相遇，最大水量为 ${best}`,
          description: `L 和 R 相遇于下标 ${left}，所有候选边界已检查完毕，最终最大水量为 ${best}。`,
          codeLines: { py: [11], js: [13] },
          variables: [{ name: "最终 best", value: String(best), changed: true }],
          visual: {
            type: "array",
            mode: "bars",
            items: height.map((v, idx) => ({
              value: v,
              state: bestPair && (idx === bestPair[0] || idx === bestPair[1]) ? "done" : "idle",
            })),
            waterArea: bestPair
              ? { leftIdx: bestPair[0], rightIdx: bestPair[1], height: finalH, area: best }
              : undefined,
          },
        });
        return steps;
      },
    },

    {
      id: "move-zeroes",
      title: "2. 快慢指针：原地移动零",
      problemSummary:
        "给定数组 nums，把所有 0 移动到数组末尾，同时保持非零元素的相对顺序，且必须原地操作（空间复杂度 O(1)）。",
      visualizerType: "array",
      presets: [
        { label: "常规用例 [0,1,0,3,12]", value: "0,1,0,3,12" },
        { label: "全零开头 [0,0,0,5,2]", value: "0,0,0,5,2" },
        { label: "无零数组 [1,2,3,4]", value: "1,2,3,4" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数（2 ~ 14 个），如：0,1,0,3,12",
        placeholder: "例如: 0,1,0,3,12",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 14) {
          return { ok: false, error: "请输入 2 到 14 个整数。" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || Math.abs(v) > 99) {
            return { ok: false, error: `非法整数 "${p}"（范围 -99 ~ 99）。` };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def move_zeroes(nums):",
          "    slow = 0",
          "    for fast in range(len(nums)):",
          "        if nums[fast] != 0:",
          "            nums[slow], nums[fast] = nums[fast], nums[slow]",
          "            slow += 1",
          "    return nums",
        ].join("\n"),
        js: [
          "function moveZeroes(nums) {",
          "  let slow = 0;",
          "  for (let fast = 0; fast < nums.length; fast += 1) {",
          "    if (nums[fast] !== 0) {",
          "      [nums[slow], nums[fast]] = [nums[fast], nums[slow]];",
          "      slow += 1;",
          "    }",
          "  }",
          "  return nums;",
          "}",
        ].join("\n"),
      },
      generateSteps(inputNums) {
        const nums = inputNums.slice();
        const steps = [];
        let slow = 0;
        let promptAdded = false;

        steps.push({
          stepIndex: 0,
          title: "初始化 slow = 0",
          description: "slow 指向下一个非零元素应该放入的位置，fast 负责从左到右扫描整个数组。",
          codeLines: { py: [2], js: [2] },
          variables: [
            { name: "slow", value: "0", changed: true },
            { name: "nums", value: `[${nums.join(",")}]` },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: nums.map((v) => ({ value: v, state: "idle" })),
            pointers: [{ index: 0, name: "slow", color: "a" }],
          },
        });

        for (let fast = 0; fast < nums.length && steps.length < MAX_STEPS; fast += 1) {
          const val = nums[fast];
          const inspectFrame = {
            stepIndex: steps.length,
            title: `fast=${fast} 检查 nums[${fast}] = ${val}`,
            description:
              val === 0
                ? `nums[${fast}] 是 0，跳过不处理！slow 保持在 ${slow} 等待下一个非零元素。`
                : `nums[${fast}] = ${val} 是非零元素！需要把它换到 slow = ${slow} 的位置。`,
            codeLines: { py: [3, 4], js: [3, 4] },
            variables: [
              { name: "slow", value: String(slow) },
              { name: "fast", value: String(fast), changed: true },
              { name: "nums[fast]", value: String(val), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => ({
                value: v,
                state: idx === fast ? "active" : idx < slow ? "done" : "idle",
              })),
              pointers: [
                { index: slow, name: "slow", color: "a" },
                { index: fast, name: "fast", color: "b" },
              ],
            },
          };

          if (!promptAdded && val !== 0 && slow < fast) {
            promptAdded = true;
            inspectFrame.quizPrompt = {
              question: `现在 slow=${slow}（值是0），fast=${fast}（非零值 ${val}）。交换后 slow 应该怎样变化？`,
              options: ["slow 不动", "slow += 1", "slow 跳到 fast + 1"],
              answerIndex: 1,
              explanation: "交换后 nums[slow] 已经是刚放好的非零元素了，所以只需 slow += 1 准备迎接下一个非零数！",
            };
          }

          steps.push(inspectFrame);

          if (val !== 0) {
            const needSwap = slow !== fast;
            const tmp = nums[slow];
            nums[slow] = nums[fast];
            nums[fast] = tmp;
            const oldSlow = slow;
            slow += 1;

            steps.push({
              stepIndex: steps.length,
              title: needSwap ? `交换下标 ${oldSlow} 与 ${fast}，slow 前进到 ${slow}` : `已在正确位置，slow 前进到 ${slow}`,
              description: needSwap
                ? `把 ${nums[oldSlow]} 换到下标 ${oldSlow}，0 被换到下标 ${fast}，接着 slow += 1 变为 ${slow}。`
                : `slow 和 fast 重合在 ${oldSlow}，原地自交换后 slow += 1 变为 ${slow}。`,
              codeLines: { py: [5, 6], js: [5, 6] },
              variables: [
                { name: "slow", value: String(slow), changed: true },
                { name: "fast", value: String(fast) },
                { name: "nums", value: `[${nums.join(",")}]`, changed: needSwap },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v, idx) => ({
                  value: v,
                  state: idx === oldSlow || idx === fast ? (needSwap ? "swap" : "done") : idx < slow ? "done" : "idle",
                })),
                pointers: [
                  { index: slow, name: "slow", color: "a" },
                  { index: fast, name: "fast", color: "b" },
                ],
              },
            });
          }
        }

        steps.push({
          stepIndex: steps.length,
          title: "整理完成！所有 0 已移至末尾",
          description: `下标 0..${slow - 1} 为保持原序的非零元素，末尾全部是 0，结果 [${nums.join(", ")}]。`,
          codeLines: { py: [7], js: [9] },
          variables: [{ name: "结果 nums", value: `[${nums.join(",")}]`, changed: true }],
          visual: {
            type: "array",
            mode: "cells",
            items: nums.map((v) => ({
              value: v,
              state: v !== 0 ? "done" : "idle",
            })),
          },
        });
        return steps;
      },
    },

    {
      id: "longest-substring-window",
      title: "3. 滑动窗口：无重复字符的最长子串",
      problemSummary:
        "给定一个字符串 s，找出其中不含有重复字符的最长连续子串的长度。用滑动窗口右扩左缩，每个字符最多进出窗口各一次。",
      visualizerType: "array",
      presets: [
        { label: '经典用例 "abcabcbb"', value: "abcabcbb" },
        { label: '全相同 "bbbbb"', value: "bbbbb" },
        { label: '回退收缩 "abcbda"', value: "abcbda" },
      ],
      inputHint: {
        hint: "输入长度 2 ~ 14 的字符串（无空格），如：abcabcbb",
        placeholder: "例如: abcabcbb",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!/^[A-Za-z0-9]+$/.test(s)) {
          return { ok: false, error: "请输入不含空格、仅含字母或数字的连续字符串，如 abcabcbb。" };
        }
        if (s.length < 2 || s.length > 14) {
          return { ok: false, error: "请输入长度为 2 ~ 14 的字符串。" };
        }
        return { ok: true, data: s };
      },
      code: {
        py: [
          "def length_of_longest_substring(s):",
          "    window = set()",
          "    left = 0",
          "    best = 0",
          "    for right, ch in enumerate(s):",
          "        while ch in window:",
          "            window.remove(s[left])",
          "            left += 1",
          "        window.add(ch)",
          "        best = max(best, right - left + 1)",
          "    return best",
        ].join("\n"),
        js: [
          "function lengthOfLongestSubstring(s) {",
          "  const window = new Set();",
          "  let left = 0, best = 0;",
          "  for (let right = 0; right < s.length; right += 1) {",
          "    const ch = s[right];",
          "    while (window.has(ch)) {",
          "      window.delete(s[left]);",
          "      left += 1;",
          "    }",
          "    window.add(ch);",
          "    best = Math.max(best, right - left + 1);",
          "  }",
          "  return best;",
          "}",
        ].join("\n"),
      },
      generateSteps(s) {
        const chars = s.split("");
        const steps = [];
        const win = new Set();
        let left = 0;
        let best = 0;
        let promptAdded = false;

        steps.push({
          stepIndex: 0,
          title: "初始化空窗口与 left = 0",
          description: `准备用滑动窗口扫描字符串 "${s}"，集合 window 记录当前窗口内有哪些字符。`,
          codeLines: { py: [2, 3, 4], js: [2, 3] },
          variables: [
            { name: "left", value: "0", changed: true },
            { name: "best", value: "0", changed: true },
            { name: "window", value: "{}" },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: chars.map((ch) => ({ value: ch, state: "idle" })),
            pointers: [{ index: 0, name: "L", color: "a" }],
            auxRows: [{ title: "window 集合", items: ["（空）"] }],
          },
        });

        for (let right = 0; right < chars.length && steps.length < MAX_STEPS; right += 1) {
          const ch = chars[right];
          if (win.has(ch)) {
            const dupFrame = {
              stepIndex: steps.length,
              title: `right=${right} 遇到重复字符 '${ch}'！`,
              description: `新字符 '${ch}' 已经在窗口 [${left}..${right - 1}] 里出现过了！必须不断把 left 往右缩，直到把之前的 '${ch}' 踢出窗口。`,
              codeLines: { py: [5, 6], js: [4, 5, 6] },
              variables: [
                { name: "left", value: String(left) },
                { name: "right", value: String(right), changed: true },
                { name: "ch", value: `'${ch}'`, changed: true },
                { name: "window", value: `{${Array.from(win).join(",")}}` },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: chars.map((c, idx) => ({
                  value: c,
                  state: idx === right ? "error" : idx >= left && idx < right ? "active" : "idle",
                })),
                pointers: [
                  { index: left, name: "L", color: "a" },
                  { index: right, name: "R", color: "b" },
                ],
                windowRange: { start: left, end: right, label: "出现重复！" },
                auxRows: [{ title: "window 集合", items: Array.from(win) }],
              },
            };

            if (!promptAdded) {
              promptAdded = true;
              dupFrame.quizPrompt = {
                question: `当前遇到了重复字符 '${ch}'，为什么需要用 while 循环缩 left，而不是只缩一次 if？`,
                options: [
                  "因为重复的那个字符可能躲在窗口中间，需要一直左缩直到把它移除",
                  "只是习惯写法，if 和 while 效果一样",
                  "为了把整个窗口清空重置",
                ],
                answerIndex: 0,
                explanation: `如果窗口是 "abcb"，新来 'b' 时，旧的 'b' 在中间，必须先踢掉 'a' 再踢掉 'b'，所以必须用 while 一直收缩到不再包含 '${ch}'！`,
              };
            }

            steps.push(dupFrame);

            while (win.has(ch) && steps.length < MAX_STEPS) {
              const removed = chars[left];
              win.delete(removed);
              left += 1;
              steps.push({
                stepIndex: steps.length,
                title: `左缩移出 '${removed}'，left → ${left}`,
                description: `从集合移除 s[${left - 1}] = '${removed}'，left 移动到 ${left}。${
                  win.has(ch) ? `窗口中仍包含 '${ch}'，继续收缩。` : `窗口中已无 '${ch}'，收缩结束！`
                }`,
                codeLines: { py: [7, 8], js: [7, 8] },
                variables: [
                  { name: "left", value: String(left), changed: true },
                  { name: "right", value: String(right) },
                  { name: "window", value: win.size ? `{${Array.from(win).join(",")}}` : "{}", changed: true },
                ],
                visual: {
                  type: "array",
                  mode: "cells",
                  items: chars.map((c, idx) => ({
                    value: c,
                    state: idx === right ? "active" : idx >= left && idx < right ? "active" : "idle",
                  })),
                  pointers: [
                    { index: left, name: "L", color: "a" },
                    { index: right, name: "R", color: "b" },
                  ],
                  windowRange: left <= right ? { start: left, end: right, label: "收缩中" } : undefined,
                  auxRows: [{ title: "window 集合", items: win.size ? Array.from(win) : ["（空）"] }],
                },
              });
            }
          }

          win.add(ch);
          const len = right - left + 1;
          const improved = len > best;
          if (improved) best = len;

          steps.push({
            stepIndex: steps.length,
            title: `加入 '${ch}'，当前合法窗口长度 = ${len}`,
            description: `把 '${ch}' 加入 window，当前窗口 [${left}..${right}]（"${chars.slice(left, right + 1).join("")}"）无重复，长度 ${len}。${
              improved ? `刷新最长记录 best = ${best}！` : `最长记录保持 best = ${best}。`
            }`,
            codeLines: { py: [9, 10], js: [10, 11] },
            variables: [
              { name: "left", value: String(left) },
              { name: "right", value: String(right), changed: true },
              { name: "当前长度", value: String(len), changed: true },
              { name: "best", value: String(best), changed: improved },
              { name: "window", value: `{${Array.from(win).join(",")}}`, changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: chars.map((c, idx) => ({
                value: c,
                state: idx >= left && idx <= right ? "done" : "idle",
              })),
              pointers: [
                { index: left, name: "L", color: "a" },
                { index: right, name: "R", color: "b" },
              ],
              windowRange: { start: left, end: right, label: `合法长度 ${len}` },
              auxRows: [{ title: "window 集合", items: Array.from(win) }],
            },
          });
        }

        steps.push({
          stepIndex: steps.length,
          title: `扫描结束，最长无重复子串长度为 ${best}`,
          description: `字符串 "${s}" 的全部字符已遍历完成，最终答案 best = ${best}。`,
          codeLines: { py: [11], js: [13] },
          variables: [{ name: "最终 best", value: String(best), changed: true }],
          visual: {
            type: "array",
            mode: "cells",
            items: chars.map((c) => ({ value: c, state: "idle" })),
            auxRows: [{ title: "最终答案", items: [`最长长度 = ${best}`] }],
          },
        });
        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：滑动窗口收缩时把 while 写成 if",
      badHtml: "遇到重复字符时只判断一次 <code>if ch in window</code>，导致踢掉最左字符后重复字符依然留在窗口里。",
      badCode: "if ch in window:\n    window.remove(s[left])\n    left += 1",
      goodHtml: "必须用 <code>while ch in window</code> 连续吐出左侧字符，直到导致冲突的那一个旧字符也被移出为止。",
      goodCode: "while ch in window:\n    window.remove(s[left])\n    left += 1",
      question: "面试追问：用了两层循环（for 里套 while），时间复杂度会不会退化成 O(n²)？",
      answer: "不会！left 指针只会从 0 一直向右递增到 n-1，整个过程中 while 里的 left += 1 总执行次数加起来最多 n 次，所以总操作次数 ≤ 2n，严格 O(n)。",
    },
    {
      title: "踩坑 2：对撞指针循环条件写成 left <= right 还是 left < right",
      badHtml: "像盛水容器或有序两数之和这种需要“两个不同下标”的问题，写成 <code>left <= right</code> 会导致同一个元素和自己配对。",
      badCode: "while left <= right:  # 两数之和可能把自己加两遍\n    ...",
      goodHtml: "需要两个不同位置时用 <code>left < right</code>；而在原地反转/双指针覆盖时，具体看中间元素是否还需处理。",
      goodCode: "while left < right:  # 保证左右指针绝不指向同一个元素\n    ...",
      question: "面试追问：如果题目改成“有序数组中可能存在重复元素”，找所有不重复的三元组（三数之和），怎么去重？",
      answer: "先排序，固定第一个数 nums[i] 后内部用双指针。注意两点去重：1) i > 0 且 nums[i] == nums[i-1] 时跳过 i；2) 找到一组解后，left 和 right 分别跳过相邻相等的值。",
    },
  ],

  cheatsheet: [
    { name: "对撞指针 (L / R)", time: "O(n)", space: "O(1)", note: "通常要求有序或具备单调性", signals: ["有序数组两数之和", "三数之和", "盛水容器", "回文串判断"] },
    { name: "快慢指针 (slow / fast)", time: "O(n)", space: "O(1)", note: "原地修改且保序", signals: ["原地移除元素", "移动零", "删除有序数组重复项"] },
    { name: "不定长滑动窗口", time: "O(n)", space: "O(字符集/k)", note: "满足单调扩张收缩性质（非负/计数）", signals: ["最长/最短子串", "连续子数组", "至多包含 K 个"] },
    { name: "定长滑动窗口", time: "O(n)", space: "O(1) ~ O(k)", note: "一进一出维持固定宽度 k", signals: ["长度为 k 的子数组", "最大平均值", "字母异位词"] },
  ],

  quiz: [
    {
      question: "在“盛最多水的容器”中，为什么每次只移动较短的一侧指针不会错过最优解？",
      options: [
        "因为较长的一侧一定不在最优解里",
        "保留短板而向内移动长板，宽度变小且水位上限被短板锁死，面积一定变小",
        "因为数组是有序的",
        "其实可能错过，只是概率很小",
      ],
      answerIndex: 1,
      explanation: "短板决定了当前水位的上限，往内移动长板只会让底边变窄、水面不可能变高，所以所有以当前短板为界的更窄组合都不可能更优，可以放心淘汰它。",
    },
    {
      question: "以下哪种问题最不适合直接用“滑动窗口”解决？",
      options: [
        "正整数数组中，和 ≥ target 的最短连续子数组",
        "字符串中无重复字符的最长子串",
        "包含正数和负数的数组中，和等于 k 的子数组个数",
        "长度固定为 k 的子数组最大平均值",
      ],
      answerIndex: 2,
      explanation: "滑动窗口要求窗口放大/缩小时状态具有单调性。如果数组含负数，右扩可能让和变小、左缩可能让和变大，失去了单调性，应改用“前缀和 + 哈希表”。",
    },
    {
      question: "用快慢指针原地移动零（把非零数往前换）时，区间 [0, slow) 始终满足什么性质？",
      options: [
        "全部是 0",
        "全部是已经排好序的数字",
        "全部是保持原本相对顺序的非零元素",
        "包含未检查的随机元素",
      ],
      answerIndex: 2,
      explanation: "每次 fast 发现非零元素就交换到 slow 处并让 slow += 1，因此 slow 左侧 [0, slow) 永远存着按原顺序放好的非零元素。",
    },
  ],
};

export default TOPIC_DATA;
