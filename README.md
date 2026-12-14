# 算法面试重学指南 · Algo Tutorial

面向**求职面试与系统性重学算法**的多页面交互式学习网站，覆盖 **16 大核心算法专题**。

> 纯静态、零构建、零外部依赖：原生 HTML5 + CSS3 + ES2022 JavaScript（`<script type="module">`）。  
> 所有图标、原理图解与算法动画均由**原生内联 SVG** 渲染，离线可运行、永不失效、支持明暗双主题。

---

## 一、项目定位

| 维度 | 说明 |
| :--- | :--- |
| 内容 | 16 大专题：复杂度、双指针/滑动窗口、链表、栈队列、单调栈、哈希、二分、排序、二叉树、堆、图遍历、最短路/MST、并查集/Trie、回溯、贪心区间、动态规划 |
| 教学结构 | 每个专题固定 **8 大板块**：生活类比 → 暴力痛点 vs 优化直觉 → 交互式 SVG 原理图 → 算法动画实验室（多课时 Tab）→ 变量监视 + 双语代码 → 踩坑与面试追问 → 复杂度速查表 → 课后自测与打卡 |
| 交互 | 步进动画播放器（播放/暂停/上一步/下一步/倍速/进度条/快捷键）、“预测下一步”挑战、自定义输入、热点点击图解、本地进度持久化 |
| 技术 | 原生 ES Modules，无 npm、无打包、无 CDN、无第三方库 |
| 兼容 | 现代 Chrome / Edge / Firefox / Safari；桌面端与 375px 移动端 |

---

## 二、目录结构

```text
algo/
├── .nojekyll                           # 禁用 GitHub Pages 默认 Jekyll 解析
├── .github/
│   └── workflows/
│       └── deploy.yml                  # GitHub Pages 官方 Actions 自动部署工作流
├── index.html                          # 首页：学习路线图、总进度面板、搜索与专题卡片
├── 404.html                            # GitHub Pages 友好 404 页面（样式自包含，自适应子路径）
├── README.md                           # 本文件
├── start-server.bat                    # Windows 一键启动脚本
├── start-server.sh                     # macOS / Linux 一键启动脚本
├── shared/
│   ├── css/
│   │   ├── tokens.css                  # 设计系统：浅色/深色变量、算法状态色板、字体/圆角
│   │   ├── base.css                    # Reset、排版、按钮、卡片、徽章、表单、进度条、顶栏、首页
│   │   ├── lesson.css                  # 专题页：侧边栏、8 大板块、播放器、代码面板、变量监视、测验
│   │   └── visualizers.css             # SVG 可视化公共样式：状态色、过渡、交互热点
│   └── js/
│       ├── storage.js                  # localStorage 读写封装（进度 / 得分 / 主题 / 语言）
│       ├── catalog.js                  # 16 个专题元数据注册表
│       ├── layout.js                   # 顶栏、左侧目录、面包屑、主题切换、移动端抽屉
│       ├── code-panel.js               # 双语代码面板、轻量高亮、变量监视
│       ├── diagram.js                  # 交互式 SVG 原理图解控制器
│       ├── player.js                   # 步进动画播放器（预计算帧快照 + 单一索引）
│       ├── quiz.js                     # 课后自测组件
│       ├── topic-runner.js             # 专题页统一挂载引擎
│       └── visualizers/
│           ├── index.js                # renderVisual(svgEl, payload) 分发路由
│           ├── array.js                # 数组 / 指针 / 滑动窗口 / 柱状图
│           ├── linked-list.js          # 单双链表 / 判环
│           ├── stack-queue.js          # 栈 / 队列 / 双端队列
│           ├── tree.js                 # 二叉树 / BST / 堆 / Trie / 决策树
│           ├── graph.js                # 节点图 / 网格图
│           ├── matrix-dp.js            # 二维 DP 表与依赖箭头
│           └── complexity-chart.js     # 复杂度增长曲线
└── topics/
    ├── 01-complexity.html              # … 16-dp.html（极简骨架，统一由 topic-runner 挂载）
    └── data/
        ├── 01-complexity.js            # … 16-dp.js（每个专题的图文/代码/步进生成器/自测）
```

---

## 三、启动方式（必须通过静态服务器）

> ⚠️ **重要：不能直接双击 `index.html` 用 `file://` 打开。**  
> 本项目使用原生 ES Modules（`<script type="module">` + `import` / `export`），浏览器对 `file://` 协议下的模块加载执行严格的 CORS 限制，会报 *“Access to script … has been blocked by CORS policy”* 或模块 404。  
> 必须通过任意 HTTP 静态服务器访问。

### 方式 1：一键脚本（推荐）

**Windows**

```bat
start-server.bat
```

**macOS / Linux**

```bash
chmod +x start-server.sh   # 首次运行需要赋予执行权限
./start-server.sh
```

脚本会优先使用 `python3`，找不到时回退到 `python`，并在 `8080` 端口启动静态服务器。

### 方式 2：Python 内置服务器

