/* ==========================================================================
   lc0079.js — LeetCode Hot 100 内容模块（单词搜索）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;
const TRACE_BUDGET = 120;
const SIDE_BUDGET = 78;
const NODE_CAP = 320;

const DIRS = [
  [-1, 0, "上"],
  [1, 0, "下"],
  [0, -1, "左"],
  [0, 1, "右"],
];

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0079Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入棋盘与单词，用竖线分隔，例如：ABCE;SFCS;ADEE | ABCCED" };
    }
    if (s.length > 200) {
      return { ok: false, error: "输入过长：棋盘最多 4×4，单词最多 8 个字母。" };
    }
    const bar = s.indexOf("|");
    if (bar < 0) {
      return { ok: false, error: "缺少竖线：请写成 行1;行2;… | 单词。" };
    }
    const boardPart = s.slice(0, bar).trim();
    const wordPart = s.slice(bar + 1).trim();
    if (!boardPart) {
      return { ok: false, error: "棋盘为空：请至少给出 1 行字母。" };
    }
    if (!wordPart) {
      return { ok: false, error: "单词为空：请在竖线后写要查找的单词。" };
    }
    const rowTexts = boardPart.split(/[;；\n]+/).map((row) => row.trim()).filter((row) => row !== "");
    if (!rowTexts.length) {
      return { ok: false, error: "棋盘为空：请至少给出 1 行字母。" };
    }
    if (rowTexts.length > 4) {
      return { ok: false, error: "最多 4 行，当前有 " + rowTexts.length + " 行。" };
    }
    const board = [];
    for (const rowText of rowTexts) {
      const cells = rowText.replace(/[\s,，]+/g, "").split("");
      if (!cells.length) {
        return { ok: false, error: "存在空行：每行至少 1 个字母。" };
      }
      if (cells.length > 4) {
        return { ok: false, error: "每行最多 4 列，当前有 " + cells.length + " 列。" };
      }
      for (const ch of cells) {
        if (!/[A-Za-z]/.test(ch)) {
          return { ok: false, error: "棋盘只能包含字母，遇到“" + ch + "”。" };
        }
      }
      board.push(cells.map((ch) => ch.toUpperCase()));
    }
    const width = board[0].length;
    for (const row of board) {
      if (row.length !== width) {
        return { ok: false, error: "每行长度必须一致：第一行 " + width + " 列，但有行是 " + row.length + " 列。" };
      }
    }
    const word = wordPart.replace(/[\s,，]+/g, "");
    if (!word) {
      return { ok: false, error: "单词为空：请在竖线后写要查找的单词。" };
    }
    if (!/^[A-Za-z]+$/.test(word)) {
      return { ok: false, error: "单词只能包含字母，请检查是否混入了数字或符号。" };
    }
    if (word.length > 8) {
      return { ok: false, error: "单词最多 8 个字母，当前有 " + word.length + " 个。" };
    }
    return { ok: true, data: { board, word: word.toUpperCase() } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 行;行 | 单词 书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function treeVisual(nodes, panel) {
  return { type: "tree", nodes, sidePanel: panel };
}

function gridVisual(board, path, current, tried, panel) {
  const visited = new Map();
  path.forEach(([r, c], idx) => visited.set(r + "," + c, idx));
  const cells = board.map((row, r) =>
    row.map((ch, c) => {
      const key = r + "," + c;
      let state = "idle";
      if (visited.has(key)) state = "done";
      if (tried === key) state = "swap";
      if (current && current[0] === r && current[1] === c) state = "active";
      return { value: ch, state, label: visited.has(key) ? String(visited.get(key)) : "" };
    })
  );
  return {
    type: "matrix-grid",
    cells,
    path: path.map(([r, c]) => [r, c]),
    rowMarks: board.map((row, r) => ({
      index: r,
      label: "第 " + r + " 行",
      state: current && current[0] === r ? "active" : "idle",
    })),
    colMarks: board[0].map((value, c) => ({
      index: c,
      label: "第 " + c + " 列",
      state: current && current[1] === c ? "active" : "idle",
    })),
    sidePanel: panel || [],
  };
}

/* ------------------------------ 代码 ------------------------------ */

const TRACE_PY = `def exist(board, word):
    rows, cols = len(board), len(board[0])
    visited = set()

    def dfs(r, c, k):
        if k == len(word):
            return True
        if r < 0 or r >= rows or c < 0 or c >= cols:
            return False
        if (r, c) in visited or board[r][c] != word[k]:
            return False
        visited.add((r, c))
        found = (dfs(r + 1, c, k + 1) or dfs(r - 1, c, k + 1)
                 or dfs(r, c + 1, k + 1) or dfs(r, c - 1, k + 1))
        visited.remove((r, c))
        return found

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):
                return True
    return False`;

const TRACE_JS = `function exist(board, word) {
  const rows = board.length;
  const cols = board[0].length;
  const visited = new Set();
  function dfs(r, c, k) {
    if (k === word.length) return true;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
    const key = r + "," + c;
    if (visited.has(key) || board[r][c] !== word[k]) return false;
    visited.add(key);
    const found = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1)
      || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
    visited.delete(key);
    return found;
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (dfs(r, c, 0)) return true;
    }
  }
  return false;
}`;

const CONTRAST_PY = `def exist_greedy(board, word):
    rows, cols = len(board), len(board[0])
    for r in range(rows):
        for c in range(cols):
            if board[r][c] != word[0]:
                continue
            cr, cc = r, c
            used = {(r, c)}
            ok = True
            for k in range(1, len(word)):
                nxt = None
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nr, nc = cr + dr, cc + dc
                    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in used and board[nr][nc] == word[k]:
                        nxt = (nr, nc)
                        break
                if nxt is None:
                    ok = False
                    break
                cr, cc = nxt
                used.add((cr, cc))
            if ok:
                return True
    return False`;

const CONTRAST_JS = `function existGreedy(board, word) {
  const rows = board.length;
  const cols = board[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (board[r][c] !== word[0]) continue;
      let cr = r;
      let cc = c;
      const used = new Set([r + "," + c]);
      let ok = true;
      for (let k = 1; k < word.length; k += 1) {
        let next = null;
        for (const [dr, dc] of dirs) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !used.has(nr + "," + nc) && board[nr][nc] === word[k]) {
            next = [nr, nc];
            break;
          }
        }
        if (!next) {
          ok = false;
          break;
        }
        cr = next[0];
        cc = next[1];
        used.add(cr + "," + cc);
      }
      if (ok) return true;
    }
  }
  return false;
}`;

function lineOf(code, marker) {
  const lines = String(code).split("\n");
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx >= 0 ? idx + 1 : 1;
}

const PY_TOTAL = TRACE_PY.split("\n").length;
const JS_TOTAL = TRACE_JS.split("\n").length;
const PY_SIDE = CONTRAST_PY.split("\n").length;
const JS_SIDE = CONTRAST_JS.split("\n").length;

