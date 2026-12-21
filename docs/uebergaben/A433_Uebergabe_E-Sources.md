# A433 – Übergabe E-Sources (ES-zen: A432 online geprüft, Fokus-Netz für die ganze App)

Stand: 21.12.2026, Morgen · Chat A433 · Nächster Chat: **A434 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A434 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A433: Fokus-Netz, Lehre 299) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3137 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 2–3 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A433 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279; `tsc`/`vitest`/`vite` aus `web/node_modules/.bin`, nicht `npx tsc`). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A434
1. **A433 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A434“, danach löschen, dunkel, breit und 390 px, per Tastatur; vor dem Ablesen des Fokus fünf Bilder abwarten, siehe LIESMICH A433):
   - „Willkommen“ › „Ohne Kacheln beginnen“ → Fokus auf dem Menü-Knopf mit dem Namen. Zweites Profil anlegen, im Menü wechseln, löschen → jedes Mal dort. Letztes Profil gelöscht → „Willkommen“. Beim ersten Öffnen der Seite wird kein Fokus gesetzt.
   - Eintragen › Gewohnheiten: „Nein, lieber nicht“ → Rad „Was möchtest du eintragen?“; Ja › Einstellen › „Zurücknehmen und alles löschen …“ › „Behalten“ → wieder auf dem Knopf; „Endgültig löschen“ → „Bevor es losgeht“.
   - „Ärztliche Empfehlungen“ › „Einwilligung zurücknehmen“ → Fokus auf „Abbrechen“; Abbrechen → zurück auf dem Knopf.
   - **In A433 noch nicht im Browser ausprobiert, nur über das Netz abgedeckt:** Training › Plan ändern (Plan löschen › Nein, Übung ersetzen › Abbrechen, Übung entfernen), Workbook entfernen › Behalten, Fragebögen zurück und Ergebnis löschen, „Datei laden“ › „Nicht laden“, Erfahrung ändern › Speichern/Abbrechen.
   Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Antworten auf die Fragen unter „Offen“).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A434, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A433
- **Online-Lauf zu `6c21908` (A432):** build „success“ 20:20:53 UTC, deploy „success“ 20:21:12 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (am Ende noch einmal nachgesehen).
- **A432 online** (Prüfprofile „Prüfung A433“ und „Prüfung A433 b“, beide gelöscht, dunkel, breit und 390 px, Tastatur): „Ja, Medikamente einrichten“ auf „Eintragen“ → Fokus auf „Etwas genommen“, „Eingerichtet“ da und nach 2 s weg ✓; im Fenster „Ärztliche Empfehlungen“ → Fokus auf `h3` „Medikamente“, „Eingerichtet“ ✓, Esc → Menü auf dem Eintrag ✓; Schlaf unter „Befinden“ und „Arbeit und Erholung“ `data-fb` „Kachel Schlaf“ ✓; 390 px ohne Überbreite ✓.
- **Befunde (behoben, Lehre 299):** Fokus auf `body` nach Profil anlegen (erstes und zweites), Profil löschen, „Behalten“ (Profil, Gewohnheiten), „Abbrechen“ und „Löschen und zurücknehmen“ (Medikamente), Gewohnheiten zurückgenommen, „Verstanden“ (Freunde).
- **Das Netz selbst** vor dem Hochladen als Bündel in der laufenden Seite ausprobiert: Behalten, Abbrechen, Zurücknehmen, „Zurück zu heute“, Eintrag löschen und Rückgängig, Profil löschen → nie `body`; Klick ins Leere bleibt ohne Folge ✓. Die genauen Ziele in `App.tsx` waren dabei noch nicht aktiv (erst nach dem Hochladen prüfbar).

## Gebaut in A433
- `ui/focusKeep.ts` (neu): `watchFocus` (Start in `main.tsx`), `headOf`, `lost`.
- `App.tsx`: Fokus nach Profilwechsel auf dem Menü-Knopf, ohne Profil auf „Willkommen“; Gewohnheiten zurückgenommen → „Bevor es losgeht“; „Nein, lieber nicht“ → Rad.
- `autoFocus` auf dem harmlosen Knopf: `Meds.tsx` „Abbrechen“, `Train.tsx` „Nein“. `ProfileSheets.tsx`: „Nicht laden“ → „Datei laden …“.
- Test `src/model/a433.test.ts` (7). **Ganzer Lauf 3137 grün** (1468 + 864 + 805), Typprüfung sauber, Probebau gelungen.
- Handbuch Änderungsverzeichnis, LIESMICH (Regeln A433, Lehre 299), Lastenheft F-282, `live_project.py A433 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A433 für Enrico (wenn er Zeit hat)
1. Nur per Tastatur: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Behalten“ → der Rahmen steht wieder auf „Dieses Profil löschen …“.

## Offen
- **Frage:** Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)? Vorschlag Claude: nein. Bis zu Enricos Antwort bleibt es so.
- **Frage (neu):** Nach „Zurücknehmen und alles löschen“ bei den Gewohnheiten bleibt die Bestätigung stehen, bis ES-zen neu geladen wird – entgegen der 2-Sekunden-Regel. Vorschlag Claude: nach 2 s ausblenden, nur „GitHub war gerade nicht erreichbar …“ stehen lassen.
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A433, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **299:** Taucht derselbe Fehler zum dritten Mal an einer neuen Stelle auf (Fokus auf `body`), nicht die Stelle flicken, sondern die Ursache einmal für die ganze App lösen.
