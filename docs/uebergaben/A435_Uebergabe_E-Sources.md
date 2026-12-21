# A435 – Übergabe E-Sources (ES-zen: Neumorph in der ganzen App, „Oft genutzt“ zweispaltig, QR-Code quadratisch)

Stand: 21.12.2026, Morgen · Chat A435 · Nächster Chat: **A436 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A436 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A435: Neumorph-Regel, `LiveScan qr`, „Oft genutzt“, Lehren 302/303) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3159 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 2–3 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A435 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A436
1. **A435 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A436“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Zuerst neu laden; „Jetzt laden“ erscheint manchmal erst nach dem Anlegen des Profils.
   - Eintragen › Essen: Rad links, „Oft genutzt“ rechts, Ringe eingesenkt, Kacheln hervorstehend, Orange dunkler; auch „Silber“.
   - „Oft genutzt“: Haken wird orange, nochmal tippen nimmt ihn zurück, Fokus bleibt; bei Bedarf Uhrzeit mit Kreuz; „Anheften oder lösen“ auf und zu; Lösen und „Rückgängig“.
   - Fragebögen › „Zurücknehmen und alles löschen …“ → „Behalten“ → löschen.
   - „Beim Arzttermin zeigen“ und Bericht als PDF: unverändert schlicht, ohne Schatten.
2. Rückmeldungen von Enrico bearbeiten – vor allem zur Gestaltung und zum QR-Code am iPad.
3. Danach aus „Offen“.
4. Am Ende: Übergabe A436, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A435
- **Online-Lauf zu `84e9969` (A434):** build „success“ 06:30:07 UTC, deploy „success“ 06:30:24 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A434 online** (Prüfprofil „Prüfung A435“, gelöscht): „Oft genutzt“ neben dem Rad, beide Knöpfe orange bei „Silber“, dunkel und hell, 390 px mit „Arbeit und Erholung“ ganz lesbar ✓. Fokus: Fragebögen Zurück und Esc → gewählter Bogen ✓, Auswerten → Ergebnis ✓, Workbook „Name, Teile …“ Zurück und Esc ✓, „Nicht laden“ → „Datei laden …“ ✓, Übung ersetzen → neue Übung („Zählart und Felder“) ✓, Profil löschen → „Willkommen“ ✓. Nicht noch einmal geprüft: Bestätigung „Gewohnheiten gelöscht“.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container: 28 Ansichten je Durchgang, dunkel und hell, 390 bis 1160 px, „Silber“ und „Portfolio-Rot“; jeder Knopf automatisch ausgewertet (steht hervor, ragt nicht heraus) – ohne Befund. „Oft genutzt“ auch in 320 px. QR-Code mit simulierter Kamera: Code mit 200 und 250 Punkten Kante wird jetzt gelesen (vorher nicht), stark unscharfe Bilder weiter nicht. **Am echten iPad noch nicht geprüft.**

## Gebaut in A435
- **Neumorph** (Enrico 07:31, 07:36): A435-Block in `zen.css`, `fillVars`/`fillStyle` in `ui/accents.ts`, `App.tsx`.
- **Rad und „Oft genutzt“** links- und rechtsbündig (07:34).
- **QR-Code** (07:40): `LiveScan qr`, `squareOf`, `readQrFrame(…, near)`, `QR_TIP`; Codes größer angezeigt.
- **„Oft genutzt“** (07:47, 07:49, 07:50): `MedDay`, `OftenSheet`, `oftenOf` (Angeheftete nach Häufigkeit), `movePin` entfernt.
- **Fragebögen:** Nachfrage vor dem Löschen (Vorschlag aus A434).
- **Behoben:** „Verstanden“ unter Freunde abgeschnitten; „Einfügen“ unter Health; „Workbooks“ in 390 px; blasse Fokusrahmen bei „Silber“ hell; Links in Browser-Blau; Fensterkopf unter der Statusleiste am iPad.
- Test `a435.test.ts` (12), a382, a383, a425 angepasst. **Ganzer Lauf 3159 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe in der App, LIESMICH (Regeln A435, Lehren 302/303), Lastenheft F-282, `live_project.py A435 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A435 für Enrico (wenn er Zeit hat)
1. Eintragen am Rechner und iPad: Orange, Ringe, Kacheln, Rad links und „Oft genutzt“ rechts – so richtig?
2. „Oft genutzt“ am iPhone: Haken, Orange, zwei Spalten, Reihenfolge der Angehefteten.
3. QR-Code zum Verbinden vom iPhone am iPad lesen: geht es jetzt schnell? (Beide Geräte müssen die neue Fassung haben.)

## Offen
- Erklären, falls Enrico fragt: Der Plan oben in „Oft genutzt“ bleibt nach Uhrzeit geordnet, nur die Angehefteten nach Häufigkeit.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A435, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **302:** Eine Gestaltungsregel für die ganze App auch in der ganzen App prüfen – jedes Fenster öffnen, alle Knöpfe automatisch auswerten.
- **303:** Hat ein Baustein zwei Aufgaben (Strichcode und QR-Code), braucht jede ihren eigenen Rahmen, Text und Ablauf.
