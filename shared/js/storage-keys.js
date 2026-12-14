/* ==========================================================================
   storage-keys.js — localStorage Key 常量的唯一来源
   - MAIN_STORAGE_KEY：16 专题进度 + 全站偏好（主题 / 语言 / 预测模式）
   - HOT100_STORAGE_KEY：LeetCode Hot 100 题库进度与筛选偏好
   其他模块必须从这里导入，禁止再手写字符串字面量。
   ========================================================================== */

/** 主状态 Key：16 专题进度与全站偏好。 */
export const MAIN_STORAGE_KEY = "algo_tutorial_state_v1";

/** Hot 100 题库状态 Key：逐题进度、上次访问题目与筛选偏好。 */
export const HOT100_STORAGE_KEY = "algo_hot100_state_v1";
