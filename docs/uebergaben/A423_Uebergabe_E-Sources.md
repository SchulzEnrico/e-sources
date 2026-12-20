# A423 – Übergabe E-Sources (ES-zen: A422 online geprüft, Medikamente nach Häufigkeit, Richtgewichte beim Eintragen, „Nährwerte berechnen“ in der Karte)

Stand: 20.12.2026, Abend · Chat A423 · Nächster Chat: **A424 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A424 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A423: `byUse`/`useOf`, Richtgewichte im `EntrySheet`, `SollRow more`/`.soll--go`, `MODS` und `PLAIN.salz` in `searchPool`, `fixedScale`, `.chips--week`, Lehren 285–287) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3083 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); per `curl …/commits/<sha>/check-runs`. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A423 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; E-Sources-Tests aus `web` mit `npx vitest run src/workspace`, 2250). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A424
1. **A423 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A424“, danach löschen, dunkel, breit und 390 px, Tastatur):
   - Medikamente: vier eigene Kacheln, ein Mittel per „Etwas genommen“ zweimal eintragen → rückt nach vorn; Plan-Mittel ebenso über „Genommen“.
   - Essen › „Aus der Liste wählen“ › BLS „Eigelb“ (oder Ei roh, Olivenöl) als Kachel → Eintragen: Einheiten Stück/EL…, Hinweis „Richtgewicht … (USDA …)“, „≈“ vor den Werten; „Selbst gewogen“ 19 → „≈“ weg; nächstes Mal ist 19 schon da.
   - Überblick › Karte „Nährwerte“ (mit einem Essen-Eintrag): farbiger Knopf „Nährwerte berechnen“ im freien Feld, gleich groß wie die Ringe, öffnet den Rechner (ohne „Zurück“ ins Menü); Hilfe „Erklären durch Antippen“ auf dem Knopf.
   - Rechner › „Zutat suchen“ „Salz“: in der BLS-Gruppe Speisesalz/Siedesalz/Tafelsalz zuerst, keine „…, mit Salz“ vorn; „Rezept übernehmen“ mit „1 Prise Salz“ → Speisesalz.
   - Fragebögen: zwei WHO-5 → Kurve, Achse 0–25 in 5ern; Papierkorb und „Rückgängig“ → Fokus auf „Bisher ausgefüllt“ (nicht `body`); Bericht mit „Einzelne Antworten“ → „In den letzten zwei Wochen … war ich …“ ohne „… …“.
   - Medikamenten-Plan › neues Mittel: Wochentage „Jeden Tag“ volle Zeile, Mo–So gleich breit (auch 390 px).
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten. Doc A409b W1–W8, A412 V1–V8, A415 R1–R3, A420b F1–F8 bleiben nach Vorschlag – Widerspruch je Nummer anpassen. Die Reihenfolge der Medikamente (30 Tage, Plan und eigene Kacheln getrennt) hat Claude selbst festgelegt – widerspricht Enrico, anpassen.
3. Danach aus „Offen“: `.movevit` und `.about__now` im Browser ansehen; Suche bei sehr kurzen Wörtern („Ei“, „Öl“).
4. Am Ende: Übergabe A424, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A423
- **Online-Lauf zu `ec3313c` (A422):** build und deploy „success“ (16:30/16:31 UTC), Anmerkungen nur Node-20-Hinweise. Testzahl im Protokoll nicht lesbar (403 ohne Anmeldung). „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A422 online** (Prüfprofil „Prüfung A423“, danach gelöscht, dunkel, 390 px, Tastatur): „Eigene Kachel anlegen“ ohne „Schon eingetragen“ ✓; „Was für ein Mittel?“ aufgeklappt dunkel (`base-select`, Liste `rgb(20,20,24)`), Haken bei der Wahl, Pfeiltasten/Enter wählen, Esc schließt, Hinweis darunter mit Fokus lesbar ✓; Zopiclon/Tilidin/Thomapyrin dunkel weinrot, Schrift hell ✓; „Rezept übernehmen“ „250 g Mehl“ → Weizen Mehl, Type 405 ✓; WHO-5 (10.12., 20.12., 18.12.), Kurve mit Pfeiltasten, zweiter Tipp klappt zu ✓, „Bisher ausgefüllt“ in 390 px ohne Überstand ✓, „Gelöscht · Rückgängig“ 2 s ✓; Arzttermin: „Fragebögen zum Befinden“ ab Werk aus, angetippt Bogen/Tag/Summe/Satz aus der Quelle, „Einzelne Antworten mitnehmen“ erst dann Antworten ✓; Überblick ohne Fragebögen ✓; Hilfe in „Was soll in den Bericht?“ nennt Fragebögen ✓. **Nicht geprüft:** Anstoß „Nicht jetzt“ (braucht 7 Tage Befinden; Test a422), Einwilligung „Zurücknehmen“ (Profil wurde ganz gelöscht), PIN (Enrico).
- **Befunde und behoben:** (1) „Salz“ (BLS) → „Gemüsesaft aus Tomate, mit Salz“ und „… mit Kümmel und Salz“ vor Speisesalz → Grundwort nur vor Komma und vor `MODS`, `PLAIN.salz` (Lehre 285). (2) „Rezept übernehmen“ „1 Prise Salz“ → „Salzstangen“ (Liste vor BLS) → `PLAIN` vor allen Quellen. (3) WHO-5-Kurve bis 30 → `fixedScale` (Lehre 286). (4) Bericht „… …“ → ein „…“. (5) Fokus nach Löschen/Rückgängig eines Bogens auf `body` → Überschrift (Lehre 287). (6) Wochentage im Plan nach Textlänge gestaffelt → `.chips--week`.

