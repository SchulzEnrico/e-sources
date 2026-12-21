# A441 – Übergabe E-Sources (ES-zen: Einträge glattziehen)

Stand: 21.12.2026, Mittag · Chat A441 · Nächster Chat: **A442 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A442 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A441: Einträge glattziehen, Lehren 315–316) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3221 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, die Antwort hinkt bis zu einer Minute nach; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A441 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A442
1. **Zuerst: Hat das Glattziehen bei Enrico geklappt?** Reihenfolge für ihn: neue Fassung laden, Nachtrags-Datei `2026-12-21_Nachtrag_Zopiclon.json` übernehmen (falls noch nicht), dann Menü › „Einträge glattziehen“. Danach muss im Bericht „Zopiclon … Genommen an 5 von 30 Tagen“ mit einer Stärke stehen (15., 16., 18., 19., 20.12.), Zinkorot und Lasea je einmal, Turmbräu und Kaffee mit Oatly nur unter dem heutigen Namen.
   - Fehlt ein früherer Name oder schlägt ES-zen die falsche Kachel vor: `likeness` und `BRAND` in `model/tidy.ts`.
   - Steht Turmbräu bei ihm teils unter „Trinken“ und teils unter „Gewohnheiten“, passt ES-zen nur innerhalb eines Bereichs an – dann mit ihm klären.
2. **A441 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A442“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur): Glattziehen mit Medikamenten, Getränk, „Dazu“, Gewohnheit; frühere Namen nicht mehr in „Aus der Liste wählen“ und „Dazu“; „Stand davor zurückholen“ nach dem Neuladen; „Wieder zeigen“.
3. Rückmeldungen von Enrico – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
4. Danach aus „Offen“.
5. Am Ende: Übergabe A442, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A441
- **Online-Lauf zu `eb767fb` (A440):** build „success“ 10:27:41 UTC, deploy „success“ 10:28:05 UTC, Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A440 online** (Prüfprofil „Prüfung A441“, gelöscht): Nachtrags-Datei dreimal (3 nachgetragen, 2 standen schon da; „0 Einnahmen“ mit Hinweis; Stärke und Menge bei 3 ergänzt), Fragen bei fast gleichen Namen mit Ja und Nein per Tastatur und nach dem Neuladen, Arztansicht mit Zopiclon an 5 Tagen und einer Zeile je Mittel, dunkel, hell und 390 px.
- **Enricos echter Bericht ist nicht geprüft** – seine Einträge liegen nur auf seinen Geräten.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container mit nachgestellten Daten: dunkel 1160 px, hell 390 px, per Tastatur.

## Gebaut in A441
- **Einträge glattziehen** (Enrico 11:29): Menü › „Einträge glattziehen“ (`ui/Tidy.tsx`, `model/tidy.ts`). „Passt sicher“ vorgewählt, „Ist das dasselbe?“ mit wählbarer Kachel, „Ohne passende Kachel“ eingeklappt. Bereiche: Medikamente (einzeln Eingetragenes, frühere Stärken im Plan), Gewohnheiten, Essen, Trinken, Bewegung, „Dazu“ und Zutaten.
- **Frühere Namen nicht mehr wählbar:** eigene Produkte über `Food.next`, Einträge aus der Liste über `Profile.off`; „Nicht mehr in der Auswahl“ mit „Wieder zeigen“.
- **„Stand davor zurückholen“** (nur an diesem Gerät, später Geändertes bleibt).
- Test `a441.test.ts` (13). **Ganzer Lauf 3221 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe (`mn-tidy`, `gz-…`), LIESMICH (Regeln A441, Lehren 315–316), Lastenheft F-282, `live_project.py A441 2026-12-21`.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A441 für Enrico (wenn er Zeit hat)
1. Sind nach dem Glattziehen alle früheren Namen (Medikamente, Turmbräu, Kaffee mit Hafermilch) weg?
2. Stimmen Überblick und Bericht?

## Offen
- „Nein, nicht dasselbe“ wird beim Glattziehen nicht gemerkt: Der Vorschlag steht beim nächsten Öffnen wieder da (nur im Fenster, es fragt nie von selbst).
- Ob ES-zen beim Umbenennen oder Austauschen einer Kachel gleich anbieten soll, die früheren Einträge mitzunehmen (Frage an Enrico).
- Der Bericht zählt Tage, nicht Einnahmen: Viermal am selben Tag steht als ein Tag da. Ob „an … Tagen mehrmals“ dazu soll (Frage an Enrico).
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit).
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A441, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, `npx vitest run` (rund 165 s). Geänderte Dateien danach über `device_commit_files` zurück.
- **Im Container ansehen:** `npx vite es-zen --port 2912`, Profil über `localStorage` (`esource.zen.v1`) setzen, Playwright aus `/opt/npm-tools/node_modules/` mit `/usr/bin/google-chrome`.

## Lehren
- **315:** Wer alte Einträge anpasst, trennt Angaben zum Ding (Name, Stärke, Nährwerte) von dem, was wirklich geschah (Tag, Uhrzeit, Menge). Nur das Erste darf aus der Kachel kommen.
- **316:** Fokusprüfungen im eingebauten Browser im Hintergrund täuschen: Es fehlen zeitweise Bilder. Erst im Container nachstellen.
