# Übergabe V167 → V168 E-Sources

Stand: 28.11.2026 · Chat V167 · Nächster Chat: **V168 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V168 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V167“** (vor „Gebaut V166“), **F-214**, **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V167: keine Kommentare. **Stehen in Enricos Startnachricht Platzhalter (`[ja/nein]`, `[Ergebnis]`), gleich mit `AskUserQuestion` abfragen** (hat in V167 sofort funktioniert). **Erstes Paket V168:** Enricos Rückmeldungen zur Prüfliste (unten), Frage „Teilen“ (P6), Mängel beheben (Funktion vor Design); danach offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V167_…`, kleine Punkte aus `V74_`–`V167_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V167: **832** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V167 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V167 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159-Portale ohne neue Kommentare. Startnachricht mit Platzhaltern – per `AskUserQuestion` beantwortet: **Eingabefelder im Portal grau: ja · Rad „Sheet“ nach Pad gruppieren: ja · „+ Neue Notiz“ im Portal behalten: ja**; `npm audit`/iPad/Prüfliste: „Funktioniert. Tests folgen später.“
2. **Grau im Portal:** offene Notiz im Portal ohne Akzent-Ton (im Pad bleibt V131) – Notizkarte, Schreibfeld (`.nedit`/textarea), Speicher-Leiste, „Wann?/Wo?“ neutral; Auswahl/Datum/Text im Portal mit `rgba(var(--tint), 0.04)`. Regeln in `App.css` nach dem V162-Block (`.pad.pad--portal .nblock__main`, `.pnote__body`). Im Browser geprüft (Farben gemessen, Bild).
3. **Rad „Sheet“ nach Pad:** `pads.sheetsByPad` (Pads in Reihenfolge, je Pad Reiter-Reihenfolge, Sheets ohne Pad zuletzt; Test). Tooltip je Raste „liegt im Pad „…““ bzw. „liegt in keinem Pad“ (Texte gab es schon: `T.inPad`/`T.noPad`).
4. **Fehler: Enter direkt nach dem Drehen** zeigte die alte Wahl und drehte eine Raste weiter (Rad meldet `onChange` erst nach `COMMIT_MS`). `ModeWheel` setzt `data-at` (Render + sofort in `roll`), `PortalPick` fängt Enter in der Capture-Phase ab, liest je Rad (`Wheel data-w="kind|sheet|project|view"`) die sichtbare Raste und ruft `go(over)`; wurde das Rad „Zeigen“ gedreht, stellt Enter erst die Art um. Im Browser geprüft (Home, ↓, ↓, sofort Enter → „Eingang“).
5. **Fehler (Datenverlust): „Andere Auswahl“** löschte ein leeres Sheet ohne Pad (gesehen: Eisenhower-Matrix ColorGentlemen). `notes.leaveTab` löscht kein Sheet mehr (nur der alte Einzel-Notiz-Tab verwirft eine leere Notiz wie bisher). Test „F-206: Zurück zur Auswahl“ angepasst, neuer Test in `portalShow.test.ts`.
6. Handbuch V167 (Kap. 2, Änderungsverzeichnis), Hilfe „Leerer Tab“, Lastenheft „Gebaut V167“, `APP_VERSION = 'V167'`, Live-Projekt V167 (207 F-Punkte, 3 ersetzt, **137 fertig, 27 teilweise, 40 offen**).

## Offen

- **„Teilen“ (P6):** Soll der leere Tab bei „Seite“ mehr bieten als Adresse · Library · Stapeln · Portal schließen? (Frage an Enrico seit V160 – in V168 per `AskUserQuestion`.)
- **`npm audit`** (nur am Mac) und **iPad-Test** – laut Enrico „funktioniert“, Einzelergebnisse folgen mit den Tests.
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft (im Test kein Gist eingerichtet).
- Buchstabenreste rechts neben dem Dock (V162) – im Test nicht nachvollziehbar.
- Status-Vermerke: Inhalte älterer „Offen“-Sätze in Detailzeilen bei Gelegenheit gegen den Code prüfen.
- Kleinigkeit: Kanban-/To-do-Sheets im Portal mit Datumsfeldern nicht einzeln angesehen (allgemeine Regel greift).

## Prüfliste für Enrico (zusätzlich zu V77–V166)

- **Portal › Notizen › Notizblock zeigen › Notiz öffnen:** Karte, Schreibfeld, Zustand, Datumsfelder und „Wann?/Wo?“ sind grau statt im Akzent-Ton; im Pad bleibt die Notiz wie gewohnt.
- **Rad „Sheet“** im leeren Tab: erst die Sheets deiner Pads (nach Pad), zuletzt Eingang und Eisenhower-Matrizen; Tooltip nennt das Pad.
- **Schnell drehen und sofort Enter:** es erscheint genau das Sheet, das im Rad steht.
- **„Andere Auswahl“** bei einer leeren Eisenhower-Matrix eines Projekts: sie bleibt im Rad „Sheet“ erhalten.
- Weiter offen aus V166 (Begrüßung + Neue Version) und V165–V149.

## Browser-Hinweise (V167)

- Test-Aufbau in einem Skript: `?test=voll` → Rad „Arbeitsweise“ ↑ (Projekte) → „Beispielprojekt ‚ColorGentlemen‘ anlegen“ → „+ NewDesk“ (Notizen-Modus mit Pads) → Notiz anlegen → Kopfleiste „weitere“ öffnen → Rad „Arbeitsweise“ Ende (Desk) → leere Portale stehen auf „Notizen“.
- Portale sind bei 1400 × 900 mit 10 Slots schmal (≈ 270 px); zum Ansehen `tab.zoom` auf das erste Portal. „Portal schließen“ auf dem neuen Desk klappt per Klick nicht (Kopfleiste liegt darüber).
- Der eingebaute Browser wurde einmal mitten im Test geschlossen – dann `browser.tabs.create` neu, `const`-Namen nicht wiederverwenden (`p` war schon belegt).
- Weiter gilt V166 (Begrüßung, `setViewportSize` vor `goto`, am Ende `null`).

## Commit-Text V167 (e-sources)

**Summary:** `V167: Portal – Felder grau, Rad „Sheet“ nach Pad, Enter-Fehler und Löschfehler behoben`

**Description:**
```
- Portal: offene Notiz und Eingabefelder im neutralen Grau (Antwort Enrico „ja“), im Pad bleibt der Akzent-Ton
- Rad „Sheet“ im leeren Tab nach Pad geordnet, Sheets ohne Pad zuletzt, Tooltip nennt das Pad (sheetsByPad, Test)
- Fehler: Enter direkt nach dem Drehen zeigte die alte Wahl – Rad meldet sichtbare Raste (data-at), Enter nimmt sie
- Fehler: „Andere Auswahl“ löschte ein leeres Sheet ohne Pad (z. B. Eisenhower-Matrix eines Projekts) – leaveTab löscht nie
- Handbuch und Hilfe V167, Lastenheft „Gebaut V167“, APP_VERSION V167, Live-Projekt V167, Übergabe V167; Tests 832

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4zrgE2tbp4LZh9skA
```
