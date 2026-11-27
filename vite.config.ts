import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  // w trybie deweloperskim zapytania /api trafiają do lokalnego serwera AI (npm run server)
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: { environment: 'node' },
} as any)
