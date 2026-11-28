import { describe, it, expect } from 'vitest';
import { sortItems, filterItems, collectTags } from './listOptions';
import { makeItem } from '../test/factories';
import type { WatchItem } from '../types';

const items: WatchItem[] = [
  makeItem({ id: 1, media_type: 'movie', title: 'いぬ', rating: 3, release_date: '2001-07-20', savedAt: '2025-01-01T00:00:00Z', tags: ['泣ける'] }),
  makeItem({ id: 2, media_type: 'tv', title: 'あめ', rating: 5, release_date: '2019-04-01', savedAt: '2025-03-01T00:00:00Z', tags: ['泣ける', '一気見'] }),
  makeItem({ id: 3, title: 'うみ', rating: 0, release_date: '', savedAt: '2025-02-01T00:00:00Z' }), // media_type なし（古いデータ）
];

const ids = (list: WatchItem[]) => list.map((m) => m.id);

describe('sortItems', () => {
  it('保存日が新しい順（初期値）', () => {
    expect(ids(sortItems(items, 'savedAt'))).toEqual([2, 3, 1]);
  });

  it('評価が高い順', () => {
    expect(ids(sortItems(items, 'rating'))).toEqual([2, 1, 3]);
  });

  it('評価が同じなら保存日が新しい順', () => {
    const same = [
      makeItem({ id: 1, rating: 4, savedAt: '2025-01-01T00:00:00Z' }),
      makeItem({ id: 2, rating: 4, savedAt: '2025-05-01T00:00:00Z' }),
    ];
    expect(ids(sortItems(same, 'rating'))).toEqual([2, 1]);
  });

  it('公開日が新しい順（公開日が無い作品は最後）', () => {
    expect(ids(sortItems(items, 'release'))).toEqual([2, 1, 3]);
  });

  it('タイトル順', () => {
    expect(ids(sortItems(items, 'title'))).toEqual([2, 1, 3]); // あめ → いぬ → うみ
  });

  it('元の配列は変更しない', () => {
    const before = ids(items);
    sortItems(items, 'rating');
    expect(ids(items)).toEqual(before);
  });
});

describe('filterItems', () => {
  it('条件なしなら全件', () => {
    expect(ids(filterItems(items))).toEqual([1, 2, 3]);
  });

  it('映画だけ（media_type が無い古いデータも映画として含む）', () => {
    expect(ids(filterItems(items, { mediaType: 'movie' }))).toEqual([1, 3]);
  });

  it('ドラマだけ', () => {
    expect(ids(filterItems(items, { mediaType: 'tv' }))).toEqual([2]);
  });

  it('タグで絞り込み', () => {
    expect(ids(filterItems(items, { tag: '一気見' }))).toEqual([2]);
  });

  it('種類とタグを組み合わせて絞り込み', () => {
    expect(ids(filterItems(items, { mediaType: 'movie', tag: '泣ける' }))).toEqual([1]);
  });
});

describe('collectTags', () => {
  it('使われている回数が多い順にタグを返す', () => {
    expect(collectTags(items)).toEqual(['泣ける', '一気見']);
  });

  it('タグが無ければ空配列', () => {
    expect(collectTags([makeItem({ id: 1 })])).toEqual([]);
  });
});
