# Übergabe V210 → V211 E-Sources

Stand: 30.11.2026 · Chat V210 · Nächster Chat: **V211 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V211 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V210“**, **„Gebaut V209“**, **F-200**, **F-64**, **F-207** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, **neu Doc V210** unten – nur auf neue Kommentare prüfen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V211:** offene ◐-Punkte aus dem Lastenheft (`grep "\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), zuerst **F-64 Rest** (Tour-Schritt „Gruppen“, „Aus“ lässt die Gruppe den Desk füllen), dann weitere kleine Punkte; Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Neue Wünsche von Enrico gehen vor. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12. **Enrico arbeitet jetzt zusätzlich an einem 27"- und einem 49"-Monitor** (alle Anzeigegrößen verfügbar).

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V210: **1109** grün (**71** `*.test.ts`). `npx tsc --noEmit -p .` sauber (auch `vite.config.ts`).

**Docs:** K14–V209 ohne neue Kommentare. **Neu Doc V210 „E-Sources – Entwickler-Modus Stufe 2: Untersuchen (F-200), V210“** https://claude.ai/artifact/AeRA61bfQSkhRqgnpEYUHg (Doc-Slug `4e1ba78d-6c0c-4afd-9264-603f80d56e5b`, Tab `027df3f5-ebb3`, Body-Knoten `e5c8f01a-a229`; Query: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, `payload {under: {object: node, id: <Body-Knoten>}}`) – entschieden (Enrico 14:39: „Wir arbeiten vorerst nach deinem Vorschlag.“), U1–U9 „Vorschlag ✓“. In `docs/Arbeitspakete` liegen **59** Entscheidungs-PDFs (neu `V210_Untersuchen.pdf`).

**Browser-Hinweise V210 (zusätzlich zu V198–V209):**
- Im Testmodus liegen im Source Desk zwei Pads über den Portalen – `section.pad` per `evaluate` schließen (`button[aria-label="Pad schließen"]`.click()), Playwright-Klick scheitert am überdeckenden Pad.
- Entwickler-Modus: Portal-Namen anklicken, dann Suche „Entwickler-Modus“ + Enter. Untersuchen: `Alt+Shift+i`.
- Testseite vom selben Ursprung: `iframe.srcdoc = '<!DOCTYPE html>…'` am sichtbaren `iframe.win__frame` im `section.win--dev` (alle Testportale zeigen Wikipedia = fremd).
- Klick in die Seite: `tab.click(x, y)` in Screenshot-Pixeln (Faktor Screenshotbreite / innerWidth).
- Rad „View“: `getByRole('slider', { name: 'View', exact: true })` (sonst trifft es auch „Was die View „Solo“ zeigt“).

## Technik V210

- **F-200 Untersuchen:** `workspace/inspect.ts` (+ `inspect.test.ts`): `INSPECT_VIEWS`, `INSPECT_W`, `clampInspectW`, `originOf`, `sameOrigin`, `previewUrl` (localhost:<Port> → `/vorschau/<Port>/…`, nicht 2910), `previewTarget`, `nodeLabel`, `treeRows`, `treeKey` (WAI-ARIA-Baum), `ancestorsOf`, `parseColor`, `over`, `luminance`, `contrastRatio`, `isLargeText`, `contrastGrade`, `effectiveBackground`, `rgbText`, `boxModel`, `STYLE_KEYS`, `styleRows`, `sourceLines`, `fmtValue`, `pushEntry` (max 300), `consoleCounts`. `DevView.inspect`/`inspectW` (`parseDevView` prüft), `setDevView` (`inspect: null` schließt), Aktion `devView` mit `inspect`/`inspectW`. `components/Inspector.tsx`: `<aside class="insp">` in `.win__row` nach `.win__main`; Konsole über `hookConsole` (WeakMap je Fenster, Merker `__esInspectHooked`, schreibt nur mit), Rahmen `.insp__mark` (fixed, aus `screenRect`), Element wählen hört mit `capture` auf mouseover/click/keydown der Seite. `KeptFrame.keptFrameOf(id)`. `DevBar`: Props `inspect`, `onInspect`, Knopf `.devbar__inspect`. App: Alt/⌥+Umschalt+I (`KeyI`), HelpRun `devInspect`. Texte `INSPECT_TEXT`; Hilfe `devInspect`; Tour `dev` Schritt `inspect` zeigt auf `.devbar__inspect`. `vite.config.ts`: Plugin `e-sources-vorschau` (Middleware mit `node:http`, `@ts-ignore` weil `@types/node` fehlt). Geräte `wqhd`, `uhd`, `ultrawide` in `DEV_DEVICES`.
- **Pad als Main Stage:** `noteTree.ts` `PAD_STAGE_SHARE`, `isPadStage`, `padOnStage`; Pad-Prop `stageBtn { on, toggle(at) }`, Knopf `.pad__stage` (Icon `spotlight`) vor `.pad__full`; App `togglePadStage` merkt die vorige Anordnung in `padStageBack` (nur im Speicher; sonst „Gleich verteilen“). Texte `PAD_STAGE_TEXT`.
- **„Zeigt …“:** in `<span class="tb-viewgroup">` vor dem View-Rad; `soloSpace` hält den Platz im Note/Task Desk frei (`.tb-solobox--space`, `visibility: hidden`), Rad fest 11,5 em breit.
- `APP_VERSION = 'V210'`; Live-Projekt V210 (218 F-Punkte, 169 fertig, 18 teilweise, 27 offen).

## Was in V210 passiert ist

1. Docs K14–V209 ohne neue Kommentare; Tests 1093 grün.
2. F-200 Stufe 2: geklärt, was im Browser geht (Same-Origin), Entscheidungs-Doc V210, Enrico: Vorschläge übernehmen; Untersuchen-Slot gebaut (+16 Tests) und im Browser geprüft.
3. Enrico 14:46/14:51: „Zeigt …“ ließ das View-Rad springen – erst vor das View-Rad gesetzt, dann Platz fest reserviert (geprüft: View-Rad bleibt bei x = 571).
4. Enrico 14:52: Main-Stage-Knopf an den Pads fehlte – Rückfrage, Antwort „Pad wird Main Stage“; gebaut und geprüft.
5. Neue Geräte WQHD, 4K, Ultrawide (Enrico hat jetzt 27" und 49").
6. Lastenheft, Handbuch (Kap. 2, 5, 12, Zeile V210), Hilfe, Tour, `APP_VERSION`, Live-Projekt V210.

## Offen

- F-200: Brücken-Skript (Option C, U6) nach der Testphase zusammen mit der Erweiterung (F-198); fremde Seiten erst mit Erweiterung/Desktop-App. Umleitung `/vorschau/`: Pfade mit „/“ am Anfang zeigen auf E-Sources – bei Bedarf später umschreiben.
- Pad als Main Stage: die vorige Anordnung lebt nur im Speicher (nach Neuladen „Gleich verteilen“); im Task Desk mit gesetzter Main Stage (Portal/Dokument/Notiz) rückt diese mit nach rechts – prüfen, ob das so gewollt ist.
- F-64 Rest: „Aus“ lässt den Platz frei; volle Rahmenfarbe je Gruppe mit F-63; Tour-Schritt für Gruppen fehlt.
- F-209 Rest: Schnittstellen mit Konten später, Prüfung mit echten Dateien ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205); `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V209, ab 07.12.)

