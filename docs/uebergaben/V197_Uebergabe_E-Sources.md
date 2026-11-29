# Übergabe V197 → V198 E-Sources

Stand: 29.11.2026 · Chat V197 · Nächster Chat: **V198 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V198 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V197“**, **„Gebaut V196“**, **F-90**, **F-91**, **F-246**, **F-250**, **F-148** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V197 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V198:** kleine offene Punkte (siehe „Offen“, Funktion vor Design) – zuerst **Task Desk Solo mit Main Stage** (Pads nur über einen View-Wechsel erreichbar), dann **Personen und Karten im Testmodus** prüfen (der gemeinsame Timer zeigt mit `?test=voll` keine Personen und keine Karten – Prüfschritt 4 „Buchung je Teilnehmer“ ließ sich deshalb im Browser nicht ganz prüfen; ggf. Beispielprojekt „ColorGentlemen“ anlegen und dort Personen nutzen). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V197: **1016** grün (**63** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V197 ohne neues Doc).

**Browser-Hinweise V197 (Dev-Server lief wieder):** `browser.tabs.create` mit example.com, dann `tab.page.goto('http://localhost:2910/?test=voll', {waitUntil: 'domcontentloaded'})`. Breite Ansicht `page.setViewportSize({width: 1500, height: 950})`, am Ende `null`. Ohne laufenden Timer liegt die Uhr im Überlauf der Kopfleiste (`.tb-ft` mit `data-ovf-out`, `display: none`) – Liste dann mit `keyboard.press('Alt+r')` öffnen; sobald ein Timer läuft, steht die Uhr sichtbar in der Leiste. Cockpit „Regeln“: Suche „Regeln“ → zweiter Treffer „Regeln (Cockpit)“. **Umschalt-Räder übernehmen die Stellung erst nach einer kurzen Ruhepause** – zwei Pfeile schnell hintereinander, dann `page.waitForFunction(() => document.querySelector('.rules__groups').getAttribute('aria-valuetext').startsWith('Zeit'))`. Meldungen über `.toast, [role=status]` lesen.

## Was in V197 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. Browser-Prüfung der V196-Timer und Regeln (Schritte 1–6) – alles lief; Schritt 7 (Dokument im schmalen Tab) geht im Testmodus nicht (keine Dokumente) → Prüfliste.
3. Dabei gefunden und behoben:
   - Timer-Liste/Fokus-Timer im offenen Cockpit → Cockpit klappte zu (`Overview.tsx` `onBlur`: `.tb-ft__pop` ausgenommen). Schließen der Liste gibt den Fokus dorthin zurück, wo er vorher war (`listFrom` in `FocusTimer.tsx`).
   - 5. Timer: Formular verschwand samt Fokus, Esc wirkte nicht mehr → Effekt setzt den Fokus in die Liste, wenn er auf `body` fällt.
   - „Weiter“: Restzeit sprang kurz um 1 s nach oben → `setNow(at)` bei Anhalten/Weiter (Liste und Fokus-Timer).
   - Freier Countdown: Name bleibt nicht stehen (`addFree`).
   - Fokus-Zeile in der Liste mit `aria-label`.
   - Gemeinsamer Timer: `TX.teamWho` = „Teilnehmer: …“, eigene Person `TX.you` = „du“; Häkchen „Ich“ statt „Ich (ich)“; `teamLocal` entfernt (stand doppelt); läuft einer, steht `TX.teamOne` statt des Knopfs.
   - Regeln › Zeit: Wahltexte gekürzt (`RULES_TEXT.timerKinds`, `timerFor`), Felder je eine Zeile (`.rules__field--line`), „Ändern“/„Löschen“ zusammen (`.rules__btns`, gilt für alle Regel-Zeilen).
4. Handbuch (Kap. 5, Änderungstabelle V197), Lastenheft „Gebaut V197“, `APP_VERSION = 'V197'`, Live-Projekt V197 (218 F-Punkte, 157 fertig, 27 teilweise, 30 offen). Konsole ohne Fehler.

## Offen

- **Task Desk Solo mit Stage:** Pads nur über einen View-Wechsel erreichbar (wie Note Desk Solo, V112).
- **Testmodus:** keine Personen, keine Karten für den gemeinsamen Timer (Buchung je Teilnehmer im Browser nicht geprüft).
- F-91 Abgleich über Geräte erst mit F-81 (Konten).
- Word/Excel-Grenzen wie V194.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V196, ab 07.12.)

- **Cockpit + Timer:** Cockpit › Regeln offen, Alt/⌥+R → Liste öffnet, Cockpit bleibt; Liste schließen → Fokus wieder im Cockpit. Ebenso Alt/⌥+O (Fokus-Timer).
- **5 Timer:** fünften starten → Hinweis „Schon 5 Timer …“, Esc schließt die Liste.
- **Anhalten/Weiter:** Restzeit springt nicht.
- **Freier Countdown:** nach Enter ist das Namensfeld leer.
- **Gemeinsamer Timer:** Zeile „Teilnehmer: du, Anna“; solange er läuft, steht „Schon ein gemeinsamer Timer läuft.“.
- **Regeln › Zeit:** „+ Timer-Regel“ – Art und „Gilt für“ ganz lesbar; „Ändern“ und „Löschen“ nebeneinander, auch im schmalen Cockpit.
- **Dokument im schmalen Portal-Tab** (aus V196): Name einmal, Umbruch nur an „_“ bzw. vor „.docx“.

## Commit-Text V197 (e-sources)

**Summary:** `V197: Timer im Browser geprüft – Cockpit bleibt bei offener Timer-Liste, Fokus bei 5 Timern, Regeln › Zeit lesbar`

**Description:**
```
- Browser-Prüfung der V196-Timer und Timer-Regeln (Testmodus), Schritte 1–6 bestanden
- Behoben: Timer-Liste bzw. Fokus-Timer im offenen Cockpit schloss das Cockpit; Fokus kehrt nach dem Schließen dorthin zurück, wo er war
- Behoben: beim 5. Timer verschwand der Fokus, Esc wirkte nicht mehr
- Behoben: Restzeit sprang nach „Weiter“ kurz um 1 s
- Freier Countdown leert den Namen nach dem Start; Fokus-Zeile mit Namen für Bildschirmleser
- Gemeinsamer Timer: „Teilnehmer: du, …“, Häkchen „Ich“, Hinweis nur einmal, „Schon ein gemeinsamer Timer läuft.“ statt verschwundenem Knopf
- Regeln › Zeit: kürzere Wahltexte, nichts abgeschnitten; „Ändern“/„Löschen“ bleiben in allen Regel-Zeilen zusammen
- Handbuch, Lastenheft („Gebaut V197“), APP_VERSION V197, Live-Projekt V197, Tests 1016, Übergabe V197

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q77Gwcu3TXbBL9S7Ek
```
