import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
// @ts-ignore – @types/node ist nicht installiert; node:http gibt es im Dev-Server immer
import { request } from 'node:http';
import { previewTarget } from './src/workspace/inspect';

/**
 * F-168: Build-Kennung (Zeitpunkt des Bauens bzw. des Dev-Server-Starts). Sie steckt im Code
 * (__BUILD_ID__) und zusätzlich in version.json neben index.html. Die Oberfläche fragt diese kleine
 * Datei ab und zeigt „Neue Version verfügbar“, sobald dort eine andere Kennung steht.
 */
const BUILD_ID = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
const versionJson = () => JSON.stringify({ build: BUILD_ID });

function buildId(): Plugin {
  return {
    name: 'e-sources-build-id',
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

/**
 * V210 (F-200 Untersuchen, Doc V210 U5): Umleitung für eigene lokale Seiten – /vorschau/4000/x holt
 * http://localhost:4000/x. So kommt die Seite vom selben Ursprung wie E-Sources und lässt sich im
 * Untersuchen-Slot lesen. Nur beim Entwickeln (npm run dev), nur localhost.
 */
function preview(): Plugin {
  return {
    name: 'e-sources-vorschau',
    configureServer(server) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      server.middlewares.use((req: any, res: any, next: () => void) => {
        const t = previewTarget((req.url ?? '').split('?')[0]);
        if (!t) return next();
        const query = (req.url ?? '').includes('?') ? (req.url ?? '').slice((req.url ?? '').indexOf('?')) : '';
        const up = request(
          { host: 'localhost', port: t.port, path: t.rest + query, method: req.method, headers: { ...req.headers, host: `localhost:${t.port}` } },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (r: any) => {
            res.writeHead(r.statusCode ?? 502, r.headers);
            r.pipe(res);
          },
        );
        up.on('error', () => {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(`Unter localhost:${t.port} läuft gerade nichts – erst den Server der Seite starten.`);
        });
        req.pipe(up);
      });
    },
  };
}

// F-120: Online unter schulzenrico.github.io/e-sources/ – beim Bauen mit diesem Unterpfad,
// beim Entwickeln (npm run dev) wie bisher unter http://localhost:2910/.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/e-sources/' : '/',
  plugins: [react(), buildId(), preview()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  server: {
    port: 2910,
    strictPort: true, // Fehlermeldung statt Ausweichen, falls 2910 belegt ist
    // Ab Stufe 3/4 spricht die Oberfläche mit dem Spring-Boot-Server.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  test: {
    environment: 'node',
    // V272: Bericht-Tests (z. B. qr.test.ts) brauchen auf dem GitHub-Rechner gelegentlich über 5 s – dann fiel der
    // Online-Bau aus (V248, V264, V271). Großzügige Grenze statt Einzelausnahmen.
    testTimeout: 30000,
  },
}));
