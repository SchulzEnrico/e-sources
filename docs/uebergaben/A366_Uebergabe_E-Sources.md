# A366 – Übergabe E-Sources (ES-zen: Tour und Hilfe mit Klick-Erklärung)

Stand: 17.12.2026 · Chat A366 · Nächster Chat: **A367 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A367 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A366-Commit prüfen (441 erwartet; 440 zu A365 war grün). Dann **Überblick je Workbook** bauen (Wunsch Enrico 17.12. 06:52). Die Schutzregeln aus Doc A362 gelten weiter fest.

## Gebaut
1. **Fragezeichen** in der Kopfzeile, auf der Startseite und in jedem Fenster (Alt/⌥+H, Menü › „Hilfe zu ES-zen“). Es öffnet die Hilfe zu genau dieser Stelle.
2. **Rundgang** je Seite und je Fenster. In Fenstern entsteht er aus dem, was gerade zu sehen ist.
3. **Erklären durch Antippen:** löst nichts aus, Räder stehen still, Eingaben bleiben. „Mehr dazu“ springt zum Thema.
4. **Alle Themen** mit Suche, dazu Fragen wie „Wo liegen meine Einträge?“.
5. **Angebot beim ersten Mal** auf „Eintragen“, je Gerät einmal. Es steht auch bei bestehenden Profilen einmal da.
6. Alle Texte an einer Stelle: `model/guide.ts`. Ein Test verlangt für jedes Fenster einen Eintrag.

## Nebenbei behoben
- Feedback nannte seit A361 als Ort immer „Startseite“ (Seiten sind keine Rad-Knöpfe mehr). Meldungen von A361 bis A365 haben deshalb einen falschen Ort. `ZEN_VERSION` stand noch auf A363.
- „Stelle zeigen“ ohne offenes Fenster: Der Streifen mit „Abbrechen“ war nicht zu sehen.
- Nach dem Anlegen des ersten Profils beginnt die Seite oben.

## Selbst entschieden (Enrico kann es ändern)
- Kein Rundgang startet von selbst.
- „Wenn es zu viel wird“ steht auch in der Hilfe ganz oben: Wer in Not auf „Hilfe“ tippt, soll dort richtig sein.
- Auf dem Telefon erklärt schon der erste Tipp (in E-Sources zeigt er nur den Namen).
- Bei 320 Punkten Breite zeigt das Menü nur den Avatar, sonst läge das Fragezeichen auf dem Logo.

## Geprüft
- 2419 Tests grün, 5 davon neu. In Chromium an der gebauten Fassung: 390 und quer 844 dunkel, 320 und 1200 hell; alle Rundgänge, Erklären auf Seite und im Fenster, Esc, Suche, Feedback. Jedes Bedienelement in rund 45 Fenstern und Ansichten hat eine Erklärung.
- **Nicht geprüft:** iPhone/Safari (vor allem Erklären durch Antippen bei Datumsfeldern), Sprachausgabe, echtes GitHub, Ausfüllen der AUDIT-PDFs.
- **Grenze:** Auf sehr kleinen Flächen verdeckt die Karte eine hohe Stelle zum Teil („Dazu“ bei 320 Punkten und quer, „Schlüssel von GitHub“ quer).

## Danach
Überblick je Workbook · Dashboard mit Erkenntnissen · Feedback vom iPhone · „An Tagen mit …“ (S10). Wartet auf Enrico: T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ).

## Lehren
- **127:** Beim ersten Zeichnen steht das eben geschlossene Fenster noch im Dokument. Wer dort etwas einhängt, hängt es an ein verschwindendes Fenster: erst nach dem Einhängen nachsehen.
- **128:** Wer Bedienelemente umbaut, sucht auch nach Stellen, die sie über CSS-Ausdrücke lesen (`placeNow`). Kein Test merkte es fünf Fassungen lang.
