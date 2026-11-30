# 🎬 WatchLog

映画・TVドラマの視聴記録＆レビュー管理アプリ

[![CI/CD](https://github.com/Hayashi-12/watch-log/actions/workflows/ci.yml/badge.svg)](https://github.com/Hayashi-12/watch-log/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)

🔗 **Demo**：https://hayashi-12.github.io/watch-log/

🔗 **GitHub**：https://github.com/Hayashi-12/watch-log

## 📸 アプリ画面

| 検索 | 作品詳細・レビュー |
|---|---|
| ![検索画面](images/search.png) | ![詳細画面](images/detail.png) |
| **マイリスト** | **視聴統計** |
| ![マイリスト](images/mylist.png) | ![統計画面](images/stats.png) |

### iPhone での表示（ライト／ダークモード）

端末の設定に合わせて自動でダークモードに切り替わり、スマホでは画面下のタブバーで移動できます。

<p>
  <img src="images/mobile-light.png" alt="スマホ・ライトモードの作品詳細" width="260" />
  &nbsp;
  <img src="images/mobile-dark.png" alt="スマホ・ダークモードのマイリスト" width="260" />
</p>

---

## 🎬 概要

「WatchLog」は、観た映画やドラマを記録し、評価・感想・タグをつけて管理できるWebアプリです。
TMDB API から作品情報をリアルタイムに取得し、ポスター画像やあらすじを表示。自分だけの視聴ログを作成できます。

---

## 🎯 開発の背景

Netflixで映画を観ることが趣味ですが、「あの映画面白かったっけ？」「前に観たあの作品のタイトルが思い出せない」ということがよくありました。

1作目のポートフォリオ「6th Man」をVanilla JavaScriptで開発した経験を活かし、2作目ではReact + 外部API連携に挑戦。（のちに TypeScript へ移行）技術的なステップアップと、自分が本当に使いたいアプリの開発を両立しました。

さらに公開から約半年後、自分のコードを見直して**不具合の修正・設計の改善・テストとCIの導入**を行いました（→ [改善の記録](#-改善の記録v11)）。

---

## ✨ 主な機能

### 🔍 作品検索
タイトルを入力すると、TMDB API から映画とTVドラマをまとめて検索し、ポスター・公開年・評価を一覧表示します。詳細ページから戻っても検索結果は保持されます。
- **入力中の候補表示**：2文字以上入力すると候補を表示。↑↓キーで選んで Enter で開けます
- **表記ゆれに強い検索**：「ストレンジャーシングス」（中黒なし）、「イカ・ゲーム」（余分な中黒）、「すとれんじゃー」（ひらがな）、「ﾍﾟｰﾊﾟｰﾊｳｽ」（半角）でも目的の作品が見つかります

### 📝 作品詳細・レビュー
作品ごとに「観た」「観たい」の記録、5段階の星評価、感想テキスト、自由なタグ（「泣ける」「一気見した」など）を保存できます。あとから編集・削除も可能です（CRUD操作）。

### 📋 マイリスト
「観た」「観たい」の2つのタブで記録を管理し、タップすると詳細ページに遷移します。
- **並び替え**：保存日・評価・公開日・タイトルの順に並び替え
- **絞り込み**：映画／ドラマの種類や、自分で付けたタグで絞り込み

### 💾 データのバックアップ
記録をJSONファイルに書き出し、あとから読み込んで復元できます。LocalStorage は「そのブラウザ」にしか保存されないため、別の端末への移行やデータ消失への備えとして用意しました。読み込むファイルは1件ずつ形式をチェックし、壊れたデータが混ざっていてもアプリが動かなくならないようにしています。

### 📊 視聴統計ダッシュボード
視聴作品数・平均評価・レビュー数を集計し、ジャンル別の視聴数と評価の分布を棒グラフで可視化します。

---

## 🛠 使用技術

| 分類 | 技術 | 用途 |
|---|---|---|
| 言語 | TypeScript 6 | 型によるバグの早期発見（strict モード） |
| フロントエンド | React 19 | コンポーネントベースのUI構築 |
| | lucide-react | SF Symbols 風の線のアイコン |
| | React Router 7 | 検索 → 詳細 → マイリストのページ遷移（SPA） |
| | Recharts | ジャンル別・評価分布の棒グラフ |
| データ | TMDB API | 映画・ドラマ情報の取得（fetch + async/await） |
| | LocalStorage | 視聴記録・レビューの保存（JSON形式） |
| テスト | Vitest / React Testing Library | ロジック・画面操作の自動テスト |
| 開発環境 | Vite 8 / ESLint | 開発サーバー・ビルド・静的解析 |
| CI/CD・公開 | GitHub Actions / GitHub Pages | push ごとの自動チェックと自動デプロイ |

---

## 💡 工夫した点

### iPhone アプリのような UI
「いかにも AI が作った」見た目（絵文字のアイコン、どこも同じカード、動きのない画面）を避け、iOS のデザインに沿って作り直しました。
- **Large Title・すりガラスのナビゲーションバー・下部タブバー**など、iPhone で見慣れた画面構成
- 端末の設定に合わせた**ライト／ダークモード**。色はすべて背景とのコントラスト比を計算して決定（本文 4.5:1 以上）
- 押すと少し縮むボタン、星をタップしたときのバネのような動きなど、**手触りのあるアニメーション**。OS の「視差効果を減らす」設定にも対応
- 星評価は `role="radiogroup"`、記録ボタンは `aria-pressed` を使い、**読み上げソフトでも状態が伝わる**ように
- タグ入力は**日本語の変換中に押した Enter でタグが追加されない**ように対応

### TypeScript による型安全な設計
保存データ・API レスポンスの形を `types.ts` に型として定義し、`strict` モードで型チェックしています。
- 「映画 or ドラマ」を `'movie' | 'tv'` という型にし、それ以外の値が入らないように
- URL から受け取った値は型を確かめてから使い、`/detail/abc/1` のような不正な URL でも正しく「見つかりません」と表示
- バックアップから読み込むデータは `unknown` 型で受け取り、1件ずつ検証してから使う（`any` は使わない）

### 役割ごとに分けた設計
画面（`components/`）、API通信（`api/tmdb.ts`）、データ保存（`utils/storage.ts`）を分離しました。画面のコンポーネントは「何を表示するか」に集中でき、APIキーの変更や保存形式の変更も1か所の修正で済みます。

### 外部APIとの非同期通信
async/await でデータを取得し、通信中はスピナーを表示。`response.ok` でHTTPエラーも検知し、作品が取得できない場合はメッセージを表示します。作品を素早く切り替えたときに古い通信結果で画面が上書きされないよう、`useEffect` のクリーンアップで対策しています。

### 状態のリフトアップ
検索キーワードと結果を親コンポーネント（`App.tsx`）で管理し、詳細ページから戻っても検索結果が消えないようにしました。

### 表示速度への配慮
サイズの大きいグラフライブラリを使う統計ページは `React.lazy` で必要なときだけ読み込むようにし、初回に読み込む JavaScript を **約60%削減**（導入時の計測で 595 kB → 243 kB）しました。

### 表記ゆれに強い検索
TMDB の検索は「ストレンジャーシングス」のように区切り（・）が正式名と違うだけでヒットしません。そこで、入力を複数の書き方に言い換えて同時に検索し、結果を「入力にどれだけ近いか」で並べ替えています。
1. 全角半角をそろえ、ひらがなをカタカナに変換。中黒を「取る」「空白にする」などの言い換えで同時に検索（`Promise.all`）
2. 近い作品が見つからなければ「ー」の後ろで区切る（ストレンジャー｜シングス）、前半だけで探す（トップガン…）などで再検索
3. 2文字ずつの一致率（バイグラム Dice 係数）で近さを計算し、近い順 → 人気順に並べる

入力中の候補表示では、入力が止まるまで待つ**デバウンス**と、同じキーワードの結果を覚えておく**キャッシュ**で通信回数を抑えています。

### ロジックと画面の分離
並び替え・絞り込み・バックアップの処理は、画面から独立した「純粋な関数」（`utils/`）として書きました。画面を表示しなくてもテストで確認でき、表示の変更がロジックに影響しにくい構成です。

### 細部のUX
保存完了時のトースト通知、ページ遷移時のフェードインアニメーション、データが無いときの案内表示など、使っていて迷わないUIを意識しました。

---

## 🔧 改善の記録（v1.1）

公開から約半年後（2026年11月）、自分のコードを読み直して以下の改善を行いました。

| 種類 | 内容 |
|---|---|
| 🐛 不具合修正 | 映画とTVドラマでIDが同じ場合に、記録が混ざって上書きされる問題を修正 |
| 🐛 不具合修正 | GitHub Pages で詳細ページなどを再読み込みすると 404 になる問題を修正 |
| 🐛 不具合修正 | 作品を切り替えたときにデータが正しく読み込み直されない問題を修正（`useEffect` の依存配列） |
| ♻️ リファクタリング | 3ファイルに重複していた API キー・通信処理を共通モジュールに集約し、キーを環境変数へ移動 |
| ♻️ リファクタリング | LocalStorage の読み書きを共通化し、壊れたデータでもアプリが落ちないように |
| ✨ 機能追加 | マイリストの並び替え・絞り込み、記録のバックアップ（JSON の書き出し・読み込み）を追加 |
| ⚡ パフォーマンス | 統計ページの遅延読み込みで初回読み込みサイズを削減 |
| 🐛 不具合修正 | 共有されたURLから詳細ページを開いたとき、「戻る」ボタンでアプリの外に出てしまう問題を修正 |
| ✅ 品質 | ESLint のエラー・警告（計5件）を0件に。テストと GitHub Actions による CI を導入 |
| 🚀 CI/CD | 手作業だったデプロイを自動化。main に push するとテスト通過後に自動で公開 |
| 🔍 検索の改善 | 入力中の候補表示（キーボード操作・読み上げ対応）と、表記ゆれ（中黒・ひらがな・半角）に強い検索を追加 |
| 🎨 デザイン刷新 | iOS 風 UI に作り直し（ライト／ダークモード、下部タブバー、アイコン、アニメーション、アクセシビリティ） |
| 🔷 TypeScript 移行 | 全ファイルを TypeScript（strict モード）に移行し、CI に型チェックを追加 |
| 🔒 保守 | 依存パッケージを更新し、`npm audit` の脆弱性警告を0件に |

### 特に学びが大きかった不具合：映画とドラマのID重複

TMDB では映画とTVドラマのIDが**別々に採番**されているため、同じIDの映画とドラマが存在します。当初は保存データを `id` だけで照合していたため、ある映画を記録すると、同じIDのドラマの記録が上書きされてしまう状態でした。

```ts
// 修正前：id だけで照合
saved.find((m) => String(m.id) === String(id));

// 修正後：id と media_type（movie / tv）の組で照合
export function isSameItem(item: WatchItem, id: string | number, type: MediaType): boolean {
  return String(item.id) === String(id) && (item.media_type || 'movie') === type;
}
```

TVドラマに対応する前に保存されたデータには `media_type` が無いため、それらは「映画」とみなすことで**既存ユーザーのデータを壊さずに**修正しました。
あわせてこの不具合を再現するテストを書き、修正前のコードではテストが失敗することを確認した上で、再発を防げるようにしています。

---

## ✅ テスト

Vitest と React Testing Library で、ロジックと画面操作の両方をテストしています（87件）。API通信はモック（偽物）に差し替え、ネットワークに依存せず実行できます。

| テスト対象 | 主な確認内容 |
|---|---|
| `utils/storage` | 保存・読み込み、壊れたデータへの対応、映画/ドラマの照合 |
| `utils/listOptions` | 4種類の並び替え、種類・タグでの絞り込み |
| `utils/backup` | 書き出し・読み込み、不正なファイルやデータの扱い、既存の記録との統合 |
| `api/tmdb` | 検索結果の絞り込み、リクエストURL、HTTPエラー時の例外、言い換え検索・キャッシュ |
| `utils/searchText` | 表記ゆれの正規化、言い換えパターン、近さの計算と並べ替え |
| `SearchPage` | 入力中の候補表示、キーボード操作（↑↓・Enter・Esc）、検索結果の表示 |
| `MyListPage` | 件数表示、タブ切り替え、並び替え・絞り込みの操作、バックアップの書き出し・読み込み |
| `DetailPage` | 「観た」の保存、星評価・感想の保存、ID重複時に記録が混ざらないこと、「戻る」ボタンの遷移先 |

```bash
npm test            # テストを実行
npm run test:watch  # ファイル変更を監視して自動実行
```

## 🚀 CI/CD

GitHub Actions で、チェックから公開までを自動化しています。

```
push / プルリクエスト ──▶ 型チェック ──▶ lint ──▶ テスト ──▶ ビルド
                                                             │
                                            （main ブランチのみ）▼
                                                     GitHub Pages に自動公開
```

- プルリクエストでは **型チェック・lint・テスト・ビルド** だけを実行し、問題があればマージ前に気づけます。
- `main` に push すると、チェックがすべて通った場合だけ GitHub Pages に公開されます。テストが失敗したコードは公開されません。
- TMDB の API キーは GitHub の Secrets で管理し、リポジトリには含めていません。

---

## 📁 ファイル構成

```
watch-log/
├── .github/workflows/ci.yml   # CI/CD（型チェック・lint・テスト・ビルド・自動公開）
├── src/
│   ├── App.tsx                # ルーティングとレイアウト
│   ├── App.css                # 全体のスタイル
│   ├── main.tsx               # エントリーポイント
│   ├── types.ts               # 保存データ・API レスポンスの型定義
│   ├── api/
│   │   └── tmdb.ts            # TMDB API 通信
│   ├── utils/
│   │   ├── storage.ts         # LocalStorage の読み書き・作品の照合
│   │   ├── listOptions.ts     # マイリストの並び替え・絞り込み
│   │   ├── searchText.ts      # 表記ゆれに強い検索のための文字処理
│   │   └── backup.ts          # バックアップの書き出し・読み込み
│   ├── components/
│   │   ├── SearchPage.tsx     # 作品検索
│   │   ├── DetailPage.tsx     # 作品詳細・レビュー（CRUD）
│   │   ├── MyListPage.tsx     # マイリスト（タブ・並び替え・絞り込み）
│   │   ├── BackupSection.tsx  # バックアップの操作画面
│   │   ├── StatsPage.tsx      # 統計ダッシュボード（グラフ）
│   │   └── ui/                # 共通部品（見出し・空の状態・トーストなど）
│   ├── hooks/
│   │   └── useColorScheme.ts  # ライト／ダークモードの判定
│   └── test/
│       ├── setup.ts           # テストの共通設定
│       └── factories.ts       # テスト用データを作る関数
├── .env.example               # 環境変数のサンプル
├── index.html
├── tsconfig.json              # TypeScript の設定
├── vite.config.ts
└── package.json
```

※ テストファイル（`*.test.ts` / `*.test.tsx`）は、対象ファイルと同じフォルダに置いています。

---

## 🚀 ローカルでの実行方法

### 1. インストール

```bash
git clone https://github.com/Hayashi-12/watch-log.git
cd watch-log
npm install
```

### 2. TMDB API キーの設定

[TMDB](https://www.themoviedb.org/) でアカウントを作成し、[API設定ページ](https://www.themoviedb.org/settings/api)で API キー（v3）を取得します。
`.env.example` をコピーして `.env.local` を作り、キーを書き込んでください。

```bash
cp .env.example .env.local
```

```
VITE_TMDB_API_KEY=取得したAPIキー
```

### 3. 起動

```bash
npm run dev
```

ブラウザで `http://localhost:5173/watch-log/` を開くとアプリが起動します。

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバーを起動 |
| `npm test` | テストを実行 |
| `npm run typecheck` | TypeScript の型チェック |
| `npm run lint` | ESLint で静的解析 |
| `npm run build` | 本番用にビルド |

※ 公開は GitHub Actions が自動で行うため、手動のデプロイコマンドはありません。

---

## 📌 ポートフォリオとしての位置づけ

| | 1作目：6th Man | 2作目：WatchLog |
|---|---|---|
| 言語 | JavaScript | TypeScript（strict モード） |
| 構成 | Vanilla JS（1ファイル） | React（画面・API・データ層に分割） |
| データ | 自前で定義 | 外部API（TMDB） |
| 画面遷移 | JSで表示切替 | React Router（SPA） |
| グラフ | Chart.js | Recharts |
| テスト | なし | Vitest + React Testing Library（87件） |
| 公開 | GitHub Pages（静的） | GitHub Actions による CI/CD で自動公開 |

1作目でHTML/CSS/JavaScriptの基礎を固め、2作目でReact・TypeScript・外部API連携・コンポーネント設計に挑戦しました。
さらに2作目を公開後に見直すことで、「作って終わり」ではなく**不具合を見つけて直し、テストで品質を守る**という開発の流れを経験しました。

---

## 🙏 クレジット

作品データ・画像は [TMDB（The Movie Database）](https://www.themoviedb.org/) の API を利用しています。
This product uses the TMDB API but is not endorsed or certified by TMDB.
