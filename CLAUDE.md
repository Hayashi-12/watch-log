# CLAUDE.md

WatchLog — 映画・TVドラマの視聴記録＆レビュー管理アプリ（ポートフォリオ2作目）。
TMDB API で作品を検索し、評価・感想・タグを LocalStorage に保存する。バックエンドなし。

- 公開URL: https://hayashi-12.github.io/watch-log/
- リポジトリ: https://github.com/Hayashi-12/watch-log （ブランチ: `main`）

## コマンド

```bash
npm install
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

- TMDB v3。`language=ja-JP` を付けて日本語で取得。
- 画像: `https://image.tmdb.org/t/p/w300`（一覧は w200）
- API キー・BASE_URL・IMG_URL が各コンポーネントに直書きで重複している（SearchPage / DetailPage / MyListPage）。

## コーディング規約

- 各ファイル先頭とコード中に、学習用の日本語「【解説】」コメントがある。既存のスタイルに合わせ、コメントは日本語で書く。
- 関数コンポーネント + Hooks。状態管理ライブラリは使っていない。
- スタイルは `App.css` のクラスを使う。一部インラインスタイルあり。

## 把握している課題（アップデート候補）

- **useEffect の依存配列**: `DetailPage` の依存が `[id]` のみで `type` が入っていない。
- **lint エラー（既存）**: `npm run lint` で4件のエラー・1件の警告。DetailPage（未使用の `navigate`、`loadSavedData` の宣言前の参照）、MyListPage / StatsPage（effect 内で同期的に setState）。
- **API キー直書き**: ソースに埋め込み・3ファイルに重複。共通モジュール化や `.env`（`VITE_` 変数）化を検討。※静的サイトなのでビルド後も公開される点は変わらない。
- **GitHub Pages の SPA リロード問題**: `404.html` のフォールバックが無いため、`/detail/...` などを直接開く／リロードすると 404 になる可能性あり。
- **未使用ファイル**: `src/index.css`（どこからも import されていない）、`src/assets/` の Vite テンプレート素材。
- `MyListPage` のタブ件数表示でレンダーごとに LocalStorage を読み直している。
- fetch のエラー時に `response.ok` を確認していない。

## README

`README.md` はポートフォリオ用の紹介文（日本語）。機能を追加・変更したら README の「主な機能」「使用技術」「ファイル構成」も更新する。スクリーンショットは `images/`。
