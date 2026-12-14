# 算法面试重构学习网站 — 完整工程实施规范 (SPEC)

> **文档定位**：本规范为多页面交互式算法学习网站的完整工程与内容蓝图。  
> **阅读对象**：开发者与轻量级大语言模型（如 DeepSeek V4.1 Flash Free 等）。文档中所有目录、文件名、数据结构、渲染接口、状态机与验收标准均已**显式锁定**，模型在实现时必须严格遵守，不得擅自更改接口签名或引入构建工具。

---

## 1. 项目概述与核心架构原则

### 1.1 项目目标
构建一个面向**求职面试与系统性重学算法**的多页面纯静态网站，覆盖 **16 大核心算法专题**，兼顾**极致的通俗易懂**（生活类比 + 常见误区拆解 + 面试追问）与**全套交互学习体验**（分步动画播放器、Python & JS/TS 双语代码同步高亮、变量监视、自定义输入测试、交互式原理图解、动画中“预测下一步”挑战、课后自测与本地学习进度追踪）。

### 1.2 技术栈约束（零构建、防踩坑设计）
1. **纯静态技术栈**：原生 `HTML5` + `CSS3`（CSS Variables + Flexbox/Grid）+ 原生 `ES2022 JavaScript`（`<script type="module">`）。
2. **零外部依赖**：
   - 严禁使用 `npm`、`webpack`、`vite`、`React`、`Vue`、`Tailwind`、`D3.js`、`Prism.js` 或任何需要编译打包或依赖 CDN 的第三方库。
   - 所有图标、示意图、算法可视化动画均使用**原生内联 SVG** 渲染，确保离线可运行、永不失效、支持明暗双主题。
   - 本地代码语法着色由 `shared/js/code-panel.js` 内置轻量正则词法高亮器实现。
3. **运行方式**：由于使用原生 ES Modules，本地需通过任意静态文件服务器访问（不可直接 `file://` 双击打开）：
   - `python -m http.server 8080` 或 `npx serve .` 或 VS Code Live Server。
   - 根目录提供 `README.md` 与一键启动脚本 `start-server.bat` / `start-server.sh`。
4. **GitHub Pages 原生兼容（严禁根绝对路径）**：
   - 所有页面引用 CSS/JS/页面链接严格使用相对路径，禁止使用 `/` 开头的根绝对路径，确保项目无论部署在根目录还是 GitHub Pages 子路径（如 `https://<user>.github.io/<repo>/`）均 100% 正常。
   - 根目录包含空文件 `.nojekyll`（禁用 Jekyll 处理）与 `.github/workflows/deploy.yml`（GitHub Actions 自动部署），以及自适应子路径的 `404.html`。
   - 所有 HTML 页面 `<head>` 内联 SVG `<link rel="icon" ...>`，彻底避免 GitHub Pages 控制台出现 `/favicon.ico` 404 报错。

### 1.3 面向轻量模型的防错架构核心
为了保证轻量模型能 100% 稳定实现且不产生状态错乱：
1. **UI 与内容彻底解耦**：
   - 16 个专题 HTML 页面（`topics/01-complexity.html` ~ `topics/16-dp.html`）仅包含约 30 行标准骨架，通过统一引导器 `TopicPageRunner` 挂载。
   - 每个专题的图文讲解、交互图解配置、双语代码、步进生成器与自测题全部集中在一个纯 JS 数据模块（`topics/data/01-complexity.js` ~ `topics/data/16-dp.js`）中。
2. **预计算帧快照架构（Precomputed Step-Snapshot Architecture）**：
   - **禁止**使用 `async/await + sleep()` 边执行算法边操作 DOM（该模式极易产生竞态、无法回退“上一步”、无法拖动进度条）。
   - **必须**由每个算法的 `generateSteps(input)` 函数一次性同步运行算法并返回一个不可变的 `StepFrame[]` 数组（内置最大步数上限 `MAX_STEPS = 500` 防止死循环）。
   - 播放器只维护单一整数索引 `currentStep`，任何操作（播放、暂停、上一步、下一步、拖拽进度条、切换代码语言）均只是幂等地执行 `renderFrame(frames[currentStep])`。

---

## 2. 完整项目目录结构

```text
algo/
├── .nojekyll                           # 禁用 GitHub Pages 默认 Jekyll 解析
├── .github/
│   └── workflows/
│       └── deploy.yml                  # GitHub Pages 官方 Actions 自动部署工作流
├── index.html                          # 首页：求职学习路线图、总进度面板、搜索与专题卡片
├── 404.html                            # GitHub Pages 友好 404 页面（自包含样式，不依赖相对 CSS）
├── README.md                           # 启动说明、目录结构与 GitHub Pages 部署教程
├── start-server.bat                    # Windows 一键启动 python http.server 脚本
├── start-server.sh                     # macOS/Linux 一键启动脚本
├── shared/
│   ├── css/
│   │   ├── tokens.css                  # 设计系统：浅色/深色主题变量、算法状态色板、字体/间距
│   │   ├── base.css                    # 全局 Reset、排版、按钮、卡片、表单、响应式布局
│   │   ├── lesson.css                  # 专题页专属样式：侧边栏、播放器、代码面板、变量监视、测验
│   │   └── visualizers.css             # SVG 可视化公共动画样式（transition、节点高亮、箭头样式）
│   └── js/
│       ├── storage.js                  # localStorage 读写封装（进度、测验分、主题、代码语言偏好）
│       ├── catalog.js                  # 16 个专题元数据注册表（ID、标题、难度、标签、相对路径、前置专题）
│       ├── layout.js                   # 统一顶栏、左侧目录导航、面包屑、主题切换、移动端抽屉菜单
│       ├── code-panel.js               # Python & JS/TS 双语切换、轻量高亮、多行同步高亮、变量监视面板
│       ├── diagram.js                  # 交互式 SVG 原理图解控制器（热点点击/悬停、对比模式切换）
│       ├── player.js                   # 步进动画播放器（播放/暂停/上下步/进度条/倍速/快捷键/预测下一步弹窗）
│       ├── quiz.js                     # 课后自测题组件（判题、解析展示、进度记录）
│       ├── topic-runner.js             # 专题页统一挂载引擎（整合 8 大教学板块、Tab 切换、自定义输入）
│       └── visualizers/
│           ├── index.js                # 可视化器分发路由：renderVisual(svgEl, visualPayload)
│           ├── array.js                # 1. 数组 / 双指针 / 滑动窗口 / 柱状图
│           ├── linked-list.js          # 2. 单双链表 / 外部指针 / 判环回弧
│           ├── stack-queue.js          # 3. 栈 / 队列 / 双端队列
│           ├── tree.js                 # 4. 二叉树 / BST / 堆 / Trie + 辅助调用栈/队列
│           ├── graph.js                # 5. 图论（节点图 / 邻接表 / 网格）+ 辅助距离/队列面板
│           ├── matrix-dp.js            # 6. 二维 DP 表 / 状态转移箭头 / 网格路径
│           └── complexity-chart.js     # 7. 复杂度曲线对比图 + n 滑块交互器
└── topics/
    ├── 01-complexity.html
    ├── 02-array-two-pointers.html
    ├── 03-linked-list.html
    ├── 04-stack-queue.html
    ├── 05-monotonic-stack.html
    ├── 06-hash-table.html
    ├── 07-binary-search.html
    ├── 08-sorting.html
    ├── 09-binary-tree.html
    ├── 10-heap.html
    ├── 11-graph-traversal.html
    ├── 12-graph-advanced.html
    ├── 13-union-find-trie.html
    ├── 14-backtracking.html
    ├── 15-greedy-intervals.html
    ├── 16-dp.html
    └── data/
        ├── 01-complexity.js
        ├── 02-array-two-pointers.js
        ├── 03-linked-list.js
        ├── 04-stack-queue.js
        ├── 05-monotonic-stack.js
        ├── 06-hash-table.js
        ├── 07-binary-search.js
        ├── 08-sorting.js
        ├── 09-binary-tree.js
        ├── 10-heap.js
        ├── 11-graph-traversal.js
        ├── 12-graph-advanced.js
        ├── 13-union-find-trie.js
        ├── 14-backtracking.js
        ├── 15-greedy-intervals.js
        └── 16-dp.js
```

