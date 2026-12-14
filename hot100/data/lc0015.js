/* ==========================================================================
   lc0015.js — LeetCode Hot 100 内容模块（三数之和）
   - 默认导出 PROBLEM_DATA，纯数据 + 纯函数，无 DOM / async / 定时器
   - 逐帧 StepFrame 预计算，generateSteps 同步且带 MAX_STEPS 保护
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0015Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入逗号分隔的整数，例如：-1,0,1,2,-1,-4" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：最多 20 个整数，每个整数不超过 6 位。" };
    }
    const tokens = s.split(/[,，\s]+/).filter((t) => t !== "");
    if (tokens.length < 3) {
      return { ok: false, error: "三数之和至少需要 3 个整数。" };
    }
    if (tokens.length > 20) {
      return { ok: false, error: "最多 20 个整数，便于动画演示。" };
    }
    const nums = [];
    for (const t of tokens) {
      if (!/^-?\d+$/.test(t)) {
        return { ok: false, error: `“${t}” 不是整数，请只输入数字与逗号。` };
      }
      const v = Number(t);
      if (!Number.isSafeInteger(v) || Math.abs(v) > 100000) {
        return { ok: false, error: "每个整数需在 -100000 到 100000 之间。" };
      }
      nums.push(v);
    }
    return { ok: true, data: { nums } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请用逗号分隔整数。" };
  }
}

/* ------------------------------ 双语代码 ------------------------------ */

const PY_TRACE = [
  "def three_sum(nums):",
  "    nums = sorted(nums)",
  "    res = []",
  "    n = len(nums)",
  "    for i in range(n - 2):",
  "        if nums[i] > 0:",
  "            break",
  "        if i > 0 and nums[i] == nums[i - 1]:",
  "            continue",
  "        L, R = i + 1, n - 1",
  "        while L < R:",
  "            total = nums[i] + nums[L] + nums[R]",
  "            if total == 0:",
  "                res.append([nums[i], nums[L], nums[R]])",
  "                while L < R and nums[L] == nums[L + 1]:",
  "                    L += 1",
  "                while L < R and nums[R] == nums[R - 1]:",
  "                    R -= 1",
  "                L, R = L + 1, R - 1",
  "            elif total < 0:",
  "                L += 1",
  "            else:",
  "                R -= 1",
  "    return res",
].join("\n");

const JS_TRACE = [
  "function threeSum(nums) {",
  "  const arr = [...nums].sort((a, b) => a - b);",
  "  const res = [];",
  "  const n = arr.length;",
  "  for (let i = 0; i < n - 2; i += 1) {",
  "    if (arr[i] > 0) break;",
  "    if (i > 0 && arr[i] === arr[i - 1]) continue;",
  "    let L = i + 1;",
  "    let R = n - 1;",
  "    while (L < R) {",
  "      const total = arr[i] + arr[L] + arr[R];",
  "      if (total === 0) {",
  "        res.push([arr[i], arr[L], arr[R]]);",
  "        while (L < R && arr[L] === arr[L + 1]) L += 1;",
  "        while (L < R && arr[R] === arr[R - 1]) R -= 1;",
  "        L += 1;",
  "        R -= 1;",
  "      } else if (total < 0) {",
  "        L += 1;",
  "      } else {",
  "        R -= 1;",
  "      }",
  "    }",
  "  }",
  "  return res;",
  "}",
].join("\n");

const PY_BRUTE = [
  "def three_sum_brute(nums):",
  "    found = set()",
  "    n = len(nums)",
  "    for i in range(n):",
  "        for j in range(i + 1, n):",
  "            for k in range(j + 1, n):",
  "                if nums[i] + nums[j] + nums[k] == 0:",
  "                    triple = tuple(sorted([nums[i], nums[j], nums[k]]))",
  "                    found.add(triple)",
  "    return [list(t) for t in found]",
].join("\n");

const JS_BRUTE = [
  "function threeSumBrute(nums) {",
  "  const found = new Set();",
  "  const n = nums.length;",
  "  for (let i = 0; i < n; i += 1) {",
  "    for (let j = i + 1; j < n; j += 1) {",
  "      for (let k = j + 1; k < n; k += 1) {",
  "        if (nums[i] + nums[j] + nums[k] === 0) {",
  "          const triple = [nums[i], nums[j], nums[k]].sort((a, b) => a - b).join(',');",
  "          found.add(triple);",
  "        }",
  "      }",
  "    }",
  "  }",
  "  return [...found];",
  "}",
].join("\n");

/** 按标记文本找到 1-based 行号，避免手数行号出错。 */
function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = PY_TRACE.split("\n");
const JS_T = JS_TRACE.split("\n");
const PY_B = PY_BRUTE.split("\n");
const JS_B = JS_BRUTE.split("\n");

/* ------------------------------ 视觉载荷 ------------------------------ */

function arrayVisual(nums, i, L, R, doneIdx) {
  const done = doneIdx instanceof Set ? doneIdx : new Set();
  const items = nums.map((v, idx) => {
    let state = "idle";
    if (done.has(idx)) state = "done";
    else if (idx === i) state = "active";
    else if (idx === L || idx === R) state = "swap";
    return { value: v, state, label: String(idx) };
  });
  const pointers = [];
  if (i !== null && i >= 0) pointers.push({ index: i, name: "i", color: "a" });
  if (L !== null && L >= 0) pointers.push({ index: L, name: "L", color: "b" });
  if (R !== null && R >= 0) pointers.push({ index: R, name: "R", color: "c" });
  return {
    type: "array",
    items,
    pointers,
    windowRange: L !== null && R !== null && L <= R ? { start: L, end: R, label: "夹逼区间" } : null,
  };
}

function intervalVisual(n, i, j, k) {
  return {
    type: "interval-timeline",
    lanes: [
      {
        title: `固定 i=${i}、j=${j}，k 在 ${j + 1}~${n - 1} 扫描`,
        intervals: [
          { start: i, end: i, label: `i=${i}`, state: "done" },
          { start: j, end: j, label: `j=${j}`, state: "done" },
          { start: j + 1, end: n - 1, label: `k 候选区`, state: "active" },
        ],
      },
    ],
    sweepLine: k,
    pointers: [
      { pos: i, color: "a", label: "i" },
      { pos: j, color: "b", label: "j" },
      { pos: k, color: "c", label: "k" },
    ],
    axisLabel: `下标轴 0 ~ ${n - 1}`,
  };
}

/* ------------------------------ trace 场景 ------------------------------ */

