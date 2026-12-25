/**
 * A477 (F-80, Schritt 2): Desktop-App, Grundgerüst.
 * Die App lädt die Online-Fassung von E-Sources. Für den Start ohne Internet hält der Dienst sw.js die letzte
 * vollständige Fassung vor (web/vite.config.ts, web/src/workspace/desktop.ts). Die Adresse bleibt dieselbe wie im
 * Browser, der Speicher liegt aber in der App.
 * A479 (Schritt 3): Fremde Seiten liegen im Portal je als eigener kleiner Browser (`<webview>`, web/src/workspace/webPage.ts)
 * in einem getrennten Speicher. Sie bekommen keine Rechte außer Vollbild und „Kopieren“.
 * A489 (F-288): Der einzige Baustein in ihnen ist anmeldung.js. Er erkennt Felder für Anmeldung, Kontakt und
 * Kreditkarte, damit sich Apples Fenster dazu von selbst öffnen.
 * A491 (Option A): eigener Passwortspeicher (passwoerter.js). Speichern, Freigeben und Einsetzen macht allein diese Hülle; die
 * Oberfläche kommt aus dem Netz und erfährt nur Seite und Benutzername.
 * A481 (Schritt 5): Jeder Desk hat ein eigenes Fenster und kommt auf seinen Bildschirm zurück (lagen.js).
 */
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, safeStorage, screen, session, shell, systemPreferences, webContents } = require('electron');
const { execFile, execFileSync } = require('node:child_process');
const os = require('node:os');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const lagen = require('./lagen.js');
const { verbietetEinbetten } = require('./sperre.js');
const { speicher, herkunft, seiteVon } = require('./passwoerter.js');
const { angaben, heisst } = require('./angaben.js');
const pwDatei = require('./passwortdatei.js');

app.setName('E-Sources');
// Nur für die Prüfung im Arbeitsbereich: nachgestellter Server und eigener Speicher. In der gebauten App ohne Wirkung.
const TEST = !app.isPackaged && process.env.ES_APP_TEST ? JSON.parse(process.env.ES_APP_TEST) : null;
// Der Ort des Speichers ist fest: Daten und Anmeldungen bleiben beim Neubau der App erhalten.
app.setPath('userData', TEST ? TEST.speicher : path.join(app.getPath('appData'), 'E-Sources'));

/**
 * A509: Touch ID, Schlüsselbund und Apples „Automatisch ausfüllen“ gibt es nur am Mac. Unter Windows bietet die App weder das Speichern von
 * Passwörtern noch Karten an, „Meine Angaben“ gehen auch dort. Die Prüfungen stellen den Mac nach, außer sie verlangen Windows.
 */
const MAC = TEST ? !TEST.windows : process.platform === 'darwin';
if (process.platform === 'win32') app.setAppUserModelId('io.github.schulzenrico.e-sources'); // Mitteilungen und Taskleiste

const START = TEST ? TEST.start : 'https://schulzenrico.github.io/e-sources/';
const URSPRUNG = new URL(START).origin;
const OFFLINE = pathToFileURL(path.join(__dirname, 'offline.html')).href;
/** Speicher der fremden Seiten, getrennt von E-Sources. Wie PAGES_STORE in web/src/workspace/webPage.ts. */
const SEITEN = 'persist:portale';
/** Einziger Baustein in fremden Seiten (A489) */
const ANMELDUNG = path.join(__dirname, 'anmeldung.js');
const FASSUNG = require('./package.json').version;
/** A522 (F-278, G10): Name des Rechners aus macOS bzw. Windows, Vorschlag für den Gerätenamen im Kopf von E-Sources */
const GERAET = (() => {
  if (TEST) return 'Testrechner';
  try {
    const n = MAC ? execFileSync('/usr/sbin/scutil', ['--get', 'ComputerName'], { encoding: 'utf8', timeout: 2000 }).trim() : '';
    if (n) return n;
  } catch { /* dann der Name im Netz */ }
  return os.hostname().replace(/\.(local|fritz\.box|lan)$/i, '');
})();

const lies = (url) => { try { return new URL(url); } catch { return null; } };
/** Eigene Seite: E-Sources samt ES-zen und Präsentation, nicht das Portfolio unter derselben Adresse. */
const eigen = (url) => { const u = lies(url); return !!u && u.origin === URSPRUNG && u.href.startsWith(START); };
/** Was ein Portal laden darf: Webseiten, keine Dateien des Macs */
const webseite = (url) => { const p = lies(url)?.protocol; return p === 'https:' || p === 'http:'; };
/** Seiten, die E-Sources selbst erzeugt (Bericht, Druckansicht) */
const selbst = (url) => url === '' || url === 'about:blank' || url.startsWith(`blob:${URSPRUNG}/`);
function nachAussen(url) {
  const p = lies(url)?.protocol;
  if (p !== 'https:' && p !== 'http:' && p !== 'mailto:' && p !== 'tel:') return;
  if (TEST) fs.appendFileSync(path.join(TEST.speicher, 'aussen.txt'), url + '\n');
  else void shell.openExternal(url);
}

/* ---------- Fenster ---------- */
const LAGE = path.join(app.getPath('userData'), 'fenster.json');
let stand = null; // erst nach dem Start bekannt, vorher gibt es keine Bildschirme
/** Welchen Desk zeigt diese Adresse? '' = Main Desk, null = kein Desk (ES-zen, Bericht, Testbelegung). */
function deskVon(url) {
  const u = lies(url);
  if (u && url.startsWith(OFFLINE)) return deskVon(u.searchParams.get('ziel') ?? '');
  if (!u || !eigen(url) || u.pathname !== new URL(START).pathname || u.searchParams.has('test')) return null;
  const win = u.searchParams.get('win') ?? '';
  return /^[\w-]{0,40}$/.test(win) ? win : null;
}
const deskAdresse = (desk) => { const u = new URL(START); if (desk) u.searchParams.set('win', desk); return u.href; };
/** Offene Desk-Fenster mit dem Desk beim Öffnen; er gilt, solange die Seite noch lädt. */
const deskFenster = new Map();
const deskIn = (f) => deskVon(f.webContents.getURL()) ?? deskFenster.get(f);
const offene = () => [...deskFenster.keys()].filter((f) => !f.isDestroyed());
const zeigt = (desk) => offene().find((f) => deskIn(f) === desk);

