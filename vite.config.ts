import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Toujours le même port : le navigateur range les CV par adresse (port compris).
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
})
