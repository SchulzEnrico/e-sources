# A356 – Übergabe E-Sources (ES-zen: Übernahme der Workbooks · Abgleich über das Gist)

Stand: 16.12.2026 ~19:50 · Chat A356 · Nächster Chat: **A357 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A357 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft **F-282**. Zuerst den **Lauf zum zweiten A356-Commit** prüfen (427 erwartet; `add_repo` mit `access: push`, dann `gh api "repos/SchulzEnrico/e-sources/actions/runs?per_page=3"`). Danach `docs/Briefkasten/an-Claude-ES-zen.json` lesen. Befunde zur Präsentation (Do 17.12.) gehen vor.

## Was in A356 geschah
Läufe 425 und 426 grün.
1. **Übernahme in die Workbooks (erster Commit, 1c8c3e8):** Datei mit `"into": true` bringt auch `books`, `pages`, `rules` mit. `adopt` in `books.ts` sortiert in vorhandene Workbooks ein. `Page.undated` = ohne bekanntes Datum. Die Datei liegt nur lokal: `docs/Arbeitspakete/MeinTag/ES-zen_Import_Workbooks.json`.
2. **Abgleich über das Gist (zweiter Commit)** – Enrico 19:31 „Das soll aber über das Gist laufen“, aus Stufe 5 vorgezogen:
   - `model/cipher.ts`: PBKDF2 (SHA-256, 600.000 Runden) → AES-GCM, vorher gepackt. Kennwort wird nie gespeichert, nur der abgeleitete Schlüssel auf dem eigenen Gerät.
   - `model/merge.ts`: Profil in Zellen, Prüfsummen vom letzten Abgleich. Nur eine Seite geändert → gilt (auch Löschen); beide → Ändern schlägt Löschen, zwei Texte bleiben beide, sonst der neuere. Würde mehr als die Hälfte verschwinden, wird nur ergänzt.
   - `model/sync.ts`: je Profil eine Verbindung, eigenes Gist „ES-zen Abgleich“, Datei `es-zen.json`. Jeder Stand nennt seine Vorgänger-Fassung (`from`); wurde eine übersprungen (zwei Geräte gleichzeitig), wird sie nachgeholt. Alte Antworten von GitHub werden erkannt.
   - `ui/SyncSheet.tsx`: Menü › „Auf allen meinen Geräten“, auch auf der Startseite; Schlüssel aus E-Sources, neues Kennwort, Rückgängig, Beenden.
   - `fileOf` nimmt jetzt auch eigene Produkte mit, die nur unter „Dazu“ stehen.

## Geprüft (Cloud-Arbeitsbereich, Chromium, gebaute Fassung)
- 2308 Tests grün, 13 davon neu (`a356.test.ts`, `a356sync.test.ts`).
- Drei Geräte gegen ein nachgebautes GitHub: einrichten, falscher Schlüssel, falsches Kennwort, gleichzeitiges Senden, Löschen, ohne Netz, neues Kennwort, zwei Profile zusammenlegen, beenden. Kein Klartext im Gist.
- **Nicht geprüft:** echtes GitHub, iPhone/Safari, Zwischenablage Mac ↔ iPhone.

## Offen
1. **Enrico richtet ein:** Mac (Datei laden, Abgleich einrichten), dann iPhone und iPad. Rückmeldung abwarten.
2. **Stufe 2 in einem Schritt** (Bauplan unten).
3. Nährwerte für den Pool: `poolValues.json` leer, Excel-Datei lag am 16.12. 19:33 noch nicht in `docs/Arbeitspakete/MeinTag/`.
4. N4 Gerichte, E6, PIN, Gast-Modus am fremden Gerät, Strichcode, App kleiner machen.
5. Aus A355 weiter: Punkte 6 und 7 dort (Weiterbildungsordner `04_Status_Anwendung.md` und Austausch – Ordner war auch in A356 nicht verbunden; F-281 Schritte 4–7; Aufräumen).

