# Übergabe V217 → V218 E-Sources

Stand: 30.11.2026 · Chat V217 · Nächster Chat: **V218 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V218 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V217“**, **„Gebaut V216“**, **F-63**, **F-104** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…`, Doc V209 wie in `V209_…`, Doc V210 wie in `V210_…`, Doc V211 wie in `V211_…`/`V212_…`, Doc V215 wie in `V215_…`/`V216_…`). **Zuerst alle Docs nur auf neue Kommentare prüfen** (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; bei K14–V169 ist die Id der Link-Slug). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V218:** weitere offene ◐-Punkte (`grep "\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`) nach Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Fast alle ◐ warten nur noch auf Enricos Prüfung ab 07.12.; echte Bau-Reste: F-104 (Scrum-Termine einzeln verschieben, „Sprint-Stories hierher holen …“ im persönlichen Board), F-116 (Feierabend-Schalter, Vorlagen – vorher Entscheidungs-Doc), F-189 Touch-Geräte. F-200 Brücken-Skript erst nach der Testphase, F-209 Rest ab 07.12. Neue Wünsche von Enrico gehen vor. Funktion vor Design. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help` aufrufen – das Skript schreibt sofort**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 Anteil im Heimat-Desk als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests **im Vordergrund** (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; alle 73 Dateien passen in einen Aufruf). Der Test-Ersatz kennt `expect(...).not.toHaveProperty` nicht – stattdessen `expect('x' in o).toBe(false)`. Tests V217: **1145** grün (**73** `*.test.ts`). `npx tsc --noEmit -p .` sauber (~100 s, `timeout_ms: 180000`).

**Docs:** K14–V215 ohne neue Kommentare (geprüft 30.11. ~20:00). In `docs/Arbeitspakete` liegen weiter **61** Entscheidungs-PDFs.

**Browser-Hinweise (zusätzlich zu V198–V216):**
- Der Testmodus startet im Note Desk. Rad „Arbeitsweise dieses Desks“: Notes · Tasks · Projects · Sources (`End` = Sources). Die Räder melden `aria-valuetext` sofort, die App schaltet erst nach dem Ausrollen (~0,5–1 s) – auf das Ergebnis warten, nicht auf das Rad.
- Portal-Optionen: erst „Portal-Kopf: n weitere Elemente“ aufklappen, dann `getByRole('button',{name:'Portal-Optionen'}).filter({visible:true}).first()`. Öffnet „Gruppen verwalten …“ das Cockpit „Layouts“, schließt Esc es wieder.
- Scrum im Testmodus: Projects › „Live-Projekt E-Sources“ › Rad „Ansicht des gewählten Projekts“ `End` = Backlog › „+ Sprint anlegen“ › erste Auswahlliste „Sprint 1 (geplant)“ › „Sprint starten“ › „Sprint-Bericht“.
- Zeichnen in der Unterschrift: `tab.drag(x1,y1,x2,y2)` in Bildpunkten des Screenshots (bei 1440 × 900 ist der Screenshot 1389 × 868).

## Technik V217

- **F-63 Gruppenfarbe als Rahmen:** `PortalGroup.frame?: true` (`types.ts`), `editGroup(…, { frame })`, `groupFrameOf(ws, desk, panel)` → `{ color, name }` (hervorgehobene Gruppe vor der ersten), `parseDeskGroups` übernimmt nur `frame === true`. `tint.ts`: `TintFrom` + `'group'`, `shownTint(panel, slot, category, groupFrame?)` – Rahmen Portal → Gruppe → Slot → Kategorie → Desk, Akzent unverändert. App: `Grp.groupFrameOf(ws, meta.win ?? '', meta.id)` an `shownTint` und an `Colors` (`groupFrame`), dort Erbe „Wie Gruppe „…““ (`TINT_TEXT.likeGroup`). `PortalGroups.tsx`: Rad „Farbe als“ (`ModeWheel`, Streifen · Rahmen) je Zeile, Meldung am Ort (`GROUP_TEXT.showsSet`). CSS `.pgroups__show`.
- **F-104 Unterschrift 12.2/12.3:** `Sprint.inkPo`/`inkSm`, `sprints.ts` `SPRINT_SIGN` (Form-Id → Schlüssel, Rolle, Beschriftung), `setSprintInk`, `parseSprints` lädt beide. `formKit.ts`: Op `ink` mit `inkPo`/`inkSm`, `setSignInk` für `sprints`, `cellValue` liefert die Tinte. `ink.ts` `inkRefs` schützt die Sprint-Tinten vor dem Aufräumen. `gpmReport.ts` `reportSigns` (Name aus der Rolle, Datum = Abschluss bzw. Ende) und `reportInkRefs`. `gpmFigures.ts` `sprintReportSvg`/`retroSvg` mit `inks` (Retro jetzt „Unterschrift Scrum Master“). `ProjectForms.tsx` `releaseRow` für `sprints` (ein Unterzeichner, ohne Datumsfeld).
- Hilfe `portalGroups`, `colors`, `scrumBacklog`; `TINT_TEXT.intro`. `APP_VERSION = 'V217'`; Live-Projekt V217 (218 F-Punkte, 171 fertig, 17 teilweise, 26 offen).
- Tests: `groups.test.ts` +1, `sprints.test.ts` +1.

