# A431 – Übergabe E-Sources (ES-zen: A430 online geprüft, Rückweg und Fokus zwischen Fenstern)

Stand: 20.12.2026, Abend · Chat A431 · Nächster Chat: **A432 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A432 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A431: Fokus beim Zurück zwischen Fenstern, Lehre 297) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3127 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A431 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`, nicht `npx tsc`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A432
1. **A431 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A432“, danach löschen, dunkel, breit und 390 px, per Tastatur):
   - Menü › „Wenn es zu viel wird“ › „Was mir guttut“ (Suche/Öffnen) → Zurück → Fokus auf dem Knopf in „Wenn es zu viel wird“, nicht auf dem X; noch einmal Zurück → Menü, Fokus auf „Wenn es zu viel wird“.
   - Menü › „Was mir guttut“ › „Medikamente einrichten“ → „Ärztliche Empfehlungen“ → Zurück → Fokus auf „Medikamente einrichten“; Zurück → Menü auf „Was mir guttut“.
   - Seite Eintragen › Bereich Medikamente (oder Überblick) › „Hilfe“ → **kein** Zurück-Pfeil, Esc schließt.
   - Eine Kachel (Shift+F10) › „Anpassen“ → Zurück/„Fertig“ → Fokus auf „Anpassen“.
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A432, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A431
- **Online-Lauf zu `35d5032` (A430):** build „success“ 19:36:02 UTC, deploy „success“ 19:36:24 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A430 online** (Prüfprofil „Prüfung A431“, danach gelöscht, dunkel, 1024 und 390 px, Tastatur): Menü über den Kopf → Fokus auf dem X ✓; „Ärztliche Empfehlungen“, „Profil und Grunddaten“, „Auf allen meinen Geräten“, „Datenschutz“ → Esc → Fokus im Menü auf genau diesem Eintrag, im Bild, Rahmen 3 px ✓; zweites Esc → Menü-Knopf im Kopf ✓; Zurück-Pfeil per Tastatur („Auf allen meinen Geräten“) → Eintrag ✓; 390 px ohne Überbreite ✓. Kein Befund.
- **Befund im Code (behoben, Lehre 296/297):** (1) „Wenn es zu viel wird“ hatte immer einen Zurück-Pfeil ins Menü – auch aus Medikamente, Überblick, Gewohnheiten, Hinweisen, Befinden-Kästchen und Fragebögen, wo das Menü nie offen war; „Was mir guttut“ ebenso (aus dem Befinden-Kästchen). (2) Zurück zwischen zwei Fenstern (Hilfe ↔ „Was mir guttut“ ↔ „Ärztliche Empfehlungen“, „Geteilte Kachel“ ↔ Freunde, Kachel-Menü ↔ Anpassen/Austauschen/Teilen, Fragebögen ↔ Hilfe, Gewohnheiten ↔ Datenschutz) setzte den Fokus aufs X; ein zweites Zurück verlor die Herkunft des ersten Fensters (Hilfe aus dem Menü › „Was mir guttut“ › Zurück → Hilfe ohne Zurück).
- Keine Antworten von Enrico zu „Offen“ in dieser Runde – alles bleibt wie vorgeschlagen.

## Gebaut in A431
- `ui/Sheet.tsx`: `rememberFocus()` / `forgetFocus()` – je Fenster (`data-place`) der Knopf (Name oder Text), aus dem ein Unterfenster kam; `Sheet` setzt beim erneuten Öffnen den Fokus darauf (nach `data-first`), `scrollIntoView`.
- `App.tsx`: `child(next)` – Knopf merken und den eigenen Stand als `up` mitgeben; `arzt`, `help`, `good`, `friends` mit `up`; Zurück mit `open.up`. `help` (`from: 'menu' | 'tests'`) und `good` (`from: 'menu' | 'help' | 'find'`) nur mit Herkunft mit Zurück; das Menü setzt `from: 'menu'` auch für Hilfe und „Was mir guttut“. `close` ruft `forgetFocus`. Kachel-Menü › Anpassen/Austauschen/Teilen, Fragebögen › Hilfe, Gewohnheiten › Datenschutz rufen `rememberFocus`.
- `ui/ProfileSheets.tsx`: `HelpSheet` mit `onBack?`.
- Test `src/model/a431.test.ts` (3); a412/a429 an die neue Schreibweise angepasst (Absicht gleich). **Ganzer Lauf 3127 grün** (1461 + 850 + 816), Typprüfung sauber, Probebau gelungen; E-Sources-Tests zu den Projektdaten nach `live_project.py` grün (123 in gpm/v303/v305/v343).
- Handbuch Änderungsverzeichnis, LIESMICH (Regel A431, Lehre 297), Lastenheft F-282, `live_project.py A431 2026-12-20`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A431 für Enrico (wenn er Zeit hat)
1. Menü › „Wenn es zu viel wird“ › „Was mir guttut“ › Zurück → der Rahmen steht auf dem Knopf, von dem du kamst; noch einmal Zurück → Menü.
2. Eintragen › Medikamente › „Hilfe“ (oder Überblick › Hilfe) → oben kein Zurück-Pfeil mehr, nur das X.

## Offen
- **Frage:** Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)? Vorschlag Claude: nein. Bis zu Enricos Antwort bleibt es so.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- Kleinigkeit: Schlaf-Kachel unter „Befinden“ `data-fb="Kachel"`, unter „Arbeit und Erholung“ `data-fb="Kachel Schlaf"` – nur der Ortsname fürs Feedback.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A431, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **297:** Wer ein Zurück einbaut, prüft auch die Fenster, die keinen Zurück-Pfeil haben sollten – und ein zweites Zurück darf die Herkunft des ersten Fensters nicht verlieren. Rückweg immer als ganzer Stand (`up`) mitgeben, nicht nur als Name.
