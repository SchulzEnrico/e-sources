# Übergabe V204 → V205 E-Sources

Stand: 30.11.2026 · Chat V204 · Nächster Chat: **V205 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V205 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V204“**, **„Gebaut V203“**, **F-148**, **F-232** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…` – nur auf neue Kommentare prüfen, in V204 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V205:** (1) das neue Formular **„0 Deckblatt“** im Browser prüfen (Testmodus, Beispielprojekt ColorGentlemen: Project Desk › Formulare › Deckblatt; Felder ändern, Titelbild über „Bild einfügen …“; die Ansicht am Bildschirm wie ein Blatt Papier nach Seite 1 des Reports anordnen – Logo oben, Titel, Untertitel mit Linie, Bild in der Mitte, Angaben unten links; F-232 „Dokumente wie im Report“), (2) dann Enrico fragen bzw. ohne ihn: Durchgang **„Gesamtkonzept Design + Accessibility“** (Tab-Reihenfolge, Fokusringe, Kontraste, Beschriftungen in allen Desks im Testmodus). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe** (Enrico 07:46: „Du sappelst schon wieder auf Englisch“). Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V204: **1054** grün (**66** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Der Test-Ersatz `docs/uebergaben/vitest-ersatz.js` kann jetzt auch `toBeCloseTo`. Achtung: `run.sh` zeigt je Datei nur die letzten 3 Zeilen – bei „n rot“ die Datei einzeln laufen lassen (`node $HOME/vt2/out/<name>.test.js | grep -A1 FAIL`).

**Docs:** K14–V202 ohne neue Kommentare. In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V204 ohne neues Doc).

**Neues Paket:** `@formulajs/formulajs` 4.6.1 (MIT, mit `jstat`, `bessel`) – Enrico hat es 07:38 installiert (`package.json`, `package-lock.json` geändert). Paket-Installationen gehen aus der VM nicht (Paketquelle gesperrt) – Enrico macht sie im Terminal, ein Schritt nach dem anderen. npm meldete danach 3 Schwachstellen (1 mittel, 2 kritisch) – prüfen mit `npm audit` ab 07.12. (vermutlich aus älteren Paketen wie core-js 2).

**Browser-Hinweise V204 (zusätzlich zu V198–V203):**
- Dokument einspielen wie V189/V194 (Base64 per `DataTransfer` an `input[type=file][accept*=".docx"]`). Testdateien baut `$HOME/vt2/mk.js` (nach `vt2` neu anlegen: kleines Node-Skript mit `out/zipRead.js`). Nach dem Schließen eines Dokument-Fensters braucht ein zweites Einspielen manchmal einen zweiten Versuch.
- Excel: im Bearbeiten wird nur eine Spalte rechts der Auswahl gezeichnet – neue Spalte D über C2 + Pfeil rechts erreichen, dann Formelzeile `.docx__fxin` füllen und Enter.
- Räder (`ModeWheel`) übernehmen eine Drehung per Taste erst nach dem Einrasten – im Browser-Werkzeug dauert das bis 2 s; erst danach weiterklicken, sonst gilt die Änderung für die neue Auswahl. **Ids der Rad-Optionen nicht rein aus Ziffern** („0“, „1“ …) – damit übernahm das Rad nichts; daher `h0`–`h3`.

## Technik V204

- **Formeln** `workspace/formula.ts`: deutsche Namen mit Umlauten (Tokenizer), Bereiche mit Breite (`Cells.w`), eigene Funktionen (`OWN`, gut 60), `critTest`, `findIn`, Datum als Excel-Seriennummer (`serialOf`, `ymdOf`, 1900-System), `textFormatCode`, `isDateFormula`, `DATE_FUNCTIONS`, `recalc(…, { now, fmt })`; rund 90 weitere deutsche Namen (STABW, RMZ, RÖMISCH, SCHIEFE …). **Bibliothek:** `registerFunctions`, `knownFunction`, `extraFn` (Bereiche als Zeilen, `null` → undefined, Fehler/`NaN`/Datum zurück in Excel-Art). `workspace/excelExtra.ts` meldet Formula.js an (ohne Datum/Zeit, ZEILE, SPALTE; alte Namen STDEV, VAR, MODE, RANK, PERCENTILE, QUARTILE, CONFIDENCE auf die Punkt-Namen), Import mit Nebenwirkung in `DocView.tsx`. Funktionen mit `_xlfn.` (WENNS, TEXTVERKETTEN, XVERWEIS …) kennt der Tokenizer noch nicht – sie behalten ihr Ergebnis aus der Datei.
- **bookCalc:** `formatNumber` für TEXT. **DocView:** Datumsformel in Zelle „Standard“ → `nf: 'date'` (nur solange automatisch, `autoDate`).
- **Excel-Format** `xlsxEdit.ts`: `CellFmt` mit `i`, `u`, `al` (`CELL_ALIGNS`), `fill` (`FILL_COLORS`); `styleWith` baut eine neue Schrift für b/i/u zusammen, `<alignment>` (andere Angaben bleiben), Füllung je Farbe einmal; `xlsxRead.ts` liest kursiv, unterstrichen, Ausrichtung, Füllung (`fillColorOf` liegt jetzt in `xlsxRead.ts`), leere gefüllte Zelle bleibt sichtbar. `docEdit.saveXlsx` speichert auch Formate ohne b/nf.
- **Word** `docFormat.ts`: `ParaFmt`, `PARA_ALIGNS`, Schritt `{ para }`, `paraFormat(src, { styleId, align })` (Schema-Reihenfolge `PPR_ORDER`); `docEdit.saveDocx` sucht die Vorlage „Überschrift n“ (`headingLevels` aus `docxRead.ts`, jetzt exportiert), legt sonst `heading n` an, notfalls `styles.xml` mit Verweis und Inhaltstyp. DocView: `lookOf`, `edit.look`, `edit.para`; Räder „Absatz“ und „Ausrichtung“ in `WordTools`; Feld zeigt die Ausrichtung.
- **Deckblatt** (F-232): `FIELDS.charter` + `coverSub`, `coverPic` (long, Medien), `author`, `basis`, `submitted`; `COVER_KEYS`; Formular `{ id: 'cover', chapter: '0', name: 'Deckblatt' }` vor 2.1 (2.1 ohne diese Felder); `gpm.ts` `CHARTER_TEXT` + Datum `submitted`; `types.ts` `ProjectCharter`. `gpmReport.ts`: `cover--own` (Logo, Titel, Untertitel, Bild, Angaben, QR), Deckblatt nicht im Inhaltsverzeichnis (`tocEntries` filtert) und nicht als Kapitel. Beispielprojekt mit den Angaben des Reports; Projekt „E-Sources“ mit Logo `es-img:es-logo` (`samplePics.ts`, ganzes Logo, helle Fassung) und Verfasser/Grundlage (eigene Änderungen bleiben).
- Texte: `DOC_TEXT` (fontSet, al…, fill…, level…, paraAlign…), Hilfe „Dokumente“ und „Formulare“, Handbuch Kap. 7 und 14, `APP_VERSION = 'V204'`.

## Was in V204 passiert ist

1. Docs K14–V202 ohne neue Kommentare.
2. Startfrage: Enrico wählte „D3“ – D3 war seit V194 fertig (Übergabe V203 irrte); Enrico 07:13 „D3 erweitern“.
3. Formeln (gut 60 eigene), Excel kursiv/unterstrichen/Ausrichtung/Füllfarbe, Word Absatz/Ausrichtung gebaut; im Browser geprüft (Testmodus): SVERWEIS, HEUTE()+14 als Datum, ZÄHLENWENN, NETTOARBEITSTAGE, TEXT, STABW, RMZ, RÖMISCH, GROSS2; B2:B3 kursiv, Mitte, Füllfarbe gespeichert und neu gelesen; Word Überschrift 1 und Mitte gespeichert und neu gelesen (auch ohne styles.xml); keine Konsolenfehler.
4. Enrico 07:14–07:23: Daten in iCloud? Auf dem Mac mit Chrome/Edge über einen iCloud-Drive-Ordner möglich, auf iPhone/iPad nur von Hand; Desktop-App würde es auf Mac/PC lösen. **Entscheidung:** iCloud-Ablage und Desktop-App nach dem 04.12., Doc dann („Das legen wir dann an, wenn es soweit ist“).
5. Enrico 07:30–07:35: alle Excel-Formeln? → Formula.js (MIT) ohne Doc eingebaut; HyperFormula wegen GPL nicht. Eigene Funktionen und Vorlagen in der Sammlung: später.
6. Enrico 07:41: ganzes E-Sources-Logo im Projekt „E-Sources“, bearbeitbares Deckblatt wie im Report → gebaut (Tests, noch nicht im Browser geprüft).
7. Lastenheft („Gebaut V204“, F-148), Handbuch, Hilfe, `APP_VERSION`, Live-Projekt V204 (218 F-Punkte, 164 fertig, 22 teilweise, 28 offen), Tests +20.

## Offen

- **Deckblatt im Browser prüfen** und am Bildschirm wie Seite 1 des Reports anordnen (siehe Startanweisung).
- Durchgang Design + Accessibility (vor 04.12., wenn Zeit).
- Formeln: `_xlfn.`-Funktionen (WENNS, TEXTVERKETTEN, XVERWEIS, MAXWENNS …) lesen und deutsch schreiben; eigene Funktionen (LAMBDA-artig) und Vorlagen in der Sammlung – später, Enrico fragen.
- **Nach 04.12.:** iCloud-Ablage (Ordner in Chrome/Edge) und Desktop-App (z. B. Tauri) – Entscheidungs-Doc dann.
- Heimat-Desk übernimmt einen anderswo gezogenen Anteil nur an derselben Seite (wie V202). F-91, F-211, F-19: an F-81. F-198/F-199: später.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `Projects/Claude outputs/v204-deck-01.png` (V204).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen nach der Installation), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V203, ab 07.12.)

- **Excel-Formeln:** `=SVERWEIS(…;FALSCH)`, `=SUMMEWENN(…)`, `=ZÄHLENWENN(…;"B*")`, `=HEUTE()+14` (zeigt Datum), `=NETTOARBEITSTAGE(…)`, `=TEXT(A1;"0,00 €")`, `=STABW(…)`, `=RMZ(…)` – Ergebnis wie in Excel; Datei in Excel öffnen und vergleichen.
- **Excel-Format:** Bereich wählen, Kursiv/Unterstrichen (Strg/⌘+I/U), Rad „Ausrichtung“, Rad „Füllfarbe“ – sofort sichtbar, nach Speichern in Excel gleich.
- **Word:** Absatz anklicken, Rad „Absatz“ › Überschrift 1–3, Rad „Ausrichtung“ – in Word als „Überschrift n“ bzw. ausgerichtet (auch im Inhaltsverzeichnis von Word).
- **Deckblatt:** Formular „0 Deckblatt“ ausfüllen (mit Titelbild) → „Bericht“: Deckblatt wie Seite 1 im Report, nicht im Inhaltsverzeichnis. Projekt „E-Sources“: ganzes Logo in Kopfzeile und Deckblatt.
- **Tastatur:** Räder per Pfeiltaste drehen – die Änderung gilt für die gewählte Zelle bzw. den Absatz.

## Commit-Text V204 (e-sources)

**Summary:** `V204: Excel-Formeln (gut 60 eigene + Formula.js), Excel-/Word-Format erweitert, Deckblatt wie im Report, E-Sources-Logo`

**Description:**
```
- F-148 D3 erweitert: SVERWEIS, WVERWEIS, VERGLEICH, INDEX, SUMMEWENN(S), ZÄHLENWENN(S), MITTELWERTWENN(S), Text-, IST-, Datums- und Zeitfunktionen selbst gerechnet; Datumsformel zeigt sich als Datum
- Weitere Excel-Funktionen über Formula.js (MIT, excelExtra.ts), rund 90 deutsche Namen; eigene Funktionen gehen vor
- Excel: kursiv, unterstrichen, Ausrichtung, Füllfarbe (lesen und speichern)
- Word: Absatz Standard/Überschrift 1–3 (Vorlage der Datei oder neu) und Ausrichtung
- F-232: Formular „0 Deckblatt“ wie Seite 1 im Report; der Bericht baut daraus das Deckblatt
- Projekt „E-Sources“ mit ganzem E-Sources-Logo, Verfasser und Grundlage
- Hilfe, Handbuch, Lastenheft („Gebaut V204“), APP_VERSION V204, Live-Projekt V204
- Tests 1054 (66 Dateien), Test-Ersatz mit toBeCloseTo, Übergabe V204

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6WqWDK9t7EQdtiv8S
```
