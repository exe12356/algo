/* ==========================================================================
   validate-hot100.cjs — LeetCode Hot 100 全量静态校验（Node CommonJS）
   运行时从仓库根目录加载 catalog / manifest / 100 个数据模块并逐项校验。
   - 纯 ESM 模块通过"系统临时目录 + package.json(type:module)"沙箱动态导入，
     不污染工作区；相对导入在此沙箱内仍可解析。
   - 全程不使用顶层 await，保证 `node --check validate-hot100.cjs` 通过。
   ========================================================================== */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { pathToFileURL } = require("node:url");

const ROOT = __dirname;
const CATALOG_REL = "shared/js/hot100-catalog.js";
const MANIFEST_REL = "hot100/data/manifest.js";

/** visualizers/index.js 中注册的 13 个规范类型（不含别名）。 */
const SUPPORTED_TYPES = [
  "array",
  "linked-list",
  "stack-queue",
  "tree",
  "graph",
  "matrix-dp",
  "complexity-chart",
  "hash-map",
  "interval-timeline",
  "matrix-grid",
  "hybrid-structure",
  "line-chart",
  "partition-search",
];
const TYPE_SET = new Set(SUPPORTED_TYPES);

/** HOT100_SPEC 第 4 节权威题号（按 order 1~100 顺序）。 */
const EXPECTED_NUMBERS = [
  1, 49, 128, 283, 11, 15, 42, 3, 438, 560,
  239, 76, 53, 56, 189, 238, 41, 73, 54, 48,
  240, 160, 206, 234, 141, 142, 21, 2, 19, 24,
  25, 138, 148, 23, 146, 94, 104, 226, 101, 543,
  102, 108, 98, 230, 199, 114, 105, 437, 236, 124,
  200, 994, 207, 208, 46, 78, 17, 39, 22, 79,
  131, 51, 35, 74, 34, 33, 153, 4, 20, 155,
  394, 739, 84, 215, 347, 295, 121, 55, 45, 763,
  70, 118, 198, 279, 322, 139, 300, 152, 416, 32,
  62, 64, 5, 1143, 72, 136, 169, 75, 31, 287,
];

const EXPECTED_CATEGORY_COUNTS = {
  hash: 3,
  "two-pointers": 4,
  "sliding-window": 2,
  substring: 3,
  array: 5,
  matrix: 4,
  "linked-list": 14,
  "binary-tree": 15,
  graph: 4,
  backtracking: 8,
  "binary-search": 6,
  stack: 5,
  heap: 3,
  greedy: 4,
  dp: 10,
  "multi-dp": 5,
  tricks: 5,
};

const EXPECTED_ROUND_COUNTS = { R1: 21, R2: 29, R3: 26, R4: 24 };

const INTERACTION_TYPES = new Set([
  "hotspot-click",
  "mode-switch",
  "before-after-slider",
  "drag-token",
  "click-cell",
  "legend-toggle",
  "jump-to-frame",
]);

/* ---------------------------- 报告状态 ---------------------------- */
let passCount = 0;
const failures = [];
const missing = [];
const rows = [];
const advisory = [];
const agg = {
  scenes: 0,
  steps: 0,
  figures: 0,
  modes: 0,
  hotspots: 0,
  quiz: 0,
  presets: 0,
  beforeAfter: 0,
  quizPrompts: 0,
  pitfalls: 0,
};

function check(cond, ctx, reason) {
  if (cond) {
    passCount++;
    return true;
  }
  addFailure(ctx, reason);
  return false;
}

function addFailure(ctx, reason) {
  failures.push({
    file: (ctx && ctx.file) || "",
    problemId: (ctx && ctx.problemId) || "",
    sceneId: (ctx && ctx.sceneId) || "",
    reason: String(reason),
  });
}

function isObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function nonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function chineseCount(text) {
  const m = String(text).match(/[\u3400-\u9fff]/g);
  return m ? m.length : 0;
}

