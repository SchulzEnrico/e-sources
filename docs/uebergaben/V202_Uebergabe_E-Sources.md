# Übergabe V202 → V203 E-Sources

Stand: 29.11.2026 · Chat V202 · Nächster Chat: **V203 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V203 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V202“**, **„Gebaut V201“**, **F-207**, **F-189**, **F-211** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_Uebergabe_E-Sources.md`, **neu: Doc V202** unten – nur auf neue Kommentare prüfen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V203:** F-207 Rest **„Hierher holen“** in der Leiste (M9: Stage samt Slot in diesen Desk verschieben und dort zur Stage „auf allen Desks“ machen – `moveTo`/`dispatch({ type: 'move', … area: NEW_AREA })`, neue Area-Id danach als Stage setzen), dann weitere kleine ◐-Punkte aus dem Lastenheft (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V202: **1031** grün (**64** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** neu **„V202 – Main Stage auf allen Desks (F-207 Stufe 2)“** https://claude.ai/artifact/YVorkqDTLkqLmaQWtYwrqj (Doc-Slug `ff11004e-a6bf-4ac8-8c4b-5bd45ceb12ee`, Tab `f48364a8-9c9c`, Body-Knoten `24aa340a-0644`), entschieden (Enrico 20:18: Option C, alle Vorschläge M1–M13). Abfrage wie immer: Docs `query`, `object: "utterance"`, `payload {under: {object: node, id: <Body-Knoten>}}`. Alle älteren Docs in V202 ohne neue Kommentare.

**PDF eines Docs ablegen:** wie V195. In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (neu `V202_Main_Stage_alle_Desks.pdf`).

**Browser-Hinweise V202 (zusätzlich zu V198–V201):**
- **Andere Desks im Testmodus:** Desk 2 (`w2`) steht im Testmodus im Note Desk; das Rad „Arbeitsweise“ dreht im unsichtbaren Browser nicht, und `esource:deskmode` nimmt kein `desk`. Für Prüfungen im Source Desk von Desk 2 vorher `localStorage['esource.deskMode.v1']` auslesen, `w2: 'desk'` setzen, neu laden – **danach den alten Wert zurückschreiben** (die Desk-Ansichten liegen unverschlüsselt neben Enricos echten Desks). Auch `esource:deskmode` speichert dauerhaft – ebenso zurücksetzen.
- **Veraltete Fenster:** Im Testkanal `esource.windows.test` melden sich manchmal alte, unsichtbare Fenster als „Main Desk“ – dann zeigt Desk 2 die Leiste „Main Stage … – im Main Desk“ statt der Gast-Stage, und Alt+K zurück öffnet ein Fenster. Abhilfe: Desk-Wechsler › „Desks hier sammeln“, dann bis 75 s warten (`PRUNE_MS`).
- Nach dem Neuladen bleibt `&win=w2` in der Adresse – für den Main Desk `goto('http://localhost:2910/?test=voll')`.
- Der Schalter „Auf allen Desks“ im Dialog braucht nach dem Öffnen kurz (400 ms), sonst geht der Klick ins Leere; der Hinweis „Slotmaschine“ (Toast) verdeckt manchmal „Schließen“ – dann Esc oder „Später“.
- Die feste Ablage der Stage-Seiten (`.keptframes`) richtet sich je Bild aus – im verdeckten Browser hinkt `display` hinterher; vor dem Prüfen `browser.show()` und kurz warten.

## Technik V202

- **Datenmodell (stage.ts, types.ts, storage.ts):** `DeskNotes.stage` hat jetzt `allDesks`, `insides: false` (M10, sonst an), `share: StageShare { side: left|right|top|bottom; f }` (M2). `shareOf(rect)` (Seite, an der die Stage ganz anliegt, sonst nächste; f 15–85 %), `globalStage(ws)`, `guestStage(ws, desk, inside)`, `ownStage` (M7: ruht, wenn Gast da), `stageRests`, `setAllDesks(ws, desk, on, share)` (M6: löst andere ab, gibt `undo` je Desk und `replaced`), `restoreAllDesks`, `stageFrontId(ws, home, area, preferKey)` (vorderstes Portal der Stage im Heimat-Desk über `ws.layouts`), `nudgeShare`. `setStage` behält `allDesks`/`insides`. `editStage` kennt `insides`, `share`. Aktionen `stageAll`, `stageAllRestore`.
- **App (DeskApp):** `guestRaw`/`guestMeta`/`guest` nach den Modi (nur Source Desk, nicht Telefon, M11); `guestApart` = Heimat-Desk in eigenem Fenster (`windows.open`) → Leiste `.guestbar` mit „Hinspringen“ (M9); `splitCount` (M8: Gast zählt in 2 × 2/2 als ein Platz; Solo/⤢ ohne Gast). `<main>` steckt immer in `div.guestwrap` (Klasse `guestwrap--<side>` nur mit Gast – kein Neuaufbau von `main`), davor `section.gueststage` mit `frame(guest.meta)` und `GuestEdge` (Trenner: Ziehen, Pfeile ±2 %, Umschalt ±10 %, Pos1/Ende; Meldung am Ort an der Kante). Breite `calc(var(--gf) * (100% + var(--dockw)))`. Effekt im Heimat-Desk: `share` aus der eigenen Lage nachführen; beim ersten Öffnen einen anderswo gezogenen Anteil per `setLeafSize` übernehmen (M3). `stageOf(slot)` liefert `rests` und `allDesks {on, insides, onSet}`; `guestStageProps` (Änderungen gehen an den Heimat-Desk). `moveTo` lehnt die Gast-Stage ab (`STAGE_TEXT.guestMove`). Alle Stellen mit eigener Stage (`stageOk`, `fixedStage`, `stageRect`, Dock-Breite) nehmen `St.ownStage(ws, win, !!binding)`.
- **KeptFrame (components/KeptFrame.tsx, M1 „kein Neuladen“):** Der Desk wird beim Wechsel neu aufgebaut (`<DeskApp key={win}>`), umgehängte iframes laden neu. Darum liegen die iframes der Stage „auf allen Desks“ in einer festen Ablage am Ende von `<body>` (`.keptframes`, z-index 3, fixed); im Portal steht nur `.keptslot`, die Ablage legt das iframe je Bild darüber (rAF), verdeckt es bei unsichtbarem Platzhalter (eigenes `hidden`, Vorfahren `[hidden]`, `aria-hidden`, `.is-back`, `checkVisibility`) und schaltet beim Ziehen (`.gesture`) die Maus ab. Ohne neuen Besitzer nach 60 s entfernt. PanelFrame Prop `keep` (App: `keptStageId` = vorderstes Portal der globalen Stage). Geprüft: dasselbe iframe (Markierung `dataset.mark`) nach Main Desk → Desk 2 → Main Desk → Desk 2.
- **PanelFrame/StagePanel:** Scheinwerfer mit `is-all` (Zusatzzeichen ⧉︎), `is-rest` („ruht“, Klick sagt den Grund am Ort), Wort „Stage · Main Desk“ bei Gast, `aria-label` „Main Stage auf allen Desks, aus Main Desk“ (M12); ⋮ „Auf allen Desks“ (M13); Dialog: Schalter „Auf allen Desks“ (Hinweis bzw. „kommt aus …“), darunter „Auch in Insides“.
- **ProjectContents (Leiste „Inhalt“):** `ResizeObserver` auf `.paper__side`, unter `NARROW_PX` 760 → Klasse `is-narrow` (Nav und Eltern); schmal + offen = nicht klebend (rollt mit), nach Kapitelwahl zu (`shut`, nicht gespeichert), Fokus auf „Inhalt“.
- **Tour:** Schritt-Eigenschaft `topLeft` + `pickTopLeft` (tour.ts, breite ≥ 120 px zuerst, Zeilen < 24 px gelten gleich hoch), `topLeftOf` in Tour.tsx; gesetzt für „Adresse“ (Start) und „Adresszeile eines Portals“ (Web).
- **Mikrofon:** `VOICE_TEXT.insecure` statt `denied`, wenn `window.isSecureContext === false` (useVoice.ts, beide Stellen). **main.tsx:** `PHONE_GATE = false` – Smartphone-Hinweis (V93) vorerst ganz aus (Enrico 20:45); `?phone=1` zeigt ihn weiter.

## Was in V202 passiert ist

1. Docs K14–V195 ohne neue Kommentare.
2. Entscheidungs-Doc **V202 – Main Stage auf allen Desks** an der Seite (Optionen A–D, Skizze, M1–M13), PDF abgelegt. Enrico 20:18: „Wir bauen es so, wie auf dem Source Desk und folgen deinen Vorschlägen“ → Option C, alle M ✓, im Doc und PDF eingetragen.
3. **F-207 Stufe 2 gebaut** (siehe Technik). Im Browser (Testmodus) geprüft: Gast-Stage in Desk 2 links 20 %, Slots im Rest, Kopf „Stage · Main Desk“, Vorlesetext; dasselbe iframe nach Hin- und Rückwechsel; Kante per Tastatur 20 → 32 %; keine Konsolenfehler. „Hierher holen“ (M9) noch offen.
4. Leiste „Inhalt“ der Formulare bei schmalem Platz (Offen V201) – bei 690 px geprüft: aufgeklappt über dem Blatt ohne Überdecken, nach Wahl zu, Fokus auf „Inhalt“; breit wieder daneben.
5. Tour-Schritt „Adresse“ nimmt das Portal oben links (Offen V201) – Web-Tour geprüft (H 1.1).
6. Enrico 20:39/20:45: Mikrofon über `http://192.168.…:2910` geht auf dem iPhone nicht (Browser geben es nur unter https/localhost frei) → Meldung erklärt das jetzt; Online-Version https://schulzenrico.github.io/e-sources/ zum Testen am Telefon; Smartphone-Hinweis aus (wirkt online nach dem cpo).
7. Hilfe „Main Stage“, Tour-Schritt „Main Stage …“, Glossar „Auf allen Desks“ mit Beispiel, Handbuch (Kap. 1, 2, 7, Änderungstabelle V202), Lastenheft („Gebaut V202“, F-207), `APP_VERSION = 'V202'`, Live-Projekt V202 (218 F-Punkte, 163 fertig, 23 teilweise, 28 offen), Tests +3 (`stage.test.ts` 2, `workspace.test.ts` 1).

