/* ==========================================================================
   lc0039.js — LeetCode Hot 100 内容模块（组合总和）
   - 默认导出 PROBLEM_DATA
   - 纯 ES Module，零外部依赖，generateSteps 全程同步
   ========================================================================== */

const MAX_STEPS = 500;
const TRACE_BUDGET = 120;
const SIDE_BUDGET = 78;
const NODE_CAP = 320;

/* ------------------------------ 输入解析 ------------------------------ */

function parseLc0039Input(raw) {
  try {
    const s = String(raw === null || raw === undefined ? "" : raw).trim();
    if (!s) {
      return { ok: false, error: "请输入“候选数组 | 目标值”，例如：2,3,6,7 | 7" };
    }
    if (s.length > 120) {
      return { ok: false, error: "输入过长：最多 6 个候选数和一个目标值，请缩短。" };
    }
    const halves = s.split(/\s*(?:\||->|=>|目标\s*=)\s*/);
    if (halves.length !== 2) {
      return { ok: false, error: "缺少分隔符：请写成 2,3,6,7 | 7（竖线左边候选数，右边目标值）。" };
    }
    const left = halves[0].trim();
    const right = halves[1].trim();
    if (!left || !right) {
      return { ok: false, error: "分隔符两边都不能为空：左边候选数组，右边目标值。" };
    }
    const parts = left.split(/[\s,，;；]+/).filter((p) => p !== "");
    if (!parts.length) {
      return { ok: false, error: "候选数组为空，请至少给出 1 个正整数。" };
    }
    if (parts.length > 6) {
      return { ok: false, error: "最多 6 个候选数，当前有 " + parts.length + " 个。" };
    }
    const candidates = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) {
        return { ok: false, error: "“" + p + "”不是正整数；候选数必须是 1~30 的正整数。" };
      }
      const value = Number(p);
      if (value < 1 || value > 30) {
        return { ok: false, error: "候选数 " + p + " 超出范围，请保持在 1~30。" };
      }
      if (candidates.includes(value)) {
        return { ok: false, error: "候选数 " + p + " 重复了；本题约定候选数互不相同。" };
      }
      candidates.push(value);
    }
    if (!/^\d+$/.test(right)) {
      return { ok: false, error: "目标值“" + right + "”不是正整数。" };
    }
    const target = Number(right);
    if (target < 1 || target > 30) {
      return { ok: false, error: "目标值需在 1~30 之间，当前是 " + target + "。" };
    }
    return { ok: true, data: { candidates, target } };
  } catch (e) {
    return { ok: false, error: "输入格式有误，请按 2,3,6,7 | 7 的格式书写。" };
  }
}

/* ------------------------------ 视觉载荷 ------------------------------ */

function treeVisual(nodes, panel) {
  return { type: "tree", nodes, sidePanel: panel };
}

function remainVisual(candidates, path, remain, depth, hotIndex) {
  const points = path.map((value, idx) => ({
    x: idx,
    label: "第" + idx + "层",
    value,
    state: idx === path.length - 1 ? "active" : "done",
  }));
  if (!points.length) points.push({ x: 0, label: "起点", value: remain, state: "active" });
  return {
    type: "line-chart",
    points,
    series: [
      { name: "remain", values: path.length ? path.slice() : [remain], colorToken: "--accent" },
      { name: "target", values: path.map(() => remain + path.reduce((a, b) => a + b, 0)), colorToken: "muted", kind: "line" },
    ],
    annotations: [
      { x: points.length - 1, y: remain, text: "remain = " + remain + "（第 " + depth + " 层）", state: "active" },
    ],
    segments: hotIndex >= 0 ? [{ start: 0, end: Math.max(0, hotIndex), label: "已选路径", state: "done" }] : [],
    axis: { xLabel: "递归深度", yLabel: "剩余目标值" },
    mode: "line",
    candidates: candidates.slice(),
  };
}

/* ------------------------------ 代码 ------------------------------ */

const TRACE_PY = `def combination_sum(candidates, target):
    candidates.sort()
    result = []

    def dfs(start, remain, path):
        if remain == 0:
            result.append(path[:])
            return
        for i in range(start, len(candidates)):
            cand = candidates[i]
            if cand > remain:
                break
            path.append(cand)
            dfs(i, remain - cand, path)
            path.pop()

    dfs(0, target, [])
    return result`;

const TRACE_JS = `function combinationSum(candidates, target) {
  candidates.sort((a, b) => a - b);
  const result = [];
  function dfs(start, remain, path) {
    if (remain === 0) {
      result.push(path.slice());
      return;
    }
    for (let i = start; i < candidates.length; i += 1) {
      const cand = candidates[i];
      if (cand > remain) break;
      path.push(cand);
      dfs(i, remain - cand, path);
      path.pop();
    }
  }
  dfs(0, target, []);
  return result;
}`;

const CONTRAST_PY = `def combination_sum_naive(candidates, target):
    result = []

    def dfs(remain, path):
        if remain == 0:
            result.append(path[:])
            return
        for cand in candidates:
            nxt = remain - cand
            if nxt < 0:
                continue
            path.append(cand)
            dfs(nxt, path)
            path.pop()

    dfs(target, [])
    return result`;

const CONTRAST_JS = `function combinationSumNaive(candidates, target) {
  const result = [];
  function dfs(remain, path) {
    if (remain === 0) {
      result.push(path.slice());
      return;
    }
    for (const cand of candidates) {
      const next = remain - cand;
      if (next < 0) continue;
      path.push(cand);
      dfs(next, path);
      path.pop();
    }
  }
  dfs(target, []);
  return result;
}`;

function lineOf(code, marker) {
  const lines = String(code).split("\n");
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx >= 0 ? idx + 1 : 1;
}

const PY_TOTAL = TRACE_PY.split("\n").length;
const JS_TOTAL = TRACE_JS.split("\n").length;
const PY_SIDE = CONTRAST_PY.split("\n").length;
const JS_SIDE = CONTRAST_JS.split("\n").length;

function clampLine(line, total) {
  return Math.max(1, Math.min(total, line));
}

/* ------------------------------ trace：排序 + 剪枝 ------------------------------ */

