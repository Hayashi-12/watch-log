// ============================================
// DetailPage.tsx - 作品詳細ページ
//
// 【解説】useEffect の使い方
// 「ページが表示された時にAPIからデータを取得する」
// という処理を実現します。
// ============================================

import { useState, useEffect } from 'react';
import type { KeyboardEvent } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
// ↑ useParams: URLの :type と :id 部分を取得するフック
//   例: /detail/movie/550 → useParams() → { type: 'movie', id: '550' }
import { fetchDetail, IMG_URL } from '../api/tmdb';
import { loadItems, saveItems, isSameItem, findSavedItem } from '../utils/storage';
// ↑ isSameItem / findSavedItem はコンポーネントの外で定義した「純粋な関数」。
//   useEffect の中から呼んでも依存配列に入れる必要がありません。
import type { MediaType, TitleDetail, WatchItem, WatchStatus } from '../types';

// 作品が見つからないときの表示
function NotFound() {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">😢</div>
      <h3>作品が見つかりませんでした</h3>
    </div>
  );
}

// ------------------------------------------
// 【解説】URL のチェックと画面の表示を分ける
//
// useParams() で取れる値は「ただの文字列（または undefined）」なので、
// /detail/abc/1 のような URL では type が 'movie' でも 'tv' でもありません。
// ここで正しい URL かを確かめ、正しいときだけ
// 型が確定した値（MediaType）を DetailContent に渡します。
// ------------------------------------------
function DetailPage() {
  const { type, id } = useParams();

  if ((type !== 'movie' && type !== 'tv') || !id) {
    return <NotFound />;
  }
  // ↑ この if を通過した後は、TypeScript が type を MediaType 型だと判断してくれる

  return <DetailContent type={type} id={id} />;
}

interface DetailContentProps {
  type: MediaType;
  id: string;
}

