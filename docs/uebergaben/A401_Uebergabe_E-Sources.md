# A401 – Übergabe E-Sources (ES-zen: Training online geprüft, Medikamente eigener Bereich fertig, Überblick ohne Lücken, Tagesablauf im Fenster)

Stand: 19.12.2026, abends · Chat A401 · Nächster Chat: **A402 E-Sources** · ein Commit (A401, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A402 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regeln A401: Medikamente als eigener Bereich, Mauerwerk, Tagesablauf) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2838 ES-zen-Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A401 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` ggf. neu anlegen).

## Auftrag A402 (ohne Enrico machbar, in dieser Reihenfolge)
1. **A401 online selbst prüfen** (eingebauter Browser, Prüfprofil „Prüfung A402“, danach löschen; auch 390 px):
   - Rad „Was möchtest du eintragen?“: **Medikamente direkt nach Trinken**; ohne Einwilligung die Einwilligung (Text mit „Etwas genommen“ und „Einordnung“).
   - Gewohnheiten-Einwilligung geben, zwei Medikamente unter Gewohnheiten anlegen (ging nur vor A401 – deshalb **direkt in den Speicher des Prüfprofils** schreiben, Lehre 201: `habits` mit `group: 'benzo'`, eine eigene Kachel in `habitSet.tiles`), dann Medikamenten-Einwilligung → **„Deine 2 Einträge … übernehmen?“** mit Vorschau; „Nicht jetzt“ → leiser Knopf bleibt; „Übernehmen“ → Einträge stehen unter Medikamente, Kachel oben, unter Gewohnheiten keine Medikamenten-Gruppen mehr.
   - „Etwas genommen“ › Schlaf- und Beruhigungsmittel an mehreren Tagen → Karte **„So oft genommen“**; mit Alkohol am selben Tag → Warnung beim Mischen.
   - Bericht/Tabellen: Abschnitt „Aktuelle Medikation“ mit den Einträgen, unter „Gewohnheiten“ keine Medikamente.
   - **Überblick** (Woche): Karten ohne Lücken (Enricos Bildschirmfoto 19:02: Gewicht/Körperwerte).
   - **Tagesansicht** mit vielen Einträgen: „N Einträge: …“, nur die letzten sechs, **„Ganzen Tagesablauf zeigen“** öffnet ein scrollbares Fenster, Antippen öffnet den Eintrag.
   - Training: „Training gestern“ und „zuletzt gestern“ jetzt klein.
   Fehler gleich beheben.
2. **Doc A399 nachziehen** (https://claude.ai/artifact/LeKAbenvnMt94JQJbjpQvT): MB1 „direkt nach Gewohnheiten“ → „direkt nach Trinken (Enrico 19.12. 18:56)“, MB4 Hinweis „Schmerzmittel und Nasenspray behalten ihre bisherige Einordnung“, Abschnitt „Gebaut in A400/A401“; PDF neu nach `docs/Arbeitspakete/`.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A402, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A401
- **Lauf 484 (A400, 0f6a8a5) grün**, „ES-zen (eigene App)“ und „deploy“ erfolgreich, einzige Anmerkung die bekannte Node-20-Warnung. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **Seite „Training“ online** (Prüfprofil „Prüfung A401“ angelegt und über „Endgültig löschen“ gelöscht): Seiten-Rad › Training zeigt die Seite mit Tag-Auswahl, Pläne links, Tabelle rechts; „Plan übernehmen“ mit Text → danach Tabelle des neuen Plans; „Neuen Plan anlegen“ → Plan bleibt beim Bearbeiten stehen, „Aus anderen Plänen“ übernimmt; „Tabelle“ bei Plan B wechselt; einen Tag zurück → Training gestern gespeichert, steht unter „Training gestern“ und auf „Eintragen“ am selben Tag; Zeitraum Woche → Überblick, zurück auf Tag → wieder Training; Rundgang (16 Schritte) markiert richtig; 390 px ohne Überstand, Tabelle darunter, „Tabelle“ scrollt hin; „Training heute“ › Zurück → Seite. **Befund:** „Training Gestern“, „zuletzt Gestern“ und „Stand am Gestern“ (Gewohnheiten) – behoben (`dayLower`, `dayAt`).

## Gebaut in A401
- **Medikamente MB10 Schritte 2–5, `MEDS_PAGE = true`:** Einordnung (`onceUses`, `medUses`, `MED_RATED`, `MedRates`, Hinweise an `OnceRow`), `MED_CONSENT` 4 mit ergänztem Text, Umzug mit Vorschau (`movableOf`, `moveFromHabits`, `askedMove`, `MoveOffer`, eigene Kacheln `meds.tiles`), Gruppen aus Gewohnheiten genommen (`habitGroup`), Bericht/Tabellen (`inMedsPart`, `medLinesOf`, `medCount`, `Medikamente_ohne_Plan.csv`), Hilfe (`me-once`, `me-plan`, `me-own`, `me-move`, `me-rate`, im Rundgang „Eintragen“), Datenschutz, Handbuch Kap. 15.
- **Medikamente im Rad nach „Trinken“** (Enrico 18:56). Im Bericht bleibt „Aktuelle Medikation“ oben (Doc A374 M7) – Enrico gefragt, keine Antwort bis Chatende.
- **Überblick ohne Lücken** (Enrico 19:03): `useMason`.
- **Tagesansicht kurz** (Enrico 19:07/19:08): Anzahl je Bereich, letzte sechs, Fenster „Tagesablauf“ (Hilfe-Ort und `tag-all`).
- `a401.test.ts` (9), a400/a381 angepasst. **Ganzer Lauf: 2838 grün**, `tsc -p es-zen` sauber, Probebau gelungen.

## Prüfliste A401 für Enrico (wenn er Zeit hat)
1. Eintragen › Rad: **Medikamente** steht direkt nach Trinken. Einwilligung neu geben (Text ist ergänzt).
2. Hattest du Medikamente unter Gewohnheiten: **„… übernehmen?“** – Vorschau ansehen, „Übernehmen“.
3. Überblick › Woche: Karten ohne Lücken.
4. Tag mit vielen Einträgen: nur die letzten sechs, **„Ganzen Tagesablauf zeigen“** öffnet das Fenster.

## Offen
- A401 online prüfen (A402), Doc A399 nachziehen, E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A401, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **204:** Beim Einfügen eines Kommentars in eine lange Zeile nie `//` mitten in die Zeile setzen – der Rest der Zeile ist dann weg (A401: `const tests …` hinter `uses`). In Einzeilern `/* … */` nehmen; danach sofort `tsc` (Lehre 202).
- **205:** Neue Oberflächen erst nach „cpo“ online prüfbar (Browser erreicht den Entwicklungs-Server in der VM nicht) – deshalb Prüfung der eigenen Bauteile immer als Punkt 1 in die nächste Übergabe.
