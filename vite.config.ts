import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps every asset path relative, so the same build works on
// GitHub Pages (/imagination-studio/) and on a local server.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    environmentOptions: { jsdom: { resources: 'usable', pretendToBeVisual: true } },
    testTimeout: 30000,
  },
});
