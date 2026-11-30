# Übergabe V222 → V223 E-Sources

Stand: 30.11.2026 · Chat V222 · Nächster Chat: **V223 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V223 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V222“**, **„Gebaut V221“**, **F-230** (mit „F-230 Option D Abgleich – Entscheidungs-Doc V222“), **F-251**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`, Doc V218 wie in `V218_…`, **neu Doc V222** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle im Reiter `7d863bfe-be86` – lesen mit `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen, Spalte füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug; die 46 Kennungen holt `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_*` – Doc V222 ist der Slug `0f2a2c0e-effb-444b-8f20-108f97685715`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V223:** Neue Wünsche von Enrico gehen vor. Sonst **Enrico fragen** (Vorschläge: Durchgang ICB4-Blätter gegen den Report, Englisch NF-04, Kanban-Board-Ansichten Tabelle/Kalender/Kennzahlen bei 5120 px, Abgleich auch für Asana/Jira-CSV über den Namen). F-116 erst nach dem 04.12. bauen. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127 (Vermerke der F-/NF-Einträge im Lastenheft), am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 76 Dateien passen in einen Aufruf; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V222: **1171** grün (**76** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON` (Test F-183); jeder neue Begriff im Glossar ein Beispiel in `TERM_EXAMPLE` (Test termPics B4). Kommt ein F-Punkt ins Lastenheft, nach `live_project.py` die Zahl in `gpm.test.ts` („zählt alle F-Punkte“) nachziehen und `gpm` noch einmal laufen lassen. **Neue Dateien:** Write/Edit des Chats schreiben in die Cloud – für den Rechner mit `device_commit_files` aus `/mnt/user-data/outputs/` zurückschreiben (so in V222 gemacht).

**Docs:** K14–V218 ohne neue Kommentare (geprüft 30.11. ~22:10); Doc V218 weiter **ohne Antwort**. **Neu Doc V222 „E-Sources – Abgleich mit MS Project, iTaskX und Trello (F-230 Option D), V222“** https://claude.ai/artifact/2scSvTCDNPDZufyWNom4CC (Doc-Slug `0f2a2c0e-effb-444b-8f20-108f97685715`, Body-Knoten `6cc02c6d-bf62`, Engine `prose`, Ids `m0cc012ddvy.<n>`) – **entschieden** (alle Vorschläge, Bau sofort), Spalte „Antwort Enrico“ gefüllt, PDF `docs/Arbeitspakete/F-230_V222_Abgleich.pdf`. In `docs/Arbeitspakete` liegen **63** Entscheidungs-PDFs. PDF-Weg in V222: Markdown → `pandoc` → .docx → `soffice --convert-to pdf` (HTML-Weg zerdrückt Tabellen).

**Browser-Hinweise (zusätzlich zu V198–V221):**
- Import im Testmodus ohne Dateiauswahl: vorher in `page.evaluate` `HTMLAnchorElement.prototype.click` (Blob-Downloads nach `window.__dl` lesen) und `HTMLInputElement.prototype.click` (Datei-Eingabe nach `window.__fileInput`, ohne Dialog) umbiegen; dann „Importieren …“ klicken, `DataTransfer` mit `new File([...])` an `__fileInput.files` setzen und `change` auslösen.
- Projekte: Rad „Arbeitsweise dieses Desks“ Pfeil runter → Projects; „Beispielprojekt „ColorGentlemen“ anlegen“; Steckbrief „Exportieren …“ › „MS Project / iTaskX (XML)“.
- Abgleich: Rückfrage `group "Wohin mit der Datei?"`, Vorschau `.pjx__sync`, Konflikt-Rad `slider /welcher Wert gilt/` (Pfeil runter = Datei, ~0,9 s warten).

## Technik V222

- **Datenmodell:** `types.ts` `ForeignBag` + `esid`, `ms: MsOrig` (`uid`, `dur`, `lag`, `cons`, `asg`), `sent: Partial<Record<SyncKind, SentFacts>>`; `foreign.ts` prüft (`SYNC_KINDS`, `parseMs`, `parseFacts`); `FILE_VERSION = 17`.
- **Verlustfrei MS Project** (`mspdi.ts`): Import merkt UIDs (Vorgang, Ressource, Zuordnung), Dauer unter einem Tag, Original-Abstände (`lagOf`), Einschränkungen `CONS_KEEP` 1/2/3/5/6/7; Export: feste UIDs, `ID` = Zeile, `guidOf(id)`, Originalwerte solange gleich; `exportMspdiStamped` → `{ xml, stamps }`, `MspdiStamps`.
- **Kennungen:** Trello-Import `esid` aus `eSources.id` (Karten und eigene Notizen), CSV-Import `esid` aus Spalte „E-Sources-Id“ (`TaskIn.esid`).
- **Abgleich** `workspace/resync.ts`: `SYNC_FIELDS`, `syncKindOf`, `markExported`, `markImported`, `fromProject`, `planResync` → `SyncPlan` (items `new|changed|conflict|gone`, `same`, `mineOnly`, `map`, `scratch`), `applyResync(plan, { pick, side, detail }, before)` → `{ ws, changed, added, archived, conflicts }`. Vergleich über die „Linse“ Export → Import.
- **Oberfläche:** `ProjectExchange.tsx` (`pickImport(pid?)`, Rückfrage `where`, `startSync`, `finishSync`, `mark` beim Export, `markImported` beim Import), neu `components/SyncPreview.tsx`; `DeskProject.tsx`/`ProjectCockpit.tsx` geben das Projekt mit. CSS `App.css` nach `.pj__kept` (`.pjx__sync`, `.pjx__group`, `.pjx__fields` …). Texte `RESYNC_TEXT` (`SYNC_TEXT` war schon vergeben!), Begriff `projectResync`, `TERM_EXAMPLE.abgleich`, Hilfe `projectResync` (Symbol `swap`), Tour „Projekte“ Schritt „Import und Export“.
- Handbuch 7.3 (Stand V222) und Änderungsverzeichnis; Lastenheft F-230 (beide Vermerke), Doc-Eintrag Option D, „Gebaut V222“. `APP_VERSION = 'V222'`; Live-Projekt V222 (219 F-Punkte, 172 fertig, 17 teilweise, 26 offen).

## Was in V222 passiert ist

1. Doc V218 ohne Antwort, Docs K14–V218 ohne neue Kommentare.
2. Enrico wählte das Doc „Abgleich F-230“; Doc V222 angelegt, danach Enrico: „Sieh nach was nötig ist und möglich ist, um verlustfrei zu importieren und exportieren. Dann bauen wir nach deinen Vorschlägen.“ → alle Vorschläge, Bau sofort.
3. Prüfung: MS Project verlor UIDs, Dauer < 1 Tag, Abstände in Stunden, Einschränkungen – behoben (Doc 4a).
4. Abgleich gebaut (Logik, Rückfrage, Vorschau mit Rad, Rückgängig, Verlauf); im Browser mit Beispielprojekt geprüft, Konsole ohne Fehler.
5. Tests 1171 grün (76 Dateien, resync +14), tsc sauber; Hilfe, Tour, Handbuch, Lastenheft, Live-Projekt.

## Offen

- **F-230:** Prüfung mit Enricos echten Dateien (MS Project, iTaskX, Trello – F9 ab 07.12.); laufender Abgleich (AB11) nach der Testphase; Hochladen nach Trello (F3).
- Bekannt: Nach einem Abgleich zeigt auch ein in E-Sources entstandenes Projekt „n Angaben aus MS Project/iTaskX mitgeführt“ (die Datei bringt ihre Rohwerte mit, z. B. GUID) – gewollt, damit nichts verloren geht; Text ggf. später schärfen.
- **F-251:** Geräteprüfung ab 07.12. · **F-116:** Antwort auf Doc V218, Bau nach dem 04.12.
- F-189 Touch-Geräte; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.; F-207 Doc nach dem 04.12.; iCloud-Ablage und Desktop-App nach dem 04.12.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V221, ab 07.12.)

- **Rundlauf MS Project:** Projekt › Steckbrief › „Exportieren …“ › MS Project/iTaskX; in MS Project öffnen, einen Vorgang umbenennen, einen neuen anlegen, eine Dauer ändern, als XML speichern; in E-Sources im selben Steckbrief „Importieren …“ → „In dieses Projekt einlesen“ ist vorgewählt → Vorschau zeigt genau diese Änderungen → „Übernehmen“ → Meldung mit „Rückgängig“.
- **UIDs:** Datei aus MS Project mit Lücken in den UIDs importieren und wieder exportieren – in MS Project Spalte „Einmalige Nr.“ einblenden: gleiche Nummern.
- **Konflikt:** Denselben Vorgang in E-Sources und in der Datei unterschiedlich umbenennen → Gruppe „Konflikte“, Rad steht auf „E-Sources“; aufs Rad, Scrollen oder Pfeil → „Datei“.
- **Fehlender Vorgang:** In MS Project einen Vorgang löschen → „In der Datei nicht mehr da“, ohne Haken; mit Haken landet er im Archiv.
- **iTaskX und Trello** genauso; Trello: Board als JSON exportieren, Karte umbenennen.
- **Tastatur und Bildschirmleser:** Rückfrage und Vorschau ganz mit Tab, Leertaste, Pfeilen, Enter und Esc; Rad sagt „Name von „…“: welcher Wert gilt?“.

## Commit-Text V222 (e-sources)

**Summary:** `V222: Abgleich mit MS Project, iTaskX, Trello und CSV – Datei wieder ins Projekt einlesen, verlustfreie UIDs (F-230 Option D)`

**Description:**
```
- Entscheidungs-Doc V222 „Abgleich mit MS Project, iTaskX und Trello (F-230 Option D)“: alle Vorschläge übernommen, Bau sofort; PDF in docs/Arbeitspakete
- Verlustfrei mit MS Project/iTaskX: UIDs von Vorgängen, Ressourcen und Zuordnungen bleiben, neue bekommen die nächste freie; feste GUID für Vorgänge aus E-Sources; Dauer unter einem Tag, Abstände in Stunden und Einschränkungen (1, 2, 3, 5, 6, 7) gehen unverändert zurück
- Abgleich (workspace/resync.ts): „Importieren …“ aus einem Projekt fragt „In dieses Projekt einlesen · Als neues Projekt“ (vorgewählt nach Herkunft), Vorschau am Ort mit Haken je Zeile, Konflikt-Rad „E-Sources · Datei“ (vorgewählt E-Sources), Fehlendes nur ins Archiv, Rückgängig für alles, Eintrag im Verlauf
- Export und Import merken den Stand der Datei (foreign.sent, Dateiformat 17); Trello- und CSV-Import lesen die E-Sources-Id
- Hilfe „Abgleich“, Begriff mit Beispiel, Tour „Projekte“, Handbuch 7.3, Änderungsverzeichnis; Lastenheft F-230, „Gebaut V222“
- Tests 1171 (76 Dateien, resync +14), APP_VERSION V222, Live-Projekt V222, Übergabe V222

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4Dty9xdGoMBHKAYmQ
```
