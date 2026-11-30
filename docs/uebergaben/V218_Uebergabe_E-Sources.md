# Übergabe V218 → V219 E-Sources

Stand: 30.11.2026 · Chat V218 · Nächster Chat: **V219 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V219 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V218“**, **„Gebaut V217“**, **F-104**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`, **neu Doc V218** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** – „io“ heißt: alle Vorschläge (Option B, V1+V2, FS1–FS11) übernehmen, Spalte „Antwort Enrico“ füllen, Doc nachziehen, PDF erneuern; dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V219:** ist Doc V218 beantwortet, F-116 ins Lastenheft und **nach dem 04.12.** bauen (Datenmodell zuerst mit Tests, Dateiformat +1); bis dahin – und solange keine Antwort da ist – offene ◐-Punkte (`grep "\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`) nach Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. F-104 hat keine Bau-Reste mehr (nur Prüfung, Option C bei Bedarf). Echte Reste: F-189 Touch-Geräte, F-200 Brücken-Skript nach der Testphase, F-209 Rest ab 07.12. Neue Wünsche von Enrico gehen vor. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 73 Dateien passen in einen Aufruf). Der Test-Ersatz kennt `expect(...).not.toHaveProperty` nicht – stattdessen `expect('x' in o).toBe(false)`. Tests V218: **1147** grün (**73** `*.test.ts`). `npx tsc --noEmit -p .` sauber (~100 s, `timeout_ms: 180000`).

**Docs:** K14–V215 ohne neue Kommentare (geprüft 30.11. ~20:55). **Neu Doc V218 „E-Sources – Feierabend-Schalter und Case-Vorlagen (F-116), V218“** https://claude.ai/artifact/QHd5b4yhCezT864CAgRiSY (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Body-Knoten `aff387b5-dd3a`, Fragen-Tabelle `my74djd3s3q.3350`; beim Schreiben volle Ids `my74djd3s3q.<n>`, Engine `prose`) – Optionen A/B/C und V1–V3, Fragen FS1–FS11, **Antwort offen**. In `docs/Arbeitspakete` liegen **62** Entscheidungs-PDFs (neu `V218_Feierabend_Vorlagen.pdf`; Weg: Markdown nach `$HOME/pdfw` → `pandoc` → `.docx` → `soffice --headless --convert-to pdf`).

**Browser-Hinweise (zusätzlich zu V198–V217):**
- Code-Änderungen an Modulen unter `workspace/` laden die Seite neu – der Testmodus fängt dann leer an (Sprint usw. neu anlegen). Änderungen an Komponenten behalten den Stand, setzen aber deren Zustand zurück (offene Meldungen verschwinden).
- Rad „Arbeitsweise dieses Desks“ dreht im Browser-Werkzeug zuverlässig per **Klick** (nächster) bzw. **Umschalt+Klick** (voriger), dann `waitForFunction` auf `aria-valuetext`. Pfeiltasten reagierten diesmal nicht.
- Desk binden: „Desk „Main Desk“: Inside …“ › „An Projekt binden …“ › `menuitemcheckbox` „E-Sources“ (Live-Projekt). Dann Task Desk › „Kanban-Board …“ → Rad „Zeigt“ im Board-Kopf.
- `.help__run` hat außerhalb bestimmter Bereiche Deckkraft 0 (nur bei Hover/Fokus sichtbar) – in neuen Bereichen `.<bereich> .help__run { opacity: 1; }` setzen (wie `.spull`, `.lc__side`).

## Technik V218

- **Scrum-Termine einzeln (F-104):** `types.ts` `Sprint.meets?: Record<string, SprintMeet>` (Schlüssel „Art:geplanter Tag“), `SprintMeet { day?, start?, off? }`. `sprints.ts` `parseSprintMeets` (in `parseSprints`, höchstens 400), `setSprints` jetzt exportiert. `scrumEvents.ts`: `plannedEvents` (intern), `sprintEvents(ws, pid, s, { withOff })` mit Ausnahmen (`ScrumEvent.key`, `plan`, `off`; Retrospektive folgt verschobenem Review), `scrumEvents(…, { withOff })`, `moveScrumEvent(ws, pid, sid, key, patch | null)`, `isSprintWorkday`; iCal `scrumIcsEvents` nimmt entfallene mit `STATUS:CANCELLED`, UID unverändert. Aktion `scrumMeet`. `ProjectBacklog.tsx`: `meetBtn`, `meetLine` (Termine als Knöpfe + „Alle Termine (n) …“), `meetList`, `meetEditor` (Tag/Uhrzeit/Entfällt/Wie geplant/Fertig, Esc, Meldung `meet:<sid>`). CSS `.sb__meetbtn`, `.sb__meetlist`, `.sb__meetedit`. Texte `SCRUM_TEXT.meet*`.
- **Sprint-Stories hierher holen (F-104):** `projectKanban.ts` `sprintStoriesMissing`, `pullSprintStories` (Spiegel über `mirrorCard`, wenn `homesOf` etwas liefert, sonst `placeNote(…, also)` in Spalte nach `colFor` – jetzt aus `mirrors.ts` exportiert), `unpullSprintStories`. Aktionen `sprintPull`/`sprintUnpull`. `SprintLine.tsx` `SprintPull` (in `KanbanSheet` unter der Sprint-Zeile bei `inside && sprintPick`). CSS `.spull*`. Texte `SCRUM_TEXT.pull*`.
- Hilfe `scrumBacklog` (+ Fragen „Wie lege ich ein einzelnes Daily auf einen anderen Tag?“, „Wie hole ich die Sprint-Stories auf mein Board?“; Suchwörter ohne „verschieben“ – sonst verdrängt der Eintrag „swap“ im Test F-186). Handbuch Kap. 7 (Scrum, Stand V218) und Änderungsverzeichnis. `APP_VERSION = 'V218'`; Live-Projekt V218 (218 F-Punkte, 171 fertig, 17 teilweise, 26 offen).
- Tests: `scrumEvents.test.ts` +1, `sprints.test.ts` +1.

