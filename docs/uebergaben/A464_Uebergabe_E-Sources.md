# A464 – Übergabe E-Sources (ES-zen umschalten, Entwickler-Modus mit einem Knopf, Untersuchen fremder Seiten entschieden, Streifen im Portfolio-Bild)

Stand: 22.12.2026 · Chat A464 · Nächster Chat: **A465 E-Sources** · ein Commit je Repo nach Enricos „cpo“ (E-Sources und Portfolio)

## Startanweisung für den neuen Chat
> Das ist Chat **A465 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 366–372), Lastenheft F-283 und F-200 („A464“) und Doc „A464 Untersuchen fremder Seiten“ (`docs/Arbeitspakete/A464_Untersuchen_fremder_Seiten.pdf`). **Online-Lauf zum letzten Commit prüfen (3404 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A464 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A465
1. **Rückmeldungen von Enrico zuerst** (Z, Bild im Portfolio, „Umschalten“, Launcher, Training).
2. **A464 online prüfen** (`?test=slot`, vorher frisch laden, Lehre 357), mit der echten App:
   - Umschalten in neuen Tab, vorhandenen Tab, Stack und neuen Slot, auch mit einer leeren Notiz daneben: Fokus auf dem Reiter „ES-zen“. Aus dem Notiz-Pad über ⋮ zurück: Fokus auf dem Griff.
   - „Schwebendes Fenster“ mit zwei schnellen Enter: bleibt offen.
   - So viele Slots anlegen, bis „Trotzdem anlegen“ fragt: „Abbrechen“ lässt das Fenster offen, „Trotzdem“ schließt es.
   - „Neues Pad – Platz wählen“ auf einem halben Slot: ES-zen passt ganz hinein, kein Rollbalken unten.
   - Z in der Kopfleiste: 16 px, kein weißer Punkt.
   - Entwickler-Modus: „</>“ im Portal-Kopf schaltet ein und aus, breit und schmal; „Untersuchen“ ohne Seite nennt den Grund.
3. **Portfolio online ansehen** (`schulzenrico.github.io`, frisch laden): kein heller Streifen im Gesicht, auch am Telefon.
4. **Erweiterung zum Untersuchen bauen** (Abschnitt „Bauplan“ unten; Enrico will sie **vor** den Prüflisten).
5. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A465, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A464
- **Online-Lauf zu `9148d8e` (A463):** build „success“ 10:42:53 UTC, deploy „success“ 10:43:14 UTC, **0 Anmerkungen**. Der Online-Lauf zeigt die Zahl der Tests nicht ohne Anmeldung; am Stand A464 im Container 3404 grün (3397 aus A463 und 7 neue). „2 Aus ES-zen“ und Briefkasten leer.
- **A463 online mit der echten App:** neues Pad, vorhandenes Pad, gewählter Platz, Tab, Stack und neuer Slot; zurück über ⋮; „Pad schließen“ und „Rückgängig“; „☰“ an Portal und Pad mit einem und zwei schnellen Enter; Esc vom Deckkraft-Regler. ES-zen steht jeweils am richtigen Ort. Fünf Befunde dabei (unten), alle behoben.
- **A464** in der gebauten Fassung im Container, alt gegen neu; ES-zen dabei durch eine Testseite ersetzt. Portfolio alt gegen neu bei 1440, 820 und 390 px.
- **Nicht geprüft:** A464 online, Umschalten in Tasks und Project Desk, Safari, iPhone, iPad.

## Gebaut in A464
- **Z in der Kopfleiste** 16 px, Glanzpunkt nur dort entfernt (Enrico 11:52). Glocke, Zahnrad und die übrigen Glasknöpfe haben ihn weiter.
- **Fokus nach dem Umschalten** in Tab, Stack, Slot: auf dem Reiter (vorher in der offenen Notiz oder nirgends). Auch aus der Kopfleiste.
- **Aus dem Notiz-Pad zurück ins Fenster:** Fokus im Fenster statt im Notiztext.
- **Zwei schnelle Enter** auf „Schwebendes Fenster“ oder am eingeklappten Z öffneten und schlossen das Fenster. Fokus jetzt auf dem Griff.
- **„Abbrechen“ bei „Trotzdem anlegen“:** ES-zen war danach nirgends mehr offen. Das Fenster schließt sich erst, wenn der Slot steht.
- **Pad auf halbem Slot** war 252 px breit und schnitt ES-zen rechts ab, jetzt mindestens 334 px (App 320 px).
- Handbuch, Lastenheft F-283, Lehren 366–372, `live_project.py A464 2026-12-22`, Tests `a464.test.ts` (7).
- **Entwickler-Modus** (Enrico 12:02, 12:03): Der Knopf „</>“ im Portal-Kopf bleibt stehen und schaltet auch aus, auch im schmalen Portal sichtbar. „Beenden“ in der Leiste ist weg. Tour, Hilfe und Erklärungen (deutsch, englisch) angepasst.
- **Untersuchen ohne Seite** (Enrico 12:04): Knopf blass, nennt beim Anklicken den Grund; ein offener Slot ohne Seite sagt, was zu tun ist, mit „Adresse eingeben“. Bei fremden Seiten steht der Weg über Rechtsklick › „Untersuchen“ dabei.
- **Adressleiste** (Enrico 12:05): nachgemessen, sie ist in jeder Portalbreite von 240 bis 640 px da (schmal etwa 90 px, wird beim Hineinklicken breit), auch im Entwickler-Modus. Nichts geändert; um 12:06 hatte er eine Seite offen.

## Bauplan: Erweiterung zum Untersuchen (F-200, Doc A464)
Doc: https://claude.ai/artifact/RbnFg9kVBwoehBJgsLzC6d – Antworten: E1 Weg B, E2 io, **E3 nein (also auch ändern)**, E4 io, E5 vor den Prüflisten.
- **Probe in Chromium gelungen** (Testseiten, nicht in Enricos Chrome): Ein Content Script mit `all_frames: true` liest in einem Rahmen mit derselben `sandbox` wie im Portal `outerHTML`, `getComputedStyle` und Maße, per `postMessage` an E-Sources. Die Konsole läuft über ein zweites Skript mit `"world": "MAIN"` und `run_at: document_start` mit, auch bei einer Seite mit eigener CSP. Dateien der Probe: `docs/Arbeitspakete/A464_Probe_Erweiterung/` (nur lokal).
- **Schutz:** nur tätig, wenn der oberste Rahmen E-Sources ist (`location.ancestorOrigins`, letzter Eintrag), `event.source === parent` und die Herkunft stimmt; Antworten nur an diese Herkunft, nie an `*`. Zuhören erst ab geöffnetem Slot, Schluss beim Schließen. Kein Speichern, kein Netz, keine weiteren Rechte. Kein Ausführen von eigenem Code in der Seite.
- **Slot:** `Inspector.tsx` liest heute direkt `contentDocument`. Zuerst eine gemeinsame Schnittstelle (Baum, Stile, Quelltext, Konsole, Element wählen, Rahmen zeigen, ändern) mit zwei Quellen bauen: direkt und über die Erweiterung. Die Ansicht bleibt für beide gleich.
- **Ändern:** Text, Attribute, Stile, Ausblenden; „Rückgängig“, „Alles zurücksetzen“, „Änderungen kopieren“ (CSS). Nur in der Ansicht, Neuladen setzt zurück. Der Satz „Nur lesen“ und die Hilfe müssen dann mit.
- **Ohne Erweiterung:** Anleitung im Slot (Ordner laden unter `chrome://extensions`, Entwicklermodus) und Weg A. Einrichten kann nur Enrico selbst; Schritt für Schritt, immer nur der nächste Schritt.

## Portfolio (Repo `SchulzEnrico.github.io`)
- **Heller Streifen im Gesicht** (Enrico 11:51): weder Schatten noch Spiegelung im Foto. Die Einblendung vom Rand lief gerade bis 45 % und hörte dort auf; an der Kante entsteht der Streifen. Jetzt läuft sie weich bis 78 % aus, ebenso die Einblendung am Tablet und Telefon. Das Foto ist unverändert. `style.css`, `index.html` und `en/index.html` (nur `?v=20261222a`).

## Prüfliste A464 für Enrico
Z in der Kopfleiste ansehen. Startbild im Portfolio ansehen, am Mac und am iPhone. Schwebendes Fenster › „Umschalten“ in einen Slot. Entwickler-Modus mit „</>“ ein- und ausschalten. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Ältere offene Fenster:** Ein E-Sources-Fenster mit dem Stand vor A463 kennt den Reiter `app:zen` nicht und lässt ihn beim Laden weg. Nach dem Update alle Fenster einmal neu laden.
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Das Überschrift-Rad im Pad (`Wheel` in `RemindPicker.tsx`) hat keinen Schutz wie Lehre 358; kein Fehler beobachtet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A464, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A463, dazu:
- **Eingebauter Browser:** `browser_repl`; Fokus, Lage und Fensterzahl nach jedem Schritt in einer Funktion ausgeben. Nach dem Prüfen `setViewportSize(null)`.
- **Rückfrage „Trotzdem anlegen“** kommt bei 1440 × 1000 erst nach mehreren neuen Slots; im Lageplan jedes Mal ein anderes Ziel wählen.
- **Dateien zurück auf den Mac:** im Container-Klon arbeiten und die geänderten Dateien mit `device_commit_files` zurückschreiben, vorher `git status` am Mac leer.
