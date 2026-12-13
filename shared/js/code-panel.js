/* ==========================================================================
   code-panel.js — Python & JS/TS 双语代码面板 + 变量监视
   - 单遍正则词法高亮（注释 / 字符串 / 关键字 / 数字），逐段 HTML 转义。
     绝不对已生成的 <span> HTML 字符串做二次正则替换。
   - 行结构：.code-line > .ln + .lc
   - 变量面板：.vars-panel / .vars-list / .var-chip(.is-changed)
   ========================================================================== */

import { getState, setCodeLang } from "./storage.js";

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * 转义插入 HTML 的纯文本。
 * @param {any} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value).replace(
    /[&<>"']/g,
    (char) => HTML_ESCAPES[char]
  );
}

/** 需要着色的关键字（按 SPEC 第 5.3 节锁定）。 */
const KEYWORDS = [
  "def",
  "return",
  "if",
  "else",
  "elif",
  "for",
  "while",
  "in",
  "not",
  "and",
  "or",
  "True",
  "False",
  "None",
  "class",
  "function",
  "const",
  "let",
  "var",
  "of",
  "true",
  "false",
  "null",
  "new",
  "break",
  "continue",
  "import",
  "from",
  "as",
  "pass",
];

/**
 * 构建单遍分词正则：
 *   1) 注释（Python 用 #，JS 用 //）
 *   2) 字符串（"..." / '...' / `...`，支持反斜杠转义）
 *   3) 关键字
 *   4) 数字
 * 四类互斥，从左到右一次扫描完成。
 * @param {boolean} isPython
 * @returns {RegExp}
 */
