# A430 – Übergabe E-Sources (ES-zen: A429 online geprüft, Fokus beim Zurück ins Menü)

Stand: 20.12.2026, Abend · Chat A430 · Nächster Chat: **A431 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A431 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A430: Fokus beim Zurück ins Menü, Lehre 296) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3124 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A430 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`, nicht `npx tsc`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A431
1. **A430 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A431“, danach löschen, dunkel, breit und 390 px, per Tastatur): Menü › „Ärztliche Empfehlungen“ → Esc → Menü, **Fokus auf „Ärztliche Empfehlungen“** (nicht auf dem X); ebenso „Profil und Grunddaten“, „Auf allen meinen Geräten“, „Datenschutz“ (ganz unten – muss ins Bild gescrollt sein). Menü über den Knopf im Kopf neu geöffnet → Fokus wie bisher. Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A431, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A430
- **Online-Lauf zu `048d797` (A429):** build „success“ 19:21:52 UTC, deploy „success“ 19:22:09 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer, „1 Für ES-zen“ nichts Neues.
- **A429 online** (Prüfprofil „Prüfung A430“, danach gelöscht, dunkel, 781 und 390 px, Tastatur): Befinden › Tab auf „Schlaf“ › Shift+F10 → Kachel-Menü „Schlaf“ / „Kachel Befinden“ mit „Eintragen“ und „In „Oft genutzt“ anheften“, Fokus auf X, Esc → Fokus auf der Kachel ✓; Arbeit und Erholung › „Schlaf“ → „Kachel Arbeit und Erholung“, Esc → Kachel ✓; angeheftet: Stecknadel und Ansage „angeheftet“ an beiden Kacheln ✓; Körper › „Medikamente und ärztliche Empfehlungen“ → „Ärztliche Empfehlungen“ ohne Zurück, Esc → Fokus auf dem Knopf ✓; Menü › „Ärztliche Empfehlungen“ → mit Zurück, Esc → Menü ✓, zweites Esc → Fokus auf dem Menü-Knopf ✓; 390 px ohne Überbreite ✓.
- **Befund (behoben):** Zurück/Esc ins Menü setzte den Fokus auf das X des Menüs statt auf den Eintrag, aus dem man kam – bei allen Fenstern aus dem Menü.
- Kleinigkeit, nicht geändert: Die Schlaf-Kachel unter „Befinden“ hat `data-fb="Kachel"` (wie alle `TileButton`), unter „Arbeit und Erholung“ `data-fb="Kachel Schlaf"` – nur der Ortsname fürs Feedback.

## Gebaut in A430
- `App.tsx`: `menuAt` (useRef) – `go` des Menüs merkt den Eintrag, der Menü-Knopf im Kopf setzt ihn leer; `MenuSheet at={menuAt.current}`.
- `ui/ProfileSheets.tsx`: `MenuSheet` mit `at`; alle 15 Einträge mit `props.go('…')` tragen `{...at('…')}` (`data-go`, beim Zurück `data-first` → `Sheet` fokussiert), `scrollIntoView({ block: 'nearest' })`.
- Handbuch Änderungsverzeichnis, LIESMICH (Regel A430, Lehre 296), Lastenheft F-282, `live_project.py A430 2026-12-20`.
- Test `src/model/a430.test.ts` (2). **Ganzer Lauf 3124 grün** (1460 + 862 + 802), Typprüfung sauber, Probebau gelungen; E-Sources-Tests zu den Projektdaten nach `live_project.py` grün (123 in gpm/v303/v305/v343).

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A430 für Enrico (wenn er Zeit hat)
1. Menü › „Ärztliche Empfehlungen“ (oder „Profil und Grunddaten“) › Zurück-Pfeil oder Esc → im Menü steht der Rahmen auf dem Eintrag, aus dem du kamst.

## Offen
- **Frage:** Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)? Vorschlag Claude: nein. Bis zu Enricos Antwort bleibt es so.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A430, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **296:** Ein Zurück führt nicht nur ins richtige Fenster, sondern auch auf den richtigen Knopf – Fokus nach Zurück/Esc immer im Browser ansehen, nicht nur, welches Fenster offen ist.
