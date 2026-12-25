/**
 * A479: prüft fremde Seiten im Portal (Schritt 3) in der echten App an nachgestellten Servern; die fremde Seite verbietet
 * das Einbetten wie GitHub. Aufruf: in web/ `npx vite build`, hier `LANGUAGE=de xvfb-run -a node pruefen/portale.mjs <Ordner für Bilder>`.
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

await oeffne(F + '/a');
let g = await app.gast('/a');
pruefe('Seite, die das Einbetten verbietet, lädt im Portal', !!g && (await bis(() => g.js(`document.querySelector('h1').textContent === 'a'`))));
await warte(400);
const mass = JSON.parse(await s.js(`(() => { const w = ${Q('webview')}.getBoundingClientRect(), b = ${Q('.win__body')}.getBoundingClientRect(); return JSON.stringify([w.width, w.height, b.width, b.height, w.left, w.top]); })()`));
pruefe('sie füllt das Portal', Math.abs(mass[0] - mass[2]) < 2 && Math.abs(mass[1] - mass[3]) < 2 && Math.abs((await g.js('innerHeight')) - mass[1]) < 2, mass.map(Math.round).join());
await s.bild('portal-1.png');
pruefe('kein Zugriff auf E-Sources, keine Rechte', (await g.js(`Promise.all(['microphone','camera','geolocation','notifications'].map((name) => navigator.permissions.query({ name }).then((x) => x.state))).then((x) => x.join() + typeof window.esApp + typeof require)`)) === 'denied,denied,denied,deniedundefinedundefined');
pruefe('Tab trägt den Titel der Seite', (await tabs()).includes('Seite a'), await tabs());

await g.js(`document.getElementById('b').click()`);
pruefe('Adresse folgt dem Klick in der Seite', await bis(async () => (await adresse()) === F + '/b'), await adresse());
await knopf('Zurück');
pruefe('Zurück geht in der Seite zurück', await bis(async () => (await adresse()) === F + '/a'), await adresse());
await knopf('Vor');
pruefe('Vor geht wieder vor', await bis(async () => (await adresse()) === F + '/b'));
await oeffne(F + '/a');
pruefe('dieselbe Adresse noch einmal: führt zurück an den Anfang', await bis(async () => (await adresse()) === F + '/a'));

g = await app.gast('/a');
await g.js(`document.getElementById('post').click()`); await g.js(`document.getElementById('datei').click()`); await warte(500);
const aussen = existsSync(path.join(speicher, 'aussen.txt')) ? readFileSync(path.join(speicher, 'aussen.txt'), 'utf8').trim() : '';
pruefe('E-Mail-Link geht nach außen, Dateien des Macs bleiben zu', aussen === 'mailto:x@example.org' && (await g.js('location.href')) === F + '/a', aussen);
const vorher = (await tabs()).split('|').length;
await g.js(`document.getElementById('neu').click()`);
pruefe('Link mit neuem Fenster wird ein Tab im selben Portal', (await bis(async () => (await tabs()).split('|').length === vorher + 1)) && !!(await app.gast('/neu')), await tabs());
await warte(400); await s.bild('portal-2-tab.png');
pruefe('der Tab dahinter bleibt geladen', (await app.gaeste()).includes('/a'), (await app.gaeste()).join());
await g.js(`document.getElementById('feld').value = 'getippt'`);
await s.js(`[...document.querySelectorAll('main section[data-panel-id="' + window.__p + '"] [role=tab]')].find((x) => x.textContent.includes('Seite a')).click()`); await warte(400);
g = await app.gast('/a');
pruefe('zurückgewechselt, Eingabe noch da', (await g.js(`document.getElementById('feld').value`)) === 'getippt' && (await g.js('innerHeight')) > 200);

/* Maus: Klick in die Seite, Menü darüber, Zoom */
await g.js(`window.__k = 0; addEventListener('mousedown', () => window.__k++)`);
const m = JSON.parse(await s.js(`(() => { const w = ${Q('webview')}.getBoundingClientRect(); return JSON.stringify([w.left + 200, w.top + 200]); })()`));
await s.klick(...m); await warte(500);
pruefe('Fokus sitzt nach dem Klick in der Seite', await bis(() => s.js(`document.activeElement.tagName === 'WEBVIEW'`), 2000), await s.js('document.activeElement.tagName'));
pruefe('das Portal wird dadurch aktiv', await bis(() => s.js(`${Q('')?.replace(/ '\)$/, "')")}.classList.contains('win--active')`), 2000));
await s.js(`(() => { const sec = ${Q('.win__bar')}; const k = sec.querySelector('.ovf__knob'); k?.click(); return new Promise((r) => setTimeout(() => (document.querySelector('main section[data-panel-id="' + window.__p + '"] [aria-label="Portal-Optionen"], .ovf [aria-label="Portal-Optionen"]')?.click(), r(1)), 400)); })()`); await warte(500);
const menue = await s.js(`document.body.textContent`);
pruefe('Menü nennt „Im Browser öffnen“ statt neuer Tab und Browserfenster', menue.includes('Im Browser öffnen') && !menue.includes('In neuem Browserfenster öffnen'), String(menue.includes('Im Browser öffnen')));
await s.bild('portal-3-menue.png');
await s.js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); 1`); await warte(300);

/* Tab-Taste: aus der Seite wieder heraus */
await s.js(`${Q('.win__menu button, [aria-label="Portal-Optionen"]')}?.focus(); 1`);
const taste = async (z, n = 1) => { for (let k = 0; k < n; k++) for (const type of ['rawKeyDown', 'keyUp']) await z.ruf('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); };
let drin = false; let raus = false;
for (let k = 0; k < 40 && !raus; k++) { await taste(s); await warte(60); const t = await s.js(`document.activeElement.tagName`); if (t === 'WEBVIEW') drin = true; else if (drin) raus = true; }
pruefe('Tabulatortaste führt in die Seite und wieder heraus', drin && raus);

/* Zoom: die Seite wird größer angelegt und verkleinert gezeigt */
await s.js(`${Q('.win__zoombtn')}.click(); 1`); await warte(400);
const vor = await g.js('innerWidth');
await s.js(`(() => { const e = document.querySelector('.zoompanel [aria-label*="leiner"], .zoompanel button'); e?.click(); })()`); await warte(500);
const nach = await g.js('innerWidth');
pruefe('Zoom wirkt auf die Seite', nach !== vor, `${vor} → ${nach}`);
await s.bild('portal-3b-zoom.png');
await s.js(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); 1`);

