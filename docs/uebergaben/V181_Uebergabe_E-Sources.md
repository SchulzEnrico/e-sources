# Übergabe V181 → V182 E-Sources

Stand: 29.11.2026 · Chat V181 · Nächster Chat: **V182 E-Sources**

## Startanweisung für den neuen Chat




> Das ist Chat **V182 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V181“** (vor „Gebaut V180“), **F-141** (Absatz V181), **NF-09**, **F-243**, **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB, **V181 Projekte in der Suche https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), V177: Tab `33932f3c-6126` (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`), **V181: Body-Knoten `083ec2ae-b8d0`** (`under: {object: node, id: "083ec2ae-b8d0"}`, Doc-Slug `a4089131-5d41-41e5-986d-58a5eb23f510`; zwei Fäden von Enrico 00:41 beantwortet, nicht aufgelöst – seine Sache). Stand V181: keine offenen Fragen. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V182:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V181_…`, kleine Punkte aus `V74_`–`V181_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **46** `*.test.ts`, neu `ebenen.test.ts`, `projectSearch.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V181: **884** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Zeichen (ab V180, NF-09):** hinter jedes emojifähige Zeichen (↕ ↔ ↩ ↗ ▶ ☑ ⚙ ⚠ © …) gehört U+FE0E – im Code als Zeichen oder `\uFE0E`. `textzeichen.test.ts` schlägt sonst fehl und nennt Datei und Zeile.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder) – noch nicht gelöscht (keine Freigabe erbeten).

**Browser (ab V181, zusätzlich):** Projekt-Suche im Testmodus: erst „Beispielprojekt „ColorGentlemen“ anlegen“, dann Suchfeld (`getByRole('combobox', {name: /durchsuchen/})`) füllen; Treffer über `getByRole('option')` und deren `aria-label`. Jede Änderung an `terms.ts` lädt die Seite ganz neu → Testprojekt weg. Alt+Enter im Suchfeld öffnet einen Vorgang als Notiz (Pad bleibt offen).

## Was in V181 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177 ohne neue Kommentare.
2. **Entscheidungs-Doc „V181 – Projekte in der Suche“** (https://claude.ai/artifact/MFpgBydpn5ULEiiJfYR5nX, PDF `docs/Arbeitspakete/V181_Projekte_in_der_Suche.pdf`): Optionen A/B/C, S1–S10. Enrico 00:41: „Wir nutzen hier deinen Vorschlag und passen zur Not nach dem Test ab 07.12 an“ → alle Vorschläge eingetragen. Frage „Was sind Chips?“ beantwortet und im Doc erklärt (Filterknöpfe über der Trefferliste).
3. **F-141 gebaut (Option B):** Chip „Projekte“ (Alle · Portale · Projekte · Library · Notizen · Funktionen); Treffer Projekt, Vorgang mit PSP-Code (auch Suche nach Code), Register-Eintrag (Risiko/Chance, Änderung, Anforderung, Stakeholder, Beschaffung, Protokoll), Dokument aus dem Inhalt („17.1“, „Netzplan“), Abkürzung (genaue Eingabe, je Bedeutung ein Treffer). Projekt-Notizen nicht mehr doppelt als „Notiz“. Enter: Projekt → offener Portal-Tab bzw. Projekt-Modus (letzte Ansicht); Vorgang → PSP-Zeile mit Fokus; Risiko/Änderung → Register mit Fokus; andere Einträge/Dokumente → Formular an der Zeile; Kürzel → 17.1. Alt/⌥+Enter → Vorgang als Notiz. Projekt-Desk: nur gezeigtes Projekt, „In allen Projekten suchen“ am Ende. Späte Treffer (abgeschlossen, archiviert) hinten. Im Browser geprüft (ColorGentlemen, Testmodus).
4. **Tour mit Bild im Browser** (offener Punkt V180): hell und dunkel lesbar. Dabei behoben: Tour-Karte lag beim Schritt „Adresse“ unter der schwebenden Portal-Kopfleiste (Ebene 90 < 1190) → `.tour` 1300, Wächter `ebenen.test.ts`; Starttour im Projekt-Modus zeigte Schritte zu unsichtbaren Portalen → `shown()` in `Tour.tsx` (13 statt 16 Schritte).
5. Hilfe „Suchen“, Handbuch 10 + Änderungsverzeichnis V181, Lastenheft F-141 und „Gebaut V181“, `APP_VERSION = 'V181'`, Live-Projekt V181 (211 F-Punkte, 3 ersetzt, 146 fertig, 28 teilweise, 34 offen). Tests 884, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-141 nach dem Test:** ggf. anpassen (Enrico). Option C (Suchwörter „projekt:…“, Befehle) als eigenes Paket nach der Testphase. Personen/Rollen in der Projekt-Suche (S7) später.
- „In allen Projekten suchen“ (S6) nur per Code/Test geprüft – im Browser braucht es einen gebundenen Projekt-Desk.
- Wird derselbe Risiko-Treffer zweimal hintereinander geöffnet, setzt das Register den Fokus beim zweiten Mal nicht neu (gleicher Wert) – klein, bei Bedarf.
- `prefers-contrast: more` nur per Code geprüft; F-240 „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V180, Testphase ab 07.12.)

