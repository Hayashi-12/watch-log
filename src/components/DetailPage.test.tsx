import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DetailPage from './DetailPage';
import { loadItems, saveItems } from '../utils/storage';
import { fetchDetail } from '../api/tmdb';
import { makeItem } from '../test/factories';
import type { MediaType } from '../types';

// ------------------------------------------
// 【解説】モジュールのモック
// vi.mock で api/tmdb.js を丸ごと偽物に差し替え、
// fetchDetail がテスト用の作品データを返すようにします。
// ------------------------------------------
vi.mock('../api/tmdb', () => ({
  IMG_URL: 'https://example.com',
  fetchDetail: vi.fn(),
}));

function renderDetail(type: MediaType, id: number) {
  // 【解説】vi.mocked(): モックにした関数を「モックの型」として扱う（mockResolvedValue などが使える）
  vi.mocked(fetchDetail).mockResolvedValue({
    id: Number(id),
    title: type === 'movie' ? 'テスト映画' : undefined,
    name: type === 'tv' ? 'テストドラマ' : undefined,
    genres: [{ id: 18, name: 'ドラマ' }],
    overview: 'あらすじ',
  });

  // URL の :type と :id を useParams で受け取れるように Route を用意する
  return render(
    <MemoryRouter initialEntries={[`/detail/${type}/${id}`]}>
      <Routes>
        <Route path="/detail/:type/:id" element={<DetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('DetailPage', () => {
  it('取得した作品情報を表示する', async () => {
    renderDetail('movie', 550);

    expect(await screen.findByRole('heading', { name: 'テスト映画' })).toBeInTheDocument();
    expect(fetchDetail).toHaveBeenCalledWith('movie', '550');
  });

  it('「観た」を押すと media_type 付きで LocalStorage に保存される', async () => {
    renderDetail('tv', 1399);

    const watchedButton = await screen.findByRole('button', { name: '観た' });
    expect(watchedButton).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(watchedButton);

    expect(watchedButton).toHaveAttribute('aria-pressed', 'true');
    expect(loadItems()).toMatchObject([
      { id: 1399, media_type: 'tv', title: 'テストドラマ', status: 'watched' },
    ]);
  });

  it('星評価と感想を保存できる', async () => {
    renderDetail('movie', 550);
    await screen.findByRole('heading', { name: 'テスト映画' });

    await userEvent.click(screen.getByRole('radio', { name: '4つ星' }));
    expect(screen.getByRole('radio', { name: '4つ星' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '5つ星' })).toHaveAttribute('aria-checked', 'false');

    await userEvent.type(screen.getByLabelText('感想'), '面白かった');
    await userEvent.click(screen.getByRole('button', { name: '保存する' }));

    expect(screen.getByText('保存しました')).toBeInTheDocument();
    expect(loadItems()[0]).toMatchObject({ rating: 4, review: '面白かった', status: 'watched' });
  });

  it('同じ id のTVドラマの記録が、映画のページに混ざらない', async () => {
    saveItems([
      makeItem({ id: 1399, media_type: 'tv', title: 'ドラマ版', status: 'watched', rating: 5, review: 'ドラマの感想', tags: [] }),
    ]);

    renderDetail('movie', 1399);
    await screen.findByRole('heading', { name: 'テスト映画' });

    // 映画のページなので未記録の状態で表示される
    expect(screen.getByRole('button', { name: '観た' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('感想')).toHaveValue('');

    // 映画を「観た」にしても、ドラマの記録は上書きされず両方残る
    await userEvent.click(screen.getByRole('button', { name: '観た' }));
    const items = loadItems();
    expect(items).toHaveLength(2);
    expect(items.find((m) => m.media_type === 'tv')?.review).toBe('ドラマの感想');
  });

  it('作品が取得できなかったときはメッセージを表示する', async () => {
    vi.mocked(fetchDetail).mockRejectedValue(new Error('TMDB API エラー: 404'));
    vi.spyOn(console, 'error').mockImplementation(() => {}); // ログを抑制

    render(
      <MemoryRouter initialEntries={['/detail/movie/0']}>
        <Routes>
          <Route path="/detail/:type/:id" element={<DetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('作品が見つかりませんでした')).toBeInTheDocument();
  });

  // ------------------------------------------
  // 「戻る」ボタン
  // initialEntries に複数のURLを渡すと「そのページから移動してきた」状態を再現できる
  // ------------------------------------------
  function renderWithHistory(entries: string[]) {
    vi.mocked(fetchDetail).mockResolvedValue({ id: 550, title: 'テスト映画', genres: [] });
    return render(
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <Routes>
          <Route path="/" element={<p>検索ページ</p>} />
          <Route path="/mylist" element={<p>マイリストページ</p>} />
          <Route path="/detail/:type/:id" element={<DetailPage />} />
        </Routes>
      </MemoryRouter>
    );
  }

  it('アプリ内から来た場合、「戻る」で前のページに戻る', async () => {
    renderWithHistory(['/mylist', '/detail/movie/550']);

    await userEvent.click(await screen.findByRole('button', { name: '戻る' }));

    expect(screen.getByText('マイリストページ')).toBeInTheDocument();
  });

  it('URLを直接開いた場合、「戻る」でアプリの外ではなく検索ページに移動する', async () => {
    renderWithHistory(['/detail/movie/550']);

    await userEvent.click(await screen.findByRole('button', { name: '戻る' }));

    expect(screen.getByText('検索ページ')).toBeInTheDocument();
  });

  // ------------------------------------------
  // タグ入力
  // ------------------------------------------
  it('Enter でタグを追加し、× で削除できる', async () => {
    renderDetail('movie', 550);
    const input = await screen.findByLabelText('タグ');

    await userEvent.type(input, '泣ける{Enter}');
    expect(screen.getByText('泣ける')).toBeInTheDocument();
    expect(input).toHaveValue('');

    await userEvent.click(screen.getByRole('button', { name: 'タグ「泣ける」を削除' }));
    expect(screen.queryByText('泣ける')).not.toBeInTheDocument();
  });

  it('日本語の変換中に押した Enter ではタグを追加しない', async () => {
    renderDetail('movie', 550);
    const input = await screen.findByLabelText('タグ');

    fireEvent.change(input, { target: { value: 'なける' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true }); // 変換を確定する Enter

    expect(input).toHaveValue('なける');
    expect(screen.queryByRole('button', { name: /タグ「.*」を削除/ })).not.toBeInTheDocument();
  });

  it('同じ星をもう一度押すと評価を取り消せる', async () => {
    renderDetail('movie', 550);
    const star = await screen.findByRole('radio', { name: '3つ星' });

    await userEvent.click(star);
    expect(star).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(star);
    expect(star).toHaveAttribute('aria-checked', 'false');
  });

  it('不正なURL（種類が movie / tv 以外）では通信せずに「見つかりません」と表示する', () => {
    render(
      <MemoryRouter initialEntries={['/detail/abc/1']}>
        <Routes>
          <Route path="/detail/:type/:id" element={<DetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('作品が見つかりませんでした')).toBeInTheDocument();
    expect(fetchDetail).not.toHaveBeenCalled();
  });
});
