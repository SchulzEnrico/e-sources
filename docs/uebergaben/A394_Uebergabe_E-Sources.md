# A394 – Übergabe E-Sources (ES-zen: Seite wieder online, Kurve E11, Workouts E12 in ES-zen, Kurzbefehl repariert)

Stand: 19.12.2026 · Chat A394 · Nächster Chat: **A395 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A395 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Zeilen `energyCurve.ts`, `workoutRead.ts`, `kurzbefehl/`; Regeln am Ende) und Lastenheft F-282. Online-Lauf zum A394-Commit prüfen (**2738 Tests**) **und** prüfen, dass der Schritt „ES-zen (eigene App)“ keine Fehler-Anmerkung hat (Annotations des Laufs, siehe Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Prüflisten A379–A394 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer, Briefkasten ohne offene Einträge. **Lauf 468 (A393) grün, aber ES-zen online 404**: `a393.test.ts` importierte `node:fs`, `tsc -p es-zen` brach in `es-zen.sh` ab; der Schritt läuft mit `continue-on-error`, daher grün ohne `dist/es-zen`.

## Gebaut
- **Behoben 404:** Test liest Quelltext per `?raw`. Lauf 470 grün, ES-zen wieder online. Lauf 469 scheiterte an zwei Tests eines Zwischenstands (Gedankenstrich in Hilfe, a389 alte Hilfe-Stelle) – behoben.
- **E11** `model/energyCurve.ts` + `TimeChart` mit `Curve.lines` (Stufen, gestrichelt `is-soft`, Lücken, `parts`), `sub`, `hint`, `each`, Punkt-`text`; Karte „Essen“ im Überblick (`Overview.tsx` `curvesFor`), Hilfe `ov-energy` (`.chart--energy`), `ov-curve` nur noch Körperwerte. `Move.time` in `energy.ts` (Uhrzeit der Bewegung/Trainingsbeginn).
- **E12 (ES-zen-Seite)** `model/workoutRead.ts` (`readWorkouts`, `kindOfWorkout`, `minutesIn`, `workoutKnown`, `stepsText`), `vitalLink.whenOf` exportiert; Fenster „Werte aus Health“: Liste `vitread--moves` (Minuten, Tag, Beginn, „zählt mit“/„kein Wert im Compendium“), Schritte nur Info, Einträge mit `note: 'aus Apple Health'`. Hilfe `ko-workouts`.
- **Tage ohne Alkohol** (Enrico 12:26/12:39): `freeDayOf`/`FREE_WORD`, Tage ohne Eintrag zählen ab dem ersten benutzten Tag, heute gestrichelt „heute“, Wochentage, Legende, Text für Bildschirmleser.
- **Medikamente am Tag** (Enrico 12:42): kein „Zurück“/keine Pfeile – „✓ Genommen 11:01“ (nochmal tippen hakt ab), bei Bedarf „11:05 ✕“ je Einnahme; Hilfe `md-take`, Handbuch.
- **Einfügen** (Enrico 12:44): Ersatzfeld ohne Beispieltext, Anleitung, liest beim Einsetzen sofort (`onPaste`); Hinweis „gespeichert wird mit dem Knopf ganz unten“.
- **Kurzbefehl „ES-zen Werte“ neu** (Enrico 12:44–13:51, Zwischenablage blieb leer): `kurzbefehl/gen.py` ohne Variablen (je Typ Suchen › Wiederholen › Text, am Ende ein Text mit den drei Wiederholungsergebnissen › Zwischenablage, keine Mitteilung), **Filter „Startdatum in den letzten 7 Tagen“ bleibt** (ohne ihn liefert Health nichts). Signiert am Mac (Terminal, `shortcuts sign --mode anyone`), Datei `public/ES-zen-Werte.shortcut` (online unter `…/es-zen/ES-zen-Werte.shortcut`) und `~/Projects/ES-zen Werte.shortcut`; am Mac ins Kurzbefehle-Fenster gezogen, kommt per iCloud aufs iPhone. **Am iPhone 13:51 geprüft:** 10 Herzfrequenz, 1 Ruheherzfrequenz, 4 Blutsauerstoff. `kurzbefehl/signieren.command` (Doppelklick) liegt bei, ging heute aber über das Terminal.
- Handbuch Kap. 15 + Verlauf, LIESMICH, Lastenheft F-282.

## Geprüft
- Neu `a394.test.ts` (12), angepasst `a389.test.ts`, `a393.test.ts`. **Ganzer Lauf in der VM: 2738 grün** (1321 + 774 + 643, `--shard`), `tsc -p es-zen` sauber, Probebau gelungen (nach `$HOME/zb`, weil `dist` ohne Löschrecht nicht geleert werden kann). Lauf 470 grün und online.
- **Nicht geprüft:** Kurve und Workout-Liste im Browser/iPhone, Medikamente-Knöpfe am iPhone.

## Prüfliste A394 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Überblick › Tag: Karte „Essen“ zeigt „Energie über den Tag“ – Linie steigt je Eintrag, gestrichelt Bedarf, steigt nach einer Bewegung.
2. Überblick › Woche: Punkt je Tag, gestrichelt Bedarf, Tage ohne Werte leer.
3. Tagesziele › Tage ohne Alkohol: heute gestrichelt mit „heute“, Tage ohne Eintrag gefüllt, Wochentage darunter.
4. Seite „Tag“ › Medikamente: „✓ Genommen 11:01“, nochmal tippen hakt ab; bei Bedarf „11:05 ✕“.
5. „Werte aus Health“ › „Werte aus Health holen“ › „Einfügen“: Werte erscheinen; falls das Ersatzfeld kommt, Finger halten › Einsetzen → liest sofort.

## Offen
- **Werte derselben Minute zusammenfassen** (13:51: 10 Herzfrequenzen einer Messung, je Sekunde) – Vorschlag: je Art und Minute ein Wert (letzter), Rest als „gleiche Minute“ nicht vorgewählt.
- **E12 im Kurzbefehl:** Workouts-Block noch nicht im Kurzbefehl (Eigenschaftsnamen von Workouts in Kurzbefehle unbekannt; ein Typ ohne Treffer kann den Kurzbefehl abbrechen). Vorgehen: Enrico baut am iPhone eine Probe „Workouts suchen“ und exportiert sie, Claude entpackt (AEA → LZFSE → Plist) und baut den Block mit 7-Tage-Filter ans Ende.
- Stufe 3 (Gewichtsziel), Stufe 4. Teilen von Plänen (später). P9 (76/75), Prüflisten A379–A394. Gemeinschaftspool zurückgestellt. Dashboard nach T1–T9.

## Lehren
- **188:** Ein Bauschritt mit `continue-on-error` meldet Fehler nicht rot. Nach jedem Hochladen die Anmerkungen (Annotations) des Laufs lesen (`/commits/<sha>/check-runs` › `annotations`), nicht nur „success“. Tests lesen Quelltext nur per `?raw`, nie `node:fs`.
- **189:** Bei Health-Kurzbefehlen nie den Zeitfilter der Vorlage entfernen: Ohne „Startdatum in den letzten 7 Tagen“ lieferte „Health-Messungen suchen“ mit „Neueste zuerst“ im Kurzbefehl nichts – ohne Fehlermeldung. Immer zuerst die am iPhone gebaute Vorlage gegen den eigenen Bau vergleichen, bevor man den Nutzer am iPhone suchen lässt.
- **190:** Signieren geht nur am Mac im Terminal (Computer-Use darf dort nicht tippen); eine fertige, einzeilige Befehlszeile mit `cd` vorne und `&& echo FERTIG` am Ende geben und danach am Zeitstempel der Datei prüfen, ob sie wirklich neu ist.
