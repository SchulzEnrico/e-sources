# ES-zen – Ernährung und mentale Balance

Eigene App im E-Sources-Repo (Lastenheft F-282, Doc „A352 – ES-zen … Spezifikation“). Stufe 1 gebaut in A353; in A355 dazu Workbooks (aus Stufe 3) sowie Überblick und Exporte (Stufe 4). In A356 der verschlüsselte Abgleich (aus Stufe 5). In A357 Nährwerte für den Pool und der Knopf „Synchronisieren“. Offen: Stufe 2 (Ziele mit Schutzregeln).

- **Online:** https://schulzenrico.github.io/e-sources/es-zen/ (gebaut von `../es-zen.sh`, Schritt „ES-zen (eigene App)“ im Lauf)
- **Beim Entwickeln:** läuft mit `npm run dev` von E-Sources unter http://localhost:2910/es-zen/ – oder allein mit `npx vite es-zen` unter http://localhost:2912/
- **Speicher:** `esource.zen.v1` (Profile, Einträge, eigene Produkte), `esource.zen.draft.v1` (angefangene Notizen), `esource.zen.sync.v1` (Verbindung zum Gist je Profil: Schlüssel, abgeleiteter Schlüssel, Prüfsummen – nie in der Sicherungsdatei), `esource.zen.sync.backup` (Stand vor dem letzten Zusammenführen), `esource.zen.guide.v1` (Rundgang angeboten). Getrennt von E-Sources.
- **Aus `web/src`** kommen nur: `Icon`, `voice.ts` (Einsprechen), `fileOut.ts` (Datei sichern), `KennPick` (Avatar), `look.ts`/`profile.ts` (Farben), Schriften. Seit A372 kommt davon nur mit, was ES-zen nutzt (App 732 KB, gepackt 248 KB statt 2.130 KB und 719 KB): `germanOnly()` in `vite.config.ts` lässt die englische Überlagerung am Ende von `terms.ts` weg (ES-zen ist nur deutsch), und `moduleSideEffects` erlaubt, ungenutzte Teile aus `web/src` ganz wegzulassen. Ändert sich der englische Block in `terms.ts`, bricht das Bauen mit einem Hinweis ab. Was ES-zen aus `web/src` holt, darf nicht auf einen Seiteneffekt eines anderen Moduls dort angewiesen sein (etwa etwas, das beim Laden nur registriert wird) – sonst fehlt es in der gebauten App, obwohl die Tests grün sind.

