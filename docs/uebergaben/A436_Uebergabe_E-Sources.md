# A436 – Übergabe E-Sources (ES-zen: Räder wie bei Apple, alle Knöpfe wie „Oft genutzt“, „Oft genutzt“ ohne Farben)

Stand: 21.12.2026, Morgen · Chat A436 · Nächster Chat: **A437 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A437 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A436: Oberfläche der Knöpfe, Räder, Umschalt-Räder, Lehren 304–306) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3172 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht 3–4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A436 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A437
1. **A436 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A437“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Zuerst neu laden.
   - Kachel antippen: Räder für Menge, Stunde, Minute – Mausrad, Trackpad, Ziehen, Antippen hält an, „Eintragen“ mitten im Lauf nimmt den angezeigten Wert, Pfeiltasten, Pos1/Ende, Zahl eintippen.
   - Umschalt-Räder (Tag, Eintragen, Essen): ein Klick = eins weiter, Klick und Pfeiltasten wie bisher.
   - „Oft genutzt“: nur Medikamente mit Streifen links; Haken abhaken – darunter verschiebt sich nichts.
   - Knöpfe rund, Kacheln in ihrer Form; „Beim Arzttermin zeigen“ weiter schlicht.
2. Rückmeldungen von Enrico bearbeiten – vor allem zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
3. Danach aus „Offen“.
4. Am Ende: Übergabe A437, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A436
- **Online-Lauf zu `730b90a` (A435):** build „success“ 07:03:28 UTC, deploy „success“ 07:03:57 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A435 online** (Prüfprofil „Prüfung A436“, gelöscht): Neumorph, „Oft genutzt“ (Haken orange, zurücknehmen, Bedarf mit Uhrzeiten, Anheften, Lösen, Rückgängig, Fokus), Fragebögen mit „Behalten“ und Löschen, Arzttermin ohne Schatten – dunkel und hell, breit und 390 px ✓. Bericht als PDF nicht geöffnet.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container (Chromium): 261 Ansichten, 390 px hell und dunkel, 1160 px dunkel – jeder Knopf automatisch auf abgeschnittenen Text und Kontrast ≥ 4,5 : 1 geprüft, ohne Befund. Räder mit nachgestellten Fingern, Mausrad und Tasten. **Am echten iPhone und mit Enricos Maus noch nicht geprüft.**

## Gebaut in A436
- **Knöpfe und Kacheln** (Enrico 08:13): `--key-a/-b`, `--main-a/-b`, A436-Block in `zen.css`; kürzere Texte unter „Eintragen“ (`App.tsx`).
- **Räder** (08:18): `useSpin` in `ui/Wheel.tsx`, `model/spin.ts`.
- **Umschalt-Räder** (08:22): `stepper`, Zeit aus `e.timeStamp`.
- **„Oft genutzt“ ohne Farben** (08:23): `Often.tsx`, `.often__tile--med`, `AREA_COLOR` entfernt.
- **Beim Prüfen gefunden und behoben:** Meldung zum Haken schob die Kacheln weg; Vorlesetext bei Bedarf; „Ja, einverstanden“ wie die anderen Zustimmungen; Ring-Beschriftung hell zu blass; Hilfe zum Bereichs-Rad traf seit A434 nicht.
- Test `a436.test.ts` (13), a435 angepasst. **Ganzer Lauf 3172 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe in der App, LIESMICH (Regeln A436, Lehren 304–306), Lastenheft F-282, `live_project.py A436 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A436 für Enrico (wenn er Zeit hat)
1. iPhone: Minuten schnell wischen – läuft es lange genug, hält Antippen sofort an?
2. Mac: am Rad „Essen“ und „Tag“ vorsichtig eins, zwei weiter; einmal kräftig – bleibt es in der Nähe?
3. Gefallen Farbe und Form der Knöpfe, dunkel und hell?

## Offen
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit und bleiben beim Löschen eines Profils).
- Plan oben in „Oft genutzt“ bleibt nach Uhrzeit geordnet, nur die Angehefteten nach Häufigkeit.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A436, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **304:** Eine Meldung nach einem Tipp darf nichts verschieben, was man als Nächstes antippt.
- **305:** Gesten nach der Zeit des Geräts messen (`e.timeStamp`), nie nach der Uhr beim Verarbeiten.
- **306:** Ein Bedienelement, das sich bewegt, nie aus seinem eigenen gemeldeten Wert zurückstellen, solange es läuft.
