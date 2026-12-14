/* ==========================================================================
   hot100-catalog.js — LeetCode Hot 100 元数据注册表
   - 严格遵循 HOT100_SPEC.md 第 4.1~4.19 节权威清单与第 5.1 节数据契约
   - 17 个分类（HOT100_CATEGORIES）、4 个训练轮次（HOT100_ROUNDS）
   - 100 道有序题目（HOT100_CATALOG），order 1~100 连续、id 唯一
   - 纯 ES Module，零外部依赖；所有 URL 均为显式相对路径
   ========================================================================== */

/** 现有 16 专题的稳定 ID（取自 shared/js/catalog.js 的 TOPICS_CATALOG）。 */
const T = Object.freeze({
  1: "01-complexity",
  2: "02-array-two-pointers",
  3: "03-linked-list",
  4: "04-stack-queue",
  5: "05-monotonic-stack",
  6: "06-hash-table",
  7: "07-binary-search",
  8: "08-sorting",
  9: "09-binary-tree",
  10: "10-heap",
  11: "11-graph-traversal",
  12: "12-graph-advanced",
  13: "13-union-find-trie",
  14: "14-backtracking",
  15: "15-greedy-intervals",
  16: "16-dp",
});

/**
 * 17 个分类。题数与 order 闭区间严格按 Spec 4.1；
 * relatedTopicIds 为第 4.1 节“主要关联专题”映射到现有 16 专题 ID。
 * @typedef {Object} Hot100Category
 */
export const HOT100_CATEGORIES = Object.freeze([
  {
    id: "hash",
    order: 1,
    title: "哈希",
    description: "用哈希表与集合把查找降到 O(1)，先查后插解决配对、分组与去重问题。",
    range: "1~3",
    startOrder: 1,
    endOrder: 3,
    roundId: "R1",
    relatedTopicIds: [T[6]],
  },
  {
    id: "two-pointers",
    order: 2,
    title: "双指针",
    description: "对撞、快慢与左右挡板，把暴力两两枚举压成一次线性扫描。",
    range: "4~7",
    startOrder: 4,
    endOrder: 7,
    roundId: "R1",
    relatedTopicIds: [T[2]],
  },
  {
    id: "sliding-window",
    order: 3,
    title: "滑动窗口",
    description: "伸缩尺维护合法区间，右扩左缩在 O(n) 内找到最长或最短子串。",
    range: "8~9",
    startOrder: 8,
    endOrder: 9,
    roundId: "R1",
    relatedTopicIds: [T[2]],
  },
  {
    id: "substring",
    order: 4,
    title: "子串",
    description: "前缀和差值、need/window 计数与定长窗口，处理子数组与字符串匹配。",
    range: "10~12",
    startOrder: 10,
    endOrder: 12,
    roundId: "R1",
    relatedTopicIds: [T[2], T[5], T[6]],
  },
  {
    id: "array",
    order: 5,
    title: "普通数组",
    description: "原地分区、前后辅助行与三次反转，玩转下标与数值的对应关系。",
    range: "13~17",
    startOrder: 13,
    endOrder: 17,
    roundId: "R1",
    relatedTopicIds: [T[2], T[6], T[15]],
  },
  {
    id: "matrix",
    order: 6,
    title: "矩阵",
    description: "层边界、螺旋路径、四格旋转环与右上淘汰，系统攻克二维网格。",
    range: "18~21",
    startOrder: 18,
    endOrder: 21,
    roundId: "R1",
    relatedTopicIds: [T[11], T[16]],
  },
  {
    id: "linked-list",
    order: 7,
    title: "链表",
    description: "dummy 节点、断链重连、快慢指针与跨节点弧线，只改指针不搬节点。",
    range: "22~35",
    startOrder: 22,
    endOrder: 35,
    roundId: "R2",
    relatedTopicIds: [T[3], T[4], T[10]],
  },
  {
    id: "binary-tree",
    order: 8,
    title: "二叉树",
    description: "递归遍历、层序 BFS、后序返回与 BST 上下界，树形结构全面覆盖。",
    range: "36~50",
    startOrder: 36,
    endOrder: 50,
    roundId: "R2",
    relatedTopicIds: [T[9], T[14]],
  },
  {
    id: "graph",
    order: 9,
    title: "图论",
    description: "网格染色波纹、多源 BFS、入度徽章与 Trie 字符边，掌握图与前缀树。",
    range: "51~54",
    startOrder: 51,
    endOrder: 54,
    roundId: "R3",
    relatedTopicIds: [T[11], T[13]],
  },
  {
    id: "backtracking",
    order: 10,
    title: "回溯",
    description: "动态生长决策树，选与撤销配对，配合剪枝枚举所有可行解。",
    range: "55~62",
    startOrder: 55,
    endOrder: 62,
    roundId: "R3",
    relatedTopicIds: [T[14], T[9]],
  },
  {
    id: "binary-search",
    order: 11,
    title: "二分查找",
    description: "区间不变量、淘汰半区与双数组分割线，把查找与边界问题压到 O(log n)。",
    range: "63~68",
    startOrder: 63,
    endOrder: 68,
    roundId: "R3",
    relatedTopicIds: [T[7]],
  },
  {
    id: "stack",
    order: 12,
    title: "栈",
    description: "U 型容器、单调性淘汰与下标辅助行，处理括号、温度与柱形边界。",
    range: "69~73",
    startOrder: 69,
    endOrder: 73,
    roundId: "R3",
    relatedTopicIds: [T[4], T[5]],
  },
  {
    id: "heap",
    order: 13,
    title: "堆",
    description: "完全二叉树与数组下标联动，用大小堆解决 Top K 与动态中位数。",
    range: "74~76",
    startOrder: 74,
    endOrder: 76,
    roundId: "R3",
    relatedTopicIds: [T[10]],
  },
  {
    id: "greedy",
    order: 14,
    title: "贪心算法",
    description: "覆盖条、跳跃层级与最后出现位置，用局部最优换取全局最优。",
    range: "77~80",
    startOrder: 77,
    endOrder: 80,
    roundId: "R4",
    relatedTopicIds: [T[15]],
  },
  {
    id: "dp",
    order: 15,
    title: "动态规划",
    description: "一维 dp 状态行、来源箭头与滚动压缩，从记忆化走向填表。",
    range: "81~90",
    startOrder: 81,
    endOrder: 90,
    roundId: "R4",
    relatedTopicIds: [T[16]],
  },
  {
    id: "multi-dp",
    order: 16,
    title: "多维动态规划",
    description: "二维表依赖箭头、操作来源三色与最优路径回溯，攻克多维状态。",
    range: "91~95",
    startOrder: 91,
    endOrder: 95,
    roundId: "R4",
    relatedTopicIds: [T[16]],
  },
  {
    id: "tricks",
    order: 17,
    title: "技巧",
    description: "异或位表、摩尔投票、荷兰三旗与隐式链表环，收拢高频巧解。",
    range: "96~100",
    startOrder: 96,
    endOrder: 100,
    roundId: "R4",
    relatedTopicIds: [T[1], T[2], T[7], T[8]],
  },
]);

