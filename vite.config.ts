import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  // w trybie deweloperskim zapytania /api trafiają do lokalnego serwera AI (npm run server)
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: {
    rollupOptions: {
      // biblioteki zmieniają się rzadziej niż kod aplikacji – osobny plik zostaje w pamięci przeglądarki po kolejnych wdrożeniach
      output: { manualChunks: (id: string) => (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id) ? 'vendor-react' : /node_modules\/(lucide-react|tailwind-merge|clsx)\//.test(id) ? 'vendor-ui' : undefined) },
    },
  },
  test: { environment: 'node' },
} as any)
