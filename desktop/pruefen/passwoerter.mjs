/**
 * A491 (F-288, Option A): prüft den eigenen Passwortspeicher in der echten App, mit nachgestellten Seiten und erfundenen Passwörtern.
 * Schlüsselbund, Touch ID und das kleine Menü am Feld gibt es nur am Mac; hier zählt die App mit (touchid.txt, menue.txt, passwort.txt).
 * Aufruf wie portale.mjs.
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
const form = (extra = '') => `<form method="post" action="/rein"><label>Benutzername <input id="n" name="user"></label><label>Passwort <input id="p" name="pw" type="password"></label><button id="los">Anmelden</button></form>${extra}`;
const baustein = (art) => `<h1>Mit Account anmelden</h1><x-login></x-login><script>
customElements.define('x-feld', class extends HTMLElement { connectedCallback() { const r = this.attachShadow({ mode: 'open' }); r.innerHTML = '<label>' + this.title + ' <input id="f" type="' + this.getAttribute('art') + '"' + (this.getAttribute('ac') ? ' autocomplete="' + this.getAttribute('ac') + '"' : '') + '></label>'; } });
customElements.define('x-login', class extends HTMLElement { connectedCallback() { const r = this.attachShadow({ mode: 'open' });
  r.innerHTML = ${art === 'pw' ? `'<x-feld title="Passwort" art="password" ac="current-password"></x-feld><div id="los" style="width:120px;height:30px;background:#9cf">Login</div>'` : `'<x-feld title="E-Mail" art="email" ac="username"></x-feld><div id="los" style="width:120px;height:30px;background:#9cf">Weiter</div>'`};
  r.getElementById('los').onclick = () => { ${art === 'pw' ? "location.href = '/lang'" : "location.href = '/kapsel2'"}; }; } });
</script>`;
const SEITE = {
  kapsel1: baustein('mail'),
  kapsel2: baustein('pw'),
  lang: '<h1>Postfach</h1><img src="/nie">',
  anmelden: form(),
  drin: '<h1>Willkommen</h1><p>Du bist drin.</p>',
  eins: '<h1>Anmelden</h1><form action="/zwei"><input id="n" type="email" name="mail"><button id="los">Weiter</button></form>',
  zwei: '<form method="post" action="/rein"><input type="hidden" autocomplete="username" value="zwei@example.org"><input id="p" name="pw" type="password"><button id="los">Anmelden</button></form>',
  app: '<div id="d"><input id="n" name="login"><input id="p" type="password"><button id="los" type="button" onclick="setTimeout(() => { d.innerHTML = \'<h1>Drin</h1>\'; }, 400)">Login</button></div><script>window.__i = 0; addEventListener("input", () => window.__i++)</script>',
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


const zahl = (art) => { const d = path.join(speicher, art + '.txt'); return existsSync(d) ? readFileSync(d, 'utf8').trim().split('\n').length : 0; };
let auf = () => zahl('passwort');
const seite = async (name) => { await oeffne(`${F}/${name}`); const z = await app.gast('/' + name); await bis(() => z.js(`document.readyState === 'complete'`)); await warte(700); return z; };

const F2 = F.replace('127.0.0.1', 'localhost');
const datei = path.join(speicher, 'Passwoerter', 'passwoerter.bin');
const zeilen = (n) => { const d = path.join(speicher, n); return existsSync(d) ? readFileSync(d, 'utf8').trim().split('\n') : []; };
const setze = (z, id, wert) => z.js(`(() => { const e = document.getElementById('${id}'); e.focus(); e.value = ${JSON.stringify(wert)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const klick = async (z, id) => { const [x, y] = JSON.parse(await z.js(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`)); await z.klick(x, y); };
const leiste = () => s.js(`${Q('.pwbar')}?.innerText.replace(/\\s+/g, ' ') ?? ''`);
const antworte = (t) => s.js(`[...${Q('.pwbar')}.querySelectorAll('button')].find((b) => b.textContent === '${t}').click(); 1`);
const werte = (z) => z.js(`JSON.stringify([document.getElementById('n')?.value, document.getElementById('p')?.value])`);
const auf2 = async (basis, name) => { await oeffne(`${basis}/${name}`); let z; await bis(async () => { z = await app.gast(`${basis.split('//')[1]}/${name}`); return z && z.js(`document.readyState === 'complete'`); }); await warte(700); return z; };
const PW = 'Geheim-äß-4711'; const PW2 = 'Neu-äß-0815';

let z = await auf2(F, 'anmelden');
await setze(z, 'n', 'enrico'); await setze(z, 'p', 'falsch'); await klick(z, 'los'); await warte(4500);
pruefe('falsches Passwort (Seite zeigt das Feld wieder): keine Frage', (await leiste()) === '' && !existsSync(datei));
z = await auf2(F, 'anmelden');
await setze(z, 'n', 'enrico'); await setze(z, 'p', PW); await klick(z, 'los');
pruefe('Anmeldung geklappt: Leiste fragt am Portal', await bis(async () => (await leiste()).includes('speichern?'), 9000), await leiste());
pruefe('sie nennt den Namen, nie das Passwort', (await leiste()).includes('enrico') && !(await s.js('document.body.innerHTML')).includes('Geheim'));
await s.bild('passwort-1-frage.png');
await warte(2500);
pruefe('sie bleibt stehen, vorher wird nichts gespeichert', (await leiste()) !== '' && !existsSync(datei));
await antworte('Speichern');
pruefe('Speichern legt die Datei an, Leiste ist weg', (await bis(() => existsSync(datei))) && (await bis(async () => (await leiste()) === '')));
const roh = () => readFileSync(datei).toString('latin1') + readFileSync(datei).toString('utf8');
pruefe('Datei verrät weder Passwort noch Name noch Seite', !/Geheim|enrico|127\.0\.0\.1/.test(roh()));
pruefe('Datei nur für den Besitzer lesbar', (statSync(datei).mode & 0o077) === 0);
pruefe('E-Sources bekommt nur Seite, Name, Datum', (await s.js(`window.esApp.passwortListe().then((l) => JSON.stringify([Object.keys(l.eintraege[0]).sort(), l.eintraege.length]))`)) === '[["id","name","seite","zeit"],1]');
pruefe('nichts davon in den Daten für Abgleich und Sicherung', !(await s.js(`JSON.stringify(Object.entries(localStorage))`)).includes('Geheim'));

z = await auf2(F, 'anmelden');
const apple = auf();
await warte(800); pruefe('Laden füllt nichts aus', (await werte(z)) === '["",""]');
await klick(z, 'n'); await warte(400);
pruefe('Klick ins Feld zeigt die eigenen Einträge statt Apples Fenster', zeilen('menue.txt').at(-1) === 'enrico' && auf() === apple && (await werte(z)) === '["",""]');
await s.js(`${Q('.win__key')}.click(); 1`);
pruefe('Schlüssel: Freigabe, dann beide Felder', (await bis(async () => (await werte(z)) === JSON.stringify(['enrico', PW]))) && zeilen('touchid.txt').length === 1, await werte(z));
z = await auf2(F, 'app');
await s.js(`${Q('.win__key')}.click(); 1`);
pruefe('Seite ohne Formular: gefüllt, Seite merkt es', (await bis(async () => (await werte(z)) === JSON.stringify(['enrico', PW]))) && (await z.js('window.__i')) >= 2, await werte(z));
await klick(z, 'los'); await warte(4500);
pruefe('gleiches Passwort: keine neue Frage', (await leiste()) === '');

z = await auf2(F2, 'anmelden');
{ const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('andere Adresse bekommt nichts, dort öffnet Apple', (await bis(() => auf() === v + 1)) && (await werte(z)) === '["",""]', await werte(z)); }

z = await auf2(F, 'anmelden');
await setze(z, 'n', 'enrico'); await setze(z, 'p', PW2); await klick(z, 'los');
pruefe('geändertes Passwort: „übernehmen?“', await bis(async () => (await leiste()).includes('übernehmen?'), 9000), await leiste());
await antworte('Übernehmen'); await bis(async () => (await leiste()) === ''); await warte(300);
z = await auf2(F, 'anmelden'); await s.js(`${Q('.win__key')}.click(); 1`);
pruefe('danach gilt das neue', await bis(async () => (await werte(z)) === JSON.stringify(['enrico', PW2])), await werte(z));

z = await auf2(F2, 'eins');
await setze(z, 'n', 'zwei@example.org'); await klick(z, 'los');
await bis(async () => { z = await app.gast('/zwei'); return z && z.js(`!!document.getElementById('p')`); }); await warte(600);
await setze(z, 'p', PW); await klick(z, 'los');
pruefe('zwei Schritte: Name aus dem ersten', await bis(async () => (await leiste()).includes('zwei@example.org'), 9000), await leiste());
await antworte('Speichern'); await bis(async () => (await leiste()) === ''); await warte(300);
z = await auf2(F2, 'eins'); const t = zeilen('touchid.txt').length;
await s.js(`${Q('.win__key')}.click(); 1`);
pruefe('erster Schritt: Name eingesetzt', await bis(async () => (await z.js(`document.getElementById('n').value`)) === 'zwei@example.org'), await z.js(`location.href + '|' + document.getElementById('n').value`));
await klick(z, 'los'); await bis(async () => { z = await app.gast('/zwei'); return z && z.js(`!!document.getElementById('p')`); }); await warte(700);
await s.js(`${Q('.win__key')}.click(); 1`);
pruefe('zweiter Schritt: Passwort, eine Freigabe für beide', (await bis(async () => (await z.js(`document.getElementById('p').value`)) === PW)) && zeilen('touchid.txt').length === t + 1, String(zeilen('touchid.txt').length - t));

{ /* Enrico 24.12. 10:26 (GMX): Felder in gekapselten Bausteinen, kein echter Knopf, Postfach lädt endlos */
  const tief = (id) => `document.querySelector('x-login').shadowRoot.querySelector('${id === 'los' ? '#los' : 'x-feld'}')${id === 'los' ? '' : ".shadowRoot.getElementById('f')"}`;
  const ort = async (z, id) => JSON.parse(await z.js(`(() => { const r = ${tief(id)}.getBoundingClientRect(); return JSON.stringify([r.left + 20, r.top + r.height / 2]); })()`));
  const tippe = async (z, t) => { const [x, y] = await ort(z, 'f'); await z.klick(x, y); await warte(300); await z.ruf('Input.insertText', { text: t }); await warte(200); };
  const G = F.replace('127.0.0.1', '127.0.0.2');
  z = await auf2(G, 'kapsel1');
  pruefe('gekapseltes Feld: Schlüssel steht am Portal', await bis(() => s.js(`!!${Q('.win__key')}`), 4000));
  await tippe(z, 'es82@gmx.example'); await z.klick(...(await ort(z, 'los')));
  await bis(async () => { z = await app.gast('/kapsel2'); return z && z.js(`!!${tief('f')}`); }); await warte(700);
  await tippe(z, PW); await z.klick(...(await ort(z, 'los')));
  pruefe('gekapselt, ohne Knopf, Seite lädt endlos: Leiste kommt mit Namen', await bis(async () => (await leiste()).includes('es82@gmx.example'), 14000), await leiste());
  await antworte('Speichern'); await bis(async () => (await leiste()) === ''); await warte(300);
  z = await auf2(G, 'kapsel1'); await bis(() => s.js(`!!${Q('.win__key')}`), 4000); await s.js(`${Q('.win__key')}.click(); 1`);
  pruefe('gekapselt: Name wird eingesetzt', await bis(async () => (await z.js(`${tief('f')}.value`)) === 'es82@gmx.example'));
  z = await auf2(G, 'kapsel2'); await bis(() => s.js(`!!${Q('.win__key')}`), 4000); await s.js(`${Q('.win__key')}.click(); 1`);
  pruefe('gekapselt: Passwort wird eingesetzt', await bis(async () => (await z.js(`${tief('f')}.value`)) === PW));
}
z = await auf2(F, 'anmelden');
await setze(z, 'n', 'anderer'); await setze(z, 'p', 'xyz-1'); await klick(z, 'los'); await bis(async () => (await leiste()).includes('speichern?'), 9000);
await antworte('Nie für diese Seite'); await bis(async () => (await leiste()) === '');
z = await auf2(F, 'anmelden');
await setze(z, 'n', 'dritter'); await setze(z, 'p', 'xyz-2'); await klick(z, 'los'); await warte(4500);
pruefe('„Nie für diese Seite“ hält', (await leiste()) === '');

