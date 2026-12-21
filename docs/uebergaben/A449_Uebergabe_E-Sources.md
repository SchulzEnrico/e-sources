# A449 – Übergabe E-Sources (Training übersichtlich, Räder gesperrt, Trainingsuhr, Plan drucken, Umbenennen)

Stand: 21.12.2026, 19:20 Uhr · Chat A449 · Nächster Chat: **A450 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A450 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 335–337) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3301 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188): **Stehen in `.github/workflows/pages.yml` schon die Bausteine v5 (siehe „Offen“), muss die Warnung zu Node 20 weg sein.** `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; rund 4 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A449 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A450
1. **Rückmeldungen von Enrico zuerst**, vor allem zum Training: Kästen, orange Namen, gesperrte Räder, Trainingsuhr, Druck.
2. **GitHub-Bausteine:** nachsehen, ob Enrico sie angehoben hat (`grep uses: .github/workflows/pages.yml`). Bei rotem Lauf danach zurück auf `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3`, `deploy-pages@v4`.
3. **A449 online prüfen** (Prüfprofil „Prüfung A450“): Training starten, über ein Rad wischen, Fenster schließen und über die Uhr zurück; PDF für Woche und Jahr; Kachel umbenennen und mitnehmen; Medikamenten-Kacheln hell und dunkel. Nach dem Löschen den Speicher ansehen.
4. Danach aus „Offen“. Am Ende: Übergabe A450, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A449
- **Online-Lauf zu `d9a2974` (A448):** build „success“ 17:17:30 UTC, deploy „success“ 17:17:48 UTC, alle Schritte einzeln grün. Zwei Anmerkungen, beide Node 20. „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A448 online** (Prüfprofil „Prüfung A449“, 390 px, dunkel, gelöscht): „Dehnen“ mit 4 Trainings und „Atemübung“ mit einem, beide Sätze richtig. Danach nur der leere Stand im Speicher.
- **Konsole:** Im eingebauten Browser meldet ES-zen „An unknown error occurred when fetching the script“ für `sw.js`. Die Datei lädt mit Status 200, und im Testbrowser richtet sie sich ein (15 Dateien, ohne Netz startet ES-zen). Liegt also am eingebauten Browser, kein Fehler von ES-zen. In Enricos Chrome nicht nachgesehen.
- **Neue Fassung im Testbrowser** (390 px hell und dunkel, 320 px, 1200 px): echte Wischgesten und Mausrad über gesperrten Rädern verstellen nichts und rollen die Liste; Antippen entsperrt genau ein Rad, nach 5 s wieder gesperrt; Pfeiltasten gehen. Uhr in Training, Hilfe und auf der Seite; anhalten, weiterlaufen lassen, nach „Fertig“ weg. PDF für alle fünf Zeiträume mit 150 Trainings erstellt, Woche, Monat und Jahr angesehen. Umbenennen bei Kachel, Produkt, Gericht, Gewohnheit und Medikament samt Rückgängig.
- **Nicht geprüft:** echtes iPhone (Wischen über die Räder, Uhr bei offener Tastatur, „Drucken“ im Teilen-Menü), Mittel aus dem Plan nur in der Rechnung.

## Gebaut in A449
- **Training (Enrico 18:46):** jede Übung im eingesenkten Kasten, Name 22 px in Orange (`--train`, unabhängig von der Akzentfarbe). Nach „Wert speichern“ steht der Name der nächsten Übung oben. Räder mit `guard` gesperrt. Trainingsuhr mit den Klapptafeln aus E-Sources (`Flap.tsx` herausgelöst, `DeskClock.tsx` nutzt sie weiter).
- **Drucken (Enrico 18:47):** Knopf „Drucken“ je Plan, Fenster „Plan drucken“, `planPdf.ts`, `planPrint.ts`. Kurve je Übung orange, auch im Überblick.
- **Umbenennen:** `model/rename.ts`, `ui/Renamed.tsx`, eingebaut in Kachel, Produkt, Gericht, Gewohnheit, „Etwas genommen“ und „Deine Kacheln“.
- **Behoben:** Vorgegebene Gewohnheits-Kachel ließ sich im selben Fenster nur einmal ändern und trug danach den alten Namen ein.
- **Medikamenten-Kacheln:** nur Streifen links, auch „Oft genutzt“; keine rote Fläche mehr.
- **Wort „Suchtest“** ersetzt (App, Hilfe, Handbuch).
- Tests `a449.test.ts` (14), angepasst a400, a410, a413, a436. Ganzer Lauf 3301 grün, Typprüfung und Probebau beider Apps sauber.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A449 für Enrico (wenn er Zeit hat)
1. Training starten und durch die Liste wischen, auch über die Räder: Es darf sich nichts verstellen.
2. Rad antippen (oranger Rahmen), drehen, „Wert speichern“.
3. Training schließen, woanders etwas eintragen: Die Uhr bleibt zu sehen, „Zum Training“ führt zurück.
4. „Drucken“ für Woche und Monat am iPhone und am Mac.
5. Eine Kachel umbenennen, „Ja, mit umbenennen“, dann „Rückgängig“.

## Offen
- **GitHub-Bausteine auf v5 (Enrico hat am 21.12. ja gesagt):** `.github/workflows/pages.yml` ist für Claudes Werkzeuge gesperrt („protected file“), auch nicht über die Shell ändern. Enrico bekommt dafür einen Befehl fürs Terminal: `checkout@v5`, `setup-node@v5`, `upload-pages-artifact@v5`, `deploy-pages@v5`. In A449 nachgesehen: Es gibt alle vier, sie laufen mit Node 24; ausprobiert ist das noch nicht.
- **Räder unter „Plan ändern“** und in anderen langen Fenstern sind noch nicht gesperrt (`guard` genügt). Enrico hat nur das Training genannt.
- **Angefangenes Training** liegt nur im Arbeitsspeicher: Beendet das iPhone die App oder lädt sie neu, sind Uhr und noch nicht mit „Fertig“ gespeicherte Werte weg. Das war schon vorher so. Vorschlag: auf dem Gerät zwischenspeichern (Frage an Enrico).
- „So oft genommen“: rechts „1 von 4 Tagen“, darunter „An 1 von 30 Tagen eingetragen“. Der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Im Austausch-Ordner unter „Nach dem Update laden“ liegt eine Nachtrag-Datei vom 21.12., 09:44 Uhr. Ob Enrico sie schon geladen hat, ist von hier nicht zu sehen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Frage an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A449, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A448, dazu:
- **Wischen prüfen:** Playwright mit `has_touch`, Gesten über CDP `Input.dispatchTouchEvent`; Werte der Räder vorher und nachher über `aria-valuetext` vergleichen.
- **Uhr prüfen:** `page.clock.install()` und `fast_forward`, damit eine Stunde nicht eine Stunde dauert.
- **PDF ansehen:** Download abfangen, `pdftoppm -r 75`, Seiten nebeneinander legen.

## Lehren
- **335:** Bekommt eine Kachel beim Ändern eine neue Kennung, arbeitet das offene Fenster mit der neuen weiter.
- **336:** „Alt gegen neu“ nur aus einem Stand, der wirklich gebaut hat.
- **337:** Schutz gegen Verstellen mit echten Wischgesten prüfen.