| Datei | Inhalt |
| --- | --- |
| `src/model/units.ts` | Einheiten, Rasten der Scrollräder, Zahlen |
| `src/model/pool.ts` | Lebensmittel-Pool mit Portionen, Aktivitäten, Befinden, Auswahl zum Start |
| `src/model/poolValues.json` | Nährwerte je 100 g/ml zum Pool: Name → [Eintrag in der Quelle, kcal, Fett, ges. Fettsäuren, Kohlenhydrate, Zucker, Ballaststoffe, Eiweiß, Salz]. Schweizer Nährwertdatenbank 7.1 (BLV), Nutzung mit Quellenangabe erlaubt (naehrwertdaten.ch › Downloads). Die Quelle nennt Werte je 100 g; Getränke sind mit ihrer Dichte auf 100 ml umgerechnet (Kakao ohne Dichteangabe: unverändert) |
| `src/model/data.ts` | Datenmodell und alle Änderungen als reine Funktionen, Datei sichern/laden |
| `src/model/store.ts` | Speichern im Browser, zwei Fenster, voller Speicher |
| `src/model/sync.ts` | Abgleich über das Gist „ES-zen Abgleich“: einrichten, holen, zusammenführen, senden |
| `src/model/merge.ts` | Zusammenführen Zelle für Zelle mit Prüfsummen vom letzten Abgleich |
| `src/model/cipher.ts` | Verschlüsselung (PBKDF2 + AES-GCM) |
| `src/model/books.ts` | Momente und Workbooks: 10 Vorlagen, Baukasten, Einträge, Spielregeln |
| `src/model/bookLook.ts`, `src/ui/BookLook.tsx` | Überblick je Workbook (A367): alle Antworten nach Fragen oder nach Einträgen, Verlauf der Skalen |
| `src/model/aims.ts`, `src/ui/Aims.tsx` | Tagesziele: nur selbst gewählte Mindestziele, Satz zum Weitermachen, wie oft geschafft |
| `src/model/folder.ts`, `folderData.ts` | Verbundener Ordner am Rechner (File System Access): holen, sichern; die Rechnung dazu getrennt und testbar |
| `src/model/post.ts` | Feedback von selbst in den Ordner (A368): eigenes Gist „ES-zen Feedback“, je Meldung eine Datei, Quittung, Ablage als Text und Bilder |
| `src/model/stats.ts` | Auswertung je Zeitraum und Kategorie – eine Rechnung für Überblick, Bericht und Tabellen |
| `src/model/pdf.ts`, `report.ts` | eigener kleiner PDF-Schreiber (Open Sans eingebettet) und die Berichte |
| `src/model/table.ts` | CSV je Kategorie, mehrere als ZIP; Medikamente (A377) als Plan und Einnahmen, nur mit Einwilligung und angetippt |
| `src/model/label.ts` | Text der Nährwerttabelle → Werte (mehrere Lesarten, Abgleich mit der Energie); `rowsOf` verbindet Name und Wert nach ihrer Lage auf dem Foto |
| `src/model/labelExtras.ts` | Vitamine, Mineralstoffe, Spurenelemente, Fette, Koffein aus demselben Text; Gegenprobe über % NRV |
| `src/model/fresh.ts` | Erkennt eine neu veröffentlichte Fassung. Fragt mit Zusatz in der Adresse, weil `sw.js` „./“ sonst aus dem Speicher beantwortet |
| `src/model/vitals.ts` | Körperwerte, Einordnung mit Quelle, eigene Grenzen, „davor und danach“ |
| `src/ui/Body.tsx` | Bereich „Körper“, Einstellungen dazu, Körperwerte bei der Bewegung |
| `src/model/habits.ts` | Gewohnheiten (A363): Gruppen, Einwilligung, Löschmarke, Prüfen, Zusammenführen, Laden aus Dateien |
| `src/model/habitRate.ts` | Zählen (auch aus „Trinken“), Warnung beim Mischen, Einordnung mit Quelle, frühe Hinweise |
| `src/model/screen.ts`, `src/ui/Screen.tsx` | Fragebögen (A364): AUDIT wörtlich, Fagerström und ASSIST nur Punkte; Rechte, Grenzen, Angebot alle 92 Tage, Sperre fürs Ziel |
| `src/model/foodHints.ts` | Hinweise zu Zucker und gesättigten Fetten (A365): freier Zucker geschätzt, Schnitt der 7 Tage bis gestern |
| `src/model/work.ts`, `src/ui/Work.tsx` | „Arbeit und Erholung“ (A365): Arbeitszeit, Pausen, Ruhezeit, Woche, Schlaf im Vergleich |
| `src/model/tips.ts`, `src/ui/Tips.tsx` | Alle Hinweise gesammelt im Überblick, einzeln abschaltbar, nach „Gelesen“ vier Wochen Ruhe |
| `src/ui/Habits.tsx`, `src/ui/Privacy.tsx` | Bereich „Gewohnheiten“ und Karte im Überblick; Datenschutzerklärung |
| `src/model/guide.ts` | Hilfe (A366): alle Texte für Rundgang, Erklären und Themenliste, Suche, welche Stelle zu welchem Thema gehört |
| `src/ui/Guide.tsx`, `guideTools.tsx` | Hilfe-Fenster, Karte mit Rahmen, „Erklären durch Antippen“, Angebot beim ersten Mal; das Fragezeichen |
| `src/ui/pickMode.ts` | „Antippen, ohne auszulösen“ für Erklären und „Stelle zeigen“ im Feedback |
| `src/model/prose.ts` | Nährwerte aus einem Satz (Screenshot, Webseite) statt aus einer Tabelle |
| `src/model/light.ts` | Schatten auf dem Foto ausgleichen, vor der Texterkennung |
| `src/model/extras.ts` | Liste der weiteren Nährwerte, eigene Felder, Summen „soweit angegeben“ |
| `src/model/esources.ts` | Profil, Avatar und Farben aus E-Sources lesen (nur lesen) |
| `src/vendor/ocr/` | Texterkennung tesseract.js 7, fest mitgeliefert (5,4 MB), lädt erst beim ersten Foto |
| `src/ui/DishSheet.tsx`, `FoodForm.tsx`, `AddsEdit.tsx` | Gericht und Mischung (A369), eigenes Produkt, Auswahl für „Dazu“ und Zutaten |
| `src/ui/Show.tsx`, `useAwake.ts` | Ansicht beim Arzttermin (A370): Bericht im Vollbild; Bildschirm anlassen (auch im ruhigen Timer) |
| `src/model/alias.ts` | Andere Wörter für dasselbe (A372): „Rotwein“ → Wein, „Möhre“ → Karotte; `fold` für die Suche (ohne Akzente, „sauce“ = „Soße“) |
| `src/model/barcode.ts` | Strichcode (A371): EAN-13, EAN-8, UPC-A aus Graustufen lesen, ohne Bibliothek; Prüfziffer, Eintippen. Prüffälle in `model/testdata/` (Ausschnitte aus dem Dosenfoto) |
| `src/model/openFood.ts` | Open Food Facts: Abfrage nur auf Antippen, Antwort → Werte je 100 g/ml, Hinweis auf Lizenz (ODbL) |
| `src/ui/scan.ts`, `src/ui/CodeSheet.tsx` | Strichcode aus einem Foto (erst `BarcodeDetector` des Browsers, sonst `findCodes`), Fenster „Strichcode“ |
| `src/ui/LiveScan.tsx` | Strichcode live mit der Kamera (A377): `readFrame` in `scan.ts`, `steady` in `barcode.ts` (zwei gleiche Bilder hintereinander), Kamera aus nach dem Lesen, beim Beenden, Schließen und im Hintergrund |
| `src/ui/ReportSheet.tsx` | „Was soll in den Bericht?“ (A372): Auswahl vor Bericht, Tagesbericht und Arzttermin; Medikamente und Gewohnheiten einzeln |
| `src/model/soll.ts`, `sollData.ts`, `src/ui/Soll.tsx` | Ringe zum Soll (A373, Doc A372 F1–F10): Standard mit Quelle, eigenes Ziel, ärztlich festgelegt; Ring, Fenster „Soll und Grenzen“, Schalter |
| `src/model/pin.ts`, `src/ui/Pin.tsx` | PIN für Workbooks (A374, W7): Prüfwert im Profil (`pin`), entsperrt nur im Arbeitsspeicher, Sperre nach 60 s im Hintergrund, Wartezeit nach falschen Versuchen (`esource.zen.pin.v1`, je Gerät) |
| `src/model/meds.ts`, `src/ui/Meds.tsx` | Medikamente, Meine Praxen, Empfehlungen ohne Zahl (A375, Doc A374 M1–M11): Einwilligung, Plan mit Verlauf, Einnahmen, Widerspruch zweier Praxen, Kalender-Datei (.ics), Prüfen und Zusammenführen |
| `src/model/keep.ts` | Speicher-Baustein (A376): am eigenen Gerät der Browser-Speicher, als Gast nur der Arbeitsspeicher. Nie direkt `localStorage` (prüft `guest.test.ts`; Ausnahme `esources.ts`, nur lesen) |
| `src/model/guest.ts`, `src/ui/Guest.tsx`, `src/ui/out.ts` | Gast-Modus (A376, Doc A376 G1–G13): Anmelden, Senden nach 3 s, automatisch abmelden, Abmelden ohne Spuren, Gast-Leiste, `?gast` und `?abgemeldet`, QR-Code; `out.ts` ist der einzige Weg für Dateien (als Gast nur nach Rückfrage). Im Menü sitzt der Knopf „Als Gast“ bzw. „Abmelden“ im Kopf (`head` an `Sheet`, A377) |
| `src/ui/Sheet.tsx` | Fenster wie die Pads: X oben links, Fragezeichen und Feedback rechts; `head` setzt einen Knopf davor (A377: „Als Gast“ im Menü) |
| `src/ui/Charts.tsx` | Kartenkopf und Grafiken für Überblick, Überblick je Workbook und Arzttermin |
| `src/ui/` | Scrollrad, Umschalt-Rad, Textfeld mit Einsprechen, Fenster |

