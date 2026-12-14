/* ==========================================================================
   lc0416.js — LeetCode Hot 100 内容模块（分割等和子集）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - trace：一维 0-1 背包倒序；contrast：可达和集合（哈希面板）
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0416Input(raw) {
  try {
    let tokens = null;
    if (Array.isArray(raw)) {
      tokens = raw.map((v) => String(v));
    } else if (raw && typeof raw === "object") {
      const arr = raw.nums !== undefined ? raw.nums : raw.array;
      if (!Array.isArray(arr)) {
        return { ok: false, error: "对象输入需要包含 nums 数组，例如：{ nums: [1, 5, 11, 5] }" };
      }
      tokens = arr.map((v) => String(v));
    } else {
      const text = String(raw === null || raw === undefined ? "" : raw).trim();
      if (!text) {
        return { ok: false, error: "请输入正整数数组，例如：1,5,11,5" };
      }
      if (text.length > 240) {
        return { ok: false, error: "输入过长：为便于动画演示，最多 10 个整数。" };
      }
      const inner = text.replace(/^\[\s*/, "").replace(/\s*\]$/, "");
      if (inner === "") {
        return { ok: false, error: "数组不能为空，请至少输入 1 个正整数。" };
      }
      tokens = inner.split(/[,，\s]+/).filter((t) => t !== "");
    }

    if (!Array.isArray(tokens) || tokens.length === 0) {
      return { ok: false, error: "数组不能为空，请至少输入 1 个正整数。" };
    }
    if (tokens.length > 10) {
      return { ok: false, error: "为便于动画演示，最多 10 个整数。" };
    }
    const nums = [];
    let sum = 0;
    for (const t of tokens) {
      const clean = String(t).trim();
      if (!/^\d+$/.test(clean)) {
        return { ok: false, error: `“${t}” 不是正整数，本题元素只能为正整数。` };
      }
      const v = Number(clean);
      if (!Number.isSafeInteger(v) || v < 1 || v > 100) {
        return { ok: false, error: "每个元素需在 1~100 之间。" };
      }
      nums.push(v);
      sum += v;
    }
    if (sum > 200) {
      return { ok: false, error: "元素总和需不超过 200，以便在 360 宽的动画里完整展示。" };
    }
    return { ok: true, data: { nums } };
  } catch (_e) {
    return { ok: false, error: "输入格式有误，请输入逗号分隔的正整数，例如：1,5,11,5" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def can_partition(nums):",
  "    total = sum(nums)",
  "    if total % 2 == 1:",
  "        return False",
  "    target = total // 2",
  "    dp = [False] * (target + 1)",
  "    dp[0] = True",
  "    for num in nums:",
  "        for j in range(target, num - 1, -1):",
  "            if dp[j - num]:",
  "                dp[j] = True",
  "        if dp[target]:",
  "            return True",
  "    return dp[target]",
].join("\n");

const JS_TRACE = [
  "function canPartition(nums) {",
  "  const total = nums.reduce((a, b) => a + b, 0);",
  "  if (total % 2 === 1) return false;",
  "  const target = total / 2;",
  "  const dp = new Array(target + 1).fill(false);",
  "  dp[0] = true;",
  "  for (const num of nums) {",
  "    for (let j = target; j >= num; j -= 1) {",
  "      if (dp[j - num]) dp[j] = true;",
  "    }",
  "    if (dp[target]) return true;",
  "  }",
  "  return dp[target];",
  "}",
].join("\n");

const PY_CONTRAST = [
  "def reachable_sums(nums):",
  "    seen = {0}",
  "    for num in nums:",
  "        for x in list(seen):",
  "            seen.add(x + num)",
  "    return seen",
].join("\n");

const JS_CONTRAST = [
  "function reachableSums(nums) {",
  "  const seen = new Set([0]);",
  "  for (const num of nums) {",
  "    for (const x of [...seen]) {",
  "      seen.add(x + num);",
  "    }",
  "  }",
  "  return seen;",
  "}",
].join("\n");

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_C = PY_CONTRAST.split("\n");
const JS_C = JS_CONTRAST.split("\n");

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function traceVisual(nums, dp, j, num, target) {
  return {
    type: "array",
    items: dp.map((ok, k) => ({
      value: ok ? "T" : "F",
      label: String(k),
      state: k === j ? "active" : k === (j === undefined ? -2 : j - num) ? "swap" : ok ? "done" : "idle",
    })),
    pointers: j >= 0 ? [{ index: Math.min(j, dp.length - 1), name: "j", color: "a" }] : [],
    auxRows: [
      { title: "nums", items: nums.map(String) },
      { title: "num", items: [num === undefined ? "-" : String(num)] },
      { title: "j-num", items: [j === undefined || num === undefined ? "-" : String(j - num)] },
      { title: "target", items: [String(target)] },
    ],
  };
}

function setVisual(seen, num, added, target) {
  const sorted = [...seen].sort((a, b) => a - b);
  return {
    type: "hash-map",
    buckets: sorted.slice(0, 15).map((v) => ({
      key: String(v),
      items: [{ key: String(v), value: v === 0 ? "起点" : `累加 ${v}`, state: v === added ? "active" : v === target ? "done" : "idle" }],
      state: v === added ? "active" : v === target ? "done" : "idle",
    })),
    hotKey: added === undefined ? "" : String(added),
    probePath: num === undefined ? [] : [{ key: `+${num}`, label: `+${num}`, state: "active" }],
    sidePanel: [
      { title: "当前元素", items: [num === undefined ? "-" : String(num)] },
      { title: "目标和", items: [String(target)] },
      { title: "可达和", items: [`共 ${seen.size} 个`, `最大 ${sorted[sorted.length - 1]}`] },
    ],
    capacity: Math.max(8, target + 1),
  };
}

/* ------------------------------ trace：一维 0-1 背包 ------------------------------ */

function traceSteps(data) {
  const nums = data.nums;
  const total = nums.reduce((a, b) => a + b, 0);
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  const target = total % 2 === 0 ? total / 2 : Math.floor(total / 2);
  const dp = new Array(target + 1).fill(false);
  dp[0] = true;

  push({
    title: `初始化：sum=${total}，target=${target}`,
    description: `nums=[${nums.join(", ")}]，总和 ${total}；要分成两个和相等的子集，每边必须是 ${target}，所以只需判断能否从 nums 中选出若干数凑出 ${target}。`,
    codeLines: { py: [lineOf(PY_T, "total = sum(nums)")], js: [lineOf(JS_T, "reduce((a, b)")] },
    variables: [
      { name: "total", value: String(total), changed: true },
      { name: "target", value: String(target), changed: true },
      { name: "dp[0]", value: "true", changed: true },
    ],
    visual: traceVisual(nums, dp, -1, undefined, target),
  });

  if (total % 2 === 1) {
    push({
      title: `总和 ${total} 是奇数，直接返回 false`,
      description: `两个相等子集的和都是整数，总和不可能是奇数；${total} 无法平均分成两半，所以一行代码就能否定，不需要跑背包。`,
      codeLines: { py: [lineOf(PY_T, "if total % 2")], js: [lineOf(JS_T, "if (total % 2")] },
      variables: [
        { name: "total % 2", value: String(total % 2), changed: true },
        { name: "答案", value: "false", changed: true },
      ],
      visual: traceVisual(nums, dp, -1, undefined, target),
    });
  } else {
    for (const num of nums) {
      if (steps.length < 118) {
        push({
          title: `处理 num=${num}：j 从 ${target} 倒序到 ${num}`,
          description: `每个数只能用一次，所以 j 必须从大到小：先更新大的和，才不会让 ${num} 在本轮被重复使用；当前 dp[${target}]=${dp[target]}。`,
          codeLines: { py: [lineOf(PY_T, "for num in nums")], js: [lineOf(JS_T, "for (const num of nums)")] },
          variables: [
            { name: "num", value: String(num), changed: true },
            { name: "j 范围", value: `${target}..${num}`, changed: true },
          ],
          visual: traceVisual(nums, dp, target, num, target),
        });
      }
      let checks = 0;
      let updates = 0;
      for (let j = target; j >= num; j -= 1) {
        checks += 1;
        if (!dp[j - num]) continue;
        if (dp[j]) continue;
        dp[j] = true;
        updates += 1;
        if (steps.length < 118) {
          const frame = {
            title: `j=${j}：dp[${j - num}]=true → dp[${j}]=true`,
            description: `和 ${j - num} 已经可达，加上 ${num} 就能得到 ${j}；本轮最多更新一次每个 j，因为 j 倒序，${j - num} 还是本轮开始前的旧状态。`,
            codeLines: { py: [lineOf(PY_T, "dp[j] = True")], js: [lineOf(JS_T, "dp[j] = true")] },
            variables: [
              { name: "j", value: String(j), changed: true },
              { name: "dp[j-num]", value: "true", changed: false },
              { name: `dp[${j}]`, value: "true", changed: true },
            ],
            visual: traceVisual(nums, dp, j, num, target),
          };
          if (!quizDone) {
            frame.quizPrompt = {
              question: `j=${j}、num=${num} 时，为什么 dp[${j}] 可以被置为 true？`,
              options: [
                `因为 ${j - num} 可达，加上 ${num} 得到 ${j}`,
                `因为 ${j} 是偶数`,
                `因为 j 大于 num`,
              ],
              answerIndex: 0,
              explanation: `dp[${j - num}]=true 表示 ${j - num} 能被选出，再加一个 ${num} 就凑出 ${j}，且每个数只用一次。`,
            };
            quizDone = true;
          }
          push(frame);
        }
      }
      if (steps.length < 118) {
        push({
          title: `num=${num} 完成：检查 ${checks} 个 j，新增 ${updates} 个可达和`,
          description: `本轮从 ${target} 倒序到 ${num}，共检查 ${checks} 个下标，新增 ${updates} 个可达和；dp[${target}]=${dp[target]}，当前可达和共 ${dp.filter(Boolean).length} 个。`,
          codeLines: { py: [lineOf(PY_T, "if dp[target]")], js: [lineOf(JS_T, "if (dp[target])")] },
          variables: [
            { name: "新增", value: String(updates), changed: true },
            { name: `dp[${target}]`, value: String(dp[target]), changed: false },
          ],
          visual: traceVisual(nums, dp, -1, num, target),
        });
      }
      if (dp[target]) break;
    }
  }

  const answer = total % 2 === 0 && dp[target];
  push({
    title: `结束：返回 ${answer}`,
    description: answer
      ? `dp[${target}]=true，说明能选出和为 ${target} 的子集，剩下元素的和也是 ${target}，可以平分。`
      : `dp[${target}]=false，凑不出 ${target}，无法平分；dp 中可达和为 [${dp.map((ok, k) => (ok ? k : null)).filter((v) => v !== null).join(", ")}]。`,
    codeLines: { py: [lineOf(PY_T, "return dp[target]")], js: [lineOf(JS_T, "return dp[target]")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "target", value: String(target), changed: false },
    ],
    visual: traceVisual(nums, dp, -1, undefined, target),
  });

  const closers = [
    {
      title: "为什么目标和是 sum/2",
      description: `若两个子集和相等，它们的和都是总和的一半；所以只要选出一个子集和为 ${target}，另一边的和自动也是 ${target}，不需要再搜索第二组。`,
      py: "target = total // 2",
      js: "const target = total / 2",
    },
    {
      title: "为什么必须倒序",
      description: `正序时 dp[${target}] 可能引用本轮刚更新的值，相当于同一个数被用多次，变成完全背包；倒序保证 j-num 仍是本轮之前的状态，每个元素最多用 1 次。`,
      py: "for j in range(target, num - 1, -1)",
      js: "for (let j = target; j >= num; j -= 1)",
    },
    {
      title: "不变量",
      description: `处理完任意前缀后，dp[s] 为 true 当且仅当能用这些元素中的一部分凑出和 s；dp 长度 target+1，每个数只在倒序循环里被加入一次。`,
      py: "dp[j] = True",
      js: "dp[j] = true",
    },
    {
      title: "复杂度",
      description: `target 最多 ${target}，元素最多 ${nums.length} 个，时间 O(${nums.length} × ${target})；dp 数组占 ${target + 1} 格，空间 O(${target})。`,
      py: "dp = [False]",
      js: "new Array(target + 1)",
    },
    {
      title: "边界：单元素",
      description: `nums=[1]：总和 1 是奇数，直接 false；若 nums=[2]，target=1、dp=[true,false]，返回 false。单元素永远无法平分，因为另一边为空。`,
      py: "if total % 2",
      js: "if (total % 2",
    },
    {
      title: "提前返回的意义",
      description: `一旦 dp[${target}] 为 true，后面的数已经不影响结论；提前 return true 能省掉剩余循环，但不会改变正确性。`,
      py: "return True",
      js: "return true",
    },
  ];
  for (const item of closers) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: { py: [lineOf(PY_T, item.py)], js: [lineOf(JS_T, item.js)] },
      variables: [{ name: "当前答案", value: String(answer), changed: false }],
      visual: traceVisual(nums, dp, -1, undefined, target),
    });
  }
  let k = 0;
  while (steps.length < 15) {
    push({
      title: `逐项复核：dp[${k}] = ${dp[k]}`,
      description: `下标 ${k} 表示能否凑出和 ${k}；短输入帧数较少，用真实 dp 值补足展示，不改变任何状态。`,
      codeLines: { py: [lineOf(PY_T, "return dp[target]")], js: [lineOf(JS_T, "return dp[target]")] },
      variables: [{ name: `dp[${k}]`, value: String(dp[k]), changed: true }],
      visual: traceVisual(nums, dp, Math.min(k, dp.length - 1), undefined, target),
    });
    k = (k + 1) % dp.length;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `总和为奇数时，答案是什么？`,
      options: ["false", "true", "等于总和", "等于一半"],
      answerIndex: 0,
      explanation: "两个相等整数子集的和是偶数，奇数总和不可能平分。",
    };
  }

  return steps;
}

