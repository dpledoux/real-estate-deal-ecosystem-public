import { defineConfig, configDefaults } from 'vitest/config'
import { resolve } from 'node:path'

// Stryker-only vitest config (Regression-Spine P6). Stryker mutates src/lib (the
// deal math + role projections); it only needs the PURE-LOGIC tests to kill those
// mutants. This is a STANDALONE config (NOT mergeConfig of vitest.config.ts --
// mergeConfig CONCATENATES arrays, so it can't NARROW `include`). It replicates the
// react/react-dom dedupe + the `@` alias, then scopes the run to src/lib tests and
// drops the design-system-coupled ones (react-dedupe / ds-barrel / ds-lib-freshness):
// those exercise DS *consumption*, not the lib logic, and crash inside Stryker's
// sandbox copy where the consumed DS resolves a SECOND React ("Cannot read
// properties of null (reading 'useRef')"), failing the dry run.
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
    include: ['src/lib/**/*.test.ts', 'src/lib/**/*.test.tsx'],
    exclude: [
      ...configDefaults.exclude,
      'src/lib/react-dedupe.acceptance.test.tsx',
      'src/lib/ds-barrel-imports.test.tsx',
      'src/lib/ds-lib-freshness.test.ts',
    ],
  },
})
