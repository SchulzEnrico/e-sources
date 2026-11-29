# Übergabe V190 → V191 E-Sources

Stand: 29.11.2026 · Chat V190 · Nächster Chat: **V191 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V191 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V190“**, **„Gebaut V189“**, **F-250**, **F-148**, **F-237**, **F-248**, **F-249**, **F-206**, **F-105**, **F-90**, **F-246**, **F-247**, **F-154**, **F-245**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs bis V188 wie in `V189_Uebergabe_E-Sources.md` (Links, Slugs, Tab- und Body-Ids) – nur auf neue Kommentare prüfen. **Neu in V190, beide entschieden:** **V190 Eisenhower** https://claude.ai/artifact/MRJ6rZLzHJPvPfeTkNv86H (Doc-Slug `a55b299a-1a80-47f7-8101-3ad42e3378a6`, Tab `26efdaf9-6bd6`, Body-Knoten `660301ec-3b34`) und **V190 Task-Desk-Layouts** https://claude.ai/artifact/XXtV9eKqig4e8u9XegsVsN (Doc-Slug `f74233ad-1ffe-4b5c-9ad3-05d154458a39`, Tab `1560bc27-bae1`, Body-Knoten `9921deb9-d074`). Abfrage: Docs `query` mit `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, `payload {under: {object: file, id: <Tab-Id>}}`. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V191 (ohne Rückfrage, Doc V190 Task-Desk-Layouts L1–L6):** Task Desk wie der Note Desk – Aufgaben-Pads (`Pad.tasks`) gekachelt im Teilungsbaum (Kanten ziehen, Rad „Ansicht“, „Gleich verteilen“ Alt/⌥+G), eigene **Aufgaben-Layouts** im Cockpit „Layouts“ (mitgeliefert „Fokus“: Kanban groß, To-do schmal; „Wochenplanung“: To-do, Eisenhower, Kanban), Leiste „Alle Aufgaben“ schmal oben, Übersicht der Sheets ins Cockpit „Aufgaben“, **Main Stage** wie im Source Desk (Portal/Dokument/Notiz), **zwei Docks rechts untereinander** (eigene gedockte Pads und die des anderen Bereichs, Enrico 11:56). Im Hauptbaustein steckt der Note-Desk-Baum an ~50 Stellen (`notesMode`, `allPads`, `noteSync`, `noteTree`, `noteKey`, `NT.noteTreeOf`, `evenNotes`, `notesView`) – am besten `tileMode = notesMode || tasksMode` und `tilePads` einführen, Baum-Schlüssel `tasks:<linesKey>`, Aufgaben-Layouts als eigene Liste wie `notesLayouts.ts` (Dateiformat 16). **Danach die D1-Reste** (F-148): Dokument als Tab im Portal und Reiter im Pad (W8), Ziehen auf Pad/Notiz, Verweis an offener Notiz bzw. am Vorgang (W2/W8), Anhang „doc“ in der Notiz anklickbar, Filter „Dokumente“ im Cockpit „Notizen“ (W13); dann **D3** (Formatieren, Formeln neu rechnen – wird es knapp, nach der Testphase). **Alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) und `npm audit` erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nur in leeren Ansichten (neu V190, siehe unten)**, NF-08, F-231, **neue Zeichen im Code immer mit U+FE0E**, **Eisenhower nur persönlich (V190)**, **Gesamtkonzept des Designs und Accessibility immer mitdenken (Enrico 11:59)**. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V190_…`, kleine Punkte aus `V74_`–`V190_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein; Summary, Description und Begrüßungstext immer vollständig im Chat. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/). **Chat-Platz:** `tabs.create` druckt einen großen Snapshot – nur einmal öffnen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **54** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V190: **949** grün (**54** `*.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht – tsc genügt. Der Test-Ersatz (`vitest-ersatz.js`) kennt kein `expect(…).rejects` – mit `.then(() => '', (e) => e.message)` prüfen.

