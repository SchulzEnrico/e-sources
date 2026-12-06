# V300 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V300 · Nächster Chat: **V301 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V301 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V300“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V299_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245 `2d141367-fad9-4ab4-aa3e-e97179821286`, V247 `f9023c68-2c33-49d2-9750-d01bc0a16683`, V272 `a1559ad3-8709-4c66-8087-308f3f2adfe1`, V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 109 Punkte**, Tabelle `memxwjne4af.2224`, **rev 52** (ist die rev unverändert, ist „Befund“ leer; Kopf lesen mit `read`, `engine: "prose"`, `payload: {kind: "view", outline: true}`). Doc V282 Knoten `49709289-ad07` rev 6. Stand V300: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer, Feedback leer.
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“.** **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Browser (wichtig, spart sehr viel Platz):** Erster Aufruf `console.log(await browser.tabs.list())`. **Nie `browser.tabs.create` für GitHub oder die Kontrast-Messer-Datei** – beides druckt die ganze Seite (V300: 50 000 Zeichen). Stattdessen: `var tab = await browser.tabs.create("http://localhost:2910/")` nur, wenn kein Tab offen ist (App-Seite ist kurz), sonst `tab = await browser.tabs.getActive()` vermeiden und gleich `tab.page.goto(...)`. Feedback: `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` per `page.evaluate` auf `localhost:2910/`. Online-Bau: `await tab.page.goto("https://github.com/SchulzEnrico/e-sources/actions")`, dann `tab.page.getByRole('listitem').filter({hasText:'V300'}).first().getAttribute('aria-label')`, danach `goto` zurück auf `localhost:2910/`. Cockpit: Knopf aria-label „… Cockpit öffnen“, Rad `.overview__mode` per `dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))` 2× → „Library“, dann `.lib-wheel` ArrowUp → „Notizen“ (Liste erscheint erst nach ~600 ms); **danach zurückstellen** (`.lib-wheel` ArrowDown, `.overview__mode` 2× ArrowDown). Kontrast: `const m = await import('/scripts/kontrastMesser.js'); await m.darstellung('dark'|'light', akzent); m.messen(el)`; danach `page.reload()` (setzt Messfarben zurück). Neue Notizen anlegen: `.nblock__new` klicken, `getByRole('textbox',{name:'Text'})` klicken, `keyboard.insertText`, „Speichern“, „Schließen“.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V301“. Online-Bau von V300 lesen (siehe oben). Test-Ausgaben immer mit `cut -c1-250`.
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 109**) **und kurz ins Doc V272**: ein `update` mit `payload.ops`: `insert` `target: {kind: "blocks", ids: ["memxwjne4af.2224"]}`, `side: "end"`, `source: {as: "blocks", from: {kind: "inline", content: [row …]}}` (vier `cell`s mit Absätzen, leere Zelle `[{type:"paragraph"}]`); Kopf per `replace` mit `target: {kind: "find", text: "(1–109)"}` bzw. `text: "(V300) "`. `PRUEF_REV` = 4. In `v300.test.ts` prüft der Prüflisten-Test `slice(106, 109)` – bleibt grün.
>
> **Werkzeuge** wie V299: Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`. Liste **145** Dateien: erste Hälfte `head -73`, zweite `tail -n +74`. Typprüfung `timeout 170 npx tsc --noEmit -p .` mit `timeout_ms: 180000`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V300:** **1741** grün (**145** `*.test.ts`, neu `v300.test.ts` 7; `v299` Oberflächentest liest jetzt auch `NotePick.tsx`), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert (neue Aktionen nur im Reducer).

## Was in V300 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 49), Doc V282 rev 6, Feedback leer, keine Rückmeldung im Chat. **Online:** Bau V299 erfolgreich (Lauf #337, 1 min 36 s).
2. **Leitsatz „gleicher Aufbau“ – eine Leiste „Mehrere …“ für Notiz-Bibliothek und Notizblock:** neu `workspace/noteBulk.ts` (`archiveNotes` – nur gespeicherte, nicht schon archivierte Notizen, Kanbans ziehen nach; `restoreNotes` – gemeinsames Rückgängig), Aktionen `noteArchiveMany`, `notesBack` in `useWorkspace.ts`. Neu `components/NotePick.tsx` `useNotePick` (Knopf, Leiste, Meldung am Ort mit Fokus auf „Rückgängig“, danach wieder gewählt, Esc, Zeilen als Kästchen). `LibraryNotes.tsx` nutzt sie (Logik aus V299 umgezogen), `Pad.tsx` `NoteBlock` ebenso (Knopf `.nblock__pickbtn` unter „Neue Notiz“, nur ohne geöffnete Notiz; in der Auswahl ist die Taste V aus).
3. **Aktionen der Leiste:** **Verschieben nach** (nur Notizblock; Ziele wie Taste V; „Rückgängig“ setzt aufsteigend nach alter Stelle zurück → alte Reihenfolge), **Mit Source verknüpfen**, **Von „…“ lösen** (bei gefilterter Source), **Archivieren** (neu, Bibliothek und Notizblock), Alle/Keine, Fertig.
4. **Regeln (Lesbarkeit):** In der Auswahl bekommt die Notizblock-Liste Platz (`.nblock.is-picking` im Container ab 471 px: `minmax(200px, min(55%, 22em))`; Felder in voller Breite; Kästchen vor dem Titel). `.sheet__msg` Tönung **0,09** statt 0,12 (Meldung lag auf mittelgrauer Pad-Fläche bei 4,47 : 1) – weniger Tönung hilft in Hell und Dunkel.
5. **Live im Browser bestätigt:** Cockpit-Bibliothek („Prüfnotiz Punkte“ + „Angebot vergleichen“): Archivieren → verschwinden, Meldung „2 Notizen archiviert.“, Fokus „Rückgängig“ → wieder da und gewählt, Esc → Fokus „Mehrere …“. Notizblock 3 (Testnotizen „V300 Test A/B/C“): A + C nach „Notizblock 2“ verschoben und zurück in alter Reihenfolge, Archivieren/Rückgängig, Esc auf Zeile. Kontrast-Messer Notizblock-Leiste mit Meldung: 5 Akzentfarben × hell/dunkel, 0 Fehler. Räder zurückgestellt.
6. Prüfpunkte **107–109**, Doc V272 (rev 52, „(1–109)“, „(V300)“), Handbuch Kap. 5 + Änderungsverzeichnis, Hilfe „Library“ (de/en), Erklär-Katalog `padPickBtn` (de/en), Lastenheft „Gebaut V300“, APP_VERSION V300, Live-Projekt V300 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Offen für V301

- Rückmeldung zu V287–V300.
- Fokus-Prüfungen (Punkte 79, 81, 82, 85, 88, 92, 95–109); Kanban/Matrix-Auswahl live, sobald ein Board ohne Projekt-Filter offen ist; Notiz-Bibliothek „Source“ und „Mehrere …“ im **Portal** durchspielen (Cockpit ist bestätigt).
- Vorschläge Schwerpunkt: **Kanban-Listenansicht** mit „Mehrere …“ (gleiche Leiste wie Aufgaben); Notiz-Leiste: **„Projekt zuordnen“** für mehrere Notizen (wie Feld „Projekt“ in der Notiz); im Notizblock bei geöffneter Notiz „Mehrere …“ über die schmale Randleiste? (eher nicht – erst Enricos Meinung).
- Lesbarkeit: `.libnotes__src` und `.kcard.is-picked` im echten Rahmen über 15 Darstellungen messen; weitere Lesefläche auf Mischfarben aus `--lo`.
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“, „Angebot vergleichen“, „V300 Test A/B/C“ (Notizblock 3), „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (109 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **107** Mehrere Notizen archivieren (Bibliothek), **108** Mehrere Notizen im Notizblock verschieben, **109** Notizblock-Leiste wie in der Bibliothek.
