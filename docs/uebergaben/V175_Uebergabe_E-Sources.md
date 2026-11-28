# Übergabe V175 → V176 E-Sources

Stand: 28.11.2026 · Chat V175 · Nächster Chat: **V176 E-Sources**

## Startanweisung für den neuen Chat


> Das ist Chat **V176 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V175“** (vor „Gebaut V174“), **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, **V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`), **V175: Tab `b06faa05-6654`** (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`). Stand V175: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V176:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, neu `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V175_…`, kleine Punkte aus `V74_`–`V175_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **42** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V175: **862** grün (42 `*.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 (Docs `export` markdown → Base64 per Heredoc → pandoc → soffice → `docs/Arbeitspakete/`).

**Handbuch-Abbildungen (neu V175):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg` (Farben fest am Element). Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (V175):** Der eingebaute Browser erreichte http://192.168.178.126:2910/ nicht (Dev-Server lief vermutlich nicht). Heimnetz-Adressen gibt er nur für einen Ladevorgang frei – vor jedem Skript `request_access` (scope site), alles in **einem** Skript; `browser.tabs.create(url)` nur einmal (großer Snapshot).

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/` (Prüfbilder).

## Was in V175 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159, V169, V171 ohne neue Kommentare.
2. **Test angeglichen:** `gpm.test.ts` erwartete F-38/F-104 noch „offen“ (seit V174 ◐) – war der eine rote Test.
3. **Glossar (offener Punkt V174):** `EXTRA` in `glossary.ts` um 16 Begriffe aus Textgruppen ergänzt (Standard-Layout, Empfohlene Slots, Reihen, Kategorie, Regel, WIP, Kartenvorlage, Archiv, Muss-Kriterium, Risikowert, Auslöser, Bedingung, Aktion, Kette, Zeitplan und Fälligkeit, Wiederkehrende Karte); `firstTerm` kürzt auf den ersten Satz („z. B.“ ist kein Satzende). 112 Begriffe.
4. **F-157 Bebilderte Erklärungen (●):** Doc „V175 – F-157“ https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS (PDF `docs/Arbeitspakete/V175_F-157_Bebilderte_Erklaerungen.pdf`), entschieden 21:01 „machen wir nach deinen Vorschlägen“ → Option B, B2–B7.
   - `workspace/termPics.ts`: Begriff → Bild + hervorgehobenes Teil (16 Begriffe, 6 Bilder), Legende mit Namen aus `TERMS`, Alternativtext, Abbildungsnummer, Ziele für „Zeig es mir“ (`showMeSelector`, `findShown`). Test `termPics.test.ts` (6).
   - `TERM_EXAMPLE` in terms.ts (29 Beispiele), `exampleFor`, `GlossEntry.example`.
   - `components/TermPic.tsx`: 6 SVG-Schemas (Aufbau eines Desks, Die drei Modi, Pads und Dock, Cockpit mit Radar, Source in der Library speichern, View und Adjust); Nummern im Bild, Legende als `ol`, Bildunterschrift „Abb. n – …“; Farben nur über Design-Variablen, Kontrastmodus mit Systemfarben.
   - Hilfe (`Help.tsx`, `TermExtras`): im Glossar und bei „Begriffe“ unter Funktionen „Beispiel: …“, „Bild zeigen“ (aria-expanded) und „Zeig es mir“ (nur wenn das Teil sichtbar ist) → `components/ShowMe.tsx` rahmt das echte Teil ein, „Hier: …“ am Rahmen, Esc/Taste/Klick beendet, Ansage, ohne Pulsieren bei „Bewegung reduzieren“. App.tsx: Zustand `showMe`.
   - Suche: Hinweis „mit Bild“. Tour: Schritte Desk, Portal, Stack, View mit Bild; Stack-Schritt ohne Stack mittig mit Bild (`pic`, `picIfMissing` in `TourStep`, `tourSteps` mit `flatMap`; Test in workspace.test.ts angepasst).
   - Handbuch: Kap. 10 (Beispiel, Bild, Zeig es mir, Suche, Tour), Kap. 13 Abbildungen 1–6 (`docs/Handbuch/bilder/`, Skript `tools/handbuch_bilder.sh`), Verzeichnis V175. Hilfe-Eintrag „Glossar A–Z“ ergänzt.
