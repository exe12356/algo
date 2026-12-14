# LeetCode Hot 100 交互式题库扩展规格（HOT100_SPEC）

> **文档状态**：分析与实施蓝图；本轮**只写本 Markdown 文件，不编写任何代码、HTML、CSS、JS 或数据模块**。后续由其他模型按第 9 节分批次实施。
>
> **上游规范**：必须继续遵守 `SPEC.md` 和 `README.md` 中已锁定的零构建、零外部依赖、原生 ES Modules、相对路径、GitHub Pages 子路径兼容、Light/Dark 双主题、纯内联 SVG、预计算帧快照、双语代码同步高亮等约束。
>
> **目标**：在现有 16 大算法专题之外，新增完整的 LeetCode Hot 100 中文题库；每题保持“详细且易懂”的教学密度，并提供**多段独立动画、多张可点击/可拖拽/可切换的 SVG 图片互动、预测下一步、变量监视、双语代码、自测与进度追踪**。

---

## 0. 结论摘要（给执行模型的快速指引）

1. **不要修改或重排现有 16 专题的内容与 URL**，也不要把 100 道题硬塞进现有 16 个 `topics/data/*.js`。
2. 新增独立题库入口 `hot100/index.html` 与统一逐题页 `hot100/problem.html?id=lc0001`；使用题库元注册表 + 静态 manifest + 每题一个 ES Module 数据文件，避免一次加载 100 道题。
3. 每题至少包含：
   - **2 张交互式 SVG 原理/推导图**，每张至少 2 个视角、每视角至少 4 个可点击热点；
   - **2 段独立预计算分步动画**（主解法 trace + 对照/边界/变式 contrast），Hard 题至少 3 段；
   - 3 个预设用例（常规、边界、反直觉/最坏情况）+ 自定义输入；
   - Python / JS 双语完整代码与逐帧行号高亮、变量监视；
   - 每段动画至少 1 个“预测下一步”检查点；
   - 3~5 道课后自测、至少 2 组错误/正确写法对照、至少 2 个面试追问；
   - 生活类比、暴力解痛点、优化直觉、循环不变量、通俗正确性说明、逐数值演练、复杂度、关联专题与关联题。
4. 复用现有 `player.js`、`code-panel.js`、`quiz.js`、`diagram.js` 与 7 个可视化器，新增 6 个专用可视化器及 1 个高级交互图控制器；现有组件只允许向后兼容扩展，不能破坏 16 专题页。
5. 全站仍为纯静态、零依赖、无 CDN、无 raster 图片依赖；所谓“图片互动”统一指**内联 SVG 图解、热点点击、视角切换、前后对比拖动、图元点击/拖拽、图例开关、图文联动**。

---

## 1. 现有项目分析

### 1.1 已实现且可复用的基础

| 现有能力 | 文件/模块 | Hot 100 复用方式 |
| :--- | :--- | :--- |
| 16 专题元数据、4 阶段、相邻专题 | `shared/js/catalog.js` | 保持不动；新增独立 `hot100-catalog.js`，并在两者间建立 `relatedTopicIds` 映射 |
| 顶栏、侧栏、面包屑、主题/语言切换、移动端抽屉 | `shared/js/layout.js` | 向后兼容增加“自定义导航项/进度数据源/Hot 100 入口链接”选项 |
| 单 Key 学习状态 | `shared/js/storage.js`，键 `algo_tutorial_state_v1` | 主题、代码语言、预测模式继续共用；Hot 100 完成度另用 `algo_hot100_state_v1` |
| 预计算帧播放器 | `shared/js/player.js` | 每个动画场景各建一个独立实例；保持 `currentStep` 单索引、幂等渲染 |
| 双语代码 + 变量监视 | `shared/js/code-panel.js` | 每个场景独立实例，语言偏好全局同步 |
| 交互式 SVG 热点图 | `shared/js/diagram.js` | 继续用于普通热点图；复杂前后对比/拖拽图由新模块扩展 |
| 课后自测 | `shared/js/quiz.js` | 每题复用，题目 ID 换成 `lcXXXX` |
| 7 大 SVG 渲染器 | `shared/js/visualizers/` | 原样保留并扩展分发路由；统一 `viewBox="0 0 760 360"` |
| 8 大教学板块 | `shared/js/topic-runner.js` | 不复用该骨架；新 `hot100-runner.js` 按 10 大板块渲染逐题页 |
| 设计系统 | `shared/css/tokens.css` 等 | 状态色、字体、圆角、明暗主题全部沿用；新增 `hot100.css` 只写题库专属布局 |

### 1.2 现状约束与风险

1. `layout.js` 的侧栏和顶栏进度目前硬编码为 `TOPICS_CATALOG` 与 `getState().topics`，直接给 Hot 100 页使用会显示 16 专题目录和 `X / 16` 进度。
2. `visualizers/index.js` 只分发 7 种类型；Hot 100 需要哈希桶、区间数轴、矩阵路径、双结构联动、折线图、双数组分割等图形，不能靠空状态兜底。
3. `diagram.js` 支持视角切换和热点点击，但不支持前后对比滑杆、可拖拽图元、图例开关、图解热点跳转到指定动画帧。
4. `topic-runner.js` 中写死“第 N / 16 专题”、按专题邻接翻页、按 `topicId` 记录课时访问；不适合直接承载 100 道题。
5. 现有 `index.html` 的主宣传语、统计卡、路线图、进度面板均只提 16 专题；需要新增醒目但不喧宾夺主的 Hot 100 入口。
6. 当前 `validate.cjs` 只检查 4 个专题数据文件；Hot 100 需要独立的全量静态校验脚本。
7. 所有新增路径必须继续避免以 `/` 开头，且动态导入不能把用户 URL 参数直接拼进模块路径。

### 1.3 架构决策

| 决策 | 选择 | 理由 |
| :--- | :--- | :--- |
| 100 个独立 HTML？ | **否**，统一 `hot100/problem.html?id=lcXXXX` | 减少 100 份重复骨架；GitHub Pages 静态页 + query 可深链；仍是零构建 |
| 数据是否一次全量加载？ | **否**，元注册表与内容模块分离，静态 manifest 动态导入 | 首页/题库页只加载轻量元数据；逐题页只加载当前 1 个内容模块 |
| 是否合并进 16 专题页？ | **否**，独立题库 + 双向关联链接 | 不破坏现有教学路线；用户可在“系统学专题”与“刷真题”之间切换 |
| 动画执行方式 | 继续采用预计算 `StepFrame[]` | 可回退、可拖进度条、可幂等渲染，避免 `async/sleep` 竞态 |
| 图片素材 | 全部为内联 SVG | 离线可用、双主题一致、无版权/CDN/404 风险 |
| 进度存储 | 主题/语言/预测模式共用旧 Key；Hot 100 完成度用新 Key | 不破坏旧状态，重置行为可显式定义 |

---

## 2. 项目目标、范围与质量基线

### 2.1 纳入范围

1. 官方中文站常见 **LeetCode 热题 HOT 100** 清单的 100 道题，以第 4 节锁定的题号、中文标题、难度、分类与顺序为准。
2. 题库首页：17 个分类 + 4 个训练轮次、进度面板、筛选/搜索/状态徽章、继续学习、题目卡片。
3. 逐题页：10 大教学板块、交互式图解、多动画场景、双语代码、变量、预测、自测、打卡、上一题/下一题、关联专题。
4. 首页与全站导航的 Hot 100 入口、进度统计、文档与校验脚本更新。
5. 新增 6 个专用 SVG 渲染器和高级交互图控制器，保持原有 16 专题页回归通过。

### 2.2 非目标

1. 不实现 LeetCode 在线判题、账号、后端、评论区、服务端评分。
2. 不引入 npm、React/Vue、图表库、语法高亮库、CDN 字体或第三方图片。
3. 不复制 LeetCode 付费题解说全文；题目背景使用**中文通俗重述**，示例用于教学演示。
4. 不重写现有 16 专题的教学内容，不改变其 URL、文件名、进度语义。
5. 不要求本轮生成代码；后续模型实施时也必须按零构建约束。

### 2.3 “详细且易懂”硬性标准

每题正文（不含代码、选项标签、纯文件名）至少 **1200 个汉字**，并满足：

| 内容维度 | 最低要求 |
| :--- | :--- |
| 题意 | 通俗重述 150 字以上；至少 2 个输入输出示例；列出关键约束并解释每个约束为何影响算法选择 |
| 渐进提示 | 3 层可展开提示：识别题型 → 找不变量 → 选数据结构；不得直接把完整答案写在第 1 层 |
| 生活类比 | 至少一个与本题机制强相关的日常场景，不能在不同题目复制同一段泛泛类比 |
| 暴力解 | 明确写出暴力思路、复杂度、重复计算/无效搜索具体在哪 |
| 最优解 | 分阶段解释“为什么能去掉冗余”，至少给出 1 个循环不变量或状态定义 |
| 正确性 | 用初始化、保持、终止或归纳/交换论证写成大白话；禁止用“显然”“易知”“很简单”跳过推理 |
| 逐值演练 | 至少把默认预设用例的关键 6~12 个状态写出具体数值，并与动画帧对应 |
| 边界 | 至少 3 类边界：空/单元素、重复/全相同、极值/负数/溢出/去重/越界中的相关项 |
| 复杂度 | 时间、空间分别说明最好/最坏/均摊（若适用），并解释额外空间来自哪里 |
| 踩坑 | ≥2 组【错误写法 vs 正确写法】，每组附错误原因与修复思路 |
| 面试 | ≥2 个高频追问及参考回答要点，至少 1 个复杂度/变式/工程实现追问 |
| 关联 | 关联 1~3 个现有 16 专题和 1~3 道 Hot 100 邻近题，并说明关联原因 |

