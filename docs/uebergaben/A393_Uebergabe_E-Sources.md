# A393 – Übergabe E-Sources (ES-zen: Energieziel an – Fenster, Ring, Rad, Ausnahmesituation)

Stand: 19.12.2026 · Chat A393 · Nächster Chat: **A394 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A394 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeilen `energy.ts`, `ui/Energy.tsx`, Regeln „Energieziel in der Oberfläche“, „Ausnahmesituation“), Lastenheft F-282 und das Doc A390 (https://claude.ai/artifact/4tNqgaNye8xsbtKLWgXTTA, PDF `docs/Arbeitspakete/A390_ES-zen_Energieziel.pdf`, E11 und E12). Online-Lauf zum A393-Commit prüfen (**2726 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Dann **E11 Kurve „gegessen/Bedarf“** und **E12 Workouts aus Health** bauen (unten „Offen“). Prüflisten A379–A393 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer. Online-Lauf 467 zu A392 grün.

## Gebaut (Stufe 2 Teil 2, `ENERGY_ON = true`)
**Modell**
- `energy.ts`: `inHalt` (Ausnahmesituation, nur mit `ENERGY_ON`), `byEnergy` (Rad „Energie“ ab Werk, ohne sichtbare Nährwerte immer Anzahl), `goalOf` (eigenes Ziel › Bedarf; kein Standard bei `praxis`), `ENERGY_SOURCE`, `lackText`, `setEnergy`.
- `soll.ts`: `ARZT_ONLY` nur noch Gewicht; `sollOf(p, id, Tag)` – Energie je Tag (ärztlich › eigen › Bedarf). `ringOf` für Energie: nie „geschafft/darüber“, kein Wort, kein zweiter Umlauf; heute „bisher … von … kcal“; im Zeitraum Schnitt der Tagesziele an Tagen mit Essen; `note` = „soweit angegeben, n Einträge ohne Werte“ (`noValues`, `noValuesText`). `ringsOf`, `openOf`, `lineOf` leer in der Ausnahmesituation; `eatIds` (Energie statt Mahlzeiten); `dayRingsOf` nimmt `eatIds`; Platzhalter „Energieziel einrichten“ nur beim Rad „Energie“; keine Tageslinie für Energie außer ärztlich.
- `aims.ts` `wantOf`: in der Ausnahmesituation 0, beim Rad „Energie“ Mahlzeiten 0. `data.ts` `showsNumbers`: in der Ausnahmesituation aus (damit auch Zucker-/Fett-Hinweise und Nährwert-Ringe).

**Oberfläche**
- Neu `ui/Energy.tsx`: Fenster **„Energieziel“** – Rechnung als Tabelle (Grundumsatz, Bedarf ohne Sport, je Bewegung „+… kcal durch …“ mit MET und Compendium-Code, Summe), „Zählt nicht mit“, fehlende Grunddaten bzw. „Bitte mit der Praxis festlegen“, ärztlicher Wert geht vor, eigenes Ziel (Haken + Rad, nie unter Untergrenze), „Schwanger oder stillend“, „Ich esse gerade sehr wenig“, Quellen. Ausnahmesituation: nur `HALT_TEXT`, GLIM-Satz bei Verlust, `REFEED_TEXT`, Knopf „Ich esse wieder wie sonst“ bzw. „Mit meiner Praxis besprochen“. `EnergyDial` (Rad Energie · Anzahl).
- `Soll.tsx`: Ring „Energie“ und Platzhalter öffnen `EnergySheet` (`OpenSoll`), `note` am Ring, kleiner Ring zeigt bei Energie den Text; „Soll und Grenzen“ erklärt Energie mit Verweis aufs Fenster.
- `Aims.tsx`: Rad im Ziel „Mahlzeiten“, bei „Energie“ Knopf „Energieziel öffnen“; `AimBoard` in der Ausnahmesituation nur ruhiger Satz + „Mehr dazu“.
- `Overview.tsx`: Karte „Essen“ trägt `eatIds` (Energie), bei den Nährwerten fällt Energie dann weg.
- `ProfileSheets.tsx`: Knopf „Energieziel“ unter „Anzeige“, Haken Nährwerte liest `p.numbers`, Grunddaten-Hinweis neu.
- Hilfe: `PLACES.Energieziel`, 6 Themen `en-…`, `ov-aims`/`ov-nostd` angepasst. Handbuch (Kap. 15 + Verlauf), Datenschutz (`PRIVACY_DATE` 19.12.2026), LIESMICH, Lastenheft F-282, `zen.css`.

## Geprüft
- Neu `a393.test.ts` (10). Angepasst: `aims.test.ts`, `energy.test.ts`, `meds375.test.ts`, `soll374.test.ts` (alte Annahme „Energie aus“). **Ganzer Lauf in der VM: 2726 grün** (1316 + 774 + 636, `--shard`), `tsc -p es-zen` sauber, **Probebau** gelungen. Online-Lauf 467 (A392) grün.
- VM: `$HOME/lx` neu angelegt wie in A392 beschrieben.
- **Nicht geprüft:** eingebauter Browser (der Dev-Server läuft nur am Mac), alles am iPhone.

## Prüfliste A393 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Überblick › Woche: Karte „Essen“ hat den Ring **„Energie“** („… von … kcal im Schnitt“), oben klein „Energie“ statt „Mahlzeiten“.
2. Tag „heute“: Ring „bisher … von … kcal“; einen Spaziergang mit Minuten eintragen → Ziel steigt, im Fenster steht „+… kcal durch Spazieren“.
3. Ring antippen → Fenster **„Energieziel“**: Rechnung plausibel? Quellen-Links öffnen? Fehlen Grunddaten, steht „Für ein Energieziel fehlen noch: …“.
4. Etwas ohne Nährwerte essen → unter dem Ring „soweit angegeben, 1 Eintrag ohne Werte“.
5. Viel essen → Ring voll, keine Farbe, kein Wort.
6. Tagesziele › Mahlzeiten: Rad auf „Anzahl“ → wieder Mahlzeiten-Ring; zurück auf „Energie“.
7. Eigenes Ziel: Haken, Rad nicht unter dem Grundumsatz.
8. „Ich esse gerade sehr wenig“ → keine Ringe, keine Tagesziele, keine kcal an Einträgen, keine Hinweise zu Zucker/Fett; oben nur der ruhige Satz mit „Mehr dazu“ → „Ich esse wieder wie sonst“ holt alles zurück.
9. Profil › Anzeige: Knopf „Energieziel“; Fragezeichen im Fenster „Energieziel“ (Erklären durch Antippen).
10. Tastatur: Rad im Fenster mit Pfeiltasten, alle Knöpfe per Tab.

## Offen
- **E11** Kurve im Überblick: bei „Tag“ Linie „gegessen und getrunken“ über die Uhrzeit (steigt je Eintrag) und Bedarf als Stufenlinie (steigt je Bewegung); Woche/Monat je Tag ein Punkt „gegessen“ und Linie „Bedarf“. Bauteil `TimeChart` (A389), ohne Farbe für drüber/drunter, Tage ohne Nährwerte als Lücke; nie in der Ausnahmesituation (über `showsNumbers`/`inHalt`).
- **E12** Workouts aus Health über den Kurzbefehl „ES-zen Werte“ (`kurzbefehl/gen.py`, am Mac signieren): als Bewegungseintrag zum Prüfen, zählt dann mit MET; schon von Hand eingetragen = „schon eingetragen“; Schritte nur zur Info.
- Stufe 3 (Gewichtsziel), Stufe 4 (Ziele Bewegung/Balance, Serien ab Werk aus). Teilen von Plänen (später). P9 (76/75), Prüflisten A379–A393. Gemeinschaftspool zurückgestellt. Dashboard nach T1–T9.

## Lehren
- **186:** Eine Ausnahmesituation, die „alles ausblenden“ soll, gehört an die wenigen Funktionen, über die alle Anzeigen laufen (`ringsOf`, `openOf`, `lineOf`, `wantOf`, `showsNumbers`) – nicht an jede Ansicht. Ein Schalter, der dieselbe Funktion liest, die er beeinflusst (Haken „Nährwerte“ über `showsNumbers`), muss den gespeicherten Wert lesen.
- **187:** Ein Ziel, das sich je Tag ändert (Energie), braucht den Tag im Aufruf (`sollOf(p, id, Tag)`); feste Linien im Verlauf gibt es dafür nicht.
