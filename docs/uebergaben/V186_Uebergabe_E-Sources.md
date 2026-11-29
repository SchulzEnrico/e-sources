# Übergabe V186 → V187 E-Sources

Stand: 29.11.2026 · Chat V186 · Nächster Chat: **V187 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V187 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V186“** und **„Gebaut V185“**, **F-90**, **F-107**, **F-154**, **F-245**, **F-244**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, V183 Personen in der Projekt-Suche https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L, V184 ColorGentlemen abgeschlossen https://claude.ai/artifact/D7CJh4kwxsg4CjBhzP4S6t, V185 W3 und laufende Projekte https://claude.ai/artifact/JbZFJByaYF1MyPkURZjHHu, **V186 Fokus-Timer https://claude.ai/artifact/6FfvowHuVYfHF9GXrZe3vR** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, V171: Body-Knoten `2a763478-288f` (`under: {object: node, …}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), V181: Body-Knoten `083ec2ae-b8d0` (Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`), V183: Body-Knoten `96d711ce-3a7a` (Doc-Slug `c756d08a-1803-4395-a85f-7c02787c7d59`), V184: Tab `11fa206c-3004` (Doc-Slug `620b17ef-bcfc-48d6-8e3f-946ac418d751`), V185: Tab `5cadc7eb-2f64` (Doc-Slug `8e7e849b-f632-4825-a6d6-6cb1895c0be4`), **V186: Tab `b31af63e-db09`, Body-Knoten `1c94e1c8-fc82`** (Doc-Slug `2a8a189d-a60d-4ece-b71b-e2a9dc2500ca`; keine Fäden, Antwort im Chat). Bisher alle Fäden beantwortet bzw. aufgelöst. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. **Erstes Paket V187:** mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“, jedes mit Doc an der Seite; Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231, **neue Zeichen im Code immer mit U+FE0E**. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V186_…`, kleine Punkte aus `V74_`–`V186_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **48** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V186: **910** grün (**49** `*.test.ts`, neu `focusTimer.test.ts`). `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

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

## Was in V186 passiert ist

