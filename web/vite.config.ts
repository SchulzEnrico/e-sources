import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
// @ts-ignore – @types/node ist nicht installiert; node:http gibt es im Dev-Server immer
import { request } from 'node:http';
// @ts-ignore – wie oben
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
// @ts-ignore – wie oben
import { fileURLToPath } from 'node:url';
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
 * A477 (F-80, Schritt 2): Dienst für die Desktop-App. Er hält die letzte vollständige Fassung vor, damit E-Sources auch ohne
 * Internet startet. Eingerichtet wird er nur in der App (src/workspace/desktop.ts), im Browser bleibt alles wie bisher.
 * Die Startseite kommt zuerst frisch aus dem Netz (GitHub erlaubt sonst 10 Minuten alten Zwischenspeicher), erst bei Fehler oder nach 5 Sekunden aus dem Speicher. Eine neue Fassung wird im
 * Hintergrund ganz geladen und übernimmt erst, wenn kein Fenster mehr offen ist – so mischen sich nie zwei Fassungen.
 */
export function offlineSource(build: string, files: string[]): string {
  return `const C='e-sources-${build}',F=${JSON.stringify(files)};
const B=new URL('./',self.location),U=new Set(F.map(f=>new URL(f,B).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('e-sources-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==B.origin)return;
const page=u.pathname===B.pathname||u.pathname===B.pathname+'index.html';
if(r.mode==='navigate'&&!page)return;
if(page){const old=()=>caches.open(C).then(c=>c.match('./'));
const net=fetch(r.url,{cache:'no-cache'}).then(a=>{if(!a.ok)throw 0;return a});
const slow=new Promise((_,x)=>setTimeout(x,5000));
e.respondWith(Promise.race([net,slow]).catch(()=>old().then(a=>a||net)));return}
if(U.has(u.pathname))e.respondWith(caches.open(C).then(c=>c.match(u.pathname)).then(a=>a||fetch(r)))});
`;
}
const PUBLIC_FILES = ['app-icon.svg', 'favicon.svg', 'logo-app.svg', 'favicon-32x32.png', 'icon-192.png', 'send-icon.svg', 'site.webmanifest'];
function offline(): Plugin {
  return {
    name: 'e-sources-offline',
    apply: 'build',
    generateBundle(_o, bundle) {
      const files = ['./', ...PUBLIC_FILES, ...Object.keys(bundle).filter((f) => f !== 'index.html' && f !== 'version.json' && !f.endsWith('.map'))];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: offlineSource(BUILD_ID, files) });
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

/**
 * V305 (Enrico 11:02 „ich will da nie etwas auswählen müssen – das soll immer automatisch gehen“): Briefkasten über den
 * Dev-Server. /__briefkasten/ meldet sich, /__briefkasten/<an|von>-<Name>.json liest (GET) bzw. schreibt (PUT) die Datei
 * in docs/Briefkasten/ neben diesem Ordner. Nur beim Entwickeln, nur diese Dateinamen, höchstens 1 MB.
 */
const BOX_DIR = fileURLToPath(new URL('../docs/Briefkasten/', import.meta.url));
const BOX_FILE = /^(an|von)-[\p{L}\p{N}-]{1,40}\.json$/u;
function briefkasten(): Plugin {
  return {
    name: 'e-sources-briefkasten',
    configureServer(server) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      server.middlewares.use('/__briefkasten', async (req: any, res: any) => {
        const send = (code: number, body: string, type = 'application/json; charset=utf-8') => {
          res.statusCode = code;
          res.setHeader('Content-Type', type);
          res.setHeader('Cache-Control', 'no-store');
          res.end(body);
        };
        const name = decodeURIComponent(((req.url ?? '/') as string).split('?')[0].replace(/^\/+/, ''));
        if (!name) return send(200, JSON.stringify({ briefkasten: true, ordner: 'docs/Briefkasten' }));
        if (!BOX_FILE.test(name)) return send(400, '{"fehler":"Dateiname"}');
        const file = BOX_DIR + name;
        try {
          if (req.method === 'GET') return send(200, await readFile(file, 'utf8'));
          if (req.method !== 'PUT') return send(405, '{"fehler":"nur GET und PUT"}');
          let body = '';
          for await (const c of req) {
            body += c;
            if (body.length > 1_000_000) return send(413, '{"fehler":"zu groß"}');
          }
          JSON.parse(body); // nur gültiges JSON landet im Ordner
          await mkdir(BOX_DIR, { recursive: true });
          // erst ganz schreiben, dann umbenennen – nie eine halbe Datei
          await writeFile(file + '.tmp', body, 'utf8');
          await rename(file + '.tmp', file);
          return send(200, '{"ok":true}');
        } catch (e) {
          const code = (e as { code?: string }).code === 'ENOENT' ? 404 : 400;
          return send(code, JSON.stringify({ fehler: String((e as Error).message ?? e) }));
        }
      });
    },
  };
}

// F-120: Online unter schulzenrico.github.io/e-sources/ – beim Bauen mit diesem Unterpfad,
// beim Entwickeln (npm run dev) wie bisher unter http://localhost:2910/.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/e-sources/' : '/',
  plugins: [react(), buildId(), offline(), preview(), briefkasten()],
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