---

## 3. 视觉设计系统 (Design System)

### 3.1 主题与色彩 Tokens (`shared/css/tokens.css`)
网站必须支持 `light`（默认）与 `dark`（通过 `<html data-theme="dark">` 切换）双主题，且算法状态颜色在两种主题下均保持高对比度（满足 WCAG AA）。

```css
:root {
  /* 基础界面色 */
  --bg-page: #f8fafc;
  --bg-surface: #ffffff;
  --bg-subtle: #f1f5f9;
  --bg-code: #0f172a;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --border-color: #e2e8f0;

  /* 品牌主色 */
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-soft: #dbeafe;

  /* 算法可视化固定语义色（必须严格一致） */
  --algo-idle-bg: #ffffff;
  --algo-idle-border: #94a3b8;
  --algo-active-bg: #fef08a;      /* 当前正在检查/比较 */
  --algo-active-border: #eab308;
  --algo-swap-bg: #fed7aa;        /* 正在交换/更新/松弛 */
  --algo-swap-border: #f97316;
  --algo-done-bg: #bbf7d0;        /* 已就位/已访问/命中目标 */
  --algo-done-border: #16a34a;
  --algo-error-bg: #fecaca;       /* 冲突/剪枝/淘汰 */
  --algo-error-border: #dc2626;
  --algo-ptr-a: #2563eb;          /* 主指针 L / i / slow / root */
  --algo-ptr-b: #db2777;          /* 副指针 R / j / fast */
  --algo-ptr-c: #7c3aed;          /* 辅助指针 mid / pivot / curr */
  --algo-window-fill: rgba(37, 99, 235, 0.10);
  --algo-window-stroke: #2563eb;

  /* 排版与圆角 */
  --font-sans: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-mono: ui-monospace, "Cascadia Code", "Fira Code", Consolas, monospace;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
}

html[data-theme="dark"] {
  --bg-page: #0b1120;
  --bg-surface: #111827;
  --bg-subtle: #1e293b;
  --bg-code: #020617;
  --text-primary: #f1f5f9;
  --text-secondary: #cbd5e1;
  --text-muted: #94a3b8;
  --border-color: #334155;

  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --accent-soft: rgba(59, 130, 246, 0.18);

  --algo-idle-bg: #1e293b;
  --algo-idle-border: #475569;
  --algo-active-bg: #713f12;
  --algo-active-border: #facc15;
  --algo-swap-bg: #7c2d12;
  --algo-swap-border: #fb923c;
  --algo-done-bg: #14532d;
  --algo-done-border: #4ade80;
  --algo-error-bg: #7f1d1d;
  --algo-error-border: #f87171;
  --algo-window-fill: rgba(59, 130, 246, 0.18);
  --algo-window-stroke: #60a5fa;
}
```

### 3.2 页面布局与响应式断点
- **桌面端 (`>= 1024px`)**：
  - 顶部固定导航栏（高度 `60px`）：Logo + 返回首页 + 当前专题名称 + 全局学习进度徽章 + 代码语言默认切换 + 主题切换按钮。
  - 左侧固定专题目录栏（宽度 `260px`，可折叠）：列出 1~16 专题及完成状态圆点（未开始/进行中/已完成）。
  - 右侧主内容区（最大宽度 `1120px` 居中）：
    - 在“算法动画实验室”模块内，采用**左/右双栏布局**：左侧（`58%`）为 SVG 可视化舞台 + 播放器控制条 + 步骤解说区；右侧（`42%`）为 变量监视面板 + Python/JS 双语代码高亮面板。
- **平板与移动端 (`< 1024px`)**：
  - 左侧目录栏收起为顶部汉堡抽屉菜单；
  - 动画实验室转为**上下堆叠**（上方可视化舞台与播放器，下方代码与变量监视）。

---

## 4. 核心数据模型与状态机规范

### 4.1 专题数据模块契约 (`topics/data/XX-*.js`)
每个专题 JS 文件必须默认导出一个名为 `TOPIC_DATA` 的对象（`export default TOPIC_DATA;`），严格符合以下结构：

