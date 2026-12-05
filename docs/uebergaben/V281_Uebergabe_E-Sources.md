# Übergabe V281 → V282 E-Sources

Stand: 05.12.2026 · Chat V281 · Nächster Chat: **V282 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V282 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V281“**, **„Gebaut V280“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: `read` Knoten `6b68f17f-6a96` im Projekt mit `engine: "prose"`, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V278/V279 (Test-Gerüst: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh` und die `KEEP`-Zeile aus V279). **Neu V281 – schneller übersetzen:** `tsc` als Übersetzer dauerte über 3 min (Zeitgrenze). Stattdessen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js` (TypeScript `transpileModule`, ca. 30 s, 329 Dateien nach `$HOME/vt2/out`), dann immer mit `KEEP=1`: erste Hälfte `KEEP=1 TESTS="$(head -63 $HOME/all.txt | tr '\n' ' ')" timeout 170 bash $HOME/vt2/run.sh`, zweite `tail -n +64`. Typprüfung `npx tsc --noEmit -p .` kann ebenfalls über 3 min brauchen – dann geänderte Dateien einzeln: `npx tsc --noEmit --skipLibCheck --strict --target es2020 --moduleResolution node --lib es2020,dom,dom.iterable <Dateien>`. **Neue Regeln im Code:** (1) Nach einem Verwerfen, bei dem der Ort verschwindet oder der Knopf sich sperrt: `focusUndo(el)` aus `keepFocus.ts` (sucht „Rückgängig“ am Ort). (2) Meldungen am Ort immer über `noticeLater` schließen – es lässt eine Meldung mit dem Fokus stehen (`whenFree`). Sonst wie V280: GitHub-Läufe im eingebauten Browser lesen; Fokus-Prüfungen erst `document.hasFocus()` – nur wenn false, zeigt Enrico den Browser (Cmd+Shift+B), danach einmal auf eine leere Stelle klicken; `browser.show()` selbst ist nicht erlaubt. Prüfen nur auf `127.0.0.1`; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V281:** **1506** grün (**126** `*.test.ts`, neu `v281.test.ts` 4), `tsc` sauber (ganz vor der letzten kleinen Änderung, danach die geänderten Dateien einzeln). Dateiformat unverändert.

## Was in V281 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare (neueste weiter vom 28./29.11.), Start-Prüfliste V272 – „Befund Enrico“ in allen 17 Zeilen leer; keine Feedback-Meldungen. **Online:** Bau V280 erfolgreich (Lauf #318, 1 min 10 s).
2. **Keine Rückmeldung von Enrico** in diesem Chat.
3. **Offener Punkt aus V280 – Fokus nach „Verwerfen“ – als allgemeine Regel gebaut:** Neue Notiz verworfen bzw. „Verwerfen“ beim Schließen → Fokus auf „Rückgängig“ der Meldung am Ort (`focusUndo`); ebenso „Verwerfen“ im Dokument. Geht ein ganzes Kartenfenster zu, bleibt es bei V276 (Fokus zum Auslöser).
4. **Dabei im Browser gefunden – allgemeine Regel „Eine Meldung mit dem Fokus bleibt stehen“:** Meldungen schlossen nach 2 s auch mit Fokus auf „Rückgängig“ → Fokus fiel auf die Seite. Jetzt in `noticeLater` für alle 45 Stellen.
5. **Nach „Rückgängig“ Fokus auf der zurückgeholten Notiz** (Regel V275 auch im Notizblock; vorher „Neue Notiz“).
6. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V281“ und F-267, APP_VERSION V281, Live-Projekt V281 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V282

- Dokument-Fall im Browser nachprüfen: Dokument bearbeiten, etwas ändern, „Verwerfen“ → Fokus auf „Rückgängig“ (Prüfliste 43; im Test-Browser war kein Dokument sichtbar).
- Der eingebaute Browser lud die Seite auf `127.0.0.1` nach dem Neuladen nicht, solange er verborgen war – für weitere Prüfungen Enrico um Cmd+Shift+B bitten.
- „Zuletzt geschlossen“ (Liste, F-24) kennt nur Portale und Tabs – nur falls Enrico Pads auch später zurückholen will (ändert das Dateiformat).
- Nach Kanban **Strg+Enter** Fokus auf „Karte hinzufügen“ – so lassen, außer Enrico wünscht anderes.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–42 aus V273–V280, dazu neu:

- 43. Im Pad „Neue Notiz“, etwas tippen, „Verwerfen“ → der Fokus steht auf „Rückgängig“, die Meldung bleibt stehen, solange er dort steht; Enter → die Notiz ist zurück und hat den Fokus. Dasselbe in einem Dokument: „Bearbeiten“, etwas ändern, „Verwerfen“ → Fokus auf „Rückgängig“.
