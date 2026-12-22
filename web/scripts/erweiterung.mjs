/**
 * A465 (F-200): baut die Chrome-Erweiterung „E-Sources Untersuchen“ nach ../erweiterung/untersuchen/ (fertiger Ordner zum
 * Laden unter chrome://extensions). Bewusst nicht verkleinert, damit nachzulesen ist, was sie tut.
 *   npm run erweiterung
 */
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('..', import.meta.url));
const ziel = fileURLToPath(new URL('../../erweiterung/untersuchen/', import.meta.url));

export const MANIFEST = {
  manifest_version: 3,
  name: 'E-Sources Untersuchen',
  version: '1.1.0',
  description: 'Zeigt im Untersuchen-Slot von E-Sources auch fremde Seiten. Nur im Portal, nur bei offenem Slot. Speichert nichts, sendet nichts ins Internet.',
  minimum_chrome_version: '120',
  icons: { 48: 'symbol.png', 128: 'symbol.png' },
  content_scripts: [
    { matches: ['http://*/*', 'https://*/*'], js: ['leser.js'], all_frames: true, run_at: 'document_start' },
    { matches: ['http://*/*', 'https://*/*'], js: ['konsole.js'], all_frames: true, run_at: 'document_start', world: 'MAIN' },
  ],
};

export async function bauen() {
  const r = await build({
    absWorkingDir: web,
    entryPoints: ['src/erweiterung/leser.ts', 'src/erweiterung/konsole.ts'],
    outdir: 'raus',
    bundle: true,
    write: false,
    format: 'iife',
    target: 'chrome120',
    charset: 'utf8',
    legalComments: 'none',
  });
  const out = { 'manifest.json': `${JSON.stringify(MANIFEST, null, 2)}\n` };
  for (const f of r.outputFiles) out[f.path.split(/[\\/]/).pop()] = f.text;
  return out;
}

/** Was im fertigen Ordner liegt – der Test vergleicht es mit dem frisch Gebauten. */
export const abgelegt = () => Object.fromEntries(['manifest.json', 'leser.js', 'konsole.js'].map((n) => [n, readFileSync(ziel + n, 'utf8')]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(ziel, { recursive: true });
  for (const [name, text] of Object.entries(await bauen())) writeFileSync(ziel + name, text);
  copyFileSync(`${web}public/icon-192.png`, `${ziel}symbol.png`);
  console.log(`Erweiterung gebaut: ${ziel}`);
}
