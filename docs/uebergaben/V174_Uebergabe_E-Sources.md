# Übergabe V174 → V175 E-Sources

Stand: 28.11.2026 · Chat V174 · Nächster Chat: **V175 E-Sources**

## Startanweisung für den neuen Chat


> Das ist Chat **V175 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V174“** (vor „Gebaut V173“), **F-208**, **F-242**, **F-241**, **F-240**, **F-239**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, **V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`). Stand V174: alle Kommentare beantwortet. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V175:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, neu `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V174_…`, kleine Punkte aus `V74_`–`V174_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **41** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V174: **855** grün (41 `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen (neu V171):** Export als PDF ist inline zu groß. Weg: Docs `export` mit `format: markdown` → Base64 per Heredoc in der VM dekodieren → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → nach `docs/Arbeitspakete/`.

**Löschen:** keine Freigabe in V171. In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V174 passiert ist

1. **Docs** ohne neue Kommentare (K14, F-236, F-232, V156, V159, V169, V171).
2. **F-208 Tooltips → Glossar (jetzt ●):** `glossFor(tip)` in `workspace/glossary.ts` (+2 Tests) findet den Begriff im Tooltip (ganz oder in einem Teil „… · …“, Form „Name = Erklärung“). `Tooltip.tsx` zeigt dann „? – im Glossar zeigen“ (`GLOSS_TIP` in terms.ts) und setzt `data-gloss` am Tooltip; der „?“-Handler in App.tsx liest `#es-tooltip[data-gloss]` und öffnet `Help` mit `gloss` → Sicht Glossar, Eintrag `#gloss-<id>` fokussiert und hervorgehoben (`.gloss__item.is-at`). Im Browser geprüft: Desk-Name zeigen → „?“ → Glossar bei „Desk“.
3. **Fehlende Begriffe:** `TERMS.tab`, `view` jetzt „View = …“, `dock`, `deskModeTerm`, `notesModeTerm`, `projectModeTerm`; Layout, Space, Case, Knopf aus `DESK_LAYOUT_TEXT`/`CASE_TEXT`/`BTN_TEXT` (Liste `EXTRA` in glossary.ts). „In der Hilfe“ auch für gleichnamige Einträge anderer Gruppen. Glossar: 96 Begriffe.
4. **„Adjust“** → „Adjust (Größe ändern)“ in TERMS/Hilfe; Leiste „Adjust · Größe ändern“ (Name beibehalten wie Desk/Slot/Stack, deutscher Zusatz erklärt ihn).
5. **Rad „Pad“ (Telefon):** sichtbares Wort „Pad“ links neben dem Rad (`.tb-padbox`/`.tb-padname`), bei 390 × 844 geprüft.
6. **Vermerke angeglichen:** F-106 ● (Gedankenparkplatz V141), F-209 ◐ (Trello/MSPDI über F-230), F-104 ◐ (Kanban gebaut, Scrum später), F-38 ◐ (Duplikate über F-170).
7. Handbuch Kap. 1, 10, 12, 13, Verzeichnis; `APP_VERSION = 'V174'`; Lastenheft „Gebaut V174“; Live-Projekt V174 (210 F-Punkte, 3 ersetzt, 143 fertig, 29 teilweise, 35 offen). Tests 855.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Glossar: Begriffe ohne „=“-Form außerhalb von TERMS weiter in `EXTRA` aufnehmen, wenn welche auffallen (z. B. aus `DESK_MODE_TEXT`-Hinweisen sind die drei Modi jetzt da).
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-157 bebilderte Erklärungen, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite. F-157 passt als Nächstes zum Glossar (Symbol und Beispiel je Begriff).

## Prüfliste für Enrico (zusätzlich zu V77–V173, Testphase ab 07.12.)

- **Tooltip → Glossar:** Maus auf den Namen des Desks oben links → Tooltip zeigt unten „? – im Glossar zeigen“ → **?** drücken → Hilfe öffnet im Glossar bei „Desk“ (umrandet). Mit Tastatur: Tab bis zu einem Element mit Begriff, dann ?.
- **Glossar:** neue Begriffe Tab, View, Dock, Desk-/Notizen-/Projekt-Modus, Layout, Space, Case; bei Dock und Adjust führt „In der Hilfe“ zum ausführlichen Eintrag.
- **Alt/⌥+A:** Leiste unten heißt „Adjust · Größe ändern“.
- **iPhone, Notizen-Modus mit mehreren Pads:** links neben dem Rad steht „Pad“.

## Commit-Text V174 (e-sources)

**Summary:** `V174: Tooltips führen mit „?“ ins Glossar (F-208), neue Begriffe, „Adjust · Größe ändern“, Rad „Pad“ beschriftet`

**Description:**
```
- Tooltips mit Begriff zeigen „? – im Glossar zeigen“; ? öffnet die Hilfe im Glossar A–Z genau am Begriff (Fokus, hervorgehoben) – F-208 fertig
- Glossar ergänzt: Tab, View, Dock, Desk-/Notizen-/Projekt-Modus, Layout, Space, Case; „In der Hilfe“ auch für Einträge anderer Gruppen
- „Adjust“ erklärt sich selbst: „Adjust (Größe ändern)“, Leiste „Adjust · Größe ändern“
- Smartphone: Wort „Pad“ sichtbar neben dem Rad
- Lastenheft „Gebaut V174“, F-208; Vermerke F-106, F-209, F-104, F-38 angeglichen; Handbuch Kap. 1/10/12/13, APP_VERSION V174, Live-Projekt V174, Übergabe V174; Tests 855

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q455PyYqWZucGYdJ2y
```