/**
 * 4 个训练轮次。题数：R1=21、R2=29、R3=26、R4=24，合计 100。
 */
export const HOT100_ROUNDS = Object.freeze([
  {
    id: "R1",
    title: "线性与矩阵",
    range: "1~21",
    categoryIds: ["hash", "two-pointers", "sliding-window", "substring", "array", "matrix"],
    description: "从哈希查表到双指针、滑动窗口、子数组与矩阵，建立线性扫描与二维网格的第一直觉。",
  },
  {
    id: "R2",
    title: "结构与遍历",
    range: "22~50",
    categoryIds: ["linked-list", "binary-tree"],
    description: "链表与二叉树两大指针结构：断链重连、递归遍历、层序 BFS 与 BST 有序性。",
  },
  {
    id: "R3",
    title: "搜索与决策",
    range: "51~76",
    categoryIds: ["graph", "backtracking", "binary-search", "stack", "heap"],
    description: "图遍历、回溯剪枝、二分边界、单调栈与堆，用搜索与数据结构做最优决策。",
  },
  {
    id: "R4",
    title: "DP、贪心与技巧",
    range: "77~100",
    categoryIds: ["greedy", "dp", "multi-dp", "tricks"],
    description: "贪心策略、一维与多维动态规划，以及异或、投票、荷兰旗等高频巧解。",
  },
]);

/**
 * 组装单题元数据，自动计算三种 URL/dataFile，避免手写路径出错。
 */
function problem(
  id,
  number,
  order,
  title,
  categoryId,
  roundId,
  difficulty,
  estimatedTime,
  signals,
  tags,
  relatedTopicIds,
  primaryVisualizer,
  secondaryVisualizers,
  sceneCount
) {
  return {
    id,
    number,
    order,
    title,
    categoryId,
    roundId,
    difficulty,
    estimatedTime,
    signals,
    tags,
    relatedTopicIds,
    primaryVisualizer,
    secondaryVisualizers,
    sceneCount,
    hrefRoot: `hot100/problem.html?id=${id}`,
    hrefHot: `problem.html?id=${id}`,
    dataFile: `hot100/data/${id}.js`,
  };
}

/**
 * HOT100_CATALOG：100 道有序题目，order 1~100 连续，id 唯一。
 * 标题、难度与第 4 节逐题表完全一致；可视化分配取自各分类表。
 */
