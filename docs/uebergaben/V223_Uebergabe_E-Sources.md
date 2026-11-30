# Übergabe V223 → V224 E-Sources

Stand: 30.11.2026 · Chat V223 · Nächster Chat: **V224 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V224 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V223“**, **„Gebaut V222“**, **F-252**, **F-230**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, **neu Doc V223** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle im Reiter `7d863bfe-be86` – `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen, Spalte füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; die 47 Kennungen holt `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* | sed 's#artifact/##' | sort -u` – Doc V223 ist der Slug `31d11877-c2d0-4b91-9674-ef4ea0bb326d`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V224:** Neue Wünsche von Enrico gehen vor. Sonst **Durchgang ICB4-Blätter gegen den Report** – Enrico hat das in V223 gewählt, dann kam die Uhr dazwischen. Danach Enrico fragen (Vorschläge: Englisch NF-04, Kanban-Ansichten bei 5120 px, Abgleich für Asana/Jira-CSV, Link im Abgleich-Fenster prüfen). F-116 erst nach dem 04.12. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. **Seit V223 ist Enricos `localhost` mit seinem Gist verbunden** (gleicher Stand wie die Demo) – im Testmodus wird nichts gespeichert und nichts abgeglichen, also weiter nur `?test=voll`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die Beschreibungen der Werkzeug-Aufrufe.** Bei Terminal-/Technik-Anleitungen immer nur den nächsten Schritt nennen und nachfragen. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests im Vordergrund (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V223: **1180** grün (**78** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON`; jeder neue Begriff im Glossar ein Beispiel in `TERM_EXAMPLE`. Kommt ein F-Punkt ins Lastenheft, nach `live_project.py` die Zahl in `gpm.test.ts` nachziehen (jetzt 216). **Neue Dateien:** Write/Edit des Chats schreiben in die Cloud – mit `device_commit_files` zurückschreiben; **Achtung (V223):** Ein zweites Zurückschreiben derselben Datei kam einmal nicht an bzw. überschrieb Änderungen, die vorher per `sed` direkt auf dem Rechner gemacht wurden – nach dem ersten Zurückschreiben nur noch direkt auf dem Rechner (python/sed) ändern.

**Docs:** K14–V222 ohne neue Kommentare (geprüft 30.11. ~22:48); Doc V218 weiter **ohne Antwort**. **Neu Doc V223 „E-Sources – Uhr mit Klapp-Anzeige, Timer und Kalender in der Kopfleiste, V223“** https://claude.ai/artifact/79nwhgE5ummjzU3iSy9iv8 (Doc-Slug `31d11877-c2d0-4b91-9674-ef4ea0bb326d`, Body-Knoten `3964da0c-2f59`, Reiter `3f88acd1-b573`) – **entschieden** (Enrico 22:50 „Wir bauen nach deinen Vorschlägen“), Spalte „Antwort Enrico“ gefüllt, PDF `docs/Arbeitspakete/F-252_V223_Uhr_Kalender.pdf`. In `docs/Arbeitspakete` liegen **64** Entscheidungs-PDFs. PDF-Weg: Markdown in `$HOME/pdf` → `pandoc` → .docx → `soffice --convert-to pdf`.

## Technik V223 (F-252)

