# Übergabe V213 → V214 E-Sources

Stand: 30.11.2026 · Chat V213 · Nächster Chat: **V214 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V214 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V213“**, **„Gebaut V212“**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…` – beantwortet mit „io“). **Zuerst alle Docs auf neue Kommentare prüfen** (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload` – alle bisherigen Einträge sind vom 28./29.11.). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V214: Scrum (F-104) Teil 3** – (a) **Sprint-Bericht und Retrospektive als Formular-Blätter (S9)** im Formular-Baukasten (`formKit.ts`), Quelle Sprints des Projekts: Bericht = Ziel, Termine, Zusage, erledigt, weitergegeben, Burndown-Grafik; Retro = „Was lief gut / Was verbessern / Maßnahmen“ je Sprint (Layout wie im Report, Leitlinie „Dokumente wie auf Papier“), (b) **Scrum-Termine (S10)** – Sprint Planning, Daily, Review, Retrospektive aus den Sprint-Terminen (Vorschlag im Doc V211 lesen), (c) **Rollen (S11)** Product Owner, Scrum Master, Entwicklungsteam in der Rollenliste, (d) **MSPDI-Sprint** (MS Project Agile – vorher in `mspdi.ts` prüfen, wie unbekannte Felder durchgereicht werden; ist das Format unklar, Entscheidungs-Doc an der Seite), (e) S12 persönliche Kanban-Sheets mit Inside. Neue Wünsche von Enrico gehen vor. Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; in V213 blieb die VM nach einem Verbindungsabbruch erhalten – erst `ls $HOME/vt2` prüfen). Tests **im Vordergrund** laufen lassen (`timeout 175 …`, `timeout_ms: 180000`) – Hintergrundprozesse (`nohup`, `setsid`) überleben das Ende eines Aufrufs nicht. Tests V213: **1126** grün (**72** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V211 ohne neue Kommentare (geprüft 30.11. 17:17). In `docs/Arbeitspakete` liegen **60** Entscheidungs-PDFs (in V213 kein neues Doc).

**Browser-Hinweise V213 (zusätzlich zu V198–V212):**
- **Offene Stories zum Prüfen:** Knopf **„Live-Projekt E-Sources“** (im Testmodus) – 46 offene Stories, Vorgehen schon agil/hybrid. Rad „Ansicht“ `press('End')` = Backlog (14 von 14), Kanban steht an 11 – mit `ArrowLeft` drehen (kein Umlauf; je Druck ~0,9 s warten).
- Änderungen an `workspace/*.ts` lösen im Dev-Server oft ein **vollständiges Neuladen** aus – der Testmodus speichert nichts, Aufbau danach wiederholen (Aufbau als Funktion im REPL halten). Änderungen nur an Komponenten/CSS behalten meist den Zustand.
- Board: Karte erledigen mit **Strg+Enter** auf `[data-card]` (Alt+Pfeil verschiebt dort nicht). Board-Räder in `section.pkb`: „Zeigt“, „Ansicht“ (Board … Kennzahlen, 5 Rasten), „Wessen Aufgaben“, „Zeigen“.
- Projekt-Suche: `getByRole('combobox', { name: /suchen/ }).first()` ist die Suche oben.

## Technik V213

- **`components/SprintCharts.tsx`** (neu): `BurndownChart` (SVG 560 × 200 per viewBox, Ideal gestrichelt, Ist durchgezogen, letzte Zahl am Punkt, Tagesbeschriftung höchstens 8, `role="img"` mit Kurzbeschreibung, „Werte als Tabelle“), `VelocityChart` (Säulenpaare zugesagt/erledigt, Schnitt-Linie), `SprintStats` (Burndown des laufenden, sonst zuletzt abgeschlossenen Sprints + Velocity; nur bei `scrumOn` und vorhandenen Sprints). CSS `.sbc__*`, `.pkb__sprint` am Ende von `App.css` (mit `forced-colors`).
- `ProjectBacklog.tsx`: `SprintStats` statt der Velocity-Zeile.
- `KanbanSheet.tsx`: neue Props `only?: (n: Note) => boolean` (in `passes`, wirkt in allen Board-Ansichten und Kennzahlen) und `stats?: ReactNode` (oben in „Kennzahlen“); Spaltenzahlen über `liveOf`/`counted` – mit `only` nur gezeigte Karten, WIP (`overWip`) unverändert.
- `ProjectKanban.tsx`: bei laufendem Sprint Rad „Zeigt“ (Sprint | Alle Vorgänge, Zustand `showAll` nur im Fenster), `sprintLine` (Name, Ziel, Termine, Points, Stories ohne Board).
- `sprints.ts` `burndown`: abgeschlossen → Umfang = `max(committed, done)`, Ist bis Abschlusstag (`closed.at`, höchstens `end`).
- `contents.ts`: `ContentsView` + `'backlog'`, `viewsFor(p)` (Backlog nur bei `scrumOn`), Zahl = Sprints; damit in `contentsNames` → Suche.
- `tour.ts`: Schritt `scrum` nach `res` (Test in `workspace.test.ts` Z. 6066 angepasst); Hilfe `scrumBacklog` und `projectExchange` ergänzt.
- `tableFiles.ts`: Jira-Export mit „Sprint“/„Story Points“ (nur wenn Sprints oder Points da sind, Spalten 10/11 vor „Labels“); Import-Spalten `sprint` und `points` (`story points`, `story point estimate`, `story-points`, `punkte`), `lastSprint`, Sprints nach Namen als geplant (höchstens 200), Projekt hybrid, wenn Scrum-Daten kamen.
- Texte in `SCRUM_TEXT` (burn*, vel*, board*, `asTable`, …), Hilfsfunktion `de()` für deutsche Zahlen vor `SCRUM_TEXT`.
- `APP_VERSION = 'V213'`; Live-Projekt V213 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).

