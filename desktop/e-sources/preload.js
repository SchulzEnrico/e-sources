/**
 * A477 (F-80): die feste Liste der Zugriffe, die E-Sources von der App bekommt.
 * A479: Links mit neuem Fenster aus einer fremden Seite (`beiNeuemTab`) und „Überall abmelden“ (`abmelden`).
 * A480: tägliche Sicherung (`sicherung…`). Ordner und Dateinamen bestimmt allein die Hülle.
 * Gilt allein für die eigenen Seiten; eingebettete fremde Seiten bekommen kein Preload (nodeIntegrationInSubFrames aus).
 */
const { contextBridge, ipcRenderer } = require('electron');

const wert = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? '').slice(name.length + 3);
const START = wert('es-start');

if (START && location.href.startsWith(START)) {
  contextBridge.exposeInMainWorld('esApp', {
    fassung: wert('es-fassung'),
    beiNeuemTab: (f) => { ipcRenderer.on('neuer-tab', (_e, d) => f(d)); },
    abmelden: () => ipcRenderer.invoke('abmelden'),
    sicherungen: () => ipcRenderer.invoke('sicherungen'),
    sicherungBeginnen: () => ipcRenderer.invoke('sicherung-beginnen'),
    sicherungTeil: (id, teil) => ipcRenderer.invoke('sicherung-teil', id, teil),
    sicherungFertig: (id) => ipcRenderer.invoke('sicherung-fertig', id),
    sicherungAbbrechen: (id) => ipcRenderer.invoke('sicherung-abbrechen', id),
    sicherungenZeigen: () => ipcRenderer.invoke('sicherungen-zeigen'),
  });
}
