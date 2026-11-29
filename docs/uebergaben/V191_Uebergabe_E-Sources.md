# Übergabe V191 → V192 E-Sources

Stand: 29.11.2026 · Chat V191 · Nächster Chat: **V192 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V192 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V191“**, **„Gebaut V190“**, **F-250**, **F-148**, **F-237**, **F-248**, **F-249**, **F-206**, **F-105**, **F-90**, **F-246**, **F-247**, **F-154**, **F-245**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs bis V188 wie in `V189_Uebergabe_E-Sources.md` (Links, Slugs, Tab- und Body-Ids), die beiden V190-Docs wie in `V190_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen (in V191 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V192 (ohne Rückfrage):** **Main Stage im Task Desk** (Doc V190 Task-Desk-Layouts, L6: „wie im Source Desk; Kacheln ordnen sich darum; Layout merkt sich die Main Stage“, Enrico 11:48 „falls man dort auch Portale usw. öffnet“) – Vorschlag: reserviertes Blatt (z. B. `@stage`) im Aufgaben-Baum, das ein Dokument (`DocView`), eine Notiz oder ein Portal zeigt; Baum und Layout tragen es mit; Kacheln ordnen sich darum; Rad/Knopf „Main Stage“ wie im Source Desk. Reicht der Platz nicht für Portale, erst Dokument und Notiz, Portal danach. **Dann die D1-Reste** (F-148): Dokument als Tab im Portal und Reiter im Pad (W8), Ziehen auf Pad/Notiz, Verweis an offener Notiz bzw. am Vorgang (W2/W8), Anhang „doc“ in der Notiz anklickbar, Filter „Dokumente“ im Cockpit „Notizen“ (W13 – `NotesCockpit.tsx` hat noch keine Art-Filter, nur Pads/Kacheln); dann **D3** (Formatieren, Formeln neu rechnen – wird es knapp, nach der Testphase). Ziel bis Do 03.12. **Alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (Achtung: in einer F-Zeile des Lastenhefts keine eckigen Klammern im Vermerk, sonst zählt der Punkt als offen). Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) und `npm audit` erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nur in leeren Ansichten**, NF-08, F-231, **neue Zeichen im Code immer mit U+FE0E**, **Eisenhower nur persönlich**, **Gesamtkonzept des Designs und Accessibility immer mitdenken**. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V191_…`, kleine Punkte aus `V74_`–`V191_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein; Summary, Description und Begrüßungstext immer vollständig im Chat. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/). **Chat-Platz:** `tabs.create` druckt einen großen Snapshot – nur einmal öffnen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **55** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V191: **954** grün (**55** `*.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht – tsc genügt.

**PDF eines Docs ablegen:** wie V190 (Markdown → `device_commit_files` nach `Projects/Claude outputs/` → pandoc → soffice → `docs/Arbeitspakete/`).

**Browser-Hinweise V191:** Die Kopfleiste ist im schmalen Browser-Fenster stark eingeklappt; „Einstellungen“ erreicht man über den Knopf „Kopfleiste: n weitere Elemente“. Die aufgeklappte Leiste bleibt offen und überdeckt das Cockpit – Klicks dann per `locator.evaluate(el => el.click())`. Jede Code-Änderung lädt die Testseite neu (HMR), der Testmodus fängt dann leer an.

## Technik V191 (F-250)

- **Bereiche in `notesLayouts.ts`:** `LayoutRealm = 'notes' | 'tasks'`, `realmWs(ws, desk, realm)` legt im Task Desk das Board `deskNotes[desk].tasks` nach vorn (als `board`) und schiebt die Pads des anderen Bereichs beiseite (Desk-Kennung mit Vorsatz `\u0000hold:`), `inRealm(ws, desk, realm, fn)` führt `fn` aus und stellt zurück (neue Pads im Task-Bereich bekommen `tasks: true`). Alle bisherigen Funktionen (`switchNotesLayout`, `addNotesLayout`, …) gelten unverändert für beide Bereiche. `NotesLayouts.kind: 'tasks'`, Namen über `TASK_LAYOUT_TEXT` (aus `NOTES_LAYOUT_TEXT` abgeleitet). Mitgeliefert: `BUILTIN_TASKS = ['focus', 'week']`, `builtinsOf(realm)`. Notizen-Layout-Wechsel lassen Aufgaben-Pads jetzt liegen (vorher nahmen sie alle Pads des Desks).
- **Aktionen:** `noteTree` und `notes*` mit `realm?`; `padOpen`/`padCreate` mit `own?` (`openSheetInPad(…, { own })` = eigenes Pad statt Reiter im obersten Pad). Speicher: `DeskNotes.tasks` (Dateiformat 16), `parseDeskNotes` liest es.
- **Hauptbaustein:** `tileMode = notesMode || tasksMode`, `tilePads` (Note Desk: alle Pads; Task Desk: `deskPads`), `tileRealm`. Der Note-Desk-Baum (`noteSync`, `noteTree`, `noteViewTree`, Anfasser, Ziehen, Tauschen, Lageplan, Reiter herausziehen, `evenNotes`, Rad „Ansicht“) läuft im Task Desk mit; gespeichert über `realm: tileRealm`. Ohne Pads bleibt die Übersicht (`.tasklayer`), mit Pads steht die Leiste `TaskDesk strip` über `.deskrow` (eigene Höhe, die Kacheln rechnen mit der Restfläche).
- **Cockpit „Layouts“:** `NotesLayoutGroup realm="tasks"` (Klasse `nl--tasks`, Ids mit Vorsatz `tl-`), in `LayoutCockpit` über `onTasksApplied` (App → Overview → DeskLayouts). Menü Einstellungen › „Aufgaben-Layouts …“ im Task Desk.
- **Zwei Docks:** `dockOwn` (`p.docked`) und `dockOther` (Pads des anderen Bereichs), `dockParts`; aufgeklappt zwei `.dock__part` mit Überschrift je halber Höhe, eingeklappt Trennstrich `.dock__sep`. `dockBody(front, list, part, grip, share)`.
- Glossar „Aufgaben-Layout“ (`TERMS.tasksLayout`, Beispiel `aufgaben-layout`), Hilfe „Aufgaben und Task Desk“, Tour „Desk-Ansichten“ und „Dock“, Handbuch Kap. 5.