所有帧的 `description` 必须包含当前输入的**具体下标或具体数值**，例如“`left=2` 遇到 `height[2]=6`，`maxLeft=8`，所以该格能接 `2` 单位水”，不允许只写“移动指针”“更新答案”。

---

## 3. 目录结构与文件职责

### 3.1 新增/修改文件树

```text
algo/
├── HOT100_SPEC.md                       # 本规格文件（本轮唯一产出）
├── index.html                          # 修改：Hot 100 入口、统计与进度
├── README.md                           # 修改：新增 Hot 100 使用与目录说明
├── SPEC.md                             # 修改：仅在附录加入“Hot 100 扩展见 HOT100_SPEC.md”指引
├── validate-hot100.cjs                 # 新增：Hot 100 全量数据/内容/帧/路径校验
├── shared/
│   ├── css/
│   │   └── hot100.css                  # 新增：题库首页、逐题页、100 项侧栏、场景卡、图解高级交互样式
│   └── js/
│       ├── storage-keys.js             # 新增：统一 MAIN_STORAGE_KEY / HOT100_STORAGE_KEY
│       ├── storage.js                  # 修改：改用常量；重置进度时同时清空 Hot 100 进度
│       ├── layout.js                   # 修改：可选自定义导航、进度源、Hot 100 顶栏入口
│       ├── hot100-catalog.js           # 新增：17 分类、4 轮次、100 题元数据与查询函数
│       ├── hot100-storage.js           # 新增：逐题状态、场景访问、筛选偏好、成绩与重置
│       ├── hot100-figure.js            # 新增：高级交互图（热点/视角/对比滑杆/拖拽/图例/跳帧）
│       ├── hot100-runner.js            # 新增：逐题页 10 大板块与多场景挂载引擎
│       ├── hot100-hub.js               # 新增：题库首页筛选、卡片、进度、继续学习逻辑
│       └── visualizers/
│           ├── index.js                # 修改：注册新增 6 类渲染器，保留旧类型与别名
│           ├── hash-map.js             # 新增
│           ├── interval-timeline.js   # 新增
│           ├── matrix-grid.js         # 新增
│           ├── hybrid-structure.js    # 新增
│           ├── line-chart.js          # 新增
│           └── partition-search.js    # 新增
└── hot100/
    ├── index.html                     # 新增：Hot 100 题库首页
    ├── problem.html                   # 新增：统一逐题页骨架
    └── data/
        ├── manifest.js                # 新增：100 个 ID → 静态相对动态导入加载器
        ├── lc0001.js                  # 新增：LC 1 两数之和完整教学数据
        ├── lc0049.js                  # 新增：LC 49
        ├── ...                        # 其余按第 4 节题号命名，共 100 个内容模块
        └── lc0287.js                  # 新增：LC 287
```

### 3.2 文件命名与 ID 规则

1. 稳定 ID：`lc` + 4 位 LeetCode 题号，例如 `lc0001`、`lc0049`、`lc0287`。
2. 内容模块文件名：`hot100/data/<ID>.js`，例如 `hot100/data/lc0001.js`，不使用中文文件名与 slug 分支。
3. 逐题 URL：`hot100/problem.html?id=lc0001`；场景直达：`hot100/problem.html?id=lc0001&scene=<sceneId>`。
4. `manifest.js` 必须把 100 个 ID 显式映射到各自静态 `import("./lcXXXX.js")` 加载器；禁止用未校验的 query 字符串拼接模块路径。
5. `HOT100_CATALOG` 的 `order` 为 1~100，严格按第 4 节顺序；`number` 为真实 LeetCode 题号；ID 与题号一一对应且不得重复。
6. 所有新增 HTML 继续使用内联 SVG favicon 与“CSS 前应用已保存主题”的小段内联脚本；主题仍读旧 Key。

### 3.3 相对路径规则

1. `hot100/index.html`、`hot100/problem.html`：`../shared/css/...`、`../shared/js/...`。
2. `hot100/data/*.js`：保持纯数据，不直接拼页面路径；若确需公共纯函数，只能从 `../../shared/js/` 显式相对导入。
3. 首页链接题库：`./hot100/index.html`；题库页返回首页：`../index.html`；题库页到逐题页：`./problem.html?id=...`。
4. 顶栏 Hot 100 链接按 `layout.js` 的显式 `basePath` 生成，不从 `location.pathname` 猜仓库名。
5. 禁止任何以 `/` 开头的 CSS、JS、图片或页面链接。

---

## 4. Hot 100 权威清单与逐题可视化分配

### 4.1 分类、轮次与关联专题

| 分类序 | 分类 ID | 分类名 | 题数 | order 区间 | 训练轮次 | 主要关联专题 |
| ---: | :--- | :--- | ---: | :--- | :--- | :--- |
| 1 | `hash` | 哈希 | 3 | 1~3 | R1 线性与矩阵 | 06 |
| 2 | `two-pointers` | 双指针 | 4 | 4~7 | R1 | 02 |
| 3 | `sliding-window` | 滑动窗口 | 2 | 8~9 | R1 | 02 |
| 4 | `substring` | 子串 | 3 | 10~12 | R1 | 02、05、06 |
| 5 | `array` | 普通数组 | 5 | 13~17 | R1 | 02、06、15 |
| 6 | `matrix` | 矩阵 | 4 | 18~21 | R1 | 11、16 |
| 7 | `linked-list` | 链表 | 14 | 22~35 | R2 结构与遍历 | 03、04、10 |
| 8 | `binary-tree` | 二叉树 | 15 | 36~50 | R2 | 09、14 |
| 9 | `graph` | 图论 | 4 | 51~54 | R3 搜索与决策 | 11、13 |
| 10 | `backtracking` | 回溯 | 8 | 55~62 | R3 | 14、09 |
| 11 | `binary-search` | 二分查找 | 6 | 63~68 | R3 | 07 |
| 12 | `stack` | 栈 | 5 | 69~73 | R3 | 04、05 |
| 13 | `heap` | 堆 | 3 | 74~76 | R3 | 10 |
| 14 | `greedy` | 贪心算法 | 4 | 77~80 | R4 DP、贪心与技巧 | 15 |
| 15 | `dp` | 动态规划 | 10 | 81~90 | R4 | 16 |
| 16 | `multi-dp` | 多维动态规划 | 5 | 91~95 | R4 | 16 |
| 17 | `tricks` | 技巧 | 5 | 96~100 | R4 | 01、02、07、08 |

轮次合计：R1 = 21 题，R2 = 29 题，R3 = 26 题，R4 = 24 题，总计 100 题。

### 4.2 图例说明

- **主动画**：主解法 trace 场景使用的渲染器类型。
- **辅助动画/图解**：至少用于 contrast 场景或第二张交互图的渲染器/图形类型；Hard 题必须有第三个场景。
- **图解互动重点**：交互图必须围绕真实样例绘制；热点点击、视角切换、前后对比、图元拖拽/点击、图例开关中至少实现 3 种。
- 渲染器名与第 6 节的 `visualizerType` 一致。

### 4.3 分类 1：哈希（order 1~3）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 1 | 1 | 两数之和 | 简单 | `hash-map` | `array`、前后对比 | 点击数组格子显示“补数”；切换“暴力两两配对 / 查表”；哈希桶热点解释先查后插 |
| 2 | 49 | 字母异位词分组 | 中等 | `hash-map` | `array`、排序前后对比 | 点击单词看标准化键；桶内分组热点；切换“计数键 / 排序键”视角 |
| 3 | 128 | 最长连续序列 | 中等 | `hash-map` | `interval-timeline` | Set 去重热点；只从起点扩张的“前驱不存在”判定；点击数轴区间展示连续性 |

### 4.4 分类 2：双指针（order 4~7）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 4 | 283 | 移动零 | 简单 | `array` | `array`、原地区间图 | 拖动 slow/fast；点击 `[0,slow)` 与 `[slow,fast)` 热点解释不变量；切换交换/覆盖写法 |
| 5 | 11 | 盛最多水的容器 | 中等 | `array` bars + waterArea | `interval-timeline` | 可拖左右挡板；水位与面积随宽度变化；点击“为什么只移短板”热点 |
| 6 | 15 | 三数之和 | 中等 | `array` | `interval-timeline` | 固定 `i` 后 L/R 夹逼；点击去重跳过热点；切换暴力三循环/排序双指针 |
| 7 | 42 | 接雨水 | 困难 | `array` bars | `stack-queue`、`partition-search` | 点击每根柱子显示 `maxLeft/maxRight`；切换“逐柱前缀后缀 / 单调栈 / 双指针”三视角，必须有第三动画 |

