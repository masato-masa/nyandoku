// 広告（AdMob）。アプリ版（Capacitor）でだけ動く。ブラウザ版は全部 no-op。
//
// 方針（控えめ）:
//  - 出すのはインタースティシャルだけ。バナーは出さない（盤面の広さと誤タップを守る）。
//  - 出す場所は「クリア画面で つぎへ を押した直後」だけ。ゲーム中・クリア演出中には出さない。
//  - 最初の 3 面は出さない。以後 3 クリアごと、かつ前の広告から 3 分以上あいたときだけ。
//  - 同意（UMP）→ ATT → SDK 初期化の順。同意が得られない・読み込み失敗・表示失敗でもゲームは止まらない。
//  - 本番の広告 ID は .env.app.local（git に入れない）。無いときは Google のテスト用 ID。

import { isNativeApp, nativePlatform } from './platform';

/** Google 公式のテスト用 ID（誰でも使ってよい。本番 ID と混ぜない）。 */
const TEST_INTERSTITIAL = {
  ios: 'ca-app-pub-3940256099942544/4411468910',
  android: 'ca-app-pub-3940256099942544/1033173712',
};

const env = import.meta.env as Record<string, string | undefined>;
const INTERSTITIAL_ID: string =
  (nativePlatform === 'ios' ? env.VITE_ADMOB_INTERSTITIAL_IOS : env.VITE_ADMOB_INTERSTITIAL_ANDROID) ||
  (nativePlatform === 'ios' ? TEST_INTERSTITIAL.ios : TEST_INTERSTITIAL.android);
const IS_TEST_ID = INTERSTITIAL_ID.startsWith('ca-app-pub-3940256099942544/');

const FIRST_AD_LEVEL = 4; // これより前の面では出さない
const EVERY_CLEARS = 3; // 何クリアごとに出すか
const MIN_GAP_MS = 3 * 60 * 1000; // 前の広告からの最短間隔

type AdMobModule = typeof import('@capacitor-community/admob');

let admob: AdMobModule | null = null;
let ready = false;
let loaded = false;
let starting: Promise<void> | null = null;
let clearsSinceAd = 0;
let lastAdAt = 0;

async function load(): Promise<void> {
  if (!admob || !ready) return;
  try {
    await admob.AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID, isTesting: IS_TEST_ID });
    loaded = true;
  } catch {
    loaded = false; // 読み込めなくてもゲームは続く。次のクリアで再挑戦する。
  }
}

/** 起動時に 1 度呼ぶ。同意 → ATT → 初期化 → 先読み。何が失敗しても例外は外に出さない。 */
export function startAds(): Promise<void> {
  if (!isNativeApp) return Promise.resolve();
  starting ??= (async () => {
    try {
      admob = await import('@capacitor-community/admob');
      const { AdMob, AdmobConsentStatus } = admob;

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
      ready = true;
      await load();
    } catch {
      /* 広告まわりの失敗でゲームを止めない */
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
  if (Date.now() - lastAdAt < MIN_GAP_MS) return;
  if (!admob || !ready || !loaded) {
    void load(); // 次回に備える
    return;
  }
  const { AdMob } = admob;
  clearsSinceAd = 0;
  lastAdAt = Date.now();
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
  } catch {
    /* 無視 */
  }
}
