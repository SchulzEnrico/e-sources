# A364 – Übergabe E-Sources (ES-zen: Fragebögen, Ziel, Bericht, Cannabis)

Stand: 17.12.2026 · Chat A364 · Nächster Chat: **A365 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A365 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln zu Gewohnheiten) und das Doc https://claude.ai/artifact/5JKw4rF3ZuJoyETSrVtuC8 (PDF `docs/Arbeitspakete/A362_ES-zen_Gewohnheiten_einschaetzen.pdf`). Den Lauf zum A364-Commit prüfen (439 erwartet; 438 zu A363 war grün). Dann **Schritt 6** bauen. Die Schutzregeln im Doc gelten fest.

## Gebaut
1. **Schritt 4, Fragebögen** (`model/screen.ts`, `ui/Screen.tsx`): AUDIT wörtlich, Frage für Frage; Fagerström und ASSIST verlinkt, nur Punkte. Angebot am Hinweis, höchstens alle 92 Tage (`seen`, Schlüssel `bogen:…`). Gespeichert wird erst nach „Ergebnis merken“, nur Tag und Punkte.
2. **Ausfüllbares PDF** (Enrico 16:39): `auditPdf` in `report.ts`, Felder in `pdf.ts` (`fields`). Leer oder mit den Antworten aus der App.
3. **Ziel „Tage ohne Alkohol“** (`aims.ts`, `habitSet.free`): 7 Tage bis gestern, nur Tage mit Einträgen. `freeGate` sperrt ab AUDIT 15 oder ASSIST Alkohol 27.
4. **Schritt 5, Bericht und Tabellen:** Kategorie `gewohn`, ab Werk aus, je Stoff abwählbar, ohne Einordnung.
5. **Wünsche aus dem Chat:** Größe und Alkoholgehalt erst im Fenster, immer änderbar; Kachel „Schnaps“; „Bier 0,5 l“ entfällt; Cannabis geraucht, vaporisiert, gegessen, mit Gramm, THC, CBD und üblichen Werten; fast reines CBD ohne Hinweis zur Abhängigkeit.

## Selbst entschieden (Enrico kann es ändern)
- AUDIT-Grenzen 8 und 15 nach auditscreen.org. Das WHO-Heft von 2001 teilt feiner ein (8, 16, 20).
- Über 81 g Alkohol in 7 Tagen gibt es das Ziel erst nach dem AUDIT. Steht so nicht im Doc, folgt aber aus „nie zum plötzlichen Aufhören raten“.
- „Fast rein“ heißt: THC angegeben, höchstens 0,3 %, CBD höher. Ohne THC-Angabe gilt es als normales Cannabis.
- `CONSENT` bleibt 1: Das Merken eines Ergebnisses ist jedes Mal ein eigener, erklärter Schritt. Der Einwilligungstext nennt es für Neue.

## Rechte (17.12. geprüft)
- **AUDIT:** gemeinfrei, frei nutzbar ohne Gebühr, nicht wesentlich ändern, WHO nennen (auditscreen.org/about/faqs). Wortlaut: „German version 1 (Lübeck)“, dieselbe wie in der S3-Leitlinie.
- **Fagerström:** Das englische Original darf laut NIH frei wiedergegeben werden. Die deutsche Testausgabe verkauft Hogrefe, zum deutschen Wortlaut gibt es keine klare Auskunft. Deshalb verlinkt. Das PDF des BIÖG war am 17.12. nicht erreichbar (502), deshalb steht die Uni Würzburg als zweiter Link dabei.
- **ASSIST:** Erlaubnis nötig (WHO, Adelaide University). Deutsche Fassung 3.1 liegt im ASSIST Portal unter „Other languages“, ist für ein Gespräch gedacht. Ob sie ausfüllbar ist, ist offen; die englischen sind es.

## Geprüft
- 2398 Tests grün, 15 davon neu. In Chromium an der gebauten Fassung durchgespielt, dunkel und hell, 320, 390 und 1200 Punkte.
- PDF: Aufbau mit qpdf, alle 13 Felder mit pypdf gelesen.
- **Nicht geprüft:** iPhone/Safari, echtes GitHub, Ausfüllen und Mitrechnen in Vorschau, Acrobat und auf dem iPhone.
- **Wichtig:** Erst alle Geräte auf die neue Fassung bringen. Eine ältere wirft Ergebnisse, Ziel und übliche Werte beim Ändern der Einstellungen weg.

## Danach: Schritt 6
- Zucker und gesättigte Fette (ab 5 von 7 Tagen mit Essen, „geschätzt“, ohne Kalorien zu nennen, nie zu weniger Essen raten, einzeln abschaltbar).
- Danach „Arbeit und Erholung“ als eigener Eintrag (nicht unter „Gewohnheiten“). Arbeitszeitgesetz §§ 3 bis 5 vorher neu prüfen, eine Reform ist in Arbeit. Eigenes Feld am Profil, nicht unter `entries`.

Dann weiter wie im Nachtrag von `A356_Uebergabe_E-Sources.md`: Tour und Hilfe · Überblick je Workbook · Dashboard mit Erkenntnissen · Feedback vom iPhone. Wartet auf Enrico: T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ).

## Lehren
- **123:** Ein neues Feld zu einem geschützten Bereich gehört in dessen Behälter (`habitSet`). Dann greifen Einwilligung, Löschen, Abgleich und Ordnersperre von selbst.
- **124:** Vor einem Ziel prüfen, ob es jemanden zu etwas Gefährlichem bringt, nicht nur, ob es gut gemeint ist.
