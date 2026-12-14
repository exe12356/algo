/* ==========================================================================
   hot100/data/lc0207.js — LeetCode 207：课程表（中等，图论）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 输入格式：课程数; 依赖对; 依赖对 ...，例如 4;1,0;2,1 表示 1 依赖 0
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_COURSES = 8;
const MAX_EDGES = 12;

/** “课程数; a,b; c,d” → { numCourses, prerequisites }；非法输入返回温和中文错误。 */
function parseCourseInput(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入课程数与先修关系，例如：4;1,0;2,1（表示 1 依赖 0）" };
    }
    if (text.length > 200) {
      return { ok: false, error: `输入过长，最多 ${MAX_COURSES} 门课与 ${MAX_EDGES} 条先修关系。` };
    }
    const groups = text
      .replace(/[\[\]()]/g, "")
      .split(/[;\n]+/)
      .map((part) => part.trim())
      .filter((part) => part !== "");
    if (!groups.length) {
      return { ok: false, error: "没有读到内容，请写成 4;1,0;2,1 这样的格式。" };
    }
    const headTokens = groups[0].split(/[,，\s]+/).filter((token) => token !== "");
    if (!headTokens.length || !/^\d+$/.test(headTokens[0])) {
      return { ok: false, error: "第一段必须是课程数（非负整数），例如 4。" };
    }
    const numCourses = Number(headTokens[0]);
    if (numCourses < 1 || numCourses > MAX_COURSES) {
      return { ok: false, error: `课程数需在 1~${MAX_COURSES} 之间，当前是 ${numCourses}。` };
    }
    if (headTokens.length > 1) {
      return { ok: false, error: "课程数后面请用分号分隔先修关系，先修对写成 a,b 的形式。" };
    }
    const prerequisites = [];
    for (let i = 1; i < groups.length; i += 1) {
      const tokens = groups[i].split(/[,，\s]+/).filter((token) => token !== "");
      if (tokens.length !== 2) {
        return { ok: false, error: `第 ${i} 组先修关系应写成 a,b 两个课程号，当前有 ${tokens.length} 段。` };
      }
      if (!/^\d+$/.test(tokens[0]) || !/^\d+$/.test(tokens[1])) {
        return { ok: false, error: `先修对“${groups[i]}”含非数字内容，课程号只能是非负整数。` };
      }
      const a = Number(tokens[0]);
      const b = Number(tokens[1]);
      if (a >= numCourses || b >= numCourses) {
        return { ok: false, error: `先修对 (${a},${b}) 越界：课程号必须在 0~${numCourses - 1} 之间。` };
      }
      prerequisites.push([a, b]);
    }
    if (prerequisites.length > MAX_EDGES) {
      return { ok: false, error: `先修关系 ${prerequisites.length} 条，超过动画上限 ${MAX_EDGES} 条。` };
    }
    return { ok: true, data: { numCourses, prerequisites } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请写成 4;1,0;2,1 这样的课程数与先修对。" };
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

/** 把 n 个节点均匀摆在一个圆周上，返回 0~100 的归一化坐标。 */
function circlePos(index, count) {
  const angle = (index / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(angle) * 36, y: 50 + Math.sin(angle) * 34 };
}

/* ------------------------------- 代码常量 ------------------------------- */

const TRACE_CODE_PY = `from collections import deque

def can_finish(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    indegree = [0] * num_courses
    for a, b in prerequisites:
        adj[b].append(a)
        indegree[a] += 1
    queue = deque([i for i in range(num_courses) if indegree[i] == 0])
    taken = 0
    while queue:
        u = queue.popleft()
        taken += 1
        for v in adj[u]:
            indegree[v] -= 1
            if indegree[v] == 0:
                queue.append(v)
    return taken == num_courses`;

const TRACE_CODE_JS = `function canFinish(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  const indegree = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) {
    adj[b].push(a);
    indegree[a] += 1;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i += 1) {
    if (indegree[i] === 0) queue.push(i);
  }
  let taken = 0;
  while (queue.length) {
    const u = queue.shift();
    taken += 1;
    for (const v of adj[u]) {
      indegree[v] -= 1;
      if (indegree[v] === 0) queue.push(v);
    }
  }
  return taken === numCourses;
}`;

const CONTRAST_CODE_PY = `def can_finish_dfs(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    for a, b in prerequisites:
        adj[b].append(a)
    color = [0] * num_courses  # 0 白，1 灰，2 黑
    def dfs(u):
        if color[u] == 1:
            return False      # 又走到灰色节点：发现环
        if color[u] == 2:
            return True
        color[u] = 1
        for v in adj[u]:
            if not dfs(v):
                return False
        color[u] = 2
        return True
    for u in range(num_courses):
        if not dfs(u):
            return False
    return True`;

const CONTRAST_CODE_JS = `function canFinishDfs(numCourses, prerequisites) {
  const adj = Array.from({ length: numCourses }, () => []);
  for (const [a, b] of prerequisites) adj[b].push(a);
  const color = new Array(numCourses).fill(0); // 0 白，1 灰，2 黑
  function dfs(u) {
    if (color[u] === 1) return false; // 又走到灰色节点：发现环
    if (color[u] === 2) return true;
    color[u] = 1;
    for (const v of adj[u]) {
      if (!dfs(v)) return false;
    }
    color[u] = 2;
    return true;
  }
  for (let u = 0; u < numCourses; u += 1) {
    if (!dfs(u)) return false;
  }
  return true;
}`;

/* ------------------------------- 主 trace ------------------------------- */

function traceGenerateSteps(data) {
  const numCourses = data.numCourses;
  const prerequisites = data.prerequisites.map((pair) => pair.slice());
  const adj = Array.from({ length: numCourses }, () => []);
  const indegree = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) {
    adj[b].push(a);
    indegree[a] += 1;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i += 1) if (indegree[i] === 0) queue.push(i);

  const steps = [];
  let taken = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (activeNode, activeEdge) => ({
    type: "graph",
    directed: true,
    nodes: Array.from({ length: numCourses }, (_, i) => {
      const pos = circlePos(i, numCourses);
      let state = "idle";
      if (indegree[i] === 0) state = "active";
      if (i === activeNode) state = "swap";
      if (queue.includes(i)) state = "active";
      return { id: `n${i}`, label: String(i), x: pos.x, y: pos.y, state, badge: `入度 ${indegree[i]}` };
    }),
    edges: prerequisites.map(([a, b]) => ({
      from: `n${b}`,
      to: `n${a}`,
      state: activeEdge && activeEdge[0] === b && activeEdge[1] === a ? "swap" : indegree[a] === 0 ? "done" : "idle"
    })),
    sidePanel: [
      { title: "零入度队列（队头 → 队尾）", items: queue.length ? queue.map((v, i) => `${i + 1}. 课程 ${v}`) : ["（空）"] },
      { title: "已完成 taken", items: [`taken = ${taken} / ${numCourses}`] },
      {
        title: "入度表 indegree",
        items: indegree.map((v, i) => `课程 ${i}: ${v}`)
      }
    ]
  });

  push({
    title: `初始化：${numCourses} 门课，${prerequisites.length} 条先修关系`,
    description: `先建邻接表与入度表：一条先修关系 b → a 表示 a 依赖 b，所以 a 的入度加一。当前入度为 0 的课程有 ${queue.length} 门，直接进入队列。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "adj = [[]"), lineOf(TRACE_CODE_PY, "queue = deque")],
      js: [lineOf(TRACE_CODE_JS, "const adj"), lineOf(TRACE_CODE_JS, "const queue")]
    },
    variables: [
      { name: "课程数", value: String(numCourses), changed: true },
      { name: "先修边", value: String(prerequisites.length), changed: true },
      { name: "零入度队列", value: JSON.stringify(queue), changed: true }
    ],
    visual: visual(null, null),
    invariant: "不变量：队列里只放当前入度为 0 的课程，它们的所有先修课都已经处理完。",
    annotation: "建图并收集零入度课程"
  });

  while (queue.length) {
    const u = queue.shift();
    taken += 1;
    const popFrame = {
      title: `弹出课程 ${u}：它的先修都已完成`,
      description: `课程 ${u} 入度为 0，说明依赖它的所有先修课都已修完；出队后 taken 从 ${taken - 1} 变成 ${taken}，再检查它指向的后续课程。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "u = queue.popleft()"), lineOf(TRACE_CODE_PY, "taken += 1")],
        js: [lineOf(TRACE_CODE_JS, "const u = queue.shift()"), lineOf(TRACE_CODE_JS, "taken += 1")]
      },
      variables: [
        { name: "出队课程", value: String(u), changed: true },
        { name: "taken", value: String(taken), changed: true },
        { name: "队列长度", value: String(queue.length), changed: true }
      ],
      visual: visual(u, null)
    };
    if (!quizPlaced) {
      popFrame.quizPrompt = {
        question: `课程 ${u} 入度为 0 并被弹出，接下来对它的后继 v 应该做什么？`,
        options: ["把 v 的入度减 1，减到 0 就入队", "直接把 v 也弹出", "把 u 的入度加 1"],
        answerIndex: 0,
        explanation: "u 修完后，v 少了一个先修依赖，所以入度减一；只有减到 0 才说明 v 可以开始修。"
      };
      quizPlaced = true;
    }
    push(popFrame);

    for (const v of adj[u]) {
      indegree[v] -= 1;
      push({
        title: `边 ${u} → ${v}：入度 ${indegree[v] + 1} 变成 ${indegree[v]}`,
        description: `课程 ${u} 是 ${v} 的先修课，处理完 ${u} 后 ${v} 的入度从 ${indegree[v] + 1} 减到 ${indegree[v]}；${indegree[v] === 0 ? "已经减到 0，可以入队。" : "还有别的先修课没完成，暂不入队。"}`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "indegree[v] -= 1")],
          js: [lineOf(TRACE_CODE_JS, "indegree[v] -= 1")]
        },
        variables: [
          { name: "先修 u", value: String(u), changed: true },
          { name: "后继 v", value: String(v), changed: true },
          { name: "入度 v", value: String(indegree[v]), changed: true }
        ],
        visual: visual(u, [u, v]),
        why: `入度表示“还有多少门先修课没修”，${v} 从 ${indegree[v] + 1} 降到 ${indegree[v]}。`
      });
      if (indegree[v] === 0) {
        queue.push(v);
        push({
          title: `课程 ${v} 入队：入度已归零`,
          description: `${v} 的全部先修课都完成了，入度等于 0，因此排到队尾等待处理；此时队列长度变成 ${queue.length}。`,
          codeLines: {
            py: [lineOf(TRACE_CODE_PY, "queue.append(v)")],
            js: [lineOf(TRACE_CODE_JS, "queue.push(v)")]
          },
          variables: [
            { name: "入队课程", value: String(v), changed: true },
            { name: "队列长度", value: String(queue.length), changed: true }
          ],
          visual: visual(v, [u, v])
        });
      }
    }
  }

  const answer = taken === numCourses;
  if (!answer) {
    push({
      title: `队列为空，但只修完 ${taken} / ${numCourses} 门：发现环`,
      description: `还剩 ${numCourses - taken} 门课入度不为 0，它们互相依赖形成一个环，没有任何一门可以先开始，所以不可能全部修完。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "return taken == num_courses")],
        js: [lineOf(TRACE_CODE_JS, "return taken === numCourses")]
      },
      variables: [
        { name: "taken", value: String(taken), changed: false },
        { name: "剩余入度", value: String(numCourses - taken), changed: true }
      ],
      visual: visual(null, null),
      annotation: "环导致队列提前枯竭"
    });
  }

  push({
    title: `结束：taken = ${taken}，${answer ? "可以修完全部课程" : "存在依赖环"}`,
    description: answer
      ? `${numCourses} 门课全部出队，拓扑顺序存在，因此返回 true。`
      : `只处理了 ${taken} 门，剩下 ${numCourses - taken} 门卡在环里，因此返回 false。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return taken == num_courses")],
      js: [lineOf(TRACE_CODE_JS, "return taken === numCourses")]
    },
    variables: [
      { name: "taken", value: String(taken), changed: true },
      { name: "答案", value: String(answer), changed: true }
    ],
    visual: visual(null, null)
  });

  return steps;
}

