import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useParams } from 'react-router-dom';
import SearchPage from './SearchPage';
import { searchTitles } from '../api/tmdb';
import type { TitleSearchResult } from '../api/tmdb';

vi.mock('../api/tmdb', () => ({
  IMG_URL: 'https://example.com/w300',
  IMG_URL_SMALL: 'https://example.com/w200',
  searchTitles: vi.fn(),
}));

const RESULTS: TitleSearchResult[] = [
  { id: 66732, media_type: 'tv', name: 'ストレンジャー・シングス 未知の世界', first_air_date: '2016-07-15', vote_average: 8.6 },
  { id: 1, media_type: 'movie', title: 'ザ・ストレンジャー', release_date: '2020-01-01' },
];

// ------------------------------------------
// SearchPage は検索の状態を親（App）から受け取るので、
// テスト用に小さな親コンポーネントを用意する
// ------------------------------------------
function Harness() {
  const [query, setQuery] = useState('');
  const [movies, setMovies] = useState<TitleSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  return (
    <SearchPage
      query={query}
      setQuery={setQuery}
      movies={movies}
      setMovies={setMovies}
      searched={searched}
      setSearched={setSearched}
    />
  );
}

function DetailStub() {
  const { type, id } = useParams();
  return <p>詳細ページ {type}/{id}</p>;
}

function renderPage() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Harness />} />
        <Route path="/detail/:type/:id" element={<DetailStub />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.mocked(searchTitles).mockResolvedValue(RESULTS);
});

describe('SearchPage：入力中の候補', () => {
  it('2文字以上入力すると、少し待ってから候補を表示する', async () => {
    renderPage();
    const input = screen.getByRole('combobox', { name: '作品名' });

    await userEvent.type(input, 'ストレ');

    const listbox = await screen.findByRole('listbox', { name: '候補' });
    expect(listbox).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(searchTitles).toHaveBeenCalledWith('ストレ');
  });

  it('1文字だけでは候補を探さない', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('combobox', { name: '作品名' }), 'ス');
    await new Promise((r) => setTimeout(r, 400)); // デバウンスの時間より長く待つ
    expect(searchTitles).not.toHaveBeenCalled();
  });

  it('↓ キーで候補を選び、Enter でその作品の詳細ページを開く', async () => {
    renderPage();
    const input = screen.getByRole('combobox', { name: '作品名' });
    await userEvent.type(input, 'ストレ');
    await screen.findByRole('listbox', { name: '候補' });

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', 'suggestion-0');

    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('詳細ページ tv/66732')).toBeInTheDocument();
  });

  it('候補をクリックすると詳細ページを開く', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('combobox', { name: '作品名' }), 'ストレ');

    await userEvent.click(await screen.findByRole('option', { name: /ザ・ストレンジャー/ }));

    expect(screen.getByText('詳細ページ movie/1')).toBeInTheDocument();
  });

  it('Esc キーで候補を閉じる', async () => {
    renderPage();
    const input = screen.getByRole('combobox', { name: '作品名' });
    await userEvent.type(input, 'ストレ');
    await screen.findByRole('listbox', { name: '候補' });

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('SearchPage：検索', () => {
  it('Enter で検索すると、候補を閉じて結果を一覧表示する', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('combobox', { name: '作品名' }), 'ストレンジャーシングス{Enter}');

    const list = await screen.findByRole('list', { name: '検索結果' });
    expect(list).toBeInTheDocument();
    expect(screen.getByText('ストレンジャー・シングス 未知の世界')).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('見つからなかったときは案内を表示する', async () => {
    vi.mocked(searchTitles).mockResolvedValue([]);
    renderPage();
    await userEvent.type(screen.getByRole('combobox', { name: '作品名' }), 'あああ{Enter}');

    expect(await screen.findByText('作品が見つかりませんでした')).toBeInTheDocument();
  });

  it('× ボタンで入力と結果を消す', async () => {
    renderPage();
    const input = screen.getByRole('combobox', { name: '作品名' });
    await userEvent.type(input, 'ストレ{Enter}');
    await screen.findByRole('list', { name: '検索結果' });

    await userEvent.click(screen.getByRole('button', { name: '入力を消去' }));

    expect(input).toHaveValue('');
    expect(screen.queryByRole('list', { name: '検索結果' })).not.toBeInTheDocument();
  });
});
