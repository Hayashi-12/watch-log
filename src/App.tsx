// ============================================
// App.tsx - アプリ全体の司令塔
//
// 【解説】状態の「リフトアップ」
// SearchPage の中で検索結果を管理すると、
// 詳細ページに移動した時点で SearchPage が消えて
// 状態もリセットされてしまいます。
//
// そこで検索の状態を App（親）で管理し、
// SearchPage に渡す（props）ことで、
// ページを移動しても検索結果が残るようにします。
// これを「状態のリフトアップ」と呼びます。
//
// 【解説】React.lazy によるコード分割
// 統計ページで使うグラフライブラリ（Recharts）はサイズが大きいため、
// 最初にまとめて読み込むとアプリの起動が遅くなります。
// lazy() で読み込んだコンポーネントは、そのページを開いたときに
// 初めてダウンロードされます。
// 読み込み中は <Suspense> の fallback（ローディング表示）が出ます。
// ============================================

import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Search, ListVideo, ChartNoAxesColumn, Clapperboard } from 'lucide-react';
// ↑ lucide: SF Symbols 風の線のアイコン。絵文字の代わりに使う

import SearchPage from './components/SearchPage';
import type { TitleSearchResult } from './api/tmdb';
import MyListPage from './components/MyListPage';
import DetailPage from './components/DetailPage';
import Spinner from './components/ui/Spinner';
const StatsPage = lazy(() => import('./components/StatsPage'));
// ↑ 統計ページは開いたときに読み込む（コード分割）
import './App.css';

// ナビゲーションの項目（上部バーと下部タブバーで共通）
const NAV_ITEMS = [
  { to: '/', label: '検索', Icon: Search },
  { to: '/mylist', label: 'マイリスト', Icon: ListVideo },
  { to: '/stats', label: '統計', Icon: ChartNoAxesColumn },
];

// ------------------------------------------
// 【解説】ページを移動したら一番上までスクロールする
// SPA ではページを切り替えてもスクロール位置が残ってしまうため、
// URL（pathname）が変わったときに先頭へ戻します。
// ------------------------------------------
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  // 検索の状態をAppで管理（リフトアップ）
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TitleSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  return (
    <BrowserRouter basename="/watch-log">
      <ScrollToTop />

      {/* ===== 上部バー（すりガラス） ===== */}
      <header className="navbar">
        <div className="navbar-inner">
          <NavLink to="/" className="brand" aria-label="WatchLog ホーム">
            <span className="brand-icon" aria-hidden="true">
              <Clapperboard size={17} strokeWidth={2.2} />
            </span>
            WatchLog
          </NavLink>
          {/* PC 幅のナビゲーション */}
          <nav className="top-nav" aria-label="メインメニュー">
            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} end={to === '/'}>
                <Icon size={16} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* ===== ページ本体 ===== */}
      <main className="main">
        <Routes>
          <Route path="/" element={
            <SearchPage
              query={searchQuery}
              setQuery={setSearchQuery}
              movies={searchResults}
              setMovies={setSearchResults}
              searched={hasSearched}
              setSearched={setHasSearched}
            />
          } />
          <Route path="/mylist" element={<MyListPage />} />
          <Route path="/detail/:type/:id" element={<DetailPage />} />
          <Route path="/stats" element={
            <Suspense fallback={<Spinner />}>
              <StatsPage />
            </Suspense>
          } />
        </Routes>
      </main>

      {/* ===== スマホ幅の下部タブバー（iPhone アプリ風） ===== */}
      <nav className="tab-bar" aria-label="タブ">
        {NAV_ITEMS.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </BrowserRouter>
  );
}

export default App;
