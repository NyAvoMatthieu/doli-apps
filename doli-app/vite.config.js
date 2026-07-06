import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api/dolibarr': {
        target: 'http://localhost:80/dolibarr-23.0.0/htdocs/api/index.php',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/dolibarr/, ''),
        headers: {
          'DOLAPIKEY': '0oWzYK7nyTScO9e24I0bf0RLuk61CM5z'
        }
      },
      '/api/sqlite': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sqlite/, '')
      }
    },
    allowedHosts:true
  }
})
