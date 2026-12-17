# A368 – Übergabe E-Sources (ES-zen: Feedback kommt von selbst im Ordner an)

Stand: 17.12.2026 · Chat A368 · Nächster Chat: **A369 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A369 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A368-Commit prüfen (443 erwartet; 442 zu A367 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen/Feedback“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Das Dashboard mit Erkenntnissen erst bauen, wenn Enricos Antworten T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Gebaut
1. **Feedback kommt von selbst an** (`src/model/post.ts`): Meldungen vom iPhone gehen verschlüsselt über ein zweites geheimes Gist „ES-zen Feedback“ an den Rechner mit dem verbundenen Ordner. Dort entsteht unter „2 Aus ES-zen“ › „Feedback“ je Meldung eine Textdatei, Bilder liegen daneben. Danach verschwindet die Meldung aus dem Gist.
2. Geändertes landet in derselben Datei. Gelöschtes bleibt liegen und wird als zurückgezogen gekennzeichnet.
3. Liste „Meldungen“: „unterwegs“ oder „liegt im Ordner ✓“. Das Senden von Hand steht unter „Lieber selbst senden“.
4. „Ordner verbinden“: Haken „Mein Feedback zu ES-zen hier ablegen“ (ab Werk an).
5. Drei Knöpfe nannten im Feedback Inhalte (eigenes Produkt, entfernte Kachel, eigene Frage). Sie haben jetzt neutrale Namen.
6. Datenschutz, Hilfe, Handbuch, Lastenheft, LIESMICH und die LIESMICH im Austausch-Ordner ergänzt.

## Selbst entschieden (Enrico kann es ändern)
- Ohne verbundenen Ordner verlässt keine Meldung das Gerät.
- Von Hand Gesendetes aus der Zeit vor A368 kommt nicht noch einmal.
- Jede Meldung geht nur in das GitHub-Konto des Profils, aus dem sie stammt.

## Geprüft
- 2434 Tests grün, 9 davon neu. In Chromium an der gebauten Fassung mit zwei getrennten Geräten und nachgebautem GitHub: melden mit Bild, ankommen, ändern, löschen, am Rechner melden, abschalten; hell und dunkel, 390 und 1200 Punkte, 320 ohne Querrollen.
- Bei GitHub nachgesehen: Die Abfrage „nur wenn geändert“ ist aus dem Browser erlaubt.
- **Nicht geprüft:** echtes iPhone/Safari, echtes GitHub mit Enricos Konto, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.
- **Grenze:** Die Meldung kommt an, sobald ES-zen am Rechner offen ist. Verschlüsselte ältere Stände bleiben im Verlauf des Gists.

## Einmal nötig (Enrico)
Am 17.12. war „2 Aus ES-zen“ noch leer, der Ordner also vermutlich noch nicht verbunden. Am Mac in Chrome: ES-zen › Menü › „Mit einem Ordner auf diesem Rechner“ › „ES-zen Austausch“ wählen. Auf beiden Geräten „Jetzt laden“, falls „Neue Fassung da“ erscheint.

## Danach
Dashboard mit Erkenntnissen und „An Tagen mit …“ (S10), beide warten auf T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ). Ohne Warten möglich: N4 Gerichte aus mehreren Lebensmitteln.

## Lehren
- **130:** Wird etwas, das bisher von Hand verschickt wurde, automatisch, müssen alle Stellen neu geprüft werden, die Inhalte nennen könnten (Beschriftungen von Knöpfen).
- **131:** Nichts Weiteres in das Haupt-Gist legen: Sein Verlauf steuert das Zusammenführen. Eigener Weg, eigenes Gist, je Meldung eine Datei.
