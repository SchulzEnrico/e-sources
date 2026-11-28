# Übergabe V179 → V180 E-Sources

Stand: 29.11.2026 · Chat V179 · Nächster Chat: **V180 E-Sources**

## Startanweisung für den neuen Chat



> Das ist Chat **V180 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V179“** (vor „Gebaut V178“), **F-243**, **F-157**, **F-141**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, **V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), **V177: Tab `33932f3c-6126`** (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`). Stand V179: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V180:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V179_…`, kleine Punkte aus `V74_`–`V179_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **43** `*.test.ts`, neu `abbrevs.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V179: **874** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (ab V179):** Der eingebaute Browser läuft auf Enricos Mac – **http://localhost:2910/?test=voll** nehmen (keine Freigabe nötig). 192.168.178.126 geht nur, wenn Enrico mit `npm run dev -- --host` startet (`vite.config.ts` hat kein `host`). `browser.tabs.create(url)` nur einmal (großer Snapshot), danach `tab.page` weiterverwenden. Ist der Browser-Bereich klein, zeichnet er die eingestellte Größe verkleinert: Klick-/Hover-Koordinaten = CSS-Pixel × (Breite von `tab.screenshot()` / Viewport-Breite). `tab.click` sendet Maus-Ereignisse – Touch über `page.evaluate` mit `PointerEvent(…, {pointerType: 'touch'})`. Hover auf ein Kürzel: Bereich aus `CSS.highlights.get('es-abk')` messen; vorher Maus einmal wegbewegen. Nach Seiten-Neuladen ist das Testprojekt weg (ColorGentlemen neu anlegen); die Slotmaschinen-Einladung („Später“) kann Klicks verdecken.

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder).

## Was in V179 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177 ohne neue Kommentare (V171 nur alte, aufgelöste Fäden).
2. **Dev-Server geklärt:** `vite.config.ts` setzt kein `host` → `npm run dev` lauscht nur auf `localhost`; daher war 192.168.178.126:2910 seit V175 „nicht erreichbar“. Der eingebaute Browser erreicht `http://localhost:2910/`. Für iPhone/iPad (ab 07.12.) `npm run dev -- --host`.
3. **F-243 im Browser geprüft** (Maus 1400 × 900, Touch 740 × 1000): Unterlinie, Tooltip, „?“ → 17.1, „↩ Zurück“, Touch-Dialog mit 44-px-Knopf und Sprung. **Mangel behoben:** „?“ an Grundlisten-Kürzeln (ICB4, GPM …) führte nach 17.1, wo das Kürzel nicht stand → `AbbrevDerived` (ProjectForms) „Im Bericht kommen von selbst dazu“ unter der Tabelle, Zeilen über `Rp.reportGlossRows` (vor dem Verlinken; `reportHtml` Option `noGloss`, `A.glossaryRowsOf`), angesprungene Zeile gelb + Fokus, „kommt im Bericht noch nicht vor“, Knopf „Anpassen“ (eigene Zeile mit Bedeutung, `RowInit.meaning`; Fokus in die Bedeutung; Meldung `abkMsg` direkt unter der neuen Zeile, Rückgängig → Fokus zurück auf die Listenzeile).
4. **F-214:** Folgemeldung eines Knopfs in einer Meldung (z. B. „Später“ der Slotmaschinen-Einladung) blieb nicht am Ort → `lastFlashAt` in `App.tsx` (`notify`).
5. **Unterlinie** nicht mehr in Umschalt-Rädern (`[role="slider"]` in `SKIP` von `AbbrevTips`).
6. **F-157** auf 390 px (dunkel) im Browser angesehen: Bild 310 px breit, Legende, Abb.-Nummer, Alternativtext – in Ordnung.
7. Hilfe „Abkürzungsverzeichnis/Glossar (Projekt)“, Handbuch 7.1 und Änderungsverzeichnis V179, Lastenheft F-243 und „Gebaut V179“, `APP_VERSION = 'V179'`, Test `abbrevs.test.ts` +1, Live-Projekt V179 (211 F-Punkte, 3 ersetzt, 145 fertig, 29 teilweise, 34 offen). Tests 874, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad – Server mit `npm run dev -- --host`), `npm audit`, Prüfdateien (F9).
- **F-157 hell/Kontrast** und „Zeig es mir“/Tour-Schritte im Browser noch nicht angesehen (Design umstellen nur im Testmodus).
- **Hilfe auf 390 px:** Kopf (Titel, Text, Rad, Suchfeld, Buchstabenleiste) nimmt fast die halbe Höhe – Vorschlag: Einleitungstext auf dem Telefon einklappen bzw. Kopf beim Rollen verkleinern (Design, nach Funktion).
- **Vorschlag (noch nicht entschieden):** Projekte in der Suche finden und öffnen (F-141 „Vorgänge“, F-25) – vorher kurz fragen bzw. Doc an der Seite.
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V178, Testphase ab 07.12.)

- **17.1 „Im Bericht kommen von selbst dazu“** (`?test=voll`, ColorGentlemen, Formular 17.1): unter der Tabelle stehen AP, PSP, GPM, ICB4 … blass. Maus über eine Zeile → „Anpassen“ → neue eigene Zeile mit Bedeutung, Cursor in der Bedeutung, Meldung mit „Rückgängig“ direkt darunter; Rückgängig → Zeile wieder unten in der Liste.
- **Sprung aus dem Tooltip:** Maus über „GPM“ (z. B. im Text unter der Formular-Überschrift) → **?** → 17.1, Zeile GPM gelb hervorgehoben. Auf dem iPad: auf „GPM“ tippen → „Im Abkürzungsverzeichnis zeigen“.
- **Slotmaschinen-Einladung:** „Später“ → die Bestätigung „Gut – die Einladung kommt …“ steht an derselben Stelle wie die Einladung.
- **Umschalt-Räder** (z. B. Ansicht „PSP“): keine gepunktete Unterlinie.

## Commit-Text V179 (e-sources)

**Summary:** `V179: 17.1 zeigt Kürzel aus dem Bericht mit Anpassen, Sprung auf die Zeile (F-243), Folgemeldung am Ort (F-214)`

**Description:**
```
- Dev-Server geklärt: ohne --host nur localhost; Browser-Prüfung über http://localhost:2910/
- F-243 im Browser geprüft (Maus, Touch-Emulation); Fix: „?“ an Kürzeln der Grundliste springt auf ihre Zeile
- Formular 17.1: „Im Bericht kommen von selbst dazu“ (Zeilen wie im Bericht, vor dem Verlinken gezählt), „Anpassen“ übernimmt als eigene Zeile mit Bedeutung, Meldung direkt unter der neuen Zeile, Rückgängig mit Fokus
- F-214: Folgemeldung eines Knopfs in einer Meldung bleibt am Ort (z. B. „Später“ an der Einladung)
- Keine Abkürzungs-Unterlinie in Umschalt-Rädern
- Hilfe, Handbuch 7.1, Lastenheft „Gebaut V179“, APP_VERSION V179, Live-Projekt V179, Übergabe V179; Tests 874

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5dJQw3eWsJZSvrZAQ
```
