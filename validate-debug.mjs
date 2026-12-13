import { pathToFileURL } from 'node:url';
import path from 'node:path';
const files = ['05-monotonic-stack.js','06-hash-table.js','09-binary-tree.js','10-heap.js','11-graph-traversal.js','12-graph-advanced.js','13-union-find-trie.js','14-backtracking.js','15-greedy-intervals.js','16-dp.js'];
for (const f of files) {
  try {
    const mod = await import(pathToFileURL(path.resolve('topics/data', f)).href);
    const t = mod.default;
    if (!t || !t.id || !t.diagram?.modes?.length || !t.lessons?.length || !t.pitfalls?.length || !t.cheatsheet?.length || !t.quiz?.length) { console.log(`${f}: Missing fields`); continue; }
    for (const l of t.lessons) {
      const pyLines = l.code.py.split('\n').length;
      const jsLines = l.code.js.split('\n').length;
      console.log(`${f} ${l.id}: pyLines=${pyLines}, jsLines=${jsLines}, presets=${l.presets.length}`);
      if (l.parseInput('').ok) console.log(`${f} ${l.id}: empty should fail`);
      if (l.parseInput('@@invalid@@').ok) console.log(`${f} ${l.id}: invalid should fail`);
      let hasQuizPrompt = false;
      for (const p of l.presets) {
        try {
          const res = l.parseInput(p.value);
          if (!res.ok) { console.log(`${f} ${l.id} ${l.presets.indexOf(p)}: preset "${p.value}" failed: ${res.error}`); }
          else {
            const steps = l.generateSteps(res.data);
            if (!Array.isArray(steps) || steps.length === 0 || steps.length > 500) { console.log(`${f} ${l.id}: bad steps count ${steps?.length}`); }
            else {
              for (const s of steps) {
                if (s.quizPrompt) hasQuizPrompt = true;
                for (const ln of (s.codeLines?.py || [])) { if (ln < 1 || ln > pyLines) console.log(`${f} ${l.id} py line ${ln} out of 1..${pyLines}`); }
                for (const ln of (s.codeLines?.js || [])) { if (ln < 1 || ln > jsLines) console.log(`${f} ${l.id} js line ${ln} out of 1..${jsLines}`); }
              }
            }
          }
        } catch(e) { console.log(`${f} ${l.id} ${l.presets.indexOf(p)}: preset "${p.value}" ERROR: ${e.message}`); }
      }
      if (!hasQuizPrompt) console.log(`${f} ${l.id}: missing quizPrompt`);
    }
  } catch (e) { console.log(`${f}: Import error: ${e.message}`); }
}
console.log('DONE');