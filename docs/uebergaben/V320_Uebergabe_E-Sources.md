# V320 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V320 · Nächster Chat: **V321 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V321 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V320“**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (jetzt **36 Docs**: die 35 bisherigen plus **Entscheidungs-Doc V320 „Aufgaben verteilen“ `eab4e164-0a06-4dba-80c6-a82b1775bb72`** – Knoten `bc654bf3-952b`, Fragen-Tabelle F1–F12 Spalte „Antwort Enrico“, rev 7 = unverändert). Doc V272 Knoten `6b68f17f-6a96`: **195 Punkte**, Tabelle `memxwjne4af.2224`, **rev 108** (unverändert = „Befund“ leer); neue Zeilen wie V313, `find`-Ersetzungen „(1–195)“, Kopf-Ende „(Punkte 192–195).“ und „Stand 06.12.2026 (V320)“.
>
> **Zuerst:** (1) Entscheidungs-Doc V320 als PDF nach `docs/Arbeitspakete/` (gitignore) – `mcp__Claude_Docs__export` liefert base64 und ist groß: lieber `format: "markdown"` holen und auf dem Gerät in PDF wandeln, oder als Blob anlegen. (2) Enricos Antworten im Doc lesen („io“ = Vorschläge übernehmen; ohne Antwort gilt der Vorschlag – Enrico 18:44: „dann bauen wir das erstmal nach deinem Vorschlag“, 18:45: „lieber gewissenhaft und detaillierter an Möglichkeiten als schnell schnell“). Dann **F-Nummer ins Lastenheft** (Verteilplan, F-276) und **bauen nach Abschnitt 1–3** des Docs: Rechenkern `plan.ts` (auf `dayBoards.ts` aufbauen), Dialog „Verteilen …“ mit Vorschau, gespeicherter Plan mit Planzeile und Nachführen. Danach 4–6.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst). Letzte Id **`v320-1`** (Befehl `termine` – hat die Prüfliste verteilt: Lage 17:50 „offenMitTermin 191“; prüfen, ob das aus Enricos Browser kam und ob am 07.12. das Tagesboard „Prüfliste Testphase · Mo 07.12.“ entstand). Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Offen sonst:** Import-Dialog (Project Desk › „Importieren …“) in den 13 alten Systemen noch nicht gemessen; (c)/(d) aus V319 unverändert.
>
> **Lehren:** wie V319 (26–37). Neu: (38) In „Design anpassen“ verwirft **Esc** die Vorschau – immer mit **„Fertig“** schließen. (39) Briefkasten-Befehle ohne `text` schreiben, wenn ältere geöffnete Fassungen sie nicht kennen (die übernehmen nur Einträge mit text/erledigt/abhaken). (40) `kontrastMessen` zählt im Kartenfenster nur den sichtbaren Teil – Helfer „durch“ schiebt `.note--draft`/`.cardwin__comments` per `scrollTop` (nie Räder). (41) Im Test-Browser liegt jetzt ein Matrix-Pad „Eisenhower-Matrix“ im Task Desk mit „Matrix-Probe 2 V320“ (nur Testdaten); Test-Browser wieder „Dunkel“.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **195** und ins Doc V272 (`(V321) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v320.test.ts` prüft `slice(191, 195)`, Länge 195 und APP_VERSION „V320“ – bei neuen Punkten/Version anpassen (`v319.test.ts` prüft nur noch „≥ 191“ und „≥ 319“).
>
> **Werkzeuge** wie V319 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **165** Dateien: erste Hälfte `head -83` (mit `KEEP=1`), zweite `tail -n +84`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761 anpassen: jetzt 239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V320:** **1986** grün (**165** `*.test.ts`, neu `v320.test.ts` 12; `v319` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V320 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 104 → 108 (Punkte 192–195). Briefkasten ohne offene Einträge.
2. **Kontrast Task Desk mit Kanban-/Matrix-Karte** (Offen e): hell/dunkel und alle 13 alten Systeme, dazu Feedback und Mitteilungen. Behoben (Ende `App.css`, Block V320): Schlagwort ohne Farbe, „aus Einsätzen“, Matrix-Kartentitel dunkel, Matrix-Feldnamen, „Gespeichert“-Leiste (NeXT), Mitteilungen in Amiga/Ubuntu (1 : 1 → Fenster nimmt `--root-*`), Editor-Knöpfe 10,8 → 12 px. Nachgemessen 0 Fehler.
3. **Fehler gefunden:** neue Aufgabe in der persönlichen Matrix verschwand bei gesetztem Projekt-Filter (bekam das Desk-Projekt) – Regel `showsProjectNotes` in `addTask`.
4. **Enrico 18:38:** Prüfliste auf Mo 07.12.–So 13.12. verteilt, Tagesboard jeden Morgen – `dayBoards.ts`, Aktion `dayBoards`, Hook in `NewsBell`, Briefkasten-Befehl `termine` (v320-1).
5. **Enrico 18:44/18:45:** Verteilfunktion allgemein und gründlich → Entscheidungs-Doc V320 mit 10 Bausteinen, 3 Optionen (Vorschlag B: Verteilplan am Sheet), Rechenweg, 12 Fragen, 6 Bauabschnitte.
6. Prüfpunkte 192–195, Handbuch, Lastenheft „Gebaut V320“, APP_VERSION V320, Live-Projekt V320.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (195 Punkte, jetzt mit Terminen 07.–13.12.). Neu: **192** Matrix-Aufgabe bleibt stehen, **193** Karten und Mitteilungen lesbar, **194** Prüfliste verteilt, **195** Tagesboard jeden Morgen.