### 4.5 分类 3：滑动窗口（order 8~9）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 8 | 3 | 无重复字符的最长子串 | 中等 | `array` + windowRange | `hash-map` | 拖动 right；重复时高亮 while 左缩；点击旧字符位置解释为何不能只缩一次 |
| 9 | 438 | 找到字符串中所有字母异位词 | 中等 | `array` + windowRange | `hash-map` | 固定长度窗口一进一出；点击计数差 `valid` 热点；切换定长窗口/暴力逐段比较 |

### 4.6 分类 4：子串（order 10~12）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 10 | 560 | 和为 K 的子数组 | 中等 | `hash-map` | `line-chart` | 点击前缀和曲线两点，显示差值即子数组和；切换含负数时滑动窗口为何失效 |
| 11 | 239 | 滑动窗口最大值 | 困难 | `stack-queue` deque | `array` windowRange | 点击队头/队尾淘汰规则；拖动窗口；切换暴力 max / 单调队列，必须有第三动画展示越界下标淘汰 |
| 12 | 76 | 最小覆盖子串 | 困难 | `array` + windowRange | `hash-map` | need/window 计数热点；拖动右扩与左缩；切换“满足/收缩/更新答案”三视角，必须有第三动画 |

### 4.7 分类 5：普通数组（order 13~17）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 13 | 53 | 最大子数组和 | 中等 | `array` | `line-chart` | 折线累计和谷底热点；切换“重新起头 / 继续累加”决策图；对比分治与 Kadane |
| 14 | 56 | 合并区间 | 中等 | `interval-timeline` | `array` | 拖动区间条改变重叠；点击“排序后只比较上一个右端”热点；重叠/包含/相离三视角 |
| 15 | 189 | 轮转数组 | 中等 | `array` | `array` | 三次反转前后对比滑杆；点击分段边界；切换额外数组/原地反转 |
| 16 | 238 | 除自身以外数组的乘积 | 中等 | `array` | `hash-map` | 点击前缀积/后缀积辅助行；切换除法禁用与前缀后缀分解；溢出/零值边界视角 |
| 17 | 41 | 缺失的第一个正数 | 困难 | `array` | `partition-search` | 点击“答案必在 [1,n+1]”鸽巢热点；数值与下标对应箭头；切换原地置换/哈希集合，必须有第三动画 |

### 4.8 分类 6：矩阵（order 18~21）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 18 | 73 | 矩阵置零 | 中等 | `matrix-grid` | `hash-map` | 点击零单元格查看首行首列标记；切换额外标记数组/O(1) 原地标记 |
| 19 | 54 | 螺旋矩阵 | 中等 | `matrix-grid` | `interval-timeline` | 点击四条边界；拖动层号展示 `top/bottom/left/right` 收缩；逐层路径箭头 |
| 20 | 48 | 旋转图像 | 中等 | `matrix-grid` | `array` | 四格交换环热点；切换“转置 + 翻转 / 一次四向旋转”视角 |
| 21 | 240 | 搜索二维矩阵 II | 中等 | `matrix-grid` | `partition-search` | 点击右上角比较结果；拖动“淘汰行/淘汰列”；对比逐行二分与线性淘汰 |

### 4.9 分类 7：链表（order 22~35）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 22 | 160 | 相交链表 | 简单 | `linked-list` 双行 | `interval-timeline` | 点击两条路径长度差；切换“先算长度 / 双指针换轨”视角；交点热点 |
| 23 | 206 | 反转链表 | 简单 | `linked-list` | `stack-queue` | 点击 `prev/curr/next` 与断链高亮；前后对比滑杆；递归/迭代切换 |
| 24 | 234 | 回文链表 | 简单 | `linked-list` | `array` | 快慢指针找中点热点；反转后半段前后对比；恢复结构视角 |
| 25 | 141 | 环形链表 | 简单 | `linked-list` | `hash-map` | 点击回弧；slow/fast 相对速度图；切换 Set 判重/Floyd |
| 26 | 142 | 环形链表 II | 中等 | `linked-list` | `interval-timeline` | 点击相遇点到入环点距离等式；切换阶段 1/阶段 2 图解；拖动环长观察不变式 |
| 27 | 21 | 合并两个有序链表 | 简单 | `linked-list` 双行 | `stack-queue` | 点击 dummy 与尾指针；切换递归/迭代；剩余段直接拼接热点 |
| 28 | 2 | 两数相加 | 中等 | `linked-list` 双行 | `array` | 点击逐位 sum 与 carry；进位传播箭头；切换假合并节点/原地复用 |
| 29 | 19 | 删除链表的倒数第 N 个结点 | 中等 | `linked-list` | `interval-timeline` | 拖动 fast 先走 N 步；点击 dummy 防止删头；一次/两次遍历对比 |
| 30 | 24 | 两两交换链表中的节点 | 中等 | `linked-list` | `array` | 四指针重连顺序热点；切换迭代/递归；节点组边界图 |
| 31 | 25 | K 个一组翻转链表 | 困难 | `linked-list` | `stack-queue`、`interval-timeline` | 拖动 K 改变分组；点击组内反转与组间拼接；必须有第三动画展示不足 K 的尾部 |
| 32 | 138 | 随机链表的复制 | 中等 | `hybrid-structure` | `linked-list`、`hash-map` | 点击 `random` 跨节点弧线；切换哈希表/交错克隆；前后对比图 |
| 33 | 148 | 排序链表 | 中等 | `linked-list` | `interval-timeline` | 点击快慢指针拆中点；切换自底向上分块长度 1/2/4；合并层热点 |
| 34 | 23 | 合并 K 个升序链表 | 困难 | `hybrid-structure` | `linked-list`、`tree` | 点击优先队列/分治归并树；切换逐两两合并/堆/分治，必须有第三动画 |
| 35 | 146 | LRU 缓存 | 中等 | `hybrid-structure` | `linked-list`、`hash-map` | 点击哈希定位与双向链表移动；拖动容量；get/put 操作时间线 |

### 4.10 分类 8：二叉树（order 36~50）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 36 | 94 | 二叉树的中序遍历 | 简单 | `tree` + sidePanel | `stack-queue` | 点击节点“第一次/第二次经过”时机；递归栈/迭代栈切换 |
| 37 | 104 | 二叉树的最大深度 | 简单 | `tree` | `stack-queue` | 点击层序 BFS/后序 DFS 视角；节点返回高度徽章热点 |
| 38 | 226 | 翻转二叉树 | 简单 | `tree` | `array` | 左右子树交换前后对比滑杆；点击递归返回顺序 |
| 39 | 101 | 对称二叉树 | 简单 | `tree` | `stack-queue` | 镜像双指针配对热点；切换递归/队列成对比较 |
| 40 | 543 | 二叉树的直径 | 简单 | `tree` | `line-chart` | 点击某节点看“左高 + 右高”路径；后序更新全局变量箭头 |
| 41 | 102 | 二叉树的层序遍历 | 中等 | `tree` + sidePanel | `stack-queue` | 点击队列层边界；拖动层号；BFS 波纹图 |
| 42 | 108 | 将有序数组转换为二叉搜索树 | 简单 | `partition-search` | `tree` | 点击中点作为根；左右区间递归分割；平衡性热点 |
| 43 | 98 | 验证二叉搜索树 | 中等 | `tree` | `interval-timeline` | 点击节点合法上下界；切换中序有序/边界递归；反例树视角 |
| 44 | 230 | 二叉搜索树中第 K 小的元素 | 中等 | `tree` | `stack-queue` | 点击中序计数徽章；切换递归/迭代；K 到达时提前终止热点 |
| 45 | 199 | 二叉树的右视图 | 中等 | `tree` + sidePanel | `stack-queue` | 点击每层最右节点；BFS 层末判断/DFS 深度优先切换 |
| 46 | 114 | 二叉树展开为链表 | 中等 | `tree` → `linked-list` | `hybrid-structure` | 点击前驱拼接；前后对比滑杆；递归/迭代视角 |
| 47 | 105 | 从前序与中序遍历序列构造二叉树 | 中等 | `partition-search` | `tree` | 点击前序根与中序分割线；区间下标热点；递归建树叠加图 |
| 48 | 437 | 路径总和 III | 中等 | `tree` | `hash-map`、`line-chart` | 点击前缀和差值；祖先路径回滚；切换暴力起点/前缀和 |
| 49 | 236 | 二叉树的最近公共祖先 | 中等 | `tree` | `hash-map` | 点击左右子树命中标记；后序返回值状态图；祖先集合对比 |
| 50 | 124 | 二叉树中的最大路径和 | 困难 | `tree` | `line-chart`、`stack-queue` | 点击“经过当前节点的拐弯路径”与“向父节点贡献的直链”；必须有第三动画对比负数剪枝 |

