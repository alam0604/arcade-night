import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// SINGLE=1 inlines everything into one HTML file (handy for an offline booth machine).
// @ts-ignore node global, no @types/node needed for one flag
const single = !!process.env.SINGLE;

export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), ...(single ? [viteSingleFile()] : [])],
  build: single
    ? { target: 'es2022' }
    : {
        target: 'es2022',
        rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client'], motion: ['framer-motion'] } } },
      },
});
