# A428 – Übergabe E-Sources (ES-zen: A427 online geprüft, Schlaf unter „Arbeit und Erholung“, Fokus nach Einwilligungen)

Stand: 20.12.2026, Abend · Chat A428 · Nächster Chat: **A429 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A429 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A428: `focusSoon`, Schlaf `area: 'arbeit'`, Lehre 294) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3119 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; der Lauf braucht gut 2 Minuten, bis dahin `in_progress`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A428 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A429
1. **A428 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A429“, danach löschen, dunkel, breit und 390 px, per Tastatur): Körper › „Medikamente und ärztliche Empfehlungen“ › „Ja, Medikamente einrichten“ → Fokus auf der Überschrift „Medikamente“, „Eingerichtet“ 2 s am Ort; Gewohnheiten › „Ja, ich bin einverstanden“ → Fokus auf „Einstellen“; Menü › Fragebögen › „Ja, einverstanden“ → Fokus auf „Zum Einstieg“ (nur ansehen, keinen Bogen ausfüllen); Schlaf anheften → in „Oft genutzt“ grauer Streifen und „Arbeit und Erholung“. Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (Doc A424b ist auf Stand A427/A428 gebracht).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A429, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A428
- **Online-Lauf zu `30de280` (A427):** build „success“ 18:36:14 UTC, deploy „success“ 18:36:32 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer. Doc A424b ohne Kommentare.
- **A427 online** (Prüfprofil „Prüfung A428“, danach gelöscht, dunkel, 1024 und 390 px, Tastatur): kein Reiter (`.often-tab` 0), keine Überbreite in 390 px ✓; Knopf „Oft genutzt“ oben auf „Eintragen“, Enter öffnet, Fenster beginnt an der Unterkante des Kopfs (81 px, nach Scrollen 62 px – der Kopf wird kleiner, das Fenster folgt), X frei (`elementFromPoint`), Esc → Fokus auf dem Knopf ✓; Alt/⌥+O nach Scrollen und auf „Training“ (Esc → Fokus zurück aufs Seiten-Rad) ✓; Herzfrequenz Shift+F10 → Kachel-Menü mit Eintragen, Anheften, „Werte auswählen“, Anheften setzt Stecknadel, Esc → Fokus auf der Kachel ✓; Gewicht Rechtsklick → „Eintragen“ öffnet das Gewicht-Fenster, Esc → Fokus auf der Kachel ✓; Schlaf Shift+F10 ohne „Werte auswählen“ ✓; Pantoprazol (Plan) abgehakt, Zeile „aus dem Plan“ → Fokus auf „Genommen …“, Esc → zurück auf die Zeile ✓.
- **Befunde (behoben):** (1) Schlaf stand in „Oft genutzt“ unter „Befinden“ (violetter Streifen), seine Kachel aber unter „Arbeit und Erholung“. (2) Nach „Ja, Medikamente einrichten“ lag der Fokus auf `body` (gleicher Fehler bei Gewohnheiten und Fragebögen im Code).

## Gebaut in A428
- `model/often.ts`: `t:schlaf` mit `area: 'arbeit'`.
- `ui/focusSoon.ts` (neu): `focusSoon(sel)` setzt den Fokus nach dem nächsten Bild auf ein Ziel der neuen Ansicht; ohne Ziel nur von `body` auf die Fensterüberschrift. Genutzt in `Meds.tsx` (mit „Eingerichtet“ am Ort), `Habits.tsx`, `Mind.tsx` (`h3[data-mind-start]`).
- **Aus „Offen“ geprüft:** „Änderungen übernehmen“ – alle Kachel-Fenster nehmen `ApplyChanges`; ohne Knopf speichern nur „Körperwerte einstellen“ und „Hinweise einstellen“ sofort (Einstellungen, keine Kachel-Angaben) – Frage an Enrico.
- Doc A424b (https://claude.ai/artifact/7RyPmcBYER8Bs9krF8Jqat) auf Stand A427 gebracht (O2 „Knopf statt Reiter“ mit Enricos Satz von 19:26, „Reiter-Fenster“ → Fenster „Oft genutzt“), PDF `docs/Arbeitspakete/A424b_ES-zen_Oft_genutzt.pdf` neu.
- Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH (Regeln A428, Lehre 294), Lastenheft F-282, `live_project.py A428 2026-12-20`.
- Test `src/model/a428.test.ts` (3). **Ganzer Lauf 3119 grün** (1458 + 859 + 802), Typprüfung sauber, Probebau gelungen; E-Sources-Tests zu den Projektdaten nach `live_project.py` grün (91).

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A428 für Enrico (wenn er Zeit hat)
1. „Oft genutzt“: Schlaf (falls angeheftet) steht jetzt unter „Arbeit und Erholung“ mit grauem Streifen.
2. Neues Profil oder nach „Einwilligung zurücknehmen“: „Ja, Medikamente einrichten“ – danach steht „Eingerichtet“ kurz am Ort, die Tastatur ist gleich im Bereich Medikamente.

## Offen
- Frage: Sollen auch „Körperwerte einstellen“ und „Hinweise einstellen“ einen Knopf „Änderungen übernehmen“ bekommen (heute speichern sie sofort wie Schalter)?
- Ob der Knopf „Oft genutzt“ auch auf den Seiten Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O) – auf Enricos Rückmeldung.
- Kopf ist bei offenem Fenster sichtbar, aber nicht bedienbar (Fenster ist modal) – falls Enrico ihn bedienen will, Fenster nicht-modal bauen (Fokusfalle selbst).
- Eigene Produkte geräteweit (Frage); „Nährwerte berechnen“ ohne Ringe volle Spaltenbreite – mit Enrico ansehen.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A428, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **294:** Wer einen Knopf baut, der die eigene Ansicht austauscht (Einwilligung, „Weiter“), prüft den Fokus danach im Browser – der Knopf verschwindet mit der alten Ansicht, der Fokus fällt sonst auf `body` (wie Lehre 287 für Zeilen). Baustein: `focusSoon`.
