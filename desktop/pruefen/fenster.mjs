/**
 * A481: prüft Schritt 5 (F-07) in der echten App: Desks in eigenen Fenstern, Lage und offene Desks nach dem Neustart, dazu
 * die Erkennung gesperrter Seiten (F-43). Die Regeln für mehrere Bildschirme prüft a481.test.ts,
 * unter Linux gibt es nur einen. Aufruf: in web/ `npx vite build`, hier
 * `LANGUAGE=de xvfb-run -a -s "-screen 0 1500x920x24" node pruefen/fenster.mjs <Ordner für Bilder>`.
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
const speicher = mkdtempSync(path.join(tmpdir(), 'es-fenster-'));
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
const offen = new Set();
const fremd = createServer((q, a) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/offen') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<title>offen</title>offen'); }
  if (u.pathname === '/anmelden') { a.writeHead(302, { location: '/a', 'set-cookie': 'sitzung=ja; Max-Age=86400; Path=/' }); return a.end(); }
  const name = u.pathname.slice(1) || 'start';
  a.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" });
  a.end(`<title>Seite ${name}</title><body style="background:#dfe;font:20px sans-serif"><h1>${name}</h1><p id="s">${/sitzung=ja/.test(q.headers.cookie ?? '') ? 'angemeldet' : 'abgemeldet'}</p>
<a id="b" href="/b">weiter zu b</a> <a id="neu" href="/neu" target="_blank">neues Fenster</a> <a id="post" href="mailto:x@example.org">Post</a> <a id="datei" href="file:///etc/passwd">Datei</a> <input id="feld"><p style="height:2000px"></p>`);
});
fremd.on('connection', (s) => { offen.add(s); s.on('close', () => offen.delete(s)); });
const hoere = (s, p = 0) => new Promise((r) => s.listen(p, '127.0.0.1', () => r(s.address().port)));
const p1 = await hoere(app1);
const p2 = await hoere(fremd);
const START = `http://127.0.0.1:${p1}/e-sources/`;
const F = `http://127.0.0.1:${p2}`;

class Ziel {
  constructor(ws) { this.ws = ws; this.n = 0; this.offen = new Map(); this.fehler = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') this.fehler.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); this.offen.get(d.id)?.(d); this.offen.delete(d.id); }; }
  static async auf(url) { const ws = new WebSocket(url); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; }); const z = new Ziel(ws); await z.ruf('Runtime.enable'); return z; }
  ruf(method, params = {}) { const id = ++this.n; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((r, x) => this.offen.set(id, (d) => (d.error ? x(new Error(method + ': ' + d.error.message)) : r(d.result)))); }
  async js(expression, userGesture = true) { const r = await this.ruf('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; }
  async bild(name) { const r = await this.ruf('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(bilder, name), Buffer.from(r.data, 'base64')); }
  async klick(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await this.ruf('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); }
}
let dbg = 9700;
async function starte() {
  const p = ++dbg;
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START }) }, stdio: 'ignore' });
  const ziele = async () => (await fetch(`http://127.0.0.1:${p}/json/list`)).json();
  const erste = await bis(async () => (await ziele()).find((z) => z.type === 'page' && z.url.startsWith(START)), 20000);
  const seite = await Ziel.auf(erste.webSocketDebuggerUrl);
  await bis(() => seite.js(`!!document.querySelector('.toolbar .tb-gear')`));
  const gast = async (teil) => { const z = await bis(async () => (await ziele()).find((x) => x.type === 'webview' && x.url.includes(teil)), 5000); return z ? Ziel.auf(z.webSocketDebuggerUrl) : null; };
  const gaeste = async () => (await ziele()).filter((x) => x.type === 'webview').map((x) => x.url.replace(F, ''));
  const beenden = async () => { const zu = new Promise((r) => kind.once('exit', () => r(true))); seite.js('window.close()').catch(() => {}); if (!(await Promise.race([zu, warte(8000)]))) { kind.kill('SIGKILL'); return false; } return true; };
  const desk = async (win) => { const z = await bis(async () => (await ziele()).find((x) => x.type === 'page' && x.url.includes(`win=${win}`)), 8000); return z ? Ziel.auf(z.webSocketDebuggerUrl) : null; };
  const seiten = async () => (await ziele()).filter((x) => x.type === 'page').map((x) => new URL(x.url).search);
  // wie Cmd+Q: alle Fenster auf einmal, nicht eins nach dem anderen
  const quit = async () => { const zu = new Promise((r) => kind.once('exit', () => r(true))); kind.kill('SIGTERM'); return Promise.race([zu, warte(8000)]); };
  return { seite, gast, gaeste, beenden, desk, seiten, quit };
}
let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };

let app = await starte();
let s = app.seite;

const KEY = 'esource.workspace.v8';
/* Zwei Desks: ein Portal zieht in den Desk „zwei“, das erste zeigt eine gesperrte, das nächste eine offene Seite */
await s.js(`localStorage.setItem('esource.deskMode.v1', '{"":"desk"}'); localStorage.setItem('esource.tours.auto', 'off'); 1`);
await bis(() => s.js(`!!localStorage.getItem('${KEY}')`));
await s.js(`(() => { const roh = JSON.parse(localStorage.getItem('${KEY}')); const w = roh.workspace ?? roh; const p = w.panels;
  p[0].tabs = [{ id: 't1', url: '${F}/a' }]; delete p[0].win; p.slice(1).forEach((x) => { x.win = 'zwei'; }); p[1].tabs = [{ id: 't2', url: '${F.replace('127.0.0.1', 'localhost')}/offen' }];
  w.windows = [{ id: 'zwei', name: 'Desk 2' }]; const text = JSON.stringify(roh); localStorage.setItem('${KEY}', text); Storage.prototype.setItem = () => {}; location.reload(); })()`).catch(() => {});
