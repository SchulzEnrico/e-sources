# V299 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V299 · Nächster Chat: **V300 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V300 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V299“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V298_Uebergabe_E-Sources.md` (32 Docs: 28 Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`, in Blöcken zu 10). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 106 Punkte**, Tabelle `memxwjne4af.2224`, **rev 49** (ist die rev unverändert, ist „Befund“ leer; Kopf lesen mit `read`, `engine: "prose"`, `payload: {kind: "view", outline: true}`). Doc V282 Knoten `49709289-ad07` rev 6. Stand V299: alle 32 ohne neue Kommentare (neueste 28./29.11.), „Befund Enrico“ leer, Feedback leer (`localhost:2910/scripts/kontrastMesser.js` öffnen, dann `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` – Ergebnis `null`).
>
> **Enrico 06.12.: heute (So) so viel wie möglich bauen; Testphase in Teilen heute, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“.** **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Browser V299 (wichtig, spart viel Platz):** `browser.tabs.create(...)` druckt die ganze Seite – nur einmal am Anfang, danach `tab.page.goto()` (druckt nichts). `browser.show()` gab `false`; Library-Schublade (`aside.drawer`) liegt **unter dem Pad** – echte Mausklicks treffen dann das Pad (Feld „Neue Aufgabe …“). **Stattdessen alles per `page.evaluate`:** Räder per `dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp'/'ArrowDown', bubbles: true}))` (WheelEvent wirkt nicht), Knöpfe per `.click()`. Cockpit: Knopf mit aria-label „… Cockpit öffnen“, Rad `.overview__mode` (Portale = 8 von 8, ArrowUp 2× → „Library“), dann `.lib-wheel` ArrowUp → „Notizen“. **Danach zurückstellen** (Rad-Wahl wird je Gerät gemerkt: `localStorage 'esource.libraryMode.v1'`). `select` per `locator.selectOption({label})`. Fokus per `document.activeElement` prüfen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer (`m.darstellung('dark'|'light'); m.messen(el)`). **Danach (Funktion vor Design)** „Offen für V300“. Online-Bau von V299 auf https://github.com/SchulzEnrico/e-sources/actions lesen (`var gh = await browser.tabs.create("https://github.com/SchulzEnrico/e-sources/actions")`, dann `gh.page.getByRole('listitem').filter({hasText:'V299'}).first().getAttribute('aria-label')`). Test-Ausgaben immer mit `cut -c1-250`.
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 106**) **und kurz ins Doc V272**: ein `update` mit `ops`: `insert` `target: {kind: "blocks", ids: ["memxwjne4af.2224"]}`, `side: "end"`, `source: {as: "blocks", from: {kind: "inline", content: [row …]}}` (vier `cell`s, Zellen mit Absätzen `{type:"cell", content:[{type:"paragraph", content:[{type:"text", text:"…"}]}]}`, leere Zelle `[{type:"paragraph"}]`); Kopf per `replace` mit `target: {kind: "find", text: "(1–106)"}` bzw. `text: "(V299) "` und `with: {as:"text", from:{kind:"inline", content:"…"}}`. `PRUEF_REV` = 4. In `v299.test.ts` prüft „Punkt 106“ per `slice(105, 106)` – bleibt grün.
>
> **Werkzeuge** wie V298: Test-Gerüst `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `timeout 178` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`. Liste jetzt **144** Dateien: erste Hälfte `head -72`, zweite `tail -n +73`. Typprüfung `timeout 170 npx tsc --noEmit -p .` mit `timeout_ms: 180000`. Neue Test-Datei in der Cloud-Arbeitsfläche schreiben und per `device_commit_files` ins Repo. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V299:** **1734** grün (**144** `*.test.ts`, neu `v299.test.ts` 7; `v298` Prüflisten-Test auf `slice(103, 105)` umgestellt), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert (neue Aktionen nur im Reducer).

## Was in V299 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 46), Doc V282 rev 6, Feedback leer, keine Rückmeldung im Chat. **Online:** Bau V298 erfolgreich (Lauf #336).
2. **Leitsatz „gleicher Aufbau“ – Mehrfachauswahl in der Notiz-Bibliothek** (Vorschlag aus V298): `noteSources.ts` `linkMany` (nur Notizen ohne diese Source), `unlinkMany` (Id oder Adresse, Source bleibt), `sourcesBack`; Aktionen `noteLinkMany`, `noteUnlinkMany`, `noteSourcesBack` in `useWorkspace.ts`. `LibraryNotes.tsx` `NoteLibrary` bekommt `dispatch` (Portal-Library `Bookmarks.tsx`, Cockpit `SourceCockpit.tsx`): „Mehrere …“ (`.libnotes__pickbtn`), Leiste `.tdk__pickbar` (Zahl, „Mit Source verknüpfen“ + „Verknüpfen“, „Von „…“ lösen“ nur bei gefilterter Source, Alle/Keine, Fertig), Zeilen als `role="checkbox"` mit ☐/☑︎ und Rahmen (`li.is-picked`), Meldung `.todo__pickmsg` unter der Leiste mit Fokus auf „Rückgängig“ → danach wieder gewählt, Fokus auf die erste geänderte Zeile; Esc in Leiste oder Liste beendet die Auswahl (Fokus auf „Mehrere …“).
3. **Live im Browser bestätigt** (Cockpit „Library“, Testnotizen „Prüfnotiz Punkte“ + „Angebot vergleichen“ mit „Hamburg“ verknüpft und per „Rückgängig“ zurück): Zeile 1 hat nach „Mehrere …“ den Fokus, „2 gewählt“, Meldung „2 Notizen mit „Hamburg“ verknüpft.“, Fokus auf „Rückgängig“, danach beide wieder gewählt, Esc → Fokus auf „Mehrere …“. Kontrast-Messer hell/dunkel: 34 Texte, 0 Fehler. Räder zurückgestellt.
4. Prüfpunkt **106**, Doc V272 (rev 49, „(1–106)“, „(V299)“), Handbuch Kap. 5 + Änderungsverzeichnis, Hilfe „Library“ (de/en), Erklär-Katalog `libPickBtn`, `libPickBar` (de/en, vor den Aufgaben-Leisten), Lastenheft „Gebaut V299“, APP_VERSION V299, Live-Projekt V299 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Offen für V300

- Rückmeldung zu V287–V299.
- Fokus-Prüfungen (Punkte 79, 81, 82, 85, 88, 92, 95–106); Kanban/Matrix-Auswahl live durchspielen, sobald ein Board ohne Projekt-Filter offen ist; Notiz-Bibliothek „Source“ und „Mehrere …“ im **Portal** durchspielen (Cockpit ist bestätigt).
- Vorschläge Schwerpunkt: im Notizblock „Mehrere …“ für Notizen (Verschieben nach …, Projekt) mit gleicher Leiste; Kanban-Listenansicht ebenfalls mit „Mehrere …“; Notiz-Bibliothek: „Mehrere …“ zusätzlich „Archivieren“ (mit Rückgängig).
- Lesbarkeit: `.libnotes__src` und `.kcard.is-picked` bei Gelegenheit im echten Rahmen über 15 Darstellungen messen; weitere Lesefläche auf Mischfarben aus `--lo`.
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“, „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (106 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **106** Mehrere Notizen mit einer Source verknüpfen (Library-Rad „Notizen“ › „Mehrere …“).
