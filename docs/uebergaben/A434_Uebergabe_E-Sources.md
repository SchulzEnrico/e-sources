# A434 – Übergabe E-Sources (ES-zen: A433 online geprüft, „Oft genutzt“ neben dem Rad, Orange statt Weiß)

Stand: 21.12.2026, Morgen · Chat A434 · Nächster Chat: **A435 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A435 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A434: Nachträge zum Fokus-Netz, `Sheet view`, `--go`, Lehren 300/301) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3147 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 2–3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A434 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`, nicht `npx tsc`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A435
1. **A434 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A435“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Im eingebauten Browser zuerst „Jetzt laden“ antippen, falls „Neue Fassung da“ steht – sonst prüft man den alten Stand.
   - Eintragen: Rad und „Oft genutzt“ in einer Reihe, „Arbeit und Erholung“ ganz lesbar; Akzentfarbe „Silber“: beide Knöpfe orange, auch „Nährwerte berechnen“ in der Karte im Überblick.
   - Stichprobe Fokus: Übung ersetzen → neue Übung; Fragebögen › Zurück → gewählter Bogen; Workbook › „Name, Teile …“ › Zurück → dieser Knopf; Menü › „Datei laden“ › „Nicht laden“ → „Datei laden …“; Gewohnheiten gelöscht → Bestätigung nach 2 s weg.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A435, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A434
- **Online-Lauf zu `fde4abe` (A433):** build „success“ 06:00:09 UTC, deploy „success“ 06:00:24 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (am Ende noch einmal nachgesehen).
- **A433 online** (Prüfprofile „Prüfung A434“ und „Prüfung A434 b“, beide gelöscht, dunkel, per Tastatur; 390 px nur Medikamente): Profil anlegen, wechseln, löschen → Menü-Knopf, ohne Profil „Willkommen“ ✓; Gewohnheiten ablehnen, „Behalten“, zurücknehmen ✓; Medikamente „Abbrechen“ und „Löschen und zurücknehmen“ ✓; Plan löschen › Nein ✓; Übung ersetzen › Abbrechen ✓; Workbook › Behalten, Entfernen ✓.
- **Befunde (behoben):** `body` nach „Übung ersetzen“ (gleicher Knopf in zugeklappter Zeile); selten `body` nach „Erfahrung speichern“ (Knopf wird gesperrt); „Nicht laden“ im Menü → „Profil“ statt „Datei laden …“; Ergebnis › Behalten → Überschrift (Fokus wurde bei jedem Neuzeichnen geholt); Zurück in Fragebögen und Workbooks nur auf Titel oder „Neuer Eintrag“; „Erfahrung ändern“ füllte das Formular still.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container (nicht Enricos Browser): 72 Fokus-Prüfungen je Durchgang, breit und 390 px, mehrmals ohne Befund; Knöpfe zusätzlich hell und in 320 px angesehen.

## Gebaut in A434
- **Enrico 07:09:** `.arearow` (Bereichs-Rad + „Oft genutzt“ klein, gefüllt); `--go`/`--on-go` (Orange der Essen-Ringe) für „Oft genutzt“ und „Nährwerte berechnen“ – das Weiß kam von der Akzentfarbe „Silber“.
- `ui/focusKeep.ts` (`usable`, `heads`, keine fremde Zeile, gesperrter Knopf), `ui/focusSoon.ts` (offenes Fenster zuerst, prüft Ankunft), `ui/Sheet.tsx` (`view`, `[data-view-start]`), `Screen`, `Mind`, `Books`, `Good`, `Train`, `ProfileSheets`.
- Bestätigung „Gewohnheiten gelöscht“ nach 2 s weg (Vorschlag aus A433, ohne Widerspruch übernommen), „GitHub nicht erreichbar“ bleibt; ebenso „ist geladen“, ein Hinweis auf das fehlende Ja bleibt.
- Test `a434.test.ts` (10), a427 und a433 an den neuen Aufbau angepasst. **Ganzer Lauf 3147 grün** (1468 + 864 + 815), Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe in der App, LIESMICH (Regeln A434, Lehren 300/301), Lastenheft F-282, `live_project.py A434 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A434 für Enrico (wenn er Zeit hat)
1. Eintragen: „Oft genutzt“ rechts neben dem Rad – Größe und Farbe so richtig?
2. Essen: „Nährwerte berechnen“ orange, auch mit „Silber“.

## Offen
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“ (Vorschlag Claude, ohne Widerspruch): bleibt so, bis Enrico etwas anderes sagt.
- **Frage (neu):** Fragebögen zum Befinden › „Zurücknehmen und alles löschen“ löscht sofort, Gewohnheiten und Medikamente fragen vorher nach. Vorschlag Claude: gleiche Nachfrage mit „Behalten“ einbauen.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Helle Ansicht mit Akzentfarbe „Silber“: Symbole in den Knöpfen („Eigenes Produkt anlegen“ usw.) sind kaum zu sehen (`--accent-ink`) – beim nächsten Durchgang dunkler machen.
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A434, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **300:** Ein Fokusziel ist erst erreicht, wenn der Fokus dort auch steht. Nach `focus()` nachsehen und sonst das nächste Ziel nehmen.
- **301:** Knöpfe, die auffallen sollen, nicht an die Akzentfarbe binden – jede Gestaltung auch mit „Silber“ ansehen.
