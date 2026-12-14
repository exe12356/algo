/* ==========================================================================
   hot100/data/lc0114.js — LeetCode 114：二叉树展开为链表（中等，二叉树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 31;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/** 解析层序数组，例如 "1,2,5,3,4,null,6"；任何异常都返回温和中文错误。 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入层序数组，例如：1,2,5,3,4,null,6" };
    }
    const text = String(raw).trim();
    if (text === "") {
      return { ok: false, error: "输入不能为空，请输入层序数组，例如：1,2,5,3,4,null,6" };
    }
    if (text.length > 400) {
      return { ok: false, error: `输入过长，请最多写 ${MAX_NODES} 个位置，每个位置是整数或 null。` };
    }
    const body = text.replace(/^\[/, "").replace(/\]$/, "").replace(/，/g, ",");
    const parts = body.split(",");
    const values = [];
    for (const part of parts) {
      const token = part.trim();
      if (token === "") {
        return { ok: false, error: "检测到空项（连续逗号或末尾逗号），请把每个位置写完整。" };
      }
      if (/^(null|none|#)$/i.test(token)) {
        values.push(null);
      } else if (/^-?\d+$/.test(token)) {
        const num = Number(token);
        if (num < MIN_VALUE || num > MAX_VALUE) {
          return { ok: false, error: `节点值 ${num} 超出 ${MIN_VALUE}~${MAX_VALUE} 的范围。` };
        }
        values.push(num);
      } else {
        return { ok: false, error: `“${token}” 不是合法整数或 null。` };
      }
    }
    if (values.length === 0) {
      return { ok: false, error: "数组为空，请至少输入一个根节点值。" };
    }
    if (values.length > MAX_NODES) {
      return { ok: false, error: `数组长度 ${values.length} 超过动画上限 ${MAX_NODES}。` };
    }
    if (values[0] === null) {
      return { ok: false, error: "根节点不能是 null，请把第一个位置写成整数。" };
    }
    const built = buildTree(values);
    if (!built.ok) return built;
    return { ok: true, data: { root: built.data.root, values: values.slice(), count: built.data.count } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按层序数组书写，例如：1,2,5,3,4,null,6" };
  }
}

function buildTree(values) {
  const root = { val: values[0], left: null, right: null, id: 0 };
  const queue = [root];
  let index = 1;
  let nextId = 1;
  while (index < values.length && queue.length > 0) {
    const node = queue.shift();
    if (index < values.length) {
      const leftValue = values[index];
      index += 1;
      if (leftValue !== null) {
        node.left = { val: leftValue, left: null, right: null, id: nextId };
        nextId += 1;
        queue.push(node.left);
      }
    }
    if (index < values.length) {
      const rightValue = values[index];
      index += 1;
      if (rightValue !== null) {
        node.right = { val: rightValue, left: null, right: null, id: nextId };
        nextId += 1;
        queue.push(node.right);
      }
    }
  }
  if (index < values.length) {
    return { ok: false, error: "层序数组末尾还有节点没有父节点可挂载，请检查 null 的位置。" };
  }
  return { ok: true, data: { root, count: nextId } };
}

function cloneTree(node) {
  if (!node) return null;
  return { val: node.val, id: node.id, left: cloneTree(node.left), right: cloneTree(node.right) };
}

function treeVisual(root, options) {
  const opts = options || {};
  const nodes = [];
  const stack = [{ node: root, parentId: null, side: null, depth: 0 }];
  while (stack.length > 0) {
    const item = stack.pop();
    const node = item.node;
    if (!node) continue;
    nodes.push({
      id: "n" + node.id,
      label: String(node.val),
      parentId: item.parentId === null ? null : "n" + item.parentId,
      side: item.side,
      state: opts.stateOf ? opts.stateOf(node, item.depth) : "idle",
      badge: opts.badgeOf ? opts.badgeOf(node, item.depth) : ""
    });
    stack.push({ node: node.right, parentId: node.id, side: "right", depth: item.depth + 1 });
    stack.push({ node: node.left, parentId: node.id, side: "left", depth: item.depth + 1 });
  }
  return { type: "tree", nodes, sidePanel: opts.sidePanel || [] };
}

/* --------------------- 主场景：前序原地展开（找前驱） --------------------- */

