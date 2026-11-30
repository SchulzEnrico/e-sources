# Übergabe V206 → V207 E-Sources

Stand: 30.11.2026 · Chat V206 · Nächster Chat: **V207 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V207 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V206“**, **„Gebaut V205“**, **F-148**, **F-38**, **F-232** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…` – nur auf neue Kommentare prüfen, in V206 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V207 (Enrico fragen, sonst so):** weitere kleine ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten: F-38 Rest (Titel/Symbol beim Speichern vorschlagen), F-207 Anteil der Stage im Heimat-Desk (eher Doc nach 04.12., siehe Offen), Accessibility-Durchgang für Pads/Cockpit mit Tab-Reihenfolge (V206 fand im Rad einen versteckten Tab-Halt – gleiche Ursache an anderen scrollbaren Bereichen prüfen: `overflow: auto` ohne eigene Bedienung). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V206: **1064** grün (**67** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V202 ohne neue Kommentare (V188 und V181/V183/V184/V171: nur alte, beantwortete Fäden). In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V206 ohne neues Doc).

**Browser-Hinweise V206 (zusätzlich zu V198–V205):**
- `browser_repl`: Wird der erste Aufruf mit `let tab` abgebrochen, bleibt `tab` gesperrt – `browser.tabs.switch(id)` gibt einen Tab ohne großen Schnappschuss zurück.
- Excel-Testdatei ohne Datei: in der VM mit Python `zipfile` bauen (Content_Types, rels, workbook, sheet mit `<f>_xlfn.…</f><v>…</v>`), Base64 → im Seitenskript `File` + `DataTransfer` an `input[type=file][accept*=".docx"]`.
- Zellen im Bearbeiten: `keyboard.type` kommt nicht an (kein Tastenereignis) – Wert über das Feld der Formelzeile (`fill` + Enter) setzen.
- Library im Testmodus ist leer: „Diese Source speichern“, im Editor Kategorie „Ohne Kategorie“ wählen (sonst „Neue Kategorie“ ohne Namen). Für „nicht erreichbar“ eine `.invalid`-Adresse eintragen.
- Echter Tastaturfokus für `:focus-visible`: Element davor fokussieren, dann `Tab`.

## Technik V206

- **Formeln** (`workspace/formula.ts`): Token `fn` mit `pre` (`_xlfn.`/`_xlws.`), neues Token `name` (Name ohne Klammer) und Knoten `{ k: 'name' }` (→ #NAME?, `canCalc` false). `FN` um neuere deutsche Namen erweitert; `XLFN`, `XLWS`, `filePrefix(name)`; `toFileFormula` setzt das Präfix, `toDeFormula` lässt es bei bekannten weg (unbekannte behalten es). `NO_CALC` (FILTER, SORT, SORTBY, UNIQUE, SEQUENCE, RANDARRAY, VSTACK, HSTACK, TEXTSPLIT, LET, LAMBDA) – `knownFunction` false, Ergebnis aus der Datei bleibt. Neu gerechnet in `moreFn`: IFS, SWITCH, IFNA, XLOOKUP/XMATCH (`xFind`, `plainEq`; Ergebnis über mehrere Spalten → erste Zelle), TEXTJOIN/CONCAT, MAXIFS/MINIFS, DAYS, ISOWEEKNUM. Punkt-Namen (STDEV.S, NORM.DIST …) rechnet weiter die Bibliothek (`excelExtra.ts`). `terms.ts` `fxHelp` neu.
- **Räder** (`App.css` nach der V93-Regel): `.mwheel:focus-visible .mwheel__dial` und `.rpick__wheelwrap:has(:focus-visible)` mit Ring `0 0 0 3px var(--bg)`, `5px` Akzent, `6px var(--text)` + Glühen; erzwungene Farben: `outline: Highlight`. `ModeWheel.tsx`: `.mwheel__win` `tabIndex={-1}`.
- **aria-controls** nur bei offenem Ziel: `Bookmarks.tsx` (mehr), `Greeting.tsx`, `Help.tsx` (Glossar-Bild), `ProjectContents.tsx`.
- **F-38** `workspace/linkCheck.ts` (+ Test), `LinkCheck` in `Bookmarks.tsx` (in `CollectionDrawer` vor dem `status`, nur wenn Sources gezeigt), CSS `.bm-reach*` (Achtung: `.bm-check` ist der Haken „Alle angezeigten wählen“), Texte `LINK_CHECK_TEXT`, Hilfe `linkCheck` (Symbol `search` in `icons.ts`).
- Handbuch Kap. 3 und 14 (Zeile V206), Hilfe „Dokumente“ und „Library: Erreichbarkeit prüfen“, `APP_VERSION = 'V206'`, Live-Projekt V206 (218 F-Punkte, 164 fertig, 22 teilweise, 28 offen).

## Was in V206 passiert ist

1. Docs K14–V202 ohne neue Kommentare; Tests 1054 grün.
2. F-148: Formeln mit `_xlfn.` lesen, deutsch zeigen, mit Präfix zurückschreiben, die gängigen selbst rechnen; im Browser mit einer Testdatei geprüft (Formelzeile deutsch, Neu-Rechnen nach Änderung, FILTER behält Ergebnis). Veralteten Hinweis unter der Formelzeile berichtigt.
3. Accessibility: Fokus der Räder deutlicher als Hover; versteckten Tab-Halt im Inneren jedes Rads entfernt (im Browser gefunden und geprüft); restliche `aria-controls` bereinigt.
4. F-38: „Erreichbarkeit prüfen“ in der Library (im Browser geprüft).
5. Lastenheft („Gebaut V206“, F-38, F-148), Handbuch, Hilfe, `APP_VERSION`, Live-Projekt V206.

## Offen

- **F-207 Anteil im Heimat-Desk:** Die Stage ist im Heimat-Desk eine Rasterzelle, auf den anderen Desks eine ganze Spalte/Zeile – ein anderswo gezogener Anteil passt nur an derselben Seite. Eigentlich eine Gestaltungsfrage → Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- F-38 Rest: regelmäßig von selbst prüfen, Titel/Symbol beim Speichern vorschlagen.
- Formeln: eigene Funktionen (LAMBDA) und Vorlagen in der Sammlung – später, Enrico fragen.
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- F-91, F-211, F-19: an F-81. F-198/F-199: später.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V205, ab 07.12.)

- **Excel mit neueren Formeln:** eine eigene Mappe mit WENNS, XVERWEIS, TEXTVERKETTEN, MAXWENNS, FILTER öffnen → Formelzeile zeigt deutsche Namen ohne `_xlfn.`; eine Eingabe ändern → abhängige Formeln gelb umrandet neu gerechnet; FILTER/EINDEUTIG behalten ihr Ergebnis. Eine Formel mit XVERWEIS selbst tippen, speichern, in Excel öffnen → kein #NAME?.
- **Benannte Bereiche:** Formel wie `=SUMME(Umsatz)` erscheint deutsch und behält ihr Ergebnis („rechnet Excel“).
- **Räder per Tastatur:** mit Tab durch die Kopfleiste → jedes Rad mit klarem Ring (Abstand, Akzentfarbe, feine helle Kante), Maus darüber nur Glühen; kein „leerer“ Tab-Halt zwischen zwei Rädern. Auch im hellen Modus mit Silber prüfen.
- **Library › Erreichbarkeit prüfen:** Fortschritt am Knopf, Ergebnis darunter, nicht erreichbare Sources mit Öffnen/Bearbeiten; „Prüfung abbrechen“ während des Laufs; ✕ schließt.

## Commit-Text V206 (e-sources)

**Summary:** `V206: Excel-Formeln mit _xlfn. (XVERWEIS, WENNS, TEXTVERKETTEN …), deutlicher Fokus der Räder, Erreichbarkeit der Sources prüfen`

**Description:**
```
- F-148: Formeln mit _xlfn./_xlws. werden gelesen, deutsch gezeigt (WENNS, XVERWEIS, TEXTVERKETTEN, MAXWENNS, FILTER …) und beim Speichern mit Präfix zurückgeschrieben
- Selbst gerechnet: WENNS, ERSTERWERT, WENNNV, XVERWEIS, XVERGLEICH, TEXTVERKETTEN, TEXTKETTE, MAXWENNS, MINWENNS, TAGE, ISOKALENDERWOCHE; FILTER, SORTIEREN, EINDEUTIG, SEQUENZ, LET behalten ihr Ergebnis
- Benannte Bereiche brechen die deutsche Anzeige nicht mehr ab; Hinweis unter der Formelzeile auf den heutigen Stand
- Accessibility: Tastaturfokus der Räder mit eigenem Ring (deutlicher als Hover), kein versteckter Tab-Halt im Inneren der Räder, aria-controls nur bei offenem Ziel (Lesezeichen, Begrüßung, Glossar-Bild, Inhalt)
- F-38: „Erreichbarkeit prüfen“ in der Library mit Fortschritt und Ergebnis am Ort (linkCheck.ts)
- Hilfe, Handbuch Kap. 3 und 14, Lastenheft („Gebaut V206“, F-38, F-148), APP_VERSION V206, Live-Projekt V206
- Tests 1064 (67 Dateien, neu linkCheck.test.ts), Übergabe V206

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6enzD2FdbovtoAyoP
```
