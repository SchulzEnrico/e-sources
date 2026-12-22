# A465 – Übergabe E-Sources (Erweiterung zum Untersuchen fremder Seiten, Ändern in der Ansicht)

Stand: 22.12.2026 · Chat A465 · Nächster Chat: **A466 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A466 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, „Untersuchen (E-Sources, A465)“ und Lehren 373–377) und Lastenheft F-200 („Gebaut A465“). **Online-Lauf zum letzten Commit prüfen (3414 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A465 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A466
1. **Rückmeldungen von Enrico zuerst.**
2. **Erweiterung mit Enrico in seinem Chrome einrichten**, erst wenn A465 online ist. Immer nur den nächsten Schritt nennen und fragen, was er sieht:
   1. In Chrome `chrome://extensions` öffnen.
   2. Oben rechts „Entwicklermodus“ einschalten.
   3. „Entpackte Erweiterung laden“ anklicken, Ordner `Projects/e-sources/erweiterung/untersuchen` wählen. Chrome nennt das Recht, Daten auf allen Websites zu lesen und zu ändern; warum, steht im Handbuch.
   4. E-Sources neu laden, Portal mit svgviewer.dev, „</>“, „Untersuchen“.
3. **Mit echten Seiten prüfen** (bisher nur Testseiten): Baum, „Element wählen“, Stile, Ändern, Quelltext, Konsole; Seite bei offenem Slot neu laden; eine Seite, die sich nicht einbetten lässt (Satz „Diese Seite antwortet nicht“). Der eingebaute Browser kann keine Erweiterungen laden: Was Claude nicht selbst sehen kann, prüft Enrico, oder Claude in Chrome, wenn er es möchte.
4. **A465 online prüfen** (`?test=slot`, frisch laden, Lehre 357): Portal mit `schulzenrico.github.io` untersuchen, auch „Ändern“ (geht ohne Erweiterung); fremde Seite ohne Erweiterung zeigt die Anleitung; „</>“ im schmalen Portal aus: Fokus auf „☰“; „Eigener Tab“ in der schmalen Leiste ganz zu sehen.
5. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A466, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A465
- **Online-Lauf zu `1b4f026` (A464):** build „success“ 11:17:16 UTC, deploy „success“ 11:17:55 UTC, **0 Anmerkungen**. Portfolio `4cde16f`: build und deploy „success“; eine Anmerkung von GitHub selbst (Node.js 20 in `actions/upload-artifact@v4` des eingebauten Pages-Ablaufs), nichts zu tun. „2 Aus ES-zen“ und Briefkasten leer.
- **A464 online mit der echten App:** Umschalten in neuen Tab, vorhandenen Tab, Stack, neuen Slot und mit offener Notiz daneben: Fokus auf dem Reiter. Zwei schnelle Enter: Fenster bleibt offen, Fokus auf dem Griff. Rückfrage nach zehn Slots: „Abbrechen“ lässt es offen, „Trotzdem“ schließt es. Pad auf halbem Slot: App 320 px, kein Rollbalken unten. Aus dem Notiz-Pad zurück: Fokus auf dem Griff. Z 16 px ohne Glanzpunkt. Entwickler-Modus ein und aus, breit und schmal. Ein Befund (Fokus nach dem Ausschalten im Adressfeld), behoben.
- **Portfolio online:** 1440 und 390 px, kein heller Streifen im Gesicht.
- **A465** im Container in Chromium mit geladener Erweiterung und Testseiten: fremde Seite mit eigener CSP, Seite vom selben Ursprung, mit und ohne Erweiterung, breit und schmal. Die Testseite selbst bekam keine der Nachrichten zu sehen.
- **Nicht geprüft:** Erweiterung mit echten Seiten und in Enricos Chrome, E-Sources online mit Erweiterung, englische Oberfläche des Slots, Safari, iPhone, iPad.

## Gebaut in A465
- **Erweiterung „E-Sources Untersuchen“** (F-200, Doc A464 Weg B): `erweiterung/untersuchen/`, Quelle `web/src/erweiterung/`, Bau mit `npm run erweiterung`. Keine weiteren Rechte, kein Hintergrunddienst. Nur tätig direkt in Portalen von E-Sources und bei offenem Slot.
- **Ein Leser für beide Wege:** `inspectAgent.ts` liest und ändert, `inspectLink.ts` verbindet (direkt oder über die Erweiterung) und prüft Antworten, `inspectConsole.ts` schreibt die Konsole mit und hört beim Schließen auf.
- **Ansicht „Ändern“:** Text, Stile, Attribute, Ausblenden, weitere Eigenschaft oder weiteres Attribut, „Rückgängig“, „Alles zurücksetzen“, „Änderungen kopieren“ (CSS). Gegen Regeln der Seite mit `!important` setzt sich eine Probe von selbst durch. Programmcode wird abgelehnt.
- **Baum:** wird von selbst aktuell, die Auswahl bleibt am Element, auch wenn die Seite sich umbaut. Rahmen folgt beim Scrollen und bleibt im Portal.
- **Ohne Erweiterung:** Anleitung im Slot, „Erneut versuchen“, Weg über den Rechtsklick.
- **„</>“ im schmalen Portal:** Fokus nach dem Ausschalten auf „☰“. **„Eigener Tab“** in der schmalen Leiste nicht mehr abgeschnitten.
- Hilfe, Tour (deutsch, englisch), Handbuch, Lastenheft F-200, Lehren 373–377, Live-Projekt Stand A465, Tests `a465.test.ts` (10).

## Prüfliste A465 für Enrico
Portal mit dem Portfolio › „</>“ › „Untersuchen“ › Rad auf „Ändern“: Text und Farbe ausprobieren, zurücksetzen. Die Erweiterung richten wir in A466 zusammen ein. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Untersuchen, Grenzen:** Das Innere von Rahmen in der Seite und von Bauteilen mit Schattenbaum zeigt der Baum nicht. Fehler, die schon beim ersten Laden entstehen, stehen erst nach Neuladen bei offenem Slot in der Konsole.
- Weg C (Erweiterung im Store, mit „An E-Sources senden“, F-198): später, nur auf Enricos Wunsch.
- **Ältere offene Fenster:** Nach dem Update alle E-Sources-Fenster einmal neu laden (Reiter `app:zen`, Ansicht „Ändern“).
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst) – nur, wenn Enrico es meldet.
- Das Überschrift-Rad im Pad (`Wheel` in `RemindPicker.tsx`) hat keinen Schutz wie Lehre 358; kein Fehler beobachtet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A465, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A464, dazu:
- **Erweiterung im Container prüfen:** `chromium.launch_persistent_context(…, channel='chromium', headless=True, args=['--disable-extensions-except=…', '--load-extension=…'])`, E-Sources mit `npx vite --port 2910` (nur diese Adresse und die Online-Adresse lässt die Erweiterung zu), Testseite unter `http://fremd.localhost:8302/`. Weiteres in Lehre 377.
- **Seite vom selben Ursprung:** Datei nach `web/public/_check/` (nicht im Repo).
