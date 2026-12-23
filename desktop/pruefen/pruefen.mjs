/**
 * A476: prüft die Probe-App an nachgestellten Seiten, die das Einbetten verbieten (X-Frame-Options und CSP wie bei GitHub).
 * Aufruf unter Linux: xvfb-run -a node pruefen/pruefen.mjs <Ordner für Bilder> · braucht nur Electron, keine Netzverbindung.
 * Gesteuert wird über die Fernsteuerung von Chromium (--remote-debugging-port), mit echter Maus und Tastatur.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const electron = createRequire(import.meta.url)('electron');
const wurzel = path.resolve(import.meta.dirname, '..');
const bilder = process.argv[2] ?? tmpdir();
const speicher = mkdtempSync(path.join(tmpdir(), 'probe-'));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer((q, a) => {
  const kopf = { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" };
  if (q.url === '/anmelden') kopf['set-cookie'] = 'logged_in=yes; Max-Age=864000; Path=/; HttpOnly';
  a.writeHead(200, kopf);
  a.end(`<!doctype html><title>${q.headers.host}${q.url}</title><body style="font:20px sans-serif;background:#cfe3ff">
    <h1>${q.headers.host}${q.url}</h1><p>Cookie: ${(q.headers.cookie ?? '').includes('logged_in=yes') ? 'angemeldet' : 'nein'}</p>
    <p><a id="weiter" href="/zwei">weiter</a></p><p><a id="neu" href="/drei" target="_blank">neues Fenster</a></p>
    <p><button id="auf" onclick="window.open('/vier','x','width=300,height=300')">window.open</button></p>
    <p><a id="fremd" href="datei:x" target="_blank">fremdes Schema</a></p><p>esApp: ${'<script>document.write(typeof window.esApp + " " + typeof require)</script>'}</p>`);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const basis = (h) => `http://${h}:${port}`;
const portale = [['github', 'GitHub', '127.0.0.1'], ['chatgpt', 'ChatGPT', 'localhost'], ['google', 'Google', '127.0.0.2']]
  .map(([id, name, h]) => ({ id, name, url: basis(h) + '/', merk: [basis(h), 'logged_in'] }));
// 127.0.0.2 braucht einen eigenen Lauscher
const zwei = createServer((q, a) => server.emit('request', q, a));
await new Promise((r) => zwei.listen(port, '127.0.0.2', r));

class Ziel {
  constructor(ws) { this.ws = ws; this.n = 0; this.offen = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); this.offen.get(d.id)?.(d); this.offen.delete(d.id); }; }
  static async auf(url) { const ws = new WebSocket(url); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; }); return new Ziel(ws); }
  ruf(method, params = {}) { const id = ++this.n; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((r, x) => this.offen.set(id, (d) => (d.error ? x(new Error(method + ': ' + d.error.message)) : r(d.result)))); }
  async js(expression) { const r = await this.ruf('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; }
  async taste(key, modifiers = 0) { const code = { Tab: 9, Enter: 13, Escape: 27, ArrowRight: 39, ArrowDown: 40 }[key]; const p = { key, code: key, windowsVirtualKeyCode: code, modifiers }; await this.ruf('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p }); if (key === 'Enter') await this.ruf('Input.dispatchKeyEvent', { type: 'char', text: '\r', ...p }); await this.ruf('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await warte(120); }
  async maus(type, x, y, buttons = 0) { await this.ruf('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1 }); }
  async bild(name) { const r = await this.ruf('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(bilder, name), Buffer.from(r.data, 'base64')); }
}

async function starte(dbg) {
  const env = { ...process.env, ES_PROBE_TEST: JSON.stringify({ speicher, portale }) };
  const kind = spawn(electron, ['.', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${dbg}`], { cwd: wurzel, env, stdio: ['ignore', 'ignore', 'pipe'] });
  let fehler = '';
  kind.stderr.on('data', (d) => { fehler += d; });
  const ziele = async () => (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json());
  for (let i = 0; i < 60; i++) { await warte(250); try { if ((await ziele()).filter((z) => z.type === 'webview').length >= 3) break; } catch { /* startet noch */ } }
  await warte(1000);
  const alle = await ziele();
  const seite = await Ziel.auf(alle.find((z) => z.url.endsWith('probe.html')).webSocketDebuggerUrl);
  const gast = async (teil) => Ziel.auf((await ziele()).find((z) => z.type === 'webview' && z.url.includes(teil)).webSocketDebuggerUrl);
  const beenden = async () => { const zu = new Promise((r) => kind.once('exit', r)); await seite.js('window.close()').catch(() => {}); await Promise.race([zu, warte(6000).then(() => kind.kill('SIGKILL'))]); };
  return { seite, gast, ziele, beenden, fehler: () => fehler };
}

