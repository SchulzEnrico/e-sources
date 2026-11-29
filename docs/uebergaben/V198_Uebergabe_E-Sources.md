# Übergabe V198 → V199 E-Sources

Stand: 29.11.2026 · Chat V198 · Nächster Chat: **V199 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V199 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V198“**, **„Gebaut V197“**, **F-19**, **F-90**, **F-91**, **F-250** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V198 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V199:** weiter kleine offene Punkte aus dem Lastenheft, Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten (klein, ohne Konten): **F-68** Equalizer-Verlauf (Rest), **F-18/F-115** Gerätevorschau (Teil von F-200 Stufe 2 prüfen, was fehlt), **F-35** eigene Gesamtübersicht der Sources, **F-217** Touren prüfen (Browser, Testmodus). Vorher kurz im Lastenheft nachsehen, was davon schon teilweise steht. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V198: **1019** grün (**63** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V198 ohne neues Doc).

**Browser-Hinweise V198:** wie V197 (`tabs.create` mit example.com, dann `page.goto('http://localhost:2910/?test=voll', {waitUntil: 'domcontentloaded'})`, `setViewportSize({width: 1500, height: 950})`, am Ende `null`; vorher `browser.show()`, sonst drehen die Räder nicht). Der Testmodus startet im Task Desk. **Personen und Karten im Testmodus:** Kopfleiste über „Kopfleiste: 7 weitere Elemente …“ öffnen → „Einstellungen“ → „Beispielprojekt „ColorGentlemen“ anlegen“ (wird nicht gespeichert) – dann stehen die CG-Personen im gemeinsamen Timer. Das Beispielprojekt ist abgeschlossen, Karten also über ein To-do-Pad anlegen („Neue Aufgabe …“). Buchung erst ab einer vollen Minute Fokus. **Portal-Optionen im Source Desk:** die Köpfe der 10 Testportale sind schmal, „Portal-Optionen“ steckt im Überlauf – per `evaluate(() => …button[aria-label="Portal-Optionen"].click())` öffnen, Knöpfe im Menü ebenso per DOM-Klick. Rad „Arbeitsweise dieses Desks“: `End` = Sources.

## Was in V198 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. **Solo mit Main Stage (offen seit V195):** In Solo neben „View“ das Rad **„Zeigt“** (Main Stage oder ein Pad; Note Desk und Task Desk, nicht Telefon). `App.tsx`: `soloPick`, `soloChoices`, `soloNow`, Effekt auf das oberste Pad (`soloTop`) – ein nach vorn geholtes Pad füllt in Solo den Desk; `setNotesView` setzt die Wahl zurück. Texte `SOLO_PICK_TEXT`. Im Browser geprüft (Stage ↔ Pads, neues Pad, Dashboard ohne Rad).
3. **Gemeinsamer Timer im Testmodus (F-91):** mit Beispielprojekt Personen da; Prüfschritt 4 bestanden („1 min je Teilnehmer (2) … gebucht.“ mit Rückgängig am Ort; unter 1 min keine Buchung). Kein Code nötig.
4. **F-19 Automatisch neu laden (✓):** `PanelMeta.reload` (Minuten), `RELOAD_STEPS` [1, 5, 15, 30, 60], `reloadStep`, `setPanelReload`, Aktion `panelReload`, `storage` liest es. `PanelFrame`: Zeile „Neu laden“ im ⋮ wie Zoom (− Wert +, `.menu__zoom`), Takt per `setInterval` nur für den aktiven Tab, nicht im Schlaf, nicht bei Fokus im iframe; Tab-Titel „Lädt alle n min neu“; Meldung `RELOAD_TEXT.said`. Hilfe `autoReload` (Symbol `reload`), Handbuch Kap. 2. Im Browser geprüft: nach gut 1 min genau dieses iframe neu geladen.
5. Handbuch (Kap. 2, 5, Änderungstabelle V198), Lastenheft („Gebaut V198“, F-19), `APP_VERSION = 'V198'`, Live-Projekt V198 (218 F-Punkte, 158 fertig, 27 teilweise, 29 offen), `gpm.test.ts` (F-19 jetzt fertig). Konsole ohne Fehler.

## Offen

- F-91 Abgleich über Geräte erst mit F-81 (Konten).
- Word/Excel-Grenzen wie V194.
- F-19: Intervall gilt je Portal, nicht je Tab (Entscheidung offen, falls Enrico je Tab will).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V197, ab 07.12.)

- **Solo + Main Stage:** Task Desk mit Stage und zwei Pads → View „Solo“: neben „View“ steht „Zeigt“; drehen → Stage, Pad 1, Pad 2; neues Pad anlegen → füllt sofort den Desk; zurück auf Dashboard → Rad verschwindet. Ebenso im Note Desk (nur Pads).
- **Gemeinsamer Timer:** mit echten Personen – Buchung je Teilnehmer am Vorgang sichtbar (Zeiteinträge beider Personen).
- **Automatisch neu laden:** Portal ⋮ › „Neu laden“ + → 1 min; Tab-Titel zeigt „Lädt alle 1 min neu“; nach einer Minute lädt nur dieses Portal; beim Tippen in der Seite kein Neuladen; − bis „aus“; nach Neustart der App ist die Einstellung noch da.

## Commit-Text V198 (e-sources)

**Summary:** `V198: Rad „Zeigt“ in Solo (Main Stage oder Pad), automatisch neu laden je Portal (F-19), gemeinsamer Timer im Testmodus geprüft`

**Description:**
```
- Solo im Task Desk und Note Desk: neues Rad „Zeigt“ neben „View“ wählt Main Stage oder Pad; ein nach vorn geholtes Pad füllt sofort den Desk (vorher nur über View-Wechsel erreichbar)
- F-19 Automatisch neu laden: Portal-Optionen › „Neu laden“ (aus, 1, 5, 15, 30, 60 min) wie Zoom bedient; nur sichtbarer Tab, nicht im Schlaf, nicht beim Tippen in der Seite; Hinweis im Tab-Titel; gespeichert je Portal
- Gemeinsamer Timer im Testmodus mit Beispielprojekt geprüft: Buchung je Teilnehmer mit Rückgängig am Ort
- Hilfe (Automatisch neu laden, View im Note Desk, Task Desk), Handbuch Kap. 2 und 5, Lastenheft („Gebaut V198“, F-19 ✓)
- APP_VERSION V198, Live-Projekt V198, Tests 1019, Übergabe V198

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4Sx3TK1ANtpUh83vC
```