**PDF eines Docs ablegen:** Markdown in den Container (`/mnt/user-data/outputs/…md`) → `device_commit_files` nach `Projects/Claude outputs/` → `pandoc x.md -o $HOME/x.docx` → `cd $HOME && soffice --headless --convert-to pdf x.docx` → `docs/Arbeitspakete/`.

**Löschen:** In V190 hat Enrico Löschen in `~/Projects` freigegeben (nur für diesen Chat); gelöscht wurden `V187_doc.md`, `V188_doc.md`. In `Projects/Claude outputs` liegen weiter `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`–`v177/` (nicht ausdrücklich freigegeben) sowie die Vorlagen `V190_Eisenhower_persoenlich.md`, `V190_TaskDesk_Layouts.md`.

**Eisenhower nur persönlich (ab V190, Doc V190, Option B):** `Sh.isProjectMatrix(v)` = Besitzer „Projekt“ → **Priorisierung der Projektaufgaben** (Name `Sh.prioName(projekt)`), gehört nur ins Projekt (Formular 15.2 heißt „Darstellung von Projektaufgaben in einer Eisenhower-Matrix“, Knopf „+ Priorisierung“, Bild-Unterschrift weiter „Abbildung: Eisenhower-Matrix – …“). `isTaskSheet` (taskDesk.ts) schließt sie aus → nicht in Task Desk, Cockpit „Aufgaben“, „Alle Aufgaben“; in der Suche Art `view` (Chip „Notizen“). Persönliche Matrizen sammeln nie Vorgänge (`matrixOf`), „Aus To-do-Liste übernehmen …“ im Kopf (`Sh.todoCandidates`, `Sh.takeIntoMatrix`, Aktionen `matrixTake`, `matrixIds`). `eisenMaps` (Abbilden) entfällt; `Fk.personalMatrices` beim Laden (in `ensureMatrices`) benennt alte Projekt-Matrizen um, nimmt Vorgänge aus persönlichen Matrizen und löscht `eisenMaps`. Test `eisenPersonal.test.ts`.

**ES-Zeichen (ab V190, global, Enrico 11:37, Antwort „Nur Einträge zählen“):** `FreeMark` misst nicht mehr – `<span class="esmark esmark--bg">`, groß in der Mitte der Ansicht, nur solange sie **keine Einträge** hat (leere Felder/Spalten zählen nicht). Wer es einsetzt, entscheidet über Leere: Pad (`sheetEmpty`; Eisenhower über `Sh.matrixEntries(…, 'all')`), Notizblock (`!notes.length`), Desk ohne Portale, Projektliste, Task Desk ohne Sheets (`.tdk.is-empty`). `FreeArea mark={false}` stellt nur noch die Leiste „Art · Vorhandenes“ in die freie Fläche.

**Dokumente D2 (ab V190):** `workspace/docEdit.ts` (rein, Test `docEdit.test.ts`): `editParagraph`, `saveDocx(bytes, WordEdit[])`, `parseInput` (deutsch), `cellXml`, `setCell`, `markRecalc`, `sheetNameProblem`, `renameInFormula`, `saveXlsx(bytes, CellEdit[], SheetRename[])`, `repack` (unveränderte Einträge roh). `officeXml.ts` merkt sich die Lage jedes Elements (`XNode.s`/`e`). `docxRead.ts`: `WPara.src`/`ed`/`fixed`, `docxMain`; `xlsxRead.ts`: `XSheet.part`, `Workbook.wbPart`, `xlsxMain`. `components/docSave.ts`: `saveInApp` (Fassung + Inhalt, Aktion `docSaved`), `saveOriginal` (File System Access, Zugang `StoredDoc.handle`), `openWithHandles` (Chrome/Edge „Dokument öffnen …“), `versionBlob`, `download`. `DocFile.saved`/`savedBy`/`ver` (`DocVer`, `DOC_VERSIONS` 10, `versionKey(id, at)` = Schlüssel im Gerätespeicher), `Dc.savedDoc`. `DocView` hat `dispatch`/`by` (vom `DocDialog`), Bearbeiten, „Speichern (n)“ Strg/⌘+S, „Verwerfen“, „Ins Original speichern“/„Als Datei sichern …“, „Fassungen (n)“, Meldung `.docv__msg` am Ort. Volltext: `workspace/docText.ts` (Zwischenspeicher nur auf dem Gerät, `textFrom`, `snippetOf`, `onDocText`), App liest beim Start/Speichern nach, `searchDocs(ws, q, docText)`.

