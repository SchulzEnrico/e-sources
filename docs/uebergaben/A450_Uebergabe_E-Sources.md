# A450 – Übergabe E-Sources (Angefangenes Training bleibt, Räder unter „Plan ändern“ gesperrt)

Stand: 21.12.2026 · Chat A450 · Nächster Chat: **A451 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A451 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 338–339) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3309 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A450 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach den Speicher ansehen und die Ansicht wieder auf dunkel stellen.

## Auftrag A451
1. **Rückmeldungen von Enrico zuerst**, vor allem zum Training.
2. **A450 online prüfen** (Prüfprofil „Prüfung A451“): Training starten, „Wert speichern“, neu laden – Uhr und Werte müssen da sein; Uhr anhalten und neu laden; am Vortag steht das Training auf der Seite „Training“; verwerfen; Räder unter „Plan ändern“. Nach dem Löschen darf `esource.zen.training.v1` nicht mehr da sein.
3. Danach aus „Offen“. Dort wartet fast alles auf Enrico; ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A451, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A450
- **Online-Lauf zu `f60fe18` (A449):** build „success“ 18:32:49 UTC, deploy „success“ 18:33:06 UTC, alle Schritte einzeln grün, mit `checkout@v5`, `setup-node@v5`, `upload-pages-artifact@v5`, `deploy-pages@v5`. **0 Anmerkungen**, der Hinweis zu Node 20 ist weg. „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A449 online** (Prüfprofil „Prüfung A450“, 390 px, gelöscht): Mausrad über einem gesperrten Rad verstellt nichts; „Wert speichern“, Fenster zu, über die Uhr zurück; PDF für Woche und Jahr erstellt (je eine Seite; Inhalt online nicht angesehen, abgefangen statt gesichert); „Brot“ in „Toastbrot“ umbenannt, drei Einträge mit und wieder zurück; Medikamenten-Kacheln dunkel und hell mit Streifen. Danach nur der leere Stand im Speicher.
- **Dabei bestätigt:** Nach dem Neuladen waren Uhr und mit „Wert speichern“ gespeicherte Werte weg.
- **Neue Fassung im Testbrowser** (390 px dunkel, 320 und 1200 px hell): Neuladen, Uhr anhalten und weiter, Vortag, zweites Profil, Uhr nach 13 Stunden, verwerfen mit „Nein“ und „Ja“, „Fertig“, echte Wischgeste (bei 1200 px Mausrad) über den Rädern im Plan.
- **Nicht geprüft:** echtes iPhone, wenn es die App selbst beendet; Gast-Modus mit angefangenem Training nur über `keep` in den Tests.

## Gebaut in A450
- **Angefangenes Training bleibt auf dem Gerät** (`model/trainRun.ts`, Schlüssel `esource.zen.training.v1`): Uhr, angehaltene Uhr, eingestellte und gespeicherte Werte, Dauer, Reihenfolge, „Nicht gemacht“. Je Person, Plan und Tag eines. War als Frage an Enrico notiert; gebaut, weil gespeicherte Werte verloren gingen, und es bleibt wie alles andere auf dem Gerät.
- Seite „Training“: angefangene Trainings anderer Tage oder Pläne unter „Training heute“. „Angefangenes Training verwerfen“ mit Rückfrage. Vergessene Uhr bleibt nach 12 Stunden stehen, mit Hinweis.
- **Räder unter „Plan ändern“** gesperrt (Satzpause, Sätze, Gewicht).
- **Behoben:** Von Hand gewählte Dauer und angehaltene Uhr waren nach dem Schließen weg; Uhr einer Person lief im Profil der anderen; ein Training an einem anderen Tag überschrieb das angefangene; „Training läuft“ stand schon da, wenn man das Fenster nur geöffnet hatte.
- Hilfe (`td-drop`), Datenschutz, Handbuch, `forget.ts`. Tests `a450.test.ts` (8), angepasst a400, a416. Ganzer Lauf 3309 grün, Typprüfung und Probebau beider Apps sauber.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A450 für Enrico (wenn er Zeit hat)
1. Training starten, eine Übung mit „Wert speichern“ speichern, ES-zen am iPhone ganz schließen und wieder öffnen: Uhr und Wert sind noch da.
2. „Plan ändern“: durch die Liste wischen, auch über „Satzpause“ – nichts verstellt sich.
3. Ein Probetraining über „Angefangenes Training verwerfen“ wieder loswerden.

## Offen
- **Räder in weiteren langen Fenstern** (Ziele, Körperwerte, Energie …) sind nicht gesperrt (`guard` genügt). Bei kurzen Eintragsfenstern wäre es ein Antippen mehr – Frage an Enrico, ob er es dort will.
- „So oft genommen“: rechts „1 von 4 Tagen“, darunter „An 1 von 30 Tagen eingetragen“. Der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Im Austausch-Ordner unter „Nach dem Update laden“ liegt eine Nachtrag-Datei vom 21.12., 09:44 Uhr. Ob Enrico sie schon geladen hat, ist von hier nicht zu sehen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Frage an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A450, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A449, dazu:
- **PDF online prüfen, ohne Dateien zu hinterlassen:** `URL.createObjectURL` und `HTMLAnchorElement.prototype.click` in der Seite abfangen, Größe und Seiten zählen.

## Lehren
- **338:** Bei jedem Fenster, in dem jemand länger etwas eingibt, einmal neu laden. Was „gespeichert“ heißt, muss das überstehen.
- **339:** Was über das Neuladen hinaus bleibt, braucht einen Weg, es loszuwerden, und eine Antwort darauf, was nach einem Tag gilt.
