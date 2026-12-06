# V295 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V295 · Nächster Chat: **V296 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V296 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V295“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V292_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10–12). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 97 Punkte**, Tabelle `memxwjne4af.2224`, **rev 37** (ist die rev unverändert, ist „Befund“ leer; Kopf lesen mit `read`, `engine: "prose"`, `payload: {kind: "view", outline: true}`). Doc V282 Knoten `49709289-ad07` (rev 6). Stand V295: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer. **Feedback** lesend wie V292 (`…feedback`, Ergebnis V295: `undefined`/leer).
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**; eingebauter Browser: `browser.show()` gab auch in V295 `false` – ohne sichtbaren Browser prüfen (Panels und Task Desk sind auf diesem Gerät verdeckt bzw. über den Projekt-Filter nicht erreichbar). **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer (`await import('/scripts/kontrastMesser.js')`, `darstellung(t)` in `Promise.race` mit 1,5 s; Darstellungen: dark, light, win2000, winxp, macos9, aqua, beos, next, amiga, aero, ubuntu, snowleopard, system7, atari, terminal; „system“ überspringen). Nachgebauter Ausschnitt: `section` fest positioniert mit `background: var(--bg)`, dieselben Klassen, `messen(w)`, entfernen, danach `location.reload()`. **Danach (Funktion vor Design)** „Offen für V296“. Online-Bau von V295 auf https://github.com/SchulzEnrico/e-sources/actions lesen: erster `browser_repl`-Aufruf `let tab = await browser.tabs.create("about:blank");` (wirft – egal), dann `var gh = await browser.tabs.create(url)` (druckt die ganze Seite – Zeile mit „V295“ suchen); localhost danach im selben Tab per `gh.page.goto("http://localhost:2910/")`.
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 97**, Nummern nie wiederverwenden; ☑/↗/☐ mit U+FE0E) **und kurz ins Doc V272** (Zeile per `insert` `side: "end"` an `memxwjne4af.2224`, `as: "blocks"`, eine `row` mit vier `cell`s: Nr · Was tun · Erwartet · leer; Kopf per `find` „(1–97)“ ersetzen, „(V295) “ und „Stand 06.12.2026 “ ebenso – `replace` mit `with: {as: "text", from: {kind: "inline", content: …}}`). `PRUEF_REV` = 4.
>
> **Werkzeuge** wie V292 (Test-Gerüst V157 + `timeout 178` + `KEEP`-Zeile V279; Übersetzen im Ordner **`web`** mit `node $HOME/tp.js`). Liste jetzt **140** Dateien: erste Hälfte `head -70`, zweite `tail -n +71`. Typprüfung `timeout 170 npx tsc --noEmit -p .` immer mit `timeout_ms: 180000` (sonst bricht der Aufruf nach 120 s ab). Neue Test-Datei in der Cloud-Arbeitsfläche schreiben und per `device_commit_files` ins Repo. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V295:** **1692** grün (**140** `*.test.ts`, neu `v295.test.ts` 14), `npx tsc --noEmit -p .` sauber. Dateiformat: neues optionales Feld `origin.note` an Sources (ältere Daten bleiben gültig).

## Was in V295 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 29), Doc V282 rev 6, Feedback leer, keine Rückmeldung im Chat. **Online:** Bau V294 erfolgreich (Lauf #332, 1 min 35 s).
2. **Regel „Eine Source zeigt, aus welcher Notiz sie kommt“** (wie Aufgaben V292/V293): `types.ts` `BookmarkOrigin.note`; `bookmarks.ts` `originOf(…, {note})`; `noteSources.ts` `ensureSource(…, noteId)` (aus `linkSource`), `originNotesOf(ws, b)` – eigene Notiz, sonst (ältere Sources oder gelöschte Notiz) die verknüpfenden Notizen, höchstens drei. `Bookmarks.tsx`: im Dialog „Source bearbeiten“ unter der Herkunftszeile `p.cardwin__from.bm-from` mit `cardwin__frombtn` „↗︎ Aus der Notiz „Titel““ – schließt den Dialog (`onDone`) und öffnet die Notiz (`openNote`). Erklär-Katalog `sourceFrom` steht **vor** `cardFrom` (gleicher Knopf; bei Gleichstand gewinnt der erste Eintrag).
3. **Regel „Abhaken, wo die Aufgabe steht“:** `TaskDesk.tsx` Kästchen `.tdk__check` (☐︎) links an jeder Zeile von „Alle Aufgaben“ (Task Desk, schmale Leiste, Cockpit „Aufgaben“ über `Overview.tsx`); auf der Zeile Strg/⌘+Enter (wie Kanban – Leertaste öffnet, wie bei jedem Knopf). `taskDesk.ts` `taskLock`, `checkTask`, `uncheckTask`, `postponeTask`; Reducer `taskCheck`, `taskUncheck`, `taskPostpone`. Meldung am Ort `li.tdk__msg.dpj__msg` an der Stelle der Zeile mit „Rückgängig“ (Fokus darauf; danach Fokus zurück aufs Kästchen); leere Liste behält die Meldung (`dueList.length === 0 && !msg`). Board mit Ablauf: Meldung nennt das Board und bietet „Karte öffnen“. Wiederkehrende Aufgabe: Meldung nennt „kommt … wieder“.
4. **„→ Morgen“** (`.tdk__later`) rechts an überfälligen und heute fälligen Zeilen – setzt „fällig am“ auf morgen, Meldung „… ist jetzt <Tag> fällig.“ mit Rückgängig (alter Termin).
5. **Gemessen** (nachgebaute Ausschnitte): Haken, Zeile, Meldung mit beiden Knöpfen und „Morgen“ in allen 15 Darstellungen fehlerfrei. Den Source-Dialog nicht gemessen (Panels verdeckt) – Knopf nutzt die schon gemessenen Klassen des Kartenfensters.
6. Prüfpunkte **95–97**, Doc V272 (rev 37, „(1–97)“, „(V295)“, Stand 06.12.2026), Handbuch Kap. 3 und 5 + Änderungsverzeichnis, Hilfe „Aufgaben und Task Desk“ (de/en), Erklär-Katalog `sourceFrom`, `taskCheck`, `taskLater` (de/en), Lastenheft F-267 und „Gebaut V295“, APP_VERSION V295, Live-Projekt V295 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Offen für V296

- Rückmeldung zu V287–V295.
- Fokus-Prüfungen im sichtbaren Browser (Punkte 79, 81, 82, 85, 88, 92, 95–97); `.tdk__from` und Kalender `.clk-item--again` in 15 Darstellungen messen; Source-Dialog mit `bm-from` messen, sobald ein Panel erreichbar ist.
- Weitere Lesefläche prüfen, die auf Mischfarben aus `--lo` liegt (z. B. `rgba(var(--lo), …)` als ganze Fläche).
- Vorschläge Schwerpunkt: in „Alle Aufgaben“ Mehrfachauswahl (mehrere abhaken/verschieben auf einmal, wie Sources F-204); im Kartenfenster einer Aufgabe ebenfalls „→ Morgen“; Recherche: in der Library-Zeile einer Source aus einer Notiz die Herkunft kurz zeigen (Tooltip am Notiz-Zähler).
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“ (`pruef-punkte-v289`, jetzt mit Quelle „Prüfquelle V295 BAFA“ `pruef-src-v295-1`), „BAFA anrufen“, „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (97 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **95** Source zeigt, aus welcher Notiz sie kommt · **96** Aufgabe in „Alle Aufgaben“ abhaken · **97** Aufgabe auf morgen schieben.
