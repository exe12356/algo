/* ==========================================================================
   quiz.js — 课后交互自测组件
   - 点击选项立即判题（is-correct / is-wrong）并展开解析；
   - 全部答完后自动 saveQuizResult() 持久化并回调 onStatusChange()；
   - 提供“重做自测”与“标记本专题已完成 / 取消完成”（markTopicStatus）。
   ========================================================================== */

import { getTopicProgress, markTopicStatus, saveQuizResult } from "./storage.js";

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * 转义纯文本。
 * @param {any} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value).replace(
    /[&<>"']/g,
    (char) => HTML_ESCAPES[char]
  );
}

/** 把解析中的换行转成 <br>（输入已转义）。 */
function formatExplanation(text) {
  return escapeHtml(text || "暂无解析。").replace(/\n/g, "<br>");
}

/** 选项字母 A/B/C/D… */
function optionKey(index) {
  return String.fromCharCode(65 + index);
}

/**
 * 挂载课后自测。
 *
 * @param {HTMLElement} container
 * @param {Object} options
 * @param {string} options.topicId
 * @param {Array<{question: string, options: string[], answerIndex: number, explanation: string}>} options.questions
 * @param {(() => void)|null} [options.onStatusChange]
 * @returns {{ reset: () => void, refreshMarkButton: () => void } | null}
 */
