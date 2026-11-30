# Übergabe V209 → V210 E-Sources

Stand: 30.11.2026 · Chat V209 · Nächster Chat: **V210 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V210 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V209“**, **„Gebaut V208“**, **F-64**, **F-200**, **F-209**, **F-225** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, **neu Doc V209** unten – nur auf neue Kommentare prüfen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V210 (Enrico hat die Reihenfolge am 30.11. festgelegt: „Erst F-225 und dann F-64 und dann F-200“):** **F-200 Stufe 2 – Entwickler-Modus** (Lastenheft F-200: „Stufe 2 – Untersuchen“ = Code und Elemente der Seite in einem daneben liegenden Slot; „Stufe 2 – Werkbank“ = Terminal-Look u. a.). Vorher klären, was davon im Browser ohne Erweiterung geht (fremde Seiten im iframe sind nicht lesbar – Same-Origin); ist das unklar, Entscheidungs-Doc an der Seite (Optionen, Fragen mit Vorschlag, Spalte „Antwort Enrico“, PDF nach `docs/Arbeitspakete/`). Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V209: **1093** grün (**70** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V202 ohne neue Kommentare. **Neu Doc V209 „E-Sources – Portal-Gruppen (F-64), V209“** https://claude.ai/artifact/5zbrQ1KhNKrQHzq7WVRX12 (Doc-Slug `286f6d79-521c-4e73-9904-a26ed21bf959`, Body-Knoten `938a6147-21b3`; Query: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, `payload {under: {object: node, id: <Body-Knoten>}}`) – entschieden (Enrico 09:47: „Wir bauen vorerst so wie deine Vorschläge lauten und passen dann nach dem Testzeitraum an“), G1–G9 „Vorschlag ✓“. In `docs/Arbeitspakete` liegen **58** Entscheidungs-PDFs (neu `V209_Portal_Gruppen.pdf`).

**Browser-Hinweise V209 (zusätzlich zu V198–V208):**
- Projekt-Import im Testmodus: `input[type=file][accept*=".ics"]` mit `DataTransfer` (CSV-Text als `File`) füllen und `change` auslösen – legt Projekt und Desk an (Popup wird blockiert, Desk erscheint trotzdem). „Exportieren …“: Knopf „Desk „…“: Inside …“ in der Kopfleiste → Menüeintrag „Exportieren …“ → `.pjx__ask`.
- Portal-Optionen (⋮) stecken bei 1440 px im Überlauf: erst `getByRole('button', { name: /^Portal-Kopf:/ })` im Portal klicken, dann „Portal-Optionen“.
- `page.keyboard.press('Alt+Shift+g')` geht (nicht `Alt+Shift+KeyG`).
- Rad „Zurücktreten“ dreht im eingebauten Browser nicht – Modus „Pausiert“/„Aus“ dort nicht geprüft (Prüfliste).

## Technik V209

- **F-209 Export:** `tableFiles.ts` `exportAsanaCsv`, `ASANA_HEAD`, `exportJiraCsv`, `withAncestors`; Import: `COLS.key`/`COLS.parent`, `byParent` in `csvTasks` (Kennungen aus allen Schlüssel-Spalten, sonst Name der nächsten Zeile davor; Kreise → Wurzeln; Wurzeln mit Abschnitt weiter als Sammelvorgang). `baseName` entfernt `.asana`/`.jira`. `ProjectExchange.tsx`: Arten `asana`, `jira`. Texte `EXCHANGE_TEXT.pickAsana` … `exportedJira`.
- **F-64:** `workspace/groups.ts` (+ `groups.test.ts`), Typen `PortalGroup`, `GroupMode`, `Workspace.deskGroups`/`groupOn`/`groupMode`, `Case.group`; `storage.ts` lädt alles geprüft, `DEVICE_FIELDS` + `groupOn`; `transferParts.ts`; Aktionen in `useWorkspace.ts` (`casePick` → `applyCaseGroup`). App (DeskApp): `groupNow`, `groupMode`, `groupWake` (Klick/„Doch zeigen“ weckt bis zum nächsten Wechsel), `recedes`, `groupSleeps` (fließt in `asleep`/`awake` des Portals), `pickGroup`; Rad „Gruppe“ (`.tb-groupbox`) nach dem Solo-Rad, nur `!tileMode && !projectsMode`; Alt/⌥+Umschalt+G vor Alt+G; HelpRun `groupNext`; Rad „Zurücktreten“ im Zahnrad nach „Sichtbares pausieren“. `PanelFrame`: Prop `groups` (`PanelGroups`), Menüseite `groups`, Streifen `.win__groups`, Klassen `win--recede`, `win--recede-<mode>`, `aria-description`, Überlagerung `.win__hidden` bei „Aus“. `components/PortalGroups.tsx`: `GroupManager` (Cockpit „Layouts“, `DeskLayouts.tsx`), `GroupMode`. `Cases.tsx`: Auswahl „Gruppe hervorheben“ je Case. Icon `groups`, Texte `GROUP_TEXT`, `TERMS.portalGroup`, Beispiel „gruppe“, Hilfe `portalGroups`.
- `APP_VERSION = 'V209'`; Live-Projekt V209 (218 F-Punkte, 168 fertig, 19 teilweise, 27 offen).

## Was in V209 passiert ist

1. Docs K14–V202 ohne neue Kommentare; Tests 1084 grün.
2. F-209: Export als Asana- und Jira-CSV, Import mit Eltern-Verweisen (+4 Tests); im Browser Jira-CSV importiert und exportiert.
3. F-225: war schon fertig (P4/P6/P9 V106) – Vermerk angeglichen.
4. F-64: Entscheidungs-Doc V209 (Option B), Enrico: Vorschläge übernehmen; gebaut (+5 Tests); im Browser geprüft: anlegen, Streifen, Rad, Alt/⌥+Umschalt+G, Verwaltung mit Umbenennen, Löschen, Rückgängig.
5. Lastenheft, Handbuch (Kap. 2, 7.3, 12, Zeile V209), Hilfe, Glossar, `APP_VERSION`, Live-Projekt V209.

## Offen

- **V210: F-200 Stufe 2** (siehe Startanweisung).
- F-64 Rest: „Aus“ lässt den Platz frei – die Gruppe füllt den Desk noch nicht; volle Rahmenfarbe je Gruppe mit F-63; Tour-Schritt für Gruppen fehlt.
- F-209 Rest: Schnittstellen mit Konten später, Prüfung mit echten Dateien ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205).
- Im eingebauten Browser wurden beim Test die Dateien `Sprint.jira.csv` heruntergeladen (Downloads des eingebauten Browsers) – kann weg.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V208, ab 07.12.)

