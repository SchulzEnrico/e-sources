# Übergabe V203 → V204 E-Sources

Stand: 29.11.2026 · Chat V203 · Nächster Chat: **V204 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V204 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V203“**, **„Gebaut V202“**, **F-207** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_Uebergabe_E-Sources.md`, Doc V202 wie in `V202_Uebergabe_E-Sources.md` – nur auf neue Kommentare prüfen, in V203 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **F-207 ist fertig.** Die kleinen Offen-Punkte aus V192–V202 sind erledigt bzw. hängen an F-81 (Konten) oder sind „später“ (F-198, F-199). **Erstes Paket V204:** Enrico fragen, was vor Fr 04.12. noch Vorrang hat – Vorschlag: D3 Word/Excel (Formatieren, Formeln neu rechnen; Doc V188 W1/W23–W27) oder ein Durchgang „Gesamtkonzept Design + Accessibility“ (Tab-Reihenfolge, Fokusringe, Kontraste in allen Desks im Testmodus). Ist er nicht da: D3 beginnen (Funktion vor Design). Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V203: **1034** grün (**65** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V202 ohne neue Kommentare (V188 und V181/V183/V184/V171 haben nur alte, beantwortete Fäden). In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V203 ohne neues Doc).

**Browser-Hinweise V203 (zusätzlich zu V198–V202):**
- Im Testmodus haben Main Desk und Desk 2 je 10 Slots × 9 Portale. „Hierher holen“ geht trotzdem (11. Slot, `spec.max`).
- Ablauf für Stage-Prüfungen: erst `localStorage['esource.deskMode.v1']` sichern, `w2: 'desk'` setzen, `goto('http://localhost:2910/?test=voll')`; **dann** im Main Desk Scheinwerfer (`.win__stagebtn` per `evaluate(...click())` – liegt im Überlauf des Portal-Kopfs), zweimal klicken (setzen, Dialog), `.stagepop__all`, Dialog schließen; Desk-Wechsler `.tb-desk-switch button` › „Desk 2 (Test)“. Ein Neuladen verwirft die Stage (Testmodus speichert nichts). **Am Ende den alten Wert zurückschreiben** (in V203 erledigt – `w2` stand vorher nicht darin).
- Im Testkanal melden sich weiter veraltete Fenster als „Main Desk“ → Desk 2 zeigt die Leiste statt der Gast-Stage. Für „Hierher holen“ unter „Main Stage …“ der Gast-Stage vorher „Desks hier sammeln“ und bis 75 s warten.
- `tabs.create` druckt einen sehr großen Snapshot (90 Portale) – nur einmal öffnen, danach `evaluate` mit knappen Rückgaben.
- `evaluate`-Code ist JavaScript, kein TypeScript (`as` führt zu SyntaxError).

## Technik V203

- **`workspace/stageFetch.ts` (neu):** `stagePanels(ws, home, area, prefer?)` – Portale der Stage im Heimat-Desk (vorderstes zuerst) über `ws.layouts`. `fetchStage(ws, dest, prefer?)` → `{ ok, ws, undo, area, home, replaced?, count }` bzw. `{ ok: false, why: 'none' | 'full' }`: `moveToWindow` + `tryPlace(…, NEW_AREA, true)` (leerer Desk: ohne Platzieren), Slot-Namen zurück (`areaName` der Portale und Einträge in `areaNames` – `tryPlace` löst sie bei einer neuen Area), Blatt per `removeLeaf` + `addAtSide(share.side)` + `setLeafSize(share.f)` an dieselbe Seite, Stage im alten Desk weg (`restoreStage(…, undefined)`), hier `{ ...alteStage, area, allDesks: true, share }`. `restoreFetch(ws, undo)` stellt `panels`, `areaNames`, `layouts`, `windows`, `deskNotes` zurück.
- **Aktionen:** `stageFetch { setup, prefer }`, `stageFetchRestore { undo }` (useWorkspace.ts).
- **App:** `fetchGuestStage(at)` (vor `guestStageProps`): rechnet `SF.fetchStage` für Meldung/Undo, `dispatch`, Meldung am Ort (`STAGE_TEXT.fetched`/`fetchedReplaced`/`fetchFull`/`fetchNone`) mit „Rückgängig“; die Folgemeldung `fetchUndone` ohne Ort (bleibt an der Stelle der Meldung, weil der Knopf neu gezeichnet wird). Leiste `.guestbar`: Knopf „Hierher holen“ neben „Hinspringen“. `guestStageProps.onFetch`.
- **PanelFrame/StagePanel:** `stage.onFetch(at)`; StagePanel Prop `onFetch`, Knopf `.stagepop__fetch` unter „Auf allen Desks“, nur bei Gast (`all.from`).
- **Kategorie-Frage:** `askedCat` merkt beim Aufbau alle Portale (nicht nur die hiesigen) – herüberkommende Portale fragen nicht.
- **KeptFrame (Tab-Brücke):** `.keptslot` fokussierbar (`tabIndex 0`, `role="group"`, `aria-label` = Seitentitel, nicht mehr `aria-hidden`), `onFocus` → `frame.focus()`; in der Ablage Wächter `.keptframe__edge` vor und hinter dem iframe → `focusBeside(owner, ±1)` (nächstes/voriges fokussierbares Element neben dem Platzhalter, ohne Ablage). Geprüft: Platzhalter → Seite; Tab danach → „Vorheriges“ (Stack-Leiste), Umschalt+Tab → Kopfleiste davor.
- **notesLayouts.ts `putInPads`:** jede Sheet-Id nur einmal je Pad (Ursache der React-Warnung „same key“ in `Pad.tsx`).
- Texte: `STAGE_TEXT.fetch`, `fetchHint`, `fetched`, `fetchedReplaced`, `fetchUndone`, `fetchFull`, `fetchNone`; Glossar `stageAllDesks`, Hilfe „Main Stage“, Tour-Schritt „Main Stage …“.

## Was in V203 passiert ist

1. Docs K14–V202 ohne neue Kommentare.
2. **F-207 M9 „Hierher holen“** gebaut (siehe Technik) – F-207 jetzt ✓. Im Browser (Testmodus) geprüft: Leiste mit „Hinspringen“ und „Hierher holen“; Klick → Stage „H Slot 1“ (Name bleibt) links in Desk 2, Scheinwerfer „Main Stage auf allen Desks“, Leiste weg; dieselbe Seite (Markierung am iframe) ohne Neuladen; Meldung am Ort mit „Rückgängig“ → alles zurück, Folgemeldung an derselben Stelle; keine Konsolenfehler. Dabei behoben: Slot-Name ging verloren, Kategorie-Frage überdeckte die Meldung.
3. **Tab-Brücke** der Stage-Seite (Offen V202) – geprüft.
4. **Pads:** doppelte Sheet-Id beim Laden eines Notizen-Layouts (Offen V192).
5. Geprüft und schon erledigt: Glossar-Bild „Task Desk“ (seit V195), doppeltes Laden des Portals auf der Task-Desk-Stage (seit V195).
6. Hilfe, Glossar, Tour, Handbuch (Kap. 2, Änderungstabelle V203), Lastenheft („Gebaut V203“, F-207 ✓), `APP_VERSION = 'V203'`, Live-Projekt V203 (218 F-Punkte, 164 fertig, 22 teilweise, 28 offen), Tests +3.

## Offen

- **Vor 04.12. (Enrico fragen):** D3 Word/Excel oder Durchgang Design + Accessibility.
- Heimat-Desk übernimmt einen anderswo gezogenen Anteil nur an derselben Seite (wie V202).
- F-91, F-211, F-19: an F-81 (Konten). F-198/F-199: später (Enrico).
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194) – macht Enrico oder Claude mit Löschfreigabe.
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V202, ab 07.12.)

- **„Hierher holen“:** Stage im Main Desk „Auf allen Desks“; Desk in eigenem Fenster öffnen → im anderen Desk Leiste → „Hierher holen“: Stage samt Slot (Name bleibt) an derselben Seite, Seite lädt nicht neu, Meldung am Ort, „Rückgängig“ stellt alles zurück. Ebenso unter „Main Stage …“ der Gast-Stage (Desk im selben Fenster).
- **Tastatur:** Mit Tab durch einen Desk mit Stage auf allen Desks – die Seite der Stage kommt an ihrer Stelle (nicht am Ende), Tab bzw. Umschalt+Tab führen weiter bzw. zurück.

## Commit-Text V203 (e-sources)

**Summary:** `V203: Main Stage „Hierher holen“ (F-207 fertig), Tab-Reihenfolge der Stage-Seite, doppelte Sheets in Pads`

**Description:**
```
- F-207 M9 nach Doc V202: „Hierher holen“ in der Leiste und unter „Main Stage …“ der Gast-Stage – Stage samt Slot in den aktuellen Desk, dort auf allen Desks an derselben Seite mit demselben Anteil; Slot-Name, „fest“, Mindestgröße und Insides bleiben; Seite lädt nicht neu; Rückgängig am Ort
- Logik stageFetch.ts mit Tests; Aktionen stageFetch/stageFetchRestore
- Portale aus einem anderen Desk fragen nicht mehr nach der Kategorie
- Tab-Brücke: Seite der Stage in der festen Ablage ist per Tab an ihrer Stelle im Desk erreichbar (NF-03)
- Notizen-Layouts: jede Sheet-Id nur einmal je Pad (React-Warnung „same key“)
- Hilfe, Glossar, Tour, Handbuch, Lastenheft („Gebaut V203“, F-207 ✓)
- APP_VERSION V203, Live-Projekt V203, Tests 1034 (65 Dateien), Übergabe V203

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q3XmyE4mzP33NRvNeL
```