function traceGenerateSteps(data) {
  const arr = data.candidates.slice().sort((a, b) => a - b);
  const target = data.target;
  const steps = [];
  const nodes = [];
  const answers = [];
  let seq = 0;
  let visited = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= TRACE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addNode = (label, parentId, state, badge, edgeLabel) => {
    const id = "n" + seq;
    seq += 1;
    nodes.push({ id, label, parentId: parentId || null, side: "child", edgeLabel: edgeLabel || "", state, badge });
    return id;
  };

  const panel = (path, remain, start) => [
    { title: "当前路径", items: [path.length ? path.join(" + ") + " = " + path.reduce((a, b) => a + b, 0) : "（空）"] },
    { title: "remain", items: [String(remain)] },
    { title: "startIndex", items: [String(start)] },
    { title: "已找到组合", items: answers.length ? answers.map((a) => a.join("+")) : ["（还没有）"] },
  ];

  const rootId = addNode(String(target), null, "active", "target=" + target, "");
  push({
    title: "初始化：排序后从 remain = " + target + " 开始",
    description:
      "候选数 [" + arr.join(", ") + "] 先升序排序，得到 [" + arr.join(", ") + "]；remain 初始为 " + target + "，startIndex 为 0，路径为空。排序是为了“一旦 cand > remain 就能 break”。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "def combination_sum"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "candidates.sort"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "function combinationSum"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "candidates.sort"), JS_TOTAL)],
    },
    variables: [
      { name: "target", value: String(target), changed: true },
      { name: "remain", value: String(target), changed: true },
      { name: "start", value: "0", changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel([], target, 0)),
    invariant: "不变量：进入节点时 path 中元素之和 = target - remain，且 path 非降序。",
    annotation: "排序是剪枝的前提",
  });

  const dfs = (start, remain, pathVals, parentId, depth) => {
    if (steps.length >= TRACE_BUDGET - 4 || visited >= NODE_CAP) return;
    visited += 1;
    const nodeId =
      depth === 0
        ? parentId
        : addNode(String(remain), parentId, "active", pathVals.join("+"), depth > 0 ? "+" + pathVals[pathVals.length - 1] : "");
    for (const node of nodes) if (node.id !== nodeId && node.state === "active") node.state = "done";

    if (depth > 0) {
      push({
        title: "进入节点：remain = " + remain + "，路径 " + pathVals.join("+"),
        description:
          "路径 " + pathVals.join(" + ") + " 之和为 " + (target - remain) + "，还剩 remain = " + remain + "；startIndex 仍是 " + start + "，因为同一个候选数可以重复选，下一层从 i 而不是 i+1 开始。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "def dfs"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "dfs(i, remain - cand, path)"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "function dfs"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "dfs(i, remain - cand, path)"), JS_TOTAL)],
        },
        variables: [
          { name: "remain", value: String(remain), changed: true },
          { name: "start", value: String(start), changed: true },
          { name: "path", value: pathVals.join("+"), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(pathVals, remain, start)),
        invariant: "不变量：path 之和 = " + (target - remain) + "，且每个元素不小于 start 位置的候选值。",
      });
    }

    if (remain === 0) {
      answers.push(pathVals.slice());
      push({
        title: "找到组合：" + pathVals.join("+") + " = " + target,
        description:
          "remain 减到 0，说明路径 " + pathVals.join(" + ") + " 恰好等于 target " + target + "；收下第 " + answers.length + " 个答案后返回，不再继续加数。",
        codeLines: {
          py: [clampLine(lineOf(TRACE_PY, "if remain == 0"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "result.append"), PY_TOTAL)],
          js: [clampLine(lineOf(TRACE_JS, "if (remain === 0)"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "result.push"), JS_TOTAL)],
        },
        variables: [
          { name: "remain", value: "0", changed: true },
          { name: "答案数", value: String(answers.length), changed: true },
          { name: "组合", value: pathVals.join("+"), changed: true },
        ],
        visual: treeVisual(nodes.slice(), panel(pathVals, 0, start)),
        quizPrompt:
          answers.length === 1
            ? {
                question: "remain 已经是 0，还需要继续往下选候选数吗？",
                options: ["不需要，已经是一个完整答案", "需要，再凑负数", "需要，换更大的数"],
                answerIndex: 0,
                explanation: "候选数都是正数，再选只会让 remain 变负，所以 remain=0 立即收答案返回。",
              }
            : undefined,
        annotation: "answer #" + answers.length,
      });
      return;
    }

    for (let i = start; i < arr.length; i += 1) {
      if (steps.length >= TRACE_BUDGET - 4 || visited >= NODE_CAP) break;
      const cand = arr[i];
      if (cand > remain) {
        addNode(String(remain) + "−" + cand + "✗", nodeId, "error", "剪枝", "−" + cand);
        push({
          title: "剪枝：" + cand + " > remain " + remain,
          description:
            "候选 " + cand + " 已经大于剩余 " + remain + "，再选只会变成负数；因为数组升序，后面的 " + arr.slice(i + 1).join(", ") + " 只会更大，所以直接 break，省掉 " + (arr.length - i) + " 个分支。",
          codeLines: {
            py: [clampLine(lineOf(TRACE_PY, "if cand > remain"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "break"), PY_TOTAL)],
            js: [clampLine(lineOf(TRACE_JS, "if (cand > remain)"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "break"), JS_TOTAL)],
          },
          variables: [
            { name: "cand", value: String(cand), changed: true },
            { name: "remain", value: String(remain), changed: false },
            { name: "省掉分支", value: String(arr.length - i), changed: true },
          ],
          visual: treeVisual(nodes.slice(), panel(pathVals, remain, start)),
          why: "升序保证 cand 之后的所有候选都 ≥ cand > remain，不可能凑出答案。",
          quizPrompt:
            answers.length === 0 && pathVals.length > 0
              ? {
                  question: "remain = " + remain + "，当前候选 " + cand + " 已超过它，接下来？",
                  options: ["break，后面的候选更大", "继续尝试后面的候选", "回头选更小的 start"],
                  answerIndex: 0,
                  explanation: "数组升序，cand 之后只会更大，全部不可能，直接 break。",
                }
              : undefined,
          annotation: "红色节点：剪枝",
        });
        break;
      }
      pathVals.push(cand);
      dfs(i, remain - cand, pathVals, nodeId, depth + 1);
      pathVals.pop();
    }
  };

  dfs(0, target, [], rootId, 0);

  push({
    title: "完成：共 " + answers.length + " 个组合",
    description:
      "搜索结束，答案有 " + answers.length + " 个：" + (answers.length ? answers.map((a) => a.join("+")).join("；") : "（无解）") + "；访问了 " + visited + " 个节点，剪枝让很多分支根本没有展开。",
    codeLines: {
      py: [clampLine(lineOf(TRACE_PY, "dfs(0, target, [])"), PY_TOTAL), clampLine(lineOf(TRACE_PY, "return result"), PY_TOTAL)],
      js: [clampLine(lineOf(TRACE_JS, "dfs(0, target, [])"), JS_TOTAL), clampLine(lineOf(TRACE_JS, "return result"), JS_TOTAL)],
    },
    variables: [
      { name: "答案数", value: String(answers.length), changed: true },
      { name: "访问节点", value: String(visited), changed: true },
    ],
    visual: treeVisual(nodes.slice(), panel([], target, 0)),
  });

  const closers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "任意节点处，path 之和加 remain 恒等于 target " + target + "；path 保持非降序，所以同一个组合只会按一种顺序出现，不会把 2+2+3 和 2+3+2 记两次。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "path.pop"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "path.pop"), JS_TOTAL)] },
      variables: [{ name: "path + remain", value: String(target), changed: false }],
      visual: treeVisual(nodes.slice(), panel([], target, 0)),
      invariant: "path 之和 + remain = target。",
    }),
    (k) => ({
      title: "为什么 startIndex 是 i 而不是 i+1 " + (k + 1),
      description:
        "本题允许同一个数重复使用：选了 " + arr[0] + " 之后仍然可以从下标 " + arr.indexOf(arr[0]) + " 再选 " + arr[0] + "。若写成 i+1，就会退化成“每个数最多用一次”，像 [2,2,3] 这样的答案会被漏掉。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "dfs(i, remain - cand, path)"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "dfs(i, remain - cand, path)"), JS_TOTAL)] },
      variables: [{ name: "下一层 start", value: "i（不是 i+1）", changed: false }],
      visual: treeVisual(nodes.slice(), panel([], target, 0)),
    }),
    (k) => ({
      title: "复杂度提醒 " + (k + 1),
      description:
        "本次搜索访问了 " + visited + " 个节点；最坏接近所有组合的枚举，是指数级，但排序加 break 后，大于 remain 的分支提前结束，递归深度最多 target 除以最小候选值 " + Math.min.apply(null, arr) + "。",
      codeLines: { py: [clampLine(lineOf(TRACE_PY, "candidates.sort"), PY_TOTAL)], js: [clampLine(lineOf(TRACE_JS, "candidates.sort"), JS_TOTAL)] },
      variables: [{ name: "访问节点", value: String(visited), changed: false }],
      visual: treeVisual(nodes.slice(), panel([], target, 0)),
    }),
  ];

  let k = 0;
  while (steps.length < 15) {
    const frame = closers[k % closers.length](k);
    frame.stepIndex = steps.length;
    steps.push(frame);
    k += 1;
  }

  return steps;
}

