// 【解説】vitest/config の defineConfig を使うと、
// Vite の設定に加えて test（Vitest）の設定にも型チェックが効く
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/watch-log/',
  // Vitest（テスト）の設定
  test: {
    environment: 'jsdom', // ブラウザの代わりに jsdom で DOM を再現
    setupFiles: './src/test/setup.ts',
  },
})
