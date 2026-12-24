/**
 * A477 (F-80): die feste Liste der Zugriffe, die E-Sources von der App bekommt.
 * A479: Links mit neuem Fenster aus einer fremden Seite (`beiNeuemTab`) und „Überall abmelden“ (`abmelden`).
 * A480: tägliche Sicherung (`sicherung…`). Ordner und Dateinamen bestimmt allein die Hülle.
 * A481: Desk im eigenen Fenster (`deskZeigen`), „diese Seite verbietet das Einbetten“ (`beiEinbetten`).
 * A489: „Passwörter“, „Kontakt“ und „Kreditkarte“ von Apple (`beiAnmeldung`, `einsetzen`, `passwoerterOeffnen`). Eingesetztes kommt hier nie vorbei.
 * Gilt allein für die eigenen Seiten; fremde Seiten bekommen nur `anmeldung.js`, in iframes gar nichts (nodeIntegrationInSubFrames aus).
 */
const { contextBridge, ipcRenderer } = require('electron');

const wert = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? '').slice(name.length + 3);
const START = wert('es-start');

if (START && location.href.startsWith(START)) {
  contextBridge.exposeInMainWorld('esApp', {
    fassung: wert('es-fassung'),
    beiNeuemTab: (f) => { ipcRenderer.on('neuer-tab', (_e, d) => f(d)); },
    beiEinbetten: (f) => { ipcRenderer.on('einbetten', (_e, d) => f(d)); },
    deskZeigen: (desk) => ipcRenderer.invoke('desk-zeigen', desk),
    beiAnmeldung: (f) => { ipcRenderer.on('anmeldung', (_e, d) => f(d)); },
    einsetzen: (id, art) => ipcRenderer.invoke('einsetzen', id, art),
    passwoerterOeffnen: () => ipcRenderer.invoke('passwoerter-oeffnen'),
    abmelden: () => ipcRenderer.invoke('abmelden'),
    sicherungen: () => ipcRenderer.invoke('sicherungen'),
    sicherungBeginnen: () => ipcRenderer.invoke('sicherung-beginnen'),
    sicherungTeil: (id, teil) => ipcRenderer.invoke('sicherung-teil', id, teil),
    sicherungFertig: (id) => ipcRenderer.invoke('sicherung-fertig', id),
    sicherungAbbrechen: (id) => ipcRenderer.invoke('sicherung-abbrechen', id),
    sicherungenZeigen: () => ipcRenderer.invoke('sicherungen-zeigen'),
  });
}
