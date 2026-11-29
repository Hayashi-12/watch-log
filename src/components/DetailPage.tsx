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
import {
  ChevronLeft, Eye, Bookmark, Check, Star, Calendar, Clock, Tv, Film, X, SearchX,
} from 'lucide-react';
import { fetchDetail, IMG_URL, IMG_URL_BACKDROP } from '../api/tmdb';
import EmptyState from './ui/EmptyState';
import Spinner from './ui/Spinner';
import Toast from './ui/Toast';
import { loadItems, saveItems, isSameItem, findSavedItem } from '../utils/storage';
// ↑ isSameItem / findSavedItem はコンポーネントの外で定義した「純粋な関数」。
//   useEffect の中から呼んでも依存配列に入れる必要がありません。
import type { MediaType, TitleDetail, WatchItem, WatchStatus } from '../types';

// 作品が見つからないときの表示
function NotFound() {
  return (
    <div className="page">
      <EmptyState
        icon={<SearchX size={30} />}
        title="作品が見つかりませんでした"
        message="URL が正しいか確認してください"
      />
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
    setToast('保存しました');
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
  // ------------------------------------------
  // 【解説】日本語入力（IME）への対応
  // 漢字に変換するときの Enter でもタグが追加されてしまわないよう、
  // 変換中（isComposing が true）の Enter は無視します。
  // ------------------------------------------
  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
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

  // ------------------------------------------
  // 【解説】星評価のアクセシビリティ
  // role="radiogroup" と role="radio" を使うと、読み上げソフトが
  // 「評価、5つのうち4つ目を選択中」のように正しく伝えてくれます。
  // もう一度同じ星を押すと評価を取り消せるようにしています。
  // ------------------------------------------
  function renderStars() {
    return [1, 2, 3, 4, 5].map((i) => (
      <button
        key={i}
        type="button"
        role="radio"
        aria-checked={i <= rating}
        aria-label={`${i}つ星`}
        className="star-btn"
        onClick={() => setRating(rating === i ? 0 : i)}
      >
        <Star size={28} fill={i <= rating ? 'currentColor' : 'none'} strokeWidth={1.6} aria-hidden="true" />
      </button>
    ));
  }

  // ローディング中
  if (loading) {
    return <Spinner />;
  }

  // 作品が見つからない
  if (!movie) {
    return <NotFound />;
  }

  const title = movie.title || movie.name || '';
  const releaseDate = movie.release_date || movie.first_air_date;
  // 背景画像が無い作品は、ポスターを背景代わりに使う
  const heroImage = movie.backdrop_path
    ? `${IMG_URL_BACKDROP}${movie.backdrop_path}`
    : movie.poster_path
      ? `${IMG_URL}${movie.poster_path}`
      : null;

  return (
    <div className="page">
      {/* 背景画像（Apple TV アプリ風） */}
      <div className="detail-hero">
        {heroImage && <img src={heroImage} alt="" />}
        <button className="nav-back pressable" onClick={handleBack}>
          <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
          戻る
        </button>
      </div>

      {/* 作品情報 */}
      <div className="detail-header">
        <div className="detail-poster poster">
          {movie.poster_path ? (
            <img src={`${IMG_URL}${movie.poster_path}`} alt={`${title} のポスター`} />
          ) : (
            <Film size={40} aria-hidden="true" />
          )}
        </div>

        <div className="detail-info">
          <h1 className="detail-title">{title}</h1>
          <div className="detail-meta">
            {releaseDate && (
              <span><Calendar size={14} aria-hidden="true" />{releaseDate.substring(0, 4)}</span>
            )}
            {/* 【解説】(値 ?? 0) > 0: 値が undefined なら 0 として比較する */}
            {(movie.runtime ?? 0) > 0 && (
              <span><Clock size={14} aria-hidden="true" />{movie.runtime}分</span>
            )}
            {(movie.number_of_seasons ?? 0) > 0 && (
              <span><Tv size={14} aria-hidden="true" />シーズン{movie.number_of_seasons}</span>
            )}
            {movie.vote_average !== undefined && movie.vote_average > 0 && (
              <span className="detail-rating">
                <Star size={14} fill="currentColor" aria-hidden="true" />
                <span aria-label={`TMDB 評価 ${movie.vote_average.toFixed(1)}`}>
                  {movie.vote_average.toFixed(1)}
                </span>
              </span>
            )}
          </div>

          {/* ジャンル表示 */}
          {movie.genres && movie.genres.length > 0 && (
            <ul className="pill-list" aria-label="ジャンル">
              {movie.genres.map((g) => (
                <li key={g.id} className="pill">{g.name}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* アクションボタン（aria-pressed で「記録済みかどうか」を伝える） */}
      <div className="detail-actions">
        <button
          className={`btn pressable ${status === 'watched' ? 'btn-filled' : 'btn-gray'}`}
          aria-pressed={status === 'watched'}
          onClick={handleWatched}
        >
          {status === 'watched'
            ? <Check size={18} strokeWidth={2.6} aria-hidden="true" />
            : <Eye size={18} aria-hidden="true" />}
          観た
        </button>
        <button
          className={`btn pressable ${status === 'watchlist' ? 'btn-filled' : 'btn-gray'}`}
          aria-pressed={status === 'watchlist'}
          onClick={handleWatchlist}
        >
          {status === 'watchlist'
            ? <Check size={18} strokeWidth={2.6} aria-hidden="true" />
            : <Bookmark size={18} aria-hidden="true" />}
          観たい
        </button>
      </div>

      <p className="detail-overview">{movie.overview || 'あらすじ情報がありません'}</p>

      {/* レビュー */}
      <section className="group" aria-labelledby="review-heading">
        <h2 className="group-title" id="review-heading">レビュー</h2>
        <div className="group-card review-card">
          <div className="field">
            <span className="field-label" id="rating-label">評価</span>
            <div className="star-rating" role="radiogroup" aria-labelledby="rating-label">
              {renderStars()}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="review-text">感想</label>
            <textarea
              id="review-text"
              className="textarea"
              placeholder="感想を書いてみよう…"
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="tag-input">タグ</label>
            <div className="tags-input-wrap">
              {tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                  <button
                    type="button"
                    className="tag-remove"
                    onClick={() => removeTag(tag)}
                    aria-label={`タグ「${tag}」を削除`}
                  >
                    <X size={14} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                id="tag-input"
                className="tag-input"
                type="text"
                enterKeyHint="done"
                placeholder="「泣ける」など入力して Enter"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
              />
            </div>
          </div>

          <div className="review-actions">
            {rating > 0 || review ? (
              <button type="button" className="btn-plain destructive" onClick={handleDeleteReview}>
                レビューを削除
              </button>
            ) : (
              <span />
            )}
            <button type="button" className="btn btn-filled pressable" onClick={handleSaveReview}>
              保存する
            </button>
          </div>
        </div>
      </section>

      {/* トースト通知 */}
      {toast && <Toast message={toast} />}
    </div>
  );
}

export default DetailPage;
