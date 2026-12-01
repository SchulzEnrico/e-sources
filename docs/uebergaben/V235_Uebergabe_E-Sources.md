# Übergabe V235 → V236 E-Sources

Stand: 01.12.2026 · Chat V235 · Nächster Chat: **V236 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V236 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V235“**, **F-258**, **F-256**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V235: neueste Kommentare vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE … V189_* … V234_*`, V235 hat kein neues Doc); es reichen die UUIDs – die Kurz-Kennungen sind dieselben Docs. Abfrage je Doc `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V236: NF-04 Schritt 3 weiter** (Doc V231). Fertig englisch (47 Gruppen in `lang.test.ts` › `done`), neu in V235: EXPLAIN_TEXT komplett, ganze Library (LIB, SOURCE_FORM, ORIGIN, BULK, LINK_CHECK, SOURCE_OPEN, SOURCE_SUGGEST, CATEGORY, CATEGORY_ICON_LABEL, IMPORT_BM, SORT_HELP, SORT_OWN), PAUSE, PORTAL_SHOW, RELOAD, OVERFLOW, ZOOM. **Weiter:** Portal-Rest STAGE (69), ARRANGE (14 – setzt Satzteile `sideAt`/`sideEdge` woanders zusammen, Verwendung erst ansehen), feste Texte in `PanelFrame.tsx` (Portal-Kopf: „Portal schließen“, „Zurück“, „Vor“, „Neu laden“, „Startseite“, „Adresse“ … – **Achtung:** `[aria-label="Adresse"]` wird in App.tsx 3242 und tour.ts 76/799 gesucht, `[aria-label="Portal-Optionen"]` in App.tsx 5932 und tour.ts 489/623 → vorher auf Klasse/`data-` umstellen), `StackBar.tsx`, `Launcher.tsx` → dann FOOT 52, SHEET 47, DRAFT 19, DUE 12, TAG 28, STAR 11 → Layouts (DESK_LAYOUT 122 – darin auch Cockpit „Library“: `modeSourcesOn`, `sourcesEmpty` …, NOTES_LAYOUT 44, TASK_LAYOUT 44, CASE 56) → INK, VOICE, AUDIO, NOTE_DOCS, DOC 176, KIT 175, Rest TERMS. Lücken zählen: `cp $HOME/miss.js $HOME/vt2/out/ && cd $HOME/vt2/out && NODE_PATH=$HOME/vt2/node_modules node miss.js STAGE_TEXT ARRANGE_TEXT …` (Skript in `V233_Uebergabe_E-Sources.md`; `run.sh` vorher einmal laufen lassen). Feste Texte finden: kleines Scan-Skript (Strings mit Umlaut/Leerzeichen in `title=`, `aria-label=`, `placeholder=`, JSX-Text) plus `grep -nE "^\s+[A-ZÄÖÜ][a-zäöüß]+( [a-zäöüß]+)*\s*$"` für Text auf eigener Zeile. **Feste Texte wandern nach `terms.ts` (deutscher Wortlaut unverändert), dann Englisch in `terms.en.ts`; fertige Gruppen in `lang.test.ts` unter `done`.** Vor dem Anlegen einer EN-Gruppe `grep -n "^  <GRUPPE>" terms.en.ts` – es gibt Teilblöcke (V235: PAUSE_TEXT doppelt → tsc-Fehler). Danach Schritt 4 (Project Desk) und 5 (Hilfe, Touren, Glossar, Datum/Wochentag an der Uhr – „Dienstag, 1. Dezember“ steht im EN-Aria-Label noch deutsch, `placeText`/`arrangeText` in `focus.ts`).
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V234: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Im eingebauten Browser ist das Fenster schmal – für Kopfleisten-Räder `page.setViewportSize({width: 1700, height: 950})`, danach `null`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17 – in einer neuen VM: `sed -n 11,17p …V157… > setup.sh && bash setup.sh`, dann `miss.js` aus V233 anlegen). Tests V235: **1268** grün (**91** `*.test.ts`, neu `blankDoc.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V235 geschah

1. **Docs geprüft** (in V234 ausgefallen): Doc V218 weiter ohne Antwort und ohne Kommentare; alle übrigen Docs ohne neue Kommentare (neueste vom 29.11.).
2. **NF-04 Schritt 3 weiter:** alle 46 Erklärungen des Erklär-Modus englisch; die ganze Library englisch – feste Texte aus `Bookmarks.tsx` (Liste und Formular), `ImportBookmarks.tsx`, `SortHelp.tsx` und die Herkunftszeile (`bookmarks.ts`) nach `terms.ts` (neue Gruppen `SOURCE_FORM_TEXT`, `IMPORT_BM_TEXT`, `SORT_HELP_TEXT`, `LIB_TEXT` erweitert, `ORIGIN_TEXT.head/folder`), deutscher Wortlaut unverändert. Dazu englisch: Pausieren, Zeichennamen der Kategorien, leerer Tab („Zeigen“), Automatisch neu laden, Überlauf der Leisten, Zoom. Selektor „Kopf der Ansicht“ in `ProjectForms.tsx` sprachunabhängig.
3. **F-258 Neues Dokument anlegen** (Enrico 14:48 „kann ich noch gar keine Dokumente Text und Sheet anlegen?“, 14:55 „einfach ein leeres Dokument hinter packen“): New › Doc › „Neues Text-Dokument“ (.docx) und „Neue Tabelle“ (.xlsx). `workspace/blankDoc.ts` erzeugt kleinste gültige Office-Dateien; das Dokument heißt „Neues Dokument“/„Neue Tabelle“ (sonst mit Zahl), öffnet gleich im Bearbeiten, Fokus im ersten Absatz bzw. auf A1; das Excel-Raster zeigt beim Bearbeiten immer mindestens 20 Zeilen × A–H. Im Browser geprüft (anlegen, schreiben, Formel =2*21 → 42, entfernen), keine Fehler.
4. Hilfe `docs`, Handbuch Kap. 4 und 11 + Änderungsverzeichnis V235, Lastenheft F-258, NF-04 und „Gebaut V235“, APP_VERSION V235, Live-Projekt V235 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` auf 222.

## Offen

- **V236:** NF-04 Schritt 3 weiter (Liste oben), dann Schritte 4–5 aus Doc V231.
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü, New › Doc).
- Beobachtet beim Test: Rad „New – Inhalt“ stand auf „Doc“, Enter öffnete die Seite „Task“ (nach Pfeiltasten) – prüfen, ob Enter die zuletzt gemeldete Stellung nimmt.
- F-258 später möglich: Vorlagen (Brief, Kostenliste), Ablage in iCloud.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V234, ab 07.12.)

