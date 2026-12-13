/* ==========================================================================
   06-hash-table.js — 专题 06：哈希表与查表降维
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "06-hash-table",
  order: 6,
  title: "哈希表与查表降维",
  subtitle: "用键值对直接定位，把 O(n²) 降成 O(n)，或把 O(n) 降成 O(1)",
  level: "基础",
  estimatedTime: "45 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：通讯录 vs 精准查找</p>
    <p>
      哈希表就像<span class="keyterm">通讯录</span>：名字是“键”，电话号码是“值”。你知道对方名字，直接就能算到他的号码，不需要一页页翻（线性查找）。查表就像把名字放进哈希函数算一下“桶号”，直接定位到对应的槽位，就能拿到号码。
    </p>
    <ul>
      <li>键 → 哈希函数 → 桶号 → 查找对应的链表 / 红黑树</li>
      <li>冲突是必然的（同桶），但好好的哈希函数让冲突概率极低</li>
      <li>Python 的 dict 和 JS 的 Object 就是默认给你实现好的哈希表</li>
    </ul>
  `,
  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 误区：用嵌套循环做查找</div>
        <div class="compare-body">
          <ul>
            <li>两数之和如果用双重循环枚举所有 pairs，时间复杂度 <strong>O(n²)</strong>，数据稍大就不可接受。</li>
            <li>最长连续序列如果先暴力枚举每个起点，然后每次向两边延伸检查，最坏也是 O(n²) 或更糟。</li>
            <li>没有利用“直接定位”这一优势，完全忽略了哈希表的核心价值。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“有键必有桶 / 没键再找</strong>”，先建哈希再比较。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 正确实践：哈希映射直接定位</div>
        <div class="compare-body">
          <ul>
            <li>两数之用哈希表存 seen：遍历一次，查 complement = target - x 是否在 seen 里，O(1) 查找，整体 O(n)。</li>
            <li>最长连续序列先把所有数放进 Set，再遍历每个数看它是否是“起点”（nums[i]-1 不在 Set 里），然后向右计数。每个数最多被访问 2 次，均摊 O(n)。</li>
            <li>拉链法冲突时把同桶元素串成链表，或者把桶扩大 / 选更好的哈希函数降低冲突概率。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>“ complement 在不在 / 起点在不在 / 哪个桶</strong>”，查表一击即中。</div>
        </div>
      </div>
    </div>
  `,
  diagram: {
    title: "哈希表基本原理（拉链法）",
    instruction: "切换“两数之和哈希 / 拉链法哈希表 / 最长连续序列 Set”，点击热点了解核心规则。",
    modes: [
      {
        id: "hash-basic",
        label: "哈希表基本原理",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="哈希表基本原理图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="buckets" tabindex="0">
              <g transform="translate(100, 180)">
                <rect x="0" y="-20" width="40" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="20" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">桶 0</text>
                <line x1="20" y1="-45" x2="20" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-30" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="-35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)">12→0</text>
                <line x1="20" y1="-15" x2="20" y2="-25" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-5" r="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1"/>
                <text x="20" y="0" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-primary)}">7→0</text>
                <line x1="20" y1="5" x2="20" y2="15" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="15" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="10" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">22→0</text>
              </g>
              <g transform="translate(250, 180)">
                <rect x="0" y="-20" width="40" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="20" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 1</text>
                <line x1="20" y1="-45" x2="20" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-30" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="-35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="-15" x2="20" y2="-25" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-5" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="0" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="5" x2="20" y2="15" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="15" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="10" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
              </g>
              <g transform="translate(400, 180)">
                <rect x="0" y="-20" width="40" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="20" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 2</text>
                <line x1="20" y1="-45" x2="20" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-30" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="-35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">5→2</text>
                <line x1="20" y1="-15" x2="20" y2="-25" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-5" r="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1"/>
                <text x="20" y="0" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-primary)}">17→2</text>
                <line x1="20" y1="5" x2="20" y2="15" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="15" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="10" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">22→2</text>
              </g>
              <g transform="translate(550, 180)">
                <rect x="0" y="-20" width="40" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="20" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 3</text>
                <line x1="20" y1="-45" x2="20" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-30" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="-35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="-15" x2="20" y2="-25" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-5" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="0" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="5" x2="20" y2="15" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="15" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="10" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
              </g>
              <g transform="translate(700, 180)">
                <rect x="0" y="-20" width="40" height="40" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="20" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 4</text>
                <line x1="20" y1="-45" x2="20" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-30" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="-35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="-15" x2="20" y2="-25" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="-5" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="0" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                <line x1="20" y1="5" x2="20" y2="15" stroke="var(--algo-arrow)" stroke-width="2"/>
                <circle cx="20" cy="15" r="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                <text x="20" y="10" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="50" y="260" width="660" height="80" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="50" y="280" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)}">拉链法冲突处理规则</text>
              <text x="100" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">12、22 都在桶 0，用链表挂接：12 → 22</text>
              <text x="300" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">查找时先算 key % 5，去对应桶，再沿链表遍历</text>
              <text x="500" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">如果桶太满，可以扩容或选更好的哈希函数</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "buckets",
            title: "哈希表的 5 个桶",
            detail: "每个桶都可以用链表（拉链法）挂接多个键值对。键的哈希值决定桶号：key % 5。比如 key=12，12%5=2，但示意图里桶0有12和22，说明哈希函数或演示设定可能是 key % 5 结果为 0/1/2/3/4 的映射，这里展示的是桶号分配和链接过程。",
          },
          {
            id: "rule",
            title: "核心查找流程",
            detail: "1. 计算哈希：h = key % num_buckets (此处为 5)\n2. 定位到对应桶\n3. 沿链表遍历查找键是否存在\n4. 存在则返回值，不存在则返回 undefined",
          },
        ],
      },
      {
        id: "two-sum-hash",
        label: "两数之和（哈希映射）",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="两数之和哈希映射图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="seen" tabindex="0">
              <g transform="translate(100, 180)">
                <rect x="0" y="-30" width="80" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="40" y="5" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">seen</text>
                <line x1="40" y1="-40" x2="40" y2="-50" stroke="var(--algo-arrow)" stroke-width="2"/>
                <text x="40" y="-45" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">2→0</text>
                <line x1="40" y1="-10" x2="40" y2="-20" stroke="var(--algo-arrow)" stroke-width="2"/>
                <text x="40" y="-15" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">7→1</text>
                <line x1="40" y1="10" x2="40" y2="0" stroke="var(--algo-arrow)" stroke-width="2"/>
                <text x="40" y="5" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">11→2</text>
                <line x1="40" y1="30" x2="40" y2="40" stroke="var(--algo-arrow)" stroke-width="2"/>
                <text x="40" y="35" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--text-secondary)}">15→3</text>
              </g>
              <text x="100" y="160" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)}">当前遍历到的数与其补数</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="50" y="260" width="660" height="80" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="50" y="280" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)}">两数之和哈希规则</text>
              <text x="100" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">遍历 nums，每个数 x 的补数是 target - x</text>
              <text x="300" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">查 seen 中是否有 complement，有则返回 [seen[complement], i]</text>
              <text x="500" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">没有则把 x 存入 seen：seen[x] = i</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "seen",
            title: "seen 映射显示",
            detail: "对象/字典 seen，格式为 {补数: 下标}。比如 target=9，遍历到 2 时，complement=7，seen[7]=0，表示 '2 的补数是 7，它在下标 0 处'。",
          },
          {
            id: "rule",
            title: "查找与存入流程",
            detail: "1. 对于当前数 x，计算 complement = target - x\n2. 查 seen 中是否有 complement，有则找到解\n3. 没有则 seen[x] = i，把当前数和下标存进去\n4. 因为只需要一次遍历，所以每个数最多被查一次、存一次",
          },
        ],
      },
      {
        id: "chaining-hash",
        label: "拉链法哈希表",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="拉链法哈希表图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="buckets" tabindex="0">
              <g transform="translate(130, 180)">
                <rect x="0" y="-25" width="30" height="50" rx="4" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="15" y="5" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 0</text>
                <line x1="15" y1="-45" x2="15" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <g transform="translate(15, -15)">
                  <circle cx="0" cy="0" r="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-secondary)}">7</text>
                  <line x1="0" y1="-8" x2="0" y2="-12" stroke="var(--algo-arrow)" stroke-width="1"/>
                  <circle cx="0" cy="0" r="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-primary)}">22</text>
                </g>
              </g>
              <g transform="translate(230, 180)">
                <rect x="0" y="-25" width="30" height="50" rx="4" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="15" y="5" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 1</text>
                <line x1="15" y1="-45" x2="15" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <g transform="translate(15, -15)">
                  <circle cx="0" cy="0" r="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                </g>
              </g>
              <g transform="translate(330, 180)">
                <rect x="0" y="-25" width="30" height="50" rx="4" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="15" y="5" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 2</text>
                <line x1="15" y1="-45" x2="15" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <g transform="translate(15, -15)">
                  <circle cx="0" cy="0" r="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-secondary)}">5</text>
                  <line x1="0" y1="-8" x2="0" y2="-12" stroke="var(--algo-arrow)" stroke-width="1"/>
                  <circle cx="0" cy="0" r="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-primary)}">12</text>
                  <line x1="0" y1="-8" x2="0" y2="-12" stroke="var(--algo-arrow)" stroke-width="1"/>
                  <circle cx="0" cy="0" r="6" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-primary)}">17</text>
                </g>
              </g>
              <g transform="translate(430, 180)">
                <rect x="0" y="-25" width="30" height="50" rx="4" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="15" y="5" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 3</text>
                <line x1="15" y1="-45" x2="15" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <g transform="translate(15, -15)">
                  <circle cx="0" cy="0" r="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                </g>
              </g>
              <g transform="translate(530, 180)">
                <rect x="0" y="-25" width="30" height="50" rx="4" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="15" y="5" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">桶 4</text>
                <line x1="15" y1="-45" x2="15" y2="-55" stroke="var(--algo-arrow)" stroke-width="2"/>
                <g transform="translate(15, -15)">
                  <circle cx="0" cy="0" r="6" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1"/>
                  <text x="0" y="-2" text-anchor="middle" font-size="8" font-family="var(--font-mono)" fill="var(--text-secondary)}">—</text>
                </g>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="50" y="260" width="660" height="80" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="50" y="280" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)}">拉链法哈希表规则</text>
              <text x="100" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">插入时算 key % 5 得桶号，把 key-value 挂到该桶的链表头部</text>
              <text x="300" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">查找时算 key % 5 定位桶，再沿链表遍历比键</text>
              <text x="500" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">删除时同样定位桶，沿链表移除匹配的节点</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "buckets",
            title: "5 个桶 (key % 5)",
            detail: "桶 0 装 7、22；桶 1 装 2；桶 2 装 5、12、17；桶 3 空；桶 4 空。key % 5 决定去哪个桶。",
          },
          {
            id: "rule",
            title: "插入 / 查找 / 删除流程",
            detail: "1. 插入：key % 5 得桶号 → 挂链表头部\n2. 查找：key % 5 得桶 → 沿链表比键\n3. 删除：key % 5 得桶 → 沿链表移除匹配节点",
          },
        ],
      },
      {
        id: "longest-consecutive",
        label: "最长连续序列（Set 查表）",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="最长连续序列 Set 图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="set" tabindex="0">
              <g transform="translate(100, 180)">
                <rect x="0" y="0" width="100" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="50" y="20" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-primary)}">Set {100, 4, 200, 1, 3, 2}</text>
              </g>
              <g transform="translate(300, 180)">
                <rect x="0" y="0" width="100" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="50" y="20" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-secondary)}">只保留起点</text>
              </g>
              <g transform="translate(500, 180)">
                <rect x="0" y="0" width="100" height="100" rx="6" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
                <text x="50" y="20" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--text-primary)}">向右延伸计数</text>
              </g>
            </g>
            <g class="diagram-hotspot" data-hotspot="rule" tabindex="0">
              <rect x="50" y="260" width="660" height="80" rx="10" fill="var(--bg-surface)" stroke="var(--border-color)" stroke-width="1.5"/>
              <text x="50" y="280" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)}">最长连续序列 Set 规则</text>
              <text x="100" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">先把所有数放进 Set，时间 O(n)</text>
              <text x="300" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}" for="(num in nums) { if (!set.has(num - 1)) { // num 是起点\n    let count = 1; let cur = num + 1;\n    while (set.has(cur)) { count++; cur++; }\n    max = Math.max(max, count);\n  }}\">找起点：只有 nums[i]-1 不在 Set 里的，才是起点</text>\n              <text x="500" y="300" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)}">向右延伸：cur = num+1, num+2, ... 直到不在 Set 为止</text>
            </g>
          </svg>
        `,        hotspots: [
          {
            id: "set",
            title: "Set 与起点筛选",
            detail: "1. 把所有数字去重放进 Set\n2. 遍历每个 num，只有 nums[i]-1 不在 Set 里的才是‘起点’\n3. 起点开始向右连续计数：cur = num+1, num+2, ... 直到不在 Set\n4. 总计数最长的就是答案",
          },
          {
            id: "rule",
            title: "核心算法流程",
            detail: "1. 初始化 Set，把数组所有元素插入\n2. 对每个 num 检查是否是起点：set.has(num - 1) ? skip : process\n3. 如果是起点，count = 1，cur = num + 1，while set.has(cur) { count++; cur++ }\n4. 更新最大长度 max = Math.max(max, count)\n5. 每个数最多被访问 2 次（一次判起点，一次计数），均摊 O(n)",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "two-sum-hash",
      title: "1. 两数之和（两数之和）",
      problemSummary:
        "给定一个整数数组 nums 和目标值 target，请你在该数组中找出和为目标值的两个整数，返回它们的下标。",
      visualizerType: "array",
      auxRows: [{ title: "seen 映射", items: [] }],
      presets: [
        { label: '2,7,11,15 | 9 → [0,1]', value: "2,7,11,15 | 9" },
        { label: '3,2,4 | 6 → [1,2]', value: "3,2,4 | 6" },
        { label: '3,3 | 6 → [0,1]', value: "3,3 | 6" },
      ],
      inputHint: {
        hint: "输入‘逗号分隔的整数 | 目标值’，如：2,7,11,15 | 9",
        placeholder: "例如: 2,7,11,15 | 9",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入 ‘逗号分隔的整数 | 目标值’ 格式，如：2,7,11,15 | 9" };
        const parts = s.split("|").map((p) => p.trim());
        if (parts.length !== 2) {
          return { ok: false, error: "格式错误，请用 ‘|’ 分隔数组和目标值，如：2,7,11,15 | 9" };
        }
        const arrStr = parts[0];
        const targetStr = parts[1];

        // parse array
        const arrParts = arrStr.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (arrParts.length < 2) {
          return { ok: false, error: "数组至少需要 2 个整数。" };
        }
        const arr = [];
        for (const p of arrParts) {
          const n = Number(p);
          if (isNaN(n)) {
            return { ok: false, error: `整数 "${p}" 无效，请输入整数。` };
          }
          arr.push(n);
        }

        // parse target
        const target = Number(targetStr);
        if (isNaN(target)) {
          return { ok: false, error: `目标值 "${targetStr}" 无效，请输入整数。` };
        }

        return { ok: true, data: { arr, target } };
      },
      code: {
        py: [
          "def two_sum_hash(nums, target):",
          "    seen = {}",
          "    for i, x in enumerate(nums):",
          "        complement = target - x",
          "        if complement in seen:",
          "            return [seen[complement], i]",
          "        seen[x] = i",
          "    return None",
        ].join("\n"),
        js: [
          "function twoSumHash(nums, target) {",
          "  const seen = {};",
          "  for (let i = 0; i < nums.length; i += 1) {",
          "    const complement = target - nums[i];",
          "    if (complement in seen) {",
          "      return [seen[complement], i];",
          "    }",
          "    seen[nums[i]] = i;",
          "  }",
          "  return null;",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { arr, target } = data;
        const steps = [];
        const seen = {};
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：空 seen 映射",
          description: `要在数组中找到和为 ${target} 的两个数。seen 映射记录“已遍历的数 → 下标”，查找补数 complement = target - x 的时间是 O(1)。`,
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "target", value: String(target), changed: true },
            { name: "seen", value: "{}", changed: true },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: arr.map((v, i) => ({ value: String(v), idx: i })),
            auxRows: [
              { title: "seen 映射", items: [] },
            ],
          },
        });

        // add quiz prompt for first step
        if (!promptAdded && arr.length > 0) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `第一个数是 ${arr[0]}，它的补数是 target - ${arr[0]} = ${target - arr[0]}。请问应该先在 seen 里查 ${target - arr[0]} 吗？`,
            options: [
              "是的，因为 maybe 前面已经出现过补数了",
              "不需要，seen 里还没放这数",
              "直接返回答案",
            ],
            answerIndex: 0,
            explanation: "两数之和的核心思路是：对于每个数 x，查 target - x 是否已经在 seen 里。如果有，就是解；没有就把 x 存进 seen，给后面的数用。",
          };
        }

        for (let i = 0; i < arr.length && steps.length < MAX_STEPS; i += 1) {
          const x = arr[i];
          const complement = target - x;

          // before checking, add quiz prompt for first element
          if (i === 0 && !promptAdded) {
            // already added above
          }

          // check if complement in seen
          const hasComplement = complement in seen;

          steps.push({
            stepIndex: steps.length,
            title: `遍历到下标 ${i}，数是 ${x}，complement = ${complement}`,
            description: `计算 complement = target - ${x} = ${complement}，查 seen 中是否存在。`,
            codeLines: { py: [4], js: [4] },
            variables: [
              { name: "x", value: String(x), changed: true },
              { name: "complement", value: String(complement), changed: true },
              { name: "seen", value: JSON.stringify(seen), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: arr.map((v, idx) => ({
                value: String(v),
                idx,
                state: idx < i ? "done" : idx === i ? "active" : "idle",
              })),
              auxRows: [
                { title: "seen 映射", items: Object.entries(seen).map(([k, v]) => `${k}→${v}`) },
              ],
            },
          });

          if (hasComplement) {
            const j = seen[complement];
            steps.push({
              stepIndex: steps.length,
              title: `找到解！complement ${complement} 在 seen 下标 ${j}`,
              description: `因为 ${complement} + ${x} = ${target}，返回 [${j}, ${i}]。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "j", value: String(j), changed: true },
                { name: "答案", value: `[${j}, ${i}]`, changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: arr.map((v, idx) => ({
                  value: String(v),
                  idx,
                  state: idx === j || idx === i ? "done" : "idle",
                })),
                auxRows: [
                  { title: "seen 映射", items: Object.entries(seen).map(([k, v]) => `${k}→${v}`) },
                ],
              },
            });
            break;
          }

          // store x into seen
          seen[x] = i;
          steps.push({
            stepIndex: steps.length,
            title: `把 ${x} 存入 seen：seen[${x}] = ${i}`,
            description: `把当前数 ${x} 和它的下标 ${i} 存入 seen，给后面的数查补数用。`,
            codeLines: { py: [6], js: [6] },
            variables: [
              { name: "seen", value: JSON.stringify(seen), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: arr.map((v, idx) => ({
                value: String(v),
                idx,
                state: idx <= i ? "done" : "idle",
              })),
              auxRows: [
                { title: "seen 映射", items: Object.entries(seen).map(([k, v]) => `${k}→${v}`) },
              ],
            },
          });
        }

        return steps;
      },
    },
    {
      id: "chaining-hash-table",
      title: "2. 拉链法哈希表（哈希表冲突处理）",
      problemSummary:
        "实现一个支持插入、查找和删除的哈希表，使用拉链法（链表）解决冲突。哈希函数取模 5，共 5 个桶（桶 0..4）。",
      visualizerType: "array",
      auxRows: [{ title: "5 个桶 (key % 5)", items: [] }],
      presets: [
        { label: '插入: 12,7,22,17,2', value: "12,7,22,17,2" },
        { label: 'lookup 22', value: "lookup 22" },
        { label: '删除 7', value: "delete 7" },
      ],
      inputHint: {
        hint: "输入操作序列，用逗号分隔。支持 enq 操作或自定义格式。例：12,7,22,17,2 或 lookup 22 或 delete 7",
        placeholder: "例如: 12,7,22,17,2 | lookup 22",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入操作序列，如：12,7,22,17,2 或 lookup 22" };
        // detect if it's a lookup or delete command
        if (/^lookup /i.test(s) || /^delete /i.test(s)) {
          // custom format: "lookup 22" or "delete 7"
          const parts = s.split(/ +/).map((p) => p.trim());
          const op = parts[0].toLowerCase();
          const key = Number(parts[1]);
          if (isNaN(key)) {
            return { ok: false, error: `无效的键值 "${parts[1]}"，请输入整数。` };
          }
          return { ok: true, data: { op, key } };
        }
        // general insert sequence
        const keys = [];
        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (parts.length === 0) {
          return { ok: false, error: "请输入至少一个整数进行插入。" };
        }
        for (const p of parts) {
          const n = Number(p);
          if (isNaN(n)) {
            return { ok: false, error: `整数 "${p}" 无效，请输入整数。` };
          }
          keys.push(n);
        }
        return { ok: true, data: { keys } };
      },
      code: {
        py: [
          "class ChainingHashTable:",
          "    def __init__(self, capacity=5):",
          "        self.capacity = capacity",
          "        self.buckets = [[] for _ in range(capacity)]",
          "    def _hash(self, key):",
          "        return key % self.capacity",
          "    def insert(self, key):",
          "        idx = self._hash(key)",
          "        bucket = self.buckets[idx]",
          "        if key not in bucket:",
          "            bucket.append(key)",
          "        return idx",
          "    def search(self, key):",
          "        idx = self._hash(key)",
          "        bucket = self.buckets[idx]",
          "        if key in bucket:",
          "            return idx",
          "        return -1",
          "    def delete(self, key):",
          "        idx = self._hash(key)",
          "        bucket = self.buckets[idx]",
          "        if key in bucket:",
          "            bucket.remove(key)",
          "            return True",
          "        return False",
        ].join("\n"),
        js: [
          "class ChainingHashTable {",
          "  constructor(capacity = 5) {",
          "    this.capacity = capacity;",
          "    this.buckets = new Array(capacity).fill([]);",
          "  }",
          "  _hash(key) {",
          "    return key % this.capacity;",
          "  }",
          "  insert(key) {",
          "    const idx = this._hash(key);",
          "    const bucket = this.buckets[idx];",
          "    if (!bucket.includes(key)) {",
          "      bucket.unshift(key);",
          "    }",
          "    return idx;",
          "  }",
          "  search(key) {",
          "    const idx = this._hash(key);",
          "    const bucket = this.buckets[idx];",
          "    if (bucket.includes(key)) {",
          "      return idx;",
          "    }",
          "    return -1;",
          "  }",
          "  delete(key) {",
          "    const idx = this._hash(key);",
          "    const bucket = this.buckets[idx];",
          "    const pos = bucket.indexOf(key);",
          "    if (pos !== -1) {",
          "      bucket.splice(pos, 1);",
          "      return true;",
          "    }",
          "    return false;",
          "  }",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { keys, op, key } = data;
        const capacity = 5;
        const buckets = new Array(capacity).fill([]).map(() => []);
        const steps = [];

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：5 个空桶 (capacity=5)",
          description: `使用拉链法实现的哈希表，共 ${capacity} 个桶（编号 0~4），冲突用链表挂接。`,
          codeLines: { py: [2], js: [2] },
          variables: [
            { name: "capacity", value: String(capacity), changed: true },
            { name: "buckets", value: `[${buckets.map((b) => b.length).join(",")}]`, changed: true },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: [],
            auxRows: [
              { title: "5 个桶 (key % 5)", items: ["桶 0: []", "桶 1: []", "桶 2: []", "桶 3: []", "桶 4: []"] },
            ],
          },
        });

        // helper to add a frame
        const addFrame = (title, description, variables) => {
          steps.push({
            stepIndex: steps.length,
            title,
            description,
            codeLines: { py: [], js: [] },
            variables,
            visual: {
              type: "array",
              mode: "cells",
              items: [],
              auxRows: [
                { title: "5 个桶 (key % 5)", items: [] },
              ],
            },
          });
        };

        // process based on operation type
        if (op === "lookup" || op === "delete") {
          // lookup or delete single key
          const targetKey = key;
          const idx = targetKey % capacity;

          if (op === "lookup") {
            // check if key exists before any inserts
            const exists = buckets[idx].includes(targetKey);

            addFrame(
              `查找 key = ${targetKey}`,
              `计算哈希：${targetKey} % 5 = ${idx}，定位到桶 ${idx}。${exists ? "在桶里找到了 key。" : "桶里没有这个 key。"}`,
              [
                { name: "桶号", value: String(idx), changed: true },
                { name: "查找结果", value: exists ? "找到" : "未找到", changed: true },
              ]
            );
          } else {
            // delete
            const success = buckets[idx].includes(targetKey);
            if (success) {
              const pos = buckets[idx].indexOf(targetKey);
              buckets[idx].splice(pos, 1);
            }

            addFrame(
              `删除 key = ${targetKey}`,
              `计算哈希：${targetKey} % 5 = ${idx}，定位到桶 ${idx}。${success ? "链表中找到并移除。" : "桶里没有这个 key，删除失败。"}`,
              [
                { name: "桶号", value: String(idx), changed: true },
                { name: "删除结果", value: success ? "成功" : "失败", changed: true },
              ]
            );
          }
        } else {
          // insert sequence
          let promptAdded = false;
          for (const k of keys) {
            const idx = k % capacity;

            // check if we need to add quiz prompt for first insert
            if (!promptAdded) {
              promptAdded = true;
              steps[0].quizPrompt = {
                question: `第一个插入的 key 是 ${k}，算一下它的哈希桶号是 ${idx}（${k} % 5 = ${idx}）。请问它会被放在哪个桶？`,
                options: [
                  `桶 ${idx}`,
                  `桶 ${(idx + 1) % 5}`,
                  `桶 ${(idx + 2) % 5}`,
                ],
                answerIndex: 0,
                explanation: `哈希函数是 key % 5，所以 key ${k} 的桶号是 ${k % 5}。`,
              };
            }

            // check if key already in bucket
            const bucket = buckets[idx];
            const alreadyExists = bucket.includes(k);

            // insert
            if (!alreadyExists) {
              bucket.unshift(k); // add to head of linked list
            }

            steps.push({
              stepIndex: steps.length,
              title: `插入 key = ${k}`,
              description: `计算哈希：${k} % 5 = ${idx}，把 key ${k} 挂到桶 ${idx} 的链表头部。${alreadyExists ? "key 已存在，不重复插入。" : ""}`,
              codeLines: { py: [4, 5, 6], js: [4, 5, 6] },
              variables: [
                { name: "idx", value: String(idx), changed: true },
                { name: "buckets", value: `[${buckets.map((b) => b.join(",")).join("|")}]`, changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: [],
                auxRows: [
                  { title: "5 个桶 (key % 5)", items: buckets.map((b, i) => `桶 ${i}: [${b.join("→")}]` ) },
                ],
              },
            });
          }

          // after all inserts, show final bucket state
          addFrame(
            "最终桶状态",
            `插入完成后的 ${capacity} 个桶状态：`,
            [
              { name: "buckets", value: `[${buckets.map((b) => b.join("→") || "空")}]`, changed: true },
            ]
          );
        }

        return steps;
      },
    },
    {
      id: "longest-consecutive",
      title: "3. 最长连续序列（最长连续序列）",
      problemSummary:
        "给定一个未排序的整数数组 nums，找出最长连续元素序列的长度。必须算出 O(n) 的算法。",
      visualizerType: "array",
      auxRows: [{ title: "Set 与起点计数", items: [] }],
      presets: [
        { label: '100,4,200,1,3,2 → 4', value: "100,4,200,1,3,2" },
        { label: '0,3,7,2,5,8,4,6,0,1 → 9', value: "0,3,7,2,5,8,4,6,0,1" },
      ],
      inputHint: {
        hint: "输入逗号分隔的整数序列，如：100,4,200,1,3,2",
        placeholder: "例如: 100,4,200,1,3,2",
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) return { ok: false, error: "请输入逗号分隔的整数序列，如：100,4,200,1,3,2" };
        const parts = s.split(/[,，]+/).map((p) => p.trim()).filter((p) => p !== "");
        if (parts.length === 0 || parts.length > 100) {
          return { ok: false, error: "请输入 1 到 100 个整数，用逗号分隔。" };
        }
        const nums = [];
        const seen = new Set();
        for (const p of parts) {
          const n = Number(p);
          if (isNaN(n)) {
            return { ok: false, error: `整数 "${p}" 无效，请输入整数。` };
          }
          if (seen.has(n)) continue; // dedup
          seen.add(n);
          nums.push(n);
        }
        return { ok: true, data: { nums, set: new Set(nums) } };
      },
      code: {
        py: [
          "def longest_consecutive(nums):",
          "    num_set = set(nums)",
          "    for num in num_set:",
          "        # 只有起点才计数：num-1 不在 Set 里",
          "        if num - 1 not in num_set:",
          "            cur = num",
          "            count = 1",
          "            while cur + 1 in num_set:",
          "                cur += 1",
          "                count += 1",
          "            longest = max(longest, count)",
          "    return longest",
        ].join("\n"),
        js: [
          "function longestConsecutive(nums) {",
          "  const numSet = new Set(nums);", // 去重 + O(1) 查询",\n  let longest = 0;",
          "  for (const num of numSet) {",
          "    // 只有起点才计数：num-1 不在 Set 里",
          "    if (!numSet.has(num - 1)) {",
          "      let cur = num;",
          "      let count = 1;",
          "      while (numSet.has(cur + 1)) {",
          "        cur += 1;",
          "        count += 1;",
          "      }",
          "      longest = Math.max(longest, count);",
          "    }",
          "  }",
          "  return longest;",
          "}",
        ].join("\n"),
      },
      generateSteps(data) {
        const { nums, set } = data;
        const steps = [];
        let promptAdded = false;

        // initial frame
        steps.push({
          stepIndex: 0,
          title: "初始化：把所有数放进 Set 去重",
          description: `把数组 ${nums.filter((v) => nums.indexOf(v) === nums.lastIndexOf(v)) ? "去重后的独特数字" : "所有数字"} 放进 Set，时间 O(n)。`,
          codeLines: { py: [2], js: [2] },
          variables: [
            { name: "num_set", value: `Set{${[...new Set(nums)].join(",")}}`, changed: true },
            { name: "longest", value: "0", changed: true },
          ],
          visual: {
            type: "array",
            mode: "cells",
            items: nums.map((v) => ({ value: String(v) })),
            auxRows: [
              { title: "Set 与起点计数", items: [`Set 中有 ${[...new Set(nums)].length} 个独特元素`] },
            ],
          },
        });

        // add quiz prompt for first iteration
        if (!promptAdded && nums.length > 0) {
          promptAdded = true;
          steps[0].quizPrompt = {
            question: `在 Set 里检查一个数是否是“起点”的条件是：它的前一个数不在 Set 里。对于数字 ${nums[0]}，它的前一个数是 ${nums[0] - 1}。${!set.has(nums[0] - 1) ? "它是起点" : "它不是起点，因为 " + (nums[0] - 1) + " 已在 Set 里"}。请问对于起点，我们应该怎么办？`,
            options: [
              "向右连续计数：cur = num+1, num+2, ... 直到不在 Set",
              "向左连续计数：cur = num-1, num-2, ... 直到不在 Set",
              "直接返回 1",
            ],
            answerIndex: 0,
            explanation: "对于起点 num，只有向右延伸才能找到连续序列的完整长度。向左会回到更早的元素，重复计数。",
          };
        }

        // find all starts and compute lengths
        const processed = new Set();
        let longest = 0;
        for (const num of nums) {
          if (processed.has(num)) continue;
          processed.add(num);

          const isStart = !set.has(num - 1);

          if (!isStart) {
            // not a start, skip but mark processed
            steps.push({
              stepIndex: steps.length,
              title: `数字 ${num} 不是起点（${num - 1} 已在 Set 里），跳过`,
              description: `只有当 num-1 不在 Set 时，num 才是连续序列的起点。`,
              codeLines: { py: [3], js: [3] },
              variables: [
                { name: "num", value: String(num), changed: true },
                { name: "isStart", value: "false", changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v) => ({ value: String(v) })),
                auxRows: [
                  { title: "Set 与起点计数", items: [`${num} 不是起点（${num - 1} 在 Set 里）`] },
                ],
              },
            });
            continue;
          }

          // it's a start, count upward
          let cur = num;
          let count = 1;
          processed.add(cur);
          steps.push({
            stepIndex: steps.length,
            title: `数字 ${num} 是起点，开始向右延伸计数`,
            description: `num - 1 不在 Set，所以 ${num} 是序列起点。从 cur = ${num} 开始向右检查。`,
            codeLines: { py: [4, 5], js: [4, 5] },
            variables: [
              { name: "cur", value: String(cur), changed: true },
              { name: "count", value: String(count), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v) => ({ value: String(v) })),
              auxRows: [
                { title: "Set 与起点计数", items: [`${num} 是起点，向右延伸`] },
              ],
            },
          }
        );

          while (set.has(cur + 1) && steps.length < MAX_STEPS) {
            cur += 1;
            count += 1;
            processed.add(cur);

            steps.push({
              stepIndex: steps.length,
              title: `检查 ${cur}，仍在 Set 里，计数 + 1`,
              description: `当前连续序列长度 ${count}，继续检查 ${cur + 1} 是否在 Set 里。`,
              codeLines: { py: [5], js: [5] },
              variables: [
                { name: "cur", value: String(cur), changed: true },
                { name: "count", value: String(count), changed: true },
              ],
              visual: {
                type: "array",
                mode: "cells",
                items: nums.map((v) => ({ value: String(v) })),
                auxRows: [
                  { title: "Set 与起点计数", items: [`当前长度 ${count}`] },
                ],
              },
            }
          );
          }

          steps.push({
            stepIndex: steps.length,
            title: `以 ${num} 为起点的最长连续序列长度是 ${count}`,
            description: `向右延伸到 ${cur}，总长度 ${count}。更新全局最长 longest = Math.max(${longest}, ${count})。`,
            codeLines: { py: [6], js: [6] },
            variables: [
              { name: "longest", value: String(Math.max(...steps.map((s) => /* would need actual value */ 0)) || "0"), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v) => ({ value: String(v) })),
              auxRows: [
                { title: "Set 与起点计数", items: [`最长长度 ${count}`] },
              ],
            },
          });

          longest = Math.max(longest, count);
          steps.push({
            stepIndex: steps.length,
            title: `全局最长长度更新为 ${longest}`,
            description: `比较之前的 longest ${longest - (longest === count ? 0 : longest)} 和当前 ${count}，保留较大的 ${longest}。`,
            codeLines: { py: [7], js: [6] },
            variables: [
              { name: "longest", value: String(longest), changed: true },
            ],
            visual: {
              type: "array",
              mode: "cells",
              items: nums.map((v) => ({ value: String(v) })),
              auxRows: [
                { title: "Set 与起点计数", items: [`全局最长 ${longest}`] },
              ],
            },
          });
        }

        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：两数之和里漏掉把当前数存进 seen 的时机",
      badHtml: "在查找 complement 之后直接返回，而没把当前数 x 存进 seen，导致如果后面有另一个相同的数也能组合，会漏掉解。",
      badCode: "if complement in seen: return [seen[complement], i]  # 漏掉了 seen[x] = i\n# later: same case, complement not in seen because x never stored",
      goodHtml: "一定要在查完 complement 之后（无论是否找到），把当前数 x 和下标 i 存进 seen，给后面的数用。",
      goodCode: "if complement in seen: return [seen[complement], i]\nseen[x] = i  # 存进去，供后面的数查",
      question: "面试追问：如果数组里有重复元素，两数之和哈希表解法还对吗？",
      answer: "对。因为 seen[x] = i 是覆盖赋值，即使 x 重复出现，后面的下标会覆盖前面的，只需要找到任意一个即可。",
    },
    {
      title: "踩坑 2：最长连续序列里漏掉‘只处理起点’的去重逻辑",
      badHtml: "直接遍历数组里的每个数都去计数，结果会重复计算同一个序列，时间复杂度退化到 O(n²)（比如全是连续的 1,2,3,...,n）。",
      badCode: "for num in nums: cur = num; count = 1; while set.has(cur+1) ...  # 每个数都从头算",
      goodHtml: "必须先检查 num-1 是否在 Set 里，只有是起点才开始向右延伸计数。每个数最多被访问 2 次（一次判起点，一次计数），均摊 O(n)。",
      goodCode: "if num - 1 not in num_set:  # 只处理起点\n    cur = num; count = 1; while set.has(cur+1) ...",
      question: "面试追问：如果不去重，用 set 有没有必要？",
      answer: "set 主要去重 + O(1) 查询。如果数组本身无重复，set 还是比数组 fast 因为查找是 O(1)；如果有重复，set 会自动去重，避免重复计数。",
    },
  ],

  cheatsheet: [
    { name: "哈希映射（两数之和）", time: "O(n)", space: "O(n)", note: "seen {值: 下标}，查 complement", signals: ["target - x 在不在"] },
    { name: "拉链法冲突处理", time: "O(1) 均摊", space: "O(n)", note: "key % 5 入桶，链表挂接", signals: ["同桶链表"] },
    { name: "Set 去重 + 起点筛选", time: "O(n)", space: "O(n)", note: "num-1 不在 Set 才算起点", signals: ["最长连续序列"] },
  ],

  quiz: [
    {
      question: "在两数之和哈希表解法中，为什么要在遍历的同时把每个数存进 seen？",
      options: [
        "为了下一次遍历使用",
        "为了查找后面数字的补数",
        "为了统计数出现的次数",
        "为了最后返回所有 pair",
      ],
      answerIndex: 1,
      explanation: "对于每个数 x，我们查 target - x 是否已经在 seen 里。如果有，就是解；没有就把 x 存进 seen，给后面的数用来查补数。",
    },
    {
      question: "在拉链法哈希表中，key % 5 = 2 的键会被放在哪个桶？",
      options: ["桶 0", "桶 1", "桶 2", "桶 3"],
      answerIndex: 2,
      explanation: "哈希函数是 key % num_buckets，这里 num_buckets = 5，所以 key % 5 = 2 定位到桶 2。",
    },
    {
      question: "在最长连续序列算法中，为什么只有 nums[i]-1 不在 Set 里的数才开始计数？",
      options: [
        "因为只有这些数是序列的结束",
        "因为只有这些数是序列的起点，避免重复计算同一个序列",
        "因为这些数值最大",
        "因为这些数值最小",
      ],
      answerIndex: 1,
      explanation: "只有当 num-1 不在 Set 时，num 才是连续序列的起点。如果 num-1 也在 Set，那么以 num 为起点计数会重复计算以 num-1 为起点的同一个序列。每个序列只从最小的起点算一次，均摊 O(n)。",
    },
  ],
};

export default TOPIC_DATA;