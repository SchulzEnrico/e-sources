# A398 – Übergabe E-Sources (ES-zen: Nachbesserung A397 geprüft, Pause im Zeitraum, „Zuletzt genommen“ und Stärke)

Stand: 19.12.2026, abends · Chat A398 · Nächster Chat: **A399 E-Sources** · ein Commit (A398, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A399 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (letzte Regeln A398, besonders „Wiederkehrendes nie zweimal tippen“) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2809 ES-zen-Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A398 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` musste in A398 neu angelegt werden).

## Auftrag A399 (ohne Enrico machbar)
1. **A398 online selbst prüfen** (eingebauter Browser, Prüfprofil „Prüfung Claude“ anlegen und am Ende löschen, auch 390 px): Woche-Überblick mit Bewegung „Je Woche“, gestern Radfahren 30 Min., Pause „krank“ mit „Bis“ morgen → Karte „Aktivitäten“ zeigt rund „35 von 150 … · 1 Pausentag zählt nicht mit“; Tagesziel Trinken oben am Pausentag „Pause, zählt nicht“. Gewohnheiten (Einwilligung nötig) › Schlaf- und Beruhigungsmittel: Name „Zopiclon“, Stärke „7,5 mg“, eintragen; zweiter Eintrag zeigt „Zuletzt genommen: Zopiclon 7,5 mg“, Antippen füllt alles. „Plan übernehmen“ mit Text „Übung 18.12. / Kniebeuge 10“ → Spalte 18.12.; „Training gestern“ zeigt das übernommene Training. Fehler gleich beheben.
2. **Weitere Stellen mit wiederkehrenden freien Namen** suchen (Regel A398 in LIESMICH) und dort dieselben „Zuletzt“-Knöpfe bauen, falls welche fehlen (geprüft in A398: Essen, Trinken, Bewegung, Befinden laufen über Kacheln und „Menge vom letzten Mal“; Medikamenten-Plan hat Namen und Stärke einmalig je Plan). Kandidaten zum Prüfen: „Eigene Kachel anlegen“ unter Gewohnheiten (Name mit Stärke als Kachel merken?), Rundgang „Gewohnheit eintragen“ um „Zuletzt genommen“ ergänzen.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A399, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A398
- **Lauf 481 (A397, 8230055) grün**, „deploy“ erfolgreich, einzige Anmerkung die bekannte Node-20-Warnung. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **Nachbesserung A397 im eingebauten Browser** (online, Prüfprofil angelegt und gelöscht, auch 390 px ohne Überstand): Bewegung „Je Woche“ → Kasten „Deine Ziele gelten je Woche.“ mit „Ziele ändern“; Pause „krank“ bis 20.12. → Kasten „Pause seit 19.12. bis 20.12. (krank) …“, kleiner Ring oben „30 von 129 Min. in 7 Tagen“, Kräftigen „1 Pausentag zählt nicht mit“; „So oft geschafft“ Trinken „0 von 6 Tagen · 1 Tag Pause“ mit gestricheltem „Pause“; Karte „Aktivitäten“ „Dazu 20 Min. Training, siehe „Training““; „Weiter“ beendet die Pause.
- **Beobachtung:** Beim ersten Durchgang verschwand das Prüfprofil ohne eigenes Zutun – der Speicher sah genau aus wie nach „Endgültig löschen“. Mit Mitschrift aller Speicherzugriffe (zweiter Durchgang, Sichtbarkeitswechsel inklusive) nicht wiederholbar. Wahrscheinlich hat ein anderer Chat im selben eingebauten Browser (gemeinsamer Speicher je Seite) sein eigenes „Prüfung Claude“ gelöscht – im Code gibt es nur diesen einen Weg zu leerer Profilliste. Lehre 199.

## Behoben in A398
- **Pause im Zeitraum** (`model/soll.ts`, `ringOf`): Im Überblick über Woche, Monat … rechneten Wochen- und Tagesziele Pausentage mit („30 von 150 Min. je 7 Tage im Schnitt“ trotz Pause) – jetzt fallen sie aus dem Schnitt (`offDays`/`useDays`), Zeile „1 Pausentag zählt nicht mit“, alles Pause → „Pause, zählt nicht“.
- **Tagesziel am Pausentag** (`model/aims.ts`, `steps`): „Pause, zählt nicht“ (`PAUSE_LEFT`) statt „noch 1.500 ml“.
- **„Training gestern“** (`ui/Train.tsx`): Ein schon vorhandenes Training desselben Plans an dem Tag (z. B. per „Plan übernehmen“) öffnet sich zum Ändern; vorher „Noch nichts eingetragen“, und Speichern legte ein zweites an.
- **„Plan übernehmen“** (`model/planRead.ts`): Kopfzeile mit nur einem Tag („Übung 18.12.“) gilt als Kopf; vorher landeten die Werte auf heute.
- Hinweis Bewegung im Fenster „Tagesziele“: „… und Trainings mit Dauer“ (F-282-Punkt aus A397).

## Gebaut in A398 (Enrico 19.12. 18:09 und 18:10)
- **„Zuletzt genommen“** im Fenster „Gewohnheit eintragen“ bei allen Medikamenten-Gruppen und „Andere Droge“ (`H.recentOf`, neueste zuerst, jedes einmal, Gruppenname allein zählt nicht): Antippen füllt Name, Stärke, Menge, „Ärztlich verordnet“.
- **Stärke** als eigenes Feld (`Habit.str`, bereinigt in `cleanHabits`, höchstens 40 Zeichen); `splitStr` trennt alte Namen wie „Zopiclon 7,5 mg“; `habitTitle` in Liste; Bericht über `fromHabit` (Name mit Stärke), Tabelle „Gewohnheiten“ mit Spalte „Stärke“; Medikamenten-Plan › „Aus ‚Gewohnheiten‘ übernehmen“ setzt Name und Stärke getrennt (`fromHabits` mit Stärke).
- Regel in LIESMICH für alle künftigen freien Namensfelder mit Wiederkehrendem. Hilfe `ge-recent`, `ge-med` erweitert; Handbuch Kap. 15 („Zuletzt genommen und Stärke“, Pause im Zeitraum); Lastenheft F-282.
- `a398.test.ts` (10). **Ganzer Lauf: 2809 grün** (1341 + 792 + 676), `tsc -p es-zen` sauber, Probebau gelungen.

## Prüfliste A398 für Enrico (wenn er Zeit hat)
1. Gewohnheiten › Schlaf- und Beruhigungsmittel: Name und **Stärke** getrennt eintragen; beim nächsten Mal oben **„Zuletzt genommen“** antippen – Name, Stärke und Menge stehen da. Alte Einträge mit Stärke im Namen erscheinen getrennt.
2. Medikamenten-Plan › Neues Medikament › „Aus ‚Gewohnheiten‘ übernehmen“ – Stärke landet im Feld „Stärke“.
3. Pause mit „Bis“ – im Überblick „Woche“ steht unter dem Ring „1 Pausentag zählt nicht mit“; Tagesziel oben „Pause, zählt nicht“.

## Offen
- A398 online prüfen (A399), weitere wiederkehrende Namensfelder (A399), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A398, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **199:** Der eingebaute Browser teilt den Speicher einer Seite mit allen Chats, die ihn gleichzeitig nutzen. Ein Prüfprofil kann von einem anderen Chat gelöscht werden – Prüfprofil eindeutig benennen (z. B. „Prüfung A399“) und bei rätselhaftem Verlust erst eine Speicher-Mitschrift anlegen, bevor man im Code sucht.
- **200:** Pausen und andere Ausnahmen immer für beide Wege prüfen: einen Tag (`one`) und einen Zeitraum – der Überblick „Woche“ nimmt den Zeitraum-Weg.
