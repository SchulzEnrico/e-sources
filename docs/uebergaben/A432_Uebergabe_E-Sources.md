# A432 – Übergabe E-Sources (ES-zen: A431 online geprüft, Fokus nach der Einwilligung Medikamente auf „Eintragen“)

Stand: 20.12.2026, Abend · Chat A432 · Nächster Chat: **A433 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A433 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A432: Fokus nach einer Einwilligung je Ort, Lehre 298) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3130 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 2–3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A432 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`, nicht `npx tsc`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A433
1. **A432 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A433“, danach löschen, dunkel, breit und 390 px, per Tastatur):
   - Eintragen › Rad auf „Medikamente“ › „Ja, Medikamente einrichten“ → Fokus auf „Etwas genommen“ (nicht `body`), darunter „Eingerichtet“ für 2 s.
   - Menü › „Ärztliche Empfehlungen“ (Einwilligung im Fenster) → Fokus weiter auf der Überschrift „Medikamente“ im Fenster.
   - Schlaf-Kachel unter „Befinden“: Feedback-Ort „Kachel Schlaf“ (wie unter „Arbeit und Erholung“).
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A433, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A432
- **Online-Lauf zu `aa8f24b` (A431):** build „success“ 19:56:57 UTC, deploy „success“ 19:57:14 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A431 online** (Prüfprofil „Prüfung A432“, danach gelöscht, dunkel, breit und 390 px, Tastatur): Menü › „Wenn es zu viel wird“ › „Was mir guttut“ › Zurück → Fokus auf „Etwas eintragen“ ✓ (im Bild, auch 390 px, keine Überbreite), Zurück → Menü auf „Wenn es zu viel wird“ ✓; Menü › „Was mir guttut“ › „Medikamente einrichten“ › Zurück → Fokus darauf ✓, Zurück → Menü auf „Was mir guttut“ ✓; „Hilfe und Beratung“ aus Überblick (So oft genommen) und Gewohnheiten → ohne Zurück-Pfeil, Esc → Knopf ✓; Kachel Brot › Shift+F10 › Anpassen › Zurück → Fokus auf „Anpassen“ ✓, Austauschen › Zurück → „Austauschen“ ✓, Anpassen › „Fertig“ schließt alles → Fokus auf der Kachel ✓; Einwilligung Gewohnheiten auf „Eintragen“ → Fokus auf „Einstellen“ ✓.
- **Befund (behoben, Lehre 298):** „Ja, Medikamente einrichten“ auf der Seite „Eintragen“ ließ den Fokus auf `body` fallen (Ziel `section.medset > h3` gibt es nur im Fenster) und „Eingerichtet“ verschwand mit der Einwilligung.
- Keine Antworten von Enrico zu „Offen“ in dieser Runde – alles bleibt wie vorgeschlagen (auch „Änderungen übernehmen“ in „Körperwerte einstellen“/„Hinweise einstellen“: nein, bis Enrico anders antwortet).

## Gebaut in A432
- `ui/Meds.tsx`: `MedsPart` mit `focusTo?` und `onAgreed?`; `useNote` exportiert.
- `ui/MedOnce.tsx`: `MedTiles` setzt `focusTo` auf „Etwas genommen“, zeigt „Eingerichtet“ (2 s) unter den Knöpfen; Hook vor dem frühen `return`.
- `ui/TileMenu.tsx`: `TileButton` mit `fb?`; `App.tsx` gibt der Schlaf-Kachel unter „Befinden“ `fb: 'Kachel Schlaf'` (Offen-Kleinigkeit erledigt).
- Test `src/model/a432.test.ts` (3), a428 an die neue Schreibweise angepasst (Absicht gleich). **Ganzer Lauf 3130 grün** (1463 + 880 + 787), Typprüfung sauber, Probebau gelungen.
- Handbuch Änderungsverzeichnis, LIESMICH (Regel A432, Lehre 298), Lastenheft F-282, `live_project.py A432 2026-12-20`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A432 für Enrico (wenn er Zeit hat)
1. Neues Profil oder Medikamente noch nicht eingerichtet: Eintragen › Medikamente › „Ja, Medikamente einrichten“ → der Rahmen steht auf „Etwas genommen“, darunter kurz „Eingerichtet“.

## Offen
- **Frage:** Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)? Vorschlag Claude: nein. Bis zu Enricos Antwort bleibt es so.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A432, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **298:** Ein Baustein, der an zwei Orten steht (Fenster und Seite), wird an beiden Orten geprüft – ein Fokusziel, das es nur im Fenster gibt, greift auf der Seite ins Leere, und die Meldung am Ort verschwindet mit der alten Ansicht.
