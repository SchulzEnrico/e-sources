# Übergabe V184 → V185 E-Sources

Stand: 29.11.2026 · Chat V184 · Nächster Chat: **V185 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V185 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V184“** und **„Gebaut V183“**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, V183 Personen in der Projekt-Suche https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L, **V184 ColorGentlemen abgeschlossen https://claude.ai/artifact/D7CJh4kwxsg4CjBhzP4S6t** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), **V181: Body-Knoten `083ec2ae-b8d0`** (`under: {object: node, id: "083ec2ae-b8d0"}`, Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`; alle Fäden beantwortet bzw. aufgelöst), V183: Body-Knoten `96d711ce-3a7a` (`under: {object: node, id: "96d711ce-3a7a"}`, Doc-Slug `c756d08a-1803-4395-a85f-7c02787c7d59`; alle Fäden beantwortet), **V184: Tab `11fa206c-3004`, Body-Knoten `871641bc-383c`** (Doc-Slug `620b17ef-bcfc-48d6-8e3f-946ac418d751`; Faden „a“ beantwortet). Stand V184: keine offenen Fragen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V185:** mit Enrico das nächste Paket wählen (F-244 ist in V184 gebaut); danach mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“, jedes mit Doc an der Seite; Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V183_…`, kleine Punkte aus `V74_`–`V183_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **47** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V184: **896** grün (**47** `*.test.ts`, neu `sampleClosed.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Zeichen (ab V180, NF-09):** hinter jedes emojifähige Zeichen (↕ ↔ ↩ ↗ ▶ ☑ ⚙ ⚠ © …) gehört U+FE0E – im Code als Zeichen oder `\uFE0E`. `textzeichen.test.ts` schlägt sonst fehl und nennt Datei und Zeile.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder) – noch nicht gelöscht (keine Freigabe erbeten).

**Browser (ab V181, zusätzlich):** Projekt-Suche im Testmodus: erst „Beispielprojekt „ColorGentlemen“ anlegen“, dann Suchfeld (`getByRole('combobox', {name: /durchsuchen/})`) füllen; Treffer über `getByRole('option')` und deren `aria-label`. Jede Änderung an `terms.ts` lädt die Seite ganz neu → Testprojekt weg. Alt+Enter im Suchfeld öffnet einen Vorgang als Notiz (Pad bleibt offen).

**Browser (ab V182, zusätzlich):** Projekt-Desk im Testmodus: Kopfleiste „Desk „Main Desk“: Projekt-Desk …“ › „An Projekt binden …“ › ColorGentlemen; ein zweites Projekt gibt „Live-Projekt E-Sources“ (nur Testmodus, verändert nichts). In der Suche steht `role=option` auch in Auswahllisten der Seite (Eigner) – Treffer über `getByRole('listbox').first().getByRole('option')` lesen. Lage einer Zeile messen: `document.activeElement.getBoundingClientRect()` gegen `innerHeight`. Der eingebaute Browser kann `prefers-contrast` und zwei Geräte (F-240) nicht nachstellen.

**Browser (ab V183, zusätzlich):** Projekt-Suchfeld: `getByRole('combobox', {name: /„ColorGentlemen“ suchen|In allen Projekten suchen/}).last()`, Treffer in `getByRole('listbox', {name: 'Treffer im Projekt'})`. Alt/⌥+S springt hinein. Die zentrale Suche heißt `combobox` „Portale, Projekte, Library …“, Liste „Suchtreffer“. Die Slotmaschinen-Einladung („Später“) erscheint gern nach dem ersten Sprung.

**Browser (ab V184, zusätzlich):** Das Beispiel ist abgeschlossen (Termine 01.12.2020–30.06.2021). Anlegen im Testmodus: Knopf „Beispielprojekt „ColorGentlemen“ anlegen“ ist von den Pads verdeckt – `focus()` + Enter. Tests, die Mechanik prüfen, nehmen `Sp.addSampleProject(ws, now, { open: true })` (Planungsstand). Der Report liegt als `docs/Hintergrund/ColorGentlemen_Report.pdf` (gitignore), Text mit `pdftotext -layout`.

