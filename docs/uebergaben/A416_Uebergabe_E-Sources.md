# A416 – Übergabe E-Sources (ES-zen: A415-Lauf repariert, A415 online geprüft, alles „in einer Flucht“)

Stand: 20.12.2026, Nachmittag · Chat A416 · Nächster Chat: **A417 E-Sources** · zwei Commits (`a85e853` und der nach Enricos zweitem „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A417 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A416: Ringe und Knopfreihen als Raster, `.medday__row`, Lehre 262) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3014 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A416 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A416 neu angelegt).

## Auftrag A417
1. **A416 online prüfen** – zuerst „Nicht gemacht“ (Knopf neben „Wert speichern“ und „Erledigt“, 0 speichern, Tag in der Tabelle → Übungen ohne Wert als „Nicht gemacht“, Fokus springt weiter, 390 px gleich breit) und Gewicht-Vorgabe in „Plan ändern“ (Rad, Training startet darauf, Tabelle „…, 10 kg“), mehrere Gruppen (Chips an/ab, „Weitere Gruppe“, „auch …“, Platz nach der ersten) und Listen sofort bei allen Übungen (neue Gruppe bei Übung 1 tippen → Chip bei Übung 2; Band im Training ebenso). Dann (eingebauter Browser, Prüfprofil „Prüfung A417“, danach löschen, „Dunkel“), auch 390 px: Medikamente am Tag mit einem Mittel mit Uhrzeit und einem bei Bedarf mit zwei Einnahmen → Uhrzeit, Name, „Genommen“ in einer Flucht, Name nie 0 px, Einnahmen darunter; schmal Knopf unter dem Namen. Plan-Knöpfe gleich breit, „Training heute“ einzeilig. Gewohnheiten (mit Einwilligung): „Fragebögen“/„Hilfe und Beratung“ gleich breit. In A416 wurde das alles schon per eingeschobenem Stil online geprüft – nur noch bestätigen.
2. **Weitere Stellen „in einer Flucht“ suchen** (Regel Enrico 13:19 gilt überall): Reihen gleichartiger Anzeigen oder Knöpfe, die noch nach Textlänge gestaffelt sind (Kandidaten aus `grep flex-wrap src/zen.css`: `.movevit__add`, `.gd__foot`, `.moodbox__foot`, `.about__now`, `.consent__more`, `.ttimer__do`). Im Browser ansehen, nicht nach Gefühl umbauen.
3. Rückmeldungen von Enrico (Kurzbefehl „ES-zen-Werte“, Training am iPhone, Prüflisten) bearbeiten, wenn sie kommen. Doc A409b W1–W8, Doc A412 V1–V8, Doc A415 R1–R3 bleiben nach Vorschlag – widerspricht Enrico bei einer Nummer, anpassen.
4. Am Ende: Übergabe A417, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A416
- **Online-Lauf zu `5bbd3e1` (A415) war rot:** build failure in `guide.test.ts` (Schutzregeln, kein Gedankenstrich in `what`/`how`/`about`) – die Hilfe „Plan übernehmen“ hatte „– eine je Zeile“. deploy „skipped“, A415 war nie online. Behoben (Doppelpunkt), Commit `a85e853` → build und deploy „success“, nur Node-20-Hinweis.
- **A415 online** (Prüfprofil „Prüfung A416“, danach gelöscht, `dark`): „Wert speichern“ dreimal einzeilig (52 px) ✓. „Plan übernehmen“ mit `Mein Trainingsplan` / `Kraft:` / `- Kniebeuge` / `- Liegestütz` / `Rumpf:` / `- Plank`: Haken an → 3 Übungen, „Gruppe: …“, Plank „Sekunden“; Haken aus (Leertaste) → 4 Übungen, „Startplan“ ✓. Training: Liegestütz am Griff Pfeil hoch (Fokus bleibt), Werte gespeichert, „Fertig“; Tag oben in der Tabelle → eigene Reihenfolge mit Satz „Reihenfolge dieses Trainings. Die Tabelle zeigt die des Plans.“, Tabelle bleibt beim Plan ✓. Zinkorot im Plan: Hersteller im Fenster „Etwas genommen“, „Änderungen übernehmen“ rot, „Im Plan übernommen ✓“ am Knopf, beim Wiederöffnen vorausgefüllt, im Plan unter „Mehr zum Mittel“, kein neuer Stand ✓. R3: Scrollen neben einem Rad, dann darüber → Seite scrollt, Rad bleibt ✓; „neues Scrollen dreht“ nicht sauber prüfbar (Rad aus dem Bild) → Prüfliste.
- Nebenbefund (nicht geändert): „Ärztliche Empfehlungen“ aus dem Medikamenten-Plan geöffnet, Esc → Menü (Esc wirkt wie „Zurück“). Enrico gefragt, ob Esc dort ganz schließen soll.

## Gebaut in A416
- **Ringe in einer Flucht** (Enrico 13:19, Bildschirmfoto Nährwerte: Pillen nach Textlänge rechtsbündig gestaffelt): `.solls` Raster `repeat(auto-fill, minmax(min(100%, 240px), 1fr))`, im Kartenkopf volle Breite unter der Überschrift; `.dayrings` 170 px. Online: breit und 390 px alle Pillen gleich (43–347 px).
- **Knopfreihen** (`.train__do`, `.train__top`, `.today__do`, `.habit__go`) als Raster `minmax(min(100%, 150px), 1fr)`; Training ohne Umbruch, `padding-inline: 8px`; „Training starten“ und Meldung volle Zeile.
- **Medikamente am Tag** (`.medday__row`): Raster `3.6em | minmax(0,1fr) | 11.5em`, Knopf volle Spaltenbreite, Einnahmen eigene Zeile, `container-type` an `.medday`, unter 440 px Knopf unter dem Namen (min. 12em, ohne Umbruch). Behebt: Name schrumpfte bei Bedarfs-Mitteln mit Einnahme-Chips auf 0 px (Buchstaben senkrecht, seit A394).
- Ganzer Lauf **3003 grün** (1407 + 840 + 756), Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `live_project.py A416 2026-12-20`.

