# Übergabe V245 → V246 E-Sources

Stand: 01.12.2026 · Chat V245 · Nächster Chat: **V246 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V246 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (entschieden, ZP1–ZP12), **F-261**, **F-262**, **F-263**, **F-264**, **„Gebaut V245“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann die Docs per `query` ohne `payload`) – **neu: Doc V245** (F-260) Slug `2d141367-fad9-4ab4-aa3e-e97179821286`, Reiter `67ae173e-91b2`, Text-Knoten `2cbdf6bc-a350` – jetzt **29 Docs** (Kennungen wie V243 plus diese). Stand V245: neueste Kommentare vom 29.11., alle verarbeitet; Doc V245 von Enrico im Chat beantwortet (19:02).
>
> **Erstes Paket V246:** (1) **F-263 Favicons in der Slotmaschine** (Befund im Lastenheft) im Browser prüfen und beheben. (2) **F-260 weiter:** Schritt 1 Rest (Formularzeilen, ganze Formulare, Steckbrief-Text, Entscheidungen, Verschieben mit Nachfrage, „Neues Projekt aus …“, Vergleich für Formulare) in `workspace/projectCopy.ts` mit Tests; dann **Schritt 2 zweite Seite** (Rad „View“ 1 · 2 nebeneinander · 2 übereinander im Project Desk, je Seite Projektwahl, Rad „Ansicht“ und **eigene Suchleiste** – Enrico: „Jedes Projekt braucht eine eigene Suchleiste“). Danach Schritt 3 Ziehen, Schritt 4 Vergleichen (Enrico: „Ich will Sachen vergleichen, kopieren, ziehen können“). Erklär-Katalog (F-256, Gantt/PSP, Library, Cockpit) danach. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 (die zwei Befehle direkt ausführen). `run.sh` im Vordergrund mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="projectCopy gpm"`. PDF eines Docs: Markdown nach `$HOME/pdf/x.md`, `pandoc x.md -o x.docx`, `soffice --headless --convert-to pdf x.docx`. **Löschen im Projektordner ist gesperrt**; verdorbene Datei mit `git show HEAD:<pfad> > $HOME/x && cat $HOME/x > <pfad>`.
>
> **Browser:** eingebauter Browser, `?test=voll&lang=de`, 1440 × 900, am Ende `setViewportSize(null)`. Begrüßung erscheint nach jedem Neuladen und fängt den Fokus (Alt+J öffnete die Slotmaschine deshalb nicht – erst Begrüßung schließen). Rad „Arbeitsweise“: `getByRole('slider',{name:'Arbeitsweise dieses Desks'})`, Pfeil hoch/runter, Wert in `aria-valuetext` („Notes & Docs, 1 von 4“, „Tasks, 2 von 4“ …).
>
> Sonst wie V243: Termin Fr 04.12.; F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 228 / 232); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V245:** **1297** grün (**93** `*.test.ts`, neu `projectCopy.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V245 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort, übrige 27 Docs ohne neue Kommentare.
2. **F-260 Entscheidungs-Doc** „E-Sources – Zwei Projekte nebeneinander im Project Desk (F-260), V245“ (https://claude.ai/artifact/6ZrdC5MFmy9LyLAUMmoYBw), PDF `docs/Arbeitspakete/V245_Zwei_Projekte_nebeneinander.pdf`. Enrico 19:02: Vorschlag + Vergleichen + eigene Suchleiste je Seite → Doc nachgezogen (Abschnitt 4 „Bedienung“ und 5 „Fragen“ mit Antworten), Lastenheft F-260.
3. **F-260 Schritt 1 (Teil):** `workspace/projectCopy.ts` (`copyTasks`, `undoCopy`, `topOf`, `compareTasks`, `compareKey`), `Note.copiedFrom` (`CopiedFrom` in types.ts, Laden in `parseNoteExtras`), Test `projectCopy.test.ts` (3).
4. **F-261 Notes & Docs** (Enrico 19:05): Note Desk zeigt nur Pads ohne `tasks` (`notePads` in App.tsx); Name auf dem Rad „Notes & Docs“, Langform „Notes & Docs Desk“ überall (Hilfe, Tour, Glossar-Schlüssel `notes & docs desk`, Handbuch, Englisch). Im Browser geprüft.
5. **F-262 Kopfzeile** (Enrico 19:08/19:09): bündig oben, oben eckig, unten rund (`.toolbar` `margin: 0 8px`, `border-radius: 0 0 16px 16px`; Aero, Snow Leopard ebenso). Im Browser geprüft.
6. **F-264** Slotmaschine: Kästchen „Animation überspringen“ (je Gerät, `esource.jackpotSkip.v1`). **F-263** (Favicons) offen mit Befund.
7. APP_VERSION V245, Handbuch Kap. 5 und Änderungsverzeichnis, Lastenheft F-260–F-264 und „Gebaut V245“, Live-Projekt V245 (232 F-Punkte, 182 fertig, 19 teilweise, 27 offen), `gpm.test.ts` 228.

## Offen

- **V246:** F-263, dann F-260 Schritt 1 Rest und Schritt 2–4, danach Katalog Gantt/PSP, Library, Cockpit (Gantt-Klassen siehe `V244_Uebergabe_E-Sources.md`).
- **Frage an Enrico (aus V243):** Spruch „Bereit, wenn du es bist.“ – Original auf „Ready when you are.“ ändern? Nur mit seinem Ja.
- Nach dem 04.12. / ab 07.12. wie V243.

## Prüfliste für Enrico (zusätzlich zu V77–V244, ab 07.12.)

- **Notes & Docs:** Rad „Arbeitsweise“ zeigt „Notes & Docs“; im Task Desk eine To-do-Liste öffnen, zurück in Notes & Docs – sie darf dort nicht erscheinen. Tooltip/Hilfe sagen „Notes & Docs Desk“.
- **Kopfzeile:** liegt bündig oben am Bildschirmrand, oben eckig, unten rund – auch in den Systemen Aero und Snow Leopard.
- **Slotmaschine:** Kästchen „Animation überspringen“ neben dem Hebel; angehakt stehen die Walzen sofort; nach Neuladen bleibt der Haken.

## Commit-Text V245 (e-sources)

**Summary:** `V245: Zwei Projekte nebeneinander entschieden (F-260) mit Kopier-Logik, Notes & Docs (F-261), Kopfzeile bündig oben (F-262), Slotmaschine ohne Animation (F-264)`

**Description:**
```
- F-260 (Enrico): Entscheidungs-Doc „Zwei Projekte nebeneinander im Project Desk“ angelegt und beantwortet (Option A, eigene Suchleiste je Seite, Vergleichen), PDF in docs/Arbeitspakete
- F-260 Schritt 1: projectCopy.ts – Vorgänge und PSP-Zweige als Kopie mit Herkunftsvermerk, Zurücksetzen nach ZP4, Rückgängig, Vergleich zweier Projekte; Note.copiedFrom; Test projectCopy.test.ts
- F-261 (Enrico): Note Desk heißt „Notes & Docs“ und zeigt nur Notizen und Dokumente – Aufgaben-Pads aus dem Task Desk erscheinen dort nicht mehr
- F-262 (Enrico): Kopfzeile bündig oben am Bildschirmrand, oben ohne Rundung
- F-264 (Enrico): Slotmaschine mit Kästchen „Animation überspringen“ (je Gerät); F-263 Favicons als offen mit Befund
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1297 grün (93 Dateien), tsc sauber
- Handbuch Kap. 5 und Änderungsverzeichnis, Lastenheft F-260 bis F-264 und „Gebaut V245“, APP_VERSION V245, Live-Projekt V245, Übergabe V245

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6toqvhpERVdAvvMPk
```
