/* ==========================================================================
   hot100/data/lc0208.js — LeetCode 208：实现 Trie（前缀树）（中等，图论/树）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   - 输入统一为小写单词列表，例如：apple,app,ape
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_WORDS = 6;
const MAX_WORD_LEN = 10;

/** 单词列表文本 → 字符串数组；非法输入返回温和中文错误。 */
function parseWordListInput(raw) {
  try {
    const text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!text) {
      return { ok: false, error: "请输入单词列表，用逗号分隔，例如：apple,app,ape" };
    }
    if (text.length > 200) {
      return { ok: false, error: `输入过长，最多 ${MAX_WORDS} 个单词、每个不超过 ${MAX_WORD_LEN} 个字母。` };
    }
    const body = text.replace(/[\[\]"]/g, "");
    const tokens = body.split(/[,，;；\s]+/).filter((token) => token !== "");
    if (!tokens.length) {
      return { ok: false, error: "没有读到任何单词，请写成 apple,app,ape 这样的列表。" };
    }
    if (tokens.length > MAX_WORDS) {
      return { ok: false, error: `单词数 ${tokens.length} 超过动画上限 ${MAX_WORDS} 个。` };
    }
    const words = [];
    for (const token of tokens) {
      if (!/^[a-z]+$/.test(token)) {
        return { ok: false, error: `“${token}” 不是合法单词，只允许小写字母 a~z。` };
      }
      if (token.length > MAX_WORD_LEN) {
        return { ok: false, error: `单词“${token}”长度 ${token.length}，超过动画上限 ${MAX_WORD_LEN}。` };
      }
      words.push(token);
    }
    return { ok: true, data: { words } };
  } catch (error) {
    return { ok: false, error: "输入格式有误，请用逗号分隔小写单词，例如：apple,app,ape" };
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

/* ------------------------------- 代码常量 ------------------------------- */

const TRACE_CODE_PY = `class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True

    def _walk(self, text):
        node = self.root
        for ch in text:
            if ch not in node.children:
                return None
            node = node.children[ch]
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and node.is_end

    def starts_with(self, prefix):
        return self._walk(prefix) is not None`;

const TRACE_CODE_JS = `class TrieNode {
  constructor() {
    this.children = {};
    this.isEnd = false;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children[ch]) node.children[ch] = new TrieNode();
      node = node.children[ch];
    }
    node.isEnd = true;
  }

  walk(text) {
    let node = this.root;
    for (const ch of text) {
      if (!node.children[ch]) return null;
      node = node.children[ch];
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null && node.isEnd;
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}`;

const CONTRAST_CODE_PY = `def search_with_set(words, query, prefix):
    word_set = set(words)          # 插入：直接放进哈希集合
    found = query in word_set      # search：O(1) 判断完整单词
    has_prefix = False             # startsWith：只能逐词比较前缀
    for word in words:
        if word.startswith(prefix):
            has_prefix = True
            break
    return found, has_prefix`;

const CONTRAST_CODE_JS = `function searchWithSet(words, query, prefix) {
  const wordSet = new Set(words);       // 插入：直接放进哈希集合
  const found = wordSet.has(query);     // search：O(1) 判断完整单词
  let hasPrefix = false;               // startsWith：只能逐词比较前缀
  for (const word of words) {
    if (word.startsWith(prefix)) {
      hasPrefix = true;
      break;
    }
  }
  return [found, hasPrefix];
}`;

/* ------------------------------- 主 trace ------------------------------- */

function traceGenerateSteps(data) {
  const words = data.words.slice();
  const steps = [];
  /** 前缀 → { children: { ch: prefix }, isEnd } */
  const nodes = new Map();
  nodes.set("", { children: {}, isEnd: false });
  const activePath = [];
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (activePrefix) => {
    const list = [];
    for (const [prefix, node] of nodes) {
      list.push({
        id: prefix === "" ? "root" : prefix,
        label: prefix === "" ? "根" : prefix.slice(-1),
        parentId: prefix === "" ? null : prefix.length === 1 ? "root" : prefix.slice(0, -1),
        side: prefix === "" ? undefined : "child",
        state: prefix === activePrefix ? "active" : node.isEnd ? "done" : "idle",
        badge: node.isEnd ? "END" : ""
      });
    }
    return {
      type: "tree",
      nodes: list,
      sidePanel: [
        { title: "当前单词", items: [activePath.length ? activePath.join("") : "（无）"] },
        { title: "字符路径（根 → 叶）", items: activePath.length ? activePath.map((ch, i) => `${i + 1}. ${ch}`) : ["（空）"] },
        { title: "节点总数", items: [`${nodes.size} 个（含根节点）`] }
      ]
    };
  };

  push({
    title: "初始化：只有一个根节点",
    description: `Trie 从根节点开始，根节点不代表任何字符；接下来依次插入 ${words.length} 个单词，公共前缀会复用同一批节点。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "self.root = TrieNode()")],
      js: [lineOf(TRACE_CODE_JS, "this.root = new TrieNode()")]
    },
    variables: [
      { name: "单词数", value: String(words.length), changed: true },
      { name: "节点数", value: "1", changed: true }
    ],
    visual: visual(null),
    invariant: "不变量：根到任意节点的路径拼起来，恰好是某个已插入单词的前缀。",
    annotation: "空 Trie：只有根"
  });

  for (let wi = 0; wi < words.length; wi += 1) {
    const word = words[wi];
    activePath.length = 0;
    let prefix = "";
    push({
      title: `开始插入第 ${wi + 1} 个单词“${word}”`,
      description: `从根节点出发，逐个字符处理“${word}”的 ${word.length} 个字母；每走一步就把当前前缀记到路径里。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "def insert"), lineOf(TRACE_CODE_PY, "node = self.root")],
        js: [lineOf(TRACE_CODE_JS, "insert(word)"), lineOf(TRACE_CODE_JS, "let node = this.root")]
      },
      variables: [
        { name: "单词", value: word, changed: true },
        { name: "下标", value: String(wi), changed: true }
      ],
      visual: visual("")
    });

    for (let ci = 0; ci < word.length; ci += 1) {
      const ch = word[ci];
      const parent = prefix;
      prefix = prefix + ch;
      let created = false;
      if (!nodes.has(prefix)) {
        nodes.set(prefix, { children: {}, isEnd: false });
        nodes.get(parent).children[ch] = prefix;
        created = true;
      }
      activePath.push(ch);
      push({
        title: `字符 ${ci + 1}/“${ch}”：${created ? "新建节点" : "复用已有节点"}`,
        description: created
          ? `第 ${ci + 1} 个字符“${ch}”：前缀“${parent || "根"}”下没有这个子节点，于是新建节点“${prefix}”（当前第 ${nodes.size} 个节点），并把父节点的 children 指向它。`
          : `第 ${ci + 1} 个字符“${ch}”：前缀“${parent || "根"}”下已经有这个子节点，直接沿它走到“${prefix}”（当前第 ${nodes.size} 个节点），这就是公共前缀被复用的地方。`,
        codeLines: created
          ? {
              py: [lineOf(TRACE_CODE_PY, "if ch not in node.children"), lineOf(TRACE_CODE_PY, "node.children[ch] = TrieNode()")],
              js: [lineOf(TRACE_CODE_JS, "if (!node.children[ch])"), lineOf(TRACE_CODE_JS, "node.children[ch] = new TrieNode()")]
            }
          : {
              py: [lineOf(TRACE_CODE_PY, "node = node.children[ch]")],
              js: [lineOf(TRACE_CODE_JS, "node = node.children[ch]")]
            },
        variables: [
          { name: "字符", value: ch, changed: true },
          { name: "前缀", value: prefix, changed: true },
          { name: "动作", value: created ? "新建" : "复用", changed: true }
        ],
        visual: visual(prefix)
      });
    }

    nodes.get(prefix).isEnd = true;
    const endFrame = {
      title: `单词“${word}”结束：标记 END`,
      description: `“${word}”的 ${word.length} 个字符都走完，把最后一个节点“${prefix}”的 is_end 设为 true；注意这个 END 只表示完整单词，不代表前缀。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "node.is_end = True")],
        js: [lineOf(TRACE_CODE_JS, "node.isEnd = true")]
      },
      variables: [
        { name: "单词", value: word, changed: true },
        { name: "END 节点", value: prefix, changed: true }
      ],
      visual: visual(prefix)
    };
    if (!quizPlaced) {
      endFrame.quizPrompt = {
        question: `插入“${word}”后，为什么只把最后一个节点标记 END？`,
        options: ["END 表示完整单词，中间节点只是前缀", "每个字符都要标记 END", "END 表示该节点被删除"],
        answerIndex: 0,
        explanation: "只有单词末尾才是完整单词；中间前缀节点可能也是别的单词的前缀，不能标记成 END。"
      };
      quizPlaced = true;
    }
    push(endFrame);
  }

  const query = words[0];
  const missing = query + "z";
  const prefixQuery = query.slice(0, Math.max(1, query.length - 1));

  // search(query)：完整匹配
  let node = "";
  let okEnd = true;
  for (let ci = 0; ci < query.length; ci += 1) {
    const ch = query[ci];
    const next = node + ch;
    const exists = nodes.has(next);
    push({
      title: `search(“${query}”) 第 ${ci + 1} 步：字符“${ch}”${exists ? "命中" : "缺失"}`,
      description: exists
        ? `第 ${ci + 1} 步：沿子节点“${ch}”到达前缀“${next}”，继续检查下一个字符。`
        : `第 ${ci + 1} 步：当前前缀“${node || "根"}”下没有“${ch}”，search 立刻返回 false。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "def search"), lineOf(TRACE_CODE_PY, "return node is not None and node.is_end")],
        js: [lineOf(TRACE_CODE_JS, "search(word)"), lineOf(TRACE_CODE_JS, "return node !== null && node.isEnd")]
      },
      variables: [
        { name: "查询", value: query, changed: true },
        { name: "前缀", value: next, changed: true }
      ],
      visual: visual(exists ? next : node)
    });
    if (!exists) {
      okEnd = false;
      break;
    }
    node = next;
  }
  push({
    title: `search(“${query}”) = ${okEnd && nodes.get(node) && nodes.get(node).isEnd}`,
    description: `“${query}”共 ${query.length} 个字符，走完整词后必须同时满足“路径存在”和“末节点 is_end 为 true”；“${query}”${okEnd && nodes.get(node) && nodes.get(node).isEnd ? "两个条件都满足，返回 true。" : "不满足，返回 false。"}`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return node is not None and node.is_end")],
      js: [lineOf(TRACE_CODE_JS, "return node !== null && node.isEnd")]
    },
    variables: [{ name: "search", value: String(Boolean(okEnd && nodes.get(node) && nodes.get(node).isEnd)), changed: true }],
    visual: visual(okEnd ? node : null)
  });

  // search(missing)：差一个字符
  push({
    title: `search(“${missing}”char)：差一个字符`,
    description: `“${missing}”共 ${missing.length} 个字符，先沿“${query}”走到末节点，再找下一个字符“z”；由于没有这个子节点，结果为 false。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "if ch not in node.children")],
      js: [lineOf(TRACE_CODE_JS, "if (!node.children[ch])")]
    },
    variables: [
      { name: "查询", value: missing, changed: true },
      { name: "结果", value: "false", changed: true }
    ],
    visual: visual(query)
  });

  // startsWith(prefix)
  let walkPrefix = "";
  for (let ci = 0; ci < prefixQuery.length; ci += 1) {
    walkPrefix += prefixQuery[ci];
    push({
      title: `startsWith(“${prefixQuery}”) 第 ${ci + 1} 步：前缀“${walkPrefix}”${nodes.has(walkPrefix) ? "存在" : "缺失"}`,
      description: nodes.has(walkPrefix)
        ? `第 ${ci + 1} 步：前缀“${walkPrefix}”是 Trie 中的一条路径，但 startsWith 不关心 is_end，只要路径存在就继续。`
        : `第 ${ci + 1} 步：前缀“${walkPrefix}”不存在，startsWith 立刻返回 false。`,
      codeLines: {
        py: [lineOf(TRACE_CODE_PY, "def starts_with"), lineOf(TRACE_CODE_PY, "return self._walk(prefix) is not None")],
        js: [lineOf(TRACE_CODE_JS, "startsWith(prefix)"), lineOf(TRACE_CODE_JS, "return this.walk(prefix) !== null")]
      },
      variables: [{ name: "前缀", value: walkPrefix, changed: true }],
      visual: visual(nodes.has(walkPrefix) ? walkPrefix : null)
    });
  }
  push({
    title: `startsWith(“${prefixQuery}”) = ${nodes.has(prefixQuery)}`,
    description: `前缀“${prefixQuery}”长度为 ${prefixQuery.length}，前缀搜索只看路径是否存在，不要求 is_end；“${prefixQuery}”${nodes.has(prefixQuery) ? "是一条有效路径，返回 true。" : "不存在，返回 false。"}`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return self._walk(prefix) is not None")],
      js: [lineOf(TRACE_CODE_JS, "return this.walk(prefix) !== null")]
    },
    variables: [{ name: "startsWith", value: String(nodes.has(prefixQuery)), changed: true }],
    visual: visual(nodes.has(prefixQuery) ? prefixQuery : null)
  });

  push({
    title: `对比 search 与 startsWith：“${prefixQuery}”的两种答案`,
    description: `长度为 ${prefixQuery.length} 的前缀“${prefixQuery}”：startsWith 为 ${nodes.has(prefixQuery)}，而 search 还要检查末节点是否有 END；同一条路径可能只满足前缀、不满足完整单词，这正是两者最容易混淆的地方。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "return node is not None and node.is_end"), lineOf(TRACE_CODE_PY, "return self._walk(prefix) is not None")],
      js: [lineOf(TRACE_CODE_JS, "return node !== null && node.isEnd"), lineOf(TRACE_CODE_JS, "return this.walk(prefix) !== null")]
    },
    variables: [
      { name: "startsWith", value: String(nodes.has(prefixQuery)), changed: false },
      { name: "search", value: String(Boolean(nodes.get(prefixQuery) && nodes.get(prefixQuery).isEnd)), changed: true }
    ],
    visual: visual(nodes.has(prefixQuery) ? prefixQuery : null)
  });

  push({
    title: `结束：Trie 共 ${nodes.size} 个节点`,
    description: `插入了 ${words.length} 个单词，共享前缀让节点数远小于字母总数；search 与 startsWith 都只沿路径走，时间与查询串长度成正比。`,
    codeLines: {
      py: [lineOf(TRACE_CODE_PY, "def starts_with")],
      js: [lineOf(TRACE_CODE_JS, "startsWith(prefix)")]
    },
    variables: [
      { name: "节点数", value: String(nodes.size), changed: true },
      { name: "单词数", value: String(words.length), changed: false }
    ],
    visual: visual(null)
  });

  return steps;
}