function stripHtml(s) {
  return String(s)
    .replace(/<pre[\s\S]*?<\/pre>/gi, "")
    .replace(/<code[\s\S]*?<\/code>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ");
}

/* -------------------- 正文汉字统计（排除代码/数据字段） -------------------- */
const SKIP_TEXT_KEYS = new Set([
  "py",
  "js",
  "badCode",
  "goodCode",
  "code",
  "svgMarkup",
  "beforeMarkup",
  "afterMarkup",
  "input",
  "output",
  "value",
]);

function collectText(v, out, key) {
  if (v === null || v === undefined) return;
  if (typeof v === "string") {
    if (!SKIP_TEXT_KEYS.has(key)) out.push(stripHtml(v));
    return;
  }
  if (Array.isArray(v)) {
    for (const item of v) collectText(item, out, null);
    return;
  }
  if (typeof v === "object") {
    for (const k of Object.keys(v)) collectText(v[k], out, k);
  }
}

function bodyChineseCount(data) {
  const parts = [];
  collectText(data, parts, null);
  return chineseCount(parts.join(" "));
}

/* ------------------------- ESM 沙箱（临时目录） ------------------------- */
function copyTree(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyTree(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

function createSandbox() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hot100-validate-"));
  fs.writeFileSync(path.join(tmp, "package.json"), '{"type":"module"}\n', "utf8");
  copyTree(path.join(ROOT, "shared/js"), path.join(tmp, "shared/js"));
  copyTree(path.join(ROOT, "hot100"), path.join(tmp, "hot100"));
  return tmp;
}

async function importRel(rel, sandbox) {
  return await import(pathToFileURL(path.join(sandbox, rel)).href);
}

/* ------------------------------ catalog 校验 ------------------------------ */
function validateCatalog(mod) {
  const ctx = { file: CATALOG_REL };
  const categories = mod.HOT100_CATEGORIES;
  const rounds = mod.HOT100_ROUNDS;
  const catalog = mod.HOT100_CATALOG;

  check(
    Array.isArray(catalog) && catalog.length === 100,
    ctx,
    `HOT100_CATALOG 长度应为 100，实际 ${Array.isArray(catalog) ? catalog.length : "非数组"}`
  );
  if (!Array.isArray(catalog)) return [];

  for (const fn of [
    "getHot100ById",
    "getAdjacentHot100Problems",
    "getHot100ByCategory",
    "getHot100NavItems",
    "getHot100Href",
  ]) {
    check(typeof mod[fn] === "function", ctx, `缺少导出函数 ${fn}`);
  }

  check(
    Array.isArray(categories) && categories.length === 17,
    ctx,
    `HOT100_CATEGORIES 长度应为 17，实际 ${Array.isArray(categories) ? categories.length : "非数组"}`
  );
  const catIds = new Set();
  const catRound = new Map();
  if (Array.isArray(categories)) {
    for (const c of categories) {
      if (!isObj(c)) {
        check(false, ctx, "分类项不是对象");
        continue;
      }
      check(nonEmptyString(c.id) && !catIds.has(c.id), ctx, `分类 id 无效或重复：${c.id}`);
      catIds.add(c.id);
      catRound.set(c.id, c.roundId);
    }
  }
  const catCounts = {};
  for (const p of catalog) {
    if (isObj(p)) catCounts[p.categoryId] = (catCounts[p.categoryId] || 0) + 1;
  }
  for (const [id, expected] of Object.entries(EXPECTED_CATEGORY_COUNTS)) {
    check(catCounts[id] === expected, ctx, `分类 ${id} 题数应为 ${expected}，实际 ${catCounts[id] || 0}`);
  }
  for (const id of Object.keys(catCounts)) {
    check(
      Object.prototype.hasOwnProperty.call(EXPECTED_CATEGORY_COUNTS, id),
      ctx,
      `catalog 中出现未知分类 id：${id}`
    );
  }

  check(
    Array.isArray(rounds) && rounds.length === 4,
    ctx,
    `HOT100_ROUNDS 长度应为 4，实际 ${Array.isArray(rounds) ? rounds.length : "非数组"}`
  );
  const roundIds = new Set(Array.isArray(rounds) ? rounds.map((r) => (isObj(r) ? r.id : null)) : []);
  const roundCounts = {};
  for (const p of catalog) {
    if (isObj(p)) roundCounts[p.roundId] = (roundCounts[p.roundId] || 0) + 1;
  }
  for (const [id, expected] of Object.entries(EXPECTED_ROUND_COUNTS)) {
    check(roundCounts[id] === expected, ctx, `轮次 ${id} 题数应为 ${expected}，实际 ${roundCounts[id] || 0}`);
  }

  const ids = new Set();
  const orders = [];
  let hard = 0;
  const sorted = [...catalog].sort((a, b) => (isObj(a) && isObj(b) ? a.order - b.order : 0));

  for (let i = 0; i < catalog.length; i++) {
    const p = catalog[i];
    if (!isObj(p)) {
      check(false, ctx, `catalog 第 ${i + 1} 项不是对象`);
      continue;
    }
    check(/^lc[0-9]{4}$/.test(p.id || ""), ctx, `第 ${i + 1} 项 id 不符合 lc[0-9]{4}：${p.id}`);
    check(!ids.has(p.id), ctx, `id 重复：${p.id}`);
    ids.add(p.id);

    check(
      Number.isInteger(p.order) && p.order >= 1 && p.order <= 100,
      ctx,
      `${p.id} order 非法：${p.order}`
    );
    orders.push(p.order);

    const numOk =
      /^lc[0-9]{4}$/.test(p.id || "") && String(p.number).padStart(4, "0") === String(p.id).slice(2);
    check(numOk, ctx, `${p.id} number 与 id 后 4 位不一致：${p.number}`);
    check(
      EXPECTED_NUMBERS[i] === p.number,
      ctx,
      `order=${i + 1} 的权威题号应为 ${EXPECTED_NUMBERS[i]}，实际 ${p.number}`
    );

    check(["简单", "中等", "困难"].includes(p.difficulty), ctx, `${p.id} difficulty 非法：${p.difficulty}`);
    check(catIds.has(p.categoryId), ctx, `${p.id} categoryId 未注册：${p.categoryId}`);
    check(roundIds.has(p.roundId), ctx, `${p.id} roundId 未注册：${p.roundId}`);
    check(catRound.get(p.categoryId) === p.roundId, ctx, `${p.id} roundId 与所属分类 roundId 不一致`);

    if (p.difficulty === "困难") {
      hard++;
      check(Number.isInteger(p.sceneCount) && p.sceneCount >= 3, ctx, `${p.id} 困难题 sceneCount 应≥3，实际 ${p.sceneCount}`);
    } else {
      check(Number.isInteger(p.sceneCount) && p.sceneCount >= 2, ctx, `${p.id} sceneCount 应≥2，实际 ${p.sceneCount}`);
    }

    check(p.dataFile === `hot100/data/${p.id}.js`, ctx, `${p.id} dataFile 错误：${p.dataFile}`);
    check(p.hrefRoot === `hot100/problem.html?id=${p.id}`, ctx, `${p.id} hrefRoot 错误：${p.hrefRoot}`);
    check(p.hrefHot === `problem.html?id=${p.id}`, ctx, `${p.id} hrefHot 错误：${p.hrefHot}`);

    check(Array.isArray(p.signals) && p.signals.length >= 3 && p.signals.length <= 5, ctx, `${p.id} signals 应 3~5 个`);
    check(Array.isArray(p.tags) && p.tags.length >= 3 && p.tags.length <= 6, ctx, `${p.id} tags 应 3~6 个`);
    check(
      Array.isArray(p.relatedTopicIds) && p.relatedTopicIds.length >= 1 && p.relatedTopicIds.length <= 3,
      ctx,
      `${p.id} relatedTopicIds 应 1~3 个`
    );
    check(TYPE_SET.has(p.primaryVisualizer), ctx, `${p.id} primaryVisualizer 非法：${p.primaryVisualizer}`);
    check(
      Array.isArray(p.secondaryVisualizers) && p.secondaryVisualizers.length >= 1 && p.secondaryVisualizers.length <= 3,
      ctx,
      `${p.id} secondaryVisualizers 应 1~3 个`
    );
    check(nonEmptyString(p.title) && nonEmptyString(p.estimatedTime), ctx, `${p.id} 缺少 title/estimatedTime`);
  }

  const uniqOrders = new Set(orders);
  check(
    uniqOrders.size === 100 && orders.every((o) => Number.isInteger(o) && o >= 1 && o <= 100),
    ctx,
    "order 必须为 1~100 且互不重复"
  );
  check(sorted.every((p, i) => isObj(p) && p.order === i + 1), ctx, "catalog 必须按 order 1~100 严格升序排列");
  check(hard === 12, ctx, `困难题应为 12 道，实际 ${hard}`);
  return catalog;
}

/* ------------------------------ manifest 校验 ----------------------------- */
function findManifestMap(mod) {
  let best = null;
  let bestScore = 0;
  for (const [k, v] of Object.entries(mod)) {
    if (!isObj(v)) continue;
    const score = Object.keys(v).filter((x) => /^lc[0-9]{4}$/.test(x)).length;
    if (score > bestScore) {
      bestScore = score;
      best = { exportName: k, map: v };
    }
  }
  return best;
}

function validateManifest(best, catalog) {
  const ctx = { file: MANIFEST_REL };
  if (!best) {
    check(false, ctx, "manifest 未导出以 lcXXXX 为键的映射对象");
    return;
  }
  const keys = Object.keys(best.map);
  check(keys.length === 100, ctx, `manifest 键数应为 100，实际 ${keys.length}（导出 ${best.exportName}）`);
  const keySet = new Set(keys);
  const catIds = new Set(catalog.map((p) => p.id));
  const miss = catalog.filter((p) => !keySet.has(p.id)).map((p) => p.id);
  const extra = keys.filter((k) => !catIds.has(k));
  check(miss.length === 0, ctx, `manifest 缺少 catalog 中的 ID：${miss.join(", ")}`);
  check(extra.length === 0, ctx, `manifest 多出未知 ID：${extra.join(", ")}`);
  const badFmt = keys.filter((k) => !/^lc[0-9]{4}$/.test(k));
  check(badFmt.length === 0, ctx, `manifest 键格式非法：${badFmt.join(", ")}`);
}

/* ------------------------------- figures 校验 ----------------------------- */
function validateFigures(figures, ctx0) {
  check(
    Array.isArray(figures) && figures.length >= 2,
    ctx0,
    `figures 应≥2，实际 ${Array.isArray(figures) ? figures.length : "非数组"}`
  );
  if (!Array.isArray(figures)) return;

  const figIds = new Set();
  let hasBeforeAfter = false;

  for (let fi = 0; fi < figures.length; fi++) {
    const f = figures[fi];
    const where = `图#${fi + 1}`;
    if (!isObj(f)) {
      check(false, ctx0, `${where} 不是对象`);
      continue;
    }
    check(nonEmptyString(f.id) && !figIds.has(f.id), ctx0, `${where} id 无效或重复：${f.id}`);
    figIds.add(f.id);
    check(
      nonEmptyString(f.title) && nonEmptyString(f.instruction) && nonEmptyString(f.caption),
      ctx0,
      `${where}(${f.id}) 缺少 title/instruction/caption`
    );

    const modes = f.svgModes;
    check(Array.isArray(modes) && modes.length >= 2, ctx0, `${where}(${f.id}) svgModes 应≥2`);
    check(Array.isArray(f.interactions) && f.interactions.length >= 3, ctx0, `${where}(${f.id}) interactions 应≥3`);
    if (Array.isArray(f.interactions)) {
      const bad = f.interactions.filter((x) => !INTERACTION_TYPES.has(x));
      check(bad.length === 0, ctx0, `${where}(${f.id}) interactions 含未知类型：${bad.join(", ")}`);
    }

    if (f.beforeAfter) {
      hasBeforeAfter = true;
      agg.beforeAfter++;
      const ba = f.beforeAfter;
      check(
        nonEmptyString(ba.beforeLabel) && nonEmptyString(ba.afterLabel) && nonEmptyString(ba.sliderLabel),
        ctx0,
        `${where}(${f.id}) beforeAfter 缺少 beforeLabel/afterLabel/sliderLabel`
      );
      check(nonEmptyString(ba.beforeMarkup) && nonEmptyString(ba.afterMarkup), ctx0, `${where}(${f.id}) beforeAfter 缺少 markup`);
    }

    if (!Array.isArray(modes)) continue;
    for (let mi = 0; mi < modes.length; mi++) {
      const m = modes[mi];
      const mw = `${where}(${f.id})/视角#${mi + 1}`;
      if (!isObj(m)) {
        check(false, ctx0, `${mw} 不是对象`);
        continue;
      }
      check(nonEmptyString(m.id) && nonEmptyString(m.label), ctx0, `${mw} 缺少 id/label`);
      check(nonEmptyString(m.svgMarkup), ctx0, `${mw} 缺少 svgMarkup`);
      if (typeof m.svgMarkup === "string") {
        check(
          /viewBox\s*=\s*["']\s*0\s+0\s+760\s+360\s*["']/.test(m.svgMarkup),
          ctx0,
          `${mw} svgMarkup 缺少 viewBox="0 0 760 360"`
        );
      }

      const hs = m.hotspots;
      check(Array.isArray(hs) && hs.length >= 4, ctx0, `${mw} hotspots 应≥4，实际 ${Array.isArray(hs) ? hs.length : "非数组"}`);
      if (!Array.isArray(hs)) continue;

      const spotIds = new Set();
      const declared = new Set();
      if (typeof m.svgMarkup === "string") {
        const re = /data-hotspot\s*=\s*["']([^"']+)["']/g;
        let mm;
        while ((mm = re.exec(m.svgMarkup))) declared.add(mm[1]);
      }
      for (let hi = 0; hi < hs.length; hi++) {
        const h = hs[hi];
        if (!isObj(h)) {
          check(false, ctx0, `${mw}/热点#${hi + 1} 不是对象`);
          continue;
        }
        check(nonEmptyString(h.id) && !spotIds.has(h.id), ctx0, `${mw}/热点#${hi + 1} id 无效或重复：${h.id}`);
        spotIds.add(h.id);
        check(nonEmptyString(h.title) && nonEmptyString(h.detail), ctx0, `${mw}/热点 ${h.id} 缺少 title/detail`);
        check(declared.has(h.id), ctx0, `${mw}/热点 ${h.id} 在 svgMarkup 中没有对应的 data-hotspot`);
        agg.hotspots++;
      }
      agg.modes++;
      if (m.beforeAfter) {
        hasBeforeAfter = true;
        agg.beforeAfter++;
      }
    }
  }
  check(hasBeforeAfter, ctx0, "全部图中至少 1 张需提供 beforeAfter（前后对比滑杆）");
  agg.figures += figures.length;
}

/* ------------------------------- scenes 校验 ------------------------------ */
function validateScenes(scenes, meta, ctx0) {
  const min = meta.difficulty === "困难" ? 3 : 2;
  const need = Math.max(min, Number.isInteger(meta.sceneCount) ? meta.sceneCount : 2);
  check(
    Array.isArray(scenes) && scenes.length >= need,
    ctx0,
    `scenes 应≥${need}（catalog.sceneCount=${meta.sceneCount}），实际 ${Array.isArray(scenes) ? scenes.length : "非数组"}`
  );
  if (!Array.isArray(scenes)) return;

  const kinds = scenes.map((s) => (isObj(s) ? s.kind : null));
  check(kinds.includes("trace"), ctx0, "scenes 缺少 trace 场景");
  check(kinds.includes("contrast"), ctx0, "scenes 缺少 contrast 场景");
  if (meta.difficulty === "困难") check(kinds.includes("variant"), ctx0, "困难题 scenes 缺少 variant 场景");

  const sceneIds = new Set();
  let outOfSuggestion = 0;

  for (let si = 0; si < scenes.length; si++) {
    const s = scenes[si];
    const ctx = { file: ctx0.file, problemId: ctx0.problemId, sceneId: (s && s.id) || `scene#${si + 1}` };
    if (!isObj(s)) {
      check(false, ctx, "场景不是对象");
      continue;
    }
    check(nonEmptyString(s.id) && !sceneIds.has(s.id), ctx, `场景 id 无效或重复：${s.id}`);
    sceneIds.add(s.id);
    check(["trace", "contrast", "variant"].includes(s.kind), ctx, `kind 非法：${s.kind}`);
    check(TYPE_SET.has(s.visualizerType), ctx, `visualizerType 非法：${s.visualizerType}`);
    check(nonEmptyString(s.summary) && nonEmptyString(s.ariaLabel), ctx, "缺少 summary/ariaLabel");

    let pyLines = 0;
    let jsLines = 0;
    const code = s.code;
    if (isObj(code) && typeof code.py === "string" && typeof code.js === "string") {
      pyLines = code.py.split("\n").length;
      jsLines = code.js.split("\n").length;
      check(pyLines >= 1 && jsLines >= 1, ctx, "code.py/js 为空字符串");
    } else {
      check(false, ctx, "缺少 code.py / code.js 字符串");
    }

    const presets = s.presets;
    check(
      Array.isArray(presets) && presets.length === 3,
      ctx,
      `presets 应恰好 3 个，实际 ${Array.isArray(presets) ? presets.length : "非数组"}`
    );
    if (Array.isArray(presets)) {
      for (let pi = 0; pi < presets.length; pi++) {
        const p = presets[pi];
        if (!isObj(p)) {
          check(false, ctx, `预设#${pi + 1} 不是对象`);
          continue;
        }
        check(
          nonEmptyString(p.label) && p.value !== undefined && nonEmptyString(p.explanation),
          ctx,
          `预设#${pi + 1} 缺少 label/value/explanation`
        );
      }
      agg.presets += presets.length;
    }
    check(isObj(s.inputHint), ctx, "缺少 inputHint");

    const parser = s.parseInput;
    check(typeof parser === "function", ctx, "parseInput 不是函数");
    if (typeof parser === "function") {
      if (parser.constructor && parser.constructor.name === "AsyncFunction") {
        check(false, ctx, "parseInput 不能是 async 函数（必须同步）");
      }
      const badInputs = [
        ["空串", ""],
        ["非法串", "@@invalid@@"],
        ["超长输入", "@@invalid@@".repeat(10000)],
      ];
      for (const [label, input] of badInputs) {
        let r;
        try {
          r = parser(input);
        } catch (e) {
          check(false, ctx, `parseInput(${label}) 抛出异常：${e && e.message}`);
          continue;
        }
        check(r && r.ok === false, ctx, `parseInput(${label}) 应返回 ok:false，实际 ok=${r && r.ok}`);
      }

      let hasQuiz = false;
      if (Array.isArray(presets)) {
        for (let pi = 0; pi < presets.length; pi++) {
          const pv = presets[pi] && presets[pi].value;
          let r;
          try {
            r = parser(pv);
          } catch (e) {
            check(false, ctx, `parseInput(预设#${pi + 1}) 抛出异常：${e && e.message}`);
            continue;
          }
          check(r && r.ok === true, ctx, `parseInput(预设#${pi + 1}=${JSON.stringify(pv)}) 应 ok:true，错误：${r && r.error}`);
          if (!r || r.ok !== true) continue;

          const gen = s.generateSteps;
          if (typeof gen !== "function") {
            check(false, ctx, "generateSteps 不是函数");
            continue;
          }
          if (gen.constructor && gen.constructor.name === "AsyncFunction") {
            check(false, ctx, "generateSteps 不能是 async 函数（必须同步）");
            continue;
          }
          let steps;
          try {
            steps = gen(r.data);
          } catch (e) {
            check(false, ctx, `generateSteps(预设#${pi + 1}) 抛出异常：${e && e.message}`);
            continue;
          }
          if (!check(Array.isArray(steps), ctx, `generateSteps(预设#${pi + 1}) 未返回数组`)) continue;

          const len = steps.length;
          check(len >= 8 && len <= 500, ctx, `generateSteps(预设#${pi + 1}) 帧数 ${len} 不在 8~500`);
          if (s.kind === "trace" && (len < 15 || len > 120)) outOfSuggestion++;
          if (s.kind !== "trace" && (len < 8 || len > 80)) outOfSuggestion++;
          agg.steps += len;

          if (steps.length > 0) {
            const first = steps[0] && steps[0].stepIndex;
            check(first === 0 || first === 1, ctx, `stepIndex 应从 0 或 1 开始，实际 ${first}`);
            for (let k = 0; k < steps.length; k++) {
              const st = steps[k];
              if (!isObj(st)) {
                check(false, ctx, `预设#${pi + 1} 第 ${k + 1} 帧不是对象`);
                continue;
              }
              check(st.stepIndex === first + k, ctx, `预设#${pi + 1} 第 ${k + 1} 帧 stepIndex 不连续：${st.stepIndex}`);
              check(nonEmptyString(st.title), ctx, `预设#${pi + 1} 第 ${k + 1} 帧 title 为空`);
              check(nonEmptyString(st.description), ctx, `预设#${pi + 1} 第 ${k + 1} 帧 description 为空`);
              check(typeof st.description === "string" && /\d/.test(st.description), ctx, `预设#${pi + 1} 第 ${k + 1} 帧 description 不含具体数值`);

              const cl = st.codeLines;
              if (!isObj(cl) || !Array.isArray(cl.py) || !Array.isArray(cl.js)) {
                check(false, ctx, `预设#${pi + 1} 第 ${k + 1} 帧缺少 codeLines.py/js 数组`);
              } else {
                for (const ln of cl.py) {
                  check(Number.isInteger(ln) && ln >= 1 && ln <= pyLines, ctx, `预设#${pi + 1} 第 ${k + 1} 帧 codeLines.py 行号 ${ln} 越界(1~${pyLines})`);
                }
                for (const ln of cl.js) {
                  check(Number.isInteger(ln) && ln >= 1 && ln <= jsLines, ctx, `预设#${pi + 1} 第 ${k + 1} 帧 codeLines.js 行号 ${ln} 越界(1~${jsLines})`);
                }
              }
              check(Array.isArray(st.variables), ctx, `预设#${pi + 1} 第 ${k + 1} 帧 variables 不是数组`);
              const visual = st.visual;
              check(isObj(visual) && TYPE_SET.has(visual.type), ctx, `预设#${pi + 1} 第 ${k + 1} 帧 visual.type 非法：${visual && visual.type}`);

              const qps = st.quizPrompt === undefined ? [] : Array.isArray(st.quizPrompt) ? st.quizPrompt : [st.quizPrompt];
              for (const qp of qps) {
                if (!isObj(qp)) {
                  check(false, ctx, `预设#${pi + 1} 第 ${k + 1} 帧 quizPrompt 不是对象`);
                  continue;
                }
                check(Array.isArray(qp.options) && qp.options.length >= 2, ctx, `预设#${pi + 1} 第 ${k + 1} 帧 quizPrompt.options 应≥2`);
                check(
                  Number.isInteger(qp.answerIndex) &&
                    qp.answerIndex >= 0 &&
                    Array.isArray(qp.options) &&
                    qp.answerIndex < qp.options.length,
                  ctx,
                  `预设#${pi + 1} 第 ${k + 1} 帧 quizPrompt.answerIndex 非法：${qp.answerIndex}`
                );
                hasQuiz = true;
                agg.quizPrompts++;
              }
            }
          }
        }
      }
      check(hasQuiz, ctx, "该场景所有预设帧中至少需 1 个 quizPrompt（预测下一步）");
    }
    agg.scenes++;
  }

  if (outOfSuggestion > 0) {
    advisory.push(`${ctx0.problemId}: ${outOfSuggestion} 个场景帧数落在建议区间之外（trace 15~120 / 其它 8~80，非强制）`);
  }
}

/* ---------------------------- PROBLEM_DATA 校验 --------------------------- */
function validateProblem(data, meta, relPath) {
  const ctx = { file: relPath, problemId: meta.id };
  const required = [
    "id", "number", "title", "difficulty", "categoryId", "order", "oneLiner",
    "statement", "hints", "analogyHtml", "bruteVsOptimalHtml", "insightHtml",
    "proofHtml", "walkthroughHtml", "complexity", "figures", "scenes",
    "pitfalls", "interview", "quiz", "relatedProblems", "relatedTopicIds",
  ];
  for (const f of required) check(data[f] !== undefined && data[f] !== null, ctx, `缺少必填字段 ${f}`);

  for (const k of ["id", "number", "title", "difficulty", "categoryId", "order"]) {
    check(
      data[k] === meta[k],
      ctx,
      `${k} 与 catalog 不一致：内容=${JSON.stringify(data[k])} catalog=${JSON.stringify(meta[k])}`
    );
  }

  const hanzi = bodyChineseCount(data);
  check(hanzi >= 1200, ctx, `正文汉字数 ${hanzi} < 1200`);

  const hints = data.hints;
  check(Array.isArray(hints) && hints.length === 3, ctx, `hints 应恰好 3 层，实际 ${Array.isArray(hints) ? hints.length : "非数组"}`);

  const pitfalls = data.pitfalls;
  check(Array.isArray(pitfalls) && pitfalls.length >= 2, ctx, `pitfalls 应≥2，实际 ${Array.isArray(pitfalls) ? pitfalls.length : "非数组"}`);
  if (Array.isArray(pitfalls)) {
    for (let i = 0; i < pitfalls.length; i++) {
      const p = pitfalls[i];
      if (!isObj(p)) {
        check(false, ctx, `pitfalls[${i}] 不是对象`);
        continue;
      }
      check(
        ["title", "badHtml", "goodHtml", "badCode", "goodCode", "why"].every((k) => p[k] !== undefined),
        ctx,
        `pitfalls[${i}] 字段不全（需 title/badHtml/goodHtml/badCode/goodCode/why）`
      );
    }
    agg.pitfalls += pitfalls.length;
  }

  const interview = data.interview;
  check(Array.isArray(interview) && interview.length >= 2, ctx, `interview 应≥2，实际 ${Array.isArray(interview) ? interview.length : "非数组"}`);
  if (Array.isArray(interview)) {
    for (let i = 0; i < interview.length; i++) {
      const it = interview[i];
      if (!isObj(it)) {
        check(false, ctx, `interview[${i}] 不是对象`);
        continue;
      }
      check(["question", "answer", "followUp"].every((k) => nonEmptyString(it[k])), ctx, `interview[${i}] 字段不全`);
    }
  }

  const quiz = data.quiz;
  check(Array.isArray(quiz) && quiz.length >= 3 && quiz.length <= 5, ctx, `quiz 应 3~5，实际 ${Array.isArray(quiz) ? quiz.length : "非数组"}`);
  if (Array.isArray(quiz)) {
    agg.quiz += quiz.length;
    for (let i = 0; i < quiz.length; i++) {
      const q = quiz[i];
      if (!isObj(q)) {
        check(false, ctx, `quiz[${i}] 不是对象`);
        continue;
      }
      check(Array.isArray(q.options) && q.options.length >= 2, ctx, `quiz[${i}].options 应≥2`);
      check(
        Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && Array.isArray(q.options) && q.answerIndex < q.options.length,
        ctx,
        `quiz[${i}].answerIndex 非法：${q.answerIndex}`
      );
      check(nonEmptyString(q.explanation), ctx, `quiz[${i}].explanation 为空`);
    }
  }

  const related = data.relatedProblems;
  check(Array.isArray(related) && related.length >= 1 && related.length <= 3, ctx, `relatedProblems 应 1~3，实际 ${Array.isArray(related) ? related.length : "非数组"}`);
  if (Array.isArray(related)) {
    for (let i = 0; i < related.length; i++) {
      const r = related[i];
      const idv = typeof r === "string" ? r : isObj(r) ? r.id : null;
      check(/^lc[0-9]{4}$/.test(String(idv || "")), ctx, `relatedProblems[${i}] id 非法：${JSON.stringify(r)}`);
    }
  }

  check(
    Array.isArray(data.relatedTopicIds) &&
      data.relatedTopicIds.length >= 1 &&
      data.relatedTopicIds.length <= 3 &&
      JSON.stringify(data.relatedTopicIds) === JSON.stringify(meta.relatedTopicIds),
    ctx,
    `relatedTopicIds 与 catalog 不一致：内容=${JSON.stringify(data.relatedTopicIds)} catalog=${JSON.stringify(meta.relatedTopicIds)}`
  );
  check(isObj(data.statement), ctx, "statement 不是对象");
  check(isObj(data.complexity), ctx, "complexity 不是对象");
  check(nonEmptyString(data.oneLiner), ctx, "oneLiner 为空");

  const figures = Array.isArray(data.figures) ? data.figures : [];
  let modes = 0;
  let hotspots = 0;
  for (const f of figures) {
    if (isObj(f) && Array.isArray(f.svgModes)) {
      modes += f.svgModes.length;
      for (const m of f.svgModes) if (isObj(m) && Array.isArray(m.hotspots)) hotspots += m.hotspots.length;
    }
  }

  const snap = { steps: agg.steps, qp: agg.quizPrompts };
  validateFigures(data.figures, ctx);
  validateScenes(data.scenes, meta, ctx);

  rows.push({
    id: meta.id,
    number: meta.number,
    hanzi,
    figures: figures.length,
    modes,
    hotspots,
    scenes: Array.isArray(data.scenes) ? data.scenes.length : 0,
    steps: agg.steps - snap.steps,
    qp: agg.quizPrompts - snap.qp,
    quiz: Array.isArray(quiz) ? quiz.length : 0,
  });
}

/* ----------------------------- 新增源码扫描 ------------------------------ */
function collectNewSourceFiles() {
  const out = new Set();
  function walk(relDir) {
    const abs = path.join(ROOT, relDir);
    if (!fs.existsSync(abs)) return;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const rel = relDir.replace(/\\/g, "/") + "/" + e.name;
      if (e.isDirectory()) walk(rel);
      else if (e.isFile() && /\.(js|css|html)$/i.test(e.name)) out.add(rel);
    }
  }
  walk("hot100");
  for (const n of ["storage-keys.js", "hot100-catalog.js", "hot100-storage.js", "hot100-figure.js", "hot100-runner.js", "hot100-hub.js"]) {
    if (fs.existsSync(path.join(ROOT, "shared/js", n))) out.add("shared/js/" + n);
  }
  for (const n of ["hash-map.js", "interval-timeline.js", "matrix-grid.js", "hybrid-structure.js", "line-chart.js", "partition-search.js"]) {
    if (fs.existsSync(path.join(ROOT, "shared/js/visualizers", n))) out.add("shared/js/visualizers/" + n);
  }
  if (fs.existsSync(path.join(ROOT, "shared/css/hot100.css"))) out.add("shared/css/hot100.css");
  return [...out];
}

/** 去掉行尾 // 注释（保留 http:// 中的 //），并跳过纯注释行。 */
function scanCodeLine(line) {
  const trimmed = line.trim();
  if (trimmed.startsWith("*") || trimmed.startsWith("/*") || trimmed.startsWith("//")) return "";
  for (let j = 0; j < line.length - 1; j++) {
    if (line[j] === "/" && line[j + 1] === "/") {
      if (j > 0 && line[j - 1] === ":") continue; // http:// 等协议
      return line.slice(0, j);
    }
  }
  return line;
}

function scanSources() {
  const files = collectNewSourceFiles();
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = scanCodeLine(lines[i]);
      if (!line) continue;
      const ln = i + 1;
      const ctx = { file: rel };
      let m;

      const urlRe = /https?:\/\/[^\s"'`<>)]+/gi;
      while ((m = urlRe.exec(line))) {
        if (/^https?:\/\/www\.w3\.org\//i.test(m[0])) continue; // SVG/XML 命名空间不是外部资源
        addFailure(ctx, `第${ln}行外部资源 URL：${m[0].slice(0, 100)}`);
      }
      if (/\b(unpkg|jsdelivr|cdnjs|bootcdn|googleapis|gstatic|cdn|jquery|bootstrap)\b/i.test(line)) {
        addFailure(ctx, `第${ln}行疑似 CDN / 第三方资源引用`);
      }
      const specRe = /(?:from\s*|import\s*\(|require\s*\()\s*["']([^"']+)["']/g;
      while ((m = specRe.exec(line))) {
        if (/^(?:\.|node:|https?:|data:)/.test(m[1])) continue;
        addFailure(ctx, `第${ln}行第三方包引用：${m[1]}`);
      }
      const strRe = /["'](\/[^"']*)["']/g;
      while ((m = strRe.exec(line))) {
        // 排除正则字面量（如 replace(/'/g, '"') 中紧跟在 / 后的引号）
        if (m.index > 0 && line[m.index - 1] === "/") continue;
        // 真正的根路径不应含空白、逗号等字符
        if (!/^\/[A-Za-z0-9_.\-~/][^\s"'`;,)]*$/.test(m[1]) && m[1] !== "/") continue;
        addFailure(ctx, `第${ln}行根绝对路径：${m[1].slice(0, 100)}`);
      }
      const urlPathRe = /url\(\s*\/[^)]*\)/gi;
      while ((m = urlPathRe.exec(line))) {
        addFailure(ctx, `第${ln}行根绝对路径：${m[0].slice(0, 100)}`);
      }
      if (/\basync\s+function\s*\*|\basync\s*\*/.test(line)) {
        addFailure(ctx, `第${ln}行禁止 async 生成器驱动 DOM`);
      }
      if (/\bsleep\s*\(/.test(line)) {
        addFailure(ctx, `第${ln}行禁止 sleep 驱动 DOM`);
      }
    }
  }
  check(files.length > 0, { file: "源码扫描" }, "未找到任何新增源码文件（hot100/ 或新增 shared 文件）");
}

/* ------------------------------ 全局数量下限 ----------------------------- */
function validateAggregates() {
  const ctx = { file: "全局汇总" };
  const limits = [
    ["独立动画场景", agg.scenes, 200],
    ["预计算总帧数", agg.steps, 3000],
    ["交互式 SVG 图解", agg.figures, 200],
    ["图解视角", agg.modes, 400],
    ["可点击热点", agg.hotspots, 1600],
    ["课后自测题", agg.quiz, 300],
    ["预设用例", agg.presets, 600],
  ];
  for (const [name, actual, min] of limits) {
    check(actual >= min, ctx, `${name} ${actual} < 下限 ${min}`);
  }
}

/* -------------------------------- 报告输出 ------------------------------ */
function printReport() {
  console.log("===== Hot 100 校验报告 =====");
  console.log(`通过检查：${passCount}    失败检查：${failures.length}`);

  if (rows.length) {
    console.log("\n[逐题统计]");
    console.log("题目ID      题号   正文汉字  图  视角  热点  场景  帧数  预测点  自测");
    for (const r of rows) {
      console.log(
        String(r.id).padEnd(12) +
          String(r.number).padEnd(7) +
          String(r.hanzi).padEnd(10) +
          String(r.figures).padEnd(4) +
          String(r.modes).padEnd(6) +
          String(r.hotspots).padEnd(6) +
          String(r.scenes).padEnd(6) +
          String(r.steps).padEnd(6) +
          String(r.qp).padEnd(8) +
          String(r.quiz)
      );
    }
  }

  console.log("\n[全局汇总]");
  console.log(
    `场景 ${agg.scenes} | 帧 ${agg.steps} | 图 ${agg.figures} | 视角 ${agg.modes} | 热点 ${agg.hotspots} | ` +
      `quiz ${agg.quiz} | 预设 ${agg.presets} | 前后对比 ${agg.beforeAfter} | 预测点 ${agg.quizPrompts} | 踩坑对照 ${agg.pitfalls}`
  );

  if (advisory.length) {
    console.log("\n[建议项（非强制）]");
    for (const a of advisory.slice(0, 20)) console.log("  - " + a);
    if (advisory.length > 20) console.log(`  ... 另有 ${advisory.length - 20} 条建议`);
  }

  if (missing.length) {
    console.log(`\n[缺失文件] 共 ${missing.length} 个：`);
    for (const m of missing) console.log("  - " + m);
  }

  if (failures.length) {
    const maxShow = Math.max(1, Number(process.env.HOT100_MAX_FAILURES) || 100);
    console.log(`\n[失败明细] 共 ${failures.length} 项，显示前 ${Math.min(maxShow, failures.length)} 项：`);
    failures.slice(0, maxShow).forEach((f, i) => {
      console.log(
        `${String(i + 1).padStart(3)}. 文件=${f.file || "-"} 题目=${f.problemId || "-"} 场景=${f.sceneId || "-"} :: ${f.reason}`
      );
    });
    if (failures.length > maxShow) console.log(`  ... 另有 ${failures.length - maxShow} 项未显示`);
  }

  console.log(`\n结果：${failures.length === 0 ? "通过" : "失败"}`);
  if (failures.length) process.exitCode = 1;
}

/* --------------------------------- 主流程 -------------------------------- */
async function main() {
  if (!fs.existsSync(path.join(ROOT, CATALOG_REL))) {
    console.log("===== Hot 100 校验：致命错误 =====");
    console.log("缺失文件：" + CATALOG_REL);
    console.log("无法继续校验（请先生成 catalog）。");
    process.exitCode = 1;
    return;
  }

  const sandbox = createSandbox();
  try {
    let catalogMod;
    try {
      catalogMod = await importRel(CATALOG_REL, sandbox);
    } catch (e) {
      console.log("加载 catalog 失败：" + (e && (e.stack || e.message)));
      process.exitCode = 1;
      return;
    }
    const catalog = validateCatalog(catalogMod);

    if (!fs.existsSync(path.join(ROOT, MANIFEST_REL))) {
      missing.push(MANIFEST_REL);
      addFailure({ file: MANIFEST_REL }, "缺失文件：" + MANIFEST_REL);
    } else {
      let mmod;
      try {
        mmod = await importRel(MANIFEST_REL, sandbox);
      } catch (e) {
        addFailure({ file: MANIFEST_REL }, "加载 manifest 失败：" + (e && e.message));
        mmod = null;
      }
      const best = mmod ? findManifestMap(mmod) : null;
      if (best) validateManifest(best, catalog);
      else if (mmod) addFailure({ file: MANIFEST_REL }, "manifest 未导出可识别的 lcXXXX 映射对象");
    }

    for (const meta of catalog) {
      const rel = typeof meta.dataFile === "string" && meta.dataFile ? meta.dataFile : `hot100/data/${meta.id}.js`;
      const abs = path.join(ROOT, rel);
      if (!fs.existsSync(abs)) {
        missing.push(rel);
        addFailure({ file: rel, problemId: meta.id }, "缺失文件：" + rel);
        continue;
      }
      let mod;
      try {
        mod = await importRel(rel, sandbox);
      } catch (e) {
        addFailure({ file: rel, problemId: meta.id }, "加载数据模块失败：" + (e && e.message));
        continue;
      }
      const data = mod && mod.default;
      if (!isObj(data)) {
        addFailure({ file: rel, problemId: meta.id }, "数据模块缺少 default 导出对象");
        continue;
      }
      validateProblem(data, meta, rel);
    }

    scanSources();
    validateAggregates();
  } finally {
    try {
      fs.rmSync(sandbox, { recursive: true, force: true });
    } catch (_) {
      /* 忽略清理失败 */
    }
  }
  printReport();
}

main().catch((e) => {
  console.error("校验脚本异常：" + (e && (e.stack || e.message)));
  process.exitCode = 1;
});
