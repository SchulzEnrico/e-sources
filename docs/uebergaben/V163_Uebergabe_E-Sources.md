# Übergabe V163 → V164 E-Sources

Stand: 28.11.2026 · Chat V163 · Nächster Chat: **V164 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V164 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V163“** (nach „Gebaut V162“), **F-214**, **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V163: keine Kommentare. **Erstes Paket V164:** Enricos Rückmeldungen zur Prüfliste (unten und V162), Mängel beheben (Funktion vor Design); danach offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V163_…`, kleine Punkte aus `V74_`–`V163_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; jetzt 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V163: **824** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V163 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V163 passiert ist

1. **Docs** ohne neue Kommentare. In der Startnachricht bei `npm audit`, iPad-Test und „Eingabefelder im Portal grau“ wieder Platzhalter – keine Prüflisten-Rückmeldung (Enrico im Chat kurz darauf hingewiesen; Antwort bis zur Übergabe offen).
2. **Reiter herausziehen im eingebauten Browser geprüft** (`?test=voll`, neues Pad mit Notizblock, To-do-Liste, Kanban „Einfach“): Desk-Modus – freie Fläche → neues Pad in alter Größe (Vorschau „Neues Pad hier“ + Ghost), über anderem Pad → Reiter hinein, Umschalt+Enter → eigenes Pad; Notizen-Modus – Mitte eines Pads → Reiter hinein (das leere Pad fällt weg, Baum ordnet sich neu), unterer Rand → neues Pad unten. **Mangel behoben:** die Meldung stand unten am Bildschirmrand → neu `notifyAtPad(padId, text, focusSel)` in `App.tsx` (wartet 60 ms aufs Zeichnen, Meldung unter `.pad__tab.is-on`, Fokus auf `focusSel`); genutzt von `tearMsgAt`, `newPad`, `newPadAt`, Lageplan im Notizen-Modus (`movePadTo`), „Pad voll“ und „einziger Reiter“.
3. **Gantt-Trenner geprüft, Mangel behoben:** Der erste Schritt sprang (Spalte 338 → Name 438 px), weil `--gt-namew` nur den Namensknopf setzte, die automatische Breite aber die ganze Spalte maß. Jetzt meint `nameW` **Einzug + Pfeil + Name**: Zeile setzt `--gt-ind`, CSS `.gt.has-namew .gt__name { width: max(40px, calc(var(--gt-namew) - var(--gt-ind) - 20px)) }`; automatische Breite = breitester `tbody .pj__psp-name` (`nameAuto`), Ziehen startet dort; `aria-valuenow` im automatischen Fall erst nach dem Zeichnen gemessen (`autoW`, `useLayoutEffect`). Geprüft: 330 → 350 → 370 → Pos1 330.
4. **F-214 Grundregel „Meldungen am Ort“:** `notify(text, ms, undo, action, at)` – ist `at` **undefined**, nimmt sie das Element mit dem Fokus, wenn `anchorFits` (neu in `workspace/flash.ts`: sichtbar im Fenster, nicht iframe/body, Höhe < 160 px) passt; **`null`** heißt weiter „unten in der Mitte“. Geprüft: „Desks hier sammeln“ aus dem Menü → Meldung am Knopf „Desk wechseln“. Gilt damit für die ~130 Aufrufe ohne Ort. Tests `flash.test.ts` (+4).
5. Handbuch V163 (Kap. 5, 7, 9 mit neuem Absatz „Meldungen am Ort“, Änderungsverzeichnis), Lastenheft F-214 und „Gebaut V163“, `APP_VERSION = 'V163'`, Live-Projekt V163 (207 F-Punkte, 3 ersetzt, 132 fertig, 25 teilweise, 47 offen).

## Offen