function traceSteps(data) {
  const nums = data.nums.slice().sort((a, b) => a - b);
  const steps = [];
  const res = [];
  const done = new Set();
  let checks = 0;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "读入原数组：尚未排序",
    description: `原数组为 [${data.nums.join(", ")}]，共 ${nums.length} 个数；此时相同值可能分散在两端，双指针无法判断该丢哪一端。`,
    codeLines: { py: [lineOf(PY_T, "def three_sum")], js: [lineOf(JS_T, "function threeSum")] },
    variables: [
      { name: "nums", value: `[${data.nums.join(",")}]`, changed: true },
      { name: "res", value: "[]", changed: false },
    ],
    visual: arrayVisual(data.nums, -1, -1, -1, done),
  });

  push({
    title: "初始化：排序完成",
    description: `排序后变成 [${nums.join(", ")}]，共 ${nums.length} 个数；排序让相同值相邻，双指针与去重才能成立。`,
    codeLines: { py: [lineOf(PY_T, "nums = sorted")], js: [lineOf(JS_T, "const arr = [...nums]")] },
    variables: [
      { name: "sorted", value: `[${nums.join(",")}]`, changed: true },
      { name: "res", value: "[]", changed: false },
    ],
    visual: arrayVisual(nums, -1, -1, -1, done),
  });

  for (let i = 0; i < nums.length - 2; i += 1) {
    if (nums[i] > 0) {
      push({
        title: `i=${i} 时 nums[i]=${nums[i]} > 0，提前结束`,
        description: `排序后 nums[${i}]=${nums[i]} 已经大于 0，后面两个数只会更大，三数之和不可能为 0，因此直接 break。`,
        codeLines: { py: [lineOf(PY_T, "if nums[i] > 0")], js: [lineOf(JS_T, "if (arr[i] > 0)")] },
        variables: [{ name: "i", value: String(i), changed: true }],
        visual: arrayVisual(nums, i, -1, -1, done),
      });
      break;
    }
    if (i > 0 && nums[i] === nums[i - 1]) {
      push({
        title: `i=${i} 跳过重复：nums[${i}]=${nums[i]} 与 nums[${i - 1}] 相同`,
        description: `i=${i} 与 i=${i - 1} 的值都是 ${nums[i]}，若再次固定同一个数会得到完全相同的三元组，所以 continue 跳过。`,
        codeLines: { py: [lineOf(PY_T, "if i > 0 and nums[i]")], js: [lineOf(JS_T, "if (i > 0 && arr[i] === arr[i - 1])")] },
        variables: [{ name: "i", value: String(i), changed: true }],
        visual: arrayVisual(nums, i, -1, -1, done),
      });
      continue;
    }

    let L = i + 1;
    let R = nums.length - 1;
    push({
      title: `固定 i=${i}（值 ${nums[i]}），L=${L}，R=${R}`,
      description: `固定 nums[${i}]=${nums[i]} 后，需要在区间 [${L}, ${R}] 里找两数之和等于 ${-nums[i]}，即 nums[L]+nums[R]=${-nums[i]}。`,
      codeLines: { py: [lineOf(PY_T, "L, R = i + 1")], js: [lineOf(JS_T, "let L = i + 1")] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "L", value: String(L), changed: true },
        { name: "R", value: String(R), changed: true },
        { name: "目标对和", value: String(-nums[i]), changed: true },
      ],
      visual: arrayVisual(nums, i, L, R, done),
    });

    while (L < R) {
      const total = nums[i] + nums[L] + nums[R];
      checks += 1;
      const frame = {
        title: `第 ${checks} 次求和：${nums[i]} + ${nums[L]} + ${nums[R]} = ${total}`,
        description: `i=${i}、L=${L}、R=${R}，三数之和为 ${nums[i]}+${nums[L]}+${nums[R]}=${total}，与目标 0 比较。`,
        codeLines: { py: [lineOf(PY_T, "total = nums[i]")], js: [lineOf(JS_T, "const total")] },
        variables: [
          { name: "i", value: String(i), changed: false },
          { name: "L", value: String(L), changed: false },
          { name: "R", value: String(R), changed: false },
          { name: "total", value: String(total), changed: true },
        ],
        visual: arrayVisual(nums, i, L, R, done),
      };
      if (!quizDone) {
        frame.quizPrompt = {
          question: `当前 total=${total}，i=${i} 固定，下一步应该怎样收缩？`,
          options: [
            total < 0 ? "L 右移，让和变大" : total > 0 ? "R 左移，让和变小" : "记录三元组并跳过重复",
            "把 i 加 1，重新开始",
            "直接结束整个算法",
          ],
          answerIndex: 0,
          explanation: `排序后 nums[L] 是区间最小值、nums[R] 是最大值：total<0 只能增大 L，total>0 只能减小 R，total=0 就记录答案再去重。`,
        };
        quizDone = true;
      }
      push(frame);

      if (total === 0) {
        res.push([nums[i], nums[L], nums[R]]);
        done.add(i);
        done.add(L);
        done.add(R);
        push({
          title: `命中第 ${res.length} 个三元组：[${nums[i]}, ${nums[L]}, ${nums[R]}]`,
          description: `nums[${i}]+nums[${L}]+nums[${R}]=${nums[i]}+${nums[L]}+${nums[R]}=0，把它加入 res，当前 res 共 ${res.length} 个答案。`,
          codeLines: { py: [lineOf(PY_T, "res.append")], js: [lineOf(JS_T, "res.push")] },
          variables: [
            { name: "res", value: JSON.stringify(res), changed: true },
            { name: "L", value: String(L), changed: false },
            { name: "R", value: String(R), changed: false },
          ],
          visual: arrayVisual(nums, i, L, R, done),
        });
        while (L < R && nums[L] === nums[L + 1]) {
          L += 1;
          push({
            title: `跳过重复的左值：L 移到 ${L}`,
            description: `nums[${L}]=${nums[L]} 与右邻相同，若保留会再次得到 [${nums[i]}, ${nums[L]}, ${nums[R]}] 这类重复答案，所以 L 右移到 ${L}。`,
            codeLines: { py: [lineOf(PY_T, "while L < R and nums[L]")], js: [lineOf(JS_T, "arr[L] === arr[L + 1]")] },
            variables: [{ name: "L", value: String(L), changed: true }],
            visual: arrayVisual(nums, i, L, R, done),
          });
        }
        while (L < R && nums[R] === nums[R - 1]) {
          R -= 1;
          push({
            title: `跳过重复的右值：R 移到 ${R}`,
            description: `nums[${R}]=${nums[R]} 与左邻相同，继续保留只会重复同一个三元组，所以 R 左移到 ${R}。`,
            codeLines: { py: [lineOf(PY_T, "while L < R and nums[R]")], js: [lineOf(JS_T, "arr[R] === arr[R - 1]")] },
            variables: [{ name: "R", value: String(R), changed: true }],
            visual: arrayVisual(nums, i, L, R, done),
          });
        }
        L += 1;
        R -= 1;
        push({
          title: `命中后同时收缩：L=${L}，R=${R}`,
          description: `去重完成后 L 变 ${L}、R 变 ${R}，因为当前这对 (${nums[L - 1]}, ${nums[R + 1]}) 的所有组合已经找完，继续夹逼。`,
          codeLines: { py: [lineOf(PY_T, "L, R = L + 1")], js: [lineOf(JS_T, "L += 1")] },
          variables: [
            { name: "L", value: String(L), changed: true },
            { name: "R", value: String(R), changed: true },
          ],
          visual: arrayVisual(nums, i, L, R, done),
        });
      } else if (total < 0) {
        L += 1;
        push({
          title: `total=${total} < 0，L 右移到 ${L}`,
          description: `和偏小 ${total}（小于 0），nums[L]=${nums[L - 1]} 与任何更小的 R 组合都只会更小，所以 L 右移到 ${L} 换更大的数。`,
          codeLines: { py: [lineOf(PY_T, "elif total < 0")], js: [lineOf(JS_T, "} else if (total < 0)")] },
          variables: [{ name: "L", value: String(L), changed: true }],
          visual: arrayVisual(nums, i, L, R, done),
        });
      } else {
        R -= 1;
        push({
          title: `total=${total} > 0，R 左移到 ${R}`,
          description: `和偏大 ${total}（大于 0），nums[R]=${nums[R + 1]} 与任何更大的 L 组合都只会更大，所以 R 左移到 ${R} 换更小的数。`,
          codeLines: { py: [lineOf(PY_T, "else:")], js: [lineOf(JS_T, "} else {")] },
          variables: [{ name: "R", value: String(R), changed: true }],
          visual: arrayVisual(nums, i, L, R, done),
        });
      }
    }

    push({
      title: `i=${i} 的区间已清空：L=${L}，R=${R}`,
      description: `L=${L} 与 R=${R} 相遇，区间内不再有候选 pair，i=${i}（值 ${nums[i]}）这一轮结束，外层继续下一个 i。`,
      codeLines: { py: [lineOf(PY_T, "while L < R:")], js: [lineOf(JS_T, "while (L < R)")] },
      variables: [
        { name: "i", value: String(i), changed: false },
        { name: "L", value: String(L), changed: true },
        { name: "R", value: String(R), changed: true },
      ],
      visual: arrayVisual(nums, i, L, R, done),
    });
  }

  push({
    title: "结束：返回全部不重复三元组",
    description: `共做 ${checks} 次求和，res 最终为 ${JSON.stringify(res)}，共 ${res.length} 个不重复三元组；去重由 i、L、R 三处跳过完成。`,
    codeLines: { py: [lineOf(PY_T, "return res")], js: [lineOf(JS_T, "return res;")] },
    variables: [
      { name: "checks", value: String(checks), changed: true },
      { name: "res", value: JSON.stringify(res), changed: true },
    ],
    visual: arrayVisual(nums, -1, -1, -1, done),
  });

  return steps;
}

