# Übergabe V193 → V194 E-Sources

Stand: 29.11.2026 · Chat V193 · Nächster Chat: **V194 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V194 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V193“**, **„Gebaut V192“**, **F-148**, **F-250** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (gilt weiter: Docs-Liste bis V190 nur auf neue Kommentare prüfen – in V193 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V194 (ohne Rückfrage): D3 weiter** (F-148, Doc V188): Formatieren (Word: fett/kursiv/unterstrichen je Absatz bzw. markiertem Text; Excel: Zahlenformat, fett), Einfügen/Löschen (Word-Absatz, Excel-Zeile/-Spalte), Bilder (Word: Bild ersetzen/einfügen) – ist ein Punkt fachlich unklar, Entscheidungs-Doc an der Seite. Danach: Browser-Prüfung der V193-Teile (siehe unten), React-Warnung „two children with the same key“ aus `Pad.tsx` prüfen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E (der Test `textzeichen` prüft auch Tests). `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V193: **989** grün (**60** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

## Technik V193

- **Dokument im Tab (W8):** `Tab.doc` (types, storage `parseTab`), `notes.ts` `showInTab(…, { doc })`, `leaveTab` (Dokument bleibt), `tabWithDoc`; Aktion `tabShow` mit `doc`; `tabLabel`; `PortalShow.tsx`: Art `doc` im Rad „Zeigen“, Rad „Dokument“ (`docsList`, neueste zuerst), `PortalDoc` (Kopf wie `Head` + `DocView`); `PanelFrame` zeigt `PortalDoc`. Texte `PORTAL_SHOW_TEXT.doc*`.
- **Dokument als Pad-Reiter (W8), entschieden ohne Doc:** Kennung `doc:<Id>` in `Pad.sheets` (`docs.ts`: `DOC_TAB`, `docSheet`, `sheetDoc`, `dropPadDoc`; `pads.ts`: `addSheet` nimmt Dokumente, `sheetTitle`, `padTitle`). Storage nimmt `doc:<Id>` als gültige Reiter (auch in gemerkten Layouts, `tabIds`), `notesLayouts.ts` `tabAlive`. `removeDoc` leert Tabs und nimmt Reiter heraus (leeres Pad fällt weg). `Pad.tsx`: Reiter mit Symbol `doc` und ×, Inhalt `DocView`, Ablage `DOC_DRAG` auf das ganze Pad (`.is-docover`, Text `data-docdrop`), Meldung am Ort (`tellHere`), keine „Zuletzt“-Einträge für Dokumente. Tastatur: `emptySheet.ts` `takeDocChoices`, `replaceEmpty` mit `take: 'doc:<Id>'`, `EmptyPick` listet Dokumente im Rad „Vorhandenes“.
- **D3 Formeln (W25):** `workspace/formula.ts` (`toFileFormula`, `toDeFormula`, `parseFormula`, `evaluate`, `canCalc`, `recalc`, `shiftFormula`, Fehler deutsch über `errDe`, Zirkel `#ZIRKEL!` → in der Datei `#REF!`). `workspace/bookCalc.ts` (`cellText`, `bookCalc`, `showValue`). `xlsxRead.ts`: `XCell.fmt`, `XCell.shared`, `Workbook.d1904`, gemeinsame Formeln aufgelöst. `docEdit.ts`: `CellValue.formula.cached`, `setCached`, `saveXlsx(…, values)` schreibt Formeln englisch mit Ergebnis. `DocView`: Formelzeile deutsch, Werte live, `.is-calc` (gelb umrandet, „neu gerechnet“), `.is-later` („rechnet Excel“), Hinweise `calcNote`/`unknownFx`, `MoreLine` `fxHelp`.
- **Behoben:** In D2 wurden deutsch getippte Formeln (`=SUMME(A1;A2)`) wörtlich in die Datei geschrieben (Excel: #NAME?).

## Offen

- D3 Rest: Formatieren, Einfügen/Löschen, Bilder.
- Browser-Prüfung V193 im Testmodus (in V193 aus Zeitgründen nicht gemacht – nur tsc und Tests).
- Weiter wie V192: Main Stage in 2 × 2/2/Solo, doppeltes Laden des Portals auf der Stage, Glossar-Bild „Task Desk“, F-90 Rest, Z21, F-91, Stundenzettel.

## Prüfliste für Enrico (zusätzlich zu V77–V192, ab 07.12.)

- **Dokument im Portal:** leerer Tab › Rad „Zeigen“ › „Dokument“ › Rad „Dokument“ › „Zeigen“/Enter; Meldung „Tab zeigt …“ im Kopf; bearbeiten und speichern im Tab; „Andere Auswahl“ leert den Tab; Tab-Name = Dateiname; nach Neuladen noch da.
- **Dokument im Pad:** aus Cockpit „Notizen“ › Dokumente bzw. Notiz-Chip auf ein Pad ziehen → gestrichelter Rahmen „Hier ablegen …“, neuer Reiter, Meldung am Ort; liegt es schon in einem anderen Pad, wandert es her; Pfeile/Umschalt+Pfeil, Entf/× schließt (Dokument bleibt), Umschalt+Enter eigenes Pad; „+“ › „Vorhandenes“ › Dokument › „Übernehmen“ (Rückgängig); Dokument entfernen → Reiter/Tab weg.
- **Formeln:** Zahl in einer Excel-Zelle ändern → abhängige Formeln (auch auf anderen Blättern) rechnen sofort neu, gelb umrandet, Hinweis „n Formeln neu gerechnet“; Formelzeile zeigt deutsch (`=SUMME(…;…)`); `=MITTELWERT(A1:A3)` tippen rechnet; `=SVERWEIS(…)` zeigt „rechnet Excel“; speichern und in Excel öffnen → keine #NAME?, Werte stimmen; Quick Look/Mail-Vorschau zeigt die neuen Ergebnisse.

## Commit-Text V193 (e-sources)

**Summary:** `V193: Dokument als Tab im Portal und als Reiter im Pad (F-148 D1 fertig), Formeln deutsch und neu rechnen (D3)`

**Description:**
```
- Portal: Rad „Zeigen“ mit vierter Stellung „Dokument“, Rad „Dokument“, Tab zeigt das Dokument wie das Dokument-Fenster (Tab.doc)
- Pad: Dokument als eigener Reiter (doc:<Id> in Pad.sheets) – Ziehen aufs Pad mit Rahmen und Meldung am Ort, per Tastatur über „Vorhandenes“ im leeren Sheet; Schließen löscht nie, Entfernen eines Dokuments räumt Tabs und Reiter
- D3: Formeln deutsch ↔︎ Datei, Neu-Rechnen mit den Eingaben (Grundrechenarten, SUMME, MITTELWERT, MIN, MAX, ANZAHL, ANZAHL2, WENN, WENNFEHLER, UND, ODER, NICHT, ABS, RUNDEN, AUFRUNDEN, ABRUNDEN), gemeinsame Formeln, Ergebnisse beim Speichern in die Datei
- Fehler behoben: deutsch getippte Formeln standen wörtlich in der Datei (Excel zeigte #NAME?)
- Handbuch Kap. 5, Lastenheft (F-148, „Gebaut V193“), APP_VERSION V193, Live-Projekt V193, Tests 989 (neu docTabs, formula, bookCalc), Übergabe V193

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3Z7LbnHieCoudUq4d
```
