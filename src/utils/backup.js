// ============================================
// backup.js - 記録のバックアップ（JSON の書き出し・読み込み）
//
// 【解説】なぜバックアップが必要か
// LocalStorage のデータは「そのブラウザ」にしか保存されません。
// ブラウザのデータを消したり、別のパソコン・スマホに移ったりすると
// 記録が見られなくなるため、JSON ファイルとして書き出せるようにします。
//
// 【解説】読み込むデータは信用しない
// ユーザーが選んだファイルは、壊れていたり別アプリのものだったりします。
// そのまま保存するとアプリが動かなくなるので、
// 1件ずつ形をチェックし、足りない項目は初期値で補ってから使います。
// ============================================

import { isSameItem } from './storage';

const BACKUP_VERSION = 1;
const VALID_STATUSES = ['watched', 'watchlist'];
const VALID_TYPES = ['movie', 'tv'];

// 書き出す JSON 文字列を作る
export function createBackup(items, now = new Date()) {
  return JSON.stringify(
    {
      app: 'WatchLog',
      version: BACKUP_VERSION,
      exportedAt: now.toISOString(),
      items,
    },
    null,
    2 // 人が読んでも分かるようにインデントを付ける
  );
}

// 書き出すファイル名（例: watchlog-backup-2026-11-28.json）
export function backupFileName(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `watchlog-backup-${date}.json`;
}

// ------------------------------------------
// 1件分のデータをチェックして、アプリで使える形に整える
// 使えないデータなら null を返す
// ------------------------------------------
function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = Number(raw.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  if (!VALID_STATUSES.includes(raw.status)) return null;

  const mediaType = raw.media_type || 'movie';
  if (!VALID_TYPES.includes(mediaType)) return null;

  const rating = Number(raw.rating) || 0;

  return {
    ...raw,
    id,
    media_type: mediaType,
    title: typeof raw.title === 'string' ? raw.title : '',
    status: raw.status,
    rating: Math.min(5, Math.max(0, Math.round(rating))), // 0〜5 に収める
    review: typeof raw.review === 'string' ? raw.review : '',
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string') : [],
    genres: Array.isArray(raw.genres) ? raw.genres.filter((g) => typeof g === 'string') : [],
  };
}

// ------------------------------------------
// 読み込んだファイルの中身（文字列）から作品の配列を取り出す
// 読み込めない場合は、画面に表示できる日本語メッセージで例外を投げる
// ------------------------------------------
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('JSON ファイルとして読み込めませんでした');
  }

  // このアプリで書き出した形式 { items: [...] } と、
  // 配列だけの形式（LocalStorage の中身そのまま）の両方に対応
  const rawItems = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(rawItems)) {
    throw new Error('WatchLog のバックアップファイルではありません');
  }

  const items = rawItems.map(normalizeItem).filter(Boolean);
  // ↑ filter(Boolean): null（使えないデータ）を取り除く

  if (rawItems.length > 0 && items.length === 0) {
    throw new Error('読み込める記録がありませんでした');
  }

  return { items, skipped: rawItems.length - items.length };
}

// ------------------------------------------
// 今の記録に、読み込んだ記録を合わせる
// 同じ作品（id + media_type）は読み込んだ方で上書きする
// ------------------------------------------
export function mergeItems(current, imported) {
  const merged = [...current];
  let added = 0;
  let updated = 0;

  imported.forEach((item) => {
    const index = merged.findIndex((m) => isSameItem(m, item.id, item.media_type));
    if (index !== -1) {
      merged[index] = item;
      updated++;
    } else {
      merged.push(item);
      added++;
    }
  });

  return { items: merged, added, updated };
}
