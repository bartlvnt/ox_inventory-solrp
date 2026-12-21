import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: false,
  build: {
    outDir: 'build',
    target: 'esnext',
    emptyOutDir: true,
    // SolRP: the fonts are inlined into the CSS, because the release fxmanifest serves only
    // web/build/assets/*.js and *.css (and web/images/*.png).
    assetsInlineLimit: 64 * 1024,
    rolldownOptions: {
      output: {
        assetFileNames: 'assets/[name][extname]',
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
      },
    },
  },
});
