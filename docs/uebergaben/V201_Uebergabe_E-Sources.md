# Übergabe V201 → V202 E-Sources

Stand: 29.11.2026 · Chat V201 · Nächster Chat: **V202 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V202 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V201“**, **„Gebaut V200“**, **F-189**, **F-211**, **F-207**, **F-217** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V201 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V202:** weiter kleine offene Punkte aus dem Lastenheft, Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten: **F-207 Stufe 2 „Auf allen Desks“** – Grundsatzfrage (wo und wie groß liegt das Stage-Portal auf den anderen Desks, eigener Slot oder überlagert, was passiert mit „Fest im Layout“/Mindestgröße, Verhalten in View 2 × 2/Solo) → **Entscheidungs-Doc an der Seite**, PDF wie V195; weitere ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), z. B. „Inhalt“-Seitenleiste der Formulare bei schmalem Fenster (siehe Offen). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V201: **1028** grün (**64** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V201 ohne neues Doc).

**Browser-Hinweise V201 (zusätzlich zu V198–V200):**
- Die Testseite lädt nach Code-Änderungen manchmal ganz neu (Testmodus leer, Beispielprojekt weg) – Beispielprojekt dann neu über den Knopf „Beispielprojekt „ColorGentlemen“ anlegen“ in der Projektliste.
- **Desk-Ansicht wechseln:** Alt+N schaltet zwischen Note Desk und Source Desk (`main.area` ohne `is-…` = Source Desk). Das Rad `.toolbar .tb-mode` dreht im unsichtbaren Browser nicht.
- Touren mit `runTour(name)` aus V201: Ereignis `esource:tour`, je Schritt 600–900 ms warten, Titel `.tour__title`, Ziel `.is-tour-target`, Zähler „Schritt x von y“. Die Lage von `.tour__ring` beim schnellen Auslesen hinkt bei verdecktem Browser einen Schritt hinterher – vor dem Prüfen `browser.show()`.
- `setViewportSize` nach dem Prüfen mit `null` zurücksetzen.

## Technik V201

- **Tour-Schritt `open` (tour.ts):** Selektor eines `<details>`; `tourSteps` behält den Schritt, wenn das Ziel unsichtbar, der Bereich aber da ist; `Tour.tsx` öffnet ihn im `useLayoutEffect` und schließt ihn beim Verlassen, wenn er zu war. Genutzt für Kalender, Steckbrief, Instanzen (`.pj__admin`).
- **Ins Bild vor dem Aufklappen (Tour.tsx):** erst `scrollIntoView` (am Ziel, oder an der äußersten Überlauf-Leiste `ovfBarsOf`, wenn das Ziel keine Fläche hat), dann `ovfReveal` – aufgeklappte Leisten sind `position: fixed` und scrollen nicht mehr.
- **Ansicht passend zur Tour (ProjectCockpit.tsx):** Listener auf `TOUR_EVENT`: `projects` → Ansicht `brief`, `forms` → `forms`, wenn keine `.pjf .pjf__chapter` da ist. App wartet 120 ms (`projects`) bzw. 160 ms (`forms` im Project Desk), sonst Pad (`setWorkPad({ tab: 'forms' })`, 400 ms). Hilfe „Tour Formulare“ ruft jetzt `requestTour('forms')`.
- **Tour `web` (F-189):** `TourId` + `TOURS.web` (7 Schritte) + `TOUR_KEY.web`, App-Listener lässt `web` durch, `HelpRun` `tourWeb`, Hilfe-Eintrag `tourWeb`, Icon.
- **QR je Blatt (gpmReport.ts):** `sheetQr(link, title)` (52 px, Adresse als `.sheetqr__url`), in `formSection` vor `<h2>`, wenn eine Basis da ist und das Blatt keinen `sheethead__qr` hat; Deckblatt `sheetqr--cover` mit `projectLinkUrl(base, { project })`.

