# V289 – Übergabe E-Sources

Stand: 05.12.2026 · Chat V289 · Nächster Chat: **V290 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V290 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V289“**, **F-273**, **F-272** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V284_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`). Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`: **jetzt 78 Punkte**, Spalte „Befund Enrico“ lesen (Tabelle `memxwjne4af.2224`, **rev 12**; leere Zelle hat `h='e3b0c442'`). Doc V282 Knoten `49709289-ad07` (`engine: "prose"`, Lesen mit `payload: {kind: "view", outline: true}`, rev 6). Stand V289: alle 32 ohne neue Kommentare (neueste weiter 28./29.11.), „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274 (Ergebnis V289: `null`).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, eingebauten Browser selbst mit `browser.show()` nach vorn holen (V289: blieb `false` – Fokus-Prüfungen gingen nicht, Funktion per Seitenskript geprüft). **„Wir bauen nach deinen Vorschlägen.“** **Nicht nach einem neuen Wunsch fragen.**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V290“. Online-Bau von V289 auf https://github.com/SchulzEnrico/e-sources/actions im eingebauten Browser lesen. **Neu V289:** `browser.tabs.create(url)` druckt die ganze Seite (sehr lang) – besser `browser.tabs.create('about:blank')` und dann `goto(url)` + Bildschirmfoto (grüner Haken + Dauer). Neue Funktionen in den Erklär-Katalog.
>
> **Prüfliste (F-269):** neue Prüfpunkte hinten an `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (Nummer nie wiederverwenden; ☑ immer mit U+FE0E) **und kurz ins Doc V272** (Zeile per `insert` mit `side: "end"` an Tabelle `memxwjne4af.2224`, `as: "blocks"`, vier Zellen; Kopfzeile per `find` „(1–78)“ ersetzen, „(V289) “ ebenso). `PRUEF_REV` steht auf **4**.
>
> **Werkzeuge** wie V285 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `timeout 178` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`), Liste jetzt **134** Dateien: erste Hälfte `TESTS="$(head -67 $HOME/all.txt | tr '\n' ' ')"`, zweite `KEEP=1 TESTS="$(tail -n +68 …)"`. Ausgabe immer in eine Datei umleiten und nur `FAIL`-Zeilen mit `cut -c1-250` zeigen (Quelltext-Tests drucken sonst ganze Dateien). **Typprüfung ganz:** `timeout 175 npx tsc --noEmit -p .`. Neue Dateien: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, mit `device_commit_files` ins Repo. **Prüfen ohne sichtbaren Browser:** Notiz per `window.dispatchEvent(new CustomEvent('es-note-open', {detail: id}))` öffnen, im Kartenfenster `.cardwin` per `page.evaluate` klicken/lesen. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **237 / 241**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V289:** **1612** grün (**134** `*.test.ts`, neu `v289.test.ts` 14), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V289 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ in allen 76 Zeilen leer, Doc V282 unverändert, Feedback `null`, keine Rückmeldung im Chat. **Online:** Bau V288 erfolgreich (Lauf #326, 1 min 29 s).
2. **F-272 weiter – Aufgaben-Sheet als Dokument (Vorschlag Claude):** `noteDocx.ts`: `taskChapters` (Haken ☐/☑︎ vor dem Kapitel-Titel, `openOnly` lässt erledigte Aufgaben samt Unter-Aufgaben weg, leer gewordene Kanban-Spalten fallen weg), `CHECK_OPEN`/`CHECK_DONE`, `addNote` mit `mark`. Im ⋮ des Pads bei Aufgaben-Sheets neu **„Nur offene Aufgaben als Text-Dokument“** (ausgegraut ohne offene Aufgabe). `notes.ts` `activeIdsIn` – „Sheet als Text-Dokument“ zählt nur aktive Kanban-Spalten (offen aus V288 erledigt). `DocNewRequest.openOnly`.
3. **F-273 neu – Punkte einer Notiz als Aufgaben (Vorschlag Claude, Notizen → Tasks):** `workspace/noteTasks.ts` (`openPoints`, `taskTargets`, `splitPoints`, `pointBody`), `components/NoteTaskOut.tsx` in den Details der Notiz (nach „Erwähnt in“), Aufbau wie „+ Dokument …“. Regel: gleiche Aufgabe im Ziel wird übersprungen.
4. **Fehler beim Bau gefunden und behoben:** `Sh.addTask` maskierte den Text – der Verweis wurde `\[\[…\]\]`. Neuer Schalter `bodyMd` (Aktion `sheetAdd`). Im Browser geprüft: Prüfnotiz → 2 Aufgaben in „Eingang“ mit Verweis, „Erwähnt in (2)“, zweites Mal „Alle Punkte stehen schon …“, Rückgängig entfernt beide.
5. Prüfpunkte **77–78**, Doc V272 ergänzt (rev 12, „(1–78)“, „(V289)“), Handbuch (Kap. 5, Änderungsverzeichnis), Hilfe „Dokumente“ und „Aufgaben“ (de/en), Erklär-Katalog `noteTaskOut` neu und `docNewHere` ergänzt (de/en), Lastenheft F-272, F-273, „Gebaut V289“, APP_VERSION V289, Live-Projekt V289 (241 F-Punkte, 193 fertig, 18 teilweise, 26 offen).

## Offen für V290

- Rückmeldung zu V287–V289 (Wiederholen, Dokument aus Notiz/Sheet, Haken, Punkte als Aufgaben, Fokus nach dem Schließen).
- Fokus-Prüfung „Punkte als Aufgaben“ (Esc in der Auswahl → Knopf; nach Wahl Fokus am Knopf) im sichtbaren Browser nachholen.
- F-273 Ideen: Punkt in der Notiz nach dem Übernehmen als Verweis auf die neue Aufgabe markieren (Rückweg von der Notiz zur Aufgabe); Fälligkeit/Zuständig der Notiz wahlweise mitgeben.
- F-271 weiter: künftige Termine wiederkehrender Aufgaben in Kalender/„Demnächst“; Ende einer Serie – erst nach Enricos Rückmeldung.
- Doc V272: Punkte 1–65 noch in der kurzen Fassung – bei Gelegenheit an `pruefliste.ts` angleichen (Spalte „Befund“ erhalten).
- Frage an Enrico (ohne Antwort so lassen): Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später; F-253 Schritt 6 ruht; Fragen aus V260/V267.
- Testdaten auf localhost: neu die Notiz **„Prüfnotiz Punkte“** (Id `pruef-punkte-v289`, in „Eingang“, darf weg); aus V288 „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“. „Prüfnotiz Dokumente“ weiter mit „Wiederholen: täglich“.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (78 Punkte, Schritt für Schritt; steht nicht in „Alle Aufgaben“). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **77** Aufgaben-Sheet als Dokument mit Haken · **78** Punkte einer Notiz als Aufgaben.
