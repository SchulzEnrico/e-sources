# Übergabe V180 → V181 E-Sources

Stand: 29.11.2026 · Chat V180 · Nächster Chat: **V181 E-Sources**

## Startanweisung für den neuen Chat



> Das ist Chat **V181 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V180“** (vor „Gebaut V179“), **NF-09**, **F-243**, **F-157**, **F-141**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, **V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), **V177: Tab `33932f3c-6126`** (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`). Stand V180: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V181:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V180_…`, kleine Punkte aus `V74_`–`V180_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **44** `*.test.ts`, neu `textzeichen.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V180: **877** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Zeichen (ab V180, NF-09):** hinter jedes emojifähige Zeichen (↕ ↔ ↩ ↗ ▶ ☑ ⚙ ⚠ © …) gehört U+FE0E – im Code als Zeichen oder `\uFE0E`. `textzeichen.test.ts` schlägt sonst fehl und nennt Datei und Zeile.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder).

## Was in V180 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177 ohne neue Kommentare (V171 nur alte, aufgelöste Fäden).
2. **Nachtrag V179** (U+FE0E, iPad-Emoji am Anfasser): Lastenheft „Gebaut V179“, Handbuch-Änderungsverzeichnis V179, Prüfliste unten.
3. **Wächter NF-09:** `textzeichen.test.ts` meldet jedes emojifähige Zeichen ohne U+FE0E in `src`; gefunden und behoben: ⚠︎ (Layout-Warnung, `ProjectLayout.tsx`), © (Menü).
4. **F-157 im Browser** (hell/dunkel, 1400 × 900): Nummernkreise der Schema-Bilder waren schwarz (`fill: var(--lo)` = RGB-Dreier, ungültig) → `var(--panel-2)`; Nummern auf Akzentfarbe in `--on-accent`; `prefers-contrast: more` mit voll deckenden Linien. Handbuch-SVGs nicht betroffen (fest eingefärbt).
5. **„Zeig es mir“** (Desk, Launcher, View geprüft): beim Desk lag „Hier: Desk“ auf ES-Zeichen und Desk-Namen → großer Rahmen: Meldung innen unten mittig (`showMeTagPos` in `termPics.ts`, Test); Meldungstext in `--on-accent`.
6. **Hilfe auf 390 px:** Einleitung eine Zeile mit „mehr/weniger“, Buchstabenleiste eine wischbare Zeile (Touch 44 px); Kopf endet bei ~320 statt ~420 px.
7. Hilfe „Glossar A–Z“, Handbuch 10 + Änderungsverzeichnis V180, Lastenheft F-157, NF-09, „Gebaut V180“, `APP_VERSION = 'V180'`, Live-Projekt V180 (211 F-Punkte, 3 ersetzt, 145 fertig, 29 teilweise, 34 offen). Tests 877, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **Tour-Schritte mit Bild** (F-157 B3) nicht eigens im Browser angesehen – nutzen denselben Baustein `TermPic`, Fix greift mit.
- `prefers-contrast: more` lässt sich im eingebauten Browser nicht einschalten – nur per Code geprüft (Prüfliste).
- **Vorschlag (noch nicht entschieden):** Projekte in der Suche finden und öffnen (F-141 „Vorgänge“, F-25) – vorher Doc an der Seite.
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V179, Testphase ab 07.12.)

- **iPad (Nachtrag V179):** Anfasser ↕︎ zwischen zwei Pads und Knöpfe mit ↩︎/⚙︎ erscheinen als Schrift im E-Sources-Design, nicht als blaues Emoji. Ebenso ⚠︎ in der Layout-Warnung eines Projekts.
- **Bilder im hellen Design:** Hilfe (?) › Glossar A–Z › „Stack“ › „Bild zeigen“ → Ziffern 1–6 in weißen Kreisen gut lesbar, 3 (Stack) auf der Akzentfarbe.
- **Kontrast erhöhen** (Mac: Systemeinstellungen › Bedienungshilfen › Anzeige; iPad: Bedienungshilfen › Anzeige & Textgröße): Linien der Bilder kräftig, nicht blass.
- **„Zeig es mir“ beim Desk:** Glossar › „Desk“ › „Zeig es mir“ → „Hier: Desk“ steht unten in der Mitte, Logo und „Main Desk“ bleiben frei.
- **iPhone, Hilfe:** Einleitung eine Zeile, „mehr“ klappt sie auf; Buchstaben A–Z in einer Zeile seitlich wischen, Tippen springt.
- **Tour mit Bild** (z. B. Tour „Start“, Schritt „Stack“): Bild mit lesbaren Nummern, hell und dunkel.

## Commit-Text V180 (e-sources)

**Summary:** `V180: Bilder hell/Kontrast lesbar, „Zeig es mir“ am Desk frei, Hilfe-Kopf auf dem Telefon kleiner, Wächter für Textzeichen (NF-09)`

**Description:**
```
- Nachtrag V179 (U+FE0E gegen Emoji auf dem iPad) in Lastenheft, Handbuch und Prüfliste
- NF-09: textzeichen.test.ts meldet emojifähige Zeichen ohne U+FE0E; ⚠ und © nachgezogen
- F-157: Nummernkreise der Schema-Bilder lesbar (fill war ungültig), Nummer auf Akzent in --on-accent, „Kontrast erhöhen“ mit voll deckenden Linien
- „Zeig es mir“: bei großem Rahmen (Desk) Meldung innen unten mittig statt auf der Kopfleiste (showMeTagPos, Test)
- Hilfe auf dem Smartphone: Einleitung einklappbar („mehr“), Buchstabenleiste als wischbare Zeile
- Hilfe, Handbuch 10, Lastenheft „Gebaut V180“, APP_VERSION V180, Live-Projekt V180, Übergabe V180; Tests 877

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4zJwXgJaRGWdZ1sys
```
