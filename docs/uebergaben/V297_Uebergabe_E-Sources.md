# V297 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V297 · Nächster Chat: **V298 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V298 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V297“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V292_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10–12). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 103 Punkte**, Tabelle `memxwjne4af.2224`, **rev 43** (ist die rev unverändert, ist „Befund“ leer; Kopf lesen mit `read`, `ref: {object: "node", id: "6b68f17f-6a96"}`, `engine: "prose"`, `payload: {kind: "view", outline: true}`). Doc V282 Knoten `49709289-ad07` (rev 6). Stand V297: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer. **Feedback** lesend wie V292 (`…feedback`, Ergebnis V297: `null`).
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**; `browser.show()` gab auch in V297 `false` – ohne sichtbaren Browser prüfen. **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer (`await import('/scripts/kontrastMesser.js')`, `darstellung(t)` in `Promise.race` mit 1,5 s; 15 Darstellungen = alle aus `THEMES` in `look.ts` außer `system`). **Nachgebauter Ausschnitt immer im echten Rahmen** (Library: `aside.drawer`; Notiz-Felder: `.cardwin > .cardwin__box`). **Danach (Funktion vor Design)** „Offen für V298“. Online-Bau von V297 auf https://github.com/SchulzEnrico/e-sources/actions lesen – Chat-Platz sparen: erst `let tab = await browser.tabs.create("about:blank");` (wirft – egal), dann `var gh = await browser.tabs.create("https://example.com")`, danach `await gh.page.goto(url)` und `gh.page.getByRole('listitem').filter({hasText:'V297'}).first().getAttribute('aria-label')`. **Nie** einen Fehlertext mit ganzem Quelltext ausgeben lassen (V297: ein `toContain`-Fehler druckte TaskDesk.tsx ganz) – Test-Ausgaben immer mit `cut -c1-200`.
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 103**, Nummern nie wiederverwenden) **und kurz ins Doc V272** (`update`, `engine: "prose"`, `payload.ops`: `insert` mit `target: {kind: "blocks", ids: ["memxwjne4af.2224"]}`, `side: "end"`, `source: {as: "blocks", from: {kind: "inline", content: [row …]}}` – je `row` vier `cell`s; Kopf per `replace` mit `target: {kind: "find", text: "(1–103)"}` und **`with: {as: "text", from: {kind: "inline", content: "(1–106)"}}` – `content` ist hier ein String**, ebenso „(V297) “). `PRUEF_REV` = 4.
>
> **Werkzeuge** wie V292 (Test-Gerüst V157 + `timeout 178` + `KEEP`-Zeile V279; Übersetzen im Ordner **`web`** mit `node $HOME/tp.js`). Liste jetzt **142** Dateien: erste Hälfte `head -71`, zweite `tail -n +72`. Typprüfung `timeout 170 npx tsc --noEmit -p .` immer mit `timeout_ms: 180000`. Neue Test-Datei in der Cloud-Arbeitsfläche schreiben und per `device_commit_files` ins Repo. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V297:** **1716** grün (**142** `*.test.ts`, neu `v297.test.ts` 11; `v296.test.ts` an die gemeinsame Leiste angepasst), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V297 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 40), Doc V282 rev 6, Feedback `null`, keine Rückmeldung im Chat. **Online:** Bau V296 erfolgreich (Lauf #334, 1 min 29 s).
2. **„Fällig am …“ und „Zuständig“ für mehrere:** `taskDesk.ts` `patchTasks(ws, ids, {due?, assignee?})` – nur offene Aufgaben, unveränderte bleiben, `''` = leeren; Rückgängig über `uncheckTasks`. Aktion `taskPatchMany` (`useWorkspace.ts`), verdrahtet in `App.tsx` (beide TaskDesk, `patchDueTasks`) und `Overview.tsx`.
3. **Leitsatz „gleicher Aufbau“ – eine Leiste:** neue Komponente `components/TaskPickBar.tsx` (Zahl, Erledigt, Auf morgen, „Fällig am“ + „Termin setzen“, „Zuständig“ + „Zuweisen“ mit `Ps.personList` wie in der Notiz, Alle/Keine, Fertig, Esc). `TaskDesk.tsx` nutzt sie statt der eigenen Leiste; die Auswahl bleibt nach Termin/Person stehen.
4. **Mehrfachauswahl in jeder To-do-Liste:** `SheetViews.tsx` `TodoSheet` – „Mehrere …“ (`.tdk__pickbtn.todo__pickbtn`) im Kopf neben dem Rad, Leiste `.todo__pick` darunter; in der Auswahl wird der Haken offener Zeilen zum Wahl-Kästchen (`.todo__tick.tdk__pick`, ☑︎/☐︎), **Leertaste wählt** statt abzuhaken, Titel sagt „gewählt/nicht gewählt (Leertaste wählt)“. Meldung `.todo__pickmsg` direkt unter der Leiste, Fokus auf „Rückgängig“; danach sind die Aufgaben wieder gewählt. Esc/Fertig → Fokus auf „Mehrere …“. Erledigte Zeilen sind nicht wählbar.
5. **Recherche – Library nach Herkunfts-Notiz filtern:** `noteSources.ts` `sourcesFromNote` (gleiche Regel wie die Marke „Herkunft“); `SourceChips.tsx` `SourceNotes` Prop `onFrom` → unter der Herkunfts-Notiz „↳ Alle Sources aus „…“ zeigen“ (`.srcnotes__filter`); `Bookmarks.tsx` Hook `useFromNote(ws, onSet?)` mit Chip `.bm-fromchip` „Aus „…“: n Sources ✕“ neben der Suche – Portal-Library (Rad springt auf „Alle“) und `SourceCockpit.tsx` gleich; Fokus aufs ✕, ✕ → Suchfeld; `noteName` aus SourceChips exportiert.
6. **Im Browser geprüft** (localhost, To-do-Liste „Prüfliste Testphase“): Mehrere → Fokus erste Zeile, Leertaste wählt zwei, Termin per Enter für beide, Meldung unter der Leiste mit Fokus auf „Rückgängig“, Rückgängig stellt `localStorage` exakt wieder her, Auswahl bleibt. Dabei „Zuständig“-Liste zu breit → `max-width: 12em`.
7. **Gemessen** (15 Darstellungen): Leiste mit Feldern und Meldung, gewählte Zeilen (live); Filter-Chip und Notiz-Liste mit „Alle Sources aus …“ (nachgebaut in `aside.drawer`) – fehlerfrei.
8. Prüfpunkte **101–103**, Doc V272 (rev 43, „(1–103)“, „(V297)“), Handbuch Kap. 3 und 5 + Änderungsverzeichnis, Hilfe „Aufgaben und Task Desk“ und „Herkunft einer Source“ (de/en), Erklär-Katalog `taskPickSet` (vor `taskPickBar`), `srcFromFilter`, `libFromChip`, `taskPickBar` erweitert (de/en), Lastenheft „Gebaut V297“, APP_VERSION V297, Live-Projekt V297 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Offen für V298

- Rückmeldung zu V287–V297.
- Fokus-Prüfungen im sichtbaren Browser (Punkte 79, 81, 82, 85, 88, 92, 95–103); Library-Filter im Browser durchspielen, sobald ein Portal erreichbar ist (auf diesem Gerät über den Projekt-Filter verdeckt); Source-Dialog `bm-from` messen.
- Vorschläge Schwerpunkt: Mehrfachauswahl auch im Kanban-Board und in der Eisenhower-Matrix (gleiche `TaskPickBar`); im Notizblock „Mehrere …“ für Notizen (Verschieben nach …, Projekt); Recherche: in der Notiz-Bibliothek (Library-Rad „Notizen“) Notizen nach Sources filtern (Gegenstück zu V297).
- Weitere Lesefläche prüfen, die auf Mischfarben aus `--lo` liegt.
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“ (`pruef-punkte-v289`, Quelle „Prüfquelle V295 BAFA“), „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (103 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **101** Termin und Zuständig für mehrere Aufgaben · **102** Mehrfachauswahl in der To-do-Liste · **103** Library nach Herkunfts-Notiz filtern.
