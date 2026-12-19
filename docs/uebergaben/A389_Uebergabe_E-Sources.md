# A389 – Übergabe E-Sources (ES-zen: Kurve je Körperwert im Überblick)

Stand: 19.12.2026 · Chat A389 · Nächster Chat: **A390 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A390 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A389-Commit prüfen (464 erwartet, **2672 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Enricos Ergebnis der **Prüflisten A388 und A389** (unten) zuerst bearbeiten, danach seine Rückmeldung zu den Prüflisten A379–A387. Gemeinschaftspool bleibt **zurückgestellt** (erst mit Server). Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer, Briefkasten `docs/Briefkasten/an-Claude.json` seit 17.12. unverändert. **Ergebnis der Prüfliste A388 kam in A389 nicht** (Enrico hatte es angekündigt) – steht weiter aus, Prüfliste A388 siehe `A388_Uebergabe_E-Sources.md`.

## Gebaut (Wunsch Enrico 08:54, Bildschirmfoto 10:08 „Hier gibt es noch keine Kurve“)
Ursache: Enricos 10 Herzfrequenz-Werte lagen alle am 19.12.; die Grafik der Karte „Körperwerte“ war ein Schnitt je Tag (nur Werte „in Ruhe“) und erschien erst ab zwei Tagen – Werte aus Health haben keine Angabe „in Ruhe“, also gab es gar keine Linie.
1. **`model/vitalCurve.ts`** (rein, testbar): `curvesOf(p, days, on)` – je Körperwert ab 2 Messungen eine Kurve, jede Messung an ihrer Uhrzeit (ohne Uhrzeit: Mitte des Tages), Achse **von der ersten bis zur letzten Messung** mit Rand `PAD` (sonst kleben Werte eines Morgens in der Woche zu einem Punkt), `rest` = in Ruhe bzw. nüchtern (Temperatur ohne Bezug: immer voll), Blutdruck mit `v2`; `ticksOf` (Uhrzeiten unter einem Tag, über Mitternacht mit Datum; Tage; Monate; höchstens fünf), `spanOf`, `pointText`.
2. **`TimeChart`** in `ui/Charts.tsx`: Linie, voller/leerer Punkt, Blutdruck zweite Linie gestrichelt (`.is-lower`), Erklärzeile nur wenn nötig, Schieberegler mit Pfeiltasten/Pos1/Ende Messung für Messung, Zeiger und Finger wählen den nächsten Punkt, gewählter Punkt größer mit dünner Linie; `forced-colors` bedacht.
3. **Überblick:** `Section.curves` (nur `koerper`); in Woche/Monat/Jahr ersetzen die Kurven die Grafik je Tag, bei „Tag“ stehen sie in `OneDay` über der Liste. Bericht, PDF und Arzttermin unverändert (`charts`, Verlauf je Tag in Ruhe).
4. Hilfe-Thema `ov-curve` (`.chart--time`, vor `ov-chart`), Handbuch Kap. 15 „Verlauf und Bericht“ + Änderungsverzeichnis, LIESMICH (Tabelle + Regel), Lastenheft F-282.

## Geprüft
- `a389.test.ts` 5 Tests (u. a. genau Enricos 10 Werte vom Bildschirmfoto: 07:33–08:15, Marken 07:45/08:00/08:15). **Ganzer Lauf in der VM: 2672 grün** (1288 + 757 + 627, drei Abschnitte `--shard`). `tsc -p es-zen` sauber. **Probebau** gelungen (`sw.js`).
- Im eingebauten Browser (Dev-Server, Testprofil, Probewerte danach wieder entfernt): Kurve Herzfrequenz und Blutdruck mit zwei Linien in Woche und Monat, Tastatur und Fokusrahmen; Abstand der Erklärzeile zur Achse nachgebessert.
- `$HOME/lx` neu angelegt wie in A383.
- **Nicht geprüft:** am iPhone; Ansicht „Tag“ nur über Test (gleiches Bauteil).

## Prüfliste A389 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Überblick › Woche: Karte „Körperwerte“ zeigt die Kurve „Herzfrequenz“ mit „10 Messungen, Sa., 19.12., 07:33 bis 08:15“ und Marken 07:45 · 08:00 · 08:15?
2. In die Kurve tippen: darüber steht die einzelne Messung mit Tag und Uhrzeit, der Punkt wird größer?
3. Leere Punkte und darüber der Satz „Voller Punkt: in Ruhe gemessen …“? (Werte aus Health haben keine Angabe „in Ruhe“.)
4. Zeitraum „Tag“: dieselbe Kurve über der Liste der Messungen?
5. Blutsauerstoff (falls mindestens zwei Messungen eingetragen): eigene Kurve darunter?
6. Am Mac mit Tastatur: Tab in die Kurve, Pfeiltasten gehen Messung für Messung, Pos1/Ende springen?

## Offen
- Ergebnis Prüfliste A388 (Kurzbefehl, „◀ ES-zen“, Fenster öffnet von selbst, „schon eingetragen“) und Prüfliste A389.
- Rückmeldung zu den Prüflisten A379–A387.
- Blutdruck usw. erst in den Kurzbefehl, wenn es sie in Apple Health gibt (`gen.py`).
- Gemeinschaftspool zurückgestellt (Doc A384). Dashboard mit Erkenntnissen erst nach T1–T9. Stufe 2 nur auf Wunsch.
- In `~/Projects/_to_delete/` liegen Zwischenstände (u. a. `_lp_tmp.py` aus A389) – Enrico kann den Ordner löschen.

## Lehren
- **178:** Eine Grafik „je Tag“ zeigt bei vielen Messungen an einem Tag nichts – für Messreihen die echte Uhrzeit nehmen und die Achse an den Messungen ausrichten, nicht am Zeitraum.
- **179:** `tools/live_project.py` schreibt `web/src/workspace/liveProjectData.ts` (E-Sources) – in A-Chats nur zum Zählen mit umgeleiteter Ausgabe laufen lassen, und nicht in `tools/` ablegen (Löschen ist in der VM gesperrt).
