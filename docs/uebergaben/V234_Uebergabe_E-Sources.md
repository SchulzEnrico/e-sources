# Übergabe V234 → V235 E-Sources

Stand: 01.12.2026 · Chat V234 · Nächster Chat: **V235 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V235 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V234“**, **„Gebaut V233“**, **F-255**, **F-256**, **F-257**, **F-253**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen – in V234 ausgefallen:** zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare. Kennungen: `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_* | sed 's#artifact/##' | sort -u` (jetzt mit den drei Docs aus V234); Abfrage je Doc `container {kind: project, id: <Kennung>}`, `object: "utterance"`, **ohne `payload`**; Abfragen parallel in Blöcken.
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V235: NF-04 Schritt 3 weiter** (Doc V231) – unverändert aus V233: Desks, Notizen, Library. Fertig englisch: PAD, NOTE, DOCK, PAD_STAGE; neu V234 zusätzlich **EXPLAIN_TEXT** (nur Streifen und Tour-Rahmen – `items` mit den 46 Erklärungen noch deutsch, gleich mit übersetzen) und `DESK_PROJECT_TEXT` (ohne „Inside“). **PORTAL_SHOW_TEXT hat neue Felder** (`pickLabel`, `pickPageHint`, `pickNone`, `viewNone`, `goPage`). Lücken zählen: `cp $HOME/miss.js $HOME/vt2/out/ && cd $HOME/vt2/out && NODE_PATH=$HOME/vt2/node_modules node miss.js FOOT_TEXT LIB_TEXT …` (Skript in `V233_Uebergabe_E-Sources.md`; `run.sh` vorher einmal laufen lassen). Reihenfolge wie in V233: Library → Portal (PORTAL_SHOW zuerst) → FOOT, SHEET, DRAFT, DUE, TAG, STAR → Layouts → INK, VOICE, AUDIO, NOTE_DOCS, DOC, KIT, Rest TERMS. **Feste Texte in Komponenten wandern nach `terms.ts` (deutscher Wortlaut unverändert), dann Englisch in `terms.en.ts`; fertige Gruppen in `lang.test.ts` unter `done` eintragen.** Danach Schritt 4 (Project Desk) und 5 (Hilfe, Touren, Glossar, Datum/Wochentag an der Uhr, `placeText`/`arrangeText` in `focus.ts`). Regeln beim Übersetzen (aria-label-Suche, Datenwerte, Importe, jede EN-Gruppe ein Objekt, frischer Tab auf `pageErrors()`) wie in `V233_Uebergabe_E-Sources.md`.
>
> **Neu seit V234 – bei jeder neuen oder geänderten Funktion mitpflegen:** (1) **Erklär-Katalog** `web/src/workspace/explain.ts` (Selektor, `affects`-Ziele, Hilfe, Tour) + Texte `EXPLAIN_TEXT.items` in `terms.ts` – der Test `explain.test.ts` prüft Texte, Ziele, Hilfe-Ids. (2) **Feste Plätze statt Springen:** Bedienteile, die je nach Rad-Stellung erscheinen/verschwinden, stehen immer da (ausgegraut, „–“) – Muster `PortalPick` (`.ppick__bar--fixed`) und `DeskProjectBar`. (3) **Kopfleisten-Knöpfe** sind echtes Neumorph in Leistenfarbe (Regelblock am Ende von `App.css`, Selektor `:root[data-theme] .toolbar.toolbar.toolbar button:not(…)`); Räder behalten den Glasknopf. (4) Begriff **„Inside“ gibt es nicht mehr** – überall „Projekt-Filter“ (in der Hilfe-Suche bleibt „Inside“ als Suchwort).
>
> Sonst wie V233: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Englisch-Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll` bzw. `?test=slot`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**) und danach in `gpm.test.ts` die Zahl der F-Punkte nachziehen, falls neue dazukamen; Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Lange Texte in `device_bash` in Teilen schreiben. Tastenkürzel im Browser-Test: `Alt+Minus` kennt das Werkzeug nicht – Ereignis per `page.evaluate` (`new KeyboardEvent('keydown', { code: 'Minus', altKey: true })`) schicken.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V234: **1265** grün (**90** `*.test.ts`, neu `explain.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V234 geschah