## Was in V218 passiert ist

1. Docs K14–V215: keine neuen Kommentare.
2. F-104 Scrum-Termine einzeln verschieben/entfallen lassen – gebaut und im Browser geprüft.
3. F-104 „Sprint-Stories hierher holen …“ im persönlichen Board – gebaut und im Browser geprüft (Teilauswahl, Rückgängig, Fokus, Esc).
4. Tests 1147 grün, tsc sauber; Hilfe, Handbuch, Lastenheft F-104, F-116, „Gebaut V218“; Live-Projekt.
5. Entscheidungs-Doc V218 F-116 (Feierabend-Schalter, Case-Vorlagen) angelegt, PDF abgelegt – Antwort offen.

## Offen

- **F-116:** Antwort auf Doc V218, Bau nach dem 04.12.
- **F-104:** nur Prüfung; Option C (MSPDI-Werteliste) nur nach den Prüfdateien.
- F-189 Touch-Geräte; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V217, ab 07.12.)

- **Termine einzeln:** Project Desk › Projekt agil › Backlog › Sprint anlegen › Zeile „Termine“: auf „Daily …“ klicken → „Termin ändern“: Uhrzeit ändern (Enter), Tag ändern (Samstag → Hinweis „kein Arbeitstag“), Rückgängig an der Meldung. „Alle Termine (n) …“ zeigt alle, verschobene mit „· verschoben“. Ein Daily „Entfällt“ → durchgestrichen, Tag/Uhrzeit gesperrt. Review verschieben → Retrospektive folgt direkt danach. „Wie geplant (…)“ nimmt die Ausnahme zurück. Esc schließt, Fokus zurück auf den Termin.
- **iCal:** Exportieren › Kalender, in Apple Kalender/Outlook importieren; danach Termin verschieben, neu exportieren und importieren → derselbe Termin wandert (gleiche UID), entfallener verschwindet bzw. steht als abgesagt.
- **Sprint-Stories holen:** Desk an agiles Projekt binden (Inside), Sprint läuft; Task Desk › Kanban-Board › Rad „Zeigt“ auf „Sprint“ → „Sprint-Stories hierher holen (n) …“: Offene vorausgewählt, „Holen (n)“ → Karten in passenden Spalten; liegt eine Story schon auf dem Projekt-Board, kommt sie als Spiegel (Kennzeichen „Spiegel“). Rückgängig an der Meldung; Fokus danach auf „Rückgängig“.
- **Bildschirmleser:** Termin-Knöpfe werden mit Art, Tag, Uhrzeit und Zustand angesagt („– ändern“); Auswahl „Stories aus „Sprint 1“ aufs Board holen“ als Gruppe.

## Commit-Text V218 (e-sources)

**Summary:** `V218: Scrum-Termine einzeln verschieben oder absagen, Sprint-Stories ins persönliche Board holen (F-104), Entscheidungs-Doc Feierabend-Schalter (F-116)`

**Description:**
```
- Scrum-Termine: jeder Termin in der Zeile „Termine“ und unter „Alle Termine …“ lässt sich einzeln ändern – anderer Tag im Sprint, andere Uhrzeit oder „Entfällt“, „Wie geplant“ nimmt die Ausnahme zurück (wie Ausnahmen einer Serie in Outlook/MS Project); Retrospektive folgt einem verschobenen Review; Hinweis bei Nicht-Arbeitstag; Meldung am Ort mit Rückgängig (F-104)
- iCal: Termine behalten ihre UID, entfallene stehen als STATUS:CANCELLED darin
- Persönliches Kanban mit Inside: „Sprint-Stories hierher holen …“ – Auswahl der fehlenden Stories des laufenden Sprints, Spiegelkarte bei vorhandenem Heimat-Board, sonst Spalte nach Zustand; Rückgängig an der Meldung (F-104)
- Entscheidungs-Doc V218 „Feierabend-Schalter und Case-Vorlagen (F-116)“ mit Optionen A–C, V1–V3 und Fragen FS1–FS11, PDF in docs/Arbeitspakete (62)
- Hilfe „Scrum“, Handbuch Kap. 7 und Änderungsverzeichnis; Lastenheft F-104, F-116, „Gebaut V218“
- Tests 1147 (73 Dateien, +2)
- APP_VERSION V218, Live-Projekt V218, Übergabe V218

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6ktrLqJLviaTjxuio
```
