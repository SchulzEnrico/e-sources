# A442 – Übergabe E-Sources (ES-zen: Frühere Einträge anpassen, Farben im Bericht, keine Silbentrennung)

Stand: 21.12.2026, Mittag · Chat A442 · Nächster Chat: **A443 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A443 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A442: Frühere Einträge anpassen, farbiger Balken je Medikament, keine Silbentrennung, Lehren 317–319) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3231 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, die Antwort hinkt bis zu einer Minute nach; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A442 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte (sie gelten geräteweit).

## Auftrag A443
1. **Zuerst: Hat „Frühere Einträge anpassen“ bei Enrico geklappt?** Er schrieb 12:08 „Das mit dem Einträge glattziehen ist gut“, aber noch nicht, ob sein Bericht jetzt stimmt. Soll: „Zopiclon … Genommen an 5 von 30 Tagen“ mit einer Stärke (15., 16., 18., 19., 20.12.), Zinkorot und Lasea je einmal, Turmbräu und Kaffee mit Oatly nur unter dem heutigen Namen.
   - Hat er schon mit der Fassung A441 angepasst, kann ein **schwarzer Kaffee ohne „Dazu“ jetzt „Kaffee mit Oatly“ heißen** (Fehler in A441). Weg zurück: „Stand davor zurückholen“, dann mit der neuen Fassung noch einmal anpassen.
   - Fehlt ein früherer Name oder schlägt ES-zen die falsche Kachel vor: `likeness` und `BRAND` in `model/tidy.ts`.
   - Steht Turmbräu bei ihm teils unter „Trinken“ und teils unter „Gewohnheiten“, passt ES-zen nur innerhalb eines Bereichs an – dann mit ihm klären.
2. **A442 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A443“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur): neuer Name in Menü, Fenster und Hilfe; schwarzer Kaffee als Frage; „So lassen“, „Bleibt so“, „Wieder vorschlagen“, auch nach dem Neuladen; Balken und Legende in Überblick, Arzttermin und PDF, auch für einen einzelnen Tag; „Etwas festhalten“, Medikamente und Bewegung bei 390 px ohne geteilte Wörter.
3. Rückmeldungen von Enrico – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
4. Danach aus „Offen“.
5. Am Ende: Übergabe A443, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A442
- **Online-Lauf zu `45dd6a9` (A441):** build „success“ 10:58:36 UTC, deploy „success“ 10:59:06 UTC, Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A441 online** (Prüfprofil „Prüfung A442“, gelöscht): 14 Zeilen mit Medikamenten, Getränk, „Dazu“ und Plan per Tastatur angepasst; Arztansicht mit Zopiclon an 5 Tagen, Zinkorot und Lasea je einer Zeile; frühere Namen nicht mehr in „Aus der Liste wählen“; „Wieder zeigen“ und „Stand davor zurückholen“ nach dem Neuladen; dunkel, hell und 390 px.
- **Nicht online geprüft:** eine Kachel unter „Gewohnheiten“ anpassen (nur im Test), „Dazu“-Auswahl beim Eintragen.
- **Enricos echte Einträge sind nicht geprüft** – sie liegen nur auf seinen Geräten.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container mit nachgestellten Daten: dunkel 1160 px, hell 390 px, per Tastatur; PDF über 30 Tage und über einen Tag mit neun Mitteln in sieben Arten.

## Gebaut in A442
- **Neuer Name** (Enrico 12:08 „glattziehen ist komisch“): „Frühere Einträge anpassen“ in Menü, Fenster, Hilfe, Handbuch; Knopf „… Zeilen anpassen“. Im Code bleibt `tidy`.
- **Behoben:** Schwarzer Kaffee ohne „Dazu“ stand unter „Passt sicher“ und wurde zu „Kaffee mit Oatly“ (`bare` in `model/tidy.ts`). Jetzt eine Frage; Ja übernimmt auch die Milch.
- **Behoben:** Kennt die Kachel die Größe der Einheit nicht, ging die des Eintrags verloren (ml fehlten).
- **„So lassen“:** merkt sich ein Nein je Name und Kachel, nur an diesem Gerät; „Bleibt so“ mit „Wieder vorschlagen“.
- **Farbiger Balken vor jedem Medikament mit Legende** (Enrico 12:15): Bericht als PDF, Arzttermin, Überblick, auch unter „Tag für Tag“ (im Überblick dort ohne Balken). `Section.tones`, `Facts`, `DayLines`, `MedKey`, `Doc.bar`, `Doc.legend`.
- **Keine Silbentrennung** (Enrico 12:28 mit Bildschirmfoto „Trigger-Work-book“): `ui/wordFit.ts`, `--word`, `--fit`; „Etwas festhalten“ links ausgerichtet und breiter; „Synchronisieren“ und „Werte aus Health“ am iPhone mit der Erklärung darunter; im Zeitraum-Rad „Eigener“ statt des abgeschnittenen „Eigener Zeitraum“. Alle Fenster (eine Ebene tief, 200 je Breite) in 320, 360, 390, 768, 1160 und 1440 px gemessen.
- Test `a442.test.ts` (10). **Ganzer Lauf 3231 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe (`gz-leave`, `gz-stay`, `sh-med`), LIESMICH (Regeln A442, Lehren 317–319), Lastenheft F-282, `live_project.py A442 2026-12-21`.
- „Prüfteig A420“ aus dem eingebauten Browser entfernt.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A442 für Enrico (wenn er Zeit hat)
1. Passt der Name „Frühere Einträge anpassen“?
2. Steht irgendwo „Kaffee mit Oatly“, wo es schwarzer Kaffee war?
3. Stimmen Überblick und Bericht?
4. Sind die Balken und die Legende im Bericht so, wie du sie wolltest?
5. Ist an iPhone, iPad und Mac noch irgendwo ein Wort geteilt oder abgeschnitten?

## Offen
- Silbentrennung in **E-Sources selbst** (Formulare auf dem Blatt, `web/src/App.css`, `.paper--form`, `.paper__matrix`) ist noch an – Enricos Wunsch kam zu ES-zen; ob sie dort auch weg soll (Frage an Enrico).
- Der Name im Kopf (Menü-Knopf) wird am iPhone bei langen Namen mit „…“ gekürzt.
- Ob ES-zen beim Umbenennen oder Austauschen einer Kachel gleich anbieten soll, die früheren Einträge mitzunehmen (Frage an Enrico).
- Der Bericht zählt Tage, nicht Einnahmen: Viermal am selben Tag steht als ein Tag da. Ob „an … Tagen mehrmals“ dazu soll (Frage an Enrico).
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A442, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, `npx vitest run` (rund 150 s). Geänderte Dateien danach über `device_commit_files` zurück.
- **Im Container ansehen:** `npx vite es-zen --port 2912`, Profil über `localStorage` (`esource.zen.v1`) setzen, Playwright aus `/opt/npm-tools/node_modules/` mit `/usr/bin/google-chrome`.
- `git show` im Container immer mit `--no-pager` oder `| cat`, sonst wartet der Aufruf ohne Ende.

## Lehren
- **317:** Dieselbe Kennung heißt nicht dasselbe Ding: Was eine Angabe hinzudichtet (Milch im Kaffee), braucht ein Ja.
- **319:** Ob Text passt, entscheidet das längste Wort, das jemand eintippen kann. Die Breite richtet sich nach dem Wort.
- **318:** Namen für Funktionen sagen, was passiert – ein Wort aus einer Nachricht ist noch kein Name für einen Knopf.