1. Startnachricht war versehentlich der Commit-Text V233 – V233 war schon committet und gepusht (`8317a1e`). Docs **nicht** geprüft (nachholen).
2. **Kopfleiste (Wünsche 13:36–13:49):** Uhr-Abschnitt mit gleichmäßigem Rand (5 px, Ecken parallel zu den Tafeln), Zifferblätter mit Neumorph-Schatten, Uhr als Mulde in Leistenfarbe; alle Knöpfe außer Rädern echtes Neumorph in Leistenfarbe mit Wölbung, gedrückt konkav, kräftiger Hover; Räder mit weichem Neumorph-Schein.
3. **F-255 Projekt-Filter** (Doc „V234 – Knopf „Projekt …“ (Inside)“, PJ1–PJ6): Chip „Alle Projekte ▾“ / „Nur <Name> ▾“ mit ×, Liste gleich beim Klick, „Importieren …“ in der Projektliste neben „+ Projekt“, „Inside“ überall ersetzt; Tour „Projekte“ mit Schritten „Projekt-Filter“ und neu „Projekt importieren“.
4. **F-256 Erklär-Modus** (Doc „V234 – F-256 Erklär-Modus“, EM1–EM6): Zahnrad › Touren › „Erklären durch Anklicken“ oder Alt/⌥+?; Klick erklärt statt auszulösen (Was ist das · Was tut es · Worauf wirkt es · Mehr dazu/Hilfe öffnen); 46 Einträge (Kopfleiste, Projektliste, Pad-/Portal-Kopf, leerer Tab); Streifen rot, durchsichtig, Bildschirmmitte; Tooltips schweigen im Modus; Einführungstour endet mit dem Schritt und „Jetzt ausprobieren“.
5. **F-257 Leerer Tab** (Doc „V234 – Leerer Tab: Rad „Zeigen“ ohne Springen“, ZT1–ZT5): fester Kasten, im Browser pixelgleich in allen vier Stellungen; Projekt-Umschalter im Project Desk mit festen Plätzen.
6. Nebenbei: Rad „Überschrift“ im Pad wie die Räder der Kopfleiste; Timer-Fortschritt als Quecksilbersäule.
7. Portfolio „Aktuell“ DE/EN auf Stand V234 – von Enrico committet.
8. Handbuch (Kap. 2, 7.2, 7.3, 10, Änderungsverzeichnis V234), Lastenheft F-255–F-257 und „Gebaut V234“, Hilfe `explainMode`, APP_VERSION V234, Live-Projekt V234 (225 F-Punkte, 177 fertig, 18 teilweise, 26 offen).

## Docs aus V234

- Knopf „Projekt …“ (Inside): https://claude.ai/artifact/BCh8yrmyFhfsCdEauwqUJn – `529d4dc1-e0d8-4406-8a24-fd0d3adb64f3` (PDF `V234_Projekt-Knopf_Inside.pdf`)
- F-256 Erklär-Modus: https://claude.ai/artifact/6Nyzkhcpr2A6cMWhR7UEcK – `2b8f6ff6-1082-404f-bcc4-1288d12142ec` (PDF `V234_F-256_Erklaer-Modus.pdf`)
- Leerer Tab: https://claude.ai/artifact/CFk9frhU1yUwwkziANKEBp – `5b2387a4-702d-4e0a-80ba-9d62608146c7` (PDF `V234_Leerer-Tab_Zeigen.pdf`)
- `docs/Arbeitspakete/_to_delete/V234_Arbeitsweise-Rad.pdf` (falsches Doc, Löschen war gesperrt) – Enrico kann den Ordner löschen.

## Offen

- **V235:** Docs prüfen (V234 ausgefallen), dann NF-04 Schritt 3 weiter inkl. `EXPLAIN_TEXT.items`, dann Schritte 4–5 aus Doc V231.
- Erklär-Katalog Bereich für Bereich erweitern (Cockpit, Notizen-Inhalt, Kanban, Project-Desk-Ansichten, Zahnrad-Menü).
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V233, ab 07.12.)

- Kopfleiste: Knöpfe gewölbt in Leistenfarbe, Hover deutlich (Akzentring, 1 px höher); Uhr als Mulde; Timer-Balken als Quecksilber (läuft ein Timer, wandert ein Reflex; Pause matt).
- Projekt-Filter: Chip anklicken → Liste; Projekt wählen → „Nur …“ mit Rand; × hebt auf, „Rückgängig“ am Chip; „Importieren …“ neben „+ Projekt“.
- Erklär-Modus: Alt/⌥+? (bzw. Zahnrad › Touren); Maus über Knöpfe → Rahmen + Schild; Klick → Mini-Tour; „Hilfe öffnen“; Tab + Enter; Esc beendet; auf dem iPad: erster Tipp Schild, zweiter erklärt. Einführungstour (Zahnrad › Touren › Tour starten) bis zum Ende → „Jetzt ausprobieren“.
- Leerer Tab: Rad „Zeigen“ drehen – nichts verrutscht; „–“ in leeren Plätzen; rechts immer Stapeln · Portal schließen. Project Desk mit Projekt-Filter: Rad „Projekt“ drehen – Knöpfe bleiben stehen.
- Pad mit Notiz: Rad „Überschrift“ sieht aus wie die Räder oben.
