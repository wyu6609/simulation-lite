import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  esbuild: {
    target: ['chrome80', 'safari15', 'firefox90'], legalComments: 'eof' },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'] },
      },
    },
    chunkSizeWarningLimit: 620,
  },
})