```bash
python -m http.server 8080
# 或
python3 -m http.server 8080
```

### 方式 3：Node.js `serve`

```bash
npx serve .
```

### 方式 4：VS Code Live Server

安装 Live Server 扩展，右键 `index.html` → **Open with Live Server**。

启动后浏览器访问：

- 首页：<http://localhost:8080/>
- 专题示例：<http://localhost:8080/topics/01-complexity.html>

> 若 8080 端口被占用，可换成 `8081` 等其它端口；脚本内的端口号同步修改即可。

---

## 四、使用说明

1. **学习路线**：首页按 4 个阶段展示 16 个专题（基础内功 → 查找排序与树堆 → 图论与并查集 Trie → 搜索贪心与 DP），支持按难度过滤与关键词搜索。
2. **继续学习**：首页“继续上次学习”会跳转到最近访问的专题；无记录时默认进入 `01-complexity`。
3. **主题切换**：顶栏可切换浅色/深色，偏好保存在 `localStorage`。
4. **动画播放器**：
   - `Space` 播放/暂停，`←` / `→` 上一步/下一步，`R` 重置（焦点不在输入框时生效）；
   - 拖动进度条可直接跳转任意步骤，画面、变量与代码高亮保持幂等一致；
   - 开启“预测下一步”后，关键帧会自动暂停并弹出选择题。
5. **自定义输入**：在算法实验的输入栏中按提示格式输入数据，非法格式会在输入栏下方显示温和的红色提示，不会破坏当前动画。
6. **学习进度**：专题完成状态、自测得分、主题与代码语言偏好均存储在 `localStorage` 的 `algo_tutorial_state_v1` 键下，刷新不丢失。

---

## 五、开发约定

1. **路径必须使用相对路径**：禁止以 `/` 开头的根绝对路径，保证部署到 GitHub Pages 子路径（如 `https://user.github.io/algo/`）仍可访问。
2. **零外部依赖**：不引入 npm 包、构建工具、UI 框架、图表库、CDN 字体或 CDN 脚本。
3. **颜色只来自 Tokens**：所有颜色通过 `shared/css/tokens.css` 的 CSS 变量引用，保证明暗主题一致（状态色语义固定）。
4. **动画数据与 UI 解耦**：
   - 每个专题的内容集中在 `topics/data/XX-*.js`；
   - 步进动画采用**预计算帧快照**：`generateSteps(input)` 同步返回不可变 `StepFrame[]`（上限 500 步），播放器只维护 `currentStep` 整数索引并渲染 `frames[currentStep]`；
   - 禁止 `async/await + sleep()` 边运行边改 DOM。
5. **SVG 画布**：统一 `viewBox="0 0 760 360"`，状态类为 `state-idle / state-active / state-swap / state-done / state-error`。

---

## 六、常见问题

**Q：打开页面一片空白 / 控制台报 module 加载失败？**  
A：确认是通过 `http://localhost:8080` 访问，而不是双击 HTML 文件。检查终端服务器是否仍在运行。

**Q：端口被占用？**  
A：更换端口，例如 `python -m http.server 8081`，或结束占用 8080 的进程。

**Q：深色模式没有生效？**  
A：主题由 `<html data-theme="dark">` 控制，检查 `localStorage` 中的 `theme` 值或点击顶栏主题按钮。

**Q：进度丢失？**  
A：进度保存在浏览器本地 `localStorage`，清理浏览器数据、使用无痕模式或更换域名/端口都会导致记录不可见。

---

## 七、GitHub Pages 部署指南

> 本项目是**零构建的纯静态站点**，仓库根目录就是站点根目录，无需执行任何打包命令。  
> 仓库已内置 `.nojekyll`（跳过 Jekyll 处理）、`.github/workflows/deploy.yml`（自动部署工作流）与 `404.html`（自适应子路径的友好错误页）。

所有 CSS / JS / 页面链接均使用**相对路径**，因此以下两种访问形式都能正常工作：

- 用户站点 / 组织站点：`https://<user>.github.io/`（部署在域名根路径）
- 项目站点：`https://<user>.github.io/<repo>/`（部署在子路径，**推荐**）

### 方式 A：GitHub Actions 自动部署（推荐）

适合希望“推送到 `main` 即自动发布”的场景，工作流已经写好，基本只需在网页上点几下。

1. 在 GitHub 上创建一个空仓库，并把本项目推送到 `main` 分支：

   ```bash
   git init
   git add .
   git commit -m "feat: 初始化算法学习网站"
   git branch -M main
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

2. 打开仓库页面，进入 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择 **GitHub Actions**（不是 “Deploy from a branch”）。
4. 回到 **Actions** 标签页，等待 `Deploy to GitHub Pages` 工作流变为绿色对勾。
   - 该工作流在每次推送到 `main` 时自动触发；
   - 也支持在 Actions 页面点击 **Run workflow**（对应 `workflow_dispatch`）手动触发。
5. 部署完成后，页面地址通常为 `https://<user>.github.io/<repo>/`，可在 **Settings → Pages** 顶部看到。

