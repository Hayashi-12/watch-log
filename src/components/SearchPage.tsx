// ============================================
// SearchPage.tsx - 作品検索ページ
//
// 【解説】props（プロップス）
// 親コンポーネント（App.tsx）から渡されたデータを
// 「props」として受け取ります。
// これにより、ページ移動しても検索結果が消えません。
// ============================================

import { useState, useEffect, useRef } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Film, Star, SearchX, Popcorn } from 'lucide-react';
import { searchTitles, IMG_URL, IMG_URL_SMALL } from '../api/tmdb';
import type { TitleSearchResult } from '../api/tmdb';
// ↑ TMDB との通信は api/tmdb.ts にまとめてある
import { cleanQuery } from '../utils/searchText';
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

const SKELETON_COUNT = 10; // 読み込み中に表示する「形だけのカード」の数
const SUGGEST_DELAY = 250; // 入力が止まってから候補を探すまでの時間（ミリ秒）
const SUGGEST_MIN_LENGTH = 2; // 何文字から候補を出すか
const SUGGEST_LIMIT = 6; // 候補の最大数

function titleOf(item: TitleSearchResult) {
  return item.title || item.name || '';
}

function yearOf(item: TitleSearchResult) {
  return (item.release_date || item.first_air_date || '').substring(0, 4);
}

function SearchPage({ query, setQuery, movies, setMovies, searched, setSearched }: SearchPageProps) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // 入力中の候補（サジェスト）
  const [suggestions, setSuggestions] = useState<TitleSearchResult[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1); // キーボードで選んでいる候補（-1 = なし）
  const inputRef = useRef<HTMLInputElement>(null);

  // ------------------------------------------
  // 【解説】デバウンス（入力が止まるまで待つ）
  // 1文字打つごとに通信すると無駄が多いので、
  // 入力が 250ms 止まったときだけ候補を探します。
  // 次の文字が打たれたら、クリーンアップ関数で前のタイマーを取り消します。
  // ------------------------------------------
  useEffect(() => {
    const keyword = cleanQuery(query);
    if (keyword.length < SUGGEST_MIN_LENGTH) return;

    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const results = await searchTitles(keyword);
        if (!ignore) setSuggestions(results.slice(0, SUGGEST_LIMIT));
      } catch {
        if (!ignore) setSuggestions([]);
      }
    }, SUGGEST_DELAY);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  const keywordLongEnough = cleanQuery(query).length >= SUGGEST_MIN_LENGTH;
  const showSuggestions = suggestOpen && keywordLongEnough && suggestions.length > 0;

  function handleChange(value: string) {
    setQuery(value);
    setSuggestOpen(true);
    setActiveIndex(-1);
    if (cleanQuery(value).length < SUGGEST_MIN_LENGTH) setSuggestions([]);
  }

  // ------------------------------------------
  // 【解説】<form> の onSubmit
  // 検索欄を <form> で囲むと、Enter キーやスマホキーボードの「検索」ボタンで
  // 自動的に onSubmit が呼ばれます。
  // e.preventDefault() でページの再読み込み（フォームの標準動作）を止めます。
  // ------------------------------------------
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const keyword = cleanQuery(query);
    if (!keyword) return;

    setSuggestOpen(false);
    inputRef.current?.blur(); // スマホではキーボードを閉じて結果を見やすくする
    setLoading(true);
    setSearched(true);

    try {
      const results = await searchTitles(keyword);
      setMovies(results);
    } catch (error) {
      console.error('検索エラー:', error);
      setMovies([]);
    }

    setLoading(false);
  }

  function openDetail(item: TitleSearchResult) {
    setSuggestOpen(false);
    navigate(`/detail/${item.media_type}/${item.id}`);
  }

  // ------------------------------------------
  // 候補のキーボード操作（↑↓で選ぶ、Enter で開く、Esc で閉じる）
  // 日本語の変換中は、変換のためのキー操作なので何もしない
  // ------------------------------------------
  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'Escape') {
      setSuggestOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!showSuggestions) {
      if (e.key === 'ArrowDown' && suggestions.length > 0 && keywordLongEnough) {
        e.preventDefault();
        setSuggestOpen(true);
        setActiveIndex(0);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      // 候補を選んでいるときの Enter は、検索ではなくその作品を開く
      e.preventDefault();
      openDetail(suggestions[activeIndex]);
    }
  }

  function handleClear() {
    setQuery('');
    setMovies([]);
    setSearched(false);
    setSuggestions([]);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  return (
    <div className="page">
      <PageHeader title="検索" subtitle="映画やドラマのタイトルで探す" />

      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <div className="search-field">
          <Search className="search-field-icon" size={18} aria-hidden="true" />
          {/*
            【解説】combobox（コンボボックス）
            「入力欄 + 候補リスト」の組み合わせを読み上げソフトに伝えるための指定。
            aria-activedescendant で「今どの候補を選んでいるか」を伝えます。
          */}
          <input
            ref={inputRef}
            className="search-input"
            type="search"
            enterKeyHint="search"
            role="combobox"
            aria-label="作品名"
            aria-autocomplete="list"
            aria-expanded={showSuggestions}
            aria-controls="search-suggestions"
            aria-activedescendant={showSuggestions && activeIndex >= 0 ? `suggestion-${activeIndex}` : undefined}
            placeholder="映画・ドラマ名"
            autoComplete="off"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setSuggestOpen(true)}
            onBlur={() => setSuggestOpen(false)}
          />
          {query && (
            <button type="button" className="search-clear" onClick={handleClear} aria-label="入力を消去">
              <X size={16} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}

          {/* 入力中の候補 */}
          {showSuggestions && (
            <ul className="suggestions" id="search-suggestions" role="listbox" aria-label="候補">
              {suggestions.map((item, index) => (
                <li
                  key={`${item.media_type}-${item.id}`}
                  id={`suggestion-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className="suggestion"
                  // 【解説】onMouseDown で preventDefault すると、入力欄のフォーカスが外れず
                  // （onBlur で候補が閉じる前に）クリックを受け取れる
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => openDetail(item)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <div className="suggestion-thumb">
                    {item.poster_path ? (
                      <img src={`${IMG_URL_SMALL}${item.poster_path}`} alt="" loading="lazy" />
                    ) : (
                      <Film size={16} aria-hidden="true" />
                    )}
                  </div>
                  <div className="suggestion-body">
                    <div className="suggestion-title">{titleOf(item)}</div>
                    <div className="suggestion-meta">
                      {[yearOf(item), item.media_type === 'tv' ? 'ドラマ' : '映画'].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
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
            const year = yearOf(movie);
            return (
              <li key={`${movie.media_type}-${movie.id}`}>
                <button className="poster-card" onClick={() => openDetail(movie)}>
                  <div className="poster">
                    {movie.media_type === 'tv' && <span className="poster-badge">ドラマ</span>}
                    {movie.poster_path ? (
                      <img src={`${IMG_URL}${movie.poster_path}`} alt="" loading="lazy" />
                    ) : (
                      <Film size={32} aria-hidden="true" />
                    )}
                  </div>
                  <div className="poster-title">{titleOf(movie)}</div>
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
          message="タイトルの一部やひらがなでも探せます。Netflix などの配信作品も見つかります。"
        />
      )}
    </div>
  );
}

export default SearchPage;