let endet = false; // Beim Beenden schließen sich alle Fenster, sie gelten trotzdem als offen.
function schreibe() {
  if (!endet) stand = { ...stand, offen: offene().map(deskIn).filter(Boolean) };
  try { fs.writeFileSync(LAGE, JSON.stringify(stand)); } catch { /* Die Lage ist nur Komfort. */ }
}
let umbau = null; // Bildschirme wechseln gerade: Was macOS dabei verschiebt, ist nicht Enricos Wahl.
function merkeLage(f) {
  if (umbau || f.isDestroyed() || f.isMinimized() || !deskFenster.has(f)) return;
  stand = lagen.merke(stand, deskIn(f), screen.getAllDisplays(), f.getNormalBounds(), { voll: f.isMaximized(), vollbild: f.isFullScreen() });
  schreibe();
}
const passtZu = (f, l) => { const b = f.getNormalBounds(); return ['x', 'y', 'width', 'height'].every((k) => Math.abs(b[k] - l[k]) < 3) && f.isMaximized() === l.voll; };
/** Monitor dazu oder weg (auch nach dem Ruhezustand): Jeder Desk kommt dorthin zurück, wo er in dieser Anordnung lag. */
function bildschirmeNeu() {
  clearTimeout(umbau);
  umbau = setTimeout(() => {
    const alle = screen.getAllDisplays();
    for (const f of offene()) {
      const l = !f.isMinimized() && !f.isFullScreen() && lagen.suche(stand, deskIn(f), alle);
      if (!l || passtZu(f, l)) continue;
      if (f.isMaximized()) f.unmaximize();
      f.setBounds({ x: l.x, y: l.y, width: l.width, height: l.height });
      if (l.voll) f.maximize();
    }
    // Das Verschieben selbst meldet sich noch einmal, erst danach zählt wieder jede Bewegung.
    umbau = setTimeout(() => { umbau = null; offene().forEach(merkeLage); }, 1000);
  }, 1500);
}

const EINSTELLUNG = () => ({
  minWidth: 480, minHeight: 360, backgroundColor: '#0c0c0f', ...(MAC ? {} : { autoHideMenuBar: true }), // Windows: Menü mit Alt
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    additionalArguments: [`--es-start=${START}`, `--es-fassung=${FASSUNG}`, `--es-mac=${MAC ? 1 : 0}`, `--es-geraet=${encodeURIComponent(GERAET)}`],
    contextIsolation: true, sandbox: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, webviewTag: true,
  },
});

/** Desk zeigen: ein offenes Fenster kommt nach vorn, sonst öffnet er sich auf seinem Bildschirm. */
function zeigeDesk(desk, von) {
  const da = zeigt(desk);
  if (da) {
    if (da.isMinimized()) da.restore();
    da.show();
    da.focus();
    return da;
  }
  const alle = screen.getAllDisplays();
  const l = lagen.suche(stand, desk, alle) ?? (desk
    ? lagen.platz(alle, offene().map((x) => x.getBounds()), von?.getBounds())
    : { width: 1500, height: 920, voll: true, vollbild: false });
  const f = new BrowserWindow({ title: 'E-Sources', ...EINSTELLUNG(), width: l.width, height: l.height, ...(Number.isFinite(l.x) && { x: l.x, y: l.y }) });
  deskFenster.set(f, desk);
  // A482: Beim Anlegen begrenzt macOS die Größe auf den Hauptbildschirm. Erst jetzt liegt das Fenster auf seinem eigenen.
  if (Number.isFinite(l.x)) f.setBounds({ x: l.x, y: l.y, width: l.width, height: l.height });
  if (l.voll) f.maximize();
  if (l.vollbild) f.setFullScreen(true);
  let warten;
  const bald = () => { clearTimeout(warten); warten = setTimeout(() => merkeLage(f), 800); };
  for (const e of ['move', 'resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen']) f.on(e, bald);
  f.webContents.on('did-finish-load', bald); // Das Fenster kann den Desk wechseln.
  f.on('close', () => merkeLage(f));
  f.on('closed', () => { clearTimeout(warten); deskFenster.delete(f); if (!endet) schreibe(); });
  void f.loadURL(deskAdresse(desk)).catch(() => {}); // Fehler behandelt „did-fail-load“
  return f;
}
/** Start: der Main Desk und alle Desks, die beim Beenden offen waren. Der Main Desk bleibt vorn. */
function oeffne() {
  const offen = stand.offen;
  const haupt = zeigeDesk('');
  for (const desk of offen) zeigeDesk(desk, haupt);
  if (offen.length) haupt.focus();
}

/* ---------- Regeln für alle Seiten ---------- */
app.on('web-contents-created', (_e, wc) => {
  if (wc.getType() === 'webview') return fremdeSeite(wc);

  wc.on('will-attach-webview', (ev, prefs, p) => {
    delete prefs.preload; // was die Seite mitgibt, zählt nie
    // A490: Der Baustein läuft auch in eingebetteten Fenstern (Anmeldung, Zahlungsdienst). Node bekommt dort niemand (sandbox).
    Object.assign(prefs, { preload: ANMELDUNG, nodeIntegration: false, nodeIntegrationInSubFrames: true, contextIsolation: true, sandbox: true, webSecurity: true, webviewTag: false });
    if (!eigen(wc.getURL()) || p.partition !== SEITEN || !webseite(p.src)) ev.preventDefault();
  });

  // Das Fenster bleibt bei E-Sources; andere Adressen gehen in den Browser.
  wc.on('will-navigate', (ev) => {
    if (eigen(ev.url) || selbst(ev.url)) return;
    ev.preventDefault();
    if (ev.initiator && ev.initiator === wc.mainFrame) nachAussen(ev.url); // nicht, wenn eine eingebettete Seite das will
  });

  // Eigene Fenster (Desk auf dem zweiten Monitor, Bericht) öffnen sich als App-Fenster, alles andere im Browser.
  wc.setWindowOpenHandler(({ url }) => {
    if (eigen(url) || selbst(url)) return { action: 'allow', overrideBrowserWindowOptions: EINSTELLUNG() };
    nachAussen(url);
    return { action: 'deny' };
  });

  wc.on('did-fail-load', (_ev, code, _text, url, hauptseite) => {
    if (!hauptseite || code === -3 || !eigen(url)) return; // -3: von einer neuen Seite abgelöst
    void wc.loadURL(`${OFFLINE}?ziel=${encodeURIComponent(url)}`).catch(() => {});
  });

  rechtsklick(wc, () => BrowserWindow.fromWebContents(wc));
});

/** Fremde Seite im Portal (F-80, Entscheidungen 2 und 11) */
function fremdeSeite(wc) {
  wc.on('will-navigate', (ev) => {
    if (webseite(ev.url)) return;
    ev.preventDefault();
    if (/^(mailto|tel):/i.test(ev.url)) nachAussen(ev.url);
  });
  // Links mit neuem Fenster kommen bei E-Sources an und werden dort ein Tab im selben Portal.
  wc.setWindowOpenHandler(({ url }) => {
    neuerTab(wc, url);
    return { action: 'deny' };
  });
  // Ohne Rückfrage bliebe eine Seite mit ungespeicherten Eingaben beim Neuladen stumm stehen.
  wc.on('will-prevent-unload', (ev) => {
    const fenster = BrowserWindow.fromWebContents(wc.hostWebContents ?? wc);
    const frage = { type: 'question', message: 'Seite verlassen?', detail: 'Eingaben auf dieser Seite sind vielleicht noch nicht gespeichert.', buttons: ['Verlassen', 'Bleiben'], defaultId: 1, cancelId: 1 };
    if (TEST || dialog.showMessageBoxSync(fenster, frage) === 0) ev.preventDefault();
  });
  rechtsklick(wc, () => wc.hostWebContents && BrowserWindow.fromWebContents(wc.hostWebContents));
}
function neuerTab(wc, url) {
  if (webseite(url)) wc.hostWebContents?.send('neuer-tab', { von: wc.id, url });
  else if (/^(mailto|tel):/i.test(url)) nachAussen(url);
}

