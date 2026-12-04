# FYSIQ COACH(フィジークコーチ)

> 筋トレ・マラソン練習・食事・資格勉強をひとつのダッシュボードにまとめ、AIコーチが「今日やること」を提案してくれる、個人用のライフコーチングWebアプリ。

---

## 1. プロジェクト概要

**FYSIQ COACH** は、筋力トレーニング・マラソン練習(ランニング)・食事(栄養)管理・資格試験の学習進捗という、普段バラバラのアプリやメモに分散しがちな自己管理項目を、1つのモバイル向けWebダッシュボードに統合したパーソナルコーチングアプリです。

スマートフォンのブラウザで開くだけで動作し、サーバーやアカウント登録を必要としない、単一ページのクライアントサイドWebアプリとして実装しています。

## 2. 背景・解決したい課題

開発者本人(大学生)が、以下を同時並行で進める中で生まれたツールです。

- ベンチプレス100kgを目指す筋力トレーニング(週あたり複数部位のメニュー)
- マラソン大会(熊本城マラソン)でのサブ4(4時間切り)を目指すランニング練習(レースまでの期間を逆算した週ごとの距離設定)
- 1日2食を基本とした栄養管理(カロリー・PFCバランス)
- IELTSや情報系の資格試験など、学習の進捗管理

これらを紙のメモや複数の別アプリで管理すると、「今日やるべきこと」を把握するために何個もアプリを行き来する必要があり、特に筋トレ・ランニングの両方に疲労が蓄積する週は、どちらを優先すべきかの判断にも悩みが生じていました。

本アプリは、これらすべてを1つの「今日の画面」に集約し、さらにAIコーチ機能(後述)が記録データに基づいて当日の推奨メニューの理由付けまで行うことで、「何を・なぜ・どれくらいやるか」を毎回自分で考え直すコストを減らすことを目的にしています。

【要確認:実際に使ってみての体感(続けやすくなった、記録が楽になった等の具体的な感想)があれば、ここに追記すると説得力が増します】

### 想定ユーザー

現状は開発者本人の実運用を主目的としていますが、「筋トレ」「ランニング」「食事」「勉強」のように性質の異なる複数の目標を並行して管理したい人であれば、同様の構成でカスタマイズして使える設計にしています。

## 3. 主な機能

- **今日のダッシュボード**: 曜日に応じた筋トレメニュー・ランニング距離・休養日を自動判定して表示。マラソン本番までの期間は、週ごとの目標距離を事前に組んだ期分け(ピリオダイゼーション)テーブルに沿って自動で内容が切り替わる。
- **トレーニング記録**: 種目ごとのセット×reps×重量を記録。ドラッグ&ドロップで種目の並び替え、前回記録の自動サジェスト、自作の「ドラム式(ホイールピッカー)」UIによる数値入力。
- **ラン記録 & PR管理**: 距離・タイムの記録、ベンチプレス/スクワット/デッドリフトなどの自己ベスト(PR)の自動更新・一覧表示。
- **栄養管理**: 文部科学省「日本食品標準成分表」由来の食品データベース(カロリー・PFC・食物繊維)から食品を選んで記録し、1日の目標摂取量に対する進捗をバーで可視化。AIによる具体的な献立提案(3パターン)。
- **目標(GOALS)管理**: 資格試験などの「期日つきカスタム目標」を上限なく追加でき、ベンチプレス/サブ4などの組み込み目標も含めて、いつでも「達成」または「編集(目標値・期日の変更)」ができる。達成済み目標は履歴として一覧表示。
- **カレンダービュー**: 日ごとの実施状況(完了/一部実施/未実施/休養)を色分け表示し、試験日などのバッジも表示。
- **週間/月間/年間の振り返り**: 部位別・ラン種類別・科目別の内訳をスコアとグラフ(Chart.js)で表示。
- **AIコーチ(実験的機能)**: 記録データをもとに、今日のトレーニングプランの理由付け・勉強メニュー提案・食事提案を生成。「AIプロンプトをコピーして外部のAIチャットに貼り付ける」フォールバック経路も用意(詳細は[7. 工夫した点]参照)。
- **スキップ時のリカバリー提案**: 「今日は無理」を選んだ際に、疲労・痛みなどの理由を記録した上で、直近の完全休養日への振替候補を自動提案。

