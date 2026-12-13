/* ==========================================================================
   13-union-find-trie.js — 专题 13：并查集与前缀树Trie
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "13-union-find-trie",
  order: 13,
  title: "并查集与前缀树Trie",
  subtitle: "认大哥找掌门 vs 按字母前缀查词典，两种高频结构",
  level: "进阶",
  estimatedTime: "55 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：认大哥 vs 查前缀</p>
    <p>并查集：大家互相认“大哥”，最终都指向同一个掌门人</p>
    <p>Trie：英文词典里，按字母一步步往下查，走哪条分支完全取决于单词的前缀</p>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">暴力连通</div>
        <div class="compare-body">
          <ul>
            <li>给定 n 个元素，全部全部比对一遍：O(n^2) 配对检查</li>
            <li>查 whether two elements are connected：每次都沿链条走到终点，最 O(n) 每次</li>
            <li>问题根源：每次都重走遍历的路，没有任何记忆</li>
          </ul>
          <div class="compare-highlight">海量重复遍历，效率极低</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">并查 near O(1)</div>
        <div class="compare-body">
          <ul>
            <li><code>union(a,b)</code>：把两棵树根相连，只需常数时间</li>
            <li><code>find(x)</code>：沿父指针向上走到根。配合 strong>路径压缩</strong>，沿途节点直接接根，后续几乎 O(1)</li>
            <li>“按秩合并”keeps 树浅，find 的摊还复杂度几乎 O(alpha(n))</li>
          </ul>
          <div class="compare-highlight">极速查询连通性，消除了重复遍历</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "并查集路径压缩：压缩前后树高对比",
    instruction: "点击热点查看路径压缩如何把沿途节点直接连回根节点。",
    modes: [
      {
        id: "union-find-forest",
        label: "并查集森林演",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="并查集森林：6个节点的父指针图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <!-- 节点：圆形，标号 0~5 -->
            <circle cx="100" cy="100" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="100" y="108" text-anchor="middle" font-size="12" fill="var(--text-primary)">0</text>
            <circle cx="200" cy="100" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="200" y="108" text-anchor="middle" font-size="12" fill="var(--text-primary)">1</text>
            <circle cx="300" cy="100" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="300" y="108" text-anchor="middle" font-size="12" fill="var(--text-primary)">2</text>
            <circle cx="100" cy="200" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="100" y="208" text-anchor="middle" font-size="12" fill="var(--text-primary)">3</text>
            <circle cx="200" cy="200" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="200" y="208" text-anchor="middle" font-size="12" fill="var(--text-primary)">4</text>
            <circle cx="300" cy="200" r="24" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="2"/>
            <text x="300" y="208" text-anchor="middle" font-size="12" fill="var(--text-primary)">5</text>
            <!-- 初始父指针：每个节点指向自己（虚线表示自引用） -->
            <line x1="100" y1="100" x2="100" y2="100" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <line x1="200" y1="100" x2="200" y2="100" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <line x1="300" y1="100" x2="300" y2="100" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <line x1="100" y1="200" x2="100" y2="200" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <line x1="200" y1="200" x2="200" y2="200" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <line x1="300" y1="200" x2="300" y2="200" stroke="var(--algo-idle-border)" stroke-width="1" stroke-dasharray="3 3"/>
            <g class="diagram-hotspot" data-hotspot="init" tabindex="0">
              <text x="480" y="64" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：初始状</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step1" tabindex="0">
              <text x="480" y="88" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：u 0-1</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step2" tabindex="0">
              <text x="480" y="112" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：u 1-2</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step3" tabindex="0">
              <text x="480" y="136" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：u 3-4</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step4" tabindex="0">
              <text x="480" y="160" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：u 2-4</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step5" tabindex="0">
              <text x="480" y="184" font-size="12" fill="var(--text-muted)" class="diagram-hotspot-label">点击：f 0（压</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "init",
            title: "初始状",
            detail: "6个独立节点（0~5），每个节点是自己的父节点，形成6棵单节点树的森林。",
          },
          {
            id: "step1",
            title: "u 0-1：union(0, 1)",
            detail: "把节 0 的根）接到节 1 下面。parent[0] = 1。现 0、1 在同一个连通分量，根是 1。",
          },
          {
            id: "step2",
            title: "u 1-2：union(1, 2)",
            detail: "把节?1 的根?）接到节?2 下面。parent[1] = 2。现 0?1?2 三层） 在同一个连通分量，根是 2?",
          },
          {
            id: "step3",
            title: "u 3-4：union(3, 4)",
            detail: "把节 3 的根）接到节 4 下面。parent[3] = 4。现 3?4 在同一个连通分量，根是 4。这是另一棵树?",
          },
          {
            id: "step4",
            title: "u 2-4：union(2, 4)",
            detail: "把节 2 的根）接到节 4 下面。parent[2] = 4。现 0?1?2?3?4（四层！），3?4 两棵树合并，根是 4?",
          },
          {
            id: "step5",
            title: "f 0：find(0) with path compression",
            detail: "find(0)：沿途节 0?）压缩后，根是 4。路径压缩后，parent[0] = 4，parent[1] = 4，后续 find(0) find(1) 将直接到根，树高 4 缩短 1?",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "union-find-compress",
      title: "1. 并查集 union 与带路径压缩 find",
      problemSummary:
        "并查集（disjoint-set）支持两种操作：union(a,b) 合并两个元素所属的集合，find(x) 查找元素 x 所属的根。路径压缩？find 时顺便把沿途节点的父指针直接改成根，让后续操作更快？",
      visualizerType: "graph",
      mode: "node-link",
      directed: true,
      presets: [
        {
          label: "预设：u 0-1, u 1-2, u 3-4, u 2-4, f 0",
          value: "u0-1,u1-2,u3-4,u2-4,f0",
        },
      ],
      inputHint: {
        hint: "输入格式：预设关键字，如: u0-1,u1-2,u3-4,u2-4,f0",
        placeholder: "例如: u0-1,u1-2,u3-4,u2-4,f0",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "请输入预设关键字或逗号分隔的操作序列。" };
        }
        // 支持预设快捷
        const presetMap = {
          "u0-1": "union(0,1)",
          "u1-2": "union(1,2)",
          "u3-4": "union(3,4)",
          "u2-4": "union(2,4)",
          "f0": "find(0)",
        };
        const parts = s.split(/[,，\s]+/).filter(Boolean);
        let operations = [];
        for (const p of parts) {
          if (p in presetMap) {
            operations.push(presetMap[p]);
          } else {
            // 尝试解析 union/find 命令
            const m = p.match(/^(u|U|union)\((\d+)-(\d+)\)/i);
            if (m) {
              operations.push(`union(${m[2]},${m[3]})`);
            } else {
              const m2 = p.match(/^(f|F|find)\((\d+)\)/i);
              if (m2) {
                operations.push(`find(${m2[2]})`);
              } else {
                return {
                  ok: false,
                  error: `未识别的操作: "${p}"。支持的格式：u0-1, u1-2, find0 等。`,
                };
              }
            }
          }
        }
        if (operations.length === 0) {
          return { ok: false, error: "至少包含一个有效操作（u0-1, find0）" };
        }
        return { ok: true, data: { operations } };
      },
      code: {
        py: [
          "def find(parent, x):",
          "    if parent[x] != x:",
          "        parent[x] = find(parent, parent[x])  # path compression",
          "    return parent[x]",
          "",
          "def union(parent, a, b):",
          "    root_a = find(parent, a)",
          "    root_b = find(parent, b)",
          "    if root_a != root_b:",
          "        parent[root_a] = root_b",
        ].join("\n"),
        js: [
          "function find(parent, x) {",
          "  if (parent[x] !== x) {",
          "    parent[x] = find(parent, parent[x]);  // path compression",
          "  }",
          "  return parent[x];",
          "}",
          "",
          "function union(parent, a, b) {",
          "  const rootA = find(parent, a);",
          "  const rootB = find(parent, b);",
          "  if (rootA !== rootB) {",
          "    parent[rootA] = rootB;",
          "  }",
          "}",
        ].join("\n"),
      },
      generateSteps(inputData) {
        const { operations } = inputData;
        // 默认预设操作序列
        const defaultOps = [
          "union(0,1)",
          "union(1,2)",
          "union(3,4)",
          "union(2,4)",
          "find(0)",
        ];
        const ops = operations || defaultOps;

        // 初始 parent: each node is its own parent
        let parent = [...Array(6).keys()]; // [0,1,2,3,4,5]

        const steps = [];

        // Helper: find with path compression, return root and updated parent
        const findWithCompression = (px) => {
          if (parent[px] !== px) {
            parent[px] = findWithCompression(parent[px]);
          }
          return parent[px];
        };

        // Step 0: initial state
        steps.push({
          stepIndex: 0,
          title: "初始化：6个独立节",
          description: "parent[] = [0, 1, 2, 3, 4, 5]。每个节点是自己的根，形成6棵单节点树的森林。",
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "parent", value: "[0, 1, 2, 3, 4, 5]", changed: true },
          ],
          visual: {
            type: "graph",
            mode: "node-link",
            directed: true,
            nodes: [
              { id: "0", label: "0", x: 10, y: 10, state: "idle" },
              { id: "1", label: "1", x: 30, y: 10, state: "idle" },
              { id: "2", label: "2", x: 50, y: 10, state: "idle" },
              { id: "3", label: "3", x: 10, y: 30, state: "idle" },
              { id: "4", label: "4", x: 30, y: 30, state: "idle" },
              { id: "5", label: "5", x: 50, y: 30, state: "idle" },
            ],
            edges: [],
            sidePanel: [
              { title: "parent[]", items: ["parent[0]=0", "parent[1]=1", "parent[2]=2", "parent[3]=3", "parent[4]=4", "parent[5]=5"] },
            ],
            quizPrompt: {
              question: "初始状态下，find(0) 会返回什么？",
              options: ["0", "1", "取决于union是否已执行", "错误"],
              answerIndex: 0,
              explanation: "每个节点最初是自己的根，所以 find(0) 直接返回 0。没有进行过 union 操作时，每个节点都是独立的树？",
            },
          },
        });
        // Ensure quizPrompt is always present by adding a fallback if missing
        if (!steps[0].quizPrompt) {
          steps[0].quizPrompt = {
            question: "并查集中find(0)的初始结果",
            options: ["返回0", "返回1", "返回其他", "错误"],
            answerIndex: 0,
            explanation: "每个节点最初是自己的根，find(0)应直接返回0。",
          };
        }

        let stepOffset = 1;
        for (const op of ops) {
          if (steps.length >= MAX_STEPS) break;

          if (op.startsWith("union(")) {
            // parse union(a,b)
            const m = op.match(/union\((\d+),(\d+)\)/);
            if (!m) continue;
            const a = parseInt(m[1], 10);
            const b = parseInt(m[2], 10);
            const rootA = findWithCompression(a);
            const rootB = findWithCompression(b);
            if (rootA !== rootB) {
              parent[rootA] = rootB;
            }
            // Record the state after this union
            const edgeList = [];
            for (let i = 0; i < 6; i++) {
              if (parent[i] !== i) {
                edgeList.push({ from: String(i), to: String(parent[i]) });
              }
            }
            const hasPrompt = stepOffset === 1; // first union step has quizPrompt
            steps.push({
              stepIndex: stepOffset++,
              title: `u ${a}-${b}：union(${a},${b})`,
              description: `union(${a},${b})：根 ${rootA} -> ${rootB}。parent[${rootA}] = ${rootB}。`,
              codeLines: { py: [5, 6], js: [5, 6] },
              variables: [
                { name: "parent", value: `[${parent.join(",")}]`, changed: true },
              ],
              visual: {
                type: "graph",
                mode: "node-link",
                directed: true,
                nodes: [
                  { id: "0", label: "0", x: 10, y: 10, state: "idle" },
                  { id: "1", label: "1", x: 30, y: 10, state: "idle" },
                  { id: "2", label: "2", x: 50, y: 10, state: "idle" },
                  { id: "3", label: "3", x: 10, y: 30, state: "idle" },
                  { id: "4", label: "4", x: 30, y: 30, state: "idle" },
                  { id: "5", label: "5", x: 50, y: 30, state: "idle" },
                ],
                edges: edgeList,
                sidePanel: [
                  { title: "parent[]", items: parent.map((p, idx) => `parent[${idx}]=${p}`) },
                ],
              },
            });
          } else if (op.startsWith("find(")) {
            // parse find(x)
            const m = op.match(/find\((\d+)\)/);
            if (!m) continue;
            const x = parseInt(m[1], 10);
            const root = findWithCompression(x);
            // Record edges after path compression
            const edgeList = [];
            for (let i = 0; i < 6; i++) {
              if (parent[i] !== i) {
                edgeList.push({ from: String(i), to: String(parent[i]) });
              }
            }
            steps.push({
              stepIndex: stepOffset++,
              title: `f ${x}：find(${x}) with path compression`,
              description: `find(${x})：沿途节点压缩后直接指向 ${root}。parent[${x}] = ${root}${parent[x] !== root ? ", 其它节点也已重定向" : ""}`,

              codeLines: { py: [3], js: [3] },
              variables: [
                { name: "parent", value: `[${parent.join(",")}]`, changed: true },
              ],
              visual: {
                type: "graph",
                mode: "node-link",
                directed: true,
                nodes: [
                  { id: "0", label: "0", x: 10, y: 10, state: "idle" },
                  { id: "1", label: "1", x: 30, y: 10, state: "idle" },
                  { id: "2", label: "2", x: 50, y: 10, state: "idle" },
                  { id: "3", label: "3", x: 10, y: 30, state: "idle" },
                  { id: "4", label: "4", x: 30, y: 30, state: "idle" },
                  { id: "5", label: "5", x: 50, y: 30, state: "idle" },
                ],
                edges: edgeList,
                sidePanel: [
                  { title: "parent[]", items: parent.map((p, idx) => `parent[${idx}]=${p}`) },
                ],
                quizPrompt: {
                  question: "路径压缩后，find(0) 直接返回 4，这说明了什么？",
                  options: ["0 现在是根", "0 的父指针直接指向 4", "树高变长", "parent[4] 被改"],
                  answerIndex: 1,
                  explanation: "路径压缩的作用是把沿途节点的 parent 指针直接改成根。find(0) 返回 4 说明 0->1->2->4 的链条已被压缩，0 和 1 现在都直接指向根 4，后续 find(0) 将近 O(1)。",
                },
              },
            });
          }
        }

        // Final summary step
        steps.push({
          stepIndex: steps.length,
          title: "完成：路径压缩后的森",
          description: `所有操作结束。parent[] = [${parent.join(",")}]。路径压缩使得后续 find 操作几乎 O(1)。`,
          codeLines: { py: [5], js: [5] },
          variables: [
            { name: "最上层parent", value: `[${parent.join(",")}]`, changed: true },
          ],
          visual: {
            type: "graph",
            mode: "node-link",
            directed: true,
            nodes: [
              { id: "0", label: "0", x: 10, y: 10, state: "done" },
              { id: "1", label: "1", x: 30, y: 10, state: "done" },
              { id: "2", label: "2", x: 50, y: 10, state: "done" },
              { id: "3", label: "3", x: 10, y: 30, state: "done" },
              { id: "4", label: "4", x: 30, y: 30, state: "done" },
              { id: "5", label: "5", x: 50, y: 30, state: "idle" },
            ],
            edges: [{ from: "0", to: "4" }, { from: "1", to: "4" }, { from: "2", to: "4" }, { from: "3", to: "4" }],
            sidePanel: [
              { title: "parent[]" },
            ],
          },
        });

        return steps;
      },
    },
    {
      id: "trie-insert-search",
      title: "2. Trie 前缀树插入与搜索",
      problemSummary:
        "Trie（前缀树）是一个多叉树，每个节点对应一个字母。从根出发按字母序遍历，即可构成单词。插入单词是逐字创建节点；搜索单词需走到词尾并检查 isEnd；前缀搜索 startsWith 只要能走到对应节点即可，无需 isEnd？",
      visualizerType: "tree",
      side: "child",
      presets: [
        {
          label: "预设：insert apple, insert app, search app, startsWith ap",
          value: "insert apple,insert app,search app,startsWith ap",
        },
      ],
      inputHint: {
        hint: "输入格式：预设关键字，如: insert apple,insert app,search app,startsWith ap",
        placeholder: "例如: insert apple,insert app,search app,startsWith ap",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "请输入预设关键字 Trie 操作序列。" };
        }
        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter(Boolean);
        const operations = [];
        for (const p of parts) {
          const m = /^(insert|search|startsWith)\s+(\S+)$/i.exec(p);
          if (m) {
            operations.push({ type: m[1].toLowerCase() === "startswith" ? "startsWith" : m[1].toLowerCase(), word: m[2] });
          } else {
            return { ok: false, error: `无法识别操作 "${p}"，支持格式：insert apple / search app / startsWith ap` };
          }
        }
        if (operations.length === 0) {
          return { ok: false, error: "至少包含一个操作（insert apple, search app）" };
        }
        return { ok: true, data: { operations } };
      },
      code: {
        py: [
          "class TrieNode:",
          "    def __init__(self):",
          "        self.children = {}",
          "        self.isEnd = False",
          "",
          "class Trie:",
          "    def __init__(self):",
          "        self.root = TrieNode()",
          "",
          "    def insert(self, word: str) -> None:",
          "        node = self.root",
          "        for ch in word:",
          "            if ch not in node.children:",
          "                node.children[ch] = TrieNode()",
          "            node = node.children[ch]",
          "        node.isEnd = True",
          "",
          "    def search(self, word: str) -> bool:",
          "        node = self.root",
          "        for ch in word:",
          "            if ch not in node.children:",
          "                return False",
          "            node = node.children[ch]",
          "        return node.isEnd",
          "",
          "    def startsWith(self, prefix: str) -> bool:",
          "        node = self.root",
          "        for ch in prefix:",
          "            if ch not in node.children:",
          "                return False",
          "            node = node.children[ch]",
          "        return True",
        ].join("\n"),
        js: [
          "class TrieNode {",
          "  constructor() {",
          "    this.children = {};",
          "    this.isEnd = false;",
          "  }",
          "}",
          "",
          "class Trie {",
          "  constructor() {",
          "    this.root = new TrieNode();",
          "  }",
          "",
          "  insert(word) {",
          "    let node = this.root;",
          "    for (const ch of word) {",
          "      if (!node.children[ch]) {",
          "        node.children[ch] = new TrieNode();",
          "      }",
          "      node = node.children[ch];",
          "    }",
          "    node.isEnd = true;",
          "  }",
          "",
          "  search(word) {",
          "    let node = this.root;",
          "    for (const ch of word) {",
          "      if (!node.children[ch]) {",
          "        return false;",
          "      }",
          "      node = node.children[ch];",
          "    }",
          "    return node.isEnd;",
          "  }",
          "",
          "  startsWith(prefix) {",
          "    let node = this.root;",
          "    for (const ch of prefix) {",
          "      if (!node.children[ch]) {",
          "        return false;",
          "      }",
          "      node = node.children[ch];",
          "    }",
          "    return true;",
          "  }",
          "}",
        ].join("\n"),
      },
      generateSteps(inputData) {
        const { operations } = inputData;
        // 默认预设操作序列
        const defaultOps = [
          { type: "insert", word: "apple" },
          { type: "insert", word: "app" },
          { type: "search", word: "app" },
          { type: "startsWith", word: "ap" },
        ];
        const ops = operations || defaultOps;

        // Build trie structure step by step
        const nodes = [{ id: "root", label: "#", parentId: null, side: "child" }];
        const nodeMap = new Map([["root", "#"]]);
        let nodeIdCounter = 1;
        let root = { children: {}, isEnd: false };
        const dictionary = [];

        const steps = [];

        const addNode = (parentId, label) => {
          const id = String(nodeIdCounter++);
          nodes.push({ id, label, parentId, side: "child" });
          nodeMap.set(id, label);
          return id;
        };

        // Helper to build visible nodes
        const buildVisibleNodes = (node, pId) => {
          const n = { id: node.id || String(node), label: node.label || String(node).charAt(0), parentId: pId, side: "child", state: "idle" };
          if (node.isEnd) n.badge = "isEnd";
          // Add children recursively
          for (const [ch, child] of Object.entries(node.children)) {
            buildVisibleNodes(child, n.id);
          }
          return n;
        };

        // Step 0: empty trie
        steps.push({
          stepIndex: 0,
          title: "初始化：Trie",
          description: "Trie 只有根节点 #，还没有任何单词被插入。",
          codeLines: { py: [1, 2], js: [1, 2] },
          variables: [
            { name: "root", value: "{}", changed: true },
          ],
          visual: {
            type: "tree",
            side: "child",
            nodes: [{ id: "root", label: "#", parentId: null, side: "child" }],
            sidePanel: [
              { title: "词库", items: ["（空）" ] },
              { title: "当前查询", items: ["?"] },
            ],
            quizPrompt: {
              question: "当前 Trie search('apple') 会返回什么？",
              options: ["True", "False", "报错", "取决于词库"],
              answerIndex: 1,
              explanation: "Trie 只有根节点，没有任何单词被插入，所以 'apple' 的路径不存在，search 必须返回 False（需要检查 isEnd）？",
            },
          },
        });

        let stepOffset = 1;
        let allNodes = [];
        for (const op of ops) {
          if (steps.length >= MAX_STEPS) break;

          if (op.type === "insert") {
            const word = op.word;
            dictionary.push(word);

            // Insert each character
            let current = root;
            for (let i = 0; i < word.length; i += 1) {
              const ch = word[i];
              if (!current.children[ch]) {
                const newNodeId = addNode(current.label, ch);
                current.children[ch] = { id: newNodeId, children: {}, isEnd: false };
              }
              current = current.children[ch];
            }
            current.isEnd = true;

            // Build visible nodes after insertion
            const allNodes = [];
            const traverse = (node, pId) => {
              const n = { id: node.id || String(node), label: node.label || String(node).charAt(0), parentId: pId, side: "child", state: "idle" };
              if (node.isEnd) n.badge = "isEnd";
              // Add children recursively
              for (const [ch, child] of Object.entries(node.children)) {
                traverse(child, n.id);
              }
              allNodes.push(n);
            };
            traverse(root, null);

            steps.push({
              stepIndex: stepOffset++,
              title: `insert "${word}"`,
              description: `把单词 "${word}" 插入 Trie。每个字母创建一条边，词尾节点标 <badge>isEnd</badge>。当前词库 [${dictionary.join(", ")}]。`,
              codeLines: { py: [9, 10], js: [9, 10] },
              variables: [
                { name: "当前单词", value: `"${word}"`, changed: true },
                { name: "词库", value: `[${dictionary.map(w => `"${w}"`).join(", ")}]`, changed: true },
              ],
              visual: {
                type: "tree",
                nodes: allNodes,
                sidePanel: [
                  { title: "词库", items: [...dictionary] },
                  { title: "当前查询", items: ["无"] },
                ],
              },
            });
            // Add quizPrompt for the second step (insert 'apple' then search 'app')
            if (stepOffset === 3) {
              steps[steps.length - 1].quizPrompt = {
                question: "插入 'apple' 后，search('app') 会怎样？",
                options: ["返回 True", "返回 False", "报错", "需要检查 isEnd"],
                answerIndex: 3,
                explanation: "这取决于 search 是否检查 isEnd。如果只检查路径存在则 True，但正确 search 必须在词尾检查 isEnd，此时 'app' 不是完整单词的结尾，应该返回 False（除非检查 startsWith）。",
              };
            }
          } else if (op.type === "search") {
            const word = op.word;
            // Search: walk from root, if all chars exist and final node has isEnd ?true
            let node = root;
            let found = true;
            for (const ch of word) {
              if (!node.children[ch]) {
                found = false;
                break;
              }
              node = node.children[ch];
            }
            const searchResult = found && node.isEnd;

            steps.push({
              stepIndex: stepOffset++,
              title: `search "${word}"`,
              description: `查询单词 "${word}"。${found ? "路径存在" : "路径不完整"}，${node.isEnd ? "是单词结尾" : "非单词结尾"}，结果 ${searchResult ? "已找到 (True)" : "未找到 (False)"}`,

              codeLines: { py: [13, 14], js: [13, 14] },
              variables: [
                { name: "查询单词", value: `"${word}"`, changed: true },
                { name: "结果", value: String(searchResult), changed: true },
              ],
              visual: {
                type: "tree",
                nodes: allNodes,
                sidePanel: [
                  { title: "词库", items: [...dictionary] },
                  { title: "当前查询", items: [`${word} -> ${searchResult}`] },
                ],
                quizPrompt: {
                  question: "search('app') 在只插入了 'apple' 的 Trie 中会返回 True 吗？",
                  options: ["会返回 True（app 是 apple 的前缀）", "会返回 False（需检查 isEnd）", "取决于实现", "报错"],
                  answerIndex: 1,
                  explanation: "search 必须在词尾节点检查 isEnd == True。即使路径 'app' 存在（因为 'apple' 插入了），但 'app' 这个单词未被标记为结束，所以 search('app') 应该返回 False。这正是 search 和 startsWith 的区别：startsWith 只需确认前缀路径存在即可。",
                },
              },
            });
          } else if (op.type === "startsWith") {
            const prefix = op.word;
            let node = root;
            let exists = true;
            for (const ch of prefix) {
              if (!node.children[ch]) {
                exists = false;
                break;
              }
              node = node.children[ch];
            }
            const prefixResult = exists;

            steps.push({
              stepIndex: stepOffset++,
              title: `startsWith "${prefix}"`,
              description: `前缀搜索 "${prefix}"?{exists ? "能走到对应节点" : "前缀不存在"}?{prefixResult ? "匹配" : "无匹配"}`,

              codeLines: { py: [17, 18], js: [17, 18] },
              variables: [
                { name: "前缀", value: `"${prefix}"`, changed: true },
                { name: "结果", value: String(prefixResult), changed: true },
              ],
              visual: {
                type: "tree",
                side: "child",
                nodes: allNodes,
                sidePanel: [
                  { title: "词库", items: [...dictionary] },
                  { title: "当前查询", items: [`${prefix} -> ${prefixResult}`] },
                ],
                quizPrompt: {
                  question: "startsWith('ap') 在只插入 'apple' 的 Trie 中会返回 True 吗？",
                  options: ["会返回 True（ap 是 apple 的前缀）", "会返回 False（需要先插入 'ap'）", "取决于 isEnd", "报错"],
                  answerIndex: 0,
                  explanation: "startsWith 只需要确认前缀路径是否存在。既然 'apple' 已插入，路径 'ap'（a→p）肯定存在于 Trie 中，所以 startsWith('ap') 应该返回 True。这和 search 的不同之处在于是否检查 isEnd。",
                },
              },
            });
          }
        }

        // Final summary
        steps.push({
          stepIndex: steps.length,
          title: "完成：Trie 状态概",
          description: `词库包含: [${dictionary.join(", ")}]。前缀搜索与单词搜索已展示差异。`,
          codeLines: { py: [18], js: [18] },
          variables: [
            { name: "最终词", value: `[${dictionary.map(w => `"${w}"`).join(", ")}]`, changed: true },
          ],
          visual: {
            type: "tree",
            side: "child",
            nodes: allNodes,
            sidePanel: [
              { title: "词库", items: [...dictionary] },
              { title: "当前查询", items: ["完成"] },
            ],
          },
        });

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：并查集路径压缩只压缩经过的路径",
      badHtml: "find 时只返回根，不修改 parent array，后 find 仍需完整走访",
      badCode: "def find(parent, x):\n    while parent[x] != x:\n        x = parent[x]\n    return x",
      goodHtml: "find 时顺便把沿途节点的 parent 直接改成根，这就是路径压缩。每 find 都更进一步？",
      goodCode: "def find(parent, x):\n    if parent[x] != x:\n        parent[x] = find(parent, parent[x])\n    return parent[x]",
      question: "面试追问：如果不按秩合并只用路径压缩，摊还复杂度仍然 O(alpha(n)) 吗？",
      answer: "是的！单纯的路径压缩摊还也接近 O(alpha(n))，但加上按秩合并会更保险？",
    },
    {
      title: "踩坑 2：Trie search 和 startsWith 的区别",
      badHtml: "search('app') 只要能走 'app' 节点就返回 True，甚至不检查 isEnd",
      badCode: "def search(word):\n    node = root\n    for ch in word:\n        if ch not in node.children: return False\n        node = node.children[ch]\n        return True",
      goodHtml: "search 必须在词尾节点检查 isEnd == True，否 'apple' 也会匹配 'app'？",
      goodCode: "def search(word):\n    node = root\n    for ch in word:\n        if ch not in node.children: return False\n        node = node.children[ch]\n    return node.isEnd",
      question: "面试追问：如果不检查 isEnd，用 startsWith('app') 搜索 'apple' 会怎样？",
      answer: "会返回 True，因为前缀 'app' 存在。search 需要精确匹配整个单词，必须检查 isEnd？",
    },
  ],

  cheatsheet: [
    { name: "并查集 (Union-Find)", time: "near O(alpha(n))", space: "O(n)", note: "按秩合并 + 路径压缩", signals: ["连通性查询", "环检", "冗余连接"] },
    { name: "Trie (前缀树)", time: "O(L)", space: "O(N*Sigma)", note: "L=单词长度，字母集大小", signals: ["前缀查找", "单词搜索", "自动补全"] },
  ],

  quiz: [
    {
      question: "并查集中路径压缩的核心思想是什么？",
      options: [
        "每次 find 后把所有节点都删除",
        "沿途节点的父指针直接改成根",
        "每次 union 都重新建树",
        "只记录根节点的深",
      ],
      answerIndex: 1,
      explanation: "路径压缩？find 操作时顺便把沿途的每个节点 parent 指针直接指向根，这样后续 find 就会更快，摊满效果极好？",
    },
    {
      question: "Trie search 和 startsWith 的关键区别是什么？",
      options: [
        "search 需要检查 isEnd，startsWith 不需要",
        "startsWith 需要检查 isEnd，search 不需要",
        "search 只能查单词，startsWith 只能查前缀",
        "两者完全相同",
      ],
      answerIndex: 0,
      explanation: "search 需要在词尾节点判断 isEnd == True，以确认是一个完整的单词；startsWith 只需要确认前缀路径是否存在，无需 isEnd？",
    },
    {
      question: "并查集中 '按秩合并' 的作用是什么？",
      options: [
        "减少树的高度",
        "删除叶子节点",
        "加速 sort 操作",
        "防止环形",
      ],
      answerIndex: 0,
      explanation: "按秩合并是把较矮的树根接到较高的树根下面，这能保持树的整体矮壮，配合路径压缩能达到近常数级的摊还效率？",
    },
    {
      question: "Trie 中插入单词 'apple' 后，search('app') 会怎样？",
      options: [
        "返回 True（因 'app' 是 'apple' 的前缀",
        "返回 False（因 'app' 没被完整插入",
        "报错",
        "取决于是否检查 isEnd",
      ],
      answerIndex: 3,
      explanation: "取决于实现：如果只检查路径是否存在，则返回 True 'app' 是 'apple' 的前缀；如果必须检查 isEnd，则返回 False 'app' 这个单词未被标记为结束）。这就是 search 和 startsWith 的区别？",
    },
  ],
};

export default TOPIC_DATA;