# A396 – Übergabe E-Sources (ES-zen: Selbstprüfung bestanden, Online-Lauf repariert, Stufe 4 gebaut)

Stand: 19.12.2026, abends · Chat A396 · Nächster Chat: **A397 E-Sources** · ein Commit (A396, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A397 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeile `move.ts` A396, Regeln am Ende) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2792 Tests) – auch, ob er grün ist und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen des Schritts „ES-zen (eigene App)“ (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten nachsehen – Meldungen zuerst. Prüflisten A379–A396 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395).

## Auftrag A397 (in dieser Reihenfolge, ohne Enrico machbar)
1. **Stufe 4 selbst im eingebauten Browser prüfen** (online, Prüfprofil „Prüfung Claude“ anlegen und danach löschen), auch in 390 px: Überblick › „Tagesziele wählen“ › Bewegung mit Rad „Je Tag · Je Woche“, Abschnitt „Bewegung und Balance“ (Kräftigen, Strecke, Schlaf, Serien, Pause). Einträge: Laufen 30 Min. (kräftig) → Ring Bewegung „davon 30 Min. kräftig, zählen doppelt“; Training mit Dauer → zählt; Training ohne Dauer → „zählt nicht mit“; Ring „Kräftigen“ nach einem Training; Strecke mit km-Eintrag; Serie einschalten (mit gestrigen Einträgen ab 2); Pause ab heute und „Weiter“. Seite „Eintragen“ › Bewegung: Ringe Bewegung, Kräftigen, Strecke, Ruhe nebeneinander – passt das in 390 px? Hilfe „Erklären durch Antippen“ auf den neuen Abschnitten. Fehler gleich beheben.
2. Danach kleine Punkte aus F-282 (z. B. Wochenstreifen „Kräftigen“ im Überblick, wenn sinnvoll – vorher prüfen, ob die Karte schon reicht).
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, braucht Enrico am iPhone).
4. Am Ende: Übergabe A397, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Gebaut in A396
- **Selbstprüfung A395 im eingebauten Browser bestanden** (online, Prüfprofil angelegt und gelöscht, auch 390 px): Kopf mit Zeitraum-Rad links und Seiten-Rad rechts, „Training“ öffnet die Pläne und das Rad springt zurück, Menü oben mit Synchronisieren/Werte aus Health, Kachel „Strichcode“, Plan per Text übernehmen (Vorschau deckend), Tabelle mit stehenden Tagen und Kurve unter der Übung, „Training heute“ blass auf dem letzten Wert, Energieziel › Abnehmen sanft −250 (Mifflin 1.800 kcal geprüft), Zielgewicht mit gestrichelter Linie, Karte „Training“ ohne Training im Zeitraum („Zuletzt am 19.12.“). Kein Überstand in 390 px.
- **Behoben aus der Selbstprüfung:** blasses Rad unter „Training heute“ – Gruppe mit `aria-describedby` auf den Hinweis „… ist noch nicht gezählt“ (`Train.tsx`); „Profil löschen“ fragte „mit 0 Einträgen“ trotz Gewicht und Training → `D.dropText`/`dropDays` zählen Tage mit allen Einträgen.
- **Behoben: Online-Lauf zum Übergabe-Commit A395 (53af072) war rot, „deploy“ übersprungen** – online lief weiter b27c72a. Ursache: `live_project.py` schrieb beim Übergabe-Commit zum ersten Mal F-282 und die Fassung „A395“ ins Live-Projekt; drei E-Sources-Tests kannten nur 245 F-Punkte und Fassungen „V…“. Jetzt: `noteObjects.ts` nimmt `[VA]\d+`, `gpm.test.ts` 246, `v343.test.ts` prüft „A395“; `tools/live_project.py` überspringt weitere Vermerke vor dem Titel (F-282 heißt wieder „ES-zen – eigene App …“) und zählt Chats `V…` und `A3xx/A4xx`.
- **Stufe 4 – Ziele für Bewegung und Balance** (Doc A396 https://claude.ai/artifact/KfaASn3dGPjb6synjGvt4n, PDF `docs/Arbeitspakete/A396_ES-zen_Stufe4_Bewegung_Balance.pdf`, B1–B12 „wie vorgeschlagen (19.12. 16:58)“): `model/move.ts` (Profilfeld `move`), in `soll.ts` Ringe `kraft` (WHO 2 Tage in 7) und `strecke`, eigene Wochenziele und Schlafziel in `sollOf`, `amount(…, who)` mit kräftigen Minuten doppelt nur beim WHO-Standard, `moveNote`, `seriesOf`; Training mit Dauer zählt in `have('bewegung')`; UI `ui/Move.tsx` im Fenster „Tagesziele“ (`PerDial`, `MoveAims`, `PausePart`), Ringe auf Karte „Aktivitäten“ und unter „Bewegung“; Hilfe 7 Themen (`zi-per`, `zi-kraft`, `zi-km`, `zi-sleep`, `zi-series`, `zi-pause`, `ov-vig`), Handbuch Kap. 15, Datenschutz, LIESMICH, Lastenheft F-282. Quellen am 19.12. geprüft: WHO Fact sheet, WHO-2020-Glossar (kräftig ab 6 MET).

## Geprüft
- `a396.test.ts` (17). **Ganzer Lauf: 2792 grün** (1328 + 794 + 670), `tsc -p es-zen` sauber, Probebau gelungen.
- **Nicht am Bildschirm geprüft:** alles aus Stufe 4 (erst nach dem Hochladen online) → Auftrag 1.

## Prüfliste A396 für Enrico (wenn er Zeit hat)
1. Überblick › „Ziele ändern“ bzw. „Tagesziele wählen“: Bewegung mit „Je Woche“ (z. B. 150 Min.), Kräftigen (2 Tage), Strecke, Schlaf.
2. Lauf oder Radfahren eintragen: Ring Bewegung sagt „davon … Min. kräftig, zählen doppelt“ (nur ohne eigenes Ziel).
3. „Training heute“ mit „Training starten“ bis „Fertig“: Minuten zählen bei Bewegung, Ring „Kräftigen“ füllt sich.
4. Serien: unter „Serien“ z. B. Bewegung einschalten – ab 2 Tagen/Wochen steht „… in Folge“ unter dem Ring, sonst nichts.
5. Pause: „Pause ab heute“ (krank) und „Weiter“.

## Offen
- Stufe 4 am Bildschirm (A397), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A396, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **194:** Den Online-Lauf **nach dem Übergabe-Commit** prüfen, nicht nur zum letzten Bau-Commit: `live_project.py` ändert dort E-Sources-Daten, und ein roter Lauf lässt „deploy“ aus – online bleibt der alte Stand, ohne dass es auffällt.
- **195:** Hilfetexte in `guide.ts` dürfen keinen Gedankenstrich enthalten (`guide.test.ts`) – Kommentare schon.
- **196:** Die Seite selbst lässt sich im eingebauten Browser nur online prüfen; neue Teile also immer erst im Chat nach dem Hochladen.
