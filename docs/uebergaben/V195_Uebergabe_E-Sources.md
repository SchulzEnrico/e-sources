# Übergabe V195 → V196 E-Sources

Stand: 29.11.2026 · Chat V195 · Nächster Chat: **V196 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V196 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V195“**, **„Gebaut V194“**, **F-90**, **F-91**, **F-246**, **F-250**, **F-148** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V195 keine neuen). **Neu in V195:** Doc **„V195 – Mehrere Timer, eigene Regeln und Team-Timer (F-90 Rest, F-91)“** https://claude.ai/artifact/9RXr4XHTAWuewyZRegvPtr (Doc-Slug `4435f81d-dac9-4349-956a-318fd0a6b2af`, Tab `6a67c3bd-3700`, Body-Knoten `2da3314e-43cf`; PDF `docs/Arbeitspakete/V195_Mehrere_Timer.pdf`). **Zuerst dort Kommentare und die Spalte „Antwort Enrico“ (M1–M11) lesen** – Abfrage: Docs `query` mit `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, `payload {under: {object: node, id: <Body-Knoten>}}`. „io“ = alle Vorschläge übernehmen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V196:** ist das Doc entschieden, Option B bauen (mehrere Timer bis 5, Countdowns, eigene Regeln im Cockpit › Regeln, „Gemeinsamer Timer“ ohne Konten; Dateiformat 17 `focus` → `timers`); ist es nicht entschieden, ohne Rückfrage kleine Punkte aus „Offen“ und dem Lastenheft (Funktion vor Design) und auf Enricos Antwort warten. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V195: **1008** grün (**62** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Test-Ersatz ohne `expect(…).rejects` (eigenes `fails`, siehe `xlsxEdit.test.ts`).

**PDF eines Docs ablegen (V195, kürzer als V190):** Markdown direkt in der VM schreiben (`$HOME/pdf/x.md`), `pandoc x.md -o x.docx && soffice --headless --convert-to pdf x.docx`, nach `docs/Arbeitspakete/` kopieren. In `docs/Arbeitspakete` liegen jetzt **56** Entscheidungs-PDFs.

**Browser-Hinweise V195:** Nie `tabs.create(url)` drucken lassen (riesiger Snapshot) – einmal öffnen, danach nur `evaluate`/`innerText`. Ist der Browser-Bereich nicht sichtbar, drehen die Räder nicht (Scroll-Ereignisse fehlen) – vor jedem Rad `browser.show()`, dann **Klick** auf das Rad und 2–3 s warten; Pfeiltasten am Rad „Arbeitsweise dieses Desks“: ArrowUp = vorige Stellung. **Leerer Portal-Tab im Testmodus:** den einzigen Tab eines Portals schließen (`… schließen` im Portal) → leerer Tab mit Rad „Zeigen“ (Seite · Sheets · Projekt · Dokument), `End` + „Zeigen“. Word-Testdatei: kleines Python-`zipfile` mit `[Content_Types].xml`, `_rels/.rels`, `word/document.xml` als Base64, einspielen über `input[type=file][accept*=".docx"]` + `DataTransfer` (wie V189). Task Desk: „Main Stage …“ ist `.tdk__stagebtn`, neue Pads über „Neue To-do-Liste als Pad …“ und „Kanban-Board …“.

## Technik V195

- **Main Stage in den Views (F-250):** `App.tsx` `noteViewTree`: `pin = !!taskStage && !phone && T.hasLeaf(noteSync.tree, TS.STAGE_LEAF)`, `ids = [STAGE_LEAF, …Pads rotiert].slice(0, nv)` – Stage immer zuerst (2 × 2 oben links, 2 links, Solo nur die Stage). `TaskStageView` mit `(noteViewRects ?? noteRects).get(TS.STAGE_LEAF)`.
- **Portal nur einmal:** in der Portal-Liste des Source Desks (`list.map` vor `style`): `if (tasksMode && taskStage?.kind === 'portal' && taskStage.id === m.id) return null`. Zurück im Source Desk lädt das Portal einmal neu (iframes lassen sich nicht umhängen).
- **Glossar-Bild:** `termPics.ts` Teil `taskMode`, `modes: ['notesMode', 'taskMode', 'projectMode', 'deskMode']`, Titel „Die vier Desk-Ansichten“, Begriff `'task desk'`; `TermPic.tsx` vier Felder à 74 px. Handbuch-Bilder mit `bash tools/handbuch_bilder.sh`.
- **Stundenzettel im Projekt (Z5):** `timeSheet.ts` `sheetPersons(ws, project)`; `TimeSheet.tsx` `Timesheet` Prop `who` (ReactNode unter der Überschrift), mit `project` ohne Anwesenheit/offen, Titel `TIME_TEXT.projSheet(name)`, `projEmpty`, Dateiname mit Projekt; neu `ProjectTimesheet` (Rad „Person“ `TIME_TEXT.whoLabel`). `ProjectResources` Prop `dispatch` (beide Aufrufe in `ProjectCockpit.tsx`), Stundenzettel unter der Tabelle bzw. unter „leer“.
- **Z21:** `rules.ts` `BuiltinRule` + `'arbzg'` (ab Werk an), Text `RULES_TEXT.builtin.arbzg`; `ClockButton`: `hint = ruleOn(ws, 'arbzg') ? TS.arbzgHint(c, now) : null`.
- **Tests:** `timeSheet.test.ts` (Z5), `focusTimer.test.ts` (`arbzg` in `BUILTIN_RULES`), `workspace.test.ts` (Regelliste), `gpm.test.ts` (F-148 jetzt `done` – war seit V194 rot).

