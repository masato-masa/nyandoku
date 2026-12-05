# スクリーンショット

`npm run build:app` のあと `npx vite preview --mode app --outDir dist-app --port 5180` を立て、Chrome のモバイル表示
（deviceScaleFactor 3、Playwright で撮影）で保存した。**実機ではなくブラウザ表示**なので、アプリ内の ATT/広告は写っていない。

| ファイル | サイズ | App Store の枠 |
|---|---|---|
| iphone-6.7-*.png | 1290×2796 | 6.7 インチ（必須。6.9 インチ枠にも流用可と案内される） |
| iphone-6.5-*.png | 1242×2688 | 6.5 インチ（6.7 があれば省略可） |

必要な枠: **6.9 / 6.7 インチのどちらか 1 組（最大 10 枚）**。iPad 版は出さない（`TARGETED_DEVICE_FAMILY = "1"` で iPhone 専用にしてあるので iPad のスクリーンショットは不要）。
撮り直すときは、下のスクリプトの趣旨で、`?mute&level=N` を開いて撮る。盤面だけの絵なので 3〜5 枚あれば足りる（ステージ 1・12・40・100）。
