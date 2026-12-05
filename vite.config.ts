import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // `vite build --mode app` は iPhone / Android アプリ（Capacitor）用。
  // WebView はファイルとして配信するので base を相対にし、出力も別フォルダ（dist-app）にする。
  // Web 版（GitHub Pages）は従来どおり base '/nyandoku/'・出力 dist/。
  const app = mode === 'app';
  return {
    // GitHub Pages はリポジトリ名のサブパスで配信されるため、ここを合わせる。
    // 変えるとビルド後のアセット参照が全部壊れるので、リポジトリ名と必ず一致させること。
    base: app ? './' : '/nyandoku/',
    build: { outDir: app ? 'dist-app' : 'dist' },
    plugins: [react()],
    server: { port: 5173, strictPort: true },
  };
});
