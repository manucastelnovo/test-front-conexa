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
      exclude: ['src/**/*.test.*', 'src/app/**', 'src/test-utils/**', 'src/services/fixtures/**'],
      // Coverage is not a goal: behavior is verified by feature specs and mutation checks.
      // Only the pure rules and API mapping keep a 100% floor (every branch there is reachable).
      thresholds: {
        'src/features/*/domain/**': { 100: true, perFile: true },
        'src/services/adapters/**': { 100: true, perFile: true },
      },
    },
  },
});
