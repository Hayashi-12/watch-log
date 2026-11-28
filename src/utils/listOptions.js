// ============================================
// listOptions.js - マイリストの並び替え・絞り込み
//
// 【解説】
// 画面（MyListPage）とは別のファイルにして「純粋な関数」として書くことで、
// 画面を表示しなくてもテストで動作を確認できます。
// どの関数も元の配列は変更せず、新しい配列を返します。
// ============================================

// 並び替えの選択肢（select の option に使う）
export const SORT_OPTIONS = [
  { value: 'savedAt', label: '保存日が新しい順' },
  { value: 'rating', label: '評価が高い順' },
  { value: 'release', label: '公開日が新しい順' },
  { value: 'title', label: 'タイトル順' },
];

// 種類の絞り込みの選択肢
export const TYPE_OPTIONS = [
  { value: 'all', label: 'すべて' },
  { value: 'movie', label: '映画' },
  { value: 'tv', label: 'ドラマ' },
];

// 保存日を数値（ミリ秒）に変換。無い・不正な場合は 0
function savedTime(item) {
  const time = new Date(item.savedAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

// ------------------------------------------
// 並び替え
//
// 【解説】[...items].sort(...)
// sort() は元の配列を書き換えてしまうので、
// スプレッド構文でコピーしてから並び替えます。
// ------------------------------------------
export function sortItems(items, sortKey) {
  const sorted = [...items];
  const bySavedAt = (a, b) => savedTime(b) - savedTime(a);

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
export function filterItems(items, { mediaType = 'all', tag = null } = {}) {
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
export function collectTags(items) {
  const counts = {};
  items.forEach((item) => {
    (item.tags || []).forEach((tag) => {
      counts[tag] = (counts[tag] || 0) + 1;
    });
  });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))
    .map(([tag]) => tag);
}
