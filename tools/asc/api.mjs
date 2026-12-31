// App Store Connect API の呼び出し。キーは Codemagic の連携（nyandoku-asc）が渡す環境変数をそのまま使い、値はどこにも出さない。
import { createPrivateKey, sign } from 'node:crypto';
const { APP_STORE_CONNECT_ISSUER_ID: iss, APP_STORE_CONNECT_KEY_IDENTIFIER: kid, APP_STORE_CONNECT_PRIVATE_KEY: key } = process.env;
if (!iss || !kid || !key) { console.log('接続キーが渡されていない:', { issuer: !!iss, keyId: !!kid, key: !!key }); process.exit(2); }
const pem = createPrivateKey(key.replace(/\\n/g, '\n'));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
let token = '', until = 0;
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  if (now > until - 60) {
    until = now + 900;
    const head = `${b64({ alg: 'ES256', kid, typ: 'JWT' })}.${b64({ iss, iat: now, exp: until, aud: 'appstoreconnect-v1' })}`;
    token = `${head}.${sign('sha256', Buffer.from(head), { key: pem, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
  }
  return token;
}
export const APP = '6843577384';
/** 読むだけの回では GET 以外を出せない。書く回でも、審査への提出・申告・価格・配信には触れない */
const WRITABLE = /^\/v1\/(appStoreVersions|appStoreVersionLocalizations|appInfoLocalizations|appStoreReviewDetails|appAssetLibraryImages|appAssetLibraryPlacements|appAssetLibraryPlacementOrderingRequests)(\/|$)/;
export async function api(method, path, body) {
  if (method !== 'GET' && (process.env.ASC_MODE !== 'write' || !WRITABLE.test(path))) throw new Error(`この回では出せない: ${method} ${path}`);
  for (let i = 0; ; i++) {
    const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, { method, headers: { Authorization: `Bearer ${jwt()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    if ((r.status === 429 || r.status >= 500) && method === 'GET' && i < 4) { await new Promise((k) => setTimeout(k, 3000 * (i + 1))); continue; }
    const t = await r.text(), j = t ? JSON.parse(t) : {};
    if (!r.ok) { const e = new Error(`${method} ${path} → ${r.status} ${JSON.stringify(j.errors?.map((x) => ({ code: x.code, title: x.title, detail: x.detail, at: x.source })))}`); e.status = r.status; throw e; }
    return j;
  }
}
export const get = (p) => api('GET', p);
