/* ==========================================================================
   hot100/data/lc0200.js — LeetCode 200：岛屿数量（中等，图论）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 网格输入统一使用“分号分行、逗号分列”的 0/1 字符串，例如：11000;11000;00100
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_ROWS = 8;
const MAX_COLS = 10;

/** 网格文本 → 二维数组；任何非法输入都返回温和中文错误，绝不抛异常。 */
function parseGridInput(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入由 0/1 组成的网格，用分号分行，例如：11000;11000;00100" };
    }
    if (text.length > 300) {
      return { ok: false, error: `输入过长，最多 ${MAX_ROWS} 行 × ${MAX_COLS} 列，请精简后再试。` };
    }
    const body = text.replace(/[\[\]"]/g, "");
    const rawRows = body.split(/[;\n]+/).filter((row) => row.trim() !== "");
    if (!rawRows.length) {
      return { ok: false, error: "没有读到任何一行，请写成 110;010 这样的网格。" };
    }
    if (rawRows.length > MAX_ROWS) {
      return { ok: false, error: `行数 ${rawRows.length} 超过动画上限 ${MAX_ROWS} 行。` };
    }
    const grid = [];
    for (let r = 0; r < rawRows.length; r += 1) {
      const line = rawRows[r].trim();
      const tokens = /^[01,，\s]+$/.test(line)
        ? line.match(/[01]/g) || []
        : line.split(/[,，\s]+/).filter((token) => token !== "");
      if (!tokens.length) {
        return { ok: false, error: `第 ${r + 1} 行是空的，每行至少要有 1 个格子。` };
      }
      if (tokens.length > MAX_COLS) {
        return { ok: false, error: `第 ${r + 1} 行有 ${tokens.length} 列，超过动画上限 ${MAX_COLS} 列。` };
      }
      const row = [];
      for (const token of tokens) {
        if (token !== "0" && token !== "1") {
          return { ok: false, error: `“${token}” 不是合法格子，只能填 0（水域）或 1（陆地）。` };
        }
        row.push(Number(token));
      }
      grid.push(row);
    }
    const cols = grid[0].length;
    for (let r = 1; r < grid.length; r += 1) {
      if (grid[r].length !== cols) {
        return { ok: false, error: `第 ${r + 1} 行有 ${grid[r].length} 列，但第 1 行有 ${cols} 列，请保持矩形网格。` };
      }
    }
    return { ok: true, data: { grid } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请写成 11000;11000;00100 这样的 0/1 网格。" };
  }
}

/* ---------------------------------- 工具 ---------------------------------- */

function lineOf(code, needle) {
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes(needle)) return i + 1;
  }
  return 1;
}

function noteMap(code, entries) {
  const map = {};
  for (const [needle, text] of entries) map[String(lineOf(code, needle))] = text;
  return map;
}

function gridToText(grid) {
  return grid.map((row) => row.join("")).join(";");
}

/* ------------------------------- 代码常量 ------------------------------- */

const TRACE_CODE_PY = `def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    islands = 0
    visited = [[False] * cols for _ in range(rows)]
    def dfs(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols:
            return
        if grid[r][c] == 0 or visited[r][c]:
            return
        visited[r][c] = True
        dfs(r - 1, c)
        dfs(r + 1, c)
        dfs(r, c - 1)
        dfs(r, c + 1)
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1 and not visited[r][c]:
                islands += 1
                dfs(r, c)
    return islands`;

const TRACE_CODE_JS = `function numIslands(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => new Array(cols).fill(false));
  let islands = 0;
  function dfs(r, c) {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    if (grid[r][c] === 0 || visited[r][c]) return;
    visited[r][c] = true;
    dfs(r - 1, c);
    dfs(r + 1, c);
    dfs(r, c - 1);
    dfs(r, c + 1);
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 1 && !visited[r][c]) {
        islands += 1;
        dfs(r, c);
      }
    }
  }
  return islands;
}`;

const CONTRAST_CODE_PY = `from collections import deque

def flood_orders(grid, sr, sc):
    rows, cols = len(grid), len(grid[0])
    seen_dfs, seen_bfs = set(), set()
    stack = [(sr, sc)]
    queue = deque([(sr, sc)])
    dfs_order, bfs_order = [], []
    while stack or queue:
        if stack:
            r, c = stack.pop()
            if (r, c) not in seen_dfs:
                seen_dfs.add((r, c))
                dfs_order.append((r, c))
                for nr, nc in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1 and (nr, nc) not in seen_dfs:
                        stack.append((nr, nc))
        if queue:
            r, c = queue.popleft()
            if (r, c) not in seen_bfs:
                seen_bfs.add((r, c))
                bfs_order.append((r, c))
                for nr, nc in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1 and (nr, nc) not in seen_bfs:
                        queue.append((nr, nc))
    return dfs_order, bfs_order`;

const CONTRAST_CODE_JS = `function floodOrders(grid, sr, sc) {
  const rows = grid.length;
  const cols = grid[0].length;
  const seenDfs = new Set();
  const seenBfs = new Set();
  const stack = [[sr, sc]];
  const queue = [[sr, sc]];
  const dfsOrder = [];
  const bfsOrder = [];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (stack.length || queue.length) {
    if (stack.length) {
      const [r, c] = stack.pop();
      const key = r + "," + c;
      if (!seenDfs.has(key)) {
        seenDfs.add(key);
        dfsOrder.push([r, c]);
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1 && !seenDfs.has(nr + "," + nc)) {
            stack.push([nr, nc]);
          }
        }
      }
    }
    if (queue.length) {
      const [r, c] = queue.shift();
      const key = r + "," + c;
      if (!seenBfs.has(key)) {
        seenBfs.add(key);
        bfsOrder.push([r, c]);
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1 && !seenBfs.has(nr + "," + nc)) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }
  return [dfsOrder, bfsOrder];
}`;

/* ------------------------------- 主 trace ------------------------------- */