function clampLine(line, total) {
  return Math.max(1, Math.min(total, line));
}

/* ------------------------------ trace：DFS + visited 回退 ------------------------------ */

function traceGenerateSteps(data) {
  const board = data.board;
  const word = data.word;
  const rows = board.length;
  const cols = board[0].length;
  const steps = [];
  const path = [];
  const visited = new Set();
  let found = false;
  let calls = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= TRACE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const panel = (k, note) => [
    { label: "word", value: word, state: "idle" },
    { label: "k", value: k + " / " + word.length, state: "active" },
    { label: "路径", value: path.length ? path.map(([r, c]) => board[r][c]).join("→") : "（空）", state: "done" },
    { label: "结论", value: found ? "已找到" : note || "搜索中", state: found ? "done" : "idle" },
  ];

  push({
    title: "初始化：" + rows + "×" + cols + " 棋盘，查找 " + word,
    description:
      "棋盘是 " + rows + " 行 × " + cols + " 列，单词 " + word + " 有 " + word.length + " 个字母；从每个格子出发尝试匹配 word[0]，visited 用来防止同一格在同一路径中被重复使用。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "def exist"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "visited = set"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "function exist"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "const visited"), JS_TOTAL)],
    },
    variables: [
      { name: "rows", value: String(rows), changed: true },
      { name: "cols", value: String(cols), changed: true },
      { name: "word", value: word, changed: true },
    ],
    visual: gridVisual(board, path, null, null, panel(0, "准备")),
    invariant: "不变量：path 中的格子互不相同，且依次拼出 word 的前 path.length 个字母。",
    annotation: "从每个格子枚举起点",
  });

  const dfs = (r, c, k) => {
    if (found || steps.length >= TRACE_BUDGET - 4 || calls >= NODE_CAP) return;
    calls += 1;
    if (r < 0 || r >= rows || c < 0 || c >= cols) {
      push({
        title: "越界 (" + r + "," + c + ")",
        description:
          "从上一层走向 (" + r + "," + c + ")，但棋盘只有 " + rows + " 行 × " + cols + " 列（行 0~" + (rows - 1) + "，列 0~" + (cols - 1) + "）；越界直接返回，不进入任何判断。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if r < 0"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (r < 0"), JS_TOTAL)],
        },
        variables: [
          { name: "r", value: String(r), changed: true },
          { name: "c", value: String(c), changed: true },
          { name: "k", value: String(k), changed: true },
        ],
        visual: gridVisual(board, path, null, null, panel(k, "越界")),
      });
      return;
    }
    const key = r + "," + c;
    if (visited.has(key)) {
      push({
        title: "回头路被挡住 (" + r + "," + c + ")",
        description:
          "(" + r + "," + c + ") 已经在当前路径中（visited 里有 " + visited.size + " 个格子），同一格不能走第二次；这是单词搜索与普通网格 DFS 最关键的差别。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "in visited"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "visited.has"), JS_TOTAL)],
        },
        variables: [
          { name: "visited", value: Array.from(visited).join(" "), changed: true },
          { name: "k", value: String(k), changed: true },
        ],
        visual: gridVisual(board, path, [r, c], key, panel(k, "已访问")),
      });
      return;
    }
    if (board[r][c] !== word[k]) {
      push({
        title: "字符不符 (" + r + "," + c + ")='" + board[r][c] + "' ≠ '" + word[k] + "'",
        description:
          "位置 (" + r + "," + c + ") 的字母是 " + board[r][c] + "，但第 " + k + " 个目标字母是 " + word[k] + "；不匹配就返回，换下一个方向。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "board[r][c] != word[k]"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "board[r][c] !== word[k]"), JS_TOTAL)],
        },
        variables: [
          { name: "board[r][c]", value: board[r][c], changed: true },
          { name: "word[k]", value: word[k], changed: true },
        ],
        visual: gridVisual(board, path, [r, c], key, panel(k, "字符不符")),
      });
      return;
    }

    visited.add(key);
    path.push([r, c]);
    push({
      title: "匹配 word[" + k + "]='" + word[k] + "' 于 (" + r + "," + c + ")",
      description:
        "第 " + k + " 个字母 " + word[k] + " 与 (" + r + "," + c + ") 相同，加入 visited 并把路径长度变成 " + path.length + "；路径现在是 " + path.map(([pr, pc]) => board[pr][pc]).join("→") + "。",
      codeLines: {
        py: [clampLine(lineOf(TRACE_PY, "visited.add"), PY_TOTAL)],
        js: [clampLine(lineOf(TRACE_JS, "visited.add"), JS_TOTAL)],
      },
      variables: [
        { name: "r", value: String(r), changed: true },
        { name: "c", value: String(c), changed: true },
        { name: "k", value: String(k), changed: true },
        { name: "路径长度", value: String(path.length), changed: true },
      ],
      visual: gridVisual(board, path, [r, c], key, panel(k, "已匹配")),
      invariant: "不变量：路径上的字母恰好是 word[0..k]。",
    });

    if (k === word.length - 1) {
      found = true;
      push({
        title: "找到完整单词：" + word,
        description:
          "已经匹配到最后一个字母 word[" + k + "]=" + word[k] + "，路径长度为 " + path.length + "，与单词长度相等；搜索成功，直接返回，不再尝试其他方向。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if k == len(word)"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (k === word.length)"), JS_TOTAL)],
        },
        variables: [
          { name: "结果", value: "true", changed: true },
          { name: "路径", value: path.map(([pr, pc]) => board[pr][pc]).join("→"), changed: true },
        ],
        visual: gridVisual(board, path, [r, c], key, panel(k, "成功")),
        quizPrompt: {
          question: "路径长度已经是 " + path.length + "，还需要继续向四个方向搜索吗？",
          options: ["不需要，已经匹配完整单词", "需要，还要找更长的路径", "需要，先撤销再搜"],
          answerIndex: 0,
          explanation: "k 是最后一个下标，匹配完就是完整答案，直接返回 true。",
        },
      });
      return;
    }

    for (const [dr, dc, name] of DIRS) {
      if (found || steps.length >= TRACE_BUDGET - 4) break;
      dfs(r + dr, c + dc, k + 1);
    }

    if (!found) {
      path.pop();
      visited.delete(key);
      push({
        title: "四方向都失败，撤销 (" + r + "," + c + ")",
        description:
          "从 (" + r + "," + c + ") 出发的四个方向都没有找到 word[" + (k + 1) + "..]，把该格从 visited 移除并弹出路径；回到上一层继续尝试别的方向，这就是回溯。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "visited.remove"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "visited.delete"), JS_TOTAL)],
        },
        variables: [
          { name: "r", value: String(r), changed: true },
          { name: "c", value: String(c), changed: true },
          { name: "路径长度", value: String(path.length), changed: true },
        ],
        visual: gridVisual(board, path, [r, c], null, panel(k, "回退")),
        annotation: "撤销后该格可被其他路径使用",
      });
    }
  };

  for (let r = 0; r < rows && !found; r += 1) {
    for (let c = 0; c < cols && !found; c += 1) {
      if (board[r][c] !== word[0]) continue;
      if (steps.length >= TRACE_BUDGET - 4) break;
      push({
        title: "起点 (" + r + "," + c + ")='" + board[r][c] + "'",
        description:
          "只有首字母匹配的格子才值得作为起点：(" + r + "," + c + ") 是 " + board[r][c] + "，等于 word[0]=" + word[0] + "；从这里调用 dfs，k 从 0 开始。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "for r in range(rows)"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "for c in range(cols)"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "for (let r"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "for (let c"), JS_TOTAL)],
        },
        variables: [
          { name: "起点", value: "(" + r + "," + c + ")", changed: true },
          { name: "首字母", value: board[r][c], changed: true },
        ],
        visual: gridVisual(board, path, [r, c], r + "," + c, panel(0, "起点")),
      });
      dfs(r, c, 0);
    }
  }

  push({
    title: found ? "成功：" + word + " 存在于棋盘" : "失败：所有起点都试过",
    description: found
      ? "单词 " + word + " 沿路径 " + path.map(([r, c]) => "(" + r + "," + c + ")" + board[r][c]).join(" → ") + " 全部匹配，返回 true。"
      : "所有首字母匹配的起点都搜索完，没有找到 " + word + "；共调用 dfs " + calls + " 次，每次失败都会撤销 visited。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "return False"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "return false"), JS_TOTAL)],
    },
    variables: [
      { name: "found", value: String(found), changed: true },
      { name: "dfs 调用", value: String(calls), changed: true },
    ],
    visual: gridVisual(board, path, null, null, panel(word.length, found ? "成功" : "失败")),
  });

  const closers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "path 中格子互不相同，且第 t 个格子的字母等于 word[t]；所以路径长度一旦到 " + word.length + " 就是完整答案，撤销时先弹出再删除 visited，两者始终同步。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "visited.remove"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "visited.delete"), JS_TOTAL)] },
      variables: [{ name: "路径上限", value: String(word.length), changed: false }],
      visual: gridVisual(board, path, null, null, panel(word.length, "回顾")),
      invariant: "path 长度 = visited 大小，且字母与 word 前缀一致。",
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "每个起点最多展开 4 的 " + word.length + " 次方量级的路径，但 visited 与字符匹配会大量剪枝；棋盘 " + rows + "×" + cols + "，递归深度最多 " + word.length + "。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "def dfs"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "function dfs"), JS_TOTAL)] },
      variables: [{ name: "递归深度", value: String(word.length), changed: false }],
      visual: gridVisual(board, path, null, null, panel(word.length, "复杂度")),
    }),
    (k) => ({
      title: "与贪心对照 " + (k + 1),
      description:
        "回溯会撤销错误方向，而贪心只选第一个匹配的邻居且从不回头；在 " + rows + "×" + cols + " 的棋盘上，一个错误的选择就可能让贪心错过真正的路径。",
      codeLines: { py: [clampLine(lineOf(CONTRAST_PY, "for k in range"), PY_SIDE)], js: [clampLine(lineOf(CONTRAST_JS, "for (let k"), JS_SIDE)] },
      variables: [{ name: "回溯", value: "可撤销", changed: false }],
      visual: gridVisual(board, path, null, null, panel(word.length, "对照")),
    }),
  ];

  let k = 0;
  while (steps.length < 15) {
    const frame = closers[k % closers.length](k);
    frame.stepIndex = steps.length;
    steps.push(frame);
    k += 1;
  }

  return steps;
}

