import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.*', 'src/app/**', 'src/test/**'],
      // A floor against regressions, not a target: behavior-first tests are the goal.
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
        // Pure rules and API mapping: every branch is reachable, so every branch is tested.
        'src/features/*/domain/**': { 100: true, perFile: true },
        'src/services/adapters/**': { 100: true, perFile: true },
      },
    },
  },
});