/* ------------------------------- 对照场景 ------------------------------- */

function contrastGenerateSteps(data) {
  const words = data.words.slice();
  const query = words[0];
  const prefix = query.slice(0, Math.max(1, query.length - 1));
  const steps = [];
  const setItems = [];
  let hasPrefix = false;
  let checked = 0;
  let quizPlaced = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const visual = (activeWord, prefixChars) => ({
    type: "hash-map",
    buckets: setItems.map((word) => ({
      key: word,
      state: word === activeWord ? "active" : "idle",
      items: [{ key: word, value: `长度 ${word.length}`, state: word === activeWord ? "active" : "idle" }]
    })),
    probePath: prefixChars,
    hotKey: activeWord,
    sidePanel: [
      { title: "哈希集合", items: setItems.length ? setItems.map((w) => `# ${w}`) : ["（空）"] },
      { title: "前缀检查", items: [`prefix = "${prefix}"`, `已检查 ${checked} 个单词`] },
      { title: "startsWith 结果", items: [String(hasPrefix)] }
    ]
  });

  push({
    title: `初始化：空集合，准备插入 ${words.length} 个单词`,
    description: `哈希集合只保存完整单词，insert 是 O(1) 的平均操作；但它没有字符边，所以 startsWith 只能逐词比较。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "def search_with_set")],
      js: [lineOf(CONTRAST_CODE_JS, "function searchWithSet")]
    },
    variables: [
      { name: "集合大小", value: "0", changed: true },
      { name: "查询词", value: query, changed: true },
      { name: "前缀", value: prefix, changed: true }
    ],
    visual: visual(null, []),
    invariant: "不变量：集合里的每个元素都是一个完整单词，前缀信息完全没有被保存下来。"
  });

  for (const word of words) {
    setItems.push(word);
    push({
      title: `插入“${word}”：集合大小变成 ${setItems.length}`,
      description: `把“${word}”整体放进集合（第 ${setItems.length} 个），哈希表只记录“这个完整单词存在”，不会为它的前缀建节点。`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "word_set = set(words)")],
        js: [lineOf(CONTRAST_CODE_JS, "const wordSet = new Set(words)")]
      },
      variables: [
        { name: "插入", value: word, changed: true },
        { name: "集合大小", value: String(setItems.length), changed: true }
      ],
      visual: visual(word, [])
    });
  }

  push({
    title: `集合插入完成：共 ${setItems.length} 个单词`,
    description: `现在集合里有 ${setItems.length} 个完整单词；search 可以直接用 has 判断，但前缀查询没有捷径。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "found = query in word_set")],
      js: [lineOf(CONTRAST_CODE_JS, "const found = wordSet.has(query)")]
    },
    variables: [{ name: "集合大小", value: String(setItems.length), changed: false }],
    visual: visual(null, [])
  });

  push({
    title: `search(“${query}”) = ${setItems.includes(query)}：一次哈希判断`,
    description: `完整单词查询只需 1 次哈希：集合里有“${query}”就返回 true，否则 false；这一步确实很快。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "found = query in word_set")],
      js: [lineOf(CONTRAST_CODE_JS, "const found = wordSet.has(query)")]
    },
    variables: [{ name: "search", value: String(setItems.includes(query)), changed: true }],
    visual: visual(query, [])
  });

  for (const word of setItems) {
    checked += 1;
    const hit = word.startsWith(prefix);
    if (hit) hasPrefix = true;
    push({
      title: `startsWith(“${prefix}”) 检查“${word}”：${hit ? "命中" : "不匹配"}`,
      description: `哈希集合无法按键前缀查找，只能把“${word}”逐字与“${prefix}”比较（第 ${checked} 个单词）；${hit ? "它以前缀开头，结果置为 true 并提前结束。" : "它不以该前缀开头，继续检查下一个单词。"}`,
      codeLines: {
        py: [lineOf(CONTRAST_CODE_PY, "if word.startswith(prefix)")],
        js: [lineOf(CONTRAST_CODE_JS, "if (word.startsWith(prefix))")]
      },
      variables: [
        { name: "检查", value: word, changed: true },
        { name: "已检查", value: String(checked), changed: true },
        { name: "结果", value: String(hasPrefix), changed: hit }
      ],
      visual: visual(word, prefix.split(""))
    });
    if (hit) break;
  }

  const resultFrame = {
    title: `startsWith(“${prefix}”) = ${hasPrefix}：最坏扫完 ${checked} 个单词`,
    description: `哈希集合对前缀查询没有任何索引，最坏要检查全部 ${setItems.length} 个单词、每个单词比较若干字符；Trie 只需沿 ${prefix.length} 条字符边走一次。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return found, has_prefix")],
      js: [lineOf(CONTRAST_CODE_JS, "return [found, hasPrefix]")]
    },
    variables: [
      { name: "前缀结果", value: String(hasPrefix), changed: true },
      { name: "检查数", value: String(checked), changed: true }
    ],
    visual: visual(null, prefix.split(""))
  };
  if (!quizPlaced) {
    resultFrame.quizPrompt = {
      question: "为什么哈希集合做 startsWith 比 Trie 慢？",
      options: ["集合只存完整单词，前缀查询只能逐词比较", "哈希函数太慢", "集合不能插入字符串"],
      answerIndex: 0,
      explanation: "哈希键是完整单词，没有字符层级；Trie 把前缀显式存成路径，查询只需沿边走。"
    };
    quizPlaced = true;
  }
  push(resultFrame);

  push({
    title: `对照结论：search 相当，startsWith Trie 更快`,
    description: `两种结构插入与完整查询的平均代价接近，但前缀查询哈希集合最坏 O(单词总长)，Trie 是 O(前缀长度)；本例一共检查了 ${checked} 个单词。`,
    codeLines: {
      py: [lineOf(CONTRAST_CODE_PY, "return found, has_prefix")],
      js: [lineOf(CONTRAST_CODE_JS, "return [found, hasPrefix]")]
    },
    variables: [{ name: "前缀代价", value: "Trie 更小", changed: true }],
    visual: visual(null, [])
  });

  return steps;
}

