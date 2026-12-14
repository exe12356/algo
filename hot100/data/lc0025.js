/* ==========================================================================
   hot100/data/lc0025.js — LeetCode 25：K 个一组翻转链表（困难，链表）
   - 严格遵循 HOT100_SPEC.md 第 5.2~5.5、6.1~6.3、7.5、9 节数据契约
   - 默认导出 PROBLEM_DATA；纯 ES Module，无 DOM、无网络、无异步、无定时器
   ========================================================================== */

const MAX_STEPS = 500;
const MAX_NODES = 16;
const MAX_K = 12;

/** 统一的温和错误返回。 */
function fail(message) {
  return { ok: false, error: message };
}

/** 解析逗号分隔的整数列表；返回 { nums } 或 { error }。 */
function parseIntList(text) {
  const parts = text.split(",");
  const nums = [];
  for (const part of parts) {
    const token = part.trim();
    if (token === "") {
      return { error: "检测到空项（连续逗号或末尾逗号），请把每个节点值写完整。" };
    }
    if (!/^-?\d+$/.test(token)) {
      return { error: `“${token}” 不是合法整数，请只保留整数并用逗号分隔。` };
    }
    const value = Number(token);
    if (!Number.isSafeInteger(value)) {
      return { error: `节点值 ${token} 超出安全整数范围。` };
    }
    nums.push(value);
  }
  return { nums };
}

/**
 * 解析 "节点值列表|k"，例如 "1,2,3,4,5|2"。
 * 也接受中文逗号、分号与 "k=2" 写法；空串、非法字符、超长输入都返回 ok:false。
 */
function parseInput(raw) {
  try {
    if (raw === null || raw === undefined) {
      return fail("请输入“节点值|k”，例如：1,2,3,4,5|2");
    }
    const text = String(raw).trim();
    if (text === "") {
      return fail("输入不能为空，请按“节点值|k”书写，例如：1,2,3,4,5|2");
    }
    if (text.length > 400) {
      return fail(`输入过长，请最多输入 ${MAX_NODES} 个节点值。`);
    }
    const normalized = text
      .replace(/，/g, ",")
      .replace(/[；;]/g, "|")
      .replace(/k\s*=\s*/gi, "")
      .replace(/\s+/g, "");
    const parts = normalized.split("|");
    if (parts.length !== 2) {
      return fail("请用 | 分隔链表与 k，例如：1,2,3,4,5|2");
    }
    const listPart = parseIntList(parts[0]);
    if (listPart.error) return fail(listPart.error);
    const nums = listPart.nums;
    if (nums.length === 0) return fail("链表至少需要 1 个节点。");
    if (nums.length > MAX_NODES) {
      return fail(`节点数 ${nums.length} 超过动画上限 ${MAX_NODES}。`);
    }
    if (!/^\d+$/.test(parts[1])) {
      return fail(`k 必须是正整数，收到的是“${parts[1]}”。`);
    }
    const k = Number(parts[1]);
    if (!Number.isInteger(k) || k < 1) return fail("k 必须是大于等于 1 的整数。");
    if (k > MAX_K) return fail(`k=${k} 超过动画上限 ${MAX_K}。`);
    return { ok: true, data: { nums, k } };
  } catch (error) {
    return fail("输入格式有误，请按“节点值|k”书写，例如：1,2,3,4,5|2");
  }
}

/** 依据下标状态生成单个节点的状态色。 */
function stateOf(index, opts) {
  const o = opts || {};
  if (o.errorFrom !== undefined && index >= o.errorFrom) return "error";
  if (o.curr === index) return "swap";
  if (o.groupStart !== undefined && o.groupEnd !== undefined && index >= o.groupStart && index <= o.groupEnd) {
    return o.groupDone ? "done" : "active";
  }
  if (o.doneUntil !== undefined && index <= o.doneUntil) return "done";
  return "idle";
}

/** linked-list 载荷：节点保持原下标，next 指针按当前连接关系绘制。 */
function buildListVisual(values, links, opts) {
  const o = opts || {};
  const nodes = values.map((value, index) => ({
    id: `n${index}`,
    value: String(value),
    nextId: links[index] === null || links[index] === undefined ? null : `n${links[index]}`,
    state: stateOf(index, o),
    row: 0
  }));
  const pointers = (o.pointers || []).map((pointer, slot) => ({
    name: pointer.name,
    nodeId: pointer.index === null || pointer.index === undefined ? null : `n${pointer.index}`,
    color: pointer.color || ["a", "b", "c"][slot % 3]
  }));
  return { type: "linked-list", nodes, pointers, highlightEdge: o.highlightEdge || "" };
}

/** stack-queue 载荷：一组节点压栈，再弹出拼到结果链表。 */
function buildStackVisual(values, opts) {
  const o = opts || {};
  const stack = o.stack || [];
  const result = o.result || [];
  const curr = Math.min(o.curr === undefined ? 0 : o.curr, values.length - 1);
  return {
    type: "stack-queue",
    inputArray: {
      items: values.map((value, index) => ({
        value,
        state: index === curr ? "active" : o.doneUntil !== undefined && index <= o.doneUntil ? "done" : "idle"
      })),
      pointers: [{ name: "curr", index: curr, color: "b" }]
    },
    containers: [
      {
        title: `第 ${o.groupNo || 1} 组栈（后进先出，容量 ${o.k || 1}）`,
        kind: "stack",
        items: stack.map((index, slot) => ({
          value: values[index],
          state: slot === stack.length - 1 ? "swap" : "idle"
        })),
        capacity: o.k || 1
      },
      {
        title: "已拼好的结果链表",
        kind: "queue",
        items: result.map((index, slot) => ({
          value: values[index],
          state: slot === result.length - 1 ? "active" : "done"
        })),
        capacity: values.length
      }
    ]
  };
}

/** interval-timeline 载荷：把链表切成“完整 K 组 + 尾部”。 */
function buildGroupTimeline(values, groups, sweep) {
  const intervals = groups.map((group, index) => ({
    start: group.start,
    end: group.start + group.count - 1,
    label: `第${index + 1}组 ${group.count}个`,
    state: group.count === group.k ? "active" : "swap"
  }));
  return {
    type: "interval-timeline",
    lanes: [{ title: "链表分组", intervals }],
    sweepLine: sweep,
    coverage: groups.map((group) => ({
      start: group.start,
      end: group.start + group.count - 1,
      count: group.count,
      state: group.count === group.k ? "active" : "swap"
    })),
    pointers: [{ pos: sweep, label: `i=${sweep}`, color: "a" }],
    axisLabel: "链表下标轴（每 K 个切一组）"
  };
}

/** 把链表按下标切成组：完整组 count=k，最后一组可能不足。 */
function splitGroups(n, k) {
  const groups = [];
  let start = 0;
  while (start < n) {
    const count = Math.min(k, n - start);
    groups.push({ start, count, k });
    start += count;
  }
  return groups;
}

