/* ==========================================================================
   04-stack-queue.js — 专题 04：栈与队列
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "04-stack-queue",
  order: 4,
  title: "栈与队列",
  subtitle: "叠盘子的后进先出 vs 食堂排队的先进先出，两种最朴素的秩序",
  level: "基础",
  estimatedTime: "45 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：洗盘子叠放 vs 食堂打饭排队</p>
    <p>
      栈和队列在日常编程中无处不在，它们的区别就藏在最直观的秩序里：
    </p>
    <ul>
      <li><strong>栈（Stack，后进先出 LIFO）</strong>：就像往桶里叠盘子，<strong>最后放上去的那只盘子，永远最先被拿走</strong>。浏览器“后退”按钮、代码函数调用栈、括号嵌套匹配全都是栈！</li>
      <li><strong>队列（Queue，先进先出 FIFO）</strong>：就像食堂打饭排队，<strong>先到的人先打饭离开，新来的人排在队尾</strong>。消息队列、BFS 一层层水波纹扩散全靠队列！</li>
    </ul>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 误区：用普通数组头部出队 shift / pop(0)</div>
        <div class="compare-body">
          <ul>
            <li>很多人写队列直接用 <code>arr.shift()</code>（JS）或 <code>arr.pop(0)</code>（Python）。</li>
            <li>数组每次删掉第 0 个元素，后面 <code>n-1</code> 个元素都要集体往前挪一位，单次出队退化成 <strong>O(n)</strong>！</li>
            <li>括号匹配不用栈而反复做字符串 <code>replace("()", "")</code>，时间会退化到 <strong>O(n²)</strong>。</li>
          </ul>
          <div class="compare-highlight">错误用底层数组模拟队列头部出队，会让 BFS 整体变慢一个数量级！</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 正确实践：真 O(1) 的双端队列 / 循环数组</div>
        <div class="compare-body">
          <ul>
            <li>Python 队列务必用 <code>collections.deque</code>（<code>popleft()</code> 是严格 <strong>O(1)</strong>）。</li>
            <li>JS 若队列很长，可以用 <code>head</code> 索引指针或<strong>循环队列（取模环绕）</strong>做到真 O(1)。</li>
            <li>括号匹配用栈一次扫描，每个括号只进栈 1 次、出栈 1 次 → 严格 <strong>O(n)</strong>。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“最近相关性 / 嵌套对称”想栈；“按先后波次扩散”想队列。</strong></div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "循环队列取模环绕原理图",
    instruction: "切换视角并点击高亮区域，理解为什么用 (rear + 1) % cap 可以防止数组“假溢出”。",
    modes: [
      {
        id: "circular-queue",
        label: "循环队列取模机制",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="循环队列取模原理图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="ring-wrap" tabindex="0">
              <circle cx="230" cy="180" r="108" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="2.5"/>
              <circle cx="230" cy="180" r="56" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="230" y="176" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)">容量 cap = 4</text>
              <text x="230" y="196" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--accent)">idx % 4</text>
              <circle cx="230" cy="72" r="18" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="230" y="77" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">0</text>
              <circle cx="338" cy="180" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
              <text x="338" y="185" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">1</text>
              <circle cx="230" cy="288" r="18" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
              <text x="230" y="293" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">2</text>
              <circle cx="122" cy="180" r="18" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <text x="122" y="185" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">3</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="front-ptr" tabindex="0">
              <rect x="408" y="48" width="300" height="78" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="428" y="76" font-size="14" font-weight="700" fill="var(--algo-ptr-a)">出队指针 front</text>
              <text x="428" y="102" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">front = (front + 1) % cap</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="rear-ptr" tabindex="0">
              <rect x="408" y="142" width="300" height="78" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-b)" stroke-width="2"/>
              <text x="428" y="170" font-size="14" font-weight="700" fill="var(--algo-ptr-b)">入队指针 rear</text>
              <text x="428" y="196" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">rear = (rear + 1) % cap</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="full-empty" tabindex="0">
              <rect x="408" y="236" width="300" height="78" rx="10" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="428" y="264" font-size="14" font-weight="700" fill="var(--algo-done-border)">用 size 区分队空和队满</text>
              <text x="428" y="290" font-size="12" font-family="var(--font-mono)" fill="var(--text-secondary)">size == 0 空 | size == cap 满</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "ring-wrap",
            title: "什么是“假溢出”？为什么取模就能解决？",
            detail: "如果用普通数组，元素从前面出队后，前面空出大片位置，但 rear 已经顶到数组最右端进不去了，这就是“假溢出”。用 (index + 1) % cap 后，走到 3 再 +1 就变成 4 % 4 = 0，无缝回到数组开头继续复用空槽！",
          },
          {
            id: "front-ptr",
            title: "front：永远指向当前队头元素",
            detail: "出队时不需要把数组元素全部前移，只需读出 q[front]，然后把 front = (front + 1) % cap，真正 O(1) 时间！",
          },
          {
            id: "rear-ptr",
            title: "rear：指向下一个可写入的空位",
            detail: "入队时把新元素放到 q[rear]，然后 rear = (rear + 1) % cap，同时 count += 1。",
          },
          {
            id: "full-empty",
            title: "为什么建议多维护一个 count / size 变量？",
            detail: "只靠 front == rear 无法区分“队列全空”和“队列全满”。最直观不易写错的方法就是维护一个整数 size：size === 0 为空，size === cap 为满，不用牺牲一个空槽！",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "valid-parentheses",
      title: "1. 栈的经典应用：有效的括号匹配",
      problemSummary:
        "给定只包括 '('、')'、'{'、'}'、'['、']' 的字符串，判断括号是否成对且嵌套顺序正确。遇到左括号入栈等待匹配，遇到右括号必须与栈顶的左括号正好配对。",
      visualizerType: "stack-queue",
      presets: [
        { label: '合法嵌套 "{[()]}"', value: "{[()]}" },
        { label: '交叉错误 "([)]"', value: "([)]" },
        { label: '多右括号 "()]"', value: "()]" },
      ],
      inputHint: {
        hint: "输入由 ()[]{} 组成的字符串（长度 1 ~ 12），如：{[()]}",
        placeholder: "例如: {[()]}",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s || s.length > 12) return { ok: false, error: "请输入长度为 1 ~ 12 的括号字符串。" };
        if (!/^[()\[\]{}]+$/.test(s)) {
          return { ok: false, error: "只能包含括号字符 ( ) [ ] { }。" };
        }
        return { ok: true, data: s };
      },
      code: {
        py: [
          "def is_valid(s):",
          "    pairs = {')': '(', ']': '[', '}': '{'}",
          "    stack = []",
          "    for ch in s:",
          "        if ch not in pairs:",
          "            stack.append(ch)",
          "        else:",
          "            if not stack or stack[-1] != pairs[ch]:",
          "                return False",
          "            stack.pop()",
          "    return len(stack) == 0",
        ].join("\n"),
        js: [
          "function isValid(s) {",
          "  const pairs = { ')': '(', ']': '[', '}': '{' };",
          "  const stack = [];",
          "  for (const ch of s) {",
          "    if (!pairs[ch]) {",
          "      stack.push(ch);",
          "    } else {",
          "      if (!stack.length || stack[stack.length - 1] !== pairs[ch]) {",
          "        return false;",
          "      }",
          "      stack.pop();",
          "    }",
          "  }",
          "  return stack.length === 0;",
          "}",
        ].join("\n"),
      },
      generateSteps(s) {
        const pairs = { ")": "(", "]": "[", "}": "{" };
        const chars = s.split("");
        const stack = [];
        const steps = [];
        let promptAdded = false;

        const makeVisual = (idx, activeState, stackTopState) => ({
          type: "stack-queue",
          inputArray: {
            type: "array",
            items: chars.map((c, i) => ({
              value: c,
              state: i < idx ? "done" : i === idx ? activeState : "idle",
            })),
            pointers: idx >= 0 && idx < chars.length ? [{ index: idx, name: "ch", color: "a" }] : [],
          },
          containers: [
            {
              title: "匹配栈 stack",
              kind: "stack",
              items: stack.map((v, i) => ({
                value: v,
                state: i === stack.length - 1 && stackTopState ? stackTopState : "idle",
              })),
            },
          ],
        });

        steps.push({
          stepIndex: 0,
          title: "初始化空栈与映射表",
          description: `准备逐个读取 "${s}" 中的字符，左括号入栈，右括号尝试与栈顶配对。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [{ name: "stack", value: "[]", changed: true }],
          visual: makeVisual(-1, "idle"),
        });

        for (let i = 0; i < chars.length && steps.length < MAX_STEPS; i += 1) {
          const ch = chars[i];
          if (!pairs[ch]) {
            stack.push(ch);
            steps.push({
              stepIndex: steps.length,
              title: `遇到左括号 '${ch}'，压入栈顶`,
              description: `'${ch}' 是左括号，暂时找不到另一半，先压入栈顶等待后续右括号来匹配。`,
              codeLines: { py: [4, 5, 6], js: [4, 5, 6] },
              variables: [
                { name: "ch", value: `'${ch}'`, changed: true },
                { name: "stack", value: `[${stack.join(",")}]`, changed: true },
              ],
              visual: makeVisual(i, "active", "active"),
            });
          } else {
            const need = pairs[ch];
            const top = stack.length ? stack[stack.length - 1] : null;
            const matchOk = top === need;

            const checkFrame = {
              stepIndex: steps.length,
              title: `遇到右括号 '${ch}'，需要栈顶是 '${need}'`,
              description: !stack.length
                ? `栈已经空了！右括号 '${ch}' 没有左括号可配对，直接判定无效（False）。`
                : matchOk
                ? `栈顶正好是 '${top}'，与 '${ch}' 完美配对！准备弹出栈顶。`
                : `栈顶是 '${top}'，而不是 '${need}'！嵌套顺序错乱，直接判定无效（False）。`,
              codeLines: matchOk ? { py: [7, 8, 10], js: [7, 8, 11] } : { py: [7, 8, 9], js: [7, 8, 9] },
              variables: [
                { name: "ch", value: `'${ch}'`, changed: true },
                { name: "期待栈顶", value: `'${need}'` },
                { name: "实际栈顶", value: top ? `'${top}'` : "空", changed: true },
              ],
              visual: makeVisual(i, matchOk ? "done" : "error", matchOk ? "done" : "error"),
            };

            if (!promptAdded && stack.length > 0) {
              promptAdded = true;
              checkFrame.quizPrompt = {
                question: `当前读到 '${ch}'，而栈顶是 '${top}'，此时应该？`,
                options: [
                  "只有栈顶恰好等于对应的左括号时才弹出，否则直接返回 False",
                  "把栈里所有元素都翻一遍看有没有配对的",
                  "忽略这个右括号继续往后看",
                ],
                answerIndex: 0,
                explanation: "括号必须“最近邻配对”！最晚进来的左括号必须最先被关闭，所以只看栈顶即可，不对就直接失败。",
              };
            }

            steps.push(checkFrame);
            if (!matchOk) return steps;

            stack.pop();
            steps.push({
              stepIndex: steps.length,
              title: `配对成功，弹出 '${top}'`,
              description: `弹出一对括号 '${top}${ch}'，当前栈剩余：[${stack.join(", ")}]。`,
              codeLines: { py: [10], js: [11] },
              variables: [{ name: "stack", value: `[${stack.join(",")}]`, changed: true }],
              visual: makeVisual(i, "done", "idle"),
            });
          }
        }

        const allEmpty = stack.length === 0;
        steps.push({
          stepIndex: steps.length,
          title: allEmpty ? "全部配对且栈已清空 → 返回 True！" : "遍历结束但栈未空 → 返回 False！",
          description: allEmpty
            ? "所有括号均已成功闭合，栈为空，字符串合法！"
            : `字符串扫描完毕，但栈里还剩未闭合的左括号 [${stack.join(", ")}]，返回 False！`,
          codeLines: { py: [11], js: [14] },
          variables: [{ name: "结果", value: allEmpty ? "True" : "False", changed: true }],
          visual: makeVisual(chars.length, "idle", allEmpty ? "done" : "error"),
        });
        return steps;
      },
    },

    {
      id: "two-stacks-queue",
      title: "2. 经典面试题：用两个栈实现队列",
      problemSummary:
        "只使用两个后进先出栈（输入栈 inStack 和输出栈 outStack），实现先进先出队列的 push 和 pop 操作。核心技巧：仅在 outStack 为空时，把 inStack 整批倒腾过来。",
      visualizerType: "stack-queue",
      presets: [
        { label: "push 1,2,3 → pop → push 4 → pop", value: "push 1, push 2, push 3, pop, push 4, pop" },
        { label: "连续交错 push 10 → pop → push 20,30 → pop", value: "push 10, pop, push 20, push 30, pop" },
      ],
      inputHint: {
        hint: "输入逗号分隔的操作序列（push X 或 pop，最多 8 步），如：push 1, push 2, pop",
        placeholder: "例如: push 1, push 2, push 3, pop, push 4, pop",
      },
      parseInput(raw) {
        const tokens = String(raw || "").split(/[,，]+/).map((s) => s.trim()).filter(Boolean);
        if (!tokens.length || tokens.length > 8) {
          return { ok: false, error: "请输入 1 到 8 个操作指令。" };
        }
        const ops = [];
        for (const t of tokens) {
          const pushMatch = /^push\s+(-?\d+)$/i.exec(t);
          if (pushMatch) {
            ops.push({ op: "push", val: Number(pushMatch[1]) });
          } else if (/^pop$/i.test(t)) {
            ops.push({ op: "pop" });
          } else {
            return { ok: false, error: `无法识别指令 "${t}"，仅支持 "push 数字" 或 "pop"。` };
          }
        }
        return { ok: true, data: ops };
      },
      code: {
        py: [
          "class MyQueue:",
          "    def __init__(self):",
          "        self.in_stk, self.out_stk = [], []",
          "    def push(self, x):",
          "        self.in_stk.append(x)",
          "    def pop(self):",
          "        if not self.out_stk:",
          "            while self.in_stk:",
          "                self.out_stk.append(self.in_stk.pop())",
          "        return self.out_stk.pop()",
        ].join("\n"),
        js: [
          "class MyQueue {",
          "  constructor() { this.inStk = []; this.outStk = []; }",
          "  push(x) {",
          "    this.inStk.push(x);",
          "  }",
          "  pop() {",
          "    if (!this.outStk.length) {",
          "      while (this.inStk.length) {",
          "        this.outStk.push(this.inStk.pop());",
          "      }",
          "    }",
          "    return this.outStk.pop();",
          "  }",
          "}",
        ].join("\n"),
      },
      generateSteps(ops) {
        const inStk = [];
        const outStk = [];
        const steps = [];
        let promptAdded = false;

        const makeVisual = (inState, outState) => ({
          type: "stack-queue",
          containers: [
            {
              title: "输入栈 inStack",
              kind: "stack",
              items: inStk.map((v, i) => ({
                value: v,
                state: i === inStk.length - 1 && inState ? inState : "idle",
              })),
            },
            {
              title: "输出栈 outStack",
              kind: "stack",
              items: outStk.map((v, i) => ({
                value: v,
                state: i === outStk.length - 1 && outState ? outState : "idle",
              })),
            },
          ],
        });

        steps.push({
          stepIndex: 0,
          title: "初始化两个空栈 inStack 与 outStack",
          description: "inStack 专门负责接收新入队元素；outStack 专门负责把最老元素放在栈顶供出队。",
          codeLines: { py: [2, 3], js: [2] },
          variables: [
            { name: "inStack", value: "[]" },
            { name: "outStack", value: "[]" },
          ],
          visual: makeVisual(),
        });

        for (let k = 0; k < ops.length && steps.length < MAX_STEPS; k += 1) {
          const item = ops[k];
          if (item.op === "push") {
            inStk.push(item.val);
            steps.push({
              stepIndex: steps.length,
              title: `指令 push(${item.val})：直接压入 inStack`,
              description: `新元素 ${item.val} 压入输入栈 inStack 栈顶，O(1) 完成。`,
              codeLines: { py: [4, 5], js: [3, 4] },
              variables: [
                { name: "操作", value: `push(${item.val})`, changed: true },
                { name: "inStack", value: `[${inStk.join(",")}]`, changed: true },
                { name: "outStack", value: `[${outStk.join(",")}]` },
              ],
              visual: makeVisual("active", null),
            });
          } else {
            if (!outStk.length && !inStk.length) {
              steps.push({
                stepIndex: steps.length,
                title: "指令 pop()：队列为空，跳过",
                description: "两个栈都为空，无法弹出元素。",
                codeLines: { py: [6], js: [6] },
                variables: [{ name: "操作", value: "pop() -> 空", changed: true }],
                visual: makeVisual("error", "error"),
              });
              continue;
            }

            if (!outStk.length) {
              const transferFrame = {
                stepIndex: steps.length,
                title: "outStack 为空！准备把 inStack 整批倒腾过来",
                description: `因为 outStack 空了，把 inStack=[${inStk.join(",")}] 逐个弹出并压入 outStack，完成“负负得正”的顺序翻转！`,
                codeLines: { py: [7, 8], js: [7, 8] },
                variables: [
                  { name: "inStack", value: `[${inStk.join(",")}]` },
                  { name: "outStack", value: "[] (空)" },
                ],
                visual: makeVisual("swap", "idle"),
              };
              if (!promptAdded) {
                promptAdded = true;
                transferFrame.quizPrompt = {
                  question: "如果之后执行 push(4) 时 outStack 里还有元素，能把 4 直接倒进 outStack 吗？",
                  options: [
                    "可以，这样出队更快",
                    "绝对不行！必须等 outStack 彻底为空才能整批倒腾，否则老元素会被新元素压住",
                    "随便放哪个栈都行",
                  ],
                  answerIndex: 1,
                  explanation: "如果在 outStack 还没空时就倒腾，新来的元素就会盖在旧元素上面，破坏先进先出顺序！",
                };
              }
              steps.push(transferFrame);

              while (inStk.length && steps.length < MAX_STEPS) {
                const moved = inStk.pop();
                outStk.push(moved);
                steps.push({
                  stepIndex: steps.length,
                  title: `倒腾元素 ${moved}：inStack → outStack`,
                  description: `将 ${moved} 从 inStack 弹出并压入 outStack。`,
                  codeLines: { py: [8, 9], js: [8, 9] },
                  variables: [
                    { name: "inStack", value: `[${inStk.join(",")}]`, changed: true },
                    { name: "outStack", value: `[${outStk.join(",")}]`, changed: true },
                  ],
                  visual: makeVisual("swap", "swap"),
                });
              }
            }

            const popped = outStk.pop();
            steps.push({
              stepIndex: steps.length,
              title: `指令 pop()：从 outStack 栈顶弹出 ${popped}`,
              description: `最先入队的元素 ${popped} 正好位于 outStack 栈顶，直接弹出返回！`,
              codeLines: { py: [10], js: [12] },
              variables: [
                { name: "出队结果", value: String(popped), changed: true },
                { name: "inStack", value: `[${inStk.join(",")}]` },
                { name: "outStack", value: `[${outStk.join(",")}]`, changed: true },
              ],
              visual: makeVisual(null, "done"),
            });
          }
        }
        return steps;
      },
    },

    {
      id: "circular-queue-ops",
      title: "3. 循环队列入队与出队可视化",
      problemSummary:
        "用固定容量 cap = 4 的数组实现循环队列，通过 front、rear 与 (idx + 1) % cap 实现空间复用与真 O(1) 入队出队。",
      visualizerType: "stack-queue",
      presets: [
        { label: "绕回测试：入3出2再入2", value: "enq 10, enq 20, enq 30, deq, deq, enq 40, enq 50" },
        { label: "队满测试：连续入5个", value: "enq 1, enq 2, enq 3, enq 4, enq 5" },
      ],
      inputHint: {
        hint: "输入逗号分隔指令（enq X 或 deq，容量固定为 4，最多 8 条），如：enq 10, enq 20, deq",
        placeholder: "例如: enq 10, enq 20, enq 30, deq, deq, enq 40, enq 50",
      },
      parseInput(raw) {
        const tokens = String(raw || "").split(/[,，]+/).map((s) => s.trim()).filter(Boolean);
        if (!tokens.length || tokens.length > 8) {
          return { ok: false, error: "请输入 1 到 8 个操作指令。" };
        }
        const ops = [];
        for (const t of tokens) {
          const enqMatch = /^enq\s+(-?\d+)$/i.exec(t);
          if (enqMatch) {
            ops.push({ op: "enq", val: Number(enqMatch[1]) });
          } else if (/^deq$/i.test(t)) {
            ops.push({ op: "deq" });
          } else {
            return { ok: false, error: `指令 "${t}" 无效，请用 "enq 数字" 或 "deq"。` };
          }
        }
        return { ok: true, data: ops };
      },
      code: {
        py: [
          "class CircularQueue:",
          "    def __init__(self, cap=4):",
          "        self.q = [None] * cap",
          "        self.front = self.rear = self.size = 0",
          "    def enqueue(self, val):",
          "        if self.size == len(self.q): return False",
          "        self.q[self.rear] = val",
          "        self.rear = (self.rear + 1) % len(self.q)",
          "        self.size += 1",
          "    def dequeue(self):",
          "        if self.size == 0: return None",
          "        val = self.q[self.front]",
          "        self.front = (self.front + 1) % len(self.q)",
          "        self.size -= 1",
          "        return val",
        ].join("\n"),
        js: [
          "class CircularQueue {",
          "  constructor(cap = 4) {",
          "    this.q = new Array(cap).fill(null);",
          "    this.front = 0; this.rear = 0; this.size = 0;",
          "  }",
          "  enqueue(val) {",
          "    if (this.size === this.q.length) return false;",
          "    this.q[this.rear] = val;",
          "    this.rear = (this.rear + 1) % this.q.length;",
          "    this.size += 1;",
          "  }",
          "  dequeue() {",
          "    if (this.size === 0) return null;",
          "    const val = this.q[this.front];",
          "    this.front = (this.front + 1) % this.q.length;",
          "    this.size -= 1;",
          "    return val;",
          "  }",
          "}",
        ].join("\n"),
      },
      generateSteps(ops) {
        const cap = 4;
        const q = new Array(cap).fill(null);
        let front = 0;
        let rear = 0;
        let size = 0;
        const steps = [];
        let promptAdded = false;

        const buildItems = () => {
          const list = [];
          for (let k = 0; k < size; k += 1) {
            const idx = (front + k) % cap;
            list.push({
              value: q[idx],
              state: k === 0 ? "active" : "idle",
              subLabel: `槽[${idx}]`,
            });
          }
          return list;
        };

        steps.push({
          stepIndex: 0,
          title: "初始化容量 cap = 4 的循环队列",
          description: "front = 0, rear = 0, size = 0，队列当前为空。",
          codeLines: { py: [3, 4], js: [3, 4] },
          variables: [
            { name: "front", value: "0" },
            { name: "rear", value: "0" },
            { name: "size", value: "0 / 4" },
          ],
          visual: {
            type: "stack-queue",
            containers: [{ title: "循环队列 (cap=4)", kind: "queue", capacity: cap, items: [] }],
          },
        });

        for (let k = 0; k < ops.length && steps.length < MAX_STEPS; k += 1) {
          const item = ops[k];
          if (item.op === "enq") {
            if (size === cap) {
              steps.push({
                stepIndex: steps.length,
                title: `enq(${item.val}) 失败：队列已满`,
                description: `当前 size = ${cap} 已达容量上限，拒绝入队并返回 False。`,
                codeLines: { py: [6], js: [7] },
                variables: [
                  { name: "front", value: String(front) },
                  { name: "rear", value: String(rear) },
                  { name: "size", value: `${size} / 4 (满)`, changed: true },
                ],
                visual: {
                  type: "stack-queue",
                  containers: [{ title: "循环队列 (已满)", kind: "queue", capacity: cap, items: buildItems().map((x) => ({ ...x, state: "error" })) }],
                },
              });
            } else {
              const writeSlot = rear;
              q[writeSlot] = item.val;
              rear = (rear + 1) % cap;
              size += 1;

              const enqFrame = {
                stepIndex: steps.length,
                title: `enq(${item.val})：写入槽[${writeSlot}]，rear → ${rear}`,
                description: `把 ${item.val} 放在 q[${writeSlot}]，然后 rear = (${writeSlot} + 1) % 4 = ${rear}，size 变为 ${size}。`,
                codeLines: { py: [7, 8, 9], js: [8, 9, 10] },
                variables: [
                  { name: "front", value: String(front) },
                  { name: "rear", value: String(rear), changed: true },
                  { name: "size", value: `${size} / 4`, changed: true },
                ],
                visual: {
                  type: "stack-queue",
                  containers: [{ title: "循环队列 (cap=4)", kind: "queue", capacity: cap, items: buildItems() }],
                },
              };

              if (!promptAdded && writeSlot === cap - 1) {
                promptAdded = true;
                enqFrame.quizPrompt = {
                  question: `刚才把元素写入了最后一个物理槽位 [${cap - 1}]，通过取模后下一个 rear 会变成多少？`,
                  options: ["4", "0（环绕回数组开头）", "-1"],
                  answerIndex: 1,
                  explanation: "(3 + 1) % 4 = 0！这就是循环队列实现空间复用的关键。",
                };
              }
              steps.push(enqFrame);
            }
          } else {
            if (size === 0) {
              steps.push({
                stepIndex: steps.length,
                title: "deq() 失败：队列为空",
                description: "当前 size = 0，没有元素可以出队。",
                codeLines: { py: [11], js: [13] },
                variables: [{ name: "size", value: "0 / 4 (空)", changed: true }],
                visual: {
                  type: "stack-queue",
                  containers: [{ title: "循环队列 (已空)", kind: "queue", capacity: cap, items: [] }],
                },
              });
            } else {
              const val = q[front];
              const oldFront = front;
              q[oldFront] = null;
              front = (front + 1) % cap;
              size -= 1;
              steps.push({
                stepIndex: steps.length,
                title: `deq() 出队 ${val}：front ${oldFront} → ${front}`,
                description: `取出槽[${oldFront}] 的 ${val}，front 移动到 (${oldFront} + 1) % 4 = ${front}，释放出一个空槽位！`,
                codeLines: { py: [12, 13, 14, 15], js: [14, 15, 16, 17] },
                variables: [
                  { name: "出队值", value: String(val), changed: true },
                  { name: "front", value: String(front), changed: true },
                  { name: "rear", value: String(rear) },
                  { name: "size", value: `${size} / 4`, changed: true },
                ],
                visual: {
                  type: "stack-queue",
                  containers: [{ title: "循环队列 (cap=4)", kind: "queue", capacity: cap, items: buildItems() }],
                },
              });
            }
          }
        }
        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：出栈或查看栈顶前没有判空",
      badHtml: "遇到右括号就直接写 <code>if stack[-1] != pairs[ch]</code>，当字符串以右括号开头（如 <code>\"]\"</code>）时直接越界报错。",
      badCode: "if stack[-1] != pairs[ch]:  # 栈为空时 IndexError！\n    return False",
      goodHtml: "任何时候访问 <code>stack[-1]</code> 或弹出元素前，先检查 <code>not stack</code>（或 JS <code>!stack.length</code>）。",
      goodCode: "if not stack or stack[-1] != pairs[ch]:\n    return False",
      question: "面试追问：两个栈实现队列时，明明内部有个 while 循环把元素一个个倒过去，为什么均摊时间复杂度还是 O(1)？",
      answer: "因为每个元素一生中最多只会被压入 inStack 1 次、从 inStack 弹出 1 次、压入 outStack 1 次、从 outStack 弹出 1 次。总计最多 4 次栈操作，均摊到每次调用上就是 O(1)。",
    },
    {
      title: "踩坑 2：只判断栈匹配却忘了最后检查“栈是否为空”",
      badHtml: "遍历完整个字符串 <code>\"(((\"</code>，途中没有任何不匹配，结尾直接 <code>return True</code>。",
      badCode: "for ch in s:\n    ...\nreturn True  # 漏掉了多出左括号的情况！",
      goodHtml: "合法括号串不仅中途不能出错，结束时栈里也必须刚好清零（没有落单的左括号）。",
      goodCode: "return len(stack) == 0",
      question: "面试追问：如何实现一个能在 O(1) 时间内返回当前栈内最小值的“最小栈（MinStack）”？",
      answer: "用两个栈：数据栈正常存数字；辅助最小栈同步存“截至当前层为止的最小值”（每次压入 min(x, min_stack[-1])），弹出时两个栈一起弹即可。",
    },
  ],

  cheatsheet: [
    { name: "栈 (Stack)", time: "压入/弹出 O(1)", space: "O(n)", note: "后进先出 LIFO", signals: ["括号匹配", "逆波兰表达式", "DFS 迭代", "撤销操作"] },
    { name: "队列 (Queue)", time: "入队/出队 O(1)", space: "O(n)", note: "Python 用 deque，勿用 pop(0)", signals: ["BFS 层序遍历", "滑动窗口", "任务调度"] },
    { name: "双栈模拟队列", time: "均摊 O(1)", space: "O(n)", note: "outStack 空时整批转移", signals: ["仅用栈实现 FIFO"] },
    { name: "循环队列", time: "O(1)", space: "O(k)", note: "(idx + 1) % cap 防止假溢出", signals: ["固定大小缓冲区", "生产者消费者"] },
  ],

  quiz: [
    {
      question: "用 Python list 做队列时，为什么不推荐写 queue.pop(0)？",
      options: [
        "pop(0) 会改变元素类型",
        "pop(0) 后剩余所有元素都要左移一位，单次复杂度是 O(n)",
        "pop(0) 只能用于数字列表",
        "会破坏列表的升序性",
      ],
      answerIndex: 1,
      explanation: "动态数组头部删除会导致后面所有元素前移，因此是 O(n)；应当改用 collections.deque 的 popleft()。",
    },
    {
      question: "用两个栈（inStack 和 outStack）实现队列时，什么时候才能把 inStack 里的元素倒进 outStack？",
      options: [
        "每次 push 之后立刻倒腾",
        "只有当 outStack 为空且需要 pop/peek 时才整批倒腾",
        "只要 inStack 长度超过 1 就倒腾",
        "每次 pop 都倒腾一半",
      ],
      answerIndex: 1,
      explanation: "必须等 outStack 彻底空了再把 inStack 全部倒过去，才能保证先入队的元素一直呆在 outStack 最上面。",
    },
    {
      question: "容量为 5 的循环队列，当前 front = 3, rear = 1（size = 3）。再入队 1 个元素后，rear 变成多少？",
      options: ["2", "4", "0", "5"],
      answerIndex: 0,
      explanation: "入队时元素写入 q[rear]（槽 1），然后 rear = (1 + 1) % 5 = 2。",
    },
  ],
};

export default TOPIC_DATA;