- **Grau im Portal:** Sollen Eingabefelder (Notiz-Textfeld, Datumsfelder) auch das Portal-Grau bekommen? (Frage an Enrico, seit V162.)
- **Grau der Blätter-Knöpfe** (Formulare) ggf. feinjustieren nach Enricos Rückmeldung.
- **`npm audit`** und **iPad-Test** weiter offen (Anleitung: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale** (Fragen an Enrico, aus V160/V161): Rad „Sheet“ nach Pad gruppieren?; „Teilen“ (P6) mehr als Adresse/Library/Stapeln/Schließen?; „+ Neue Notiz“ im Notizblock des Portals ausblenden, falls „nur zeigen“ strenger gemeint ist.
- **F-214 Rest:** Meldungen nach Tastenkürzeln, während eine Webseite im Portal den Fokus hat, stehen weiter unten (kein Ort bekannt). Bei Gelegenheit: Kürzel-Aktionen ihren Ort mitgeben (z. B. Portal-Rahmen).
- **Ghost beim Reiter-Ziehen** wiederholt den Text der Vorschau („Kanban-Board → Neues Pad hier“ neben „Neues Pad hier“) – bei Gelegenheit nur einmal zeigen (Design, nachrangig).
- **Schmale Formular-Tabellen mit vielen Betragsspalten** – wie V159.
- Buchstabenreste rechts neben dem Dock in Enricos Bildern (V162) – im Test weiter nicht nachvollziehbar.
- Lastenheft-Vermerke „Noch offen“ bei älteren Punkten teils veraltet – bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V162)

- **Reiter herausziehen:** nach dem Loslassen steht die Meldung direkt unter dem Reiter im Ziel-Pad (nicht mehr unten).
- **Neues Pad** (Notizen & Aufgaben › Neues Pad): „Neues Pad angelegt“ steht am neuen Pad.
- **Meldungen allgemein:** z. B. ⇄ › „Desks hier sammeln“ – die Meldung erscheint am Knopf, nicht unten in der Mitte. Wo dir eine Meldung noch „weit weg“ vorkommt: Bild schicken.
- **Gantt:** Trenner an „Name“ mit Pfeil rechts – die Spalte wird um genau einen kleinen Schritt breiter (kein Sprung); Pos1 = wieder automatisch.
- Weiter offen aus V162 (Dock, leerer Tab, Grau, ES-Zeichen, Formular-Pfeilleiste) und V161–V149.

## Browser-Hinweise (V163)

- **Pads im Testdesk:** Kopfleiste › „Notizen & Aufgaben“ › „Neues Pad“; weitere Reiter über dasselbe Menü („Neue To-do-Liste“, „Neues Kanban-Board …“ › „Einfach“). Neue Reiter landen im obersten Pad.
- **Ziehen per Skript:** `PointerEvent`s per `page.evaluate` – `pointerdown` auf dem Reiter, 10 × `pointermove` auf `window` und `document`, dann Screenshot (Vorschau `.teardrop`, `.ghost`), dann `pointerup`. `tab.drag` macht nur einen Schritt.
- **Pads verdecken die Projektliste:** vor „Beispielprojekt anlegen“ Seite neu laden (Testmodus speichert nichts).
- **Gantt:** Rad `getByRole('slider', {name: 'Ansicht des gewählten Projekts'})` mit `ArrowRight` bis „Gantt, 4 von 13“.
- **Zwischenstände beim Bearbeiten:** Bearbeitet man eine Datei in zwei Schritten (z. B. Import erst im zweiten), lädt Vite dazwischen und die Seite fällt in den Startzustand – danach neu laden.

## Commit-Text V163 (e-sources)

**Summary:** `V163: Meldungen am Ort als Grundregel, Reiter herausziehen meldet am Pad, Gantt-Trenner ohne Sprung`

**Description:**
```
- Meldungen ohne festen Ort erscheinen am Bedienelement mit dem Fokus statt unten am Bildschirmrand (F-214)
- Reiter herausziehen im Browser geprüft (Desk und Notizen, Umschalt+Enter); Meldung jetzt am Reiter des Ziel-Pads
- „Neues Pad angelegt“ steht am neuen Pad
- Gantt: Trenner an „Name“ beginnt bei der sichtbaren Breite (erster Schritt sprang um gut 100 px)
- Tests: flash.test.ts (+4, jetzt 824)
- Handbuch V163, Lastenheft „Gebaut V163“ und F-214, APP_VERSION V163, Live-Projekt V163, Übergabe V163

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7ZW2SLAwnNzeFytkx
```