```js
/**
 * @typedef {Object} TopicData
 * @property {string} id                  // 如 "02-array-two-pointers"
 * @property {number} order               // 1..16
 * @property {string} title               // 中文标题，如 "数组、双指针与滑动窗口"
 * @property {string} subtitle            // 一句话定位，如 "把 O(n²) 暴力枚举降维成 O(n) 线性扫描的利器"
 * @property {"基础"|"核心"|"进阶"} level
 * @property {string} estimatedTime       // 如 "45 分钟"
 * @property {string} analogyHtml         // 板块1：生活类比开篇 HTML
 * @property {string} bruteVsOptimalHtml  // 板块2：暴力解法痛点 vs 优化核心直觉对比 HTML
 * @property {DiagramConfig} diagram      // 板块3：交互式 SVG 原理图解配置
 * @property {AlgoLesson[]} lessons       // 板块4-5：2~4 个具体算法实验（同页 Tab 切换）
 * @property {PitfallItem[]} pitfalls     // 板块6：常见踩坑与面试追问
 * @property {ComplexityRow[]} cheatsheet // 板块7：复杂度与适用场景速查表
 * @property {QuizQuestion[]} quiz        // 板块8：3~5 道课后理解自测题
 */
```

### 4.2 算法实验配置 (`AlgoLesson`)
```js
/**
 * @typedef {Object} AlgoLesson
 * @property {string} id                  // 如 "container-with-most-water"
 * @property {string} title               // 如 "对撞指针：盛最多水的容器"
 * @property {string} problemSummary      // 题目背景与核心思路（150字内通俗说明）
 * @property {string} visualizerType      // "array"|"linked-list"|"stack-queue"|"tree"|"graph"|"matrix-dp"|"complexity-chart"
 * @property {PresetInput[]} presets      // 2~3 个预设用例（常规、边界、最坏情况）
 * @property {InputFieldConfig} inputHint // 自定义输入格式提示与示例，如 "输入逗号分隔整数，如: 1,8,6,2,5,4,8,3,7"
 * @property {(rawInput: string) => { ok: boolean, data?: any, error?: string }} parseInput
 * @property {{ py: string, js: string }} code  // 双语完整可阅读代码（每行简洁，建议 12~30 行）
 * @property {(parsedData: any) => StepFrame[]} generateSteps
 */
```

### 4.3 步进动画帧快照 (`StepFrame`)
**所有可视化动画都必须通过 `StepFrame` 驱动，行号从 `1` 开始计数**：

```js
/**
 * @typedef {Object} StepFrame
 * @property {number} stepIndex           // 0, 1, 2...
 * @property {string} title               // 简短动作标题，如 "比较左右指针高度"
 * @property {string} description         // 结合具体数值的大白话解释
 * @property {{ py: number[], js: number[] }} codeLines // 本步同步高亮的 1-based 行号数组
 * @property {Array<{ name: string, value: string, changed?: boolean }>} variables // 变量监视面板
 * @property {VisualPayload} visual       // 传给对应 visualizer 的渲染载荷（见第 6 节）
 * @property {FrameQuizPrompt} [quizPrompt] // 可选：在此步触发“预测下一步”互动问答
 */

/**
 * @typedef {Object} FrameQuizPrompt
 * @property {string} question            // 如 "当前 height[L]=1 < height[R]=7，下一步应该移动哪个指针？"
 * @property {string[]} options           // 2~4 个选项
 * @property {number} answerIndex         // 正确选项索引
 * @property {string} explanation         // 选择后的即时通俗解析
 */
```

### 4.4 本地持久化 Schema (`shared/js/storage.js`)
所有状态存储在 `localStorage` 的单一 Key `algo_tutorial_state_v1` 下：

```json
{
  "theme": "light",
  "codeLang": "py",
  "predictMode": true,
  "topics": {
    "01-complexity": {
      "status": "completed",
      "visitedLessons": ["growth-curves"],
      "quizScore": 4,
      "quizTotal": 4,
      "updatedAt": 1765600000000
    }
  }
}
```
并提供 `getState()`, `setTheme(theme)`, `setCodeLang(lang)`, `setPredictMode(bool)`, `markTopicStatus(topicId, status)`, `recordLessonVisit(topicId, lessonId)`, `saveQuizResult(topicId, score, total)`, `resetAllProgress()`。

---

## 5. 共享引擎与核心交互组件规范 (`shared/js/`)

### 5.1 统一页面骨架与导航 (`layout.js` & `catalog.js`)
- `catalog.js` 导出 `TOPICS_CATALOG`（长度 16 的有序数组），每项包含 `{ id, order, slug, title, category, level, estimatedTime, prerequisites, tags, href }`。其中 `href` 统一写相对仓库根目录的路径（如 `"topics/01-complexity.html"`）。
- `layout.js` 提供 `initPageLayout({ activeTopicId, breadcrumbs, basePath = "." })`：
  1. **显式路径前缀 `basePath`**：首页传 `basePath: "."`，专题页（`topic-runner.js`）传 `basePath: ".."`。所有首页链接拼为 `${basePath}/index.html`，专题链接拼为 `${basePath}/${topic.href}`。禁止从 `location.pathname` 猜测路径（防止仓库名恰好含 `topics` 时出错）。
  2. 渲染顶部导航栏（返回首页、主题切换、`Python / JS` 默认语言切换、整体完成进度条 `X / 16`）。
  3. 渲染左侧专题目录，依据 `storage.js` 为每个专题显示圆点徽章（灰=未开始，蓝=学习中，绿勾=已完成）。
  4. 绑定移动端目录抽屉开关。

### 5.2 步进动画播放器 (`player.js`)
`createPlayer({ container, onFrameChange, onPredictCorrect })` 必须具备以下控件与行为：
1. **控制按钮**：
   - `重置`（回到第 0 步）
   - `上一步`（`currentStep - 1`，第 0 步时禁用）
   - `播放 / 暂停`（默认每步间隔 `900ms`）
   - `下一步`（`currentStep + 1`，最后一步时禁用）
   - `倍速选择`：`0.5x` (1800ms)、`1x` (900ms)、`1.5x` (600ms)、`2x` (450ms)
   - `进度条滑块` (`<input type="range" min="0" max="frames.length - 1">`) + `步骤计数 12 / 34`
   - `“预测下一步”挑战开关`（Checkbox：开启后遇到带 `quizPrompt` 的帧且尚未答过时，自动暂停播放并在步骤区弹出预测卡片，用户选对后继续，选错显示解析并允许再选或跳过）。
