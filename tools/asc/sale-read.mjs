// 読むだけ。開発者の全アプリの版の状態と、国・地域ごとの販売のオンオフを出す（止める前の控え・止めたあとの確かめに使う）。
import { get } from './api.mjs';
export async function availability(appId) {
  const a = (await get(`/v1/apps/${appId}/appAvailabilityV2`)).data;
  const list = [];
  for (let p = `/v2/appAvailabilities/${a.id}/territoryAvailabilities?limit=200&include=territory`; p;) {
    const r = await get(p); list.push(...r.data);
    p = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : '';
  }
  return { id: a.id, future: a.attributes.availableInNewTerritories, list: list.map((x) => ({ id: x.id, t: x.relationships.territory.data.id, ...x.attributes })) };
}
export async function show(app) {
  console.log(`\n${app.id} | ${app.attributes.name} | ${app.attributes.bundleId}`);
  for (const v of (await get(`/v1/apps/${app.id}/appStoreVersions?limit=10`)).data) console.log('  版', v.attributes.versionString, v.attributes.appVersionState);
  try {
    const v = await availability(app.id);
    const on = v.list.filter((x) => x.available), off = v.list.filter((x) => !x.available);
    console.log(`  販売中 ${on.length} / 止まっている ${off.length} / 今後増える国 ${v.future} / 予約注文 ${v.list.filter((x) => x.preOrderEnabled).length}`);
    console.log('  販売中の国:', on.map((x) => x.t).sort().join(' ') || 'なし');
    console.log('  止まっている国:', off.map((x) => x.t).sort().join(' ') || 'なし');
    const c = {}; for (const x of v.list) for (const s of x.contentStatuses ?? []) c[s] = (c[s] ?? 0) + 1;
    console.log('  Apple の表示:', JSON.stringify(c));
  } catch (e) { console.log('  販売先が読めない:', e.status ?? '', e.message.slice(0, 200)); }
}
if (process.argv[1].endsWith('sale-read.mjs')) for (const a of (await get('/v1/apps?limit=200')).data) await show(a);
