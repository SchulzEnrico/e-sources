# A446 – Übergabe E-Sources (Anzeigen mit wenigen Tagen und mit einem Jahr, Überblick viel schneller)

Stand: 21.12.2026, 16:35 Uhr · Chat A446 · Nächster Chat: **A447 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A447 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 328–330) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3277 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A446 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A447
1. **Rückmeldungen von Enrico zuerst**, vor allem zu Diagrammen, Leisten und zur Kurve der Sit-Ups. Steht dort weiter nur ein Training, heißt die Übung im zweiten Training anders oder zählt anders (Sekunden statt Wiederholungen) – dann den Namen aus seinem Bildschirmfoto nehmen, nicht raten.
2. **A446 online prüfen** (Prüfprofil „Prüfung A447“, danach löschen und den Speicher ansehen, auch Schlüssel mit `es-zen:`): „So oft geschafft“, „Gewohnheiten“, „So oft genommen“, Körperwerte in Woche, Monat und Jahr; Skala im Workbook mit über 60 Einträgen; dazu die Übungskurve mit Daten (online in A446 nicht angesehen). In E-Sources der QR-Link `?projekt=pj-es&blatt=charter` in einem Browser ohne gespeicherten Stand.
3. **GitHub-Bausteine anheben** (Anmerkung zum Lauf A445, siehe „Offen“) – nur, wenn Enrico ja sagt.
4. Tempo weiter ansehen: `sections` in `stats.ts` ist mit einem Jahr Daten jetzt der größte Posten.
5. Danach aus „Offen“. Am Ende: Übergabe A447, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A446
- **Online-Lauf zu `deda301` (A445):** build „success“ 14:51:31 UTC, deploy „success“ 14:51:48 UTC. Je eine Anmerkung: Node 20 ist veraltet (siehe „Offen“), sonst nichts. „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A445 online** (Prüfprofil „Prüfung A446“ mit erfundenen Daten, gelöscht): Überblick Monat mit vier Tagen und Jahr mit 340 Tagen bei 390 px, dunkel; „Nach oben“ auf der Seite. E-Sources: QR-Links zu Stakeholdern und Steckbrief bei 390 und 1440 px, keine Tour, kein geteiltes Wort. Projektbericht online: 77 Seiten, 19.157 Wörter, 0 geteilt.
- **Online nicht angesehen:** Übungskurve mit Daten, „Nach oben“ in Fenstern, helle Ansicht.

## Gebaut in A446
- **ES-zen, Leiste „an welchen Tagen“** (`model/strip.ts`, `ui/Strip.tsx`): „So oft geschafft“, „Gewohnheiten“, „So oft genommen“. Gezählt ab dem ersten Eintrag, lange Zeiträume als Wochen oder Monate mit Tippen und Pfeiltasten. Vorher: „2 von 30 Tagen“ nach vier Tagen, ineinanderlaufende Tageszahlen im Monat, im Jahr nur ein Balken. „Tage ohne Alkohol“ rechnete heute im „von … Tagen“ mit.
- **ES-zen, Gewohnheiten und Medikamente:** Im Jahr stehen auch Stoffe, die länger als 30 Tage her sind, dazu die Zahl für den ganzen Zeitraum. Einordnung und Quellen unverändert; nur „An … von … Tagen steht kein Alkohol“ nennt jetzt nie mehr Tage, als es Einträge gibt.
- **ES-zen, Körperwerte** (`model/bands.ts`, `BandChart`): ab 46 Messungen Balken vom niedrigsten bis zum höchsten Wert je Tag, Woche oder Monat.
- **ES-zen, Workbooks:** Skalen mit über 60 Einträgen zeigen alle statt der letzten 60 (Punktgröße = Häufigkeit); je Frage zuerst 20 Antworten.
- **ES-zen, Tempo:** ein Antippen im Überblick mit einem Jahr Daten im Testbrowser von rund 4,7 s auf rund 0,3 s.
- **ES-zen, Jahreswechsel:** „Dez 25 … Dez 26“, „26.12.2025 bis 21.12.2026“.
- **ES-zen, behoben:** Merker „gesichert“ und „gefragt“ (`safe.ts`) blieben nach dem Löschen eines Profils auf dem Gerät.
- **E-Sources, behoben:** leeres Notizblock-Pad über dem Blatt beim allerersten Öffnen über einen QR-Link am Rechner; Pflicht-Sternchen in der Arbeitskarte ragte 4 px heraus.
- Fragebögen, Gewicht und Energie angesehen: passen, dort nur Jahreszahlen.
- Tests `es-zen/src/model/a446.test.ts` (14), `src/workspace/a446.test.ts` (2). Jedes Wort im Überblick bei 320, 390, 768 (hell) und 1440 px mit 1, 4, 100 und 365 Tagen gemessen: nichts geteilt, nichts ragt heraus.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A446 für Enrico (wenn er Zeit hat)
1. Überblick › Monat › „So oft geschafft“: Stimmt die Zahl der Tage, und ist die Leiste gut zu lesen?
2. „So oft genommen“ und „Gewohnheiten“: Passt die Leiste zu dem, was du eingetragen hast?
3. Körperwerte mit vielen Messungen: Sind die Balken verständlich?
4. Workbook › „Überblick über alle Einträge“: Findest du ältere Antworten über „Weitere zeigen“?

## Offen
- **GitHub-Bausteine:** `.github/workflows` nutzt `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`; GitHub lässt sie schon auf Node 24 laufen, es klappt. Neuere mit Node 24: `checkout@v5`, `setup-node@v5`, `upload-pages-artifact@v5`, `deploy-pages@v5`. Nicht geändert, weil sich der Lauf vorher nicht ausprobieren lässt; geht etwas schief, die alten Nummern zurücksetzen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Fragen an Enrico: beim Umbenennen einer Kachel gleich anbieten, die früheren Einträge mitzunehmen? Bericht zusätzlich mit „an … Tagen mehrmals“? Kacheln unter „Medikamente“ nur noch mit Streifen links?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A446, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
- Testlauf im Container (Repo klonen, `npm ci` in `web`, `npx vitest run`), Dateien über `device_commit_files` zurück.
- **ES-zen mit Daten:** kleines Skript mit `addProfile` und `cleanState` über `esbuild`, Ergebnis als `esource.zen.v1` in den Speicher; mit 1, 4, 100 und 365 Tagen, `view.span` = `w`, `m`, `j`.
- **Zeit messen:** `PerformanceObserver` mit `longtask` beim Antippen einer Auswahl, Aufschlüsselung mit dem CDP-Profiler in Playwright.
- **Bericht online ohne Druckdialog:** `window.open` kurz ersetzen, Adresse abfangen, `print()` im Text entfernen und in einem unsichtbaren `iframe` messen.
- **E-Sources wie online:** `npx vite build --outDir …/e-sources` und mit `python3 -m http.server` öffnen; im Entwicklungsmodus fehlt das Live-Projekt.

## Lehren
- **328:** Mit einem Jahr Daten auch die Zeit messen, nicht nur hinsehen.
- **329:** „x von y Tagen“ braucht ein ehrliches y: nur Tage, an denen es überhaupt zählen konnte.
- **330:** Beim Löschen alle Schlüssel des Speichers ansehen, nicht nur die mit dem üblichen Anfang.