export function mountQuiz(container, { topicId, questions, onStatusChange } = {}) {
  if (!container) return null;

  const list = Array.isArray(questions) ? questions.filter(Boolean) : [];
  const total = list.length;
  const answered = new Array(total).fill(null);
  let score = 0;
  let sessionSaved = false;

  const wrapper = document.createElement("div");

  const listEl = document.createElement("div");
  listEl.className = "quiz-list";

  if (!total) {
    listEl.innerHTML = '<div class="empty-state">本专题暂无自测题，先回顾上面的图解与动画吧。</div>';
  } else {
    listEl.innerHTML = list
      .map((question, index) => {
        const options = Array.isArray(question.options) ? question.options : [];
        return `
          <div class="quiz-item" data-question-index="${index}">
            <div class="quiz-question">
              <span class="quiz-number">${index + 1}</span>
              <span>${escapeHtml(question.question)}</span>
            </div>
            <div class="quiz-options">
              ${options
                .map(
                  (option, optionIndex) =>
                    `<button type="button" class="quiz-option" data-option-index="${optionIndex}">
                      <span class="opt-key">${optionKey(optionIndex)}</span>
                      <span>${escapeHtml(option)}</span>
                    </button>`
                )
                .join("")}
            </div>
            <div class="quiz-explanation" role="note"></div>
          </div>
        `;
      })
      .join("");
  }

  const footer = document.createElement("div");
  footer.className = "quiz-footer";
  footer.innerHTML = `
    <div class="quiz-score" data-role="quiz-score"><strong>0</strong><span>/ ${total} 题答对</span></div>
    <div class="quiz-actions">
      <button type="button" class="btn btn-sm" data-role="retake">重做自测</button>
      <button type="button" class="btn btn-primary btn-sm" data-role="mark-complete">标记本专题已完成</button>
    </div>
    <div class="quiz-complete-hint" data-role="hint">每题只有一次作答机会；全部答完后会自动保存成绩。</div>
  `;

  wrapper.appendChild(listEl);
  wrapper.appendChild(footer);

  container.innerHTML = "";
  container.appendChild(wrapper);

  const scoreEl = footer.querySelector('[data-role="quiz-score"] strong');
  const hintEl = footer.querySelector('[data-role="hint"]');
  const retakeBtn = footer.querySelector('[data-role="retake"]');
  const markBtn = footer.querySelector('[data-role="mark-complete"]');

  const DEFAULT_HINT = "每题只有一次作答机会；全部答完后会自动保存成绩。";

  function updateScore() {
    if (scoreEl) scoreEl.textContent = String(score);
  }

  function refreshMarkButton() {
    if (!markBtn || !topicId) return;
    const status = getTopicProgress(topicId).status;
    const isCompleted = status === "completed";
    markBtn.textContent = isCompleted ? "取消完成" : "标记本专题已完成";
    markBtn.classList.toggle("btn-primary", !isCompleted);
    markBtn.classList.toggle("btn-secondary", isCompleted);
  }

  function notifyStatusChange() {
    if (typeof onStatusChange === "function") onStatusChange();
  }

  function finishQuiz() {
    if (sessionSaved) return;
    sessionSaved = true;
    saveQuizResult(topicId, score, total);

    const percent = total ? Math.round((score / total) * 100) : 0;
    if (hintEl) {
      if (percent >= 60) {
        hintEl.textContent = `得分已保存（${score} / ${total}，${percent}%）。达到 60%，可以标记本专题为已完成。`;
      } else {
        hintEl.textContent = `得分已保存（${score} / ${total}，${percent}%）。建议重做自测或回看动画后再标记完成。`;
      }
    }

    notifyStatusChange();
  }

  function judge(questionIndex, optionIndex) {
    if (answered[questionIndex] !== null) return;
    const question = list[questionIndex];
    if (!question) return;

    const itemEl = listEl.querySelector(`[data-question-index="${questionIndex}"]`);
    if (!itemEl) return;

    const options = Array.from(itemEl.querySelectorAll(".quiz-option"));
    const answerIndex = Number(question.answerIndex);
    const isCorrect = optionIndex === answerIndex;

    answered[questionIndex] = { selected: optionIndex, correct: isCorrect };
    if (isCorrect) score += 1;

    itemEl.classList.add(isCorrect ? "is-correct" : "is-wrong");

    options.forEach((optionEl, index) => {
      optionEl.disabled = true;
      optionEl.classList.toggle("is-correct", index === answerIndex);
      optionEl.classList.toggle("is-wrong", index === optionIndex && !isCorrect);
      optionEl.setAttribute("aria-pressed", index === optionIndex ? "true" : "false");
    });

    const explanationEl = itemEl.querySelector(".quiz-explanation");
    if (explanationEl) {
      explanationEl.innerHTML = `<strong>解析：</strong>${formatExplanation(question.explanation)}`;
      explanationEl.classList.add("is-visible");
    }

    updateScore();

    if (answered.every((entry) => entry !== null)) {
      finishQuiz();
    }
  }

  if (total) {
    listEl.querySelectorAll(".quiz-item").forEach((itemEl) => {
      const questionIndex = Number(itemEl.getAttribute("data-question-index"));
      const optionsEl = itemEl.querySelector(".quiz-options");
      if (!optionsEl) return;

      optionsEl.addEventListener("click", (event) => {
        const button = event.target instanceof Element ? event.target.closest(".quiz-option") : null;
        if (!button || button.disabled) return;
        judge(questionIndex, Number(button.getAttribute("data-option-index")));
      });
    });
  }

  function reset() {
    answered.fill(null);
    score = 0;
    sessionSaved = false;
    updateScore();

    listEl.querySelectorAll(".quiz-item").forEach((itemEl) => {
      itemEl.classList.remove("is-correct", "is-wrong");
      itemEl.querySelectorAll(".quiz-option").forEach((optionEl) => {
        optionEl.disabled = false;
        optionEl.classList.remove("is-correct", "is-wrong");
        optionEl.removeAttribute("aria-pressed");
      });
      const explanationEl = itemEl.querySelector(".quiz-explanation");
      if (explanationEl) {
        explanationEl.classList.remove("is-visible");
        explanationEl.innerHTML = "";
      }
    });

    if (hintEl) hintEl.textContent = DEFAULT_HINT;
  }

  if (retakeBtn) retakeBtn.addEventListener("click", reset);

  if (markBtn) {
    markBtn.addEventListener("click", () => {
      if (!topicId) return;
      const current = getTopicProgress(topicId).status;
      markTopicStatus(topicId, current === "completed" ? "in-progress" : "completed");
      refreshMarkButton();
      notifyStatusChange();
    });
  }

  updateScore();
  refreshMarkButton();

  return { reset, refreshMarkButton };
}
