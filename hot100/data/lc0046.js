/* ==========================================================================
   hot100/data/lc0046.js — LeetCode 46：全排列（中等，回溯）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 输入为互不相同的整数列表，例如：1,2,3
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NUMS = 3;

/** 整数列表文本 → 去重后的整数数组；非法输入返回温和中文错误。 */
function parseIntListInput(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入互不相同的整数，用逗号分隔，例如：1,2,3" };
    }
    if (text.length > 120) {
      return { ok: false, error: `输入过长，动画最多 ${MAX_NUMS} 个元素。` };
    }
    const body = text.replace(/[\[\]]/g, "");
    const tokens = body.split(/[,，\s]+/).filter((token) => token !== "");
    if (!tokens.length) {
      return { ok: false, error: "没有读到任何整数，请写成 1,2,3 这样的列表。" };
    }
    if (tokens.length > MAX_NUMS) {
      return { ok: false, error: `元素数 ${tokens.length} 超过动画上限 ${MAX_NUMS} 个，请减少后再试。` };
    }
    const nums = [];
    for (const token of tokens) {
      if (!/^-?\d+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法整数，只允许数字与负号。` };
      }
      const value = Number(token);
      if (value < -99 || value > 99) {
        return { ok: false, error: `整数 ${value} 超出动画范围 -99~99。` };
      }
      if (nums.includes(value)) {
        return { ok: false, error: `整数 ${value} 重复了；全排列要求元素互不相同。` };
      }
      nums.push(value);
    }
    return { ok: true, data: { nums } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请用逗号分隔互不相同的整数，例如：1,2,3" };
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

function factorial(n) {
  let total = 1;
  for (let i = 2; i <= n; i += 1) total *= i;
  return total;
}

/* ------------------------------- 代码常量 ------------------------------- */

const TRACE_CODE_PY = `def permute(nums):
    result = []
    used = [False] * len(nums)
    path = []

    def backtrack():
        if len(path) == len(nums):
            result.append(path[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True
            path.append(nums[i])
            backtrack()
            path.pop()
            used[i] = False

    backtrack()
    return result`;

const TRACE_CODE_JS = `function permute(nums) {
  const result = [];
  const used = new Array(nums.length).fill(false);
  const path = [];
  function backtrack() {
    if (path.length === nums.length) {
      result.push(path.slice());
      return;
    }
    for (let i = 0; i < nums.length; i += 1) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return result;
}`;

const CONTRAST_CODE_PY = `def permute_swap(nums):
    result = []
    def backtrack(start):
        if start == len(nums):
            result.append(nums[:])
            return
        for i in range(start, len(nums)):
            nums[start], nums[i] = nums[i], nums[start]
            backtrack(start + 1)
            nums[start], nums[i] = nums[i], nums[start]
    backtrack(0)
    return result`;

const CONTRAST_CODE_JS = `function permuteSwap(nums) {
  const result = [];
  function backtrack(start) {
    if (start === nums.length) {
      result.push(nums.slice());
      return;
    }
    for (let i = start; i < nums.length; i += 1) {
      [nums[start], nums[i]] = [nums[i], nums[start]];
      backtrack(start + 1);
      [nums[start], nums[i]] = [nums[i], nums[start]];
    }
  }
  backtrack(0);
  return result;
}`;

/* ------------------------------- 主 trace ------------------------------- */

function traceGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  const used = new Array(n).fill(false);
  const path = [];
  const pathIds = [];
  const result = [];
  const treeNodes = [{ id: "n0", label: "根", parentId: null, depth: 0 }];
  let nodeSeq = 0;
  let currentId = "n0";
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = () => ({
    type: "tree",
    nodes: treeNodes.map((node) => ({
      id: node.id,
      label: node.label,
      parentId: node.parentId,
      side: node.parentId === null ? undefined : "child",
      state: pathIds.includes(node.id) ? "active" : node.depth === n ? "done" : "idle",
      badge: node.depth === n ? "答案" : node.depth === path.length && node.id === currentId ? "当前" : ""
    })),
    sidePanel: [
      { title: "当前路径 path", items: [path.length ? `[${path.join(", ")}]` : "[]"] },
      { title: "used 标记", items: [`[${used.map((v) => (v ? "已用" : "空闲")).join(", ")}]`] },
      { title: "结果 result", items: result.length ? result.map((perm) => `[${perm.join(", ")}]`) : ["（还没有排列）"] },
      { title: "统计", items: [`已得到 ${result.length} / ${factorial(n)} 个排列`] }
    ]
  });

  push({
    title: `初始化：nums 共 ${n} 个元素`,
    description: `nums = [${nums.join(", ")}]，used 全为 false，path 为空；全排列一共有 ${factorial(n)} 个结果，回溯会枚举整棵决策树。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "used = [False]"), lineOf(TRACE_CODE_PY, "path = []")],
      js: [lineOf(TRACE_CODE_JS, "const used = new Array"), lineOf(TRACE_CODE_JS, "const path = []")]
    },
    variables: [
      { name: "元素数", value: String(n), changed: true },
      { name: "used", value: `[${used.map(String).join(",")}]`, changed: true },
      { name: "path", value: "[]", changed: true }
    ],
    visual: visual(),
    invariant: "不变量：path 里的元素互不相同，且恰好是 used 中标记为 true 的那些下标对应的值。",
    annotation: "准备进入根节点"
  });

  const backtrack = (depth) => {
    push({
      title: `进入深度 ${depth}：path = [${path.join(", ")}]`,
      description: `递归到第 ${depth} 层，path 已有 ${path.length} 个元素，used 中 ${used.filter(Boolean).length} 个下标被占用；${depth === n ? "已经凑满，记录一个排列。" : `还要从剩余 ${n - depth} 个候选里选一个。`}`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "def backtrack"), lineOf(TRACE_CODE_PY, "if len(path) == len(nums)")],
        js: [lineOf(TRACE_CODE_JS, "function backtrack"), lineOf(TRACE_CODE_JS, "if (path.length === nums.length)")]
      },
      variables: [
        { name: "depth", value: String(depth), changed: true },
        { name: "path", value: `[${path.join(",")}]`, changed: true }
      ],
      visual: visual()
    });

    if (depth === n) {
      result.push(path.slice());
      push({
        title: `记录第 ${result.length} 个排列：[${path.join(", ")}]`,
        description: `path 长度等于 ${n}，得到一个完整排列，把它复制进 result；现在 result 里已有 ${result.length} 个结果。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "result.append(path[:])")],
          js: [lineOf(TRACE_CODE_JS, "result.push(path.slice())")]
        },
        variables: [
          { name: "排列", value: `[${path.join(",")}]`, changed: true },
          { name: "result", value: String(result.length), changed: true }
        ],
        visual: visual(),
        annotation: "叶子节点：一个排列完成"
      });
      push({
        title: `返回上一层：撤销排列 [${path.join(", ")}]`,
        description: `记录完成后 return，回到深度 ${depth - 1}，稍后会把最后选中的元素弹出并释放 used 标记。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "return", 1)],
          js: [lineOf(TRACE_CODE_JS, "return;", 1)]
        },
        variables: [{ name: "depth", value: String(depth - 1), changed: true }],
        visual: visual()
      });
      return;
    }

    for (let i = 0; i < n; i += 1) {
      const x = nums[i];
      push({
        title: `考察下标 ${i} 的值 ${x}：used[${i}] = ${used[i]}`,
        description: used[i]
          ? `下标 ${i} 的值 ${x} 已经被占用，跳过它，否则排列里会出现重复元素。`
          : `下标 ${i} 的值 ${x} 还空闲，可以尝试把它放到 path 的第 ${depth + 1} 个位置。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "for i in range(len(nums))"), lineOf(TRACE_CODE_PY, "if used[i]")],
          js: [lineOf(TRACE_CODE_JS, "for (let i = 0"), lineOf(TRACE_CODE_JS, "if (used[i])")]
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "used[i]", value: String(used[i]), changed: true }
        ],
        visual: visual()
      });
      if (used[i]) continue;

      used[i] = true;
      path.push(x);
      nodeSeq += 1;
      const node = { id: `n${nodeSeq}`, label: String(x), parentId: currentId, depth };
      treeNodes.push(node);
      pathIds.push(node.id);
      currentId = node.id;
      const chooseFrame = {
        title: `选择 ${x}：path = [${path.join(", ")}]`,
        description: `把 ${x} 加入 path，并让 used[${i}] = true；决策树新增第 ${nodeSeq} 个节点，当前深度变成 ${depth + 1}。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "used[i] = True"), lineOf(TRACE_CODE_PY, "path.append(nums[i])")],
          js: [lineOf(TRACE_CODE_JS, "used[i] = true"), lineOf(TRACE_CODE_JS, "path.push(nums[i])")]
        },
        variables: [
          { name: "选择", value: String(x), changed: true },
          { name: "path", value: `[${path.join(",")}]`, changed: true },
          { name: "used", value: `[${used.map(String).join(",")}]`, changed: true }
        ],
        visual: visual(),
        why: `选 ${x} 之后，下一层只能在剩下的 ${n - path.length} 个元素里挑。`
      };
      if (!quizPlaced) {
        chooseFrame.quizPrompt = {
          question: `选择了 ${x} 之后，为什么要立刻把 used[${i}] 设为 true？`,
          options: ["防止同一元素在排列中被重复使用", "让 result 长度加一", "为了让递归提前结束"],
          answerIndex: 0,
          explanation: "used 标记保证每个元素在一个排列里只用一次；递归返回后必须恢复为 false，才能探索其他分支。"
        };
        quizPlaced = true;
      }
      push(chooseFrame);

      backtrack(depth + 1);

      used[i] = false;
      path.pop();
      pathIds.pop();
      currentId = pathIds.length ? pathIds[pathIds.length - 1] : "n0";
      push({
        title: `撤销 ${x}：used[${i}] 恢复 false，path = [${path.join(", ")}]`,
        description: `从深层返回后必须恢复现场：弹出 ${x}，used[${i}] 改回 false；这样下一轮循环才能尝试其他候选。`,
        codeLines: {
          py: [lineOf(TRACE_CODE_PY, "path.pop()"), lineOf(TRACE_CODE_PY, "used[i] = False")],
          js: [lineOf(TRACE_CODE_JS, "path.pop()"), lineOf(TRACE_CODE_JS, "used[i] = false")]
        },
        variables: [
          { name: "撤销", value: String(x), changed: true },
          { name: "path", value: `[${path.join(",")}]`, changed: true }
        ],
        visual: visual(),
        annotation: "回溯：恢复现场"
      });
    }
  };

  backtrack(0);

  push({
    title: `结束：共得到 ${result.length} 个排列`,
    description: `${n} 个不同元素的全排列数为 ${n}! = ${factorial(n)}，result 实际记录 ${result.length} 个，两者${result.length === factorial(n) ? "一致。" : "不一致，需要检查剪枝条件。"}`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return result")],
      js: [lineOf(TRACE_CODE_JS, "return result")]
    },
    variables: [
      { name: "排列数", value: String(result.length), changed: true },
      { name: "期望", value: String(factorial(n)), changed: true }
    ],
    visual: visual()
  });

  return steps;
}

