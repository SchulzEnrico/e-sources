# V321 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V321 · Nächster Chat: **V322 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V322 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V321“**, **F-276**, **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**36 Docs**: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312 und **V320 `eab4e164-0a06-4dba-80c6-a82b1775bb72`** – Knoten `bc654bf3-952b`, Tab `1c51e114-0dfb`, rev 7 = unverändert, PDF liegt in `docs/Arbeitspakete/V320_Aufgaben_verteilen.pdf`). Doc V272 Knoten `6b68f17f-6a96`: **199 Punkte**, Tabelle `memxwjne4af.2224`, **rev 110** (unverändert = „Befund“ leer); Kopf `.43` (Stand V321), `.281` („1–199“, mit `replace` als Markdown neu schreiben).
>
> **Zuerst – F-276 weiterbauen** (Doc V320, alle Fragen nach Vorschlag): (a) Einstieg **„Alle Aufgaben“** (Task Desk und Pad-Leiste, über die gewählten Karten aller Sheets, einmal verteilen ohne gespeicherten Plan – `SpreadDialog` ohne `view`, mit `ids`), (b) **Abschnitt 4** Personen und Teams: Kapazität (h/Woche), Arbeitstage und Abwesenheit sowie Teams in der Personenliste bearbeitbar (Rechnung in `plan.ts` nutzt schon `capacity`, `away`, `members`), (c) **Abschnitt 5 Pull:** Tagesvorrat ins Tagesboard, „Nächste holen“ am Board, Unerledigtes ins neue Tagesboard, alte leere Boards nach 7 Tagen archivieren (F11), (d) **Abschnitt 6:** Tour, Erklär-Katalog (de/en), Hilfe „Aufgaben verteilen“, englische Texte für `SPREAD_TEXT` in `terms.en.ts`, Prüfliste auf den Plan umstellen (F12, gleiche Termine plus Planzeile und Nachführen). Dann Doc V320 um „Gebaut V321/V322“ ergänzen und PDF neu.
>
> **Briefkasten:** zu Beginn und zwischendurch `docs/Briefkasten/an-Claude.json` (Block `lage` zuerst). Letzte Id **`v320-1`** (in V321 keine neuen Einträge). Am 07.12. prüfen, ob das Tagesboard „Prüfliste Testphase · Mo 07.12.“ in Enricos Browser entstand (Lage: `heute`, Board in den Aufgaben). Offen bei Enrico: Alt/⌥+N (v312-1), Prüfpunkt 175.
>
> **Offen sonst:** Import-Dialog (Project Desk › „Importieren …“) in den 13 alten Systemen nicht gemessen; Kontrast von Dialog „Verteilen …“ und Planzeile in Dunkel und den alten Systemen messen (Messweg V313 Lehre 11, `kontrastMessen`); (c)/(d) aus V319 unverändert.
>
> **Lehren:** wie V320 (26–41). Neu: (42) **StrictMode:** Im Entwicklungsmodus läuft das Aufräumen eines `useEffect` einmal sofort – dort nie `dialog.close()` aufrufen (löst `onClose` aus und schließt den gerade geöffneten Dialog); Fokus-Rückgabe mit `setTimeout` und nur, wenn der Fokus auf `body` liegt. (43) Eine Änderung an `terms.ts` lädt die Seite neu – offene Dialoge im Test-Browser sind danach zu. (44) Im Test-Browser: Pad links mit To-do-Liste „To-do-Liste“ (12 × „Verteil-Probe n V321“, Plan bis 13.12.) – nur Testdaten. Das ⋮ des Pads liegt im Überlauf: erst „Pad-Kopf: n weitere“, dann „Pad-Optionen“. (45) Neue Dateien unter `web/src` nie als Zwischendatei ablegen (Löschen ist gesperrt) – Reste nach `docs/Arbeitspakete/_to_delete/`.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte hinter **199** und ins Doc V272 (`(V322) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v321.test.ts` prüft `slice(195, 199)`, Länge 199 und APP_VERSION „V321“ – bei neuen Punkten/Version anpassen (`v320.test.ts` prüft nur noch „≥ 195“ und „≥ 320“).
>
> **Werkzeuge** wie V320 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **166** Dateien: erste Hälfte `head -83` (ohne `KEEP`), zweite `tail -n +84` mit `KEEP=1`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (bei neuer F-Nummer `gpm.test.ts` Z. 761 anpassen: jetzt 240 / 244); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V321:** **2012** grün (**166** `*.test.ts`, neu `v321.test.ts` 26; `v320`, `gpm` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V321 geschah

1. **Docs geprüft:** alle 36 ohne neue Kommentare, V272 rev 108 unverändert, V320 rev 7 ohne Antworten → alle zwölf Vorschläge gelten. Entscheidungs-Doc V320 als PDF in `docs/Arbeitspakete/`. Briefkasten ohne offene Einträge (Lage aus Enricos Browser: Prüfliste verteilt, 191 Punkte mit Termin).
2. **F-276 Verteilplan, Abschnitte 1–3** (Lastenheft F-276):
   - **Rechenkern** `workspace/planBase.ts` (Wahlen B1–B10, Standard, Laden) und `workspace/plan.ts`: Tage (Arbeitstage, Feiertage je Bundesland über `calendar.ts`, Freitage des Arbeitskalenders, Frei/Urlaub, Puffer), Reihenfolge (wichtig zuerst … lang zuerst, Vorgänger vor Nachfolger), Gewichte (gleichmäßig, anfangs/zum Ende mehr 1 : 1–3 : 1, feste Menge), Zuteilung nach Anzahl oder Stunden, Personen/Teams (gleich, Kapazität, abwechselnd, Abwesenheit), Warnung mit Vorschlägen, Übernehmen/Rückgängig, Stand, Nachführen, `morning` (erst nachführen, dann Tagesboards).
   - **Regel „Der Plan überschreibt nie, was du von Hand gesetzt hast“** (`planOwns`).
   - **Dialog „Verteilen …“** (`components/PlanBar.tsx` `SpreadDialog`) mit Vorschau, Warnung, „Übernehmen“; **Planzeile** (`PlanBar`) mit „Plan …“, „Neu verteilen“, „Plan beenden“, Meldung am Ort mit Rückgängig.
   - **Einstiege:** ⋮ des Pads (To-do, Kanban), Leiste „Mehrere …“ („Auswahl verteilen … (n)“, vorhandener Plan behält seine Wahlen).
   - Datenmodell `NoteView.plan` (`SheetPlan`), Aktionen `planApply`, `planUndo`, `planDrop`; `dayBoards`-Aktion führt jetzt zuerst nach.
3. **Im eingebauten Browser geprüft und dabei behoben:** leere Titel in der Vorschau, Fokus nach Esc/X (StrictMode, Lehre 42), Fokus nach „Übernehmen“ auf „Rückgängig“, Kanban ohne archivierte Spalten.
4. Prüfpunkte 196–199, Doc V272 (rev 110), Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft F-276 + „Gebaut V321“, APP_VERSION V321, Live-Projekt V321 (244 F-Punkte: 195 fertig, 19 teilweise, 26 offen).

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (199 Punkte). Neu: **196** Aufgaben verteilen, **197** Warnung, wenn die Zeit nicht reicht, **198** Planzeile, **199** Auswahl verteilen und Nachführen am Morgen. Vorher Seite neu laden (Cmd+R).
