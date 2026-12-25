/**
 * A477 (F-80): die feste Liste der Zugriffe, die E-Sources von der App bekommt.
 * A479: Links mit neuem Fenster aus einer fremden Seite (`beiNeuemTab`) und „Überall abmelden“ (`abmelden`).
 * A480: tägliche Sicherung (`sicherung…`). Ordner und Dateinamen bestimmt allein die Hülle.
 * A481: Desk im eigenen Fenster (`deskZeigen`), „diese Seite verbietet das Einbetten“ (`beiEinbetten`).
 * A489: „Passwörter“, „Kontakt“ und „Kreditkarte“ von Apple (`beiAnmeldung`, `einsetzen`, `passwoerterOeffnen`). Eingesetztes kommt hier nie vorbei.
 * A491: eigener Passwortspeicher (`beiSpeicherfrage`, `passwort…`): hier nur Seite, Benutzername und Datum, nie ein Passwort.
 * A494: „Meine Angaben“ für Kontaktformulare (`angaben…`, `beiAngaben`), ansehen und ändern im eigenen Fenster von E-Sources.
 * A502: Sicherungsdatei der Passwörter (`passwortDatei…`). Das Kennwort geht nur hinein, zurück kommen Name der Datei und Anzahl.
 * Gilt allein für die eigenen Seiten; fremde Seiten bekommen nur `anmeldung.js` (nodeIntegrationInSubFrames aus).
 */
const { contextBridge, ipcRenderer } = require('electron');

const wert = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? '').slice(name.length + 3);
const START = wert('es-start');
/** A509: Passwörter speichern geht nur am Mac (Touch ID). Fehlen die Zugriffe, zeigt E-Sources Knöpfe und Menüpunkte dazu nicht. */
const NUR_MAC = {
  beiSpeicherfrage: (f) => { ipcRenderer.on('speicherfrage', (_e, d) => f(d)); },
  speicherAntwort: (id, was) => ipcRenderer.invoke('speicher-antwort', id, was),
  passwortListe: () => ipcRenderer.invoke('passwort-liste'),
  passwortLoeschen: (id) => ipcRenderer.invoke('passwort-loeschen', id),
  passwortLeeren: () => ipcRenderer.invoke('passwort-leeren'),
  passwortFragen: (seite) => ipcRenderer.invoke('passwort-fragen', seite),
  passwortKopieren: (id) => ipcRenderer.invoke('passwort-kopieren', id),
  passwortDateiSichern: (kennwort, angaben) => ipcRenderer.invoke('passwort-datei-sichern', kennwort, angaben),
  passwortDateiWaehlen: () => ipcRenderer.invoke('passwort-datei-waehlen'),
  passwortDateiLaden: (kennwort) => ipcRenderer.invoke('passwort-datei-laden', kennwort),
  passwoerterOeffnen: () => ipcRenderer.invoke('passwoerter-oeffnen'),
};

if (START && location.href.startsWith(START)) {
  contextBridge.exposeInMainWorld('esApp', {
    fassung: wert('es-fassung'),
    geraet: decodeURIComponent(wert('es-geraet')),
    ...(wert('es-mac') === '1' ? NUR_MAC : {}),
    beiNeuemTab: (f) => { ipcRenderer.on('neuer-tab', (_e, d) => f(d)); },
    beiEinbetten: (f) => { ipcRenderer.on('einbetten', (_e, d) => f(d)); },
    deskZeigen: (desk) => ipcRenderer.invoke('desk-zeigen', desk),
    beiAnmeldung: (f) => { ipcRenderer.on('anmeldung', (_e, d) => f(d)); },
    einsetzen: (id, art) => ipcRenderer.invoke('einsetzen', id, art),
    beiAngaben: (f) => { ipcRenderer.on('angaben-zeigen', () => f()); },
    angabenListe: () => ipcRenderer.invoke('angaben-liste'),
    angabenSichern: (satz) => ipcRenderer.invoke('angaben-sichern', satz),
    angabenLoeschen: (id) => ipcRenderer.invoke('angaben-loeschen', id),
    angabenAnbieten: (seite) => ipcRenderer.invoke('angaben-anbieten', seite),
    angabenLeeren: () => ipcRenderer.invoke('angaben-leeren'),
    abmelden: () => ipcRenderer.invoke('abmelden'),
    sicherungen: () => ipcRenderer.invoke('sicherungen'),
    sicherungBeginnen: () => ipcRenderer.invoke('sicherung-beginnen'),
    sicherungTeil: (id, teil) => ipcRenderer.invoke('sicherung-teil', id, teil),
    sicherungFertig: (id) => ipcRenderer.invoke('sicherung-fertig', id),
    sicherungAbbrechen: (id) => ipcRenderer.invoke('sicherung-abbrechen', id),
    sicherungenZeigen: () => ipcRenderer.invoke('sicherungen-zeigen'),
  });
}
