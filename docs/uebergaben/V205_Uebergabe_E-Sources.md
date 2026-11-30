# Übergabe V205 → V206 E-Sources

Stand: 30.11.2026 · Chat V205 · Nächster Chat: **V206 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V206 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V205“**, **„Gebaut V204“**, **F-148**, **F-232** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…` – nur auf neue Kommentare prüfen, in V205 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V206 (Enrico fragen, sonst so):** (1) Formeln mit `_xlfn.` lesen und deutsch schreiben (WENNS, XVERWEIS, TEXTVERKETTEN, MAXWENNS/MINWENNS, FILTER nur Ergebnis behalten) – F-148; (2) Accessibility Rest: Räder (`ModeWheel`) zeigen bei Hover und Tastaturfokus dasselbe Glühen – Fokus deutlicher machen (z. B. zusätzlich 2 px Ring in Akzentfarbe nur bei `:focus-visible`), Gesamtkonzept Design mitdenken; restliche `aria-controls` auf bedingt gezeigte Ziele prüfen (Bookmarks, Greeting, Help, ProjectContents – im Laufzeit-Test ohne Befund); (3) weitere kleine ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V205: **1054** grün (**66** `*.test.ts`). `npx tsc --noEmit -p .` sauber. `run.sh` zeigt je Datei nur die letzten 3 Zeilen – bei „n rot“ die Datei einzeln laufen lassen.

**Docs:** K14–V202 ohne neue Kommentare. In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V205 ohne neues Doc).

**Browser-Hinweise V205 (zusätzlich zu V198–V204):**
- Das Fenster des eingebauten Browsers ist schmal – dann rutschen Kopfleiste und Räder in den Überlauf. Zuerst `page.setViewportSize({width: 1440, height: 900})`.
- Arbeitsweise wechseln: Rad `slider "Arbeitsweise dieses Desks"` (Home = Notes, End = Sources, Projects = 3 von 4); im Project Desk Knopf „Beispielprojekt „ColorGentlemen“ anlegen“, dann Rad „Ansicht des gewählten Projekts“ (13 Stellungen) und Rad „Kapitel“ (Home = „0 Deckblatt“). Nach Änderungen an `terms.ts` lädt Vite die Seite neu – Testdaten weg, Beispiel neu anlegen.
- Testbild ohne Datei: im Seitenskript Canvas → `toBlob` → `File` → `DataTransfer` an `.cover__pic input[type=file]`.
- Die Prüfskripte dieses Chats (Namen, Kontraste auch auf Verläufen, Fokusringe per Tab, Alternativtexte, doppelte Ids, Verweisziele) stehen sinngemäß in „Gebaut V205“. Fehlalarme: Knöpfe in zugeklappten `<details>` („Verwaltung“), Logo-Schriftzug (`.brand`, Verlauf als Schriftfarbe), Räder (Ring am inneren `.mwheel__dial`).
- In der Konsole steht ein alter Fehler 500 aus dem kurzen Namenskonflikt beim Bauen (keine fehlerhafte Anfrage mehr).

## Technik V205

- **Deckblatt** `components/CoverSheet.tsx` (`CoverSheet`, intern `CoverPic`), Texte `COVER_SHEET_TEXT` (`terms.ts`; `COVER_TEXT` gibt es schon für die Titelbilder der Notizen). `ProjectForms.tsx`: `isCover = form.id === 'cover'`, `isCharter` schließt das Deckblatt aus; Hinweis `COVER_SHEET_TEXT.note` über dem Blatt. Daten unverändert: Titel = `projectEdit name`, Logo = `charter.logo` (`PaperLogo`), `coverSub`, `coverPic` (Feld mit Medien-Verweis; ein Titelbild, ersetzt beim Einfügen das alte), `author`, `basis`, `submitted` über `charterEdit`. CSS `.paper--cover`, `.cover__logoBox`, `.cover__title` (Serifenschrift fest, nicht `--paper-hfont`; Spezifität `:root .paper …`, weil `:root .paper :is(input…)` die Schrift erbt), `.cover__sub`, `.cover__pic` (gestrichelt ohne Bild; Werkzeuge bei Hover/Fokus), `table.cover__kv` (unten links, `margin-top: auto`), Kontrastmodus.
- **Accessibility:** `App.css` neue Regel nach `:root .paper :is(input…):focus` – Fokusring 2 px weinrot für alle Blatt-Felder. Grautöne auf Weiß ≥ 4,5 : 1 (Platzhalter, `.paper__muted`, `.paper__req`, `.paper__pick summary`, `.paper__signline`, `.paper__matrix tr.is-out`). `aria-controls` nur bei offener Liste: `Search.tsx`, `ProjectSearchField.tsx`, `PanelFrame.tsx` (Adresszeile), `Overview.tsx` (Fokusanzeige), `ProjectForms.tsx` (Knopf „Felder“).
- Handbuch Kap. 7 (Absatz „Deckblatt am Bildschirm“, Zeile V205), Hilfe „Formulare“, `APP_VERSION = 'V205'`, Live-Projekt V205 (218 F-Punkte, 164 fertig, 22 teilweise, 28 offen).

## Was in V205 passiert ist

1. Docs K14–V202 ohne neue Kommentare; Tests 1054 grün.
2. Deckblatt im Browser geprüft: „0 Deckblatt“ zeigte den Steckbrief → eigenes Blatt wie Seite 1 im Report gebaut und im Testmodus geprüft (Bild einfügen/entfernen/Rückgängig, Untertitel speichern, Tab-Reihenfolge, Serifenschrift, 75 %).
3. Durchgang Design + Accessibility in allen Desks und 13 Projektansichten (Testmodus): Fokusring der Blatt-Felder ergänzt, Grautöne verstärkt, `aria-controls` bereinigt; sonst ohne Befund.
4. Lastenheft („Gebaut V205“, F-232), Handbuch, Hilfe, `APP_VERSION`, Live-Projekt V205.

## Offen

- Formeln: `_xlfn.`-Funktionen lesen und deutsch schreiben; eigene Funktionen und Vorlagen in der Sammlung – später, Enrico fragen.
- Räder: Fokus deutlicher als Hover (siehe Startanweisung).
- Deckblatt im Bericht mit Titelbild (Bericht nicht anklicken – Prüfung durch Enrico ab 07.12.).
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- Heimat-Desk übernimmt einen anderswo gezogenen Anteil nur an derselben Seite (wie V202). F-91, F-211, F-19: an F-81. F-198/F-199: später.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V204, ab 07.12.)

- **Deckblatt:** Project Desk › Formulare › „0 Deckblatt“: Blatt wie Seite 1 im Report (Logo, Titel mit Linie, Untertitel, Bildfläche, Angaben unten links). „Bild einfügen …“, ein Bild auf die Fläche ziehen, Strg/⌘+V; „Bild ändern …“ und ✕ erscheinen bei Hover/Fokus; ✕ → „Rückgängig“ am Ort. Titel ändern → Projektname überall geändert. Rad „Größe“. Danach „Bericht“: gleiches Deckblatt mit Bild.
- **Tastatur:** Tab durch das Deckblatt (Logo → Titel → Untertitel → Bild → Angaben); in jedem Blatt-Feld ist ein weinroter Ring zu sehen.
- **Kontrast:** graue Hinweise auf den Blättern (Platzhalter „–“, „Meilensteine fixieren …“, „Datum, Unterschrift …“) gut lesbar.
- **Bildschirmleser:** Suche und Adresszeile melden die Liste erst, wenn sie offen ist.

## Commit-Text V205 (e-sources)

**Summary:** `V205: Deckblatt am Bildschirm wie Seite 1 im Report, Durchgang Accessibility (Fokusring, Kontraste, aria-controls)`

**Description:**
```
- F-232: Formular „0 Deckblatt“ mit eigenem Blatt wie Seite 1 im Report (CoverSheet.tsx) – Logo, Titel in Serifenschrift mit weinroter Linie, Untertitel, großes Titelbild (einfügen, ändern, entfernen mit Rückgängig, Ziehen, Einfügen), Angaben unten links; vorher zeigte es den Steckbrief
- Accessibility: Fokusring der Felder auf allen Blättern (globale Regel nahm ihn weg), Grautöne auf Weiß mindestens 4,5 : 1, aria-controls nur bei geöffneter Liste (Suche, Projekt-Suche, Adresszeile, Fokusanzeige, „Felder“)
- Geprüft im Testmodus: alle Desks und 13 Projektansichten (Namen, Kontraste, Fokus per Tab, Alternativtexte, Ids, Verweise)
- Hilfe, Handbuch Kap. 7, Lastenheft („Gebaut V205“, F-232), APP_VERSION V205, Live-Projekt V205
- Tests 1054 (66 Dateien), Übergabe V205

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4PwhsULMfudZSZw7S
```
