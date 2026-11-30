# Übergabe V208 → V209 E-Sources

Stand: 30.11.2026 · Chat V208 · Nächster Chat: **V209 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V209 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V208“**, **„Gebaut V207“**, **F-37**, **F-25**, **F-209**, **F-230**, **F-231** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…` – nur auf neue Kommentare prüfen, in V208 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V209 (Enrico fragen, sonst so):** weitere kleine ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Die meisten übrigen ◐ warten nur noch auf Enricos Prüfung (F-210, F-215, F-216, F-226, F-236) oder hängen an Konten/Desktop-App (F-07, F-91, F-189 Touch, F-200 Stufe 2, F-211). Kandidaten: F-209 Export in Asana/Jira-CSV (eher klein), F-104 Scrum (nach 04.12.), F-116 Space/Case-Rest, F-207 Anteil im Heimat-Desk als Doc nach 04.12. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V208: **1084** grün (**69** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V202 ohne neue Kommentare (V171, V181, V183, V184, V188: nur alte, beantwortete Fäden). In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V208 ohne neues Doc).

**Browser-Hinweise V208 (zusätzlich zu V198–V207):**
- Erster `browser_repl`-Aufruf: `browser.tabs.create("http://localhost:2910/?test=voll")` (ohne offenen Tab geht `getActive` nicht; `about:blank` öffnet den Browser nicht). Danach `setViewportSize({width:1440,height:900})`, am Ende `null`.
- Das Zahnrad „Einstellungen“ steckt bei 1440 px in der eingeklappten Kopfleiste – „Einstellungen öffnen“ aus der Suche klappt sie jetzt selbst auf.
- „Source speichern“: im Portal `button[aria-label="Source in der Library speichern"]` per `evaluate(b => b.click())`; Rad „Öffnen“ hat die Id `bm-open` (dreht im eingebauten Browser wie alle Räder nicht).
- Projekt-Import im Testmodus: `input[type=file][accept*=".ics"]` mit `DataTransfer` füllen und `change` auslösen; danach Seite neu laden.

## Technik V208

- **F-37 Öffnen je Source:** `workspace/sourceOpen.ts` (+ Test): `SourceOpen` ('auto' | 'portal' | 'out'), `openOf`, `sourceAt(ws, url)` (nur Sources mit eigener Wahl, Vergleich über `sameUrlKey`), `autoOutside`, `opensOutside(ws, url)` (eigene Wahl vor `isBlocked`), `withOpen`, `openHint`. `Bookmark.open?: 'portal' | 'out'`; `saveBookmark`: vorhandener Schlüssel `open` (auch undefined) setzt die Wahl, sonst bleibt sie; `storage.ts` übernimmt nur gültige Werte. `inLauncher` folgt der Wahl. App: `takeSent`, `openHit`, `openSourceUrl`, `isBlocked`-Prop an `PanelFrame` = `opensOutside`; `onOpenBookmark` öffnet Sources mit „Außerhalb“ direkt per `launch`; `onEmbed` ändert bei Sources mit eigener Wahl diese Wahl. `Search.tsx` nutzt `opensOutside`. Editor: `.bm-open` mit `.bm-open__label` und `ModeWheel` `id="bm-open"`, Erklärsatz `#bm-open-hint` (`aria-live`). Texte `SOURCE_OPEN_TEXT` (`wheel`, `nameAuto`, `namePortal`, `nameOut`, `autoIn`, `autoOut`, `portal`, `changed`, `out`).
- **F-25 Rest:** HelpRun `settings`, Hilfe-Eintrag „Einstellungen öffnen“ (Symbol `settings`), in App `openGear(then?)` mit `ovfReveal` aus `components/Overflow.tsx`; `openPauseSettings` nutzt es ebenfalls.
- **F-209 CSV weiterer Dienste:** `tableFiles.ts` `COLS` erweitert (name: summary, content, aufgabenname …; res: assignee, zugewiesen an, responsible …; due: fälligkeitsdatum, date; level: indent; neu `group`, `status`, `doneAt`, `tags`, `type`), `TaskIn.state`/`tags`, in `build` Zustand und Tags; `csvTasks`: Labels aus allen gleichnamigen Spalten, Gruppen als Sammelvorgänge (nur ohne `level`/`code`), Todoist-Zeilenarten, Planner „Progress“ als Statustext, „Nicht begonnen“ bleibt offen.
- Hilfe `sourceOpen` (Symbol `external`), `settings`, `projectExchange` erweitert; Tour „Verhalten von Sources“ (Schritte Stern und Launcher); Handbuch Kap. 3, 7.3, 10 und Zeile V208; `APP_VERSION = 'V208'`; Live-Projekt V208 (218 F-Punkte, 168 fertig, 18 teilweise, 28 offen).