/* ------------------------------ contrast：不排序不剪枝 ------------------------------ */

function contrastGenerateSteps(data) {
  const arr = data.candidates.slice();
  const target = data.target;
  const steps = [];
  const answers = [];
  const path = [];
  let visited = 0;

  const push = (frame) => {
    if (steps.length >= MAX_STEPS || steps.length >= SIDE_BUDGET) return false;
    frame.stepIndex = steps.length;
    steps.push(frame);
    return true;
  };

  const addFrame = (title, description, codeLines, variables, remain) => {
    push({
      title,
      description,
      codeLines,
      variables,
      visual: remainVisual(arr, path.slice(), remain, path.length, -1),
      invariant: "不变量：path 之和 = " + (target - remain) + "，但没有排序与 break，顺序不同会被当成不同答案。",
    });
  };

  addFrame(
    "对照：不排序、不 break",
    "候选保持原顺序 [" + arr.join(", ") + "]，remain = " + target + "；每次从所有候选里挑，能减就减，减成负数才跳过，因此同一个组合会以多种顺序被重复找到。",
    {
      py: [clampLine(lineOf(CONTRAST_PY, "def combination_sum_naive"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "dfs(target, [])"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "function combinationSumNaive"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "dfs(target, [])"), JS_SIDE)],
    },
    [
      { name: "remain", value: String(target), changed: true },
      { name: "候选顺序", value: arr.join(","), changed: true },
    ],
    target
  );

  const dfs = (remain) => {
    if (visited >= NODE_CAP) return;
    visited += 1;
    for (const cand of arr) {
      if (steps.length >= SIDE_BUDGET - 2 || visited >= NODE_CAP) return;
      const next = remain - cand;
      if (next < 0) {
        push({
          title: "浪费：remain " + remain + " − " + cand + " = " + next,
          description:
            "从 remain = " + remain + " 尝试候选 " + cand + " 得到 " + next + "，已经为负只能跳过；但因为没有排序，后面可能还有更小的候选，无法像剪枝版那样直接 break。",
          codeLines: {
            py: [clampLine(lineOf(CONTRAST_PY, "if nxt < 0"), PY_SIDE)],
            js: [clampLine(lineOf(CONTRAST_JS, "if (next < 0)"), JS_SIDE)],
          },
          variables: [
            { name: "cand", value: String(cand), changed: true },
            { name: "next", value: String(next), changed: true },
          ],
          visual: remainVisual(arr, path.concat([next]), remain, path.length + 1, -1),
        });
        continue;
      }
      path.push(cand);
      if (next === 0) {
        answers.push(path.slice());
        push({
          title: "答案 " + answers.length + "：" + path.join("+"),
          description:
            "remain 减到 0，路径 " + path.join(" + ") + " 是一个解；但因为顺序自由，它稍后还会以别的排列形式再次出现，答案需要额外去重。",
          codeLines: {
            py: [clampLine(lineOf(CONTRAST_PY, "if remain == 0"), PY_SIDE)],
            js: [clampLine(lineOf(CONTRAST_JS, "if (remain === 0)"), JS_SIDE)],
          },
          variables: [
            { name: "答案数", value: String(answers.length), changed: true },
            { name: "路径", value: path.join("+"), changed: true },
          ],
          visual: remainVisual(arr, path.slice(), 0, path.length, -1),
          quizPrompt:
            answers.length === 1
              ? {
                  question: "不限定 startIndex 时，[2,2,3] 与 [2,3,2] 会被算成几个答案？",
                  options: ["两个（重复计数）", "一个（自动去重）", "零个"],
                  answerIndex: 0,
                  explanation: "没有 startIndex 约束，顺序不同就是不同路径，必须额外去重。",
                }
              : undefined,
        });
      } else {
        addFrame(
          "选择 " + cand + "：remain " + remain + " → " + next,
          "路径变成 " + path.join("+") + "，remain = " + next + "；注意下一层仍然遍历全部 " + arr.length + " 个候选，而不是从 " + cand + " 之后开始。",
          {
            py: [clampLine(lineOf(CONTRAST_PY, "path.append(cand)"), PY_SIDE), clampLine(lineOf(CONTRAST_PY, "dfs(nxt, path)"), PY_SIDE)],
            js: [clampLine(lineOf(CONTRAST_JS, "path.push(cand)"), JS_SIDE), clampLine(lineOf(CONTRAST_JS, "dfs(next, path)"), JS_SIDE)],
          },
          [
            { name: "cand", value: String(cand), changed: true },
            { name: "remain", value: String(next), changed: true },
          ],
          next
        );
        dfs(next);
      }
      path.pop();
    }
  };

  dfs(target);

  push({
    title: "对照结束：答案 " + answers.length + " 个（含重复）",
    description:
      "不剪枝版本访问了 " + visited + " 个节点，得到 " + answers.length + " 条路径：" + (answers.length ? answers.map((a) => a.join("+")).join("；") : "（无解）") + "；其中很多只是顺序不同，去重后才与剪枝版一致。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "return result"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "return result"), JS_SIDE)],
    },
    variables: [
      { name: "路径数", value: String(answers.length), changed: true },
      { name: "访问节点", value: String(visited), changed: true },
    ],
    visual: remainVisual(arr, [], target, 0, -1),
  });

  push({
    title: "差别在哪",
    description:
      "剪枝版排序 + startIndex + break，每个组合只出现一次；对照版不排序、不限制 start，路径数更多还要去重。target = " + target + " 时，剪枝版访问节点远少于 " + visited + "。",
    codeLines: {
      py: [clampLine(lineOf(CONTRAST_PY, "for cand in candidates"), PY_SIDE)],
      js: [clampLine(lineOf(CONTRAST_JS, "for (const cand of candidates)"), JS_SIDE)],
    },
    variables: [{ name: "时间复杂度", value: "指数级", changed: false }],
    visual: remainVisual(arr, [], target, 0, -1),
  });

  const sideClosers = [
    (k) => ({
      title: "不变量回顾 " + (k + 1),
      description:
        "每帧都满足 path 之和 + remain = target " + target + "；不排序时路径顺序任意，所以同一个组合可能以 " + Math.max(1, path.length) + " 种以上排列出现，必须去重。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "path.pop"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "path.pop"), JS_SIDE)],
      },
      variables: [{ name: "重复来源", value: "顺序自由", changed: false }],
      visual: remainVisual(arr, [], target, 0, -1),
    }),
    (k) => ({
      title: "剪枝收益 " + (k + 1),
      description:
        "对照版访问了 " + visited + " 个节点；剪枝版靠升序 break 与 startIndex 双重限制，路径数直接等于组合数，去重成本为 0，这就是排序的价值。",
      codeLines: {
        py: [clampLine(lineOf(CONTRAST_PY, "for cand in candidates"), PY_SIDE)],
        js: [clampLine(lineOf(CONTRAST_JS, "for (const cand of candidates)"), JS_SIDE)],
      },
      variables: [
        { name: "访问节点", value: String(visited), changed: false },
        { name: "需要去重", value: "是", changed: false },
      ],
      visual: remainVisual(arr, [], target, 0, -1),
    }),
  ];
  let ck = 0;
  while (steps.length < 8) {
    const frame = sideClosers[ck % sideClosers.length](ck);
    frame.stepIndex = steps.length;
    steps.push(frame);
    ck += 1;
  }

  return steps;
}

