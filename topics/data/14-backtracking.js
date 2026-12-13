/* ==========================================================================
   14-backtracking.js — 专题 14：回溯算法与决策树剪枝
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "14-backtracking",
  order: 14,
  title: "回溯算法与决策树剪枝",
  subtitle: "走分叉路口试错，走不通就退回上一步擦掉脚印。",
  level: "进阶",
  estimatedTime: "65 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：走分叉路口试错</p>
    <p>来到两条路的分岔，你不确定哪条能通向山顶？</p>
    <p>你先尝试左边的路走一段，发现死路一条，于是退回（backtrack）到分岔点，擦掉脚印，再试右边的路。这样一次次试错，直到找到出口或所有路都走完？</p>
    <p>回溯的三部曲 strong>做选择</strong> ? <strong>递归</strong> ? <strong>撤销选择</strong>（backtrack / pop）</p>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">暴力试错（无剪枝</div>
        <div class="compare-body">
          <ul>
            <li>全排列 n 个元素：n! 种顺序，全部尝试</li>
            <li>组合总和无上限：指数级暴涨，很多无效路径被浪费</li>
            <li>N 皇后无冲突检查：每次都要 O(n) 检查是否冲突，且搜索大量无效位置</li>
          </ul>
          <div class="compare-highlight">没有任何剪枝，完全的盲目穷举，效率极低</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">回溯 + 剪枝</div>
        <div class="compare-body">
          <ul>
            <li>全排列：决策树只走有效分支，n! 条路径但每一步都有意义</li>
            <li>组合总和 startIndex 防止重复组合，剩余目标 < 0 时直接剪枝，跳过整个子树</li>
            <li>N 皇后：每次放皇后前直接检查行/斜线冲突，非法位置直接跳过，不再深入递归</li>
          </ul>
          <div class="compare-highlight">关键点：及时止损（剪枝） + 记忆状态（startIndex/visited），避免重复搜索同样的枝叶</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "回溯三部曲模板热点图",
    instruction: "点击热点查看“选择 → 递归 → 撤销选择”的每一步如何进行。",
    modes: [
      {
        id: "backtracking-template",
        label: "回溯三部曲模",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="回溯三部曲：做选择→递归→撤销选择">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <!-- 决策树结构演示：3层深度，每个节点是一个选择 -->
            <!-- 根：根节点 -->
            <circle cx="380" cy="80" r="24" fill="var(--accent)" />
            <text x="380" y="90" text-anchor="middle" font-size="12" fill="white">选择</text>
            <!-- 两个分支 -->
            <circle cx="200" cy="160" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="200" y="170" text-anchor="middle" font-size="12" fill="var(--text-primary)">路径 A</text>
            <circle cx="560" cy="160" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="560" y="170" text-anchor="middle" font-size="12" fill="var(--text-primary)">路径 B</text>
            <!-- 每个分支再分岔 -->
            <circle cx="100" cy="240" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="100" y="250" text-anchor="middle" font-size="11" fill="var(--text-primary)">A1</text>
            <circle cx="260" cy="240" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="260" y="250" text-anchor="middle" font-size="11" fill="var(--text-primary)">A2</text>
            <circle cx="500" cy="240" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="500" y="250" text-anchor="middle" font-size="11" fill="var(--text-primary)">A3</text>
            <circle cx="660" cy="240" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="660" y="250" text-anchor="middle" font-size="11" fill="var(--text-primary)">A4</text>
            <!-- 叶子节点 -->
            <circle cx="40" cy="320" r="24" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="40" y="330" text-anchor="middle" font-size="11" fill="white">死路</text>
            <circle cx="200" cy="320" r="24" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="200" y="330" text-anchor="middle" font-size="11" fill="white">死路</text>
            <circle cx="360" cy="320" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
            <text x="360" y="330" text-anchor="middle" font-size="11" fill="white">好解</text>
            <circle cx="520" cy="320" r="24" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
            <text x="520" y="330" text-anchor="middle" font-size="11" fill="white">死路</text>
            <circle cx="680" cy="320" r="24" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
            <text x="680" y="330" text-anchor="middle" font-size="11" fill="white">好解</text>
            <!-- 箭头 -->
            <line x1="380" y1="80" x2="200" y2="160" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="380" y1="80" x2="560" y2="160" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="200" y1="160" x2="100" y2="240" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="200" y1="160" x2="260" y2="240" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="560" y1="160" x2="500" y2="240" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="560" y1="160" x2="660" y2="240" stroke="var(--algo-ptr-a)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="100" y1="240" x2="40" y2="320" stroke="var(--algo-ptr-c)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="260" y1="240" x2="200" y2="320" stroke="var(--algo-ptr-c)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="500" y1="240" x2="520" y2="320" stroke="var(--algo-ptr-c)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <line x1="660" y1="240" x2="680" y2="320" stroke="var(--algo-ptr-c)" stroke-width="2" marker-end="url(#viz-arrow-generic)"/>
            <!-- 操作说明 -->
            <g class="diagram-hotspot" data-hotspot="choice" tabindex="0">
              <text x="480" y="64" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：做选择</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="recurse" tabindex="0">
              <text x="480" y="88" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：递归</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="backtrack" tabindex="0">
              <text x="480" y="112" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：撤销选择</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "choice",
            title: "做选择",
            detail: "在当前状态下做出一个选择（比如选第1个数、选某个位置放皇后），记录下这个选择，进入下一层递归",
          },
          {
            id: "recurse",
            title: "递归",
            detail: "做完选择后进入递归/递归的下一层，继续面对新的分叉做下一个选择",
          },
          {
            id: "backtrack",
            title: "撤销选择",
            detail: "当递归返回后，撤销刚才的选择（如 path.pop()），恢复到之前的状态，尝试其他分支",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "permutations",
      title: "1. 全排列",
      problemSummary:
        "给定一个没有重复数字的序列，返回所有可能的全排列（任意顺序）。用回溯的决策树思路：每一步决定放哪个数到当前位置",
      visualizerType: "tree",
      side: "child",
      presets: [
        {
          label: "预设：1,2,3",
          value: "1,2,3",
        },
      ],
      inputHint: {
        hint: "输入逗号分隔的互不相同的整数 ~ 6 个），如 1,2,3",
        placeholder: "例如: 1,2,3",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "请输入逗号分隔的整数" };
        }
        const parts = s.split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 2 || parts.length > 6) {
          return { ok: false, error: "请输入 2 ~ 6 个整数" };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (!Number.isInteger(v) || v < 0 || v > 100) {
            return { ok: false, error: `非法数字 "${p}"：请使用 0 ~ 100 的整数。` };
          }
          nums.push(v);
        }
        // Check for duplicates
        const unique = new Set(nums);
        if (unique.size !== nums.length) {
          return { ok: false, error: "输入含有重复整数，全排列需要互不相同的数字" };
        }
        return { ok: true, data: { nums } };
      },
      code: {
        py: [
          "def permute(nums):",
          "    res = []",
          "    used = [False] * len(nums)",
          "",
          "    def backtrack(path):",
          "        if len(path) == len(nums):",
          "            res.append(path[:])",
          "            return",
          "        for i in range(len(nums)):",
          "            if used[i]:",
          "                continue",
          "            used[i] = True",
          "            path.append(nums[i])",
          "            backtrack(path)",
          "            path.pop()",
          "            used[i] = False",
          "",
          "    backtrack([])",
          "    return res",
        ].join("\n"),
        js: [
          "function permute(nums) {",
          "  const res = [];",
          "  const used = new Array(nums.length).fill(false);",
          "",
          "  function backtrack(path) {",
          "    if (path.length === nums.length) {",
          "      res.push([...path]);",
          "    }",
          "    for (let i = 0; i < nums.length; i += 1) {",
          "      if (used[i]) continue;",
          "      used[i] = true;",
          "      path.push(nums[i]);",
          "      backtrack(path),",
          "      path.pop(),",
          "      used[i] = false;",
          "    }",
          "  }",
          "",
          "  backtrack([]);",
          "  return res;",
          "}",
        ].join("\n"),
      },
      generateSteps(inputData) {
        const nums = inputData.nums;
        const steps = [];
        const used = new Array(nums.length).fill(false);
        let path = [];

        // Step 0: initial state
        steps.push({
          stepIndex: 0,
          title: "初始化：empty path, all unused",
          description: `准备全排列数组 [${nums.join(",")}]，used[] 都为 false，path 为空。`,
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "nums", value: `[${nums.join(",")}]`, changed: true },
            { name: "used", value: "[false, false, false]", changed: true },
            { name: "path", value: "[]", changed: true },
          ],
          visual: {
            type: "tree",
            side: "child",
            nodes: [
              { id: "root", label: "#", parentId: null, side: "child" },
            ],
            sidePanel: [
              { title: "当前 path", items: ["（空"] },
              { title: "结果 res", items: ["（空"] },
            ],
            quizPrompt: {
              question: "在全排列 [1,2,3] 中，选完第一个数后，第二步有多少个可选的数？",
              options: ["2", "3", "1", "0"],
              answerIndex: 0,
              explanation: "选完第一个数后，used 数组标记了该数已使用，剩下的未使用数字有 2 个，所以第二步有 2 个选择？",
            },
          },
        });
        // Ensure quizPrompt is always present
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "全排列第一步选择",
            options: ["选第1个数", "选第2个数", "选第3个数", "无所谓"],
            answerIndex: 0,
            explanation: "在全排列中，第一步有 n 个选择，每个数字都可以作为第一个位置的元素。",
          };
        }

        // Recursive function to generate steps
        const recurse = (currentPath) => {
          if (currentPath.length === nums.length) {
            const stepIndex = steps.length;
            steps.push({
              stepIndex,
              title: "叶子完整排列",
              description: `path = [${currentPath.join(",")}] 是一个完整的排列，记入结果 res。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "path", value: `[${currentPath.join(",")}]`, changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  ...currentPath.map((v, i) => ({ id: String(i), label: String(v), parentId: String(i - 1) || "root", side: "child" })),
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${currentPath.join(",")}]`] },
                ],
              },
            });
            return;
          }

          for (let i = 0; i < nums.length; i += 1) {
            if (used[i]) continue;

            // Make choice
            used[i] = true;
            currentPath.push(nums[i]);

            // Choice step
            steps.push({
              stepIndex: steps.length,
              title: `做选择： nums[${i}] = ${nums[i]}`,
              description: `?${nums[i]} 放入 path，标记 used[${i}] = true。当前 path = [${currentPath.join(",")}]。`,
              codeLines: { py: [7, 8], js: [7, 8] },
              variables: [
                { name: "used", value: `[${used.map((u, idx) => (idx === i ? "true" : "false")).join(",")}]`, changed: true },
                { name: "path", value: `[${currentPath.join(",")}]`, changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  ...currentPath.map((v, idx) => ({ id: String(idx), label: String(v), parentId: String(idx - 1) || "root", side: "child" })),
                  { id: String(i), label: `选择 ${nums[i]}`, parentId: String(currentPath.length - 2 >= 0 ? currentPath.length - 2 : 0), side: "child", state: "active" },
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${currentPath.join(",")}]`] },
                  { title: "结果 res", items: ["（等待）"] },
                ],
                quizPrompt: {
                  question: `当前选了 ${nums[i]}，接下来可以选哪些数？`,
                  options: [`used[${i}] 已被标记`, "所有数字都可以", "只能选比 ${nums[i]} 大的数", "不能选已被使用的数字"],
                  answerIndex: 3,
                  explanation: `在全排列中，每个数字最多只能出现一次。used[${i}] = true 后，该数字就不能再被选择了，剩下的未使用数字才是可选的。`,
                },
              },
            });

            // Recurse
            recurse(currentPath);

            // Undo choice (backtrack) - this is the key step
            currentPath.pop();
            used[i] = false;

            // Backtrack step
            steps.push({
              stepIndex: steps.length,
              title: "撤销选择：path.pop()",
              description: `path 中移除 ${nums[i]}，恢复 path = [${currentPath.join(",")}]，标记 used[${i}] = false，准备尝试下一个分支。`,
              codeLines: { py: [11], js: [11] },
              variables: [
                { name: "path", value: `[${currentPath.join(",")}]`, changed: true },
                { name: "used", value: `[${used.map((u, idx) => (idx === i ? "false" : u ? "true" : "false")).join(",")}]`, changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  ...currentPath.map((v, idx) => ({ id: String(idx), label: String(v), parentId: String(idx - 1) || "root", side: "child" })),
                  { id: String(i), label: "已恢复", parentId: "root", side: "child", state: "idle" },
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${currentPath.join(",")}]`] },
                  { title: "结果 res", items: ["（等待）"] },
                ],
              },
            });
          }
        };

        recurse([]);

        return steps;
      },
    },
    {
      id: "combination-sum",
      title: "2. 组合总和",
      problemSummary:
        "给定无重复数字和目标目标，找出所有使数字之和等于目标值的组合。可以重复使用同一个数字。核心：回溯 + startIndex 剪枝，避免重复组合（2+3 3+2 视为同一个组合）？",
      visualizerType: "tree",
      side: "child",
      presets: [
        {
          label: "预设：2,3,6,7 | 7",
          value: "2,3,6,7|7",
        },
      ],
      inputHint: {
        hint: "输入格式：数字逗号分隔|目标值，如：2,3,6,7|7",
        placeholder: "例如: 2,3,6,7|7",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "请输入数字和目标值，格式：数字逗号分隔|目标值？" };
        }
        const parts = s.split(/[,|，|\n]+/).filter(Boolean);
        if (parts.length < 2) {
          return { ok: false, error: "请提供至少一个数字和一个目标值，格式：数字逗号分隔|目标值？" };
        }
        const targetStr = parts.pop(); // last part is target
        const numsStr = parts; // remaining are numbers
        if (targetStr === "" || isNaN(Number(targetStr))) {
          return { ok: false, error: "目标值必须是整数？" };
        }
        const target = Number(targetStr);
        if (!Number.isInteger(target) || target <= 0) {
          return { ok: false, error: "目标值必须是正整数？" };
        }
        const nums = [];
        for (const p of numsStr) {
          const v = Number(p);
          if (!Number.isInteger(v) || v <= 0 || v > 50) {
            return { ok: false, error: `非法数字 "${p}"：请使用 1 ~ 50 的整数。` };
          }
          nums.push(v);
        }
        if (nums.length === 0) {
          return { ok: false, error: "至少需要一个数字？" };
        }
        return { ok: true, data: { nums, target } };
      },
      code: {
        py: [
          "def combination_sum(candidates, target):",
          "    res = []",
          "    cur = []",
          "",
          "    def backtrack(start, remain):",
          "        if remain == 0:",
          "            res.append(cur[:])",
          "            return",
          "        if remain < 0:",
          "            return  # 关键剪枝：剩余已小于0，直接返回（剪枝整个子树？",
          "        for i in range(start, len(candidates)):",
          "            num = candidates[i]",
          "            cur.append(num)",
          "            backtrack(i, remain - num)",
          "            cur.pop()",
          "",
          "    backtrack(0, target)",
          "    return res",
        ].join("\n"),
        js: [
          "function combinationSum(candidates, target) {",
          "  const res = [];",
          "  const cur = [];",
          "",
          "  function backtrack(start, remain) {",
          "    if (remain === 0) {",
          "      res.push([...cur]);",
          "    }",
          "    if (remain < 0) {",
          "      return;  // 关键剪枝：剩余 < 0，直接返回，剪枝整个子树",
          "    }",
          "    for (let i = start; i < candidates.length; i += 1) {",
          "      const num = candidates[i];",
          "      cur.push(num);",
          "      backtrack(i, remain - num);",
          "      cur.pop();",
          "    }",
          "  }",
          "",
          "  backtrack(0, target);",
          "  return res;",
          "}",
        ].join("\n"),
      },
      generateSteps(inputData) {
        const { nums, target } = inputData;
        // Default preset: 2,3,6,7 with target 7
        const defaultNums = [2, 3, 6, 7];
        const defaultTarget = 7;
        const arr = nums || defaultNums;
        const tgt = target || defaultTarget;

        const steps = [];
        let path = [];
        let allRes = [];

        // Step 0: initial state
        steps.push({
          stepIndex: 0,
          title: "初始化：backtrack(0, target)",
          description: `数组 [${arr.join(",")}]，目标 target = ${tgt}。backtrack(0, ${tgt})，start=0，剩余 remain=${tgt}。`,
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "arr", value: `[${arr.join(",")}]`, changed: true },
            { name: "target", value: String(tgt), changed: true },
            { name: "path", value: "[]", changed: true },
            { name: "remain", value: String(tgt), changed: true },
          ],
          visual: {
            type: "tree",
            side: "child",
            nodes: [
              { id: "root", label: "#", parentId: null, side: "child" },
            ],
            sidePanel: [
              { title: "当前 path", items: ["（空"] },
              { title: "剩余 remain", items: [String(tgt)] },
            ],
            quizPrompt: {
              question: "在组合总和 [2,3,6,7] target=7 中，第一步 ?2？后，剩余 remain 是多少？",
              options: ["5", "7", "2", "0"],
              answerIndex: 0,
              explanation: "第一步 ?2？后，新的 remain = 7 - 2 = 5。下一步还可以继续 ?2？（因为可重复使用），也可以 ?3？？",
            },
          },
        });
        // Ensure quizPrompt is always present
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "组合总和第一步决策",
            options: ["选2", "选3", "选6", "选7"],
            answerIndex: 0,
            explanation: "在组合总和中，第一步从数组中选择第一个数字，可以重复使用同一个数字。",
          };
        }

        const recurse = (start, remain) => {
          if (steps.length >= MAX_STEPS) return;

          // Pruning step: if remain < 0, record error state and return
          if (remain < 0) {
            const stepIndex = steps.length;
            steps.push({
              stepIndex,
              title: "剪枝：remain < 0",
              description: `当前剩余 remain = ${remain} < 0，直接剪枝，不再探索该子树。`,
              codeLines: { py: [7], js: [7] },
              variables: [
                { name: "remain", value: String(remain), changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  { id: "node-error", label: "剪枝", parentId: "root", side: "child", state: "error" },
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${path.join(",")}]`] },
                  { title: "剩余 remain", items: [String(remain)] },
                ],
                quizPrompt: {
                  question: "remain < 0 时，应该：继续递归探索还是直接剪枝返回？",
                  options: ["继续递归", "直接剪枝返回", "先排序", "再尝试下一个数"],
                  answerIndex: 1,
                  explanation: "剪枝是回溯的核心思想之一。如果剩余目标 remain < 0，说明当前路径的和已经超过了目标，再继续递归只会让 remain 更小，没有任何解的可能，必须直接返回（剪枝），跳过整个子树的搜索。",
                },
              },
            });
              return;
            }

          if (remain === 0) {
            // Found a valid combination
            allRes.push([...path]);
            const stepIndex = steps.length;
            steps.push({
              stepIndex,
              title: "找到组合！remain == 0",
              description: `path = [${path.join(",")}] 的和等于目标，记入结果。remain = 0，该分支搜索结束。`,
              codeLines: { py: [4], js: [4] },
              variables: [
                { name: "path", value: `[${path.join(",")}]`, changed: true },
                { name: "allRes", value: `[${allRes.map((r) => `[${r.join(",")}]`).join(", ")}]`, changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  ...path.map((v, i) => ({ id: String(i), label: String(v), parentId: String(i - 1) || "root", side: "child", state: "done" })),
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${path.join(",")}]`] },
                  { title: "所有组合", items: [`[${allRes.map((r) => `[${r.join(",")}]`).join(", ")}]`] },
                ],
                quizPrompt: {
                  question: "找到一个有效组合 [2,2,3] 后，回溯继续时，下一个组合可能是 [7] 吗？",
                  options: ["是，因为可以重复使用", "不会，因为必须非降序", "不会，因为和不等于 7", "不确定"],
                  answerIndex: 0,
                  explanation: "因为可以重复使用同一个数字，所以在回溯继续探索其余分支时，确实有可能找到 [7] 这样其他的组合。startIndex 的作用是避免 2+3 和 3+2 这种重复组合。",
                },
              },
            });
              return;
            }

          // Try each candidate starting from 'start'
          for (let i = start; i < arr.length && steps.length < MAX_STEPS; i += 1) {
            const num = arr[i];

            // Make choice: add num to path
            path.push(num);
            const newRemain = remain - num;

            const choiceStepIndex = steps.length;
            steps.push({
              stepIndex: choiceStepIndex,
              title: `做选择：选 ${num}，remain → ${newRemain}`,
              description: `把 ${num} 加入 path，新 remain = ${newRemain}。当前 path = [${path.join(",")}]。`,
              codeLines: { py: [9], js: [9] },
              variables: [
                { name: "path", value: `[${path.join(",")}]`, changed: true },
                { name: "remain", value: String(newRemain), changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: [
                  { id: "root", label: "#", parentId: null, side: "child" },
                  ...path.map((v, idx) => ({ id: String(idx), label: String(v), parentId: String(idx - 1) || "root", side: "child" })),
                ],
                sidePanel: [
                  { title: "当前 path", items: [`[${path.join(",")}]`] },
                  { title: "剩余 remain", items: [String(newRemain)] },
                ],
                quizPrompt: {
                  question: `选了 ${num} 后，剩余 remain = ${newRemain}，下一步应该：继续选同一个数还是选下一个数？`,
                  options: ["继续选同一个数 (i 不变)", "移动到下一个数 (i + 1)", "必须选下一个数", "随机选择"],
                  answerIndex: 0,
                  explanation: "因为可以重复使用同一个数字，所以下一步可以继续选同一个数（backtrack(i, remain - num) 传 i 而不是 i+1），也可以移动到下一个候选数。startIndex i 允许重复，避免了顺序组合的重复。",
                },
              },
            });

              // Recurse
              recurse(i, newRemain); // pass i (not i+1), same number can be reused
              // Undo choice (backtrack)
              path.pop();

              const backtrackStepIndex = steps.length;
              steps.push({
                stepIndex: backtrackStepIndex,
                title: "撤销选择：path.pop()",
                description: `从 path 中移除 ${num}，恢复 path，准备尝试下一个候选数。`,
                codeLines: { py: [11], js: [11] },
                variables: [
                  { name: "path", value: `[${path.join(",")}]`, changed: true },
                ],
                visual: {
                  type: "tree",
                  side: "child",
                  nodes: [
                    { id: "root", label: "#", parentId: null, side: "child" },
                    ...path.map((v, idx) => ({ id: String(idx), label: String(v), parentId: String(idx - 1) || "root", side: "child" })),
                  ],
                  sidePanel: [
                    { title: "当前 path", items: [`[${path.join(",")}]`] },
                    { title: "剩余 remain", items: [String(remain)] },
                  ],
                },
              });
            }
          }

        recurse(0, tgt);

        // Final summary
        steps.push({
          stepIndex: steps.length,
          title: "完成：所有组合搜索结束",
          description: `目标 ${tgt} 的所有组合 [${allRes.map((r) => `[${r.join(",")}]`).join(", ")}]。`,
          codeLines: { py: [13], js: [13] },
          variables: [
            { name: "所有组合", value: `[${allRes.map((r) => `[${r.join(",")}]`).join(", ")}]`, changed: true },
          ],
          visual: {
            type: "tree",
            side: "child",
            nodes: [
              { id: "root", label: "#", parentId: null, side: "child" },
            ],
            sidePanel: [
              { title: "当前 path", items: ["（完成）"] },
              { title: "所有组合", items: [`[${allRes.map((r) => `[${r.join(",")}]`).join(", ")}]`] },
            ],
            quizPrompt: {
              question: "组合总和 [2,3,6,7] target=7 的所有解 [[2,2,3], [7]]，问：[2,3,2] 是否为一个有效解？",
              options: ["是，因为可以重复使用", "不是，因为必须非降序", "不是，因为和不等于 7", "不确定"],
              answerIndex: 1,
              explanation: "组合问题输出的是 '组合'，而非 '排列'。[2,3,2] 的元素顺序不是非降序的（2 < <_3），且与 [2,2,3] 是同一个组合的不同排列。正确的组合应按非降序排列，即 [2,2,3]。startIndex 剪枝确保每个组合只按非降序生成一次？",
            },
          },
        });

        return steps;
      },
    },
    {
      id: "n-queens",
      title: "3. N 皇后 (4x4)",
      problemSummary:
        "N×N 的棋盘上放置 N 个皇后，使其互不冲突（同一行、同一列、同一条斜线上最多只有一个皇后）。N=4 时有 2 个解？",
      visualizerType: "graph",
      mode: "grid",
      directed: false,
      presets: [
        {
          label: "预设：4",
          value: "4",
        },
      ],
      inputHint: {
        hint: "输入棋盘规模 N ~ 5)，如：4",
        placeholder: "例如: 4",
      },
      parseInput(raw) {
        const n = Number(String(raw || "").trim());
        if (!Number.isInteger(n) || n < 4 || n > 5) {
          return { ok: false, error: "请输入 4 ~ 5 作为棋盘规模 N？" };
        }
        return { ok: true, data: { n } };
      },
      code: {
        py: [
          "def solve_n_queens(n):",
          "    res = []",
          "    board = [['.' for _ in range(n)] for _ in range(n)]  # 初始化 n×n 棋",
          "",
          "    def is_valid(row, col):",
          "        # 检查列是否有皇后",
          "        for i in range(row):",
          "            if board[i][col] == 'Q':",
          "                return False",
          "",
          "        # 检查左上方对角线",
          "        i, j = row, col",
          "        while i >= 0 and j >= 0:",
          "            if board[i][j] == 'Q':",
          "                return False",
          "            i -= 1; j -= 1",
          "",
          "        # 检查右上方对角线",
          "        i, j = row, col",
          "        while i >= 0 and j < n:",
          "            if board[i][j] == 'Q':",
          "                return False",
          "            i -= 1; j += 1",
          "        return True",
          "",
          "    def backtrack(row):",
          "        if row == n:",
          "            res.append([r[:] for r in board])",
          "            return",
          "        for col in range(n):",
          "            if not is_valid(row, col):",
          "                continue",
          "            board[row][col] = 'Q'",
          "            backtrack(row + 1)",
          "            board[row][col] = '.'  # 关键：撤销选择",
          "            # 注：is_valid 会在下一次迭代中自动重新检查",
          "",
          "    backtrack(0)",
          "    return res",
        ].join("\n"),
        js: [
          "function solveNQueens(n) {",
          "  const res = [];",
          "  const board = new Array(n).fill().map(() => new Array(n).fill('.'));",
          "",
          "  const isValid = (row, col) => {",
          "    // 检查上方同一列",
          "    for (let i = 0; i < row; i += 1) {",
          "      if (board[i][col] === 'Q') return false;",
          "    }",
          "",
          "    // 检查左上方对角线",
          "    for (let i = row - 1, j = col - 1; i >= 0 && j >= 0; i -= 1, j -= 1) {",
          "      if (board[i][j] === 'Q') return false;",
          "    }",
          "",
          "    // 检查右上方对角线",
          "    for (let i = row - 1, j = col + 1; i >= 0 && j < n; i -= 1, j += 1) {",
          "      if (board[i][j] === 'Q') return false;",
          "    }",
          "    return true;",
          "  };",
          "",
          "  const backtrack = (row) => {",
          "    if (row === n) {",
          "      const state = board.map(r => r.join(''));",
          "      res.push(state);",
          "    }",
          "    for (let col = 0; col < n; col += 1) {",
          "      if (!isValid(row, col)) continue;",
          "      board[row][col] = 'Q';",
          "      backtrack(row + 1);",
          "      board[row][col] = '.';  # 关键：撤销选择",
          "    }",
          "  };",
          "",
          "  backtrack(0);",
          "  return res;",
          "}",
        ].join("\n"),
      },
      generateSteps(nInput) {
        const n = nInput || 4;
        const steps = [];

        // Build initial empty board
        const board = [];
        for (let i = 0; i < n; i += 1) {
          board[i] = new Array(n).fill(".");
        }

        // Step 0: initial empty board
        steps.push({
          stepIndex: 0,
          title: "初始化：n×n 空棋盘",
          description: `棋盘规模 N = ${n}。空棋盘，所有格子均为 '.'。`,
          codeLines: { py: [1], js: [1] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "board", value: JSON.stringify(board), changed: true },
          ],
          visual: {
            type: "graph",
            mode: "grid",
            grid: board.map((row, i) => row.map((cell, j) => ({ value: cell, state: "idle" }))),
            sidePanel: [
              { title: "已放皇后", items: ["（无"] },
              { title: "方案", items: ["0"] },
            ],
            quizPrompt: {
              question: "4x4 棋盘上，第一个皇后最好放在哪一列？",
              options: ["？1", "？2", "任意列都可以", "？4"],
              answerIndex: 2,
              explanation: "第一个皇后（row=0）可以放在任何列，因为还没有其他皇后存在，不会有冲突。通常建议从第 1 列或？2 列开始尝试，以便更早发现有效解？",
            },
          },
        });
        // Ensure quizPrompt is always present
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "N皇后第一步放置",
            options: ["放置在第1列", "放置在第2列", "任意列", "从第4列开始"],
            answerIndex: 2,
            explanation: "第一个皇后可以放在任何列，因为没有其他皇后会产生冲突。通常从第1或第2列开始尝试。",
          };
        }

        let solutionCount = 0;
        let currentPlacements = [];

        const recurse = (row) => {
          if (steps.length >= MAX_STEPS) return;

          if (row === n) {
            // Found a solution
            solutionCount += 1;
            currentPlacements = [];
            for (let i = 0; i < n; i += 1) {
              for (let j = 0; j < n; j += 1) {
                if (board[i][j] === "Q") {
                  currentPlacements.push(`${String.fromCharCode(65 + i)}${j + 1}`);
                  board[i][j] = "Q";
                }
              }
            }
            const stepIndex = steps.length;
            steps.push({
              stepIndex,
              title: "合法解 Found",
              description: `第 ${solutionCount} 个解！所有皇后位置互不冲突。`,
              codeLines: { py: [13], js: [13] },
              variables: [
                { name: "solutionCount", value: String(solutionCount), changed: true },
                { name: "currentPlacements", value: `[${currentPlacements.join(", ")}]`, changed: true },
              ],
              visual: {
                type: "graph",
                mode: "grid",
                grid: board.map((row, i) => row.map((cell, j) => ({ value: cell, state: "done" }))),
                sidePanel: [
                  { title: "已放皇后", items: [`[${currentPlacements.map((p) => `"${p}"`).join(", ")}]`] },
                  { title: "方案", items: [String(solutionCount)] },
                ],
                quizPrompt: {
                  question: "在第 1 个解的基础上，第 2 个解的皇后位置会完全不同吗？",
                  options: ["不会，只有一种解", "不确定，取决于搜索顺序", "只有一行不一样", "完全不同"],
                  answerIndex: 0,
                  explanation: "4x4 棋盘一共有 2 个互不相同的解，两个解的皇后位置组合完全不同。第一个解可能是 [A1, B3, C..., D...]，第二个解是另一种排列组合？",
                },
              },
            });
            return;
          }

          // Try each column in this row
          for (let col = 0; col < n && steps.length < MAX_STEPS; col += 1) {
            // Check if position is valid
            let valid = true;

            // 检查列
            for (let i = 0; i < row; i += 1) {
              if (board[i][col] === "Q") {
                valid = false;
                break;
              }
            }
            if (!valid) continue;

            // 检查左上方对角线
            for (let i = row - 1, j = col - 1; i >= 0 && j >= 0; i -= 1, j -= 1) {
              if (board[i][j] === "Q") {
                valid = false;
                break;
              }
            }
            if (!valid) continue;

            // 检查右上方对角线
            for (let i = row - 1, j = col + 1; i >= 0 && j < n; i -= 1, j += 1) {
              if (board[i][j] === "Q") {
                valid = false;
                break;
              }
            }
            if (!valid) continue;

            // Position is valid - make choice
            board[row][col] = "Q";

            const choiceStepIndex = steps.length;
            steps.push({
              stepIndex: choiceStepIndex,
              title: `做选择：在 (${row},${col}) 放皇后 "Q"`,
              description: `检查位置 (${row},${col}) 无冲突，合法。放置皇后。`,
              codeLines: { py: [21], js: [21] },
              variables: [
                { name: "board", value: JSON.stringify(board), changed: true },
              ],
              visual: {
                type: "graph",
                mode: "grid",
                grid: board.map((row, i) => row.map((cell, j) => ({ value: cell, state: i === row && j === col ? "active" : "idle" }))),
                sidePanel: [
                  { title: "已放皇后", items: [`[${currentPlacements.map((p) => `"${p}"`).join(", ")}]`, `${String.fromCharCode(65 + row)}${col + 1}`] },
                  { title: "方案", items: [String(solutionCount)] },
                ],
                quizPrompt: {
                  question: `在 (${row},${col}) 放置皇后后，是否需要立即检查冲突？`,
                  options: ["不需要，is_valid 已在之前检查", "需要，因为后续行可能冲突", "只需要检查同一行", "不需要，皇后互不影响"],
                  answerIndex: 1,
                  explanation: `虽然位置 (${row},${col}) 通过了 is_valid 检查，但在放置皇后后，进入下一层递归前最好确认无冲突，确保每一层的选择都是合法的。is_valid 在每次放置前都会被检查，这是回溯的安全保障。`,
                },
              },
            });

            // Recurse
            recurse(row + 1);

            // Undo choice (backtrack) - this is critical
            board[row][col] = ".";

            const backtrackStepIndex = steps.length;
            steps.push({
              stepIndex: backtrackStepIndex,
              title: "撤销选择：board[${row}][${col}] = '.'",
              description: `回溯：撤销 (${row},${col}) 的皇后选择，恢复为 '.'，准备尝试下一列。`,
              codeLines: { py: [24], js: [24] },
              variables: [
                { name: "board", value: JSON.stringify(board), changed: true },
              ],
              visual: {
                type: "graph",
                mode: "grid",
                grid: board.map((row, i) => row.map((cell, j) => ({ value: cell, state: "idle" }))),
                sidePanel: [
                  { title: "已放皇后", items: [`[${currentPlacements.map((p) => `"${p}"`).join(", ")}]`] },
                  { title: "方案", items: [String(solutionCount)] },
                ],
                quizPrompt: {
                  question: "撤销选择（board[row][col] = '.'）的目的是什么？",
                  options: ["为尝试下一列做准备", "因为皇后不能重叠", "为了防止内存溢出", "为了清空棋盘"],
                  answerIndex: 0,
                  explanation: "撤销选择是回溯算法的核心。在递归返回后，必须把刚才的选择（如放置的皇后）撤销，恢复现场，以便在同一行尝试下一个位置。如果不撤销，皇后会残留在板上，导致后续行的冲突检查失效，既会有错误的解被错误标记为合法，也会有有效的解因为冲突被漏掉。",
                },
              },
            });
          }
        }

        recurse(0);

        // Final summary
        steps.push({
          stepIndex: steps.length,
          title: "完成：N 皇后搜索结束",
          description: `棋盘规模 N = ${n}，总共找到 ${solutionCount} 个合法解。`,
          codeLines: { py: [15], js: [15] },
          variables: [
            { name: "最终方案数", value: String(solutionCount), changed: true },
          ],
          visual: {
            type: "graph",
            mode: "grid",
            grid: board.map((row) => row.map((cell) => ({ value: cell, state: "done" }))),
            sidePanel: [
              { title: "已放皇后", items: [`[${currentPlacements.map((p) => `"${p}"`).join(", ")}]`] },
              { title: "方案", items: [String(solutionCount)] },
            ],
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：忘记撤销选择 path.pop()",
      badHtml: "递归返回时不弹出 path，导致 path 永远累积，后续分支选的都是上一层的残留",
      badCode: "def backtrack(path):\n    path.append(x)\n    # ... recursive call ...\n    # forgot: path.pop()",
      goodHtml: "递归返回的最后一定要执行 path.pop()，把刚才的选择撤销，恢复到父层的状态？",
      goodCode: "def backtrack(path):\n    path.append(x)\n    # ... recursive call ...\n    path.pop()  # 必须撤销",
      question: "面试追问：如果只 pop 不用过滤器，会不会导致元素顺序错乱？",
      answer: "不会，pop 总是移除最后一个元素，正好撤销最近一次 append，保证 path 的正确性？",
    },
    {
      title: "踩坑 2：组合问题需 startIndex 去重",
      badHtml: "组合总和中 i=0 每次从头开始搜索，会产生完全相同的组合（如 2+3 3+2），结果重复",
      badCode: "def backtrack(remain):\n    for i in range(len(candidates)):  # 每次从开始\n        ...",
      goodHtml: "每次 startIndex，从上次选择的下一个开始，确保每个组合只按非降序生成，避免重复？",
      goodCode: "def backtrack(start, remain):\n    for i in range(start, len(candidates)):  # 从 start 开始？",
      question: "面试追问：如果不去重，组合总和的时间复杂度是多少？",
      answer: "指数 O(k^n)，会有大量重复组合，实际效率极低，必须用 startIndex 去重？",
    },
  ],

  cheatsheet: [
    { name: "回溯三部曲", time: "O(k^n) worst, O(valid) with prune", space: "O(n)", note: "做选择 ?递归 ?撤销选择", signals: ["全排列", "组合", "N 皇后"] },
    { name: "关键技巧", time: "", space: "", note: "1) startIndex 去重 2) 剪枝（remain < 0 / is_valid} 3) path.pop() 撤销", signals: ["关键词：回溯", "必考手写"] },
  ],

  quiz: [
    {
      question: "回溯算法的三部曲是什么？",
      options: [
        "做选择 ?递归 ?记录结果",
        "做选择 ?递归 ?撤销选择",
        "搜索 ?比较 ?保存",
        "初始化循环 ?结束",
      ],
      answerIndex: 1,
      explanation: "回溯的三部曲：\n1. 做选择：在当前状态做出决策（如放皇后、选数字），并记录下该选择；\n2. 递归：进入下一层继续做决策；\n3. 撤销选择（backtrack）：递归返回时，撤销刚才的决策（path.pop()），恢复到父层状态，以便尝试其他分支？",
    },
    {
      question: "在组合总和问题中，为什么必须传 startIndex？",
      options: [
        "为了让数字可以重复使用",
        "为了避免生成完全相同的组合（2+3 3+2",
        "为了加快搜索速度",
        "为了满足 Python 的递归限制",
      ],
      answerIndex: 1,
      explanation: "startIndex 的作用是确保每个组合只按非降序生成。如果每次都从索引 0 开始，就会产生相同元素的不同排列（[2,3] [3,2]），这实际上是排列问题而不是组合问题。传 startIndex 可以避免重复搜索同样的枝叶？",
    },
    {
      question: "N 皇后问题中，如果忘记执行 board[row][col] = '.' (撤销选择)，会发生什么？",
      options: [
        "程序会报错停止",
        "后续行的冲突检查会失效，因为上一层的皇后残留在板上，导致错误的解或漏掉有效解",
        "棋盘会自动清空",
        "只影响当前行，不影响其他行",
      ],
      answerIndex: 1,
      explanation: "如果不撤销选择，皇后会残留在板上，影响后续行的冲突检查（同一列、对角线）。这会导致既有错误的解被错误标记为合法，又有有效的解因为冲突被漏掉。撤销选择是回溯的核心，必须在递归返回后立即执行？",
    },
    {
      question: "全排列问题中，used 数组的作用是什么？",
      options: [
        "标记哪些数字已经被使用，防止同一个数字在同一个排列中重复出现",
        "记录每个数字的使用次数",
        "防止数组越界",
        "记录决策树的路径",
      ],
      answerIndex: 0,
      explanation: "used 数组标记了哪些数字已经被使用过，在全排列中每个数字最多只能出现一次，used 可以防止同一个数字在同一个排列中重复出现？",
    },
  ],
};

export default TOPIC_DATA;