## Was in V217 passiert ist

1. Docs K14–V215: keine neuen Kommentare.
2. F-63 gebaut (Gruppenfarbe als voller Rahmen) und im Browser geprüft.
3. F-104: Unterschrift als Tinte im Sprint-Bericht und in der Retrospektive, im Browser unterschrieben.
4. Tests 1145 grün, tsc sauber; Hilfe, Handbuch Kap. 2, 7, Änderungsverzeichnis; Lastenheft F-63 ✓, F-64-Vermerk, F-104, „Gebaut V217“; Live-Projekt.

## Offen

- **F-63:** Akzentfarbe je Gruppe nur bei Bedarf.
- **F-104:** Persönliches Board ohne „Sprint-Stories hierher holen …“; Scrum-Termine nicht einzeln verschiebbar; Option C (MSPDI-Werteliste) nur nach den Prüfdateien.
- F-200 Brücken-Skript nach der Testphase; F-209 Rest ab 07.12.
- **F-207 Anteil im Heimat-Desk:** Entscheidungs-Doc nach dem 04.12. **Nach 04.12.:** iCloud-Ablage und Desktop-App.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205), `V215_MSPDI_Sprint.md`; `Sprint.jira.csv` in den Downloads des eingebauten Browsers.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V216, ab 07.12.)

- **Gruppenfarbe als Rahmen:** Source Desk › Portal ⋮ › „Zu Gruppe …“ › „+ Neue Gruppe mit diesem Portal“ › „Gruppen verwalten …“ › Rad „Farbe als“ auf „Rahmen“ → alle Portale der Gruppe haben einen Rahmen in der Gruppenfarbe, Meldung steht in der Zeile. Farbe der Gruppe ändern → Rahmen folgt. Zurück auf „Streifen“ → nur der Streifen im Kopf.
- **Vorrang:** Portal mit eigener Rahmenfarbe behält sie; Slot-Farbe tritt hinter die Gruppe zurück. Portal in zwei Gruppen mit Rahmen: Rad „Gruppe“ auf die zweite → deren Farbe.
- **Dialog „Farben“** eines Gruppen-Portals: beim Rahmen steht „Wie Gruppe „…““.
- **Sprint-Bericht (12.2):** unten „Freigabe“ › „Unterschreiben“ → Tinte steht im Formular und oben im Blatt über „Unterschrift Product Owner“; Papierkorb entfernt sie, Rückgängig an der Meldung. **Retrospektive (12.3)** ebenso mit „Unterschrift Scrum Master“. Im Bericht/PDF erscheint die Tinte; mit Person in der Rolle PO/SM steht der Name darunter.
- **Bildschirmleser:** Rad „Farbe als“ wird mit Gruppennamen angesagt; Meldungen am Ort vollständig.

## Commit-Text V217 (e-sources)

**Summary:** `V217: Gruppenfarbe als voller Rahmen (F-63), Unterschrift als Tinte im Sprint-Bericht und in der Retrospektive (F-104)`

**Description:**
```
- Portal-Gruppen: Rad „Farbe als“ Streifen · Rahmen je Gruppe in „Gruppen dieses Desks“ – bei „Rahmen“ bekommen alle Portale der Gruppe die Gruppenfarbe als vollen Rahmen (F-63, Rest aus F-64)
- Rahmen-Vorrang Portal → Gruppe → Slot → Kategorie → Desk; bei mehreren Gruppen gilt die hervorgehobene; Dialog „Farben“ zeigt „Wie Gruppe …“; Meldung am Ort
- Scrum: Unterschrift als Tinte im Sprint-Bericht 12.2 (Product Owner) und in der Retrospektive 12.3 (Scrum Master) – im Formular, im Blatt und im Bericht/PDF; Tinten vor dem Aufräumen geschützt (F-104)
- Hilfe „Portal-Gruppen“, „Farben“, „Scrum“; Handbuch Kap. 2, 7 und Änderungsverzeichnis; Lastenheft F-63 ✓, F-64, F-104, „Gebaut V217“
- Tests 1145 (73 Dateien, +2)
- APP_VERSION V217, Live-Projekt V217, Übergabe V217

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5uE7ov5mJH9kb31vM
```
