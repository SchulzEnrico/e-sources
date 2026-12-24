/**
 * A502 (F-288): prüft die Sicherungsdatei der Passwörter in der echten App: auf einem Gerät sichern, auf einem zweiten, leeren laden.
 * Alle Passwörter sind erfunden. Touch ID und die Fenster für Ordner und Datei gibt es hier nicht: touchid.txt zählt mit, der Ort ist vorgegeben.
 * Aufruf wie portale.mjs.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const electron = createRequire(import.meta.url)('electron');
const wurzel = path.resolve(import.meta.dirname, '..');
const dist = path.resolve(wurzel, '../web/dist');
const bilder = process.argv[2] ?? tmpdir();
const neuerSpeicher = () => mkdtempSync(path.join(tmpdir(), 'es-pwdatei-'));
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
let dbg = 9700;
let mehr = {};
async function starte() {
  const p = ++dbg;
  const kind = spawn(electron, ['e-sources', '--lang=de', '--no-sandbox', '--no-proxy-server', `--remote-debugging-port=${p}`], { cwd: wurzel, env: { ...process.env, ES_APP_TEST: JSON.stringify({ speicher, start: START, ...mehr }) }, stdio: 'ignore' });
  const ziele = async () => (await fetch(`http://127.0.0.1:${p}/json/list`)).json();
  const erste = await bis(async () => (await ziele()).find((z) => z.type === 'page' && z.url.startsWith(START)), 20000);
  const seite = await Ziel.auf(erste.webSocketDebuggerUrl);
  await bis(() => seite.js(`!!document.querySelector('.toolbar .tb-gear')`));
  const beenden = async () => { const zu = new Promise((r) => kind.once('exit', () => r(true))); seite.js('window.close()').catch(() => {}); if (!(await Promise.race([zu, warte(8000)]))) { kind.kill('SIGKILL'); return false; } return true; };
  return { seite, beenden };
}
let schlecht = 0;
const pruefe = (name, ok, mehr = '') => { if (!ok) schlecht++; console.log((ok ? 'ok      ' : 'FEHLER  ') + name + (mehr !== '' ? '  → ' + mehr : '')); };

const { speicher: tresor } = createRequire(import.meta.url)('../e-sources/passwoerter.js');
const { angaben } = createRequire(import.meta.url)('../e-sources/angaben.js');
const key = createHash('sha256').update('nur für die Prüfung').digest(); // wie in main.js
const krypto = {
  zu: async (t) => { const c = createCipheriv('aes-256-ctr', key, Buffer.alloc(16)); return Buffer.concat([c.update(t, 'utf8'), c.final()]); },
  auf: async (b) => { const c = createDecipheriv('aes-256-ctr', key, Buffer.alloc(16)); return Buffer.concat([c.update(b), c.final()]).toString('utf8'); },
  ordner: async (o) => { mkdirSync(o, { recursive: true }); },
};
const PW = 'Geheim-äß-4711'; const WORT = 'Kennwort-der-Datei-ä1';
const datei = path.join(mkdtempSync(path.join(tmpdir(), 'es-ziel-')), 'Test.espw');
const da = async (o) => (await tresor(path.join(o, 'Passwoerter'), krypto).alles()).eintraege;
{ const t = tresor(path.join(speicher, 'Passwoerter'), krypto); await t.sichere('https://auth.gmx.net', ['https://www.gmx.net'], 'es82', PW); await t.sichere('https://konto.example', [], 'erika', 'Zwei-22');
  await angaben(path.join(speicher, 'Angaben'), krypto).sichere({ titel: 'Privat', vorname: 'Erika', nachname: 'Muster', ort: 'Hamburg' }); }
let s;
const D = `document.querySelector('.pwdlg')`;
const auf = async () => {
  await bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`), 15000); await warte(800);
  await s.js(`localStorage.setItem('esource.tours.auto', 'off'); document.querySelector('[aria-label="Begrüßung schließen"]')?.click(); document.querySelector('button.tb-gear, .tb-gear button').click()`); await warte(500);
  for (const n of ['Daten & Geräte', 'Gespeicherte Passwörter']) { await s.js(`[...document.querySelectorAll('.menu__list [role=menuitem], .menu__list button')].find((b) => b.textContent.includes('${n}')).click()`); await warte(500); }
};
const knopf = (t) => s.js(`[...${D}.querySelectorAll('.pwfile button')].find((b) => b.textContent === '${t}').click(); 1`);
const setze = (i, w) => s.js(`(() => { const e = ${D}.querySelectorAll('.pwfile input:not([type=checkbox])')[${i}]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(w)}); e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const meldung = () => s.js(`${D}.querySelector('.pwfile .pwdlg__msg').textContent`);
const sagt = (t, ms) => bis(async () => (await meldung()).includes(t), ms);
const finger = () => (existsSync(path.join(speicher, 'touchid.txt')) ? readFileSync(path.join(speicher, 'touchid.txt'), 'utf8').trim().split('\n').length : 0);

/* 1 · altes Gerät: sichern */
mehr = { passwortDatei: datei };
let app = await starte(); s = app.seite; await auf();
await knopf('Sicherungsdatei anlegen …'); await warte(300);
pruefe('Fokus steht im Kennwortfeld, es ist verdeckt', await s.js(`document.activeElement === ${D}.querySelector('.pwfile input') && document.activeElement.type === 'password'`));
await s.bild('pwdatei-1-anlegen.png');
await setze(0, 'kurz'); await setze(1, 'kurz'); await knopf('Ordner wählen und sichern');
pruefe('kurzes Kennwort: nein', (await sagt('zu kurz')) && !existsSync(datei) && finger() === 0);
await setze(0, WORT); await setze(1, WORT + 'x'); await knopf('Ordner wählen und sichern');
pruefe('verschieden getippt: nein', (await sagt('verschieden')) && !existsSync(datei) && finger() === 0);
await setze(1, WORT); await knopf('Ordner wählen und sichern');
pruefe('gesichert, Meldung nennt Name und Anzahl', await sagt('„Test.espw“ mit 2 Passwörtern und 1 Satz', 15000), await meldung());
pruefe('vorher einmal Touch ID', finger() === 1);
await warte(200); await s.bild('pwdatei-2-gesichert.png');
pruefe('Felder sind weg, Fokus zurück am Knopf', await s.js(`!${D}.querySelector('.pwfile input') && document.activeElement.textContent === 'Sicherungsdatei anlegen …'`));
const roh = readFileSync(datei);
pruefe('Datei verrät nichts, nur für den Besitzer lesbar, kein Rest daneben', !/Geheim|es82|gmx|Erika|Hamburg/.test(roh.toString('latin1') + roh.toString('utf8')) && (statSync(datei).mode & 0o077) === 0 && !existsSync(datei + '.neu'));
pruefe('Oberfläche und Daten für Abgleich und Sicherung ohne Passwort und Kennwort', !/Geheim|Kennwort-der/.test(await s.js(`document.documentElement.outerHTML + JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage))`)));
await knopf('Sicherungsdatei anlegen …'); await warte(200); await setze(0, WORT); await setze(1, WORT); await s.js(`[...${D}.querySelectorAll('.pwfile input[type=checkbox]')].at(-1).click(); 1`); await knopf('Ordner wählen und sichern');
pruefe('ohne „Meine Angaben“, Touch ID fragt wieder', (await sagt('mit 2 Passwörtern.', 15000)) && finger() === 2, await meldung());
writeFileSync(datei, roh);
pruefe('keine Fehler', !s.fehler.length, s.fehler.join(' | ').slice(0, 300)); await app.beenden();

