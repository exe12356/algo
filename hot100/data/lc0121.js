// LC121 - 买卖股票的最佳时机 (Best Time to Buy and Sell Stock)
// Generated according to HOT100_SPEC.md 5.2~5.5, 6.1~6.3, 7.5, 9

const MAX_STEPS = 500;

/* ------------------------------ 双语代码 ------------------------------ */

const tracePy = `def max_profit(prices):
    min_price = float("inf")
    best = 0
    for p in prices:
        if p < min_price:
            min_price = p
        elif p - min_price > best:
            best = p - min_price
    return best`;

const traceJs = `function maxProfit(prices) {
  let minPrice = Infinity;
  let best = 0;
  for (const p of prices) {
    if (p < minPrice) {
      minPrice = p;
    } else if (p - minPrice > best) {
      best = p - minPrice;
    }
  }
  return best;
}`;

const contrastPy = `def max_profit_brute(prices):
    best = 0
    n = len(prices)
    for i in range(n):
        for j in range(i + 1, n):
            profit = prices[j] - prices[i]
            if profit > best:
                best = profit
    return best`;

const contrastJs = `function maxProfitBrute(prices) {
  let best = 0;
  const n = prices.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const profit = prices[j] - prices[i];
      if (profit > best) best = profit;
    }
  }
  return best;
}`;

function lineOf(lines, marker) {
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx + 1;
}

