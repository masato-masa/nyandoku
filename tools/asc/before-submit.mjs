// 読むだけ。名前がどの記録のどの言語に入っているかを出す。
import { get, APP } from './api.mjs';
const app = (await get(`/v1/apps/${APP}`)).data.attributes;
console.log('アプリの記録:', app.name, app.primaryLocale);
for (const i of (await get(`/v1/apps/${APP}/appInfos?limit=200`)).data) {
  console.log('\nアプリ情報', i.id, i.attributes.state);
  for (const l of (await get(`/v1/appInfos/${i.id}/appInfoLocalizations?limit=200`)).data) console.log(' ', l.attributes.locale, '|', l.attributes.name, '|', l.attributes.subtitle, '|', l.attributes.privacyPolicyUrl);
}
for (const v of (await get(`/v1/apps/${APP}/appStoreVersions?limit=200`)).data) {
  console.log('\n版', v.attributes.platform, v.attributes.versionString, v.attributes.appVersionState, v.attributes.releaseType);
  for (const l of (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=200`)).data) console.log(' ', l.attributes.locale, '| 説明:', l.attributes.description?.split('\n')[0], '| 最新情報:', l.attributes.whatsNew?.split('\n')[0]);
}
for (const r of (await get(`/v1/apps/${APP}/reviewSubmissions?limit=10`)).data) console.log('提出:', r.attributes.state, r.attributes.submittedDate);
