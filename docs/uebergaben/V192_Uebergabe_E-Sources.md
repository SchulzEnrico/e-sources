# Übergabe V192 → V193 E-Sources

Stand: 29.11.2026 · Chat V192 · Nächster Chat: **V193 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V193 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V192“**, **„Gebaut V191“**, **F-148**, **F-250**, **F-237**, **F-248**, **F-249**, **F-206**, **F-105**, **F-90**, **F-246**, **F-247**, **F-154**, **F-245**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs bis V188 wie in `V189_Uebergabe_E-Sources.md` (Links, Slugs, Tab- und Body-Ids), die beiden V190-Docs wie in `V190_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen (in V192 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V193 (ohne Rückfrage):** letzter D1-Rest (F-148, Doc V188 W8): **Dokument als Tab im Portal** (PortalShow: neue Art „Dokument“ neben Seite · Sheets · Projekt, `DocView` im Tab; Rad „Zeigen“ an derselben Stelle) und **Dokument als Reiter im Pad** (Pad-Reiter mit Dokument statt Sheet – Datenmodell vorher prüfen: `Pad.sheets` sind Sheet-Ids; Vorschlag: eigene Liste `Pad.docs` oder Reiter-Kennung `doc:<id>`, Ziehen eines Dokuments `DOC_DRAG` auf den Pad-Kopf öffnet es dort). Ist das Datenmodell nicht eindeutig, Entscheidungs-Doc an der Seite. **Danach D3** (Formatieren, Formeln neu rechnen – wird es knapp, nach der Testphase). Ziel bis Do 03.12. **Alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (in einer F-Zeile keine eckigen Klammern im Vermerk). Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) und `npm audit` erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nur in leeren Ansichten**, NF-08, F-231, **neue Zeichen im Code immer mit U+FE0E**, **Eisenhower nur persönlich**, **Gesamtkonzept des Designs und Accessibility immer mitdenken**. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V192_…`, kleine Punkte aus `V74_`–`V192_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein; Summary, Description und Begrüßungstext immer vollständig im Chat. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/). **Chat-Platz:** `tabs.create` druckt einen großen Snapshot – nur einmal öffnen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **57** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V192: **965** grün (**57** `*.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht – tsc genügt. Der Test-Ersatz kennt kein `toBeCloseTo`.

**PDF eines Docs ablegen:** wie V190. In `docs/Arbeitspakete` liegen 55 Entscheidungs-PDFs (V192 ohne neues Doc).

**Browser-Hinweise V192:** Cockpit „Notizen“ erreicht man über die Fokusanzeige (`button` „Fokusanzeige …“) und das Rad „Ansicht im Cockpit“ (Pfeil links, bis „Notizen“; das Rad braucht kurz, bis der Inhalt wechselt). Dort Rad „Was das Cockpit „Notizen“ zeigt …“ → „Dokumente“ (`.dlist`). Im Testmodus gibt es keine Dokumente und keine Notizen – Main Stage dort mit einem Portal prüfen („Main Stage …“ in der Übersicht des Task Desks). Im Eisenhower-Pad gibt es einen Knopf mit Namen „Rückgängig“ (`mcell--br`) – Meldungs-Knöpfe über `.toast--at` ansprechen. In der Konsole stehen React-Warnungen „two children with the same key“ aus `Pad.tsx` (eine Sheet-Id) – vermutlich schon vor V192, prüfen.

## Technik V192