## 4. デモ

screenshots / GIF をここに追加してください(置き場所: [`docs/screenshots/`](./docs/screenshots/)。推奨ファイル名は同フォルダの README を参照)。

```markdown
![ホーム画面](docs/screenshots/home.png)
![目標タブ](docs/screenshots/goals.png)
```

【要確認:実機・実ブラウザで撮影したスクリーンショットをここに差し込んでください】

## 5. システム構成

バックエンドを持たない、完全クライアントサイドの単一ページアプリです。データはブラウザの `localStorage`、またはホスト環境(Claude Artifact)が提供する簡易データストアに保存されます。

```mermaid
flowchart TB
    subgraph Browser["ブラウザ (クライアントのみ)"]
        UI["index.html\n(UIマークアップ)"]
        CSS["assets/css/style.css\nデザインシステム(CSSカスタムプロパティ)"]
        APP["assets/js/app.js\n状態管理 + レンダリング + 画面ロジック"]
        STATE["state (アプリ内メモリ)\nprofile / workouts / runs / meals / goals"]
    end

    subgraph Persist["データ永続化(二重実装)"]
        LS["localStorage\n(このリポジトリ版・単体起動時)"]
        DB["window.claude.use('db')\n(Claude Artifact上で動かす場合:\n端末をまたいだ同期)"]
    end

    subgraph AI["AIコーチ機能(オプション)"]
        SAMPLE["window.claude.use('sample')\n(Claude Artifact上で動かす場合)"]
        FALLBACK["AIプロンプトをコピーして\n外部のAIチャットに貼り付け\n(どの環境でも使えるフォールバック)"]
    end

    CDN1["CDN: Chart.js 4.x\n(グラフ描画)"]
    CDN2["CDN: Google Fonts\n(Oswald / Noto Sans JP / JetBrains Mono)"]

    UI --> APP
    CSS --> UI
    APP <--> STATE
    STATE <--> LS
    STATE -. 利用可能な場合のみ .-> DB
    APP -. 利用可能な場合のみ .-> SAMPLE
    APP --> FALLBACK
    APP --> CDN1
    UI --> CDN2
```

