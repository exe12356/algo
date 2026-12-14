const traceCodePy = `def groupAnagrams(strs):
    groups = {}
    for s in strs:
        count = [0] * 26
        for ch in s:
            count[ord(ch) - 97] += 1
        key = tuple(count)
        if key not in groups:
            groups[key] = []
        groups[key].append(s)
    return list(groups.values())`;

const traceCodeJs = `function groupAnagrams(strs) {
  const groups = new Map();
  for (const s of strs) {
    const count = Array(26).fill(0);
    for (const ch of s) {
      count[ch.charCodeAt(0) - 97]++;
    }
    const key = count.join('#');
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(s);
  }
  return Array.from(groups.values());
}`;

const contrastCodePy = `def groupAnagramsSorted(strs):
    groups = {}
    for s in strs:
        sorted_key = ''.join(sorted(s))
        if sorted_key not in groups:
            groups[sorted_key] = []
        groups[sorted_key].append(s)
    return list(groups.values())`;

const contrastCodeJs = `function groupAnagramsSorted(strs) {
  const groups = new Map();
  for (const s of strs) {
    const sortedKey = s.split('').sort().join('');
    if (!groups.has(sortedKey)) {
      groups.set(sortedKey, []);
    }
    groups.get(sortedKey).push(s);
  }
  return Array.from(groups.values());
}`;

function parseStrsInput(raw) {
  const text = String(raw ?? "").trim();
  if (!text) {
    return { ok: false, error: "请输入至少一个字符串，例如 eat,tea,tan,ate,nat,bat。" };
  }
  if (text.length > 200) {
    return { ok: false, error: "输入过长（超过 200 个字符），请缩短后重试，例如 eat,tea,tan。" };
  }
  let parts;
  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text.replace(/'/g, '"'));
      if (!Array.isArray(parsed)) {
        return { ok: false, error: "JSON 格式需要是字符串数组，例如 [\"eat\",\"tea\",\"tan\"]。" };
      }
      parts = parsed;
    } catch (e) {
      return { ok: false, error: "无法解析数组格式，请使用如 [\"eat\",\"tea\",\"tan\"] 或 eat,tea,tan。" };
    }
  } else {
    parts = text.split(/[\s,，]+/).filter(Boolean);
  }
  if (parts.length === 0) {
    return { ok: false, error: "没有识别到有效字符串，请输入如 eat,tea,tan,ate,nat,bat。" };
  }
  if (parts.length > 12) {
    return { ok: false, error: `字符串数量为 ${parts.length} 个，超过演示上限 12 个，请减少数量。` };
  }
  const result = [];
  for (let i = 0; i < parts.length; i++) {
    let s = String(parts[i]).trim();
    if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))) {
      s = s.slice(1, -1);
    }
    if (s.length > 10) {
      return { ok: false, error: `第 ${i + 1} 个字符串 "${s.slice(0, 6)}..." 长度为 ${s.length}，超过单个字符串长度上限 10。` };
    }
    if (s.length > 0 && !/^[a-zA-Z]+$/.test(s)) {
      return { ok: false, error: `第 ${i + 1} 个输入 "${s}" 含有非字母字符，本题仅支持英文字母字符串。` };
    }
    result.push(s.toLowerCase());
  }
  if (result.length === 0) {
    return { ok: false, error: "解析后没有有效的字母字符串，请重新输入。" };
  }
  return { ok: true, data: result };
}

function encodeCountKey(count) {
  const letters = [];
  for (let i = 0; i < 26; i++) {
    if (count[i] > 0) letters.push(String.fromCharCode(97 + i) + count[i]);
  }
  return letters.join("");
}

function cloneGroupsMap(mapObj) {
  const out = {};
  const keys = Object.keys(mapObj);
  for (let i = 0; i < keys.length; i++) {
    out[keys[i]] = mapObj[keys[i]].slice();
  }
  return out;
}

function groupsToBuckets(mapObj, keyOrder) {
  return keyOrder.map((k) => ({ key: k, items: (mapObj[k] || []).slice() }));
}

function makeQuiz(question, options, answerIndex, explanation) {
  return { question, options, answerIndex, explanation };
}

