import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// /api ile baslayan istekler gelistirme sirasinda Express sunucusuna (4000) aktarilir.
// Boylece istemci ve sunucu ayni adresten konusur, tarayici CORS sorunu cikarmaz.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
