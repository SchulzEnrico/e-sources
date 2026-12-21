# A448 – Übergabe E-Sources (A447 online geprüft, alle Texte durchsucht)

Stand: 21.12.2026, 17:50 Uhr · Chat A448 · Nächster Chat: **A449 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A449 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 333–334) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3287 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; rund 3 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). Die Antwort ist manchmal kurz veraltet („in_progress“ nach „success“) – dann `actions/runs?per_page=4` ansehen. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A448 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A449
1. **Rückmeldungen von Enrico zuerst**, vor allem zur Kurve der Sit-Ups. Steht dort weiter nur ein Training, heißt die Übung im zweiten Training anders oder zählt anders (Sekunden statt Wiederholungen) – dann den Namen aus seinem Bildschirmfoto nehmen, nicht raten.
2. **A448 online prüfen:** eine nur abgehakte Übung antippen, der Satz endet mit „(… bis …). Eine Kurve …“. Mehr ist nicht geändert.
3. **GitHub-Bausteine anheben** (siehe „Offen“) – nur, wenn Enrico ja gesagt hat.
4. Danach aus „Offen“. Dort warten fast alle Punkte auf Enrico; ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A449, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A448
- **Online-Lauf zu `58230cc` (A447):** build „success“ 16:20:15 UTC, deploy „success“ 16:20:35 UTC, alle Schritte einzeln grün (auch „ES-zen“ und „Präsentation“, die beim Scheitern nicht rot würden). Zwei Anmerkungen, eine am build und eine am deploy, beide: Node 20 ist veraltet (siehe „Offen“). „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A447 online** (Prüfprofil „Prüfung A448“ mit erfundenen Daten, 390 px, gelöscht): Kurve der Sit-Ups im Überblick (4 Tage, hell) und auf der Seite „Training“ (4 Tage hell, 100 Tage dunkel) mit Achse und Tagen; Antippen und Pfeiltasten auf der Seite „Training“; Kurve WHO-5 mit 4 Bögen (hell) und 8 Bögen (dunkel); Workbook-Eintrag nur mit Skala („Wie ruhig war der Tag: 7 von 10“), leerer Eintrag „Noch ohne Text“; Gewohnheiten und „So oft genommen“ in der hellen Ansicht. Nach dem Löschen liegt nur der leere Stand im Speicher, kein Schlüssel nennt das Prüfprofil.
- **Textfehler im Testbrowser** (neue Fassung, 390 px, hell): vier Seiten und ihre Fenster in der Woche, der Überblick auch für Tag, Monat und Jahr, mit 1, 2, 4, 45 und 365 Tagen; dazu alle Texte für Bericht und Tabellen in der Rechnung. Gesucht: doppelte Punkte und Wörter, falsche Einzahl, Programmwörter, herausragende Seiten. Gefunden: nur der doppelte Punkt unten. Nicht dabei: Fenster hinter weiteren Schritten und das Menü.

## Gebaut in A448
- **ES-zen, nur abgehakte Übungen** (`exCurve.ts`): „… 18.12. bis 21.12.. Eine Kurve …“ hatte zwei Punkte hintereinander. Jetzt steht das Datum in Klammern.
- Test `es-zen/src/model/a448.test.ts` (1), ganzer Lauf 3287 grün.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A448 für Enrico (wenn er Zeit hat)
Nichts Neues. Es gilt weiter die Prüfliste A447: Sit-Ups antippen, in die Kurve tippen, Workbook-Einträge ohne Text.

## Offen
- **GitHub-Bausteine (braucht Enricos Ja, in A448 gefragt):** `.github/workflows` nutzt `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`. In A448 nachgesehen: `@v5` gibt es bei allen vier und läuft mit Node 24. `upload-pages-artifact` lässt ab v4 Dateien weg, die mit einem Punkt beginnen; in den `public`-Ordnern liegt keine. Geht etwas schief, die alten Nummern zurücksetzen.
- **Wort „Suchtest“ (Frage an Enrico):** In den Fragebögen steht „Ein Fragebogen ist ein Suchtest, keine Diagnose“ (`ONLY` in `mind.ts`). Das liest sich leicht als „Sucht-Test“. Vorschlag: „Ein Fragebogen gibt nur einen ersten Hinweis, keine Diagnose“.
- „So oft genommen“: rechts „1 von 4 Tagen“, darunter „An 1 von 30 Tagen eingetragen“. Der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Im Austausch-Ordner unter „Nach dem Update laden“ liegt eine Nachtrag-Datei vom 21.12., 09:44 Uhr. Ob Enrico sie schon geladen hat, ist von hier nicht zu sehen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Fragen an Enrico: beim Umbenennen einer Kachel gleich anbieten, die früheren Einträge mitzunehmen? Bericht zusätzlich mit „an … Tagen mehrmals“? Kacheln unter „Medikamente“ nur noch mit Streifen links?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A448, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A447, dazu:
- **Prüfprofil online anlegen:** im eingebauten Browser vorher den Speicher ansehen (dort liegen auch Enricos E-Sources-Daten, nie anfassen), dann nur `esource.zen.v1` setzen und neu laden. Einwilligungen: `meds.ok.v` = 4, `mind.ok.v` = 1, `habitSet.ok.v` = 1. Fragebögen öffnen: Seite „Workbooks“ › „WHO-5, Kurztest, PHQ-9, GAD-7“.
- **Textfehler suchen:** Playwright öffnet jede Seite und jedes Fenster und prüft Texte, `aria-label` und `title` mit Suchmustern. Bauen nach `…/site/e-sources/es-zen`, sonst fehlen die Dateien.

## Lehren
- **333:** Sätze mit eingesetzten Werten als ganzen Text testen, nicht nur bis kurz vor die Nahtstelle.
- **334:** Ein `click()` im Testwerkzeug rollt die Tabelle zur Seite, ein Antippen nicht.
