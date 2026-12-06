// 広告（AdMob）。アプリ版（Capacitor）でだけ動く。ブラウザ版は全部 no-op。
//
// 方針（全作品で共通）:
//  - 出すのは画面下のバナー（320x50 固定）だけ。インタースティシャルは出さない。
//  - バナーの高さ（BANNER_H）＋セーフエリアぶんの余白を、起動直後から CSS で確保しておく
//    （html.has-banner。styles.css）。読み込み前後でレイアウトが跳ねない。
//  - 同意（UMP）→ ATT → SDK 初期化の順。同意が得られない・読み込み失敗でもゲームは止まらない。
//  - 本番の広告 ID は .env.app.local の VITE_ADMOB_BANNER_IOS / _ANDROID（git に入れない）。
//    無いときは Google のテスト用 ID。

import { isNativeApp, nativePlatform } from './platform';

/** Google 公式のテスト用 ID（誰でも使ってよい。本番 ID と混ぜない）。 */
const TEST_BANNER = {
  ios: 'ca-app-pub-3940256099942544/2934735716',
  android: 'ca-app-pub-3940256099942544/6300978111',
};

/** BannerAdSize.BANNER の高さ（dp = CSS px）。styles.css の --banner-h と同じ値。 */
const BANNER_H = 50;

const env = import.meta.env as Record<string, string | undefined>;
const BANNER_ID: string =
  (nativePlatform === 'ios' ? env.VITE_ADMOB_BANNER_IOS : env.VITE_ADMOB_BANNER_ANDROID) ||
  (nativePlatform === 'ios' ? TEST_BANNER.ios : TEST_BANNER.android);
const IS_TEST_ID = BANNER_ID.startsWith('ca-app-pub-3940256099942544/');

// アプリ版は最初の描画前からバナー枠の余白を確保する（?bannerslot=1 はブラウザでの見た目確認用）。
if (typeof document !== 'undefined' && (isNativeApp || new URLSearchParams(location.search).has('bannerslot'))) {
  document.documentElement.classList.add('has-banner');
  document.documentElement.style.setProperty('--banner-h', `${BANNER_H}px`);
}

let admob: typeof import('@capacitor-community/admob') | null = null;
let starting: Promise<void> | null = null;

/** 起動時に 1 度呼ぶ。同意 → ATT → 初期化 → バナー表示。何が失敗しても例外は外に出さない。 */
export function startAds(): Promise<void> {
  if (!isNativeApp) return Promise.resolve();
  starting ??= (async () => {
    try {
      admob = await import('@capacitor-community/admob');
      const { AdMob, AdmobConsentStatus, BannerAdSize, BannerAdPosition } = admob;
      // 1. UMP（同意）。EEA・英国などでだけフォームが出る。
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }

      // 2. ATT（iOS）。まだ聞いていないときだけ。拒否されても広告は出せる（非パーソナライズ）。
      if (nativePlatform === 'ios') {
        const { status } = await AdMob.trackingAuthorizationStatus();
        if (status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      }

      if (!info.canRequestAds) return;
      await AdMob.initialize();
      await AdMob.showBanner({
        adId: BANNER_ID,
        isTesting: IS_TEST_ID,
        adSize: BannerAdSize.BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
      });
    } catch {
      /* 広告まわりの失敗でゲームを止めない（余白だけ残る） */
    }
  })();
  return starting;
}

/** 設定の「プライバシー設定」から呼ぶ（UMP で必要な場合のみ有効）。 */
export async function openPrivacyOptions(): Promise<void> {
  if (!isNativeApp || !admob) return;
  try {
    await admob.AdMob.showPrivacyOptionsForm();
  } catch {
    /* 無視 */
  }
}