function DetailContent({ type, id }: DetailContentProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // 【解説】useState<型>(初期値)
  // 初期値が null だけだと「null しか入らない」と推測されてしまうので、
  // <TitleDetail | null> のように入れてよい型を明示します。
  const [movie, setMovie] = useState<TitleDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // レビュー関連のstate
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // 記録状態（null = 未記録）
  const [status, setStatus] = useState<WatchStatus | null>(null);
  const [toast, setToast] = useState(''); // トースト通知メッセージ

  // ------------------------------------------
  // 【解説】useEffect
  //
  // useEffect(関数, [依存配列]);
  //
  // 依存配列の値が変わるたびに関数が実行される。
  // [id, type] なので、別の作品を開くたびに
  // APIから作品情報を取得します。
  // （id が同じでも movie ↔ tv が変われば別作品なので type も必要）
  //
  // 6th Man では「ボタンを押した時」に関数を呼びましたが、
  // useEffect は「画面が表示された時」に自動で実行されます。
  //
  // 【解説】ignore フラグ（古いレスポンス対策）
  // 作品を素早く切り替えると、前の作品の通信が後から返ってきて
  // 表示が古い作品で上書きされることがあります。
  // クリーンアップ関数（return の中）で ignore = true にしておき、
  // 古い通信の結果は画面に反映しないようにしています。
  // ------------------------------------------
  useEffect(() => {
    let ignore = false;

    async function fetchMovie() {
      setLoading(true);

      // LocalStorageから保存済みのレビューを復元
      const found = findSavedItem(id, type);
      setRating(found?.rating || 0);
      setReview(found?.review || '');
      setTags(found?.tags || []);
      setStatus(found?.status || null);
      // ↑ ?. (オプショナルチェーン): found が undefined でもエラーにならない

      try {
        const data = await fetchDetail(type, id);
        // ↑ type が 'movie' なら /movie/123、'tv' なら /tv/456 を取得
        if (!ignore) setMovie(data);
      } catch (error) {
        console.error('取得エラー:', error);
        if (!ignore) setMovie(null); // 「作品が見つかりませんでした」を表示
      }
      if (!ignore) setLoading(false);
    }

    fetchMovie();

    return () => {
      ignore = true;
    };
  }, [id, type]);

  // 作品をLocalStorageに保存する
  function saveMovie(newStatus: WatchStatus, newRating: number, newReview: string, newTags: string[]) {
    if (!movie) return;

    const saved = loadItems();
    // 既存データを探す
    const index = saved.findIndex((m) => isSameItem(m, id, type));

    const movieData: WatchItem = {
      id: movie.id,
      media_type: type,
      title: movie.title || movie.name || '',
      poster_path: movie.poster_path,
      release_date: movie.release_date || movie.first_air_date,
      vote_average: movie.vote_average,
      genres: movie.genres ? movie.genres.map((g) => g.name) : [],
      overview: movie.overview,
      status: newStatus,
      rating: newRating,
      review: newReview,
      tags: newTags,
      savedAt: new Date().toISOString()
    };

    if (index !== -1) {
      saved[index] = movieData; // 上書き
    } else {
      saved.push(movieData); // 新規追加
    }

    saveItems(saved);
  }

  // 「観た」ボタン
  function handleWatched() {
    const newStatus = status === 'watched' ? null : 'watched';
    setStatus(newStatus);
    if (newStatus) {
      saveMovie(newStatus, rating, review, tags);
    } else {
      removeMovie();
    }
  }

  // 「観たい」ボタン
  function handleWatchlist() {
    const newStatus = status === 'watchlist' ? null : 'watchlist';
    setStatus(newStatus);
    if (newStatus) {
      saveMovie(newStatus, rating, review, tags);
    } else {
      removeMovie();
    }
  }

  // 記録を削除
  function removeMovie() {
    const saved = loadItems();
    const filtered = saved.filter((m) => !isSameItem(m, id, type));
    saveItems(filtered);
    setRating(0);
    setReview('');
    setTags([]);
    setStatus(null);
  }

  // レビューを保存
  function handleSaveReview() {
    if (!status) {
      setStatus('watched');
      saveMovie('watched', rating, review, tags);
    } else {
      saveMovie(status, rating, review, tags);
    }
    // トースト通知を表示（2秒後に自動で消える）
    setToast('✓ 保存しました！');
    setTimeout(() => setToast(''), 2000);
  }

  // レビューを削除
  function handleDeleteReview() {
    setRating(0);
    setReview('');
    setTags([]);
    if (status) {
      saveMovie(status, 0, '', []);
    }
  }

  // タグを追加（Enterキーで）
  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && tagInput.trim()) {
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
        // ↑ スプレッド構文: 既存の配列を展開して新要素を追加
      }
      setTagInput('');
    }
  }

  // タグを削除
  function removeTag(tagToRemove: string) {
    setTags(tags.filter((t) => t !== tagToRemove));
  }

  // ------------------------------------------
  // 【解説】「戻る」ボタン
  //
  // navigate(-1) は「ブラウザの戻る」と同じ動きです。
  // ただし、共有されたURLから詳細ページを直接開いた場合、
  // 1つ前のページはアプリの外（SNSや検索サイトなど）になってしまいます。
  //
  // React Router では、アプリ内で最初に表示したページの
  // location.key が 'default' になるため、
  // その場合は戻る代わりに検索ページ（'/'）へ移動します。
  // ------------------------------------------
  function handleBack() {
    if (location.key !== 'default') {
      navigate(-1);
    } else {
      navigate('/');
    }
  }

  // ★の表示
  function renderStars() {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          className={`star-btn ${i <= rating ? 'filled' : ''}`}
          onClick={() => setRating(i)}
        >
          ★
        </button>
      );
    }
    return stars;
  }

  // ローディング中
  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner"></div>
        <p>読み込み中...</p>
      </div>
    );
  }

  // 作品が見つからない
  if (!movie) {
    return <NotFound />;
  }

  const title = movie.title || movie.name || '';
  const releaseDate = movie.release_date || movie.first_air_date;

  return (
    <div className="fade-in">
      {/* 戻るボタン */}
      <button className="btn-back" onClick={handleBack}>
        ← 戻る
      </button>

      {/* 作品情報 */}
      <div className="detail-top">
        {movie.poster_path ? (
          <img
            className="detail-poster"
            src={`${IMG_URL}${movie.poster_path}`}
            alt={title}
          />
        ) : (
          <div className="detail-poster" style={{
            width: 180, height: 270, background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: 48
          }}>
            🎬
          </div>
        )}

        <div className="detail-info">
          <h1>{title}</h1>
          <div className="detail-meta">
            {releaseDate && (
              <span>📅 {releaseDate.substring(0, 4)}</span>
            )}
            {/* 【解説】(値 ?? 0) > 0: 値が undefined なら 0 として比較する */}
            {(movie.runtime ?? 0) > 0 && <span>⏱ {movie.runtime}分</span>}
            {(movie.number_of_seasons ?? 0) > 0 && (
              <span>📺 シーズン{movie.number_of_seasons}</span>
            )}
            {movie.vote_average !== undefined && movie.vote_average > 0 && (
              <span className="detail-rating">★ {movie.vote_average.toFixed(1)}</span>
            )}
          </div>

          {/* ジャンル表示 */}
          {movie.genres && movie.genres.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {movie.genres.map((g) => (
                <span key={g.id} className="tag">{g.name}</span>
              ))}
            </div>
          )}

          <p className="detail-overview">{movie.overview || 'あらすじ情報がありません'}</p>

          {/* アクションボタン */}
          <div className="detail-actions">
            <button
              className={`btn-watched ${status === 'watched' ? 'recorded' : ''}`}
              onClick={handleWatched}
            >
              {status === 'watched' ? '✓ 観た' : '👁 観た'}
            </button>
            <button
              className={`btn-watchlist ${status === 'watchlist' ? 'recorded' : ''}`}
              onClick={handleWatchlist}
            >
              {status === 'watchlist' ? '✓ 観たい' : '+ 観たい'}
            </button>
          </div>
        </div>
      </div>

      {/* レビューセクション */}
      <div className="review-section">
        <h3>📝 レビュー</h3>

        {/* 星評価 */}
        <div className="star-rating">{renderStars()}</div>

        {/* 感想入力 */}
        <textarea
          className="review-textarea"
          placeholder="感想を書いてみよう..."
          value={review}
          onChange={(e) => setReview(e.target.value)}
        />

        {/* タグ */}
        <div className="tags-input-wrap">
          {tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
              <button className="tag-remove" onClick={() => removeTag(tag)}>×</button>
            </span>
          ))}
          <input
            className="tag-input"
            type="text"
            placeholder="タグ追加..."
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
          />
        </div>

        {/* 保存・削除・ホームボタン */}
        <div className="review-actions">
          <button className="btn-save-review" onClick={handleSaveReview}>
            保存する
          </button>
          <button className="btn-back" onClick={() => navigate('/')} style={{ margin: 0 }}>
            🏠 検索に戻る
          </button>
          {(rating > 0 || review) && (
            <button className="btn-delete-review" onClick={handleDeleteReview}>
              レビューを削除
            </button>
          )}
        </div>
      </div>

      {/* トースト通知 */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default DetailPage;
