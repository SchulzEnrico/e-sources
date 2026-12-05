# V286 – Übergabe E-Sources

Stand: 05.12.2026 · Chat V286 · Nächster Chat: **V287 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V287 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V286“**, **F-270**, **F-269** und **F-268** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V284_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`). Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`: **jetzt 71 Punkte**, Spalte „Befund Enrico“ lesen (Tabelle `memxwjne4af.2224`). Stand V286: alle 32 ohne neue Kommentare, „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274 (im eingebauten Browser `http://localhost:2910/scripts/kontrastMesser.js` öffnen, `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback`).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, eingebauten Browser selbst mit `browser.show()` nach vorn holen. **„Wir bauen nach deinen Vorschlägen.“** **Nicht nach einem neuen Wunsch fragen.**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V287“. Online-Bau von V286 auf https://github.com/SchulzEnrico/e-sources/actions im eingebauten Browser lesen. Neue Funktionen in den Erklär-Katalog.
>
> **Prüfliste (F-269):** neue Prüfpunkte hinten an `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (Nummer nie wiederverwenden) **und kurz ins Doc V272** (Zeile per `insert` mit `side: "end"` an Tabelle `memxwjne4af.2224`, Kopfzeile „(1–n)“ anpassen). `PRUEF_REV` steht auf **4**.
>
> **Werkzeuge** wie V285 (Test-Gerüst aus V157 + `timeout 178` + `KEEP`-Zeile aus V279, Übersetzen mit `node $HOME/tp.js`), Liste jetzt **131** Dateien: erste Hälfte `head -66`, zweite `tail -n +67`. Zählen: `awk '/grün/{g+=$1} END{print g}'`. Typprüfung geänderter Dateien mit `--module es2022` (sonst Fehlermeldungen zu `import.meta`). Neue Testdatei: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, mit `device_commit_files` ins Repo. Seite im eingebauten Browser nach `reload()` bis zu 30 s laden lassen (`waitFor({timeout: 30000})` auf die Region „Alle Aufgaben“). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **234 / 238**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V286:** **1565** grün (**131** `*.test.ts`, neu `v286.test.ts` 11), Typen sauber. Dateiformat: neues optionales Feld `NoteView.notAll` (wird geladen und abgeglichen).

## Was in V286 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ in allen 68 Zeilen leer, Doc V282 unverändert, Feedback leer. **Online:** Bau V285 erfolgreich (Lauf #323, 1 min 45 s).
2. **Durchgang Notiz → Kanban über V** (offen aus V285) ✓ im Browser – dabei Fehler gefunden → allgemeine Regel **„Ein Fenster öffnet immer oben“**: Kartenfenster einer leeren Notiz öffnete 365 px nach unten gerollt, X mit Fokus außer Sicht. Neu `openAtTop(box, sel)` in `components/keepFocus.ts`, eingesetzt im Kartenfenster (`SheetViews.tsx`). Andere Fenster mit Editor darin gibt es nicht (TaskStage-Dialog ist eine Auswahl).
3. **Lesbare Mindestgröße überall:** in allen Desks, Kartenfenster, Notiz/Details, Kanban-Ansichten gemessen. In `App.css` alle festen Größen 10–11,5 px → `var(--fs-aside)`, em-Größen unter 0,86 → `max(var(--fs-aside), …em)`. Ausnahmen (Test `v286.test.ts` hält die Liste): Zählpunkte/Abzeichen (`__n`, `__count`, `__dot`, `tabcount`, `avatar`), Zeichen (▾, ▲, ✕, `notegrip`), Zierschrift (`search-tab`), Retro-Fensterknöpfe, Papier-Ansichten (`paper`, `pjf`, `cover__`, `@media print`).
4. **Alte `rpick`-Räder:** nur noch Stunde/Minute der Erinnerungs-Auswahl – Zahlen-Auswahl, kein Umschalter, Band bleibt.
5. **F-270 (Vorschlag Claude):** Schalter **„In „Alle Aufgaben“ zeigen“** im ⋮ jedes Aufgaben-Sheets; Prüfliste Testphase von Anfang an aus. `NoteView.notAll`, Aktion `sheetNotAll`, `taskDesk.ts` `homes` überspringt solche Sheets; `parseNoteViews` liest das Feld (war erst vergessen – im Browser gefunden). Im Browser: „Alle offen“ 24 statt 92, Schalter an/aus mit Meldung unten im Pad.
6. Prüfpunkte **69–71**, Handbuch (Kap. 2, 5, Änderungsverzeichnis), Hilfe „Aufgaben und Task Desk“, Erklär-Katalog `taskShow` (de/en), Lastenheft F-270 + „Gebaut V286“, APP_VERSION V286, Live-Projekt V286 (238 F-Punkte, 190 fertig, 18 teilweise, 26 offen).

## Offen für V287

- Rückmeldung zu V286 (Kartenfenster oben, Schriftgrößen, Schalter „In „Alle Aufgaben“ zeigen“).
- Regel „Ein Fenster öffnet immer oben“ auch auf andere Fenster prüfen, die beim Öffnen rollen könnten (Dokument im Pad-Vollbild, Entscheidung im Pad, Dialoge mit langem Inhalt) – im Browser: nach dem Öffnen `scrollTop` der Box und Lage des X messen.
- Im ⋮ des Pads zeigt „Abnahme nötig“ ein Häkchen-Symbol, obwohl es aus ist (Symbol `check` sieht aus wie angehakt) – Symbol tauschen, damit nur das echte Häkchen den Zustand zeigt.
- Doc V272: Punkte 1–65 stehen dort noch in der kurzen Fassung – bei Gelegenheit an die Schritte aus `pruefliste.ts` angleichen (Spalte „Befund“ erhalten).
- Frage an Enrico (ohne Antwort so lassen): Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später; F-253 Schritt 6 ruht; Fragen aus V260/V267.
- Testdaten auf 127.0.0.1: „Neue Notiz“ liegt jetzt als Karte im „Kanban-Board“ (Spalte Offen), Kanban-Ansicht wieder auf Board; Eingang 16 Testaufgaben.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (71 Punkte, Schritt für Schritt; steht nicht mehr in „Alle Aufgaben“). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **69** Notiz als Karte ins Board, Kartenfenster oben · **70** Kleine Schrift überall lesbar · **71** Prüfliste nicht in „Alle Aufgaben“.
