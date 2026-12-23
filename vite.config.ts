import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true
  },
  // React changes far less often than the game: its own file stays cached between releases.
  build: { rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } } }
});
