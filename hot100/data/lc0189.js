/* ==========================================================================
   lc0189.js — LeetCode Hot 100 内容模块（轮转数组）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0189Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入 ‘逗号分隔的整数 | 右移步数 k’ 格式，例如：1,2,3,4,5,6,7 | 3" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：数组最多 30 个整数。" };
    }
    const parts = s.split("|");
    if (parts.length !== 2) {
      return { ok: false, error: "格式错误：请用 ‘|’ 分隔数组与 k，例如：1,2,3,4,5,6,7 | 3" };
    }
    const arrStr = parts[0].trim();
    const kStr = parts[1].trim();
    if (!arrStr) return { ok: false, error: "数组部分为空，请至少输入 1 个整数。" };
    if (!/^\d+$/.test(kStr)) return { ok: false, error: `右移步数 "${kStr}" 无效，请输入非负整数。` };
    const chunks = arrStr.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
    if (chunks.length < 1) return { ok: false, error: "数组为空：请至少输入 1 个整数。" };
    if (chunks.length > 30) return { ok: false, error: "数组最多 30 个整数，请缩短输入。" };
    for (const p of chunks) {
      if (!/^-?\d+$/.test(p)) return { ok: false, error: `整数 "${p}" 无效，请只输入整数。` };
    }
    return { ok: true, data: { nums: chunks.map(Number), k: Number(kStr) } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 ‘逗号分隔的整数 | 右移步数 k’ 书写。" };
  }
}

/* ------------------------------ 工具 ------------------------------ */

function cellStates(nums, lo, hi, extra) {
  return nums.map((_, index) => {
    if (extra && extra.index === index) return extra.state || "swap";
    if (index >= lo && index <= hi) return "active";
    return "idle";
  });
}

