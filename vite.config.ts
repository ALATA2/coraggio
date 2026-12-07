import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base relativa ('./') garantisce compatibilità su GitHub Pages
// indipendentemente dal nome del repository (es. username.github.io/repo-name/)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
