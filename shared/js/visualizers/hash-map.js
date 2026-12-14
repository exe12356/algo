/* ==========================================================================
   hash-map.js — HOT100 6.5 哈希表 / 计数面板可视化器
   纯原生 SVG，无任何第三方依赖。

   数据契约（HOT100_SPEC 6.5）：
   {
     type: "hash-map",
     buckets: [{ key, items: [{ key, value, state }] | 原始值, state }],
     probePath?: [key | { key, state, label }],
     hotKey?: string | number,
     highlightEntry?: string | { key, index },
     collisionChain?: [key] | { key, items } | true,
     sidePanel?: [{ label, value, state } | { title, items }],
     capacity?: number
   }

   绘制要点：
   1. 桶卡片网格 + 键值胶囊；同一桶中多个条目用竖向链连接。
   2. probePath 以顶部“探测路径”芯片展示，并在对应桶上标序号 / 虚线框。
   3. hotKey 微光高亮；collisionChain 高亮冲突链。
   4. 右侧始终提供计数面板（sidePanel 为空时按条目键自动聚合）。
   所有坐标基于 viewBox="0 0 760 360"，任何字段缺失都退化为可读画面。
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEW_W = 760;
const VIEW_H = 360;

const STATES = ["idle", "active", "swap", "done", "error"];
const STATE_CLASS = {
  idle: "state-idle",
  active: "state-active",
  swap: "state-swap",
  done: "state-done",
  error: "state-error",
};

const MAIN_LEFT = 16;
const MAIN_RIGHT = 536;
const PANEL_X = 548;
const PANEL_Y = 44;
const PANEL_W = 196;
const PANEL_H = 298;
const GRID_BOTTOM = 342;

/* ------------------------------ 基础工具 ------------------------------ */

function prepare(svgEl) {
  if (!svgEl || typeof svgEl.setAttribute !== "function" || typeof document === "undefined") {
    return false;
  }
  svgEl.setAttribute("viewBox", `0 0 ${VIEW_W} ${VIEW_H}`);
  svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svgEl.setAttribute("class", "viz-svg");
  svgEl.setAttribute("role", "img");
  if (typeof svgEl.replaceChildren === "function") {
    svgEl.replaceChildren();
  } else {
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
  }
  return true;
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((name) => {
    const value = attrs[name];
    if (value === null || value === undefined || value === false) return;
    if (name === "text") {
      node.textContent = String(value);
      return;
    }
    node.setAttribute(name, String(value));
  });
  return node;
}

function addText(parent, content, x, y, className, extra = {}) {
  const node = el("text", Object.assign({ x, y, class: className }, extra));
  node.textContent = content === null || content === undefined ? "" : String(content);
  if (parent) parent.appendChild(node);
  return node;
}

function stateClass(state) {
  return STATE_CLASS[STATES.indexOf(state) >= 0 ? state : "idle"];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function display(value) {
  if (value === null || value === undefined) return "–";
  if (typeof value === "number" && !Number.isFinite(value)) return "–";
  if (typeof value === "object") return "–";
  return String(value);
}

function safeId(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number" && !Number.isFinite(value)) return fallback;
  if (typeof value === "object") return fallback;
  const text = String(value);
  return text ? text : fallback;
}

function isCJK(ch) {
  return /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch);
}

function textWidth(str, fontSize) {
  const value = str === null || str === undefined ? "" : String(str);
  let width = 0;
  for (const ch of value) width += isCJK(ch) ? fontSize : fontSize * 0.6;
  return width;
}

function fitText(str, maxWidth, fontSize) {
  const value = str === null || str === undefined ? "" : String(str);
  if (maxWidth <= 0) return "";
  if (textWidth(value, fontSize) <= maxWidth) return value;
  const ellipsisWidth = fontSize;
  let width = 0;
  let out = "";
  for (const ch of value) {
    const w = isCJK(ch) ? fontSize : fontSize * 0.6;
    if (width + w + ellipsisWidth > maxWidth) break;
    out += ch;
    width += w;
  }
  return out ? out + "…" : "…";
}

