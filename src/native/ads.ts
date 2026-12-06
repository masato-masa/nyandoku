// 広告（AdMob）。アプリ版（Capacitor）でだけ動く。ブラウザ版は全部 no-op。
//
// 方針（全作品で共通）:
//  - 画面下のバナー（320x50 固定）を常に出す。加えてインタースティシャルを控えめに出す:
//    クリア画面で「次へ」を押した直後だけ。4 面目から、3 クリアごと（時間の条件はなし）。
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

const TEST_INTERSTITIAL = {
  ios: 'ca-app-pub-3940256099942544/4411468910',
  android: 'ca-app-pub-3940256099942544/1033173712',
};

const env = import.meta.env as Record<string, string | undefined>;
const BANNER_ID: string =
  (nativePlatform === 'ios' ? env.VITE_ADMOB_BANNER_IOS : env.VITE_ADMOB_BANNER_ANDROID) ||
  (nativePlatform === 'ios' ? TEST_BANNER.ios : TEST_BANNER.android);
const IS_TEST_ID = BANNER_ID.startsWith('ca-app-pub-3940256099942544/');
const INTERSTITIAL_ID: string =
  (nativePlatform === 'ios' ? env.VITE_ADMOB_INTERSTITIAL_IOS : env.VITE_ADMOB_INTERSTITIAL_ANDROID) ||
  (nativePlatform === 'ios' ? TEST_INTERSTITIAL.ios : TEST_INTERSTITIAL.android);
const IS_TEST_INTERSTITIAL = INTERSTITIAL_ID.startsWith('ca-app-pub-3940256099942544/');

const FIRST_AD_LEVEL = 4; // これより前の面では出さない
const EVERY_CLEARS = 3; // 何クリアごとに出すか

// アプリ版は最初の描画前からバナー枠の余白を確保する（?bannerslot=1 はブラウザでの見た目確認用）。
if (typeof document !== 'undefined' && (isNativeApp || new URLSearchParams(location.search).has('bannerslot'))) {
  document.documentElement.classList.add('has-banner');
  document.documentElement.style.setProperty('--banner-h', `${BANNER_H}px`);
}

let admob: typeof import('@capacitor-community/admob') | null = null;
let starting: Promise<void> | null = null;

// UMP が「プライバシー設定（同意の取り消し）への入口を出せ」と言っているか。
// 取れない・日本など不要の地域では false のまま（= 設定にボタンを出さない）。
let privacyRequired = false;
const privacyListeners = new Set<() => void>();
function setPrivacyRequired(v: boolean): void {
  if (privacyRequired === v) return;
  privacyRequired = v;
  privacyListeners.forEach((f) => f());
}
/** useSyncExternalStore 用。設定シートが「広告とプライバシーの設定」を出すか決めるのに使う。 */
export const privacyOptionsStore = {
  subscribe(f: () => void) {
    privacyListeners.add(f);
    return () => void privacyListeners.delete(f);
  },
  getSnapshot: (): boolean => privacyRequired,
};
let ready = false;
let loaded = false;
let clearsSinceAd = 0;

async function load(): Promise<void> {
  if (!admob || !ready) return;
  try {
    await admob.AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID, isTesting: IS_TEST_INTERSTITIAL });
    loaded = true;
  } catch {
    loaded = false; // 読み込めなくてもゲームは続く。次のクリアで再挑戦する。
  }
}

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

      setPrivacyRequired(String(info.privacyOptionsRequirementStatus) === 'REQUIRED');

      // 2. ATT（iOS）。まだ聞いていないときだけ。拒否されても広告は出せる（非パーソナライズ）。
      if (nativePlatform === 'ios') {
        const { status } = await AdMob.trackingAuthorizationStatus();
        if (status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      }

      if (!info.canRequestAds) return;
      await AdMob.initialize();
      ready = true;
      void load();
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

/**
 * クリア画面で「つぎへ」が押されたときに呼ぶ。出すべきなら出して true を返す。
 * await しなくてよい（広告は画面の上に重なる）。
 */
export function maybeShowInterstitial(clearedLevel: number): void {
  if (!isNativeApp) return;
  clearsSinceAd += 1;
  if (clearedLevel < FIRST_AD_LEVEL) return;
  if (clearsSinceAd < EVERY_CLEARS) return;
  if (!admob || !ready || !loaded) {
    void load(); // 次回に備える
    return;
  }
  const { AdMob } = admob;
  clearsSinceAd = 0;
  loaded = false;
  AdMob.showInterstitial()
    .catch(() => undefined)
    .finally(() => void load());
}

/** 設定の「プライバシー設定」から呼ぶ（UMP で必要な場合のみ有効）。 */
export async function openPrivacyOptions(): Promise<void> {
  if (!isNativeApp || !admob) return;
  try {
    await admob.AdMob.showPrivacyOptionsForm();
    const info = await admob.AdMob.requestConsentInfo();
    setPrivacyRequired(String(info.privacyOptionsRequirementStatus) === 'REQUIRED');
  } catch {
    /* 無視 */
  }
}
