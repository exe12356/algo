/* ==========================================================================
   storage.js — 本地学习状态持久化（主 localStorage Key）
   Key: MAIN_STORAGE_KEY（见 storage-keys.js）
   结构: { theme, codeLang, predictMode, lastTopicId, topics }
   所有 localStorage 读写均包裹 try/catch，隐私模式或存储被禁用时优雅降级。
   Hot 100 独立进度由 hot100-storage.js 管理，本模块只在全局重置时清除它。
   ========================================================================== */

import { HOT100_STORAGE_KEY, MAIN_STORAGE_KEY } from "./storage-keys.js";

const VALID_STATUSES = ["not-started", "in-progress", "completed"];
const VALID_THEMES = ["light", "dark"];
const VALID_LANGS = ["py", "js"];

/**
 * 创建一个全新的默认状态对象（每次返回新引用，避免共享可变对象）。
 * @returns {{ theme: string, codeLang: string, predictMode: boolean, lastTopicId: string|null, topics: Object }}
 */
function createDefaultState() {
  return {
    theme: "light",
    codeLang: "py",
    predictMode: true,
    lastTopicId: null,
    topics: {},
  };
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
 * 安全移除指定 Key；失败时静默返回 false。
 * @param {string} key
 * @returns {boolean}
 */
function removeStorageItem(key) {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.removeItem(key);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 将任意原始记录规范化为合法的专题进度对象。
 * @param {any} raw
 * @returns {{ status: string, visitedLessons: string[], quizScore: number|null, quizTotal: number|null, updatedAt: number|null }}
 */
function normalizeTopicProgress(raw) {
  const progress = {
    status: "not-started",
    visitedLessons: [],
    quizScore: null,
    quizTotal: null,
    updatedAt: null,
  };

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return progress;

  if (VALID_STATUSES.includes(raw.status)) {
    progress.status = raw.status;
  }

  if (Array.isArray(raw.visitedLessons)) {
    const seen = new Set();
    raw.visitedLessons.forEach((lessonId) => {
      if (typeof lessonId === "string" && lessonId && !seen.has(lessonId)) {
        seen.add(lessonId);
        progress.visitedLessons.push(lessonId);
      }
    });
  }

  if (typeof raw.quizScore === "number" && Number.isFinite(raw.quizScore)) {
    progress.quizScore = raw.quizScore;
  }
  if (typeof raw.quizTotal === "number" && Number.isFinite(raw.quizTotal)) {
    progress.quizTotal = raw.quizTotal;
  }
  if (typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt)) {
    progress.updatedAt = raw.updatedAt;
  }

  return progress;
}

/**
 * 将解析出的任意 JSON 规范化为完整状态。
 * @param {any} raw
 * @returns {Object}
 */
function normalizeState(raw) {
  const state = createDefaultState();

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return state;

  if (VALID_THEMES.includes(raw.theme)) state.theme = raw.theme;
  if (VALID_LANGS.includes(raw.codeLang)) state.codeLang = raw.codeLang;
  if (typeof raw.predictMode === "boolean") state.predictMode = raw.predictMode;
  if (typeof raw.lastTopicId === "string" && raw.lastTopicId) {
    state.lastTopicId = raw.lastTopicId;
  }

  if (raw.topics && typeof raw.topics === "object" && !Array.isArray(raw.topics)) {
    Object.keys(raw.topics).forEach((topicId) => {
      if (!topicId) return;
      /* 避免异常数据通过对象原型键污染状态对象 */
      if (topicId === "__proto__" || topicId === "prototype" || topicId === "constructor") return;
      state.topics[topicId] = normalizeTopicProgress(raw.topics[topicId]);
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

    const raw = storage.getItem(MAIN_STORAGE_KEY);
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
    storage.setItem(MAIN_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 确保状态中存在某个专题的进度记录，并返回其引用。
 * @param {Object} state
 * @param {string} topicId
 * @returns {Object}
 */
function ensureTopicProgress(state, topicId) {
  if (!state.topics[topicId]) {
    state.topics[topicId] = normalizeTopicProgress(null);
  }
  return state.topics[topicId];
}

/* --------------------------------------------------------------------------
   对外 API
   -------------------------------------------------------------------------- */

/**
 * 应用主题到 <html data-theme="...">。
 * @param {"light"|"dark"} theme
 * @returns {"light"|"dark"} 实际应用的主题
 */
export function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  try {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.theme = next;
    }
  } catch (error) {
    /* 忽略 DOM 不可用等异常 */
  }
  return next;
}

/**
 * 读取完整状态（返回规范化后的新对象，调用方可安全修改）。
 * @returns {Object}
 */
export function getState() {
  return readState();
}

/**
 * 设置并持久化主题，同时立即应用到页面。
 * @param {"light"|"dark"} theme
 * @returns {"light"|"dark"}
 */
export function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  const state = readState();
  state.theme = next;
  writeState(state);
  applyTheme(next);
  return next;
}

/**
 * 设置代码语言偏好。
 * @param {"py"|"js"} lang
 * @returns {"py"|"js"}
 */
export function setCodeLang(lang) {
  const next = lang === "js" ? "js" : "py";
  const state = readState();
  state.codeLang = next;
  writeState(state);
  return next;
}

/**
 * 设置“预测下一步”挑战开关。
 * @param {boolean} enabled
 * @returns {boolean}
 */
export function setPredictMode(enabled) {
  const state = readState();
  state.predictMode = Boolean(enabled);
  writeState(state);
  return state.predictMode;
}

/**
 * 获取指定专题的进度（不存在时返回“未开始”默认值）。
 * @param {string} topicId
 * @returns {{ status: string, visitedLessons: string[], quizScore: number|null, quizTotal: number|null, updatedAt: number|null }}
 */
export function getTopicProgress(topicId) {
  if (!topicId) return normalizeTopicProgress(null);
  const state = readState();
  return normalizeTopicProgress(state.topics[topicId]);
}

/**
 * 手动标记专题学习状态。
 * @param {string} topicId
 * @param {"not-started"|"in-progress"|"completed"} status
 * @returns {Object|null} 更新后的进度；参数非法时返回 null
 */
export function markTopicStatus(topicId, status) {
  if (!topicId || !VALID_STATUSES.includes(status)) return null;

  const state = readState();
  const progress = ensureTopicProgress(state, topicId);
  progress.status = status;
  progress.updatedAt = Date.now();
  writeState(state);

  return normalizeTopicProgress(progress);
}

/**
 * 记录一次课时访问：
 * - 去重写入 visitedLessons
 * - 更新 lastTopicId 与 updatedAt
 * - 若当前为 not-started，自动升为 in-progress
 * @param {string} topicId
 * @param {string} lessonId
 * @returns {Object|null} 更新后的进度；topicId 缺失时返回 null
 */
export function recordLessonVisit(topicId, lessonId) {
  if (!topicId) return null;

  const state = readState();
  const progress = ensureTopicProgress(state, topicId);

  if (typeof lessonId === "string" && lessonId && !progress.visitedLessons.includes(lessonId)) {
    progress.visitedLessons.push(lessonId);
  }

  if (progress.status === "not-started") {
    progress.status = "in-progress";
  }

  state.lastTopicId = topicId;
  progress.updatedAt = Date.now();
  writeState(state);

  return normalizeTopicProgress(progress);
}

/**
 * 保存课后自测成绩。
 * @param {string} topicId
 * @param {number} score 答对题数
 * @param {number} total 总题数
 * @returns {Object|null} 更新后的进度；参数非法时返回 null
 */
export function saveQuizResult(topicId, score, total) {
  if (!topicId) return null;

  const numericScore = Number(score);
  const numericTotal = Number(total);
  if (!Number.isFinite(numericScore) || !Number.isFinite(numericTotal) || numericTotal <= 0) {
    return null;
  }

  const safeTotal = Math.max(1, Math.round(numericTotal));
  const safeScore = Math.max(0, Math.min(safeTotal, Math.round(numericScore)));

  const state = readState();
  const progress = ensureTopicProgress(state, topicId);

  progress.quizScore = safeScore;
  progress.quizTotal = safeTotal;
  if (progress.status === "not-started") {
    progress.status = "in-progress";
  }
  progress.updatedAt = Date.now();

  writeState(state);
  return normalizeTopicProgress(progress);
}

/**
 * 返回上次访问的专题 ID（没有记录时返回 null）。
 * @returns {string|null}
 */
export function getLastVisitedTopicId() {
  return readState().lastTopicId;
}

/**
 * 清空全部学习进度（专题状态、访问记录、测验得分、上次专题）
 * 并移除 Hot 100 进度，但保留主题、代码语言与“预测下一步”偏好。
 * @returns {Object} 重置后的完整状态
 */
export function resetAllProgress() {
  const state = readState();
  state.topics = {};
  state.lastTopicId = null;
  writeState(state);
  removeStorageItem(HOT100_STORAGE_KEY);
  return state;
}