function generateTraceSteps(input) {
  const strs = Array.isArray(input) ? input.slice() : [];
  const steps = [];
  const groups = {};
  const keyOrder = [];
  let stepIndex = 0;

  function push(step) {
    steps.push({
      stepIndex,
      title: step.title,
      description: step.description,
      codeLines: step.codeLines,
      variables: step.variables,
      visual: step.visual,
      ...(step.quizPrompt ? { quizPrompt: step.quizPrompt } : {}),
    });
    stepIndex += 1;
  }

  push({
    title: "初始化分组容器",
    description: `输入字符串数组为 [${strs.map((s) => `"${s}"`).join(", ")}]，共 ${strs.length} 个字符串。我们创建一个空哈希表 groups，用来把“字母组成相同”的字符串放进同一个桶里。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "strs", value: JSON.stringify(strs), changed: true },
      { name: "groups", value: "{}", changed: true },
    ],
    visual: {
      type: "hash-map",
      title: "空的分组哈希表",
      buckets: [],
      activeKey: null,
      activeValue: null,
      highlightKeys: [],
      operations: ["初始化 groups = {}"],
      note: "后续每处理一个字符串，就计算它的计数键并放入对应桶中。",
    },
  });

  for (let i = 0; i < strs.length; i++) {
    const s = strs[i];
    const count = Array(26).fill(0);

    push({
      title: `读取第 ${i + 1} 个字符串 "${s}"`,
      description: `当前处理 strs[${i}] = "${s}"（长度 ${s.length}）。我们为它新建一个长度为 26 的计数数组 count，初始值全是 0，用来记录 26 个小写字母各出现了多少次。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "s", value: `"${s}"`, changed: true },
        { name: "count", value: "[0,0,...,0] (26个)", changed: true },
      ],
      visual: {
        type: "hash-map",
        title: `处理 "${s}"：创建计数数组`,
        buckets: groupsToBuckets(groups, keyOrder),
        activeKey: null,
        activeValue: s,
        highlightKeys: keyOrder.slice(),
        operations: [`取出 s="${s}"`, "count 初始化为 26 个 0"],
        note: `准备统计 "${s}" 中每个字母的出现次数。`,
      },
    });

    for (let j = 0; j < s.length; j++) {
      const ch = s[j];
      const idx = ch.charCodeAt(0) - 97;
      count[idx] += 1;
      const keySoFar = encodeCountKey(count);
      push({
        title: `统计字符 '${ch}'`,
        description: `扫描 "${s}" 的第 ${j + 1} 个字符 '${ch}'，它对应字母表下标 ${idx}（a 对应 0）。执行 count[${idx}] += 1 后，count[${idx}] 变为 ${count[idx]}。当前已统计部分 "${s.slice(0, j + 1)}" 的计数键为 "${keySoFar}"。`,
        codeLines: { py: [5, 6], js: [5, 6] },
        variables: [
          { name: "s", value: `"${s}"`, changed: false },
          { name: "ch", value: `'${ch}'`, changed: true },
          { name: "idx", value: String(idx), changed: true },
          { name: `count[${idx}]`, value: String(count[idx]), changed: true },
          { name: "partialKey", value: `"${keySoFar}"`, changed: true },
        ],
        visual: {
          type: "hash-map",
          title: `"${s}" 的字母计数中`,
          buckets: groupsToBuckets(groups, keyOrder),
          activeKey: null,
          activeValue: `${ch} -> +1`,
          highlightKeys: keyOrder.slice(),
          operations: [`'${ch}' 映射到下标 ${idx}`, `count[${idx}] = ${count[idx]}`, `当前计数键: ${keySoFar}`],
          note: `计数数组只关心每个字母出现几次，不关心顺序。`,
        },
      });
    }

    const key = encodeCountKey(count);
    const existed = Object.prototype.hasOwnProperty.call(groups, key);

    push({
      title: `生成 "${s}" 的计数键`,
      description: `字符串 "${s}" 的全部字符统计完成，26 位计数压缩后的键为 "${key}"。这个键唯一代表字母组成：只要两个字符串的计数键相同，它们就是字母异位词。`,
      codeLines: { py: [7], js: [7] },
      variables: [
        { name: "s", value: `"${s}"`, changed: false },
        { name: "key", value: `"${key}"`, changed: true },
        { name: "keyExists", value: String(existed), changed: true },
      ],
      visual: {
        type: "hash-map",
        title: `键 "${key}" 生成`,
        buckets: groupsToBuckets(groups, keyOrder),
        activeKey: existed ? key : null,
        activeValue: s,
        highlightKeys: existed ? [key] : [],
        operations: [`"${s}" => key "${key}"`, existed ? `桶 "${key}" 已存在` : `桶 "${key}" 尚不存在`],
        note: existed ? `将直接追加到已有桶 "${key}"。` : `需要先为 "${key}" 创建一个新桶。`,
      },
      ...(i === 1 ? {
        quizPrompt: makeQuiz(
          `字符串 "tea" 的计数键与 "eat" 的计数键都是 "a1e1t1" 吗？下一步会发生什么？`,
          [
            "相同，会把 \"tea\" 追加到 \"a1e1t1\" 桶中",
            "不同，会为 \"tea\" 新建一个桶",
            "相同，但需要先排序字符串才能比较",
            "不同，因为字符顺序不一样",
          ],
          0,
          "\"eat\" 和 \"tea\" 都包含 1 个 a、1 个 e、1 个 t，计数键相同，所以归入同一个桶。"
        ),
      } : {}),
    });

    if (!existed) {
      groups[key] = [];
      keyOrder.push(key);
      push({
        title: `为新键 "${key}" 建桶`,
        description: `哈希表中还没有键 "${key}"，因此先创建一个空列表 groups["${key}"] = []。这一步保证后面追加 "${s}" 时桶一定存在，这是第 ${keyOrder.length} 个桶。`,
        codeLines: { py: [8, 9], js: [8, 9] },
        variables: [
          { name: "key", value: `"${key}"`, changed: false },
          { name: `groups["${key}"]`, value: "[]", changed: true },
        ],
        visual: {
          type: "hash-map",
          title: `新建桶 "${key}"`,
          buckets: groupsToBuckets(groups, keyOrder),
          activeKey: key,
          activeValue: "[]",
          highlightKeys: [key],
          operations: [`创建 groups["${key}"] = []`],
          note: `新桶已准备好，可以放入 "${s}"。`,
        },
      });
    }

    groups[key].push(s);
    push({
      title: `把 "${s}" 放入桶 "${key}"`,
      description: `将 "${s}" 追加到 groups["${key}"] 中。此时该桶内容为 [${groups[key].map((x) => `"${x}"`).join(", ")}]，桶内元素数量为 ${groups[key].length}。`,
      codeLines: { py: [10], js: [10] },
      variables: [
        { name: "key", value: `"${key}"`, changed: false },
        { name: "appended", value: `"${s}"`, changed: true },
        { name: `groups["${key}"]`, value: JSON.stringify(groups[key]), changed: true },
      ],
      visual: {
        type: "hash-map",
        title: `"${s}" 入桶`,
        buckets: groupsToBuckets(groups, keyOrder),
        activeKey: key,
        activeValue: s,
        highlightKeys: [key],
        operations: [`groups["${key}"].append("${s}")`, `桶大小 = ${groups[key].length}`],
        note: `同一个桶里的字符串字母组成完全一致。`,
      },
      ...(i === 3 ? {
        quizPrompt: makeQuiz(
          `处理到 "ate" 时，它的计数键是 "a1e1t1"，此时桶里已有 ["eat","tea","tan"] 中的哪些？`,
          [
            "已有 \"eat\" 和 \"tea\"，\"ate\" 会继续追加进去",
            "只有 \"eat\"，因为 \"tea\" 顺序不同",
            "已有 \"eat\"、\"tea\"、\"tan\" 三个",
            "桶还是空的，需要重新建桶",
          ],
          0,
          "前三个已处理的是 eat、tea、tan，其中 eat 和 tea 的键都是 a1e1t1，tan 的键是 a1n1t1，所以 a1e1t1 桶里已有 eat、tea。"
        ),
      } : {}),
    });
  }

  const result = keyOrder.map((k) => groups[k].slice());
  push({
    title: "收集所有分组结果",
    description: `所有 ${strs.length} 个字符串都处理完毕。哈希表中共有 ${keyOrder.length} 个桶，按建桶顺序输出结果为 ${JSON.stringify(result)}。每个桶内的字符串互为字母异位词，不同桶之间字母组成不同。`,
    codeLines: { py: [11], js: [11] },
    variables: [
      { name: "bucketCount", value: String(keyOrder.length), changed: true },
      { name: "result", value: JSON.stringify(result), changed: true },
    ],
    visual: {
      type: "hash-map",
      title: "最终分组结果",
      buckets: groupsToBuckets(groups, keyOrder),
      activeKey: null,
      activeValue: null,
      highlightKeys: keyOrder.slice(),
      operations: ["返回所有桶的值列表", `共 ${keyOrder.length} 组`],
      note: `结果共 ${keyOrder.length} 组：${result.map((g) => `[${g.join(",")}]`).join("、")}。`,
    },
  });

  return steps;
}

