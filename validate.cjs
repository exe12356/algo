const { pathToFileURL } = require("node:url");
const path = require("node:path");

const files = ["05-monotonic-stack.js","06-hash-table.js","11-graph-traversal.js","12-graph-advanced.js"];

for (const f of files) {
  const t = (await import(pathToFileURL(path.resolve("D:/opencode/algo/topics/data", f)).href)).default;
  if (!t?.id || !t.diagram?.modes?.length || !t.lessons?.length || !t.pitfalls?.length || !t.cheatsheet?.length || !t.quiz?.length) throw new Error(f + " missing fields");
  for (const l of t.lessons) {
    const py = l.code.py.split("\n").length, js = l.code.js.split("\n").length;
    if (l.parseInput("").ok || l.parseInput("@@invalid@@").ok) throw new Error(f + " " + l.id + " bad validation");
    let hasQP = false;
    for (const p of l.presets) {
      const r = l.parseInput(p.value);
      if (!r.ok) throw new Error(f + " " + l.id + " preset " + p.value + ": " + r.error);
      const steps = l.generateSteps(r.data);
      if (!Array.isArray(steps) || !steps.length || steps.length > 500) throw new Error(f + " " + l.id + " bad steps");
      for (const s of steps) {
        if (s.quizPrompt) { hasQP = true; if (s.quizPrompt.options.length < 2) throw new Error(f + " options<2"); }
        for (const ln of s.codeLines?.py || []) if (ln < 1 || ln > py) throw new Error(f + " py line " + ln);
        for (const ln of s.codeLines?.js || []) if (ln < 1 || ln > js) throw new Error(f + " js line " + ln);
      }
    }
    if (!hasQP) throw new Error(f + " " + l.id + " missing quizPrompt");
  }
  console.log("OK", f);
}