- **Export für Asana:** Projekt › „Exportieren …“ › „Asana (CSV)“ → in Asana „Importieren › CSV“: Abschnitte = oberste Sammelvorgänge, Aufgaben mit Fälligkeit, Tags, Beschreibung; erledigte Aufgaben erledigt.
- **Export für Jira:** „Jira (CSV)“ → im Jira-CSV-Import Datumsformat „yyyy-MM-dd“, „Issue Id“ und „Parent Id“ zuordnen: Epics, Tasks, Sub-tasks, Status, Labels.
- **Wiedereinlesen:** beide Dateien in E-Sources importieren → gleiche Gliederung (Jira: ab Ebene 3 flach unter dem Task).
- **Portal-Gruppen:** ⋮ › „Zu Gruppe …“ → „+ Neue Gruppe mit diesem Portal“, weitere Portale per Häkchen dazu; Farbstreifen im Kopf; Rad „Gruppe“ in der Kopfleiste und Alt/⌥+Umschalt+G; die übrigen Portale werden blass, Kopf bleibt lesbar, Tab/Fokus macht sie wieder ganz da.
- **Zurücktreten:** Zahnrad › Rad „Zurücktreten“ auf „Pausiert“ (andere Portale ruhen, Klick weckt eines bis zum nächsten Wechsel) und „Aus“ („Ausgeblendet“, „Doch zeigen“, „Alle zeigen“).
- **Verwalten:** Cockpit „Layouts“ › „Gruppen dieses Desks“: Name + Enter, Farbe, ✕︎ mit Rückgängig am Ort, „+ Neue Gruppe“.
- **Case:** „Spaces und Cases“ › Case › „Gruppe hervorheben“ → Case wählen → Gruppe ist hervorgehoben.
- **Zweites Gerät:** Gruppen kommen mit, die hervorgehobene Gruppe nicht (je Gerät).

## Commit-Text V209 (e-sources)

**Summary:** `V209: Export für Asana und Jira (F-209), Portal-Gruppen mit Hervorheben und Zurücktreten (F-64)`

**Description:**
```
- F-209: „Exportieren …“ schreibt auch CSV für Asana (Abschnitte, Eltern-Aufgaben, Tags) und Jira (Epic/Task/Sub-task mit Parent Id, Status, Labels); Import baut die Gliederung aus Eltern-Verweisen (Jira „Parent id“, Asana „Parent task“)
- F-64: Portal-Gruppen je Desk (Doc V209, Option B) – ⋮ › „Zu Gruppe …“, Farbstreifen im Portal-Kopf, Rad „Gruppe“ und Alt/⌥+Umschalt+G, Rad „Zurücktreten“ (blasser · pausiert · aus), Verwaltung im Cockpit „Layouts“, Case hebt seine Gruppe hervor; Wahl je Gerät
- F-225: Vermerk angeglichen (P4/P6/P9 seit V106 gebaut)
- Hilfe „Portal-Gruppen hervorheben“, Glossar „Gruppe“, Handbuch Kap. 2, 7.3, 12; Lastenheft „Gebaut V209“
- APP_VERSION V209, Live-Projekt V209, Tests 1093 (70 Dateien, neu groups.test.ts), Übergabe V209

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q57R4tvuQAeVue7VJJ
```