- **Main Stage im Task Desk (F-250 L6):** `workspace/taskStage.ts`: `TaskStage = { kind: 'doc' | 'note' | 'portal'; id }`, `taskStageOf(ws, desk)` liest `deskNotes[desk].tasks` (aktives Layout `.stage`), `setTaskStage` (über `inRealm` + `NL.setLayoutStage`), `stageAlive` (Dokument/Notiz da, Portal in `panelsIn(ws.panels, desk)`), `stageName`, `withStageLeaf(tree, on)` (Blatt `STAGE_LEAF` = `'@stage'` links 60 %), `stageChoices(ws, desk, q)`. `NotesLayout.stage` (storage.ts liest es, Kopie und „aus aktuellem“ übernehmen es, `cloneContent` behält das Blatt, `notesLayoutView` zeigt Kachel `stage: true`). `noteTree.placeNew(…, { keep })`: neue Pads teilen nie die Stage (allein: 60/40, sonst größte andere Kachel). Aktion `taskStage { desk, stage, tree, key }` setzt Stage und Baum zusammen.
- **App:** `taskStage` (nur `tasksMode`, nur wenn `stageAlive`), Ids für `syncNoteTree` mit `@stage`, `noteName('@stage')` = „Main Stage“, Anfasser-Knöpfe auch für die Stage, `putOnStage(st | null, at)` mit Meldung am Ort und „Rückgängig“, `stagePick` (Auswahl), `stageBox(rect)`. `TaskStageView` steht in `<main>` **vor** `{content}` (gleiche Portal-Id wie im verdeckten Source Desk – `querySelector` findet so zuerst die Stage); Portal = `frame(meta)`. CSS: `.area.is-tasks > :not(…)` lässt `.tstage`, `.tspick__veil` und `.notedrop` sichtbar. Ausgeblendet in View 2 × 2/2/Solo und im Pad-Vollbild.
- **Bausteine:** `components/TaskStage.tsx` (`TaskStageView`: Kopf fokussierbar, Alt/⌥+Pfeil = `noteSwap('@stage')`, Alt/⌥+Umschalt+Pfeil = `noteEdge`; `StagePick`: Dialog, Suchfeld, drei Gruppen, Pfeile/Pos1/Ende, Enter, Esc gibt den Fokus zurück). `TaskDesk` Prop `stage { name?, onOpen(at) }` (Knopf `.tdk__stagebtn` in Leiste und Übersicht). `DocDialog` Prop `onStage` (Knopf „Auf die Main Stage“, nur im Task Desk). Texte `TASK_STAGE_TEXT`.
- **D1-Reste (F-148):** `docs.ts` neu `DOC_DRAG` (`application/x-es-doc`), `DOC_OPEN_EVENT` (`es-doc-open`, App → `setDocOpen`), `attachDocRef`, `detachDocRef`, `docBound`, `docsToAttach`, `notesWithDoc`, `docsList`. `components/NoteDocs.tsx`: `NoteDocChips` (in `NoteTab` nach den Handschrift-Chips; Ablage-Ziel für `DOC_DRAG`, Meldung am Ort mit Rückgängig, Änderungen per `noteEdit` `attach`), `DocsList` (Cockpit), `openDoc`, `dragDoc`. `NotesCockpit`: Zustand `show` ('pads' | 'docs'), Rad „Zeigen“ (`ModeWheel`) oben in `.radar__side` – auch ohne Pads. Texte `NOTE_DOCS_TEXT`.

- **Docks eingeklappt (Enrico 13:08–13:13):** „Sobald es zwei Docks gibt …“ – sie klappen gemeinsam (ein Zustand `dockSt.folded`), werden aber eingeklappt **nie zusammengefasst**: je Teil eine eigene Lasche `.dock__tab.dock__tab--part[data-part]` mit eigenem `.dock__open` und Buchstaben; `peekPart` merkt, welche Lasche überfahren wurde, die Vorschau zeigt nur dieses Dock. Farbe der Lasche = aktive Pad-Kopfzeile (Akzent-Verlauf), Klasse `.sunken`. Vorn liegendes Pad je Lasche `.dock__mono.is-on` mit Akzent-Rahmen.

## Was in V192 passiert ist

1. Docs K14–V190 ohne neue Kommentare.
2. Main Stage im Task Desk gebaut (F-250 jetzt ●). Im Browser (Testmodus) geprüft: Auswahl öffnet sich, Portal „H 1.1“ auf die Stage, To-do und Eisenhower rechts daneben (Stage 602 px von 1016, Pads 398 px), nach Fix teilt ein neues Pad nie die Stage (vorher 50/50), Alt/⌥+Umschalt+→ verschiebt die Kante (+50 px), Esc gibt den Fokus an „Anderer Inhalt …“ zurück, × und „Rückgängig“ am Ort.
3. D1-Reste teilweise: Dokument-Chips in der Notiz, Filter „Dokumente“ im Cockpit „Notizen“ (geprüft: Rad „Zeigen“, leere Liste mit Hinweis), „Auf die Main Stage“ im Dokument-Fenster.
4. Docks (Enrico 13:08–13:13): eingeklappt zwei getrennte Laschen, Farbe der aktiven Kopfzeile, Stil „sunken“ (im Testmodus mit einer Lasche geprüft: Klasse `sunken`, Akzent-Verlauf).
5. Hilfe „Aufgaben und Task Desk“ und „Dokumente“, Tour „Desk-Ansichten“, Handbuch Kap. 5, Lastenheft (F-148, F-250, „Gebaut V192“). Neu `taskStage.test.ts` (7), `docLinks.test.ts` (4). `APP_VERSION = 'V192'`, Live-Projekt V192 (218 F-Punkte, 155 fertig, 28 teilweise, 31 offen).

## Offen

- **V193:** Dokument als Tab im Portal und Reiter im Pad (W8), dann D3. Termin Fr 04.12.
- Main Stage: in den Views 2 × 2/2/Solo ausgeblendet; Kopf ziehen (andocken) geht nur für Pads – die Stage bewegt sich per Tastatur (Alt/⌥+Pfeil) oder durch Ziehen eines Pads auf sie (Mitte = tauschen).
- Portal auf der Stage: dasselbe Portal liegt verdeckt im Source Desk – die Seite lädt dann zweimal (prüfen, ob die verdeckte Kopie pausiert werden kann).
- **Glossar-Bild** „Task Desk“ fehlt (TermPic `modes` kennt nur drei Ansichten).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **F-90 Rest, Z21 als Regel, F-91 Team-Timer, Stundenzettel im Projekt-Cockpit** – wie V187.