/* ------------------------------ contrast 场景 ------------------------------ */

function contrastSteps(data) {
  const nums = data.nums;
  const n = nums.length;
  const steps = [];
  const found = [];
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "暴力三循环：从 i<j<k 开始枚举",
    description: `数组 [${nums.join(", ")}] 共 ${n} 个数，三重循环会产生 C(${n},3)=${(n * (n - 1) * (n - 2)) / 6} 个三元组，每个都要计算一次和。`,
    codeLines: { py: [lineOf(PY_B, "found = set()")], js: [lineOf(JS_B, "const found = new Set()")] },
    variables: [{ name: "三元组总数", value: String((n * (n - 1) * (n - 2)) / 6), changed: true }],
    visual: intervalVisual(n, 0, 0, 1),
  });

  let checks = 0;
  let truncated = false;
  for (let i = 0; i < n - 2 && !truncated; i += 1) {
    for (let j = i + 1; j < n - 1 && !truncated; j += 1) {
      for (let k = j + 1; k < n; k += 1) {
        if (checks >= 60) {
          truncated = true;
          break;
        }
        checks += 1;
        const sum = nums[i] + nums[j] + nums[k];
        const frame = {
          title: `第 ${checks} 个三元组：(${nums[i]}, ${nums[j]}, ${nums[k]})，和 ${sum}`,
          description: `检查 i=${i}、j=${j}、k=${k}，${nums[i]}+${nums[j]}+${nums[k]}=${sum}，${sum === 0 ? "等于 0，记录进集合去重" : "不等于 0，继续下一个 k"}。`,
          codeLines: { py: [lineOf(PY_B, "if nums[i] + nums[j] + nums[k]")], js: [lineOf(JS_B, "if (nums[i] + nums[j] + nums[k]")] },
          variables: [
            { name: "i / j / k", value: `${i} / ${j} / ${k}`, changed: true },
            { name: "sum", value: String(sum), changed: true },
            { name: "已记录", value: String(found.length), changed: false },
          ],
          visual: intervalVisual(n, i, j, k),
        };
        if (!quizDone) {
          frame.quizPrompt = {
            question: `暴力枚举到第 ${checks} 个三元组，和是 ${sum}，接下来做什么？`,
            options: ["继续枚举下一个 k", "结束整个算法", "交换 i 和 k"],
            answerIndex: 0,
            explanation: "三重循环要完整枚举所有 i<j<k 才能保证不遗漏，只有和等于 0 时才先记录下来，然后继续。",
          };
          quizDone = true;
        }
        push(frame);
        if (sum === 0) {
          found.push([nums[i], nums[j], nums[k]]);
          push({
            title: `记录三元组 (${nums[i]}, ${nums[j]}, ${nums[k]})`,
            description: `第 ${checks} 个三元组的和为 0，加入集合后去重结果为 ${JSON.stringify(found)}，集合里现在有 ${found.length} 个不同答案。`,
            codeLines: { py: [lineOf(PY_B, "found.add")], js: [lineOf(JS_B, "found.add")] },
            variables: [{ name: "found", value: JSON.stringify(found), changed: true }],
            visual: intervalVisual(n, i, j, k),
          });
        }
      }
    }
  }

  push({
    title: "暴力结束：检查量与双指针对比",
    description: `暴力共检查 ${checks} 个三元组${truncated ? `（演示截断，实际共 ${(n * (n - 1) * (n - 2)) / 6} 个）` : ""}，得到 ${found.length} 个答案；双指针版本对每个 i 只扫一遍区间，常规预设只做十几次求和。`,
    codeLines: { py: [lineOf(PY_B, "return [list(t)")], js: [lineOf(JS_B, "return [...found]")] },
    variables: [
      { name: "检查数", value: String(checks), changed: true },
      { name: "答案数", value: String(found.length), changed: false },
    ],
    visual: intervalVisual(n, n - 3 >= 0 ? n - 3 : 0, n - 2 >= 0 ? n - 2 : 0, n - 1),
  });

  return steps;
}

/* ------------------------------ 交互图解 ------------------------------ */

const FIG1_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="排序后固定 i 并用 L R 夹逼">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">排序后 [-4, -1, -1, 0, 1, 2]：固定 i=1，L=2，R=5</text>
  <g data-hotspot="hs-i">
    <rect x="60" y="96" width="88" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="104" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">-4</text>
    <text x="104" y="88" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">i=0</text>
  </g>
  <g data-hotspot="hs-l">
    <rect x="160" y="96" width="88" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="204" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">-1</text>
    <text x="204" y="88" text-anchor="middle" font-size="12" fill="var(--algo-ptr-b)">L=2</text>
  </g>
  <rect x="260" y="96" width="88" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="304" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">-1</text>
  <text x="304" y="164" text-anchor="middle" font-size="11" fill="var(--text-muted)">下标 2</text>
  <rect x="360" y="96" width="88" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="404" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text>
  <text x="404" y="164" text-anchor="middle" font-size="11" fill="var(--text-muted)">下标 3</text>
  <rect x="460" y="96" width="88" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="504" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text>
  <text x="504" y="164" text-anchor="middle" font-size="11" fill="var(--text-muted)">下标 4</text>
  <g data-hotspot="hs-r">
    <rect x="560" y="96" width="88" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="604" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text>
    <text x="604" y="88" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">R=5</text>
  </g>
  <g data-hotspot="hs-sum">
    <rect x="60" y="196" width="640" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="226" text-anchor="middle" font-size="14" fill="var(--text-primary)">当前和 = -1 + (-1) + 2 = 0：命中！记录后 L、R 同时收缩</text>
  </g>
  <g data-hotspot="hs-dedupe">
    <rect x="60" y="262" width="640" height="58" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="380" y="286" text-anchor="middle" font-size="13" fill="var(--text-primary)">去重区：L 跳过相邻的 -1，R 跳过相邻的 2</text>
    <text x="380" y="306" text-anchor="middle" font-size="11" fill="var(--text-secondary)">跳过后面试 (0, 1)：0 + 1 = 1 = -nums[1]，再得 [-1, 0, 1]</text>
  </g>