const PY_T = tracePy.split("\n");
const JS_T = traceJs.split("\n");
const PY_C = contrastPy.split("\n");
const JS_C = contrastJs.split("\n");

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0121Input(raw) {
  const text = String(raw === null || raw === undefined ? "" : raw).trim();
  if (!text) {
    return { ok: false, error: "请输入每日股价，例如 7,1,5,3,6,4。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长，请控制在 200 个字符以内，例如 7,1,5,3,6,4。" };
  }
  let body = text;
  if (body.startsWith("[")) {
    try {
      const parsed = JSON.parse(body.replace(/'/g, '"'));
      if (!Array.isArray(parsed)) {
        return { ok: false, error: "JSON 格式需要是数字数组，例如 [7,1,5,3,6,4]。" };
      }
      body = parsed.join(",");
    } catch (e) {
      return { ok: false, error: "无法解析数组格式，请使用 7,1,5,3,6,4 或 [7,1,5,3,6,4]。" };
    }
  }
  const parts = body.split(/[\s,，]+/).filter((p) => p !== "");
  if (parts.length < 1) {
    return { ok: false, error: "至少需要 1 天的价格。" };
  }
  if (parts.length > 30) {
    return { ok: false, error: `价格数量为 ${parts.length} 天，超过演示上限 30 天。` };
  }
  const prices = [];
  for (let i = 0; i < parts.length; i += 1) {
    if (!/^\d+$/.test(parts[i])) {
      return { ok: false, error: `第 ${i + 1} 个价格 "${parts[i]}" 不是非负整数。` };
    }
    prices.push(Number(parts[i]));
  }
  return { ok: true, data: prices };
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function lineVisual(prices, day, minPrice, best, bestBuy, bestSell) {
  const points = prices.map((v, idx) => ({
    x: idx,
    label: `D${idx + 1}`,
    value: v,
    state: idx === day ? "active" : idx < day ? "done" : "idle",
  }));
  const shadedAreas =
    bestBuy >= 0 && bestSell > bestBuy
      ? [{ start: bestBuy, end: bestSell, label: `利润 ${best}`, state: "done" }]
      : [];
  const annotations =
    day >= 0
      ? [
          {
            x: day,
            y: prices[day],
            text: `D${day + 1}=${prices[day]} · min=${minPrice === Infinity ? "∞" : minPrice} · best=${best}`,
            state: "active",
          },
        ]
      : [];
  return {
    type: "line-chart",
    points,
    series: [{ name: "股价", values: prices, colorToken: "accent" }],
    shadedAreas,
    annotations,
    axis: { xLabel: "交易天数", yLabel: "股票价格" },
  };
}

function arrayVisual(prices, i, j, best) {
  return {
    type: "array",
    items: prices.map((v, idx) => ({
      value: v,
      state: idx === i || idx === j ? "active" : idx < i ? "done" : "idle",
      label: `D${idx + 1}`,
    })),
    pointers: [
      ...(i >= 0 ? [{ index: i, name: "买 i", color: "a" }] : []),
      ...(j >= 0 ? [{ index: j, name: "卖 j", color: "b" }] : []),
    ],
    windowRange: { start: i >= 0 ? i : 0, end: j >= 0 ? j : 0, label: `best=${best}` },
  };
}

/* ------------------------------ trace：一次遍历 ------------------------------ */

function traceSteps(prices) {
  const steps = [];
  let minPrice = Infinity;
  let minDay = -1;
  let best = 0;
  let bestBuy = -1;
  let bestSell = -1;
  let quizDone = false;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化：minPrice=∞，best=0",
    description: `共有 ${prices.length} 天价格 [${prices.join(",")}]；minPrice 记录历史最低价，初始为无穷大；best 记录最大利润，初始为 0，表示宁愿不交易也不亏钱。`,
    codeLines: {
      py: [lineOf(PY_T, "min_price = float"), lineOf(PY_T, "best = 0")],
      js: [lineOf(JS_T, "let minPrice"), lineOf(JS_T, "let best")],
    },
    variables: [
      { name: "minPrice", value: "∞", changed: true },
      { name: "best", value: "0", changed: true },
      { name: "day", value: "0", changed: true },
    ],
    visual: lineVisual(prices, -1, minPrice, best, bestBuy, bestSell),
  });

  for (let i = 0; i < prices.length; i += 1) {
    const p = prices[i];
    push({
      title: `第 ${i + 1} 天：读入价格 ${p}`,
      description: `第 ${i + 1} 天价格 p=${p}；把它与历史最低价 minPrice=${minPrice === Infinity ? "∞" : minPrice} 比较：${p < minPrice ? "今天更便宜，应更新买点" : "今天不低于最低价，可以尝试在今天卖出"}。`,
      codeLines: {
        py: [lineOf(PY_T, "for p in prices")],
        js: [lineOf(JS_T, "for (const p")],
      },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "p", value: String(p), changed: true },
        { name: "minPrice", value: minPrice === Infinity ? "∞" : String(minPrice), changed: false },
        { name: "best", value: String(best), changed: false },
      ],
      visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
      ...(i === 1 && !quizDone
        ? {
            quizDone: true,
            quizPrompt: {
              question: `第 2 天价格 ${p} 低于第 1 天的 ${prices[0]}，此刻最应该先做什么？`,
              options: ["更新历史最低价，暂不卖出", "立刻以 ${p} 卖出", "把 best 清零"],
              answerIndex: 0,
              explanation: "既然今天更便宜，说明更优的买点出现了；只有先更新 minPrice，之后卖出算出的利润才是正确的。",
            },
          }
        : {}),
    });

    if (p < minPrice) {
      const oldMin = minPrice;
      minPrice = p;
      minDay = i;
      push({
        title: `更新历史最低价 minPrice=${p}`,
        description: `第 ${i + 1} 天价格 ${p} 低于旧最低价 ${oldMin === Infinity ? "∞" : oldMin}，minPrice 更新为 ${p}，买点候选改为第 ${i + 1} 天；今天没有可用的更早买点，best 仍为 ${best}。`,
        codeLines: {
          py: [lineOf(PY_T, "if p < min_price"), lineOf(PY_T, "min_price = p")],
          js: [lineOf(JS_T, "if (p < minPrice)"), lineOf(JS_T, "minPrice = p")],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "minPrice", value: String(minPrice), changed: true },
          { name: "minDay", value: String(minDay + 1), changed: true },
          { name: "best", value: String(best), changed: false },
        ],
        visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
      });
      push({
        title: `第 ${i + 1} 天小结：买点更便宜`,
        description: `第 ${i + 1} 天结束时：minPrice=${minPrice}（第 ${minDay + 1} 天），当前无法产生正利润，best 保持 ${best}；不变量是“任何已扫描区间的最优买卖对都已被 best 记录”。`,
        codeLines: {
          py: [lineOf(PY_T, "if p < min_price")],
          js: [lineOf(JS_T, "if (p < minPrice)")],
        },
        variables: [
          { name: "minPrice", value: String(minPrice), changed: false },
          { name: "best", value: String(best), changed: false },
        ],
        visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
      });
    } else {
      const profit = p - minPrice;
      push({
        title: `计算今日卖出利润 ${profit}`,
        description: `若在第 ${minDay + 1} 天以 ${minPrice} 买入、第 ${i + 1} 天以 ${p} 卖出，利润 = ${p} - ${minPrice} = ${profit}；与当前最优 best=${best} 比较，${profit > best ? "更大，值得更新" : "没有超过，保持不动"}。`,
        codeLines: {
          py: [lineOf(PY_T, "elif p - min_price > best")],
          js: [lineOf(JS_T, "else if")],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "p", value: String(p), changed: true },
          { name: "minPrice", value: String(minPrice), changed: false },
          { name: "profit", value: String(profit), changed: true },
          { name: "best", value: String(best), changed: false },
        ],
        visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
      });
      if (profit > best) {
        best = profit;
        bestBuy = minDay;
        bestSell = i;
        push({
          title: `更新最大利润 best=${profit}`,
          description: `best 由旧值更新为 ${profit}，最优交易确定为第 ${bestBuy + 1} 天买入（价格 ${prices[bestBuy]}）、第 ${i + 1} 天卖出（价格 ${p}）；此后只有出现更低价或更高价才可能被超越。`,
          codeLines: {
            py: [lineOf(PY_T, "best = p - min_price")],
            js: [lineOf(JS_T, "best = p - minPrice")],
          },
          variables: [
            { name: "best", value: String(best), changed: true },
            { name: "buyDay", value: String(bestBuy + 1), changed: true },
            { name: "sellDay", value: String(bestSell + 1), changed: true },
          ],
          visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
        });
      } else {
        push({
          title: `第 ${i + 1} 天小结：best 不变`,
          description: `第 ${i + 1} 天结束时：minPrice=${minPrice}，当日利润 ${profit} 不超过 best=${best}，因此最优区间仍为第 ${bestBuy + 1} 天到第 ${bestSell + 1} 天。`,
          codeLines: {
            py: [lineOf(PY_T, "return best")],
            js: [lineOf(JS_T, "return best")],
          },
          variables: [
            { name: "minPrice", value: String(minPrice), changed: false },
            { name: "best", value: String(best), changed: false },
          ],
          visual: lineVisual(prices, i, minPrice, best, bestBuy, bestSell),
        });
      }
    }
  }

  push({
    title: `扫描结束：返回最大利润 ${best}`,
    description: `全部 ${prices.length} 天扫描完毕，最大利润 best=${best}；${bestBuy >= 0 ? `对应第 ${bestBuy + 1} 天买入（${prices[bestBuy]}）、第 ${bestSell + 1} 天卖出（${prices[bestSell]}）` : "始终没有正利润，返回 0 表示不交易"}。`,
    codeLines: {
      py: [lineOf(PY_T, "return best")],
      js: [lineOf(JS_T, "return best")],
    },
    variables: [
      { name: "best", value: String(best), changed: true },
      { name: "minPrice", value: String(minPrice), changed: false },
    ],
    visual: lineVisual(prices, prices.length - 1, minPrice, best, bestBuy, bestSell),
  });

  push({
    title: "不变量总结：一次遍历为什么正确",
    description: `第 i 天结束时，best 等于前 ${prices.length} 天中所有“先买后卖”组合的最大利润，minPrice 等于其中出现过的最低价；两者都由第 i 天的最优决策唯一决定，所以只需要 ${prices.length} 轮扫描。`,
    codeLines: {
      py: [lineOf(PY_T, "return best")],
      js: [lineOf(JS_T, "return best")],
    },
    variables: [
      { name: "days", value: String(prices.length), changed: false },
      { name: "best", value: String(best), changed: false },
    ],
    visual: lineVisual(prices, prices.length - 1, minPrice, best, bestBuy, bestSell),
  });

  return steps;
}

