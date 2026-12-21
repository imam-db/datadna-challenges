/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset paths: dist/ can be served from any subfolder.
  base: './',
  plugins: [react(), tailwindcss()],
  // The data is a separate file (ADR 0006); the bundle is ECharts and React, about 0.9 MB, one chunk.
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