/* ------------------------------- 对照场景 ------------------------------- */

function contrastGenerateSteps(data) {
  const numCourses = data.numCourses;
  const prerequisites = data.prerequisites.map((pair) => pair.slice());
  const adj = Array.from({ length: numCourses }, () => []);
  for (const [a, b] of prerequisites) adj[b].push(a);
  const color = new Array(numCourses).fill(0); // 0 白，1 灰，2 黑
  const steps = [];
  const path = [];
  let cycleAt = null;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (activeNode, activeEdge, note) => ({
    type: "hash-map",
    buckets: Array.from({ length: numCourses }, (_, i) => {
      const label = color[i] === 0 ? "白" : color[i] === 1 ? "灰" : "黑";
      return {
        key: String(i),
        state: i === activeNode ? "active" : "idle",
        items: [{ key: `课程 ${i}`, value: label, state: i === activeNode ? "active" : "idle" }]
      };
    }),
    probePath: path.map((v) => String(v)),
    hotKey: activeNode === null || activeNode === undefined ? null : String(activeNode),
    collisionChain: activeEdge ? [String(activeEdge[0]), String(activeEdge[1])] : [],
    sidePanel: [
      { title: "递归栈（白 → 灰路径）", items: path.length ? path.map((v, i) => `${i + 1}. 课程 ${v}`) : ["（空）"] },
      { title: "颜色含义", items: ["白 = 未访问", "灰 = 正在递归", "黑 = 已完成"] },
      { title: "当前说明", items: [note] }
    ]
  });

  push({
    title: `初始化：${numCourses} 门课，颜色全为白色`,
    description: `共 ${numCourses} 门课；三色标记从全白开始：白色表示还没访问，灰色表示在当前递归路径上，黑色表示它的所有后继都已检查完毕。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "color = [0] * num_courses")],
      js: [lineOf(CONTRAST_CODE_JS, "const color = new Array")]
    },
    variables: [
      { name: "白节点", value: String(numCourses), changed: true },
      { name: "灰节点", value: "0", changed: true },
      { name: "黑节点", value: "0", changed: true }
    ],
    visual: visual(null, null, "尚未开始递归"),
    invariant: "不变量：灰色节点恰好组成当前递归路径，任何指向灰色节点的边都意味着环。",
    annotation: "三色标记初始化"
  });

  const dfs = (u, from) => {
    if (color[u] === 1) {
      cycleAt = [from, u];
      push({
        title: `回到灰色课程 ${u}：发现环`,
        description: `从 ${from} 沿边走到 ${u}，而 ${u} 还是灰色，说明它仍在当前递归路径上，路径 ${path.concat(u).join(" → ")} 形成环，直接返回 false。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "if color[u] == 1")],
          js: [lineOf(CONTRAST_CODE_JS, "if (color[u] === 1)")]
        },
        variables: [
          { name: "当前", value: String(u), changed: true },
          { name: "环边", value: `${from}→${u}`, changed: true }
        ],
        visual: visual(u, [from, u], `灰色回边 ${from} → ${u}`)
      });
      return false;
    }
    if (color[u] === 2) {
      push({
        title: `课程 ${u} 已是黑色：跳过`,
        description: `${u} 的后继都已经检查过且没有环，重复访问不会改变结论，直接返回 true 即可。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "if color[u] == 2")],
          js: [lineOf(CONTRAST_CODE_JS, "if (color[u] === 2)")]
        },
        variables: [{ name: "当前", value: String(u), changed: true }],
        visual: visual(u, null, `${u} 已完成`)
      });
      return true;
    }
    color[u] = 1;
    path.push(u);
    const enterFrame = {
      title: `进入课程 ${u}：染成灰色`,
      description: `把 ${u} 从白色改成灰色并压入递归路径，路径长度变成 ${path.length}；接下来逐个访问它的后继。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "color[u] = 1")],
        js: [lineOf(CONTRAST_CODE_JS, "color[u] = 1")]
      },
      variables: [
        { name: "当前", value: String(u), changed: true },
        { name: "路径长度", value: String(path.length), changed: true }
      ],
      visual: visual(u, null, `进入 ${u}`)
    };
    if (!quizPlaced) {
      enterFrame.quizPrompt = {
        question: `进入课程 ${u} 时把它染成灰色，灰色代表什么？`,
        options: ["它正在当前递归路径上，尚未完成", "它已经彻底完成", "它还没有被访问"],
        answerIndex: 0,
        explanation: "灰色表示正在递归、还在栈上；若再次走到灰色节点，就说明成环。"
      };
      quizPlaced = true;
    }
    push(enterFrame);

    for (const v of adj[u]) {
      if (cycleAt) return false;
      if (color[v] === 1) {
        cycleAt = [u, v];
        push({
          title: `检查边 ${u} → ${v}：目标还是灰色`,
          description: `${v} 在路径 ${path.join(" → ")} 中，边 ${u} → ${v} 指回祖先，说明存在环，递归立即失败。`,
          codeLines: {
            py: [lineOf(CONTRAST_CODE_PY, "if not dfs(v)")],
            js: [lineOf(CONTRAST_CODE_JS, "if (!dfs(v))")]
          },
          variables: [{ name: "回边", value: `${u}→${v}`, changed: true }],
          visual: visual(v, [u, v], `回边 ${u} → ${v}`)
        });
        return false;
      }
      push({
        title: `检查边 ${u} → ${v}：目标颜色 ${color[v] === 0 ? "白" : "黑"}`,
        description: `从 ${u} 出发看后继 ${v}，它当前是${color[v] === 0 ? "白色，需要继续递归" : "黑色，已经完成"}；递归路径保持 ${path.length} 层。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "for v in adj[u]")],
          js: [lineOf(CONTRAST_CODE_JS, "for (const v of adj[u])")]
        },
        variables: [
          { name: "起点", value: String(u), changed: true },
          { name: "目标", value: String(v), changed: true }
        ],
        visual: visual(u, [u, v], `检查边 ${u} → ${v}`)
      });
      if (!dfs(v, u)) return false;
    }

    path.pop();
    color[u] = 2;
    push({
      title: `课程 ${u} 完成：染成黑色`,
      description: `${u} 的所有后继都没有问题，弹出路径并把它从灰色改成黑色；已完成节点数增加 1，路径回到 ${path.length} 层。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "color[u] = 2")],
        js: [lineOf(CONTRAST_CODE_JS, "color[u] = 2")]
      },
      variables: [
        { name: "完成", value: String(u), changed: true },
        { name: "路径长度", value: String(path.length), changed: true }
      ],
      visual: visual(u, null, `${u} 完成`)
    });
    return true;
  };

  let possible = true;
  for (let u = 0; u < numCourses; u += 1) {
    if (cycleAt) break;
    if (color[u] === 0) {
      if (!dfs(u, null)) {
        possible = false;
        break;
      }
    }
  }

  push({
    title: `结束：${possible ? "所有课程都能完成" : "存在环，无法完成"}`,
    description: possible
      ? `从 0 到 ${numCourses - 1} 全部检查完毕，每个节点最终都是黑色，没有回边，因此返回 true。`
      : `在递归过程中发现了环 ${cycleAt ? `${cycleAt[0]} → ${cycleAt[1]}` : ""}，因此返回 false。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return True")],
      js: [lineOf(CONTRAST_CODE_JS, "return true;")]
    },
    variables: [
      { name: "答案", value: String(possible), changed: true },
      { name: "黑节点数", value: String(color.filter((c) => c === 2).length), changed: true }
    ],
    visual: visual(null, null, possible ? "全部完成" : "检测到环")
  });

  return steps;
}

/* ------------------------------- PROBLEM_DATA ------------------------------- */

const PROBLEM_DATA = {
  id: "lc0207",
  number: 207,
  order: 53,
  title: "课程表",
  difficulty: "中等",
  categoryId: "graph",
  oneLiner: "把先修关系建成有向图，用拓扑排序或三色 DFS 判断是否存在依赖环。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：你一共要修 numCourses 门课，编号 0 到 numCourses-1。先修关系写成 [a, b]，表示想修 a 必须先修完 b。请问能否把全部课程修完？如果能，返回 true；如果课程之间存在循环依赖（例如 A 依赖 B、B 又依赖 A），返回 false。</p><p>本题等价于判断一张有向图是否无环：有环就永远有课程无法开始，无环就一定存在一个拓扑顺序。</p>",
    examples: [
      {
        input: "4;1,0;2,1;3,2",
        output: "true",
        explanation: "依赖链是 0 → 1 → 2 → 3，按 0、1、2、3 的顺序修即可，没有环。"
      },
      {
        input: "2;1,0;0,1",
        output: "false",
        explanation: "课程 1 依赖 0，课程 0 又依赖 1，互相等待，形成环，无法修完。"
      }
    ],
    constraints: [
      "课程号必须在 0 到 numCourses-1 之间：越界的依赖对在解析层就被拒绝。",
      "先修对可以有重复：重复边只会让入度多加几次，但 Kahn 算法仍然正确，因为每次处理都会同步减回来。",
      "允许没有先修关系：此时所有课程入度为 0，答案一定是 true。",
      "允许自环 a 依赖 a：它本身就是长度为 1 的环，答案应为 false。",
      "动画最多 8 门课、12 条边：规模过大时帧数会超过上限，解析层直接给出温和提示。"
    ],
    terms: ["有向图：b → a 表示 a 依赖 b", "入度：指向某课程的先修边数", "拓扑排序：把课程排成先修在前的线性顺序", "环：从某点出发沿有向边还能回到自己"]
  },

  hints: [
    "识别题型（recognition）：看到“先修关系”“能否全部完成”，先把它翻译成有向图是否有环。",
    "找不变量（invariant）：Kahn 算法中，队列里的课入度一定为 0，说明它的所有先修都已修完。",
    "选数据结构（structure）：邻接表 + 入度数组 + 队列做拓扑排序；或者用白灰黑三色 DFS 找回边。"
  ],

  analogyHtml:
    "<p>生活类比：把课程想成装修中的工序，先修关系就是“必须先做”。你可以把当前没有任何前置任务的工序全部贴到待办板上，做掉一个就把它从待办板拿走，并检查哪些后续工序的前置条件少了一个；如果待办板空了还有工序没做，说明剩下的工序互相等待，形成了一个死结。</p><ul><li>入度就是每道工序还剩几个前置条件。</li><li>待办板就是零入度队列。</li><li>做完的工序数等于总数才算成功。</li></ul>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：反复尝试所有排列</div><div class=\"compare-body\"><ul><li>枚举课程的所有排列，逐一检查每个先修关系是否满足，最坏 O(n!) 种顺序。</li><li>n 稍微变大就爆炸，而且绝大多数顺序在第一个冲突处就被浪费。</li></ul><div class=\"compare-highlight\">冗余来源：没有利用“只有入度为 0 的课程才能开始”这一局部信息。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：拓扑排序 / 三色 DFS</div><div class=\"compare-body\"><ul><li>Kahn：维护入度，零入度入队，出队时把后继入度减一，计数是否等于 n。</li><li>DFS：白灰黑三色，遇到灰色回边立即判定有环。</li><li>时间 O(n + e)，空间 O(n + e) 存邻接表。</li></ul><div class=\"compare-highlight\">优化依据：有环当且仅当拓扑排序无法覆盖全部节点。</div></div></div>",

  insightHtml:
    "<p>核心思想：课程依赖是一张有向无环当且仅当能全部修完。Kahn 算法不断取出入度为 0 的课程，相当于每次修掉一门所有先修都完成的课。</p><p>状态定义：indegree[v] 表示 v 还有多少先修没修；taken 表示已经修完的课程数。转移：弹出 u 后 taken 加一，对每条 u → v 把 indegree[v] 减一，减到 0 就把 v 入队。</p><p>为什么正确：如果图无环，一定存在至少一个入度为 0 的点（否则沿入边一直回溯会回到自己）；每次删掉这样的点不会制造新环。如果最后 taken 小于 n，说明剩下的点互相指向，必含环。三色 DFS 的灰色回边则是环的直接证据。</p>",

  proofHtml:
    "<p>初始化：入度表按所有先修边统计，零入度课程全部入队，taken = 0。</p><p>保持：队列里的课程入度都是 0，即所有先修都已被删除；弹出 u 并把后继入度减一，等价于在图上删除 u 及它的出边。</p><p>终止：队列为空。若 taken = n，说明所有节点都被删掉，图无环；若 taken < n，剩余节点入度都大于 0，沿着入边一直走必然重复经过某个节点，所以存在环。等价论证：有向图存在拓扑序当且仅当无环。</p>",

  walkthroughHtml:
    "<ol><li>输入 6 门课、5 条边：0 → 1 → 2 → 3 → 4 → 5，入度为 [0, 1, 1, 1, 1, 1]。</li><li>初始队列 [0]，taken = 0。</li><li>弹出 0，taken = 1，课程 1 入度从 1 变 0，入队 → 队列 [1]。</li><li>弹出 1，taken = 2，课程 2 入度从 1 变 0，入队 → 队列 [2]。</li><li>弹出 2，taken = 3，课程 3 入度从 1 变 0，入队 → 队列 [3]。</li><li>弹出 3，taken = 4，课程 4 入队；再弹出 4，课程 5 入队。</li><li>弹出 5，taken = 6，队列空；taken = 6 = 课程数，返回 true。</li></ol>",

  complexity: {
    time: "O(n + e)",
    space: "O(n + e)",
    best: "O(n + e)",
    worst: "O(n + e)",
    amortized: "O(n + e)",
    reason: "每门课入队出队一次，每条先修边被检查一次。额外空间来自邻接表、入度数组和队列。",
    prerequisites: ["graph"],
    signals: ["先修依赖", "拓扑排序", "入度为零", "三色环检测"]
  },

  figures: [
    {
      id: "fig-topo-kahn",
      title: "拓扑排序：入度表与零入度队列",
      instruction: "切换图与入度表两个视角，点击热点查看每一步的入度变化；拖动滑杆对比排序前后的状态。",
      caption: "每次弹出零入度课程并删除它的出边，直到队列为空。",
      svgModes: [
        {
          id: "graph-view",
          label: "有向图视角：先修边",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="有向图视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">4 门课：0 → 1 → 2 → 3（箭头表示谁依赖谁）</text>
<g class="diagram-hotspot" data-hotspot="node0" tabindex="0"><circle cx="120" cy="180" r="34" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="120" y="186" text-anchor="middle" font-size="16" fill="var(--text-primary)">0</text></g>
<g class="diagram-hotspot" data-hotspot="node1" tabindex="0"><circle cx="280" cy="180" r="34" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="280" y="186" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
<g class="diagram-hotspot" data-hotspot="node2" tabindex="0"><circle cx="440" cy="180" r="34" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="440" y="186" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
<g class="diagram-hotspot" data-hotspot="node3" tabindex="0"><circle cx="600" cy="180" r="34" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="600" y="186" text-anchor="middle" font-size="16" fill="var(--text-primary)">3</text></g>
<g class="diagram-hotspot" data-hotspot="edge01" tabindex="0"><line x1="154" y1="180" x2="246" y2="180" stroke="var(--algo-ptr-a)" stroke-width="3"/><polygon points="246,174 258,180 246,186" fill="var(--algo-ptr-a)"/></g>
<g class="diagram-hotspot" data-hotspot="edge12" tabindex="0"><line x1="314" y1="180" x2="406" y2="180" stroke="var(--algo-ptr-a)" stroke-width="3"/><polygon points="406,174 418,180 406,186" fill="var(--algo-ptr-a)"/></g>
<g class="diagram-hotspot" data-hotspot="edge23" tabindex="0"><line x1="474" y1="180" x2="566" y2="180" stroke="var(--algo-ptr-a)" stroke-width="3"/><polygon points="566,174 578,180 566,186" fill="var(--algo-ptr-a)"/></g>
<g class="diagram-hotspot" data-hotspot="queue-view" tabindex="0"><rect x="120" y="270" width="520" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="298" text-anchor="middle" font-size="13" fill="var(--text-primary)">零入度队列：[0] → 弹出 0 后变成 [1]</text></g>
</svg>`,
          hotspots: [
            { id: "node0", title: "课程 0：入度 0", detail: "课程 0 没有任何先修课，入度为 0，所以一开始就进入队列，是拓扑排序第一个被弹出的节点；弹出后它指向的课程 1 入度减一。", relatedFrame: "trace" },
            { id: "node1", title: "课程 1：入度 1", detail: "课程 1 只依赖课程 0，入度为 1；只有课程 0 被弹出后，它的入度才会变成 0，并排到队列尾部等待处理，这就是入度表的意义。", relatedFrame: "trace" },
            { id: "node2", title: "课程 2：入度 1", detail: "课程 2 依赖课程 1，因此必须等课程 1 完成；即使课程 0 已经修完，课程 2 的入度仍然是 1，不能提前入队，必须耐心等待。", relatedFrame: "trace" },
            { id: "node3", title: "课程 3：入度 1", detail: "课程 3 依赖课程 2，是链尾；当它的入度减到 0 时，说明整条链都已修完，它入队后不会再有后继，拓扑排序随即结束。", relatedFrame: "trace" },
            { id: "edge01", title: "先修边 0 → 1", detail: "箭头从 0 指向 1，含义是“1 依赖 0”，也就是 0 是 1 的先修课；拓扑排序只能沿着箭头方向删除节点，如果方向建反，整张图的入度都会算错。", relatedFrame: "trace" },
            { id: "edge12", title: "先修边 1 → 2", detail: "1 是 2 的先修课，每删除一条入边，2 的入度就减一，只有全部入边都删除后它才能进入队列；重复边会影响减一的次数，但方向不变。", relatedFrame: "trace" },
            { id: "edge23", title: "先修边 2 → 3", detail: "2 是 3 的先修课，链尾课程 3 的入度只来自这一条边；删除它后课程 3 入度归零，立刻可以入队，说明所有前置条件都已满足。", relatedFrame: "trace" },
            { id: "queue-view", title: "零入度队列", detail: "队列中始终保存当前所有入度为 0 的课程，本例初始只有 [0]，随着边被删除逐渐变成 [1]、[2]、[3]；如果队列空了还有节点没处理，就说明有环。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "indegree-view",
          label: "入度表视角：逐个归零",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="入度表视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">入度表：弹出课程 u 后，把 u 的后继入度减一</text>
<g class="diagram-hotspot" data-hotspot="row0" tabindex="0"><rect x="100" y="76" width="560" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="380" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">课程 0：入度 0 → 出队</text></g>
<g class="diagram-hotspot" data-hotspot="row1" tabindex="0"><rect x="100" y="128" width="560" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="380" y="156" text-anchor="middle" font-size="13" fill="var(--text-primary)">课程 1：入度 1 → 0，入队</text></g>
<g class="diagram-hotspot" data-hotspot="row2" tabindex="0"><rect x="100" y="180" width="560" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="208" text-anchor="middle" font-size="13" fill="var(--text-primary)">课程 2：入度 1（等待课程 1）</text></g>
<g class="diagram-hotspot" data-hotspot="row3" tabindex="0"><rect x="100" y="232" width="560" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="260" text-anchor="middle" font-size="13" fill="var(--text-primary)">课程 3：入度 1（等待课程 2）</text></g>
<g class="diagram-hotspot" data-hotspot="rule" tabindex="0"><rect x="100" y="292" width="560" height="38" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="316" text-anchor="middle" font-size="13" fill="var(--text-primary)">入度归零 = 所有先修完成 = 可以入队</text></g>
</svg>`,
          hotspots: [
            { id: "row0", title: "课程 0 行", detail: "课程 0 的入度是 0，所以第一轮就出队；它出队时已修课程数加一，并让课程 1 的入度减一，入度表随之更新。", relatedFrame: "trace" },
            { id: "row1", title: "课程 1 行", detail: "课程 1 原本入度 1，课程 0 出队后变成 0，于是入队；它的变化是“一条入边被删除”的直接结果，也是拓扑排序能继续推进的原因。", relatedFrame: "trace" },
            { id: "row2", title: "课程 2 行", detail: "课程 2 仍然有 1 个未完成先修（课程 1），所以即使课程 0 已经修完，它的入度也保持 1，绝不会提前进入队列，必须等课程 1 出队。", relatedFrame: "trace" },
            { id: "row3", title: "课程 3 行", detail: "课程 3 依赖课程 2，入度为 1；它是最后入队的节点，入队后拓扑排序就接近尾声，队列再次变空时即可判断结果。", relatedFrame: "trace" },
            { id: "rule", title: "入队规则", detail: "某课程的入度减到 0，意味着它的所有先修都已完成，立刻排到队尾；若队列已空而仍有非零入度，就说明剩下的节点存在环。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      beforeAfter: {
        beforeLabel: "初始入度",
        afterLabel: "排序完成",
        sliderLabel: "前后对比滑杆：拖动查看入度表从初始到全部归零",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"初始入度\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">初始：入度 [0, 1, 1, 1]</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只有课程 0 能开始</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"排序完成\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">完成：入度 [0, 0, 0, 0]，taken = 4</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">拓扑顺序 0 → 1 → 2 → 3</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
    },
    {
      id: "fig-cycle-detect",
      title: "环检测：Kahn 队列枯竭 vs DFS 三色回边",
      instruction: "切换两个视角，点击热点查看环是如何被发现的；图例可开关白灰黑三种状态。",
      caption: "有环时 Kahn 无法覆盖全部节点，DFS 会撞上灰色回边。",
      svgModes: [
        {
          id: "kahn-cycle",
          label: "Kahn：队列空但还有节点",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="Kahn 环检测视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">环上的节点入度永远大于 0，队列提前变空</text>
<g class="diagram-hotspot" data-hotspot="cycle-nodes" tabindex="0"><rect x="100" y="76" width="560" height="90" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/><text x="380" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">剩余节点：课程 0、1、2 互相依赖</text><text x="380" y="140" text-anchor="middle" font-size="12" fill="var(--text-secondary)">入度分别为 1、1、1，没有一个是 0</text></g>
<g class="diagram-hotspot" data-hotspot="empty-queue" tabindex="0"><rect x="100" y="186" width="560" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="218" text-anchor="middle" font-size="13" fill="var(--text-primary)">队列：（空）</text></g>
<g class="diagram-hotspot" data-hotspot="count-check" tabindex="0"><rect x="100" y="252" width="560" height="42" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/><text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">taken = 0 < numCourses = 3 → 返回 false</text></g>
<g class="diagram-hotspot" data-hotspot="kahn-why" tabindex="0"><rect x="100" y="306" width="560" height="30" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="380" y="326" text-anchor="middle" font-size="12" fill="var(--text-primary)">无环图不可能出现“队列空但还有节点”</text></g>
</svg>`,
          hotspots: [
            { id: "cycle-nodes", title: "环上的剩余节点", detail: "课程 0、1、2 形成一个环，每个节点都至少有一条来自环内的入边，因此入度永远降不到 0，谁也无法先开始。", relatedFrame: "trace" },
            { id: "empty-queue", title: "队列提前变空", detail: "没有任何入度为 0 的课程可以入队，队列变空，但还有节点没有被处理，这就是有环的信号；无环时不可能出现这种局面。", relatedFrame: "trace" },
            { id: "count-check", title: "taken 与总数比较", detail: "最终会比较已经修完的课程数与课程总数：只要两者不相等就返回 false；本例已修 0 门，课程数 3，两者相差 3，说明剩下的课程互相等待，因此判定存在环。", relatedFrame: "trace" },
            { id: "kahn-why", title: "为什么无环不会提前枯竭", detail: "无环有向图至少有一个入度为 0 的节点（否则沿入边回溯必然重复），删除它之后剩下的图仍然无环，所以队列一定会覆盖全部节点。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        },
        {
          id: "dfs-color",
          label: "DFS 三色：灰色回边即环",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三色 DFS 视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">白色未访问、灰色在递归栈上、黑色已完成</text>
<g class="diagram-hotspot" data-hotspot="white-node" tabindex="0"><circle cx="140" cy="150" r="32" fill="var(--bg-surface)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="140" y="156" text-anchor="middle" font-size="15" fill="var(--text-primary)">白</text></g>
<g class="diagram-hotspot" data-hotspot="gray-node" tabindex="0"><circle cx="330" cy="150" r="32" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="330" y="156" text-anchor="middle" font-size="15" fill="var(--text-primary)">灰</text></g>
<g class="diagram-hotspot" data-hotspot="black-node" tabindex="0"><circle cx="520" cy="150" r="32" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="520" y="156" text-anchor="middle" font-size="15" fill="var(--text-primary)">黑</text></g>
<g class="diagram-hotspot" data-hotspot="back-edge" tabindex="0"><path d="M330 182 C300 250 220 250 180 190" fill="none" stroke="var(--algo-error-border)" stroke-width="3" stroke-dasharray="7 5"/><text x="255" y="262" text-anchor="middle" font-size="13" fill="var(--text-primary)">灰色回边 = 发现环</text></g>
<g class="diagram-hotspot" data-hotspot="color-rule" tabindex="0"><rect x="100" y="290" width="560" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="315" text-anchor="middle" font-size="13" fill="var(--text-primary)">只有指向灰色的边才是回边；指向黑色的边是交叉边，不构成环</text></g>
</svg>`,
          hotspots: [
            { id: "white-node", title: "白色：未访问", detail: "白色节点从未进入过递归，第一次遇到时把它染成灰色并继续深入它的后继；如果所有后继最终都完成，它才会变成黑色。", relatedFrame: "contrast" },
            { id: "gray-node", title: "灰色：在递归栈上", detail: "灰色表示该节点的递归还没返回，它的所有祖先也都还在递归栈上；因此任何指向灰色节点的边都直接证明存在环，可以立刻返回失败。", relatedFrame: "contrast" },
            { id: "black-node", title: "黑色：已完成", detail: "黑色节点的所有后继都检查完毕且没有环，之后再次遇到它可以直接返回成功，不需要重复搜索；它对应的子树已经被完全证明无环。", relatedFrame: "contrast" },
            { id: "back-edge", title: "灰色回边", detail: "当从灰色节点 u 出发遇到仍是灰色的 v，说明 v 是 u 的祖先，路径 u → … → v 再加上边 v → u 就构成了一个完整的环，这是判环最直接的证据。", relatedFrame: "contrast" },
            { id: "color-rule", title: "颜色判定规则", detail: "指向白色的边继续递归，指向灰色的边立即失败，指向黑色的边说明该子树已经验证完成，可以跳过。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        }
      ],
      legend: [
        { name: "white", label: "白色：未访问" },
        { name: "gray", label: "灰色：递归中" },
        { name: "black", label: "黑色：已完成" }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-kahn",
      title: "Kahn 拓扑排序：按入度逐个解锁课程",
      kind: "trace",
      visualizerType: "graph",
      summary: "主场景演示 Kahn 算法：先统计每门课的入度并把零入度课程入队，每弹出一门课就让它的后继入度减一，减到零时入队，最后比较已修课程数与总课程数。帧里同时展示有向图、入度徽章与队列，能直接看到“删边解锁”的过程。",
      presets: [
        { label: "常规：6 门课的依赖链", value: "6;1,0;2,1;3,2;4,3;5,4", explanation: "链状依赖，按 0、1、2、3、4、5 顺序修完，答案 true。" },
        { label: "边界：链尾接 4 门环", value: "8;1,0;2,1;3,2;4,3;5,4;7,5;6,7;5,6", explanation: "先处理 6 门链，再卡在 5、6、7 组成的环上，答案 false。" },
        { label: "反直觉：菱形依赖", value: "5;1,0;2,0;3,1;3,2;4,3", explanation: "课程 3 同时依赖 1 和 2，必须两者都完成才能入队，但最终仍可修完。" }
      ],
      inputHint: {
        hint: "第一段是课程数，后面每段写一条先修对 a,b（a 依赖 b），用分号分隔，例如：4;1,0;2,1",
        placeholder: "例如：4;1,0;2,1;3,2",
        example: "4;1,0;2,1;3,2",
        limits: `课程数 1~${MAX_COURSES}，先修对最多 ${MAX_EDGES} 条，课程号必须在范围内；空串、非法字符、超长输入返回 ok:false`
      },
      parseInput: parseCourseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["adj = [[]", "邻接表：adj[b] 存放所有依赖 b 的课程。"],
          ["indegree = [0]", "入度数组，先修边指向谁，谁的入度就加一。"],
          ["adj[b].append(a)", "一条先修对 (a,b) 表示 b → a。"],
          ["indegree[a] += 1", "a 多了一个先修依赖。"],
          ["queue = deque", "初始零入度课程全部入队。"],
          ["u = queue.popleft()", "取出一门所有先修都完成的课。"],
          ["taken += 1", "已修课程数加一。"],
          ["indegree[v] -= 1", "删除 u → v 这条入边。"],
          ["queue.append(v)", "v 入度归零，可以开始修。"],
          ["return taken == num_courses", "全部修完说明无环。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["const adj", "邻接表。"],
          ["const indegree", "入度数组。"],
          ["adj[b].push(a)", "b → a 的先修边。"],
          ["indegree[a] += 1", "a 的入度加一。"],
          ["const queue = []", "零入度队列。"],
          ["const u = queue.shift()", "弹出一门可修的课。"],
          ["taken += 1", "已修课程数加一。"],
          ["indegree[v] -= 1", "删除一条入边。"],
          ["queue.push(v)", "入度归零则入队。"],
          ["return taken === numCourses", "全部修完说明无环。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：队列里的课程入度都为 0，即它们的全部先修课都已经从图中删除。",
      quizPromptCount: 1,
      ariaLabel: "课程表 Kahn 拓扑排序动画舞台：有向图、入度徽章与队列同步展示。"
    },
    {
      id: "scene-contrast-dfs-color",
      title: "对照：三色 DFS 找灰色回边",
      kind: "contrast",
      visualizerType: "hash-map",
      summary: "对照场景用白灰黑三色 DFS 检测环：白色未访问、灰色在当前递归路径上、黑色已完成；一旦从灰色节点出发又走到灰色节点，就说明存在回边并立即返回 false。与 Kahn 的“数节点”判环不同，它直接给出环的位置。",
      presets: [
        { label: "常规：4 门课的依赖链", value: "4;1,0;2,1;3,2", explanation: "一路深入到底，所有节点最终变黑，答案 true。" },
        { label: "边界：6 门课的环", value: "6;0,1;1,2;2,3;3,4;4,5;5,0", explanation: "递归到第 6 层时遇到灰色起点，立刻发现环。" },
        { label: "反直觉：菱形依赖", value: "5;1,0;2,0;3,1;3,2;4,3", explanation: "同一后继被两条路径检查，第二次遇到黑色节点会直接跳过。" }
      ],
      inputHint: {
        hint: "与主场景相同的格式：课程数; a,b; c,d，其中 a 依赖 b",
        placeholder: "例如：2;1,0;0,1",
        example: "2;1,0;0,1",
        limits: `课程数 1~${MAX_COURSES}，先修对最多 ${MAX_EDGES} 条；空串、越界课程号与超长输入返回 ok:false`
      },
      parseInput: parseCourseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["color = [0] * num_courses", "三色数组：0 白、1 灰、2 黑。"],
          ["if color[u] == 1", "遇到灰色节点，说明回到了祖先，成环。"],
          ["if color[u] == 2", "黑色节点已经验证过，直接返回。"],
          ["color[u] = 1", "进入节点：染灰并压入递归路径。"],
          ["for v in adj[u]", "逐个检查后继。"],
          ["color[u] = 2", "所有后继完成，染黑并弹出路径。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["const color = new Array", "三色数组：0 白、1 灰、2 黑。"],
          ["if (color[u] === 1)", "灰色回边说明成环。"],
          ["if (color[u] === 2)", "黑色节点直接跳过。"],
          ["color[u] = 1", "进入节点染灰。"],
          ["for (const v of adj[u])", "检查所有后继。"],
          ["color[u] = 2", "完成后染黑。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：灰色节点恰好组成当前递归路径，任何指向灰色的边都意味着环。",
      quizPromptCount: 1,
      ariaLabel: "三色 DFS 环检测动画舞台：颜色表、递归路径与回边高亮同步展示。"
    }
  ],

  pitfalls: [
    {
      title: "把先修对的方向建反",
      badHtml: "<p>错误做法：对 [a, b] 建边 a → b，误以为“a 是 b 的先修”。</p>",
      goodHtml: "<p>正确做法：a 依赖 b，所以建边 b → a，并让 indegree[a] 加一。</p>",
      badCode: "for (const [a, b] of prerequisites) {\n  adj[a].push(b);\n  indegree[b] += 1;\n}",
      goodCode: "for (const [a, b] of prerequisites) {\n  adj[b].push(a);\n  indegree[a] += 1;\n}",
      why: "方向反了以后入度统计的对象也反了，链 0 → 1 → 2 会被误判成环或给出错误拓扑序。"
    },
    {
      title: "只判断队列是否为空，不比较计数",
      badHtml: "<p>错误做法：认为 while 循环能跑完就返回 true，没有检查 taken 是否等于课程数。</p>",
      goodHtml: "<p>正确做法：循环结束后比较 taken 与 numCourses，相等才是 true。</p>",
      badCode: "while (queue.length) { process(); }\nreturn true;",
      goodCode: "while (queue.length) { process(); }\nreturn taken === numCourses;",
      why: "有环时队列会提前枯竭但循环正常结束，不比较计数就会把有环误判为可修完。"
    }
  ],

  interview: [
    {
      question: "Kahn 与三色 DFS 判环，各自的优势是什么？",
      answer: "Kahn 能顺便输出一个合法拓扑序，适合需要排课顺序的场景；三色 DFS 能直接定位环上的回边，适合只想判环或需要指出冲突的依赖。两者都是 O(n+e)。",
      followUp: "如果要输出任意一个拓扑序，Kahn 的队列顺序需要调整吗？"
    },
    {
      question: "重复的先修对会影响结果吗？",
      answer: "不会。重复边让入度多加一次，但弹出 u 时也会对每条重复边各减一次，最终仍能同时归零；只是常数变大，复杂度仍与边数线性相关。",
      followUp: "如果先修对里有自环 a 依赖 a，Kahn 会怎样表现？"
    }
  ],

  quiz: [
    {
      question: "课程依赖形成环时，Kahn 算法的表现是？",
      options: ["队列提前为空，taken 小于课程数", "队列永远不空，死循环", "taken 会大于课程数"],
      answerIndex: 0,
      explanation: "环上的节点入度都大于 0，永远无法入队，所以队列会先空，而 taken 还不到总数。"
    },
    {
      question: "三色 DFS 中遇到灰色节点说明？",
      options: ["存在环", "该节点已完成", "该节点未访问"],
      answerIndex: 0,
      explanation: "灰色节点仍在当前递归路径上，再次走到它说明路径形成回路。"
    },
    {
      question: "Courses = 3 且没有任何先修关系时答案？",
      options: ["true", "false", "-1"],
      answerIndex: 0,
      explanation: "所有课程入度为 0，可以按任意顺序修完，不存在环。"
    },
    {
      question: "拓扑排序的时间复杂度是？",
      options: ["O(n + e)", "O(n²)", "O(e²)"],
      answerIndex: 0,
      explanation: "每个节点出入队一次，每条边被检查一次，总计与节点数和边数线性相关。"
    }
  ],

  relatedProblems: [
    { id: "lc0200", reason: "岛屿数量是无向网格连通块，本题是有向依赖图的连通性判断。" },
    { id: "lc0208", reason: "Trie 的插入沿字符边走，与图的邻接遍历思路相通。" }
  ],

  relatedTopicIds: ["11-graph-traversal"]
};

export default PROBLEM_DATA;
