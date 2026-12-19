# A392 – Übergabe E-Sources (ES-zen: Stufe 1 abgeschlossen, Energieziel als Modell, Fehler „Werte ohne Tag“)

Stand: 19.12.2026 · Chat A392 · Nächster Chat: **A393 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A393 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeilen `energy.ts`, Regeln „Training im Überblick“, „Werte aus Health und Bild“, „Energieziel“), Lastenheft F-282 und das Doc A390 (https://claude.ai/artifact/4tNqgaNye8xsbtKLWgXTTA, PDF `docs/Arbeitspakete/A390_ES-zen_Energieziel.pdf`). Online-Lauf zum A392-Commit prüfen (**2716 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Dann **Stufe 2 Energieziel in der Oberfläche** bauen (unten „Offen“) und erst danach `ENERGY_ON` anschalten. Prüflisten A379–A392 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer. Online-Lauf 466 zu A391 grün.

## Gebaut
**Rest von Stufe 1 (Doc A390 P5):**
- `stats.ts`: Kategorie **`training`** nach `aktiv` (ab Werk an, abwählbar, nie bewertet): Balken „Trainingsdauer am Tag“, Trainings je Plan, „ohne Dauer“ genannt, Zeile je Training über `trainLine` (Notiz nur mit „Notizen“), `Section.plans`. Bericht und Arzttermin zeichnen das allgemein mit.
- `training.ts`: `tableOf(…, only)` mit `more`, `pointsOf(…, only)`, `trainLine`.
- `ui/Train.tsx`: `PlanGrid` (Tabelle + Kurve) für Fenster „Tabelle“ und Karte im Überblick (`Overview.tsx`); Timer: `visibilitychange` rechnet beim Zurückkommen sofort, `notify` (Mitteilung über den Service Worker, nur mit Erlaubnis, nie als Gast), Link „Mitteilung, wenn ES-zen im Hintergrund ist“.
- `table.ts`: **`Training.csv`** je Übung eine Zeile. `Charts.tsx`: Zeichen `list`, Summe „insgesamt“. `zen.css`: `.c-training` grün wie Bewegung.
- `guide.ts`: **29 Themen** für die Fenster Trainingspläne, Plan ändern, Training heute/ändern, Tabelle, Plan übernehmen und `ov-train` im Überblick (im Rundgang „Überblick“ nach `ov-chart`).

**Fehler behoben (Enrico 19.12. 11:33, Bildschirmfoto Körperwerte: 10 Herzfrequenzwerte alle am 19.12., „Das waren aber Werte aus mehreren Tagen“):**
- `ui/VitalScan.tsx` setzte bei Zeilen ohne erkannten Tag still `props.day` ein. Jetzt bleibt `day` leer (rot, Eintragen gesperrt), Hinweis „… ES-zen rät ihn nicht“, Knopf „Alle ohne Tag: …“ nur auf Antippen.
- `vitalLink.ts` `whenOf`: ISO-Zeit mit Zeitzone (`Z`, `+01:00`, `+0100`) in Ortszeit umgerechnet (vorher wurde die Stunde abgelesen). `vitalRead.ts` `dayIn`: englische Monate (Mar, May, Oct, Dec), Reihenfolge „Dec 17, 2026“, yesterday/today.
- Ob der Kurzbefehl am iPhone tatsächlich Zeilen ohne Datum geliefert hat, ist **nicht bestätigt** (der Bauplan schreibt ISO mit Datum). Enrico prüft die kleine Originalzeile „Kurzbefehl: …“ im Fenster; steht dort kein Datum, Kurzbefehl neu bauen.

**Stufe 2 Teil 1 – Modell, noch aus (`ENERGY_ON = false`):** `model/energy.ts` (siehe LIESMICH): `needOf`, `MET` (≈ 90 Aktivitäten, je mit Compendium-Code, am 19.12. auf pacompendium.com nachgesehen; ohne passenden Eintrag bewusst kein Wert: Gartenarbeit, Holz machen, Geocaching, Laufband, Treppensteigen, Faszientraining, Krankengymnastik, Reha-Sport, Balance, Qigong, Tai-Chi, Hip-Hop, Minigolf, Padel, Boule, Kitesurfen, Aikido, Selbstverteidigung, Eishockey, Leichtathletik, Triathlon), `STRENGTH` 3,5 (02054) für Trainings, Alltag/Ruhe zählen nicht, Schutzregeln (`praxis`, `ownFloor`), Ausnahmesituation `haltWhy` (selbst oder GLIM > 5 % in 182 Tagen, `talked` setzt neu an), `HALT_TEXT`, `REFEED_TEXT`. Profilfeld `energy` in `data.ts` (`cleanEnergy`), nie in `outFile`.

## Geprüft
- Neu `a392.test.ts` (11) und `energy.test.ts` (13, u. a. Beispiel aus Doc A390 = 2.537 kcal); `report372.test.ts` um `training` ergänzt; `a387`/`a388` setzen `TZ = 'Europe/Berlin'`. **Ganzer Lauf in der VM: 2717 grün** (1310 + 771 + 636, drei Abschnitte `--shard`; darin eine Probedatei mit 1 Test, die danach gelöscht wurde – erwartet also **2716**). `tsc -p es-zen` sauber, **Probebau** gelungen.
- Tests in der Linux-VM: `$HOME/lx` neu angelegt (`npm i --no-save @esbuild/linux-arm64@0.25.12 @rollup/rollup-linux-arm64-gnu@4.68.8 esbuild@0.25.12`), dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild`.
- **Nicht geprüft:** eingebauter Browser (Karte „Training“, Rundgang in den Fenstern, „Alle ohne Tag“), Mitteilung am Mac, alles am iPhone.

## Prüfliste A392 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Körper › falsch datierte Herzfrequenzwerte vom 19.12. löschen › „Werte aus Health holen“ › Fenster: Hat jede Zeile ihren eigenen Tag? Steht in der kleinen Zeile „Kurzbefehl: …“ ein Datum?
2. Zeile ohne Tag (z. B. Text `Herzfrequenz; 72; 07:33` einfügen) → Feld leer und rot, „Alle ohne Tag: …“ setzt es.
3. Überblick › Woche: Karte **„Training“** mit Dauer, Tabelle wie auf Papier, Übung antippen → Kurve.
4. „Bericht als PDF“ und „Tabellen für Excel“: Training steht drin, `Training.csv`.
5. Trainingspläne › Fragezeichen › Rundgang in jedem Fenster.
6. Am Mac: Timer starten › „Mitteilung, wenn ES-zen im Hintergrund ist“ › erlauben › andere App → Mitteilung.

## Offen
- **Stufe 2 Oberfläche (dann `ENERGY_ON` an):** Fenster „Energieziel“ (Rechnung mit Quellen: Grundumsatz, Alltag, je Bewegung „+… kcal durch …“, Fehlendes, Nicht-Gezähltes; eigenes Ziel mit Untergrenze; „Schwanger oder stillend“; „Ich esse gerade sehr wenig“ mit `HALT_TEXT` und `REFEED_TEXT`; bei Verlust „Mit meiner Praxis besprochen“ → `talked`). `soll.ts`: `kcal` aus `ARZT_ONLY` nehmen, Standard/eigenes Ziel je Tag aus `needOf`/`ownGoal`, Ring über dem Ziel voll und ruhig ohne Wort, Text „bisher … von … kcal“ und „soweit angegeben, n Einträge ohne Werte“ (E8, E9). E5 Rad „Energie · Anzahl“ beim Tagesziel Mahlzeiten (`energy.count`), Ring auf der Karte „Essen“ und klein oben statt Mahlzeiten-Ring. Ausnahmesituation leert `ringsOf`, `openOf`, `lineOf`, Tagesziele, Zucker-/Fett-Hinweise und `showsNumbers`. Hilfe, Handbuch, Datenschutz. Danach E11 Kurve „gegessen/Bedarf“ (Bauteil `TimeChart`), E12 Workouts aus Health über den Kurzbefehl.
- Stufe 3 (Gewichtsziel), Stufe 4 (Ziele Bewegung/Balance, Serien ab Werk aus). Teilen von Plänen mit Freunden (später, P7).
- P9 (Gewicht 76/75), Prüflisten A379–A392. Gemeinschaftspool zurückgestellt. Dashboard mit Erkenntnissen erst nach T1–T9.

## Lehren
- **184:** Ein Fenster, das fehlende Angaben „hilfreich“ mit dem geöffneten Tag füllt, verwandelt „unbekannt“ in eine falsche Tatsache. Fehlendes bleibt leer und wird nur auf ausdrückliches Antippen gesetzt.
- **185:** ISO-Zeiten mit Zeitzone nie per Muster ablesen, sondern über `Date` in Ortszeit umrechnen; Tests mit Uhrzeiten legen die Zeitzone fest, sonst ist der Lauf bei GitHub (UTC) anders als am Gerät.
