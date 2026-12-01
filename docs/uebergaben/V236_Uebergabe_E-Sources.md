# Übergabe V236 → V237 E-Sources

Stand: 01.12.2026 · Chat V236 · Nächster Chat: **V237 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V237 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V236“**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf **neue** Kommentare (Stand V236: neueste Kommentare vom 29.11., alle verarbeitet). Kennungen wie in V234 (`grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sort -u` – 28 Docs, V235/V236 ohne neues Doc). Abfrage je Doc `container {kind: project, id: <UUID>}`, `object: "utterance"`, **ohne `payload`**; parallel in Blöcken zu 9.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V237: NF-04 Schritt 3 abschließen** (Doc V231). Fertig englisch: **67 Gruppen** in `lang.test.ts` › `done`; neu in V236: STAGE, ARRANGE, PORTAL_HEAD (neu), LAUNCHER (neu), STACK_BAR (neu), FOOT, SHEET, DRAFT, DUE, TAG, STAR, NOTES_LAYOUT, TASK_LAYOUT, DESK_LAYOUT, CASE, AUDIO, NOTE_DOCS, COCKPIT, VOICE, INK. **Weiter:** feste Texte im Cockpit `Overview.tsx` (Radar, Slot-Liste, Ansagen – erst scannen), `Search.tsx` (Treffer-Zeilen: „Library → … aktives Portal“, „Lässt sich nicht einbetten – öffnet außerhalb (Launcher)“, nutzt `HOW_NAME`/`HOW_IN`), `windows.ts` („Leerer Desk“), dann **DOC 176**, **KIT 175**, **Rest TERMS 109** (TERMS ist kein Objekt mit Untergruppen? erst ansehen). Lücken zählen: `cp $HOME/miss.js $HOME/vt2/out/ && cd $HOME/vt2/out && NODE_PATH=$HOME/vt2/node_modules node miss.js DOC_TEXT KIT_TEXT TERMS` (Skript in `V233_Uebergabe_E-Sources.md`; `run.sh` vorher einmal laufen lassen). Feste Texte finden: `grep -nE` auf Strings mit Leerzeichen/Umlaut in `'…'`, `` `…` ``, `"…"`, JSX-Text `>…<` und Text auf eigener Zeile; `title=`/`aria-label=`/`placeholder=`. **Feste Texte wandern nach `terms.ts` (deutscher Wortlaut unverändert), dann Englisch in `terms.en.ts`; fertige Gruppen in `lang.test.ts` unter `done`.** Vor dem Anlegen einer EN-Gruppe `grep -n "^  <GRUPPE>" terms.en.ts` (Teilblöcke ersetzen statt doppeln – V236: INK_TEXT ersetzt). Neue EN-Gruppen stehen vor `  /** V236 (NF-04): Main Stage. */`. **Selektoren:** vor dem Übersetzen eines `aria-label`/`title` prüfen, ob es gesucht wird: `grep -rnE "\[(aria-label|title)[*^]?=" src` – Stand V236 nur noch `App.tsx` `[aria-label^="Neuen Slot anlegen"]` (vor dem Übersetzen umstellen). Danach Schritt 4 (Project Desk) und 5 (Hilfe, Touren, Glossar, Datum/Wochentag an der Uhr – „Dienstag, 1. Dezember“ im EN-Aria-Label noch deutsch, `placeText`/`arrangeText` in `focus.ts`).
>
> **Bei jeder neuen oder geänderten Funktion mitpflegen** (seit V234): Erklär-Katalog `explain.ts` + `EXPLAIN_TEXT.items` (DE **und** EN), feste Plätze statt Springen, Kopfleisten-Knöpfe Neumorph, „Projekt-Filter“ statt „Inside“.
>
> Sonst wie V235: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage; `?lang=en|de` zum Prüfen). Im eingebauten Browser ist das Fenster schmal – für Kopfleisten-Räder `page.setViewportSize({width: 1700, height: 950})`, danach `null`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und in `gpm.test.ts` Z. 761 die Zahl nachziehen, falls neue F-Punkte dazukamen; Handbuch mitführen; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Accessibility mitdenken. Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17 – in einer neuen VM: `cd $HOME && sed -n 11,17p mnt/Projects/e-sources/docs/uebergaben/V157_Uebergabe_E-Sources.md > setup.sh && bash setup.sh`, dann `miss.js` aus V233 anlegen; `run.sh` aus `web/` starten, dauert ~2 min). Tests V236: **1268** grün (**91** `*.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V236 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort und ohne Kommentare; alle übrigen 27 Docs ohne neue Kommentare (neueste vom 29.11.).
2. **Selektoren sprachunabhängig:** Adresszeile `input[data-address]` (App.tsx, tour.ts 76/799), Menü ⋮ des Portals `.win__options > button` (`wrapClass="win__options"`; App.tsx, tour.ts 489/623), Launcher-Knopf `.toolbar .tb-launcher` (tour.ts).
3. **Portal-Rest englisch:** neue Gruppe `PORTAL_HEAD_TEXT` mit allen festen Texten aus `PanelFrame.tsx` (Kopf, Größen – `SIZE_PRESETS` jetzt mit `key`, Menü ⋮, Verschieben-Liste, Tabs, Ersatzanzeige, Hinweise), `STACK_BAR_TEXT` (StackBar.tsx), `LAUNCHER_TEXT` (Launcher.tsx; `HOW_NAME`/`HOW_IN` verweisen darauf), STAGE_TEXT, ARRANGE_TEXT (Ansage beim Ziehen im Cockpit jetzt aus ganzen Sätzen statt `sideAt`/`sideEdge`).
4. **Weiter englisch:** FOOT, SHEET, DRAFT, DUE, TAG, STAR, NOTES_LAYOUT, TASK_LAYOUT (englische Fassung wie im Deutschen aus NOTES abgeleitet, `tasksEn`), DESK_LAYOUT (mit Cockpit „Library“), CASE, AUDIO, NOTE_DOCS, COCKPIT, VOICE, INK. Kleine Reste: `DIALOG_TEXT.closeEsc/closeOf`, `CASE_TEXT.spaceLabel/casesIn`, „Ohne Kategorie“ im Cockpit über `CATEGORY_TEXT.none`.
5. Handbuch Kap. 11 + Änderungsverzeichnis V236, Lastenheft NF-04 und „Gebaut V236“, APP_VERSION V236, Live-Projekt V236 (226 F-Punkte, 178 fertig, 18 teilweise, 26 offen), `gpm.test.ts` unverändert (keine neuen F-Punkte).
6. Kein Browser-Test in V236 (Regel: getestet wird, wenn alles steht) – beim nächsten Browser-Durchgang `?test=voll&lang=en` prüfen: Portal-Kopf, Menü ⋮, Stack, Launcher, Cockpit „Layouts“.

## Offen

- **V237:** NF-04 Schritt 3 abschließen (Overview.tsx, Search.tsx, windows.ts, DOC, KIT, TERMS), dann Schritte 4–5 aus Doc V231.
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü, New › Doc).
- Beobachtet in V235: Rad „New – Inhalt“ stand auf „Doc“, Enter öffnete die Seite „Task“ (nach Pfeiltasten) – prüfen.
- F-258 später möglich: Vorlagen (Brief, Kostenliste), Ablage in iCloud.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V235, ab 07.12.)

- Auf English: Portal-Kopf (Close portal, Back/Forward, Reload, Home page, Adresszeile „Address or search term …“), Menü ⋮ (Move portal …, Rename, Show ruler …), Größen-Menü (½ width …), Tabs, Stack (▲/▼, „Stack · 3 portals“), Ersatzanzeige einer gesperrten Seite, Main Stage („Main Stage …“), Launcher ganz, Home-Knopf im Pad, Aufgaben-Sheet, Entwurf speichern/verwerfen, Tags, Stern, Cockpit „Layouts“ (Desk-, Notizen-, Aufgaben-Layouts, Spaces und Cases), Sprachnotiz, Handschrift.
- Tour „Einführung“ auf beiden Sprachen: Schritt „Adresse“ und „Kategorie und Farben“ zeigen auf die richtigen Stellen; Schritt „Launcher“ auf den Knopf in der Kopfleiste.
- Auf Deutsch: alles genau wie vorher (auch die Ansage beim Ziehen im Cockpit „→ links an „…“ einsetzen“).

## Commit-Text V236 (e-sources)

**Summary:** `V236: NF-04 Portal, Launcher, Sheets, Layouts, Cases, Sprachnotiz und Handschrift englisch`

**Description:**
```
- NF-04: Portal-Kopf, Menü ⋮, Tabs, Stack und Ersatzanzeige englisch – feste Texte aus PanelFrame.tsx/StackBar.tsx nach terms.ts (PORTAL_HEAD_TEXT, STACK_BAR_TEXT), deutscher Wortlaut unverändert
- NF-04: Launcher englisch (LAUNCHER_TEXT; HOW_NAME/HOW_IN zeigen darauf), Main Stage, Anordnen (Ansage beim Ziehen als ganze Sätze)
- NF-04 englisch außerdem: Home-Knopf im Pad, Aufgaben-Sheets, Entwurf, Fälligkeit, Tags, Stern, Desk-/Notizen-/Aufgaben-Layouts, Spaces und Cases, Ton, Dokumente an der Notiz, Cockpit-Slots, Sprachnotiz, Handschrift – 67 Gruppen ohne Lücken
- Selektoren sprachunabhängig: Adresszeile (data-address), Menü ⋮ (.win__options), Launcher-Knopf (.tb-launcher)
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare)
- Tests: 1268 grün (91 Dateien), tsc sauber
- Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V236“, APP_VERSION V236, Live-Projekt V236, Übergabe V236

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4MrhN9tbAjVd6Kx3t
```
