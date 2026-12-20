# A422 – Übergabe E-Sources (ES-zen: A421 online geprüft, Fragebögen Schritt 2, „Schon eingetragen“ weg, Auswahllisten lesbar)

Stand: 20.12.2026, Abend · Chat A422 · Nächster Chat: **A423 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A423 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A422: Fragebögen im Bericht `mindRows`/`isLocked`, Kurve `mindCurve` mit `range`, „Schon eingetragen“ entfällt, `base-select`, `PLAIN`, Lehren 280–282) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3071 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions oder per `curl …/commits/<sha>/check-runs`. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A422 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` gibt es nach einem neuen Chat nicht mehr – **im Vordergrund neu installieren**, Lehre 279; E-Sources-Tests aus `web` mit `npx vitest run src/workspace`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A423
1. **A422 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A423“, danach löschen, dunkel, breit und 390 px, Tastatur):
   - Medikamente › „Eigene Kachel anlegen“ und Gewohnheiten › Einstellen › eigene Kachel: **keine Liste „Schon eingetragen“** mehr.
   - „Was für ein Mittel?“ aufklappen: Liste dunkel, Häkchen bei der Wahl, Pfeiltasten und Enter wählen, Esc schließt; Hinweis darunter mit Fokus vollständig lesbar. Weitere Auswahllisten stichprobenartig (Einheit bei Wirkstoffen, Rezept-Vorschläge, Plan-Formular) – nichts verrutscht.
   - Schlafmittel-Kachel (z. B. Zopiclon): Fläche dunkel weinrot, Schrift gut lesbar; Opioide/Kombi ebenso.
   - Rechner: „Salz“ → in der BLS-Gruppe **Speisesalz/Siedesalz/Tafelsalz** zuerst; „Rezept übernehmen“ mit „250 g Mehl“ → Vorschlag **Weizen Mehl, Type 405**.
   - Workbooks › Fragebögen: zwei WHO-5 an verschiedenen Tagen (Feld „Ausgefüllt am“) → Knopf **„WHO-5 als Kurve“**, Kurve 0–25, Pfeiltasten, zweiter Tipp klappt zu; „Bisher ausgefüllt“ in 390 px sauber; „Zurücknehmen“ → „Gelöscht.“ 2 s am Ort; Anstoß „Nicht jetzt“ → Fokus auf „Das steht drin“.
   - Überblick › „Bericht als PDF“ und „Beim Arzttermin zeigen“: Bereich **„Fragebögen zum Befinden“** nur nach Einwilligung, ab Werk aus; angetippt: je Bogen Tag, Summe, Satz aus der Quelle; „Einzelne Antworten mitnehmen“ erst dann Fragen und Antworten. Überblick-Chips und Tabellen ohne Fragebögen. Hilfe (Fragezeichen) in „Fragebögen“, „Fragebogen ausfüllen“, „Bericht wählen“; Rundgang Workbooks mit „Fragebögen zum Befinden“.
   Fehler gleich beheben.
2. **Neuer Wunsch (Enrico 20.12. 17:27): „Die Medikamente sollen sich nach Häufigkeit der Anwendung sortieren.“** Kacheln auf der Seite Medikamente (und, wo passend, „Zuletzt genommen“ und Auswahl im Plan) nach Häufigkeit der Einnahmen ordnen; vorher klären, über welchen Zeitraum gezählt wird und ob eine eigene Reihenfolge („Kacheln ordnen“) Vorrang hat – im Zweifel ein kurzes Doc an der Seite.
3. Rückmeldungen von Enrico bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3, A420b F1–F8 bleiben nach Vorschlag – Widerspruch je Nummer anpassen.
4. Danach aus „Offen“: Richtgewichte beim normalen Eintragen von BLS-Kacheln; weitere Chip-/Knopfreihen in einer Flucht (Wochentage, `.movevit`, `.about__now`) im Browser ansehen.
5. Am Ende: Übergabe A423, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A422
- **Online-Lauf zu `40be7e1` (A421)** #508: build und deploy „success“, Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A421 online** (Prüfprofil „Prüfung A422“, danach gelöscht, dunkel, 390 px, Tastatur): „Eigene Kachel anlegen“ mit Wirkstoff: Knopf „Kachel anlegen“ in Akzentfarbe ✓; Kacheln nur mit Namen, zwei „Ibuprofen“ mit 400/600 mg ✓; Arnica + D-Potenz 12 → „Arnica D12“ (Vorlesetext), Ø Urtinktur ohne Potenzfeld ✓; Magen und Darm `#f2e20c` klar anders als Schmerzmittel ✓; „Etwas genommen“ ohne obere Stärke, Stärke ändern → „Änderungen übernehmen“ rot, zurück → neutral ✓; „Weizenmehl“ → Type 405 vor 550 ✓; Rezept: „2 Eier“ → Ei, „500 ml Milch“ → Milch 1,5 % ✓; Fragebögen: Einwilligung, WHO-5 (Antworten 52/53 px, Summe 8/25, 32 %, Bereich, zwei Zitate mit Link, ONLY-Satz, PHQ-9 angeboten, Fokus auf Überschrift) ✓, PHQ-9 Frage 9 „An einzelnen Tagen“ → Hilfe sofort im Bogen und in der Auswertung ✓, Kurztest (PHQ-2/GAD-2 je 4/6, beide Folgebögen) ✓, Löschen/Rückgängig ✓, 390 px nichts über den Rand ✓, Anstoß nach 7 Tagen „niedergeschlagen“ mit eigenen Worten ✓ (erst nach Zurücknehmen, weil am selben Tag Bögen ausgefüllt – so gewollt), „Nicht jetzt“ ✓, Zurücknehmen ✓. **Nicht geprüft:** PIN-Sperre der Fragebögen (PIN tippt Claude nicht ein – Prüfliste Enrico), Eigelb „≈“ (Tests).
- **Befunde und behoben:** (1) „Bisher ausgefüllt“ erbte das 54-px-Raster der Tagesansicht → `.mind__row` (Lehre 280). (2) Nach „Nicht jetzt“ Fokus auf `body` → Überschrift darüber. (3) Nach „Zurücknehmen“ keine sichtbare Bestätigung → am Ort, 2 s (Lehre 281). (4) „Salz“ (BLS) → „Auberginen gedünstet (mit Fett und Salz)“ vor Speisesalz → Klammern zählen nicht, kürzeres Grundwort zuerst. (5) „Mehl“ → „Braunhirse Mehl“ → `PLAIN` (Haushaltsmehl Weizen Type 405).

