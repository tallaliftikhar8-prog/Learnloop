import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev (npm run dev) the API is proxied to the Node server on :5000.
// In production the Node server serves client/dist itself (monolith).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } }
});
