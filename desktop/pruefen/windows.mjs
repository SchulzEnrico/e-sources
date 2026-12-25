/**
 * A509 (F-80): prüft die Hülle so, wie sie unter Windows läuft: ohne Touch ID, Schlüsselbund und Apples Fenster. Windows selbst ist hier nicht
 * dabei, nachgestellt wird nur der andere Weg im Code. Alle Angaben erfunden. Aufruf wie anmeldung.mjs.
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
const speicher = mkdtempSync(path.join(tmpdir(), 'es-windows-'));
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
const FORM = {
  login: '<form><label>E-Mail <input id="na" type="email" autocomplete="username"></label><label>Passwort <input id="pw" type="password"></label><button id="los">Anmelden</button></form><script>document.forms[0].onsubmit = (e) => { e.preventDefault(); setTimeout(() => { document.body.innerHTML = "<h1>Willkommen</h1>"; }, 200); }</script>',
  kontakt: '<form><label>Vorname <input id="vn"></label><label>Nachname <input id="nn"></label><label>PLZ <input id="pl"></label><label>Ort <input id="or"></label></form>',
  karte: '<form><label>Kartennummer <input id="kn" autocomplete="cc-number"></label><label>Gültig bis <input id="gb" autocomplete="cc-exp"></label></form>',
};
const fremd = createServer((q, a) => {
  const name = new URL(q.url, 'http://x').pathname.slice(1);
  a.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  a.end(`<title>Seite ${name}</title><body style="font:20px sans-serif">${(FORM[name] ?? '').replace('@@', `http://localhost:${q.socket.localPort}`)}`);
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
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START, windows: true }) }, stdio: 'ignore' });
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


const steht = (n) => { const d = path.join(speicher, n); return existsSync(d) ? readFileSync(d, 'utf8').trim() : ''; };
const seite = async (name) => { await oeffne(`${F}/${name}`); const z = await app.gast('/' + name); await bis(() => z.js(`document.readyState === 'complete'`)); await warte(900); return z; };
const klickIn = async (z, id) => { const [x, y] = JSON.parse(await z.js(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return JSON.stringify([r.left + 20, r.top + r.height / 2]); })()`)); await z.klick(x, y); await warte(400); };

/* 1 · Zugriffe */
const zugriffe = JSON.parse(await s.js(`JSON.stringify(Object.keys(window.esApp).sort())`));
pruefe('kein Zugriff auf Passwörter, der Rest ist da', !zugriffe.some((x) => /passw|speicher/i.test(x)) && ['fassung', 'deskZeigen', 'einsetzen', 'angabenListe', 'sicherungen', 'abmelden', 'beiNeuemTab'].every((x) => zugriffe.includes(x)), zugriffe.join());

/* 2 · Anmeldung: Die Seite geht, die App bietet nichts an und merkt sich nichts */
let z = await seite('login');
await klickIn(z, 'na');
pruefe('Anmeldeseite: kein Schlüssel am Portal', !(await s.js(`!!${Q('.win__key')}`)));
await z.js(`document.getElementById('na').value = 'probe@example.org'; document.getElementById('pw').value = 'nur-erfunden-1'; document.getElementById('los').click(); 1`);
pruefe('Anmeldung geht durch', await bis(() => z.js(`document.body.innerText.includes('Willkommen')`)));
await warte(3500);
pruefe('keine Frage „Speichern?“, keine Datei mit Passwörtern', !/speichern\?/i.test(await s.js('document.body.innerText')) && !existsSync(path.join(speicher, 'Passwoerter')));

/* 3 · Kontakt: „Meine Angaben“ geht, ohne Punkte von Apple */
z = await seite('kontakt');
await klickIn(z, 'vn');
pruefe('Kontaktfeld: Menü ohne „Apple“', steht('kontaktmenue.txt').includes('Meine Angaben eintragen') && !steht('kontaktmenue.txt').includes('Apple'), steht('kontaktmenue.txt'));
pruefe('eine Angabe lässt sich sichern', !!(await s.js(`window.esApp.angabenSichern({ titel: 'Privat', vorname: 'Erika', nachname: 'Muster', plz: '20095', ort: 'Hamburg' }).then(async () => (await window.esApp.angabenListe()).saetze.length === 1)`)));
const id = await s.js(`document.querySelector('webview[src*="/kontakt"]')?.getWebContentsId() ?? [...document.querySelectorAll('webview')].map((v) => v.getURL().includes('/kontakt') && v.getWebContentsId()).find(Boolean)`);
pruefe('Knopf „einsetzen“ füllt das Formular', (await s.js(`window.esApp.einsetzen(${id}, 'kontakt')`)) === true && (await bis(async () => (await z.js(`['vn','nn','pl','or'].map((i) => document.getElementById(i).value).join()`)) === 'Erika,Muster,20095,Hamburg')), await z.js(`['vn','nn','pl','or'].map((i) => document.getElementById(i).value).join()`));
pruefe('Passwort und Karte einsetzen: sagt nein statt abzustürzen', (await s.js(`Promise.all([window.esApp.einsetzen(${id}, 'passwort'), window.esApp.einsetzen(${id}, 'karte')]).then((x) => x.join())`)) === 'false,false');

/* A510: Portal-Optionen ohne die Punkte, die es nur am Mac gibt */
await s.js(`(() => { const sec = ${Q('.win__bar')}; if (!sec.querySelector('.win__options button')?.offsetParent) sec.querySelector('.ovf__knob')?.click(); return new Promise((r) => setTimeout(() => { (sec.querySelector('.win__options button') ?? document.querySelector('.ovf .win__options button')).click(); setTimeout(() => r(1), 400); }, 400)); })()`);
const punkte = await s.js(`[...document.querySelectorAll('[role=menuitem]')].map((x) => x.textContent.trim()).join('|')`);
pruefe('Portal-Optionen: Kontaktdaten und Bild der Seite, kein Passwort, keine Karte', punkte.includes('Kontaktdaten einsetzen') && punkte.includes('Bild der Seite speichern') && !/Passw|Kreditkarte/.test(punkte), punkte.slice(-260));
await s.js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); 1`); await warte(300);

/* 4 · Karte: nichts */
z = await seite('karte');
await klickIn(z, 'kn');
pruefe('Kartenfeld: kein Menü', !steht('karte.txt'));
await s.bild('windows.png');

/* 5 · Sicherung */
pruefe('Sicherung schreiben und finden', (await s.js(`(async () => { const a = window.esApp; const i = await a.sicherungBeginnen(); await a.sicherungTeil(i, new Uint8Array([1, 2, 3])); const f = await a.sicherungFertig(i); return (await a.sicherungen()).some((x) => x.name === f.name && x.groesse === 3); })()`)) === true);
pruefe('keine Fehler in E-Sources', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 300));
pruefe('App beendet sich', await app.beenden());
app = await starte();
pruefe('Angaben sind nach dem Neustart da', (await app.seite.js(`window.esApp.angabenListe().then((x) => x.saetze.length)`)) === 1);
await app.beenden();
app1.close(); fremd.close(); for (const o of offen) o.destroy();
console.log(schlecht ? `${schlecht} Fehler` : 'alles in Ordnung');
process.exit(schlecht ? 1 : 0);
