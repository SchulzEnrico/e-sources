# V287 – Übergabe E-Sources

Stand: 05.12.2026 · Chat V287 · Nächster Chat: **V288 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V288 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V287“**, **F-272**, **F-271**, **F-270** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V284_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`). Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`: **jetzt 74 Punkte**, Spalte „Befund Enrico“ lesen (Tabelle `memxwjne4af.2224`, rev 6). Stand V287: alle 32 ohne neue Kommentare (neueste weiter 28./29.11.), „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274 (im eingebauten Browser `http://localhost:2910/scripts/kontrastMesser.js` öffnen, `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` – Ergebnis V287: `null`).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, eingebauten Browser selbst mit `browser.show()` nach vorn holen (V287: gab `true`). **„Wir bauen nach deinen Vorschlägen.“** **Nicht nach einem neuen Wunsch fragen.**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V288“. Online-Bau von V287 auf https://github.com/SchulzEnrico/e-sources/actions im eingebauten Browser lesen (`browser.tabs.create(url)`, erste Zeile `[role=listitem]` bzw. Status-Text). Neue Funktionen in den Erklär-Katalog.
>
> **Prüfliste (F-269):** neue Prüfpunkte hinten an `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (Nummer nie wiederverwenden) **und kurz ins Doc V272** (Zeile per `insert` mit `side: "end"` an Tabelle `memxwjne4af.2224`, `as: "blocks"`, vier Zellen; Kopfzeile per `find` „(1–74)“ ersetzen). `PRUEF_REV` steht auf **4**.
>
> **Werkzeuge** wie V285 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `timeout 178` und die `KEEP`-Zeile aus V279 per `sed`; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js` – ca. 6 s), Liste jetzt **132** Dateien (`ls src/workspace/*.test.ts | xargs -n1 basename | sed 's/.test.ts//' > $HOME/all.txt`): erste Hälfte `KEEP=1 TESTS="$(head -66 $HOME/all.txt | tr '\n' ' ')"`, zweite `tail -n +67`. Zählen: `awk '/grün/{g+=$1} END{print g}'`. **Typprüfung ganz:** `timeout 175 npx tsc --noEmit -p .` läuft jetzt in ca. 35 s durch. Neue Testdatei: in der Cloud schreiben, nach `/mnt/user-data/outputs/` kopieren, mit `device_commit_files` ins Repo. **Neu V287:** emojifähige Zeichen wie ☑ brauchen U+FE0E dahinter (Test `textzeichen`) – auch in Texten für Word. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **236 / 240**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V287:** **1582** grün (**132** `*.test.ts`, neu `v287.test.ts` 17), `npx tsc --noEmit -p .` sauber. Dateiformat: neues optionales Feld `Note.repeat` (`'day' | 'workday' | 'week' | 'month' | 'year'`, geladen in `noteObjects.ts`, im Entwurf über `DRAFT_FIELDS`/`parseDraft`).