await warte(1500);
await bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`));
await s.js(`document.querySelector('.greeting__x')?.click(); 1`);
const merk = (z) => z.js(`(() => { const r = JSON.parse(localStorage.getItem('${KEY}')); return JSON.stringify((r.workspace ?? r).embed); })()`);
pruefe('gesperrte Seite wird von selbst gemerkt', await bis(async () => JSON.parse(await merk(s))['127.0.0.1'] === false, 8000), await merk(s));

await s.js(`window.esApp.deskZeigen('zwei')`);
let z = await app.desk('zwei');
pruefe('Desk öffnet sich im eigenen Fenster', !!z);
await warte(3000);
pruefe('offene Seite wird nicht gemerkt', !('localhost' in JSON.parse(await merk(s))));
await s.js(`window.esApp.deskZeigen('zwei')`); await warte(800);
pruefe('ein offener Desk öffnet sich kein zweites Mal', (await app.seiten()).filter((x) => x.includes('zwei')).length === 1, (await app.seiten()).join(' '));
pruefe('unzulässige Namen werden abgewiesen', (await s.js(`window.esApp.deskZeigen('../x')`)) === false);
await z.js('window.resizeTo(700, 520); window.moveTo(333, 111); 1'); await warte(1500);
const wo = () => z.js('[screenX, screenY, outerWidth, outerHeight].join()');
const vorher = await wo();
pruefe('beendet sich', await app.quit());
const datei = JSON.parse(readFileSync(path.join(speicher, 'fenster.json'), 'utf8'));
pruefe('merkt den offenen Desk', datei.offen.join() === 'zwei', JSON.stringify(datei));

app = await starte();
z = await app.desk('zwei');
pruefe('nach dem Neustart sind beide Desks da', !!z && (await app.seiten()).length === 2, (await app.seiten()).join(' | '));
await warte(1500);
// Verdeckt nennt ein Fenster keine Lage, darum nach vorn.
await app.seite.js(`window.esApp.deskZeigen('zwei')`); await warte(1200);
pruefe('an derselben Stelle', (await wo()) === vorher, `${vorher} → ${await wo()}`);
await z.bild('fenster-1-desk-zwei.png');
await z.js('window.close()').catch(() => {}); await warte(1500);
pruefe('ein geschlossener Desk gilt nicht mehr als offen', JSON.parse(readFileSync(path.join(speicher, 'fenster.json'), 'utf8')).offen.length === 0);
await app.quit();
app = await starte(); await warte(1500);
pruefe('… und bleibt nach dem Neustart zu', (await app.seiten()).length === 1);
pruefe('keine Fehler in der Oberfläche', app.seite.fehler.length === 0, app.seite.fehler.join(' | ').slice(0, 300));
await app.quit();
console.log(schlecht ? `${schlecht} Fehler` : 'Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
