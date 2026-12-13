import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      // Process entry points only wire things together.
      exclude: ['src/server.ts', 'src/seed.ts'],
      reporter: ['text', 'html'],
    },
  },
});
