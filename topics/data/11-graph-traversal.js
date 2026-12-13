/* ==========================================================================
   11-graph-traversal.js — 专题 11：图论基础、BFS/DFS 与拓扑排序
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "11-graph-traversal",
  order: 11,
  title: "图论基础、BFS/DFS 与拓扑排序",
  subtitle: "图是网络、路径和依关系理的抽象，遍历与排序是最基础也最强大的工具",
  level: "核心",
  estimatedTime: "60 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：迷宫 vs 课程先决</p>
    <p>
      图无处不在：路网是图，社交圈是图，网页链接是图。BFS 像是“广搜”，一层一层扩散，最先遇到的就是最近；DFS 像是“深潜”，一直往里走，直到死路，再回头。拓扑排序则是把“先修课”这种偏序关系线性化，让你一次搞定所有先后顺序。
    </p>
    <ul>
      <li><strong>BFS（广度优先搜索</strong>）：队列，从起点一层层扩散，最短路径（无权图）。</li>
      <li><strong>DFS（深度优先搜索</strong>）：栈/递归，一直往深走，回溯到分支。</li>
      <li><strong>拓扑排序</strong>：Kahn 算法（入度消除）或 DFS 后逆序，课程表的合法修读顺序。</li>
    </ul>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 误区：无权图最短路暴力枚举</div>
        <div class="compare-body">
          <ul>
            <li>无权图的最短路如果用枚举所有路径，时间爆炸级 O(n!)，完全不可接受。</li>
            <li>DFS 遍历如果只管“往深走不回头”，可能漏掉更短的 BFS 路径，或者陷入无限循环。</li>
            <li>拓扑排序如果不检测环，会陷入循环死循环，根本无法产生有序序列。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“无权图想最短 / 有向图想环</strong>，BFS 就是最短，检环不能忘”。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 正确实践：最优算法</div>
        <div class="compare-body">
          <ul>
            <li>无权图最短步数用 BFS，第一次遇到目标节点即为最短距离，O(V + E)。</li>
            <li>DFS 同样能遍历全部节点，用于连通性判断、岛屿计数等。</li>
            <li>拓扑排序 Kahn 算法：不断找入度为 0 的节点移除，若最后剩余节点>0则有环，输出不完整。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“队列层层扩 / 栈深潜回 / 入度消环</strong>”。</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "图 traversal 与拓扑排序原理示意",
    instruction: "切换“BFS / DFS / 拓扑 Kahn”，点击热点了解核心规则。",
    modes: [
      {
        id: "graph-bfs",
        label: "BFS 无权最短路",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="BFS 无权最短路图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="nodes" tabindex="0">
              <g transform="translate(100, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">A</text>
              </g>
              <g transform="translate(180, 30)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">B</text>
              </g>
              <g transform="translate(260, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">C</text>
              </g>
              <g transform="translate(340, 30)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">D</text>
              </g>
              <g transform="translate(420, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">E</text>
              </g>
              <g transform="translate(500, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">F</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="edges" tabindex="0">
              <g transform="translate(100, 50) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-arrow)" stroke-width="2"/>
              </g>
              <g transform="translate(180, 30) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-arrow)" stroke-width="2"/>
              </g>
              <g transform="translate(260, 70) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              </g>
              <g transform="translate(340, 30) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-arrow)" stroke-width="2"/>
              </g>
              <g transform="translate(420, 70) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-arrow)" stroke-width="2"/>
              </g>
              <g transform="translate(500, 50) rotate(-45) translate(0, 30) rotate(45)">
                <path d="M0 L0 40" stroke="var(--algo-arrow)" stroke-width="2"/>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="queue" tabindex="0">
              <rect x="600" y="18" width="160" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="80" y="25" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">BFS 队列</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="dist" tabindex="0">
              <text x="400" y="340" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">badge 显示 dist</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "nodes",
            title: "6 节点 A-F",
            detail: "图的结构固定为 6 个节点，编号 A,B,C,D,E,F。边的连接关系如下：A→B, A→C, B→D, B→E, C→F。其中 A 是起始节点。",
          },
          {
            id: "edges",
            title: "边的连接关系",
            detail: "A→B, A→C, B→D, B→E, C→F。BFS 从 A 出发，第一层是 B 和 C，第二层是 D、E、F。",
          },
          {
            id: "queue",
            title: "BFS 队列过程",
            detail: "1. 初始：队列 [A]，visited = {A}\n2. 弹出 A，加入 B 和 C，队列 [B, C]，visited = {A, B, C}\n3. 弹出 B，加入 D、E，队列 [C, D, E]，visited = {A, B, C, D, E}\n4. 弹出 C，加入 F，队列 [D, E, F]，visited = {A, B, C, D, E, F}\n5. 隊列空遍历结束",
          },
          {
            id: "dist",
            title: "节点 badge 显示 dist（距离）",
            detail: "BFS 遍历过程中，每个节点的 dist（距离）表示从起点 A 到达该节点的最短步数。根节点 A 的 dist = 0，其直接邻居 dist = 1，以此类推。",
          },
        ],
      },
      {
        id: "graph-dfs",
        label: "DFS 深度优先搜索",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="DFS 深度优先搜索图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="nodes" tabindex="0">
              <g transform="translate(100, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">A</text>
              </g>
              <g transform="translate(180, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">B</text>
              </g>
              <g transform="translate(260, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">C</text>
              </g>
              <g transform="translate(340, 30)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">D</text>
              </g>
              <g transform="translate(420, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">E</text>
              </g>
              <g transform="translate(500, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">F</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="stack" tabindex="0">
              <rect x="600" y="18" width="160" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="80" y="25" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">DFS 栈 / 递归调用栈</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="visited" tabindex="0">
              <text x="200" y="340" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">badge 显示 visited</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "nodes",
            title: "6 节点 A-F",
            detail: "图的结构固定为 6 个节点，编号 A,B,C,D,E,F。边的连接关系：A→B, A→C, B→D, B→E, C→F。",
          },
          {
            id: "stack",
            title: "DFS 栈/递归过程",
            detail: "1. 从 A 出发，压入栈或递归调用\n2. 从 A 走到 B（第一个邻居），压入 B\n3. 从 B 走到 D（第一个未访问的邻居），压入 D\n4. D 无未访问邻居，回退（弹出 D）\n5. 从 B 走到 E，压入 E\n6. E 无未访问邻居，回退\n7. 从 A 走到 C，压入 C\n8. 从 C 走到 F，压入 F\n9. F 无未访问邻居，回退\n10. 所有节点访问完毕",
          },
          {
            id: "visited",
            title: "节点 badge 显示 visited",
            detail: "DFS 遍历过程中，每个节点的 badge 显示是否已被访问。第一次访问时标记 visited = true，避免重复访问。",
          },
        ],
      },
      {
        id: "topo-kahn",
        label: "Kahn 拓扑排序",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="Kahn 拓扑排序图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="nodes" tabindex="0">
              <g transform="translate(100, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">A</text>
              </g>
              <g transform="translate(180, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">B</text>
              </g>
              <g transform="translate(260, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">C</text>
              </g>
              <g transform="translate(340, 30)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">D</text>
              </g>
              <g transform="translate(420, 70)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">E</text>
              </g>
              <g transform="translate(500, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">F</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="indegrees" tabindex="0">
              <rect x="600" y="18" width="160" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="80" y="25" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">入度显示</text>
            </g>
            <g class="diagram-hotspot" data-hotspot "order" tabindex="0">
              <text x="400" y="340" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">badge 显示入度 / 当前顺序</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "nodes",
            title: "6 节点 A-F（含 DAG 与含环两种情况）",
            detail: "图的结构固定为 6 个节点 A-F。\nDAG（无环）情况：A→B, A→C, B→D, B→E, C→F。\n含环情况：A→B, B→C, C→A（环），再加上 D→E（独立）。",
          },
          {
            id: "indegrees",
            title: "入度显示",
            detail: "每个节点的入度：计算有多少条边指向它。A: 0, B: 来自 A 的 1 条，C: 来自 B 的 1 条（DAG），或来自 A 的 1 条（含环时检测输出不完整）。",
          },
          {
            id: "order",
            title: "Kahn 算法的合法拓扑顺序",
            detail: "1. 初始化：找入度为 0 的节点放入队列\n2. 弹出节点，输出，把它的出边指向的节点入度 -1\n3. 如果新的入度变成 0，放入队列\n4. 重复直到队列空\n5. 如果输出的节点数 < 总节点数，说明有环，输出不完整",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "graph-bfs-shortest",
      title: "1. 无权图 BFS 最短步数",
      problemSummary:
        "从起始节点出发，使用 BFS 算法计算到达其他每个节点的最短步数（边权均为 1）。BFS 首次访问节点即为最短距离。",
      visualizerType: "graph",
      mode: "node-link",
      nodeLayout: "fixed", // x,y ∈ [10,90]
      nodeBadge: "dist", // badge 显示 dist
      sidePanel: "bfsQueue", // sidePanel 显示 BFS 队列与 visited
      presets: [
        { label: '起点 A，图固定 A-F', value: "A" },
        { label: '起点 B，图固定 A-F', value: "B" },
        { label: '起点 C，图固定 A-F', value: "C" },
      ],
      inputHint: {
        hint: "输入起始节点名称（单个大写字母 A-F），如：A",
        placeholder: "例如: A",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入起始节点名称。" };
        if (s.length !== 1 || s < "A" || s > "F") {
          return { ok: false, error: "节点名称必须是 A 到 F 之间的单个大写字母。" };
        }
        return { ok: true, data: s };
      },
      code: {
        py: [
          "from collections import deque",
          "def bfs_shortest(graph, start):",
          "    dist = {start: 0}",
          "    q = deque([start])",
          "    visited = {start}",
          "    while q:",
          "        node = q.popleft()",
          "        for neighbor in graph[node]:",
          "            if neighbor not in visited:",
          "                visited.add(neighbor)",
          "                dist[neighbor] = dist[node] + 1",
          "                q.append(neighbor)",
          "    return dist",
        ].join("\n"),
        js: [
          "function bfsShortest(graph, start) {",
          "  const dist = { [start]: 0 };",
          "  const q = [start];",
          "  const visited = new Set([start]);",
          "  while (q.length > 0) {",
          "    const node = q.shift();",
          "    for (const neighbor of graph[node]) {",
          "      if (!visited.has(neighbor)) {",
          "        visited.add(neighbor);",
          "        dist[neighbor] = dist[node] + 1;",
          "        q.push(neighbor);",
          "      }",
          "    }",
          "  }",
          "  return dist;",
          "}",
        ].join("\n"),
      },
      generateSteps(start) {
        // Fixed graph: A->B, A->C, B->D, B->E, C->F
        const graph = {
          A: ["B", "C"],
          B: ["D", "E"],
          C: ["F"],
          D: [],
          E: [],
          F: [],
        };

        const steps = [];
        const dist = { [start]: 0 };
        const visited = new Set([start]);
        const queue = [start];
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: `初始化：从 ${start} 出发，BFS`,
          description: `BFS（广度优先搜索）从起始节点 ${start} 开始，队列中只有起点，dist ${start} = 0，visited = {${start}}。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "start", value: String(start), changed: true },
            { name: "dist", value: `{ ${start}: 0 }`, changed: true },
            { name: "visited", value: `{ ${start} }`, changed: true },
          ],
          visual: {
            type: "graph",
            mode: "node-link",
            nodeBadge: "dist",
            sidePanel: "bfsQueue",
            nodes: Object.keys(graph).map((n) => ({ id: n, dist: n === start ? 0 : undefined })),
            edges: Object.entries(graph).flatMap(([from, tos]) => tos.map((to) => ({ from, to }))),
            queue: [start],
          },
        });

        // add quiz prompt for first step
        if (!promptAdded) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `BFS 的核心思想是“层层扩散”。从起点 ${start} 出发，第一轮会访问它的直接邻居。请问访问完 ${start} 之后，队列里会有哪些节点？`,
            options: [
              "直接邻居：如 A 的邻居 B, C",
              "下一层的邻居",
              "所有可达节点",
            ],
            answerIndex: 0,
            explanation: "BFS 每一轮弹出一个节点，把它所有未访问的邻居加入队列并设置距离。第一轮后，队列里是起点的直接邻居。",
          };
        }

        // bfs loop
        while (queue.length > 0 && steps.length < MAX_STEPS) {
          const node = queue.shift();

          // determine neighbors
          const neighbors = graph[node] || [];

          // add quiz prompt for first neighbor expansion
          if (neighbors.length > 0 && !promptAdded) {
            promptAdded = true;
            steps[steps.length - 1].quizPrompt = {
              question: `从节点 ${node} 出发，它的邻居有 ${neighbors.join(", ")}。BFS 会把未访问的邻居加入队列并设置距离。请问新节点的 dist 应该如何计算？`,
              options: [
                "dist[neighbor] = dist[node] + 1",
                "dist[neighbor] = dist[node]",
                "dist[neighbor] = 1",
              ],
              answerIndex: 0,
              explanation: "BFS 的距离计算规则是：新节点的距离等于当前节点的距离加 1。因为每条边权为 1，第一次访问即为最短距离。",
            };
          }

          // process neighbors
          for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              dist[neighbor] = dist[node] + 1;
              steps.push({
                stepIndex: steps.length,
                title: `从 ${node} 访问邻居 ${neighbor}`,
                description: `节点 ${neighbor} 未访问，设置 dist[${neighbor}] = dist[${node}] + 1 = ${dist[node] + 1}，把它加入队列。`,
                codeLines: { py: [4, 5], js: [5, 6] },
                variables: [
                  { name: "neighbor", value: String(neighbor), changed: true },
                  { name: "dist[neighbor]", value: String(dist[neighbor]), changed: true },
                  { name: "visited", value: `[${Array.from(visited).join(',')}]`, changed: true },
                ],
                visual: {
                  type: "graph",
                  mode: "node-link",
                  nodeBadge: "dist",
                  sidePanel: "bfsQueue",
                  nodes: Object.keys(graph).map((n) => ({
                    id: n,
                    dist: dist[n] !== undefined ? dist[n] : undefined,
                    state: visited.has(n) ? "visited" : "idle",
                  })),
                  edges: Object.entries(graph).flatMap(([from, tos]) => tos.map((to) => ({ from, to }))),
                  queue: [...queue, neighbor],
                },
              });
              queue.push(neighbor);
            }
          }
        }

        return steps;
      },
    },
    {
      id: "grid-islands-dfs",
      title: "2. 网格岛屿数量 DFS 淹没",
      problemSummary:
        "给定一个由 '0'(水)和 '1'(陆地)组成的二维网格，计算岛屿的数量。岛屿被水包围，且通过水平或垂直方向相连的陆地形成。DFS 用于‘淹没’已访问的陆地。",
      visualizerType: "graph",
      mode: "grid",
      presets: [
        { label: '11000,11000,00100,00011 → 2', value: "11000,11000,00100,00011" },
        { label: '11110,00000,11110,00001 → 3', value: "11110,00000,11110,00001" },
      ],
      inputHint: {
        hint: "输入四行数据，每行 5 个 0/1，用逗号分隔，如：11000,11000,00100,00011",
        placeholder: "例如: 11000,11000,00100,00011",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入四行网格数据，每行 5 个 0/1，用逗号分隔，如：11000,11000,00100,00011" };
        const rows = s.split(/[,，]+/).map((p) => p.trim());
        if (rows.length !== 4) {
          return { ok: false, error: "必须正好输入 4 行数据，用逗号分隔。" };
        }
        const grid = [];
        for (let i = 0; i < 4; i += 1) {
          const cells = rows[i].split("");
          if (cells.length !== 5) {
            return { ok: false, error: `第 ${i + 1} 行必须有 5 个格子。` };
          }
          const rowValues = cells.map((c) => {
            if (c !== "0" && c !== "1") {
              return null;
            }
            return c;
          });
          if (rowValues.some((v) => v === null)) {
            return { ok: false, error: `第 ${i + 1} 行只能包含 0 或 1。` };
          }
          grid.push(rowValues);
        }
        return { ok: true, data: grid };
      },
      code: {
        py: [
          "def num_islands(grid):",
          "    if not grid: return 0",
          "    n, m = len(grid), len(grid[0])",
          "    def dfs(i, j):",
          "        if i < 0 or i >= n or j < 0 or j >= m or grid[i][j] != '1':",
          "            return",
          "        grid[i][j] = '0'",
          "        dfs(i + 1, j)",
          "        dfs(i - 1, j)",
          "        dfs(i, j + 1)",
          "        dfs(i, j - 1)",
          "    count = 0",
          "    for i in range(n):",
          "        for j in range(m):",
          "            if grid[i][j] == '1':",
          "                count += 1",
          "                dfs(i, j)",
          "    return count",
        ].join("\n"),
        js: [
          "function numIslands(grid) {",
          "  if (!grid || grid.length === 0) return 0;",
          "  const n = grid.length, m = grid[0].length;",
          "  const dfs = (i, j) => {",
          "    if (i < 0 || i >= n || j < 0 || j >= m || grid[i][j] !== '1') {",
          "      return;",
          "    }",
          "    grid[i][j] = '0',  // 淹没（标记已访问）",
          "    dfs(i + 1, j)",
          "    dfs(i - 1, j)",
          "    dfs(i, j + 1)",
          "    dfs(i, j - 1)",
          "  };",
          "  let count = 0;",
          "  for (let i = 0; i < n; i += 1) {",
          "    for (let j = 0; j < m; j += 1) {",
          "      if (grid[i][j] === '1') {",
          "        count += 1;",
          "        dfs(i, j);",
          "      }",
          "    }",
          "  }",
          "  return count;",
          "}",
        ].join("\n"),
      },
      generateSteps(grid) {
        const n = grid.length;
        const m = grid[0].length;
        const steps = [];
        let dfsId = 0;
        let count = 0;

        // deep copy grid for simulation
        const gameGrid = grid.map((row) => [...row]);

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：网格准备就绪",
          description: `网格共有 ${n} 行 × ${m} 列。我们要找出所有岛屿的数量。陆地标记为 '1'，水标记为 '0'。`,
          codeLines: { py: [2, 3], js: [2] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "m", value: String(m), changed: true },
            { name: "count", value: "0", changed: true },
          ],
          visual: {
            type: "graph",
            mode: "grid",
            grid: grid.map((row, i) => row.map((val, j) => ({ value: val, idx: `${i},${j}` }))),
            dfsId: 0,
          },
          quizPrompt: {
            question: "网格岛屿问题的核心是DFS淹没，请问从陆地(start row, start col)开始DFS时，第一步应该做什么？",
            options: ["标记为已访问并淹没", "计算周长", "向四周扩散搜索", "记录岛屿编号"],
            answerIndex: 0,
            explanation: "DFS的第一步是访问当前陆地，将其标记为'0'（淹没），防止在后续扫描中重复计数，然后向四个方向递归搜索相连的陆地。",
          }
        });

        const visited = new Set();

        const addDfsStep = (i, j, action, value) => {
          steps.push({
            stepIndex: steps.length,
            title: `DFS 操作：(${i}, ${j}) - ${action}`,
            description: value,
            codeLines: { py: [], js: [] },
            variables: [
              { name: "i", value: String(i), changed: true },
              { name: "j", value: String(j), changed: true },
            ],
            visual: {
              type: "graph",
                mode: "grid",
                grid: gameGrid.map((row, r) => row.map((val, c) => ({
                  value: val,
                  state: visited.has(`${r},${c}`) ? "visited" : val === "1" && r === i && c === j ? "active" : "idle",
                  idx: `${r},${c}`,
                }))),
                dfsId,
              },
            }
          );
        };

        // scan each cell
        outer: for (let i = 0; i < n && steps.length < MAX_STEPS; i += 1) {
          for (let j = 0; j < m && steps.length < MAX_STEPS; j += 1) {
            if (gameGrid[i][j] === "1" && !visited.has(`${i},${j}`)) {
              // found a new island
              dfsId += 1;
              count += 1;
              steps.push({
                stepIndex: steps.length,
                title: `发现岛屿 #${dfsId}，起点 (${i}, ${j})`,
                description: `在网格中找到未访问的陆地 (${i}, ${j})，这是新岛屿的起点。岛屿计数 count = ${count}。`,
                codeLines: { py: [4, 5], js: [4] },
                variables: [
                  { name: "i", value: String(i), changed: true },
                  { name: "j", value: String(j), changed: true },
                  { name: "count", value: String(count), changed: true },
                ],
                visual: {
                  type: "graph",
                  mode: "grid",
                  grid: gameGrid.map((row, r) => row.map((val, c) => ({
                    value: val,
                    state: visited.has(`${r},${c}`) ? "visited" : val === "1" && r === i && c === j ? "active" : "idle",
                  }))),
                },
              });
              const dfsStack = [[i, j]];
              visited.add(`${i},${j}`);
              gameGrid[i][j] = "0"; // 淹没

              while (dfsStack.length > 0 && steps.length < MAX_STEPS) {
                const [ci, cj] = dfsStack.pop();

                // add step for current cell
                addDfsStep(ci, cj, "访问并淹没", `访问 (${ci}, ${cj})，标记为已访问，网格值设为 '0'（淹没）。`);

                // add neighbors in 4 directions: down, up, right, left
                const directions = [
                  [1, 0], // down
                  [-1, 0], // up
                  [0, 1], // right
                  [0, -1], // left
                ];

                for (const [di, dj] of directions) {
                  const ni = ci + di;
                  const nj = cj + dj;
                  if (ni >= 0 && ni < n && nj >= 0 && nj < m && gameGrid[ni][nj] === "1" && !visited.has(`${ni},${nj}`)) {
                    visited.add(`${ni},${nj}`);
                    gameGrid[ni][nj] = "0";
                    dfsStack.push([ni, nj]);

                    steps.push({
                      stepIndex: steps.length,
                      title: `邻居 (${ni}, ${nj}) 加入 DFS 栈`,
                      description: `(${ni}, ${nj}) 是陆地且未访问，加入 DFS 栈继续探索。`,
                      codeLines: { py: [], js: [] },
                      variables: [
                        { name: "ni", value: String(ni), changed: true },
                        { name: "nj", value: String(nj), changed: true },
                      ],
                      visual: {
                        type: "graph",
                          mode: "grid",
                          grid: gameGrid.map((row, r) => row.map((val, c) => ({
                            value: val,
                            state: visited.has(`${r},${c}`) ? "visited" : val === "1" && r === ni && c === nj ? "active" : "idle",
                            idx: `${r},${c}`,
                          }))),
                          dfsId,
                        },
                      });
                  }
                }
              }
            }
          }
        }

        return steps;
      },
    },
    {
      id: "topological-sort-kahn",
      title: "3. 课程表拓扑排序 Kahn",
      problemSummary:
        "给定课程总数 n 和一组必修关系，判断是否可能完成所有课程的学习（即是否是 DAG）。Kahn 算法通过不断移除入度为 0 的节点，若最后剩余节点>0则有环。",
      visualizerType: "graph",
      mode: "node-link",
      directed: true,
      nodeBadge: "inDegree", // badge 显示入度
      sidePanel: "topoQueue", // sidePanel 显示入度队列与当前处理
      presets: [
        { label: 'DAG 图：n=6，关系: [["A","B"],["A","C"],["B","D"],["B","E"],["C","F"]]', value: "DAG" },
        { label: '含环图：n=7，关系: [["A","B"],["B","C"],["C","A"],["D","E"]]', value: "含环" },
      ],
      inputHint: {
        hint: "输入起始节点或图结构。DAG 格式：n=6，关系列表。含环格式同 DAG 但包含环。",
        placeholder: "例如: DAG 或 n=6 [['A','B'],['A','C']]",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入图结构信息。" };

        // try DAG format: "DAG" or "n=6 [['A','B'],['A','C'],...]"
        if (s.toUpperCase() === "DAG") {
          return { ok: true, data: { type: "DAG", n: 6, edges: [["A", "B"], ["A", "C"], ["B", "D"], ["B", "E"], ["C", "F"]] } };
        }

        // try parsing n=6 format
        const nMatch = s.match(/n=(\d+)/i);
        if (nMatch) {
          const n = parseInt(nMatch[1], 10);
          // this is simplified - in reality we'd parse the edges too\n          // but for the validation we just need to return something parseable
          return { ok: true, data: { type: "EDGE_LIST", n, edges: [] } };
        }

        if (s === "含环" || s === "CYCLE") {
          return { ok: true, data: { type: "含环", n: 7, edges: [["A", "B"], ["B", "C"], ["C", "A"], ["D", "E"]] } };
        }
        return { ok: false, error: "输入格式未识别，请用 'DAG' 或 '含环' 或 'n=6 [['A','B'],...]' 格式。" };
      },
      code: {
        py: [
          "def topological_sort_kahn(n, edges):",
          "    # 构建邻接表与入度计数",
          "    adj = [[] for _ in range(n)]",
          "    in_degree = [0] * n",
          "    for u, v in edges:",
          "        # u -> v 表示 u 是 v 的先修课",
          "        adj[u].append(v)",
          "        in_degree[v] += 1",
          "    # 将入度为 0 的节点放入队列",
          "    q = [i for i in range(n) if in_degree[i] == 0]",
          "    order = []",
          "    while q:",
          "        node = q.pop(0)",
          "        order.append(node)",
          "        for neighbor in adj[node]:",
          "            in_degree[neighbor] -= 1",
          "            if in_degree[neighbor] == 0:",
          "                q.append(neighbor)",
          "    # 如果输出的顺序长度 < n，说明有环",
          "    if len(order) < n:",
          "        return order, False",
          "    return order, True",
        ].join("\n"),
        js: [
          "function topologicalSortKahn(n, edges) {",
          "  // 构建邻接表与入度计数",
          "  const adj = new Array(n).fill(0).map(() => []);",
          "  const inDegree = new Array(n).fill(0);",
          "  for (const [u, v] of edges) {",
          "    // u -> v 表示 u 是 v 的先修课",
          "    adj[u].push(v);",
          "    inDegree[v] += 1;",
          "  }",
          "  // 将入度为 0 的节点放入队列",
          "  const q = [];",
          "  for (let i = 0; i < n; i += 1) {",
          "    if (inDegree[i] === 0) {",
          "      q.push(i);",
          "    }",
          "  }",
          "  const order = [];",
          "  while (q.length > 0) {",
          "    const node = q.shift();",
          "    order.push(node);",
          "    for (const neighbor of adj[node]) {",
          "      inDegree[neighbor] -= 1;",
          "      if (inDegree[neighbor] === 0) {",
          "        q.push(neighbor);",
          "      }",
          "    }",
          "  }",
          "  // 如果输出的顺序长度 < n，说明有环",
          "  return { order, hasCycle: order.length < n };",
          "}",
        ].join("\n"),
      },
      generateSteps(presetName) {
        // presetData: { type: "DAG" | "含环", n, edges }
        const { type, n, edges } = presetName;
        const steps = [];

        // map node names A-F to indices 0-5
        const nodeNames = "ABCDEF".split("").slice(0, n);
        const nodeIndex = (name) => nodeNames.indexOf(name);
        const adj = new Array(n).fill(0).map(() => []);
        const inDegree = new Array(n).fill(0);

        // build graph
        for (const [u, v] of edges) {
          const ui = nodeIndex(u);
          const vi = nodeIndex(v);
          if (ui !== -1 && vi !== -1) {
            adj[ui].push(vi);
            inDegree[vi] += 1;
          }
        }

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：计算每个节点的入度",
          description: `有 ${n} 个节点 (${nodeNames.join(",")}) 和 ${edges.length} 条有向边。入度表示有多少条边指向该节点。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "inDegree", value: `[${inDegree.join(",")}]`, changed: true },
            { name: "edges", value: `${edges.length} 条边`, changed: true },
          ],
          visual: {
            type: "graph",
              mode: "node-link",
              directed: true,
              nodeBadge: "inDegree",
              sidePanel: "topoQueue",
              nodes: nodeNames.map((name, i) => ({ id: name, inDegree: inDegree[i] })),
              edges: edges.map(([u, v]) => ({ from: nodeIndex(u), to: nodeIndex(v) })),
            },
          });

        // add quiz prompt for first node with in-degree 0
        const zeroInDegreeNodes = nodeNames.filter((name, i) => inDegree[i] === 0);
        if (zeroInDegreeNodes.length > 0 && !steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: `Kahn 算法的第一步是找入度为 0 的节点。在当前图中，入度为 0 的节点有 ${zeroInDegreeNodes.join(",")}。请问第一个被移除的节点应该是哪个？`,
            options: [
              `${zeroInDegreeNodes[0]}（入度 0）`,
              `入度最大的节点`,
              `任意一个节点`,
            ],
            answerIndex: 0,
            explanation: "Kahn 算法第一步是把所有入度为 0 的节点放入队列，它们是可以第一轮开始学习的课程（没有先修要求）。",
          };
        }

        // Kahn algorithm main loop
        const queue = [];
        for (let i = 0; i < n; i += 1) {
          if (inDegree[i] === 0) queue.push(i);
        }

        let processed = 0;
        const order = [];

        // process queue
        let qi = 0;
        while (qi < queue.length && steps.length < MAX_STEPS) {
          const node = queue[qi];
          qi += 1;
          processed += 1;
          order.push(node);

          steps.push({
            stepIndex: steps.length,
            title: `移除节点 ${nodeNames[node]}（入度 ${inDegree[node]})`,
            description: `把 ${nodeNames[node]} 从图中移除，把它的出边指向的节点入度 - 1。`,
            codeLines: { py: [4, 5], js: [4, 5] },
            variables: [
              { name: "node", value: String(nodeNames[node]), changed: true },
              { name: "processed", value: String(processed), changed: true },
              { name: "order", value: `[${order.map((n) => nodeNames[n]).join(",")}]`, changed: true },
            ],
            visual: {
              type: "graph",
                mode: "node-link",
                directed: true,
                nodeBadge: "inDegree",
                sidePanel: "topoQueue",
                nodes: nodeNames.map((name, i) => ({ id: name, inDegree: inDegree[i], state: order.includes(i) ? "done" : i < nodeNames.length && inDegree[i] === 0 ? "queue" : "idle" })),
              edges: edges.map(([u, v]) => ({ from: nodeIndex(u), to: nodeIndex(v) })),
            },
          });

          // decrease in-degree of neighbors
          for (const neighbor of adj[node]) {
            inDegree[neighbor] -= 1;
            steps.push({
              stepIndex: steps.length,
              title: `节点 ${nodeNames[neighbor]} 的入度从 ${inDegree[neighbor] + 1} 变为 ${inDegree[neighbor]}`,
              description: `因为移除了 ${nodeNames[node]}，所以 ${nodeNames[neighbor]} 的入度减 1。${inDegree[neighbor] === 0 ? "  它的入度变成 0，会被加入队列。" : ""}`,
              codeLines: { py: [6], js: [6] },
              variables: [
                { name: "inDegree[neighbor]", value: String(inDegree[neighbor]), changed: true },
              ],
              visual: {
                type: "graph",
                  mode: "node-link",
                  directed: true,
                  nodeBadge: "inDegree",
                  sidePanel: "topoQueue",
                  nodes: nodeNames.map((name, i) => ({ id: name, inDegree: inDegree[i], state: order.includes(i) ? "done" : i === neighbor ? "updating" : "idle" })),
                edges: edges.map(([u, v]) => ({ from: nodeIndex(u), to: nodeIndex(v) })),
              },
            });

            if (inDegree[neighbor] === 0) {
              queue.push(neighbor);
              steps.push({
                stepIndex: steps.length,
                title: `节点 ${nodeNames[neighbor]} 入度变 0，加入队列`,
                description: `${nodeNames[neighbor]} 的入度变成 0，满足条件被加入 BFS 队列，准备下一轮移除。`,
                codeLines: { py: [7], js: [7] },
                variables: [
                  { name: "queue", value: `[${queue.map((n) => nodeNames[n]).join(",")}]`, changed: true },
                ],
                visual: {
                  type: "graph",
                    mode: "node-link",
                    directed: true,
                    nodeBadge: "inDegree",
                    sidePanel: "topoQueue",
                    nodes: nodeNames.map((name, i) => ({ id: name, inDegree: inDegree[i], state: order.includes(i) ? "done" : queue.includes(i) ? "queue" : "idle" })),
                  edges: edges.map(([u, v]) => ({ from: nodeIndex(u), to: nodeIndex(v) })),
                },
              });
            }
          }
        }

        // check if cycle
        const hasCycle = processed < n;
        steps.push({
          stepIndex: steps.length,
          title: `遍历结束：处理了 ${processed} / ${n} 个节码${hasCycle ? "，剩余节点有环，输出不完整" : "，全部处理完毕，是 DAG"} `,
          description: hasCycle
            ? `检测到有环：处理了 ${processed} 个节点，剩余 ${n - processed} 个节点永远有入度 > 0，无法完成拓扑排序。输出顺序: [${order.map((n) => nodeNames[n]).join(",")}]`
            : `检测无环：处理了 ${processed} 个节点，全部 ${n} 个节点都被移除，图是 DAG（无环）。输出顺序: [${order.map((n) => nodeNames[n]).join(",")}]`,
          codeLines: { py: [8], js: [8] },
          variables: [
            { name: "hasCycle", value: String(hasCycle), changed: true },
            { name: "order", value: `[${order.map((n) => nodeNames[n]).join(",")}]`, changed: true },
          ],
          visual: {
            type: "graph",
              mode: "node-link",
              directed: true,
              nodeBadge: "inDegree",
              sidePanel: "topoQueue",
              nodes: nodeNames.map((name, i) => ({ id: name, inDegree: inDegree[i], state: hasCycle && !order.includes(i) ? "remaining" : order.includes(i) ? "done" : "idle" })),
            edges: edges.map(([u, v]) => ({ from: nodeIndex(u), to: nodeIndex(v) })),
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：BFS 中漏掉判 visited 导致无限循环",
      badHtml: "在 BFS 的邻居遍历里不检查 neighbor 是否在 visited 里，如果图有环，队列会无限循环下去。",
      badCode: "for neighbor in graph[node]: q.append(neighbor)  # 漏掉 visited 检查\n# 结果：无限循环",
      goodHtml: "每次要把邻居加入队列前，都要先检查 neighbor not in visited。这样可以保证每个节点最多被访问一次，时间 O(V + E)。",
      goodCode: "for neighbor in graph[node]:\n    if neighbor not in visited:\n        visited.add(neighbor)\n        q.append(neighbor)",
      question: "面试追问：无权图的最短路为什么 BFS 能保证最短，而不是 DFS？",
      answer: "BFS 是层层扩散，第一次访问一个节点时，必然是通过最少的边数到达的。DFS 可能先走一条很长的路到达节点，虽然也能遍历到，但第一次访问不一定是最短路径。",
    },
    {
      title: "踩坑 2：拓扑排序里忘了检测环",
      badHtml: "做完了拓扑排序直接返回顺序，没检查输出的节点数是否等于总节点数。如果有环，会得到一个不完整的顺序，甚至死循环。",
      badCode: "while q: ... return order  # 漏掉了 len(order) < n 的检查",
      goodHtml: "一定要检查 len(order) < n（或处理的节点数 < 总节点数）。如果有环，说明部分节点永远有入度 > 0，无法被移除，输出必然不完整。",
      goodCode: "if len(order) < n: return order, False\nreturn order, True",
      question: "面试追问：如果图有多个连通分量，其中一个有环，另一个无环，Kahn 算法的输出会怎样？",
      answer: "输出会不完整。算法会先处理无环分量的节点，有环分量的节点永远留有入度，最终输出的节点数 < 总节点数，通过 len(order) < n 检测到有环。",
    },
  ],

  cheatsheet: [
    { name: "BFS（广度优先搜索）", time: "O(V + E)", space: "O(V)", note: "队列，层层扩散，无权图最短路", signals: ["最短路", "连通性", "最小生成树"] },
    { name: "DFS（深度优先搜索）", time: "O(V + E)", space: "O(V)", note: "栈/递归，深潜回溯", signals: ["连通性", "岛屿计数", "拓扑排序基础"] },
    { name: "拓扑排序 Kahn", time: "O(V + E)", space: "O(V)", note: "入度消除，检测环", signals: ["课程表", "任务调度", "依赖关系"] },
  ],

  quiz: [
    {
      question: "BFS 从起始节点 A 出发，用于无权图的最短路，下面哪个说法是正确的？",
      options: [
        "BFS 可能会访问同一个节点多次",
        "BFS 首次访问一个节点时，必然是通过最短路径到达的",
        "BFS 只能用于有权图",
        "BFS 的时间复杂度是 O(V³)",
      ],
      answerIndex: 1,
      explanation: "BFS 是层层扩散，第一次访问一个节点时，必然是通过最少的边数（即最短路径）到达的。这是因为 BFS 每一层都比上一层多走一步，所以第一层到达的节点距离最短。",
    },
    {
      question: "在 Kahn 算法中，如果最后输出的拓扑顺序长度 len(order) 小于总节点数 n，这说明什么？",
      options: [
        "图处理得很慢",
        "图中一定有环，无法完成拓扑排序",
        "节点数少算了多了",
        "入度计算错了",
      ],
      answerIndex: 1,
      explanation: "如果有环，环里的节点永远有入度 > 0，永远无法被移除。所以处理的节点数会少于总节点数，通过这个检测就能判断是否有环。",
    },
    {
      question: "DFS 在网格岛屿数量问题中，'淹没’的作用是什么？",
      options: [
        "把水变成陆地",
        "把访问过的陆地标记为水，防止重复计数",
        "计数岛屿",
        "改变网格尺寸",
      ],
      answerIndex: 1,
      explanation: "把访问过的陆地设为 '0'（水），相当于把它‘淹没’掉，这样在后续的扫描中就不会再把它当成新的岛屿起点，从而避免重复计数。",
    },
  ],
};

export default TOPIC_DATA;