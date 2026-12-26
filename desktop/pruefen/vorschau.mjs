/**
 * A531 (F-291): Vorschau in der Library in der Desktop-App, an Seiten, die das Einbetten verbieten.
 * Aufruf wie portale.mjs: xvfb-run -a node pruefen/vorschau.mjs <Ordner für Bilder>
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
const speicher = mkdtempSync(path.join(tmpdir(), 'es-portale-'));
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
let dbg = 9500;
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
  return { seite, gast, gaeste, beenden };
}
let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };

let app = await starte();
let s = app.seite;
/* Ansicht „Desk“, ohne Touren: sonst liegen die Portale verdeckt hinter den Notizen */
await s.js(`localStorage.setItem('esource.deskMode.v1', '{"":"desk"}'); localStorage.setItem('esource.tours.auto', 'off'); location.reload()`).catch(() => {});
await warte(1500);
await bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`));
await s.js(`document.querySelector('.greeting__x')?.click(); 1`); await warte(500);
pruefe('Portale sind zu sehen', await s.js(`(() => { const r = document.querySelector('main section[data-panel-id] .win__body').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('section[data-panel-id]'); })()`));
const P = `[...document.querySelectorAll('main section[data-panel-id]')].find((x) => x.getBoundingClientRect().width > 50)`;
await s.js(`window.__p = (${P}).dataset.panelId; 1`);
const Q = (sel) => `document.querySelector('main section[data-panel-id="' + window.__p + '"] ${sel}')`;
const oeffne = (url) => s.js(`(() => { const i = ${Q('.win__address input')}; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(url)}); i.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((r) => setTimeout(() => { i.form.requestSubmit(); r(1); }, 100)); })()`);
const adresse = () => s.js(`${Q('.win__address input')}.value`);
const knopf = (n) => s.js(`${Q(`[aria-label="${n}"]`)}.click(); 1`);
const tabs = () => s.js(`[...document.querySelectorAll('main section[data-panel-id="' + window.__p + '"] [role=tab] .tab__label')].map((x) => x.textContent).join('|')`);


await s.js(`(() => { const k = 'esource.workspace.v8'; const r = JSON.parse(localStorage.getItem(k)); r.categories = [{ id: 'k1', name: 'Test' }]; r.bookmarks = ['a', 'b'].map((x) => ({ id: x, title: 'Seite ' + x, url: '${F}/' + x, category: 'k1', tags: [] })); window.stop(); addEventListener('beforeunload', () => localStorage.setItem(k, JSON.stringify(r))); addEventListener('pagehide', () => localStorage.setItem(k, JSON.stringify(r))); location.reload(); })()`).catch(() => {});
await warte(2000); await bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`)); await s.js(`document.querySelector('.greeting__x')?.click(); document.querySelector('.focus-meter').click(); 1`); await warte(900);
await s.js(`document.querySelector('.overview__mode[role=slider], .overview__mode [role=slider]').focus(); 1`);
for (const type of ['rawKeyDown', 'keyUp']) await s.ruf('Input.dispatchKeyEvent', { type, key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 });
await bis(() => s.js(`!!document.querySelector('.srcc [data-src]')`)); await s.bild('vorschau-library.png');
pruefe('Library im Cockpit mit eigenen Lesezeichen', await s.js(`document.querySelectorAll('.srcc [data-src]').length`) === 2);
const vorher = (await app.gaeste()).length;
await s.js(`document.querySelector('.srcc [data-src="a"] .srcc__label').click(); 1`);
let g = await app.gast('/a');
pruefe('kleine Vorschau lädt die Seite', !!g && await bis(() => g.js(`document.querySelector('h1')?.textContent === 'a'`)));
await warte(700); pruefe('sie ist 1280 breit angelegt', (await g.js('innerWidth')) === 1280, await g.js('innerWidth')); await s.bild('vorschau-klein.png');
await s.js(`[...document.querySelectorAll('.srcpeek button')].find((x) => x.textContent.includes('Groß')).click(); 1`); await warte(1500);
pruefe('großes Fenster zeigt die Seite', await s.js(`!!document.querySelector('dialog.srcview webview')`) && await s.js(`document.querySelector('dialog.srcview webview').getBoundingClientRect().width > 700`)); await s.bild('vorschau-gross.png');
await s.js(`document.querySelector('dialog.srcview .help__x').click(); 1`); await warte(500);
await s.js(`document.querySelector('.srcc [data-src="a"] .srcc__label').click(); 1`); await warte(700);
pruefe('abgewählt: nichts läuft im Hintergrund weiter', (await app.gaeste()).length === vorher, (await app.gaeste()).join());
pruefe('keine Fehler', s.fehler.length === 0, s.fehler.join().slice(0, 300));
await app.beenden();
console.log(schlecht ? `FEHLER ${schlecht}` : 'alles in Ordnung'); process.exit(schlecht ? 1 : 0);
