import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    restoreMocks: true,
    coverage: {
      reportsDirectory: 'coverage/client',
    },
  },
});