let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };
const stand = (s, id) => s.js(`punkte.get('${id}').stand.textContent`);

let app = await starte(9333);
let { seite } = app;
const G = basis('127.0.0.1');
let g = await app.gast(G);
pruefe('drei gesperrte Seiten laden', (await stand(seite, 'laden-github')) === 'geladen' && (await stand(seite, 'laden-chatgpt')) === 'geladen' && (await app.ziele()).filter((z) => z.type === 'webview').length === 3);
pruefe('fremde Seite bekommt keinen Zugriff', (await g.js('typeof window.esApp + typeof window.require + typeof window.process')) === 'undefinedundefinedundefined');
await seite.bild('1-start.png');

pruefe('Seite füllt ihr Portal', await seite.js(`[...document.querySelectorAll('webview')].every((w) => w.shadowRoot.querySelector('iframe').offsetHeight === w.offsetHeight && w.offsetHeight > 500)`));

// Zurück und Vor je Portal
// Ohne echte Nutzergeste überspringt Chromium den Eintrag beim Zurück
await g.ruf('Runtime.evaluate', { expression: `document.getElementById('weiter').click()`, userGesture: true }); await warte(800);
const knopf = (n) => `[...document.querySelectorAll('.portal')].map((p) => p.querySelectorAll('.pfeil')[${n}].disabled).join()`;
pruefe('Zurück nur in GitHub frei', (await seite.js(knopf(0))) === 'false,true,true', await seite.js(knopf(0)));
await seite.js(`document.querySelector('.portal .pfeil').click()`); await warte(800);
pruefe('Zurück geht', (await g.js('location.pathname')) === '/' && (await seite.js(knopf(1))) === 'false,true,true');
await seite.js(`document.querySelectorAll('.portal .pfeil')[1].click()`); await warte(800);
pruefe('Vor geht', (await g.js('location.pathname')) === '/zwei');

// Menü und Pad über den Seiten: echte Mausklicks und Ziehen über alle drei Portale
await seite.js(`document.getElementById('menueknopf').click()`); await warte(300);
await seite.bild('2-menue.png');
await seite.taste('ArrowDown');
pruefe('Menü mit Pfeiltasten', (await seite.js('document.activeElement.textContent')) === 'ChatGPT neu laden');
await seite.taste('Escape');
pruefe('Esc: Menü zu, Fokus am Knopf', await seite.js(`document.getElementById('menue').hidden && document.activeElement.id === 'menueknopf'`));
const padKopf = () => seite.js(`(() => { const r = document.getElementById('padtitel').getBoundingClientRect(); return [r.x + 60, r.y + 8, innerWidth]; })()`);
let [x, y, breite] = await padKopf();
await seite.maus('mousePressed', x, y, 1);
for (const zx of [120, 400, 800, breite - 250, breite / 2]) { await seite.maus('mouseMoved', zx, 180, 1); await warte(80); }
await seite.bild('3-pad-gezogen.png');
await seite.maus('mouseReleased', breite / 2, 180);
await warte(200);
const [nx] = await padKopf();
pruefe('Pad über alle Portale gezogen', Math.abs(nx - breite / 2) < 4 && (await stand(seite, 'pad')) === 'verschoben', Math.round(nx - breite / 2));

