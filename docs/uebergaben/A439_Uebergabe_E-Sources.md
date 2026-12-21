# A439 – Übergabe E-Sources (ES-zen: Bericht zählt gleiche Mittel zusammen, Einnahmen nachtragen per Datei)

Stand: 21.12.2026, Vormittag · Chat A439 · Nächster Chat: **A440 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A440 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A439: gleiche Mittel zusammenzählen, Nachtragen per Datei, Lehren 311–312) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3200 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, die Antwort hinkt bis zu einer Minute nach; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A439 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A440
1. **Zuerst der Bericht für den Arzt:** Hat Enrico nach dem Update die Namen zusammengezählt und die Nachtrags-Datei geladen, und stehen dort 5 Tage Zopiclon (15., 16., 18., 19., 20.12.)? Wenn etwas fehlt, zuerst das. Nennt er Stärke oder Menge, die Datei neu schreiben (gleiche Ids `nachtrag-zopiclon-<Tag>`; hat er sie schon geladen, ändert eine neue Datei mit gleichen Ids nichts – dann in ES-zen ändern).
2. **A439 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A440“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Zuerst neu laden, „Neue Fassung da“ antippen.
   - Mittel umbenennen → Frage „Ist das dasselbe Mittel?“ auf „Medikamente“ und im Berichtsfenster; „Gleiche Mittel zusammenzählen“, „Trennen“; Bericht, Arztansicht.
   - Übernahme-Datei mit Einnahmen laden, zweimal.
   - „Oft genutzt“: ein Mittel bei Bedarf viermal abhaken, „+3“ aufklappen, Einnahmen entfernen.
3. Rückmeldungen von Enrico – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
4. Danach aus „Offen“.
5. Am Ende: Übergabe A440, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A439
- **Online-Lauf zu `272bce2` (A438):** build „success“ 09:24:45 UTC, deploy „success“ 09:25:01 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (auch am Ende noch einmal).
- **A438 online** (Prüfprofil „Prüfung A439“, gelöscht): Abhaken breit dunkel, 390 px dunkel und hell ohne Verrutschen; Fokus nach Anheften, Lösen, „Rückgängig“; graue Knöpfe mit doppelter Kante; Arztansicht ohne Lücken; „Praxis entfernen …“ mit „Behalten“.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container: Datei laden, Frage, Zusammenzählen, Trennen, Berichtsfenster, Arztansicht, PDF – dunkel und hell, 390 und 1160 px, Abhaken auch bei 320 px. Nicht am echten iPhone, nicht mit Enricos echten Einträgen (liegen nur verschlüsselt auf seinen Geräten).

## Gebaut in A439
- **Bericht zählt gleiche Mittel zusammen** (Enrico 10:29): `model/medSame.ts`, `ui/MedSame.tsx`, `meds.same`; `medCount` entfällt.
- **Einnahmen nachtragen per Datei** (Enrico 10:30): `addOnces`, `Once.till`. Datei liegt in „ES-zen Austausch/Nach dem Update laden/2026-12-21_Nachtrag_Zopiclon.json“ – bewusst NICHT in „1 Für ES-zen“: Die alte Fassung hätte sie von selbst geholt, ohne die Einnahmen zu übernehmen.
- **Behoben:** dritte Einnahme bei Bedarf am Tag schob in „Oft genutzt“ alles weg (`NeedTakes`); Fokus nach dem Entfernen einer Einnahme (`toRow`).
- Test `a439.test.ts` (9), a434 angepasst. **Ganzer Lauf 3200 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe (`me-equal`), LIESMICH (Regeln A439, Lehren 311–312), Lastenheft F-282, `live_project.py A439 2026-12-21`.

## Für Enrico
ES-zen neu laden („Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A439 für Enrico (wenn er Zeit hat)
1. Stehen im Bericht 5 Tage Zopiclon, und stimmen auch die anderen umbenannten Mittel (z. B. „Avena Comp“)?
2. „Oft genutzt“: dreimal dasselbe Mittel bei Bedarf abhaken – bleibt alles stehen?

## Offen
- Stärke und Menge der nachgetragenen Zopiclon-Einnahmen (Frage an Enrico): in der Datei steht nur der Name.
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit).
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A439, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, geänderte Dateien darüberlegen, `npx vitest run` (rund 130 s am Stück). Geänderte Dateien danach über `device_commit_files` zurück.

## Lehren
- **311:** Eine Zahl, mit der jemand zum Arzt geht, gegen uneinheitliche Einträge prüfen: umbenannt, mit und ohne Stärke, Komma und Punkt, aus jedem Bereich.
- **312:** Wer das Umbenennen erlaubt, muss klären, was mit den alten Einträgen geschieht – zusammenlegen nur nach einem Ja, aber die Frage kommt von selbst.
