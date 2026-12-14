/* ==========================================================================
   lc0155.js — LeetCode Hot 100 内容模块（最小栈）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：同步辅助栈；对照：差值编码单栈
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_OPS = 20;
const MAX_DEPTH = 16;
const MIN_VALUE = -1000;
const MAX_VALUE = 1000;

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "push -2; push 0; push -3; pop; getMin" 或 { ops: [...] }。
 * 空串、非法操作、超长、对空栈 pop/top/getMin 都返回温和中文错误，绝不抛异常。
 */
function parseLc0155Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入操作序列，例如：push -2; push 0; push -3; pop; getMin" };
    }
    let tokens = null;
    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (!Array.isArray(raw.ops)) {
        return { ok: false, error: "对象输入需要 ops 数组，例如 { ops: [\"push 1\", \"pop\", \"getMin\"] }。" };
      }
      tokens = raw.ops.map((item) => (typeof item === "string" ? item : isObjLike(item) ? `${item.op} ${item.value === undefined ? "" : item.value}` : String(item)));
    } else if (Array.isArray(raw)) {
      tokens = raw.map((item) => String(item));
    } else {
      const text = String(raw).trim();
      if (text === "") {
        return { ok: false, error: "输入不能为空，请按“操作; 操作; ...”书写，例如：push 1; pop; getMin" };
      }
      if (text.length > 500) {
        return { ok: false, error: `输入过长：最多 ${MAX_OPS} 个操作，请精简后再试。` };
      }
      tokens = text.split(/[;|\n]+/).map((part) => part.trim()).filter((part) => part !== "");
    }

    function isObjLike(value) {
      return value !== null && typeof value === "object" && !Array.isArray(value);
    }

    if (!Array.isArray(tokens) || tokens.length === 0) {
      return { ok: false, error: "没有解析到任何操作，请至少输入 1 个操作。" };
    }
    if (tokens.length > MAX_OPS) {
      return { ok: false, error: `操作数 ${tokens.length} 超过演示上限 ${MAX_OPS}。` };
    }

    const ops = [];
    let depth = 0;
    let pushCount = 0;
    for (let idx = 0; idx < tokens.length; idx += 1) {
      const token = tokens[idx].trim().replace(/：/g, ":");
      if (token === "") continue;
      const pieces = token.split(/[\s:]+/).filter((piece) => piece !== "");
      const name = (pieces[0] || "").toLowerCase();
      if (name === "push") {
        if (pieces.length !== 2 || !/^-?\d+$/.test(pieces[1])) {
          return { ok: false, error: `第 ${idx + 1} 个操作“${token}”格式错误：push 需要一个整数，例如 push -2。` };
        }
        const value = Number(pieces[1]);
        if (!Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
          return { ok: false, error: `第 ${idx + 1} 个操作：push 的值必须是 ${MIN_VALUE}~${MAX_VALUE} 之间的整数。` };
        }
        depth += 1;
        if (depth > MAX_DEPTH) {
          return { ok: false, error: `第 ${idx + 1} 个操作后栈深 ${depth}，超过演示上限 ${MAX_DEPTH}。` };
        }
        pushCount += 1;
        ops.push({ type: "push", value });
      } else if (name === "pop") {
        if (pieces.length !== 1) {
          return { ok: false, error: `第 ${idx + 1} 个操作“${token}”格式错误：pop 不接受参数。` };
        }
        if (depth === 0) {
          return { ok: false, error: `第 ${idx + 1} 个操作 pop 时栈为空，请先 push。` };
        }
        depth -= 1;
        ops.push({ type: "pop" });
      } else if (name === "top" || name === "peek") {
        if (pieces.length !== 1) {
          return { ok: false, error: `第 ${idx + 1} 个操作“${token}”格式错误：top 不接受参数。` };
        }
        if (depth === 0) {
          return { ok: false, error: `第 ${idx + 1} 个操作 top 时栈为空，请先 push。` };
        }
        ops.push({ type: "top" });
      } else if (name === "getmin" || name === "min") {
        if (pieces.length !== 1) {
          return { ok: false, error: `第 ${idx + 1} 个操作“${token}”格式错误：getMin 不接受参数。` };
        }
        if (depth === 0) {
          return { ok: false, error: `第 ${idx + 1} 个操作 getMin 时栈为空，请先 push。` };
        }
        ops.push({ type: "getMin" });
      } else {
        return { ok: false, error: `第 ${idx + 1} 个操作“${token}”无法识别，只支持 push/pop/top/getMin。` };
      }
    }
    if (ops.length === 0) {
      return { ok: false, error: "没有解析到任何操作，请至少输入 1 个操作。" };
    }
    if (pushCount === 0) {
      return { ok: false, error: "至少需要 1 次 push，否则没有元素可以演示。" };
    }
    return { ok: true, data: { ops } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请按“push 1; pop; getMin”书写。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** stack-queue 载荷：主栈 + 辅助栈（或差值栈）双容器。 */
function dualStackVisual(main, aux, opts) {
  const o = opts || {};
  return {
    type: "stack-queue",
    inputArray: {
      items: (o.ops || []).map((op, idx) => ({
        value: op.label,
        state: idx === o.opIndex ? "active" : idx < o.opIndex ? "done" : "idle"
      })),
      pointers: o.opIndex >= 0 && o.opIndex < (o.ops || []).length ? [{ name: "op", index: o.opIndex, color: "a" }] : []
    },
    containers: [
      {
        title: o.mainTitle || "主栈：保存全部元素",
        kind: "stack",
        items: main.map((value, slot) => ({ value, state: slot === main.length - 1 ? "active" : "idle" })),
        capacity: Math.max(4, o.capacity || 4)
      },
      {
        title: o.auxTitle || "辅助栈：栈顶是当前最小值",
        kind: "stack",
        items: aux.map((value, slot) => ({ value, state: slot === aux.length - 1 ? "swap" : "idle" })),
        capacity: Math.max(4, o.capacity || 4)
      }
    ]
  };
}

/** array 载荷：把差值栈画成数组，并显示当前最小值。 */
function diffArrayVisual(diffs, opts) {
  const o = opts || {};
  const items = diffs.map((value, idx) => ({
    value: String(value),
    state: idx === diffs.length - 1 ? "active" : "done",
    label: `d[${idx}]`
  }));
  const pointers = diffs.length ? [{ name: "栈顶", index: diffs.length - 1, color: "c" }] : [];
  return {
    type: "array",
    items,
    pointers,
    auxRows: [
      { title: "min", items: [o.min === null || o.min === undefined ? "空" : String(o.min)] },
      { title: "真实栈", items: o.real && o.real.length ? o.real.map((v) => String(v)) : ["空"] },
      { title: "操作", items: [o.note || "等待操作"] }
    ]
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const ops = data.ops;
  const steps = [];
  const main = [];
  const aux = [];
  let opIndex = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const labeled = ops.map((op, idx) => ({
    label: op.type === "push" ? `push ${op.value}` : op.type,
    op,
    idx
  }));

  push({
    title: `初始化：共 ${ops.length} 个操作，两个空栈`,
    description: `MinStack 维护主栈与辅助栈：主栈保存所有元素，辅助栈的栈顶始终是当前最小值。${ops.length} 个操作依次执行，每个操作都要同步两个栈。`,
    codeLines: { py: [3, 4], js: [2, 3] },
    variables: [
      { name: "主栈", value: "空", changed: true },
      { name: "辅助栈", value: "空", changed: true }
    ],
    visual: dualStackVisual(main, aux, { ops: labeled, opIndex: -1 }),
    invariant: "不变量：辅助栈栈顶等于主栈所有元素的最小值。"
  });

  for (opIndex = 0; opIndex < ops.length; opIndex += 1) {
    const op = ops[opIndex];
    if (op.type === "push") {
      main.push(op.value);
      const prevMin = aux.length ? aux[aux.length - 1] : null;
      const nextMin = prevMin === null ? op.value : Math.min(prevMin, op.value);
      aux.push(nextMin);
      push({
        title: `push ${op.value}：主栈深度 ${main.length}`,
        description: `把 ${op.value} 压入主栈；主栈自底向上变为 [${main.join(", ")}]。`,
        codeLines: { py: [7], js: [6] },
        variables: [
          { name: "主栈", value: `[${main.join(", ")}]`, changed: true },
          { name: "深度", value: String(main.length), changed: true }
        ],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "主栈只负责保存元素，顺序遵循后进先出。"
      });
      push({
        title: `辅助栈压入 ${nextMin}：${prevMin === null ? "第一个元素直接成为最小值" : `${op.value} 与旧最小值 ${prevMin} 取较小者`}`,
        description: `辅助栈记录每个深度对应的最小值：旧栈顶是 ${prevMin === null ? "空" : prevMin}，新元素是 ${op.value}，所以压入 ${nextMin}。这样 getMin 永远只看栈顶。`,
        codeLines: { py: [8, 9, 10, 11, 12], js: [7, 8, 9, 10, 11] },
        variables: [
          { name: "辅助栈", value: `[${aux.join(", ")}]`, changed: true },
          { name: "当前最小", value: String(nextMin), changed: true }
        ],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "不变量：辅助栈栈顶等于当前最小值。",
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `push ${op.value} 之后，辅助栈应该压入什么？`,
              options: [`${nextMin}（当前最小值）`, `${op.value}（新元素本身）`, "什么都不压"],
              answerIndex: 0,
              explanation: `辅助栈要与主栈等深，并且栈顶始终是当前最小值；所以压入 ${nextMin}，而不是盲目压入新元素。`
            }
      });
      quizPlaced = true;
    } else if (op.type === "pop") {
      const popped = main.pop();
      const poppedMin = aux.pop();
      push({
        title: `pop：主栈弹出 ${popped}，深度 ${main.length}`,
        description: `主栈栈顶 ${popped} 被移除，剩余 [${main.length ? main.join(", ") : "空"}]；辅助栈必须同步弹出一个，才能保持等深。`,
        codeLines: { py: [15, 16], js: [14, 15] },
        variables: [
          { name: "弹出", value: String(popped), changed: true },
          { name: "主栈", value: main.length ? `[${main.join(", ")}]` : "空", changed: true }
        ],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "主栈与辅助栈深度必须始终相同。"
      });
      push({
        title: `辅助栈同步弹出 ${poppedMin}：新栈顶 ${aux.length ? aux[aux.length - 1] : "空"}`,
        description: `辅助栈弹出的 ${poppedMin} 是刚才深度对应的最小值；弹出后栈顶 ${aux.length ? `${aux[aux.length - 1]} 成为新的最小值` : "为空，说明主栈也空了"}。`,
        codeLines: { py: [17], js: [16] },
        variables: [
          { name: "辅助栈", value: aux.length ? `[${aux.join(", ")}]` : "空", changed: true },
          { name: "当前最小", value: aux.length ? String(aux[aux.length - 1]) : "无", changed: true }
        ],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "不变量：弹出后辅助栈栈顶仍是剩余元素的最小值。"
      });
    } else if (op.type === "top") {
      const value = main[main.length - 1];
      push({
        title: `top：返回主栈栈顶 ${value}`,
        description: `top 只看主栈最后一个元素 ${value}，深度 ${main.length}；它不改变任何栈，只读不写。`,
        codeLines: { py: [18], js: [16] },
        variables: [{ name: "返回值", value: String(value), changed: true }],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "top 不破坏不变量。"
      });
    } else {
      const value = aux[aux.length - 1];
      push({
        title: `getMin：返回辅助栈栈顶 ${value}`,
        description: `最小值直接读辅助栈栈顶 ${value}，不需要遍历主栈；这就是用 O(n) 额外空间换来 O(1) 查询的核心。`,
        codeLines: { py: [21], js: [19] },
        variables: [{ name: "返回值", value: String(value), changed: true }],
        visual: dualStackVisual(main, aux, { ops: labeled, opIndex }),
        invariant: "getMin 不破坏不变量。"
      });
    }
  }

  push({
    title: `全部操作完成：主栈深度 ${main.length}，最小值 ${aux.length ? aux[aux.length - 1] : "无"}`,
    description: `共执行 ${ops.length} 个操作；两个栈始终等深，辅助栈栈顶 ${aux.length ? aux[aux.length - 1] : "空"} 就是当前所有元素的最小值。`,
    codeLines: { py: [21], js: [19] },
    variables: [
      { name: "主栈", value: main.length ? `[${main.join(", ")}]` : "空", changed: false },
      { name: "最小", value: aux.length ? String(aux[aux.length - 1]) : "无", changed: true }
    ],
    visual: dualStackVisual(main, aux, { ops: labeled, opIndex: ops.length - 1 }),
    invariant: "终止：所有操作完成，不变量仍然成立。"
  });

  push({
    title: "复杂度回顾",
    description: `push、pop、top、getMin 都是 O(1)；主栈与辅助栈最多各存 ${MAX_DEPTH} 个元素，空间 O(n)。n=${ops.length} 个操作总时间 O(n)，每个操作只做常数次栈操作。`,
    codeLines: { py: [7, 14, 18, 21], js: [6, 12, 16, 19] },
    variables: [
      { name: "单次操作", value: "O(1)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: dualStackVisual(main, aux, { ops: labeled, opIndex: ops.length - 1 }),
    invariant: "常数时间来自“辅助栈预先存好答案”。"
  });

  const reviews = [
    {
      title: "复盘：为什么辅助栈要等深",
      description: `主栈每压一个元素，辅助栈也压一个当前最小值；主栈每弹一个，辅助栈也弹一个。等深保证栈顶一一对应，n=${ops.length} 个操作后仍然同步。`,
      codeLines: { py: [7, 8], js: [6, 7] },
      variables: [{ name: "深度关系", value: "始终相等", changed: false }]
    },
    {
      title: "复盘：为什么不只存更小的元素",
      description: `如果辅助栈只在遇到更小值时压入，弹出时就要判断弹出的值是否等于辅助栈顶，逻辑更绕；等深写法用一点空间换来无条件同步，n=${ops.length} 时更不易错。`,
      codeLines: { py: [11, 12], js: [10, 11] },
      variables: [{ name: "空间换简洁", value: "等深辅助栈", changed: false }]
    },
    {
      title: "复盘：重复最小值",
      description: `连续 push 两个相同最小值时，辅助栈会存两份；pop 掉一份后栈顶仍是同一个最小值，不会误判为空。若用严格小于，第二次就不存，弹栈后可能丢失最小值。n=${ops.length} 次操作都可能触发。`,
      codeLines: { py: [8, 9], js: [7, 8] },
      variables: [{ name: "比较符号", value: "≤ 而不是 <", changed: false }]
    },
    {
      title: "复盘：pop 的顺序",
      description: `先弹主栈再弹辅助栈，或反过来都不影响结果，但两者必须都执行；忘记任何一个都会让深度不一致，后续 getMin 全部错位。n=${ops.length} 个操作里只要有一次遗漏就会出错。`,
      codeLines: { py: [13, 14, 15], js: [11, 12, 13] },
      variables: [{ name: "同步", value: "两个都要弹", changed: false }]
    },
    {
      title: "复盘：getMin 为什么 O(1)",
      description: `最小值已经在辅助栈顶“预先算好”，查询只是读一个数组下标；代价是 push 和 pop 时多维护一个栈，总空间翻倍但仍是 O(n)，n=${ops.length} 时查询次数越多越划算。`,
      codeLines: { py: [21], js: [19] },
      variables: [{ name: "查询", value: "O(1)", changed: false }]
    },
    {
      title: "复盘：面试中的追问",
      description: `常见追问是“能否只用一个栈”或“如何把空间降到 O(1)”，答案分别是差值编码与“存差值 + 维护 min”；n=${ops.length} 的规模下两种写法都能演示。`,
      codeLines: { py: [3, 4], js: [2, 3] },
      variables: [{ name: "追问", value: "差值编码", changed: false }]
    },
    {
      title: "复盘：push 的比较符号",
      description: `辅助栈压入 min(旧栈顶, 新值)，等价的写法是“新值不大于旧栈顶时压新值，否则压旧值”；使用小于等于而不是严格小于，才能正确处理重复最小值。n=${ops.length} 时这个细节最容易被忽略。`,
      codeLines: { py: [8, 9], js: [7, 8] },
      variables: [{ name: "符号", value: "≤", changed: false }]
    },
    {
      title: "复盘：top 与 getMin 的分工",
      description: `top 读主栈顶，getMin 读辅助栈顶；两者都不修改结构。n=${ops.length} 的操作里如果把它们写反，只有恰好栈顶等于最小值时才会碰巧正确，调试起来非常隐蔽。`,
      codeLines: { py: [18, 21], js: [16, 19] },
      variables: [{ name: "分工", value: "top 主栈 / getMin 辅助", changed: false }]
    },
    {
      title: "复盘：空栈保护",
      description: `工程实现里 pop、top、getMin 都要先判空；本演示的输入解析会模拟栈状态，遇到空栈调用直接报中文错误，n=${ops.length} 个操作不会让动画中途崩溃。`,
      codeLines: { py: [14, 15], js: [12, 13] },
      variables: [{ name: "保护", value: "判空", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: dualStackVisual(main, aux, { ops: labeled, opIndex: ops.length - 1 }),
      invariant: "复盘不变量：辅助栈栈顶始终是当前最小值。"
    });
  }

  return steps;
}

/* ------------------------------ 对照：差值编码单栈 ------------------------------ */

function contrastGenerateSteps(data) {
  const ops = data.ops;
  const steps = [];
  const diffs = [];
  const real = [];
  let minVal = null;
  let opIndex = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const labeled = ops.map((op, idx) => ({
    label: op.type === "push" ? `push ${op.value}` : op.type,
    op,
    idx
  }));

  push({
    title: `差值编码：只用一个栈 + 一个 min 变量（${ops.length} 个操作）`,
    description: `栈里不存真实值，而存“当前值与当时最小值的差” diff，另用一个变量 min 记录当前最小值。n=${ops.length} 个操作下，空间从双栈降为单栈，代价是 top 与 pop 需要反推。`,
    codeLines: { py: [3, 4], js: [2, 3] },
    variables: [
      { name: "差值栈", value: "空", changed: true },
      { name: "min", value: "无", changed: true }
    ],
    visual: diffArrayVisual(diffs, { min: minVal, real, note: "初始化" }),
    invariant: "不变量：min 是真实栈中的最小值，栈中 diff 可反推真实值。"
  });

  for (opIndex = 0; opIndex < ops.length; opIndex += 1) {
    const op = ops[opIndex];
    if (op.type === "push") {
      if (diffs.length === 0) {
        minVal = op.value;
        diffs.push(0);
        real.push(op.value);
        push({
          title: `push ${op.value}：空栈，min=${minVal}，diff=0`,
          description: `第一个元素没有可比较的旧最小值，直接令 min=${op.value}，差值存 0；真实栈变为 [${real.join(", ")}]。`,
          codeLines: { py: [7, 8, 9], js: [5, 6, 7] },
          variables: [
            { name: "min", value: String(minVal), changed: true },
            { name: "diff", value: "0", changed: true }
          ],
          visual: diffArrayVisual(diffs, { min: minVal, real, note: "首个元素" }),
          invariant: "不变量：diff=0 表示当前值就是最小值。",
          quizPrompt: quizPlaced
            ? undefined
            : {
                question: `空栈时 push ${op.value}，min 和 diff 应该怎么设？`,
                options: [`min = ${op.value}，diff = 0`, `min = 0，diff = ${op.value}`, "min 和 diff 都留空"],
                answerIndex: 0,
                explanation: `第一个元素没有旧最小值可比较，直接让 min 等于 ${op.value}，差值存 0；这样 top 用 min + diff 也能得到 ${op.value}。`
              }
        });
        quizPlaced = true;
      } else {
        const diff = op.value - minVal;
        const oldMin = minVal;
        if (diff < 0) minVal = op.value;
        diffs.push(diff);
        real.push(op.value);
        push({
          title: `push ${op.value}：diff = ${op.value} - ${oldMin} = ${diff}${diff < 0 ? `，更新 min=${minVal}` : `，min 保持 ${minVal}`}`,
          description:
            diff < 0
              ? `差值 ${diff} 为负，说明新元素比旧最小值 ${oldMin} 更小；把 min 更新为 ${op.value}，栈里存 ${diff}，弹出时用 min - diff 就能还原旧最小值。`
              : `差值 ${diff} 非负，说明新元素不小于最小值 ${oldMin}；min 不变，栈里存 ${diff}，top 时用 min + diff 还原真实值。`,
          codeLines: { py: [11, 12, 13, 14], js: [9, 10, 11, 12] },
          variables: [
            { name: "diff", value: String(diff), changed: true },
            { name: "min", value: String(minVal), changed: diff < 0 }
          ],
          visual: diffArrayVisual(diffs, { min: minVal, real, note: `push ${op.value}` }),
          invariant: "不变量：min 仍是真实栈最小值。",
          quizPrompt: quizPlaced
            ? undefined
            : {
                question: `push ${op.value} 得到 diff=${diff}，${diff < 0 ? "min 应该怎么变？" : "min 应该怎么变？"}`,
                options: diff < 0 ? [`min = ${op.value}（更新为新元素）`, `min 保持 ${oldMin}`, "min 清空"] : [`min 保持 ${oldMin}`, `min = ${op.value}`, "min 清空"],
                answerIndex: diff < 0 ? 0 : 0,
                explanation: diff < 0
                  ? `差值为负说明新元素更小，min 更新为 ${op.value}；否则后续 top 和 pop 都无法还原。`
                  : `差值非负说明最小值没变，min 保持 ${oldMin}，栈里只记录相对差距。`
              }
        });
      }
      quizPlaced = true;
    } else if (op.type === "pop") {
      const diff = diffs.pop();
      const poppedReal = real.pop();
      const wasMin = diff < 0;
      const oldMin = minVal;
      if (wasMin) minVal = minVal - diff;
      push({
        title: `pop：diff=${diff}，真实值 ${poppedReal}${wasMin ? `，min 从 ${oldMin} 还原为 ${minVal}` : `，min 保持 ${minVal}`}`,
        description: wasMin
          ? `弹出的是最小值 ${poppedReal}，diff=${diff} 为负；用 min - diff = ${oldMin} - (${diff}) 还原出旧最小值 ${minVal}。`
          : `弹出的 ${poppedReal} 不是最小值，diff=${diff} 非负；min 保持 ${minVal} 不变。`,
        codeLines: { py: [17, 18, 19, 20, 21], js: [15, 16, 17, 18] },
        variables: [
          { name: "弹出 diff", value: String(diff), changed: true },
          { name: "min", value: String(minVal), changed: wasMin }
        ],
        visual: diffArrayVisual(diffs, { min: minVal, real, note: "pop" }),
        invariant: "不变量：还原后 min 仍是剩余真实元素的最小值。"
      });
    } else if (op.type === "top") {
      const diff = diffs[diffs.length - 1];
      const value = diff < 0 ? minVal : minVal + diff;
      push({
        title: `top：diff=${diff}${diff < 0 ? `，说明栈顶就是 min=${minVal}` : `，真实值 = min + diff = ${value}`}`,
        description: `栈顶差值 ${diff} 需要反推：若为负，栈顶就是当前最小值；若非负，真实值等于 min 加差值，得到 ${value}。`,
        codeLines: { py: [23, 24], js: [20, 21] },
        variables: [{ name: "返回值", value: String(value), changed: true }],
        visual: diffArrayVisual(diffs, { min: minVal, real, note: "top" }),
        invariant: "top 不改变结构。"
      });
    } else {
      push({
        title: `getMin：直接返回 min=${minVal}`,
        description: `最小值保存在变量里，查询只需读一次，和双栈写法同样是 O(1)。`,
        codeLines: { py: [27], js: [24] },
        variables: [{ name: "返回值", value: String(minVal), changed: true }],
        visual: diffArrayVisual(diffs, { min: minVal, real, note: "getMin" }),
        invariant: "getMin 不改变结构。"
      });
    }
  }

  push({
    title: `结束：差值栈 [${diffs.join(", ")}]，min=${minVal === null ? "无" : minVal}`,
    description: `共 ${ops.length} 个操作完成；真实栈为 [${real.join(", ")}]，min 变量 ${minVal === null ? "为空" : `等于 ${minVal}`}，与双栈写法的辅助栈顶一致。`,
    codeLines: { py: [27], js: [24] },
    variables: [
      { name: "差值栈", value: diffs.length ? `[${diffs.join(", ")}]` : "空", changed: false },
      { name: "min", value: minVal === null ? "无" : String(minVal), changed: true }
    ],
    visual: diffArrayVisual(diffs, { min: minVal, real, note: "结束" }),
    invariant: "终止：所有操作完成，不变量成立。"
  });

  push({
    title: "复杂度回顾",
    description: `单次 push/pop/top/getMin 都是 O(1)，但 push/pop 多了差值与还原运算；空间只用一个栈，最坏仍是 O(n)（栈深 n）。与双栈相比节省一个数组。`,
    codeLines: { py: [13, 18], js: [11, 16] },
    variables: [
      { name: "空间", value: "单栈 O(n)", changed: false },
      { name: "时间", value: "O(1) 每次", changed: false }
    ],
    visual: diffArrayVisual(diffs, { min: minVal, real, note: "复杂度" }),
    invariant: "常数时间不变，额外空间减半（常数意义下）。"
  });

  const reviews = [
    {
      title: "复盘：差值编码的核心等式",
      description: `栈里存 diff = value - min，且 min 始终是最小值；于是 value = min + diff（非负）或 value = min（负）。n=${ops.length} 时所有操作都围绕这一等式。`,
      codeLines: { py: [13, 24], js: [11, 21] },
      variables: [{ name: "核心", value: "value = min + diff", changed: false }]
    },
    {
      title: "复盘：为什么负差值要更新 min",
      description: `diff 为负意味着新元素比旧最小值还小，必须让它成为新的 min；否则 getMin 会返回旧值，top 也无法还原真实栈顶。`,
      codeLines: { py: [14], js: [12] },
      variables: [{ name: "触发条件", value: "diff < 0", changed: false }]
    },
    {
      title: "复盘：pop 的还原方向",
      description: `弹出一个负差值时，当前 min 正是被弹出的元素，旧最小值等于 min - diff；弹出一个非负差值时 min 不变。n=${ops.length} 时只需一个分支。`,
      codeLines: { py: [19, 20], js: [17, 18] },
      variables: [{ name: "还原", value: "min = min - diff", changed: false }]
    },
    {
      title: "复盘：差值编码的缺点",
      description: `top 与 pop 都要反推，代码不如双栈直观；极端值下差值可能溢出（本题范围 -1000~1000 不会）。n=${ops.length} 时教学演示够用，工程上要评估数值范围。`,
      codeLines: { py: [24], js: [21] },
      variables: [{ name: "风险", value: "数值范围", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 8) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: diffArrayVisual(diffs, { min: minVal, real, note: "复盘" }),
      invariant: "复盘不变量：min 与差值栈共同决定真实栈。"
    });
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0155",
  number: 155,
  order: 70,
  title: "最小栈",
  difficulty: "中等",
  categoryId: "stack",
  estimatedTime: "30~50 分钟",
  signals: ["O(1) 取最小", "辅助栈", "差值编码", "同步压入"],
  tags: ["栈", "设计", "最小值"],
  relatedTopicIds: ["04-stack-queue"],
  primaryVisualizer: "stack-queue",
  secondaryVisualizers: ["array"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0155",
  hrefHot: "problem.html?id=lc0155",
  dataFile: "hot100/data/lc0155.js",
  oneLiner: "再开一个辅助栈，和主栈同步压弹，栈顶永远存当前最小值：所有操作 O(1)。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：设计一个支持 push、pop、top 和 getMin 的栈，并且要求四个操作都在 O(1) 时间内完成。getMin 返回栈中当前最小元素，而不是整个历史的最小值：元素弹出后，最小值要能“退回去”。</p><p>难点在于 pop 之后最小值可能变大。例如先 push 5、再 push 3，最小值是 3；pop 掉 3 之后，最小值必须恢复成 5。单靠一个变量记最小值不够，必须保存每个深度对应的最小值。</p>",
    examples: [
      {
        input: "push -2; push 0; push -3; getMin; pop; top; getMin",
        output: "getMin → -3，pop 后 top → 0，getMin → -2",
        explanation: "辅助栈与主栈同步：[−2,−2,−3]；弹出 −3 后栈顶恢复为 −2。"
      },
      {
        input: "push 5; getMin",
        output: "getMin → 5",
        explanation: "单元素边界：主栈与辅助栈都只有一个 5。"
      },
      {
        input: "push 0; push 1; push 0; getMin; pop; getMin",
        output: "getMin → 0，pop 后 getMin → 0",
        explanation: "重复最小值：辅助栈存了两份 0，弹出一份后栈顶仍是 0。"
      }
    ],
    constraints: [
      "操作数 1~20（教学演示上限）：每个操作都要 O(1)，总时间与操作数线性相关。",
      "push 的值为 -1000~1000 的整数：负数是最小值问题最容易出错的输入。",
      "pop、top、getMin 只能在栈非空时调用：空栈调用属于非法输入，解析阶段会给出中文提示。",
      "同一时刻栈深不超过 16：辅助栈与主栈等深，空间翻倍但仍是 O(n)。"
    ],
    terms: [
      "主栈：保存全部元素，决定 top 与 pop 的对象。",
      "辅助栈：与主栈等深，每一层的值是该层及以下元素的最小值。",
      "差值编码：栈中存 value - min，用 min 变量反推真实值。",
      "同步压弹：push 时两栈都压，pop 时两栈都弹。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>“设计数据结构 + 所有操作 O(1)”意味着不能每次 getMin 都遍历；必须让最小值在操作过程中被顺手维护好。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>辅助栈栈顶始终等于当前栈中最小值，并且辅助栈与主栈等深；pop 时同步弹出，最小值自然回退到上一层。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>两个数组分别当主栈与辅助栈；push 时辅助栈压 min(旧栈顶, 新值)，pop 时两栈都弹，getMin 直接读辅助栈顶。</p>"
  ],

  analogyHtml:
    "<p>生活类比：一摞编号的箱子，每放一个新箱子，就在旁边的小本子上记下“到目前为止最轻的箱子重量”。拿走最上面的箱子时，把小本子最后一页也撕掉，上一页记录的就是新的最轻重量。</p><ul><li>小本子必须和箱子摞得一样高，才能一一对应。</li><li>记录的是“当前最轻”，不是“历史最轻”。</li><li>查询时只看小本子最后一页，不需要翻整摞箱子。</li></ul><p>配合第 1 张交互图看双栈同步，再切到第 2 张图理解差值编码如何用一个栈做到同样的事。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 每次 getMin 遍历</div><div class=\"compare-body\"><ul><li>主栈照常压弹，getMin 时扫描全部元素。</li><li>getMin 是 O(n)，不满足题目要求。</li><li>实现简单，但高频查询代价大。</li></ul><div class=\"compare-highlight\">冗余来源：最小值在 push/pop 时就能维护，却推迟到查询时重算。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 同步辅助栈</div><div class=\"compare-body\"><ul><li>辅助栈与主栈等深，栈顶即最小值。</li><li>四个操作全部 O(1)。</li><li>空间 O(n)，换时间最优。</li></ul><div class=\"compare-highlight\">优化依据：把“当前最小值”作为每层状态预先存好，查询变成读栈顶。</div></div></div>",

  insightHtml:
    "<p>状态定义：主栈 M 与辅助栈 A 等深；A[k] 等于 M[0..k] 的最小值。转移：push(x) 时 M 压 x、A 压 min(A 栈顶, x)；pop 时两栈同时弹出；top 返回 M 栈顶；getMin 返回 A 栈顶。</p><p>为什么正确：每次 push/pop 后两栈仍等深，且 A 的定义由归纳保持；所以 A 栈顶永远是当前最小值，查询无需任何遍历。</p>",

  proofHtml:
    "<p>初始化：两栈为空，辅助栈性质空洞成立。</p><p>保持：push(x) 后新深度对应的最小值是旧最小值与 x 的较小者，正好是压入 A 的值；pop 同时移除两层，A 的新栈顶对应剩余元素的最小值。两个操作都保持“等深且逐层最小”。</p><p>终止：任意操作序列结束后性质仍成立，因此 getMin 返回的 A 栈顶就是真实最小值；top 与 pop 只作用于主栈栈顶，符合后进先出。</p>",

  walkthroughHtml:
    "<ol><li>push -2：主栈 [-2]，辅助栈 [-2]，最小值 -2。</li><li>push 0：辅助栈压 min(-2, 0) = -2，辅助栈 [-2, -2]。</li><li>push -3：辅助栈压 min(-2, -3) = -3，辅助栈 [-2, -2, -3]，getMin 返回 -3。</li><li>pop：主栈弹 -3，辅助栈弹 -3，辅助栈回到 [-2, -2]。</li><li>top 返回主栈栈顶 0；getMin 返回辅助栈顶 -2，最小值正确回退。</li><li>重复最小值：push 0、push 1、push 0 后辅助栈 [-0? 实际为 0,0,0]；pop 掉一个 0 后 getMin 仍是 0。</li><li>差值编码：push 5 时 diff=0、min=5；push 3 时 diff=-2、min=3；pop 时 min = 3 - (-2) = 5，成功还原。</li></ol>",

  complexity: {
    time: "O(1) 每次操作",
    space: "O(n)",
    best: "O(1)：任何操作都是常数时间",
    worst: "O(1)：push/pop 只涉及栈顶",
    amortized: "不适用：没有均摊结构",
    reason: "push/pop 是数组末尾操作，top/getMin 是读取末尾；额外空间来自与主栈等深的辅助栈（或差值栈）。",
    prerequisites: ["后进先出", "辅助栈等深", "最小值逐层保存"],
    signals: ["O(1) 取最小", "双栈设计", "差值编码"]
  },

  figures: [
    {
      id: "fig-155-sync",
      title: "双栈同步：主栈与辅助栈一一对应",
      instruction: "点击热点查看主栈与辅助栈的压弹规则，切换“push / pop”视角，拖动滑杆对比操作前后的栈内容。",
      caption: "以 push -2、push 0、push -3 为例：辅助栈逐层记录 [-2, -2, -3]。",
      svgModes: [
        {
          id: "push",
          label: "push：两个栈一起长高",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="push 同步">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">push -3 之前：主栈 [-2, 0]，辅助栈 [-2, -2]</text>
<g>
<rect x="160" y="250" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="240" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2</text>
<rect x="160" y="204" width="160" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="240" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">0 · 栈顶</text>
<text x="240" y="322" text-anchor="middle" font-size="10" fill="var(--text-secondary)">主栈</text>
</g>
<g>
<rect x="440" y="250" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="520" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2</text>
<rect x="440" y="204" width="160" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="520" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2 · 栈顶</text>
<text x="520" y="322" text-anchor="middle" font-size="10" fill="var(--text-secondary)">辅助栈</text>
</g>
<g class="diagram-hotspot" data-hotspot="main-push" tabindex="0" role="button">
<rect x="40" y="80" width="330" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="205" y="102" text-anchor="middle" font-size="12" fill="var(--text-primary)">主栈压入新值 -3</text>
<text x="205" y="122" text-anchor="middle" font-size="10" fill="var(--text-secondary)">深度从 2 变成 3</text>
</g>
<g class="diagram-hotspot" data-hotspot="aux-push" tabindex="0" role="button">
<rect x="390" y="80" width="330" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="102" text-anchor="middle" font-size="12" fill="var(--text-primary)">辅助栈压入 min(-2, -3) = -3</text>
<text x="555" y="122" text-anchor="middle" font-size="10" fill="var(--text-secondary)">栈顶更新为新的最小值</text>
</g>
<g class="diagram-hotspot" data-hotspot="equal-depth" tabindex="0" role="button">
<rect x="40" y="150" width="330" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="205" y="175" text-anchor="middle" font-size="11" fill="var(--text-primary)">两栈深度始终相等</text>
</g>
<g class="diagram-hotspot" data-hotspot="min-track" tabindex="0" role="button">
<rect x="390" y="150" width="330" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="555" y="175" text-anchor="middle" font-size="11" fill="var(--text-primary)">最小值随栈顶同步更新</text>
</g>
</svg>`,
          hotspots: [
            { id: "main-push", title: "主栈压入", detail: "push 先把新元素放到主栈栈顶，深度加一；主栈只关心后进先出，不负责维护最小值，所以它的变化最直接。", relatedFrame: "trace" },
            { id: "aux-push", title: "辅助栈同步压入", detail: "辅助栈压入旧栈顶与新元素的较小者：旧栈顶是 -2，新元素是 -3，所以压入 -3，栈顶立即变成新的最小值，查询随即生效。", relatedFrame: "trace" },
            { id: "equal-depth", title: "等深对应", detail: "两栈深度必须始终相同，第 k 层的辅助值恰好等于主栈前 k 层的最小值；等深是 pop 时能一一对应回退的根本保证。", relatedFrame: "trace" },
            { id: "min-track", title: "最小值跟随栈顶", detail: "每压入一层，辅助栈顶就更新为该层的最小值；查询时只读栈顶，不需要遍历主栈，这就是常数时间 getMin 的来源，也是双栈设计的核心目的。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "pop",
          label: "pop：两个栈一起变矮",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="pop 同步">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">pop 之前：主栈 [-2, 0, -3]，辅助栈 [-2, -2, -3]</text>
<g>
<rect x="160" y="250" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="240" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2</text>
<rect x="160" y="204" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="240" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">0</text>
<rect x="160" y="158" width="160" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
<text x="240" y="184" text-anchor="middle" font-size="13" fill="var(--text-primary)">-3 · 栈顶</text>
<text x="240" y="322" text-anchor="middle" font-size="10" fill="var(--text-secondary)">主栈</text>
</g>
<g>
<rect x="440" y="250" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="520" y="276" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2</text>
<rect x="440" y="204" width="160" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="520" y="230" text-anchor="middle" font-size="13" fill="var(--text-primary)">-2</text>
<rect x="440" y="158" width="160" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
<text x="520" y="184" text-anchor="middle" font-size="13" fill="var(--text-primary)">-3 · 栈顶</text>
<text x="520" y="322" text-anchor="middle" font-size="10" fill="var(--text-secondary)">辅助栈</text>
</g>
<g class="diagram-hotspot" data-hotspot="main-pop" tabindex="0" role="button">
<rect x="40" y="80" width="160" height="52" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="120" y="102" text-anchor="middle" font-size="11" fill="var(--text-primary)">主栈弹出</text>
<text x="120" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">-3</text>
</g>
<g class="diagram-hotspot" data-hotspot="depth-sync" tabindex="0" role="button">
<rect x="210" y="80" width="160" height="52" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="290" y="102" text-anchor="middle" font-size="11" fill="var(--text-primary)">深度同步</text>
<text x="290" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">3 → 2</text>
</g>
<g class="diagram-hotspot" data-hotspot="aux-pop" tabindex="0" role="button">
<rect x="390" y="80" width="160" height="52" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="470" y="102" text-anchor="middle" font-size="11" fill="var(--text-primary)">辅助栈弹出</text>
<text x="470" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">-3</text>
</g>
<g class="diagram-hotspot" data-hotspot="min-restore" tabindex="0" role="button">
<rect x="560" y="80" width="160" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="640" y="102" text-anchor="middle" font-size="11" fill="var(--text-primary)">最小值回退</text>
<text x="640" y="120" text-anchor="middle" font-size="10" fill="var(--text-secondary)">-3 → -2</text>
</g>
</svg>`,
          hotspots: [
            { id: "main-pop", title: "主栈弹出", detail: "pop 移除主栈栈顶 -3，深度减一；如果只弹这个栈，辅助栈就会比主栈深，后续 getMin 会返回已经不存在的最小值。", relatedFrame: "trace" },
            { id: "depth-sync", title: "深度同步", detail: "弹出后两栈深度都从 3 变成 2，仍然一一对应；任何一次单边弹出都会破坏这个对应关系，之后所有查询都不可信。", relatedFrame: "trace" },
            { id: "aux-pop", title: "辅助栈同步弹出", detail: "辅助栈也弹出 -3，新栈顶 -2 正好是剩余元素 [-2, 0] 的最小值；最小值就这样自动回退到上一层记录，不需要任何重新计算。", relatedFrame: "trace" },
            { id: "min-restore", title: "最小值回退", detail: "被弹出的 -3 曾经是最小值，弹出后最小值恢复为 -2；如果最小值不会回退，说明辅助栈存错了内容，后续查询会返回不存在的元素。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "push 之前：辅助栈顶 -2",
        afterLabel: "push -3 之后：辅助栈顶 -3",
        sliderLabel: "对比滑杆：拖动查看一次 push 前后辅助栈的变化",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"push 前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">push 之前：主栈 [-2, 0]，辅助栈 [-2, -2]</text><text x=\"380\" y=\"172\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">当前最小值 = 辅助栈顶 = -2</text><text x=\"380\" y=\"202\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">两栈深度都是 2</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"push 后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">push -3 之后：主栈 [-2, 0, -3]，辅助栈 [-2, -2, -3]</text><text x=\"380\" y=\"172\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">当前最小值 = 辅助栈顶 = -3</text><text x=\"380\" y=\"202\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">两栈深度都是 3，仍然同步</text></svg>"
      }
    },
    {
      id: "fig-155-diff",
      title: "辅助栈 vs 差值编码：两种 O(1) 省空间思路",
      instruction: "切换“同步辅助栈 / 差值编码”视角，点击热点理解 diff 的正负号如何决定 min 是否更新。",
      caption: "以 push 5、push 3 为例：同步辅助栈为 [5,3]，差值编码为 [0,-2] 且 min=3。",
      svgModes: [
        {
          id: "sync-aux",
          label: "同步辅助栈：空间换直观",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="同步辅助栈">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">主栈 [5, 3] + 辅助栈 [5, 3]</text>
<g class="diagram-hotspot" data-hotspot="two-arrays" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">两个数组，深度相同</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">辅助栈每一层存该层及以下的最小值</text>
</g>
<g class="diagram-hotspot" data-hotspot="simple-code" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">push/pop 都是同步操作，代码最直白</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">min(旧栈顶, 新值) 压入即可</text>
</g>
<g class="diagram-hotspot" data-hotspot="double-space" tabindex="0" role="button">
<rect x="40" y="212" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">代价：额外一整个数组</text>
<text x="380" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">空间常数翻倍，但仍是 O(n)</text>
</g>
<g class="diagram-hotspot" data-hotspot="when" tabindex="0" role="button">
<rect x="40" y="282" width="680" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="309" text-anchor="middle" font-size="11" fill="var(--text-secondary)">面试优先写这个版本：正确、好讲、边界少</text>
</g>
</svg>`,
          hotspots: [
            { id: "two-arrays", title: "两个数组", detail: "主栈与辅助栈等深，辅助栈第 k 层保存前 k 层的最小值；getMin 只读辅助栈顶，完全不需要遍历主栈，查询代价是常数。", relatedFrame: "trace" },
            { id: "simple-code", title: "代码直白", detail: "push 时辅助栈压旧栈顶与新值的较小者，pop 时两栈各弹一个；没有反推和符号判断，边界情况也更少，适合面试手写。", relatedFrame: "trace" },
            { id: "double-space", title: "空间代价", detail: "辅助栈与主栈等长，空间常数翻倍；元素很多时这部分开销不可忽视，但总空间复杂度仍然是线性的 O(n)。", relatedFrame: "trace" },
            { id: "when", title: "适用场景", detail: "面试和白板场景优先写同步辅助栈：逻辑清楚、容易证明；只有在空间被严格要求时才考虑差值编码。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "diff",
          label: "差值编码：一个栈 + min 变量",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="差值编码">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">push 5 → diff 0；push 3 → diff -2，min 更新为 3</text>
<g class="diagram-hotspot" data-hotspot="diff-store" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">栈存 diff = value - min，而不是 value</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">非负 diff 表示 value ≥ min；负 diff 表示 value 成为新 min</text>
</g>
<g class="diagram-hotspot" data-hotspot="min-update" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">diff &lt; 0 时：min = value</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">负号是“最小值换人了”的唯一信号</text>
</g>
<g class="diagram-hotspot" data-hotspot="restore" tabindex="0" role="button">
<rect x="40" y="212" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">pop 时：min = min - diff（仅当 diff &lt; 0）</text>
<text x="380" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">3 - (-2) = 5，成功还原被弹出元素之前的 min</text>
</g>
<g class="diagram-hotspot" data-hotspot="top-rebuild" tabindex="0" role="button">
<rect x="40" y="282" width="680" height="46" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="309" text-anchor="middle" font-size="11" fill="var(--text-secondary)">top：diff &lt; 0 返回 min，否则返回 min + diff</text>
</g>
</svg>`,
          hotspots: [
            { id: "diff-store", title: "存差值", detail: "栈里存 value - min，而不是 value 本身；差值的大小关系保留了“是否比当前最小值更小”的信息，这正是能省掉辅助栈的原因。", relatedFrame: "contrast" },
            { id: "min-update", title: "负差值更新 min", detail: "diff 小于 0 意味着新值比旧最小值还小，必须把 min 更新为新值；否则 getMin 会返回旧的最小值，top 也无法还原真实栈顶。", relatedFrame: "contrast" },
            { id: "restore", title: "弹出时还原", detail: "弹出负差值时，被弹出的元素正是当前 min，旧最小值等于 min 减 diff；例如 min=3、diff=-2，还原得到 5。非负差值则 min 保持原值不变。", relatedFrame: "contrast" },
            { id: "top-rebuild", title: "top 反推", detail: "top 时若栈顶 diff 为负，真实值就是 min；否则真实值等于 min 加 diff。多一次加法运算，换来少维护一个完整数组，空间省下一半。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-sync",
      title: "主解法 trace：同步辅助栈",
      kind: "trace",
      visualizerType: "stack-queue",
      summary:
        "该场景逐帧演示双栈设计：push 时主栈与辅助栈同时压入，pop 时同时弹出，top 读主栈顶，getMin 读辅助栈顶。与差值编码对照场景相比，它多用一个数组换取最直白的同步逻辑。",
      presets: [
        { label: "常规：三推一弹", value: "push -2; push 0; push -3; getMin; pop; top; getMin", explanation: "常规用例，覆盖 push、getMin、pop、top 四种操作。" },
        { label: "边界：单元素", value: "push 5; getMin", explanation: "边界用例，两栈都只有一个元素。" },
        { label: "反直觉：重复最小值", value: "push 0; push 1; push 0; getMin; pop; getMin", explanation: "反直觉用例，弹出一个 0 后最小值仍是 0。" }
      ],
      inputHint: {
        hint: "输入格式：用分号分隔的操作序列，支持 push <整数>、pop、top、getMin",
        placeholder: "例如: push -2; push 0; push -3; pop; getMin",
        example: "push -2; push 0; push -3; pop; getMin",
        limits: "1~20 个操作，至少 1 次 push；栈深不超过 16；push 值为 -1000~1000；对空栈 pop/top/getMin 或无法识别的操作返回 ok:false。"
      },
      parseInput: parseLc0155Input,
      code: {
        py: "class MinStack:\n    def __init__(self):\n        self.stack = []\n        self.min_stack = []\n\n    def push(self, val):\n        self.stack.append(val)\n        if not self.min_stack or val <= self.min_stack[-1]:\n            self.min_stack.append(val)\n        else:\n            self.min_stack.append(self.min_stack[-1])\n\n    def pop(self):\n        self.stack.pop()\n        self.min_stack.pop()\n\n    def top(self):\n        return self.stack[-1]\n\n    def get_min(self):\n        return self.min_stack[-1]",
        js: "class MinStack {\n  constructor() {\n    this.stack = [];\n    this.minStack = [];\n  }\n  push(val) {\n    this.stack.push(val);\n    const min = this.minStack.length ? Math.min(this.minStack[this.minStack.length - 1], val) : val;\n    this.minStack.push(min);\n  }\n  pop() {\n    this.stack.pop();\n    this.minStack.pop();\n  }\n  top() {\n    return this.stack[this.stack.length - 1];\n  }\n  getMin() {\n    return this.minStack[this.minStack.length - 1];\n  }\n}"
      },
      lineNotes: {
        py: {
          "3": "主栈。",
          "4": "辅助栈，与主栈等深。",
          "7": "主栈先压入。",
          "8": "辅助栈为空或新值更小时。",
          "9": "压入新值。",
          "11": "否则重复旧最小值。",
          "15": "主栈弹出。",
          "16": "辅助栈同步弹出。",
          "20": "top 只看主栈。",
          "23": "getMin 只看辅助栈。"
        },
        js: {
          "3": "主栈。",
          "4": "辅助栈。",
          "7": "压入主栈。",
          "8": "取旧最小值与新值的较小者。",
          "9": "压入辅助栈。",
          "12": "主栈弹出。",
          "13": "辅助栈弹出。",
          "16": "栈顶。",
          "19": "最小值。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：主栈与辅助栈等深，辅助栈栈顶等于当前所有元素的最小值。",
      quizPromptCount: 1,
      ariaLabel: "最小栈动画舞台：操作序列、主栈与辅助栈容器同步高亮。"
    },
    {
      id: "scene-contrast-diff",
      title: "对照：差值编码单栈",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用数组演示差值编码：栈中存 value-min，另用 min 变量记录最小值；push 负差值时更新 min，pop 负差值时还原旧 min。它与同步辅助栈对照，空间省一半但反推逻辑更绕。",
      presets: [
        { label: "常规：三推一弹", value: "push -2; push 0; push -3; getMin; pop; top; getMin", explanation: "与主场景同一输入，便于对照两种实现的中间状态。" },
        { label: "边界：先升后降", value: "push 5; push 3; top; pop; getMin", explanation: "边界用例，负差值出现后 min 更新，弹出时还原为 5。" },
        { label: "反直觉：重复最小值", value: "push 2; push 2; push 1; pop; getMin", explanation: "反直觉用例，最后 min 从 1 还原成 2。" }
      ],
      inputHint: {
        hint: "输入格式：用分号分隔的操作序列，支持 push <整数>、pop、top、getMin",
        placeholder: "例如: push 5; push 3; top; pop; getMin",
        example: "push 5; push 3; top; pop; getMin",
        limits: "1~20 个操作，至少 1 次 push；栈深不超过 16；push 值为 -1000~1000；对空栈 pop/top/getMin 或无法识别的操作返回 ok:false。"
      },
      parseInput: parseLc0155Input,
      code: {
        py: "class MinStackDiff:\n    def __init__(self):\n        self.stack = []\n        self.min_val = None\n\n    def push(self, val):\n        if not self.stack:\n            self.min_val = val\n            self.stack.append(0)\n        else:\n            diff = val - self.min_val\n            self.stack.append(diff)\n            if diff < 0:\n                self.min_val = val\n\n    def pop(self):\n        diff = self.stack.pop()\n        if diff < 0:\n            self.min_val = self.min_val - diff\n        if not self.stack:\n            self.min_val = None\n\n    def top(self):\n        diff = self.stack[-1]\n        return self.min_val if diff < 0 else self.min_val + diff\n\n    def get_min(self):\n        return self.min_val",
        js: "class MinStackDiff {\n  constructor() {\n    this.stack = [];\n    this.minVal = null;\n  }\n  push(val) {\n    if (this.stack.length === 0) {\n      this.minVal = val;\n      this.stack.push(0);\n    } else {\n      const diff = val - this.minVal;\n      this.stack.push(diff);\n      if (diff < 0) this.minVal = val;\n    }\n  }\n  pop() {\n    const diff = this.stack.pop();\n    if (diff < 0) this.minVal = this.minVal - diff;\n    if (this.stack.length === 0) this.minVal = null;\n  }\n  top() {\n    const diff = this.stack[this.stack.length - 1];\n    return diff < 0 ? this.minVal : this.minVal + diff;\n  }\n  getMin() {\n    return this.minVal;\n  }\n}"
      },
      lineNotes: {
        py: {
          "3": "差值栈。",
          "4": "当前最小值。",
          "7": "空栈特判。",
          "8": "第一个元素即最小值。",
          "9": "差值为 0。",
          "11": "计算差值。",
          "12": "压入差值。",
          "13": "负差值说明出现更小值。",
          "14": "更新最小值。",
          "17": "弹出差值。",
          "18": "负差值时还原旧最小值。",
          "19": "旧最小值 = 当前最小值 - 差值。",
          "20": "栈空时清空 min。",
          "24": "取栈顶差值。",
          "25": "负差值返回 min，否则 min+diff。",
          "28": "最小值查询。"
        },
        js: {
          "3": "差值栈。",
          "4": "最小值变量。",
          "7": "空栈特判。",
          "8": "初始化 min。",
          "9": "压入 0。",
          "11": "差值。",
          "12": "压栈。",
          "13": "负差值更新 min。",
          "17": "弹出差值。",
          "18": "还原 min。",
          "19": "栈空清理。",
          "22": "栈顶差值。",
          "23": "反推真实值。",
          "26": "查询 min。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：min 是真实栈中的最小值；栈中差值可反推每个真实值。",
      quizPromptCount: 1,
      ariaLabel: "差值编码动画舞台：差值数组、min 变量与真实栈辅助行同步。"
    }
  ],

  pitfalls: [
    {
      title: "辅助栈只存更小值，导致不等深",
      badHtml: "<p>错误做法：只有新值更小时才压辅助栈。</p>",
      goodHtml: "<p>正确做法：每次 push 都压辅助栈（必要时重复旧最小值），保持等深。</p>",
      badCode: "if (val < minStack[minStack.length - 1]) minStack.push(val); // 深度不一致",
      goodCode: "minStack.push(Math.min(minStack.length ? minStack[minStack.length - 1] : val, val));",
      why: "不等深时 pop 无法一一对应：弹出非最小值元素时辅助栈会多弹一层，getMin 直接错位。"
    },
    {
      title: "重复最小值用了严格小于",
      badHtml: "<p>错误做法：if (val &lt; minStack.top()) 才压入。</p>",
      goodHtml: "<p>正确做法：用 val ≤ 栈顶，重复最小值也压入。</p>",
      badCode: "if (!this.minStack.length || val < this.minStack[this.minStack.length - 1]) { ... }",
      goodCode: "if (!this.minStack.length || val <= this.minStack[this.minStack.length - 1]) { ... }",
      why: "push 0、push 0 后辅助栈只有一份 0；pop 一次就把最小值丢掉，getMin 会返回错误的更大值。"
    },
    {
      title: "差值编码 pop 时忘记还原 min",
      badHtml: "<p>错误做法：pop 只弹栈，不更新 min。</p>",
      goodHtml: "<p>正确做法：若弹出的差值为负，执行 min = min - diff。</p>",
      badCode: "pop() { this.stack.pop(); } // min 不还原",
      goodCode: "pop() {\n  const diff = this.stack.pop();\n  if (diff < 0) this.minVal -= diff;\n}",
      why: "负差值意味着被弹出的正是当前最小值；不还原的话，getMin 会一直返回已经不存在的元素。"
    }
  ],

  interview: [
    {
      question: "为什么不能只用一个变量保存最小值？",
      answer:
        "因为 pop 之后最小值可能变大，单个变量无法“回退”。例如依次 push 5、3，min=3；弹出 3 后应该恢复为 5，但变量里已经没有 5 的信息。辅助栈或差值编码的作用就是保存每一层的最小值历史。",
      followUp: "如果元素只在栈顶操作，能否用链表代替数组？"
    },
    {
      question: "差值编码如何用一个栈同时保存元素和最小值？",
      answer:
        "栈中存 value - min，而不是 value；当差值为负时说明新值成为最小值，更新 min。弹出时若差值为负，旧最小值等于 min - diff，反向还原即可。top 时按差值正负决定返回 min 还是 min + diff。",
      followUp: "差值编码在什么情况下会溢出？"
    },
    {
      question: "getMin、top、pop 在空栈上调用应该怎么处理？",
      answer:
        "题目通常保证只在对非空栈调用；工程实现应抛出明确异常或返回空值。本演示的输入解析会在模拟时检查，遇到空栈调用直接给出中文错误，而不是让动画中途崩溃。",
      followUp: "为什么解析阶段就要模拟栈状态，而不是等 generateSteps 再报错？"
    }
  ],

  quiz: [
    {
      question: "主栈为 [-2, 0, -3] 时，辅助栈应该是？",
      options: ["[-2, -2, -3]", "[-2, 0, -3]", "[-3, -3, -3]"],
      answerIndex: 0,
      explanation: "辅助栈每层存该层及以下的最小值：前两层都是 -2，第三层是 -3。"
    },
    {
      question: "差值编码中，push 后 diff 为负说明什么？",
      options: ["新元素成为新的最小值", "新元素是最大值", "栈已满"],
      answerIndex: 0,
      explanation: "diff = value - 旧min 为负，意味着 value 更小，必须更新 min。"
    },
    {
      question: "双栈写法中 pop 的正确做法是？",
      options: ["主栈与辅助栈各弹一个", "只弹主栈", "只弹辅助栈"],
      answerIndex: 0,
      explanation: "两栈必须等深，pop 时同步弹出，最小值自然回退。"
    },
    {
      question: "四种操作的时间复杂度是？",
      options: ["全部 O(1)", "getMin 是 O(n)", "push 是 O(n)"],
      answerIndex: 0,
      explanation: "都是栈顶或变量读取，O(1)。"
    }
  ],

  relatedProblems: [
    { id: "lc0020", reason: "同为栈的基础操作题：一个验证括号匹配，一个设计带最小值查询的栈。" },
    { id: "lc0239", reason: "同为“辅助结构维护极值”的思路：最小栈用辅助栈，滑动窗口最大值用单调队列。" }
  ],
  relatedTopicIds: ["04-stack-queue"]
};

export default PROBLEM_DATA;
