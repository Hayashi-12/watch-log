// ============================================
// StatsPage.tsx - 視聴統計ダッシュボード
//
// 【解説】Recharts の使い方
// Chart.jsはcanvasに描画しましたが、
// RechartsはReactコンポーネントとしてグラフを書けます。
// <BarChart>, <Bar> などをJSXで並べるだけ。
//
// 【解説】グラフの種類の選び方
// 以前はジャンル別を円グラフで表示していましたが、
// 「どのジャンルが多いか」を比べるには、長さで比べられる横棒グラフの方が読み取りやすく、
// ジャンルが増えても色を増やす必要がありません。
// ============================================

import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, LabelList,
  ResponsiveContainer
} from 'recharts';
// ↑ Rechartsのコンポーネントを必要な分だけインポート
import { Film, Star, MessageSquareText, ChartNoAxesColumn } from 'lucide-react';
import { loadItems } from '../utils/storage';
import { useColorScheme } from '../hooks/useColorScheme';
import PageHeader from './ui/PageHeader';
import EmptyState from './ui/EmptyState';

// ------------------------------------------
// グラフの色（ライト／ダークで別々に用意）
// CSS の変数は SVG の属性では使えないため、JavaScript で切り替えます。
// バーの色は背景とのコントラストが 3:1 以上になることを確認済み。
// ------------------------------------------
const CHART_THEME = {
  light: { bar: '#d7263d', text: '#000000', subText: '#6c6c70', grid: 'rgba(60,60,67,0.18)', tooltipBg: '#ffffff', cursor: 'rgba(118,118,128,0.12)' },
  dark: { bar: '#ff6961', text: '#ffffff', subText: '#98989f', grid: 'rgba(84,84,88,0.6)', tooltipBg: '#2c2c2e', cursor: 'rgba(118,118,128,0.24)' },
};

const MAX_GENRES = 8; // ジャンルは多い順に8つまで表示

