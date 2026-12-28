// 広告の ID を、cap sync のあとの iPhone の設定と画面へ入れる（Codemagic の中で使う）。本番の ID はリポジトリに書かず、環境変数から受け取る。
//   node tools/ios/ads.mjs                    入れる
//   node tools/ios/ads.mjs --export-options   ipa を作るときの指定を出す（お試し版は審査に出せない印を付ける）
// app-targets.json の stage: trial = お試し版（広告ユニットは画面側のテスト用のまま）、store = ストア版（本番の 3 つが要る）
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = process.env.NPB_ROOT ?? fileURLToPath(new URL('../..', import.meta.url));
const { stage } = JSON.parse(readFileSync(join(ROOT, 'app-targets.json'), 'utf8'));
if (!['trial', 'store'].includes(stage)) throw new Error(`app-targets.json の stage「${stage}」は trial か store にする`);

if (process.argv[2] === '--export-options') {
  console.log(JSON.stringify(stage === 'trial' ? { testFlightInternalTestingOnly: true } : {}));
  process.exit(0);
}

const need = (name, re) => {
  const v = process.env[name] ?? '';
  if (!re.test(v)) throw new Error(`環境変数 ${name} が無いか、形が違う`); // 値は出さない
  return v;
};
const edit = (file, re, to) => {
  const path = join(ROOT, file), s = readFileSync(path, 'utf8');
  if (!re.test(s)) throw new Error(`${file} に ${re} が見つからない`);
  writeFileSync(path, s.replace(re, to));
};

const html = 'ios/App/App/public/index.html';
const built = /<meta name="npb-ads" content="[^"]*" data-stage="(\w+)"/.exec(readFileSync(join(ROOT, html), 'utf8'))?.[1];
if (built !== stage) throw new Error(`画面は「${built}」で作られているのに、app-targets.json は「${stage}」。pack.sh からやり直す`);

const app = need('ADMOB_IOS_APP_ID', /^ca-app-pub-\d{16}~\d{10}$/);
edit('ios/App/App/Info.plist', /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*/, `$1${app}`);
if (stage === 'store') {
  const ids = ['BANNER', 'INTERSTITIAL', 'REWARDED'].map((k) => need(`VITE_ADMOB_${k}_IOS`, /^ca-app-pub-(?!3940256099942544)\d{16}\/\d{10}$/));
  edit(html, /(<meta name="npb-ads" content=")[^"]*/, `$1${ids.join(',')}`);
}
console.log(stage === 'store' ? '広告: 本番の ID を入れた（ストア版）' : '広告: テスト広告（お試し版。審査には出せない）');
