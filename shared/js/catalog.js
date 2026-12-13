/* ==========================================================================
   catalog.js — 16 大专题元数据注册表
   - PHASES: 4 个学习阶段
   - TOPICS_CATALOG: 长度 16 的有序专题数组
   href 统一使用“相对仓库根目录”的路径，例如 "topics/01-complexity.html"。
   页面中必须通过显式 basePath 拼接：`${basePath}/${topic.href}`。
   ========================================================================== */

/**
 * 4 个学习阶段。
 * range 为展示区间，startOrder / endOrder 为专题 order 的闭区间。
 */
export const PHASES = [
  {
    id: 1,
    key: "foundation",
    title: "基础内功",
    range: "01~06",
    startOrder: 1,
    endOrder: 6,
    description: "复杂度分析、数组双指针、链表、栈队列、单调栈与哈希表。",
  },
  {
    id: 2,
    key: "search-sort-tree",
    title: "查找排序与树堆",
    range: "07~10",
    startOrder: 7,
    endOrder: 10,
    description: "二分查找、经典排序、二叉树与二叉搜索树、堆与优先队列。",
  },
  {
    id: 3,
    key: "graph",
    title: "图论与并查集Trie",
    range: "11~13",
    startOrder: 11,
    endOrder: 13,
    description: "BFS/DFS 与拓扑排序、最短路与最小生成树、并查集与 Trie。",
  },
  {
    id: 4,
    key: "search-dp",
    title: "搜索贪心与DP",
    range: "14~16",
    startOrder: 14,
    endOrder: 16,
    description: "回溯与剪枝、贪心区间调度、动态规划从记忆化到填表。",
  },
];

/**
 * @typedef {Object} TopicMeta
 * @property {string} id
 * @property {number} order
 * @property {string} slug
 * @property {string} title
 * @property {string} subtitle
 * @property {number} phase
 * @property {string} category
 * @property {"基础"|"核心"|"进阶"} level
 * @property {string} estimatedTime
 * @property {string[]} prerequisites
 * @property {string[]} tags
 * @property {string} href
 */