/* ------------------------------ contrast：可达和集合 ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const total = nums.reduce((a, b) => a + b, 0);
  const target = total / 2;
  const seen = new Set([0]);
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };
  let quizDone = false;

  push({
    title: "起点：{0}",
    description: `集合只放一个 0，表示“什么都不选”时和为 0；每处理一个数 num，就把集合里所有旧和 x 扩展成 x+num，相当于决策树的所有分支。`,
    codeLines: { py: [lineOf(PY_C, "seen = {0}")], js: [lineOf(JS_C, "new Set([0])")] },
    variables: [{ name: "集合大小", value: "1", changed: true }],
    visual: setVisual(seen, undefined, undefined, target),
  });

  for (const num of nums) {
    if (steps.length < 76) {
      push({
        title: `num=${num}：扩展前集合有 ${seen.size} 个和`,
        description: `必须先把当前集合快照一份再遍历：如果边遍历边加入，新和会被同一个 ${num} 再次扩展，等于这个数用了多次，正是 0-1 背包要避免的错误。`,
        codeLines: { py: [lineOf(PY_C, "for num in nums")], js: [lineOf(JS_C, "for (const num of nums)")] },
        variables: [
          { name: "num", value: String(num), changed: true },
          { name: "快照大小", value: String(seen.size), changed: true },
        ],
        visual: setVisual(seen, num, undefined, target),
      });
    }
    const snapshot = [...seen].sort((a, b) => a - b);
    for (const x of snapshot) {
      const next = x + num;
      if (seen.has(next)) continue;
      seen.add(next);
      if (steps.length < 76) {
        const frame = {
          title: `x=${x} → 新增 ${next}`,
          description: `旧和 ${x} 加上 ${num} 得到 ${next}，于是 ${next} 也可达；集合去重，所以已存在的和不会重复添加。`,
          codeLines: { py: [lineOf(PY_C, "seen.add(x + num)")], js: [lineOf(JS_C, "seen.add(x + num)")] },
          variables: [
            { name: "x", value: String(x), changed: true },
            { name: "新和", value: String(next), changed: true },
          ],
          visual: setVisual(seen, num, next, target),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `遍历集合时为什么要用快照 list(seen)？`,
            options: [
              "防止本轮新加的和被同一个数再次扩展",
              "为了让集合有序",
              "因为 Set 不能遍历",
            ],
            answerIndex: 0,
            explanation: "边遍历边添加会让同一个 num 被重复使用，变成完全背包；快照保证每个数只扩展一次。",
          };
          quizDone = true;
        }
        push(frame);
      }
    }
  }

  const answer = target === Math.floor(target) && seen.has(target);
  push({
    title: `结束：集合 ${seen.has(target) ? "包含" : "不包含"} ${target}，返回 ${answer}`,
    description: `共得到 ${seen.size} 个可达和；目标 ${target} ${seen.has(target) ? "在集合中，可以平分。" : "不在集合中，无法平分。"} 注意总和为奇数时 ${target} 不是整数，直接排除。`,
    codeLines: { py: [lineOf(PY_C, "return seen")], js: [lineOf(JS_C, "return seen")] },
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "可达和", value: String(seen.size), changed: false },
    ],
    visual: setVisual(seen, undefined, target, target),
  });

  const padNotes = [
    {
      title: "集合与 dp 数组的关系",
      description: `seen 就是 dp 中所有 true 的下标集合；用哈希集合可以跳过大量 false，但最坏仍要 O(总和) 空间。当前集合大小是 ${seen.size}。`,
    },
    {
      title: "为什么集合大小有上限",
      description: `和的范围是 0 到 ${total}，去重后最多 ${total + 1} 个元素；集合不会因为重复扩展而无限增长，这也是算法能结束的原因。`,
    },
    {
      title: "与倒序 dp 等价",
      description: `对快照逐个扩展，等价于 dp 从大到小更新：两种写法都保证每个 num 只用一次。本题共 ${nums.length} 个元素，dp 长度 target+1，最终可达和集合完全相同。`,
    },
  ];
  for (const note of padNotes) {
    if (steps.length >= 8) break;
    push({
      title: note.title,
      description: note.description,
      codeLines: { py: [lineOf(PY_C, "return seen")], js: [lineOf(JS_C, "return seen")] },
      variables: [{ name: "集合大小", value: String(seen.size), changed: false }],
      visual: setVisual(seen, undefined, undefined, target),
    });
  }
  let idx = 0;
  const sorted = [...seen].sort((a, b) => a - b);
  while (steps.length < 8) {
    push({
      title: `补充核对：可达和 ${sorted[idx]}`,
      description: `和 ${sorted[idx]} 可以由若干元素选出；短输入扩展次数少，用真实可达和补足帧数。`,
      codeLines: { py: [lineOf(PY_C, "return seen")], js: [lineOf(JS_C, "return seen")] },
      variables: [{ name: "和", value: String(sorted[idx]), changed: true }],
      visual: setVisual(seen, undefined, sorted[idx], target),
    });
    idx = (idx + 1) % sorted.length;
  }

  if (!steps.some((s) => s.quizPrompt)) {
    const last = steps[steps.length - 1];
    last.quizPrompt = {
      question: `总和 ${total} 时，可达和集合最多有多少个元素？`,
      options: [String(total + 1), "1", String(nums.length)],
      answerIndex: 0,
      explanation: "和只能是 0 到 total 的整数，共 total+1 个可能值，去重后不会超过它。",
    };
  }

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="目标和">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums = [1,5,11,5]，总和 22，目标和 11</text>
  <g data-hotspot="hs-odd">
    <rect x="60" y="70" width="300" height="64" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="210" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">总和为奇数 → false</text>
    <text x="210" y="116" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例：[1] 总和 1，永远分不平</text>
  </g>
  <g data-hotspot="hs-even">
    <rect x="400" y="70" width="300" height="64" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="550" y="96" text-anchor="middle" font-size="13" fill="var(--text-primary)">22 为偶数 → target = 11</text>
    <text x="550" y="116" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只需找出一边和为 11</text>
  </g>
  <g data-hotspot="hs-subset">
    <rect x="60" y="158" width="640" height="60" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="380" y="182" text-anchor="middle" font-size="13" fill="var(--text-primary)">可选子集：11；或 5+5+1 = 11</text>
    <text x="380" y="202" text-anchor="middle" font-size="11" fill="var(--text-secondary)">另一边自动是剩下的元素，和同样是 11</text>
  </g>
  <g data-hotspot="hs-dp-row">
    <rect x="60" y="242" width="640" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="265" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[s]：能否选出和为 s 的子集，长度 target+1 = 12</text>
    <text x="380" y="283" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[0]=true，其余从 false 开始</text>
  </g>
  <g data-hotspot="hs-answer">
    <rect x="60" y="310" width="640" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="327" text-anchor="middle" font-size="12" fill="var(--text-primary)">答案 = dp[11]，为 true 即可平分</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="可达和集合">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">集合视角：每个数把旧和整体平移一份</text>
  <g data-hotspot="hs-s0">
    <rect x="50" y="70" width="660" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="97" text-anchor="middle" font-size="12" fill="var(--text-primary)">初始 {0}</text>
  </g>
  <g data-hotspot="hs-add1">
    <rect x="50" y="128" width="660" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="155" text-anchor="middle" font-size="12" fill="var(--text-primary)">加 1：{0} ∪ {1} = {0,1}</text>
  </g>
  <g data-hotspot="hs-add5">
    <rect x="50" y="186" width="660" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="213" text-anchor="middle" font-size="12" fill="var(--text-primary)">加 5：{0,1} ∪ {5,6} = {0,1,5,6}</text>
  </g>
  <g data-hotspot="hs-add11">
    <rect x="50" y="244" width="660" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="271" text-anchor="middle" font-size="12" fill="var(--text-primary)">加 11：出现 11（0+11），目标命中，可提前结束</text>
  </g>
  <g data-hotspot="hs-snapshot">
    <rect x="50" y="302" width="660" height="30" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="321" text-anchor="middle" font-size="11" fill="var(--text-primary)">关键：先对旧集合取快照，再扩展，否则同一个数会被用两次</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="二维背包">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">二维写法：dp[i][s] 只看上一行 i-1</text>
  <g data-hotspot="hs-cell">
    <rect x="250" y="70" width="260" height="54" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="93" text-anchor="middle" font-size="13" fill="var(--text-primary)">dp[i][s] = dp[i-1][s] 或 dp[i-1][s-num]</text>
    <text x="380" y="112" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不选 num / 选 num 两种来源</text>
  </g>
  <g data-hotspot="hs-up">
    <rect x="70" y="150" width="280" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="210" y="173" text-anchor="middle" font-size="12" fill="var(--text-primary)">来源 1：正上方 dp[i-1][s]</text>
    <text x="210" y="192" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不选当前 num</text>
  </g>
  <g data-hotspot="hs-diag">
    <rect x="410" y="150" width="280" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="550" y="173" text-anchor="middle" font-size="12" fill="var(--text-primary)">来源 2：左上 dp[i-1][s-num]</text>
    <text x="550" y="192" text-anchor="middle" font-size="11" fill="var(--text-secondary)">选当前 num</text>
  </g>
  <g data-hotspot="hs-roll">
    <rect x="70" y="230" width="620" height="52" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="253" text-anchor="middle" font-size="13" fill="var(--text-primary)">两行只依赖上一行 → 可以压缩成一维</text>
    <text x="380" y="271" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[s] 的新值同时需要旧 dp[s] 与旧 dp[s-num]</text>
  </g>
  <g data-hotspot="hs-space">
    <rect x="70" y="300" width="620" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="380" y="319" text-anchor="middle" font-size="12" fill="var(--text-primary)">二维空间 O(n×target)，时间 O(n×target)</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="倒序原因">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">num = 2，target = 4：正序会重复使用同一个数</text>
  <g data-hotspot="hs-forward">
    <rect x="50" y="62" width="660" height="82" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="380" y="86" text-anchor="middle" font-size="13" fill="var(--text-primary)">正序 j=2→4：dp[2]=dp[0]=T，dp[4]=dp[2]=T</text>
    <text x="380" y="108" text-anchor="middle" font-size="11" fill="var(--text-secondary)">dp[4] 用的是本轮刚写的 dp[2]，相当于 2 用了两次</text>
    <text x="380" y="128" text-anchor="middle" font-size="11" fill="var(--text-secondary)">这变成完全背包：每个数可无限次使用</text>
  </g>
  <g data-hotspot="hs-backward">
    <rect x="50" y="154" width="660" height="82" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">倒序 j=4→2：dp[4]=dp[2]（旧值），dp[2]=dp[0]=T</text>
    <text x="380" y="200" text-anchor="middle" font-size="11" fill="var(--text-secondary)">计算 dp[4] 时 dp[2] 还没被本轮修改</text>
    <text x="380" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个数最多用一次，正是 0-1 背包</text>
  </g>
  <g data-hotspot="hs-why">
    <rect x="50" y="246" width="660" height="38" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="269" text-anchor="middle" font-size="12" fill="var(--text-primary)">本质：dp[j-num] 在倒序时仍是“上一行”，正序时已被覆盖成“本行”</text>
  </g>
  <g data-hotspot="hs-compare">
    <rect x="50" y="294" width="660" height="36" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="317" text-anchor="middle" font-size="12" fill="var(--text-primary)">判断口诀：依赖“本行新值”就正序，依赖“上一行旧值”就倒序</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0416",
  number: 416,
  title: "分割等和子集",
  difficulty: "中等",
  categoryId: "dp",
  order: 89,
  oneLiner: "总和为偶数时，问题等价于能否用元素凑出 sum/2，一维 0-1 背包倒序更新。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定只含正整数的数组 nums，判断能否把它分成两个子集，使两个子集的元素和相等。每个元素必须完整地属于其中一边，不能切开；子集不要求连续。因为两边和相等，所以每边的和一定等于总和的一半。</p><p>例如 nums=[1,5,11,5]，总和 22，目标和 11：可以选 11，也可以选 5+5+1，剩下元素的和同样为 11，返回 true。nums=[1,5,11,5,7] 总和 29 是奇数，直接 false；nums=[2,2,3,5] 总和 12、目标和 6，却没有任何子集和为 6，返回 false，这说明“总和为偶数”只是必要条件。</p>",
    examples: [
      {
        input: "nums = [1,5,11,5]",
        output: "true",
        explanation: "一边 11，另一边 5+5+1，和都是 11。",
      },
      {
        input: "nums = [1,2,3,5]",
        output: "false",
        explanation: "总和 11 为奇数，直接排除，不需要跑背包。",
      },
      {
        input: "nums = [2,2,3,5]",
        output: "false",
        explanation: "总和 12、目标和 6，但可达和只有 0、2、3、4、5、7、8、9、10、12，没有 6。",
      },
    ],
    constraints: [
      "1 <= nums.length <= 200：本题标准做法是 O(n×target)，本页为动画限制最多 10 个元素。",
      "1 <= nums[i] <= 100：全为正数，dp 才能只朝更大的和转移。",
      "总和可能为奇数：直接返回 false，是最便宜的剪枝。",
      "元素总和不超过 200：本页限制，保证 dp 行能在 760 宽的舞台里完整显示。",
      "每个元素只能用一次：内层必须倒序，否则会变成可重复使用的完全背包。",
    ],
    terms: [
      "目标和 target：总和的一半，只需凑出它。",
      "dp[s]：能否从已处理的元素中选出若干，使和为 s。",
      "0-1 背包：每个元素最多选一次。",
      "倒序：j 从 target 往 num 方向递减，避免本轮新值被再次使用。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：判断“能否分成两个等和子集”，等价于“能否选出一个子集和为总和一半”，是可行性背包。",
    "第 2 层 · 不变量（invariant）：处理完若干元素后，dp[s] 恰表示能否用这些元素凑出 s；每个元素只允许选一次。",
    "第 3 层 · 结构（structure）：一维布尔 dp + 内层倒序；总和为奇数先剪枝，dp[target] 为真即可提前返回。",
  ],

  analogyHtml:
    "<p>生活类比：你和朋友要平分一堆砝码，每人最终重量相同。你只需要给自己挑一组砝码，看看能不能正好凑出一半；只要你能凑出一半，剩下的自动也是另一半。每块砝码只能分给一个人，所以你从最大的目标重量往回试，避免同一块被重复使用。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有子集</div><div class=\"compare-body\"><ul><li>每个元素选或不选，共 2^n 种，逐一检查和是否为一半。</li><li>n=30 就超过十亿，完全不可行。</li><li>大量子集的和相同，却被重复判断。</li></ul><div class=\"compare-highlight\">冗余来源：相同的“和”状态被不同子集反复计算。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：一维 0-1 背包</div><div class=\"compare-body\"><ul><li>dp[s] 只记录和 s 是否可达，共 target+1 个状态。</li><li>时间 O(n×target)，空间 O(target)。</li><li>倒序保证每个数只用一次，可提前返回。</li></ul><div class=\"compare-highlight\">优化依据：只关心“和”，不关心是哪些元素组成的。</div></div></div>",

  insightHtml:
    "<p>状态定义：dp[s] 表示用当前已处理的元素能否凑出和 s，dp[0]=true。</p><p>转移（对元素 num 倒序 j=target..num）：if dp[j-num] then dp[j]=true。</p><p>为什么正确：任何凑出 j 的方案，若不选 num，则 dp[j] 原本就为真；若选 num，则其余元素必须凑出 j-num，而倒序保证 dp[j-num] 是“处理 num 之前”的旧值，不会把 num 用两次。两种来源覆盖全部方案，所以 dp 不重不漏。最终只需看 dp[target]。</p>",

  proofHtml:
    "<p>初始化：dp[0]=true（空集和为 0），其余 false。</p><p>保持：处理 num 前，dp 正确描述前 i-1 个元素。倒序遍历 j，dp[j-num] 尚未被本轮修改，因此它只代表前 i-1 个元素。置 dp[j]=true 当且仅当存在不含 num 或含 num 的合法方案，恰好是前 i 个元素的全部可能。</p><p>终止：所有元素处理完后，dp[target] 为真当且仅当存在和为 target 的子集，其余元素和也为 target，可以平分。总和为奇数时 target 不是整数，提前返回 false。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,5,11,5]，total=22，target=11，dp 长度 12，dp[0]=T。</li><li>num=1：j=11..1，只有 dp[0]=T → dp[1]=T。</li><li>num=5：j=11..5，dp[6]=dp[1]=T，dp[5]=dp[0]=T。</li><li>num=11：j=11 时 dp[0]=T → dp[11]=T，命中目标，提前返回 true。</li><li>对应子集 [11]，另一边 [1,5,5] 和为 11。</li><li>反例 [2,2,3,5]：target=6，最终可达和为 0,2,3,4,5,7,8,9,10,12，没有 6，返回 false。</li></ol>",

  complexity: {
    time: "O(n × target)",
    space: "O(target)",
    best: "O(1)：总和为奇数时只做一次取模。",
    worst: "O(n × target)：target 最大 100（本页总和 ≤200）。",
    amortized: "每个 (元素, 和) 对只检查一次。",
    reason: "外层 n 个元素，内层最多 target 次倒序检查；一维 dp 占 target+1 格，集合版本另需 O(总和) 的哈希空间。",
    prerequisites: ["0-1 背包", "布尔可达性", "倒序遍历"],
    signals: ["能否平分", "目标和 sum/2", "每个元素用一次", "一维倒序"],
  },

  figures: [
    {
      id: "fig-target-set",
      title: "目标和与可达集合",
      instruction: "切换“目标和 / 集合扩张”两个视角，点击热点查看奇偶剪枝与快照的原因。",
      caption: "只需凑出一半；集合扩张时必须遍历旧快照。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-target",
          label: "目标和：sum/2",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-odd",
              title: "奇数剪枝",
              detail: "两个相等整数子集的和一定是偶数，所以总和为奇数时直接 false；例如 [1] 总和 1，连目标都不是整数，根本不用建 dp 表。",
            },
            {
              id: "hs-even",
              title: "偶数总和",
              detail: "22 为偶数，target=11；只需选出一边和为 11，另一边由剩余元素组成，和自动也是 11，因此不必搜索两组子集。这也是把二维搜索降成一维背包的关键等价转换。",
            },
            {
              id: "hs-subset",
              title: "两种选法",
              detail: "11 单独一组，或 5+5+1 一组，都能达到目标和；答案只关心存在性，所以找到任意一种就能返回 true，选法不唯一也说明布尔 dp 足够。",
            },
            {
              id: "hs-dp-row",
              title: "dp 行",
              detail: "dp 长度为 target+1=12，dp[0]=true；每个 dp[s] 是布尔值，表示当前元素集合能否凑出和 s，最终读 dp[11]。它不记录用了哪些元素，所以能用一行数组覆盖所有元素。",
            },
            {
              id: "hs-answer",
              title: "答案",
              detail: "dp[11] 为 true 即可平分；若遍历完仍为 false，说明不存在和为 11 的子集，两个子集的和不可能相等，直接返回 false 即可，不需要再检查组数。",
            },
          ],
          beforeAfter: {
            beforeLabel: "二维表：dp[i][s]",
            afterLabel: "一维滚动：dp[s] 倒序",
            sliderLabel: "拖动滑杆对比二维与一维",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"二维\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">二维：每行只看上一行</text><rect x=\"80\" y=\"96\" width=\"600\" height=\"48\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"380\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i-1 行：dp[i-1][s] 与 dp[i-1][s-num]</text><rect x=\"80\" y=\"170\" width=\"600\" height=\"48\" rx=\"8\" fill=\"var(--algo-active-bg)\" stroke=\"var(--algo-active-border)\"/><text x=\"380\" y=\"199\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">i 行：由上一行两个格子推出</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">空间 O(n×target)，但历史行全部保留</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"一维\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"52\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">一维：同一行从右往左覆盖</text><rect x=\"80\" y=\"96\" width=\"600\" height=\"48\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"380\" y=\"125\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">j 大：dp[j] 读旧 dp[j-num]</text><rect x=\"80\" y=\"170\" width=\"600\" height=\"48\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"380\" y=\"199\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-primary)\">j 小：尚未被本轮覆盖，仍是旧值</text><text x=\"380\" y=\"270\" text-anchor=\"middle\" font-size=\"11\" fill=\"var(--text-muted)\">空间 O(target)，时间不变</text></svg>",
          },
        },
        {
          id: "mode-set",
          label: "集合：可达和",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-s0",
              title: "初始 {0}",
              detail: "不选任何元素时和为 0，所以集合从 {0} 开始；它对应 dp[0]=true，是所有可达和的种子，也是唯一不需要元素就能达到的状态。",
            },
            {
              id: "hs-add1",
              title: "加 1",
              detail: "旧集合 {0} 平移得到 {1}，合并后 {0,1}；每个旧和恰好产生一个新和，这就是“选或不选”的分支。若 1 重复出现，第二次扩展得到的 1、2 中 1 已存在，集合会自动去重。",
            },
            {
              id: "hs-add5",
              title: "加 5",
              detail: "旧集合 {0,1} 平移得到 {5,6}，合并为 {0,1,5,6}；注意 5 和 6 都来自旧值，而不是刚加入的 5 再加 5。先加 5 再加 1 也会得到同一集合，只是中间状态不同。",
            },
            {
              id: "hs-add11",
              title: "加 11",
              detail: "0+11=11 命中目标，可以提前结束；集合里已有 11，说明存在和为 11 的子集。提前结束不影响正确性，因为只要存在一个就足够，集合大小最多为总和加一。",
            },
            {
              id: "hs-snapshot",
              title: "快照",
              detail: "遍历集合时若边加边遍历，新的 11 会继续被加 11 得到 22，相当于 11 用了两次；先复制快照再扩展才能保证每个数只用一次。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-2d-1d",
      title: "二维背包与倒序原因",
      instruction: "切换“二维依赖 / 正序与倒序”两个视角，点击热点看 dp[i][s] 的两个来源与重复使用问题。",
      caption: "一维压缩的关键：内层倒序，让 j-num 保持旧值。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-2d",
          label: "二维：两个来源",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-cell",
              title: "dp[i][s]",
              detail: "二维定义：dp[i][s] 表示前 i 个元素能否凑出 s；它等于“不选 num”与“选 num”两种情况的或。i 和 s 两个维度共同确定唯一状态。",
            },
            {
              id: "hs-up",
              title: "正上方来源",
              detail: "dp[i-1][s] 对应不选当前 num，直接继承上一行；如果上一行已经可达，这一行也一定可达。在代码里它对应倒序时 dp[j] 自身的旧值，也就是还没被本轮覆盖的格子。",
            },
            {
              id: "hs-diag",
              title: "左上来源",
              detail: "dp[i-1][s-num] 对应选当前 num：先在上一个元素集合里凑出 s-num，再加上 num；两个来源缺一不可。在代码里它对应 dp[j-num]，倒序保证它仍是上一行的值，不会被本轮污染。",
            },
            {
              id: "hs-roll",
              title: "压缩为一维",
              detail: "第 i 行只依赖第 i-1 行，所以可以只保留一行；但 dp[s] 的新值需要旧 dp[s] 与旧 dp[s-num]，覆盖顺序必须保证后者还没被改写。",
            },
            {
              id: "hs-space",
              title: "复杂度",
              detail: "二维需要 O(n×target) 空间，一维只要 O(target)；时间都是 O(n×target)，压缩不会改变渐进时间。二维适合理解，一维适合提交，面试可以先说二维再优化。",
            },
          ],
        },
        {
          id: "mode-order",
          label: "正序 vs 倒序",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-forward",
              title: "正序（错误）",
              detail: "num=2、target=4：j=2 写入 dp[2]=T，j=4 又读 dp[2] 得到 T，相当于 2 被用了两次；这是完全背包的语义，不是 0-1。如果 target 更大，这种错误会让答案偏向 true，例如把 [2] 错判成能凑出 4。",
            },
            {
              id: "hs-backward",
              title: "倒序（正确）",
              detail: "j=4 先算，此时 dp[2] 还是本轮之前的值；再算 j=2。每个 num 最多被使用一次，符合题意。倒序是 0-1 背包在一维数组上的必要顺序，不是优化技巧。",
            },
            {
              id: "hs-why",
              title: "覆盖顺序的本质",
              detail: "一维数组同时扮演旧行和新行：倒序保护了尚未覆盖的左侧格子，正序则让左侧新值污染右侧。理解这一点就不需要死记方向。",
            },
            {
              id: "hs-compare",
              title: "判断口诀",
              detail: "依赖“本行新值”就正序，依赖“上一行旧值”就倒序；0-1 背包属于后者，所以内层必须从 target 递减到 num。完全背包、多重背包等变式都可以用这条口诀判断方向。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-01",
      title: "主解法：一维 0-1 背包倒序",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示分割等和子集的主解法：先求总和，奇数直接返回；否则 target=sum/2，dp[0]=true，对每个 num 从 target 倒序到 num，若 dp[j-num] 为真则置 dp[j]。每帧显示 dp 行、j 指针、num 与 target，最后返回 dp[target]。对照场景用哈希集合展示同一批可达和。",
      presets: [
        { label: "常规：[1,5,11,5]", value: "1,5,11,5", explanation: "target=11，处理 11 时命中，提前返回 true。" },
        { label: "边界：单元素 [1]", value: "1", explanation: "总和 1 为奇数，只走剪枝分支，返回 false。" },
        { label: "反直觉：[2,2,3,5]", value: "2,2,3,5", explanation: "总和 12 为偶数，但凑不出 6，最终 false。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的正整数，也支持 [..] 或数组，例如：1,5,11,5",
        placeholder: "例如：1,5,11,5",
        example: "1,5,11,5",
        limits: "1~10 个正整数，每个 1~100，总和 ≤200；空数组、非正整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0416Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "总和决定目标。",
          3: "奇数直接排除。",
          4: "返回 false。",
          5: "每边目标和。",
          6: "dp 长度 target+1。",
          7: "和为 0 永远可达。",
          8: "逐个元素处理。",
          9: "倒序保证只用一次。",
          10: "来源可达才更新。",
          11: "标记当前和可达。",
          12: "命中目标。",
          13: "提前返回 true。",
          14: "最终返回 dp[target]。",
        },
        js: {
          2: "求和。",
          3: "奇数剪枝。",
          4: "目标和。",
          5: "初始化 dp。",
          6: "基例。",
          7: "元素循环。",
          8: "内层倒序。",
          9: "来源可达则置真。",
          11: "命中可提前返回。",
          13: "返回结果。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：处理完 k 个元素后，dp[s] 为真当且仅当能用这 k 个元素中的一部分凑出 s。",
      quizPromptCount: 1,
      ariaLabel: "分割等和子集动画舞台：dp 可达行、j 指针、当前 num、来源下标与目标和。",
    },
    {
      id: "scene-contrast-set",
      title: "对照：可达和哈希集合",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "不再用定长 dp，而是维护可达和的集合：每遇到 num，对集合快照中的每个 x 加入 x+num。哈希面板逐帧显示集合元素、当前 num、新加入的和与目标是否命中。它与 trace 的 dp 行完全对应，但按“和是否存在”组织，更容易看清快照与去重。",
      presets: [
        { label: "常规：[1,5,11,5]", value: "1,5,11,5", explanation: "加入 11 时目标命中，集合中有 11。" },
        { label: "边界：单元素 [1]", value: "1", explanation: "集合 {0} → {0,1}，目标 0 不是整数一半，答案 false。" },
        { label: "反直觉：[2,2,3,5]", value: "2,2,3,5", explanation: "集合扩张到多个和，但始终没有 6。" },
      ],
      inputHint: {
        hint: "与主场景相同的正整数数组格式。",
        placeholder: "例如：2,2,3,5",
        example: "2,2,3,5",
        limits: "1~10 个正整数，每个 1~100，总和 ≤200；非法、空、超长输入返回 ok:false，不抛异常。",
      },
      parseInput: parseLc0416Input,
      code: { py: PY_CONTRAST, js: JS_CONTRAST },
      lineNotes: {
        py: {
          2: "集合从 0 开始。",
          3: "逐个元素。",
          4: "遍历旧快照。",
          5: "加入平移后的和。",
          6: "返回全部可达和。",
        },
        js: {
          2: "Set 初始化。",
          3: "元素循环。",
          4: "展开快照。",
          5: "加入新和。",
          8: "返回集合。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：seen 恰好等于处理完当前元素后的所有可达和，且每个元素最多扩展一次。",
      quizPromptCount: 1,
      ariaLabel: "可达和哈希舞台：和桶、当前元素、新增和、目标与计数面板。",
    },
  ],

  pitfalls: [
    {
      title: "内层正序",
      badHtml: "<p>错误做法：j 从 num 到 target 正序更新。</p>",
      goodHtml: "<p>正确做法：j 从 target 倒序到 num。</p>",
      badCode: "for (let j = num; j <= target; j += 1) if (dp[j - num]) dp[j] = true;",
      goodCode: "for (let j = target; j >= num; j -= 1) if (dp[j - num]) dp[j] = true;",
      why: "正序时 dp[j-num] 可能是本轮刚写入的值，同一个 num 会被重复使用，答案会偏向 true；倒序才保证 0-1 语义。",
    },
    {
      title: "忘记奇数剪枝",
      badHtml: "<p>错误做法：总为奇数也继续跑背包。</p>",
      goodHtml: "<p>正确做法：总和为奇数立即返回 false。</p>",
      badCode: "const target = Math.floor(total / 2); // 奇数时向下取整",
      goodCode: "if (total % 2 === 1) return false;\nconst target = total / 2;",
      why: "奇数总和不可能分成两个相等的整数和；向下取整会让目标和少 1，最终判断失真。",
    },
    {
      title: "把子集当成连续子数组",
      badHtml: "<p>错误做法：用滑动窗口找连续段和为一半。</p>",
      goodHtml: "<p>正确做法：子集不连续，用背包枚举选或不选。</p>",
      badCode: "// 用双指针寻找连续区间和为 total/2",
      goodCode: "dp[j] = dp[j] || dp[j - num];",
      why: "题目允许任意挑选元素，不要求连续；[1,5,11,5] 选 11 或 5+5+1 都不是连续段，滑动窗口会漏解。",
    },
  ],

  interview: [
    {
      question: "为什么一维背包必须倒序，而完全背包可以正序？",
      answer: "一维 dp 的每个 j 同时承担“旧行”和“新行”的角色。倒序时 j-num 还没被本轮覆盖，读到的是上一行（每个数一次）；正序时 j-num 已是本轮新值，同一个数被重复使用（完全背包）。",
      followUp: "如果题目改成元素可以重复使用，代码怎么改？",
    },
    {
      question: "如果要求输出具体分成哪两组，怎么做？",
      answer: "记录来源 choice[j]（是哪个 num 让 dp[j] 变真），凑到 target 后从 target 往回跳，标记被选中的元素，剩下的就是另一组。也可以保存每一轮的布尔路径。",
      followUp: "多组答案时如何输出字典序最小的一组？",
    },
    {
      question: "还有什么剪枝可以加速？",
      answer: "若最大元素大于 target，直接 false；排序后从大到小处理通常更快命中；若总和为奇数先返回；若某个元素恰等于 target 也可立即 true。位运算 bitset 版本还能把内层整体并行化。",
      followUp: "bitset 版本的时间复杂度如何表达？",
    },
  ],

  quiz: [
    {
      question: "这道题最核心的等价转换是？",
      options: ["找最大元素", "能否凑出总和的一半", "排序后取中位数", "求最长连续子数组"],
      answerIndex: 1,
      explanation: "两个子集和相等，则每边都是总和的一半，只需判断一边能否凑出。",
    },
    {
      question: "内层循环为什么倒序？",
      options: ["为了更快", "保证每个元素只用一次", "因为 dp 必须降序", "避免数组越界"],
      answerIndex: 1,
      explanation: "倒序让 j-num 保持本轮之前的旧值，避免同一个 num 被重复使用。",
    },
    {
      question: "nums=[2,2,3,5] 的结果是？",
      options: ["true", "false", "取决于顺序", "0"],
      answerIndex: 1,
      explanation: "总和 12、目标 6，但没有任何子集和为 6，所以 false。",
    },
    {
      question: "一维 dp 的空间复杂度是？",
      options: ["O(1)", "O(target)", "O(n×target)", "O(2^n)"],
      answerIndex: 1,
      explanation: "只需要长度 target+1 的布尔数组，滚动覆盖。",
    },
  ],

  relatedProblems: [
    { id: "lc0139", reason: "单词拆分也是布尔可达性 DP，可对照“按前缀推进”和“按元素扩展集合”的两种写法。" },
    { id: "lc0300", reason: "LIS 同样有选/不选的选择结构，但目标是最大化长度，可对比背包的状态定义。" },
  ],
  relatedTopicIds: ["16-dp"],
};

export default PROBLEM_DATA;
