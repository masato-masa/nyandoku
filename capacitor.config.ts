import type { CapacitorConfig } from '@capacitor/cli';

// アプリ ID・アプリ名は仮の値。App Store Connect に登録する前なら自由に変えてよい
// （登録後は Bundle ID を変えられない）。変えたら store/SUBMIT.md の該当箇所も直す。
const config: CapacitorConfig = {
  appId: 'com.masatomasa.nyandoku',
  appName: 'にゃんどく',
  webDir: 'dist-app',
  backgroundColor: '#F6F5EF',
  ios: {
    contentInset: 'never', // 全画面。余白は CSS の env(safe-area-inset-*) で取る
    allowsLinkPreview: false,
  },
  plugins: {
    SplashScreen: { launchAutoHide: true, launchShowDuration: 800, backgroundColor: '#F3D98B' },
  },
};

export default config;
