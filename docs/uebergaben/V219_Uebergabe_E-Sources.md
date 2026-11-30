# Übergabe V219 → V220 E-Sources

Stand: 30.11.2026 · Chat V219 · Nächster Chat: **V220 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V220 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V219“**, **„Gebaut V218“**, **F-251**, **F-116**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`, Doc V218 wie in `V218_…`). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Body `aff387b5-dd3a`, Fragen-Tabelle `my74djd3s3q.3350`; „io“ = alle Vorschläge übernehmen, Spalte „Antwort Enrico“ füllen, Doc nachziehen, PDF erneuern); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V220:** Neue Wünsche von Enrico gehen vor. Nach Rangfolge ist **kein ◐-Punkt ohne neue Entscheidung baubar** (ICB4 F-232/F-226/F-236: P1–P14 gebaut, nur Prüfung; F-230 Abgleich Option D war nicht gewählt → bräuchte ein Doc). Darum: (1) **große Monitore weiter (F-251)** – Rundgang bei 3440 und 5120 px durch Note Desk/Pads, Dialoge (Hilfe, Library, Spaces und Cases), Tour-Blasen, Projekt-Ansichten mit Beispielprojekt (Gantt, PSP, Kanban) bei „Ganze Breite“; (2) sonst Enrico fragen (Vorschläge in V219: Doc „Abgleich F-230“, Durchgang ICB4-Blätter gegen den Report, Englisch NF-04). F-116 erst nach dem 04.12. bauen. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 74 Dateien passen in einen Aufruf; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V219: **1151** grün (**74** `*.test.ts`). `npx tsc --noEmit -p .` sauber. Jeder neue Hilfe-Eintrag braucht ein Symbol in `icons.ts` `HELP_ICON` (Test F-183).

**Docs:** K14–V218 ohne neue Kommentare (geprüft 30.11. ~21:10); Doc V218 weiter **ohne Antwort**. In `docs/Arbeitspakete` liegen **62** Entscheidungs-PDFs.

**Browser-Hinweise (zusätzlich zu V198–V218):**
- Große Bildschirme: `tab.page.setViewportSize({width: 5120, height: 1440})`, am Ende `setViewportSize(null)`. Bilder mit `screenshot({scale: 0.3})`, Details mit `tab.zoom([...])`.
- Kopfleiste messen: `.tb-viewgroup > .mwheel` (letztes = View-Rad; `.tb-viewwheel` trifft auch das Rad „Zeigt“). Rad „Zeigt“ sichtbar: Arbeitsweise Notes (Testmodus hat 2 Pads), View-Rad durchdrehen.
- Nach Änderungen an `App.tsx` lädt der Testmodus neu (Arbeitsweise steht dann auf Tasks, View nicht mehr Solo).

## Technik V219

- **Kopfleiste ruhig (F-251, Enrico 21:15 „verspringen die Elemente“):** `.tb-viewgroup { position: relative }`, `.tb-viewgroup > .tb-solobox` absolut links außen (`right: calc(100% + 6px)`); statisch bei `.is-ovf-tight` oder `.tb-viewgroup--flow`. `App.tsx`: `viewGroupRef`, `soloFlow` (Messung im `requestAnimationFrame` nach dem Zeichnen: stößt das sichtbare Rad links an die Kinder von `.brand` (+ 8 px) → im Fluss; `resize` setzt zurück).
- **Inhaltsbreite (F-251):** `workspace/contentWidth.ts` (+ Test, 4): `ContentWidth` `auto|read|full`, `CONTENT_WIDTH_KEY = 'esource.contentWidth.v1'`, `parseContentWidth`, `contentMax`, `contentVars` (auto = `max(1600px, 62.5vw)`, Pads `max(1800px, 62.5vw)`). App setzt `--content-max`/`--pad-max` am `documentElement`; speichert **nicht** im Testmodus (`PROBE`); andere Fenster über `storage`-Ereignis. CSS: `.tdk`, `.projlayer .pj` → `var(--content-max, 1600px)`, `.workpad__body > .dc` → `var(--pad-max, 1800px)`, `.overview` (Cockpit) `margin-inline: auto; max-width: max(2544px, var(--content-max, 100%))`. `Design.tsx`: Props `width`, `onWidth`, Abschnitt „Inhaltsbreite“ (ModeWheel + `.design__widthnote`), „Zurücksetzen“ nimmt die Breite mit. Texte `WIDTH_TEXT`, Hilfe `contentWidth` (Symbol `ruler`).
- Handbuch Kap. 2 (Kopfleiste), Kap. 11 (Inhaltsbreite, Stand V219), Änderungsverzeichnis. Lastenheft F-251 neu (✓ V219), „Gebaut V219“. `APP_VERSION = 'V219'`; Live-Projekt V219 (219 F-Punkte, 172 fertig, 17 teilweise, 26 offen).

## Was in V219 passiert ist

1. Doc V218 ohne Antwort, Docs K14–V215 ohne neue Kommentare.
2. Rangfolge geprüft: kein ◐-Punkt ohne Entscheidung baubar – Enrico wählte „Große Monitore“.
3. Kopfleiste verspringt nicht mehr beim Wechsel der Arbeitsweise – gemessen 1440–5120 px.
4. Rad „Inhaltsbreite“ (Automatisch · Lesebreite · Ganze Breite), Cockpit auf 49" mittig.
5. Tests 1151 grün, tsc sauber, Konsole ohne Fehler; Hilfe, Handbuch, Lastenheft, Live-Projekt.

## Offen

- **F-251 weiter:** Rundgang 3440/5120 px durch die übrigen Bereiche (siehe Startanweisung).
- **F-116:** Antwort auf Doc V218, Bau nach dem 04.12.
- F-189 Touch-Geräte; F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.; F-207 Doc nach dem 04.12.; iCloud-Ablage und Desktop-App nach dem 04.12.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V218, ab 07.12.)

- **Kopfleiste ruhig:** Auf einem Desk mit Pads durch Notes · Tasks · Projects · Sources drehen – View-Rad, Suche und Knöpfe bleiben stehen. View auf „Solo“ mit 2+ Pads: Rad „Zeigt“ links daneben, liegt nie über „NewDesk“; Fenster schmaler ziehen → es rückt in die Reihe.
- **Inhaltsbreite (27"/49"):** Design anpassen › „Inhaltsbreite“: Automatisch (27" wie bisher, 49" deutlich breiter), Lesebreite, Ganze Breite – Task Desk, Projekt-Ansicht (Gantt!), Pad. „Zurücksetzen“ holt die vorige Breite zurück. Zweites Fenster offen → zieht mit. Cockpit auf 49" mittig.
- **Bildschirmleser:** Rad „Inhaltsbreite“ wird mit Wert und Hinweis angesagt, Wechsel wird angesagt.

## Commit-Text V219 (e-sources)

**Summary:** `V219: Kopfleiste verspringt nicht mehr beim Wechsel der Arbeitsweise, Inhaltsbreite für 27"- und 49"-Monitore (F-251)`

**Description:**
```
- Kopfleiste: Das Rad „Zeigt“ (Solo) hängt außen links am View-Rad statt Platz in der Reihe zu nehmen – die mittlere Gruppe bleibt in Notes, Tasks, Projects und Sources an derselben Stelle; ohne Platz links rückt es in die Reihe statt über „NewDesk“ zu liegen
- Design anpassen: neues Rad „Inhaltsbreite“ (Automatisch · Lesebreite · Ganze Breite, je Gerät) für Task Desk, Projekt-Ansicht und Pads – Automatisch bis 2560 px wie bisher, darüber 62,5 % der Fensterbreite (49": 3200 px); „Zurücksetzen“ nimmt die Breite mit; andere Fenster ziehen mit
- Cockpit über 2560 px mittig in der Inhaltsbreite
- Hilfe „Inhaltsbreite (großer Monitor)“, Handbuch Kap. 2 und 11, Änderungsverzeichnis; Lastenheft F-251, „Gebaut V219“
- Tests 1151 (74 Dateien, +4 contentWidth)
- APP_VERSION V219, Live-Projekt V219, Übergabe V219

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5prwC8AU3AyCRN7Dc
```
