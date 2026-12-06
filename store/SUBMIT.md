# 提出までの手順書（あなたにしかできない作業）

Windows だけで、にゃんどくを App Store に出すまで。**①〜⑨ を順番に。** 各項目に所要時間の目安を書いた。
Claude にできる部分（コード・ビルド設定・ストア文書）はすべて済んでいる。ここに書いたのは、**あなたの Apple / Google / Codemagic の
アカウントでしかできない作業**だけ。パスワードや認証コードは自分で入れる。

## 費用

| もの | 費用 |
|---|---|
| Apple Developer Program | **年 99 米ドル**（日本円は為替・税で 1.3〜1.6 万円前後。登録画面の表示額を必ず確認） |
| Codemagic（クラウドの Mac） | **無料**（個人アカウントは macOS M2 を月 500 分。1 ビルド約 10 分 → 月 40 回以上） |
| AdMob | 無料（収益が出れば Google から支払われる） |
| GitHub Pages（プライバシーポリシー置き場） | 無料 |

## 全体の流れと所要時間

| 順 | 作業 | 目安 | 待ち時間 |
|---|---|---|---|
| ① | Apple Developer Program に登録・支払い | 20 分 | **承認まで数時間〜2 日** |
| ② | プライバシーポリシーを公開（Claude が済ませた確認） | 2 分 | |
| ③ | App Store Connect でアプリを登録 | 15 分 | |
| ④ | AdMob アカウント・アプリ・広告ユニット作成 | 30 分 | アカウント審査が数日かかることがある |
| ⑤ | App Store Connect の API キー発行 | 10 分 | |
| ⑥ | Codemagic に登録し、キーと ID を入れる | 25 分 | |
| ⑦ | ビルドして TestFlight で実機確認 | 30 分 | ビルド 15 分、処理 10〜30 分 |
| ⑧ | ストア情報・スクリーンショット・年齢・プライバシー回答 | 40 分 | |
| ⑨ | 審査に提出 | 10 分 | **審査 1〜2 日** |

合計は作業時間でおよそ 3 時間、待ち時間を含めて 3〜7 日。①の承認待ちの間に④を進めると早い。

---

## ① Apple Developer Program に登録（20 分 + 承認待ち）

1. iPhone か Mac の「Apple Developer」アプリ、または https://developer.apple.com/programs/enroll/ を開く。
   （Windows の Web でも登録できるが、**iPhone の Apple Developer アプリのほうが本人確認が早い**。）
2. 自分の Apple ID でサインイン。**二要素認証のコードは自分で入力。**
3. 「ここで聞かれること → 答え」

| 聞かれること | 答え |
|---|---|
| Entity Type（登録の種類） | **Individual / Sole Proprietor（個人）** |
| 氏名・住所 | 公的な身分証と同じ表記（ローマ字）。App Store の販売者名に**個人名が公開される**ことに注意 |
| 本人確認 | 運転免許証などの写真付き ID をアプリで撮影 |
| 支払い | クレジットカード（年額・自動更新） |

4. 「Enrollment complete」のメールを待つ。数時間〜2 日。承認されると https://developer.apple.com/account に「Membership」が出る。

> 屋号で出したい（個人名を出したくない）場合は法人登録（D-U-N-S 番号が必要で数週間）。今回は個人で進める想定。

## ② プライバシーポリシーの公開確認（2 分）

Web 版を公開するときに一緒に置かれる。ブラウザで https://masato-masa.github.io/nyandoku/privacy.html が開くことを確認する。
開かなければ Claude に「privacy.html を公開して」と頼む（`npm run deploy`）。

## ③ App Store Connect でアプリを登録（15 分）

承認後に https://appstoreconnect.apple.com へ。

**3-1. Bundle ID を作る**（先に必要）
1. https://developer.apple.com/account/resources/identifiers/list → 青い「＋」→ **App IDs** → Continue → **App** → Continue。
2. Description: `Nyandoku`／Bundle ID: **Explicit** を選び `com.masatomasa.nyandoku`。
   - **これは仮の値。** 変えたい場合は、先に Claude に頼んでコード側（`capacitor.config.ts`・Xcode プロジェクト・`codemagic.yaml`）を同じ値に直してもらうこと。**登録後は変更できない。**
3. Capabilities は何も足さなくてよい → Continue → Register。

**3-2. アプリを作る**
1. App Store Connect →「アプリ」→ 左上「＋」→「新規 App」。

| 聞かれること | 答え |
|---|---|
| プラットフォーム | iOS |
| 名前 | `にゃんどく - 猫のパズル`（store/listing.md。使われていたら別名にする。**仮置き**） |
| プライマリ言語 | 日本語 |
| バンドル ID | 3-1 で作った `Nyandoku - com.masatomasa.nyandoku` |
| SKU | `nyandoku-001`（何でもよい。内部用） |
| ユーザーアクセス | アクセス制限なし |