/** Ohne Rechtsklick-Menü gäbe es in Textfeldern kein Einfügen und keine Vorschläge der Rechtschreibprüfung. */
function rechtsklick(wc, fensterVon) {
  wc.on('context-menu', (_ev, m) => {
    const punkte = [];
    if (wc.getType() === 'webview' && webseite(m.linkURL)) {
      punkte.push({ label: 'Link in neuem Tab öffnen', click: () => neuerTab(wc, m.linkURL) }, { label: 'Link im Browser öffnen', click: () => nachAussen(m.linkURL) },
        { label: 'Adresse des Links kopieren', click: () => clipboard.writeText(m.linkURL) }, { type: 'separator' });
    }
    if (m.misspelledWord) {
      for (const w of m.dictionarySuggestions.slice(0, 5)) punkte.push({ label: w, click: () => wc.replaceMisspelling(w) });
      punkte.push({ label: 'Zum Wörterbuch hinzufügen', click: () => wc.session.addWordToSpellCheckerDictionary(m.misspelledWord) }, { type: 'separator' });
    }
    if (m.isEditable) {
      punkte.push({ role: 'cut', label: 'Ausschneiden', enabled: m.editFlags.canCut }, { role: 'copy', label: 'Kopieren', enabled: m.editFlags.canCopy },
        { role: 'paste', label: 'Einfügen', enabled: m.editFlags.canPaste }, { role: 'selectAll', label: 'Alles auswählen' });
    } else if (m.selectionText.trim()) {
      punkte.push({ role: 'copy', label: 'Kopieren' });
    }
    while (punkte.at(-1)?.type === 'separator') punkte.pop();
    const fenster = fensterVon();
    // A499: Nur mit `frame` lässt Electron Apples „Automatisch ausfüllen“ im Menü zu, sonst fehlt es oder bleibt grau
    if (punkte.length && fenster) Menu.buildFromTemplate(punkte).popup({ window: fenster, ...(m.isEditable && m.frame ? { frame: m.frame } : {}) });
  });
}

/** Electron erlaubt sonst jeder Seite alles. Eigene Seiten bekommen, was E-Sources und ES-zen benutzen, fremde nur Vollbild. */
function rechte() {
  const eigene = new Set(['notifications', 'clipboard-read', 'clipboard-sanitized-write', 'media', 'fullscreen', 'fileSystem', 'window-management', 'persistent-storage']);
  const fremde = new Set(['fullscreen', 'clipboard-sanitized-write']);
  const darf = (recht, url) => (lies(url)?.origin === URSPRUNG ? eigene : fremde).has(recht);
  const s = session.defaultSession;
  s.setPermissionRequestHandler((_wc, recht, antwort, d) => antwort(darf(recht, d.requestingUrl)));
  s.setPermissionCheckHandler((_wc, recht, ursprung) => darf(recht, ursprung));
  // Im Speicher der Portale bekommt niemand mehr als eine fremde Seite, auch nicht eine unter der Adresse von E-Sources.
  const g = session.fromPartition(SEITEN);
  g.setPermissionRequestHandler((_wc, recht, antwort) => antwort(fremde.has(recht)));
  g.setPermissionCheckHandler((_wc, recht) => fremde.has(recht));
  // A481 (F-43): Nur zusehen, nichts ändern. Online kommt eine gesperrte Seite dadurch von selbst in den Launcher.
  g.webRequest.onHeadersReceived((d, weiter) => {
    weiter({});
    if (d.resourceType !== 'mainFrame' || d.statusCode < 200 || d.statusCode > 299) return;
    const wc = d.webContentsId ? webContents.fromId(d.webContentsId) : null;
    wc?.hostWebContents?.send('einbetten', { von: wc.id, verboten: verbietetEinbetten(d.responseHeaders, START) });
  });
}

/** Kommt der Aufruf wirklich von E-Sources selbst, nicht aus einer eingebetteten Seite? */
const vonUns = (e) => !!e.senderFrame && e.senderFrame.parent === null && eigen(e.senderFrame.url);
// Entscheidung 10: „Überall abmelden“ leert nur den Speicher der fremden Seiten.
ipcMain.handle('abmelden', async (e) => {
  if (!vonUns(e)) return false;
  const g = session.fromPartition(SEITEN);
  await Promise.all([g.clearStorageData(), g.clearCache(), g.clearAuthCache()]);
  await g.cookies.flushStore();
  return true;
});

/* ---------- „Passwörter“, „Kontakt“ und „Kreditkarte“ von Apple (A489, F-288 Option D, F-289) ----------
 * Die Befehle gehören zu „Bearbeiten › Automatisch ausfüllen“, das macOS selbst einfügt. Apple beschreibt sie nicht öffentlich:
 * Tut einer nach einem Update von macOS nichts mehr, bleibt der Weg über das Menü. Die Namen für „Kontakt“ und „Kreditkarte“ liest
 * die Startdatei beim Bauen vom Mac ab (befehle.json), die Werte hier gelten nur ohne diese Datei. */
