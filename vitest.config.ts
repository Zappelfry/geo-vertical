import { defineConfig } from 'vitest/config';

/**
 * Nur die Tests dieses Projekts.
 *
 * Ohne diese Eingrenzung würde Vitest auch die Tests der Produktwebseite
 * unter `design/Webseite/` einsammeln — zwei getrennte Projekte, die
 * unabhängig voneinander geprüft werden sollen.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['node_modules', 'dist', 'design'],
    environment: 'node',
  },
});
