# A426 – Übergabe E-Sources (ES-zen: „Oft genutzt“ online geprüft und nachgebessert, Stecknadel auf Körper und Arbeit)

Stand: 20.12.2026, Abend · Chat A426 · Nächster Chat: **A427 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A427 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A426: `savedTo` für jedes Fenster aus „Oft genutzt“, `back`, `oftenFrom`, `PinMark` an `BodyTiles`/`WorkTiles`, Lehre 292) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3110 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A426 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A427
1. **A426 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A427“, danach löschen, dunkel, breit und 390 px, per Tastatur): Gewicht aus „Oft genutzt“ eintragen → „Eingetragen“ an der Kachel, Fokus darauf; Kachel öffnen und mit Esc schließen → Fokus auf der Kachel; Zeile „aus dem Plan“ antippen, Esc → Fokus zurück auf der Zeile; Stecknadel auf Körper-Kacheln (Gewicht, Herzfrequenz) und Arbeit (Arbeitszeit, Schlaf) nach dem Anheften; „Wieder zeigen“ liest den Namen vor. Fehler gleich beheben.
2. Rückmeldungen von Enrico bearbeiten (A424b O1–O12 nach Vorschlag gebaut; Festlegungen aus A425 siehe Übergabe A425 – bei Widerspruch anpassen).
3. Danach aus „Offen“.
4. Am Ende: Übergabe A427, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A426
- **Online-Lauf zu `4de6037` (A425):** build „success“ 17:49:50 UTC, deploy „success“ 17:50:22 UTC; Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (Anfang und Ende).
- **„Oft genutzt“ online** (Prüfprofil „Prüfung A426“, danach gelöscht, dunkel, 1024 und 390 px, Tastatur): Reiter auf Eintragen, Training, Überblick, Workbooks, überdeckt nichts (auch 390 px, Fenster dort volle Breite ohne Überstand) ✓; Alt/⌥+O öffnet, Esc schließt, Fokus auf dem Reiter ✓; Anheften über Stecknadel, „Weitere Kacheln anheften“, Kachel-Menü (Rechtsklick) und „Kacheln ordnen“ (Knopf gedrückt) ✓, Stecknadel auf Brot/Ei/Zopiclon ✓; Lösen → Fokus „Angeheftet“, „gelöst“ mit Rückgängig ✓; Pfeil runter am Griff (Wasser | Brot | Gehen) ✓; „Hier nicht zeigen“ mit Rückgängig, „Hier nicht gezeigt“ › „Wieder zeigen“ ✓; Schnelleintrag Wasser: nach 0,7 s wieder im Reiter, „Eingetragen“ 2 s, Fokus auf der Kachel ✓, ebenso Magnesium und Zopiclon (Etwas genommen) ✓; Zopiclon (Schlafmittel) nicht von selbst, angeheftet dunkelrote Kachel mit rotem Rahmen ✓; Pantoprazol (Plan) nicht von selbst, Plan oben mit „Genommen 18:56“, Zeile „Medikamente · aus dem Plan · geplant 08:00“ im Tagesablauf, Antippen öffnet den Reiter ✓; „Nährwerte berechnen“ unter Eintragen › Essen öffnet den Rechner ohne „Zurück“ ✓; Liste „Ei“: Ei, Rührei, Eintopf, Eis, Eisbergsalat, BLS Hühnerei roh … – keine Feige/Grießbrei/Heidelbeeren ✓.
- **Befunde, behoben:** Gewicht aus dem Reiter meldete kein „Eingetragen“ (`WeightSheet` rief nur `onClose`); Schließen ohne Eintrag ließ den Fokus auf dem X; aus der Zeile „aus dem Plan“ geöffnet ging der Fokus danach auf den Reiter statt auf die Zeile; „Wieder zeigen“ ohne Namen; Überschrift „Medikamente“ im Fenster h4 unter h2; „Antippen hakt wieder ab“ missverständlich → „nimmt den Haken zurück“ (auch Hilfe `md-take`).

## Gebaut in A426
- Fixes oben in `App.tsx` (`close` mit `back`, `oftenFrom`, `WeightSheet onSaved`), `ui/Often.tsx` (`back`, Label „wieder zeigen“), `ui/WeightSheet.tsx`, `ui/Meds.tsx`, `zen.css` (`.medday h3`), `model/guide.ts`.
- **Aus „Offen“:** Stecknadel auch auf Körper- (`BodyTiles`, `v:<Art>`) und Arbeits-Kacheln (`WorkTiles`, `w:arbeit`, `t:schlaf`).
- Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH (Regel A426, Lehre 292), Lastenheft F-282, `live_project.py A426 2026-12-20`.
- Test `src/model/a426.test.ts` (5). **Ganzer Lauf 3110 grün** (1459 + 870 + 781), Typprüfung sauber, Probebau gelungen.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A426 für Enrico (wenn er Zeit hat)
1. Reiter „Oft genutzt“: Gewicht antippen, eintragen – du landest wieder im Reiter, an der Kachel steht kurz „Eingetragen“.
2. Eine Kachel im Reiter öffnen und ohne Eintrag schließen – du stehst wieder an dieser Kachel.
3. Körper oder Arbeitszeit anheften – die Kachel auf der Seite trägt danach die kleine Stecknadel.

## Offen
- Weitere Knopfreihen ansehen (`.fedask div`, `.invite div` bleiben bewusst); eigene Produkte geräteweit (Frage); „Änderungen übernehmen“ für alle übrigen Kacheln und Trainingspläne (Enrico 20.12. 07:21, siehe LIESMICH A408/A409 – Rest prüfen); Körper- und Arbeits-Kacheln haben kein Kachel-Menü (Anheften dort nur im Reiter).
- „Nährwerte berechnen“ ohne Ringe nimmt die ganze Spaltenbreite – mit Enrico ansehen, ob das so bleiben soll (Regel „in einer Flucht“ ist erfüllt, weil in der schmalen Spalte nur eine Ringspalte Platz hat).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A426, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **292:** Wer ein Fenster an einen neuen Rückweg hängt (hier „Oft genutzt“), prüft jedes Fenster, das dorthin öffnet, einzeln im Browser – eines (Gewicht) rief nur `onClose` und meldete nichts.
