# Übergabe V265 → V266 E-Sources

Stand: 05.12.2026 · Chat V265 · Nächster Chat: **V266 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V266 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V265“**, **„Gebaut V264“**, **F-116** (jetzt ✓, Prüfung Enrico offen), **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V263_Uebergabe_E-Sources.md` (30 Docs per `query` mit `container: {kind: "project", id}` und `object: "utterance"`, ohne `payload`; Kennungen per `grep` wie in `V253_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286` und Doc V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`). Stand V265 (geprüft 05.12.): neueste Kommentare weiter vom 28./29.11. (Docs 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33), alle verarbeitet; die übrigen 25 ohne Kommentare.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt. Grundsatz: **jede Korrektur als allgemeine Regel**; **Lesbarkeit prüfen** (≥ 4,5 : 1) mit dem Kontrast-Messer. Enrico: **„wir bauen nach deinen Vorschlägen“** – Vorschläge ohne Rückfrage umsetzen.
>
> **Danach:** F-116 ist gebaut. Weiter mit den Resten unten („Offen“), dann dem nächsten offenen F-Punkt nach Lastenheft (Funktion vor Design). Neue Oberflächen gleich in allen 15 Darstellungen messen. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178` vor `npx tsc`, `timeout_ms: 180000`; Summe `grep -v "^== " | awk '{g+=$1; r+=$3} END {print g, r}'`. Der Test-Ersatz kennt **kein `expect.any`**. **Löschen im Projektordner ist gesperrt.** Dateien direkt per `device_bash` (Python-Anker) schreiben.
>
> **Browser (eingebauter Browser):** wie V264 (`browser_repl`, `http://localhost:2910/?test=voll&lang=de`, `setViewportSize({width:1440,height:900})`, am Ende `null`). `awSetup` wie V264, aber Desk-Auswahl per `d.getByLabel(/Space von Desk „Desk 2 \(Test\)“/).selectOption({label:'Geschäftlich · Arbeit'})` (ohne Häkchen Zeitplan). `messAlle(sels)` als `p.evaluate` mit Import `/scripts/kontrastMesser.js?v=…`, Schlüssel je Fehler „Selektor › Text Wert“, am Ende `darstellung('dark')`. Pad-Menü: Knopf **„Pad-Optionen“**; „Neue Notiz“ legt ein **neues** Pad an (das automatische leere Pad bleibt daneben). Project Desk: Rad Home + 2 × ArrowRight; Beispiel per Knopf „Beispiel „ColorGentlemen““. Testdaten gehen bei Änderungen an `App.tsx` verloren.
>
> Sonst wie V264: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V265:** **1403** grün (**110** `*.test.ts`, neu `caseTemplates.test.ts` mit 6, `afterWork.test.ts` jetzt 16), `npx tsc --noEmit -p .` sauber. **Dateiformat 19.**

## Was in V265 geschah

