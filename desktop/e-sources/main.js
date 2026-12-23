/**
 * A477 (F-80, Schritt 2): Desktop-App, Grundgerüst.
 * Die App lädt die Online-Fassung von E-Sources. Für den Start ohne Internet hält der Dienst sw.js die letzte
 * vollständige Fassung vor (web/vite.config.ts, web/src/workspace/desktop.ts). Die Adresse bleibt dieselbe wie im
 * Browser, der Speicher liegt aber in der App.
 * A479 (Schritt 3): Fremde Seiten liegen im Portal je als eigener kleiner Browser (`<webview>`, web/src/workspace/webPage.ts)
 * in einem getrennten Speicher. Sie bekommen kein Preload und keine Rechte außer Vollbild und „Kopieren“.
 */
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, screen, session, shell } = require('electron');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

app.setName('E-Sources');
// Nur für die Prüfung im Arbeitsbereich: nachgestellter Server und eigener Speicher. In der gebauten App ohne Wirkung.
const TEST = !app.isPackaged && process.env.ES_APP_TEST ? JSON.parse(process.env.ES_APP_TEST) : null;
// Der Ort des Speichers ist fest: Daten und Anmeldungen bleiben beim Neubau der App erhalten.
app.setPath('userData', TEST ? TEST.speicher : path.join(app.getPath('appData'), 'E-Sources'));

const START = TEST ? TEST.start : 'https://schulzenrico.github.io/e-sources/';
const URSPRUNG = new URL(START).origin;
const OFFLINE = pathToFileURL(path.join(__dirname, 'offline.html')).href;
/** Speicher der fremden Seiten, getrennt von E-Sources. Wie PAGES_STORE in web/src/workspace/webPage.ts. */
const SEITEN = 'persist:portale';
const FASSUNG = require('./package.json').version;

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
function letzteLage() {
  try {
    const l = JSON.parse(fs.readFileSync(LAGE, 'utf8'));
    if (![l.x, l.y, l.width, l.height].every(Number.isFinite)) return null;
    // Der Monitor von damals ist vielleicht nicht mehr da: Die Titelleiste muss erreichbar sein.
    const f = screen.getDisplayMatching(l).workArea;
    const da = l.x < f.x + f.width - 100 && l.x + l.width > f.x + 100 && l.y >= f.y - 5 && l.y < f.y + f.height - 60;
    return da ? l : { ...l, x: undefined, y: undefined };
  } catch {
    return null;
  }
}
function merkeLage(f) {
  if (f.isMinimized() || f.isDestroyed()) return;
  try {
    fs.writeFileSync(LAGE, JSON.stringify({ ...f.getNormalBounds(), voll: f.isMaximized() }));
  } catch { /* Die Lage ist nur Komfort. */ }
}

const EINSTELLUNG = () => ({
  minWidth: 480, minHeight: 360, backgroundColor: '#0c0c0f',
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    additionalArguments: [`--es-start=${START}`, `--es-fassung=${FASSUNG}`],
    contextIsolation: true, sandbox: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, webviewTag: true,
  },
});

let haupt = null;
function oeffne() {
  const l = letzteLage();
  haupt = new BrowserWindow({ width: 1500, height: 920, title: 'E-Sources', ...EINSTELLUNG(), ...(l && { x: l.x, y: l.y, width: l.width, height: l.height }) });
  if (!l || l.voll) haupt.maximize();
  const f = haupt;
  f.on('close', () => merkeLage(f));
  f.on('closed', () => { if (haupt === f) haupt = null; });
  void f.loadURL(START).catch(() => {}); // Fehler behandelt „did-fail-load“
}

/* ---------- Regeln für alle Seiten ---------- */
app.on('web-contents-created', (_e, wc) => {
  if (wc.getType() === 'webview') return fremdeSeite(wc);

  wc.on('will-attach-webview', (ev, prefs, p) => {
    delete prefs.preload;
    Object.assign(prefs, { nodeIntegration: false, nodeIntegrationInSubFrames: false, contextIsolation: true, sandbox: true, webSecurity: true, webviewTag: false });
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
    if (punkte.length && fenster) Menu.buildFromTemplate(punkte).popup({ window: fenster });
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

function menueleiste() {
  return Menu.buildFromTemplate([
    { label: 'E-Sources', submenu: [
      { role: 'about', label: 'Über E-Sources' }, { type: 'separator' },
      { role: 'hide', label: 'E-Sources ausblenden' }, { role: 'hideOthers', label: 'Andere ausblenden' }, { role: 'unhide', label: 'Alle einblenden' }, { type: 'separator' },
      { role: 'quit', label: 'E-Sources beenden' },
    ] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' },
      { role: 'pasteAndMatchStyle', label: 'Einfügen und Stil anpassen' }, { role: 'selectAll', label: 'Alles auswählen' },
    ] },
    { label: 'Darstellung', submenu: [
      { role: 'reload', label: 'Neu laden' }, { type: 'separator' },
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
  app.on('second-instance', () => {
    if (!haupt) return oeffne();
    if (haupt.isMinimized()) haupt.restore();
    haupt.focus();
  });
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) oeffne(); });
  app.whenReady().then(() => {
    app.setAboutPanelOptions({ applicationName: 'E-Sources', applicationVersion: FASSUNG, version: '', copyright: 'Enrico Schulz' });
    Menu.setApplicationMenu(menueleiste());
    rechte();
    oeffne();
  }).catch((e) => { dialog.showErrorBox('E-Sources', String(e?.message ?? e)); app.quit(); });
  app.on('window-all-closed', () => app.quit());
  // Chromium schreibt den Speicher verzögert – vor dem Beenden sicher ablegen.
  let abgelegt = false;
  app.on('before-quit', (ev) => {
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