- New › Doc › „Neues Text-Dokument“: weiße Seite, Cursor im ersten Absatz, schreiben, „Speichern“; „Als Datei sichern …“ bzw. „Ins Original speichern“ – Datei in Word/Pages öffnen.
- New › Doc › „Neue Tabelle“: Raster 20 Zeilen × A–H, Cursor auf A1, Zahlen und Formeln (=SUMME(A1:A3)), speichern, in Excel/Numbers öffnen. Zweimal anlegen → „Neues Dokument 2“.
- Auf English (Design anpassen › Sprache): Library ganz englisch (Liste, Formular, Kategorien, Mehrfachauswahl, Erreichbarkeit, Lesezeichen-Import, Sortierhilfe), Erklär-Modus mit englischen Erklärungen, leerer Tab, Zoom, Neu laden.
- Auf Deutsch: Library und alles andere genau wie vorher.

## Commit-Text V235 (e-sources)

**Summary:** `V235: Neues Dokument anlegen (Text/Tabelle), NF-04 Library und Erklär-Modus englisch`

**Description:**
```
- F-258 Neues Dokument anlegen: New › Doc › „Neues Text-Dokument“ (.docx) und „Neue Tabelle“ (.xlsx) – leere Datei, öffnet gleich im Bearbeiten (Fokus im ersten Absatz bzw. A1); Excel-Raster beim Bearbeiten mindestens 20 Zeilen × A–H (blankDoc.ts, 3 Tests)
- NF-04: alle 46 Erklärungen des Erklär-Modus englisch
- NF-04: Library ganz englisch – feste Texte aus Bookmarks.tsx, ImportBookmarks.tsx, SortHelp.tsx und der Herkunftszeile nach terms.ts (SOURCE_FORM_TEXT, IMPORT_BM_TEXT, SORT_HELP_TEXT), deutscher Wortlaut unverändert
- NF-04 englisch außerdem: Pausieren, Kategorie-Zeichen, leerer Tab, Automatisch neu laden, Überlauf der Leisten, Zoom – 47 Gruppen ohne Lücken
- Selektor „Kopf der Ansicht“ in ProjectForms.tsx sprachunabhängig
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1268 grün (91 Dateien), tsc sauber
- Hilfe, Handbuch Kap. 4/11, Lastenheft F-258, NF-04 und „Gebaut V235“, Live-Projekt V235, Übergabe V235

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6qSgh5obWNNgoQe2Q
```