## Gebaut in A423
- **Medikamente nach Häufigkeit** (Enrico 20.12. 17:27): `USE_DAYS`, `useOf`, `byUse` in `meds.ts`; `MedTiles` ordnet Plan-Mittel und eigene Kacheln je für sich. Selbst entschieden (kein „Kacheln ordnen“ bei Medikamenten, also kein Vorrang zu klären): letzte 30 Tage, dann alle, dann zuletzt, dann Name.
- **Richtgewichte beim normalen Eintragen** (offen aus A420): `EntrySheet` (Einheiten aus `richtUnits`, `Weighed`, „≈“), `TileSheet` (neue BLS-Kacheln mit Einheiten), `lastPer` liest auch `e.per`. Hilfe `nc-richt` auch in „Eintragen“.
- **„Nährwerte berechnen“ in der Karte Nährwerte** (Enrico 17:34, Bildschirmfoto mit fünf Ringen und freiem Feld): `SollRow more`, `CalcButton` (`.soll.soll--go`, Akzentfarbe), `Open` `{ kind: 'calc'; from?: 'card' }`, Hilfe `ov-calc`.
- Suche, Kurve, Bericht, Fokus, Wochentage wie oben.
- Test `src/model/a423.test.ts` (12), a418/a422 angepasst. **Ganzer Lauf 3083 grün** (1452 + 854 + 777), E-Sources `src/workspace` 2250 grün, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A423 2026-12-20`.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A423 für Enrico (wenn er Zeit hat)
1. Medikamente: Stehen die Mittel, die du am häufigsten nimmst, vorn? Passt „letzte 30 Tage“?
2. Überblick › Karte „Nährwerte“: Knopf „Nährwerte berechnen“ im freien Feld – erkennbar als Knopf?
3. Eine Ei- oder Olivenöl-Kachel aus dem BLS in Stück bzw. EL eintragen – Richtgewicht und „Selbst gewogen“ verständlich?

## Offen
- `.movevit`, `.about__now` in einer Flucht (im Browser ansehen); Suche bei sehr kurzen Wörtern („Ei“ → „Ei-Einlauf“, „Öl“ → Fisch in Öl) – nur mit Begründung als `PLAIN`.
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A423, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **285:** Im BLS-Namen ist nach „mit“, „aus“, „und“ oder nach dem ersten Komma nie das Grundwort. Suchregeln mit einer Wortliste gegen die alte Fassung vergleichen (esbuild-Bündel in `$HOME/t`, siehe Chat A423).
- **286:** Eine feste Achse (`range`) darf die Teilstrich-Rundung nicht erweitern – Kurven mit `range` im Browser ansehen.
- **287:** Wer eine Zeile samt Knopf entfernt (Löschen, Rückgängig), setzt den Fokus vorher woanders hin.