/** 主场景：迭代法，用 dummy + groupPrev 逐组翻转。 */
function traceGenerateSteps(data) {
  const values = data.nums.slice();
  const k = data.k;
  const n = values.length;
  const links = values.map((_, index) => (index + 1 < n ? index + 1 : null));
  const steps = [];
  let quizUsed = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) => buildListVisual(values, links, opts);

  push({
    title: "初始化 dummy 与 groupPrev",
    description: `链表 [${values.join("→")}] 共 ${n} 个节点，k=${k}；dummy 指向头节点 ${values[0]}，groupPrev 先指向 dummy，这样第一组也有稳定的前驱。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "groupPrev", value: "dummy", changed: true },
      { name: "头节点", value: String(values[0]), changed: false }
    ],
    visual: visual({ pointers: [{ name: "groupPrev", index: null, color: "a" }] }),
    invariant: "不变量：groupPrev 之前的节点都已按 K 组翻转并接好。",
    annotation: "dummy 让“第一组没有前驱”不再是特例"
  });

  push({
    title: "分组计划",
    description: `n=${n}，k=${k}：可以完整翻转 ${Math.floor(n / k)} 组，最后剩 ${n % k} 个节点不足 K 个，将原样保留。`,
    codeLines: { py: [5], js: [5] },
    variables: [
      { name: "完整组数", value: String(Math.floor(n / k)), changed: true },
      { name: "剩余", value: String(n % k), changed: true }
    ],
    visual: visual({ pointers: [{ name: "groupPrev", index: null, color: "a" }] }),
    invariant: "不变量：未处理部分总是从 groupPrev.next 开始。"
  });

  let groupStart = 0;
  let groupNo = 0;
  let groupPrevIndex = null;
  while (groupStart < n) {
    const groupEnd = groupStart + k - 1;
    const prevIndex = groupPrevIndex;

    if (groupEnd >= n) {
      push({
        title: `第 ${groupNo + 1} 组不足 K 个：保留尾部`,
        description: `从下标 ${groupStart} 开始只剩 ${n - groupStart} 个节点，不足 k=${k} 个；按题意保持原顺序，不翻转。`,
        codeLines: { py: [9, 10], js: [9, 10] },
        variables: [
          { name: "剩余节点", value: String(n - groupStart), changed: true },
          { name: "k", value: String(k), changed: false }
        ],
        visual: visual({
          groupStart,
          groupEnd: n - 1,
          pointers: [{ name: "groupPrev", index: prevIndex, color: "a" }]
        }),
        invariant: "不变量：不足 K 的尾部保持原顺序。",
        annotation: "尾部原样保留"
      });
      break;
    }

    groupNo += 1;
    for (let stepNo = 1; stepNo <= k; stepNo += 1) {
      const kthIndex = groupStart + stepNo - 1;
      push({
        title: `第 ${groupNo} 组：kth 前进到下标 ${kthIndex}`,
        description: `第 ${groupNo} 组从下标 ${groupStart} 开始，kth 走了 ${stepNo} 步，指向节点 ${kthIndex}（值 ${values[kthIndex]}）。`,
        codeLines: { py: [7], js: [7] },
        variables: [
          { name: "groupNo", value: String(groupNo), changed: false },
          { name: "kth", value: `节点${kthIndex}(${values[kthIndex]})`, changed: true },
          { name: "步数", value: `${stepNo}/${k}`, changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          pointers: [
            { name: "kth", index: kthIndex, color: "b" },
            { name: "groupPrev", index: prevIndex, color: "a" }
          ]
        }),
        invariant: `不变量：kth 是从 groupPrev 往后数的第 ${stepNo} 个节点。`
      });
    }

    const groupNext = links[groupEnd];
    push({
      title: `第 ${groupNo} 组：保存 groupNext`,
      description: `kth=节点 ${groupEnd}（值 ${values[groupEnd]}），它的 next 是 ${groupNext === null ? "null" : `节点 ${groupNext}（值 ${values[groupNext]}）`}；先保存 groupNext，翻转后好把组尾接回去。`,
      codeLines: { py: [11], js: [11] },
      variables: [
        { name: "groupNext", value: groupNext === null ? "null" : `节点${groupNext}`, changed: true }
      ],
      visual: visual({
        groupStart,
        groupEnd,
        pointers: [
          { name: "groupPrev", index: prevIndex, color: "a" },
          { name: "kth", index: groupEnd, color: "b" }
        ]
      }),
      invariant: "不变量：groupNext 是组外第一个节点，翻转期间不会丢。"
    });

    let prev = null;
    let curr = groupStart;
    for (let i = 0; i < k; i += 1) {
      const nxt = links[curr];
      push({
        title: `第 ${groupNo} 组：保存 next（curr=${curr}）`,
        description: `curr 指向节点 ${curr}（值 ${values[curr]}），它的 next 是 ${nxt === null ? "null" : `节点 ${nxt}（值 ${values[nxt]}）`}；马上要改写 curr.next，先存好 next。`,
        codeLines: { py: [14], js: [15] },
        variables: [
          { name: "curr", value: `节点${curr}(${values[curr]})`, changed: true },
          { name: "next", value: nxt === null ? "null" : `节点${nxt}`, changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          curr,
          pointers: [
            { name: "prev", index: prev, color: "a" },
            { name: "curr", index: curr, color: "b" },
            { name: "next", index: nxt, color: "c" }
          ]
        }),
        invariant: "不变量：next 保存了 curr 原来的后继。"
      });

      links[curr] = prev;
      const frame = {
        title: `第 ${groupNo} 组：断链重连 ${curr} → ${prev === null ? "null" : prev}`,
        description: `执行 curr.next = prev：节点 ${curr}（值 ${values[curr]}）的 next 从 ${nxt === null ? "null" : `节点 ${nxt}`} 改成 ${prev === null ? "null" : `节点 ${prev}（值 ${values[prev]}）`}；组内箭头开始反向。`,
        codeLines: { py: [15], js: [16] },
        variables: [
          { name: "curr.next", value: prev === null ? "null" : `节点${prev}`, changed: true },
          { name: "已反转", value: String(i + 1), changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          curr,
          pointers: [
            { name: "prev", index: prev, color: "a" },
            { name: "curr", index: curr, color: "b" }
          ],
          highlightEdge: `n${curr}->${prev === null ? "null" : `n${prev}`}`
        }),
        invariant: "不变量：组内已处理的节点都指向更早的节点。"
      };
      if (!quizUsed) {
        quizUsed = true;
        frame.quizPrompt = {
          question: `节点 ${curr} 的 next 刚被改成 ${prev === null ? "null" : `节点 ${prev}`}，下一步 prev 与 curr 应该怎么动？`,
          options: ["prev = curr，curr = 之前保存的 next", "curr = prev，prev = next", "两个指针都不动"],
          answerIndex: 0,
          explanation: "prev 前移到刚翻转的节点，curr 回到未处理部分，才能继续翻转组内下一个节点。"
        };
      }
      push(frame);

      prev = curr;
      curr = nxt;
      push({
        title: `第 ${groupNo} 组：prev/curr 前进（prev=${prev}）`,
        description: `prev 前进到节点 ${prev}（值 ${values[prev]}），curr 前进到 ${curr === null ? "null" : `节点 ${curr}（值 ${values[curr]}）`}；本组还剩 ${k - i - 1} 个节点没翻转。`,
        codeLines: { py: [16, 17], js: [17, 18] },
        variables: [
          { name: "prev", value: `节点${prev}`, changed: true },
          { name: "curr", value: curr === null ? "null" : `节点${curr}`, changed: true },
          { name: "组内剩余", value: String(k - i - 1), changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          curr: curr === null ? undefined : curr,
          pointers: [
            { name: "prev", index: prev, color: "a" },
            { name: "curr", index: curr, color: "b" }
          ]
        }),
        invariant: "不变量：prev 指向组内已反转部分的头，curr 指向未反转部分。"
      });
    }

    if (prevIndex === null) {
      push({
        title: `第 ${groupNo} 组：dummy 接上新头 ${groupEnd}`,
        description: `第一组的 groupPrev 是 dummy：让 dummy.next 指向翻转后的新头节点 ${groupEnd}（值 ${values[groupEnd]}），新头正式成为整条链表的头。`,
        codeLines: { py: [19], js: [21] },
        variables: [
          { name: "dummy.next", value: `节点${groupEnd}`, changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          groupDone: true,
          pointers: [
            { name: "newHead", index: groupEnd, color: "a" },
            { name: "tail", index: groupStart, color: "b" }
          ]
        }),
        invariant: "不变量：dummy.next 始终是已处理部分的头。"
      });
    } else {
      links[prevIndex] = prev;
      push({
        title: `第 ${groupNo} 组：组前节点 ${prevIndex} 接上新头 ${groupEnd}`,
        description: `groupPrev 是节点 ${prevIndex}（值 ${values[prevIndex]}）：让它的 next 指向翻转后的新头节点 ${groupEnd}，把这一组接回前面已处理的链表。`,
        codeLines: { py: [19], js: [21] },
        variables: [
          { name: "groupPrev.next", value: `节点${groupEnd}`, changed: true }
        ],
        visual: visual({
          groupStart,
          groupEnd,
          groupDone: true,
          pointers: [
            { name: "groupPrev", index: prevIndex, color: "a" },
            { name: "newHead", index: groupEnd, color: "b" }
          ],
          highlightEdge: `n${prevIndex}->n${groupEnd}`
        }),
        invariant: "不变量：已处理部分与当前组重新连成一条链。"
      });
    }

    links[groupStart] = groupNext;
    push({
      title: `第 ${groupNo} 组：组尾 ${groupStart} 接回 groupNext`,
      description: `原来的组内第一个节点 ${groupStart}（值 ${values[groupStart]}）现在变成组尾，把它的 next 指向 ${groupNext === null ? "null" : `节点 ${groupNext}（值 ${values[groupNext]}）`}，接上剩余部分。`,
      codeLines: { py: [20], js: [22] },
      variables: [
        { name: "tail.next", value: groupNext === null ? "null" : `节点${groupNext}`, changed: true }
      ],
      visual: visual({
        groupStart,
        groupEnd,
        groupDone: true,
        pointers: [
          { name: "tail", index: groupStart, color: "a" },
          { name: "groupNext", index: groupNext, color: "b" }
        ],
        highlightEdge: `n${groupStart}->${groupNext === null ? "null" : `n${groupNext}`}`
      }),
      invariant: "不变量：已翻转组与未处理部分重新连接。"
    });

    groupStart += k;
    groupPrevIndex = groupStart - k;
    push({
      title: `第 ${groupNo} 组完成：groupPrev 前进到 ${groupStart - k}`,
      description: `groupPrev 更新为节点 ${groupStart - k}（值 ${values[groupStart - k]}），它是刚翻转组的组尾；未处理部分从下标 ${groupStart} 开始，还剩 ${Math.max(0, n - groupStart)} 个节点。`,
      codeLines: { py: [21], js: [23] },
      variables: [
        { name: "groupPrev", value: `节点${groupStart - k}`, changed: true },
        { name: "剩余", value: String(Math.max(0, n - groupStart)), changed: true }
      ],
      visual: visual({
        doneUntil: groupStart - 1,
        pointers: [{ name: "groupPrev", index: groupStart - k, color: "a" }]
      }),
      invariant: "不变量：groupPrev 是所有已翻转组的最后一个节点。"
    });
  }

  push({
    title: "结束：返回 dummy.next",
    description: `所有组处理完，dummy.next 指向节点 ${links && values.length ? findHead(links, n) : 0}；最终链表顺序为 ${orderOf(links, n, values).join("→")}。`,
    codeLines: { py: [10], js: [9] },
    variables: [
      { name: "结果", value: orderOf(links, n, values).join("→"), changed: true }
    ],
    visual: visual({
      doneUntil: n - 1,
      pointers: [{ name: "head", index: findHead(links, n), color: "a" }]
    }),
    invariant: "终止：每组都已翻转并拼接，尾部不足 K 的部分保持原样。",
    annotation: "全部完成"
  });

  return steps;
}

/** 找回当前链表头（没有任何节点指向它的节点）。 */
function findHead(links, n) {
  const pointed = new Set();
  for (let i = 0; i < n; i += 1) {
    if (links[i] !== null && links[i] !== undefined) pointed.add(links[i]);
  }
  for (let i = 0; i < n; i += 1) {
    if (!pointed.has(i)) return i;
  }
  return 0;
}

/** 按 next 指针走一遍，得到当前显示顺序。 */
function orderOf(links, n, values) {
  const order = [];
  const seen = new Set();
  let cur = findHead(links, n);
  while (cur !== null && cur !== undefined && !seen.has(cur) && order.length < n) {
    seen.add(cur);
    order.push(values[cur]);
    cur = links[cur];
  }
  if (order.length < n) {
    for (let i = 0; i < n; i += 1) {
      if (!seen.has(i)) {
        order.push(values[i]);
        seen.add(i);
      }
    }
  }
  return order;
}

/** 对照场景：用栈保存一组节点，再依次弹出重连。 */
function contrastGenerateSteps(data) {
  const values = data.nums.slice();
  const k = data.k;
  const n = values.length;
  const steps = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };
  const visual = (opts) => buildStackVisual(values, opts);

  push({
    title: "初始化：dummy + 结果链",
    description: `链表 [${values.join("→")}] 共 ${n} 个节点，k=${k}；用 dummy 作为结果链表的头，每一组先把节点压栈，再弹出接在结果链尾部。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "k", value: String(k), changed: true },
      { name: "结果长度", value: "0", changed: true }
    ],
    visual: visual({ stack: [], result: [], curr: 0, k, groupNo: 1 }),
    invariant: "不变量：结果链表里都是已处理完的节点。"
  });

  push({
    title: "分组计划",
    description: `n=${n}，k=${k}：有 ${Math.floor(n / k)} 组可以完整入栈，剩下 ${n % k} 个节点不足 K 个，直接留在尾部。`,
    codeLines: { py: [5], js: [5] },
    variables: [
      { name: "完整组数", value: String(Math.floor(n / k)), changed: true },
      { name: "剩余", value: String(n % k), changed: true }
    ],
    visual: visual({ stack: [], result: [], curr: 0, k, groupNo: 1 }),
    invariant: "不变量：每组最多压入 k 个节点。"
  });

  const result = [];
  let groupStart = 0;
  let groupNo = 0;
  while (groupStart + k <= n) {
    groupNo += 1;
    const stack = [];
    for (let i = 0; i < k; i += 1) {
      const index = groupStart + i;
      stack.push(index);
      push({
        title: `第 ${groupNo} 组：节点 ${index} 压栈`,
        description: `把节点 ${index}（值 ${values[index]}）压入栈，栈大小为 ${stack.length}；栈顶是 ${values[index]}，它会在本组最先被弹出。`,
        codeLines: { py: [8, 11], js: [8, 10] },
        variables: [
          { name: "栈", value: `[${stack.map((idx) => values[idx]).join(",")}]`, changed: true },
          { name: "栈大小", value: String(stack.length), changed: true }
        ],
        visual: visual({ stack: stack.slice(), result: result.slice(), curr: index, k, groupNo, doneUntil: groupStart - 1 }),
        invariant: "不变量：栈内顺序与链表中该组的顺序一致。"
      });
    }

    let popCount = 0;
    while (stack.length > 0) {
      const index = stack.pop();
      result.push(index);
      popCount += 1;
      const frame = {
        title: `第 ${groupNo} 组：弹出节点 ${index} 接到结果链`,
        description: `弹出栈顶节点 ${index}（值 ${values[index]}），它是本组原来的第 ${k - popCount + 1} 个节点；接到结果链尾部，结果变成 [${result.map((idx) => values[idx]).join("→")}]。`,
        codeLines: { py: [17, 18], js: [16, 17] },
        variables: [
          { name: "弹出", value: `节点${index}`, changed: true },
          { name: "结果长度", value: String(result.length), changed: true },
          { name: "栈大小", value: String(stack.length), changed: true }
        ],
        visual: visual({ stack: stack.slice(), result: result.slice(), curr: index, k, groupNo, doneUntil: groupStart + k - 1 }),
        invariant: "不变量：结果链尾部正好是刚弹出的节点。"
      };
      if (!quizUsed) {
        quizUsed = true;
        frame.quizPrompt = {
          question: `第 ${groupNo} 组压栈顺序是 ${Array.from({ length: k }, (_, i) => values[groupStart + i]).join("→")}，第一个弹出的是谁？`,
          options: [`值 ${values[groupStart + k - 1]}（本组最后一个）`, `值 ${values[groupStart]}（本组第一个）`, "不确定，取决于 k"],
          answerIndex: 0,
          explanation: "栈是后进先出，本组最后一个压入的节点最先弹出，正好把组内顺序倒过来。"
        };
      }
      push(frame);
    }

    push({
      title: `第 ${groupNo} 组拼接完成`,
      description: `第 ${groupNo} 组 ${k} 个节点全部弹出，结果链长度 ${result.length}；组间顺序保持不变，只是每组内部倒序。`,
      codeLines: { py: [19, 20], js: [18, 19] },
      variables: [
        { name: "结果长度", value: String(result.length), changed: true },
        { name: "已完成组", value: String(groupNo), changed: true }
      ],
      visual: visual({ stack: [], result: result.slice(), curr: groupStart + k - 1, k, groupNo, doneUntil: groupStart + k - 1 }),
      invariant: "不变量：每组内部倒序，组与组之间仍按原顺序。"
    });
    groupStart += k;
  }

  if (groupStart < n) {
    push({
      title: "尾部不足 K：原样保留",
      description: `从下标 ${groupStart} 开始只剩 ${n - groupStart} 个节点，不足 k=${k} 个；不压栈，直接按原顺序留在结果链尾部。`,
      codeLines: { py: [13, 14], js: [13] },
      variables: [
        { name: "尾部节点数", value: String(n - groupStart), changed: true }
      ],
      visual: visual({ stack: [], result: result.slice(), curr: groupStart, k, groupNo: groupNo + 1, doneUntil: groupStart - 1 }),
      invariant: "不变量：不足 K 的尾部不参与翻转。"
    });
  }

  push({
    title: "汇总：结果链",
    description: `最终顺序 [${result.map((idx) => values[idx]).join("→")}]，共 ${result.length} 个节点；栈额外占用 O(k) 空间，每组只压 k 个节点。`,
    codeLines: { py: [21], js: [22] },
    variables: [
      { name: "结果", value: result.map((idx) => values[idx]).join("→"), changed: true },
      { name: "额外空间", value: `O(${k})`, changed: false }
    ],
    visual: visual({ stack: [], result: result.slice(), curr: n - 1, k, groupNo, doneUntil: n - 1 }),
    invariant: "终止：所有完整组都已倒序拼接，尾部保持原序。"
  });

  return steps;
}

