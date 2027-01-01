// 作者の「3本下げちゃって」（2027-01-01）のあとだけ流す。下の3本の販売を、全部の国と地域で止める。今後増える国も自動で売らない。
// アプリの削除・価格・版・文言・ほかのアプリには触れない。1本ずつ、止めて読み直してから次へ。おかしければそこで終わる。
import { api, get } from './api.mjs';
import { availability, show } from './sale-read.mjs';
const TARGETS = { 6844064477: 'com.masatomasa.nekonakamaatsume', 6844064517: 'com.masatomasa.nekomurezukuri', 6844064913: 'com.masatomasa.nagarepipe' };
const stop = (m) => { console.log(`\n止まった: ${m}`); process.exit(1); };
const apps = [];
for (const [id, bundle] of Object.entries(TARGETS)) {
  const a = (await get(`/v1/apps/${id}`)).data;
  if (a.attributes.bundleId !== bundle) stop(`アプリが違う: ${id} ${a.attributes.name}`);
  apps.push(a);
}
for (const a of apps) {
  const v = await availability(a.id);
  console.log(`\n${a.attributes.name}: 前は 販売中 ${v.list.filter((x) => x.available).length} / ${v.list.length}、今後増える国 ${v.future}`);
  if (!v.future && v.list.every((x) => !x.available)) { console.log('もう止まっている'); continue; }
  if (v.list.length < 170) stop('国の一覧が足りない');
  const key = (x) => '${' + x.t + '}';
  try {
    await api('POST', '/v2/appAvailabilities', {
      data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: false }, relationships: {
        app: { data: { type: 'apps', id: a.id } },
        territoryAvailabilities: { data: v.list.map((x) => ({ type: 'territoryAvailabilities', id: key(x) })) },
      } },
      included: v.list.map((x) => ({ type: 'territoryAvailabilities', id: key(x), attributes: { available: false }, relationships: { territory: { data: { type: 'territories', id: x.t } } } })),
    });
  } catch (e) { stop(`Apple が受け付けない（${a.attributes.name}）→ ${e.message.slice(0, 900)}`); }
  let n; for (let i = 0; i < 4; i++) { n = await availability(a.id); if (!n.future && n.list.every((x) => !x.available)) break; await new Promise((k) => setTimeout(k, 4000)); }
  const left = n.list.filter((x) => x.available);
  console.log(`今は 販売中 ${left.length} / ${n.list.length}、今後増える国 ${n.future}`);
  if (left.length || n.future) stop('止めきれていない');
}
console.log('\n=== 全アプリの読み直し');
for (const a of (await get('/v1/apps?limit=200')).data) await show(a);
