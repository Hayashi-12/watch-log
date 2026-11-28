import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/watch-log/',
  // Vitest（テスト）の設定
  test: {
    environment: 'jsdom', // ブラウザの代わりに jsdom で DOM を再現
    setupFiles: './src/test/setup.js',
  },
})