# A373 – Übergabe E-Sources (ES-zen: Ringe zum Soll, Bericht fürs Mitnehmen in die Praxis)

Stand: 18.12.2026 · Chat A373 · Nächster Chat: **A374 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A374 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A373-Commit prüfen (451 erwartet; 447 zu A372 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Dann weiter mit **PIN für Workbooks (W7)**, danach **Gast-Modus** (Stufe 5). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf 447 (A372) grün. „2 Aus ES-zen“ am 18.12. um 08:08 leer (kein Unterordner „Feedback“), also kein Feedback. T1–T9 weiter unbeantwortet.

## Gebaut
1. **Bericht fürs Mitnehmen in die Praxis** (Enrico 08:06: „als Beispiel gleich mit zum Arzt nehmen“). Mit einer Beispielwoche Seite für Seite durchgesehen und verbessert:
   - Medikamente stehen in der Zusammenfassung mit Namen, Menge und „ärztlich verordnet“ (vorher nur „Anderes Medikament: an 7 von 7 Tagen“), `habitCount` in `stats.ts`. Verschiedene Mengen: ohne Menge vorn, Tag für Tag nennt sie.
   - Körperwerte mit Spanne **und Schnitt** („128 bis 134 zu 82 bis 84 mmHg (7 Messungen, im Schnitt 131 zu 83)“).
   - Energie in ganzen kcal (vorher „243,6 kcal“).
   - Ein Bereich, der auf eine Seite passt, wird nicht mehr zerrissen (vorher stand die Alkohol-Grafik allein auf einer Seite).
   - Tagesbericht: „Medikamente ohne Eintrag“ und „Ohne Eintrag“ stehen nach den Einträgen.
2. **Ringe zum Soll** (Doc A372, F1–F10, entschieden 08:03): `model/soll.ts`, `model/sollData.ts`, `ui/Soll.tsx`.
   - Werte am 18.12. per Websuche geprüft: DGE 1,5 l am Tag; WHO 150 Min. in der Woche; EFSA/BfR 400 mg Koffein am Tag; DGE 2024 unter 27 g Alkohol in der Woche (wie `habitRate.ts`); ArbZG § 3 8 Std. (bis 10), Reform weiter nur Entwurf.
   - Wo: oben rechts auf den Karten im Überblick (Trinken, Aktivitäten, Meditation und Ruhe, Arbeit, Essen), in der Karte „Gewohnheiten“ (Alkohol, Koffein, mit Namen), klein unter dem Bereichsrad auf der Seite „Tag“.
   - Aussehen: unterwegs gedämpft, erreicht volle Farbe mit Haken, darüber zweiter dünner Umlauf; über Grenzen Bernstein mit „!“ und „über dem Richtwert“ / „über deinem ärztlichen Wert“ / „über der Höchstgrenze von 10 Stunden“. Text „1.071 von 2.000 ml im Schnitt“ mit Quelle, „dein Ziel“ oder „ärztlich festgelegt“.
   - Verlauf: Linie zum Soll, Haken über erreichten Tagen, „!“ und Bernstein über Tagen über einer Grenze; blass nur bei eigenem Ziel (wie seit A358), nie beim Standard.
   - Fenster **„Soll und Grenzen“** (Ring antippen oder „Hinweise einstellen“): Standard mit Quelle, Tagesziel, **„Ärztlich festgelegt“** (Mindestens/Höchstens, frei eintippen, Seit, Vermerk, „Zurück auf den offiziellen Standard“ bzw. „… dein Tagesziel“). Vom Ring aus steht dessen Bereich oben.
   - Zwei Schalter unter „Hinweise einstellen“ › „Ringe zum Soll“.
   - Ärztlich zu Alkohol/Koffein nur mit Einwilligung, nie im Ordner (`outFile`), weg beim Zurücknehmen (`wipe`, `keepWiped`). Datenschutz ergänzt.
3. Hilfe (`Soll und Grenzen` in `PLACES`, Themen „Ring zum Soll“ auf Überblick und Tag, „Ärztlich festgelegt“), Handbuch, LIESMICH (drei Regeln), Lastenheft.

## Selbst entschieden (Enrico kann es ändern)
- Reihenfolge ärztlich › eigenes Tagesziel › Standard. Ein eigenes Ziel gibt es nur für die Mindestziele (Tagesziele); eigene Grenzen für Koffein, Alkohol, Arbeit nicht, nur ärztliche (Grenzen nur mit Quelle).
- Ein ärztlicher **Höchstwert** ist kein Tagesziel (A358: nur „mindestens“): Trinken fällt dann oben bei den Tageszielen weg, der Ring auf der Karte zeigt die Grenze.
- Bewegung: Standard je Woche (WHO, „in 7 Tagen“), mit eigenem Tagesziel je Tag. Alkohol je 7 Tage.
- Ein Ring mit Standard erscheint erst, wenn der Bereich in den letzten 30 Tagen benutzt wurde (F6); bei Grenzen auch an Tagen mit 0.
- Im Zeitraum zählt der Schnitt der Tage mit Eintrag (leere Tage „verfehlen“ nichts).

## Geprüft
- **2486 Tests grün** (222 Dateien), neu: `soll.test.ts` (9), `report373.test.ts` (3); `vitals.test.ts` erwartet jetzt den Schnitt. `tsc` sauber (E-Sources und ES-zen). Gebaut: 736 KB.
- Gebaute Fassung in Chrome (390 px) mit Beispielwoche: Ringe auf Tag (Trinken, Bewegung, Arbeit, Gewohnheiten) und Überblick; „Soll und Grenzen“ vom Ring, Trinken ärztlich höchstens 1.200 ml → Balken über 1.200 in Bernstein mit „!“, Ring „ärztlich festgelegt“; Warnfarbe aus → grau, Wort bleibt; „Soll und Grenzen“ per Tastatur geöffnet, Esc gibt den Fokus zurück; keine Fehler in der Konsole.
- **Nicht geprüft** (weiter offen): echte Antwort von Open Food Facts, iPhone/Safari, echtes GitHub, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.

## Einmal nötig (Enrico)
- Nach dem Hochladen auf dem iPhone „Jetzt laden“. Dann Überblick › „Bericht als PDF“ › im Fenster Gewohnheiten und deine Medikamente antippen › erstellen: Das ist das Beispiel für die Praxis.
- Ringe ansehen: Überblick und Seite „Tag“; einen Ring antippen › „Ärztlich festgelegt“ ausprobieren.
- Weiter offen von A370/A371: Strichcode der Pils-Dose, „Bei Open Food Facts nachsehen“, am Mac in Chrome „Mit einem Ordner auf diesem Rechner“.

## Danach
PIN für Workbooks (W7), Gast-Modus (Stufe 5), Live-Kamera für den Strichcode, weitere andere Wörter bei Bedarf. Dashboard mit Erkenntnissen und „An Tagen mit …“ (S10) warten auf T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ); es kann dieselben Ringe nutzen. Stufe 2: Die Ausnahmesituation muss `ringsOf` und `lineOf` leer lassen.

## Lehren
- **140:** Einen Bericht, der zum Arzt geht, mit einer echten Beispielwoche ausdrucken und lesen. Tests prüfen Zeilen, nicht ob „Anderes Medikament“ in der Praxis etwas sagt.
- **141:** Ein Kopf mit `flex: 1` für den Titel und einem breiten Zusatz daneben quetscht den Titel auf dem Handy zu einem Buchstaben je Zeile. Neue Dinge im Kartenkopf immer mit Umbruch (`:has(.solls)`).
- Testen wie in A371/A372: Linux-Kopie ohne `node_modules`, gebaute App als Zip in `web/dist/` (gitignore); Startzustand als `localStorage` einspielen (`web/dist/probe/state.json`), Bilder mit `reduced_motion`, sonst fängt das Bild den Ring mitten in der Animation.
