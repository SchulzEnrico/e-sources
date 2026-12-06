# V314 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V314 · Nächster Chat: **V315 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V315 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V314“**, **F-267**, **F-248** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**35 Docs**, gleiche Liste; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **179 Punkte**, Tabelle `memxwjne4af.2224`, **rev 89** (unverändert = „Befund“ leer). Neue Zeilen wie V313; Text ersetzen: `{op: "replace", target: {kind: "find", text: "(1–179)"}, with: {from: {kind: "inline", content: "(1–180)"}, as: "markdown"}}`; Kopf `memxwjne4af.43` (Stand V314) mit `kind: "blocks"` + `ifHash` ersetzen (vorher `read` mit `{kind: "search", blocks: {first: "memxwjne4af.43"}}`).
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen. **Neu seit V314: Block `lage`** (nur in Claudes Datei, `mailDiag.ts`): offene Notizen mit Termin, Sheets, ob „Alle Aufgaben“ sie zeigt und Grund, Feierabend, Rad-Stellung, `zahl` (u. a. `terminNurImEntwurf`), und `erwaehnt` = jede Aufgabe mit offener Erwähnung samt Entwurf, Erinnerung und Verlauf. **Erst dort nachsehen, bevor du Enrico etwas fragst.** Achtung: Auch der eingebaute Browser schreibt die Datei (eigene Daten) – zum Lesen von Enricos Lage Test-Tabs im eingebauten Browser schließen und auf seinen nächsten Abgleich warten (alle 60 s). Antworten in `von-Claude.json` wie bisher (python, `.tmp` + `os.replace`). Letzte Id: **`v314-3`**. Offen beim Ende von V314: nichts (alle drei Antworten übernommen).
>
> **ZUERST:** Prüfen, ob Enrico Punkt 12/13 nach dem Neuladen bestätigt (in seinem Screenshot 15:18 stand Punkt 12 bereits unter „Alle Aufgaben“ – Funktion klappt). Seine Rückmeldung zum Aussehen der Zeile (Prüfpunkt 179) abwarten.
>
> **Offen danach:** (a) **Kontrast dunkel** wie hell messen (Messweg V313 „Lehren“ 11; alles ≥ 4,5 : 1) und hell in weiteren Ansichten (Task Desk, Project Desk, Dialoge). (b) **Alt/⌥+N** je nach Enricos Antwort (v312-1). (c) Dokumente: Volltext aus Pages/Numbers/Keynote (IWA = Snappy + Protobuf) für die Suche; Excel über 1000 Zeilen / 100 Spalten anzeigen (`DocView.tsx` `MAX_ROWS`/`MAX_COLS`, braucht virtuelles Rollen). (d) Dokumente-Liste im Portal/Pad, „Von Notiz lösen“. (e) Prüfpunkt 165 (Antworten auf fremden Kommentar), 175 (Kopfleiste). (f) Milestone-Notizen ohne Sheet (`es-n-ms1` überfällig) erscheinen nicht in „Alle Aufgaben“ – Frage an Enrico oder Regel klären.
>
> **Lehren:** wie V313. Neu: (15) Im eingebauten Browser landen neue Notizen im **aktiven** Reiter des Pads (bei mir „Recherche“). (16) Docs-`find` mit mehreren Treffern braucht einen längeren Text oder `nth`. (17) Das „Ei“ entsteht, wenn eine Knopfregel (Kopfleiste/Glas) Rundung und Höhe übernimmt – Segment-Knöpfe in Zeilen mit `:root[data-theme] .x.x > button.y.y` festnageln.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 179**) und ins Doc V272 (`(V315) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v314.test.ts` prüft `slice(175, 179)` und Länge 179 – bei neuen Punkten anpassen.
>
> **Werkzeuge** wie V313 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **159** Dateien: erste Hälfte `head -80` (mit `KEEP=1`), zweite `tail -n +81`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V314:** **1915** grün (**159** `*.test.ts`, neu `v314.test.ts` 12; `v286`, `v313` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V314 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 83 unverändert → jetzt rev 89 (Kopf V314, Punkte 176–179, „1–179“).
2. **Prüfpunkt 12/13 („Notiz steht nicht unter Alle Aufgaben“):** Ursache – die Prüfliste steht absichtlich nicht in „Alle Aufgaben“ (V286), das blendete auch Prüfpunkte mit eigenem Termin aus. Neue Regel **„Ein Termin zählt immer“** (`taskDesk.ts` `homes()`): `notAll` blendet nur Karten ohne Termin aus. Im eingebauten Browser mit Prüfpunkt 12 nachgestellt; Enricos Screenshot 15:18 zeigt ihn jetzt dort.
3. **Regel „Claude sieht, was die App sieht“:** `mailDiag.ts` + `mailbox.ts` – Block `lage` in `an-Claude.json`.
4. **Prüfpunkt 10 (Dokumente „zu groß“, Pages/Numbers):** keine feste Grenze mehr (`fitsStorage`, `storage.persist()`), Text ganz; neue Art `iwork` (petrol `#0e7490`, Symbol `docApple`, Vorschau aus `QuickLook/Preview.pdf` bzw. `preview.jpg`), Dateiauswahl nimmt `.pages`, `.numbers`, `.key`, `.ppt(x)`, `.heic`.
5. **Enrico 15:18 („nicht übersichtlich“, „Ei“):** „Alle Aufgaben“ einzeilig, Schild „Neu n“ statt Laufband (`CommentSigns ticker={false}`), Haken/„→ Morgen“ flach.
6. Briefkasten v314-1 bis v314-3; Prüfpunkte **176–179**, Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V314“, APP_VERSION V314, Live-Projekt V314.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (179 Punkte). Neu: **176** Termin zählt auch in der Prüfliste, **177** große Dokumente ohne Grenze, **178** Pages, Numbers, Keynote, **179** „Alle Aufgaben“ ruhig. Vorher Seite neu laden (Cmd+R).
