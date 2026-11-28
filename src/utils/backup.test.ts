import { describe, it, expect } from 'vitest';
import { createBackup, backupFileName, parseBackup, mergeItems } from './backup';
import { makeItem } from '../test/factories';
import type { WatchItem } from '../types';

const item: WatchItem = { id: 550, media_type: 'movie', title: 'テスト映画', status: 'watched', rating: 4, review: '良かった', tags: ['名作'] };

describe('createBackup / parseBackup', () => {
  it('書き出したデータをそのまま読み込める', () => {
    const text = createBackup([item], new Date('2026-11-28T00:00:00Z'));
    const data = JSON.parse(text);

    expect(data).toMatchObject({ app: 'WatchLog', version: 1, exportedAt: '2026-11-28T00:00:00.000Z' });
    expect(parseBackup(text).items).toMatchObject([item]);
  });

  it('配列だけの形式（LocalStorage の中身そのまま）も読み込める', () => {
    expect(parseBackup(JSON.stringify([item])).items).toHaveLength(1);
  });

  it('JSON でないファイルはエラー', () => {
    expect(() => parseBackup('これはJSONではない')).toThrow('JSON ファイルとして読み込めませんでした');
  });

  it('形式が違う JSON はエラー', () => {
    expect(() => parseBackup(JSON.stringify({ foo: 'bar' }))).toThrow('WatchLog のバックアップファイルではありません');
  });

  it('使える記録が1件も無ければエラー', () => {
    expect(() => parseBackup(JSON.stringify([{ id: 'abc' }]))).toThrow('読み込める記録がありませんでした');
  });

  it('不正なデータはスキップし、件数を返す', () => {
    const text = JSON.stringify([
      item,
      { id: 1, status: 'unknown' }, // status が不正
      { id: -5, status: 'watched' }, // id が不正
      { id: 2, media_type: 'person', status: 'watched' }, // 種類が不正
    ]);
    const result = parseBackup(text);

    expect(result.items).toHaveLength(1);
    expect(result.skipped).toBe(3);
  });

  it('足りない項目を初期値で補い、評価を 0〜5 に収める', () => {
    const [normalized] = parseBackup(JSON.stringify([{ id: '10', status: 'watchlist', rating: 9 }])).items;

    expect(normalized).toMatchObject({
      id: 10,
      media_type: 'movie',
      status: 'watchlist',
      rating: 5,
      review: '',
      tags: [],
      genres: [],
    });
  });
});

describe('backupFileName', () => {
  it('日付入りのファイル名を作る', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('watchlog-backup-2026-01-05.json');
  });
});

describe('mergeItems', () => {
  it('新しい作品は追加、同じ作品（id + media_type）は上書き', () => {
    const current = [
      makeItem({ id: 1, media_type: 'movie', review: '古い感想' }),
      makeItem({ id: 2, media_type: 'movie', review: 'そのまま' }),
    ];
    const imported = [
      makeItem({ id: 1, media_type: 'movie', review: '新しい感想' }),
      makeItem({ id: 1, media_type: 'tv', review: '同じIDのドラマ' }),
    ];

    const result = mergeItems(current, imported);

    expect(result.added).toBe(1);
    expect(result.updated).toBe(1);
    expect(result.items.map((m) => m.review)).toEqual(['新しい感想', 'そのまま', '同じIDのドラマ']);
  });
});
