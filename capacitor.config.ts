import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Bundle ID とアプリ名は app-targets.json の use で決まる（ここには書かない）。
const { use, targets } = JSON.parse(readFileSync('app-targets.json', 'utf8'));

const config: CapacitorConfig = {
  appId: targets[use].bundleId,
  appName: targets[use].displayName,
  webDir: 'dist-app',
  backgroundColor: '#F6F5EF',
  ios: {
    contentInset: 'never', // 全画面。余白は CSS の env(safe-area-inset-*) で取る
    allowsLinkPreview: false,
  },
  plugins: {
    SplashScreen: { launchAutoHide: true, launchShowDuration: 800, backgroundColor: '#FFF6E3' },
  },
};

export default config;
