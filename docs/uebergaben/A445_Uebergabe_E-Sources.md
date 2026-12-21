# A445 – Übergabe E-Sources (Diagramme und Übungskurve in ES-zen, Projektbericht ohne Silbentrennung)

Stand: 21.12.2026, 15:25 Uhr · Chat A445 · Nächster Chat: **A446 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A446 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 324–327) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3261 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A445 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A446
1. **Rückmeldungen von Enrico zuerst**, vor allem zu den Diagrammen in Monat und Jahr und zur Kurve der Sit-Ups. Steht dort weiter nur ein Training, heißt die Übung im zweiten Training anders oder zählt anders (Sekunden statt Wiederholungen) – dann den Namen aus seinem Bildschirmfoto nehmen, nicht raten.
2. **A445 online prüfen** (Prüfprofil „Prüfung A446“, danach löschen): Überblick Monat und Jahr am iPhone-Format, Übungskurve, „Nach oben“ auf Seiten und in Fenstern, hell und dunkel; in E-Sources der Bericht als PDF, der Steckbrief und ein QR-Link (`?projekt=pj-es&blatt=stakeholders`) breit und bei 390 px.
3. Weitere Anzeigen mit demselben Blick ansehen (Enrico: „Das ist bei vielen Anzeigen so, oder so ähnlich“): „So oft genommen“, Gewohnheiten, Tagesziele (`AimDays`), Körperwerte (`TimeChart`), Fragebögen, Überblick je Workbook – jeweils mit vier Tagen und mit einem Jahr Daten.
4. Offenes aus E-Sources (unten), danach aus „Offen“.
5. Am Ende: Übergabe A446, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A445
- **Online-Lauf zu `45eb545` (A444):** build „success“ 13:10:03 UTC, deploy „success“ 13:10:19 UTC, keine Anmerkungen. „2 Aus ES-zen“ und Briefkasten leer.
- **A444 online** (Prüfprofil „Prüfung A445“, gelöscht samt Prüf-Produkt): „Frühere Einträge anpassen“ mit beiden Antworten per Tastatur, „Wird angepasst“, „Stand davor zurückholen“, „Alles angepasst“; dunkel und hell, 390 und 1024 px, nichts verrutscht, kein geteiltes Wort. Formular-Blätter online nur mit dem Steckbrief, die übrigen 43 im Testbrowser (1440, 390, im Pad 560 px): 0 geteilte Wörter, 0 abgeschnittene Felder.

## Gebaut in A445
- **ES-zen, Kurve je Übung** (Enrico 14:55, 14:57): immer alle Trainings, auch aus anderen Plänen und Schreibweisen (`exKey`, `pointsOf`), auch am einzelnen Tag. Vorher nur die Trainings des Zeitraums und nur dieselbe Kennung.
- **ES-zen, Diagramme** (14:59): `viewCols` in `model/stats.ts` – nur die Zeit mit Einträgen, dann Tage, Wochen oder Monate. Säulen statt überlappender Punkte. Überblick, Arzttermin, Energiekurve, PDF.
- **ES-zen, „Nach oben“** (15:06): `ui/ToTop.tsx`.
- **ES-zen, behoben:** Nach „Endgültig löschen“ blieben Nährwert-Berechnungen und die Rückgängig-Sicherung des Abgleichs (ganzes Profil samt Medikamenten) auf dem Gerät (`model/forget.ts`, räumt beim Start auch alte Reste weg).
- **Projektbericht als PDF ohne Silbentrennung:** geteilte Wörter 673 → 0 (Beispielprojekt), 157 statt 156 Seiten; `textWidth.ts`, `fitTable`, `esFit` (verteilt die Spalten im Browser neu, auch im Bericht ohne Paged.js). Kästen in PSP, Zielhierarchie, Organigramm mit ganzen Wörtern. Kapitelüberschriften stehen nicht mehr allein auf einer Seite.
- **E-Sources, Formulare:** Zahlenfelder nach Stellenzahl (`numWidth`), einzeilige Textfelder brechen um (Textfeld statt Eingabezeile, Enter speichert), „Lenkungsausschuss“ passt, Kapitel-Rad passt bei 390 px.
- **E-Sources, QR-Links:** am iPhone öffnet das Blatt im Pad, vorher geschah nichts; eine Tour startet dabei nicht mehr und stellt die Ansicht nicht um (`OPENED_BY_LINK`).
- **E-Sources, behoben:** Im Notes & Docs Desk waren Formular-Pad, Ziehvorschau, „Pad geschlossen“ und Feierabend-Hinweis unsichtbar (CSS-Regel stärker als ihre Ausnahmen). X im Formular-Pad links.
- Tests `src/workspace/a445.test.ts` (8), `es-zen/src/model/a445.test.ts` (11).

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A445 für Enrico (wenn er Zeit hat)
1. Überblick › Woche › Training › „Sit-Ups“ antippen: Steht die ganze Kurve da?
2. Überblick › Monat und Jahr: Sind Befinden, Trinken und Aktivitäten gut zu lesen?
3. Weit nach unten rollen: Bringt dich der Pfeil nach oben?
4. Projektbericht als PDF: Sind alle Wörter ganz?

## Offen
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut. Beim allerersten Öffnen über einen QR-Link liegt am Rechner ein leeres Notizblock-Pad über dem Blatt. Arbeitspaketbeschreibung: ein Pflicht-Sternchen ragt 4 px heraus.
- Fragen an Enrico: beim Umbenennen einer Kachel gleich anbieten, die früheren Einträge mitzunehmen? Bericht zusätzlich mit „an … Tagen mehrmals“? Kacheln unter „Medikamente“ nur noch mit Streifen links?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A445, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
- Testlauf im Container (Repo klonen, `npm ci` in `web`, `npx vitest run`), Dateien über `device_commit_files` zurück.
- **Bericht messen:** `reportHtml` mit `addSampleProject` über `esbuild` in eine HTML-Datei, `paged.polyfill.js` daneben, mit Playwright öffnen, auf `dataset.paged === 'fertig'` warten, jedes Wort mit `Range.getClientRects` prüfen.
- **ES-zen mit Daten:** Zustand über `localStorage` `esource.zen.v1` setzen, je einmal mit 4, 100 und 340 Tagen.

## Lehren
- **324:** Grafiken mit den Daten prüfen, die jemand nach einer Woche hat.
- **325:** „Endgültig löschen“ prüft man im Speicher, nicht auf dem Bildschirm.
- **326:** „In diesem Zeitraum zu wenig“ ist ein Fehler, wenn die Daten da sind.
- **327:** Ausblende-Regeln in `:where()` setzen, sonst übertrumpfen sie ihre Ausnahmen.
