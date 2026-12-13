/* ==========================================================================
   player.js — 步进动画播放器
   控件：重置 / 上一步 / 播放暂停 / 下一步 / 倍速 / 进度条 / 步骤计数
        “预测下一步”挑战开关（与 storage.js 同步）
   快捷键：Space 播放暂停、ArrowLeft 上一步、ArrowRight 下一步、R 重置
   预计算帧模型：播放器只维护 currentStep 整数，所有操作幂等渲染。
   ========================================================================== */

import { getState, setPredictMode } from "./storage.js";

const SPEEDS = [
  { value: 1800, label: "0.5x" },
  { value: 900, label: "1x" },
  { value: 600, label: "1.5x" },
  { value: 450, label: "2x" },
];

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

/** 焦点是否位于可输入控件内（此时不响应全局快捷键）。 */
function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

/**
 * 创建步进动画播放器。
 *
 * @param {Object} options
 * @param {HTMLElement} options.controlsContainer
 * @param {HTMLElement} [options.explainContainer]
 * @param {HTMLElement} [options.predictContainer]
 * @param {((frame: any, index: number, frames: any[]) => void)|null} [options.onFrameChange]
 * @returns {{
 *   setFrames: (frames: any[]) => void,
 *   goTo: (index: number) => void,
 *   play: () => void,
 *   pause: () => void,
 *   reset: () => void,
 *   destroy: () => void
 * }}
 */