### 4.11 分类 9：图论（order 51~54）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 51 | 200 | 岛屿数量 | 中等 | `graph` grid | `stack-queue` | 点击陆地染色/淹没；切换 DFS/BFS/并查集视角；四方向热点 |
| 52 | 994 | 腐烂的橘子 | 中等 | `graph` grid | `stack-queue` | 点击分钟分层波纹；队列批次边界；不可达新鲜橘子反例 |
| 53 | 207 | 课程表 | 中等 | `graph` directed | `hash-map` | 点击入度徽章与零入度队列；切换 DFS 三色环检测/Kahn 视角 |
| 54 | 208 | 实现 Trie (前缀树) | 中等 | `tree` 多叉 | `hash-map` | 点击 `isEnd` 徽章与字符边；切换 insert/search/startsWith 三视角 |

### 4.12 分类 10：回溯（order 55~62）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 55 | 46 | 全排列 | 中等 | `tree` 决策树 | `array` | 点击 used 标记；路径选择/撤销箭头；拖动层数 |
| 56 | 78 | 子集 | 中等 | `tree` 决策树 | `array` | 点击每个节点即一个答案；切换“选/不选”与 `startIndex` 枚举 |
| 57 | 17 | 电话号码的字母组合 | 中等 | `tree` 决策树 | `hash-map` | 点击数字→字母映射；切换递归/队列迭代；路径拼接热点 |
| 58 | 39 | 组合总和 | 中等 | `tree` 决策树 | `line-chart` | 点击 `remain` 徽章；重复选择与 `startIndex` 不回头；剪枝红色节点 |
| 59 | 22 | 括号生成 | 中等 | `tree` 决策树 | `stack-queue` | 点击 left/right 计数；合法/非法分支热点；拖动 n |
| 60 | 79 | 单词搜索 | 中等 | `matrix-grid` | `tree` | 点击四方向试探与 visited 回退；切换起点枚举/路径决策树 |
| 61 | 131 | 分割回文串 | 中等 | `tree` 决策树 | `matrix-dp` | 点击回文判定区间；切换朴素判定/DP 预处理；剪枝热点 |
| 62 | 51 | N 皇后 | 困难 | `graph` grid | `tree`、`hash-map` | 点击列/主副对角线冲突区；拖动皇后；必须有第三动画展示位运算或集合剪枝 |

### 4.13 分类 11：二分查找（order 63~68）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 63 | 35 | 搜索插入位置 | 简单 | `array` + windowRange | `partition-search` | 点击 `[L,R]` 区间不变量；切换闭区间/左闭右开；插入点热点 |
| 64 | 74 | 搜索二维矩阵 | 中等 | `matrix-grid` | `partition-search` | 点击一维化下标 `mid → (r,c)`；切换两次二分/一次二分 |
| 65 | 34 | 在排序数组中查找元素的第一个和最后一个位置 | 中等 | `array` | `partition-search` | 点击左/右边界模板差异；重复元素区高亮；两次二分时间线 |
| 66 | 33 | 搜索旋转排序数组 | 中等 | `array` | `line-chart` | 点击折线断点；判断哪半段有序热点；切换找断点后二分/单次二分 |
| 67 | 153 | 寻找旋转排序数组中的最小值 | 中等 | `array` | `line-chart` | 点击 `mid` 与 `right` 比较；切换无重复/含重复处理视角 |
| 68 | 4 | 寻找两个正序数组的中位数 | 困难 | `partition-search` | `line-chart`、`array` | 拖动两个数组分割线；点击左半最大/右半最小；必须有第三动画展示奇偶与边界哨兵 |

### 4.14 分类 12：栈（order 69~73）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 69 | 20 | 有效的括号 | 简单 | `stack-queue` | `hash-map` | 点击括号配对映射；切换三种非法情形；入栈/出栈前后对比 |
| 70 | 155 | 最小栈 | 中等 | `stack-queue` 双容器 | `array` | 点击主栈/辅助栈同步热点；切换同步辅助栈/差值编码 |
| 71 | 394 | 字符串解码 | 中等 | `stack-queue` | `array` | 点击数字与括号分层；切换单栈/双栈；展开前后对比 |
| 72 | 739 | 每日温度 | 中等 | `stack-queue` + inputArray | `array` | 点击“栈中存下标”与弹出更新答案；切换暴力右扫/单调栈 |
| 73 | 84 | 柱状图中最大的矩形 | 困难 | `array` bars | `stack-queue`、`interval-timeline` | 点击弹出柱确定左右边界；拖动哨兵；必须有第三动画对比分治/单调栈 |

### 4.15 分类 13：堆（order 74~76）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 74 | 215 | 数组中的第 K 个最大元素 | 中等 | `tree` 小顶堆 | `array` | 点击大小为 K 的门槛堆；切换排序/小顶堆/快速选择视角 |
| 75 | 347 | 前 K 个高频元素 | 中等 | `hash-map` → `tree` | `hybrid-structure` | 点击频率桶与堆顶淘汰；切换排序全量/小顶堆/桶排序 |
| 76 | 295 | 数据流的中位数 | 困难 | `hybrid-structure` 双堆 | `line-chart` | 点击大小堆平衡规则；拖动新插入数；必须有第三动画展示奇数/偶数返回路径 |

### 4.16 分类 14：贪心算法（order 77~80）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 77 | 121 | 买卖股票的最佳时机 | 简单 | `line-chart` | `array` | 点击历史最低价与当日利润；切换暴力配对/一次遍历；只能先买后卖热点 |
| 78 | 55 | 跳跃游戏 | 中等 | `array` + windowRange | `interval-timeline` | 拖动 maxReach 覆盖条；点击不可达断点；切换倒推/正推 |
| 79 | 45 | 跳跃游戏 II | 中等 | `interval-timeline` | `array` | 点击当前跳边界与下一跳最远边界；拖动层级；BFS 层式贪心对比 |
| 80 | 763 | 划分字母区间 | 中等 | `interval-timeline` | `hash-map` | 点击每字母最后出现位置；拖动片段右端扩展；合并区间类比视角 |

### 4.17 分类 15：动态规划（order 81~90）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 81 | 70 | 爬楼梯 | 简单 | `array` DP 行 | `tree` 递归树 | 点击重复子问题节点；切换记忆化/滚动数组；前后对比图 |
| 82 | 118 | 杨辉三角 | 简单 | `matrix-dp` | `array` | 点击每格“肩上两数之和”；切换二维/一维倒序；行边界热点 |
| 83 | 198 | 打家劫舍 | 中等 | `array` DP 行 | `tree` 决策树 | 点击选/不选前一家；切换递归/DP/滚动变量 |
| 84 | 279 | 完全平方数 | 中等 | `array` DP 行 | `hash-map` | 点击 `dp[i-j*j]+1` 来源；切换 BFS 最短路/DP；平方数候选热点 |
| 85 | 322 | 零钱兑换 | 中等 | `array` DP 行 | `tree` 决策树 | 点击 `dp[x-coin]+1`；切换记忆化/自底向上；不可达哨兵热点 |
| 86 | 139 | 单词拆分 | 中等 | `array` DP 行 | `hash-map` | 点击字典 Set 与切分点；切换回溯+记忆化/DP；前后对比滑杆 |
| 87 | 300 | 最长递增子序列 | 中等 | `array` DP 行 | `line-chart`、`partition-search` | 点击 `dp[i]=max(dp[j]+1)` 来源；切换 O(n²)/贪心+二分 tails 数组 |
| 88 | 152 | 乘积最大子数组 | 中等 | `array` DP 双行 | `line-chart` | 点击 max/min 双状态；负数翻转前后对比；切换暴力/DP |
| 89 | 416 | 分割等和子集 | 中等 | `array` DP 行 → `matrix-dp` | `hash-map` | 点击目标和 `sum/2`；切换二维 0-1 背包/一维倒序；倒序原因热点 |
| 90 | 32 | 最长有效括号 | 困难 | `array` DP 行 | `stack-queue`、`interval-timeline` | 点击 `)` 的匹配回跳公式；切换 DP/栈/双向扫描，必须有第三动画 |

### 4.18 分类 16：多维动态规划（order 91~95）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 91 | 62 | 不同路径 | 中等 | `matrix-dp` | `array` | 点击上/左依赖箭头；拖动网格尺寸；切换二维/一维滚动 |
| 92 | 64 | 最小路径和 | 中等 | `matrix-dp` | `graph` grid | 点击 `min(上,左)+grid[i][j]`；切换二维/原地压缩；回溯最优路径 |
| 93 | 5 | 最长回文子串 | 中等 | `matrix-dp` | `interval-timeline` | 点击区间 `[i,j]` 与 `dp[i+1][j-1]` 依赖；切换中心扩展/区间 DP |
| 94 | 1143 | 最长公共子序列 | 中等 | `matrix-dp` | `array` | 点击字符相等/不等两种来源；切换二维/滚动数组；回溯路径箭头 |
| 95 | 72 | 编辑距离 | 中等 | `matrix-dp` | `tree` 操作决策 | 点击插入/删除/替换三来源；切换递归记忆化/二维 DP；回溯操作序列 |

### 4.19 分类 17：技巧（order 96~100）