function drawEmptyState(svgEl, title, hint) {
  svgEl.appendChild(
    el("rect", {
      x: 60,
      y: 92,
      width: 640,
      height: 176,
      rx: 16,
      class: "viz-panel",
      style: "fill: none; stroke-dasharray: 6 5;",
    })
  );
  addText(svgEl, title, 380, 166, "", {
    "text-anchor": "middle",
    "font-size": 15,
    style: "fill: var(--text-muted);",
  });
  if (hint) {
    addText(svgEl, hint, 380, 196, "", {
      "text-anchor": "middle",
      "font-size": 12,
      style: "fill: var(--text-muted);",
    });
  }
}

/* ------------------------------ 数据规整 ------------------------------ */

function normalizeEntry(raw, index) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const key = safeId(
      raw.key !== undefined && raw.key !== null
        ? raw.key
        : raw.label !== undefined && raw.label !== null
          ? raw.label
          : raw.value,
      "e" + index
    );
    const value =
      raw.value !== undefined && raw.value !== null
        ? raw.value
        : raw.count !== undefined && raw.count !== null
          ? raw.count
          : raw.num;
    return {
      key,
      value,
      label:
        raw.label !== undefined && raw.label !== null ? display(raw.label) : "",
      state: raw.state,
      raw,
    };
  }
  return {
    key: safeId(raw, "e" + index),
    value: null,
    label: "",
    state: undefined,
    raw,
  };
}

function entryLabel(entry) {
  if (entry.value === null || entry.value === undefined || entry.value === "") {
    return entry.label || entry.key;
  }
  if (entry.key === String(entry.value)) return entry.key;
  return entry.label ? entry.label : `${entry.key}: ${display(entry.value)}`;
}

function normalizeBuckets(rawBuckets) {
  if (!Array.isArray(rawBuckets)) return [];
  const buckets = [];
  rawBuckets.slice(0, 15).forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    const key =
      raw.key !== undefined && raw.key !== null
        ? safeId(raw.key, String(index))
        : raw.id !== undefined && raw.id !== null
          ? safeId(raw.id, String(index))
          : String(index);
    const rawItems = Array.isArray(raw.items)
      ? raw.items
      : Array.isArray(raw.entries)
        ? raw.entries
        : [];
    buckets.push({
      key,
      items: rawItems.slice(0, 12).map(normalizeEntry),
      state: raw.state,
      raw,
    });
  });
  return buckets;
}

function normalizeProbe(raw) {
  if (!Array.isArray(raw)) return [];
  const list = [];
  raw.slice(0, 12).forEach((step, index) => {
    if (step && typeof step === "object" && !Array.isArray(step)) {
      const key = safeId(
        step.key !== undefined && step.key !== null
          ? step.key
          : step.bucket !== undefined && step.bucket !== null
            ? step.bucket
            : step.label,
        String(index)
      );
      list.push({
        key,
        label: step.label === undefined || step.label === null ? key : display(step.label),
        state: step.state,
      });
    } else if (step !== null && step !== undefined) {
      const key = safeId(step, String(index));
      list.push({ key, label: key, state: undefined });
    }
  });
  return list;
}

