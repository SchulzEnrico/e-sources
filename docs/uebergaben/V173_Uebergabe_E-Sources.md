# Übergabe V173 → V174 E-Sources

Stand: 28.11.2026 · Chat V173 · Nächster Chat: **V174 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V174 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V173“** (vor „Gebaut V172“), **F-208**, **F-242**, **F-241**, **F-240**, **F-239**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, **V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`). Stand V173: alle Kommentare beantwortet. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V174:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, neu `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V173_…`, kleine Punkte aus `V74_`–`V173_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **41** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V173: **853** grün (41 `*.test.ts`, neu `glossary.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen (neu V171):** Export als PDF ist inline zu groß. Weg: Docs `export` mit `format: markdown` → Base64 per Heredoc in der VM dekodieren → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → nach `docs/Arbeitspakete/`.

**Löschen:** keine Freigabe in V171. In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V173 passiert ist

1. **Docs** ohne neue Kommentare; Platzhalter abgefragt: **Prüfliste V172 – Enrico testet alles erst ab 07.12.** (gilt für alle Gerätetests).
2. **Smartphone ohne NewSlot:** Telefon = nur Notizen-Modus → „NewSlot“ in der Kopfleiste ausgeblendet (`phone ? null : canAddArea(…)` in App.tsx). Im eingebauten Browser 390 × 844 geprüft.
3. **Leeres Kanban:** Rollbalken des Boards unter der Leiste „Art …“ ausgeblendet (`.pad__body.is-empty .kanban__board`, Ende App.css).
4. **F-208 Glossar A–Z (◐):** `workspace/glossary.ts` (+4 Tests) aus `TERMS` („Name = Erklärung“) + Hilfe-Gruppe „Begriffe“; Hilfe mit Rad „Zeigen“ (Funktionen · Glossar A–Z, `esource.helpMode.v1`), Buchstabenleiste, Suche, „In der Hilfe“. Hilfe-Eintrag `glossary`. Geprüft (1400 px): 87 Begriffe. Offen: Tooltips verlinken ins Glossar.
5. **F-212** Vermerk angeglichen (Dock-Regler seit V81) → fertig.
6. Handbuch Kap. 1, 10 (neu befüllt: Hilfe, Glossar), 13, Verzeichnis; `APP_VERSION = 'V173'`; Lastenheft „Gebaut V173“, F-208, F-212; Live-Projekt V173 (210 F-Punkte, 3 ersetzt, 141 fertig, 27 teilweise, 39 offen). Tests 853.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- F-208: Tooltips mit Begriffs-Erklärung → Sprung ins Glossar (z. B. „Im Glossar“ in der Hilfe-Ansage oder Alt-Klick); Begriffe ohne „=“-Form in `TERMS` (z. B. `slot`, `view`) prüfen, ob sie fehlen.
- Glossar enthält einen Begriff „Adjust“ aus `TERMS` – prüfen, ob der Name für Anwender verständlich ist (sonst in terms.ts umbenennen).
- Rad „Pad“ zeigt in der zugeklappten Kopfleiste keinen sichtbaren Namen „Pad“ – ggf. wie in der Hilfe („Zeigen“ links neben dem Rad) beschriften.
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.

## Prüfliste für Enrico (zusätzlich zu V77–V172, Testphase ab 07.12.)

- **Hilfe (?):** oben Rad „Zeigen“ auf „Glossar A–Z“ drehen → alle Begriffe alphabetisch; Buchstabe antippen springt; Suchfeld findet Begriffe; „In der Hilfe“ zeigt den ausführlichen Eintrag.
- **iPhone, Kopfleiste:** kein „NewSlot“ mehr.
- **Leeres Kanban im Pad:** kein Rollbalken unter der Leiste „Art …“.

## Commit-Text V173 (e-sources)

**Summary:** `V173: Glossar A–Z in der Hilfe (F-208), Smartphone ohne NewSlot, leeres Kanban ohne Rollbalken`

**Description:**
```
- Hilfe (?): Rad „Zeigen“ schaltet zwischen Funktionen und Glossar A–Z – alle Begriffe alphabetisch mit Erklärung, Buchstabenleiste, Suche, Sprung „In der Hilfe“ (F-208); Quelle bleibt terms.ts und Hilfe „Begriffe“
- Smartphone: „NewSlot“ nicht mehr in der Kopfleiste (dort gilt nur der Notizen-Modus)
- Leeres Kanban im Pad: Rollbalken scheint nicht mehr unter der Leiste „Art …“ durch
- Lastenheft „Gebaut V173“, F-208, F-212 (Vermerk angeglichen), Handbuch Kap. 1/10/13, APP_VERSION V173, Live-Projekt V173, Übergabe V173; Tests 853

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6fAKMBW7Y35iCJute
```