## Gebaut in A422
- **Fragebögen Schritt 2 (Doc A420b):** F8 – Kategorie `mind` „Fragebögen zum Befinden“ in `stats.ts` (`PRIVATE`, `REPORT_ONLY`, `reportCats` nur mit `mindOk`, `isLocked` für PIN wie Workbooks), Zeilen aus `mindRows` in `mind.ts`, einzelne Antworten über `MIND_ANSWERS`/`toggleMindAnswers` (Chip im `ReportSheet`). F4 – `mindCurve` (`Curve.kind` `'mind'`, neues Feld `range` in `vitalCurve.ts`, von `TimeChart` beachtet), Knöpfe „… als Kurve“ im `MindSheet`. Hilfe-Themen wo-mind, mi-start, mi-list, mi-curve, mi-nudge, mi-wipe, mi-ask, mi-go, re-mind; Rundgang Workbooks. Datenschutz-Absatz ergänzt.
- **Enrico 17:12:** „Schon eingetragen“ entfällt in `MedOwnTile` und in Gewohnheiten (Hilfe me-ownrecent/ge-ownrecent entfernt, Tests a399/a403 angepasst). Auswahllisten: `appearance: base-select` mit `::picker(select)` für alle `select` (im Browser geprüft: dunkel, Tastatur), `.art__hint` ohne negativen Abstand (Fokusrahmen verdeckte den Hinweis – vermutlich Enricos eigentlicher Befund).
- **Enrico 17:17:** rote Arten dunkler gefüllt (`tile--red` 13 % mit `#0c0304`, Schatten 30 %).
- Suche: `searchPool` Klammerzusätze, Grundwort-Länge, `PLAIN`.
- Test `src/a422.test.ts` (11), a399/a402/a403 angepasst. **Ganzer Lauf 3071 grün** (1440 + 840 + 791), E-Sources `src/workspace` 2250 grün, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A422 2026-12-20`.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“ und das Training prüfst du selbst am iPhone.

## Prüfliste A422 für Enrico (wenn er Zeit hat)
1. Medikamente › „Was für ein Mittel?“ aufklappen und mit Fokus ansehen – jetzt alles lesbar?
2. Zopiclon-Kachel – ist das Rot jetzt dunkel genug?
3. Mit PIN für Workbooks: Workbooks › Fragebögen und im Bericht „Fragebögen zum Befinden“ – fragt es nach der PIN?

## Offen
- Richtgewichte beim normalen Eintragen von BLS-Kacheln; weitere Richtgewichte nur mit Quelle; weitere `PLAIN`-Wörter nur mit Begründung.
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A422, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **280:** Zeilen in `.rows` erben das Raster der Tagesansicht (54 px | 1fr | auto) – Listen ohne Uhrzeit brauchen eine eigene Zeilenklasse, in 390 px ansehen.
- **281:** Meldungen am Ort 2 s – auch wenn das Fenster danach in eine andere Ansicht springt, muss die Meldung dort stehen.
- **282:** PIN und Kennwörter tippt Claude nie ein, auch nicht im Prüfprofil – PIN-Sperren prüft Enrico.
- **283:** Chrome am Mac öffnet `<select>` als Systemmenü und übernimmt die helle Schrift der App – `appearance: base-select` mit `::picker(select)` löst das; aufgeklappte Listen immer im Browser ansehen.
- **284:** Suchtests mit echten BLS-Namen machen (Klammerzusätze wie „(mit Fett und Salz)“, viele gleichwertige Sorten wie „… Mehl“) – Kunstlisten verdecken solche Fälle.