pruefe('App beendet sich', await app.beenden());
mehr = { ohneTouchId: true };
app = await starte(); s = app.seite;
await warte(1200); await s.js(`document.querySelector('.greeting__x')?.click(); window.__p = (${P}).dataset.panelId; 1`); await warte(500);
pruefe('nach dem Neustart noch da', (await s.js(`window.esApp.passwortListe().then((l) => l.eintraege.map((e) => e.name).join())`)) === 'enrico,es82@gmx.example,zwei@example.org', await s.js(`window.esApp.passwortListe().then((l) => JSON.stringify(l))`));
z = await auf2(F, 'anmelden');
{ const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('ohne Touch ID: Apples Fenster statt schwächerer Freigabe', (await bis(() => auf() === v + 1)) && (await werte(z)) === '["",""]'); }
/* Liste unter Daten & Geräte */
await s.js(`document.querySelector('button.tb-gear, .tb-gear button').click(); 1`); await warte(500);
await s.js(`[...document.querySelectorAll('.menu__list [role=menuitem], .menu__list button')].find((b) => /Daten & Geräte/.test(b.textContent)).click(); 1`); await warte(500);
await s.js(`[...document.querySelectorAll('.menu__list [role=menuitem], .menu__list button')].find((b) => /Gespeicherte Passwörter/.test(b.textContent)).click(); 1`); await warte(700);
await s.bild('passwort-2-liste.png');
pruefe('Liste zeigt Seite und Name', /enrico/.test(await s.js(`document.querySelector('.pwdlg').innerText`)));
const loesch = () => s.js(`document.querySelector('.pwdlg__list li:has(b) button[aria-label*="enrico"]:last-of-type').click(); 1`);
await loesch(); await warte(300);
pruefe('Löschen fragt nach', (await s.js(`window.esApp.passwortListe().then((l) => l.eintraege.length)`)) === 3);
await loesch(); await warte(600);
pruefe('zweiter Klick löscht nur diesen, Fokus bleibt im Fenster', (await s.js(`window.esApp.passwortListe().then((l) => l.eintraege.map((e) => e.name).join())`)) === 'es82@gmx.example,zwei@example.org' && (await s.js(`document.querySelector('.pwdlg').contains(document.activeElement)`)));
pruefe('keine Fehler', !s.fehler.length && !z.fehler.length, [...s.fehler, ...z.fehler].join(' | ').slice(0, 300));
await app.beenden();
/* A492: Schlüsselbund lässt die Datei nicht öffnen – sagen statt still wegbleiben, nichts überschreiben */
{
  const datei = path.join(speicher, 'Passwoerter', 'passwoerter.bin');
  const spur = () => readFileSync(path.join(speicher, 'anmeldung.jsonl'), 'utf8');
  writeFileSync(datei, 'unlesbar');
  app = await starte(); s = app.seite;
  await warte(1200); await s.js(`document.querySelector('.greeting__x')?.click(); window.__p = (${P}).dataset.panelId; 1`); await warte(500);
  z = await auf2(F.replace('127.0.0.1', '127.0.0.3'), 'anmelden');
  await setze(z, 'n', 'vierter'); await setze(z, 'p', 'xyz-4'); await klick(z, 'los');
  pruefe('Schlüsselbund nicht erlaubt: Leiste sagt es', await bis(async () => (await leiste()).includes('Schlüsselbund'), 9000), await leiste());
  await antworte('Verstanden');
  pruefe('danach zu, Datei unberührt', (await bis(async () => (await leiste()) === '')) && readFileSync(datei, 'utf8') === 'unlesbar');
  pruefe('Schritte im Protokoll, ohne Name und Passwort', /Schlüsselbund nicht erlaubt/.test(spur()) && /Passwort abgeschickt/.test(spur()) && !/vierter|xyz-4/.test(spur()), spur());
  await app.beenden();
}
for (const c of offen) c.destroy();
app1.close(); fremd.close();
console.log(schlecht ? `\n${schlecht} FEHLER` : '\nalles ok');
process.exit(schlecht ? 1 : 0);
