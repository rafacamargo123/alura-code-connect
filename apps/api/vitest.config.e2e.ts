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
      // Never connected to: the e2e tests override the storage disk with an in-memory one.
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'unused',
      S3_ACCESS_KEY: 'unused',
      S3_SECRET_KEY: 'unused',
      S3_PUBLIC_URL: 'http://localhost:9000/unused',
    },
  },
});
