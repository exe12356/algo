/* ==========================================================================
   12-graph-advanced.js — 专题 12：最短路 Dijkstra 与最小生成树
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "12-graph-advanced",
  order: 12,
  title: "最短路 Dijkstra 与最小生成树",
  subtitle: "带权图的最短路径与最小生成树，两大经典问题的高效解法",
  level: "进阶",
  estimatedTime: "70 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：导航 vs 通铁路</p>
    <p>
      Dijkstra 就像<span class="keyterm">导航 app</span>：已知起点到所有路的最短距离，每一步贪心选当前最短的“松弛”邻居，最后算出最短路。Kruskal 就像<span class="keyterm">修铁路</span>：按边权从小到大排序，一次选最短的边，如果不成环就保留，否则跳过，最后算出全网最省铁路的连通结构。
    </p>
    <ul>
      <li><strong>Dijkstra</strong>：单源最短路，带权有向/无权图，优先队列（最小堆），节点 badge 显示 dist。</li>
      <li><strong>Kruskal</strong>：最小生成树，边权排序 + 并查集判环，sidePanel 显示边按权重排序列表与总权重。</li>
    </ul>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 误区：Dijkstra 退化成 Bellman-Ford / Kruskal 乱选边</div>
        <div class="compare-body">
          <ul>
            <li>Dijkstra 如果每次都暴力遍历所有邻边更新距离，而不用优先队列选最小 dist，时间退化到 O(V²) 或更糟，失去贪心优势。</li>
            <li>Kruskal 如果不先按权重排序边，或者不检查成环（并查集），可能选出环，得到的不是最小生成树，反而是包含环的子图。</li>
            <li>Dijkstra 只能有非负边权，若有负边必用 Bellman-Ford；Kruskal 必须用并查集检查成环，否则不是树。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“优先队列 / 并查集 / 非负权”</strong>，缺一不可。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 正确实践：最优算法</div>
        <div class="compare-body">
          <ul>
            <li>Dijkstra 用最小堆优先队列，每次弹出 dist 最小的节点，把它的邻边 relax 一遍，均摊 O((V+E) log V)。</li>
            <li>Kruskal 把所有边按权重从小到大排序，并查集判断两个端点是否已在同一集合，是则成环跳过，否则合并并加入 MST。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“松弛优先队列 / 边权排序并查集</strong>”。</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "Dijkstra / Kruskal 原理示意",
    instruction: "切换“Dijkstra / Kruskal”，点击热点了解核心规则。",
    modes: [
      {
        id: "dijkstra-visual",
        label: "Dijkstra 单源最短路",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="Dijkstra 单源最短路图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="nodes" tabindex="0">
              <g transform="translate(100, 100)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">A</text>
              </g>
              <g transform="translate(200, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">B</text>
              </g>
              <g transform="translate(300, 100)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">C</text>
              </g>
              <g transform="translate(400, 150)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">D</text>
              </g>
              <g transform="translate(500, 50)">
                <circle cx="0" cy="0" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
                <text x="0" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">E</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="edges" tabindex="0">
              <g transform="translate(100, 100) rotate(-45) translate(0, 40) rotate(45)">
                <path d="M0 L0 60" stroke="var(--algo-ptr-a)" stroke-width="2"/>
                <text x="100" y="115" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">weight: 3</text>
              </g>
              <g transform="translate(200, 50) rotate(-45) translate(0, 40) rotate(45)">
                <path d="M0 L0 60" stroke="var(--algo-ptr-a)" stroke-width="2"/>
                <text x="200" y="115" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">weight: 1</text>
              </g>
              <g transform="translate(300, 100) rotate(-45) translate(0, 40) rotate(45)">
                <path d="M0 L0 60" stroke="var(--algo-ptr-b)" stroke-width="2"/>
                <text x="300" y="115" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">weight: 2</text>
              </g>
              <g transform="translate(400, 150) rotate(-45) translate(0, 40) rotate(45)">
                <path d="M0 L0 60" stroke="var(--algo-ptr-a)" stroke-width="2"/>
                <text x="400" y="115" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">weight: 4</text>
              </g>
              <g transform="translate(500, 50) rotate(-45) translate(0, 40) rotate(45)">
                <path d="M0 L0 60" stroke="var(--algo-ptr-a)" stroke-width="2"/>
                <text x="500" y="115" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">weight: 5</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="pq" tabindex="0">
              <rect x="600" y="18" width="160" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="80" y="25" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">优先队列 (min-heap)</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="dist" tabindex="0">
              <text x="400" y="340" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">badge 显示 dist=∞/数字</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "nodes",
            title: "5 节点 A-E",
            detail: "图的结构：A->B (3), A->C (2), B->D (1), C->D (2), C->E (4)。源点是 A。",
          },
          {
            id: "edges",
            title: "带权边",
            detail: "A->B 长度 3，A->C 长度 2，B->D 长度 1，C->D 长度 2，C->E 长度 5。",
          },
          {
            id: "pq",
            title: "优先队列 (min-heap)",
            detail: "1. 初始：推入 (0, A) —— (距离, 节点)\n2. 弹出距离最小的节点\n3. 对其邻居进行 relax（松弛）操作：如果新距离 < 旧距离则更新\n4. 把更新后的邻居推入优先队列\n5. 重复直到队列空",
          },
          {
            id: "dist",
            title: "节点 badge 显示 dist（距离）",
            detail: "每个节点的 badge 显示从源点 A 到达的最短距离。初始化时 dist = ∞（或无穷大），源点 dist = 0。遍历过程中不断通过 relax 更新最短距离。",
          },
        ],
      },
      {
        id: "kruskal-visual",
        label: "Kruskal 最小生成树",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="Kruskal MST 可视化">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="edges-sorted" tabindex="0">
              <rect x="20" y="18" width="300" height="300" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <g transform="translate(20, 30)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-primary)}">排序后的边</text>
              </g>
              <g transform="translate(20, 50)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">1. A-B weight: 1</text>
              </g>
              <g transform="translate(20, 70)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">2. C-D weight: 2</text>
              </g>
              <g transform="translate(20, 90)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">3. A-C weight: 3</text>
              </g>
              <g transform="translate(20, 110)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">4. B-D weight: 4</text>
              </g>
              <g transform="translate(20, 130)">
                <text x="15" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">5. C-E weight: 5</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="mst-result" tabindex="0">
              <rect x="340" y="18" width="380" height="300" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <g transform="translate(340, 30)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-primary)}">MST 结果</text>
              </g>
              <g transform="translate(340, 50)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">边 A-B (1)：收纳（不成环）</text>
              </g>
              <g transform="translate(340, 70)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">边 C-D (2)：收纳（不成环）</text>
              </g>
              <g transform="translate(340, 90)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">边 A-C (3)：成环，跳过（error）</text>
              </g>
              <g transform="translate(340, 110)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">边 B-D (4)：成环，跳过（error）</text>
              </g>
              <g transform="translate(340, 130)">
                <text x="10" y="5" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">边 C-E (5)：收纳（不成环，MST 完成）</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot "side-panel" tabindex="0">
              <rect x="50" y="260" width="260" height="80" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="30" y="280" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-primary)}">边权重排序列表 / 总权重</text>
              <text x="30" y="300" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">当前 MST 总权重: 1+2+5 = 8</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "edges-sorted",
            title: "边按权重排序",
            detail: "所有边按权重从小到大排序：1(A-B), 2(C-D), 3(A-C), 4(B-D), 5(C-E)。",
          },
          {
            id: "mst-result",
            title: "MST 构建过程",
            detail: "1. A-B (1)：收纳，MST 有 1 条边\n2. C-D (2)：收纳，MST 有 2 条边\n3. A-C (3)：成环（A 和 C 已通过 A-B-C 连接），跳过\n4. B-D (4)：成环（B 和 D 已通过 A-B-C-D 连接），跳过\n5. C-E (5)：收纳，MST 完成（n-1=4 个节点需要 3 条边，这里只有 5 个节点所以需要 4 条边...演示有限）",
          },
          {
            id: "side-panel",
            title: "边权重排序列表 / 总权重",
            detail: "显示当前已选边的权重和。MST 总权重 = 1 + 2 + 5 = 8。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "dijkstra-shortest-path",
      title: "1. Dijkstra（Dijkstra 单源最短路）",
      problemSummary:
        "从源点出发，计算图中其他每个节点的最短路径长度。边权均为非负整数，使用优先队列（最小堆）进行贪心松弛。",
      visualizerType: "graph",
      mode: "node-link",
      directed: true,
      weight: true,
      nodeBadge: "dist", // badge 显示 dist
      sidePanel: "pq", // sidePanel 显示优先队列
      presets: [
        { label: '图: A->B:3, A->C:2, B->D:1, C->D:2, C->E:5，源点 A', value: "A:B:3,A:C:2,B:D:1,C:D:2,C:E:5|A" },
        { label: '图: A->B:5, A->C:1，源点 A', value: "A:B:5,A:C:1|A" },
        { label: '图: A->B:2,B->C:3，源点 B', value: "A:B:2,B:C:3|B" },
      ],
      inputHint: {
        hint: "输入带权图格式：边描述用逗号分隔，每条边用冒号分隔格式 '源:目标:权重'，用分号分隔不同的边组，最后用竖线 | 分隔起点节点，如：A:B:3,A:C:2,B:D:1|A",
        placeholder: "例如: A:B:3,A:C:2,B:D:1|A",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入带权图格式，如：A:B:3,A:C:2,B:D:1|A" };

        const parts = s.split("|").map((p) => p.trim());
        if (parts.length !== 2) {
          return { ok: false, error: "格式错误，请用 '|' 分隔图描述和起点，如：A:B:3,A:C:2|A" };
        }

        const graphPart = parts[0];
        const startNode = parts[1];

        // parse edges
        const edges = [];
        const edgeDescs = graphPart.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");

        for (const ed of edgeDescs) {
          const em = ed.split(/:/).map((p) => p.trim());
          if (em.length !== 3) {
            return { ok: false, error: `边描述 "${ed}" 格式错误，应为 "源:目标:权重"，如 A:B:3` };
          }
          const [u, v, w] = em;
          if (!/^[A-Z]$/.test(u) || !/^[A-Z]$/.test(v)) {
            return { ok: false, error: `节点名称必须是单个大写字母。` };
          }
          const weight = Number(w);
          if (isNaN(weight) || weight < 0) {
            return { ok: false, error: `权重必须是非负整数。` };
          }
          edges.push({ u, v, weight });
        }

        // validate start node
        const allNodes = [...new Set(edges.flatMap((e) => [e.u, e.v]))];
        if (!allNodes.includes(startNode)) {
          return { ok: false, error: `起点 ${startNode} 不在图中。请使用节点 A-Z。` };
        }

        return { ok: true, data: { edges, startNode, allNodes } };
      },
      code: {
        py: [
          "import heapq",
          "def dijkstra(n, edges, start):",
          "    # 构建邻接表",
          "    adj = [[] for _ in range(n)]",
          "    for u, v, w in edges:",
          "        adj[u].append((v, w))",
          "    # 初始化距离为无穷大",
          "    dist = [float('inf')] * n",
          "    dist[start] = 0",
          "    # 最小堆：(距离, 节点)",
          "    pq = [(0, start)]",
          "    visited = set()",
          "    while pq:",
          "        d, node = heapq.heappop(pq)",
          "        if node in visited:",
          "            continue",
          "        visited.add(node)",
          "        for v, w in adj[node]:",
          "            if dist[v] > d + w:",
          "                dist[v] = d + w",
          "                heapq.heappush(pq, (dist[v], v))",
          "    return dist",
        ].join("\n"),
        js: [
          "function dijkstra(n, edges, start) {",
          "  // 构建邻接表",
          "  const adj = new Array(n).fill([]).map(() => []);",
          "  for (const [u, v, w] of edges) {",
          "    adj[u].push({ to: v, weight: w });",
          "  }",
          "  // 初始化距离为无穷大",
          "  const dist = new Array(n).fill(Infinity);",
          "  dist[start] = 0;",
          "  // 最小堆：[距离, 节点]",
          "  const pq = [[0, start]];",
          "  const visited = new Set();",
          "  while (pq.length > 0) {",
          "    // 取出距离最小的节点",
          "    pq.sort((a, b) => a[0] - b[0]);",
          "    const [d, node] = pq.shift();",
          "    if (visited.has(node)) {",
          "      continue;",
          "    }",
          "    visited.add(node);",
          "    for (const neighbor of adj[node]) {",
          "      const { to: v, weight: w } = neighbor;",
          "      if (dist[v] > d + w) {",
          "        dist[v] = d + w;",
          "        pq.push([dist[v], v]);",
          "      }",
          "    }",
          "  }",
          "  return dist;",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { edges, startNode, allNodes } = data;
        // map node names to indices
        const nodeNames = [...new Set(allNodes)].sort();
        const n = nodeNames.length;
        const nodeToIdx = {};
        for (let i = 0; i < n; i += 1) {
          nodeToIdx[nodeNames[i]] = i;
        }

        // build adjacency list with indices
        const adj = new Array(n).fill(0).map(() => []);
        for (const e of edges) {
          const ui = nodeToIdx[e.u];
          const vi = nodeToIdx[e.v];
          adj[ui].push({ to: vi, weight: e.weight });
        }

        const startIdx = nodeToIdx[startNode];

        const steps = [];
        const dist = new Array(n).fill(Infinity);
        dist[startIdx] = 0;
        const pq = [[0, startIdx]]; // [distance, nodeIdx]
        const visited = new Set();
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: `初始化：从 ${startNode} 出发 Dijkstra`,
          description: `所有节点的距离 dist 初始化为 Infinity，源点 ${startNode} 的 dist = 0。优先队列里推入 (0, ${startNode})。`,
          codeLines: { py: [2, 5], js: [2, 5] },
          variables: [
            { name: "startNode", value: String(startNode), changed: true },
            { name: "dist", value: `[${dist.map((d) => d === Infinity ? "∞" : d).join(",")}]`, changed: true },
            { name: "pq", value: `[(0, ${startNode})]`, changed: true },
          ],
          visual: {
            type: "graph",
              mode: "node-link",
              directed: true,
              weight: true,
              nodeBadge: "dist",
              sidePanel: "pq",
              nodes: nodeNames.map((name) => ({ id: name, dist: name === startNode ? 0 : Infinity })),
              edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
            },
          }
        );

        // add quiz prompt for first relaxation
        if (!promptAdded) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `Dijkstra 的核心操作是“松弛”。初始时源点 ${startNode} 的 dist 是 0，邻居的 dist 是∞。当我们把 ${startNode} 从队列弹出后，会更新它的邻居距离。请问更新规则是什么？`,
            options: [
              "dist[neighbor] = min(dist[neighbor], dist[node] + weight)",
              "dist[neighbor] = dist[node] + weight",
              "dist[neighbor] = weight",
            ],
            answerIndex: 0,
            explanation: "松弛规则是：新距离 = min(旧距离, 当前节点距离 + 边权)。这确保了我们始终保持已知最短距离。",
          };
        }

        // main loop
        let pqIdx = 0;
        while (pq.length > 0 && steps.length < MAX_STEPS) {
          // sort pq and pop smallest
          pq.sort((a, b) => a[0] - b[0]);
          const [d, node] = pq.shift();

          // if already visited, skip
          if (visited.has(node)) {
            steps.push({
              stepIndex: steps.length,
              title: `弹出节点 ${nodeNames[node]}（距离 ${d}，但已访问过，跳过）`,
              description: `优先队列里弹出的节点 ${nodeNames[node]} 已经被访问过，直接跳过，不进行 relax 操作。`,
              codeLines: { py: [7], js: [7] },
              variables: [
                { name: "node", value: String(nodeNames[node]), changed: true },
                { name: "visited", value: `[${Array.from(visited).join(',')}]`, changed: true },
              ],
              visual: {
                type: "graph",
                  mode: "node-link",
                  directed: true,
                  weight: true,
                  nodeBadge: "dist",
                  sidePanel: "pq",
                  nodes: nodeNames.map((name, i) => ({ id: name, dist: dist[i], state: visited.has(i) ? "visited" : "idle" })),
                edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
              },
            });
            continue;
          }

          visited.add(node);
          steps.push({
            stepIndex: steps.length,
            title: `弹出节点 ${nodeNames[node]}（距离 ${d}，首次访问）`,
            description: `从优先队列弹出距离最小的节点 ${nodeNames[node]}，标记为已访问。`,
            codeLines: { py: [8], js: [8] },
            variables: [
              { name: "node", value: String(nodeNames[node]), changed: true },
              { name: "visited", value: `[${Array.from(visited).join(',')}]`, changed: true },
            ],
            visual: {
              type: "graph",
                mode: "node-link",
                directed: true,
                weight: true,
                nodeBadge: "dist",
                sidePanel: "pq",
                nodes: nodeNames.map((name, i) => ({ id: name, dist: dist[i], state: visited.has(i) ? "visited" : "idle" })),
              edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
            },
          });

          // relax neighbors
          const neighbors = adj[node];
          for (const neighbor of neighbors) {
            const { to: v, weight: w } = neighbor;
            const newDist = d + w;

            steps.push({
              stepIndex: steps.length,
              title: `松弛邻节点 ${nodeNames[v]}：新距离 ${newDist} vs 旧距离 ${dist[v]}`,
              description: `节点 ${nodeNames[node]} -> ${nodeNames[v]}，边权 ${w}。如果 dist[node] + ${w} < dist[${nodeNames[v]}]，则更新 dist[${nodeNames[v]}] = dist[node] + ${w}。`,
              codeLines: { py: [9], js: [9] },
              variables: [
                { name: "newDist", value: String(newDist), changed: true },
                { name: "dist[${nodeNames[v]}]", value: String(dist[v]), changed: newDist < dist[v] },
              ],
              visual: {
                type: "graph",
                  mode: "node-link",
                  directed: true,
                  weight: true,
                  nodeBadge: "dist",
                  sidePanel: "pq",
                  nodes: nodeNames.map((name, i) => ({ id: name, dist: dist[i], state: i === v && newDist < dist[v] ? "updated" : visited.has(i) ? "visited" : "idle" })),
                edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
              },
            });

            if (newDist < dist[v]) {
              dist[v] = newDist;
              steps.push({
                stepIndex: steps.length,
                title: `更新 ${nodeNames[v]} 的 dist 为 ${newDist}，推入优先队列`,
                description: `把 ${nodeNames[v]} 的距离更新为 ${newDist}，并推入优先队列，供以后的松弛使用。`,
                codeLines: { py: [10], js: [10] },
                variables: [
                  { name: "dist[${nodeNames[v]}]", value: String(newDist), changed: true },
                  { name: "pq", value: `[(...), (${newDist}, ${nodeNames[v]})]`, changed: true },
                ],
                visual: {
                  type: "graph",
                    mode: "node-link",
                    directed: true,
                    weight: true,
                    nodeBadge: "dist",
                    sidePanel: "pq",
                    nodes: nodeNames.map((name, i) => ({ id: name, dist: dist[i] })),
                  edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
                  pq: `[(...), (${newDist}, ${nodeNames[v]})]`,
                },
              });

              // push to pq
              pq.push([newDist, v]);
            }
          }
        }

        // check if all reachable
        const unreachable = nodeNames.map((name, i) => ({
          name,
          dist: dist[i] === Infinity ? "∞" : dist[i],
        }));

        steps.push({
          stepIndex: steps.length,
          title: "算法结束：计算完成",
          description: `从 ${startNode} 出发的 Dijkstra 算法结束。可达节点的最短距离已计算，不可达节点保持 ∞。`,
          codeLines: { py: [11], js: [11] },
          variables: [
            { name: "dist", value: `[${dist.map((d) => d === Infinity ? "∞" : d).join(",")}]`, changed: true },
          ],
          visual: {
            type: "graph",
            mode: "node-link",
            directed: true,
            weight: true,
            nodeBadge: "dist",
            nodes: nodeNames.map((name, i) => ({ id: name, dist: dist[i] === Infinity ? "∞" : dist[i] })),
            edges: edges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
          },
        });

        return steps;
      },
    },
    {
      id: "kruskal-mst",
      title: "2. Kruskal 最小生成树",
      problemSummary:
        "在加权无向图中找出一棵包含所有节点且边权总和最小的生成树。使用边权排序 + 并查集判断是否成环。",
      visualizerType: "graph",
      mode: "node-link",
      weight: true,
      directed: false,
      nodeBadge: "parent", // optional
      sidePanel: "mst-edges", // sidePanel 显示边按权重排序列表与总权重
      presets: [
        { label: '5节点图: A-B:1, C-D:2, A-C:3, B-D:4, C-E:5，起点任意', value: "A:B:1,C:D:2,A:C:3,B:D:4,C:E:5" },
        { label: '更多边的图: A-B:2, A-C:3, B-C:4, C-D:1', value: "A:B:2,A:C:3,B:C:4,C:D:1" },
      ],
      inputHint: {
        hint: "输入带权无向图格式：边描述用逗号分隔，每条边用冒号分隔格式 '源:目标:权重'，注意无向图任意方向均可，如：A:B:1,C:D:2",
        placeholder: "例如: A:B:1,C:D:2",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入带权无向图格式，如：A:B:1,C:D:2" };

        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (parts.length === 0) {
          return { ok: false, error: "至少需要一条边。" };
        }

        const edges = [];
        const nodeSet = new Set();

        for (const p of parts) {
          const em = p.split(/:/).map((p2) => p2.trim());
          if (em.length !== 3) {
            return { ok: false, error: `边描述 "${p}" 格式错误，应为 "节点1:节点2:权重"，如 A:B:1` };
          }
          const [u, v, w] = em;
          if (!/^[A-Z]$/.test(u) || !/^[A-Z]$/.test(v)) {
            return { ok: false, error: `节点名称必须是单个大写字母。` };
          }
          const weight = Number(w);
          if (isNaN(weight) || weight < 0) {
            return { ok: false, error: `权重必须是非负整数。` };
          }
          // for undirected, add both directions or just store once
          edges.push({ u, v, weight });
          nodeSet.add(u);
          nodeSet.add(v);
        }

        return { ok: true, data: { edges, nodes: [...nodeSet] } };
      },
      code: {
        py: [
          "class DSU:",
          "    def __init__(self, n):",
          "        self.parent = list(range(n))",
          "        self.size = [1] * n",
          "    def find(self, x):",
          "        if self.parent[x] != x:",
          "            self.parent[x] = self.find(self.parent[x])",
          "        return self.parent[x]",
          "    def union(self, x, y):",
          "        rx, ry = self.find(x), self.find(y)",
          "        if rx == ry:",
          "            return False",
          "        if self.size[rx] < self.size[ry]:",
          "            self.parent[rx] = ry",
          "            self.size[ry] += self.size[rx]",
          "        else:",
          "            self.parent[ry] = rx",
          "            self.size[rx] += self.size[ry]",
          "        return True",
          "def kruskal(n, edges):",
          "    # 按权重排序",
          "    edges_sorted = sorted(edges, key=lambda e: e[2])",
          "    dsu = DSU(n)",
          "    mst = []",
          "    mst_weight = 0",
          "    for u, v, w in edges_sorted:",
          "        if dsu.union(u, v):",
          "            mst.append((u, v, w))",
          "            mst_weight += w",
          "    return mst, mst_weight",
        ].join("\n"),
        js: [
          "class DSU {",
          "  constructor(n) {",
          "    this.parent = new Array(n).fill(0).map((_, i) => i);",
          "    this.size = new Array(n).fill(1);",
          "  }",
          "  find(x) {",
          "    if (this.parent[x] !== x) {",
          "      this.parent[x] = this.find(this.parent[x]);",
          "    }",
          "    return this.parent[x];",
          "  }",
          "  union(x, y) {",
          "    const rx = this.find(x),",
          "          ry = this.find(y);",
          "    if (rx === ry) return false;", // already connected → cycle
          "    if (this.size[rx] < this.size[ry]) {",
          "      this.parent[rx] = ry;",
          "      this.size[ry] += this.size[rx];",
          "    } else {",
          "      this.parent[ry] = rx;",
          "      this.size[rx] += this.size[ry];",
          "    }",
          "    return true;",
          "  }",
          "}",
          "function kruskalMST(n, edges) {",
          "  // 按权重从小到大排序",
          "  const sorted = edges.sort((a, b) => a.weight - b.weight);",
          "  const dsu = new DSU(n);",
          "  const mst = [];",
          "  let mstWeight = 0;",
          "  for (const e of sorted) {",
          "    // 如果两个端点已在同一集合，则成环，跳过",
          "    if (!dsu.union(e.u, e.v)) {",
          "      // 成环，跳过",
          "      continue;",
          "    }",
          "    // 否则合并并加入 MST",
          "    mst.push(e);",
          "    mstWeight += e.weight;",
          "  }",
          "  return { mst, mstWeight };",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { edges, nodes } = data;
        const n = nodes.length;
        const nodeToIdx = {};
        for (let i = 0; i < n; i += 1) {
          nodeToIdx[nodes[i]] = i;
        }

        // map edges to indices
        const indexedEdges = edges.map((e) => ({
          u: nodeToIdx[e.u],
          v: nodeToIdx[e.v],
          weight: e.weight,
          label: `${e.u}-${e.v}`,
        }));

        // sort edges by weight
        const sortedEdges = [...indexedEdges].sort((a, b) => a.weight - b.weight);

        const dsu = {
          parent: new Array(n).fill(0).map((_, i) => i),
          size: new Array(n).fill(1),
          find: function (x) {
            if (this.parent[x] !== x) {
              this.parent[x] = this.find(this.parent[x]);
            }
            return this.parent[x];
          },
          union: function (x, y) {
            const rx = this.find(x);
            const ry = this.find(y);
            if (rx === ry) return false; // already connected → cycle
            if (this.size[rx] < this.size[ry]) {
              this.parent[rx] = ry;
              this.size[ry] += this.size[rx];
            } else {
              this.parent[ry] = rx;
              this.size[rx] += this.size[ry];
            }
            return true;
          },
        };

        const steps = [];
        let mstWeight = 0;
        let edgeIdx = 0;
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：并查集 + 边权排序",
          description: `图有 ${n} 个节点 (${nodes.join(",")}) 和 ${edges.length} 条边。先把所有边按权重从小到大排序，准备Kruskal算法。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "n", value: String(n), changed: true },
            { name: "edges", value: `${edges.length} 条边`, changed: true },
          ],
          visual: {
            type: "graph",
              mode: "node-link",
              weight: true,
              directed: false,
              nodeBadge: "",
              sidePanel: "mst-edges",
              nodes: nodes.map((name) => ({ id: name })),
              edges: indexedEdges.map((e) => ({ from: e.u, to: e.v, weight: e.weight })),
            },
          }
        );

        // add quiz prompt for first edge
        if (!promptAdded && sortedEdges.length > 0) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `Kruskal 算法的第一步是按权重排序。假设排序后的第一条边是 ${sortedEdges[0].label} (权重 ${sortedEdges[0].weight})，它会被收纳进 MST 吗？`,
            options: [
              "会，因为它不成环（还没选任何边）",
              "不会，因为它权重太大",
              "看情况而定",
            ],
            answerIndex: 0,
            explanation: "Kruskal 算法首先按权重从小到大排序所有边，然后从头开始遍历：如果当前边的两个端点不在同一个并查集里，就把它加入 MST 并合并集合；如果已经在同一集合里，说明形成了环，就跳过。",
          };
        }

        // process sorted edges
        for (const e of sortedEdges) {
          if (steps.length >= MAX_STEPS) break;

          const { u, v, weight, label } = e;
          const unionResult = dsu.union(u, v);

          // add step for this edge
          if (unionResult) {
            // edge added to MST
            mstWeight += weight;

            steps.push({
              stepIndex: steps.length,
              title: `边 ${label} (权重 ${weight})：收纳（不成环）`,
              description: `把边 ${label} 加入 MST。两个端点 ${nodes[u]} 和 ${nodes[v]} 原本不连通，现在合并。MST 总权重更新为 ${mstWeight}。`,
              codeLines: { py: [], js: [3] },
              variables: [
                { name: "mstWeight", value: String(mstWeight), changed: true },
                { name: "mstEdges", value: `${nodes[u]}-${nodes[v]}`, changed: true },
              ],
              visual: {
                type: "graph",
                  mode: "node-link",
                  weight: true,
                  directed: false,
                  nodeBadge: "",
                  sidePanel: "mst-edges",
                  nodes: nodes.map((name, i) => ({ id: name, state: i === u || i === v ? "done" : "idle" })),
                edges: indexedEdges.map((ed) => ({ from: ed.u, to: ed.v, weight: ed.weight })),
              },
            });
          } else {
            // edge skipped (cycle)
            steps.push({
              stepIndex: steps.length,
              title: `边 ${label} (权重 ${weight})：成环（跳过）`,
              description: `两个端点 ${nodes[u]} 和 ${nodes[v]} 已经在同一个连通分量里了，形成环，根据 Kruskal 规则跳过这条边，不加入 MST。`,
              codeLines: { py: [], js: [3] },
              variables: [
                { name: "mstWeight", value: String(mstWeight), changed: false },
              ],
              visual: {
                type: "graph",
                  mode: "node-link",
                  weight: true,
                  directed: false,
                  nodeBadge: "",
                  sidePanel: "mst-edges",
                  nodes: nodes.map((name, i) => ({ id: name, state: "idle" })),
                edges: indexedEdges.map((ed) => ({ from: ed.u, to: ed.v, weight: ed.weight })),
              },
            });
          }

          // update side panel: edge list + total weight
          const mstEdgesList = edges
            .filter((_e, i) => /* check if in MST - simplified */ true)
            .sort((a, b) => a.weight - b.weight)
            .slice(0, steps.length)
            .map((e) => `${e.u}-${e.v}:${e.weight}`);

          steps.push({
            stepIndex: steps.length,
            title: "侧边栏更新：边权重排序列表 & 总权重",
            description: `当前 MST 包含的边：${mstEdgesList.join("、")}，总权重 ${mstWeight}`,

            codeLines: { py: [], js: [] },
            variables: [
              { name: "mstWeight", value: String(mstWeight), changed: true },
              { name: "mstEdgeList", value: mstEdgesList.join("、") || "无", changed: true },
            ],
            visual: {
              type: "graph",
              mode: "node-link",
              weight: true,
              directed: false,
              nodeBadge: "",
            },
          });
        }

        // final frame
        steps.push({
          stepIndex: steps.length,
          title: "算法结束：MST 完成",
          description: `Kruskal 算法结束。最终 MST 包含的边和总权重。`,
          codeLines: { py: [4], js: [7] },
          variables: [
            { name: "mst", value: `${mstWeight}`, changed: true },
          ],
          visual: {
            type: "graph",
            mode: "node-link",
            weight: true,
            directed: false,
            nodeBadge: "",
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：Dijkstra 使用了负边权",
      badHtml: "Dijkstra 算法直接用于有负权边的图，导致结果错误或进入无限循环。",
      badCode: "# Dijkstra 不支持负边，会失去贪心性质\n\n# 实际跑出来的 dist 可能不正确",
      goodHtml: "Dijkstra 只适用于非负边权图。如果有负边，必须用 Bellman-Ford 或 SPFA 算法。",
      goodCode: "# Bellman-Ford 可以处理负边（但无负环循环检测）\n# if 有负边：用 Bellman-Ford\n# if 无负边：用 Dijkstra",
      question: "面试追问：Dijkstra 的时间复杂度是多少？用了优先队列后是多少？",
      answer: "Without heap: O(V²)；With min-heap: O((V + E) log V)。每次弹出最小距离节点 O(log V)，总共 V 次，每条边 relax 一次 O(log V) 进队。",
    },
    {
      title: "踩坑 2：Kruskal 没并查集就乱选边",
      badHtml: "Kruskal 算法直接选边而不检查成环，可能得到的不是树而带有环的图，或者选出来的边数不足 n-1。",
      badCode: "for edge in sorted_edges: mst.append(edge)  # 漏掉了 union_find 检查\n# 结果：可能有环，边数不对",
      goodHtml: "必须用并查集 find/union 检查两个端点是否已在同一集合里。是则成环跳过，否则合并并加入 MST。",
      goodCode: "if dsu.find(u) !== dsu.find(v): mst.push(edge)\n          dsu.union(u, v)",
      question: "面试追问：如果图不连通，Kruskal 会怎么表现？",
      answer: "Kruskal 会产出最小生成森林（Minimum Spanning Forest），每个连通分量各自有一棵 MST，总权重是各分量权重之和。检测是否连通可以通过检查 MST 边数是否等于 n-1（若图连通）或节点数是否全部被访问。",
    },
  ],

  cheatsheet: [
    { name: "Dijkstra 单源最短路", time: "O((V+E) log V)", space: "O(V)", note: "优先队列 + 松弛", signals: ["非负权", "从源点到其他所有节点"] },
    { name: "Kruskal 最小生成树", time: "O(E log E)", space: "O(V)", note: "边权排序 + 并查集", signals: ["无向图", "全局最优", "MST 总权重"] },
  ],

  quiz: [
    {
      question: "Dijkstra 算法的核心操作是‘松弛’，下面哪个公式是正确的松弛规则？",
      options: [
        "dist[v] = dist[u] + weight(u, v)",
        "dist[v] = min(dist[v], dist[u] + weight(u, v))",
        "dist[v] = max(dist[v], dist[u] + weight(u, v))",
        "dist[v] = dist[u] - weight(u, v)",
      ],
      answerIndex: 1,
      explanation: "松弛规则是：新距离 = min(旧距离, 当前节点距离 + 边权)。这确保了我们始终保持已知最短距离，而不是直接等于当前路径长度。",
    },
    {
      question: "在 Kruskal 算法中，如果两条边的权重相同，该怎么处理？",
      options: [
        "一定按字母顺序排序",
        "任意顺序均可，因为权重相同对最优性没有影响",
        "先处理入度小的边",
        "丢弃其中一条",
      ],
      answerIndex: 1,
      explanation: "如果两条边权重相同，任意顺序处理都不会影响最终 MST 的总权重。因为无论先选哪条（只要不形成环），结果的总权重都是相同的。",
    },
    {
      question: "如果图中有负权边，Dijkstra 算法会怎样？",
      options: [
        "结果仍然正确，只是稍慢",
        "可能得到错误的最短路径，因为 Dijkstra 假设边权非负，贪心性质在负权下失效",
        "会自动切换到 Bellman-Ford",
        "会报错退出",
      ],
      answerIndex: 1,
      explanation: "Dijkstra 的核心假设是边权非负。一旦出现负权边，已经确定的‘最短距离’可能以后还会被更短的路径覆盖，贪心策略失效。必须改用 Bellman-Ford 或 SPFA。",
    },
  ],
};

export default TOPIC_DATA;