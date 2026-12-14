/* ==========================================================================
   lc0131.js — LeetCode Hot 100 内容模块（分割回文串）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：回溯枚举回文切分；对照：回文区间 DP 预处理
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_LEN = 12;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析 "aab" / ["a","a","b"] / "[a,b]"；空串、非法字符、超长都返回温和中文错误。 */
function parseLc0131Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入由小写字母组成的字符串，例如：aab" };
    }
    let s;
    if (Array.isArray(raw)) {
      if (!raw.every((ch) => typeof ch === "string" && ch.length === 1)) {
        return { ok: false, error: "数组输入必须是单个字符组成的数组，例如 [\"a\",\"a\",\"b\"]。" };
      }
      s = raw.join("");
    } else {
      s = String(raw).trim();
      if (s === "") {
        return { ok: false, error: "输入不能为空，请输入小写字母串，例如：aab" };
      }
      if (s.length > 200) {
        return { ok: false, error: `输入过长：演示最多支持 ${MAX_LEN} 个字符，请精简后再试。` };
      }
      s = s.replace(/^["']|["']$/g, "");
      if (s.startsWith("[") && s.endsWith("]")) {
        const inner = s.slice(1, -1).trim();
        if (inner === "") {
          return { ok: false, error: "数组为空，请至少输入 1 个字符。" };
        }
        const parts = inner.split(",").map((p) => p.trim().replace(/^["']|["']$/g, ""));
        if (parts.some((p) => p.length !== 1)) {
          return { ok: false, error: "数组元素必须是单个字符，例如 [a,b,a]。" };
        }
        s = parts.join("");
      }
    }
    if (!/^[a-z]+$/.test(s)) {
      return { ok: false, error: `“${s}” 含非法字符：只支持小写字母 a~z。` };
    }
    if (s.length > MAX_LEN) {
      return { ok: false, error: `长度 ${s.length} 超过演示上限 ${MAX_LEN}，请缩短后再试。` };
    }
    return { ok: true, data: { s } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请输入小写字母串，例如：aab" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** tree 载荷：当前切分路径 + 本次尝试的回文段/非回文段。 */
function treeVisual(path, attempt, sidePanel, answers) {
  const nodes = [
    { id: "root", label: "起点", parentId: null, side: "child", state: "done", badge: "i=0" }
  ];
  path.forEach((seg, index) => {
    nodes.push({
      id: "p" + index,
      label: seg.text,
      parentId: index === 0 ? "root" : "p" + (index - 1),
      side: "child",
      state: "active",
      badge: `[${seg.start},${seg.end}]`
    });
  });
  if (attempt) {
    nodes.push({
      id: "try",
      label: attempt.text,
      parentId: path.length ? "p" + (path.length - 1) : "root",
      side: "child",
      state: attempt.pal ? "swap" : "error",
      badge: attempt.pal ? `[${attempt.start},${attempt.end}] 回文` : `[${attempt.start},${attempt.end}] 非回文`
    });
  }
  const panel = sidePanel || [];
  if (answers && answers.length) {
    panel.push({ title: "已收集答案", items: answers.map((a) => a.join(" | ")) });
  }
  return { type: "tree", nodes, sidePanel: panel };
}

/** matrix-dp 载荷：回文区间表，当前格高亮并画出 dp[i+1][j-1] 依赖。 */
function dpVisual(s, dp, opts) {
  const o = opts || {};
  const n = s.length;
  const chars = s.split("");
  const cells = [];
  for (let r = 0; r < n; r += 1) {
    const row = [];
    for (let c = 0; c < n; c += 1) {
      let value = "";
      let state = "idle";
      if (c >= r) {
        value = dp[r][c] ? "T" : "F";
        state = dp[r][c] ? "done" : "idle";
      }
      if (r === o.i && c === o.j) state = "active";
      if (o.justFilled && r === o.i && c === o.j) state = dp[r][c] ? "swap" : "error";
      row.push({ value, state });
    }
    cells.push(row);
  }
  const payload = {
    type: "matrix-dp",
    colHeaders: chars.map((ch, i) => `${i}:${ch}`),
    rowHeaders: chars.map((ch, i) => `${i}:${ch}`),
    cells,
    formulaText: o.formula || "dp[i][j] = s[i]==s[j] && (区间长度≤2 || dp[i+1][j-1])"
  };
  if (Number.isInteger(o.i) && Number.isInteger(o.j)) {
    payload.currentCell = { row: o.i, col: o.j };
    if (o.i + 1 <= o.j - 1) {
      payload.dependencies = [{ row: o.i + 1, col: o.j - 1, label: "dp[i+1][j-1]" }];
    }
  }
  return payload;
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const s = data.s;
  const n = s.length;
  const steps = [];
  const path = [];
  const answers = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const isPal = (a, b) => {
    while (a < b) {
      if (s[a] !== s[b]) return false;
      a += 1;
      b -= 1;
    }
    return true;
  };

  push({
    title: `初始化：s="${s}"，长度 n=${n}`,
    description: `要把 "${s}" 切成若干段，使每段都是回文；空串不需要切分，长度为 1 的段天然是回文，所以搜索从下标 0 开始逐段选右端点。`,
    codeLines: { py: [2, 3], js: [2, 3, 4] },
    variables: [
      { name: "s", value: s, changed: true },
      { name: "n", value: String(n), changed: true }
    ],
    visual: treeVisual(path, null, [{ title: "当前路径", items: ["（空）"] }, { title: "答案数", items: ["0"] }], answers),
    invariant: "不变量：路径中每一段都已经是回文，且首尾相接覆盖 s[0, start)。"
  });

  const dfs = (start) => {
    if (steps.length >= MAX_STEPS) return;
    push({
      title: `进入 dfs(start=${start})`,
      description:
        start === n
          ? `start=${n} 已经到达末尾，说明整串都被回文段覆盖，当前路径是一组合法答案。`
          : `从下标 ${start} 开始选下一段；需要尝试所有右端点 end ∈ [${start}, ${n - 1}]，只保留 s[${start}..end] 为回文的分支。`,
      codeLines: { py: [12, 13], js: [13, 14] },
      variables: [
        { name: "start", value: String(start), changed: true },
        { name: "路径长度", value: String(path.length), changed: true }
      ],
      visual: treeVisual(path, null, [{ title: "当前路径", items: path.map((p) => p.text) }, { title: "答案数", items: [String(answers.length)] }], answers),
      invariant: `不变量：路径覆盖 s[0, ${start})，且每段都是回文。`
    });

    if (start === n) {
      answers.push(path.map((p) => p.text));
      push({
        title: `找到一个答案：${path.map((p) => p.text).join(" | ")}`,
        description: `路径恰好覆盖全部 ${n} 个字符，共 ${path.length} 段，每段都是回文；把它加入结果，然后回溯尝试其他切法。`,
        codeLines: { py: [14, 15], js: [15, 16] },
        variables: [
          { name: "答案数", value: String(answers.length), changed: true },
          { name: "当前答案", value: path.map((p) => p.text).join("|"), changed: true }
        ],
        visual: treeVisual(path, null, [{ title: "当前路径", items: path.map((p) => p.text) }, { title: "答案数", items: [String(answers.length)] }], answers),
        invariant: "不变量：答案列表中的每一项都是完整的回文切分。"
      });
      return;
    }

    for (let end = start; end < n; end += 1) {
      const piece = s.slice(start, end + 1);
      const pal = isPal(start, end);
      push({
        title: `检查 s[${start}..${end}] = "${piece}"：${pal ? "是回文" : "不是回文"}`,
        description: pal
          ? `"${piece}" 正着读与反着读相同，可以作为下一段；若选它，下一层从 ${end + 1} 开始。`
          : `"${piece}" 不是回文：首尾 s[${start}]="${s[start]}" 与 s[${end}]="${s[end]}" 不同（或内部不匹配），整条分支都不可能产生合法切分，直接跳过。`,
        codeLines: { py: [16, 17, 18], js: [18, 19] },
        variables: [
          { name: "start", value: String(start), changed: false },
          { name: "end", value: String(end), changed: true },
          { name: "片段", value: piece, changed: true },
          { name: "回文", value: pal ? "true" : "false", changed: true }
        ],
        visual: treeVisual(path, { text: piece, start, end, pal }, [{ title: "当前路径", items: path.map((p) => p.text) }, { title: "答案数", items: [String(answers.length)] }], answers),
        invariant: pal ? `不变量："${piece}" 满足回文，可安全加入路径。` : "不变量：非回文分支被剪掉，不会进入递归。",
        quizPrompt: quizPlaced || !pal
          ? undefined
          : {
              question: `选中回文段 s[${start}..${end}] 后，下一层递归从哪个下标开始？`,
              options: [`end + 1 = ${end + 1}`, `end = ${end}`, `start + 1 = ${start + 1}`],
              answerIndex: 0,
              explanation: `这一段覆盖到 ${end}，下一段必须从 ${end + 1} 开始，否则会重叠或重复。`
            }
      });
      if (pal) quizPlaced = true;

      if (!pal) continue;

      path.push({ text: piece, start, end });
      push({
        title: `选择 "${piece}"，路径：[${path.map((p) => p.text).join(", ")}]`,
        description: `把 "${piece}" 压入路径，已覆盖 s[0, ${end + 1})，共 ${end + 1} 个字符；递归进入 dfs(${end + 1}) 继续找下一段。`,
        codeLines: { py: [19, 20], js: [20, 21] },
        variables: [
          { name: "路径", value: path.map((p) => p.text).join("|"), changed: true },
          { name: "下一层", value: String(end + 1), changed: true }
        ],
        visual: treeVisual(path, null, [{ title: "当前路径", items: path.map((p) => p.text) }, { title: "答案数", items: [String(answers.length)] }], answers),
        invariant: `不变量：路径覆盖 s[0, ${end + 1})，每一段都是回文。`
      });

      dfs(end + 1);

      path.pop();
      push({
        title: `撤销 "${piece}"，回到 start=${start}`,
        description: `dfs(${end + 1}) 的所有分支都已尝试完，弹出 "${piece}" 恢复现场；路径变回 [${path.map((p) => p.text).join(", ")}]，继续尝试 end=${end + 1}。`,
        codeLines: { py: [21], js: [22] },
        variables: [
          { name: "路径", value: path.map((p) => p.text).join("|") || "（空）", changed: true },
          { name: "start", value: String(start), changed: false }
        ],
        visual: treeVisual(path, null, [{ title: "当前路径", items: path.length ? path.map((p) => p.text) : ["（空）"] }, { title: "答案数", items: [String(answers.length)] }], answers),
        invariant: "不变量：撤销后路径与进入本层时完全一致。"
      });
    }

    push({
      title: `离开 dfs(start=${start})`,
      description: `从 ${start} 出发的所有右端点 ${start}~${n - 1} 都已尝试，回文分支全部探索完；返回到上一层继续尝试其他切分。`,
      codeLines: { py: [12], js: [13] },
      variables: [
        { name: "start", value: String(start), changed: false },
        { name: "答案数", value: String(answers.length), changed: false }
      ],
      visual: treeVisual(path, null, [{ title: "当前路径", items: path.length ? path.map((p) => p.text) : ["（空）"] }, { title: "答案数", items: [String(answers.length)] }], answers),
      invariant: "不变量：本层所有分支处理完毕，状态已恢复。"
    });
  };

  dfs(0);

  push({
    title: `搜索结束：共 ${answers.length} 种切分`,
    description: `所有回文切分都已枚举，共 ${answers.length} 种：${answers.map((a) => a.join("|")).join("；")}；决策树的每个节点只在回文成立时向下生长。`,
    codeLines: { py: [23, 24], js: [25, 26] },
    variables: [
      { name: "答案数", value: String(answers.length), changed: true }
    ],
    visual: treeVisual([], null, [{ title: "全部答案", items: answers.map((a) => a.join(" | ")) }], answers),
    invariant: "终止：所有合法切分都被访问且只访问一次。"
  });

  push({
    title: "剪枝效果：只走回文分支",
    description: `长度为 ${n} 的字符串最多有 2^(n-1) = ${n > 0 ? 2 ** (n - 1) : 1} 种切分方式，但只有回文段能继续；非回文分支在“检查”帧就被跳过，搜索量因此大幅下降。`,
    codeLines: { py: [17, 18], js: [19] },
    variables: [
      { name: "理论上限", value: String(2 ** Math.max(0, n - 1)), changed: false },
      { name: "实际答案", value: String(answers.length), changed: true }
    ],
    visual: treeVisual([], null, [{ title: "答案数", items: [String(answers.length)] }], answers),
    invariant: "剪枝不改变答案集合，只减少无效节点。"
  });

  push({
    title: "复杂度回顾",
    description: `最坏情况下每个位置都可切，搜索树规模是指数级 O(n × 2^n)，答案本身最多也有 2^(n-1) 个；本演示限制 n≤${MAX_LEN}，正是为了在 ${MAX_STEPS} 帧内可控。`,
    codeLines: { py: [24], js: [26] },
    variables: [
      { name: "时间", value: "O(n·2^n)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: treeVisual([], null, [{ title: "答案数", items: [String(answers.length)] }], answers),
    invariant: "空间来自递归深度 n 与路径长度 n，结果集不计入算法空间。"
  });

  return steps;
}

/* ------------------------------ 对照：回文 DP ------------------------------ */

function contrastGenerateSteps(data) {
  const s = data.s;
  const n = s.length;
  const dp = Array.from({ length: n }, () => Array(n).fill(false));
  const steps = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：n=${n} 的回文表`,
    description: `dp[i][j] 表示 s[i..j] 是否为回文（0 ≤ i ≤ j ≤ ${n - 1}）；先全部置 false，再按区间长度 1 到 ${n} 从小到大填写，保证长区间依赖的短区间已经算好。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true }
    ],
    visual: dpVisual(s, dp, { formula: "dp[i][j]：s[i..j] 是否回文，按长度递增填写" }),
    invariant: "不变量：填到长度 L 时，所有长度小于 L 的区间已经正确。"
  });

  push({
    title: "填表顺序：长度 1 → n",
    description: `长度为 1 的区间一定是回文；长度为 2 只看两个字符是否相等；更长区间在首尾相等时依赖内部区间 dp[i+1][j-1]，所以必须按长度递增。`,
    codeLines: { py: [4, 5], js: [4, 5] },
    variables: [
      { name: "length", value: "1", changed: true }
    ],
    visual: dpVisual(s, dp, { formula: "先短后长：dp[i+1][j-1] 一定比 dp[i][j] 先算" }),
    invariant: "不变量：依赖的区间长度总比当前小 2。"
  });

  for (let length = 1; length <= n; length += 1) {
    for (let i = 0; i + length - 1 < n; i += 1) {
      const j = i + length - 1;
      const same = s[i] === s[j];
      push({
        title: `检查区间 [${i}, ${j}]："${s.slice(i, j + 1)}"，length=${length}`,
        description: `首字符 s[${i}]="${s[i]}"，尾字符 s[${j}]="${s[j]}"，${same ? "相同" : "不同"}；${length <= 2 ? `长度 ${length} ≤ 2，不需要看内部。` : `长度 ${length} > 2，还要看内部 dp[${i + 1}][${j - 1}]。`}`,
        codeLines: { py: [6, 7, 8], js: [6, 7, 8] },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "首尾相同", value: same ? "true" : "false", changed: true }
        ],
        visual: dpVisual(s, dp, { i, j, formula: `dp[${i}][${j}] 依赖首尾字符${length > 2 ? `与 dp[${i + 1}][${j - 1}]` : ""}` }),
        invariant: `不变量：区间 [${i}, ${j}] 的内部已全部算好。`,
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `区间 [${i}, ${j}] 长度 ${length}，s[${i}] 与 s[${j}] ${same ? "相同" : "不同"}，dp[${i}][${j}] 应该是？`,
              options: [same ? "继续看内部（或长度≤2 时为 true）" : "一定是 false", "一定是 true", "与内部无关"],
              answerIndex: 0,
              explanation: same ? "首尾相同才有希望，短区间直接 true，长区间还要内部也回文。" : "首尾不同，无论内部如何都不可能是回文。"
            }
      });
      quizPlaced = true;

      if (length <= 2) {
        dp[i][j] = same;
      } else {
        dp[i][j] = same && dp[i + 1][j - 1];
      }
      push({
        title: `写表 dp[${i}][${j}] = ${dp[i][j] ? "true" : "false"}`,
        description:
          length <= 2
            ? `长度 ${length} ≤ 2：首尾${same ? "相同" : "不同"}，所以 dp[${i}][${j}] = ${dp[i][j]}。`
            : `首尾${same ? "相同" : "不同"}，内部 dp[${i + 1}][${j - 1}] = ${dp[i + 1][j - 1]}，所以 dp[${i}][${j}] = ${dp[i][j]}。`,
        codeLines: { py: [8, 9, 10, 11], js: [8, 9, 10, 11] },
        variables: [
          { name: "dp[i][j]", value: dp[i][j] ? "true" : "false", changed: true }
        ],
        visual: dpVisual(s, dp, { i, j, justFilled: true, formula: `dp[${i}][${j}] = ${dp[i][j]}` }),
        invariant: `不变量：dp[${i}][${j}] 已写入且不会再改。`
      });
    }
  }

  push({
    title: "回文表完成",
    description: `所有 ${(n * (n + 1)) / 2} 个有效区间都填好了；之后回溯时判断 s[i..j] 是否回文只需 O(1) 查表，把每次判定的 O(n) 降到 O(1)。`,
    codeLines: { py: [12], js: [15] },
    variables: [
      { name: "有效区间数", value: String((n * (n + 1)) / 2), changed: true }
    ],
    visual: dpVisual(s, dp, { formula: "所有区间已填完，可 O(1) 查询" }),
    invariant: "不变量：表内每个值都与真实回文判定一致。"
  });

  push({
    title: "与中心扩展对照",
    description: `同一个表也可以由中心扩展得到：以每个字符（奇数）或每对相邻字符（偶数）为中心向两边扩，扩到的区间都是回文，共 2n-1 个中心。`,
    codeLines: { py: [6, 7], js: [6, 7] },
    variables: [
      { name: "中心数", value: String(2 * n - 1), changed: true }
    ],
    visual: dpVisual(s, dp, { formula: "中心扩展：2n-1 个中心，每个最多扩 n 层" }),
    invariant: "两种做法都能得到完整的回文信息。"
  });

  push({
    title: "查询示例：O(1) 判定",
    description: `例如回溯想判断 s[0..${Math.min(2, n - 1)}] 是否回文，只需读 dp[0][${Math.min(2, n - 1)}] = ${dp[0][Math.min(2, n - 1)] ? "true" : "false"}，不必再逐字符比较；区间越长，这种查询节省越多。`,
    codeLines: { py: [12], js: [15] },
    variables: [
      { name: "查询区间", value: `[0, ${Math.min(2, n - 1)}]`, changed: true },
      { name: "查表结果", value: dp[0][Math.min(2, n - 1)] ? "true" : "false", changed: true }
    ],
    visual: dpVisual(s, dp, { formula: "查询 dp[i][j] 是 O(1)" }),
    invariant: "查询不修改表，任意区间可反复读取。"
  });

  push({
    title: "复杂度回顾",
    description: `填表两层循环 O(n²) 时间、O(n²) 空间；中心扩展是 O(n²) 时间、O(1) 额外空间但要重新判定；回溯场景配合本表可把判定降到 O(1)。`,
    codeLines: { py: [4, 5], js: [4, 5] },
    variables: [
      { name: "时间", value: "O(n²)", changed: false },
      { name: "空间", value: "O(n²)", changed: false }
    ],
    visual: dpVisual(s, dp, { formula: "时间 O(n²)，空间 O(n²)" }),
    invariant: "总结：用空间换 O(1) 查询，适合回溯反复判定。"
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0131",
  number: 131,
  order: 61,
  title: "分割回文串",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["分割回文", "回文判定", "DP 预处理", "剪枝"],
  tags: ["回溯", "动态规划", "字符串"],
  relatedTopicIds: ["14-backtracking", "16-dp"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["matrix-dp"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0131",
  hrefHot: "problem.html?id=lc0131",
  dataFile: "hot100/data/lc0131.js",
  oneLiner: "在决策树上逐段选回文：能切成回文才递归，切不动就撤销；DP 预处理可把回文判定降到 O(1)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个只含小写字母的字符串 s，请把它切成若干连续子串，使每一段都是回文（正着读和反着读一样）。返回所有可能的切分方案，顺序不限。</p><p>这题是典型的“枚举 + 剪枝”：每个位置都可以作为下一段的右端点，但只有当前段是回文时才值得继续递归；否则后面的切分再漂亮也无法弥补当前段的非法。</p>",
    examples: [
      {
        input: "aab",
        output: "[[\"a\",\"a\",\"b\"], [\"aa\",\"b\"]]",
        explanation: "两种切法：a|a|b 与 aa|b，每段都是回文。"
      },
      {
        input: "a",
        output: "[[\"a\"]]",
        explanation: "单字符只有一种切法。"
      },
      {
        input: "ab",
        output: "[[\"a\",\"b\"]]",
        explanation: "ab 不是回文，只能切成 a|b。"
      }
    ],
    constraints: [
      "1 ≤ s.length ≤ 12（教学演示上限）：切分方案最坏指数增长，限制长度才能保证动画可控。",
      "s 仅由小写英文字母组成：字符集小，回文判定只比较首尾。",
      "返回所有方案：结果集本身可能指数级，算法空间不计结果集。",
      "每段非空：右端点 end 至少等于 start，不允许切出空串。"
    ],
    terms: [
      "回文：正读反读相同的字符串。",
      "切分点：相邻两段之间的位置。",
      "决策树：每个节点代表“已选的一段”，孩子代表下一段。",
      "剪枝：当前段不是回文时不再递归。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“返回所有方案”就是回溯：路径是已选的回文段，选择是下一段的右端点，终止条件是覆盖到末尾。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>路径始终覆盖 s[0, start) 且每段都是回文；只有 s[start..end] 为回文时才递归到 end+1，否则直接跳过。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用 path 数组加 push/pop 维护路径；若判定开销大，再用二维 DP 预处理回文表，把每次判定降到 O(1)。</p>"
  ],

  analogyHtml:
    "<p>生活类比：把一条彩带剪成若干段，要求每段的花纹左右对称。你从最左端开始试剪：剪下一小段先看是否对称，不对称就换长一点的剪法；对称才继续剪剩下的部分，剪坏了就接回去重剪。</p><ul><li>每次“剪”= 选一个回文段。</li><li>每次“接回”= 撤销。</li><li>剪到末尾 = 收集一个答案。</li></ul><p>配合第 1 张交互图观察路径的生长与撤销。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 先枚举所有切分再筛选</div><div class=\"compare-body\"><ul><li>n 个字符之间有 n-1 个切分点，共 2^(n-1) 种切法。</li><li>每种都整段检查回文，最坏 O(n·2^n)。</li><li>绝大多数切法在很早就不合法，却被完整生成。</li></ul><div class=\"compare-highlight\">冗余来源：先枚举再筛选，等于把已失败的前缀反复展开。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 回溯 + 回文剪枝</div><div class=\"compare-body\"><ul><li>只在该段是回文时才递归。</li><li>非回文分支立刻停止，不再展开。</li><li>可配合 DP 预处理 O(1) 判定。</li></ul><div class=\"compare-highlight\">优化依据：回文性质对前缀封闭失败——当前段不成立，整条分支都不可能成立。</div></div></div>",

  insightHtml:
    "<p>状态定义：dfs(start) 表示“s[0, start) 已经切成合法回文段”，path 保存这些段。转移：对 end 从 start 到 n-1，若 s[start..end] 是回文，则 path.push 后递归 dfs(end+1)，返回后 path.pop。</p><p>终止：start === n 时路径覆盖全串，收集答案。为什么正确：每次递归都保证新段与前缀不重叠且回文，所以任何被收集的路径都是合法切分；反过来任何合法切分都能被这条枚举路径访问到。</p>",

  proofHtml:
    "<p>初始化：start=0、path 为空，覆盖空前缀，条件空洞成立。</p><p>保持：进入 dfs(start) 时，path 覆盖 s[0, start) 且每段回文；循环只选择 s[start..end] 为回文的分支，压入后覆盖 s[0, end+1)，不变量继续成立。非回文分支被跳过，不会产出非法答案。</p><p>终止：start=n 时收集答案后返回；所有 end 尝试完也返回。每个合法切分对应树中唯一一条从根到“末尾节点”的路径，因此答案不重不漏。递归深度不超过 n，搜索有限，必然结束。</p>",

  walkthroughHtml:
    "<ol><li>s=\"aab\"，从 dfs(0) 开始。</li><li>end=0：段 \"a\" 是回文 → 选入，dfs(1)。</li><li>dfs(1) 中 end=1：段 \"a\" 回文 → 选入，dfs(2)。</li><li>dfs(2) 中 end=2：段 \"b\" 回文 → 选入，dfs(3)=末尾，收集 [a,a,b]。</li><li>撤销 \"b\"、撤销 \"a\"，回到 dfs(1) 尝试 end=2：段 \"ab\" 非回文，跳过。</li><li>回到 dfs(0) 尝试 end=1：段 \"aa\" 回文 → 选入，dfs(2)：段 \"b\" → 收集 [aa,b]。</li><li>end=2：段 \"aab\" 非回文，跳过。最终两种答案。</li></ol>",

  complexity: {
    time: "最坏 O(n·2^n)",
    space: "O(n)（不含结果集）",
    best: "O(n)：全部字符相同且只走最深的一条时也要枚举所有切分，最好情况并不低",
    worst: "指数级：每个位置都可切时，搜索树节点数指数增长",
    amortized: "不适用：没有均摊结构",
    reason: "每个切分点都可能被选中或不被选中，路径最多 2^(n-1) 条；每条路径复制与回文判定带来 n 的因子。额外空间是递归深度与 path 长度，最多 n。",
    prerequisites: ["回溯", "回文判定", "区间 DP"],
    signals: ["返回所有方案", "回文", "剪枝"]
  },

  figures: [
    {
      id: "fig-131-tree",
      title: "回溯决策树：选段、递归、撤销",
      instruction: "点击热点查看决策树的每个动作，切换视角观察切分点与路径的对应关系。",
      caption: "以 s=\"aab\" 为例：路径 a → a → b 与 aa → b 是仅有的两条合法切分。",
      svgModes: [
        {
          id: "tree",
          label: "决策树视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="回溯决策树">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "aab" 的决策树（只画回文分支）</text>
<g>
<rect x="320" y="62" width="120" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
<text x="380" y="84" text-anchor="middle" font-size="12" fill="var(--text-primary)">start=0</text>
<rect x="140" y="130" width="120" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="200" y="152" text-anchor="middle" font-size="12" fill="var(--text-primary)">"a" [0,0]</text>
<rect x="500" y="130" width="120" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="560" y="152" text-anchor="middle" font-size="12" fill="var(--text-primary)">"aa" [0,1]</text>
<rect x="80" y="198" width="120" height="34" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="140" y="220" text-anchor="middle" font-size="12" fill="var(--text-primary)">"a" [1,1]</text>
<rect x="500" y="198" width="120" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
<text x="560" y="220" text-anchor="middle" font-size="12" fill="var(--text-primary)">"b" [2,2]</text>
<rect x="40" y="266" width="150" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
<text x="115" y="288" text-anchor="middle" font-size="12" fill="var(--text-primary)">"b" [2,2] ✓</text>
</g>
<g class="diagram-hotspot" data-hotspot="choose" tabindex="0" role="button">
<rect x="40" y="40" width="180" height="40" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
<text x="130" y="64" text-anchor="middle" font-size="11" fill="var(--text-primary)">选择：push 回文段</text>
</g>
<g class="diagram-hotspot" data-hotspot="recurse" tabindex="0" role="button">
<rect x="240" y="40" width="180" height="40" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
<text x="330" y="64" text-anchor="middle" font-size="11" fill="var(--text-primary)">递归：dfs(end+1)</text>
</g>
<g class="diagram-hotspot" data-hotspot="undo" tabindex="0" role="button">
<rect x="440" y="40" width="180" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
<text x="530" y="64" text-anchor="middle" font-size="11" fill="var(--text-primary)">撤销：path.pop()</text>
</g>
<g class="diagram-hotspot" data-hotspot="prune" tabindex="0" role="button">
<rect x="640" y="40" width="80" height="40" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
<text x="680" y="64" text-anchor="middle" font-size="11" fill="var(--text-primary)">剪枝</text>
</g>
</svg>`,
          hotspots: [
            { id: "choose", title: "选择", detail: "当前段 s[start..end] 是回文才把它压入 path；选择后已覆盖长度变成 end+1，下一层的起点随之前移，路径始终是“不重叠的前缀覆盖”。", relatedFrame: "trace" },
            { id: "recurse", title: "递归", detail: "递归进入 dfs(end+1)，只处理剩余后缀；因为前面已确定是合法回文，子问题只需要关心 s[end+1..n-1] 能否继续切分，互不干扰。", relatedFrame: "trace" },
            { id: "undo", title: "撤销", detail: "子树搜索完后 path.pop() 恢复现场，才能尝试同一个 start 的其他 end；撤销保证各分支互不影响，是回溯正确性的关键。", relatedFrame: "trace" },
            { id: "prune", title: "剪枝", detail: "若 s[start..end] 不是回文，整条分支都不会产生合法答案，直接 continue；这一剪枝不改变答案集合，只删掉注定失败的节点。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "cuts",
          label: "切分点视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="切分点视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="52" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "aab"：3 个字符、2 个切分点</text>
<g>
<rect x="160" y="90" width="140" height="64" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="230" y="130" text-anchor="middle" font-size="22" fill="var(--text-primary)">a</text>
<rect x="310" y="90" width="140" height="64" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="380" y="130" text-anchor="middle" font-size="22" fill="var(--text-primary)">a</text>
<rect x="460" y="90" width="140" height="64" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="530" y="130" text-anchor="middle" font-size="22" fill="var(--text-primary)">b</text>
</g>
<g class="diagram-hotspot" data-hotspot="cut1" tabindex="0" role="button">
<rect x="60" y="190" width="310" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="215" y="214" text-anchor="middle" font-size="12" fill="var(--text-primary)">切分点 1：a | ab</text>
<text x="215" y="234" text-anchor="middle" font-size="10" fill="var(--text-secondary)">右侧 ab 非回文，分支失败</text>
</g>
<g class="diagram-hotspot" data-hotspot="cut2" tabindex="0" role="button">
<rect x="390" y="190" width="310" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="545" y="214" text-anchor="middle" font-size="12" fill="var(--text-primary)">切分点 2：aa | b</text>
<text x="545" y="234" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两侧都是回文，成功</text>
</g>
<g class="diagram-hotspot" data-hotspot="both" tabindex="0" role="button">
<rect x="60" y="266" width="310" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="215" y="290" text-anchor="middle" font-size="12" fill="var(--text-primary)">两个切分点都用：a | a | b</text>
<text x="215" y="310" text-anchor="middle" font-size="10" fill="var(--text-secondary)">每一段都是回文，成功</text>
</g>
<g class="diagram-hotspot" data-hotspot="none" tabindex="0" role="button">
<rect x="390" y="266" width="310" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="545" y="290" text-anchor="middle" font-size="12" fill="var(--text-primary)">一个都不用：aab</text>
<text x="545" y="310" text-anchor="middle" font-size="10" fill="var(--text-secondary)">aab 不是回文，失败</text>
</g>
</svg>`,
          hotspots: [
            { id: "cut1", title: "切分点 1", detail: "在 a 与 ab 之间切：左段 a 是回文，但右段 ab 不是，无法继续，所以这条切法失败；决策树会在检查 ab 时剪枝，这也说明切分点必须让左右两段都成立。", relatedFrame: "trace" },
            { id: "cut2", title: "切分点 2", detail: "在 aa 与 b 之间切：aa 与 b 都是回文，两段都合法，是一条成功答案；这正是 aa|b 成为答案的原因，也是切分点落在两段边界上的直观体现。", relatedFrame: "trace" },
            { id: "both", title: "两个都用", detail: "两个切分点都切：a、a、b 三段都是回文，也是一条成功答案；同一字符串可以对应多条路径，答案因此是列表。", relatedFrame: "trace" },
            { id: "none", title: "一个都不用", detail: "不切：整串 aab 不是回文，失败；枚举 2 个切分点的 4 种组合后，只有 2 种成功，与答案数一致，所以“不切”也必须被检查。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "先枚举全部切分",
        afterLabel: "回文剪枝后",
        sliderLabel: "对比滑杆：拖动查看搜索范围如何缩小",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"全部切分\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">aab：2^(3-1) = 4 种切分</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">a|a|b，a|ab，aa|b，aab</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">其中 2 种含非回文段被淘汰</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"剪枝后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">只走回文分支：2 条答案</text><text x=\"380\" y=\"182\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">a|a|b 与 aa|b</text><text x=\"380\" y=\"212\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">非回文前缀不再展开子树</text></svg>"
      }
    },
    {
      id: "fig-131-dp",
      title: "回文 DP 表：区间依赖 dp[i+1][j-1]",
      instruction: "切换视角查看区间 DP 与中心扩展，点击热点理解填表顺序与依赖方向。",
      caption: "以 s=\"abba\" 为例：dp[0][3] 依赖 dp[1][2]，两者都为 true。",
      svgModes: [
        {
          id: "dp",
          label: "区间 DP 视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="回文区间 DP">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">dp[i][j]：s[i..j] 是否回文（上三角）</text>
<g>
<rect x="150" y="70" width="52" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="176" y="95" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
<rect x="206" y="70" width="52" height="40" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="232" y="95" text-anchor="middle" font-size="12" fill="var(--text-primary)">F</text>
<rect x="262" y="70" width="52" height="40" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="288" y="95" text-anchor="middle" font-size="12" fill="var(--text-primary)">F</text>
<rect x="318" y="70" width="52" height="40" rx="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="344" y="95" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
<rect x="206" y="114" width="52" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="232" y="139" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
<rect x="262" y="114" width="52" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="288" y="139" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
<rect x="318" y="114" width="52" height="40" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="344" y="139" text-anchor="middle" font-size="12" fill="var(--text-primary)">F</text>
<rect x="262" y="158" width="52" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="288" y="183" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
<rect x="318" y="158" width="52" height="40" rx="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="344" y="183" text-anchor="middle" font-size="12" fill="var(--text-primary)">F</text>
<rect x="318" y="202" width="52" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="344" y="227" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
</g>
<g class="diagram-hotspot" data-hotspot="base" tabindex="0" role="button">
<rect x="40" y="262" width="330" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">长度 1：dp[i][i] = true</text>
<text x="205" y="306" text-anchor="middle" font-size="10" fill="var(--text-secondary)">长度 2：只看首尾是否相等</text>
</g>
<g class="diagram-hotspot" data-hotspot="dep" tabindex="0" role="button">
<rect x="390" y="262" width="330" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">长度 ≥3：依赖内层 dp[i+1][j-1]</text>
<text x="555" y="306" text-anchor="middle" font-size="10" fill="var(--text-secondary)">所以必须按长度递增填表</text>
</g>
<g class="diagram-hotspot" data-hotspot="eq" tabindex="0" role="button">
<rect x="40" y="70" width="90" height="40" rx="6" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
<text x="85" y="95" text-anchor="middle" font-size="11" fill="var(--text-primary)">s[i]==s[j]</text>
</g>
<g class="diagram-hotspot" data-hotspot="inner" tabindex="0" role="button">
<rect x="262" y="158" width="52" height="40" rx="6" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="288" y="183" text-anchor="middle" font-size="12" fill="var(--text-primary)">T</text>
</g>
</svg>`,
          hotspots: [
            { id: "base", title: "基础区间", detail: "长度 1 一定是回文；长度 2 只需首尾相等。它们是整个表的基石，长度更长的区间最终都会递归到这两类。", relatedFrame: "contrast" },
            { id: "dep", title: "依赖方向", detail: "dp[i][j] 依赖更短的 dp[i+1][j-1]：行下标变大、列下标变小，所以在表里是“右下方向”。按长度递增填表，保证依赖先算，不会读到还没写的格子。", relatedFrame: "contrast" },
            { id: "eq", title: "首尾相等", detail: "s[i] 与 s[j] 不等时 dp[i][j] 必为 false，无需看内部；这是唯一可以在 O(1) 内直接否决的条件，也是填表时的第一层判断，优先级最高。", relatedFrame: "contrast" },
            { id: "inner", title: "内部回文", detail: "首尾相等还不够，内部 dp[i+1][j-1] 也必须为真，例如 abca 首尾都是 a，但内部 bc 不是回文，整体仍不是，所以第二层判断不可省。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "center",
          label: "中心扩展视角",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="中心扩展">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="50" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "abba"：2n-1 = 7 个中心</text>
<g>
<rect x="170" y="86" width="70" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="205" y="118" text-anchor="middle" font-size="18" fill="var(--text-primary)">a</text>
<rect x="245" y="86" width="70" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="280" y="118" text-anchor="middle" font-size="18" fill="var(--text-primary)">b</text>
<rect x="320" y="86" width="70" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="355" y="118" text-anchor="middle" font-size="18" fill="var(--text-primary)">b</text>
<rect x="395" y="86" width="70" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/><text x="430" y="118" text-anchor="middle" font-size="18" fill="var(--text-primary)">a</text>
</g>
<g class="diagram-hotspot" data-hotspot="odd" tabindex="0" role="button">
<rect x="40" y="180" width="330" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">奇数中心：字符本身（4 个）</text>
<text x="205" y="226" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例如以 b 为中心扩出 "bb"、"abba"</text>
</g>
<g class="diagram-hotspot" data-hotspot="even" tabindex="0" role="button">
<rect x="390" y="180" width="330" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="555" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">偶数中心：相邻字符之间（3 个）</text>
<text x="555" y="226" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例如 b|b 向两边扩出 "abba"</text>
</g>
<g class="diagram-hotspot" data-hotspot="expand" tabindex="0" role="button">
<rect x="40" y="264" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-primary)">每次比较 s[l] 与 s[r]，相等就 l--、r++</text>
<text x="380" y="308" text-anchor="middle" font-size="10" fill="var(--text-secondary)">最坏 O(n²)，但额外空间只有两个指针</text>
</g>
<g class="diagram-hotspot" data-hotspot="tradeoff" tabindex="0" role="button">
<rect x="40" y="180" width="330" height="64" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" style="opacity:0.001"/>
</g>
</svg>`,
          hotspots: [
            { id: "odd", title: "奇数中心", detail: "以每个字符为中心向两边扩，得到所有奇数长度回文；共 n 个中心，例如 b 可以向左右扩出 bb、abba，中心本身也是长度 1 的回文。", relatedFrame: "contrast" },
            { id: "even", title: "偶数中心", detail: "以相邻两个字符之间为中心，得到所有偶数长度回文；共 n-1 个中心，例如 b|b 扩一次就是 bb，再扩一次就是 abba，两次扩展都要首尾相等。", relatedFrame: "contrast" },
            { id: "expand", title: "扩展规则", detail: "左右字符相等就同时外移一步，不等就停；每个中心最多扩 n 层，总时间 O(n²)，但只需要两个指针，额外空间是 O(1)。", relatedFrame: "contrast" },
            { id: "tradeoff", title: "与 DP 取舍", detail: "中心扩展空间 O(1)、实现简单，但回溯时需要重复判定；DP 表 O(n²) 空间换来 O(1) 查询，适合反复判定同一区间的场景。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-backtrack",
      title: "主解法 trace：回溯枚举回文切分",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用 tree 渲染器逐帧展示回溯：尝试右端点、判定回文、压入路径、递归、撤销。与 DP 对照场景相比，它直接产出全部答案，并在第一次选中回文段时提出“下一层从哪开始”的预测问题。",
      presets: [
        { label: "常规：aab", value: "aab", explanation: "常规用例，得到 a|a|b 与 aa|b 两种切分。" },
        { label: "边界：ab", value: "ab", explanation: "边界用例，整串非回文，只能逐字符切。" },
        { label: "反直觉：abba", value: "abba", explanation: "反直觉用例，abba 本身是回文，但还有 a|b|b|a 等多条路径。" }
      ],
      inputHint: {
        hint: "输入格式：小写字母串（也支持字符数组）",
        placeholder: "例如: aab",
        example: "abba",
        limits: "长度 1~12，只含 a~z；空串、大写、数字、超长都返回 ok:false。"
      },
      parseInput: parseLc0131Input,
      code: {
        py: "def partition(s):\n    res, path = [], []\n    n = len(s)\n\n    def is_pal(a, b):\n        while a < b:\n            if s[a] != s[b]:\n                return False\n            a, b = a + 1, b - 1\n        return True\n\n    def dfs(start):\n        if start == n:\n            res.append(path[:])\n            return\n        for end in range(start, n):\n            if not is_pal(start, end):\n                continue\n            path.append(s[start:end + 1])\n            dfs(end + 1)\n            path.pop()\n\n    dfs(0)\n    return res",
        js: "function partition(s) {\n  const res = [];\n  const path = [];\n  const n = s.length;\n  const isPal = (a, b) => {\n    while (a < b) {\n      if (s[a] !== s[b]) return false;\n      a += 1;\n      b -= 1;\n    }\n    return true;\n  };\n  const dfs = (start) => {\n    if (start === n) {\n      res.push(path.slice());\n      return;\n    }\n    for (let end = start; end < n; end += 1) {\n      if (!isPal(start, end)) continue;\n      path.push(s.slice(start, end + 1));\n      dfs(end + 1);\n      path.pop();\n    }\n  };\n  dfs(0);\n  return res;\n}"
      },
      lineNotes: {
        py: {
          "2": "res 收集答案，path 维护当前切分。",
          "3": "缓存长度。",
          "5": "回文判定只比较首尾并向内收缩。",
          "8": "一旦不相等立即返回。",
          "12": "dfs(start) 只关心后缀。",
          "13": "到达末尾即完整切分。",
          "14": "复制路径，避免后续 pop 影响答案。",
          "16": "枚举下一段的右端点。",
          "17": "非回文直接剪枝。",
          "19": "压入当前段。",
          "20": "递归处理剩余后缀。",
          "21": "撤销，恢复现场。"
        },
        js: {
          "2": "答案列表。",
          "3": "当前路径。",
          "5": "双指针回文判定。",
          "7": "不相等提前返回。",
          "14": "终止条件。",
          "15": "slice 复制路径。",
          "18": "枚举右端点。",
          "19": "剪枝。",
          "20": "选择。",
          "21": "递归。",
          "22": "撤销。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：path 覆盖 s[0, start)，每一段都是回文。",
      quizPromptCount: 1,
      ariaLabel: "分割回文串动画舞台：决策树节点、路径徽章与答案侧栏同步。"
    },
    {
      id: "scene-contrast-dp",
      title: "对照：回文区间 DP 预处理",
      kind: "contrast",
      visualizerType: "matrix-dp",
      summary:
        "该场景用 matrix-dp 演示按长度递增填回文表：dp[i][j] 由首尾字符与 dp[i+1][j-1] 决定。它与回溯 trace 形成对照：回溯负责枚举答案，DP 只负责把回文判定从 O(n) 降到 O(1)，两者可以组合使用。",
      presets: [
        { label: "常规：aab", value: "aab", explanation: "常规用例，填满 6 个有效区间。" },
        { label: "边界：a", value: "a", explanation: "边界用例，只有 1 个区间，一步填完。" },
        { label: "反直觉：abba", value: "abba", explanation: "反直觉用例，dp[0][3] 依赖 dp[1][2]，两者都为 true。" }
      ],
      inputHint: {
        hint: "输入格式：小写字母串",
        placeholder: "例如: abba",
        example: "abba",
        limits: "长度 1~12，只含 a~z；空串、非法字符、超长都返回 ok:false。"
      },
      parseInput: parseLc0131Input,
      code: {
        py: "def palindrome_table(s):\n    n = len(s)\n    dp = [[False] * n for _ in range(n)]\n    for length in range(1, n + 1):\n        for i in range(n - length + 1):\n            j = i + length - 1\n            same = s[i] == s[j]\n            if length <= 2:\n                dp[i][j] = same\n            else:\n                dp[i][j] = same and dp[i + 1][j - 1]\n    return dp",
        js: "function palindromeTable(s) {\n  const n = s.length;\n  const dp = Array.from({ length: n }, () => Array(n).fill(false));\n  for (let length = 1; length <= n; length += 1) {\n    for (let i = 0; i + length - 1 < n; i += 1) {\n      const j = i + length - 1;\n      const same = s[i] === s[j];\n      if (length <= 2) {\n        dp[i][j] = same;\n      } else {\n        dp[i][j] = same && dp[i + 1][j - 1];\n      }\n    }\n  }\n  return dp;\n}"
      },
      lineNotes: {
        py: {
          "2": "长度。",
          "3": "二维布尔表，初始全 false。",
          "4": "按区间长度递增。",
          "5": "同一长度下枚举左端点。",
          "6": "右端点由长度推出。",
          "7": "首尾字符是否相同。",
          "8": "长度不超过 2 的特判。",
          "9": "短区间只看首尾。",
          "11": "长区间还要求内部回文。",
          "12": "返回完整表。"
        },
        js: {
          "3": "Array.from 建表，避免共享行引用。",
          "4": "外层长度。",
          "5": "内层左端点。",
          "6": "右端点。",
          "7": "首尾比较。",
          "9": "短区间。",
          "11": "长区间依赖内层。",
          "15": "返回表。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：填到长度 L 时，所有长度小于 L 的区间已经正确。",
      quizPromptCount: 1,
      ariaLabel: "回文 DP 动画舞台：上三角表格、当前区间与依赖箭头同步。"
    }
  ],

  pitfalls: [
    {
      title: "忘记撤销 path.pop()",
      badHtml: "<p>错误做法：递归返回后不弹出当前段。</p>",
      goodHtml: "<p>正确做法：dfs(end+1) 之后立刻 path.pop()。</p>",
      badCode: "path.push(seg);\ndfs(end + 1);\n// 少了 path.pop()",
      goodCode: "path.push(seg);\ndfs(end + 1);\npath.pop();",
      why: "不撤销会让路径不断变长，后续分支看到上一分支的残留，答案重复且错误。"
    },
    {
      title: "空串被当作合法切分",
      badHtml: "<p>错误做法：在循环里允许 end 小于 start，或 start 未到末尾就收集答案。</p>",
      goodHtml: "<p>正确做法：只在 start === n 时收集，右端点从 start 开始。</p>",
      badCode: "if (start >= n) res.push(path.slice()); // 可能提前",
      goodCode: "if (start === n) {\n  res.push(path.slice());\n  return;\n}",
      why: "题目要求每段非空且完整覆盖，提前收集会产生没有覆盖后缀的“半截答案”。"
    },
    {
      title: "答案里存了 path 的引用",
      badHtml: "<p>错误做法：res.push(path)。</p>",
      goodHtml: "<p>正确做法：res.push(path.slice()) 或 path[:]。</p>",
      badCode: "res.push(path);",
      goodCode: "res.push(path.slice());",
      why: "path 是同一个数组，后续 pop 会把已收集的答案也改掉；必须复制快照。"
    }
  ],

  interview: [
    {
      question: "为什么非回文段可以直接剪枝，而不会漏掉答案？",
      answer:
        "任何合法切分的每一段都必须是回文；若当前段非回文，包含它的所有切分都不合法。剪掉的整棵子树本来就不含答案，所以不影响完整性。",
      followUp: "如果允许最多忽略一个非回文段，剪枝要怎么改？"
    },
    {
      question: "如何把回文判定从 O(n) 优化到 O(1)？",
      answer:
        "先用区间 DP 预处理 dp[i][j]，按长度递增填写，dp[i][j] = s[i]==s[j] && (长度≤2 || dp[i+1][j-1])；回溯时直接查表。时间 O(n²) 预处理，空间 O(n²)。",
      followUp: "也可以用中心扩展或 Manacher，各自复杂度如何？"
    },
    {
      question: "最坏时间复杂度为什么是指数级？",
      answer:
        "每个切分点都可能被选中或不选中，理论上最多 2^(n-1) 条路径；即使全是相同字符，答案数量本身就是指数级，输出规模决定了不可能低于它。",
      followUp: "如果只要求返回一种切分，复杂度会变成多少？"
    }
  ],

  quiz: [
    {
      question: "\"aab\" 的回文切分共有几种？",
      options: ["2", "1", "3"],
      answerIndex: 0,
      explanation: "a|a|b 与 aa|b 两种。"
    },
    {
      question: "dp[i][j] 在长度大于 2 时依赖？",
      options: ["dp[i+1][j-1]", "dp[i-1][j+1]", "dp[i][j-1]"],
      answerIndex: 0,
      explanation: "去掉首尾后的内部区间。"
    },
    {
      question: "为什么答案要存 path 的副本？",
      options: ["path 后续会被 pop 修改", "副本更省内存", "题目要求深拷贝"],
      answerIndex: 0,
      explanation: "path 是共享的可变数组，直接存引用会被后续回溯改掉。"
    },
    {
      question: "回溯中 end 的枚举范围是？",
      options: ["start ~ n-1", "0 ~ start", "start+1 ~ n"],
      answerIndex: 0,
      explanation: "下一段从 start 开始，右端点至少是 start，最大到 n-1。"
    }
  ],

  relatedProblems: [
    { id: "lc0005", reason: "最长回文子串同样围绕回文判定与区间 DP，可复用本表。" },
    { id: "lc0079", reason: "同为回溯剪枝题，只是把字符串切分换成了网格路径。" }
  ],
  relatedTopicIds: ["14-backtracking", "16-dp"]
};

export default PROBLEM_DATA;