const BEFEHL = { passwort: '_handleInsertFromPasswordsCommand:', kontakt: '_handleInsertFromContactsCommand:', karte: '_handleInsertFromCreditCardsCommand:' };
try {
  const vomMac = JSON.parse(fs.readFileSync(path.join(__dirname, 'befehle.json'), 'utf8'));
  for (const art of ['kontakt', 'karte']) if (/^_handleInsertFrom\w+:$/.test(vomMac[art])) BEFEHL[art] = vomMac[art];
} catch { /* nicht mit der Startdatei gebaut */ }
/** Systemeinstellungen › Wallet & Apple Pay, dort liegen „Karten automatisch ausfüllen“ */
const KARTEN = 'x-apple.systempreferences:com.apple.WalletSettingsExtension';
const NOCHMAL = 700; // so lange darf das Fenster brauchen, danach folgt ein zweiter Versuch
const fensterDer = (wc) => BrowserWindow.fromWebContents(wc.hostWebContents ?? wc);
function sende(art) {
  if (TEST) fs.appendFileSync(path.join(TEST.speicher, `${art}.txt`), 'auf\n');
  else if (process.platform === 'darwin') Menu.sendActionToFirstResponder(BEFEHL[art]);
}
/** Geht das Fenster auf, verliert unseres den Fokus. Bleibt er, einmal nachfassen – aber nie, wenn schon getippt wurde. */
function zeigeFenster(wc, art) {
  if (!MAC) return;
  const f = fensterDer(wc);
  if (!f || (!f.isFocused() && !TEST)) return;
  let fertig = false;
  const ende = () => { fertig = true; };
  // A497: Ob das Fenster am Mac aufging, zeigt sonst nur ein Blick auf den Bildschirm
  const auf = () => spur(`Apples Fenster ging auf (${art})`, adresse(wc.mainFrame));
  f.once('blur', auf);
  setTimeout(() => { if (!f.isDestroyed()) f.removeListener('blur', auf); }, 2 * NOCHMAL);
  spur(`Apples Fenster angefordert (${art})`, adresse(wc.mainFrame));
  f.once('blur', ende);
  wc.once('before-input-event', ende);
  wc.once('did-start-navigation', ende);
  sende(art);
  setTimeout(() => {
    if (!f.isDestroyed()) f.removeListener('blur', ende);
    if (!wc.isDestroyed()) { wc.removeListener('before-input-event', ende); wc.removeListener('did-start-navigation', ende); }
    if (!fertig && !TEST && !f.isDestroyed() && !wc.isDestroyed() && f.isFocused()) sende(art);
  }, NOCHMAL);
}
/** Was die Hauptseite und ihre eingebetteten Fenster gerade zeigen */
const gesehen = new WeakMap();
const lebt = (f) => { try { return !f.isDestroyed() && !f.detached; } catch { return false; } };
const frames = (wc) => { const m = gesehen.get(wc) ?? new Map(); const da = wc.isDestroyed() ? [] : wc.mainFrame.framesInSubtree; for (const [k, x] of m) if (!lebt(x.frame) || !da.includes(x.frame)) m.delete(k); return m; };
/** Knopf und Kurzbefehl: Cursor ins passende Feld, dann das Fenster. false = auf der Seite ist keins. */
function setzeEin(wc, art) {
  if (!MAC && art !== 'kontakt') return false;
  if (art === 'passwort') return passwortEin(wc);
  if (art === 'kontakt') return new Promise((ok) => { void feldEin(wc, art, (frame) => void bieteKontakt(wc, frame, true).then(ok, () => ok(false))).then((da) => da || ok(false)); });
  if (art === 'karte') return feldEin(wc, art, (frame) => bieteKarte(wc, frame));
  return feldEin(wc, art, () => zeigeFenster(wc, art));
}
/** Eigener Eintrag zu einem Fenster der Seite, sonst Apples „Passwörter“ */
async function passwortEin(wc) {
  const alle = [wc.focusedFrame, ...[...frames(wc).values()].filter((x) => x.art === 'passwort').map((x) => x.frame)].filter((f) => f && lebt(f));
  for (const f of kannFreigeben() ? alle : []) if ((await tresor.fuer(adresse(f)).catch(() => [])).length && [...frames(wc).values()].some((x) => x.frame === f && x.art === 'passwort')) { await bieteAn(wc, f, true); return true; }
  return feldEin(wc, 'passwort', () => zeigeFenster(wc, 'passwort'));
}
function feldEin(wc, art, dann) {
  wc.focus();
  // Steht der Cursor schon in einem Feld, gilt dieses, auch in einem eingebetteten Fenster. Sonst das Fenster, das ein Feld gemeldet hat.
  const passt = [...frames(wc).values()].find((x) => x.art === art)?.frame;
  const ziel = passt ?? wc.mainFrame;
  return new Promise((ok) => {
    const zu = setTimeout(() => fertig(false), 800);
    const fertig = (da, frame) => { clearTimeout(zu); if (!wc.isDestroyed()) wc.ipc.removeAllListeners('anmeldefeld-bereit'); if (da) dann(frame); ok(da); };
    wc.ipc.removeAllListeners('anmeldefeld-bereit');
    wc.ipc.once('anmeldefeld-bereit', (e, da) => fertig(da === true, e.senderFrame));
    const fokus = wc.focusedFrame;
    (fokus && fokus !== wc.mainFrame && lebt(fokus) ? fokus : ziel).send('anmeldefeld-fokus', art);
  });
}
const istArt = (art) => typeof art === 'string' && Object.hasOwn(BEFEHL, art);
const ausSeite = (e) => !e.sender.isDestroyed() && e.sender.getType() === 'webview' && !!e.senderFrame;
ipcMain.on('anmeldefeld', (e, art) => {
  if (!ausSeite(e) || !istArt(art) || (!MAC && art !== 'kontakt')) return;
  if (art === 'passwort') void bieteAn(e.sender, e.senderFrame, false);
  else if (art === 'kontakt') void bieteKontakt(e.sender, e.senderFrame, false).catch(() => {});
  else bieteKarte(e.sender, e.senderFrame);
});

/**
 * A499 (F-289): Auf den Kartenbefehl allein reagiert macOS nicht, auf „Kontakt“ und „Passwörter“ schon (am Mac geprüft 24.12.). Darum ein Menü
 * am Feld wie bei „Meine Angaben“. Mit `frame` hängt macOS „Automatisch ausfüllen › Kreditkarte …“ selbst an. E-Sources sieht die Karte nie.
 */
function bieteKarte(wc, frame) {
  if (wc.isDestroyed() || !frame || !lebt(frame)) return;
  const o = adresse(frame);
  const f = fensterDer(wc);
  if (!f) return;
  spur('Karten-Menü gezeigt', o);
  const fremd = frame !== wc.mainFrame && adresse(wc.mainFrame) !== o;
  let ansehen = false; // A500: Auch die Systemeinstellungen nehmen den Fokus, das ist kein Fenster von Apple am Feld
  const punkte = [
    ...(fremd && o ? [{ label: `Formular von ${seiteVon(o)}`, enabled: false }] : []),
    { label: 'Karte einsetzen: „Automatisch ausfüllen › Kreditkarte …“', enabled: false },
    { label: 'Gespeicherte Karten ansehen …', click: () => { ansehen = true; spur('Gespeicherte Karten ansehen gewählt', o); void shell.openExternal(KARTEN).catch(() => {}); } },
  ];
  if (TEST) return void fs.appendFileSync(path.join(TEST.speicher, 'karte.txt'), 'auf\n');
  // Ob danach Apples Fenster aufging, sagt nur der Fokus. Drei Sekunden genügen, später wäre es ein gewöhnlicher Wechsel der App.
  const auf = () => spur(ansehen ? 'Nach dem Karten-Menü: Systemeinstellungen offen' : 'Nach dem Karten-Menü: Fokus weg ohne „Gespeicherte Karten ansehen“, vermutlich Apples Fenster', o);
  Menu.buildFromTemplate(punkte).popup({ window: f, frame, callback: () => {
    if (f.isDestroyed()) return;
    f.once('blur', auf);
    setTimeout(() => { if (!f.isDestroyed()) f.removeListener('blur', auf); }, 3000);
  } });
}

/* ---------- Eigener Passwortspeicher (A491, F-288 Option A) ---------- */
const testSchluessel = TEST && require('node:crypto').createHash('sha256').update('nur für die Prüfung').digest();
const krypto = TEST ? {
  zu: async (t) => { const c = require('node:crypto').createCipheriv('aes-256-ctr', testSchluessel, Buffer.alloc(16)); return Buffer.concat([c.update(t, 'utf8'), c.final()]); },
  auf: async (b) => { const c = require('node:crypto').createDecipheriv('aes-256-ctr', testSchluessel, Buffer.alloc(16)); return Buffer.concat([c.update(b), c.final()]).toString('utf8'); },
  ordner: (o) => fsp.mkdir(o, { recursive: true }),
} : {
  zu: async (t) => { if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('Schlüsselbund nicht verfügbar'); return safeStorage.encryptStringAsync(t); },
  auf: async (b) => (await safeStorage.decryptStringAsync(b)).result,
  /** Eigener Ordner, von Time Machine ausgenommen („nie in die Sicherungen“). Das Zeichen haftet am Ordner. */
  ordner: async (o) => {
    if (fs.existsSync(o)) return;
    await fsp.mkdir(o, { recursive: true, mode: 0o700 });
    if (!MAC) return; // Time Machine gibt es nur am Mac
    const ruf = (was, werte) => new Promise((ok, nein) => { execFile(was, werte, (e) => (e ? nein(e) : ok())); });
    // Verweigert macOS `tmutil` (Festplattenvollzugriff), setzt `xattr` dasselbe Zeichen selbst (A492)
    await ruf('/usr/bin/tmutil', ['addexclusion', o]).catch(() => ruf('/usr/bin/xattr', ['-wx', 'com.apple.metadata:com_apple_backup_excludeItem', '62706c69737430305f1011636f6d2e6170706c652e6261636b75706408000000000000010100000000000000010000000000000000000000000000001c', o])).catch(async (e) => { await fsp.rmdir(o).catch(() => {}); throw e; });
  },
};
const tresor = speicher(path.join(app.getPath('userData'), 'Passwoerter'), krypto);
const adresse = (frame) => { try { return herkunft(frame.origin, !!TEST); } catch { return null; } };

