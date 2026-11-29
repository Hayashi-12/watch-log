// ============================================
// tmdb.ts - TMDB API との通信をまとめたモジュール
//
// 【解説】なぜ1ファイルにまとめるのか
// 以前は API キーや URL を各ページに直接書いていたため、
// 変更するときに複数ファイルを直す必要がありました。
// 通信処理をここに集約することで、
// ・設定の変更が1か所で済む
// ・ページ側は「何を取得するか」だけに集中できる
// というメリットがあります。
//
// 【解説】API キーを環境変数で管理する
// API キーはソースコードに書かず、.env.local ファイルに
//   VITE_TMDB_API_KEY=あなたのキー
// と書いておき、import.meta.env から読み込みます。
// .env.local は .gitignore 対象なので GitHub には公開されません。
// ※Vite では「VITE_」で始まる変数だけがブラウザ側のコードで使えます。
// ※静的サイトなのでビルド後の JS にはキーが含まれます。
//   TMDB の v3 キーは閲覧用途のため、この運用で問題ありません。
// ============================================

import type { MediaType, SearchResult, TitleDetail } from '../types';
// ↑ import type: 型だけを読み込む書き方（実行時のコードには含まれない）

const BASE_URL = 'https://api.themoviedb.org/3';

// 画像のURL（サイズごと）
export const IMG_URL = 'https://image.tmdb.org/t/p/w300';
export const IMG_URL_SMALL = 'https://image.tmdb.org/t/p/w200';
export const IMG_URL_BACKDROP = 'https://image.tmdb.org/t/p/w1280';

// ------------------------------------------
// 共通の fetch 処理
//
// 【解説】response.ok のチェック
// fetch は 404 や 401 などのエラーでも「失敗」にはならず、
// 普通にレスポンスが返ってきます（失敗するのは通信自体ができない時だけ）。
// そのため response.ok（ステータスが 200〜299 なら true）を確認し、
// エラーなら throw して呼び出し側の catch に任せます。
// ------------------------------------------
// 【解説】ジェネリクス <T>
// request<SearchResponse>(...) のように呼ぶと、戻り値が SearchResponse 型になる。
// 「どんな形のデータが返ってくるか」を呼び出し側で指定できる仕組みです。
async function request<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
  // ↑ 関数の中で読むことで、テスト時にキーを差し替えられる
  if (!API_KEY) {
    throw new Error('TMDB の API キーが設定されていません（.env.local を確認してください）');
  }

  const query = new URLSearchParams({
    api_key: API_KEY,
    language: 'ja-JP',
    ...params,
  });
  // ↑ URLSearchParams: オブジェクトから「?a=1&b=2」形式の文字列を作る
  //   日本語などの特殊文字も自動でエンコードしてくれる

  const response = await fetch(`${BASE_URL}${path}?${query}`);

  if (!response.ok) {
    throw new Error(`TMDB API エラー: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

interface SearchResponse {
  results?: SearchResult[];
}

// 映画・ドラマだけに絞り込んだ検索結果の型
export type TitleSearchResult = SearchResult & { media_type: MediaType };

// 映画・TVドラマをまとめて検索（人物などは除外）
export async function searchMulti(keyword: string): Promise<TitleSearchResult[]> {
  const data = await request<SearchResponse>('/search/multi', { query: keyword });
  return (data.results || []).filter(
    // 【解説】型ガード（item is ...）
    // この条件が true なら item は TitleSearchResult だと TypeScript に伝える
    (item): item is TitleSearchResult => item.media_type === 'movie' || item.media_type === 'tv'
  );
}

// 作品の詳細を取得（type: 'movie' または 'tv'）
export function fetchDetail(type: MediaType, id: string | number): Promise<TitleDetail> {
  return request<TitleDetail>(`/${type}/${id}`);
}