/* Notizen davor und zurück: die Seite lädt nicht neu */
await g.js(`window.__da = 1`);
const modus = async (wort) => { for (let k = 0; k < 8; k++) { const t = await s.js(`(() => { const e = document.querySelector('[role=slider][aria-label="Arbeitsweise dieses Desks"]'); if (!e.getAttribute('aria-valuetext').includes('${wort}')) e.click(); return e.getAttribute('aria-valuetext'); })()`); await warte(900); if (t?.includes(wort)) return t; } return 'nicht gefunden'; };
const weg = await modus('Proje');
const zurueck = await modus('Sources');
pruefe('anderer Modus und zurück: Seite nicht neu geladen', weg !== 'nicht gefunden' && (await g.js('window.__da').catch(() => 0)) === 1, `${weg} → ${zurueck}`);
pruefe('sie ist danach wieder richtig groß', (await g.js('innerHeight')) > 300, String(await g.js('innerHeight')));
await s.bild('portal-3c-zurueck.png');

/* Stack: das hintere Portal bleibt geladen */
const erstes = await s.js('window.__p');
await s.js(`window.__p = [...document.querySelectorAll('main section[data-panel-id]')].find((x) => x.querySelector('[role=tablist][aria-label=Stack]')).dataset.panelId; 1`);
const zweites = await s.js('window.__p');
await oeffne(F + '/stapel'); let h = await app.gast('/stapel'); await h.js('window.__da = 1');
const blaettere = (n) => s.js(`[...document.querySelectorAll('main .tile:not(.is-back) [aria-label=Stack] button, main .tile:not(.is-back) [aria-label=Stack] [role=tab]')].find((x) => x.getAttribute('aria-label') === '${n}').click()`);
await blaettere('Nächstes'); await warte(1000);
const hinten = await h.js('window.__da + "," + innerHeight').catch(() => 'weg');
await blaettere('Vorheriges'); await warte(1000);
pruefe('Stack: nach vorn geblättert, nicht neu geladen, richtig groß', (await h.js('window.__da').catch(() => 0)) === 1 && (await h.js('innerHeight')) > 300, hinten);

