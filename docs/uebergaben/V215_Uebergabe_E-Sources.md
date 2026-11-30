# Übergabe V215 → V216 E-Sources

Stand: 30.11.2026 · Chat V215 · Nächster Chat: **V216 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V216 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V215“**, **„Gebaut V214“**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, **neu Doc V215** unten). **Zuerst Doc V215 „MSPDI-Sprint“ auf Antwort/Kommentare prüfen** – „io“ heißt: alle Vorschläge (Option B, M1–M6) übernehmen, Doc nachziehen, PDF erneuern; dann die anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload` – alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V216:** ist Doc V215 beantwortet, **MSPDI-Sprint nach Enricos Antwort bauen** (Vorschlag B: beim Export erstes freies Text-Feld „Sprint“ und Zahl-Feld „Story Points“ als `ExtendedAttribute` – Definition unter `<ExtendedAttributes>` im Projektkopf, Wert je `<Task>`; nur wenn Scrum-Daten da sind; belegte Felder aus `foreign` nicht überschreiben; beim Einlesen am Alias erkennen wie der Jira-Import, Sprints geplant anlegen, Projekt hybrid, Meldung am Ort; FieldIDs vorher sauber ermitteln, Tests hin und zurück). Ist es nicht beantwortet, Enrico fragen und solange **Reste aus V211** (F-64 volle Rahmenfarbe in F-63/F-162; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.) bzw. offene ◐-Punkte (`grep "\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`). Neue Wünsche von Enrico gehen vor. Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 170 …`, `timeout_ms: 180000`). Tests V215: **1138** grün (**73** `*.test.ts`). `npx tsc --noEmit -p .` sauber (~100 s, `timeout_ms: 180000`).

**Docs:** K14–V211 ohne neue Kommentare (geprüft 30.11. ~18:30). **Neu Doc V215 „E-Sources – MSPDI-Sprint (F-104), V215“** https://claude.ai/artifact/9Vh9HuEp9ZrHBB4yncu6wH (Doc-Slug `44caac7f-2290-4d08-8d11-342c21e6c7f0`, Tab `12b9c483-c5ca`, Body-Knoten `349c5d5b-864f`; beim Schreiben volle Ids `mymn393cb0b.<n>`; Fragen-Tabelle `mymn393cb0b.3077`) – Optionen A/B/C, Fragen M1–M6, **Antwort offen**. In `docs/Arbeitspakete` liegen **61** Entscheidungs-PDFs (neu `V215_MSPDI_Sprint.pdf`; Weg: Markdown nach `Projects/Claude outputs/` → `pandoc` → `.docx` → `soffice --headless --convert-to pdf` im VM).

**Browser-Hinweise V215 (zusätzlich zu V198–V214):**
- `browser.tabs.create("http://localhost:2910/?test=voll")`, dann `page.setViewportSize({width:1440,height:900})`, am Ende `setViewportSize(null)`. Die Begrüßung schließt sich selbst (Knopf nicht suchen).
- **Vorsicht:** `getByRole('button',{name:/starten/})` trifft den Knopf „Tour“ („Tour … starten“) – im Backlog `section.sb` als Bereich nehmen.
- Rad „Ansicht“ im Project Desk: `aria-valuetext` hinkt nach `press('End')` hinterher; Kanban = Stellung 11 von 14 (`Home`, dann `ArrowRight` bis „Kanban“).
- Inside im Testmodus: Knopf „Desk „Main Desk“: Inside …“ › „An Projekt binden …“ › `menuitemcheckbox` „E-Sources“. Rad „Arbeitsweise dieses Desks“ `Home` = Notes (Pads). Leeres Sheet: Rad „Art dieses leeren Sheets“ auf „Kanban-Board“, „Übernehmen“.

## Technik V215

- **S12:** `projectKanban.ts` `insideSprint(ws, desk, sheetId)` (Kanban, Besitzer ≠ Projekt, `boundProject(ws, desk)`, `scrumOn`, `activeSprint`) und `sprintCards`. `sheetPrefs.ts` `SheetPref.sprint` (nur `true` gespeichert). `KanbanSheet.tsx`: ohne `props.only` → `inside`; Rad „Zeigt“ (`${sheetId}-sprint`, Alle Karten | Sprint: …) im `SheetHead`, Filter `only`, Sprint-Zeile unter dem Kopf, `stats` = `SprintStats` des Projekts. CSS `.sheet--kanban > .pkb__sprint`.
- **Neu `components/SprintLine.tsx`** – gemeinsame Sprint-Zeile (ProjectKanban nutzt sie; `extra` für Hinweise).
- **Idee V213:** `ProjectKanban` ohne Board zeigt bei laufendem Sprint die Zeile und `SCRUM_TEXT.emptyRun`.
- Texte `SCRUM_TEXT.boardAllCards`, `boardAllCardsHint`, `insideFrom`, `insideCount`, `emptyRun`. Hilfe `scrumBacklog` erweitert (+ Frage, Wörter „Inside“, „persönliches Kanban“). `APP_VERSION = 'V215'`; Live-Projekt V215 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).
- Tests: `sprints.test.ts` +2 (insideSprint/sprintCards, SheetPref.sprint).

