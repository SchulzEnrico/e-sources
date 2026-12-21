# A440 – Übergabe E-Sources (ES-zen: Bericht mit einer Zeile je Mittel)

Stand: 21.12.2026, Vormittag · Chat A440 · Nächster Chat: **A441 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A441 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A440: eine Zeile je Mittel, Stärke ohne Einheit, fast gleiche Namen, Lehren 313–314) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3208 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, die Antwort hinkt bis zu einer Minute nach; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A440 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A441
1. **Zuerst der Bericht für den Arzt:** Hat Enrico ES-zen neu geladen und die Datei `2026-12-21_Nachtrag_Zopiclon.json` übernommen? Dann muss „Zopiclon … Genommen an 5 von 30 Tagen“ dastehen (15., 16., 18., 19., 20.12.; 2 Tage standen schon da, 3 hatte er nicht eingegeben, 10:54). Zinkorot und Lasea je eine Zeile. Wenn etwas fehlt, zuerst das.
   - Nennt er Stärke und Menge (Frage vom 21.12.: an allen Tagen 1 Tablette mit 7,5 mg?), eine **neue** Datei mit denselben Ids (`nachtrag-zopiclon-<Tag>`) und `str`/`dose` schreiben. Erst mit der Fassung A440 ergänzt ES-zen damit die leeren Felder.
2. **A440 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A441“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur): Bericht und „Beim Arzttermin zeigen“ mit Plan und Einzeleinträgen, Frage bei fast gleichen Namen (Ja, Nein, nach dem Neuladen), „Zählt zusammen“ mit Tagen in eigener Zeile, Nachtrags-Datei zweimal und mit Stärke.
3. Rückmeldungen von Enrico – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
4. Danach aus „Offen“.
5. Am Ende: Übergabe A441, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A440
- **Online-Lauf zu `3c305b9` (A439):** build „success“ 09:49:23 UTC, deploy „success“ 09:49:41 UTC, Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A439 online** (Prüfprofil „Prüfung A440“, gelöscht): Nachtrags-Datei ohne Einwilligung, mit Einwilligung und zweimal; „Gleiche Mittel zusammenzählen“; „Oft genutzt“ bei 390 px mit vier Einnahmen ohne Verrutschen, „+3“ und Entfernen per Tastatur mit Fokus in der Kachel, dunkel und hell.
- **Nicht online geprüft:** die Frage nach dem Umbenennen einer Kachel, „Trennen“.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container, mit nachgestellten Daten nach Enricos Bildschirmfoto: Berichtsfenster, PDF und Arztansicht, dunkel 1160 px und hell 390 px. Nicht mit Enricos echten Einträgen (liegen nur auf seinen Geräten).

## Gebaut in A440
- **Eine Zeile je Mittel** (Enrico 10:51 mit Bildschirmfoto): `medFacts` in `model/medSame.ts`; „7,5“ = „7,5 mg“; Zahl am Ende des Namens ist Stärke; `reKey` für Antworten aus A439.
- **Frage bei fast gleichen Namen:** `nearsOf`, `notSame`, `SameAsk`.
- **Nachtrags-Datei ergänzt Stärke und Menge** (`Added.filled`).
- **Behoben:** Name und Tage klebten unter „Zählt zusammen“ aneinander; zweites Laden meldete „0 Einnahmen nachgetragen“.
- Test `a440.test.ts` (8). **Ganzer Lauf 3208 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe (`me-equal`), LIESMICH (Regeln A440, Lehren 313–314), Lastenheft F-282, `live_project.py A440 2026-12-21`.

## Für Enrico
ES-zen neu laden („Neue Fassung da – Jetzt laden“), dann die Nachtrags-Datei übernehmen. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A440 für Enrico (wenn er Zeit hat)
1. Steht jedes Mittel im Bericht nur noch einmal, und stimmen die Tage bei Zopiclon, Zinkorot und Lasea?
2. Fragt ES-zen im Berichtsfenster nach Namen, die wirklich dasselbe Mittel sind?

## Offen
- Stärke und Menge der nachgetragenen Zopiclon-Einnahmen (Frage an Enrico, siehe Auftrag 1).
- Der Bericht zählt Tage, nicht Einnahmen: Viermal am selben Tag steht als ein Tag da. Ob „an … Tagen mehrmals“ dazu soll (Frage an Enrico).
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit).
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A440, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, `npx vitest run` (rund 165 s). Geänderte Dateien danach über `device_commit_files` zurück.
- **Bericht im Container ansehen:** `npx vite es-zen --port 2912`, Profil über `localStorage` (`esource.zen.v1`) setzen, mit Playwright und `/usr/bin/google-chrome` erstellen, PDF mit `pdftoppm` ansehen.

## Lehren
- **313:** Einen Bericht immer als Ganzes lesen: Zwei richtige Zeilen zu demselben Mittel sind für den Leser ein Fehler.
- **314:** Prüfdaten für den Bericht wie Enricos echter Bericht anlegen (Plan ohne Stärke, Einzeleinträge mit Stärke im Namen, Zahl ohne Einheit).
