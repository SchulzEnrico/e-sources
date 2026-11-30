# Übergabe V216 → V217 E-Sources

Stand: 30.11.2026 · Chat V216 · Nächster Chat: **V217 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V217 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V216“**, **„Gebaut V215“**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`). **Zuerst alle Docs nur auf neue Kommentare prüfen** (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V217:** **Reste aus V211** – **F-64 volle Rahmenfarbe in F-63/F-162**; danach offene ◐-Punkte (`grep "\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), nach Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen; F-200 Brücken-Skript erst nach der Testphase, F-209 Rest ab 07.12. Neue Wünsche von Enrico gehen vor. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 170 …`, `timeout_ms: 180000`). Tests V216: **1143** grün (**73** `*.test.ts`). `npx tsc --noEmit -p .` sauber (~100 s, `timeout_ms: 180000`).

**Docs:** K14–V211 ohne neue Kommentare (geprüft 30.11. ~19:15). **Doc V215 „MSPDI-Sprint“** https://claude.ai/artifact/9Vh9HuEp9ZrHBB4yncu6wH (Doc-Slug `44caac7f-2290-4d08-8d11-342c21e6c7f0`, Tab `12b9c483-c5ca`, Body-Knoten `349c5d5b-864f`) – **entschieden** (Enrico 30.11., V216: Option B, „io“ = M1–M6 wie Vorschlag), im Doc nachgezogen (Spalte „Antwort Enrico“, „gewählt“), PDF erneuert. In `docs/Arbeitspakete` liegen weiter **61** Entscheidungs-PDFs.

**Browser-Hinweise (wie V215, zusätzlich zu V198–V214):**
- `browser.tabs.create("http://localhost:2910/?test=voll")`, dann `page.setViewportSize({width:1440,height:900})`, am Ende `setViewportSize(null)`. Die Begrüßung schließt sich selbst (Knopf nicht suchen).
- **Vorsicht:** `getByRole('button',{name:/starten/})` trifft den Knopf „Tour“ („Tour … starten“) – im Backlog `section.sb` als Bereich nehmen.
- Rad „Ansicht“ im Project Desk: `aria-valuetext` hinkt nach `press('End')` hinterher; Kanban = Stellung 11 von 14 (`Home`, dann `ArrowRight` bis „Kanban“).
- Inside im Testmodus: Knopf „Desk „Main Desk“: Inside …“ › „An Projekt binden …“ › `menuitemcheckbox` „E-Sources“. Rad „Arbeitsweise dieses Desks“ `Home` = Notes (Pads). Leeres Sheet: Rad „Art dieses leeren Sheets“ auf „Kanban-Board“, „Übernehmen“.

## Technik V216

- **`mspdi.ts`:** `TEXT_FIELDS` (Text30 … Text1) und `NUMBER_FIELDS` (Number20 … Number1) mit FieldIDs (Vorgang = 0x0B400000 + Index; Text30 = 188744016, Number20 = 188743996), `fieldLabel` („Number20“ → „Zahl20“), `mspdiScrumFields(ws, pid)` (null ohne Scrum-Daten; vorhandenes Feld per Alias weiterbenutzt, sonst erstes freies; belegt = Definitionen in `foreign.mspdi` `ExtendedAttributes` + Werte in `foreign` von Vorgängen/Sammelzeile). Export: `scrumEls` je Task, `fxT` filtert mitgeführte Werte unserer FieldIDs, `defsEl` ergänzt die Definitionen in den mitgeführten `ExtendedAttributes` (bzw. legt den Block an). Import: Alias `SPRINT_ALIAS`/`POINTS_ALIAS`, Werte nicht in `foreign`, Sprints `newId()` geplant (max. 200), `cleanPoints`, `charter.model` hybrid; `MspdiImport.sprints`/`stories`.
- **`tableFiles.ts`:** `TableImport.sprints`/`stories` (Jira-Import meldet dasselbe).
- **Texte:** `EXCHANGE_TEXT.scrumIn`, `exportedScrum`; `exportMspdiHint` nennt Sprint/Story Points. `ProjectExchange.tsx` hängt die Sätze an die Meldungen am Ort.
- Hilfe `projectExchange` (+ Suchwörter Sprint, Story Points, benutzerdefinierte Felder, Text30, Zahl20). `APP_VERSION = 'V216'`; Live-Projekt V216 (218 F-Punkte, 170 fertig, 17 teilweise, 27 offen).
- Tests: `mspdi.test.ts` +5.