## Was in V215 passiert ist

1. Docs K14–V211 geprüft: keine neuen Kommentare.
2. MSPDI geprüft: `foreign` reicht `ExtendedAttribute` durch; MSPDI kennt kein Sprint-Feld → Entscheidungs-Doc V215 (Vorschlag B), PDF abgelegt.
3. S12 persönliche Kanban-Sheets mit Inside, Sprint-Zeile ohne Board, gemeinsame `SprintLine`.
4. Im Browser geprüft (1440 × 900, Testmodus, Live-Projekt): Sprint 1 mit 2 Stories gestartet, Kanban ohne Board zeigt Sprint-Zeile; Main Desk an E-Sources gebunden, Kanban im Pad mit Rad „Zeigt“, Sprint-Zeile mit Herkunft, Kennzahlen mit Burndown/Velocity, Konsole ohne Fehler.
5. Hilfe, Handbuch Kap. 7/7.2 und Änderungsverzeichnis (V196-Zeile an ihren Platz), Lastenheft F-104 und „Gebaut V215“, Live-Projekt.

## Offen

- **F-104:** MSPDI-Sprint nach Antwort Doc V215.
- Persönliches Board: Stories des Sprints kommen nur über die bekannten Wege aufs Board (Verschieben/Spiegeln); ein „Sprint-Stories hierher holen …“ gibt es nicht (bei Bedarf Idee).
- Sprint-Bericht: PO/SM nur mit zugeordneter Person; Unterschrift als Tinte für 12.2/12.3 fehlt. Scrum-Termine nicht einzeln verschiebbar.
- Aus V211: F-64 volle Rahmenfarbe in F-63/F-162; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md` (V215, Quelle des PDFs); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9; für MSPDI-Sprint eine XML aus MS Project mit Feldern „Sprint“/„Story Points“).

## Prüfliste für Enrico (zusätzlich zu V77–V214, ab 07.12.)

- **Leeres Board mit Sprint:** agiles Projekt ohne Kanban-Board, Sprint starten → Ansicht Kanban zeigt „Sprint n · Zeitraum · n von m Points erledigt …“ über „Kanban-Board anlegen“.
- **Persönliches Kanban mit Inside:** Desk an ein agiles Projekt mit laufendem Sprint binden (⋮ am Desk-Namen) → Note Desk, Kanban-Sheet im Pad → im Kopf Rad „Zeigt“ (Alle Karten · Sprint: …). „Sprint“ → nur Karten des Sprints, Zeile „Desk gehört zu „…“ – es gelten dessen Sprints · n Karten …“; „Kennzahlen“ mit Burndown und Velocity. Neu laden → Wahl bleibt. Desk lösen → Rad verschwindet.
- **Ohne Bindung / klassisch / kein laufender Sprint:** kein Rad „Zeigt“ im persönlichen Board.
- **Tastatur/Bildschirmleser:** Rad „Zeigt“ mit Tab erreichbar, Pfeile drehen, Ansage „Zeigt: Sprint: …“.
- **Große Monitore:** 27"/49" – Kopf des Boards mit dem zusätzlichen Rad in einer Reihe, Sprint-Zeile umbricht sauber; schmales Pad: Kopf bricht um, nichts überlappt.

## Commit-Text V215 (e-sources)

**Summary:** `V215: Scrum Teil 4 – persönliche Kanban-Sheets mit Inside zeigen den Sprint des Projekts, Sprint-Zeile ohne Board, Entscheidungs-Doc MSPDI-Sprint (F-104)`

**Description:**
```
- Persönliche Kanban-Sheets auf einem an ein agiles/hybrides Projekt gebundenen Desk (Inside): Rad „Zeigt“ (Alle Karten · Sprint) im Board-Kopf, Sprint-Zeile mit Herkunft und Zahl der Karten im Sprint, Kennzahlen mit Burndown und Velocity des Projekts; Wahl je Sheet und Gerät (Doc V211 S12)
- Projekt ohne Kanban-Board zeigt bei laufendem Sprint die Sprint-Zeile schon in Ansicht › Kanban
- Gemeinsame Sprint-Zeile (SprintLine.tsx) für Projekt-Board, leeres Board und persönliche Sheets
- MSPDI geprüft: kein Sprint-Feld im Format → Entscheidungs-Doc V215 „MSPDI-Sprint“ (Optionen A/B/C, M1–M6), PDF in docs/Arbeitspakete (61)
- Hilfe „Scrum“, Handbuch Kap. 7, 7.2 und Änderungsverzeichnis; Lastenheft F-104 und „Gebaut V215“
- Im Browser geprüft (Live-Projekt, Inside, 1440 × 900); Tests 1138 (73 Dateien)
- APP_VERSION V215, Live-Projekt V215, Übergabe V215

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5WGjn9LohjrXA7hPj
```
