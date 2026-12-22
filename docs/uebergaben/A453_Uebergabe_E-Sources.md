# A453 – Übergabe E-Sources (A452 online geprüft, Räder in langen Fenstern gesperrt)

Stand: 22.12.2026 · Chat A453 · Nächster Chat: **A454 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A454 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 343–344) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3326 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A453 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach den Speicher ansehen; Ansicht dunkel.

## Auftrag A454
1. **Rückmeldungen von Enrico zuerst** (Launcher, Training). E-Sources und ES-zen sind beide als App am Mac da.
2. **A453 online prüfen** (Prüfprofil „Prüfung A454“, 390 px): „Tagesziele“, „Energieziel“, Skala im Workbook „Moment betrachten“ – Scrollen über die Räder verstellt nichts, Antippen öffnet genau eines, der Satz „Räder erst antippen …“ steht da.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A454, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A453
- **Online-Lauf zu `9c52c98` (A452):** build „success“ 04:54:22 UTC, deploy „success“ 04:54:41 UTC, **0 Anmerkungen**. Die Zahl der Tests steht nicht in dieser Abfrage. „2 Aus ES-zen“ und Briefkasten leer.
- **A452 online:** Manifest mit `scope` und `start_url` `./index.html`, `id` `/e-sources/`. E-Sources unter `/e-sources/index.html` ohne Seitenfehler. `ES-zen.app` liegt neben den anderen Chrome-Apps, Enrico 05:58: „Zen ist installiert und zeigt jetzt auch das Z in der Leiste an.“
- **Ohne Internet:** Im eingebauten Browser scheitert die Anmeldung von `sw.js`. Nachgebaute Fassung (gleicher Dateiname `index-C-Pk5LHq.js` wie online) in echtem Chrome 159: angemeldet, öffnet auch bei abgeschaltetem Server. Lehre 344.
- **Neue Fassung in echtem Chrome, 390 px dunkel, echte Wischgesten:** 9 Räder (6 Tagesziele, 2 Energieziel, 1 Skala): gesperrt bleibt der Wert, das Fenster rollt; angetippt dreht es.
- **Nicht geprüft:** iPhone, Safari, helle Ansicht der neuen Sätze.

## E-Sources am Mac (22.12., 06:02–06:09)
Enrico hatte `E-Sources.app` am Mac versehentlich gelöscht, „weil da noch eine alte Version drin war, die den selben Namen hatte“. Seine Daten sind da (06:05 „meine Anwendung wie gewohnt“). In `chrome://apps` steht E-Sources noch als installiert (ein Eintrag), deshalb fehlte „Seite als App installieren …“. Gelöst mit Rechtsklick › „Verknüpfung erstellen“: `E-Sources.app` liegt wieder neben `ES-zen.app` (Enrico 06:11 „Scheint zu funktionieren“).

## Gebaut in A453
- **Räder gesperrt, bis man sie antippt**, auch in „Tagesziele“ (mit Bewegung und Balance), „Energieziel“ und bei den Skalen der Workbooks. Vorschlag aus A451, gebaut nach Enricos Regel vom 21.12. 18:46 („Das darf nicht passieren“), ohne eigene Antwort von ihm auf die Frage. Zurücknehmen: `guard` an diesen Rädern entfernen. Kurze Eintragsfenster unverändert.
- Satz `GUARD_HINT` in den drei Fenstern, Hilfe zu „Tagesziele“ und „Energieziel“.
- Test `es-zen/src/model/a453.test.ts` (6), Handbuch, Lastenheft F-282, Lehren 343–344. Ganzer Lauf 3326 grün, Typprüfung ES-zen und Bau beider Apps sauber.

## Prüfliste A453 für Enrico (wenn er Zeit hat)
1. Überblick › „Ziele ändern“: durchwischen, auch über die Räder – nichts verstellt sich.
2. Workbook „Moment betrachten“ › „Neuer Eintrag“: Rad „Wie laut“ antippen, dann drehen.

„Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A453, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A452, dazu:
- **Der Container erreicht `schulzenrico.github.io` nicht**, GitHub schon: Repo klonen, bauen, Dateinamen mit online vergleichen, dann in echtem Chrome prüfen.
- **Ziele im Test vorbelegen:** `esource.zen.v1` ändern (`aims`, `move`, `energy`, `base`) und neu laden; Fenster über „Ziele ändern“ bzw. „Energieziel öffnen“.

## Lehren
- **343:** Fehlt „Seite als App installieren …“, zuerst `chrome://apps` ansehen.
- **344:** Der Service Worker lässt sich im eingebauten Browser nicht anmelden – ohne Internet immer in echtem Chrome prüfen.
