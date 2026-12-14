import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');

  /*
   * Basispfad der App.
   *
   * Normalerweise "/". Auf der Produktwebseite liegt die App unter "/app/",
   * weil beide Dienste sich eine Domain teilen — dort wird BASIS_PFAD beim
   * Bauen gesetzt. Ohne diesen Pfad zeigten alle erzeugten Verweise auf
   * Dateien ins Leere.
   */
  const basis = env.BASIS_PFAD || '/';

  return {
    base: basis,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
