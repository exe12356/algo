/* ==========================================================================
   lc0020.js — LeetCode Hot 100 内容模块（有效的括号）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖；generateSteps 全程同步，无 DOM、无定时器
   - 主 trace：栈匹配；对照：只数括号数量的计数法为什么会误判
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_LEN = 30;
const BRACKETS = "()[]{}";

/* ------------------------------ 输入解析 ------------------------------ */

/**
 * 解析 "{[()]}" 或 { s: "()[]" }。
 * 空串、非法字符、超长都返回温和中文错误，绝不抛异常。
 */
function parseLc0020Input(raw) {
  try {
    if (raw === null || raw === undefined) {
      return { ok: false, error: "请输入只含 ()[]{} 的括号串，例如：{[()]}" };
    }
    let s = null;
    if (typeof raw === "object" && !Array.isArray(raw)) {
      if (typeof raw.s !== "string") {
        return { ok: false, error: "对象输入需要 s 字符串，例如 { s: \"{[()]}\" }。" };
      }
      s = raw.s;
    } else if (Array.isArray(raw)) {
      return { ok: false, error: "数组输入请写成 { s } 对象，或直接输入字符串。" };
    } else {
      s = String(raw);
    }
    s = s.trim();
    if (s === "") {
      return { ok: false, error: "输入不能为空，请至少输入一对括号，例如：()" };
    }
    if (s.length > MAX_LEN) {
      return { ok: false, error: `括号串过长：最多 ${MAX_LEN} 个字符，请精简后再试。` };
    }
    for (const ch of s) {
      if (!BRACKETS.includes(ch)) {
        return { ok: false, error: `“${ch}” 不是合法括号，只能包含 ()[]{} 六种字符。` };
      }
    }
    return { ok: true, data: { s } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请输入只含 ()[]{} 的括号串。" };
  }
}

/* ------------------------------ 可视化载荷 ------------------------------ */

/** stack-queue 载荷：输入括号串 + 后进先出的栈。 */
function stackVisual(chars, idx, stack, opts) {
  const o = opts || {};
  const top = stack.length - 1;
  return {
    type: "stack-queue",
    inputArray: {
      items: chars.map((ch, i) => ({
        value: ch,
        state: i === idx ? "active" : i < idx ? "done" : "idle"
      })),
      pointers: idx >= 0 && idx < chars.length ? [{ name: "i", index: idx, color: "a" }] : []
    },
    containers: [
      {
        title: o.title || "栈：后进先出，栈顶是最近一个未匹配的左括号",
        kind: "stack",
        items: stack.map((ch, slot) => ({
          value: ch,
          state: slot === top ? (o.topState || "active") : "idle"
        })),
        capacity: Math.max(4, chars.length)
      }
    ]
  };
}

/** hash-map 载荷：六种括号的计数面板。 */
function countsVisual(counts, hot) {
  const entries = Object.entries(counts);
  return {
    type: "hash-map",
    buckets: entries.map(([key, value]) => ({
      key,
      items: [{ key, value: String(value), state: key === hot ? "active" : value !== 0 ? "done" : "idle" }],
      state: key === hot ? "active" : value !== 0 ? "done" : "idle"
    })),
    hotKey: hot || "",
    sidePanel: entries.map(([key, value]) => ({
      label: key,
      value: String(value),
      state: value === 0 ? "idle" : value > 0 ? "done" : "error"
    })),
    capacity: 8
  };
}

/* ------------------------------ 主解法 trace ------------------------------ */

function traceGenerateSteps(data) {
  const s = data.s;
  const chars = s.split("");
  const n = chars.length;
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const steps = [];
  const stack = [];
  let quizPlaced = false;
  let failed = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `初始化：括号串 "${s}"，共 ${n} 个字符`,
    description: `从左到右扫描 ${n} 个字符；遇到左括号就压栈，遇到右括号就和栈顶比较。栈里保存的是“还没被匹配的左括号”，顺序必须与闭合顺序相反。`,
    codeLines: { py: [2, 3], js: [2, 3] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "栈", value: "空", changed: true }
    ],
    visual: stackVisual(chars, -1, stack),
    invariant: "不变量：扫描到第 i 个字符前，栈中自底向上是尚未匹配的左括号。"
  });

  for (let idx = 0; idx < n && !failed; idx += 1) {
    const ch = chars[idx];
    const isClose = Object.prototype.hasOwnProperty.call(pairs, ch);
    push({
      title: `扫描 i=${idx}：字符 '${ch}'，${isClose ? "是右括号" : "是左括号"}`,
      description: `当前栈里有 ${stack.length} 个未匹配的左括号${stack.length ? `，栈顶是 '${stack[stack.length - 1]}'` : ""}；'${ch}' 决定这一步是压栈还是弹栈。`,
      codeLines: { py: [4, 5], js: [4, 5] },
      variables: [
        { name: "i", value: String(idx), changed: true },
        { name: "ch", value: ch, changed: true },
        { name: "栈深度", value: String(stack.length), changed: false }
      ],
      visual: stackVisual(chars, idx, stack),
      invariant: "不变量：栈中元素始终是尚未匹配的左括号。"
    });

    if (!isClose) {
      stack.push(ch);
      push({
        title: `'${ch}' 是左括号：压栈，栈深度 ${stack.length}`,
        description: `把 '${ch}' 压入栈顶，等待与未来的右括号配对；栈深度从 ${stack.length - 1} 变成 ${stack.length}，当前栈自底向上为 [${stack.join(", ")}]。`,
        codeLines: { py: [10], js: [10] },
        variables: [
          { name: "栈", value: `[${stack.join(", ")}]`, changed: true },
          { name: "栈深度", value: String(stack.length), changed: true }
        ],
        visual: stackVisual(chars, idx, stack, { topState: "swap" }),
        invariant: "压栈后，栈顶就是最新、最需要优先闭合的左括号。"
      });
    } else {
      const want = pairs[ch];
      const top = stack.length ? stack[stack.length - 1] : null;
      push({
        title: `'${ch}' 是右括号：需要栈顶等于 '${want}'，实际 ${top === null ? "栈为空" : `栈顶是 '${top}'`}`,
        description: `右括号必须与最近一个未匹配的左括号配对：第 ${idx} 个字符 '${ch}' 对应 '${want}'。${top === null ? "栈为空说明它没有可以配对的左括号。" : top === want ? `栈顶 '${top}' 正好匹配。` : `栈顶 '${top}' 与 '${want}' 不匹配，说明闭合顺序错了。`}`,
        codeLines: { py: [6, 7], js: [6, 7] },
        variables: [
          { name: "ch", value: ch, changed: true },
          { name: "需要的左括号", value: want, changed: true },
          { name: "栈顶", value: top === null ? "空" : top, changed: true }
        ],
        visual: stackVisual(chars, idx, stack),
        invariant: "配对规则：右括号只能匹配当前栈顶。",
        quizPrompt: quizPlaced
          ? undefined
          : {
              question: `扫描到 '${ch}' 时栈顶是 '${top === null ? "空" : top}'，下一步应该？`,
              options:
                top === null || top !== want
                  ? ["返回 false：无法配对", "继续压栈", "清空栈继续"]
                  : ["弹出栈顶，继续扫描", "返回 true 提前结束", "压入一个相同的右括号"],
              answerIndex: 0,
              explanation:
                top === null || top !== want
                  ? `'${ch}' 需要 '${want}'，但栈顶是 '${top === null ? "空" : top}'，顺序已经错了，直接返回 false。`
                  : `栈顶 '${top}' 与 '${ch}' 配对，弹出它后继续检查后面的字符。`
            }
      });
      quizPlaced = true;
      if (top === null || top !== want) {
        failed = true;
        push({
          title: `失配：'${ch}' 无法与 ${top === null ? "空栈" : `'${top}'`} 配对，返回 false`,
          description: `括号闭合必须后进先出：最近打开的必须最先关闭。第 ${idx} 个字符 '${ch}' 想配 '${want}'，但 ${top === null ? "栈已经空了，说明右括号多了" : `栈顶是 '${top}'，说明 '${top}' 还没闭合就轮到 '${ch}'`}，当前栈深度 ${stack.length}。`,
          codeLines: { py: [8], js: [8] },
          variables: [
            { name: "结论", value: "false", changed: true },
            { name: "原因", value: top === null ? "右括号多余" : "闭合顺序错误", changed: true }
          ],
          visual: stackVisual(chars, idx, stack, { topState: "error" }),
          invariant: "反例：栈顶不匹配时，字符串一定不是合法的括号序列。"
        });
      } else {
        stack.pop();
        push({
          title: `匹配成功：弹出 '${want}'，栈深度 ${stack.length}`,
          description: `'${want}' 与 '${ch}' 完成一对匹配并出栈；栈里剩下 ${stack.length} 个更早打开的左括号，继续扫描。`,
          codeLines: { py: [9], js: [9] },
          variables: [
            { name: "弹出", value: want, changed: true },
            { name: "栈深度", value: String(stack.length), changed: true }
          ],
          visual: stackVisual(chars, idx, stack),
          invariant: "弹栈后，栈顶变成更早打开的左括号。"
        });
      }
    }
  }

  const valid = !failed && stack.length === 0;
  push({
    title: valid ? `扫描结束：栈为空，返回 true` : `扫描结束：返回 false`,
    description: failed
      ? `中途已经因为括号顺序错误而失败，不需要看剩下的 ${n - 1} 个字符。`
      : stack.length === 0
        ? `所有 ${n} 个括号都完成配对，栈恰好清空，说明序列合法。`
        : `还有 ${stack.length} 个左括号没有闭合：[${stack.join(", ")}]，说明左括号多了。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "栈", value: stack.length ? `[${stack.join(", ")}]` : "空", changed: true },
      { name: "结论", value: String(valid), changed: true }
    ],
    visual: stackVisual(chars, n - 1, stack, { topState: valid ? "active" : "error" }),
    invariant: "终止：栈空且没有失配，才是合法括号串。"
  });

  push({
    title: "为什么只看最后的栈",
    description: `每个左括号必须有一个右括号按相反顺序闭合：${n} 个字符里，配对成功的都被弹出，剩下的要么是多余的左括号，要么在中途就已经失配。`,
    codeLines: { py: [11], js: [13] },
    variables: [{ name: "n", value: String(n), changed: false }],
    visual: stackVisual(chars, n - 1, stack),
    invariant: "栈是“未闭合需求”的集合，空集才算完成。"
  });

  push({
    title: "复杂度回顾",
    description: `每个字符最多压栈、弹栈各一次，n=${n} 时时间 O(n)；栈最大深度不超过 n，额外空间 O(n)。不存在比 O(n) 更快的做法，因为每个字符都必须看一遍。`,
    codeLines: { py: [4], js: [4] },
    variables: [
      { name: "时间", value: "O(n)", changed: false },
      { name: "空间", value: "O(n)", changed: false }
    ],
    visual: stackVisual(chars, n - 1, stack),
    invariant: "每个字符只处理常数次。"
  });

  const reviews = [
    {
      title: "复盘：为什么不用三个计数器",
      description: `分别数圆括号、方括号、花括号的数量只能保证“数量相同”，不能保证顺序正确；例如 ([)] 三类计数都相等，却不是合法序列。n=${n} 时栈能记住顺序。`,
      codeLines: { py: [3], js: [3] },
      variables: [{ name: "反例", value: "([)]", changed: false }]
    },
    {
      title: "复盘：提前返回的价值",
      description: `一旦右括号与栈顶不匹配就可以立刻返回 false，不必扫描完整个串；最坏仍是 O(n)，但错误输入常常在前几个字符就暴露，例如第 2 个字符就失配。`,
      codeLines: { py: [8], js: [8] },
      variables: [{ name: "提前返回", value: "true", changed: false }]
    },
    {
      title: "复盘：最后必须检查栈空",
      description: `只检查“没有失配”还不够：输入 ((( 全程没有右括号，却留下 3 个左括号；必须要求最终栈为空，才说明每个左括号都闭合了。`,
      codeLines: { py: [11], js: [13] },
      variables: [{ name: "必要条件", value: "栈空", changed: false }]
    },
    {
      title: "复盘：映射表的技巧",
      description: `把右括号映射到对应左括号，比较时只写一次 if；若用两个字符串 indexOf 也能做，但映射表更直观，也方便扩展到更多括号类型，n=${n} 时区别不大，工程上更易读。`,
      codeLines: { py: [3], js: [3] },
      variables: [{ name: "映射", value: "( ) [ ] { }", changed: false }]
    },
    {
      title: "复盘：单字符边界",
      description: `n=1 时只有两种结局：左括号留下栈非空返回 false，右括号遇到空栈返回 false；本题没有单字符的合法输入，这个边界值得在面试中主动说明。`,
      codeLines: { py: [7, 11], js: [7, 13] },
      variables: [{ name: "n", value: "1", changed: false }]
    },
    {
      title: "复盘：与括号生成的联系",
      description: `生成合法括号时也要维护“未闭合数量”，只是条件变成计数约束；本题是判定，生成题是枚举，两者共用同一套栈式直觉，n=${n} 时都能一次扫描完成。`,
      codeLines: { py: [10], js: [10] },
      variables: [{ name: "关联", value: "括号生成", changed: false }]
    },
    {
      title: "复盘：扫描顺序不可交换",
      description: `把字符顺序打乱，括号种类和数量都不变，合法性却可能改变；这说明答案是顺序相关的，n=${n} 时必须从左到右处理，不能先排序。`,
      codeLines: { py: [4], js: [4] },
      variables: [{ name: "顺序", value: "不可交换", changed: false }]
    },
    {
      title: "复盘：栈的最大深度",
      description: `最坏输入 (((( 的栈深度等于字符数，n=${n} 时空间是 O(n)；如果括号总是成对出现，深度只有一半，但上界不变。`,
      codeLines: { py: [10], js: [10] },
      variables: [{ name: "最大深度", value: String(n), changed: false }]
    },
    {
      title: "复盘：为什么提前返回不破坏正确性",
      description: `失配一旦发生，后面的字符无论是什么都无法修复已经错位的嵌套；因此 n=${n} 时提前返回 false 与扫描完再返回的结论完全一致，只是更快。`,
      codeLines: { py: [7], js: [7] },
      variables: [{ name: "提前返回", value: "等价", changed: false }]
    },
    {
      title: "复盘：测试用例清单",
      description: `至少覆盖 n=1 的单字符、全部左括号、全部右括号、数量相等但顺序错、深嵌套合法五类；它们分别触发不同的分支，是面试手写时最值得先想的输入。`,
      codeLines: { py: [5, 6], js: [5, 6] },
      variables: [{ name: "类别", value: "5 类", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 15) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: stackVisual(chars, n - 1, stack),
      invariant: "复盘不变量：栈中始终是尚未匹配的左括号。"
    });
  }

  return steps;
}

/* ------------------------------ 对照：只数数量 ------------------------------ */

function contrastGenerateSteps(data) {
  const s = data.s;
  const chars = s.split("");
  const n = chars.length;
  const steps = [];
  const counts = { "()": 0, "[]": 0, "{}": 0 };
  const openOf = { ")": "(", "]": "[", "}": "{" };
  const pairOf = { "(": "()", ")": "()", "[": "[]", "]": "[]", "{": "{}", "}": "{}" };
  let earlyFail = false;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: `计数法开场："${s}"，共 ${n} 个字符`,
    description: `只用三个配平计数器分别记录圆括号、方括号、花括号的净值：左括号加一、右括号减一。n=${n} 个字符只需扫描一遍，但它只记录“数量”而不记录“顺序”。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "方法", value: "计数，不建栈", changed: true }
    ],
    visual: countsVisual(counts, ""),
    invariant: "计数法的隐含假设：数量匹配就等于括号合法。"
  });

  for (let idx = 0; idx < n; idx += 1) {
    const ch = chars[idx];
    const isClose = Object.prototype.hasOwnProperty.call(openOf, ch);
    const key = pairOf[ch];
    counts[key] += isClose ? -1 : 1;
    push({
      title: `扫描 i=${idx}：'${ch}'，${isClose ? "配对计数减一" : "左括号计数加一"}`,
      description: `更新后 ${key} 的净值是 ${counts[key]}；计数法的目标是让每个左括号与对应右括号的数量相等，但它不知道哪一对应该先闭合。`,
      codeLines: { py: [5, 6, 7, 8], js: [5, 6, 7, 8] },
      variables: [
        { name: "i", value: String(idx), changed: true },
        { name: "计数", value: `${counts["()"]},${counts["[]"]},${counts["{}"]}`, changed: true }
      ],
      visual: countsVisual(counts, key),
      invariant: "不变量：计数只反映出现次数，不反映嵌套顺序。",
      quizPrompt: quizPlaced
        ? undefined
        : {
            question: `扫描到 '${ch}' 后 ${key} 的净值是 ${counts[key]}；计数法能发现下面哪种错误？`,
            options: ["右括号比左括号多（净值为负）", "同类型括号顺序颠倒", "左括号比右括号多"],
            answerIndex: 0,
            explanation: `计数法只看净值：净值为负说明右括号多了；顺序颠倒（例如 ([)]）的净值仍然为零，它发现不了。`
          }
    });
    quizPlaced = true;
    if (isClose && counts[key] < 0) {
      earlyFail = true;
      push({
        title: `计数为负：'${ch}' 比对应左括号还多，返回 false`,
        description: `右括号 '${ch}' 让 ${key} 的净值变成 ${counts[key]}，数量上已经不可能配对；计数法只能发现这种“数量过多”，发现不了“顺序错误”。`,
        codeLines: { py: [11, 12], js: [11] },
        variables: [{ name: "结论", value: "false", changed: true }],
        visual: countsVisual(counts, key),
        invariant: "计数为负是明显的非法信号。"
      });
      break;
    }
  }

  const countsBalanced = counts["()"] === 0 && counts["[]"] === 0 && counts["{}"] === 0;
  const counterSays = !earlyFail && countsBalanced;
  push({
    title: `计数法结论：${counterSays ? "看起来合法" : "不合法"}`,
    description: `三个净值 ${counts["()"]},${counts["[]"]},${counts["{}"]}；${counterSays ? "每对左右数量相等，计数法会误判为合法。" : "存在净值不为零，计数法能正确判为非法。"}`,
    codeLines: { py: [13], js: [14] },
    variables: [
      { name: "圆括号", value: String(counts["()"]), changed: false },
      { name: "方括号", value: String(counts["[]"]), changed: false },
      { name: "花括号", value: String(counts["{}"]), changed: false }
    ],
    visual: countsVisual(counts, ""),
    invariant: "计数法到此为止，它无法再看一步。"
  });

  const stackCheck = (() => {
    const st = [];
    for (const ch of chars) {
      if (openOf[ch]) {
        if (st.length === 0 || st[st.length - 1] !== openOf[ch]) return false;
        st.pop();
      } else {
        st.push(ch);
      }
    }
    return st.length === 0;
  })();

  push({
    title: `栈复核：${stackCheck ? "合法" : "不合法"}`,
    description: `用栈重新检查同一串：${stackCheck ? "每个右括号都能匹配栈顶，最终栈空。" : "存在右括号与栈顶不匹配或最终栈非空。"}${counterSays && !stackCheck ? ` 计数法说合法（净值 ${counts["()"]},${counts["[]"]},${counts["{}"]}），栈说不合法，说明数量相等并不够。` : ` n=${n} 时两种结论一致：${stackCheck}。`}`,
    codeLines: { py: [13], js: [14] },
    variables: [{ name: "栈结论", value: String(stackCheck), changed: true }],
    visual: countsVisual(counts, ""),
    invariant: "顺序检查必须依赖栈（后进先出）。"
  });

  push({
    title: "反例剖析：([)] 为什么非法",
    description: `字符顺序是 ( [ ) ]：圆括号先开后闭，却夹着未闭合的方括号。计数上圆括号净值 1 再减 1 归零、方括号同样归零，然而闭合时栈顶是 [，与 ) 不匹配。n=${n} 时这类输入最能说明问题。`,
    codeLines: { py: [9, 10, 11], js: [9, 10, 11] },
    variables: [{ name: "反例", value: "([)]", changed: false }],
    visual: countsVisual(counts, ""),
    invariant: "顺序错误只能由栈发现。"
  });

  push({
    title: "复杂度回顾",
    description: `计数法同样是 O(n) 时间、O(1) 空间，但正确性不足；栈解法 O(n) 时间、O(n) 空间，却能完整判定。n=${n} 的输入下，多出来的空间换来的是正确性。`,
    codeLines: { py: [2], js: [2] },
    variables: [
      { name: "计数法", value: "O(n) / O(1)", changed: false },
      { name: "栈解法", value: "O(n) / O(n)", changed: false }
    ],
    visual: countsVisual(counts, ""),
    invariant: "复杂度相近，正确性不同。"
  });

  const reviews = [
    {
      title: "复盘：计数法在什么情况下够用",
      description: `只有一种括号时，计数法等价于检查最终净值零且前缀不为负，例如只含圆括号的输入；一旦有多种括号，n=${n} 的顺序信息就必须由栈保存。`,
      codeLines: { py: [5], js: [5] },
      variables: [{ name: "括号种类", value: "1 种时才够用", changed: false }]
    },
    {
      title: "复盘：前缀非负的意义",
      description: `任意前缀中右括号不能多于左括号，否则说明有右括号缺少配对；这是合法序列的必要条件，但多种括号时仍不是充分条件，([)] 的长度 4 就满足前缀条件。`,
      codeLines: { py: [10, 11], js: [10, 11] },
      variables: [{ name: "必要条件", value: "前缀非负", changed: false }]
    },
    {
      title: "复盘：栈如何补上顺序信息",
      description: `栈顶永远是最新的未闭合左括号，右括号只能和它配对；这把“哪个先闭合”的全局顺序问题变成每次只看栈顶的局部判断，n=${n} 时也只需一次扫描。`,
      codeLines: { py: [13], js: [14] },
      variables: [{ name: "结构", value: "后进先出", changed: false }]
    }
  ];
  for (const item of reviews) {
    if (steps.length >= 8) break;
    push({
      title: item.title,
      description: item.description,
      codeLines: item.codeLines,
      variables: item.variables,
      visual: countsVisual(counts, ""),
      invariant: "复盘不变量：计数只能证明数量关系。"
    });
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0020",
  number: 20,
  order: 69,
  title: "有效的括号",
  difficulty: "简单",
  categoryId: "stack",
  estimatedTime: "20~35 分钟",
  signals: ["括号匹配", "入栈出栈", "三种非法情形", "配对映射"],
  tags: ["栈", "字符串", "括号匹配"],
  relatedTopicIds: ["04-stack-queue"],
  primaryVisualizer: "stack-queue",
  secondaryVisualizers: ["hash-map"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0020",
  hrefHot: "problem.html?id=lc0020",
  dataFile: "hot100/data/lc0020.js",
  oneLiner: "左括号入栈，右括号必须匹配栈顶：最后栈空且中途不失配，才是合法括号串。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给定一个只包含 '('、')'、'['、']'、'{'、'}' 的字符串 s，判断它是否合法。合法的定义有两条：每个左括号都必须由相同类型的右括号按正确顺序闭合；左括号必须以正确的顺序闭合，也就是最近打开的必须最先关闭。</p><p>这两条合起来就是“后进先出”，所以最自然的结构是栈：左括号压栈，右括号与栈顶比较，最后栈必须为空。</p>",
    examples: [
      {
        input: "()[]{}",
        output: "true",
        explanation: "三对括号各自正确闭合，最终栈为空。"
      },
      {
        input: "([)]",
        output: "false",
        explanation: "数量上圆括号与方括号都成对，但 ) 闭合时栈顶是 [，顺序错误。"
      },
      {
        input: "(",
        output: "false",
        explanation: "扫描结束后栈里还剩一个左括号，没有闭合。"
      }
    ],
    constraints: [
      "1 ≤ s.length ≤ 30（教学演示上限）：长度决定栈的最大深度，算法仍是线性。",
      "s 只由 ()[]{} 六种字符组成：任何其他字符都是非法输入，解析阶段就拒绝。",
      "空串在 LeetCode 上视为合法，但本演示要求至少输入一个字符，空串作为“未输入”处理。",
      "必须区分三种非法：右括号多余、左括号多余、左右顺序错误。"
    ],
    terms: [
      "栈：后进先出容器，栈顶是最近压入的元素。",
      "配对映射：右括号到对应左括号的映射，例如 ) → (。",
      "失配：右括号与栈顶不是一对，或栈为空时遇到右括号。",
      "未闭合：扫描结束后仍留在栈里的左括号。"
    ]
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>出现“最近的必须最先闭合”“嵌套结构”这样的词，优先想到栈；本题就是括号匹配的标准模型。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>扫描过程中，栈里始终是尚未匹配的左括号，并且自底向上的顺序就是它们的打开顺序；右括号只能和栈顶配对。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>一个数组当栈，配一张右括号到左括号的映射表；遇到左括号 push，遇到右括号先判空再判栈顶，最后返回栈是否为空。</p>"
  ],

  analogyHtml:
    "<p>生活类比：一摞盘子，每次只能用最上面那个。左括号像是放上一个新盘子，右括号像是要拿走最上面那个盘子，而且必须是与它配套的那一只。</p><ul><li>想拿的盘子不在最上面，说明顺序错了。</li><li>想拿盘子时一个都没有，说明右括号多了。</li><li>全部处理完还剩盘子，说明左括号多了。</li></ul><p>配合第 1 张交互图看入栈与出栈，再切到第 2 张图理解配对映射与三种非法情形。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 反复删除相邻括号对</div><div class=\"compare-body\"><ul><li>反复扫描字符串，删除相邻的 ()、[]、{}，直到不能再删。</li><li>最坏时间 O(n²)，每轮都可能重扫。</li><li>最终为空才合法，实现容易出错。</li></ul><div class=\"compare-highlight\">冗余来源：每次删除后都从头重扫，同一段字符被检查很多遍。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 一次扫描 + 栈</div><div class=\"compare-body\"><ul><li>左括号入栈，右括号匹配栈顶。</li><li>时间 O(n)，空间 O(n)。</li><li>三种非法情形都有明确分支。</li></ul><div class=\"compare-highlight\">优化依据：嵌套结构天然后进先出，栈顶就是唯一可能的配对对象。</div></div></div>",

  insightHtml:
    "<p>状态定义：栈中保存尚未闭合的左括号，顺序为它们的打开顺序；扫描指针 i 之前的字符都已处理。转移：左括号压栈；右括号要求栈非空且栈顶等于它的配对左括号，然后弹出；否则立即失败。</p><p>为什么正确：合法括号串的闭合顺序一定与打开顺序相反，这正是后进先出；反过来，若全程匹配且最终栈空，则每个左括号都恰好被一个右括号闭合，序列合法。</p>",

  proofHtml:
    "<p>初始化：栈为空，尚未扫描任何字符，不变量成立。</p><p>保持：遇到左括号入栈，它成为最新的未闭合需求；遇到右括号，只有栈顶是它的配对左括号时才能闭合，弹出后剩下的需求依然满足后进先出。若不满足，说明顺序或数量已经错了，立即返回 false 不会误判。</p><p>终止：扫描完所有字符后，若栈空，则每个需求都被关闭；若栈非空，则还有左括号没有闭合。所以返回“栈是否为空”恰好等价于合法性。</p>",

  walkthroughHtml:
    "<ol><li>s=\"([)]\"：i=0 压入 (，i=1 压入 [，i=2 遇到 )，栈顶是 [，不匹配，返回 false。</li><li>s=\"{[()]}\"：依次压入 {、[、(；遇到 ) 匹配 ( 并弹出；遇到 ] 匹配 [；遇到 } 匹配 {；最终栈空，返回 true。</li><li>s=\"(\"：只有左括号，扫描后栈深 1，返回 false。</li><li>s=\")\"：右括号遇到空栈，直接返回 false。</li><li>s=\"()[]{}\"：每次右括号都匹配当前栈顶，三对全部弹出，栈空返回 true。</li><li>s=\"((((\"：全程合法压栈，最后栈深 4，返回 false，说明“过程无错”不等于“最终合法”。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(n)",
    best: "O(1)：第一个字符就失配时提前返回",
    worst: "O(n)：全为左括号或全部匹配，需要扫描完",
    amortized: "不适用：每个字符恰好处理一次",
    reason: "每个字符最多一次压栈或弹栈，常数时间；栈深度最坏为 n，所以额外空间 O(n)。",
    prerequisites: ["后进先出", "右括号到左括号的映射", "最终栈空"],
    signals: ["括号匹配", "栈", "三种非法情形"]
  },

  figures: [
    {
      id: "fig-20-stack",
      title: "栈的入与出：最近的先闭合",
      instruction: "点击热点查看压栈、弹栈与失配，切换“匹配成功 / 失配”视角，拖动滑杆对比入栈前后的栈内容。",
      caption: "以 s=\"([)]\" 为例：压入 ( 与 [ 后，遇到 ) 时栈顶是 [，因此失配。",
      svgModes: [
        {
          id: "match",
          label: "匹配视角：压栈与弹栈",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="栈的匹配过程">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "{[()]}"：栈随扫描变化</text>
<text x="380" y="80" text-anchor="middle" font-size="13" fill="var(--text-secondary)">{ → [ → ( → ) 弹出 → ] 弹出 → } 弹出</text>
<rect x="300" y="110" width="160" height="180" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<line x1="300" y1="278" x2="460" y2="278" stroke="var(--text-secondary)" stroke-width="2"/>
<text x="380" y="304" text-anchor="middle" font-size="10" fill="var(--text-secondary)">栈底</text>
<g class="diagram-hotspot" data-hotspot="push" tabindex="0" role="button">
<rect x="40" y="110" width="230" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="155" y="134" text-anchor="middle" font-size="12" fill="var(--text-primary)">左括号：push</text>
<text x="155" y="154" text-anchor="middle" font-size="10" fill="var(--text-secondary)">成为新的栈顶</text>
</g>
<g class="diagram-hotspot" data-hotspot="pop" tabindex="0" role="button">
<rect x="490" y="110" width="230" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="605" y="134" text-anchor="middle" font-size="12" fill="var(--text-primary)">右括号：pop</text>
<text x="605" y="154" text-anchor="middle" font-size="10" fill="var(--text-secondary)">与栈顶配对后弹出</text>
</g>
<g class="diagram-hotspot" data-hotspot="top" tabindex="0" role="button">
<rect x="40" y="190" width="230" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="155" y="214" text-anchor="middle" font-size="12" fill="var(--text-primary)">栈顶是唯一候选</text>
<text x="155" y="234" text-anchor="middle" font-size="10" fill="var(--text-secondary)">右括号不能跳过栈顶</text>
</g>
<g class="diagram-hotspot" data-hotspot="empty" tabindex="0" role="button">
<rect x="490" y="190" width="230" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="605" y="214" text-anchor="middle" font-size="12" fill="var(--text-primary)">最终必须为空</text>
<text x="605" y="234" text-anchor="middle" font-size="10" fill="var(--text-secondary)">否则左括号多余</text>
</g>
</svg>`,
          hotspots: [
            { id: "push", title: "左括号入栈", detail: "遇到左括号就压栈，它成为最新的未闭合需求；因为嵌套必须先内后外，最新的需求必须最先被满足，这正是后进先出的原因。", relatedFrame: "trace" },
            { id: "pop", title: "右括号出栈", detail: "遇到右括号时，只有栈顶等于它的配对左括号才能弹出；弹栈表示这一对已经完成闭合，栈深度减一，继续处理后面的字符。", relatedFrame: "trace" },
            { id: "top", title: "栈顶是唯一候选", detail: "右括号不能跳过栈顶去匹配更早的左括号，否则就破坏了嵌套顺序；例如 ([)] 中 ) 想跳过 [ 去匹配 (，正是非法序列的典型特征。", relatedFrame: "trace" },
            { id: "empty", title: "最终栈空", detail: "扫描结束后若栈非空，说明还有左括号没有闭合；只有中途从未失配且最终栈空，才能判定整个括号串合法。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "mismatch",
          label: "失配视角：三类错误",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="三类非法情形">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">三种非法情形，栈都能区分</text>
<g class="diagram-hotspot" data-hotspot="extra-close" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">右括号多余：扫描到 ) 时栈为空</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例：")" 或 "()）" 之后的 )，没有左括号可配</text>
</g>
<g class="diagram-hotspot" data-hotspot="extra-open" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">左括号多余：扫描结束栈非空</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例："(" 或 "(()"，还剩未闭合的左括号</text>
</g>
<g class="diagram-hotspot" data-hotspot="wrong-order" tabindex="0" role="button">
<rect x="40" y="212" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">顺序错误：栈顶与右括号不是一对</text>
<text x="380" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">例："([)]"，数量都对，顺序却错了</text>
</g>
<g class="diagram-hotspot" data-hotspot="early" tabindex="0" role="button">
<rect x="40" y="282" width="680" height="46" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="309" text-anchor="middle" font-size="11" fill="var(--text-primary)">前两类能靠计数发现，第三类必须靠栈</text>
</g>
</svg>`,
          hotspots: [
            { id: "extra-close", title: "右括号多余", detail: "扫描到右括号时栈为空，说明它没有可以配对的左括号；例如输入单个右括号 )，第一个字符就会触发返回 false，这是三种非法里最早暴露的一种。", relatedFrame: "trace" },
            { id: "extra-open", title: "左括号多余", detail: "扫描结束后栈里还有左括号，说明它们没有等到闭合；例如 ((( 全程没有失配，但最终栈深度为 3，仍然非法。", relatedFrame: "trace" },
            { id: "wrong-order", title: "顺序错误", detail: "右括号与栈顶类型不同，例如 ([)] 中 ) 遇到栈顶 [；此时数量完全平衡，却违反了后进先出，只有栈能发现这种错误。", relatedFrame: "trace" },
            { id: "early", title: "谁负责哪类错误", detail: "计数法能发现前两类数量问题，却无法发现顺序错误；栈同时覆盖三类，这就是它成为标准解法的原因。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      beforeAfter: {
        beforeLabel: "入栈前：栈顶是 [",
        afterLabel: "弹栈后：栈顶是 (",
        sliderLabel: "对比滑杆：拖动查看一次配对前后的栈内容",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"入栈前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">入栈前：栈 = [ (, [ ]</text><text x=\"380\" y=\"172\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">下一个字符是 )，它需要栈顶是 (</text><text x=\"380\" y=\"202\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">但栈顶是 [，所以失配</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"弹栈后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\" stroke-width=\"1.5\"/><text x=\"380\" y=\"140\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">若栈 = [ ( ] 且字符是 )</text><text x=\"380\" y=\"172\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">栈顶 ( 与 ) 配对，弹出后栈 = [ ]</text><text x=\"380\" y=\"202\" text-anchor=\"middle\" font-size=\"12\" fill=\"var(--text-secondary)\">配对成功，继续扫描下一个字符</text></svg>"
      }
    },
    {
      id: "fig-20-map",
      title: "配对映射：右括号查左括号",
      instruction: "切换“映射表 / 计数法”视角，点击热点查看 ) → ( 等映射，以及计数法在顺序错误前为何失效。",
      caption: "六种括号只需三对映射：) → (，] → [，} → {。",
      svgModes: [
        {
          id: "pairs",
          label: "映射表：三对六种字符",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="括号映射表">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">pairs = { ")": "(", "]": "[", "}": "{" }</text>
<g class="diagram-hotspot" data-hotspot="round" tabindex="0" role="button">
<rect x="60" y="80" width="200" height="70" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="160" y="112" text-anchor="middle" font-size="20" fill="var(--text-primary)">( ↔ )</text>
<text x="160" y="136" text-anchor="middle" font-size="10" fill="var(--text-secondary)">圆括号</text>
</g>
<g class="diagram-hotspot" data-hotspot="square" tabindex="0" role="button">
<rect x="280" y="80" width="200" height="70" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="112" text-anchor="middle" font-size="20" fill="var(--text-primary)">[ ↔ ]</text>
<text x="380" y="136" text-anchor="middle" font-size="10" fill="var(--text-secondary)">方括号</text>
</g>
<g class="diagram-hotspot" data-hotspot="curly" tabindex="0" role="button">
<rect x="500" y="80" width="200" height="70" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="600" y="112" text-anchor="middle" font-size="20" fill="var(--text-primary)">{ ↔ }</text>
<text x="600" y="136" text-anchor="middle" font-size="10" fill="var(--text-secondary)">花括号</text>
</g>
<g class="diagram-hotspot" data-hotspot="lookup" tabindex="0" role="button">
<rect x="60" y="180" width="640" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
<text x="380" y="204" text-anchor="middle" font-size="12" fill="var(--text-primary)">遇到右括号：want = pairs[ch]，再比较 stack[stack.length - 1]</text>
<text x="380" y="224" text-anchor="middle" font-size="10" fill="var(--text-secondary)">一次查表 + 一次栈顶访问，都是常数时间</text>
</g>
<g class="diagram-hotspot" data-hotspot="both" tabindex="0" role="button">
<rect x="60" y="262" width="640" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="286" text-anchor="middle" font-size="12" fill="var(--text-primary)">左括号：直接入栈；右括号：查表匹配</text>
<text x="380" y="306" text-anchor="middle" font-size="10" fill="var(--text-secondary)">两种分支合起来恰好覆盖所有字符</text>
</g>
</svg>`,
          hotspots: [
            { id: "round", title: "圆括号映射", detail: "右括号 ) 对应左括号 (；查表得到期望值后再与栈顶比较，相等才弹出，不相等就立即失败，这套判断对所有括号类型通用。", relatedFrame: "trace" },
            { id: "square", title: "方括号映射", detail: "右括号 ] 对应左括号 [。映射表把六种字符压缩成三对配对关系，代码只需要写一次比较逻辑，新增类型也只需加一行。", relatedFrame: "trace" },
            { id: "curly", title: "花括号映射", detail: "右括号 } 对应左括号 {。如果题目扩展到更多括号类型，只需在映射表里增加条目，主循环与栈操作完全不用修改。", relatedFrame: "trace" },
            { id: "lookup", title: "查表 + 栈顶", detail: "右括号处理只有两步：查映射得到 want，再访问栈顶。两步都是常数时间，所以总复杂度由扫描长度决定。", relatedFrame: "trace" },
            { id: "both", title: "两类分支互补", detail: "左括号入栈、右括号查表，每个字符恰好走一个分支；没有遗漏也没有重复，这是代码能保持简洁的原因。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch"]
        },
        {
          id: "counter",
          label: "计数法：数量对但顺序错",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="计数法的局限">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">s = "([)]"：六个计数器全部配平</text>
<g class="diagram-hotspot" data-hotspot="counts" tabindex="0" role="button">
<rect x="40" y="72" width="680" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
<text x="380" y="96" text-anchor="middle" font-size="12" fill="var(--text-primary)">( 1 / ) 1，[ 1 / ] 1，{ 0 / } 0</text>
<text x="380" y="116" text-anchor="middle" font-size="10" fill="var(--text-secondary)">每类左右数量都相等，计数法判定为合法</text>
</g>
<g class="diagram-hotspot" data-hotspot="why" tabindex="0" role="button">
<rect x="40" y="142" width="680" height="56" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
<text x="380" y="166" text-anchor="middle" font-size="12" fill="var(--text-primary)">但真实的闭合顺序：) 到来时栈顶是 [</text>
<text x="380" y="186" text-anchor="middle" font-size="10" fill="var(--text-secondary)">数量相等掩盖了顺序错误</text>
</g>
<g class="diagram-hotspot" data-hotspot="prefix" tabindex="0" role="button">
<rect x="40" y="212" width="680" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
<text x="380" y="236" text-anchor="middle" font-size="12" fill="var(--text-primary)">前缀计数也不为负：每步右括号都没有超过左括号</text>
<text x="380" y="256" text-anchor="middle" font-size="10" fill="var(--text-secondary)">所以“前缀非负 + 最终配平”仍不是充分条件</text>
</g>
<g class="diagram-hotspot" data-hotspot="stack-fix" tabindex="0" role="button">
<rect x="40" y="282" width="680" height="46" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
<text x="380" y="309" text-anchor="middle" font-size="11" fill="var(--text-primary)">补上顺序信息：栈顶必须等于当前右括号的配对</text>
</g>
</svg>`,
          hotspots: [
            { id: "counts", title: "计数全部配平", detail: "六种计数显示圆括号与方括号都成对，计数法据此判定合法；这正是它最危险的地方：数量信息完全正确，结论却错了。", relatedFrame: "contrast" },
            { id: "why", title: "顺序错误", detail: "真实的扫描顺序是先 ( 再 [，然后遇到 )；此时最近的未闭合是 [，) 不能越过它，栈会立即报告失配，而计数法毫无察觉。", relatedFrame: "contrast" },
            { id: "prefix", title: "前缀非负也不够", detail: "每一步右括号数量都没有超过左括号，所以前缀条件成立；但它只约束数量，不约束类型顺序，([)] 仍然满足。", relatedFrame: "contrast" },
            { id: "stack-fix", title: "栈补上顺序", detail: "栈顶保存最近的左括号，右括号必须与它同类型；这条额外约束正好排除了数量法放过的所有顺序错误。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-stack",
      title: "主解法 trace：栈匹配括号",
      kind: "trace",
      visualizerType: "stack-queue",
      summary:
        "该场景逐帧演示栈解法：左括号压栈，右括号与栈顶比对后弹出，失配立即返回，最后检查栈空。与计数法对照场景相比，它多了顺序信息，能识别 ([)] 这类数量正确但顺序错误的输入。",
      presets: [
        { label: "常规：嵌套合法", value: "{[()]}", explanation: "常规用例，三对括号依次弹出，最终栈空返回 true。" },
        { label: "边界：单个左括号", value: "(", explanation: "边界用例，扫描后栈非空，返回 false。" },
        { label: "反直觉：数量对顺序错", value: "([)]", explanation: "反直觉用例，) 遇到栈顶 [ 立即失配。" }
      ],
      inputHint: {
        hint: "输入格式：只含 ()[]{} 的括号串",
        placeholder: "例如: {[()]}",
        example: "{[()]}",
        limits: "长度 1~30；空串、其他字符、超长都返回 ok:false。"
      },
      parseInput: parseLc0020Input,
      code: {
        py: "def is_valid(s):\n    stack = []\n    pairs = {\")\": \"(\", \"]\": \"[\", \"}\": \"{\"}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack[-1] != pairs[ch]:\n                return False\n            stack.pop()\n        else:\n            stack.append(ch)\n    return not stack",
        js: "function isValid(s) {\n  const stack = [];\n  const pairs = { \")\": \"(\", \"]\": \"[\", \"}\": \"{\" };\n  for (const ch of s) {\n    if (Object.prototype.hasOwnProperty.call(pairs, ch)) {\n      if (stack.length === 0 || stack[stack.length - 1] !== pairs[ch]) {\n        return false;\n      }\n      stack.pop();\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}"
      },
      lineNotes: {
        py: {
          "2": "栈初始为空。",
          "3": "右括号到左括号的映射。",
          "4": "逐字符扫描。",
          "5": "判断是否为右括号。",
          "6": "栈空或栈顶不匹配都非法。",
          "7": "立即返回 false。",
          "8": "配对成功，弹出栈顶。",
          "10": "左括号压栈。",
          "11": "最终栈空才合法。"
        },
        js: {
          "2": "栈。",
          "3": "映射表。",
          "4": "遍历字符串。",
          "5": "是否右括号。",
          "6": "判空与栈顶比较。",
          "7": "失配返回。",
          "8": "弹栈。",
          "10": "压栈。",
          "13": "栈空判定。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：栈中自底向上是尚未匹配的左括号，右括号只能与栈顶配对。",
      quizPromptCount: 1,
      ariaLabel: "有效括号动画舞台：输入括号串、扫描指针与栈容器同步。"
    },
    {
      id: "scene-contrast-counter",
      title: "对照：只数数量的计数法",
      kind: "contrast",
      visualizerType: "hash-map",
      summary:
        "该场景用哈希计数面板演示“只数括号数量”的做法：分别维护六种括号的计数，最终全部配平就判合法。它在 ([)] 上会误判，从而说明为什么必须用栈保存顺序。",
      presets: [
        { label: "常规：全部合法", value: "()[]{}", explanation: "计数全部配平，且栈也判合法，两种方法一致。" },
        { label: "边界：单个右括号", value: "]", explanation: "计数变成负数，计数法也能发现非法。" },
        { label: "反直觉：数量对顺序错", value: "([)]", explanation: "计数全部配平但栈判非法，暴露计数法的缺陷。" }
      ],
      inputHint: {
        hint: "输入格式：只含 ()[]{} 的括号串",
        placeholder: "例如: ([)]",
        example: "([)]",
        limits: "长度 1~30；空串、其他字符、超长都返回 ok:false。"
      },
      parseInput: parseLc0020Input,
      code: {
        py: "def is_valid_counter(s):\n    balance = {\"()\": 0, \"[]\": 0, \"{}\": 0}\n    open_to_pair = {\"(\": \"()\", \"[\": \"[]\", \"{\": \"{}\"}\n    close_to_pair = {\")\": \"()\", \"]\": \"[]\", \"}\": \"{}\"}\n    for ch in s:\n        if ch in open_to_pair:\n            balance[open_to_pair[ch]] += 1\n        else:\n            key = close_to_pair[ch]\n            balance[key] -= 1\n            if balance[key] < 0:\n                return False\n    return all(v == 0 for v in balance.values())",
        js: "function isValidCounter(s) {\n  const balance = { \"()\": 0, \"[]\": 0, \"{}\": 0 };\n  const openToPair = { \"(\": \"()\", \"[\": \"[]\", \"{\": \"{}\" };\n  const closeToPair = { \")\": \"()\", \"]\": \"[]\", \"}\": \"{}\" };\n  for (const ch of s) {\n    if (openToPair[ch]) {\n      balance[openToPair[ch]] += 1;\n    } else {\n      const key = closeToPair[ch];\n      balance[key] -= 1;\n      if (balance[key] < 0) return false;\n    }\n  }\n  return Object.values(balance).every((v) => v === 0);\n}"
      },
      lineNotes: {
        py: {
          "2": "三个配平计数器。",
          "3": "左括号到配对键的映射。",
          "4": "右括号到配对键的映射。",
          "5": "扫描每个字符。",
          "6": "左括号分支。",
          "7": "对应配平加一。",
          "8": "右括号分支。",
          "9": "找到所属配对。",
          "10": "配平减一。",
          "11": "净值为负说明右括号多了。",
          "12": "提前返回。",
          "13": "三个净值全部为零才判合法。"
        },
        js: {
          "2": "配平计数器。",
          "3": "左括号映射。",
          "4": "右括号映射。",
          "5": "遍历。",
          "6": "左括号分支。",
          "7": "加一。",
          "9": "配对键。",
          "10": "减一。",
          "11": "负数检测。",
          "14": "全部为零判定。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：计数只反映出现次数，不反映嵌套顺序；数量配平是必要条件而非充分条件。",
      quizPromptCount: 1,
      ariaLabel: "计数法动画舞台：六种括号的哈希计数面板与当前字符高亮同步。"
    }
  ],

  pitfalls: [
    {
      title: "右括号时忘记先判栈空",
      badHtml: "<p>错误做法：直接读取 stack[stack.length - 1] 再比较。</p>",
      goodHtml: "<p>正确做法：先判断栈是否为空，再比较栈顶。</p>",
      badCode: "if (stack[stack.length - 1] !== pairs[ch]) return false; // 空栈时 undefined",
      goodCode: "if (stack.length === 0 || stack[stack.length - 1] !== pairs[ch]) return false;",
      why: "输入以右括号开头时栈为空，下标 -1 取到 undefined，比较结果虽然可能碰巧为 false，但语义错误且依赖运气。"
    },
    {
      title: "最后忘记检查栈空",
      badHtml: "<p>错误做法：循环中没有失配就 return true。</p>",
      goodHtml: "<p>正确做法：return stack.length === 0。</p>",
      badCode: "return true; // ((( 也会被判合法",
      goodCode: "return stack.length === 0;",
      why: "多余的左括号不会在中途报错，只会在栈里留下元素；必须要求最终栈空。"
    },
    {
      title: "用计数法代替栈",
      badHtml: "<p>错误做法：只统计左右括号数量是否相等。</p>",
      goodHtml: "<p>正确做法：用栈保存顺序，计数最多作为辅助检查。</p>",
      badCode: "return countOpen === countClose; // ([)] 被误判",
      goodCode: "// 用栈：右括号必须匹配栈顶\nreturn stack.length === 0;",
      why: "数量相等只是必要条件；([)] 的数量完全正确，但闭合顺序违反后进先出。"
    }
  ],

  interview: [
    {
      question: "为什么括号匹配必须用栈，而不能只用计数器？",
      answer:
        "因为合法括号串要求嵌套顺序：最近打开的必须最先关闭，这是后进先出。计数器只保存数量，无法知道当前最近的未闭合是哪一种；([)] 的数量全部正确却不是合法序列。栈顶恰好保存最近未闭合的左括号，所以能判断顺序。",
      followUp: "如果只有一种括号，计数法够用吗？"
    },
    {
      question: "合法括号串有哪些等价判据？",
      answer:
        "常见有三条：任意前缀中左括号数不少于右括号数；左右总数相等；同类型括号满足嵌套。前两条对单一括号类型是充要的，多种括号时还必须加上类型匹配，也就是栈检查。",
      followUp: "如何用这些判据生成所有合法括号串？"
    },
    {
      question: "如果要求返回最长有效括号子串的长度，怎么改？",
      answer:
        "这是 Hot 100 的 32 题：可以在栈底放一个哨兵下标，遇到右括号时弹出，若栈空则把当前下标压入作为新的边界，否则用当前下标减栈顶更新答案。也可以在动态规划或双向扫描中完成。",
      followUp: "为什么栈里存下标而不是字符？"
    }
  ],

  quiz: [
    {
      question: "\"([)]\" 是否合法？",
      options: ["否，) 与栈顶 [ 不匹配", "是，数量都成对", "是，前缀都非负"],
      answerIndex: 0,
      explanation: "数量虽对，但闭合顺序违反后进先出。"
    },
    {
      question: "遇到右括号时，正确的处理顺序是？",
      options: ["先判栈空，再比较栈顶，匹配则弹出", "先弹出，再比较", "直接压栈"],
      answerIndex: 0,
      explanation: "空栈没有栈顶可比较；匹配后才弹出。"
    },
    {
      question: "扫描结束后还应该检查什么？",
      options: ["栈是否为空", "栈是否满", "第一个字符是否是左括号"],
      answerIndex: 0,
      explanation: "栈非空意味着还有左括号没有闭合。"
    },
    {
      question: "栈解法的空间复杂度是？",
      options: ["O(n)", "O(1)", "O(log n)"],
      answerIndex: 0,
      explanation: "最坏情况栈里有 n 个未闭合的左括号。"
    }
  ],

  relatedProblems: [
    { id: "lc0022", reason: "括号生成：同样维护未闭合数量，只是从判定变成枚举所有合法序列。" },
    { id: "lc0032", reason: "最长有效括号：栈保存下标而不是字符，是本题的进阶版本。" }
  ],
  relatedTopicIds: ["04-stack-queue"]
};

export default PROBLEM_DATA;
