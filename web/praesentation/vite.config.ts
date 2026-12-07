import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * V338 (F-280, Doc P-03 V337 Option B): eigene Kopie der Präsentation – abgezweigt vom Stand V337 (Commit fca05be).
 * Was in diesem Ordner liegt, ist die Präsentation unter schulzenrico.github.io/e-sources/praesentation/.
 * Änderungen an E-Sources (web/src) kommen nicht hierher, Änderungen hier gehen nicht zurück in die App.
 *
 * Bauen (im Ordner web):   npx vite build praesentation      → dist/praesentation/
 * Ansehen beim Entwickeln: npx vite praesentation             → http://localhost:2911/
 * Pakete: dieselben node_modules wie die App (web/node_modules). Tests laufen hier keine (keine *.test.ts).
 */
const BUILD_ID = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
const versionJson = () => JSON.stringify({ build: BUILD_ID });

// Wie in der App (F-168): version.json neben index.html, damit „Neue Version verfügbar“ hier ebenso funktioniert.
function buildId(): Plugin {
  return {
    name: 'praesentation-build-id',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: versionJson() });
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(versionJson());
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/e-sources/praesentation/' : '/',
  // Symbole und Manifest wie die App (web/public)
  publicDir: '../public',
  plugins: [react(), buildId()],
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    // Doc P-03 Q4/Q5: die Kopie startet immer als Präsentation (wie VITE_PRAES=1) – eigener Speicher esource.praes.crm.v1
    'import.meta.env.VITE_PRAES': JSON.stringify('1'),
  },
  build: { outDir: '../dist/praesentation', emptyOutDir: true },
  server: { port: 2911, strictPort: true },
}));
