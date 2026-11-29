# Übergabe V187 → V188 E-Sources

Stand: 29.11.2026 · Chat V187 · Nächster Chat: **V188 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V188 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V187“** und **„Gebaut V186“**, **F-90**, **F-107**, **F-246**, **F-247**, **F-154**, **F-245**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, V183 Personen in der Projekt-Suche https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L, V184 ColorGentlemen abgeschlossen https://claude.ai/artifact/D7CJh4kwxsg4CjBhzP4S6t, V185 W3 und laufende Projekte https://claude.ai/artifact/JbZFJByaYF1MyPkURZjHHu, V186 Fokus-Timer https://claude.ai/artifact/6FfvowHuVYfHF9GXrZe3vR, **V187 Zeiteinträge https://claude.ai/artifact/Lkx9RuVBR1xNDpm2qwnrVa** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, V171: Body-Knoten `2a763478-288f` (`under: {object: node, …}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), V181: Body-Knoten `083ec2ae-b8d0` (Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`), V183: Body-Knoten `96d711ce-3a7a` (Doc-Slug `c756d08a-1803-4395-a85f-7c02787c7d59`), V184: Tab `11fa206c-3004` (Doc-Slug `620b17ef-bcfc-48d6-8e3f-946ac418d751`), V185: Tab `5cadc7eb-2f64` (Doc-Slug `8e7e849b-f632-4825-a6d6-6cb1895c0be4`), V186: Tab `b31af63e-db09`, Body-Knoten `1c94e1c8-fc82` (Doc-Slug `2a8a189d-a60d-4ece-b71b-e2a9dc2500ca`), **V187: Tab `9dc9ba6c-8f4b`, Body-Knoten `0f431655-8e7c`** (Doc-Slug `a00099e6-4050-4e7f-88fc-b0864ded5a05`; keine Fäden, Antworten im Chat). Bisher alle Fäden beantwortet bzw. aufgelöst. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. **Erstes Paket V188:** mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“, jedes mit Doc an der Seite; Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231, **neue Zeichen im Code immer mit U+FE0E**. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V187_…`, kleine Punkte aus `V74_`–`V187_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **48** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V187: **923** grün (**50** `*.test.ts`, neu `timeSheet.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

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

**Browser (ab V186, zusätzlich):** Der Fokus-Timer steht in der Kopfleiste (`.tb-ft__btn`, im Überlauf „»“, solange er nicht läuft); **Alt/⌥+O** öffnet sein Fenster (`getByRole('dialog', {name: 'Fokus-Timer'})`, per Portal an `body`), in einer Notiz (`[data-note-id]`) startet es den Fokus auf diese Karte. Stand je Gerät in `localStorage` `es-focus-timer-v1` (im Testmodus nicht). Eine Notiz lässt sich im Testmodus weiter nicht sichtbar öffnen – Knopf „Fokus“ in der Notiz nur per Test.

**Lastenheft-Begriffe (ab V186, F-154 fertig):** Slot, Stack, Source/Library, Desk/Dashboard. „Lesezeichen“ steht nur noch für Browser-Lesezeichen (Import, Lesezeichenleiste, Bookmarklet), „Arbeitsfläche“ nur als Name des Gesamtstands beim Export (wie in der App) und im Verlauf. Abschnittsnamen „Desk und Raster“, „Library und Sources“ – `tools/live_project.py` `STORY` hat die neuen Schlüssel.

**Neue Dateien statt Heredoc (V186):** Längere Dateien lassen sich im Container schreiben (`/mnt/user-data/outputs/…`) und mit `device_commit_files` ins Repo legen.

**Browser (ab V187, zusätzlich):** Die Stechuhr steht in der Kopfleiste neben dem Fokus-Timer (`.tb-clock`, im Überlauf, solange nicht gestempelt); **Alt/⌥+U** öffnet sie (`getByRole('dialog', {name: 'Stechuhr'})`, Portal an `body`), Esc oder Klick daneben schließt. Stundenzettel: Cockpit (Fokusanzeige) › Rad „Ansicht im Cockpit“ (`slider`) mit Pfeil rechts auf „Personen“ → `section.tsh`. Auswertung: Beispiel anlegen, Projekt-Suchfeld „Lessons Learned“ → Treffer „14 Lessons Learned“ → `.tsh--dev`. Bei ColorGentlemen ist ab Werk keine Abweichung „groß“ (alle unter 20 % bzw. 2 h) – zum Prüfen die Grenze senken. Zeiteinträge und Erfahrungswert stehen in der Notiz – im Testmodus nur per Test.