- **Untersuchen an einer eigenen Seite:** Portal mit einer Seite unter schulzenrico.github.io (online) bzw. deiner Seite lokal (z. B. localhost:4000 → im Slot „Über Umleitung laden“) → Entwickler-Modus → „Untersuchen“ oder Alt/⌥+Umschalt+I: Baum, „Element wählen“ (grüner Rahmen mit Maßen), Stile mit Kontrast, Quelltext-Suche und Kopieren, Konsole.
- **Fremde Seite:** Slot zeigt „Diese Seite lässt sich hier nicht untersuchen“ mit „Eigener Tab“.
- **Tastatur:** Baum mit Pfeilen, Enter wählt; Kante mit Pfeil links/rechts; Esc schließt, Fokus auf „Untersuchen“.
- **Große Geräte:** Gerät „WQHD (27")“, „4K UHD“, „Ultrawide (49")“ – auf deinen neuen Monitoren gegenprüfen.
- **Pad als Main Stage:** Scheinwerfer im Pad-Kopf (Note Desk und Task Desk) → Pad links groß; nochmal → wie vorher.
- **„Zeigt …“:** View „Solo“ im Note Desk und Task Desk – View-Rad bleibt an seiner Stelle, „Zeigt …“ steht davor.

## Commit-Text V210 (e-sources)

**Summary:** `V210: Untersuchen-Slot im Entwickler-Modus (F-200), Pad als Main Stage, „Zeigt …“ fest vor dem View-Rad`

**Description:**
```
- F-200 Stufe 2 komplett (Doc V210, Option B): Untersuchen-Slot rechts neben der Seite – Elemente (Baum, Element wählen mit Rahmen und Maßen, Suche), Stile (Box-Modell, berechnete Stile, Kontrast nach WCAG), Quelltext (Suche, Kopieren), Konsole; nur lesend; Alt/⌥+Umschalt+I; Hinweis am Ort bei fremden Seiten mit „Eigener Tab“; Umleitung /vorschau/<Port>/ im Dev-Server für eigene lokale Seiten
- Geräte WQHD (27"), 4K UHD und Ultrawide (49") im Entwickler-Modus
- Pad als Main Stage: Scheinwerfer im Pad-Kopf (Note Desk und Task Desk), zurück stellt die Anordnung wieder her
- „Zeigt …“ steht vor dem View-Rad, Platz fest reserviert – das View-Rad springt beim Wechsel auf Solo nicht mehr
- Hilfe „Untersuchen“, Tour „Entwickler-Modus“, Handbuch Kap. 2, 5, 12; Lastenheft „Gebaut V210“, F-200 ✓
- APP_VERSION V210, Live-Projekt V210, Tests 1109 (71 Dateien, neu inspect.test.ts), Entscheidungs-PDF V210, Übergabe V210

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3Ya6aFRQqpUPEBueR
```