## Offen

- **F-207 M9 „Hierher holen“** in der Leiste (heute nur „Hinspringen“).
- Gast-Stage: das iframe liegt in der Ablage am Ende von `<body>` – in der Tab-Reihenfolge kommt die Seite der Stage daher zuletzt (Kopf und Knöpfe der Stage stehen richtig). Prüfen, ob das stört; sonst `tabindex`-Brücke.
- Im Heimat-Desk übernimmt die Stage einen anderswo gezogenen Anteil nur, wenn sie an derselben Seite liegt; in einem 2 × 5-Raster wird sie dabei nur so breit, wie die Nachbarn zulassen.
- Offene Punkte aus V201 (F-91, Word/Excel-Grenzen, F-19, F-211 Rechte-Modell) unverändert.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (aus V194).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit`, Prüfdateien (F9). Für Mikrofon-Tests am iPhone am Dev-Server bräuchte es https (`@vitejs/plugin-basic-ssl` am Mac: `cd ~/Projects/e-sources/web && npm i -D @vitejs/plugin-basic-ssl`, dann in `vite.config` einbinden) – sonst die Online-Version nehmen.

## Prüfliste für Enrico (zusätzlich zu V77–V201, ab 07.12.)

- **Main Stage auf allen Desks:** Scheinwerfer der Stage › „Auf allen Desks“ an → Meldung am Ort mit „Rückgängig“; Alt+K in einen anderen Desk (Source Desk): Stage links an derselben Stelle, Kopf „Stage · Main Desk“, Seite lädt **nicht** neu (z. B. Video läuft weiter, Scrollstand bleibt); Kante ziehen bzw. Tab auf die Kante und Pfeiltasten; zurück im Main Desk gilt der Anteil; „Auch in Insides“ aus → in einem Inside keine Gast-Stage; zweiter Monitor (Desk in eigenem Fenster) → Leiste „Hinspringen“; eigene Stage des anderen Desks zeigt „ruht“; View 2 × 2/2/Solo.
- **Leiste „Inhalt“** im schmalen Fenster (≈ 700 px) und im Pad: über dem Blatt, nach Wahl zu.
- **Sprachnotiz am iPhone** in der Online-Version (https://schulzenrico.github.io/e-sources/) – nach dem cpo öffnet sie auch ohne den Hinweis „nur am Computer“; über `http://192.168.…` erscheint die neue Meldung zu https.