- **Logik** `workspace/deskCalendar.ts`: `calendarItems(ws, from, to, { kinds, now })` → `Map<Tag, CalItem[]>` (Arten `task` ohne Projekt, `project` mit Projekt inkl. `milestone` bei Dauer 0 und `edge` start/end aus Projektdaten, `remind` mit Wiederholung über `remindDays`, `holiday` aus `ws.calendar` + freie Tage, `clock` = Stechuhr-Tage von „ich“ mit `work`); Archiv und Vorlagen fehlen, Erledigtes mit `done`; Sortierung Feiertag → mit Uhrzeit → ganztägig. `gridDays`, `kindsOfDay`, `parseKinds`, `parseCalView`; Raster aus `kanbanViews.ts`. Tests `deskCalendar.test.ts` (6).
- **Oberfläche** `components/DeskClock.tsx`: `DeskClock` in `App.tsx` vor `<Search` in `tb-center`; **Mittelachse über Rand im Fluss** (`dataset.m`, `marginLeft/Right`, höchstens der freie Platz der Mitte = Breite minus Summe der sichtbaren Elemente und Abstände; der Überlauf-Knopf hat `margin-left: auto`, deshalb nicht `last.right - first.left`). Gemessen: 1440 → 35 px Rand (Mitte im Überlauf, knapp), 1920 → 136, 2560 → 158, 3440 → 498, 5120 → genau mittig. `Flap` (Klapptafel, alte Ziffer klappt per CSS `clk-fold`), `openDeskClock` (Alt/⌥+D in `App.tsx` neben Alt/⌥+U), Blatt `ClockSheet` (Portal, `role="dialog"`, Esc auch global solange offen, Klick daneben schließt) mit `TimerPart` (Überblick aus `useFocusTimer`, Knöpfe `openFocusTimer`/`openTimerList`) und `CalendarPart` (Grid mit roving tabindex, Pfeile/Pos1/Ende/Bild↑↓, Chips, Tagesliste, „+ Aufgabe“/„+ Erinnerung“ über `{ type: 'replace' }` mit `No.createNote`, Rückgängig = `noteDelete`, Fokus danach ins Feld). Einstellungen `es-desk-clock-v1` (`sec`, `date`, `tab`, `view`, `kinds`; im Testmodus nicht gespeichert).
- Texte `CLOCK_TEXT` (Ende von `terms.ts`), Hilfe `deskClock` (Symbol `clock`), CSS am Ende von `App.css` (`.tb-clock`, `.flip`, `.clk-…`; unter 1600 px schlicht, Sekunden/Datum ab 2560 px, `prefers-reduced-motion`, `forced-colors`). Handbuch Kap. 6, 12, Änderungsverzeichnis. Lastenheft F-252, „Gebaut V223“. `APP_VERSION = 'V223'`; Live-Projekt V223 (220 F-Punkte, 173 fertig, 17 teilweise, 26 offen).

## Nachtrag Sortierhilfe (F-180)

- Enrico beim Import seiner Chrome-Lesezeichen (23:11): „Es wäre schöner, wenn er beim Tippen Vorschläge der Kategorien macht“ → `SortHelp.tsx` Combobox mit eigener Liste (`.sorthelp__hints`, `position: fixed` unter dem Feld, schließt beim Scrollen), `sortHelp.ts` `categoryHints`/`HINTS_MAX`, Test `sortHint.test.ts`. **Achtung:** Speichern am Code lädt Enricos offenen `localhost`-Tab neu (Vite) – das hat ihm einmal die Sortierhilfe zugemacht. Während Enrico in seiner App arbeitet, nichts unter `web/src` speichern. Hilfe-Text `sortHelp` in `help.ts` noch nicht um „Vorschläge beim Tippen“ ergänzt (aus diesem Grund) – im nächsten Chat nachziehen; `live_project.py` lief vor diesem Nachtrag.

## Was in V223 passiert ist

1. Doc V218 ohne Antwort, Docs K14–V222 ohne neue Kommentare.
2. Enrico wählte „ICB4-Blätter gegen den Report“, wünschte dann um 22:49 die Uhr – neue Wünsche gehen vor.
3. Doc V223 angelegt, Enrico 22:50 „Wir bauen nach deinen Vorschlägen“ → gebaut, im Browser geprüft (1440–5120 px, Blatt, Tastatur, Anlegen, Rückgängig, Esc, Timer-Balken), Konsole ohne Fehler.
4. Nebenbei mit Enrico Schritt für Schritt: `localhost` mit seinem Gist verbunden (neuer Schlüssel „E-Sources Abgleich localhost“, nur „gist“), danach Import der Chrome-Lesezeichen (Datei aus Chrome in Downloads). Der Link zur Schlüssel-Seite im Abgleich-Fenster ging bei Enrico nicht auf (im Code korrekt: `TOKEN_URL`, `target="_blank"`) – prüfen.

## Offen

