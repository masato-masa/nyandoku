import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Bundle ID とアプリ名は app-targets.json の use で決まる（ここには書かない）。
const { use, targets } = JSON.parse(readFileSync('app-targets.json', 'utf8'));

const config: CapacitorConfig = {
  appId: targets[use].bundleId,
  appName: targets[use].displayName,
  webDir: 'dist-app',
  backgroundColor: '#FFF6E3',
  ios: {
    contentInset: 'never', // 全画面。余白は CSS の env(safe-area-inset-*) で取る
    allowsLinkPreview: false,
  },
  plugins: {
    SystemBars: { style: 'LIGHT' }, // 絵が時計の後ろまで届くので、時計と電池はいつも黒い字（iPhone がダークモードでも）
    // 起動画面は、画面側が同じ絵を描き終えてから閉じる（src/shell/launch.ts）
    SplashScreen: { launchAutoHide: false, launchFadeOutDuration: 0, backgroundColor: '#FFF6E3' },
  },
};

export default config;
