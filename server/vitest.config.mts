import { resolve } from 'node:path';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: {
    alias: {
      src: resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    environment: 'node',
    setupFiles: ['./test-console-silencer.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      include: ['src/**/*.{js,ts}'],
      exclude: [
        '**/*main.{js,ts}',
        '**/*.decorator.{js,ts}',
        '**/*.dto.{js,ts}',
        '**/*.entity.{js,ts}',
        '**/*.enum.{js,ts}',
        '**/*.exception.{js,ts}',
        '**/*.mock.{js,ts}',
        '**/*.module.{js,ts}',
        '**/*.payload.{js,ts}',
        '**/*.settings.{js,ts}',
      ],
    },
  },
});
