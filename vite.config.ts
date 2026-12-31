import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// SINGLE=1 inlines everything into one HTML file (handy for an offline booth machine).
// @ts-ignore node global, no @types/node needed for one flag
const single = !!process.env.SINGLE;
// @ts-ignore
const endless = process.env.VITE_ENDLESS === '1';

export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), ...(endless ? [{ name: 'endless-title', transformIndexHtml: (h: string) => h.replace('ARCADIA: One World. Infinite Play.', 'ARCADIA Endless').replace('Seven games. Seven places. One arcade.', 'Seven games. One endless run each.').replace(/Players tour a pixel world map.*?booth mode\./, 'Every game is one endless run that keeps getting harder, with no levels.') }] : []), ...(single ? [viteSingleFile()] : [])],
  build: single
    ? { target: 'es2022' }
    : {
        target: 'es2022',
        rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client'], motion: ['framer-motion'] } } },
      },
});
