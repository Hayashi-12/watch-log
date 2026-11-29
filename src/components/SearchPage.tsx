// ============================================
// SearchPage.tsx - 作品検索ページ
//
// 【解説】props（プロップス）
// 親コンポーネント（App.tsx）から渡されたデータを
// 「props」として受け取ります。
// これにより、ページ移動しても検索結果が消えません。
// ============================================

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Film, Star, SearchX, Popcorn } from 'lucide-react';
import { searchMulti, IMG_URL } from '../api/tmdb';
import type { TitleSearchResult } from '../api/tmdb';
// ↑ TMDB との通信は api/tmdb.ts にまとめてある
import PageHeader from './ui/PageHeader';
import EmptyState from './ui/EmptyState';

// ------------------------------------------
// 【解説】props の受け取り方
//
// function SearchPage({ query, setQuery, ... })
// この {} の中身が、App.tsx から渡された値です。
// App.tsx で <SearchPage query={searchQuery} ... /> と書くと、
// ここで query として使えます。
// 受け取る値の型は SearchPageProps で定義しています。
// ------------------------------------------
interface SearchPageProps {
  query: string;
  setQuery: (query: string) => void;
  movies: TitleSearchResult[];
  setMovies: (movies: TitleSearchResult[]) => void;
  searched: boolean;
  setSearched: (searched: boolean) => void;
}

// 読み込み中に表示する「形だけのカード」の数
const SKELETON_COUNT = 10;

function SearchPage({ query, setQuery, movies, setMovies, searched, setSearched }: SearchPageProps) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ------------------------------------------
  // 【解説】<form> の onSubmit
  // 検索欄を <form> で囲むと、Enter キーやスマホキーボードの「検索」ボタンで
  // 自動的に onSubmit が呼ばれます。
  // e.preventDefault() でページの再読み込み（フォームの標準動作）を止めます。
  // ------------------------------------------
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);

    try {
      const results = await searchMulti(query);
      setMovies(results);
    } catch (error) {
      console.error('検索エラー:', error);
      setMovies([]);
    }

    setLoading(false);
  }

  function handleClear() {
    setQuery('');
    setMovies([]);
    setSearched(false);
  }

  return (
    <div className="page">
      <PageHeader title="検索" subtitle="映画やドラマのタイトルで探す" />

      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <div className="search-field">
          <Search className="search-field-icon" size={18} aria-hidden="true" />
          <input
            className="search-input"
            type="search"
            enterKeyHint="search"
            aria-label="作品名"
            placeholder="映画・ドラマ名"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="search-clear" onClick={handleClear} aria-label="入力を消去">
              <X size={16} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="submit" className="btn btn-filled pressable">
          検索
        </button>
      </form>

      {/* 読み込み中：ポスターの形だけ先に表示（スケルトン） */}
      {loading && (
        <ul className="poster-grid" aria-label="検索中" aria-busy="true">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <li key={i} aria-hidden="true">
              <div className="poster skeleton" />
              <div className="skeleton skeleton-line" style={{ width: '80%' }} />
              <div className="skeleton skeleton-line" style={{ width: '40%' }} />
            </li>
          ))}
        </ul>
      )}

      {!loading && searched && movies.length === 0 && (
        <EmptyState
          icon={<SearchX size={30} />}
          title="作品が見つかりませんでした"
          message="別のキーワードで試してみてください"
        />
      )}

      {!loading && movies.length > 0 && (
        <ul className="poster-grid" aria-label="検索結果">
          {movies.map((movie) => {
            const title = movie.title || movie.name || '';
            const year = (movie.release_date || movie.first_air_date || '').substring(0, 4);
            return (
              <li key={`${movie.media_type}-${movie.id}`}>
                <button
                  className="poster-card"
                  onClick={() => navigate(`/detail/${movie.media_type}/${movie.id}`)}
                >
                  <div className="poster">
                    {movie.media_type === 'tv' && <span className="poster-badge">ドラマ</span>}
                    {movie.poster_path ? (
                      <img src={`${IMG_URL}${movie.poster_path}`} alt="" loading="lazy" />
                    ) : (
                      <Film size={32} aria-hidden="true" />
                    )}
                  </div>
                  <div className="poster-title">{title}</div>
                  <div className="poster-meta">
                    <span>{year || '----'}</span>
                    {movie.vote_average !== undefined && movie.vote_average > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Star className="star-icon" size={11} fill="currentColor" aria-hidden="true" />
                        <span aria-label={`TMDB 評価 ${movie.vote_average.toFixed(1)}`}>
                          {movie.vote_average.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !searched && (
        <EmptyState
          icon={<Popcorn size={30} />}
          title="映画やドラマを探してみよう"
          message="タイトルを入力して検索してください。Netflix などの配信作品も見つかります。"
        />
      )}
    </div>
  );
}

export default SearchPage;