function normalizeSidePanel(raw, buckets) {
  const rows = [];
  if (Array.isArray(raw)) {
    raw.slice(0, 10).forEach((entry, index) => {
      if (entry === null || entry === undefined || entry === false) return;
      if (typeof entry !== "object" || Array.isArray(entry)) {
        rows.push({ label: String(entry), value: "", state: undefined, ratio: 0 });
        return;
      }
      let label =
        entry.label !== undefined && entry.label !== null
          ? String(entry.label)
          : entry.title !== undefined && entry.title !== null
            ? String(entry.title)
            : entry.key !== undefined && entry.key !== null
              ? String(entry.key)
              : "项目 " + (index + 1);
      let value =
        entry.value !== undefined && entry.value !== null
          ? display(entry.value)
          : entry.count !== undefined && entry.count !== null
            ? display(entry.count)
            : entry.badge !== undefined && entry.badge !== null
              ? display(entry.badge)
              : "";
      if (Array.isArray(entry.items)) {
        value = entry.items.slice(0, 5).map(display).join(" · ");
      }
      rows.push({
        label,
        value,
        state: entry.state,
        ratio: Math.max(0, Math.min(1, toNumber(entry.ratio, 0))),
      });
    });
  }

  if (rows.length > 0) {
    const numeric = rows
      .map((row) => Number(row.value))
      .filter((value) => Number.isFinite(value) && value > 0);
    const max = numeric.length ? Math.max.apply(null, numeric) : 0;
    if (max > 0) {
      rows.forEach((row) => {
        if (!row.ratio) {
          const value = Number(row.value);
          if (Number.isFinite(value) && value > 0) row.ratio = value / max;
        }
      });
    }
    return rows;
  }

  // sidePanel 缺失时按条目键聚合计数，保证始终有“计数面板”
  const counts = new Map();
  buckets.forEach((bucket) => {
    if (bucket.items.length === 0) {
      const label = "桶 " + bucket.key;
      counts.set(label, (counts.get(label) || 0) + 0);
      return;
    }
    bucket.items.forEach((entry) => {
      const key = entry.label || entry.key;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  });
  if (counts.size === 0) {
    buckets.slice(0, 7).forEach((bucket) => {
      counts.set("桶 " + bucket.key, 0);
    });
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const max = sorted.length ? Math.max(1, sorted[0][1]) : 1;
  return sorted.slice(0, 8).map(([label, count]) => ({
    label,
    value: String(count),
    ratio: count / max,
    state: count > 1 ? "active" : undefined,
  }));
}

function normalizeHighlight(raw) {
  if (raw === null || raw === undefined || raw === false) return null;
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const key =
      raw.key !== undefined && raw.key !== null
        ? safeId(raw.key, null)
        : raw.bucket !== undefined && raw.bucket !== null
          ? safeId(raw.bucket, null)
          : null;
    const rawIndex =
      raw.index !== undefined && raw.index !== null
        ? raw.index
        : raw.entryIndex !== undefined
          ? raw.entryIndex
          : null;
    const index = rawIndex === null ? null : Math.trunc(toNumber(rawIndex, -1));
    return { key, index: index === null || index < 0 ? null : index };
  }
  return { key: safeId(raw, null), index: null };
}

function collisionKeySet(raw) {
  const set = new Set();
  if (!raw) return set;
  if (Array.isArray(raw)) {
    raw.forEach((item) => {
      if (item && typeof item === "object") {
        if (item.key !== undefined && item.key !== null) set.add(String(item.key));
        if (Array.isArray(item.items)) {
          item.items.forEach((entry) => {
            if (entry && typeof entry === "object") {
              if (entry.key !== undefined) set.add(String(entry.key));
            } else if (entry !== null && entry !== undefined) {
              set.add(String(entry));
            }
          });
        }
      } else if (item !== null && item !== undefined) {
        set.add(String(item));
      }
    });
  } else if (raw && typeof raw === "object") {
    if (raw.key !== undefined && raw.key !== null) set.add(String(raw.key));
    if (Array.isArray(raw.items)) {
      raw.items.forEach((entry) => {
        if (entry && typeof entry === "object") {
          if (entry.key !== undefined) set.add(String(entry.key));
        } else if (entry !== null && entry !== undefined) {
          set.add(String(entry));
        }
      });
    }
  }
  return set;
}

/* ------------------------------ 顶部统计 ------------------------------ */

function drawSummary(svgEl, data, used, collisions, capacity) {
  const load = capacity > 0 ? Math.round((used / capacity) * 100) : null;
  const items = [
    { label: "容量", value: capacity > 0 ? String(capacity) : "—" },
    { label: "占用", value: `${used}/${capacity > 0 ? capacity : "—"}` },
    { label: "冲突桶", value: String(collisions) },
  ];

  let x = MAIN_LEFT;
  items.forEach((item, index) => {
    const width = index === 1 ? 150 : 126;
    const group = el("g", {
      class: "viz-hash-stat",
      "data-id": "hash-stat-" + index,
    });
    group.appendChild(el("rect", { x, y: 10, width, height: 24, rx: 6 }));
    group.appendChild(
      addText(group, item.label, x + 9, 26, "viz-hash-stat-label", { "text-anchor": "start" })
    );
    group.appendChild(
      addText(group, item.value, x + width - 9, 26, "viz-hash-stat-value", {
        "text-anchor": "end",
      })
    );
    svgEl.appendChild(group);
    x += width + 8;
  });

  if (load !== null) {
    svgEl.appendChild(
      addText(svgEl, `负载 ${load}%`, MAIN_RIGHT, 26, "viz-hash-hint", {
        "text-anchor": "end",
      })
    );
  }

  const hot =
    data.hotKey === null || data.hotKey === undefined ? "" : String(data.hotKey);
  if (hot) {
    svgEl.appendChild(
      addText(svgEl, `hotKey = ${fitText(hot, 90, 10)}`, MAIN_RIGHT, 44, "viz-hash-hot-label", {
        "text-anchor": "end",
      })
    );
  }
}

/* ------------------------------ 探测路径 ------------------------------ */

function drawProbeStrip(svgEl, probe) {
  if (probe.length === 0) return;
  const y = 54;
  const height = 20;
  svgEl.appendChild(
    addText(svgEl, "探测路径", MAIN_LEFT + 2, y + 14, "viz-panel-title", {
      "text-anchor": "start",
    })
  );

  let x = MAIN_LEFT + 68;
  const limit = MAIN_RIGHT - 6;
  let shown = 0;
  for (let i = 0; i < probe.length; i += 1) {
    const step = probe[i];
    const label = fitText(step.label, 74, 10);
    const width = Math.max(34, Math.round(textWidth(label, 10)) + 18);
    const arrowW = 12;
    const need = width + (i < probe.length - 1 ? arrowW : 0);
    if (x + need > limit) {
      svgEl.appendChild(
        addText(svgEl, `+${probe.length - shown}`, Math.min(limit, x + 2), y + 14, "viz-panel-empty", {
          "text-anchor": "start",
        })
      );
      break;
    }
    const group = el("g", {
      class: `viz-hash-probe-chip ${stateClass(step.state)}`,
      "data-id": `probe-${i}`,
      "data-edge": `probe-${i}`,
    });
    group.appendChild(el("rect", { x, y, width, height, rx: 10 }));
    group.appendChild(
      addText(group, label, x + width / 2, y + 13, "viz-hash-probe-label", {
        "text-anchor": "middle",
      })
    );
    svgEl.appendChild(group);

    if (i < probe.length - 1) {
      addText(svgEl, "→", x + width + arrowW / 2, y + 14, "viz-hash-probe-arrow", {
        "text-anchor": "middle",
      });
    }
    x += need;
    shown += 1;
  }
}

/* ------------------------------ 计数面板 ------------------------------ */

function drawSidePanel(svgEl, rows, title, capacity, used) {
  const group = el("g", { class: "viz-hash-panel", "data-id": "hash-side-panel" });
  group.appendChild(
    el("rect", {
      x: PANEL_X,
      y: PANEL_Y,
      width: PANEL_W,
      height: PANEL_H,
      rx: 10,
      class: "viz-hash-panel-box",
    })
  );
  const heading = title || "计数 / 辅助面板";
  group.appendChild(
    addText(group, fitText(heading, PANEL_W - 24, 11), PANEL_X + 12, PANEL_Y + 20, "viz-panel-title", {
      "text-anchor": "start",
    })
  );
  group.appendChild(
    el("line", {
      x1: PANEL_X + 12,
      y1: PANEL_Y + 29,
      x2: PANEL_X + PANEL_W - 12,
      y2: PANEL_Y + 29,
      class: "viz-grid-line",
    })
  );

  if (capacity > 0) {
    const ratio = clamp(used / capacity, 0, 1);
    group.appendChild(
      el("rect", {
        x: PANEL_X + 12,
        y: PANEL_Y + 36,
        width: PANEL_W - 24,
        height: 4,
        rx: 2,
        class: "viz-hash-capacity-track",
      })
    );
    group.appendChild(
      el("rect", {
        x: PANEL_X + 12,
        y: PANEL_Y + 36,
        width: (PANEL_W - 24) * ratio,
        height: 4,
        rx: 2,
        class: "viz-hash-capacity-fill",
      })
    );
  }

  const top = PANEL_Y + (capacity > 0 ? 50 : 40);
  const rowH = 30;
  const maxRows = Math.max(1, Math.floor((PANEL_Y + PANEL_H - top - 8) / rowH));
  const visible = rows.slice(0, maxRows);

  if (visible.length === 0) {
    group.appendChild(
      addText(group, "暂无计数数据", PANEL_X + 12, top + 16, "viz-panel-empty", {
        "text-anchor": "start",
      })
    );
  }

  visible.forEach((row, index) => {
    const y = top + index * rowH;
    group.appendChild(
      el("line", {
        x1: PANEL_X + 10,
        y1: y,
        x2: PANEL_X + PANEL_W - 10,
        y2: y,
        class: "viz-grid-line",
        style: "opacity: 0.35;",
      })
    );
    if (row.ratio > 0) {
      group.appendChild(
        el("rect", {
          x: PANEL_X + 10,
          y: y + 2,
          width: (PANEL_W - 20) * clamp(row.ratio, 0, 1),
          height: rowH - 4,
          rx: 4,
          class: "viz-hash-count-bar",
        })
      );
    }
    group.appendChild(
      addText(group, fitText(row.label, PANEL_W - 74, 10.5), PANEL_X + 12, y + 19, "viz-hash-count-label", {
        "text-anchor": "start",
        class: `viz-hash-count-label ${stateClass(row.state)}`,
      })
    );
    if (row.value !== "") {
      group.appendChild(
        addText(group, fitText(row.value, 58, 10.5), PANEL_X + PANEL_W - 12, y + 19, "viz-hash-count-value", {
          "text-anchor": "end",
        })
      );
    }
  });

  if (rows.length > visible.length) {
    group.appendChild(
      addText(
        group,
        `还有 ${rows.length - visible.length} 项`,
        PANEL_X + 12,
        PANEL_Y + PANEL_H - 10,
        "viz-panel-empty",
        { "text-anchor": "start" }
      )
    );
  }

  svgEl.appendChild(group);
}

/* ------------------------------ 桶网格 ------------------------------ */

function drawBuckets(svgEl, buckets, data) {
  const count = buckets.length;
  const cols = count <= 4 ? count : count <= 6 ? 3 : count <= 8 ? 4 : 5;
  const rows = Math.max(1, Math.ceil(count / cols));
  const gridTop = Array.isArray(data.probePath) && data.probePath.length > 0 ? 84 : 58;
  const gap = 8;
  const mainW = MAIN_RIGHT - MAIN_LEFT;
  const rawW = (mainW - gap * (cols - 1)) / cols;
  const cardW = Math.max(52, Math.min(240, rawW));
  const totalW = cols * cardW + gap * (cols - 1);
  const startX = MAIN_LEFT + Math.max(0, (mainW - totalW) / 2);
  const rawH = (GRID_BOTTOM - gridTop - gap * (rows - 1)) / rows;
  const cardH = Math.max(56, Math.min(160, rawH));
  const totalH = rows * cardH + gap * (rows - 1);
  const startY = gridTop + Math.max(0, (GRID_BOTTOM - gridTop - totalH) / 2);

  const probe = normalizeProbe(data.probePath);
  const probeIndex = new Map();
  probe.forEach((step, index) => {
    if (!probeIndex.has(step.key)) probeIndex.set(step.key, index);
  });

  const hotKey =
    data.hotKey === null || data.hotKey === undefined ? null : String(data.hotKey);
  const collisionSet = collisionKeySet(data.collisionChain);
  const highlight = normalizeHighlight(data.highlightEntry);

  buckets.forEach((bucket, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);
    const isHot = hotKey !== null && hotKey === bucket.key;
    const isCollision = collisionSet.has(bucket.key) || bucket.items.length > 1;
    const step = probeIndex.has(bucket.key) ? probeIndex.get(bucket.key) : null;
    const bucketHighlighted =
      highlight !== null &&
      highlight.key !== null &&
      highlight.index === null &&
      highlight.key === bucket.key;

    const group = el("g", {
      class: `viz-hash-bucket ${stateClass(bucket.state)}${isHot ? " is-hot" : ""}${
        bucketHighlighted ? " is-highlighted" : ""
      }`,
      "data-id": `bucket-${bucket.key}`,
      "data-hotspot": "hash-bucket",
      "data-hot-key": isHot ? "true" : null,
    });
    group.appendChild(
      el("title", {
        text: `桶 ${bucket.key} · ${bucket.items.length} 个条目${isCollision ? " · 存在冲突链" : ""}`,
      })
    );
    group.appendChild(
      el("rect", {
        x,
        y,
        width: cardW,
        height: cardH,
        rx: 8,
        class: "viz-hash-bucket-box",
      })
    );

    if (step !== null) {
      group.appendChild(
        el("circle", {
          cx: x + 12,
          cy: y + 12,
          r: 7,
          class: "viz-hash-probe-badge",
        })
      );
      group.appendChild(
        addText(group, String(step + 1), x + 12, y + 15.5, "viz-hash-probe-badge-text", {
          "text-anchor": "middle",
        })
      );
    }

    group.appendChild(
      addText(
        group,
        fitText(`#${bucket.key}`, cardW - 42, 10.5),
        x + (step !== null ? 23 : 8),
        y + 16,
        "viz-hash-bucket-key",
        { "text-anchor": "start" }
      )
    );
    group.appendChild(
      addText(group, String(bucket.items.length), x + cardW - 8, y + 16, "viz-hash-bucket-count", {
        "text-anchor": "end",
      })
    );
    group.appendChild(
      el("line", {
        x1: x + 7,
        y1: y + 23,
        x2: x + cardW - 7,
        y2: y + 23,
        class: "viz-hash-bucket-head",
      })
    );

    if (isHot) {
      group.appendChild(
        el("circle", {
          cx: x + cardW - 7,
          cy: y + 6.5,
          r: 3,
          class: "viz-hash-hot-dot",
        })
      );
    }

    const pillH = 18;
    const pillGap = 5;
    const bodyTop = y + 29;
    const capacity = Math.max(1, Math.floor((cardH - 32) / (pillH + pillGap)));
    const visible =
      bucket.items.length > capacity ? Math.max(1, capacity - 1) : bucket.items.length;
    const pills = bucket.items.slice(0, Math.max(0, visible));
    const hidden = bucket.items.length - pills.length;

    if (pills.length === 0 && hidden === 0) {
      group.appendChild(
        addText(group, "∅ 空桶", x + cardW / 2, bodyTop + 16, "viz-hash-empty", {
          "text-anchor": "middle",
        })
      );
    }

    if (pills.length > 1) {
      const chainTop = bodyTop + pillH / 2;
      const chainBottom = bodyTop + (pills.length - 1) * (pillH + pillGap) + pillH / 2;
      group.appendChild(
        el("line", {
          x1: x + 10,
          y1: chainTop - pillH / 2,
          x2: x + 10,
          y2: chainBottom - pillH / 2 + 3,
          class: `viz-hash-chain ${stateClass(isCollision ? "swap" : "idle")}`,
        })
      );
    }

    pills.forEach((entry, entryIndex) => {
      const px = x + 18;
      const pw = cardW - 25;
      const py = bodyTop + entryIndex * (pillH + pillGap);
      const entryHighlighted =
        highlight !== null &&
        (highlight.key === null ||
          highlight.key === entry.key ||
          highlight.key === entry.label ||
          highlight.key === bucket.key) &&
        (highlight.index === null || highlight.index === entryIndex);

      if (pills.length > 1) {
        group.appendChild(
          el("circle", {
            cx: x + 10,
            cy: py + pillH / 2,
            r: 2.2,
            class: `viz-hash-chain-dot ${stateClass(isCollision ? "swap" : "idle")}`,
          })
        );
      }

      const pill = el("g", {
        class: `viz-hash-pill ${stateClass(entry.state)}${entryHighlighted ? " is-highlighted" : ""}`,
        "data-id": `entry-${bucket.key}-${entryIndex}`,
        "data-hotspot": "hash-entry",
      });
      pill.appendChild(
        el("title", {
          text: `${bucket.key} → ${entryLabel(entry)}`,
        })
      );
      pill.appendChild(
        el("rect", {
          x: px,
          y: py,
          width: Math.max(10, pw),
          height: pillH,
          rx: 9,
          class: "viz-hash-pill-box",
        })
      );
      pill.appendChild(
        addText(
          pill,
          fitText(entryLabel(entry), Math.max(10, pw - 12), 9.5),
          px + Math.max(10, pw) / 2,
          py + 12.5,
          "viz-hash-pill-label",
          { "text-anchor": "middle" }
        )
      );
      group.appendChild(pill);
    });

    if (hidden > 0) {
      const py = bodyTop + pills.length * (pillH + pillGap);
      group.appendChild(
        addText(group, `+${hidden} 项`, x + cardW / 2, py + 12, "viz-hash-empty", {
          "text-anchor": "middle",
        })
      );
    }

    // 冲突链：给有冲突的桶加一圈虚线提示
    if (isCollision && bucket.items.length > 1) {
      group.appendChild(
        el("rect", {
          x: x + 2,
          y: y + 2,
          width: cardW - 4,
          height: cardH - 4,
          rx: 7,
          class: "viz-hash-collision-ring",
        })
      );
    }

    svgEl.appendChild(group);
  });
}

/* ------------------------------ 对外渲染入口 ------------------------------ */

/**
 * @param {SVGElement} svgEl
 * @param {object} payload
 */
export function render(svgEl, payload) {
  if (!prepare(svgEl)) return;

  const data = payload && typeof payload === "object" ? payload : {};
  const buckets = normalizeBuckets(data.buckets);

  if (buckets.length === 0) {
    drawEmptyState(
      svgEl,
      "暂无哈希桶",
      "请提供非空的 buckets 数组，例如 [{ key: 1, items: [{ key: 1, value: 2 }] }]。"
    );
    return;
  }

  const capacityNum = Math.trunc(toNumber(data.capacity, 0));
  const capacity = capacityNum > 0 ? capacityNum : buckets.length;
  let used = 0;
  let collisions = 0;
  buckets.forEach((bucket) => {
    used += bucket.items.length;
    if (bucket.items.length > 1) collisions += 1;
  });

  const panelTitle =
    data.sidePanelTitle === null || data.sidePanelTitle === undefined
      ? "计数 / 辅助面板"
      : String(data.sidePanelTitle);
  const rows = normalizeSidePanel(data.sidePanel, buckets);

  drawSummary(svgEl, data, used, collisions, capacity);
  drawProbeStrip(svgEl, normalizeProbe(data.probePath));
  drawBuckets(svgEl, buckets, data);
  drawSidePanel(svgEl, rows, panelTitle, capacity, used);
}

export default render;
