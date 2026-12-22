# A454 – Übergabe E-Sources (ES-zen aus der Kopfleiste öffnen, Launcher geordnet, A453 online geprüft)

Stand: 22.12.2026 · Chat A454 · Nächster Chat: **A455 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A455 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 345–347) und Lastenheft F-282, F-283. **Online-Lauf zum letzten Commit prüfen (3340 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A454 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach den Speicher ansehen; Ansicht dunkel.

## Auftrag A455
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A454 online prüfen** in E-Sources: Launcher mit Symbolen und Kategorien; Z › „Schwebendes Fenster“ (ziehen, Größe, einklappen, neu laden), Z › Slot › neuer Tab, vorhandener Tab, neues Portal, neuer Slot. Im eingebauten Browser liegt Enricos Arbeitsfläche aus der Testphase: dort Geöffnetes danach wieder schließen.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A455, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A454
- **Online-Lauf zu `8123dea` (A453):** build „success“ 05:18:18 UTC, deploy „success“ 05:18:35 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A453 online** (Prüfprofil „Prüfung A454“, 390 px dunkel, danach gelöscht): 8 Räder gesperrt (6 Tagesziele, Eigenes Ziel im Energieziel, Skala „Wie laut“), Scrollen mit dem Mausrad verstellt nichts, Antippen öffnet genau eines, der Satz „Räder erst antippen …“ steht in allen drei Fenstern. Nicht geprüft: Rad „Zielgewicht“, Wischen mit dem Finger online (in A453 mit der gebauten Fassung geprüft).
- **A454** in echtem Chrome mit der gebauten Fassung beider Apps unter nachgestellter Adresse: Ablauf aus dem Notes Desk bei 1440 px, schwebendes Fenster auch bei 320, 390 und 768 px, Kopfleiste bei 320, 360, 390, 430, 768, 1024 und 1440 px. Portal und schwebendes Fenster nutzen denselben Speicher. Keine Seitenfehler.
- **Nicht geprüft:** Safari, iPhone, iPad, Kamera (Strichcode) im schwebenden Fenster, Retro-Designs, echte Einträge in beiden Ansichten zugleich.

## Gebaut in A454
- **F-283 – ES-zen aus E-Sources öffnen** (Enrico 22.12. 06:17 und 06:18 „Mit Icon meine ich natürlich das Logo/Favicon“): Z rechts in der Kopfleiste mit Menü. Schwebendes Fenster (`ZenFloat.tsx`), je Slot neuer Tab, vorhandener Tab oder neues Portal, neuer Slot über den Lageplan, außerhalb als Browser-Tab oder Fenster. ⇄ im Kopf des Fensters zeigt dieselbe Auswahl.
- Vorhandener Tab: nur leere Tabs und Webseiten. Tabs mit Notiz, Sheet, Projekt oder Dokument stehen nicht zur Wahl, dort gäbe es kein „Zurück“.
- Der Tab heißt „ES-zen“ statt „schulzenrico.github.io“.
- **Launcher** (Enrico 06:45–06:49, mit Bildern): „+ Source anlegen“ oben in der Akzentfarbe, Zahl am Knopf der Kopfleiste entfernt (steht weiter im Tooltip und in der Ansage), Kategorien auf- und zuklappbar mit „Alle Kategorien zuklappen“ (`closed` in `launcher.ts`), Fenster breiter und höher, Symbole der Webseiten immer an (`SiteIcon … on eager`), ohne Einstellung. Er will danach nicht gefragt werden. Seine Sources stehen alle in „WebDev“ – die Kategorien ändert er selbst mit ✎, seine Daten liegen in seinem Chrome.
- **Symbole:** Für seine sieben Sources im eingebauten Browser geprüft: PHP, GitHub, Docker und CodePen laden direkt, MongoDB über die Hauptdomain. CodeSandbox sperrt sein Symbol für fremde Seiten, Postman hat keins an den üblichen Stellen: beide über `KNOWN_ICONS` in `display.ts`.
- **Behoben, beim Prüfen gefunden:** Lageplan: Fokus lag auf „Zurück“, Enter ging zurück statt den Platz zu übernehmen (auch bei „New“ › Slot und Pad). Telefon: Projekt-Filter lag unter den Knöpfen rechts, zeigt jetzt nur sein Zeichen. „Auf … Slots zurück“ überdeckte die Nachbarn, unter 1700 px jetzt nur das Zeichen.
- Test `workspace/a454.test.ts` (14), Hilfe Deutsch und Englisch, Erklär-Modus, Handbuch, Lastenheft F-283 und F-282, Lehren 345–347. Ganzer Lauf 3340 grün, Typprüfung und Bau beider Apps sauber.

## Prüfliste A454 für Enrico (wenn er Zeit hat)
1. Z › „Schwebendes Fenster“: verschieben, größer ziehen, mit „–“ einklappen, wieder öffnen.
2. Z › ein Slot › „In neuem Tab“.
3. Etwas im schwebenden Fenster eintragen und in der App ES-zen nachsehen.
4. Launcher: Symbole vor allen Sources, eine Kategorie zuklappen.

„Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A454, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A453, dazu:
- **Beide Apps zusammen prüfen:** im Container bauen (`npm run build`, `bash es-zen.sh`), in Playwright mit `/usr/bin/google-chrome` jede Anfrage an `https://schulzenrico.github.io/e-sources/` aus `web/dist` beantworten (`context.route`). So stimmen Adresse und gemeinsamer Speicher.
- **Ziele vorbelegen:** `base` `{birthYear, height, sex, activity, weights}`, `aims` `{trinken, bewegung}`, `move` `{week, kraft, km, schlaf}`, `energy` `{own}` – nur im eigenen Prüfprofil.

## Lehren
- **345:** Menüseite mit eigenem Fokus braucht `data-own-focus`.
- **346:** Neue Knöpfe in der Kopfleiste in sieben Breiten messen, auch mit drei Slots.
- **347:** Playwright unterdrückt `favicon.ico`: Symbole von Webseiten im eingebauten Browser mit `new Image()` prüfen.