## Was in V216 passiert ist

1. Doc V215 ohne Antwort → Enrico per Frage: Option B mit allen Vorschlägen („io“); Doc und PDF nachgezogen.
2. Docs K14–V211: keine neuen Kommentare.
3. MSPDI-Sprint gebaut (Export, Import, Meldungen, Tests hin und zurück).
4. App im Testmodus geladen, Konsole ohne Fehler (Datei-Export/-Import im Browser nicht durchgespielt – Download/Dateiwahl; Prüfung ab 07.12. mit echtem MS Project).
5. Hilfe, Handbuch Kap. 7/7.3 und Änderungsverzeichnis, Lastenheft F-104 und „Gebaut V216“, Live-Projekt.

## Offen

- **F-104:** Option C (Werteliste mit Zeitraum/Status/Ziel) nur, wenn die Prüfdateien es zeigen. Persönliches Board: kein „Sprint-Stories hierher holen …“ (bei Bedarf Idee). Sprint-Bericht: PO/SM nur mit zugeordneter Person; Unterschrift als Tinte für 12.2/12.3 fehlt. Scrum-Termine nicht einzeln verschiebbar.
- Aus V211: **F-64 volle Rahmenfarbe in F-63/F-162**; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md` (Quelle des PDFs, in V216 aktualisiert); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9; für MSPDI-Sprint eine XML aus MS Project mit Feldern „Sprint“/„Story Points“).

## Prüfliste für Enrico (zusätzlich zu V77–V215, ab 07.12.)

- **Export mit Sprints:** agiles Projekt mit Sprint und Story Points › „Exportieren …“ › „MS Project / iTaskX (XML)“ → Meldung am Ort nennt „Text30“ (Sprint) und „Zahl20“ (Story Points). In MS Project öffnen, Spalten „Sprint“/„Story Points“ einblenden, nach „Sprint“ gruppieren → Namen und Points stimmen. Ohne Sprints und Points: keine neuen Felder.
- **Belegte Felder:** XML aus MS Project, in der Text30/Zahl20 schon benutzt sind, importieren, Sprint anlegen, exportieren → eigene Felder landen auf Text29/Zahl19, die alten Werte bleiben.
- **Import:** XML mit Feldern „Sprint“/„Story Points“ (Alias, beliebige Text-/Zahl-Felder) laden → Meldung „Scrum: n Sprints (geplant), m Stories mit Story Points übernommen – das Projekt arbeitet jetzt hybrid“; Ansicht › Backlog zeigt die Sprints. Rückgängig an der Meldung nimmt alles zurück.
- **Jira-CSV:** Import mit Sprint/Story Points meldet jetzt ebenfalls „Scrum: …“.
- **iTaskX:** dieselbe XML öffnen → Felder „Sprint“/„Story Points“ sichtbar.
- **Bildschirmleser:** Meldungen am Ort werden vollständig angesagt.

## Commit-Text V216 (e-sources)

**Summary:** `V216: MSPDI-Sprint – Sprint und Story Points als eigene Felder für MS Project/iTaskX hin und zurück (F-104, Doc V215 Option B)`

**Description:**
```
- Export MS Project/iTaskX (XML): bei Scrum-Daten Text-Feld „Sprint“ und Zahl-Feld „Story Points“ als benutzerdefinierte Felder – erstes freies Feld ab Text30 bzw. Zahl20 abwärts, belegte Felder der Originaldatei bleiben unberührt, vorhandenes Feld „Sprint“/„Story Points“ wird weiterbenutzt (Doc V215 M2/M3)
- Import erkennt die Felder am Namen (auch „Story point estimate“), legt Sprints geplant an, setzt Story Points, Projekt wird hybrid (M4/M5)
- Meldung am Ort: Export nennt die Felder, Import (auch Jira-CSV) meldet übernommene Sprints und Stories
- Doc V215 „MSPDI-Sprint“ entschieden (Option B, „io“), Doc und PDF nachgezogen
- Hilfe „Import und Export“, Handbuch Kap. 7, 7.3 und Änderungsverzeichnis; Lastenheft F-104 und „Gebaut V216“
- Tests 1143 (73 Dateien, +5 hin und zurück)
- APP_VERSION V216, Live-Projekt V216, Übergabe V216

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3eHtEnV6HpfLB2FyF
```
