# A380 – Übergabe E-Sources (ES-zen: Strichcode für alles, Medikamente erkennen)

Stand: 18.12.2026 · Chat A380 · Nächster Chat: **A381 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A381 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A380-Commit prüfen (455 erwartet, **2568 Tests**; 454 zu A379 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Offen: Enricos Antworten im Doc „A380 – ES-zen: Was mir guttut“ (GT1–GT9) – erst danach bauen. Rückmeldung am iPhone zu A379 (Austauschen, ml statt Tasse) und A380 (Prüfliste unten) zuerst. Stufe 2 nur auf Enricos Wunsch, vorher Entscheidungs-Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf **454** zum A379-Commit grün (laut Enrico). „2 Aus ES-zen“ leer. Doc „A379 – ES-zen: Art am Strichcode erkennen, Medikamente erkennen“ (https://claude.ai/artifact/NR4e4hRz5VmGkxUwbUsiox) vollständig beantwortet: SC1–SC6, MD1–MD7 wie Vorschlag (14:18–14:21). Kommentare Enrico: Alkohol erst über 0,5 % vol ist Genussmittel, bis 0,5 % Trinken; Bereich immer von Hand wählbar (auch zum Korrigieren), nicht erkannt → nichts vorgewählt; Knopf „Strichcode“ übergeordnet auf der ersten Ansicht; „intuitiv und übersichtlich“. PDF: `docs/Arbeitspakete/A379_ES-zen_Strichcode_Art_Medikamente.pdf`.

## Gebaut
**Teil A – Art am Strichcode**
1. Knopf **„Strichcode“** oben neben „Synchronisieren“ auf jeder Seite (`ScanBar`, auch als Gast), in Essen/Trinken wie bisher – beide öffnen `ScanAll`.
2. `model/scanArt.ts`: `artOf(off)` (Kategorie von Open Food Facts, sonst Alkohol und ml; über 0,5 % vol → Genussmittel), `artOfFood`, `moveFood`. `openFood.ts` holt dazu `categories_tags` (`cats`), gleiche Abfrage, kein neuer Netzzugriff.
3. Neues Fenster **„Wohin gehört es?“** nach „Bei Open Food Facts nachsehen“ oder „Selbst anlegen“: drei Knöpfe Essen · Trinken · Genussmittel, Vorschlag mit Grund „bitte prüfen“, ohne Erkennung nichts vorgewählt. Genussmittel → „Was ist es?“ (Alkohol, Zigaretten, Vape, Koffein, Cannabis, Etwas anderes). Alkohol → Produkt unter Trinken mit % vol (zählt als Trinkmenge und mit Einwilligung als Alkohol); ohne Gewohnheiten „Unter Trinken anlegen“ oder „Gewohnheiten einrichten“. Andere → Gewohnheits-Kachel mit `code` (nur mit Einwilligung).
4. Gefundenes Produkt: Bereich mit drei Knöpfen korrigierbar (verschieben, Alkohol im Produkt eintragen). Gefundene Gewohnheits-Kachel: „Eintragen“ oder als Produkt anlegen (Code wandert, `dropHabitCode`).
5. EAN mit 4150 (NTIN) → „Das ist ein Arzneimittel (PZN …)“ → Medikamenten-Plan. Nahrungsergänzung laut Open Food Facts → Knopf „Als Nahrungsergänzung in den Medikamenten-Plan“.

**Teil B – Medikamente erkennen**
6. `model/medLabel.ts`: `cleanPzn` (Prüfziffer, PZN-7), `pznFromCode` (DataMatrix PPN/GS1, Code 39), `pznOfEan`, `readMedLabel` (Name, Stärke, Form, Wirkstoff, Hersteller, PZN, „Wofür“ wörtlich aus Abschnitt 1 bzw. „Anwendungsgebiete“, Homöopathie-Satz ohne Indikation), `AMICE_URL` (https://portal.bfarm.de/amguifree/), `ASK_THERE`.
7. `meds.ts`: Arten **Nahrungsergänzung** (`erg`), **Homöopathisch** (`homoe`) – in `NOT_MIXED`, nie in `mixUses`. `MedInfo` am Mittel: `fuer {text, src}`, `wirk`, `form`, `pzn`, `herst`, `code`; `cleanMeds` prüft sie. **`MED_CONSENT` 2** (neue Felder) – Plan bleibt, das Ja wird einmal neu erfragt.
8. Fenster „Medikament“: oben „Packung oder Beipackzettel fotografieren“, „Bild wählen“, „Strichcode lesen“ (Nahrungsergänzung → Name von Open Food Facts; NTIN → PZN). Übernommenes mit „bitte prüfen“. Feld „Wofür“ mit Quelle (Packung, Beipackzettel, Praxis, eigene Angabe) und festem Satz „ES-zen erklärt nicht selbst … Praxis oder Apotheke“. „Mehr zum Mittel“: Wirkstoff, Form, Hersteller, PZN (Prüfziffer) und „Beim BfArM nachsehen“ (kopiert PZN, öffnet AMIce). `MedNew` für den Weg vom Strichcode (ohne Einwilligung erst die Einwilligung).
9. „Wofür“ im Bericht/Arzttermin („Aktuelle Medikation“) und als Spalten in der Medikamenten-Tabelle (dazu Wirkstoff, Form, PZN) – wie bisher nur angetippt.
10. Hilfe (Orte „Wohin gehört es?“, „Medikamente einrichten“; Themen top-code, code-art, art-go, code-med, med-photo, med-code, med-fuer, med-bfarm), Datenschutz (BfArM), Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regeln), Lastenheft F-282.

## Neuer Wunsch (nicht gebaut)
Enrico 14:34: „eintragen können, wofür sie sind und wobei sie helfen … danach suchen können, wenn es uns schlecht geht … Lesson Learned, was einem selbst guttut“. → Doc **„A380 – ES-zen: Was mir guttut (eigene Erfahrung mit Mitteln)“** https://claude.ai/artifact/Danx3FREAWLYfZsiWvaio5, PDF `docs/Arbeitspakete/A380_ES-zen_Was_mir_guttut.pdf`. GT1–GT9 offen (Vorschlag: Sammlung „Was mir guttut“ im Fenster „Wenn es zu viel wird“, eigene Erfahrungen mit Datum, abhängig machende Mittel nie oben und immer mit „Nur so, wie es verordnet ist“).

## Selbst entschieden (Enrico kann es ändern)
- Genussmittel-Alkohol bleibt ein Produkt unter Trinken (so zählt es doppelt richtig: Trinkmenge und Alkohol), keine eigene Alkohol-Kachel unter Gewohnheiten.
- „Was ist es?“ bietet nur Alkohol, Zigaretten, Vape, Koffein, Cannabis, Etwas anderes – Medikamente laufen über den Medikamenten-Plan.
- Die Einwilligung für Medikamente wird wegen „Wofür“ neu erfragt (Regel wie bei den Gewohnheiten).
- AMIce lässt sich nicht mit der PZN direkt aufrufen: Der Knopf kopiert die PZN und öffnet die Suche.

## Geprüft
- ES-zen: **319 Tests grün** (37 Dateien), neu `a380.test.ts` (20). Erwartet im ganzen Lauf: **2568**. `tsc` sauber, Probebau sauber (App 895 KB, gepackt 301 KB).
- Eingebauter Browser (Entwicklungs-Server, Profil „Test“): Knopf „Strichcode“ neben „Synchronisieren“; 4150037528643 → „Arzneimittel (PZN 03752864)“; unbekannter Code → „Selbst anlegen“ → „Wohin gehört es?“ ohne Vorwahl; Genussmittel › Zigaretten ohne Einwilligung → „Gewohnheiten einrichten“; Esc schließt, Fokus zurück auf „Strichcode“.
- Tests in der Linux-VM wie A379: `$HOME/lx` mit `@esbuild/linux-arm64@0.25.12` und `@rollup/rollup-linux-arm64-gnu@4.68.8`, `NODE_PATH` und `ESBUILD_BINARY_PATH`; Tests lesen Quelltext mit `?raw`.
- **Nicht geprüft:** echte Antwort von Open Food Facts mit Kategorien (Bier, Energy-Drink, Supplement); Foto eines echten Beipackzettels (Texterkennung); Live-Kamera im Fenster „Medikament“; „Beim BfArM nachsehen“ auf iPhone (Zwischenablage); neue Einwilligung Medikamente mit Abgleich; alles aus A379 „Nicht geprüft“ (Austauschen und ml statt Tasse am iPhone usw.).

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Oben neben „Synchronisieren“: „Strichcode“ → eine Bierdose lesen → „Bei Open Food Facts nachsehen“ → „Wohin gehört es?“ zeigt Genussmittel vorgewählt mit Grund (z. B. 5 % vol).
2. Alkoholfreies Bier → Vorschlag Trinken. Joghurt → Essen. Etwas Unbekanntes → nichts vorgewählt.
3. Ein angelegtes Produkt erneut lesen → drei Knöpfe darunter → anderen Bereich wählen → „Nach … verschieben“ → Kachel steht im neuen Bereich.
4. Zigarettenschachtel (mit eingerichteten Gewohnheiten) → Genussmittel › Zigaretten → Name → Kachel unter Gewohnheiten; erneut lesen → „Eintragen“.
5. Ärztliche Empfehlungen › Medikamente: einmal neu „Ja“ (dein Plan ist noch da).
6. Medikament › „Packung oder Beipackzettel fotografieren“ → Name, Stärke, Wofür … markiert „bitte prüfen“.
7. „Mehr zum Mittel“ › PZN eintragen › „Beim BfArM nachsehen“ → AMIce öffnet, PZN einfügen.
8. Vitamin-D-Dose über „Strichcode lesen“ → Name kommt, Art Nahrungsergänzung.
9. Bericht mit Medikamenten → „Wofür (laut Packung): …“ steht in „Aktuelle Medikation“.

## Danach
Antworten GT1–GT9 (Doc A380), Rückmeldung zu den Prüflisten A379/A380. Möglich: Stufe 2 (vorher Doc), Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen wartet auf T1–T9.

## Lehren
- **157:** Eine Art (Essen, Trinken, Genussmittel) nie speichern, sondern aus dem Produkt ableiten (`artOfFood`) – so gibt es nur eine Wahrheit, und Korrigieren heißt Verschieben.
- **158:** Test-Strichcodes immer mit gültiger Prüfziffer bauen – sonst prüft der Test die Eingabeprüfung statt der Funktion.
