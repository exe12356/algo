/* ==========================================================================
   hot100-storage.js — LeetCode Hot 100 本地状态持久化
   Key: HOT100_STORAGE_KEY（见 storage-keys.js）
   结构: {
     lastProblemId: "lcXXXX"|null,
     filters: { category, difficulty, status, query },
     problems: {
       lcXXXX: { status, visitedScenes, quizScore, quizTotal, completedAt, updatedAt }
     }
   }
   - 所有 localStorage 读写均包裹 try/catch，隐私模式 / 存储被禁用时优雅降级。
   - 脏 JSON、非法字段、原型污染键统一规范化为默认状态。
   - 主题 / 语言 / 预测模式仍由 storage.js 的主 Key 管理，本模块不重复存储。
   ========================================================================== */

import { HOT100_STORAGE_KEY } from "./storage-keys.js";

const VALID_STATUSES = ["not-started", "in-progress", "completed"];
const PROBLEM_ID_PATTERN = /^lc\d{4}$/;
const FILTER_FIELDS = ["category", "difficulty", "status", "query"];

/* 原型污染高危键：绝不写入状态对象。 */
const UNSAFE_KEYS = ["__proto__", "prototype", "constructor"];

/**
 * 默认筛选偏好；空字符串表示“全部 / 不限”。
 * @returns {{ category: string, difficulty: string, status: string, query: string }}
 */
function createDefaultFilters() {
  return { category: "", difficulty: "", status: "", query: "" };
}

/**
 * 单题默认进度（每次返回新引用）。
 * @returns {Object}
 */
function createDefaultProblemProgress() {
  return {
    status: "not-started",
    visitedScenes: [],
    quizScore: null,
    quizTotal: null,
    completedAt: null,
    updatedAt: null,
  };
}

/**
 * 全新默认状态（每次返回新引用）。
 * @returns {Object}
 */
function createDefaultState() {
  return {
    lastProblemId: null,
    filters: createDefaultFilters(),
    problems: {},
  };
}

/**
 * 是否为合法的 Hot 100 题目 ID（lc + 4 位数字）。
 * @param {any} id
 * @returns {boolean}
 */
function isValidProblemId(id) {
  return typeof id === "string" && PROBLEM_ID_PATTERN.test(id);
}

/**
 * 是否为可安全写入对象的键。
 * @param {any} key
 * @returns {boolean}
 */
function isSafeKey(key) {
  return typeof key === "string" && key.length > 0 && !UNSAFE_KEYS.includes(key);
}

/**
 * 安全获取 localStorage；不可用时返回 null。
 * @returns {Storage|null}
 */
function getStorage() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

/**
 * 合法时间戳：有限非负数字；其余一律 null。
 * @param {any} value
 * @returns {number|null}
 */
