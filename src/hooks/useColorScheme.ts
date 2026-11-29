// ============================================
// useColorScheme.ts - 端末がライト／ダークどちらかを返すフック
//
// 【解説】なぜ必要か
// 画面の色は CSS の変数で自動的に切り替わりますが、
// グラフ（Recharts）は色を JavaScript で直接指定するため、
// 今どちらのモードかを JavaScript でも知る必要があります。
//
// 【解説】useSyncExternalStore
// React の外にある値（ここではブラウザのダークモード設定）を
// 読み取り、変わったら再描画してくれるフックです。
// ============================================

import { useSyncExternalStore } from 'react';

export type ColorScheme = 'light' | 'dark';

const QUERY = '(prefers-color-scheme: dark)';

// テスト環境（jsdom）には matchMedia が無いので、そのときはライト扱い
function getMediaQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(QUERY)
    : null;
}

function subscribe(onChange: () => void) {
  const mq = getMediaQuery();
  mq?.addEventListener('change', onChange);
  return () => mq?.removeEventListener('change', onChange);
}

function getSnapshot(): ColorScheme {
  return getMediaQuery()?.matches ? 'dark' : 'light';
}

export function useColorScheme(): ColorScheme {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'light');
}