2. **键盘快捷键**（当焦点不在 `<input>` / `<textarea>` 时生效）：
   - `Space`：播放/暂停
   - `ArrowLeft`：上一步
   - `ArrowRight`：下一步
   - `R`：重置

### 5.3 双语代码面板与变量监视 (`code-panel.js`)
1. **双语 Tab 切换**：`Python` 与 `JavaScript (ES6+)` 切换按钮，点击立即更新全局语言偏好，并按当前帧的 `codeLines[lang]` 重新高亮。
2. **轻量内置语法高亮**：
   - 将代码按行切分，每行渲染 `<div class="code-line" data-line="1"><span class="ln">1</span><span class="lc">...</span></div>`。
   - 仅高亮关键字（`def/return/if/else/elif/for/while/in/not/and/or/class/function/const/let/var`）、数字、字符串、注释（`#` 与 `//`），使用纯文本转义防止 XSS，禁止复杂的嵌套解析避免误伤字符。
3. **自动滚动**：当高亮行超出容器可视区时，调用 `element.scrollIntoView({ block: "nearest", behavior: "smooth" })`。
4. **变量监视面板（Variables Watch）**：
   - 以胶囊标签格展示当前帧的 `variables`；`changed: true` 的变量显示橙色微光脉冲边框，让用户一眼看清本步改了哪个变量。

### 5.4 交互式 SVG 原理图解 (`diagram.js`)
每个专题的“板块 3：交互式原理解剖图”使用统一格式 `DiagramConfig`：
```js
/**
 * @typedef {Object} DiagramConfig
 * @property {string} title
 * @property {string} instruction          // 提示用户操作，如 "点击下方图形中的不同区域或切换模式，查看指针移动规律"
 * @property {Array<{ id: string, label: string, svgMarkup: string, hotspots: Array<{ id: string, title: string, detail: string }> }>} modes
 */
```
- **交互要求**：
  1. `modes` 允许切换 1~3 个视角（例如：“闭区间 `[L, R]`” vs “左闭右开 `[L, R)`”；或“正确做法” vs “常见错误”）。
  2. `svgMarkup` 中的元素带有 `data-hotspot="hotspot-id"` 与 `class="diagram-hotspot"`（鼠标变为手型、有虚线/微光提示可点击）。
  3. 点击任意热点后：SVG 中对应元素加上 `.is-selected` 高亮，右侧/下方解说卡片立即更新显示该热点的 `title` 与 `detail`。默认选中第 1 个热点，保证初始状态就有清晰图文说明。

### 5.5 课后自测组件 (`quiz.js`)
- 接收 `QuizQuestion[]`：
  ```js
  /** @typedef {{ question: string, options: string[], answerIndex: number, explanation: string }} QuizQuestion */
  ```
- 每题点击选项后立即锁定或高亮对错，并展开通俗 `explanation`。
- 全部作答后自动统计得分并调用 `saveQuizResult()`，且提供“标记本专题为已完成”按钮（也可在得分 >= 60% 时自动提示标记完成）。

---

## 6. 七大标准化 SVG 可视化渲染器规范 (`shared/js/visualizers/`)

所有可视化器均导出函数 `render(svgEl, visualPayload)`。  
统一画布规范：`svgEl` 固定设置 `viewBox="0 0 760 360"`（可根据需要自适应高度，但宽度基准统一为 `760`），清空并重建或按 `data-id` 更新元素，所有高亮/位置变化通过 CSS `transition: all 0.25s ease` 平滑过渡。

### 6.1 `array.js` — 数组 / 指针 / 窗口 / 柱状图
**适用专题**：02 数组双指针、05 单调栈(柱状图部分)、06 哈希、07 二分、08 排序、15 贪心(跳跃/加油)。

```js
/**
 * @typedef {Object} ArrayVisualPayload
 * @property {"array"} type
 * @property {"cells" | "bars"} [mode="cells"]  // cells=方格序列；bars=高度柱状图(如盛水容器/排序/最大矩形)
 * @property {Array<{
 *   value: string|number,
 *   state?: "idle"|"active"|"swap"|"done"|"error",
 *   label?: string                       // 格子下方额外小字（如原下标或字符）
 * }>} items
 * @property {Array<{
 *   index: number,                       // 指向下标（可为 -1 或 items.length 表示越界）
 *   name: string,                        // 如 "L", "R", "mid", "i"
 *   color?: "a"|"b"|"c"                  // 对应 --algo-ptr-a/b/c
 * }>} [pointers]
 * @property {{ start: number, end: number, label?: string }} [windowRange] // 滑动窗口/二分搜索区间框
 * @property {{ leftIdx: number, rightIdx: number, height: number, area?: number }} [waterArea] // 可选：盛水容器蓝色半透明水面积
 * @property {Array<{ title: string, items: Array<string|number> }>} [auxRows] // 辅助数组（如计数数组、哈希桶简表、输出数组）
 */
```
**布局规则**：
- 当 `items.length <= 16` 时，单元格宽度最大 `52px`、最小 `32px` 居中排列；超出 16 个自动等比缩小。
- 多指针指向同一 `index` 时，在格子上方/下方**垂直错开堆叠**标签（避免文字重叠！）。
- `bars` 模式下，柱高按 `maxVal` 等比映射至高度 `[20px, 210px]`，底部对齐在同一基线。

### 6.2 `linked-list.js` — 单双链表与环
**适用专题**：03 链表（反转、判环、合并有序链表）。

```js
/**
 * @typedef {Object} LinkedListVisualPayload
 * @property {"linked-list"} type
 * @property {Array<{
 *   id: string,
 *   value: string|number,
 *   nextId: string | null,
 *   prevId?: string | null,              // 双向链表时存在
 *   state?: "idle"|"active"|"swap"|"done"|"error",
 *   row?: 0 | 1                          // 支持两条链表上下并行（如合并两个有序链表）
 * }>} nodes
 * @property {Array<{
 *   nodeId: string | null,               // null 表示指向 NULL 终端节点
 *   name: string,                        // 如 "head", "prev", "curr", "slow", "fast"
 *   color?: "a"|"b"|"c"
 * }>} [pointers]
 * @property {string} [highlightEdge]      // "fromId->toId" 高亮某条正在重定向的指针连线
 */
```
**布局规则**：
- 节点水平排列（间距 `96px`，节点框 `56x36` 分为左值右指针两格），若 `nextId` 指向位于其左侧的节点（即存在**环**），自动绘制**下方弧形贝塞尔回指箭头**，确保清晰不遮挡节点文字。
- 同一个节点上挂多个指针时，指针标签垂直叠放。

