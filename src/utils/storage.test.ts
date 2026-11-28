import { describe, it, expect } from 'vitest';
import { loadItems, saveItems, isSameItem, findSavedItem } from './storage';
import { makeItem } from '../test/factories';

describe('loadItems / saveItems', () => {
  it('何も保存されていなければ空配列を返す', () => {
    expect(loadItems()).toEqual([]);
  });

  it('保存したデータをそのまま読み込める', () => {
    const items = [makeItem({ id: 1, media_type: 'movie', title: 'テスト' })];
    saveItems(items);
    expect(loadItems()).toEqual(items);
  });

  it('JSON として壊れたデータが入っていても落ちずに空配列を返す', () => {
    localStorage.setItem('watchlog_movies', '{壊れたデータ');
    expect(loadItems()).toEqual([]);
  });

  it('配列以外のデータが入っていたら空配列を返す', () => {
    localStorage.setItem('watchlog_movies', JSON.stringify({ id: 1 }));
    expect(loadItems()).toEqual([]);
  });
});

describe('isSameItem', () => {
  it('id と media_type が一致すれば同じ作品', () => {
    expect(isSameItem({ id: 550, media_type: 'movie' }, '550', 'movie')).toBe(true);
  });

  it('id が同じでも media_type が違えば別の作品（映画とTVのID重複対策）', () => {
    expect(isSameItem({ id: 1399, media_type: 'tv' }, '1399', 'movie')).toBe(false);
  });

  it('media_type が無い古いデータは movie として扱う', () => {
    expect(isSameItem({ id: 550 }, '550', 'movie')).toBe(true);
    expect(isSameItem({ id: 550 }, '550', 'tv')).toBe(false);
  });
});

describe('findSavedItem', () => {
  it('同じ id の映画とTVが保存されていても、指定した方だけを返す', () => {
    saveItems([
      makeItem({ id: 1399, media_type: 'movie', title: '映画版' }),
      makeItem({ id: 1399, media_type: 'tv', title: 'ドラマ版' }),
    ]);
    expect(findSavedItem('1399', 'tv')?.title).toBe('ドラマ版');
    expect(findSavedItem('1399', 'movie')?.title).toBe('映画版');
  });

  it('見つからなければ undefined を返す', () => {
    expect(findSavedItem('999', 'movie')).toBeUndefined();
  });
});
