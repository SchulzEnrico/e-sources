/**
 * A476 (F-80, Schritt 1): Probe der Desktop-App – drei fremde Seiten je als <webview>, Menü und Pad darüber.
 * Eigener Name und eigener Speicher („E-Sources Probe“), damit sich nichts mit der späteren App vermischt.
 */
const { app, BrowserWindow, Menu, ipcMain, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SEITEN_SPEICHER = 'persist:portale';
const OBERFLAECHE = pathToFileURL(path.join(__dirname, 'probe.html')).href;

app.setName('E-Sources Probe');
// Nur für die Prüfung im Arbeitsbereich: nachgestellte Seiten und eigener Speicher. In der gebauten App ohne Wirkung.
const TEST = !app.isPackaged && process.env.ES_PROBE_TEST ? JSON.parse(process.env.ES_PROBE_TEST) : null;
app.setPath('userData', TEST ? TEST.speicher : path.join(app.getPath('appData'), 'E-Sources Probe'));

const PORTALE = TEST ? TEST.portale : [
  { id: 'github', name: 'GitHub', url: 'https://github.com/login', merk: ['https://github.com', 'logged_in'] },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', merk: ['https://chatgpt.com', '__Secure-next-auth.session-token'] },
  { id: 'google', name: 'Google', url: 'https://accounts.google.com/', merk: ['https://accounts.google.com', 'SID'] },
];

const erlaubt = (url) => {
  try {
    const p = new URL(url).protocol;
    return p === 'https:' || (!!TEST && p === 'http:');
  } catch {
    return false;
  }
};

/* Protokoll: nur der Name des Servers (bei der Google-Anmeldung auch der Schritt), nie Inhalte, Kennwörter oder Cookie-Werte. */
function protokollDatei() {
  if (TEST) return path.join(TEST.speicher, 'protokoll.jsonl');
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'bau.json'), 'utf8')).protokoll;
  } catch {
    return path.join(app.getPath('userData'), 'protokoll.jsonl');
  }
}
const kurz = (url) => {
  try {
    const u = new URL(url);
    return u.host === 'accounts.google.com' ? u.host + u.pathname.split('/').slice(0, 4).join('/') : u.host;
  } catch {
    return '';
  }
};
function notiere(was, daten = {}) {
  try {
    const datei = protokollDatei();
    fs.mkdirSync(path.dirname(datei), { recursive: true });
    fs.appendFileSync(datei, JSON.stringify({ zeit: new Date().toISOString(), was, ...daten }) + '\n');
  } catch { /* Die Probe läuft auch ohne Protokoll weiter. */ }
}

/** Nur ob ein Anmelde-Cookie da ist, nie sein Wert. GitHub setzt „logged_in“ auch abgemeldet (dann „no“). */
async function angemeldet(p) {
  const alle = await session.fromPartition(SEITEN_SPEICHER).cookies.get({ url: p.merk[0] });
  return alle.some((c) => (c.name === p.merk[1] || c.name.startsWith(p.merk[1] + '.')) && c.value !== 'no' && c.value !== '');
}

/** Kommt der Aufruf wirklich von der eigenen Oberfläche? */
const vonUns = (e) => !!e.senderFrame && e.senderFrame.parent === null && e.senderFrame.url === OBERFLAECHE;

ipcMain.handle('start', async (e) => {
  if (!vonUns(e)) return null;
  const portale = [];
  for (const p of PORTALE) portale.push({ id: p.id, name: p.name, url: p.url, angemeldet: await angemeldet(p) });
  notiere('start', {
    electron: process.versions.electron, chrome: process.versions.chrome, system: process.getSystemVersion(),
    angemeldet: Object.fromEntries(portale.map((p) => [p.id, p.angemeldet])),
  });
  return portale;
});
ipcMain.handle('anmeldung', async (e) => {
  if (!vonUns(e)) return null;
  const stand = {};
  for (const p of PORTALE) stand[p.id] = await angemeldet(p);
  return stand;
});
ipcMain.handle('im-browser', (e, url) => {
  if (!vonUns(e) || typeof url !== 'string' || !erlaubt(url)) return false;
  notiere('im-browser', { seite: kurz(url) });
  if (!TEST) void shell.openExternal(url);
  return true;
});
ipcMain.on('notiz', (e, was, daten) => {
  if (!vonUns(e) || typeof was !== 'string') return;
  const d = daten && typeof daten === 'object' ? daten : {};
  notiere(was.slice(0, 40), {
    portal: typeof d.portal === 'string' ? d.portal.slice(0, 20) : undefined,
    seite: typeof d.url === 'string' ? kurz(d.url) : undefined,
    wert: ['number', 'boolean'].includes(typeof d.wert) ? d.wert : undefined,
  });
});

