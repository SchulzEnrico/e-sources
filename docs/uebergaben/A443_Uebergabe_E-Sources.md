# A443 – Übergabe E-Sources (ES-zen: schwarzer Kaffee richtiggestellt, gleiche Kacheln am iPhone)

Stand: 21.12.2026, Nachmittag · Chat A443 · Nächster Chat: **A444 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A444 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A443: Name der Kachel ohne „Dazu“, Raster nebeneinander, Lehren 320–321) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3235 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A443 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte (sie gelten geräteweit).

## Auftrag A444
1. **Zuerst: Was sagt Enrico zu seinem Bericht?** Soll: Zopiclon an 5 von 30 Tagen (15., 16., 18., 19., 20.12.), Zinkorot und Lasea je einmal. Er hat das bis zum Ende von A443 nicht bestätigt; seine Einträge liegen nur auf seinen Geräten. Schwarzer Kaffee, der fälschlich „Kaffee mit Oatly“ heißt, steht nach dem Laden der neuen Fassung unter Menü › „Frühere Einträge anpassen“ als Frage.
2. **A443 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A444“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur): Frage „Kaffee mit Oatly“ ohne „Dazu“ mit beiden Antworten; „Alles angepasst“; Medikamenten-Kacheln gleich groß; Name im Kopf.
3. Rückmeldungen von Enrico – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad. In A443 lagen keine neuen vor.
4. **Silbentrennung in E-Sources selbst** (Enricos Vorgabe „keine Silbentrennung“ gilt für alle Oberflächen, deshalb keine Frage mehr). Nicht einfach `hyphens` abschalten: `.paper--form .pjf__table`, `.paper__matrix`, `textarea.paper__namein`, `.pjf__joinLbl` (`web/src/App.css`) und die Tabellen in `gpmReport.ts` haben `overflow-wrap: anywhere` – ohne Trennung würden Wörter ohne Strich zerschnitten. Weg: längstes Wort je Spalte messen wie `ui/wordFit.ts` in ES-zen, Spaltenbreiten und Schrift danach, alle Formulare auf dem Blatt und im PDF ansehen. `web/praesentation/src` ist eine Kopie – vorher klären, wie sie entsteht (`praesentation.sh`).
5. Danach aus „Offen“.
6. Am Ende: Übergabe A444, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A443
- **Online-Lauf zu `270f2ee` (A442):** build „success“ 12:07:27 UTC, deploy „success“ 12:07:44 UTC, Anmerkungen nur Node-20-Hinweis. 3231 Tests auch im Container grün. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A442 online** (Prüfprofil „Prüfung A443“, gelöscht samt Prüf-Produkten): neuer Name in Menü und Fenster; schwarzer Kaffee als Frage; „So lassen“, „Bleibt so“, „Wieder vorschlagen“ per Tastatur und nach dem Neuladen; Zopiclon aus drei Schreibweisen und „Schlaftablette“ zusammen an 5 von 30 Tagen; Balken und Legende in Überblick und Arzttermin, 30 Tage und einzelner Tag; hell bei 390 px alle acht Bereiche, Menü, „Etwas genommen“, Plan, „Oft genutzt“ und Berichtsfenster gemessen: kein geteiltes Wort.
- **Nicht online geprüft:** der Bericht als PDF (nur im Container, Monat und Woche; Zinkorot, Zopiclon, Legende stimmen), „Etwas festhalten“, der neue Name in der Hilfe.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container: 1160 px dunkel, 390 px hell und dunkel, 320 px dunkel, per Tastatur.

## Gebaut in A443
- **Schwarzer Kaffee aus A441** (`hollow`, `leftAfter` in `model/tidy.ts`): Heißt ein Eintrag wie die Kachel und steht nichts unter „Dazu“, fragt „Frühere Einträge anpassen“: „Kaffee, schwarz“ oder „Kaffee mit Oatly“. Braucht den „Stand davor“ nicht.
- **Behoben:** „Alles angepasst“ fehlte, solange Einträge ohne passende Kachel übrig waren.
- **Behoben:** Medikamente aus dem Plan und eigene Kacheln standen am iPhone in zwei Schriftgrößen und Breiten untereinander (`fitWords` rechnet Raster nebeneinander gemeinsam).
- **Behoben:** Name im Kopf „Prüfun…“ – jetzt nur ganze Wörter (`.who__name`).
- Test `a443.test.ts` (4). **Ganzer Lauf 3235 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe (`gz-row`), LIESMICH (Regeln A443, Lehren 320–321), Lastenheft F-282, `live_project.py A443 2026-12-21`.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A443 für Enrico (wenn er Zeit hat)
1. Fragt „Frühere Einträge anpassen“ nach „Kaffee mit Oatly“? Dann je Zeile wählen, was es war.
2. Stimmen im Bericht Zopiclon (5 Tage), Zinkorot und Lasea (je einmal)?
3. Sind unter Eintragen › „Medikamente“ am iPhone alle Kacheln gleich groß?

## Offen
- Ob ES-zen beim Umbenennen oder Austauschen einer Kachel gleich anbieten soll, die früheren Einträge mitzunehmen (Frage an Enrico).
- Der Bericht zählt Tage, nicht Einnahmen: Viermal am selben Tag steht als ein Tag da. Ob „an … Tagen mehrmals“ dazu soll (Frage an Enrico).
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Die Frage zu „Kaffee mit Oatly“ stellt eine Antwort für alle Tage der Zeile; einzelne Tage trennt sie nicht.
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A443, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, `npx vitest run` (rund 170 s). Geänderte Dateien danach über `device_commit_files` zurück.
- **Im Container ansehen:** `npx vite es-zen --port 2912`, Profil über `localStorage` (`esource.zen.v1`) setzen, Playwright aus `/opt/npm-tools/node_modules/` mit `/usr/bin/google-chrome`.
- **Eingebauter Browser:** ein Skript je Aufruf (`browser_repl`), Prüfdaten über `localStorage` nur, wenn dort `profiles` leer ist; `setViewportSize({width:390,height:844})` für das iPhone, danach `null`.

## Lehren
- **320:** Wer einen Fehler behebt, der schon Daten verändert hat, behebt auch die Daten.
- **321:** Jede Antwort auf eine Frage darauf prüfen, ob sie die Gegenfrage auslöst.
