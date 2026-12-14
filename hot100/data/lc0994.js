/* ==========================================================================
   hot100/data/lc0994.js — LeetCode 994：腐烂的橘子（中等，图论）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 网格输入使用“分号分行、逗号分列”的 0/1/2 字符串：0 空、1 新鲜、2 腐烂
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_ROWS = 8;
const MAX_COLS = 10;

/** 网格文本 → 二维数组；0 空、1 新鲜、2 腐烂；非法输入返回温和中文错误。 */
function parseGridInput(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入由 0/1/2 组成的网格，用分号分行，例如：211;110;011" };
    }
    if (text.length > 300) {
      return { ok: false, error: `输入过长，最多 ${MAX_ROWS} 行 × ${MAX_COLS} 列，请精简后再试。` };
    }
    const body = text.replace(/[\[\]"]/g, "");
    const rawRows = body.split(/[;\n]+/).filter((row) => row.trim() !== "");
    if (!rawRows.length) {
      return { ok: false, error: "没有读到任何一行，请写成 211;110;011 这样的网格。" };
    }
    if (rawRows.length > MAX_ROWS) {
      return { ok: false, error: `行数 ${rawRows.length} 超过动画上限 ${MAX_ROWS} 行。` };
    }
    const grid = [];
    for (let r = 0; r < rawRows.length; r += 1) {
      const line = rawRows[r].trim();
      const tokens = /^[012,，\s]+$/.test(line)
        ? line.match(/[012]/g) || []
        : line.split(/[,，\s]+/).filter((token) => token !== "");
      if (!tokens.length) {
        return { ok: false, error: `第 ${r + 1} 行是空的，每行至少要有 1 个格子。` };
      }
      if (tokens.length > MAX_COLS) {
        return { ok: false, error: `第 ${r + 1} 行有 ${tokens.length} 列，超过动画上限 ${MAX_COLS} 列。` };
      }
      const row = [];
      for (const token of tokens) {
        if (token !== "0" && token !== "1" && token !== "2") {
          return { ok: false, error: `“${token}” 不是合法格子，只能填 0（空）、1（新鲜）或 2（腐烂）。` };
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
    return { ok: false, error: "输入格式有误，请写成 211;110;011 这样的 0/1/2 网格。" };
  }
}

/* ---------------------------------- 工具 ---------------------------------- */

function lineOf(code, needle, occurrence = 1) {
  const lines = code.split("\n");
  let seen = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes(needle)) {
      seen += 1;
      if (seen === occurrence) return i + 1;
    }
  }
  return 1;
}

function noteMap(code, entries) {
  const map = {};
  for (const [needle, text] of entries) map[String(lineOf(code, needle))] = text;
  return map;
}

const DIRS = [
  [-1, 0, "上"],
  [1, 0, "下"],
  [0, -1, "左"],
  [0, 1, "右"]
];

/* ------------------------------- 代码常量 ------------------------------- */

const TRACE_CODE_PY = `from collections import deque

def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    queue = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while queue and fresh > 0:
        size = len(queue)
        minutes += 1
        for _ in range(size):
            r, c = queue.popleft()
            for nr, nc in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    queue.append((nr, nc))
    return minutes if fresh == 0 else -1`;

const TRACE_CODE_JS = `function orangesRotting(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = [];
  let fresh = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh += 1;
    }
  }
  let minutes = 0;
  while (queue.length && fresh > 0) {
    const size = queue.length;
    minutes += 1;
    for (let i = 0; i < size; i += 1) {
      const [r, c] = queue.shift();
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh -= 1;
          queue.push([nr, nc]);
        }
      }
    }
  }
  return fresh === 0 ? minutes : -1;
}`;

const CONTRAST_CODE_PY = `from collections import deque

def minutes_bad(grid):
    rows, cols = len(grid), len(grid[0])
    queue = deque((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2)
    minutes = 0
    while queue:
        r, c = queue.popleft()
        minutes += 1          # 错误：每个橘子都算一分钟
        for nr, nc in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                grid[nr][nc] = 2
                queue.append((nr, nc))
    return minutes

def minutes_good(grid):
    rows, cols = len(grid), len(grid[0])
    queue = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while queue and fresh > 0:
        for _ in range(len(queue)):   # 只处理当前这一层
            r, c = queue.popleft()
            for nr, nc in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    queue.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1`;

const CONTRAST_CODE_JS = `function minutesBad(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) if (grid[r][c] === 2) queue.push([r, c]);
  }
  let minutes = 0;
  while (queue.length) {
    const [r, c] = queue.shift();
    minutes += 1; // 错误：每个橘子都算一分钟
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
        grid[nr][nc] = 2;
        queue.push([nr, nc]);
      }
    }
  }
  return minutes;
}

function minutesGood(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = [];
  let fresh = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh += 1;
    }
  }
  let minutes = 0;
  while (queue.length && fresh > 0) {
    const size = queue.length;
    for (let i = 0; i < size; i += 1) {
      const [r, c] = queue.shift();
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh -= 1;
          queue.push([nr, nc]);
        }
      }
    }
    minutes += 1;
  }
  return fresh === 0 ? minutes : -1;
}`;

/* ------------------------------- 主 trace ------------------------------- */

function traceGenerateSteps(data) {
  const grid = data.grid.map((row) => row.slice());
  const rows = grid.length;
  const cols = grid[0].length;
  const steps = [];
  const queue = [];
  let fresh = 0;
  let minutes = 0;
  let quizPlaced = false;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh += 1;
    }
  }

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
        if (value === 2) state = "done";
        if (active && active[0] === r && active[1] === c) state = "active";
        return { value: String(value), state };
      })
    ),
    sidePanel: [
      { title: "分钟 minutes", items: [`minutes = ${minutes}`] },
      { title: "新鲜橘子 fresh", items: [`fresh = ${fresh}`] },
      {
        title: "本批队列（队头 → 队尾）",
        items: queue.length ? queue.map((cell, i) => `${i + 1}. (${cell[0]},${cell[1]})`) : ["（空）"]
      }
    ]
  });

  push({
    title: `初始化：${rows} 行 × ${cols} 列，腐烂源 ${queue.length} 个，新鲜橘子 ${fresh} 个`,
    description: `先把所有值为 2 的腐烂橘子放进队列，作为多源 BFS 的第 0 层；同时统计新鲜橘子 fresh = ${fresh}，minutes 从 0 开始。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "queue = deque()"), lineOf(TRACE_CODE_PY, "fresh += 1")],
      js: [lineOf(TRACE_CODE_JS, "const queue = []"), lineOf(TRACE_CODE_JS, "let fresh = 0")]
    },
    variables: [
      { name: "腐烂源", value: String(queue.length), changed: true },
      { name: "fresh", value: String(fresh), changed: true },
      { name: "minutes", value: "0", changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：队列里永远只放已经腐烂的橘子，且它们按腐烂的先后分层排列。",
    annotation: "统计初始腐烂源与新鲜橘子"
  });

  while (queue.length && fresh > 0) {
    const size = queue.length;
    minutes += 1;
    push({
      title: `第 ${minutes} 分钟开始：本批 ${size} 个橘子`,
      description: `队列当前有 ${size} 个橘子，它们都属于同一层；这一整批处理完后 minutes 才加一，所以每个橘子只按“距离腐烂源几步”计时。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "size = len(queue)"), lineOf(TRACE_CODE_PY, "minutes += 1")],
        js: [lineOf(TRACE_CODE_JS, "const size = queue.length"), lineOf(TRACE_CODE_JS, "minutes += 1")]
      },
      variables: [
        { name: "minutes", value: String(minutes), changed: true },
        { name: "本批大小", value: String(size), changed: true },
        { name: "fresh", value: String(fresh), changed: false }
      ],
      visual: visual(null),
      invariant: `不变量：第 ${minutes} 分钟只处理上一分钟新腐烂的那 ${size} 个橘子。`
    });

    for (let i = 0; i < size; i += 1) {
      const [r, c] = queue.shift();
      const popFrame = {
        title: `出队 (${r},${c})，检查四个方向`,
        description: `从队头取出 (${r},${c})，它是第 ${minutes} 分钟这一层的橘子；接下来依次检查上、下、左、右四个邻居。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "r, c = queue.popleft()")],
          js: [lineOf(TRACE_CODE_JS, "const [r, c] = queue.shift()")]
        },
        variables: [
          { name: "出队", value: `(${r},${c})`, changed: true },
          { name: "队列长度", value: String(queue.length), changed: true }
        ],
        visual: visual([r, c])
      };
      if (!quizPlaced) {
        popFrame.quizPrompt = {
          question: `第 ${minutes} 分钟出队 (${r},${c}) 后，发现一个新鲜邻居，应该？`,
          options: ["把它变成腐烂并入队，同时 fresh 减 1", "直接把它丢弃，fresh 不变", "把 minutes 再加 1"],
          answerIndex: 0,
          explanation: "新鲜邻居被腐烂后要入队等待下一分钟扩散，并且新鲜计数减一；minutes 只在整批处理完后加一。"
        };
        quizPlaced = true;
      }
      push(popFrame);

      for (const [dr, dc, name] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        const out = nr < 0 || nr >= rows || nc < 0 || nc >= cols;
        const value = out ? "越界" : grid[nr][nc];
        let outcome;
        if (out) outcome = "超出网格边界，跳过";
        else if (grid[nr][nc] === 0) outcome = "是空格 0，跳过";
        else if (grid[nr][nc] === 2) outcome = "已经腐烂，跳过";
        else {
          grid[nr][nc] = 2;
          fresh -= 1;
          queue.push([nr, nc]);
          outcome = "是新鲜橘子，腐烂后入队，fresh 减 1";
        }
        push({
          title: `${name}邻居 (${nr},${nc})：${out ? "越界" : value}，${outcome.split("，")[0]}`,
          description: `检查 (${r},${c}) 的${name}邻居 (${nr},${nc})，值为 ${value}：${outcome}；当前 fresh = ${fresh}，队列长度 ${queue.length}。`,
          codeLines: {
            py: [lineOf(TRACE_CODE_PY, "if 0 <= nr < rows"), lineOf(TRACE_CODE_PY, "grid[nr][nc] = 2")],
            js: [lineOf(TRACE_CODE_JS, "if (nr >= 0"), lineOf(TRACE_CODE_JS, "grid[nr][nc] = 2")]
          },
          variables: [
            { name: "邻居", value: `(${nr},${nc})`, changed: true },
            { name: "fresh", value: String(fresh), changed: !out && value === 1 },
            { name: "队列长度", value: String(queue.length), changed: !out && value === 1 }
          ],
          visual: visual(out ? [r, c] : [nr, nc]),
          annotation: `${name}邻居检查`
        });
      }
    }
  }

  const answer = fresh === 0 ? minutes : -1;
  push({
    title: `结束：fresh = ${fresh}，答案 = ${answer}`,
    description:
      fresh === 0
        ? `所有新鲜橘子都已经腐烂，最后一批在第 ${minutes} 分钟完成，所以返回 ${minutes}。`
        : `队列已空但还剩下 ${fresh} 个新鲜橘子，它们与任何腐烂源都不连通，所以返回 -1 表示无法全部腐烂。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return minutes if fresh == 0 else -1")],
      js: [lineOf(TRACE_CODE_JS, "return fresh === 0 ? minutes : -1")]
    },
    variables: [
      { name: "minutes", value: String(minutes), changed: true },
      { name: "fresh", value: String(fresh), changed: true },
      { name: "答案", value: String(answer), changed: true }
    ],
    visual: visual(null),
    annotation: "多源 BFS 结束"
  });

  return steps;
}