工作流关键配置（`.github/workflows/deploy.yml`）：

| 配置项 | 值 | 作用 |
| :--- | :--- | :--- |
| 触发条件 | `push` 到 `main` + `workflow_dispatch` | 自动部署，也支持手动发布 |
| 权限 | `contents: read` / `pages: write` / `id-token: write` | 官方 Pages 部署所需的最小权限 |
| 并发 | `group: "pages"`，`cancel-in-progress: false` | 同一时间只跑一个 Pages 部署，不打断进行中的发布 |
| 步骤 | `actions/checkout@v4` → `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3`（`path: "."`）→ `actions/deploy-pages@v4` | 检出仓库、配置 Pages、上传整个站点、发布 |

> 若仓库默认分支不是 `main`，请同步修改 `deploy.yml` 中 `on.push.branches` 的值。

### 方式 B：从分支根目录直接部署（无需 Actions）

适合只想快速上线、不关心 CI 的场景：

1. 将项目推送到 GitHub 仓库的 `main` 分支。
2. 进入仓库 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择 **Deploy from a branch**。
4. **Branch** 选择 `main`，目录选择 **`/ (root)`**，点击 **Save**。
5. 等待 1～2 分钟，GitHub 会自动发布，地址为 `https://<user>.github.io/<repo>/`。

注意事项：

- 根目录的 `.nojekyll` 会让 GitHub Pages 跳过 Jekyll 解析，避免文件被 Jekyll 处理或忽略，确保 `shared/`、`topics/data/` 等目录与文件按原样发布；
- 若曾用 Jekyll 主题或 `_config.yml`，请删除或确认不会覆盖本站文件；
- 该方式与方式 A 二选一即可，切换 Source 后请等待一次新的部署完成。

### 子路径兼容性说明

1. **资源引用**：所有 `<link>`、`<script>`、`<img>` 与页面跳转均使用相对路径（如 `../shared/css/tokens.css`、`topics/01-complexity.html`），不含以 `/` 开头的根绝对路径，因此部署在 `https://<user>.github.io/<repo>/` 子路径下不会出现 404 或样式丢失。
2. **本地与线上一致**：本地通过 `python -m http.server` 在根路径调试，线上位于子路径，两种环境共用同一套相对路径，无需改代码。
3. **404 页面**：GitHub Pages 在任意层级访问不存在的地址时都会渲染根目录的 `404.html`。该页面会读取 URL：
   - 若路径中包含 `/topics/`，默认返回上一级首页 `../index.html`；
   - 否则默认返回当前目录首页 `./index.html`；
   - 在 HTTP(S) 环境下还会探测实际可访问的 `index.html` 并自动修正目标，同时显示明确的跳转提示。
4. **主题与进度**：站点使用 `localStorage` 的 `algo_tutorial_state_v1` 保存主题、语言与学习进度；同域名同路径下刷新、重新部署都不会丢失。
5. **自定义域名**：如需绑定自定义域名，在 **Settings → Pages → Custom domain** 中配置，并在仓库根目录添加 `CNAME` 文件（内容为域名）；本站的相对路径写法同样兼容。

---

## 八、LeetCode Hot 100 扩展（100 道真题）

> 原 16 专题保持冻结；Hot 100 的完整规格见 `HOT100_SPEC.md`。

### 入口与目录

- 题库首页：`hot100/index.html`（首页 Hero 主按钮“开始刷 Hot 100”直达）
- 逐题页：`hot100/problem.html?id=lc0001`（`id` 为 `lc` + 4 位题号）
- 内容加载清单：`hot100/data/manifest.js`（100 个 ID 显式映射到静态动态导入，不一次加载全部题目）
- 题目数据：`hot100/data/lcXXXX.js`（每题一个 ES Module）
- 共享模块：`shared/js/hot100-catalog.js`、`shared/js/hot100-storage.js`、`shared/js/hot100-hub.js`、`shared/js/hot100-runner.js`、`shared/js/hot100-figure.js`
- 样式：`shared/css/hot100.css`

### 使用说明

1. 题库首页提供 17 个分类、4 个训练轮次（R1 线性与矩阵 / R2 结构与遍历 / R3 搜索与决策 / R4 DP、贪心与技巧）的路线图。
2. 筛选栏支持分类、难度、学习状态、关键词与“仅看未完成”；筛选偏好会写入 `algo_hot100_state_v1.filters`，刷新后恢复。
3. 进度面板与每题卡片展示完成状态与自测得分；“继续上次刷题”会回到最近访问的题目。
4. Hot 100 进度使用独立 Key `algo_hot100_state_v1`；题库底部“重置 Hot 100 进度”只清空题库进度，首页“重置学习进度”会同时清空 16 专题与 Hot 100 进度，但保留主题与语言偏好。
5. 与 16 专题一致，仍然必须通过 HTTP 静态服务器访问（不能 `file://` 双击打开），且无任何外部依赖、无 CDN。
