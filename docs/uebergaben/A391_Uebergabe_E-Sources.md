# A391 – Übergabe E-Sources (ES-zen: Stufe 1 Trainingspläne gebaut)

Stand: 19.12.2026 · Chat A391 · Nächster Chat: **A392 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A392 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeile „Trainingspläne“ in Tabelle und Regeln), Lastenheft F-282 und das Doc A390 (https://claude.ai/artifact/4tNqgaNye8xsbtKLWgXTTA, PDF `docs/Arbeitspakete/A390_ES-zen_Energieziel.pdf`). Den Lauf zum A391-Commit prüfen (**2692 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Dann **Stufe 1 abschließen** (Rest unten), danach **Stufe 2: Energieziel (E1–E12)**. Ergebnisse von Enricos Prüflisten (A379–A391) kommen noch, wenn er geprüft hat – nicht danach fragen. P9 (76/75 = Gewicht?) beantwortet Enrico noch. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer. A390-Lauf in der VM: a390 grün. Enricos Foto `1 Für ES-zen/2026-12-05_Trainingsplan_Foto.jpg` stimmt mit den Werten im Doc überein (14 Übungen + 3 Dehnungen, 5./6.12., darunter handschriftlich 76 / 75).

## Gebaut (Stufe 1, Doc A390 P1–P11)
- **`model/training.ts`**: eigenes Feld `profile.train` = `{ plans, sessions }`, nie unter `entries`; `cleanTrain`, `mergeTrain` (über `mergeById`, `s/train` in `merge.ts`, Datei-Laden in `data.ts`), `usedDays` kennt Trainings. Übung: `count` (wdh · sek · ok), zuschaltbar `sets`, `kg`, `band`, `side`, `goal`, `how`, `group`; `off` = ausgeblendet. Training: `day`, `plan`, `planName`, `start`, `min`, `done[]` mit Abschrift je Übung. Funktionen `putPlan`, `dropPlan` (gone, Trainings bleiben), `dropEx` (benutzt → ausblenden), `showEx`, `moveEx` (Tastatur und Ziehen, wechselt über Gruppengrenzen die Gruppe), `putSession`, `dropSession`, `lastDone`, `doneOf` (nie 0), `doneText`, `tableOf`, `pointsOf`, `minutesBetween`.
- **`model/planRead.ts`** („Plan übernehmen“): `readPlanText` (Blatt: Kopf mit Tagen, Nummer, Übung, Werte; „x“ = erledigt, 0 = leer, Zeile mit fehlenden Werten → leer + `unsure`, Zahlen ohne Übung → `left`, einzelne Zeilennummern ignoriert, Band als Vorschlag), `dayOf` (ohne Jahr: letzter solcher Tag bis heute), `readPlanCsv` (Strong, Hevy, allgemein; Aufwärmsätze nicht), `planFile`/`readPlanFile` (ES-zen-Plan), `readPlanAny`, `takeDraft` (neuer Plan oder in vorhandenen, gleiche Namen zusammen; schon eingetragene Tage bleiben).
- **`ui/Train.tsx`**: Knopf „Trainingspläne“ unter „Bewegung“ (`TrainAdd`), `TrainSheet` (Liste je Plan: Training heute · Tabelle · Plan ändern; „Ersten Plan anlegen“, „Plan übernehmen“), `PlanEdit` (Name, Satzpause, Übungen mit Feldern in „Zählart und Felder“, ↑/↓ und Ziehen, Entfernen, Ausgeblendete zurückholen, „Plan als Datei sichern“, „Plan löschen“ mit Rückfrage), `TrainToday` (Scrollrad je Satz, kg-Rad, „Erledigt“, „Wie letztes Mal“ je Übung und für alle, „Training starten“ → Dauer bis „Fertig“, Dauer-Rad, `useAwake`, angefangenes Training im Arbeitsspeicher), `TrainTimer` (Uhr-basiert, +15 s, Neu starten, Ton an/aus, Vibration, sichtbares Zeichen in Akzentfarbe, `aria-live`), `TrainTable` (Übungen × Tage, Dauer, sticky Spalte, Zeilen abwechselnd) mit `ExCurve` (SVG, ohne Bewertung), `TakePlan` (Foto über `readTexts` – beide Durchgänge, der mit mehr Übungen gewinnt –, Datei, Text; Vorschau „Bitte prüfen“ mit änderbaren Namen, Zählart, Werten, Weglassen, Hinweis zu Zahlen ohne Übung), `TrainRow` in der Tagesansicht.
- `App.tsx`: Fenster `train`, Zeile in der Tagesliste nach Uhrzeit, „Training“ in der Liste anderer Tage. `CalmTimer.tsx`: `bell` exportiert. `zen.css`: Abschnitt A391.
- Hilfe: Orte „Trainingspläne“, „Trainingsplan ändern“, „Training heute“, „Training ändern“, „Trainingstabelle“, „Plan übernehmen“; Thema `ein-train`.
- Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regel), Lastenheft F-282.