function traceGenerateSteps(data) {
  const grid = data.grid.map((row) => row.slice());
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = grid.map((row) => row.map(() => false));
  const steps = [];
  const stack = [];
  let islands = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (active) => ({
    type: "graph",
    mode: "grid",
    grid: grid.map((row, r) =>
      row.map((value, c) => {
        let state = "idle";
        if (value === 1 && visited[r][c]) state = "done";
        if (active && active[0] === r && active[1] === c) state = "active";
        return { value: String(value), state };
      })
    ),
    sidePanel: [
      { title: "岛屿计数 islands", items: [`islands = ${islands}`] },
      {
        title: "DFS 栈（栈底 → 栈顶）",
        items: stack.length ? stack.map((cell, i) => `${i + 1}. (${cell[0]},${cell[1]})`) : ["（空）"]
      },
      {
        title: "位置说明",
        items: [active ? `当前 (${active[0]},${active[1]}) = ${grid[active[0]][active[1]]}` : "扫描尚未开始"]
      }
    ]
  });

  push({
    title: `初始化：${rows} 行 × ${cols} 列，islands = 0`,
    description: `网格共 ${rows} 行 ${cols} 列，visited 全为 false，islands 从 0 开始；按从上到下、从左到右的顺序扫描每个格子。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "rows, cols"), lineOf(TRACE_CODE_PY, "islands = 0")],
      js: [lineOf(TRACE_CODE_JS, "const rows"), lineOf(TRACE_CODE_JS, "let islands")]
    },
    variables: [
      { name: "rows", value: String(rows), changed: true },
      { name: "cols", value: String(cols), changed: true },
      { name: "islands", value: "0", changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：扫描到 (r,c) 时，所有在它之前出现的陆地都已经被完整淹没，islands 正好等于已完成的连通块数量。",
    annotation: "准备扫描第一个格子"
  });

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const value = grid[r][c];
      if (value === 0) {
        push({
          title: `扫描 (${r},${c})：水域 0，跳过`,
          description: `(${r},${c}) 的值是 0，属于水域，visited 保持 false，islands 仍然是 ${islands}，继续扫描下一个格子。`,
          codeLines: {
            py: [lineOf(TRACE_CODE_PY, "for c in range(cols)")],
            js: [lineOf(TRACE_CODE_JS, "for (let c = 0")]
          },
          variables: [
            { name: "r,c", value: `(${r},${c})`, changed: true },
            { name: "islands", value: String(islands), changed: false }
          ],
          visual: visual([r, c]),
          annotation: `水域 (${r},${c}) 不触发淹没`
        });
        continue;
      }
      if (visited[r][c]) {
        push({
          title: `扫描 (${r},${c})：陆地 1 但已访问`,
          description: `(${r},${c}) 是陆地，但 visited[${r}][${c}] = true，说明它属于前面已经淹没的岛，islands 仍为 ${islands}。`,
          codeLines: {
            py: [lineOf(TRACE_CODE_PY, "if grid[r][c] == 1 and not visited[r][c]")],
            js: [lineOf(TRACE_CODE_JS, "if (grid[r][c] === 1")]
          },
          variables: [
            { name: "r,c", value: `(${r},${c})`, changed: true },
            { name: "visited", value: "true", changed: false },
            { name: "islands", value: String(islands), changed: false }
          ],
          visual: visual([r, c]),
          annotation: `(${r},${c}) 已属于旧岛`
        });
        continue;
      }

      islands += 1;
      visited[r][c] = true;
      stack.push([r, c]);
      const countFrame = {
        title: `发现新岛：islands 变成 ${islands}，起点 (${r},${c})`,
        description: `(${r},${c}) 是未访问的陆地，说明踏上了一座新岛，islands 从 ${islands - 1} 加到 ${islands}，然后把起点压入 DFS 栈开始淹没整块连通区域。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "islands += 1"), lineOf(TRACE_CODE_PY, "dfs(r, c)")],
          js: [lineOf(TRACE_CODE_JS, "islands += 1"), lineOf(TRACE_CODE_JS, "dfs(r, c)")]
        },
        variables: [
          { name: "islands", value: String(islands), changed: true },
          { name: "起点", value: `(${r},${c})`, changed: true },
          { name: "栈大小", value: "1", changed: true }
        ],
        visual: visual([r, c]),
        invariant: `不变量：第 ${islands} 座岛的起点确定后，栈里只会出现与它四方向相连的陆地。`
      };
      if (!quizPlaced) {
        countFrame.quizPrompt = {
          question: `在 (${r},${c}) 发现未访问的陆地，接下来最合理的动作是？`,
          options: ["islands 加 1，并从该格开始淹没整块连通区域", "只把该格标记为已访问，islands 不变", "跳过该格，继续扫描下一行"],
          answerIndex: 0,
          explanation: "一块新的连通区域意味着一座新岛：先让 islands 加 1，再用 DFS 或 BFS 把整块区域全部染色。"
        };
        quizPlaced = true;
      }
      push(countFrame);

      while (stack.length) {
        const cell = stack.pop();
        const [cr, cc] = cell;
        push({
          title: `DFS 出栈 (${cr},${cc})，染色为已访问`,
          description: `从栈顶弹出 (${cr},${cc})，它已标记 visited = true，现在检查它的上下左右四个邻居，把仍是陆地且未访问的格子继续压栈。`,
          codeLines: {
            py: [lineOf(TRACE_CODE_PY, "def dfs(r, c)"), lineOf(TRACE_CODE_PY, "visited[r][c] = True")],
            js: [lineOf(TRACE_CODE_JS, "function dfs(r, c)"), lineOf(TRACE_CODE_JS, "visited[r][c] = true")]
          },
          variables: [
            { name: "出栈", value: `(${cr},${cc})`, changed: true },
            { name: "visited", value: "true", changed: true },
            { name: "栈大小", value: String(stack.length), changed: true }
          ],
          visual: visual([cr, cc]),
          annotation: `染色 (${cr},${cc})`
        });
        const dirs = [
          [-1, 0, "上"],
          [1, 0, "下"],
          [0, -1, "左"],
          [0, 1, "右"]
        ];
        for (const [dr, dc, name] of dirs) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          if (grid[nr][nc] !== 1 || visited[nr][nc]) continue;
          visited[nr][nc] = true;
          stack.push([nr, nc]);
          push({
            title: `${name}邻居 (${nr},${nc}) 入栈`,
            description: `(${cr},${cc}) 的${name}侧 (${nr},${nc}) 是未访问的陆地，立刻标记 visited 并压栈，栈大小变成 ${stack.length}。`,
            codeLines: {
              py: [lineOf(TRACE_CODE_PY, `dfs(r ${dr === -1 ? "- 1" : dr === 1 ? "+ 1" : ""}, c${dc === -1 ? " - 1" : dc === 1 ? " + 1" : ""})`)],
              js: [lineOf(TRACE_CODE_JS, `dfs(r ${dr === -1 ? "- 1" : dr === 1 ? "+ 1" : ""}, c${dc === -1 ? " - 1" : dc === 1 ? " + 1" : ""})`)]
            },
            variables: [
              { name: "入栈", value: `(${nr},${nc})`, changed: true },
              { name: "栈大小", value: String(stack.length), changed: true }
            ],
            visual: visual([nr, nc]),
            annotation: `${name}邻居入栈`
          });
        }
      }
    }
  }

  push({
    title: `扫描结束：共 ${islands} 座岛`,
    description: `所有 ${rows} × ${cols} = ${rows * cols} 个格子都扫描完毕，visited 覆盖全部陆地，最终 islands = ${islands}。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return islands")],
      js: [lineOf(TRACE_CODE_JS, "return islands")]
    },
    variables: [
      { name: "islands", value: String(islands), changed: true },
      { name: "栈大小", value: "0", changed: true }
    ],
    visual: visual(null),
    annotation: "全部连通块处理完毕"
  });

  return steps;
}

/* ------------------------------- 对照场景 ------------------------------- */

function contrastGenerateSteps(data) {
  const grid = data.grid.map((row) => row.slice());
  const rows = grid.length;
  const cols = grid[0].length;
  const seenDfs = grid.map((row) => row.map(() => false));
  const seenBfs = grid.map((row) => row.map(() => false));
  const steps = [];
  const stack = [];
  const queue = [];
  const dfsOrder = [];
  const bfsOrder = [];
  let islands = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const fmt = (list) => (list.length ? list.map((cell) => `(${cell[0]},${cell[1]})`).join(" → ") : "（空）");

  const visual = (active) => ({
    type: "stack-queue",
    containers: [
      {
        title: "DFS 栈（后进先出）",
        kind: "stack",
        items: stack.length
          ? stack.map((cell) => ({
              value: `(${cell[0]},${cell[1]})`,
              subLabel: active && active.dfs && active.dfs[0] === cell[0] && active.dfs[1] === cell[1] ? "刚弹出" : "",
              state: active && active.dfs && active.dfs[0] === cell[0] && active.dfs[1] === cell[1] ? "active" : "idle"
            }))
          : [],
        capacity: Math.max(1, stack.length)
      },
      {
        title: "BFS 队列（先进先出）",
        kind: "queue",
        items: queue.length
          ? queue.map((cell) => ({
              value: `(${cell[0]},${cell[1]})`,
              subLabel: active && active.bfs && active.bfs[0] === cell[0] && active.bfs[1] === cell[1] ? "刚出队" : "",
              state: active && active.bfs && active.bfs[0] === cell[0] && active.bfs[1] === cell[1] ? "active" : "idle"
            }))
          : [],
        capacity: Math.max(1, queue.length)
      }
    ]
  });

  push({
    title: `初始化：${rows} 行 × ${cols} 列，栈与队列都为空`,
    description: `网格共 ${rows} 行 ${cols} 列；同一块陆地分别交给 DFS 栈和 BFS 队列探索：栈后进先出，队列先进先出；两个结构都从每座岛的起点出发，最终访问的格子集合相同，只是顺序不同。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "def flood_orders"), lineOf(CONTRAST_CODE_PY, "stack = [(sr, sc)]")],
      js: [lineOf(CONTRAST_CODE_JS, "function floodOrders"), lineOf(CONTRAST_CODE_JS, "const stack = [[sr, sc]]")]
    },
    variables: [
      { name: "DFS 顺序", value: "（空）", changed: true },
      { name: "BFS 顺序", value: "（空）", changed: true },
      { name: "islands", value: "0", changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：栈和队列里只放陆地格子，且每个格子入结构前就被标记，因此不会重复处理。"
  });

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== 1 || seenDfs[r][c]) continue;
      islands += 1;
      stack.push([r, c]);
      queue.push([r, c]);
      seenDfs[r][c] = true;
      seenBfs[r][c] = true;
      const startFrame = {
        title: `第 ${islands} 座岛：起点 (${r},${c}) 同时入栈与入队`,
        description: `在 (${r},${c}) 发现第 ${islands} 座岛，两个结构都放入起点；接下来每一步让 DFS 弹栈、BFS 出队，对比它们访问格子的先后顺序。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "stack = [(sr, sc)]"), lineOf(CONTRAST_CODE_PY, "queue = deque")],
          js: [lineOf(CONTRAST_CODE_JS, "const stack = [[sr, sc]]"), lineOf(CONTRAST_CODE_JS, "const queue = [[sr, sc]]")]
        },
        variables: [
          { name: "islands", value: String(islands), changed: true },
          { name: "栈顶", value: `(${r},${c})`, changed: true },
          { name: "队头", value: `(${r},${c})`, changed: true }
        ],
        visual: visual(null)
      };
      if (!quizPlaced) {
        startFrame.quizPrompt = {
          question: `同一起点 (${r},${c})，DFS 栈和 BFS 队列下一步弹出的格子一定相同吗？`,
          options: ["不一定：栈弹出最后压入的，队列弹出最早入队的", "一定相同，因为起点一样", "只有网格是方形时才相同"],
          answerIndex: 0,
          explanation: "栈是后进先出，队列是先进先出；起点相同只保证第一个格子相同，之后的顺序会分叉。"
        };
        quizPlaced = true;
      }
      push(startFrame);

      while (stack.length || queue.length) {
        if (stack.length) {
          const [sr, sc] = stack.pop();
          dfsOrder.push([sr, sc]);
          push({
            title: `DFS 弹出 (${sr},${sc})`,
            description: `栈顶是 (${sr},${sc})，弹出后加入 DFS 顺序（当前第 ${dfsOrder.length} 个访问），再把它的未访问陆地邻居压栈，栈大小变成 ${stack.length + 0}。`,
            codeLines: {
              py: [lineOf(CONTRAST_CODE_PY, "r, c = stack.pop()"), lineOf(CONTRAST_CODE_PY, "dfs_order.append")],
              js: [lineOf(CONTRAST_CODE_JS, "const [r, c] = stack.pop()"), lineOf(CONTRAST_CODE_JS, "dfsOrder.push")]
            },
            variables: [
              { name: "DFS 弹出", value: `(${sr},${sc})`, changed: true },
              { name: "DFS 顺序", value: fmt(dfsOrder), changed: true }
            ],
            visual: visual({ dfs: [sr, sc], bfs: null })
          });
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const nr = sr + dr;
            const nc = sc + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (grid[nr][nc] !== 1 || seenDfs[nr][nc]) continue;
            seenDfs[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
        if (queue.length) {
          const [qr, qc] = queue.shift();
          bfsOrder.push([qr, qc]);
          push({
            title: `BFS 出队 (${qr},${qc})`,
            description: `队头是 (${qr},${qc})，出队后加入 BFS 顺序（当前第 ${bfsOrder.length} 个访问），再把它的未访问陆地邻居入队，队列长度变成 ${queue.length}。`,
            codeLines: {
              py: [lineOf(CONTRAST_CODE_PY, "r, c = queue.popleft()"), lineOf(CONTRAST_CODE_PY, "bfs_order.append")],
              js: [lineOf(CONTRAST_CODE_JS, "const [r, c] = queue.shift()"), lineOf(CONTRAST_CODE_JS, "bfsOrder.push")]
            },
            variables: [
              { name: "BFS 出队", value: `(${qr},${qc})`, changed: true },
              { name: "BFS 顺序", value: fmt(bfsOrder), changed: true }
            ],
            visual: visual({ dfs: null, bfs: [qr, qc] })
          });
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const nr = qr + dr;
            const nc = qc + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (grid[nr][nc] !== 1 || seenBfs[nr][nc]) continue;
            seenBfs[nr][nc] = true;
            queue.push([nr, nc]);
          }
        }
      }

      push({
        title: `第 ${islands} 座岛完成：两种顺序都访问了 ${dfsOrder.length} 个格子`,
        description: `栈与队列都已清空，DFS 顺序是 ${fmt(dfsOrder)}；BFS 顺序是 ${fmt(bfsOrder)}。集合完全相同，但 DFS 先深入、BFS 先铺开。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "return dfs_order, bfs_order")],
          js: [lineOf(CONTRAST_CODE_JS, "return [dfsOrder, bfsOrder]")]
        },
        variables: [
          { name: "DFS 顺序", value: fmt(dfsOrder), changed: false },
          { name: "BFS 顺序", value: fmt(bfsOrder), changed: false }
        ],
        visual: visual(null)
      });
    }
  }

  push({
    title: `全部完成：islands = ${islands}`,
    description: `网格中一共 ${islands} 座岛；DFS 与 BFS 访问的陆地格子总数相同（均为 ${dfsOrder.length} 个），区别只在访问顺序。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return dfs_order, bfs_order")],
      js: [lineOf(CONTRAST_CODE_JS, "return [dfsOrder, bfsOrder]")]
    },
    variables: [
      { name: "islands", value: String(islands), changed: true },
      { name: "总访问数", value: String(dfsOrder.length), changed: true }
    ],
    visual: visual(null)
  });

  return steps;
}

/* ------------------------------- PROBLEM_DATA ------------------------------- */

const PROBLEM_DATA = {
  id: "lc0200",
  number: 200,
  order: 51,
  title: "岛屿数量",
  difficulty: "中等",
  categoryId: "graph",
  oneLiner: "扫描每一块未访问的陆地，用 DFS 或 BFS 把整座岛染色淹没，出发次数就是答案。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个只含 0 和 1 的二维网格，1 代表陆地、0 代表水。上下左右四个方向相邻的陆地连成一座“岛”（斜着挨着不算）。请数出一共有多少座互不相连的岛。</p><p>可以想象成一张地图：从任意一块尚未被淹没的陆地出发，把与它四方向相连的陆地全部“染色”，染完一整块就代表一座岛。继续扫描，直到所有陆地都被染色。</p>",
    examples: [
      {
        input: "11000;11000;00100;00011",
        output: "3",
        explanation: "左上角 2×2 的 4 块陆地连成第 1 座岛，中间 (2,2) 的 1 单独成第 2 座岛，右下角 (3,3) 与 (3,4) 相连成第 3 座岛，所以答案是 3。"
      },
      {
        input: "111;111;111",
        output: "1",
        explanation: "整个 3×3 网格都是陆地，任意两块都能通过上下左右走到一起，因此只有 1 座岛。"
      }
    ],
    constraints: [
      "网格至少 1 行 1 列：单格网格也要能正确处理，1 行时没有上下邻居。",
      "格子只取 0 或 1：解析层会拒绝其他字符，避免把数字 2 当成未知地形。",
      "动画最多支持 8 行 × 10 列：规模再大帧数会超过 500，因此解析层直接给出温和提示。",
      "网格必须是矩形：每行列数一致，才不会在访问 (r,c) 时越界。",
      "全 0 网格返回 0，全 1 网格返回 1，说明答案同时受连通性和陆地数量影响。"
    ],
    terms: ["网格 grid：二维 0/1 数组", "连通块：四方向相连的一组陆地", "淹没：把访问过的陆地标记为已访问", "islands：连通块计数器"]
  },

  hints: [
    "识别题型（recognition）：看到二维网格、上下左右相连、数连通块，就要想到图遍历的 flood fill。",
    "找不变量（invariant）：扫描顺序保证“已经完成的岛”不会再被触碰，islands 只在新起点出现时加一。",
    "选数据结构（structure）：递归 DFS 最简洁；担心递归深度时用显式栈；想按圈扩散就用队列 BFS。"
  ],

  analogyHtml:
    "<p>生活类比：把网格想成一张群岛地图，你是普查员，手里有一桶颜料。每发现一小块还没上色的陆地，就登记“新岛 +1”，然后沿着上下左右把整块相连的陆地都刷成同一种颜色；刷完再继续巡检。斜对角的两块地虽然挨着角，但没有路相连，必须登记成两座岛。</p><ul><li>颜料桶就是 visited 数组，刷过的格子不再重复计数。</li><li>登记次数就是 islands，巡检顺序不影响最终数量。</li><li>用栈刷是“走到哪刷到哪”，用队列刷是“一圈一圈往外刷”，结果相同。</li></ul>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：对每块陆地单独数邻居</div><div class=\"compare-body\"><ul><li>如果只检查每个陆地格子周围有没有其他陆地，就会把同一座岛拆成很多份，重复计数。</li><li>想避免重复就要对每块陆地两两比较是否连通，最坏时间 O((mn)²)。</li></ul><div class=\"compare-highlight\">冗余来源：同一座岛被反复遍历，连通关系没有一次性处理。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：一次 flood fill</div><div class=\"compare-body\"><ul><li>扫描到未访问的陆地时 islands 加一，然后立刻用 DFS 或 BFS 把整块连通区域标记完。</li><li>每个格子最多被访问一次，时间 O(mn)，空间 O(mn)（visited 与栈/队列）。</li></ul><div class=\"compare-highlight\">优化依据：连通块只处理一次，扫描与淹没都是线性的。</div></div></div>",

  insightHtml:
    "<p>核心思想：连通块计数 = “新起点的个数”。只要扫描到一个未被访问的陆地，就说明前面的淹没没有覆盖它，它必然属于一座全新的岛。</p><p>状态定义：visited[r][c] 表示该格是否已经被某座岛吞并；islands 表示已经完成的连通块数量。转移：发现 grid[r][c] = 1 且 visited 为 false 时，islands 加一，再从 (r,c) 出发把整块区域全部置为 visited。</p><p>为什么正确：同一连通块内任意两点都有四方向路径相连，flood fill 会沿路径全部访问；不同连通块之间没有路径，因此不会被同一次淹没误吞。每个新起点恰好对应一座新岛，计数既不重复也不遗漏。</p>",

  proofHtml:
    "<p>初始化：visited 全为 false，islands = 0，还没有任何岛被处理。</p><p>保持：扫描到 (r,c) 时，之前所有出现过的陆地要么已被淹没，要么就是当前格。若当前格未访问，说明它不属于任何已完成的岛，islands 加一是安全的；随后的 DFS/BFS 只沿四方向陆地扩展，不会穿越水域。</p><p>终止：所有格子扫描完毕，每块陆地都恰好被淹没一次，islands 等于连通块数量。等价论证：两格属于同一座岛，当且仅当它们之间存在一条只走陆地的四方向路径。</p>",

  walkthroughHtml:
    "<ol><li>初始：4×5 网格，islands = 0，visited 全为 false。</li><li>扫描 (0,0) = 1：islands 变成 1，起点入栈。</li><li>弹出 (0,0)：右邻居 (0,1) 与下邻居 (1,0) 入栈。</li><li>弹出 (1,0)：下邻居 (1,1) 入栈；弹出 (1,1) 与 (0,1) 后，左上 4 格全部染色。</li><li>继续扫描，(2,2) = 1：islands 变成 2，孤立格被淹没。</li><li>扫描 (3,3) = 1：islands 变成 3，(3,4) 入栈后一起染色。</li><li>全部结束：islands = 3，与示例输出一致。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)",
    best: "O(mn)",
    worst: "O(mn)",
    amortized: "O(mn)",
    reason: "每个格子最多被扫描一次、被淹没一次。额外空间来自 visited 数组以及最坏情况下装满整片陆地的栈或队列。",
    prerequisites: ["graph"],
    signals: ["网格连通块", "染色淹没", "DFS 或 BFS", "四方向"]
  },

  figures: [
    {
      id: "fig-island-flood",
      title: "岛屿数量：染色淹没与四方向邻接",
      instruction: "切换视角，点击网格上的热点查看每一块陆地的含义；也可以拖动前后对比滑杆查看染色前后的网格。",
      caption: "同一座岛只数一次：从起点出发沿上下左右扩散，把整块连通区域染色。",
      svgModes: [
        {
          id: "flood-view",
          label: "染色视角：三座岛 + 水域",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="网格染色视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 行 × 5 列：1 是陆地，0 是水域</text>
<g class="diagram-hotspot" data-hotspot="island-a" tabindex="0">
<rect x="92" y="66" width="112" height="112" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
<text x="148" y="128" text-anchor="middle" font-size="16" fill="var(--text-primary)">岛 1：4 格</text>
</g>
<g class="diagram-hotspot" data-hotspot="island-b" tabindex="0">
<rect x="266" y="178" width="54" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
<text x="293" y="212" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
</g>
<g class="diagram-hotspot" data-hotspot="island-c" tabindex="0">
<rect x="382" y="234" width="112" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
<text x="438" y="268" text-anchor="middle" font-size="14" fill="var(--text-primary)">岛 3：2 格</text>
</g>
<g class="diagram-hotspot" data-hotspot="water" tabindex="0">
<rect x="498" y="66" width="168" height="112" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5" stroke-dasharray="5 4"/>
<text x="582" y="128" text-anchor="middle" font-size="13" fill="var(--text-secondary)">水域 0：不计数</text>
</g>
<g class="diagram-hotspot" data-hotspot="count" tabindex="0">
<rect x="92" y="286" width="574" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="379" y="311" text-anchor="middle" font-size="13" fill="var(--text-primary)">新起点出现 3 次，所以 islands = 3</text>
</g>
</svg>`,
          hotspots: [
            { id: "island-a", title: "岛 1：左上 2×2", detail: "左上角的四块陆地彼此上下左右相连，从任意一格出发都能走到另外三格，所以整块只算一座岛，一次淹没就能把四格全部染色完成。", relatedFrame: "trace" },
            { id: "island-b", title: "岛 2：孤立单格", detail: "坐标 (2,2) 的陆地四周都是水域，上下左右没有任何陆地邻居，所以它独自构成第 2 座岛，扫描到它时计数会再增加 1，随后立刻被标记为已访问。", relatedFrame: "trace" },
            { id: "island-c", title: "岛 3：右下两格", detail: "(3,3) 与 (3,4) 左右相邻，属于同一座岛；从 (3,3) 出发把 (3,4) 也染色，计数只增加 1 次，说明相连的陆地必须合并计数，不能一格算一座岛。", relatedFrame: "trace" },
            { id: "water", title: "水域不触发计数", detail: "值为 0 的格子是水域，扫描到它们时只更新当前位置，不改变岛屿计数；访问标记也不会被水域占用，因此水域永远不会被误当成陆地压入栈。", relatedFrame: "trace" },
            { id: "count", title: "计数规则", detail: "答案等于未访问陆地作为起点的次数：本例一共出现 3 次新起点，所以输出 islands = 3，与左上、中间、右下三座岛的边界一一对应，重复扫描旧岛不会再增加计数。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "four-dirs",
          label: "四方向：斜角不算相邻",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="四方向邻接视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">中心陆地只与上下左右相连，四个斜角不算邻居</text>
<g class="diagram-hotspot" data-hotspot="center" tabindex="0"><rect x="350" y="160" width="60" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="380" y="196" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text></g>
<g class="diagram-hotspot" data-hotspot="dir-up" tabindex="0"><rect x="350" y="90" width="60" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="122" text-anchor="middle" font-size="14" fill="var(--text-primary)">上</text></g>
<g class="diagram-hotspot" data-hotspot="dir-down" tabindex="0"><rect x="350" y="238" width="60" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="270" text-anchor="middle" font-size="14" fill="var(--text-primary)">下</text></g>
<g class="diagram-hotspot" data-hotspot="dir-left" tabindex="0"><rect x="280" y="160" width="52" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="306" y="196" text-anchor="middle" font-size="14" fill="var(--text-primary)">左</text></g>
<g class="diagram-hotspot" data-hotspot="dir-right" tabindex="0"><rect x="428" y="160" width="52" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="454" y="196" text-anchor="middle" font-size="14" fill="var(--text-primary)">右</text></g>
<g class="diagram-hotspot" data-hotspot="diagonal" tabindex="0"><rect x="280" y="90" width="52" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="306" y="122" text-anchor="middle" font-size="13" fill="var(--text-secondary)">斜角</text></g>
</svg>`,
          hotspots: [
            { id: "center", title: "中心格 (r,c)", detail: "当前正在被淹没的陆地 (r,c)，它的访问标记已经为真；淹没过程中只有上下左右四个方向会继续扩散，斜角永远不在扩散范围之内。", relatedFrame: "trace" },
            { id: "dir-up", title: "上邻居 (r-1,c)", detail: "上方邻居 (r-1,c) 若为陆地且尚未访问，就会被立即标记并压入栈；如果行号已经是 0，这个方向就超出网格边界，必须先判断再访问。", relatedFrame: "trace" },
            { id: "dir-down", title: "下邻居 (r+1,c)", detail: "下方邻居 (r+1,c) 同样只在行号合法、格子是陆地并且未访问时才入栈；四个方向都检查完，当前格子才算真正处理完毕。", relatedFrame: "trace" },
            { id: "dir-left", title: "左邻居 (r,c-1)", detail: "左侧邻居 (r,c-1) 只在列号大于 0 时存在；水域或已经访问过的格子不会重复入栈，因此每个陆地格子最多被压入一次。", relatedFrame: "trace" },
            { id: "dir-right", title: "右邻居 (r,c+1)", detail: "右侧邻居 (r,c+1) 是四方向中最后检查的一个；四个方向全部检查完后，栈顶元素才算处理完毕，随后弹出下一个格子继续淹没。", relatedFrame: "trace" },
            { id: "diagonal", title: "斜角不是邻居", detail: "斜对角的格子虽然挨着角，但没有上下左右的边相连；如果把它算成邻居，棋盘格会被错误地合并，岛屿数量就会偏小。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      beforeAfter: {
        beforeLabel: "染色前：原始网格",
        afterLabel: "染色后：三座岛",
        sliderLabel: "前后对比滑杆：拖动查看 visited 染色前后",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"染色前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">原始网格：1 与 0 混在一起</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">islands = 0，所有格子都是未访问</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"染色后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">染色后：每座岛的陆地都标记为已访问</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">islands = 3，同一座岛只数一次</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
    },
    {
      id: "fig-dfs-vs-bfs",
      title: "同一座岛：DFS 栈 vs BFS 队列",
      instruction: "切换栈与队列两个视角，点击热点比较后进先出与先进先出的区别；图例可开关“已访问/待访问”图层。",
      caption: "两种遍历访问的格子集合相同，顺序不同：DFS 一路深入，BFS 一圈圈铺开。",
      svgModes: [
        {
          id: "stack-mode",
          label: "DFS 栈：后进先出",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="DFS 栈视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">DFS 栈：从栈顶弹出，邻居压到栈顶</text>
<g class="diagram-hotspot" data-hotspot="stack-top" tabindex="0"><rect x="270" y="80" width="220" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="380" y="110" text-anchor="middle" font-size="14" fill="var(--text-primary)">栈顶 (1,1)</text></g>
<g class="diagram-hotspot" data-hotspot="stack-mid" tabindex="0"><rect x="270" y="136" width="220" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="166" text-anchor="middle" font-size="14" fill="var(--text-primary)">(0,1)</text></g>
<g class="diagram-hotspot" data-hotspot="stack-bottom" tabindex="0"><rect x="270" y="192" width="220" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="222" text-anchor="middle" font-size="14" fill="var(--text-primary)">栈底 (0,0)</text></g>
<g class="diagram-hotspot" data-hotspot="stack-rule" tabindex="0"><rect x="100" y="270" width="560" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">最后压入的 (1,1) 最先弹出：后进先出</text></g>
</svg>`,
          hotspots: [
            { id: "stack-top", title: "栈顶元素", detail: "栈顶是最后压入的 (1,1)，深度优先搜索下一步一定弹出它，所以会沿着这条路径继续深入，而不是回到更早入栈的起点。", relatedFrame: "contrast" },
            { id: "stack-mid", title: "中间元素", detail: "中间的 (0,1) 比栈顶更早入栈，只能等 (1,1) 以及它引出的整条分支全部处理完，才轮得到自己弹出，这就是后进先出的直接后果。", relatedFrame: "contrast" },
            { id: "stack-bottom", title: "栈底元素", detail: "栈底的 (0,0) 是最早的起点，只有整座岛都被淹没、栈里的元素全部弹空时，它才会最后离场，因此栈底代表最老的待处理任务。", relatedFrame: "contrast" },
            { id: "stack-rule", title: "后进先出规则", detail: "后进先出规则让深度优先搜索天然走一条路走到黑；如果邻居按上、下、左、右的顺序压栈，那么弹出的顺序正好相反，先处理右邻居。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        },
        {
          id: "queue-mode",
          label: "BFS 队列：先进先出",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="BFS 队列视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">BFS 队列：从队头取出，邻居排到队尾</text>
<g class="diagram-hotspot" data-hotspot="queue-head" tabindex="0"><rect x="100" y="90" width="150" height="48" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="175" y="120" text-anchor="middle" font-size="14" fill="var(--text-primary)">队头 (0,0)</text></g>
<g class="diagram-hotspot" data-hotspot="queue-mid" tabindex="0"><rect x="270" y="90" width="150" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="345" y="120" text-anchor="middle" font-size="14" fill="var(--text-primary)">(0,1)</text></g>
<g class="diagram-hotspot" data-hotspot="queue-tail" tabindex="0"><rect x="440" y="90" width="150" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="515" y="120" text-anchor="middle" font-size="14" fill="var(--text-primary)">队尾 (1,1)</text></g>
<g class="diagram-hotspot" data-hotspot="queue-rule" tabindex="0"><rect x="100" y="270" width="560" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">最早入队的 (0,0) 最先出队：先进先出</text></g>
</svg>`,
          hotspots: [
            { id: "queue-head", title: "队头元素", detail: "队头 (0,0) 是最早进入队列的格子，广度优先搜索先取出它，保证所有距离起点一步的格子都排在两步的格子之前被处理。", relatedFrame: "contrast" },
            { id: "queue-mid", title: "中间元素", detail: "中间的 (0,1) 与 (1,1) 排在队头后面，必须等前面的格子全部出队后才轮到它们，这就是先进先出带来的按层推进。", relatedFrame: "contrast" },
            { id: "queue-tail", title: "队尾元素", detail: "队尾 (1,1) 是最晚入队的邻居，广度优先搜索只有在更早入队的格子处理完之后才会碰到它，所以队尾总代表当前最远的一层。", relatedFrame: "contrast" },
            { id: "queue-rule", title: "先进先出规则", detail: "先进先出规则让广度优先搜索按层推进：距离起点一步的格子全部处理完，才开始处理距离两步的格子，因此第一次到达某格时走的就是最短步数。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        }
      ],
      beforeAfter: {
        beforeLabel: "DFS 顺序",
        afterLabel: "BFS 顺序",
        sliderLabel: "前后对比滑杆：拖动查看同一座岛的两种访问顺序",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"DFS 顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">DFS：(0,0) → (0,1) → (1,1) → (1,0)</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">先深入一条分支，再回头</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"BFS 顺序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">BFS：(0,0) → (0,1) → (1,0) → (1,1)</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">先铺满一层，再进入下一层</text></svg>"
      },
      legend: [
        { name: "visited", label: "已访问" },
        { name: "pending", label: "待访问" }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-dfs",
      title: "DFS 染色：每发现新起点就淹没整座岛",
      kind: "trace",
      visualizerType: "graph",
      summary: "主场景演示递归思路的显式栈 DFS：外层双循环扫描每个格子，遇到未访问的陆地就让 islands 加一，并把整块四方向连通区域全部染色。帧里同时展示网格状态、DFS 栈内容与当前坐标，能清楚看到“新起点”与“旧岛重复扫描”的区别。",
      presets: [
        { label: "常规：4 行 5 列共 3 座岛", value: "11000;11000;00100;00011", explanation: "左上 2×2、中间单格、右下两格，答案是 3。" },
        { label: "边界：全 1 的 3×3 网格", value: "111;111;111", explanation: "整片陆地都连通，答案应为 1，用来检查不会重复计数。" },
        { label: "反直觉：棋盘格 5 座岛", value: "101;010;101", explanation: "每个 1 的上下左右都是 0，斜角虽然相邻但不算连通，答案应为 5。" }
      ],
      inputHint: {
        hint: "用分号分行、逗号或空格分列，只填 0 和 1，例如：11000;11000;00100",
        placeholder: "例如：11000;11000;00100;00011",
        example: "11000;11000;00100;00011",
        limits: "1~8 行，每行 1~10 列，必须是矩形网格；空串、非法字符、超长输入都会返回 ok:false"
      },
      parseInput: parseGridInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["def num_islands", "函数入口：接收二维 0/1 网格。"],
          ["visited = [[False]", "visited 与网格同尺寸，记录哪些陆地已经被淹没。"],
          ["if grid[r][c] == 0", "递归出口：越界、水域或已访问都直接返回。"],
          ["visited[r][c] = True", "染色：标记当前陆地，避免同一次淹没里重复访问。"],
          ["dfs(r - 1, c)", "向四个方向递归扩散，斜角不在其中。"],
          ["islands += 1", "只有未访问的陆地才会触发计数，保证每座岛只加一次。"],
          ["return islands", "返回连通块总数作为答案。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function numIslands", "函数入口：接收二维 0/1 网格。"],
          ["const visited", "用二维布尔数组记录访问状态。"],
          ["function dfs(r, c)", "内部递归函数，负责淹没一整块连通区域。"],
          ["if (grid[r][c] === 0", "递归出口：越界、水域或已访问都直接返回。"],
          ["visited[r][c] = true", "染色：标记当前陆地。"],
          ["dfs(r - 1, c)", "四个方向依次扩散。"],
          ["islands += 1", "新起点出现时才计数。"],
          ["return islands", "返回最终岛屿数量。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：扫描到 (r,c) 时，islands 等于它之前所有陆地形成的连通块数量，且这些块已全部标记为 visited。",
      quizPromptCount: 1,
      ariaLabel: "岛屿数量 DFS 动画舞台：网格染色与栈状态同步展示。"
    },
    {
      id: "scene-contrast-dfs-bfs",
      title: "对照：同一座岛，DFS 栈 vs BFS 队列",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary: "对照场景让同一块陆地区域同时被 DFS 栈和 BFS 队列处理：每帧弹出栈顶或取出队头，并把两者的访问顺序并排记录。它演示两种遍历的格子集合完全相同，只是 DFS 后进先出、BFS 先进先出，顺序不同但岛屿数量一致。",
      presets: [
        { label: "常规：2×2 的一座岛", value: "110;110", explanation: "4 格全部连通，可清楚看到两种结构的顺序差异。" },
        { label: "边界：对角两块陆地", value: "10;01", explanation: "两格斜着相邻但并不连通，应算 2 座岛。" },
        { label: "反直觉：棋盘格 5 座岛", value: "101;010;101", explanation: "五块孤立陆地，每座岛都只有 1 格，顺序对比更直观。" }
      ],
      inputHint: {
        hint: "与主场景相同的网格格式：分号分行，0/1 表示水域与陆地",
        placeholder: "例如：110;110",
        example: "110;110",
        limits: "1~8 行，每行 1~10 列；空串、非 0/1 字符与超长输入返回 ok:false"
      },
      parseInput: parseGridInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def flood_orders", "同时运行栈 DFS 与队列 BFS，返回两种访问顺序。"],
          ["stack = [(sr, sc)]", "栈与队列都从同一座岛的起点出发。"],
          ["while stack or queue", "任一结构还有元素就继续，直到两者都清空。"],
          ["r, c = stack.pop()", "DFS 从栈顶取元素，后进先出。"],
          ["r, c = queue.popleft()", "BFS 从队头取元素，先进先出。"],
          ["dfs_order.append", "记录 DFS 实际访问的格子顺序。"],
          ["bfs_order.append", "记录 BFS 实际访问的格子顺序。"],
          ["return dfs_order, bfs_order", "返回两个顺序，用于对比集合相同而顺序不同。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function floodOrders", "同时运行栈 DFS 与队列 BFS。"],
          ["const stack = [[sr, sc]]", "两个结构共享同一起点。"],
          ["while (stack.length || queue.length)", "任一结构非空就继续。"],
          ["const [r, c] = stack.pop()", "栈顶弹出，后进先出。"],
          ["const [r, c] = queue.shift()", "队头取出，先进先出。"],
          ["dfsOrder.push", "记录 DFS 访问顺序。"],
          ["bfsOrder.push", "记录 BFS 访问顺序。"],
          ["return [dfsOrder, bfsOrder]", "返回两种顺序用于对比。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：两个结构里的格子都已标记为已访问，因此同一座岛不会被任何一方重复处理。",
      quizPromptCount: 1,
      ariaLabel: "DFS 栈与 BFS 队列对照动画舞台：同步展示两种容器的弹出顺序。"
    }
  ],

  pitfalls: [
    {
      title: "把斜角也当成相邻",
      badHtml: "<p>错误做法：在八个方向（含四个斜角）上扩散，导致斜对角的陆地被合并成同一座岛。</p>",
      goodHtml: "<p>正确做法：只检查上下左右四个方向，斜角没有边相连，不算同一座岛。</p>",
      badCode: "for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {\n  dfs(r + dr, c + dc);\n}",
      goodCode: "for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {\n  dfs(r + dr, c + dc);\n}",
      why: "题目只把上下左右相邻的陆地算成连通；加上斜角会把棋盘格 101;010;101 错误地数成 1 座岛，而正确答案是 5。"
    },
    {
      title: "发现陆地时不标记，导致重复计数或死循环",
      badHtml: "<p>错误做法：入栈时不标记 visited，出栈时才判断，甚至忘记判断，同一格会被反复压入。</p>",
      goodHtml: "<p>正确做法：一旦决定压入栈或队列，就立即标记 visited，保证每个格子最多进入结构一次。</p>",
      badCode: "stack.push([r, c]);\nwhile (stack.length) {\n  const [cr, cc] = stack.pop();\n  islands += 1;\n  for (const [dr, dc] of dirs) stack.push([cr + dr, cc + dc]);\n}",
      goodCode: "visited[r][c] = true;\nstack.push([r, c]);\nwhile (stack.length) {\n  const [cr, cc] = stack.pop();\n  for (const [dr, dc] of dirs) {\n    const nr = cr + dr, nc = cc + dc;\n    if (inBounds(nr, nc) && grid[nr][nc] === 1 && !visited[nr][nc]) {\n      visited[nr][nc] = true;\n      stack.push([nr, nc]);\n    }\n  }\n}",
      why: "不标记就压栈会让 2×2 的岛产生大量重复格子，帧数与计数都失控；标记后再压栈，每个格子恰好处理一次。"
    }
  ],

  interview: [
    {
      question: "DFS、BFS、并查集都能数岛屿，你会怎么选？",
      answer: "网格规模中等、只要求连通块数量时，DFS 代码最短；担心递归深度或需要按层扩散时用 BFS；如果后续要动态加入陆地（例如不断把 0 改成 1），并查集更合适，因为合并只需近似 O(1)。",
      followUp: "如果网格 10^6 个格子，递归 DFS 可能栈溢出，你会怎么改写？"
    },
    {
      question: "空间复杂度能不能降到 O(1) 额外数组？",
      answer: "可以原地修改网格：访问过的陆地直接改成 0（或另一个标记值），用输入本身当 visited。代价是会破坏原始数据，如果调用方还需要原网格，就必须先拷贝。",
      followUp: "原地修改和额外 visited 数组各有什么取舍？"
    }
  ],

  quiz: [
    {
      question: "在 4 方向连通的定义下，网格 101;010;101 的岛屿数量是？",
      options: ["5", "1", "3"],
      answerIndex: 0,
      explanation: "五个 1 彼此只在斜角相邻，没有上下左右的边相连，所以每个 1 都是独立的一座岛。"
    },
    {
      question: "flood fill 把 visited 标记放在“入栈前”而不是“出栈后”，主要好处是？",
      options: ["每个格子最多入栈一次，帧数与时间复杂度可控", "可以少写一行代码", "岛屿数量会自动翻倍"],
      answerIndex: 0,
      explanation: "入栈前标记能阻止同一格子被多个邻居重复压栈，保证总工作量是 O(mn)。"
    },
    {
      question: "全 1 的 3×3 网格答案是多少？",
      options: ["1", "9", "3"],
      answerIndex: 0,
      explanation: "九格全部四方向连通，只需从 (0,0) 出发淹没一次，islands = 1。"
    },
    {
      question: "岛屿数量算法的时间复杂度是？",
      options: ["O(mn)", "O(m²n²)", "O(m+n)"],
      answerIndex: 0,
      explanation: "每个格子最多被扫描一次、被淹没一次，总操作数与格子总数成正比。"
    }
  ],

  relatedProblems: [
    { id: "lc0994", reason: "腐烂的橘子同样在网格上做多源 BFS，只是扩散源不止一个。" },
    { id: "lc0207", reason: "课程表把依赖关系抽象成有向图，同样是图遍历与连通性判断。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
