/** A476: die feste Liste der Zugriffe, die die Oberfläche bekommt. Fremde Seiten bekommen nichts davon. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('esApp', {
  start: () => ipcRenderer.invoke('start'),
  anmeldung: () => ipcRenderer.invoke('anmeldung'),
  imBrowser: (url) => ipcRenderer.invoke('im-browser', url),
  notiz: (was, daten) => ipcRenderer.send('notiz', was, daten),
  beiNeuemTab: (fn) => ipcRenderer.on('neuer-tab', (_e, d) => fn(d)),
  beiGeladen: (fn) => ipcRenderer.on('geladen', (_e, d) => fn(d)),
});
