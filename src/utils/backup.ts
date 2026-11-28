// ============================================
// backup.ts - 記録のバックアップ（JSON の書き出し・読み込み）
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
import type { MediaType, WatchItem, WatchStatus } from '../types';

const BACKUP_VERSION = 1;
const VALID_STATUSES: readonly WatchStatus[] = ['watched', 'watchlist'];
const VALID_TYPES: readonly MediaType[] = ['movie', 'tv'];

// 【解説】型ガード関数
// 戻り値の「value is WatchStatus」は、true を返したとき
// value が WatchStatus 型だと TypeScript に伝える書き方です。
function isWatchStatus(value: unknown): value is WatchStatus {
  return VALID_STATUSES.includes(value as WatchStatus);
}

function isMediaType(value: unknown): value is MediaType {
  return VALID_TYPES.includes(value as MediaType);
}

// 文字列の配列だけを取り出す（配列でなければ空配列）
function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

// 書き出す JSON 文字列を作る
export function createBackup(items: WatchItem[], now: Date = new Date()): string {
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
export function backupFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `watchlog-backup-${date}.json`;
}

// ------------------------------------------
// 1件分のデータをチェックして、アプリで使える形に整える
// 使えないデータなら null を返す
// ------------------------------------------
//
// 【解説】unknown 型
// ファイルから読んだデータは中身が分からないので unknown（何か分からない）型で受け取り、
// 1つずつ確かめてから WatchItem 型として扱います。
// （any 型を使うとチェックなしで何でも通ってしまうため避けています）
// ------------------------------------------
function normalizeItem(raw: unknown): WatchItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const id = Number(r.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  if (!isWatchStatus(r.status)) return null;

  const mediaType = r.media_type || 'movie';
  if (!isMediaType(mediaType)) return null;

  const rating = Number(r.rating) || 0;
  const optionalString = (v: unknown) => (typeof v === 'string' ? v : undefined);

  return {
    id,
    media_type: mediaType,
    title: typeof r.title === 'string' ? r.title : '',
    poster_path: optionalString(r.poster_path) ?? null,
    release_date: optionalString(r.release_date),
    vote_average: typeof r.vote_average === 'number' ? r.vote_average : undefined,
    genres: toStringArray(r.genres),
    overview: optionalString(r.overview),
    status: r.status,
    rating: Math.min(5, Math.max(0, Math.round(rating))), // 0〜5 に収める
    review: typeof r.review === 'string' ? r.review : '',
    tags: toStringArray(r.tags),
    savedAt: optionalString(r.savedAt),
  };
}

// ------------------------------------------
// 読み込んだファイルの中身（文字列）から作品の配列を取り出す
// 読み込めない場合は、画面に表示できる日本語メッセージで例外を投げる
// ------------------------------------------
export function parseBackup(text: string): { items: WatchItem[]; skipped: number } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('JSON ファイルとして読み込めませんでした');
  }

  // このアプリで書き出した形式 { items: [...] } と、
  // 配列だけの形式（LocalStorage の中身そのまま）の両方に対応
  const rawItems: unknown = Array.isArray(data) ? data : (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(rawItems)) {
    throw new Error('WatchLog のバックアップファイルではありません');
  }

  const items = rawItems.map(normalizeItem).filter((item): item is WatchItem => item !== null);
  // ↑ null（使えないデータ）を取り除く

  if (rawItems.length > 0 && items.length === 0) {
    throw new Error('読み込める記録がありませんでした');
  }

  return { items, skipped: rawItems.length - items.length };
}

// ------------------------------------------
// 今の記録に、読み込んだ記録を合わせる
// 同じ作品（id + media_type）は読み込んだ方で上書きする
// ------------------------------------------
export function mergeItems(
  current: WatchItem[],
  imported: WatchItem[]
): { items: WatchItem[]; added: number; updated: number } {
  const merged = [...current];
  let added = 0;
  let updated = 0;

  imported.forEach((item) => {
    const index = merged.findIndex((m) => isSameItem(m, item.id, item.media_type || 'movie'));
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
