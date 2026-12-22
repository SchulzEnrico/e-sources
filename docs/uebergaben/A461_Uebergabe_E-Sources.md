# A461 – Übergabe E-Sources (A460 online geprüft, Rad „New“ und Tooltips behoben)

Stand: 22.12.2026 · Chat A461 · Nächster Chat: **A462 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A462 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 357–359) und Lastenheft F-210, F-216 und F-228 („A461“). **Online-Lauf zum letzten Commit prüfen (3383 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A461 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A462
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A461 online prüfen** (`?test=slot`, vorher frisch laden, Lehre 357): bei 600, 900 und 1200 px laden, dann auf 1440 px verbreitern: Rad „New“ zeigt „Slot“ kräftig, nicht blass und nicht „Desk“. Neues Pad › „☰ 4“ › ⋮ › „Platz wählen …“ › Enter: kein Tooltip über dem Pad. „Vollbild“ und zurück ebenso.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A462, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A461
- **Online-Lauf zu `9077831` (A460):** build „success“ 09:07:21 UTC, deploy „success“ 09:07:38 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A460 online** (`?test=slot`, 1440 px, dunkel, Tasten): alle vier Portal-Leisten deckend, kein Knopf außerhalb, Esc bringt den Fokus auf „☰ 9“. Neues Pad mit Enter: Fokus auf „Neue Notiz“, kein Tooltip. „Platz wählen …“: Leiste zu, Fokus auf dem Reiter. Vollbild und zurück: Fokus bleibt am Pad.
- **A461** in der gebauten Fassung im Container (alt gegen neu): Räder nach dem Laden bei 390, 600, 900, 1024, 1200 und 1440 px und Verbreitern, dazu die aufgeklappte Kopfleiste bei 390, 820 und 1024 px; Rad drehen; Pad versetzen und Vollbild. Keine Seitenfehler.
- **Nicht geprüft:** Safari, iPhone, iPad; A461 online (erst nach „cpo“).

## Gebaut in A461 (alles beim Online-Prüfen gefunden)
- **Rad „New“ blass oder mit falschem Namen**, wenn das Fenster beim Laden schmaler als 1440 px war: `ModeWheel` stellt sich beim Erscheinen neu (`cameToView` in `workspace/modeWheel.ts`).
- **Tooltip über dem versetzten Pad:** `focusPadHead` (`App.tsx`) und die Fokus-Weitergabe in `Overflow.tsx` nutzen `focusQuiet` (nimmt jetzt `FocusOptions`).
- Handbuch, Lastenheft F-210, F-216, F-228, Lehren 358–359, `live_project.py A461 2026-12-22`, Tests `a461.test.ts` (4). Die Hilfe blieb unverändert.

## Prüfliste A461 für Enrico
E-Sources in einem schmalen Fenster laden und breiter ziehen: Das erste Rad hinter „New“ zeigt den Namen kräftig. Ein Pad über ⋮ › „Platz wählen …“ mit Enter versetzen: Nichts verdeckt den Anfang des Pads. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Das Überschrift-Rad im Pad (`Wheel` in `RemindPicker.tsx`) hat keinen Schutz wie Lehre 358. Es liegt in keiner Überlauf-Leiste, ein Fehler wurde nicht beobachtet und nicht gesucht.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A461, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A460, dazu:
- **Container:** Quellstand mit `git clone --depth 1` holen, `npm ci`, alte und neue Fassung mit `vite build --outDir` nebeneinander bauen und mit Playwright vergleichen. Fremde Adressen abfangen (`route` › `abort`).
- **Tour „Projekte“** startet im frischen Profil von selbst, wenn das Rad „Arbeitsweise“ 0,7 s auf „Projects“ steht. Im Skript schnell weiterdrehen oder „Tour beenden“ drücken; kein Fehler.
- **Eingebauter Browser:** Die Räder brauchen nach einer Pfeiltaste bis zu 1 s, bis der neue Wert steht. Auf `aria-valuetext` warten statt auf Zeit.

## Lehren
- **358:** Was verborgen entsteht, lässt sich nicht scrollen; beim Erscheinen neu stellen. Beim Prüfen auch schmal laden und breit ziehen.
- **359:** Setzt das Programm den Fokus selbst, dann ohne Tooltip (`focusQuiet`).
