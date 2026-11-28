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
npm run build    # dist/ に出力
npm run lint     # ESLint
npm run deploy   # build → gh-pages ブランチへ公開（GitHub Pages）
```

テストは未導入。

## 技術スタック

React 19 / React Router 7 / Recharts 3 / Vite 8 / ESLint 10（すべて JavaScript、TypeScript は未使用）

## 構成

```
src/
├── main.jsx                 # エントリーポイント
├── App.jsx                  # ルーティング・ヘッダー。検索状態をここで保持（リフトアップ）
├── App.css                  # アプリ全体のスタイル（CSS変数でテーマ定義）
├── api/
│   └── tmdb.js              # TMDB API 通信（APIキーは環境変数から）
└── components/
    ├── SearchPage.jsx       # TMDB /search/multi で検索（movie と tv のみ表示）
    ├── DetailPage.jsx       # /{type}/{id} で詳細取得。観た/観たい・星評価・感想・タグの保存
    ├── MyListPage.jsx       # 「観た」「観たい」タブ。保存日の新しい順
    └── StatsPage.jsx        # ジャンル別円グラフ・評価分布棒グラフ（Recharts）
```

ルート（`BrowserRouter basename="/watch-log"`）:
`/` 検索 ・ `/mylist` マイリスト ・ `/detail/:type/:id`（type は `movie` | `tv`）・ `/stats` 統計

`vite.config.js` の `base: '/watch-log/'` と `basename` は GitHub Pages のパスに合わせているので、変更する場合は両方そろえること。

## データ

- LocalStorage キー: `watchlog_movies`（作品オブジェクトの配列、JSON）
- 1件の形:
  ```js
  { id, media_type, title, poster_path, release_date, vote_average,
    genres: string[], overview,
    status: 'watched' | 'watchlist',
    rating: 0-5, review: string, tags: string[],
    savedAt: ISO文字列 }
  ```
- 作品は `id` + `media_type` の組で照合する（TMDB は movie と tv で ID が別採番）。`media_type` が無い古いデータは `'movie'` とみなす。
- 既存ユーザーのデータが LocalStorage に残っているため、形を変えるときは古いデータでも壊れないようにする（後方互換 or 移行処理）。

## 外部API

- TMDB v3。通信はすべて `src/api/tmdb.js` に集約（`searchMulti` / `fetchDetail` / `IMG_URL` / `IMG_URL_SMALL`）。ページから直接 fetch しない。
- API キーは `.env.local` の `VITE_TMDB_API_KEY`（Git 管理外）。`.env.example` が雛形。ビルド・デプロイ時にもこのファイルが必要。
- `language=ja-JP` を付けて日本語で取得。`response.ok` を確認し、エラー時は throw する。

## コーディング規約

- 各ファイル先頭とコード中に、学習用の日本語「【解説】」コメントがある。既存のスタイルに合わせ、コメントは日本語で書く。
- 関数コンポーネント + Hooks。状態管理ライブラリは使っていない。
- スタイルは `App.css` のクラスを使う。一部インラインスタイルあり。

## 把握している課題（アップデート候補）

- **lint エラー（既存）**: MyListPage / StatsPage で「effect 内で同期的に setState」のエラー（計2件）。
- **GitHub Pages の SPA リロード問題**: `404.html` のフォールバックが無いため、`/detail/...` などを直接開く／リロードすると 404 になる可能性あり。
- **未使用ファイル**: `src/index.css`（どこからも import されていない）、`src/assets/` の Vite テンプレート素材。
- `MyListPage` のタブ件数表示でレンダーごとに LocalStorage を読み直している。

## README

`README.md` はポートフォリオ用の紹介文（日本語）。機能を追加・変更したら README の「主な機能」「使用技術」「ファイル構成」も更新する。スクリーンショットは `images/`。