## Was in V208 passiert ist

1. Docs K14–V202 ohne neue Kommentare; Tests 1070 grün.
2. F-37 komplett (✓): Wahl je Source, wo sie aufgeht. Im Browser (Testmodus) Rad und Erklärsatz geprüft; Logik mit 9 Tests.
3. F-25 komplett (✓): „Einstellungen öffnen“ über die Suche – dabei Fehler gefunden und behoben: Steckt das Zahnrad in der eingeklappten Kopfleiste, ging das Menü unsichtbar auf (auch bei „Verdecktes pausieren einstellen“). Im Browser geprüft.
4. F-209: CSV-Import aus Asana, Jira, Planner und Todoist (5 neue Tests, im Browser mit Asana-Datei geprüft: 5 Vorgänge, 1 Person).
5. Vermerke angeglichen: F-230 (CSV/iCal seit V141 gebaut), F-231 (✓, K1–K14 gebaut).
6. Lastenheft („Gebaut V208“), Handbuch, Hilfe, Tour, `APP_VERSION`, Live-Projekt V208.

## Offen

- **F-209 Rest:** Export im Format von Asana/Jira (CSV) – klein; Schnittstellen mit Konten später.
- **F-207 Anteil im Heimat-Desk:** Gestaltungsfrage → Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- Formeln: eigene Funktionen (LAMBDA) und Vorlagen in der Sammlung – später, Enrico fragen.
- Räder im eingebauten Browser per Skript nicht drehbar – nur Testumgebung; auf Geräten prüft Enrico ab 07.12.
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- F-91, F-211, F-19: an F-81. F-198/F-199: später.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V207, ab 07.12.)

- **Öffnen je Source:** Source bearbeiten (✎ oder Stern) → unter „Nie pausieren“ Rad **„Öffnen“**: „Automatisch“ nennt darunter, was heute passiert. Eine Wikipedia-Seite auf „Außerhalb“ → aus der Library des Portals angeklickt geht sie im neuen Tab/Fenster auf und steht im Launcher; andere Wikipedia-Seiten bleiben im Portal. Eine github.com-Seite auf „Im Portal“ → sie verschwindet aus dem Launcher und lädt im Portal (bleibt das Portal leer, sperrt die Seite selbst – dann zurück auf „Automatisch“).
- **Menü ⋮ im Portal** bei einer Source mit eigener Wahl: „… als gesperrt merken“ bzw. „… doch hier anzeigen“ → Meldung „… geht ab jetzt außerhalb/im Portal auf (Wahl bei der Source)“.
- **Einstellungen über die Suche:** Strg/⌘+K, „Einstellungen“ → Enter: Zahnrad-Menü geht auf (auch bei schmalem Fenster, die Kopfleiste klappt auf), Fokus auf dem ersten Eintrag, Esc schließt.
- **Verdecktes pausieren einstellen** (Hinweis am Pause-Zeichen) bei schmalem Fenster: Menü sichtbar, Fokus auf „Verdecktes pausieren“.
- **Import aus Asana/Jira/Planner/Todoist:** je eine echte CSV-Datei über „Importieren …“ → Abschnitte/Buckets als Sammelvorgänge, erledigte Aufgaben erledigt, Labels als Tags, Zuständige als Personen. Planner: Excel-Export erst als CSV speichern.

## Commit-Text V208 (e-sources)

**Summary:** `V208: Öffnen je Source (F-37), Einstellungen über die Suche (F-25), CSV-Import aus Asana, Jira, Planner und Todoist (F-209)`

**Description:**
```
- F-37: Rad „Öffnen“ (Automatisch · Im Portal · Außerhalb) im Fenster „Source speichern/bearbeiten“ – die Wahl je Source geht vor der Domain; Launcher, Suche, Notizen, „An E-Sources senden“ und Portal folgen ihr; ⋮-Einträge zum Einbetten ändern bei solchen Sources deren Wahl
- F-25: Funktion „Einstellungen öffnen“ in der Suche; Zahnrad in der eingeklappten Kopfleiste geht jetzt sichtbar auf (auch „Verdecktes pausieren einstellen“)
- F-209: CSV-Import erkennt Asana, Jira, Planner und Todoist – Abschnitte/Buckets als Sammelvorgänge, Status, Labels als Tags
- Lastenheft: Vermerke F-230 und F-231 angeglichen, „Gebaut V208“; Hilfe, Tour „Verhalten von Sources“, Handbuch Kap. 3, 7.3, 10
- APP_VERSION V208, Live-Projekt V208, Tests 1084 (69 Dateien, neu sourceOpen.test.ts), Übergabe V208

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5HVYj8ox6MSqdBbTs
```
