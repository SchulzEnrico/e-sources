# Übergabe V194 → V195 E-Sources

Stand: 29.11.2026 · Chat V194 · Nächster Chat: **V195 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V195 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V194“**, **„Gebaut V193“**, **F-148**, **F-250** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (gilt weiter: Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md` nur auf neue Kommentare prüfen – in V194 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **F-148 ist mit D3 fertig** (Geräteprüfung ab 07.12.). **Erstes Paket V195 (ohne Rückfrage):** offene Punkte aus V192 (siehe „Offen“): Main Stage in den Views 2 × 2/2/Solo, doppeltes Laden des Portals auf der Stage (verdeckte Kopie pausieren), Glossar-Bild „Task Desk“ (TermPic `modes`), dann F-90 Rest, Z21, F-91, Stundenzettel. Dazu im Browser (Testmodus) das **Dokument im Portal-Tab** (V193) prüfen – in V194 nicht geschafft, weil „Neuer Tab“ im Testmodus gesperrt ist (Weg suchen: leerer Tab über Stack/Portal-Kopf). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V194: **1007** grün (**62** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Der Test-Ersatz kennt kein `expect(…).rejects` – Fehler mit eigenem `fails(promise, text)` prüfen (siehe `xlsxEdit.test.ts`).

**Browser-Hinweise V194:** Testdateien (Word mit Bild, Excel mit SUMME) baut ein kleines Node-Skript aus `$HOME/vt2/out/zipRead.js` (`zipEntryOf`, `writeZip`) als Base64; einspielen über `input[type=file][accept*=".docx"]` + `DataTransfer` (wie V189). Das Dokument öffnet danach im Fenster. Ist der Browser-Bereich ausgeblendet, pausiert die Seite – `browser.show()`. Der Knopf `button.tb-tk` liegt in der Überlauf-Leiste – per `evaluate(…click())`. „Bild einfügen/ersetzen“ öffnet den Datei-Dialog des Systems – im Browser-Werkzeug nicht prüfbar (Tests decken es ab).

## Technik V194

- **Word D3:** `workspace/docFormat.ts` – `formatRange(piece, {from,to,prop,on})` teilt Läufe an den Grenzen (Schrift, Größe, Farbe bleiben; leerer Bereich = ganzer Absatz), `withProp` setzt `w:b`/`w:i`/`w:u` in Schema-Reihenfolge (aus: `w:val="0"` bzw. `none`), `previewRuns`, `rangeHas`, `newParagraph` (pPr ohne `w:sectPr`, rPr des letzten Texts), `imageParagraph` (Namensräume am Element), `replaceImage` (nth Bild, Breite bleibt), `nextDocPrId`. `docEdit.ts`: `WordEdit.steps` (Text- und Format-Schritte in Eingabe-Reihenfolge), `saveDocx(bytes, edits, { ins, del, pics })`; Löschen leert statt zu entfernen: letzte Zeile einer Tabellenzelle, letzter Absatz, Absatz mit Abschnittswechsel. Neue Bilder `word/media/es-bild-n.ext` (ungepackt), Verweis `rIdESn`, `Default`-Inhaltstyp. `repack` nimmt Bytes; `splice` sortiert Gleichstände nach Ende.
- **Excel D3:** `workspace/xlsxEdit.ts` – `NUM_FORMATS` (9 Formate, Euro als eigenes `#,##0.00\ "€"`), `numFormatOf`, `styleWith` (Schrift und `xf` als Kopie, `memo` je Speichern), `styleBold`, `cellStyleOf`, `setStyle`, `EMPTY_STYLES`; Umbau: `shiftSheetXml` (Zeilen/Zellen, Formeln, `ref` von Matrix-Formeln, Verbund, Abmessung, Filter, Links, bedingte Formate, Gültigkeiten, Auswahl/Fixierung, Spaltenbreiten, `spans` weg), `shiftOtherXml` (andere Blätter, `definedName`), `expandShared`, `shiftBlocker` (Tabellen, Zeichnungen, Notizen, Pivot), `moveRange`. `formula.ts` `moveRefs(f, own, target, axis, at, n)`. `docEdit.ts` `saveXlsx(…, fmts)`, `shiftXlsx(bytes, sheet, axis, at, n)`, `dropCalcChain`, `stylesPart`. `xlsxRead`: `XCell.b`.
- **DocView:** `Pending` mit `ins`, `del`, `pics`, `fmt`; `pieceOf`, `picOf`; `WordTools` (Leiste „Format und Absätze“, `aria-pressed`, Stelle rechts `.docv__where`), `ParaInput` (Strg/⌘+B/I/U, Strg/⌘+Enter, Strg/⌘+⇧+Entf, Vorschau `.docw__pv` per `aria-describedby`), `NewParas` (`data-ins`, `focusIns` mit Wiederholung), gelöschte `.docw__gone`, Bild-Knöpfe `.docw__picbtn`. `ExcelBook`: Bereich (`anchor`, Umschalt+Pfeil/Klick, Esc), Leiste mit Fett (Strg/⌘+B), Rad „Zahlenformat“, Zeilen/Spalten; `shift` in DocView speichert sofort (mit Ungespeichertem), „Rückgängig“ = `restore` + altes `Pending`. `saveInApp` gibt `at` zurück.
- **Behoben:** `.docv .help__run { opacity: 1 }` (Knöpfe im Dokument waren außerhalb der Hilfe unsichtbar – seit V189); `.pad__body > .esfree { z-index: 2 }` („Übernehmen“ im leeren To-do per Maus verdeckt); `Pad.tsx` `FreeArea key={\`a-${sheet.id}\`}` (React „same key“).

## Was in V194 passiert ist

1. Docs K14–V190 ohne neue Kommentare.
2. D3 gebaut (ohne Entscheidungs-Doc – fachlich eindeutig nach Word/Excel; Umbau in Excel speichert sofort, weil sich danach alle Adressen verschieben).
3. Browser (Testmodus): Excel B2:B3 fett + Euro (Anzeige sofort „1.200,00 €“), Zeile vor 4 eingefügt → „Summe“ in Zeile 5, `=SUMME(B2:B3)`, „Fassungen (1)“, „Rückgängig“ ok; Word „Kunden“ fett mit Vorschau und `aria-pressed`, Absatz danach mit Fokus, Absatz löschen/Wiederherstellen, gespeichert und neu gelesen (Reihenfolge, Format, Bild bleiben); Pad: Dokument über „Vorhandenes“ als Reiter (V193); Warnung „same key“ weg.
4. Handbuch Kap. 5 (neuer Punkt „Formatieren, Einfügen und Löschen, Bilder“), Hilfe „Dokumente“, Lastenheft F-148 (●), „Gebaut V194“, `APP_VERSION = 'V194'`, Live-Projekt V194 (218 F-Punkte, 156 fertig, 27 teilweise, 31 offen).
5. **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (Zwischenstand aus V194, keine Freigabe erbeten).

## Offen

- Dokument im Portal-Tab im Browser prüfen (V193).
- Word: neue Absätze lassen sich erst nach dem Speichern formatieren; Bilder nur PNG/JPG/GIF; leere Läufe nach Überschreiben eines formatierten Worts bleiben (harmlos).
- Excel: Umbau nicht bei Tabellen/Diagrammen/Bildern/Notizen/Pivot; Zellstil nur fett und Zahlenformat.
- Weiter wie V192: Main Stage in 2 × 2/2/Solo, doppeltes Laden des Portals auf der Stage, Glossar-Bild „Task Desk“, F-90 Rest, Z21, F-91, Stundenzettel.

## Prüfliste für Enrico (zusätzlich zu V77–V193, ab 07.12.)

- **Word formatieren:** Dokument › „Bearbeiten“ › Wort markieren › „Fett“ bzw. Strg/⌘+B → Vorschau unter dem Feld zeigt es fett, Knopf gedrückt; ohne Markierung ganzer Absatz; Kursiv/Unterstrichen ebenso; speichern, in Word öffnen → Format stimmt, Schrift/Größe unverändert.
- **Word Absätze:** Strg/⌘+Enter bzw. „Absatz danach“ → neues Feld mit Fokus, in Listen ein Listenpunkt; Rücktaste im leeren neuen Feld entfernt es; „Absatz löschen“ → durchgestrichen mit „Wiederherstellen“; letzte Zeile einer Tabellenzelle wird nur geleert; in Word öffnen → keine Reparatur-Meldung.
- **Word Bilder:** Bild anklicken → Datei wählen → neues Bild an der Stelle (Breite gleich, Höhe passend); „Bild einfügen …“ → Bild als eigener Absatz; WebP/HEIC → Meldung; in Word öffnen.
- **Excel Format:** Umschalt+Pfeil wählt Bereich (blau), „Fett“/Strg/⌘+B, Rad „Zahlenformat“ (Euro, Prozent, Datum …) → sofort sichtbar; speichern, in Excel öffnen → Format stimmt, Rahmen/Füllung bleiben.
- **Excel Zeilen/Spalten:** „Zeile einfügen“/„löschen“, „Spalte einfügen“/„löschen“ (auch mehrere über einen Bereich) → speichert sofort, Meldung mit „Rückgängig“; Formeln auf anderen Blättern und Namen ziehen mit, gelöschte Bezüge #BEZUG!; Blatt mit Excel-Tabelle oder Diagramm → Hinweis; in Excel öffnen → keine Reparatur-Meldung.
- **Behoben:** Knöpfe in der Dokument-Leiste sind am Rechner sichtbar (vorher nur beim Darüberfahren der Hilfe); im leeren To-do-Sheet lässt sich „Übernehmen“ anklicken.

## Commit-Text V194 (e-sources)

**Summary:** `V194: Word und Excel formatieren, Absätze/Zeilen/Spalten einfügen und löschen, Bilder (F-148 D3 fertig)`

**Description:**
```
- Word: fett/kursiv/unterstrichen für markierten Text oder ganzen Absatz (Strg/⌘+B/I/U), Vorschau mit Format, Absatz danach (Strg/⌘+Enter), Absatz löschen mit Wiederherstellen, Bild ersetzen und einfügen (docFormat.ts)
- Excel: Bereich mit Umschalt, Fett und Rad „Zahlenformat“ (neuer Zellstil als Kopie), Zeilen/Spalten einfügen und löschen wie in Excel – Formeln aller Blätter, Namen, Verbund, Breiten, bedingte Formate, Gültigkeiten, Links, Filter (xlsxEdit.ts, moveRefs); speichert sofort als Fassung mit Rückgängig
- Behoben: Knöpfe im Dokument waren am Rechner unsichtbar; „Übernehmen“ im leeren To-do-Sheet per Maus verdeckt; React-Warnung „same key“ in Pad.tsx
- Handbuch Kap. 5, Hilfe „Dokumente“, Lastenheft (F-148 fertig, „Gebaut V194“), APP_VERSION V194, Live-Projekt V194, Tests 1007 (neu docFormat, xlsxEdit), Übergabe V194

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7hiskDpPB41QCXs3q
```