/* ------------------------------ contrast：贪心不回溯 ------------------------------ */

function contrastGenerateSteps(data) {
  const board = data.board;
  const word = data.word;
  const rows = board.length;
  const cols = board[0].length;
  const steps = [];
  const nodes = [];
  let seq = 0;
  let attempts = 0;
  let quizShown = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= SIDE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addNode = (label, parentId, state, badge, edgeLabel) => {
    const id = "g" + seq;
    seq += 1;
    nodes.push({ id, label, parentId: parentId || null, side: "child", edgeLabel: edgeLabel || "", state, badge });
    return id;
  };

  const panel = (k, note) => [
    { label: "word", value: word, state: "idle" },
    { label: "k", value: k + " / " + word.length, state: "active" },
    { label: "贪心规则", value: "按 上→下→左→右 取第一个匹配", state: "idle" },
    { label: "结论", value: note || "尝试中", state: "swap" },
  ];

  const rootId = addNode("根：枚举起点", null, "active", "start", "");
  push({
    title: "对照：贪心匹配，不回溯",
    description:
      "规则：找到起点后，每一步按 上、下、左、右 的顺序取第一个字母匹配的邻居；一旦选定就不再回头。棋盘 " + rows + "×" + cols + "，单词 " + word + " 长 " + word.length + "。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "def exist_greedy"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "for k in range"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "function existGreedy"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "for (let k"), JS_SIDE)],
    },
    variables: [
      { name: "rows", value: String(rows), changed: true },
      { name: "cols", value: String(cols), changed: true },
      { name: "word", value: word, changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel(0, "准备")),
    invariant: "不变量：贪心路径上的格子互不相同，但一旦走错方向就无法返回。",
  });

  for (let r = 0; r < rows && steps.length < SIDE_BUDGET - 3; r += 1) {
    for (let c = 0; c < cols && steps.length < SIDE_BUDGET - 3; c += 1) {
      if (board[r][c] !== word[0]) continue;
      attempts += 1;
      let parentId = addNode(word[0] + "(" + r + "," + c + ")", rootId, "active", "起点" + attempts, "start");
      push({
        title: "起点 " + attempts + "：(" + r + "," + c + ") = '" + word[0] + "'",
        description:
          "首字母匹配，从 (" + r + "," + c + ") 开始贪心：接下来要依次找 " + word.slice(1).split("").join("、") + "，每次都只取方向顺序里第一个匹配的邻居。",
        codeLines: {
          py: [clampLine(lineOf(CONTRAST_PY, "if board[r][c] != word[0]"), PY_SIDE)],
          js: [clampLine(lineOf(CONTRAST_JS, "if (board[r][c] !== word[0])"), JS_SIDE)],
        },
        variables: [
          { name: "起点", value: "(" + r + "," + c + ")", changed: true },
          { name: "目标长度", value: String(word.length), changed: false },
        ],
        visual: treeVisual(nodes.slice(), panel(0, "起点 " + attempts)),
      });

      let cr = r;
      let cc = c;
      const used = new Set([r + "," + c]);
      let ok = true;
      for (let k = 1; k < word.length; k += 1) {
        if (steps.length >= SIDE_BUDGET - 2) break;
        let next = null;
        let triedName = "";
        for (const [dr, dc, name] of DIRS) {
          const nr = cr + dr;
          const nc = cc + dc;
          triedName = name;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !used.has(nr + "," + nc) && board[nr][nc] === word[k]) {
            next = [nr, nc];
            break;
          }
        }
        if (!next) {
          addNode("✗ 找不到 '" + word[k] + "'", parentId, "error", "死路 k=" + k, triedName);
          const deadQuiz = !quizShown
            ? {
                question: "贪心在 k=" + k + " 走进死路，它会回到上一步换方向吗？",
                options: ["不会，贪心不回溯", "会，像 DFS 一样", "会，但只回退一格"],
                answerIndex: 0,
                explanation: "贪心一旦选定方向就不再回头，所以才可能错过真正存在的路径。",
              }
            : undefined;
          if (deadQuiz) quizShown = true;
          push({
            title: "死路：k=" + k + " 需要 '" + word[k] + "'",
            description:
              "从 (" + cr + "," + cc + ") 出发，四个方向都没有未使用且等于 " + word[k] + " 的邻居；贪心不会回头改选上一步，所以这次起点直接失败。",
            codeLines: {
              py: [clampLine(lineOf(CONTRAST_PY, "if nxt is None"), PY_SIDE)],
              js: [clampLine(lineOf(CONTRAST_JS, "if (!next)"), JS_SIDE)],
            },
            variables: [
              { name: "k", value: String(k), changed: true },
              { name: "需要", value: word[k], changed: true },
              { name: "结果", value: "失败", changed: true },
            ],
            visual: treeVisual(nodes.slice(), panel(k, "死路")),
            quizPrompt: deadQuiz,
          });
          ok = false;
          break;
        }
        parentId = addNode(word[k] + "(" + next[0] + "," + next[1] + ")", parentId, "active", "k=" + k, triedName);
        push({
          title: "贪心选定 '" + word[k] + "' 于 (" + next[0] + "," + next[1] + ")",
          description:
            "在 (" + cr + "," + cc + ") 的邻居中，按 上→下→左→右 的顺序第一个匹配 " + word[k] + " 的是 (" + next[0] + "," + next[1] + ")（方向 " + triedName + "）；立即锁定，不再检查其他方向。",
          codeLines: {
            py: [clampLine(lineOf(CONTRAST_PY, "nxt = (nr, nc)"), PY_SIDE)],
            js: [clampLine(lineOf(CONTRAST_JS, "next = [nr, nc]"), JS_SIDE)],
          },
          variables: [
            { name: "k", value: String(k), changed: true },
            { name: "选中", value: "(" + next[0] + "," + next[1] + ")", changed: true },
            { name: "方向", value: triedName, changed: true },
          ],
          visual: treeVisual(nodes.slice(), panel(k, "锁定 " + triedName)),
        });
        cr = next[0];
        cc = next[1];
        used.add(cr + "," + cc);
      }

      if (ok && steps.length < SIDE_BUDGET - 1) {
        addNode("✓ 完整匹配", parentId, "done", "成功", "");
        push({
          title: "贪心碰巧成功：" + word,
          description:
            "这次贪心的每一步都恰好选中了正确方向，路径长度达到 " + word.length + "；但成功只是运气好，换个棋盘顺序就可能失败。",
          codeLines: {
            py: [clampLine(lineOf(CONTRAST_PY, "if ok"), PY_SIDE)],
            js: [clampLine(lineOf(CONTRAST_JS, "if (ok)"), JS_SIDE)],
          },
          variables: [
            { name: "起点", value: "(" + r + "," + c + ")", changed: true },
            { name: "结果", value: "成功", changed: true },
          ],
          visual: treeVisual(nodes.slice(), panel(word.length, "成功")),
        });
      }
    }
  }

  push({
    title: "对照结束：贪心尝试 " + attempts + " 个起点",
    description:
      "贪心只看方向顺序，不会撤销；本次共尝试 " + attempts + " 个起点，每个起点最多锁定 " + word.length + " 步。反直觉用例 " + word + " 会暴露它的局限：存在路径也可能因为一次错误选择而错过，而回溯会试完所有方向。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "return False"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "return false"), JS_SIDE)],
    },
    variables: [
      { name: "尝试起点", value: String(attempts), changed: true },
      { name: "回溯", value: "无", changed: false },
    ],
    visual: treeVisual(nodes.slice(), panel(word.length, "结束")),
  });

  const sideClosers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "贪心路径也满足“格子不重复、字母依次匹配”，但它缺少撤销：一旦某个方向选错，整条起点分支就作废。本次共尝试 " + attempts + " 个起点，没有一个能回头。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "used.add"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "used.add"), JS_SIDE)],
      },
      variables: [{ name: "可撤销", value: "否", changed: false }],
      visual: treeVisual(nodes.slice(), panel(word.length, "回顾")),
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "贪心每个起点最多走 " + word.length + " 步、每步看 4 个方向，时间 O(" + attempts + " × " + word.length + " × 4)，比回溯快，但正确性没有保证，可能漏掉真正的路径。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for dr, dc in"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (const [dr, dc] of dirs)"), JS_SIDE)],
      },
      variables: [{ name: "每步方向", value: "4", changed: false }],
      visual: treeVisual(nodes.slice(), panel(word.length, "复杂度")),
    }),
  ];
  let ck = 0;
  while (steps.length < 8) {
    const frame = sideClosers[ck % sideClosers.length](ck);
    frame.stepIndex = steps.length;
    steps.push(frame);
    ck += 1;
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0079",
  number: 79,
  order: 60,
  title: "单词搜索",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["网格找词", "四方向试探", "visited 回退", "起点枚举"],
  tags: ["回溯", "网格", "DFS"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "matrix-grid",
  secondaryVisualizers: ["tree"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0079",
  hrefHot: "problem.html?id=lc0079",
  dataFile: "hot100/data/lc0079.js",
  oneLiner: "从每个首字母格出发做四方向 DFS，visited 标记当前路径，走不通就撤销。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个 m×n 的字母棋盘和一个单词 word，判断单词能否由棋盘上<b>相邻格子</b>的字母依次拼出。相邻指上下左右，同一个格子在同一条路径中只能用一次。</p><p>例如棋盘 ABCE/SFCS/ADEE，单词 ABCCED 可以沿 A→B→C→C→E→D 找到；而单词 ABCD 虽然字母都在棋盘上，却拼不出连续路径。关键直觉：这像走迷宫，每走一格先做标记，走不通就退回来撤销标记，再试别的方向。</p>",
    examples: [
      {
        input: "ABCE;SFCS;ADEE | ABCCED",
        output: "true",
        explanation: "路径 (0,0)A→(0,1)B→(0,2)C→(1,2)C→(2,2)E→(2,1)D，每步都相邻且不重复。",
      },
      {
        input: "AB;CD | ABCD",
        output: "false",
        explanation: "A 只能走向 B，而 B 的邻居里没有 C；回溯完所有起点后返回 false。",
      },
    ],
    constraints: [
      "1 ≤ m, n ≤ 4（教学演示上限）：格子数决定起点数与分支数。",
      "棋盘只含字母：单元格是单个字符，解析时非字母直接报错。",
      "1 ≤ word.length ≤ 8：路径最长 8，递归深度也就是 8。",
      "同一格不能重复使用：靠 visited 集合维护，撤销时必须同步删除。",
    ],
    terms: [
      "相邻：上下左右四个方向，不含对角线。",
      "visited：当前路径已使用的格子集合。",
      "回溯：失败后撤销本格标记，返回上一层换方向。",
      "起点枚举：首字母匹配的每个格子都要试一次。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“网格中找连续路径”且同一格不能重复，这是带 visited 的网格 DFS/回溯；外层还要枚举所有首字母匹配的起点。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>进入某格时，路径上的字母恰好是 word 的前 k 个，且 visited 大小等于路径长度；撤销时两者必须同时减一。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>用二维字符数组存棋盘，用集合或二维布尔数组记录 visited；递归参数 (r, c, k)，越界、已访问、字符不符三种情况都要先返回。</p>",
  ],

  analogyHtml:
    "<p>生活类比：在地铁线路图上找一条能依次经过 A、B、C 三站的连续路线。你可以换乘，但不能在同一站绕两圈重复经过；如果走进死胡同，就退回上一个路口换条线。</p><ul><li>visited = 已经走过的站，防止绕圈。</li><li>四方向 = 每个路口可选的相邻线路。</li><li>回退 = 撤销上一站，再试别的出口。</li></ul><p>配合第 1 张交互图的“四方向试探与 visited 回退”视角，能直接看到标记和撤销的时机。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：枚举所有长度 k 的格子序列</div><div class=\"compare-body\"><ul><li>不考虑字符匹配，先枚举全部路径，再检查字母。</li><li>同一格可能被重复使用，还要额外去重。</li><li>路径数随长度指数级增长，绝大多数前缀根本拼不出 word。</li></ul><div class=\"compare-highlight\">冗余来源：先生成路径再验证，字符不符也不提前停。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ DFS + visited 回溯</div><div class=\"compare-body\"><ul><li>每步先检查越界、已访问、字符匹配，任一不符立即返回。</li><li>只沿能匹配 word 前缀的格子前进。</li><li>失败后撤销标记，保证其他路径可用。</li></ul><div class=\"compare-highlight\">优化依据：把字符检查放在扩展之前，非法前缀不展开。</div></div></div>",

  insightHtml:
    "<p>核心思想：搜索状态是 (r, c, k)，表示“路径停在 (r,c)，已经匹配 word 的前 k 个字母”。合法转移只能走向四邻中字符等于 word[k] 且不在 visited 中的格子。</p><p>终止：k 等于 word.length 时成功；没有可选邻居且四个方向都试完时，撤销当前格并返回失败。</p><p>为什么正确：任何一条成功路径都逐格匹配前缀，因此 DFS 能沿它走到底；DFS 收下的路径也必然逐格匹配且不重复。回溯保证一次失败不会污染其他分支，所有起点都试过仍失败才是真的不存在。</p>",

  proofHtml:
    "<p>初始化：path 为空，visited 为空，k=0，不变量成立。</p><p>保持：进入 (r,c) 前先确认它未访问且字符等于 word[k]，然后才标记并加入路径，所以路径始终是 word 的前缀且格子互异。递归结束若失败，先弹出路径再删除 visited，两者大小始终相等。</p><p>终止：k 到达单词长度时返回成功；若某个起点整棵子树都失败，则撤销干净、回到起点前状态。外层枚举所有首字母匹配的起点，因此成功当且仅当存在路径，结果正确。</p>",

  walkthroughHtml:
    "<ol><li>棋盘 ABCE/SFCS/ADEE，word=ABCCED，从 (0,0)A 出发。</li><li>向右到 (0,1)B，k=1；再向右到 (0,2)C，k=2。</li><li>从 C 向下到 (1,2)C，k=3；继续向下到 (2,2)E，k=4。</li><li>E 向左到 (2,1)D，k=5，正好是最后一个字母，返回 true。</li><li>若 word=ABCD：A→B→C 后，C 的邻居里没有 D，四个方向都失败，撤销 C、撤销 B、撤销 A。</li><li>换起点再试仍失败，最终返回 false；整个过程中 visited 从未被污染。</li></ol>",

  complexity: {
    time: "O(m × n × 4^L)，L 为单词长度",
    space: "O(L)（递归深度与 visited）",
    best: "首字母命中且一路匹配，很快返回",
    worst: "大量相同字母、单词接近路径上限",
    amortized: "每步四方向，visited 保证每格每路径只用一次",
    reason: "最坏每个起点展开四叉树到深度 L；m×n 个起点，但字符匹配与 visited 会大量剪枝。",
    prerequisites: ["网格遍历", "DFS", "回溯"],
    signals: ["网格找词", "四方向", "visited 回退"],
  },

  figures: [
    {
      id: "fig-79-dirs-visited",
      title: "四方向试探与 visited 回退",
      instruction: "切换两个视角并点击热点：先看四个方向的坐标变化，再看标记与撤销的完整循环。",
      caption: "以 2×3 棋盘为例：同一格在一条路径中只能用一次。",
      svgModes: [
        {
          id: "mode-dirs",
          label: "四方向：坐标怎么变",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四方向">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">站在 (1,1) 时，四个邻居分别是</text>
  <rect x="300" y="130" width="160" height="100" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
  <text x="380" y="188" text-anchor="middle" font-size="16" fill="var(--text-primary)">(1,1)</text>
  <g data-hotspot="f1-up" tabindex="0" role="button">
    <rect x="320" y="80" width="120" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="104" text-anchor="middle" font-size="12" fill="var(--text-primary)">上 (0,1)</text>
  </g>
  <g data-hotspot="f1-down" tabindex="0" role="button">
    <rect x="320" y="244" width="120" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="268" text-anchor="middle" font-size="12" fill="var(--text-primary)">下 (2,1)</text>
  </g>
  <g data-hotspot="f1-left" tabindex="0" role="button">
    <rect x="140" y="162" width="120" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="200" y="186" text-anchor="middle" font-size="12" fill="var(--text-primary)">左 (1,0)</text>
  </g>
  <g data-hotspot="f1-right" tabindex="0" role="button">
    <rect x="500" y="162" width="120" height="36" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="560" y="186" text-anchor="middle" font-size="12" fill="var(--text-primary)">右 (1,2)</text>
  </g>
  <g data-hotspot="f1-bounds" tabindex="0" role="button">
    <rect x="60" y="296" width="640" height="34" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="318" text-anchor="middle" font-size="12" fill="var(--text-primary)">越界检查：r 必须在 0~m-1，c 必须在 0~n-1，否则直接返回</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-up",
              title: "上：r - 1",
              detail:
                "向上走一行，行号减一：从 (1,1) 到 (0,1)。若已经在第 0 行，再向上就是 r=-1，越界检查会立即返回，不会访问棋盘，也不会碰 visited。",
            },
            {
              id: "f1-down",
              title: "下：r + 1",
              detail:
                "向下走一行，行号加一：从 (1,1) 到 (2,1)。行号超过 m-1 时越界，这就是递归里第一个 if 要判断的内容，四个方向共用同一套边界检查。",
            },
            {
              id: "f1-left",
              title: "左：c - 1",
              detail:
                "向左走一列，列号减一：从 (1,1) 到 (1,0)；列号小于 0 时越界。左右只在列上变化，行保持不变，和上下方向刚好交换了坐标。",
            },
            {
              id: "f1-right",
              title: "右：c + 1",
              detail:
                "向右走一列，列号加一：从 (1,1) 到 (1,2)；列号超过 n-1 时越界。四个方向互不重叠，遍历它们就覆盖了全部相邻格，不会漏也不会重。",
            },
            {
              id: "f1-bounds",
              title: "越界检查",
              detail:
                "每次递归先判断 0 ≤ r < m 且 0 ≤ c < n；越界就返回，既不查 visited 也不读棋盘，避免数组下标越界。这个检查必须放在访问 board[r][c] 之前。",
            },
          ],
        },
        {
          id: "mode-visited",
          label: "visited：标记、失败、撤销",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="visited 回退">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">路径 A→B→C 失败后，C 与 B 依次被撤销</text>
  <g data-hotspot="f1-mark" tabindex="0" role="button">
    <rect x="60" y="80" width="200" height="60" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="160" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">进入：visited.add</text>
    <text x="160" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">路径长度 +1</text>
  </g>
  <g data-hotspot="f1-block" tabindex="0" role="button">
    <rect x="290" y="80" width="200" height="60" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="390" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">已访问：直接返回</text>
    <text x="390" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">防止绕圈重复</text>
  </g>
  <g data-hotspot="f1-undo" tabindex="0" role="button">
    <rect x="520" y="80" width="180" height="60" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="610" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">失败：remove</text>
    <text x="610" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">路径长度 -1</text>
  </g>
  <g data-hotspot="f1-sync" tabindex="0" role="button">
    <rect x="60" y="176" width="640" height="136" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">add 与 remove 必须成对</text>
    <text x="380" y="232" text-anchor="middle" font-size="12" fill="var(--text-secondary)">path 长度 = visited 大小，任何时刻都相等</text>
    <text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-secondary)">少一个 remove：其他分支被错误挡住</text>
    <text x="380" y="284" text-anchor="middle" font-size="12" fill="var(--text-secondary)">多一个 remove：同一格可能被重复使用</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-mark",
              title: "标记",
              detail:
                "决定走这一格时立刻 visited.add，同时把坐标压入 path；从这一刻起，路径长度与 visited 大小都加一，二者保持相等，撤销时也要成对减一。",
            },
            {
              id: "f1-block",
              title: "挡住回头路",
              detail:
                "四邻中如果某格已在 visited 里，就直接返回，不读取字符也不再深入；这保证同一条路径不会把同一格用两次，避免无限绕圈。",
            },
            {
              id: "f1-undo",
              title: "撤销",
              detail:
                "四个方向都失败后，先 path.pop 再 visited.remove，把格子还给其他分支；如果提前 return 而忘记撤销，后面的路径会被错误挡住，答案就会偏少。",
            },
            {
              id: "f1-sync",
              title: "两者同步",
              detail:
                "任何时刻 path 长度都等于 visited 大小；成对操作是回溯正确性的核心，调试时发现两者不等，就说明某条 return 路径漏了撤销。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "没有 visited：可走回头路",
              afterLabel: "有 visited：每格只走一次",
              sliderLabel: "拖动滑杆对比有无访问标记",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"无 visited\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">A→B→A→B … 可能绕圈</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">同一格被反复使用，答案可能误报</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"有 visited\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">A→B→C 每格只出现一次</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">失败时撤销，路径与标记同步</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-79-start-tree",
      title: "起点枚举与路径决策树",
      instruction: "切换视角并点击热点：看首字母匹配的起点如何被枚举，以及 DFS 的路径在树上如何分叉与剪枝。",
      caption: "以 AB;CD | ABCD 为例：起点只有一个，但仍会走完整棵失败的子树。",
      svgModes: [
        {
          id: "mode-starts",
          label: "起点：只从首字母开始",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="起点枚举">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">棋盘 AB/CD，word = ABCD：只有 A 能当起点</text>
  <g data-hotspot="f2-grid" tabindex="0" role="button">
    <rect x="120" y="90" width="80" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="160" y="126" text-anchor="middle" font-size="16" fill="var(--text-primary)">A</text>
    <rect x="210" y="90" width="80" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="250" y="126" text-anchor="middle" font-size="16" fill="var(--text-primary)">B</text>
    <rect x="120" y="160" width="80" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="160" y="196" text-anchor="middle" font-size="16" fill="var(--text-primary)">C</text>
    <rect x="210" y="160" width="80" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="250" y="196" text-anchor="middle" font-size="16" fill="var(--text-primary)">D</text>
  </g>
  <g data-hotspot="f2-scan" tabindex="0" role="button">
    <rect x="360" y="90" width="340" height="60" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="530" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">外层扫描：4 个格子都要看</text>
    <text x="530" y="136" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只有 board[r][c] == word[0] 才进入 DFS</text>
  </g>
  <g data-hotspot="f2-start" tabindex="0" role="button">
    <rect x="360" y="160" width="340" height="60" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="530" y="186" text-anchor="middle" font-size="13" fill="var(--text-primary)">起点 (0,0)</text>
    <text x="530" y="206" text-anchor="middle" font-size="11" fill="var(--text-secondary)">A 命中，调用 dfs(0,0,0)</text>
  </g>
  <g data-hotspot="f2-cost" tabindex="0" role="button">
    <rect x="120" y="252" width="580" height="60" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="410" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">最坏每个格子都是起点：m×n 次 DFS</text>
    <text x="410" y="298" text-anchor="middle" font-size="11" fill="var(--text-secondary)">字符匹配与 visited 让大多数起点很快失败</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-grid",
              title: "棋盘",
              detail:
                "2×2 棋盘 AB/CD，A 在 (0,0)；word=ABCD 的首字母是 A，所以外层扫描时只有 (0,0) 会触发 DFS，其余 3 个格子直接跳过，起点数量取决于首字母出现次数。",
            },
            {
              id: "f2-scan",
              title: "外层双重循环",
              detail:
                "两个 for 遍历所有 m×n 个格子，每个格子先比较首字母；不匹配就 continue，匹配才调用 dfs。最坏情况下每个格子都匹配，就要做 m×n 次搜索。",
            },
            {
              id: "f2-start",
              title: "起点 (0,0)",
              detail:
                "A 命中后调用 dfs(0,0,0)，k=0；它会依次尝试四个方向，把能匹配 B 的邻居压入路径。起点函数本身不负责匹配，只负责发起。",
            },
            {
              id: "f2-cost",
              title: "起点成本",
              detail:
                "每个起点都可能展开一棵 4 叉树，但 visited 与字符检查会剪枝；真正糟糕的情况是棋盘大量相同字母，导致许多起点都长得很像。",
            },
          ],
        },
        {
          id: "mode-tree",
          label: "路径决策树：分叉与剪枝",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="路径决策树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">word = ABCD：A→B 之后，四个方向都不匹配 C</text>
  <g data-hotspot="f2-root" tabindex="0" role="button">
    <circle cx="380" cy="88" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="93" text-anchor="middle" font-size="12" fill="var(--text-primary)">A</text>
  </g>
  <g data-hotspot="f2-b" tabindex="0" role="button">
    <line x1="380" y1="112" x2="380" y2="146" stroke="var(--algo-ptr-a)" stroke-width="2"/>
    <circle cx="380" cy="172" r="24" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="380" y="177" text-anchor="middle" font-size="12" fill="var(--text-primary)">B</text>
    <text x="470" y="150" font-size="11" fill="var(--algo-ptr-a)">右邻匹配 B</text>
  </g>
  <g data-hotspot="f2-dead" tabindex="0" role="button">
    <line x1="380" y1="196" x2="240" y2="240" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="5 3"/>
    <line x1="380" y1="196" x2="380" y2="240" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="5 3"/>
    <line x1="380" y1="196" x2="520" y2="240" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="5 3"/>
    <circle cx="240" cy="262" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="240" y="267" text-anchor="middle" font-size="12" fill="var(--text-secondary)">✗</text>
    <circle cx="380" cy="262" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="380" y="267" text-anchor="middle" font-size="12" fill="var(--text-secondary)">✗</text>
    <circle cx="520" cy="262" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="520" y="267" text-anchor="middle" font-size="12" fill="var(--text-secondary)">✗</text>
  </g>
  <g data-hotspot="f2-back" tabindex="0" role="button">
    <rect x="80" y="304" width="600" height="30" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="324" text-anchor="middle" font-size="12" fill="var(--text-primary)">全部分支失败 → 撤销 B → 撤销 A → 换下一个起点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-root",
              title: "根：A",
              detail:
                "根是起点 A，k=0；它的孩子不是固定两个，而是四个方向中所有合法的格子，因此这是一棵多叉树，而不是二叉树。",
            },
            {
              id: "f2-b",
              title: "匹配 B",
              detail:
                "四个邻居里只有右侧的 B 与 word[1] 相同，于是路径变成 A→B，k=1；不匹配的方向连节点都不会创建，这就是字符检查的剪枝。",
            },
            {
              id: "f2-dead",
              title: "三个红色死路",
              detail:
                "在 B 处要匹配 word[2]=C，但 B 的邻居中没有 C（越界或已访问也不算），三个方向都失败并标红；每个红色节点都代表一次无效的 k=2 尝试。",
            },
            {
              id: "f2-back",
              title: "回退链",
              detail:
                "全部分支失败后，先撤销 B 的 visited，再撤销 A，回到起点循环；如果其他起点存在，继续试。只有所有起点都失败，才返回 false。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "贪心：锁定唯一方向",
              afterLabel: "回溯：失败可撤销",
              sliderLabel: "拖动滑杆对比两种路径策略",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"贪心策略\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">贪心：选了就不回头</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">一次错误选择就让整个起点作废</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"回溯策略\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">回溯：撤销后再试</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">visited 同步回退，存在路径就不会漏</text></svg>",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      frameLinks: {
        "f2-back": { sceneId: "scene-trace-word", frame: 3 },
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-word",
      title: "主解法 trace：四方向 DFS + 撤销",
      kind: "trace",
      visualizerType: "matrix-grid",
      summary:
        "该场景用矩阵网格逐帧演示单词搜索：从首字母起点出发，按四个方向尝试匹配，匹配则标记 visited 并深入，失败则撤销。与对照场景的贪心写法相比，它会回头改选方向，并在第一次成功匹配处提出预测问题。",
      presets: [
        { label: "常规：ABCCED", value: "ABCE;SFCS;ADEE | ABCCED", explanation: "能找到，路径 6 格，四方向尝试与成功返回都可见。" },
        { label: "边界：AB", value: "AB;BA | AB", explanation: "最短的 2 字母单词，多个起点都能成功。" },
        { label: "反直觉：ABCD", value: "AB;CD | ABCD", explanation: "字母都在棋盘上，但拼不出路径，完整展示回溯与撤销。" },
      ],
      inputHint: {
        hint: "输入格式：棋盘各行用分号分隔，竖线后写单词，例如：ABCE;SFCS;ADEE | ABCCED",
        placeholder: "例如: ABCE;SFCS;ADEE | ABCCED",
        example: "ABCE;SFCS;ADEE | ABCCED",
        limits: "1~4 行且每行 1~4 列，只含字母且行长一致；单词 1~8 个字母；空串、缺竖线、非法字符、超长都会返回温和错误。",
      },
      parseInput: parseLc0079Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "行数与列数。",
          "3": "visited 记录当前路径。",
          "5": "dfs(r, c, k)：位置加已匹配长度。",
          "6": "全部匹配完即成功。",
          "8": "越界检查必须在读棋盘前。",
          "10": "已访问或字符不符都返回。",
          "12": "标记当前格。",
          "13": "四个方向递归。",
          "15": "失败后撤销。",
          "18": "枚举所有起点。",
        },
        js: {
          "2": "行数。",
          "3": "列数。",
          "4": "visited 集合。",
          "5": "递归函数。",
          "6": "成功条件。",
          "7": "越界检查。",
          "9": "已访问或字符不符。",
          "10": "标记。",
          "11": "四方向递归。",
          "13": "撤销。",
          "16": "起点枚举。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：path 中格子互不相同，且依次拼出 word 的前 path.length 个字母。",
      quizPromptCount: 1,
      ariaLabel: "单词搜索动画舞台：棋盘格高亮当前路径，visited 与四方向试探同步。",
    },
    {
      id: "scene-contrast-greedy",
      title: "对照：贪心不回溯",
      kind: "contrast",
      visualizerType: "tree",
      summary:
        "该场景用决策树演示贪心：每个起点按 上→下→左→右 选第一个匹配的邻居，选定后不再回头。它与 trace 的可撤销 DFS 形成对照，说明“局部最优”在路径搜索里并不保证正确，也会展示成功与死路两种结局。",
      presets: [
        { label: "常规：ABCCED", value: "ABCE;SFCS;ADEE | ABCCED", explanation: "贪心恰好成功，展示锁定方向的代价。" },
        { label: "边界：AB", value: "AB;BA | AB", explanation: "短单词，多个起点，贪心通常成功。" },
        { label: "反直觉：ABCD", value: "AB;CD | ABCD", explanation: "贪心在 B 之后无路可走，又不会回头，直接失败。" },
      ],
      inputHint: {
        hint: "输入格式：棋盘各行用分号分隔，竖线后写单词。",
        placeholder: "例如: AB;CD | ABCD",
        example: "AB;CD | ABCD",
        limits: "1~4 行且每行 1~4 列，只含字母；单词 1~8 个字母；非法输入返回 ok:false。",
      },
      parseInput: parseLc0079Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "2": "行列数。",
          "5": "首字母不匹配就换起点。",
          "7": "从起点开始。",
          "8": "记录已用格子。",
          "10": "逐位贪心。",
          "12": "固定方向顺序。",
          "14": "第一个匹配的邻居。",
          "17": "找不到就失败。",
          "22": "成功返回。",
        },
        js: {
          "2": "行数。",
          "3": "列数。",
          "4": "方向顺序固定。",
          "7": "首字母过滤。",
          "9": "当前坐标。",
          "10": "已用集合。",
          "12": "逐位匹配。",
          "14": "遍历方向。",
          "20": "无路可走。",
          "30": "成功返回。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：贪心路径格子互不重复，但一旦锁定方向就无法撤销。",
      quizPromptCount: 1,
      ariaLabel: "贪心对照动画舞台：决策树展示起点与锁定方向的路径，红色节点为死路。",
    },
  ],

  pitfalls: [
    {
      title: "忘记撤销 visited",
      badHtml: "<p>错误做法：失败返回前不删除 visited 标记。</p>",
      goodHtml: "<p>正确做法：失败路径返回前 <code>visited.remove((r, c))</code>。</p>",
      badCode: "visited.add((r, c))\nfor dr, dc in dirs:\n    if dfs(...): return True\nreturn False  # 忘了 remove",
      goodCode: "visited.add((r, c))\nfor dr, dc in dirs:\n    if dfs(...): return True\nvisited.remove((r, c))\nreturn False",
      why: "不撤销会让后面的分支误以为该格已被占用，本来存在的路径被错误挡住。",
    },
    {
      title: "先读 board[r][c] 再判越界",
      badHtml: "<p>错误做法：一进入 dfs 就访问 board[r][c]。</p>",
      goodHtml: "<p>正确做法：先判断 0 ≤ r &lt; rows 且 0 ≤ c &lt; cols。</p>",
      badCode: "def dfs(r, c, k):\n    if board[r][c] != word[k]:  # r=-1 时越界\n        return False",
      goodCode: "def dfs(r, c, k):\n    if r < 0 or r >= rows or c < 0 or c >= cols:\n        return False\n    if board[r][c] != word[k]:\n        return False",
      why: "四个方向会走到 -1 或 rows，越界下标会直接抛异常；检查顺序必须先是边界再是内容。",
    },
    {
      title: "用全局 visited 而不是路径 visited",
      badHtml: "<p>错误做法：找到一次匹配就永久标记，其他分支不能再走。</p>",
      goodHtml: "<p>正确做法：visited 只代表当前路径，失败即撤销。</p>",
      badCode: "visited[r][c] = True  # 从不改回 False",
      goodCode: "visited[r][c] = True\n...\nvisited[r][c] = False  # 回溯",
      why: "同一格可以被不同路径复用；永久标记会把棋盘当成只能走一次的整体，答案偏少。",
    },
  ],

  interview: [
    {
      question: "如果单词很长而棋盘很小，如何提前剪枝？",
      answer:
        "先统计棋盘字母频次与单词需求，任何一个字母不足就直接返回 false；还可以在 DFS 中比较剩余格数与剩余长度，不够就返回。",
      followUp: "为什么频次检查是必要条件而不是充分条件？",
    },
    {
      question: "如何避免重复搜索相同状态？",
      answer:
        "状态是 (r, c, k, visited 集合)，visited 不同不能简单合并；可以用位掩码表示 visited，在状态少时做记忆化，但最坏状态数仍是指数级。",
      followUp: "为什么普通的 (r,c,k) 记忆化在这里不安全？",
    },
    {
      question: "把方向顺序换一下会影响答案吗？",
      answer:
        "不会影响正确性，因为 DFS 会试完所有方向；但会影响找到答案的快慢与动画顺序。贪心写法则会被方向顺序直接影响正确性。",
      followUp: "本题与岛屿数量（200）的 DFS 有何区别？",
    },
  ],

  quiz: [
    {
      question: "visited 记录的是什么？",
      options: ["当前路径已使用的格子", "所有曾经访问过的格子", "棋盘上的障碍物"],
      answerIndex: 0,
      explanation: "它随路径变化，失败时要撤销，否则会错误地永久封锁。",
    },
    {
      question: "dfs 中第一步应该检查？",
      options: ["越界", "字符是否匹配", "visited"],
      answerIndex: 0,
      explanation: "只有确认下标合法，才能读 board[r][c]。",
    },
    {
      question: "四个方向都失败后应该？",
      options: ["撤销当前格并返回", "保留标记继续", "直接返回 true"],
      answerIndex: 0,
      explanation: "回溯必须恢复现场，路径与 visited 同步减一。",
    },
    {
      question: "为什么外层要枚举所有起点？",
      options: ["任意格子都可能是路径的起点", "为了检查越界", "为了排序"],
      answerIndex: 0,
      explanation: "只有首字母匹配的格子会真正进入 DFS，但每个格子都要被检查。",
    },
  ],

  relatedProblems: [
    { id: "lc0078", reason: "都是决策树回溯：子集每层二选一，单词搜索每层四方向中挑合法邻居。" },
    { id: "lc0039", reason: "都用 path + 撤销维护当前选择，区别是本题在二维网格上移动。" },
    { id: "lc0022", reason: "都用合法性条件剪枝：括号看计数，单词搜索看字符与 visited。" },
  ],
  relatedTopicIds: ["14-backtracking"],
};

export default PROBLEM_DATA;
