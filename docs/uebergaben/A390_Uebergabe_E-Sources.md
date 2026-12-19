# A390 – Übergabe E-Sources (ES-zen: Alkoholfreies bis 0,5 %, Entscheidung Trainingspläne und Energieziel)

Stand: 19.12.2026 · Chat A390 · Nächster Chat: **A391 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A391 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md`, Lastenheft F-282 und das Doc A390 (Link unten, PDF `docs/Arbeitspakete/A390_ES-zen_Energieziel.pdf`). Den Lauf zum A390-Commit prüfen (**2677 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Dann **Stufe 1 bauen: Trainingspläne** (P1–P11). Ergebnisse von Enricos Prüflisten (A379–A390) kommen noch, wenn er geprüft hat – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer, Briefkasten seit 17.12. unverändert. Lauf 464 (A389) grün. Ansicht „Tag“ der Kurve aus A389 im eingebauten Browser (online, Testprofil danach gelöscht) geprüft: Kurve über der Liste, Marken, Tastatur – in Ordnung.

## Gebaut
**Alkoholfreies bis 0,5 % vol zählt nicht als Alkohol** (Enrico 10:34, Bildschirmfoto „Tage ohne Alkohol“: alkoholfreies Bier mit „< 0,5 %“ brach den Tag; „Dann würde da ja auch Apfelsaft zuzählen“).
- `habitRate.ts`: `FREE_VOL = 0.5`; `fromEntry` gibt Getränke bis 0,5 % als `alk` mit `low: true` zurück, Gewohnheiten mit `vol <= 0.5` ebenso. `usesOf` lässt `low` weg (Tage ohne Alkohol, Gramm, Einordnung, Hinweise); `mixUses` nimmt es über `allUses` mit (Warnung beim Mischen, Schutzregel A362). `table.ts` lässt `low` weg.
- `aims.ts` Hinweis am Ziel: „Alkoholfreies bis 0,5 % vol zählt nicht als Alkohol – wer ganz verzichten muss, achtet auf 0,0 %.“
- Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Regel A377 ergänzt), Lastenheft F-282.

## Entschieden (Doc A390 „ES-zen: Energieziel aus Grundbedarf und Bewegung“, https://claude.ai/artifact/4tNqgaNye8xsbtKLWgXTTA)
Enrico 10:32 Kalorienzahl statt Anzahl Mahlzeiten (Grundbedarf + Bewegung), 10:34 Kurve, 10:47 Trainingsplan vom Foto (14 Übungen + 3 Dehnungen, 5.12./6.12.), 10:54/10:59 „beste und sinnvollste / intuitivste Version“. Enrico hat im Doc selbst ergänzt: Tagesziele zu Kalorien **und Gewicht** werden möglich, Energie und Gewicht verlassen `ARZT_ONLY`, nie ein Ziel unter BMI 18,5; Timer für Übungen auf Zeit und Satzpausen mit Signal; „zuerst der Startplan, später weitere“.
**Option C in vier Stufen** (E1):
1. **Trainingspläne** (P1–P11): eigener Teil von „Bewegung“; Übung = Name, Zählart (Wiederholungen · Sekunden · erledigt), zuschaltbar Sätze, Gewicht, Band/Hilfsmittel, je Seite, Zielwert, Anleitung/Link, Gruppe; Plan änderbar, Ausgeblendetes statt Gelöschtes, alte Tage mit Abschrift; Fenster „Training heute“ (Scrollrad/Tippen, leer = nicht gemacht, „wie letztes Mal“, Timer mit Ton und sichtbarem Zeichen, Bildschirm bleibt an, Dauer von „Training starten“ bis „Fertig“), Tabelle wie das Blatt und Kurve je Übung (Bauteil A389), keine Bewertung/kein Rot/keine Serie; mehrere Pläne, Abgleich ja, Teilen später; **„Plan übernehmen“** aus Foto (Texterkennung auf dem Gerät), Text und Datei (CSV z. B. Strong/Hevy, ES-zen-Datei), immer Vorschau „bitte prüfen“, Handschriftliches leer. Enricos Blatt = erster Prüffall (Foto: „Heilen und Wachsen/ES-zen Austausch/1 Für ES-zen/2026-12-05_Trainingsplan_Foto.jpg“, verkleinerte Fassung aus dem Chat; Werte auch im Doc), Datei zusätzlich in „1 Für ES-zen“. **P9 offen:** „76/75“ unter den Tagen = Gewicht? Nur nach Enricos Ja übernehmen.
2. Energieziel: Mifflin-St Jeor × PAL (Alltag ohne Sport) + Σ(MET−1)×kg×h (Compendium 2024), steigt mit jeder Bewegung, eigenes Ziel nie unter Grundumsatz, ärztlich geht vor, Ring voll ohne Farbe/Wort, „bisher … von …“, „soweit angegeben“, Ausnahmesituation Z9, Ziele aus Z8, Kurve gegessen/Bedarf (E11), Rad im Tagesziel „Energie · Anzahl“.
3. Ausrichtung mit Gewichtsziel (Z3), Schutz Z6 + BMI 18,5.
4. Ziele für Bewegung und Balance (Z7), Serien (Z5) ab Werk aus. Workouts aus Health über den Kurzbefehl (E12, statt „Aktive Energie“, E4); Schritte nur zur Info (sonst doppelt mit PAL).

## Geprüft
- `a390.test.ts` 5 Tests. **Ganzer Lauf in der VM: 2677 grün** (1288 + 757 + 632, drei Abschnitte `--shard`). `tsc -p es-zen` sauber.
- `$HOME/lx` neu angelegt wie in A383.

## Prüfliste A390 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Ein Tag mit alkoholfreiem Bier (< 0,5 %) zählt bei „Tage ohne Alkohol“ mit, „So oft geschafft“ ist entsprechend höher.
2. „Ziele ändern“ › „Tage ohne Alkohol“: Satz zu 0,5 und 0,0 %.

## Offen
- Prüflisten A379–A390 (Ergebnisse kommen von Enrico).
- P9 (Gewicht 76/75).
- Blutdruck usw. erst in den Kurzbefehl, wenn es sie in Apple Health gibt (`gen.py`).
- Gemeinschaftspool zurückgestellt. Dashboard mit Erkenntnissen erst nach T1–T9.

## Lehren
- **180:** Ein Grenzwert „lieber zu viel als zu wenig“ (A377: „< 0,5“ rechnet mit 0,5) darf nicht still in eine Ja/Nein-Frage („Tag ohne Alkohol?“) durchschlagen – Zählen und Warnen getrennt halten (`usesOf` gegen `mixUses`).
- **181:** Den Begrüßungstext so schreiben, dass Angekündigtes nicht wie ein Anhang klingt („Ergebnisse kommen noch“ statt „Danach mein Ergebnis …“).