**Pads je Bereich (ab V190, F-250):** `Pad.tasks` = im Task Desk geöffnet; `deskPadsOn(ws, desk, tasks)` schwebt nur im passenden Bereich, `dockedOn(ws, desk, tasks)` zeigt die des anderen Bereichs zusätzlich im Dock (unverändert gespeichert); `setTasksOnly`, Aktion `padTasks`; `dockPad(…, false)` auf ein Pad des anderen Bereichs löst die Markierung. Im App-Effekt `padSnap`: neu/angefasst im Task Desk → `tasks`, sonst → ohne. Neues Kanban aus dem Task Desk direkt per `newNoteHere('kanban')`.

**Kategorie am Design (ab V190, Enrico 11:56–12:05):** Pad mit **Notizblock vorn** = `.pad--notes` (Dock-Reiter `.dock__mono.is-notes`): eigene Flächenfarben aus `color-mix` (Thema + 30 % Schriftfarbe), im Pad werden `--neu-top`/`--neu-bottom` neu gesetzt (Knopf, Ring, Regler ziehen mit), `--muted` kräftiger, Eingabefelder dunkel abgesetzt (`--notes-field`), senkrechter Verlauf bis zur dunkleren Fußleiste. Aufgaben-Sheets behalten das alte Design. Nicht über den Akzent!

## Was in V190 passiert ist

1. Docs K14–V188 ohne neue Kommentare.
2. Eisenhower-Konflikt mit Report 13.2 → Doc V190 Eisenhower (11:20–11:27, Option B, E1–E7) → gebaut.
3. ES-Logo: 11:33 „hier kein Logo“, 11:37 global neu (Logo nur leer, groß in der Mitte), Frage „Nur Einträge zählen“ → gebaut.
4. D2 gebaut (Word/Excel bearbeiten, Fassungen, Original/Datei), Volltext in der Suche. Im Browser geprüft: Word einspielen, Absatz ändern, Speichern, Fassung, neu gelesen.
5. 11:44 Kanban im Task Desk ging nicht auf → direkt anlegen (geprüft).
6. 11:47–11:49 Layouts für Aufgaben-Pads mit Main Stage → Doc V190 Task-Desk-Layouts entschieden, Bau **V191** (zu tief für den Rest von V190).
7. 11:52 Aufgaben-Pads im Dock der anderen Bereiche → gebaut. 11:56 Kategorie am Design → nach 11:57/12:00/12:01/12:03/12:05: Notizblock-Pads hell mit Verlauf, Aufgaben wie bisher.
8. Lastenheft F-148 (◐ D2), F-237 (V190 umgebaut), neu **F-250** (◐), „Gebaut V190“; `APP_VERSION = 'V190'`; Live-Projekt V190 (218 F-Punkte, 154 fertig, 29 teilweise, 31 offen). PDFs `docs/Arbeitspakete/V190_Eisenhower_persoenlich.pdf`, `V190_TaskDesk_Layouts.pdf`.

## Offen

- **V191:** F-250 (Kacheln, Aufgaben-Layouts, Main Stage, zwei Docks), D1-Reste, dann D3. Termin Fr 04.12.
- **Glossar-Bild** „Task Desk“ fehlt (TermPic `modes` kennt nur drei Ansichten).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **F-90 Rest, Z21 als Regel, F-91 Team-Timer, Stundenzettel im Projekt-Cockpit** – wie V187.

## Prüfliste für Enrico (zusätzlich zu V77–V189, Testphase ab 07.12.)

