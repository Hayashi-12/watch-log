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
import BackupSection from './BackupSection';
import type { MessageType } from './BackupSection';
import type { WatchItem, WatchStatus } from '../types';

function MyListPage() {
  const [tab, setTab] = useState<WatchStatus>('watched');
  const [sortKey, setSortKey] = useState<SortKey>('savedAt'); // 並び替え
  const [mediaType, setMediaType] = useState<MediaTypeFilter>('all'); // 種類の絞り込み
  const [tagFilter, setTagFilter] = useState<string | null>(null); // タグの絞り込み（null = なし）
  const [toast, setToast] = useState<{ text: string; type: MessageType } | null>(null);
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
  function showMessage(text: string, type: MessageType = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  // 星を文字列で生成
  function starsText(rating: number) {
    if (!rating) return '';
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>📋 マイリスト</h1>
        <p>あなたの視聴記録</p>
      </div>

      {/* タブ切り替え */}
      <div className="tabs">
        <button
          className={`tab-btn ${tab === 'watched' ? 'active' : ''}`}
          onClick={() => changeTab('watched')}
        >
          👁 観た（{watchedCount}）
        </button>
        <button
          className={`tab-btn ${tab === 'watchlist' ? 'active' : ''}`}
          onClick={() => changeTab('watchlist')}
        >
          + 観たい（{watchlistCount}）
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
                  className={`segmented-btn ${mediaType === option.value ? 'active' : ''}`}
                  aria-pressed={mediaType === option.value}
                  onClick={() => setMediaType(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="sort-select">
              <span>並び替え</span>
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
            <div className="tag-filter" role="group" aria-label="タグで絞り込み">
              {tags.map((tag) => (
                <button
                  key={tag}
                  className={`tag-filter-btn ${tagFilter === tag ? 'active' : ''}`}
                  aria-pressed={tagFilter === tag}
                  onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {isFiltered && (
            <div className="list-result">
              {movies.length}件 / {tabItems.length}件
              <button className="btn-link" onClick={resetFilters}>
                絞り込みを解除
              </button>
            </div>
          )}
        </div>
      )}

      {/* 一覧 */}
      {tabItems.length > 0 && movies.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔎</div>
          <h3>条件に合う作品がありません</h3>
          <p>
            <button className="btn-link" onClick={resetFilters}>
              絞り込みを解除
            </button>
          </p>
        </div>
      ) : movies.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            {tab === 'watched' ? '🎬' : '📝'}
          </div>
          <h3>
            {tab === 'watched'
              ? 'まだ記録がありません'
              : 'まだ作品がありません'}
          </h3>
          <p>
            {tab === 'watched'
              ? '検索から作品を探して「観た」を記録しよう'
              : '検索から気になる作品を「観たい」に追加しよう'}
          </p>
        </div>
      ) : (
        <div>
          {movies.map((movie) => (
            <div
              key={`${movie.media_type || 'movie'}-${movie.id}`}
              className="mylist-card"
              onClick={() => navigate(`/detail/${movie.media_type || 'movie'}/${movie.id}`)}
            >
              {movie.poster_path ? (
                <img
                  className="mylist-poster"
                  src={`${IMG_URL}${movie.poster_path}`}
                  alt={movie.title}
                />
              ) : (
                <div className="mylist-poster" style={{
                  background: 'var(--bg-secondary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, borderRadius: 8
                }}>
                  🎬
                </div>
              )}
              <div className="mylist-info">
                <div className="mylist-title">{movie.title}</div>
                <div className="mylist-meta">
                  {movie.release_date ? movie.release_date.substring(0, 4) : ''}
                  {movie.genres && movie.genres.length > 0 && (
                    <> · {movie.genres.slice(0, 2).join(', ')}</>
                  )}
                </div>
                {movie.rating > 0 && (
                  <div className="mylist-stars">{starsText(movie.rating)}</div>
                )}
                {movie.review && (
                  <div className="mylist-review">{movie.review}</div>
                )}
                {movie.tags && movie.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
                    {movie.tags.map((tag) => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <BackupSection items={allItems} onImport={handleImport} onMessage={showMessage} />

      {/* トースト通知 */}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`}>{toast.text}</div>}
    </div>
  );
}

export default MyListPage;
