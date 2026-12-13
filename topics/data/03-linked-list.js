/* ==========================================================================
   03-linked-list.js — 专题 03：链表操作与指针技巧
   ========================================================================== */

const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "03-linked-list",
  order: 3,
  title: "链表操作与指针技巧",
  subtitle: "像顺着寻宝线索找下一站：只改指针，不搬动节点",
  level: "基础",
  estimatedTime: "45 分钟",

  analogyHtml: `
    <p class="analogy-title">生活类比：寻宝纸条游戏</p>
    <p>
      数组就像一排连号的电影院座位，你知道 1 号座的地址就能直接算出 8 号座在哪。而<strong>链表（Linked List）</strong>则像一场寻宝游戏：
    </p>
    <ul>
      <li>每个节点就是一张纸条，上面写着两样东西：<strong>宝藏值（val）</strong> 和 <strong>下一张纸条藏在哪里（next 指针）</strong>。</li>
      <li>你不能直接跳到第 5 张纸条，必须从 <code>head</code> 一张张顺着 <code>next</code> 往下找（查找 O(n)）。</li>
      <li>但如果你想在中间<strong>插入或删除</strong>一张纸条，或者把整条线索<strong>原地反转</strong>，不需要搬动任何房间，只要<strong>改写纸条上的下一站箭头</strong>就行了（O(1) 修改指针）！</li>
    </ul>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card is-bad">
        <div class="compare-title">✗ 笨办法：倒进数组再重建 / 用 Set 判环</div>
        <div class="compare-body">
          <ul>
            <li>反转链表或合并链表时把值全抄进数组，改完再新建一串节点，额外白费 <strong>O(n) 空间</strong>。</li>
            <li>特判头节点 <code>head</code> 极易写出一堆 <code>if head is None / if prev is None</code> 的冗长分支，一不小心就空指针报错。</li>
          </ul>
          <div class="compare-highlight">没发挥链表“只改指针不新建节点”的优势，边界代码还特别容易出错。</div>
        </div>
      </div>
      <div class="compare-card is-good">
        <div class="compare-title">✓ 链表三大法宝：三指针、Dummy、快慢指针</div>
        <div class="compare-body">
          <ul>
            <li><strong>先存 next 再改指向</strong>：反转指针前先把 <code>curr.next</code> 存到临时变量 <code>nxt</code>，彻底杜绝断链！</li>
            <li><strong>虚拟头节点 dummy</strong>：在真正的 <code>head</code> 前面加个假节点，让“插入/删除头节点”和普通节点写法完全一致。</li>
            <li><strong>快慢指针（龟兔赛跑）</strong>：慢指针每次走 1 步，快指针走 2 步，O(1) 空间轻松搞定判环与找中点。</li>
          </ul>
          <div class="compare-highlight">口诀：<strong>改指针前先备份 next；头节点会变就用 dummy！</strong></div>
        </div>
      </div>
    </div>
  `,

  diagram: {
    title: "反转链表四步不断链 & 虚拟头节点图解",
    instruction: "切换“反转链表四步口诀”或“dummy 虚拟头节点”，点击各步骤热点查看指针指向细节。",
    modes: [
      {
        id: "reverse-4-steps",
        label: "反转链表四步不变量",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="反转链表四步指针变化图">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="step1" tabindex="0">
              <rect x="44" y="42" width="320" height="126" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-c)" stroke-width="2"/>
              <text x="64" y="70" font-size="14" font-weight="700" fill="var(--algo-ptr-c)">第 1 步：nxt = curr.next</text>
              <text x="64" y="98" font-size="12" fill="var(--text-secondary)">先拿手抓住下一个节点，否则待会一改指向就找不回后续链表了！</text>
              <text x="64" y="144" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">prev [1]   curr [2] → nxt [3]</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step2" tabindex="0">
              <rect x="396" y="42" width="320" height="126" rx="10" fill="var(--bg-surface)" stroke="var(--algo-swap-border)" stroke-width="2"/>
              <text x="416" y="70" font-size="14" font-weight="700" fill="var(--algo-swap-border)">第 2 步：curr.next = prev</text>
              <text x="416" y="98" font-size="12" fill="var(--text-secondary)">真正掉头！让当前节点的箭头反过来指向前面的 prev。</text>
              <text x="416" y="144" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">prev [1] ← curr [2]   nxt [3]</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step3" tabindex="0">
              <rect x="44" y="190" width="320" height="126" rx="10" fill="var(--bg-surface)" stroke="var(--algo-ptr-a)" stroke-width="2"/>
              <text x="64" y="218" font-size="14" font-weight="700" fill="var(--algo-ptr-a)">第 3 步：prev = curr</text>
              <text x="64" y="246" font-size="12" fill="var(--text-secondary)">刚才的 curr 已经安全掉头，prev 前进一步接管新头部。</text>
              <text x="64" y="292" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">[1] ← prev [2]   nxt [3]</text>
            </g>
            <g class="diagram-hotspot" data-hotspot="step4" tabindex="0">
              <rect x="396" y="190" width="320" height="126" rx="10" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="416" y="218" font-size="14" font-weight="700" fill="var(--algo-done-border)">第 4 步：curr = nxt</text>
              <text x="416" y="246" font-size="12" fill="var(--text-secondary)">curr 顺着第 1 步保存的把手走到下一站，继续下一轮！</text>
              <text x="416" y="292" font-size="12" font-family="var(--font-mono)" fill="var(--text-primary)">[1] ← prev [2]   curr [3]</text>
            </g>
          </svg>
        `,
        hotspots: [
          {
            id: "step1",
            title: "1. 为什么要先备份 nxt = curr.next？",
            detail: "链表每个节点只有一个 next 引用。一旦执行 curr.next = prev，原先通往后面节点的唯一线索就被覆盖丢掉了。先用局部变量 nxt 记住下一站，才能安全改指针。",
          },
          {
            id: "step2",
            title: "2. 掉头核心动作：curr.next = prev",
            detail: "最初 prev = None（JavaScript 中为 null），所以原来的头节点 1 掉头后正好指向 null，天然成为反转后的新尾节点！",
          },
          {
            id: "step3",
            title: "3. prev 为什么必须在 curr 更新前先移动？",
            detail: "如果先写 curr = nxt，那 curr 就跑丢到下一站去了，prev 就没法移到刚刚反转好的节点上。记住顺序：prev 先追上 curr，curr 再跳到 nxt。",
          },
          {
            id: "step4",
            title: "4. 循环结束后谁是新的头节点？",
            detail: "当 curr 走到 null 时循环退出，此时 prev 刚好停在原链表的最后一个节点上，因此直接 return prev！",
          },
        ],
      },
      {
        id: "dummy-node",
        label: "为什么需要 Dummy 虚拟头节点",
        svgMarkup: `
          <svg viewBox="0 0 760 360" role="img" aria-label="虚拟头节点 dummy 作用图解">
            <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
            <g class="diagram-hotspot" data-hotspot="dummy-box" tabindex="0">
              <rect x="52" y="110" width="130" height="68" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="5 3"/>
              <text x="117" y="140" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">dummy (哨兵)</text>
              <text x="117" y="162" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">val = -1</text>
            </g>
            <line x1="182" y1="144" x2="246" y2="144" stroke="var(--accent)" stroke-width="2.5"/>
            <g class="diagram-hotspot" data-hotspot="real-head" tabindex="0">
              <rect x="250" y="110" width="130" height="68" rx="10" fill="var(--bg-surface)" stroke="var(--algo-done-border)" stroke-width="2"/>
              <text x="315" y="140" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-primary)">真实头节点</text>
              <text x="315" y="162" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--text-secondary)">val = 1</text>
            </g>
            <line x1="380" y1="144" x2="444" y2="144" stroke="var(--algo-idle-border)" stroke-width="2"/>
            <g class="diagram-hotspot" data-hotspot="tail-return" tabindex="0">
              <rect x="448" y="110" width="248" height="68" rx="10" fill="var(--bg-surface)" stroke="var(--algo-idle-border)" stroke-width="2"/>
              <text x="572" y="140" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-primary)">后续节点 2 → 3 → null</text>
              <text x="572" y="162" text-anchor="middle" font-size="12" font-family="var(--font-mono)" fill="var(--algo-done-border)">return dummy.next</text>
            </g>
            <text x="380" y="250" text-anchor="middle" font-size="13" fill="var(--text-secondary)">无论第 1 个节点被删掉、还是在前面插入了新节点，dummy 永远稳如泰山！</text>
          </svg>
        `,
        hotspots: [
          {
            id: "dummy-box",
            title: "哨兵节点永远不会被删除",
            detail: "在合并链表或删除节点时，真正的第 1 个节点经常换人。有了 dummy 站在最前面当固定锚点，每个节点都有前驱节点，代码可以彻底省掉“是否为空链表 / 是否为头节点”的特判。",
          },
          {
            id: "real-head",
            title: "统一处理“删除头节点”的场景",
            detail: "比如“删除链表中所有等于 val 的节点”：如果第一个节点正好等于 val，只需让 prev = dummy 执行 prev.next = prev.next.next，和其他位置删除一模一样。",
          },
          {
            id: "tail-return",
            title: "最后一定要返回 dummy.next",
            detail: "记住：dummy 只是我们自己造出来的临时辅助节点，答案要的是它后面挂着的那串真实链表，所以结尾返回 dummy.next（注意不要返回最初的 head，因为原 head 可能已被替换或删除！）。",
          },
        ],
      },
    ],
  },

  lessons: [
    {
      id: "reverse-linked-list",
      title: "1. 迭代反转链表（三指针）",
      problemSummary:
        "给你单链表的头节点 head，请你原地反转链表，并返回反转后的链表。使用 prev、curr、nxt 三个指针一步步掉头。",
      visualizerType: "linked-list",
      presets: [
        { label: "常规 5 节点 [1,2,3,4,5]", value: "1,2,3,4,5" },
        { label: "双节点 [10,20]", value: "10,20" },
        { label: "单节点 [99]", value: "99" },
      ],
      inputHint: {
        hint: "输入逗号分隔的节点值（1 ~ 7 个），如：1,2,3,4,5",
        placeholder: "例如: 1,2,3,4,5",
      },
      parseInput(raw) {
        const parts = String(raw || "").split(/[,，\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 7) {
          return { ok: false, error: "请输入 1 到 7 个节点值以便清晰展示链表箭头。" };
        }
        for (const p of parts) {
          if (!/^\d{1,3}$/.test(p)) {
            return { ok: false, error: `节点值 "${p}" 无效：请使用 0 ~ 999 的整数，用逗号分隔。` };
          }
        }
        return { ok: true, data: parts };
      },
      code: {
        py: [
          "def reverse_list(head):",
          "    prev = None",
          "    curr = head",
          "    while curr is not None:",
          "        nxt = curr.next",
          "        curr.next = prev",
          "        prev = curr",
          "        curr = nxt",
          "    return prev",
        ].join("\n"),
        js: [
          "function reverseList(head) {",
          "  let prev = null;",
          "  let curr = head;",
          "  while (curr !== null) {",
          "    const nxt = curr.next;",
          "    curr.next = prev;",
          "    prev = curr;",
          "    curr = nxt;",
          "  }",
          "  return prev;",
          "}",
        ].join("\n"),
      },
      generateSteps(values) {
        const n = values.length;
        const nodes = values.map((v, i) => ({
          id: `n${i}`,
          value: v,
          nextId: i + 1 < n ? `n${i + 1}` : null,
          state: "idle",
        }));
        const cloneNodes = (override = {}) =>
          nodes.map((nd, idx) => ({
            ...nd,
            state: override[idx] || nd.state,
          }));

        const steps = [];
        let prevIdx = -1;
        let currIdx = 0;

        steps.push({
          stepIndex: 0,
          title: "初始化 prev = null, curr = head",
          description: "prev 代表“已经反转好的部分的新头节点”，一开始是 null；curr 指向原链表的第 1 个节点。",
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "prev", value: "null", changed: true },
            { name: "curr", value: values[0], changed: true },
          ],
          visual: {
            type: "linked-list",
            nodes: cloneNodes({ 0: "active" }),
            pointers: [
              { nodeId: null, name: "prev", color: "a" },
              { nodeId: "n0", name: "curr", color: "c" },
            ],
          },
        });

        while (currIdx < n && steps.length < MAX_STEPS) {
          const nxtIdx = currIdx + 1 < n ? currIdx + 1 : -1;
          const stepFrame = {
            stepIndex: steps.length,
            title: `第 1 步：用 nxt 抓住 ${nxtIdx >= 0 ? values[nxtIdx] : "null"}`,
            description: `先保存 nxt = curr.next（即 ${nxtIdx >= 0 ? `节点 ${values[nxtIdx]}` : "null"}），防止接下来改指向时丢失后面所有节点。`,
            codeLines: { py: [4, 5], js: [4, 5] },
            variables: [
              { name: "prev", value: prevIdx >= 0 ? values[prevIdx] : "null" },
              { name: "curr", value: values[currIdx] },
              { name: "nxt", value: nxtIdx >= 0 ? values[nxtIdx] : "null", changed: true },
            ],
            visual: {
              type: "linked-list",
              nodes: cloneNodes({ [currIdx]: "active" }),
              pointers: [
                { nodeId: prevIdx >= 0 ? `n${prevIdx}` : null, name: "prev", color: "a" },
                { nodeId: `n${currIdx}`, name: "curr", color: "c" },
                { nodeId: nxtIdx >= 0 ? `n${nxtIdx}` : null, name: "nxt", color: "b" },
              ],
            },
          };

          if (currIdx === 1) {
            stepFrame.quizPrompt = {
              question: "接下来把 curr.next = prev 后，为什么不能直接写 curr = curr.next 前进到下一个节点？",
              options: [
                "因为 curr.next 刚刚已经被改写指向 prev 了，必须用之前存下的 nxt！",
                "因为 curr.next 一定是 null",
                "因为 JS/Python 不支持连续赋值",
              ],
              answerIndex: 0,
              explanation: "一旦执行了 curr.next = prev，curr 的箭头就倒转指向前面了，所以必须依靠前面保存的 nxt 才能继续往后走。",
            };
          }
          steps.push(stepFrame);

          // 真正改变 nextId
          nodes[currIdx].nextId = prevIdx >= 0 ? `n${prevIdx}` : null;
          nodes[currIdx].state = "swap";

          steps.push({
            stepIndex: steps.length,
            title: `第 2 步：掉头！curr.next = ${prevIdx >= 0 ? values[prevIdx] : "null"}`,
            description: `把节点 ${values[currIdx]} 的 next 指针掉头指向 ${prevIdx >= 0 ? `节点 ${values[prevIdx]}` : "null"}！`,
            codeLines: { py: [6], js: [6] },
            variables: [
              { name: "curr.next", value: prevIdx >= 0 ? values[prevIdx] : "null", changed: true },
              { name: "nxt", value: nxtIdx >= 0 ? values[nxtIdx] : "null" },
            ],
            visual: {
              type: "linked-list",
              nodes: cloneNodes(),
              highlightEdge: `n${currIdx}->${prevIdx >= 0 ? `n${prevIdx}` : "null"}`,
              pointers: [
                { nodeId: prevIdx >= 0 ? `n${prevIdx}` : null, name: "prev", color: "a" },
                { nodeId: `n${currIdx}`, name: "curr", color: "c" },
                { nodeId: nxtIdx >= 0 ? `n${nxtIdx}` : null, name: "nxt", color: "b" },
              ],
            },
          });

          nodes[currIdx].state = "done";
          prevIdx = currIdx;
          currIdx = nxtIdx >= 0 ? nxtIdx : n;

          steps.push({
            stepIndex: steps.length,
            title: "第 3~4 步：prev 与 curr 同步前移",
            description: `先让 prev 接管 ${values[prevIdx]}，再让 curr 前进到 ${currIdx < n ? values[currIdx] : "null"}。`,
            codeLines: { py: [7, 8], js: [7, 8] },
            variables: [
              { name: "prev", value: values[prevIdx], changed: true },
              { name: "curr", value: currIdx < n ? values[currIdx] : "null", changed: true },
            ],
            visual: {
              type: "linked-list",
              nodes: cloneNodes(),
              pointers: [
                { nodeId: `n${prevIdx}`, name: "prev", color: "a" },
                { nodeId: currIdx < n ? `n${currIdx}` : null, name: "curr", color: "c" },
              ],
            },
          });
        }

        steps.push({
          stepIndex: steps.length,
          title: `反转完成！返回新头节点 ${values[prevIdx]}`,
          description: `curr 已变成 null，循环结束。返回 prev（节点 ${values[prevIdx]}），整条链表已完成原地反转！`,
          codeLines: { py: [9], js: [10] },
          variables: [{ name: "返回 prev", value: values[prevIdx], changed: true }],
          visual: {
            type: "linked-list",
            nodes: cloneNodes(),
            pointers: [{ nodeId: `n${prevIdx}`, name: "newHead", color: "a" }],
          },
        });
        return steps;
      },
    },

    {
      id: "linked-list-cycle",
      title: "2. 快慢指针判环（龟兔赛跑）",
      problemSummary:
        "判断一个链表中是否存在环。slow 每次走 1 步，fast 每次走 2 步：若无环，fast 会率先撞到 null；若有环，fast 一定会在环内追上并套圈 slow。",
      visualizerType: "linked-list",
      presets: [
        { label: "有环：5 节点尾连下标 1", value: "3,2,0,-4,5 | 1" },
        { label: "无环：4 节点直链", value: "1,2,3,4 | -1" },
        { label: "大环：5 节点尾连下标 0", value: "1,2,3,4,5 | 0" },
      ],
      inputHint: {
        hint: "输入“节点值列表 | 尾节点连回的下标（-1 表示无环）”，例如：3,2,0,-4,5 | 1",
        placeholder: "例如: 3,2,0,-4,5 | 1",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|").map((s) => s.trim());
        if (parts.length !== 2) {
          return { ok: false, error: "格式有误：请使用“节点列表 | 环入口下标”，如 3,2,0,-4 | 1" };
        }
        const vals = parts[0].split(/[,，\s]+/).filter(Boolean);
        if (vals.length < 2 || vals.length > 7) {
          return { ok: false, error: "节点数量需在 2 ~ 7 个之间。" };
        }
        const pos = Number(parts[1]);
        if (!Number.isInteger(pos) || pos < -1 || pos >= vals.length) {
          return { ok: false, error: `环入口下标 pos 必须是 -1 或 0 ~ ${vals.length - 1} 的整数。` };
        }
        return { ok: true, data: { vals, pos } };
      },
      code: {
        py: [
          "def has_cycle(head):",
          "    slow = head",
          "    fast = head",
          "    while fast and fast.next:",
          "        slow = slow.next",
          "        fast = fast.next.next",
          "        if slow == fast:",
          "            return True",
          "    return False",
        ].join("\n"),
        js: [
          "function hasCycle(head) {",
          "  let slow = head, fast = head;",
          "  while (fast !== null && fast.next !== null) {",
          "    slow = slow.next;",
          "    fast = fast.next.next;",
          "    if (slow === fast) {",
          "      return true;",
          "    }",
          "  }",
          "  return false;",
          "}",
        ].join("\n"),
      },
      generateSteps({ vals, pos }) {
        const n = vals.length;
        const nextOf = (i) => {
          if (i < 0 || i >= n) return -1;
          if (i + 1 < n) return i + 1;
          return pos >= 0 ? pos : -1;
        };
        const makeNodes = (slow, fast, stateOverride = {}) =>
          vals.map((v, i) => ({
            id: `n${i}`,
            value: v,
            nextId: nextOf(i) >= 0 ? `n${nextOf(i)}` : null,
            state:
              stateOverride[i] ||
              (i === slow && i === fast ? "done" : i === slow ? "active" : i === fast ? "swap" : "idle"),
          }));

        const steps = [];
        let slow = 0;
        let fast = 0;
        let round = 0;

        steps.push({
          stepIndex: 0,
          title: "龟兔同起点出发：slow = head, fast = head",
          description: `slow（乌龟）每次走 1 步，fast（兔子）每次走 2 步。${
            pos >= 0 ? `链表尾部连回了下标 ${pos}（节点 ${vals[pos]}）形成环。` : "链表末尾指向 null（无环）。"
          }`,
          codeLines: { py: [2, 3], js: [2] },
          variables: [
            { name: "slow", value: vals[0], changed: true },
            { name: "fast", value: vals[0], changed: true },
            { name: "轮次", value: "0" },
          ],
          visual: {
            type: "linked-list",
            nodes: makeNodes(0, 0),
            pointers: [
              { nodeId: "n0", name: "slow", color: "a" },
              { nodeId: "n0", name: "fast", color: "b" },
            ],
          },
        });

        while (fast >= 0 && nextOf(fast) >= 0 && steps.length < MAX_STEPS) {
          round += 1;
          slow = nextOf(slow);
          fast = nextOf(nextOf(fast));

          const met = slow === fast && slow >= 0;
          const frame = {
            stepIndex: steps.length,
            title: met ? `第 ${round} 轮：fast 套圈追上 slow！` : `第 ${round} 轮：slow 走 1 步，fast 走 2 步`,
            description: met
              ? `slow 和 fast 同时落在节点 ${vals[slow]}（下标 ${slow}）！既然跑得快的能从后面追上跑得慢的，说明链表一定有环！`
              : `slow 来到 ${vals[slow]}，fast 来到 ${fast >= 0 ? vals[fast] : "null"}。两者还未相遇。`,
            codeLines: met ? { py: [5, 6, 7, 8], js: [4, 5, 6, 7] } : { py: [4, 5, 6], js: [3, 4, 5] },
            variables: [
              { name: "轮次", value: String(round), changed: true },
              { name: "slow", value: slow >= 0 ? vals[slow] : "null", changed: true },
              { name: "fast", value: fast >= 0 ? vals[fast] : "null", changed: true },
            ],
            visual: {
              type: "linked-list",
              nodes: makeNodes(slow, fast),
              pointers: [
                { nodeId: slow >= 0 ? `n${slow}` : null, name: "slow", color: "a" },
                { nodeId: fast >= 0 ? `n${fast}` : null, name: "fast", color: "b" },
              ],
            },
          };

          if (round === 1 && !met) {
            frame.quizPrompt = {
              question: "如果链表有环，每次快指针多走 1 步，快指针有没有可能“直接跨过慢指针”永远不相遇？",
              options: [
                "有可能，环长度是奇数就会跳过",
                "不可能！每走一轮两者间距只缩小 1，必然精准相遇",
                "只有环长度小于 3 时才相遇",
              ],
              answerIndex: 1,
              explanation: "在环内，快指针相对慢指针的速度差正好是 2 - 1 = 1 步/轮，间距每次减 1，最终必定归零（精准重合）而绝不会跨过去！",
            };
          }

          steps.push(frame);
          if (met) return steps;
        }

        steps.push({
          stepIndex: steps.length,
          title: "fast 到达链表末尾，返回 False（无环）",
          description: "fast 或 fast.next 已经变成 null，就像跑道走到了尽头，证明链表绝对不存在环。",
          codeLines: { py: [9], js: [10] },
          variables: [{ name: "结果", value: "False (无环)", changed: true }],
          visual: {
            type: "linked-list",
            nodes: makeNodes(slow, -1, Object.fromEntries(vals.map((_, i) => [i, "idle"]))),
            pointers: [
              { nodeId: slow >= 0 ? `n${slow}` : null, name: "slow", color: "a" },
              { nodeId: null, name: "fast", color: "b" },
            ],
          },
        });
        return steps;
      },
    },

    {
      id: "merge-two-lists",
      title: "3. 虚拟头节点：合并两个有序链表",
      problemSummary:
        "将两个升序链表合并为一个新的升序链表。利用 dummy 虚拟头节点与双指针比较，每次把较小的节点接到结果链尾。",
      visualizerType: "linked-list",
      presets: [
        { label: "常规 [1,2,4] + [1,3,4]", value: "1,2,4 | 1,3,4" },
        { label: "长度不等 [2,5] + [1,3,4,6]", value: "2,5 | 1,3,4,6" },
        { label: "一空一非空 [] + [1,2,3]", value: " | 1,2,3" },
      ],
      inputHint: {
        hint: "输入两个升序逗号数组用 | 分隔，如：1,2,4 | 1,3,4",
        placeholder: "例如: 1,2,4 | 1,3,4",
      },
      parseInput(raw) {
        const parts = String(raw || "").split("|");
        if (parts.length !== 2) return { ok: false, error: "格式有误：请用 | 分隔两条链表，如 1,2,4 | 1,3,4" };
        const parseArr = (s) =>
          s
            .split(/[,，\s]+/)
            .filter(Boolean)
            .map(Number);
        const a = parseArr(parts[0]);
        const b = parseArr(parts[1]);
        if (a.some(Number.isNaN) || b.some(Number.isNaN)) {
          return { ok: false, error: "链表元素必须是数字。" };
        }
        if (a.length + b.length === 0 || a.length > 5 || b.length > 5) {
          return { ok: false, error: "每条链表最多 5 个节点，且两条不能同时为空。" };
        }
        const isSorted = (arr) => arr.every((v, i) => i === 0 || arr[i - 1] <= v);
        if (!isSorted(a) || !isSorted(b)) {
          return { ok: false, error: "输入的两条链表都必须是升序（从小到大）！" };
        }
        return { ok: true, data: { a, b } };
      },
      code: {
        py: [
          "def merge_two_lists(l1, l2):",
          "    dummy = ListNode(-1)",
          "    tail = dummy",
          "    while l1 and l2:",
          "        if l1.val <= l2.val:",
          "            tail.next = l1",
          "            l1 = l1.next",
          "        else:",
          "            tail.next = l2",
          "            l2 = l2.next",
          "        tail = tail.next",
          "    tail.next = l1 if l1 else l2",
          "    return dummy.next",
        ].join("\n"),
        js: [
          "function mergeTwoLists(l1, l2) {",
          "  const dummy = new ListNode(-1);",
          "  let tail = dummy;",
          "  while (l1 !== null && l2 !== null) {",
          "    if (l1.val <= l2.val) {",
          "      tail.next = l1;",
          "      l1 = l1.next;",
          "    } else {",
          "      tail.next = l2;",
          "      l2 = l2.next;",
          "    }",
          "    tail = tail.next;",
          "  }",
          "  tail.next = l1 !== null ? l1 : l2;",
          "  return dummy.next;",
          "}",
        ].join("\n"),
      },
      generateSteps({ a, b }) {
        const steps = [];
        let i = 0;
        let j = 0;
        const merged = [];
        let promptAdded = false;

        const buildNodes = (activeSide = null) => {
          const list = [];
          a.forEach((v, idx) => {
            list.push({
              id: `a${idx}`,
              value: v,
              nextId: idx + 1 < a.length ? `a${idx + 1}` : null,
              row: 0,
              state: idx < i ? "done" : idx === i && activeSide === "a" ? "swap" : idx === i ? "active" : "idle",
            });
          });
          b.forEach((v, idx) => {
            list.push({
              id: `b${idx}`,
              value: v,
              nextId: idx + 1 < b.length ? `b${idx + 1}` : null,
              row: 1,
              state: idx < j ? "done" : idx === j && activeSide === "b" ? "swap" : idx === j ? "active" : "idle",
            });
          });
          return list;
        };

        const buildPointers = () => [
          { nodeId: i < a.length ? `a${i}` : null, name: "l1", color: "a", row: 0 },
          { nodeId: j < b.length ? `b${j}` : null, name: "l2", color: "b", row: 1 },
        ];

        steps.push({
          stepIndex: 0,
          title: "创建哨兵节点 dummy 与指针 tail",
          description: "上行是链表 l1，下行是链表 l2。dummy 作为新链表的固定起点，tail 负责往后串接较小节点。",
          codeLines: { py: [2, 3], js: [2, 3] },
          variables: [
            { name: "l1", value: i < a.length ? String(a[i]) : "null" },
            { name: "l2", value: j < b.length ? String(b[j]) : "null" },
            { name: "新链表", value: "dummy → []" },
          ],
          visual: { type: "linked-list", nodes: buildNodes(), pointers: buildPointers() },
        });

        while (i < a.length && j < b.length && steps.length < MAX_STEPS) {
          const pickA = a[i] <= b[j];
          const cmpFrame = {
            stepIndex: steps.length,
            title: `比较 l1(${a[i]}) 与 l2(${b[j]})`,
            description: pickA
              ? `${a[i]} <= ${b[j]}，选择把 l1 当前节点 ${a[i]} 接到 tail 后面，并让 l1 前进。`
              : `${b[j]} < ${a[i]}，选择把 l2 当前节点 ${b[j]} 接到 tail 后面，并让 l2 前进。`,
            codeLines: pickA ? { py: [4, 5, 6, 7, 11], js: [4, 5, 6, 7, 12] } : { py: [4, 8, 9, 10, 11], js: [4, 8, 9, 10, 12] },
            variables: [
              { name: "l1", value: String(a[i]) },
              { name: "l2", value: String(b[j]) },
              { name: "选中", value: String(pickA ? a[i] : b[j]), changed: true },
              { name: "已合并", value: `[${merged.join(",")}]` },
            ],
            visual: {
              type: "linked-list",
              nodes: buildNodes(pickA ? "a" : "b"),
              pointers: buildPointers(),
            },
          };

          if (!promptAdded && i === 0 && j === 0) {
            promptAdded = true;
            cmpFrame.quizPrompt = {
              question: "当其中一条链表走完（例如 l1 变成 null）而 l2 还剩 3 个节点时，接下来怎么做最省事？",
              options: [
                "继续写 while 循环把 l2 剩下的节点一个一个搬过去",
                "直接一句话 tail.next = l2，把整条剩余尾巴直接挂过来！",
                "必须全部重新创建节点",
              ],
              answerIndex: 1,
              explanation: "因为 l2 本身就已经是有序且串好的链表！直接让 tail.next 指向剩下的那条链表头，剩下的节点 O(1) 瞬间接上！",
            };
          }

          steps.push(cmpFrame);
          if (pickA) {
            merged.push(a[i]);
            i += 1;
          } else {
            merged.push(b[j]);
            j += 1;
          }
        }

        const rest = i < a.length ? a.slice(i) : b.slice(j);
        const finalMerged = merged.concat(rest);

        steps.push({
          stepIndex: steps.length,
          title: rest.length ? `拼接剩余尾巴 [${rest.join(",")}]，返回 dummy.next` : "两条链表均已合并完毕",
          description: `最终合并结果：[${finalMerged.join(" → ")}]。`,
          codeLines: { py: [12, 13], js: [14, 15] },
          variables: [{ name: "最终链表", value: `[${finalMerged.join(",")}]`, changed: true }],
          visual: {
            type: "linked-list",
            nodes: finalMerged.map((v, idx) => ({
              id: `m${idx}`,
              value: v,
              nextId: idx + 1 < finalMerged.length ? `m${idx + 1}` : null,
              state: "done",
            })),
            pointers: [{ nodeId: "m0", name: "dummy.next", color: "a" }],
          },
        });
        return steps;
      },
    },
  ],

  pitfalls: [
    {
      title: "踩坑 1：反转或删除节点时忘记保存 next 导致断链",
      badHtml: "直接写 <code>curr.next = prev; curr = curr.next</code>，第二句实际上让 <code>curr</code> 往回跳了，彻底丢失原链表后面的所有节点。",
      badCode: "curr.next = prev\ncurr = curr.next  # 错！跳回 prev 了",
      goodHtml: "在修改任何 <code>.next</code> 之前，先用临时变量 <code>nxt = curr.next</code> 把下一站稳稳抓住。",
      goodCode: "nxt = curr.next\ncurr.next = prev\nprev = curr\ncurr = nxt",
      question: "面试追问：能写出递归版本的反转链表吗？递归版本的时间和空间复杂度分别是多少？",
      answer: "可以：先递归反转 head.next，再让 head.next.next = head 并把 head.next = None。时间仍是 O(n)，但因为用了 n 层系统调用栈，空间复杂度是 O(n)（迭代版是 O(1)）。",
    },
    {
      title: "踩坑 2：快慢指针循环条件漏判 fast.next 导致空指针报错",
      badHtml: "只写 <code>while fast:</code> 就直接执行 <code>fast = fast.next.next</code>，当链表长度为奇数、fast 停在最后一个节点时，<code>fast.next</code> 是 null，再取 <code>.next</code> 直接崩溃。",
      badCode: "while fast is not None:\n    fast = fast.next.next  # 若 fast.next 为 None 直接报错",
      goodHtml: "因为要连续跳两步，循环条件必须同时保证 <code>fast</code> 和 <code>fast.next</code> 都非空。",
      goodCode: "while fast is not None and fast.next is not None:\n    slow = slow.next\n    fast = fast.next.next",
      question: "面试追问：如果链表有环，怎么O(1)空间找到“环的入口节点”？",
      answer: "当 slow 和 fast 第一次相遇时，把其中一个指针放回 head，然后两个指针都改成每次走 1 步，它们再次相遇的位置就恰好是环的入口！（数学证明：头到入口距离 a 等于相遇点再绕回入口的距离）。",
    },
  ],

  cheatsheet: [
    { name: "反转链表（迭代）", time: "O(n)", space: "O(1)", note: "prev/curr/nxt 三指针", signals: ["反转链表", "K个一组翻转", "回文链表后半段"] },
    { name: "快慢指针", time: "O(n)", space: "O(1)", note: "fast 走 2 步，slow 走 1 步", signals: ["判断是否有环", "找链表中点", "倒数第 K 个节点"] },
    { name: "Dummy 虚拟头节点", time: "O(n)", space: "O(1)", note: "消除头节点特判", signals: ["合并链表", "删除节点", "分隔链表"] },
  ],

  quiz: [
    {
      question: "用迭代法原地反转一个长度为 n 的单链表，时间和空间复杂度分别是？",
      options: ["时间 O(n)，空间 O(n)", "时间 O(n)，空间 O(1)", "时间 O(n log n)，空间 O(1)", "时间 O(1)，空间 O(1)"],
      answerIndex: 1,
      explanation: "只需遍历一遍所有节点（O(n)），过程中只额外使用了 prev、curr、nxt 三个固定指针（O(1)）。",
    },
    {
      question: "快慢指针判断链表是否有环时，while 循环的条件应该怎么写？",
      options: [
        "while slow and fast:",
        "while fast and fast.next:",
        "while fast.next:",
        "while slow != fast:",
      ],
      answerIndex: 1,
      explanation: "因为循环体内会访问 fast.next.next，必须确保 fast 和 fast.next 都不为空。",
    },
    {
      question: "在合并两个有序链表时，引入虚拟头节点 dummy 的最大好处是？",
      options: [
        "把时间复杂度从 O(n²) 降到 O(n)",
        "避免在空结果链表时对“第一个节点”做单独的 if/else 特殊判断",
        "可以把空间复杂度降为 O(0)",
        "能自动去重",
      ],
      answerIndex: 1,
      explanation: "有了 dummy 之后，新链表永远不为空，每次只需统一写 tail.next = node，最后返回 dummy.next 即可。",
    },
  ],
};

export default TOPIC_DATA;