- **Eisenhower:** persönliche Matrix ohne Vorgänge; „Aus To-do-Liste übernehmen …“ (gruppiert, Alle ankreuzen, Rückgängig am Ort); ColorGentlemen: „Priorisierung der Projektaufgaben – ColorGentlemen“ nur in 15.2/Inside/Bericht, nicht im Task Desk, nicht im Cockpit „Aufgaben“, in der Suche unter „Notizen“; im Pad Hinweis über der Priorisierung; „+ Priorisierung“ in 15.2.
- **ES-Logo:** groß in der Mitte jeder leeren Ansicht (leere Sheets jeder Art, Eingang, Notizblock, leerer Desk, Projektliste, Task Desk ohne Sheets), verschwindet mit dem ersten Eintrag; persönliche Matrix mit eingesammelten Notizen zeigt kein Logo.
- **Word bearbeiten:** Absätze, Überschriften, Listen, Tabellenzellen; Format bleibt; Absatz mit Bild gesperrt; Enter/⇧+Enter/Esc; „Speichern (n)“, Strg/⌘+S; danach in Word öffnen – Datei ohne Reparatur-Meldung.
- **Excel bearbeiten:** tippen, Enter/F2/Doppelklick, Tab, Esc, Entf; „1.234,5“, „12,5 %“, „99,90 €“, Datum, WAHR, „=SUMME(…)“, Apostroph; „Blatt umbenennen …“ (Formeln ziehen mit, Fehler am Ort); gemeinsame Formel geschützt; in Excel öffnen – rechnet neu, keine Reparatur-Meldung.
- **Fassungen:** „Fassungen (n)“, Wiederherstellen, Herunterladen, höchstens 10.
- **Original:** Chrome/Edge „Ins Original speichern“ (einmal erlauben, mit „Dokument öffnen …“ geöffnete Dateien ohne Ortswahl); Safari/iPad „Als Datei sichern …“.
- **Suche:** Dokument über Inhalt finden, Ausschnitt um den Treffer.
- **Task Desk:** „Neu › Kanban-Board“ legt das Board direkt an; Pads aus dem Task Desk liegen im Source/Project Desk im Dock und umgekehrt; „heraus“ holt sie in den Bereich.
- **Design:** Notizblock-Pads hell mit Verlauf bis zur dunkleren Fußleiste, Knopf und Regler passend, Platzhalter lesbar; Aufgaben-Pads unverändert; in hellen Themen und im Hochkontrast prüfen.

## Commit-Text V190 (e-sources)

**Summary:** `V190: Word und Excel bearbeiten mit Fassungen (F-148 D2), Eisenhower nur persönlich (F-237), ES-Logo nur in leeren Ansichten, Pads je Bereich mit Dock (F-250)`

**Description:**
```
- D2: Word-Absätze und Excel-Zellen/Blattnamen ändern, nur Geändertes ins Original-Paket, Fassungen (letzte 10), „Ins Original speichern“ (Chrome/Edge) bzw. „Als Datei sichern …“, Excel rechnet beim Öffnen neu
- Volltext der Dokumente in der Suche mit Ausschnitt (nur auf dem Gerät)
- Eisenhower-Matrix nur für persönliche Aufgaben, „Aus To-do-Liste übernehmen …“; Projektaufgaben als „Priorisierung der Projektaufgaben“ nur in 15.2; Umstellung beim Laden
- ES-Logo global: groß in der Mitte, solange eine Ansicht keine Einträge hat
- Task Desk: Pads je Bereich, die des anderen Bereichs im Dock; neues Kanban direkt; Notizblock-Pads mit hellerer Fläche und Verlauf
- Docs „V190 – Eisenhower-Matrix nur für persönliche Aufgaben“ und „V190 – Layouts für die Aufgaben-Pads im Task Desk“ (PDF in docs/Arbeitspakete)
- Hilfe, Tour, Handbuch (Kap. 2, 5, 7.1, 14), Lastenheft (F-148, F-237, F-250, „Gebaut V190“), APP_VERSION V190, Live-Projekt V190, Tests 949, Übergabe V190

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7bvsEUZ5HJAhGXc3n
```
