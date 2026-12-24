/**
 * A489 (F-288, F-289): prüft Anmeldefelder und Kontaktformulare in der echten App an nachgestellten Seiten. Apples Fenster gibt es nur am Mac, hier
 * zählt die App stattdessen mit, wie oft sie es geöffnet hätte. Aufruf: in web/ `npx vite build`, hier
 * `LANGUAGE=de xvfb-run -a -s "-screen 0 1500x920x24" node pruefen/anmeldung.mjs <Ordner für Bilder>`.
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
const speicher = mkdtempSync(path.join(tmpdir(), 'es-anmeldung-'));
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
  eins: '<form><label for="n">Benutzername / E-Mail-Adresse</label><input id="n" name="x1"><label for="p">Passwort</label><input id="p" type="password"></form><input id="q" name="suche" placeholder="Suchen">',
  stufe: '<form><input id="n" type="email" autocomplete="username webauthn"></form>',
  gmx: '<div><h1>Willkommen!</h1><p>Mit Account anmelden</p><form><label for="n">E-Mail</label><input id="n" name="x"><button>Weiter</button></form><p>Oder neuen Account anlegen</p></div>',
  miro: '<main><h1>Bei Miro anmelden</h1><form><label for="n">E-Mail-Adresse</label><input id="n" type="email" name="email"><button>Mit E-Mail-Adresse fortfahren</button></form></main>',
  brief: '<main><h1>Neuigkeiten</h1><form><p>Newsletter: jetzt anmelden</p><input id="n" type="email" name="email"><button>Anmelden</button></form></main>',
  rahmen: '<h1>Shop</h1><iframe id="r" src="@@/innen" style="width:500px;height:200px;border:0"></iframe>',
  innen: '<form><label>Benutzername <input id="n" name="user" style="position:absolute;left:0;top:0;width:200px;height:30px"></label><br><br><label>Passwort <input id="p" type="password"></label></form>',
  neu: '<form><input id="n" type="email" name="email"><input id="p" type="password" autocomplete="new-password"><input id="p2" type="password" autocomplete="new-password"></form>',
  suche: '<form><input id="n" type="search" name="user"><input id="q" name="q" placeholder="Jobtitel, Kompetenz oder Firmenname"></form><input id="m" type="email" name="newsletter">',
  kontakt: '<form><label>Vorname <input id="n"></label><label>Nachname <input id="m"></label><label>Straße <input id="a" name="strasse"></label><label>PLZ <input id="z" name="plz"></label><label>IBAN <input id="i" name="iban"></label></form>',
  jobs: '<form role="search"><input id="n" placeholder="Jobtitel"><input id="m" placeholder="Ort oder PLZ"></form><form><input id="q" type="email" name="email"></form>',
  karte: '<form><label>Karteninhaber <input id="h" name="inhaber"></label><label>Kartennummer <input id="n" name="nr"></label><label>Gültig bis <input id="m" name="bis"></label><label>Prüfziffer <input id="p" type="password" name="cvc"></label></form>',
  kasse: '<form><label>Kartennummer der Krankenkasse <input id="n" name="nr"></label></form>',
  code: '<form><input id="n" name="login" autocomplete="one-time-code"></form>',
  spaet: '<div id="d"></div><script>setTimeout(() => { d.innerHTML = \'<form><input id="n" name="user"><input id="p" type="password"></form>\'; }, 900)</script>',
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


const zahl = (art) => { const d = path.join(speicher, art + '.txt'); return existsSync(d) ? readFileSync(d, 'utf8').trim().split('\n').length : 0; };
let auf = () => zahl('passwort');
const seite = async (name) => { await oeffne(`${F}/${name}`); const z = await app.gast('/' + name); await bis(() => z.js(`document.readyState === 'complete'`)); await warte(700); return z; };
/** echter Klick in ein Feld; liefert, wie oft das Fenster dadurch aufging */
const klickIn = async (z, id) => { const v = auf(); const [x, y] = JSON.parse(await z.js(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return JSON.stringify([r.left + 20, r.top + r.height / 2]); })()`)); await z.klick(x, y); await warte(350); return auf() - v; };
const schluessel = () => s.js(`!!${Q('.win__key')}`);

let z = await seite('eins');
pruefe('Laden allein öffnet nichts', auf() === 0);
pruefe('Schlüssel steht am Portal', await bis(schluessel, 3000));
await s.bild('anmeldung-1.png');
pruefe('Klick ins Feld Benutzername öffnet das Fenster', (await klickIn(z, 'n')) === 1);
pruefe('zweiter Klick ins leere Feld öffnet wieder', (await klickIn(z, 'n')) === 1);
pruefe('Passwortfeld, noch leer: öffnet', (await klickIn(z, 'p')) === 1);
pruefe('Suchfeld daneben nie', (await klickIn(z, 'q')) === 0);
{ const v = auf(); await z.js(`document.getElementById('n').click()`); await warte(300); pruefe('Klick durch die Seite selbst zählt nicht', auf() === v); }
{ const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('Schlüssel öffnet noch einmal', await bis(() => auf() === v + 1, 3000), String(auf() - v)); }
pruefe('Fokus ist danach in der Seite', (await s.js('document.activeElement.tagName')) === 'WEBVIEW');

z = await seite('eins');
await z.js(`document.getElementById('n').value = 'enrico'`);
await s.js(`${Q('.win__key')}.click(); 1`); await warte(500);
pruefe('Schlüssel setzt den Cursor ins erste leere Feld', (await z.js('document.activeElement.id')) === 'p', await z.js('document.activeElement.id'));

z = await seite('stufe');
pruefe('Benutzername allein auf der ersten Seite: öffnet', (await klickIn(z, 'n')) === 1);
for (const [n, was] of [['gmx', 'GMX'], ['miro', 'Miro']]) { z = await seite(n); pruefe(`nur E-Mail auf der ersten Seite wie bei ${was}: öffnet, Schlüssel da`, (await klickIn(z, 'n')) === 1 && (await schluessel())); }
z = await seite('brief');
pruefe('Newsletter mit „Anmelden“: nichts', (await klickIn(z, 'n')) === 0 && !(await schluessel()));
z = await seite('rahmen');
await bis(schluessel, 4000); // fremde Adresse im Rahmen, wie bei Anmelde- und Zahlungsdiensten
{ const v = auf(); const [x, y] = JSON.parse(await z.js(`(() => { const r = document.getElementById('r').getBoundingClientRect(); return JSON.stringify([r.left + 60, r.top + 15]); })()`)); await z.klick(x, y); await warte(500); pruefe('Anmeldung im eingebetteten Fenster: öffnet, Schlüssel da', auf() === v + 1 && (await schluessel()), String(auf() - v)); }
{ const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('Schlüssel findet das Feld im eingebetteten Fenster', await bis(() => auf() === v + 1, 3000)); }
{ /* Enrico 24.12. 09:16: Seite nach einer Web-Suche nicht mehr anklickbar */
  z = await seite('eins');
  await s.js(`window.open = () => null; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, ctrlKey: true, bubbles: true })); 1`); await warte(500);
  const ging = await s.js(`(() => { const i = document.querySelector('[role=dialog] input, .search input, input[type=search]'); if (!i) return 'kein Feld'; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'stellen hamburg xyz'); i.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((r) => setTimeout(() => { const b = [...document.querySelectorAll('[role=option], li button, li')].find((x) => /im Web suchen/.test(x.textContent)); b?.click(); r(b ? 'ja' : 'kein Eintrag'); }, 500)); })()`);
  await warte(600);
  const pe = () => s.js(`getComputedStyle(${Q('webview')}).pointerEvents`);
  const m = JSON.parse(await s.js(`(() => { const w = ${Q('webview')}.getBoundingClientRect(); return JSON.stringify([w.left + 60, w.top + 300]); })()`));
  await s.klick(...m); await warte(400);
  pruefe('nach einer Web-Suche bleibt die Seite anklickbar', ging === 'ja' && (await pe()) === 'auto', `${ging}, ${await pe()}`);
  await s.js(`(() => { const d = new DataTransfer(); d.setData('text/uri-list', 'https://example.org'); window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: d, bubbles: true })); return new Promise((r) => setTimeout(r, 200)); })()`);
  const zu = await pe();
  await s.ruf('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0] + 5, y: m[1] + 5 }); await warte(200);
  pruefe('ein Link-Ziehen, das nie endet, sperrt die Seite nicht', zu === 'none' && (await pe()) === 'auto', `${zu} → ${await pe()}`);
  await s.js(`document.body.classList.add('gesture'); 1`);
  for (let i = 0; i < 4; i++) { await s.ruf('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0] + 10 + i * 3, y: m[1] }); await warte(40); }
  pruefe('ebenso ein verlorenes Loslassen', (await pe()) === 'auto');
}
z = await seite('neu');
pruefe('Registrieren: weder E-Mail noch neues Passwort', (await klickIn(z, 'n')) + (await klickIn(z, 'p')) === 0);
pruefe('kein Schlüssel beim Registrieren', !(await schluessel()));
z = await seite('suche');
pruefe('Suche und Newsletter: nichts', (await klickIn(z, 'n')) + (await klickIn(z, 'q')) + (await klickIn(z, 'm')) === 0 && !(await schluessel()));
z = await seite('code');
pruefe('Einmal-Code: nichts', (await klickIn(z, 'n')) === 0);
z = await seite('spaet');
pruefe('Formular kommt erst später: Schlüssel erscheint', await bis(schluessel, 4000));
pruefe('und der Klick öffnet', (await klickIn(z, 'n')) === 1);
{ /* F-289: Kontaktdaten */
  const pw = zahl('passwort'); auf = () => zahl('kontaktmenue'); // A494: am Feld erscheint das Menü, Ablauf in angaben.mjs
  z = await seite('kontakt');
  pruefe('Kontaktformular: Knopf mit Person', await bis(() => s.js(`${Q('.win__key')}?.getAttribute('aria-label') === 'Kontaktdaten einsetzen …'`), 3000));
  await s.bild('anmeldung-2-kontakt.png');
  pruefe('Vorname zeigt das Menü, nicht „Passwörter“', (await klickIn(z, 'n')) === 1 && zahl('passwort') === pw);
  pruefe('jeder Klick in ein leeres Feld zeigt es wieder', (await klickIn(z, 'n')) + (await klickIn(z, 'm')) + (await klickIn(z, 'a')) === 3);
  await z.js(`document.getElementById('n').value = 'Enrico'`);
  pruefe('gefülltes Feld: nichts', (await klickIn(z, 'n')) === 0);
  pruefe('IBAN nie', (await klickIn(z, 'i')) === 0);
  { const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('Knopf zeigt es auch', await bis(() => auf() === v + 1, 3000)); }
  z = await seite('jobs');
  pruefe('Jobsuche und einzelne E-Mail: nichts', (await klickIn(z, 'm')) + (await klickIn(z, 'q')) === 0 && !(await schluessel()));
  z = await seite('neu');
  pruefe('Registrieren mit nur einer E-Mail: nichts', (await klickIn(z, 'n')) === 0);
  const ko = zahl('kontaktmenue'); auf = () => zahl('karte');
  z = await seite('karte');
  pruefe('Kartenfelder: Knopf mit Karte', await bis(() => s.js(`${Q('.win__key')}?.getAttribute('aria-label') === 'Kreditkarte einsetzen …'`), 3000));
  await s.bild('anmeldung-3-karte.png');
  pruefe('Kartennummer zeigt das Karten-Menü (A499)', (await klickIn(z, 'n')) === 1);
  pruefe('noch leer: der nächste Klick öffnet wieder (A494, M8)', (await klickIn(z, 'n')) === 1);
  await z.js(`document.getElementById('n').value = 'x'`);
  pruefe('Prüfziffer (als Passwortfeld gebaut) auch, „Passwörter“ nicht', (await klickIn(z, 'p')) === 1 && zahl('passwort') === pw);
  z = await seite('kasse');
  pruefe('Kartennummer allein: nichts', (await klickIn(z, 'n')) === 0 && zahl('kontaktmenue') === ko);
  pruefe('„Passwörter“ blieb dabei zu', zahl('passwort') === pw);
}
{ /* Enrico 24.12. 08:40: Stern und Knopf dürfen beim Drücken nicht wegspringen, auch nicht in schmalen Portalen */
  z = await seite('eins');
  await s.js(`document.activeElement?.blur(); 1`);
  const mitte = async (sel) => JSON.parse(await s.js(`(() => { const r = ${Q(sel)}.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
  const drueck = async (sel) => { const [x, y] = await mitte(sel); await s.ruf('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await s.ruf('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await warte(150); const [x2, y2] = await mitte(sel); await s.ruf('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await warte(400); return Math.hypot(x2 - x, y2 - y); };
  await s.js(`window.__st = 0; ${Q('.win__star:not(.win__key)')}.addEventListener('click', () => window.__st++); 1`);
  const weg = await drueck('.win__star:not(.win__key)');
  pruefe('Stern bleibt beim Drücken stehen und nimmt den Klick an', weg < 1 && (await s.js('window.__st')) === 1, `${Math.round(weg)} px`);
  await s.bild('anmeldung-4-stern.png');
  await s.js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); 1`); await warte(300);
  await s.js(`${Q('.win__address input')}.focus(); 1`); await warte(200);
  await s.js(`window.__st = 0; 1`);
  const weg2 = await drueck('.win__star:not(.win__key)');
  pruefe('ebenso bei aufgeklappter Adresszeile', weg2 < 1 && (await s.js('window.__st')) === 1, `${Math.round(weg2)} px`);
}
pruefe('Seite sieht nichts vom Baustein', (await z.js(`typeof require + typeof ipcRenderer + typeof window.esApp + typeof anmeldefeld`)) === 'undefinedundefinedundefinedundefined');
pruefe('fremde Aufrufe ohne Wirkung', (await s.js(`window.esApp.einsetzen(1, 'passwort')`)) === false && (await s.js(`window.esApp.einsetzen('x', 'kontakt')`)) === false);
pruefe('keine Fehler in E-Sources und in der Seite', !s.fehler.length && !z.fehler.length, [...s.fehler, ...z.fehler].join(' | ').slice(0, 300));
await app.beenden();
for (const c of offen) c.destroy();
app1.close(); fremd.close();
console.log(schlecht ? `\n${schlecht} FEHLER` : '\nalles ok');
process.exit(schlecht ? 1 : 0);
