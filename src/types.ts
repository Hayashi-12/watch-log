// ============================================
// types.ts - アプリ全体で使う「型」の定義
//
// 【解説】型（type）とは
// 「このデータはどんな形をしているか」を書いておくものです。
// 例えば WatchItem 型の変数に rating: '5'（文字列）を入れたり、
// item.raiting と打ち間違えたりすると、実行する前にエラーで教えてくれます。
//
// データの形をこの1ファイルにまとめておくことで、
// 「保存データの項目を増やしたいときにどこを直せばいいか」も分かりやすくなります。
// ============================================

// 【解説】ユニオン型
// 'movie' | 'tv' は「'movie' か 'tv' のどちらかの文字列だけ」という意味。
// これ以外の文字列（'person' や打ち間違いの 'moive'）はエラーになります。
export type MediaType = 'movie' | 'tv';

// 記録の状態（観た / 観たい）
export type WatchStatus = 'watched' | 'watchlist';

// ------------------------------------------
// LocalStorage に保存する1作品分の記録
// ------------------------------------------
export interface WatchItem {
  id: number;
  // 【解説】? を付けた項目は「無いこともある」（省略可能）
  // TV対応前に保存した古いデータには media_type が無いため ? を付けている
  media_type?: MediaType;
  title: string;
  poster_path?: string | null;
  release_date?: string;
  vote_average?: number;
  genres?: string[];
  overview?: string;
  status: WatchStatus;
  rating: number; // 0（未評価）〜 5
  review: string;
  tags: string[];
  savedAt?: string; // ISO 形式の日時
}

// ------------------------------------------
// TMDB API のレスポンス（アプリで使う項目だけ）
// ------------------------------------------

// 検索結果の1件（/search/multi）
export interface SearchResult {
  id: number;
  media_type: MediaType | 'person';
  title?: string; // 映画のタイトル
  name?: string; // ドラマのタイトル
  original_title?: string; // 映画の原題（英語など）
  original_name?: string; // ドラマの原題
  popularity?: number; // TMDB の人気度
  poster_path?: string | null;
  release_date?: string; // 映画の公開日
  first_air_date?: string; // ドラマの放送開始日
  vote_average?: number;
}

// 作品の詳細（/movie/{id}・/tv/{id}）
export interface TitleDetail {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genres?: { id: number; name: string }[];
  overview?: string;
  backdrop_path?: string | null; // 横長の背景画像
  runtime?: number; // 映画の上映時間（分）
  number_of_seasons?: number; // ドラマのシーズン数
}
