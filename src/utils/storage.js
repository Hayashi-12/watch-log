// ============================================
// storage.js - LocalStorage の読み書きをまとめたモジュール
//
// 【解説】
// 以前は各ページで localStorage.getItem('watchlog_movies') と
// JSON.parse を毎回書いていました。
// 読み書きをここに集約することで、キー名の打ち間違いを防ぎ、
// データが壊れていた場合の対策も1か所で行えます。
// ============================================

const STORAGE_KEY = 'watchlog_movies';

// 保存済みの全作品を取得（データが無い・壊れている場合は空配列）
export function loadItems() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    // JSON として読めないデータが入っていてもアプリが落ちないようにする
    return [];
  }
}

// 全作品を保存
export function saveItems(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}
