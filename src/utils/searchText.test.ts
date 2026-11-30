import { describe, it, expect } from 'vitest';
import {
  cleanQuery, toKatakana, matchKey, similarity, relevanceScore,
  primaryQueries, fallbackQueries, rankByRelevance,
} from './searchText';

describe('文字の正規化', () => {
  it('全角・半角のゆれと空白をそろえる', () => {
    expect(cleanQuery('  ﾍﾟｰﾊﾟｰ　ﾊｳｽ  ')).toBe('ペーパー ハウス');
  });

  it('ひらがなをカタカナに変換する', () => {
    expect(toKatakana('すとれんじゃー')).toBe('ストレンジャー');
  });

  it('比較用のキーでは区切り・大文字小文字・ひらがなの違いを無視する', () => {
    expect(matchKey('ストレンジャー・シングス')).toBe(matchKey('すとれんじゃーしんぐす'));
    expect(matchKey('Stranger Things')).toBe('strangerthings');
  });
});

describe('similarity', () => {
  it('同じ文字列は 1、まったく違う文字列は 0', () => {
    expect(similarity('ストレンジャー', 'ストレンジャー')).toBe(1);
    expect(similarity('ストレンジャー', 'ハウス')).toBe(0);
  });

  it('打ち間違いや入力途中でも高めの値になる', () => {
    expect(similarity('インターステラ', 'インターステラー')).toBeGreaterThan(0.8);
  });
});

describe('relevanceScore', () => {
  const st = { name: 'ストレンジャー・シングス 未知の世界', original_name: 'Stranger Things' };

  it('中黒なしの入力でも、正式名を前方一致として高く評価する', () => {
    expect(relevanceScore('ストレンジャーシングス', st)).toBe(0.95);
  });

  it('原題（英語）とも比べる', () => {
    expect(relevanceScore('stranger things', st)).toBe(1);
  });

  it('関係ない作品は低い', () => {
    expect(relevanceScore('ストレンジャーシングス', { title: 'ペーパー・ハウス' })).toBeLessThan(0.4);
  });
});

describe('言い換えのパターン', () => {
  it('最初に試す言い換え：中黒を取る・空白にする・ひらがなをカタカナにする', () => {
    expect(primaryQueries('イカ・ゲーム')).toEqual(['イカ・ゲーム', 'イカゲーム', 'イカ ゲーム']);
    expect(primaryQueries('すとれんじゃー')).toContain('ストレンジャー');
  });

  it('見つからないとき：「ー」の後ろで区切る', () => {
    expect(fallbackQueries('ストレンジャーシングス')).toContain('ストレンジャー シングス');
    expect(fallbackQueries('ペーパーハウス')).toContain('ペーパー ハウス');
  });

  it('見つからないとき：前半だけで探す', () => {
    expect(fallbackQueries('トップガンマーヴェリック')).toContain('トップガン');
  });
});

describe('rankByRelevance', () => {
  it('近い順、近さが同じなら人気順に並べ、関係の薄い作品は除く', () => {
    const items = [
      { id: 1, name: 'ストレンジャー・シングス 大解剖', popularity: 2 },
      { id: 2, title: 'ドクター・ストレンジ', popularity: 50 },
      { id: 3, name: 'ストレンジャー・シングス 未知の世界', popularity: 300 },
    ];
    expect(rankByRelevance('ストレンジャーシングス', items).map((i) => i.id)).toEqual([3, 1]);
  });

  it('近い作品が1件も無ければ、元の順番のまま返す', () => {
    const items = [{ id: 1, title: 'A' }, { id: 2, title: 'B' }];
    expect(rankByRelevance('まったく関係ない', items)).toEqual(items);
  });
});
