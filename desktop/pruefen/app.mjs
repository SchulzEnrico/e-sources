/**
 * A477: prüft das Grundgerüst der Desktop-App mit der gebauten Oberfläche (vorher in web/: npx vite build) an einem nachgestellten Server.
 * Aufruf unter Linux: xvfb-run -a node pruefen/app.mjs <Ordner für Bilder> · braucht nur Electron, keine Netzverbindung.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const electron = createRequire(import.meta.url)('electron');
const wurzel = path.resolve(import.meta.dirname, '..');
const dist = path.resolve(wurzel, '../web/dist');
const bilder = process.argv[2] ?? tmpdir();
const speicher = mkdtempSync(path.join(tmpdir(), 'es-app-'));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { const w = await f(); if (w) return w; } catch { /* noch nicht */ } await warte(200); } return false; };

/* ---------- nachgestellter Server: an, aus, Störung (503), hängt; „neu“ liefert eine zweite Fassung ---------- */
let art = 'an';
let neu = false;
const TYP = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff: 'font/woff', json: 'application/json', webmanifest: 'application/manifest+json' };
const offen = new Set();
const server = createServer((q, a) => {
  const pfad = new URL(q.url, 'http://x').pathname;
  if (art === 'haengt') return;
  if (art === 'stoerung') { a.writeHead(503); return a.end('Störung'); }
  if (pfad === '/fremd') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<h1>fremd</h1>'); }
  const datei = path.join(dist, pfad.replace(/^\/e-sources\//, '') || 'index.html');
  if (!pfad.startsWith('/e-sources/') || !existsSync(datei)) { a.writeHead(404); return a.end(); }
  let inhalt = readFileSync(datei);
  if (neu && /index\.html$/.test(datei)) inhalt = Buffer.from(inhalt.toString().replace('<head>', '<head><meta name="fassung" content="zwei">'));
  if (neu && /sw\.js$/.test(datei)) inhalt = Buffer.from(inhalt.toString().replace(/e-sources-\d+T\d+/, 'e-sources-zwei'));
  a.writeHead(200, { 'content-type': TYP[datei.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
  a.end(inhalt);
});
server.on('connection', (s) => { offen.add(s); s.on('close', () => offen.delete(s)); });
let port = 0;
const an = () => new Promise((r) => server.listen(port, '127.0.0.1', () => { port = server.address().port; r(); }));
const aus = () => new Promise((r) => { server.close(r); for (const s of offen) s.destroy(); });
await an();
const START = `http://127.0.0.1:${port}/e-sources/`;

class Ziel {
  constructor(ws) { this.ws = ws; this.n = 0; this.offen = new Map(); this.fehler = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') this.fehler.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); this.offen.get(d.id)?.(d); this.offen.delete(d.id); }; }
  static async auf(url) { const ws = new WebSocket(url); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; }); const z = new Ziel(ws); await z.ruf('Runtime.enable'); return z; }
  ruf(method, params = {}) { const id = ++this.n; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((r, x) => this.offen.set(id, (d) => (d.error ? x(new Error(method + ': ' + d.error.message)) : r(d.result)))); }
  async js(expression, userGesture = false) { const r = await this.ruf('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; }
  async bild(name) { const r = await this.ruf('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(bilder, name), Buffer.from(r.data, 'base64')); }
}
let dbg = 9400;
async function starte() {
  const p = ++dbg;
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START }) }, stdio: 'ignore' });
  const seiten = async () => (await (await fetch(`http://127.0.0.1:${p}/json/list`)).json()).filter((z) => z.type === 'page');
  const erste = await bis(async () => (await seiten()).find((z) => z.url.startsWith('http') || z.url.includes('offline.html')), 20000);
  const seite = await Ziel.auf(erste.webSocketDebuggerUrl);
  const beenden = async () => { const zu = new Promise((r) => kind.once('exit', () => r(true))); for (const z of await seiten()) { const x = await Ziel.auf(z.webSocketDebuggerUrl); x.js('window.close()').catch(() => {}); } if (!(await Promise.race([zu, warte(6000)]))) { kind.kill('SIGKILL'); return false; } return true; };
  return { seite, seiten, beenden };
}
let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };
const da = (s) => bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`));

/* 1 · allererster Start ohne Internet */
await aus();
let app = await starte();
let s = app.seite;
pruefe('erster Start ohne Internet: verständliche Seite statt Fehler', await bis(() => s.js(`document.querySelector('h1')?.textContent.includes('nicht laden') && document.activeElement.id === 'neu'`)));
await s.bild('app-1-offline.png');
await an();
await s.js(`document.getElementById('neu').click()`);
pruefe('„Erneut versuchen“ öffnet E-Sources', await da(s));
pruefe('Zugriffe: nur die feste Liste', (await s.js(`JSON.stringify(Object.keys(window.esApp).sort()) + typeof require + typeof process`)) === '["abmelden","angabenAnbieten","angabenLeeren","angabenListe","angabenLoeschen","angabenSichern","beiAngaben","beiAnmeldung","beiEinbetten","beiNeuemTab","beiSpeicherfrage","deskZeigen","einsetzen","fassung","geraet","passwoerterOeffnen","passwortDateiLaden","passwortDateiSichern","passwortDateiWaehlen","passwortFragen","passwortKopieren","passwortLeeren","passwortListe","passwortLoeschen","sicherungAbbrechen","sicherungBeginnen","sicherungFertig","sicherungTeil","sicherungen","sicherungenZeigen","speicherAntwort"]undefinedundefined');
await s.bild('app-2-online.png');

/* 2 · Menü nennt die Fassung der App */
await s.js(`document.querySelector('[aria-label="Begrüßung schließen"]')?.click(); 1`); await warte(500);
await s.js(`document.querySelector('button.tb-gear, .tb-gear button').click()`, true); await warte(500); await s.bild('app-2b-menue.png');
pruefe('Zahnrad-Menü nennt die Desktop-App', await bis(() => s.js(`document.body.innerText.includes('Desktop-App, Fassung ' + window.esApp.fassung)`), 4000));

/* 3 · Fenster und Links */
await s.js(`window.open('https://example.org/a', '_blank', 'noopener'); window.open('mailto:x@example.org'); window.open('javascript:1'); window.open('file:///etc/passwd'); 1`, true);
await s.js(`(() => { const w = window.open('', 'esource-zwei', 'popup=yes,width=700,height=500'); w.location.replace(location.pathname + '?win=zwei'); })()`, true);
pruefe('eigenes Fenster öffnet als App-Fenster', await bis(async () => (await app.seiten()).some((z) => z.url.includes('win=zwei')), 6000));
await s.js(`location.href = '/portfolio'`, true).catch(() => {}); await warte(700);
const aussen = readFileSync(path.join(speicher, 'aussen.txt'), 'utf8').trim().split('\n');
pruefe('fremde Links gehen in den Browser, gefährliche nirgendwohin', aussen.length === 3 && aussen[0] === 'https://example.org/a' && aussen[1].startsWith('mailto:') && aussen[2].endsWith('/portfolio'), aussen.join(' | '));
pruefe('das Fenster bleibt bei E-Sources', (await s.js('location.pathname')) === '/e-sources/');

/* 4 · Rechte */
pruefe('E-Sources darf benachrichtigen', (await s.js('Notification.requestPermission()', true)) === 'granted');
const fremd = await s.js(`new Promise((r) => { const f = document.createElement('iframe'); f.src = 'http://localhost:${port}/fremd'; f.allow = 'microphone; camera; geolocation'; f.onload = () => r(true); document.body.append(f); setTimeout(() => r(false), 3000); })`);
const rahmen = fremd && (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((z) => z.type === 'iframe' && z.url.includes('/fremd'));
if (rahmen) { const g = await Ziel.auf(rahmen.webSocketDebuggerUrl); pruefe('fremde Seite: kein Mikrofon, kein Zugriff', (await g.js(`Promise.all(['microphone', 'camera', 'geolocation', 'notifications'].map((name) => navigator.permissions.query({ name }).then((x) => x.state))).then((x) => x.join() + typeof window.esApp)`, true)) === 'denied,denied,denied,deniedundefined'); } else pruefe('fremde Seite eingebettet', false);

/* 5 · Fassung vorgehalten, Daten bleiben, Start ohne Internet */
pruefe('Fassung liegt vollständig im Speicher', await bis(() => s.js(`caches.keys().then(async (k) => k.length === 1 && (await (await caches.open(k[0])).keys()).length > 10 && !!navigator.serviceWorker.controller)`)));
await s.js(`localStorage.setItem('pruefung', 'bleibt')`);
pruefe('App beendet sich', await app.beenden());
await aus();
app = await starte(); s = app.seite;
pruefe('Start ohne Internet: E-Sources ist da', await da(s));
await warte(1500);
pruefe('Daten sind erhalten', (await s.js(`localStorage.getItem('pruefung')`)) === 'bleibt');
pruefe('keine Fehler ohne Internet', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 300));
pruefe('Schrift und Bilder ohne Internet', await s.js(`document.fonts.ready.then(() => document.fonts.check('16px "Open Sans"') && [...document.images].filter((i) => i.src.includes('/e-sources/')).every((i) => i.naturalWidth > 0))`));
await s.bild('app-3-ohne-internet.png');
await s.js('location.reload()'); await warte(800);
pruefe('Neu laden ohne Internet', await da(s));
await app.beenden();

/* 6 · Störung und hängende Verbindung */
await an(); art = 'stoerung';
app = await starte(); pruefe('Störung beim Anbieter (503): letzte Fassung', await da(app.seite)); await app.beenden();
art = 'haengt';
const t = Date.now(); app = await starte(); const ok = await da(app.seite); pruefe('hängende Verbindung: letzte Fassung nach rund 5 Sekunden', ok && Date.now() - t < 14000, `${((Date.now() - t) / 1000).toFixed(1)} s`); await app.beenden();

/* 7 · neue Fassung online */
art = 'an'; neu = true;
const zwei = (z) => z.js(`document.querySelector('meta[name=fassung]')?.content ?? 'eins'`);
app = await starte(); s = app.seite; await da(s);
pruefe('neue Fassung kommt beim nächsten Start', (await zwei(s)) === 'zwei');
pruefe('… und wird im Hintergrund geladen', await bis(() => s.js(`caches.has('e-sources-zwei').then(async (h) => h && !!(await navigator.serviceWorker.getRegistration()).waiting)`)));
await app.beenden(); await aus();
app = await starte(); s = app.seite;
pruefe('danach auch ohne Internet', (await da(s)) && (await zwei(s)) === 'zwei');
pruefe('alte Fassung ist weggeräumt', await bis(() => s.js(`caches.keys().then((k) => k.join() === 'e-sources-zwei')`), 5000), await s.js(`caches.keys().then((k) => k.join())`));
await app.beenden();
console.log(schlecht ? `${schlecht} Fehler` : 'Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
