// 読むだけ。提出の前に本人が答えるもののうち、2.0 の下書きでまだ空いている所を出す。
import { get, APP } from './api.mjs';
const app = (await get(`/v1/apps/${APP}`)).data.attributes;
console.log('第三者のコンテンツの回答:', app.contentRightsDeclaration, '/ 子ども向け:', app.isOrEverWasMadeForKids);
for (const i of (await get(`/v1/apps/${APP}/appInfos`)).data) {
  const a = (await get(`/v1/appInfos/${i.id}/ageRatingDeclaration`)).data.attributes;
  console.log('\n年齢制限', i.attributes.state, i.attributes.appStoreAgeRating, '\n まだ答えがない:', Object.keys(a).filter((k) => a[k] === null).join(' ') || 'なし', '\n 答え:', JSON.stringify(Object.fromEntries(Object.entries(a).filter(([, v]) => v !== null))));
  for (const c of ['primaryCategory', 'primarySubcategoryOne', 'primarySubcategoryTwo', 'secondaryCategory']) console.log(' ', c, (await get(`/v1/appInfos/${i.id}/${c}`).catch(() => ({}))).data?.id ?? 'なし');
}
const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&filter[versionString]=2.0`)).data[0];
console.log('\n2.0:', v.attributes.appVersionState, v.attributes.releaseType, 'IDFA:', v.attributes.usesIdfa);
console.log('段階的リリース:', JSON.stringify((await get(`/v1/appStoreVersions/${v.id}/appStoreVersionPhasedRelease`).catch((e) => ({ data: e.status }))).data));
