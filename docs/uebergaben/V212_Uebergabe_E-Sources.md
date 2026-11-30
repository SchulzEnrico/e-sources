# Übergabe V212 → V213 E-Sources

Stand: 30.11.2026 · Chat V212 · Nächster Chat: **V213 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V213 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V212“**, **„Gebaut V211“**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…` – **beantwortet mit „io“**). **Zuerst alle Docs auf neue Kommentare prüfen.** **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V213: Scrum (F-104) weiterbauen** – (a) Story-Zeilen der Ansicht „Backlog“ im Browser prüfen (das Beispielprojekt „ColorGentlemen“ hat nur erledigte Vorgänge → im Testmodus erst offene Vorgänge anlegen oder ein Projekt mit offenen Vorgängen nehmen: Ziehen, Auswahl „Sprint“, Points, Alt+Pfeile, Kartenfenster), (b) Board (Ansicht „Kanban“) zeigt bei agil/hybrid den laufenden Sprint mit Umschalter, (c) Burndown und Velocity als Grafik (S8; Funktionen `burndown`/`velocity` in `sprints.ts` gibt es schon) in „Kennzahlen“ bzw. in der Ansicht „Backlog“, (d) Tour-Schritt und Suchtreffer „Backlog“. Danach Jira-CSV/MSPDI „Sprint“ und „Story Points“, Sprint-Bericht und Retrospektive als Formular-Blätter (S9), Scrum-Termine (S10), Rollen (S11). Neue Wünsche von Enrico gehen vor. Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, **keine localStorage-Schlüssel setzen**. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V212: **1122** grün (**72** `*.test.ts`, neu `sprints.test.ts` mit 11). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V210 ohne neue Kommentare. **Doc V211 „E-Sources – Scrum (F-104), V211“** https://claude.ai/artifact/FmT8yUmWXLeJwugdTwAxWv (Doc-Slug `7794c660-bae6-4e87-9bfe-3be236d73f0b`, Body-Knoten `cfacc307-f44b`) – **Antwort „io“ eingetragen** (S1–S12 „io – wie Vorschlag“, Zeile „Antwort 30.11.2026“ mit Bau-Reihenfolge). Beim Schreiben ins Doc **volle Ids** nutzen (`mrngk6aa3fn.<n>`, nicht `.<n>`). In `docs/Arbeitspakete` liegen **60** Entscheidungs-PDFs (`V211_Scrum.pdf` mit den Antworten erneuert; Weg: Markdown nach `$HOME/pdfw`, `pandoc` → `.docx` → `soffice --headless --convert-to pdf`).

**Browser-Hinweise V212 (zusätzlich zu V198–V211):**
- Project Desk im Testmodus: `page.evaluate(() => window.dispatchEvent(new CustomEvent('esource:deskmode', { detail: 'projects' })))` – Tasten am Rad „Arbeitsweise“ brauchen Zeit zwischen den Drücken (Raddrehung), schnelle Folgen bleiben hängen.
- Dann „Beispielprojekt „ColorGentlemen“ anlegen“ klicken; Rad `getByRole('slider', {name: 'Ansicht'})` → `press('End')` und ~1,5 s warten = **Backlog** (neue Raste steht im angeordneten Rad hinten, 14 von 14).
- Meldungen mit „Rückgängig“ verschwinden nach der Meldungsdauer – im selben Skript klicken.

## Technik V212

- **`workspace/sprints.ts`** (neu): Typ `Sprint` in `types.ts` (`id, name, goal?, start?, end?, state 'planned'|'active'|'closed', committed?, closed? {at, done, carried}`); `Project.sprints?`, `sprintWeeks?` (1–4, fehlt = 2), `backlog?` (Reihenfolge); `Note.sprint?`, `storyPoints?`. Funktionen: `scrumOn` (charter.model agile/hybrid), `nextSprintDates`, `addSprint`, `editSprint`, `setSprintWeeks`, `removeSprint`/`undoRemoveSprint`, `setNoteSprint`, `setStoryPoints`/`cleanPoints`, `sprintTasks`, `backlogTasks` (offen, ohne Sammelvorgänge/Vorlagen), `moveInBacklog`, `sumOf`/`sprintSum`, `startSprint`, `closeSprint`/`undoCloseSprint`, `finishedDay` (aus `trail`), `burndown`, `velocity`, `pointsToHours`; Laden `parseSprints`, `parseProjectScrum`, `parseNoteScrum`, `cleanSprintRef` (in `gpm.cleanGpmRefs`), `cleanBacklog` (in `noteObjects.cleanProjectRefs`). `projects.setNoteProject` löst den Sprint beim Projektwechsel.
- Aktion `{ type: 'scrum'; op: Sp.ScrumOp }` → `Sp.applyScrum` (model, add, edit, weeks, remove, restore, assign, points, rank, start, close, reopen); Ids und Tag kommen aus der Oberfläche.
- **`components/ProjectBacklog.tsx`** (neu), eingebunden in **beiden** Weichen von `ProjectCockpit.tsx` (Cockpit-Kette um Z. 637 und `projectViewOf`); `ProjectView`/`VIEWS` mit `'backlog'` nach `'kanban'`. Texte `SCRUM_TEXT`, `PSP_TEXT.views/viewHint.backlog`, 7 Begriffe in `TERMS` + `TERM_EXAMPLE`, Hilfe `scrumBacklog` (Symbol `kanban`). CSS `.sb__*` am Ende von `App.css` (mit `forced-colors` und `prefers-reduced-motion`).
- `APP_VERSION = 'V212'`; Live-Projekt V212 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).

## Was in V212 passiert ist

1. Doc V211 ohne Antwort → Enrico wählte „io“; Antworten S1–S12 im Doc eingetragen, Doc nachgezogen, PDF erneuert.
2. Datenmodell Scrum mit 11 Tests, geprüftes Laden, Aktion.
3. Ansicht „Backlog“ gebaut und im Browser geprüft (Beispielprojekt, 1440 × 900): Vorgehen hybrid, zwei Sprints anlegen (30.11.–11.12., 14.12.–25.12.), starten, Sperre „Erst „Sprint 1“ abschließen“, abschließen, Velocity, abgeschlossene Sprints, Rückgängig.
4. Hilfe, Glossar, Handbuch (Kap. 7 „Scrum: Backlog und Sprints“, Kap. 12, Zeile V212), Lastenheft (F-104, „Gebaut V212“), `APP_VERSION`, Live-Projekt.

## Offen

- **F-104 Scrum Rest:** Story-Zeilen im Browser prüfen; Board mit laufendem Sprint; Burndown/Velocity als Grafik; Tour/Suche; Jira-CSV/MSPDI; Sprint-Bericht/Retro (S9); Termine (S10); Rollen (S11); persönliche Kanban-Sheets mit Inside (S12).
- Aus V211: F-64 volle Rahmenfarbe in F-63/F-162; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12.
- **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V211, ab 07.12.)

- **Backlog:** Project Desk › Projekt wählen › Rad „Ansicht“ › **Backlog**. Bei klassischem Projekt „Vorgehen: agil“ oder „hybrid“ drücken.
- **Sprint anlegen:** „+ Sprint anlegen“ zweimal – Termine schließen aneinander an; Rad „Sprint-Länge“ auf 1 Woche, neuer Sprint ist eine Woche lang.
- **Einplanen:** eine Story ins obere Feld eines Sprints ziehen; ohne Maus in der Zeile unter „Sprint“ wählen. Points eintragen (z. B. 5), Enter. Alt+Pfeil hoch/runter am Titel im Product Backlog ändert die Reihenfolge.
- **Starten/Abschließen:** „Sprint starten“ → Meldung „läuft – Zusage n Points“; zweiten Sprint starten → Hinweis, dass erst der erste abzuschließen ist. „Sprint abschließen“ → Wahl „In den nächsten Sprint“ / „Zurück ins Product Backlog“ → „Abschließen“ → „Rückgängig“ bringt alles zurück.
- **Velocity:** unter dem Backlog nach dem ersten abgeschlossenen Sprint.
- **Tastatur und Bildschirmleser:** Sprintname klappt auf/zu (aria-expanded), alle Knöpfe mit Tab erreichbar.
- **Große Monitore:** 27" und 49" – Backlog-Tabelle und Sprint-Köpfe.

## Commit-Text V212 (e-sources)

**Summary:** `V212: Scrum Teil 1 – Sprints, Product Backlog und Story Points im Project Desk (F-104)`

**Description:**
```
- Entscheidungs-Doc V211 „Scrum (F-104)“ mit „io“ beantwortet (Option B), Doc und PDF nachgezogen
- Datenmodell sprints.ts: Sprints am Projekt (geplant/läuft/abgeschlossen, Ziel, Termine nach Sprint-Länge und Arbeitskalender), Story Points und Sprint am Vorgang, Product Backlog mit eigener Reihenfolge, Starten (Zusage), Abschließen wie Jira mit Rückgängig, Burndown- und Velocity-Rechnung, geprüftes Laden
- Ansicht „Backlog“ im Rad „Ansicht“: Sprints oben, Product Backlog unten, Ziehen und Auswahl „Sprint“, Alt+Pfeile, Points mit Fibonacci-Vorschlägen, Meldungen am Ort, Velocity, abgeschlossene Sprints; Vorgehen agil/hybrid direkt umschaltbar
- Begriffe Sprint, Product Backlog, Sprint Backlog, Story, Story Points, Burndown, Velocity im Glossar mit Beispielen; Hilfe „Scrum“
- Handbuch Kap. 7 und 12, Lastenheft F-104 und „Gebaut V212“
- APP_VERSION V212, Live-Projekt V212, Tests 1122 (72 Dateien), Übergabe V212

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q64C7whWtsdDLwubyT
```
