# A444 – Übergabe E-Sources (ES-zen geprüft, keine Silbentrennung auf den Formular-Blättern)

Stand: 21.12.2026, 14:05 Uhr · Chat A444 · Nächster Chat: **A445 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A445 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 322–323) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3242 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten, Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A444 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach auch die eigenen Prüf-Produkte.

## Auftrag A445
1. **Rückmeldungen von Enrico zuerst.** Er hat den Bericht am 21.12. vor dem Arzttermin gedruckt; ob die Zahlen stimmten, hat er nicht gesagt.
2. **A444 online prüfen:** ES-zen „Frühere Einträge anpassen“ (zwei Antworten, „Wird angepasst“, dunkel und hell, 390 px, Tastatur) und in E-Sources die Formular-Blätter (Stakeholder, Risiken, Abnahme, Ziele, Steckbrief, Arbeitspaket), breit und am iPhone, im Pad und in schmalen Fenstern.
3. **Rest der Silbentrennung: der Projektbericht als PDF** (`web/src/workspace/gpmReport.ts`): `hyphens: auto` in der Tabellenregel (Zeile 470) entfernen, `headMin`/`bodyMin` rechnen noch mit einem an der Silbe geteilten Wort (0,55) – auf ganze Wörter umstellen; `esFit` in `KEEP_SCRIPT` lässt Wörter bis 2,05 Breiten zu – auf ganze Wörter. Danach alle Seiten als PDF ansehen; mehr Teiltabellen als bisher sind möglich.
4. **In E-Sources nicht geprüft oder offen:**
   - Steckbrief: Bei einzeiligen Feldern ist die letzte Ziffer leicht angeschnitten („40.290“, im Testbrowser 6 Punkte zu schmal, war schon vor A444 so; `.paper__unit .paper__in` mit `field-sizing: content`). `flex: 1 1 auto` und `content-box` halfen nicht.
   - iPhone: „Lenkungsausschuss“ im Steckbrief ragt 20 Punkte in die Nachbarspalte (`.paper__grid--rows`, 30 % Breite).
   - Stakeholder (−113 px) und Risiken (−267 px) passen bei 1440 px Fensterbreite auch mit kleinster Schrift nicht ganz und rollen seitlich. V134 wollte „passt in die Breite“ – möglich wäre ein Tabellenkopf ohne Großbuchstaben.
   - Entscheidungs-Matrix (`PaperDocs.tsx`): Baustein eingebunden, aber nicht mit Daten angesehen (das Beispielprojekt hat keine Entscheidung). Formulare im Pad ebenfalls nicht.
5. Danach aus „Offen“.
6. Am Ende: Übergabe A445, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A444
- **Online-Lauf 530 zu `2efad33` (A443):** build „success“ 12:31:38 UTC, deploy „success“ 12:31:54 UTC, Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ und Briefkasten leer.
- **A443 online** (Prüfprofil „Prüfung A444“, gelöscht samt Prüf-Produkt): Frage zum Kaffee per Tastatur mit beiden Antworten, „Stand davor zurückholen“, „Alles angepasst“; hell bei 390 px alle Medikamenten-Kacheln 161 × 76 mit gleicher Schrift, Name im Kopf „Prüfung“; Überblick: Zopiclon an 5 von 30 Tagen, Zinkorot und Lasea je einmal – mit Prüfdaten, nicht mit Enricos eigenen.

## Gebaut in A444
- **ES-zen, behoben:** Wer bei „Kaffee mit Oatly“ die Antwort aus der Liste wählte und dann wie beschrieben „Anpassen“ antippte, schaltete die Zeile wieder aus. Jetzt zwei Antworten zum Antippen. Eingeschaltet heißt der Knopf „Wird angepasst“. Bleibt eine Stärke stehen, sagt die Zeile das (`Row.keeps`). Im Testbrowser 320, 390 und 1160 px: nichts verrutscht.
- **E-Sources, Formular-Blätter ohne Silbentrennung:** `web/src/components/sheetFit.ts` (`planCols`, `fitTable`, `useSheetFit`), eingebunden in `ProjectForms`, `ProjectSheet`, `PaperDocs`. Gemessen an 44 Formularen des Beispielprojekts: geteilte Wörter 767 → 0, zu breite Wörter in Feldern 1990 → 0 (vorher 390 und 1440 px, nachher dieselben Breiten).
- Schmaler Blattrand am iPhone, Titel der Arbeitspaketbeschreibung passt, letzte Zeile in mitwachsenden Feldern nicht mehr angeschnitten, „Medien“ bricht nicht mehr um.
- `web/praesentation/src` bleibt unverändert: eigene Kopie, Änderungen kommen dort nur auf Zuruf hin (`web/praesentation/LIESMICH.md`).
- Tests `a444.test.ts` (2), `sheetFit.test.ts` (5).

## Für Enrico
**Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A444 für Enrico (wenn er Zeit hat)
1. „Frühere Einträge anpassen“: Lässt sich beim Kaffee die Antwort direkt antippen?
2. E-Sources, Stakeholder oder Risiken öffnen: Sind alle Wörter ganz, und ist die Schrift noch groß genug?

## Offen
- Fragen an Enrico: beim Umbenennen einer Kachel gleich anbieten, die früheren Einträge mitzunehmen? Bericht zusätzlich mit „an … Tagen mehrmals“? Kacheln unter „Medikamente“ nur noch mit Streifen links?
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile.
- Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel – nur auf Enricos Wunsch.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so. „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit (Fragen).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A444, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
- Testlauf im Container (Repo klonen, `npm ci` in `web`, `npx vitest run`), Dateien über `device_commit_files` zurück.
- **Alle Formulare messen:** im Container eine Seite, die `ProjectForms` mit `addSampleProject` zeigt (Formular über `localStorage` `esource.formChapter.v1`, `?lang=de`), dann jedes Wort mit `Range.getClientRects` und Feldinhalte mit `measureText`. Nie einchecken. Der Testbrowser schreibt Daten englisch und nimmt breitere Schriften als der Mac.

## Lehren
- **322:** Einen Hinweistext beim Prüfen Wort für Wort befolgen.
- **323:** Silbentrennung nie einfach abschalten, solange `overflow-wrap: anywhere` gilt – erst die Spalten am längsten Wort messen.
