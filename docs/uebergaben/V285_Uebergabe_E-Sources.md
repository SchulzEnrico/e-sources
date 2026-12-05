# Übergabe V285 → V286 E-Sources

Stand: 05.12.2026 · Chat V285 · Nächster Chat: **V286 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V286 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V285“**, **F-269**, **F-268** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V284_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`). Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`: **jetzt 68 Punkte**, Spalte „Befund Enrico“ lesen (Tabelle `memxwjne4af.2224`). Stand V285: alle 32 ohne neue Kommentare, „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274.
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**, eingebauten Browser selbst mit `browser.show()` nach vorn holen. **„Wir bauen nach deinen Vorschlägen.“** **Nicht nach einem neuen Wunsch fragen.**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V286“. Online-Bau von V285 auf https://github.com/SchulzEnrico/e-sources/actions lesen. Neue Funktionen in den Erklär-Katalog.
>
> **NEU – Prüfliste in E-Sources (F-269):** `web/src/workspace/pruefliste.ts` (`PRUEFLISTE`, je Punkt `nr`, `titel`, `schritte`, `erwartet`). Beim Laden legt E-Sources die To-do-Liste „Prüfliste Testphase“ (Stern) an und ergänzt neue Nummern. **Jeder neue Prüfpunkt kommt ab jetzt hinten an `PRUEFLISTE`** (Schritt-für-Schritt, Nummer nie wiederverwenden) **und kurz ins Doc V272**. Werden alte Texte neu geschrieben: `PRUEF_REV` erhöhen und das alte Muster in `seedPruefliste` ergänzen (nur unveränderte Aufgaben ziehen nach).
>
> **Werkzeuge** wie V284 (Test-Gerüst aus V157 + `timeout 178` + `KEEP`-Zeile aus V279, Übersetzen mit `node $HOME/tp.js`), Liste jetzt **130** Dateien: erste Hälfte `head -65`, zweite `tail -n +66`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **233 / 237**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V285:** **1554** grün (**130** `*.test.ts`, neu `v285.test.ts` 17), Typen sauber. Dateiformat unverändert (Prüfliste = normale To-do-Liste und Notizen).

## Was in V285 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer. **Online:** Bau V284 erfolgreich (Lauf #322).
2. **Browser-Prüfungen aus V284 nachgeholt:** Punkt 60 ✓ (Fokus auf der 13. Aufgabe, „weniger zeigen“ bleibt), V in To-do ✓, V und erledigt im Kanban ✓, „· Entwurf“ in Hell (18:1) und Amiga (21:1) über das echte Design-Menü ✓.
3. **Rückmeldungen Enrico, als allgemeine Regeln:**
   - 18:13 „Schrift in den Stacks usw. kann größer“ → **Lesbare Mindestgröße**: `--fs-name` 13 px (Namen in Listen/Leisten), `--fs-aside` 12 px (Zähler, Zustand, Schilder); Stack 170 px breit.
   - 18:17/18:19/18:27/18:35 → **F-269**: Prüfliste 1–68 im Doc V272 und als To-do-Liste in E-Sources (Schritt-für-Schritt, öffnet beim ersten Mal als Pad); **mehrere Zeilen/Tabellenzeilen einfügen = je Zeile eine Aufgabe** (To-do und Kanban, HTML-Tabellen zuerst, Rückgängig löscht genau diese).
   - 18:34/18:35/18:39 → **Ein Umschalt-Rad sieht überall gleich aus**: Überschrift-Rad ohne Leistenknopf und ohne altes Auswahl-Band (`.rpick__band`), 22 px, 14 px, Fokus-Ring am Glas.
4. **Gefundene Fehler als Regeln:** Chips in der schmalen Task-Desk-Leiste brachen pro Buchstabe um → `flex: none`; Leiste und Meldung bei V/erledigt/entfernt stehen jetzt auch in To-do, Kanban, Matrix am Ort (`Sh.noticeSpot`); Rückgängig aus einer Meldungszeile sucht den Fokus ab der Liste; „erst speichern, dann merken“ (Merker `esource.pruefliste.v2`).
5. Handbuch (Kap. 2, 5, Änderungsverzeichnis), Erklär-Katalog `tdNew`, Lastenheft F-269 + „Gebaut V285“, APP_VERSION V285, Live-Projekt V285 (237 F-Punkte, 189 fertig, 18 teilweise, 26 offen).

## Offen für V286

- Rückmeldung zu V285 (Prüfliste, Einfügen, Überschrift-Rad, Schriftgrößen).
- Doc V272: Punkte 1–65 stehen dort noch in der kurzen Fassung – bei Gelegenheit an die Schritte aus `pruefliste.ts` angleichen (Spalte „Befund“ erhalten).
- Prüfen, ob andere alte `rpick`-Räder (Uhr, Kalender, Timer) noch ein eckiges Auswahl-Band tragen – gleiche Regel anwenden, falls sie als Umschalter dienen.
- Lesbare Mindestgröße weiter durchziehen: im Browser alle Texte < 12 px messen (Messskript wie V285: Elemente mit Text, `fontSize < 12`); bewusst klein bleiben nur Zierschrift (Lasche „PULL TO SEARCH“) und Zählpunkte.
- Durchgang Notiz → Kanban-Karte über V, dann im Board als Kartenfenster (V285 nicht fertig, Locator für den Notizblock-Eintrag fehlte: Einträge links haben `data-note`?).
- „Alle offen“ zeigt jetzt auch die 68 Prüfaufgaben (79 weitere) – ggf. Filter „ohne Prüfliste“ überlegen, wenn Enrico es stört.
- Frage an Enrico (ohne Antwort so lassen): Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später; F-253 Schritt 6 ruht; Fragen aus V260/V267.
- Testdaten auf 127.0.0.1: neue To-do-Liste „To-do-Liste“ (Punkte 62–66), „Prüfliste Testphase“, „Prüfkarte K“ steht jetzt in „Erledigt“, Eingang 16 Testaufgaben.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (68 Punkte, Schritt für Schritt). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F).
