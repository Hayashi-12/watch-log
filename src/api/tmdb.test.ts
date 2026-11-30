import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchMulti, fetchDetail, searchTitles, clearSearchCache } from './tmdb';

// ------------------------------------------
// 【解説】fetch のモック
// テストで本物の TMDB に通信すると、ネットワーク状況で結果が変わったり
// API の利用回数を消費したりします。
// vi.stubGlobal で fetch を「決まった値を返す偽物」に差し替えます。
// ------------------------------------------
function mockFetch(body: unknown, { ok = true, status = 200 }: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv('VITE_TMDB_API_KEY', 'test-key');
  clearSearchCache();
});

describe('searchMulti', () => {
  it('映画とTVだけを返し、人物などは除外する', async () => {
    mockFetch({
      results: [
        { id: 1, media_type: 'movie', title: '映画' },
        { id: 2, media_type: 'tv', name: 'ドラマ' },
        { id: 3, media_type: 'person', name: '俳優' },
      ],
    });

    const results = await searchMulti('テスト');
    expect(results.map((r) => r.id)).toEqual([1, 2]);
  });

  it('API キー・日本語設定・検索語をURLに含めてリクエストする', async () => {
    const fetchMock = mockFetch({ results: [] });

    await searchMulti('千と千尋');

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/3/search/multi');
    expect(url.searchParams.get('api_key')).toBe('test-key');
    expect(url.searchParams.get('language')).toBe('ja-JP');
    expect(url.searchParams.get('query')).toBe('千と千尋');
  });

  it('results が無いレスポンスでも空配列を返す', async () => {
    mockFetch({});
    expect(await searchMulti('テスト')).toEqual([]);
  });
});

describe('fetchDetail', () => {
  it('type に応じて /movie または /tv のURLを呼ぶ', async () => {
    const fetchMock = mockFetch({ id: 1399 });

    await fetchDetail('tv', 1399);

    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/3/tv/1399');
  });

  it('エラーステータス（404など）のときは例外を投げる', async () => {
    mockFetch({}, { ok: false, status: 404 });
    await expect(fetchDetail('movie', 0)).rejects.toThrow('404');
  });
});

describe('API キー未設定', () => {
  it('キーが無ければ通信せずに例外を投げる', async () => {
    vi.stubEnv('VITE_TMDB_API_KEY', '');
    const fetchMock = mockFetch({});

    await expect(searchMulti('テスト')).rejects.toThrow('API キー');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

// ------------------------------------------
// 表記ゆれに強い検索
// TMDB の「区切りが完全一致しないとヒットしない」動きを、偽物の fetch で再現する
// ------------------------------------------
const STRANGER = { id: 66732, media_type: 'tv', name: 'ストレンジャー・シングス 未知の世界', original_name: 'Stranger Things', popularity: 300 };
const SPECIAL = { id: 1, media_type: 'tv', name: 'ストレンジャー・シングス 大解剖', popularity: 2 };

function mockTmdbSearch(table: Record<string, unknown[]>) {
  const fetchMock = vi.fn(async (url: string) => {
    const query = new URL(url).searchParams.get('query') ?? '';
    return { ok: true, status: 200, json: async () => ({ results: table[query] ?? [] }) };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const queriesOf = (fetchMock: ReturnType<typeof mockTmdbSearch>) =>
  fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get('query'));

describe('searchTitles', () => {
  it('中黒なしの「ストレンジャーシングス」でも、言い換えて本編を見つけ、人気順で先頭にする', async () => {
    const fetchMock = mockTmdbSearch({
      'ストレンジャーシングス': [SPECIAL], // 本物の TMDB と同じく、関連番組しかヒットしない
      'ストレンジャー シングス': [STRANGER, SPECIAL],
    });

    const results = await searchTitles('ストレンジャーシングス');

    expect(results.map((r) => r.id)).toEqual([66732, 1]);
    expect(queriesOf(fetchMock)).toContain('ストレンジャー シングス');
  });

  it('ひらがなで入力しても、カタカナに変換して探す', async () => {
    mockTmdbSearch({ 'ストレンジャー': [STRANGER] });
    const results = await searchTitles('すとれんじゃー');
    expect(results.map((r) => r.id)).toEqual([66732]);
  });

  it('同じキーワードは2回目から通信しない（キャッシュ）', async () => {
    const fetchMock = mockTmdbSearch({ 'ストレンジャー': [STRANGER, SPECIAL, STRANGER, SPECIAL, STRANGER] });

    await searchTitles('ストレンジャー');
    const callsAfterFirst = fetchMock.mock.calls.length;
    await searchTitles('ストレンジャー');

    expect(fetchMock.mock.calls.length).toBe(callsAfterFirst);
  });

  it('同じ作品が複数の言い換えでヒットしても、1回だけ表示する', async () => {
    mockTmdbSearch({ 'イカ・ゲーム': [], 'イカゲーム': [{ id: 93405, media_type: 'tv', name: 'イカゲーム' }], 'イカ ゲーム': [{ id: 93405, media_type: 'tv', name: 'イカゲーム' }] });
    const results = await searchTitles('イカ・ゲーム');
    expect(results).toHaveLength(1);
  });
});
