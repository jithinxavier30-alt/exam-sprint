import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// "single" makes one HTML file for a quick look, without cloud sign-in.
export default defineConfig(({ mode }) => ({
  base: './',
  define: { __CLOUD__: JSON.stringify(mode !== 'single') },
  plugins: [react(), tailwind(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
}));
