// 読むだけ（Codemagic の中で使う）。ニャンクの登録の今の値と、まだ空いている欄を出す。審査の連絡先は「ある・ない」だけ出す。
import { readFileSync } from 'node:fs';
import { get } from './asc-api.mjs';
const t = JSON.parse(readFileSync(new URL('../target.json', import.meta.url), 'utf8'));
const log = (k, v) => console.log(`\n### ${k}\n${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
const soft = async (k, f) => { try { log(k, await f()); } catch (e) { log(k, `読めない: ${e.status ?? ''} ${e.message.slice(0, 300)}`); } };
const apps = (await get('/v1/apps?limit=200')).data, app = apps.find((a) => a.attributes.bundleId === t.bundleId), old = apps.find((a) => a.attributes.bundleId === 'com.masatomasa.nyandoku');
log('アプリ', { id: app.id, ...app.attributes });
log('前のアプリの第三者コンテンツの回答', String(old.attributes.contentRightsDeclaration));
for (const i of (await get(`/v1/apps/${app.id}/appInfos`)).data) {
  log(`アプリ情報 ${i.id}`, i.attributes);
  log('言語', (await get(`/v1/appInfos/${i.id}/appInfoLocalizations`)).data.map((l) => ({ id: l.id, ...l.attributes })));
  for (const c of ['primaryCategory', 'primarySubcategoryOne', 'primarySubcategoryTwo', 'secondaryCategory']) await soft(c, async () => (await get(`/v1/appInfos/${i.id}/${c}`)).data?.id ?? 'なし');
  await soft('年齢の回答', async () => (await get(`/v1/appInfos/${i.id}/ageRatingDeclaration`)).data.attributes);
}
const oi = (await get(`/v1/apps/${old.id}/appInfos`)).data[0];
await soft('前のアプリの年齢の回答', async () => (await get(`/v1/appInfos/${oi.id}/ageRatingDeclaration`)).data.attributes);
for (const v of (await get(`/v1/apps/${app.id}/appStoreVersions?limit=20`)).data) {
  log(`版 ${v.id}`, v.attributes);
  for (const l of (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data) {
    log(`文 ${l.id}`, l.attributes);
    await soft('画像', async () => { const p = await get(`/v1/appStoreVersionLocalizations/${l.id}/placements?sort=placementGroupPosition&limit=200&include=image`); const im = Object.fromEntries((p.included ?? []).map((x) => [x.id, x.attributes])); return p.data.map((x) => `${x.attributes.placementGroup} ${x.attributes.state} ${im[x.relationships?.image?.data?.id]?.referenceName}`).join('\n') || 'なし'; });
  }
  await soft('審査情報', async () => { const r = (await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data; return r ? { contact: ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].map((k) => (r.attributes[k] ? 'ある' : 'ない')).join('/'), demo: r.attributes.demoAccountRequired, notes: r.attributes.notes } : 'なし'; });
  await soft('選んだビルド', async () => (await get(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes.version ?? 'なし');
}
const ov = (await get(`/v1/apps/${old.id}/appStoreVersions?limit=3`)).data;
log('前のアプリの著作権', ov.map((v) => `${v.attributes.versionString} ${v.attributes.appVersionState} ${v.attributes.copyright}`).join('\n'));
await soft('ビルド', async () => (await get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5`)).data.map((b) => `${b.attributes.version} ${b.attributes.processingState} ${b.attributes.buildAudienceType} 暗号 ${b.attributes.usesNonExemptEncryption}`).join('\n'));
for (const [k, a] of [['ニャンク', app], ['前のアプリ', old]]) {
  await soft(`${k}の価格`, async () => { const s = (await get(`/v1/apps/${a.id}/appPriceSchedule?include=baseTerritory,manualPrices`)); const m = (await get(`/v1/appPriceSchedules/${s.data.id}/manualPrices?include=appPricePoint&limit=20`)); return { base: s.data.relationships.baseTerritory?.data?.id, prices: (m.included ?? []).map((x) => x.attributes.customerPrice) }; });
  await soft(`${k}の配信先`, async () => { const av = (await get(`/v1/apps/${a.id}/appAvailabilityV2`)).data; const tt = (await get(`/v2/appAvailabilities/${av.id}/territoryAvailabilities?limit=200&include=territory`)).data; const id = (x) => x.relationships?.territory?.data?.id; return { new: av.attributes.availableInNewTerritories, on: tt.filter((x) => x.attributes.available).length, off: tt.filter((x) => !x.attributes.available).map(id).join(' '), trader: tt.filter((x) => (x.attributes.contentStatuses ?? []).some((c) => /TRADER/.test(c))).length }; });
}
await soft('提出', async () => (await get(`/v1/apps/${app.id}/reviewSubmissions?limit=10`)).data.map((r) => `${r.attributes.state} ${r.attributes.submittedDate}`).join('\n') || 'なし');
console.log('\n読み終わり');
