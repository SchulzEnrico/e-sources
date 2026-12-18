import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * A353 (F-282): ES-zen – eigene App für Ernährung und mentale Balance unter
 * schulzenrico.github.io/e-sources/es-zen/. Eigener Ordner, eigener Speicher (esource.zen.v1).
 * Aus web/src kommen nur kleine Bausteine (Symbole, Spracherkennung, Datei sichern) – keine E-Sources-Daten.
 *
 * Bauen (im Ordner web):   bash es-zen.sh            → dist/es-zen/
 * Ansehen beim Entwickeln: läuft mit `npm run dev`   → http://localhost:2910/es-zen/
 *                          oder allein `npx vite es-zen` → http://localhost:2912/
 */
const BUILD_ID = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);

/** Ohne Internet nutzbar (G2b): beim Bauen entsteht sw.js mit der Liste aller Dateien dieser Fassung. */
function offline(): Plugin {
  return {
    name: 'es-zen-offline',
    apply: 'build',
    generateBundle(_o, bundle) {
      const files = ['./', 'favicon.svg', 'site.webmanifest', 'icon-192.png', 'apple-touch-icon.png', ...Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map') && !/tesseract|traineddata|worker\.min/.test(f))];
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const C='es-zen-${BUILD_ID}',F=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('es-zen-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(fetch(r).then(a=>{if(a.ok){const k=a.clone();caches.open(C).then(c=>c.put('./',k))}return a}).catch(()=>caches.match('./')));return}
// Große Dateien der Texterkennung kommen beim ersten Foto dazu und bleiben dann auch ohne Internet
e.respondWith(caches.match(r).then(a=>a||fetch(r).then(n=>{if(n.ok&&new URL(r.url).pathname.includes('/es-zen/assets/')){const k=n.clone();caches.open(C).then(c=>c.put(r,k))}return n})))});
`,
      });
    },
  };
}

/**
 * A372: ES-zen ist nur deutsch. terms.ts legt am Ende die englische Fassung über alle Texte (`import * as SELF`) – dadurch
 * kämen alle Texte von E-Sources samt Englisch in die App (über 1,5 MB). Für ES-zen fällt nur dieser Block weg; E-Sources
 * selbst bleibt unverändert. Findet der Schritt den Block nicht mehr, bricht das Bauen ab, statt still wieder groß zu werden.
 */
function germanOnly(): Plugin {
  const block = /import \* as SELF from '\.\/terms';\nimport \{ EN \} from '\.\/terms\.en';\nimport \{ isEnglish, overlay \} from '\.\/lang';\nif \(isEnglish\(\)\) overlay\(SELF as unknown as Record<string, unknown>, EN as unknown as Record<string, unknown>\);\n/;
  return {
    name: 'es-zen-german-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]src[\\/]workspace[\\/]terms\.ts$/.test(id)) return null;
      if (!block.test(code)) this.error('ES-zen: Der englische Block am Ende von terms.ts hat sich geändert – germanOnly() in es-zen/vite.config.ts anpassen.');
      return { code: code.replace(block, ''), map: null };
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/e-sources/es-zen/' : '/',
  publicDir: 'public',
  plugins: [germanOnly(), react(), offline()],
  build: {
    outDir: '../dist/es-zen',
    emptyOutDir: true,
    // A372: Aus web/src kommt nur mit, was ES-zen wirklich nutzt. Sonst zöge z. B. `deviceLabel` aus transfer.ts den ganzen
    // Speicher von E-Sources mit (storage, Projekte, Formulare). Stilvorlagen und Schriften bleiben immer dabei.
    rollupOptions: { treeshake: { moduleSideEffects: (id: string) => !/[\\/]web[\\/]src[\\/]/.test(id) || /\.(css|woff2?|ttf)$/.test(id) } },
  },
  server: { port: 2912, strictPort: true },
}));
