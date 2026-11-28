// ============================================
// factories.ts - テスト用のデータを作る関数
//
// 【解説】
// WatchItem 型には必須の項目（title・status・rating など）があるため、
// テストのたびに全部書くのは大変です。
// makeItem({ id: 1, title: 'A' }) のように、
// テストで大事な項目だけを書けば、残りは初期値で埋めてくれます。
// ※ media_type は「無い古いデータ」をテストしたいことがあるので初期値を入れていません。
// ============================================

import type { WatchItem } from '../types';

export function makeItem(overrides: Partial<WatchItem> = {}): WatchItem {
  // ↑ Partial<WatchItem>: WatchItem の全項目を「省略可能」にした型
  return {
    id: 1,
    title: '',
    status: 'watched',
    rating: 0,
    review: '',
    tags: [],
    ...overrides,
  };
}
