# CLAUDE.md

WatchLog — 映画・TVドラマの視聴記録＆レビュー管理アプリ（ポートフォリオ2作目）。
TMDB API で作品を検索し、評価・感想・タグを LocalStorage に保存する。バックエンドなし。

- 公開URL: https://hayashi-12.github.io/watch-log/
- リポジトリ: https://github.com/Hayashi-12/watch-log （ブランチ: `main`）

## コマンド

```bash
npm install
cp .env.example .env.local   # 初回のみ。VITE_TMDB_API_KEY に TMDB のキーを書く
npm run dev      # http://localhost:5173/watch-log/
npm run build    # dist/ に出力（postbuild で 404.html も生成）
npm run typecheck  # tsc による型チェック（エラー0件を維持する）
npm run lint     # ESLint（エラー0件を維持する）
npm test         # Vitest（1回実行）。npm run test:watch で監視モード
```

テストは Vitest + React Testing Library（環境は jsdom、設定は `vite.config.ts` の `test`、共通設定は `src/test/setup.ts`）。
テストファイルは対象の隣に `*.test.ts(x)` で置く。TMDB 通信は `vi.stubGlobal('fetch')` または `vi.mock('../api/tmdb')` でモックし、実 API は叩かない。
GitHub Actions（`.github/workflows/ci.yml`）で push / PR ごとに typecheck・lint・test・build を実行し、`main` への push ではチェック通過後に GitHub Pages へ自動デプロイする（手動デプロイは廃止）。
本番ビルドの API キーはリポジトリの Secrets `VITE_TMDB_API_KEY` から渡す。

## 技術スタック

TypeScript 6（strict）/ React 19 / React Router 7 / Recharts 3 / Vite 8 / ESLint 10 + typescript-eslint / Vitest

※ TypeScript 7 は typescript-eslint が未対応のため 6.0 系に固定している（`~6.0`）。

## 構成

```
src/
├── main.tsx                 # エントリーポイント
├── types.ts                 # 保存データ（WatchItem）・TMDB レスポンスの型定義
├── App.tsx                  # ルーティング・ヘッダー。検索状態をここで保持（リフトアップ）。StatsPage は React.lazy で遅延読み込み
├── App.css                  # アプリ全体のスタイル（CSS変数でテーマ定義）
├── api/
│   └── tmdb.ts              # TMDB API 通信（APIキーは環境変数から）
├── utils/
│   ├── storage.ts           # LocalStorage の読み書き・作品の照合（loadItems / saveItems / isSameItem / findSavedItem）
│   ├── listOptions.ts       # マイリストの並び替え・絞り込み（sortItems / filterItems / collectTags）
│   ├── searchText.ts        # 検索の表記ゆれ対策（正規化・言い換え・近さの計算）
│   └── backup.ts            # バックアップ JSON の作成・検証・統合（createBackup / parseBackup / mergeItems）
└── components/
    ├── SearchPage.tsx       # 検索。入力中の候補（combobox、デバウンス 250ms）と結果のグリッド
    ├── DetailPage.tsx       # /{type}/{id} で詳細取得。観た/観たい・星評価・感想・タグの保存
    ├── MyListPage.tsx       # 「観た」「観たい」タブ。並び替え・種類/タグでの絞り込み
    ├── BackupSection.tsx    # マイリスト下部のバックアップ（書き出し・読み込み）
    └── StatsPage.tsx        # ジャンル別円グラフ・評価分布棒グラフ（Recharts）
```

ルート（`BrowserRouter basename="/watch-log"`）:
`/` 検索 ・ `/mylist` マイリスト ・ `/detail/:type/:id`（type は `movie` | `tv`）・ `/stats` 統計

`vite.config.ts` の `base: '/watch-log/'` と `basename` は GitHub Pages のパスに合わせているので、変更する場合は両方そろえること。
GitHub Pages で直接URLを開いたときのために、ビルド後に `dist/index.html` を `dist/404.html` にコピーしている（`package.json` の `postbuild`）。

## データ

- LocalStorage キー: `watchlog_movies`（作品オブジェクトの配列、JSON）。読み書きは必ず `src/utils/storage.ts` 経由で行う。
- 1件の形:
  ```js
  { id, media_type, title, poster_path, release_date, vote_average,
    genres: string[], overview,
    status: 'watched' | 'watchlist',
    rating: 0-5, review: string, tags: string[],
    savedAt: ISO文字列 }
  ```
