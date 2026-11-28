# Übergabe V169 → V170 E-Sources

Stand: 28.11.2026 · Chat V169 · Nächster Chat: **V170 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V170 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V169“** (vor „Gebaut V168“), **F-240**, **F-214**, **F-239**, **F-169** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, **V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, **V169 `5cc218f2-9ce7`** (für V169 geht auch die Slug-Id `7975cdbd-29c0-4f4b-bc9f-3a786d6e1436`). Stand V169: keine Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst in der Testphase ab 07.12. (nicht jedes Mal neu fragen, nur wenn er Ergebnisse einträgt). **Erstes Paket V170:** ES-Zeichen im leeren Tab fehlte trotz Platz (siehe „Offen“), dann übrige offene Punkte (Funktion vor Design). Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (Grundregel in `notify`, ganz im Fenster), **ES-Zeichen nie hinter Inhalt** (`FreeMark`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V169_…`, kleine Punkte aus `V74_`–`V169_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen (Kap. 11 wächst). **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen (`innerText`, kleine Screenshots mit `scale`).

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; jetzt **38** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V169: **841** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V169 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V169 passiert ist

1. **Docs** ohne neue Kommentare. Platzhalter per `AskUserQuestion`: npm audit/iPad „mache ich alles in der Testphase ab 07.12.“, Prüfliste V168–V162 **„Alles ok“**.
2. **Entscheidungs-Doc „Auf anderes Gerät – Auswahl, was mitgeht (V169)“** (Claude Doc, PDF `docs/Arbeitspakete/V169_Auf-anderes-Geraet_Auswahl.pdf`). Enrico: „Erdenke dir sinnvolle Varianten. Sie sollen intuitiv und verständlich sein. Dann folgen wir deinen Vorschlägen.“ → Abschnitt „Varianten“ ergänzt, alle Antworten = Vorschlag. Lastenheft **F-240**.
3. **Gebaut F-240:**
   - `workspace/transferParts.ts`: `PART_OF` (jedes Workspace-Feld → `desks`/`library`/`notes`/`projects`/`settings`/`device`; **neue Felder im Workspace hier eintragen**, sonst meldet tsc einen Fehler), `VARIANTS` (all · workspace · projects · library · custom), `variantOf`, `pickParts` (Projekt ⇒ Teilprojekte, Vorgänge = Notizen mit `project`, Entscheidungen, genannte Personen + Mitglieder genannter Teams; Teil „Notizen“ allein = nur freie Notizen), `selectionCounts`, `partialWorkspace`, `mergeParts` (Listen nach Id, Datei gewinnt; Tabellen je Schlüssel; Zähler Maximum; Einzelwerte `WHOLE` übernommen; geräteeigen bleibt).
   - `transfer.ts`: **Dateiformat 14** mit `parts` (fehlt = ganzer Stand), `toTransferFile(ws, device, now, sel)`, `transferFileName(parts)`, Prüfung von `parts` beim Lesen.
   - `components/TransferPick.tsx`: Auswahlfenster (native dialog) unter dem Zeichen `.tb-todevice` bzw. am Zahnrad, ganz im Fenster; Rad „Variante“, 5 Häkchen, „Einzelne Projekte wählen“ (ab 2 Hauptprojekten), grauer Satz „Nimmt mit: …“, Wirkung als role=status, „Weitergeben“/„Speichern“. CSS `.todevice*` am Ende von App.css. Texte `TRANSFER_PICK_TEXT` (terms.ts).
   - App: `sendWorkspace`/`exportWorkspace` öffnen die Auswahl (`transferPick`), `sendWithSel`/`saveWithSel` erledigen den Rest; Laden einer Teil-Datei → `mergeParts`, Meldung am Zahnrad mit „Rückgängig“; nur der ganze Stand setzt `syncedAt`.
   - Zahnrad und Texte: **„Als Datei speichern …“**, **„Aus Datei laden …“** (vorher „Desks …“), Hilfe `exportDesks`/`loadDesks`, Handbuch Kap. 11 (Tabelle der Varianten), `APP_VERSION = 'V169'`, Live-Projekt V169 (208 F-Punkte, 3 ersetzt, 138 fertig, 27 teilweise, 40 offen).
   - Im Browser geprüft (1400 × 900): Fenster unter dem Zeichen, Fokus aufs Rad, Rad setzt Häkchen, Häkchen ändern → „Eigene Auswahl“, Esc schließt, Knöpfe einzeilig.

## Offen

- **ES-Zeichen im leeren Tab fehlte bei Enrico trotz Platz** (aus V168, Bilder 18:01/18:02, Rad „Projekt“ bzw. „Seite“, Portal 51 % × 100 %). Verdacht: `@container (max-height: 300px)` blendet `.esmark--flow` aus bzw. Schrumpfen auf `min-height`. Prüfen, ggf. wie `FreeMark` nach freier Fläche entscheiden.
- **F-240 noch nicht im Browser geprüft:** Teilen/Download einer Teil-Datei und Laden mit „Rückgängig“ (Datei-Wahl im Testbrowser nicht auslösbar; Tests decken den Kern ab). „Einzelne Projekte wählen“ mit Beispielprojekt ColorGentlemen + zweitem Projekt ansehen. Option C (Auswahl auch beim Laden) nur, wenn Enrico sie vermisst.
- Das Rad „Variante“ sprang bei zwei schnellen ↓ nur eine Raste (ausrollen) – bei Gelegenheit mit `data-at` wie V167 prüfen.
- `npm audit` (nur am Mac) und **iPad-Test** – Enrico ab 07.12.
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft; Buchstabenreste rechts neben dem Dock (V162) nicht nachvollziehbar; Status-Vermerke älterer „Offen“-Sätze gegen den Code prüfen; Kanban-/To-do-Sheets im Portal mit Datumsfeldern einzeln ansehen.

## Prüfliste für Enrico (zusätzlich zu V77–V168)

- **Zeichen „Auf anderes Gerät …“ (oben rechts):** öffnet direkt darunter das Fenster „Auf anderes Gerät …“; Rad „Variante“ steht auf **Alles**; Satz „Ersetzt auf dem anderen Gerät den ganzen Stand …“.
- **Rad drehen:** Arbeitsfläche / Projekte / Library setzen die Häkchen passend; ein Häkchen ändern → „Eigene Auswahl“; ohne Häkchen ist „Weitergeben“ aus.
- **Projekte:** bei mehreren Projekten „Einzelne Projekte wählen“ aufklappen, eins abwählen; grauer Satz „Nimmt mit: …“ ändert sich.
- **Weitergeben** (Safari: Teilen-Menü, Chrome: Download) – Dateiname bei Auswahl z. B. `e-sources-projekte.json`.
- **Zahnrad › „Als Datei speichern …“:** dasselbe Fenster, am Zahnrad.
- **Zahnrad › „Aus Datei laden …“ mit einer Teil-Datei:** eigene Sachen bleiben, Meldung am Zahnrad „Ergänzt aus …: n neu, n ersetzt“ mit **Rückgängig**. Mit einer „Alles“-Datei wie bisher ersetzen.
- **Tastatur:** Tab durch Rad, Häkchen, Knöpfe; Esc schließt.
- Weiter offen aus V168–V149.

## Browser-Hinweise (V169)

- Dev-Server auf dem Mac: `http://localhost:2910/?test=voll` öffnete sofort. Variablen V169: `t169`, `pg`, `sl`, `st` – im neuen Chat neue Namen.
- Fenster öffnen: `pg.locator('.tb-todevice').click()`, dann `dialog.todevice`; Häkchen `dialog.todevice .todevice__part input`.
- Weiter gilt V168/V167 (`setViewportSize` vor dem Ansehen, am Ende `null`).

## Commit-Text V169 (e-sources)

**Summary:** `V169: Auf anderes Gerät – Auswahl, was mitgeht (F-240), Teil-Dateien ergänzen beim Laden`

**Description:**
```
- Auswahlfenster am Zeichen „Auf anderes Gerät …“ und bei „Als Datei speichern …“: Rad „Variante“ (Alles, Arbeitsfläche, Projekte, Library, Eigene Auswahl), Häkchen je Teil, einzelne Projekte wählbar, Hinweis „Nimmt mit: …“
- Projekte nehmen Teilprojekte, Vorgänge, Entscheidungen und die Personen darin mit
- Dateiformat 14: Teil-Dateien mit „parts“; Laden ergänzt (gleiche Id: Datei gewinnt) mit „Rückgängig“, „Alles“ ersetzt wie bisher
- Zahnrad: „Als Datei speichern …“ / „Aus Datei laden …“
- Entscheidungs-Doc V169, Lastenheft F-240 und „Gebaut V169“, Hilfe, Handbuch Kap. 11, APP_VERSION V169, Live-Projekt V169, Übergabe V169; Tests 841

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6bAxFq1rbNmdjfqVy
```
