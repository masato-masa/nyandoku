// 作者の「リリースして」をもらったときだけ流す。2.0（ビルド 17）が承認済みで公開待ちのときだけ、公開を頼む。
// ほかの状態なら読むだけで終わる。段階的リリース・価格・配信先・文言・ほかのアプリには触れない。
import { api, get, APP } from './api.mjs';
const stop = (m) => { console.log(`\n公開の操作はしていない: ${m}`); process.exit(0); };
const versions = async () => (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
const show = (list) => { for (const x of list) console.log('版', x.attributes.versionString, x.attributes.appVersionState, x.attributes.releaseType); };
const app = (await get(`/v1/apps/${APP}`)).data.attributes;
if (app.bundleId !== 'com.masatomasa.nyandoku') stop('アプリが違う');
const list = await versions(); show(list);
const v = list.find((x) => x.attributes.versionString === '2.0');
if (!v) stop('2.0 が無い');
for (const r of (await get(`/v1/apps/${APP}/reviewSubmissions?filter[platform]=IOS&limit=20`)).data) console.log('提出', r.attributes.submittedDate, r.attributes.state);
const b = (await get(`/v1/appStoreVersions/${v.id}/build`)).data?.attributes;
console.log('ビルド', b?.version, b?.processingState);
const ph = (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionPhasedRelease`).catch((e) => { if (e.status === 404) return {}; throw e; })).data;
console.log('段階的リリース:', ph ? JSON.stringify(ph.attributes) : 'なし');
if (v.attributes.appVersionState !== 'PENDING_DEVELOPER_RELEASE') stop(`2.0 の状態は ${v.attributes.appVersionState}`);
if (b?.version !== '17') stop(`ビルドが 17 ではない: ${b?.version}`);
if (process.env.ASC_MODE !== 'release') stop('見るだけの回');
try {
  await api('POST', '/v1/appStoreVersionReleaseRequests', { data: { type: 'appStoreVersionReleaseRequests', relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
} catch (e) { console.log(`\n止まった: Apple が受け付けない → ${e.message}`); show(await versions()); process.exit(1); }
console.log('\n公開を頼んだ');
for (let i = 0; i < 18; i++) {
  await new Promise((k) => setTimeout(k, 10000));
  const s = (await get(`/v1/appStoreVersions/${v.id}`)).data.attributes.appVersionState;
  console.log(new Date().toISOString(), '2.0', s);
  if (s === 'READY_FOR_DISTRIBUTION') break;
}
show(await versions());
