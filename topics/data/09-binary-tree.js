const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "09-binary-tree",
  order: 9,
  title: "Binary Tree and BST",
  level: "核心",
  estimatedTime: "60 min",
  lessons: [],
  pitfalls: [],
  cheatsheet: [],
  quiz: [
    {
      question: "In preorder traversal, when is node value output?",
      options: ["When returning", "On first visit", "On last visit", "Never"],
      answerIndex: 1,
      explanation: "Preorder traversal definition is root ??left ??right, i.e., node value is output on first visit, then recursively traverse left subtree and right subtree.",
    },
    {
      question: "Inorder traversal of BST produces what sequence?",
      options: ["Completely random", "Descending", "Ascending", "Uncertain"],
      answerIndex: 2,
      explanation: "BST property guarantees inorder traversal outputs all node values in ascending order, this is the most common BST application.",
    },
    {
      question: "Postorder traversal processing order?",
      options: ["Root ??Left ??Right", "Left ??Root ??Right", "Left ??Right ??Root", "Right ??Left ??Root"],
      answerIndex: 2,
      explanation: "Postorder traversal follows left ??right ??root order, commonly used for deleting tree nodes (delete children first, then parent) or compute subtree information.",
    },
    {
      question: "In BST, search for a value that does not exist, finally stop at?",
      options: ["Root node", "Node with target value", "A null node (empty position)", "Right side of leaf node"],
      answerIndex: 2,
      explanation: "BST search each time decides go left or right based on comparison result, finally stops at position where target value should be, i.e., a null node/empty position. If inserting this value, can directly create new node at this position.",
    },
  ],

  lessons: [
    {
      id: "preorder-dfs",
      title: "1. Preorder Traversal Recursion & Call Stack",
      problemSummary: "Given a binary tree's preorder inorder traversal results, or perform preorder traversal on given binary tree and output node values. This section demonstrates recursive implementation of preorder traversal, focusing on call stack changes and visit moment of each node.",
      visualizerType: "tree",
      presets: [
        { label: "Level-order Input [1,2,3,4,5,null,6]", value: "1,2,3,4,5,null,6" }
      ],
      inputHint: {
        hint: "Input level-order traversal sequence, comma-separated, null represents null node, e.g.: 1,2,3,4,5,null,6",
        placeholder: "Example: 1,2,3,4,5,null,6"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input level-order traversal sequence (e.g.: 1,2,3,null,5)." };
        }
        const parts = s.split(/[,,\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) {
          return { ok: false, error: "Illegal input: please input 1 to 20 values, each value is integer or null (comma-separated)." };
        }
        const nums = [];
        for (const p of parts) {
          if (p.toLowerCase() === "null") {
            nums.push(null);
          } else {
            const v = Number(p);
            if (Number.isNaN(v) || !Number.isInteger(v)) {
              return { ok: false, error: "Illegal value: " + p + ", please use integer or null." };
            }
            nums.push(v);
          }
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def preorder_traversal(root):",
          "    result = []",
          "    def dfs(node):",
          "        if node is None:",
          "            return",
          "        result.append(node.val)",
          "        dfs(node.left)",
          "        dfs(node.right)",
          "    dfs(root)",
          "    return result"
        ].join("\n"),
        js: [
          "function preorderTraversal(root) {",
          "  const result = [];",
          "  function dfs(node) {",
          "    if (node === null) {",
          "      return",
          "    }",
          "    result.push(node.val)",
          "    dfs(node.left)",
          "    dfs(node.right)",
          "  }",
          "  dfs(root);",
          "  return result;",
          "}"
        ].join("\n")
      },
      generateSteps(inputNums) {
        const vals = inputNums.slice();
        const n = vals.length;
        const nodeMap = new Map();
        for (let i = 0; i < n; i++) {
          const id = String(i);
          nodeMap.set(id, { id: id, label: vals[i] !== null ? String(vals[i]) : "null", leftId: null, rightId: null, side: null, state: "idle", badge: "" });
        }
        for (let i = 0; i < n; i++) {
          const leftIdx = 2 * i + 1;
          const rightIdx = 2 * i + 2;
          if (leftIdx < n) {
            nodeMap.get(String(i)).left = String(leftIdx);
            nodeMap.get(String(leftIdx)).parentId = String(i);
            nodeMap.get(String(leftIdx)).side = "left";
          }
          if (rightIdx < n) {
            nodeMap.get(String(i)).right = String(rightIdx);
            nodeMap.get(String(rightIdx)).parentId = String(i);
            nodeMap.get(String(rightIdx)).side = "right";
          }
        }
        let rootId = null;
        for (const [id, node] of nodeMap) {
          if (!node.parentId) {
            rootId = id;
            break;
          }
        }
        if (rootId === null) return [];
        const steps = [];
        let callStack = [];
        let outputSeq = [];
        let visitedCount = new Map();
        function dfs(nodeId, depth) {
          if (nodeId === null) return;
          const node = nodeMap.get(nodeId);
          if (!node) return;
          visitedCount.set(nodeId, (visitedCount.get(nodeId) || 0) + 1);
          const visitNum = visitedCount.get(nodeId);
          const stepObj = {
            stepIndex: steps.length,
            title: "Recursively enter node " + node.label + " (visit count " + visitNum + ")",
            description: "Preorder traversal: first visit node " + node.label + ", immediately add its value " + node.label + " to output sequence, current call stack depth " + depth + ".",
            codeLines: { py: [2, 5, 6], js: [2, 5, 6] },
            variables: [
              { name: "Output Sequence", value: "[" + outputSeq.join(",") + "]" },
              { name: "Visit Count", value: String(visitNum), changed: true }
            ],
            visual: {
              type: "tree",
              nodes: [],
              sidePanel: [
                { title: "Call Stack", items: callStack.map((s) => s.action + " " + s.nodeId + ":" + s.depth) },
                { title: "Output Sequence", items: ["[" + outputSeq.join(",") + "]"] }
              ]
            },
            quizPrompt: {
              question: "In preorder traversal, when is node value output?",
              options: ["When returning", "On first visit", "On last visit", "Never"],
              answerIndex: 1,
              explanation: "Preorder traversal definition is root ??left ??right, i.e., node value is output on first visit, then recursively traverse left subtree and right subtree."
            }
          };
          steps.push(stepObj);
          if (visitNum === 1) { outputSeq.push(node.label); }
          dfs(node.leftId, depth + 1);
          visitedCount.set(nodeId, (visitedCount.get(nodeId) || 0) + 1);
          dfs(node.rightId, depth + 1);
          visitedCount.set(nodeId, (visitedCount.get(nodeId) || 0) + 1);
        }
        dfs(rootId, 0);
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          if (!step.visual) step.visual = {};
          const snapshotNodes = [];
          for (const [key, node] of nodeMap) {
            snapshotNodes.push({ id: key, label: node.label, parentId: node.parentId || null, side: node.side || "child", state: node.state || "idle", badge: node.badge !== undefined ? String(node.badge) : undefined });
          }
          step.visual.nodes = snapshotNodes;
          if (!step.visual.sidePanel) {
            step.visual.sidePanel = [
              { title: "Call Stack", items: [] },
              { title: "Output Sequence", items: [] }
            ];
          }
        }
        return steps;
      }
    },
    {
      id: "level-order-bfs",
      title: "2. Level-order Traversal BFS",
      problemSummary: "Given a binary tree, traverse all node values by level, return two-dimensional array arranged by level. E.g., for the following binary tree: 3 / \\ 9 20 / 15 7 Level-order traversal result: [[3], [9, 20], [15, 7]].",
      visualizerType: "tree",
      presets: [
        { label: "Input [3,9,20,null,null,15,7]", value: "3,9,20,null,null,15,7" }
      ],
      inputHint: {
        hint: "Input level-order traversal sequence, comma-separated, null represents null node, e.g.: 3,9,20,null,null,15,7",
        placeholder: "Example: 3,9,20,null,null,15,7"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input level-order traversal sequence (e.g.: 3,9,20,null,null,15,7)." };
        }
        const parts = s.split(/[,,\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) {
          return { ok: false, error: "Illegal input: please input 1 to 20 values, each value is integer or null (comma-separated)." };
        }
        const nums = [];
        for (const p of parts) {
          if (p.toLowerCase() === "null") {
            nums.push(null);
          } else {
            const v = Number(p);
            if (Number.isNaN(v) || !Number.isInteger(v)) {
              return { ok: false, error: "Illegal value: " + p + ", please use integer or null." };
            }
            nums.push(v);
          }
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def level_order_traversal(root):",
          "    if root is None:",
          "        return []",
          "    queue = [root]",
          "    result = []",
          "    while queue:",
          "        level_size = len(queue)",
          "        level_nodes = []",
          "        for _ in range(level_size):",
          "            node = queue.pop(0)",
          "            level_nodes.append(node.val)",
          "            if node.left:",
          "                queue.append(node.left)",
          "            if node.right:",
          "                queue.append(node.right)",
          "        result.append(level_nodes)",
          "    return result"
        ].join("\n"),
        js: [
          "function levelOrder(root) {",
          "  if (!root) return [];",
          "  const queue = [root];",
          "  const result = [];",
          "  while (queue.length > 0) {",
          "    const levelSize = queue.length",
          "    const levelNodes = []",
          "    for (let i = 0; i < levelSize; i += 1) {",
          "      const node = queue.shift()",
          "      levelNodes.push(node.val)",
          "      if (node.left) queue.push(node.left)",
          "      if (node.right) queue.push(node.right)",
          "    }",
          "    result.push(levelNodes)",
          "  }",
          "  return result;",
          "}"
        ].join("\n")
      },
      generateSteps(inputNums) {
        const vals = inputNums.slice();
        const n = vals.length;
        const nodeMap = new Map();
        for (let i = 0; i < n; i++) {
          const id = String(i);
          nodeMap.set(id, { id: id, label: vals[i] !== null ? String(vals[i]) : "null", leftId: null, rightId: null, side: null, state: "idle", badge: "" });
        }
        for (let i = 0; i < n; i++) {
          const leftIdx = 2 * i + 1;
          const rightIdx = 2 * i + 2;
          if (leftIdx < n) {
            nodeMap.get(String(i)).left = String(leftIdx);
            nodeMap.get(String(leftIdx)).parentId = String(i);
            nodeMap.get(String(leftIdx)).side = "left";
          }
          if (rightIdx < n) {
            nodeMap.get(String(i)).right = String(rightIdx);
            nodeMap.get(String(rightIdx)).parentId = String(i);
            nodeMap.get(String(rightIdx)).side = "right";
          }
        }
        let rootId = null;
        for (const [id, node] of nodeMap) {
          if (!node.parentId) {
            rootId = id;
            break;
          }
        }
        if (rootId === null) return [];
        const steps = [];
        const queue = [rootId];
        const visited = new Set();
        visited.add(rootId);
        let level = 0;
        while (queue.length > 0 && steps.length < MAX_STEPS) {
          const levelSize = queue.length;
          const levelNodes = [];
          const stepObj = {
            stepIndex: steps.length,
            title: "Level " + (level + 1) + " starts, " + levelSize + " nodes in queue",
            description: "This level will process " + levelSize + " nodes: " + queue.slice(0, levelSize).map((id) => nodeMap.get(id).label).join(",") + ".",
            codeLines: { py: [1, 5, 6], js: [1, 5, 6] },
            variables: [
              { name: "Current Queue", value: "[" + queue.map((id) => nodeMap.get(id).label).join(",") + "]" },
              { name: "Level", value: String(level), changed: true }
            ],
            visual: {
              type: "tree",
              nodes: [],
              sidePanel: [
                { title: "BFS Queue", items: "[" + queue.map((id) => nodeMap.get(id).label).join(",") + "]" },
                { title: "Current Level Result", items: [[]] }
              ]
            },
            quizPrompt: {
              question: "Next step: process front node or go to next level?",
              options: ["Process front node", "Go to next level", "End traversal"],
              answerIndex: 0,
              explanation: "Level-order traversal processes all nodes of current level first, then goes to next level. Front node's value will be added to current level result."
            }
          };
          steps.push(stepObj);
          for (let i = 0; i < levelSize; i += 1) {
            const nodeId = queue.shift();
            const node = nodeMap.get(nodeId);
            if (!node) continue;
            levelNodes.push(node.label);
            const childrenThisStep = [];
            if (node.leftId && !visited.has(node.leftId)) {
              visited.add(node.leftId);
              queue.push(node.leftId);
              childrenThisStep.push({ id: node.leftId, side: "left", label: nodeMap.get(node.leftId).label });
            }
            if (node.rightId && !visited.has(node.rightId)) {
              visited.add(node.rightId);
              queue.push(node.rightId);
              childrenThisStep.push({ id: node.rightId, side: "right", label: nodeMap.get(node.rightId).label });
            }
            steps.push({
              stepIndex: steps.length,
              title: "Process node " + node.label + ", pop front",
              description: "Pop node " + node.label + " (index " + nodeId + "), add its value to current level result, and add its unvisited children " + (childrenThisStep.length > 0 ? "to queue" : "none") + ".",
              codeLines: { py: [7, 8], js: [7, 8] },
              variables: [
                { name: "Current Queue", value: "[" + queue.map((id) => nodeMap.get(id).label).join(",") + "]" },
                { name: "Current Level Node", value: String(node.label), changed: true }
              ],
              visual: {
                type: "tree",
                nodes: [],
                sidePanel: [
                  { title: "BFS Queue", items: "[" + queue.map((id) => nodeMap.get(id).label).join(",") + "]" },
                  { title: "Current Level Result", items: [String(node.label)] }
                ]
              }
            });
          }
          steps.push({
            stepIndex: steps.length,
            title: "Level " + (level + 1) + " complete, result [" + levelNodes.join(",") + "]",
            description: "All " + levelSize + " nodes of current level processed, output result [" + levelNodes.join(",") + "], go to next level to continue traversal.",
            codeLines: { py: [9], js: [9] },
            variables: [
              { name: "Current Level Result", value: "[" + levelNodes.join(",") + "]" },
              { name: "Level", value: String(level), changed: true }
            ],
            visual: {
              type: "tree",
              nodes: [],
              sidePanel: [
                { title: "BFS Queue", items: "[" + queue.map((id) => nodeMap.get(id).label).join(",") + "]" },
                { title: "Current Level Result", items: ["[" + levelNodes.join(",") + "]"] }
              ]
            }
          });
          level += 1;
        }
        return steps;
      }
    },
    {
      id: "bst-search-insert",
      title: "3. BST Search and Insert",
      problemSummary: "In BST, search for target value, or insert a new value. Core property of BST: all node values in left subtree are less than root, all node values in right subtree are greater than root. This section demonstrates comparison size judgment during search process, and inserting new node to appropriate position.",
      visualizerType: "tree",
      presets: [
        { label: "Existing Tree [8,3,10,1,6,14 | 7]", value: "8,3,10,1,6,14 | 7" }
      ],
      inputHint: {
        hint: "Input existing BST's level-order traversal sequence (comma-separated), vertical bar then new value to insert, e.g.: 8,3,10,1,6,14 | 7",
        placeholder: "Example: 8,3,10,1,6,14 | 7"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input level-order traversal sequence (e.g.: 8,3,10,1,6,14 | 7)." };
        }
        const re = /^(\d+(?:[,]\d+)*)\s*\|\s*(\d+)$/;
        const m = s.match(re);
        if (!m) {
          return { ok: false, error: "Illegal input format: please use 'num1,num2,...,numN | newValue' format, e.g.: 8,3,10,1,6,14 | 7.' " };
        }
        const treeStr = m[1];
        const insertVal = Number(m[2]);
        const treeParts = treeStr.split(/[+,]+/).map((s) => Number(s));
        for (const v of treeParts) {
          if (Number.isNaN(v) || !Number.isInteger(v) || v < 0 || v > 999) {
            return { ok: false, error: "Illegal tree node value: " + v + ", please use integer between 0 and 999." };
          }
        }
        if (Number.isNaN(insertVal) || !Number.isInteger(insertVal) || insertVal < 0 || insertVal > 999) {
          return { ok: false, error: "Illegal insert value: " + insertVal + ", please use integer between 0 and 999." };
        }
        return { ok: true, data: { treeVals: treeParts, insertVal } };
      },
      code: {
        py: [
          "def bst_search_insert(root, target):",
          "    node = root",
          "    while node is not None:",
          "        if target < node.val:",
          "            if node.left is None:",
          "                return False, node",
          "            node = node.left",
          "        elif target > node.val:",
          "            if node.right is None:",
          "                return False, node",
          "            node = node.right",
          "        else:",
          "            return True, node",
          "    return False, node",
          "",
          "def bst_insert(root, val):",
          "    exists, parent = bst_search_insert(root, val)",
          "    if exists:",
          "        return root, parent.val",
          "    if val < parent.val:",
          "        parent.left = TreeNode(val)",
          "    else:",
          "        parent.right = TreeNode(val)",
          "    return root, val"
        ].join("\n"),
        js: [
          "function TreeNode(val) {",
          "  this.val = val",
          "  this.left = null",
          "  this.right = null",
          "}",
          "",
          "function bstSearchInsert(root, target) {",
          "  let node = root",
          "  while (node !== null) {",
          "    if (target < node.val) {",
          "      if (node.left === null) {",
          "        return { found: false, parent: node, direction: 'left' }",
          "      }",
          "      node = node.left",
          "    } else if (target > node.val) {",
          "      if (node.right === null) {",
          "        return { found: false, parent: node, direction: 'right' }",
          "      }",
          "      node = node.right",
          "    } else {",
          "      return { found: true, node }",
          "    }",
          "  }",
          "  return { found: false, parent: null, direction: null }",
          "",
          "function bstInsert(root, val) {",
          "  const result = bstSearchInsert(root, val)",
          "  if (result.found) return root",
          "  const newNode = new TreeNode(val)",
          "  if (result.direction === 'left') {",
          "    result.parent.left = newNode",
          "  } else {",
          "    result.parent.right = newNode",
          "  }",
          "  return root",
          "}"
        ].join("\n")
      },
      generateSteps(inputData) {
        const treeVals = inputData.treeVals;
        const insertVal = inputData.insertVal;
        const n = treeVals.length;
        const nodeMap = new Map();
        for (let i = 0; i < n; i++) {
          const id = String(i);
          nodeMap.set(id, { id: id, label: treeVals[i] !== null ? String(treeVals[i]) : "null", left: null, right: null, side: null, state: "idle", badge: String(i) });
        }
        for (let i = 0; i < n; i++) {
          const leftIdx = 2 * i + 1;
          const rightIdx = 2 * i + 2;
          if (leftIdx < n) {
            nodeMap.get(String(i)).left = String(leftIdx);
            nodeMap.get(String(leftIdx)).parentId = String(i);
            nodeMap.get(String(leftIdx)).side = "left";
          }
          if (rightIdx < n) {
            nodeMap.get(String(i)).right = String(rightIdx);
            nodeMap.get(String(rightIdx)).parentId = String(i);
            nodeMap.get(String(rightIdx)).side = "right";
          }
        }
        let rootId = null;
        for (const [id, node] of nodeMap) {
          if (!node.parentId) {
            rootId = id;
            break;
          }
        }
        if (rootId === null) return [];
        const steps = [];
        let searchNodeId = rootId;
        let directionHistory = [];
        function traverseAndStep(target) {
          let currentId = searchNodeId;
          while (currentId !== null && steps.length < MAX_STEPS) {
            const node = nodeMap.get(currentId);
            if (!node) break;
            const stepObj = {
              stepIndex: steps.length,
              title: "Compare target " + target + " with node " + node.label,
              description: "Current node " + node.label + " value is " + node.label + ". Target value " + target + " " + (target < node.label ? "less than" : "greater than") + " " + node.label + ", " + (target < node.label ? "go to left child" : "go to right child") + ".",
              codeLines: { py: [2, 4], js: [2, 4] },
              variables: [
                { name: "Target Value", value: String(target) },
                { name: "Current Node", value: String(node.label) }
              ],
              visual: {
                type: "tree",
                nodes: [],
                sidePanel: [
                  { title: "Comparison Path", items: "[...]" + directionHistory.map((d) => d.label + "(" + d.dir + ")" + " ??" ) + "current " + node.label },
                  { title: "Target Value", items: [String(target)] }
                ]
              },
              quizPrompt: {
                question: "After comparing target " + target + " with node " + node.label + ", go left or right next?",
                options: ["Go to left subtree (target < current node)", "Go to right subtree (target > current node)", "End search"],
                answerIndex: 0,
                explanation: "BST property: left subtree node values all less than root, right subtree node values all greater than root. According to target value and current node size relation, decide whether to continue searching left or right."
              }
            };
            steps.push(stepObj);
            const cmpResult = target - Number(node.label);
            if (cmpResult === 0) {
              steps.push({
                stepIndex: steps.length,
                title: "Find target value " + target + ", equal to node " + node.label,
                description: "Target value " + target + " equals current node " + node.label + " value, search successful!",
                codeLines: { py: [6], js: [6] },
                variables: [
                  { name: "Search Result", value: "Found" }
                ],
                visual: {
                  type: "tree",
                  nodes: [],
                  sidePanel: [
                    { title: "Search Result", items: ["Find target value " + target] }
                  ]
                }
              });
              return "found";
            } else if (cmpResult < 0) {
              directionHistory.push({ id: currentId, label: node.label, dir: "left" });
              steps.push({
                stepIndex: steps.length,
                title: "Go to left subtree, target " + target + " < " + node.label,
                description: "Target value " + target + " is less than current node " + node.label + ", therefore go to left child to compare.",
                codeLines: { py: [4], js: [4] },
                variables: [
                  { name: "Move Direction", value: "left" }
                ],
                visual: {
                  type: "tree",
                  nodes: [],
                  sidePanel: [
                    { title: "Comparison Path", items: "[...]" + directionHistory.map((d) => d.label + "(" + d.dir + ")" + " ??" ) + "current " + node.label }
                  ]
                },
                quizPrompt: {
                  question: "After comparing target " + target + " with node " + node.label + ", go left or right next?",
                  options: ["Go to left subtree (target < current node)", "Go to right subtree (target > current node)", "End search"],
                  answerIndex: 0,
                  explanation: "BST property: left subtree node values all less than root, right subtree node values all greater than root. According to target value and current node size relation, decide whether to continue searching left or right."
                }
              });
              const leftId = node.leftId !== null && node.leftId !== undefined ? node.leftId : null;
              if (leftId === null) {
                const newNodeId = String(nodeMap.size);
                nodeMap.set(newNodeId, { id: newNodeId, label: String(insertVal), left: null, right: null, side: "child", state: "done", badge: "[" + insertVal + "]" });
                node.left = newNodeId;
                nodeMap.get(newNodeId).parentId = currentId;
                directionHistory.push({ id: currentId, label: node.label, dir: "insert-left" });
                steps.push({
                  stepIndex: steps.length,
                  title: "Insert new node " + insertVal + " to left of node " + node.label,
                  description: "Target value " + target + " does not exist in tree, inserted new node " + insertVal + " to left position of node " + node.label + ", BST property maintained.",
                  codeLines: { py: [8, 9], js: [8, 9] },
                  variables: [
                    { name: "Inserted Value", value: String(insertVal) },
                    { name: "Insert Position", value: "Node " + node.label + " left child" }
                  ],
                  visual: {
                    type: "tree",
                    nodes: [],
                    sidePanel: [
                      { title: "Insert Result", items: ["Insert " + insertVal + " to left of " + node.label] }
                    ]
                  }
                });
                return "inserted-left";
              }
              currentId = leftId;
            } else {
              directionHistory.push({ id: currentId, label: node.label, dir: "right" });
              steps.push({
                stepIndex: steps.length,
                title: "Go to right subtree, target " + target + " > " + node.label,
                description: "Target value " + target + " is greater than current node " + node.label + ", therefore go to right child to compare.",
                codeLines: { py: [4], js: [4] },
                variables: [
                  { name: "Move Direction", value: "right" }
                ],
                visual: {
                  type: "tree",
                  nodes: [],
                  sidePanel: [
                    { title: "Comparison Path", items: "[...]" + directionHistory.map((d) => d.label + "(" + d.dir + ")" + " ??" ) + "current " + node.label }
                  ]
                },
                quizPrompt: {
                  question: "After comparing target " + target + " with node " + node.label + ", go left or right next?",
                  options: ["Go to left subtree (target < current node)", "Go to right subtree (target > current node)", "End search"],
                  answerIndex: 0,
                  explanation: "BST property: left subtree node values all less than root, right subtree node values all greater than root. According to target value and current node size relation, decide whether to continue searching left or right."
                }
              });
              const rightId = node.rightId;
              if (rightId === null) {
                const newNodeId = String(nodeMap.size());
                nodeMap.set(newNodeId, { id: newNodeId, label: String(insertVal), leftId: null, rightId: null, side: "child", state: "done", badge: "[" + insertVal + "]" });
                node.rightId = newNodeId;
                nodeMap.get(newNodeId).parentId = currentId;
                directionHistory.push({ id: currentId, label: node.label, dir: "insert-right" });
                steps.push({
                  stepIndex: steps.length,
                  title: "Insert new node " + insertVal + " to right of node " + node.label,
                  description: "Target value " + target + " does not exist in tree, inserted new node " + insertVal + " to right position of node " + node.label + ", BST property maintained.",
                  codeLines: { py: [8, 9], js: [8, 9] },
                  variables: [
                    { name: "Inserted Value", value: String(insertVal) },
                    { name: "Insert Position", value: "Node " + node.label + " right child" }
                  ],
                  visual: {
                    type: "tree",
                    nodes: [],
                    sidePanel: [
                      { title: "Insert Result", items: ["Insert " + insertVal + " to right of " + node.label] }
                    ]
                  }
                });
                return "inserted-right";
              }
              currentId = rightId;
            }
            if (cmpResult < 0) { currentId = leftId; } else { currentId = rightId; }
          }
          steps.push({
            stepIndex: steps.length,
            title: "Search complete, target value " + target + " does not exist in tree",
            description: "Have traversed all reachable nodes, target value " + target + " does not exist in current BST.",
            codeLines: { py: [6], js: [6] },
            variables: [
              { name: "Search Result", value: "Not found" }
            ],
            visual: {
              type: "tree",
              nodes: [],
              sidePanel: [
                { title: "Search Result", items: ["Target value " + target + " not found"] }
              ]
            }
          });
          return "not-found";
        }
        const result = traverseAndStep(insertVal);
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          if (!step.visual) step.visual = {};
          const snapshotNodes = [];
          for (const [key, node] of nodeMap) {
            snapshotNodes.push({ id: key, label: node.label, parentId: node.parentId || null, side: node.side || "child", state: node.state || "idle", badge: node.badge !== undefined ? String(node.badge) : undefined });
          }
          step.visual.nodes = snapshotNodes;
          if (!step.visual.sidePanel) {
            step.visual.sidePanel = [
              { title: "Comparison Path", items: [] },
              { title: "Target Value", items: [] }
            ];
          }
        }
        return steps;
      }
    }
  ],

  pitfalls: [
    {
      title: "Common mistake: forgetting null nodes",
      badHtml: "Using a tree structure without considering null/empty nodes when traversing.",
      badCode: "dfs(root) { if (node) { visit(node); dfs(node.left); dfs(node.right); } }",
      goodHtml: "Always check for null before recursing: if (node) { visit(node); dfs(node.left); dfs(node.right); }",
      goodCode: "dfs(root) { if (node !== null) { visit(node); dfs(node.left); dfs(node.right); } }",
      question: "Why is it important to check for null nodes in tree traversal?",
      answer: "Missing null checks can cause runtime errors when accessing properties of null references, and incorrect traversal results.",
    },
    {
      title: "Common mistake: confusing traversal orders",
      badHtml: "Mixing up preorder, inorder, and postorder visit sequences.",
      badCode: "/* Incorrect: visiting root between left and right subtrees */",
      goodHtml: "Remember the order: preorder (root-left-right), inorder (left-root-right), postorder (left-right-root).",
      goodCode: "/* Correct: follow the defined traversal order strictly */",
      question: "What is the correct visit order for inorder traversal of a BST?",
      answer: "Inorder traversal of a BST outputs node values in ascending sorted order.",
    },
  ],
  cheatsheet: [
    { name: "Binary Tree Traversal", time: "O(n)", space: "O(h) (call stack)", note: "Visit every node once. h is tree height.", signals: ["Preorder", "Inorder", "Postorder"] },
    { name: "BST Property", time: "O(1)", space: "O(1)", note: "Left subtree values < root < right subtree values", signals: ["Comparisons"] },
    { name: "Level-order using Queue", time: "O(n)", space: "O(n) (queue)", note: "FIFO queue processes nodes by level.", signals: ["Queue", "BFS"] },
  ],
  analogyHtml: "",
  bruteVsOptimalHtml: "",
  diagram: { title: "Preorder Inorder Postorder Visit Moment Hotspot Map", instruction: "Switch different traversal models, click hotspots to understand move rules and applicable conditions.", modes: [{ id: "traversal-modes", label: "Preorder Inorder Postorder Visit Moment Comparison" }] },
};

export default TOPIC_DATA;