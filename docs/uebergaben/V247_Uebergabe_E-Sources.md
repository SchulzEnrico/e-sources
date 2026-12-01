# Übergabe V247 → V248 E-Sources

Stand: 01.12.2026 · Chat V247 · Nächster Chat: **V248 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V248 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V247), **F-265**, **F-266**, **„Gebaut V247“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann alle per `query` ohne `payload`) – **30 Docs**: Kennungen wie V243 plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und neu Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683` (F-265, Enrico hat im Chat geantwortet, Spalte ausgefüllt). Stand V247: neueste Kommentare vom 29.11., alle verarbeitet; Doc V218 ohne Antwort.
>
> **Erst Enricos Rückmeldung zum Bericht abwarten bzw. einarbeiten** (Termin Fr 04.12.): Er wollte den Bericht neu öffnen. Offen ist seine Antwort, mit welchem Browser er als PDF sichert – im Browser-Abbild gibt es keine Leerseite mehr; falls beim **Drucken/PDF** noch leere Seiten auftauchen, liegt es am Druck (Safari/Chrome) und nicht am Seiten-Vorlauf.
>
> **Dann F-260 Schritt 3** (Ziehen und Übernehmen zwischen den Seiten mit den Funktionen aus `projectCopy.ts`/`projectCopyForms.ts`: Vorgang/PSP-Zweig, Formularzeile, ganzes Formular/Kapiteltext, Steckbrief-Felder, Entscheidung, Kanban-Aufbau, Dokument, Einsatz, Layout; ohne Maus Alt/⌥+Umschalt+C „In anderes Projekt übernehmen …“ und ⋮ je Zeile, Meldung und Rückgängig am Ort; Bearbeiten-Sperre bei abgeschlossenen Projekten ZP8), danach **Schritt 4 Vergleichen** (Koppeln, Rad „Vergleich“). **Nicht nach einem neuen Wunsch fragen.**
>
> **Bericht im Browser prüfen:** Skript `$HOME/rep/mk.js` wie unten (jetzt **mit QR-Codes und Logo** wie in der App – ohne sie fehlten die Fehlerfälle von Enrico), Test-Gerüst kompilieren, dann `cd web && NODE_PATH=$HOME/vt2/node_modules:$PWD/node_modules node $HOME/rep/mk.js $PWD/public/_check/report.html`, im eingebauten Browser `http://localhost:2910/_check/report.html` – **der Bericht-Tab muss vorn sein** (`browser.tabs.switch`), sonst läuft Paged.js nicht; warten auf `document.documentElement.dataset.paged === 'fertig'`. Messen: Abschnitte über mehrere Seiten (`section[data-ref]` je Seite), Seiten mit wenig Text, Überlauf.
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17. `run.sh` mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="printBands gpm"`. PDF eines Docs: Markdown → `pandoc x.md -o x.docx` → `soffice --headless --convert-to pdf x.docx`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser:** eingebauter Browser, `?test=voll&lang=de`, 1440 × 900, am Ende `setViewportSize(null)`. Im Testmodus sind nach dem Neuladen keine Projekte da: „Beispiel ColorGentlemen“ und „Live-Projekt E-Sources“ anklicken. Rad „Seiten im Project Desk“ schaltet erst nach kurzer Pause um (Wartezeit ~1 s). `Alt+s` (nicht `Alt+KeyS`) im Browser-Werkzeug. Am Ende `localStorage.removeItem('es.projectSplit')`.
>
> Sonst wie V243: F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V247:** **1305** grün (**95** `*.test.ts`, neu `printBands.test.ts`), `npx tsc --noEmit -p .` sauber.

**Skript `$HOME/rep/mk.js`:**

```
const out = process.env.HOME + '/vt2/out/';
const W = require(out + 'workspace.js'), Lv = require(out + 'liveProject.js'), Rp = require(out + 'gpmReport.js');
const ws = Lv.refreshLiveProject(W.defaultWorkspace(), Date.parse('2026-12-01T18:00:00Z'));
const logo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const html = Rp.reportHtml(ws, 'pj-es', { day: '2026-12-01', version: 'V247', base: 'http://localhost:2910/', pics: new Map([['es-logo', logo]]), paged: process.argv[3] === 'flat' ? undefined : '/node_modules/pagedjs/dist/paged.polyfill.js' });
require('fs').writeFileSync(process.argv[2], html);
console.log('ok', html.length);
```

## Was in V247 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort, alle übrigen 28 Docs ohne neue Kommentare.
2. **F-265 Kopf- und Fußzeile:** Entscheidungs-Doc V247 (https://claude.ai/artifact/XkRVZrZ4KHJgUcgFEYmPBx, PDF `docs/Arbeitspakete/V247_Kopf-Fusszeile.pdf`), Enrico 19:51 „anpassbar, änderbar, entfernbar – nach deinen Vorschlägen“. Gebaut: sechs Felder mit Platzhaltern in der Layout-Vorlage (`printBands`, `fillBand`, `bandsOf`, `bandsCss`, `BandsRule`), Deckblatt ohne Kopf/Fuß (`printCover`), alte Häkchen umgerechnet. Im Browser: Ändern, ✕ Leeren, Platzhalter einfügen, Meldungen am Feld.
3. **F-266 fertig:** Enrico 19:56 (Steckbrief allein, kurze Abschnitte nie geteilt, Leerseiten) und 20:20 (Leerseite vor dem Deckblatt, Seite 5 nur QR-Code – kam aus dem ersten Stand des Vorlaufs: Logo und schwebende QR-Codes wurden mitgezählt). Gebaut: Seiten-Vorlauf `KEEP_SCRIPT` (`esKeep`, `esDropBlank`), Steckbrief allein, Ergänzungen als Block, Grafik-Teile 215 mm, Auslastungsdiagramm `loadGroups`, Organigramm größer. Geprüft mit QR-Codes und Logo: 56 Seiten, keine Leerseite, kein kurzer Abschnitt geteilt, kein Überlauf.
4. **F-260 Schritt 2:** Rad „Seiten“, zweite Seite mit ✕, Rad „Projekt“, Rad „Ansicht“, eigene Suchleiste (Alt/⌥+S je aktiver Seite), ⇄, ziehbare Kante, Hinweise Filter/Schloss, Meldungen an der Seite. Im Browser geprüft (1440 und 1100 px).
5. APP_VERSION V247, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260, F-265, F-266, „Gebaut V247“, Live-Projekt V247 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen), `gpm.test.ts` unverändert 230.

## Offen

- **Enrico:** Rückmeldung zum Bericht; Frage nach dem Browser beim PDF-Sichern (falls Druck-Leerseiten bleiben).
- **V248:** F-260 Schritt 3–4; Hilfe, Erklär-Katalog (F-256) und Tour für Rad „Seiten“, zweite Seite und Kopf-/Fußzeilen-Felder (Englisch der Texte ist da); Erklär-Katalog Gantt/PSP, Library, Cockpit.
- **Frage an Enrico (aus V243):** Spruch „Bereit, wenn du es bist.“ – Original auf „Ready when you are.“ ändern? Nur mit seinem Ja.
- Nach dem 04.12. / ab 07.12. wie V243.

## Prüfliste für Enrico (zusätzlich zu V77–V246, ab 07.12.)

- **Projektbericht:** keine leere Seite (auch nicht vor dem Deckblatt), keine Seite nur mit QR-Code; Steckbrief allein auf einer Seite, Ergänzungen nach ICB4 als Block; kein kurzer Abschnitt (Phasenplan, Meilensteine, Organigramm …) auf zwei Seiten; Auslastungsdiagramm mit höchstens 12 Teilaufgaben; Organigramm groß genug; beim PDF-Sichern dieselbe Seitenzahl wie im Browser.
- **Kopf- und Fußzeile:** Layout-Vorlage › Kopf- und Fußzeile im Druck – Feld ändern, mit ✕ leeren, Platzhalter einfügen; Bericht neu öffnen und prüfen; „↺ Vorgabe“.
- **Zwei Projekte:** Rad „Seiten“ auf „2 nebeneinander“; rechts anderes Projekt und andere Ansicht wählen; Suche rechts öffnet Treffer rechts; Alt/⌥+S je Seite; ⇄; Kante ziehen; Fenster schmaler als 1280 px → übereinander.

## Commit-Text V247 (e-sources)

**Summary:** `V247: Kopf- und Fußzeile im Bericht anpassbar (F-265), Bericht ohne geteilte Abschnitte und Leerseiten (F-266), zweite Seite im Project Desk (F-260 Schritt 2)`

**Description:**
```
- F-265 (Enrico 19:51, Entscheidungs-Doc V247): sechs Felder für Kopf- und Fußzeile mit Platzhaltern ({Projektnummer}, {Projekt}, {Auftraggeber}, {Projektleitung}, {Vorlage}, {Stand}, {Version}, {Seite}, {Seiten}, {Logo}) in der Layout-Vorlage – änderbar, leerbar, Vorschau, Vorgabe wie bisher; Deckblatt ohne Kopf/Fuß; alte Häkchen umgerechnet
- F-266 (Enrico 19:56, 20:20): Seiten-Vorlauf vor Paged.js – kurze Abschnitte nie geteilt, Überschrift beim Inhalt, Steckbrief allein, Ergänzungen nach ICB4 als Block, leere Seiten entfernt (auch vor dem Deckblatt und nur mit QR-Code); Auslastungsdiagramm nach Teilaufgaben (höchstens 12), Organigramm größer
- F-260 Schritt 2: Rad „Seiten“ (1 · 2 nebeneinander · 2 übereinander), zweite Seite mit eigenem Projekt, eigener Ansicht und eigener Suchleiste, Alt/⌥+S je Seite, ⇄ tauschen, ziehbare Kante, Meldungen an der Seite
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1305 grün (95 Dateien, neu printBands.test.ts), tsc sauber
- Handbuch, Lastenheft F-260, F-265, F-266 und „Gebaut V247“, APP_VERSION V247, Live-Projekt V247, Übergabe V247

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q58hiCM3Yuj2GwgJVa
```