function buildTokenRegex(isPython) {
  const comment = isPython ? "#[^\\n]*" : "\\/\\/[^\\n]*";
  return new RegExp(
    `(${comment})` +
      `|("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`)` +
      `|\\b(${KEYWORDS.join("|")})\\b` +
      `|(\\d+(?:\\.\\d+)?)`,
    "g"
  );
}

const TOKEN_REGEX = {
  py: buildTokenRegex(true),
  js: buildTokenRegex(false),
};

/**
 * 对单行代码做词法着色。返回安全 HTML 字符串（所有文本片段均先转义）。
 * @param {string} line
 * @param {"py"|"js"} lang
 * @returns {string}
 */
function highlightLine(line, lang) {
  const source = String(line === null || line === undefined ? "" : line);
  const regex = TOKEN_REGEX[lang] || TOKEN_REGEX.py;
  regex.lastIndex = 0;

  let html = "";
  let cursor = 0;
  let match = regex.exec(source);

  while (match) {
    if (match.index > cursor) {
      html += escapeHtml(source.slice(cursor, match.index));
    }

    let tokenClass = "tok-num";
    if (match[1]) tokenClass = "tok-cmt";
    else if (match[2]) tokenClass = "tok-str";
    else if (match[3]) tokenClass = "tok-kw";
    else tokenClass = "tok-num";

    html += `<span class="${tokenClass}">${escapeHtml(match[0])}</span>`;
    cursor = regex.lastIndex;

    if (match[0] === "") regex.lastIndex += 1;
    match = regex.exec(source);
  }

  if (cursor < source.length) {
    html += escapeHtml(source.slice(cursor));
  }

  return html;
}

/** 把任意变量值转成适合胶囊标签展示的字符串。 */
function formatValue(value) {
  if (value === null) return "null";
  if (value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch (error) {
    return String(value);
  }
}

/**
 * 创建双语代码面板 + 变量监视面板。
 *
 * @param {Object} options
 * @param {HTMLElement} options.codeContainer
 * @param {HTMLElement} [options.varsContainer]
 * @param {((lang: "py"|"js") => void)|null} [options.onLanguageChange]
 * @returns {{
 *   setCode: (code: {py?: string, js?: string}) => void,
 *   renderFrame: (frame: any) => void,
 *   setLanguage: (lang: "py"|"js") => void
 * }}
 */
export function createCodePanel({ codeContainer, varsContainer, onLanguageChange } = {}) {
  if (!codeContainer) {
    throw new Error("createCodePanel: 缺少 codeContainer");
  }

  const savedState = getState();
  let currentLang = savedState.codeLang === "js" ? "js" : "py";
  let code = { py: "", js: "" };
  let highlightedLines = [];
  let lastFrame = null;

  /* ---------- 代码面板骨架 ---------- */
  const panel = document.createElement("div");
  panel.className = "code-panel";
  panel.innerHTML = `
    <div class="code-tabs" role="tablist" aria-label="代码语言切换">
      <button type="button" class="code-tab" data-lang="py" role="tab" aria-selected="false">Python</button>
      <button type="button" class="code-tab" data-lang="js" role="tab" aria-selected="false">JavaScript</button>
      <span class="code-tabs-spacer"></span>
      <button type="button" class="btn btn-ghost btn-sm code-copy-btn" data-role="copy" title="复制当前语言代码">复制代码</button>
    </div>
    <div class="code-body" role="region" aria-label="算法代码" tabindex="0"></div>
  `;

  const copyBtn = panel.querySelector('[data-role="copy"]');
  if (copyBtn) {
    copyBtn.style.color = "#94a3b8";
    copyBtn.style.minHeight = "26px";
    copyBtn.style.padding = "2px 8px";
    copyBtn.style.fontSize = "0.72rem";
  }

  const codeBody = panel.querySelector(".code-body");
  const tabs = Array.from(panel.querySelectorAll(".code-tab"));

  codeContainer.innerHTML = "";
  codeContainer.appendChild(panel);

  /* ---------- 变量面板骨架 ---------- */
  let varsList = null;
  if (varsContainer) {
    const varsPanel = document.createElement("div");
    varsPanel.className = "vars-panel";
    varsPanel.innerHTML = `
      <div class="vars-head">
        <span class="vars-title">变量监视</span>
      </div>
      <div class="vars-list" aria-live="polite"></div>
    `;
    varsList = varsPanel.querySelector(".vars-list");
    varsContainer.innerHTML = "";
    varsContainer.appendChild(varsPanel);
  }

  /* ---------- 渲染辅助 ---------- */
  function updateTabs() {
    tabs.forEach((tab) => {
      const isActive = tab.getAttribute("data-lang") === currentLang;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
      tab.tabIndex = isActive ? 0 : -1;
    });
  }

  function renderCode() {
    const raw = currentLang === "js" ? code.js : code.py;
    const normalized = String(raw || "").replace(/\r\n?/g, "\n");
    const lines = normalized.split("\n");
    if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();

    if (!lines.length || (lines.length === 1 && lines[0] === "")) {
      codeBody.innerHTML = '<div class="code-line" data-line="1"><span class="ln">1</span><span class="lc">&#8203;</span></div>';
      return;
    }

    codeBody.innerHTML = lines
      .map((line, index) => {
        const content = highlightLine(line, currentLang) || "&#8203;";
        return `<div class="code-line" data-line="${index + 1}"><span class="ln">${index + 1}</span><span class="lc">${content}</span></div>`;
      })
      .join("");
  }

  function applyHighlight(lines) {
    const numbers = Array.isArray(lines)
      ? lines
          .map((value) => Number(value))
          .filter((value) => Number.isInteger(value) && value > 0)
      : [];

    highlightedLines = numbers;
    const wanted = new Set(numbers);
    const highlightedEls = [];

    codeBody.querySelectorAll(".code-line").forEach((lineEl) => {
      const lineNo = Number(lineEl.getAttribute("data-line"));
      const isOn = wanted.has(lineNo);
      lineEl.classList.toggle("is-highlighted", isOn);
      if (isOn) highlightedEls.push(lineEl);
    });

    if (!highlightedEls.length) return;

    window.requestAnimationFrame(() => {
      if (!codeBody.isConnected || codeBody.offsetParent === null) return;
      const bodyRect = codeBody.getBoundingClientRect();
      const outOfView = highlightedEls.find((lineEl) => {
        if (!lineEl.isConnected) return false;
        const lineRect = lineEl.getBoundingClientRect();
        return lineRect.top < bodyRect.top || lineRect.bottom > bodyRect.bottom;
      });
      if (outOfView) {
        outOfView.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }

  function renderVars(variables) {
    if (!varsList) return;

    if (!Array.isArray(variables) || variables.length === 0) {
      varsList.innerHTML = '<span class="vars-empty">本步暂无变量</span>';
      return;
    }

    varsList.innerHTML = variables
      .map((variable) => {
        const item = variable || {};
        const changed = item.changed ? " is-changed" : "";
        return `<span class="var-chip${changed}"><span class="var-name">${escapeHtml(
          item.name
        )}</span><span class="var-value">${escapeHtml(formatValue(item.value))}</span></span>`;
      })
      .join("");
  }

  /* ---------- 复制代码 ---------- */
  async function copyCurrentCode() {
    const text = currentLang === "js" ? code.js : code.py;
    let ok = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(String(text || ""));
        ok = true;
      }
    } catch (error) {
      ok = false;
    }

    if (!ok) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = String(text || "");
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch (error) {
        ok = false;
      }
    }

    if (!copyBtn) return;
    const original = "复制代码";
    copyBtn.textContent = ok ? "已复制" : "复制失败";
    window.setTimeout(() => {
      copyBtn.textContent = original;
    }, 1200);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", copyCurrentCode);
  }

  /* ---------- 语言切换 ---------- */
  function setLanguage(lang) {
    const next = lang === "js" ? "js" : "py";
    const changed = next !== currentLang;
    currentLang = next;
    updateTabs();

    if (!changed) return;
    renderCode();
    if (lastFrame) renderFrame(lastFrame);
    else applyHighlight([]);
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const lang = tab.getAttribute("data-lang") === "js" ? "js" : "py";
      const changed = lang !== currentLang;
      setLanguage(lang);
      setCodeLang(lang);
      if (changed && typeof onLanguageChange === "function") {
        onLanguageChange(lang);
      }
    });
  });

  /* ---------- 对外 API ---------- */
  function setCode(nextCode) {
    const source = nextCode || {};
    code = {
      py: String(source.py === null || source.py === undefined ? "" : source.py),
      js: String(source.js === null || source.js === undefined ? "" : source.js),
    };
    highlightedLines = [];
    lastFrame = null;
    renderCode();
    applyHighlight([]);
  }

  function renderFrame(frame) {
    if (!frame || typeof frame !== "object") {
      lastFrame = null;
      applyHighlight([]);
      renderVars([]);
      return;
    }

    lastFrame = frame;
    const codeLines = frame.codeLines && typeof frame.codeLines === "object" ? frame.codeLines : {};
    applyHighlight(codeLines[currentLang]);
    renderVars(frame.variables);
  }

  updateTabs();
  renderCode();

  return { setCode, renderFrame, setLanguage };
}