| order | LC | 题目 | 难度 | 主动画 | 辅助动画/图解 | 图解互动重点 |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- |
| 96 | 136 | 只出现一次的数字 | 简单 | `array` | `hash-map` | 点击异或抵消配对；切换 Set 计数/位运算；二进制位热点 |
| 97 | 169 | 多数元素 | 简单 | `array` | `line-chart` | 点击候选人与计数抵消；切换哈希计数/排序/Boyer-Moore |
| 98 | 75 | 颜色分类 | 中等 | `array` | `partition-search` | 拖动 `p0/p2/curr` 三区间；点击“curr 交换来元素需再检查”热点 |
| 99 | 31 | 下一个排列 | 中等 | `array` | `line-chart` | 点击从右向左的下降拐点、后继交换与后缀反转；前后对比滑杆 |
| 100 | 287 | 寻找重复数 | 中等 | `linked-list` | `partition-search` | 点击值作 next 的隐式链表环；切换二分计数/Floyd；环入口热点 |

---

## 5. 数据契约（供后续模型实现，不是本轮代码）

### 5.1 元注册表 `hot100-catalog.js`

| 导出 | 结构/职责 |
| :--- | :--- |
| `HOT100_CATEGORIES` | 17 项：`id / order / title / description / range / startOrder / endOrder / roundId / relatedTopicIds` |
| `HOT100_ROUNDS` | 4 项：`id / title / range / categoryIds / description` |
| `HOT100_CATALOG` | 100 项有序数组，字段见下表 |
| `getHot100ById(id)` | 按 `lcXXXX` 精确查找，找不到返回空值 |
| `getAdjacentHot100Problems(id)` | 返回按 `order` 的前一题/后一题 |
| `getHot100ByCategory(categoryId)` | 返回该分类题目（保持 catalog 顺序） |
| `getHot100NavItems()` | 返回带 `group` 的 100 项侧栏导航数据，供 `layout.js` 使用 |
| `getHot100Href(id, from)` | `from` 为显式 `"root"` / `"hot100"`，返回对应相对 URL，禁止猜测 `location.pathname` |

`HOT100_CATALOG` 每项字段：

| 字段 | 类型/约束 |
| :--- | :--- |
| `id` | `lc` + 4 位题号，唯一 |
| `number` | LeetCode 真实题号 |
| `order` | 1~100，按第 4 节顺序 |
| `title` | 第 4 节锁定的中文名 |
| `categoryId` | 17 个分类 ID 之一 |
| `roundId` | R1~R4 之一 |
| `difficulty` | `简单` / `中等` / `困难` |
| `estimatedTime` | 如 `25~45 分钟`，Hard 题不低于 `45 分钟` |
| `signals` | 3~5 个“一眼认出题型”的中文信号词 |
| `tags` | 3~6 个算法/数据结构标签 |
| `relatedTopicIds` | 1~3 个现有 16 专题 ID |
| `primaryVisualizer` | 第 4 节主动画类型 |
| `secondaryVisualizers` | 1~3 个辅助类型 |
| `sceneCount` | 普通/中等 ≥2；困难 ≥3 |
| `hrefRoot` | `hot100/problem.html?id=<id>` |
| `hrefHot` | `problem.html?id=<id>` |
| `dataFile` | `hot100/data/<id>.js` |

### 5.2 内容模块 `hot100/data/lcXXXX.js`

每题默认导出一个 `PROBLEM_DATA` 对象：

| 字段 | 约束 |
| :--- | :--- |
| `id / number / title / difficulty / categoryId / order` | 必须与 catalog 完全一致 |
| `oneLiner` | 30~60 字，一句话点破核心直觉 |
| `statement` | `descriptionHtml`、≥2 个 `examples`（含 input/output/explanation）、`constraints`（逐条解释影响）、`terms` |
| `hints` | 恰好 3 层：`recognition / invariant / structure`，逐层展开，不剧透完整代码 |
| `analogyHtml` | 与本题机制强相关的生活类比，配 1 张交互图引用 |
| `bruteVsOptimalHtml` | 左右对照；含暴力复杂度、冗余来源、优化后复杂度、优化依据 |
| `insightHtml` | 状态定义、转移/不变量、为何正确，配公式/图解热点 |
| `proofHtml` | 初始化、保持、终止或等价论证，用中文口语化表达 |
| `walkthroughHtml` | 默认预设的逐数值演练，至少 6 个关键状态 |
| `complexity` | `time / space / best / worst / amortized / reason / prerequisites / signals` |
| `figures` | ≥2 个 `InteractiveFigureConfig` |
| `scenes` | ≥2 个 `AnimationScene`；困难 ≥3 |
| `pitfalls` | ≥2 项，每项含 `title / badHtml / goodHtml / badCode / goodCode / why` |
| `interview` | ≥2 项，每项含 `question / answer / followUp` |
| `quiz` | 3~5 题，沿用现有 `QuizQuestion` 字段 |
| `relatedProblems` | 1~3 个 Hot 100 ID + 关联原因 |
| `relatedTopicIds` | 与 catalog 一致 |

### 5.3 交互图配置 `InteractiveFigureConfig`

| 字段 | 约束 |
| :--- | :--- |
| `id / title / instruction / caption` | 唯一 ID、明确操作提示、无障碍说明 |
| `svgModes` | ≥2 个视角；每个含 `id / label / svgMarkup / hotspots / beforeAfter? / legend?` |
| `hotspots` | 每视角 ≥4 个；每个含 `id / title / detail / relatedFrame?`，`detail` ≥40 汉字且含具体值 |
| `svgMarkup` | 内联 SVG、`viewBox="0 0 760 360"`、元素使用 `data-hotspot`，颜色只引用 Tokens / 状态类 |
| `beforeAfter` | 至少 1 张图提供 `beforeLabel / afterLabel / beforeMarkup / afterMarkup / sliderLabel` |
| `interactions` | 至少 3 种：`hotspot-click` / `mode-switch` / `before-after-slider` / `drag-token` / `click-cell` / `legend-toggle` / `jump-to-frame` |
| `draggables` | 可选，声明 `id / axis / min / max / valueLabel / onValueText`，用于挡板、分割线、窗口边界、K、n 等 |
| `legend` | 可选，至少 2 个可开关图例，开关后对应 SVG 图层显隐 |
| `frameLinks` | 可选，热点 ID → 目标场景 ID + 帧号，点击后切到该场景并跳帧 |

### 5.4 动画场景 `AnimationScene`

| 字段 | 约束 |
| :--- | :--- |
| `id / title / kind` | `kind` 为 `trace` / `contrast` / `variant`；`trace` 恰好 1 个主解法；`contrast` ≥1；Hard 至少再 1 个 `variant` |
| `visualizerType` | 必须是 13 个已注册渲染器之一 |
| `summary` | 80~150 字，说明该动画演示什么、与另一动画区别 |
| `presets` | 恰好 3 个：`常规 / 边界 / 反直觉或最坏`；每个含 `label / value / explanation` |
| `inputHint` | `hint / placeholder / example / limits`，写清格式、范围、非法输入规则 |
| `parseInput` | 同步函数，返回 `ok / data / error`；空串、超长、非法字符、空数组、非法树/矩阵/链表结构都给温和中文错误，不抛异常 |
| `code` | `py` / `js` 两份完整可读代码，建议 12~45 行；同一算法逻辑，注释解释关键行 |
| `lineNotes` | 关键代码行号 → 中文说明，支持代码行悬停/点击展示 |
| `generateSteps` | 同步、纯函数、返回不可变 `StepFrame[]`；主 trace 15~120 帧，contrast/variant 8~80 帧；全局上限 500 |
| `invariantText` | 该场景维护的不变量，逐帧可在变量面板/步骤区显示 |
| `quizPromptCount` | 实际帧中 `quizPrompt` 数量 ≥1；Hard 主 trace ≥2 |
| `ariaLabel` | SVG 舞台无障碍描述 |

### 5.5 帧 `StepFrame`

沿用 `SPEC.md` 4.3 的全部字段，并增加：

| 字段 | 约束 |
| :--- | :--- |
| `invariant` | 可选：当前帧对应不变量的一句中文 |
| `why` | 可选：本步“为什么这样做”的具体数值解释 |
| `annotation` | 可选：给 SVG 舞台顶部/底部的短标注 |
| `figureLink` | 可选：关联的热点 ID / 图视角，用于图解与动画双向定位 |

必须保留 `stepIndex / title / description / codeLines{py,js 均为 1-based} / variables[{name,value,changed}] / visual / quizPrompt?`；`quizPrompt` 的 `answerIndex` 必须在 `options` 范围内，解析失败时播放器可优雅跳过。

### 5.6 本地状态 `algo_hot100_state_v1`

| 字段 | 说明 |
| :--- | :--- |
| `lastProblemId` | 上次访问题目；无记录为空 |
| `filters` | `category / difficulty / status / query`，仅题库首页偏好 |
| `problems` | 以 `lcXXXX` 为键的逐题进度 |
| `problems[id].status` | `not-started / in-progress / completed` |
| `problems[id].visitedScenes` | 已访问场景 ID 去重数组 |
| `problems[id].quizScore / quizTotal` | 自测成绩 |
| `problems[id].completedAt / updatedAt` | 时间戳 |

`hot100-storage.js` 须提供：`getHot100State / getProblemProgress / markProblemStatus / recordSceneVisit / saveProblemQuizResult / getLastVisitedProblemId / setHot100Filters / resetHot100Progress`。所有读写包 try/catch，旧数据/异常 JSON/原型污染键都规范化为默认状态。

