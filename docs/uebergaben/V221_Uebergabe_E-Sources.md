# Übergabe V221 → V222 E-Sources

Stand: 30.11.2026 · Chat V221 · Nächster Chat: **V222 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V222 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V221“**, **„Gebaut V220“**, **F-251**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`, Doc V218 wie in `V218_…`). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle steht im Reiter `7d863bfe-be86` – lesen mit `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen, Spalte füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug; die 45 Kennungen holt `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_*`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V222:** Neue Wünsche von Enrico gehen vor. F-251 ist bis auf die Geräteprüfung fertig – **Enrico fragen** (Vorschläge: Doc „Abgleich F-230“, Durchgang ICB4-Blätter gegen den Report, Englisch NF-04, Kanban-Board-Ansichten Tabelle/Kalender/Kennzahlen bei 5120 px). F-116 erst nach dem 04.12. bauen. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127 (Vermerke der F-/NF-Einträge im Lastenheft), am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 75 Dateien passen in einen Aufruf; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V221: **1157** grün (**75** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON` (Test F-183). **Neu:** Kommt ein F-Punkt ins Lastenheft, nach `live_project.py` die Zahl in `gpm.test.ts` („zählt alle F-Punkte“, jetzt 215) nachziehen und `gpm` noch einmal laufen lassen – in V219 blieb der Test dadurch rot.

**Docs:** K14–V218 ohne neue Kommentare (geprüft 30.11. ~22:00); Doc V218 weiter **ohne Antwort** (Spalte „Antwort Enrico“ leer). In `docs/Arbeitspakete` liegen **62** Entscheidungs-PDFs.

**Browser-Hinweise (zusätzlich zu V198–V220):**
- Umschalt-Räder: Pfeiltaste dreht und **übernimmt nach dem Ausrollen** (~0,7 s warten), Enter schaltet eine Stellung **weiter** – nicht Pfeil + Enter kombinieren.
- Breiten am Wurzelelement lesen: `document.documentElement.style.getPropertyValue('--note-max')` (auch `--content-max`, `--pad-max`, `--table-max`).
- Projekt-Ansichten erscheinen **unter** der Projektliste; Rad „Ansicht des gewählten Projekts“ (14 Stellungen, `Home` = erste). Gantt-Maßstab: Rad „Maßstab der Zeitachse“.
- Notizblock im Pad: „Neue Notiz“ ist `.nblock__new` (der Name passt auch auf den Home-Knopf unten). Leeres Sheet umwandeln: Rad „Art dieses leeren Sheets …“ + „Übernehmen“.
- Änderungen an `terms.ts`/`App.tsx` laden den Testmodus neu (Beispielprojekt neu anlegen, Arbeitsweise steht dann auf Tasks).
- Kanban-Board im Testmodus: Task Desk › „Kanban-Board …“; Karten über „Karte hinzufügen“ (Text tippen, Enter). Rad „Ansicht“ (`getByRole('slider', {name: 'Ansicht', exact: true})`) mit **Pfeil runter** drehen: Board · Tabelle · Kalender · Zeitleiste · Kennzahlen (Zeitleiste = 4 von 5). In der Zeitleiste legt **Alt+Pfeil rechts** auf einem Chip unter „Ohne Datum“ die Karte auf heute; danach Alt+→ verschiebt, Alt+Umschalt+→ verlängert. Maßstab-Rad: `[id$="-tlscale"]`, `End` = „Ganzes Board“.
- Im Testmodus liegen oft mehrere leere Notizblock-Pads übereinander – „Pad schließen“ legt kein neues an.

## Technik V221

- **Kanban-Zeitleiste „Ganzes Board“ (F-251):** `workspace/kanbanTimeline.ts` – `TlScale` + `'fit'`, neuer Typ `TlLook` (day/week/month), `TL_DAY_W` nur für `TlLook`, `TL_SCALES` mit `fit`; `rangeOf(…, 'fit')`: 3 Tage Rand, mindestens 14 Tage, kein Sprung auf Montag; neu `fillRange(range, avail, maxDayW)` – reicht die Breite für mehr als `maxDayW` px je Tag, wächst der Zeitraum nach rechts. `ticksOf` nimmt `TlLook`. `components/KanbanTimeline.tsx`: `useLayoutEffect` + `ResizeObserver` an `.ktl__scroll` (`clientWidth − LAB(210) − 4`), `range = fillRange(range0, avail, FIT_MAX)`, `dw = fitDayWidth(...)`, `look = fitLook(dw)` für Striche, Monate, Wochenend-Schattierung; bei `fit` an den Anfang scrollen. `sheetPrefs.ts` merkt `tlScale: 'fit'`. Texte `TL_TEXT.scales.fit`/`scaleHint.fit` (`terms.ts` Z. ~2930).
- **Filterfeld der Sheets:** `App.css` Z. 7990 `.sheet__find { max-width: 40em }` (gilt für Kanban, Eisenhower usw.; Notizblock-Liste ist ohnehin schmaler).
- Hilfe `kanbanTimeline` (Text, Suchwörter, Frage „Wie sehe ich alle Karten der Zeitleiste ohne Scrollen?“). Handbuch Kap. 5 (Zeitleiste), Kap. 11 (Filterfeld), Änderungsverzeichnis. Lastenheft F-251 (6)/(7), „Gebaut V221“. Test `kanbanTimeline` (+1). `APP_VERSION = 'V221'`; Live-Projekt V221 (219 F-Punkte, 172 fertig, 17 teilweise, 26 offen).

## Was in V221 passiert ist

1. Doc V218 ohne Antwort, Docs K14–V218 ohne neue Kommentare.
2. Gebaut: Kanban-Zeitleiste „Ganzes Board“ – gemessen Raster 1380/2490/3370/5050 px bei 1440/2560/3440/5120 px, kein seitliches Scrollen.
3. Rundgang 5120 px: Board (Spalten fest wie Trello, Filterfeld war 4506 px → jetzt 560 px, Räder daneben), Task Desk mit Sheets (mittig 3200 px, in Ordnung), Main Stage (in Ordnung), Konsole ohne Fehler.
4. Tests 1157 grün (75 Dateien), tsc sauber; Hilfe, Handbuch, Lastenheft, Live-Projekt.

## Offen

- **F-251:** nur noch Geräteprüfung ab 07.12. (optional: Kanban-Ansichten Tabelle/Kalender/Kennzahlen bei 5120 px ansehen).
- **F-116:** Antwort auf Doc V218, Bau nach dem 04.12.
- F-189 Touch-Geräte; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.; F-207 Doc nach dem 04.12.; iCloud-Ablage und Desktop-App nach dem 04.12.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V220, ab 07.12.)

- **Kanban-Zeitleiste auf 27"/49":** Board › Rad „Ansicht“ › Zeitleiste, Rad „Maßstab“ › „Ganzes Board“ – alle Balken ohne seitliches Scrollen; auf 49" reicht die Achse über die ganze Breite und zeigt die kommenden Wochen. Fenster schmaler ziehen → Achse passt sich an, Beschriftung wechselt zwischen Tagen, KW und Monaten. Stellung bleibt je Board gemerkt.
- **Filterfeld in Sheets auf 49":** Kanban-Board und Eisenhower-Matrix im Pad – Filterfeld etwa 560 px, die Räder „Ansicht“, „Wessen Aufgaben“, „Zeigen“ direkt daneben statt ganz rechts.
- **Bildschirmleser:** Rad „Maßstab“ der Zeitleiste sagt „Ganzes Board“ mit Erklärung an.

## Commit-Text V221 (e-sources)

**Summary:** `V221: Große Monitore Teil 3 – Kanban-Zeitleiste „Ganzes Board“, Filterfeld der Sheets begrenzt (F-251)`

**Description:**
```
- Kanban-Zeitleiste: neuer Maßstab „Ganzes Board“ (wie „Ganzes Projekt“ im Gantt) – die Zeitachse füllt die freie Breite neben den Kartennamen, ohne seitliches Scrollen; auf großen Monitoren wächst der Zeitraum nach rechts (höchstens 40 px je Tag), statt rechts leer zu bleiben
- Gemessen: 1380/2490/3370/5050 px bei 1440/2560/3440/5120 px Fensterbreite; Beschriftung Tage, KW oder Monate nach Platz; Stellung je Board gemerkt
- Filterfeld oben in Kanban, Eisenhower und den anderen Sheets höchstens 40 Zeichenbreiten (auf 49" waren es 4500 px), Räder stehen daneben
- Rundgang 5120 px: Task Desk, Main Stage, Board in Ordnung
- Hilfe „Kanban als Zeitleiste“, Handbuch Kap. 5 und 11, Änderungsverzeichnis; Lastenheft F-251, „Gebaut V221“
- Tests 1157 (75 Dateien, kanbanTimeline +1), APP_VERSION V221, Live-Projekt V221, Übergabe V221

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4XhHnrtkH7fiuLymD
```