### 6.3 `stack-queue.js` — 栈 / 队列 / 双端队列
**适用专题**：04 栈与队列、05 单调栈与单调队列。

```js
/**
 * @typedef {Object} StackQueueVisualPayload
 * @property {"stack-queue"} type
 * @property {Array<{
 *   title: string,
 *   kind: "stack" | "queue" | "deque",
 *   items: Array<{ value: string|number, state?: "idle"|"active"|"swap"|"done"|"error", subLabel?: string }>,
 *   capacity?: number                    // 循环队列可传固定容量
 * }>} containers                         // 支持同屏显示 1~2 个容器（如主数组 + 单调栈，或双栈模拟队列）
 * @property {ArrayVisualPayload} [inputArray] // 可选：顶部附带输入数组与当前扫描指针
 */
```
**布局规则**：
- `stack` 绘制为顶部开口的 U 型垂直容器（元素从下往上堆叠，标注 `栈底` / `栈顶`）。
- `queue` / `deque` 绘制为左右开口的水平通道（标注 `队头 Front` / `队尾 Rear`）。

### 6.4 `tree.js` — 二叉树 / BST / 堆 / Trie
**适用专题**：09 二叉树与 BST、10 堆（树视图+底层数组联动）、13 Trie 前缀树、14 回溯（决策树动态生长）。

```js
/**
 * @typedef {Object} TreeVisualPayload
 * @property {"tree"} type
 * @property {Array<{
 *   id: string,
 *   label: string,
 *   parentId: string | null,
 *   side?: "left" | "right" | "child",   // 二叉树固定左右偏移；多叉树/Trie/回溯树自动均分
 *   edgeLabel?: string,                  // 边上文字（如回溯选择 "选 2" 或 Trie 字符 "a"）
 *   state?: "idle"|"active"|"swap"|"done"|"error",
 *   badge?: string                       // 节点旁小徽章（如深度、高度或数组下标 [0]）
 * }>} nodes
 * @property {Array<{ title: string, items: Array<string|number> }>} [sidePanel] // 辅助栈/队列/结果序列
 */
```
**布局规则**：
- 若全部节点 `side` 为 `"left"|"right"`（二叉树），按完全二叉树/中序分布计算 `(x, y)`，保证左右子树永不交叉碰撞。
- 若为多叉树（回溯决策树、Trie），按叶子节点计数自底向上分配子树宽度，确保节点不重叠；若存在 `sidePanel`，画布左侧 `540px` 画树，右侧 `210px` 画辅助栈/数组。

### 6.5 `graph.js` — 图论（节点图 / 网格图）
**适用专题**：11 图遍历与拓扑排序、12 最短路与最小生成树、13 并查集（森林视图）。

```js
/**
 * @typedef {Object} GraphVisualPayload
 * @property {"graph"} type
 * @property {"node-link" | "grid"} mode
 * @property {boolean} [directed=false]
 * @property {Array<{
 *   id: string,
 *   label: string,
 *   x: number, y: number,                // 归一化坐标 0..100（内部映射到画布，防止绝对像素错位）
 *   state?: "idle"|"active"|"swap"|"done"|"error",
 *   badge?: string                       // 如 "dist=4" 或 "in=0"
 * }>} [nodes]
 * @property {Array<{
 *   from: string, to: string,
 *   weight?: string|number,
 *   state?: "idle"|"active"|"done"|"error"
 * }>} [edges]
 * @property {Array<Array<{ value: string|number, state?: "idle"|"active"|"swap"|"done"|"error" }>>} [grid] // mode="grid" 时使用（如岛屿问题）
 * @property {Array<{ title: string, items: Array<string|number> }>} [sidePanel] // 队列/优先队列/入度表
 */
```

### 6.6 `matrix-dp.js` — 二维 DP 填表与依赖箭头
**适用专题**：16 动态规划（背包、编辑距离、不同路径）、或网格类二维表。

```js
/**
 * @typedef {Object} MatrixDPVisualPayload
 * @property {"matrix-dp"} type
 * @property {string[]} colHeaders
 * @property {string[]} rowHeaders
 * @property {Array<Array<{
 *   value: string|number,
 *   state?: "idle"|"active"|"swap"|"done"|"error"
 * }>>} cells
 * @property {{ row: number, col: number }} [currentCell]
 * @property {Array<{ row: number, col: number, label?: string }>} [dependencies] // 当前格依赖的来源格（绘制虚线箭头指向 currentCell）
 * @property {string} [formulaText]        // 画布顶部展示当前状态转移计算式，如 "dp[2][3] = max(dp[1][3], dp[1][1] + 4) = 7"
 */
```

### 6.7 `complexity-chart.js` — 复杂度增长曲线交互图
**适用专题**：01 时间与空间复杂度。

```js
/**
 * @typedef {Object} ComplexityChartVisualPayload
 * @property {"complexity-chart"} type
 * @property {number} n                    // 当前输入规模 N (1..50)
 * @property {string[]} activeCurves       // 如 ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n^2)", "O(2^n)"]
 */
```
**布局规则**：绘制清晰的双轴坐标图与彩色曲线，在当前 `n` 处画一条垂直参考线，并在图例区实时列出每个激活复杂度对应的精确估算操作次数及耗时直觉。

---

## 7. 页面标准模板与 8 大教学板块规范

### 7.1 首页 (`index.html`) 规范
1. **顶部 Hero 区**：网站定位（“面向求职面试的交互式算法重学指南”）、一键“继续上次学习”按钮（若无记录则跳转到 `01-complexity.html`）。
2. **求职进度总览面板**：
   - 总体完成度：`已完成 X / 16 专题` + 进度条；
   - 按阶段分组路线图（Phase 1 基础内功 `01~06`、Phase 2 查找排序与树堆 `07~10`、Phase 3 图论与并查集Trie `11~13`、Phase 4 搜索贪心与DP `14~16`）；
   - 难度过滤（全部 / 基础 / 核心 / 进阶）与关键词搜索框。