与旧 Key 的关系：

1. `theme / codeLang / predictMode` 继续由 `algo_tutorial_state_v1` 管理，不重复存储。
2. `storage.js` 改用 `storage-keys.js` 常量；`resetAllProgress()` 清空两个 Key 的进度，但保留主题、语言、预测偏好。
3. 题库首页另提供“仅重置 Hot 100 进度”按钮；首页现有“重置学习进度”文案应明确包含 Hot 100。
4. 旧 16 专题的 `topics` 字段不受影响。

---

## 6. 动画、图片互动与渲染器规范

### 6.1 数量下限（可机器校验）

| 指标 | 全站下限 |
| :--- | ---: |
| 题目 | 100 |
| 独立动画场景 | ≥200（100 trace + 100 contrast；所有 Hard 题再加 variant） |
| 预计算总帧数 | ≥3000 |
| 交互式 SVG 图解 | ≥200（每题 ≥2） |
| 图解视角 | ≥400（每图 ≥2） |
| 可点击热点说明 | ≥1600（每视角 ≥4） |
| 前后对比滑杆图 | ≥100（每题至少 1 张图具备） |
| “预测下一步”检查点 | ≥200（每场景 ≥1） |
| 预设用例 | ≥600（每场景 3 个） |
| 课后自测题 | ≥300（每题 ≥3） |
| 错误/正确写法对照 | ≥200（每题 ≥2） |

### 6.2 四类互动必须同时存在

1. **图解热点互动**：点击/触摸/键盘 Enter/Space 选中 SVG 区域，右侧说明卡更新，`.is-selected` 高亮；默认选中第 1 个热点。
2. **视角切换 + 前后对比**：例如“暴力 / 优化”“递归 / 迭代”“正确 / 常见错误”；拖动滑杆显示 before/after 两层 SVG，桌面与 375px 移动端都可操作。
3. **图元级互动**：点击数组格、树节点、矩阵格、图边、区间条、桶、堆节点；可拖动挡板/窗口边界/分割线/K/n/皇后位置，拖动时显示具体数值与即时解释。
4. **动画帧互动**：播放器重置、上一步、播放/暂停、下一步、倍速、进度条、快捷键、预测下一步；从图解热点可跳到对应场景帧。

### 6.3 17 类图解母题（防止 100 张图复制同一模板）

| 分类 | 至少一种专属图形母题 |
| :--- | :--- |
| 哈希 | 键→桶→链/计数卡；点击显示补数、冲突、探测路径 |
| 双指针 | 可拖 L/R 的数组轴、水位阴影、已处理区间分色 |
| 滑动窗口 | 可拖 right/left 的伸缩尺、违规红闪、计数集合 |
| 子串 | 前缀和折线两点差值、need/window 计数面板、固定窗一进一出 |
| 普通数组 | 原地分区色块、前缀/后缀辅助行、轮转反转前后对比 |
| 矩阵 | 层边界、螺旋路径箭头、四格旋转环、右上淘汰行列 |
| 链表 | 双行链表、dummy、断链/重连弧线、random 跨节点弧 |
| 二叉树 | 递归调用栈、路径/徽章、遍历时机、后序返回箭头 |
| 图论 | 网格染色波纹、入度徽章、有向边、Trie 字符边 |
| 回溯 | 动态生长决策树、选/撤销箭头、剪枝红节点、used 标记 |
| 二分 | 区间不变量条、淘汰半区、折线断点、双数组分割线 |
| 栈 | U 型容器、单调性淘汰、下标辅助行、栈顶弹出与宽度扩散 |
| 堆 | 完全二叉树 ↔ 数组下标联动、双堆平衡、门槛堆 |
| 贪心 | 覆盖条、跳跃层级、最后出现位置、股票折线低点 |
| DP | 一维 dp 状态行、来源箭头、滚动数组前后对比、递归重复子树 |
| 多维 DP | 二维表依赖箭头、操作来源三色、最优路径回溯 |
| 技巧 | 异或位表、抵消计数器、三区间荷兰旗、隐式链表环 |

### 6.4 保留的 7 个渲染器

`array`、`linked-list`、`stack-queue`、`tree`、`graph`、`matrix-dp`、`complexity-chart` 的数据契约保持不变；`renderVisual(svgEl, payload)` 继续做类型规范化、未知类型友好空状态、异常捕获。

### 6.5 新增 6 个渲染器契约

| 渲染器 / type | 载荷字段 | 典型题目 | 绘制/交互要求 |
| :--- | :--- | :--- | :--- |
| `hash-map` | `buckets[{key,items,state}]`、`probePath`、`hotKey`、`highlightEntry`、`collisionChain`、`sidePanel`、`capacity` | 1、49、128、560、146、347 | 桶网格 + 键值胶囊；冲突链、查找/插入探测路径高亮；`hotKey` 微光；计数差面板 |
| `interval-timeline` | `lanes[{title,intervals[{start,end,label,state}]}]`、`sweepLine`、`coverage`、`pointers`、`axisLabel` | 56、45、763、128、148 | 多条水平区间条、刻度轴、扫描线、覆盖阴影；重叠/包含/相离分色；拖动 sweepLine 位置 |
| `matrix-grid` | `cells[[{value,state,label}]]`、`path`、`arrows`、`layerBounds`、`rowMarks`、`colMarks`、`rotations`、`sidePanel` | 73、54、48、240、79、200 | 自适应网格；路径箭头与访问顺序编号；四条层边界；旋转弧线；行列标记；单元格点击命中检测 |
| `hybrid-structure` | `panels[{id,title,kind,items,nodes,edges,badge}]`、`links[{fromPanel,fromId,toPanel,toId,label,state}]`、`operation` | 138、23、146、295、75、34 | 同屏 2~3 个结构面板（哈希+链表、双堆、堆+链表、多个链表+优先队列）；跨面板连线、操作标签、容量/平衡徽章 |
| `line-chart` | `points[{x,label,value,state}]`、`series[{name,values,colorToken}]`、`segments`、`shadedAreas`、`annotations`、`axis` | 53、121、33、153、77、97 | 折线/柱状混合、局部最大最小高亮、买卖区间阴影、断点标记、逐点注释；点击点显示值 |
| `partition-search` | `leftSeq`、`rightSeq`、`cutLeft`、`cutRight`、`range`、`candidate`、`invalidZones`、`pointers`、`formulaText` | 4、41、63、64、65、105、108、287 | 双序列分割线、左右半区着色、二分范围框、非法区叉号、候选值高亮、公式条；拖动 cut 位置 |

统一要求：

1. `viewBox="0 0 760 360"`，`preserveAspectRatio="xMidYMid meet"`，导出命名 `render` 并可默认导出。
2. 只使用 `state-idle / state-active / state-swap / state-done / state-error` 与 Tokens CSS 变量；明暗主题文字对比度满足 WCAG AA。
3. 空数组、越界坐标、缺失字段、超长文本均优雅降级/截断，不抛异常、不产生 NaN 路径。
4. 元素尽量带 `data-id` / `data-edge` / `data-hotspot`，方便命中、跳帧与自动化测试。
5. 位置/颜色变化用现有 `.viz-*` 过渡类，不引入动画库。

### 6.6 高级交互图控制器 `hot100-figure.js`

提供 `mountInteractiveFigure(container, config, options)`，返回 `setMode / selectHotspot / setBeforeAfter / setLegend / jumpToFrame / destroy`。

1. 复用 `diagram.js` 的热点、视角、无障碍行为（含 `tabindex` / `role=button` / Enter/Space）。
2. 新增 before/after 滑杆：两层 SVG 以 `clip-path` 或等效原生方式随 range 变化；显示左右标签与当前百分比。
3. 新增可拖拽图元：按 `data-draggable` 和 axis/min/max 更新位置与说明卡；不会改变算法帧数据，仅改变图解视角。
4. 图例开关：按 `data-legend-group` 显隐图层；至少“当前比较 / 已处理 / 答案”等语义组。
5. 图解跳帧：热点含 `relatedFrame` 时触发自定义事件 `algo:hot100-jumpframe`，由 runner 切换场景并调用 `player.goTo(frame)`。
6. 所有事件用委托，切换模式后仍有效；销毁时移除监听，避免多题/多图内存泄漏。

---

## 7. 共享引擎与页面改造规范

### 7.1 `storage-keys.js` 与 `storage.js`

1. 新增两个常量导出：`MAIN_STORAGE_KEY = "algo_tutorial_state_v1"`、`HOT100_STORAGE_KEY = "algo_hot100_state_v1"`。
2. `storage.js` 全部读写改用 `MAIN_STORAGE_KEY`；`resetAllProgress()` 额外移除 `HOT100_STORAGE_KEY`，保留 `theme / codeLang / predictMode`。
3. 不得改变既有 `getState / setTheme / setCodeLang / ...` 的导出签名。

### 7.2 `layout.js` 向后兼容扩展

`initPageLayout(options)` 增加可选参数：