1. **Docs** K14 bis V185 ohne neue Kommentare.
2. **F-154 fertig (Lastenheft):** Area → Slot (Geschlecht nachgezogen), Stapel → Stack, Lesezeichen → Source/Library (Browser-Lesezeichen bleiben), Arbeitsfläche → Desk/Dashboard; Menünamen wie in der App. `live_project.py`-Geschichten auf die neuen Abschnittsnamen (auch die V185-Umbenennungen). Oberflächen-Reste behoben: Begrüßung „Sources“, „Noch keine Sources in der Library.“, „Stack-Leiste“, Desk-Erklärung „ein eigener Arbeitsplatz“.
3. **Paket gewählt:** F-90/F-107 Fokus-Timer. **Entscheidungs-Doc „V186 – Fokus-Timer und Zeit auf Vorgängen“** (https://claude.ai/artifact/6FfvowHuVYfHF9GXrZe3vR, PDF `docs/Arbeitspakete/V186_Fokus_Timer.pdf`): Enrico „Wir folgen deinen Vorschlägen“ → Option B, T1–T10; 08:49 „auch projektunabhängig nutzbar“ – ja (frei oder an jeder Karte). Abweichungen im Doc vermerkt: **Alt/⌥+O** statt Alt/⌥+F (Feedback), laufende Karte in der Kopfleiste über dem Desk (oberer Stage-Rand = Portal-Kopf).
4. **Gebaut:** `workspace/focusTimer.ts` (Phasen 25/5/15 nach 4, Anhalten, Buchen ab 1 min, Einträge `Note.timeLog`, Ist = Summe, T8-Differenz in `notes.ts` `updateNote`, `cleanLog`/`cleanTimer`/`cleanCfg`), Aktionen `focusBook`/`focusUnbook`, `components/FocusTimer.tsx` (Kopfleiste, Fenster und Meldung am Ort per Portal, `data-ovf-keep` solange er läuft, Rest abdunkeln über `html.es-focusing`), Knopf „Fokus“ / „Im Fokus · mm:ss“ in `NoteTab.tsx`, Alt/⌥+O in `App.tsx`, eingebaute Regel `pause` (`rules.ts`), Hilfe „Fokus-Timer“, Glossar „Fokus-Phase“ mit Beispiel, Symbol.
5. **Test:** neu `focusTimer.test.ts` (8); `workspace.test.ts` Regelübersicht um `pause`. 910 grün, tsc sauber.
6. **Browser (Testmodus):** Alt/⌥+O öffnet den Timer, Start zeigt 24:59 in der Kopfleiste, Abdunkeln an, Stopp meldet am Ort; keine Seitenfehler.
7. Handbuch 1, 2 („Desk, Slots und Portale“), 6 (Fokus-Timer), 12 (Alt/⌥+O), Änderungsverzeichnis V186; Lastenheft F-90 (◐), F-107 (●), F-154 (✓), „Gebaut V186“; `APP_VERSION = 'V186'`; Live-Projekt V186 (213 F-Punkte, 150 fertig, 27 teilweise, 32 offen).

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-90 Rest (Option C):** mehrere Timer parallel, Stundenzettel je Person/Woche, MSPDI „Aktuelle Arbeit“ aus den Einträgen; Einträge in der Notiz als Liste zeigen (heute nur Summe in „Ist“).
- **F-91 Team-Timer** braucht Konten (F-81).
- **Gantt ohne Kalender** endet am 22.06.2021 (mit Feiertagen HH 30.06.2021 wie im Report) – wie bisher.
- **F-141 nach dem Test:** ggf. anpassen; Option C aus V181 nach der Testphase.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** F-16 Screenshot je Portal, F-19 automatisch neu laden, F-115 Gerätemenü, F-148 Word/Excel im Portal, Zeiteinträge als Liste in der Notiz (F-90 Rest).
- **Löschen:** in `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/`, `v177/` (keine Freigabe erbeten).
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar.

## Prüfliste für Enrico (zusätzlich zu V77–V185, Testphase ab 07.12.)

- **Begriffe:** Begrüßung rechts „Sources“ (leer: „Noch keine Sources in der Library.“); Tooltip „Desk“ ohne „Arbeitsfläche“; schmale Stack-Leiste nennt sich „Stack-Leiste“.
- **Fokus-Timer frei:** Knopf „Fokus“ in der Kopfleiste (bzw. im »), Alt/⌥+O öffnet ihn; „Fokus starten“ → Restzeit läuft in der Kopfleiste, Rest dunkel (Stage, aktives Portal, Pad mit Fokus bleiben hell); Stopp → „Fokus-Timer beendet.“ unter dem Knopf.
- **An einer Karte:** in einer Notiz/To-do/Kanban-Karte „Fokus“ (oder Alt/⌥+O in der Notiz) → Kopfleiste zeigt Kartenname, Knopf in der Notiz „Im Fokus · mm:ss“; nach ein paar Minuten Stopp → „n min auf „…“ gebucht“, „Aufwand – Ist“ der Karte wächst; „Rückgängig“ nimmt es zurück.
- **Projektvorgang:** dasselbe an einem Vorgang – Fortschritt (aufwandsproportional), Ressourcen und Earned Value zeigen die Stunden.
- **Phasenende:** nach 25 min Meldung „Fokus-Phase vorbei – Pause 5 min.“ mit Buchung, nach der Pause „Pause vorbei …“; nach der 4. Phase 15 min.
- **Pause überspringen** mehrfach bis 90 min → Hinweis „Schon 90 Minuten Fokus ohne Pause …“; Cockpit › Regeln „Pause nach 90 Minuten“ aus → kein Hinweis.
- **Neu laden:** der Timer läuft weiter (nicht im Testmodus). Dauer im Timer ändern; „Rest abdunkeln“ aus.
- **Ist von Hand:** ändern nach einer Buchung → Summe stimmt, nichts doppelt.

## Commit-Text V186 (e-sources)

**Summary:** `V186: Fokus-Timer mit Zeit auf Vorgängen (F-90/F-107); Lastenheft-Begriffe fertig (F-154)`

**Description:**
```
- Fokus-Timer in der Kopfleiste (Alt/⌥+O): Fokus-Phase 25 min, Pause 5 min, nach 4 Phasen 15 min; frei oder an jeder Karte, auch ohne Projekt
- Gelaufene Minuten landen als Eintrag in „Aufwand – Ist“ der Karte (Meldung am Ort mit Rückgängig); im Projekt zählen sie für Fortschritt, Ressourcen und Earned Value
- Alte Ist-Werte bleiben als Eintrag „von Hand“, Änderung von Hand wird Differenz-Eintrag
- Rest abdunkeln während der Fokus-Phase, Regel „Pause nach 90 Minuten“, Hilfe und Glossar „Fokus-Phase“
- Lastenheft: Area → Slot, Stapel → Stack, Lesezeichen → Source/Library, Arbeitsfläche → Desk (F-154 fertig); live_project.py mit neuen Abschnittsnamen
- Oberfläche: Begrüßung „Sources“, „Stack-Leiste“, Desk-Erklärung ohne „Arbeitsfläche“
- Neu focusTimer.test.ts; Tests 910
- Entscheidungs-Doc V186, Handbuch 1/2/6/12, Lastenheft F-90/F-107/F-154 und „Gebaut V186“, APP_VERSION V186, Live-Projekt V186, Übergabe V186

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7ximSQJBsLncd64zV
```
