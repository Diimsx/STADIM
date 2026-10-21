import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    // Belum ada test di Fase 0; jangan gagal hanya karena tidak ada file test.
    passWithNoTests: true,
  },
});
