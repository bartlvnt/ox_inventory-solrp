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
    // The sounds stay files (the SolRP fork's fxmanifest serves web/build/assets/*.wav too).
    assetsInlineLimit: (file, content) => !file.endsWith('.wav') && content.length < 64 * 1024,
    rolldownOptions: {
      output: {
        assetFileNames: 'assets/[name][extname]',
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
      },
    },
  },
});