/* ------------------------------ PROBLEM_DATA ------------------------------ */

const PROBLEM_DATA = {
  id: "lc0039",
  number: 39,
  order: 58,
  title: "组合总和",
  difficulty: "中等",
  categoryId: "backtracking",
  estimatedTime: "30~50 分钟",
  signals: ["和为 target", "可重复选", "startIndex 不回头", "remain 剪枝"],
  tags: ["回溯", "剪枝", "组合"],
  relatedTopicIds: ["14-backtracking"],
  primaryVisualizer: "tree",
  secondaryVisualizers: ["line-chart"],
  sceneCount: 2,
  hrefRoot: "hot100/problem.html?id=lc0039",
  hrefHot: "problem.html?id=lc0039",
  dataFile: "hot100/data/lc0039.js",
  oneLiner: "remain 是背包剩余容量，升序后一旦候选超过 remain 就整段剪掉。",

  statement: {
    descriptionHtml:
      "<p>通俗重述：给你一组互不相同的正整数 candidates 和一个目标 target，请找出所有“和为 target”的组合。同一个数字可以被选<b>任意多次</b>，但组合之间不计顺序（[2,2,3] 与 [2,3,2] 视为同一个）。</p><p>例如 candidates=[2,3,6,7]、target=7，答案是 [2,2,3] 与 [7]。关键直觉：把 target 看成一个还剩多少的背包，每选一个数就减掉它；减到 0 就是答案，减成负数就说明这条路走不通。把候选升序排序后，一旦当前数比剩余还大，后面的数只会更大，可以整段剪掉。</p>",
    examples: [
      {
        input: "2,3,6,7 | 7",
        output: "[[2,2,3],[7]]",
        explanation: "2+2+3=7 且 7=7；6 虽然小于 7，但选 6 后只剩 1，没有任何候选 ≤1，分支被剪掉。",
      },
      {
        input: "2 | 1",
        output: "[]",
        explanation: "2 已经大于 target 1，根节点的第一个分支就被剪枝，答案为空。",
      },
    ],
    constraints: [
      "1 ≤ candidates.length ≤ 6（教学演示上限）：候选越多，每层分支越多。",
      "candidates 中元素互不相同：避免同一组合因重复值出现多次。",
      "1 ≤ candidates[i] ≤ 30 且 1 ≤ target ≤ 30：remain 只会减小到 0 或负数，深度有界。",
      "同一个数可以重复使用：下一层的 start 是 i 而不是 i+1，这是本题与“每个数用一次”组合题的关键区别。",
    ],
    terms: [
      "组合：不计顺序的一组数，[2,2,3] 与 [2,3,2] 相同。",
      "remain：target 减去已选数之后剩下的部分。",
      "剪枝：提前判断某分支不可能产生答案，从而不再展开。",
      "startIndex：本层允许选择的最小下标，保证路径非降序。",
    ],
  },

  hints: [
    "<p><strong>第 1 层 · 识别题型：</strong>要求“列出所有和为 target 的组合”，答案数量不定，且同一个数可重复使用，这是带回溯的组合搜索，参数除了路径还需要 remain 与 startIndex。</p>",
    "<p><strong>第 2 层 · 找不变量：</strong>任意时刻 path 之和 + remain = target，且 path 非降序；前者保证减到 0 就是答案，后者保证同一组合只出现一次。</p>",
    "<p><strong>第 3 层 · 选数据结构：</strong>先把候选排序，递归时从 start 循环；remain 用整数维护，选了就减、撤销就加；一旦 cand &gt; remain 立刻 break。</p>",
  ],

  analogyHtml:
    "<p>生活类比：用固定面额的硬币凑出 7 元。你手里只有 2、3、6、7 元，硬币可以重复使用。每放一枚就看看还差多少：差 0 就成功，差成负数就说明这枚放多了，后面的硬币更大更没戏，直接换思路。</p><ul><li>remain = 还差多少钱。</li><li>startIndex = 不回头，避免 2+3 和 3+2 记两次。</li><li>升序 + break = 面额已经超过欠款，后面的硬币更大，全部跳过。</li></ul><p>配合第 1 张交互图的“remain 徽章与红色剪枝节点”一起看，能直观看到哪些分支被省掉。</p>",

  bruteVsOptimalHtml:
    "<div class=\"compare-grid\"><div class=\"compare-card is-bad\"><div class=\"compare-title\">✗ 暴力：不排序不限制顺序</div><div class=\"compare-body\"><ul><li>每层遍历全部候选，同一个组合以多种排列重复出现。</li><li>不能提前停止，候选超过 remain 时还要继续试。</li><li>最后还要哈希去重，代码更长。</li></ul><div class=\"compare-highlight\">冗余来源：顺序不同被当成不同路径，且负分支没有提前结束。</div></div><div class=\"compare-card is-good\"><div class=\"compare-title\">✓ 排序 + startIndex + break</div><div class=\"compare-body\"><ul><li>startIndex 保证路径非降序，每个组合只出现一次。</li><li>排序后 cand &gt; remain 直接 break。</li><li>remain 一个整数就能记录状态，无需额外去重。</li></ul><div class=\"compare-highlight\">优化依据：用下标单调性消灭重复，用有序性消灭无效分支。</div></div></div>",

  insightHtml:
    "<p>核心思想：把搜索看成“往背包里放数”。状态是 (start, remain, path)：start 限制本层最小下标，remain 是还能放多少，path 是已放清单。</p><p>转移：从 i = start 到末尾依次选 cand = candidates[i]；若 cand &gt; remain 立即 break；否则放入 cand，递归 (i, remain-cand)，返回后弹出撤销。</p><p>为什么正确：任何合法组合排序后都是非降序，因此必然对应唯一一条 startIndex 单调的路径；反过来，路径中元素之和恰好为 target 时就是合法组合。break 只丢弃不可能的分支，因为它们的最小元素都大于 remain。</p>",

  proofHtml:
    "<p>初始化：remain=target、path 为空，和为目标值，不变量成立。</p><p>保持：每选一个 cand，path 增加 cand、remain 减少 cand，两者之和仍为 target；下一层 start=i 保证后续元素不小于 cand，路径保持非降序。若 cand &gt; remain，则该分支及之后更大的候选都不可能凑出 target，break 不会误删答案。</p><p>终止：remain=0 时收下答案；remain&gt;0 且没有候选可选时自然返回。每条合法组合都被唯一一条路径生成，且每条被收集的路径都合法，所以答案不重不漏。</p>",

  walkthroughHtml:
    "<ol><li>候选排序 [2,3,6,7]，target=7，根节点 remain=7、start=0。</li><li>选 2：remain=5，start 仍为 0（可重复）。</li><li>再选 2：remain=3；再选 2：remain=1。</li><li>在 remain=1 时，候选 2 &gt; 1，红色剪枝并 break。</li><li>回到 remain=3 的节点选 3：remain=0，收下 [2,2,3]。</li><li>回到根节点选 7：remain=0，收下 [7]。</li><li>其余分支（如 6）都会被剪掉：选 6 后 remain=1，没有候选 ≤1。</li><li>最终答案 2 个，与排序和 break 的剪枝效果一致。</li></ol>",

  complexity: {
    time: "指数级，最坏 O(n^(T/m))，m 为最小候选值",
    space: "O(T / m)（递归深度 + path）",
    best: "候选都很大时很快剪空",
    worst: "候选全是 1 附近的小数时最长",
    amortized: "每条合法组合平均 O(T/m) 层",
    reason: "每层至少选一个正数，深度最多 T/m；分支数受 remain 与 break 共同限制，最坏是指数级但远小于无剪枝。",
    prerequisites: ["回溯", "排序", "剪枝"],
    signals: ["和为 target", "可重复选", "remain 剪枝"],
  },

  figures: [
    {
      id: "fig-39-remain-prune",
      title: "remain 徽章与排序剪枝",
      instruction: "切换两个视角并点击热点：先看 remain 如何沿路径递减，再看排序为什么能让 break 成立。",
      caption: "以 candidates=[2,3,6,7]、target=7 为例：remain=1 时 2 已被剪掉。",
      svgModes: [
        {
          id: "mode-remain",
          label: "remain 沿路径递减",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="remain 递减路径">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">路径 2 → 2 → 2 时 remain 从 7 降到 1</text>
  <g data-hotspot="f1-root" tabindex="0" role="button">
    <rect x="60" y="76" width="120" height="56" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="2"/>
    <text x="120" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">remain 7</text>
    <text x="120" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">target</text>
  </g>
  <g data-hotspot="f1-take" tabindex="0" role="button">
    <rect x="220" y="76" width="120" height="56" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="2"/>
    <text x="280" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">remain 5</text>
    <text x="280" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">减 2</text>
  </g>
  <g data-hotspot="f1-prune" tabindex="0" role="button">
    <rect x="380" y="76" width="140" height="56" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="2"/>
    <text x="450" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">remain 1 ✗</text>
    <text x="450" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">2 &gt; 1 剪枝</text>
  </g>
  <g data-hotspot="f1-answer" tabindex="0" role="button">
    <rect x="560" y="76" width="140" height="56" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="2"/>
    <text x="630" y="100" text-anchor="middle" font-size="13" fill="var(--text-primary)">remain 0 ✓</text>
    <text x="630" y="120" text-anchor="middle" font-size="11" fill="var(--text-secondary)">[2,2,3]</text>
  </g>
  <g data-hotspot="f1-repeat" tabindex="0" role="button">
    <rect x="60" y="170" width="640" height="140" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="200" text-anchor="middle" font-size="13" fill="var(--text-primary)">同一个 2 可以反复选：下一层 start 仍是 i</text>
    <text x="380" y="228" text-anchor="middle" font-size="12" fill="var(--text-secondary)">path 之和 + remain 恒等于 7</text>
    <text x="380" y="254" text-anchor="middle" font-size="12" fill="var(--text-secondary)">若写成 start = i + 1，[2,2,3] 会被漏掉</text>
    <text x="380" y="280" text-anchor="middle" font-size="12" fill="var(--text-secondary)">每选一次 remain 至少减 1，深度最多 7 层</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-root",
              title: "根：remain 7",
              detail:
                "根节点的 remain 等于 target 7，路径为空；它是整棵搜索树的起点，所有候选 2、3、6、7 都从这一层开始尝试，第一个能选的是最小的 2。",
            },
            {
              id: "f1-take",
              title: "选 2 后 remain 5",
              detail:
                "选择一个 2 后 remain 从 7 变成 5，路径记为 [2]；下一层的 start 仍然是 0，所以还能继续选 2，这正是“元素可重复使用”的体现，也是本题与普通子集枚举最大的不同。",
            },
            {
              id: "f1-prune",
              title: "红色剪枝节点",
              detail:
                "路径 [2,2,2] 使 remain 只剩 1，而当前候选 2 已经大于 1；由于候选升序，后面 3、6、7 只会更大，所以整个分支被 break 掉，节点标红，这是排序带来的收益。",
            },
            {
              id: "f1-answer",
              title: "绿色答案",
              detail:
                "当 remain 恰好减到 0，路径和就是 target，收下 [2,2,3]；答案节点不再展开，因为候选都是正数，再选只会变成负数，收完就回溯到上层继续尝试其他候选。",
            },
            {
              id: "f1-repeat",
              title: "可重复选的含义",
              detail:
                "递归调用传的是 i 而不是 i+1：选完下标 i 的数后，本层还可以再选它；这既允许 [2,2,2] 这样的路径，也要求靠 remain 和剪枝控制深度，否则会无限递归。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "未剪枝：remain 1 仍继续",
              afterLabel: "剪枝：2 > 1 立即 break",
              sliderLabel: "拖动滑杆对比剪枝前后展开的分支",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"未剪枝\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">remain 1 时继续试 2、3、6、7</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">全部减成负数，白走 4 条分支</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"剪枝\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">2 &gt; 1，直接 break</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">后面 3、6、7 更大，全部省掉</text></svg>",
            },
          ],
        },
        {
          id: "mode-sorted",
          label: "排序：break 的依据",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="排序与 break">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">candidates = [2, 3, 6, 7]，remain = 1</text>
  <g data-hotspot="f1-sorted" tabindex="0" role="button">
    <rect x="60" y="80" width="640" height="60" rx="10" fill="var(--algo-idle-bg)" stroke="var(--algo-idle-border)" stroke-width="1.5"/>
    <text x="380" y="112" text-anchor="middle" font-size="14" fill="var(--text-primary)">2　3　6　7　（升序）</text>
    <text x="380" y="132" text-anchor="middle" font-size="11" fill="var(--text-secondary)">每个数不小于左边，这就是单调性</text>
  </g>
  <g data-hotspot="f1-break" tabindex="0" role="button">
    <rect x="60" y="160" width="420" height="56" rx="10" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="270" y="184" text-anchor="middle" font-size="13" fill="var(--text-primary)">第一个 2 &gt; remain 1，break</text>
    <text x="270" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">后面的 3、6、7 必然也 &gt; 1</text>
  </g>
  <g data-hotspot="f1-no-start" tabindex="0" role="button">
    <rect x="500" y="160" width="200" height="56" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="600" y="184" text-anchor="middle" font-size="13" fill="var(--text-primary)">若没排序</text>
    <text x="600" y="204" text-anchor="middle" font-size="11" fill="var(--text-secondary)">不能 break，只能 continue</text>
  </g>
  <g data-hotspot="f1-cost" tabindex="0" role="button">
    <rect x="60" y="244" width="640" height="70" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="270" text-anchor="middle" font-size="13" fill="var(--text-primary)">排序 O(k log k) 只做一次，换来整段剪枝</text>
    <text x="380" y="296" text-anchor="middle" font-size="12" fill="var(--text-secondary)">remain 越小，break 越早，省下的分支越多</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f1-sorted",
              title: "升序数组",
              detail:
                "排序后 [2,3,6,7] 从左到右单调不减，左边永远不大于右边；这个性质是 break 的唯一依据，也是组合去重之外排序带来的第二个好处。",
            },
            {
              id: "f1-break",
              title: "break 的位置",
              detail:
                "循环里第一个满足 cand > remain 的位置直接 break，而不是 continue：因为右边所有元素都 ≥ cand，全部不满足，continue 只会白跑，所以 break 比 continue 更彻底。",
            },
            {
              id: "f1-no-start",
              title: "不排序会怎样",
              detail:
                "若候选是 [7,2,6,3]，遇到 7 > 1 时不能 break，因为后面还有 2 可能 ≤1；只能 continue 逐个判断并跳过，分支数和判断次数都会变多，剪枝效果也差很多。",
            },
            {
              id: "f1-cost",
              title: "排序的代价",
              detail:
                "排序只需 O(k log k) 一次，k 最多 6，几乎免费；但每次剪枝能省掉一整段子树，remain 越小时收益越明显，是典型的以一次排序换指数级剪枝。",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "before-after-slider"],
    },
    {
      id: "fig-39-start-dup",
      title: "startIndex：不回头与去重",
      instruction: "切换视角并点击热点：看 startIndex 如何让每个组合只出现一次，以及去掉它之后会多出多少重复答案。",
      caption: "capsule：以 [2,2,3] 为例；去掉 startIndex 会出现 2+3+2、3+2+2 等排列。",
      svgModes: [
        {
          id: "mode-start",
          label: "有 startIndex：路径非降序",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="startIndex 路径">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">答案 2+2+3 的生成过程：start 单调不减</text>
  <g data-hotspot="f2-start0" tabindex="0" role="button">
    <rect x="60" y="80" width="180" height="60" rx="10" fill="var(--algo-active-bg)" stroke="var(--algo-active-border)" stroke-width="1.5"/>
    <text x="150" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">start = 0</text>
    <text x="150" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">选 2（下标 0）</text>
  </g>
  <g data-hotspot="f2-start0b" tabindex="0" role="button">
    <rect x="260" y="80" width="180" height="60" rx="10" fill="var(--algo-swap-bg)" stroke="var(--algo-swap-border)" stroke-width="1.5"/>
    <text x="350" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">start = 0</text>
    <text x="350" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">再选 2（可重复）</text>
  </g>
  <g data-hotspot="f2-start1" tabindex="0" role="button">
    <rect x="460" y="80" width="240" height="60" rx="10" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="580" y="106" text-anchor="middle" font-size="13" fill="var(--text-primary)">start = 1</text>
    <text x="580" y="126" text-anchor="middle" font-size="11" fill="var(--text-secondary)">只能从 3 开始，得 3</text>
  </g>
  <g data-hotspot="f2-why" tabindex="0" role="button">
    <rect x="60" y="176" width="640" height="136" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="204" text-anchor="middle" font-size="13" fill="var(--text-primary)">为什么不会重复</text>
    <text x="380" y="232" text-anchor="middle" font-size="12" fill="var(--text-secondary)">路径中的下标单调不减，[2,2,3] 只能按下标 0,0,1 生成</text>
    <text x="380" y="258" text-anchor="middle" font-size="12" fill="var(--text-secondary)">[2,3,2] 需要下标 0,1,0，先大后小，被 start 规则禁止</text>
    <text x="380" y="284" text-anchor="middle" font-size="12" fill="var(--text-secondary)">所以同一个组合恰好对应一条路径</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-start0",
              title: "第一次 start=0",
              detail:
                "根节点 start=0，可以从下标 0 的 2 开始；选择后下一层传入的是 i=0，而不是 i+1，所以 2 仍然可用，这是可重复选择的关键。",
            },
            {
              id: "f2-start0b",
              title: "第二次仍 start=0",
              detail:
                "再次选 2 后路径是 [2,2]，start 依然是 0；只要 remain 还够，就能一直选同一个数，直到 remain 不够或减到 0 为止，这正是可重复选择的含义。",
            },
            {
              id: "f2-start1",
              title: "换 3 时 start=1",
              detail:
                "当循环走到下标 1 的 3，之后的 start 就是 1，下一层不会再回头选下标 0 的 2；这保证路径下标单调不减，从结构上消灭重复排列。",
            },
            {
              id: "f2-why",
              title: "无重复的证明直觉",
              detail:
                "任意组合排序后都是非降序，对应唯一一组非降下标；startIndex 恰好只允许非降下标，所以每个组合恰好一条路径，不需要事后去重。",
            },
          ],
          beforeAfter: [
            {
              beforeLabel: "无 startIndex：3 种排列",
              afterLabel: "有 startIndex：1 条路径",
              sliderLabel: "拖动滑杆对比去重前后",
              beforeMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"无 startIndex\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">2+2+3、2+3+2、3+2+2</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">3 条路径，需要哈希去重</text></svg>",
              afterMarkup:
                "<svg viewBox=\"0 0 760 360\" role=\"img\" aria-label=\"有 startIndex\"><rect x=\"20\" y=\"18\" width=\"720\" height=\"324\" rx=\"14\" fill=\"var(--bg-subtle)\" stroke=\"var(--border-color)\"/><text x=\"380\" y=\"150\" text-anchor=\"middle\" font-size=\"16\" fill=\"var(--text-primary)\">只剩 2+2+3 一条路径</text><text x=\"380\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"var(--text-secondary)\">下标非降，天然不重复</text></svg>",
            },
          ],
        },
        {
          id: "mode-dup",
          label: "去掉 startIndex：重复爆炸",
          svgMarkup: `<svg viewBox="0 0 760 360" role="img" aria-label="重复排列">
  <rect x="20" y="18" width="720" height="324" rx="14" fill="var(--bg-subtle)" stroke="var(--border-color)" stroke-width="1.5"/>
  <text x="380" y="46" text-anchor="middle" font-size="14" fill="var(--text-primary)">不限制 start 时，同一组合的 3 种排列都会出现</text>
  <g data-hotspot="f2-perm1" tabindex="0" role="button">
    <rect x="60" y="76" width="640" height="44" rx="8" fill="var(--algo-done-bg)" stroke="var(--algo-done-border)" stroke-width="1.5"/>
    <text x="380" y="104" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 + 2 + 3 = 7　（下标 0,0,1）</text>
  </g>
  <g data-hotspot="f2-perm2" tabindex="0" role="button">
    <rect x="60" y="132" width="640" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="160" text-anchor="middle" font-size="13" fill="var(--text-primary)">2 + 3 + 2 = 7　（下标 0,1,0）重复！</text>
  </g>
  <g data-hotspot="f2-perm3" tabindex="0" role="button">
    <rect x="60" y="188" width="640" height="44" rx="8" fill="var(--algo-error-bg)" stroke="var(--algo-error-border)" stroke-width="1.5"/>
    <text x="380" y="216" text-anchor="middle" font-size="13" fill="var(--text-primary)">3 + 2 + 2 = 7　（下标 1,0,0）重复！</text>
  </g>
  <g data-hotspot="f2-dedup" tabindex="0" role="button">
    <rect x="60" y="252" width="640" height="60" rx="10" fill="var(--algo-window-fill)" stroke="var(--algo-window-stroke)" stroke-width="1.5"/>
    <text x="380" y="278" text-anchor="middle" font-size="13" fill="var(--text-primary)">3 条路径 → 去重后只剩 1 个答案</text>
    <text x="380" y="300" text-anchor="middle" font-size="11" fill="var(--text-secondary)">startIndex 从源头避免重复，比事后去重更省</text>
  </g>
</svg>`,
          hotspots: [
            {
              id: "f2-perm1",
              title: "规范顺序",
              detail:
                "2+2+3 的下标是 0,0,1，单调不减，是 startIndex 允许的唯一规范形式；其他排列都违反了非降序，因此被自然排除，这也是唯一合法的下标序列。",
            },
            {
              id: "f2-perm2",
              title: "重复排列 2+3+2",
              detail:
                "下标 0,1,0 先变大再变小，startIndex 规则不允许回头选 0，所以这条路径根本不会出现；没有 startIndex 时它会被当成新答案，于是同一组合被计数多次。",
            },
            {
              id: "f2-perm3",
              title: "重复排列 3+2+2",
              detail:
                "下标 1,0,0 同样不是非降序；三种排列本质是同一组合，事后用哈希去重需要额外空间，而 startIndex 在生成时就避免了它们。",
            },
            {
              id: "f2-dedup",
              title: "源头去重 vs 事后去重",
              detail:
                "startIndex 让路径与组合一一对应，复杂度直接减少到组合数的规模；事后去重不仅要先生成全部排列，还要存哈希表，时间和空间都更差。",
            },
          ],
        },
      ],
      interactions: ["hotspot-click", "mode-switch", "jump-to-frame"],
      frameLinks: {
        "f2-why": { sceneId: "scene-trace-combine", frame: 2 },
      },
    },
  ],

  scenes: [
    {
      id: "scene-trace-combine",
      title: "主解法 trace：remain 剪枝搜索",
      kind: "trace",
      visualizerType: "tree",
      summary:
        "该场景用决策树逐帧演示排序后的组合搜索：remain 递减、startIndex 控制重复、超过 remain 的候选立刻标红 break。与对照场景的不排序枚举相比，它每个组合只出现一次，并在第一个答案和第一次剪枝处提出预测问题。",
      presets: [
        { label: "常规：2,3,6,7 | 7", value: "2,3,6,7 | 7", explanation: "两个答案 [2,2,3] 与 [7]，还能看到 6 被剪枝。" },
        { label: "边界：2 | 1", value: "2 | 1", explanation: "最小候选都大于 target，根节点立即剪枝，答案为空。" },
        { label: "反直觉：7,6,2 | 7", value: "7,6,2 | 7", explanation: "输入乱序，排序后才具备 break 的条件。" },
      ],
      inputHint: {
        hint: "输入格式：候选数用逗号分隔，竖线后写目标值，例如：2,3,6,7 | 7",
        placeholder: "例如: 2,3,6,7 | 7",
        example: "2,3,6,7 | 7",
        limits: "1~6 个互不相同的候选数（1~30），目标值 1~30；缺少竖线、非正整数、重复候选、超长输入都会返回温和错误。",
      },
      parseInput: parseLc0039Input,
      code: { py: TRACE_PY, js: TRACE_JS },
      lineNotes: {
        py: {
          "2": "排序是 break 剪枝的前提。",
          "5": "start 控制不回头，remain 是剩余目标。",
          "6": "remain 为 0 即完整答案。",
          "7": "复制路径后收下。",
          "10": "取当前候选。",
          "11": "超过 remain 直接 break。",
          "13": "放入候选。",
          "14": "下一层传 i，允许重复。",
          "15": "撤销。",
        },
        js: {
          "2": "升序排序。",
          "5": "递归参数。",
          "6": "答案条件。",
          "7": "收答案。",
          "11": "当前候选。",
          "12": "剪枝出口。",
          "13": "放入。",
          "14": "传 i 允许重复。",
          "15": "撤销。",
        },
      },
      generateSteps: traceGenerateSteps,
      invariantText: "不变量：path 之和 + remain = target，且 path 非降序。",
      quizPromptCount: 2,
      ariaLabel: "组合总和动画舞台：决策树节点带 remain 徽章，剪枝节点标红。",
    },
    {
      id: "scene-contrast-naive",
      title: "对照：不排序不剪枝",
      kind: "contrast",
      visualizerType: "line-chart",
      summary:
        "该场景用折线图记录路径上的 remain 变化：不排序、不限制 start，只要不为负就继续，因此同一组合会以多种顺序重复出现。它与 trace 的剪枝搜索形成对照，直观说明排序、startIndex 与 break 各自省掉了什么。",
      presets: [
        { label: "常规：2,3,6,7 | 7", value: "2,3,6,7 | 7", explanation: "路径重复出现，答案数明显多于剪枝版。" },
        { label: "边界：2 | 1", value: "2 | 1", explanation: "一次尝试就变负，几乎立刻结束。" },
        { label: "反直觉：7,6,2 | 7", value: "7,6,2 | 7", explanation: "未排序时负数分支后还要继续，折线来回震荡。" },
      ],
      inputHint: {
        hint: "输入格式：候选数用逗号分隔，竖线后写目标值。",
        placeholder: "例如: 2,3,6,7 | 7",
        example: "2,3,6,7 | 7",
        limits: "候选数 1~30 且互不相同，目标值 1~30；非法输入返回 ok:false。",
      },
      parseInput: parseLc0039Input,
      code: { py: CONTRAST_PY, js: CONTRAST_JS },
      lineNotes: {
        py: {
          "3": "结果容器。",
          "5": "没有 start 参数，顺序自由。",
          "6": "减到 0 即答案。",
          "9": "遍历全部候选。",
          "10": "先算剩余。",
          "11": "为负才跳过，无法 break。",
          "13": "放入并递归。",
          "14": "没有下标限制。",
        },
        js: {
          "3": "结果数组。",
          "4": "递归函数。",
          "5": "答案条件。",
          "8": "遍历全部候选。",
          "9": "剩余值。",
          "10": "负数才跳过。",
          "11": "放入。",
          "12": "递归。",
          "13": "撤销。",
        },
      },
      generateSteps: contrastGenerateSteps,
      invariantText: "不变量：path 之和 + remain = target，但路径顺序不受限制。",
      quizPromptCount: 1,
      ariaLabel: "不剪枝对照动画舞台：折线记录 remain，重复路径与浪费分支可辨。",
    },
  ],

  pitfalls: [
    {
      title: "下一层传 i + 1，漏掉重复选择",
      badHtml: "<p>错误做法：<code>dfs(i + 1, remain - cand, path)</code>，每个数最多用一次。</p>",
      goodHtml: "<p>正确做法：<code>dfs(i, remain - cand, path)</code>，本下标还可再选。</p>",
      badCode: "path.append(cand)\ndfs(i + 1, remain - cand, path)",
      goodCode: "path.append(cand)\ndfs(i, remain - cand, path)",
      why: "本题允许重复使用同一个数；传 i+1 会漏掉 [2,2,3] 这类答案，变成“每个数用一次”的组合题。",
    },
    {
      title: "用 continue 代替 break",
      badHtml: "<p>错误做法：cand &gt; remain 时 continue，继续检查更大的候选。</p>",
      goodHtml: "<p>正确做法：排序后直接 break。</p>",
      badCode: "if cand > remain:\n    continue",
      goodCode: "if cand > remain:\n    break",
      why: "升序数组中后面的候选只会更大，continue 白白多跑一轮，剪枝效果大打折扣。",
    },
    {
      title: "不排序却直接 break",
      badHtml: "<p>错误做法：没排序就 if cand &gt; remain: break。</p>",
      goodHtml: "<p>正确做法：先 sort，再 break；否则只能 continue。</p>",
      badCode: "for cand in candidates:\n    if cand > remain:\n        break  # 后面可能有更小的数！",
      goodCode: "candidates.sort()\nfor cand in candidates:\n    if cand > remain:\n        break",
      why: "break 依赖单调性；未排序时后面的候选可能更小，直接 break 会漏掉合法答案。",
    },
  ],

  interview: [
    {
      question: "如果每个数最多用一次，代码要改哪里？",
      answer:
        "把递归参数从 i 改成 i+1，并跳过同层相邻的重复值（排序后 nums[i] == nums[i-1] 时 continue），这就是组合总和 II 的标准写法。",
      followUp: "为什么去重必须在排序之后？",
    },
    {
      question: "如何求出最少的组合个数而不是全部组合？",
      answer:
        "改用完全背包：dp[x] 表示凑出 x 的最少个数，dp[x] = min(dp[x - c] + 1)，时间 O(target × k)。它不需要枚举所有组合，是同一问题的优化版本。",
      followUp: "为什么背包写法不会重复计数？",
    },
    {
      question: "为什么要先排序再搜索？",
      answer:
        "排序带来两个好处：一是同层循环可以用 break 提前结束，二是相同值相邻便于去重；排序 O(k log k) 只做一次，k 最多 6，却能让后面指数级的搜索大幅缩小。",
      followUp: "如果候选数已经有序，这段排序还有必要吗？",
    },
  ],

  quiz: [
    {
      question: "本题递归时下一层的 start 应传？",
      options: ["i（允许重复）", "i + 1（每个用一次）", "0（重新开始）"],
      answerIndex: 0,
      explanation: "题目允许同一个候选数重复使用，所以传 i。",
    },
    {
      question: "排序后 cand > remain 时应该？",
      options: ["break", "continue", "把 cand 加到 remain"],
      answerIndex: 0,
      explanation: "后面的候选只会更大，全部不可能，直接 break。",
    },
    {
      question: "path 之和与 remain 的关系是？",
      options: ["path 之和 + remain = target", "path 之和 = remain", "path 之和 - remain = target"],
      answerIndex: 0,
      explanation: "每选一个数就同时增加 path、减少 remain，总和不变。",
    },
    {
      question: "不限制 startIndex 会导致？",
      options: ["同一组合以多种排列重复出现", "答案变少", "无法终止"],
      answerIndex: 0,
      explanation: "2+3+2 与 2+2+3 都会被生成，需要额外去重。",
    },
  ],

  relatedProblems: [
    { id: "lc0078", reason: "同为决策树回溯：子集每层二选一，本题每层从 start 起选并可重复。" },
    { id: "lc0017", reason: "都是按层扩展路径的定长或变长回溯，可用同一套 path + 撤销骨架。" },
    { id: "lc0022", reason: "括号生成靠计数剪枝，本题靠 remain 剪枝，思路都是“不可能的分支不展开”。" },
  ],
  relatedTopicIds: ["14-backtracking"],
};

export default PROBLEM_DATA;
