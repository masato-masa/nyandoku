# App Store 掲載情報（日本語・案）

**仮置き**: アプリ名・サブタイトル・カテゴリは審査前に変えられる。変えるときは App Store Connect の入力欄を直すだけ。

| 項目 | 内容 | 文字数の上限 |
|---|---|---|
| アプリ名 | にゃんどく - 猫のパズル | 30 字 |
| サブタイトル | ねこの視線で部屋を照らす論理パズル | 30 字 |
| カテゴリ（主） | ゲーム → パズル | |
| カテゴリ（副） | ゲーム → ボード | |
| 年齢レーティング | 4+（下の回答案） | |
| 価格 | 無料（広告つき） | |
| サポート URL | https://github.com/masato-masa/nyandoku/issues | |
| マーケティング URL | https://masato-masa.github.io/nyandoku/ （任意） | |
| プライバシーポリシー URL | https://masato-masa.github.io/nyandoku/privacy.html | |
| 著作権 | 2026 masato-masa | |

## キーワード（100 字以内、カンマ区切り、スペースなし）

```
パズル,論理,ロジック,猫,ねこ,ネコ,頭の体操,脳トレ,ひとり遊び,暇つぶし,数字,ニャン,美術館,あかり
```

## プロモーション用テキスト（170 字以内・いつでも変更可）

```
数字の壁のまわりに猫をおいて、部屋のすみずみまで見わたそう。ヒントなしでも、論理だけで必ず解ける。やさしい入門から歯ごたえのある面まで、100 面以上。
```

## 説明文（4000 字以内）

```
にゃんどくは、猫をおいて部屋を見わたす、ひとり用の論理パズルです。

■ ルール
・数字の書かれた壁があります。数字は「まわりの 8 マスにいる猫の数」です。
・猫をおけるのは、数字つきの壁のまわりのマスだけ。
・猫は、自分のマスと、上下左右にまっすぐ見えるところ（壁や猫でさえぎられるまで）を見わたせます。
・壁ではないマスがぜんぶ、どこかの猫に見えていたらクリアです。

■ 特長
・運ではなく、考えれば必ず解ける。どの面も答えはひとつだけ。
・最初の数面で「数字の読みかた」「見えない場所の探しかた」「仮定して確かめる」を自然に覚えられます。
・盤の大きさと難しさがだんだん上がる、100 面以上のステージ。
・ヒントボタンで詰まったときも安心。「ひとつ戻す」「やり直し」も自由。
・指でなぞって、まとめてバツをつけられます。
・やわらかい音とBGM、触覚フィードバック。
・ログイン不要・通信なしで遊べます（広告の表示時のみ通信）。
・かわいい猫たちが、表情でクリアをお祝いしてくれます。

■ こんな人に
・数独やカックロ、美術館（Akari）などの論理パズルが好きな人
・すきま時間に、頭をつかって少しだけ遊びたい人
・猫が好きな人

■ 広告について
無料で遊べるよう、画面の下にバナー広告を表示し、ステージクリア後にも広告を表示することがあります（ゲーム中の盤面やボタンには重なりません）。ヒントは 1 ステージに 3 回まで無料です。4 回目からは、動画広告（リワード広告）を見ると使えます（見るかどうかは自分で選べます）。
```

## 年齢レーティングの回答案（App Store Connect の質問票）

すべて「なし」、以下だけ確認。

| 質問 | 回答 |
|---|---|
| 暴力・ホラー・性的・薬物・ギャンブル（疑似含む）・誹謗 | なし |
| ユーザー生成コンテンツ・チャット・ウェブ無制限アクセス | なし |
| 広告（アプリ内で第三者広告を表示） | あり（質問票に「広告」の欄があれば。年齢制限なしの広告のみ） |
| 結果 | 4+ |

AdMob 側でも「広告の内容フィルタ」を「全年齢（G）」にしておく（SUBMIT.md）。

## App のプライバシー（データの使い方）回答案

App Store Connect → アプリのプライバシー。**「はい、データを収集します」** を選び、次のとおり。

| データの種類 | 収集 | ユーザーに紐づく | トラッキングに使う | 目的 |
|---|---|---|---|---|
| 識別子 → デバイス ID（IDFA） | する | いいえ | **はい** | サードパーティ広告 |
| 使用状況データ → 広告データ（広告の表示・タップ） | する | いいえ | **はい** | サードパーティ広告 |
| 診断 → パフォーマンスデータ / クラッシュデータ | する（AdMob SDK が自動収集） | いいえ | いいえ | アプリの機能（広告の不正防止・分析） |
| 位置情報 → おおよその位置 | する（IP から。AdMob） | いいえ | いいえ（広告配信のみなら「サードパーティ広告」） | サードパーティ広告 |
| それ以外（連絡先・購入履歴・ユーザーコンテンツなど） | しない | | | |

迷ったら「AdMob の公式ガイド『App Store のデータ開示』」の一覧（https://support.google.com/admob/answer/10337795）に合わせる。本アプリ自身は何も外へ送らない。

## 審査員へのメモ（App Review Information → Notes）

```
This is a offline-capable logic puzzle game with its own procedurally generated levels (deterministic, solver-verified), native haptics, original art and sound. No login is required.
Ads: Google AdMob banner ads are shown in a fixed strip at the bottom of the screen (reserved so they never overlap the board or buttons), and interstitial ads only after clearing a stage (from stage 4, every 3 clears), never during play. The app shows the UMP consent form where required and the App Tracking Transparency prompt on first launch. The game is fully playable if tracking is denied. Hints: each stage includes 3 free hints; from the 4th hint in a stage, the player can choose to watch an optional rewarded video ad (Google AdMob) to get another hint. Nothing happens unless the player taps the hint button and agrees, and if no ad is available the hint is simply given for free.
No demo account is needed.
```

## 「にゃんどくと違う点」ではなく「審査で突っ込まれそうな点」

| 点 | 対策 |
|---|---|
| 4.2 Web ラッパー | 上の審査メモで、独自の生成ロジック・触覚・広告・同意を説明。スクリーンショットは実機の見た目 |
| 4.3 類似アプリ | 説明文・画像は独自のもの。meowdoku などの名前を出さない |
| ホーム右下の「テスト用」ボタン | 対応済み（アプリ用ビルドでは非表示。Web 版には残る） |
| 外部フォント（Google Fonts） | 通信できないと既定フォントになるだけで動作に支障なし。完全オフラインにするなら今後フォントを同梱 |
