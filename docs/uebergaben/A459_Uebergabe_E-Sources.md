# A459 – Übergabe E-Sources (Lageplan beginnt auf einem möglichen Platz, Stakeholder und Risiken ohne seitliches Rollen)

Stand: 22.12.2026 · Chat A459 · Nächster Chat: **A460 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A460 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 353–354) und Lastenheft F-210, F-232 („Gebaut A459“). **Online-Lauf zum letzten Commit prüfen (3371 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A459 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A460
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A459 online prüfen, Lageplan** (`?test=slot`, 1440 px, mit Tasten): Z › „Neuer Slot – Platz wählen …“ beginnt auf einem möglichen Platz, Enter legt sofort an. Dann, was in A459 nicht geprüft wurde: neues Pad im Source Desk und im Notes & Docs Desk, Pad versetzen.
3. **A459 online prüfen, Tabellen:** Projects › „ColorGentlemen“ › Formulare › 4 Stakeholderanalyse und 5 Chancen und Risiken bei 1440 px (rollt nicht), in eine zweite Angabe einer Zelle tippen, „Felder“ › eine Angabe abwählen und wieder zeigen, „Bericht“ ansehen.
4. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A460, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A459
- **Online-Lauf zu `f91403d` (A458):** build „success“ 07:49:44 UTC, deploy „success“ 07:50:15 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **Gebaute Fassung im Testbrowser** (`?test=slot`, dunkel; 1100, 1440, 1920 px): Z › „Neuer Slot – Platz wählen …“ beginnt mit „Neuer Slot unter Recherche“, Rahmen auf dem Desk, Fokus auf dem Plan, Enter legt den Slot an. Keine Seitenfehler.
- **New › Slot › „Platz wählen …“** bei 1440 px, dunkel und hell: ebenso. Ganzer Lauf am Ende 3371 grün, `tsc` sauber.
- **Tabellen** (Beispielprojekt, 1440 px): Stakeholder 194 → 0 px, Risiken 347 → 0 px, Schrift 9,7 → 10,9 bzw. 11,9 px. Tippen in „Ereignis“ (unter der Ursache) wird gespeichert, Tab geht weiter. „Felder“: 23 Angaben einzeln, „Ereignis“ abgewählt verschwindet aus der Zelle. Frühere Spaltenwahl bleibt. Report 2020 misst wie vorher. Projektbericht erzeugt und die Seiten zu Kapitel 4 und 5 als PDF angesehen. Offene Pflichtfelder bei den Risiken wie vorher 5.
- **Nicht im Browser geprüft:** schwebendes Pad und Notes & Docs Desk beim Lageplan (dasselbe Bauteil), Tabellen hell und auf Englisch, Safari, iPhone, iPad.

## Gebaut in A459
- **Lageplan** (Enrico 08:55 „wir bauen nach deiner Empfehlung“): `firstFree` in `web/src/workspace/sitePlan.ts`, eingesetzt in `components/SitePlan.tsx`. Reihenfolge: Wunschlage, andere Seiten derselben Kachel, nächste Kacheln, Desk-Rand, zuletzt Mitte (stapeln, Reiter, tauschen). Geht nichts, bleibt die Wunschlage mit Grund stehen.
- Hilfe „Lageplan“ deutsch und englisch, Handbuch, Tests `a459.test.ts` (7).

- **Stakeholderanalyse und Chancen und Risiken** (Enrico 09:08 „wir bauen nach deinen Vorschlägen“, Doc https://claude.ai/artifact/R8viZ6wCUhxFHdQkEFm633, K1–K4 beantwortet, PDF nur lokal in `docs/Arbeitspakete/`): zusammengehörige Angaben in einer Zelle, 7 statt 12 und 9 statt 16 Spalten. `fold`, `joinLabel`, `foldCols` in `formKit.ts`; Bericht zieht von selbst mit. Tests `a459fold.test.ts` (8).
- Früher gespeicherte **eigene Vorlagen** haben ihre eigene Spaltenliste und bleiben breit. Neue Kopien übernehmen die Zellen.
- Am iPhone rollen beide Tabellen weiter seitlich, aber nur noch rund halb so weit (556 statt 1112 px, 678 statt 1287 px).

## Prüfliste A459 für Enrico
Lageplan öffnen und nur Enter drücken: Der neue Slot entsteht sofort. In einem Projekt „Stakeholderanalyse“ und „Chancen und Risiken“ öffnen: nichts rollt mehr seitlich, jede Angabe ist da. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A459, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A458, dazu:
- **Formular-Blätter im Container messen:** gebaute Fassung ohne `?test`, mit `?projekt=x&blatt=risks` öffnen, Knopf „Beispiel ‚ColorGentlemen‘“, danach `?projekt=pj-cg&blatt=stakeholders` bzw. `risks`. Andere Spalten probt man über `formTemplates` und `forms.template` in `esource.workspace.v8`. Die Schrift im Container ist breiter als am Mac (194 statt 108 px, 347 statt 257 px).

## Lehren
- **353:** Geht ein Fenster mit einer Vorauswahl auf, muss Enter damit sofort etwas tun.
- **354:** Bei einem Umbau zuerst klären, was eine früher gespeicherte Wahl danach bedeutet.
