// ============================================
// listOptions.ts - マイリストの並び替え・絞り込み
//
// 【解説】
// 画面（MyListPage）とは別のファイルにして「純粋な関数」として書くことで、
// 画面を表示しなくてもテストで動作を確認できます。
// どの関数も元の配列は変更せず、新しい配列を返します。
// ============================================

import type { MediaType, WatchItem } from '../types';

// 並び替えの種類
export type SortKey = 'savedAt' | 'rating' | 'release' | 'title';
// 種類の絞り込み（すべて / 映画 / ドラマ）
export type MediaTypeFilter = 'all' | MediaType;

// 並び替えの選択肢（select の option に使う）
export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'savedAt', label: '保存日が新しい順' },
  { value: 'rating', label: '評価が高い順' },
  { value: 'release', label: '公開日が新しい順' },
  { value: 'title', label: 'タイトル順' },
];

// 種類の絞り込みの選択肢
export const TYPE_OPTIONS: { value: MediaTypeFilter; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'movie', label: '映画' },
  { value: 'tv', label: 'ドラマ' },
];

// 保存日を数値（ミリ秒）に変換。無い・不正な場合は 0
function savedTime(item: WatchItem): number {
  const time = new Date(item.savedAt ?? '').getTime();
  return Number.isNaN(time) ? 0 : time;
}

// ------------------------------------------
// 並び替え
//
// 【解説】[...items].sort(...)
// sort() は元の配列を書き換えてしまうので、
// スプレッド構文でコピーしてから並び替えます。
// ------------------------------------------
export function sortItems(items: WatchItem[], sortKey: SortKey): WatchItem[] {
  const sorted = [...items];
  const bySavedAt = (a: WatchItem, b: WatchItem) => savedTime(b) - savedTime(a);

  switch (sortKey) {
    case 'rating':
      // 評価が同じなら保存日が新しい順
      return sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0) || bySavedAt(a, b));
    case 'release':
      // 公開日が無い作品は最後に
      return sorted.sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
    case 'title':
      // localeCompare('ja') で日本語の読み順に近い並びにする
      return sorted.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ja'));
    case 'savedAt':
    default:
      return sorted.sort(bySavedAt);
  }
}

// ------------------------------------------
// 絞り込み
// mediaType: 'all' | 'movie' | 'tv'
// tag: 絞り込むタグ（null ならタグで絞り込まない）
// ------------------------------------------
interface FilterOptions {
  mediaType?: MediaTypeFilter;
  tag?: string | null;
}

export function filterItems(
  items: WatchItem[],
  { mediaType = 'all', tag = null }: FilterOptions = {}
): WatchItem[] {
  return items.filter((item) => {
    const type = item.media_type || 'movie'; // 古いデータは movie 扱い
    if (mediaType !== 'all' && type !== mediaType) return false;
    if (tag && !(item.tags || []).includes(tag)) return false;
    return true;
  });
}

// ------------------------------------------
// 作品に付いているタグを、使われている回数が多い順に集める
// ------------------------------------------
export function collectTags(items: WatchItem[]): string[] {
  // 【解説】Record<string, number>: キーが文字列、値が数値のオブジェクト
  const counts: Record<string, number> = {};
  items.forEach((item) => {
    (item.tags || []).forEach((tag) => {
      counts[tag] = (counts[tag] || 0) + 1;
    });
  });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
    .map(([tag]) => tag);
}