/* Main Stage auf allen Desks: die Seite liegt in der festen Ablage */
await s.js(`window.__p = ${JSON.stringify('X')}; 1`.replace('"X"', JSON.stringify(erstes)));
await s.js(`${Q('.win__stagebtn')}.click(); 1`); await warte(500);
await s.js(`${Q('.win__stagebtn')}.click(); 1`); await warte(500);
await s.js(`[...document.querySelectorAll('.stagepop__all, [class*=stagepop] button')].find((x) => x.textContent.includes('Auf allen Desks')).click(); 1`); await warte(1200);
const ablage = await s.js(`(() => { const w = document.querySelector('.keptframe webview'); if (!w) return null; const a = w.getBoundingClientRect(), b = ${Q('.win__body')}.getBoundingClientRect(); return Math.abs(a.width - b.width) < 25 && Math.abs(a.left - b.left) < 2 && getComputedStyle(w).visibility === 'visible'; })()`);
pruefe('Main Stage auf allen Desks: Seite liegt genau über ihrem Platz', ablage === true, String(ablage));
await s.bild('portal-3d-stage.png');
await s.js(`${Q('.win__stagebtn')}.click(); 1`); await warte(400);

/* ohne Netz */
await oeffne(F + '/a'); await app.gast('/a'); await warte(300);
await new Promise((r) => { fremd.close(r); offen.forEach((x) => x.destroy()); });
await oeffne(F + '/c');
pruefe('Ohne Verbindung: Meldung am Ort mit „Erneut laden“', await bis(() => s.js(`document.querySelector('.win__fault')?.textContent.includes('Erneut laden')`)));
await s.bild('portal-4-fehler.png');
await hoere(fremd, p2);
await s.js(`document.querySelector('.win__fault button').click()`);
pruefe('„Erneut laden“ holt die Seite', (await bis(() => s.js(`!document.querySelector('.win__fault')`))) && !!(await app.gast('/c')));