/** 变式场景：只看分组边界，理解 K 如何切分链表。 */
function variantGenerateSteps(data) {
  const values = data.nums.slice();
  const k = data.k;
  const n = values.length;
  const groups = splitGroups(n, k);
  const steps = [];
  let quizUsed = false;
  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  push({
    title: "初始化：下标轴",
    description: `链表共 ${n} 个节点，k=${k}；把下标 0~${n - 1} 排成一条轴，每 K 个连续下标切成一组。`,
    codeLines: { py: [2, 3, 4], js: [2, 3, 4] },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "k", value: String(k), changed: true }
    ],
    visual: buildGroupTimeline(values, groups, 0),
    invariant: "不变量：组与组首尾相接、互不重叠。"
  });

  push({
    title: `共切成 ${groups.length} 组`,
    description: `按每 ${k} 个一组切分：完整组 ${groups.filter((g) => g.count === k).length} 个，不足 K 的组 ${groups.filter((g) => g.count !== k).length} 个。`,
    codeLines: { py: [10], js: [11] },
    variables: [
      { name: "组数", value: String(groups.length), changed: true },
      { name: "完整组", value: String(groups.filter((g) => g.count === k).length), changed: true }
    ],
    visual: buildGroupTimeline(values, groups, Math.min(k - 1, n - 1)),
    invariant: "不变量：每组长度不超过 k。"
  });

  for (let index = 0; index < n; index += 1) {
    const groupIndex = groups.findIndex((g) => index >= g.start && index < g.start + g.count);
    const group = groups[groupIndex];
    push({
      title: `扫描下标 ${index}`,
      description: `下标 ${index}（值 ${values[index]}）属于第 ${groupIndex + 1} 组，该组范围是 [${group.start}, ${group.start + group.count - 1}]，长度 ${group.count}。`,
      codeLines: { py: [7, 8, 9], js: [7, 8, 9] },
      variables: [
        { name: "index", value: String(index), changed: true },
        { name: "组号", value: String(groupIndex + 1), changed: true },
        { name: "组长度", value: String(group.count), changed: true }
      ],
      visual: buildGroupTimeline(values, groups, index),
      invariant: "不变量：扫描线扫过的下标恰好是已分组的节点。"
    });
  }

  for (let g = 0; g < groups.length; g += 1) {
    const group = groups[g];
    push({
      title: `第 ${g + 1} 组起止：[${group.start}, ${group.start + group.count - 1}]`,
      description: `第 ${g + 1} 组从下标 ${group.start} 到 ${group.start + group.count - 1}，共 ${group.count} 个节点，${group.count === k ? `满足 K=${k}，会翻转` : `不足 K=${k}，保持原样`}。`,
      codeLines: { py: [5, 6, 7], js: [5, 6, 7] },
      variables: [
        { name: "组号", value: String(g + 1), changed: true },
        { name: "起点", value: String(group.start), changed: true },
        { name: "终点", value: String(group.start + group.count - 1), changed: true }
      ],
      visual: buildGroupTimeline(values, groups, group.start + group.count - 1),
      invariant: "不变量：每组终点 = 起点 + 长度 - 1。"
    });
    push({
      title: `第 ${g + 1} 组判定：${group.count === k ? "翻转" : "保留"}`,
      description: `比较组长度 ${group.count} 与 k=${k}：${group.count === k ? "相等，这一组会被翻转" : `少了 ${k - group.count} 个，这一组不翻转`}。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "组长度", value: String(group.count), changed: false },
        { name: "k", value: String(k), changed: false },
        { name: "判定", value: group.count === k ? "翻转" : "保留", changed: true }
      ],
      visual: buildGroupTimeline(values, groups, group.start),
      invariant: "不变量：只有长度恰好为 k 的组才翻转。"
    });
    push({
      title: `第 ${g + 1} 组倒序示意`,
      description: `若这一组翻转，组内 ${group.count} 个节点的顺序会整体倒过来：${values
        .slice(group.start, group.start + group.count)
        .reverse()
        .join("→")}；组与组之间的相对位置不变。`,
      codeLines: { py: [8, 9], js: [8, 9] },
      variables: [
        { name: "组号", value: String(g + 1), changed: false },
        { name: "倒序后", value: values.slice(group.start, group.start + group.count).reverse().join("→"), changed: true }
      ],
      visual: buildGroupTimeline(values, groups, group.start + group.count - 1),
      invariant: "不变量：组内倒序不改变节点总数。"
    });
  }

  if (n % k !== 0) {
    const tail = groups[groups.length - 1];
    const frame = {
      title: `尾部 [${tail.start}, ${tail.start + tail.count - 1}] 保留`,
      description: `最后 ${tail.count} 个节点不足 K=${k}，位于下标 ${tail.start}~${tail.start + tail.count - 1}；按题意不翻转，直接接在已翻转部分后面。`,
      codeLines: { py: [10], js: [11] },
      variables: [
        { name: "尾部起点", value: String(tail.start), changed: true },
        { name: "尾部长度", value: String(tail.count), changed: true }
      ],
      visual: buildGroupTimeline(values, groups, tail.start),
      invariant: "不变量：尾部顺序保持不变。"
    };
    if (!quizUsed) {
      quizUsed = true;
      frame.quizPrompt = {
        question: `尾部只有 ${tail.count} 个节点（k=${k}），应该怎么处理？`,
        options: ["保持原顺序，不翻转", "也翻转，少几个没关系", "补虚拟节点凑够 K 个再翻转"],
        answerIndex: 0,
        explanation: "题目要求不足 K 个节点保持原顺序，补虚拟节点或强行翻转都会改变结果。"
      };
    }
    push(frame);
  }

  push({
    title: "汇总：翻转范围",
    description: `最终会翻转 ${groups.filter((g) => g.count === k).length} 组，共 ${groups.filter((g) => g.count === k).length * k} 个节点；其余 ${n - groups.filter((g) => g.count === k).length * k} 个节点保持原样。`,
    codeLines: { py: [11], js: [13] },
    variables: [
      { name: "翻转节点数", value: String(groups.filter((g) => g.count === k).length * k), changed: true },
      { name: "保留节点数", value: String(n - groups.filter((g) => g.count === k).length * k), changed: true }
    ],
    visual: buildGroupTimeline(values, groups, n - 1),
    invariant: "终止：所有下标都被分到且仅分到一个组。"
  });

  return steps;
}

const TRACE_CODE_PY = `def reverse_k_group(head, k):
    dummy = ListNode(0)
    dummy.next = head
    group_prev = dummy
    while True:
        kth = group_prev
        for _ in range(k):
            kth = kth.next
            if kth is None:
                return dummy.next
        group_next = kth.next
        prev, curr = None, group_prev.next
        for _ in range(k):
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt
        tail = group_prev.next
        group_prev.next = prev
        tail.next = group_next
        group_prev = tail`;

const TRACE_CODE_JS = `function reverseKGroup(head, k) {
  const dummy = new ListNode(0);
  dummy.next = head;
  let groupPrev = dummy;
  while (true) {
    let kth = groupPrev;
    for (let i = 0; i < k; i++) {
      kth = kth.next;
      if (!kth) return dummy.next;
    }
    const groupNext = kth.next;
    let prev = null;
    let curr = groupPrev.next;
    for (let i = 0; i < k; i++) {
      const nxt = curr.next;
      curr.next = prev;
      prev = curr;
      curr = nxt;
    }
    const tail = groupPrev.next;
    groupPrev.next = prev;
    tail.next = groupNext;
    groupPrev = tail;
  }
}`;

const CONTRAST_CODE_PY = `def reverse_k_group_stack(head, k):
    dummy = ListNode(0)
    dummy.next = head
    group_prev = dummy
    while group_prev.next:
        stack = []
        node = group_prev.next
        for _ in range(k):
            if node is None:
                break
            stack.append(node)
            node = node.next
        if len(stack) < k:
            break
        group_next = node
        tail = stack[0]
        while stack:
            group_prev.next = stack.pop()
            group_prev = group_prev.next
        group_prev.next = group_next
    return dummy.next`;

const CONTRAST_CODE_JS = `function reverseKGroupStack(head, k) {
  const dummy = new ListNode(0);
  dummy.next = head;
  let groupPrev = dummy;
  while (groupPrev.next) {
    const stack = [];
    let node = groupPrev.next;
    for (let i = 0; i < k; i++) {
      if (!node) break;
      stack.push(node);
      node = node.next;
    }
    if (stack.length < k) break;
    const groupNext = node;
    const tail = stack[0];
    while (stack.length > 0) {
      groupPrev.next = stack.pop();
      groupPrev = groupPrev.next;
    }
    groupPrev.next = groupNext;
  }
  return dummy.next;
}`;

const VARIANT_CODE_PY = `def split_groups(head, k):
    groups = []
    node = head
    while node:
        start = node
        count = 0
        while node and count < k:
            node = node.next
            count += 1
        groups.append((start, count))
    return groups`;

const VARIANT_CODE_JS = `function splitGroups(head, k) {
  const groups = [];
  let node = head;
  while (node) {
    const start = node;
    let count = 0;
    while (node && count < k) {
      node = node.next;
      count++;
    }
    groups.push({ start, count });
  }
  return groups;
}`;

const PROBLEM_DATA = {
  id: "lc0025",
  number: 25,
  order: 31,
  title: "K 个一组翻转链表",
  difficulty: "困难",
  categoryId: "linked-list",
  estimatedTime: "50~80 分钟",
  signals: ["按 K 分组", "组内反转", "组间拼接", "不足 K 保留"],
  tags: ["链表", "递归", "反转"],
  relatedTopicIds: ["03-linked-list", "04-stack-queue"],
  primaryVisualizer: "linked-list",
  secondaryVisualizers: ["stack-queue", "interval-timeline"],
  sceneCount: 3,
  hrefRoot: "hot100/problem.html?id=lc0025",
  hrefHot: "problem.html?id=lc0025",
  dataFile: "hot100/data/lc0025.js",
  oneLiner: "用 dummy 定位每组第 K 个节点，组内反转后接回前后两段，不足 K 的尾部原样保留。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一个单链表的头节点 head 和一个正整数 k，请把链表每 k 个节点为一组进行翻转，并返回翻转后的头节点。如果最后剩下的节点不足 k 个，就保持它们的原有顺序。</p><p>例如 1→2→3→4→5、k=2：第 1 组 1,2 翻成 2→1，第 2 组 3,4 翻成 4→3，剩下的 5 不足 2 个保持不动，结果是 2→1→4→3→5。</p><p>难点在于：每组翻转后，组头变成组尾、组尾变成组头，必须同时维护“上一组的尾巴”和“下一组的头”，否则链表会在组与组之间断开。</p>",
    examples: [
      {
        input: "head = [1,2,3,4,5], k = 2",
        output: "[2,1,4,3,5]",
        explanation:
          "第 1 组 1,2 翻转为 2,1；第 2 组 3,4 翻转为 4,3；最后一个 5 不足 2 个，保持原样；拼接后是 2→1→4→3→5。"
      },
      {
        input: "head = [1,2,3,4,5], k = 3",
        output: "[3,2,1,4,5]",
        explanation:
          "第 1 组 1,2,3 翻转为 3,2,1；剩下 4,5 不足 3 个，保持 4→5；最终 3→2→1→4→5。"
      },
      {
        input: "head = [1,2,3], k = 3",
        output: "[3,2,1]",
        explanation: "恰好一组 3 个节点，整组翻转；没有剩余尾部。"
      }
    ],
    constraints: [
      "链表节点数在 [1, 5000] 之间：节点可能很多，递归深度等于组数，Python 默认递归上限可能不够，所以迭代法更稳。",
      "0 <= Node.val <= 1000：节点值只用于展示，翻转只改指针，不比较值。",
      "1 <= k <= 节点数：k 至少为 1，k=1 时每组只有 1 个节点，链表不变，这是最简单的边界。",
      "必须原地翻转：不能新建节点复制值，额外空间应为 O(1)（栈写法除外）。",
      "不足 K 的尾部保持原序：不能顺手把它也翻转，这是本题最常见的判错点。"
    ],
    terms: [
      "dummy：虚拟头节点，让第一组也有前驱，避免特判。",
      "groupPrev：上一组的最后一个节点（初始为 dummy）。",
      "kth：从 groupPrev 往后数第 k 个节点，用来判断本组是否完整。",
      "groupNext：本组之后的第一个节点，翻转前先保存。",
      "组内反转：把 next 指针改为指向前一个节点。"
    ]
  },

  hints: [
    "识别题型：题目已经明确“每 K 个一组、组内翻转、不足 K 保留”，结构是单链表且只能改指针；看到“分组 + 原地翻转”，第一反应是 dummy + 逐组三指针反转。",
    "找不变量：groupPrev 之前的节点都已翻转并拼接完成；groupPrev.next 是当前组的第一个节点；每组开始前先向后走 k 步找到 kth，若中途为空说明本组不完整。",
    "选数据结构：不需要额外容器，只要 dummy、groupPrev、kth、groupNext、prev、curr、next 几个引用；重点是先保存 groupNext，再翻转，最后把 tail 接回 groupNext。"
  ],

  analogyHtml:
    "<p>生活类比：一列编号车厢按顺序挂着，规定“每 K 节编成一组、组内倒序”，但最后一组不够 K 节就保持原样。你手里拿着一节“已编好的尾车”（groupPrev）。每次先向前数 K 节，确认够数并记住第 K 节后面挂的是谁（groupNext）；然后把这一组一节节摘下来、反着挂（组内反转）；最后把已编好的尾车挂到新的组头，把新的组尾挂回 groupNext。整个过程只改挂钩方向，不移动车厢本身。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：先存数组，再重建链表</div><div class=\"compare-body\"><ul><li>把节点值全部读进数组，按每 K 个一组倒序写回，或者新建一批节点。</li><li>时间 O(n)，但额外空间 O(n)，而且新建节点会丢掉原节点身份。</li></ul><div class=\"compare-highlight\">冗余来源：为了绕开指针操作，把链表拍平；题目要求原地修改指针，这种做法不符合要求。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 最优：dummy + 逐组三指针反转</div><div class=\"compare-body\"><ul><li>每组先数 k 步找到 kth，保存 groupNext，再用 prev/curr 反转 k 个节点。</li><li>时间 O(n)，每个节点只被走两次（数步 + 反转）；额外空间 O(1)。</li></ul><div class=\"compare-highlight\">优化依据：dummy 消除头结点特判，groupPrev/tail 让组间拼接只改两条边。</div></div></div>",

  insightHtml:
    "<p>状态定义：groupPrev 是已处理部分的最后一个节点；当前组区间是 [groupPrev.next, kth]；groupNext = kth.next 是未处理部分的头。</p><p>转移：先在组内做标准反转 prev/curr/next；反转结束后，原来的组头变成组尾（tail），原来的组尾变成新组头（prev）。执行 groupPrev.next = prev 与 tail.next = groupNext，就把这一组重新接回链表。</p><p>为什么正确：组内反转只改变组内 k 个节点的 next，且每个节点的 next 都从“后一个”改成“前一个”；两条边界边（组前、组后）在最后统一修复，因此整体仍是一条合法链表。</p><p>终止：向后数 k 步时遇到 null，说明剩余节点不足 K，直接返回 dummy.next。</p>",

  proofHtml:
    "<p>初始化：groupPrev = dummy，dummy.next 指向原头节点；此时已处理部分为空，不变量成立。</p><p>保持：假设进入循环时，groupPrev 之前的部分已经按组翻转并正确拼接。先数 k 步：若中途为空，剩余不足 K，直接返回。否则保存 groupNext，对组内 k 个节点做反转，反转后组头 tail 变成组尾、组尾 prev 变成组头。令 groupPrev.next = prev、tail.next = groupNext，则已处理部分向前推进了一整组，且仍与后面相连。</p><p>终止：groupPrev 不断前进，直到剩余不足 K 个节点；此时整条链表由若干已翻转组和原序尾部组成，返回 dummy.next 即为正确结果。</p>",

  walkthroughHtml:
    "<ol><li>链表 1→2→3→4→5，k=2；groupPrev=dummy。</li><li>数 2 步：kth 指向节点 2（值 2），groupNext=节点 3。</li><li>反转第 1 组：prev=null，curr=1 → 1.next=null；prev=1，curr=2；2.next=1；prev=2，curr=3。</li><li>拼接：dummy.next=2，tail=节点 1，1.next=3；链表变成 2→1→3→4→5，groupPrev=1。</li><li>数 2 步：kth 指向节点 4，第 2 组是 3,4，groupNext=节点 5。</li><li>反转第 2 组：3.next=null，4.next=3；拼接：1.next=4，3.next=5；链表变成 2→1→4→3→5，groupPrev=3。</li><li>再数 2 步：从节点 3 出发走到节点 5 后下一步为 null，本组不足 2 个，返回 dummy.next。</li><li>最终结果：2→1→4→3→5。</li></ol>",

  complexity: {
    time: "O(n)",
    space: "O(1)",
    best: "O(n)",
    worst: "O(n)",
    amortized: "O(n)",
    reason:
      "定位每组第 K 个节点时，指针最多走过全部节点一次；组内反转又让每个节点恰好被处理一次，所以总时间是 O(n)。额外空间只有 dummy、groupPrev、kth、groupNext、prev、curr、nxt 等常数个引用，为 O(1)；对照的栈写法会额外占用 O(k) 空间。",
    prerequisites: ["单链表只有 next 指针", "允许原地修改指针", "能保存多个临时引用"],
    signals: ["K 个一组", "不足 K 保留", "dummy", "组间拼接"]
  },

  figures: [
    {
      id: "fig-group-reverse",
      title: "K 个一组：定位、组内反转、组间拼接",
      instruction:
        "点击分组边界、kth、groupPrev/groupNext 与拼接热点；切换“分组快照 / 四步重连”视角，再拖动滑杆对比整条链表的翻转前后。",
      caption: "先定位第 K 个节点并保存 groupNext，再翻转组内指针，最后修两条边界边。",
      svgModes: [
        {
          id: "mode-snapshot",
          label: "分组快照：处理第 1 组（k=2）",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="K 个一组分组快照">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">链表 1→2→3→4→5，k=2，正在处理第 1 组</text>
  <g data-hotspot="hs-dummy" tabindex="0">
    <rect x="50" y="92" width="80" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-dasharray="5 4"/>
    <text x="90" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">dummy</text>
    <text x="90" y="150" text-anchor="middle" font-size="11" fill="var(--text-secondary)">虚拟头，避免特判</text>
  </g>
  <g data-hotspot="hs-group" tabindex="0">
    <rect x="170" y="92" width="150" height="40" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="245" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 组：1→2</text>
    <text x="245" y="150" text-anchor="middle" font-size="11" fill="var(--text-secondary)">待翻转的 2 个节点</text>
  </g>
  <g data-hotspot="hs-kth" tabindex="0">
    <rect x="360" y="92" width="90" height="40" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="405" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">kth=2</text>
    <text x="405" y="150" text-anchor="middle" font-size="11" fill="var(--text-secondary)">数满 K 步</text>
  </g>
  <g data-hotspot="hs-next" tabindex="0">
    <rect x="490" y="92" width="110" height="40" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="545" y="117" text-anchor="middle" font-size="13" fill="var(--text-primary)">groupNext=3</text>
    <text x="545" y="150" text-anchor="middle" font-size="11" fill="var(--text-secondary)">先保存再翻转</text>
  </g>
  <g data-hotspot="hs-tail" tabindex="0">
    <rect x="170" y="220" width="430" height="40" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="385" y="245" text-anchor="middle" font-size="12" fill="var(--text-primary)">未处理：3→4→5→null（之后按 4,3 与 5 继续分组）</text>
  </g>
  <g data-hotspot="hs-count" tabindex="0">
    <rect x="170" y="278" width="430" height="34" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="385" y="300" text-anchor="middle" font-size="12" fill="var(--text-primary)">n=5，k=2：完整 2 组 + 尾部 1 个节点</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-dummy",
              title: "dummy：统一第一组",
              detail:
                "dummy 的值并不参与比较，它的 next 指向真正的头节点 1；有了 dummy，第一组的前驱就是 dummy，groupPrev 不必为 null 单独写特判，所有组的拼接逻辑因此完全一致。"
            },
            {
              id: "hs-group",
              title: "第 1 组：1→2",
              detail:
                "当前组从下标 0 开始，包含节点 1 和节点 2；组内翻转后顺序变成 2→1，原来的组头 1 会变成组尾，原来的组尾 2 会变成新的组头，这正是组内倒序的含义。"
            },
            {
              id: "hs-kth",
              title: "kth：数满 K 步",
              detail:
                "kth 从 groupPrev 出发走 2 步到达节点 2；如果中途遇到 null，说明剩下的节点不足 K 个，应当直接返回 dummy.next，而不是继续翻转。这一步只负责找位置，不改变任何指针。"
            },
            {
              id: "hs-next",
              title: "groupNext=3",
              detail:
                "groupNext 是节点 2 的 next，也就是节点 3；翻转会改写组内所有 next 指针，必须先把 3 存起来，否则剩下的链表就再也找不回来了。"
            },
            {
              id: "hs-tail",
              title: "未处理部分",
              detail:
                "未处理部分从节点 3 开始，共 3 个节点；第 2 组会取 3、4 翻转，最后的 5 不足 2 个保持原样，最终结果应为 2→1→4→3→5。尾部长度正好等于 n mod k。"
            },
            {
              id: "hs-count",
              title: "分组计数",
              detail:
                "n=5、k=2 时可以完整翻转 2 组，尾部剩 1 个节点；若换成 k=3，则只剩 1 组，尾部 2 个节点都会保留，这就是分组公式的作用。"
            }
          ],
          beforeAfter: [
            {
              beforeLabel: "翻转前",
              afterLabel: "翻转后",
              sliderLabel: "拖动滑杆对比 1→2→3→4→5 与 2→1→4→3→5",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"翻转前\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">1 → 2 → 3 → 4 → 5</text><text x=\"380\" y=\"204\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">k=2：每两个一组</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"翻转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"18\" fill=\"var(--text-primary)\">2 → 1 → 4 → 3 → 5</text><text x=\"380\" y=\"204\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">每组内部倒序，尾部 5 保留</text></svg>"
            }
          ]
        },
        {
          id: "mode-relink",
          label: "四步重连：翻转一组的关键顺序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="一组翻转的四步">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">每一组的处理顺序（以 1→2 为例）</text>
  <g data-hotspot="hs-step1" tabindex="0">
    <rect x="70" y="72" width="620" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="380" y="99" text-anchor="middle" font-size="13" fill="var(--text-primary)">① 数 K 步找 kth，保存 groupNext = kth.next</text>
  </g>
  <g data-hotspot="hs-step2" tabindex="0">
    <rect x="70" y="128" width="620" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="380" y="155" text-anchor="middle" font-size="13" fill="var(--text-primary)">② prev=null，curr=组头，逐个反转 next</text>
  </g>
  <g data-hotspot="hs-step3" tabindex="0">
    <rect x="70" y="184" width="620" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="380" y="211" text-anchor="middle" font-size="13" fill="var(--text-primary)">③ groupPrev.next = prev（接新组头）</text>
  </g>
  <g data-hotspot="hs-step4" tabindex="0">
    <rect x="70" y="240" width="620" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="380" y="267" text-anchor="middle" font-size="13" fill="var(--text-primary)">④ tail.next = groupNext（接回剩余部分）</text>
  </g>
  <g data-hotspot="hs-order" tabindex="0">
    <text x="380" y="316" text-anchor="middle" font-size="12" fill="var(--text-secondary)">③④ 必须在组内反转完成后做，否则会读到已经被改写的 next</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-step1",
              title: "① 定位并保存 groupNext",
              detail:
                "从 groupPrev 走 K 步到 kth；若中途为 null 就直接结束。保存 groupNext=kth.next，它是翻转后组尾要接回去的位置，也是未处理部分的唯一入口。"
            },
            {
              id: "hs-step2",
              title: "② 组内反转",
              detail:
                "prev 从 null 开始，curr 从组头开始，每次先存 nxt=curr.next，再 curr.next=prev，最后 prev=curr、curr=nxt，共执行 K 次，组内指针就全部反向。顺序是保存、改写、前进，不能颠倒。"
            },
            {
              id: "hs-step3",
              title: "③ 组前接新头",
              detail:
                "反转后 prev 是新的组头（原组尾）。让 groupPrev.next=prev，把这一组接回已处理部分；第一组时 groupPrev 就是 dummy，所以代码不需要分支。这一步只改一条边。"
            },
            {
              id: "hs-step4",
              title: "④ 组尾接剩余",
              detail:
                "原来的组头 tail 现在是组尾，它的 next 仍指向组内第二个节点，必须改成 groupNext，否则链表会在组内打结，后半段也会丢失。"
            },
            {
              id: "hs-order",
              title: "顺序为什么不能换",
              detail:
                "如果先改 groupPrev.next 或 tail.next，组内还没反转完的 next 关系就被破坏，curr 会走回已处理节点，造成死循环或丢链，所以顺序不能换。"
            }
          ]
        }
      ],
      beforeAfter: {
        beforeLabel: "链表原序",
        afterLabel: "K 组翻转后",
        sliderLabel: "拖动滑杆查看 k=2 的最终结果",
        beforeMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"原序\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[1,2,3,4,5]</text></svg>",
        afterMarkup:
          "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"翻转后\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"170\" text-anchor=\"middle\" font-size=\"17\" fill=\"var(--text-primary)\">[2,1,4,3,5]</text></svg>"
      },
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
      legend: [
        { name: "group", label: "当前组" },
        { name: "done", label: "已完成" }
      ]
    },
    {
      id: "fig-k-boundary",
      title: "K 改变分组：完整组与不足 K 的尾部",
      instruction:
        "点击 k=2、k=3、尾部和分组计数热点；切换两个 K 值视角，开关图例查看哪些组会被翻转。",
      caption: "同一个链表换一个 K，分组数量与尾部长度都会变化，只有长度恰好为 K 的组才翻转。",
      svgModes: [
        {
          id: "mode-k2",
          label: "k=2：2 个完整组 + 1 个尾部",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="k=2 分组">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">n=5，k=2：翻转 2 组 + 尾部 1 个</text>
  <g data-hotspot="hs-g1" tabindex="0">
    <rect x="60" y="92" width="180" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="150" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 组：1,2 → 翻转</text>
  </g>
  <g data-hotspot="hs-g2" tabindex="0">
    <rect x="260" y="92" width="180" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="350" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 2 组：3,4 → 翻转</text>
  </g>
  <g data-hotspot="hs-tail2" tabindex="0">
    <rect x="460" y="92" width="180" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="550" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">尾部：5 → 保留</text>
  </g>
  <g data-hotspot="hs-count2" tabindex="0">
    <rect x="60" y="196" width="580" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="350" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">完整组 = floor(5/2) = 2，尾部 = 5 mod 2 = 1</text>
  </g>
  <g data-hotspot="hs-result2" tabindex="0">
    <rect x="60" y="266" width="580" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="350" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果：2→1→4→3→5</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-g1",
              title: "第 1 组：1,2",
              detail:
                "第 1 组包含节点 1、2，长度 2 恰好等于 k=2，会被翻转成 2→1；组头 1 变成组尾，组尾 2 变成组头，随后组尾 1 要指向第 2 组的新头 4。"
            },
            {
              id: "hs-g2",
              title: "第 2 组：3,4",
              detail:
                "第 2 组包含节点 3、4，长度同样为 2，翻转成 4→3；它与第 1 组之间的边是 1→4，由第 1 组的组尾指向第 2 组的新组头。组间边必须由上一组组尾指向下一组新头。"
            },
            {
              id: "hs-tail2",
              title: "尾部：5",
              detail:
                "尾部只剩节点 5，长度 1 小于 k=2；按题意保持原顺序，它最后接在节点 3 后面，所以完整结果是 2→1→4→3→5。尾部不参与压栈，也不进入反转循环。"
            },
            {
              id: "hs-count2",
              title: "分组公式",
              detail:
                "完整组数等于 floor(n/k)=floor(5/2)=2，尾部长度等于 n mod k=1；这两个数字直接决定要翻转多少组、尾部从哪里开始保留。记忆口诀：整除的组翻转，余数留尾部。"
            },
            {
              id: "hs-result2",
              title: "最终顺序",
              detail:
                "每组内部倒序、组间顺序不变、尾部原样保留，所以最终是 2→1→4→3→5，共 5 个节点，一个都没有丢。你可以沿着指针逐个对照验证。"
            }
          ]
        },
        {
          id: "mode-k3",
          label: "k=3：1 个完整组 + 2 个尾部",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="k=3 分组">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="48" text-anchor="middle" font-size="14" fill="var(--text-primary)">n=5，k=3：翻转 1 组 + 尾部 2 个</text>
  <g data-hotspot="hs-g1b" tabindex="0">
    <rect x="60" y="92" width="230" height="44" rx="8" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)"/>
    <text x="175" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">第 1 组：1,2,3 → 翻转</text>
  </g>
  <g data-hotspot="hs-tail3" tabindex="0">
    <rect x="310" y="92" width="230" height="44" rx="8" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)"/>
    <text x="425" y="120" text-anchor="middle" font-size="13" fill="var(--text-primary)">尾部：4,5 → 保留</text>
  </g>
  <g data-hotspot="hs-count3" tabindex="0">
    <rect x="60" y="196" width="580" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/>
    <text x="350" y="224" text-anchor="middle" font-size="13" fill="var(--text-primary)">完整组 = floor(5/3) = 1，尾部 = 5 mod 3 = 2</text>
  </g>
  <g data-hotspot="hs-result3" tabindex="0">
    <rect x="60" y="266" width="580" height="44" rx="8" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)"/>
    <text x="350" y="294" text-anchor="middle" font-size="13" fill="var(--text-primary)">结果：3→2→1→4→5</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "hs-g1b",
              title: "第 1 组：1,2,3",
              detail:
                "第 1 组包含节点 1、2、3，长度 3 恰好等于 k=3，整组翻转成 3→2→1；原来的组尾 1 之后要接上尾部节点 4。组内反转共执行 3 次断链重连。"
            },
            {
              id: "hs-tail3",
              title: "尾部：4,5",
              detail:
                "尾部剩节点 4、5，长度 2 小于 k=3，保持 4→5 的原顺序；它们不会再进入翻转流程，也不会被压栈或入队。它们保持原有先后关系。"
            },
            {
              id: "hs-count3",
              title: "分组公式",
              detail:
                "floor(5/3)=1 个完整组，5 mod 3=2 个尾部节点；与 k=2 相比完整组更少、尾部更长，但分组公式完全一致。所以 K 的选择只影响分组，不影响公式。"
            },
            {
              id: "hs-result3",
              title: "最终顺序",
              detail:
                "最终结果是 3→2→1→4→5；如果错误地把尾部也翻转，会得到 3→2→1→5→4，与题目要求不符，这是最常见的不易察觉的错误。做题时务必先判断尾部长度。"
            }
          ]
        }
      ],
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      legend: [
        { name: "flip", label: "会翻转的组" },
        { name: "keep", label: "保留的尾部" }
      ]
    }
  ],

  scenes: [
    {
      id: "scene-trace-group",
      title: "主解法：dummy + 逐组三指针反转",
      kind: "trace",
      visualizerType: "linked-list",
      summary:
        "本场景逐帧演示迭代主解法：groupPrev 先定位第 K 个节点并保存 groupNext，再用 prev/curr/next 反转组内指针，最后修两条边界边。每一帧同步显示节点状态、三个指针与 Python / JS 代码行，帮助看清“先保存、再反转、后拼接”的顺序。",
      presets: [
        { label: "常规：1,2,3,4,5 | k=2", value: "1,2,3,4,5|2", explanation: "两组完整翻转，尾部 5 保留。" },
        { label: "边界：1,2,3 | k=3", value: "1,2,3|3", explanation: "恰好一组，没有尾部。" },
        { label: "反直觉：1,2,3,4,5 | k=3", value: "1,2,3,4,5|3", explanation: "只翻转一组，尾部 4,5 保持原序。" }
      ],
      inputHint: {
        hint: "输入“节点值|k”，节点值用逗号分隔，例如：1,2,3,4,5|2",
        placeholder: "例如: 1,2,3,4,5|2",
        example: "1,2,3,4,5|2",
        limits: `1~${MAX_NODES} 个整数节点值，k 为 1~${MAX_K} 的整数；空串、缺 k、非整数与超长输入都会返回温和错误。`
      },
      parseInput,
      code: { py: TRACE_CODE_PY, js: TRACE_CODE_JS },
      lineNotes: {
        py: {
          "2": "dummy 虚拟头节点。",
          "3": "dummy 指向真正的头。",
          "4": "groupPrev 从 dummy 开始。",
          "5": "无限循环，靠 return 结束。",
          "6": "kth 从 groupPrev 出发。",
          "7": "数 k 步。",
          "8": "kth 前进。",
          "9": "不足 K 个节点。",
          "10": "直接返回 dummy.next。",
          "11": "保存组外第一个节点。",
          "12": "prev 为空，curr 是组头。",
          "13": "组内反转 k 次。",
          "14": "先保存后继。",
          "15": "断链重连。",
          "16": "prev 前进。",
          "17": "curr 前进。",
          "18": "tail 是原来的组头。",
          "19": "组前接新组头。",
          "20": "组尾接回剩余部分。",
          "21": "groupPrev 前进到组尾。"
        },
        js: {
          "2": "dummy 虚拟头节点。",
          "3": "dummy.next 指向头。",
          "4": "groupPrev 初始为 dummy。",
          "5": "循环直到返回。",
          "6": "kth 从 groupPrev 出发。",
          "7": "数 k 步。",
          "8": "kth 前进。",
          "9": "不足 K 直接返回。",
          "10": "结束循环。",
          "11": "保存 groupNext。",
          "12": "prev 初始为空。",
          "13": "curr 是组头。",
          "14": "组内反转 k 次。",
          "15": "保存后继。",
          "16": "断链重连。",
          "17": "prev 前进。",
          "18": "curr 前进。",
          "19": "tail 是原组头。",
          "20": "组前接新头。",
          "21": "组尾接剩余。",
          "22": "修完第二条边。",
          "23": "groupPrev 前进。"
        }
      },
      generateSteps: traceGenerateSteps,
      invariantText:
        "不变量：groupPrev 之前的节点都已按 K 组翻转并正确拼接；groupPrev.next 是当前组头；不足 K 的尾部保持原序。",
      quizPromptCount: 1,
      ariaLabel: "K 个一组翻转链表主场景：链表节点、groupPrev/kth/prev/curr 指针与组内反向箭头同步变化。"
    },
    {
      id: "scene-contrast-stack",
      title: "对照：用栈把每组倒序再拼接",
      kind: "contrast",
      visualizerType: "stack-queue",
      summary:
        "本场景用栈演示另一种思路：每组 K 个节点依次压栈，再逐个弹出接到结果链尾部。栈的后进先出天然完成组内倒序，代码更直观，但额外空间是 O(k)。每一帧显示栈内容、结果链与扫描位置，用来对比主解法的 O(1) 空间优势。",
      presets: [
        { label: "常规：1,2,3,4,5 | k=2", value: "1,2,3,4,5|2", explanation: "两组入栈出栈，尾部 5 保留。" },
        { label: "边界：1,2 | k=2", value: "1,2|2", explanation: "恰好一组，栈深 2。" },
        { label: "反直觉：1,2,3,4,5 | k=3", value: "1,2,3,4,5|3", explanation: "一组完整翻转，尾部 2 个保留。" }
      ],
      inputHint: {
        hint: "输入“节点值|k”，例如：1,2,3,4,5|2",
        placeholder: "例如: 1,2,3,4,5|2",
        example: "1,2,3,4,5|2",
        limits: `1~${MAX_NODES} 个整数节点值，k 为 1~${MAX_K} 的整数；栈最多同时保存 k 个节点。`
      },
      parseInput,
      code: { py: CONTRAST_CODE_PY, js: CONTRAST_CODE_JS },
      lineNotes: {
        py: {
          "2": "dummy 结果链表头。",
          "3": "接上原链表。",
          "4": "groupPrev 是结果链尾。",
          "5": "还有未处理节点。",
          "6": "本组空栈。",
          "7": "从组头开始。",
          "8": "最多压 k 个。",
          "9": "节点为空。",
          "10": "提前结束。",
          "11": "节点压栈。",
          "12": "继续下一个。",
          "13": "不足 K 个。",
          "14": "尾部直接保留。",
          "15": "保存组外头。",
          "16": "原组头将成为组尾。",
          "17": "逐个弹出。",
          "18": "接到结果链。",
          "19": "尾指针前进。",
          "20": "组尾接回剩余。",
          "21": "返回结果头。"
        },
        js: {
          "2": "dummy 结果头。",
          "3": "接上原链表。",
          "4": "结果链尾。",
          "5": "还有节点。",
          "6": "本组栈。",
          "7": "组头。",
          "8": "压入 k 个。",
          "9": "为空就停。",
          "10": "节点压栈。",
          "11": "下一个。",
          "13": "不足 K 个就退出。",
          "14": "保存组外头。",
          "15": "原组头。",
          "16": "逐个弹出。",
          "17": "接到结果链。",
          "18": "尾指针前进。",
          "19": "循环结束。",
          "20": "组尾接回剩余。",
          "22": "返回结果头。"
        }
      },
      generateSteps: contrastGenerateSteps,
      invariantText:
        "不变量：结果链表里是已经按组倒序拼好的节点；栈里是当前组尚未重连的节点，最多 k 个。",
      quizPromptCount: 1,
      ariaLabel: "栈写法对照场景：输入数组、当前组栈与结果链容器联动，节点依次压入与弹出。"
    },
    {
      id: "scene-variant-boundary",
      title: "变式：只看分组边界，K 如何切分链表",
      kind: "variant",
      visualizerType: "interval-timeline",
      summary:
        "本场景把链表下标画成时间轴，每 K 个连续下标是一个区间。扫描线逐格移动，区间颜色区分“长度恰好为 K、会翻转”和“不足 K、保留”。它不关心指针细节，专门回答“哪些节点会被翻转、尾部从哪里开始”。",
      presets: [
        { label: "常规：1,2,3,4,5 | k=2", value: "1,2,3,4,5|2", explanation: "两组完整，尾部 1 个。" },
        { label: "边界：1,2 | k=2", value: "1,2|2", explanation: "一组完整，没有尾部。" },
        { label: "反直觉：1,2,3,4,5 | k=3", value: "1,2,3,4,5|3", explanation: "一组完整，尾部 2 个。" }
      ],
      inputHint: {
        hint: "输入“节点值|k”，例如：1,2,3,4,5|2",
        placeholder: "例如: 1,2,3,4,5|2",
        example: "1,2,3,4,5|3",
        limits: `1~${MAX_NODES} 个整数节点值，k 为 1~${MAX_K} 的整数；下标轴按节点个数自动缩放。`
      },
      parseInput,
      code: { py: VARIANT_CODE_PY, js: VARIANT_CODE_JS },
      lineNotes: {
        py: {
          "2": "存放分组结果。",
          "3": "从链表头开始。",
          "4": "还有节点就继续。",
          "5": "记录组起点。",
          "6": "组内计数清零。",
          "7": "最多数 k 个。",
          "8": "节点前进。",
          "9": "计数加一。",
          "10": "记录这一组。",
          "11": "返回全部分组。"
        },
        js: {
          "2": "分组数组。",
          "3": "从头开始。",
          "4": "还有节点。",
          "5": "组起点。",
          "6": "组内计数。",
          "7": "最多 k 个。",
          "8": "节点前进。",
          "9": "计数加一。",
          "11": "记录分组。",
          "13": "返回结果。"
        }
      },
      generateSteps: variantGenerateSteps,
      invariantText:
        "不变量：扫描线扫过的下标恰好属于已确定的组；每组长度不超过 K，且只有长度恰好为 K 的组会翻转。",
      quizPromptCount: 1,
      ariaLabel: "分组边界变式场景：链表下标轴上的区间条与扫描线联动，展示完整组和不足 K 的尾部。"
    }
  ],

  pitfalls: [
    {
      title: "忘记保存 groupNext，翻转后丢链",
      badHtml: "<p>错误做法：直接开始反转组内指针，没有先记下 kth.next。</p>",
      goodHtml: "<p>正确做法：先 groupNext = kth.next，再用 tail.next = groupNext 接回。</p>",
      badCode: "kth = group_prev\nfor _ in range(k):\n    kth = kth.next\nprev, curr = None, group_prev.next\n# 忘记 group_next = kth.next",
      goodCode: "kth = group_prev\nfor _ in range(k):\n    kth = kth.next\ngroup_next = kth.next\n# 再反转组内指针",
      why: "反转会把组内所有 next 改掉，kth.next 也被改写；不提前保存就再也找不到组外第一个节点。"
    },
    {
      title: "把不足 K 的尾部也翻转了",
      badHtml: "<p>错误做法：循环条件写成 while group_prev.next，数不满 K 也继续反转。</p>",
      goodHtml: "<p>正确做法：数 K 步过程中遇到 null 就立即 return dummy.next。</p>",
      badCode: "kth = group_prev\nfor _ in range(k):\n    if kth.next is None:\n        kth = kth.next\n    else:\n        kth = kth.next",
      goodCode: "kth = group_prev\nfor _ in range(k):\n    kth = kth.next\n    if kth is None:\n        return dummy.next",
      why: "题意要求不足 K 个节点保持原顺序；强行翻转会得到错误结果，例如 [1,2,3,4,5], k=3 应得 [3,2,1,4,5]，而不是 [3,2,1,5,4]。"
    },
    {
      title: "组间拼接只改一条边",
      badHtml: "<p>错误做法：只做 groupPrev.next = prev，忘了 tail.next = groupNext。</p>",
      goodHtml: "<p>正确做法：两条边界边都要修：组前接新头，组尾接剩余。</p>",
      badCode: "group_prev.next = prev\ngroup_prev = tail\n# tail.next 仍指向组内第二个节点",
      goodCode: "group_prev.next = prev\ntail.next = group_next\ngroup_prev = tail",
      why: "tail 是原组头，现在变成组尾；它的 next 还指着组内节点，不修就会形成小结或丢失后面的链表。"
    }
  ],

  interview: [
    {
      question: "为什么用 dummy 节点？不用行不行？",
      answer:
        "dummy 让第一组也有前驱，groupPrev 初始指向 dummy，循环里“组前接新头”的代码对所有组都一致。不用 dummy 就要单独处理头节点变化：第一组翻转后头指针会变成原第 K 个节点，需要额外分支，容易出错。",
      followUp: "dummy 节点的值会被访问到吗？"
    },
    {
      question: "如果要求从尾部开始每 K 个一组翻转，思路怎么变？",
      answer:
        "可以先把链表反转一次变成“从原尾开始”，按 K 组翻转后再整体反转一次；或者先求长度，从头部跳过 len mod K 个节点，再按 K 组处理。核心仍是分组 + 组内反转 + 组间拼接，只是起点不同。",
      followUp: "长度未知时如何只遍历一次？"
    },
    {
      question: "递归写法怎么写？空间复杂度是多少？",
      answer:
        "先数 K 个节点，若不足 K 返回 head；否则保存下一组头 nextGroup = kth.next，反转当前 K 个节点，再递归处理 nextGroup，最后把原组头（现在的组尾）接到递归结果上。递归深度是 n/K，额外空间 O(n/K)，k=1 时最深。",
      followUp: "k=1 时递归会有什么问题？"
    }
  ],

  quiz: [
    {
      question: "k=2、链表 1→2→3→4→5 的翻转结果是？",
      options: ["2→1→4→3→5", "5→4→3→2→1", "2→1→3→4→5"],
      answerIndex: 0,
      explanation: "每两个一组翻转：1,2→2,1；3,4→4,3；最后 5 不足 2 个保留。"
    },
    {
      question: "主解法中，groupNext 应该在什么时候保存？",
      options: ["组内反转开始之前", "组内反转完成之后", "不需要保存"],
      answerIndex: 0,
      explanation: "反转会改写 kth.next，必须先把组外第一个节点存起来。"
    },
    {
      question: "主解法（三指针迭代）的额外空间复杂度是？",
      options: ["O(1)", "O(k)", "O(n)"],
      answerIndex: 0,
      explanation: "只用了常数个指针；栈写法才是 O(k)。"
    },
    {
      question: "不足 K 的尾部应该怎么处理？",
      options: ["保持原顺序", "也翻转", "丢弃"],
      answerIndex: 0,
      explanation: "题目明确要求不足 K 个节点保持原顺序。"
    }
  ],

  relatedProblems: [
    { id: "lc0206", reason: "反转链表是组内反转的最小版本，先把单组反转练熟再来分组。" },
    { id: "lc0024", reason: "两两交换节点相当于 K=2 的特例，拼接思路完全一致。" },
    { id: "lc0146", reason: "LRU 缓存同样依赖双向链表的断链与重连，可对照指针操作。" }
  ],

  relatedTopicIds: ["03-linked-list", "04-stack-queue"]
};

export default PROBLEM_DATA;
