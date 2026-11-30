# Übergabe V211 → V212 E-Sources

Stand: 30.11.2026 · Chat V211 · Nächster Chat: **V212 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V212 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V211“**, **„Gebaut V210“**, **F-104**, **F-64** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, **neu Doc V211** unten). **Zuerst Doc V211 (Scrum) auf Antworten/Kommentare prüfen** – „io“ heißt: alle Vorschläge übernehmen und das Doc nachziehen; die anderen Docs nur auf neue Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V212:** ist Doc V211 beantwortet, **Scrum (F-104) nach Enricos Antwort bauen** (Vorschlag Option B: Sprints am Projekt, Vorgänge = Stories, Story Points, Ansicht „Backlog“, Burndown/Velocity in „Kennzahlen“, Sprint abschließen wie Jira) – Datenmodell zuerst mit Tests (`Project.sprints`, Vorgang `sprint`/Story Points, `storage.ts` geprüft laden, Abgleich, Jira-CSV/MSPDI-Feld „Sprint“). Ist es nicht beantwortet, Enrico fragen. Neue Wünsche von Enrico gehen vor. Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V211: **1111** grün (**71** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V210 ohne neue Kommentare. **Neu Doc V211 „E-Sources – Scrum (F-104), V211“** https://claude.ai/artifact/FmT8yUmWXLeJwugdTwAxWv (Doc-Slug `7794c660-bae6-4e87-9bfe-3be236d73f0b`, Tab `4cb70a49-1db7`, Body-Knoten `cfacc307-f44b`; Query: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, `payload {under: {object: node, id: <Body-Knoten>}}`) – Optionen A/B/C, Fragen S1–S12, **Antwort offen**. In `docs/Arbeitspakete` liegen **60** Entscheidungs-PDFs (neu `V211_Scrum.pdf`). PDF-Weg diesmal direkt im VM: Markdown nach `$HOME/pdfw`, `pandoc` → `.docx` → `soffice --headless --convert-to pdf` → `docs/Arbeitspakete/`.

**Browser-Hinweise V211 (zusätzlich zu V198–V210):**
- Erster `browser_repl`-Aufruf: `browser.tabs.list()`; dann `browser.tabs.create('http://localhost:2910/?test=voll')` (ohne Adresse scheitert es, wenn der Browser zu ist), danach `page.setViewportSize({width:1440,height:900})`.
- Der Testmodus startet im Note Desk: Rad `getByRole('slider', {name: 'Arbeitsweise dieses Desks'})` → `press('End')` = Sources.
- Portal-Optionen liegen oft in der eingeklappten Kopfleiste: per `evaluate` `section.querySelector('button[aria-label="Portal-Optionen"]').click()`, Menüeinträge ebenfalls per `evaluate` (`[role^="menuitem"]` nach Text) klicken.
- Tastenkürzel: `Alt+Shift+G` (nicht `KeyG`). Zahnrad: Suche „Einstellungen“ → Treffer „Einstellungen öffnen“; Rad `getByRole('slider', {name: 'Zurücktreten'})`.

## Technik V211

- **F-64 Rest:** `groups.ts` `fillTree(tree, slots, shows)` → `{ tree, gone }` oder null (importiert `./tree`). App: `groupFill` (useMemo nach `groupSleeps`; nur `groupMode === 'hide'`, `mode.kind === 'area'`), in der Darstellung `gone`/`fillRect`, `onSlot` aus solange `groupFill` (keine Griffe, Ablagen, Größen-Fläche), Tastatur-Reihenfolge `T.readingOrder(groupFill?.tree ?? shownView.tree)`. Texte `GROUP_TEXT.modeSaid.hide`, `modeHints.hide`. Tour `start` Schritt `groups` nach `view` (Ziel `.toolbar .tb-groupbox, main section[data-panel-id]`). Hilfe `settings` (Wörter „Zurücktreten“ u. a.), `portalGroups` (Text „Aus“). CSS `.menu__wheel > .pgroups__mode { display: contents; }`. Tests in `groups.test.ts` (+2).
- `APP_VERSION = 'V211'`; Live-Projekt V211 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).

