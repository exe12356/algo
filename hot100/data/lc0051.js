/* ==========================================================================
   lc0051.js — LeetCode Hot 100 内容模块（N 皇后）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 困难题 3 场景：trace（棋盘+三集合）/ contrast（决策树）/ variant（位运算掩码）
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_BOARD = 6;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析 "4" / "n=4" / { n: 4 }；空串、非整数、超范围都返回温和中文错误。 */
function parseLc0051Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入棋盘大小 n（1~6 的整数），例如：4" };
    }
    let n = null;
    if (typeof raw === "object" && !Array.isArray(raw)) {
      n = raw.n;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入不受支持，请直接输入整数 n，例如 4。" };
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请输入 1~6 的整数 n，例如：4" };
      }
      if (text.length > 100) {
        return { ok: false, error: "输入过长：这里只需要一个 1~6 的整数 n。" };
      }
      const matched = text.match(/^(?:n\s*=\s*)?(\d+)$/i);
      if (!matched) {
        return { ok: false, error: `“${text}” 不是合法整数，请输入 1~6 的整数 n。` };
      }
      n = Number(matched[1]);
    }
    if (!Number.isInteger(n)) {
      return { ok: false, error: "n 必须是整数。" };
    }
    if (n < 1 || n > MAX_BOARD) {
      return { ok: false, error: `n=${n} 超出演示范围 1~${MAX_BOARD}（更大棋盘的搜索帧数过多）。` };
    }
    return { ok: true, data: { n } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请输入 1~6 的整数 n。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** graph grid 载荷：棋盘 + 被攻击格 + 三集合侧栏。 */
function boardVisual(n, queens, opts) {
  const o = opts || {};
  const placed = [];
  queens.forEach((c, r) => {
    if (c >= 0) placed.push({ r, c });
  });
  const attacked = (r, c) =>
    placed.some((q) => q.r !== r && (q.c === c || Math.abs(q.r - r) === Math.abs(q.c - c)));
  const grid = [];
  for (let r = 0; r < n; r += 1) {
    const row = [];
    for (let c = 0; c < n; c += 1) {
      let value = "·";
      let state = "idle";
      if (queens[r] === c) {
        value = "Q";
        state = "active";
      } else if (attacked(r, c)) {
        value = "×";
        state = "error";
      }
      if (o.tryR === r && o.tryC === c) {
        value = queens[r] === c ? "Q" : "?";
        state = o.conflict ? "error" : "swap";
      }
      row.push({ value, state });
    }
    grid.push(row);
  }
  const sidePanel = [
    { title: "已放皇后", items: placed.length ? placed.map((q) => `第 ${q.r} 行 → 列 ${q.c}`) : ["（空）"] },
    {
      title: "约束集合",
      items: [
        `列 {${[...(o.cols || [])].sort((a, b) => a - b).join(", ") || "空"}}`,
        `主对角 r-c {${[...(o.diag1 || [])].sort((a, b) => a - b).join(", ") || "空"}}`,
        `副对角 r+c {${[...(o.diag2 || [])].sort((a, b) => a - b).join(", ") || "空"}}`
      ]
    },
    { title: "统计", items: [`尝试 ${o.attempts || 0} 次`, `回溯 ${o.backtracks || 0} 次`] }
  ];
  if (o.note) sidePanel.push({ title: "阶段", items: [o.note] });
  return { type: "graph", mode: "grid", grid, sidePanel };
}

/** tree 载荷：决策树节点数组（已放置的 Q、被剪掉的 ×、解）。 */
function treeVisual(nodes, sidePanel) {
  return { type: "tree", nodes, sidePanel: sidePanel || [] };
}

/** hash-map 载荷：三个掩码桶 + 探测路径 + 可用位。 */
function maskVisual(n, masks, opts) {
  const o = opts || {};
  const items = (mask, count, prefix) => {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      if (mask & (1 << i)) out.push({ key: `${prefix}${i}`, value: String(1 << i), state: "done" });
    }
    return out.length ? out : [{ key: "空", value: "0", state: "idle" }];
  };
  const available = ((1 << n) - 1) & ~(masks.cols | masks.d1 | masks.d2);
  return {
    type: "hash-map",
    buckets: [
      { key: "列 cols", items: items(masks.cols, n, "c"), state: masks.cols ? "active" : "idle" },
      { key: "主对角 d1", items: items(masks.d1, 2 * n - 1, "d1-"), state: masks.d1 ? "active" : "idle" },
      { key: "副对角 d2", items: items(masks.d2, 2 * n - 1, "d2-"), state: masks.d2 ? "active" : "idle" }
    ],
    probePath: Number.isInteger(o.c) ? [{ key: `c${o.c}`, state: "swap", label: `尝试 (${o.r},${o.c})` }] : [],
    hotKey: Number.isInteger(o.c) ? `c${o.c}` : undefined,
    sidePanel: [
      { label: "当前行 r", value: String(o.r === undefined ? 0 : o.r), state: "active" },
      { label: "候选列 c", value: Number.isInteger(o.c) ? String(o.c) : "-", state: "swap" },
      { label: "可用掩码", value: available.toString(2).padStart(n, "0"), state: available ? "done" : "error" },
      { label: "可用列", value: [...Array(n).keys()].filter((c) => available & (1 << c)).join(",") || "无", state: "idle" }
    ],
    capacity: n
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const n = data.n;
  const steps = [];
  const queens = Array(n).fill(-1);
  const cols = new Set();
  const diag1 = new Set();
  const diag2 = new Set();
  let attempts = 0;
  let backtracks = 0;
  let solved = false;
  let quizConflict = false;
  let quizPlace = false;
  const BUDGET = 112;

  const push = (frame) => {
    if (steps.length >= BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：${n}×${n} 棋盘`,
    description: `要在 ${n} 行 ${n} 列上放 ${n} 个皇后，任意两个不能同行、同列或同对角线；行天然错开，所以只需逐行放置并检查列与两条对角线。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "queens", value: `[${queens.join(", ")}]`, changed: true }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "初始空棋盘" }),
    invariant: "不变量：已放的皇后互不冲突，每行恰好一个。"
  });

  push({
    title: "三个集合：列、主对角、副对角",
    description: `列用 c 表示；主对角线满足 r-c 相同；副对角线满足 r+c 相同。放置 (r,c) 时只需检查 c、r-c、r+c 三个值是否已被占用，例如 (1,0) 要检查 0、1、1，冲突判定便是 O(1)。`,
    codeLines: { py: [4], js: [4, 5, 6] },
    variables: [
      { name: "cols", value: "{}", changed: true },
      { name: "diag1", value: "{}", changed: true },
      { name: "diag2", value: "{}", changed: true }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "集合初始为空" }),
    invariant: "不变量：集合中的键恰好对应已放皇后的攻击范围。"
  });

  const dfs = (r) => {
    if (solved || steps.length >= BUDGET - 8) return;
    push({
      title: `进入第 ${r} 行`,
      description: `第 ${r} 行之前的 ${r} 个皇后已经互不冲突；现在为第 ${r} 行选一列，若所有列都冲突就要回溯到第 ${r - 1} 行。`,
      codeLines: { py: [6, 7], js: [7, 8] },
      variables: [
        { name: "r", value: String(r), changed: true },
        { name: "已放", value: String(r), changed: true }
      ],
      visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: `处理第 ${r} 行` }),
      invariant: `不变量：前 ${r} 行两两不冲突。`
    });

    if (r === n) {
      solved = true;
      push({
        title: `找到解：[${queens.join(", ")}]`,
        description: `第 ${n} 行也放完了，${n} 个皇后两两不冲突；queens=${JSON.stringify(queens)}，每个值都是列号，搜索到此提前结束。`,
        codeLines: { py: [8, 9], js: [9, 10] },
        variables: [
          { name: "queens", value: `[${queens.join(", ")}]`, changed: true },
          { name: "结果", value: "true", changed: true }
        ],
        visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "完整解" }),
        invariant: "终止：n 行全部放置成功。"
      });
      return;
    }

    for (let c = 0; c < n && !solved; c += 1) {
      attempts += 1;
      const colHit = cols.has(c);
      const d1Hit = diag1.has(r - c);
      const d2Hit = diag2.has(r + c);
      const conflict = colHit || d1Hit || d2Hit;
      const reasons = [];
      if (colHit) reasons.push(`列 ${c} 已被占用`);
      if (d1Hit) reasons.push(`主对角 ${r - c} 已被占用`);
      if (d2Hit) reasons.push(`副对角 ${r + c} 已被占用`);

      push({
        title: `尝试 (${r}, ${c})：${conflict ? "冲突" : "安全"}`,
        description: conflict
          ? `(${r}, ${c}) 冲突：${reasons.join("、")}；跳过该列。这是第 ${attempts} 次尝试。`
          : `(${r}, ${c}) 安全：列 ${c}、主对角 ${r - c}、副对角 ${r + c} 都空闲，可以放置。这是第 ${attempts} 次尝试。`,
        codeLines: { py: [10, 11, 12], js: [12, 13, 14] },
        variables: [
          { name: "r", value: String(r), changed: false },
          { name: "c", value: String(c), changed: true },
          { name: "列冲突", value: colHit ? "是" : "否", changed: true },
          { name: "主对角冲突", value: d1Hit ? "是" : "否", changed: true },
          { name: "副对角冲突", value: d2Hit ? "是" : "否", changed: true }
        ],
        visual: boardVisual(n, queens, { tryR: r, tryC: c, conflict, cols, diag1, diag2, attempts, backtracks, note: conflict ? "冲突，换列" : "安全，可放置" }),
        invariant: conflict ? "不变量：冲突格不会进入下一步。" : `不变量：(${r},${c}) 与已放皇后均不冲突。`,
        quizPrompt:
          conflict && !quizConflict
            ? {
                question: `(${r}, ${c}) 已经冲突，下一步应该？`,
                options: [`尝试下一列 c=${c + 1}`, `直接回到第 ${r - 1} 行`, "跳过整行"],
                answerIndex: 0,
                explanation: "同一行还有别的列可以尝试，只有整行都试完才回溯。"
              }
            : undefined
      });
      if (conflict) {
        quizConflict = true;
        continue;
      }

      queens[r] = c;
      cols.add(c);
      diag1.add(r - c);
      diag2.add(r + c);
      push({
        title: `放置 (${r}, ${c}) 并更新集合`,
        description: `queens[${r}]=${c}；列集合加入 ${c}，主对角加入 ${r - c}，副对角加入 ${r + c}。下一步递归到第 ${r + 1} 行。`,
        codeLines: { py: [13, 14], js: [16, 17, 18, 19] },
        variables: [
          { name: "queens[r]", value: String(c), changed: true },
          { name: "cols", value: `{${[...cols].sort((a, b) => a - b).join(", ")}}`, changed: true },
          { name: "diag1", value: `{${[...diag1].sort((a, b) => a - b).join(", ")}}`, changed: true },
          { name: "diag2", value: `{${[...diag2].sort((a, b) => a - b).join(", ")}}`, changed: true }
        ],
        visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: `已放置第 ${r} 行` }),
        invariant: `不变量：前 ${r + 1} 行两两不冲突。`,
        quizPrompt: quizPlace
          ? undefined
          : {
              question: `放下 (${r}, ${c}) 后，递归应该进入哪一行？`,
              options: [`第 ${r + 1} 行`, `第 ${r} 行`, "第 0 行"],
              answerIndex: 0,
              explanation: "每行恰好一个皇后，放完当前行只能进入下一行。"
            }
      });
      quizPlace = true;

      dfs(r + 1);

      if (!solved) {
        cols.delete(c);
        diag1.delete(r - c);
        diag2.delete(r + c);
        queens[r] = -1;
        backtracks += 1;
        push({
          title: `撤销 (${r}, ${c})：回溯`,
          description: `第 ${r + 1} 行之后无解，弹出 (${r}, ${c})：从三个集合删除 ${c}、${r - c}、${r + c}，queens[${r}] 恢复 -1；这是第 ${backtracks} 次回溯。`,
          codeLines: { py: [17, 18], js: [23, 24, 25, 26] },
          variables: [
            { name: "回退行", value: String(r), changed: true },
            { name: "回退列", value: String(c), changed: true },
            { name: "回溯次数", value: String(backtracks), changed: true }
          ],
          visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "撤销并回溯" }),
          invariant: `不变量：撤销后前 ${r} 行仍然两两不冲突。`
        });
      }
    }

    if (!solved) {
      push({
        title: `第 ${r} 行无可用列，返回上一层`,
        description: `第 ${r} 行的 ${n} 列都尝试过：不是被列占用就是被对角线占用；本行返回 false，让第 ${r - 1} 行换列。`,
        codeLines: { py: [19], js: [28] },
        variables: [
          { name: "r", value: String(r), changed: false },
          { name: "返回", value: "false", changed: true }
        ],
        visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: `第 ${r} 行无解` }),
        invariant: "不变量：本行所有列都已被排除。"
      });
    }
  };

  dfs(0);

  if (!solved) {
    push({
      title: `无解：n=${n} 时不存在合法摆法`,
      description: `完整搜索结束后没有找到解，说明 ${n}×${n} 棋盘放不下 ${n} 个互不攻击的皇后（n=2、n=3 都是经典无解情形）。共尝试 ${attempts} 次、回溯 ${backtracks} 次。`,
      codeLines: { py: [21, 22], js: [30, 31] },
      variables: [
        { name: "结果", value: "[]", changed: true },
        { name: "尝试次数", value: String(attempts), changed: true }
      ],
      visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "搜索完毕，无解" }),
      invariant: "终止：搜索树全部访问完，答案为空。"
    });
  }

  push({
    title: "解答棋盘回顾",
    description: solved
      ? `最终 queens=[${queens.join(", ")}]：${queens.map((c, r) => `第 ${r} 行第 ${c} 列`).join("、")}；任意两行之间行差与列差都不相等，所以没有对角线冲突。`
      : `n=${n} 无解，棋盘上没有皇后；这本身就是答案，不需要强行摆一个。`,
    codeLines: { py: [22], js: [31] },
    variables: [
      { name: "queens", value: `[${queens.join(", ")}]`, changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "总结" }),
    invariant: "回顾：皇后位置就是每行的列号。"
  });

  push({
    title: "三集合为什么足够",
    description: `同行由“逐行放置”天然避免；同列由 cols 拦截；两条对角线分别由 r-c、r+c 拦截。四种攻击方式全覆盖，例如 (0,1) 会命中 1、-1、1，所以集合全空闲就等价于安全。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "覆盖攻击", value: "行、列、两条对角线", changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "约束覆盖" }),
    invariant: "正确性：安全判定与真实规则等价。"
  });

  push({
    title: "剪枝统计",
    description: `本次共尝试 ${attempts} 次、回溯 ${backtracks} 次；暴力枚举全部 ${n}^${n} = ${n ** n} 种摆法（允许同行）远多于剪枝后的节点数，n 越大差距越明显。`,
    codeLines: { py: [10], js: [12] },
    variables: [
      { name: "尝试", value: String(attempts), changed: false },
      { name: "暴力上界", value: String(n ** n), changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "剪枝效果" }),
    invariant: "剪枝只删除不可能的分支，不改变答案。"
  });

  push({
    title: "复杂度回顾",
    description: `最坏搜索树规模是指数级 O(n!)（每行可选的列数递减并受剪枝），额外空间 O(n) 用于三个集合与 queens；n=8 时暴力很大，但剪枝后实际节点数远小于上界。`,
    codeLines: { py: [6], js: [7] },
    variables: [
      { name: "时间", value: "O(n!)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "复杂度" }),
    invariant: "空间来自递归深度 n 与三个集合。"
  });

  push({
    title: "变式提示",
    description: `若要求返回全部解而不是第一个，去掉“找到就 return”即可，搜索树会完整展开；若只要解的个数，同样去掉提前返回并计数。n=1 有 1 解，n=4 有 2 解。`,
    codeLines: { py: [15, 16], js: [20, 21] },
    variables: [
      { name: "当前模式", value: "只找第一个解", changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "变式" }),
    invariant: "提前返回只影响性能，不影响第一个解的正确性。"
  });

  push({
    title: "边界情形",
    description: `n=1 只有 1 个格子，直接得到 [0]，共 1 个解；n=2 与 n=3 无解；n=4 有 2 个解。本演示限制 n≤6，是因为搜索帧数随 n 快速增长。`,
    codeLines: { py: [7], js: [8] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "解个数", value: n === 1 ? "1" : n === 2 || n === 3 ? "0" : n === 4 ? "2" : n === 5 ? "10" : "4", changed: true }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "边界" }),
    invariant: "边界不改变算法：同一模板自然处理 n=1 与无解。"
  });

  push({
    title: "常见错误提醒",
    description: `最容易错的是只查列、忘记两条对角线；其次是回溯时忘记从集合中删除。例如 n=1 看不出问题，n=4 时会立刻暴露成错误解或漏解。`,
    codeLines: { py: [11, 17], js: [13, 23, 24, 25] },
    variables: [
      { name: "n", value: String(n), changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "易错点" }),
    invariant: "检查与撤销必须成对出现。"
  });

  push({
    title: "一句话总结",
    description: `n=${n}：逐行放置 + 列/主对角/副对角三集合去重 + 冲突即剪枝 + 无解则回溯，是回溯最经典的模板；把集合换成位掩码就是 variant 场景的写法。`,
    codeLines: { py: [4, 11], js: [13] },
    variables: [
      { name: "模板", value: "选 → 判 → 递归 → 撤销", changed: false }
    ],
    visual: boardVisual(n, queens, { cols, diag1, diag2, attempts, backtracks, note: "总结" }),
    invariant: "回溯四步：选择、约束、递归、恢复。"
  });

  return steps;
}

/* ------------------------------ 对照：决策树 ------------------------------ */

function contrastGenerateSteps(data) {
  const n = data.n;
  const steps = [];
  const nodes = [{ id: "root", label: "根", parentId: null, side: "child", state: "done", badge: `n=${n}` }];
  const stack = ["root"];
  let solved = false;
  let solutions = 0;
  let rejected = 0;
  const BUDGET = 70;

  const push = (frame) => {
    if (steps.length >= BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const panel = () => [
    { title: "统计", items: [`解 ${solutions} 个`, `剪枝 ${rejected} 个`, `节点 ${nodes.length} 个`] },
    { title: "当前路径", items: stack.length > 1 ? stack.slice(1).map((id) => id.replace("q-", "第 ").replace("-", " 行第 ") + " 列") : ["（根）"] }
  ];

  push({
    title: `决策树初始化：n=${n}`,
    description: `树中每个节点代表“在第 r 行第 c 列放一个皇后”；从根开始逐行扩展，冲突的孩子标红剪掉，走到第 ${n} 行就是解。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "节点数", value: "1", changed: true }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "不变量：每个节点都对应一条无冲突的放置序列。"
  });

  const dfs = (r, queens) => {
    if (solved || steps.length >= BUDGET) return;
    if (r === n) {
      solved = true;
      solutions += 1;
      nodes.push({ id: "solution", label: "解", parentId: stack[stack.length - 1], side: "child", state: "done", badge: `第 ${n} 行` });
      push({
        title: `到达叶子：找到第 ${solutions} 个解`,
        description: `第 ${n - 1} 行也放好了，路径 [${queens.join(", ")}] 无冲突；决策树的一条根到叶路径就是一个完整解。`,
        codeLines: { py: [8, 9], js: [9, 10] },
        variables: [
          { name: "queens", value: `[${queens.join(", ")}]`, changed: true },
          { name: "解个数", value: String(solutions), changed: true }
        ],
        visual: treeVisual(nodes, panel()),
        invariant: "终止：叶子节点对应完整解。"
      });
      return;
    }
    for (let c = 0; c < n && !solved && steps.length < BUDGET; c += 1) {
      const parent = stack[stack.length - 1];
      const id = `q-${r}-${c}`;
      const conflict = queens.some((qc, qr) => qc === c || Math.abs(qr - r) === Math.abs(qc - c));
      if (conflict) {
        rejected += 1;
        nodes.push({ id, label: "×", parentId: parent, side: "child", state: "error", badge: `(${r},${c}) 冲突` });
        push({
          title: `剪掉 (${r}, ${c})`,
          description: `与已放皇后冲突：${queens.map((qc, qr) => `(${qr},${qc})`).join(" ")} 中至少一个同行列或同对角线；该孩子标红，不再展开子树。`,
          codeLines: { py: [11, 12], js: [13, 14] },
          variables: [
            { name: "r", value: String(r), changed: false },
            { name: "c", value: String(c), changed: true },
            { name: "剪枝数", value: String(rejected), changed: true }
          ],
          visual: treeVisual(nodes, panel()),
          invariant: "不变量：红色节点不会出现在任何解路径上。"
        });
        continue;
      }
      nodes.push({ id, label: "Q", parentId: parent, side: "child", state: "active", badge: `(${r},${c})` });
      stack.push(id);
      queens.push(c);
      push({
        title: `展开 (${r}, ${c})`,
        description: `(${r}, ${c}) 与路径 [${queens.slice(0, -1).join(", ")}] 都不冲突，加入路径后继续下一行；当前深度 ${r + 1}。`,
        codeLines: { py: [13, 14], js: [16, 17] },
        variables: [
          { name: "路径", value: `[${queens.join(", ")}]`, changed: true },
          { name: "深度", value: String(r + 1), changed: true }
        ],
        visual: treeVisual(nodes, panel()),
        invariant: `不变量：路径上 ${queens.length} 个皇后两两不冲突。`,
        quizPrompt:
          r === 0 && c === 0
            ? {
                question: `展开 (${r}, ${c}) 后，下一层应该处理哪一行？`,
                options: [`第 ${r + 1} 行`, `第 ${r} 行`, "回到第 0 行"],
                answerIndex: 0,
                explanation: "每行一个皇后，放完当前行只能进入下一行。"
              }
            : undefined
      });
      dfs(r + 1, queens);
      queens.pop();
      stack.pop();
      const node = nodes.find((x) => x.id === id);
      if (node && !solved) node.state = "error";
    }
  };

  dfs(0, []);

  if (!solved) {
    push({
      title: `无解：n=${n}`,
      description: `整棵树展开完也没有叶子解，共剪枝 ${rejected} 个节点；n=2 与 n=3 正是经典无解。`,
      codeLines: { py: [18], js: [24, 25] },
      variables: [
        { name: "解个数", value: "0", changed: true }
      ],
      visual: treeVisual(nodes, panel()),
      invariant: "终止：所有孩子都被剪或回溯完。"
    });
  }

  push({
    title: "决策树视角的意义",
    description: `把搜索过程画成树，能直观看到“剪枝”发生在哪一层：红色节点以下整棵子树都不必访问，${n}×${n} 的暴力空间被压缩成少量路径。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "剪枝", value: String(rejected), changed: false }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "树的大小直接反映搜索代价。"
  });

  push({
    title: "节点统计",
    description: `本次共生成 ${nodes.length} 个树节点：${solutions} 个解叶、${rejected} 个红色剪枝节点，其余是仍可能扩展的安全节点；节点越少，搜索越省。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "节点", value: String(nodes.length), changed: true },
      { name: "剪枝", value: String(rejected), changed: false },
      { name: "解", value: String(solutions), changed: false }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "统计只读，不改动树结构。"
  });

  push({
    title: "剪枝与解的比例",
    description: `n=${n} 时红色节点 ${rejected} 个、解 ${solutions} 个；大部分尝试都被约束否决，这正是回溯比暴力快的直接原因。`,
    codeLines: { py: [11], js: [12] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "剪枝率", value: `${nodes.length > 1 ? Math.round((rejected / Math.max(1, nodes.length - 1)) * 100) : 0}%`, changed: true }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "被剪掉的节点不会出现在任何解路径上。"
  });

  push({
    title: "与棋盘视角对照",
    description: `n=${n}：棋盘视角回答“皇后放在哪”，决策树回答“哪些选择被放弃”；两者是同一份搜索的两种呈现，最终 ${solutions} 个解完全一致。`,
    codeLines: { py: [6], js: [6] },
    variables: [
      { name: "解", value: String(solutions), changed: false }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "两种可视化共享同一算法。"
  });

  push({
    title: "复杂度回顾",
    description: `n=${n} 的决策树最多有 O(n!) 个有效路径，空间 O(n) 递归深度；树形可视化不改变算法，只是把“选择与撤销”画出来。`,
    codeLines: { py: [6], js: [7] },
    variables: [
      { name: "时间", value: "O(n!)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: treeVisual(nodes, panel()),
    invariant: "可视化与算法复杂度无关。"
  });

  return steps;
}

/* ------------------------------ 变式：位运算 ------------------------------ */

function variantGenerateSteps(data) {
  const n = data.n;
  const steps = [];
  const full = (1 << n) - 1;
  const queens = Array(n).fill(-1);
  let solved = false;
  let attempts = 0;
  let quizPlaced = false;
  const BUDGET = 74;

  const push = (frame) => {
    if (steps.length >= BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `位掩码初始化：full = (1<<${n})-1 = ${full.toString(2).padStart(n, "0")}`,
    description: `用一个 ${n} 位整数的每一位表示一列是否被占用；三个掩码分别记录列、主对角、副对角，合并后一次性得到所有可用列。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "full", value: full.toString(2).padStart(n, "0"), changed: true }
    ],
    visual: maskVisual(n, { cols: 0, d1: 0, d2: 0 }, { r: 0 }),
    invariant: "不变量：掩码的第 i 位为 1 表示第 i 列/对角被占用。"
  });

  const dfs = (r, cols, d1, d2) => {
    if (solved || steps.length >= BUDGET - 6) return;
    const available = full & ~(cols | d1 | d2);
    push({
      title: `第 ${r} 行：可用掩码 = ${available.toString(2).padStart(n, "0")}`,
      description: `cols=${cols.toString(2).padStart(n, "0")}，d1=${d1.toString(2).padStart(n, "0")}，d2=${d2.toString(2).padStart(n, "0")}；取反再与 full 相交，得到可用列 ${[...Array(n).keys()].filter((c) => available & (1 << c)).join(",") || "无"}。`,
      codeLines: { py: [8, 9], js: [8, 9] },
      variables: [
        { name: "r", value: String(r), changed: true },
        { name: "可用掩码", value: available.toString(2).padStart(n, "0"), changed: true }
      ],
      visual: maskVisual(n, { cols, d1, d2 }, { r }),
      invariant: "不变量：可用掩码为 1 的位就是本行可放的列。"
    });

    if (r === n) {
      solved = true;
      push({
        title: `找到解：[${queens.join(", ")}]`,
        description: `第 ${n} 行也完成，位运算版本与三集合版本得到同一个解 [${queens.join(", ")}]；掩码用整数代替集合，判定仍是 O(1)。`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "queens", value: `[${queens.join(", ")}]`, changed: true }
        ],
        visual: maskVisual(n, { cols, d1, d2 }, { r: n - 1 }),
        invariant: "终止：所有行都已放置。"
      });
      return;
    }

    for (let c = 0; c < n && !solved; c += 1) {
      const bit = 1 << c;
      attempts += 1;
      const free = (available & bit) !== 0;
      push({
        title: `尝试 (${r}, ${c})：bit=${bit.toString(2).padStart(n, "0")}，${free ? "可用" : "被占用"}`,
        description: free
          ? `第 ${c} 位是 1，说明列 ${c} 在三条约束里都空闲；放置时 cols 或上 ${bit}，两条对角线分别左移、右移一位。`
          : `第 ${c} 位是 0，说明列 ${c} 已被 cols、d1 或 d2 之一占用（三者并集 ${((cols | d1 | d2) & bit) ? "包含" : "不含"}该位），跳过。`,
        codeLines: { py: [10, 11], js: [10, 11] },
        variables: [
          { name: "r", value: String(r), changed: false },
          { name: "c", value: String(c), changed: true },
          { name: "bit", value: bit.toString(2).padStart(n, "0"), changed: true }
        ],
        visual: maskVisual(n, { cols, d1, d2 }, { r, c }),
        invariant: free ? "不变量：该列在三条约束下都空闲。" : "不变量：该列已被占用，不能放置。",
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `位掩码中，放置 (${r}, ${c}) 后主对角掩码为什么要左移一位？`,
              options: ["下一行的主对角编号 r-c 会减 1，对应位左移", "因为列号要加一", "因为掩码必须取反"],
              answerIndex: 0,
              explanation: "从第 r 行走到 r+1 行，r-c 变成 (r+1)-c = r-c+1，位编号加一即左移。"
            }
      });
      quizPlaced = true;

      if (!free) continue;

      queens[r] = c;
      push({
        title: `放置 (${r}, ${c})：更新三个掩码`,
        description: `cols | bit = ${(cols | bit).toString(2).padStart(n, "0")}；(d1 | bit) << 1 = ${((d1 | bit) << 1).toString(2).padStart(n, "0")}；(d2 | bit) >> 1 = ${((d2 | bit) >> 1).toString(2).padStart(n, "0")}。`,
        codeLines: { py: [12, 13], js: [13, 14] },
        variables: [
          { name: "queens[r]", value: String(c), changed: true },
          { name: "cols", value: (cols | bit).toString(2).padStart(n, "0"), changed: true },
          { name: "d1", value: ((d1 | bit) << 1).toString(2).padStart(n, "0"), changed: true },
          { name: "d2", value: ((d2 | bit) >> 1).toString(2).padStart(n, "0"), changed: true }
        ],
        visual: maskVisual(n, { cols: cols | bit, d1: (d1 | bit) << 1, d2: (d2 | bit) >> 1 }, { r }),
        invariant: `不变量：前 ${r + 1} 行的攻击范围都编码在三个掩码里。`
      });

      dfs(r + 1, cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1);

      if (!solved) {
        queens[r] = -1;
        push({
          title: `回溯 (${r}, ${c})：恢复位掩码`,
          description: `第 ${r + 1} 行之后无解，丢弃本次的 bit=${bit.toString(2).padStart(n, "0")}；由于掩码是值传递，直接回到调用前的 cols、d1、d2 即可。`,
          codeLines: { py: [18, 19, 20], js: [18, 19, 20] },
          variables: [
            { name: "回退行", value: String(r), changed: true },
            { name: "掩码", value: "恢复为上一层", changed: true }
          ],
          visual: maskVisual(n, { cols, d1, d2 }, { r, c }),
          invariant: "不变量：掩码恢复后与进入本层前一致。"
        });
      }
    }
  };

  dfs(0, 0, 0, 0);

  if (!solved) {
    push({
      title: `无解：n=${n}`,
      description: `位掩码搜索全部结束仍未到达第 ${n} 行，说明 ${n} 皇后无解；尝试 ${attempts} 次。`,
      codeLines: { py: [22, 23], js: [20, 21] },
      variables: [
        { name: "结果", value: "[]", changed: true }
      ],
      visual: maskVisual(n, { cols: 0, d1: 0, d2: 0 }, { r: 0 }),
      invariant: "终止：可用掩码全部耗尽且回溯完毕。"
    });
  }

  push({
    title: "位运算版本的优势",
    description: `n=${n}：集合换成整数后，并集用 |、取反用 ~、判断用 &，一次运算处理整行；空间仍是 O(n)（递归深度），常数更小，是竞赛与面试中的加分写法。`,
    codeLines: { py: [8], js: [9] },
    variables: [
      { name: "时间", value: "O(n!)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: maskVisual(n, { cols: 0, d1: 0, d2: 0 }, { r: 0 }),
    invariant: "位运算不改变复杂度，只降低常数。"
  });

  push({
    title: "与三集合版本同构",
    description: `三集合版：cols.has(c)、diag1.has(r-c)、diag2.has(r+c)；位掩码版：cols & bit、d1 & bit、d2 & bit。判断一一对应，只是集合换成了二进制位。`,
    codeLines: { py: [11, 12], js: [10, 11] },
    variables: [
      { name: "n", value: String(n), changed: false },
      { name: "对应关系", value: "Set ↔ bit", changed: false }
    ],
    visual: maskVisual(n, { cols: 0, d1: 0, d2: 0 }, { r: 0 }),
    invariant: "两种实现的搜索树完全相同。"
  });

  push({
    title: "一句话总结",
    description: `逐行放置，列与两条对角线各用一个掩码记录占用；可用掩码为 ${n} 位全 1 的集合减去三者并集，枚举可用位并递归，失败即回溯。`,
    codeLines: { py: [8], js: [9] },
    variables: [
      { name: "n", value: String(n), changed: false }
    ],
    visual: maskVisual(n, { cols: 0, d1: 0, d2: 0 }, { r: 0 }),
    invariant: "模板：avail = full & ~(cols|d1|d2)。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0051",
  number: 51,
  order: 62,
  title: "N 皇后",
  difficulty: "困难",
  categoryId: "backtracking",
  estimatedTime: "50~80 分钟",
  signals: ["N 皇后摆放", "列与对角线冲突", "位运算剪枝", "逐行回溯"],
  tags: ["回溯", "剪枝", "位运算"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "graph",
  secondaryVisualizers: ["tree", "hash-map"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0051",
  hrefHot: "problem.html?id=lc0051",
  dataFile: "hot100/data/lc0051.js",
  oneLiner: "逐行放皇后，用列、主对角、副对角三个约束集合做 O(1) 冲突判定，冲突即剪枝、无解即回溯。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：在 n×n 的棋盘上放 n 个皇后，要求任意两个皇后不在同一行、同一列，也不在同一条对角线上。返回至少一个合法摆法（也可以返回全部摆法）。</p><p>关键观察：每行恰好一个皇后，所以可以逐行放置，把指数级的“任意格子组合”压成每行选一列；冲突只需检查列 c、主对角线 r-c、副对角线 r+c 三个值是否出现过。</p>",
    examples: [
      {
        input: "4",
        output: "[[1,3,0,2], [2,0,3,1]]",
        explanation: "4×4 棋盘有两个解，每行一个皇后，数组元素是列号。"
      },
      {
        input: "1",
        output: "[[0]]",
        explanation: "1×1 棋盘唯一摆法：皇后放在 (0,0)。"
      },
      {
        input: "2",
        output: "[]",
        explanation: "2×2 与 3×3 都无解，返回空数组。"
      }
    ],
    constraints: [
      "1 ≤ n ≤ 6（教学演示上限）：搜索树随 n 指数增长，限制 n 才能把过程放进 120 帧内。",
      "皇后必须放在不同行：逐行放置天然满足，无需额外集合。",
      "不同列：用列集合/位掩码拦截。",
      "不同对角线：主对角 r-c、副对角 r+c 各一个集合/掩码。"
    ],
    terms: [
      "主对角线：r-c 为常数，从左上到右下。",
      "副对角线：r+c 为常数，从右上到左下。",
      "剪枝：冲突节点不再向下搜索。",
      "位掩码：用整数的二进制位表示集合。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“放置 + 所有约束 + 求方案”是回溯：每行做一次选择，选完递归，失败撤销。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>已放皇后两两不冲突；每行恰好一个。放置 (r,c) 时只需检查 c、r-c、r+c 是否已被占用。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>三个 Set 最容易写；想更快用三个整数掩码，并集、取反、移位一步到位。</p>"
  ],

  analogyHtml:
    "<p>生活类比：在剧院安排 n 位贵宾坐 n 排座位，要求任意两人不同排（天然）、不同列、也不在同一斜线上。你一排一排安排，每排先看哪些位置被前面的人“视线”覆盖，再挑一个空位；挑错导致后面坐不下，就请上一位换座位。</p><ul><li>视线覆盖 = 列 + 两条对角线。</li><li>换座位 = 回溯撤销。</li></ul><p>配合第 1 张交互图观察被攻击格与三个集合。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力枚举所有格子组合</div><div class=\"compare-body\"><ul><li>从 n² 个格子选 n 个，数量是组合数级别。</li><li>每种都检查两两冲突，重复且大量无效。</li><li>允许同行同列的摆放完全没必要枚举。</li></ul><div class=\"compare-highlight\">冗余来源：没有利用“每行恰好一个”的结构。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 逐行回溯 + 三集合</div><div class=\"compare-body\"><ul><li>第 r 行只选一列，搜索空间变成 n^n 再剪枝。</li><li>冲突判定 O(1)：三个集合各查一次。</li><li>找到解即返回，或继续收集全部解。</li></ul><div class=\"compare-highlight\">优化依据：同行约束被结构消除，列与对角线只需常数时间判定。</div></div></div>",

  insightHtml:
    "<p>状态定义：dfs(r) 表示前 r 行已放好且互不冲突，cols、diag1、diag2 记录攻击范围。转移：枚举第 r 行的列 c；若 c、r-c、r+c 都空闲就放入并递归 r+1，返回后撤销。</p><p>终止：r===n 得到一个解；所有列都失败则本行返回 false，交给上一层换列。为什么只需三个集合：同行由逐行放置排除，剩下正好是列、主对角、副对角三种攻击。</p>",

  proofHtml:
    "<p>初始化：空棋盘，前 0 行不冲突，集合为空。</p><p>保持：每次只在三个集合都空闲时放置，因此新皇后不与任何已放皇后同行（不同行）、同列或同对角线；放入后把对应的 c、r-c、r+c 加入集合，恰好覆盖它的攻击范围。</p><p>终止与完备：若到达 r=n，n 个皇后两两不冲突，是合法解。若某行全部失败，撤销后尝试同行的下一列；所有分支都试完仍无解，说明确实无解。每个合法解都对应某个分支，所以不会漏解。</p>",

  walkthroughHtml:
    "<ol><li>n=4，初始 queens=[-1,-1,-1,-1]，三个集合为空。</li><li>第 0 行 c=0：安全，放 (0,0)，cols={0}，diag1={0}，diag2={0}。</li><li>第 1 行 c=0 列冲突、c=1 主对角冲突（1-1=0），c=2 安全，放 (1,2)。</li><li>第 2 行 c=0 列冲突、c=1 副对角冲突（2+1=3=1+2）、c=2 列冲突、c=3 主对角冲突（2-3=-1=1-2）→ 整行无解，回溯。</li><li>第 1 行换 c=3，放 (1,3)；第 2 行 c=1 安全，放 (2,1)；第 3 行 c=0 列冲突、c=1 列冲突、c=2 主对角冲突（3-2=1=2-1）、c=3 列冲突 → 再回溯。</li><li>第 2 行 c=2 主对角冲突（2-2=0=0-0）、c=3 列冲突，回溯到第 1 行；第 1 行也用尽，回溯到第 0 行。</li><li>第 0 行换到 c=1：第 1 行 c=3、第 2 行 c=0、第 3 行 c=2 全部安全，得到解 [1,3,0,2]。</li><li>n=2 时两种首行选择都无法完成，返回空。</li></ol>",

  complexity: {
    time: "O(n!)",
    space: "O(n)",
    best: "O(n)：沿着第一个解一路放到底时每行只成功一次",
    worst: "O(n!)：大量剪枝前的分支仍可能指数级",
    amortized: "不适用：没有均摊结构",
    reason: "第 r 行最多有 n-r 个有效列，路径数上界是 n!；额外空间是递归深度 n、queens 数组与三个集合/掩码。",
    prerequisites: ["回溯", "集合或位运算", "对角线编号"],
    signals: ["放置方案", "冲突剪枝", "逐行回溯"]
  },

  figures: [
    {
      id: "fig-51-board",
      title: "N 皇后棋盘与三条冲突线",
      instruction: "点击热点查看被攻击格、三个约束集合与回溯位置，切换视角对比棋盘和集合。",
      caption: "以 4×4、已放 (0,1) 与 (1,3) 为例：第 2 行的 c=2、c=3 都已被攻击。",
      svgModes: [
        {
          id: "board",
          label: "棋盘视角：被攻击格",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="N 皇后棋盘">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">4×4 棋盘：Q 在 (0,1) 与 (1,3)，× 为被攻击格</text>
<g>
<rect x="180" y="70" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="207" y="104" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="234" y="70" width="54" height="54" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="261" y="104" text-anchor="middle" font-size="20" fill="var(--text-primary)">♛</text>
<rect x="288" y="70" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="315" y="104" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="342" y="70" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="369" y="104" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="180" y="124" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="207" y="158" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="234" y="124" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="261" y="158" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="288" y="124" width="54" height="54" fill="var(--bg-surface)" stroke="var(--border-color)"/>
<text x="315" y="158" text-anchor="middle" font-size="18" fill="var(--text-secondary)">·</text>
<rect x="342" y="124" width="54" height="54" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="369" y="158" text-anchor="middle" font-size="20" fill="var(--text-primary)">♛</text>
<rect x="180" y="178" width="54" height="54" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="207" y="212" text-anchor="middle" font-size="18" fill="var(--text-primary)">×</text>
<rect x="234" y="178" width="54" height="54" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="261" y="212" text-anchor="middle" font-size="18" fill="var(--text-primary)">×</text>
<rect x="288" y="178" width="54" height="54" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="315" y="212" text-anchor="middle" font-size="18" fill="var(--text-primary)">×</text>
<rect x="342" y="178" width="54" height="54" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="369" y="212" text-anchor="middle" font-size="18" fill="var(--text-primary)">×</text>
</g>
<g class="diagram-hotspot" data-hotspot="queen-a" tabindex="0" role="button">
<rect x="440" y="70" width="280" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="580" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">皇后 A：(0,1)</text>
<text x="580" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">列 1 · 主对角 -1 · 副对角 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="queen-b" tabindex="0" role="button">
<rect x="440" y="140" width="280" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="580" y="164" text-anchor="middle" font-size="12" fill="var(--text-primary)">皇后 B：(1,3)</text>
<text x="580" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">列 3 · 主对角 -2 · 副对角 4</text>
</g>
<g class="diagram-hotspot" data-hotspot="attack-col" tabindex="0" role="button">
<rect x="440" y="210" width="280" height="60" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="580" y="234" text-anchor="middle" font-size="12" fill="var(--text-primary)">列攻击：c=1 与 c=3</text>
<text x="580" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">第 2 行的 c=3 被列 3 拦截</text>
</g>
<g class="diagram-hotspot" data-hotspot="attack-diag" tabindex="0" role="button">
<rect x="440" y="280" width="280" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="580" y="302" text-anchor="middle" font-size="12" fill="var(--text-primary)">对角攻击：r-c 与 r+c</text>
<text x="580" y="320" text-anchor="middle" font-size="10" fill="var(--text-secondary)">第 2 行的 c=2 命中 r+c=4</text>
</g>
</svg>`,
          hotspots: [
            { id: "queen-a", title: "皇后 A", detail: "位于 (0,1)：它占据列 1、主对角 r-c=-1、副对角 r+c=1；之后任何一行只要命中这三个值之一就不能放，这就是三个集合的全部含义。", relatedFrame: "trace" },
            { id: "queen-b", title: "皇后 B", detail: "位于 (1,3)：列 3、主对角 -2、副对角 4；它与 A 的行差 1、列差 2，所以互不攻击，说明两个皇后可以同时存在，集合中会同时保留两组值。", relatedFrame: "trace" },
            { id: "attack-col", title: "列攻击", detail: "第 2 行尝试 c=3 时命中 B 的列 3，被 cols 集合拦截；尝试 c=1 时命中 A 的列 1，同样被拦截，这就是列集合在每一行都要查询的作用。", relatedFrame: "trace" },
            { id: "attack-diag", title: "对角攻击", detail: "第 2 行 c=2：r+c=4 命中 B 的副对角 4；c=3：r-c=-1 命中 A 的主对角 -1。两条对角线方向不同，因此必须分别用 r-c、r+c 两个集合记录，不能合并。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "sets",
          label: "集合视角：三种约束",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三集合视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">放置 (0,1) 与 (1,3) 后的三个集合</text>
<g class="diagram-hotspot" data-hotspot="cols" tabindex="0" role="button">
<rect x="40" y="70" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="94" text-anchor="middle" font-size="12" fill="var(--text-primary)">cols = {1, 3}</text>
<text x="380" y="114" text-anchor="middle" font-size="10" fill="var(--text-secondary)">同列攻击：每行最多一个，加入列号即可</text>
</g>
<g class="diagram-hotspot" data-hotspot="d1" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">diag1 = {-1, -2}（r - c）</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">主对角线：从左上到右下，差值相同</text>
</g>
<g class="diagram-hotspot" data-hotspot="d2" tabindex="0" role="button">
<rect x="40" y="214" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">diag2 = {1, 4}（r + c）</text>
<text x="380" y="258" text-anchor="middle" font-size="10" fill="var(--text-secondary)">副对角线：从右上到左下，和相同</text>
</g>
<g class="diagram-hotspot" data-hotspot="union" tabindex="0" role="button">
<rect x="40" y="286" width="680" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="314" text-anchor="middle" font-size="12" fill="var(--text-primary)">(r,c) 安全 ⇔ c ∉ cols 且 r-c ∉ diag1 且 r+c ∉ diag2</text>
</g>
</svg>`,
          hotspots: [
            { id: "cols", title: "列集合", detail: "每个皇后贡献一个列号，集合大小等于已放皇后数；检查 c 是否存在即可 O(1) 判断同列冲突，撤销时删除对应列号。", relatedFrame: "trace" },
            { id: "d1", title: "主对角集合", detail: "同一条主对角线上的格子 r-c 相同，所以只存差值；两个皇后若差值相同，必然在同一条斜线上，无需比较坐标。", relatedFrame: "trace" },
            { id: "d2", title: "副对角集合", detail: "同一条副对角线上的格子 r+c 相同；它与 r-c 恰好覆盖两条方向的斜线，加上列就完整覆盖了所有攻击方式。", relatedFrame: "trace" },
            { id: "union", title: "安全判定", detail: "三个条件同时不成立才安全；任一命中就冲突。这个判定只做三次哈希查询，是整个回溯最核心的 O(1) 操作。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "逐格暴力：n^n 组合",
        afterLabel: "逐行 + 三集合剪枝",
        sliderLabel: "对比滑杆：拖动查看搜索空间如何缩小",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"暴力\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">4 皇后：4^4 = 256 种逐格组合</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">允许同行同列，绝大多数立即冲突</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">还要两两检查 4 个皇后</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"剪枝\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">逐行 + 剪枝：少得多的节点</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">每行只选一列，冲突 O(1) 判定</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">4 皇后只需尝试几十次</text></svg>"
      }
    },
    {
      id: "fig-51-tree-mask",
      title: "决策树与位运算剪枝",
      instruction: "切换视角查看决策树和位掩码，点击热点理解剪枝与移位。",
      caption: "以 n=4 为例：决策树只展开安全节点；位掩码用整数同时表示三个集合。",
      svgModes: [
        {
          id: "tree",
          label: "决策树视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="N 皇后决策树">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">逐行展开：Q 为放置，× 为剪枝</text>
<g>
<rect x="330" y="62" width="100" height="30" rx="7" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="380" y="82" text-anchor="middle" font-size="11" fill="var(--text-primary)">根 r=0</text>
<rect x="120" y="120" width="100" height="30" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="170" y="140" text-anchor="middle" font-size="11" fill="var(--text-primary)">Q (0,1)</text>
<rect x="240" y="120" width="100" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="290" y="140" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (0,0)</text>
<rect x="360" y="120" width="100" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="410" y="140" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (0,2)</text>
<rect x="480" y="120" width="100" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="530" y="140" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (0,3)</text>
<rect x="120" y="180" width="100" height="30" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="170" y="200" text-anchor="middle" font-size="11" fill="var(--text-primary)">Q (1,3)</text>
<rect x="20" y="180" width="90" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="65" y="200" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (1,0)</text>
<rect x="230" y="180" width="90" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="275" y="200" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (1,1)</text>
<rect x="120" y="240" width="100" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="170" y="260" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (2,2)</text>
<rect x="240" y="240" width="100" height="30" rx="7" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="290" y="260" text-anchor="middle" font-size="11" fill="var(--text-primary)">× (2,3)</text>
<rect x="360" y="240" width="100" height="30" rx="7" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/><text x="410" y="260" text-anchor="middle" font-size="11" fill="var(--text-primary)">Q (2,0)</text>
</g>
<g class="diagram-hotspot" data-hotspot="root" tabindex="0" role="button">
<rect x="560" y="70" width="160" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="640" y="92" text-anchor="middle" font-size="11" fill="var(--text-primary)">根：第 0 行</text>
<text x="640" y="110" text-anchor="middle" font-size="9" fill="var(--text-secondary)">4 个孩子逐一尝试</text>
</g>
<g class="diagram-hotspot" data-hotspot="safe" tabindex="0" role="button">
<rect x="560" y="132" width="160" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="640" y="154" text-anchor="middle" font-size="11" fill="var(--text-primary)">安全：继续递归</text>
<text x="640" y="172" text-anchor="middle" font-size="9" fill="var(--text-secondary)">Q 节点向下生长</text>
</g>
<g class="diagram-hotspot" data-hotspot="pruned" tabindex="0" role="button">
<rect x="560" y="194" width="160" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="640" y="216" text-anchor="middle" font-size="11" fill="var(--text-primary)">冲突：标红剪枝</text>
<text x="640" y="234" text-anchor="middle" font-size="9" fill="var(--text-secondary)">× 节点不再展开</text>
</g>
<g class="diagram-hotspot" data-hotspot="undo" tabindex="0" role="button">
<rect x="560" y="256" width="160" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
<text x="640" y="278" text-anchor="middle" font-size="11" fill="var(--text-primary)">无解：回溯撤销</text>
<text x="640" y="296" text-anchor="middle" font-size="9" fill="var(--text-secondary)">返回父节点换列</text>
</g>
</svg>`,
          hotspots: [
            { id: "root", title: "根节点", detail: "根代表第 0 行尚未放置；它最多有 n 个孩子，每个孩子对应一列。树的第一层就已经把“同行”排除掉了，所以后面无需再检查行冲突。", relatedFrame: "contrast" },
            { id: "safe", title: "安全节点", detail: "与路径上所有祖先都不冲突的孩子保留下来并继续向下；路径本身就是一组合法放置，树的深度就是已放皇后数，走到第 n 层就是解。", relatedFrame: "contrast" },
            { id: "pruned", title: "剪枝节点", detail: "任一祖先与它同列或同对角线就标红：该节点以下整棵子树都不可能产生解，直接省掉，红色越多说明剪枝越有效。", relatedFrame: "contrast" },
            { id: "undo", title: "回溯", detail: "某个节点子树搜完仍无解，就回到父节点尝试下一个兄弟；树形图上的“变红”表示这条路径已被放弃。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "bitmask",
          label: "位掩码视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="位掩码">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">n=4：每一位是一列，1 表示被占用</text>
<g class="diagram-hotspot" data-hotspot="cols-mask" tabindex="0" role="button">
<rect x="40" y="70" width="680" height="54" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="92" text-anchor="middle" font-size="12" fill="var(--text-primary)">cols = 1010₂：列 1、3 被占</text>
<text x="380" y="112" text-anchor="middle" font-size="10" fill="var(--text-secondary)">最低位是最左列 c=0</text>
</g>
<g class="diagram-hotspot" data-hotspot="d1-mask" tabindex="0" role="button">
<rect x="40" y="138" width="680" height="54" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="160" text-anchor="middle" font-size="12" fill="var(--text-primary)">d1 = 0110₂：下一行左移一位</text>
<text x="380" y="180" text-anchor="middle" font-size="10" fill="var(--text-secondary)">主对角 r-c 随行号增加而减 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="d2-mask" tabindex="0" role="button">
<rect x="40" y="206" width="680" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="228" text-anchor="middle" font-size="12" fill="var(--text-primary)">d2 = 0101₂：下一行右移一位</text>
<text x="380" y="248" text-anchor="middle" font-size="10" fill="var(--text-secondary)">副对角 r+c 随行号增加而加 1</text>
</g>
<g class="diagram-hotspot" data-hotspot="avail" tabindex="0" role="button">
<rect x="40" y="274" width="680" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="296" text-anchor="middle" font-size="12" fill="var(--text-primary)">avail = full &amp; ~(cols | d1 | d2)</text>
<text x="380" y="316" text-anchor="middle" font-size="10" fill="var(--text-secondary)">一次按位运算得到整行所有可用列</text>
</g>
</svg>`,
          hotspots: [
            { id: "cols-mask", title: "列掩码", detail: "第 i 位为 1 表示第 i 列已被占；放置 (r,c) 就是 cols |= 1<<c，检查就是 cols & (1<<c) 是否为 0。一个整数就代替了整个列集合，且位运算比哈希更快。", relatedFrame: "variant" },
            { id: "d1-mask", title: "主对角掩码", detail: "从第 r 行到第 r+1 行，同一条主对角线的位编号增加 1，所以递归时整体左移一位；这就是 (d1 | bit) << 1 的来历，也是三条掩码里唯一左移的。", relatedFrame: "variant" },
            { id: "d2-mask", title: "副对角掩码", detail: "副对角 r+c 随行号增加，位编号相对减 1，所以递归时整体右移一位；两条对角线方向相反，移位方向也相反。", relatedFrame: "variant" },
            { id: "avail", title: "可用掩码", detail: "full 限制在 n 位内，取反后与三者交集为 0 的位置就是可用列；枚举最低位可用 bit 即可逐个尝试，一次位运算处理整行。", relatedFrame: "variant" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-board",
      title: "主解法 trace：棋盘 + 三集合回溯",
      kind: "trace",
      visualizerType: "graph",
      summary:
        "该场景用 graph 网格逐帧展示完整回溯：尝试每列、检查三个集合、放置、递归、撤销。与决策树对照场景相比，它直接显示棋盘攻击格和集合状态，并在冲突与放置时各提出一个预测问题。",
      presets: [
        { label: "常规：4 皇后", value: "4", explanation: "常规用例，最终得到第一个解 [1,3,0,2]。" },
        { label: "边界：1 皇后", value: "1", explanation: "边界用例，1×1 棋盘直接放置 (0,0)。" },
        { label: "反直觉：2 皇后无解", value: "2", explanation: "反直觉用例，两种首行选择都无法完成，最终返回空。" }
      ],
      inputHint: {
        hint: "输入格式：整数 n（也可以写 n=4）",
        placeholder: "例如: 4",
        example: "4",
        limits: "n 为 1~6 的整数；空串、小数、负数、超过 6 都返回 ok:false。"
      },
      parseInput: parseLc0051Input,
      code: {
        py: "def solve_n_queens(n):\n    res = []\n    queens = [-1] * n\n    cols, diag1, diag2 = set(), set(), set()\n\n    def dfs(r):\n        if r == n:\n            res.append(queens[:])\n            return True\n        for c in range(n):\n            if c in cols or (r - c) in diag1 or (r + c) in diag2:\n                continue\n            queens[r] = c\n            cols.add(c); diag1.add(r - c); diag2.add(r + c)\n            if dfs(r + 1):\n                return True\n            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c)\n            queens[r] = -1\n        return False\n\n    dfs(0)\n    return res",
        js: "function solveNQueens(n) {\n  const res = [];\n  const queens = Array(n).fill(-1);\n  const cols = new Set();\n  const diag1 = new Set();\n  const diag2 = new Set();\n  const dfs = (r) => {\n    if (r === n) {\n      res.push(queens.slice());\n      return true;\n    }\n    for (let c = 0; c < n; c += 1) {\n      if (cols.has(c) || diag1.has(r - c) || diag2.has(r + c)) {\n        continue;\n      }\n      queens[r] = c;\n      cols.add(c);\n      diag1.add(r - c);\n      diag2.add(r + c);\n      if (dfs(r + 1)) {\n        return true;\n      }\n      cols.delete(c);\n      diag1.delete(r - c);\n      diag2.delete(r + c);\n      queens[r] = -1;\n    }\n    return false;\n  };\n  dfs(0);\n  return res;\n}"
      },
      lineNotes: {
        py: {
          "2": "收集解，找到第一个即可提前返回。",
          "3": "queens[r] 记录第 r 行列号。",
          "4": "三个约束集合。",
          "6": "按行递归。",
          "7": "放满 n 行即解。",
          "9": "提前结束搜索。",
          "10": "枚举本行所有列。",
          "11": "任一集合命中即冲突。",
          "13": "放置并记录。",
          "14": "更新攻击范围。",
          "15": "递归下一行。",
          "17": "失败则撤销。",
          "18": "恢复棋盘。"
        },
        js: {
          "3": "queens 初值 -1。",
          "4": "列集合。",
          "5": "主对角集合。",
          "6": "副对角集合。",
          "8": "dfs 闭包访问外部状态。",
          "9": "终止条件。",
          "10": "复制答案。",
          "13": "冲突检查。",
          "16": "放置。",
          "17": "更新列。",
          "18": "更新主对角。",
          "19": "更新副对角。",
          "20": "递归。",
          "23": "撤销列。",
          "24": "撤销主对角。",
          "25": "撤销副对角。",
          "26": "恢复棋盘。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：已放皇后两两不冲突，且每行恰好一个。",
      quizPromptCount: 2,
      ariaLabel: "N 皇后动画舞台：棋盘网格、攻击格、皇后标记与三集合侧栏同步。"
    },
    {
      id: "scene-contrast-tree",
      title: "对照：决策树视角看剪枝",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "该场景用 tree 渲染器把搜索过程画成决策树：安全孩子向下生长，冲突孩子标红剪掉，回溯节点变红。它与棋盘 trace 是同一算法的不同视角，突出“剪枝发生在哪一层”。",
      presets: [
        { label: "常规：4 皇后", value: "4", explanation: "常规用例，树中能看到多次剪枝后到达解。" },
        { label: "边界：1 皇后", value: "1", explanation: "边界用例，树只有根和一个 Q 孩子。" },
        { label: "反直觉：2 皇后无解", value: "2", explanation: "反直觉用例，全部孩子都被剪，树没有解叶。" }
      ],
      inputHint: {
        hint: "输入格式：整数 n",
        placeholder: "例如: 4",
        example: "4",
        limits: "n 为 1~6 的整数；非法输入返回 ok:false。"
      },
      parseInput: parseLc0051Input,
      code: {
        py: "def count_n_queens(n):\n    count = 0\n    cols, diag1, diag2 = set(), set(), set()\n\n    def dfs(r):\n        nonlocal count\n        if r == n:\n            count += 1\n            return\n        for c in range(n):\n            if c in cols or (r - c) in diag1 or (r + c) in diag2:\n                continue\n            cols.add(c); diag1.add(r - c); diag2.add(r + c)\n            dfs(r + 1)\n            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c)\n\n    dfs(0)\n    return count",
        js: "function countNQueens(n) {\n  let count = 0;\n  const cols = new Set();\n  const diag1 = new Set();\n  const diag2 = new Set();\n  const dfs = (r) => {\n    if (r === n) {\n      count += 1;\n      return;\n    }\n    for (let c = 0; c < n; c += 1) {\n      if (cols.has(c) || diag1.has(r - c) || diag2.has(r + c)) {\n        continue;\n      }\n      cols.add(c);\n      diag1.add(r - c);\n      diag2.add(r + c);\n      dfs(r + 1);\n      cols.delete(c);\n      diag1.delete(r - c);\n      diag2.delete(r + c);\n    }\n  };\n  dfs(0);\n  return count;\n}"
      },
      lineNotes: {
        py: {
          "2": "计数所有解。",
          "3": "三个集合。",
          "6": "nonlocal 修改外层计数。",
          "7": "到达叶子计数加一。",
          "11": "冲突孩子不展开。",
          "14": "递归下一行。",
          "15": "撤销后尝试兄弟。"
        },
        js: {
          "2": "计数器。",
          "3": "列集合。",
          "6": "按行递归。",
          "7": "叶子。",
          "8": "计数。",
          "12": "冲突跳过。",
          "17": "递归。",
          "18": "撤销。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：树中每个节点对应一条无冲突的放置序列。",
      quizPromptCount: 1,
      ariaLabel: "N 皇后决策树舞台：Q 节点、剪枝红节点与统计侧栏同步。"
    },
    {
      id: "scene-variant-bitmask",
      title: "变式：位运算掩码剪枝",
      kind: "variant",
      visualizerType: "hash-map",
      summary:
        "该场景用 hash-map 展示三个位掩码桶（列、主对角、副对角）与可用掩码，演示位运算版本的回溯。与三集合 trace 相比，它用整数和移位代替哈希集合，判定同样是 O(1)，常数更小。",
      presets: [
        { label: "常规：4 皇后", value: "4", explanation: "常规用例，掩码逐行更新后得到解。" },
        { label: "边界：1 皇后", value: "1", explanation: "边界用例，full=1，唯一一位可用。" },
        { label: "反直觉：2 皇后无解", value: "2", explanation: "反直觉用例，掩码全被占用后回溯。" }
      ],
      inputHint: {
        hint: "输入格式：整数 n",
        placeholder: "例如: 4",
        example: "4",
        limits: "n 为 1~6 的整数；非法输入返回 ok:false。"
      },
      parseInput: parseLc0051Input,
      code: {
        py: "def solve_bitmask(n):\n    full = (1 << n) - 1\n    queens = [-1] * n\n    found = False\n\n    def dfs(r, cols, d1, d2):\n        nonlocal found\n        if r == n:\n            found = True\n            return\n        avail = full & ~(cols | d1 | d2)\n        for c in range(n):\n            bit = 1 << c\n            if not (avail & bit):\n                continue\n            queens[r] = c\n            dfs(r + 1, cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1)\n            if found:\n                return\n            queens[r] = -1\n\n    dfs(0, 0, 0, 0)\n    return queens if found else []",
        js: "function solveBitmask(n) {\n  const full = (1 << n) - 1;\n  const queens = Array(n).fill(-1);\n  let found = false;\n  const dfs = (r, cols, d1, d2) => {\n    if (r === n) {\n      found = true;\n      return;\n    }\n    const avail = full & ~(cols | d1 | d2);\n    for (let c = 0; c < n; c += 1) {\n      const bit = 1 << c;\n      if (!(avail & bit)) continue;\n      queens[r] = c;\n      dfs(r + 1, cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1);\n      if (found) return;\n      queens[r] = -1;\n    }\n  };\n  dfs(0, 0, 0, 0);\n  return found ? queens : [];\n}"
      },
      lineNotes: {
        py: {
          "2": "n 位全 1 的掩码。",
          "3": "记录列号。",
          "8": "到达 n 行即成功。",
          "11": "三条约束的并集取反，得到可用列。",
          "13": "逐个检查每一位。",
          "15": "该位被占用就跳过。",
          "17": "递归时三条掩码分别更新。",
          "18": "找到解提前返回。",
          "20": "失败恢复。"
        },
        js: {
          "2": "full 限制低 n 位。",
          "5": "dfs 接收三个掩码。",
          "9": "可用掩码。",
          "11": "取单个位。",
          "12": "不可用跳过。",
          "14": "递归传入更新后的掩码。",
          "15": "成功后返回。",
          "16": "否则恢复。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText: "不变量：三个掩码恰好编码已放皇后的攻击范围。",
      quizPromptCount: 1,
      ariaLabel: "位掩码动画舞台：三个掩码桶、探测路径与可用位侧栏同步。"
    }
  ],

  pitfalls: [
    {
      title: "只检查列，忘记两条对角线",
      badHtml: "<p>错误做法：只用 cols 判断冲突。</p>",
      goodHtml: "<p>正确做法：同时检查 r-c 与 r+c 两个集合或掩码。</p>",
      badCode: "if (cols.has(c)) continue;",
      goodCode: "if (cols.has(c) || diag1.has(r - c) || diag2.has(r + c)) continue;",
      why: "皇后还攻击斜线；只查列会把 [0,1] 这样的非法摆法当成解。"
    },
    {
      title: "回溯时忘记删除集合元素",
      badHtml: "<p>错误做法：递归返回后不 remove。</p>",
      goodHtml: "<p>正确做法：三个集合与 queens[r] 全部恢复。</p>",
      badCode: "dfs(r + 1); // 没有撤销",
      goodCode: "dfs(r + 1);\ncols.delete(c);\ndiag1.delete(r - c);\ndiag2.delete(r + c);",
      why: "不撤销会让后续分支误以为位置仍被占用，漏掉大量解。"
    },
    {
      title: "位运算移位方向写反",
      badHtml: "<p>错误做法：递归时 d1 右移、d2 左移。</p>",
      goodHtml: "<p>正确做法：(d1 | bit) &lt;&lt; 1，(d2 | bit) &gt;&gt; 1。</p>",
      badCode: "dfs(r + 1, cols | bit, (d1 | bit) >> 1, (d2 | bit) << 1);",
      goodCode: "dfs(r + 1, cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1);",
      why: "主对角 r-c 在下一行加 1（位左移），副对角 r+c 在下一行加 1（位编号相对减 1，位右移）。"
    }
  ],

  interview: [
    {
      question: "为什么每行只放一个皇后就能覆盖所有解？",
      answer:
        "n 个皇后放在 n 行中，若有两个同行就违反规则；所以合法解必然每行恰好一个。逐行放置既排除了同行冲突，又把搜索空间从格子组合降为每行选一列。",
      followUp: "如果棋盘是 m×n 且 m≠n，最多能放几个皇后？"
    },
    {
      question: "三集合与位掩码的复杂度一样吗？",
      answer:
        "渐进复杂度一样，都是 O(n!) 最坏、O(n) 空间；位掩码用整数位运算代替哈希集合，常数更小，但可读性稍差。面试可先写集合版，再提位运算优化。",
      followUp: "为什么位掩码在 n 较大时优势更明显？"
    },
    {
      question: "如果要求返回所有解，代码怎么改？",
      answer:
        "把“找到就 return true”改成到达叶子时收集并 return（继续搜索），递归返回后始终撤销。时间复杂度上界不变，但实际访问节点更多，因为不能提前结束。",
      followUp: "n=8 时共有多少个解？"
    }
  ],

  quiz: [
    {
      question: "N 皇后中主对角线的编号是？",
      options: ["r - c", "r + c", "r * c"],
      answerIndex: 0,
      explanation: "同一条主对角线 r-c 相同，副对角线 r+c 相同。"
    },
    {
      question: "4 皇后共有多少个解？",
      options: ["2", "1", "4"],
      answerIndex: 0,
      explanation: "[1,3,0,2] 与 [2,0,3,1] 两个。"
    },
    {
      question: "位掩码版本中可用掩码怎么算？",
      options: ["full & ~(cols | d1 | d2)", "cols & d1 & d2", "full | cols"],
      answerIndex: 0,
      explanation: "三条约束取并集，再取反与 full 相交。"
    },
    {
      question: "递归进入下一行时，主对角掩码如何变化？",
      options: ["左移一位", "右移一位", "保持不变"],
      answerIndex: 0,
      explanation: "r-c 在下一行加 1，对应位编号加 1，即左移。"
    }
  ],

  relatedProblems: [
    { id: "lc0131", reason: "同为回溯 + 剪枝：一个在字符串上切分，一个在棋盘上放置。" },
    { id: "lc0046", reason: "全排列也是“选择-递归-撤销”的模板，可与 N 皇后的 used 标记对照。" }
  ],
  relatedTopicIds: ["14-backtracking"]
};

export default PROBLEM_DATA;