## Was in V201 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. **Tour „Projekte“** mit geöffnetem Beispielprojekt: vorher 12 Schritte (in der Ansicht Gantt fehlten Kalender, Inside, Import/Export, Steckbrief, Instanzen) → jetzt 17 von 17, „Verwaltung“ klappt kurz auf und danach wieder zu. Im Browser geprüft.
3. **Tour „Formulare“:** Karte „Neue Zeile“ lag oberhalb des Bilds (y −1347) → behoben, alle 9 Schritte mit Rahmen im Bild (Kapitel 14 ohne Grafik: Schritt „Gerechnete Formulare“ entfällt dort wie vorgesehen). Startet aus dem Steckbrief heraus mit der Ansicht „Formulare“.
4. **F-189 Tour „Im Web suchen“** gebaut und im Source Desk durchlaufen (7 von 7, alle Ziele gefunden); Hilfe-Eintrag, Hinweis im Eintrag „Im Web suchen“.
5. **F-211:** QR-Code mit Adresse als Text an jedem Blatt und auf dem Deckblatt des Berichts (nur per Test geprüft – „Bericht“ wird im Browser nicht geklickt).
6. Handbuch (7.1, 10, Änderungstabelle V201), Lastenheft („Gebaut V201“, F-189, F-211), `APP_VERSION = 'V201'`, Live-Projekt V201 (218 F-Punkte, 163 fertig, 23 teilweise, 28 offen), Tests +2 (`workspace.test.ts`), `qr.test.ts` erweitert. Konsole der App ohne Fehler.

## Offen

- **F-207 Stufe 2 „Auf allen Desks“** – Entscheidungs-Doc (siehe Startanweisung).
- **„Inhalt“-Seitenleiste der Formulare** liegt bei schmalem Fenster (≈ 690 px) über dem Blatt und verdeckt Teile – prüfen (Breite, einklappen).
- Schritt „Adresse“ (Start- und Web-Tour) rahmt die Adresszeile des ersten Portals im DOM, nicht unbedingt des Portals oben links; bei schmalen Portalen ist das Feld nur ~40 px breit.
- F-91 Abgleich über Geräte erst mit F-81 (Konten). Word/Excel-Grenzen wie V194. F-19: Intervall je Portal, nicht je Tab. F-211: Rechte-Modell (Doc) erst mit F-81.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V200, ab 07.12.)

- **Tour „Projekte“** (Project Desk › „Tour“, Ansicht z. B. Gantt): Die Ansicht springt auf „Steckbrief“, „Schritt x von 17“; bei „Arbeitskalender“, „Steckbrief“, „Instanzen“ klappt „Verwaltung“ auf und danach wieder zu.
- **Tour „Formulare“:** aus dem Steckbrief per Suche „Tour Formulare“ → Ansicht „Formulare“; im schmalen Fenster Schritt „Neue Zeile“: Karte und Rahmen im Bild. Außerhalb des Project Desks (Source Desk) öffnen die Formulare im Pad.
- **Tour „Im Web suchen“** (Suche „Tour Web-Suche“): Suche oben, Adresszeile, Ziehen, ohne Ziehen, Zahnrad – jeweils mit Rahmen.
- **Bericht/PDF:** jedes Kapitel rechts oben ein kleiner QR-Code mit Adresse darunter, Deckblatt mit Code zum Projekt; QR mit dem iPhone scannen → Project Desk › Formulare am Kapitel. 8.3 hat nur den großen Code im Kopf.

## Commit-Text V201 (e-sources)

**Summary:** `V201: Touren „Projekte“ und „Formulare“ vollständig (F-217), Tour „Im Web suchen“ (F-189), QR-Code an jedem Blatt des Berichts (F-211)`

**Description:**
```
- Tour „Projekte“: stellt die Ansicht „Steckbrief“ ein und klappt „Verwaltung“ für Kalender, Steckbrief und Instanzen kurz auf – 17 statt 12 Schritte
- Tour „Formulare“: stellt im Project Desk die Ansicht „Formulare“ ein (sonst Pad); Ziel im Überlauf wird erst ins Bild geholt, dann aufgeklappt („Neue Zeile“ lag außerhalb des Bilds)
- Neue Schritt-Eigenschaft „open“ für zugeklappte Bereiche in Touren
- F-189: Tour „Im Web suchen“ (Suche oben, Adresszeile, Treffer ziehen, ohne Ziehen, Suchmaschine) mit Hilfe-Eintrag
- F-211: QR-Code mit Adresse als Text an jedem Blatt und auf dem Deckblatt des Projektberichts
- Handbuch 7.1 und 10, Lastenheft („Gebaut V201“, F-189, F-211)
- APP_VERSION V201, Live-Projekt V201, Tests 1028 (64 Dateien), Übergabe V201

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5FWUkftueufjoPRo8
```
