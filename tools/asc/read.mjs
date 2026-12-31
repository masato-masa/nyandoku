// 読むだけ。今の登録と版の一覧、掲載情報、画像、ビルドの状態を出す。審査の連絡先は「ある・ない」だけ出す。
import { get, APP } from './api.mjs';
const log = (t, v) => console.log(`\n### ${t}\n${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
const app = (await get(`/v1/apps/${APP}`)).data;
log('アプリ', { name: app.attributes.name, bundleId: app.attributes.bundleId, locale: app.attributes.primaryLocale });
if (app.attributes.bundleId !== 'com.masatomasa.nyandoku') throw new Error('アプリが違う');
for (const i of (await get(`/v1/apps/${APP}/appInfos`)).data) {
  const loc = (await get(`/v1/appInfos/${i.id}/appInfoLocalizations`)).data;
  log(`アプリ情報 ${i.id} ${i.attributes.state}`, loc.map((l) => ({ id: l.id, ...l.attributes })));
}
const vs = (await get(`/v1/apps/${APP}/appStoreVersions?limit=20`)).data;
log('版', vs.map((v) => ({ id: v.id, ...v.attributes })));
for (const v of vs) {
  const n = v.attributes.versionString;
  if (!['PREPARE_FOR_SUBMISSION', 'READY_FOR_DISTRIBUTION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'READY_FOR_REVIEW'].includes(v.attributes.appVersionState)) continue;
  const b = (await get(`/v1/appStoreVersions/${v.id}/build`)).data;
  log(`${n} のビルド`, b ? { version: b.attributes.version, state: b.attributes.processingState } : 'なし');
  const rd = (await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
  log(`${n} の審査情報`, rd ? { id: rd.id, contact: ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].map((k) => (rd.attributes[k] ? 'ある' : 'ない')).join('/'), demoAccountRequired: rd.attributes.demoAccountRequired, notes: rd.attributes.notes } : 'なし');
  for (const l of (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data) {
    log(`${n} の文 ${l.id}`, l.attributes);
    const p = await get(`/v1/appStoreVersionLocalizations/${l.id}/placements?sort=placementGroupPosition&limit=200&include=image`);
    const im = Object.fromEntries((p.included ?? []).map((x) => [x.id, x.attributes]));
    log(`${n} の画像`, p.data.map((x) => { const a = im[x.relationships?.image?.data?.id] ?? {}; return `${x.attributes.placementGroup} ${x.attributes.placementType} ${x.attributes.state} ${a.fileName} ${a.imageAsset?.width}x${a.imageAsset?.height} ${a.fileSize}`; }).join('\n') || 'なし');
  }
}
const bs = await get(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=2.0&sort=-uploadedDate&limit=4`);
log('2.0 のビルド', bs.data.map((b) => ({ id: b.id, version: b.attributes.version, state: b.attributes.processingState, audience: b.attributes.buildAudienceType, expired: b.attributes.expired, enc: b.attributes.usesNonExemptEncryption })));
const lib = (await get(`/v1/apps/${APP}/assetLibrary`)).data;
const ref = (await get('/v1/appAssetLibraryRefData?filter[placementTypes]=APP_SCREENSHOT')).data[0].attributes;
const spec = Object.fromEntries(ref.imageSpecs.map((s) => [s.specId, s.shortName]));
log('画像の置き場所', { library: lib.id, groups: ref.placementTypes.filter((t) => t.placementTypeId === 'APP_SCREENSHOT').flatMap((t) => t.specMappings).filter((m) => /IPHONE/.test(m.placementGroupId)).map((m) => `${m.placementGroupId}: ${m.specs.map((s) => spec[s]).join(' ')}`) });
console.log('\n読み終わり');
