// 本番の広告の ID を、cap sync のあとの iPhone の設定と画面へ入れる（Codemagic の中で使う。ねこパズル日和の tools/ios/ads.mjs と同じ考え方）。
// ID はリポジトリに書かず、環境変数グループ nyank_ads から受け取る。stage が store のときだけ要り、1 つでも欠けるとビルドが止まる。
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { stage } = JSON.parse(readFileSync(join(ROOT, 'target.json'), 'utf8'));
const HTML = join(ROOT, 'ios/App/App/public/index.html'), PLIST = join(ROOT, 'ios/App/App/Info.plist');
const html = readFileSync(HTML, 'utf8');
const SLOT = /window\.NYANK_ADS = \{ stage: '(\w+)', banner: '', inter: '' \};/;
if (SLOT.exec(html)?.[1] !== stage) throw new Error(`画面の stage が target.json の「${stage}」と違う。pack.sh からやり直す`);
if (stage === 'store') {
  const TEST = 'ca-app-pub-3940256099942544'; // Google のテスト用。本番には入れない
  const need = (name, re) => { const v = process.env[name] ?? ''; if (!re.test(v) || v.startsWith(TEST)) throw new Error(`環境変数 ${name} が無いか、形が違う`); return v; };
  const app = need('NYANK_ADMOB_APP_ID', /^ca-app-pub-\d{16}~\d{10}$/);
  const banner = need('NYANK_ADMOB_BANNER', /^ca-app-pub-\d{16}\/\d{10}$/), inter = need('NYANK_ADMOB_INTERSTITIAL', /^ca-app-pub-\d{16}\/\d{10}$/);
  if (banner === inter) throw new Error('バナーと全画面の ID が同じ');
  writeFileSync(HTML, html.replace(SLOT, `window.NYANK_ADS = { stage: 'store', banner: '${banner}', inter: '${inter}' };`));
  const plist = readFileSync(PLIST, 'utf8'), slot = /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*/;
  if (!slot.test(plist)) throw new Error('Info.plist に GADApplicationIdentifier が無い');
  writeFileSync(PLIST, plist.replace(slot, `$1${app}`));
}
const tail = (v) => (v ?? '').slice(-4);
console.log(stage === 'store' ? `広告: 本番の ID を入れた（審査に出す版。末尾 ${tail(process.env.NYANK_ADMOB_APP_ID)} ${tail(process.env.NYANK_ADMOB_BANNER)} ${tail(process.env.NYANK_ADMOB_INTERSTITIAL)}）` : '広告: テスト広告（お試し版。審査には出せない）');