**ポイント**: `window.claude` はClaude Artifact(このアプリが元々ホストされていた環境)が提供するランタイムAPIで、独自のバックエンドAPIキーではありません。このGitHubリポジトリ単体(素のブラウザ)で開いた場合、`window.claude` は存在しないため、データ保存は自動的に `localStorage` にフォールバックし、AIコーチ機能は動作しません(ボタンを押しても応答が得られません)。この仕様は [9. セットアップと実行方法](#9-セットアップと実行方法) にも明記しています。

## 6. 使用技術とその選定理由

| 技術 | 用途 | 選定理由 |
|---|---|---|
| **Vanilla JavaScript(フレームワーク不使用)** | 画面全体のロジック・状態管理 | ビルドステップなしで即座に動かせること、1人のユーザーが使うスコープの小さいアプリであることから、React等の学習・導入コストに見合わないと判断。その代わり、独自の明示的な再描画モデル(後述)を採用。 |
| **CSS Custom Properties(CSS変数)によるデザインシステム** | カラー・余白・角丸などのトークン管理 | ダークテーマを前提に、Tailwind等を導入せずとも一貫したビジュアルを保てる最小限の仕組みとして採用。 |
| **Chart.js (CDN)** | 週間/月間の内訳グラフ | 軽量でCDN一本で導入でき、要件(棒グラフ・折れ線)に対してオーバースペックにならないため。 |
| **文部科学省 日本食品標準成分表(八訂)** | 食品の栄養データベース | 政府が公開している一次データで出典を明示でき、個人利用の範囲でライセンス上のリスクが低いため(出典: https://fooddb.mext.go.jp/ )。 |
| **Claude Artifact のランタイム機能(`db` / `sample`)** | データ同期・AIコーチ生成 | 独自バックエンドを構築せずに「複数端末での同期」「LLMによる提案生成」を実現するため。このリポジトリ単体ではこれらは利用できず、`localStorage`フォールバックで動作します。 |
| **jsdom(開発依存)** | 自動テスト | ブラウザを起動せずにDOM操作を含むロジックを検証できるため、CIや手元での高速な回帰テストに利用。 |

## 7. 工夫した点・技術的な課題とその解決

- **明示的な再描画モデルと「暗黙のDOM状態」の罠**: このアプリはReact等を使わず、`state` オブジェクトから `render*()` 関数で毎回HTML文字列を組み立て直すシンプルな設計です。開発中、ホーム画面のアコーディオン(`<details>`)の開閉状態をDOM側の属性だけに任せていたところ、別の操作による再描画で開閉状態が勝手にリセットされる不具合に遭遇しました。原因は「アプリのJS側が保持する状態(`homeOpenSection`)」と「実際のDOM属性」が二重管理になっていたことで、対策として開閉状態も必ず`state`側で管理し、毎回の描画でDOM側に明示的に反映する(DOM側の属性変化を信用しない)方針に統一しました。
- **データスキーマ変更の非破壊的マイグレーション**: 当初「試験目標は2枠固定」という設計でしたが、利用を進める中で「件数の上限をなくし、達成/編集を自由に行いたい」という要件に変わりました。この変更を、既存ユーザーの保存済みデータを壊さずに移行するため、`undefined`チェックによる一度きりの冪等なマイグレーション処理を実装し、新旧のデータ構造を安全に橋渡ししています。
- **期分け(ピリオダイゼーション)されたランニング練習の表現**: マラソン本番までの約4か月間、週ごとに目標距離が変化し、かつハーフマラソンや30kmロングランのような「特定の週だけ特別な内容」が挟まる練習計画を、曜日ごとの固定テーブルを複製せずに、日付レンジ+曜日の2軸で解決する関数(`dayPlanFor`)として実装しています。
- **デュアル永続化(Artifact DB / localStorageフォールバック)**: 同じコードベースが「Claude Artifactとして複数端末同期ありで動く」場合と「単体の静的サイトとしてlocalStorageのみで動く」場合の両方に対応できるよう、永続化層を抽象化しました。
- **AI機能のフォールバック設計**: AIコーチ機能がホスト環境(Claude Artifact)に依存するため、その環境がない場合でもアプリの価値が失われないよう、現在の記録データをテキストプロンプトとして組み立て、外部のAIチャットに手動で貼り付けて使える「プロンプト出力」機能を用意しています。

## 8. 検証・評価

自動テストのフレームワークとしては [jsdom](https://github.com/jsdom/jsdom) を使い、ヘッドレスでDOMを再現した上で実際のアプリコードを実行する形の回帰テストを行っています(`tests/smoke.test.js`、`npm test` で実行可能)。具体的には以下を自動検証しています。

- アプリ初期化時にJavaScript例外が発生しないこと
- 全タブ(ホーム/履歴/PR/週間/目標)を切り替えてもJavaScript例外が発生しないこと
- 公開前に除去した個人情報(開発時のニックネーム)がコードに再混入していないこと(回帰防止)

開発中は、これに加えて Playwright による実ブラウザでの視覚的な確認(日付をモックした上でのスクリーンショット比較)や、本番データストアを直接参照して「保存は成功しているが画面に反映されていない」といった、ロジックは正しいが表示が追いついていない種類の不具合を切り分ける手法も用いました。

【要確認:このリポジトリにはスモークテスト1本のみを同梱しています。開発時に使っていたテストスイート一式(ワークアウト記録・カレンダー・スケジュール入れ替え等、個別機能ごとの詳細なテスト)を追加で含めるかはご判断ください】

## 9. セットアップと実行方法

依存パッケージを使うのは「ローカルサーバーの起動」と「テストの実行」だけで、アプリ本体はビルド不要の素のHTML/CSS/JSです。

```bash
# 1. リポジトリを取得してVS Codeで開く
git clone <このリポジトリのURL>
cd fysiq-coach
code .

# 2. (任意)依存パッケージをインストール
#    - ローカルサーバー起動用の `serve`
#    - テスト実行用の `jsdom`
npm install

# 3a. 最も手軽な方法: index.html をブラウザで直接開く
#     (VS Codeなら index.html を右クリック→「Reveal in Finder/Explorer」→ダブルクリック、
#      または拡張機能「Live Server」の "Open with Live Server" が簡単です)

# 3b. ローカルサーバー経由で開く場合
npm start
# -> http://localhost:5500 をブラウザで開く

# 4. 自動テストの実行
npm test
```

**動作環境についての注意**:

- 本アプリはスマートフォン縦画面(幅480px程度)を基準にデザインされています。ブラウザの開発者ツールでスマートフォン表示に切り替えて確認することを推奨します。
- このリポジトリ単体(Claude Artifact環境の外)で開いた場合、データ保存はブラウザの `localStorage` に自動的にフォールバックします(=この端末にしか保存されず、他の端末とは同期されません)。
- 同様に、AIコーチ機能(今日のプラン理由付け・勉強/食事メニュー提案)は、Claude Artifactのランタイム機能に依存しているため、このリポジトリ単体では応答を生成しません。ボタン自体はクリックできますが、動作しない仕様です。外部LLM APIと接続する形に拡張したい場合は [`.env.example`](./.env.example) を参照してください。

## 10. 今後の改善点

- AIコーチ機能を、Claude Artifact環境に依存しない形(外部LLM APIを直接呼び出す構成)でも動作するように拡張する。
- 開発時に使っていた詳細なテストスイート(個別機能ごとの回帰テスト)をリポジトリに整理して追加する。
- PWA化(マニフェスト・Service Worker)して、オフラインでも安定して使える&ホーム画面に追加できるようにする。
- 現状日本語固定のUIテキストを多言語対応(i18n)する。
- アクセシビリティ(スクリーンリーダー対応、キーボード操作)の見直し。
- 単一の `app.js`(約4,400行)を機能単位のモジュールに分割し、保守性を高める。

## ライセンスについて

このリポジトリにはまだライセンスファイルを含めていません。公開にあたっては、以下のような選択肢からご判断ください。

- **MIT License**: 改変・再配布・商用利用を広く許可する、最も一般的なオープンソースライセンス。
- **Apache License 2.0**: MITに近いが、特許に関する明示的な条項を含む。
- **All rights reserved(ライセンスファイルなし)**: ポートフォリオとして「コードを見てもらう」ことが目的で、第三者による再利用を想定しない場合。

---

## English Summary

**FYSIQ COACH** is a personal, mobile-first fitness and life-coaching web app that unifies strength training, marathon running, nutrition tracking, and exam-study goals into a single dashboard. Built as a dependency-free, client-side single-page app (vanilla JavaScript, no framework, no build step), it was originally hosted as a Claude Artifact and uses that platform's runtime capabilities for optional cross-device data sync and AI-generated daily coaching suggestions, with a `localStorage` fallback so the same codebase also runs as a fully static site with no backend at all. Notable engineering points include a from-scratch, explicit re-render architecture (state drives every DOM rebuild, avoiding implicit/stale native DOM state), a lossless schema migration for an evolving "goals" data model, a date-range-driven periodized training schedule generator for marathon prep, and a dual persistence strategy that keeps the app fully functional offline. The repository includes a jsdom-based smoke test (`npm test`) that exercises every main tab and guards against reintroducing personal data into the published code. Setup requires no build step: clone, optionally `npm install` for a local dev server and test runner, and open `index.html` directly in a browser.
