# Übergabe V199 → V200 E-Sources

Stand: 29.11.2026 · Chat V199 · Nächster Chat: **V200 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V200 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V199“**, **„Gebaut V198“**, **F-18**, **F-115**, **F-35**, **F-68**, **F-217** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, dazu das Doc V195 wie in `V195_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V199 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V200:** weiter kleine offene Punkte aus dem Lastenheft, Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten: **F-217** Touren im Browser prüfen (siehe Browser-Hinweise V199 – Räder per DOM-Tastenereignis), weitere ◐-Punkte aus dem Lastenheft (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Equalizer auch für Tabs (F-21, Teil von F-68). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V199: **1023** grün (**64** `*.test.ts`, neu `sourceMap.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **56** Entscheidungs-PDFs (V199 ohne neues Doc).

**Browser-Hinweise V199 (zusätzlich zu V198):** `tabs.create` öffnet im Hintergrund – danach `page.bringToFront()`. Im Source Desk laden 180 Testportale; dann laufen Zeitgeber und weiches Scrollen nur stockend, und die Umschalt-Räder reagieren auf `press()` erst nach vielen Sekunden oder gar nicht. Was zuverlässig geht: im Rad per `evaluate` `slider.focus(); slider.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}))`, dann 1,5 s warten. Cockpit-Rad „Ansicht im Cockpit“: „Library“ steht an 8. Stelle (nach Nutzung geordnet). Stack-Leiste ausklappen: `page.locator('main .stack').filter({visible: true}).first().hover()`, Bild mit `locator('.stack__inner').screenshot()`. Entwickler-Modus: Knopf mit `aria-label` „Entwickler-Modus für „…“ einschalten“ im Portal per DOM-Klick. Der Testmodus hat **keine Sources in der Library** – die Gesamtübersicht (F-35) zeigt dort nur „Die Library ist noch leer“.

## Was in V199 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. **F-18/F-115 Gerätevorschau (✓):** Die Gerätevorschau war schon in F-200 Stufe 2 gebaut; offen war (d). Neu in `DevBar`: **„Maße kopieren“** (`devMeasure` in `dev.ts`, z. B. „390 × 844 px · Smartphone · Zoom-Test 200 %“; heißt das Gerät wie die Klasse, nur einmal), Bestätigung am Ort (`.devbar__note`, `noticeLater`); **„Raster“** (`DevView.grid`, `parseDevView`/`setDevView`/Aktion `devView` mit `grid`, `devGridStep` 8/16/32/64 px, Overlay `.devgrid` über Gerät bzw. Seitenbereich, jede 8. Linie kräftiger); **„Eigener Tab“** (`window.open` der Adresse des aktiven Tabs, nur http/https). Texte in `DEV_TEXT`, Hilfe `devMode`, Tour-Schritt „Werkzeuge und Beenden“. Im Browser geprüft.
3. **F-68 Equalizer-Verlauf (✓):** `StackBar` setzt je Zeile `--eq`/`--eq-next` (`loadColor`), CSS: Pegelkante 3 px eingeklappt, ausgeklappt 4 px + Tönung, Rahmen leuchtet in `--load`; forced-colors berücksichtigt. Im Browser geprüft (9 Portale grün → rot).
4. **F-35 Gesamtübersicht (✓):** Neu `workspace/sourceMap.ts` (`openMap`, `whereOpen`, `sourcesSummary`); `SourceCockpit` mit Zusammenfassung, Inhaltsverzeichnis der Kategorien (Sprung + Fokus auf die Überschrift), „Nur offene“, Knopf „offen“ je Source (`Overview` reicht `onShow` durch), Meldung am Ort. Texte `SOURCE_MAP_TEXT`, Hilfe `sourceMap` und `stackEq` (Symbole in `icons.ts`), Handbuch Kap. 3 begonnen.
5. Handbuch (Kap. 2, 3, Änderungstabelle V199), Lastenheft („Gebaut V199“, F-18, F-115, F-35, F-68, F-200 d), `APP_VERSION = 'V199'`, Live-Projekt V199 (218 F-Punkte, 162 fertig, 24 teilweise, 28 offen), `gpm.test.ts`. Konsole ohne Fehler.

## Offen

- **F-217** Touren im Browser prüfen (verschoben – Räder im Testmodus siehe Browser-Hinweise).
- F-91 Abgleich über Geräte erst mit F-81 (Konten). Word/Excel-Grenzen wie V194. F-19: Intervall je Portal, nicht je Tab.
- F-68: Equalizer für Tabs (F-21) und Master-Panel (F-28) später.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).

## Prüfliste für Enrico (zusätzlich zu V77–V198, ab 07.12.)

- **Stack-Leiste:** Slot mit mehreren Portalen → Leiste ausklappen: Einträge von grün über gelb nach rot, weich ineinander; Rahmen leuchtet; Schrift gut lesbar (auch im hellen Design).
- **Entwickler-Modus:** Gerät wählen → „Raster“ legt Linien genau über das Gerät; „Maße kopieren“ → in eine Notiz einfügen; „Eigener Tab“ öffnet die Seite im Browser-Tab; nach Neustart ist das Raster noch an.
- **Gesamtübersicht:** Cockpit › Library › Sources: Zeile „… Kategorien · … Sources · davon … offen“ stimmt; Kategorie-Knopf springt; „Nur offene“; „offen“ an einer Source zeigt das Portal (auch in einem anderen Desk); Tastatur: Tab durch alle Knöpfe.

## Commit-Text V199 (e-sources)

**Summary:** `V199: Equalizer-Verlauf in der Stack-Leiste (F-68), Gerätevorschau vervollständigt (F-18/F-115), Gesamtübersicht der Sources (F-35)`

**Description:**
```
- F-68 Stack-Leiste als Equalizer: jeder Eintrag in der Ampelfarbe seiner Nummer, weich verlaufend; ausgeklappt getönt, Rahmen leuchtet in der Ampelfarbe des Stacks
- F-18/F-115 Entwickler-Leiste: „Maße kopieren“ (Zwischenablage, Bestätigung am Ort), „Raster“ alle 8 px (je Portal gespeichert), „Eigener Tab“ für die Entwicklerwerkzeuge des Browsers
- F-35 Gesamtübersicht im Cockpit „Library“: Zusammenfassung, Inhaltsverzeichnis der Kategorien, „Nur offene“, Knopf „offen“ je Source zeigt das Portal
- Hilfe (Gesamtübersicht, Stack-Leiste als Equalizer, Entwickler-Modus), Tour „Entwickler-Modus“, Handbuch Kap. 2 und 3, Lastenheft („Gebaut V199“)
- APP_VERSION V199, Live-Projekt V199, Tests 1023 (64 Dateien), Übergabe V199

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5srH4v6yA6BE1t9ss
```
