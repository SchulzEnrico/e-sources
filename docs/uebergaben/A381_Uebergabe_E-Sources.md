# A381 – Übergabe E-Sources (ES-zen: Was mir guttut)

Stand: 18.12.2026 · Chat A381 · Nächster Chat: **A382 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A382 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A381-Commit prüfen (456 erwartet, **2588 Tests**; 455 zu A380 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Rückmeldung am iPhone zu den Prüflisten A379, A380 und A381 zuerst. Stufe 2 nur auf Enricos Wunsch, vorher Entscheidungs-Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf **455** zum A380-Commit grün (alle Schritte inkl. `npm test` und ES-zen; Protokoll mit der Testzahl ohne Anmeldung nicht lesbar). „2 Aus ES-zen“ leer, kein Ordner „Feedback“. Doc „A380 – ES-zen: Was mir guttut“ (https://claude.ai/artifact/Danx3FREAWLYfZsiWvaio5) zunächst unbeantwortet; dann Kommentare Enrico: 14:56 „wir nehmen 3“ (E3) → GT1; 14:57 „Baue es so, dass es wirklich hilfreich ist und funktioniert“ (an der Fragentabelle) → GT2–GT8 wie Vorschlag, GT9 „jetzt bauen“; Chat 14:57 „dann leg los“; 14:58 „es könnte auch immer was zu Essen, ein Getränk, oder auch eine Aktivität, oder schlafen usw. sein“. PDF neu: `docs/Arbeitspakete/A380_ES-zen_Was_mir_guttut.pdf`.

## Gebaut
1. `model/good.ts`: Sammlung **„Was mir guttut“** ohne Mittel in `profile.good` (`items`, `exps`), Arten Essen, Getränk, Bewegung und Aktivität, Schlaf und Ruhe, Menschen, Spielregel oder Satz, Etwas anderes; Stichworte (Vorschläge `TAG_SUGGEST` + eigene, `cleanTags`), Erfahrungen mit Datum (`Exp`: Tag, Text, freiwillig `help` „hat geholfen“/„eher nicht“). Suche `findGood` (alle Wörter, `fold`, Stichwort genau), feste Reihenfolge `allHits`: ohne Mittel › Nahrungsergänzung/Homöopathisch › Medikamente › `RISKY` (benzo, opi, kombi) immer zuletzt mit `RISKY_NOTE`; innerhalb zuletzt Erlebtes zuerst, „hat geholfen“ ändert nichts (GT6). `mergeGood`, `cleanGood`.
2. `meds.ts`: `Med.tags`, `MedArea.exps` (Erfahrungen mit Mitteln gehören zur Einwilligung, GT7), `cleanTags`, `cleanExps`, `wipeMeds` und `mergeMeds` nehmen sie mit. **`MED_CONSENT` 3** – das Ja wird noch einmal erfragt, der Plan bleibt. Einwilligungstext ergänzt.
3. `ui/Good.tsx`: `GoodFind` im Fenster **„Wenn es zu viel wird“** unter Nummern und Halteplan (GT2, GT8) mit Suchfeld, Stichwort-Knöpfen, Treffern (nur eigene Worte mit Datum; bei Mitteln Name, Stärke, „Wofür“ mit Quelle; nie Menge oder Uhrzeit, GT3) und „Sammlung öffnen“; `GoodSheet` (Menü › „Was mir guttut“, Liste, „Etwas, das mir guttut“, Abschnitt „Mittel“ mit Mitteln aus dem Plan bzw. „Medikamente einrichten“); `GoodForm` (Art, Name, eigene Kacheln bei Essen/Getränk/Bewegung antippbar, Stichworte, Erfahrungen, Entfernen mit Rückgängig am Ort); `ExpPart` (Erfahrungen ändern, löschen mit Rückgängig, Meldungen ≤ 2 s); `MedGood` im Fenster „Medikament“ („Meine Erfahrung (freiwillig)“, aufklappbar, Satz bei abhängig machenden Mitteln).
4. Eingebunden: `App.tsx` (`open.kind 'good'`, zurück zu Menü oder Hilfe), Menü-Knopf „Was mir guttut“, `HelpSheet` (`onGood`), `MedForm` (Stichworte werden beim Speichern des Plans frisch übernommen), `merge.ts` (`s/good`), `data.ts` (`good` im Profil), `folderData.ts` (`good` nie im Ordner).
5. **Geteilte Kachel in den eigenen Pool** (Enrico 15:09, Foto vom iPhone: Link in Safari ohne Profil, „Als Gast übernehmen“ reicht nicht – „In eigenen Kachelpool aufnehmen“): Safari und die App vom Home-Bildschirm haben getrennte Speicher. `ReceiveSheet` ohne Profil: Knopf **„In meinen Kachelpool übernehmen“** kopiert den Link mit Meldung am Ort; Menü › **„Geteilte Kachel einfügen“** liest die Zwischenablage (`codeFromText` in `share.ts`), sonst Feld zum Einfügen, und öffnet die gewohnte Vorschau. Hilfe rc-app, mn-paste.
6. Behoben: Textfelder in `.field` hatten keine Stilregel (auch „Wofür“ aus A380 war schmal) – jetzt volle Breite wie Eingabefelder.
7. Hilfe (Orte „Was mir guttut“, „Etwas, das mir guttut“, „Meine Erfahrung mit einem Mittel“; Themen gt-find, gt-add, gt-tags, gt-exp, gt-med, mn-good; „Wenn es zu viel wird“ ergänzt), Datenschutz, Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regel), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- Spielregeln aus den Workbooks erscheinen nicht von selbst in der Suche (die Workbooks können per PIN gesperrt sein); eigene Sätze legt man als Art „Spielregel oder Satz“ an.
- Mittel erscheinen in der Suche erst mit eigenem Stichwort oder eigener Erfahrung – „Wofür laut Packung“ allein macht keinen Treffer.
- Ein beendetes Mittel bleibt mit seiner Erfahrung in der Sammlung (die Erfahrung bleibt wertvoll).
- Im Bericht steht „Was mir guttut“ noch nicht (Doc: nur angetippt) – nicht gebaut, bei Bedarf nachziehen.

## Geprüft
- ES-zen: **339 Tests grün** (38 Dateien), neu `a381.test.ts` (20); `a380.test.ts` prüft nun `MED_CONSENT ≥ 2`. Erwartet im ganzen Lauf: **2588**. `tsc` sauber, Probebau sauber (App 919 KB, gepackt 308 KB).
- Eingebauter Browser (Entwicklungs-Server, Profil „Test“): Menü › „Was mir guttut“ › Kamillentee (Getränk, Stichworte Schlaf + eigenes „Abends“) › Erfahrung mit „hat geholfen“; „Wenn es zu viel wird“: Nummern oben, Stichwort „Abends“ findet, Wortsuche „eingeschlafen“ findet, „xyz“ → Hinweis; Medikamente neu eingewilligt, Zopiclon (Schlaf- und Beruhigungsmittel) mit Stichwort Schlaf und Erfahrung → Treffer bei „Schlaf“: Kamillentee zuerst, Zopiclon zuletzt mit festem Satz; Stichworte blieben nach „Speichern“ des Plans; Tab von Textfeld zu „hat geholfen“; Esc schließt, Fokus zurück auf „Menü“. Menü › „Geteilte Kachel einfügen“: Zwischenablage im eingebauten Browser nicht lesbar → Feld erscheint, falscher Link → Meldung am Ort. Testdaten liegen im Profil „Test“ auf localhost.
- Tests in der Linux-VM wie A380: `$HOME/lx` mit `@esbuild/linux-arm64@0.25.12` und `@rollup/rollup-linux-arm64-gnu@4.68.8`, `NODE_PATH` und `ESBUILD_BINARY_PATH`; Tests lesen Quelltext mit `?raw`.
- **Nicht geprüft:** echter Weg Safari → App mit einem geteilten Link (Zwischenablage am iPhone fragt „Einsetzen“), iPhone (Tastatur, Platz, Stichwort-Knöpfe), Abgleich zweier Geräte mit „Was mir guttut“ echt (nur Test), alles aus A379/A380 „Nicht geprüft“.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Menü › **„Was mir guttut“** › „Etwas, das mir guttut“ › z. B. Getränk „Kamillentee“ (oder eine Kachel antippen) › Stichwort „Schlaf“ › Speichern › Erfahrung mit Datum schreiben.
2. Noch etwas anderes anlegen: Bewegung (Spaziergang), Schlaf und Ruhe, ein Mensch, ein Satz.
3. Menü › „Wenn es zu viel wird“: Nummern oben, darunter „Was mir guttut“ – Stichwort antippen, ein Wort suchen.
4. Ärztliche Empfehlungen › Medikamente: einmal neu „Ja“ (dein Plan ist noch da).
5. Ein Mittel öffnen › „Meine Erfahrung (freiwillig)“ › Stichwort und Erfahrung › Speichern – die Stichworte bleiben.
6. In „Wenn es zu viel wird“ erscheint das Mittel nach allem ohne Mittel; ein Schlaf- oder Beruhigungsmittel immer zuletzt mit „Nur so, wie es verordnet ist …“.
7. Erfahrung löschen → „Rückgängig“ direkt darunter.
8. Am zweiten Gerät nach dem Abgleich: Sammlung und Erfahrungen sind da.
9. Geteilten Link in Safari öffnen (dort kein Profil) › „In meinen Kachelpool übernehmen“ › ES-zen vom Home-Bildschirm › Menü › „Geteilte Kachel einfügen“ › „Einsetzen“ erlauben › Vorschau › „Übernehmen“ → Kachel steht in deinem Pool.

## Danach
Rückmeldung zu den Prüflisten A379/A380/A381. Möglich: „Was mir guttut“ im Bericht (nur angetippt), Stufe 2 (vorher Doc), Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen wartet auf T1–T9.

## Lehren
- **159:** Was direkt gespeichert wird (Stichworte am Mittel), muss ein Formular mit eigenem „Speichern“ frisch aus dem Profil übernehmen – sonst überschreibt der alte Stand im Formular die neue Angabe.
- **160:** Neue Bausteine im Browser ansehen, nicht nur testen: Der Test fand die fehlende Stilregel für Textfelder nicht, der Blick auf das Fenster schon.
