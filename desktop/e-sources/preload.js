/**
 * A477 (F-80): die feste Liste der Zugriffe, die E-Sources von der App bekommt – bisher nur ihre Fassung.
 * Gilt allein für die eigenen Seiten; eingebettete fremde Seiten bekommen kein Preload (nodeIntegrationInSubFrames aus).
 */
const { contextBridge } = require('electron');

const wert = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? '').slice(name.length + 3);
const START = wert('es-start');

if (START && location.href.startsWith(START)) {
  contextBridge.exposeInMainWorld('esApp', { fassung: wert('es-fassung') });
}
