# V340 – Übergabe E-Sources

Stand: 08.12.2026 · Chat V340 · Nächster Chat: **V341 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V341 E-Sources**. Lies diese Übergabedatei, dann `V339_…` (Startanweisung, Lehren 88–89) und `V338_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem Einfrieren per Kennung). **Docs prüfen** wie V339 (41 Docs, 42 Kennungen per `grep` wie dort, `d8fd40da-…` = Folien → `read_comments`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **224 Punkte, rev 162**. Leitfaden `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**.
>
> **Zuerst Baulauf prüfen** (Lehre 71/83): Lauf zum V340-Commit (**382** erwartet) `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`. /praesentation/ ist unverändert (V340 ändert nur die App) – kurz bei 1280 × 720 „Demo zurücksetzen“: Leiste 38 → 38 px, Überschrift 55 → 55.
>
> **Dann Briefkasten** (`lage.pruef`): online App **„V340“**, **224 von 224**. Achtung: Bis V340 kam der Stand (04:00 UTC) von einem alten Tab mit App **V332** (215/215) – Enrico wurde gebeten, den Online-Tab neu zu laden. In `lage.plaene` beim Sheet „Prüfliste Testphase“: nach „Termine entfernen“ **kein `plan` mehr**, `tagesboard: false`; `offenOhneTermin` ≈ alle offenen.
>
> **Enricos Auftrag 08.12. 05:51:** „Nimm bei den Aufgaben der Prüfliste bitte wieder alle Termine raus … Lass sie in dem Kanban aber alle stehen. Wir wissen jetzt, dass die Zuweisung und Terminierung funktioniert. Ich arbeite sie immer dann ab, sobald ich die Zeit dafür habe.“ → Gebaut als Knopf **„Termine entfernen“** in der Planzeile (siehe unten). Seine echten Daten liegen nur online in seinem Browser – **er drückt den Knopf selbst** nach dem cpo (Prüfpunkt 224). Im Briefkasten bestätigen. Keine neuen Termine für Prüfpunkte setzen, auch keinen Plan vorschlagen.
>
> **HAUPTAUFGABE V341 – Präsentation 18.12. (wie V339):** Enrico übt ab Do 10.12. auf /praesentation/. Befunde (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“, Folien, Leitfaden) – Anpassungen **nur in `web/praesentation/`**, jede Abweichung in `LIESMICH.md`. Letzter Stand **So 14.12.**, danach nur auf Zuruf. Offen: **Di 08.12. Uhrzeit und Beamer-Anschluss** (P1) → Doc P-01 Frage P1, Folie 1, Leitfaden (Abschnitt „Di 08.12.“ abhaken, Vorbereitung mit HDMI/USB-C/Adapter ergänzen). Offene Frage (P-03): Fixe der Kopie („Liste bleibt während Vergleichen stehen“, „Leiste bricht nicht um“ + Mindesthöhe) in die App übertragen? Nur auf Zuruf.
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online (Punkt 217); Prüfpunkte 212–217 online bestätigen; Test-Browser aufräumen (nur wenn Zeit). Das Tagesboard Di 08.12. ist bestätigt (Briefkasten 04:00 UTC: 34 Karten) – entfällt künftig, weil Enrico die Termine rausnimmt.
>
> **Werkzeuge:** Test-Gerüst neu (Session-Home ist leer): `mkdir -p $HOME/vt2/node_modules/vitest && cp docs/uebergaben/vitest-ersatz.js $HOME/vt2/node_modules/vitest/index.js`; `$HOME/vt2/run.sh` = nur die Schleife aus `V157_…` Z. 15 (ohne `rm`/`tsc`, `cd …/web`); im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js` (nach jeder Änderung neu). Liste jetzt **183** Dateien: erste Hälfte `head -92`, zweite `tail -n +93`. Prüfliste: neue Punkte hinter **224**. `v340.test.ts` prüft Länge **224** und APP_VERSION „V340“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v338`). `gpm.test.ts` Z. 761 unverändert **244 / 248**. Typprüfung `timeout 175 npx tsc --noEmit -p .` (sauber). Dev-Server läuft bei Enrico (`http://localhost:2910/`, im eingebauten Browser nur Testdaten; Reiter in Pads ggf. per `evaluate(… .click())` wählen).
>
> **Lehre 90:** Wer eine Messung mit einer Vermutung erklärt („Schrift noch nicht geladen“), muss sie gegenprüfen, bevor er sie meldet – die 36 px am Anfang waren echt (Lehre 89), nicht die Schrift. **Lehre 91:** Daten, die nur in Enricos Browser liegen, ändert Claude nicht selbst – es baut einen allgemeinen Knopf (mit Rückgängig am Ort), den Enrico einmal drückt.

## Was in V340 geschah

1. **Lauf 380 grün** (c0a359e, 04:05 UTC), „Präsentation (eigene Kopie)“ `success`; online gemessen: nach „Demo zurücksetzen“ 38/55 stabil, erste Messung davor 36/53. Enrico hatte parallel aus V339 den zweiten Commit **a3c14a5** gemacht (`min-height: 38px` + `box-sizing` in `web/praesentation/src/App.css`, Lehre 89) → **Lauf 381 grün** (04:48 UTC), zweimal frisch geladen: vorher 38/55, danach 38/55 durchgehend, kein Überlauf, Fokus auf „Demo zurücksetzen“. Viewport zurück, Demo im Ausgangsstand (T2·T4·T3·T6·T1·T5).
2. **Docs:** 41 Docs und Folien ohne neue Kommentare, V272 rev 158 („Befund“ leer), Leitfaden rev 15. **Briefkasten** 04:00 UTC von App V332 (alter Tab), 215/215, keine offenen Einträge; Tagesboard Di 08.12. mit 34 Karten.
3. **„Termine entfernen“ (F-276 Nachtrag):** `plan.clearDates` – Plan beenden, Termine (und Uhrzeit) aller unerledigten Aufgaben des Sheets entfernen (Erledigte und Wiederkehrende behalten ihren), `dayBoards` aus; Karten bleiben im Sheet und auf vorhandenen Tagesboards. Aktion `planClear`, Rückgängig über `undoApply` (jetzt auch `dueTime`). Knopf `.planbar__clear` in `PlanBar.tsx` neben „Plan beenden“, Meldung „Plan beendet · n Termine entfernt – die Karten bleiben.“ mit Rückgängig am Ort. Texte DE/EN, Erklär-Eintrag `planClear`. Im eingebauten Browser (localhost, Testdaten) geprüft: 188 Termine weg, Fokus auf „Rückgängig“, Rückgängig bringt alle 188 und den Plan zurück, Fokus zurück auf „Termine entfernen“.
4. Prüfpunkt **224**, APP_VERSION **V340**, `v340.test.ts` (6), `v338` auf „≥“; Doc V272 Zeile 224 + Kopf (rev 162); Handbuch Kap. 5 + Änderungsverzeichnis; Lastenheft „Gebaut V340“ + F-276; Live-Projekt V340. **Tests 2177 grün, 0 rot (183 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**224** Punkte. Neu: **224** – online in der Prüfliste die Planzeile › **„Termine entfernen“** (einmal Rückgängig ausprobieren, dann wieder „Termine entfernen“). Danach haben die Prüfpunkte keine Termine mehr; das Tagesboard Di 08.12. bleibt mit seinen Karten stehen.
