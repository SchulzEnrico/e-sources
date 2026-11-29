# Übergabe V185 → V186 E-Sources

Stand: 29.11.2026 · Chat V185 · Nächster Chat: **V186 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V186 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V185“** und **„Gebaut V184“**, **F-245**, **F-154**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, V183 Personen in der Projekt-Suche https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L, V184 ColorGentlemen abgeschlossen https://claude.ai/artifact/D7CJh4kwxsg4CjBhzP4S6t, **V185 W3 und laufende Projekte https://claude.ai/artifact/JbZFJByaYF1MyPkURZjHHu** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), **V181: Body-Knoten `083ec2ae-b8d0`** (`under: {object: node, id: "083ec2ae-b8d0"}`, Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`; alle Fäden beantwortet bzw. aufgelöst), V183: Body-Knoten `96d711ce-3a7a` (`under: {object: node, id: "96d711ce-3a7a"}`, Doc-Slug `c756d08a-1803-4395-a85f-7c02787c7d59`; alle Fäden beantwortet), V184: Tab `11fa206c-3004`, Body-Knoten `871641bc-383c` (Doc-Slug `620b17ef-bcfc-48d6-8e3f-946ac418d751`; Faden „a“ beantwortet), **V185: Tab `5cadc7eb-2f64`, Body-Knoten `0e7ebd44-e75e`** (Doc-Slug `8e7e849b-f632-4825-a6d6-6cb1895c0be4`; keine Fäden, Antwort im Chat). Stand V185: keine offenen Fragen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V186:** **F-154 Rest** (Lastenheft-Altbegriffe Area → Slot, Stapel → Stack, Lesezeichen → Source/Library, Arbeitsfläche → Desk – Geschlecht wechselt, Stelle für Stelle, ohne Doc; Verlauf „Gebaut V…“, Begriffstabelle, Änderungsverzeichnis und F-154 selbst bleiben); danach mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“, jedes mit Doc an der Seite; Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V185_…`, kleine Punkte aus `V74_`–`V185_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **48** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V185: **902** grün (**48** `*.test.ts`, neu `w3Project.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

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

**Browser (ab V185, zusätzlich):** Ein Doppelklick bzw. Enter auf eine Gantt-Zeile öffnete im Testmodus keine sichtbare Notiz (kein `[aria-label^="Notiz: …"]`) – das Wort „archiviert“ im PSP/Gantt ist darum nur per Test geprüft, nicht im Browser. **W3 läuft in der App über den Regel-Baukasten** (`ruleRun.ts` `runCheck`/`runOn`), nicht über `ruleSet.ts` `sweep` (nur noch Tests).

**Gestrichene F-Punkte (ab V185):** `- **F-nn** \[✗ gestrichen …\]` – `tools/live_project.py` lässt ✗ wie ⇢ weg.

## Was in V185 passiert ist