## Bauplan Stufe 2 (Z1–Z9, noch nichts davon gebaut)
**Dateien:** `model/guard.ts` (Schutzregeln, Ausnahmesituation), `model/goals.ts` (Ziele, Auswertung), `ui/Goals.tsx`; Feld `goals` am Profil (wandert im Abgleich von selbst mit). Ab Werk ist alles aus.
- **Vor jedem Standardwert** eine Pflichtfrage: Schwangerschaft/Stillzeit, Krankheit mit Einfluss auf Essen oder Trinken, Essstörung jetzt oder früher? Ja oder unbeantwortet → keine Standards, nur ärztliche Werte. Ebenso unter 19 Jahren oder ohne Geburtsjahr.
- **Abnehmen nicht wählbar:** Pflichtfrage offen oder ja, Grunddaten fehlen, Gewicht älter als 3 Monate, BMI unter 20 (strenger als Z6 mit 18,5 – sonst führte das Ziel geradewegs ins Untergewicht; Enrico sagen), starker Verlust, Ausnahmesituation an oder vor weniger als 3 Monaten.
- **Energie:** nie unter Grundumsatz, Minus höchstens für etwa 0,5 kg je Woche; gilt auch für eigene Werte und geladene Dateien. Nur ärztliche Werte gehen darüber hinaus.
- **Starker Verlust** (aus dem Gewichtsverlauf berechnet, nicht gespeichert): ≥ 5 % in rund einem Monat, ≥ 10 % in 6 Monaten oder BMI unter 20 und ≥ 5 % in 6 Monaten. Hinweis „Bitte mit dem Arzt besprechen“, nie Lob. Ausnahme nur bei gewähltem langsamem Abnehmen ab BMI 25.
- **Ausnahmesituation:** selbst wählbar (auch wenn Ziele aus sind) oder automatisch bei starkem Verlust bzw. BMI unter 18,5. Keine Zahlen, keine Serien: „etwas gegessen“ morgens/mittags/abends, „etwas getrunken“. Fester Refeeding-Hinweis (Essen nur mit ärztlicher Begleitung steigern), Hausarztpraxis, 116 117, bei Alarmzeichen 112. Ärztlicher Energiewert ersetzt die Schritte. Verlassen per Klick; kommt nur bei weiter gesunkenem Gewicht von selbst wieder.
- **Ärztlicher Wert:** Wert, Art (mindestens · etwa · höchstens), Datum, wer, Notiz.
- **Bewertung:** erreicht · fast · offen · „über dem Wert“, neutral formuliert. Zu wenig essen ist nie „erreicht“; Höchstwerte (Salz) zählen nur an Tagen mit genug Energie. Fehlen Nährwerte, gibt es keine Bewertung. Keine Serie für Energie beim Abnehmen. Eine gerissene Serie wird nicht gezeigt.
- **Überblick/Bericht:** Kategorien „Ziele“ und „Ärztliche Werte“; im PDF nur ärztliche Werte im Kopf, ohne Serien und Bewertungen.

**Quellen (am 16.12. nachgeschlagen, in der App nennen):** Grundumsatz Mifflin-St Jeor: 10 × kg + 6,25 × cm − 5 × Jahre, + 5 (m) / − 161 (w). Alltagsaktivität: `ACTIVITY[].pal`. Eiweiß DGE 0,8 g/kg, ab 65 Jahren 1,0; Muskelaufbau 1,2–2,0 nur ab etwa 5 Stunden Training je Woche (DGE-Positionspapier Sport 2020). Fett rund 30 % der Energie, Kohlenhydrate über 50 %, Ballaststoffe mindestens 30 g, Salz höchstens 6 g (DGE). Getränke DGE: 1470 ml (19–24), 1410 (25–50), 1230 (51–64), 1310 (ab 65). Bewegung WHO 150–300 Min. je Woche. Schlaf 7–9 Std., ab 65 Jahren 7–8. Zucker: kein Standard (die 10 % gelten für freien Zucker, auf Packungen steht Gesamtzucker). Schritte und Meditation: kein Standard. Refeeding- und Verlust-Schwellen: NICE CG32.

## Lehren
- **115:** Zusammenführen braucht den letzten gemeinsamen Stand. Mit Prüfsummen je Zelle ist Löschen von „noch nicht angekommen“ unterscheidbar, ganz ohne Löschvermerke.
- **116:** Zwischen Holen und Senden kann ein anderes Gerät senden. Das Gist hat keine Sperre – die Vorgänger-Fassung im Stand macht die Lücke sichtbar.
- **117:** `device_commit_files` überschreibt vorhandene Dateien nur nach `device_stage_files` mit `expectedMtimeMs`.