let fenster = null;

function sichereGaeste() {
  const s = session.fromPartition(SEITEN_SPEICHER);
  // Electron erlaubt sonst alles (Kamera, Mikrofon, Standort …). Fremde Seiten bekommen nur Vollbild und „Kopieren“.
  const frei = new Set(['fullscreen', 'clipboard-sanitized-write']);
  s.setPermissionRequestHandler((_wc, recht, antwort) => {
    if (!frei.has(recht)) notiere('recht-abgelehnt', { recht });
    antwort(frei.has(recht));
  });
  s.setPermissionCheckHandler((_wc, recht) => frei.has(recht));
}

app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (ev, prefs, params) => {
    delete prefs.preload;
    prefs.nodeIntegration = false;
    prefs.nodeIntegrationInSubFrames = false;
    prefs.contextIsolation = true;
    prefs.sandbox = true;
    prefs.webSecurity = true;
    if (params.partition !== SEITEN_SPEICHER || !erlaubt(params.src)) ev.preventDefault();
  });

  if (wc.getType() !== 'webview') {
    // Die eigene Oberfläche bleibt, wo sie ist.
    wc.on('will-navigate', (ev) => ev.preventDefault());
    wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    return;
  }

  // Entscheidung 11: Links mit neuem Fenster kommen bei der Oberfläche an und werden dort ein Tab im selben Portal.
  wc.setWindowOpenHandler(({ url, disposition }) => {
    const ok = erlaubt(url);
    notiere('neues-fenster', { seite: kurz(url), art: disposition, uebernommen: ok });
    if (ok) wc.hostWebContents?.send('neuer-tab', { von: wc.id, url });
    return { action: 'deny' };
  });
  wc.on('did-navigate', (_ev, url, code) => {
    notiere('geladen', { seite: kurz(url), code });
    wc.hostWebContents?.send('geladen', { von: wc.id, url, code });
  });
  wc.on('render-process-gone', (_ev, d) => notiere('seite-abgestuerzt', { grund: d.reason }));
});

function menueleiste() {
  // Ohne „Bearbeiten“ gehen auf dem Mac Kopieren und Einfügen in den Seiten nicht.
  return Menu.buildFromTemplate([
    { label: 'E-Sources Probe', submenu: [
      { role: 'about', label: 'Über E-Sources Probe' }, { type: 'separator' },
      { role: 'hide', label: 'Ausblenden' }, { role: 'hideOthers', label: 'Andere ausblenden' }, { type: 'separator' },
      { role: 'quit', label: 'E-Sources Probe beenden' },
    ] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' },
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' },
      { role: 'paste', label: 'Einfügen' }, { role: 'selectAll', label: 'Alles auswählen' },
    ] },
    { label: 'Fenster', submenu: [
      { role: 'minimize', label: 'Im Dock ablegen' }, { role: 'togglefullscreen', label: 'Vollbild' },
    ] },
  ]);
}

function oeffne() {
  fenster = new BrowserWindow({
    width: 1500, height: 900, minWidth: 760, minHeight: 480, title: 'E-Sources Probe', backgroundColor: '#0c0c0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), webviewTag: true,
      contextIsolation: true, sandbox: true, nodeIntegration: false,
    },
  });
  fenster.on('closed', () => { fenster = null; });
  void fenster.loadURL(OBERFLAECHE);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!fenster) return oeffne();
    if (fenster.isMinimized()) fenster.restore();
    fenster.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(menueleiste());
    sichereGaeste();
    oeffne();
  });
  app.on('window-all-closed', () => app.quit());
  // Cookies schreibt Chromium verzögert; vor dem Beenden sicher ablegen, sonst fehlt eine frische Anmeldung.
  let abgelegt = false;
  app.on('before-quit', (ev) => {
    if (abgelegt || !app.isReady()) return;
    ev.preventDefault();
    const s = session.fromPartition(SEITEN_SPEICHER);
    s.flushStorageData();
    Promise.race([s.cookies.flushStore(), new Promise((r) => setTimeout(r, 2000))])
      .catch(() => {})
      .finally(() => { abgelegt = true; notiere('beendet'); app.quit(); });
  });
}
