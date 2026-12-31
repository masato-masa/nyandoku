// 作者の「提出して」をもらったときだけ流す。審査メモを入れ替え、下書き全体を読み直して一致したときだけ、2.0 を審査に出す。
// 申告・価格・配信・公開中の版には触れない。Apple が新しい回答や同意を求めたら、答えずにそこで止まる。
// 使い方: node tools/asc/submit.mjs <中身のフォルダ（text.json）>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { api, get, APP } from './api.mjs';
const T = JSON.parse(readFileSync(join(process.argv[2], 'text.json'), 'utf8'));
const norm = (s) => (s ?? '').replace(/\r\n/g, '\n').trim(), bad = [];
const stop = (m) => { console.log(`\n止まった: ${m}\n提出はしていない`); process.exit(1); };
if (/\{\{|\}\}/.test(T.notes) || Buffer.byteLength(T.notes) > 4000 || /[^\x00-\x7F]/.test(T.notes.replace(/[ぁ-んァ-ヶー一-龠々・]/g, ''))) stop('審査メモに穴埋めの跡・長すぎ・英数字以外の記号がある');

const app = (await get(`/v1/apps/${APP}`)).data;
if (app.attributes.bundleId !== 'com.masatomasa.nyandoku') stop('アプリが違う');
const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data.find((x) => x.attributes.versionString === '2.0');
if (v?.attributes.appVersionState !== 'PREPARE_FOR_SUBMISSION') stop(`2.0 の状態が下書きではない: ${v?.attributes.appVersionState}`);
const open = (await get(`/v1/apps/${APP}/reviewSubmissions?filter[platform]=IOS&limit=50`)).data.filter((r) => r.attributes.state !== 'COMPLETE');
console.log('終わっていない提出:', open.map((r) => `${r.id} ${r.attributes.state}`).join(' / ') || 'なし');
if (open.some((r) => r.attributes.state !== 'READY_FOR_REVIEW')) stop('別の提出が進んでいる');

// 審査メモ
let rd = (await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
if (norm(rd.attributes.notes) !== norm(T.notes)) {
  if (norm(rd.attributes.notes) !== norm(T.old.notes)) stop('審査メモに、知らない文が先に入っている');
  await api('PATCH', `/v1/appStoreReviewDetails/${rd.id}`, { data: { type: 'appStoreReviewDetails', id: rd.id, attributes: { notes: T.notes } } });
  console.log('審査メモ: 書いた');
}

// 全体の読み直し
const same = (label, a, w) => { const ok = typeof w === 'string' ? norm(a) === norm(w) : a === w; console.log(`${ok ? '同じ' : '違う'}  ${label}`); if (!ok) bad.push(label); };
const V = (await get(`/v1/appStoreVersions/${v.id}`)).data.attributes;
const loc = (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data, L = loc.find((l) => l.attributes.locale === 'ja').attributes;
const info = (await get(`/v1/apps/${APP}/appInfos`)).data.find((i) => i.attributes.state === 'PREPARE_FOR_SUBMISSION');
const I = (await get(`/v1/appInfos/${info.id}/appInfoLocalizations`)).data.find((l) => l.attributes.locale === 'ja').attributes;
rd = (await get(`/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
const b = (await get(`/v1/appStoreVersions/${v.id}/build`)).data.attributes;
same('公開は手動', V.releaseType, 'MANUAL'); same('言語は日本語だけ', loc.length, 1);
for (const [k, w] of Object.entries({ description: T.description, keywords: T.keywords, promotionalText: T.promotionalText, whatsNew: T.whatsNew, supportUrl: T.siteUrl, marketingUrl: T.siteUrl })) same(k, L[k], w);
for (const [k, w] of Object.entries({ name: T.name, subtitle: T.subtitle, privacyPolicyUrl: T.privacyUrl })) same(k, I[k], w);
same('審査メモ', rd.attributes.notes, T.notes); same('サインイン不要', rd.attributes.demoAccountRequired, false);
same('連絡先が全部ある', ['contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail'].every((k) => rd.attributes[k]), true);
same('ビルド 17', b.version, '17'); same('ビルドが使える', b.processingState, 'VALID'); same('期限切れでない', b.expired, false);
const p = await get(`/v1/appStoreVersionLocalizations/${loc[0].id}/placements?filter[placementType]=APP_SCREENSHOT&sort=placementGroupPosition&limit=200&include=image`);
const im = Object.fromEntries((p.included ?? []).map((x) => [x.id, x.attributes.referenceName]));
for (const [g, d] of [['MEDIUM', 'medium'], ['LARGE', 'large']]) same(`画像 ${d} 8 枚の順番`, p.data.filter((x) => x.attributes.placementGroup.includes(g)).map((x) => im[x.relationships.image.data.id].replace(/^npb-2\.0b?-/, '')).join(), [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${d}-${n}`).join());
if (bad.length) stop(`下書きが違う: ${bad.join('、')}`);
if (process.env.ASC_MODE !== 'submit') stop('見るだけの回');

// 提出
let s = open[0];
if (s) {
  const items = (await get(`/v1/reviewSubmissions/${s.id}/items?include=appStoreVersion&limit=50`)).data;
  if (items.some((i) => i.relationships?.appStoreVersion?.data?.id !== v.id)) stop('用意中の提出に、別の物が入っている');
  s.has = items.length > 0;
} else { s = (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data; console.log('\n提出を用意した'); }
try {
  if (!s.has) await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: s.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
  console.log('2.0 を提出に入れた');
  await api('PATCH', `/v1/reviewSubmissions/${s.id}`, { data: { type: 'reviewSubmissions', id: s.id, attributes: { submitted: true } } });
} catch (e) { stop(`Apple が受け付けない → ${e.message}`); }
for (let i = 0; i < 10; i++) {
  await new Promise((k) => setTimeout(k, 5000));
  const r = (await get(`/v1/reviewSubmissions/${s.id}`)).data.attributes, n = (await get(`/v1/appStoreVersions/${v.id}`)).data.attributes;
  console.log(`提出: ${r.state} ${r.submittedDate} / 2.0: ${n.appVersionState} ${n.releaseType}`);
  if (r.state !== 'READY_FOR_REVIEW' && n.appVersionState !== 'PREPARE_FOR_SUBMISSION') break;
}
for (const x of (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data) console.log('版', x.attributes.versionString, x.attributes.appVersionState);