/* ------------------------------- PROBLEM_DATA ------------------------------- */

const PROBLEM_DATA = {
  id: "lc0208",
  number: 208,
  order: 54,
  title: "实现 Trie (前缀树)",
  difficulty: "中等",
  categoryId: "graph",
  oneLiner: "用字符边把单词共享前缀串成树，插入与查询都沿路径逐字符下降。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：请实现一个前缀树（Trie），支持三种操作：insert(word) 插入一个单词；search(word) 判断完整单词是否存在；startsWith(prefix) 判断是否有单词以该前缀开头。每个节点保存“子节点表”和“是否是某个单词的结尾”两个信息。</p><p>Trie 的形状由所有单词的公共前缀决定：apple 与 app 共享 a → p → p 三个节点，只有最后的分叉不同。</p>",
    examples: [
      {
        input: "插入 apple、app；search(\"app\")；startsWith(\"ap\")",
        output: "true；true",
        explanation: "app 是插入过的完整单词，所以 search 为 true；ap 是所有单词的公共前缀，所以 startsWith 为 true。"
      },
      {
        input: "插入 apple；search(\"app\")；startsWith(\"app\")",
        output: "false；true",
        explanation: "app 只是 apple 的前缀，节点存在但没有 END 标记，所以 search 为 false，而 startsWith 只要求路径存在，结果为 true。"
      }
    ],
    constraints: [
      "单词只含小写字母：字符边是逐字符的键，大小写混用会建出两条不同路径，解析层统一拒绝。",
      "单词长度 1~10、最多 6 个：动画要按字符逐步展示，规模太大帧数会超限。",
      "search 必须检查 END：只走通路径还不够，前缀节点不是完整单词。",
      "startsWith 不检查 END：只要路径能走完就返回 true。",
      "重复插入同一个单词是允许的：第二次沿已有路径走完，再次把 END 设为 true，结果不变。"
    ],
    terms: ["Trie：按字符分层的多叉树", "children：字符 → 子节点", "is_end：该节点是否为完整单词结尾", "前缀：从根到某节点的路径"]
  },

  hints: [
    "识别题型（recognition）：看到“前缀匹配”“插入与查询单词”，就要想到按字符分层建树。",
    "找不变量（invariant）：根到任意节点的路径拼起来，一定是某个已插入单词的前缀。",
    "选数据结构（structure）：每个节点用一个哈希表 children 加一个布尔 is_end；search 与 startsWith 共用同一条走路径的辅助函数。"
  ],

  analogyHtml:
    "<p>生活类比：图书馆的索引柜。第一层抽屉按首字母分，拉开后的第二层按第二个字母分，依此类推；一本书的完整编号只在最后一个抽屉里贴标签。查“有没有以 ap 开头的书”只需要拉开 a、p 两层抽屉；查“app 这本书存不存在”还要看最后抽屉有没有完整编号标签。</p><ul><li>抽屉就是 children 哈希表。</li><li>编号标签就是 is_end。</li><li>公共前缀共用同一批抽屉，节省空间。</li></ul>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 误区：只用一个单词集合</div><div class=\"compare-body\"><ul><li>插入与完整查询都很快，但 startsWith 没有索引可用，只能遍历所有单词比较前缀。</li><li>单词总长为 L 时，每次前缀查询最坏 O(L)。</li></ul><div class=\"compare-highlight\">冗余来源：前缀信息没有被显式保存，只能重复比较字符。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 正确实践：字符分层 Trie</div><div class=\"compare-body\"><ul><li>插入、完整查询、前缀查询都沿字符边走，代价与单词/前缀长度成正比。</li><li>节点空间与所有单词的总字符数同阶，公共前缀自然复用。</li></ul><div class=\"compare-highlight\">优化依据：把前缀变成路径，前缀查询只要走路径。</div></div></div>",

  insightHtml:
    "<p>核心思想：把每个单词拆成字符序列，从根开始逐字符建节点；两个单词如果在某处共享前缀，就会走到同一个节点，然后才分叉。</p><p>状态定义：每个节点有一个 children 映射（字符 → 子节点）与一个 is_end 布尔值。转移：insert 时对每个字符“有则复用、无则新建”，最后把末节点 is_end 置真；查询时沿字符走，走不动就失败。</p><p>为什么正确：根到节点的路径与原单词的前缀一一对应。search 需要路径存在且末节点 is_end；startsWith 只需要路径存在。归纳可得，插入过的单词一定能被 search 找到，没插入的完整单词不可能有 END 标记。</p>",

  proofHtml:
    "<p>初始化：Trie 只有根节点，根到根的路径为空串，任意已插入单词集合为空，性质成立。</p><p>保持：插入单词 w 时，逐字符沿已有路径前进或补建节点；插入完成后，根到 w 末节点的路径恰好拼出 w，且该节点 is_end 为真。其他单词的路径没有被删除。</p><p>终止：任意次插入与查询后，search(w) 为真当且仅当 w 被插入过（路径存在且末节点有 END）；startsWith(p) 为真当且仅当存在已插入单词以 p 开头（路径存在）。等价论证：字符路径与前缀一一对应。</p>",

  walkthroughHtml:
    "<ol><li>初始化：根节点，children 为空。</li><li>插入 apple：a、p、p、l、e 依次新建 5 个节点，e 标记 END。</li><li>插入 app：a、p、p 全部复用，走到第 3 个节点，标记 END。</li><li>search(\"app\")：路径 a → p → p 存在，末节点有 END，返回 true。</li><li>search(\"ap\")：路径存在，但 p 节点没有 END，返回 false。</li><li>startsWith(\"ap\")：路径存在即可，返回 true。</li><li>插入 ape：a、p 复用，e 新建并标记 END，与 apple 共享前两个字符。</li></ol>",

  complexity: {
    time: "O(L)",
    space: "O(L)",
    best: "O(L)",
    worst: "O(L)",
    amortized: "O(L)",
    reason: "每次操作只沿单词长度 L 的字符路径走，平均每步哈希查找 O(1)。空间与所有单词总字符数同阶，公共前缀会复用节点。",
    prerequisites: ["graph"],
    signals: ["前缀匹配", "字符边", "isEnd 标记", "插入查找前缀"]
  },

  figures: [
    {
      id: "fig-trie-structure",
      title: "Trie 结构：字符边与 END 标记",
      instruction: "切换结构与插入两个视角，点击热点查看节点含义；拖动滑杆对比插入前后的 Trie。",
      caption: "公共前缀共用路径，END 只贴完整单词的末节点。",
      svgModes: [
        {
          id: "tree-view",
          label: "结构视角：apple / app / ape",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="Trie 结构视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">根 → a → p → p → l → e 与分支 e</text>
<g class="diagram-hotspot" data-hotspot="root" tabindex="0"><circle cx="120" cy="110" r="34" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="2"/><text x="120" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">根</text></g>
<g class="diagram-hotspot" data-hotspot="node-a" tabindex="0"><circle cx="230" cy="110" r="30" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="230" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">a</text></g>
<g class="diagram-hotspot" data-hotspot="node-p" tabindex="0"><circle cx="330" cy="110" r="30" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/><text x="330" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">p</text></g>
<g class="diagram-hotspot" data-hotspot="node-app" tabindex="0"><circle cx="430" cy="110" r="30" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="430" y="116" text-anchor="middle" font-size="14" fill="var(--text-primary)">p</text></g>
<g class="diagram-hotspot" data-hotspot="node-apple" tabindex="0"><rect x="500" y="86" width="120" height="48" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="560" y="116" text-anchor="middle" font-size="13" fill="var(--text-primary)">l → e END</text></g>
<g class="diagram-hotspot" data-hotspot="node-ape" tabindex="0"><rect x="500" y="180" width="120" height="48" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/><text x="560" y="210" text-anchor="middle" font-size="13" fill="var(--text-primary)">e END</text></g>
<g class="diagram-hotspot" data-hotspot="end-mark" tabindex="0"><rect x="100" y="270" width="540" height="48" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="370" y="299" text-anchor="middle" font-size="13" fill="var(--text-primary)">END：app 与 ape 都在第 3 层分叉处标记，apple 在更深处</text></g>
</svg>`,
          hotspots: [
            { id: "root", title: "根节点", detail: "根节点不代表任何字符，它的 children 按首字母分组；所有单词都从根出发，所以根到节点的路径就是前缀本身。", relatedFrame: "trace" },
            { id: "node-a", title: "节点 a：第一层", detail: "所有以 a 开头的单词都经过这个节点，它只表示前缀 a；是否是完整单词要看 is_end，而不是看节点是否存在，节点存在只说明有单词共享这个前缀。", relatedFrame: "trace" },
            { id: "node-p", title: "节点 ap：第二层", detail: "apple、app、ape 都以 ap 开头，因此共享同一个 ap 节点；共享前缀让节点数远小于所有单词长度之和，这正是 Trie 节省空间的核心原因。", relatedFrame: "trace" },
            { id: "node-app", title: "节点 app：带 END", detail: "插入 app 时在这个节点标记 END，所以 search(app) 为 true；同时它还是 apple 的前缀，路径会继续向 l 和 e 延伸，END 与继续延伸并不矛盾，因为 END 只描述当前节点。", relatedFrame: "trace" },
            { id: "node-apple", title: "apple 的末端", detail: "沿 a → p → p → l → e 走到最末节点并标记 END；apple 与 app 的区别就在 END 的位置不同，前者在更深的 e 节点上，查询时只有走到这里 search(apple) 才为 true。", relatedFrame: "trace" },
            { id: "node-ape", title: "ape 的末端", detail: "ape 在 app 处分叉：第 3 个字符是 e 而不是 p，因此走另一条边，最后也标记 END；分叉点正是公共前缀的终点，之后各走各路。", relatedFrame: "trace" },
            { id: "end-mark", title: "END 的含义", detail: "is_end 只表示“到这里是一个完整单词”，中间前缀节点即使被多个单词经过也不能标记，否则 search 会把前缀误判成单词。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        },
        {
          id: "insert-view",
          label: "插入视角：逐字符下降",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="插入视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">插入 app：a 复用、p 复用、p 复用，最后标记 END</text>
<g class="diagram-hotspot" data-hotspot="step1" tabindex="0"><rect x="80" y="80" width="140" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="150" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">1. 字符 a</text></g>
<g class="diagram-hotspot" data-hotspot="step2" tabindex="0"><rect x="230" y="80" width="140" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="300" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">2. 字符 p</text></g>
<g class="diagram-hotspot" data-hotspot="step3" tabindex="0"><rect x="380" y="80" width="140" height="50" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="450" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">3. 字符 p</text></g>
<g class="diagram-hotspot" data-hotspot="step4" tabindex="0"><rect x="530" y="80" width="150" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="605" y="110" text-anchor="middle" font-size="13" fill="var(--text-primary)">4. 标记 END</text></g>
<g class="diagram-hotspot" data-hotspot="reuse-rule" tabindex="0"><rect x="80" y="200" width="600" height="70" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="380" y="228" text-anchor="middle" font-size="13" fill="var(--text-primary)">每步先看 children 里有没有该字符</text><text x="380" y="252" text-anchor="middle" font-size="12" fill="var(--text-secondary)">有则复用，无则新建，然后把 node 移到子节点</text></g>
</svg>`,
          hotspots: [
            { id: "step1", title: "第 1 步：字符 a", detail: "从根节点看 children 里是否已有字符 a；插入 apple 时它已经存在，所以直接复用这个节点，不新建，路径保持不变，根节点的 children 就是整棵树的入口。", relatedFrame: "trace" },
            { id: "step2", title: "第 2 步：字符 p", detail: "当前节点是 a，检查它的子节点里是否已有 p；由于 apple 已经建立了 ap 前缀，这一步同样复用已有节点，节点总数不变。", relatedFrame: "trace" },
            { id: "step3", title: "第 3 步：字符 p", detail: "走到 app 前缀节点，它可能因为 app 或 apple 已经存在；仍然只做“有则复用”的判断，不会因为重复插入而新建节点。", relatedFrame: "trace" },
            { id: "step4", title: "第 4 步：标记 END", detail: "所有字符走完后，把当前节点的 is_end 设为 true；这一步只在单词末尾做，中间节点永远不标记，否则 search 会把前缀误判成单词。", relatedFrame: "trace" },
            { id: "reuse-rule", title: "复用规则", detail: "每个字符都执行“查 children、缺失则新建、再移动到子节点”三步；公共前缀越多，新建的节点越少，这就是 Trie 能在单词间共享空间的来源。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
        }
      ],
      beforeAfter: {
        beforeLabel: "插入 app 前",
        afterLabel: "插入 app 后",
        sliderLabel: "前后对比滑杆：拖动查看插入一个单词前后的节点变化",
        beforeMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"插入前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">插入前：已有 apple 的完整路径</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">a → p → p → l → e 已存在，app 节点还没有 END</text></svg>",
        afterMarkup: "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"插入后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"15\" fill=\"var(--text-primary)\">插入后：app 节点多了 END 标记</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">路径没有新增，只是末节点 is_end = true</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"]
    },
    {
      id: "fig-search-prefix",
      title: "search 与 startsWith：END 决定一切",
      instruction: "切换两个视角，点击热点比较完整匹配与前缀匹配；图例可开关路径与 END 图层。",
      caption: "search 要路径存在且末节点有 END，startsWith 只要路径存在。",
      svgModes: [
        {
          id: "search-mode",
          label: "search：完整单词",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="search 视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">search("app")：走完 a、p、p 后还要检查 END</text>
<g class="diagram-hotspot" data-hotspot="walk-a" tabindex="0"><rect x="80" y="90" width="120" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="140" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">a 命中</text></g>
<g class="diagram-hotspot" data-hotspot="walk-p" tabindex="0"><rect x="220" y="90" width="120" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="280" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">p 命中</text></g>
<g class="diagram-hotspot" data-hotspot="walk-p2" tabindex="0"><rect x="360" y="90" width="120" height="50" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="420" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">p 命中</text></g>
<g class="diagram-hotspot" data-hotspot="end-check" tabindex="0"><rect x="500" y="90" width="180" height="50" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="590" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">END = true → 返回 true</text></g>
<g class="diagram-hotspot" data-hotspot="search-rule" tabindex="0"><rect x="80" y="220" width="600" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="380" y="248" text-anchor="middle" font-size="13" fill="var(--text-primary)">search = 路径存在 且 末节点 is_end</text><text x="380" y="272" text-anchor="middle" font-size="12" fill="var(--text-secondary)">只看路径会把 ap 误判成单词</text></g>
</svg>`,
          hotspots: [
            { id: "walk-a", title: "走字符 a", detail: "从根节点查 children 里的 a，命中后移动到 a 节点；任何一步缺失都会立刻返回 false，所以路径匹配是 search 的第一道关卡。", relatedFrame: "trace" },
            { id: "walk-p", title: "走字符 p", detail: "在 a 节点下查 p，命中后移动到 ap 节点；前缀 ap 存在并不代表 ap 是完整单词，还要看后面的 END 检查，这也是 search 与 startsWith 共用的部分。", relatedFrame: "trace" },
            { id: "walk-p2", title: "走第二个 p", detail: "在 ap 下继续查 p，到达 app 节点；到这里查询串的每个字符都命中了，路径条件已经满足，剩下只差 END，路径检查到此结束。", relatedFrame: "trace" },
            { id: "end-check", title: "检查 END", detail: "路径走完还不够，必须看末节点的 is_end 是否为 true；app 被插入过所以是 true，若查询 ap 则末节点没有 END，结果为 false，END 是区分单词与前缀的唯一标记。", relatedFrame: "trace" },
            { id: "search-rule", title: "search 判定规则", detail: "完整查询要求两个条件同时成立：每个字符都能沿边命中，并且最后一个节点带有 END 标记；缺一不可。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        },
        {
          id: "prefix-mode",
          label: "startsWith：只看路径",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="startsWith 视角">
<rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
<text x="380" y="46" text-anchor="middle" font-size="13" fill="var(--text-primary)">startsWith("ap")：走到 ap 即可，不检查 END</text>
<g class="diagram-hotspot" data-hotspot="prefix-ok" tabindex="0"><rect x="80" y="90" width="220" height="52" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/><text x="190" y="122" text-anchor="middle" font-size="13" fill="var(--text-primary)">ap 路径存在 → true</text></g>
<g class="diagram-hotspot" data-hotspot="prefix-fail" tabindex="0"><rect x="330" y="90" width="220" height="52" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/><text x="440" y="122" text-anchor="middle" font-size="13" fill="var(--text-primary)">apz 路径缺失 → false</text></g>
<g class="diagram-hotspot" data-hotspot="no-end-needed" tabindex="0"><rect x="80" y="200" width="470" height="66" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/><text x="310" y="228" text-anchor="middle" font-size="13" fill="var(--text-primary)">startsWith 不要求末节点是单词</text><text x="310" y="252" text-anchor="middle" font-size="12" fill="var(--text-secondary)">前缀只是路径，不是完整单词</text></g>
<g class="diagram-hotspot" data-hotspot="prefix-rule" tabindex="0"><rect x="570" y="200" width="110" height="66" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/><text x="625" y="238" text-anchor="middle" font-size="12" fill="var(--text-primary)">只看路径</text></g>
</svg>`,
          hotspots: [
            { id: "prefix-ok", title: "前缀存在：true", detail: "ap 是已插入单词的前缀，路径 a → p 完整存在，因此 startsWith(ap) 返回 true，哪怕 ap 本身不是任何完整单词，前缀查询只要求路径存在就够了。", relatedFrame: "trace" },
            { id: "prefix-fail", title: "前缀缺失：false", detail: "apz 要求 a → p → z 三步，但 z 边不存在，路径在中途中断，立刻返回 false，不需要再看 END 或继续检查其他分支，缺失的字符边直接决定失败。", relatedFrame: "trace" },
            { id: "no-end-needed", title: "为什么不看 END", detail: "前缀查询问的是“有没有单词以它开头”，只要路径存在就说明至少有一个单词经过这里，END 与问题无关。", relatedFrame: "trace" },
            { id: "prefix-rule", title: "startsWith 判定规则", detail: "唯一条件是从根出发能走完全部前缀字符；这与 search 的“路径 + END”形成鲜明对比，也是本题面试中最常被追问的区别。", relatedFrame: "trace" }
          ],
          interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
        }
      ],
      legend: [
        { name: "path", label: "字符路径" },
        { name: "end", label: "END 标记" }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"]
    }
  ],

  scenes: [
    {
      id: "scene-trace-trie",
      title: "Trie 主流程：插入、search 与 startsWith",
      kind: "trace",
      visualizerType: "tree",
      summary: "主场景从空 Trie 开始，逐个单词插入：每处理一个字符就判断是复用已有子节点还是新建，并在单词末尾标记 END；随后用 search 查询完整单词、用 startsWith 查询前缀。帧里同步展示多叉树形状、当前字符路径与节点总数，能直观看到公共前缀的复用。",
      presets: [
        { label: "常规：4 个有公共前缀的单词", value: "apple,app,ape,bat", explanation: "apple、app、ape 共享 ap，bat 另起一支，节点数明显少于字母总数。" },
        { label: "边界：两个共享前缀的短词", value: "a,ab", explanation: "最短单词与其延长词，用来检查 END 与路径的区别。" },
        { label: "反直觉：不同分支", value: "abc,abd,xyz", explanation: "前两个词共享 ab 后分叉，xyz 完全独立，Trie 会出现三支。" }
      ],
      inputHint: {
        hint: "输入小写单词列表，用逗号分隔，例如：apple,app,ape",
        placeholder: "例如：apple,app,ape,bat",
        example: "apple,app,ape,bat",
        limits: `最多 ${MAX_WORDS} 个单词，每个 1~${MAX_WORD_LEN} 个小写字母；空串、大写字母、数字与超长输入返回 ok:false`
      },
      parseInput: parseWordListInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: noteMap(TRACE_CODE_PY, [
          ["self.children = {}", "每个节点的子节点表：字符 → 子节点。"],
          ["self.is_end = False", "是否为一个完整单词的结尾。"],
          ["self.root = TrieNode()", "Trie 只有一个根节点，从不代表字符。"],
          ["for ch in word:", "逐字符下降完成插入。"],
          ["if ch not in node.children:", "没有对应字符边时才新建节点。"],
          ["node.children[ch] = TrieNode()", "建立字符边并指向新节点。"],
          ["node = node.children[ch]", "有则复用，无则新建后都移动到子节点。"],
          ["node.is_end = True", "单词末尾打 END 标记。"],
          ["def _walk(self, text):", "search 与 startsWith 共用的走路径函数。"],
          ["return node is not None and node.is_end", "完整查询要求路径存在且末节点有 END。"],
          ["return self._walk(prefix) is not None", "前缀查询只要求路径存在。"]
        ]),
        js: noteMap(TRACE_CODE_JS, [
          ["this.children = {}", "子节点表。"],
          ["this.isEnd = false", "完整单词结尾标记。"],
          ["this.root = new TrieNode()", "唯一的根节点。"],
          ["for (const ch of word)", "逐字符插入。"],
          ["if (!node.children[ch])", "缺少字符边才新建。"],
          ["node.children[ch] = new TrieNode()", "建立字符边。"],
          ["node = node.children[ch]", "移动到子节点。"],
          ["node.isEnd = true", "单词末尾标记 END。"],
          ["walk(text)", "共用的路径查找函数。"],
          ["return node !== null && node.isEnd", "完整查询要路径 + END。"],
          ["return this.walk(prefix) !== null", "前缀查询只看路径。"]
        ])
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：根到任意节点的路径恰好是某个已插入单词的前缀，END 只出现在完整单词的末节点。",
      quizPromptCount: 1,
      ariaLabel: "Trie 主流程动画舞台：多叉树结构、当前字符路径与节点计数同步展示。"
    },
    {
      id: "scene-contrast-set",
      title: "对照：哈希集合做前缀查询有多贵",
      kind: "contrast",
      visualizerType: "hash-map",
      summary: "对照场景把同样的单词放进哈希集合：插入与完整查询都很快，但 startsWith 没有字符层级可用，只能逐个单词比较前缀。帧里展示集合桶、逐词检查过程与已检查数量，与 Trie 的“沿路径走一次”形成直接对比。",
      presets: [
        { label: "常规：4 个有公共前缀的单词", value: "apple,app,ape,bat", explanation: "前缀 ap 可能在第 1 个词就命中，但最坏仍要扫完。" },
        { label: "边界：两个共享前缀的短词", value: "a,ab", explanation: "前缀 a 在第一个词就命中，集合只检查 1 次。" },
        { label: "反直觉：前缀谁都不匹配", value: "abc,abd,xyz", explanation: "前缀 ab 前两个词都命中；若换成 az 则要扫完全部 3 个。" }
      ],
      inputHint: {
        hint: "与主场景相同的单词列表格式：小写字母，逗号分隔",
        placeholder: "例如：a,ab",
        example: "a,ab",
        limits: `最多 ${MAX_WORDS} 个单词，每个 1~${MAX_WORD_LEN} 个小写字母；非法输入返回 ok:false`
      },
      parseInput: parseWordListInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: noteMap(CONTRAST_CODE_PY, [
          ["def search_with_set", "集合方案：插入、完整查询、前缀查询一次完成。"],
          ["word_set = set(words)", "插入只是把完整单词放进集合。"],
          ["found = query in word_set", "完整查询是一次哈希判断。"],
          ["for word in words:", "前缀查询只能遍历所有单词。"],
          ["if word.startswith(prefix)", "逐词比较前缀，命中即退出。"],
          ["return found, has_prefix", "返回两个查询结果。"]
        ]),
        js: noteMap(CONTRAST_CODE_JS, [
          ["function searchWithSet", "集合方案入口。"],
          ["const wordSet = new Set(words)", "插入完整单词。"],
          ["const found = wordSet.has(query)", "完整查询 O(1)。"],
          ["for (const word of words)", "前缀查询只能遍历。"],
          ["if (word.startsWith(prefix))", "逐词比较前缀。"],
          ["return [found, hasPrefix]", "返回结果。"]
        ])
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：集合里只有完整单词，没有任何字符层级，所以前缀查询只能线性扫描。",
      quizPromptCount: 1,
      ariaLabel: "哈希集合前缀查询对照动画舞台：集合桶与逐词检查过程同步展示。"
    }
  ],

  pitfalls: [
    {
      title: "search 只检查路径，不检查 END",
      badHtml: "<p>错误做法：走完所有字符就返回 true，导致前缀被当成单词。</p>",
      goodHtml: "<p>正确做法：走完路径后还要检查末节点的 is_end。</p>",
      badCode: "search(word) {\n  const node = this.walk(word);\n  return node !== null;\n}",
      goodCode: "search(word) {\n  const node = this.walk(word);\n  return node !== null && node.isEnd;\n}",
      why: "插入 apple 后，前缀 app 的路径也存在；不检查 END 就会把 app 误判成已插入的完整单词。"
    },
    {
      title: "在每个字符处都标记 END",
      badHtml: "<p>错误做法：插入时每经过一个字符就把节点标记为 END。</p>",
      goodHtml: "<p>正确做法：只在单词最后一个字符对应的节点标记 END。</p>",
      badCode: "for (const ch of word) {\n  node = node.children[ch] || (node.children[ch] = new TrieNode());\n  node.isEnd = true;\n}",
      goodCode: "for (const ch of word) {\n  node = node.children[ch] || (node.children[ch] = new TrieNode());\n}\nnode.isEnd = true;",
      why: "中间节点只是前缀，标记 END 会让所有前缀都被 search 判为完整单词，破坏语义。"
    }
  ],

  interview: [
    {
      question: "Trie 与哈希集合各自适合什么场景？",
      answer: "只需要完整单词的增删查时哈希集合更省空间、平均 O(1)；需要前缀查询、自动补全、按字典序枚举时 Trie 更合适，因为前缀就是路径，查询代价只与前缀长度有关。",
      followUp: "如果单词量很大但前缀查询很少，你会怎么选？"
    },
    {
      question: "Trie 的空间复杂度怎么分析？",
      answer: "每个节点对应一个不同的前缀，节点数不超过所有单词的总字符数加一；每个节点还要存 children 映射，最坏 26 个键。公共前缀越多，实际节点越少。",
      followUp: "可以用什么结构压缩稀疏的 children？"
    }
  ],

  quiz: [
    {
      question: "插入 apple 后，search(\"app\") 的结果是？",
      options: ["false，因为 app 节点没有 END", "true，因为路径存在", "抛异常"],
      answerIndex: 0,
      explanation: "路径 a → p → p 存在，但只有 apple 的末节点有 END，所以 app 不是完整单词。"
    },
    {
      question: "startsWith 与前缀路径的关系是？",
      options: ["只要路径存在就返回 true", "必须末节点有 END", "必须恰好是某个单词"],
      answerIndex: 0,
      explanation: "前缀查询只关心是否存在以该前缀开头的单词，路径存在即可。"
    },
    {
      question: "Trie 中 END 标记应该放在？",
      options: ["单词最后一个字符的节点", "根节点", "每个经过的节点"],
      answerIndex: 0,
      explanation: "END 表示完整单词结束，只能放在末节点；中间节点只是前缀。"
    },
    {
      question: "插入与查询的时间复杂度是？",
      options: ["O(L)，L 为单词或前缀长度", "O(n log n)", "O(1) 与长度无关"],
      answerIndex: 0,
      explanation: "每步沿一个字符边下降，代价与串长成正比；哈希集合的前缀查询则要额外扫描单词。"
    }
  ],

  relatedProblems: [
    { id: "lc0207", reason: "课程表同样用图/树的分层遍历判断依赖关系，只是边来自先修对。" },
    { id: "lc0200", reason: "岛屿数量的网格连通块遍历与 Trie 的逐字符路径遍历都强调“访问标记”。" }
  ],

  relatedTopicIds: ["13-union-find-trie"]
};

export default PROBLEM_DATA;