| 参数 | 默认值 | Hot 100 页用法 |
| :--- | :--- | :--- |
| `navItems` | 由 `TOPICS_CATALOG` 映射的 16 项 | `getHot100NavItems()`，100 项，带 17 个分类分组标题 |
| `activeNavId` | 等价现有 `activeTopicId` | 当前 `lcXXXX` |
| `progressItems` | `TOPICS_CATALOG` | `HOT100_CATALOG` |
| `progressReader` | 读 `getState().topics` | 读 `hot100-storage.js` 的逐题状态 |
| `progressLabel` | `已完成 X / 16` | `已完成 X / 100` |
| `hot100Href` | 由显式 `basePath` 生成 | 保持显式相对路径 |
| `sidebarScrollToActive` | `false` | `true`，打开时把当前题滚动到侧栏可视区 |

顶栏新增一个紧凑的 `Hot 100` 链接；顶栏、侧栏进度条按 `progressItems.length` 显示。原有 16 专题页不传新参数时行为 100% 不变。

### 7.3 题库首页 `hot100/index.html` + `hot100-hub.js`

1. 顶部 Hero：定位“100 道经典真题，按算法直觉重学一遍”；`继续上次刷题`、`从 LC 1 开始`、总进度 `X / 100`、统计卡：100 题、17 分类、≥200 段动画、≥200 张交互图解、Python + JS。
2. 4 轮次路线图：R1~R4，显示每轮分类、题数、完成数、进度条、分类跳转标签。
3. 筛选栏：分类下拉/胶囊、难度、学习状态、关键词搜索（题号、中文名、标签、信号词、分类、一句话简介）、“仅看未完成”、结果计数、`清除筛选`。
4. 题目卡片网格：LC 编号、标题、难度徽章、分类、预计用时、信号词、状态圆点、自测得分、主可视化器小图标；点击直达 `hrefHot`。
5. 底部：`重置 Hot 100 进度`（确认弹窗）、返回 16 专题首页、GitHub Pages 子路径兼容说明。
6. 筛选偏好写 `algo_hot100_state_v1.filters`，刷新恢复；主题/语言仍由旧 Key 管理。
7. 题库首页不得 import 100 个内容模块，只 import `hot100-catalog.js` 与 `hot100-storage.js`。

### 7.4 统一逐题页 `hot100/problem.html`

HTML 保持约 25~30 行骨架：内联 favicon、主题预应用、`tokens.css / base.css / lesson.css / visualizers.css / hot100.css`、`#app-shell`、模块脚本调用 `mountHot100ProblemPage()`。

`hot100-runner.js` 流程：

1. 从 URL query 读取 `id`；只允许匹配 `^lc[0-9]{4}$` 且存在于 catalog；非法时显示友好错误 + 返回题库按钮，不崩溃。
2. 无 `id` 时优先跳到 `lastProblemId`，再回退 `lc0001`；使用 `history.replaceState` 保持 URL 干净。
3. 从 `manifest.js` 取当前 ID 的加载器，动态导入唯一内容模块；加载失败显示可重试提示。
4. 调用 `initPageLayout({ basePath: "..", showSidebar: true, navItems, activeNavId, progressItems, progressReader, breadcrumbs: [Hot 100, 当前题] })`。
5. 按 7.5 的 10 大板块追加内容；`insertAdjacentHTML("beforeend", ...)` 保留面包屑，不覆写 `mainEl.innerHTML`。
6. 每个动画场景创建独立 SVG 舞台、`createPlayer`、`createCodePanel`、变量面板、输入栏、预测卡；非激活场景暂停，键盘快捷键只对可见场景生效。
7. Tab/场景切换更新 `?scene=<sceneId>`；支持浏览器前进/后退；直达未知场景回退到主 trace。
8. 语言切换事件 `algo:langchange` 同步所有场景的 `codePanel.setLanguage`。
9. 图解跳帧事件切换场景并 `goTo(frame)`；从帧也可反向高亮关联热点。
10. 进入题目/场景时调用 `recordSceneVisit(id, sceneId)`；首次访问把状态由 `not-started` 升为 `in-progress`。
11. 自测完成后 `saveProblemQuizResult`；`标记本题已完成`与取消标记同步状态徽章和顶栏进度。
12. 上一题/下一题按 `order` 生成，边界显示文案而非断链。

### 7.5 逐题页 10 大教学板块

| 板块 | 内容 |
| ---: | :--- |
| 01 | 题目头：LC 编号、中文标题、难度、分类、信号词、预计用时、状态、上一题/下一题、关联专题快捷链接 |
| 02 | 题意与示例：通俗重述、≥2 示例、约束逐条解释、术语卡、3 层渐进提示 |
| 03 | 生活类比 + 第 1 张交互式原理图解（热点/视角/前后对比/拖拽） |
| 04 | 暴力痛点 vs 优化直觉：左右对照 + 第 1 段 contrast 动画入口或缩略对比图 |
| 05 | 核心思路/不变量 + 第 2 张交互式推导图解（公式、状态来源、边界、错误做法） |
| 06 | **多动画实验室**：场景 Tab、每个场景的预设/自定义输入、SVG 舞台、播放器、步骤解说、预测卡、变量监视、Python/JS 双语代码、代码行注释 |
| 07 | 逐数值演练 + 通俗正确性说明 + 复杂度拆解（含空间来源、最好/最坏/均摊） |
| 08 | 常见踩坑（错误/正确对照）、边界清单、≥2 个面试追问与回答要点 |
| 09 | 3~5 道交互自测，即时判题与解析，完成后显示得分与建议 |
| 10 | 关联题/关联专题、完成打卡、下一题按钮、返回题库与 16 专题路线 |

### 7.6 首页 `index.html` 改造

1. Hero 改为“16 大专题 + 100 道 Hot 100 真题”，新增主按钮 `开始刷 Hot 100 → ./hot100/index.html`。
2. 统计卡增加或替换为：`16 专题`、`100 真题`、`40+ 原专题动画`、`200+ Hot100 动画`、`Python + JS`、`0 依赖`。
3. 进度总览新增 Hot 100 完成度 `X / 100` 与独立进度条；原 16 专题进度不变。
4. 路线图后新增一张“实战题库”卡片，含 17 分类/4 轮次摘要与题库入口。
5. 搜索/筛选继续只作用于 16 专题卡片，避免与题库搜索混淆；文案明确“题库内可搜题号与题目”。
6. `阅读 README/SPEC` 或 footer 中加入 `HOT100_SPEC.md` 指引。

### 7.7 文档与校验脚本

1. `README.md`：新增 Hot 100 启动入口、目录、筛选/进度/多动画使用说明；强调仍须静态服务器、无 `file://`、无外部依赖。
2. `SPEC.md`：不重写原规范，只在文末“扩展”一节说明 Hot 100 由 `HOT100_SPEC.md` 定义，原 16 专题保持冻结。
3. `validate-hot100.cjs`：按第 10 节实现全量检查，不修改现有 `validate.cjs`。

---

## 8. 视觉、可访问性与性能约束

1. 颜色只来自 `tokens.css`；新增 CSS 使用现有 `--*` 变量与 `.badge / .btn / .card / .topic-card / .lesson-section` 等组件类扩展。
2. 题目难度徽章统一 `data-difficulty="简单|中等|困难"`，三种颜色在明暗主题都满足 WCAG AA。
3. 100 项侧栏按 17 分类分组，分类标题 `sticky`；当前题高亮并自动滚入视野；移动端抽屉沿用 `layout.js` 交互。
4. 所有 SVG 有 `role="img"` 与中文 `aria-label`；热点可 Tab 聚焦、Enter/Space 触发；Tab 场景有 `role="tablist/tab/tabpanel"` 与 `aria-selected`。
5. 375px 宽度无水平溢出；`760x360` SVG 等比缩放；动画实验室双栏在 `<1024px` 上下堆叠；按钮/滑块触控目标 ≥40px。
6. `prefers-reduced-motion` 下关闭非必要 CSS 过渡，但步进、上/下一步与进度条仍可用。
7. 题库首页只加载 catalog（约 100 条轻量元数据）；逐题页只加载 manifest + 当前 1 个数据模块；不得在 manifest 顶层 eager import 全部内容。
8. 所有数据模块为纯 ES Module；`generateSteps` 同步、无 DOM、无网络、无 `async/await + sleep`、无定时器；帧数组在生成后不随播放被原地改写。
9. 不新增外部字体、图片、脚本、iframe、CDN 请求；不产生 `/favicon.ico` 404。
10. GitHub Pages 根目录与子路径两种部署都使用同一套相对路径；query 参数不参与静态资源路径解析。

---

## 9. 分阶段施工指南（给后续模型）

> 每一批次完成后先运行 `validate-hot100.cjs` 的当前可用检查，并通过静态服务器做浏览器抽查，再进入下一批；**禁止一次生成 100 个内容模块后集中调试**。

### 批次 0：基础契约与回归保护

1. 新建 `HOT100_SPEC.md`（本轮已完成）、`shared/js/storage-keys.js`、`shared/css/hot100.css`。
2. 修改 `storage.js` 使用常量并在重置时清理 Hot 100 Key。
3. 扩展 `layout.js` 可选导航/进度源/Hot 100 顶栏入口；不传新参数时行为不变。
4. 新建 `hot100-catalog.js`：写全 17 分类、4 轮次、100 题元数据。
5. 新建 `hot100-storage.js`：状态规范化与全部 API。
6. **检查点**：现有首页、16 专题页全部打开无控制台错误；主题/语言/进度不变；catalog 100 项 ID、order、题号、分类计数无误。

