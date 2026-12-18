# A385 – Übergabe E-Sources (ES-zen: „Was mir guttut“ im Bericht)

Stand: 18.12.2026 · Chat A385 · Nächster Chat: **A386 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A386 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A385-Commit prüfen (460 erwartet, **2647 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Rückmeldung Enricos zu den Prüflisten A379–A385 am iPhone zuerst bearbeiten. Gemeinschaftspool bleibt **zurückgestellt**, bis es einen Server gibt – nicht bauen. Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 459 zum A384-Commit grün. „2 Aus ES-zen“ leer, Briefkasten `docs/Briefkasten/an-Claude.json` ohne offene Punkte. Kein neuer Wunsch – gebaut wurde der offene Punkt aus A381 („Bericht noch nicht“), entschieden in Doc A380 GT7 („Bericht nur angetippt“).

## Gebaut
1. **„Was mir guttut“ im Bericht:** neue Kategorie `guttut` in `stats.ts` (`CATEGORIES`, `PRIVATE` = nur angetippt, neu `REPORT_ONLY` = nur in `reportCats`, nie in `catsFor`/Überblick und nie in `tables`). Inhalt über `allHits` (gleiche Reihenfolge wie die Suche, Mittel nur mit Medikamenten-Einwilligung, abhängig machende zuletzt mit `RISKY_NOTE`): vorn `GOOD_NOTE` und je Eintrag Name (Art) bzw. Mittel mit Stärke und „Wofür“ mit Quelle, „Hilft mir bei: …“; unter „Tag für Tag“ die Erfahrungen aus dem Zeitraum mit „hat geholfen“/„eher nicht“. Nie Menge oder Uhrzeit aus dem Plan. Leere Sammlung: `GOOD_EMPTY` „Noch nichts gesammelt.“. Reihenfolge in `ORDER` vor den Workbooks.
2. **Zeile unter der Überschrift** aus `usedText` (PDF `report.ts` und Arzttermin `Show.tsx`): bei `guttut` „Erfahrungen eingetragen an x von y Tagen“, sonst wie bisher; ein Tag heißt jetzt „Tag“.
3. Symbol `catGift` (`Charts.tsx`, keine Sterne wegen GT6). Hinweis im Fenster „Was soll in den Bericht?“ und Hilfe-Thema `re-cats` ergänzt.
4. Handbuch Kap. 15 (Absatz „Was mir guttut“ und „Mitnehmen“) + Änderungsverzeichnis, LIESMICH (Regel), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- Nur im Bericht und in der Ansicht beim Arzttermin, nicht im Überblick und nicht in den Tabellen – GT7 nennt nur den Bericht.
- Die ganze Sammlung steht vorn (sie hat kein Datum), nur die Erfahrungen sind an den Zeitraum gebunden.

## Geprüft
- ES-zen **398 Tests grün** (43 Dateien; neu `a385.test.ts` 7). Erwartet im ganzen Lauf: **2647**. `tsc -p es-zen` sauber. **Probebau** `vite build es-zen` gelungen (`sw.js` entsteht).
- Testumgebung `$HOME/lx` neu angelegt wie in A383.
- Eingebauter Browser: Online-Fassung (A384) lädt; Rundgang „Freunde“ dort **nicht** geprüft, weil dafür im eingebauten Browser ein Testprofil liegen bliebe.
- **Nicht geprüft:** echtes PDF und Arzttermin-Ansicht am Gerät.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Menü › „Was mir guttut“: mindestens einen Eintrag mit Stichwort und einer Erfahrung von dieser Woche anlegen.
2. Überblick › „Bericht als PDF“ › „Was soll in den Bericht?“: „Was mir guttut“ ist aus → antippen › „Bericht erstellen“.
3. Im PDF vorn „Was mir guttut“ mit „Erfahrungen eingetragen an … von … Tagen“, dem Satz „Selbst gesammelt …“ und der Sammlung; hinten unter „Tag für Tag“ die Erfahrung mit Datum.
4. Mit Mittel (Einwilligung Medikamente): Name, Stärke und „Wofür“ stehen da, keine Menge und keine Uhrzeit.
5. „Beim Arzttermin zeigen“ zeigt dasselbe.
6. Unten im Überblick gibt es „Was mir guttut“ **nicht** als Bereich – so gewollt.

## Offen
- Gemeinschaftspool zurückgestellt, bis es einen Server gibt (Doc A384).
- Rundgang „Freunde“ und „Code zum Freund werden“ mit einem Testprofil prüfen (am besten im Gast-Modus oder an Enricos Gerät).
- Möglich: Schritt 3/4 aus Doc A361 (Körperwerte aus Screenshot/Foto, Kurzbefehl fürs iPhone). Dashboard mit Erkenntnissen nach T1–T9.

## Lehren
- **169:** Ein Bereich, der nur im Bericht stehen darf, braucht eine eigene Liste (`REPORT_ONLY`) – `catsFor` und `reportCats` sind sonst dieselbe Auswahl, und er erschiene unbemerkt im Überblick.
- **170:** Eine Sammlung ohne Datum passt nicht zu „Eingetragen an x von y Tagen“ – die Zählzeile muss sagen, was gezählt wird.
