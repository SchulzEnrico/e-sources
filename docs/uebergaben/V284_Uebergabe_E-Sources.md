# Übergabe V284 → V285 E-Sources

Stand: 05.12.2026 · Chat V284 · Nächster Chat: **V285 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V285 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V284“**, **„Gebaut V283“**, **F-268** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V283_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`). Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: Knoten `6b68f17f-6a96`, Spalte „Befund Enrico“; Doc V282 Knoten `49709289-ad07` (`engine: "prose"`). Stand V284: alle 32 ohne neue Kommentare (neueste weiter vom 28./29.11.), „Befund Enrico“ leer. Feedback in E-Sources nur lesend prüfen wie V274.
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12. weiter.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„Du sollst so automatisiert laufen wie möglich“** – nicht fragen, wo es nicht nötig ist; den eingebauten Browser für Fokus-Prüfungen selbst mit `browser.show()` nach vorn holen (gibt `false` zurück, wenn das Seitenfeld gerade etwas anderes zeigt – dann ohne Browser weiterbauen und den Punkt in die Prüfliste). **„Wir bauen nach deinen Vorschlägen.“**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Docs V272 und V282) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V285“. Online-Bau von V284 auf https://github.com/SchulzEnrico/e-sources/actions im eingebauten Browser lesen. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V282/V283 (Test-Gerüst aus V157 + `timeout 178` + `KEEP`-Zeile aus V279, Übersetzen mit `node $HOME/tp.js`), Liste jetzt **129** Dateien: erste Hälfte `head -64`, zweite `tail -n +65`. Zählen: `awk '/grün/{g+=$1} END{print g}'` über die Ausgabe. Quelltext-Tests lesen Dateien mit dem `read`-Helfer aus `v281.test.ts` (nicht `import.meta.url`). Desk-Rad „Arbeitsweise dieses Desks“: Klick = nächster, Umschalt+Klick = voriger (Pfeile allein schalten nicht um). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **232 / 236**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V284:** **1537** grün (**129** `*.test.ts`, neu `v284.test.ts` 10), Typen der geänderten Dateien sauber. Dateiformat unverändert.

## Was in V284 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer, Doc V282 ohne neue Antwort; keine Rückmeldung im Chat. **Online:** Bau V283 erfolgreich (Lauf #321, 1 min 49 s).
2. **F-268 Feinschliff:** „Erwähnt in“ zählt Verweise schon im Entwurf (`noteRefs.ts` `mentionsLive`), Eintrag mit Zusatz „Entwurf“ und gestricheltem Rand; gespeicherte Verweise stehen vorn. Im Browser geprüft.
3. **Durchgang im Browser:** Verweis über „[[“ und über den Knopf „Verweis“ sauber; Dokument aus dem Chip öffnen → umbenennen (Endung bleibt, „Rückgängig“ am Ort) → Esc → Fokus zurück auf dem Chip, Chip mit neuem Namen. „SieheP“ in „Recherche Wärmepumpen“ ist ein Rest alter Testdaten, kein Fehler. Quellen über „+ Quelle“ hängen sofort (kein Entwurf) – Zähler im Portal-Kopf stimmt.
4. **Allgemeine Regeln (gefundene Fehler):**
   - **Gleicher Aufbau:** Taste **V** „Verschieben nach …“ jetzt auch im **Notizblock** (Leiste direkt unter dem Eintrag).
   - **Nach dem Verschieben ist Rückgängig erreichbar:** `MoveToBar` setzt den Fokus auf „Rückgängig“ (alle Sheets); im Notizblock steht die Meldung an der Stelle des Eintrags, auch wenn die Liste leer wird.
   - **Rückgängig stellt die alte Stelle her:** `sheets.ts` `spotOf` / `moveToSheet(…, at)`, Aktion `sheetMoveTo` mit `at` (Liste: Platz; Kanban: Spalte + Platz). Vorher kam der Eintrag ans Ende.
   - **Nach „mehr zeigen“ geht es beim ersten neuen Eintrag weiter:** Task Desk „n weitere zeigen“ (auch die schmale Leiste jetzt auf 12 begrenzt) und Kalender im Board „+ n weitere“.
5. Handbuch 5 + Änderungsverzeichnis, Erklär-Katalog `moveTo` neu und `noteMentions` ergänzt, Lastenheft F-268/F-267 + „Gebaut V284“, APP_VERSION V284, Live-Projekt V284 (236 F-Punkte, 188 fertig, 18 teilweise, 26 offen).

## Offen für V285

- Rückmeldung zu F-268 und zu V284 (Doc V282, Chat).
- **Im Browser nachholen** (V284 war der Browser zuletzt nicht sichtbar): „n weitere zeigen“ im Task Desk mit „Alle offen“ und > 12 Aufgaben (Fokus auf der 13. Aufgabe); V im Kanban und in der To-do-Liste (Fokus auf „Rückgängig“, zurück an alte Stelle); Lesbarkeit „· Entwurf“ in Hell und einer Retro-Darstellung über das echte Design-Menü (nur `data-theme` umzuschalten ist kein gültiger Test).
- Durchgang fortsetzen: Notiz → Kanban-Karte (über V) und dann im Board als Kartenfenster öffnen; „Alle offen“ mit vielen Aufgaben (Testdaten anlegen); Tooltip an „+ Quelle“ nur mit echter Tab-Taste prüfbar.
- Testdaten auf 127.0.0.1: „Recherche Wärmepumpen“ liegt jetzt im **Kanban-Board**; „Notizblock 2“ wurde in das Pad geholt (der leere „Notizblock“ fiel dabei weg); „Gesprächsnotiz.docx“ heißt jetzt „Gesprächsnotiz Heizung.docx“; „Prüfung V281“ (Entwurf) verweist auf „Recherche Wärmepumpen“ und das Dokument.
- **Frage an Enrico (ohne Antwort so lassen):** Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- F-268 Graph später (Doc V282); „Zuletzt geschlossen“ für Pads (F-24) und Kanban Strg+Enter nur auf Wunsch; F-253 Schritt 6 ruht; Fragen aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–56 aus V273–V283, dazu neu:

- 57. In Notiz A einen Verweis auf Notiz B setzen, **nicht speichern**, Notiz B öffnen → in den Details **„Erwähnt in (1)“** mit A und dem Zusatz **„Entwurf“** (gestrichelter Rand); nach Speichern von A ohne Zusatz.
- 58. Im **Notizblock** einen Eintrag in der Liste links mit Tab wählen, **V** → Leiste „… verschieben nach:“ direkt darunter; Pfeile, **Enter** → Meldung steht an der Stelle des Eintrags, Fokus auf **„Rückgängig“**.
- 59. **Enter** auf „Rückgängig“ → Eintrag steht wieder **an seiner alten Stelle** (nicht am Ende), Fokus auf ihm. Dasselbe in To-do-Liste und Kanban (Karte kommt in dieselbe Spalte an denselben Platz).
- 60. Task Desk, Rad auf **„Alle offen“**, bei mehr als 12 Aufgaben **„n weitere zeigen“** → Fokus steht auf der **13. Aufgabe**; „weniger zeigen“ → Fokus bleibt auf dem Knopf.
- 61. Kanban-Board › Kalender: Tag mit vielen Karten, **„+ n weitere“** → Fokus auf dem ersten neu gezeigten Termin.