2. 作成後、左の「App 情報」を開き、URL の `…/apps/1234567890/…` の**数字（Apple ID）をメモ**する。⑥で使う。

## ④ AdMob のアカウントとアプリ・広告ユニット（30 分）

1. https://admob.google.com → Google アカウントでサインイン → 国「日本」、タイムゾーン、利用規約に同意。
2. **「アプリ」→「アプリを追加」** → プラットフォーム **iOS** → 「アプリは App Store に掲載されていますか？」は **いいえ**（未公開）→ アプリ名 `にゃんどく` → 追加。
3. 表示される **「アプリ ID」（`ca-app-pub-数字~数字`、間が `~`）をメモ**。→ これが `ADMOB_IOS_APP_ID`。
4. 「広告ユニットを追加」→ **バナー** → 名前 `bottom-banner` → 作成。続けて **インタースティシャル** → 名前 `clear-interstitial` → 作成（この ID は `VITE_ADMOB_INTERSTITIAL_IOS`）。表示される **広告ユニット ID（`ca-app-pub-数字/数字`、間が `/`）をメモ**。→ `VITE_ADMOB_BANNER_IOS`。
   （バナーなど他の形式は作らなくてよい。使っていない。）
5. **「プライバシーとメッセージ」を設定**（ここを飛ばすと ATT・同意画面が出ない）:
   - 「GDPR」→ メッセージを作成（欧州・英国向けの同意）→ 対象アプリに「にゃんどく」→ 公開。
   - 「IDFA の説明」→ メッセージを作成 → 対象アプリを選び公開。（ATT の前に出る説明画面。）
6. 「ブロックのコントロール」→ 「広告の内容」を **全年齢向け（G）寄り**に絞るのがおすすめ。
7. 「お支払い」の住所・税務情報は、収益が出る前に入れておく。
8. **アプリはストアに公開されるまで広告が出ない/少ないことがある。** TestFlight 中はテスト用広告のままで OK。公開後に AdMob の「アプリ」で App Store の申請済みアプリとリンクする（アプリ → 設定 → アプリストアの登録情報）。

## ⑤ App Store Connect の API キーを発行（10 分）

Codemagic が自動で署名・アップロードするための鍵。

1. App Store Connect → 「ユーザとアクセス」→ 上のタブ「**統合**」→「App Store Connect API」→ 「チームキー」。
2. 「＋」→ 名前 `codemagic`、アクセス **「App 管理」** → 生成。
3. 次の 3 つをメモ/保存（**.p8 は 1 回しかダウンロードできない。** 安全な場所に保管）:
   - **Issuer ID**（画面の上のほう）
   - **キー ID**
   - **.p8 ファイル**（「APIキーをダウンロード」）
4. この 3 つは**パスワードと同じ**。チャットや GitHub に貼らない。

## ⑥ Codemagic の設定（25 分）

1. https://codemagic.io/signup → **GitHub でサインアップ**（個人アカウントのまま使う。チームを作ると無料枠の対象外になる）。
2. 「Add application」→ GitHub の `masato-masa/nyandoku` を選ぶ → 「Select project type」は **Other**（または Capacitor/Ionic 系）、**「codemagic.yaml」を使う**を選ぶ。
3. 左下の Teams → **個人名のチーム** → 「Integrations」→ **App Store Connect** →「Connect」:
   - Integration name: **`nyandoku-asc`**（`codemagic.yaml` と同じ綴り）
   - Issuer ID / Key ID / .p8 を⑤から入れる → Save。
4. 「Environment variables」（個人チームの設定、または該当アプリ）で、グループ名 **`nyandoku_secrets`** を作り、**Secure にチェック**を入れて次を追加:

| 名前 | 値 |
|---|---|
| `ADMOB_IOS_APP_ID` | ④-3 のアプリ ID（`~` の入ったもの） |
| `VITE_ADMOB_INTERSTITIAL_IOS` | インタースティシャルの広告ユニット ID |
| `VITE_ADMOB_BANNER_IOS` | ④-4 の広告ユニット ID（`/` の入ったもの） |
| `APP_STORE_APPLE_ID` | ③-2 でメモした数字 |

> 本番 ID は git には入れていない。ここに入れた値だけがビルドに使われる。入れなければ Google のテスト広告のままビルドされる。

## ⑦ ビルドして TestFlight で確認（30 分）

1. Codemagic のアプリ画面 →「Start new build」→ ブランチ `main`、ワークフロー **iOS → TestFlight** → Start。
2. 10〜15 分待つ。**失敗したらログを Claude に貼って**聞く（署名まわりが一番起きやすい）。成功すると TestFlight に自動アップロード。
3. App Store Connect → アプリ → **TestFlight**。ビルドが「処理中」→「テスト可能」になるまで 10〜30 分。
   - 「輸出コンプライアンス」の質問は、`Info.plist` に答えを入れてあるので出ない（出たら「いいえ（標準の暗号化のみ）」）。
