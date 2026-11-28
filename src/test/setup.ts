// ============================================
// setup.ts - すべてのテストの前に読み込まれる共通設定
// ============================================

import '@testing-library/jest-dom/vitest';
// ↑ expect(...).toBeInTheDocument() などの DOM 用マッチャーを追加
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// テストごとに画面・LocalStorage・モックをリセットして、
// テスト同士が影響し合わないようにする
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