/** @type {TopicMeta[]} */
export const TOPICS_CATALOG = [
  {
    id: "01-complexity",
    order: 1,
    slug: "complexity",
    title: "时间与空间复杂度",
    subtitle: "用增长曲线和真实步骤数，看懂代码到底快在哪、慢在哪",
    phase: 1,
    category: "复杂度分析",
    level: "基础",
    estimatedTime: "40 分钟",
    prerequisites: [],
    tags: ["大 O 记法", "增长曲线", "均摊分析", "递归栈"],
    href: "topics/01-complexity.html",
  },
  {
    id: "02-array-two-pointers",
    order: 2,
    slug: "array-two-pointers",
    title: "数组、双指针与滑动窗口",
    subtitle: "把 O(n²) 暴力枚举降维成 O(n) 线性扫描的利器",
    phase: 1,
    category: "数组与字符串",
    level: "基础",
    estimatedTime: "50 分钟",
    prerequisites: ["01-complexity"],
    tags: ["对撞指针", "快慢指针", "滑动窗口", "原地修改"],
    href: "topics/02-array-two-pointers.html",
  },
  {
    id: "03-linked-list",
    order: 3,
    slug: "linked-list",
    title: "链表操作与指针技巧",
    subtitle: "像顺着寻宝线索找下一站：只改指针，不搬动节点",
    phase: 1,
    category: "链表",
    level: "基础",
    estimatedTime: "45 分钟",
    prerequisites: ["01-complexity"],
    tags: ["虚拟头节点", "反转链表", "快慢指针", "判环"],
    href: "topics/03-linked-list.html",
  },
  {
    id: "04-stack-queue",
    order: 4,
    slug: "stack-queue",
    title: "栈与队列",
    subtitle: "叠盘子的后进先出 vs 食堂排队的先进先出，两种最朴素的秩序",
    phase: 1,
    category: "栈与队列",
    level: "基础",
    estimatedTime: "45 分钟",
    prerequisites: ["01-complexity"],
    tags: ["LIFO", "FIFO", "括号匹配", "循环队列"],
    href: "topics/04-stack-queue.html",
  },
  {
    id: "05-monotonic-stack",
    order: 5,
    slug: "monotonic-stack",
    title: "单调栈与单调队列",
    subtitle: "让被挡住的矮个子提前出局，一次扫描找到下一个更大元素",
    phase: 1,
    category: "栈与队列",
    level: "核心",
    estimatedTime: "55 分钟",
    prerequisites: ["04-stack-queue"],
    tags: ["下一个更大元素", "单调性", "双端队列", "柱状图"],
    href: "topics/05-monotonic-stack.html",
  },
  {
    id: "06-hash-table",
    order: 6,
    slug: "hash-table",
    title: "哈希表与查表降维",
    subtitle: "用空间换时间：把逐个查找变成按名字直接取档案",
    phase: 1,
    category: "哈希与查找",
    level: "基础",
    estimatedTime: "40 分钟",
    prerequisites: ["01-complexity"],
    tags: ["哈希函数", "冲突处理", "两数之和", "集合去重"],
    href: "topics/06-hash-table.html",
  },
  {
    id: "07-binary-search",
    order: 7,
    slug: "binary-search",
    title: "二分查找与边界不变量",
    subtitle: "像猜价格一样每次砍掉一半，把查找压到 O(log n)",
    phase: 2,
    category: "查找与排序",
    level: "核心",
    estimatedTime: "50 分钟",
    prerequisites: ["01-complexity", "02-array-two-pointers"],
    tags: ["循环不变量", "左右边界", "旋转数组", "O(log n)"],
    href: "topics/07-binary-search.html",
  },
  {
    id: "08-sorting",
    order: 8,
    slug: "sorting",
    title: "经典排序算法家族",
    subtitle: "从插入、快排到归并，理解每种排序的取舍与稳定性",
    phase: 2,
    category: "查找与排序",
    level: "核心",
    estimatedTime: "65 分钟",
    prerequisites: ["01-complexity", "07-binary-search"],
    tags: ["插入排序", "快速排序", "归并排序", "稳定性"],
    href: "topics/08-sorting.html",
  },
  {
    id: "09-binary-tree",
    order: 9,
    slug: "binary-tree",
    title: "二叉树与二叉搜索树",
    subtitle: "像公司组织架构一样分层：递归、遍历与 BST 的有序性",
    phase: 2,
    category: "树与堆",
    level: "核心",
    estimatedTime: "60 分钟",
    prerequisites: ["03-linked-list"],
    tags: ["前中后序", "层序遍历", "BST", "递归"],
    href: "topics/09-binary-tree.html",
  },
  {
    id: "10-heap",
    order: 10,
    slug: "heap",
    title: "堆与优先队列",
    subtitle: "急诊室按危重程度插队：用完全二叉树维护最值",
    phase: 2,
    category: "树与堆",
    level: "核心",
    estimatedTime: "50 分钟",
    prerequisites: ["09-binary-tree"],
    tags: ["大顶堆", "小顶堆", "上浮下沉", "Top K"],
    href: "topics/10-heap.html",
  },
  {
    id: "11-graph-traversal",
    order: 11,
    slug: "graph-traversal",
    title: "图论基础、BFS/DFS 与拓扑排序",
    subtitle: "水波一圈圈扩散 vs 迷宫一条路走到底，两种图遍历直觉",
    phase: 3,
    category: "图论",
    level: "核心",
    estimatedTime: "65 分钟",
    prerequisites: ["04-stack-queue", "09-binary-tree"],
    tags: ["邻接表", "BFS", "DFS", "拓扑排序"],
    href: "topics/11-graph-traversal.html",
  },
  {
    id: "12-graph-advanced",
    order: 12,
    slug: "graph-advanced",
    title: "最短路 Dijkstra 与最小生成树",
    subtitle: "像导航软件一样逐步确定最短路径，用最小代价连通整张图",
    phase: 3,
    category: "图论",
    level: "进阶",
    estimatedTime: "70 分钟",
    prerequisites: ["11-graph-traversal", "10-heap"],
    tags: ["Dijkstra", "Kruskal", "松弛", "优先队列"],
    href: "topics/12-graph-advanced.html",
  },
  {
    id: "13-union-find-trie",
    order: 13,
    slug: "union-find-trie",
    title: "并查集与前缀树 Trie",
    subtitle: "认大哥找掌门人 vs 按字母前缀查词典，两种高频结构",
    phase: 3,
    category: "高级数据结构",
    level: "进阶",
    estimatedTime: "55 分钟",
    prerequisites: ["11-graph-traversal"],
    tags: ["路径压缩", "按秩合并", "前缀树", "字符串查找"],
    href: "topics/13-union-find-trie.html",
  },
  {
    id: "14-backtracking",
    order: 14,
    slug: "backtracking",
    title: "回溯算法与决策树剪枝",
    subtitle: "走分叉路口试错，走不通就退回上一步擦掉脚印",
    phase: 4,
    category: "搜索与剪枝",
    level: "进阶",
    estimatedTime: "65 分钟",
    prerequisites: ["09-binary-tree"],
    tags: ["决策树", "全排列", "剪枝", "N 皇后"],
    href: "topics/14-backtracking.html",
  },
  {
    id: "15-greedy-intervals",
    order: 15,
    slug: "greedy-intervals",
    title: "贪心策略与区间调度",
    subtitle: "优先选结束最早的会议，用局部最优换取全局最多",
    phase: 4,
    category: "贪心与区间",
    level: "核心",
    estimatedTime: "55 分钟",
    prerequisites: ["08-sorting"],
    tags: ["区间合并", "跳跃游戏", "排序后贪心", "覆盖范围"],
    href: "topics/15-greedy-intervals.html",
  },
  {
    id: "16-dp",
    order: 16,
    slug: "dp",
    title: "动态规划：从记忆化到填表",
    subtitle: "把小问题的答案记在本子上，用状态转移一步步推出大问题",
    phase: 4,
    category: "动态规划",
    level: "进阶",
    estimatedTime: "75 分钟",
    prerequisites: ["14-backtracking", "15-greedy-intervals"],
    tags: ["记忆化", "状态转移", "0-1 背包", "编辑距离"],
    href: "topics/16-dp.html",
  },
];

/**
 * 按 id（也兼容传入 order 数字）查找专题。
 * @param {string|number} id
 * @returns {TopicMeta|null}
 */
export function getTopicById(id) {
  if (id === null || id === undefined) return null;

  if (typeof id === "number") {
    return TOPICS_CATALOG.find((topic) => topic.order === id) || null;
  }

  return TOPICS_CATALOG.find((topic) => topic.id === String(id)) || null;
}

/**
 * 获取相邻专题（用于“上一题 / 下一题”导航）。
 * @param {string|number} id
 * @returns {{ prev: TopicMeta|null, next: TopicMeta|null }}
 */
export function getAdjacentTopics(id) {
  const topic = getTopicById(id);
  if (!topic) return { prev: null, next: null };

  const index = TOPICS_CATALOG.indexOf(topic);
  return {
    prev: index > 0 ? TOPICS_CATALOG[index - 1] : null,
    next: index < TOPICS_CATALOG.length - 1 ? TOPICS_CATALOG[index + 1] : null,
  };
}
