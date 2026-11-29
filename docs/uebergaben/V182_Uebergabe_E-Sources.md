# Übergabe V182 → V183 E-Sources

Stand: 29.11.2026 · Chat V182 · Nächster Chat: **V183 E-Sources**

## Startanweisung für den neuen Chat




> Das ist Chat **V183 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V182“** und **„Gebaut V181“**, **F-141** (Absätze V181/V182), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, **V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), **V181: Body-Knoten `083ec2ae-b8d0`** (`under: {object: node, id: "083ec2ae-b8d0"}`, Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`; alle Fäden beantwortet bzw. aufgelöst). Stand V182: keine offenen Fragen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V183:** mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“) – jedes davon braucht vorher ein Entscheidungs-Doc an der Seite (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V182_…`, kleine Punkte aus `V74_`–`V182_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **46** `*.test.ts`, neu `ebenen.test.ts`, `projectSearch.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V182: **884** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Zeichen (ab V180, NF-09):** hinter jedes emojifähige Zeichen (↕ ↔ ↩ ↗ ▶ ☑ ⚙ ⚠ © …) gehört U+FE0E – im Code als Zeichen oder `\uFE0E`. `textzeichen.test.ts` schlägt sonst fehl und nennt Datei und Zeile.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder) – noch nicht gelöscht (keine Freigabe erbeten).

**Browser (ab V181, zusätzlich):** Projekt-Suche im Testmodus: erst „Beispielprojekt „ColorGentlemen“ anlegen“, dann Suchfeld (`getByRole('combobox', {name: /durchsuchen/})`) füllen; Treffer über `getByRole('option')` und deren `aria-label`. Jede Änderung an `terms.ts` lädt die Seite ganz neu → Testprojekt weg. Alt+Enter im Suchfeld öffnet einen Vorgang als Notiz (Pad bleibt offen).

**Browser (ab V182, zusätzlich):** Projekt-Desk im Testmodus: Kopfleiste „Desk „Main Desk“: Projekt-Desk …“ › „An Projekt binden …“ › ColorGentlemen; ein zweites Projekt gibt „Live-Projekt E-Sources“ (nur Testmodus, verändert nichts). In der Suche steht `role=option` auch in Auswahllisten der Seite (Eigner) – Treffer über `getByRole('listbox').first().getByRole('option')` lesen. Lage einer Zeile messen: `document.activeElement.getBoundingClientRect()` gegen `innerHeight`. Der eingebaute Browser kann `prefers-contrast` und zwei Geräte (F-240) nicht nachstellen.

## Was in V182 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177, V181 ohne neue Kommentare.
2. **Fokus beim zweiten Öffnen:** derselbe Risiko-/Änderungs-Treffer zweimal hintereinander → Fokus jetzt wieder am Eintrag (`steerFocus` mit Zeitstempel, `focusAt` in `ProjectSteer`). Im Browser geprüft.
3. **S6 „In allen Projekten suchen“ im Browser:** Desk an ColorGentlemen gebunden, Live-Projekt im Testmodus dazu – Suche zeigt nur ColorGentlemen, „In allen Projekten suchen“ holt E-Sources dazu, Enter öffnet dessen PSP mit „Zurück zu „ColorGentlemen““.
4. **Dabei gefunden und behoben:** Die gewählte PSP-Zeile lag nach dem Sprung im langen PSP unter dem Bildschirmrand (810 px bei 768 px) → `components/focusFound.ts` (Fokus ohne Scrollen, Zeile mittig, nach zwei Bildwechseln noch einmal), in PSP und Register. Geprüft mit F-16 und F-227.
5. Hilfe „Suchen“, Handbuch 10 + Änderungsverzeichnis V182, Lastenheft F-141 und „Gebaut V182“, `APP_VERSION = 'V182'`, Live-Projekt V182 (211 F-Punkte, 3 ersetzt, 146 fertig, 28 teilweise, 34 offen). Tests 884, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-141 nach dem Test:** ggf. anpassen. Option C (Suchwörter „projekt:…“, Befehle) eigenes Paket nach der Testphase.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** S7 Personen/Rollen in der Projekt-Suche (ICB4-Stakeholder, Ressourcen); F-04 Portal-Liste auf dem Smartphone; F-154 Altbegriffe im Lastenheft (ohne Doc möglich). Weitere große Pakete: F-16, F-19, F-115, F-148, F-90/F-107.
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar (Prüfliste).

## Prüfliste für Enrico (zusätzlich zu V77–V181, Testphase ab 07.12.)

- **Risiko zweimal öffnen:** „versteckte Mängel“ suchen, Enter; noch einmal suchen, Enter → beide Male hat der Eintrag den Fokus.
- **Langes PSP:** Live-Projekt E-Sources, „F-227“ suchen, Enter → Zeile ist sichtbar und gewählt (nicht unter dem Rand); „F-16“ → Zeile mittig.
- **Projekt-Desk:** Desk an ColorGentlemen binden, „Handbuch“ suchen → nur „In allen Projekten suchen“; darauf → Treffer aus E-Sources; Enter → PSP von E-Sources, „Zurück zu „ColorGentlemen““ bringt zurück.
- **Kontrast erhöhen** (Systemeinstellung) und **F-240 Abgleich** auf zwei Geräten.

## Commit-Text V182 (e-sources)

**Summary:** `V182: Sprung aus der Suche – Zeile mittig sichtbar, Fokus auch beim zweiten Öffnen`

**Description:**
```
- Register: derselbe Risiko-/Änderungs-Treffer zweimal hintereinander geöffnet bekommt wieder den Fokus (steerFocus mit Zeitstempel)
- focusFound.ts: gefundene Zeile in PSP und Register mittig sichtbar (lag im langen PSP unter dem Bildschirmrand)
- S6 „In allen Projekten suchen“ im Browser geprüft (gebundener Projekt-Desk, Live-Projekt im Testmodus)
- Hilfe „Suchen“, Handbuch 10, Lastenheft F-141 und „Gebaut V182“, APP_VERSION V182, Live-Projekt V182, Übergabe V182; Tests 884

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4KDhQ2E1v5PcLdtBx
```