3. **专题卡片网格**：每张卡片展示编号、标题、一句话价值、难度标签、预计用时、学习状态徽章与得分（如有）。

### 7.2 专题页面标准结构（`topics/XX-*.html` + `topic-runner.js`）
所有 16 个专题页面 HTML 内容**保持极简统一**，仅负责声明容器和加载对应的 `data/XX-*.js`：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>专题标题 - 算法重学指南</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232563eb'/%3E%3Cpath d='M8 21l5-10 4 6 6-8' stroke='white' stroke-width='2.6' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="../shared/css/tokens.css" />
  <link rel="stylesheet" href="../shared/css/base.css" />
  <link rel="stylesheet" href="../shared/css/lesson.css" />
  <link rel="stylesheet" href="../shared/css/visualizers.css" />
</head>
<body>
  <div id="app-shell"></div>
  <script type="module">
    import topicData from "./data/01-complexity.js";
    import { mountTopicPage } from "../shared/js/topic-runner.js";
    mountTopicPage(topicData);
  </script>
</body>
</html>
```

`topic-runner.js` 严格按以下 **8 大教学板块** 渲染页面，确保每一课都**详细且易懂**：
1. **板块 1：生活类比开篇**：用日常场景解释为什么需要该算法/数据结构（例如双指针=“两人从走廊两端往中间找书”、单调栈=“队列里身高矮的被前面高的挡住看不见”）。
2. **板块 2：暴力解痛点 vs 优化直觉**：明确对比暴力思路为什么慢（重复工作在哪），以及新思路消除了什么冗余。
3. **板块 3：交互式原理解剖图（Interactive SVG Diagram）**：支持点击热点与视角切换的静态/微交互原理图解。
4. **板块 4 & 5：算法动画实验室（多课时 Tab）**：
   - Tab 切换本专题下的 2~4 个核心算法；支持 URL `?lesson=xxx` 直达。
   - **输入控制栏**：预设用例快捷按钮 + 自定义输入框 + “运行/应用”按钮（含清晰格式校验报错提示）。
   - **左侧舞台**：SVG 可视化画布 + 步进播放器控制条 + 步骤标题与结合真实数值的大白话解说 + （触发时）“预测下一步”互动问答卡片。
   - **右侧代码与状态**：变量监视面板 + Python / JS 双语代码高亮同步滚动面板。
5. **板块 6：常见踩坑与面试追问**：至少 2 组【常见错误写法 vs 正确写法】+ 面试官高频追问与参考回答要点。
6. **板块 7：复杂度与适用场景速查表**：时间复杂度、空间复杂度、稳定性/前提条件、一眼认出该题型的关键词（Signal Words）。
7. **板块 8：课后交互自测 + 完成打卡**：3~5 道概念与边界测试题 + 一键标记已完成并跳转下一专题按钮。

---

## 8. 16 大专题详细内容与可视化规格清单

> **内容质量要求**：所有文案必须用通俗易懂的中文撰写，避免“显然”、“易知”等跳跃表述；每个动画必须包含至少 **1 个** `quizPrompt`（“预测下一步”关键检查点）。

| 编号 | 专题与文件 | 核心类比与交互图解 (`diagram`) | 必含算法实验 (`lessons`, 可视化器与预设) | 踩坑点与自测重点 |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `01-complexity`<br>时间与空间复杂度 | 类比：翻字典 vs 一页页找；<br>图解：循环嵌套/折半次数拆分图 + 递归调用树空间深度热点图 | 1. 常见复杂度增长曲线对比 (`complexity-chart`, 滑块调节 $n$ 与步数演示)<br>2. 线性遍历 vs 折半查找步骤对比 (`array`, `n=16` 对比步骤数) | 均摊复杂度(动态数组扩容)、递归栈空间别漏算 |
| **02** | `02-array-two-pointers`<br>数组、双指针与滑动窗口 | 类比：两人向中间夹逼 / 伸缩尺在尺子上滑动；<br>图解：三类双指针模板对比图（对撞/快慢/滑动窗口进出规则） | 1. 盛最多水的容器 (`array` bars+waterArea, 预设 `[1,8,6,2,5,4,8,3,7]`)<br>2. 原地移动零 (`array`, 快慢指针 `[0,1,0,3,12]`)<br>3. 无重复字符最长子串 (`array`, `windowRange` 滑动收缩 `"abcabcbb"`) | `while(left < right)` 还是 `<=`；滑动窗口收缩用 `while` 不是 `if` |
| **03** | `03-linked-list`<br>链表操作与指针技巧 | 类比：寻宝线索纸条（只知下一站）；<br>图解：反转链表四步断链防丢失图 + 虚拟头节点 `dummy` 作用热点图 | 1. 迭代反转链表 (`linked-list`, `prev/curr/next` 三指针 `[1,2,3,4,5]`)<br>2. 快慢指针判环 (`linked-list`, 带环链表弧线动画)<br>3. 合并两个有序链表 (`linked-list` 双行 `row:0/1` + `dummy`) | 忘记先保存 `next` 导致断链；忘记处理头节点变化（用 `dummy` 解决） |
| **04** | `04-stack-queue`<br>栈与队列 | 类比：叠盘子(LIFO) vs 食堂排队(FIFO)；<br>图解：循环队列 `front/rear` 取模防假溢出环形图 | 1. 有效的括号匹配 (`stack-queue` 含 `inputArray` + `stack`, `"{[()]}"`)<br>2. 用两个栈实现队列 (`stack-queue` 双栈 `inStack/outStack` 倒腾过程)<br>3. 循环队列入队出队 (`array` 环形槽位/指针) | 出栈前未判空；双栈法仅在 `outStack` 空时才整批倒腾 |
| **05** | `05-monotonic-stack`<br>单调栈与单调队列 | 类比：排队看风景，矮个子被后面高个子“淘汰”；<br>图解：为什么弹出后不再需要它（单调性不变量证明图） | 1. 每日温度/下一个更大元素 (`stack-queue` 含 `inputArray` + 单调递减栈 `[73,74,75,71,69,72,76,73]`)<br>2. 柱状图中最大矩形 (`array` bars + 辅助栈行)<br>3. 滑动窗口最大值 (`stack-queue` 双端队列头尾淘汰) | 栈里存**下标**而不是存值；边界哨兵简化写法 |
| **06** | `06-hash-table`<br>哈希表与查表降维 | 类比：按姓氏首字母直接去对应抽屉拿档案；<br>图解：哈希函数映射 + 拉链法解决冲突图 | 1. 两数之和：哈希表 O(n) 查缺补漏 (`array` + 辅助哈希表映射行 `[2,7,11,15], target=9`)<br>2. 拉链法插入与冲突查找 (`linked-list` 桶+链表或 `array` 桶展示)<br>3. 最长连续序列去重起点判断 (`array` + Set 查找高亮) | 哈希冲突退化；先查后插避免自己和自己配对 |
| **07** | `07-binary-search`<br>二分查找与边界不变量 | 类比：猜价格游戏每次砍掉一半；<br>图解：两套模板对比切换 `[left, right]` vs `[left, right)`（重点热点：`mid` 计算、循环条件、缩边界） | 1. 标准二分查找 (`array` `windowRange` + `L/mid/R` `[1,3,5,7,9,11,13], target=9`)<br>2. 寻找左边界（第一个 >= target）(`array`, 含重复元素 `[1,2,2,2,3,5]`)<br>3. 旋转排序数组找最小值 (`array`, 对比 `nums[mid]` 与 `nums[right]`) | `(left + right) // 2` 溢出与死循环（如 `left = mid` 未加 1） |
| **08** | `08-sorting`<br>经典排序算法家族 | 类比：整理扑克牌(插入) / 军训分两队各自排好再合并(归并)；<br>图解：8 大排序时空复杂度与稳定性全景对比表 | 1. 插入排序 (`array` bars, 已排序区间 `done` 逐步扩大)<br>2. 快速排序 Partition 分区与递归区间 (`array` bars + `windowRange` + `pivot/i/j`)<br>3. 归并排序分治与双指针合并 (`array` bars + 辅助归并缓存行) | 快排最坏 $O(n^2)$ 与随机基准；归并需要 $O(n)$ 额外空间 |
| **09** | `09-binary-tree`<br>二叉树与二叉搜索树 | 类比：公司组织架构图 / 按编号排好的族谱；<br>图解：前中后序遍历访问时机热点图（第一次/第二次/第三次经过节点） | 1. 前序遍历递归与调用栈 (`tree` + `sidePanel` 调用栈与输出序列)<br>2. 层序遍历 BFS (`tree` + `sidePanel` 队列变化)<br>3. BST 查找与插入 (`tree`, 比较大小向左或向右走路径高亮) | 混淆前中后序访问时机；递归终止条件 `node === null` 遗漏 |
| **10** | `10-heap`<br>堆与优先队列 | 类比：急诊室按危重程度插队；<br>图解：完全二叉树节点与数组下标 `2i+1` / `2i+2` 双向联动热点图 | 1. 大顶堆插入与上浮 `siftUp` (`tree` + `sidePanel` 底层数组联动)<br>2. 弹出堆顶与下沉 `siftDown` (`tree` + `sidePanel` 数组同步交换)<br>3. 数组中的第 K 大元素 (`tree` 维护大小为 K 的小顶堆) | 第 K 大反而要用**小顶堆**（门槛堆思想） |
| **11** | `11-graph-traversal`<br>图论基础、BFS/DFS 与拓扑排序 | 类比：水波纹一圈圈扩散(BFS) vs 走迷宫一条路走到黑再回头(DFS)；<br>图解：邻接矩阵 vs 邻接表空间对比切换图 | 1. 图的 BFS 最短步数扩散 (`graph` node-link + 队列 `sidePanel`)<br>2. 网格岛屿数量 DFS 淹没 (`graph` grid 模式，陆地染成已访问)<br>3. 课程表拓扑排序 Kahn 算法 (`graph` directed=true + 节点入度 `badge` + 入度0队列) | 忘记 `visited` 集合导致图遍历死循环；入图时就标记 `visited` 避免重复入队 |
| **12** | `12-graph-advanced`<br>最短路 Dijkstra 与最小生成树 | 类比：导航软件一圈圈确定“已找到最短路”的城市；<br>图解：边松弛公式 `dist[u] + w < dist[v]` 几何图解 | 1. Dijkstra 算法 (`graph` 带权有向/无向图 + `dist` 徽章 + 优先队列 `sidePanel`)<br>2. Kruskal 最小生成树 (`graph` 带权无向图 + 边按权重排序队列 + 判环跳过高亮) | Dijkstra 不能有负权边；出队时需跳过过时旧距离 |
| **13** | `13-union-find-trie`<br>并查集与前缀树 Trie | 类比：并查集=认大哥找门派掌门人；Trie=英文词典查前缀树枝；<br>图解：并查集“路径压缩”前后的树高扁平化对比图 | 1. 并查集 `union` 与带路径压缩 `find` (`graph` 森林模式，展示父指针折叠直连根节点)<br>2. Trie 插入单词与前缀搜索 (`tree` 多叉树，边标字母，结尾标 `isEnd` 徽章) | 路径压缩只压缩经过的路径；Trie 区分 `search` (需 `isEnd`) 与 `startsWith` |
| **14** | `14-backtracking`<br>回溯算法与决策树剪枝 | 类比：走分叉路口试错，发现走不通就退回上个路口擦掉脚印；<br>图解：回溯三部曲模板（选择 -> 递归 -> 撤销选择）映射图 | 1. 全排列 (`tree` 动态生长的决策树 + `sidePanel` 当前路径 `path`)<br>2. 组合总和与剪枝 (`tree`, 剩余目标 `< 0` 节点标红 `error` 剪枝)<br>3. N 皇后 (`graph` grid 模式 `4x4`, 展示皇后放置与冲突行/列/斜线标红) | 忘记撤销选择(pop)；组合去重需传 `startIndex` |
| **15** | `15-greedy-intervals`<br>贪心策略与区间调度 | 类比：尽可能多参加不冲突的会议（优先选结束最早的）；<br>图解：区间重叠判断 3 种情况数轴图（相交、包含、相离） | 1. 合并区间 (`array` 辅助区间条或排序对比+合并状态)<br>2. 跳跃游戏最大覆盖范围 (`array` + `windowRange` 表示当前可达最远边界 `maxReach`)<br>3. 分发饼干 / 贪心匹配 (`array` 双序列指针) | 贪心必须先排序（合并区间按起点排，选最多不重叠按终点排） |
| **16** | `16-dp`<br>动态规划：从记忆化到填表 | 类比：先拿小本子记下算过的结果，填表格找左上/上方格子相加；<br>图解：递归重复计算树 vs DP 表无重复填表对比图 | 1. 打家劫舍一维 DP (`array` DP数组 + `dependencies` 状态来源说明)<br>2. 0-1 背包二维 DP 表 (`matrix-dp` 含 `dependencies` 来源箭头 + `formulaText`)<br>3. 编辑距离 (`matrix-dp`, 展示替换/插入/删除三个来源箭头与回溯最优路径) | 初始化边界（如 `dp[0]` / 第一行第一列）；0-1 背包一维滚动数组内层需**倒序** |