5. Lastenheft F-157 ●, F-95 (Bilder in der Tour), „Gebaut V175“; `APP_VERSION = 'V175'`; Live-Projekt V175 (210 F-Punkte, 3 ersetzt, 144 fertig, 29 teilweise, 34 offen). Tests 862.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- **F-157 im Browser nicht geprüft** (Server nicht erreichbar): Bild in der Hilfe (Breite, hell/dunkel, Telefon 390 px), „Zeig es mir“ (Rahmen, Meldung am Ort, Esc), Tour-Schritt Stack ohne Stack. Sobald der Server läuft, zuerst das prüfen.
- F-157 weiter nach Bedarf: Bilder für Main Stage, Launcher, Kanban/Matrix, Layout/Space/Case; Beispiele für weitere Begriffe (`TERM_EXAMPLE`, Schlüssel = `termKey`).
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V174, Testphase ab 07.12.)

- **Glossar:** ? → Rad „Zeigen“ → „Glossar A–Z“: neue Begriffe Kategorie, Regel, WIP, Kartenvorlage, Auslöser, Bedingung, Aktion, Kette, Risikowert, Muss-Kriterium.
- **Beispiel:** bei Stack, Portal, Desk u. a. steht unter der Erklärung „Beispiel: …“.
- **Bild zeigen:** bei Stack klicken → Bild klappt auf, der Stapel leuchtet in deiner Akzentfarbe, darunter Legende 1–6 und „Abb. 1 – Aufbau eines Desks“; nochmal klicken → zu. In hell, dunkel und Kontrast ansehen; auf dem iPhone ohne seitliches Rollen.
- **Zeig es mir:** bei „Portal“ (Portal auf dem Desk offen) → Hilfe schließt, das Portal ist eingerahmt, daneben „Hier: Portal · Esc oder Klick beendet“; Esc beendet. Bei einem Begriff, dessen Teil gerade nicht zu sehen ist (z. B. Stack ohne Stack), gibt es den Knopf nicht.
- **Funktionen-Sicht:** unter „Begriffe“ dieselben Knöpfe.
- **Suche:** „stack“ tippen → Treffer zeigt „mit Bild · ↵ Hilfe“.
- **Tour** (Einstellungen → Tour starten): Desk, Portal, Stack, View mit Bild; ohne Stack auf dem Desk steht „Stack“ mittig mit Bild.
- **Handbuch** `docs/Handbuch/E-Sources_Handbuch.md` Kap. 13: Abbildungen 1–6 sichtbar (z. B. in GitHub).

## Commit-Text V175 (e-sources)

**Summary:** `V175: Bebilderte Erklärungen (F-157) – Beispiele, Schema-Bilder, „Zeig es mir“, Glossar 112 Begriffe`

**Description:**
```
- F-157 nach Entscheidungs-Doc V175 (Option B): Begriffe mit „Beispiel: …“, „Bild zeigen“ mit Schema-Bild (16 Begriffe, 6 Bilder, Legende, Alternativtext) und „Zeig es mir“ (rahmt das echte Teil auf dem Desk ein, Meldung am Ort)
- Gleich im Glossar A–Z und bei den Begriffen der Hilfe; Suche zeigt „mit Bild“; Tour-Schritte Desk, Portal, Stack, View mit Bild, Stack-Schritt ohne Stack mittig mit Bild
- Glossar um 16 Begriffe ergänzt (Kategorie, Regel, WIP, Kartenvorlage, Auslöser …) – 112 Begriffe
- Handbuch Kap. 10 und 13 mit Abbildungen 1–6 (docs/Handbuch/bilder, tools/handbuch_bilder.sh)
- Test gpm an F-38/F-104 (◐ seit V174) angeglichen; Lastenheft F-157, F-95, „Gebaut V175“; APP_VERSION V175, Live-Projekt V175, Übergabe V175; Tests 862

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4u6uPqabnQwpuepqb
```