/** Freigabe mit Touch ID. Für dieselbe Seite gilt sie 2 Minuten: Eine Anmeldung in zwei Schritten fragt nur einmal. */
const frei = new Map();
const kannFreigeben = () => MAC && (TEST ? !TEST.ohneTouchId : systemPreferences.canPromptTouchID());
async function freigabe(id, wofuer) {
  if (Date.now() - (frei.get(id) ?? 0) < 120_000) return true;
  if (TEST) fs.appendFileSync(path.join(TEST.speicher, 'touchid.txt'), wofuer + '\n');
  else await systemPreferences.promptTouchID(wofuer);
  frei.set(id, Date.now());
  return true;
}
/** Setzt den Eintrag ein – nur in Fenster, deren Adresse jetzt noch passt. */
async function setzeEintrag(wc, frame, id) {
  try {
    const e = await tresor.geheim(id);
    if (!e) return false;
    await freigabe(id, `sich bei ${seiteVon(e.seite)} anmelden`);
    if (wc.isDestroyed() || !lebt(frame)) return false;
    const o = adresse(frame);
    if (o !== e.seite && !e.auch.includes(o)) return false; // Während der Freigabe hat die Seite gewechselt
    wc.focus();
    frame.send('setze-ein', { name: e.name, pw: o === e.seite ? e.pw : '' });
    return true;
  } catch { return false; } // abgebrochen
}
/**
 * Klick ins Feld (`knopf` falsch): kleines Menü mit den Einträgen zur Seite. Knopf und Kurzbefehl: bei genau einem Eintrag gleich die
 * Freigabe. Gibt es keinen oder kein Touch ID (zugeklapptes MacBook), öffnet sich „Passwörter“ von Apple – das fragt notfalls nach
 * dem Kennwort des Macs. Eine schwächere eigene Freigabe gibt es nicht.
 */
async function bieteAn(wc, frame, knopf) {
  const da = kannFreigeben() ? await tresor.fuer(adresse(frame)).catch(() => []) : [];
  if (wc.isDestroyed() || !lebt(frame)) return;
  if (!da.length) return zeigeFenster(wc, 'passwort');
  if (knopf && da.length === 1) return void setzeEintrag(wc, frame, da[0].id);
  if (TEST) { fs.appendFileSync(path.join(TEST.speicher, 'menue.txt'), da.map((x) => x.name).join() + '\n'); return void (TEST.waehle && setzeEintrag(wc, frame, da[0].id)); }
  const f = fensterDer(wc);
  if (!f) return;
  Menu.buildFromTemplate([
    ...da.map((x) => ({ label: x.name || 'Ohne Benutzername', click: () => void setzeEintrag(wc, frame, x.id) })),
    { type: 'separator' },
    { label: '„Passwörter“ von Apple … (Esc schließt)', click: () => setTimeout(() => zeigeFenster(wc, 'passwort'), 150) },
  ]).popup({ window: f });
}

/* ---------- A494: „Meine Angaben“ (F-289, Option A) ----------
 * Eigene Angaben füllen ein ganzes Formular mit einem Klick. Ohne Touch ID (M5): Der Klick im Menü genügt, von selbst geschieht nichts.
 * Apples „Kontakt“ bleibt für andere Personen und für Seiten ohne https. */
const meineAngaben = angaben(path.join(app.getPath('userData'), 'Angaben'), krypto);
const zeigeAngaben = (wc) => { if (!wc.isDestroyed()) wc.hostWebContents?.send('angaben-zeigen'); };
/** Setzt ein, sofern im Fenster noch dieselbe Seite steht. false = es passte nichts */
function setzeAngaben(wc, frame, o, satz) {
  if (wc.isDestroyed() || !lebt(frame) || adresse(frame) !== o) return Promise.resolve(false);
  wc.focus();
  return new Promise((ok) => {
    const zu = setTimeout(() => ok(false), 3000);
    frame.ipc.removeAllListeners('kontakt-gesetzt');
    frame.ipc.once('kontakt-gesetzt', (_e, n) => { clearTimeout(zu); spur(n > 0 ? 'Angaben eingesetzt' : 'Angaben passten in kein Feld', o); ok(n > 0); });
    const { id: _id, titel: _titel, ...nur } = satz;
    frame.send('setze-kontakt', nur);
  });
}
/** Klick ins Feld: immer das Menü (M4). Knopf und Kurzbefehl: bei genau einem Satz gleich einsetzen, auch wo das Menü abgeschaltet ist. */
async function bieteKontakt(wc, frame, knopf) {
  const o = frame && lebt(frame) ? adresse(frame) : null;
  const stand = o ? await meineAngaben.liste().catch(() => null) : null;
  if (wc.isDestroyed() || !frame || !lebt(frame)) return false;
  if (!stand) { zeigeFenster(wc, 'kontakt'); return true; }
  if (!knopf && stand.nicht.includes(o)) return true;
  if (knopf && stand.saetze.length === 1) return setzeAngaben(wc, frame, o, stand.saetze[0]);
  const fremd = frame !== wc.mainFrame && adresse(wc.mainFrame) !== o; // Formular eines anderen Anbieters in der Seite: sagen, wer es bekommt
  const punkte = [
    ...(fremd ? [{ label: `Formular von ${seiteVon(o)}`, enabled: false }] : []),
    ...stand.saetze.map((x) => ({ label: `${heisst(x, stand.saetze.length > 1)} einsetzen`.replaceAll('&', '&&'), click: () => void setzeAngaben(wc, frame, o, x) })),
    { label: stand.saetze.length ? 'Meine Angaben ändern …' : 'Meine Angaben eintragen …', click: () => zeigeAngaben(wc) },
    { type: 'separator' },
    ...(MAC ? [{ label: stand.saetze.length ? 'Andere Kontakte von Apple … (Esc schließt)' : 'Kontakte von Apple … (Esc schließt)', click: () => setTimeout(() => zeigeFenster(wc, 'kontakt'), 150) }] : []),
    ...(knopf ? [] : [{ label: 'Auf dieser Seite nicht mehr', click: () => void meineAngaben.nicht(o).catch(() => {}) }]),
  ];
  spur(knopf ? 'Angaben-Menü über Knopf gezeigt' : 'Angaben-Menü am Feld gezeigt', o);
  if (TEST) {
    fs.appendFileSync(path.join(TEST.speicher, 'kontaktmenue.txt'), punkte.map((x) => x.label ?? '-').join('|') + '\n');
    const wahl = path.join(TEST.speicher, 'wahl.txt'); // die Prüfung nennt vorher, was angeklickt wird
    if (fs.existsSync(wahl)) punkte.find((x) => x.label === fs.readFileSync(wahl, 'utf8'))?.click?.();
    return true;
  }
  const f = fensterDer(wc);
  if (f) Menu.buildFromTemplate(punkte).popup({ window: f });
  return true;
}

