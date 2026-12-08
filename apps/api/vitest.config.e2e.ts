import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Test-only secret (not used anywhere else).
    env: {
      JWT_SECRET: 'e2e-test-secret-at-least-32-bytes-long!!',
      // Never connected to: the e2e tests override the Drizzle provider with PGlite.
      DATABASE_URL: 'postgres://unused:unused@localhost:5432/unused',
    },
  },
});
