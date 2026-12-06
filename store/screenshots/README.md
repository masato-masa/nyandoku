# スクリーンショット

`npm run build:app` のあと `npx vite preview --mode app --outDir dist-app --port 5180` を立て、Chrome（Playwright の
`channel: 'chrome'`、幅 430×高さ 932、deviceScaleFactor 3、モバイル表示）で保存した。**実機ではなくブラウザ表示**なので、
アプリ内の ATT・広告は写っていない。各面はヒントボタンで猫を置いて撮る（`?mute&level=N`）。

| ファイル | 内容 |
|---|---|
| iphone-6.7-01-home | ホーム |
| iphone-6.7-02-stage12-playing | ステージ 12・途中（猫と視野） |
| iphone-6.7-03-stage40-playing | ステージ 40・途中 |
| iphone-6.7-04-stage5-clear | クリア画面 |
| iphone-6.7-05-stage100-playing | ステージ 100・途中 |

サイズは 1290×2796（6.7 インチ。App Store Connect は 6.9 インチ枠にも流用できる）。iPad 版は出さないので iPad の画像は不要。
