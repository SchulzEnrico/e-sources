# Übergabe V200 → V201 E-Sources

Stand: 29.11.2026 · Chat V200 · Nächster Chat: **V201 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V201 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V200“**, **„Gebaut V199“**, **F-217**, **F-68** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V200 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V201:** weiter kleine offene Punkte aus dem Lastenheft, Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten: Tour „Projekte“ und „Formulare“ mit **geöffnetem** Beispielprojekt im Browser durchgehen (in V200 nur die Projektliste: Kalender, eigener Desk, Austausch, Steckbrief, Rollen wurden dort mangels offenem Projekt übersprungen), weitere ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), z. B. F-207 Stufe 2 „Auf allen Desks“, F-211 QR-Code, F-189 Tour. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V200: **1026** grün (**64** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V200 ohne neues Doc).

**Browser-Hinweise V200 (zusätzlich zu V198/V199):**
- Erster `browser_repl`-Aufruf: `console.log(await browser.tabs.list())`; Tab mit `browser.tabs.create('http://example.com', {active: true})` öffnen (kleiner Snapshot), dann `tab.page.goto('http://localhost:2910/?test=voll')` und auf `document.querySelectorAll('.win').length > 5` warten.
- **Umschalt-Räder drehen zuverlässig** so: am Rad `focus()` + `KeyboardEvent('keydown', {key: 'ArrowDown'})` (setzt „vom Anwender“), dann am Band `.mwheel__win` `scrollTop += 20` (eine Raste) und `dispatchEvent(new Event('scroll'))`; danach mit `waitForFunction` warten, bis sich die Klasse am `#overview` ändert. Das Cockpit-Rad dreht nicht ringsum (am Ende ArrowUp/`scrollTop -= 20`). Reihenfolge der 8 Ansichten wechselt nach Nutzung.
- `#overview` trägt jetzt `is-<Ansicht>`: `is-portals`, `is-notes`, `is-tasks`, `is-persons`, `is-layouts`, `is-sources`, `is-feedback`, `is-decisions` (+ `is-rules`, `is-focus`).
- Touren durchlaufen: Karte `.tour__card`, Titel `.tour__title`, Rahmen `.tour__ring` (fehlt = mittig), weiter mit `.tour__next` (Text „Fertig“ am Ende). Starten: Kopfleisten-Suche `.toolbar .search input` (im Project Desk gibt es ein zweites Feld „Suchen …“), Ereignis `esource:tour` mit `detail` `sources`/`notes`/`stage`/`dev`/`projects`/`forms`/`decisions`, im Cockpit Knopf `.overview__restart`.
- Breite Tab-Leiste prüfen: Überlauf über Klassen `is-ovf-tight`/`is-ovf-drop` an `.tabs` (nur sichtbar machen per DOM, nichts speichern).

## Was in V200 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. **F-68 Equalizer (✓ komplett):** Tabs (F-21): `PanelFrame` setzt je Tab `--eq`/`--eq-next` (`loadColor`), CSS `.tab::after` – Pegelkante unten (Höhe `--load-line`), von links zum nächsten Tab verlaufend, 55 % Deckkraft, beim sichtbaren Tab und Hover voll und 1 px höher; im Entwickler-Modus aus, forced-colors berücksichtigt. Cockpit (F-28): `Overview` – Zeilen eines Stacks `overview__row is-eq` mit Kante links (3 px) in der Farbe ihrer Stelle; der Punkt zeigt weiter die Tab-Zahl. Hilfe `stackEq` heißt jetzt „Equalizer (Stack-Leiste, Tabs, Cockpit)“. Im Browser geprüft.
3. **F-217 Touren (✓):** alle 15 Touren im Browser durchlaufen. Behoben: Cockpit-Ansichten „Aufgaben“ und „Entscheidungen“ liefen als `is-portals` (Tour zeigte „Filtern“/„Regeln“ der Portale) → Klasse `is-${mode}`; neue Cockpit-Schritte `tasksNew`, `tasksFilter`, `tasksDue`, `tasksSheets` und `libraryMap` (F-35); „Was das Cockpit zeigt“ listet 8 Ansichten, erwähnt Ordnen nach Nutzung und Esc; Schritt „Portale des Slots“ erklärt die Equalizer-Kante; „Tour“ in „Entscheidungen“ startet `decisions` (`requestTour`), App öffnet dafür kein Pad mehr hinter dem Cockpit; **Esc** führt aus jeder Cockpit-Ansicht zurück zu „Portale“ (vorher schlossen Aufgaben/Feedback/Entscheidungen das Cockpit, NF-08).
4. Handbuch (Kap. 2: Equalizer an Tabs und im Cockpit, Touren im Cockpit; Änderungstabelle V200), Lastenheft („Gebaut V200“, F-68, F-217 in Liste und Katalog), `APP_VERSION = 'V200'`, Live-Projekt V200 (218 F-Punkte, 163 fertig, 23 teilweise, 28 offen), Tests `workspace.test.ts` (+3). Konsole der App ohne Fehler.

## Offen

- Touren „Projekte“/„Formulare“ mit geöffnetem Projekt im Browser (siehe Startanweisung).
- F-91 Abgleich über Geräte erst mit F-81 (Konten). Word/Excel-Grenzen wie V194. F-19: Intervall je Portal, nicht je Tab.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V199, ab 07.12.)

- **Tabs:** Portal mit mehreren Tabs (breit genug, damit alle zu sehen sind): unter jedem Tab eine schmale Linie grün → gelb → orange → rot, der sichtbare Tab kräftiger; helles Design und „Farben erzwingen“ prüfen; im Entwickler-Modus keine Linie.
- **Cockpit „Portale“:** Slot mit Stack wählen → Portale links mit farbiger Kante (Stelle im Stack), Punkt davor = Tab-Zahl.
- **Touren:** Cockpit in jeder Ansicht „Tour“ wählen – Aufgaben zeigt eigene Schritte, Entscheidungen startet die Entscheidungs-Tour (kein Pad dahinter), Feedback die Feedback-Tour; Library mit echten Sources: Schritte „Gesamtübersicht“ und „Die Liste“; Abgleich-Tour mit eingerichtetem Abgleich (im Testmodus nur mittig).
- **Esc im Cockpit:** aus Aufgaben, Feedback, Entscheidungen → zurück zu „Portale“, zweites Esc schließt.

## Commit-Text V200 (e-sources)

**Summary:** `V200: Equalizer an Tabs und im Cockpit (F-68), alle Touren im Browser geprüft und angepasst (F-217)`

**Description:**
```
- F-68 Equalizer komplett: Pegelkante unter jedem Tab in der Ampelfarbe seiner Nummer (sichtbarer Tab kräftiger, im Entwickler-Modus aus); im Cockpit „Portale“ Kante links an den Portalen eines Stacks
- F-217 alle 15 Touren im Browser durchlaufen: Cockpit-Ansichten „Aufgaben“ und „Entscheidungen“ mit eigener Klasse statt is-portals, neue Tour-Schritte für „Aufgaben“ und „Gesamtübersicht“, „Was das Cockpit zeigt“ mit allen 8 Ansichten
- „Tour“ in der Cockpit-Ansicht „Entscheidungen“ startet deren Tour, ohne ein Pad dahinter zu öffnen
- Esc führt aus jeder Cockpit-Ansicht zurück zu „Portale“ (NF-08)
- Hilfe „Equalizer“, Handbuch Kap. 2, Lastenheft („Gebaut V200“, F-68, F-217)
- APP_VERSION V200, Live-Projekt V200, Tests 1026 (64 Dateien), Übergabe V200

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q626896CrDX4i23a6S
```