function arrayVisual(nums, states, pointers, auxRows) {
  return {
    type: "array",
    mode: "cells",
    items: nums.map((value, index) => ({ value, state: states[index] || "idle" })),
    pointers: pointers || [],
    auxRows: auxRows || [],
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const { nums, k: rawK } = data;
  const n = nums.length;
  const k = rawK % n;
  const arr = nums.slice();
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: `初始化：n=${n}，原始 k=${rawK}`,
    description: `数组共 ${n} 个元素，右移 ${rawK} 步；因为移动 n=${n} 步会回到原位，所以先取 k = ${rawK} % ${n} = ${k}，只做有效移动。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "rawK", value: String(rawK), changed: true },
      { name: "k", value: String(k), changed: true },
    ],
    visual: arrayVisual(arr, arr.map(() => "idle"), [], [{ title: "阶段", items: ["准备"] }]),
    invariant: "不变量：三次反转后，每个元素恰好落到 (i + k) % n 的位置。",
  });

  push({
    title: `归一化：k = ${rawK} % ${n} = ${k}`,
    description: `右移 ${rawK} 步与右移 ${k} 步结果相同，因为每 ${n} 步循环一次；${k === 0 ? "k=0 时数组不变，但三次反转仍会执行并相互抵消。" : `接下来只处理 k=${k}。`}`,
    codeLines: { py: [3], js: [3] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "等价步数", value: String(k), changed: false },
    ],
    visual: arrayVisual(arr, arr.map(() => "idle"), [], [{ title: "阶段", items: ["归一化"] }]),
  });

  push({
    title: `区间规划：三段长度 ${n} / ${k} / ${n - k}`,
    description: `接下来依次反转 [0,${n - 1}] 长度 ${n}、[0,${k - 1}] 长度 ${k}、[${k},${n - 1}] 长度 ${n - k}；第三段起点正好是切分点 k=${k}。`,
    codeLines: { py: [9, 10, 11], js: [11, 12, 13] },
    variables: [
      { name: "第1段", value: `[0, ${n - 1}]`, changed: true },
      { name: "第2段", value: `[0, ${k - 1}]`, changed: true },
      { name: "第3段", value: `[${k}, ${n - 1}]`, changed: true },
    ],
    visual: arrayVisual(
      arr,
      arr.map((_, index) => (index < k ? "active" : "done")),
      [],
      [{ title: "阶段", items: [`A 长 ${k}`, `B 长 ${n - k}`] }]
    ),
  });

  const reversePhase = (lo, hi, phaseName, phaseNo, codePy, codeJs) => {
    push({
      title: `${phaseName}：反转 [${lo}, ${hi}]`,
      description: `第 ${phaseNo} 次反转，区间 [${lo}, ${hi}] 长度 ${Math.max(0, hi - lo + 1)}；用双指针从两端向中间交换。`,
      codeLines: { py: codePy, js: codeJs },
      variables: [
        { name: "lo", value: String(lo), changed: true },
        { name: "hi", value: String(hi), changed: true },
        { name: "阶段", value: String(phaseNo), changed: true },
      ],
      visual: arrayVisual(
        arr,
        cellStates(arr, lo, hi),
        [
          { index: Math.max(0, lo), name: "lo", color: "a" },
          { index: Math.max(0, hi), name: "hi", color: "b" },
        ],
        [{ title: "阶段", items: [`第 ${phaseNo} 次反转`] }]
      ),
    });
    let l = lo;
    let r = hi;
    let swaps = 0;
    while (l < r) {
      const before = [arr[l], arr[r]];
      arr[l] = before[1];
      arr[r] = before[0];
      swaps += 1;
      push({
        title: `交换下标 ${l} 与 ${r}`,
        description: `交换 ${before[0]} 与 ${before[1]}，区间变为 [${arr.slice(lo, hi + 1).join(", ")}]；本阶段第 ${swaps} 次交换，剩余未处理 [${l + 1}, ${r - 1}]。`,
        codeLines: { py: [5, 6, 7, 8], js: [5, 6, 7, 8] },
        variables: [
          { name: "lo", value: String(l), changed: true },
          { name: "hi", value: String(r), changed: true },
          { name: "交换次数", value: String(swaps), changed: true },
        ],
        visual: arrayVisual(
          arr,
          cellStates(arr, lo, hi, { index: l, state: "swap" }),
          [
            { index: l, name: "lo", color: "a" },
            { index: r, name: "hi", color: "b" },
          ],
          [{ title: "阶段", items: [`第 ${phaseNo} 次反转`] }]
        ),
        quizPrompt:
          phaseNo === 1 && swaps === 1
            ? {
                question: `第一次反转后区间是 [${arr.slice(lo, hi + 1).join(", ")}]，下一步应该？`,
                options: ["lo 右移、hi 左移继续交换", "立即开始第二次反转", "重置数组"],
                answerIndex: 0,
                explanation: "双指针交换后要同时向中间收拢，直到 lo ≥ hi 才结束本次反转。",
              }
            : undefined,
      });
      l += 1;
      r -= 1;
    }
    push({
      title: `${phaseName}完成：${swaps} 次交换`,
      description: `区间 [${lo}, ${hi}] 反转结束，共交换 ${swaps} 次；当前数组为 [${arr.join(", ")}]。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "阶段", value: String(phaseNo), changed: false },
        { name: "本阶段交换", value: String(swaps), changed: true },
      ],
      visual: arrayVisual(arr, arr.map(() => "done"), [], [{ title: "阶段", items: [`第 ${phaseNo} 次反转完成`] }]),
    });
  };

  reversePhase(0, n - 1, "整体反转", 1, [9], [11]);
  reversePhase(0, k - 1, "反转前 k 个", 2, [10], [12]);
  reversePhase(k, n - 1, "反转剩余部分", 3, [11], [13]);

  push({
    title: "最终结果",
    description: `三次反转完成：原数组 [${nums.join(", ")}] 变成 [${arr.join(", ")}]，相当于每个元素右移 ${k} 位；返回 ${arr.join(", ")}。`,
    codeLines: { py: [12], js: [14] },
    variables: [
      { name: "结果", value: arr.join(", "), changed: true },
      { name: "k", value: String(k), changed: false },
    ],
    visual: arrayVisual(arr, arr.map(() => "done"), [], [{ title: "阶段", items: ["完成"] }]),
  });

  push({
    title: "不变量回顾",
    description: `整体反转把后 k 个元素搬到前面但顺序相反，前 k 个元素也相反；再分别反转这两段，正好把各段恢复成原顺序，所以总共 ${2 * Math.floor(n / 2)} 次以内的交换即可，空间 O(1)。`,
    codeLines: { py: [5], js: [5] },
    variables: [
      { name: "交换总数", value: `≤ ${n}`, changed: false },
      { name: "额外空间", value: "O(1)", changed: false },
    ],
    visual: arrayVisual(arr, arr.map(() => "done"), [], [{ title: "阶段", items: ["回顾"] }]),
    invariant: "区间内元素相对顺序被反转，区间外元素保持不变。",
  });

  return steps;
}

/* ------------------------------ 对照：额外数组 ------------------------------ */

