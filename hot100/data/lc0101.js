/* ==========================================================================
   hot100/data/lc0101.js — LeetCode 101：对称二叉树（简单，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 树输入统一使用层序数组，例如：1,2,2,3,4,4,3
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 31;
const MAX_LEVELS = 6;
const MIN_VALUE = -2147483648;
const MAX_VALUE = 2147483647;

/** 把层序数组解析成树的数据；任何非法输入都返回温和中文错误，绝不抛异常。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入层序数组，例如：1,2,2,3,4,4,3" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请按层序写节点，例如：1,2,2,3,4,4,3" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，最多 ${MAX_NODES} 个有效节点与 ${MAX_LEVELS} 层。` };
    }
    let body = text;
    if (body.startsWith("[")) {
      if (!body.endsWith("]")) return { ok: false, error: "方括号没有配对，请写成 [1,2,2,3,4,4,3] 这样的完整数组。" };
      body = body.slice(1, -1);
    } else if (body.endsWith("]")) {
      return { ok: false, error: "方括号没有配对，请补上开头的 [ 。" };
    }
    if (body.trim() === "") {
      return { ok: false, error: "数组为空，请至少写一个根节点值。" };
    }
    const parts = body.replace(/，/g, ",").split(",");
    const values = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个位置写完整。" };
      }
      const lower = token.toLowerCase();
      if (lower === "null" || lower === "none" || lower === "nil" || token === "#") {
        values.push(null);
        continue;
      }
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数或 null，请用整数与 null 表示层序。` };
      }
      const value = Number(token);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        return { ok: false, error: `节点值 ${value} 超出 32 位整数范围。` };
      }
      values.push(value);
    }
    while (values.length > 0 && values[values.length - 1] === null) values.pop();
    if (values.length === 0) {
      return { ok: false, error: "没有有效节点：整个数组都是 null。" };
    }
    if (values[0] === null) {
      return { ok: false, error: "根节点不能是 null，第一个值必须是整数。" };
    }
    let count = 0;
    let maxDepth = 0;
    for (let i = 0; i < values.length; i++) {
      if (values[i] === null) continue;
      count += 1;
      const depth = Math.floor(Math.log2(i + 1));
      maxDepth = Math.max(maxDepth, depth);
      if (i > 0) {
        const parent = values[Math.floor((i - 1) / 2)];
        if (parent === null || parent === undefined) {
          return { ok: false, error: `第 ${i} 个位置有值 ${values[i]}，但它的父节点是 null，树结构不合法。` };
        }
      }
    }
    if (count > MAX_NODES) {
      return { ok: false, error: `有效节点 ${count} 个，超过动画上限 ${MAX_NODES} 个。` };
    }
    if (maxDepth + 1 > MAX_LEVELS) {
      return { ok: false, error: `树高 ${maxDepth + 1} 层，超过动画上限 ${MAX_LEVELS} 层。` };
    }
    return { ok: true, data: { values } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：1,2,2,3,4,4,3" };
  }
}

/** 按层序下标建立二叉树：下标 i 的左孩子是 2i+1，右孩子是 2i+2。 */
function buildTree(values) {
  const nodes = values.map((v, i) =>
    v === null ? null : { index: i, val: v, left: null, right: null, parent: null, side: null }
  );
  for (let i = 0; i < values.length; i++) {
    if (!nodes[i]) continue;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < values.length && nodes[l]) {
      nodes[i].left = nodes[l];
      nodes[l].parent = nodes[i];
      nodes[l].side = "left";
    }
    if (r < values.length && nodes[r]) {
      nodes[i].right = nodes[r];
      nodes[r].parent = nodes[i];
      nodes[r].side = "right";
    }
  }
  return nodes[0];
}

function collectNodes(root) {
  const out = [];
  const queue = root ? [root] : [];
  while (queue.length) {
    const node = queue.shift();
    out.push(node);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return out;
}

/** tree 渲染器载荷：节点状态、徽章与右侧辅助面板。 */
function treeVisual(root, states, badges, panel) {
  const nodes = collectNodes(root).map((node) => ({
    id: `n${node.index}`,
    label: String(node.val),
    parentId: node.parent ? `n${node.parent.index}` : null,
    side: node.side || undefined,
    state: (states && states.get(node.index)) || "idle",
    badge: (badges && badges.get(node.index)) || ""
  }));
  const visual = { type: "tree", nodes };
  if (panel && panel.length) visual.sidePanel = panel;
  return visual;
}

function lineOf(code, needle) {
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(needle)) return i + 1;
  }
  return 1;
}

function noteMap(code, entries) {
  const map = {};
  for (const [needle, text] of entries) map[String(lineOf(code, needle))] = text;
  return map;
}

const TRACE_CODE_PY = `def is_symmetric(root):
    if not root:
        return True
    def mirror(a, b):
        if not a and not b:
            return True
        if not a or not b:
            return False
        if a.val != b.val:
            return False
        return mirror(a.left, b.right) and mirror(a.right, b.left)
    return mirror(root.left, root.right)`;

const TRACE_CODE_JS = `function isSymmetric(root) {
  if (!root) return true;
  function mirror(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    if (a.val !== b.val) return false;
    return mirror(a.left, b.right) && mirror(a.right, b.left);
  }
  return mirror(root.left, root.right);
}`;

const CONTRAST_CODE_PY = `def is_symmetric_iter(root):
    if not root:
        return True
    queue = [(root.left, root.right)]
    while queue:
        a, b = queue.pop(0)
        if not a and not b:
            continue
        if not a or not b:
            return False
        if a.val != b.val:
            return False
        queue.append((a.left, b.right))
        queue.append((a.right, b.left))
    return True`;

const CONTRAST_CODE_JS = `function isSymmetricIter(root) {
  if (!root) return true;
  const queue = [[root.left, root.right]];
  while (queue.length > 0) {
    const [a, b] = queue.shift();
    if (!a && !b) continue;
    if (!a || !b) return false;
    if (a.val !== b.val) return false;
    queue.push([a.left, b.right]);
    queue.push([a.right, b.left]);
  }
  return true;
}`;

