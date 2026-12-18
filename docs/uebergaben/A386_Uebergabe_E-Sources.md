# A386 – Übergabe E-Sources (ES-zen: Körperwerte aus Bild)

Stand: 18.12.2026 · Chat A386 · Nächster Chat: **A387 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A387 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A386-Commit prüfen (461 erwartet, **2653 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Rückmeldung Enricos zu den Prüflisten A379–A386 am iPhone zuerst bearbeiten. Gemeinschaftspool bleibt **zurückgestellt**, bis es einen Server gibt – nicht bauen. Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 460 zum A385-Commit grün (**2647 Tests**). „2 Aus ES-zen“ leer, Briefkasten ohne offene Punkte. Kein neuer Wunsch – gebaut wurde der nächste beschlossene, offene Schritt: Doc A361 Schritt 3 „Werte aus Screenshot oder Foto“ (K8: „von Hand und per Bild“).

## Gebaut
1. **`model/vitalRead.ts`** (`readVitals`, `dayIn`, `timeIn`): Körperwerte aus dem Text der Texterkennung. Ein Wort (Herzfrequenz, Blutsauerstoff, Blutdruck/SYS/DIA, Temperatur, Atemfrequenz, Blutzucker/Glukose, Gewicht) gilt für seine Zeile und bis zu zwei folgende, bis ein anderes Wort kommt – so stehen Werte in Apple Health. Eindeutige Einheiten gelten auch allein (SPM/BPM/Schläge pro Min., 128/82 mmHg, 36,8 °C, mg/dl bzw. mmol/l → mg/dl, kg). Nie: Spannen („58–112“), Durchschnitt, Min./Max., Ziele, HRV, Laborwerte, Muskel-/Fettmasse (`NOT_A_VALUE`); Prozent nur mit Blutsauerstoff; mg/dl ohne Wort nicht, wenn Laborwerte im Bild stehen; Blutdruck-Zahlen nie zugleich als Puls. Unmögliche Werte fallen weg. Datum/Uhrzeit/„Wann gemessen?“ nur, wenn sie dastehen.
2. **Fenster „Werte aus Bild“** (`ui/VitalScan.tsx`), im Bereich „Körper“ über „Werte aus Bild“: „Screenshot oder Bild wählen“, „Messgerät fotografieren“. Jede Zeile mit Haken, „bitte prüfen“, Zahl(en), Tag, Uhrzeit, „Wann gemessen?“ und „Gelesen aus: …“; eingetragen erst mit „x Werte eintragen“ (`putVital`, Gewicht über `setWeight` – ersetzt den Tag, steht dabei). Fehlt die Kachel eines gelesenen Werts, kommt sie dazu.
3. Hilfe: Ort „Werte aus Bild“, Themen `ko-scan`, `ko-scan-pick`, `ko-scan-list`, Rundgang „Eintragen“ nach `ko-setup`. Datenschutz-Text um Körperwerte ergänzt. CSS `.vitread`.
4. Handbuch Kap. 15 (Absatz „Werte aus Bild“) + Änderungsverzeichnis, LIESMICH (Tabelle, Regel), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- Gefundene Zeilen haben den Haken schon gesetzt – eingetragen wird trotzdem erst nach dem Knopf unten, und jede Zeile ist als „bitte prüfen“ markiert.
- „Wann gemessen?“ bleibt leer, wenn es nicht auf dem Bild steht. Dann gibt es keine Einordnung (sonst würde z. B. ein Puls beim Sport als Ruhewert bewertet).

## Geprüft
- ES-zen **404 Tests grün** (44 Dateien; neu `a386.test.ts` 6). **Ganzer Lauf in der VM: 2653 grün** (236 Dateien). `tsc -p es-zen` sauber. **Probebau** gelungen (`sw.js` entsteht).
- Gegenprobe mit echter Texterkennung (Tesseract, nachgebautes Apple-Health-Bild): Puls 72 und Blutsauerstoff 97 % erkannt, Spanne nicht; „128/82“ wurde als „128/832“ erkannt und **verworfen** statt falsch vorgeschlagen.
- **Nicht geprüft:** am iPhone mit echtem Apple-Health-Screenshot und echtem Messgerät; eingebauter Browser (neue Fassung erst nach dem Hochladen online).

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Apple Health › Herzfrequenz (oder Blutsauerstoff) › Screenshot machen.
2. ES-zen › Eintragen › Bereich „Körper“ › **„Werte aus Bild“** › „Screenshot oder Bild wählen“ › Screenshot wählen.
3. Stehen Wert, Tag und Uhrzeit richtig da? Wird die Spanne („Bereich“) **nicht** als Wert gezeigt?
4. „Wann gemessen?“ wählen (z. B. „in Ruhe“) → unter der Zeile erscheint ggf. „weicht ab“; Haken bei einer Zeile wegnehmen → Knopf zählt mit.
5. „… Werte eintragen“ → Werte stehen im Tag und an der Kachel.
6. Blutdruckgerät oder Waage fotografieren („Messgerät fotografieren“) → bei Siebensegment-Ziffern kann es sein, dass nichts gelesen wird – dann bitte melden, was gezeigt wurde.

## Offen
- Doc A361 Schritt 4: Kurzbefehl fürs iPhone – mit Enrico am iPhone ausprobieren (Übergabe-Weg klären).
- Gemeinschaftspool zurückgestellt, bis es einen Server gibt (Doc A384).
- Rundgang „Freunde“ und „Code zum Freund werden“ mit einem Testprofil prüfen.
- Dashboard mit Erkenntnissen und Hinweise aus Workbooks erst nach T1–T9. Stufe 2 nur auf Wunsch.

## Lehren
- **171:** „Min.“ ist doppeldeutig: als Minimum („Min. 58“) kein Messwert, als Einheit („Atemzüge/Min.“) schon – erst die Zahl dahinter macht es zum Minimum.
- **172:** Texterkennung verliest Ziffern („82“ → „832“). Die Grenzen je Wert sind deshalb nicht nur Prüfung, sondern Schutz vor falschen Vorschlägen.