function contrastGenerateSteps(data) {
  const { nums, k: rawK } = data;
  const n = nums.length;
  const k = rawK % n;
  const copy = nums.slice();
  const arr = nums.slice();
  const steps = [];

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length }, frame));
  };

  push({
    title: "初始化：复制一份原数组",
    description: `n=${n}，k=${k}；额外数组 copy 保存原值 [${copy.join(", ")}]，写回时不会因为覆盖而丢失数据。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "k", value: String(k), changed: true },
      { name: "copy", value: copy.join(", "), changed: true },
    ],
    visual: arrayVisual(arr, arr.map(() => "idle"), [], [
      { title: "copy", items: copy.map(String) },
    ]),
  });

  for (let i = 0; i < n; i += 1) {
    const target = (i + k) % n;
    push({
      title: `读取 i=${i}，目标下标 ${target}`,
      description: `copy[${i}]=${copy[i]}，它应该去的位置是 (${i}+${k}) % ${n} = ${target}；先算下标再写，避免覆盖。`,
      codeLines: { py: [5], js: [5] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "target", value: String(target), changed: true },
        { name: "值", value: String(copy[i]), changed: true },
      ],
      visual: arrayVisual(arr, arr.map((_, idx) => (idx === target ? "active" : "idle")), [
        { index: target, name: "target", color: "c" },
      ], [{ title: "copy", items: copy.map(String) }]),
    });

    const before = arr[target];
    arr[target] = copy[i];
    push({
      title: `写回 arr[${target}] = ${copy[i]}`,
      description: `把 ${copy[i]} 写到下标 ${target}，覆盖了原来的 ${before}；因为原值还在 copy 里，覆盖不会造成丢失。`,
      codeLines: { py: [6], js: [6] },
      variables: [
        { name: "target", value: String(target), changed: false },
        { name: "旧值", value: String(before), changed: true },
        { name: "新值", value: String(copy[i]), changed: true },
      ],
      visual: arrayVisual(arr, arr.map((_, idx) => (idx === target ? "done" : idx < i ? "done" : "idle")), [
        { index: target, name: "target", color: "c" },
      ], [{ title: "copy", items: copy.map(String) }]),
      quizPrompt:
        i === 0
          ? {
              question: `把 copy[${i}]=${copy[i]} 写到下标 ${target} 之前，为什么必须先复制原数组？`,
              options: ["否则写回会覆盖还没搬走的原值", "因为 copy 更快", "不复制就无法取模"],
              answerIndex: 0,
              explanation: "直接原地搬移会覆盖后面的元素；先复制一份，写回时旧值仍然可取。",
            }
          : undefined,
    });
  }

  push({
    title: "额外数组法完成",
    description: `所有 ${n} 个元素都写到了 (i+${k}) % ${n} 的位置，结果 [${arr.join(", ")}]；每个元素只读写一次，时间 O(n)，但额外占用 ${n} 个格子。`,
    codeLines: { py: [7], js: [8] },
    variables: [
      { name: "结果", value: arr.join(", "), changed: true },
      { name: "额外空间", value: `O(${n})`, changed: true },
    ],
    visual: arrayVisual(arr, arr.map(() => "done"), [], [
      { title: "copy", items: copy.map(String) },
    ]),
  });

  push({
    title: "空间对比",
    description: `额外数组法需要 ${n} 个额外格子，三次反转法只需要常数个指针，空间从 O(${n}) 降到 O(${1})，时间仍是 O(n)。`,
    codeLines: { py: [4], js: [4] },
    variables: [
      { name: "额外空间", value: `O(${n}) → O(1)`, changed: true },
    ],
    visual: arrayVisual(arr, arr.map(() => "done"), []),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0189",
  number: 189,
  order: 15,
  title: "轮转数组",
  difficulty: "中等",
  categoryId: "array",
  estimatedTime: "30~50 分钟",
  signals: ["整体轮转", "三次反转", "右移 k", "原地修改"],
  tags: ["数组", "反转", "原地修改"],
  relatedTopicIds: ["02-array-two-pointers"],
  primaryVisualizer: "array",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0189",
  hrefHot: "problem.html?id=lc0189",
  dataFile: "hot100/data/lc0189.js",
  oneLiner: "整体反转再分段反转，三次原地操作完成右移 k，空间 O(1)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个整数数组 nums 和非负整数 k，把数组整体向右轮转 k 步：每个元素移到 (i+k) mod n 的位置，最后几个元素会绕到最前面。</p><p>要求尽量原地完成，不额外开一个完整数组。k 可能大于数组长度，也可能为 0，此时需要先取模再处理。</p>",
    examples: [
      {
        input: "1,2,3,4,5,6,7 | 3",
        output: "[5,6,7,1,2,3,4]",
        explanation: "右移 3 步：后 3 个元素 5、6、7 绕到前面，其余 1、2、3、4 依次后移。",
      },
      {
        input: "1,2 | 5",
        output: "[2,1]",
        explanation: "5 % 2 = 1，等价于右移 1 步，数组变成 [2,1]。",
      },
    ],
    constraints: [
      "1 ≤ nums.length ≤ 30（教学演示上限）：元素越多，交换次数越多，但总量仍是 O(n)。",
      "k ≥ 0 且可能远大于 n：必须先取模，否则下标会越界。",
      "元素为任意整数：算法只移动位置，不关心数值大小。",
      "尽量原地：三次反转只使用常数个指针变量，额外空间 O(1)。",
    ],
    terms: [
      "右移 k 步：每个元素下标变成 (i+k) mod n。",
      "反转：把区间内的元素首尾对调。",
      "三段式：整体反转 + 前 k 个反转 + 剩余部分反转。",
      "取模：k % n，消除整圈无效移动。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“整体右移 k 且要求原地”通常用反转技巧：反转两次等于回到原顺序，分段反转恰好把后 k 个搬到前面。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>整体反转后，后 k 个元素到了前面但顺序相反；再分别反转这两段，就恢复了各自的内部顺序。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>只需要数组本身和两个指针 lo/hi，swap 后同时向中间收拢；先 k %= n 再执行三次反转。</p>",
  ],

  analogyHtml:
    "<p>生活类比：把一叠扑克牌切成两摞再互换上下位置。直接切牌需要额外桌面放牌（额外数组）；而“先整摞翻面，再把两段各自翻面”只需要双手，不占桌面，最终两摞的顺序都恢复正确。</p><ul><li>整体翻面 = reverse(0, n-1)。</li><li>前一段翻面 = reverse(0, k-1)。</li><li>后一段翻面 = reverse(k, n-1)。</li></ul><p>配合第 1 张交互图“三次反转的分段与交换”观察每一段的范围。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 额外数组：直接搬</div><div class=\"compare-body\"><ul><li>复制原数组，再把每个元素写到 (i+k) % n。</li><li>时间 O(n)，但额外空间 O(n)。</li><li>数据量大时内存压力明显。</li></ul><div class=\"compare-highlight\">冗余来源：其实不需要保存整个数组，只需常数个临时变量。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 三次反转：原地</div><div class=\"compare-body\"><ul><li>reverse(0,n-1)、reverse(0,k-1)、reverse(k,n-1)。</li><li>总共约 n 次交换，时间 O(n)。</li><li>只用 lo、hi 等常数变量，空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：反转是可逆操作，两次反转抵消，分段反转完成搬移。</div></div></div>",

  insightHtml:
    "<p>核心思想：右移 k 等价于把数组切成 A=[0,k) 与 B=[k,n) 两段，结果应为 B+A。设 rev 表示反转，则 rev(A+B) = rev(B)+rev(A)；再分别 rev 两段，得到 B+A。</p><p>状态定义：数组 nums 与指针 lo、hi。转移：交换 nums[lo] 与 nums[hi]，lo 加 1、hi 减 1，直到 lo ≥ hi。三次调用分别覆盖整段、前 k 段、后 n-k 段。</p><p>边界：k %= n；k=0 时三次反转相互抵消，结果不变，但正确性不受影响。</p>",

  proofHtml:
    "<p>初始化：arr 为原数组，k 已取模到 [0, n-1]。</p><p>保持：反转操作把区间内顺序完全颠倒。第一次反转后数组为 rev(B) + rev(A)。第二次反转前 k 个元素，即 rev(B) 这一段，得到 B + rev(A)。第三次反转剩余部分 rev(A)，得到 B + A。</p><p>终止：三次反转后数组就是右移 k 的结果；每个元素参与常数次交换，总交换次数不超过 n。</p>",

  walkthroughHtml:
    "<ol><li>nums=[1,2,3,4,5,6,7]，k=3%7=3。</li><li>整体反转：[7,6,5,4,3,2,1]。</li><li>反转前 k=3 个：[5,6,7,4,3,2,1]。</li><li>反转剩余 4 个：[5,6,7,1,2,3,4]。</li><li>与直接搬移的结果 [5,6,7,1,2,3,4] 完全一致。</li><li>k=0 时：整体反转后再反转前 0 个（无操作），最后再整体反转一次，数组回到原样。</li><li>k=n 时：k%n=0，同样回到原样，说明取模是必要的。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(1) 每次交换",
    reason: "三次反转合计遍历每个元素常数次，总交换次数不超过 n；只用常数个指针变量。",
    prerequisites: ["双指针", "数组反转"],
    signals: ["整体轮转", "三次反转", "原地修改"],
  },

  figures: [
    {
      id: "fig-189-three-reverses",
      title: "三次反转的分段与交换",
      instruction: "切换视角并点击热点：查看三次反转各覆盖哪一段，以及 k 与 n-k 的边界关系。",
      caption: "以 [1,2,3,4,5,6,7]、k=3 为例：整体反转 → 前 3 个反转 → 后 4 个反转。",
      svgModes: [
        {
          id: "phases",
          label: "阶段视角：三次反转逐步到位",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三次反转阶段">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="phase1" tabindex="0" role="button">
<rect x="40" y="36" width="680" height="62" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="60" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 次：reverse(0, 6) → [7,6,5,4,3,2,1]</text>
<text x="380" y="82" text-anchor="middle" font-size="11" fill="var(--text-secondary)">整段反转，B 到前面但顺序相反，A 到后面也相反</text>
</g>
<g class="diagram-hotspot" data-hotspot="phase2" tabindex="0" role="button">
<rect x="40" y="108" width="680" height="62" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="132" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 次：reverse(0, 2) → [5,6,7,4,3,2,1]</text>
<text x="380" y="154" text-anchor="middle" font-size="11" fill="var(--text-secondary)">把前面的 rev(B) 恢复成 B=[5,6,7]</text>
</g>
<g class="diagram-hotspot" data-hotspot="phase3" tabindex="0" role="button">
<rect x="40" y="180" width="680" height="62" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 3 次：reverse(3, 6) → [5,6,7,1,2,3,4]</text>
<text x="380" y="226" text-anchor="middle" font-size="11" fill="var(--text-secondary)">把后面的 rev(A) 恢复成 A=[1,2,3,4]</text>
</g>
<g class="diagram-hotspot" data-hotspot="result" tabindex="0" role="button">
<rect x="40" y="252" width="680" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果：[5,6,7,1,2,3,4]，与逐元素搬移完全相同</text>
<text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">总交换次数：3 + 1 + 2 = 6 次，不超过 n=7</text>
<text x="380" y="318" text-anchor="middle" font-size="11" fill="var(--text-secondary)">额外空间只有 lo、hi 两个指针</text>
</g>
</svg>`,
          hotspots: [
            { id: "phase1", title: "整体反转", detail: "reverse(0,6) 把 [1,2,3,4,5,6,7] 变成 [7,6,5,4,3,2,1]，共 3 次交换；后 3 个元素到了前面，但两段的内部顺序都被打乱，这正是三次反转的核心：先打乱，再分别复原。", relatedFrame: "trace" },
            { id: "phase2", title: "反转前 k 个", detail: "reverse(0,2) 把前 3 个 [7,6,5] 恢复成 [5,6,7]，只需 1 次交换；这一段正好是原来的后 k 个元素，这一步只动前 k 个元素，与右段无关，右段保持不动。", relatedFrame: "trace" },
            { id: "phase3", title: "反转剩余部分", detail: "reverse(3,6) 把 [4,3,2,1] 恢复成 [1,2,3,4]，共 2 次交换；两段各自正序后，整体就是右移 k 的结果，此时前半已是 B，后半恢复为 A，算法结束并返回数组。", relatedFrame: "trace" },
            { id: "result", title: "最终结果", detail: "最终 [5,6,7,1,2,3,4] 与逐元素搬移一致，总交换 6 次不超过 n=7；额外空间只有 lo、hi 两个指针，是 O(1)，说明反转法在时间与结果上都与直接搬移等价。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "split",
          label: "分段视角：k 与 n-k 的边界",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="轮转分段边界">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="boundary" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="74" rx="8" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="2"/>
<text x="380" y="68" text-anchor="middle" font-size="13" fill="var(--text-primary)">切分点：下标 k=3，左段长度 3，右段长度 4</text>
<text x="380" y="94" text-anchor="middle" font-size="11" fill="var(--text-secondary)">右移 k 后，右段整体搬到左边，左段整体搬到右边</text>
</g>
<g class="diagram-hotspot" data-hotspot="left-part" tabindex="0" role="button">
<rect x="40" y="134" width="330" height="86" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="205" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">左段 A = [1,2,3]</text>
<text x="205" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">长度 k = 3</text>
<text x="205" y="206" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最终移动到右边</text>
</g>
<g class="diagram-hotspot" data-hotspot="right-part" tabindex="0" role="button">
<rect x="390" y="134" width="330" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="162" text-anchor="middle" font-size="13" fill="var(--text-primary)">右段 B = [4,5,6,7]</text>
<text x="555" y="186" text-anchor="middle" font-size="11" fill="var(--text-secondary)">长度 n - k = 4</text>
<text x="555" y="206" text-anchor="middle" font-size="11" fill="var(--text-secondary)">最终移动到左边</text>
</g>
<g class="diagram-hotspot" data-hotspot="mod-k" tabindex="0" role="button">
<rect x="40" y="240" width="680" height="84" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">k 先对 n 取模：k=3，n=7；若 k=10 则等价于 k=3</text>
<text x="380" y="290" text-anchor="middle" font-size="11" fill="var(--text-secondary)">k=0 时 A 为空、B 为整段，三次反转两两抵消</text>
<text x="380" y="310" text-anchor="middle" font-size="11" fill="var(--text-secondary)">所以无需特判 k 是否为 0，算法自然正确</text>
</g>
</svg>`,
          hotspots: [
            { id: "boundary", title: "切分点 k", detail: "下标 k=3 把数组切成 A=[1,2,3] 与 B=[4,5,6,7]；右移 k 的目标排列是 B+A，三次反转正是围绕这个切分点设计的，所有区间下标都围绕它计算。", relatedFrame: "trace" },
            { id: "left-part", title: "左段 A", detail: "A 长度恰好是 k=3，最终要被搬到右边；第二次反转 reverse(0,k-1) 专门恢复 A 的内部顺序，它最后会落在下标 n-k 之后的位置。", relatedFrame: "trace" },
            { id: "right-part", title: "右段 B", detail: "B 长度是 n-k=4，最终要被搬到左边；第三次反转 reverse(k,n-1) 专门恢复 B 的内部顺序，它最后会落在下标 0 到 k-1 之间的位置，与 B 的原始长度一致。", relatedFrame: "trace" },
            { id: "mod-k", title: "取模的意义", detail: "k 可能大于 n：k=10、n=7 时等价于 k=3；k=0 时左段为空，三次反转两两抵消，数组保持不变，因此无需特判，所以取模是算法正确性的前提。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "原始数组",
        afterLabel: "三次反转后",
        sliderLabel: "对比滑杆：拖动查看轮转前后的排列",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原始数组\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[1, 2, 3, 4, 5, 6, 7]</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">k = 3</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"轮转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">[5, 6, 7, 1, 2, 3, 4]</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">B + A，空间 O(1)</text></svg>",
      },
    },
    {
      id: "fig-189-extra-vs-inplace",
      title: "额外数组 vs 原地反转",
      instruction: "切换视角并点击热点：比较两种写法的下标映射、读写次数与空间占用。",
      caption: "以 [1..7]、k=3 为例：额外数组直接写目标位置，原地反转只用交换。",
      svgModes: [
        {
          id: "extra",
          label: "额外数组：先复制再写回",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="额外数组法">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="copy" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="66" text-anchor="middle" font-size="13" fill="var(--text-primary)">copy = [1,2,3,4,5,6,7]</text>
<text x="380" y="90" text-anchor="middle" font-size="11" fill="var(--text-secondary)">复制整段，额外占用 7 个格子</text>
</g>
<g class="diagram-hotspot" data-hotspot="target-index" tabindex="0" role="button">
<rect x="40" y="126" width="330" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">目标下标 (i+k) % n</text>
<text x="205" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">i=0 → 3，i=4 → 0</text>
<text x="205" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个元素恰好写一次</text>
</g>
<g class="diagram-hotspot" data-hotspot="write" tabindex="0" role="button">
<rect x="390" y="126" width="330" height="86" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">写回 arr[target] = copy[i]</text>
<text x="555" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">写之前旧值已在 copy 中</text>
<text x="555" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不会因覆盖丢数据</text>
</g>
<g class="diagram-hotspot" data-hotspot="space" tabindex="0" role="button">
<rect x="40" y="234" width="680" height="90" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">时间 O(n)，额外空间 O(n)</text>
<text x="380" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">思路直白，但需要与 n 成正比的额外内存</text>
<text x="380" y="306" text-anchor="middle" font-size="11" fill="var(--text-secondary)">n=100 万时就要多开 100 万个格子</text>
</g>
</svg>`,
          hotspots: [
            { id: "copy", title: "复制原数组", detail: "先把 [1,2,3,4,5,6,7] 整体复制到 copy，额外占用 7 个格子；后续写回原数组时可以随意覆盖，因为原值还保存在 copy 里，这是 O(n) 空间的直接来源。", relatedFrame: "contrast" },
            { id: "target-index", title: "目标下标", detail: "每个元素的新位置是 (i+k)%n：i=0 的 1 去下标 3，i=4 的 5 去下标 0；映射一一对应，不会有两个元素写到同一格，因此不会出现写入冲突。", relatedFrame: "contrast" },
            { id: "write", title: "写回", detail: "按 arr[(i+k)%n] = copy[i] 写回，每个元素恰好写一次；因为旧值已经在 copy 中，覆盖不会造成数据丢失，每个格子最终恰好被写一次。", relatedFrame: "contrast" },
            { id: "space", title: "空间代价", detail: "时间 O(n) 已经最优，但额外空间也是 O(n)；n=100 万时多开 100 万个格子，而三次反转只需要常数个指针，这是用时间换空间的典型取舍。", relatedFrame: "contrast" },
          ],
          interactions: ["hotspot-click", "mode-switch"],
        },
        {
          id: "in-place",
          label: "原地反转：只用交换",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="原地反转">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<g class="diagram-hotspot" data-hotspot="o1-space" tabindex="0" role="button">
<rect x="40" y="40" width="680" height="66" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="66" text-anchor="middle" font-size="13" fill="var(--text-primary)">额外空间 O(1)：只有 lo、hi 两个下标</text>
<text x="380" y="90" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不复制数组，所有操作都在原数组上完成</text>
</g>
<g class="diagram-hotspot" data-hotspot="swaps" tabindex="0" role="button">
<rect x="40" y="126" width="330" height="86" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">每次交换两个元素</text>
<text x="205" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">swap(nums[lo], nums[hi])</text>
<text x="205" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">lo 加 1、hi 减 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="total-swaps" tabindex="0" role="button">
<rect x="390" y="126" width="330" height="86" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="154" text-anchor="middle" font-size="13" fill="var(--text-primary)">总交换 ≤ n = 7 次</text>
<text x="555" y="178" text-anchor="middle" font-size="11" fill="var(--text-secondary)">本示例实际 6 次</text>
<text x="555" y="198" text-anchor="middle" font-size="11" fill="var(--text-secondary)">仍是线性时间 O(n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="compare" tabindex="0" role="button">
<rect x="40" y="234" width="680" height="90" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">两法时间同为 O(n)，区别只在空间</text>
<text x="380" y="284" text-anchor="middle" font-size="11" fill="var(--text-secondary)">额外数组：n 次读 + n 次写，空间 O(n)</text>
<text x="380" y="306" text-anchor="middle" font-size="11" fill="var(--text-secondary)">原地反转：约 n 次交换，空间 O(1)</text>
</g>
</svg>`,
          hotspots: [
            { id: "o1-space", title: "O(1) 空间", detail: "三次反转只使用 lo、hi 两个下标和一次临时交换，不复制数组；无论 n 多大，额外空间都是常数，这是它相对额外数组法的核心优势。", relatedFrame: "trace" },
            { id: "swaps", title: "交换操作", detail: "每次交换两个元素后 lo 加 1、hi 减 1，区间长度每次减少 2；一个长度 L 的区间大约需要 floor(L/2) 次交换，直到两个指针相遇为止。", relatedFrame: "trace" },
            { id: "total-swaps", title: "总交换次数", detail: "三段长度分别为 n、k、n-k，交换次数约 n/2 + k/2 + (n-k)/2 = n，本例为 3+1+2=6 次，仍在 O(n) 内，与额外数组法的 n 次读和 n 次写处于同一数量级，所以两种写法都是线性时间。", relatedFrame: "trace" },
            { id: "compare", title: "两法对比", detail: "两法时间同为 O(n)：额外数组是 n 次读 + n 次写，原地反转是约 n 次交换；差别只在空间，一个 O(n)，一个 O(1)，面试中通常优先要求 O(1) 空间。", relatedFrame: "trace" },
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "额外数组 O(n) 空间",
        afterLabel: "三次反转 O(1) 空间",
        sliderLabel: "对比滑杆：拖动查看两种做法的空间差异",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"额外数组\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">额外数组：copy 占 n 个格子</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(n) 空间，写回一次到位</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"三次反转\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"160\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">三次反转：只用 lo、hi</text><text x=\"380\" y=\"190\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">O(1) 空间，约 n 次交换</text></svg>",
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-reverse",
      title: "主解法 trace：三次反转",
      kind: "trace",
      visualizerType: "array",
      summary:
        "该场景逐帧演示三次反转：整体反转、前 k 个反转、剩余部分反转，每次交换都显示下标与值。与 contrast 场景的额外数组法相比，它只用常数空间，并在第一次交换后提出“下一步往哪走”的预测问题。",
      presets: [
        { label: "常规：7 个数 k=3", value: "1,2,3,4,5,6,7 | 3", explanation: "常规用例，结果 [5,6,7,1,2,3,4]，共 6 次交换。" },
        { label: "边界：k=0 不移动", value: "1,2,3,4 | 0", explanation: "边界用例，三次反转两两抵消，数组保持不变。" },
        { label: "反直觉：k 超过长度", value: "1,2,3,4 | 10", explanation: "反直觉用例，10%4=2，等价于右移 2 步，结果 [3,4,1,2]。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | 非负整数 k",
        placeholder: "例如: 1,2,3,4,5,6,7 | 3",
        example: "1,2,3,4,5,6,7 | 3",
        limits: "数组长度 1~30，k ≥ 0 且可为任意大；空串、负数 k、非整数返回 ok:false。",
      },
      parseInput: parseLc0189Input,
      code: {
        py: "def rotate(nums, k):\n    n = len(nums)\n    k = k % n\n    def reverse(lo, hi):\n        while lo < hi:\n            nums[lo], nums[hi] = nums[hi], nums[lo]\n            lo += 1\n            hi -= 1\n    reverse(0, n - 1)\n    reverse(0, k - 1)\n    reverse(k, n - 1)\n    return nums",
        js: "function rotate(nums, k) {\n  const n = nums.length;\n  k %= n;\n  const reverse = (lo, hi) => {\n    while (lo < hi) {\n      [nums[lo], nums[hi]] = [nums[hi], nums[lo]];\n      lo += 1;\n      hi -= 1;\n    }\n  };\n  reverse(0, n - 1);\n  reverse(0, k - 1);\n  reverse(k, n - 1);\n  return nums;\n}",
      },
      lineNotes: {
        py: {
          "3": "先取模，避免 k 大于 n 时越界。",
          "5": "while lo < hi 保证区间内元素都被交换。",
          "6": "Python 元组解包完成交换。",
          "9": "整体反转是第一步。",
          "10": "k=0 时 hi=-1，循环不执行，是合法的空区间。",
        },
        js: {
          "3": "k %= n 归一化。",
          "5": "双指针向中间靠拢。",
          "6": "解构赋值交换两个元素。",
          "11": "第一次反转整段。",
          "13": "第三次反转剩余部分。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：reverse(lo,hi) 只改变区间内部顺序，区间外元素保持不变。",
      quizPromptCount: 1,
      ariaLabel: "轮转数组动画舞台：数组格子、lo/hi 指针与阶段辅助行同步。",
    },
    {
      id: "scene-contrast-extra",
      title: "对照：额外数组直接搬移",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用 array 渲染器演示额外数组法：复制原数组后，把每个元素写到 (i+k)%n。它与 trace 的三次反转形成对照：时间同为 O(n)，但额外空间是 O(n)，适合说明“原地”要求带来的差别。",
      presets: [
        { label: "常规：7 个数 k=3", value: "1,2,3,4,5,6,7 | 3", explanation: "常规用例，结果与三次反转一致。" },
        { label: "边界：k=0", value: "1,2,3,4 | 0", explanation: "边界用例，目标下标等于自身，写回原值。" },
        { label: "反直觉：k 超过长度", value: "1,2,3,4 | 10", explanation: "反直觉用例，目标下标取模后仍然合法。" },
      ],
      inputHint: {
        hint: "输入格式：逗号分隔的整数 | 非负整数 k",
        placeholder: "例如: 1,2,3,4 | 10",
        example: "1,2,3,4 | 10",
        limits: "数组长度 1~30，k ≥ 0；非法输入返回 ok:false。",
      },
      parseInput: parseLc0189Input,
      code: {
        py: "def rotate_extra(nums, k):\n    n = len(nums)\n    k = k % n\n    copy = nums[:]\n    for i in range(n):\n        nums[(i + k) % n] = copy[i]\n    return nums",
        js: "function rotateExtra(nums, k) {\n  const n = nums.length;\n  k %= n;\n  const copy = nums.slice();\n  for (let i = 0; i < n; i += 1) {\n    nums[(i + k) % n] = copy[i];\n  }\n  return nums;\n}",
      },
      lineNotes: {
        py: {
          "4": "复制整段，是 O(n) 额外空间的来源。",
          "5": "i 遍历原数组的每个下标。",
          "6": "目标下标 (i+k)%n 保证不越界。",
        },
        js: {
          "4": "slice 复制数组。",
          "5": "逐个元素处理。",
          "6": "写回目标位置。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：copy 始终保留原数组的值，写回时不会丢数据。",
      quizPromptCount: 1,
      ariaLabel: "额外数组动画舞台：目标下标高亮与 copy 辅助行同步。",
    },
  ],

  pitfalls: [
    {
      title: "忘记 k %= n",
      badHtml: "<p>错误做法：直接用 k 作为切分点，k 大于 n 时下标越界。</p>",
      goodHtml: "<p>正确做法：先 k %= n，再做三次反转。</p>",
      badCode: "reverse(0, n - 1);\nreverse(0, k - 1); // k=10、n=7 时越界\nreverse(k, n - 1);",
      goodCode: "k %= n;\nreverse(0, n - 1);\nreverse(0, k - 1);\nreverse(k, n - 1);",
      why: "右移 n 步等于不动，k 的有效范围只有 0~n-1；不取模会让分段反转的区间非法。",
    },
    {
      title: "反转区间写成闭区间却用半开指针",
      badHtml: "<p>错误做法：while (lo &lt;= hi) 且同时 lo++、hi--，区间长度为奇数时中间元素被交换两次。</p>",
      goodHtml: "<p>正确做法：while (lo &lt; hi)，只在两个不同位置之间交换。</p>",
      badCode: "while (lo <= hi) {\n  swap(nums[lo], nums[hi]);\n  lo += 1;\n  hi -= 1;\n}",
      goodCode: "while (lo < hi) {\n  swap(nums[lo], nums[hi]);\n  lo += 1;\n  hi -= 1;\n}",
      why: "lo === hi 时元素与自己交换没有意义；更糟的是某些写法会因此越界或重复交换。",
    },
  ],

  interview: [
    {
      question: "为什么三次反转等价于右移 k？",
      answer:
        "把数组看成 A+B，右移 k 的目标是 B+A。整体反转得 rev(B)+rev(A)，再分别反转两段得到 B+A；反转是可逆操作，两次反转回到原序。",
      followUp: "左移 k 的三次反转应该如何调整？",
    },
    {
      question: "如果不允许修改原数组，你会怎么做？",
      answer:
        "只能返回新数组：可以直接构造 result[(i+k)%n] = nums[i]，时间 O(n)、空间 O(n)；或者用循环置换（环状替换）在 O(1) 额外空间下原地完成，但实现更易错。",
      followUp: "环状替换在 gcd(n,k) 个环上如何保证不漏元素？",
    },
    {
      question: "k=0 或 k=n 时需要特判吗？",
      answer:
        "三次反转写法不需要特判：k=0 时第二次反转是空区间，第一、三次反转相互抵消；k=n 取模后同样为 0。特判只是少做几次无效交换。",
      followUp: "特判能带来多少常数收益？",
    },
  ],

  quiz: [
    {
      question: "三次反转的第二步是？",
      options: ["反转前 k 个元素", "反转后 k 个元素", "排序前 k 个"],
      answerIndex: 0,
      explanation: "整体反转后前 k 个是 rev(B)，反转它得到 B。",
    },
    {
      question: "k 大于 n 时应该？",
      options: ["先 k %= n", "直接使用 k", "返回原数组"],
      answerIndex: 0,
      explanation: "移动整圈等于不动，取模才得到有效步数。",
    },
    {
      question: "三次反转的空间复杂度是？",
      options: ["O(1)", "O(n)", "O(k)"],
      answerIndex: 0,
      explanation: "只用 lo、hi 两个指针和一个临时交换变量。",
    },
    {
      question: "k=0 时三次反转执行完的结果是？",
      options: ["数组不变", "数组完全反转", "数组右移 n 位"],
      answerIndex: 0,
      explanation: "第一次与第三次反转互相抵消，第二次是空区间。",
    },
  ],

  relatedProblems: [
    { id: "lc0056", reason: "同为数组分区与边界处理，合并区间也依赖排序后的分段。" },
    { id: "lc0283", reason: "移动零同样要求原地修改数组，用双指针维护已处理区间。" },
  ],
  relatedTopicIds: ["02-array-two-pointers"],
};

export default PROBLEM_DATA;
