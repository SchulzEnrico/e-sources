# Übergabe V170 → V171 E-Sources

Stand: 28.11.2026 · Chat V170 · Nächster Chat: **V171 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V171 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V170“** (vor „Gebaut V169“), **F-240**, **F-214**, **F-239**, **F-169** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, **V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, **V169 `5cc218f2-9ce7`** (für V169 geht auch die Slug-Id `7975cdbd-29c0-4f4b-bc9f-3a786d6e1436`). Stand V170: keine Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst in der Testphase ab 07.12. (nicht jedes Mal neu fragen, nur wenn er Ergebnisse einträgt). **Erstes Paket V171:** Kanban-/To-do-Sheets im Portal mit Datumsfeldern einzeln ansehen (siehe „Offen“), dann übrige offene Punkte (Funktion vor Design). Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (Grundregel in `notify`, ganz im Fenster), **ES-Zeichen nie hinter Inhalt** (`FreeMark`, im leeren Tab `FlowMark`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V170_…`, kleine Punkte aus `V74_`–`V170_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen (Kap. 11 wächst). **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen (`innerText`, kleine Screenshots mit `scale`).

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **38** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V170: **841** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V170 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V170 passiert ist

1. **Docs** (K14, F-236, F-232, V156, V159 Portale, V169) ohne neue Kommentare. Platzhalter per `AskUserQuestion`: Prüfliste V169 **„Alles ok“** → F-240 geprüft.
2. **ES-Zeichen im leeren Tab fehlte trotz Platz** – nachgestellt (neuer Desk im Desk-Modus: 10 leere Portale 20 % × 50 %, 352 px hoch, kein Zeichen). Ursache: `@container (max-height: 300px)` blendete `.esmark--flow` aus; gemessen wird die Innenhöhe, und der untere Abstand `clamp(18px, 7cqh, 72px)` bezog `cqh` auf den ganzen Desk (≈ 60 px) → 279 px. Mit mehr Rädern schrumpfte das Zeichen außerdem auf 28 px.
   - Neu `FlowMark` in `components/FreeMark.tsx` (`FLOW_MIN = 48`, `flowShows`): Zeichen füllt die freie Höhe (`flex: 1 1 0`, max. 292 px, `contain`), darunter `is-off` = `visibility: hidden` (nichts springt). Container-Abfrage blendet nicht mehr aus; `.ppick` unten fest 16 px.
   - Geprüft 1400 × 900: 20 % × 50 % → 61 px Zeichen; 100 % × 100 % → 292 px, Leiste unten.
3. **Rad „Variante“:** zwei schnelle ↓ → „Projekte“ (richtig), nicht nachstellbar → erledigt. **„Einzelne Projekte wählen“** mit ColorGentlemen + Live-Projekt geprüft.
4. **Mangel behoben:** „Projekte“ ohne Projekt: „Nimmt nichts mit.“, aber „Weitergeben“ an → jetzt `bare` in `TransferPick.tsx`: Satz `TRANSFER_PICK_TEXT.bare` „Davon gibt es hier noch nichts – nichts zum Mitnehmen.“, Knopf aus; `takes(counts, settings)` nennt „Einstellungen“.
5. Test `gpm.test.ts` Live-Projekt auf **205** F-Punkte (V169 hatte das Live-Projekt erneuert, der Test stand noch auf 204). Handbuch Kap. 2 und 11 + Verzeichnis V170, `APP_VERSION = 'V170'`, Live-Projekt V170 (208 F-Punkte, 3 ersetzt, 138 fertig, 27 teilweise, 40 offen), Lastenheft „Gebaut V170“, F-239/F-240-Vermerke.

## Offen

- **Kanban-/To-do-Sheets im Portal mit Datumsfeldern** einzeln ansehen (Lesbarkeit, Grau, Meldungen am Ort).
- **F-240 Laden einer Teil-Datei mit „Rückgängig“** im Browser nicht auslösbar (Datei-Wahl) – Enrico hat V169 „Alles ok“ gemeldet; Option C (Auswahl auch beim Laden) nur, wenn er sie vermisst.
- `npm audit` (nur am Mac) und **iPad-Test** – Enrico ab 07.12.
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft; Buchstabenreste rechts neben dem Dock (V162) nicht nachvollziehbar; Status-Vermerke älterer „Offen“-Sätze gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V169)

- **Leerer Tab:** neuen Desk anlegen (viele kleine leere Portale) bzw. ein großes leeres Portal – das **ES-Zeichen** steht über „Portal“ und der Leiste, wächst mit dem Portal (bis etwa 290 px) und fehlt nur, wenn wirklich kein Platz ist. Rad „Zeigen“ auf **Projekt** bzw. **Seite** drehen: Zeichen bleibt, sofern Platz ist.
- **„Auf anderes Gerät …“ › Variante „Projekte“ ohne Projekt:** Satz „Davon gibt es hier noch nichts – nichts zum Mitnehmen.“, „Weitergeben“ aus. Mit Häkchen „Einstellungen“ steht im grauen Satz auch „Einstellungen“.
- Weiter offen aus V168–V149.

## Browser-Hinweise (V170)

- Dev-Server: `http://localhost:2910/?test=voll`. Leere Portale am schnellsten: **NewDesk** → Rad „Arbeitsweise dieses Desks“ auf **Desk** (Reihenfolge Notizen · Projekte · Desk) → 10 leere Portale. Variablen V170: `t170`, `pg`, `dlg`, `wh`, `sl`, `sl2`, `meas`, `info` – im neuen Chat neue Namen.
- `tabs.create(url)` druckt den riesigen Snapshot – trotzdem einmal nötig (ohne URL wirft es, solange der Browser zu ist). Änderungen an `terms.ts` laden die Seite neu (Test-Stand weg); Browser ggf. mit `browser.show()` sichtbar machen.
- Weiter gilt V169/V168 (`setViewportSize` vor dem Ansehen, am Ende `null`).

## Commit-Text V170 (e-sources)

**Summary:** `V170: ES-Zeichen im leeren Tab nach freier Höhe, „Auf anderes Gerät“ ohne leere Weitergabe`

**Description:**
```
- Leerer Tab: ES-Zeichen füllt die freie Höhe (FlowMark, bis 292 px) und fehlt nur unter 48 px – vorher blendete eine Container-Abfrage es auch in Portalen mit genug Platz aus
- „Auf anderes Gerät …“: „Weitergeben“ aus, wenn es vom Gewählten noch nichts gibt (Satz „Davon gibt es hier noch nichts …“), „Nimmt mit“ nennt Einstellungen
- Test Live-Projekt auf 205 F-Punkte, Handbuch Kap. 2 und 11, Lastenheft „Gebaut V170“, APP_VERSION V170, Live-Projekt V170, Übergabe V170; Tests 841

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q59916i9ZCFg5bg9HS
```
