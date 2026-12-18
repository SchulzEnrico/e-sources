# A375 – Übergabe E-Sources (ES-zen: Medikamente, Meine Praxen, kleine Tagesringe)

Stand: 18.12.2026 · Chat A375 · Nächster Chat: **A376 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A376 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A375-Commit prüfen (450 erwartet; 449 zu A374 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Dann **Gast-Modus** (Stufe 5; Spezifikation Doc A352, „Gast-Modus am fremden Gerät ohne Spuren“): erst ein Entscheidungs-Doc an der Seite, dann bauen. Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **449** zum A374-Commit grün (fertig 09:02). „2 Aus ES-zen“ leer. Doc A374 entschieden (Enrico 08:59, M1–M10 wie Vorschlag, M11 neu).

## Gebaut
1. **Medikamente** (Doc A374, M1–M10): `model/meds.ts`, `ui/Meds.tsx`. Eigene Einwilligung (`profile.meds`), Plan mit Art (für die Warnung beim Mischen), Stärke, Menge, Uhrzeiten, Wochentagen oder „bei Bedarf“, seit/bis, Praxis, Vermerk. Seite „Tag“: Abschnitt „Medikamente“ mit „Genommen“/„Zurück“, „nicht abgehakt“ grau mit Satz zum Beipackzettel. „In den Kalender“ (.ics, Wiederholung, Erinnerung beim Termin). Namen aus „Gewohnheiten“ zum Übernehmen. Bericht: Bereich „Medikamente“ (`medikation`, ab Werk aus) als „Aktuelle Medikation“ ganz oben mit „an x von y Tagen abgehakt“. Zurücknehmen löscht nur diesen Bereich, mit Abgleich neues Gist (`wipeMedsAll`). Nie im Ordner.
2. **Meine Praxen und Empfehlungen ohne Zahl** (M10, M11): `profile.praxen`, `profile.rats`, ohne Einwilligung. Empfehlung steht oben auf der Seite „Tag“, solange sie gilt. Medikament: neues „Seit“ + andere Menge = neue Verordnung, alter Plan im Verlauf. Ärztlicher Wert: „Festgelegt von“, „Neue Angabe ab heute“ (`renewArzt`), Verlauf. Andere Praxis mit anderem Inhalt → „Bitte mit beiden Praxen klären“ bis „Geklärt“; der Ring nennt Praxis und Klärung.
3. **Fenster „Ärztliche Empfehlungen“**: oben Sprungknöpfe, dann Medikamente, Meine Praxen, Empfehlungen ohne Zahl, Werte. Unter „Körper“ neuer Knopf „Medikamente und ärztliche Empfehlungen“ (M8).
4. **Kleine Tagesringe** (Enrico 09:04): unter dem Kopf auf allen Seiten Essen, Trinken, Schlaf, Bewegung (Essen ohne Ziel als „Ziel festlegen“); Alkohol und Koffein nur ab 80 % ihrer Grenze (`dayRingsOf`, `HABIT_AT`). Bei Grenzen steht der Wert statt Prozent (kein „noch übrig“).
5. Warnung beim Mischen über `mixUses` (Medikamente nach Art; mit Medikamenten-Einwilligung auch Alkohol unter „Trinken“). Datenschutz, Hilfe (Fenster Medikament, Praxis, Empfehlung ohne Zahl; Themen `day-rings`, `md-take`, `md-rat`, `md-plan`), Handbuch, LIESMICH, Lastenheft, Doc A374 „Gebaut in A375“.

## Selbst entschieden (Enrico kann es ändern)
- Praxen und Empfehlungen ohne Zahl ohne Einwilligung (wie die ärztlichen Werte); nur Plan und Einnahmen brauchen sie.
- Widerspruch gilt, bis „Geklärt“ getippt wird; gleiche Praxis ändert ohne Hinweis.
- Mit Medikamenten-Einwilligung liest die Warnung beim Mischen Alkohol unter „Trinken“, auch ohne Gewohnheiten (steht im Einwilligungstext und im Datenschutz).
- Kleine Ringe auf allen Seiten, auf „Tag“ für den gewählten Tag, sonst heute.

## Geprüft
- Lauf 449 grün. ES-zen: **255 Tests grün** (32 Dateien), neu `meds375.test.ts` (10). Erwartet im ganzen Lauf: 2504. `tsc` sauber, Probebau sauber.
- Tests auf dem Rechner (Linux-VM): `npm i` von `@rollup/rollup-linux-arm64-gnu` und `@esbuild/linux-arm64` in `$HOME/lx`, dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild npx vitest run es-zen`.
- **Nicht im Browser angesehen.** Weiter offen: Ringe/Ärztliche Empfehlungen/PIN aus A374, echte Antwort von Open Food Facts, iPhone, echtes GitHub, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der PDFs. Tabellen (CSV) für Medikamente fehlen noch.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Kopf: kleine Ringe Essen, Trinken, Schlaf, Bewegung; ein Bier mehr → Alkohol erscheint erst ab 80 %.
2. Menü › „Ärztliche Empfehlungen“ › „Ja, Medikamente einrichten“ › „Medikament“ mit zwei Uhrzeiten; zwei Praxen anlegen; Medikament mit anderer Praxis, neuem „Seit“ und anderer Stärke ändern → Verlauf und „Bitte mit beiden Praxen klären“.
3. Seite „Tag“: „Genommen“ und „Zurück“; „In den Kalender“ auf dem iPhone öffnen.
4. Bei einem Wert „Festgelegt von“ wählen und „Neue Angabe ab heute“ (ab morgen sichtbar, am selben Tag nur Korrektur).

## Danach
Gast-Modus (Stufe 5), CSV für Medikamente, Live-Kamera für den Strichcode. Dashboard mit Erkenntnissen wartet auf T1–T9. Stufe 2: Ausnahmesituation muss `ringsOf`, `openOf`, `lineOf` (damit auch die kleinen Ringe) leer lassen.

## Lehren
- **144:** `node_modules` stammen vom Mac; in der Linux-VM fehlen nur die zwei nativen Pakete. Über `NODE_PATH` und `ESBUILD_BINARY_PATH` laufen Tests und Probebau ohne das Repo zu ändern.
- **145:** Neue Bereiche mit Gesundheitsdaten immer: eigenes Profilfeld, `clean…` mit Einwilligung und Löschmarke, `both` in `merge.ts`, aus `outFile` heraus, `keep…Back` in `sync.ts`.