## Was in V211 passiert ist

1. Docs K14–V210 ohne neue Kommentare; Tests 1109 grün.
2. F-64 Rest gebaut und im Browser geprüft (Gruppe aus Portal 1 und 6 füllt bei „Aus“ den Desk, „Alle“ bringt die 10 Portale wie vorher zurück); Tour-Schritt „Gruppen“; „Zurücktreten“ über die Suche und im Zahnrad gleich ausgerichtet. F-64 ✓.
3. ◐-Punkte gesichtet: fast alle warten nur auf Enricos Prüfung oder auf Konten/Desktop-App. Enrico wählte Scrum (F-104) → Entscheidungs-Doc V211, PDF abgelegt.
4. Lastenheft (F-64 ✓, F-104, F-200 in der Liste oben ✓, „Gebaut V211“), Handbuch (Kap. 2, 10, 11, Zeile V211), Hilfe, Tour, `APP_VERSION`, Live-Projekt V211.

## Offen

- **F-104 Scrum:** Antwort auf Doc V211 abwarten, dann bauen (3–4 Chats).
- F-64: volle Rahmenfarbe je Gruppe geht in F-63/F-162 auf. Bei „Aus“ werden Seiten zurücktretender Portale beim Zurückschalten neu geladen (sie ruhen) – so gewollt wie bei „Pausiert“.
- Aus V210: F-200 Brücken-Skript nach der Testphase (mit F-198); Pad als Main Stage – vorige Anordnung nur im Speicher; im Task Desk mit gesetzter Main Stage prüfen.
- F-209 Rest: Schnittstellen mit Konten später, Prüfung mit echten Dateien ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V210, ab 07.12.)

- **Gruppe füllt den Desk:** zwei Portale per ⋮ › „Zu Gruppe …“ in eine Gruppe → Zahnrad › „Zurücktreten: Aus“ → Rad „Gruppe“ auf die Gruppe: nur sie ist zu sehen und füllt den Desk; Rad auf „Alle“: dein Aufbau ist wie vorher. Solange die Gruppe den Desk füllt, ändern Kanten und Ziehen nichts.
- **Tour:** Hilfe › Tour starten – nach „View“ kommt „Gruppen“ (zeigt aufs Rad „Gruppe“ oder, ohne Gruppen, aufs erste Portal).
- **Suche:** „Zurücktreten“ findet „Einstellungen öffnen“.
- **Zahnrad:** „Zurücktreten“ steht links wie „Sichtbares pausieren“.
- **Große Monitore:** auf 27" und 49" mit Gruppe und „Aus“ gegenprüfen.

## Commit-Text V211 (e-sources)

**Summary:** `V211: Gruppe füllt bei „Aus“ den Desk (F-64 ✓), Tour-Schritt „Gruppen“, Entscheidungs-Doc Scrum (F-104)`

**Description:**
```
- F-64 Rest: bei „Zurücktreten: Aus“ füllt die hervorgehobene Gruppe den Desk – nur in der Anzeige, der gespeicherte Aufbau bleibt; „Alle“ bringt ihn unverändert zurück; solange gefüllt, keine Griffe und Ablagen
- Tour-Schritt „Gruppen“ in der Einführung (Rad „Gruppe“, sonst erstes Portal)
- „Zurücktreten“ über die Suche (Einstellungen öffnen) und im Zahnrad links ausgerichtet wie die Nachbarn
- Entscheidungs-Doc V211 „Scrum (F-104)“ mit Optionen A–C und Fragen S1–S12, PDF in docs/Arbeitspakete
- Hilfe, Handbuch Kap. 2, 10, 11; Lastenheft „Gebaut V211“, F-64 ✓, F-200-Vermerk angeglichen
- APP_VERSION V211, Live-Projekt V211, Tests 1111 (71 Dateien), Übergabe V211

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7Ad6jc7Q6PyTF4XLs
```