/* ------------------------------- 对照场景 ------------------------------- */

function contrastGenerateSteps(data) {
  const badGrid = data.grid.map((row) => row.slice());
  const goodGrid = data.grid.map((row) => row.slice());
  const rows = badGrid.length;
  const cols = badGrid[0].length;
  const steps = [];
  const badQueue = [];
  const goodQueue = [];
  let badMinutes = 0;
  let goodMinutes = 0;
  let goodFresh = 0;
  let quizPlaced = false;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (badGrid[r][c] === 2) badQueue.push([r, c]);
      if (goodGrid[r][c] === 2) goodQueue.push([r, c]);
      else if (goodGrid[r][c] === 1) goodFresh += 1;
    }
  }

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (which, recent) => ({
    type: "stack-queue",
    containers: [
      {
        title: "不分层队列（错误计时）",
        kind: "queue",
        items: [
          ...(which === "bad" && recent
            ? [{ value: `(${recent[0]},${recent[1]})`, subLabel: "刚出队", state: "active" }]
            : []),
          ...badQueue.map((cell) => ({ value: `(${cell[0]},${cell[1]})`, state: "idle" }))
        ],
        capacity: Math.max(1, badQueue.length + (which === "bad" && recent ? 1 : 0))
      },
      {
        title: "分层队列（正确计时）",
        kind: "queue",
        items: [
          ...(which === "good" && recent
            ? [{ value: `(${recent[0]},${recent[1]})`, subLabel: "本层", state: "active" }]
            : []),
          ...goodQueue.map((cell) => ({ value: `(${cell[0]},${cell[1]})`, state: "idle" }))
        ],
        capacity: Math.max(1, goodQueue.length + (which === "good" && recent ? 1 : 0))
      }
    ]
  });

  push({
    title: `初始化：${rows} 行 × ${cols} 列，两种队列都装入全部腐烂源`,
    description: `同一张网格复制两份：左边每个橘子出队就让 minutes 加一，右边只在整层处理完后才加一；新鲜橘子共 ${goodFresh} 个。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "def minutes_bad"), lineOf(CONTRAST_CODE_PY, "def minutes_good")],
      js: [lineOf(CONTRAST_CODE_JS, "function minutesBad"), lineOf(CONTRAST_CODE_JS, "function minutesGood")]
    },
    variables: [
      { name: "bad minutes", value: "0", changed: true },
      { name: "good minutes", value: "0", changed: true },
      { name: "good fresh", value: String(goodFresh), changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：两种写法处理的是同一批橘子，差别只在 minutes 增加的时机。"
  });

  while (badQueue.length) {
    const [r, c] = badQueue.shift();
    badMinutes += 1;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (badGrid[nr][nc] !== 1) continue;
      badGrid[nr][nc] = 2;
      badQueue.push([nr, nc]);
    }
    push({
      title: `不分层：弹出 (${r},${c})，minutes 变成 ${badMinutes}`,
      description: `每弹出一个橘子就把 minutes 加一，所以 (${r},${c}) 单独占了一分钟；同一层的其他橘子会被算成更晚的时间，最终答案偏大。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "minutes += 1          # 错误")],
        js: [lineOf(CONTRAST_CODE_JS, "minutes += 1; // 错误")]
      },
      variables: [
        { name: "bad minutes", value: String(badMinutes), changed: true },
        { name: "bad 队列", value: String(badQueue.length), changed: true }
      ],
      visual: visual("bad", [r, c])
    });
  }

  push({
    title: `不分层结束：得到 ${badMinutes} 分钟（偏大）`,
    description: `队列清空时 bad minutes = ${badMinutes}；它把每个橘子都当成独立一分钟，忽略了同一层可以并行腐烂的事实。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return minutes")],
      js: [lineOf(CONTRAST_CODE_JS, "return minutes;")]
    },
    variables: [{ name: "bad minutes", value: String(badMinutes), changed: false }],
    visual: visual(null)
  });

  while (goodQueue.length && goodFresh > 0) {
    const size = goodQueue.length;
    for (let i = 0; i < size; i += 1) {
      const [r, c] = goodQueue.shift();
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (goodGrid[nr][nc] !== 1) continue;
        goodGrid[nr][nc] = 2;
        goodFresh -= 1;
        goodQueue.push([nr, nc]);
      }
      push({
        title: `分层：第 ${goodMinutes + 1} 分钟弹出 (${r},${c})`,
        description: `本层共有 ${size} 个橘子，( ${r},${c} ) 只是其中之一；minutes 暂时不变，等整层 ${size} 个全部处理完才加一。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "for _ in range(len(queue))"), lineOf(CONTRAST_CODE_PY, "r, c = queue.popleft()")],
          js: [lineOf(CONTRAST_CODE_JS, "const size = queue.length"), lineOf(CONTRAST_CODE_JS, "const [r, c] = queue.shift()")]
        },
        variables: [
          { name: "good minutes", value: String(goodMinutes), changed: false },
          { name: "本层剩余", value: String(size - i), changed: true },
          { name: "good fresh", value: String(goodFresh), changed: true }
        ],
        visual: visual("good", [r, c])
      });
    }
    goodMinutes += 1;
    push({
      title: `第 ${goodMinutes} 分钟整层完成`,
      description: `这一层 ${size} 个橘子全部处理完，minutes 才从 ${goodMinutes - 1} 加到 ${goodMinutes}；剩余新鲜橘子 ${goodFresh} 个。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "minutes += 1", 2)],
        js: [lineOf(CONTRAST_CODE_JS, "minutes += 1;", 2)]
      },
      variables: [
        { name: "good minutes", value: String(goodMinutes), changed: true },
        { name: "good fresh", value: String(goodFresh), changed: false }
      ],
      visual: visual(null)
    });
  }

  const goodAnswer = goodFresh === 0 ? goodMinutes : -1;
  if (goodFresh > 0) {
    push({
      title: `剩余 ${goodFresh} 个新鲜橘子不可达`,
      description: `分层队列已经清空，但还有 ${goodFresh} 个新鲜橘子没有被腐烂，说明它们被空格隔开，答案必须是 -1。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "return minutes if fresh == 0 else -1", 2)],
        js: [lineOf(CONTRAST_CODE_JS, "return fresh === 0 ? minutes : -1", 2)]
      },
      variables: [
        { name: "good fresh", value: String(goodFresh), changed: false },
        { name: "good 答案", value: "-1", changed: true }
      ],
      visual: visual(null)
    });
  }

  const compareFrame = {
    title: `对比：不分层 ${badMinutes} 分钟 vs 分层 ${goodAnswer}`,
    description: `不分层算出 ${badMinutes} 分钟，分层算出 ${goodAnswer}；两者的差距来自“同一层并行腐烂”这一点，正确答案是分层的 ${goodAnswer}。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return minutes if fresh == 0 else -1", 2)],
      js: [lineOf(CONTRAST_CODE_JS, "return fresh === 0 ? minutes : -1", 2)]
    },
    variables: [
      { name: "bad minutes", value: String(badMinutes), changed: false },
      { name: "good 答案", value: String(goodAnswer), changed: true }
    ],
    visual: visual(null)
  };
  if (!quizPlaced) {
    compareFrame.quizPrompt = {
      question: `为什么不分层写法会比正确答案大？`,
      options: ["它每弹出一个橘子就把 minutes 加一，把同一层拆成了多分钟", "它忘记统计新鲜橘子", "它的队列是先进先出的"],
      answerIndex: 0,
      explanation: "分层 BFS 一轮处理一整层，minutes 只在层末加一；不分层写法每个橘子都加一，自然偏大。"
    };
    quizPlaced = true;
  }
  push(compareFrame);

  push({
    title: `分层答案确认：${goodAnswer}`,
    description: `最终分层写法返回 ${goodAnswer}；如果还剩新鲜橘子则是 -1，否则就是完整腐烂所需的最少分钟数。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return minutes if fresh == 0 else -1", 2)],
      js: [lineOf(CONTRAST_CODE_JS, "return fresh === 0 ? minutes : -1", 2)]
    },
    variables: [{ name: "答案", value: String(goodAnswer), changed: true }],
    visual: visual(null)
  });

  return steps;
}

