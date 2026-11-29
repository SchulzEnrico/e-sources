# Übergabe V183 → V184 E-Sources

Stand: 29.11.2026 · Chat V183 · Nächster Chat: **V184 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V184 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V183“** und **„Gebaut V182“**, **F-141** (Absätze V181–V183), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, **V183 Personen in der Projekt-Suche https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), **V181: Body-Knoten `083ec2ae-b8d0`** (`under: {object: node, id: "083ec2ae-b8d0"}`, Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`; alle Fäden beantwortet bzw. aufgelöst), **V183: Body-Knoten `96d711ce-3a7a`** (`under: {object: node, id: "96d711ce-3a7a"}`, Doc-Slug `c756d08a-1803-4395-a85f-7c02787c7d59`; Fäden „Anwohner“ und „Es muss C sein“ beantwortet, zweiter aufgelöst). Stand V183: keine offenen Fragen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V184:** **F-244 ColorGentlemen als abgeschlossenes Projekt** (Enrico V183, 07:31: braucht er für die Tests ab 07.12.) – zuerst Entscheidungs-Doc an der Seite mit den Fragen aus F-244, nach seinen Antworten bauen; danach mit Enrico das nächste Paket wählen (Vorschläge unter „Offen“, jedes mit Doc an der Seite; Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V183_…`, kleine Punkte aus `V74_`–`V183_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **46** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V183: **890** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Zeichen (ab V180, NF-09):** hinter jedes emojifähige Zeichen (↕ ↔ ↩ ↗ ▶ ☑ ⚙ ⚠ © …) gehört U+FE0E – im Code als Zeichen oder `\uFE0E`. `textzeichen.test.ts` schlägt sonst fehl und nennt Datei und Zeile.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder) – noch nicht gelöscht (keine Freigabe erbeten).

**Browser (ab V181, zusätzlich):** Projekt-Suche im Testmodus: erst „Beispielprojekt „ColorGentlemen“ anlegen“, dann Suchfeld (`getByRole('combobox', {name: /durchsuchen/})`) füllen; Treffer über `getByRole('option')` und deren `aria-label`. Jede Änderung an `terms.ts` lädt die Seite ganz neu → Testprojekt weg. Alt+Enter im Suchfeld öffnet einen Vorgang als Notiz (Pad bleibt offen).

**Browser (ab V182, zusätzlich):** Projekt-Desk im Testmodus: Kopfleiste „Desk „Main Desk“: Projekt-Desk …“ › „An Projekt binden …“ › ColorGentlemen; ein zweites Projekt gibt „Live-Projekt E-Sources“ (nur Testmodus, verändert nichts). In der Suche steht `role=option` auch in Auswahllisten der Seite (Eigner) – Treffer über `getByRole('listbox').first().getByRole('option')` lesen. Lage einer Zeile messen: `document.activeElement.getBoundingClientRect()` gegen `innerHeight`. Der eingebaute Browser kann `prefers-contrast` und zwei Geräte (F-240) nicht nachstellen.

**Browser (ab V183, zusätzlich):** Projekt-Suchfeld: `getByRole('combobox', {name: /„ColorGentlemen“ suchen|In allen Projekten suchen/}).last()`, Treffer in `getByRole('listbox', {name: 'Treffer im Projekt'})`. Alt/⌥+S springt hinein. Die zentrale Suche heißt `combobox` „Portale, Projekte, Library …“, Liste „Suchtreffer“. Die Slotmaschinen-Einladung („Später“) erscheint gern nach dem ersten Sprung.

**CSS:** Klassen des Projekt-Suchfelds heißen `pjq…` (`pjf…` gehört zu den Formularen).

## Was in V183 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177, V181 ohne neue Kommentare.
2. **Entscheidungs-Doc „V183 – Personen in der Projekt-Suche (S7)“** (https://claude.ai/artifact/RcggYnnzPneM9bpyDfc78L, PDF `docs/Arbeitspakete/V183_Alles_im_Projekt_finden.pdf`): Enrico wählte **C** statt B und erweiterte: alles im Projekt findbar, eigenes Suchfeld im Projekt. S8 zwischen Projektliste und Tour, S10 ohne Projekt global (mit Tour), S13 Last/Abwesenheit anzeigen, sonst Vorschläge. Kommentar „Warum Anwohner?“ → Stakeholder = jede Person oder Gruppe mit berechtigtem Interesse.
3. **Gebaut (F-141 V183):** Personen (eine Zeile je Person, Projekte, offen/abwesend), jede Formularzeile (Rollen, Stakeholder, Ziele, Umfeld-Portfolio …, „auch in …“), „Alles von …“ mit Marke „@Name“ (Rückschritt nimmt sie weg) – in der zentralen Suche und im neuen **Projekt-Suchfeld** (`ProjectSearchField.tsx`, Chips Alle · Vorgänge · Register · Formulare · Personen, Alt/⌥+S, „In allen Projekten suchen“ schaltet im Feld um). Person → Cockpit „Personen“ mit Fokus; Fokus an jeder gefundenen Formularzeile (nicht nur 17.1). Gemeinsame Darstellung `projectHitView.tsx`.
4. **Abweichungen vom Doc:** Alt/⌥+S statt Alt/⌥+K (K ist „Desk wechseln“); S10 schaltet im Feld um statt an die zentrale Suche zu übergeben. Beides im Doc und in F-141 vermerkt.
5. **Im Browser geprüft** (ColorGentlemen): Schornstein → SH-EX 04 → 4 Stakeholderanalyse, Fokus mittig; Meier → Person, Alles von (3), Marke, Rückschritt; zentrale Suche → Cockpit „Personen“.
6. Hilfe „Suchen“ + neuer Eintrag „Suche im Projekt“, Tour „Projekte“ Schritt „Suche im Projekt“, Handbuch 10 + Änderungsverzeichnis V183, Lastenheft F-141 und „Gebaut V183“, `APP_VERSION = 'V183'`, Live-Projekt V183 (212 F-Punkte, 146 fertig, 28 teilweise, 35 offen – mit F-244). Tests 890, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-141 nach dem Test:** ggf. anpassen. Option C aus V181 (Suchwörter „risiko:“, „offen“ usw., Befehle) eigenes Paket nach der Testphase – „@Name“ ist schon da.
- **Projekt-Suchfeld auf dem Telefon:** Projekt-Modus gibt es dort nicht; das Feld bricht unter 640 px in eine eigene Zeile um (nur in schmalen Fenstern sichtbar). Portfolio-Marke direkt ansteuern (S7 „später“).
- **F-244 (festgehalten V183, als Nächstes):** ColorGentlemen muss ein **abgeschlossenes Projekt** sein – Zustand „abgeschlossen“, alle Arbeitspakete erledigt mit Ist-Werten, alle nötigen Formulare ausgefüllt und im Projekt abgelegt (AP-Beschreibungen, AP-Statusberichte, Statusberichte, MTA, Earned Value, Prüfungen, Änderungen, Risiken, Protokolle, Abschluss, Lessons Learned), Inhalte aus dem Report. Heute „geplant“, Termine +6 Jahre verschoben (Zukunft). Vorher Doc: Termine, ersetzen oder zweites Beispiel, Pflichtformulare, Ist-Werte/Abweichungen.
- **Vorschläge für das nächste Paket (je Doc an der Seite):** F-04 Portal-Liste auf dem Smartphone; F-154 Altbegriffe im Lastenheft (ohne Doc möglich). Weitere große Pakete: F-16, F-19, F-115, F-148, F-90/F-107.
- `prefers-contrast: more` und F-240 „Abgleich geholt“ nur auf Geräten prüfbar (Prüfliste).

## Prüfliste für Enrico (zusätzlich zu V77–V182, Testphase ab 07.12.)

- **Projekt-Suchfeld:** Projekt-Modus, ColorGentlemen wählen, Alt/⌥+S → Feld „In „ColorGentlemen“ suchen …“; „Schornstein“ → Stakeholder SH-EX 04 „auch in Umfeld-Portfolio …“; Enter → 4 Stakeholderanalyse, Zeile mittig mit Fokus.
- **Personen:** „Meier“ → Person mit „0 offen“; „Alles von …“ → Marke „@Hr. Meier …“, nur seine Elemente; Rückschritt → Marke weg. Lackiermeister/in zeigt „abwesend ab/bis …“.
- **Alle Projekte:** am Ende der Liste „In allen Projekten suchen“ → Feld sagt „In allen Projekten suchen …“; zweiter Eintrag schaltet zurück.
- **Zentrale Suche:** „Meier“ → Enter → Cockpit „Personen“, Hr. Meier gewählt mit Fokus; „Projektleitung“ → Rolle → 6.2 an der Zeile.
- **Tour „Projekte“:** Schritt „Suche im Projekt“ zeigt auf das Feld.

## Commit-Text V183 (e-sources)

**Summary:** `V183: Alles im Projekt finden – Personen, jede Formularzeile, „Alles von …“, eigenes Projekt-Suchfeld`

**Description:**
```
- Suche findet Personen (Cockpit „Personen“, mit offen/abwesend), jede Zeile jedes Projektformulars (Rollen, Stakeholder, Ziele, Umfeld-Portfolio …) und „Alles von …“ mit Marke „@Name“ (Rückschritt nimmt sie weg)
- Neues Projekt-Suchfeld im Projekt-Modus zwischen Projektliste und Tour (Alt/⌥+S): nur im gewählten Projekt, „In allen Projekten suchen“ schaltet um; Chips Alle · Vorgänge · Register · Formulare · Personen
- Person aus der Suche öffnet das Cockpit „Personen“ mit Fokus; gefundene Formularzeilen bekommen in allen Formularen den Fokus, mittig
- Gemeinsame Trefferdarstellung projectHitView.tsx; lange Titel brechen um
- Entscheidungs-Doc V183 (Option C), Hilfe, Tour „Projekte“, Handbuch 10, Lastenheft F-141 und „Gebaut V183“, APP_VERSION V183, Live-Projekt V183, Übergabe V183; Tests 890
- Lastenheft F-244 festgehalten: ColorGentlemen muss ein abgeschlossenes Projekt mit allen ausgefüllten Formularen sein (nächstes Paket, vorher Doc)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3qb3aZXAkbRfqs2ES
```