**Neue Dateien (V187):** `workspace/timeSheet.ts` (Logik), `components/TimeSheet.tsx` (Oberfläche), Klassen `tsh…`. Einträge ohne `person` gehören dem eigenen Profil (`meId`). `Workspace.clock` ist geräteeigen (`DEVICE_FIELDS`, `PART_OF`).

**Docs exportieren (V187):** `Claude_Docs__export` liefert nur Base64 in den Chat – das PDF entsteht wie V177 aus einem selbst geschriebenen Markdown (`/mnt/user-data/outputs/…md` → `device_commit_files` nach `Projects/Claude outputs/` → pandoc → soffice).

## Was in V187 passiert ist

1. **Docs** K14 bis V186 ohne neue Kommentare.
2. **Paket gewählt:** Zeiteinträge (F-90 Rest). **Entscheidungs-Doc „V187 – Zeiteinträge, Stundenzettel und Aktuelle Arbeit“** (https://claude.ai/artifact/Lkx9RuVBR1xNDpm2qwnrVa, PDF `docs/Arbeitspakete/V187_Zeiteintraege.pdf`). Enrico 09:22–09:24: Stechuhr (nur in E-Sources, auch mobil) und Zeiten in Lessons Learned für spätere Planung; 09:25: ICB4 und andere Regeln prüfen, dann nach den Vorschlägen bauen → Abschnitt „Was ICB4 und die anderen Regeln sagen“ (ICB4 4.5.4/4.5.8/4.5.10, Report, DIN 69901-2, HERMES, MS Project, PMBOK, BAG 13.09.2022, ArbZG-Reformentwurf, ArbZG § 4, DSGVO/BetrVG), Z1–Z23 „Vorschlag ✓“. Drei Abweichungen im Doc vermerkt (Z4 eigenes Profil, Z16 Grenzen über der Auswertung, Z21 Hinweis in der Stechuhr statt Regel).
3. **Gebaut:** Zeiteinträge in der Notiz (ändern, löschen mit Rückgängig, von Hand, Person), Stundenzettel im Cockpit „Personen“ (Woche, Zellen tippen, CSV, Drucken, Anwesenheit/nicht zugeordnet), Stechuhr (Alt/⌥+U, Nachtragen, Verlauf, ArbZG-Hinweis, mobil 44 pt, Fokus-Timer fragt „Kommen“), Auswertung Plan gegen Ist oben in Formular 14 mit „Als Lesson übernehmen“, Erfahrungswert mit Faktor in der Notiz, MSPDI `ActualWork`/`ActualStart`/`TimephasedData` Typ 2 je Zuordnung (Export und Import). Lastenheft neu **F-246** (Stechuhr), **F-247** (Zeiten in Lessons Learned).
4. **Test:** neu `timeSheet.test.ts` (13); 923 grün, tsc sauber.
5. **Browser (Testmodus):** Stechuhr (Alt/⌥+U, Kommen, Schließen per Klick daneben), Auswertung in Formular 14, Stundenzettel im Cockpit „Personen“; keine Seitenfehler. Behoben: Esc/Klick daneben schließt die Stechuhr auch ohne Fokus darin; Fußzeilen des Stundenzettels nicht mehr abgeschnitten.
6. Hilfe „Zeiteinträge und Stundenzettel“, „Stechuhr“, „Plan gegen Ist und Erfahrungswerte“; Glossar Zeiteintrag, Stundenzettel, Stechuhr, Aktuelle Arbeit, Erfahrungswert; Handbuch 6, 7.1, 7.3, 12, Änderungsverzeichnis V187; Lastenheft F-90, F-107, F-246, F-247, „Gebaut V187“; `APP_VERSION = 'V187'`; Live-Projekt V187 (215 F-Punkte, 152 fertig, 27 teilweise, 32 offen).

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9) – darunter MS-Project-Rundreise mit Tageswerten.
- **F-90 Rest (Option C, Z13):** mehrere Timer parallel und eigene Regeln – nach der Testphase.
- **Z21 als Regel:** ArbZG-Hinweis abschaltbar im Cockpit › Regeln, falls gewünscht.
- **Stundenzettel im Projekt-Cockpit** (Z5, nur dieses Projekt): `Timesheet` kann `project` schon, ist dort noch nicht eingebaut.
- **F-91 Team-Timer** braucht Konten (F-81); dann auch Abgleich der Stechuhr.
- **Gantt ohne Kalender** endet am 22.06.2021 – wie bisher. **F-141 nach dem Test** ggf. anpassen.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** F-16 Screenshot je Portal, F-19 automatisch neu laden, F-115 Gerätemenü, F-148 Word/Excel im Portal, Stundenzettel im Projekt-Cockpit.
- **Löschen:** in `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, `V187_doc.md`, Ordner `v175/`, `v176/`, `v177/` (keine Freigabe erbeten).
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar.

## Prüfliste für Enrico (zusätzlich zu V77–V186, Testphase ab 07.12.)

- **Zeiteinträge:** In einer Notiz mit Aufwand „Zeiteinträge (n)“ aufklappen; Minuten ändern → „Aufwand – Ist“ zieht nach; löschen → Meldung am Ort mit „Rückgängig“; „+ Eintrag“; Person wechseln.
- **Stundenzettel:** Cockpit › Personen › ich: Woche mit ‹ › wechseln (Knöpfe gut sichtbar?), Zelle ändern, CSV öffnen (Excel), „Drucken / PDF“.
- **Stechuhr:** Alt/⌥+U bzw. Uhr-Knopf; Kommen, Pause, Weiter, Gehen; „Nachtragen um …“; Stempel ändern → „geändert“ und Verlauf; Stundenzettel zeigt Anwesend und „noch keiner Karte zugeordnet“.
- **Stechuhr mobil:** auf iPhone und iPad große Knöpfe, im Überlauf » erreichbar.
- **Fokus ohne Stempel:** Fokus-Timer starten → „Kommen um … stempeln?“ unter dem Knopf.
- **ArbZG:** nach über 6 h ohne 30 min Pause Hinweis in der Stechuhr, Knopf rot.
- **Formular 14:** Auswertung Plan gegen Ist mit Summen je Phase und Art; Grenze senken (z. B. 5 % / 1 h) → „groß“ und „Als Lesson übernehmen“ → neue Lesson mit Zahlen.
- **Erfahrungswert:** neues Projekt, Vorgang z. B. „Lackiermeister einstellen“ → in der Notiz Erfahrungswert aus ColorGentlemen, Faktor 1,2, übernehmen → Plan und Text.
- **MS Project:** Projekt mit Einträgen exportieren, in MS Project „Aktuelle Arbeit“ und Arbeitsauslastung je Tag ansehen, zurück importieren → Einträge mit Person.

## Commit-Text V187 (e-sources)

**Summary:** `V187: Zeiteinträge, Stundenzettel, Stechuhr und Plan/Ist in Lessons Learned (F-90/F-107, F-246, F-247)`

**Description:**
```
- Zeiteinträge in der Notiz: Tag, Minuten, Person ändern, löschen mit Rückgängig am Ort, „+ Eintrag“ von Hand; Ist bleibt die Summe
- Stundenzettel je Person und Woche im Cockpit „Personen“: Zellen tippbar (Differenz als Eintrag), CSV und Drucken, Anwesenheit und „noch keiner Karte zugeordnet“
- Stechuhr in der Kopfleiste (Alt/⌥+U): Kommen, Pause, Weiter, Gehen, Nachtragen, Verlauf der Änderungen, Hinweis nach ArbZG § 4, mobil große Knöpfe, nur auf diesem Gerät; Fokus-Timer bietet „Kommen“ an
- Formular 14 Lessons Learned: Auswertung Plan gegen Ist je Vorgang, Phase und Art, große Abweichungen als Lesson übernehmen
- Erfahrungswert aus abgeschlossenen Projekten in der Notiz, mit Faktor übernehmen
- MS Project: Aktuelle Arbeit und Aktueller Anfang je Zuordnung, Tageswerte (TimephasedData Typ 2), Import zurück in Einträge
- Neu timeSheet.ts, TimeSheet.tsx, timeSheet.test.ts; Tests 923
- Entscheidungs-Doc V187 mit ICB4- und Rechtsprüfung, Hilfe, Glossar, Handbuch 6/7.1/7.3/12, Lastenheft F-90/F-107/F-246/F-247 und „Gebaut V187“, APP_VERSION V187, Live-Projekt V187, Übergabe V187

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6fd6Gi8xZprPRtCpw
```