/* ------------------------------- PROBLEM_DATA ------------------------------- */

const PROBLEM_DATA = {
  id: "lc0994",
  number: 994,
  order: 52,
  title: "腐烂的橘子",
  difficulty: "中等",
  categoryId: "graph",
  oneLiner: "把所有腐烂橘子当成多源起点，按分钟分层 BFS 扩散，最后检查是否还有新鲜橘子。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：网格里 0 是空格、1 是新鲜橘子、2 是腐烂橘子。每一分钟，腐烂橘子会把上下左右相邻的新鲜橘子也变腐烂。请返回“所有橘子都腐烂”所需的最少分钟数；如果永远无法全部腐烂，返回 -1；如果一开始就没有新鲜橘子，返回 0。</p><p>关键点是“多个腐烂源同时扩散”和“同一分钟内的腐烂是并行的”，因此需要多源 BFS，并按层计时。</p>",
    examples: [
      {
        input: "211;110;011",
        output: "4",
        explanation: "第 1 分钟 (0,1) 与 (1,0) 腐烂，第 2 分钟 (0,2) 与 (1,1)，第 3 分钟 (2,1)，第 4 分钟 (2,2)，全部腐烂所以答案是 4。"
      },
      {
        input: "2010;0101;2002",
        output: "-1",
        explanation: "(0,2)、(1,1) 等新鲜橘子被空格隔开，任何腐烂源都到不了，所以返回 -1。"
      }
    ],
    constraints: [
      "每格只取 0、1、2：分别代表空、新鲜、腐烂，其他字符会被解析层拒绝。",
      "网格至少 1 行 1 列：单格时要么无新鲜橘子返回 0，要么本身就是新鲜橘子且无腐烂源返回 -1。",
      "动画最多 8 行 × 10 列：规模过大时帧数会超过上限，因此解析层直接给出温和提示。",
      "可以没有腐烂源：此时若存在新鲜橘子就返回 -1，若全是空格则返回 0。",
      "可以没有新鲜橘子：直接返回 0，不需要任何一分钟。"
    ],
    terms: ["多源 BFS：所有腐烂源同时入队", "层 / 批次：同一分钟扩散的橘子集合", "fresh：剩余新鲜橘子数量", "不可达：被空格隔开、永远无法腐烂"]
  },

  hints: [
    "识别题型（recognition）：看到“每一分钟向四方向扩散”“多个起点同时开始”，就是多源 BFS。",
    "找不变量（invariant）：队列中的橘子按距离源的步数分层，第 k 层全部出队后才进入第 k+1 层。",
    "选数据结构（structure）：队列存腐烂橘子，另用一个计数器维护新鲜橘子数量，最后用它判断 0 还是 -1。"
  ],

  analogyHtml:
    "<p>生活类比：一筐橘子放在格子里，几个角落已经霉变。霉变每分钟只向上下左右传染一格，而且所有霉变点同时传染。你想知道多久整筐都会坏：先记下所有霉变点，按“分钟”一批一批处理，每一批只统计这一分钟新坏掉的橘子；如果最后还有好橘子却再也传染不到，就说明它们被空格隔离了。</p><ul><li>霉变点就是多源起点，先全部入队。</li><li>每一分钟是一层，层内并行、层间串行。</li><li>好橘子计数归零才算成功，否则是 -1。</li></ul>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：每一轮全网格扫描</div><div class=\"compare-body\"><ul><li>每一分钟把整个网格扫一遍，把新鲜橘子改成腐烂，直到不再变化。</li><li>时间复杂度 O(mn × 分钟数)，大网格上重复扫描大量无关格子。</li></ul><div class=\"compare-highlight\">冗余来源：没有利用“只有新腐烂的橘子才需要扩散”这一事实。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：多源分层 BFS</div><div class=\"compare-body\"><ul><li>所有腐烂源一次性入队，每一层只处理上一分钟新腐烂的橘子。</li><li>每个格子最多入队一次，时间 O(mn)，空间 O(mn) 用于队列。</li></ul><div class=\"compare-highlight\">优化依据：扩散只沿新鲜邻居发生，层数就是分钟数。</div></div></div>",

  insightHtml:
    "<p>核心思想：把所有腐烂橘子看成一个“超级源点”，它到每个新鲜橘子的最短距离（按四方向步数）就是该橘子腐烂的时间；答案就是所有距离的最大值。</p><p>状态定义：queue 存当前层已腐烂的橘子；fresh 是剩余新鲜橘子数；minutes 是已经完成的层数。转移：取出整整一层，把每个橘子的新鲜邻居变腐烂、入队并让 fresh 减一；这一层全部处理完后 minutes 加一。</p><p>为什么正确：BFS 按距离递增访问，第一次到达某个新鲜橘子时一定是最短时间；同一层的橘子距离相同，必须一起处理，否则分钟数会被算大。最后 fresh 为 0 说明全部可达，答案为 minutes；否则有橘子不可达，返回 -1。</p>",

  proofHtml:
    "<p>初始化：所有腐烂橘子距离为 0，全部入队；新鲜橘子计数为初始值。</p><p>保持：第 k 轮开始时，队列里恰好是距离为 k-1 的橘子；本轮把它们的新鲜邻居标记为距离 k 并入队，因此下一轮队列里恰好是距离为 k 的橘子。</p><p>终止：队列为空或新鲜橘子清零。若清零，最大距离就是 minutes；若队列先空而 fresh 仍大于 0，说明剩下的橘子与任何源都不连通，返回 -1。等价论证：网格上两点连通当且仅当存在一条只走非空格的四方向路径。</p>",

  walkthroughHtml:
    "<ol><li>初始：腐烂源 {(0,0)}，fresh = 6，minutes = 0。</li><li>第 1 分钟：(0,0) 出队，(0,1) 与 (1,0) 变腐烂，队列 2 个，minutes = 1。</li><li>第 2 分钟：两个橘子出队，(0,2) 与 (1,1) 变腐烂，minutes = 2。</li><li>第 3 分钟：(1,1) 的邻居 (2,1) 变腐烂，minutes = 3。</li><li>第 4 分钟：(2,1) 的邻居 (2,2) 变腐烂，fresh = 0，minutes = 4。</li><li>循环结束：fresh 为 0，返回 4。</li></ol>",

  complexity: {
    time: "O(mn)",
    space: "O(mn)",
    best: "O(mn)",
    worst: "O(mn)",
    amortized: "O(mn)",
    reason: "每个橘子最多入队、出队一次。额外空间来自队列（最坏整片网格都是腐烂源）以及固定尺寸的网格副本。",
    prerequisites: ["graph"],
    signals: ["多源 BFS", "分钟分层", "队列批次", "不可达反例"]
  },

  figures: [
    {
      id: "fig-rot-wave",
      title: "腐烂波纹：多源起点与分钟分层",
      instruction: "切换波纹与批次两个视角，点击格子查看每一分钟扩散到哪里；拖动滑杆对比第 0 分钟与第 4 分钟。",
      caption: "多个腐烂源同时扩散，颜色深浅表示腐烂所需的分钟数。",
      svgModes: [
        {
          id: "wave-view",
          label: "波纹视角：3×3 网格的分钟数",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="腐烂波纹视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">数字表示该格腐烂需要的分钟数</text>
<g class="diagram-hotspot" data-hotspot="source" tabindex="0"><rect x="112" y="76" width="72" height="72" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/><text x="148" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text></g>
<g class="diagram-hotspot" data-hotspot="minute1" tabindex="0"><rect x="188" y="76" width="72" height="72" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="224" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
<g class="diagram-hotspot" data-hotspot="minute2" tabindex="0"><rect x="264" y="76" width="72" height="72" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="300" y="118" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
<g class="diagram-hotspot" data-hotspot="minute4" tabindex="0"><rect x="416" y="152" width="72" height="72" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="452" y="194" text-anchor="middle" font-size="16" fill="var(--text-primary)">4</text></g>
<g class="diagram-hotspot" data-hotspot="empty" tabindex="0"><rect x="340" y="76" width="72" height="72" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="376" y="118" text-anchor="middle" font-size="14" fill="var(--text-secondary)">空</text></g>
<g class="diagram-hotspot" data-hotspot="answer" tabindex="0"><rect x="112" y="278" width="536" height="42" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="304" text-anchor="middle" font-size="13" fill="var(--text-primary)">最大分钟数 4 就是答案</text></g>
</svg>`,
          hotspots: [
            { id: "source", title: "腐烂源：第 0 分钟", detail: "坐标为 (0,0) 的橘子一开始就是腐烂的，它属于第 0 层，会最先进入队列，并在一分钟后把上下左右的邻居变腐烂。", relatedFrame: "trace" },
            { id: "minute1", title: "第 1 分钟", detail: "与腐烂源上下左右相邻的新鲜橘子距离为 1，它们会在第一批扩散中同时变腐烂，例如 (0,1) 与 (1,0) 这两个格子；这一层全部处理完之后，分钟数才会从 0 增加到 1。", relatedFrame: "trace" },
            { id: "minute2", title: "第 2 分钟", detail: "距离为 2 的橘子必须等第 1 层的橘子全部出队后才轮到，例如 (0,2) 与 (1,1) 两个格子；这体现了广度优先搜索逐层推进、先近后远的顺序，也保证第一次到达就是最短时间。", relatedFrame: "trace" },
            { id: "minute4", title: "第 4 分钟：最后一格", detail: "最远的 (2,2) 需要 4 步才能被传染到，所以全部腐烂完成的时间就是 4；答案取所有橘子距离中的最大值，而不是最后一个橘子的排队位置。", relatedFrame: "trace" },
            { id: "empty", title: "空格 0：不参与扩散", detail: "值为 0 的格子是空的，既不新鲜也不腐烂，波纹不能穿过它，因此它会把整张网格切成互不连通的区域；只要某个新鲜橘子被空格围住，答案就会变成 -1。", relatedFrame: "trace" },
            { id: "answer", title: "答案规则", detail: "如果所有新鲜橘子都被传染，答案就是最大分钟数；只要还剩一个不可达的新鲜橘子，答案就变成 -1。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "batch-view",
          label: "批次视角：队列里的一层",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="批次队列视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">队列按层排列，for 循环只处理当前 size 个</text>
<g class="diagram-hotspot" data-hotspot="batch0" tabindex="0"><rect x="80" y="90" width="150" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/><text x="155" y="122" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 0 层 (0,0)</text></g>
<g class="diagram-hotspot" data-hotspot="batch1" tabindex="0"><rect x="240" y="90" width="200" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="340" y="122" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 层 (0,1)(1,0)</text></g>
<g class="diagram-hotspot" data-hotspot="batch2" tabindex="0"><rect x="450" y="90" width="230" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="565" y="122" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 层 (0,2)(1,1)</text></g>
<g class="diagram-hotspot" data-hotspot="batch-rule" tabindex="0"><rect x="80" y="240" width="600" height="60" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="266" text-anchor="middle" font-size="13" fill="var(--text-primary)">size = 本层橘子数：只弹出 size 次，minutes 再加一</text><text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-secondary)">这样同一分钟内的扩散才是并行的</text></g>
</svg>`,
          hotspots: [
            { id: "batch0", title: "第 0 层：初始腐烂源", detail: "循环开始之前，所有腐烂橘子都属于第 0 层，它们到自己的距离是 0，会在第一分钟里一起向外扩散；因此初始队列可能同时包含好几个腐烂源。", relatedFrame: "trace" },
            { id: "batch1", title: "第 1 层：一分钟后的新腐烂", detail: "第 0 层处理时新腐烂的橘子全部排到队尾，组成第 1 层；它们的腐烂时间都等于 1，必须在同一轮里被处理，不能按排队先后各自计时。", relatedFrame: "trace" },
            { id: "batch2", title: "第 2 层：两分钟后的新腐烂", detail: "第 1 层整层处理完才轮到第 2 层，层与层之间不会交叉；这样每个橘子的时间就是它到最近腐烂源的最短距离，答案等于最大层号。", relatedFrame: "trace" },
            { id: "batch-rule", title: "size 的作用", detail: "先把 size 记成本层长度，for 循环只弹出 size 次；即使循环中又入队了新橘子，也不会被这一层误处理，minutes 只在层末加一。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      beforeAfter: {
        beforeLabel: "第 0 分钟：只有 1 个腐烂源",
        afterLabel: "第 4 分钟：全部腐烂",
        sliderLabel: "前后对比滑杆：拖动查看扩散前后的网格",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"第 0 分钟\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">第 0 分钟：腐烂源 1 个，新鲜橘子 6 个</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">minutes = 0，队列里只有 (0,0)</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"第 4 分钟\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">第 4 分钟：新鲜橘子清零</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">minutes = 4，返回 4</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
    },
    {
      id: "fig-batch-vs-naive",
      title: "分层计时 vs 不分层计时",
      instruction: "切换两种计时视角，点击热点查看为什么“每个橘子加一分钟”会算错；图例可开关正确与错误计数。",
      caption: "同一层并行腐烂，只有整层处理完才能把分钟数加一。",
      svgModes: [
        {
          id: "naive-view",
          label: "不分层：每个橘子都加一",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="不分层计时视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">单个队列，每弹出一个橘子就让 minutes 加一</text>
<g class="diagram-hotspot" data-hotspot="bad-pop" tabindex="0"><rect x="80" y="84" width="240" height="54" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/><text x="200" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出 (0,0) → 1 分钟</text></g>
<g class="diagram-hotspot" data-hotspot="bad-pop2" tabindex="0"><rect x="80" y="150" width="240" height="54" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/><text x="200" y="183" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出 (0,1) → 2 分钟</text></g>
<g class="diagram-hotspot" data-hotspot="bad-pop3" tabindex="0"><rect x="80" y="216" width="240" height="54" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/><text x="200" y="249" text-anchor="middle" font-size="13" fill="var(--text-primary)">弹出 (1,0) → 3 分钟</text></g>
<g class="diagram-hotspot" data-hotspot="bad-why" tabindex="0"><rect x="360" y="84" width="320" height="186" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="520" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">同一层的三个橘子</text><text x="520" y="150" text-anchor="middle" font-size="13" fill="var(--text-primary)">被拆成了 1、2、3 分钟</text><text x="520" y="180" text-anchor="middle" font-size="13" fill="var(--text-secondary)">答案因此偏大</text><text x="520" y="210" text-anchor="middle" font-size="13" fill="var(--text-secondary)">越靠队尾越吃亏</text></g>
<g class="diagram-hotspot" data-hotspot="bad-result" tabindex="0"><rect x="80" y="292" width="600" height="38" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/><text x="380" y="316" text-anchor="middle" font-size="13" fill="var(--text-primary)">错误结果：分钟数被高估</text></g>
</svg>`,
          hotspots: [
            { id: "bad-pop", title: "第一个弹出的橘子", detail: "队列里第一个橘子 (0,0) 弹出后分钟数立刻变成 1，看起来还合理，因为它是唯一的第 0 层；但接下来每个橘子都会继续加一，问题就出现了。", relatedFrame: "contrast" },
            { id: "bad-pop2", title: "第二个弹出的橘子", detail: "第二个橘子与第一个其实只差一分钟，但它在队列里排在第二，于是被记成两分钟；同一层就这样被错误地拆成了不同时间，后面的橘子还会继续吃亏。", relatedFrame: "contrast" },
            { id: "bad-pop3", title: "第三个弹出的橘子", detail: "第三个橘子同样属于第一层，却因为排队顺序被记成三分钟；队列越长、同层橘子越多，这种偏差就越大，最终答案也就越离谱。", relatedFrame: "contrast" },
            { id: "bad-why", title: "错误根源", detail: "分钟数记录的是已经弹出多少个橘子，而不是已经完成多少层；同一分钟并行腐烂的事实被忽略了，所以结果一定偏大。", relatedFrame: "contrast" },
            { id: "bad-result", title: "结果偏大", detail: "最终返回的分钟数比正确答案大，虽然流程能正常跑完，但答案是错的；这就是必须按层计时的原因。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        },
        {
          id: "batch-view",
          label: "分层：整层处理完再加一",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="分层计时视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">先记录 size，只处理这一层，最后 minutes += 1</text>
<g class="diagram-hotspot" data-hotspot="size" tabindex="0"><rect x="80" y="84" width="260" height="54" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="210" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">size = 3（当前层）</text></g>
<g class="diagram-hotspot" data-hotspot="loop" tabindex="0"><rect x="80" y="150" width="260" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="210" y="183" text-anchor="middle" font-size="13" fill="var(--text-primary)">for i in 0..2：只弹 3 次</text></g>
<g class="diagram-hotspot" data-hotspot="increment" tabindex="0"><rect x="80" y="216" width="260" height="54" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="210" y="249" text-anchor="middle" font-size="13" fill="var(--text-primary)">整层结束 → minutes = 1</text></g>
<g class="diagram-hotspot" data-hotspot="batch-why" tabindex="0"><rect x="380" y="84" width="300" height="186" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="530" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">同层橘子共享一个分钟数</text><text x="530" y="150" text-anchor="middle" font-size="13" fill="var(--text-primary)">新入队的橘子留给下一层</text><text x="530" y="180" text-anchor="middle" font-size="13" fill="var(--text-secondary)">距离 = 层号，天然最短</text></g>
<g class="diagram-hotspot" data-hotspot="batch-result" tabindex="0"><rect x="80" y="292" width="600" height="38" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="316" text-anchor="middle" font-size="13" fill="var(--text-primary)">正确结果：最大层号 = 最短分钟数</text></g>
</svg>`,
          hotspots: [
            { id: "size", title: "先记下 size", detail: "进入一分钟时，队列长度就是这一层橘子的数量，先把 size 保存下来；之后即使有新橘子入队，也不会被算进当前层。", relatedFrame: "contrast" },
            { id: "loop", title: "只弹 size 次", detail: "for 循环严格弹出 size 次，保证这一层的每个橘子都恰好处理一次，不多也不少；新入队的橘子留给下一分钟。", relatedFrame: "contrast" },
            { id: "increment", title: "层末再加一", detail: "整层处理完毕才执行分钟数加一，所以同一层的橘子共享同一个时间值，不会被它们在队列中的位置影响。", relatedFrame: "contrast" },
            { id: "batch-why", title: "为什么正确", detail: "BFS 按距离递增访问，层号就是到最近腐烂源的最短步数，因此最大层号就是全部腐烂的最少分钟数。", relatedFrame: "contrast" },
            { id: "batch-result", title: "结果正确", detail: "分层写法的返回值要么是完整腐烂的分钟数，要么在仍有新鲜橘子时返回 -1，语义清晰且不会高估。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        }
      ],
      legend: [
        { name: "correct", label: "正确计时" },
        { name: "wrong", label: "错误计时" }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-multi-bfs",
      title: "多源 BFS：按分钟分层扩散",
      kind: "trace",
      visualizerType: "graph",
      summary: "主场景演示多源分层 BFS：初始化时收集所有腐烂橘子和新鲜计数，每一分钟只处理上一分钟新腐烂的一层，逐格检查四个方向并记录新鲜橘子变化。帧中同时展示网格颜色、队列内容、minutes 与 fresh，能清楚看到“同一分钟并行扩散”的过程。",
      presets: [
        { label: "常规：3×3 混合网格", value: "211;110;011", explanation: "1 个腐烂源、6 个新鲜橘子，4 分钟后全部腐烂。" },
        { label: "边界：2×2 单源", value: "21;11", explanation: "只有一个腐烂源，三个新鲜橘子，2 分钟后全部腐烂。" },
        { label: "反直觉：有腐烂源仍不可达", value: "2010;0101;2002", explanation: "腐烂源不少，但新鲜橘子被空格隔开，答案应为 -1。" }
      ],
      inputHint: {
        hint: "用分号分行、逗号或空格分列，只填 0（空）、1（新鲜）、2（腐烂），例如：211;110;011",
        placeholder: "例如：211;110;011",
        example: "211;110;011",
        limits: "1~8 行，每行 1~10 列，必须是矩形网格；空串、非法字符、超长输入都会返回 ok:false"
      },
      parseInput: parseGridInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["queue = deque()", "队列存放所有已腐烂的橘子，初始为全部腐烂源。"],
          ["fresh += 1", "统计新鲜橘子，最后用它判断 0 还是 -1。"],
          ["while queue and fresh > 0", "没有新鲜橘子或队列为空就停止。"],
          ["size = len(queue)", "先记下当前层的长度。"],
          ["minutes += 1", "整层处理完才把分钟数加一。"],
          ["for _ in range(size)", "只弹出本层的橘子，新入队的留给下一层。"],
          ["grid[nr][nc] = 2", "新鲜邻居变腐烂。"],
          ["fresh -= 1", "每腐烂一个新鲜橘子就减一。"],
          ["return minutes if fresh == 0 else -1", "全部腐烂返回分钟数，否则返回 -1。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["const queue = []", "队列存放所有已腐烂的橘子。"],
          ["let fresh = 0", "新鲜橘子计数。"],
          ["while (queue.length && fresh > 0)", "队列为空或新鲜橘子清零就停止。"],
          ["const size = queue.length", "记录当前层长度。"],
          ["minutes += 1", "整层结束才加一分钟。"],
          ["for (let i = 0; i < size", "只处理本层的 size 个橘子。"],
          ["grid[nr][nc] = 2", "新鲜邻居变腐烂。"],
          ["fresh -= 1", "新鲜计数减一。"],
          ["return fresh === 0 ? minutes : -1", "返回分钟数或 -1。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：每一轮开始时队列里恰好是距离腐烂源 k 步的橘子，处理完后队列里是 k+1 步的橘子。",
      quizPromptCount: 1,
      ariaLabel: "腐烂橘子多源 BFS 动画舞台：网格、队列、分钟与新鲜计数同步展示。"
    },
    {
      id: "scene-contrast-batch",
      title: "对照：分层计时 vs 每个橘子加一分钟",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary: "对照场景同时维护两个队列：左侧不分层，每弹出一个橘子就把 minutes 加一；右侧分层，只在整层处理完后加一。两者处理同一张网格，帧里并排显示队列与两个计数器，直观看出不分层写法为什么会把同一分钟拆成多分钟并高估答案。",
      presets: [
        { label: "常规：3×3 混合网格", value: "211;110;011", explanation: "分层答案 4，不分层会明显更大。" },
        { label: "边界：2×2 单源", value: "21;11", explanation: "只有一个腐烂源，两种写法的差距更容易观察。" },
        { label: "反直觉：存在不可达橘子", value: "2010;0101;2002", explanation: "分层返回 -1，而不分层仍会算出一个偏大的分钟数。" }
      ],
      inputHint: {
        hint: "与主场景相同的网格格式：分号分行，0 空、1 新鲜、2 腐烂",
        placeholder: "例如：21;11",
        example: "21;11",
        limits: "1~8 行，每行 1~10 列；空串、非 0/1/2 字符与超长输入返回 ok:false"
      },
      parseInput: parseGridInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def minutes_bad", "错误写法：单队列，每个橘子都加一分钟。"],
          ["minutes += 1          # 错误", "问题就出在这里：按弹出次数计时。"],
          ["def minutes_good", "正确写法：按层处理。"],
          ["for _ in range(len(queue))", "只处理当前层，长度在循环前固定。"],
          ["minutes += 1", "整层结束才加一。"],
          ["return minutes if fresh == 0 else -1", "有剩余新鲜橘子时返回 -1。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function minutesBad", "错误写法：单队列计时。"],
          ["minutes += 1; // 错误", "每个橘子都加一分钟，导致高估。"],
          ["function minutesGood", "正确写法：分层 BFS。"],
          ["const size = queue.length", "先固定本层长度。"],
          ["minutes += 1;", "整层处理完再加一。"],
          ["return fresh === 0 ? minutes : -1", "返回正确分钟数或 -1。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：两个队列里的橘子都来自同一张网格，区别只在 minutes 增加的时机。",
      quizPromptCount: 1,
      ariaLabel: "分层与不分层计时对照动画舞台：双队列与两个分钟计数器同步展示。"
    }
  ],

  pitfalls: [
    {
      title: "忘记按层处理，分钟数被高估",
      badHtml: "<p>错误做法：while 队列非空时弹一个橘子就把 minutes 加一。</p>",
      goodHtml: "<p>正确做法：先记录本层长度 size，只弹出 size 个橘子，整层结束后再让 minutes 加一。</p>",
      badCode: "while (queue.length) {\n  const [r, c] = queue.shift();\n  minutes += 1;\n  spread(r, c);\n}",
      goodCode: "while (queue.length && fresh > 0) {\n  const size = queue.length;\n  for (let i = 0; i < size; i += 1) {\n    const [r, c] = queue.shift();\n    spread(r, c);\n  }\n  minutes += 1;\n}",
      why: "同一层的橘子是并行腐烂的，它们必须共享同一个分钟数；按弹出次数计时会把一层拆成多分钟。"
    },
    {
      title: "只返回 minutes，不检查剩余新鲜橘子",
      badHtml: "<p>错误做法：BFS 结束后直接返回 minutes，即使还有新鲜橘子没被传染。</p>",
      goodHtml: "<p>正确做法：维护 fresh 计数，结束时 fresh 为 0 才返回 minutes，否则返回 -1。</p>",
      badCode: "while (queue.length) { spreadAll(); }\nreturn minutes;",
      goodCode: "while (queue.length && fresh > 0) { spreadLayer(); }\nreturn fresh === 0 ? minutes : -1;",
      why: "被空格隔开的新鲜橘子永远无法腐烂，必须用 -1 明确表示不可达，不能给出一个看似合理的分钟数。"
    }
  ],

  interview: [
    {
      question: "为什么多源 BFS 的答案等于最长最短距离？",
      answer: "把全部腐烂源看成一个超级源点，BFS 第一次访问某格时的层号就是它到最近源的最短步数，也就是它腐烂的最早时间；所有橘子都腐烂的时间是这些时间里的最大值。",
      followUp: "如果网格里没有腐烂源，算法应该返回什么？"
    },
    {
      question: "如果把 4 方向改成 8 方向，算法需要改哪里？",
      answer: "只改方向数组：加入四个斜角即可，BFS 与分层结构完全不变；答案仍是最远橘子的层号，只是步数定义换成了八方向距离。",
      followUp: "方向变化会影响时间复杂度的阶数吗？"
    }
  ],

  quiz: [
    {
      question: "网格 211;110;011 的答案是多少分钟？",
      options: ["4", "3", "6"],
      answerIndex: 0,
      explanation: "最远的 (2,2) 距离腐烂源 4 步，全部腐烂需要 4 分钟。"
    },
    {
      question: "如果一开始就没有新鲜橘子，应该返回？",
      options: ["0", "-1", "1"],
      answerIndex: 0,
      explanation: "没有需要腐烂的橘子，所需时间为 0；-1 只用于存在不可达的新鲜橘子。"
    },
    {
      question: "分层 BFS 中 size 的作用是？",
      options: ["固定本层要弹出的橘子数，避免新入队的橘子混进当前分钟", "记录总共有多少橘子", "决定队列的容量"],
      answerIndex: 0,
      explanation: "先保存 size，for 循环只弹 size 次，新入队的橘子留给下一层，分钟数才准确。"
    },
    {
      question: "什么时候答案为 -1？",
      options: ["BFS 结束后仍有新鲜橘子", "队列一开始就是空的", "网格里没有空格"],
      answerIndex: 0,
      explanation: "剩余新鲜橘子说明它们与所有腐烂源都不连通，永远无法全部腐烂。"
    }
  ],

  relatedProblems: [
    { id: "lc0200", reason: "岛屿数量同样在网格上做 BFS/DFS 连通块处理，只是不涉及分层计时。" },
    { id: "lc0207", reason: "课程表的 Kahn 算法同样依赖队列的分层推进来统计拓扑顺序。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