function StatsPage() {
  // 「観た」作品だけを最初の表示時に読み込む（useState の遅延初期化）
  const [movies] = useState(() => loadItems().filter((m) => m.status === 'watched'));
  const theme = CHART_THEME[useColorScheme()];

  // ------------------------------------------
  // 統計データの計算
  // ------------------------------------------

  // 総視聴数
  const totalWatched = movies.length;

  // 平均評価
  const ratedMovies = movies.filter((m) => m.rating > 0);
  const avgRating = ratedMovies.length > 0
    ? (ratedMovies.reduce((sum, m) => sum + m.rating, 0) / ratedMovies.length).toFixed(1)
    : '–';
  // ↑ reduce: 配列を1つの値にまとめる関数
  //   例: [3, 4, 5].reduce((sum, n) => sum + n, 0) → 12

  // レビュー数
  const reviewCount = movies.filter((m) => m.review && m.review.trim()).length;

  // ジャンル別の集計（横棒グラフ用）
  function getGenreData() {
    const genreCounts: Record<string, number> = {};
    movies.forEach((m) => {
      if (m.genres) {
        m.genres.forEach((genre) => {
          genreCounts[genre] = (genreCounts[genre] || 0) + 1;
        });
      }
    });

    // オブジェクトを配列に変換してソート
    return Object.entries(genreCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, MAX_GENRES);
    // ↑ Object.entries: { a: 1, b: 2 } → [['a', 1], ['b', 2]]
  }

  // 評価分布（棒グラフ用）
  function getRatingData() {
    const counts = [0, 0, 0, 0, 0]; // ★1〜★5
    movies.forEach((m) => {
      if (m.rating >= 1 && m.rating <= 5) {
        counts[m.rating - 1]++;
      }
    });
    return counts.map((count, i) => ({
      name: '★' + (i + 1),
      count: count
    }));
  }

  const genreData = getGenreData();
  const ratingData = getRatingData();

  // グラフにマウスを乗せたときの吹き出しの見た目
  const tooltipProps = {
    cursor: { fill: theme.cursor },
    contentStyle: {
      background: theme.tooltipBg,
      border: 'none',
      borderRadius: 12,
      boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
      color: theme.text,
      fontSize: 13,
    },
    labelStyle: { color: theme.text, fontWeight: 600 },
    itemStyle: { color: theme.subText },
  };

  return (
    <div className="page">
      <PageHeader title="統計" subtitle="あなたの視聴傾向" />

      {/* 統計の数字（ウィジェット風のタイル） */}
      <div className="stat-tiles">
        <div className="stat-tile">
          <div className="stat-label"><Film size={14} aria-hidden="true" />視聴作品</div>
          <div className="stat-value">{totalWatched}<span className="stat-unit">本</span></div>
        </div>
        <div className="stat-tile">
          <div className="stat-label"><Star size={14} aria-hidden="true" />平均評価</div>
          <div className="stat-value">{avgRating}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label"><MessageSquareText size={14} aria-hidden="true" />レビュー</div>
          <div className="stat-value">{reviewCount}<span className="stat-unit">件</span></div>
        </div>
      </div>

      {/* データがない場合 */}
      {totalWatched === 0 && (
        <EmptyState
          icon={<ChartNoAxesColumn size={30} />}
          title="まだデータがありません"
          message="作品を「観た」に記録すると、ここに統計が表示されます"
        />
      )}

      {/* ジャンル別 横棒グラフ */}
      {genreData.length > 0 && (
        <section className="group" aria-labelledby="genre-heading">
          <h2 className="group-title" id="genre-heading">ジャンル別の視聴数</h2>
          <div className="group-card chart-card">
            {/*
              【解説】ResponsiveContainer
              親要素の幅に合わせてグラフを自動リサイズする。
              Rechartsでグラフを作る時は基本これで囲みます。
              高さはジャンルの数に合わせて決めています（1本あたり 36px）。
            */}
            <ResponsiveContainer width="100%" height={genreData.length * 36 + 8}>
              <BarChart data={genreData} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 8 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fill: theme.text, fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tooltipProps} formatter={(value) => [`${value}本`, '視聴数']} />
                <Bar dataKey="value" fill={theme.bar} radius={[0, 4, 4, 0]} barSize={18} name="視聴数">
                  {/* 棒の右端に本数を表示（色ではなく文字でも値が分かるように） */}
                  <LabelList dataKey="value" position="right" fill={theme.subText} fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* 読み上げソフト向けに、同じ内容を表でも用意 */}
            <table className="visually-hidden">
              <caption>ジャンル別の視聴数</caption>
              <thead><tr><th>ジャンル</th><th>視聴数</th></tr></thead>
              <tbody>
                {genreData.map((g) => (
                  <tr key={g.name}><td>{g.name}</td><td>{g.value}本</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 評価分布 棒グラフ */}
      {ratedMovies.length > 0 && (
        <section className="group" aria-labelledby="rating-heading">
          <h2 className="group-title" id="rating-heading">評価の分布</h2>
          <div className="group-card chart-card">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ratingData} margin={{ top: 20, right: 12, bottom: 0, left: 12 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: theme.subText, fontSize: 13 }}
                  axisLine={{ stroke: theme.grid }}
                  tickLine={false}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip {...tooltipProps} formatter={(value) => [`${value}本`, '作品数']} />
                <Bar dataKey="count" fill={theme.bar} radius={[4, 4, 0, 0]} maxBarSize={44} name="作品数">
                  <LabelList
                    dataKey="count"
                    position="top"
                    fill={theme.subText}
                    fontSize={12}
                    formatter={(v: unknown) => (Number(v) > 0 ? String(v) : '')}
                  />
                </Bar>
                {/*
                  radius: 棒の角を丸くする。
                  [左上, 右上, 右下, 左下] の順。
                */}
              </BarChart>
            </ResponsiveContainer>

            <table className="visually-hidden">
              <caption>評価の分布</caption>
              <thead><tr><th>評価</th><th>作品数</th></tr></thead>
              <tbody>
                {ratingData.map((r) => (
                  <tr key={r.name}><td>{r.name}</td><td>{r.count}本</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default StatsPage;
