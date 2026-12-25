// iPhone アプリの登録先（app-targets.json の use）を Xcode の設定へ写す。
//   node tools/ios/target.mjs          写す（ios/ の Info.plist と project.pbxproj）
//   node tools/ios/target.mjs --check  写してあるか確かめるだけ
//   node tools/ios/target.mjs bundleId 値を 1 つ出す（codemagic.yaml から使う）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const { use, targets } = JSON.parse(readFileSync(join(ROOT, 'app-targets.json'), 'utf8'));
const t = targets[use];
if (!t) throw new Error(`app-targets.json の use「${use}」が targets に無い`);

const arg = process.argv[2];
if (arg && !arg.startsWith('--')) {
  if (!(arg in t)) throw new Error(`「${arg}」は app-targets.json に無い`);
  console.log(t[arg]);
  process.exit(0);
}

const EDITS = [
  ['ios/App/App.xcodeproj/project.pbxproj', [
    [/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${t.bundleId};`],
    [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${t.version};`],
  ]],
  ['ios/App/App/Info.plist', [
    [/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/g, `$1${t.displayName}`],
  ]],
];
for (const [file, edits] of EDITS) {
  const path = join(ROOT, file);
  const before = readFileSync(path, 'utf8');
  let after = before;
  for (const [re, to] of edits) {
    if (!after.match(re)) throw new Error(`${file} に ${re} が見つからない`);
    after = after.replace(re, to);
  }
  if (after === before) continue;
  if (arg === '--check') throw new Error(`${file} が app-targets.json（${use}）と違う。node tools/ios/target.mjs を実行する`);
  writeFileSync(path, after);
}
console.log(`登録先: ${use}（${t.bundleId} ${t.version}「${t.displayName}」）`);
