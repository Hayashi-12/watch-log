import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyListPage from './MyListPage';
import { saveItems } from '../utils/storage';

// ------------------------------------------
// 【解説】MemoryRouter
// MyListPage は useNavigate を使うので Router の中で描画する必要があります。
// テストではブラウザのURLを使わない MemoryRouter を使います。
// ------------------------------------------
function renderPage() {
  return render(
    <MemoryRouter>
      <MyListPage />
    </MemoryRouter>
  );
}

describe('MyListPage', () => {
  it('記録が無いときは空の案内を表示する', () => {
    renderPage();
    expect(screen.getByText('まだ記録がありません')).toBeInTheDocument();
  });

  it('タブに「観た」「観たい」それぞれの件数を表示する', () => {
    saveItems([
      { id: 1, media_type: 'movie', title: 'A', status: 'watched' },
      { id: 2, media_type: 'movie', title: 'B', status: 'watched' },
      { id: 3, media_type: 'tv', title: 'C', status: 'watchlist' },
    ]);
    renderPage();

    expect(screen.getByRole('button', { name: /観た（2）/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /観たい（1）/ })).toBeInTheDocument();
  });

  it('保存日が新しい順に並べる', () => {
    saveItems([
      { id: 1, media_type: 'movie', title: '古い作品', status: 'watched', savedAt: '2025-01-01T00:00:00Z' },
      { id: 2, media_type: 'movie', title: '新しい作品', status: 'watched', savedAt: '2025-06-01T00:00:00Z' },
    ]);
    renderPage();

    const titles = screen.getAllByText(/作品$/).map((el) => el.textContent);
    expect(titles).toEqual(['新しい作品', '古い作品']);
  });

  it('タブを切り替えると「観たい」の作品だけを表示する', async () => {
    saveItems([
      { id: 1, media_type: 'movie', title: '観た作品', status: 'watched' },
      { id: 2, media_type: 'movie', title: '観たい作品', status: 'watchlist' },
    ]);
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: /観たい（1）/ }));

    expect(screen.getByText('観たい作品')).toBeInTheDocument();
    expect(screen.queryByText('観た作品')).not.toBeInTheDocument();
  });

  it('同じ id の映画とTVを両方表示できる', () => {
    saveItems([
      { id: 1399, media_type: 'movie', title: '映画版', status: 'watched' },
      { id: 1399, media_type: 'tv', title: 'ドラマ版', status: 'watched' },
    ]);
    renderPage();

    expect(screen.getByText('映画版')).toBeInTheDocument();
    expect(screen.getByText('ドラマ版')).toBeInTheDocument();
  });
});
