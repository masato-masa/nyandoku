// 実行: npx esbuild scripts/auto-cross.ts --bundle --platform=node --format=esm --outfile=%TEMP%/ac.mjs && node %TEMP%/ac.mjs
// 自動 × の検証: レベル 1〜100 で、正解の猫の部分集合（0 匹 〜 全部、ランダム 60 通り + 1 匹ずつ増やす）を置いた状態を作り、
// 自動 × が正解の猫のマスに 1 つも付かないことを確かめる。
import { autoCrossOf, createGame, CAT } from '../src/core/game.ts';
const rnd = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
let levels = 0, states = 0, autoTotal = 0, bad = 0, badLevels = 0;
for (let lv = 1; lv <= 100; lv++) {
  const g = createGame(lv);
  const { puzzle } = g;
  const sol = new Set(puzzle.solution);
  const r = rnd(lv * 7919);
  const subsets: number[][] = [];
  const order = puzzle.solution.slice().sort(() => r() - 0.5);
  for (let k = 0; k <= order.length; k++) subsets.push(order.slice(0, k));
  for (let t = 0; t < 60; t++) subsets.push(puzzle.solution.filter(() => r() < 0.5));
  let lb = 0;
  for (const sub of subsets) {
    const marks = new Uint8Array(puzzle.n * puzzle.n);
    for (const c of sub) marks[c] = CAT;
    const a = autoCrossOf(puzzle, marks);
    states++;
    for (let i = 0; i < a.length; i++) if (a[i]) { autoTotal++; if (sol.has(i)) lb++; }
  }
  levels++;
  if (lb) { badLevels++; bad += lb; console.log('NG', lv, lb); }
}
console.log(`面 ${levels} / 状態 ${states} / 自動 × のべ ${autoTotal} / 正解の猫に付いた ${bad}（面 ${badLevels}）`);
process.exit(bad ? 1 : 0);
