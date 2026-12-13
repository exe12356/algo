/* ==========================================================================
   15-greedy-intervals.js — 贪心策略与区间调度
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "15-greedy-intervals",
  order: 15,
  title: "贪心策略与区间调度",
  subtitle: "尽可能多地安排不冲突的会议、跳跃覆盖范围、饼干分发匹配。",
  level: "核心",
  estimatedTime: "45 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：最优安排</p>
    <p>无论是会议室预订、任务调度还是资源分配，贪心算法 always 选择当前看起来最好的选项，从而得到全局最优解。</p>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">暴力枚举（无策略</div>
        <div class="compare-body">
          <ul>
            <li>穷举所有可能的子集或排列，计算量爆炸</li>
            <li>不考虑区间重叠，浪费大量无效计算</li>
          </ul>
          <div class="compare-highlight">数据规模稍大直接超时</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">贪心策略</div>
        <div class="compare-body">
          <ul>
            <li>合并区间：按起点排序后线性扫描，O(n log n)</li>
            <li>跳跃游戏：维护最大可达边，O(n)</li>
            <li>分发饼干：双指针匹配，O(n log n)</li>
          </ul>
          <div class="compare-highlight">每一步都是 locally 最优，却能得到 globally 最优解</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "区间重叠关系三种情况热点",
    instruction: "点击下方数轴上的不同区间组合，查看三种重叠关系：相交、包含、相离。",
    modes: [
      {
        id: "interval-overlap",
        label: "区间重叠三种情况",
        svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="区间重叠三种情况热点>\n          <rect x="20" y="20" width="720" height="320" rx="12" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
          <g class="diagram-hotspot" data-hotspot="intersect" tabindex="0">
            <line x1="150" y1="80" x2="320" y2="80" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="150" y1="80" x2="150" y2="180" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="320" y1="80" x2="320" y2="180" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="320" y1="180" x2="500" y2="180" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="500" y1="180" x2="500" y2="80" stroke="var(--algo-error-border)" stroke-width="2"/>
            <line x1="500" y1="80" x2="320" y2="80" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="235" y="110" font-size="12" font-weight="700" fill="var(--text-primary)">区间 A</text>
            <text x="410" y="110" font-size="12" font-weight="700" fill="var(--text-primary)">区间 B</text>
            <text x="235" y="85" font-size="10" fill="var(--text-muted)">相交</text>
          </g>
          <g class="diagram-hotspot" data-hotspot="contain" tabindex="0">
            <line x1="350" y1="200" x2="500" y2="200" stroke="var(--algo-active-border)" stroke-width="2"/>
            <line x1="350" y1="200" x2="350" y2="280" stroke="var(--algo-active-border)" stroke-width="2"/>
            <line x1="500" y1="200" x2="500" y2="280" stroke="var(--algo-active-border)" stroke-width="2"/>
            <line x1="400" y1="220" x2="450" y2="260" stroke="var(--algo-active-border)" stroke-width="2"/>
            <line x1="450" y1="260" x2="500" y2="280" stroke="var(--algo-active-border)" stroke-width="2"/>
            <text x="355" y="210" font-size="12" font-weight="700" fill="var(--text-primary)">区间 A</text>
            <text x="505" y="210" font-size="12" font-weight="700" fill="var(--text-primary)">区间 B</text>
            <text x="355" y="205" font-size="10" fill="var(--text-muted)">包含</text>
          </g>
          <g class="diagram-hotspot" data-hotspot="separate" tabindex="0">
            <line x1="150" y1="320" x2="250" y2="320" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="250" y1="320" x2="250" y2="260" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="150" y1="320" x2="150" y2="260" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="350" y1="320" x2="450" y2="320" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="350" y1="260" x2="350" y2="320" stroke="var(--algo-done-border)" stroke-width="2"/>
            <line x1="450" y1="260" x2="450" y2="320" stroke="var(--algo-done-border)" stroke-width="2"/>
            <text x="200" y="332" font-size="10" fill="var(--text-muted)">相离</text>
            <text x="300" y="332" font-size="10" fill="var(--text-muted)">相离</text>
            <text x="155" y="310" font-size="12" font-weight="700" fill="var(--text-primary)">区间 A</text>
            <text x="455" y="310" font-size="12" font-weight="700" fill="var(--text-primary)">区间 B</text>
          </g>
        </svg>`,        hotspots: [
          {
            id: "intersect",
            title: "相交：两个区间有重叠部分",
            detail: "两个区间 [L1, R1] [L2, R2] 相交的条件是 L1 <= R2 && L2 <= R1。此时合并后的区间是 [min(L1,L2), max(R1,R2)]。",
          },
          {
            id: "contain",
            title: "包含：一个区间完全包含另一",
            detail: "如果 L1 <= L2 && R2 <= R1，则区间 B 被区间 A 包含。合并后保持较大的区间 A 不变",
          },
          {
            id: "separate",
            title: "相离：两个区间无重叠",
            detail: "如果 R1 < L2 || R2 < L1，则两个区间相离。这在选最多不冲突会议时是理想情况，可以同时安排两者",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "merge-intervals",
      title: "1. 合并区间",
      problemSummary: "给定若干闭区间，把所有相交的区间合并，返回合并后的不相交区间集合",
      visualizerType: "array",
      presets: [
        {
          label: "经典用例 [1-3, 2-6, 8-10, 15-18]",
          value: "1-3, 2-6, 8-10, 15-18",
        },
      ],
      inputHint: {
        hint: "输入逗号分隔的区间，格式 start-end，如 1-3, 2-6, 8-10, 15-18",
        placeholder: "例如: 1-3, 2-6, 8-10, 15-18",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入区间字符串，格式如: 1-3, 2-6, 8-10" };
        const parts = s.split(/[,，]/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) return { ok: false, error: "请输入 1 ~ 20 个区间，用逗号分隔" };
        const intervals = [];
        for (const p of parts) {
          const dashIdx = p.indexOf("-");
          if (dashIdx === -1) return { ok: false, error: "非法区间格式 " + p + ": 应为 start-end 格式，如 1-3" };
          const start = Number(p.substring(0, dashIdx).trim());
          const end = Number(p.substring(dashIdx + 1).trim());
          if (!Number.isInteger(start) || !Number.isInteger(end)) return { ok: false, error: "非法数值：" + start + " 与 " + end + "：请使用整数" };
          if (start > end) return { ok: false, error: "非法区间 " + p + ": 起始值不得大于结束值" };
          intervals.push({ start, end, label: start + "-" + end });
        }
        return { ok: true, data: intervals };
      },
      code: {
        py: [
          "def merge_intervals(intervals):",
          "    if not intervals:",
          "        return []",
          "    intervals.sort(key=lambda x: x[0])",
          "    merged = [intervals[0]]",
          "    for start, end in intervals[1:]:",
          "        last_start, last_end = merged[-1]",
          "        if start <= last_end:  # 相交，合并",
          "            merged[-1] = (last_start, max(last_end, end))",
          "        else:  # 不相交，保留",
          "            merged.append((start, end))",
          "    return merged",
          "",
          "# 示例",
          "# intervals = [(1,3), (2,6), (8,10), (15,18)]",
          "# result = merge_intervals(intervals)",
          "# print(result)  # -> [(1, 6), (8, 10), (15, 18)]",
        ].join("\n"),
        js: [
          "function mergeIntervals(intervals) {",
          "  if (intervals.length === 0) return [];",
          "  intervals.sort((a, b) => a[0] - b[0]);",
          "  const merged = [[intervals[0][0], intervals[0][1]]];",
          "  for (let i = 1; i < intervals.length; i++) {",
          "    const [lastStart, lastEnd] = merged[merged.length - 1];",
          "    const [start, end] = intervals[i];",
          "    if (start <= lastEnd) {  # 相交，合并",
          "      merged[merged.length - 1][1] = Math.max(lastEnd, end);",
          "    } else:  # 不相交，保留",
          "      merged.push([start, end]);",
          "    }",
          "  }",
          "  return merged;",
          "",
          "// 示例",
          "// const intervals = [[1,3], [2,6], [8,10], [15,18]];",
          "// const result = mergeIntervals(intervals);",
          "// console.log(result);  // -> [[1, 6], [8, 10], [15, 18]]",
        ].join("\n"),
      },
      generateSteps(intervals) {
        const steps = [];
        let sorted = intervals.slice().sort((a, b) => a.start - b.start);
        let merged = sorted.length > 0 ? [{ start: sorted[0].start, end: sorted[0].end }] : [];

        steps.push({
          stepIndex: 0,
          title: "输入区间列表",
          description: `输入的区间有 ${sorted.length} 个：${sorted.map((i) => i.label).join(", ")}。`,
          codeLines: { py: [1], js: [1] },
          variables: [
            { name: "sorted", value: sorted.map((i) => i.label).join(", ") },
            { name: "merged", value: merged.length > 0 ? merged.map((m) => m.start + "-" + m.end).join(", ") : "（空" },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: sorted.map((i) => ({ value: i.label, state: "idle" })),
            auxRows: [
              { title: "合并结果", items: merged.map((m) => m.start + "-" + m.end) },
            ],
            quizPrompt: {
              question: "合并区间时，如果两个区间只在端点 touching（如 [1,3] [3,5]），是否算作相交而合并？",
              options: ["是，合并", "否，不合并"],
              answerIndex: 0,
              explanation: "通常区间 touching at endpoint 视为相交，合并后得到 [1,5]。不同题目定义可能不同，需根据具体题目约定",
            },
          },
        });
        // Ensure quizPrompt is always present
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "区间合并决策",
            options: ["按起点排序", "按终点排序", "不需要排序", "随机排序"],
            answerIndex: 0,
            explanation: "合并区间问题通常按区间的起点 start 排序，以确保从左到右顺序处理每个区间。",
          };
        }

        for (let i = 0; i < sorted.length; i++) {
          const cur = sorted[i];
          if (merged.length === 0) {
            merged.push({ start: cur.start, end: cur.end });
            steps.push({
              stepIndex: steps.length,
              title: `放入第一个区间 ${cur.label}`,
              description: "合并数组为空，直接放入区间 " + cur.label + "？",
              codeLines: { py: [3, 4], js: [3, 4] },
              variables: [
                { name: "merged", value: merged.map((m) => m.start + "-" + m.end).join(", ") },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: sorted.map((i) => ({ value: i.label, state: "idle" })),
                auxRows: [
                  { title: "合并结果", items: merged.map((m) => m.start + "-" + m.end) },
                ],
              },
            });
            continue;
          }

          const last = merged[merged.length - 1];
          if (cur.start <= last.end) {
            last.end = Math.max(last.end, cur.end);
            steps.push({
              stepIndex: steps.length,
              title: `区间 ${cur.label} 与最上 ${last.start}-${last.end} 相交，合并`,
              description: `当前区间 ${cur.start} <= ${last.end}，与上一个区间相交，合并 为 [${last.start}, ${Math.max(last.end, cur.end)}]。`,
              codeLines: { py: [6, 7], js: [7, 9] },
              variables: [
                { name: "merged", value: merged.map((m) => m.start + "-" + m.end).join(", ") },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: sorted.map((i) => ({ value: i.label, state: "idle" })),
                auxRows: [
                  { title: "合并结果", items: merged.map((m) => m.start + "-" + m.end) },
                ],
              },
            });
          } else {
            steps.push({
              stepIndex: steps.length,
              title: "区间 " + cur.label + " 与 最上 " + last.start + "-" + last.end + " 不相交，保留",
              description: `当前区间 ${cur.start} > ${last.end}，与上一个区间不相交，保留为新区间。`,
              codeLines: { py: [6, 8], js: [7, 10] },
              variables: [
                { name: "merged", value: merged.map((m) => m.start + "-" + m.end).concat([cur.start + "-" + cur.end]), },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: sorted.map((i) => ({ value: i.label, state: "idle" })),
                auxRows: [
                  {
                    title: "合并结果",
                    items: merged.map((m) => m.start + "-" + m.end).concat([cur.start + "-" + cur.end]),
                  },
                ],
              },
            });
            merged.push({ start: cur.start, end: cur.end });
          }
        }

        steps.push({
          stepIndex: steps.length,
          title: "合并完成：共 " + merged.length + " 个不相交区间",
          description: `最终合并结果：${merged.map((m) => m.start + "-" + m.end).join(", ")}。`,
          codeLines: { py: [9], js: [11] },
          variables: [
            { name: "最 合并", value: merged.map((m) => m.start + "-" + m.end).join(", ") },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: sorted.map((i) => ({ value: i.label, state: "done" })),
            auxRows: [
              { title: "合并结果", items: merged.map((m) => m.start + "-" + m.end) },
            ],
          },
        });

        return steps;
      },
    },
    {
      id: "jump-game",
      title: "2. 跳跃游戏最大覆盖范围",
      problemSummary:
        "给定一个非负整数数组，每个元素代表你在该位置可以跳跃的最大长度。判断是否能够到达数组的最后一个下标？",
      visualizerType: "array",
      presets: [
        { label: "可达案例 [2,3,1,1,4]", value: "2,3,1,1,4" },
        { label: "不可达案例 [3,2,1,0,4]", value: "3,2,1,0,4" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数（2 ~ 14 个），如 3,1,1,4",
        placeholder: "例如: 2,3,1,1,4",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入非负整数数组，格式如 2,3,1,1,4" };
        const parts = s.split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 14) return { ok: false, error: "请输入 2 ~ 14 个非负整数，用逗号分隔？" };
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || v < 0) return { ok: false, error: "非法数字 " + p + ": 请使用非负整数？" };
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def can_jump(nums):",
          "    maxReach = 0",
          "    for i in range(len(nums)):",
          "        if i > maxReach:",
          "            return False",
          "        maxReach = max(maxReach, i + nums[i])",
          "        if maxReach >= len(nums) - 1:",
          "            return True",
          "    return maxReach >= len(nums) - 1",
        ].join("\n"),
        js: [
          "function canJump(nums) {",
          "  let maxReach = 0;",
          "  for (let i = 0; i < nums.length; i++) {",
          "    if (i > maxReach) return false;",
          "    maxReach = Math.max(maxReach, i + nums[i]);",
          "    if (maxReach >= nums.length - 1) return true;",
          "  }",
          "  return maxReach >= nums.length - 1;",
        ].join("\n"),
      },
      generateSteps(nums) {
        const steps = [];
        let maxReach = 0;
        let n = nums.length;

        steps.push({
          stepIndex: 0,
          title: "初始化：maxReach = 0",
          description: `数组长度 ${n}，从下标 0 开始，当前最远可达边 maxReach = 0。`,
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "maxReach", value: "0", changed: true },
            { name: "i", value: "0" },
            { name: "nums", value: "[" + nums.join(",") + "]" },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: nums.map((v) => ({ value: v, state: "idle" })),
            pointers: [{ index: 0, name: "i", color: "a" }],
            windowRange: { start: 0, end: 0, label: "当前可达范围 [0..0]" },
          },
          quizPrompt: {
            question: "下标 0 处的 nums[0] = " + nums[0] + "，我们能否一定能够到达终点？",
            options: ["一定能", "不一定"],
            answerIndex: 1,
            explanation: "不一定。取案例 [3,2,1,0,4]，虽然从下标 0 出发，但最大可达边界有限，无法跨越缺口到达终点？",
          },
        });

        for (let i = 0; i < n && steps.length < MAX_STEPS; i++) {
          const canReach = i <= maxReach;
          const newMaxReach = Math.max(maxReach, i + nums[i]);
          maxReach = newMaxReach;

          let windowLabel;
          if (maxReach >= n - 1)
            windowLabel = "可达！[0.." + maxReach + "] -> 到达终点";
          else if (i === 0) windowLabel = "[0.." + maxReach + "]";
          else windowLabel = "[0.." + maxReach + "]";

          steps.push({
            stepIndex: steps.length,
            title: "下标 " + i + "：nums[" + i + "] = " + nums[i],

            description: `当前下标 i=${i} ?{canReach ? "" : "i > maxReach，无法到达当前位置！"} 更新后的最远可达边 maxReach = max(${maxReach - nums[i]}, ${i} + ${nums[i]}) = ${maxReach}。当前可达范围 [0..${maxReach}]`,
            codeLines: { py: [3], js: [3] },
            variables: [
              { name: "maxReach", value: String(maxReach), changed: true },
              { name: "i", value: String(i), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v, idx) => {
                if (idx === i) return { value: v, state: "active" };
                if (idx <= maxReach - 1) return { value: v, state: "done" };
                return { value: v, state: "idle" };
              }),
              pointers: [{ index: i, name: "i", color: "a" }],
              windowRange: { start: 0, end: Math.min(maxReach, n - 1), label: windowLabel },
            },
          });

          if (maxReach >= n - 1) {
            steps.push({
              stepIndex: steps.length,
              title: "跳跃完成！可达终点 [0.." + maxReach + "]",
              description: `下标 i=${i} 已经可以跳到终点下标 ${n - 1}。最大可达边 maxReach = ${maxReach}。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "maxReach", value: String(maxReach), changed: true },
                { name: "结果", value: "可达" },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v) => ({ value: v, state: "done" })),
                pointers: [{ index: n - 1, name: "i", color: "a" }],
                windowRange: { start: 0, end: n - 1, label: "已到达终点" },
              },
            });
            break;
          }
        }

        if (maxReach < n - 1) {
          steps.push({
            stepIndex: steps.length,
            title: "扫描结束，无法到达终",
            description: `已扫描完整个数组，最大可达边 maxReach = ${maxReach}，但终点下标 ${n - 1} 无法到达。`,
            codeLines: { py: [5], js: [5] },
            variables: [
              { name: "maxReach", value: String(maxReach) },
              { name: "结果", value: "不可达" },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v) => ({ value: v, state: "error" })),
              pointers: [{ index: maxReach, name: "i", color: "a" }],
              windowRange: { start: 0, end: maxReach, label: "最大可达范围" },
            },
          });
        }

        return steps;
      },
    },
    {
      id: "assign-cookies",
      title: "3. 分发饼干（贪心匹配双序列",
      problemSummary:
        "给定胃口数组和饼干尺寸数组，每个孩子最多一个饼干，只有饼干尺寸 >= 胃口时才能满足。求最多能满足的孩子数？",
      visualizerType: "array",
      presets: [
        {
          label: "经典案例 [1,2,3] | [1,1]",
          value: "1,2,3 | 1,1",
        },
      ],
      inputHint: {
        hint: "输入两个逗号分隔数组，格式：胃口数组 | 饼干尺寸数组，如 1,2,3 | 1,1",
        placeholder: "例如: 1,2,3 | 1,1",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入两个数组，格式如 1,2,3 | 1,1" };
        const pipeIdx = s.indexOf("|");
        if (pipeIdx === -1) return { ok: false, error: "缺少分隔 |，格式应如胃口数组 | 饼干尺寸数组" };
        const leftStr = s.substring(0, pipeIdx).trim();
        const rightStr = s.substring(pipeIdx + 1).trim();

        function parseArray(str, name) {
          const parts = str.split(/[,，\s]+/).filter(Boolean);
          if (parts.length < 1 || parts.length > 10) return { ok: false, error: name + ": 请输入 1 ~ 10 个整数，用逗号分隔？" };
          const nums = [];
          for (const p of parts) {
            const v = Number(p);
            if (!Number.isInteger(v) || v < 0) return { ok: false, error: "非法数字 " + p + ": 请使用非负整数？" };
            nums.push(v);
          }
          return nums;
        }

        const leftResult = parseArray(leftStr, "胃口数组");
        if (leftResult.ok === false) return leftResult;
        const rightResult = parseArray(rightStr, "饼干尺寸数组");
        if (rightResult.ok === false) return rightResult;

        return { ok: true, data: { appetites: leftResult, cookies: rightResult } };
      },
      code: {
        py: [
          "def find_content_children(greed, cookies):",
          "    greed.sort()",
          "    cookies.sort()",
          "    i = j = satisfied = 0",
          "    while i < len(greed) and j < len(cookies):",
          "        if cookies[j] >= greed[i]:",
          "            satisfied += 1",
          "            i += 1",
          "        j += 1",
          "    return satisfied",
        ].join("\n"),
        js: [
          "function findContentChildren(greed, cookies) {",
          "  greed.sort((a, b) => a - b);",
          "  cookies.sort((a, b) => a - b);",
          "  let i = 0, j = 0, satisfied = 0;",
          "  while (i < greed.length && j < cookies.length) {",
          "    if (cookies[j] >= greed[i]) {",
          "      satisfied += 1;",
          "      i += 1;",
          "    }",
          "    j += 1;",
          "  }",
          "  return satisfied;",
        ].join("\n"),
      },
      generateSteps(data) {
        const { appetites, cookies } = data;
        const steps = [];

        const sortedGreed = [...appetites].sort((a, b) => a - b);
        const sortedCookies = [...cookies].sort((a, b) => a - b);

        steps.push({
          stepIndex: 0,
          title: "输入胃口和饼干数",
          description: `胃口数组: ${appetites.join(",")}，饼干尺寸数组: ${cookies.join(",")}。`,
          codeLines: { py: [1], js: [1] },
          variables: [
            { name: "appetites", value: "[" + appetites.join(",") + "]" },
            { name: "cookies", value: "[" + cookies.join(",") + "]" },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: [
              ...sortedGreed.map((v) => ({ value: v, state: "idle" })),
              ...sortedCookies.map((v) => ({ value: v, state: "idle" })),
            ],
            auxRows: [
              { title: "胃口（已排序）", items: sortedGreed.map((v) => String(v)) },
              { title: "饼干（已排序）", items: sortedCookies.map((v) => String(v)) },
            ],
            quizPrompt: {
              question: "如果胃口 [1,2] 且饼干是 [1]，我们能满足多少个孩子？",
              options: ["1", "2", "0"],
              answerIndex: 0,
              explanation: "饼干尺寸 1 可以满足胃口 1，但不能满足胃口 2。",
            },
          },
        });
        // Ensure quizPrompt is always present
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "分发饼干决策",
            options: ["按胃口排序", "按饼干尺寸排序", "不需要排序", "随机分配"],
            answerIndex: 0,
            explanation: "分发饼干问题需要先按胃口升序和饼干尺寸升序排序，以贪心策略 '用最小的满足胃口的饼干' 来最大化满足总数。",
          };
        }

        let i = 0;
        let j = 0;
        let satisfied = 0;

        while (i < sortedCookies.length && j < sortedGreed.length) {
          if (sortedCookies[i] >= sortedGreed[j]) {
            satisfied += 1;
            steps.push({
              stepIndex: steps.length,
              title: "饼干 " + sortedCookies[i] + " 满足胃口 " + sortedGreed[j],

              description: "饼干尺寸 " + sortedCookies[i] + " >= 胃口 " + sortedGreed[j] + "，可以满足！当前满足数 " + satisfied + "？",
              codeLines: { py: [5], js: [6] },
              variables: [
                { name: "satisfied", value: String(satisfied), changed: true },
                { name: "i", value: String(i), changed: true },
                { name: "j", value: String(j), changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: [
                  ...sortedGreed.map((v, idx) => {
                    if (idx === j) return { value: v, state: "active" };
                    return { value: v, state: "idle" };
                  }),
                  ...sortedCookies.map((v, idx) => {
                    if (idx === i) return { value: v, state: "swap" };
                    return { value: v, state: "idle" };
                  }),
                ],
                auxRows: [
                  { title: "胃口（已排序）", items: sortedGreed.map((v) => String(v)) },
              { title: "饼干（已排序）", items: sortedCookies.map((v) => String(v)) },,
                ],
              },
            });
            i += 1;
            j += 1;
          } else {
            steps.push({
              stepIndex: steps.length,
              title: "饼干 " + sortedCookies[i] + " 不足，跳过胃口 " + sortedGreed[j],

              description: "饼干尺寸 " + sortedCookies[i] + " < 胃口 " + sortedGreed[j] + "，无法满足？",
              codeLines: { py: [5], js: [6] },
              variables: [
                { name: "i", value: String(i), changed: true },
                { name: "j", value: String(j), changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: [
                  ...sortedGreed.map((v, idx) => {
                    if (idx === j) return { value: v, state: "active" };
                    return { value: v, state: "idle" };
                  }),
                  ...sortedCookies.map((v, idx) => {
                    if (idx === i) return { value: v, state: "error" };
                    return { value: v, state: "idle" };
                  }),
                ],
                auxRows: [
                  { title: "胃口（已排序）", items: sortedGreed.map((v) => String(v)) },
              { title: "饼干（已排序）", items: sortedCookies.map((v) => String(v)) },,
                ],
              },
            });
            i += 1;
          }
        }

        steps.push({
          stepIndex: steps.length,
          title: "完成：最多满足 " + satisfied + " 个孩子",
          description: `胃口数组 ${appetites.join(",")} 和饼干尺寸 ${cookies.join(",")} 下，最多可以满足 ${satisfied} 个孩子。`,
          codeLines: { py: [7], js: [8] },
          variables: [
            { name: "satisfied", value: String(satisfied), changed: true },
            { name: "结果", value: satisfied + " 个孩子" },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: [
              ...sortedGreed.map((v) => ({ value: v, state: v <= satisfied ? "done" : "idle" })),
              ...sortedCookies.map((v) => ({ value: v, state: "done" })),
            ],
            auxRows: [
              { title: "胃口（已排序）", items: sortedGreed.map((v) => String(v)) },
              { title: "饼干（已排序）", items: sortedCookies.map((v) => String(v)) },
            ],
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：贪心必须先排序",
      badHtml: "直接在原始数组上贪心而不排序，可能得到非最优解",
      badCode: "function merge(intervals) { ... }",
      goodHtml: "必须先按起点或按终点/胃口进行排序，排序后才能保证最优性",
      goodCode: "function merge(intervals) { intervals.sort((a,b)=>a[0]-b[0]); ... }",
      question: "面试追问：如果不排序直接贪心，会怎样？",
      answer: "是的，贪心依赖于 '最优子结构’，必须按起点排序确保每一次局部最优决策都朝全局最优方向前进？",
    },
    {
      title: "踩坑 2：合并区间按起点 vs 选不重叠按终点排",
      badHtml: "选最多不冲突会议时按起点排序，可能选出的会议数不是最多的",
      badCode: "meetings.sort((a,b) => a.start - b.start)",
      goodHtml: "选最多不冲突会议时必须按结束时间(end)升序排序",
      goodCode: "meetings.sort((a,b) => a.end - b.end)",
      question: "面试追问：为什么选结束最早的会议能保证最多？",
      answer: "因为选结束最早的会议，腾出的剩余时间最多，为后续会议留出了最宽的可用窗口？",
    },
  ],

  cheatsheet: [
    { name: "合并区间", time: "O(n log n)", space: "O(log n) or O(1)", note: "按起点排序后线性合并", signals: ["会合并的区间", "区间覆盖"] },
    { name: "跳跃游戏", time: "O(n)", space: "O(1)", note: "维护最大可达边界", signals: ["能否达成终点", "最大跳跃长度"] },
    { name: "分发饼干", time: "O(n log n)", space: "O(1)", note: "两序列排序后双指针匹配", signals: ["胃口 vs 尺寸", "最多满足数"] },
  ],

  quiz: [
    {
      question: "在合并区间问题中，为什么必须按区间的起点 start 排序而不是终点 end？",
      options: [
        "按起点排序可以确保从左到右顺序处理，每次尝试将当前区间合并到已处理的最后一个区间",
        "按终点排序会导致某些区间被漏掉而无法合并",
        "按起点排序可以在 O(n log n) 内完整处理所有区间",
        "两者结果完全相同，随意即可",
      ],
      answerIndex: 0,
      explanation: "按起点 start 排序能保证按左到右的顺序处理每个区间，这样在合并时才能正确判断当前区间是否与已处理的最后一个区间相交？",
    },
    {
      question: "跳跃游戏中，如果 array[i] 代表最大跳跃长度，为什么维护 maxReach 可以判断是否能达成终点？",
      options: [
        "maxReach 记录了当前能够到达的最远下标，只要 i <= maxReach 说明能到达下标 i，然后更新 maxReach = max(maxReach, i + array[i]) 可以向前扩展边界",
        "maxReach 只需要记录最后一个可达的下标即可",
        "maxReach 每一步都必须重新计算所有可达下标的最大",
        "maxReach 是累加的，不需要比较最大",
      ],
      answerIndex: 0,
      explanation: "maxReach 维护了当前能够到达的最远边界。算法的关键不变量是：下标 i 肯定可达当前步的条件是 i <= maxReach。每一步我们用 i + array[i] 更新边界，这保证了只要终点在 maxReach 以内，一定能通过合法路径到达？",
    },
    {
      question: "分发饼干问题中，为什么要先排序再双指针匹配？",
      options: [
        "先排序能让我们用最小的满足饼干去满足每个胃口，从而最大化满足总数；如果不排序，可能会用大饼干满足小胃口，导致后续大胃口无饼干可用",
        "排序可以将数组长度减少",
        "双指针不需要排序也能工作",
        "排序是为了方便打印输出",
      ],
      answerIndex: 0,
      explanation: "贪心策略的核心是 '用最小的满足胃口的饼干'。先按升序排序后，对于每个胃口（从小到大），我们尝试用最小的可用饼干来满足它。这样可以确保大饼干留给后续可能更大的胃口，从而最大化总满足数？",
    },
  ],
};

export default TOPIC_DATA;