## Nachtrag 17.12.2026, 06:20 – gilt vor allem, was oben steht
**Seit dem 16.12. dazu gebaut und gepusht:** A357 (Synchronisieren-Knopf, Nährwerte, Anteile bestätigen), Kennwort ab 8 Zeichen, Tagesbericht, Gewicht, Zahlen tippen, „Flüssigkeit wählen“, weitere Nährwerte (letzter Commit `2d0c478`). Der Punkt „Nährwerte für den Pool“ oben ist damit erledigt (Schweizer Nährwertdatenbank 7.1).

**Gepusht (`f56e61c`, Lauf 432 grün) – Vitamine und Spurenelemente aus dem Foto:**
- `model/labelExtras.ts` (Auslesen, Gegenprobe über % NRV), `model/light.ts` (Schatten ausgleichen), `rowsOf` in `model/label.ts` (Zeilen nach Lage), `ui/ocr.ts`, `ui/TileSheet.tsx`, `ui/NutFields.tsx`, `zen.css`; 13 neue Tests (`labelExtras.test.ts`).
- Geprüft in Chromium an der gebauten Fassung: vier echte Fotos (jetzt alle aufgedruckten Werte gelesen, beim Maxi King vorher nur vier) und sechs nachgebaute Packungen mit Vitaminen. 2–5 Sekunden je Foto.
- **Nicht geprüft:** echte Packung mit Vitamintabelle, iPhone/Safari.
- **Grenze:** Steht die Spalte „je Portion“ vor „je 100 g“, wird die falsche Spalte gelesen (auch bei den acht üblichen Werten, schon immer so).

**Gepusht (`5c0a48f`, Lauf 433 grün) – Export aller Workbooks:** `booksPdf` (`report.ts`), `bookTables` (`table.ts`), `inOrder` (`books.ts`, zum Nachlesen: Tag aufsteigend, dann ohne Datum), Knöpfe auf der Seite „Workbooks“ und im einzelnen Workbook. An der gebauten Fassung geprüft.

**A358, gepusht (`fe229b4`, Lauf 434 grün):** drei iPhone-Meldungen behoben und Ordner verbinden, Einzelheiten im Lastenheft F-282. 2342 Tests grün, in Chromium an der gebauten Fassung durchgespielt (Ordner im nachgestellten Dateisystem). **Nicht geprüft:** Safari auf dem iPhone (Datumsfelder), echter Ordner am Mac.

**A359, gepusht (`e4b7859`, Lauf 435 grün), Screenshot von Enrico bestätigt:** Werte je Stück ohne Gewicht (`noSize` in `data.ts`), Nährwerte aus Screenshot und Fließtext (`prose.ts`, `darkToLight` in `light.ts`), Knopf „Bild oder Screenshot wählen“. 2350 Tests, in Chromium mit Enricos Screenshot durchgespielt, frühere Packungsfotos erneut gelesen. **Nicht geprüft:** iPhone. Dazu im Portfolio-Repo ein einzelner Knopf zu ES-zen in der Kopfleiste (DE/EN), online.

**A360 und A361, gepusht (`09f6d85`, Lauf 436 grün):** feste Kopfzeile (`data-stuck` in `App.tsx`, `zen.css`); Zeitraum-Rad und Seiten-Knöpfe (`MAINS`, `turn` in `App.tsx`; `ModeDial bare`; `colsOf`, `perCol` in `stats.ts`); Hinweis „Neue Fassung da“ (`fresh.ts`, `FreshBar.tsx`); Bereich „Körper“ und Essen mit Bewegung verbunden (`vitals.ts`, `ui/Body.tsx`, dazu `data`, `merge`, `stats`, `table`, `report`, `EntrySheet`, `Overview`, `App`). 2363 Tests grün, in Chromium an der gebauten Fassung durchgespielt (hell, dunkel, 320 bis 1200 Punkte, PDF-Bericht). **Nicht geprüft:** iPhone, Abgleich zwischen zwei echten Geräten. Entscheidungen K1–K9: Doc https://claude.ai/artifact/LiDpU9skzZYEV1LcWaGNYN, PDF `docs/Arbeitspakete/A361_ES-zen_Essen_Bewegung_Koerperwerte.pdf`.