## Gebaut in A416 (Nachtrag, Enrico 14:27 und 14:30)
- **„Nicht gemacht“** (Enrico 14:27 „Er sagt mir bei den Übungen immer ‚Erst einen Wert eingeben‘, wenn ich dort Null eingebe … einen simplen Button … sowohl im Plan als auch in den Übungen während des Trainings“): Knopf `.today__skip` neben „Wert speichern“ und „Erledigt“ (`.today__acts`, gleich breit), `skipIt` speichert nichts und klappt zu („✕ Nicht gemacht | Ändern“); 0 bei „Wert speichern“ = nicht gemacht statt Meldung; beim Ändern eines gespeicherten Trainings (Tag in der Tabelle) stehen Übungen ohne Wert so da. Link „Nicht gemacht“ unter „Gespeichert:“ klappt jetzt ebenfalls zu (a413-Test angepasst). Hilfe `td-skip`.
- **Gewicht als Vorgabe** (Enrico 14:30 „Feld, in dem ich ein Gewicht mit angeben kann … beschweren … Hanteln“): Das Rad „Gewicht kg“ im Training gab es seit A413 schon; neu `Exercise.kgStd` mit Rad „Gewicht kg (Vorgabe im Training)“ in „Plan ändern“, Training startet darauf, `take` nimmt es mit, Zusammenfassung „…, 10 kg“.
- **Mehrere Gruppen je Übung** (Enrico 14:32 „Mehrfachauswahl bei der Gruppe“, per Frage gewählt: eine Übung, mehrere Gruppen): `Exercise.also`, `groupsOf`, `toggleGroup`; in „Plan ändern“ Chips „Gruppen: antippen wählt oder entfernt, mehrere möglich“, Feld „Erste Gruppe (bestimmt den Platz im Plan)“, `AddGroup` „Weitere Gruppe für …“; „auch …“ in der Zusammenfassung und im Training. Platz/Tabelle nur nach der ersten Gruppe.
- **Listen überall** (Enrico 14:34 „Die Historie ist nicht global … muss überall anklickbar sein“): Ursache – Gruppen/Bänder kamen nur aus Gespeichertem, im Entwurf Eingetipptes fehlte bei den anderen Übungen. `withOpen` nimmt Entwurf bzw. Training (`vals`) zuerst, bis 12 Einträge. a399- und a413-Prüfung an die neuen Aufrufe angepasst.
- Tests `src/a416.test.ts` (11). **Ganzer Lauf 3014 grün**, Typprüfung sauber, Probebau gelungen. **Nicht online geprüft** (JS-Änderung) → Auftrag A417 Punkt 1.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“).

## Prüfliste A416 für Enrico (wenn er Zeit hat)
1. Überblick › Nährwerte: alle Pillen gleich breit untereinander (iPhone) bzw. in gleich breiten Spalten (Mac)?
2. Medikamente am Tag: Uhrzeit, Name, „Genommen“ untereinander bündig; ein Mittel bei Bedarf zweimal nehmen → Name bleibt lesbar, „14:22 ✕“ darunter?
3. Training: Knöpfe „Training heute | Tabelle | Plan ändern“ gleich breit? „Nicht gemacht“ bei einer Übung antippen, auch nachträglich über den Tag in der Tabelle? In „Plan ändern“ ein Gewicht vorgeben – startet das Rad im Training darauf? Einer Übung zwei Gruppen geben? Neue Gruppe bei einer Übung eintippen – sofort bei den anderen antippbar?
4. Soll Esc in „Ärztliche Empfehlungen“ (aus dem Medikamenten-Plan geöffnet) ganz schließen statt ins Menü zu gehen?
5. Aus A415 weiter offen: Mausrad am Mac über einem Rad neu ansetzen → dreht es?

## Offen
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A416, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
- Hersteller bei einmaligen Einträgen ohne Kachel und ohne Plan nur auf Enricos Wunsch (`Once` hat kein `herst`).

## Lehren
- **262:** Ein lokaler Lauf zählt nur, wenn er nach der **letzten** Textänderung lief – A415 meldete „3003 grün“, der Hilfe-Text wurde danach noch geändert, online rot. Vor der Übergabe den ganzen Lauf wiederholen, nicht nur Einzeltests.
- **263:** Eine Flex-Zeile mit `flex: 1`-Text und weiteren Elementen ohne `flex: none` (Chips) lässt den Text auf 0 px schrumpfen. Zeilen mit festen Spalten als Raster mit `minmax(0, 1fr)` bauen.
- **264:** „In einer Flucht“ heißt: gleichartige Anzeigen/Knöpfe in gleich breiten Rasterspalten, links bündig mit dem Kartentext – nie Breite nach Text, nie rechtsbündig gestaffelt. Vor dem Umbau per eingeschobenem `<style>` online prüfen (breit und 390 px, `scrollWidth`, Überlauf je Knopf).
