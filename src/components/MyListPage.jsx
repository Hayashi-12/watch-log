// ============================================
// MyListPage.jsx - マイリスト（視聴記録一覧）
//
// 【解説】props を使わないシンプルなコンポーネント。
// LocalStorage からデータを読み込んで一覧表示します。
// 「観た」と「観たい」をタブで切り替えます。
// ============================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IMG_URL_SMALL as IMG_URL } from '../api/tmdb';
import { loadItems } from '../utils/storage';

function MyListPage() {
  const [tab, setTab] = useState('watched'); // 'watched' or 'watchlist'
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
  const [allItems] = useState(() => loadItems());

  // ------------------------------------------
  // 【解説】state から計算できる値は state にしない
  //
  // 表示するタブの作品や件数は allItems と tab から計算できるので、
  // 別の state として持たずに、描画のたびに計算します。
  // ------------------------------------------
  const watchedCount = allItems.filter((m) => m.status === 'watched').length;
  const watchlistCount = allItems.filter((m) => m.status === 'watchlist').length;

  const movies = allItems
    .filter((m) => m.status === tab)
    .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt)); // 保存日が新しい順

  // 星を文字列で生成
  function starsText(rating) {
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
          onClick={() => setTab('watched')}
        >
          👁 観た（{watchedCount}）
        </button>
        <button
          className={`tab-btn ${tab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setTab('watchlist')}
        >
          + 観たい（{watchlistCount}）
        </button>
      </div>

      {/* 一覧 */}
      {movies.length === 0 ? (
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
    </div>
  );
}

export default MyListPage;
