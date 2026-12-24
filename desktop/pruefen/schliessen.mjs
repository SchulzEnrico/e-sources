/**
 * A493 (Enrico 24.12. 11:09 „ESources ist gerade unerwartet ausgegangen“): Schließt sich eine fremde Seite selbst und öffnet danach ein
 * Fenster, stürzt Electron 45 ab (Fehler 56288, behoben ab 46). Prüft, dass die App das übersteht. Aufruf wie portale.mjs.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const electron = createRequire(import.meta.url)('electron');
const wurzel = path.resolve(import.meta.dirname, '..');
const dist = path.resolve(wurzel, '../web/dist');
const bilder = process.argv[2] ?? tmpdir();
const speicher = mkdtempSync(path.join(tmpdir(), 'es-passwort-'));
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
const SEITE = {
  ruhig: '<h1>Ruhig</h1>',
  // wie nach einer Anmeldung im eigenen Fenster: Die Seite schließt sich und öffnet kurz danach ein neues
  zu: '<h1>Zu</h1><script>window.close(); setTimeout(() => { document.title = "offen " + (window.__n = (window.__n ?? 0) + 1); window.open("/ruhig?a"); }, 700)</script>',
  sofort: '<h1>Sofort</h1><script>window.close(); window.open("/ruhig?b")</script>',
  // am Schutz vorbei, mit der Funktion aus einem eingebetteten Fenster
  umweg: '<h1>Umweg</h1><iframe id="r" src="about:blank"></iframe><script>if (!localStorage.z) { localStorage.z = 1; const c = Object.getOwnPropertyDescriptor(r.contentWindow, "close")?.value; delete window.close; (c ?? window.close).call(window); setTimeout(() => window.open("/ruhig?c"), 900); }</script>',
};
const fremd = createServer((q, a) => {
  const name = new URL(q.url, 'http://x').pathname.slice(1);
  if (name === 'nie') return; // antwortet nie: die Seite wird nicht fertig geladen
  if (name === 'rein') { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => { a.writeHead(302, { location: /falsch/.test(t) ? '/anmelden' : '/drin' }); a.end(); }); return; }
  a.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  a.end(`<title>Seite ${name}</title><body style="font:20px sans-serif">${SEITE[name] ?? ''}`);
});
fremd.on('connection', (s) => { offen.add(s); s.on('close', () => offen.delete(s)); });
const hoere = (s, p = 0) => new Promise((r) => s.listen(p, '0.0.0.0', () => r(s.address().port)));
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
let mehr = {};
async function starte() {
  const p = ++dbg;
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START, ...mehr }) }, stdio: 'ignore' });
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



const lebt = async () => { try { return (await Promise.race([s.js('1'), warte(3000)])) === 1; } catch { return false; } };
for (const [name, was] of [['zu', 'Seite schließt sich und öffnet danach ein Fenster'], ['sofort', 'beides in einem Zug'], ['umweg', 'am Schutz vorbei']]) {
  await oeffne(`${F}/${name}`);
  await warte(3500);
  const ok = await lebt();
  pruefe(`${was}: App läuft weiter`, ok);
  if (!ok) { app = await starte(); s = app.seite; await warte(1500); await s.js(`document.querySelector('.greeting__x')?.click(); window.__p = (${P}).dataset.panelId; 1`); await warte(500); continue; }
  if (name !== 'umweg') pruefe('… das neue Fenster kommt als Tab an', (await app.gaeste()).some((u) => u.startsWith('/ruhig')), (await app.gaeste()).join(' '));
  else {
    await s.bild('schliessen-umweg.png');
    const da = await s.js(`!!${Q('.win__fault')}`);
    if (da) { await s.js(`${Q('.win__fault button')}.click(); 1`); await warte(1200); pruefe('… „Erneut laden“ holt die Seite zurück', (await app.gaeste()).includes('/umweg') && (await lebt())); await warte(1500); pruefe('… und die App läuft noch', await lebt()); }
  }
}
await app.beenden();
for (const x of offen) x.destroy();
app1.close(); fremd.close();
console.log(schlecht ? `\n${schlecht} Fehler` : '\nalles ok');
process.exit(schlecht ? 1 : 0);