---

## 9. 分阶段施工指南 (Implementation Playbook for Lightweight Models)

为了确保免费轻量模型在有限上下文与推理深度下**一次做对**，开发必须严格按以下 7 个批次执行。**每次只生成指定文件，且每完成一个批次先通过浏览器验证再进入下一批**：

### 批次 1：项目基础设施与样式系统（已扩展 GitHub Pages 支持）
- 创建 `.nojekyll`、`.github/workflows/deploy.yml`、`README.md`（含 GitHub Pages 部署步骤）、`start-server.bat`、`start-server.sh`。
- 创建 `shared/css/tokens.css`、`shared/css/base.css`、`shared/css/lesson.css`、`shared/css/visualizers.css`。
- **检查点**：CSS 变量完整覆盖 Light/Dark，无语法错误。

### 批次 2：共享底层模块与首页（3 个 JS + 2 个 HTML）
- 创建 `shared/js/storage.js`、`shared/js/catalog.js`（写全 16 个专题元数据）、`shared/js/layout.js`（支持显式 `basePath`）。
- 创建 `index.html`（含内联 SVG favicon、路线图、进度仪表盘、搜索与筛选）与 `404.html`（自包含内联样式，支持返回子路径首页）。
- **检查点**：启动静态服务器打开 `index.html`，主题切换、进度条、搜索筛选、跳转到任意专题路径正常；无 `favicon.ico` 等 404 报错。