- 作品は `id` + `media_type` の組で照合する（TMDB は movie と tv で ID が別採番）。`media_type` が無い古いデータは `'movie'` とみなす。
- バックアップの読み込みでは `parseBackup` で1件ずつ検証・補完してから保存する（不正なデータは保存しない）。
- 既存ユーザーのデータが LocalStorage に残っているため、形を変えるときは古いデータでも壊れないようにする（後方互換 or 移行処理）。

## 外部API

- TMDB v3。通信はすべて `src/api/tmdb.ts` に集約（`searchTitles` / `searchMulti` / `fetchDetail` / `IMG_URL*`）。ページから直接 fetch しない。
- 画面からの検索は `searchTitles` を使う（表記ゆれ対応・キャッシュあり）。`searchMulti` は TMDB への1回の問い合わせ。
- TMDB の検索は区切り（・）が完全一致しないとヒットせず、ひらがな（読みがな）にも対応していない。そのため `src/utils/searchText.ts` で入力を言い換えて複数回検索し、`rankByRelevance` で近い順 → 人気順に並べている。ひらがなから漢字タイトル（なみだのじょおう → 涙の女王）は TMDB にデータが無く対応不可。
- API キーは `.env.local` の `VITE_TMDB_API_KEY`（Git 管理外）。`.env.example` が雛形。ローカルのビルドにも必要。本番は Secrets から渡される。
- `language=ja-JP` を付けて日本語で取得。`response.ok` を確認し、エラー時は throw する。

## デザイン（iOS 風 UI）

- 色・角丸・影・イージングは `src/App.css` の `:root` のデザイントークン（`--bg` `--surface` `--label` `--label-2` `--tint` `--accent` など）を使う。色を直接書かない。ダークモードは `@media (prefers-color-scheme: dark)` でトークンを上書きしている。
- 新しい色を足すときは、ライト／ダーク両方で背景とのコントラスト比を確認する（本文 4.5:1、アイコン・グラフ 3:1 以上）。
- アイコンは `lucide-react` を使い、絵文字は使わない。装飾アイコンには `aria-hidden="true"`、アイコンだけのボタンには `aria-label` を付ける。
- 共通部品は `src/components/ui/`（PageHeader / EmptyState / Toast / Spinner）。ページは `<div className="page">` で囲む。
- 押せる要素は最低 44px の高さ。押した反応は `.pressable`（scale 0.97）。アニメーションは transform / opacity のみで 300ms 前後、`prefers-reduced-motion` で無効化される。
- 選択状態は `aria-pressed`（トグル）や `role="radio"` + `aria-checked`（星評価）で表し、CSS もその属性で見た目を切り替える。
- グラフ（Recharts）は SVG 属性で色を指定するため CSS 変数が使えない。`useColorScheme()` で `StatsPage` の `CHART_THEME` を切り替える。
- スマホ幅（700px 以下）では上部ナビを隠して下部タブバー（`.tab-bar`）を表示する。

## コーディング規約

- 各ファイル先頭とコード中に、学習用の日本語「【解説】」コメントがある。既存のスタイルに合わせ、コメントは日本語で書く。
- 型は `src/types.ts` に集約する。`any` は使わない（外部から来るデータは `unknown` で受けて検証する）。props は `interface XxxProps` で定義する。
- テスト用の記録は `src/test/factories.ts` の `makeItem()` で作る。
- 関数コンポーネント + Hooks。状態管理ライブラリは使っていない。
- データの加工（並び替え・絞り込み・検証など）は `utils/` の純粋な関数に書き、コンポーネントは表示と操作に集中させる。
- 画面遷移は `useNavigate` を使う（`window.history.back()` は使わない）。「戻る」は `location.key === 'default'`（アプリ内で最初のページ）なら `'/'` へ移動する。
- 初期データの読み込みは `useState(() => loadItems())`（遅延初期化）で行い、effect 内で同期的に setState しない。state から計算できる値は state にしない。
- スタイルは `App.css` のクラスを使う。一部インラインスタイルあり。

## 把握している課題（アップデート候補）

- 現在なし（README の書き直しが次の予定）

## README

`README.md` はポートフォリオ用の紹介文（日本語）。機能を追加・変更したら README の「主な機能」「使用技術」「ファイル構成」も更新する。スクリーンショットは `images/`。
