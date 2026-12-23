import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), vueJsx()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    proxy: {
      '/shiki-api': {
        target: 'https://shikimori.one', // или https://shikimori.io, если .one недоступен
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/shiki-api/, '/api'),
        headers: {
          'User-Agent': 'DiaChankaSite/1.0' // Обязательный заголовок для Shikimori
        }
      }
    }
  }
})