## Geprüft
- `a391.test.ts` 15 Tests (u. a. **Enricos Blatt als Text, wie die Texterkennung ihn liefert**: 17 Übungen, beide Tage, 0 = leer, Dehnen = erledigt, „76 75“ nur genannt; Tabelle; Abgleich; CSV Strong/Hevy; ES-zen-Datei). **Ganzer Lauf in der VM: 2692 grün** (1303 + 764 + 625, drei Abschnitte `--shard`). `tsc -p es-zen` sauber. **Probebau** gelungen.
- Im eingebauten Browser am laufenden Entwicklungs-Server (Profil „Test“): Plan übernehmen aus Text → Vorschau richtig, Übernehmen, Training heute (Wert per Pfeiltaste, Erledigt), Fertig → Zeile „11:24, Startplan, Training · 2 Übungen · 1 Min.“, Tabelle richtig, 0 Fehler. Danach geändert: Räder mit sichtbarer Beschriftung und schmaler. **Testtraining und Testplan wieder gelöscht.**
- Nicht geprüft: Foto-Texterkennung am echten Bild (nur im Browser möglich) → Prüfliste Punkt 1.

## Prüfliste A391 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Bewegung › Trainingspläne › Plan übernehmen › Foto oder Bild: dein Trainingsblatt. In der Vorschau stimmen 14 Übungen + 3 Dehnungen, 5.12./6.12.; „76 75“ steht nur als Hinweis. Übernehmen.
2. Tabelle: sieht aus wie dein Blatt; Übung antippen → Kurve (zwei Punkte).
3. Training heute: „Training starten“, ein paar Werte am Rad, „Wie letztes Mal“ bei einer Übung, „Fertig“ → Zeile in der Tagesansicht mit Dauer.
4. Plan ändern: eine Übung auf Sekunden stellen, im Training „Timer“ – Ton und sichtbares Zeichen, auch mit „Ton aus“; Satzpause.
5. Plan ändern: Übung mit ↑/↓ und per Ziehen verschieben; eine benutzte Übung entfernen → steht unter „Ausgeblendet“, die Tabelle zeigt sie weiter grau.
6. iPhone: Bildschirm bleibt beim Training an; Abgleich bringt den Plan auf das andere Gerät.

## Offen
- **Rest von Stufe 1:** Karte „Training“ im Überblick (Tabelle/Kurven je Zeitraum), Training in Bericht/Tabellen (CSV) – nur angetippt? (kleine Entscheidung, Vorschlag: wie Bewegung, ohne Bewertung), Rundgang im Fenster, Timer auch im Hintergrund (Benachrichtigung), Teilen mit Freunden (später, P7).
- Stufe 2 Energieziel (E1–E12) – nutzt `session.min` mit MET Krafttraining (Compendium 2024).
- P9 (Gewicht 76/75), Prüflisten A379–A391.
- Gemeinschaftspool zurückgestellt. Dashboard mit Erkenntnissen erst nach T1–T9.

## Lehren
- **182:** Ein Leser für Tabellen aus Fotos darf eine Zeile mit weniger Werten als Spalten nicht von links auffüllen – ohne Lage der Wörter ist unklar, welche Spalte fehlt. Leer + „bitte prüfen“.
- **183:** Am laufenden Entwicklungs-Server lässt sich im eingebauten Browser schon vor dem Hochladen prüfen; `browser.tabs.switch` statt `getActive` vermeidet seitenlange Ausgaben.
