# V296 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V296 · Nächster Chat: **V297 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V297 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V296“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V292_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10–12). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 100 Punkte**, Tabelle `memxwjne4af.2224`, **rev 40** (ist die rev unverändert, ist „Befund“ leer; Kopf lesen mit `read`, `ref: {object: "node", id: "6b68f17f-6a96"}`, `engine: "prose"`, `payload: {kind: "view", outline: true}` – die Tabellen-Id selbst als `ref` geht nicht). Doc V282 Knoten `49709289-ad07` (rev 6). Stand V296: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer. **Feedback** lesend wie V292 (`…feedback`, Ergebnis V296: `null`).
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**; `browser.show()` gab auch in V296 `false` – ohne sichtbaren Browser prüfen. **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer (`await import('/scripts/kontrastMesser.js')`, `darstellung(t)` in `Promise.race` mit 1,5 s; 15 Darstellungen wie V295). **Nachgebauter Ausschnitt immer im echten Rahmen** (z. B. `.cardwin > .cardwin__box` für Notiz-Felder) – sonst liegt Text auf dem Desktop-Hintergrund und der Messer meldet falsch (V296: „fällig am“). **Danach (Funktion vor Design)** „Offen für V297“. Online-Bau von V296 auf https://github.com/SchulzEnrico/e-sources/actions lesen – **Chat-Platz sparen:** `tabs.create` druckt die ganze Seite (localhost in V296 ~50 000 Zeichen). Deshalb erst `let tab = await browser.tabs.create("about:blank");` (wirft – egal), dann `var gh = await browser.tabs.create("https://example.com")` (kleine Seite), danach `await gh.page.goto(url)` und nur gefilterten `innerText` ausgeben (Zeilen mit „V29“ und „completed“).
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 100**, Nummern nie wiederverwenden; ☑/↗/☐ mit U+FE0E) **und kurz ins Doc V272** (`update` mit `ref: {object: "node", id: "6b68f17f-6a96"}`, `engine: "prose"`, `payload.ops`: `insert` mit `target: {kind: "blocks", ids: ["memxwjne4af.2224"]}`, `side: "end"`, `source: {as: "blocks", from: {kind: "inline", content: [row …]}}` – je `row` vier `cell`s: Nr · Was tun · Erwartet · leere `paragraph`; Kopf per `replace` mit `target: {kind: "find", text: "(1–100)"}` und `with: {as: "text", from: {kind: "inline", content: …}}`, ebenso „(V296) “). `PRUEF_REV` = 4.
>
> **Werkzeuge** wie V292 (Test-Gerüst V157 + `timeout 178` + `KEEP`-Zeile V279; Übersetzen im Ordner **`web`** mit `node $HOME/tp.js`). Liste jetzt **141** Dateien: erste Hälfte `head -71`, zweite `tail -n +72`. Typprüfung `timeout 170 npx tsc --noEmit -p .` immer mit `timeout_ms: 180000`. Neue Test-Datei in der Cloud-Arbeitsfläche schreiben und per `device_commit_files` ins Repo. **Prüfskripte im Browser nur mit genauen Selektoren** (V296: `button[aria-expanded="false"]` traf „Löschen“ – Details-Knopf ist `.note__detbtn`). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V296:** **1705** grün (**141** `*.test.ts`, neu `v296.test.ts` 13), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V296 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 37), Doc V282 rev 6, Feedback `null`, keine Rückmeldung im Chat. **Online:** Bau V295 erfolgreich (Lauf #333, 1 min 15 s).
2. **Mehrfachauswahl in „Alle Aufgaben“ (wie Sources F-204):** `TaskDesk.tsx` Knopf `.tdk__pickbtn` „Mehrere …“ neben dem Rad (beide Ansichten, `{pickTools}`); Zustand `pick: Set | null`; beim Einschalten alle Zeilen (`setMore(true)`), Fokus aufs erste `.tdk__pick`. In der Auswahl wird das Kästchen zu `button role="checkbox"` `.tdk__check.tdk__pick` (☑︎/☐︎), „→ Morgen“ je Zeile und Strg/⌘+Enter sind aus. Leiste `.tdk__pickbar`: Zahl (`role=status`), „Erledigt“, „Auf morgen“ (gesperrt, wenn keine gewählte überfällig/heute fällig ist), „Alle gezeigten wählen“/„Keine wählen“, „Fertig“ (Esc in der Leiste). `taskDesk.ts` `checkTasks`, `postponeTasks`, `uncheckTasks` (`TasksResult {ws, before, locked}`); Reducer `taskCheckMany`, `taskPostponeMany`, `taskUncheckMany`; verdrahtet in `App.tsx` (beide TaskDesk) und `Overview.tsx`. Meldung `CheckMsg.many` oben in der Liste (`at: 0`) mit einem „Rückgängig“; danach sind die Aufgaben wieder gewählt, Fokus auf die erste. CSS: nur Rahmen (`inset 0 0 0 2px var(--accent)`) und fetter Titel.
3. **Regel „Verschieben, wo der Termin steht“:** `taskDesk.ts` `laterDue(n, today)` (eine Regel; `postponeTask` nutzt sie). `NoteTab.tsx` Knopf `.note__undo.note__later` „→ Morgen“ direkt hinter `.note__opt--due` – `edit({due})` (im Entwurf erst mit „Speichern“), `tell(…, undo)` in der Statuszeile, Fokus `keepFocus(root, '.note__opt--due input', '.note__status .note__undo')`. Im Browser geprüft (Kartenfenster, Details aufgeklappt): Termin morgen, Fokus im Datumsfeld, Rückgängig holt den alten Termin.
4. **Regel „Fokus nur auf Sichtbares“:** `keepFocus.ts` nimmt das erste **sichtbare** Ziel (`getClientRects().length > 0`), sonst das nächste.
5. **Herkunft am Notiz-Zähler einer Source:** `noteSources.ts` `sourceNotesList(ws, b)`; `SourceChips.tsx` `SourceNotes` mit Prop `origin` (Bookmarks.tsx, SourceCockpit.tsx): Tooltip `notesFrom` „…, stammt aus „…““, Herkunft zuerst mit `.srcnotes__from` „· Herkunft“ (kursiv, gleiche Farbe).
6. **Regel „Suchwörter der Hilfe nur spezifisch“:** „verschieben“ verdrängte „Portal verschieben“ (Test F-186) → „auf morgen“.
7. **Gemessen** (nachgebaute Ausschnitte, 15 Darstellungen): Leiste, gewählte Zeilen, Meldung, „Mehrere …“, Notiz-Liste mit „Herkunft“, „→ Morgen“ im Kartenfenster, `.tdk__from`, Kalender `.clk-item--again` – fehlerfrei.
8. Prüfpunkte **98–100**, Doc V272 (rev 40, „(1–100)“, „(V296)“), Handbuch Kap. 3 und 5 + Änderungsverzeichnis, Hilfe „Aufgaben und Task Desk“ (de/en), Erklär-Katalog `taskPickRow` (vor `taskCheck`), `taskPick`, `taskPickBar`, `srcNotes`, `ntLater` (de/en; `explain.test.ts` nt-Zahl 25), Lastenheft F-267 und „Gebaut V296“, APP_VERSION V296, Live-Projekt V296 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).
9. **Testdaten:** „BAFA anrufen“ (`0770ad55-…`) beim Prüfen gelöscht (Prüfskript traf „Löschen“ – Testdaten, durften weg). „Angebot vergleichen“ (`b37e3c1c-7419-4fc8-a192-42a6bd70af14`) wieder ohne Termin.

## Offen für V297

- Rückmeldung zu V287–V296.
- Fokus-Prüfungen im sichtbaren Browser (Punkte 79, 81, 82, 85, 88, 92, 95–100); Mehrfachauswahl im Task Desk im Browser durchspielen, sobald der Task Desk erreichbar ist (auf diesem Gerät über den Projekt-Filter verdeckt); Source-Dialog `bm-from` messen, sobald ein Panel erreichbar ist.
- Weitere Lesefläche prüfen, die auf Mischfarben aus `--lo` liegt.
- Vorschläge Schwerpunkt: Mehrfachauswahl auch „Zuständig“ / „Fällig am …“ (Datum wählen) für mehrere; in der To-do-Liste (Sheet) dieselbe Mehrfachauswahl (gleicher Aufbau); Recherche: in der Library-Zeile Sources nach Herkunfts-Notiz filtern.
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“ (`pruef-punkte-v289`, Quelle „Prüfquelle V295 BAFA“), „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (100 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **98** „→ Morgen“ am Feld „fällig am“ · **99** Mehrere Aufgaben auf einmal abhaken oder verschieben · **100** Herkunfts-Notiz am Notiz-Zähler einer Source.