4. 自分の iPhone に **TestFlight アプリ**（App Store で無料）を入れ、同じ Apple ID でサインイン → にゃんどくを「インストール」。
   - 内部テスターに自分を追加: TestFlight → 内部テスト →「＋」でグループを作り、自分の Apple ID を追加。
5. **実機で必ず確認すること**:
   - 画面全体が使われ、上のノッチ・下のバーに UI が隠れない
   - タップ・なぞり塗り、猫を置いたときの**振動**、音・BGM
   - ピンチやダブルタップで拡大されない
   - 初回に **「トラッキングの許可」が出る**（出たら許可でも拒否でも遊べる）
   - 画面の一番下にバナー広告が常に出る（Test Ad と書かれている。盤・ボタンに重ならない）。4 面クリア以降、3 クリアごとに「次へ」を押した直後に全画面広告が出る
   - アプリを一度閉じて開き直しても、進み具合が残る
6. 広告が出ない場合: 本番 ID を入れている間は、AdMob の準備ができるまで空振りすることがある。ゲームは止まらないのが正しい挙動。

## ⑧ ストア情報を入れる（40 分）

App Store Connect → アプリ → 左の「iOS App」バージョン画面。文言はすべて **`store/listing.md` からコピー**できる。

| 画面 | 入れるもの |
|---|---|
| スクリーンショット | `store/screenshots/iphone-6.7-*.png`（3〜4 枚）。6.9 インチ枠に同じ画像を使える旨の案内が出たら従う |
| プロモーション用テキスト・説明文・キーワード | listing.md |
| サポート URL・プライバシーポリシー URL | listing.md の URL |
| ビルド | ⑦でアップロードしたビルドを「ビルドを選択」 |
| 年齢レーティング | listing.md の回答案。すべて「なし」 → 4+ |
| 価格 | 無料。配信国は日本のみで始めてもよい（欧州を含めると同意画面の確認が増える） |
| App のプライバシー | listing.md の表のとおり。**「トラッキングに使用」にチェックを入れる項目あり**（広告用の識別子・広告データ） |
| App Review 情報 | 連絡先に自分の氏名・電話・メール。**サインインが必要: いいえ**。メモは listing.md の英文 |
| 広告 ID（IDFA）の使用（提出時の質問） | **はい**。「サードパーティ広告を配信する」にチェック。それ以外（アトリビューション等）は不要 |

## ⑨ 審査に提出（10 分）

1. バージョン画面右上「**審査に追加**」→「**審査へ提出**」。
2. 通常 24〜48 時間で結果のメールが届く。**リジェクトされたら理由の文面をそのまま Claude に貼る**（ほとんどは文言の修正で通る）。
3. 通ったら「リリース方法」を手動にしておけば、好きなタイミングで公開できる。

---

## あとで困りやすいところ

| 症状 | 原因と対処 |
|---|---|
| Codemagic で「No matching profiles / signing」エラー | Bundle ID が③-1 と `codemagic.yaml` の `BUNDLE_ID` で食い違い、または API キーの権限が「App 管理」未満 |
| ビルド番号が重複 | `codemagic.yaml` が TestFlight の最新+1 にするが、`APP_STORE_APPLE_ID` が空だと 1 になる。⑥の環境変数を確認 |
| 広告が出ない | ④-5 の「プライバシーとメッセージ」未公開、または本番 ID の入力ミス。テスト用 ID のビルドで出るか先に確認 |
| 審査で「4.2 最低限の機能」 | 審査メモ（listing.md）を送り直し、独自の生成・触覚・広告同意があることを説明 |
| 審査で「ATT の文言」 | `Info.plist` の `NSUserTrackingUsageDescription`（日本語で入れ済み）を指摘どおりに直してもらう |
| Bundle ID・アプリ名を変えたい | 登録前なら Claude に頼む。登録後は Bundle ID は不可 |
| 月 500 分を超えそう | 手動実行のみの設定なので、超えるのは試行錯誤したときだけ。超過は 1 分 約 14 円 |

## Mac が無くて確認できていないこと（Claude 側の宿題）

| 項目 | 状態 |
|---|---|
| Xcode でのネイティブビルド・署名 | 未確認（クラウド Mac で初回実行して初めて分かる） |
| 実機の触覚（Haptics）・広告・ATT・同意画面 | 未確認（TestFlight で確認） |
| iPhone のセーフエリア・拡大禁止 | Chrome のモバイル表示で確認。実機は TestFlight で |
| 音・BGM の自動再生（WKWebView は最初のタップまで鳴らせない） | 最初の操作で鳴る既存の仕組み（`sfx.unlock`）に頼る。実機で確認 |