export function createPlayer({
  controlsContainer,
  explainContainer,
  predictContainer,
  onFrameChange,
} = {}) {
  if (!controlsContainer) {
    throw new Error("createPlayer: 缺少 controlsContainer");
  }

  const savedState = getState();
  let frames = [];
  let currentStep = 0;
  let playing = false;
  let intervalMs = 900;
  let timer = null;
  let predictEnabled = savedState.predictMode !== false;

  const passedPrompts = new Set();
  const dismissedPrompts = new Set();
  let activePromptStep = null;
  let activePrompt = null;

  /* ---------- 控制条 ---------- */
  controlsContainer.innerHTML = `
    <div class="player-controls" role="group" aria-label="动画播放控制">
      <button type="button" class="btn player-btn" data-action="reset" title="重置 (R)">⟲ 重置</button>
      <button type="button" class="btn player-btn" data-action="prev" title="上一步 (←)">◀ 上一步</button>
      <button type="button" class="btn player-btn" data-action="play" title="播放 / 暂停 (空格)">▶ 播放</button>
      <button type="button" class="btn player-btn" data-action="next" title="下一步 (→)">下一步 ▶</button>
      <select class="select speed-select" data-role="speed" aria-label="播放速度">
        ${SPEEDS.map(
          (speed) =>
            `<option value="${speed.value}"${speed.value === 900 ? " selected" : ""}>${speed.label}</option>`
        ).join("")}
      </select>
      <label class="checkbox-label predict-toggle">
        <input type="checkbox" data-role="predict"${predictEnabled ? " checked" : ""} />
        <span>预测下一步</span>
      </label>
      <div class="player-progress">
        <input type="range" data-role="progress" min="0" max="0" step="1" value="0" aria-label="动画播放进度" />
        <span class="step-counter" data-role="counter">0 / 0</span>
      </div>
    </div>
  `;

  const resetBtn = controlsContainer.querySelector('[data-action="reset"]');
  const prevBtn = controlsContainer.querySelector('[data-action="prev"]');
  const playBtn = controlsContainer.querySelector('[data-action="play"]');
  const nextBtn = controlsContainer.querySelector('[data-action="next"]');
  const speedSelect = controlsContainer.querySelector('[data-role="speed"]');
  const predictToggle = controlsContainer.querySelector('[data-role="predict"]');
  const rangeInput = controlsContainer.querySelector('[data-role="progress"]');
  const counterEl = controlsContainer.querySelector('[data-role="counter"]');

  /* ---------- 步骤解说 ---------- */
  let stepBadge = null;
  let stepTitle = null;
  let stepDesc = null;
  if (explainContainer) {
    explainContainer.innerHTML = `
      <div class="step-explain-card">
        <div class="step-title">
          <span class="step-index-badge" data-role="step-badge">0</span>
          <span data-role="step-title">准备开始</span>
        </div>
        <div class="step-description" data-role="step-desc">点击“播放”或“下一步”开始分步演示。</div>
      </div>
    `;
    stepBadge = explainContainer.querySelector('[data-role="step-badge"]');
    stepTitle = explainContainer.querySelector('[data-role="step-title"]');
    stepDesc = explainContainer.querySelector('[data-role="step-desc"]');
  }

  /* ---------- 预测下一步卡片 ---------- */
  let predictCard = null;
  let predictQuestionEl = null;
  let predictOptionsEl = null;
  let predictExplainEl = null;
  let predictContinueBtn = null;
  let predictNextBtn = null;
  let predictSkipBtn = null;

  if (predictContainer) {
    predictContainer.innerHTML = `
      <div class="predict-card" data-role="predict-card" hidden>
        <div class="predict-head"><span aria-hidden="true">⚡</span> 预测下一步</div>
        <div class="predict-question" data-role="predict-question"></div>
        <div class="predict-options" data-role="predict-options"></div>
        <div class="predict-explanation" data-role="predict-explanation"></div>
        <div class="predict-actions">
          <button type="button" class="btn btn-primary btn-sm" data-predict-action="continue" hidden>继续播放</button>
          <button type="button" class="btn btn-sm" data-predict-action="next" hidden>下一步</button>
          <button type="button" class="btn btn-ghost btn-sm" data-predict-action="skip">跳过本题</button>
        </div>
      </div>
    `;
    predictCard = predictContainer.querySelector('[data-role="predict-card"]');
    predictQuestionEl = predictContainer.querySelector('[data-role="predict-question"]');
    predictOptionsEl = predictContainer.querySelector('[data-role="predict-options"]');
    predictExplainEl = predictContainer.querySelector('[data-role="predict-explanation"]');
    predictContinueBtn = predictContainer.querySelector('[data-predict-action="continue"]');
    predictNextBtn = predictContainer.querySelector('[data-predict-action="next"]');
    predictSkipBtn = predictContainer.querySelector('[data-predict-action="skip"]');
  }

  /* ---------- 基础 UI 同步 ---------- */
  function updateControls() {
    const total = frames.length;
    const hasFrames = total > 0;
    const atStart = currentStep <= 0;
    const atEnd = !hasFrames || currentStep >= total - 1;

    if (resetBtn) resetBtn.disabled = !hasFrames;
    if (prevBtn) prevBtn.disabled = !hasFrames || atStart;
    if (nextBtn) nextBtn.disabled = !hasFrames || atEnd;
    if (playBtn) {
      playBtn.disabled = !hasFrames;
      playBtn.classList.toggle("is-playing", playing);
      playBtn.textContent = playing ? "❚❚ 暂停" : "▶ 播放";
      playBtn.setAttribute("aria-label", playing ? "暂停动画" : "播放动画");
    }
    if (rangeInput) {
      rangeInput.disabled = !hasFrames;
      rangeInput.max = String(Math.max(0, total - 1));
      rangeInput.value = String(hasFrames ? currentStep : 0);
    }
    if (counterEl) {
      counterEl.textContent = `${hasFrames ? currentStep + 1 : 0} / ${total}`;
    }
  }

  function hidePredict() {
    activePromptStep = null;
    activePrompt = null;
    if (!predictCard) return;

    predictCard.hidden = true;
    if (predictQuestionEl) predictQuestionEl.textContent = "";
    if (predictOptionsEl) predictOptionsEl.innerHTML = "";
    if (predictExplainEl) {
      predictExplainEl.classList.remove("is-visible");
      predictExplainEl.textContent = "";
    }
    if (predictContinueBtn) predictContinueBtn.hidden = true;
    if (predictNextBtn) predictNextBtn.hidden = true;
    if (predictSkipBtn) predictSkipBtn.hidden = false;
  }

  function showPredictExplanation(prompt, correct) {
    if (!predictExplainEl) return;
    const fallback = correct
      ? "回答正确！记住这个判断依据，继续观察后面的步骤。"
      : "这个选项还不对。结合当前变量和图示再想一想，可以重新选择或跳过。";
    predictExplainEl.textContent = prompt.explanation || fallback;
    predictExplainEl.classList.add("is-visible");
  }

  function showPredict(stepIndex, prompt) {
    if (!predictCard) return;
    if (activePromptStep === stepIndex) return;

    activePromptStep = stepIndex;
    activePrompt = prompt;

    if (predictQuestionEl) {
      predictQuestionEl.textContent = prompt.question || "下一步会发生什么？";
    }

    const options = Array.isArray(prompt.options) ? prompt.options : [];
    if (predictOptionsEl) {
      predictOptionsEl.innerHTML = options
        .map(
          (option, index) =>
            `<button type="button" class="predict-option" data-option="${index}">${escapeHtml(
              option
            )}</button>`
        )
        .join("");
    }

    if (predictExplainEl) {
      predictExplainEl.classList.remove("is-visible");
      predictExplainEl.textContent = "";
    }
    if (predictContinueBtn) predictContinueBtn.hidden = true;
    if (predictNextBtn) predictNextBtn.hidden = true;
    if (predictSkipBtn) predictSkipBtn.hidden = false;

    predictCard.hidden = false;
    pause();
  }

  function syncPredict(frame) {
    if (!predictEnabled || !frame || !frame.quizPrompt) {
      if (activePromptStep !== null) hidePredict();
      return;
    }

    const stepIndex = currentStep;
    if (passedPrompts.has(stepIndex) || dismissedPrompts.has(stepIndex)) {
      if (activePromptStep !== null) hidePredict();
      return;
    }

    const prompt = frame.quizPrompt;
    const options = Array.isArray(prompt.options) ? prompt.options : [];
    const answerIndex = Number(prompt.answerIndex);

    if (
      !prompt.question ||
      options.length === 0 ||
      !Number.isInteger(answerIndex) ||
      answerIndex < 0 ||
      answerIndex >= options.length
    ) {
      dismissedPrompts.add(stepIndex);
      if (activePromptStep !== null) hidePredict();
      return;
    }

    showPredict(stepIndex, prompt);
  }

  /* ---------- 单帧渲染 ---------- */
  function renderCurrentFrame() {
    const frame = frames[currentStep] || null;
    updateControls();

    if (!frame) {
      if (stepBadge) stepBadge.textContent = "0";
      if (stepTitle) stepTitle.textContent = "准备开始";
      if (stepDesc) stepDesc.textContent = "暂无可播放的步骤。";
      return;
    }

    if (stepBadge) stepBadge.textContent = String(currentStep + 1);
    if (stepTitle) stepTitle.textContent = frame.title || `第 ${currentStep + 1} 步`;
    if (stepDesc) stepDesc.textContent = frame.description || "";

    if (typeof onFrameChange === "function") {
      try {
        onFrameChange(frame, currentStep, frames);
      } catch (error) {
        console.error("[player] onFrameChange 回调异常：", error);
      }
    }

    syncPredict(frame);
  }

  /* ---------- 播放循环 ---------- */
  function tick() {
    if (!playing) return;
    timer = null;

    if (currentStep >= frames.length - 1) {
      pause();
      return;
    }

    currentStep += 1;
    hidePredict();
    renderCurrentFrame();

    if (!playing) return;
    timer = window.setTimeout(tick, intervalMs);
  }

  function pause() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
    playing = false;
    updateControls();
  }

  function play() {
    if (!frames.length || playing) return;
    if (activePromptStep !== null) {
      if (!passedPrompts.has(activePromptStep)) return;
      hidePredict();
    }

    if (currentStep >= frames.length - 1) {
      currentStep = 0;
      hidePredict();
      renderCurrentFrame();
      if (activePromptStep !== null && !passedPrompts.has(activePromptStep)) return;
    }

    playing = true;
    updateControls();
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(tick, intervalMs);
  }

  function goTo(index) {
    if (!frames.length) return;
    const numeric = Number(index);
    if (!Number.isFinite(numeric)) return;

    const next = Math.min(Math.max(Math.round(numeric), 0), frames.length - 1);
    if (next === currentStep) {
      updateControls();
      return;
    }

    currentStep = next;
    hidePredict();
    renderCurrentFrame();
  }

  function reset() {
    pause();
    currentStep = 0;
    hidePredict();
    renderCurrentFrame();
  }

  function setFrames(nextFrames) {
    pause();
    frames = Array.isArray(nextFrames) ? nextFrames.slice() : [];
    currentStep = 0;
    passedPrompts.clear();
    dismissedPrompts.clear();
    hidePredict();
    renderCurrentFrame();
  }

  function setSpeed(value) {
    const numeric = Number(value);
    intervalMs = SPEEDS.some((speed) => speed.value === numeric) ? numeric : 900;
    if (playing) {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(tick, intervalMs);
    }
  }

  /* ---------- 预测卡片交互 ---------- */
  if (predictOptionsEl) {
    predictOptionsEl.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest(".predict-option") : null;
      if (!button || activePromptStep === null || !activePrompt) return;
      if (button.disabled) return;

      const optionIndex = Number(button.getAttribute("data-option"));
      const answerIndex = Number(activePrompt.answerIndex);
      const options = Array.from(predictOptionsEl.querySelectorAll(".predict-option"));

      if (optionIndex === answerIndex) {
        passedPrompts.add(activePromptStep);
        options.forEach((option) => {
          option.disabled = true;
          option.classList.toggle("is-correct", Number(option.getAttribute("data-option")) === answerIndex);
        });
        showPredictExplanation(activePrompt, true);
        if (predictSkipBtn) predictSkipBtn.hidden = true;
        if (predictContinueBtn) predictContinueBtn.hidden = false;
        if (predictNextBtn) predictNextBtn.hidden = currentStep >= frames.length - 1;
      } else {
        button.disabled = true;
        button.classList.add("is-wrong");
        button.classList.remove("is-correct");
        showPredictExplanation(activePrompt, false);
      }
    });
  }

  if (predictContinueBtn) {
    predictContinueBtn.addEventListener("click", () => {
      if (activePromptStep !== null) passedPrompts.add(activePromptStep);
      hidePredict();
      if (currentStep < frames.length - 1) {
        currentStep += 1;
        renderCurrentFrame();
        play();
      }
    });
  }

  if (predictNextBtn) {
    predictNextBtn.addEventListener("click", () => {
      if (activePromptStep !== null) passedPrompts.add(activePromptStep);
      hidePredict();
      if (currentStep < frames.length - 1) {
        currentStep += 1;
        renderCurrentFrame();
      }
    });
  }

  if (predictSkipBtn) {
    predictSkipBtn.addEventListener("click", () => {
      if (activePromptStep !== null) dismissedPrompts.add(activePromptStep);
      hidePredict();
    });
  }

  /* ---------- 控件事件 ---------- */
  if (resetBtn) resetBtn.addEventListener("click", reset);

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      pause();
      goTo(currentStep - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      pause();
      goTo(currentStep + 1);
    });
  }

  if (playBtn) {
    playBtn.addEventListener("click", () => {
      if (playing) pause();
      else play();
    });
  }

  if (speedSelect) {
    speedSelect.addEventListener("change", () => setSpeed(speedSelect.value));
  }

  if (rangeInput) {
    rangeInput.addEventListener("input", () => {
      const targetStep = Number(rangeInput.value);
      pause();
      goTo(targetStep);
    });
  }

  if (predictToggle) {
    predictToggle.addEventListener("change", () => {
      predictEnabled = predictToggle.checked;
      setPredictMode(predictEnabled);

      if (!predictEnabled) {
        hidePredict();
        return;
      }

      const frame = frames[currentStep] || null;
      syncPredict(frame);
      if (activePromptStep !== null && !passedPrompts.has(activePromptStep)) pause();
    });
  }

  /* ---------- 键盘快捷键 ---------- */
  function handleKeydown(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;

    /* 隐藏的课时面板（display:none）不响应快捷键 */
    if (!controlsContainer.isConnected) return;
    if (controlsContainer.offsetParent === null) return;

    if (event.key === " ") {
      event.preventDefault();
      if (playing) pause();
      else play();
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      pause();
      goTo(currentStep - 1);
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      pause();
      goTo(currentStep + 1);
      return;
    }

    if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      reset();
    }
  }

  document.addEventListener("keydown", handleKeydown);

  function destroy() {
    pause();
    document.removeEventListener("keydown", handleKeydown);
    hidePredict();
  }

  updateControls();

  return { setFrames, goTo, play, pause, reset, destroy };
}