/** Nach dem Absenden: erst fragen, wenn die Anmeldung geklappt hat, also kein Passwortfeld mehr zu sehen ist. */
const offen = new WeakMap(); // je fremder Seite { name, pw, o, auch, art }, nur im Arbeitsspeicher
const schritt = new WeakMap(); // Name aus dem ersten Schritt
/**
 * A492: Kommt die Frage nicht, zeigt `protokoll/anmeldung.jsonl` im Projektordner, wo es hängt: nur Schritt, Uhrzeit und Seite, nie Name
 * oder Passwort. Nur auf diesem Mac, beginnt bei jedem Start der App neu.
 */
const SPUR = (() => {
  if (TEST) return path.join(app.getPath('userData'), 'anmeldung.jsonl');
  try { return path.join(JSON.parse(fs.readFileSync(path.join(__dirname, 'bau.json'), 'utf8')).protokoll, 'anmeldung.jsonl'); } catch { return null; }
})();
let spurNeu = true;
function spur(was, o) {
  if (!SPUR) return;
  try { (spurNeu ? fs.writeFileSync : fs.appendFileSync)(SPUR, `${JSON.stringify({ zeit: new Date().toISOString(), was, seite: o ? seiteVon(o) : '' })}\n`); spurNeu = false; } catch { /* Ordner weg: ohne Spur */ }
}
const melden = (wc, d) => wc.hostWebContents?.send('speicherfrage', { von: wc.id, ...d });
async function nochAnmeldung(wc) {
  const alle = wc.mainFrame.framesInSubtree.filter(lebt);
  const antworten = await Promise.all(alle.map((f) => new Promise((ok) => {
    const zu = setTimeout(() => ok(false), 500);
    f.ipc.removeAllListeners('noch-anmeldung');
    f.ipc.once('noch-anmeldung', (_e, da) => { clearTimeout(zu); ok(da === true); });
    try { f.send('noch-anmeldung'); } catch { ok(false); }
  })));
  return antworten.some(Boolean);
}
ipcMain.on('anmeldung-gesendet', async (e, d) => {
  if (!MAC || !ausSeite(e) || typeof d?.name !== 'string' || typeof d?.pw !== 'string') return;
  const wc = e.sender;
  const o = adresse(e.senderFrame);
  if (!o) return spur('keine https-Adresse');
  spur(d.pw ? 'Passwort abgeschickt' : 'nur Name abgeschickt', o);
  if (!d.pw) { schritt.set(wc, { name: d.name, o, zeit: Date.now() }); return; }
  const vor = schritt.get(wc);
  const nah = vor && Date.now() - vor.zeit < 5 * 60_000 && (!d.name || d.name === vor.name) ? vor : null;
  const neu = { name: d.name || nah?.name || '', pw: d.pw, o, auch: nah ? [nah.o] : [] };
  offen.set(wc, neu);
  try {
    neu.art = await tresor.frage(o, neu.name, neu.pw);
    if (!neu.art) { spur('schon gespeichert oder „Nie“', o); return void (offen.get(wc) === neu && offen.delete(wc)); }
    for (let i = 0; i < 50; i++) { // eine Minute: Postfächer laden lange nach
      await new Promise((r) => setTimeout(r, 1200));
      if (wc.isDestroyed() || offen.get(wc) !== neu) return;
      // Lädt die Seite noch, zuerst warten – aber nicht länger als rund 5 Sekunden, manche werden nie fertig (A492)
      if ((i < 4 && wc.isLoadingMainFrame()) || (await nochAnmeldung(wc))) continue;
      spur('Leiste gezeigt', o);
      return melden(wc, { art: neu.art, seite: seiteVon(o), name: neu.name });
    }
    spur('Passwortfeld blieb stehen', o);
  } catch {
    // Schlüsselbund abgelehnt: nichts verändern, aber es sagen (A492) – vorher blieb die Leiste einfach weg
    spur('Schlüsselbund nicht erlaubt', o);
    if (wc.isDestroyed() || offen.get(wc) !== neu) return;
    neu.pw = '';
    return melden(wc, { art: 'gesperrt', seite: seiteVon(o), name: '' });
  }
  if (offen.get(wc) === neu) offen.delete(wc); // Passwortfeld blieb stehen: vermutlich falsch getippt
});
ipcMain.handle('speicher-antwort', async (e, id, was) => {
  const wc = vonUns(e) && Number.isInteger(id) ? webContents.fromId(id) : null;
  const d = wc && wc.hostWebContents === e.sender ? offen.get(wc) : null;
  if (!d) return false;
  offen.delete(wc);
  if (was === 'nie') await tresor.nie(d.o);
  if (was === 'ja' && d.pw) await tresor.sichere(d.o, d.auch, d.name, d.pw);
  return true;
});
ipcMain.handle('passwort-liste', (e) => (vonUns(e) ? tresor.liste() : null));
ipcMain.handle('passwort-loeschen', async (e, id) => { if (!vonUns(e)) return false; await tresor.loesche(String(id)); return true; });
ipcMain.handle('passwort-leeren', async (e) => { if (!vonUns(e)) return false; await tresor.leere(); return true; });
ipcMain.handle('passwort-fragen', async (e, o) => { if (!vonUns(e)) return false; await tresor.dochFragen(String(o)); return true; });
/** Kopieren nur nach Freigabe; nach 60 Sekunden ist es aus der Zwischenablage weg, falls dort nichts Neues liegt. */
ipcMain.handle('passwort-kopieren', async (e, id) => {
  if (!vonUns(e) || !kannFreigeben()) return false;
  const d = await tresor.geheim(String(id));
  if (!d) return false;
  try { await freigabe(String(id), `das Passwort für ${seiteVon(d.seite)} kopieren`); } catch { return false; }
  clipboard.writeText(d.pw);
  setTimeout(() => { if (clipboard.readText() === d.pw) clipboard.clear(); }, 60_000);
  return true;
});
/* ---------- A502: Sicherungsdatei für Passwörter (F-288) ----------
 * Eine Datei mit eigenem Kennwort in einem Ordner nach Wahl, nur auf Knopfdruck. Abgleich, tägliche Sicherung und „Alles sichern“ kennen sie nicht.
 * Sichern gibt alle Passwörter heraus, darum jedes Mal Touch ID, ohne die Schonfrist von zwei Minuten. Laden zeigt keins, dort genügt das Kennwort. */
