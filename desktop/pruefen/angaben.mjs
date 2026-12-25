/**
 * A494 (F-289, Option A): prüft „Meine Angaben“ in der echten App an nachgestellten Formularen, alle Angaben erfunden. Das Menü am Feld gibt es
 * nur am Mac; hier schreibt die App es in `kontaktmenue.txt` und nimmt den Punkt, der in `wahl.txt` steht. Aufruf wie anmeldung.mjs.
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
const speicher = mkdtempSync(path.join(tmpdir(), 'es-angaben-'));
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
  de: '<form><fieldset><label><input type="radio" name="anr" value="1"> Frau</label><label><input type="radio" name="anr" value="2" id="herr"> Herr</label></fieldset><label>Vorname* <input id="vn"></label><label>Name* <input id="nn"></label><label>Straße <input id="st"></label><label>Hausnr. <input id="hn"></label><label>Adresszusatz <input id="zu"></label><label>PLZ <input id="pl" maxlength="5"></label><label>Ort <input id="or"></label><label>Land <select id="la"><option value="">Bitte wählen</option><option value="AT">Österreich</option><option value="DE">Deutschland</option></select></label><label>Telefon <input id="te" type="tel"></label><label>E-Mail-Adresse <input id="em" type="email"></label><label>E-Mail wiederholen <input id="e2" type="email"></label><label>IBAN <input id="ib"></label><label>Geburtsdatum <input id="ge"></label><label>Bemerkung <input id="be"></label><input name="email_confirm_hp" id="k1" style="position:absolute;left:-9999px"><input name="company" id="k2" style="opacity:0"><div style="height:0;overflow:hidden"><input name="phone" id="k3"></div><label>Firma <input id="fi" value="schon da"></label><button id="los">Absenden</button></form><script>window.__i = 0; window.__ab = 0; addEventListener("input", () => window.__i++); document.forms[0].onsubmit = (e) => { window.__ab++; e.preventDefault(); }</script>',
  geb: '<form><label>Vorname <input id="vn"></label><label>Nachname <input id="nn"></label><label>Geburtstag <input id="g1" type="date"></label><label>Geburtsort <input id="go"></label><label>Geburtsname <input id="gn"></label><label>Eintrittsdatum <input id="ed" type="date"></label></form>',
  geb3: '<form><label>Vorname <input id="vn"></label><label>Nachname <input id="nn"></label><fieldset><legend>Geburtsdatum</legend><select id="t" name="birth_day" autocomplete="bday-day"><option value="">Tag</option><option>1</option><option>7</option></select><select id="m" name="birthMonth"><option value="">Monat</option><option value="x1">Januar</option><option value="x8">August</option></select><select id="j" name="geburtsjahr"><option value="">Jahr</option><option>1974</option><option>1975</option></select></fieldset></form>',
  gebus: '<html lang="en"><form><label>First name <input id="vn"></label><label>Last name <input id="nn"></label><label>Date of birth <input id="d1" placeholder="MM/DD/YYYY"></label></form>',
  geben: '<html lang="en"><form><label>First name <input id="vn"></label><label>Last name <input id="nn"></label><label>Date of birth <input id="d1"></label></form>',
  gebkind: '<form><label>Vorname <input id="vn"></label><label>Nachname <input id="nn"></label><label>Geburtsdatum des Kindes <input id="d1" type="date"></label></form>',
  kurz: '<form>' + '<label>Vor- und Nachname <input id="na"></label><label>Straße und Hausnummer <input id="st"></label><label>PLZ / Ort <input id="po"></label><label>Benutzername im Forum <input id="bn" name="user_name"></label></form>',
  en: '<form>' + '<input id="fn" name="first-name"><input id="ln" name="lastName"><input id="a1" name="address_line_1"><input id="a2" name="address_line_2"><input id="ci" name="shippingCity"><input id="zi" name="zipCode"><select id="co" name="country"><option>United States</option><option>Germany</option></select><input id="ph" autocomplete="tel-national" name="x9"><input id="vw" autocomplete="tel-country-code" name="phone_code"></form>',
  zwei: '<form><h3>Rechnung</h3><label>Vorname <input id="v1"></label><label>Nachname <input id="n1"></label><label>PLZ <input id="p1"></label><h3>Lieferung</h3><label>Vorname <input id="v2"></label><label>Nachname <input id="n2"></label><label>PLZ <input id="p2"></label></form>',
  // A498: Nur eine der beiden Anschriften hat eine Firma, dazu zwei Mitreisende mit einer Anschrift
  firma2: '<form><h3>Rechnung</h3><label>Vorname <input id="v1"></label><label>Nachname <input id="n1"></label><label>PLZ <input id="p1"></label><h3>Lieferung</h3><label>Firma <input id="f2"></label><label>Vorname <input id="v2"></label><label>Nachname <input id="n2"></label><label>PLZ <input id="p2"></label><h3>Kontakt</h3><label>E-Mail <input id="em"></label></form>',
  firma1: '<form><div><div><label><input type="radio" name="a1" value="Herr" id="h1"> Herr</label><label><input type="radio" name="a1" value="Frau"> Frau</label></div><label>Name <input id="v1"></label><label>Straße <input id="s1"></label><label>Nr <input id="x1" name="hausnummer"></label><label>Ort <input id="o1"></label><label>Firma <input id="f1"></label></div><div><div><label><input type="radio" name="a2" value="Herr" id="h2"> Herr</label><label><input type="radio" name="a2" value="Frau"> Frau</label></div><label>Name <input id="v2"></label><label>Straße und Nr. <input id="s2"></label><label>Ort <input id="o2"></label></div></form>',
  // A501: zwei Anschriften ohne Kasten, Überschrift und Kennzeichnung
  flach: '<form><label>Vorname <input id="v1"></label><label>Nachname <input id="n1"></label><label>PLZ <input id="p1"></label><label>Ort <input id="o1"></label><label>Firma <input id="f2"></label><label>Vorname <input id="v2"></label><label>Nachname <input id="n2"></label><label>PLZ <input id="p2"></label><label>Ort <input id="o2"></label></form>',
  flach2: '<form>' + [1, 2].map((i) => `<label>Firma <input id="f${i}"></label><label><input type="radio" name="a${i}" value="Herr" id="h${i}"> Herr</label><label><input type="radio" name="a${i}" value="Frau"> Frau</label><label>Vorname <input id="v${i}"></label><label>Nachname <input id="n${i}"></label><label>PLZ <input id="p${i}"></label><label>Ort <input id="o${i}"></label>`).join('') + '</form>',
  schluss: '<form>' + [1, 2].map((i) => `<label>Vorname <input id="v${i}"></label><label>Nachname <input id="n${i}"></label><label>PLZ <input id="p${i}"></label><label>Ort <input id="o${i}"></label><label>Firma <input id="f${i}"></label>`).join('') + '</form>',
  reise: '<form><h3>Person 1</h3><label>Vorname <input id="v1"></label><label>Nachname <input id="n1"></label><h3>Person 2</h3><label>Vorname <input id="v2"></label><label>Nachname <input id="n2"></label><h3>Anschrift</h3><label>Firma <input id="fi"></label><label>Straße <input id="st"></label><label>PLZ <input id="pl"></label></form>',
  umbau: '<form id="f"><label>Land <select id="la"><option value="">-</option><option>Deutschland</option></select></label><label>Vorname <input id="vn"></label><label>Ort <input id="or"></label></form><script>la.onchange = () => setTimeout(() => { const alt = document.getElementById("or").closest("label"); alt.outerHTML = "<label>Ort <input id=\\"or\\"></label><label>Nachname <input id=\\"nn\\"></label>"; }, 100)</script>',
  mix: '<form><label>Vorname <input id="vn"></label><label>Nachname <input id="nn"></label></form><form><label>Kartennummer <input id="kn"></label><label>Gültig bis <input id="gb"></label></form>',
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

const wahl = (t) => writeFileSync(path.join(speicher, 'wahl.txt'), t);
const menue = () => { const d = path.join(speicher, 'kontaktmenue.txt'); return existsSync(d) ? readFileSync(d, 'utf8').trim().split('\n') : []; };
auf = () => menue().length;
const steht = (ids) => z.js(`JSON.stringify(Object.fromEntries(${JSON.stringify(ids)}.map((i) => [i, document.getElementById(i).value])))`).then(JSON.parse);
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fenster = () => s.js(`!!document.querySelector('dialog.mydet[open]')`);
const taste = async (key, code) => { for (const type of ['keyDown', 'keyUp']) await s.ruf('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) }); await warte(80); };

let z = await seite('de');
/* 1 · noch nichts eingetragen: das Menü führt hin */
wahl('Meine Angaben eintragen …');
await klickIn(z, 'vn');
pruefe('ohne Angaben: Menü mit „eintragen“', menue().at(-1) === 'Meine Angaben eintragen …|-|Kontakte von Apple … (Esc schließt)|Auf dieser Seite nicht mehr', menue().at(-1));
pruefe('das Fenster geht auf, Fokus im Vornamen', (await bis(fenster)) && (await bis(() => s.js(`document.activeElement.id === 'md-vorname'`), 2000)));
await s.bild('angaben-1-leer.png');
/* 2 · nur mit der Tastatur ausfüllen und speichern */
await s.js(`document.getElementById('md-vorname').select(); document.getElementById('md-nachname').value === '' || 1`);
const tippe = async (id, t) => { await s.js(`document.getElementById('md-${id}').focus(); document.getElementById('md-${id}').select(); 1`); await s.ruf('Input.insertText', { text: t }); };
await taste('Escape', 27); pruefe('Esc schließt', !(await fenster()));
await klickIn(z, 'vn'); await bis(fenster); await warte(200);
for (const [i, t] of [['vorname', 'Erika'], ['nachname', 'Muster & Söhne'], ['strasse', 'Beispielweg'], ['hausnummer', '12a'], ['plz', '20095'], ['ort', 'Hamburg'], ['telefon', '+49 40 123456'], ['email', 'erika@example.org']]) await tippe(i, t);
await s.js(`(() => { const x = document.querySelector('.mydet__form select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(x, 'Herr'); x.dispatchEvent(new Event('change', { bubbles: true })); })()`);
await s.js(`(() => { const x = document.getElementById('md-geburtstag'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(x, '1975-08-07'); x.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await s.bild('angaben-2-voll.png');
await s.js(`document.getElementById('md-email').focus(); 1`); await taste('Enter', 13);
pruefe('Enter speichert, die Liste zeigt den Satz', await bis(() => s.js(`!!document.querySelector('.mydet .pwdlg__list li') && document.querySelector('.mydet').innerText.includes('Beispielweg 12a')`), 3000));
pruefe('Fokus bleibt im Fenster', await s.js(`document.querySelector('.mydet').contains(document.activeElement)`));
await s.bild('angaben-3-liste.png');
const bin = readFileSync(path.join(speicher, 'Angaben', 'angaben.bin'));
pruefe('Datei verschlüsselt, nichts davon im Speicher von E-Sources', !/Erika|Beispielweg|20095/.test(bin.toString('latin1')) && !(await s.js(`JSON.stringify({ ...localStorage }).includes('Beispielweg')`)));
await taste('Escape', 27);

/* 3 · ganzes Formular mit einem Klick */
wahl('Erika Muster && Söhne einsetzen');
await klickIn(z, 'st'); await warte(900);
const DE = { vn: 'Erika', nn: 'Muster & Söhne', st: 'Beispielweg', hn: '12a', zu: '', pl: '20095', or: 'Hamburg', la: 'DE', te: '+49 40 123456', em: 'erika@example.org', e2: 'erika@example.org', ib: '', ge: '07.08.1975', be: '', fi: 'schon da' };
{ const d = await steht(Object.keys(DE)); pruefe('deutsches Formular: alles am richtigen Platz, Vorhandenes bleibt, IBAN leer, Geburtsdatum steht da', gleich(d, DE), gleich(d, DE) ? '' : JSON.stringify(d)); }
pruefe('Anrede angeklickt', await z.js(`document.getElementById('herr').checked`));
{ const k = await steht(['k1', 'k2', 'k3']); pruefe('unsichtbare Köderfelder bekommen nichts', gleich(k, { k1: '', k2: '', k3: '' }), JSON.stringify(k)); }
pruefe('die Seite bemerkt die Eingaben, abgeschickt wird nichts', (await z.js('window.__i')) > 8 && (await z.js('window.__ab')) === 0);
pruefe('Fokus steht im angeklickten Feld', (await z.js('document.activeElement.id')) === 'st');
pruefe('leer gebliebenes Feld ohne passende Angabe fragt nicht', (await klickIn(z, 'zu')) === 0);
await s.bild('angaben-4-eingesetzt.png');

for (const [name, soll] of [['geb', { g1: '1975-08-07', go: '', gn: '', ed: '' }], ['geb3', { t: '7', m: 'x8', j: '1975' }], ['gebus', { d1: '08/07/1975' }], ['geben', { d1: '' }], ['gebkind', { d1: '' }]]) {
  z = await seite(name); await klickIn(z, 'vn'); await warte(700);
  const d = await steht(Object.keys(soll)); pruefe(`Geburtstag, Formular „${name}“`, gleich(d, soll), JSON.stringify(d));
}
z = await seite('kurz'); await klickIn(z, 'na'); await warte(700);
{ const d = await steht(['na', 'st', 'po', 'bn']); pruefe('zusammengefasste Felder', gleich(d, { na: 'Erika Muster & Söhne', st: 'Beispielweg 12a', po: '20095 Hamburg', bn: '' }), JSON.stringify(d)); }
z = await seite('en'); await bis(() => s.js(`!!${Q('.win__key')}`)); { const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); await warte(1200);
  const d = await steht(['fn', 'ln', 'a1', 'a2', 'ci', 'zi', 'co', 'ph', 'vw']); pruefe('englisches Formular über den Knopf, ohne Menü', auf() === v && gleich(d, { fn: 'Erika', ln: 'Muster & Söhne', a1: 'Beispielweg 12a', a2: '', ci: 'Hamburg', zi: '20095', co: 'Germany', ph: '040 123456', vw: '' }), JSON.stringify(d)); }
z = await seite('zwei'); await klickIn(z, 'n2'); await warte(600);
{ const d = await steht(['v1', 'n1', 'p1', 'v2', 'n2', 'p2']); pruefe('zwei Anschriften: nur die angeklickte', gleich(d, { v1: '', n1: '', p1: '', v2: 'Erika', n2: 'Muster & Söhne', p2: '20095' }), JSON.stringify(d)); }
/* A498: Satz mit Firma, danach wieder weg */
await s.js(`window.esApp.angabenSichern({ titel: 'Arbeit', anrede: 'Herr', vorname: 'Max', nachname: 'Test', firma: 'Test GmbH', strasse: 'Werkweg', hausnummer: '7', plz: '10115', ort: 'Berlin', email: 'max@example.org' })`);
wahl('Arbeit: Max Test einsetzen');
z = await seite('firma2'); await klickIn(z, 'v1'); await warte(600);
{ const d = await steht(['v1', 'n1', 'p1', 'f2', 'v2', 'n2', 'p2', 'em']); pruefe('Firma nur bei der Lieferung: Klick in die Rechnung lässt sie leer', gleich(d, { v1: 'Max', n1: 'Test', p1: '10115', f2: '', v2: '', n2: '', p2: '', em: 'max@example.org' }), JSON.stringify(d)); }
pruefe('… und der Klick in die Firma zeigt das Menü', (await klickIn(z, 'f2')) === 1); await warte(600);
{ const d = await steht(['f2', 'v2', 'n2', 'p2']); pruefe('Klick in die Firma füllt die ganze Lieferung', gleich(d, { f2: 'Test GmbH', v2: 'Max', n2: 'Test', p2: '10115' }), JSON.stringify(d)); }
z = await seite('firma1'); await klickIn(z, 'v2'); await warte(600);
{ const d = await steht(['v1', 's1', 'x1', 'o1', 'f1', 'v2', 's2', 'o2']); pruefe('Firma nur bei der Rechnung, ohne Überschriften: Lieferung ohne Firma, Hausnummer in der Straße', gleich(d, { v1: '', s1: '', x1: '', o1: '', f1: '', v2: 'Max Test', s2: 'Werkweg 7', o2: 'Berlin' }), JSON.stringify(d)); }
pruefe('Anrede nur in der angeklickten Anschrift', await z.js(`document.getElementById('h2').checked && !document.getElementById('h1').checked`));
/* A501: ohne jede Trennung auf der Seite */
z = await seite('flach'); await klickIn(z, 'v1'); await warte(600);
{ const d = await steht(['v1', 'o1', 'f2', 'v2', 'o2']); pruefe('ohne Trennung: Firma am Anfang der zweiten Anschrift bleibt leer', gleich(d, { v1: 'Max', o1: 'Berlin', f2: '', v2: '', o2: '' }), JSON.stringify(d)); }
await klickIn(z, 'v2'); await warte(600);
{ const d = await steht(['f2', 'v2', 'o2']); pruefe('… und kommt mit dem Klick in die zweite', gleich(d, { f2: 'Test GmbH', v2: 'Max', o2: 'Berlin' }), JSON.stringify(d)); }
z = await seite('flach2'); await klickIn(z, 'v1'); await warte(600);
{ const d = await steht(['f1', 'v1', 'o1', 'f2', 'v2', 'o2']); pruefe('beide mit Firma und Anrede am Anfang: nur die erste', gleich(d, { f1: 'Test GmbH', v1: 'Max', o1: 'Berlin', f2: '', v2: '', o2: '' }) && await z.js(`document.getElementById('h1').checked && !document.getElementById('h2').checked`), JSON.stringify(d)); }
await klickIn(z, 'o2'); await warte(600);
{ const d = await steht(['f2', 'v2', 'o2']); pruefe('… danach die zweite samt Anrede', gleich(d, { f2: 'Test GmbH', v2: 'Max', o2: 'Berlin' }) && await z.js(`document.getElementById('h2').checked`), JSON.stringify(d)); }
z = await seite('schluss'); await klickIn(z, 'v2'); await warte(600);
{ const d = await steht(['f1', 'v1', 'v2', 'o2', 'f2']); pruefe('Firma jeweils am Schluss: nur die zweite', gleich(d, { f1: '', v1: '', v2: 'Max', o2: 'Berlin', f2: 'Test GmbH' }), JSON.stringify(d)); }
z = await seite('reise'); await klickIn(z, 'v1'); await warte(600);
{ const d = await steht(['v1', 'n1', 'v2', 'n2', 'fi', 'st', 'pl']); pruefe('zwei Mitreisende, eine Anschrift: Person 1 und die Anschrift', gleich(d, { v1: 'Max', n1: 'Test', v2: '', n2: '', fi: 'Test GmbH', st: 'Werkweg 7', pl: '10115' }), JSON.stringify(d)); }
await s.js(`window.esApp.angabenListe().then((l) => window.esApp.angabenLoeschen(l.saetze.at(-1).id))`);
wahl('Erika Muster && Söhne einsetzen');
z = await seite('umbau'); await klickIn(z, 'vn'); await warte(900);
{ const d = await steht(['la', 'vn', 'or', 'nn']); pruefe('Formular baut sich nach dem Land um', gleich(d, { la: 'Deutschland', vn: 'Erika', or: 'Hamburg', nn: 'Muster & Söhne' }), JSON.stringify(d)); }
z = await seite('mix'); await bis(() => s.js(`!!${Q('.win__key')}`));
{ const id = await s.js(`${Q('webview')}.getWebContentsId()`); await s.js(`window.esApp.einsetzen(${id}, 'kontakt')`); await warte(600); const d = await steht(['vn', 'nn', 'kn', 'gb']); pruefe('Kasse mit Karte daneben: Kontakt ja, Karte nie', gleich(d, { vn: 'Erika', nn: 'Muster & Söhne', kn: '', gb: '' }), JSON.stringify(d));
  pruefe('alles gefüllt: der Knopf meldet, dass nichts mehr passt', (await s.js(`window.esApp.einsetzen(${id}, 'kontakt')`)) === false); }

/* 4 · zweiter Satz, abschalten und wieder anbieten */
await s.js(`window.esApp.angabenSichern({ titel: 'Bewerbung', vorname: 'E.', nachname: 'Muster', iban: 'DE00', email: 'job@example.org' })`);
wahl('Bewerbung: E. Muster einsetzen');
z = await seite('zwei'); await klickIn(z, 'v1'); await warte(600);
pruefe('zwei Sätze stehen mit Bezeichnung im Menü', menue().at(-1).startsWith('Privat: Erika Muster && Söhne einsetzen|Bewerbung: E. Muster einsetzen|Meine Angaben ändern …|-|Andere Kontakte'), menue().at(-1));
{ const d = await steht(['v1', 'n1', 'p1']); pruefe('der gewählte Satz wird eingesetzt', gleich(d, { v1: 'E.', n1: 'Muster', p1: '' }), JSON.stringify(d)); }
/* A497: danach die andere Anschrift derselben Seite mit einem anderen Satz */
wahl('Privat: Erika Muster && Söhne einsetzen');
pruefe('zweite Anschrift: der Klick zeigt das Menü wieder', (await klickIn(z, 'n2')) === 1); await warte(600);
{ const d = await steht(['v1', 'n1', 'p1', 'v2', 'n2', 'p2']); pruefe('zweite Anschrift gefüllt, die erste bleibt', gleich(d, { v1: 'E.', n1: 'Muster', p1: '', v2: 'Erika', n2: 'Muster & Söhne', p2: '20095' }), JSON.stringify(d)); }
{ const t = readFileSync(path.join(speicher, 'anmeldung.jsonl'), 'utf8'); pruefe('Spur nennt Menü und Einsetzen, nie Angaben', t.includes('Angaben-Menü am Feld gezeigt') && t.includes('Angaben eingesetzt') && !/Erika|Beispielweg|example\.org|Privat/.test(t)); }
pruefe('Unbekanntes nimmt der Speicher nicht an', !(await s.js(`window.esApp.angabenListe().then(JSON.stringify)`)).includes('DE00'));
wahl('Auf dieser Seite nicht mehr');
z = await seite('kurz'); await klickIn(z, 'na');
pruefe('abgeschaltet: kein Menü mehr', (await klickIn(z, 'na')) + (await klickIn(z, 'st')) === 0);
wahl('nichts');
{ const v = auf(); await s.js(`${Q('.win__key')}.click(); 1`); pruefe('der Knopf geht dort trotzdem', await bis(() => auf() === v + 1, 3000)); }
await s.js(`document.querySelector('button.tb-gear, .tb-gear button').click()`); await warte(400);
const punkt = (t) => s.js(`(() => { const b = [...document.querySelectorAll('[role=menuitem], .menu button')].find((x) => x.textContent.includes(${JSON.stringify(t)})); b?.click(); return !!b; })()`);
await punkt('Daten & Geräte'); await warte(400); await s.bild('angaben-5-menue.png');
pruefe('„Meine Angaben …“ steht unter „Daten & Geräte“', await punkt('Meine Angaben …')); await bis(fenster); await warte(300); await s.bild('angaben-6-zwei.png');
await s.js(`[...document.querySelectorAll('.mydet button')].find((x) => x.textContent === 'Wieder anbieten').click(); 1`); await warte(400);
pruefe('„Wieder anbieten“ holt das Menü zurück', !(await s.js(`document.querySelector('.mydet').innerText.includes('Hier erscheint kein Menü')`)));
const druecke = (t) => s.js(`[...document.querySelectorAll('.mydet button')].find((x) => x.textContent.trim() === ${JSON.stringify(t)}).click(); 1`);
const feldwert = (id) => s.js(`document.getElementById('md-${id}').value`);
await druecke('+ Lieferadresse');
pruefe('Lieferadresse: Fokus in der Straße, Person steht da, Anschrift leer', (await bis(() => s.js(`document.activeElement.id === 'md-strasse'`), 2000)) && gleich([await feldwert('titel'), await feldwert('vorname'), await feldwert('strasse')], ['Lieferadresse', 'Erika', '']));
await tippe('strasse', 'Lagerweg'); await tippe('ort', 'Bremen'); await s.bild('angaben-7-lieferadresse.png');
await s.js(`document.getElementById('md-ort').focus(); 1`); await taste('Enter', 13);
pruefe('gespeichert als eigener Satz', await bis(() => s.js(`document.querySelectorAll('.mydet .pwdlg__list li').length === 3`), 3000)); await s.bild('angaben-8-liste.png');
await s.js(`[...document.querySelectorAll('.mydet .pwdlg__list li')].find((x) => x.innerText.includes('Lieferadresse')).querySelector('button').click(); 1`); await warte(200);
await tippe('ort', 'Kiel'); await s.js(`document.getElementById('md-ort').focus(); 1`); await taste('Enter', 13);
pruefe('später geändert, kein vierter Satz', await bis(() => s.js(`document.querySelector('.mydet').innerText.includes('Kiel') && document.querySelectorAll('.mydet .pwdlg__list li').length === 3`), 3000));
await s.js(`window.esApp.angabenListe().then((l) => window.esApp.angabenLoeschen(l.saetze.at(-1).id))`);
await taste('Escape', 27); await warte(200); await s.js(`document.querySelector('button.tb-gear, .tb-gear button').click()`); await warte(400); await punkt('Daten & Geräte'); await warte(400); await punkt('Meine Angaben …'); await bis(fenster); await warte(300);
await s.js(`[...document.querySelectorAll('.mydet button')].find((x) => x.textContent === 'Löschen').click(); 1`); await warte(150);
await s.js(`[...document.querySelectorAll('.mydet button')].find((x) => x.textContent === 'Wirklich löschen?').click(); 1`); await warte(400);
pruefe('Löschen braucht ein zweites Ja', (await s.js(`document.querySelectorAll('.mydet .pwdlg__list li').length`)) === 1);
await taste('Escape', 27);
pruefe('keine Fehler', !s.fehler.length && !z.fehler.length, [...s.fehler, ...z.fehler].join(' | ').slice(0, 300));

/* 5 · nach dem Neustart ist alles da */
await app.beenden(); app = await starte(); s = app.seite;
pruefe('Neustart: Angaben sind noch da', (await s.js(`window.esApp.angabenListe().then((l) => l.saetze.map((x) => x.titel).join())`)) === 'Bewerbung');
await app.beenden();
for (const c of offen) c.destroy();
app1.close(); fremd.close();
console.log(schlecht ? `\n${schlecht} FEHLER` : '\nalles ok');
process.exit(schlecht ? 1 : 0);
