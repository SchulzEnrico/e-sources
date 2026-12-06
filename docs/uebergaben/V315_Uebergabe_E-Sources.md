# V315 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V315 · Nächster Chat: **V316 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V316 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V315“**, **F-267**, **F-248** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**35 Docs**, gleiche Liste: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **182 Punkte**, Tabelle `memxwjne4af.2224`, **rev 91** (unverändert = „Befund“ leer). Neue Zeilen wie V313; Text ersetzen: `{op: "replace", target: {kind: "find", text: "(1–182)"}, …}`; Kopf `memxwjne4af.43` (Stand V315) mit `kind: "blocks"` + `ifHash` ersetzen (vorher `read` mit `{kind: "search", blocks: {first: "memxwjne4af.43"}}`) – alles in **einem** `update` mit drei `ops` geht.
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen, Block `lage` zuerst ansehen, bevor du Enrico etwas fragst. Achtung: Der eingebaute Browser schreibt die Datei auch (eigene Daten) – Test-Tabs danach schließen. Antworten in `von-Claude.json` (python, `.tmp` + `os.replace`). Letzte Id: **`v314-3`** (V315 hat nichts beantwortet – es kam nichts). Enricos App meldete um 15:35 bereits **V315**.
>
> **ZUERST:** Rückmeldungen zu den Prüfpunkten **179–182** abwarten bzw. im Briefkasten lesen. Prüfpunkt 182 (große Excel-Tabelle) ist nur mit Tests und Typprüfung abgesichert, nicht im Browser mit echter Datei – bei Gelegenheit im eingebauten Browser eine Excel-Datei mit > 1000 Zeilen anlegen und rollen.
>
> **Offen danach:** (a) **Kontrast dunkel** wie hell messen (Messweg V313 „Lehren“ 11; alles ≥ 4,5 : 1) und hell in weiteren Ansichten (Task Desk, Project Desk, Dialoge) – dafür ein Messskript schreiben und **als Datei in `docs/uebergaben/` ablegen** (gibt es noch nicht), damit es wiederverwendbar ist. (b) **Alt/⌥+N** je nach Enricos Antwort (v312-1). (c) Dokumente-Liste im Portal/Pad, „Von Notiz lösen“. (d) Prüfpunkt 165 (Antworten auf fremden Kommentar), 175 (Kopfleiste). (e) iWork ’09 (Paket mit `index.xml(.gz)`) hat noch keinen Volltext; Numbers-Zahlen (nicht Text) stehen nicht im Volltext.
>
> **Lehren:** wie V314. Neu: (18) Der Übersetzer `tp.js` schreibt `\u2028`/`\ufffc` in Regex-Literalen roh hinein → Syntaxfehler; solche Zeichen über `new RegExp('\\u2028')` bauen. Auch das `Write`-Werkzeug wandelt `\uXXXX` in Textdateien in echte Zeichen – nachher mit `cat -A` prüfen. (19) `fs` in Tests nur wie `v304.test.ts` (`import('node:fs')` über Variable), nicht `fs/promises` – sonst meckert `tsc`. (20) Neue Module im eingebauten Browser schnell prüfen: `p.evaluate("import('/src/workspace/x.ts')")` lädt sie über Vite und zeigt Übersetzungsfehler.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 182**) und ins Doc V272 (`(V316) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v315.test.ts` prüft `slice(179, 182)` und Länge 182 – bei neuen Punkten anpassen (`v314.test.ts` prüft jetzt nur noch „≥ 179“).
>
> **Werkzeuge** wie V313 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **161** Dateien: erste Hälfte `head -80` (mit `KEEP=1`), zweite `tail -n +81`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V315:** **1933** grün (**161** `*.test.ts`, neu `v315.test.ts` 18; `v304`, `v314` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V315 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 89 unverändert → jetzt rev 91 (Kopf V315, Punkte 180–182, „1–182“). Briefkasten ohne offene Einträge.
2. **Regel „Ein Termin zählt immer“ zu Ende gedacht (V314 f):** Die Lage im Briefkasten zeigte `es-n-ms1` „Termin: Stand vorgestellt“ (überfällig seit 04.12.) und `es-n-ms2` „liegt in keinem Sheet“. Jetzt stehen Vorgänge und Meilensteine eines Projekts mit Termin auch ohne Sheet in „Alle Aufgaben“ – Heimat ist das Projekt (`taskDesk.ts` `projectHome`, Schein-Sheet `project:<Id>`, Zeile „Projekt: E-Sources“, `isProjectHome`). Ruhende Projekte (fertig, abgebrochen, pausiert, Idee) zählen nicht. `mailDiag` nennt den Grund.
3. **Volltext aus Pages, Numbers, Keynote:** neu `iwaRead.ts` (Snappy, IWA-Stücke, Protobuf; Text aus `TSWP.StorageArchive` 2001–2099 Feld 3 und Text-Listen 6005/6201), `docText.textFrom('iwork')`, `App.tsx` liest iWork mit. Gegen die echte Numbers-Vorlage `docs/Arbeitspakete/Vorlagen/Nutzwertanalyse-Vorlage_es.numbers` geprüft: 2368 Zeichen, sauber.
4. **Excel ohne Grenze:** `sheetWindow.ts` (Excels Grenzen, Fenster 120 × 60, `windowStart`, `windowFollow`, `mergeIn`), `DocView.tsx` zeichnet nur das Fenster mit Platzhaltern, misst Zeilenhöhe/Spaltenbreite, Tastatur zieht das Fenster mit, `aria-rowcount`/`aria-rowindex`/`aria-colindex`.
5. Alter Test `v304` (C8) an die V314-Schreibweise `ticker={false}` angepasst. Prüfpunkte **180–182**, Handbuch Kap. 5 + Änderungsverzeichnis, Hilfe „New › Doc“ de/en, Lastenheft „Gebaut V315“, APP_VERSION V315, Live-Projekt V315.
6. Nicht geschafft: Kontrast dunkel (siehe Offen a).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (182 Punkte). Neu: **180** Meilensteine in „Alle Aufgaben“, **181** Suche findet Text in Pages/Numbers/Keynote, **182** große Excel-Tabellen ganz. Vorher Seite neu laden (Cmd+R).
