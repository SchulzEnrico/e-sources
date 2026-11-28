# Übergabe V176 → V177 E-Sources

Stand: 28.11.2026 · Chat V176 · Nächster Chat: **V177 E-Sources**

## Startanweisung für den neuen Chat


> Das ist Chat **V177 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V176“** (vor „Gebaut V175“), **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, **V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`), **V175: Tab `b06faa05-6654`** (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`). Stand V176: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V177:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, neu `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V176_…`, kleine Punkte aus `V74_`–`V176_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **42** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V176: **864** grün (42 `*.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 (Docs `export` markdown → Base64 per Heredoc → pandoc → soffice → `docs/Arbeitspakete/`).

**Handbuch-Abbildungen (V175, ab V176 Abb. 1–9):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg` (Farben fest am Element). Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (V175/V176):** Der eingebaute Browser erreichte http://192.168.178.126:2910/ in V175 und V176 nicht (Dev-Server lief nicht). Heimnetz-Adressen gibt er nur für einen Ladevorgang frei – vor jedem Skript `request_access` (scope site), alles in **einem** Skript; `browser.tabs.create(url)` nur einmal (großer Snapshot).

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/` und `v176/` (Prüfbilder).

## Was in V176 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159, V169, V171, V175 ohne neue Kommentare. Dev-Server nicht erreichbar → F-157 weiter nicht im Browser geprüft.
2. **F-157 B4 vollständig:** `TERM_EXAMPLE` (terms.ts) um 83 Beispiele ergänzt – alle 112 Glossar-Begriffe haben jetzt „Beispiel: …“. Test in `termPics.test.ts`: kein Begriff ohne Beispiel (neue Begriffe brauchen also immer ein Beispiel, Schlüssel = `termKey`).
3. **F-157 B2 Bilder 7–9:** `termPics.ts` (`PicKind` `stage`, `sheets`, `spaces`; Teile `mainStage`, `launcher`, `browser`, `kanban`, `todo`, `eisenhower`, `space`, `case`, `layout`; Namen aus `TERMS`, `CASE_TEXT`, `DESK_LAYOUT_TEXT`), `TermPic.tsx` (Zeichnungen). Abb. 7 Main Stage und Launcher, Abb. 8 Drei Arten von Sheets, Abb. 9 Space, Case und Layout. 24 Begriffe mit Bild. Test (8 in termPics).
4. **Tour:** Schritt „Main Stage“ mit Bild, `picIfMissing` (der Stage-Knopf erscheint nur beim Überfahren – vorher wurde der Schritt meist übersprungen). Test in workspace.test.ts angepasst.
5. Hilfe-Eintrag „Glossar A–Z“, Handbuch Kap. 10 und 13 (Abb. 7–9), Änderungsverzeichnis V176. Lastenheft F-157, „Gebaut V176“; `APP_VERSION = 'V176'`; Live-Projekt V176 (210 F-Punkte, 3 ersetzt, 144 fertig, 29 teilweise, 34 offen). Tests 864.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- **F-157 im Browser nicht geprüft** (Server in V175 und V176 nicht erreichbar): Bild in der Hilfe (Breite, hell/dunkel/Kontrast, Telefon 390 px), „Zeig es mir“ (Rahmen, Meldung am Ort, Esc), Tour-Schritte Stack und Main Stage ohne Ziel. Sobald der Server läuft, zuerst das prüfen.
- F-157 weiter nach Bedarf: „Zeig es mir“ für Kanban/To-do/Eisenhower (Selektor eines sichtbaren Sheets im Pad), Bilder für Projekt-Begriffe (PSP, Gantt, Netzplan) – vorher klären, ob gewünscht.
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V175, Testphase ab 07.12.)

- **Beispiele überall:** ? → Rad „Zeigen“ → „Glossar A–Z“: bei jedem Begriff steht „Beispiel: …“ (z. B. Gantt, Puffer, Gedankenparkplatz, Spiegelkarte).
- **Bild 7:** bei „Main Stage“ bzw. „Launcher“ → „Bild zeigen“: Desk mit Main Stage (Lichtkegel), Launcher oben rechts, Pfeil zum Browser-Tab; Legende 1–3, „Abb. 7 – Main Stage und Launcher“.
- **Bild 8:** bei „Kanban-Board“, „To-do-Liste“, „Eisenhower-Matrix“ → drei Sheets nebeneinander, das passende leuchtet.
- **Bild 9:** bei „Space“, „Case“, „Layout“ → verschachteltes Bild, das passende leuchtet.
- **Tour** (Einstellungen → Tour starten): Schritt „Main Stage“ zeigt das Bild; ist der Knopf „Stage“ gerade nicht zu sehen, steht der Schritt mittig mit Bild.
- Alle drei Bilder in hell, dunkel und Kontrast; auf dem iPhone ohne seitliches Rollen.
- **Handbuch** Kap. 13: Abbildungen 7–9 sichtbar (z. B. in GitHub).

## Commit-Text V176 (e-sources)

**Summary:** `V176: Beispiele für alle 112 Begriffe, Bilder 7–9 (Main Stage/Launcher, Sheets, Space/Case/Layout) – F-157`

**Description:**
```
- F-157 B4: „Beispiel: …“ jetzt bei allen 112 Glossar-Begriffen (83 neue Beispiele), Test: kein Begriff ohne Beispiel
- F-157 B2: drei neue Schema-Bilder – Abb. 7 Main Stage und Launcher, Abb. 8 Drei Arten von Sheets (Kanban, To-do, Eisenhower), Abb. 9 Space, Case und Layout; 24 Begriffe mit Bild
- Tour: Schritt „Main Stage“ mit Bild, ohne sichtbaren Stage-Knopf mittig statt übersprungen
- Handbuch Kap. 10 und 13 (Abb. 7–9), Hilfe „Glossar A–Z“; Lastenheft F-157, „Gebaut V176“; APP_VERSION V176, Live-Projekt V176, Übergabe V176; Tests 864

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q77zqt7WHhq3t44vMm
```