export const HOT100_CATALOG = Object.freeze([
  /* 分类 1：哈希（order 1~3） */
  problem("lc0001", 1, 1, "两数之和", "hash", "R1", "简单", "20~35 分钟", ["两个数和为目标", "找互补搭档", "一次遍历", "空间换时间"], ["哈希表", "数组", "查找", "补数"], [T[6]], "hash-map", ["array"], 2),
  problem("lc0049", 49, 2, "字母异位词分组", "hash", "R1", "中等", "30~50 分钟", ["字母相同顺序不同", "按特征归类", "标准化键", "分组计数"], ["哈希表", "字符串", "排序", "计数"], [T[6]], "hash-map", ["array"], 2),
  problem("lc0128", 128, 3, "最长连续序列", "hash", "R1", "中等", "30~50 分钟", ["无序找连续", "集合去重", "只从起点扩张", "前驱判定"], ["哈希表", "集合", "序列", "去重"], [T[6]], "hash-map", ["interval-timeline"], 2),

  /* 分类 2：双指针（order 4~7） */
  problem("lc0283", 283, 4, "移动零", "two-pointers", "R1", "简单", "20~35 分钟", ["原地调整", "保持相对顺序", "非零前移", "覆盖写法"], ["数组", "双指针", "原地修改"], [T[2]], "array", ["array"], 2),
  problem("lc0011", 11, 5, "盛最多水的容器", "two-pointers", "R1", "中等", "30~50 分钟", ["两点夹逼", "短板限制", "面积计算", "向中间收缩"], ["数组", "双指针", "贪心"], [T[2]], "array", ["interval-timeline"], 2),
  problem("lc0015", 15, 6, "三数之和", "two-pointers", "R1", "中等", "30~50 分钟", ["三数定和", "排序后夹逼", "重复去重", "固定一个数"], ["数组", "双指针", "排序", "去重"], [T[2]], "array", ["interval-timeline"], 2),
  problem("lc0042", 42, 7, "接雨水", "two-pointers", "R1", "困难", "50~80 分钟", ["按柱接水", "左右最高", "单调栈", "逐柱计算"], ["数组", "双指针", "单调栈", "动态规划"], [T[2]], "array", ["stack-queue", "partition-search"], 3),

  /* 分类 3：滑动窗口（order 8~9） */
  problem("lc0003", 3, 8, "无重复字符的最长子串", "sliding-window", "R1", "中等", "30~50 分钟", ["最长无重复", "伸缩窗口", "右扩左缩", "字符去重"], ["滑动窗口", "哈希表", "字符串"], [T[2]], "array", ["hash-map"], 2),
  problem("lc0438", 438, 9, "找到字符串中所有字母异位词", "sliding-window", "R1", "中等", "30~50 分钟", ["定长窗口", "字母计数一致", "一进一出", "找所有位置"], ["滑动窗口", "哈希表", "字符串"], [T[2]], "array", ["hash-map"], 2),

  /* 分类 4：子串（order 10~12） */
  problem("lc0560", 560, 10, "和为 K 的子数组", "substring", "R1", "中等", "30~50 分钟", ["子数组求和", "前缀和差值", "含负数", "哈希表计数"], ["哈希表", "前缀和", "子数组"], [T[2], T[6]], "hash-map", ["line-chart"], 2),
  problem("lc0239", 239, 11, "滑动窗口最大值", "substring", "R1", "困难", "50~80 分钟", ["窗口最大值", "单调队列", "队头淘汰", "越界下标"], ["单调队列", "滑动窗口", "数组"], [T[2], T[5], T[6]], "stack-queue", ["array"], 3),
  problem("lc0076", 76, 12, "最小覆盖子串", "substring", "R1", "困难", "50~80 分钟", ["最短覆盖", "need 与 window", "右扩左缩", "更新答案"], ["滑动窗口", "哈希表", "字符串"], [T[2], T[6]], "array", ["hash-map"], 3),

  /* 分类 5：普通数组（order 13~17） */
  problem("lc0053", 53, 13, "最大子数组和", "array", "R1", "中等", "30~50 分钟", ["连续子和最大", "累加或重来", "Kadane 算法", "折线谷底"], ["动态规划", "数组", "Kadane"], [T[2], T[6]], "array", ["line-chart"], 2),
  problem("lc0056", 56, 14, "合并区间", "array", "R1", "中等", "30~50 分钟", ["区间重叠", "排序后合并", "右端取最大", "原地压缩"], ["区间", "排序", "数组"], [T[2], T[15]], "interval-timeline", ["array"], 2),
  problem("lc0189", 189, 15, "轮转数组", "array", "R1", "中等", "30~50 分钟", ["整体轮转", "三次反转", "右移 k", "原地修改"], ["数组", "反转", "原地修改"], [T[2]], "array", ["array"], 2),
  problem("lc0238", 238, 16, "除自身以外数组的乘积", "array", "R1", "中等", "30~50 分钟", ["自身除外乘积", "前缀后缀积", "禁用除法", "零值边界"], ["数组", "前缀和", "乘积"], [T[2], T[6]], "array", ["hash-map"], 2),
  problem("lc0041", 41, 17, "缺失的第一个正数", "array", "R1", "困难", "50~80 分钟", ["原地置换", "答案在 1 到 n+1", "鸽巢原理", "下标对应"], ["数组", "原地修改", "哈希"], [T[2], T[6]], "array", ["partition-search"], 3),

  /* 分类 6：矩阵（order 18~21） */
  problem("lc0073", 73, 18, "矩阵置零", "matrix", "R1", "中等", "30~50 分钟", ["遇到零整行整列清零", "首行首列标记", "O(1) 空间", "两遍扫描"], ["矩阵", "数组", "原地修改"], [T[11]], "matrix-grid", ["hash-map"], 2),
  problem("lc0054", 54, 19, "螺旋矩阵", "matrix", "R1", "中等", "30~50 分钟", ["螺旋顺序", "四边界收缩", "逐层遍历", "按层输出"], ["矩阵", "模拟", "数组"], [T[11]], "matrix-grid", ["interval-timeline"], 2),
  problem("lc0048", 48, 20, "旋转图像", "matrix", "R1", "中等", "30~50 分钟", ["原地旋转", "转置加翻转", "四格环交换", "九十度"], ["矩阵", "原地修改", "标记法"], [T[11]], "matrix-grid", ["array"], 2),
  problem("lc0240", 240, 21, "搜索二维矩阵 II", "matrix", "R1", "中等", "30~50 分钟", ["右上起点", "淘汰行或列", "行列有序", "线性搜索"], ["矩阵", "二分查找", "搜索"], [T[11]], "matrix-grid", ["partition-search"], 2),

  /* 分类 7：链表（order 22~35） */
  problem("lc0160", 160, 22, "相交链表", "linked-list", "R2", "简单", "20~35 分钟", ["两链表交点", "双指针换轨", "路径等长", "先算长度"], ["链表", "双指针", "路径长度"], [T[3]], "linked-list", ["interval-timeline"], 2),
  problem("lc0206", 206, 23, "反转链表", "linked-list", "R2", "简单", "20~35 分钟", ["next 改指", "prev/curr/next", "断链重连", "递归或迭代"], ["链表", "递归", "迭代"], [T[3]], "linked-list", ["stack-queue"], 2),
  problem("lc0234", 234, 24, "回文链表", "linked-list", "R2", "简单", "20~35 分钟", ["快慢指针找中点", "反转后半", "逐位比较", "恢复结构"], ["链表", "双指针", "回文"], [T[3]], "linked-list", ["array"], 2),
  problem("lc0141", 141, 25, "环形链表", "linked-list", "R2", "简单", "20~35 分钟", ["判断有环", "快慢指针", "Set 判重", "追及问题"], ["链表", "双指针", "哈希"], [T[3]], "linked-list", ["hash-map"], 2),
  problem("lc0142", 142, 26, "环形链表 II", "linked-list", "R2", "中等", "30~50 分钟", ["找入环点", "相遇点等式", "两阶段", "快慢指针"], ["链表", "双指针", "环检测"], [T[3]], "linked-list", ["interval-timeline"], 2),
  problem("lc0021", 21, 27, "合并两个有序链表", "linked-list", "R2", "简单", "20~35 分钟", ["合并有序链", "dummy 节点", "尾指针拼接", "递归写法"], ["链表", "递归", "双指针"], [T[3]], "linked-list", ["stack-queue"], 2),
  problem("lc0002", 2, 28, "两数相加", "linked-list", "R2", "中等", "30~50 分钟", ["逐位相加", "进位 carry", "链表倒序", "dummy 节点"], ["链表", "数学", "进位"], [T[3]], "linked-list", ["array"], 2),
  problem("lc0019", 19, 29, "删除链表的倒数第 N 个结点", "linked-list", "R2", "中等", "30~50 分钟", ["倒数第 N", "fast 先走 N 步", "dummy 防删头", "一次遍历"], ["链表", "双指针", "倒数节点"], [T[3]], "linked-list", ["interval-timeline"], 2),
  problem("lc0024", 24, 30, "两两交换链表中的节点", "linked-list", "R2", "中等", "30~50 分钟", ["两两反转", "四指针重连", "dummy 节点", "递归写法"], ["链表", "递归", "节点交换"], [T[3]], "linked-list", ["array"], 2),
  problem("lc0025", 25, 31, "K 个一组翻转链表", "linked-list", "R2", "困难", "50~80 分钟", ["按 K 分组", "组内反转", "组间拼接", "不足 K 保留"], ["链表", "递归", "反转"], [T[3], T[4]], "linked-list", ["stack-queue", "interval-timeline"], 3),
  problem("lc0138", 138, 32, "随机链表的复制", "linked-list", "R2", "中等", "30~50 分钟", ["复制带 random", "哈希表映射", "交错克隆", "跨节点弧线"], ["链表", "哈希表", "克隆"], [T[3], T[6]], "hybrid-structure", ["linked-list", "hash-map"], 2),
  problem("lc0148", 148, 33, "排序链表", "linked-list", "R2", "中等", "30~50 分钟", ["链表排序", "归并", "快慢指针拆中", "自底向上"], ["链表", "排序", "归并"], [T[3]], "linked-list", ["interval-timeline"], 2),
  problem("lc0023", 23, 34, "合并 K 个升序链表", "linked-list", "R2", "困难", "50~80 分钟", ["K 路合并", "小顶堆", "分治归并", "优先队列"], ["链表", "堆", "分治", "优先队列"], [T[3], T[10]], "hybrid-structure", ["linked-list", "tree"], 3),
  problem("lc0146", 146, 35, "LRU 缓存", "linked-list", "R2", "中等", "30~50 分钟", ["最近最少使用", "哈希定位", "双向链表", "容量淘汰"], ["哈希表", "链表", "设计"], [T[3], T[6]], "hybrid-structure", ["linked-list", "hash-map"], 2),

  /* 分类 8：二叉树（order 36~50） */
  problem("lc0094", 94, 36, "二叉树的中序遍历", "binary-tree", "R2", "简单", "20~35 分钟", ["左根右", "递归遍历", "迭代栈", "经过时机"], ["二叉树", "递归", "栈"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0104", 104, 37, "二叉树的最大深度", "binary-tree", "R2", "简单", "20~35 分钟", ["最大深度", "后序返回高度", "层序 BFS", "高度徽章"], ["二叉树", "递归", "BFS"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0226", 226, 38, "翻转二叉树", "binary-tree", "R2", "简单", "20~35 分钟", ["左右子树交换", "递归翻转", "前后对比", "自底向上"], ["二叉树", "递归", "树翻转"], [T[9]], "tree", ["array"], 2),
  problem("lc0101", 101, 39, "对称二叉树", "binary-tree", "R2", "简单", "20~35 分钟", ["镜像对称", "成对比较", "递归或队列", "内外侧对应"], ["二叉树", "递归", "双指针"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0543", 543, 40, "二叉树的直径", "binary-tree", "R2", "简单", "20~35 分钟", ["最长路径", "左高加右高", "后序更新全局", "拐弯路径"], ["二叉树", "递归", "路径"], [T[9]], "tree", ["line-chart"], 2),
  problem("lc0102", 102, 41, "二叉树的层序遍历", "binary-tree", "R2", "中等", "30~50 分钟", ["按层输出", "队列层边界", "BFS 波纹", "层号拖动"], ["二叉树", "BFS", "队列"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0108", 108, 42, "将有序数组转换为二叉搜索树", "binary-tree", "R2", "简单", "20~35 分钟", ["有序数组建树", "中点作根", "递归分割", "平衡性"], ["二叉树", "BST", "递归"], [T[9], T[7]], "partition-search", ["tree"], 2),
  problem("lc0098", 98, 43, "验证二叉搜索树", "binary-tree", "R2", "中等", "30~50 分钟", ["BST 合法性", "上下界", "中序有序", "反例树"], ["二叉树", "BST", "递归"], [T[9]], "tree", ["interval-timeline"], 2),
  problem("lc0230", 230, 44, "二叉搜索树中第 K 小的元素", "binary-tree", "R2", "中等", "30~50 分钟", ["第 K 小", "中序序列", "提前终止", "计数徽章"], ["二叉树", "BST", "中序遍历"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0199", 199, 45, "二叉树的右视图", "binary-tree", "R2", "中等", "30~50 分钟", ["每层最右", "BFS 层末", "DFS 深度优先", "右视图"], ["二叉树", "BFS", "DFS"], [T[9]], "tree", ["stack-queue"], 2),
  problem("lc0114", 114, 46, "二叉树展开为链表", "binary-tree", "R2", "中等", "30~50 分钟", ["前序展开", "前驱拼接", "原地改指针", "递归或迭代"], ["二叉树", "链表", "递归"], [T[9], T[3]], "tree", ["hybrid-structure"], 2),
  problem("lc0105", 105, 47, "从前序与中序遍历序列构造二叉树", "binary-tree", "R2", "中等", "30~50 分钟", ["前序定根", "中序分割", "区间下标", "递归建树"], ["二叉树", "递归", "构造"], [T[9]], "partition-search", ["tree"], 2),
  problem("lc0437", 437, 48, "路径总和 III", "binary-tree", "R2", "中等", "30~50 分钟", ["路径和为目标", "前缀和差值", "祖先回滚", "暴力起点"], ["二叉树", "前缀和", "哈希表"], [T[9], T[6]], "tree", ["hash-map", "line-chart"], 2),
  problem("lc0236", 236, 49, "二叉树的最近公共祖先", "binary-tree", "R2", "中等", "30~50 分钟", ["最近公共祖先", "后序返回", "左右命中", "祖先集合"], ["二叉树", "递归", "LCA"], [T[9]], "tree", ["hash-map"], 2),
  problem("lc0124", 124, 50, "二叉树中的最大路径和", "binary-tree", "R2", "困难", "50~80 分钟", ["最大路径和", "拐弯路径", "负数剪枝", "向父贡献直链"], ["二叉树", "递归", "路径", "动态规划"], [T[9]], "tree", ["line-chart", "stack-queue"], 3),

  /* 分类 9：图论（order 51~54） */
  problem("lc0200", 200, 51, "岛屿数量", "graph", "R3", "中等", "30~50 分钟", ["网格连通块", "染色淹没", "DFS 或 BFS", "四方向"], ["图论", "网格", "DFS", "BFS"], [T[11]], "graph", ["stack-queue"], 2),
  problem("lc0994", 994, 52, "腐烂的橘子", "graph", "R3", "中等", "30~50 分钟", ["多源 BFS", "分钟分层", "队列批次", "不可达反例"], ["图论", "BFS", "网格"], [T[11]], "graph", ["stack-queue"], 2),
  problem("lc0207", 207, 53, "课程表", "graph", "R3", "中等", "30~50 分钟", ["先修依赖", "拓扑排序", "入度为零", "三色环检测"], ["图论", "拓扑排序", "BFS", "DFS"], [T[11]], "graph", ["hash-map"], 2),
  problem("lc0208", 208, 54, "实现 Trie (前缀树)", "graph", "R3", "中等", "30~50 分钟", ["前缀匹配", "字符边", "isEnd 标记", "插入查找前缀"], ["Trie", "树", "字符串"], [T[13]], "tree", ["hash-map"], 2),

  /* 分类 10：回溯（order 55~62） */
  problem("lc0046", 46, 55, "全排列", "backtracking", "R3", "中等", "30~50 分钟", ["所有排列", "used 标记", "选择撤销", "决策树"], ["回溯", "递归", "排列"], [T[14]], "tree", ["array"], 2),
  problem("lc0078", 78, 56, "子集", "backtracking", "R3", "中等", "30~50 分钟", ["所有子集", "选或不选", "startIndex 枚举", "节点即答案"], ["回溯", "递归", "子集"], [T[14]], "tree", ["array"], 2),
  problem("lc0017", 17, 57, "电话号码的字母组合", "backtracking", "R3", "中等", "30~50 分钟", ["数字映射字母", "组合枚举", "路径拼接", "递归或队列"], ["回溯", "哈希表", "字符串"], [T[14]], "tree", ["hash-map"], 2),
  problem("lc0039", 39, 58, "组合总和", "backtracking", "R3", "中等", "30~50 分钟", ["和为 target", "可重复选", "startIndex 不回头", "remain 剪枝"], ["回溯", "剪枝", "组合"], [T[14]], "tree", ["line-chart"], 2),
  problem("lc0022", 22, 59, "括号生成", "backtracking", "R3", "中等", "30~50 分钟", ["合法括号", "left/right 计数", "合法分支", "剪枝"], ["回溯", "递归", "字符串"], [T[14]], "tree", ["stack-queue"], 2),
  problem("lc0079", 79, 60, "单词搜索", "backtracking", "R3", "中等", "30~50 分钟", ["网格找词", "四方向试探", "visited 回退", "起点枚举"], ["回溯", "网格", "DFS"], [T[14]], "matrix-grid", ["tree"], 2),
  problem("lc0131", 131, 61, "分割回文串", "backtracking", "R3", "中等", "30~50 分钟", ["分割回文", "回文判定", "DP 预处理", "剪枝"], ["回溯", "动态规划", "字符串"], [T[14], T[16]], "tree", ["matrix-dp"], 2),
  problem("lc0051", 51, 62, "N 皇后", "backtracking", "R3", "困难", "50~80 分钟", ["N 皇后摆放", "列与对角线冲突", "位运算剪枝", "逐行回溯"], ["回溯", "剪枝", "位运算"], [T[14]], "graph", ["tree", "hash-map"], 3),

  /* 分类 11：二分查找（order 63~68） */
  problem("lc0035", 35, 63, "搜索插入位置", "binary-search", "R3", "简单", "20~35 分钟", ["有序查找", "插入位置", "左右边界", "闭区间不变量"], ["二分查找", "数组", "边界不变量"], [T[7]], "array", ["partition-search"], 2),
  problem("lc0074", 74, 64, "搜索二维矩阵", "binary-search", "R3", "中等", "30~50 分钟", ["二维有序", "一维化下标", "两次二分", "一次二分"], ["二分查找", "矩阵", "坐标映射"], [T[7]], "matrix-grid", ["partition-search"], 2),
  problem("lc0034", 34, 65, "在排序数组中查找元素的第一个和最后一个位置", "binary-search", "R3", "中等", "30~50 分钟", ["找左右边界", "重复元素", "两次二分", "闭开区间模板"], ["二分查找", "数组", "重复元素"], [T[7]], "array", ["partition-search"], 2),
  problem("lc0033", 33, 66, "搜索旋转排序数组", "binary-search", "R3", "中等", "30~50 分钟", ["旋转数组", "哪半有序", "折线断点", "单次二分"], ["二分查找", "数组", "旋转断点"], [T[7]], "array", ["line-chart"], 2),
  problem("lc0153", 153, 67, "寻找旋转排序数组中的最小值", "binary-search", "R3", "中等", "30~50 分钟", ["找最小值", "mid 与 right 比较", "旋转断点", "含重复处理"], ["二分查找", "数组", "最小值"], [T[7]], "array", ["line-chart"], 2),
  problem("lc0004", 4, 68, "寻找两个正序数组的中位数", "binary-search", "R3", "困难", "50~80 分钟", ["两数组中位数", "双分割线", "左右半区", "奇偶哨兵"], ["二分查找", "数组", "分治"], [T[7]], "partition-search", ["line-chart", "array"], 3),

  /* 分类 12：栈（order 69~73） */
  problem("lc0020", 20, 69, "有效的括号", "stack", "R3", "简单", "20~35 分钟", ["括号匹配", "入栈出栈", "三种非法情形", "配对映射"], ["栈", "字符串", "括号匹配"], [T[4]], "stack-queue", ["hash-map"], 2),
  problem("lc0155", 155, 70, "最小栈", "stack", "R3", "中等", "30~50 分钟", ["O(1) 取最小", "辅助栈", "差值编码", "同步压入"], ["栈", "设计", "最小值"], [T[4]], "stack-queue", ["array"], 2),
  problem("lc0394", 394, 71, "字符串解码", "stack", "R3", "中等", "30~50 分钟", ["k[encode]", "数字与括号分层", "单栈双栈", "展开前后"], ["栈", "字符串", "递归"], [T[4]], "stack-queue", ["array"], 2),
  problem("lc0739", 739, 72, "每日温度", "stack", "R3", "中等", "30~50 分钟", ["下一个更高温度", "单调栈", "栈中存下标", "弹出更新答案"], ["栈", "单调栈", "数组"], [T[5]], "stack-queue", ["array"], 2),
  problem("lc0084", 84, 73, "柱状图中最大的矩形", "stack", "R3", "困难", "50~80 分钟", ["最大矩形", "单调栈", "弹出定边界", "哨兵"], ["栈", "单调栈", "数组"], [T[5]], "array", ["stack-queue", "interval-timeline"], 3),

  /* 分类 13：堆（order 74~76） */
  problem("lc0215", 215, 74, "数组中的第 K 个最大元素", "heap", "R3", "中等", "30~50 分钟", ["第 K 大", "大小为 K 小顶堆", "快速选择", "排序"], ["堆", "优先队列", "数组", "分治"], [T[10]], "tree", ["array"], 2),
  problem("lc0347", 347, 75, "前 K 个高频元素", "heap", "R3", "中等", "30~50 分钟", ["前 K 高频", "频率桶", "小顶堆淘汰", "哈希计数"], ["堆", "哈希表", "桶排序"], [T[10], T[6]], "hash-map", ["hybrid-structure"], 2),
  problem("lc0295", 295, 76, "数据流的中位数", "heap", "R3", "困难", "50~80 分钟", ["动态中位数", "大小堆平衡", "奇偶返回路径", "双堆"], ["堆", "优先队列", "设计"], [T[10]], "hybrid-structure", ["line-chart"], 3),

  /* 分类 14：贪心算法（order 77~80） */
  problem("lc0121", 121, 77, "买卖股票的最佳时机", "greedy", "R4", "简单", "20~35 分钟", ["一次买卖", "历史最低价", "当日利润", "先买后卖"], ["贪心", "数组", "动态规划"], [T[15]], "line-chart", ["array"], 2),
  problem("lc0055", 55, 78, "跳跃游戏", "greedy", "R4", "中等", "30~50 分钟", ["能否到达终点", "maxReach 覆盖", "不可达断点", "正推倒推"], ["贪心", "数组", "覆盖范围"], [T[15]], "array", ["interval-timeline"], 2),
  problem("lc0045", 45, 79, "跳跃游戏 II", "greedy", "R4", "中等", "30~50 分钟", ["最少跳跃次数", "当前跳边界", "下一跳最远", "BFS 层式"], ["贪心", "数组", "BFS"], [T[15]], "interval-timeline", ["array"], 2),
  problem("lc0763", 763, 80, "划分字母区间", "greedy", "R4", "中等", "30~50 分钟", ["字母最后位置", "片段右端扩展", "合并区间类比", "贪心切分"], ["贪心", "哈希表", "字符串"], [T[15]], "interval-timeline", ["hash-map"], 2),

  /* 分类 15：动态规划（order 81~90） */
  problem("lc0070", 70, 81, "爬楼梯", "dp", "R4", "简单", "20~35 分钟", ["爬楼方法数", "重复子问题", "斐波那契", "滚动数组"], ["动态规划", "递归", "记忆化"], [T[16]], "array", ["tree"], 2),
  problem("lc0118", 118, 82, "杨辉三角", "dp", "R4", "简单", "20~35 分钟", ["肩上两数之和", "行边界", "二维转一维", "倒序更新"], ["动态规划", "数组", "矩阵"], [T[16]], "matrix-dp", ["array"], 2),
  problem("lc0198", 198, 83, "打家劫舍", "dp", "R4", "中等", "30~50 分钟", ["偷或不偷", "选不选前一家", "状态转移", "滚动变量"], ["动态规划", "数组", "状态转移"], [T[16]], "array", ["tree"], 2),
  problem("lc0279", 279, 84, "完全平方数", "dp", "R4", "中等", "30~50 分钟", ["最少平方数", "dp 来源转移", "平方候选", "BFS 最短路"], ["动态规划", "BFS", "数学"], [T[16]], "array", ["hash-map"], 2),
  problem("lc0322", 322, 85, "零钱兑换", "dp", "R4", "中等", "30~50 分钟", ["最少硬币数", "dp 来源转移", "不可达哨兵", "完全背包"], ["动态规划", "背包", "数组"], [T[16]], "array", ["tree"], 2),
  problem("lc0139", 139, 86, "单词拆分", "dp", "R4", "中等", "30~50 分钟", ["能否拆分", "字典集合", "切分点", "回溯记忆化"], ["动态规划", "哈希表", "字符串"], [T[16]], "array", ["hash-map"], 2),
  problem("lc0300", 300, 87, "最长递增子序列", "dp", "R4", "中等", "30~50 分钟", ["LIS", "O(n²) DP", "贪心加二分", "tails 数组"], ["动态规划", "二分查找", "数组"], [T[16], T[7]], "array", ["line-chart", "partition-search"], 2),
  problem("lc0152", 152, 88, "乘积最大子数组", "dp", "R4", "中等", "30~50 分钟", ["乘积最大", "正负翻转", "最大最小双状态", "连续子数组"], ["动态规划", "数组", "最大最小状态"], [T[16]], "array", ["line-chart"], 2),
  problem("lc0416", 416, 89, "分割等和子集", "dp", "R4", "中等", "30~50 分钟", ["能否平分", "目标和 sum/2", "0-1 背包", "一维倒序"], ["动态规划", "背包", "数组"], [T[16]], "array", ["hash-map"], 2),
  problem("lc0032", 32, 90, "最长有效括号", "dp", "R4", "困难", "50~80 分钟", ["最长合法括号", "匹配回跳", "双端扫描", "DP 栈对比"], ["动态规划", "栈", "字符串"], [T[16]], "array", ["stack-queue", "interval-timeline"], 3),

  /* 分类 16：多维动态规划（order 91~95） */
  problem("lc0062", 62, 91, "不同路径", "multi-dp", "R4", "中等", "30~50 分钟", ["网格路径数", "上左依赖", "二维 DP", "滚动压缩"], ["动态规划", "矩阵", "组合"], [T[16]], "matrix-dp", ["array"], 2),
  problem("lc0064", 64, 92, "最小路径和", "multi-dp", "R4", "中等", "30~50 分钟", ["最小路径和", "min 上左加当前", "原地压缩", "回溯最优路径"], ["动态规划", "矩阵", "最小路径"], [T[16]], "matrix-dp", ["graph"], 2),
  problem("lc0005", 5, 93, "最长回文子串", "multi-dp", "R4", "中等", "30~50 分钟", ["最长回文", "区间 DP", "中心扩展", "dp 区间依赖"], ["动态规划", "字符串", "区间"], [T[16]], "matrix-dp", ["interval-timeline"], 2),
  problem("lc1143", 1143, 94, "最长公共子序列", "multi-dp", "R4", "中等", "30~50 分钟", ["LCS", "字符相等与否", "二维表", "滚动数组"], ["动态规划", "字符串", "矩阵"], [T[16]], "matrix-dp", ["array"], 2),
  problem("lc0072", 72, 95, "编辑距离", "multi-dp", "R4", "中等", "30~50 分钟", ["编辑距离", "插入删除替换", "三来源取最小", "回溯操作"], ["动态规划", "字符串", "矩阵"], [T[16]], "matrix-dp", ["tree"], 2),

  /* 分类 17：技巧（order 96~100） */
  problem("lc0136", 136, 96, "只出现一次的数字", "tricks", "R4", "简单", "20~35 分钟", ["只出现一次", "异或抵消", "位运算", "集合计数"], ["位运算", "数组", "哈希表"], [T[1]], "array", ["hash-map"], 2),
  problem("lc0169", 169, 97, "多数元素", "tricks", "R4", "简单", "20~35 分钟", ["超过半数", "摩尔投票", "候选人与计数", "排序中位数"], ["数组", "投票", "哈希表"], [T[1]], "array", ["line-chart"], 2),
  problem("lc0075", 75, 98, "颜色分类", "tricks", "R4", "中等", "30~50 分钟", ["荷兰国旗", "三指针分区", "p0/p2/curr", "交换再来"], ["数组", "双指针", "排序"], [T[2]], "array", ["partition-search"], 2),
  problem("lc0031", 31, 99, "下一个排列", "tricks", "R4", "中等", "30~50 分钟", ["下一个字典序", "下降拐点", "后继交换", "后缀反转"], ["数组", "双指针", "模拟"], [T[2]], "array", ["line-chart"], 2),
  problem("lc0287", 287, 100, "寻找重复数", "tricks", "R4", "中等", "30~50 分钟", ["找重复数", "值作 next 成环", "二分计数", "Floyd"], ["二分查找", "链表", "数组"], [T[7]], "linked-list", ["partition-search"], 2),
]);

/**
 * 按 lcXXXX 精确查找题目。
 * @param {string} id
 * @returns {Object|null}
 */
export function getHot100ById(id) {
  if (id === null || id === undefined) return null;
  return HOT100_CATALOG.find((p) => p.id === String(id)) || null;
}

/**
 * 返回按 order 的前一题/后一题（用于“上一题 / 下一题”导航）。
 * @param {string} id
 * @returns {{ prev: Object|null, next: Object|null }}
 */
export function getAdjacentHot100Problems(id) {
  const current = getHot100ById(id);
  if (!current) return { prev: null, next: null };

  const index = HOT100_CATALOG.indexOf(current);
  return {
    prev: index > 0 ? HOT100_CATALOG[index - 1] : null,
    next: index < HOT100_CATALOG.length - 1 ? HOT100_CATALOG[index + 1] : null,
  };
}

/**
 * 返回某分类下的题目，保持 catalog 原始顺序。
 * @param {string} categoryId
 * @returns {Object[]}
 */
export function getHot100ByCategory(categoryId) {
  if (categoryId === null || categoryId === undefined) return [];
  return HOT100_CATALOG.filter((p) => p.categoryId === String(categoryId));
}

/**
 * 返回 100 项带 group（分类标题）的侧栏导航数据，供 layout.js 使用。
 * @returns {Object[]}
 */
export function getHot100NavItems() {
  const categoryTitles = new Map(HOT100_CATEGORIES.map((c) => [c.id, c.title]));
  return HOT100_CATALOG.map((p) => ({
    id: p.id,
    number: p.number,
    order: p.order,
    title: p.title,
    difficulty: p.difficulty,
    categoryId: p.categoryId,
    group: categoryTitles.get(p.categoryId) || "",
    href: p.hrefRoot,
    hrefRoot: p.hrefRoot,
    hrefHot: p.hrefHot,
  }));
}

/**
 * 显式来源生成相对 URL，禁止从 location.pathname 猜测仓库路径。
 * from "root"    -> hot100/problem.html?id=<id>（从仓库根/首页进入）
 * from "hot100"  -> problem.html?id=<id>（从 hot100 目录内进入）
 * 未知来源默认按 "root" 处理。
 * @param {string} id
 * @param {"root"|"hot100"} from
 * @returns {string}
 */
export function getHot100Href(id, from) {
  const safeId = id === null || id === undefined ? "" : String(id);
  if (from === "hot100") return `problem.html?id=${safeId}`;
  return `hot100/problem.html?id=${safeId}`;
}
