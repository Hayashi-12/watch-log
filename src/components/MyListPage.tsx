// ============================================
// MyListPage.tsx - マイリスト（視聴記録一覧）
//
// 【解説】
// LocalStorage からデータを読み込んで一覧表示します。
// 「観た」と「観たい」をタブで切り替え、
// 並び替え・種類（映画/ドラマ）・タグで絞り込めます。
// ============================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IMG_URL_SMALL as IMG_URL } from '../api/tmdb';
import { loadItems, saveItems } from '../utils/storage';
import { SORT_OPTIONS, TYPE_OPTIONS, sortItems, filterItems, collectTags } from '../utils/listOptions';
import type { SortKey, MediaTypeFilter } from '../utils/listOptions';
import { Star, ArrowUpDown, ChevronRight, Film, Eye, Bookmark, ListFilter } from 'lucide-react';
import BackupSection from './BackupSection';
import PageHeader from './ui/PageHeader';
import EmptyState from './ui/EmptyState';
import Toast from './ui/Toast';
import type { ToastType } from './ui/Toast';
import type { WatchItem, WatchStatus } from '../types';

function MyListPage() {
  const [tab, setTab] = useState<WatchStatus>('watched');
  const [sortKey, setSortKey] = useState<SortKey>('savedAt'); // 並び替え
  const [mediaType, setMediaType] = useState<MediaTypeFilter>('all'); // 種類の絞り込み
  const [tagFilter, setTagFilter] = useState<string | null>(null); // タグの絞り込み（null = なし）
  const [toast, setToast] = useState<{ text: string; type: ToastType } | null>(null);
  const navigate = useNavigate();

  // ------------------------------------------
  // 【解説】useState の「遅延初期化」
  //
  // useState(() => loadItems()) のように関数を渡すと、
  // 最初の表示のときだけ LocalStorage を読み込みます。
  // （useState(loadItems()) と書くと、再描画のたびに読み込まれてしまう）
  //
  // 以前は useEffect の中で読み込んで setState していましたが、
  // それだと「空の画面 → データありの画面」と2回描画されます。
  // ------------------------------------------
  const [allItems, setAllItems] = useState(() => loadItems());

  // ------------------------------------------
  // 【解説】state から計算できる値は state にしない
  //
  // 表示する作品・件数・タグの一覧は、allItems と各条件から計算できるので、
  // 別の state として持たずに、描画のたびに計算します。
  // ------------------------------------------
  const watchedCount = allItems.filter((m) => m.status === 'watched').length;
  const watchlistCount = allItems.filter((m) => m.status === 'watchlist').length;

  const tabItems = allItems.filter((m) => m.status === tab);
  const tags = collectTags(tabItems);
  const movies = sortItems(filterItems(tabItems, { mediaType, tag: tagFilter }), sortKey);
  const isFiltered = mediaType !== 'all' || tagFilter !== null;

  // タブを切り替えたら、タブごとに違うタグの絞り込みは解除する
  function changeTab(nextTab: WatchStatus) {
    setTab(nextTab);
    setTagFilter(null);
  }

  function resetFilters() {
    setMediaType('all');
    setTagFilter(null);
  }

  // バックアップの読み込みで記録が変わったとき
  function handleImport(items: WatchItem[]) {
    saveItems(items);
    setAllItems(items);
    resetFilters();
  }

  // トースト通知（3秒後に自動で消える）
  function showMessage(text: string, type: ToastType = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  // 「2024 · ドラマ · コメディ」のような補足情報
  // 種類（映画／ドラマ）と同じ名前のジャンルは重ねて表示しない
  function metaText(movie: WatchItem) {
    const typeLabel = (movie.media_type || 'movie') === 'tv' ? 'ドラマ' : '映画';
    const genres = (movie.genres || []).filter((g) => g !== typeLabel).slice(0, 2);
    return [movie.release_date?.substring(0, 4), typeLabel, ...genres].filter(Boolean).join(' · ');
  }

  // 星を5つ並べて表示（塗りつぶし = 評価の数）
  function renderStars(rating: number) {
    return (
      <div className="list-stars" role="img" aria-label={`評価 ${rating} / 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={13}
            className={i <= rating ? '' : 'off'}
            fill={i <= rating ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader title="マイリスト" subtitle="あなたの視聴記録" />

      {/* タブ切り替え（iOS のセグメントコントロール） */}
      <div className="segmented large" role="group" aria-label="記録の種類">
        <button
          className="segmented-btn"
          aria-pressed={tab === 'watched'}
          onClick={() => changeTab('watched')}
        >
          観た <span className="segmented-count">{watchedCount}</span>
        </button>
        <button
          className="segmented-btn"
          aria-pressed={tab === 'watchlist'}
          onClick={() => changeTab('watchlist')}
        >
          観たい <span className="segmented-count">{watchlistCount}</span>
        </button>
      </div>

      {/* 並び替え・絞り込み（作品があるときだけ表示） */}
      {tabItems.length > 0 && (
        <div className="list-toolbar">
          <div className="list-toolbar-row">
            <div className="segmented" role="group" aria-label="種類で絞り込み">
              {TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  className="segmented-btn"
                  aria-pressed={mediaType === option.value}
                  onClick={() => setMediaType(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="sort-select">
              <ArrowUpDown size={15} strokeWidth={2.2} aria-hidden="true" />
              <span className="visually-hidden">並び替え</span>
              <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}>
                {/* ↑ as SortKey: option の value は SORT_OPTIONS から作っているので SortKey だと分かっている */}
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* タグで絞り込み（もう一度押すと解除） */}
          {tags.length > 0 && (
            <div className="chip-row" role="group" aria-label="タグで絞り込み">
              {tags.map((tag) => (
                <button
                  key={tag}
                  className="chip pressable"
                  aria-pressed={tagFilter === tag}
                  onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {isFiltered && (
            <div className="list-result" role="status">
              {movies.length}件 / {tabItems.length}件
              <button className="btn-plain" onClick={resetFilters}>
                絞り込みを解除
              </button>
            </div>
          )}
        </div>
      )}

      {/* 一覧 */}
      {tabItems.length > 0 && movies.length === 0 ? (
        <EmptyState
          icon={<ListFilter size={30} />}
          title="条件に合う作品がありません"
          action={
            <button className="btn btn-tinted pressable" onClick={resetFilters}>
              絞り込みを解除
            </button>
          }
        />
      ) : movies.length === 0 ? (
        <EmptyState
          icon={tab === 'watched' ? <Eye size={30} /> : <Bookmark size={30} />}
          title={tab === 'watched' ? 'まだ記録がありません' : 'まだ作品がありません'}
          message={
            tab === 'watched'
              ? '検索から作品を探して「観た」を記録しよう'
              : '検索から気になる作品を「観たい」に追加しよう'
          }
          action={
            <button className="btn btn-filled pressable" onClick={() => navigate('/')}>
              作品を探す
            </button>
          }
        />
      ) : (
        <ul className="inset-list">
          {movies.map((movie) => (
            <li key={`${movie.media_type || 'movie'}-${movie.id}`}>
              <button
                className="list-row"
                onClick={() => navigate(`/detail/${movie.media_type || 'movie'}/${movie.id}`)}
              >
                <div className="list-thumb">
                  {movie.poster_path ? (
                    <img src={`${IMG_URL}${movie.poster_path}`} alt="" loading="lazy" />
                  ) : (
                    <Film size={20} aria-hidden="true" />
                  )}
                </div>
                <div className="list-body">
                  <div className="list-title">{movie.title}</div>
                  <div className="list-meta">
                    {metaText(movie)}
                  </div>
                  {movie.rating > 0 && renderStars(movie.rating)}
                  {movie.review && <div className="list-review">{movie.review}</div>}
                  {movie.tags && movie.tags.length > 0 && (
                    <div className="list-tags">
                      {movie.tags.map((tag) => (
                        <span key={tag} className="tag">#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
                <ChevronRight className="list-chevron" size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <BackupSection items={allItems} onImport={handleImport} onMessage={showMessage} />

      {/* トースト通知 */}
      {toast && <Toast message={toast.text} type={toast.type} />}
    </div>
  );
}

export default MyListPage;