/* ------------------------------- 对照场景 ------------------------------- */

function contrastGenerateSteps(data) {
  const nums = data.nums.slice();
  const n = nums.length;
  const steps = [];
  const result = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (start, i) => ({
    type: "array",
    items: nums.map((value, index) => ({
      value: String(value),
      state:
        index === i ? "active" : index === start ? "swap" : index < start ? "done" : "idle"
    })),
    pointers: [
      { index: start, name: "start", color: "a" },
      { index: i, name: "i", color: "b" }
    ],
    auxRows: [
      { label: "已固定前缀", items: [start ? nums.slice(0, start).join(" ") : "（无）"] },
      { label: "排列结果", items: result.length ? result.map((perm) => perm.join("")) : ["（空）"] }
    ],
    sidePanel: [
      { title: "交换窗口", items: [`start = ${start}，i = ${i}`] },
      { title: "结果数", items: [`${result.length} 个`] }
    ]
  });

  push({
    title: `初始化：nums = [${nums.join(", ")}]，start = 0`,
    description: `交换法把数组分成“已固定的前缀 [0, start)”和“待排列的后缀 [start, n)”；每一层让 start 位置与 i 位置交换，递归后再换回来。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "def permute_swap"), lineOf(CONTRAST_CODE_PY, "backtrack(0)")],
      js: [lineOf(CONTRAST_CODE_JS, "function permuteSwap"), lineOf(CONTRAST_CODE_JS, "backtrack(0)")]
    },
    variables: [
      { name: "start", value: "0", changed: true },
      { name: "nums", value: `[${nums.join(",")}]`, changed: true }
    ],
    visual: visual(0, null),
    invariant: "不变量：前缀 [0, start) 已经固定，后缀 [start, n) 的任意排列都还没生成。",
    annotation: "交换法起点"
  });

  const swap = (a, b) => {
    const tmp = nums[a];
    nums[a] = nums[b];
    nums[b] = tmp;
  };

  const backtrack = (start) => {
    if (start === n) {
      result.push(nums.slice());
      push({
        title: `记录第 ${result.length} 个排列：[${nums.join(", ")}]`,
        description: `start 走到 ${n}，前缀已覆盖整个数组，得到一个排列并写入 result；当前共有 ${result.length} 个结果。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "result.append(nums[:])")],
          js: [lineOf(CONTRAST_CODE_JS, "result.push(nums.slice())")]
        },
        variables: [
          { name: "排列", value: `[${nums.join(",")}]`, changed: true },
          { name: "结果数", value: String(result.length), changed: true }
        ],
        visual: visual(n, null)
      });
      return;
    }
    for (let i = start; i < n; i += 1) {
      if (start !== i) swap(start, i);
      const frame = {
        title: `交换 start=${start} 与 i=${i}：[${nums.join(", ")}]`,
        description: `把下标 ${i} 的元素换到 start 位置，固定它，然后递归处理 [${start + 1}, ${n})；返回后还要换回来恢复原数组。`,
        codeLines: {
          py: [lineOf(CONTRAST_CODE_PY, "nums[start], nums[i] = nums[i], nums[start]", 1)],
          js: [lineOf(CONTRAST_CODE_JS, "[nums[start], nums[i]] = [nums[i], nums[start]]", 1)]
        },
        variables: [
          { name: "start", value: String(start), changed: true },
          { name: "i", value: String(i), changed: true },
          { name: "nums", value: `[${nums.join(",")}]`, changed: true }
        ],
        visual: visual(start, i)
      };
      if (!quizPlaced) {
        frame.quizPrompt = {
          question: "交换法递归返回后，为什么必须把两个元素再换回来？",
          options: ["恢复数组原状，才能继续尝试下一个 i", "为了让 result 去重", "为了减少递归深度"],
          answerIndex: 0,
          explanation: "交换是在原数组上进行的，不换回来会污染后续分支，导致排列缺失或重复。"
        };
        quizPlaced = true;
      }
      push(frame);
      backtrack(start + 1);
      if (start !== i) {
        swap(start, i);
        push({
          title: `换回 start=${start} 与 i=${i}：[${nums.join(", ")}]`,
          description: `子分支结束，把 nums[${start}] 与 nums[${i}] 换回来，数组恢复到进入本轮循环前的样子，接着尝试下一个 i。`,
          codeLines: {
            py: [lineOf(CONTRAST_CODE_PY, "nums[start], nums[i] = nums[i], nums[start]", 2)],
            js: [lineOf(CONTRAST_CODE_JS, "[nums[start], nums[i]] = [nums[i], nums[start]]", 2)]
          },
          variables: [{ name: "nums", value: `[${nums.join(",")}]`, changed: true }],
          visual: visual(start, i)
        });
      }
    }
  };

  backtrack(0);

  push({
    title: `结束：共 ${result.length} 个排列`,
    description: `交换法同样得到 ${n}! = ${factorial(n)} 个排列，实际记录 ${result.length} 个；它不需要 used 数组，但需要原地交换与恢复。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return result")],
      js: [lineOf(CONTRAST_CODE_JS, "return result")]
    },
    variables: [
      { name: "结果数", value: String(result.length), changed: true },
      { name: "期望", value: String(factorial(n)), changed: true }
    ],
    visual: visual(n, null)
  });

  return steps;
}

/* ------------------------------- PROBLEM_DATA ------------------------------- */

const PROBLEM_DATA = {
  id: "lc0046",
  number: 46,
  order: 55,
  title: "全排列",
  difficulty: "中等",
  categoryId: "backtracking",
  oneLiner: "在决策树上逐个位置做选择，用 used 标记防止重复，走满一层就记录一个排列。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一组互不相同的整数，返回它们的全部排列，每个排列的长度与原数组相同，且任意两个排列不能重复。例如 [1,2,3] 有 6 个排列，[1,2] 有 2 个。</p><p>排列的数量是 n!，所以算法至少要花与输出规模相当的时间；回溯的价值在于不重复、不遗漏地枚举每个选择分支。</p>",
    examples: [
      {
        input: "1,2,3",
        output: "[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]",
        explanation: "3 个元素共 6 个排列，按“第一个位置依次选 1、2、3”的顺序输出。"
      },
      {
        input: "5",
        output: "[[5]]",
        explanation: "只有一个元素时，唯一排列就是它自己；这也是递归的边界情况。"
      }
    ],
    constraints: [
      "元素互不相同：如果有重复值，必须额外去重，否则会生成重复排列；解析层直接拒绝重复输入。",
      "元素数 1~3：动画需要逐步展示决策树，规模再大帧数会超过上限。",
      "整数范围 -99~99：只影响展示，不影响回溯逻辑。",
      "结果顺序不重要：不同实现可能以不同顺序枚举，只要集合完整即可。",
      "必须返回副本：path 在回溯中会继续变化，直接存引用会让所有结果变成同一个空数组。"
    ],
    terms: ["排列：元素的一个顺序组合", "回溯：选择 → 递归 → 撤销选择", "used：下标是否已被当前排列占用", "决策树：每个节点代表一次选择"]
  },

  hints: [
    "识别题型（recognition）：看到“所有组合/所有排列/每一种可能”，先想递归枚举加撤销。",
    "找不变量（invariant）：path 中元素互不相同，used 为 true 的下标恰好对应 path 中的元素。",
    "选数据结构（structure）：used 布尔数组 + path 列表；到叶子时复制 path 一份存入结果。"
  ],

  analogyHtml:
    "<p>生活类比：三个人排队照相，第一个位置轮流站一个人，站定后第二、第三个位置在剩下的人里继续排；每当三个人都站好就拍一张。拍完必须请最后一个人先离开，再换人，这就是“撤销选择”。</p><ul><li>used 就是“这个人是否已经在队伍里”。</li><li>path 就是当前队伍的顺序。</li><li>拍完照要复制一份，不能只记队伍的位置。</li></ul>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：枚举所有 n^n 组合再去重</div><div class=\"compare-body\"><ul><li>每个位置从 n 个元素里任选，生成 n^n 个序列，再删除含重复元素的序列。</li><li>n = 10 时是 100 亿量级，绝大多数候选都是非法重复。</li></ul><div class=\"compare-highlight\">冗余来源：没有在生成过程中提前排除已用元素。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：used 回溯</div><div class=\"compare-body\"><ul><li>每层只从尚未使用的元素中选择，天然不重复。</li><li>叶子数恰好 n!，每个排列只生成一次；代价 O(n × n!)。</li></ul><div class=\"compare-highlight\">优化依据：在分支处剪枝，而不是生成后再过滤。</div></div></div>",

  insightHtml:
    "<p>核心思想：把“生成一个排列”拆成 n 次独立选择：第 1 个位置选谁、第 2 个位置在剩下的里选谁……每次选择后进入下一层，返回时撤销选择。</p><p>状态定义：depth 表示当前填到第几个位置，path 是已选序列，used[i] 表示 nums[i] 是否已被选。转移：对每个未使用的 i，标记 used、追加 nums[i]、递归 depth+1，然后弹出并取消标记。</p><p>为什么正确：任意排列都是“每层选一个不同元素”的一条路径，决策树包含全部 n! 条路径；used 保证路径内不重复，叶子恰好对应该排列的一次生成，因此不重不漏。</p>",

  proofHtml:
    "<p>初始化：depth = 0，path 为空，used 全为 false，决策树只有根。</p><p>保持：进入 depth 层时，path 的长度是 depth，且每个元素互不相同；选择一个未使用的元素后，这两个性质至少然保持到 depth+1。返回时弹出元素并恢复 used，状态回到选择前。</p><p>终止：depth = n 时记录 path 的副本。任何合法排列都对应唯一的路径序列，任何叶子也一定是合法排列，所以结果集合恰好等于全部排列。等价论证：n 个不同元素的排列数为 n!，算法生成的叶子数也是 n!。</p>",

  walkthroughHtml:
    "<ol><li>初始：nums = [1,2,3]，used = [false,false,false]，path = []。</li><li>深度 0：考察 i=0，选 1，path = [1]，used = [true,false,false]。</li><li>深度 1：i=0 已用跳过；选 2，path = [1,2]。</li><li>深度 2：只剩 3，path = [1,2,3]，记录第 1 个排列。</li><li>撤销 3、撤销 2，改选 3，path = [1,3]，再选 2，记录 [1,3,2]。</li><li>回到深度 0，撤销 1，改选 2，继续生成 4 个排列。</li><li>最终 result 长度 = 6 = 3!。</li></ol>",

  complexity: {
    time: "O(n × n!)",
    space: "O(n × n!)",
    best: "O(n × n!)",
    worst: "O(n × n!)",
    amortized: "O(n × n!)",
    reason: "共有 n! 个叶子，每个叶子复制长度为 n 的路径，所以时间 O(n × n!)；空间来自结果集（n! 个长度 n 的排列）与递归深度 n。",
    prerequisites: ["backtracking"],
    signals: ["所有排列", "used 标记", "选择撤销", "决策树"]
  },

  figures: [
    {
      id: "fig-permutation-tree",
      title: "全排列决策树：每一层固定一个位置",
      instruction: "切换决策树与 used 数组两个视角，点击热点查看选择与撤销；拖动滑杆对比选与不选。",
      caption: "n 层决策树共有 n! 个叶子，每个叶子就是一个排列。",
      svgModes: [
        {
          id: "tree-view",
          label: "决策树视角：1、2、3 的三层展开",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="决策树视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">根 → 第 1 位 → 第 2 位 → 第 3 位（叶子即排列）</text>
<g class="diagram-hotspot" data-hotspot="root-branch" tabindex="0"><circle cx="380" cy="86" r="26" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="380" y="92" text-anchor="middle" font-size="13" fill="var(--text-primary)">根</text></g>
<g class="diagram-hotspot" data-hotspot="level1" tabindex="0"><rect x="90" y="140" width="580" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="380" y="168" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 位：3 个分支 1 / 2 / 3</text></g>
<g class="diagram-hotspot" data-hotspot="level2" tabindex="0"><rect x="90" y="196" width="580" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="380" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 位：每个分支剩 2 个候选，共 6 个节点</text></g>
<g class="diagram-hotspot" data-hotspot="leaves" tabindex="0"><rect x="90" y="252" width="580" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="380" y="280" text-anchor="middle" font-size="13" fill="var(--text-primary)">叶子：6 个排列 123 / 132 / 213 / 231 / 312 / 321</text></g>
<g class="diagram-hotspot" data-hotspot="prune-branch" tabindex="0"><rect x="90" y="308" width="580" height="28" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/><text x="380" y="327" text-anchor="middle" font-size="12" fill="var(--text-primary)">红色分支：used 已占用的元素不再递归，直接剪掉</text></g>
</svg>`,
          hotspots: [
            { id: "root-branch", title: "根节点：还没有选择", detail: "根节点对应空排列，used 全为 false，path 为空；从这里开始，第 1 个位置有 n 个候选，所以根节点恰好有 n 个孩子，n 等于输入元素个数。", relatedFrame: "trace" },
            { id: "level1", title: "第 1 位：n 个分支", detail: "第 1 位可以选 1、2、3 中任意一个，每个选择都把对应 used 置为 true，并进入深度 1 的子树；这一层共有 3 个分支，互不共享元素。", relatedFrame: "trace" },
            { id: "level2", title: "第 2 位：剩下 n-1 个", detail: "每个分支只剩 2 个未使用元素，因此第 2 层共有 3 乘 2 等于 6 个节点；候选数随深度递减，正是 used 标记带来的直接效果。", relatedFrame: "trace" },
            { id: "leaves", title: "叶子：n! 个排列", detail: "第 3 位只剩唯一候选，6 条路径的终点就是 6 个排列；决策树的叶子数与 3 的阶乘完全相等，每个叶子只出现一次。", relatedFrame: "trace" },
            { id: "prune-branch", title: "剪枝：used 为 true 的分支", detail: "如果某元素已被当前路径占用，就不再从它递归，这条边根本不会出现在树里，从而避免生成含重复元素的非法序列。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "used-view",
          label: "used 数组视角：选择与撤销",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="used 数组视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">path = [1, 2]，used = [true, true, false]</text>
<g class="diagram-hotspot" data-hotspot="used-true" tabindex="0"><rect x="140" y="90" width="120" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="200" y="124" text-anchor="middle" font-size="14" fill="var(--text-primary)">used[0]=T</text></g>
<g class="diagram-hotspot" data-hotspot="used-true2" tabindex="0"><rect x="290" y="90" width="120" height="56" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="350" y="124" text-anchor="middle" font-size="14" fill="var(--text-primary)">used[1]=T</text></g>
<g class="diagram-hotspot" data-hotspot="used-false" tabindex="0"><rect x="440" y="90" width="120" height="56" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="500" y="124" text-anchor="middle" font-size="14" fill="var(--text-primary)">used[2]=F</text></g>
<g class="diagram-hotspot" data-hotspot="path-row" tabindex="0"><rect x="140" y="190" width="420" height="50" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="350" y="220" text-anchor="middle" font-size="13" fill="var(--text-primary)">path：[1, 2]，下一个只能选 3</text></g>
<g class="diagram-hotspot" data-hotspot="undo-rule" tabindex="0"><rect x="140" y="266" width="480" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="296" text-anchor="middle" font-size="13" fill="var(--text-primary)">返回时 used[2] 恢复 false，才可以尝试别的分支</text></g>
</svg>`,
          hotspots: [
            { id: "used-true", title: "used[0] = true", detail: "元素 1 已经在 path 里，第 2、3 位不能再选它；这个标记就是排列内部不重复的保证，选择时置真、撤销时再改回假。", relatedFrame: "trace" },
            { id: "used-true2", title: "used[1] = true", detail: "元素 2 也被占用，此时 path 长度为 2；每选一个元素就多一个 true，递归返回时必须逐个改回 false，否则后续分支会被错误跳过。", relatedFrame: "trace" },
            { id: "used-false", title: "used[2] = false", detail: "元素 3 仍空闲，是当前唯一候选；如果这里也变成 true，说明已经凑满排列，应该记录结果并立刻返回上一层。", relatedFrame: "trace" },
            { id: "path-row", title: "path 与 used 同步", detail: "path 保存顺序，used 保存是否占用；不变量要求两者严格对应：path 里每个值在 used 对应下标处都必须是 true，长度也一致。", relatedFrame: "trace" },
            { id: "undo-rule", title: "撤销规则", detail: "递归返回后必须弹出 path 末尾并把 used 改回 false，否则后续分支会误以为元素仍被占用，导致排列缺失甚至结果重复。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      beforeAfter: {
        beforeLabel: "选择前",
        afterLabel: "选择后",
        sliderLabel: "前后对比滑杆：拖动查看选择 3 前后 used 的变化",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"选择前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">选择前：path = [1, 2]，used = [T, T, F]</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">只剩元素 3 可选</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"选择后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">选择后：path = [1, 2, 3]，used = [T, T, T]</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">记录排列后立即撤销</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
    },
    {
      id: "fig-swap-vs-used",
      title: "两种枚举：交换法 vs used 标记法",
      instruction: "切换两个视角，点击热点比较交换区间与 used 标记；图例可开关固定前缀与候选区间。",
      caption: "交换法固定前缀、used 法标记占用，二者枚举的排列集合相同。",
      svgModes: [
        {
          id: "swap-mode",
          label: "交换法：固定前缀 [0, start)",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="交换法视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">start = 1 时，前缀 [1] 已固定，i 在 [1, 3) 中选</text>
<g class="diagram-hotspot" data-hotspot="fixed-prefix" tabindex="0"><rect x="90" y="100" width="90" height="64" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="135" y="140" text-anchor="middle" font-size="16" fill="var(--text-primary)">1</text></g>
<g class="diagram-hotspot" data-hotspot="swap-start" tabindex="0"><rect x="190" y="100" width="90" height="64" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/><text x="235" y="140" text-anchor="middle" font-size="16" fill="var(--text-primary)">2</text></g>
<g class="diagram-hotspot" data-hotspot="swap-i" tabindex="0"><rect x="290" y="100" width="90" height="64" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="335" y="140" text-anchor="middle" font-size="16" fill="var(--text-primary)">3</text></g>
<g class="diagram-hotspot" data-hotspot="restore" tabindex="0"><rect x="90" y="230" width="520" height="56" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="350" y="264" text-anchor="middle" font-size="13" fill="var(--text-primary)">递归返回后把 2 与 3 换回来：[1, 2, 3] 恢复原状</text></g>
</svg>`,
          hotspots: [
            { id: "fixed-prefix", title: "已固定前缀", detail: "下标小于 start 的元素已经确定，不再参与后续交换；它们是当前排列的前缀，递归越深前缀越长，直到覆盖整个数组。", relatedFrame: "contrast" },
            { id: "swap-start", title: "start 位置", detail: "nums[start] 是这一层要固定的位置，循环让它与 i 位置交换，从而枚举这一位放谁；交换前两个位置的值会随 i 改变。", relatedFrame: "contrast" },
            { id: "swap-i", title: "i 位置", detail: "i 从 start 遍历到 n 减 1，每个 i 对应一个分支；交换后递归 start 加 1，返回后再换回来，才能继续尝试下一个 i 而不受污染。", relatedFrame: "contrast" },
            { id: "restore", title: "换回原状", detail: "交换是原地修改，不恢复会污染其他分支；换回后数组与进入循环前完全一致，才能安全尝试下一个 i。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        },
        {
          id: "used-mode",
          label: "used 法：标记占用，不交换",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="used 法视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">used 法：数组始终不动，只维护 path 与 used</text>
<g class="diagram-hotspot" data-hotspot="array-fixed" tabindex="0"><rect x="90" y="90" width="390" height="60" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="285" y="126" text-anchor="middle" font-size="14" fill="var(--text-primary)">nums：[1, 2, 3] 始终不变</text></g>
<g class="diagram-hotspot" data-hotspot="used-row" tabindex="0"><rect x="90" y="166" width="390" height="60" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="285" y="202" text-anchor="middle" font-size="14" fill="var(--text-primary)">used：[T, T, F]</text></g>
<g class="diagram-hotspot" data-hotspot="path-row" tabindex="0"><rect x="90" y="242" width="390" height="60" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/><text x="285" y="278" text-anchor="middle" font-size="14" fill="var(--text-primary)">path：[1, 2]</text></g>
<g class="diagram-hotspot" data-hotspot="difference" tabindex="0"><rect x="510" y="90" width="170" height="212" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/><text x="595" y="140" text-anchor="middle" font-size="13" fill="var(--text-primary)">交换法改数组</text><text x="595" y="190" text-anchor="middle" font-size="13" fill="var(--text-primary)">used 法不改数组</text><text x="595" y="240" text-anchor="middle" font-size="12" fill="var(--text-secondary)">结果集合相同</text></g>
</svg>`,
          hotspots: [
            { id: "array-fixed", title: "nums 保持不变", detail: "used 法从不交换原数组，只在 path 里追加和弹出；因此不需要恢复数组，也不会出现交换残留，原数组全程保持输入顺序。", relatedFrame: "contrast" },
            { id: "used-row", title: "used 行", detail: "used[i] 表示第 i 个元素是否在当前排列中；选择时置 true，撤销时置 false，它是整个算法的核心状态，长度等于元素数。", relatedFrame: "contrast" },
            { id: "path-row", title: "path 行", detail: "path 按选择顺序记录元素，长度就是递归深度；到达 n 时复制一份就是排列结果，返回后还要弹出最后一个元素。", relatedFrame: "contrast" },
            { id: "difference", title: "两法差异", detail: "交换法用位置表达已固定，used 法用布尔标记表达已占用；前者省标记数组，后者省交换与恢复操作，两者结果集合完全相同。", relatedFrame: "contrast" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        }
      ],
      legend: [
        { name: "fixed", label: "已固定前缀" },
        { name: "candidate", label: "候选区间" }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-backtrack",
      title: "used 回溯：动态生长决策树",
      kind: "trace",
      visualizerType: "tree",
      summary: "主场景用 used 数组回溯生成全排列：每层从未使用元素中选择一个，进入下一层，返回时弹出并恢复标记。帧里同步展示动态生长的决策树、当前路径、used 状态与结果列表，能直观看到“选择与撤销”如何保证不重不漏。",
      presets: [
        { label: "常规：3 个元素", value: "1,2,3", explanation: "6 个排列，决策树三层完整展开。" },
        { label: "边界：2 个元素", value: "1,2", explanation: "最小多元素规模，2 个排列，仍能看到完整的选择与撤销。" },
        { label: "反直觉：输入顺序打乱", value: "3,1,2", explanation: "输出顺序以输入顺序为基准，而不是字典序，但排列集合仍然是 6 个。" }
      ],
      inputHint: {
        hint: "输入互不相同的整数，用逗号分隔，例如：1,2,3",
        placeholder: "例如：1,2,3",
        example: "1,2,3",
        limits: `元素数 1~${MAX_NUMS}，整数范围 -99~99，且不能重复；空串、非整数、重复值与超长输入返回 ok:false`
      },
      parseInput: parseIntListInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["result = []", "存放所有排列副本。"],
          ["used = [False]", "标记每个下标是否已被当前排列占用。"],
          ["path = []", "当前正在构建的排列。"],
          ["if len(path) == len(nums)", "递归出口：路径长度等于元素数。"],
          ["result.append(path[:])", "必须复制 path，否则后续回溯会改掉已保存的结果。"],
          ["if used[i]:", "已占用的元素不能重复选择。"],
          ["used[i] = True", "选择前标记占用。"],
          ["path.append(nums[i])", "把当前元素加入路径。"],
          ["backtrack()", "进入下一层继续选择。"],
          ["path.pop()", "返回后弹出，恢复路径。"],
          ["used[i] = False", "释放标记，才能尝试其他分支。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["const result = []", "所有排列结果。"],
          ["const used = new Array", "占用标记数组。"],
          ["const path = []", "当前排列。"],
          ["if (path.length === nums.length)", "递归出口。"],
          ["result.push(path.slice())", "复制路径后保存。"],
          ["if (used[i]) continue", "已占用则跳过。"],
          ["used[i] = true", "标记占用。"],
          ["path.push(nums[i])", "加入路径。"],
          ["backtrack()", "递归下一层。"],
          ["path.pop()", "弹出恢复。"],
          ["used[i] = false", "释放标记。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：path 中的元素互不相同，且 used 为 true 的下标集合恰好对应 path 中的元素。",
      quizPromptCount: 1,
      ariaLabel: "全排列 used 回溯动画舞台：决策树、路径、used 与结果列表同步展示。"
    },
    {
      id: "scene-contrast-swap",
      title: "对照：交换法原地枚举",
      kind: "contrast",
      visualizerType: "array",
      summary: "对照场景用交换法生成全排列：固定前缀 [0, start)，让 start 与 i 交换后递归，再换回来恢复原状。帧里展示数组、start 与 i 指针、已固定前缀和结果数，与 used 法的“标记占用”形成对照，说明两种枚举方式结果相同但状态维护不同。",
      presets: [
        { label: "常规：3 个元素", value: "1,2,3", explanation: "交换窗口逐层缩小，最终得到 6 个排列。" },
        { label: "边界：2 个元素", value: "1,2", explanation: "只有一次交换机会，2 个结果。" },
        { label: "反直觉：输入顺序打乱", value: "3,1,2", explanation: "交换法直接改数组顺序，结果以当前数组为起点。" }
      ],
      inputHint: {
        hint: "与主场景相同的整数列表格式：互不相同，逗号分隔",
        placeholder: "例如：1,2",
        example: "1,2",
        limits: `元素数 1~${MAX_NUMS}，整数范围 -99~99 且不重复；空串、非法整数与超长输入返回 ok:false`
      },
      parseInput: parseIntListInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def permute_swap", "交换法入口，直接修改 nums。"],
          ["if start == len(nums)", "前缀覆盖整个数组，得到一个排列。"],
          ["result.append(nums[:])", "同样要复制数组。"],
          ["for i in range(start, len(nums))", "只在未固定区间内选择。"],
          ["nums[start], nums[i] = nums[i], nums[start]", "把候选换到 start 位置并固定。"],
          ["backtrack(start + 1)", "递归处理剩余区间。"],
          ["backtrack(0)", "从下标 0 开始。"],
          ["return result", "返回全部排列。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function permuteSwap", "交换法入口。"],
          ["if (start === nums.length)", "递归出口。"],
          ["result.push(nums.slice())", "保存副本。"],
          ["for (let i = start", "枚举未固定区间。"],
          ["[nums[start], nums[i]]", "交换固定与恢复。"],
          ["backtrack(start + 1)", "递归剩余区间。"],
          ["backtrack(0)", "从 0 开始。"],
          ["return result", "返回结果。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：前缀 [0, start) 已经固定，后缀 [start, n) 的任意排列都还没生成。",
      quizPromptCount: 1,
      ariaLabel: "全排列交换法对照动画舞台：数组、start/i 指针与前缀区间同步展示。"
    }
  ],

  pitfalls: [
    {
      title: "直接保存 path 引用而不是副本",
      badHtml: "<p>错误做法：result.push(path)，把正在变化的数组引用存进结果。</p>",
      goodHtml: "<p>正确做法：result.push(path.slice()) 或 path[:]，保存当时的快照。</p>",
      badCode: "if (path.length === nums.length) {\n  result.push(path);\n  return;\n}",
      goodCode: "if (path.length === nums.length) {\n  result.push(path.slice());\n  return;\n}",
      why: "path 在回溯中会被反复 push/pop，如果只存引用，最后所有结果都会指向同一个空数组。"
    },
    {
      title: "忘记撤销 used 或交换",
      badHtml: "<p>错误做法：递归返回后不把 used[i] 改回 false，也没有换回数组。</p>",
      goodHtml: "<p>正确做法：每次递归后恢复现场，才能继续探索兄弟分支。</p>",
      badCode: "used[i] = true;\npath.push(nums[i]);\nbacktrack();",
      goodCode: "used[i] = true;\npath.push(nums[i]);\nbacktrack();\npath.pop();\nused[i] = false;",
      why: "不恢复现场会让后续分支误以为元素仍被占用，排列数量变少；交换法不换回则会打乱原数组，结果重复或缺失。"
    }
  ],

  interview: [
    {
      question: "如果输入包含重复元素，如何避免生成重复排列？",
      answer: "先排序，再在回溯时规定“同一层中相同值只选第一个未被使用的”，即 if (i > 0 && nums[i] === nums[i-1] && !used[i-1]) continue；或者用集合对每层候选去重。",
      followUp: "为什么条件里要带 used[i-1] 而不是简单地跳过所有相同值？"
    },
    {
      question: "全排列的时间复杂度为什么是 O(n × n!)？",
      answer: "叶子有 n! 个，每个叶子要复制长度为 n 的路径，因此 O(n × n!)；中间节点的代价是 O(n × n! / n) 级别的，总量仍被叶子主导。",
      followUp: "如果只要求输出第 k 个排列，能否不生成全部结果？"
    }
  ],

  quiz: [
    {
      question: "3 个互不相同元素的全排列数量是？",
      options: ["6", "3", "9"],
      answerIndex: 0,
      explanation: "第一个位置 3 种、第二个 2 种、第三个 1 种，共 3! = 6 个。"
    },
    {
      question: "回溯中 used 数组的作用是？",
      options: ["防止同一元素在一个排列里被重复使用", "记录递归深度", "保存最终结果"],
      answerIndex: 0,
      explanation: "used 标记当前路径已占用的元素，撤销时恢复，保证每个排列内部不重复。"
    },
    {
      question: "记录排列时为什么要复制 path？",
      options: ["path 之后还会被修改，必须保存快照", "复制可以加快递归", "不复制会少生成排列"],
      answerIndex: 0,
      explanation: "path 是可变数组，回溯会继续 push/pop；只存引用会让所有结果指向同一个最终状态。"
    },
    {
      question: "交换法与 used 法的共同点是？",
      options: ["都枚举 n! 个叶子且结果集合相同", "都必须使用 used 数组", "都按字典序输出"],
      answerIndex: 0,
      explanation: "两种状态表达不同，但决策树都覆盖全部排列，结果集合一致。"
    }
  ],

  relatedProblems: [
    { id: "lc0208", reason: "Trie 的字符路径与全排列的决策树路径都是逐层选择，只是候选集合不同。" },
    { id: "lc0207", reason: "课程表用 DFS 判环，本题用 DFS 枚举路径，都依赖递归与状态恢复。" }
  ],

  relatedTopicIds: ["14-backtracking"]
};

export default PROBLEM_DATA;
