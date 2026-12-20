# A429 – Übergabe E-Sources (ES-zen: A428 online geprüft, Schlaf-Menü unter „Befinden“, Zurück in „Ärztliche Empfehlungen“)

Stand: 20.12.2026, Abend · Chat A429 · Nächster Chat: **A430 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A430 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A429: Schlaf an zwei Stellen, `arzt.from`, Lehre 295) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3122 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A429 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A430
1. **A429 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A430“, danach löschen, dunkel, breit und 390 px, per Tastatur): Eintragen › Befinden › Kachel „Schlaf“ Shift+F10 → Kachel-Menü „Schlaf“ mit Zeile „Kachel Befinden“, „Eintragen“ und „In „Oft genutzt“ anheften“, Esc → Fokus zurück auf die Kachel; unter „Arbeit und Erholung“ weiter „Kachel Arbeit und Erholung“. Körper › „Medikamente und ärztliche Empfehlungen“ → **kein** Zurück-Pfeil, Esc → Fokus auf dem Knopf (vorher ging Esc ins Menü); Menü › „Ärztliche Empfehlungen“ → mit Zurück-Pfeil, Esc → Menü. Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A430, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A429
- **Online-Lauf zu `f52e390` (A428):** build „success“ 19:10:55 UTC, deploy „success“ 19:11:12 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer. Doc A424b ohne Kommentare.
- **A428 online** (Prüfprofil „Prüfung A429“, danach gelöscht, dunkel, 1024 und 390 px, Tastatur): „Ja, Medikamente einrichten“ → Fokus auf `h3` „Medikamente“ mit sichtbarem Rahmen, „Eingerichtet“ sichtbar und nach 2 s weg ✓; Gewohnheiten „Ja, ich bin einverstanden“ → Fokus auf „Einstellen“ ✓; Workbooks › Fragebögen „Ja, einverstanden“ → Fokus auf „Zum Einstieg“ (`data-mind-start`) ✓; Schlaf über Kachel-Menü angeheftet → „Oft genutzt“ grauer Streifen (6 px), „Arbeit und Erholung“ ✓; 390 px: Fenster volle Breite ab 81 px, X frei, keine Überbreite ✓.
- Hinweis: „Fragebögen“ (WHO-5 usw.) stehen auf der Seite Workbooks, nicht im Menü (Übergabe A428 sagte „Menü › Fragebögen“).
- **Befunde (behoben):** (1) Schlaf steht seit Stufe 1 auch unter „Befinden“ (`SLEEP_TILE`) – dort ohne Kachel-Menü, unter „Arbeit und Erholung“ mit. (2) „Ärztliche Empfehlungen“ hatte immer einen Zurück-Pfeil ins Menü; aus „Körper“ geöffnet führte Esc ins Menü, das nie offen war.

## Gebaut in A429
- `App.tsx`: `SLEEP_TILE` unter „Befinden“ öffnet `FixedMenu` (`t:schlaf`, `sub: 'Kachel Befinden'`); `Open` `fixmenu` mit `sub?`.
- `App.tsx`: `{ kind: 'arzt'; from?: 'menu' | 'good' }`, Menü übergibt `from: 'menu'`, „Was mir guttut“ `from: 'good'`; `onBack` nur dann.
- Hilfe `ka-pin` nennt beide Stellen von Schlaf. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH (Regeln A429, Lehre 295), Lastenheft F-282, `live_project.py A429 2026-12-20`.
- Test `src/model/a429.test.ts` (3). **Ganzer Lauf 3122 grün** (1465 + 873 + 784), Typprüfung sauber, Probebau gelungen; E-Sources-Tests zu den Projektdaten nach `live_project.py` grün (123 in gpm/v303/v305/v343).

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A429 für Enrico (wenn er Zeit hat)
1. Eintragen › Befinden › „Schlaf“ lange drücken (Maus: Rechtsklick) → Menü mit „Eintragen“ und „Anheften“ wie unter „Arbeit und Erholung“.
2. Körper › „Medikamente und ärztliche Empfehlungen“ → X oder Esc führen zurück auf die Seite, nicht ins Menü.

## Offen
- **Frage:** Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)? Vorschlag Claude: nein – es sind Einstellungen wie Schalter, keine Kachel-Angaben; „Änderungen übernehmen“ bleibt bei Kacheln und Plänen.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A429, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **295:** Eine Kachel, die an zwei Stellen steht, an beiden Stellen prüfen – Kachel-Menü, Stecknadel und Fokus müssen gleich sein. Und ein Zurück-Pfeil führt nur dorthin, woher das Fenster wirklich kam (`from`).
