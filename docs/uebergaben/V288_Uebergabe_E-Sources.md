# V288 – Übergabe E-Sources

Stand: 05.12.2026 · Chat V288 · Nächster Chat: **V289 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V289 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V288“**, **F-272**, **F-271** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V284_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`). Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`: **jetzt 76 Punkte**, Spalte „Befund Enrico“ lesen (Tabelle `memxwjne4af.2224`, **rev 9**). Doc V282 Knoten `49709289-ad07` (`engine: "prose"`, rev 6). Stand V288: alle 32 ohne neue Kommentare (neueste weiter 28./29.11.), „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274 (im eingebauten Browser Tab mit `about:blank` öffnen, dann `goto('http://localhost:2910/scripts/kontrastMesser.js')`, `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` – Ergebnis V288: `null`).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, eingebauten Browser selbst mit `browser.show()` nach vorn holen (V288: anfangs `false`, später `true`). **„Wir bauen nach deinen Vorschlägen.“** **Nicht nach einem neuen Wunsch fragen.**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V289“. Online-Bau von V288 auf https://github.com/SchulzEnrico/e-sources/actions im eingebauten Browser lesen (`browser.tabs.create(url)`; die Liste liefert `[role=listitem]` nur in der ersten Ladung – sonst Bildschirmfoto: grüner Haken + Dauer). Neue Funktionen in den Erklär-Katalog.
>
> **Prüfliste (F-269):** neue Prüfpunkte hinten an `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (Nummer nie wiederverwenden) **und kurz ins Doc V272** (Zeile per `insert` mit `side: "end"` an Tabelle `memxwjne4af.2224`, `as: "blocks"`, vier Zellen; Kopfzeile per `find` „(1–76)“ ersetzen). `PRUEF_REV` steht auf **4**.
>
> **Werkzeuge** wie V285 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `timeout 178` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js` – ca. 6 s), Liste jetzt **133** Dateien (`ls src/workspace/*.test.ts | xargs -n1 basename | sed 's/.test.ts//' > $HOME/all.txt`): erste Hälfte `TESTS="$(head -67 $HOME/all.txt | tr '\n' ' ')"`, zweite `KEEP=1 TESTS="$(tail -n +68 …)"`. Zählen: `awk '/grün/{g+=$1} END{print g}'`. **Typprüfung ganz:** `timeout 175 npx tsc --noEmit -p .` (ca. 35 s). Neue Testdatei: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, mit `device_commit_files` ins Repo. Emojifähige Zeichen wie ☑ brauchen U+FE0E dahinter (Test `textzeichen`). **Menüs in schmalen Pads im Browser öffnen:** erst den Überlauf „Pad-Kopf: n weitere …“ des richtigen Pads anklicken (`force: true`; das Pad über die **kleinste** Anzahl Eltern-Stufen bis zu einem eindeutigen Text finden), dann „Pad-Optionen“. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **236 / 240**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V288:** **1598** grün (**133** `*.test.ts`, neu `v288.test.ts` 16), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V288 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ in allen 74 Zeilen leer, Doc V282 unverändert, Feedback `null`, keine Rückmeldung im Chat. **Online:** Bau V287 erfolgreich (Lauf #325, 1 min 48 s).
2. **F-272 weiter – „Sheet als Text-Dokument“ (Vorschlag Claude):** ⋮ des Pads (bei leerem Sheet ausgegraut, mit Hinweis). `workspace/noteDocx.ts`: `addNote` (Ebene des Titels wählbar), `notesBody`/`notesDocx` (Name des Sheets als Überschrift 1, je Notiz ein Kapitel, Text-Überschriften eine Stufe tiefer bis „heading 4“, leere Notizen fallen weg, Quellen gesammelt und ohne doppelte Adresse), `chaptersOf` (Unter-Notizen hinter der Eltern-Notiz, Kreise sicher), `boardChapters` (Kanban: je aktive Spalte ein Kapitel, archivierte/leere fehlen). `DocNewRequest.kind` `sheet` + `sheet`, App `newBlankDoc('sheet', …)`. „Aus dem Kartenfenster“ war schon da (Kartenfenster nutzt `NoteTab` mit „+ Dokument …“).
3. **Regel „Fokus zurück zum Auslöser“ für alle Dokumentfenster:** `docBack` in `App.tsx` (Layout-Effekt beim Öffnen: Anker aus `newBlankDoc`/`pickDocs` oder fokussiertes Element), `closeDocDialog` setzt den Fokus mit `focusShown` zurück – auch in eine zugeklappte Kopfleiste. Abgebrochene Dateiwahl löscht den Anker. Im Browser geprüft: nach Esc Fokus auf „Pad-Optionen“, Leiste offen; zweites Esc schließt die Leiste.
4. **↻ nicht vorlesen:** in `SheetViews.tsx` (Zeichen), `Pad.tsx` (Notizblock-Liste), `TaskDesk.tsx` je `<span aria-hidden="true">↻</span>` + Wort.
5. **Fehler behoben:** Dokument „aus dieser Notiz“ ohne Titel hieß „Neue Tabelle“ – Rückfall jetzt `kind === 'excel' ? sheetName : textName`.
6. Prüfpunkte **75–76**, Doc V272 ergänzt (rev 9, Kopf „(1–76)“, Zeile „Stand … (V288)“), Handbuch (Kap. 5, Änderungsverzeichnis), Hilfe `docs` (de/en), Erklär-Katalog `docNewHere` (de/en), Lastenheft F-272 + „Gebaut V288“, APP_VERSION V288, Live-Projekt V288 (240 F-Punkte, 192 fertig, 18 teilweise, 26 offen).

## Offen für V289

- Rückmeldung zu V287/V288 (Wiederholen, Dokument aus Notiz, „Sheet als Text-Dokument“, Fokus nach dem Schließen).
- F-271 weiter: künftige Termine wiederkehrender Aufgaben im Kalender der Kanban-Ansicht und in „Demnächst“ andeuten; Ende einer Serie („bis …“) – erst nach Enricos Rückmeldung.
- F-272 Vorschlag: To-do-Sheet als Dokument mit Haken ☐/☑ vor jedem Kapitel; erledigte Aufgaben wahlweise weglassen. Kanban mit nur archivierten Karten: Menüpunkt ist aktiv, Dokument hat dann nur den Titel (Zähler im ⋮ nimmt `idsIn`) – bei Gelegenheit nur aktive Spalten zählen.
- Doc V272: Punkte 1–65 noch in der kurzen Fassung – bei Gelegenheit an `pruefliste.ts` angleichen (Spalte „Befund“ erhalten).
- Frage an Enrico (ohne Antwort so lassen): Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später; F-253 Schritt 6 ruht; Fragen aus V260/V267.
- Testdaten auf 127.0.0.1: neu die Dokumente „Notizblock 2.docx“, „Notizblock 2 2.docx“ und „Kanban-Board.docx“ (aus den Prüfungen, dürfen weg). „Prüfnotiz Dokumente“ weiter mit „Wiederholen: täglich“, fällig 06.12.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (76 Punkte, Schritt für Schritt; steht nicht in „Alle Aufgaben“). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **75** Ganzes Sheet als Text-Dokument · **76** Dokument schließen: Fokus zurück.
