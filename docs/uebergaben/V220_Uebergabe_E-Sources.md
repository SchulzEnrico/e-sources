# Übergabe V220 → V221 E-Sources

Stand: 30.11.2026 · Chat V220 · Nächster Chat: **V221 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V221 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V220“**, **„Gebaut V219“**, **F-251**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`, Doc V218 wie in `V218_…`). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle steht im Reiter `7d863bfe-be86` – lesen mit `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen, Spalte füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug; die 45 Kennungen holt `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_*`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V221:** Neue Wünsche von Enrico gehen vor. Sonst **F-251 Rest** (siehe „Offen“) oder Enrico fragen (Vorschläge: Doc „Abgleich F-230“, Durchgang ICB4-Blätter gegen den Report, Englisch NF-04). F-116 erst nach dem 04.12. bauen. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127 (Vermerke der F-/NF-Einträge im Lastenheft), am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 75 Dateien passen in einen Aufruf; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V220: **1156** grün (**75** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON` (Test F-183). **Neu:** Kommt ein F-Punkt ins Lastenheft, nach `live_project.py` die Zahl in `gpm.test.ts` („zählt alle F-Punkte“, jetzt 215) nachziehen und `gpm` noch einmal laufen lassen – in V219 blieb der Test dadurch rot.

**Docs:** K14–V218 ohne neue Kommentare (geprüft 30.11. ~21:40); Doc V218 weiter **ohne Antwort** (Spalte „Antwort Enrico“ leer). In `docs/Arbeitspakete` liegen **62** Entscheidungs-PDFs.

**Browser-Hinweise (zusätzlich zu V198–V219):**
- Umschalt-Räder: Pfeiltaste dreht und **übernimmt nach dem Ausrollen** (~0,7 s warten), Enter schaltet eine Stellung **weiter** – nicht Pfeil + Enter kombinieren.
- Breiten am Wurzelelement lesen: `document.documentElement.style.getPropertyValue('--note-max')` (auch `--content-max`, `--pad-max`, `--table-max`).
- Projekt-Ansichten erscheinen **unter** der Projektliste; Rad „Ansicht des gewählten Projekts“ (14 Stellungen, `Home` = erste). Gantt-Maßstab: Rad „Maßstab der Zeitachse“.
- Notizblock im Pad: „Neue Notiz“ ist `.nblock__new` (der Name passt auch auf den Home-Knopf unten). Leeres Sheet umwandeln: Rad „Art dieses leeren Sheets …“ + „Übernehmen“.
- Änderungen an `terms.ts`/`App.tsx` laden den Testmodus neu (Beispielprojekt neu anlegen, Arbeitsweise steht dann auf Tasks).

## Technik V220

- **Lesespalte und Tabellengrenze (F-251):** `workspace/contentWidth.ts` – `NOTE_AUTO_EM = 70`, `NOTE_READ_EM = 56`, `TABLE_PX = 1600`; `contentVars` liefert jetzt `{ content, pad, note, table }` (full: alles `none`). `App.tsx` setzt zusätzlich `--note-max` und `--table-max`. CSS: `.nblock__main > .note` und `.sheet--todo > :is(.sheet__head, .todo__new, .todo__list, .todo__done, .sheet__msg, .nblock__empty, .sheet__move)` mittig in `var(--note-max)` (Abschnitt nach `.tb-solobox--space`); `.pc__table { max-width: var(--table-max) }` (Tabellen, deren Inhalt mehr braucht, werden trotzdem breiter); `.nblock` Spalten `minmax(150px, min(34%, 30em)) 1fr` – **an der ursprünglichen Stelle**, weil die Container-Abfragen `@container padbody` sie sonst nicht mehr überschreiben.
- **Dialoge/Suche/Layout:** `.help` `max-height: min(84vh, max(820px, 70vh))`; `.search__list` `width: max(100%, 340px, min(600px, 12vw))`, `max-height: min(60vh, max(460px, 45vh))`; `.lay__paper` `max-width: 1200px`.
- **Gantt „Ganzes Projekt“:** `workspace/ganttFit.ts` (`fitDayWidth(avail, span)` mit Grenzen 1,2–40 px, Rückfall 7 px; `fitLook` ab 18 px Tage, ab 5 px Wochen, sonst Monate; Test 4). `ProjectGantt.tsx`: `Scale` + `'fit'`, `avail` per `ResizeObserver` an `.gt` und `.gt__table` (4 px Luft), `look` statt `prefs.scale` für Beschriftung, Klassen und freie Tage; letzter Wochenabschnitt `Math.min(7 * w, width - i * w)`. Texte `G.scales.fit`/`scaleHint.fit` (`terms.ts`, Gantt-Gruppe bei Z. ~3624; die Kanban-Zeitleiste hat eigene Texte bei Z. ~2929).
- Hilfe `contentWidth` (+ Frage „Warum ist meine Notiz … nicht ganz breit?“, Suchwörter) und `gantt` (Ganzes Projekt, Suchwörter); `WIDTH_TEXT.hints`/`note`. Handbuch Kap. 7 (Gantt „Ganzes Projekt“), Kap. 11 (Tabelle Lesespalte/Tabellen), Änderungsverzeichnis. Lastenheft F-251 (4)/(5), „Gebaut V220“. `gpm.test.ts` auf 215. `APP_VERSION = 'V220'`; Live-Projekt V220 (219 F-Punkte, 172 fertig, 17 teilweise, 26 offen).

## Was in V220 passiert ist

1. Doc V218 ohne Antwort, Docs K14–V218 ohne neue Kommentare.
2. Rundgang F-251 bei 5120/3440/2560/1440 px: Pads, Dialoge (Design, Hilfe, Spaces und Cases), Suche, Tour „Projekte“, alle 14 Projekt-Ansichten mit Beispielprojekt.
3. Gebaut: Lesespalte für Notiz und To-do-Liste, Tabellengrenze, schmalere Notizliste, höhere Dialoge, breitere Trefferliste, Layout-Vorschau begrenzt, Gantt „Ganzes Projekt“, Wochenabschnitt-Überlauf behoben.
4. Roter Test aus V219 (`gpm`, F-Punkt-Zahl) angeglichen.
5. Tests 1156 grün, tsc sauber, Konsole ohne Fehler; Hilfe, Handbuch, Lastenheft, Live-Projekt.

## Offen

- **F-251 Rest (klein):** Projekt-Kanban **mit Board** bei 5120 px (das Beispielprojekt hat keins – im Testmodus „Board anlegen“), Task Desk mit Aufgaben bei 5120 px, Kanban-Zeitleiste (Trello) könnte denselben Maßstab „Ganzes Board“ bekommen (`kanbanTimeline.ts` `TL_DAY_W`, `ganttFit.ts` wiederverwenden), Main Stage/Dock bei 5120 px.
- **F-116:** Antwort auf Doc V218, Bau nach dem 04.12.
- F-189 Touch-Geräte; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.; F-207 Doc nach dem 04.12.; iCloud-Ablage und Desktop-App nach dem 04.12.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V219, ab 07.12.)

- **Notizen auf 27"/49":** Pad mit Notizblock, Notiz öffnen – der Text steht mittig in einer gut lesbaren Spalte, die Notizliste links ist schmal. Design anpassen › Inhaltsbreite: „Lesebreite“ schmaler, „Ganze Breite“ über das ganze Pad. Schrift größer stellen (Browser-Zoom) → die Spalte wächst mit.
- **To-do-Liste im Pad:** Filter, „Neue Aufgabe“ und Liste stehen zusammen mittig (nicht mehr Haken links, Räder ganz rechts).
- **Tabellen:** Projektliste, PSP, Risiken, Änderungen auf 49" höchstens 1600 px breit; Ressourcen mit vielen Spalten darf breiter sein; bei „Ganze Breite“ wieder über alles.
- **Gantt:** Rad „Zeitachse“ › „Ganzes Projekt“ – die Balken füllen die Breite neben der Tabelle ohne seitliches Scrollen; Fenster schmaler/breiter ziehen und Namensspalte verschieben → die Zeitachse passt sich an; auf 49" Kalenderwochen, auf dem Laptop Monate. Bei „Wochen“ keine kleine Scrollleiste mehr am Ende.
- **Hilfe und Suche auf 1440 px Höhe:** Hilfe deutlich höher; Trefferliste der Suche breiter. Ansicht „Layout“: das Blatt ist ganz zu sehen.
- **Bildschirmleser:** Rad „Zeitachse“ sagt „Ganzes Projekt“ mit Erklärung an.

## Commit-Text V220 (e-sources)

**Summary:** `V220: Große Monitore Teil 2 – Lesespalte für Notizen, Tabellen nicht mehr gestreckt, Gantt „Ganzes Projekt“ (F-251)`

**Description:**
```
- Notizen und To-do-Listen im Pad stehen mittig in einer Lesespalte (Automatisch 70, Lesebreite 56 Zeichenbreiten, wächst mit der Schrift; „Ganze Breite“ hebt sie auf) – auf 49" liefen Zeilen vorher über 1670 px
- Notizliste im Notizblock höchstens 30 Zeichenbreiten (vorher ein Drittel des Pads)
- Tabellen (Projektliste, PSP, Risiken …) strecken sich höchstens auf 1600 px, außer bei „Ganze Breite“; breiter Inhalt bleibt möglich
- Gantt: neuer Maßstab „Ganzes Projekt“ – die Zeitachse füllt die freie Breite neben der Tabelle (wie „Zoom › Gesamtes Projekt“ in MS Project), Beschriftung nach Platz; letzter Wochenabschnitt ragt nicht mehr über den Rand
- Hilfe und andere Dialoge auf hohen Bildschirmen bis 70 % der Höhe, Trefferliste der Suche bis 600 px breit, Layout-Vorschau höchstens 1200 px
- Test gpm an F-251 angeglichen (215 F-Punkte), neu ganttFit (+4), contentWidth (+1)
- Hilfe „Inhaltsbreite“ und „Gantt“, Handbuch Kap. 7 und 11, Änderungsverzeichnis; Lastenheft F-251, „Gebaut V220“
- Tests 1156 (75 Dateien), APP_VERSION V220, Live-Projekt V220, Übergabe V220

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5L74PCiDTFwecGeuL
```