## Was in V191 passiert ist

1. Docs K14–V190 ohne neue Kommentare.
2. F-250 L1–L5 gebaut: Kacheln, Aufgaben-Layouts („Fokus“, „Wochenplanung“), Leiste „Alle Aufgaben“ mit „Übersicht (n)“, eigenes Pad je Sheet, zwei Docks. Im Browser (Testmodus) geprüft: drei neue Sheets als Kacheln mit Anfassern, Gruppe „Aufgaben-Layouts“, „Wochenplanung“ angelegt (Kacheln 28/32/40 %). Gefunden und behoben: neue Sheets landeten als Reiter im obersten Pad (auch einem Notizblock-Pad, das dadurch in den Task Desk wanderte).
3. Neu `taskLayouts.test.ts` (5 Tests). `APP_VERSION = 'V191'`, Live-Projekt V191 (218 F-Punkte, 154 fertig, 29 teilweise, 31 offen).

## Offen

- **V192:** Main Stage im Task Desk (L6), dann D1-Reste, dann D3. Termin Fr 04.12.
- **Glossar-Bild** „Task Desk“ fehlt (TermPic `modes` kennt nur drei Ansichten).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **F-90 Rest, Z21 als Regel, F-91 Team-Timer, Stundenzettel im Projekt-Cockpit** – wie V187.

## Prüfliste für Enrico (zusätzlich zu V77–V190, Testphase ab 07.12.)

- **Task-Desk-Kacheln:** Im Task Desk „To-do-Liste“, „Kanban-Board“, „Eisenhower-Matrix“ anlegen → drei Kacheln nebeneinander, keine Überlappung; Kanten ziehen (ganze Linie), Kopf ziehen (andocken/tauschen), Alt/⌥+Pfeil, Alt/⌥+Umschalt+Pfeil, Rad „Ansicht“, „Gleich verteilen“ (Alt/⌥+G), Vollbild je Pad, Pad schließen mit Rückgängig am Ort.
- **Leiste „Alle Aufgaben“:** schmal oben, überfällige/heute fällige Karten waagerecht, Neu-Knöpfe (im schmalen Fenster nur Symbole mit Namen für Bildschirmleser), „Übersicht (n)“ öffnet das Cockpit „Aufgaben“; ohne Pads die Übersicht wie bisher.
- **Aufgaben-Layouts:** Cockpit „Layouts“ › Gruppe „Aufgaben-Layouts“ (bzw. Einstellungen › „Aufgaben-Layouts …“ im Task Desk): „Fokus“ und „Wochenplanung“ anlegen und wechseln, zurück zu „Aufgaben-Layout 1“ (alte Kacheln wieder da), Umbenennen, Kopieren, Löschen mit Rückgängig; Notizen-Layouts wechseln lässt die Aufgaben-Pads unberührt.
- **Zwei Docks:** Pad im Source Desk ins Dock legen, in den Task Desk wechseln → oben „Eigene Pads im Dock“, darunter „Pads aus Source und Project Desk“; im Source Desk umgekehrt „Pads aus dem Task Desk“; eingeklappt Trennstrich in der Lasche; Reiter je Gruppe mit Pfeiltasten.
- **Sheet öffnen im Task Desk:** aus Übersicht/Suche → eigene Kachel; liegt es schon in einem Pad, wird dasselbe gezeigt.

## Commit-Text V191 (e-sources)

**Summary:** `V191: Task Desk mit Kacheln und Aufgaben-Layouts wie im Note Desk, Leiste „Alle Aufgaben“, zwei Docks (F-250)`

**Description:**
```
- Task Desk: Aufgaben-Pads gekachelt im eigenen Teilungsbaum (Kanten, Kopf ziehen, Tauschen, Rad „Ansicht“, „Gleich verteilen“), jedes neue Sheet eine eigene Kachel
- Aufgaben-Layouts im Cockpit „Layouts“ (mitgeliefert „Fokus“ und „Wochenplanung“), gespeichert in deskNotes.tasks (Dateiformat 16); Notizen-Layouts lassen Aufgaben-Pads liegen
- Leiste „Alle Aufgaben“ schmal über den Kacheln mit Neu-Knöpfen und „Übersicht (n)“ ins Cockpit „Aufgaben“
- Zwei Docks rechts untereinander: eigene Pads oben, die des anderen Bereichs darunter
- Glossar „Aufgaben-Layout“, Hilfe, Touren, Handbuch Kap. 5, Lastenheft (F-250, „Gebaut V191“), APP_VERSION V191, Live-Projekt V191, Tests 954 (neu taskLayouts.test.ts), Übergabe V191

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q54F5TL2TXZk8Vs4Bd
```
