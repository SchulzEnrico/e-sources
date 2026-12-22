# A455 – Übergabe E-Sources (A454 online geprüft, Befunde behoben)

Stand: 22.12.2026 · Chat A455 · Nächster Chat: **A456 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A456 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 348–349) und Lastenheft F-283, F-42. **Online-Lauf zum letzten Commit prüfen (3348 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A455 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A456
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A455 online prüfen:** Z › Slot › „Als neues Portal“ heißt „ES-zen“, keine Frage nach der Kategorie; neuer Slot, danach Fokus auf dem Z; Launcher in `?test=voll` (speichert nichts): GitHub-Symbol sichtbar.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A456, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A455
- **Online-Lauf zu `b665262` (A454):** build „success“ 06:08:39 UTC, deploy „success“ 06:08:56 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A454 online** im eingebauten Browser, 1440 px: schwebendes Fenster (öffnen, Pfeiltasten, ziehen, Größe, einklappen, aufklappen, neu laden, X, Fokus zurück aufs Z), neuer Tab, vorhandener Tab samt „Zurück“, neues Portal, neuer Slot über den Lageplan mit Rückfrage. Launcher in `?test=voll` mit drei Sources: Symbole, Kategorien, Zuklappen. Alles Geöffnete ist wieder zu, Desk und Aufteilung wie vorher.
- **A455** in echtem Chrome mit der gebauten Fassung: Name, Fokus nach „Trotzdem anlegen“ und nach Esc, Meldung bei 768, 1024 und 1440 px, Symbol dunkel und hell. Keine Seitenfehler.
- **Nicht geprüft:** Safari, iPhone, iPad, Kamera im schwebenden Fenster, Retro-Designs, Meldung mit mehreren Antworten am Telefon.

## Behoben in A455 (alles beim Online-Prüfen gefunden)
- Neues Portal und neuer Slot mit ES-zen hießen „Portal 6“, jetzt „ES-zen“ (`send.ts`, `zenAt` in `App.tsx`).
- E-Sources schlug für ES-zen die Kategorie „Enrico Schulz“ vor (gleiche Domain wie das Portfolio). Für ES-zen keine Frage mehr (`isZen`).
- Meldungen mit mehreren Antworten ragten über ihren Rahmen, das X lag außerhalb. Text oben, Knöpfe darunter, X in der Ecke (`.toast:has(…)`).
- Nach „Trotzdem anlegen“ lag der Fokus immer auf „New“, nie auf dem Auslöser (Lehre 349).
- Leerer Launcher verwies nach „unten“, der Knopf steht seit A454 oben.
- GitHub-Symbol war schwarz auf schwarz: helle Unterlage für alle Symbole der Webseiten; im Launcher auf Höhe des Textes.
- Live-Projekt sprang von A454 auf A452 zurück, weil im selben Browserprofil noch ein Fenster mit der Fassung A452 offen war (`liveStale`, Lehre 348). Wirkt erst, wenn auch das alte Fenster neu geladen ist.
- Test `workspace/a455.test.ts` (8), Handbuch, Lastenheft F-283 und F-42, Lehren 348–349. Ganzer Lauf 3348 grün, Bau beider Apps sauber.

## Prüfliste A455 für Enrico (wenn er Zeit hat)
1. Z › ein Slot › „Als neues Portal in diesem Slot“: Es heißt „ES-zen“.
2. Launcher: GitHub-Symbol ist zu sehen.

„Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Lageplan mit Tasten:** Die Erklärung (Tooltip) liegt über dem Satz unter der Karte – gesehen, nicht gebaut.
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A455, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A454, dazu:
- **Launcher und Library online prüfen:** `?test=voll` – dort lässt sich anlegen und löschen, ohne dass etwas gespeichert wird.
- **Repo im Container:** `git clone https://github.com/SchulzEnrico/e-sources.git` geht, geänderte Dateien mit `device_stage_files` holen.

## Lehren
- **348:** Fassungen mit „älter als“ vergleichen, nie mit „ungleich“.
- **349:** Fokus merken, bevor der Dialog steht.
