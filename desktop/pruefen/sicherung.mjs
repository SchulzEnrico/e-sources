/**
 * A480: prüft „Alles sichern“, die tägliche Sicherung und das Laden (Schritt 4) in der echten App mit zwei getrennten Speichern.
 * Aufruf: in web/ `npx vite build`, hier `LANGUAGE=de xvfb-run -a -s "-screen 0 1500x920x24" node pruefen/sicherung.mjs <Ordner für Bilder>`.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const electron = createRequire(import.meta.url)('electron');
const wurzel = path.resolve(import.meta.dirname, '..');
const dist = path.resolve(wurzel, '../web/dist');
const bilder = process.argv[2] ?? tmpdir();
const neuerSpeicher = () => mkdtempSync(path.join(tmpdir(), 'es-sicherung-'));
let speicher = neuerSpeicher();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (f, ms = 8000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { const w = await f(); if (w) return w; } catch { /* noch nicht */ } await warte(150); } return false; };
const TYP = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff: 'font/woff', json: 'application/json', webmanifest: 'application/manifest+json' };
const app1 = createServer((q, a) => {
  const pfad = new URL(q.url, 'http://x').pathname;
  const datei = path.join(dist, pfad.replace(/^\/e-sources\//, '') || 'index.html');
  if (!pfad.startsWith('/e-sources/') || !existsSync(datei)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': TYP[datei.split('.').pop()] ?? 'application/octet-stream' });
  a.end(readFileSync(datei));
});
const hoere = (s, p = 0) => new Promise((r) => s.listen(p, '127.0.0.1', () => r(s.address().port)));
const p1 = await hoere(app1);
const START = `http://127.0.0.1:${p1}/e-sources/`;

class Ziel {
  constructor(ws) { this.ws = ws; this.n = 0; this.offen = new Map(); this.fehler = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') this.fehler.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); this.offen.get(d.id)?.(d); this.offen.delete(d.id); }; }
  static async auf(url) { const ws = new WebSocket(url); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; }); const z = new Ziel(ws); await z.ruf('Runtime.enable'); return z; }
  ruf(method, params = {}) { const id = ++this.n; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((r, x) => this.offen.set(id, (d) => (d.error ? x(new Error(method + ': ' + d.error.message)) : r(d.result)))); }
  async js(expression, userGesture = true) { const r = await this.ruf('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; }
  async bild(name) { const r = await this.ruf('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(bilder, name), Buffer.from(r.data, 'base64')); }
  async klick(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await this.ruf('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); }
}
let dbg = 9600;
async function starte() {
  const p = ++dbg;
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START }) }, stdio: 'ignore' });
  const ziele = async () => (await fetch(`http://127.0.0.1:${p}/json/list`)).json();
  const erste = await bis(async () => (await ziele()).find((z) => z.type === 'page' && z.url.startsWith(START)), 20000);
  const seite = await Ziel.auf(erste.webSocketDebuggerUrl);
  await bis(() => seite.js(`!!document.querySelector('.toolbar .tb-gear')`));
  const beenden = async () => { const zu = new Promise((r) => kind.once('exit', () => r(true))); seite.js('window.close()').catch(() => {}); if (!(await Promise.race([zu, warte(8000)]))) { kind.kill('SIGKILL'); return false; } return true; };
  return { seite, beenden };
}
let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };

const ordner = () => path.join(speicher, 'E-Sources Sicherungen');
const liste = () => (existsSync(ordner()) ? readdirSync(ordner()).sort() : []);
const EIGENE = /^E-Sources \d{4}-\d{2}-\d{2} \d{2}-\d{2}\.zip$/;
const bereit = (s) => bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`), 15000);
const daten = `(async () => {
  const hole = (db, st, id) => new Promise((ok) => { const r = indexedDB.open(db, 1); r.onsuccess = () => { const q = r.result.transaction(st).objectStore(st).get(id); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; });
  const summe = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].slice(0, 6).join('.');
  const pic = await hole('esource.images', 'pics', 'p1'), doc = await hole('esource.docs', 'files', 'd1'), ink = await hole('esource.ink', 'ink', 'i1');
  const w = JSON.parse(localStorage.getItem('esource.workspace.v8'));
  return JSON.stringify([pic && await summe(pic.blob), doc && [doc.name, doc.blob.size, await summe(doc.blob)], ink?.strokes, w.notes?.find((n) => n.id === 'n-pruef')?.id, localStorage.getItem('esource.compact')]);
})()`;

/* 1 · erstes Gerät: Daten anlegen, tägliche Sicherung abwarten */
let app = await starte(); let s = app.seite; await bereit(s);
mkdirSync(ordner());
for (let t = 1; t <= 16; t++) writeFileSync(path.join(ordner(), `E-Sources 2026-11-${String(t).padStart(2, '0')} 08-00.zip`), 'alt');
writeFileSync(path.join(ordner(), 'Urlaub.zip'), 'fremd');
await s.js(`(async () => {
  const lege = (db, st, rec) => new Promise((ok, x) => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(st, { keyPath: 'id' }); r.onsuccess = () => { const t = r.result.transaction(st, 'readwrite'); t.objectStore(st).put(rec); t.oncomplete = () => { r.result.close(); ok(1); }; t.onerror = x; }; });
  const gross = new Uint8Array(30 * 1024 * 1024); for (let i = 0; i < gross.length; i += 65536) crypto.getRandomValues(gross.subarray(i, i + 65536));
  await lege('esource.images', 'pics', { id: 'p1', blob: new Blob([crypto.getRandomValues(new Uint8Array(5000))], { type: 'image/png' }), mime: 'image/png', w: 5, h: 5, at: Date.now() });
  await lege('esource.docs', 'files', { id: 'd1', blob: new Blob([gross], { type: 'application/pdf' }), name: 'Großer Bericht.pdf', mime: 'application/pdf', at: Date.now() });
  await lege('esource.ink', 'ink', { id: 'i1', strokes: [{ color: '#000', width: 2, points: [[1, 2, 0.5]] }], w: 9, h: 9, at: Date.now() });
  const w = JSON.parse(localStorage.getItem('esource.workspace.v8')); const jetzt = new Date().toISOString();
  w.notes = [...(w.notes ?? []), { id: 'n-pruef', text: '# Prüfnotiz\\n\\n![Bild](es-img:p1)', createdAt: jetzt, updatedAt: jetzt, created: jetzt, updated: jetzt, tags: [], links: [], attachments: [] }];
  localStorage.setItem('esource.workspace.v8', JSON.stringify(w)); localStorage.setItem('esource.sync.v1', JSON.stringify({ changedAt: Date.now(), syncedAt: 0 }));
  localStorage.setItem('esource.compact', '1'); localStorage.setItem('esource.gist.v1', JSON.stringify({ token: '' , login: 'GEHEIM' })); localStorage.setItem('esource.zen.v1', '{"profile":["PRIVAT"]}');
  location.reload();
})()`).catch(() => {});
await warte(1500); await bereit(s);
const vorher = await s.js(daten);
pruefe('Testdaten liegen im ersten Speicher', vorher.includes('n-pruef') && vorher.includes('Großer Bericht'), vorher.slice(0, 160));
pruefe('tägliche Sicherung entsteht von selbst', await bis(() => liste().some((n) => EIGENE.test(n) && !n.includes('2026-11-')), 40000), liste().at(-1));
await warte(500);
const eigene = liste().filter((n) => EIGENE.test(n));
pruefe('14 bleiben, die ältesten gehen, fremde Dateien bleiben', eigene.length === 14 && !eigene.includes('E-Sources 2026-11-03 08-00.zip') && eigene.includes('E-Sources 2026-11-04 08-00.zip') && liste().includes('Urlaub.zip'), String(eigene.length));
pruefe('kein halber Rest im Ordner', !liste().includes('.wird-geschrieben'));
const datei = path.join(ordner(), eigene.at(-1));
const roh = readFileSync(datei);
pruefe('Schlüssel und ES-zen sind nicht enthalten', !roh.includes('GEHEIM') && !roh.includes('PRIVAT'), `${(roh.length / 1e6).toFixed(1)} MB`);
pruefe('heute wird kein zweites Mal gesichert', (await s.js(`window.esApp.sicherungen().then((l) => l[0].name)`)) === eigene.at(-1));
await s.js(`localStorage.setItem('esource.tours.auto', 'off'); document.querySelector('[aria-label="Begrüßung schließen"]')?.click(); document.querySelector('button.tb-gear, .tb-gear button').click()`); await warte(400);
await s.js(`[...document.querySelectorAll('[role=menuitem]')].find((x) => x.textContent.includes('Daten & Geräte')).click()`); await warte(400);
pruefe('Menü nennt die letzte Sicherung', await s.js(`/Tägliche Sicherung\s*Zuletzt .*MB/.test(document.body.textContent)`)); await s.bild('sicherung-1-menue.png');
pruefe('keine Fehler', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 300));
await app.beenden();

/* 2 · zweites Gerät, leer: Datei laden */
speicher = neuerSpeicher(); app = await starte(); s = app.seite; await bereit(s);
const waehle = async (dateiname) => { const { root } = await s.ruf('DOM.getDocument'); const { nodeId } = await s.ruf('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file][accept*=".zip"]' }); await s.ruf('DOM.setFileInputFiles', { nodeId, files: [dateiname] }); };
const kaputt = path.join(speicher, 'kaputt.zip'); const k = Buffer.from(roh); k[2_000_000] ^= 1; writeFileSync(kaputt, k);
const stand = await s.js(`localStorage.getItem('esource.workspace.v8')`);
await waehle(kaputt);
pruefe('beschädigte Datei: Meldung, nichts geändert', (await bis(() => s.js(`document.body.textContent.includes('Die Datei ist beschädigt')`), 15000)) && (await s.js(`localStorage.getItem('esource.workspace.v8')`)) === stand);
await waehle(datei);
pruefe('Rückfrage nennt Gerät und Umfang', await bis(() => s.js(`/Sicherung von „(Mac \\()?Desktop-App.*1 Bild, 1 Dokument/.test(document.body.textContent)`), 15000)); await s.bild('sicherung-2-frage.png');
await s.js(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Laden').click()`);
await warte(3000); await bereit(s); await warte(1500);
const nachher = await s.js(daten);
pruefe('alles ist angekommen, Byte für Byte', nachher === vorher, nachher === vorher ? '' : `${vorher}\n${nachher}`);
await s.js('location.reload()').catch(() => {}); await warte(1500); await bereit(s); await warte(3000);
pruefe('… und bleibt nach dem Neuladen (Aufräumen löscht nichts)', (await s.js(daten)) === vorher);
pruefe('keine Fehler', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 300));
await s.bild('sicherung-3-geladen.png');
await app.beenden();
console.log(schlecht ? `${schlecht} Fehler` : 'Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