Tests: `npx vitest run es-zen` (laufen in `npm test` mit). Offline: `sw.js` entsteht beim Bauen.

## Regeln
- Abgleich: immer zusammenführen, nie einen Stand ersetzen. Jede neue Angabe im Profil wandert von selbst mit (`s/…` in `merge.ts`); was je Gerät bleiben soll, gehört in `LOCAL`. Der Entwicklungs-Server gleicht nie ab.
- Nährwerte sind seit A357 ab Werk sichtbar und je Profil abschaltbar (`showsNumbers`); die Ausnahmesituation in Stufe 2 muss sie ausblenden. Ziele zu Energie und Gewicht, Bewertungen und Schutzregeln kommen erst in Stufe 2 – zusammen, nicht einzeln. Ausnahme seit A358 sind die Tagesziele (`aims.ts`): nur „mindestens“, ab Werk aus, nie Kalorien, Gewicht oder Höchstwerte, kein Vorwurf an vergangenen Tagen. Die Ausnahmesituation muss auch sie ausblenden.
- Nährwerte eigener Produkte sind immer je 100 g/ml gespeichert; `by: 'portion'` merkt nur, wie sie getippt wurden.
- Farbe je Bereich: Klassen `c-…` in `zen.css`, geprüft auf Kontrast und Farbsehschwäche. Nicht neu mischen, der Name steht immer daneben.
- Verbundener Ordner: jede Datei nur einmal (`got` im Profil, wandert im Abgleich mit), nur Dateien mit `into`, vorher sichern, nie löschen.
- Feedback im Ordner (`post.ts`): Der Rechner mit dem Ordner legt das Gist an und nennt es in `profile.post`; erst dann schicken andere Geräte etwas los. Nie in das Haupt-Gist legen (dessen Verlauf steuert das Zusammenführen) und nie in das Konto eines anderen Profils (`ownerOf`). Im Ordner wird nichts gelöscht, nur als zurückgezogen gekennzeichnet. `profile.post` gehört in keine Datei.
- Seit A368 verlassen Ort, Stelle und letzte Schritte das Gerät von selbst: Jeder Knopf, dessen Beschriftung Inhalte nennt (Lebensmittel, eigene Fragen, Namen), braucht ein `data-fb` mit neutralem Namen oder liegt in einem Element damit.
- Mischgetränke (`MIXED` in `data.ts`) haben keine eigenen Werte: gerechnet wird mit Kaffee und dem eingestellten Anteil Milch. Ohne Anteil keine Zahl.
- Gerichte (A369): `dish` am Produkt, gerechnet wird immer aus den Zutaten (`dishPieces`), `per100` am Gericht ist nur für ältere Fassungen. Jeder Eintrag trägt eine Abschrift (`entry.dish`), die geht vor: Alte Tage ändern sich nie mit dem Rezept. Wer mit einem Eintrag rechnet, gibt ihn an `gramsOf` und `partsOf` mit. Zutaten sind nie selbst Gerichte und nie Einträge aus `MIXED`. `fileOf` muss die Zutaten mitnehmen.
- Gericht unter „Essen“: gezählt nur in Portionen, nie in Gramm (gekocht wiegt es anders als roh); Flüssiges darin ist keine Trinkmenge. Alkohol darin zählt nirgends mit, auch nicht für die Warnung beim Mischen (Enrico 17.12. 19:21: nach dem Kochen nicht bestimmbar; `meal` in `habitRate.ts`), Koffein schon. In Mischungen unter „Trinken“ zählt beides.
- Hilfe: Jedes neue Fenster braucht einen Eintrag in `PLACES` (Schlüssel = `place`, sonst `title`), sonst schlägt `guide.test.ts` fehl. Neue Bedienelemente bekommen ein Thema in `TOPICS`; ändert sich eine Beschriftung, `n` mitziehen. Der Rundgang überspringt, was nicht zu sehen ist. Die Schutzregeln gelten auch für jeden Hilfetext.
- Der Merker `esource.zen.guide.v1` (Rundgang angeboten) gilt je Gerät und geht nie in Abgleich oder Datei.
- Auswahlknöpfe sind mindestens 52 px hoch; jede Stellung eines Umschalt-Rads ist zusätzlich ein Knopf.
- Körperwerte stehen in `profile.vitals`, nicht unter `entries`: Ältere Fassungen werfen Einträge aus unbekannten Bereichen weg, der Abgleich hielte das für gelöscht. Neue Bereiche deshalb immer als eigenes Feld anlegen.
- Einordnung in `rate()`: nur Werte in Ruhe, nur Erwachsene, Gewicht nie. Grenzen nur mit Quelle ändern.
- Gewohnheiten stehen in `profile.habits` und `habitSet`. Ohne gültige Einwilligung (`agreed`) wird nichts gespeichert und nichts gerechnet; `cleanProfile` wirft dann alles weg. Ändert sich der Einwilligungstext inhaltlich, `CONSENT` erhöhen.
- Zurücknehmen setzt mit Abgleich `habitSet.wiped`: Was davor entstand, verschwindet auf jedem Gerät, auch wenn es dort geändert wurde. `sync.ts` legt dann ein neues Gist an und löscht das alte samt Verlauf (`renew`, `old` an der Verbindung; ohne Netz später). Andere Geräte finden das neue über `findGist`. Ist gar keins da, erst nach zwei Minuten neu anlegen.
- Schutzregeln für Gewohnheiten (Doc A362) gelten fest: nie zum plötzlichen Aufhören raten, Verordnetes nie einordnen, keine Menge bei illegalen Drogen, kein Lob und kein „noch … übrig“, kein Rot, Warnung beim Mischen nicht abschaltbar. Grenzen nur mit Quelle ändern.
- In den verbundenen Ordner kommen Gewohnheiten nie (`outFile`). In Bericht und Tabellen nur angetippt (`PRIVATE` in `stats.ts`), je Stoff abwählbar (`g:…` in `view.off`), ohne Einordnung.
- Fragebögen: Wortlaut des AUDIT in `screen.ts` nie ändern. ASSIST und Fagerström nie wörtlich aufnehmen, solange die Erlaubnis fehlt. Gespeichert werden nur Tag und Punkte in `habitSet.tests`, Gelöschtes bleibt als `gone` stehen.
- Das Ziel „Tage ohne Alkohol“ steht in `habitSet.free`, nicht in `aims` (sonst bliebe es nach dem Zurücknehmen stehen und käme in den Ordner). `freeGate` entscheidet, ob es gilt.
- Ansicht beim Arzttermin: derselbe Inhalt wie das PDF (`reportHead`, `sections`, `atGlance`), nie Hinweise, Einordnungen oder Ziele, kein Knopf außer dem X. `show.test.ts` prüft das. Immer hell: `.show` bekommt die hellen Farben in `zen.css` und `data-theme="light"` am Fenster.
- Auf Kacheln steht nie eine Menge (Enrico 17.12.). Größen in `SIZES`, alte Namen zieht `tilesOf` um.
- Fast reines CBD (`isCbd`: THC angegeben, höchstens 0,3 %, CBD höher) bekommt keinen Hinweis zur Abhängigkeit.
- Hinweise zu Zucker und Fett (Doc A362) gelten fest: erst ab 5 von 7 Tagen mit Essen, immer „geschätzt“, nie Kalorien nennen, nie zu weniger Essen raten, einzeln abschaltbar. Ein Hinweis kommt nur, wenn Anteil **und** Menge über dem Richtwert liegen: Der Anteil allein träfe Menschen, die wenig essen. Unter 1.500 kcal im Schnitt, bei Untergewicht, unter 19 und ohne sichtbare Nährwerte schweigt ES-zen. Die Ausnahmesituation (Stufe 2) muss sie ebenfalls ausblenden. Nie am Essenseintrag zeigen, nur im Überblick.
- Arbeit steht in `profile.work`, nie unter `entries`. Gelöschtes bleibt als `gone` stehen, Rückgängig legt deshalb eine neue Kennung an. Bericht und Tabellen ohne Einordnung.
- Arbeitszeitgesetz: §§ 3 bis 5 am 17.12.2026 geprüft, Reform noch nicht beschlossen. Tritt sie in Kraft: `LAW`, `WORK_SOURCES.law` und die Sätze in `workNotes` anpassen.
- Neue Hinweise gehören in `tipsOf` mit Kategorie, Quelle und eigenem Schalter in `SWITCHES`.
- Ausfüllbare PDFs: `pdf.fields` in `pdf.ts` (Text und Auswahl), Beispiel `auditPdf`. Die Summe rechnet nur, wo das Programm JavaScript in PDFs kann.
- `ui/Privacy.tsx` beschreibt, was der Code tut. Neue Netzzugriffe oder Speicherorte dort sofort nachtragen und `PRIVACY_DATE` ändern.
- `noSize` am Produkt: Das Gewicht der Einheit ist unbekannt, `portion.amount` ist dann nur rechnerisch 100. Solche Produkte nie in Gramm zählen oder „je 100 g“ zeigen.
- Foto: lieber ein leeres Feld als ein falscher Wert. Weitere Nährwerte nur mit lesbarer Einheit oder passender Prozentangabe; was nicht doppelt belegt ist, bekommt „bitte prüfen“. Ist die Neigung des Fotos nicht messbar, verbindet `rowsOf` nichts.
- Werte ohne Quelle werden nicht eingetragen: lieber leer als geschätzt. Portionsgewichte im Pool sind gerundete übliche Mengen.
- Notizen und Workbooks sind in Überblick, Bericht und Tabellen nur dabei, wenn man sie ausdrücklich antippt (W7). Leere Tage heißen überall „nichts eingetragen“, nie 0.
- Im Baukasten werden Fragen mit Antworten nur ausgeblendet, nie gelöscht.
- PDFs: hell, Zeilen abwechselnd grau/weiß, keine Schatten und Verläufe.
- Datei mit `"into": true` enthält nur Einträge und geht in das offene Profil (Übernahme aus „Mein Tag“, Ü1). Seit A356 auch Workbooks und Sätze: `adopt` in `books.ts` sortiert sie in vorhandene Workbooks ein (gleiche Vorlage oder gleicher Name), doppelt laden schadet nicht.
- Workbook-Einträge mit `undated` haben kein bekanntes Datum: Sie stehen im Workbook, aber an keinem Tag und in keinem Zeitraum (Bericht, Tabellen).
- Überblick je Workbook zeigt nur, was dasteht: kein Schnitt, keine Ampelfarben, keine Rangliste, keine Vermutung. Hinweise aus Workbooks erst nach T1–T9. Der Eintrag liegt als zweites Fenster darüber (`win.page`), damit Stelle und Suche erhalten bleiben.
- Anteile (`SHARES` in `units.ts`): Drittel sind als 0,333 und 0,667 gespeichert, `qty` schreibt sie als „1/3“ und „2/3“. Neue Einheiten zum Zählen gehören auch in `SHARE_OF`.
- Das Hilfsangebot „Wenn es zu viel wird“ bleibt immer im Menü.
- Strichcode (A371): `food.code` nur mit gültiger Prüfziffer (`cleanCode`), 8 oder 13 Ziffern, UPC-A mit führender 0; Gerichte haben keinen. Ein Code gehört zu genau einem Produkt (`foodByCode`). Ein Code gilt beim Lesen erst, wenn mindestens zwei Linien ihn gleich lesen: lieber nichts als eine falsche Nummer.
- Alkohol am Produkt (A377): `food.vol` (% vol, `lt` = „<“) geht in `volFor` vor `volOf(name)`; „< 0,5“ zählt mit 0,5. Essen zählt nur mit `vol` laut Packung (`declared`), nie als Zutat eines Gerichts (`meal`). Wer Alkohol aus Namen liest, nimmt `volFor`, nie `volOf` direkt. `cleanFoods` lässt nur 0 bis 100 durch.
- Live-Kamera (A377): Das Kamerabild bleibt im Arbeitsspeicher – nie in `keep`, Datei oder Netz (prüft `a377.test.ts`). Jeder Weg aus `LiveScan` muss die Spuren der Kamera stoppen (`getTracks().forEach(stop)`). Gilt nur mit zwei gleichen Bildern (`steady`).
- Open Food Facts: nie von selbst fragen, nur auf Antippen und jedes Mal neu (deren Regel: eine Abfrage je echtem Scan). Nur die Nummer, ohne Anmeldedaten und Herkunftsseite. Werte nie ungeprüft speichern: Sie kommen markiert ins Formular. `food.from = 'off'` zeigt die Quelle samt `OFF_CREDIT` an. In `Privacy.tsx` beschrieben.
- Andere Wörter (A372, `alias.ts`): nur feste Paare, nichts raten. Ziel mit „=“ nur als ganzes Wort („Wein“ soll keine Weintrauben finden). Ab 4 Buchstaben; ist das Getippte schon ein Wort aus einem Namen im Pool, nur bei genauer Gleichheit (sonst fände „Bohnen“ den Kaffee). Kein anderes Wort darf selbst ein Name im Pool sein. Ein neues Ziel muss im Pool stehen, das prüft `alias.test.ts`. Unter dem Treffer steht `foundAs`. Nicht verwechseln mit `slug` in `pool.ts`: daraus entstehen die Kennungen, das darf sich nie ändern.
- Bericht (A372): Vorher fragt `ui/ReportSheet.tsx` („Was soll in den Bericht?“, gleiche Auswahl `view` wie im Überblick). Bericht und Arzttermin rechnen mit `sections(…, true)` und `inReport`: Gewähltes ohne Eintrag kommt als `empty` mit `NOTHING(days)`, bei Gewohnheiten dazu `habitGaps` (Medikamente getrennt). Der Überblick ruft `sections` ohne `true` und zeigt keine leeren Karten. Gewohnheiten bleiben ab Werk aus (Doc A362); ohne Einwilligung steht nur „nicht eingerichtet“, gerechnet und gespeichert wird nichts.
- Ringe zum Soll (A373, `soll.ts`): Reihenfolge immer ärztlich › eigenes Tagesziel › offizieller Standard. Ein Standard nur mit Quelle in `STANDARDS` (geprüft 18.12.2026: DGE, WHO, EFSA/BfR, DGE 2024, ArbZG); ändert sich eine Quelle, dort und in `guide.ts` nachziehen. Mahlzeiten, Ruhe, Workbooks nie mit Standard. Kein Soll für Kalorien, Gewicht oder Essensmenge vor Stufe 2. Bei Grenzen kein „übrig“ und kein Lob; Bernstein nur über einer Grenze mit Quelle oder einer ärztlichen, immer mit Wort und „!“. Blasse Balken nur bei eigenem Ziel (`pale`), nie beim Standard. Ein Standard-Ring erscheint erst, wenn der Bereich in 30 Tagen benutzt wurde (`inUse`). Keine Ringe in Bericht, Tabellen und Arzttermin. Die Ausnahmesituation (Stufe 2) muss `ringsOf` und `lineOf` leer lassen.
- Ärztliche Werte stehen in `profile.soll.arzt` (frei, auch außerhalb der Rasten, `max` = Höchstwert). Ein ärztlicher Höchstwert macht das Tagesziel in `wantOf` zu 0 (A358: Tagesziele nur „mindestens“). Alkohol und Koffein (`HABIT_SOLL`) nur mit Einwilligung (`cleanSoll(…, agreed)`), nie in `outFile`, `wipe` und `keepWiped` nehmen sie mit.
- Bericht (A373): Medikamente in der Zusammenfassung einzeln mit Namen und Menge (`habitCount`), nie eingeordnet. Ein Bereich, der auf eine Seite passt, wird nicht zerrissen (`sectionOut`). Im Tagesbericht steht „ohne Eintrag“ nach den Einträgen (`GAP`).
- Ringe überall (A374): Ballaststoffe, Salz, Eiweiß (DGE, Eiweiß aus dem letzten Gewicht über `eiweissStd`) und Schlaf (AASM/SRS, nur 18 bis 60) mit Standard; geprüft 18.12.2026. Energie und Gewicht stehen in `ARZT_ONLY`: nur ärztlich, nie Standard oder eigenes Ziel, bis Stufe 2. Platzhalter „Kein offizieller Standard“ über `openOf` (nie für Energie). Befinden bekommt nie einen Ring (keine Punkte für Gefühle, M-Regeln).
- „Ärztliche Empfehlungen“ (A374) ist `SollSheet` mit `arzt`: derselbe Baustein `SollBlock` wie in „Soll und Grenzen“. Medikamente mit Plan erst nach Doc A374 (M1–M10).
- PIN für Workbooks (A374, W7): Gesperrt heißt überall gesperrt – `isOn`/`inReport` lassen „Workbooks“ weg (`shut`), die Seite „Tag“ zeigt nur die Zahl. Neue Stellen, die Workbook-Inhalte zeigen, müssen `useShut` beachten. Ausnahme: Seiten aus „Wenn es zu viel wird“ (`from: 'halt'`) bleiben immer offen. Abschalten bleibt als `{ off: true }` stehen, damit es im Abgleich ankommt (`mergePin`: neuere Änderung gilt). Die Zahl falscher Versuche bleibt je Gerät und geht nie in Abgleich oder Datei.
- Medikamente (A375, Doc A374): eigenes Feld `profile.meds` mit eigener Einwilligung (`MED_CONSENT`), nie unter `entries` und nie in `outFile`. Ohne Einwilligung wird nichts gespeichert; `cleanMeds` wirft dann alles weg bis auf die Löschmarke `wiped`. Zurücknehmen (`wipeMedsAll`) legt mit Abgleich ein neues Gist an wie bei den Gewohnheiten. Gelöschtes (Medikament, Einnahme, Praxis, Empfehlung) bleibt als `gone` stehen. Nie bewerten: kein Rot, kein „verpasst“, kein Rat zum Nachholen (`NOT_TICKED`).
- Praxen (`profile.praxen`) und Empfehlungen ohne Zahl (`profile.rats`) brauchen keine Einwilligung, wie die ärztlichen Werte. Verlauf (M11): Medikament neu verordnet, wenn „Seit“ später liegt und sich die Menge ändert (`putMed`); ärztlicher Wert über `renewArzt`. Widerspruch (`clashOf`) nur bei anderer Praxis und anderem Inhalt, bis `clear`.
- Die Warnung beim Mischen nutzt `mixUses` (nicht `usesOf`): dazu abgehakte Medikamente nach ihrer Art und, mit der Medikamenten-Einwilligung, Alkohol unter „Trinken“. Gezählt und eingeordnet wird damit nichts.
- Kleine Tagesringe (A375, `dayRingsOf`): Essen, Trinken, Schlaf, Bewegung; Alkohol und Koffein nur ab `HABIT_AT` (80 %). Die Ausnahmesituation (Stufe 2) muss auch sie leer lassen (läuft über `ringsOf` und `openOf`).
- Gast-Modus (A376, Doc A376): Als Gast schreibt ES-zen nichts auf das Gerät – alles läuft über `keep.ts` in den Arbeitsspeicher. Neue Merker deshalb nur über `keep`, neue Dateien nur über `ui/out.ts` (nie `shareOrDownload` aus `web/src` direkt). Neue Speicher in IndexedDB oder Cache nur, wenn sie als Gast aus bleiben (`isGuest()`); ein bloßes Öffnen von IndexedDB legt sie schon an. Was einen neuen Gist anlegt (`wipeHabits`, `wipeMedsAll`), Schlüssel zeigt oder kopiert, den Ordner nutzt oder Profile anlegt, ist als Gast gesperrt. Profile des Gerätebesitzers bleiben ungesehen (`restart` in `store.ts`), `fromES` liefert als Gast nichts. Der Service Worker wird mit `?gast` nicht eingerichtet und beim Abmelden nur entfernt, wenn es ihn vor der Sitzung nicht gab (`noteServiceWorker`).
