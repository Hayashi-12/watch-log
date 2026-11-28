// ============================================
// storage.ts - LocalStorage の読み書きをまとめたモジュール
//
// 【解説】
// 以前は各ページで localStorage.getItem('watchlog_movies') と
// JSON.parse を毎回書いていました。
// 読み書きをここに集約することで、キー名の打ち間違いを防ぎ、
// データが壊れていた場合の対策も1か所で行えます。
// ============================================

import type { MediaType, WatchItem } from '../types';

const STORAGE_KEY = 'watchlog_movies';

// 保存済みの全作品を取得（データが無い・壊れている場合は空配列）
export function loadItems(): WatchItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    // JSON として読めないデータが入っていてもアプリが落ちないようにする
    return [];
  }
}

// 全作品を保存
export function saveItems(items: WatchItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// ------------------------------------------
// 【解説】作品の照合は「id + media_type」で行う
//
// TMDB では映画とTVドラマのIDが別々に採番されているため、
// 同じ id（例: 1399）の映画とドラマが存在しえます。
// id だけで探すと別作品の記録を上書きしてしまうので、
// media_type もあわせて比較します。
// ※TV対応前に保存した古いデータには media_type が無いため、
//   その場合は 'movie' とみなします。
// ------------------------------------------
export function isSameItem(
  item: Pick<WatchItem, 'id' | 'media_type'>,
  // ↑ Pick: WatchItem のうち id と media_type だけを持つ型
  id: string | number,
  type: MediaType
): boolean {
  return String(item.id) === String(id) && (item.media_type || 'movie') === type;
}

// 指定した作品の保存済みデータを探す（なければundefined）
export function findSavedItem(id: string | number, type: MediaType): WatchItem | undefined {
  return loadItems().find((item) => isSameItem(item, id, type));
}
