// 1.0 の下書きに、掲載文・画像・審査メモ・ビルド・価格・配信先を入れる（Codemagic の中で使う）。審査への提出と、年齢・プライバシー・第三者コンテンツの申告には触れない（asc-api.mjs で止める）。
// 何度流しても同じ結果になる。人が先に入れたらしい値は上書きせず「違う」と出す（OVERWRITE=1 のときだけ、store/old.json にある前の自分の文を替える）。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { api, get } from './asc-api.mjs';
const at = (p) => new URL(`../${p}`, import.meta.url), json = (p) => JSON.parse(readFileSync(at(p), 'utf8'));
const t = json('target.json'), T = json('store/listing.json'), OLD = existsSync(at('store/old.json')) ? json('store/old.json') : {};
const join = (v) => (Array.isArray(v) ? v.join('\n') : v), norm = (s) => (s ?? '').replace(/\r\n/g, '\n').trim();
const bad = [], log = (...a) => console.log(...a), wait = (s) => new Promise((k) => setTimeout(k, s * 1000));
const maybe = (p) => get(p).catch((e) => { if (e.status === 404) return { data: null }; throw e; });
const apps = (await get('/v1/apps?limit=200')).data;
const app = apps.find((a) => a.attributes.bundleId === t.bundleId), prev = apps.find((a) => a.attributes.bundleId === 'com.masatomasa.nyandoku');
const APP = app.id;
const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data.find((x) => x.attributes.versionString === t.version);
if (v?.attributes.appVersionState !== 'PREPARE_FOR_SUBMISSION') throw new Error(`${t.version} が下書きではない: ${v?.attributes.appVersionState}`);
const info = (await get(`/v1/apps/${APP}/appInfos`)).data.find((x) => x.attributes.state === 'PREPARE_FOR_SUBMISSION');
const ja = async (p) => (await get(p)).data.find((l) => l.attributes.locale === 'ja');
const locOf = () => ja(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`), infoLocOf = () => ja(`/v1/appInfos/${info.id}/appInfoLocalizations`);

/** 違いのある欄だけ書く。人が入れたらしい値は残す */
async function fill(type, id, now, want, label) {
  const set = {};
  for (const [k, w] of Object.entries(want)) {
    const n = now[k];
    if (typeof w === 'string' ? norm(n) === norm(w) : n === w) continue;
    if (n === null || n === undefined || n === '' || (typeof n === 'string' && (OLD[k] ?? []).some((x) => norm(join(x)) === norm(n)))) set[k] = w;
    else { bad.push(`${label}.${k} に別の値が入っている`); log(`  ${label}.${k}: 別の値が先にある。上書きしない →`, JSON.stringify(n)); }
  }
  if (!Object.keys(set).length) { log(`  ${label}: もう同じ`); return; }
  for (const k of Object.keys(set)) try { await api('PATCH', `/v1/${type}/${id}`, { data: { type, id, attributes: { [k]: set[k] } } }); log(`  ${label}.${k}: 書いた`); } catch (e) { bad.push(`${label}.${k} が入らない`); log(`  ${label}.${k}: 入らない`, e.message); }
}

// 版・文・審査メモ
const prevV = (await get(`/v1/apps/${prev.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
const copyright = `2027 ${prevV.attributes.copyright.replace(/^[©\s]*\d{4}\s*/, '')}`; // 名前は、本人が前のアプリに入れたもの
if (v.attributes.releaseType !== 'MANUAL') { await api('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, attributes: { releaseType: 'MANUAL' } } }); log('  公開の方法: 手動にした（前は', v.attributes.releaseType, '）'); }
await fill('appStoreVersions', v.id, v.attributes, { copyright }, '版');
const loc = await locOf(), W = { description: join(T.description), keywords: T.keywords, promotionalText: T.promotionalText, supportUrl: T.siteUrl, marketingUrl: T.siteUrl };
await fill('appStoreVersionLocalizations', loc.id, loc.attributes, W, '文');
const il = await infoLocOf(), WI = { name: T.name, subtitle: T.subtitle, privacyPolicyUrl: T.privacyUrl };
await fill('appInfoLocalizations', il.id, il.attributes, WI, 'アプリ情報');
for (const [k, id] of Object.entries(T.category)) {
  const now = (await maybe(`/v1/appInfos/${info.id}/${k}`)).data?.id;
  if (now === id) continue;
  if (now) { bad.push(`カテゴリ ${k} に ${now} が先にある`); continue; }
  await api('PATCH', `/v1/appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: { [k]: { data: { type: 'appCategories', id } } } } });
  log(`  カテゴリ ${k}: ${id}`);
}
const CONTACT = ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'];
const prevRd = (await get(`/v1/appStoreVersions/${prevV.id}/appStoreReviewDetail`)).data.attributes, contact = Object.fromEntries(CONTACT.map((k) => [k, prevRd[k]])); // 本人が前のアプリに入れた連絡先。値は出さない
const notes = join(T.notes);
let rd = (await maybe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
if (!rd) { rd = (await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: { ...contact, notes, demoAccountRequired: false }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } })).data; log('  審査情報: 作った'); }
else {
  const set = {}; for (const k of CONTACT) if (!rd.attributes[k]) set[k] = contact[k];
  if (rd.attributes.demoAccountRequired !== false) set.demoAccountRequired = false;
  if (Object.keys(set).length) { await api('PATCH', `/v1/appStoreReviewDetails/${rd.id}`, { data: { type: 'appStoreReviewDetails', id: rd.id, attributes: set } }); log('  審査情報: 空いていた所を入れた', Object.keys(set).join(' ')); }
  await fill('appStoreReviewDetails', rd.id, rd.attributes, { notes }, '審査メモ');
}

// ビルド（一番新しい、審査に出せるもの）
const b = (await get(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${t.version}&sort=-uploadedDate&limit=5`)).data.find((x) => x.attributes.processingState === 'VALID' && x.attributes.buildAudienceType === 'APP_STORE_ELIGIBLE' && !x.attributes.expired);
const cur = (await maybe(`/v1/appStoreVersions/${v.id}/build`)).data;
if (!b) bad.push('審査に出せるビルドが無い');
else if (cur?.id !== b.id) { await api('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, relationships: { build: { data: { type: 'builds', id: b.id } } } } }); log('  ビルド:', b.attributes.version, 'を選んだ（前は', cur?.attributes.version ?? 'なし', '）'); }

// 価格（無料）と配信先（前のアプリと同じ国）。まだ決まっていないときだけ入れる
const price = await maybe(`/v1/apps/${APP}/appPriceSchedule`).catch(() => ({ data: null }));
const hasPrice = price.data && (await get(`/v1/appPriceSchedules/${price.data.id}/manualPrices?limit=5`).catch(() => ({ data: [] }))).data.length;
if (!hasPrice) {
  const free = (await get(`/v1/apps/${APP}/appPricePoints?filter[territory]=USA&limit=200`)).data.find((x) => Number(x.attributes.customerPrice) === 0);
  await api('POST', '/v1/appPriceSchedules', { data: { type: 'appPriceSchedules', relationships: { app: { data: { type: 'apps', id: APP } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'appPrices', id: '${p}' }] } } }, included: [{ type: 'appPrices', id: '${p}', attributes: { startDate: null }, relationships: { appPricePoint: { data: { type: 'appPricePoints', id: free.id } } } }] });
  log('  価格: 無料にした');
}
const places = async (id) => { const av = (await maybe(`/v1/apps/${id}/appAvailabilityV2`)).data; if (!av) return null; const tt = (await get(`/v2/appAvailabilities/${av.id}/territoryAvailabilities?limit=200&include=territory`)).data; return { new: av.attributes.availableInNewTerritories, on: tt.filter((x) => x.attributes.available).map((x) => x.relationships.territory.data.id).sort(), all: tt.map((x) => x.relationships.territory.data.id).sort() }; };
const model = await places(prev.id);
let here = await places(APP);
if (!here) {
  await api('POST', '/v2/appAvailabilities', { data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: model.new }, relationships: { app: { data: { type: 'apps', id: APP } }, territoryAvailabilities: { data: model.all.map((c) => ({ type: 'territoryAvailabilities', id: `\${${c}}` })) } } }, included: model.all.map((c) => ({ type: 'territoryAvailabilities', id: `\${${c}}`, attributes: { available: model.on.includes(c) }, relationships: { territory: { data: { type: 'territories', id: c } } } })) });
  log('  配信先: 前のアプリと同じにした'); here = await places(APP);
}

// 画像
const shots = async () => { const p = await get(`/v1/appStoreVersionLocalizations/${loc.id}/placements?filter[placementType]=APP_SCREENSHOT&sort=placementGroupPosition&limit=200&include=image`); const im = Object.fromEntries((p.included ?? []).map((x) => [x.id, x])); return p.data.map((x) => ({ id: x.id, group: x.attributes.placementGroup, state: x.attributes.state, image: im[x.relationships?.image?.data?.id] })); };
const ref = (await get('/v1/appAssetLibraryRefData?filter[placementTypes]=APP_SCREENSHOT')).data[0].attributes;
const lib = (await get(`/v1/apps/${APP}/assetLibrary`)).data.id;
const mine = (await get(`/v1/appAssetLibraries/${lib}/images?filter[category]=APP_SCREENSHOTS_AND_PREVIEWS&limit=200`)).data;
const okState = ['PREPARE_FOR_SUBMISSION', 'COMPLETE', 'APPROVED', 'ACCEPTED', 'READY_FOR_REVIEW'], TAG = 'nyank-1.0';
const plan = [];
for (const [dir, w, h] of [['medium', 1206, 2622], ['large', 1320, 2868]]) {
  const spec = ref.imageSpecs.find((s) => s.dimensions.minWidth === w && s.dimensions.minHeight === h);
  const group = ref.placementTypes.find((x) => x.placementTypeId === 'APP_SCREENSHOT').specMappings.find((m) => /^IPHONE/.test(m.placementGroupId) && m.specs.includes(spec.specId)).placementGroupId;
  const files = readdirSync(at(`store/${dir}/`)).filter((f) => f.endsWith('.png')).sort();
  if (files.length !== Object.keys(T.captions).length) throw new Error(`${dir} の画像が ${files.length} 枚`);
  const ids = [];
  for (const f of files) {
    const buf = readFileSync(at(`store/${dir}/${f}`)), name = `${TAG}-${dir}-${f.replace('.png', '')}-${buf.length}`;
    let im = mine.find((x) => x.attributes.referenceName === name && okState.includes(x.attributes.state));
    if (!im) {
      im = (await api('POST', '/v1/appAssetLibraryImages', { data: { type: 'appAssetLibraryImages', attributes: { fileName: `${name}.png`, fileSize: buf.length, category: 'APP_SCREENSHOTS_AND_PREVIEWS', referenceName: name }, relationships: { assetLibrary: { data: { type: 'appAssetLibraries', id: lib } } } } })).data;
      for (const o of im.attributes.uploadOperations) {
        let done = false;
        for (let i = 0; i < 4 && !done; i++) { const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries((o.requestHeaders ?? []).map((x) => [x.name, x.value])), body: buf.subarray(o.offset, o.offset + o.length) }).catch(() => null); done = !!r?.ok; if (!done) await wait(2); }
        if (!done) throw new Error(`${name} を送れない`);
      }
      await api('PATCH', `/v1/appAssetLibraryImages/${im.id}`, { data: { type: 'appAssetLibraryImages', id: im.id, attributes: { uploaded: true } } });
    }
    ids.push(im.id);
  }
  plan.push({ dir, group, spec: spec.specId, ids, files });
}
for (const p of plan) for (const [i, id] of p.ids.entries()) {
  let a; for (let n = 0; n < 40; n++) { a = (await get(`/v1/appAssetLibraryImages/${id}`)).data.attributes; if (a.state !== 'UPLOAD_COMPLETE' && a.state !== 'AWAITING_UPLOAD') break; await wait(3); }
  if (!okState.includes(a.state) || a.specId !== p.spec) throw new Error(`${p.dir} ${p.files[i]} の処理: ${a.state} ${JSON.stringify(a.stateDetails)}`);
}
const ours = new Set(plan.flatMap((p) => p.ids));
for (const s of await shots()) {
  if (ours.has(s.image?.id)) continue;
  if (s.image?.attributes.referenceName?.startsWith(TAG)) { await api('DELETE', `/v1/appAssetLibraryPlacements/${s.id}`); log(`  画像: 前に自分で入れた ${s.image.attributes.referenceName} を外した`); }
  else bad.push(`知らない画像が先にある: ${s.image?.attributes.fileName}`);
}
for (const p of plan) {
  const now = (await shots()).filter((s) => s.group === p.group);
  if (now.some((s) => !ours.has(s.image?.id))) continue;
  const on = Object.fromEntries(now.map((s) => [s.image.id, s.id]));
  for (const id of p.ids) on[id] ??= (await api('POST', '/v1/appAssetLibraryPlacements', { data: { type: 'appAssetLibraryPlacements', attributes: { placementType: 'APP_SCREENSHOT', placementGroup: p.group }, relationships: { image: { data: { type: 'appAssetLibraryImages', id } }, appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data.id;
  await api('POST', '/v1/appAssetLibraryPlacementOrderingRequests', { data: { type: 'appAssetLibraryPlacementOrderingRequests', attributes: { placementGroup: p.group }, relationships: { orderedPlacements: { data: p.ids.map((id) => ({ type: 'appAssetLibraryPlacements', id: on[id] })) }, appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } });
}

// 読み直して確かめる
await wait(5);
log('\n### 読み直し');
const same = (label, a, w) => { const ok = typeof w === 'string' ? norm(a) === norm(w) : a === w; log(`${ok ? '同じ' : '違う'}  ${label}`); if (!ok) { bad.push(`${label} が違う`); log('   今の値:', JSON.stringify(a)); } };
const V = (await get(`/v1/appStoreVersions/${v.id}`)).data.attributes, L = (await locOf()).attributes, I = (await infoLocOf()).attributes, R = (await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data.attributes;
same('版は下書きのまま', V.appVersionState, 'PREPARE_FOR_SUBMISSION'); same('公開は手動', V.releaseType, 'MANUAL'); log('著作権:', V.copyright);
for (const [k, w] of Object.entries(W)) same(k, L[k], w);
for (const [k, w] of Object.entries(WI)) same(k, I[k], w);
for (const [k, w] of Object.entries(T.category)) same(`カテゴリ ${k}`, (await maybe(`/v1/appInfos/${info.id}/${k}`)).data?.id, w);
same('審査メモ', R.notes, notes); same('サインイン不要', R.demoAccountRequired, false); same('連絡先が全部ある', CONTACT.every((k) => R[k]), true);
same('ビルド', (await maybe(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes.version, b?.attributes.version); log('  ビルドの番号:', b?.attributes.version);
here = await places(APP); same('配信先は前のアプリと同じ', JSON.stringify(here?.on), JSON.stringify(model.on)); log('  配信する国と地域:', here?.on.length, ' 外した所:', here?.all.filter((c) => !here.on.includes(c)).join(' '));
const S = await shots();
for (const p of plan) same(`画像 ${p.dir} ${p.ids.length} 枚の順番（${p.group}）`, JSON.stringify(S.filter((s) => s.group === p.group).map((s) => s.image?.id)), JSON.stringify(p.ids));
log(bad.length ? `\n残ったこと:\n- ${bad.join('\n- ')}` : '\n全部入った。提出はしていない');
