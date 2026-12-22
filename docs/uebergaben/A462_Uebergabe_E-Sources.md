# A462 – Übergabe E-Sources (A461 online geprüft, Leisten mit der Tastatur schließen nichts mehr aus Versehen)

Stand: 22.12.2026 · Chat A462 · Nächster Chat: **A463 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A463 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 359–361) und Lastenheft F-228 („A462“). **Online-Lauf zum letzten Commit prüfen (3388 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A462 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A463
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A462 online prüfen** (`?test=slot`, vorher frisch laden, Lehre 357): „☰“ an einem Portal und an einem neuen Pad mit Enter öffnen, auch doppelt und gehalten. Fokus im Portal auf „Zurück“, im Pad auf „Deckkraft der Pads“; nichts schließt sich. Esc bringt den Fokus auf „☰“, Umschalt+Tab führt zu den Knöpfen davor.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A463, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A462
- **Online-Lauf zu `b358a0d` (A461):** build „success“ 09:29:57 UTC, deploy „success“ 09:30:13 UTC, **0 Anmerkungen**. 3383 Tests im Container am selben Stand nachgezählt. „2 Aus ES-zen“ und Briefkasten leer.
- **A461 online** (`?test=slot`, dunkel): bei 600, 900 und 1200 px geladen und auf 1440 px verbreitert, Räder „New“ zeigen „Slot“ und „Note“ mit voller Deckkraft (gebaute Fassung im Container zusätzlich bei 390, 768, 1024, 1300 und 1400 px). Pad über „Platz wählen …“ versetzt: Fokus auf dem Reiter, kein Tooltip. Vollbild an und aus: Fokus bleibt am Pad, kein Tooltip. Keine Seitenfehler.
- **A462** in der gebauten Fassung im Container, alt gegen neu: Enter einmal, doppelt und gehalten auf „☰“ an Portal und Pad (1440 px), Fokus auch in der Kopfleiste (390, 820 px) und im Pad-Kopf (390 px).
- **Nicht geprüft:** Safari, iPhone, iPad; A462 online (erst nach „cpo“).

## Gebaut in A462 (beim Online-Prüfen gefunden)
- **„☰“ mit Enter geöffnet, Fokus auf „schließen“:** Ein zweites oder gehaltenes Enter schloss Pad bzw. Portal. Jetzt geht der Fokus auf das erste vorher verborgene Element (`ovfFirst` in `workspace/escLayer.ts`), Wiederholungen eines gehaltenen Enter werden bis zum Loslassen geschluckt (`holdOff` in `Overflow.tsx`). Reiter-Listen, Maus und Touch wie bisher.
- Handbuch, Lastenheft F-210, F-216, F-228, Lehren 360–361, `live_project.py A462 2026-12-22`, Tests `a462.test.ts` (5). Die Hilfe blieb unverändert.

## Prüfliste A462 für Enrico
Ein Pad mit „☰“ über die Tastatur öffnen (Enter, auch zweimal schnell): Das Pad bleibt offen, der Fokus steht auf dem Deckkraft-Regler. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Das Überschrift-Rad im Pad (`Wheel` in `RemindPicker.tsx`) hat keinen Schutz wie Lehre 358. Es liegt in keiner Überlauf-Leiste, ein Fehler wurde nicht beobachtet und nicht gesucht.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A462, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A461, dazu:
- **Eingebauter Browser:** neues Pad über das linke Rad „New“ (Pfeil runter auf „Pad“), Enter, dann Pfeil runter und Enter („Neues Pad“). Am versetzten Pad gibt es zwei „☰“: `aria-label^="Pad-Kopf"` nehmen, nicht „Sheets des Pads“.
- Die Arbeitsweise bleibt im Tab über das Neuladen erhalten; `sessionStorage.clear()` stellt den Testbestand zurück. Im Container startet er nicht auf „Sources“: Rad „Arbeitsweise“ mit „Ende“ dorthin drehen, sonst sind die Portale verborgen.

## Lehren
- **360:** Klappt etwas per Tastatur auf, steht der Fokus nie auf „schließen“; Enter auch doppelt und gehalten prüfen.
- **361:** Im Hintergrund zeigt der eingebaute Browser Räder im Bild noch blass – messen, bevor es ein Befund wird.
