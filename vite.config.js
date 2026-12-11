import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Requests to /api are forwarded to the Express backend on port 5000.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})