</svg>`;

const FIG1_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="三数之和的三种决策分支">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <rect x="40" y="40" width="680" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">total = nums[i] + nums[L] + nums[R]（排序后 nums[L] 最小，nums[R] 最大）</text>
  <g data-hotspot="hs-branch-neg">
    <rect x="40" y="112" width="200" height="90" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="144" text-anchor="middle" font-size="14" fill="var(--text-primary)">total &lt; 0</text>
    <text x="140" y="170" text-anchor="middle" font-size="12" fill="var(--text-secondary)">和偏小 → L += 1</text>
    <text x="140" y="190" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：-4 + -1 + 2 = -3</text>
  </g>
  <g data-hotspot="hs-branch-zero">
    <rect x="280" y="112" width="200" height="90" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="380" y="144" text-anchor="middle" font-size="14" fill="var(--text-primary)">total == 0</text>
    <text x="380" y="170" text-anchor="middle" font-size="12" fill="var(--text-secondary)">记录 → 去重 → 双向收缩</text>
    <text x="380" y="190" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：-1 + -1 + 2 = 0</text>
  </g>
  <g data-hotspot="hs-branch-pos">
    <rect x="520" y="112" width="200" height="90" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="620" y="144" text-anchor="middle" font-size="14" fill="var(--text-primary)">total &gt; 0</text>
    <text x="620" y="170" text-anchor="middle" font-size="12" fill="var(--text-secondary)">和偏大 → R -= 1</text>
    <text x="620" y="190" text-anchor="middle" font-size="11" fill="var(--text-muted)">例：0 + 1 + 2 = 3</text>
  </g>
  <g data-hotspot="hs-skip-l">
    <rect x="40" y="234" width="320" height="84" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="200" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">L 去重：while nums[L] == nums[L+1]</text>
    <text x="200" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[-1, -1, ...] 中 L 从 2 跳到 3</text>
    <text x="200" y="302" text-anchor="middle" font-size="11" fill="var(--text-muted)">否则同一三元组会被记录两次</text>
  </g>
  <g data-hotspot="hs-skip-r">
    <rect x="400" y="234" width="320" height="84" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="6 4"/>
    <text x="560" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">R 去重：while nums[R] == nums[R-1]</text>
    <text x="560" y="282" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[..., 2, 2] 中 R 从 5 跳到 4</text>
    <text x="560" y="302" text-anchor="middle" font-size="11" fill="var(--text-muted)">左右都跳，答案才不重复</text>
  </g>
</svg>`;

const FIG2_MODE1 = `<svg viewBox="0 0 760 360" role="img" aria-label="暴力三循环枚举示意">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">暴力：i &lt; j &lt; k 三层循环，n=6 时共 20 个三元组</text>
  <g data-hotspot="hs-brute-i">
    <rect x="40" y="76" width="200" height="70" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="140" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">i 从 0 到 3</text>
    <text x="140" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">固定第一个数</text>
  </g>
  <g data-hotspot="hs-brute-j">
    <rect x="280" y="76" width="200" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">j 从 i+1 到 4</text>
    <text x="380" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">固定第二个数</text>
  </g>
  <g data-hotspot="hs-brute-k">
    <rect x="520" y="76" width="200" height="70" rx="9" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="620" y="104" text-anchor="middle" font-size="14" fill="var(--text-primary)">k 从 j+1 到 5</text>
    <text x="620" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">逐个计算三数和</text>
  </g>
  <g data-hotspot="hs-brute-dup">
    <rect x="40" y="180" width="680" height="64" rx="9" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="206" text-anchor="middle" font-size="13" fill="var(--text-primary)">重复来源：[-1, -1, ...] 会枚举出同一个三元组两次，必须用 Set 去重</text>
    <text x="380" y="228" text-anchor="middle" font-size="11" fill="var(--text-secondary)">排序后相同值相邻，重复组合成对出现，集合只保留一份</text>
  </g>
  <g data-hotspot="hs-brute-cost">
    <rect x="40" y="268" width="680" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">成本：C(6,3)=20 次求和；n 增大时约按 n³/6 增长，n=100 时约 16 万次</text>
  </g>
</svg>`;

