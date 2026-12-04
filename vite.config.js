import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { resolve } from 'node:path';

/* Two apps, two addresses:  /  = community app (phone),  /ops/ = authority command dashboard (desktop).
   `npm run dev:phone` serves both over HTTPS on your Wi-Fi so a phone can use GPS and the microphone.
   The API is proxied through the same address, so the phone only needs one URL. */
export default defineConfig(({ mode }) => ({
  plugins: mode === 'phone' ? [basicSsl()] : [],
  server: {
    host: mode === 'phone' ? true : 'localhost',
    proxy: {
      '/api': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/health': { target: 'http://127.0.0.1:8001', changeOrigin: true },
    },
  },
  preview: { proxy: { '/api': 'http://127.0.0.1:8001', '/health': 'http://127.0.0.1:8001' } },
  build: { rollupOptions: { input: { community: resolve(import.meta.dirname, 'index.html'), ops: resolve(import.meta.dirname, 'ops/index.html') } } },
}));
