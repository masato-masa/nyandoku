import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Bundle ID とアプリ名は target.json だけで決める。
const t = JSON.parse(readFileSync('target.json', 'utf8'));

const config: CapacitorConfig = {
  appId: t.bundleId,
  appName: t.displayName,
  webDir: 'dist',
  backgroundColor: '#2f4a25',
  ios: {
    contentInset: 'never', // 全画面。余白はゲームの fit() が env(safe-area-inset-*) で取る
    allowsLinkPreview: false,
  },
  plugins: {
    SystemBars: { style: 'DARK' }, // 草原の濃い緑の上なので、時計と電池は白い字
    // 起動画面は、ゲームの絵を読み終えてから閉じる（src/native.js）
    SplashScreen: { launchAutoHide: false, launchFadeOutDuration: 200, backgroundColor: '#2f4a25' },
  },
};

export default config;