const FIG2_MODE2 = `<svg viewBox="0 0 760 360" role="img" aria-label="双指针区间收缩示意">
  <rect x="16" y="16" width="728" height="328" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">双指针：固定 i 后，[L, R] 每次只收缩一格，区间内不回头</text>
  <g data-hotspot="hs-fixed-i">
    <rect x="40" y="76" width="150" height="64" rx="9" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="115" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">固定 i=1</text>
    <text x="115" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">nums[i] = -1</text>
  </g>
  <g data-hotspot="hs-interval">
    <rect x="210" y="76" width="510" height="64" rx="9" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="465" y="102" text-anchor="middle" font-size="13" fill="var(--text-primary)">区间 [L=2, R=5]：[ -1, 0, 1, 2 ]</text>
    <text x="465" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每轮只保留仍然可能凑成 0 的部分</text>
  </g>
  <g data-hotspot="hs-move-l">
    <rect x="40" y="170" width="330" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="205" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">total &lt; 0 → L 右移</text>
    <text x="205" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例：-4 + -1 + 2 = -3，丢弃 nums[L]=-1</text>
  </g>
  <g data-hotspot="hs-move-r">
    <rect x="390" y="170" width="330" height="70" rx="9" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="555" y="198" text-anchor="middle" font-size="13" fill="var(--text-primary)">total &gt; 0 → R 左移</text>
    <text x="555" y="220" text-anchor="middle" font-size="11" fill="var(--text-secondary)">例：0 + 1 + 2 = 3，丢弃 nums[R]=2</text>
  </g>
  <g data-hotspot="hs-compare">
    <rect x="40" y="266" width="680" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="380" y="290" text-anchor="middle" font-size="13" fill="var(--text-primary)">对比：双指针每个 i 至多收缩 n-1 次；暴力对每个 i 仍要枚举 (j,k) 全部组合</text>
    <text x="380" y="310" text-anchor="middle" font-size="11" fill="var(--text-secondary)">总复杂度从 O(n³) 降到 O(n²)，且不需要 Set 去重</text>
  </g>
</svg>`;

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0015",
  number: 15,
  title: "三数之和",
  difficulty: "中等",
  categoryId: "two-pointers",
  order: 6,
  oneLiner: "先排序，再固定一个数，用左右指针夹逼，把 O(n³) 的三元组枚举降到 O(n²) 并顺手去重。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组 nums，请找出所有<strong>互不相同</strong>的三元组 [a, b, c]，要求 a、b、c 分别来自数组中三个不同的位置，且 a + b + c 恰好等于 0。答案里的每个三元组只能出现一次，顺序不重要；若不存在这样的三元组，返回空列表。</p><p>难点有两个：一是三个数的组合数量随 n 立方增长；二是有重复数字时，同一个三元组会被不同下标重复凑出来，必须去重。</p>",
    examples: [
      {
        input: "nums = [-1,0,1,2,-1,-4]",
        output: "[[-1,-1,2],[-1,0,1]]",
        explanation:
          "排序后为 [-4,-1,-1,0,1,2]。固定 i=1 的 -1 时，L=2 的 -1 与 R=5 的 2 相加为 0，得到 [-1,-1,2]；去重后 L=3、R=4，0+1 又得到 [-1,0,1]。固定 i=0 的 -4 时区间内没有能凑成 4 的 pair；i=2 的 -1 重复被跳过。",
      },
      {
        input: "nums = [0,1,1]",
        output: "[]",
        explanation:
          "排序后 [0,1,1]。i=0 固定 0 时，L=1、R=2 的和是 1+1=2 > 0，R 左移后 L=R，区间消失；i=1 时剩下的数不足三个。没有任何三元组的和为 0，所以返回空列表。",
      },
      {
        input: "nums = [0,0,0,0]",
        output: "[[0,0,0]]",
        explanation:
          "四个 0 能凑出很多下标组合，但值组成的三元组只有一个 [0,0,0]。排序后 i=0 固定第一个 0，L=1、R=3 命中后，L 去重跳到 3、R 去重也收缩，后续 i=1、i=2 都因重复被跳过。",
      },
    ],
    constraints: [
      "3 <= nums.length <= 3000：至少要三个数才可能组成三元组；上限 3000 意味着 O(n³) 的 270 亿级操作不可接受，需要 O(n²) 级别。",
      "每个元素与目标都在 -100000 到 100000 之间：数值可正可负，所以和可能先小后大，排序后双指针的单调性正是利用这一点。",
      "返回值必须去重：同一个三元组即使来自不同下标也只能出现一次，因此 i、L、R 三处都要处理相邻重复值。",
      "答案顺序不限：可以按任意顺序输出三元组，这让我们可以放心先排序。",
      "动画演示把长度限制在 20 个以内：帧数有上限，太长会让逐帧讲解失去意义，但算法本身对 3000 个元素同样成立。",
    ],
    terms: [
      "三元组：三个不同下标处的数组成的列表，值相同但下标不同也算不同选法，最终按值去重。",
      "夹逼：L 指向区间最小值、R 指向区间最大值，根据和的大小移动其中一端，逐步缩小搜索区间。",
      "去重：排序后相同值相邻，跳过相邻重复值即可保证不会重复记录同一个三元组。",
      "循环不变量：在当前 [L, R] 区间之外，不存在还未被检查过的、能凑成 0 的 pair。",
    ],
  },

  hints: [
    "第 1 层 · 识别（recognition）：题目要求“所有和为 0 的三元组且不能重复”，数组长度又能到 3000，闻到的是排序 + 双指针的味道；两数之和用哈希，三数之和在固定一个数后就退化成两数之和。",
    "第 2 层 · 不变量（invariant）：固定 i 之后，只要区间有序，若 nums[i]+nums[L]+nums[R] < 0，则 nums[L] 与任何 R' <= R 组合都更小，L 可以安全丢弃；反之 R 可以安全丢弃。这个单调性是正确性的核心。",
    "第 3 层 · 结构（structure）：排序数组 + 三个指针 i、L、R + 结果列表。i 外层枚举并跳过重复，内层 while 夹逼，命中后左右都跳过重复值再同时收缩。",
  ],

  analogyHtml:
    "<p>生活类比：三个人拼单，账单要正好抵消为 0（有人点单、有人用优惠券）。先把所有人的金额从低到高排好队，固定最靠前的一位，让剩下队伍的最左和最右各出一个人：三人合计偏小，就让最左的人往中间走（换更大的数）；合计偏大，就让最右的人往中间走（换更小的数）。遇到金额相同的人，直接跳过——否则同一份账单会被重复记两次。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：三重循环</div><div class=\"compare-body\"><ul><li>枚举所有 i&lt;j&lt;k，计算 nums[i]+nums[j]+nums[k]，等于 0 就塞进 Set 去重。</li><li>复杂度 O(n³) 再加 Set 的哈希开销，n=3000 时约 45 亿个三元组，完全跑不完。</li><li>重复数字会成倍产生同一个答案，去重全靠集合，没有利用有序性。</li></ul><div class=\"compare-highlight\">冗余来源：固定 i、j 后，k 逐个试，但没有利用“数组有序”这一信息。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：排序 + 双指针</div><div class=\"compare-body\"><ul><li>排序 O(n log n)，外层固定 i，内层 L/R 夹逼，每个 i 只扫一遍区间。</li><li>总复杂度 O(n²)，n=3000 时约 450 万次求和，完全可接受。</li><li>排序让相同值相邻，i、L、R 三处跳过重复即可天然去重，不需要 Set。</li></ul><div class=\"compare-highlight\">优化依据：固定 i 后问题变成有序数组的两数之和，单调性保证每步都能安全丢弃一个端点。</div></div></div>",

  insightHtml:
    "<p>状态定义：外层指针 i 固定一个数，内层 L = i + 1、R = n - 1 维护“可能凑出 -nums[i] 的候选区间”。</p><p>转移规则：total = nums[i] + nums[L] + nums[R]。total &lt; 0 说明和偏小，L 右移；total &gt; 0 说明和偏大，R 左移；total == 0 就记录答案，再把 L 和 R 都跳过重复值并同时收缩。</p><p>为什么不漏：设当前区间里存在最优 pair (L*, R*) 满足 nums[L*] + nums[R*] = -nums[i]。若 total &lt; 0，则 nums[L] + nums[R] &lt; -nums[i]；由于 nums[R*] &lt;= nums[R]，即使保留 L，和也只会更小，所以 L 一定不在任何可行 pair 里。total &gt; 0 时同理 R 可丢弃。每次丢弃都安全，区间最终会扫到 (L*, R*)。</p>",

  proofHtml:
    "<p>初始化：排序后 L = i+1、R = n-1，区间覆盖 i 之后的所有元素，没有遗漏。</p><p>保持：每轮只做两种操作之一：(a) total &lt; 0 时丢弃 L；(b) total &gt; 0 时丢弃 R；(c) total = 0 时记录并跳过所有重复值。操作 (a)(b) 的依据是上面的单调性：被丢弃的端点不可能与区间内任何元素组成和为 0 的三元组。操作 (c) 后，所有包含当前 nums[L] 或 nums[R] 的可行组合都已被记录，跳过重复值只会跳过等价的答案。</p><p>终止：L &gt;= R 时区间为空，对当前 i 的所有候选 pair 都已检查完。外层 i 遍历到 n-2 或以 nums[i] &gt; 0 提前结束时，所有可能的三元组都已被考虑，且每个值组合只记录一次。</p>",

  walkthroughHtml:
    "<ol><li>排序：[-1,0,1,2,-1,-4] → [-4,-1,-1,0,1,2]，共 6 个数。</li><li>i=0（-4）：L=1（-1）、R=5（2），和 -3 &lt; 0 → L=2；和 -3 &lt; 0 → L=3；和 -2 &lt; 0 → L=4；和 -1 &lt; 0 → L=5，L=R 结束。</li><li>i=1（-1）：L=2（-1）、R=5（2），和 -1-1+2=0，记录 [-1,-1,2]。</li><li>去重检查：nums[2]=-1 与 nums[3]=0 不同，L 不动；nums[5]=2 与 nums[4]=1 不同，R 不动；随后同时收缩为 L=3、R=4。</li><li>再次求和：-1+0+1=0，记录 [-1,0,1]；两侧仍无相邻重复，收缩为 L=4、R=3，区间结束。</li><li>i=2（-1）：与 i=1 相同，直接跳过。</li><li>i=3（0）：L=4（1）、R=5（2），和 3 &gt; 0 → R=4，区间结束。</li><li>最终 res = [[-1,-1,2],[-1,0,1]]，共 2 个答案。</li></ol>",

  complexity: {
    time: "O(n²)",
    space: "O(1)（不计排序栈与输出）",
    best: "O(n²)：即使第一个 i 就命中，外层仍最多 n 次、内层最多 n 次收缩。",
    worst: "O(n²)：每个 i 的区间最多被 L、R 各扫一遍，合计 2n 次。",
    amortized: "排序 O(n log n) 被 O(n²) 主导，整体摊还 O(n²)。",
    reason: "排序 O(n log n)；外层 i 最多 n 次，内层 while 中 L 只增、R 只减，每个 i 内合计最多 n 次移动，总 O(n²)。额外空间只有若干指针与结果列表。",
    prerequisites: ["数组可排序", "元素为整数", "结果按值去重"],
    signals: ["三数定和", "排序后夹逼", "重复去重", "固定一个数"],
  },

  figures: [
    {
      id: "fig-three-sum-pointers",
      title: "排序 + 双指针夹逼全景",
      instruction: "切换视角查看夹逼过程与三种决策分支；拖动前后对比滑杆观察排序前后的数组，点击热点看具体数值。",
      caption: "排序把“随便找三个数”变成“区间两端夹逼”，去重则靠相邻重复值跳过。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      svgModes: [
        {
          id: "mode-pointers",
          label: "夹逼视角：i / L / R",
          svgMarkup: FIG1_MODE1,
          hotspots: [
            {
              id: "hs-i",
              title: "固定指针 i=0",
              detail: "i 从 0 开始固定 nums[0]=-4，剩余区间是 [1,5]。i 每次右移前都要检查 nums[i] 是否大于 0（大于 0 则整体提前结束），以及与上一个 i 是否相同（相同则跳过），本例 i=0 的值 -4 是唯一最小值。",
            },
            {
              id: "hs-l",
              title: "左指针 L=2",
              detail: "L 始终指向区间最小值，初始 L=i+1=1。当三数和小于 0 时 L 右移；本例固定 -4 时 L 一路从 1 移到 5，说明 -4 与区间内任何 pair 都凑不出 4，这个 i 被完整排除。",
            },
            {
              id: "hs-r",
              title: "右指针 R=5",
              detail: "R 指向区间最大值，初始 R=n-1=5，值为 2。当三数和大于 0 时 R 左移；固定 i=3（0）时 L=4、R=5 的和为 3 > 0，R 左移到 4 后区间消失，说明 0 也没有可行 pair。",
            },
            {
              id: "hs-sum",
              title: "当前和与命中",
              detail: "i=1、L=2、R=5 时 -1 + (-1) + 2 = 0 命中，记录 [-1,-1,2]；去重后 L=3、R=4 又有 -1 + 0 + 1 = 0，记录第二个答案。两次命中共产生 2 个三元组，完全覆盖本题答案。这也说明命中后必须先去重再收缩，否则同一组数值会被重复写入结果。",
            },
            {
              id: "hs-dedupe",
              title: "去重区",
              detail: "排序后相同值相邻：L 处连续两个 -1、R 处若有连续 2 就会重复。命中后先 while 跳过 L 的重复、再 while 跳过 R 的重复，最后 L++、R--，保证同一个值组合只进 res 一次。",
            },
          ],
          beforeAfter: {
            beforeLabel: "排序前",
            afterLabel: "排序后",
            sliderLabel: "拖动滑杆对比排序前后的数组",
            beforeMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序前数组\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"60\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">原始数组 [-1, 0, 1, 2, -1, -4]</text><rect x=\"80\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"125\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-1</text><rect x=\"190\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"235\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">0</text><rect x=\"300\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"345\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">1</text><rect x=\"410\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"455\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">2</text><rect x=\"520\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"565\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-1</text><rect x=\"630\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"675\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-4</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">重复值分散在两端，双指针无法判断该丢哪一端</text></svg>",
            afterMarkup:
              "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序后数组\"><rect x=\"16\" y=\"16\" width=\"728\" height=\"328\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"60\" text-anchor=\"middle\" font-size=\"14\" fill=\"var(--text-primary)\">排序后 [-4, -1, -1, 0, 1, 2]</text><rect x=\"80\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-done-bg)\" stroke=\"var(--algo-done-border)\"/><text x=\"125\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-4</text><rect x=\"190\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"235\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-1</text><rect x=\"300\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-swap-bg)\" stroke=\"var(--algo-swap-border)\"/><text x=\"345\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">-1</text><rect x=\"410\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"455\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">0</text><rect x=\"520\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"565\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">1</text><rect x=\"630\" y=\"120\" width=\"90\" height=\"60\" rx=\"8\" fill=\"var(--algo-idle-bg)\" stroke=\"var(--algo-idle-border)\"/><text x=\"675\" y=\"157\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">2</text><text x=\"380\" y=\"240\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">相同值相邻：L 和 R 一眼就能跳过重复，夹逼也有了单调性</text></svg>",
          },
        },
        {
          id: "mode-branches",
          label: "决策视角：三种分支",
          svgMarkup: FIG1_MODE2,
          hotspots: [
            {
              id: "hs-branch-neg",
              title: "和偏小：L 右移",
              detail: "total = -4 + (-1) + 2 = -3 < 0。因为 nums[L] 已是区间最小值，保留它只会让和更小，所以丢弃 nums[L]、L 右移。每个 i 内 L 只增不减，最多移动 n 次；每丢一个端点，区间长度就稳定减少一。",
            },
            {
              id: "hs-branch-zero",
              title: "命中：记录并收缩",
              detail: "total = -1 + (-1) + 2 = 0 时记录 [-1,-1,2]，随后跳过重复并同时执行 L++、R--。因为包含当前 -1 和 2 的所有可行组合都已找到，两端都可以安全扔掉。",
            },
            {
              id: "hs-branch-pos",
              title: "和偏大：R 左移",
              detail: "total = 0 + 1 + 2 = 3 > 0。nums[R] 已是区间最大值，保留它只会让和更大，所以 R 左移。R 只减不增，与 L 合计每个 i 最多 2n 次移动，整个内层循环不会走回头路。",
            },
            {
              id: "hs-skip-l",
              title: "L 去重细节",
              detail: "命中后若 nums[L] == nums[L+1]（例如两个连续的 -1），L 不跳过就会再次命中同一个值组合，产生重复答案。while 条件还要带上 L < R，防止越界。",
            },
            {
              id: "hs-skip-r",
              title: "R 去重细节",
              detail: "对称地，若 nums[R] == nums[R-1]（例如两个连续的 2），R 必须左移跳过。左右两侧都去重、再同时收缩，才能保证每个值组合恰好记录一次。",
            },
          ],
        },
      ],
    },
    {
      id: "fig-brute-vs-pointers",
      title: "暴力三循环 vs 双指针",
      instruction: "切换“暴力 / 双指针”视角，点击热点查看枚举量与区间收缩的差别。",
      caption: "同样的答案，暴力要枚举全部三元组，双指针只扫一遍每个 i 的区间。",
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      svgModes: [
        {
          id: "mode-brute",
          label: "暴力：i &lt; j &lt; k",
          svgMarkup: FIG2_MODE1,
          hotspots: [
            {
              id: "hs-brute-i",
              title: "i 外层",
              detail: "i 从 0 枚举到 n-3=3，共 4 个取值。每个 i 都要和后面所有 j、k 组合，没有任何剪枝，也无法利用数组有序性；i 每固定一次，后面两层的组合数就减少一截，但总量仍是立方级。",
            },
            {
              id: "hs-brute-j",
              title: "j 中层",
              detail: "j 从 i+1 枚举到 n-2=4。固定 i 后 j 的取值数量随 i 增大而减少：i=0 时 j 有 4 个，i=3 时 j 只有 1 个；j 的起点跟着 i 走，避免重复枚举已经固定过的下标。",
            },
            {
              id: "hs-brute-k",
              title: "k 内层",
              detail: "k 从 j+1 扫到 n-1=5，逐个计算三数和。n=6 时 k 的循环体总共执行 C(6,3)=20 次，每次都要做两次加法与一次比较；k 每次加一都重新计算，没有缓存任何中间结果。",
            },
            {
              id: "hs-brute-dup",
              title: "重复来源",
              detail: "数组里的重复值会让不同下标组合产生相同值三元组，例如两个 -1 会分别与 2 凑成 [-1,-1,2]。必须用 Set 保存排序后的元组才能去重，额外空间 O(答案数)。",
            },
            {
              id: "hs-brute-cost",
              title: "成本对比",
              detail: "n=6 时 20 次求和；n=100 时约 16 万次；n=3000 时约 45 亿次。双指针版本每个 i 只收缩 O(n) 次，总量约 n²/2，同样是 n=3000 也只有几百万次；这就是 n 稍大时暴力立刻超时、必须换算法的原因。",
            },
          ],
        },
        {
          id: "mode-two-pointer",
          label: "双指针：区间收缩",
          svgMarkup: FIG2_MODE2,
          hotspots: [
            {
              id: "hs-fixed-i",
              title: "固定 i=1",
              detail: "i=1 的值是 -1，于是问题变成在 [-1,0,1,2] 中找两数之和为 1 的 pair。固定一个数后，三数问题就退化成两数问题，这是整套解法的支点。",
            },
            {
              id: "hs-interval",
              title: "区间 [L, R]",
              detail: "初始 [2,5] 覆盖 -1、0、1、2 四个数。每轮比较后区间必然少一个端点，最多 4 步就清空，而暴力要检查 C(4,2)=6 个 pair 且不能剪枝；区间两端只向中间靠拢，每个元素最多被访问两次。",
            },
            {
              id: "hs-move-l",
              title: "L 右移的依据",
              detail: "total=-3 < 0 时丢弃 L：区间最小值都拉不回 0，任何更小的 R 也救不了。这个推理只依赖“区间有序”，不需要额外数据结构。",
            },
            {
              id: "hs-move-r",
              title: "R 左移的依据",
              detail: "total=3 > 0 时丢弃 R：区间最大值都压不到 0，任何更大的 L 只会让和更大。两个方向合起来保证每轮至少丢掉一个端点，区间必然收敛而不会死循环。",
            },
            {
              id: "hs-compare",
              title: "复杂度结论",
              detail: "排序 O(n log n) + 外层 n 次 × 内层至多 n 次 = O(n²)，空间 O(1)（不计输出）。暴力是 O(n³) 加 Set 空间，n=3000 时差距是几百倍；面试里可以用这两组数字说明剪枝带来的数量级差别。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-two-pointers",
      title: "排序 + 双指针：固定 i，夹逼 L/R，命中后去重",
      kind: "trace",
      visualizerType: "array",
      summary:
        "演示三数之和的主解法：先把数组排序，外层固定 i 并跳过重复，内层用 L、R 夹逼。每帧显示当前三数之和、指针位置与决策，命中后展示 L、R 两侧去重与同时收缩，最后汇总答案。与 contrast 场景相比，本场景是真正解题的最优路径。",
      presets: [
        { label: "常规：[-1,0,1,2,-1,-4]", value: "-1,0,1,2,-1,-4", explanation: "经典样例，含两个答案 [-1,-1,2] 与 [-1,0,1]，同时展示 i 去重与命中后双向收缩。" },
        { label: "边界：六个 0", value: "0,0,0,0,0,0", explanation: "全部相同的最小边界，只有一个答案 [0,0,0]，重点观察 L、R 去重把重复组合全部跳过。" },
        { label: "反直觉：[-2,0,0,2,2]", value: "-2,0,0,2,2", explanation: "同一个三元组 [-2,0,2] 能由多组下标凑出，若不跳过重复会记录两次；本例最终只保留一个答案。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，至少 3 个，例如：-1,0,1,2,-1,-4",
        placeholder: "例如：-1,0,1,2,-1,-4",
        example: "-1,0,1,2,-1,-4",
        limits: "3~20 个整数，每个在 -100000~100000；空串、非整数、超长输入返回 ok:false。",
      },
      parseInput: parseLc0015Input,
      code: { py: PY_TRACE, js: JS_TRACE },
      lineNotes: {
        py: {
          2: "先排序：相同值相邻，夹逼与去重都依赖有序。",
          5: "外层 i 只到 n-3，保证后面至少还剩两个数。",
          8: "i 与上一个 i 相同就跳过，避免重复三元组。",
          10: "L 从 i+1 开始、R 从末尾开始，区间覆盖 i 之后的全部元素。",
          12: "三数之和，用 total 统一判断分支。",
          14: "命中后记录三元组。",
          15: "L 侧跳过相邻重复值。",
          17: "R 侧跳过相邻重复值。",
          19: "两端同时收缩，进入下一对候选。",
          21: "和偏小，L 右移换更大的数。",
          23: "和偏大，R 左移换更小的数。",
        },
        js: {
          2: "复制后排序，避免修改调用方数组。",
          5: "外层循环到 n-3。",
          7: "i 去重。",
          8: "L 从 i+1 开始。",
          9: "R 从 n-1 开始。",
          11: "计算三数之和。",
          13: "命中后记录。",
          14: "L 去重。",
          15: "R 去重。",
          16: "收缩 L。",
          17: "收缩 R。",
          18: "和偏小分支。",
          20: "和偏大分支。",
        },
      },
      generateSteps: traceSteps,
      invariantText: "不变量：对当前 i，[L, R] 之外的 pair 都已证明不可能与 nums[i] 凑成 0；res 中的三元组均互不相同。",
      quizPromptCount: 1,
      ariaLabel: "三数之和双指针动画舞台：展示 i、L、R 指针、三数之和与去重收缩。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力三循环逐个枚举三元组",
      kind: "contrast",
      visualizerType: "interval-timeline",
      summary:
        "用区间时间线演示暴力的三重循环：固定 i、j 后 k 在 [j+1, n-1] 扫描，每个三元组都计算一次和。帧里同时显示已固定的下标与 k 的扫描位置，最后对照暴力检查数与双指针的收缩次数，说明排序剪枝省掉了多少无效组合。",
      presets: [
        { label: "常规：[-1,0,1,2,-1,-4]", value: "-1,0,1,2,-1,-4", explanation: "6 个数共 20 个三元组，暴力全部检查后得到与双指针相同的 2 个答案。" },
        { label: "边界：四个 0", value: "0,0,0,0", explanation: "全部相同的边界输入，4 个三元组的和都是 0，暴力会记录 4 次同一个值组合，靠 Set 收敛成 1 个答案。" },
        { label: "反直觉：[-2,0,0,2,2]", value: "-2,0,0,2,2", explanation: "含重复值，暴力会多次记录同一个值三元组，靠 Set 才能收敛成一个答案。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数，至少 3 个，例如：-1,0,1,2,-1,-4",
        placeholder: "例如：0,1,1",
        example: "0,1,1",
        limits: "3~20 个整数；演示最多展示前 60 个三元组，超出部分只统计不逐帧播放。",
      },
      parseInput: parseLc0015Input,
      code: { py: PY_BRUTE, js: JS_BRUTE },
      lineNotes: {
        py: {
          2: "用集合保存去重后的三元组。",
          4: "第一层固定 i。",
          5: "第二层固定 j。",
          6: "第三层枚举 k。",
          7: "计算三数和并判断是否为 0。",
          8: "把三元组排序后作为集合的键，消除顺序差异。",
          9: "加入集合，重复值自动合并。",
        },
        js: {
          2: "Set 保存去重后的三元组。",
          4: "i 层循环。",
          5: "j 层循环。",
          6: "k 层循环。",
          7: "判断三数和是否为 0。",
          8: "排序后拼成字符串作为键。",
          9: "加入集合去重。",
        },
      },
      generateSteps: contrastSteps,
      invariantText: "不变量：每轮枚举的三元组都满足 i<j<k，集合中保存的是按值去重后的答案。",
      quizPromptCount: 1,
      ariaLabel: "暴力三循环对照舞台：用区间时间线显示 i、j 固定后 k 的扫描范围。",
    },
  ],

  pitfalls: [
    {
      title: "忘记跳过 i 的重复值",
      badHtml: "<p>错误做法：外层 i 不做重复判断，同一个 nums[i] 被固定多次，同一个三元组被反复记录。</p>",
      goodHtml: "<p>正确做法：若 i &gt; 0 且 nums[i] == nums[i-1]，直接 continue。</p>",
      badCode: "for (let i = 0; i < n - 2; i += 1) {\n  // 没有去重，重复值会重复产出答案\n  let L = i + 1, R = n - 1;\n  while (L < R) { /* ... */ }\n}",
      goodCode: "for (let i = 0; i < n - 2; i += 1) {\n  if (i > 0 && arr[i] === arr[i - 1]) continue;\n  let L = i + 1, R = n - 1;\n  while (L < R) { /* ... */ }\n}",
      why: "排序后相同值相邻，固定同一个值只会得到相同结果；跳过重复能把含重复值的输入从指数级重复降到每个值组合一次。",
    },
    {
      title: "命中后只移动一侧、或只去重一侧",
      badHtml: "<p>错误做法：命中后只做 L++，或只跳过 L 的重复而忘记 R。</p>",
      goodHtml: "<p>正确做法：命中后 L、R 两侧都跳过重复值，再同时收缩。</p>",
      badCode: "if (total === 0) {\n  res.push([arr[i], arr[L], arr[R]]);\n  L += 1; // 只动一侧，另一侧仍可能产生重复\n}",
      goodCode: "if (total === 0) {\n  res.push([arr[i], arr[L], arr[R]]);\n  while (L < R && arr[L] === arr[L + 1]) L += 1;\n  while (L < R && arr[R] === arr[R - 1]) R -= 1;\n  L += 1;\n  R -= 1;\n}",
      why: "包含当前 L 和 R 值的所有组合都已找到，只动一侧会让另一侧与旧值再次配对，产生重复答案，也会多做无意义的比较。",
    },
    {
      title: "忘记 nums[i] > 0 时提前结束",
      badHtml: "<p>错误做法：i 一直枚举到 n-3，即使 nums[i] 已经大于 0 还继续。</p>",
      goodHtml: "<p>正确做法：排序后若 nums[i] &gt; 0，后面的数都更大，三数和不可能为 0，直接 break。</p>",
      badCode: "for (let i = 0; i < n - 2; i += 1) {\n  // 即使 arr[i] > 0 也继续，白白扫描\n}",
      goodCode: "for (let i = 0; i < n - 2; i += 1) {\n  if (arr[i] > 0) break;\n  // ...\n}",
      why: "排序后 nums[i] 是剩余最小元素，一旦大于 0，任何三元组和都大于 0。提前结束不改变答案，只省时间。",
    },
  ],

  interview: [
    {
      question: "三数之和为什么可以先排序？排序会影响下标答案吗？",
      answer: "本题要求返回三元组的“值组合”，不要求原始下标，所以排序完全安全；如果题目要求返回下标，就不能直接排序，需要额外记录原始下标或改用哈希方案。",
      followUp: "如果要求返回原下标且三元组不能重复，你会怎么做？",
    },
    {
      question: "双指针内层循环的复杂度为什么是 O(n) 而不是 O(n²)？",
      answer: "L 只增、R 只减，两者在一次内层循环中合计最多移动 n-1 次；虽然 while 看起来嵌套，但每个端点不会回头，均摊下来每个 i 是线性的。",
      followUp: "如果 L 和 R 都可能回退，复杂度会变成多少？",
    },
    {
      question: "含大量重复值时，这个算法会退化吗？",
      answer: "不会。重复值只会让去重 while 多走几步，而 L、R 的总移动量仍受区间长度限制，整体仍是 O(n²)，并且答案天然不重复。",
      followUp: "与“先把所有三元组放进 Set”相比，去重方式的空间差异是什么？",
    },
  ],

  quiz: [
    {
      question: "三数之和排序后，当 nums[i] + nums[L] + nums[R] < 0 时应该？",
      options: ["L 右移", "R 左移", "i 右移", "直接结束"],
      answerIndex: 0,
      explanation: "和偏小说明需要更大的数，区间最小值在 L，因此 L 右移；R 左移只会让和更小。",
    },
    {
      question: "三数之和的最优时间复杂度是？",
      options: ["O(n)", "O(n log n)", "O(n²)", "O(n³)"],
      answerIndex: 2,
      explanation: "排序 O(n log n)，外层 n 个 i，每个 i 内层 L、R 合计 O(n) 移动，总 O(n²)。",
    },
    {
      question: "命中 total == 0 后，为什么要同时跳过 L 和 R 的重复值？",
      options: ["为了保持数组有序", "避免同一个值三元组被重复记录", "为了让复杂度降到 O(n)", "因为题目要求返回下标"],
      answerIndex: 1,
      explanation: "相同值相邻，不跳过就会用同一组值再次命中；两侧都跳过再收缩才能保证答案唯一。",
    },
    {
      question: "排序后 nums[i] > 0 时可以直接 break，原因是？",
      options: ["后面的数都更大，三数和不可能为 0", "i 已经越界", "L 和 R 会相遇", "数组已经去重完毕"],
      answerIndex: 0,
      explanation: "nums[i] 是剩余最小元素，它都大于 0 时，任意三数和都大于 0，继续枚举没有意义。",
    },
  ],

  relatedProblems: [
    { id: "lc0001", reason: "两数之和是本题退化后的核心：固定 i 后就是“在区间里找两数之和为 -nums[i]”。" },
    { id: "lc0011", reason: "盛最多水的容器同样用对撞双指针，并依赖“移动较短一端不会丢最优解”的单调性论证。" },
    { id: "lc0042", reason: "接雨水也在数组上用左右指针维护两侧最大值，可以对比“丢弃一侧”的证明方式。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