- **Suche › Projekte:** Beispiel ColorGentlemen anlegen, oben „Lackieranlagen“ suchen → Chip „Projekte“ mit Zahl; Risiko, Änderung und Vorgänge stehen dort, je mit „in „ColorGentlemen““.
- **Vorgang:** „CG-1.1.4“ suchen, Enter → Projekt-Modus, Ansicht PSP, Zeile „Risikomanagement“ gewählt; Meldung „PSP in „ColorGentlemen“ geöffnet“ am Projekt. **Alt/⌥+Enter** auf einem Vorgang → Notiz im Pad.
- **Risiko:** „versteckte Mängel“ → Enter → Ansicht Risiken, Eintrag gewählt mit Fokus.
- **Abkürzung:** „AG“ → zwei Treffer (Auftraggeber, Arbeitgeber-Anteil), Enter → 17.1 an der Zeile.
- **Dokument:** „17.1“ bzw. „Netzplan“ → Formular bzw. Ansicht.
- **Projekt-Desk:** Desk an ein Projekt binden, etwas suchen → nur dieses Projekt; letzter Eintrag „In allen Projekten suchen“ zeigt alle.
- **Tour (Projekt-Modus):** Tour starten → 13 Schritte, kein Rahmen um unsichtbare Teile; im Desk-Modus beim Schritt „Adresse“ ist die Tour-Karte sichtbar und „Weiter“ geht.
- **iPhone:** Suche zeigt Vorgänge weiter als Notizen (kein Projekt-Modus auf dem Telefon).

## Commit-Text V181 (e-sources)

**Summary:** `V181: Projekte in der Suche (Chip „Projekte“, Sprung ins PSP/Register/Formular), Tour über schwebenden Leisten`

**Description:**
```
- Entscheidungs-Doc „V181 – Projekte in der Suche“ (Option B, S1–S10 wie Vorschlag, Enrico 00:41)
- F-141: projectSearch.ts findet Projekt, Vorgang (PSP-Code), Register-Eintrag, Dokument und Abkürzung; Chip „Projekte“
- Enter öffnet an der Stelle: Vorgang im PSP (Fokus), Risiko/Änderung im Register (Fokus), Formular an der Zeile, Kürzel in 17.1; Alt/⌥+Enter Vorgang als Notiz
- Projekt-Desk sucht nur im gezeigten Projekt, „In allen Projekten suchen“; abgeschlossene/archivierte Treffer hinten
- Tour: Karte über schwebenden Leisten (z-index 1300, ebenen.test.ts); Ziele in unsichtbaren Portalen zählen nicht (13 Schritte im Projekt-Modus)
- Hilfe „Suchen“, Handbuch 10, Lastenheft F-141 und „Gebaut V181“, APP_VERSION V181, Live-Projekt V181, Übergabe V181; Tests 884

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7DGMRCSvpcbdNRQ5F
```