const gewaehlt = new WeakMap(); // Fenster → Datei, die geladen werden soll. Den Pfad bekommt die Oberfläche nie.
let dateiLaeuft = false;
const nurEine = (f) => async (e, ...a) => {
  if (!vonUns(e) || dateiLaeuft) return { fehler: 'nichts' };
  dateiLaeuft = true;
  try { return await f(e, ...a); } catch (x) { return { fehler: ['datei', 'kennwort', 'kurz'].includes(x?.message) ? x.message : 'nichts' }; } finally { dateiLaeuft = false; }
};
const jetzt = () => { const d = new Date(); const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}-${z(d.getMinutes())}`; };
ipcMain.handle('passwort-datei-sichern', nurEine(async (e, kennwort, mitAngaben) => {
  if (!pwDatei.taugt(kennwort)) return { fehler: 'kurz' };
  if (!kannFreigeben()) return { fehler: 'touchid' };
  const zahl = (await tresor.liste()).eintraege.length;
  const saetze = mitAngaben === true ? (await meineAngaben.liste()).saetze : [];
  if (!zahl && !saetze.length) return { fehler: 'leer' };
  frei.delete('sicherungsdatei');
  try { await freigabe('sicherungsdatei', 'deine Passwörter in eine Datei sichern'); } catch { return { fehler: 'touchid' }; }
  frei.delete('sicherungsdatei');
  const name = `E-Sources Passwörter ${jetzt()}.espw`;
  const ziel = TEST ? TEST.passwortDatei : (await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), {
    title: 'Sicherungsdatei für Passwörter', buttonLabel: 'Sichern', defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: 'E-Sources Passwörter', extensions: ['espw'] }],
  })).filePath;
  if (!ziel) return { fehler: 'abbruch' };
  const roh = await pwDatei.verpacke({ ...(await tresor.alles()), saetze }, kennwort);
  const tmp = `${ziel}.neu`;
  try {
    await fsp.writeFile(tmp, roh, { mode: 0o600 });
    // Erst „gesichert“ sagen, wenn sich genau diese Datei wieder öffnen lässt
    if ((await pwDatei.packeAus(await fsp.readFile(tmp), kennwort)).eintraege.length !== zahl) throw new Error('unvollständig');
    await fsp.rename(tmp, ziel);
  } catch { await fsp.rm(tmp, { force: true }).catch(() => {}); return { fehler: 'schreiben' }; }
  return { name: path.basename(ziel), zahl, saetze: saetze.length };
}));
ipcMain.handle('passwort-datei-waehlen', nurEine(async (e) => {
  const datei = TEST ? TEST.passwortDatei : (await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), {
    title: 'Sicherungsdatei laden', buttonLabel: 'Wählen', properties: ['openFile'], filters: [{ name: 'E-Sources Passwörter', extensions: ['espw'] }],
  })).filePaths[0];
  if (!datei) return { fehler: 'abbruch' };
  gewaehlt.set(e.sender, datei);
  return { name: path.basename(datei) };
}));
ipcMain.handle('passwort-datei-laden', nurEine(async (e, kennwort) => {
  const datei = gewaehlt.get(e.sender);
  if (!datei || typeof kennwort !== 'string' || !kennwort || kennwort.length > 1000) return { fehler: 'kennwort' };
  if ((await fsp.stat(datei)).size > pwDatei.HOECHSTENS) return { fehler: 'datei' };
  const d = await pwDatei.packeAus(await fsp.readFile(datei), kennwort);
  const zahl = await tresor.uebernimm(d.eintraege, d.nie, !!TEST);
  const saetze = await meineAngaben.uebernimm(d.saetze);
  gewaehlt.delete(e.sender);
  return { ...zahl, saetze };
}));
/* „Meine Angaben“ für das Fenster in E-Sources: hier darf die Oberfläche lesen und ändern, sie gehören Enrico und stehen sonst nirgends */
ipcMain.handle('angaben-liste', (e) => (vonUns(e) ? meineAngaben.liste() : null));
ipcMain.handle('angaben-sichern', (e, satz) => (vonUns(e) ? meineAngaben.sichere(satz) : false));
ipcMain.handle('angaben-loeschen', (e, id) => (vonUns(e) ? meineAngaben.loesche(String(id)) : false));
ipcMain.handle('angaben-anbieten', (e, o) => (vonUns(e) ? meineAngaben.doch(String(o)) : false));
ipcMain.handle('angaben-leeren', (e) => (vonUns(e) ? meineAngaben.leere() : false));
ipcMain.on('anmeldung-da', (e, art) => {
  if (!ausSeite(e)) return;
  const m = frames(e.sender);
  m.set(`${e.senderFrame.processId}/${e.senderFrame.routingId}`, { frame: e.senderFrame, art: istArt(art) ? art : '' });
  gesehen.set(e.sender, m);
  if (art === 'passwort') spur('Anmeldefeld erkannt', adresse(e.senderFrame));
  const da = [...m.values()].map((x) => x.art);
  e.sender.hostWebContents?.send('anmeldung', { von: e.sender.id, art: (MAC ? ['passwort', 'karte', 'kontakt'] : ['kontakt']).find((x) => da.includes(x)) ?? '' });
});
ipcMain.handle('einsetzen', (e, id, art) => {
  const wc = vonUns(e) && Number.isInteger(id) && istArt(art) ? webContents.fromId(id) : null;
  return wc && wc.getType() === 'webview' && wc.hostWebContents === e.sender ? setzeEin(wc, art) : false;
});
ipcMain.handle('passwoerter-oeffnen', async (e) => vonUns(e) && (await shell.openPath('/System/Applications/Passwords.app')) === '');
/** Menü und Kurzbefehl: in einer fremden Seite wie der Knopf, in E-Sources selbst nur das Fenster zum gewählten Feld. */
const imMenue = (art) => () => {
  const wc = webContents.getFocusedWebContents();
  if (!wc) return;
  if (wc.getType() === 'webview') void setzeEin(wc, art);
  else zeigeFenster(wc, art);
};

/** A481 (F-07): einen Desk im eigenen Fenster zeigen */
ipcMain.handle('desk-zeigen', (e, desk) => {
  if (!vonUns(e) || typeof desk !== 'string' || !/^[\w-]{0,40}$/.test(desk)) return false;
  zeigeDesk(desk, BrowserWindow.fromWebContents(e.sender));
  return true;
});

/* ---------- Tägliche Sicherung (A480, Schritt 4, Entscheidungen 3 und 4) ----------
 * Die Oberfläche liefert nur den Inhalt. Ordner und Name stehen hier fest, gelöscht werden allein eigene Dateien. */
const SICHERUNGEN = path.join(TEST ? TEST.speicher : app.getPath('documents'), 'E-Sources Sicherungen');
const BEHALTEN = 14;
const EIGENE = /^E-Sources \d{4}-\d{2}-\d{2} \d{2}-\d{2}\.zip$/;
async function sicherungen() {
  const namen = (await fsp.readdir(SICHERUNGEN).catch((e) => { if (e.code === 'ENOENT') return []; throw e; })).filter((n) => EIGENE.test(n));
  // Der Zeitpunkt steht im Namen: iCloud und Kopieren verstellen das Änderungsdatum der Datei
  const zeit = (n) => { const [j, mo, t, h, mi] = n.match(/\d+/g).map(Number); return new Date(j, mo - 1, t, h, mi).getTime(); };
  const alle = await Promise.all(namen.map(async (name) => ({ name, groesse: (await fsp.stat(path.join(SICHERUNGEN, name))).size, zeit: zeit(name) })));
  return alle.sort((a, b) => b.name.localeCompare(a.name)); // neueste zuerst, der Name trägt das Datum
}
let laeuft = null; // { id, datei, griff }
let zaehler = 0;
async function verwerfen() {
  const l = laeuft;
  laeuft = null;
  if (!l) return;
  await l.griff.close().catch(() => {});
  await fsp.rm(l.datei, { force: true }).catch(() => {});
}
const nurWir = (f) => (e, ...a) => { if (!vonUns(e)) throw new Error('nicht erlaubt'); return f(...a); };
const meine = (id) => { if (!laeuft || laeuft.id !== id) throw new Error('keine laufende Sicherung'); return laeuft; };
ipcMain.handle('sicherungen', nurWir(sicherungen));
ipcMain.handle('sicherung-beginnen', nurWir(async () => {
  await verwerfen(); // Rest einer abgebrochenen Sicherung, zum Beispiel nach dem Neuladen
  await fsp.mkdir(SICHERUNGEN, { recursive: true });
  const datei = path.join(SICHERUNGEN, '.wird-geschrieben');
  laeuft = { id: ++zaehler, datei, griff: await fsp.open(datei, 'w') };
  return laeuft.id;
}));
ipcMain.handle('sicherung-teil', nurWir(async (id, teil) => { await meine(id).griff.writeFile(teil); return true; }));
ipcMain.handle('sicherung-abbrechen', nurWir(async (id) => { if (laeuft?.id === id) await verwerfen(); }));
ipcMain.handle('sicherung-fertig', nurWir(async (id) => {
  const l = meine(id);
  await l.griff.sync();
  await l.griff.close();
  laeuft = null;
  const d = new Date();
  const z = (n) => String(n).padStart(2, '0');
  const name = `E-Sources ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}-${z(d.getMinutes())}.zip`;
  await fsp.rename(l.datei, path.join(SICHERUNGEN, name)); // erst jetzt sichtbar: nie eine halbe Datei
  const alle = await sicherungen();
  // Aufgeräumt wird erst nach einer gelungenen Sicherung. Scheitert das Löschen, ist die neue trotzdem da.
  for (const alt of alle.slice(BEHALTEN)) await fsp.rm(path.join(SICHERUNGEN, alt.name), { force: true }).catch(() => {});
  return alle.find((x) => x.name === name);
}));
ipcMain.handle('sicherungen-zeigen', nurWir(async () => {
  await fsp.mkdir(SICHERUNGEN, { recursive: true });
  return TEST ? true : (await shell.openPath(SICHERUNGEN)) === '';
}));

/** Neu laden: Die eingebaute Rolle tut nichts, solange kein Fenster von E-Sources vorn ist. */
const neuLaden = { label: 'Neu laden', accelerator: 'CmdOrCtrl+R', click: (_p, f) => (f ?? BrowserWindow.getFocusedWindow() ?? zeigt('') ?? BrowserWindow.getAllWindows()[0])?.webContents.reload() };
/** Windows: ohne die Punkte, die es nur am Mac gibt */
function menueWindows() {
  return Menu.buildFromTemplate([
    { label: 'E-Sources', submenu: [{ role: 'about', label: 'Über E-Sources' }, { type: 'separator' }, { role: 'quit', label: 'E-Sources beenden', accelerator: 'Ctrl+Q' }] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Rückgängig' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' },
      { role: 'pasteAndMatchStyle', label: 'Einfügen ohne Formatierung' }, { role: 'selectAll', label: 'Alles auswählen' }, { type: 'separator' },
      { label: 'Kontaktdaten einsetzen …', accelerator: 'CmdOrCtrl+Shift+E', click: imMenue('kontakt') },
    ] },
    { label: 'Darstellung', submenu: [
      neuLaden, { type: 'separator' },
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Vollbild' }, { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
    ] },
    { label: 'Fenster', submenu: [{ role: 'minimize', label: 'Minimieren' }, { role: 'close', label: 'Fenster schließen' }] },
  ]);
}
function menueleiste() {
  if (!MAC) return menueWindows();
  return Menu.buildFromTemplate([
    { label: 'E-Sources', submenu: [
      { role: 'about', label: 'Über E-Sources' }, { type: 'separator' },
      { role: 'hide', label: 'E-Sources ausblenden' }, { role: 'hideOthers', label: 'Andere ausblenden' }, { role: 'unhide', label: 'Alle einblenden' }, { type: 'separator' },
      { role: 'quit', label: 'E-Sources beenden' },
    ] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' },
      { role: 'pasteAndMatchStyle', label: 'Einfügen und Stil anpassen' }, { role: 'selectAll', label: 'Alles auswählen' }, { type: 'separator' },
      { label: 'Passwort einsetzen …', accelerator: 'CmdOrCtrl+Shift+L', click: imMenue('passwort') },
      { label: 'Kontaktdaten einsetzen …', accelerator: 'CmdOrCtrl+Shift+E', click: imMenue('kontakt') },
      { label: 'Kreditkarte einsetzen …', accelerator: 'CmdOrCtrl+Shift+B', click: imMenue('karte') },
    ] },
    { label: 'Darstellung', submenu: [
      neuLaden, { type: 'separator' },
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' }, { type: 'separator' },
      { role: 'togglefullscreen', label: 'Vollbild' }, { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge' },
    ] },
    { label: 'Fenster', role: 'window', submenu: [
      { role: 'minimize', label: 'Im Dock ablegen' }, { role: 'zoom', label: 'Zoomen' }, { role: 'close', label: 'Fenster schließen' }, { type: 'separator' },
      { role: 'front', label: 'Alle nach vorne bringen' },
    ] },
  ]);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (stand) zeigeDesk(''); });
  app.on('activate', () => { if (stand && !BrowserWindow.getAllWindows().length) oeffne(); });
  app.whenReady().then(() => {
    app.setAboutPanelOptions({ applicationName: 'E-Sources', applicationVersion: FASSUNG, version: '', copyright: 'Enrico Schulz' });
    Menu.setApplicationMenu(menueleiste());
    rechte();
    let roh = null;
    try { roh = JSON.parse(fs.readFileSync(LAGE, 'utf8')); } catch { /* erster Start */ }
    stand = lagen.lies(roh, screen.getAllDisplays());
    let schirme = lagen.anordnung(screen.getAllDisplays());
    screen.on('display-added', bildschirmeNeu);
    screen.on('display-removed', bildschirmeNeu);
    // Auch das Dock meldet sich hier; das allein verschiebt keine Fenster.
    screen.on('display-metrics-changed', () => { const neu = lagen.anordnung(screen.getAllDisplays()); if (neu !== schirme) bildschirmeNeu(); schirme = neu; });
    oeffne();
  }).catch((e) => { dialog.showErrorBox('E-Sources', String(e?.message ?? e)); app.quit(); });
  app.on('window-all-closed', () => app.quit());
  // Chromium schreibt den Speicher verzögert – vor dem Beenden sicher ablegen.
  let abgelegt = false;
  app.on('before-quit', (ev) => {
    if (!endet && stand && offene().length) { offene().forEach(merkeLage); schreibe(); endet = true; }
    if (abgelegt || !app.isReady()) return;
    ev.preventDefault();
    const g = session.fromPartition(SEITEN);
    session.defaultSession.flushStorageData();
    g.flushStorageData();
    // Cookies brauchen einen eigenen Schritt, sonst fehlt eine frische Anmeldung beim nächsten Start.
    Promise.race([g.cookies.flushStore(), new Promise((r) => setTimeout(r, 2000))])
      .catch(() => {})
      .finally(() => { abgelegt = true; app.quit(); });
  });
}
