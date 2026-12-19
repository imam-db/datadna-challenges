/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset paths: dist/ can be served from any subfolder.
  base: './',
  plugins: [react(), tailwindcss()],
  // The bundle carries ECharts plus the inlined dataset (about 0.5 MB); one chunk is fine for a static dashboard.
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