## Prüfliste für Enrico (zusätzlich zu V77–V191, Testphase ab 07.12.)

- **Main Stage im Task Desk:** „Main Stage …“ (Leiste „Alle Aufgaben“ bzw. Übersicht) → Auswahl mit Dokumenten, Notizen, Portalen; Suchfeld, Pfeile, Enter, Esc. Ein Word-Dokument, eine Notiz und ein Portal nacheinander auf die Stage („Anderer Inhalt …“), Meldung „… liegt jetzt auf der Main Stage“ mit Rückgängig am Ort; × nimmt sie herunter, Rückgängig holt sie zurück.
- **Kacheln um die Stage:** Stage links 60 %, neue To-do/Kanban/Eisenhower teilen sich den Platz daneben, nie die Stage; Kante zwischen Stage und Pads ziehen; Fokus in den Stage-Kopf, Alt/⌥+Pfeil tauscht, Alt/⌥+Umschalt+Pfeil zieht die Kante; „Gleich verteilen“.
- **Layouts merken die Stage:** Aufgaben-Layout wechseln (z. B. „Fokus“) → keine Stage; zurück → Stage mit Inhalt und Lage wieder da; Layout kopieren → Kopie hat die Stage; Vorschau im Cockpit „Layouts“ zeigt die Kachel „Main Stage“ (Scheinwerfer).
- **Inhalt weg:** Dokument entfernen bzw. Portal schließen → Stage verschwindet, Pads füllen die Fläche.
- **Dokument-Fenster im Task Desk:** Knopf „Auf die Main Stage“ legt das Dokument auf die Stage.
- **Dokumente in der Notiz:** Chips mit Art; Klick öffnet; × löst den Verweis (Rückgängig am Ort); „hängt am Vorgang“ ohne ×; „+ Dokument …“ mit Suche, Pfeilen, Enter, Esc; Dokument aus dem Cockpit auf die Notiz ziehen (gestrichelter Rahmen „Hier ablegen …“).
- **Zwei Docks eingeklappt:** Pad im Source Desk ins Dock, Aufgaben-Pad im Task Desk ins Dock bzw. offen → im Source Desk zwei getrennte Laschen untereinander (nie eine), jede mit eigenem Ausklapp-Knopf; Ausklappen öffnet beide; Überfahren einer Lasche zeigt nur dieses Dock; Laschen in der Farbe der aktiven Kopfzeile, eingesenkt.
- **Cockpit „Notizen“ › Dokumente:** Rad „Zeigen“ rechts oben (auch ohne Pads), Liste neueste zuerst mit Art, Größe, „hängt an n Notizen“, Datum; Filterfeld; Pfeile, Pos1/Ende, Enter öffnet; im schmalen Cockpit nur Name, Art, Größe.

## Commit-Text V192 (e-sources)

**Summary:** `V192: Main Stage im Task Desk (F-250 L6), Dokumente an Notizen, Filter „Dokumente“ im Cockpit „Notizen“ (F-148 D1), zwei getrennte Dock-Laschen`

**Description:**
```
- Main Stage im Task Desk: Dokument, Notiz oder Portal groß links in den Kacheln (Blatt @stage, 60 %), Aufgaben-Pads ordnen sich darum und teilen nie die Stage; Auswahl „Was soll auf die Main Stage?“, Rückgängig am Ort, Alt/⌥+Pfeil und Alt/⌥+Umschalt+Pfeil
- Jedes Aufgaben-Layout merkt sich seine Main Stage (Inhalt und Lage), Kopien übernehmen sie, Vorschau im Cockpit „Layouts“ zeigt sie
- „Auf die Main Stage“ im Dokument-Fenster (Task Desk)
- Dokumente an Notizen als Chips: öffnen, Verweis lösen mit Rückgängig, „+ Dokument …“, Ziehen aus dem Cockpit
- Cockpit „Notizen“: Rad „Zeigen“ Pads · Dokumente mit Liste aller Dokumente (auch ohne Pads)
- Docks: eingeklappt zwei getrennte Laschen statt einer zusammengefassten, Farbe der aktiven Kopfzeile, Stil „sunken“
- Hilfe, Tour, Handbuch Kap. 5, Lastenheft (F-148, F-250 ●, „Gebaut V192“), APP_VERSION V192, Live-Projekt V192, Tests 965 (neu taskStage.test.ts, docLinks.test.ts), Übergabe V192

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7qxycCFhPEZzw8wHe
```
