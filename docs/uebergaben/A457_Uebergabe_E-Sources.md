# A457 – Übergabe E-Sources (A456 online geprüft, Lageplan am Desk-Rand)

Stand: 22.12.2026 · Chat A457 · Nächster Chat: **A458 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A458 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehre 352) und Lastenheft F-283, F-210. **Online-Lauf zum letzten Commit prüfen (3356 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A457 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A458
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A457 online prüfen** (`?test=slot`, speichert nichts): Z › „Neuer Slot – Platz wählen …“, zweimal Umschalt + Pfeil hoch (Desk-Rand), Leertaste: Die Wahl bleibt „Neue Zeile am Desk-Rand oben“.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A458, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A457
- **Online-Lauf zu `c51fa16` (A456):** build „success“ 07:13:52 UTC, deploy „success“ 07:14:10 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A456 online** im eingebauten Browser, 1440 px, `?test=slot`, dunkel: Satz unter der Karte in jeder Lage frei, kein Tooltip am gesperrten Knopf und keiner nach dem Wechsel; ebenso der Lageplan für schwebende Pads. Keine Seitenfehler.
- **A457** in echtem Chrome mit der gebauten Fassung, 1440 px, **dunkel und hell**: Lageplan für Slots und im Notes & Docs Desk mit Tasten. Keine Seitenfehler. Damit ist die helle Ansicht aus A456 nachgeholt.
- **Nicht geprüft:** Safari, iPhone, iPad.

## Behoben in A457 (beim Online-Prüfen gefunden)
- **Lageplan, Leertaste am Desk-Rand** (`keyPick` in `sitePlan.ts`, `SitePlan.tsx`): führte bei Slots und im Notes & Docs Desk auf „Ganze Fläche – hier nicht möglich“, und der Satz stand zweimal da. Jetzt bleibt die Wahl am Rand; schwebende Pads gehen weiter über den ganzen Desk.
- Test `workspace/a457.test.ts` (4), Handbuch, Lastenheft F-210 und F-283, Lehre 352. Ganzer Lauf 3356 grün, Bau beider Apps sauber.

## Prüfliste A457 für Enrico
Nichts Eigenes zu prüfen. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut; ginge nur mit weniger Spalten oder anderem Aufbau, das entscheidet Enrico.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A457, Gemeinschaftspool, Dashboard nach T1–T9.
- **Lageplan:** Er öffnet immer mit „rechts von …“, auch wenn der Platz dort zu klein ist (vier Slots bei 1440 px); Enter tut dann nichts, bis ein anderer Platz gewählt ist. Ginge mit dem ersten passenden Platz als Start – nur, wenn Enrico es will.

## Werkzeuge
Wie A456, dazu:
- **Helle Ansicht:** im Container mit Playwright `color_scheme='light'` – der Testbestand steht auf „Wie System“. Im eingebauten Browser drehte sich das Rad „Darstellung“ mit Tasten nicht.

## Lehren
- **352:** Tasten in allen Lagen drücken, nicht nur in der, mit der ein Fenster aufgeht.
