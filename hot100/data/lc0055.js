// LC55 - 跳跃游戏 (Jump Game)
// Generated according to HOT100_SPEC.md 5.2~5.5, 6.1~6.3, 7.5, 9

const MAX_STEPS = 500;

/* ------------------------------ 双语代码 ------------------------------ */

const tracePy = `def can_jump(nums):
    max_reach = 0
    n = len(nums)
    for i in range(n):
        if i > max_reach:
            return False
        max_reach = max(max_reach, i + nums[i])
    return True`;

const traceJs = `function canJump(nums) {
  let maxReach = 0;
  const n = nums.length;
  for (let i = 0; i < n; i += 1) {
    if (i > maxReach) return false;
    maxReach = Math.max(maxReach, i + nums[i]);
  }
  return true;
}`;

const contrastPy = `def can_jump_back(nums):
    target = len(nums) - 1
    for i in range(len(nums) - 2, -1, -1):
        if i + nums[i] >= target:
            target = i
    return target == 0`;

const contrastJs = `function canJumpBack(nums) {
  let target = nums.length - 1;
  for (let i = nums.length - 2; i >= 0; i -= 1) {
    if (i + nums[i] >= target) target = i;
  }
  return target === 0;
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = tracePy.split("\n");
const JS_T = traceJs.split("\n");
const PY_C = contrastPy.split("\n");
const JS_C = contrastJs.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0055Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入跳跃数组，例如 2,3,1,1,4。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长，请控制在 200 个字符以内，例如 2,3,1,1,4。" };
  }
  let body = text;
  if (body.startsWith("[")) {
    try {
      const parsed = JSON.parse(body.replace(/'/g, '"'));
      if (!Array.isArray(parsed)) {
        return { ok: false, error: "JSON 格式需要是数字数组，例如 [2,3,1,1,4]。" };
      }
      body = parsed.join(",");
    } catch (e) {
      return { ok: false, error: "无法解析数组格式，请使用 2,3,1,1,4 或 [2,3,1,1,4]。" };
    }
  }
  const parts = body.split(/[\s,，]+/).filter((p) => p !== "");
  if (parts.length < 1) {
    return { ok: false, error: "至少需要 1 个跳跃长度。" };
  }
  if (parts.length > 30) {
    return { ok: false, error: `元素数量为 ${parts.length}，超过演示上限 30。` };
  }
  const nums = [];
  for (let i = 0; i < parts.length; i += 1) {
    if (!/^\d+$/.test(parts[i])) {
      return { ok: false, error: `第 ${i + 1} 个元素 "${parts[i]}" 不是非负整数。` };
    }
    nums.push(Number(parts[i]));
  }
  return { ok: true, data: nums };
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(nums, i, maxReach) {
  return {
    type: "array",
    mode: "bars",
    items: nums.map((v, idx) => ({
      value: v,
      state: idx === i ? "active" : idx <= maxReach ? "done" : idx === maxReach + 1 ? "error" : "idle",
      label: String(idx),
    })),
    pointers: i >= 0 ? [{ index: i, name: "i", color: "a" }] : [],
    windowRange: { start: 0, end: Math.max(0, Math.min(maxReach, nums.length - 1)), label: `maxReach=${maxReach}` },
  };
}

function backVisual(nums, i, target) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: "每个下标的跳跃范围",
        intervals: nums.map((v, idx) => ({
          start: idx,
          end: idx + v,
          label: `${idx}→${idx + v}`,
          state: idx === i ? "active" : idx >= target ? "done" : "idle",
        })),
      },
    ],
    sweepLine: target,
    pointers: [
      ...(i >= 0 ? [{ pos: i, label: `i=${i}`, color: "a" }] : []),
      { pos: target, label: `target=${target}`, color: "b" },
    ],
    axisLabel: "数组下标",
  };
}

/* ------------------------------ trace：正推贪心 ------------------------------ */

function traceSteps(nums) {
  const steps = [];
  const n = nums.length;
  let maxReach = 0;
  let reachable = true;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：maxReach=0",
    description: `数组 [${nums.join(",")}] 共 ${n} 个位置，终点是下标 ${n - 1}；maxReach 表示当前能到达的最远下标，初始站在下标 0，所以 maxReach=0。`,
    codeLines: {
      py: [lineOf(PY_T, "max_reach = 0"), lineOf(PY_T, "n = len")],
      js: [lineOf(JS_T, "let maxReach"), lineOf(JS_T, "const n")],
    },
    variables: [
      { name: "maxReach", value: "0", changed: true },
      { name: "n", value: String(n), changed: true },
    ],
    visual: traceVisual(nums, -1, maxReach),
  });

  for (let i = 0; i < n; i += 1) {
    const reachableHere = i <= maxReach;
    push({
      title: `下标 ${i}：检查是否在可达范围内`,
      description: `i=${i}，当前最远可达 maxReach=${maxReach}；${reachableHere ? `因为 ${i} <= ${maxReach}，说明可以走到这里起跳` : `因为 ${i} > ${maxReach}，中间出现断裂，后面的位置都到不了`}。`,
      codeLines: {
        py: [lineOf(PY_T, "for i in range"), lineOf(PY_T, "if i > max_reach")],
        js: [lineOf(JS_T, "for (let i"), lineOf(JS_T, "if (i > maxReach)")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "maxReach", value: String(maxReach), changed: false },
        { name: "可达", value: reachableHere ? "是" : "否", changed: true },
      ],
      visual: traceVisual(nums, i, maxReach),
      ...(i === 1 && !quizDone
        ? {
            quizDone: true,
            quizPrompt: {
              question: `站在下标 1、maxReach=${maxReach} 时，下一步最该更新哪个量？`,
              options: ["把 maxReach 更新为 max(maxReach, 1 + nums[1])", "立刻返回 false", "把下标 0 的跳跃次数减 1"],
              answerIndex: 0,
              explanation: "只要 i 没有超过 maxReach，就一定能在这里起跳；新的最远落点是 i + nums[i]，取最大值即可。",
            },
          }
        : {}),
    });

    if (!reachableHere) {
      reachable = false;
      push({
        title: `下标 ${i} 不可达：返回 false`,
        description: `i=${i} 已经大于 maxReach=${maxReach}，说明从前面任何位置都跳不到下标 ${i}，更不可能跨过它到达终点 ${n - 1}，因此直接返回 false。`,
        codeLines: {
          py: [lineOf(PY_T, "return False")],
          js: [lineOf(JS_T, "return false")],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "maxReach", value: String(maxReach), changed: false },
          { name: "答案", value: "false", changed: true },
        ],
        visual: traceVisual(nums, i, maxReach),
      });
      break;
    }

    const candidate = i + nums[i];
    push({
      title: `从下标 ${i} 起跳，最远到 ${candidate}`,
      description: `nums[${i}]=${nums[i]}，从下标 ${i} 起跳最远落在 ${i} + ${nums[i]} = ${candidate}；把它与当前 maxReach=${maxReach} 比较，决定是否扩展边界。`,
      codeLines: {
        py: [lineOf(PY_T, "max_reach = max")],
        js: [lineOf(JS_T, "maxReach = Math.max")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "candidate", value: String(candidate), changed: true },
        { name: "maxReach", value: String(maxReach), changed: false },
      ],
      visual: traceVisual(nums, i, maxReach),
    });

    const old = maxReach;
    maxReach = Math.max(maxReach, candidate);
    push({
      title: maxReach > old ? `maxReach 扩展到 ${maxReach}` : `maxReach 保持 ${maxReach}`,
      description: `候选落点 ${candidate} 与旧边界 ${old} 取较大者，maxReach 变为 ${maxReach}；这表示下标 0 到 ${maxReach} 之间的所有位置都已经被覆盖，可以继续向右扫描。`,
      codeLines: {
        py: [lineOf(PY_T, "max_reach = max")],
        js: [lineOf(JS_T, "maxReach = Math.max")],
      },
      variables: [
        { name: "maxReach", value: String(maxReach), changed: maxReach !== old },
        { name: "旧边界", value: String(old), changed: false },
      ],
      visual: traceVisual(nums, i, maxReach),
    });
  }

  push({
    title: reachable ? "扫描结束：可以到达终点" : "扫描结束：无法到达终点",
    description: `全部扫描后 maxReach=${maxReach}，终点下标为 ${n - 1}；${maxReach >= n - 1 ? `${maxReach} >= ${n - 1}，说明终点已被覆盖` : `${maxReach} < ${n - 1}，说明终点仍在可达范围之外`}。`,
    codeLines: {
      py: [lineOf(PY_T, "return True")],
      js: [lineOf(JS_T, "return true")],
    },
    variables: [
      { name: "maxReach", value: String(maxReach), changed: true },
      { name: "终点", value: String(n - 1), changed: false },
    ],
    visual: traceVisual(nums, n - 1, maxReach),
  });

  push({
    title: `答案：${reachable && maxReach >= n - 1 ? "true" : "false"}`,
    description: `最终结论为 ${reachable && maxReach >= n - 1 ? "true" : "false"}；正推贪心只维护一个最远边界，每个下标最多处理一次，因此时间复杂度 O(n)、空间 O(1)。`,
    codeLines: {
      py: [lineOf(PY_T, "return True")],
      js: [lineOf(JS_T, "return true")],
    },
    variables: [
      { name: "答案", value: reachable && maxReach >= n - 1 ? "true" : "false", changed: true },
    ],
    visual: traceVisual(nums, n - 1, maxReach),
  });

  return steps;
}

/* ------------------------------ contrast：倒推目标 ------------------------------ */

function backSteps(nums) {
  const steps = [];
  const n = nums.length;
  let target = n - 1;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: `初始化：target=${target}（终点）`,
    description: `倒推法把“能到达终点”改写成“终点能被谁到达”：target 初始为终点下标 ${target}，从右往左寻找能一步跳到 target 的位置。`,
    codeLines: {
      py: [lineOf(PY_C, "target = len")],
      js: [lineOf(JS_C, "let target")],
    },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "i", value: String(n - 2), changed: true },
    ],
    visual: backVisual(nums, -1, target),
  });

  for (let i = n - 2; i >= 0; i -= 1) {
    const farthest = i + nums[i];
    push({
      title: `下标 ${i}：最远能跳到 ${farthest}`,
      description: `i=${i}，nums[${i}]=${nums[i]}，从 ${i} 起跳最远到 ${farthest}；当前 target=${target}，${farthest >= target ? "可以一步到达目标区间，说明 target 可以左移" : "够不到目标区间，这个下标暂时不能作为新的起点"}。`,
      codeLines: {
        py: [lineOf(PY_C, "for i in range"), lineOf(PY_C, "if i + nums[i]")],
        js: [lineOf(JS_C, "for (let i"), lineOf(JS_C, "if (i + nums[i]")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "nums[i]", value: String(nums[i]), changed: true },
        { name: "farthest", value: String(farthest), changed: true },
        { name: "target", value: String(target), changed: false },
      ],
      visual: backVisual(nums, i, target),
      ...(i === n - 3 && !quizDone
        ? {
            quizDone: true,
            quizPrompt: {
              question: `下标 ${i} 最远能跳到 ${farthest}，target=${target}，此时应该怎么做？`,
              options: [
                farthest >= target ? "把 target 更新为 i" : "把 target 更新为 farthest",
                "直接返回 true",
                "跳过这个下标",
              ],
              answerIndex: 0,
              explanation: "若 i 能一步到达当前 target 区间，就把目标收缩到 i；否则保留 target 继续向左找。",
            },
          }
        : {}),
    });

    if (farthest >= target) {
      const old = target;
      target = i;
      push({
        title: `target 左移到 ${target}`,
        description: `因为 ${farthest} >= ${old}，下标 ${i} 能一步到达原目标 ${old}，于是把 target 收缩为 ${i}；问题变成“能否从 0 到达 ${target}”。`,
        codeLines: {
          py: [lineOf(PY_C, "target = i")],
          js: [lineOf(JS_C, "target = i")],
        },
        variables: [
          { name: "target", value: String(target), changed: true },
          { name: "旧目标", value: String(old), changed: false },
        ],
        visual: backVisual(nums, i, target),
      });
    } else {
      push({
        title: `target 保持 ${target}`,
        description: `因为 ${farthest} < ${target}，下标 ${i} 无法直接到达目标区间，target 保持 ${target}；继续向左检查更靠前的起跳点。`,
        codeLines: {
          py: [lineOf(PY_C, "if i + nums[i]")],
          js: [lineOf(JS_C, "if (i + nums[i]")],
        },
        variables: [
          { name: "target", value: String(target), changed: false },
          { name: "farthest", value: String(farthest), changed: false },
        ],
        visual: backVisual(nums, i, target),
      });
    }
  }

  push({
    title: target === 0 ? "target 收缩到 0：可以到达" : `target 停在 ${target}：无法到达`,
    description: `倒推结束时 target=${target}；${target === 0 ? "目标已收缩到起点 0，说明一路都有落脚点，返回 true" : `target 没有回到 0，说明下标 0 到 ${target} 之间存在无法跨越的断点，返回 false`}。`,
    codeLines: {
      py: [lineOf(PY_C, "return target == 0")],
      js: [lineOf(JS_C, "return target === 0")],
    },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "答案", value: target === 0 ? "true" : "false", changed: true },
    ],
    visual: backVisual(nums, -1, target),
  });

  push({
    title: "倒推与正推为何等价",
    description: `倒推只关心“谁能在一步之内到达目标”，每成功一次 target 就严格左移，最多移动 ${n - 1} 次；正推维护最远覆盖，两者都在 O(n) 内判断同一个可达性问题。`,
    codeLines: {
      py: [lineOf(PY_C, "return target == 0")],
      js: [lineOf(JS_C, "return target === 0")],
    },
    variables: [
      { name: "移动次数", value: String(n - 1 - target), changed: false },
    ],
    visual: backVisual(nums, -1, target),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0055",
  number: 55,
  title: "跳跃游戏",
  difficulty: "中等",
  categoryId: "greedy",
  order: 78,
  oneLiner: "用最远可达边界判断能否走到终点：边界只增不减，遇到缺口立刻失败。",

  statement: {
    descriptionHtml:
      "给定一个非负整数数组 nums，你最初站在下标 0 的位置，nums[i] 表示从下标 i 最多可以向前跳多少步。你可以跳到任意不超过 nums[i] 的位置，但不能向后跳。请判断自己能否到达最后一个下标。只要能到达终点就返回 true，否则返回 false。",
    examples: [
      {
        input: "nums = [2,3,1,1,4]",
        output: "true",
        explanation:
          "输入：nums = [2,3,1,1,4]\n输出：true\n解释：从下标 0 跳 1 步到下标 1，再跳 3 步直接到下标 4（终点），所以可以到达。",
      },
      {
        input: "nums = [3,0,0,0,4]",
        output: "false",
        explanation:
          "输入：nums = [3,0,0,0,4]\n输出：false\n解释：下标 0 最多能到下标 3，而下标 1~3 的跳跃长度都是 0，最远可达仍是 3，无法跨到下标 4。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 10^4：数组最长一万，指数级枚举所有跳跃路径不可行，需要在多项式时间内判断。",
      "0 <= nums[i] <= 10^5：可能出现 0，意味着原地不能动；一旦连续的 0 形成缺口，就必须判断可达边界是否已经停住。",
      "只能向前跳：路径具有方向性，这使得“最远可达边界”成为充分的状态，不需要记录具体路径。",
    ],
    terms: [
      { term: "maxReach", definition: "从已扫描位置出发能够到达的最远下标。" },
      { term: "可达区间", definition: "下标 0 到 maxReach 之间的所有位置都保证能走到。" },
      { term: "断点", definition: "第一个满足 i > maxReach 的下标，出现断点即无法继续。" },
    ],
  },

  hints: [
    "识别题型：问“能不能到达终点”，每个位置给出一个最远跳跃距离，这是典型的覆盖区间问题。看到“最远能到哪”就应该想到维护一个不断向右扩展的边界，而不是枚举所有跳跃路径。",
    "不变量：扫描到下标 i 时，区间 [0, maxReach] 内的每个位置都保证可达。若 i > maxReach，说明这个不变量被破坏，任何路径都到不了 i 及其右侧。",
    "数据结构：只需要一个整数 maxReach。每到一个位置就用 i + nums[i] 尝试扩展边界，不需要队列、栈或 visited 数组，空间是 O(1)。",
  ],

  analogyHtml:
    "生活类比：你在玩跳格子游戏，每次落脚都能看到脚下标注的“最远能跳几格”。你不需要记住走过的每一跳，只需要在心里画一条“目前最远能到达的线”；只要下一个格子还在这条线内，就继续往前走并把线往右推。如果某个格子出现在线外，说明中间空了，游戏结束。",

  bruteVsOptimalHtml:
    "暴力解法：把每个位置看作节点，对 i 向 i+1 到 i+nums[i] 的每个位置连边，做 DFS/BFS 判断能否到达终点，最坏情况下边数可达 O(n²)，还有大量重复访问。\n优化方案：注意到只要 [0, maxReach] 全部可达，任何位于其中的位置都能直接起跳，于是只需维护 maxReach = max(maxReach, i + nums[i])。一次扫描即可判定，时间 O(n)，空间 O(1)。",

  insightHtml:
    "状态定义：maxReach 为当前所有可达位置能跳到的最远下标。\n转移：扫描到 i 时，若 i <= maxReach，则 i 可达，maxReach = max(maxReach, i + nums[i])；若 i > maxReach，则立即返回 false。\n不变量：区间 [0, maxReach] 内所有下标都可达。初始时只有 0 可达，maxReach=0 满足；每次扩展时新覆盖的区间都由 i 的可达性保证；遇到断点则不变量无法维持，说明终点不可达。",

  proofHtml:
    "初始化：站在下标 0，maxReach=0，区间 [0,0] 可达。\n保持：假设扫描到 i 时 [0, maxReach] 全可达。若 i <= maxReach，则 i 可达，从 i 起跳能到 i+nums[i]，所以新区间 [0, max(maxReach, i+nums[i])] 仍全可达。\n终止：若中途出现 i > maxReach，则 [0, maxReach] 之外没有任何位置可达，终点若在更右侧必然不可达，返回 false 正确；若扫描完所有位置都没有断点，终点 n-1 <= maxReach，返回 true 正确。",

  walkthroughHtml:
    "默认预设逐数值演练（nums = [2,3,1,1,4]，终点下标 4）：\n初始：maxReach=0。\n下标 0：0 <= 0 可达，候选 0+2=2，maxReach 扩展为 2。\n下标 1：1 <= 2 可达，候选 1+3=4，maxReach 扩展为 4。\n下标 2：2 <= 4 可达，候选 2+1=3，maxReach 保持 4。\n下标 3：3 <= 4 可达，候选 3+1=4，maxReach 保持 4。\n下标 4：4 <= 4 可达，候选 4+4=8，maxReach 扩展为 8。\n扫描结束，maxReach=8 >= 4，返回 true。",

  complexity: {
    time: "O(n)：每个下标最多被访问一次，扩展边界是常数操作。",
    space: "O(1)：只维护 maxReach 与循环变量。",
    best: "O(1)：若第一个元素就能跳到终点，仍按实现扫描，但下界是常数级判断。",
    worst: "O(n)：所有元素都要检查一遍，例如全为 1 的数组。",
    amortized: "O(1)：每个位置的边界更新只做一次比较。",
    reason: "可达性只由最远边界决定，具体走哪条路径不影响结果。",
    prerequisites: ["区间覆盖", "贪心边界", "数组线性扫描"],
    signals: ["能否到达终点", "最远可达", "断点", "覆盖区间"],
  },

  figures: [
    {
      id: "fig1",
      title: "最远覆盖边界与跳跃范围",
      instruction: "点击覆盖条、跳跃弧线或断点热点，查看每个下标的最远落点；切换“正推覆盖 / 倒推目标”视角观察两种等价的贪心。",
      caption: "覆盖条右端就是 maxReach，弧线表示每个位置的最远跳跃，断点出现在条外。",
      interactions: ["hotspot-click", "mode-switch", "drag-token"],
      svgModes: [
        {
          id: "mode-forward",
          label: "正推：覆盖条向右扩展",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="正推覆盖条示意"><line x1="60" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><g data-hotspot="hs-reach-bar"><rect x="60" y="250" width="540" height="24" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="330" y="266" text-anchor="middle" font-size="12" fill="var(--text-muted)">可达区间 [0, 4]</text></g><g data-hotspot="hs-jump-arcs"><path d="M60 250 Q120 170 200 250" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/><path d="M200 250 Q320 130 440 250" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2"/><path d="M440 250 Q480 210 520 250" fill="none" stroke="var(--algo-idle-border)" stroke-width="2"/></g><g data-hotspot="hs-break"><rect x="600" y="240" width="80" height="40" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="640" y="265" text-anchor="middle" font-size="12">断点</text></g><g data-hotspot="hs-end"><circle cx="600" cy="300" r="7" fill="var(--algo-done-border)"/><text x="600" y="325" text-anchor="middle" font-size="12" fill="var(--text-muted)">终点 4</text></g><text x="380" y="60" text-anchor="middle" font-size="14" fill="var(--text-muted)">nums = [2,3,1,1,4]，maxReach 从 0 一路扩展到 4</text></svg>`,
          hotspots: [
            {
              id: "hs-reach-bar",
              title: "覆盖条：maxReach",
              detail: "条形右端对应当前 maxReach=4，表示下标 0 到 4 全部可达；条内的每个位置都保证能走到，因此可以放心在那里起跳。",
            },
            {
              id: "hs-jump-arcs",
              title: "跳跃弧线：i + nums[i]",
              detail: "下标 0 最远跳到 2，下标 1 最远跳到 4，下标 3 只跳到 4；弧线右端就是候选落点，边界取所有候选的最大值，所以后面更小的弧线不会让边界回退。",
            },
            {
              id: "hs-break",
              title: "断点：i > maxReach",
              detail: "一旦某个下标落在覆盖条右侧，说明中间出现无法跨越的空洞；此时无论后面数字多大都无法到达，算法立即返回 false。",
            },
            {
              id: "hs-end",
              title: "终点：下标 4",
              detail: "终点是最后一个下标 4；只要扫描结束时 maxReach 不小于 4，就说明终点被覆盖，答案为 true，本例恰好相等，再多一个 0 就会失败。",
            },
          ],
        },
        {
          id: "mode-backward",
          label: "倒推：target 向左收缩",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="倒推目标示意"><line x1="60" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><g data-hotspot="hs-target"><rect x="520" y="120" width="140" height="44" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="590" y="148" text-anchor="middle" font-size="13">target = 4</text></g><g data-hotspot="hs-scan"><rect x="200" y="200" width="320" height="40" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="360" y="225" text-anchor="middle" font-size="12" fill="var(--text-muted)">从右向左扫描 i = 3,2,1,0</text></g><g data-hotspot="hs-left"><path d="M520 165 Q420 190 320 205" fill="none" stroke="var(--algo-ptr-b)" stroke-width="2" marker-end="url(#arrow-b)"/><text x="420" y="180" text-anchor="middle" font-size="12" fill="var(--text-muted)">能到就左移</text></g><g data-hotspot="hs-result"><text x="380" y="80" text-anchor="middle" font-size="14" fill="var(--text-muted)">target 收缩到 0 即返回 true</text></g></svg>`,
          hotspots: [
            {
              id: "hs-target",
              title: "target：当前目标下标",
              detail: "target 初始为终点 4，每当发现一个 i 满足 i + nums[i] >= target，就把 target 更新为 i；它始终表示“最左边那个还能被右侧一步到达的位置”。",
            },
            {
              id: "hs-scan",
              title: "从右向左扫描",
              detail: "倒推从 n-2 开始向左走，只比较 i + nums[i] 与 target；不需要知道具体路径，只要目标能一路收缩回 0，就说明起点与终点之间存在连续的接力链条。",
            },
            {
              id: "hs-left",
              title: "目标左移的条件",
              detail: "当 i + nums[i] >= target 时说明 i 能一步进入目标区间，于是 target = i；否则保留 target 继续向左找，最多比较 n-1 次，每次都是常数操作，因此倒推也是线性时间。",
            },
            {
              id: "hs-result",
              title: "最终判定 target == 0",
              detail: "循环结束后若 target 恰好为 0，说明从起点能一路接力到终点，返回 true；否则中间存在缺口，返回 false，这与正推的断点判定完全等价。",
            },
          ],
        },
      ],
    },
    {
      id: "fig2",
      title: "可达与不可达的边界对比",
      instruction: "切换“可达 / 不可达”两个视角，点击每个位置的数字，观察 maxReach 是被扩展还是停在原地；拖动前后对比滑杆查看边界变化。",
      caption: "同样的贪心规则，在 [2,3,1,1,4] 上成功，在 [3,0,0,0,4] 上被 0 组成的缺口卡住。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-reachable",
          label: "可达：[2,3,1,1,4]",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="可达示例"><g data-hotspot="hs-r0"><rect x="80" y="140" width="90" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="125" y="177" text-anchor="middle" font-size="16">2</text></g><g data-hotspot="hs-r1"><rect x="200" y="140" width="90" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="245" y="177" text-anchor="middle" font-size="16">3</text></g><g data-hotspot="hs-r2"><rect x="320" y="140" width="90" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="365" y="177" text-anchor="middle" font-size="16">1</text></g><g data-hotspot="hs-r3"><rect x="440" y="140" width="90" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="485" y="177" text-anchor="middle" font-size="16">1</text></g><g data-hotspot="hs-r4"><rect x="560" y="140" width="90" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="605" y="177" text-anchor="middle" font-size="16">4</text></g><g data-hotspot="hs-r-reach"><rect x="80" y="240" width="570" height="20" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="365" y="285" text-anchor="middle" font-size="13" fill="var(--text-muted)">maxReach 一路扩展到 4，成功到达终点</text></g></svg>`,
          hotspots: [
            {
              id: "hs-r0",
              title: "下标 0：2",
              detail: "从 0 起跳最远到 2，maxReach 由 0 变成 2；虽然不能直接到终点，但已经覆盖了下标 1 和 2，保证后面的起跳点都在可达范围内。",
            },
            {
              id: "hs-r1",
              title: "下标 1：3",
              detail: "下标 1 在覆盖范围内，1 + 3 = 4 直接覆盖终点；这是整个数组最关键的一跳，maxReach 由 2 变成 4，终点从此进入可达区间，后面只剩确认工作。",
            },
            {
              id: "hs-r2",
              title: "下标 2：1",
              detail: "2 + 1 = 3 小于当前 maxReach=4，边界不变；说明不是每次起跳都能扩展范围，只有候选落点更大时才会更新，这就是取最大值的原因。",
            },
            {
              id: "hs-r3",
              title: "下标 3：1",
              detail: "3 + 1 = 4 恰好等于边界，maxReach 仍为 4；这验证了“取最大值”而不是“取最后一个候选”，边界只增不减才能保证不误判，也解释了为什么不能用最后一次候选覆盖。",
            },
            {
              id: "hs-r4",
              title: "下标 4：终点",
              detail: "终点 4 落在覆盖范围内，扫描结束时 maxReach=8 >= 4，算法返回 true；终点本身的数字不再影响可达性，它只作为判定目标的坐标。",
            },
            {
              id: "hs-r-reach",
              title: "覆盖条：0→4",
              detail: "覆盖条从 0 延伸到 4，中间没有空洞；只要终点在这条条内，就一定存在一条合法的跳跃路径，这也是区间封闭性带来的结论。",
            },
          ],
          beforeAfter: {
            beforeLabel: "下标 0 起跳前",
            afterLabel: "下标 1 起跳后",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="扩展前"><rect x="80" y="150" width="570" height="24" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="365" y="200" text-anchor="middle" font-size="14" fill="var(--text-muted)">maxReach = 2：只能覆盖下标 0~2</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="扩展后"><rect x="80" y="150" width="570" height="24" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="365" y="200" text-anchor="middle" font-size="14" fill="var(--text-muted)">maxReach = 4：下标 1 的 3 步把终点纳入覆盖</text></svg>`,
            sliderLabel: "拖动查看边界扩展",
          },
        },
        {
          id: "mode-unreachable",
          label: "不可达：[3,0,0,0,4]",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="不可达示例"><g data-hotspot="hs-u0"><rect x="80" y="140" width="90" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="125" y="177" text-anchor="middle" font-size="16">3</text></g><g data-hotspot="hs-u1"><rect x="200" y="140" width="90" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="245" y="177" text-anchor="middle" font-size="16">0</text></g><g data-hotspot="hs-u2"><rect x="320" y="140" width="90" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="365" y="177" text-anchor="middle" font-size="16">0</text></g><g data-hotspot="hs-u3"><rect x="440" y="140" width="90" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="485" y="177" text-anchor="middle" font-size="16">0</text></g><g data-hotspot="hs-u4"><rect x="560" y="140" width="90" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="605" y="177" text-anchor="middle" font-size="16">4</text></g><g data-hotspot="hs-u-gap"><rect x="80" y="240" width="450" height="20" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)"/><text x="305" y="285" text-anchor="middle" font-size="13" fill="var(--text-muted)">maxReach 停在 3，终点 4 在覆盖之外</text></g></svg>`,
          hotspots: [
            {
              id: "hs-u0",
              title: "下标 0：3",
              detail: "一开始就能跳到下标 3，覆盖条瞬间从 0 扩展到 3；看起来条件很好，但真正的危险在后面的连续 0，它们无法把边界继续向右推。",
            },
            {
              id: "hs-u1",
              title: "下标 1：0",
              detail: "下标 1 在覆盖范围内，但 1 + 0 = 1 无法扩展边界；0 表示站在这里一步也跳不出去，只能等待更左边的大跳跃已经覆盖到更远处。",
            },
            {
              id: "hs-u2",
              title: "下标 2：0",
              detail: "下标 2 同样只能原地不动，maxReach 保持 3；覆盖条右端没有变化，说明右侧没有被新位置接上，可达范围正在被消耗。",
            },
            {
              id: "hs-u3",
              title: "下标 3：0",
              detail: "下标 3 是当前边界本身，3 + 0 = 3 仍不扩展；到这里为止所有位置都被 0 消耗完，边界无法再前进，下一步就会踩空。",
            },
            {
              id: "hs-u4",
              title: "下标 4：断点",
              detail: "扫描到下标 4 时 4 > maxReach=3，出现断点，算法直接返回 false；即使下标 4 的数字是 4 也毫无作用，因为它根本走不到，跳得再远也没有意义。",
            },
            {
              id: "hs-u-gap",
              title: "缺口：3 到 4 之间",
              detail: "覆盖条只到 3，而终点是 4，中间没有一个位置能跳过去；这正是“连续 0 形成缺口”的典型反例，也是边界必须单调扩展的原因。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-greedy",
      title: "正推贪心：维护最远覆盖边界",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景演示主解法：从左到右扫描，maxReach 记录当前能到达的最远下标。只要 i 不超过 maxReach，就用 i + nums[i] 尝试扩展边界；一旦 i 越过边界，立即判定失败。它与倒推场景的区别在于，正推回答“能覆盖到哪”，倒推回答“谁能到达终点”。",
      presets: [
        { label: "常规：经典样例", value: "2,3,1,1,4", explanation: "LeetCode 原样例，下标 1 的 3 步覆盖终点，答案为 true。" },
        { label: "边界：每步只能跳一格", value: "1,1,1,1", explanation: "边界每次只前进一格，恰好覆盖终点，用来观察最小增长。" },
        { label: "反直觉：前有大跳后有 0", value: "3,0,0,0,4", explanation: "首元素能跳到 3，但连续的 0 让边界停住，终点 4 不可达。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，如 2,3,1,1,4，也支持 JSON 数组格式。",
        placeholder: "2,3,1,1,4",
        example: "[2,3,1,1,4]",
        limits: "元素数量 1~30，每个元素为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0055Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: {
          [lineOf(PY_T, "max_reach = 0")]: "站在 0 号位置，最远只能到 0。",
          [lineOf(PY_T, "for i in range")]: "从左到右逐个检查。",
          [lineOf(PY_T, "if i > max_reach")]: "越过边界说明出现断点。",
          [lineOf(PY_T, "max_reach = max")]: "用当前起跳距离扩展边界。",
          [lineOf(PY_T, "return True")]: "没有断点即可达终点。",
        },
        js: {
          [lineOf(JS_T, "let maxReach")]: "最远覆盖边界。",
          [lineOf(JS_T, "for (let i")]: "线性扫描每个下标。",
          [lineOf(JS_T, "if (i > maxReach)")]: "断点立即失败。",
          [lineOf(JS_T, "maxReach = Math.max")]: "边界只增不减。",
          [lineOf(JS_T, "return true")]: "全部可达则成功。",
        },
      },
      generateSteps: traceSteps,
      invariantText:
        "不变量：扫描到 i 时，区间 [0, maxReach] 内所有下标都可达；若 i > maxReach，则终点不可达。",
      quizPromptCount: 1,
      ariaLabel: "数组动画舞台：逐下标扩展最远可达边界并检测断点。",
    },
    {
      id: "scene-contrast-backward",
      title: "对照：从终点倒推目标",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "该场景用倒推法做对照：target 初始为终点，从右往左扫描，只要 i + nums[i] >= target 就把 target 收缩到 i。它同样只扫描一遍，但思考方向相反：正推问“能扩到哪”，倒推问“谁能一步进入目标”。",
      presets: [
        { label: "常规：经典样例", value: "2,3,1,1,4", explanation: "target 从 4 收缩到 1，再到 0，返回 true。" },
        { label: "边界：每步只能跳一格", value: "1,1,1,1", explanation: "每个 i 都恰好能到达 target，目标一格一格左移到 0。" },
        { label: "反直觉：前有大跳后有 0", value: "3,0,0,0,4", explanation: "target 停在 4 无法左移，返回 false，与正推结论一致。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数，如 2,3,1,1,4，也支持 JSON 数组格式。",
        placeholder: "2,3,1,1,4",
        example: "[2,3,1,1,4]",
        limits: "元素数量 1~30，每个元素为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0055Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: {
          [lineOf(PY_C, "target = len")]: "目标从终点开始。",
          [lineOf(PY_C, "for i in range")]: "从右向左扫描。",
          [lineOf(PY_C, "if i + nums[i]")]: "判断能否一步进入目标。",
          [lineOf(PY_C, "target = i")]: "能到就把目标左移。",
          [lineOf(PY_C, "return target == 0")]: "目标回到起点即成功。",
        },
        js: {
          [lineOf(JS_C, "let target")]: "target 初始为最后一个下标。",
          [lineOf(JS_C, "for (let i")]: "逆序遍历。",
          [lineOf(JS_C, "if (i + nums[i]")]: "最远落点覆盖目标？",
          [lineOf(JS_C, "target = i")]: "收缩目标。",
          [lineOf(JS_C, "return target === 0")]: "最终判断。",
        },
      },
      generateSteps: backSteps,
      invariantText:
        "不变量：target 右侧的所有位置都能从 target 出发（经过若干跳）到达，问题等价于“0 能否到达 target”。",
      quizPromptCount: 1,
      ariaLabel: "区间时间轴动画舞台：从终点向左收缩目标并检查每个下标的跳跃范围。",
    },
  ],

  pitfalls: [
    {
      title: "只比较当前元素是否为 0",
      badHtml: "<p>错误做法：只要遇到 nums[i] === 0 就返回 false。</p>",
      goodHtml: "<p>正确做法：只有当 i 已经等于 maxReach 且 nums[i] === 0 时才会卡住；若 maxReach 更大，0 之后仍可跳过去。</p>",
      badCode: "if (nums[i] === 0) return false;",
      goodCode: "if (i === maxReach && nums[i] === 0 && i < n - 1) return false;",
      why: "0 只表示原地不能动，并不代表整体不可达；例如 [2,0,1] 中下标 1 是 0，但可以从 0 直接跳到 2。",
    },
    {
      title: "把边界更新成 i + nums[i] 而不是取最大值",
      badHtml: "<p>错误做法：每步都直接 maxReach = i + nums[i]。</p>",
      goodHtml: "<p>正确做法：maxReach = max(maxReach, i + nums[i])，边界只增不减。</p>",
      badCode: "maxReach = i + nums[i];",
      goodCode: "maxReach = Math.max(maxReach, i + nums[i]);",
      why: "后面的小跳跃会把此前的大边界覆盖掉，导致误判不可达，例如 [2,3,1,1,4] 在下标 2 会把边界从 4 降回 3。",
    },
  ],

  interview: [
    {
      question: "如果要返回最少的跳跃次数，贪心要怎么改？",
      answer:
        "在维护 maxReach 的同时记录当前层的边界 curEnd：扫描到 i 时先更新 farthest，当 i 到达 curEnd 时说明当前层走完，跳跃次数加一，并把 curEnd 更新为 farthest。这就是 LC45 的分层贪心，时间仍是 O(n)。",
      followUp: "为什么“走到当前层边界才加一次跳”是最优的？",
    },
    {
      question: "为什么不需要记录已经访问过的位置或具体路径？",
      answer:
        "因为可达性具有区间封闭性：如果 [0, maxReach] 全部可达，那么区间内任何位置都可以作为起跳点，具体走了哪条路径不影响还能扩到多远。最远边界已经包含了所有路径的信息，所以一个整数就足够。",
      followUp: "如果允许向后跳，区间封闭性还成立吗？",
    },
  ],

  quiz: [
    {
      question: "正推贪心中 maxReach 的含义是？",
      options: ["已扫描位置能到达的最远下标", "当前元素的值", "已经跳过的步数", "终点下标"],
      answerIndex: 0,
      explanation: "maxReach 是所有可达起跳点能覆盖到的最远位置。",
    },
    {
      question: "什么时候可以立即判定不可达？",
      options: ["i > maxReach 时", "nums[i] === 0 时", "maxReach >= n-1 时", "i === 0 时"],
      answerIndex: 0,
      explanation: "i 越过最远边界说明中间断裂，后面再也接不上。",
    },
    {
      question: "该贪心解法的复杂度是？",
      options: ["O(n) 时间、O(1) 空间", "O(n²) 时间、O(1) 空间", "O(n) 时间、O(n) 空间", "O(log n) 时间、O(1) 空间"],
      answerIndex: 0,
      explanation: "每个下标处理一次，只维护一个边界变量。",
    },
  ],

  relatedProblems: [
    { id: "lc0045", title: "跳跃游戏 II", reason: "同一组跳跃数组，但要求最少跳跃次数，用分层贪心维护当前层边界。" },
    { id: "lc0121", title: "买卖股票的最佳时机", reason: "同属贪心章节，都是一次扫描维护一个关键边界/最优值。" },
  ],

  relatedTopicIds: ["15-greedy-intervals"],
};

export default PROBLEM_DATA;