### 批次 1：图形与交互基础设施

1. 新增 6 个渲染器，更新 `visualizers/index.js` 与 `visualizers.css`（仅追加新类）。
2. 新增 `hot100-figure.js`，实现热点/视角/前后对比/拖拽/图例/跳帧。
3. 对 13 类 payload 用空值、越界、超长文本做降级测试。
4. **检查点**：原 7 类可视化无回归；新 6 类均能在 `760x360` 舞台渲染且不抛异常。

### 批次 2：题库壳与首页联动

1. 新增 `hot100/index.html`、`hot100/problem.html`、`hot100-hub.js`、`hot100-runner.js`、`hot100/data/manifest.js`。
2. 修改 `index.html` 首页入口、统计、进度、实战题库卡；修改 `README.md` / `SPEC.md` 附录。
3. 先让题库首页、逐题骨架、筛选、侧栏、场景 Tab、非法 ID、上一题/下一题工作；manifest 可只注册随后首批完成的真实数据模块。
4. **检查点**：题库首页筛选/进度/搜索/深链；逐题页无数据模块时显示友好占位而非报错；相对路径在静态服务器子路径模拟下正常。

### 批次 3~12：内容模块，每批 10 题

按 `HOT100_CATALOG.order` 每 10 题为一组，依次完成对应 `hot100/data/lcXXXX.js` 并注册到 manifest：

| 批次 | order | 覆盖重点 |
| :--- | :--- | :--- |
| 3 | 1~10 | 哈希、双指针、滑动窗口、子串前缀和 |
| 4 | 11~20 | 困难子串、普通数组、矩阵前半 |
| 5 | 21~30 | 矩阵、链表基础与指针技巧 |
| 6 | 31~40 | K 组翻转、随机指针、排序链表、LRU、树遍历 |
| 7 | 41~50 | BST、构造、路径和、LCA、最大路径和 |
| 8 | 51~60 | 图论、回溯决策树、单词搜索 |
| 9 | 61~70 | 回文分割、N 皇后、二分、括号/最小栈 |
| 10 | 71~80 | 字符串解码、单调栈、堆、双堆、贪心 |
| 11 | 81~90 | 一维 DP、背包、LIS、最长有效括号 |
| 12 | 91~100 | 多维 DP、技巧类与收尾 |

**每题完成自查**：

1. 正文 ≥1200 汉字；10 大板块字段齐全；3 层提示、3 类边界、≥2 组踩坑、≥2 个追问、3~5 道自测。
2. ≥2 张交互图、每图 ≥2 视角、每视角 ≥4 热点、至少 1 张前后对比滑杆、≥3 类互动。
3. 普通/中等 ≥2 场景，困难 ≥3 场景；每场景 3 个预设、非法输入校验、≥8 帧、≥1 个 `quizPrompt`。
4. `py / js` 代码行号从 1 开始，所有 `codeLines` 在代码实际行范围内；播放中切换语言无错行。
5. `variables` 的 `changed` 与当帧真实变化一致；`visual.type` 已注册；不出现 NaN 坐标/空载荷崩溃。
6. `generateSteps` 有 `MAX_STEPS=500` 保护，帧数组不可变；`parseInput` 不抛异常。
7. `description` 含具体数值；禁止“显然/易知/很简单”。
8. 用默认预设在浏览器完整播放、上一步、拖进度条、重置、切换图解热点与场景、答题、刷新，状态与画面幂等。

### 批次 13：全量校验、文档与回归

1. 完成 `validate-hot100.cjs` 全量检查。
2. 抽查 100 个 URL、所有分类筛选、17 个分类首题、全部 Hard 题第三场景、Light/Dark、375px、键盘 Tab、GitHub Pages 子路径模拟。
3. 回归 16 专题页与首页；确认无 404、无 console error、无外部请求。
4. 更新 README 中最终统计数字（实际动画数、图解数、热点数、自测数）。
5. 交付时列出“已实现/未实现/已知限制”，不得把占位内容标为完成。

---

## 10. 校验与验收标准

### 10.1 自动校验 `validate-hot100.cjs`

至少检查：

1. `HOT100_CATALOG` 长度 100，`order` 为 1~100 连续，`id` 唯一且符合 `lc[0-9]{4}`，`number` 与第 4 节完全一致，17 分类计数与轮次计数一致。
2. `manifest.js` 中 100 个 ID 与 catalog、100 个 `hot100/data/lcXXXX.js` 文件一一对应；无多余/缺失文件。
3. 每个 `PROBLEM_DATA` 的 ID/题号/标题/难度/分类/order 与 catalog 一致；必填字段齐全；正文汉字数 ≥1200。
4. `figures.length ≥2`；每图 `svgModes.length ≥2`；每视角 `hotspots.length ≥4`；`hotspots[].id` 与 `data-hotspot` 对应；至少 1 张图有 `beforeAfter`；`interactions.length ≥3`。
5. `scenes.length`：简单/中等 ≥2、困难 ≥3；`kind` 至少含 1 个 `trace` 和 1 个 `contrast`；`presets.length === 3`。
6. 每个场景：`parseInput("")`、`parseInput("@@invalid@@")`、超长输入均返回 `ok:false` 且不抛异常；3 个预设全部 `ok:true`。
7. 每个预设调用 `generateSteps`：返回数组、长度在 8~500；`stepIndex` 连续；`title / description` 非空且含数值；`codeLines.py/js` 为 1-based 且不越界；`variables` 为数组；`visual.type` 属于 13 类；`quizPrompt` 的 `answerIndex` 合法；每场景至少 1 个 `quizPrompt`。
8. `quiz.length` 3~5；每题 `answerIndex` 合法且 `explanation` 非空；`pitfalls.length ≥2`；`interview.length ≥2`；`hints.length === 3`。
9. 全站汇总达到 6.1 的数量下限。
10. 扫描新增文件：无 `npm / vite / react / vue / CDN / http(s)://` 第三方资源引用；无以 `/` 开头的页面/资源路径；无 `async` 生成器或 `sleep` 驱动 DOM；所有 `<link>` / `import` 路径可解析。
11. 输出结构化报告：每题正文长度、图解数、视角数、热点数、场景数、帧数、预测点、自测数；失败项必须指出文件、题目 ID、场景 ID 与具体原因。

### 10.2 浏览器验收清单

1. 首页、`hot100/index.html`、100 个 `problem.html?id=lcXXXX`、16 个原专题页均零 console error 与零资源 404。
2. 题库首页分类/难度/状态/关键词/清空筛选与结果计数正确；筛选/主题/语言/进度刷新后保留。
3. 100 题侧栏按分类分组，当前题高亮并滚动可见；上一题/下一题顺序与 catalog 一致；顶栏显示 `X / 100`。
4. 每张交互图：点击热点、快捷热点按钮、键盘聚焦、视角切换、前后对比滑杆、可拖拽图元、图例开关、跳帧均有响应且说明卡同步。
5. 每个动画场景：播放/暂停、上一步/下一步、重置、倍速、进度条、快捷键、`Space/←/→/R`、预测下一步、非法输入提示、自定义输入、语言切换、代码行同步高亮、变量脉冲均正确。
6. 多场景切换时其他播放器暂停；URL `scene` 参数与前进/后退一致；`player.goTo` 任意跳转后画面/变量/代码行幂等。
7. 自测判题、得分保存、完成打卡、取消打卡、继续上次刷题、首页与题库两个重置按钮作用范围符合 5.6。
8. Light/Dark 两套主题下所有 SVG 状态色、文字、徽章、折线、水面、区间、网格清晰；`prefers-reduced-motion` 不破坏步进。
9. 375px 宽度无横向滚动，SVG 自适应，抽屉、Tab、滑杆、按钮可触摸操作。
10. 部署到根路径与模拟 GitHub Pages 子路径时，CSS/JS/动态 import/题目链接/返回首页均正常；无 `/favicon.ico` 请求。
11. 原 16 专题的 8 大板块、播放器、双语代码、热点图、自测与进度保持通过；`validate.cjs` 原有检查不回归。

---

## 11. 交付边界与交接说明

1. 本轮交付物仅为 `HOT100_SPEC.md`；尚未创建/修改任何代码、页面、样式、数据模块或原有文档。
2. 后续模型应以本文件第 4 节清单作为“题目、顺序、难度、渲染器、互动重点”的唯一事实来源，以 `SPEC.md` 作为基础架构事实来源；冲突时基础架构看 `SPEC.md`，Hot 100 内容看本文件。
3. 若某题确实难以在 500 帧内完成，必须缩小预设规模并在 `inputHint.limits` 明示，不允许截断后给出错误结论；动画仍须覆盖关键决策与结束状态。
4. 不允许用“通用数组图 + 空泛说明”凑足 100 题；第 6.3 的 17 类母题与第 4 节逐题互动重点必须可辨认。
5. 完成后应在交付说明里给出机器校验结果、浏览器抽查样本、实际动画/图解/热点总数与任何已知限制。
