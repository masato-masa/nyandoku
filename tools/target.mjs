// target.json の値を Xcode の設定へ写す。  node tools/target.mjs [--check | <値の名前>]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const t = JSON.parse(readFileSync(join(ROOT, 'target.json'), 'utf8'));
if (!['trial', 'store'].includes(t.stage)) throw new Error(`stage「${t.stage}」は trial か store にする`);
const arg = process.argv[2];
if (arg === '--export-options') { // お試し版には「TestFlight の内部テスト専用」の印を付ける
  console.log(JSON.stringify(t.stage === 'trial' ? { testFlightInternalTestingOnly: true } : {}));
  process.exit(0);
}
if (arg && !arg.startsWith('--')) {
  if (!(arg in t)) throw new Error(`「${arg}」は target.json に無い`);
  console.log(t[arg]);
  process.exit(0);
}
for (const [file, edits] of [
  ['ios/App/App.xcodeproj/project.pbxproj', [
    [/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${t.bundleId};`],
    [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${t.version};`]]],
  ['ios/App/App/Info.plist', [[/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/g, `$1${t.displayName}`]]],
]) {
  const path = join(ROOT, file), before = readFileSync(path, 'utf8');
  let after = before;
  for (const [re, to] of edits) { if (!after.match(re)) throw new Error(`${file} に ${re} が無い`); after = after.replace(re, to); }
  if (after === before) continue;
  if (arg === '--check') throw new Error(`${file} が target.json と違う。node tools/target.mjs を実行する`);
  writeFileSync(path, after);
}
console.log(`登録先: ${t.bundleId} ${t.version}「${t.displayName}」（${t.stage}）`);