- **ICB4-Blätter gegen den Report** (Enricos Wahl in V223, noch nicht begonnen).
- **F-252:** Tour-Schritt „Uhr“ in der Tour der Kopfleiste fehlt noch; Bildschirmleser-Prüfung mit VoiceOver ab 07.12.; Uhr bei 1440 px nur knapp verschoben (Mitte im Überlauf).
- **Sortierhilfe:** Die Vorschlagsliste bleibt bei einer Größenänderung des Fensters an der alten Stelle stehen (bei `resize` schließen oder neu legen); Hilfe-Text `sortHelp` um „Vorschläge beim Tippen“ ergänzen.
- **Abgleich-Fenster:** Link „Schlüssel-Seite“ öffnete bei Enrico nicht (Chrome, `localhost`).
- Aus V222: F-230 Prüfung mit echten Dateien ab 07.12., F-251 Geräteprüfung, F-116 nach dem 04.12., F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App.
- **Löschen möglich:** wie V222.

## Prüfliste für Enrico (zusätzlich zu V77–V222, ab 07.12.)

- **Uhr:** Auf 27" und 49" steht die Uhr mittig über der Leiste; Arbeitsweise wechseln – sie bleibt stehen.
- **Klappen:** Minutenwechsel abwarten – Ziffer klappt; Systemeinstellung „Bewegung reduzieren“ an – kein Klappen.
- **Blatt:** Klick, Enter oder Alt/⌥+D; Rad auf „Timer“ und zurück; Esc gibt den Fokus zurück.
- **Kalender:** Aufgabe mit „fällig“, Erinnerung (wöchentlich) und Projekt mit Meilenstein anlegen – Punkte am richtigen Tag; Chips aus/an; Monat/Woche; Pfeile über den Monatswechsel.
- **Anlegen:** „+ Aufgabe“ (Enter) und „+ Erinnerung“ (Alt/⌥+Enter), danach „Rückgängig“.
- **Sekunden/Datum:** im Blatt anhaken – sichtbar ab 2560 px.
- **VoiceOver:** Uhr sagt Zeit, Datum und laufenden Timer; Tage mit Anzahl Einträge und Feiertag.

## Commit-Text V223 (e-sources)

**Summary:** `V223: Uhr mit Klapp-Anzeige mittig in der Kopfleiste, Blatt „Timer · Kalender“ (F-252), Kategorie-Vorschläge in der Sortierhilfe`

**Description:**
```
- Entscheidungs-Doc V223 „Uhr mit Klapp-Anzeige, Timer und Kalender in der Kopfleiste“: Option B mit K2, U1–U11 wie Vorschlag; PDF in docs/Arbeitspakete
- Uhr auf der Mittelachse der Kopfleiste: rückt so weit unter die Mitte, wie Platz ist, verdrängt nichts; Klapptafeln im Glasknopf-Stil, unter 1600 px schlicht, Sekunden und Datum wählbar (ab 2560 px), Balken für laufende Timer, ohne Klappen bei „Bewegung reduzieren“
- Blatt am Ort (Klick, Enter, Alt/⌥+D) mit Rad „Timer · Kalender“: Überblick der Timer mit Zugang zu Fokus-Timer und Liste; Kalender Monat/Woche mit KW, Aufgaben, Vorgängen, Meilensteinen, Projektstart/-ende, Erinnerungen, Feiertagen und Stechuhr, Filter-Chips, Tagesliste, „+ Aufgabe“ und „+ Erinnerung“ mit Rückgängig
- workspace/deskCalendar.ts mit Tests, components/DeskClock.tsx, Texte CLOCK_TEXT, Hilfe „Uhr, Timer und Kalender“
- Handbuch Kap. 6 und 12, Änderungsverzeichnis; Lastenheft F-252, „Gebaut V223“
- Sortierhilfe: Kategorien beim Tippen vorschlagen (Combobox mit Pfeilen und Enter, eigene Kategorien zuerst, dann bekannte und schon eingetippte) – Wunsch Enrico beim Import
- Tests 1180 (78 Dateien), APP_VERSION V223, Live-Projekt V223, Übergabe V223

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3SuHnVKp8DYDVdCtt
```