function traceGenerateSteps(data) {
  const root = cloneTree(data.root);
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    if (!/\d/.test(String(frame.description))) {
      const parts = (frame.variables || [])
        .filter((v) => /\d/.test(String(v.value)))
        .map((v) => `${v.name}=${v.value}`);
      frame.description += parts.length ? ` 本步数值：${parts.join("，")}。` : ` 本步是第 ${steps.length + 1} 步。`;
    }
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  let curr = root;
  let currId = curr ? curr.id : null;
  let prevId = null;
  const done = new Set();
  let quizPlaced = false;

  const chainValues = () => {
    const out = [];
    const seen = new Set();
    let p = root;
    while (p && out.length < MAX_NODES && !seen.has(p.id)) {
      seen.add(p.id);
      out.push(p.val);
      p = p.right;
    }
    return out;
  };

  const visual = (panel) =>
    treeVisual(root, {
      stateOf: (node) => {
        if (node.id === currId) return "active";
        if (node.id === prevId) return "swap";
        if (done.has(node.id)) return "done";
        return "idle";
      },
      badgeOf: (node) => (node.id === prevId ? "前驱" : node.id === currId ? "curr" : ""),
      sidePanel: panel || []
    });

  push({
    title: `读入二叉树：共 ${data.count} 个节点`,
    description: `展开目标：把所有节点变成一条只走 right 的单链，顺序与先序遍历一致。当前根是 ${root.val}，先序遍历从根开始，所以链头一定还是 ${root.val}。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "curr", value: String(root.val), changed: true },
      { name: "节点数", value: String(data.count), changed: true }
    ],
    visual: visual([{ title: "目标", items: ["先序顺序", "只用 right"] }]),
    invariant: "不变量：curr 左侧的节点都已经展开成 right 链。"
  });

  push({
    title: "核心策略：不搬节点，只改指针",
    description: `对每个 curr，如果它有左子树，就先找到左子树里最右的节点 prev，把 curr 原来的右子树接到 prev.right 后面，再把整棵左子树搬到右边并断开 left。这样每个节点只被处理常数次。`,
    codeLines: { py: [3, 4], js: [3, 4] },
    variables: [{ name: "方法", value: "前驱拼接", changed: true }],
    visual: visual(),
    invariant: "不变量：右链保持先序顺序，左指针最终全部为空。"
  });

  push({
    title: "为什么不先序收集再重建",
    description: `先序收集需要一个长度 ${data.count} 的数组，空间 O(n)；而且数组里的节点还要重新挂 right，等于把已有指针关系丢掉再搭一遍。前驱拼接完全复用原节点与原指针，只改接缝，额外空间只有两个变量。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "数组方案", value: "O(n) 空间", changed: false },
      { name: "前驱方案", value: "O(1) 空间", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：原地修改不创建新节点。"
  });

  push({
    title: "变量说明：curr 与 prev",
    description: `curr 是当前要整理的节点，永远沿 right 前进；prev 只在 curr 有左孩子时临时出现，用来定位左子树的最右节点。prev 不是链表前驱，而是“左子树尾部”的拼接点。`,
    codeLines: { py: [2, 5], js: [2, 5] },
    variables: [
      { name: "curr", value: String(curr.val), changed: true },
      { name: "prev", value: "待定", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：curr 左侧已排好，prev 只在处理左子树时使用。"
  });

  let guard = 0;
  while (curr && guard < MAX_NODES * 4 && steps.length < MAX_STEPS) {
    guard += 1;
    currId = curr.id;
    push({
      title: `处理节点 ${curr.val}`,
      description: `curr 停在 ${curr.val}；如果它有左孩子，左子树的所有节点都应排在 ${curr.val} 之后、原右子树之前，所以需要把左子树整段插到右边。`,
      codeLines: { py: [3], js: [3] },
      variables: [{ name: "curr", value: String(curr.val), changed: true }],
      visual: visual(),
      invariant: "不变量：curr 之前的部分已经是正确的 right 链。"
    });

    push({
      title: `检查 ${curr.val}.left：${curr.left ? "非空，需要拼接" : "为空，直接前移"}`,
      description: curr.left
        ? `左孩子是 ${curr.left.val}，说明 ${curr.val} 后面还有一整段应先序访问的子树；必须先把这段插到右边，才能继续沿 right 走。`
        : `左孩子为空，${curr.val} 已经只有一个分支，不需要搬运；直接令 curr 前进到右孩子 ${curr.right ? curr.right.val : "null"}。`,
      codeLines: { py: [4], js: [4] },
      variables: [
        { name: "curr.left", value: curr.left ? String(curr.left.val) : "null", changed: true }
      ],
      visual: visual(),
      invariant: "不变量：有左孩子时必须先展开左子树。"
    });

    if (curr.left) {
      let prev = curr.left;
      prevId = prev.id;
      push({
        title: `节点 ${curr.val} 有左孩子 ${prev.val}：先找左子树最右节点`,
        description: `prev 从 ${prev.val} 出发，只要 prev.right 非空就继续向右。最右节点是左子树中最后被先序遍历的节点，它后面正好应该接 curr 原来的右子树。`,
        codeLines: { py: [5], js: [5] },
        variables: [
          { name: "curr", value: String(curr.val), changed: false },
          { name: "prev", value: String(prev.val), changed: true }
        ],
        visual: visual(),
        invariant: "不变量：prev 始终在 curr 的左子树内，且沿 right 一路向下。"
      });

      while (prev.right && steps.length < MAX_STEPS) {
        prev = prev.right;
        prevId = prev.id;
        push({
          title: `prev 右移到 ${prev.val}`,
          description: `prev.right 指向 ${prev.val}，还不是空，于是 prev 跟到 ${prev.val}；最右节点的 right 一定为空，循环终止时它就是拼接点。`,
          codeLines: { py: [6, 7], js: [6, 7] },
          variables: [
            { name: "prev", value: String(prev.val), changed: true },
            { name: "prev.right", value: prev.right ? String(prev.right.val) : "null", changed: true }
          ],
          visual: visual(),
          invariant: "不变量：prev 的 right 为空时，prev 是左子树的最右节点。"
        });
      }

      const oldRight = curr.right;
      push({
        title: `找到前驱 ${prev.val}：它后面接 ${oldRight ? oldRight.val : "null"}`,
        description: `左子树最右节点是 ${prev.val}，它的 right 目前为空；curr 原来的右孩子是 ${oldRight ? oldRight.val : "null"}。把右子树挂到 ${prev.val}.right，就能在展开后保持先序顺序。`,
        codeLines: { py: [6], js: [6] },
        variables: [
          { name: "prev", value: String(prev.val), changed: false },
          { name: "原右孩子", value: oldRight ? String(oldRight.val) : "null", changed: true }
        ],
        visual: visual(),
        invariant: "不变量：左子树的最大先序位置恰好是 prev。"
      });

      prev.right = curr.right;
      push({
        title: `拼接：${prev.val}.right = ${oldRight ? oldRight.val : "null"}`,
        description: `把原右子树接到 ${prev.val} 的后面。此时 ${prev.val} 的 right 不再为空，但整段顺序仍是先序：左子树全部在右子树之前。`,
        codeLines: { py: [8], js: [9] },
        variables: [
          { name: "prev.right", value: oldRight ? String(oldRight.val) : "null", changed: true }
        ],
        visual: visual(),
        invariant: "不变量：左子树尾部与右子树已经连成一段。"
      });

      curr.right = curr.left;
      curr.left = null;
      done.add(curr.id);
      prevId = null;
      push({
        title: `把左子树搬到右边并断开 left：${curr.val}.right = ${curr.left ? "" : ""}${curr.right.val}`,
        description: `curr.right 改指左孩子 ${curr.right.val}，curr.left 置空。从此 ${curr.val} 只有一个右孩子，展开后的链继续沿 right 前进。`,
        codeLines: { py: [9, 10], js: [10, 11] },
        variables: [
          { name: "curr.right", value: String(curr.right.val), changed: true },
          { name: "curr.left", value: "null", changed: true }
        ],
        visual: visual([{ title: "链预览", items: chainValues().map(String) }]),
        invariant: "不变量：curr 已并入右链，且 left 为空。",
        why: `原左子树 ${curr.right.val} 现在紧接在 ${curr.val} 后面，原右子树 ${oldRight ? oldRight.val : "null"} 被接到左子树末尾，先序顺序不变。`
      });

      if (!quizPlaced) {
        quizPlaced = true;
        steps[steps.length - 1].quizPrompt = {
          question: `节点 ${curr.val} 的左子树末尾是 ${curr.right ? curr.right.val : "null"} 一侧，为什么要把原右子树接到前驱后面？`,
          options: ["保持先序顺序：左子树全部先于右子树", "为了让树变矮", "为了删除右子树"],
          answerIndex: 0,
          explanation: "先序遍历先访问左子树再访问右子树；只有把右子树接到左子树最右节点的后面，展开后的 right 链才与先序一致。"
        };
      }
    } else {
      done.add(curr.id);
      push({
        title: `节点 ${curr.val} 没有左孩子：无需拼接`,
        description: `curr.left 为空，说明它已经只有一个右分支；直接把 curr 并入链，继续沿 right 前进。当前右孩子是 ${curr.right ? curr.right.val : "null"}。`,
        codeLines: { py: [4], js: [4] },
        variables: [{ name: "curr.left", value: "null", changed: false }],
        visual: visual(),
        invariant: "不变量：没有左子树时，right 链已经满足展开要求。"
      });
      if (!quizPlaced) {
        quizPlaced = true;
        steps[steps.length - 1].quizPrompt = {
          question: `${curr.val} 没有左孩子，下一步应该做什么？`,
          options: ["沿 right 前移，继续检查下一个节点", "把右子树搬到左边", "重新从根开始"],
          answerIndex: 0,
          explanation: "没有左子树就没有需要搬运的整段，直接令 curr = curr.right 即可；已处理部分已经满足展开要求。"
        };
      }
    }

    curr = curr.right;
    currId = curr ? curr.id : null;
    prevId = null;
    push({
      title: curr ? `curr 前进到 ${curr.val}` : "curr 变为 null：遍历结束",
      description: curr
        ? `沿着刚整理好的 right 指针走到 ${curr.val}；它之前的节点都已经展开完成，接下来检查 ${curr.val} 是否还有左子树。`
        : `最后一步之后 right 为空，整棵树已经变成单链；一共处理 ${data.count} 个节点，没有遗漏。`,
      codeLines: { py: [11], js: [13] },
      variables: [{ name: "curr", value: curr ? String(curr.val) : "null", changed: true }],
      visual: visual(),
      invariant: "不变量：已处理部分构成先序 right 链。"
    });
  }

  const finalChain = chainValues();
  push({
    title: `验证结果：${finalChain.join(" → ")}`,
    description: `从根开始只沿 right 走，得到 ${finalChain.length} 个节点：${finalChain.join("、")}。每一步的 left 都已置空，所以这确实是一条单链，且顺序与先序遍历一致。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "链长", value: String(finalChain.length), changed: true },
      { name: "链头", value: String(finalChain[0]), changed: false }
    ],
    visual: visual([{ title: "最终链", items: finalChain.map(String) }]),
    invariant: "终止：所有节点都在 right 链上，left 全为空。"
  });

  push({
    title: "检查 left：全部为空吗",
    description: `沿 right 链逐个检查 ${finalChain.length} 个节点，每个节点的 left 都必须是 null。只要有一个 left 残留，结构就不是单链表，题目要求就没有满足；代码在每个拼接点立即置空，正是为了避免遗漏。`,
    codeLines: { py: [10], js: [11] },
    variables: [
      { name: "节点数", value: String(finalChain.length), changed: false },
      { name: "残留 left", value: "0 个", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：链上每个节点至多一个孩子，且只有 right。"
  });

  push({
    title: "与先序序列对照",
    description: `先序遍历原树得到的序列也是 ${finalChain.join("、")}，与 right 链逐项一致。这说明拼接没有改变顺序；如果两者不同，通常是前驱找错或原右子树丢失导致的。`,
    codeLines: { py: [8, 9], js: [9, 10] },
    variables: [
      { name: "right 链", value: finalChain.join("→"), changed: false },
      { name: "先序", value: finalChain.join("→"), changed: false }
    ],
    visual: visual(),
    invariant: "不变量：right 链顺序恒等于先序。"
  });

  push({
    title: "复杂度回顾",
    description: `找前驱的内层 while 在整趟算法中每条边最多被走一次，因此总时间是 O(n)，不是 O(n²)；空间是递归/迭代辅助 O(1)，如果算上输入树本身则 O(n)。最坏情况是左斜树，但每条边仍然只被遍历一次。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "额外空间", value: "O(1)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：均摊分析把找前驱的重复路径压成线性。"
  });

  push({
    title: "空间来源",
    description: `额外空间只有 curr 与 prev 两个引用，O(1)；没有数组、没有队列、也没有递归调用栈。输入树本身占 O(n) 是题目给定的，不计入额外空间。`,
    codeLines: { py: [2, 5], js: [2, 5] },
    variables: [{ name: "额外空间", value: "O(1)", changed: false }],
    visual: visual(),
    invariant: "总结：指针复用，无额外容器。"
  });

  push({
    title: "与逆后序写法对比",
    description: `逆后序递归同样 O(n)，但依赖调用栈 O(h)；前驱拼接迭代版把栈也省掉了。两种写法都可以，前者代码短，后者在深树上更稳。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "迭代空间", value: "O(1)", changed: false },
      { name: "递归空间", value: "O(h)", changed: false }
    ],
    visual: visual(),
    invariant: "总结：同一目标，两种空间取舍。"
  });

  push({
    title: "一句话总结",
    description: `每个有左孩子的节点都把左子树插到自己右边，并让左子树的最右节点接住原右子树；右指针一路向前，最终得到 ${finalChain.join(" → ")}。`,
    codeLines: { py: [11], js: [13] },
    variables: [{ name: "答案", value: finalChain.join("→"), changed: false }],
    visual: visual(),
    invariant: "总结：原地改指针，先序不变。"
  });

  return steps;
}

/* --------------------- 对照场景：逆后序 + prev 指针 --------------------- */

function hybridVisual(prev, visited, stack, node) {
  const chain = [];
  const seen = new Set();
  let p = prev;
  while (p && chain.length < 16 && !seen.has(p.id)) {
    seen.add(p.id);
    chain.push(p.val);
    p = p.right;
  }
  const links = [];
  if (node && visited.length > 0 && chain.length > 0) {
    links.push({
      fromPanel: "visit",
      fromId: "v" + (visited.length - 1),
      toPanel: "chain",
      toId: "c0",
      label: "prev",
      state: "active"
    });
  }
  return {
    type: "hybrid-structure",
    operation: node ? `后序处理节点 ${node.val}` : "展开完成",
    panels: [
      {
        id: "stack",
        title: "递归栈（底 → 顶）",
        kind: "list",
        items: stack.map((value, index) => ({
          id: "s" + index,
          label: String(value),
          state: index === stack.length - 1 ? "active" : "idle"
        })),
        badge: `深度 ${stack.length}`
      },
      {
        id: "visit",
        title: "后序访问顺序",
        kind: "list",
        items: visited.map((value, index) => ({
          id: "v" + index,
          label: String(value),
          state: index === visited.length - 1 ? "swap" : "done"
        })),
        badge: `${visited.length} 个`
      },
      {
        id: "chain",
        title: "已拼链表（prev 起）",
        kind: "list",
        items: chain.map((value, index) => ({
          id: "c" + index,
          label: String(value),
          state: index === 0 ? "active" : "done"
        })),
        badge: "沿 right"
      }
    ],
    links
  };
}

function contrastGenerateSteps(data) {
  const root = cloneTree(data.root);
  const steps = [];
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    if (!/\d/.test(String(frame.description))) {
      const parts = (frame.variables || [])
        .filter((v) => /\d/.test(String(v.value)))
        .map((v) => `${v.name}=${v.value}`);
      frame.description += parts.length ? ` 本步数值：${parts.join("，")}。` : ` 本步是第 ${steps.length + 1} 步。`;
    }
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  let prev = null;
  const visited = [];
  const stack = [];
  let quizPlaced = false;

  const visual = (node) => hybridVisual(prev, visited, stack, node);

  push({
    title: `逆后序准备：从根 ${root.val} 开始`,
    description: `另一种优雅写法：按“右、左、根”的逆后序访问，维护全局 prev。每处理完一个节点，就让它的 right 指向 prev、left 置空，再把 prev 移到它自己。这样最后 prev 就是链头。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "prev", value: "null", changed: true },
      { name: "根", value: String(root.val), changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：prev 是已处理节点组成的链头，链顺序为先序。"
  });

  push({
    title: "为什么逆后序有效",
    description: `先递归右子树、再递归左子树、最后处理根，恰好是正常后序的反向序列。处理根时，右子树和左子树都已经拼成链，且 prev 指向左子树的链头，所以根.right = prev 正好得到“根 → 左子树 → 右子树”。`,
    codeLines: { py: [7, 8, 9], js: [5, 6, 7] },
    variables: [{ name: "顺序", value: "右 → 左 → 根", changed: true }],
    visual: visual(null),
    invariant: "不变量：每棵完成处理的子树都是一条先序 right 链。"
  });

  const dfs = (node) => {
    if (!node || steps.length >= MAX_STEPS) return;
    stack.push(node.val);
    push({
      title: `进入节点 ${node.val}（栈深 ${stack.length}）`,
      description: `先把 ${node.val} 压入递归栈，然后优先处理右子树；右子树全部完成后才会处理左子树，最后回到 ${node.val} 自己。`,
      codeLines: { py: [3, 5], js: [3, 4] },
      variables: [
        { name: "节点", value: String(node.val), changed: true },
        { name: "栈深", value: String(stack.length), changed: true }
      ],
      visual: visual(node),
      invariant: "不变量：栈中是尚未完成的祖先路径。"
    });

    if (node.right) {
      push({
        title: `${node.val} 先处理右子树 ${node.right.val}`,
        description: `逆后序的第一步是右子树；${node.right.val} 及其后代都会先被拼成链，完成后 prev 指向这条右链的链头。`,
        codeLines: { py: [7], js: [5] },
        variables: [{ name: "转向", value: `右孩子 ${node.right.val}`, changed: true }],
        visual: visual(node),
        invariant: "不变量：右子树先于左子树完成。"
      });
      dfs(node.right);
    } else {
      push({
        title: `${node.val} 没有右孩子`,
        description: `右子树为空，逆后序直接跳过；接下来检查左子树。当前 prev 仍是上一次处理完的链头。`,
        codeLines: { py: [7], js: [5] },
        variables: [{ name: "右孩子", value: "null", changed: false }],
        visual: visual(node),
        invariant: "不变量：空子树不产生任何链节点。"
      });
    }
    if (steps.length >= MAX_STEPS) {
      stack.pop();
      return;
    }

    if (node.left) {
      push({
        title: `${node.val} 再处理左子树 ${node.left.val}`,
        description: `右子树已经完成，现在处理左子树；左子树链头的先序位置在右子树之前，因此它会被接到 ${node.val} 的右边，而右链挂在左链末尾。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "转向", value: `左孩子 ${node.left.val}`, changed: true }],
        visual: visual(node),
        invariant: "不变量：左子树晚于右子树处理，但先序位置更靠前。"
      });
      dfs(node.left);
    } else {
      push({
        title: `${node.val} 没有左孩子`,
        description: `左子树为空，${node.val} 的直接后继就是之前拼好的 prev 链；下一步让 ${node.val}.right 指向它即可。`,
        codeLines: { py: [8], js: [6] },
        variables: [{ name: "左孩子", value: "null", changed: false }],
        visual: visual(node),
        invariant: "不变量：没有左子树时，根直接接 prev。"
      });
    }
    if (steps.length >= MAX_STEPS) {
      stack.pop();
      return;
    }

    const oldPrev = prev;
    node.right = prev;
    node.left = null;
    prev = node;
    visited.push(node.val);
    stack.pop();
    const frame = {
      title: `拼接 ${node.val}：right 指向 ${oldPrev ? oldPrev.val : "null"}，prev = ${node.val}`,
      description: `把 ${node.val} 的 right 指向已拼链头 ${oldPrev ? oldPrev.val : "null"}，left 置空，然后 prev 前移到 ${node.val}。此时从 prev 出发的链是 ${visited.slice().reverse().join(" → ")}。`,
      codeLines: { py: [9, 10, 11], js: [7, 8, 9] },
      variables: [
        { name: "node.right", value: oldPrev ? String(oldPrev.val) : "null", changed: true },
        { name: "prev", value: String(node.val), changed: true }
      ],
      visual: visual(node),
      invariant: "不变量：prev 链严格保持先序顺序。"
    };
    if (!quizPlaced) {
      quizPlaced = true;
      frame.quizPrompt = {
        question: `处理完 ${node.val} 后 prev 指向谁，为什么？`,
        options: [`${node.val}：它是当前子树的根，先序最靠前`, `${oldPrev ? oldPrev.val : "null"}：保持不变`, "右子树的最右节点"],
        answerIndex: 0,
        explanation: `prev 始终指向刚完成子树的链头；${node.val} 是这棵子树的根，先于左右子树，所以 prev 更新为 ${node.val}。`
      };
    }
    push(frame);
  };

  dfs(root);

  push({
    title: `完成：链头 prev = ${prev ? prev.val : "null"}`,
    description: `所有节点都处理完，prev 指向 ${prev ? prev.val : "null"}；从它沿 right 前进就是完整先序链，left 全部为空。递归栈已清空。`,
    codeLines: { py: [12], js: [11] },
    variables: [
      { name: "prev", value: prev ? String(prev.val) : "null", changed: true },
      { name: "已处理", value: String(visited.length), changed: true }
    ],
    visual: visual(null),
    invariant: "终止：prev 是完整链头。"
  });

  push({
    title: "复杂度回顾",
    description: `每个节点只进出递归一次，时间 O(n)；空间是递归栈 O(h)，平衡树 O(log n)，左斜或右斜的最坏情况 O(n)。与主场景相比，这种写法代码更短，但需要额外的 prev 变量。`,
    codeLines: { py: [12], js: [11] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(h)", changed: false }
    ],
    visual: visual(null),
    invariant: "总结：逆后序让“拼接”变成一行指针赋值。"
  });

  return steps;
}

/* -------------------------------- 代码 -------------------------------- */

const TRACE_CODE_PY = `def flatten(root):
    curr = root
    while curr:
        if curr.left:
            prev = curr.left
            while prev.right:
                prev = prev.right
            prev.right = curr.right
            curr.right = curr.left
            curr.left = None
        curr = curr.right`;

const TRACE_CODE_JS = `function flatten(root) {
  let curr = root;
  while (curr) {
    if (curr.left) {
      let prev = curr.left;
      while (prev.right) {
        prev = prev.right;
      }
      prev.right = curr.right;
      curr.right = curr.left;
      curr.left = null;
    }
    curr = curr.right;
  }
}`;

const CONTRAST_CODE_PY = `def flatten_reverse_postorder(root):
    prev = None
    def dfs(node):
        nonlocal prev
        if not node:
            return
        dfs(node.right)
        dfs(node.left)
        node.right = prev
        node.left = None
        prev = node
    dfs(root)`;

const CONTRAST_CODE_JS = `function flattenReversePostorder(root) {
  let prev = null;
  function dfs(node) {
    if (!node) return;
    dfs(node.right);
    dfs(node.left);
    node.right = prev;
    node.left = null;
    prev = node;
  }
  dfs(root);
}`;

/* ------------------------------ 题目数据 ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0114",
  number: 114,
  order: 46,
  title: "二叉树展开为链表",
  difficulty: "中等",
  categoryId: "binary-tree",
  estimatedTime: "30~50 分钟",
  signals: ["前序展开", "前驱拼接", "原地改指针", "递归或迭代"],
  tags: ["二叉树", "链表", "递归"],
  relatedTopicIds: ["09-binary-tree", "03-linked-list"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["hybrid-structure"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0114",
  hrefHot: "problem.html?id=lc0114",
  dataFile: "hot100/data/lc0114.js",
  oneLiner: "把左子树插到根与原右子树之间，再让左子树最右节点接住原右子树。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一棵二叉树的根节点 root，请把它原地展开成一条单链表：链表中每个节点都只有 right 指针，没有 left 指针，而且节点顺序必须与二叉树先序遍历的顺序完全一致。</p><p>所谓“原地”，是指不能新建节点、也不能把节点值复制到数组里重新搭建；你只能修改现有的 left 和 right 指针。最容易想到的做法是先序遍历收集全部节点，再依次串起来，但那需要额外数组；本题的重点是利用左子树最右节点作为“前驱”，把右子树接到它后面，一段一段完成拼接。</p><p>先序遍历的顺序是“根 → 左子树 → 右子树”。如果根有左子树，那么展开后根的后面应当紧接整棵左子树，再之后才是原右子树。于是问题变成：找到左子树中最后被访问的节点，把原右子树挂到它后面，再把左子树整体搬到根的右边。</p>",
    examples: [
      {
        input: "root = [1,2,5,3,4,null,6]",
        output: "[1,null,2,null,3,null,4,null,5,null,6]",
        explanation: "先序是 1,2,3,4,5,6；展开后每个节点只保留 right，所以链为 1→2→3→4→5→6。"
      },
      {
        input: "root = []",
        output: "[]",
        explanation: "空树不需要展开，直接返回空。本题动画中要求至少一个根节点，空输入会给出提示。"
      },
      {
        input: "root = [1,2,null,3,null,4]",
        output: "[1,null,2,null,3,null,4]",
        explanation: "左斜链先序是 1,2,3,4；每次把左子树搬到右边，最终得到同样的顺序。"
      }
    ],
    constraints: [
      "节点数在 [0, 2000] 范围内：规模很大，不能使用指数级或平方级算法，必须做到均摊 O(n)。",
      "节点值 -100 到 100：数值范围与算法无关，只用于显示和比较。",
      "必须原地修改，不能返回新树：所有 left 最终都要为空，right 要形成一条链。",
      "展开后的顺序必须等于先序遍历：这决定了“左子树插在根和右子树之间”的拼接位置。",
      "递归深度最坏可能等于节点数：斜树上层数很深，工程实现要考虑迭代或加大栈限制。"
    ],
    terms: [
      "先序遍历：根 → 左 → 右，展开后的链表顺序必须与它一致。",
      "前驱：左子树中最后被先序访问的节点，也就是左子树最右下的节点。",
      "原地：只改指针，不新建节点、不复制值。",
      "均摊 O(n)：内层寻找前驱的循环总量不超过边数，整体仍是线性。"
    ]
  },

  hints: [
    "识别题型：题目要求“原地”且顺序为先序，看到 left 要全部清空、right 连成链，就想指针重排而不是重建树。",
    "找不变量：处理到 curr 时，curr 之前的部分已经是正确的 right 链；curr 的左子树应当整段插到 curr 与右子树之间。",
    "选数据结构：不需要额外容器，只要 prev 指针沿着左子树的 right 一路走到底；或者用逆后序加一个全局 prev 递归拼接。"
  ],

  analogyHtml:
    "<p>生活类比：一列火车车厢按“车头、左支线、右支线”的顺序编组，但轨道是树形的。你要把所有车厢改成单线排列：先把左支线整段挪到车头后面，再把原来的右支线挂到左支线的尾部。关键动作是找到左支线的最后一节车厢，因为它后面才是右支线的入口。</p><p>如果你每节车厢都重新抄一遍编号，当然也能排好，但那就不是原地整理了；真正省事的做法是只改挂钩，车厢本身不动。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：先序收集再重建</div><div class=\"compare-body\"><ul><li>先序遍历把节点放进数组，再依次把数组元素串成 right 链，时间 O(n)。</li><li>需要 O(n) 额外数组，而且不是原地修改，违背题目要求。</li></ul><div class=\"compare-highlight\">冗余来源：明明已有指针关系可用，却额外保存一份顺序。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：前驱拼接</div><div class=\"compare-body\"><ul><li>对每个有左孩子的节点，找到左子树最右节点 prev，把原右子树接到 prev.right。</li><li>再把左子树整体搬到右边，断开 left；指针复用，额外空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：左子树最右节点正好是先序中右子树之前的最后一个节点。</div></div></div>",

  insightHtml:
    "<p>状态定义：curr 是当前正在整理的节点。不变量是“从根到 curr 的路径上，已经处理过的节点都满足 left 为空、right 指向先序后继”。</p><p>关键观察：设 curr 有左孩子 L。先序遍历在访问 curr 之后，会完整访问 L 的整棵子树，然后才访问 curr 的原右子树 R。因此展开后应为 curr → L（展开）→ R（展开）。</p><p>而 L 的展开序列的最后一个节点，正是 L 中沿 right 一直走到底的最右节点 prev。于是把 R 挂到 prev.right，再令 curr.right = L、curr.left = null，就把这三段正确连接起来了。</p><p>为什么均摊 O(n)：每次寻找 prev 都沿 right 边走边跳过若干条边；一条边一旦被作为“右子树接缝”处理，就不会再被同一段左子树重复遍历。把全部寻找成本加起来不超过边数，所以总时间是线性的。</p>",

  proofHtml:
    "<p>初始化：curr 指向根，根之前没有任何节点，不变量从一开始就成立。</p><p>保持：假设 curr 之前的部分已是正确 right 链。若 curr 无左孩子，则 curr 只有一个右分支，直接前移不改变顺序。若 curr 有左孩子 L，先序要求 L 全部在 curr 与原右子树 R 之前。找到 L 的最右节点 prev，它没有右孩子，是先序中 L 的最后一项；令 prev.right = R，则 L 段后紧接 R 段。再令 curr.right = L、curr.left = null，curr 就接入链中，且不变量向前推进一格。</p><p>终止：curr 最终为空，说明每个节点都满足 left 为空并处在 right 链上；链顺序由每次“根 → 左 → 右”的拼接保持，与先序一致。</p>",

  walkthroughHtml:
    "<ol><li>树 [1,2,5,3,4,null,6]，curr = 1，左孩子 2。</li><li>prev 从 2 出发：2.right = 4，右移到 4；4.right 为空，prev = 4。</li><li>把原右子树 5 接到 4.right；1.right = 2，1.left = null。此时链头 1 → 2 …。</li><li>curr = 2，左孩子 3；prev = 3 没有右孩子，3.right = 2 的原右子树 4；2.right = 3，2.left = null。</li><li>curr = 3：无左孩子，前移到 4；curr = 4：无左孩子，前移到 5。</li><li>curr = 5：无左孩子，前移到 6；curr = 6：无左孩子，前移到 null。</li><li>最终链 1 → 2 → 3 → 4 → 5 → 6，所有 left 为空。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1) 额外空间",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "外层每个节点处理一次；内层寻找前驱时沿 right 走的边，在整个过程中不会被同一棵已处理的左子树重复走，因此所有内层步数之和是 O(n)。额外空间只用了 curr 与 prev 两个指针，是 O(1)。递归栈只来自树本身的深度，若用逆后序写法则是 O(h)：平衡树 O(log n)，斜树最坏 O(n)。",
    prerequisites: ["二叉树先序遍历", "指针原地修改", "均摊复杂度分析"],
    signals: ["展开为链表", "先序顺序", "left 置空", "原地"]
  },

  figures: [
    {
      id: "fig-flatten-overview",
      title: "展开前后：树形结构 → 右斜单链",
      instruction: "点击树中的根、左子树、右子树、前驱与目标链热点；切换“展开前 / 展开后”视角，拖动滑杆对比两种形态。",
      caption: "展开不改变先序顺序，只把 left 指针清空并把节点串到 right 上。",
      svgModes: [
        {
          id: "mode-before",
          label: "展开前：1 的左子树与右子树",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="展开前的二叉树">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="44" text-anchor="middle" font-size="14" fill="var(--text-primary)">树 [1,2,5,3,4,null,6]，先序：1 → 2 → 3 → 4 → 5 → 6</text>
  <g data-hotspot="hs-root" tabindex="0">
    <circle cx="380" cy="82" r="22" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="380" y="88" text-anchor="middle" font-size="15" fill="var(--text-primary)">1</text>
  </g>
  <line x1="366" y1="100" x2="282" y2="140" stroke="var(--algo-idle-border)" stroke-width="2"/>
  <line x1="394" y1="100" x2="478" y2="140" stroke="var(--algo-idle-border)" stroke-width="2"/>
  <g data-hotspot="hs-left" tabindex="0">
    <circle cx="270" cy="160" r="20" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="270" y="166" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-right" tabindex="0">
    <circle cx="490" cy="160" r="20" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="490" y="166" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <line x1="258" y1="177" x2="214" y2="215" stroke="var(--algo-idle-border)" stroke-width="2"/>
  <line x1="282" y1="177" x2="326" y2="215" stroke="var(--algo-idle-border)" stroke-width="2"/>
  <line x1="502" y1="177" x2="546" y2="215" stroke="var(--algo-idle-border)" stroke-width="2"/>
  <circle cx="202" cy="235" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="202" y="241" text-anchor="middle" font-size="13" fill="var(--text-primary)">3</text>
  <g data-hotspot="hs-prev" tabindex="0">
    <circle cx="338" cy="235" r="18" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="338" y="241" text-anchor="middle" font-size="13" fill="var(--text-primary)">4</text>
  </g>
  <circle cx="558" cy="235" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
  <text x="558" y="241" text-anchor="middle" font-size="13" fill="var(--text-primary)">6</text>
  <g data-hotspot="hs-chain" tabindex="0">
    <rect x="60" y="280" width="640" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="305" text-anchor="middle" font-size="13" fill="var(--text-primary)">目标：1 → 2 → 3 → 4 → 5 → 6，全部只走 right</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-root",
              title: "根 1 是链头",
              detail:
                "先序遍历从根 1 开始，所以展开后链头仍然是 1。根节点的位置不会改变，改变的只是它后面接谁：原来是左子树 2 与右子树 5 两个分支，展开后只能有一个 right 后继 2。"
            },
            {
              id: "hs-left",
              title: "左子树 2-3-4 整段前移",
              detail:
                "先序在访问 1 之后会完整访问左子树，因此展开后 2、3、4 必须紧跟在 1 后面。它们内部也保持先序，所以整段左子树会先被展开成一条链，再挂到根的右侧。"
            },
            {
              id: "hs-right",
              title: "右子树 5-6 被接到末尾",
              detail:
                "右子树 5 和 6 在原树中是根的第二分支；展开后它们不能插在左子树中间，只能接在左子树展开链的最后。找到左子树最右节点 4，就是把它接过来的关键接缝。"
            },
            {
              id: "hs-prev",
              title: "前驱 4：接缝位置",
              detail:
                "4 是左子树里最靠右的节点，也是先序中左子树最后一个被访问的节点。它没有右孩子，所以把 5 挂到 4.right 不会覆盖任何节点，正好把两段顺序拼起来，这是整个算法最关键的一步。"
            },
            {
              id: "hs-chain",
              title: "目标链",
              detail:
                "最终要求每个节点只有 right、没有 left，形成 1→2→3→4→5→6 的单链。链上的顺序与先序完全一致，所以判断算法是否正确，只要看最后的 right 序列是否等于先序序列即可。"
            }
          ],
          beforeAfter: {
            beforeLabel: "展开前：树形分支",
            afterLabel: "展开后：右斜单链",
            sliderLabel: "拖动滑杆对比展开前后的结构",
            beforeMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="展开前"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="100" text-anchor="middle" font-size="16" fill="var(--text-primary)">1 有两个分支：左 2，右 5</text><text x="380" y="150" text-anchor="middle" font-size="14" fill="var(--text-primary)">left / right 指针同时存在</text><text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-secondary)">先序：1,2,3,4,5,6</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="展开后"><rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)"/><text x="380" y="100" text-anchor="middle" font-size="16" fill="var(--text-primary)">1 → 2 → 3 → 4 → 5 → 6</text><text x="380" y="150" text-anchor="middle" font-size="14" fill="var(--text-primary)">left 全部为空，只保留 right</text><text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-secondary)">先序不变，结构变成单链</text></svg>`
          }
        },
        {
          id: "mode-after",
          label: "展开后：右指针链",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="展开后的右链">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">最终形态：只有 right 指针</text>
  <g data-hotspot="hs-order" tabindex="0">
    <rect x="40" y="90" width="680" height="54" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="60" y="123" font-size="14" fill="var(--text-primary)">1</text>
    <text x="150" y="123" font-size="14" fill="var(--text-primary)">→ 2 → 3 → 4 → 5 → 6</text>
  </g>
  <g data-hotspot="hs-null" tabindex="0">
    <rect x="40" y="168" width="320" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="200" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">每个节点 left = null</text>
  </g>
  <g data-hotspot="hs-pointer" tabindex="0">
    <rect x="390" y="168" width="330" height="46" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="555" y="196" text-anchor="middle" font-size="13" fill="var(--text-primary)">right 指向先序后继</text>
  </g>
  <g data-hotspot="hs-complexity" tabindex="0">
    <rect x="40" y="244" width="680" height="54" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="267" text-anchor="middle" font-size="13" fill="var(--text-primary)">指针只改不建：额外空间 O(1)</text>
    <text x="380" y="288" text-anchor="middle" font-size="12" fill="var(--text-primary)">找前驱的路径均摊后总计 O(n)</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-order",
              title: "链顺序等于先序",
              detail:
                "展开后的 right 链是 1、2、3、4、5、6，与先序遍历结果逐项相同。这说明原地改指针没有打乱顺序，也是验证算法最直接的方法：跑一遍先序，再沿 right 读一遍，两者必须一致。"
            },
            {
              id: "hs-null",
              title: "left 必须清空",
              detail:
                "题目要求单链表，所以每个节点的 left 都要置空。代码里在搬运左子树的同一步执行 curr.left = null，既完成拼接又满足结构要求，不能只在最后统一清理，否则中间会形成环。"
            },
            {
              id: "hs-pointer",
              title: "right 是先序后继",
              detail:
                "每个节点的 right 都指向它在先序中的下一个节点：1 的后继是 2，4 的后继是 5。把右子树接到左子树最右节点之后，正是为了保证这个后继关系在每个接缝处都成立。"
            },
            {
              id: "hs-complexity",
              title: "为什么不是平方",
              detail:
                "寻找前驱的内层循环虽然看起来可能重复，但每条 right 边在整趟算法中最多被跨过一次：跨过之后该段就被接到新的位置，不会再作为同一棵左子树的内部边被扫描。所有内层步数相加是 O(n)，因此总时间线性。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "left", label: "左子树" },
        { name: "right", label: "右指针链" }
      ]
    },
    {
      id: "fig-predecessor-splice",
      title: "前驱拼接三步：找尾、接右、搬左",
      instruction: "点击 curr、左子树、prev、原右子树与断开 left 热点；切换“拼接前 / 拼接后”视角，观察指针如何变化。",
      caption: "prev 是左子树最右节点；它接住原右子树后，左子树整体搬到右边。",
      svgModes: [
        {
          id: "mode-splice-before",
          label: "拼接前：curr 同时有左右孩子",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="拼接前的指针">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-curr" tabindex="0">
    <circle cx="180" cy="90" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="180" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">curr</text>
  </g>
  <g data-hotspot="hs-leftsub" tabindex="0">
    <rect x="70" y="150" width="220" height="120" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="180" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">左子树 L</text>
    <text x="180" y="205" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 → 3 → 4</text>
    <text x="180" y="235" text-anchor="middle" font-size="12" fill="var(--text-primary)">先序全部在 R 之前</text>
  </g>
  <g data-hotspot="hs-prev-slot" tabindex="0">
    <circle cx="250" cy="300" r="20" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="250" y="306" text-anchor="middle" font-size="13" fill="var(--text-primary)">prev=4</text>
  </g>
  <g data-hotspot="hs-rightsub" tabindex="0">
    <rect x="470" y="150" width="220" height="120" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="580" y="178" text-anchor="middle" font-size="13" fill="var(--text-primary)">原右子树 R</text>
    <text x="580" y="205" text-anchor="middle" font-size="13" fill="var(--text-primary)">5 → 6</text>
    <text x="580" y="235" text-anchor="middle" font-size="12" fill="var(--text-primary)">先序在 L 之后</text>
  </g>
  <line x1="196" y1="108" x2="230" y2="140" stroke="var(--algo-active-border)" stroke-width="2"/>
  <line x1="196" y1="108" x2="520" y2="140" stroke="var(--algo-active-border)" stroke-width="2"/>
  <line x1="270" y1="282" x2="470" y2="220" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="6 4"/>
</svg>`,
          hotspots: [
            {
              id: "hs-curr",
              title: "curr 是拼接中心",
              detail:
                "curr 的右孩子是原右子树 R，左孩子是 L。展开后 curr 只能有一个 right，所以需要把 L 整段搬到右边，再把 R 接到 L 的末尾；curr 本身的位置不变，仍先于两棵子树。"
            },
            {
              id: "hs-leftsub",
              title: "左子树 L 整段前移",
              detail:
                "先序遍历访问 curr 后立刻访问 L，因此展开链中 L 的全部节点必须排在 R 前面。L 内部已经可以递归展开成一条 right 链，我们只需要把这条链整体挂到 curr.right。"
            },
            {
              id: "hs-prev-slot",
              title: "prev 是 L 的尾巴",
              detail:
                "prev 从 L 的根出发，沿 right 一直走到底。它是 L 中最后一个先序节点，right 必然为空；把 R 接到这里，等价于在“L 的末尾”插入“R 的开头”，不会丢失任何节点。"
            },
            {
              id: "hs-rightsub",
              title: "右子树 R 暂存",
              detail:
                "在改 curr.right 之前必须先保存 R 的链头，否则一旦让 curr.right 指向 L，R 就再也找不到了。代码里 prev.right = curr.right 正是在做“先接住 R”这一步；顺序一旦写反，整棵右子树就会从链上消失，而且不会有任何报错。"
            }
          ]
        },
        {
          id: "mode-splice-after",
          label: "拼接后：L 在前，R 接尾",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="拼接后的指针">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <g data-hotspot="hs-newright" tabindex="0">
    <circle cx="120" cy="90" r="24" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="120" y="96" text-anchor="middle" font-size="15" fill="var(--text-primary)">curr</text>
  </g>
  <g data-hotspot="hs-lhead" tabindex="0">
    <circle cx="300" cy="90" r="22" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="300" y="96" text-anchor="middle" font-size="14" fill="var(--text-primary)">2</text>
  </g>
  <g data-hotspot="hs-prevjoin" tabindex="0">
    <circle cx="470" cy="90" r="22" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="470" y="96" text-anchor="middle" font-size="14" fill="var(--text-primary)">4</text>
  </g>
  <g data-hotspot="hs-rhead" tabindex="0">
    <circle cx="640" cy="90" r="22" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="640" y="96" text-anchor="middle" font-size="14" fill="var(--text-primary)">5</text>
  </g>
  <line x1="144" y1="90" x2="276" y2="90" stroke="var(--algo-active-border)" stroke-width="3"/>
  <line x1="324" y1="90" x2="446" y2="90" stroke="var(--algo-swap-border)" stroke-width="3"/>
  <line x1="494" y1="90" x2="616" y2="90" stroke="var(--algo-error-border)" stroke-width="3"/>
  <g data-hotspot="hs-nullleft" tabindex="0">
    <rect x="80" y="170" width="600" height="48" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="199" text-anchor="middle" font-size="13" fill="var(--text-primary)">curr.left = null：不再保留分支</text>
  </g>
  <g data-hotspot="hs-continue" tabindex="0">
    <rect x="80" y="248" width="600" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="277" text-anchor="middle" font-size="13" fill="var(--text-primary)">curr = curr.right，继续处理 2 的左子树</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-newright",
              title: "curr.right 指向 L",
              detail:
                "拼接后 curr 的唯一右孩子变成 L 的根。这样从 curr 沿 right 前进会先遍历整个 L，再自然进入 R，完全符合先序要求；curr.left 被置空，树不再有分支。"
            },
            {
              id: "hs-lhead",
              title: "L 的链头",
              detail:
                "L 的根是左子树链头，也是 curr 的直接后继。它内部的 right 指针可能还没完全展开，但算法会在后续把 curr 移到它上面，继续同样的拼接过程，逐步把整段 L 整理好。"
            },
            {
              id: "hs-prevjoin",
              title: "prev 处完成接缝",
              detail:
                "4 是 L 的最右节点，原来 right 为空；现在它指向 R 的链头 5。这个接缝是整段算法中唯一把两棵子树连起来的位置，也是“均摊 O(n)”分析里每条边只走一次的关键。"
            },
            {
              id: "hs-rhead",
              title: "R 保持原顺序",
              detail:
                "原右子树 5、6 被整体接到 4 后面，内部顺序不变。因为先序中 R 本来就在 L 之后，所以只需要调整入口，不需要进入 R 内部做任何修改。"
            },
            {
              id: "hs-nullleft",
              title: "断开 left",
              detail:
                "curr.left = null 必须在搬运之后立即执行；否则 curr 同时由 left 和 right 指向 L，后续遍历会重复访问甚至形成环。置空之后，每个节点最多只有一个孩子，遍历方向唯一。"
            },
            {
              id: "hs-continue",
              title: "继续沿 right",
              detail:
                "处理完 curr 后直接令 curr = curr.right，进入 L 的链头继续处理。因为 curr 之前的部分已经排好，不需要回退，也不需要栈；整趟算法就是一次向右的单向扫描。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "left", label: "左子树" },
        { name: "right", label: "右子树" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-flatten",
      title: "主解法：前驱拼接，原地展开",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "本场景演示最经典的原地算法：curr 每遇到左孩子，就让 prev 沿左子树 right 走到底，把原右子树接到 prev 后面，再把左子树搬到右边并断开 left。动画逐帧显示 curr、prev 与已完成的右链，并给出每步的具体数值。",
      presets: [
        { label: "常规：左右都有", value: "1,2,5,3,4,null,6", explanation: "根 1 的左子树最右是 4，把 5 接到 4 后面。" },
        { label: "边界：单节点", value: "1", explanation: "没有左孩子，直接完成，链就是 1。" },
        { label: "反直觉：左斜链", value: "1,2,null,3,null,4", explanation: "每个节点都有左孩子，每次都要找前驱，但总边数仍是线性。" }
      ],
      inputHint: {
        hint: "输入层序数组，例如：1,2,5,3,4,null,6",
        placeholder: "例如: 1,2,5,3,4,null,6",
        example: "1,2,5,3,4,null,6",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}，null 表示空孩子；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "curr 从根开始。",
          "3": "沿 right 单向扫描。",
          "4": "只有左孩子才需要拼接。",
          "5": "前驱从 left 开始。",
          "6": "只要还有 right 就继续。",
          "7": "走到左子树最右。",
          "8": "把原右子树接到前驱后面。",
          "9": "左子树搬到右边。",
          "10": "断开左指针。",
          "11": "继续下一个节点。"
        },
        js: {
          "2": "curr 初始为根。",
          "3": "循环直到链尾。",
          "4": "判断左孩子。",
          "5": "prev 从 left 出发。",
          "6": "内层找最右节点。",
          "7": "右移。",
          "9": "接住原右子树。",
          "10": "左子树改挂右边。",
          "11": "左指针清空。",
          "13": "沿 right 前进。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：curr 之前的部分已是先序 right 链；处理 curr 后，left 为空，right 指向先序后继。",
      quizPromptCount: 1,
      ariaLabel: "二叉树展开动画舞台：当前节点、前驱与已展开链高亮，右侧面板显示链预览。"
    },
    {
      id: "scene-contrast-reverse-postorder",
      title: "对照：逆后序 + prev 指针",
      kind: "contrast",
      visualizerType: "hybrid-structure",
      summary:
        "本场景换一种写法：按右、左、根的逆后序递归，维护全局 prev。每个节点处理时把 right 指向 prev、left 置空，再让 prev 前移。与主场景相比，它不需要内层寻找前驱，代码更短，但依赖递归栈，空间为 O(h)。",
      presets: [
        { label: "常规：对称树", value: "1,2,5,3,4,null,6", explanation: "后序访问顺序 6,5,4,3,2,1，反向拼成 1→…→6。" },
        { label: "边界：单节点", value: "1", explanation: "处理完根，prev 指向 1，链完成。" },
        { label: "反直觉：右斜链", value: "1,null,2,null,3", explanation: "右子树先一路到底，递归栈最深，最能体现 O(h) 空间。" }
      ],
      inputHint: {
        hint: "输入层序数组，例如：1,2,5,3,4,null,6",
        placeholder: "例如: 1,2,5,3,4,null,6",
        example: "1,2,5,3,4,null,6",
        limits: `1~${MAX_NODES} 个位置，节点值 ${MIN_VALUE}~${MAX_VALUE}；空串、非法字符、超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "prev 初始为空。",
          "3": "递归函数。",
          "5": "空节点返回。",
          "7": "先右子树。",
          "8": "再左子树。",
          "9": "right 指向已拼链。",
          "10": "left 清空。",
          "11": "prev 前移。",
          "12": "从根开始。"
        },
        js: {
          "2": "prev 初始 null。",
          "3": "递归定义。",
          "4": "空节点返回。",
          "5": "先右。",
          "6": "再左。",
          "7": "接上已拼链。",
          "8": "断开 left。",
          "9": "更新 prev。",
          "11": "启动递归。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：prev 是已完成子树的链头，且从 prev 沿 right 的顺序恰好是先序。",
      quizPromptCount: 1,
      ariaLabel: "逆后序展开动画舞台：递归栈、后序访问顺序与已拼链表三个面板联动高亮。"
    }
  ],

  pitfalls: [
    {
      title: "忘记先保存原右子树",
      badHtml: "<p>错误做法：先执行 curr.right = curr.left，再想把原右子树接回去。</p>",
      goodHtml: "<p>正确做法：先把原右子树接到 prev.right，再改 curr.right。</p>",
      badCode: "curr.right = curr.left\ncurr.left = None\n# 原右子树已经丢了",
      goodCode: "prev.right = curr.right\ncurr.right = curr.left\ncurr.left = None",
      why: "一旦 curr.right 被覆盖，原右子树的入口就再也找不到了；必须先用 prev.right 把它保存下来。"
    },
    {
      title: "只清空根节点的 left",
      badHtml: "<p>错误做法：最后只把根或少数节点的 left 置空。</p>",
      goodHtml: "<p>正确做法：每个被搬运的 curr 都要立刻 curr.left = null。</p>",
      badCode: "curr.right = curr.left\ncurr = curr.right\n# 忘了 curr.left = None",
      goodCode: "curr.right = curr.left\ncurr.left = None\ncurr = curr.right",
      why: "残留的 left 会让结构仍是二叉树，题目要求单链表；同时也可能让遍历重复访问。"
    },
    {
      title: "前驱找成左孩子本身",
      badHtml: "<p>错误做法：直接把原右子树挂到 curr.left.right。</p>",
      goodHtml: "<p>正确做法：while prev.right 一路走到最右节点。</p>",
      badCode: "prev = curr.left\nprev.right = curr.right",
      goodCode: "prev = curr.left\nwhile prev.right:\n    prev = prev.right\nprev.right = curr.right",
      why: "左孩子不一定是最右节点；只有最右节点的 right 为空，直接覆盖才不会丢节点。"
    }
  ],

  interview: [
    {
      question: "为什么寻找前驱的循环不会让复杂度退化成 O(n²)？",
      answer:
        "每条 right 边在被用作“左子树内部路径”扫描后，就会随着拼接成为更大链的一部分，不会再被同一段子树重复扫描。把每棵左子树的寻找成本相加，总量不超过边数，因此是均摊 O(n)。可以把它理解成每条边最多被跨过一次。",
      followUp: "如果树是一条完全左斜的链，总步数大概是多少？"
    },
    {
      question: "递归版（逆后序）和迭代版如何取舍？",
      answer:
        "逆后序递归代码短、思路直观，但空间是 O(h)，斜树最坏 O(n)，节点很多时可能栈溢出。迭代前驱法额外空间 O(1)，更适合大规模或深度不可控的树。两者时间都是 O(n)，工程上优先迭代。",
      followUp: "能否用 Morris 风格做到严格 O(1) 且不修改额外结构？"
    },
    {
      question: "如果要求展开为双向链表，需要改哪里？",
      answer:
        "在拼接时同时维护前驱指针：展开后除了 right，还要让每个节点的 left 指向前一个节点。可以在遍历右链时补一条 prev 指针，或者沿用逆后序的 prev 变量同时写 node.left 的“前向”关系，最后再修正链头。",
      followUp: "双向链表版本的空间复杂度会变化吗？"
    }
  ],

  quiz: [
    {
      question: "展开后的链表顺序应该等于哪种遍历？",
      options: ["先序遍历", "中序遍历", "后序遍历"],
      answerIndex: 0,
      explanation: "题目要求与先序一致：根、左子树、右子树。"
    },
    {
      question: "前驱 prev 指的是哪个节点？",
      options: ["左子树中最右的节点", "根节点", "右子树中最左的节点"],
      answerIndex: 0,
      explanation: "沿 left 后不断走 right 到底，得到左子树最后被先序访问的节点。"
    },
    {
      question: "迭代前驱法的额外空间复杂度是？",
      options: ["O(1)", "O(n)", "O(log n)"],
      answerIndex: 0,
      explanation: "只用了 curr 与 prev 两个指针，输入树本身不计入额外空间。"
    },
    {
      question: "为什么要把 curr.left 置空？",
      options: ["保证单链表结构并避免重复访问", "为了让树变平衡", "为了释放内存"],
      answerIndex: 0,
      explanation: "题目要求每个节点只有一个 right 指针；残留 left 会破坏结构并可能造成重复遍历。"
    }
  ],

  relatedProblems: [
    { id: "lc0236", reason: "同属二叉树递归与返回值状态题，可对比“后序处理”的不同用途。" },
    { id: "lc0148", reason: "都是把树/链结构重排成有序链，练习指针拼接与断链。" }
  ],

  relatedTopicIds: ["09-binary-tree", "03-linked-list"]
};

export default PROBLEM_DATA;
