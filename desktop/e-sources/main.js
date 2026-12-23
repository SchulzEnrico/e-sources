/**
 * A477 (F-80, Schritt 2): Desktop-App, Grundgerüst.
 * Die App lädt die Online-Fassung von E-Sources. Für den Start ohne Internet hält der Dienst sw.js die letzte
 * vollständige Fassung vor (web/vite.config.ts, web/src/workspace/desktop.ts). Die Adresse bleibt dieselbe wie im
 * Browser, der Speicher liegt aber in der App. Fremde Seiten im Portal kommen in Schritt 3.
 */
const { app, BrowserWindow, Menu, dialog, screen, session, shell } = require('electron');
const fs = require('node:fs');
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
const FASSUNG = require('./package.json').version;

const lies = (url) => { try { return new URL(url); } catch { return null; } };
/** Eigene Seite: E-Sources samt ES-zen und Präsentation, nicht das Portfolio unter derselben Adresse. */
const eigen = (url) => { const u = lies(url); return !!u && u.origin === URSPRUNG && u.href.startsWith(START); };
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
    contextIsolation: true, sandbox: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, webviewTag: false,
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
  wc.on('will-attach-webview', (ev) => ev.preventDefault());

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

  // Ohne Rechtsklick-Menü gäbe es in Textfeldern kein Einfügen und keine Vorschläge der Rechtschreibprüfung.
  wc.on('context-menu', (_ev, m) => {
    const punkte = [];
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
    const fenster = BrowserWindow.fromWebContents(wc);
    if (punkte.length && fenster) Menu.buildFromTemplate(punkte).popup({ window: fenster });
  });
});

/** Electron erlaubt sonst jeder Seite alles. Eigene Seiten bekommen, was E-Sources und ES-zen benutzen, fremde nur Vollbild. */
function rechte() {
  const eigene = new Set(['notifications', 'clipboard-read', 'clipboard-sanitized-write', 'media', 'fullscreen', 'fileSystem', 'window-management', 'persistent-storage']);
  const fremde = new Set(['fullscreen', 'clipboard-sanitized-write']);
  const darf = (recht, url) => (lies(url)?.origin === URSPRUNG ? eigene : fremde).has(recht);
  const s = session.defaultSession;
  s.setPermissionRequestHandler((_wc, recht, antwort, d) => antwort(darf(recht, d.requestingUrl)));
  s.setPermissionCheckHandler((_wc, recht, ursprung) => darf(recht, ursprung));
}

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
  app.on('before-quit', () => session.defaultSession.flushStorageData());
}