## Was in V287 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ in allen 71 Zeilen leer, Doc V282 unverändert, Feedback leer, keine Rückmeldung im Chat. **Online:** Bau V286 erfolgreich (Lauf #324, 1 min 30 s).
2. **Regel „Schalter im Menü zeigen ihren Zustand nur mit dem echten Häkchen“:** „Abnahme nötig“ im ⋮ des Pads hatte Symbol `check` → jetzt `show` (Auge, wie „in Prüfung“). Test in `v287.test.ts` sucht `<Item icon="check|tick" … checked=`.
3. **Regel „Ein Fenster öffnet immer oben“ gemessen:** Dokument aus der Notiz öffnet oben, Fokus auf dem X (40 px); „Bearbeiten“ und „Entscheidung vorbereiten“ rollen nichts weg – nichts zu ändern. (Beobachtung: Eine Notiz im kleinen Notizblock mit aufgeklappten Details öffnet zur Schreibfläche gerollt – so gewollt seit V277, Details-Zeile dann außer Sicht.)
4. **F-271 Wiederkehrende Aufgaben (Vorschlag Claude):** Rad „Wiederholen“ hinter „fällig am“ in der Notiz (`NoteTab.tsx`). `workspace/repeat.ts` (`nextDue`, `repeatNote`, `reopenChecks`), eingehängt in `notes.ts` `setState` und `confirmReview`, `sheets.ts` `moveCard` (Kanban: zurück in die erste offene Spalte). Meldung + Rückgängig über `components/repeatDone.ts` in To-do (`SheetViews.tsx`), Kanban, Matrix und Notiz (auch beim Speichern eines Entwurfs). Zeichen „↻ …“ in `Signs`, Notizblock-Liste (`Pad.tsx`) und „Alle Aufgaben“ (`TaskDesk.tsx`, vorgelesen als Wort). Im Browser geprüft: Rad, Erledigen → offen, fällig +1 Tag, einmalige Erinnerung mitgerückt, Meldung am Ort, Rückgängig, Lesbarkeit Dunkel/Hell/Amiga ohne Fehler.
5. **F-272 Text-Dokument aus einer Notiz (Vorschlag Claude):** „+ Dokument …“ › „Text-Dokument aus dieser Notiz“ (`NoteDocs.tsx`, `DocNewRequest.kind` `note`, App `newBlankDoc`). `workspace/noteDocx.ts`: Titel genau einmal als Überschrift 1 (Regel), heading 1–3, •/1./☐/☑, fett/kursiv/Code, Word-Hyperlinks, Verweise mit aktuellem Titel, Zitat, Bild-Hinweis, „Quellen“. Im Browser geprüft (Prüfnotiz → Dokument mit Quellen).
6. Prüfpunkte **72–74**, Doc V272 ergänzt, Handbuch (Kap. 5, Änderungsverzeichnis), Hilfe `repeatTask` und `docs`, Erklär-Katalog `ntRepeat` und `docNewHere` (de/en), Symbol `repeatTask: 'sync'`, Lastenheft F-271/F-272 + „Gebaut V287“, APP_VERSION V287, Live-Projekt V287 (240 F-Punkte, 192 fertig, 18 teilweise, 26 offen).

## Offen für V288

- Rückmeldung zu V287 (Wiederholen, Dokument aus Notiz, Auge-Symbol).
- F-271 weiter: wiederkehrende Aufgaben im Kalender der Kanban-Ansicht und in „Demnächst“ als künftige Termine andeuten (heute nur der nächste Termin); Ende einer Serie („bis …“) – erst nach Enricos Rückmeldung.
- F-272 weiter: „Text-Dokument aus dieser Notiz“ auch aus dem Kartenfenster und für mehrere Notizen (z. B. ganzer Notizblock als ein Dokument mit Kapiteln) – Vorschlag.
- Symbol ↻ in Zeichen ist sichtbar Teil des Texts; Bildschirmleser lesen es mit (nur „Alle Aufgaben“ liest das Wort allein) – bei Gelegenheit `aria-hidden` um das Zeichen.
- Doc V272: Punkte 1–65 noch in der kurzen Fassung – bei Gelegenheit an `pruefliste.ts` angleichen (Spalte „Befund“ erhalten).
- Frage an Enrico (ohne Antwort so lassen): Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später; F-253 Schritt 6 ruht; Fragen aus V260/V267.
- Testdaten auf 127.0.0.1: „Prüfnotiz Dokumente“ hat jetzt „Wiederholen: täglich“ und fällig 06.12. (vorher 05.12.), Erinnerung 13.12. 14:30; neues Dokument „Prüfnotiz Dokumente.docx“ hängt an ihr. „Neue Notiz“ liegt als Karte im „Kanban-Board“, Eingang 16 Testaufgaben.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (74 Punkte, Schritt für Schritt; steht nicht in „Alle Aufgaben“). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **72** Wiederkehrende Aufgabe · **73** Schalter im ⋮ ohne falsches Häkchen · **74** Text-Dokument aus einer Notiz.