function generateContrastSteps(input) {
  const strs = Array.isArray(input) ? input.slice() : [];
  const steps = [];
  const groups = {};
  const keyOrder = [];
  let stepIndex = 0;

  function push(step) {
    steps.push({
      stepIndex,
      title: step.title,
      description: step.description,
      codeLines: step.codeLines,
      variables: step.variables,
      visual: step.visual,
      ...(step.quizPrompt ? { quizPrompt: step.quizPrompt } : {}),
    });
    stepIndex += 1;
  }

  const itemsBase = () => strs.map((s, idx) => ({ value: s, label: String(idx), state: "idle" }));

  push({
    title: "排序键方案初始化",
    description: `对照方案：对每个字符串先排序得到“标准化键”。输入数组为 [${strs.map((s) => `"${s}"`).join(", ")}]，共 ${strs.length} 个元素。我们准备一个空哈希表 groups，键是排序后的字符串。`,
    codeLines: { py: [1, 2], js: [1, 2] },
    variables: [
      { name: "strs", value: JSON.stringify(strs), changed: true },
      { name: "groups", value: "{}", changed: true },
    ],
    visual: {
      type: "array",
      title: "待处理字符串数组",
      items: itemsBase(),
      pointers: [],
      auxRows: [{ title: "排序键", items: strs.map(() => "-") }],
      note: "本方案用排序后的字符串作为桶的键。",
    },
  });

  for (let i = 0; i < strs.length; i++) {
    const s = strs[i];
    const sortedKey = s.split("").slice().sort().join("");
    const existed = Object.prototype.hasOwnProperty.call(groups, sortedKey);

    const items = itemsBase();
    items[i] = { value: s, label: String(i), state: "active" };

    push({
      title: `处理 "${s}" 并排序`,
      description: `读取 strs[${i}] = "${s}"，将其字符按字典序排序得到 "${sortedKey}"。例如 "${s}" 的字符拆开后排序变成 "${sortedKey}"，这个排序结果就是它的分组键。`,
      codeLines: { py: [3, 4], js: [3, 4] },
      variables: [
        { name: "i", value: String(i), changed: true },
        { name: "s", value: `"${s}"`, changed: true },
        { name: "sorted_key", value: `"${sortedKey}"`, changed: true },
      ],
      visual: {
        type: "array",
        title: `排序 "${s}" -> "${sortedKey}"`,
        items,
        pointers: [{ index: i, name: "i", color: "a" }],
        auxRows: [
          { title: "原字符串", items: strs.map((x, idx) => (idx === i ? `>${x}<` : x)) },
          { title: "排序键", items: strs.map((x, idx) => (idx < i ? x.split("").slice().sort().join("") : (idx === i ? sortedKey : "?"))) },
        ],
        note: `"${s}" 排序后得到 "${sortedKey}"。`,
      },
      ...(i === 2 ? {
        quizPrompt: makeQuiz(
          `"tan" 排序后的键是 "ant"，此时 "ant" 桶是否已经存在？`,
          ["不存在，需要新建 \"ant\" 桶", "已存在，因为 \"eat\" 排序后也是 \"ant\"", "已存在，因为 \"tea\" 排序后是 \"aet\"", "不存在，因为 \"tan\" 含有字母 n"],
          0,
          "\"eat\" 排序后是 \"aet\"，\"tea\" 也是 \"aet\"，\"tan\" 排序后是 \"ant\"，所以 \"ant\" 桶还没出现过。"
        ),
      } : {}),
    });

    if (!existed) {
      groups[sortedKey] = [];
      keyOrder.push(sortedKey);
    }
    groups[sortedKey].push(s);

    const afterItems = itemsBase().map((it, idx) => {
      if (idx < i) return { ...it, state: "done" };
      if (idx === i) return { ...it, state: "active" };
      return it;
    });

    push({
      title: existed ? `追加到已有桶 "${sortedKey}"` : `新建桶 "${sortedKey}" 并放入`,
      description: existed
        ? `键 "${sortedKey}" 已存在于 groups 中，直接把 "${s}" 追加进去。该桶现在是 [${groups[sortedKey].map((x) => `"${x}"`).join(", ")}]，共 ${groups[sortedKey].length} 个元素。`
        : `键 "${sortedKey}" 还不存在，先创建 groups["${sortedKey}"] = []，再把 "${s}" 放入。该桶现在是 [${groups[sortedKey].map((x) => `"${x}"`).join(", ")}]，这是第 ${keyOrder.length} 个桶。`,
      codeLines: existed ? { py: [5, 7], js: [5, 7] } : { py: [5, 6, 7], js: [5, 6, 7] },
      variables: [
        { name: "sorted_key", value: `"${sortedKey}"`, changed: false },
        { name: "exists", value: String(existed), changed: true },
        { name: `groups["${sortedKey}"]`, value: JSON.stringify(groups[sortedKey]), changed: true },
      ],
      visual: {
        type: "array",
        title: existed ? `"${s}" 加入已有桶` : `"${s}" 创建新桶`,
        items: afterItems,
        pointers: [{ index: i, name: "i", color: "a" }],
        auxRows: [
          { title: "排序键", items: strs.map((x, idx) => (idx <= i ? x.split("").slice().sort().join("") : "-")) },
          { title: "桶数量", items: [String(keyOrder.length)] },
        ],
        note: `当前已有 ${keyOrder.length} 个桶：${keyOrder.map((k) => `${k}(${groups[k].length})`).join("、")}。`,
      },
    });
  }

  const result = keyOrder.map((k) => groups[k].slice());
  push({
    title: "返回排序键分组结果",
    description: `排序键方案处理完全部 ${strs.length} 个字符串，共得到 ${keyOrder.length} 组：${JSON.stringify(result)}。与计数键方案结果分组内容一致（顺序可能不同），但每个字符串都额外做了一次排序。`,
    codeLines: { py: [8], js: [8] },
    variables: [
      { name: "bucketCount", value: String(keyOrder.length), changed: true },
      { name: "result", value: JSON.stringify(result), changed: true },
    ],
    visual: {
      type: "array",
      title: "排序键方案完成",
      items: strs.map((s, idx) => ({ value: s, label: String(idx), state: "done" })),
      pointers: [],
      auxRows: [
        { title: "排序键", items: strs.map((x) => x.split("").slice().sort().join("")) },
        { title: "分组数", items: [String(keyOrder.length)] },
      ],
      note: `最终 ${keyOrder.length} 组：${result.map((g) => `[${g.join(",")}]`).join("、")}。`,
    },
  });

  return steps;
}const PROBLEM_DATA = {
  id: "lc0049",
  number: 49,
  title: "字母异位词分组",
  difficulty: "中等",
  categoryId: "hash",
  order: 2,
  oneLiner: "把每个字符串转成可比较的标准化键，用哈希桶把字母组成相同的词归到一起。",

  statement: {
    descriptionHtml: `
      <p>给你一个字符串数组 <code>strs</code>，请你把其中互为<strong>字母异位词</strong>的字符串放到同一个分组里，并返回所有分组。字母异位词指的是：两个字符串所包含的字母种类和每个字母出现的次数完全相同，只是字母排列顺序不同。</p>
      <p>你可以按任意顺序返回结果。题目重点不是排序输出，而是找到一种稳定的“身份标识”，让组成相同的字符串能被快速归到同一个桶里。对于只包含小写字母的情况，常见做法有两种：把字符串排序后作为键，或者统计 26 个字母出现次数后作为键。</p>
    `,
    examples: [
      {
        input: 'strs = ["eat","tea","tan","ate","nat","bat"]',
        output: '[["bat"],["nat","tan"],["ate","eat","tea"]]',
        explanation: '"eat"、"tea"、"ate" 都由 a、e、t 各 1 个组成；"tan"、"nat" 都由 a、n、t 各 1 个组成；"bat" 由 a、b、t 各 1 个组成，因此分成三组。',
      },
      {
        input: 'strs = ["", "b", ""]',
        output: '[["b"],["",""]]',
        explanation: '空字符串 "" 也算一个有效输入，它与另一个 "" 字母组成完全相同；"b" 只有自己一组。',
      },
      {
        input: 'strs = ["listen","silent","enlist","google","gooegl"]',
        output: '[["listen","silent","enlist"],["google","gooegl"]]',
        explanation: '"listen"、"silent"、"enlist" 的字母计数相同（e1,i1,l1,n1,s1,t1）；"google" 与 "gooegl" 的字母计数相同（e1,g2,l1,o2），所以形成两组。',
      },
    ],
    constraints: [
      "1 <= strs.length <= 10^4：字符串数量可能很多，若每两个字符串都比较一次会接近平方级，效率不够。",
      "0 <= strs[i].length <= 100：单个字符串不算特别长，排序键 O(k log k) 和计数键 O(k) 都可行，但计数键更稳。",
      "strs[i] 仅由小写英文字母组成：这条约束让 26 位计数数组成为可能，也让键的表示非常紧凑。",
    ],
    terms: [
      { term: "字母异位词", definition: "两个字符串长度相同，且每个字母出现次数完全相同，只是顺序不同。" },
      { term: "标准化键", definition: "把原字符串转换成一个可比较的代表形式，例如排序后的字符串或 26 位计数编码。" },
      { term: "哈希桶", definition: "哈希表中同一个键对应的位置，本题里一个桶存放一组互为异位词的字符串。" },
    ],
  },

  hints: [
    { level: "recognition", title: "先识别题型", body: "题目要把“组成相同”的字符串归到一起，这类“按特征分组”的问题通常先想哈希表：关键是找到一个能代表组成的键。" },
    { level: "invariant", title: "找到不变量", body: "互为异位词的字符串，虽然字符顺序不同，但每个字母出现次数不变。把这个不变量变成键，就能让同组字符串落到同一个桶。" },
    { level: "structure", title: "选择数据结构", body: "用哈希表 Map：键是排序串或计数编码，值是该组字符串数组。遍历一次输入，计算键后直接追加到对应桶中。" },
  ],

  analogyHtml: `
    <p>想象你在整理一堆拼字卡片。每张卡片上写着一个单词，比如 "eat"、"tea"、"tan"。你不关心卡片上字母的摆放顺序，只关心这张卡片“用了哪些字母、每种用了几张”。</p>
    <p>于是你给每个单词贴一张身份标签："eat" 的标签是 a1e1t1，"tea" 的标签也是 a1e1t1，"tan" 的标签是 a1n1t1。把标签相同的卡片丢进同一个抽屉里，抽屉整理完，分组也就完成了。这个“贴标签再入抽屉”的过程，就是本题哈希分组的核心。可结合下方图解 1 观察两种贴标签方式。</p>
  `,

  bruteVsOptimalHtml: `
    <div class="compare-grid">
      <div class="compare-card compare-card--bad">
        <h4>暴力做法：两两比较</h4>
        <p>对每个字符串和后面的字符串逐个比较：先判断长度，再统计字母频次或排序后比较是否相同。若相同就放进同一组。</p>
        <p>如果有 n 个字符串，每次比较一个长度为 k 的字符串，粗略代价是 O(n^2 * k)（用计数比较）或 O(n^2 * k log k)（每次排序比较）。当 n=10^4 时，两两比较会达到 10^8 量级，开销很大。</p>
        <p>重复计算主要出现在：同一个字符串会被反复拿来和别人比较，排序或计数也可能被重复做很多次。</p>
      </div>
      <div class="compare-card compare-card--good">
        <h4>优化做法：标准化键 + 哈希分组</h4>
        <p>把每个字符串只处理一次，计算一个标准化键（排序键或计数键），再用哈希表按键归桶。</p>
        <p>排序键方案总复杂度 O(n * k log k)；计数键方案总复杂度 O(n * k)，额外空间 O(n * k) 用于存储分组结果和键。</p>
        <p>优化的关键依赖是题目约束“仅小写字母”：26 位计数让我们能用固定大小的数组表示字母组成，从而避免反复两两比较。</p>
      </div>
    </div>
  `,

  insightHtml: `
    <p><strong>核心状态定义：</strong>对字符串 s，定义它的计数向量 <code>count(s)[0..25]</code>，其中 <code>count(s)[i]</code> 表示字母 <code>('a'+i)</code> 出现的次数。把该向量编码成键 <code>key(s)</code>。</p>
    <p><strong>关键观察：</strong>两个字符串 s 和 t 互为字母异位词，当且仅当 <code>key(s) == key(t)</code>。例如 "eat" 的计数键是 <code>a1e1t1</code>，"tea" 也是 <code>a1e1t1</code>；而 "tan" 是 <code>a1n1t1</code>，与前两者不同。</p>
    <p><strong>转移/归组规则：</strong>遍历到 s 时，若 <code>key(s)</code> 不在哈希表中则新建空桶；然后执行 <code>groups[key(s)].append(s)</code>。结合图解 1 可看到：计数键模式下 "eat" 先建桶，"tea" 命中同一桶；排序键模式下键变成 "aet"，归组结果一致。</p>
    <p><strong>为什么能去掉冗余：</strong>每个字符串只计算一次键，键比较由哈希表完成。我们不再问“s 和 t 是否一样”，而是问“s 的键是什么”，把二次比较改成一次归类。</p>
  `,

  proofHtml: `
    <p><strong>不变量：</strong>在处理完前 i 个字符串后，哈希表 groups 中每个桶的键都等于桶内所有字符串的标准化键，且桶内恰好包含前 i 个字符串中属于该键的全部元素。</p>
    <p><strong>初始化：</strong>i = 0 时，groups 为空，没有任何字符串被错误归类，不变量成立。</p>
    <p><strong>保持：</strong>假设处理完前 i 个字符串后不变量成立。现在处理第 i+1 个字符串 s，计算其键 key(s)。若桶不存在则创建空桶，此时桶仍满足“键与内容一致”。随后把 s 放入 key(s) 对应桶中：该桶仍然只包含键等于 key(s) 的字符串，且 s 被加入正确桶；其他桶未被修改。于是处理完前 i+1 个字符串后不变量仍成立。</p>
    <p><strong>终止：</strong>当所有 n 个字符串都处理完毕，不变量说明每个桶内字符串互为异位词，且同一键的字符串不会落到不同桶。又因为任意两个异位词的键相同，它们必然进入同一桶。因此返回所有桶即可得到正确分组。</p>
  `,

  walkthroughHtml: `
    <p>以默认示例 <code>["eat","tea","tan","ate","nat","bat"]</code> 演练（计数键）：</p>
    <ol>
      <li><code>eat</code>：计数得到 a1,e1,t1，键 <code>a1e1t1</code> 不存在，建桶后 groups = {a1e1t1:["eat"]}。</li>
      <li><code>tea</code>：计数得到 a1,e1,t1，键 <code>a1e1t1</code> 已存在，追加后 {a1e1t1:["eat","tea"]}。</li>
      <li><code>tan</code>：计数得到 a1,n1,t1，键 <code>a1n1t1</code> 不存在，建桶后新增 {a1n1t1:["tan"]}。</li>
      <li><code>ate</code>：计数得到 a1,e1,t1，键 <code>a1e1t1</code> 命中，桶变为 ["eat","tea","ate"]。</li>
      <li><code>nat</code>：计数得到 a1,n1,t1，键 <code>a1n1t1</code> 命中，桶变为 ["tan","nat"]。</li>
      <li><code>bat</code>：计数得到 a1,b1,t1，键 <code>a1b1t1</code> 不存在，建桶后新增 {a1b1t1:["bat"]}。</li>
      <li>最终输出三个桶：<code>[["eat","tea","ate"],["tan","nat"],["bat"]]</code>（输出顺序可不同）。</li>
    </ol>
    <p>可以看到每个字符串只被扫描一次，分组决策完全由键决定，没有重复的两两比较。</p>
  `,

  complexity: {
    time: "O(n * k)",
    space: "O(n * k)",
    best: "当字符串很短且分布均匀时，计数键方案接近线性时间 O(n*k)，每个字符串只扫描一次。",
    worst: "当字符串较长（接近 100）且数量很多时，仍为 O(n*k)，但常数比排序键方案更小。",
    amortized: "哈希表插入与查找平均为 O(1)（按键比较已计入键构造成本），整体摊还为 O(n*k)。",
    reason: "n 是字符串数量，k 是字符串平均长度。计数键需要扫描 k 个字符并生成固定 26 位表示；排序键需要 O(k log k) 排序。空间主要用于存放所有分组结果和哈希表键。",
    prerequisites: ["哈希表的查找与插入", "字符到下标的映射（a-z -> 0-25）", "字符串遍历"],
    signals: ["按某种特征分组", "字母组成相同但顺序不同", "需要快速判断两个字符串是否同类"],
  },  figures: [
    {
      id: "fig-count-vs-sort",
      title: "图解 1：计数键与排序键如何给字符串贴标签",
      instruction: "点击图中的热点查看具体数值说明；可切换“计数键/排序键”视角，并拖动对比滑杆观察两种标签方式。",
      caption: "同一组异位词会得到同一个标准化键，只是计算键的方式不同。",
      interactions: ["hotspot-click", "mode-switch", "before-after-slider", "jump-to-frame"],
      svgModes: [
        {
          id: "count-key",
          label: "计数键视角",
          svgMarkup: `
            <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="计数键分组示意图">
              <defs>
                <style>
                  .box{fill:var(--surface);stroke:var(--border);stroke-width:1.5}
                  .box-active{fill:var(--primary-weak,#dbeafe);stroke:var(--primary);stroke-width:2}
                  .box-done{fill:var(--success-weak,#dcfce7);stroke:var(--success);stroke-width:2}
                  .box-warn{fill:var(--warning-weak,#fef3c7);stroke:var(--warning);stroke-width:2}
                  .txt{fill:var(--text);font-size:14px;font-family:monospace}
                  .small{fill:var(--text-muted);font-size:12px}
                  .label{fill:var(--text);font-size:13px;font-weight:600}
                  .arrow{stroke:var(--text-muted);stroke-width:1.5;fill:none;marker-end:url(#ah)}
                </style>
                <marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="var(--text-muted)" /></marker>
              </defs>
              <text x="30" y="32" class="label">输入字符串</text>
              <text x="260" y="32" class="label">26 位字母计数（压缩显示）</text>
              <text x="560" y="32" class="label">计数键/桶</text>
              <g data-hotspot="ck-eat"><rect x="30" y="60" width="120" height="44" rx="8" class="box-active"/><text x="90" y="88" text-anchor="middle" class="txt">"eat"</text></g>
              <g data-hotspot="ck-count"><rect x="230" y="56" width="220" height="52" rx="8" class="box"/><text x="340" y="78" text-anchor="middle" class="txt">a:1, e:1, t:1</text><text x="340" y="98" text-anchor="middle" class="small">其余字母均为 0</text></g>
              <g data-hotspot="ck-key"><rect x="540" y="60" width="170" height="44" rx="8" class="box-done"/><text x="625" y="88" text-anchor="middle" class="txt">键 "a1e1t1"</text></g>
              <path d="M150,82 L230,82" class="arrow"/><path d="M450,82 L540,82" class="arrow"/>
              <g data-hotspot="ck-tea"><rect x="30" y="150" width="120" height="44" rx="8" class="box-active"/><text x="90" y="178" text-anchor="middle" class="txt">"tea"</text></g>
              <rect x="230" y="146" width="220" height="52" rx="8" class="box"/><text x="340" y="168" text-anchor="middle" class="txt">a:1, e:1, t:1</text><text x="340" y="188" text-anchor="middle" class="small">顺序不同，计数相同</text>
              <rect x="540" y="150" width="170" height="44" rx="8" class="box-done"/><text x="625" y="178" text-anchor="middle" class="txt">同键 "a1e1t1"</text>
              <path d="M150,172 L230,172" class="arrow"/><path d="M450,172 L540,172" class="arrow"/>
              <g data-hotspot="ck-tan"><rect x="30" y="240" width="120" height="44" rx="8" class="box-warn"/><text x="90" y="268" text-anchor="middle" class="txt">"tan"</text></g>
              <rect x="230" y="236" width="220" height="52" rx="8" class="box"/><text x="340" y="258" text-anchor="middle" class="txt">a:1, n:1, t:1</text><text x="340" y="278" text-anchor="middle" class="small">出现了 n，没有 e</text>
              <rect x="540" y="240" width="170" height="44" rx="8" class="box-warn"/><text x="625" y="268" text-anchor="middle" class="txt">新键 "a1n1t1"</text>
              <path d="M150,262 L230,262" class="arrow"/><path d="M450,262 L540,262" class="arrow"/>
              <text x="30" y="330" class="small">结论：eat 与 tea 命中同一桶；tan 因为计数向量不同进入新桶。</text>
            </svg>
          `,
          hotspots: [
            { id: "ck-eat", title: "输入 eat", detail: "字符串 \"eat\" 长度为 3，逐字符扫描：第 1 个字符 e 映射下标 4 加 1，第 2 个字符 a 映射下标 0 加 1，第 3 个字符 t 映射下标 19 加 1，最终只有 a、e、t 三个位置为 1。", relatedFrame: { sceneId: "trace-count-key", frameIndex: 2 } },
            { id: "ck-count", title: "计数向量", detail: "计数数组长度固定为 26，对应 a 到 z 共 26 个槽位。\"eat\" 的有效计数是 a=1、e=1、t=1，其余 23 个字母都是 0，这个 26 维向量就是该字符串字母组成的不变量表示。", relatedFrame: { sceneId: "trace-count-key", frameIndex: 4 } },
            { id: "ck-key", title: "计数键 a1e1t1", detail: "把非零计数压缩成 \"a1e1t1\" 作为哈希键。该键只由字母种类和次数决定，与原字符串中字符顺序无关，因此可作为分组依据，\"eat\" 和 \"tea\" 都会得到同样的键。", relatedFrame: { sceneId: "trace-count-key", frameIndex: 5 } },
            { id: "ck-tea", title: "tea 命中同键", detail: "字符串 \"tea\" 的扫描顺序是 t、e、a，与 \"eat\" 不同，但统计结果仍是 a=1、e=1、t=1，压缩后的键同样是 \"a1e1t1\"，因此会被追加到 eat 所在的同一个桶中。", relatedFrame: { sceneId: "trace-count-key", frameIndex: 9 } },
            { id: "ck-tan", title: "tan 生成新键", detail: "字符串 \"tan\" 的计数结果是 a=1、n=1、t=1（没有 e，有 n），键为 \"a1n1t1\"，与 \"a1e1t1\" 在字母组成上不同（少了 e 多了 n），因此必须创建新桶，不能和 eat 混在一起。", relatedFrame: { sceneId: "trace-count-key", frameIndex: 13 } },
          ],
          beforeAfter: {
            beforeLabel: "暴力两两比较",
            afterLabel: "计数键归桶",
            sliderLabel: "拖动对比两种思路",
            beforeMarkup: `
              <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg">
                <style>.b{fill:var(--surface);stroke:var(--border);stroke-width:1.5}.bad{fill:var(--danger-weak,#fee2e2);stroke:var(--danger);stroke-width:1.5}.t{fill:var(--text);font-size:13px;font-family:monospace}.s{fill:var(--text-muted);font-size:12px}</style>
                <text x="40" y="40" class="s">两两比较：eat 要分别和 tea、tan、ate、nat、bat 比较</text>
                <rect x="60" y="80" width="90" height="40" rx="8" class="b"/><text x="105" y="105" text-anchor="middle" class="t">eat</text>
                <rect x="200" y="60" width="90" height="40" rx="8" class="bad"/><text x="245" y="85" text-anchor="middle" class="t">tea</text>
                <rect x="200" y="120" width="90" height="40" rx="8" class="bad"/><text x="245" y="145" text-anchor="middle" class="t">tan</text>
                <rect x="340" y="60" width="90" height="40" rx="8" class="bad"/><text x="385" y="85" text-anchor="middle" class="t">ate</text>
                <rect x="340" y="120" width="90" height="40" rx="8" class="bad"/><text x="385" y="145" text-anchor="middle" class="t">nat</text>
                <rect x="480" y="90" width="90" height="40" rx="8" class="bad"/><text x="525" y="115" text-anchor="middle" class="t">bat</text>
                <text x="60" y="220" class="s">6 个字符串两两比较最多 15 次，每次还要比较字母组成，重复劳动多。</text>
                <text x="60" y="250" class="s">当 n=6 时还能接受；当 n=10000 时比较次数会急剧增长。</text>
              </svg>
            `,
            afterMarkup: `
              <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg">
                <style>.b{fill:var(--surface);stroke:var(--border);stroke-width:1.5}.good{fill:var(--success-weak,#dcfce7);stroke:var(--success);stroke-width:1.5}.t{fill:var(--text);font-size:13px;font-family:monospace}.s{fill:var(--text-muted);font-size:12px}</style>
                <text x="40" y="40" class="s">计数键归桶：每个字符串只算一次键，直接进入对应桶</text>
                <rect x="60" y="80" width="110" height="40" rx="8" class="b"/><text x="115" y="105" text-anchor="middle" class="t">eat -> a1e1t1</text>
                <rect x="60" y="130" width="110" height="40" rx="8" class="b"/><text x="115" y="155" text-anchor="middle" class="t">tea -> a1e1t1</text>
                <rect x="60" y="180" width="110" height="40" rx="8" class="b"/><text x="115" y="205" text-anchor="middle" class="t">tan -> a1n1t1</text>
                <rect x="300" y="70" width="180" height="60" rx="8" class="good"/><text x="390" y="95" text-anchor="middle" class="t">桶 a1e1t1</text><text x="390" y="115" text-anchor="middle" class="t">[eat, tea, ate]</text>
                <rect x="300" y="150" width="180" height="50" rx="8" class="good"/><text x="390" y="180" text-anchor="middle" class="t">桶 a1n1t1: [tan, nat]</text>
                <rect x="300" y="220" width="180" height="50" rx="8" class="good"/><text x="390" y="250" text-anchor="middle" class="t">桶 a1b1t1: [bat]</text>
                <text x="60" y="300" class="s">6 个字符串只做 6 次键计算，分组通过哈希表直接完成。</text>
              </svg>
            `,
          },
        },
        {
          id: "sort-key",
          label: "排序键视角",
          svgMarkup: `
            <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="排序键分组示意图">
              <defs>
                <style>
                  .box{fill:var(--surface);stroke:var(--border);stroke-width:1.5}
                  .box-active{fill:var(--primary-weak,#dbeafe);stroke:var(--primary);stroke-width:2}
                  .box-done{fill:var(--success-weak,#dcfce7);stroke:var(--success);stroke-width:2}
                  .box-warn{fill:var(--warning-weak,#fef3c7);stroke:var(--warning);stroke-width:2}
                  .txt{fill:var(--text);font-size:14px;font-family:monospace}
                  .small{fill:var(--text-muted);font-size:12px}
                  .label{fill:var(--text);font-size:13px;font-weight:600}
                  .arrow{stroke:var(--text-muted);stroke-width:1.5;fill:none;marker-end:url(#ah2)}
                </style>
                <marker id="ah2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="var(--text-muted)" /></marker>
              </defs>
              <text x="30" y="32" class="label">原字符串</text>
              <text x="300" y="32" class="label">排序后的键</text>
              <text x="560" y="32" class="label">归入桶</text>
              <g data-hotspot="sk-eat"><rect x="30" y="70" width="140" height="44" rx="8" class="box-active"/><text x="100" y="98" text-anchor="middle" class="txt">"eat"</text></g>
              <g data-hotspot="sk-sort"><rect x="280" y="70" width="160" height="44" rx="8" class="box"/><text x="360" y="98" text-anchor="middle" class="txt">"aet"</text></g>
              <g data-hotspot="sk-bucket"><rect x="540" y="70" width="170" height="44" rx="8" class="box-done"/><text x="625" y="98" text-anchor="middle" class="txt">桶 "aet"</text></g>
              <path d="M170,92 L280,92" class="arrow"/><path d="M440,92 L540,92" class="arrow"/>
              <g data-hotspot="sk-tea"><rect x="30" y="150" width="140" height="44" rx="8" class="box-active"/><text x="100" y="178" text-anchor="middle" class="txt">"tea"</text></g>
              <rect x="280" y="150" width="160" height="44" rx="8" class="box"/><text x="360" y="178" text-anchor="middle" class="txt">"aet"</text>
              <rect x="540" y="150" width="170" height="44" rx="8" class="box-done"/><text x="625" y="178" text-anchor="middle" class="txt">同桶 "aet"</text>
              <path d="M170,172 L280,172" class="arrow"/><path d="M440,172 L540,172" class="arrow"/>
              <g data-hotspot="sk-tan"><rect x="30" y="230" width="140" height="44" rx="8" class="box-warn"/><text x="100" y="258" text-anchor="middle" class="txt">"tan"</text></g>
              <rect x="280" y="230" width="160" height="44" rx="8" class="box"/><text x="360" y="258" text-anchor="middle" class="txt">"ant"</text>
              <rect x="540" y="230" width="170" height="44" rx="8" class="box-warn"/><text x="625" y="258" text-anchor="middle" class="txt">新桶 "ant"</text>
              <path d="M170,252 L280,252" class="arrow"/><path d="M440,252 L540,252" class="arrow"/>
              <text x="30" y="325" class="small">排序键直观但每个字符串要排序；计数键把比较变成固定 26 位统计。</text>
            </svg>
          `,
          hotspots: [
            { id: "sk-eat", title: "eat 排序前", detail: "原字符串 \"eat\" 的字符顺序是 e、a、t，共 3 个字符。排序键方案先把字符拆开再按字典序重排，得到统一形式 \"aet\"，作为后续哈希分组使用的键。", relatedFrame: { sceneId: "contrast-sorted-key", frameIndex: 1 } },
            { id: "sk-sort", title: "排序得到 aet", detail: "将 \"eat\" 的 3 个字符 e、a、t 按字典序排序后得到 \"aet\"。这个键长度为 3，计算代价与排序算法有关，通常是 O(k log k)，这里 k=3，所以一次排序成本很小但会随长度增长。", relatedFrame: { sceneId: "contrast-sorted-key", frameIndex: 1 } },
            { id: "sk-bucket", title: "桶 aet 收纳结果", detail: "键 \"aet\" 对应的桶最终会收纳 \"eat\"、\"tea\"、\"ate\" 共 3 个字符串。它们排序后都变成同一个键 \"aet\"，因此被判定为同一组异位词并放入同一个桶。", relatedFrame: { sceneId: "contrast-sorted-key", frameIndex: 2 } },
            { id: "sk-tea", title: "tea 同样变成 aet", detail: "字符串 \"tea\" 的原始顺序是 t、e、a，排序后得到 \"aet\"，与 \"eat\" 的排序键完全一致。因为标准化键相同，所以 \"tea\" 会进入 \"aet\" 对应的同一个桶。", relatedFrame: { sceneId: "contrast-sorted-key", frameIndex: 3 } },
            { id: "sk-tan", title: "tan 变成 ant", detail: "字符串 \"tan\" 的 3 个字符 t、a、n 排序后得到 \"ant\"，与键 \"aet\" 不同（第二个字符是 n 而不是 e），因此会创建新桶 \"ant\"，体现按键区分分组。", relatedFrame: { sceneId: "contrast-sorted-key", frameIndex: 5 } },
          ],
        },
      ],
    },    {
      id: "fig-bucket-growth",
      title: "图解 2：哈希桶如何一步步长大",
      instruction: "点击桶或字符串热点，观察某个键何时新建、何时追加；切换视角查看中间状态与最终状态。",
      caption: "分组过程就是不断计算键并把字符串放进对应桶的过程。",
      interactions: ["hotspot-click", "mode-switch", "legend-toggle"],
      svgModes: [
        {
          id: "mid-state",
          label: "处理中（前 4 个）",
          svgMarkup: `
            <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="处理前四个字符串时的桶状态">
              <defs><style>
                .panel{fill:var(--surface);stroke:var(--border);stroke-width:1.5}
                .bucket{fill:var(--success-weak,#dcfce7);stroke:var(--success);stroke-width:1.5}
                .bucket2{fill:var(--warning-weak,#fef3c7);stroke:var(--warning);stroke-width:1.5}
                .bucket3{fill:var(--primary-weak,#dbeafe);stroke:var(--primary);stroke-width:1.5}
                .item{fill:var(--bg);stroke:var(--border);stroke-width:1}
                .txt{fill:var(--text);font-size:13px;font-family:monospace}
                .small{fill:var(--text-muted);font-size:12px}
                .label{fill:var(--text);font-size:13px;font-weight:600}
              </style></defs>
              <text x="30" y="32" class="label">已处理：eat, tea, tan, ate（第 4 个刚放入）</text>
              <g data-hotspot="bg-bucket-aet"><rect x="60" y="70" width="280" height="130" rx="10" class="bucket"/><text x="200" y="95" text-anchor="middle" class="label">桶 key = "a1e1t1"</text><rect x="90" y="115" width="70" height="34" rx="6" class="item"/><text x="125" y="137" text-anchor="middle" class="txt">eat</text><rect x="170" y="115" width="70" height="34" rx="6" class="item"/><text x="205" y="137" text-anchor="middle" class="txt">tea</text><rect x="250" y="115" width="70" height="34" rx="6" class="item"/><text x="285" y="137" text-anchor="middle" class="txt">ate</text><text x="200" y="180" text-anchor="middle" class="small">3 个元素</text></g>
              <g data-hotspot="bg-bucket-ant"><rect x="420" y="70" width="240" height="130" rx="10" class="bucket2"/><text x="540" y="95" text-anchor="middle" class="label">桶 key = "a1n1t1"</text><rect x="505" y="115" width="70" height="34" rx="6" class="item"/><text x="540" y="137" text-anchor="middle" class="txt">tan</text><text x="540" y="180" text-anchor="middle" class="small">1 个元素</text></g>
              <g data-hotspot="bg-pending"><rect x="60" y="240" width="600" height="70" rx="10" class="panel"/><text x="90" y="268" class="label">待处理：</text><rect x="170" y="248" width="70" height="34" rx="6" class="item"/><text x="205" y="270" text-anchor="middle" class="txt">nat</text><rect x="260" y="248" width="70" height="34" rx="6" class="item"/><text x="295" y="270" text-anchor="middle" class="txt">bat</text><text x="360" y="270" class="small">nat 会命中 a1n1t1，bat 会新建 a1b1t1</text></g>
              <g data-hotspot="bg-rule"><text x="60" y="340" class="small">规则：先算键，再查桶；桶存在就追加，不存在就创建。</text></g>
            </svg>
          `,
          hotspots: [
            { id: "bg-bucket-aet", title: "桶 a1e1t1", detail: "处理完前 4 个字符串 \"eat,tea,tan,ate\" 后，键 \"a1e1t1\" 的桶里有 [\"eat\",\"tea\",\"ate\"] 共 3 个字符串，它们都由 a、e、t 各 1 个组成，说明同键归桶规则已经生效且无遗漏。" },
            { id: "bg-bucket-ant", title: "桶 a1n1t1", detail: "键 \"a1n1t1\" 当前只有 [\"tan\"] 1 个元素，因为到第 4 步为止还没遇到 \"nat\"。下一个待处理的 \"nat\" 计数同样是 a1n1t1，会命中这个桶并使桶大小变成 2。" },
            { id: "bg-pending", title: "待处理元素", detail: "还剩 \"nat\" 和 \"bat\" 共 2 个字符串未处理：\"nat\" 的计数键是 a1n1t1 会命中第二个桶，\"bat\" 的计数键是 a1b1t1（含 b1、没有 n）会触发新建第三个桶。" },
            { id: "bg-rule", title: "归桶规则", detail: "每次只做三件事：计算键（例如 \"ate\" -> a1e1t1）、判断桶是否存在（存在）、追加字符串。整个过程不需要回头比较旧字符串，6 个输入总共处理 6 次。" },
          ],
          legend: [
            { label: "已存在桶", color: "var(--success)", active: true },
            { label: "待处理项", color: "var(--border)", active: true },
          ],
        },
        {
          id: "final-state",
          label: "最终状态（6 个全处理）",
          svgMarkup: `
            <svg viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="全部处理完成后的三个桶">
              <defs><style>
                .panel{fill:var(--surface);stroke:var(--border);stroke-width:1.5}
                .bucket{fill:var(--success-weak,#dcfce7);stroke:var(--success);stroke-width:1.5}
                .bucket2{fill:var(--warning-weak,#fef3c7);stroke:var(--warning);stroke-width:1.5}
                .bucket3{fill:var(--primary-weak,#dbeafe);stroke:var(--primary);stroke-width:1.5}
                .item{fill:var(--bg);stroke:var(--border);stroke-width:1}
                .txt{fill:var(--text);font-size:13px;font-family:monospace}
                .small{fill:var(--text-muted);font-size:12px}
                .label{fill:var(--text);font-size:13px;font-weight:600}
              </style></defs>
              <text x="30" y="32" class="label">全部 6 个字符串处理完成：形成 3 个桶</text>
              <g data-hotspot="fn-aet"><rect x="40" y="70" width="300" height="120" rx="10" class="bucket"/><text x="190" y="95" text-anchor="middle" class="label">a1e1t1</text><rect x="60" y="110" width="70" height="34" rx="6" class="item"/><text x="95" y="132" text-anchor="middle" class="txt">eat</text><rect x="140" y="110" width="70" height="34" rx="6" class="item"/><text x="175" y="132" text-anchor="middle" class="txt">tea</text><rect x="220" y="110" width="70" height="34" rx="6" class="item"/><text x="255" y="132" text-anchor="middle" class="txt">ate</text><text x="190" y="170" text-anchor="middle" class="small">共 3 个</text></g>
              <g data-hotspot="fn-ant"><rect x="370" y="70" width="170" height="120" rx="10" class="bucket2"/><text x="455" y="95" text-anchor="middle" class="label">a1n1t1</text><rect x="385" y="110" width="60" height="34" rx="6" class="item"/><text x="415" y="132" text-anchor="middle" class="txt">tan</text><rect x="455" y="110" width="60" height="34" rx="6" class="item"/><text x="485" y="132" text-anchor="middle" class="txt">nat</text><text x="455" y="170" text-anchor="middle" class="small">共 2 个</text></g>
              <g data-hotspot="fn-abt"><rect x="570" y="70" width="140" height="120" rx="10" class="bucket3"/><text x="640" y="95" text-anchor="middle" class="label">a1b1t1</text><rect x="605" y="110" width="70" height="34" rx="6" class="item"/><text x="640" y="132" text-anchor="middle" class="txt">bat</text><text x="640" y="170" text-anchor="middle" class="small">共 1 个</text></g>
              <g data-hotspot="fn-result"><rect x="40" y="230" width="670" height="90" rx="10" class="panel"/><text x="60" y="258" class="label">最终输出（顺序可不同）：</text><text x="60" y="286" class="txt">[["eat","tea","ate"], ["tan","nat"], ["bat"]]</text><text x="60" y="308" class="small">三个桶覆盖了全部 6 个输入字符串，没有遗漏也没有重复。</text></g>
            </svg>
          `,
          hotspots: [
            { id: "fn-aet", title: "a1e1t1 组", detail: "该组包含 \"eat\"、\"tea\"、\"ate\" 共 3 个字符串。它们的 26 位计数向量完全相同：a=1、e=1、t=1，其余 23 个字母计数都为 0，所以共享同一个键 a1e1t1 并归为一组。" },
            { id: "fn-ant", title: "a1n1t1 组", detail: "该组包含 \"tan\"、\"nat\" 共 2 个字符串，计数键为 a1n1t1。与 a1e1t1 相比只是把 e=1 换成了 n=1，两个计数向量不同，因此不能混入同一组，必须单独成桶。" },
            { id: "fn-abt", title: "a1b1t1 组", detail: "该组只有 \"bat\" 1 个字符串，计数键是 a1b1t1（a=1,b=1,t=1）。即使某个桶只有 1 个元素，它也是输入的一部分，仍必须作为一个合法分组返回。" },
            { id: "fn-result", title: "结果完整性", detail: "输入 6 个字符串，输出 3 组共 6 个元素。每个字符串恰好出现一次，说明分组过程既没有漏掉也没有重复放入，这与前面的不变量一致。" },
          ],
          legend: [
            { label: "a/e/t 组", color: "var(--success)", active: true },
            { label: "a/n/t 组", color: "var(--warning)", active: true },
            { label: "a/b/t 组", color: "var(--primary)", active: true },
          ],
        },
      ],
    },
  ],  scenes: [
    {
      id: "trace-count-key",
      title: "主解：计数键分组",
      kind: "trace",
      visualizerType: "hash-map",
      summary: "用长度为 26 的字母计数数组为每个字符串生成稳定键，再用哈希表把相同键的字符串归入同一个桶。这个动画重点展示“扫描字符 -> 生成计数键 -> 入桶”的完整过程。",
      presets: [
        { label: "常规", value: "eat,tea,tan,ate,nat,bat", explanation: "经典示例，包含三组异位词，能看到命中已有桶与新建桶两种情况。" },
        { label: "边界", value: '"",b,""', explanation: "包含空字符串和单字符，验证空串键与普通键都能正确分组。" },
        { label: "反直觉", value: "listen,silent,enlist,google,gooegl,abc", explanation: "较长单词混合单独项，观察计数键如何区分相似但不同组成的字符串。" },
      ],
      inputHint: {
        hint: "输入逗号分隔的字符串列表（仅小写字母）。也支持 JSON 数组格式。",
        placeholder: "eat,tea,tan,ate,nat,bat",
        example: "listen,silent,enlist,google,gooegl",
        limits: "最多 12 个字符串，每个字符串长度 1~10，且仅包含英文字母；支持空字符串用 JSON 格式输入。",
      },
      parseInput: parseStrsInput,
      code: { py: traceCodePy, js: traceCodeJs },
      lineNotes: {
        py: { 2: "groups 是哈希表：键是计数编码，值是同组字符串列表。", 4: "为当前字符串新建 26 位计数数组，分别对应 a~z。", 6: "把字符映射到 0~25 的下标并累加出现次数。", 7: "把计数数组转成不可变键，保证可作为字典 key。", 10: "相同键的字符串追加到同一个桶中。" },
        js: { 2: "用 Map 存储分组，键为计数编码字符串。", 4: "创建长度 26 的计数数组并初始化为 0。", 6: "通过 charCodeAt 计算字母下标并累加。", 7: "用 join('#') 生成稳定字符串键。", 10: "将当前字符串追加到对应桶。" },
      },
      generateSteps: generateTraceSteps,
      invariantText: "处理完前 i 个字符串后，groups 中每个桶都只包含计数键相同的字符串，且没有遗漏。",
      quizPromptCount: 2,
      ariaLabel: "字母异位词分组计数键动画演示",
    },
    {
      id: "contrast-sorted-key",
      title: "对照：排序键分组",
      kind: "contrast",
      visualizerType: "array",
      summary: "把每个字符串排序后作为键进行分组。思路直观，适合快速理解“标准化键”概念；与计数键相比，单个字符串多了排序开销 O(k log k)。",
      presets: [
        { label: "常规", value: "eat,tea,tan,ate,nat,bat", explanation: "与主解同一输入，便于对比两种键的分组结果。" },
        { label: "边界", value: "ab,ba,a", explanation: "包含不同长度字符串，观察排序键自然区分长度不同的情况。" },
        { label: "反直觉", value: "dbc,cbc,cbd,bcc", explanation: "字符相近但组成不同，排序后能快速看出哪些键相同、哪些不同。" },
      ],
      inputHint: {
        hint: "输入逗号分隔字符串列表，程序会展示每个字符串排序后的键。",
        placeholder: "eat,tea,tan,ate,nat,bat",
        example: "dbc,cbc,cbd,bcc",
        limits: "最多 12 个字符串，每个长度 1~10，仅英文字母。",
      },
      parseInput: parseStrsInput,
      code: { py: contrastCodePy, js: contrastCodeJs },
      lineNotes: {
        py: { 4: "对字符串排序得到标准化键，如 eat -> aet。", 5: "如果键第一次出现，需要先创建空桶。", 7: "把原字符串追加到该排序键对应的桶。" },
        js: { 4: "split+sort+join 将字符串排序成标准化键。", 5: "检查 Map 中是否已有该排序键。", 7: "将原字符串加入对应分组。" },
      },
      generateSteps: generateContrastSteps,
      invariantText: "处理完前 i 个字符串后，每个桶的键都是桶内字符串排序后的结果，且桶内容完整。",
      quizPromptCount: 1,
      ariaLabel: "字母异位词分组排序键对照动画",
    },
  ],

  pitfalls: [
    {
      title: "用排序后的原字符串覆盖了原值",
      badHtml: "<p>把 <code>s = ''.join(sorted(s))</code> 后直接把 <code>s</code> 放进桶里，结果桶里存的是排序后的字符串，丢失了原始输入。</p>",
      goodHtml: "<p>分开保存：<code>key = ''.join(sorted(s))</code> 作为键，桶里追加原始的 <code>s</code>。</p>",
      badCode: "groups.setdefault(''.join(sorted(s)), []).append(''.join(sorted(s)))",
      goodCode: "key = ''.join(sorted(s))\ngroups.setdefault(key, []).append(s)",
      why: "键只是分组依据，答案需要返回原始字符串分组；把键和原值混用会导致输出错误。",
    },
    {
      title: "计数键拼接不带分隔符导致歧义",
      badHtml: "<p>把计数数组直接拼成 <code>\"11...\"</code> 这类无分隔字符串，可能让 \"1,11\" 和 \"11,1\" 产生混淆。</p>",
      goodHtml: "<p>使用带分隔符的编码，如 <code>count.join('#')</code>，或使用元组/固定 26 位结构作为键。</p>",
      badCode: "const key = count.join(''); // 可能歧义",
      goodCode: "const key = count.join('#'); // 例如 1#0#...#11#... 无歧义",
      why: "哈希键必须一一对应字母组成。没有分隔符时，不同计数向量可能拼出相同字符串，导致错误分组。",
    },
    {
      title: "忘记处理空字符串",
      badHtml: "<p>遇到空字符串 <code>\"\"</code> 时直接跳过，导致结果缺少空字符串分组。</p>",
      goodHtml: "<p>空字符串的计数键是全 0（或空编码），它也是合法输入，应正常入桶。</p>",
      badCode: "if (!s) continue; // 错误跳过",
      goodCode: "key = encodeCount(s)  // \"\" -> 全零键\ngroups.setdefault(key, []).append(s)",
      why: "题目约束允许字符串长度为 0，空字符串与空字符串互为异位词，必须被正确分组。",
    },
  ],

  interview: [
    { question: "为什么本题计数键通常优于排序键？", answer: "排序键对每个长度为 k 的字符串需要 O(k log k) 时间；计数键只需扫描一次字符串统计 26 个字母，时间 O(k)。当字符串较多时，计数键常数更小也更稳定。", followUp: "如果字符集不是 26 个小写字母，而是 Unicode 字符，计数键该怎么设计？" },
    { question: "哈希表分组的空间复杂度里，哪些部分是必须的？", answer: "输出结果本身就需要存储所有 n 个字符串，总计 O(n*k) 空间；哈希表的键和桶结构也需要 O(n*k) 量级。除了输出，额外可控的是键的表示方式。", followUp: "如果要求原地返回或极限节省空间，你会如何取舍（提示：这通常与题目返回要求冲突）？" },
  ],

  quiz: [
    { question: "\"eat\" 和 \"tea\" 为什么会进入同一个桶？", options: ["因为它们排序后都是 \"aet\"，计数键也都是 a1e1t1", "因为它们长度相同就一定是异位词", "因为它们首字母不同但末字母相同", "因为哈希表会自动忽略字符顺序"], answerIndex: 0, explanation: "异位词的判定依据是字母组成相同。排序键和计数键都能把这种相同组成映射到同一个键。" },
    { question: "对于输入 [\"bdddddddddd\",\"bbbbbbbbbbc\"]，计数键能否区分它们？", options: ["能，前者有 1 个 b 和 10 个 d，后者有 9 个 b 和 1 个 c，计数向量不同", "不能，因为它们长度相同", "不能，因为它们都只包含 b/c/d", "能，但只能靠排序不能靠计数"], answerIndex: 0, explanation: "计数键记录每个字母出现次数，长度相同但组成不同的字符串计数向量必然不同。" },
    { question: "本题使用计数键时，单个字符串生成键的时间复杂度是？", options: ["O(k)，k 为字符串长度", "O(k log k)", "O(26 * k log k)", "O(1)"], answerIndex: 0, explanation: "需要扫描字符串一次统计 26 个字母，扫描成本 O(k)；26 是固定常数。" },
    { question: "下面哪种情况最适合用哈希分组而不是两两比较？", options: ["字符串数量很多，需要按某种可计算特征分类", "只有两个字符串且只比较一次", "数据已经排序且只需判断相邻元素", "问题要求原地交换且不允许额外空间"], answerIndex: 0, explanation: "哈希分组擅长“计算特征 -> 归桶”，当数据量大、分组特征明确时能避免大量重复比较。" },
  ],

  relatedProblems: [
    { id: "lc0242", title: "有效的字母异位词", reason: "同样比较字母组成，可用计数数组直接判断两字符串是否同组。" },
    { id: "lc0438", title: "找到字符串中所有字母异位词", reason: "把异位词判断扩展到滑动窗口中的固定长度子串匹配。" },
    { id: "lc0001", title: "两数之和", reason: "同属哈希分类：先计算/查询特征，再用哈希表实现 O(1) 级定位。" },
  ],

  relatedTopicIds: ["06-hash-table"],
};

export default PROBLEM_DATA;