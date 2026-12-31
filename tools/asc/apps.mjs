// 読むだけ。同じ開発者のアプリが今どうなっているか（審査メモに書く「単体でも出ているアプリ」を確かめるため）。
import { get } from './api.mjs';
const say = (e) => `読めない: ${e.status ?? ''} ${e.message.slice(0, 160)}`;
for (const a of (await get('/v1/apps?limit=200')).data) {
  console.log(`\n${a.id} | ${a.attributes.name} | ${a.attributes.bundleId}`);
  for (const v of (await get(`/v1/apps/${a.id}/appStoreVersions?limit=10`)).data) console.log('  版', v.attributes.versionString, v.attributes.appVersionState, v.attributes.createdDate);
  for (const r of (await get(`/v1/apps/${a.id}/reviewSubmissions?limit=10`)).data) console.log('  提出', r.attributes.state, r.attributes.submittedDate);
  try {
    const av = (await get(`/v1/apps/${a.id}/appAvailabilityV2`)).data;
    const t = (await get(`/v2/appAvailabilities/${av.id}/territoryAvailabilities?limit=200&include=territory`)).data;
    console.log('  配信中の国', t.filter((x) => x.attributes.available).length, '/ 日本:', t.find((x) => x.relationships?.territory?.data?.id === 'JPN')?.attributes.available);
  } catch (e) { console.log('  配信先', say(e)); }
}
