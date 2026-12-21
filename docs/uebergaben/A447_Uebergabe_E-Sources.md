# A447 – Übergabe E-Sources (Übungskurve wie alle Kurven, schneller mit einem Jahr Daten)

Stand: 21.12.2026, 17:05 Uhr · Chat A447 · Nächster Chat: **A448 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A448 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 331–332) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3286 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). Die Antwort ist manchmal kurz veraltet („in_progress“ nach „success“) – dann `actions/runs?per_page=4` ansehen. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A447 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A448
1. **Rückmeldungen von Enrico zuerst**, vor allem zur Kurve der Sit-Ups. Steht dort weiter nur ein Training, heißt die Übung im zweiten Training anders oder zählt anders (Sekunden statt Wiederholungen) – dann den Namen aus seinem Bildschirmfoto nehmen, nicht raten.
2. **A447 online prüfen** (Prüfprofil „Prüfung A448“, danach löschen und den Speicher ansehen): Kurve je Übung mit Achse, Tagen und Antippen im Überblick **und** auf der Seite „Training“ (dort in A447 nicht eigens angesehen), Kurve eines Fragebogens (Tage unter den Punkten), Workbook-Eintrag nur mit Skala.
3. **GitHub-Bausteine anheben** (siehe „Offen“) – nur, wenn Enrico ja sagt.
4. Danach aus „Offen“. Am Ende: Übergabe A448, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A447
- **Online-Lauf zu `d9a26f9` (A446):** build „success“ 15:39:29 UTC, deploy „success“ 15:39:49 UTC. Eine Anmerkung am build: Node 20 ist veraltet (siehe „Offen“). „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A446 online** (Prüfprofil „Prüfung A447“ mit erfundenen Daten, 390 px, gelöscht): „So oft geschafft“, „So oft genommen“, „Gewohnheiten“ und Körperwerte in Woche und Jahr (dunkel, 365 Tage), „So oft geschafft“ und Körperwerte im Monat (hell, vier Tage); Skala mit 365 Einträgen; Übungskurve mit 122 Trainings; „Nach oben“ im Workbook-Fenster (Fokus auf dem Titel). Nach dem Löschen nur der leere Stand im Speicher; ein alter Merker `es-zen:gesichert:…` von früher ist mit weggeräumt.
- **E-Sources, QR-Link** `?projekt=pj-es&blatt=charter` in einem frischen Browser ohne Stand (Cloud-Browser, 1440 px): Steckbrief offen, kein leeres Pad, keine Tour.
- **Online nicht angesehen:** Gewohnheiten und „So oft genommen“ in der hellen Ansicht.

## Gebaut in A447
- **ES-zen, Kurve je Übung** (`model/exCurve.ts`, `PointChart`): war das einzige Diagramm ohne Achse, Tage und Antippen. Jetzt wie die Körperwerte, weiter klein (104 px) und immer über alle Trainings, jedes ein Punkt. Nur abgehakte Übungen: Satz statt gerader Linie.
- **ES-zen, Tage unter den Punkten:** bei Übungen und Fragebögen stand der Tag links neben seinem Punkt.
- **ES-zen, Workbooks:** Einträge nur mit Skalen oder Auswahlen zeigen diese in der Liste statt „Noch ohne Text“ (`excerpt`).
- **ES-zen, Tempo mit einem Jahr Daten** (Testbrowser, vierfach gebremst wie ein älteres Handy): „Training“ öffnen von rund 0,7 auf 0,4 s, Monat von rund 0,9 auf 0,3 s, Jahr von rund 0,8 auf 0,6 s. Ungebremst reagiert ein Antippen im Überblick in 0,05 bis 0,1 s.
- Tests `es-zen/src/model/a447.test.ts` (9), ganzer Lauf 3286 grün. Kurve bei 320, 390 und 1440 px, hell und dunkel, mit 4, 100 und 365 Tagen angesehen: nichts ragt heraus.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A447 für Enrico (wenn er Zeit hat)
1. Überblick › Training › „Sit-Ups“ antippen: Stehen alle Trainings da, und ist die Kurve gut zu lesen?
2. In die Kurve tippen: Steht darüber das richtige Training?
3. Workbook öffnen: Erkennst du Einträge ohne Text jetzt an ihrer Skala oder Auswahl?

## Offen
- **GitHub-Bausteine (braucht Enricos Ja):** `.github/workflows` nutzt `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`; GitHub lässt sie schon auf Node 24 laufen, es klappt. Neuere mit Node 24: `checkout@v5`, `setup-node@v5`, `upload-pages-artifact@v5`, `deploy-pages@v5`. Geht etwas schief, die alten Nummern zurücksetzen.
- Im Austausch-Ordner unter „Nach dem Update laden“ liegt eine Nachtrag-Datei vom 21.12., 09:44 Uhr. Ob Enrico sie schon geladen hat, ist von hier nicht zu sehen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Fragen an Enrico: beim Umbenennen einer Kachel gleich anbieten, die früheren Einträge mitzunehmen? Bericht zusätzlich mit „an … Tagen mehrmals“? Kacheln unter „Medikamente“ nur noch mit Streifen links?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A447, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
- Testlauf im Container (Repo klonen, `npm ci` in `web`, `npx vitest run`), Dateien über `device_commit_files` zurück.
- **ES-zen mit Daten:** kleines Skript mit `addProfile` und `cleanState` über `esbuild`, Ergebnis als `esource.zen.v1` in den Speicher; mit 1, 4, 100 und 365 Tagen, `view.span` = `w`, `m`, `j`.
- **Zeit messen:** `PerformanceObserver` mit `longtask` beim Antippen einer Auswahl, Aufschlüsselung mit dem CDP-Profiler in Playwright.
- **Bericht online ohne Druckdialog:** `window.open` kurz ersetzen, Adresse abfangen, `print()` im Text entfernen und in einem unsichtbaren `iframe` messen.
- **E-Sources wie online:** `npx vite build --outDir …/e-sources` und mit `python3 -m http.server` öffnen; im Entwicklungsmodus fehlt das Live-Projekt.
- **Schneller Vergleich alt gegen neu:** `git worktree add ~/old HEAD`, beide Stände bauen und mit demselben Messskript nacheinander öffnen – nie, während die Tests laufen.

## Lehren
- **331:** Setzt man eine Grafik in eine andere Umgebung, im Bild prüfen, ob Linie und Punkte aufeinander liegen.
- **332:** Im eingebauten Browser im Hintergrund das Rad mit Tasten drehen, nicht mit Klick auf die Stellung.