/** 主场景：递归镜像比较，a 的左对 b 的右、a 的右对 b 的左。 */
function traceGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const states = new Map();
  const badges = new Map();
  const path = [];
  const conclusions = [];
  let pairCount = 0;
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const cl = (pyNeedle, jsNeedle) => ({
    py: [lineOf(TRACE_CODE_PY, pyNeedle)],
    js: [lineOf(TRACE_CODE_JS, jsNeedle)]
  });
  const panel = () => [
    {
      title: "配对栈（外层先比）",
      items: path.map((p, i) => `${i + 1}. (${p.a ? p.a.val : "null"}, ${p.b ? p.b.val : "null"})`)
    },
    { title: "已下结论", items: conclusions.length ? conclusions.slice(-4) : ["（还没有结论）"] }
  ];
  const visual = () => treeVisual(root, states, badges, panel());
  const name = (n) => (n ? String(n.val) : "null");

  push({
    title: `初始化：检查 (${name(root.left)}, ${name(root.right)})`,
    description: `根节点 ${root.val} 本身不参与比较；对称性要求“左子树的左边 = 右子树的右边，左子树的右边 = 右子树的左边”。先比较根的两个孩子 (${name(root.left)}, ${name(root.right)})。`,
    codeLines: cl("def is_symmetric", "function isSymmetric"),
    variables: [
      { name: "a", value: name(root.left), changed: true },
      { name: "b", value: name(root.right), changed: true }
    ],
    visual: visual(),
    invariant: "不变量：每一对 (a,b) 都站在镜像位置上，比较的值必须相等。",
    annotation: "准备比较根的两个孩子"
  });

  const walk = (a, b, depth) => {
    if (steps.length >= MAX_STEPS) return true;
    pairCount += 1;
    path.push({ a, b });
    if (a) states.set(a.index, "active");
    if (b) states.set(b.index, "swap");
    push({
      title: `比较第 ${pairCount} 对：(${name(a)}, ${name(b)})，深度 ${depth}`,
      description: `进入 mirror(${name(a)}, ${name(b)})（第 ${pairCount} 对，深度 ${depth}）：a 在左子树、b 在右子树的镜像位置；先检查空指针，再比较值 ${name(a)} 与 ${name(b)}。`,
      codeLines: cl("def mirror", "function mirror"),
      variables: [
        { name: "a", value: name(a), changed: true },
        { name: "b", value: name(b), changed: true },
        { name: "配对序号", value: String(pairCount), changed: true }
      ],
      visual: visual(),
      invariant: `不变量：第 ${pairCount} 对节点必须同时为空或值相等，否则整棵树不对称。`
    });

    if (!a && !b) {
      conclusions.push(`(${name(a)}, ${name(b)}) → true（都空）`);
      push({
        title: "两个都是 null：这一对对称",
        description: `a 与 b 都为空，深度 ${depth} 处没有节点可以违反对称性，返回 true；已累计 ${pairCount} 对。`,
        codeLines: cl("if not a and not b", "if (!a && !b)"),
        variables: [
          { name: "a", value: "null", changed: false },
          { name: "b", value: "null", changed: false }
        ],
        visual: visual(),
        invariant: "不变量：空对空是对称的最小情况，直接视为匹配。"
      });
      push({
        title: `第 ${pairCount} 对返回 true`,
        description: `空对空直接匹配，第 ${pairCount} 对返回 true；目前结论 ${conclusions.length} 条，全部通过。`,
        codeLines: cl("return True", "return true"),
        variables: [{ name: "结论", value: "true", changed: true }],
        visual: visual(),
        invariant: "不变量：空对空不需要继续递归。"
      });
      path.pop();
      return true;
    }
    if (!a || !b) {
      conclusions.push(`(${name(a)}, ${name(b)}) → false（只有一个空）`);
      push({
        title: `只有一边为空：${name(a)} 与 ${name(b)} 不对称`,
        description: `a=${name(a)} 而 b=${name(b)}，一边有节点一边为空，结构已经不对称，第 ${pairCount} 对直接判 false，不再往下比较。`,
        codeLines: cl("if not a or not b", "if (!a || !b)"),
        variables: [
          { name: "a", value: name(a), changed: false },
          { name: "b", value: name(b), changed: false }
        ],
        visual: visual(),
        invariant: "不变量：镜像位置必须“同空同有”，否则立即失败。"
      });
      push({
        title: `第 ${pairCount} 对返回 false`,
        description: `单边为空已经违反镜像结构，第 ${pairCount} 对返回 false，整棵树不必再检查剩下的对。`,
        codeLines: cl("return False", "return false"),
        variables: [{ name: "结论", value: "false", changed: true }],
        visual: visual(),
        invariant: "不变量：出现反例即可终止。"
      });
      path.pop();
      return false;
    }
    push({
      title: `两边都有节点：${a.val} 与 ${b.val}`,
      description: `第 ${pairCount} 对的 a=${a.val}、b=${b.val} 都非空，空指针检查通过；接下来比较两个值是否相等。`,
      codeLines: cl("def mirror", "function mirror"),
      variables: [
        { name: "a.val", value: String(a.val), changed: true },
        { name: "b.val", value: String(b.val), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：同空同有已经满足，下一步只看值。"
    });
    if (a.val !== b.val) {
      conclusions.push(`(${a.val}, ${b.val}) → false（值不等）`);
      push({
        title: `值不相等：${a.val} ≠ ${b.val}`,
        description: `虽然两边都有节点，但值 ${a.val} 与 ${b.val} 不同，镜像失败；第 ${pairCount} 对判 false，提前结束。`,
        codeLines: cl("if a.val != b.val", "if (a.val !== b.val)"),
        variables: [
          { name: "a.val", value: String(a.val), changed: true },
          { name: "b.val", value: String(b.val), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：镜像节点的值必须相等。"
      });
      push({
        title: `第 ${pairCount} 对返回 false`,
        description: `值 ${a.val} 与 ${b.val} 不相等，第 ${pairCount} 对返回 false；已检查的 ${pairCount} 对中出现了反例。`,
        codeLines: cl("return False", "return false"),
        variables: [{ name: "结论", value: "false", changed: true }],
        visual: visual(),
        invariant: "不变量：值不等即可终止。"
      });
      path.pop();
      return false;
    }
    conclusions.push(`(${a.val}, ${b.val}) → 值相等，继续`);
    const frame = {
      title: `值相等：${a.val} = ${b.val}，继续递归`,
      description: `第 ${pairCount} 对值相等，接下来比较“外层” (${name(a.left)}, ${name(b.right)}) 与“内层” (${name(a.right)}, ${name(b.left)})，两者都真才返回 true。`,
      codeLines: cl("return mirror(a.left", "return mirror(a.left"),
      variables: [
        { name: "外层对", value: `(${name(a.left)}, ${name(b.right)})`, changed: true },
        { name: "内层对", value: `(${name(a.right)}, ${name(b.left)})`, changed: true }
      ],
      visual: visual(),
      invariant: "不变量：当前节点的值相等后，还要保证两对孩子都对称。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      frame.quizPrompt = {
        question: `节点 ${a.val} 与 ${b.val} 相等后，下一步要比较哪些对？`,
        options: [
          "(a.left, b.right) 与 (a.right, b.left)",
          "(a.left, b.left) 与 (a.right, b.right)",
          "只需要比较 a.left 与 b.left"
        ],
        answerIndex: 0,
        explanation: "镜像关系是交叉的：左子树的左对右子树的右，左子树的右对右子树的左。"
      };
    }
    push(frame);
    push({
      title: `先比较外层对，深度 ${depth + 1}`,
      description: `外层对是 (${name(a.left)}, ${name(b.right)})：左边走左、右边走右，离镜面最远；它返回的布尔值会参与第 ${pairCount} 对的最终结论。`,
      codeLines: cl("return mirror(a.left", "return mirror(a.left"),
      variables: [{ name: "外层对", value: `(${name(a.left)}, ${name(b.right)})`, changed: false }],
      visual: visual(),
      invariant: "不变量：外层对仍位于镜像位置。"
    });
    const outer = walk(a.left, b.right, depth + 1);
    push({
      title: `外层对返回 ${outer}`,
      description: `外层对结果为 ${outer}；第 ${pairCount} 对还需要内层对 (${name(a.right)}, ${name(b.left)}) 也为真，才能返回 true。`,
      codeLines: cl("return mirror(a.left", "return mirror(a.left"),
      variables: [{ name: "外层", value: String(outer), changed: true }],
      visual: visual(),
      invariant: "不变量：外层结果只是必要条件。"
    });
    push({
      title: `再比较内层对，深度 ${depth + 1}`,
      description: `内层对是 (${name(a.right)}, ${name(b.left)})，深度 ${depth + 1}：左边走右、右边走左，离镜面最近；它与外层对必须同时为真。`,
      codeLines: cl("return mirror(a.right", "return mirror(a.right"),
      variables: [{ name: "内层对", value: `(${name(a.right)}, ${name(b.left)})`, changed: false }],
      visual: visual(),
      invariant: "不变量：内层对也位于镜像位置。"
    });
    const inner = walk(a.right, b.left, depth + 1);
    const ok = outer && inner;
    if (ok) {
      badges.set(a.index, "✓");
      badges.set(b.index, "✓");
    }
    conclusions.push(`(${a.val}, ${b.val}) → ${ok ? "true" : "false"}`);
    push({
      title: `内层对返回 ${inner}，第 ${pairCount} 对结论 ${ok}`,
      description: `外层 ${outer} 且内层 ${inner}，所以第 ${pairCount} 对最终返回 ${ok}；已完成的配对共 ${conclusions.length} 条结论。`,
      codeLines: cl("return mirror(a.left", "return mirror(a.left"),
      variables: [
        { name: "外层", value: String(outer), changed: false },
        { name: "内层", value: String(inner), changed: true },
        { name: "结论", value: String(ok), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：只有两对孩子都对称，当前这一对才算对称。"
    });
    path.pop();
    return ok;
  };

  const answer = walk(root.left, root.right, 1);
  push({
    title: `结束：整棵树${answer ? "对称" : "不对称"}`,
    description: `根 ${root.val} 的左右子树比较完成，最终答案 ${answer}；共检查 ${pairCount} 对节点，结论 ${conclusions.length} 条。`,
    codeLines: cl("return mirror(root.left", "return mirror(root.left"),
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "配对总数", value: String(pairCount), changed: true }
    ],
    visual: visual(),
    invariant: "终止：根的两个子树互为镜像，等价于整棵树对称。",
    annotation: answer ? "对称" : "不对称"
  });

  return steps;
}

/** 对照场景：队列成对入队，逐个取出比较，等价于把递归改成显式队列。 */
function contrastGenerateSteps(data) {
  const root = buildTree(data.values);
  const steps = [];
  const queue = [[root.left, root.right]];
  const results = [];
  let firstQuiz = true;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const cl = (pyNeedle, jsNeedle) => ({
    py: [lineOf(CONTRAST_CODE_PY, pyNeedle)],
    js: [lineOf(CONTRAST_CODE_JS, jsNeedle)]
  });
  const label = (pair) => `(${pair[0] ? pair[0].val : "null"}, ${pair[1] ? pair[1].val : "null"})`;
  const visual = () => ({
    type: "stack-queue",
    containers: [
      {
        title: "配对队列（队头先比较）",
        kind: "queue",
        items: queue.map((pair, i) => ({
          value: label(pair),
          state: i === 0 ? "active" : "idle"
        }))
      },
      {
        title: "比较结论",
        kind: "queue",
        items: results.slice(-6).map((r, i) => ({
          value: r,
          state: i === results.slice(-6).length - 1 ? "done" : "idle"
        }))
      }
    ]
  });

  push({
    title: "初始化：检查根的两个孩子",
    description: `根 ${root.val} 的左右孩子作为第 1 对入队，当前是 (${label([root.left, root.right])})；之后每次取出队头，若值相等就把它们的“外层”和“内层”两对继续入队，直到队列为空或发现不等。`,
    codeLines: cl("queue = [(root.left", "const queue"),
    variables: [
      { name: "队列长度", value: "1", changed: true },
      { name: "已比较", value: "0", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：队列中的每一对都位于镜像位置，任何一个不合法都可以立即判 false。",
    annotation: "根的孩子成对入队"
  });

  while (queue.length > 0 && steps.length < MAX_STEPS) {
    const pair = queue.shift();
    const [a, b] = pair;
    const an = a ? a.val : "null";
    const bn = b ? b.val : "null";
    const compare = {
      title: `取出并比较：(${an}, ${bn})`,
      description: `队头是 (${an}, ${bn})；若都为空则跳过，若只有一个为空或值不同则立即失败，否则把下一层两对入队。已比较 ${results.length + 1} 对。`,
      codeLines: cl("a, b = queue.pop(0)", "const [a, b] = queue.shift"),
      variables: [
        { name: "a", value: String(an), changed: true },
        { name: "b", value: String(bn), changed: true },
        { name: "队列长度", value: String(queue.length), changed: true }
      ],
      visual: visual(),
      invariant: "不变量：队头永远是最早入队的镜像对，先入先出保证顺序。"
    };
    if (firstQuiz) {
      firstQuiz = false;
      compare.quizPrompt = {
        question: "队列写法与递归写法的关系是？",
        options: [
          "完全等价：队列模拟了递归的配对顺序",
          "队列更快但结果可能不同",
          "递归不能处理空节点"
        ],
        answerIndex: 0,
        explanation: "两者都是比较同一批镜像对，只是用队列代替调用栈。"
      };
    }
    push(compare);

    if (!a && !b) {
      results.push(`(${an}, ${bn}) ✓ 都空`);
      push({
        title: "都为空：跳过这一对",
        description: `(${an}, ${bn}) 都是 null，continue 跳过；队列还剩 ${queue.length} 对，结论保持对称。`,
        codeLines: cl("continue", "continue"),
        variables: [
          { name: "结论", value: "跳过", changed: true },
          { name: "队列长度", value: String(queue.length), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：空对空不产生新的孩子，也不影响答案。"
      });
    } else if (!a || !b) {
      results.push(`(${an}, ${bn}) ✗ 单边为空`);
      push({
        title: `只有一个为空：返回 false`,
        description: `(${an}, ${bn}) 一边有值一边为空，结构不对称，立刻返回 false；剩余 ${queue.length} 对不再检查。`,
        codeLines: cl("if not a or not b", "if (!a || !b)"),
        variables: [
          { name: "结论", value: "false", changed: true }
        ],
        visual: visual(),
        invariant: "不变量：镜像位置必须同空同有。"
      });
    } else if (a.val !== b.val) {
      results.push(`(${an}, ${bn}) ✗ 值不等`);
      push({
        title: `值不相等：返回 false`,
        description: `节点值 ${an} 与 ${bn} 不同，镜像失败，返回 false；剩余 ${queue.length} 对不再检查。`,
        codeLines: cl("if a.val != b.val", "if (a.val !== b.val)"),
        variables: [
          { name: "a.val", value: String(an), changed: true },
          { name: "b.val", value: String(bn), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：镜像节点的值必须相等。"
      });
    } else {
      results.push(`(${an}, ${bn}) ✓ 值相等`);
      queue.push([a.left, b.right]);
      queue.push([a.right, b.left]);
      push({
        title: `值相等：继续入队两对`,
        description: `(${an}, ${bn}) 相等，把外层 (${a.left ? a.left.val : "null"}, ${b.right ? b.right.val : "null"}) 与内层 (${a.right ? a.right.val : "null"}, ${b.left ? b.left.val : "null"}) 入队；队列长度变成 ${queue.length}。`,
        codeLines: cl("queue.append((a.left", "queue.push([a.left"),
        variables: [
          { name: "外层对", value: `(${a.left ? a.left.val : "null"}, ${b.right ? b.right.val : "null"})`, changed: true },
          { name: "内层对", value: `(${a.right ? a.right.val : "null"}, ${b.left ? b.left.val : "null"})`, changed: true }
        ],
        visual: visual(),
        invariant: "不变量：新入队的对仍然位于镜像位置。"
      });
    }
  }

  const answer = !results.some((r) => r.includes("✗"));
  push({
    title: `结束：${answer ? "队列清空，对称" : "已发现不对称"}`,
    description: `循环结束，最终答案 ${answer}；共比较 ${results.length} 对，队列长度 ${queue.length}。`,
    codeLines: cl("return True", "return true"),
    variables: [
      { name: "答案", value: String(answer), changed: true },
      { name: "已比较", value: String(results.length), changed: true }
    ],
    visual: visual(),
    invariant: "终止：队列为空说明所有镜像对都合法，答案为真；中途返回则答案为假。",
    annotation: answer ? "对称" : "不对称"
  });

  return steps;
}

const PROBLEM_DATA = {
  id: "lc0101",
  number: 101,
  order: 39,
  title: "对称二叉树",
  difficulty: "简单",
  categoryId: "binary-tree",
  estimatedTime: "20~35 分钟",
  signals: ["镜像对称", "成对比较", "递归或队列", "内外侧对应"],
  tags: ["二叉树", "递归", "双指针"],
  relatedTopicIds: ["09-binary-tree"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["stack-queue"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0101",
  hrefHot: "problem.html?id=lc0101",
  dataFile: "hot100/data/lc0101.js",
  oneLiner: "对称不是左右子树相同，而是左的左边等于右的右边、左的右边等于右的左边。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，判断它是否轴对称。轴对称的意思是：以根节点所在的竖线为镜面，左半边和右半边完全互为镜像（形状与值都要对应）。</p><p>注意它比“左右子树相同”更严格：左子树的左孩子要和右子树的右孩子比较，左子树的右孩子要和右子树的左孩子比较，两对都相等才对称。</p><p>例如 [1,2,2,3,4,4,3] 对称；[1,2,2,null,3,null,3] 不对称，因为 2 的右孩子 3 与 2 的左孩子 null 无法配对。</p>",
    examples: [
      {
        input: "root = [1,2,2,3,4,4,3]",
        output: "true",
        explanation:
          "根 1 的两个孩子都是 2；外层 (3,3) 相等，内层 (4,4) 相等，所有镜像对都匹配。"
      },
      {
        input: "root = [1,2,2,null,3,null,3]",
        output: "false",
        explanation:
          "第二层的 2 与 2 相等，但外层对是 (null,3)：一边空一边有值，直接失败。"
      },
      {
        input: "root = [1]",
        output: "true",
        explanation: "只有一个节点，没有可违反对称性的对，答案为真。"
      }
    ],
    constraints: [
      "节点数 0~1000：递归深度最大为树高，最坏 O(n)，要考虑栈空间；本题演示上限 31 个节点。",
      "节点值 -100~100：值可以重复，判断依据是镜像位置的值是否相等，而不是全局唯一。",
      "空树视为对称：返回 true，终止条件要处理 null。",
      "只比较结构镜像：不要求左右子树各自对称，只要求两者互为镜像。"
    ],
    terms: [
      "镜像对：位于镜面两侧、位置对应的两个节点。",
      "外层对：(a.left, b.right)。",
      "内层对：(a.right, b.left)。",
      "同空同有：两个都空或两个都非空。",
      "轴对称：以根为轴翻转后与原树重合。"
    ]
  },

  hints: [
    "识别题型：题目要求判断整棵树是否镜像，比较对象是“一对节点”，属于成对递归；看到一个根、两个子树，先想到 (a,b) 双指针。",
    "找不变量：每一对 (a,b) 都必须满足“同空同有且值相等”；把这对的交叉孩子继续配对，所有对都满足才对称。",
    "选数据结构：递归最自然；迭代用一个队列存配对，每次取出两个节点比较，再把 (a.left,b.right) 和 (a.right,b.left) 入队。"
  ],

  analogyHtml:
    "<p>生活类比：两个人隔着一条河背对背站着，要检查两岸的房子是否关于河面镜像。检查员每次同时检查两栋“应该对称”的房子：一栋在左岸、一栋在右岸，先看是不是都空着，再看颜色是否相同；然后交叉检查它们各自的左右邻居。</p><p>配对清单就是队列或递归栈：检查完一对，就把下一层应该配对的房子写进清单，直到清单为空（全部对称）或发现一对不匹配（立即失败）。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：先翻转再比较序列</div><div class=\"compare-body\"><ul><li>复制一棵树、翻转、再逐节点比较：时间 O(n) 但额外空间 O(n)。</li><li>比较时若用层序数组而不保留 null 占位，[1,2,2,null,3] 之类的形状会被误判。</li></ul><div class=\"compare-highlight\">冗余来源：为了比较镜像而真的构造了镜像副本。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：成对镜像比较</div><div class=\"compare-body\"><ul><li>一次配对：a 与 b 同时为空或值相等，再交叉递归两对孩子。</li><li>时间 O(n)，空间 O(h)（递归）或 O(最宽层)（队列），不构造副本。</li></ul><div class=\"compare-highlight\">优化依据：镜像关系可以就地按对验证，提前失败。</div></div></div>",

  insightHtml:
    "<p>状态定义：mirror(a, b) 表示以 a、b 为根的两棵子树是否互为镜像。</p><p>转移：若 a、b 都空返回真；只有一个空返回假；值不等返回假；否则返回 mirror(a.left, b.right) 且 mirror(a.right, b.left)。交叉的两对都真，当前这对才真。</p><p>为什么正确：镜像的定义就是“根相同，左的左边对右的右边，左的右边对右的左边”，转移公式与定义逐字对应，按子树高度归纳即得。</p>",

  proofHtml:
    "<p>初始化：根的两个孩子作为第一对进入比较，镜面就是根所在的竖线。</p><p>保持：假设当前对 (a,b) 位于镜像位置且此前的对都匹配。若都空，子树对称；若值相等，则把交叉的两对孩子入队/递归，它们仍位于更下层的镜像位置。若出现单边为空或值不等，则找到了反例，立即返回假。</p><p>终止：队列为空意味着所有镜像位置都检查过且匹配，返回真；中途返回假则说明确实不对称。</p>",

  walkthroughHtml:
    "<ol><li>[1,2,2,3,4,4,3]：配对 (2,2)，值相等。</li><li>外层对 (3,3)：相等；它们的孩子对都是空对，返回真。</li><li>内层对 (4,4)：相等；孩子对都空，返回真。</li><li>回到 (2,2)：外层真且内层真，返回真。</li><li>根的两个子树都对称，最终答案 true。</li><li>反例 [1,2,2,null,3]：配对 (2,2) 相等；外层 (null,3) 单边为空，立即 false。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(h) 递归栈；队列最坏 O(最宽层)",
    best: "O(1)：发现第一对不等就提前返回",
    worst: "O(n)：完全对称时每个节点都要比较",
    amortized: "O(1) 均摊到每个配对",
    reason:
      "对称时每对节点恰好比较一次，节点数 n，所以 O(n)；不对称时可能只比较几对就返回。空间来自递归栈（树高）或配对队列（最宽层最多 n/2 对）。",
    prerequisites: ["二叉树的 left / right 指针", "递归或队列", "理解镜像的交叉对应"],
    signals: ["对称二叉树", "镜像", "成对比较", "内外侧"]
  },

  figures: [
    {
      id: "fig-mirror-pairs",
      title: "镜像配对：交叉对应而不是同侧对应",
      instruction:
        "点击根、左孩子、右孩子、外层对与内层对热点；切换“配对关系 / 反例”视角，拖动滑杆对比对称与不对称两棵树。",
      caption: "关键：a 的左对 b 的右，a 的右对 b 的左，交叉才叫镜像。",
      svgModes: [
        {
          id: "mode-pairs",
          label: "配对关系：交叉对应",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="镜像配对示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="86" x2="250" y2="146" class="viz-edge"/>
  <line x1="380" y1="86" x2="510" y2="146" class="viz-edge"/>
  <line x1="250" y1="162" x2="180" y2="222" class="viz-edge"/>
  <line x1="250" y1="162" x2="320" y2="222" class="viz-edge"/>
  <line x1="510" y1="162" x2="440" y2="222" class="viz-edge"/>
  <line x1="510" y1="162" x2="580" y2="222" class="viz-edge"/>
  <line x1="86" y1="238" x2="674" y2="238" stroke="var(--algo-ptr-b)" stroke-width="2" stroke-dasharray="7 5"/>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="70" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="76" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
    <text x="380" y="36" text-anchor="middle" font-size="12" fill="var(--algo-active-border)">镜面轴：根所在的竖线</text>
  </g>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="250" cy="154" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2.5"/>
    <text x="250" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <text x="250" y="190" text-anchor="middle" font-size="12" fill="var(--algo-done-border)">a</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="510" cy="154" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2.5"/>
    <text x="510" y="160" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <text x="510" y="190" text-anchor="middle" font-size="12" fill="var(--algo-swap-border)">b</text>
  </g>
  <g data-hotspot="hs-outer" tabindex="0">
    <path d="M 168 232 Q 380 276 592 232" fill="none" stroke="var(--algo-ptr-a)" stroke-width="2"/>
    <text x="380" y="290" text-anchor="middle" font-size="12" fill="var(--algo-ptr-a)">外层对：a.left(3) ↔ b.right(3)</text>
  </g>
  <g data-hotspot="hs-inner" tabindex="0">
    <path d="M 332 232 Q 380 254 428 232" fill="none" stroke="var(--algo-ptr-c)" stroke-width="2"/>
    <text x="380" y="318" text-anchor="middle" font-size="12" fill="var(--algo-ptr-c)">内层对：a.right(4) ↔ b.left(4)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "镜面轴",
              detail:
                "对称的镜面是根节点所在的竖线；根自己永远在轴上，不需要和谁比较，真正要比较的是它的左子树与右子树是否互为镜像。"
            },
            {
              id: "hs-left",
              title: "a：左子树节点 2",
              detail:
                "a 表示镜面左侧的节点；它的左孩子要和右侧的右孩子比，它的右孩子要和右侧的左孩子比，方向是交叉的，不能同侧比较。"
            },
            {
              id: "hs-right",
              title: "b：右子树节点 2",
              detail:
                "b 表示镜面右侧的节点；只有 a 与 b 的值相等，才需要继续比较它们的交叉孩子，否则这一对已经失败。它的左右方向与 a 相反，所以孩子必须交叉配对。"
            },
            {
              id: "hs-outer",
              title: "外层对 (a.left, b.right)",
              detail:
                "a 的左孩子 3 对应 b 的右孩子 3；它们离镜面都较远，所以叫外层对，先比较外层再比较内层只是习惯，与结果无关。"
            },
            {
              id: "hs-inner",
              title: "内层对 (a.right, b.left)",
              detail:
                "a 的右孩子 4 对应 b 的左孩子 4；它们离镜面较近，叫内层对。外层与内层都相等，a、b 这两棵子树才算互为镜像。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "对称：[1,2,2,3,4,4,3]",
              afterLabel: "不对称：[1,2,2,null,3,null,3]",
              sliderLabel: "拖动滑杆对比对称与不对称的树",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"对称树\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 / \\ 2 2 / \\ / \\ 3 4 4 3</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每一对镜像位置都相等 → true</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"不对称树\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">1 / \\ 2 2 / \\ 3 3</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">外层对 (null,3) 单边为空 → false</text></svg>"
            }
          ]
        },
        {
          id: "mode-counter",
          label: "反例：看起来一样却不对称",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="不对称反例">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <line x1="380" y1="96" x2="260" y2="166" class="viz-edge"/>
  <line x1="380" y1="96" x2="500" y2="166" class="viz-edge"/>
  <line x1="260" y1="182" x2="330" y2="242" class="viz-edge"/>
  <line x1="500" y1="182" x2="430" y2="242" class="viz-edge"/>
  <g data-hotspot="hs-pair" tabindex="0">
    <circle cx="380" cy="80" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2.5"/>
    <text x="380" y="86" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
  </g>
  <g data-hotspot="hs-two" tabindex="0">
    <circle cx="260" cy="172" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2.5"/>
    <text x="260" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
    <circle cx="500" cy="172" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2.5"/>
    <text x="500" y="178" text-anchor="middle" font-size="15" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-null" tabindex="0">
    <rect x="240" y="258" width="180" height="34" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/>
    <text x="330" y="280" text-anchor="middle" font-size="12" fill="var(--text-secondary)">null（a.left）</text>
  </g>
  <g data-hotspot="hs-three" tabindex="0">
    <circle cx="430" cy="258" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2.5"/>
    <text x="430" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">3</text>
    <text x="430" y="294" text-anchor="middle" font-size="11" fill="var(--algo-error-border)">b.right = 3</text>
  </g>
  <g data-hotspot="hs-fail" tabindex="0">
    <rect x="90" y="312" width="580" height="24" rx="6" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="329" text-anchor="middle" font-size="12" fill="var(--text-primary)">外层对 (null, 3)：单边为空 → 立即返回 false</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-pair",
              title: "根 1",
              detail:
                "根 1 的两个孩子都是 2，看起来左右一致；但对称性要求每一层都镜像，不能只看根这一对，必须继续检查孩子。"
            },
            {
              id: "hs-two",
              title: "第二层 (2,2)",
              detail:
                "这一对值相等，所以继续：外层对是 (a.left, b.right) = (null, 3)，内层对是 (a.right, b.left) = (3, null)。虽然左右子树都各有一个 3，但它们都在同侧，交叉配对后必然失败。"
            },
            {
              id: "hs-null",
              title: "a.left 是 null",
              detail:
                "左侧 2 没有左孩子，位置上是 null；镜像的右侧位置是 b.right，却有节点 3，两者无法配对，这就是反例所在。空位置也必须参与配对，不能忽略。"
            },
            {
              id: "hs-three",
              title: "b.right 是 3",
              detail:
                "右侧 2 的右孩子是 3；单边为空说明形状已经不对称，无论这个值是多少都不能补救。它与左侧的 null 无法配对，值再大也没有意义。"
            },
            {
              id: "hs-fail",
              title: "立即失败",
              detail:
                "外层对判定失败后，整棵树返回 false；不需要再检查内层，这就是提前失败带来的时间优势。判断顺序永远是先结构、后数值。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "left", label: "镜面左侧 a" },
        { name: "right", label: "镜面右侧 b" }
      ]
    },
    {
      id: "fig-recursive-vs-queue",
      title: "递归与队列：同一套配对规则",
      instruction:
        "点击三种短路情形、队列与结论热点；切换“递归栈 / 队列”视角，观察两种写法如何保存待比较的对。",
      caption: "递归用调用栈、迭代用队列，比较规则完全相同：同空同有、值相等、交叉入队。",
      svgModes: [
        {
          id: "mode-cases",
          label: "三种短路情形",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="对称判断的三种短路情形">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">先判断空，再判断值</text>
  <g data-hotspot="hs-both-null" tabindex="0">
    <rect x="70" y="72" width="620" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="103" text-anchor="middle" font-size="13" fill="var(--text-primary)">① 两个都空 → true（这一对没有节点，直接匹配）</text>
  </g>
  <g data-hotspot="hs-one-null" tabindex="0">
    <rect x="70" y="140" width="620" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/>
    <text x="380" y="171" text-anchor="middle" font-size="13" fill="var(--text-primary)">② 只有一个空 → false（形状不对称，值无需再看）</text>
  </g>
  <g data-hotspot="hs-diff" tabindex="0">
    <rect x="70" y="208" width="620" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="239" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ 都非空但值不等 → false（立即返回）</text>
  </g>
  <g data-hotspot="hs-recurse" tabindex="0">
    <rect x="70" y="276" width="620" height="42" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="302" text-anchor="middle" font-size="13" fill="var(--text-primary)">④ 都非空且值相等 → 继续比较交叉的两对孩子</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-both-null",
              title: "两个都空",
              detail:
                "空对空说明镜像位置都没有节点，这一对直接视为匹配；它是递归的终止条件之一，也是队列写法里的 continue。"
            },
            {
              id: "hs-one-null",
              title: "只有一个空",
              detail:
                "一边有节点一边为空，形状已经不对称；此时不必比较值，直接返回假，是第二个终止条件。它的优先级高于值比较，先判空可以避免空指针取值。"
            },
            {
              id: "hs-diff",
              title: "值不相等",
              detail:
                "两边都有节点但值不同，同样立即失败；只有值相等才值得继续往下检查孩子，把交叉的两对入队或递归。"
            },
            {
              id: "hs-recurse",
              title: "继续比较",
              detail:
                "值相等后把外层与内层两对继续处理；递归把它们压入调用栈，迭代把它们追加到队列尾部，规则完全一致。"
            }
          ]
        },
        {
          id: "mode-queue",
          label: "队列：待比较的对排成一行",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="配对队列示意">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">队列从队头取，新对从队尾进</text>
  <g data-hotspot="hs-head" tabindex="0">
    <rect x="70" y="90" width="150" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="145" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">队头 (2,2)</text>
  </g>
  <g data-hotspot="hs-body" tabindex="0">
    <rect x="232" y="90" width="150" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="307" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">(3,3)</text>
    <rect x="394" y="90" width="150" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="469" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">(4,4)</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="556" y="90" width="130" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="621" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">队尾 (null,null)</text>
  </g>
  <g data-hotspot="hs-result-q" tabindex="0">
    <rect x="70" y="180" width="616" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="378" y="211" text-anchor="middle" font-size="13" fill="var(--text-primary)">结论队列：(2,2)✓ (3,3)✓ (4,4)✓ (null,null)✓</text>
  </g>
  <g data-hotspot="hs-empty-q" tabindex="0">
    <rect x="70" y="256" width="616" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="378" y="287" text-anchor="middle" font-size="13" fill="var(--text-primary)">队列清空且没有失败 → 返回 true</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-head",
              title: "队头",
              detail:
                "每次只取队头这一对进行比较；先入先出保证较早发现的对先被验证，若它失败可以立即返回，不必清空整个队列。"
            },
            {
              id: "hs-body",
              title: "队列中间",
              detail:
                "队列里可能同时有多个待比较对，它们都位于镜像位置；顺序不影响正确性，只影响失败被发现的早晚。"
            },
            {
              id: "hs-tail",
              title: "队尾",
              detail:
                "新发现的对从队尾进入：外层对先进、内层对后进；叶子节点的孩子对是 (null,null)，也会入队，但随后会被 continue 跳过。"
            },
            {
              id: "hs-result-q",
              title: "结论队列",
              detail:
                "每比较一对就记录一条结论，全部打勾说明到目前为止没有发现反例；任何一条叉号都会让答案变成 false。"
            },
            {
              id: "hs-empty-q",
              title: "队列清空",
              detail:
                "队列为空且没有失败，说明所有镜像位置都合法，返回 true；这与递归全部返回真的含义完全相同，也是 while queue 的终止条件。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "pending", label: "待比较" },
        { name: "checked", label: "已通过" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-recursive",
      title: "递归镜像：交叉比较两对孩子",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示主解法：mirror(a,b) 先处理空指针，再比较值，最后交叉递归 (a.left,b.right) 与 (a.right,b.left)。每一帧高亮当前一对节点、配对栈与结论，同步高亮 Python / JS 代码，直观看到“同侧相同”与“镜像对称”的区别，并展示单边为空时如何提前失败，以及空对空为什么视为匹配。",
      presets: [
        {
          label: "常规：1,2,2,3,4,4,3",
          value: "1,2,2,3,4,4,3",
          explanation: "完全对称的满二叉树，最终返回 true。"
        },
        {
          label: "边界：1,2,2",
          value: "1,2,2",
          explanation: "最小对称三节点树，只比较一对真实节点。"
        },
        {
          label: "反直觉：1,2,2,null,3",
          value: "1,2,2,null,3",
          explanation: "左右都在、值也相等，但外层对 (null,3) 单边为空，答案是 false。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：1,2,2,3,4,4,3",
        placeholder: "例如: 1,2,2,3,4,4,3",
        example: "1,2,2,3,4,4,3",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非整数、父节点为 null 的位置、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["def is_symmetric", "入口：根不参与比较。"],
          ["if not root", "空树视为对称。"],
          ["def mirror", "成对比较的递归函数。"],
          ["if not a and not b", "都空则匹配。"],
          ["if not a or not b", "单边为空则失败。"],
          ["if a.val != b.val", "值不等则失败。"],
          ["return mirror(a.left", "交叉递归：外层与内层。"],
          ["return mirror(root.left", "从根的两个孩子开始。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["function isSymmetric", "入口函数。"],
          ["if (!root) return true", "空树对称。"],
          ["function mirror", "配对递归。"],
          ["if (!a && !b)", "都空匹配。"],
          ["if (!a || !b)", "单边空失败。"],
          ["if (a.val !== b.val)", "值不等失败。"],
          ["return mirror(a.left", "交叉递归两对。"],
          ["return mirror(root.left", "根的孩子开始。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：每一对 (a,b) 都位于镜面两侧的对应位置；只有同空同有且值相等，才继续比较交叉孩子。",
      quizPromptCount: 1,
      ariaLabel: "对称二叉树递归动画舞台：左右镜像节点成对高亮，右侧显示配对栈与结论。"
    },
    {
      id: "scene-contrast-queue",
      title: "对照：队列成对比较",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景演示迭代写法：队列里存的是待比较的节点对，每次取出队头，按“都空跳过、单边空失败、值不等失败、否则交叉入队”处理。与递归场景相比，它把调用栈换成队列，避免深度过大时的栈溢出；每一帧显示配对队列与比较结论。",
      presets: [
        {
          label: "常规：1,2,2,3,4,4,3",
          value: "1,2,2,3,4,4,3",
          explanation: "对称树，队列会被空对逐渐填满再清空。"
        },
        {
          label: "边界：1,2,2",
          value: "1,2,2",
          explanation: "三节点树，比较 (2,2) 后再处理两个空对。"
        },
        {
          label: "反直觉：1,2,2,null,3",
          value: "1,2,2,null,3",
          explanation: "第一对相等，但外层对单边为空，提前返回 false。"
        }
      ],
      inputHint: {
        hint: "按层序输入节点，空位写 null，例如：1,2,2,3,4,4,3",
        placeholder: "例如: 1,2,2,3,4,4,3",
        example: "1,2,2,3,4,4,3",
        limits: `最多 ${MAX_NODES} 个有效节点、${MAX_LEVELS} 层；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def is_symmetric_iter", "迭代入口。"],
          ["queue = [(root.left", "根的孩子成对入队。"],
          ["while queue", "队列非空。"],
          ["a, b = queue.pop(0)", "取出队头这一对。"],
          ["if not a and not b", "都空则跳过。"],
          ["continue", "继续下一对。"],
          ["if not a or not b", "单边空失败。"],
          ["if a.val != b.val", "值不等失败。"],
          ["queue.append((a.left", "外层对入队。"],
          ["queue.append((a.right", "内层对入队。"],
          ["return True", "队列清空且无失败。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function isSymmetricIter", "迭代入口。"],
          ["const queue", "根的孩子成对入队。"],
          ["while (queue.length", "队列非空。"],
          ["const [a, b]", "取出队头。"],
          ["if (!a && !b) continue", "都空跳过。"],
          ["if (!a || !b) return false", "单边空失败。"],
          ["if (a.val !== b.val) return false", "值不等失败。"],
          ["queue.push([a.left", "外层对入队。"],
          ["queue.push([a.right", "内层对入队。"],
          ["return true", "全部通过。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：队列里的每一对都位于镜像位置；取出的一对若合法，就把它的交叉孩子继续入队。",
      quizPromptCount: 1,
      ariaLabel: "对称二叉树队列动画舞台：配对队列与结论队列并排，节点对逐个出队比较。"
    }
  ],

  pitfalls: [
    {
      title: "同侧比较：left 对 left",
      badHtml: "<p>错误做法：<code>mirror(a.left, b.left) && mirror(a.right, b.right)</code>。</p>",
      goodHtml: "<p>正确做法：交叉比较 <code>mirror(a.left, b.right)</code> 与 <code>mirror(a.right, b.left)</code>。</p>",
      badCode: "return mirror(a.left, b.left) and mirror(a.right, b.right)",
      goodCode: "return mirror(a.left, b.right) and mirror(a.right, b.left)",
      why: "镜像是左右对调的：左子树的左对应右子树的右；同侧比较实际上在判断两棵子树是否相同。"
    },
    {
      title: "空指针判断顺序错误",
      badHtml: "<p>错误做法：先访问 <code>a.val</code>，后判断 a 是否为空。</p>",
      goodHtml: "<p>正确做法：先都空 → 再单边空 → 最后比较值。</p>",
      badCode: "if a.val != b.val:\n    return False\nif not a or not b:\n    return False",
      goodCode: "if not a and not b:\n    return True\nif not a or not b:\n    return False\nif a.val != b.val:\n    return False",
      why: "null 没有 val，先取值会直接报错；空判断必须放在最前面。"
    },
    {
      title: "忘记根节点本身不参与比较",
      badHtml: "<p>错误做法：直接 <code>mirror(root, root)</code>，把根和它自己比较。</p>",
      goodHtml: "<p>正确做法：<code>mirror(root.left, root.right)</code>。</p>",
      badCode: "return mirror(root, root)",
      goodCode: "return mirror(root.left, root.right)",
      why: "mirror(root,root) 比较的是同一棵树，永远为真，会漏掉左右子树不对称的情况。"
    }
  ],

  interview: [
    {
      question: "如果不用递归，有几种写法？",
      answer:
        "队列成对比较最直观；也可以用栈，把外层与内层对压栈，顺序不影响结果。两者时间 O(n)，空间 O(最宽层) 或 O(堆内对数量)。关键都是保存“待比较的节点对”，而不是单个节点。",
      followUp: "为什么不能只用一个普通栈做单节点遍历？"
    },
    {
      question: "如何判断两棵树是否相同？与对称有何区别？",
      answer:
        "相同树的比较是同侧的：same(a.left,b.left) 且 same(a.right,b.right)；对称是交叉的。两者代码只差一行，但语义完全不同，面试中要能说清镜面映射。",
      followUp: "如何判断一棵树是否是另一棵树的镜像？"
    },
    {
      question: "如何求最大的对称子树？",
      answer:
        "需要对每个节点检查以它的左右孩子为根的子树是否镜像，并返回该子树的节点数；可以自底向上用哈希保存子树签名，或用 O(n²) 的暴力对所有节点调用 isSymmetric，面试中说明权衡即可。",
      followUp: "暴力做法的复杂度是多少？"
    }
  ],

  quiz: [
    {
      question: "判断对称时，a 的左孩子应该和谁比较？",
      options: ["b 的右孩子", "b 的左孩子", "a 的右孩子"],
      answerIndex: 0,
      explanation: "镜像关系是交叉的：左对右、右对左。"
    },
    {
      question: "一对节点 a、b 都为空时应该返回？",
      options: ["true", "false", "继续比较它们的孩子"],
      answerIndex: 0,
      explanation: "空对空没有可违反的节点，视为匹配。"
    },
    {
      question: "队列写法中，什么时候可以立即返回 false？",
      options: ["只有一个为空或值不相等", "两个都为空", "队列长度大于 2"],
      answerIndex: 0,
      explanation: "单边为空或值不等都是反例。"
    },
    {
      question: "为什么不能先访问 a.val 再判断 a 是否为空？",
      options: ["null 没有 val，会直接报错", "因为 val 是字符串", "因为会改变树结构"],
      answerIndex: 0,
      explanation: "空指针必须先处理，否则取值抛异常。"
    }
  ],

  relatedProblems: [
    { id: "lc0226", reason: "翻转二叉树得到的正是镜像树，可与本题的镜像定义互相印证。" },
    { id: "lc0104", reason: "最大深度同样是树递归，但只返回数值，本题返回两棵子树的组合结论。" },
    { id: "lc0094", reason: "中序遍历序列可以用来验证对称性：对称树的中序结果回文。" }
  ],

  relatedTopicIds: ["09-binary-tree"]
};

export default PROBLEM_DATA;