1. **Docs** K14 bis V184 ohne neue Kommentare.
2. **F-04 gestrichen** (Enrico: auf dem Smartphone nur Notizfunktion und Ansicht von Teilen aus dem Projekt, vorrangig Dokumente, inkl. Teilen – keine Portal-Liste). `live_project.py` kennt ✗.
3. **Entscheidungs-Doc „V185 – W3 und laufende Projekte“** (https://claude.ai/artifact/JbZFJByaYF1MyPkURZjHHu, PDF `docs/Arbeitspakete/V185_W3_laufende_Projekte.pdf`): Enrico „W3 nach deinem Vorschlag und der Leitlinie der ICB4“ → Option C, W1–W8 Vorschlag.
4. **Gebaut (F-245):** W3 archiviert keine Notiz mit Projekt (`ruleRun.ts` `runOn`, `ruleSet.ts` `sweep`). **Befund:** Der V184-Schutz für abgeschlossene Projekte saß nur in `sweep` und griff in der App nie – jetzt behoben. Von Hand Archiviertes zählt im Projekt weiter: `notes.ts` `countsIn` + `progress`, `psp.ts` (bleibt, Feld `archived`), `gpm.ts` `notesOfPhase`, `gpmCalc.ts` (Fortschritt Teilschritte, Projektstatus, Termintrend, fehlende Sätze), `risks.ts`, `formKit.ts` (Personen, Beschaffung). PSP und Gantt zeigen das Wort „archiviert“ (`.pj__arch`, Tooltip). Meldungen am Ort in Notiz, Kanban und Matrix („bleibt im Projekt erhalten“). Regeltext W3 ergänzt. Projekt-Board/To-do blenden Archiviertes weiter aus.
5. **Test:** neu `w3Project.test.ts` (6); `gpm.test.ts` nachgezogen (F-244 seit V184 fertig – der Test war seit dem V184-Lauf von `live_project.py` rot; F-04 gestrichen). 902 grün, tsc sauber.
6. **F-154 teilweise:** Lastenheft Panel → Portal (210, Genitiv/Dativ korrigiert), Fokus-Radar → Cockpit, Gesamtfokus → Fokusanzeige, Werkzeugkasten → Toolbox, Sphere → Space, Szenario → Case, Ablage → Launcher.
7. Handbuch 5 und 7 (Archivieren im Projekt) und Änderungsverzeichnis V185, Lastenheft F-04, F-154, F-245, „Gebaut V185“, `APP_VERSION = 'V185'`, Live-Projekt V185 (213 F-Punkte, 148 fertig, 27 teilweise, 34 offen).
8. Browser (Testmodus): ColorGentlemen angelegt, Gantt ohne Seitenfehler.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-154 Rest** (siehe Startanweisung): Area (41), Stapel (44), Lesezeichen (78), Arbeitsfläche (39) im Lastenheft.
- **Gantt ohne Kalender** endet am 22.06.2021 (mit Feiertagen HH 30.06.2021 wie im Report) – wie bisher.
- **F-141 nach dem Test:** ggf. anpassen; Option C aus V181 (Suchwörter, Befehle) nach der Testphase.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** F-16, F-19, F-115, F-148, F-90/F-107.
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar.

## Prüfliste für Enrico (zusätzlich zu V77–V184, Testphase ab 07.12.)

- **W3 an** (Cockpit › Regeln): ein erledigter Projektvorgang bleibt nach 30 Tagen „erledigt“; eine freie Notiz wird archiviert.
- **Von Hand archivieren** (Notiz „archivieren“, Kanban, Eisenhower): Meldung „… bleibt im Projekt erhalten“ am Ort.
- **PSP und Gantt:** der archivierte Vorgang steht weiter an seiner Stelle, durchgestrichen wie erledigt, mit dem Wort „archiviert“ (Tooltip erklärt es); Phasen, Fortschritt und Projektstatus ändern sich nicht.
- **Register:** archiviertes Risiko bzw. archivierte Änderung bleibt in der Liste.
- **Regel W3:** Beschreibung endet mit „Vorgänge in Projekten bleiben erhalten.“

## Commit-Text V185 (e-sources)

**Summary:** `V185: W3 lässt Projektvorgänge aus, Archiviertes zählt im Projekt weiter (F-245); F-04 gestrichen; Lastenheft-Begriffe teilweise (F-154)`

**Description:**
```
- W3 archiviert keine Notizen eines Projekts mehr, auch nicht in laufenden Projekten (Regel-Baukasten und sweep); der V184-Schutz griff in der App nicht
- Von Hand Archiviertes bleibt im Projekt: PSP und Gantt (mit Wort „archiviert“), Phasen, Fortschritt, Projektstatus, Termintrend, Register, Formulare
- Meldung am Ort beim Archivieren eines Projektvorgangs (Notiz, Kanban, Matrix); Regeltext W3 ergänzt
- F-04 gestrichen (Smartphone: nur Notizen und Projekt-Ansicht); live_project.py lässt ✗ weg
- Lastenheft: Panel → Portal, Fokus-Radar → Cockpit, Gesamtfokus → Fokusanzeige, Werkzeugkasten → Toolbox, Sphere → Space, Szenario → Case, Ablage → Launcher (F-154 teilweise)
- Neu w3Project.test.ts; gpm.test.ts nachgezogen; Tests 902
- Entscheidungs-Doc V185, Handbuch 5/7, Lastenheft F-245 und „Gebaut V185“, APP_VERSION V185, Live-Projekt V185, Übergabe V185

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q77MeduHMvYESMSEYj
```
