# A365 – Übergabe E-Sources (ES-zen: Zucker und Fett, Arbeit und Erholung)

Stand: 17.12.2026 · Chat A365 · Nächster Chat: **A366 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A366 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md`. Den Lauf zum A365-Commit prüfen (440 erwartet; 439 zu A364 war grün). Dann **Tour und Hilfe** für ES-zen bauen (Wunsch Enrico 17.12. 06:42, Klick-Erklärung; Stand im Nachtrag von `A356_Uebergabe_E-Sources.md`). Die Schutzregeln aus Doc A362 gelten weiter fest.

## Gebaut (Schritt 6, damit ist Doc A362 umgesetzt)
1. **Zucker und gesättigte Fette** (`model/foodHints.ts`): Schnitt der 7 Tage bis gestern, ab 5 Tagen mit Essen, „geschätzt“, ohne Kalorien, mit dem Satz „Iss deshalb nicht weniger“. Zucker aus Obst, Gemüse und Milch ist herausgerechnet.
2. **Bereich „Arbeit und Erholung“** (`model/work.ts`, `ui/Work.tsx`): Beginn, Ende, Pause; Kachel „Schlaf“ öffnet den vorhandenen Eintrag. Hinweise direkt am Arbeitstag: über 10 Stunden, Pausen, unter 11 Stunden Ruhezeit, 55 Stunden in 7 Tagen. Schlaf nur im Vergleich mit den vier Wochen davor.
3. **Hinweise gesammelt** (`model/tips.ts`, `ui/Tips.tsx`): oben im Überblick, jeder mit Bereich und Quelle, zugeklappt. „Gelesen“ lässt ihn vier Wochen ruhen, „Hinweise einstellen“ schaltet einzeln ab.
4. Überblick, PDF und Tabelle „Arbeit_und_Erholung.csv“, ab Werk an, ohne Einordnung. Datenschutz, Handbuch, Lastenheft und LIESMICH ergänzt.

## Selbst entschieden (Enrico kann es ändern)
- Ein Hinweis zu Zucker oder Fett kommt nur, wenn Anteil **und** Menge über dem Richtwert liegen. Nur der Anteil träfe Menschen, die wenig essen.
- Kein Hinweis dazu unter 1.500 kcal im Schnitt (Grenze von Claude, keine amtliche), bei Untergewicht, unter 19 und bei ausgeblendeten Nährwerten.
- Er steht nur im Überblick, nie am Essen selbst.
- Schlaf: „deutlich weniger“ heißt mindestens eine Stunde, bei mindestens 5 und davor 10 eingetragenen Nächten.

## Arbeitszeitgesetz (17.12. geprüft)
§ 3 (8, höchstens 10 Stunden), § 4 (30 Minuten über 6, 45 über 9 Stunden), § 5 (11 Stunden, in einigen Berufen 10). Zuletzt geändert 23.10.2024. Die Reform (Woche statt Tag) ist ein Entwurf vom Juni 2026, weder Kabinett noch Bundestag haben sie beschlossen. Vor größeren Änderungen an diesem Teil neu prüfen.

## Geprüft
- 2414 Tests grün, 16 davon neu. In Chromium an der gebauten Fassung durchgespielt: dunkel 390 und 320, hell 390 und 1200 Punkte; Eintragen, Ändern, Überschneidung, Löschen, Rückgängig, neu laden, PDF.
- **Nicht geprüft:** iPhone/Safari, echtes GitHub, aus A364 das Ausfüllen der PDFs in Vorschau, Acrobat und auf dem iPhone.
- **Wichtig:** Erst alle Geräte auf die neue Fassung bringen, bevor du Arbeitszeiten auf mehreren einträgst.

## Danach
Überblick je Workbook · Dashboard mit Erkenntnissen · Feedback vom iPhone · „An Tagen mit …“ (S10, mit den Hinweisen aus den Workbooks). Wartet auf Enrico: T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ).

## Lehren
- **125:** Ein Richtwert in Prozent braucht eine Menge daneben, sonst trifft er die Falschen.
- **126:** Neue Karten immer bei 320 Punkten mit langem Namen und langer Zahl ansehen: Der Titel brach Buchstabe für Buchstabe um, kein Test sah es.