// Loslassen geht verloren (über einem anderen Fenster): Die Seiten dürfen nicht gesperrt bleiben
await seite.js(`document.getElementById('padkopf').dispatchEvent(new PointerEvent('pointerdown', { button: 0, buttons: 1, pointerId: 1, bubbles: true }))`).catch(() => {});
await seite.maus('mouseMoved', breite / 2, 300); await warte(200);
pruefe('verlorenes Loslassen sperrt die Seiten nicht', !(await seite.js(`document.body.classList.contains('zieht')`)));

// Neues Fenster
const vorher = (await app.ziele()).filter((z) => z.type === 'page').length;
await g.ruf('Runtime.evaluate', { expression: `document.getElementById('neu').click()`, userGesture: true }); await warte(1200);
await g.ruf('Runtime.evaluate', { expression: `document.getElementById('auf').click()`, userGesture: true }); await warte(1200);
await g.ruf('Runtime.evaluate', { expression: `document.getElementById('fremd').click()`, userGesture: true }); await warte(500);
pruefe('neue Fenster werden Tabs im selben Portal', (await seite.js(`[...document.querySelectorAll('.portal')].map((p) => p.querySelectorAll('webview').length).join()`)) === '3,1,1');
pruefe('kein eigenes Fenster entstanden', (await app.ziele()).filter((z) => z.type === 'page').length === vorher);
await seite.bild('4-tabs.png');

// Tabulatortaste hinein und heraus, vorwärts und rückwärts
const weg = [];
const wo = () => seite.js(`(() => { const e = document.activeElement; return e.tagName === 'WEBVIEW' ? e.getAttribute('aria-label') : (e.getAttribute('aria-label') || e.textContent || e.tagName).slice(0, 26); })()`);
await seite.js(`document.getElementById('menueknopf').focus()`);
for (let i = 0; i < 24; i++) { await seite.taste('Tab'); weg.push(await wo()); }
const gaeste = (w) => new Set(w.filter((n) => n.startsWith('Seite '))).size;
pruefe('Tab führt durch alle drei Seiten und wieder heraus', gaeste(weg) === 3 && weg.includes('Menü') && (await stand(seite, 'tab')) === 'hinein und heraus', weg.filter((w, i) => w !== weg[i - 1]).join(' | '));
const rueck = [];
await seite.js(`document.getElementById('padzu').focus()`);
for (let i = 0; i < 20; i++) { await seite.taste('Tab', 8); rueck.push(await wo()); }
pruefe('Umschalt+Tab ebenso', gaeste(rueck) === 3 && rueck.includes('Menü'), rueck.filter((w, i) => w !== rueck[i - 1]).join(' | '));

// Klick in eine Seite schließt das Menü
await seite.js(`document.getElementById('menueknopf').click()`); await warte(200);
await seite.maus('mousePressed', breite - 60, 780, 1); await seite.maus('mouseReleased', breite - 60, 780); await warte(300);
pruefe('Klick in eine Seite schließt das Menü', await seite.js(`document.getElementById('menue').hidden`));

// Anmeldung bleibt nach Beenden erhalten
await g.js(`location.href = '/anmelden'`).catch(() => {}); await warte(900);
await app.beenden();
app = await starte(9334); seite = app.seite;
g = await app.gast(G);
pruefe('Anmeldung nach Neustart erhalten', (await g.js('document.body.innerText')).includes('angemeldet') && (await stand(seite, 'anmelden')) === 'erhalten geblieben', await stand(seite, 'anmelden'));
await app.beenden();
const protokoll = readFileSync(path.join(speicher, 'protokoll.jsonl'), 'utf8');
pruefe('Protokoll ohne Parameter und Cookies', !/logged_in|\?/.test(protokoll) && protokoll.includes('"beendet"'));
console.log(protokoll.split('\n').slice(0, 6).join('\n'));
console.log(schlecht ? `${schlecht} Fehler` : 'Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
