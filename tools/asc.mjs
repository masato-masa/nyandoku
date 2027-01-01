// ニャンクの登録とお試し配信（Codemagic の中で使う）。ASC_MODE で出せる書き込みが決まる（asc-api.mjs）。
//   register  Bundle ID が無ければ登録し、アプリの登録があるかを見る
//   appid     アプリの番号だけを出す（無ければ空）
//   deliver   送ったビルドの処理を待ち、内部テストのグループ「自分用」を用意して本人を入れる
import { readFileSync } from 'node:fs';
import { api, get } from './asc-api.mjs';
const t = JSON.parse(readFileSync(new URL('../target.json', import.meta.url), 'utf8'));
const q = encodeURIComponent, mode = process.env.ASC_MODE;
const app = (await get(`/v1/apps?filter[bundleId]=${q(t.bundleId)}&limit=200`)).data.find((a) => a.attributes.bundleId === t.bundleId);
if (process.argv[2] === 'appid') { console.log(app?.id ?? ''); process.exit(0); }
const find = async () => (await get(`/v1/bundleIds?filter[identifier]=${q(t.bundleId)}&limit=200`)).data.find((b) => b.attributes.identifier === t.bundleId);
if (mode === 'register') {
  let b = await find();
  if (b) console.log('Bundle ID は登録済み:', b.attributes.identifier, b.attributes.name);
  else {
    await api('POST', '/v1/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: t.bundleId, name: 'Nyank', platform: 'IOS' } } });
    b = await find();
    console.log('Bundle ID を登録した:', b?.attributes.identifier, b?.attributes.name);
  }
}
console.log(app ? `アプリの登録: あり ${app.id}「${app.attributes.name}」 ${app.attributes.primaryLocale}` : 'アプリの登録: まだ無い');
if (!app) process.exit(0);
const builds = async () => (await get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data;
const show = (b) => console.log('ビルド', b.attributes.version, b.attributes.processingState, '期限', b.attributes.expirationDate);
if (mode !== 'deliver') { (await builds()).forEach(show); process.exit(0); }

const mine = process.env.NYANK_BUILD;
let b;
for (let i = 0; i < 40; i++) { // 最大 20 分
  b = (await builds()).find((x) => !mine || x.attributes.version === mine);
  if (b && b.attributes.processingState !== 'PROCESSING') break;
  await new Promise((r) => setTimeout(r, 30000));
}
if (!b) { console.log('ビルドがまだ見えない'); process.exit(1); }
show(b);
if (b.attributes.processingState !== 'VALID') process.exit(1);
let g = (await get(`/v1/apps/${app.id}/betaGroups?limit=50`)).data.find((x) => x.attributes.isInternalGroup);
if (!g) g = (await api('POST', '/v1/betaGroups', { data: { type: 'betaGroups', attributes: { name: '自分用', isInternalGroup: true, hasAccessToAllBuilds: true }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
console.log('内部テストのグループ:', g.attributes.name, '全ビルド自動', g.attributes.hasAccessToAllBuilds);
const count = async () => (await get(`/v1/betaGroups/${g.id}/betaTesters?limit=50`)).data.length;
if (!(await count())) { // 本人 = ねこパズル日和の内部テストに入っている人。名前やメールは出さない
  const old = (await get('/v1/apps/6843577384/betaGroups?limit=50')).data.filter((x) => x.attributes.isInternalGroup);
  const people = new Map();
  for (const o of old) for (const p of (await get(`/v1/betaGroups/${o.id}/betaTesters?limit=50`)).data) people.set(p.id, p);
  console.log('前のアプリの内部テスターの人数:', people.size);
  // 別のアプリのテスターの番号は新しいグループへそのまま入れられない（409）ので、同じ人をこのグループのテスターとして登録する
  if (people.size === 1) {
    const { email, firstName, lastName } = [...people.values()][0].attributes;
    console.log('前のアプリのテスターのメール:', email ? '読めた' : '読めない');
    if (email) await api('POST', '/v1/betaTesters', { data: { type: 'betaTesters', attributes: { email, firstName, lastName }, relationships: { betaGroups: { data: [{ type: 'betaGroups', id: g.id }] } } } });
  }
}
const people = (await get(`/v1/betaGroups/${g.id}/betaTesters?limit=50`)).data;
console.log('グループの人数:', people.length, '状態:', people.map((p) => p.attributes.state).join());
console.log('暗号の回答（false = 申告の要る暗号なし）:', b.attributes.usesNonExemptEncryption);
const d = (await get(`/v1/builds/${b.id}/buildBetaDetail`)).data;
console.log('内部テストの状態:', d.attributes.internalBuildState, '/ 外部:', d.attributes.externalBuildState);
if (!people.length) process.exit(1);
