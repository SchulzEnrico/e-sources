# Übergabe V214 → V215 E-Sources

Stand: 30.11.2026 · Chat V214 · Nächster Chat: **V215 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V215 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V214“**, **„Gebaut V213“**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…` – beantwortet mit „io“). **Zuerst alle Docs auf neue Kommentare prüfen** (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload` – alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V215: Scrum (F-104) Rest** – (a) **MSPDI-Sprint** (MS Project Agile): erst in `mspdi.ts` prüfen, wie unbekannte Felder durchgereicht werden (`foreign`), und ob MS Project Sprints in der XML-Datei überhaupt schreibt; ist das Format unklar, **Entscheidungs-Doc an der Seite** (Optionen z. B. eigenes erweitertes Feld „Sprint“/„Story Points“ als ExtendedAttribute vs. nur durchreichen), PDF nach `docs/Arbeitspakete/`; (b) **S12 persönliche Kanban-Sheets mit Inside** (Doc V211: ohne Sprints; an ein Projekt gebundene Sheets – Inside – zeigen die Sprints des Projekts, z. B. Rad „Zeigt“ wie im Projekt-Board); (c) Idee aus V213: leeres Board ohne Kanban-Sheet zeigt bei laufendem Sprint schon die Sprint-Zeile; danach Reste aus V211 (F-64 volle Rahmenfarbe, F-200 Brücken-Skript nach der Testphase, F-209 Rest ab 07.12.). Neue Wünsche von Enrico gehen vor. Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM war in V214 leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 170 …`, `timeout_ms: 180000`). Tests V214: **1136** grün (**73** `*.test.ts`). `npx tsc --noEmit -p .` sauber (braucht ~100 s – mit `timeout_ms: 180000` aufrufen).

**Docs:** K14–V211 ohne neue Kommentare (geprüft 30.11. ~17:55). In `docs/Arbeitspakete` liegen **60** Entscheidungs-PDFs (V214 ohne neues Doc).

**Browser-Hinweise V214 (zusätzlich zu V198–V213):**
- Der eingebaute Browser war geschlossen: `browser.tabs.create("http://localhost:2910/?test=voll")` (druckt einmal den Snapshot), danach `page.setViewportSize({width:1440,height:900})`, am Ende `setViewportSize(null)`.
- Live-Projekt: Knopf „Live-Projekt E-Sources“, Rad „Ansicht“ (`getByRole('slider', {name:/Ansicht/})`) → `press('End')` = Backlog. Dort `section.sb`; Stories über die `select` je Zeile in den Sprint, Points `input.sb__pts` + Enter.
- Fokus-Timer speichert im Testmodus nichts (`PROBE`), „Daily starten“ ist also gefahrlos.

## Technik V214

- **S9:** `types.ts` `Sprint.review`, `Sprint.retro { good, improve, actions }`; `FormSource` + `'sprints'`; `FormDef.figure`/`FigureKind` + `'sprintReport' | 'retro'`. `sprints.ts`: `SPRINT_TEXT_KEYS`, `sprintText`, `setSprintText` (säubert, max. 4000, leer entfernt), `reportSprints` (laufend + abgeschlossen, neueste zuerst), `parseSprints` liest review/retro, Scrum-Op `text`. `formKit.ts`: `FIELDS.sprints` (name, goal, start, end, state, committed, done, stories, carried, review, good, improve, actions), Formulare `sprintReport` (12.2) und `retro` (12.3) nach `wpReports`, `rowsOf`/`cellValue`/`setCell` für `sprints`, `COMPUTED` + `sprints` (kein Anlegen/Löschen), **`templateOf` filtert Sprint-Formulare bei klassischem Vorgehen** (`withoutScrum`, WeakMap-Cache) – Tests, die `GPM_D.forms` gegen das klassische Beispiel prüfen, nehmen jetzt `templateOf`. `gpmFigures.ts`: `reportKit.raw(h, draw)`, `burnPart`, `sprintReportSvg`, `retroSvg`, `roleName`. `gpmReport.ts`: Titel je Sprint, `SHEET_HAS_ALL` + beide. `ProjectForms.tsx`: kein Papierkorb bei `sprints`, Auswahl zeigt „Sprint n (läuft)“. Texte `recordWhat/recordNone.sprints`.
- **S10:** neu `workspace/scrumEvents.ts` (`SCRUM_TIMES`, `SCRUM_BOX`, `boxOf`, `sprintWeeksOf`, `sprintEvents`, `scrumEvents`, `nextOfSprint`, `setScrumTime`, `parseScrumAt`, `scrumIcsEvents`), `Project.scrumAt` (geladen in `noteObjects.ts`), Aktion `scrumTime` (useWorkspace). `tableFiles.ts` `exportIcs` hängt die Termine an (`withScrum`), `importIcs` überspringt `X-E-SOURCES-SCRUM:1`. `timers.ts` `TIMER_COUNT_EVENT` (`es-timer-count`, detail `{ name, min }`), `FocusTimer.tsx` hört darauf (`addCount`).
- **S11:** `sprints.ts` `SCRUM_ROLES` (po, sm – Stabsstelle, dev unter po; AKV-Texte), `missingScrumRoles`, `addScrumRoles`; Scrum-Op `model` legt sie mit an, neue Op `roles`.
- **Backlog (`ProjectBacklog.tsx`):** Prop `onForm(form, row)` (ProjectCockpit setzt `jump` mit „Zurück zum Backlog“), Knöpfe „Daily starten (15 min)“, „Sprint-Bericht“, „Retrospektive“ (auch bei abgeschlossenen Sprints), Zeile `.sb__meet` „Termine“, Kopf „Scrum-Rollen ergänzen“ und „Uhrzeiten …“ (`.sb__times`, `input type=time`, Übernahme bei Blur/Enter). CSS `.sb__meet`, `.sb__rep`, `.sb__times`.
- Glossar +6 (`sprintPlanning`, `dailyScrum`, `sprintReview`, `retrospective`, `productOwner`, `scrumMaster`; Beispiele in `TERM_EXAMPLE` unter dem **kleingeschriebenen Begriffsnamen**). Hilfe `scrumBacklog` erweitert. `APP_VERSION = 'V214'`; Live-Projekt V214 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).

## Was in V214 passiert ist

1. Docs geprüft: keine neuen Kommentare.
2. S9 Sprint-Bericht und Retrospektive (Formulare 12.2/12.3 mit Blättern), S10 Scrum-Termine (Backlog, iCal, Daily im Fokus-Timer), S11 Scrum-Rollen. +10 Tests (`scrumEvents.test.ts` 5, `sprints.test.ts` +5), 2 alte Tests angepasst.
3. Im Browser geprüft (Live-Projekt, 1440 × 900): Rollen ergänzen, Uhrzeiten, Sprint anlegen/starten, Termine-Zeile, Daily-Countdown, Sprung zu 12.2 (Blatt mit Burndown), 12.3 mit Eingaben, Konsole ohne Fehler.
4. Hilfe, Glossar, Handbuch Kap. 7/7.1/7.3 und Änderungsverzeichnis, Lastenheft F-104 und „Gebaut V214“, Live-Projekt.

## Offen

- **F-104 Scrum Rest:** MSPDI-Sprint, S12 persönliche Kanban-Sheets mit Inside; Idee leeres Board mit Sprint-Zeile.
- Sprint-Bericht: Product Owner/Scrum Master stehen nur da, wenn der Rolle eine Person zugeordnet ist (6.2). Unterschrift als Tinte (wie Statusbericht) gibt es für 12.2/12.3 noch nicht.
- Scrum-Termine sind gerechnet, nicht einzeln verschiebbar (ein Feiertag zählt über den Arbeitskalender).
- Aus V211: F-64 volle Rahmenfarbe in F-63/F-162; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V213, ab 07.12.)

- **Scrum-Rollen:** Projekt im Steckbrief auf agil oder hybrid stellen → 6.1/6.2 zeigen Product Owner, Scrum Master (Stabsstelle) und Entwicklungsteam mit AKV. Bei einem älteren agilen Projekt: Ansicht Backlog › „Scrum-Rollen ergänzen“ → Meldung am Ort, Knopf verschwindet.
- **Termine:** Ansicht Backlog → unter jedem Sprint „Termine: Planning … · Daily … · Review … · Retrospektive …“ mit Dauer; „Uhrzeiten …“ ändern (z. B. Daily 10:15) → Zeile passt sich an, Meldung am Ort.
- **iCal:** Exportieren › Kalender (iCal) → in Kalender/Outlook öffnen: Planning, Dailys, Review, Retrospektive mit Uhrzeit, Kategorie „Scrum“. Die Datei wieder importieren → die Termine werden keine Vorgänge.
- **Daily:** im laufenden Sprint „Daily starten (15 min)“ → oben im Fokus-Timer „Daily Scrum – Sprint n“ zählt 15 Minuten herunter; Meldung am Sprint.
- **Sprint-Bericht (12.2):** „Sprint-Bericht“ am Sprint → Formulare 12.2 mit Blatt (Kopf mit Kalenderwochen, Projekt, Stand, Zeitraum, Product Owner, Ziel, Points, Stories, Burndown, Ergebnis des Reviews, Unterschrift PO, QR-Code); „Zurück zum Backlog“. Ergebnis des Reviews eintragen → steht im Blatt.
- **Retrospektive (12.3):** Was lief gut / verbessern / Maßnahmen (eine Zeile je Maßnahme) → Blatt mit Liste. Bei abgeschlossenen Sprints über die aufklappbare Liste erreichbar.
- **Klassisches Projekt:** 12.2 und 12.3 erscheinen weder im Kapitel-Rad noch im Bericht noch in der Suche.
- **Bericht:** bei agilem Projekt stehen 12.2/12.3 nach den Statusberichten (Blatt je Sprint).
- **Bildschirmleser/Tastatur:** Uhrzeit-Felder mit Tab erreichbar, Enter übernimmt; Blätter haben eine Kurzbeschreibung („Sprint-Bericht … n von m Story Points erledigt, Burndown von … auf …“).
- **Große Monitore:** 27"/49" – Backlog-Kopf mit allen Knöpfen in einer Reihe, Termine-Zeile umbricht sauber.

## Commit-Text V214 (e-sources)

**Summary:** `V214: Scrum Teil 3 – Sprint-Bericht und Retrospektive als Formular-Blätter, Scrum-Termine mit iCal und Daily im Fokus-Timer, Scrum-Rollen (F-104)`

**Description:**
```
- Formulare 12.2 „Sprint-Bericht“ und 12.3 „Sprint-Retrospektive“ (nur agil/hybrid): Blatt wie der Statusbericht mit Zusage, erledigt, Stories, Burndown, Ergebnis des Reviews und Unterschrift Product Owner bzw. Was lief gut / Was verbessern / Maßnahmen; auch im Bericht nach den Statusberichten
- Scrum-Termine aus den Sprints: Planning, Daily, Review, Retrospektive mit Timeboxen nach Scrum Guide, Uhrzeiten je Projekt, Zeile „Termine“ im Backlog, im iCal-Export (Import überspringt sie)
- „Daily starten (15 min)“ startet einen Countdown im Fokus-Timer; „Sprint-Bericht“/„Retrospektive“ springen ins Formular
- Scrum-Rollen Product Owner, Scrum Master und Entwicklungsteam mit AKV beim Umschalten auf agil/hybrid bzw. über „Scrum-Rollen ergänzen“
- Glossar +6 Begriffe, Hilfe „Scrum“, Handbuch Kap. 7, 7.1, 7.3; Lastenheft F-104 und „Gebaut V214“
- Im Browser geprüft (Live-Projekt, 1440 × 900); Tests 1136 (73 Dateien)
- APP_VERSION V214, Live-Projekt V214, Übergabe V214

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q76pQnYyUtfG96fDfA
```