/* 2 · neues, leeres Gerät ohne Touch ID: laden */
const alt = speicher; speicher = neuerSpeicher(); mehr = { passwortDatei: datei, ohneTouchId: true };
app = await starte(); s = app.seite; await auf();
await knopf('Sicherungsdatei laden …'); await bis(() => s.js(`!!${D}.querySelector('.pwfile input')`));
await setze(0, 'falsches Kennwort'); await knopf('Laden');
pruefe('falsches Kennwort: nichts verändert', (await sagt('passt nicht', 15000)) && !(await da(speicher)).length);
await setze(0, WORT); await s.bild('pwdatei-3-laden.png'); await knopf('Laden');
pruefe('geladen', await sagt('2 neu, 0 durch jüngere ersetzt, 0 unverändert, dazu 1 Satz', 15000), await meldung());
await app.beenden();
pruefe('alles ist angekommen', JSON.stringify((await da(speicher)).map((e) => [e.seite, e.auch, e.name, e.pw, e.zeit])) === JSON.stringify((await da(alt)).map((e) => [e.seite, e.auch, e.name, e.pw, e.zeit])));
app = await starte(); s = app.seite; await auf();
pruefe('nach dem Neustart in der Liste', /es82/.test(await s.js(`${D}.innerText`)));
await knopf('Sicherungsdatei anlegen …'); await warte(200); await setze(0, WORT); await setze(1, WORT); await knopf('Ordner wählen und sichern');
pruefe('ohne Touch ID gibt es keine Sicherungsdatei', await sagt('braucht es Touch ID'));
writeFileSync(datei, 'irgendeine andere Datei, die lang genug ist, um den Kopf zu füllen, und sonst nichts'); await knopf('Abbrechen'); await warte(200);
await knopf('Sicherungsdatei laden …'); await bis(() => s.js(`!!${D}.querySelector('.pwfile input')`)); await setze(0, WORT); await knopf('Laden');
pruefe('fremde Datei: sagt es', await sagt('keine Sicherungsdatei'));
pruefe('keine Fehler', !s.fehler.length, s.fehler.join(' | ').slice(0, 300)); await app.beenden();
console.log(schlecht ? `${schlecht} Fehler` : 'alles ok');
process.exit(schlecht ? 1 : 0);