/* ------------------------------ contrast：暴力配对 ------------------------------ */

function contrastSteps(prices) {
  const steps = [];
  const n = prices.length;
  let best = 0;
  let bestPair = [0, 1];
  let count = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS) return;
    steps.push(Object.assign({ stepIndex: steps.length, variables: [] }, frame));
  };

  push({
    title: "初始化暴力枚举",
    description: `价格共 ${n} 天，暴力法枚举全部 ${(n * (n - 1)) / 2} 个“先买后卖”组合，逐一计算 prices[j] - prices[i] 并维护最大值 best=0。`,
    codeLines: {
      py: [lineOf(PY_C, "best = 0"), lineOf(PY_C, "n = len")],
      js: [lineOf(JS_C, "let best"), lineOf(JS_C, "const n")],
    },
    variables: [
      { name: "n", value: String(n), changed: true },
      { name: "best", value: "0", changed: true },
    ],
    visual: arrayVisual(prices, -1, -1, best),
  });

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      count += 1;
      const profit = prices[j] - prices[i];
      const improved = profit > best;
      if (improved) {
        best = profit;
        bestPair = [i, j];
      }
      push({
        title: `枚举 (${i + 1}, ${j + 1})：利润 ${profit}`,
        description: `第 ${count} 个组合：第 ${i + 1} 天买入价 ${prices[i]}，第 ${j + 1} 天卖出价 ${prices[j]}，利润 ${prices[j]} - ${prices[i]} = ${profit}；当前最优 best=${best}${improved ? "，由该组合刷新" : "，未超过当前最优"}。`,
        codeLines: {
          py: [lineOf(PY_C, "profit = prices[j]"), lineOf(PY_C, "if profit > best")],
          js: [lineOf(JS_C, "const profit"), lineOf(JS_C, "if (profit > best)")],
        },
        variables: [
          { name: "i", value: String(i), changed: true },
          { name: "j", value: String(j), changed: true },
          { name: "profit", value: String(profit), changed: true },
          { name: "best", value: String(best), changed: true },
        ],
        visual: arrayVisual(prices, i, j, best),
        ...(count === 1
          ? {
              quizPrompt: {
                question: `第一个组合是 (1, 2)，利润 ${profit}；暴力法接下来应该做什么？`,
                options: ["继续枚举下一个组合", "立即返回这个利润", "只保留较便宜的一天"],
                answerIndex: 0,
                explanation: "暴力法必须检查所有先买后卖的配对才能确认最大值，所以继续枚举。",
              },
            }
          : {}),
      });
    }
  }

  push({
    title: `枚举结束：最大利润 ${best}`,
    description: `共检查 ${count} 个组合，最优组合是第 ${bestPair[0] + 1} 天买入（${prices[bestPair[0]]}）、第 ${bestPair[1] + 1} 天卖出（${prices[bestPair[1]]}），最大利润 ${best}。`,
    codeLines: {
      py: [lineOf(PY_C, "return best")],
      js: [lineOf(JS_C, "return best")],
    },
    variables: [
      { name: "pairs", value: String(count), changed: false },
      { name: "best", value: String(best), changed: true },
    ],
    visual: arrayVisual(prices, bestPair[0], bestPair[1], best),
  });

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0121",
  number: 121,
  title: "买卖股票的最佳时机",
  difficulty: "简单",
  categoryId: "greedy",
  order: 77,
  oneLiner: "一次遍历同时维护历史最低价与最大利润，把枚举所有买卖配对压缩成 O(n) 扫描。",

  statement: {
    descriptionHtml:
      "给定一个数组 prices，其中 prices[i] 表示第 i 天一支股票的价格。你只允许先买入一次、再在之后的某一天卖出一次，最多完成一笔交易，且不能在同一天既买又卖。请返回这笔交易能获得的最大利润；如果任何交易都会亏钱，就返回 0，表示可以选择不交易。",
    examples: [
      {
        input: "prices = [7,1,5,3,6,4]",
        output: "5",
        explanation:
          "输入：prices = [7,1,5,3,6,4]\n输出：5\n解释：第 2 天价格 1 买入，第 5 天价格 6 卖出，利润 6 - 1 = 5；其他组合的利润都更小。",
      },
      {
        input: "prices = [7,6,4,3,1]",
        output: "0",
        explanation:
          "输入：prices = [7,6,4,3,1]\n输出：0\n解释：价格一路下跌，任何先买后卖都会亏钱，因此选择不交易，利润为 0。",
      },
    ],
    constraints: [
      "1 <= prices.length <= 10^5：天数可以达到十万级，O(n²) 的买卖配对枚举会超时，必须用一次遍历的 O(n) 解法。",
      "0 <= prices[i] <= 10^4：价格非负，最低价可能为 0，因此 minPrice 用无穷大初始化，而不是用 0。",
      "只能先买后卖且最多一笔交易：这决定了扫描时必须先看到买点、再看到卖点，不能把顺序颠倒。",
    ],
    terms: [
      { term: "minPrice", definition: "扫描到目前为止出现过的最低买入价。" },
      { term: "best", definition: "到目前为止所有先买后卖组合中的最大利润。" },
      { term: "先买后卖", definition: "卖出的那一天必须严格晚于买入的那一天。" },
    ],
  },

  hints: [
    "识别题型：数组里只允许一次买一次卖，求最大差值且卖出必须在买入之后。看到“最大差值 + 顺序约束”，第一反应应该是扫描时维护过去的最便宜价格，而不是两两枚举。",
    "不变量：扫描到第 i 天时，minPrice 是前 i 天的最低价，best 是前 i 天中所有合法交易的最大利润。只要第 i 天不卖，这两项都不变；只要第 i 天卖，利润一定是 prices[i] - minPrice。",
    "数据结构：只需要两个变量 minPrice 和 best，每天做一次比较即可。若还要求返回买卖日期，再额外记录 minDay、bestBuy、bestSell 三个下标即可，空间仍是 O(1)。",
  ],

  analogyHtml:
    "生活类比：你在逛二手市场，摊主每天报一个价格。你手里还没买，所以只需要记住“迄今为止见过的最低价”；一旦今天的报价明显高于那个最低价，就可以估算“如果最便宜那天买、今天卖能赚多少”。你不需要把每个摊位的报价两两相减，只需要带着一个最低价和一个最高利润往前走。",

  bruteVsOptimalHtml:
    "暴力解法：枚举所有 i < j 的买卖配对，计算 prices[j] - prices[i] 并取最大值，时间复杂度 O(n²)。当 n = 10^5 时需要约 5×10^9 次比较，绝大多数配对都在重复使用同一批前缀信息。\n优化方案：从左到右扫描，维护历史最低价 minPrice；第 i 天的候选利润只可能是 prices[i] - minPrice，用它更新 best，再用 prices[i] 更新 minPrice。每个元素只被处理一次，时间复杂度降为 O(n)，空间 O(1)。",

  insightHtml:
    "状态定义：扫描到第 i 天时，minPrice = min(prices[0..i])，best = max(0, prices[j] - prices[k])，其中 k < j <= i。\n转移：要么今天不卖，best 不变；要么今天卖，候选利润是 prices[i] - minPrice，best = max(best, 候选利润)。之后 minPrice = min(minPrice, prices[i])。\n为什么足够：任何最优交易 (k, j) 在扫描到 j 时，minPrice 一定不超过 prices[k]，所以 prices[j] - minPrice 不小于该交易的利润；而 best 只会取合法区间的最大值，因此不会高估。",

  proofHtml:
    "初始化：minPrice = ∞，best = 0，在还没扫描任何一天时，没有买点也没有利润。\n保持：假设处理完第 i 天，minPrice 是前 i 天的最低价、best 是前 i 天的最优利润。处理第 i+1 天时，若它更低就更新 minPrice；否则用 prices[i+1] - minPrice 更新 best，这恰好枚举了所有以第 i+1 天为卖点的交易。\n终止：扫描完全部 n 天后，best 就是所有合法交易的最大利润；若最大利润为负，初始值 0 保证了返回 0。",

  walkthroughHtml:
    "默认预设逐数值演练（prices = [7,1,5,3,6,4]）：\n第 1 天 p=7：7 < ∞，minPrice=7，best=0。\n第 2 天 p=1：1 < 7，minPrice=1，best=0。\n第 3 天 p=5：利润 5-1=4 > 0，best=4，最优区间为第 2 天到第 3 天。\n第 4 天 p=3：利润 3-1=2，不超过 best=4，保持。\n第 5 天 p=6：利润 6-1=5 > 4，best=5，最优区间为第 2 天到第 5 天。\n第 6 天 p=4：利润 4-1=3，不超过 best=5，保持。\n最终返回 best=5，与动画中 15 帧以上的状态一一对应。",

  complexity: {
    time: "O(n)：每个价格只读一次，做常数次比较。",
    space: "O(1)：只使用 minPrice、best 等常数个变量。",
    best: "O(n)：即使第一天就买到最低价，也要扫完所有天数。",
    worst: "O(n)：价格单调递增或递减时同样只扫描一遍。",
    amortized: "O(1)：每天的更新都是常数操作。",
    reason: "最优利润只依赖“过去的最低价”和“当前价”，不需要回顾更早的组合。",
    prerequisites: ["数组线性扫描", "前缀最小值", "贪心维护最优值"],
    signals: ["一次买卖", "最大差值", "先买后卖", "历史最低价"],
  },

  figures: [
    {
      id: "fig1",
      title: "股价折线与买卖区间",
      instruction: "点击折线、买点、卖点或利润阴影，查看每个元素的具体数值；再拖动前后对比滑杆，比较暴力配对与一次遍历两种视角。",
      caption: "折线高度是每日股价，阴影区间是从最低买点到更高卖点的利润来源。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "legend-toggle"],
      svgModes: [
        {
          id: "mode-price-line",
          label: "折线视角：买卖区间",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="股价折线与买卖区间示意"><line x1="60" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><line x1="60" y1="40" x2="60" y2="300" stroke="var(--border-color)"/><g data-hotspot="hs-line"><polyline points="60,80 170,269 280,143 390,206 500,111 610,174" fill="none" stroke="var(--accent)" stroke-width="3"/></g><g data-hotspot="hs-buy"><circle cx="170" cy="269" r="8" fill="var(--algo-ptr-a)"/><text x="170" y="292" text-anchor="middle" font-size="12" fill="var(--text-muted)">买 D2=1</text></g><g data-hotspot="hs-sell"><circle cx="500" cy="111" r="8" fill="var(--algo-ptr-b)"/><text x="500" y="96" text-anchor="middle" font-size="12" fill="var(--text-muted)">卖 D5=6</text></g><g data-hotspot="hs-profit"><rect x="170" y="269" width="330" height="31" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-dasharray="4 3"/><text x="335" y="332" text-anchor="middle" font-size="13" fill="var(--text-muted)">利润 = 6 - 1 = 5</text></g><g data-hotspot="hs-min"><text x="72" y="58" font-size="12" fill="var(--text-muted)">minPrice=1，best=5</text></g></svg>`,
          hotspots: [
            {
              id: "hs-line",
              title: "股价折线",
              detail: "六个点依次是 [7,1,5,3,6,4]，折线只负责展示走势；算法并不需要看整条线，它只需要记住走过的最低点，因此一次遍历就足够。",
            },
            {
              id: "hs-buy",
              title: "买点：第 2 天价格 1",
              detail: "第 2 天价格 1 是全程最低价，minPrice 在这里被更新为 1；买点越便宜，后面任何一天卖出的利润都越大，所以它是最优买入日。",
            },
            {
              id: "hs-sell",
              title: "卖点：第 5 天价格 6",
              detail: "第 5 天价格 6，用 6 - 1 = 5 得到最大利润；第 6 天价格 4 只有 3，无法超越，所以最优卖出日锁定在第 5 天，这也是 best 最后一次被刷新的时刻。",
            },
            {
              id: "hs-profit",
              title: "利润阴影：5",
              detail: "阴影高度就是利润 5，等于卖价 6 减去买价 1；阴影只在买点之后展开，提醒我们卖出日必须晚于买入日，不能反过来。",
            },
            {
              id: "hs-min",
              title: "两个状态变量",
              detail: "minPrice=1 记录历史最低价，best=5 记录最大利润；每一天只需要用当前价与这两个数字比较，不需要保存任何历史组合，空间因此是常数级 O(1)。",
            },
          ],
          beforeAfter: {
            beforeLabel: "暴力配对",
            afterLabel: "一次遍历",
            beforeMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="暴力配对示意"><line x1="60" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><polyline points="60,80 170,269 280,143 390,206 500,111 610,174" fill="none" stroke="var(--text-muted)" stroke-width="2"/><line x1="60" y1="80" x2="610" y2="174" stroke="var(--algo-idle-border)" stroke-dasharray="4 4"/><line x1="170" y1="269" x2="500" y2="111" stroke="var(--algo-done-border)" stroke-width="2"/><line x1="280" y1="143" x2="610" y2="174" stroke="var(--algo-idle-border)" stroke-dasharray="4 4"/><text x="380" y="330" text-anchor="middle" font-size="13" fill="var(--text-muted)">枚举全部 15 个买卖对</text></svg>`,
            afterMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="一次遍历示意"><line x1="60" y1="300" x2="720" y2="300" stroke="var(--border-color)"/><polyline points="60,80 170,269 280,143 390,206 500,111 610,174" fill="none" stroke="var(--accent)" stroke-width="2"/><circle cx="170" cy="269" r="7" fill="var(--algo-ptr-a)"/><circle cx="500" cy="111" r="7" fill="var(--algo-ptr-b)"/><text x="380" y="330" text-anchor="middle" font-size="13" fill="var(--text-muted)">只扫描一遍：记住最低价 1，最大利润 5</text></svg>`,
            sliderLabel: "拖动比较两种策略",
          },
        },
        {
          id: "mode-profit-bars",
          label: "柱状视角：每天卖出的利润",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="每日卖出利润柱状图"><line x1="80" y1="280" x2="720" y2="280" stroke="var(--border-color)"/><g data-hotspot="hs-bar-d1"><rect x="100" y="280" width="60" height="2" fill="var(--algo-idle-border)"/><text x="130" y="300" text-anchor="middle" font-size="12" fill="var(--text-muted)">D1</text></g><g data-hotspot="hs-bar-d2"><rect x="190" y="280" width="60" height="2" fill="var(--algo-idle-border)"/><text x="220" y="300" text-anchor="middle" font-size="12" fill="var(--text-muted)">D2</text></g><g data-hotspot="hs-bar-d3"><rect x="280" y="160" width="60" height="120" fill="var(--algo-active-border)"/><text x="310" y="150" text-anchor="middle" font-size="12" fill="var(--text-muted)">4</text></g><g data-hotspot="hs-bar-d4"><rect x="370" y="220" width="60" height="60" fill="var(--algo-swap-border)"/><text x="400" y="210" text-anchor="middle" font-size="12" fill="var(--text-muted)">2</text></g><g data-hotspot="hs-bar-d5"><rect x="460" y="130" width="60" height="150" fill="var(--algo-done-border)"/><text x="490" y="120" text-anchor="middle" font-size="12" fill="var(--text-muted)">5</text></g><g data-hotspot="hs-bar-d6"><rect x="550" y="190" width="60" height="90" fill="var(--algo-swap-border)"/><text x="580" y="180" text-anchor="middle" font-size="12" fill="var(--text-muted)">3</text></g><g data-hotspot="hs-bar-zero"><text x="80" y="260" font-size="12" fill="var(--text-muted)">D1/D2 卖出利润为 0</text></g></svg>`,
          hotspots: [
            {
              id: "hs-bar-d1",
              title: "第 1 天卖出：0",
              detail: "第 1 天价格 7 之前没有买点，只能不交易，利润按 0 计；这也是 best 初始值必须是 0 而不是负数的原因，否则一路下跌时会返回错误答案。",
            },
            {
              id: "hs-bar-d2",
              title: "第 2 天卖出：0",
              detail: "第 2 天价格 1 与历史最低价相同，1 - 1 = 0；同一天既买又卖不被允许，所以这里只代表“不赚不亏”，柱高为 0 恰好说明没有可用利润。",
            },
            {
              id: "hs-bar-d3",
              title: "第 3 天卖出：4",
              detail: "第 3 天价格 5，利润 5 - 1 = 4，第一次刷新 best；柱子高度 4 对应 120 像素，是当日候选利润的直观长度，也说明最低价出现后利润才开始累积。",
            },
            {
              id: "hs-bar-d4",
              title: "第 4 天卖出：2",
              detail: "第 4 天价格 3，利润 3 - 1 = 2，低于 best=4，因此 best 保持不变；这说明候选利润不需要每次都写入答案，只有更大的候选才值得更新。",
            },
            {
              id: "hs-bar-d5",
              title: "第 5 天卖出：5（最优）",
              detail: "第 5 天价格 6，利润 6 - 1 = 5，刷新 best；柱状图中它最高，正好对应最终答案，后续第 6 天只有 3，因此不可能再超过它，最优卖点就此确定。",
            },
            {
              id: "hs-bar-d6",
              title: "第 6 天卖出：3",
              detail: "第 6 天价格 4，利润 4 - 1 = 3，仍低于 5；扫描到此结束，best=5 保留为最终答案，说明最优解只在关键的一天被刷新一次，其余天数都是无效候选。",
            },
            {
              id: "hs-bar-zero",
              title: "零利润基线",
              detail: "所有柱子都以 0 为基线，因为题目允许不交易；只要最大利润为负就返回 0，这条基线保证了答案永远非负。",
            },
          ],
        },
      ],
    },
    {
      id: "fig2",
      title: "先买后卖的合法与非法顺序",
      instruction: "切换“合法交易 / 非法交易”两个视角，点击时间线上的买卖卡片，观察顺序颠倒时利润为什么会变成负数。",
      caption: "只有买入发生在卖出之前，差价才是真实可实现的利润。",
      interactions: ["hotspot-click", "mode-switch", "click-cell"],
      svgModes: [
        {
          id: "mode-legal",
          label: "合法：先买后卖",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="合法交易示意"><line x1="80" y1="180" x2="700" y2="180" stroke="var(--border-color)"/><g data-hotspot="hs-buy-first"><rect x="130" y="120" width="160" height="52" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="210" y="152" text-anchor="middle" font-size="14">买入 D2 = 1</text></g><g data-hotspot="hs-sell-after"><rect x="430" y="120" width="160" height="52" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)"/><text x="510" y="152" text-anchor="middle" font-size="14">卖出 D5 = 6</text></g><g data-hotspot="hs-profit-legal"><text x="400" y="230" text-anchor="middle" font-size="16" fill="var(--algo-done-border)">利润 = 6 - 1 = 5</text></g><g data-hotspot="hs-hold"><text x="400" y="270" text-anchor="middle" font-size="13" fill="var(--text-muted)">中间持有 3 天，价格波动不影响已确定的差价</text></g><line x1="290" y1="146" x2="430" y2="146" stroke="var(--algo-done-border)" stroke-width="2" stroke-dasharray="5 4"/></svg>`,
          hotspots: [
            {
              id: "hs-buy-first",
              title: "先买入",
              detail: "第 2 天以价格 1 买入，买入之后才拥有股票；这个时间顺序是整个问题的核心约束，任何先卖后买都不算数。",
            },
            {
              id: "hs-sell-after",
              title: "后卖出",
              detail: "第 5 天以价格 6 卖出，卖出日严格晚于买入日；差价 5 才是真正落袋的利润，这也是算法要求的先后顺序。",
            },
            {
              id: "hs-profit-legal",
              title: "合法利润 5",
              detail: "6 - 1 = 5，这正是算法返回的 best；即使在持有期间价格跌到 3，也不会影响最终卖出价，因为卖出发生在更晚的第 5 天。",
            },
            {
              id: "hs-hold",
              title: "持有区间",
              detail: "从第 2 天到第 5 天共持有 3 天，中间第 4 天价格只有 3；如果中途恐慌卖出，利润会缩水到 2，因此要保留最优区间。",
            },
          ],
        },
        {
          id: "mode-illegal",
          label: "非法：先卖后买",
          svgMarkup: `<svg viewBox="0 0 760 360" class="viz-container" data-theme="light" role="img" aria-label="非法交易示意"><line x1="80" y1="180" x2="700" y2="180" stroke="var(--border-color)"/><g data-hotspot="hs-sell-first"><rect x="130" y="120" width="160" height="52" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="210" y="152" text-anchor="middle" font-size="14">卖出 D2 = 1</text></g><g data-hotspot="hs-buy-after"><rect x="430" y="120" width="160" height="52" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)"/><text x="510" y="152" text-anchor="middle" font-size="14">买入 D5 = 6</text></g><g data-hotspot="hs-negative"><text x="400" y="230" text-anchor="middle" font-size="16" fill="var(--algo-error-border)">账面差价 = 1 - 6 = -5（亏钱）</text></g><g data-hotspot="hs-why-illegal"><text x="400" y="270" text-anchor="middle" font-size="13" fill="var(--text-muted)">没有持仓却先卖，等于做空，题目不允许</text></g><line x1="290" y1="146" x2="430" y2="146" stroke="var(--algo-error-border)" stroke-width="2" stroke-dasharray="5 4"/></svg>`,
          hotspots: [
            {
              id: "hs-sell-first",
              title: "先卖出",
              detail: "第 2 天价格 1 时手里没有股票，先卖出属于做空；题目只允许普通的一笔交易，因此这个顺序直接非法。",
            },
            {
              id: "hs-buy-after",
              title: "后买入",
              detail: "第 5 天再以 6 买回，成本 6 高于卖出价 1，整体反而亏损 5；时间顺序一旦颠倒，原本的盈利就会变成亏损，这正是“先买后卖”约束的意义。",
            },
            {
              id: "hs-negative",
              title: "负数差价",
              detail: "1 - 6 = -5，说明“卖价 - 买价”只有在卖出日晚于买入日时才有意义；顺序颠倒后公式不再成立，答案也会变成负数。",
            },
            {
              id: "hs-why-illegal",
              title: "为什么不允许",
              detail: "题目限定最多一笔先买后卖的交易，没有持仓就不能卖；若允许做空，问题会变成另一个完全不同的模型。",
            },
          ],
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene-trace-greedy",
      title: "一次遍历：维护最低价与最大利润",
      kind: "trace",
      visualizerType: "line-chart",
      summary:
        "该场景演示主解法：从左到右扫描价格，用 minPrice 记住历史最低价，用 best 记住最大利润。每一天要么刷新最低价，要么用“今天价格 - 最低价”尝试刷新利润。它与暴力场景的区别在于，不需要回头看任何旧组合，单次扫描即可完成。",
      presets: [
        { label: "常规：经典波动", value: "7,1,5,3,6,4", explanation: "LeetCode 原样例，第 2 天买入、第 5 天卖出，最大利润 5。" },
        { label: "边界：四天同价", value: "5,5,5,5", explanation: "每天价格相同，利润恒为 0，用来验证 best 初始值与“不交易”语义。" },
        { label: "反直觉：一路下跌", value: "9,8,7,6,5,4,3,2,1", explanation: "看似每天都更低，但没有任何正利润，答案应为 0 而不是负数。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数价格，如 7,1,5,3,6,4，也支持 JSON 数组格式。",
        placeholder: "7,1,5,3,6,4",
        example: "[7,1,5,3,6,4]",
        limits: "价格数量 1~30，每个价格为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0121Input,
      code: { py: tracePy, js: traceJs },
      lineNotes: {
        py: {
          [lineOf(PY_T, "min_price = float")]: "minPrice 用无穷大初始化，保证第一天一定更新。",
          [lineOf(PY_T, "best = 0")]: "best 从 0 开始，等价于允许不交易。",
          [lineOf(PY_T, "for p in prices")]: "按天从左到右扫描，每个价格只处理一次。",
          [lineOf(PY_T, "if p < min_price")]: "遇到更低价就更新买点。",
          [lineOf(PY_T, "elif p - min_price > best")]: "否则尝试在当天卖出并刷新利润。",
          [lineOf(PY_T, "return best")]: "扫描结束返回最大利润。",
        },
        js: {
          [lineOf(JS_T, "let minPrice")]: "minPrice 记录历史最低价。",
          [lineOf(JS_T, "let best")]: "best 记录最大利润。",
          [lineOf(JS_T, "for (const p")]: "逐天读取价格。",
          [lineOf(JS_T, "if (p < minPrice)")]: "更便宜就换买点。",
          [lineOf(JS_T, "else if")]: "否则计算当日卖出的候选利润。",
          [lineOf(JS_T, "return best")]: "返回答案。",
        },
      },
      generateSteps: traceSteps,
      invariantText:
        "不变量：第 i 天结束时，minPrice 是前 i 天的最低价，best 是前 i 天所有先买后卖组合的最大利润。",
      quizPromptCount: 1,
      ariaLabel: "股票价格折线动画舞台：逐天更新最低价与最大利润。",
    },
    {
      id: "scene-contrast-brute",
      title: "对照：暴力枚举所有买卖配对",
      kind: "contrast",
      visualizerType: "array",
      summary:
        "该场景用暴力法做对照：固定买入日 i，再枚举所有更晚的卖出日 j，逐一计算 prices[j] - prices[i]。它没有任何剪枝，必须检查全部 n(n-1)/2 个组合；而一次遍历只用了最低价这一条前缀信息，就把同样的答案算了出来。",
      presets: [
        { label: "常规：经典波动", value: "7,1,5,3,6,4", explanation: "6 天需要枚举 15 个配对，最优仍是 5。" },
        { label: "边界：四天同价", value: "5,5,5,5", explanation: "6 个配对利润全为 0，对应 8 帧最小动画。" },
        { label: "反直觉：一路下跌", value: "9,8,7,6,5,4,3,2,1", explanation: "36 个配对全部亏损，best 始终为 0，用来验证不取负数。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的非负整数价格，如 7,1,5,3,6,4，也支持 JSON 数组格式。",
        placeholder: "7,1,5,3,6,4",
        example: "[7,1,5,3,6,4]",
        limits: "价格数量 1~30，每个价格为非负整数，超出或非法输入返回 ok:false",
      },
      parseInput: parseLc0121Input,
      code: { py: contrastPy, js: contrastJs },
      lineNotes: {
        py: {
          [lineOf(PY_C, "best = 0")]: "同样从 0 开始，避免负数答案。",
          [lineOf(PY_C, "for i in range")]: "固定买入日。",
          [lineOf(PY_C, "for j in range")]: "枚举更晚的卖出日。",
          [lineOf(PY_C, "profit = prices[j]")]: "计算这一对的利润。",
          [lineOf(PY_C, "return best")]: "所有配对检查完才返回。",
        },
        js: {
          [lineOf(JS_C, "let best")]: "best 记录目前最优。",
          [lineOf(JS_C, "for (let i")]: "买入日从前往后。",
          [lineOf(JS_C, "for (let j")]: "卖出日必须更晚。",
          [lineOf(JS_C, "if (profit > best)")]: "只有更大才更新。",
          [lineOf(JS_C, "return best")]: "返回最终答案。",
        },
      },
      generateSteps: contrastSteps,
      invariantText:
        "不变量：检查完前 k 个配对后，best 等于这 k 个配对中的最大利润，没有任何组合被遗漏。",
      quizPromptCount: 1,
      ariaLabel: "数组动画舞台：双指针逐对枚举买卖组合并维护最大利润。",
    },
  ],

  pitfalls: [
    {
      title: "把 best 初始化成负数",
      badHtml: "<p>错误做法：把 best 初始化为 -1 或第一个差价，认为“至少要做一笔交易”。</p>",
      goodHtml: "<p>正确做法：best 初始化为 0，因为题目允许不交易，答案最少是 0。</p>",
      badCode: "let best = -1;",
      goodCode: "let best = 0;",
      why: "价格一路下跌时，任何交易都亏钱，正确答案是 0；若从负数开始就会返回亏损值。",
    },
    {
      title: "先更新 minPrice 再算利润",
      badHtml: "<p>错误做法：先执行 minPrice = min(minPrice, p)，再用 p - minPrice 计算利润。</p>",
      goodHtml: "<p>正确做法：先用旧的 minPrice 计算利润，再决定是否更新 minPrice。</p>",
      badCode: "minPrice = Math.min(minPrice, p);\nbest = Math.max(best, p - minPrice);",
      goodCode: "best = Math.max(best, p - minPrice);\nminPrice = Math.min(minPrice, p);",
      why: "若当天就是最低价，先更新会让利润变成 p - p = 0；先算后更新才能保证买点在卖点之前。",
    },
  ],

  interview: [
    {
      question: "如果允许同一天既买又卖，或者允许买卖任意多次，解法要怎么变？",
      answer:
        "同一天买卖不影响答案，因为差价必为 0；若允许多次交易，则把问题拆成所有上升段，累加每段正差价即可，仍然是 O(n)。如果是“最多 k 次交易”，则需要用状态机 DP，把持有与未持有两种状态按交易次数展开。",
      followUp: "多次交易版本为什么等价于“累加所有上升段”？",
    },
    {
      question: "如何同时返回最优买入日和卖出日？空间会变吗？",
      answer:
        "额外维护 minDay、bestBuy、bestSell 三个下标即可：更新最低价时记录 minDay，刷新利润时把 minDay 写入 bestBuy、把当前天写入 bestSell。它们都是常数个变量，空间仍是 O(1)。",
      followUp: "如果有多个并列最优区间，如何选择最早的一组？",
    },
  ],

  quiz: [
    {
      question: "一次遍历解法中，best 表示什么？",
      options: ["到目前为止的最大利润", "当前股票价格", "历史最低价", "交易次数"],
      answerIndex: 0,
      explanation: "best 保存已扫描区间中所有先买后卖组合的最大利润。",
    },
    {
      question: "为什么 minPrice 要初始化为无穷大而不是 0？",
      options: ["保证第一天一定会更新最低价", "因为价格可以为负", "为了减少循环次数", "防止数组为空"],
      answerIndex: 0,
      explanation: "价格非负，若初始化为 0，第一天永远不会被当作更低买点。",
    },
    {
      question: "该解法的时间与空间复杂度是？",
      options: ["O(n) 时间、O(1) 空间", "O(n²) 时间、O(1) 空间", "O(n) 时间、O(n) 空间", "O(n log n) 时间、O(1) 空间"],
      answerIndex: 0,
      explanation: "每个价格处理一次，只用了常数个变量。",
    },
  ],

  relatedProblems: [
    { id: "lc0053", title: "最大子数组和", reason: "同样是线性扫描维护局部最优的贪心/DP 思路，只是把差值换成连续子数组和。" },
    { id: "lc0045", title: "跳跃游戏 II", reason: "同属贪心章节，都靠一次扫描维护“当前最优边界”而无需回头枚举。" },
  ],

  relatedTopicIds: ["15-greedy-intervals"],
};

export default PROBLEM_DATA;