**Aus dem Doc noch offen:** Werte aus Screenshot oder Foto lesen · Kurzbefehl fürs iPhone (mit Enrico ausprobieren, ob er eine Apple Watch hat, ist noch offen) · Hinweise zusammen mit T1–T9 · geschätzter Bedarf (Weg B) erst mit Zielen und Schutzregeln.

**Als Nächstes zuerst: A362 „Gewohnheiten“ (Enrico 17.12., alle Antworten S1–S10 da, noch nichts gebaut).** Doc https://claude.ai/artifact/5JKw4rF3ZuJoyETSrVtuC8, PDF `docs/Arbeitspakete/A362_ES-zen_Gewohnheiten_einschaetzen.pdf`. Reihenfolge wie im Doc:
1. Datenschutzerklärung im Menü, Einwilligung vor dem ersten Eintrag, Löschen nur dieses Bereichs (auch ältere Stände im Gist, dessen Verlauf sonst bleibt)
2. Bereich mit Kacheln, Zählen und Warnung beim Mischen (gleicher Tag oder Vortag, auch bei Verordnetem)
3. Einordnung mit Quelle, frühe Hinweise, alkoholfreie Tage, Hilfe-Nummern
4. Fragebögen – vorher klären, ob AUDIT und ASSIST wörtlich in die App dürfen, sonst verlinken und nur Punkte eintragen
5. Bericht und Excel, ab Werk aus
6. Zucker und gesättigte Fette (erst ab 5 von 7 Tagen mit Essen, ohne Kalorien), danach „Arbeit und Erholung“ (Arbeitszeitgesetz vorher neu prüfen, Reform läuft)
Technik: eigenes Profilfeld wie `vitals` (nicht unter `entries`, sonst verwerfen ältere Fassungen es beim Abgleich); Muster ist `vitals.ts` mit `ui/Body.tsx`. Bier und Kaffee unter „Trinken“ zählen mit, nie doppelt. Beim Medikament ist nur die Gruppe Pflicht.

**Danach, in dieser Reihenfolge:** Tour und Hilfe mit Klick-Erklärung (Vorbild `web/src/components/Tour.tsx`, `ExplainMode.tsx`, `SpotPick` in `ui/Feedback.tsx`; „?“ in der Kopfzeile und in jedem Fenster, Karte als eigener `dialog`, damit sie über offenen Fenstern liegt) · Überblick je Workbook · Dashboard mit Erkenntnissen (ins Doc W11 aufnehmen) · Feedback vom iPhone über den Abgleich in den verbundenen Ordner.

**Austausch mit dem Auswertungs-Chat:** Ordner `Schreibtisch/privat/Briefe an Maike/ES-zen Austausch` (LIESMICH dort). `1 Für ES-zen` = Dateien zum Laden, `2 Aus ES-zen` = Sicherungen von Enrico, `Wunsch_*.md` = Wünsche an die App: dort nachsehen.

**Wartet auf Enrico:** Antworten T1–T9 im Doc „ES-zen – Workbooks verbinden und Hinweise geben“ (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ). Erst danach bauen, PDF davon nach `docs/Arbeitspakete/`.

**Offen:** Enricos Rückmeldung zum Foto einer echten Vitamintabelle · Stufe 2 (Bauplan oben) · N4 Gerichte, E6, PIN, Gast-Modus, Strichcode, App kleiner machen.

## Lehren (Nachtrag)
- **118:** Verstreuter Text (PSM 11) nennt Name und Wert nicht immer in der richtigen Reihenfolge. Nach der Lage ordnen, Neigung aus den Grundlinien messen – „möglichst wenige Zeilen“ als Maß verrutscht um genau eine Zeile.
- **119:** Schatten nimmt der Texterkennung die Namen, nicht die Zahlen. Licht örtlich ausgleichen hilft mehr als jede Nachbearbeitung des Texts.
