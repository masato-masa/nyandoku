// App Store Connect API の呼び出し（nyandoku の tools/asc/api.mjs の写し）。キーは Codemagic の連携（nyandoku-asc）が渡す環境変数をそのまま使い、値はどこにも出さない。
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const { APP_STORE_CONNECT_ISSUER_ID: iss, APP_STORE_CONNECT_KEY_IDENTIFIER: kid, APP_STORE_CONNECT_PRIVATE_KEY: key } = process.env;
if (!iss || !kid || !key) { console.log('接続キーが渡されていない:', { issuer: !!iss, keyId: !!kid, key: !!key }); process.exit(2); }
// Codemagic の道具（codemagic-cli-tools）と同じ読み方: 値そのもの、@env:名前、@file:場所
function resolve(v) {
  if (v.startsWith('@env:')) return resolve(process.env[v.slice(5)] ?? '');
  if (v.startsWith('@file:')) return readFileSync(v.slice(6).replace(/^~/, homedir()).replace(/\$\{?(\w+)\}?/g, (_, n) => process.env[n] ?? ''), 'utf8');
  return v;
}
function load() {
  const v = resolve(key).replace(/\\n/g, '\n').trim();
  const body = v.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const forms = [() => createPrivateKey(v), () => createPrivateKey(`-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`), () => createPrivateKey(Buffer.from(v, 'base64').toString())];
  for (const f of forms) try { return f(); } catch { /* 次の形 */ }
  // 値は出さない。形だけ
  console.log('キーの形が読めない:', { ref: /^@(\w+):/.exec(key)?.[1] ?? 'なし', pem: v.includes('BEGIN'), lines: v.split('\n').length, size: v.length });
  process.exit(3);
}
const pem = load();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
let token = '', until = 0;
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  if (now > until - 60) {
    until = now + 900;
    const head = `${b64({ alg: 'ES256', kid: resolve(kid).trim(), typ: 'JWT' })}.${b64({ iss: resolve(iss).trim(), iat: now, exp: until, aud: 'appstoreconnect-v1' })}`;
    token = `${head}.${sign('sha256', Buffer.from(head), { key: pem, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
  }
  return token;
}
/** ニャンクのために出してよい書き込みだけ。store = 1.0 の下書き（文・画像・ビルド・カテゴリ・無料の設定・配信先）。審査への提出と、年齢などの申告はどこからも出せない */
const WRITABLE = { register: /^\/v1\/bundleIds$/, deliver: /^\/v1\/(betaGroups|betaTesters|betaGroups\/[\w-]+\/relationships\/betaTesters)$/,
  store: /^(\/v1\/(appStoreVersions|appStoreVersionLocalizations|appInfos|appInfoLocalizations|appStoreReviewDetails|appAssetLibraryImages|appAssetLibraryPlacements|appAssetLibraryPlacementOrderingRequests)(\/[\w-]+)?|\/v1\/appPriceSchedules|\/v2\/appAvailabilities)$/ };
const allowed = (path) => WRITABLE[process.env.ASC_MODE]?.test(path) ?? false;
export async function api(method, path, body) {
  if (method !== 'GET' && !allowed(path)) throw new Error(`この回では出せない: ${method} ${path}`);
  for (let i = 0; ; i++) {
    const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, { method, headers: { Authorization: `Bearer ${jwt()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    if ((r.status === 429 || r.status >= 500) && method === 'GET' && i < 4) { await new Promise((k) => setTimeout(k, 3000 * (i + 1))); continue; }
    const t = await r.text(), j = t ? JSON.parse(t) : {};
    if (!r.ok) { const e = new Error(`${method} ${path} → ${r.status} ${JSON.stringify(j.errors?.map((x) => ({ code: x.code, title: x.title, detail: x.detail, at: x.source })))}`); e.status = r.status; throw e; }
    return j;
  }
}
export const get = (p) => api('GET', p);