### 批次 3：核心交互组件（5 个 JS 文件）
- 创建 `shared/js/code-panel.js`、`shared/js/diagram.js`、`shared/js/player.js`、`shared/js/quiz.js`、`shared/js/topic-runner.js`。
- **检查点**：核对各模块的 `import/export` 签名与第 4、5 节完全一致。

### 批次 4：7 大 SVG 可视化渲染器（8 个 JS 文件）
- 依次实现 `shared/js/visualizers/` 下的 `array.js`、`linked-list.js`、`stack-queue.js`、`tree.js`、`graph.js`、`matrix-dp.js`、`complexity-chart.js`，并在 `index.js` 汇总分发。
- **防错提示**：每个可视化器写完后，确保传入空数组或越界指针时不会抛出 `TypeError` 崩溃，而是优雅降级显示。

### 批次 5：16 个专题 HTML 骨架（极简批生成）
- 生成 `topics/01-complexity.html` ~ `topics/16-dp.html`（全部复用第 7.2 节标准 20 行模板，仅替换 `<title>` 与对应的 `import topicData from "./data/XX-*.js"`）。

### 批次 6：专题内容与步进生成器（分 4 组，每组仅做 4 个专题）
- **Group A**：`01-complexity.js`、`02-array-two-pointers.js`、`03-linked-list.js`、`04-stack-queue.js`
- **Group B**：`05-monotonic-stack.js`、`06-hash-table.js`、`07-binary-search.js`、`08-sorting.js`
- **Group C**：`09-binary-tree.js`、`10-heap.js`、`11-graph-traversal.js`、`12-graph-advanced.js`
- **Group D**：`13-union-find-trie.js`、`14-backtracking.js`、`15-greedy-intervals.js`、`16-dp.js`
- **每写完 1 个专题必须自查**：
  1. `py` 与 `js` 代码的 `codeLines` 行号是否逐帧精准对应代码实际行号（1-based）？
  2. 自定义输入传入空字符串、超长数组、非法字符时 `parseInput` 是否返回 `{ ok: false, error: "..." }` 而非抛异常？
  3. 至少包含 1 个带 `quizPrompt` 的关键帧？
  4. `generateSteps` 内部是否有 `if (steps.length >= 500) break;` 死循环保护？

---

## 10. 全局验收标准 (Acceptance Checklist)

项目全部完成后，必须逐项满足以下验收标准才算交付完成：
1. **零控制台报错**：首页与所有 16 个专题页面打开、切换 Tab、运行预设用例与点击自测题，浏览器 Console 无任何 JS Error 或 404 资源错误。
2. **播放器幂等性**：任意专题动画中，连续点击“下一步”到末尾、拖动进度条跳到中间、点击“上一步”回退、点击“重置”，画面、变量面板与高亮代码行始终完全一致。
3. **双语高亮一致性**：在播放途中切换 `Python` ↔ `JS`，高亮行号立即切换至对应语言的精确行号，无错行现象。
4. **交互体验完整性**：
   - 每个专题的交互 SVG 图解点击热点均有响应和文字变化；
   - “预测下一步”模式开启时能在关键帧暂停并弹出问答；
   - 自定义输入非法格式时页面给出温和的红色提示文字，不破坏当前动画舞台；
   - 刷新页面后，已完成的专题状态、测验得分、深色模式与语言偏好仍完整保留。
5. **移动端可用性**：在 `375px` 宽度屏幕下无水平溢出，SVG 可视化自适应缩放，按钮易于点击。

---

## 11. 扩展：LeetCode Hot 100

> 原有 16 专题规范保持冻结，不改写、不重排。LeetCode Hot 100 题库扩展（100 道真题、17 个分类、4 个训练轮次、多段动画、交互式 SVG 图解、Python/JS 双语代码、独立进度 Key `algo_hot100_state_v1`）的完整规格见 `HOT100_SPEC.md`；本节仅作指引，不重写原规范。
