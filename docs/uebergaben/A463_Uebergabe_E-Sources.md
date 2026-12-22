# A463 – Übergabe E-Sources (ES-zen im Pad, Z kleiner, Esc in aufgeklappten Leisten)

Stand: 22.12.2026 · Chat A463 · Nächster Chat: **A464 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A464 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 362–365) und Lastenheft F-283 und F-228 („A463“). **Online-Lauf zum letzten Commit prüfen (3397 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A463 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A464
1. **Rückmeldungen von Enrico zuerst** (Z, „Umschalten“, ES-zen im Pad, Launcher, Training).
2. **A463 online prüfen** (`?test=slot`, vorher frisch laden, Lehre 357), hier mit der echten App im Rahmen:
   - Z › „Schwebendes Fenster“ › „Umschalten“ › „Neues Pad“, vorhandenes Pad, „Platz wählen“ und Slot: ES-zen steht nur noch am neuen Ort, Fokus auf dem Reiter. Zurück über ⋮ › „Als schwebendes Fenster“. Pad schließen und „Rückgängig“.
   - „☰“ an Portal und Pad mit Enter, auch zweimal ohne Pause: Leiste bleibt offen. Esc vom Deckkraft-Regler: nur die Leiste klappt zu, Fokus auf „☰“.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A464, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A463
- **Online-Lauf zu `713408d` (A462):** build „success“ 10:04:17 UTC, deploy „success“ 10:04:36 UTC, **0 Anmerkungen**. 3388 Tests im Container am selben Stand nachgezählt. „2 Aus ES-zen“ und Briefkasten leer.
- **A462 online:** „☰“ mit Enter einmal, doppelt (mit Abstand) und gehalten am Portal wie gewünscht; am Pad einmal und doppelt. Zwei Befunde (unten), beide behoben.
- **A463** in der gebauten Fassung im Container: alt gegen neu bei 1440 und 820 px, Kopfleiste auch bei 390 px; Umschalten in Sources, Notes und Tasks, Fenster mit 320 px Breite, Z und Fenster hell und dunkel. ES-zen war dabei durch eine Testseite ersetzt.
- **Nicht geprüft:** A463 online mit der echten App, Project Desk, Dock, Safari, iPhone, iPad.

## Gebaut in A463
- **ES-zen im Pad** (Enrico 11:17): „⇄ Umschalten“ als Wort im Fensterkopf; Menü „Im Pad“ (neu, mit Lageplan, vorhandenes). Reiter `app:zen` in `Pad.sheets`, wie ein Dokument; Fenster schließt sich beim Umschalten. Aus dem Pad zurück über ⋮. Telefon unverändert.
- **Z in der Kopfleiste** 13 statt 18 px (Enrico 11:14).
- **Esc auf „Deckkraft der Pads“** schloss das ganze Pad; jetzt nur die Leiste (`ESC_FIELD`).
- **Zweites Enter innerhalb von 30 ms** klappte die Leiste zu, Fokus sprang ins Adressfeld; Fokus kommt jetzt im selben Schritt.
- **Dabei gefunden, Dokument-Reiter:** Herausziehen ergab ein leeres Pad, „Rückgängig“ nach „Pad schließen“ holte ein Pad nur mit Dokumenten nicht zurück (`tabAlive`).
- Hilfe (deutsch, englisch), Handbuch, Lastenheft F-228 und F-283, Lehren 362–365, `live_project.py A463 2026-12-22`, Tests `a463.test.ts` (9).

## Prüfliste A463 für Enrico
Z in der Kopfleiste ansehen. Schwebendes Fenster › „Umschalten“ › „Neues Pad“, danach im Pad ⋮ › „Als schwebendes Fenster“. Beim Umschalten lädt ES-zen neu: Gespeichertes und ein angefangenes Training bleiben, ein halb ausgefülltes Eingabefenster nicht. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Ältere offene Fenster:** Ein E-Sources-Fenster mit dem Stand vor A463 kennt den Reiter `app:zen` nicht und lässt ihn beim Laden weg. Nach dem Update alle Fenster einmal neu laden.
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Das Überschrift-Rad im Pad (`Wheel` in `RemindPicker.tsx`) hat keinen Schutz wie Lehre 358; kein Fehler beobachtet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A463, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A462, dazu:
- **Klon im Container** nie `src` nennen (Lehre 365). Playwright mit `locale='de-DE'`, sonst startet E-Sources englisch.
- **Eingebauter Browser:** `keyboard.press` zweimal ohne Pause ergibt 15 bis 44 ms Abstand – damit fällt ein später Fokus auf.
- Im Container ist ES-zen online nicht erreichbar: Adresse abfangen und eine kleine Testseite liefern; mitzählen, wie oft sie lädt.
