# A456 – Übergabe E-Sources (A455 online geprüft, Lageplan und Tooltips)

Stand: 22.12.2026 · Chat A456 · Nächster Chat: **A457 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A457 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 350–351) und Lastenheft F-283, F-210. **Online-Lauf zum letzten Commit prüfen (3352 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A456 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A457
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A456 online prüfen** (`?test=slot`, speichert nichts): Z › „Neuer Slot – Platz wählen …“ mit Tasten öffnen, der Satz unter der Karte ist frei; auf einen gesperrten Knopf „Hier: …“ zeigen, dann mit Umschalt + Pfeil einen passenden Platz wählen, kein alter Hinweis bleibt stehen.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A457, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A456
- **Online-Lauf zu `6b1dc9e` (A455):** build „success“ 06:39:45 UTC, deploy „success“ 06:40:03 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A455 online** im eingebauten Browser, 1440 px, `?test=slot`: neues Portal und neuer Slot heißen „ES-zen“, keine Frage nach der Kategorie, Fokus danach auf dem Z; Launcher mit GitHub und Heise, beide Symbole sichtbar; Live-Projekt „Stand A455“. Die Rückfrage „Trotzdem anlegen“ kam dabei nicht vor.
- **A456** in echtem Chrome mit der gebauten Fassung, 1440 px dunkel: Lageplan mit Tasten und Maus, Tooltip mit geändertem, weggefallenem und gleichem Text. Keine Seitenfehler.
- **Nicht geprüft:** Safari, iPhone, iPad, helle Ansicht des Lageplans, Lageplan für Pads (derselbe Baustein).

## Behoben in A456 (beim Online-Prüfen gefunden)
- **Lageplan** (`SitePlan.tsx`): Die Erklärung lag mit Tasten über dem Satz unter der Karte. Sie hängt jetzt an der Überschrift, für Bildschirmleser zusätzlich in `aria-describedby`.
- **„Der neue Slot würde zu klein“** blieb als Tooltip am Knopf „Hier: …“ stehen, auch wenn der nächste Platz passte. Am Knopf entfernt, der Grund steht schon als Satz da.
- **Tooltips überall** (`Tooltip.tsx`): folgen einem geänderten Text sofort und verschwinden, wenn er wegfällt. Rund zehn weitere Knöpfe sind gleich gebaut.
- Test `workspace/a456.test.ts` (4), Handbuch, Lastenheft F-210 und F-283, Lehren 350–351. Ganzer Lauf 3352 grün, Bau beider Apps sauber.

## Prüfliste A456 für Enrico (wenn er Zeit hat)
1. Z › „Neuer Slot – Platz wählen …“ mit der Tastatur: Der Satz unter der Karte ist zu lesen.

„Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut; ginge nur mit weniger Spalten oder anderem Aufbau, das entscheidet Enrico.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A456, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A455, dazu:
- **Kleiner Testbestand online:** `?test=slot` – vier Slots mit freien Plätzen, speichert nichts (`?test=voll` ist überall belegt, dort geht weder neues Portal noch neuer Slot).
- **Gebaute Fassung im Container:** `web/dist` als Ordner `e-sources` verlinken und mit `python3 -m http.server` ausliefern; `vite preview` liefert die Dateien unter dem falschen Pfad. Playwright mit `locale: 'de-DE'`, sonst ist die Oberfläche englisch.

## Lehren
- **350:** Kein Tooltip an einem Element, das beim Öffnen von selbst den Fokus bekommt.
- **351:** Wer ein Attribut kurz wegnimmt, das React gehört, muss merken, ob React es inzwischen geändert hat.
