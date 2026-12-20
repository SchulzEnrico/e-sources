# A427 – Übergabe E-Sources (ES-zen: „Oft genutzt“ als Knopf statt Reiter, Fenster unter dem Kopf, Kachel-Menü für Körper und Arbeit)

Stand: 20.12.2026, Abend · Chat A427 · Nächster Chat: **A428 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A428 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A427: `OftenButton`, `Sheet side` mit `--top`, `useHold`, `FixedMenu`, `open.med`, Lehre 293) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3116 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A427 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A428
1. **A427 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A428“, danach löschen, dunkel, breit und 390 px, per Tastatur): kein Reiter mehr am Rand, App nutzt die volle Breite; Knopf „Oft genutzt“ oben auf „Eintragen“, Alt/⌥+O von jeder Seite; Fenster beginnt unter dem Kopf (Kopf sichtbar, X frei, auch nach Scrollen der Seite); Schließen ohne Ziel → Fokus auf dem Knopf; Körper- und Arbeits-Kacheln: Rechtsklick und Shift+F10 öffnen das Kachel-Menü, Anheften dort setzt die Stecknadel, „Eintragen“ öffnet das Fenster, „Werte auswählen“ nur bei Körper; Zeile „aus dem Plan“ → Fokus auf „Genommen …“ des Mittels. Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Festlegungen aus A425 und A424b O1–O12 bei Widerspruch anpassen).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A428, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A427
- **Online-Lauf zu `77651b0` (A426):** build „success“ 18:20:58 UTC, deploy „success“ 18:21:27 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **A426 online** (Prüfprofil „Prüfung A427“, danach gelöscht, dunkel, 1024 und 390 px, Tastatur): Gewicht aus „Oft genutzt“ → „Eingetragen“ 2 s, Fokus auf der Kachel ✓; Gewicht öffnen, Esc → Fokus auf der Kachel ✓; Pantoprazol (Plan) abgehakt, Zeile „aus dem Plan“ im Tagesablauf, Enter → Reiter, Esc → Fokus zurück auf der Zeile ✓; Stecknadel auf Herzfrequenz, Gewicht, Arbeitszeit, Schlaf (auch Befinden) ✓; „Hier nicht zeigen“ und „„Wasser“ wieder zeigen“ ✓; 390 px ohne Überstand ✓. Kein Befund. (Vorlesename „… , angeheftet“ mit Leerzeichen entsteht nur in Chromes Namensberechnung, gesprochen gleich – nichts geändert.)
- **Simuliert online** (neue CSS-Regeln in die Seite gesetzt, 390 px): Fenster unter dem Kopf, Kopf sichtbar, X frei.

## Gebaut in A427
- **Enrico 19:26** (zwei Bildschirmfotos iPhone, Reiter und Fenster unter der Statusleiste): Reiter `OftenTab` entfällt samt Abstand rechts an `.app`; `OftenButton` (`.add.often-open`, `id="often-tab"`) oben in „Eintragen“ vor dem Bereichs-Rad; `Sheet side` setzt `--top` aus `.pad__head--main` (auch bei `resize`), `.sheet--side` beginnt dort, Hintergrund darüber durchsichtig. Texte nachgezogen (Einwilligung Medikamente, Hilfe `al-often` jetzt `in: TAG`, `at: '.often-open'`, `ka-pin`).
- **Aus „Offen“:** Kachel-Menü für Körper- und Arbeits-Kacheln – `useHold` (ein Baustein für langes Drücken, Rechtsklick, Kontextmenü-Taste, Shift+F10; auch `TileButton`), `FixedMenu` (Eintragen über `openFixed`, Anheften/Lösen, bei Körper „Werte auswählen“), `BodyTile`/`bodyName` in `ui/Body.tsx`, `onMenu` an `WorkTiles`. Hilfe `ka-pin`, `ka-body`.
- **Fokus:** Zeile „aus dem Plan“ öffnet „Oft genutzt“ mit `med` (Kennung, Uhrzeit), Fokus auf „Genommen …“ dieses Mittels (`data-medrow`/`data-slot` in `MedDay`).
- Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH (Regeln A427, Lehre 293), Lastenheft F-282, `live_project.py A427 2026-12-20`.
- Test `src/model/a427.test.ts` (6). **Ganzer Lauf 3116 grün** (1458 + 859 + 799), Typprüfung sauber, Probebau gelungen; E-Sources-Tests zu den Projektdaten nach `live_project.py` erneut grün (91).

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A427 für Enrico (wenn er Zeit hat)
1. iPhone: Kein Reiter mehr am Rand, die Seite nutzt die ganze Breite. Oben auf „Eintragen“ der Knopf „Oft genutzt“.
2. Knopf antippen: das Fenster beginnt unter dem Kopf (Z, Lupe, Avatar bleiben sichtbar), das X ist gut erreichbar.
3. Unter Körper eine Kachel lange drücken: Menü mit „Eintragen“, „In „Oft genutzt“ anheften“, „Werte auswählen“.

## Offen
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Änderungen übernehmen“ für alle übrigen Kacheln und Trainingspläne (Enrico 20.12. 07:21, siehe LIESMICH A408/A409 – Rest prüfen); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A427, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **293:** Fenster an der Seite über die volle Höhe (`100dvh`) liegen auf dem iPhone unter der Statusleiste – das X ist dann nicht erreichbar. Immer im Bildschirmfoto vom iPhone oder mit `safe-area` prüfen, nicht nur im Browser am Rechner.