/* Anmeldung bleibt, „Überall abmelden“ */
await oeffne(F + '/anmelden');
g = await app.gast('/a');
pruefe('angemeldet', await bis(async () => (await (await app.gast('/a')).js(`document.getElementById('s').textContent`)) === 'angemeldet'));
await s.js(`localStorage.setItem('pruefung', 'bleibt')`);
await warte(1200);
pruefe('keine Fehler in E-Sources', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 400));
pruefe('App beendet sich', await app.beenden());
app = await starte(); s = app.seite;
await s.js(`document.querySelector('.greeting__x')?.click(); 1`); await warte(700);
pruefe('nach dem Neustart noch angemeldet', await bis(async () => (await (await app.gast('/a')).js(`document.getElementById('s').textContent`)) === 'angemeldet'), (await app.gaeste()).join());
await s.js(`document.querySelector('button.tb-gear, .tb-gear button').click()`); await warte(500);
await s.js(`[...document.querySelectorAll('.menu button, [role=menuitem]')].find((x) => x.textContent.includes('Daten & Geräte')).click()`); await warte(400);
await s.bild('portal-5-daten.png');
await s.js(`[...document.querySelectorAll('.menu button, [role=menuitem]')].find((x) => x.textContent.includes('Überall abmelden')).click()`); await warte(500);
await s.bild('portal-6-frage.png');
await s.js(`[...document.querySelectorAll('dialog button, [role=alertdialog] button, [role=dialog] button')].find((x) => x.textContent.trim() === 'Überall abmelden').click()`);
pruefe('„Überall abmelden“ meldet ab', await bis(async () => (await (await app.gast('/a')).js(`document.getElementById('s').textContent`)) === 'abgemeldet'));
pruefe('Daten von E-Sources bleiben', (await s.js(`localStorage.getItem('pruefung')`)) === 'bleibt');
/* A508 (F-108): verknüpfte Portale – Links aus „Liste“ öffnen sich in „Inhalt“ */
await s.js(`(() => { const k = 'esource.workspace.v8', r = JSON.parse(localStorage.getItem(k)); r.panels = [{ id: 'la', name: 'Liste', linkTo: 'lb', tabs: [{ id: 'la0', url: ${JSON.stringify(F + '/a')} }], activeTab: 'la0' }, { id: 'lb', name: 'Inhalt', tabs: [{ id: 'lb0' }], activeTab: 'lb0' }]; r.layouts = {}; r.windows = []; r.stages = undefined; localStorage.setItem(k, JSON.stringify(r)); location.reload(); })()`).catch(() => {});
await warte(1500); await bis(() => s.js(`!!document.querySelector('.toolbar .tb-gear')`)); await s.js(`document.querySelector('.greeting__x')?.click(); 1`); await warte(800);
const stand = async () => { await warte(1000); return s.js(`JSON.parse(localStorage.getItem('esource.workspace.v8')).panels.map((p) => p.tabs.map((t) => (t.url ?? '-').replace(${JSON.stringify(F)}, '')).join()).join(' | ')`); };
g = await app.gast('/a'); await bis(() => g.js(`!!document.getElementById('neu')`));
await g.js(`document.getElementById('neu').click()`);
let wo = await stand(); pruefe('verknüpft: Link mit neuem Fenster öffnet sich im anderen Portal', wo === '/a | /neu', wo);
const ort = JSON.parse(await g.js(`(() => { const r = document.getElementById('b').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
for (const type of ['mousePressed', 'mouseReleased']) await g.ruf('Input.dispatchMouseEvent', { type, x: ort[0], y: ort[1], button: 'left', clickCount: 1, modifiers: process.platform === 'darwin' ? 4 : 2 });
wo = await stand(); pruefe('verknüpft: Strg- bzw. ⌘-Klick auf einen gewöhnlichen Link ebenso', wo === '/a | /neu,/b' && (await g.js('location.pathname')) === '/a', wo);
await s.bild('portal-7-links.png');
await g.js(`document.getElementById('b').click()`); wo = await stand();
pruefe('verknüpft: gewöhnlicher Klick bleibt in der Seite', wo === '/a | /neu,/b' && (await bis(() => g.js(`location.pathname === '/b'`))), wo);
/* A510 (F-16): Bild der Seite – der Download wird abgefangen, sonst wartet das Speichern-Fenster */
await s.js(`window.__p = 'la'; HTMLAnchorElement.prototype.click = function () { window.__bild = { name: this.download, zahl: (window.__bild?.zahl ?? 0) + 1 }; fetch(this.href).then((r) => r.blob()).then((b) => createImageBitmap(b).then((i) => { const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0); window.__bild = { ...window.__bild, typ: b.type, w: i.width, h: i.height, farbe: [...x.getImageData(i.width - 40, i.height - 40, 1, 1).data].join(), url: c.toDataURL() }; })); }; 1`);
const optionen = () => s.js(`(() => { const sec = ${Q('.win__bar')}; if (!sec.querySelector('.win__options button')?.offsetParent) sec.querySelector('.ovf__knob')?.click(); return new Promise((r) => setTimeout(() => { (sec.querySelector('.win__options button') ?? document.querySelector('.ovf .win__options button')).click(); setTimeout(() => r(1), 400); }, 400)); })()`);
const bildPunkt = `[...document.querySelectorAll('[role=menuitem]')].find((x) => x.textContent.includes('Bild der Seite speichern'))`;
await optionen(); await s.js(`${bildPunkt}.scrollIntoView({ block: 'center' }); 1`); await warte(200); await s.bild('portal-8-bild-menue.png');
await s.js(`${bildPunkt}.focus(); 1`);
for (const type of ['keyDown', 'keyUp']) await s.ruf('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
await bis(() => s.js(`!!window.__bild?.typ`));
const shot = JSON.parse(await s.js(`JSON.stringify(window.__bild ?? {})`));
const soll = JSON.parse(await s.js(`(() => { const r = ${Q('webview')}.getBoundingClientRect(); return JSON.stringify([r.width * devicePixelRatio, r.height * devicePixelRatio]); })()`));
if (shot.url) writeFileSync(path.join(bilder, 'portal-9-bild.png'), Buffer.from(shot.url.split(',')[1], 'base64'));
pruefe('Bild der Seite: PNG in der Größe des Portals, nur die Seite', shot.typ === 'image/png' && Math.abs(shot.w - soll[0]) < 3 && Math.abs(shot.h - soll[1]) < 3 && shot.farbe === '221,255,238,255', JSON.stringify({ ...shot, url: undefined, soll }));
pruefe('Bild der Seite: Name mit Seite und Zeitpunkt, genau ein Mal', /^127\.0\.0\.1 \d{4}-\d\d-\d\d \d\d-\d\d-\d\d\.png$/.test(shot.name) && shot.zahl === 1, shot.name);
pruefe('keine Fehler', s.fehler.length === 0, s.fehler.join(' | ').slice(0, 400));
await app.beenden();
console.log(schlecht ? `${schlecht} Fehler` : 'Alles in Ordnung');
process.exit(schlecht ? 1 : 0);