## Commit-Text V202 (e-sources)

**Summary:** `V202: Main Stage auf allen Desks (F-207 Stufe 2), Leiste „Inhalt“ bei schmalem Platz, Mikrofon-Hinweis, Smartphone-Hinweis aus`

**Description:**
```
- F-207 Stufe 2 nach Entscheidungs-Doc V202 (Option C, M1–M13): „Auf allen Desks“ im Dialog „Main Stage …“ und im ⋮, mit „Auch in Insides“
- Auf den anderen Desks steht die Stage an derselben Seite mit demselben Anteil, die Slots rücken in den Rest; die Seite lädt beim Desk-Wechsel nicht neu (feste Ablage KeptFrame)
- Kante der Gast-Stage per Ziehen und Pfeiltasten, gilt auf allen Desks; Verschieben nur im Heimat-Desk; eigene Stage des anderen Desks ruht; eine Stage auf allen Desks, Rückgängig am Ort
- Heimat-Desk in eigenem Fenster: Leiste mit „Hinspringen“; View 2 × 2/2 zählt die Gast-Stage als Platz
- Leiste „Inhalt“ der Blätter richtet sich nach der Breite: schmal über dem Blatt, ohne es zu verdecken, nach Kapitelwahl zu
- Tour-Schritt „Adresse“ nimmt das Portal oben links
- Mikrofon: Meldung erklärt, dass Browser es nur unter https:// oder localhost freigeben; Smartphone-Hinweis vorerst aus (PHONE_GATE)
- Hilfe, Tour, Glossar, Handbuch, Lastenheft („Gebaut V202“, F-207); Entscheidungs-PDF V202 (lokal)
- APP_VERSION V202, Live-Projekt V202, Tests 1031 (64 Dateien), Übergabe V202

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q621QWL7xsbLVaMgdj
```
