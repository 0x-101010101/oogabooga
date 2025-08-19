import { join } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    alias: {
      '~graph': join(__dirname, '../src'),
      '~test': join(__dirname, '.'),
    },
    benchmark: {
      outputFile: './bench/report.json',
      reporters: ['verbose'],
    },
    coverage: {
      reporter: ['text', 'json', 'html'],
      exclude: [
        '**/errors/utils.ts',
        '**/_cjs/**',
        '**/_esm/**',
        '**/_types/**',
        '**/*.test.ts',
        '**/test/**',
      ],
    },
    environment: 'node',
    include: ['../**/*.test.ts', 'test/**/*.test.ts'],
    setupFiles: [join(__dirname, './setupFiles.ts')],
    globalSetup: [join(__dirname, './globalSetup.ts')],
    testTimeout: 10_000,
  },
})
