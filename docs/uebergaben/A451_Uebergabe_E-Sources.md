# A451 – Übergabe E-Sources (Launcher mit allen Angaben, Trainingsuhr behält ihre Zeit)

Stand: 22.12.2026 · Chat A451 · Nächster Chat: **A452 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A452 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 340–341) und Lastenheft F-42 und F-282. **Online-Lauf zum letzten Commit prüfen (3317 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A451 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach den Speicher ansehen und die Ansicht wieder auf dunkel stellen.

## Auftrag A452
1. **Rückmeldungen von Enrico zuerst**, vor allem zu Launcher und Training.
2. **A451 online prüfen.** ES-zen (Prüfprofil „Prüfung A452“): Training starten, mindestens eine Minute laufen lassen, „Uhr anhalten“ – Zeit bleibt stehen; neu laden; „Weiter“; wieder anhalten und „Fertig“ – das Training hat eine Dauer. E-Sources: Launcher öffnen, „+ Source anlegen“ – Kategorie, „＋ Neue Kategorie …“ und Tags sind da; **„Abbrechen“, nichts speichern** (dort liegen Enricos echte Daten).
3. Danach aus „Offen“. Dort wartet fast alles auf Enrico; ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A452, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A451
- **Online-Lauf zu `39daa32` (A450):** build „success“ 19:57:54 UTC, deploy „success“ 19:58:10 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten (`offen`) leer.
- **A450 online** (Prüfprofil „Prüfung A451“, 390 px dunkel, gelöscht): nur geöffnet speichert nichts; Werte, Uhr, „Nicht gemacht“ und ein nur gedrehtes Rad überstehen das Neuladen; angehaltene Uhr bleibt angehalten; Training von gestern steht heute auf der Seite „Training“; verwerfen mit „Nein“ und „Ja“; alle 13 Räder unter „Plan ändern“ gesperrt, Mausrad verstellt nichts, Antippen öffnet genau eines. Danach ist `esource.zen.training.v1` weg und nur der leere Stand im Speicher.
- **Neue Fassung im Testbrowser:** Trainingsuhr 390 px dunkel, 320 und 1200 px hell (20 + 5 Minuten bei 10 Minuten Pause = 25 gespeichert). Launcher 1440 px dunkel und 390 px hell; Weg aus dem Portal nur 1440 px (am Telefon gibt es im Notes-Desk kein Portal).
- **Nicht geprüft:** echtes iPhone, Safari.

## Gebaut in A451
- **Launcher (Enrico 05:11 und 05:13, F-42/F-43):** Das eigene Kurzformular ist weg. `Launcher.tsx` nutzt `BookmarkEditor` (Library-Fenster) für „+ Source anlegen“ und neu für ✎ neben jeder Source: neue Kategorie, Tags, Notiz, „Nie pausieren“, „Öffnen“, Portale, Vorschläge, Löschen. „In den Launcher verschieben“ speichert wie bisher sofort und öffnet das Fenster gleich (`launcherEdit` in `App.tsx`).
- **Geändert:** Eine neue Source aus dem Launcher bekommt „Öffnen: Außerhalb“, statt die ganze Domain für Portale zu sperren. Schon gesperrte Domains bleiben gesperrt.
- Solange das Fenster offen ist, schließt ein Klick daneben den Launcher nicht. Landet die Source nicht im Launcher, steht dort 2 Sekunden ein Hinweis. Ohne Adresse beginnt das Fenster im Feld „Adresse“.
- **Behoben im Fenster „Source speichern“ (auch im Portal):** „Nie pausieren“ stand untereinander, das Symbol der Seite war in die Breite gezogen.
- **Trainingsuhr (beim Online-Prüfen gefunden):** Nach „Uhr anhalten“ zeigte sie 00:00, und „Fertig“ speicherte keine Dauer. Jetzt bleibt die Zeit stehen und zählt; „Weiter“ (vorher „Weiterlaufen lassen“, das die Pause mitzählte), „Uhr neu starten“. Unter einer Minute angehalten: keine Dauer.
- Hilfe (`td-run`), Handbuch, Lastenheft. Tests `es-zen/src/model/a451.test.ts` (6) und `src/workspace/a451.test.ts` (2). Ganzer Lauf 3317 grün, Typprüfung und Probebau beider Apps sauber.

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A451 für Enrico (wenn er Zeit hat)
1. Launcher: bei „github.com“ auf ✎ tippen, neue Kategorie und Tags angeben, speichern.
2. Eine Seite öffnen, die sich nicht anzeigen lässt, „In den Launcher verschieben“: Das Fenster mit allen Angaben geht auf.
3. Training: „Uhr anhalten“, dann „Fertig“ – die Dauer steht am Training.

## Offen
- **Räder in weiteren langen Fenstern** (Ziele, Körperwerte, Energie …) sind nicht gesperrt (`guard` genügt). Bei kurzen Eintragsfenstern wäre es ein Antippen mehr – Frage an Enrico, ob er es dort will.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer); die gemessene Zeit ist nicht mehr da.
- „So oft genommen“: rechts „1 von 4 Tagen“, darunter „An 1 von 30 Tagen eingetragen“. Der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Im Austausch-Ordner unter „Nach dem Update laden“ liegt eine Nachtrag-Datei vom 21.12., 09:44 Uhr. Ob Enrico sie schon geladen hat, ist von hier nicht zu sehen.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich; ein Tabellenkopf ohne Großbuchstaben brächte nur 54 bzw. 27 px – nicht gebaut.
- Frage an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A451, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A450, dazu:
- **Räder im Test:** Umschalt-Räder haben die Rolle `slider`, Werte-Räder `spinbutton`; Pfeil runter zählt hoch. Nie den ganzen `ariaSnapshot` einer Übung ausgeben (Hunderte Zeilen je Rad).
- **E-Sources im Testbrowser auf den Source Desk stellen:** Rad „Arbeitsweise dieses Desks“ mit Pfeil runter, bis `esource.deskMode.v1` „desk“ enthält.

## Lehren
- **340:** Einen Ablauf so zu Ende prüfen, wie ihn jemand wirklich beendet: erst die Uhr anhalten, dann „Fertig“.
- **341:** Gibt es ein Fenster zum Anlegen, bekommt keine zweite Stelle ein eigenes Kurzformular – neue Angaben fehlen dort sonst für immer.