function toTimestamp(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * 将任意原始记录规范化为合法的单题进度。
 * @param {any} raw
 * @returns {Object}
 */
function normalizeProblemProgress(raw) {
  const progress = createDefaultProblemProgress();

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return progress;

  if (VALID_STATUSES.includes(raw.status)) {
    progress.status = raw.status;
  }

  if (Array.isArray(raw.visitedScenes)) {
    const seen = new Set();
    raw.visitedScenes.forEach((sceneId) => {
      if (typeof sceneId === "string" && sceneId && !seen.has(sceneId)) {
        seen.add(sceneId);
        progress.visitedScenes.push(sceneId);
      }
    });
  }

  const total =
    typeof raw.quizTotal === "number" && Number.isFinite(raw.quizTotal) && raw.quizTotal > 0
      ? Math.round(raw.quizTotal)
      : null;
  if (total) {
    progress.quizTotal = total;
    if (typeof raw.quizScore === "number" && Number.isFinite(raw.quizScore)) {
      progress.quizScore = Math.max(0, Math.min(total, Math.round(raw.quizScore)));
    }
  }

  progress.completedAt = toTimestamp(raw.completedAt);
  progress.updatedAt = toTimestamp(raw.updatedAt);

  return progress;
}

/**
 * 将任意原始筛选偏好规范化：只保留已知字段的字符串值。
 * @param {any} raw
 * @returns {{ category: string, difficulty: string, status: string, query: string }}
 */
function normalizeFilters(raw) {
  const filters = createDefaultFilters();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return filters;

  FILTER_FIELDS.forEach((field) => {
    const value = raw[field];
    if (typeof value === "string") {
      filters[field] = value;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      filters[field] = String(value);
    }
  });

  return filters;
}

/**
 * 将解析出的任意 JSON 规范化为完整状态。
 * @param {any} raw
 * @returns {Object}
 */
function normalizeState(raw) {
  const state = createDefaultState();

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return state;

  if (isValidProblemId(raw.lastProblemId)) {
    state.lastProblemId = raw.lastProblemId;
  }

  state.filters = normalizeFilters(raw.filters);

  if (raw.problems && typeof raw.problems === "object" && !Array.isArray(raw.problems)) {
    Object.keys(raw.problems).forEach((problemId) => {
      if (!isSafeKey(problemId) || !isValidProblemId(problemId)) return;
      state.problems[problemId] = normalizeProblemProgress(raw.problems[problemId]);
    });
  }

  return state;
}

/**
 * 从 localStorage 读取并规范化状态；任何异常都返回默认状态。
 * @returns {Object}
 */
function readState() {
  try {
    const storage = getStorage();
    if (!storage) return createDefaultState();

    const raw = storage.getItem(HOT100_STORAGE_KEY);
    if (!raw) return createDefaultState();

    return normalizeState(JSON.parse(raw));
  } catch (error) {
    return createDefaultState();
  }
}

/**
 * 写入状态；失败时静默返回 false，绝不向调用方抛异常。
 * @param {Object} state
 * @returns {boolean}
 */
function writeState(state) {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(HOT100_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 确保状态中存在某题的进度记录，并返回其引用。
 * @param {Object} state
 * @param {string} problemId
 * @returns {Object}
 */
function ensureProblemProgress(state, problemId) {
  if (!state.problems[problemId]) {
    state.problems[problemId] = createDefaultProblemProgress();
  }
  return state.problems[problemId];
}

/* --------------------------------------------------------------------------
   对外 API（HOT100_SPEC 5.6）
   -------------------------------------------------------------------------- */

/**
 * 读取完整 Hot 100 状态（规范化后的新对象，调用方可安全修改）。
 * @returns {Object}
 */
export function getHot100State() {
  return readState();
}

/**
 * 获取指定题目的进度；不存在或 ID 非法时返回“未开始”默认值。
 * @param {string} problemId
 * @returns {Object}
 */
export function getProblemProgress(problemId) {
  if (!isValidProblemId(problemId)) return createDefaultProblemProgress();
  return normalizeProblemProgress(readState().problems[problemId]);
}

/**
 * 手动标记题目状态。
 * - completed 时写入 completedAt（已有则保留）
 * - 取消完成时清空 completedAt
 * @param {string} problemId
 * @param {"not-started"|"in-progress"|"completed"} status
 * @returns {Object|null} 更新后的进度；参数非法时返回 null
 */
export function markProblemStatus(problemId, status) {
  if (!isValidProblemId(problemId) || !VALID_STATUSES.includes(status)) return null;

  const state = readState();
  const progress = ensureProblemProgress(state, problemId);
  const now = Date.now();

  progress.status = status;
  progress.completedAt = status === "completed" ? progress.completedAt || now : null;
  progress.updatedAt = now;

  writeState(state);
  return normalizeProblemProgress(progress);
}

/**
 * 记录一次场景访问：
 * - 去重写入 visitedScenes
 * - 更新 lastProblemId 与 updatedAt
 * - 若当前为 not-started，自动升为 in-progress
 * @param {string} problemId
 * @param {string} sceneId
 * @returns {Object|null} 更新后的进度；problemId 非法时返回 null
 */
export function recordSceneVisit(problemId, sceneId) {
  if (!isValidProblemId(problemId)) return null;

  const state = readState();
  const progress = ensureProblemProgress(state, problemId);

  if (typeof sceneId === "string" && sceneId && !progress.visitedScenes.includes(sceneId)) {
    progress.visitedScenes.push(sceneId);
  }

  if (progress.status === "not-started") {
    progress.status = "in-progress";
  }

  state.lastProblemId = problemId;
  progress.updatedAt = Date.now();

  writeState(state);
  return normalizeProblemProgress(progress);
}

/**
 * 保存单题自测成绩。
 * @param {string} problemId
 * @param {number} score 答对题数
 * @param {number} total 总题数
 * @returns {Object|null} 更新后的进度；参数非法时返回 null
 */
export function saveProblemQuizResult(problemId, score, total) {
  if (!isValidProblemId(problemId)) return null;

  const numericScore = Number(score);
  const numericTotal = Number(total);
  if (!Number.isFinite(numericScore) || !Number.isFinite(numericTotal) || numericTotal <= 0) {
    return null;
  }

  const safeTotal = Math.max(1, Math.round(numericTotal));
  const safeScore = Math.max(0, Math.min(safeTotal, Math.round(numericScore)));

  const state = readState();
  const progress = ensureProblemProgress(state, problemId);

  progress.quizScore = safeScore;
  progress.quizTotal = safeTotal;
  if (progress.status === "not-started") {
    progress.status = "in-progress";
  }
  progress.updatedAt = Date.now();

  writeState(state);
  return normalizeProblemProgress(progress);
}

/**
 * 返回上次访问的题目 ID（没有记录时返回 null）。
 * @returns {string|null}
 */
export function getLastVisitedProblemId() {
  return readState().lastProblemId;
}

/**
 * 合并写入题库首页筛选偏好（只接受 category / difficulty / status / query）。
 * @param {Partial<{ category: string, difficulty: string, status: string, query: string }>} filters
 * @returns {{ category: string, difficulty: string, status: string, query: string }}
 */
export function setHot100Filters(filters) {
  const state = readState();

  if (filters && typeof filters === "object" && !Array.isArray(filters)) {
    FILTER_FIELDS.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(filters, field)) return;
      const value = filters[field];
      if (typeof value === "string") {
        state.filters[field] = value;
      } else if (typeof value === "number" && Number.isFinite(value)) {
        state.filters[field] = String(value);
      } else if (value === null || value === undefined) {
        state.filters[field] = "";
      }
    });
  }

  state.filters = normalizeFilters(state.filters);
  writeState(state);
  return { ...state.filters };
}

/**
 * 仅重置 Hot 100 进度（逐题状态、上次访问题目），保留筛选偏好。
 * 全站主题 / 语言 / 预测模式与 16 专题进度不受影响。
 * @returns {Object} 重置后的完整状态
 */
export function resetHot100Progress() {
  const state = readState();
  state.problems = {};
  state.lastProblemId = null;
  writeState(state);
  return state;
}