## Was in V213 passiert ist

1. Docs geprüft: keine neuen Kommentare. Kurzer Verbindungsabbruch zum Mac am Anfang (Internet), danach weiter.
2. Burndown/Velocity als Grafik, Board mit laufendem Sprint, Spaltenzahlen im Sprint, Inhalt/Suche/Tour.
3. Im Browser geprüft (Live-Projekt, 1440 × 900): Story-Zeilen, Sprint starten, Board, Strg+Enter erledigt (3 von 16 Points), Rad „Zeigt“, Kennzahlen (Burndown 16 → 13), abschließen (Velocity 16/3), Suche „Backlog“, Tour 8 von 18. **Gefunden und behoben:** Zahl lag auf dem letzten Punkt; „7.2“ statt „7,2“; Spaltenzahlen zählten das ganze Board; Burndown abgeschlossener Sprints ohne Zusage und bis Sprint-Ende.
4. Jira-CSV mit Sprint und Story Points hin und zurück (2 Tests).
5. Handbuch Kap. 7, 7.3, Änderungsverzeichnis; Lastenheft F-104 und „Gebaut V213“; Hilfe; `APP_VERSION`; Live-Projekt.

## Offen

- **F-104 Scrum Rest:** Sprint-Bericht/Retro (S9), Termine (S10), Rollen (S11), MSPDI-Sprint, persönliche Kanban-Sheets mit Inside (S12). Idee: leeres Board ohne Kanban-Sheet zeigt bei laufendem Sprint schon die Sprint-Zeile.
- Aus V211: F-64 volle Rahmenfarbe in F-63/F-162; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12.
- **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V212, ab 07.12.)

- **Burndown:** Project Desk › Projekt (agil/hybrid) › Ansicht **Backlog** › Sprint mit Points starten › unten links der Burndown: gestrichelt ideal, durchgezogen Ist, Zahl am letzten Punkt. Eine Story erledigen → Linie fällt. „Werte als Tabelle“ aufklappen.
- **Velocity:** Sprint abschließen → rechts Säulen „Zugesagt“ (Rahmen) und „Erledigt“ (gefüllt) mit Zahlen, punktierte Linie = Schnitt. Der Burndown des abgeschlossenen Sprints behält die Zusage als Umfang.
- **Board im Sprint:** Ansicht **Kanban** bei laufendem Sprint → nur Sprint-Stories, darüber Name, Ziel, Termine, „n von m Points erledigt“. Rad **„Zeigt“** → „Alle Vorgänge“ und zurück. Spaltenzahlen passen zum Gezeigten.
- **Kennzahlen:** im Board Rad „Ansicht“ › Kennzahlen → oben Burndown und Velocity.
- **Inhalt/Suche/Tour:** Ansicht „Inhalt“ zeigt „Product Backlog und Sprints“; Suche „Backlog“ findet es; Tour „Projekte“ Schritt „Scrum: Backlog und Sprints“.
- **Jira:** Exportieren › Jira (CSV) bei einem Projekt mit Sprints → Spalten „Sprint“ und „Story Points“; die Datei wieder importieren → Sprints geplant, Points da, Ansicht Backlog zeigt sie.
- **Bildschirmleser:** Grafik wird als Kurzbeschreibung vorgelesen („Burndown von … noch n Points offen“). **Hoher Kontrast** (Windows): Linien und Säulen sichtbar.
- **Große Monitore:** 27" und 49" – Grafiken nebeneinander, Board mit Sprint-Zeile.

## Commit-Text V213 (e-sources)

**Summary:** `V213: Scrum Teil 2 – Burndown und Velocity als Grafik, Board mit laufendem Sprint, Jira-CSV mit Sprint und Story Points (F-104)`

**Description:**
```
- Burndown und Velocity als Grafik (SprintCharts.tsx) in der Ansicht „Backlog“ und oben in „Kennzahlen“ des Projekt-Boards: Ideal/Ist mit Strichart, Zahlen am Punkt bzw. über den Säulen, Kurzbeschreibung für Bildschirmleser, „Werte als Tabelle“, deutsche Zahlen, hoher Kontrast
- Burndown abgeschlossener Sprints rechnet mit der Zusage und endet am Abschlusstag (wie Jira)
- Kanban zeigt bei laufendem Sprint dessen Stories mit Ziel, Terminen und Fortschritt; Rad „Zeigt“: Sprint · Alle Vorgänge; Spaltenzahlen zählen die gezeigten Karten
- „Product Backlog und Sprints“ im Inhalt und in der Suche (nur agil/hybrid), Tour-Schritt „Scrum: Backlog und Sprints“, Hilfe erweitert
- Jira-CSV: Export und Import von „Sprint“ und „Story Points“ („Story point estimate“), Sprints als geplant, Projekt hybrid
- Im Browser geprüft (Live-Projekt, 1440 × 900); Handbuch Kap. 7 und 7.3, Lastenheft F-104 und „Gebaut V213“
- APP_VERSION V213, Live-Projekt V213, Tests 1126 (72 Dateien), Übergabe V213

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3PHFDUYEtvp4AMMmb
```
