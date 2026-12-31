// 2.0 の下書きに、OK の出た文言・画像・ビルドを入れる。審査への提出・申告・価格・配信には触れない（api.mjs で止める）。
// 何度流しても同じ結果になる。1.1 の写しでも OK の文でもない値が先に入っていたら、上書きせずに「違う」と出す。
// text.json の old = この下書きに前に自分で入れた文（作者の OK で新しい文に替えるときだけ、上書きしてよい値として使う）。
// 使い方: node tools/asc/write.mjs <中身のフォルダ（text.json と medium/ large/ の PNG）>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { api, get, APP } from './api.mjs';
const DIR = process.argv[2], T = JSON.parse(readFileSync(join(DIR, 'text.json'), 'utf8'));
const VERSION = '2.0', BUILD = '17', OLD_BUILD = '16';
const log = (...a) => console.log(...a), bad = [];
const wait = (s) => new Promise((k) => setTimeout(k, s * 1000));
const norm = (s) => (s ?? '').replace(/\r\n/g, '\n').trim();
const hash = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 12);

const app = (await get(`/v1/apps/${APP}`)).data;
if (app.attributes.bundleId !== 'com.masatomasa.nyandoku') throw new Error('アプリが違う');
const maybe = (p) => get(p).catch((e) => { if (e.status === 404) return { data: null }; throw e; });
const versions = async () => (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
const locOf = async (v) => (await get(`/v1/appStoreVersions/${v}/appStoreVersionLocalizations`)).data.find((l) => l.attributes.locale === 'ja');
const infoOf = async (state) => { const i = (await get(`/v1/apps/${APP}/appInfos`)).data.find((x) => (state === 'live' ? x.attributes.state === 'READY_FOR_DISTRIBUTION' : x.attributes.state === 'PREPARE_FOR_SUBMISSION')); return i && (await get(`/v1/appInfos/${i.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'ja'); };
const shots = async (loc) => { const p = await get(`/v1/appStoreVersionLocalizations/${loc}/placements?filter[placementType]=APP_SCREENSHOT&sort=placementGroupPosition&limit=200&include=image`); const im = Object.fromEntries((p.included ?? []).map((x) => [x.id, x])); return p.data.map((x) => ({ id: x.id, group: x.attributes.placementGroup, state: x.attributes.state, image: im[x.relationships?.image?.data?.id] })); };

// 公開中の 1.1 を控える（終わりに変わっていないか見る）
let vs = await versions();
const live = vs.find((v) => v.attributes.versionString === '1.1');
const liveLoc = await locOf(live.id), liveInfo = await infoOf('live'), liveShots = await shots(liveLoc.id);
const liveMark = async () => hash([(await get(`/v1/appStoreVersions/${live.id}`)).data.attributes, (await locOf(live.id)).attributes, (await infoOf('live')).attributes, (await shots(liveLoc.id)).map((s) => [s.id, s.group])]);
const before = await liveMark();

// 版
let v = vs.find((x) => x.attributes.versionString === VERSION);
if (v) log('2.0 はもうある:', v.attributes.appVersionState, v.attributes.releaseType);
else {
  const other = vs.find((x) => !['READY_FOR_DISTRIBUTION', 'REPLACED_WITH_NEW_VERSION'].includes(x.attributes.appVersionState));
  if (other) throw new Error(`作りかけの版がある: ${other.attributes.versionString} ${other.attributes.appVersionState}`);
  v = (await api('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'MANUAL' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  log('2.0 を作った');
}
if (v.attributes.appVersionState !== 'PREPARE_FOR_SUBMISSION') throw new Error(`2.0 が下書きではない: ${v.attributes.appVersionState}`);
if (v.attributes.releaseType !== 'MANUAL') { await api('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, attributes: { releaseType: 'MANUAL' } } }); log('公開の方法: 手動にした（前は', v.attributes.releaseType, '）'); }

/** 違いのある欄だけ書く。人が入れたらしい値は残す */
async function fill(type, id, now, old, want, label) {
  const set = {};
  for (const [k, w] of Object.entries(want)) {
    const n = now[k];
    if (typeof w === 'string' ? norm(n) === norm(w) : n === w) { log(`  ${label}.${k}: もう同じ`); continue; }
    if (n === null || n === undefined || n === '' || n === old?.[k] || (typeof n === 'string' && [old?.[k], T.old?.[k]].some((x) => norm(n) === norm(x)))) set[k] = w;
    else { bad.push(`${label}.${k} に別の値が入っている`); log(`  ${label}.${k}: 別の値が先にある。上書きしない →`, JSON.stringify(n)); }
  }
  if (!Object.keys(set).length) return;
  const send = (a) => api('PATCH', `/v1/${type}/${id}`, { data: { type, id, attributes: a } });
  try { await send(set); log(`  ${label}: 書いた`, Object.keys(set).join(' ')); }
  catch (e) { log(`  ${label}: まとめて書けない`, e.message); for (const k of Object.keys(set)) try { await send({ [k]: set[k] }); log(`  ${label}.${k}: 書いた`); } catch (x) { bad.push(`${label}.${k} が入らない`); log(`  ${label}.${k}: 入らない`, x.message); } }
}
let loc; for (let i = 0; i < 10 && !(loc = await locOf(v.id)); i++) await wait(3);
if (!loc) throw new Error('2.0 の日本語の欄がない');
await fill('appStoreVersionLocalizations', loc.id, loc.attributes, liveLoc.attributes, { description: T.description, keywords: T.keywords, promotionalText: T.promotionalText, whatsNew: T.whatsNew, supportUrl: T.siteUrl, marketingUrl: T.siteUrl }, '版');
let info; for (let i = 0; i < 10 && !(info = await infoOf('draft')); i++) await wait(3);
if (!info) bad.push('下書きのアプリ情報がない（名前・サブタイトル・プライバシーの URL が入らない）');
else await fill('appInfoLocalizations', info.id, info.attributes, liveInfo.attributes, { name: T.name, subtitle: T.subtitle, privacyPolicyUrl: T.privacyUrl }, 'アプリ情報');

// 審査メモ
const liveRd = (await maybe(`/v1/appStoreVersions/${live.id}/appStoreReviewDetail`)).data;
let rd = (await maybe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
if (!rd) { rd = (await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: { notes: T.notes, demoAccountRequired: false }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } })).data; log('  審査メモ: 作った'); }
else await fill('appStoreReviewDetails', rd.id, rd.attributes, liveRd?.attributes, { notes: T.notes, demoAccountRequired: false }, '審査メモ');

// ビルド
const b = (await get(`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${VERSION}&filter[version]=${BUILD}`)).data[0];
const cur = (await maybe(`/v1/appStoreVersions/${v.id}/build`)).data;
if (b?.attributes.processingState !== 'VALID' || b.attributes.buildAudienceType !== 'APP_STORE_ELIGIBLE') bad.push(`ビルド ${BUILD} が使えない`);
else if (cur?.id === b.id) log('  ビルド: もう', BUILD);
else if (cur && cur.attributes.version !== OLD_BUILD) { bad.push(`ビルド ${cur.attributes.version} が先に選ばれている`); }
else { await api('PATCH', `/v1/appStoreVersions/${v.id}`, { data: { type: 'appStoreVersions', id: v.id, relationships: { build: { data: { type: 'builds', id: b.id } } } } }); log('  ビルド:', BUILD, 'を選んだ（前は', cur?.attributes.version ?? 'なし', '）'); }

// 画像
const ref = (await get('/v1/appAssetLibraryRefData?filter[placementTypes]=APP_SCREENSHOT')).data[0].attributes;
const lib = (await get(`/v1/apps/${APP}/assetLibrary`)).data.id;
const liveIds = new Set(liveShots.map((s) => s.image?.id)), liveKey = new Set(liveShots.map((s) => `${s.image?.attributes.fileName}/${s.image?.attributes.fileSize}`));
const mine = (await get(`/v1/appAssetLibraries/${lib}/images?filter[category]=APP_SCREENSHOTS_AND_PREVIEWS&limit=200`)).data;
const okState = ['PREPARE_FOR_SUBMISSION', 'COMPLETE', 'APPROVED', 'ACCEPTED', 'READY_FOR_REVIEW'];
const plan = [];
for (const [dir, w, h] of [['medium', 1206, 2622], ['large', 1320, 2868]]) {
  const spec = ref.imageSpecs.find((s) => s.dimensions.minWidth === w && s.dimensions.minHeight === h);
  const group = ref.placementTypes.find((t) => t.placementTypeId === 'APP_SCREENSHOT').specMappings.find((m) => /^IPHONE/.test(m.placementGroupId) && m.specs.includes(spec.specId)).placementGroupId;
  const files = readdirSync(join(DIR, dir)).filter((f) => f.endsWith('.png')).sort();
  if (files.length !== 8) throw new Error(`${dir} の画像が ${files.length} 枚`);
  const ids = [];
  for (const f of files) {
    const buf = readFileSync(join(DIR, dir, f)), n1 = `${dir}-${f.replace('.png', '')}`, ref2 = `npb-2.0b-${n1}`; // 中身が同じ画像は、前に送ったものを使う
    let im = mine.find((x) => [ref2, `npb-2.0-${n1}`].includes(x.attributes.referenceName) && x.attributes.fileSize === buf.length && okState.includes(x.attributes.state));
    if (!im) {
      im = (await api('POST', '/v1/appAssetLibraryImages', { data: { type: 'appAssetLibraryImages', attributes: { fileName: `${ref2}.png`, fileSize: buf.length, category: 'APP_SCREENSHOTS_AND_PREVIEWS', referenceName: ref2 }, relationships: { assetLibrary: { data: { type: 'appAssetLibraries', id: lib } } } } })).data;
      for (const o of im.attributes.uploadOperations) {
        let done = false;
        for (let i = 0; i < 4 && !done; i++) { const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries((o.requestHeaders ?? []).map((x) => [x.name, x.value])), body: buf.subarray(o.offset, o.offset + o.length) }).catch(() => null); done = !!r?.ok; if (!done) await wait(2); }
        if (!done) throw new Error(`${f} を送れない`);
      }
      await api('PATCH', `/v1/appAssetLibraryImages/${im.id}`, { data: { type: 'appAssetLibraryImages', id: im.id, attributes: { uploaded: true } } });
      log(`  画像: ${ref2} を送った`);
    } else log(`  画像: ${im.attributes.referenceName} はもうある`);
    ids.push(im.id);
  }
  plan.push({ dir, group, spec: spec.specId, ids, files });
}
for (const p of plan) for (const [i, id] of p.ids.entries()) {
  let a; for (let n = 0; n < 40; n++) { a = (await get(`/v1/appAssetLibraryImages/${id}`)).data.attributes; if (a.state !== 'UPLOAD_COMPLETE' && a.state !== 'AWAITING_UPLOAD') break; await wait(3); }
  if (!okState.includes(a.state) || a.specId !== p.spec) throw new Error(`${p.dir} ${p.files[i]} の処理: ${a.state} ${JSON.stringify(a.stateDetails)}`);
}
log('  画像: Apple の処理が 16 枚とも終わった');
const ours = new Set(plan.flatMap((p) => p.ids));
for (const s of await shots(loc.id)) {
  if (ours.has(s.image?.id)) continue;
  if (liveIds.has(s.image?.id) || liveKey.has(`${s.image?.attributes.fileName}/${s.image?.attributes.fileSize}`)) { await api('DELETE', `/v1/appAssetLibraryPlacements/${s.id}`); log(`  画像: 下書きから前の版の ${s.image?.attributes.fileName} を外した（1.1 はそのまま）`); }
  else if (/^npb-2\.0b?-/.test(s.image?.attributes.referenceName)) { await api('DELETE', `/v1/appAssetLibraryPlacements/${s.id}`); log(`  画像: 下書きから、前に自分で入れた ${s.image.attributes.referenceName} を外した`); }
  else { bad.push(`知らない画像が先にある: ${s.image?.attributes.fileName}`); }
}
for (const p of plan) {
  const now = (await shots(loc.id)).filter((s) => s.group === p.group);
  if (now.some((s) => !ours.has(s.image?.id))) { log(`  画像: ${p.dir} は知らない画像があるので置かない`); continue; }
  const at = Object.fromEntries(now.map((s) => [s.image.id, s.id]));
  for (const id of p.ids) at[id] ??= (await api('POST', '/v1/appAssetLibraryPlacements', { data: { type: 'appAssetLibraryPlacements', attributes: { placementType: 'APP_SCREENSHOT', placementGroup: p.group }, relationships: { image: { data: { type: 'appAssetLibraryImages', id } }, appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data.id;
  await api('POST', '/v1/appAssetLibraryPlacementOrderingRequests', { data: { type: 'appAssetLibraryPlacementOrderingRequests', attributes: { placementGroup: p.group }, relationships: { orderedPlacements: { data: p.ids.map((id) => ({ type: 'appAssetLibraryPlacements', id: at[id] })) }, appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } });
  log(`  画像: ${p.group} に 8 枚を置いて並べた`);
}

// 読み直して確かめる
await wait(5);
log('\n### 読み直し');
const same = (label, a, w) => { const ok = typeof w === 'string' ? norm(a) === norm(w) : a === w; log(`${ok ? '同じ' : '違う'}  ${label}`); if (!ok) { bad.push(`${label} が違う`); log('   今の値:', JSON.stringify(a)); } };
const V = (await get(`/v1/appStoreVersions/${v.id}`)).data.attributes, L = (await locOf(v.id)).attributes, I = (await infoOf('draft'))?.attributes ?? {}, R = (await maybe(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
same('版の状態は下書き', V.appVersionState, 'PREPARE_FOR_SUBMISSION'); same('公開は手動', V.releaseType, 'MANUAL'); log('著作権:', V.copyright, '/ IDFA の答え:', V.usesIdfa);
for (const [k, w] of Object.entries({ description: T.description, keywords: T.keywords, promotionalText: T.promotionalText, whatsNew: T.whatsNew, supportUrl: T.siteUrl, marketingUrl: T.siteUrl })) same(k, L[k], w);
for (const [k, w] of Object.entries({ name: T.name, subtitle: T.subtitle, privacyPolicyUrl: T.privacyUrl })) same(k, I[k], w);
same('審査メモ', R.attributes.notes, T.notes); same('サインイン不要', R.attributes.demoAccountRequired, false);
log('審査の連絡先:', ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].map((k) => (R.attributes[k] ? 'ある' : 'ない')).join('/'));
log('審査の添付:', (await get(`/v1/appStoreReviewDetails/${R.id}/appStoreReviewAttachments`)).data.map((x) => x.attributes.fileName).join(' ') || 'なし');
same('ビルド', (await maybe(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes.version, BUILD);
const S = await shots(loc.id);
for (const p of plan) { const g = S.filter((s) => s.group === p.group); same(`画像の順番 ${p.group}`, JSON.stringify(g.map((s) => s.image?.id)), JSON.stringify(p.ids)); log('  ', g.map((s) => `${s.image?.attributes.referenceName}[${s.state}]`).join(' ')); }
same('1.1 は変わっていない', await liveMark(), before);
log(bad.length ? `\n残ったこと:\n- ${bad.join('\n- ')}` : '\n全部入った。提出はしていない');
