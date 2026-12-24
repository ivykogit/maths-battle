import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so tests do not load the PWA and Tailwind plugins.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'src/**/*.test.ts'],
  },
});
