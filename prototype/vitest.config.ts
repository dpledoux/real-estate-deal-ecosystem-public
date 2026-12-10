import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'

export default defineConfig({
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      // Regression-Spine P4 -- a RATCHET on the pure logic layer (src/lib: the deal
      // math + role projections). vitest is the test mechanism for this layer (the UI
      // is covered by the Playwright e2e suite), so the gate is scoped here where the
      // numbers are meaningful and stable. `all: true` gives a fixed denominator (every
      // lib file, even one no test imports yet), so adding an untested file LOWERS
      // coverage and trips the gate. Thresholds sit a few points below the current
      // levels (lines 85.9 / stmts 84.8 / funcs 95.9 / branches 77.2 as of 2026-06-06):
      // they catch a real regression without flaking on trivial line-count drift.
      // Raise them as coverage climbs; NEVER lower them to turn a red build green.
      provider: 'v8',
      all: true,
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/**/*.test.ts'],
      reporter: ['text-summary'],
      thresholds: {
        lines: 83,
        statements: 82,
        functions: 92,
        branches: 74,
      },
    },
  },
})