**CSS:** Klassen des Projekt-Suchfelds heißen `pjq…` (`pjf…` gehört zu den Formularen).

## Was in V184 passiert ist

1. **Docs** K14 bis V183 ohne neue Kommentare.
2. **Entscheidungs-Doc „V184 – ColorGentlemen als abgeschlossenes Projekt (F-244)“** (https://claude.ai/artifact/D7CJh4kwxsg4CjBhzP4S6t, PDF `docs/Arbeitspakete/V184_ColorGentlemen_abgeschlossen.pdf`): Enrico wählte **A**, Termine original aus dem Report, F3–F7/F9 wie Vorschlag, F8 Report muss gitignore sein, F10 „nimm du es raus“, F11 Aufbau wie im Report.
3. **Report** aus `SchulzEnrico.github.io/_Archiv_Repository/src_documents/Enrico_Schulz_Color_Gentlemen.pdf` nach `e-sources/docs/Hintergrund/ColorGentlemen_Report.pdf` kopiert; `.gitignore` + `docs/Hintergrund/*.pdf`. Es ist ein Planungsreport (Stand 17.05.2021).
4. **Gebaut (F-244):** `web/src/workspace/sampleClosed.ts` – `closeSample` am Ende von `addSampleProject`: Basisplan 14.12.2020, alle 39 Vorgänge erledigt und abgenommen, 24 Arbeitspakete mit Ist-Werten (Tabelle `ACT`), AP-Beschreibung (`WPD`), Einsatz, AP-Statusberichten; 15 Statusberichte (`REPORTS`, MTA-Abweichungen `MS_DEV`), Auflagen, Dokumente, Prüfungen, Beschaffungen (`cg-b1–5`), Protokolle (`cg-p1–4`), Veränderung, Abschluss, Lessons 3–6, Ausgang von Risiken und Änderung 2. `shift` in `sampleProject.ts` ist jetzt die Identität (Termine 2020/21).
5. **F10:** `samples.ts` `isOldSample`/`upgradeSamples` (in `ensureAll` von `useWorkspace.ts`): altes Beispiel (nicht „abgeschlossen“ oder Start ab 2026) wird einmal entfernt und neu angelegt.
6. **Dabei mitgezogen:** `ruleSet.ts` `sweep` – W3 archiviert keine Vorgänge abgeschlossener Projekte; `sheets.ts` `matrixOf` – Matrix eines abgeschlossenen Projekts zeigt alles; `formKit.ts` `openWorkPackages` – im abgeschlossenen Projekt auch erledigte (Eisenhower-Anlage).
7. **Tests:** neu `sampleClosed.test.ts` (7, u. a. „jedes Formular hat Einträge“); angepasst: calendar, mspdi, workspace, gpm (Jahre 2026/27 → 2020/21, Mechanik-Tests mit `{ open: true }`). 896 grün, tsc sauber.
8. **Im Browser geprüft:** Projektliste „abgeschlossen 01.12.2020 30.06.2021 100 % 39 / 39 1560 h“, Basisplan vom 14.12.20, nichts überfällig, keine Seitenfehler.
9. Handbuch 7 (Abgeschlossenes Beispiel, Liste „ergänzt, nicht aus dem Report“) und Änderungsverzeichnis V184, Hilfe „Arbeitskalender“ (30.06.2021), Lastenheft F-244 und „Gebaut V184“, `APP_VERSION = 'V184'`, Live-Projekt V184 (212 F-Punkte, 147 fertig, 28 teilweise, 34 offen).
10. **Nebenbei (Portfolio):** schwarzes ES-Zeichen für den Lebenslauf aus `web/src/assets/es-mark.svg` (das Zeichen im leeren Portal) → `Projects/Claude outputs/logo/es-zeichen-schwarz.svg|png|pdf` (Seitenflächen schwarz-grau abgestuft, 3D bleibt). Die zuerst gebaute schwarze Fassung des alten Portfolio-Logos ist auf Enricos Wunsch gelöscht (Löschfreigabe für `~/Projects` in V184 erteilt).

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **Frage für später:** W3 archiviert erledigte Vorgänge *laufender* Projekte weiter nach 30 Tagen (sie fallen dann aus Phasen, Beschaffung, Fortschritt der Sammelvorgänge). Nur für abgeschlossene Projekte geändert – ggf. eigenes kleines Doc.
- **Gantt ohne Kalender** endet am 22.06.2021 (mit Feiertagen HH 30.06.2021 wie im Report) – wie bisher, Kalender im Steckbrief.
- **F-141 nach dem Test:** ggf. anpassen; Option C aus V181 (Suchwörter, Befehle) nach der Testphase.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** F-04 Portal-Liste auf dem Smartphone; F-154 Altbegriffe im Lastenheft (ohne Doc möglich); W3 für laufende Projekte (s. o.). Weitere große Pakete: F-16, F-19, F-115, F-148, F-90/F-107.
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar.

## Prüfliste für Enrico (zusätzlich zu V77–V183, Testphase ab 07.12.)

- **Altes Beispiel:** Beim ersten Start ist dein ColorGentlemen „abgeschlossen“, 01.12.2020–30.06.2021 (vorher geplant, 2026/27).
- **Projektliste:** Zustand „abgeschlossen“, 100 %, 39 / 39, nichts überfällig.
- **Gantt:** Basisplan vom 14.12.20 zeigen – Plan und Ist liegen übereinander.
- **Formulare:** keines zeigt „Noch keine …“; 8.3 für jedes Arbeitspaket; 12 mit 15 Berichten; 12.1 Abschlussberichte; 7 MTA mit M3-Prognose 01.03. im Januar; 11 Earned Value; 13 Veränderung; 14 Abschluss; 15.2 Eisenhower wie Abb. 17.
- **Risiken:** R1/R2 geschlossen, R3 eingetreten, jeweils mit „Ausgang (30.06.2021)“; Änderung 2 abgelehnt.
- **Bericht:** ganz durchblättern (deutlich länger), Statusberichte und Abschluss mit Unterschriften.

## Commit-Text V184 (e-sources)

**Summary:** `V184: ColorGentlemen als abgeschlossenes Projekt – Original-Termine, Ist-Werte, alle Formulare gefüllt (F-244)`

**Description:**
```
- Beispielprojekt ColorGentlemen ist abgeschlossen: Termine original aus dem Report (01.12.2020–30.06.2021), Basisplan 14.12.2020, alle 39 Vorgänge erledigt und abgenommen
- Neu sampleClosed.ts: Ist-Werte je Arbeitspaket, AP-Beschreibungen (8.3), Einsatz (10), AP-Statusberichte (12.1), 15 Statusberichte mit T/K/L, Earned Value und MTA-Prognosen, Auflagen, Dokumente, Prüfungen, Beschaffungen, Protokolle, Veränderung, Projektabschluss, Lessons Learned, Ausgang von Risiken und Änderungen
- Eine ältere Fassung des Beispiels (geplant, 2026/27) wird beim Laden einmal durch die neue ersetzt
- W3 archiviert keine Vorgänge abgeschlossener Projekte; Eisenhower zeigt dort auch Erledigtes
- Report als lokale Vorlage unter docs/Hintergrund (gitignore)
- Entscheidungs-Doc V184, Handbuch 7, Hilfe, Lastenheft F-244 und „Gebaut V184“, APP_VERSION V184, Live-Projekt V184, Übergabe V184; Tests 896

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5AtAvHxzVU5EidzEF
```