1. **Docs geprüft** (05.12.): alle 30 ohne neue Kommentare. Keine Rückmeldung von Enrico.
2. **F-116 Schritt 2 Rest – Ausblenden als allgemeine Regel:** `AW.shownWs` (gefilterte Arbeitsfläche) für alle lesenden Ansichten (Pads, Uhr, Task Desk, Cockpit, Project Desk, Pad im Vollbild), `wsSearch` für die zentrale Suche (ohne Portale/Desks aus Arbeit), `AW.keepHidden` für `replace`/`exchange`. Pad ruht, wenn alle Sheets ruhen. Hinweis am Ort auf leerem Desk mit „Jetzt arbeiten“ und „Neues Pad“. Desk-Wechsel wartet auf das Schließen eines Dialogs. Entscheidungen ruhender Projekte ruhen mit.
3. **Eigener Space einzelner Elemente:** `SpaceItem`/`SpacePage`/`SpaceMenu` in `PanelFrame.tsx`, `AW.spaceChoices`, `AW.offSpaceOfPad` – Portal-⋮, Pad-⋮ (Sheet), Kartenfenster, Dokument-Dialog (`DocDialog extra`), Project Desk.
4. **F-116 Schritt 3 Case-Vorlagen:** `workspace/caseTemplates.ts`, `deskLayouts.addLayoutWith`, Abschnitt „Case-Vorlagen“ + Knopf „Als Vorlage“ im Dialog „Spaces und Cases“ (`CasesDialog` bekommt `win`).
5. **Allgemeine Regeln:** `.help__run` nur in `.help__item` versteckt (vorher war „Jetzt arbeiten“ im ruhenden Portal unsichtbar); `.area.is-notes > .aw-deskhint` sichtbar.
6. Tour-Schritt `start.afterWork`, Begriffe `afterWorkTerm`/`workSpace` mit Beispielen, Hilfe `afterWork` erweitert (DE/EN), Texte `CASE_TPL_TEXT` (DE/EN). APP_VERSION V265, Handbuch Kap. 2 + 14, Lastenheft F-116 ✓ + „Gebaut V265“, Live-Projekt V265 (234 F-Punkte, 187 fertig, 17 teilweise, 26 offen).
7. **Gemessen ohne Befund in allen 15 Darstellungen:** Hinweis auf leerem Desk, Menüseite „Space“, ruhendes Portal, „Space: …“ im Project Desk und Kartenfenster, Abschnitt „Case-Vorlagen“ mit Inhalt und Meldung.

## Offen für V266

- **F-116 Kleinigkeiten:** Spaltenzähler im Kanban zählen im Feierabend ruhende Karten mit (`c.ids.length`); `padMoveSheet`/`padRestore` rechnen im Feierabend mit der sichtbaren Sheet-Liste; Feedback-Meldungen, Zeiterfassung und Personen mit Projektbezug werden noch nicht ausgeblendet; „Space: …“ im Dokument-Dialog noch nicht gemessen; Hinweis auf leerem Task Desk nicht im Browser geprüft. „Als Vorlage“ eines Cases ohne Layout meldet nur – später „Layout zuordnen …“ direkt anbieten.
- **Aus V260 weiter offen:** `ktag--plain` in erledigter Karte nur per Regel; Panel-eigene Akzentfarbe (`PanelFrame` tint) rechnet `--muted-chip`/`--accent-ink-chip` nicht neu.
- **Noch nicht gemessen:** Stechuhr bei laufender Zeit, Kalender in Wochenansicht, Notizen mit Erinnerung/Quelle/Dokument am Chip, andere Akzentfarben als Silber.
- **Fragen an Enrico (nur mit seiner Antwort):** Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ ändern?; Amiga-Signalrot fast weiß (`#fff2ef`) – reicht das?; erledigte Karten auf dunklem Silber – so lassen?

## Prüfliste für Enrico (zusätzlich zu V77–V264, ab 07.12.)

- **Feierabend in Listen:** Notiz bzw. Karte im ⋮ des Pads oder im Kartenfenster auf „Space: Geschäftlich“ stellen, Alt/⌥+Umschalt+F – Karte, Notiz, Erinnerung und Suchtreffer sind weg, „Arbeit“ holt sie zurück.
- **Leerer Desk:** ruhen alle Pads des Notes & Docs Desks, steht dort „Feierabend“ mit „Jetzt arbeiten“ und „Neues Pad“.
- **„Space: …“** im ⋮ eines Portals, im ⋮ eines Pads, im Kartenfenster, im Dokument und im Project Desk – Häkchen wandert, Menü bleibt offen.
- **Case-Vorlagen** (Suche „Spaces und Cases“, ganz unten): „Inhalt zeigen“ bei „Projektarbeit“, dann „Anlegen“ – Space „Geschäftlich“, Case, vier Portale, Gruppe „Tagesgeschäft“ hervorgehoben; „Rückgängig“ am Ort. Am Case „Als Vorlage“ – erscheint als eigene Vorlage.
