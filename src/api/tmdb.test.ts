import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchMulti, fetchDetail } from './tmdb';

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