## Was in V195 passiert ist

1. Docs K14–V190 ohne neue Kommentare.
2. Offene Punkte V192 gebaut: Main Stage in 2 × 2/2/Solo, Portal nur einmal geladen, Glossar-Bild mit Task Desk.
3. Stundenzettel „nur dieses Projekt“ (Z5) in der Ansicht „Ressourcen“, ArbZG-Hinweis als Regel (Z21).
4. F-90 Rest und F-91: Grundsatzfrage (Datenmodell mehrerer Timer) → Entscheidungs-Doc an der Seite, Vorschlag Option B, M1–M11; PDF abgelegt.
5. Browser (Testmodus): Dokument im Portal-Tab geprüft (V193-Punkt erledigt); Main Stage mit Portal H 1.1 + To-do + Kanban in Dashboard (Stage 567 px, Pads 376 px), 2 × 2 (Stage oben links 472 × 409), 2 (Stage + oberstes Pad), Solo (nur Stage, 951 px); Region „H 1.1“ nur noch einmal im DOM.
6. Hilfe („Main Stage“, „Aufgaben und Task Desk“, „Zeiteinträge und Stundenzettel“, „Stechuhr“), Handbuch (Kap. 5/6, Abb. 2, Änderungstabelle V195), Lastenheft (F-90, F-91, F-250, „Gebaut V195“), `APP_VERSION = 'V195'`, Live-Projekt V195 (218 F-Punkte, 156 fertig, 27 teilweise, 31 offen).

## Offen

- **Doc V195 (F-90 Rest, F-91)** – wartet auf Enricos Antwort, dann bauen (1,5–2 Chats).
- Dokument im schmalen Portal-Tab (156 px): Dateiname bricht mitten im Wort („V195_Test.do cx“), Name steht doppelt (Tab-Kopf und Dokument-Kopf) – im schmalen Tab Kopf kürzen.
- Task Desk Solo mit Stage: Pads sind dort nur über einen View-Wechsel erreichbar (wie Note Desk Solo, V112).
- Word/Excel-Grenzen wie V194 (neue Absätze erst nach Speichern formatierbar, Excel-Umbau nicht bei Tabellen/Diagrammen …).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194, keine Freigabe erbeten).

## Prüfliste für Enrico (zusätzlich zu V77–V194, ab 07.12.)

- **Main Stage in den Views:** Task Desk mit Stage und zwei Pads → View 2 × 2: Stage oben links; View 2: Stage links, oberstes Pad rechts; Solo: nur die Stage; Dashboard: wie vorher.
- **Portal auf der Stage:** Portal auf die Stage legen → Seite lädt einmal (z. B. Video läuft nicht doppelt im Hintergrund); zurück in den Source Desk → Portal lädt dort einmal neu.
- **Glossar:** Hilfe › Glossar › „Task Desk“ › „Bild zeigen“ → vier Felder Notes · Tasks · Projects · Sources, Task Desk hervorgehoben; Handbuch Abb. 2.
- **Stundenzettel im Projekt:** Project Desk › Ansicht „Ressourcen“ → unten „Stundenzettel – nur <Projekt>“; Rad „Person“, wenn mehrere gebucht haben; Zelle ändern legt Eintrag an; CSV/Drucken mit Projektname; keine Stechuhr-Zeilen.
- **ArbZG-Regel:** Cockpit › Regeln › „Pausen nach Arbeitszeitgesetz“ aus → Stechuhr zeigt nach 6 h ohne Pause keinen Hinweis; an → Hinweis wieder da.

## Commit-Text V195 (e-sources)

**Summary:** `V195: Main Stage in 2 × 2/2/Solo, Portal nur einmal geladen, Glossar-Bild Task Desk, Stundenzettel im Projekt, ArbZG-Hinweis als Regel`

**Description:**
```
- Main Stage im Task Desk bleibt in View 2 × 2, 2 und Solo sichtbar und steht dort zuerst (Solo: nur die Stage)
- Portal auf der Main Stage lädt nur einmal – die verdeckte Kopie im Source Desk entfällt, solange der Task Desk offen ist
- Glossar-Bild „Die vier Desk-Ansichten“ mit Task Desk (Reihenfolge wie im Rad), Handbuch Abb. 2 neu
- Stundenzettel „nur dieses Projekt“ im Project Desk (Ansicht „Ressourcen“) mit Rad „Person“ (Z5)
- Pausenhinweis nach ArbZG § 4 als eingebaute Regel im Cockpit › Regeln abschaltbar (Z21)
- Entscheidungs-Doc „V195 – Mehrere Timer, eigene Regeln und Team-Timer“ (F-90 Rest, F-91) als PDF in docs/Arbeitspakete
- Hilfe, Handbuch, Lastenheft („Gebaut V195“), APP_VERSION V195, Live-Projekt V195, Tests 1008, Übergabe V195

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4nKrRtwf19EmxSz5t
```
