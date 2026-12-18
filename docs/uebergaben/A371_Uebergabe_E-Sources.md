# A371 – Übergabe E-Sources (ES-zen: Strichcode)

Stand: 18.12.2026 · Chat A371 · Nächster Chat: **A372 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A372 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A371-Commit prüfen (446 erwartet; 445 zu A370 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen/Feedback“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Das Dashboard mit Erkenntnissen erst bauen, wenn Enricos Antworten T1–T9 da sind. Fehlen sie noch: Suche mit anderen Wörtern für dasselbe Lebensmittel („Rotwein“ → Wein), danach App verkleinern. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf 445 grün. „2 Aus ES-zen“ war am 18.12. um 07:10 leer (es gibt auch keinen Unterordner „Feedback“), also kein Feedback. T1–T9 sind im Doc unbeantwortet, ohne Kommentare.

## Gebaut
1. **Fenster „Strichcode“** (N2 aus der Spezifikation A352): auf der Seite „Eintragen“ bei Essen und Trinken als eigener großer Knopf, dazu in „Aus der Liste wählen“. Strichcode fotografieren, ein Bild wählen oder die Ziffern eintippen (Prüfziffer wird geprüft, mit Hinweis auf Tippfehler).
2. **Eigener Strichcode-Leser** `model/barcode.ts` ohne Bibliothek: EAN-13, EAN-8, UPC-A, quer und längs, Schwelle aus der Umgebung gegen Spiegelung, Linien doppelt so fein aufgelöst. Ein Code gilt erst, wenn zwei Linien ihn gleich lesen. Im Browser zuerst der `BarcodeDetector` (Chrome, Android), sonst der eigene Leser (Safari auf dem iPhone kennt keinen). Das Dosenfoto der Spezifikation (4337256949842, hochkant, mit Punkteraster) wird bei 1600, 1000 und 700 Bildpunkten gelesen, die drei anderen Testfotos ergeben keinen falschen Treffer.
3. **Wiederfinden:** Gibt es ein eigenes Produkt mit dem Code, steht es sofort da: „Eintragen“, „Als Kachel zeigen“, „Produkt ansehen oder ändern“. Die Ziffern im Suchfeld der Liste finden es ebenso.
4. **Open Food Facts** `model/openFood.ts`: nur auf Antippen, jedes Mal neu, nur die Nummer, ohne Anmeldedaten und Herkunftsseite. Name (mit Marke), Werte je 100 g/ml, Dose oder Portion als Vorschlag. Die Werte kommen **markiert** ins Formular und werden nie ungeprüft gespeichert. Am Produkt merkt `from: 'off'` die Quelle, angezeigt mit „© Open Food Facts contributors, Lizenz ODbL“.
5. **Formular „Eigenes Produkt“:** Feld „Strichcode“ (freiwillig). Steht der Code mit im Foto der Nährwerttabelle, wird er von selbst eingetragen. „Leere Felder von Open Food Facts füllen“ ergänzt nur Leeres. Ein Code gehört zu genau einem Produkt.
6. Datenschutz um Open Food Facts ergänzt (Stand 18.12.2026), Hilfe (Fenster und 9 Themen, Rundgang auf „Eintragen“), Handbuch, LIESMICH, Lastenheft. Neues Symbol `barcode` im Symbolsatz.
7. Auf Enricos Wunsch eine **Kurzbeschreibung von ES-zen** als Doc: https://claude.ai/artifact/MZrVyE8tnbvhnCuAJ5w3gQ

## Selbst entschieden (Enrico kann es ändern)
- Strichcode aus einem Foto statt laufender Kamera: geht überall gleich, auch in Safari auf dem iPhone. Eine Live-Kamera wäre ein eigener späterer Schritt.
- Open Food Facts wird nie von selbst gefragt, auch nicht nach dem Lesen. So sieht man vorher, dass nur die Nummer hinausgeht.
- Gerichte bekommen keinen Strichcode.
- Doppelter Code: Speichern geht nicht, die Meldung nennt das andere Produkt.

## Geprüft
- 2460 Tests grün, 11 davon neu (Prüfziffer, gezeichnete Codes scharf, unscharf, schief und gedreht, Rauschen und Text ohne Treffer, echtes Dosenfoto groß und klein, Antwort von Open Food Facts, Fehlerfälle, nur die Nummer geht hinaus, Code am Produkt samt Abgleich).
- In Chromium an der gebauten Fassung, 390 dunkel und 320 hell ohne Querrollen: Dosenfoto → „Das ist Pils alkoholfrei“ → Eintragen; falsche Prüfziffer; unbekannte Nummer → Open Food Facts (nachgebaut) → Formular mit 8 markierten Werten → angelegt mit Code und Quelle; nicht gefunden; Suche mit Ziffern. Bei 1200: Tastatur bis zum Knopf, Reihenfolge im Fenster, Esc mit Fokus zurück; Foto der Nährwerttabelle trägt den Code mit ein (8 von 8 Werten). Abfragen gingen nur nach Antippen hinaus.
- **Nicht geprüft:** die **echte** Antwort von Open Food Facts und ob deren Server die Abfrage aus dem Browser erlaubt (CORS). Die Arbeitsumgebung kommt nicht hin, und das Öffnen im eingebauten Browser hat der automatische Modus gesperrt. Dazu weiter offen: echtes iPhone/Safari, echtes GitHub mit Enricos Konto, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.

## Einmal nötig (Enrico)
- Nach dem Hochladen auf dem iPhone: „Jetzt laden“, dann Eintragen › Trinken › „Strichcode“ und die Pils-Dose fotografieren. Dann eine Packung, die du noch nicht angelegt hast, und „Bei Open Food Facts nachsehen“. Kommt „hat gerade nicht geantwortet“, obwohl Internet da ist, liegt es an CORS. Das bitte als Feedback melden.
- Weiter von A370: am Mac in Chrome ES-zen › Menü › „Mit einem Ordner auf diesem Rechner“ › „ES-zen Austausch“ wählen.

## Danach
Dashboard mit Erkenntnissen und „An Tagen mit …“ (S10) warten auf T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ). Ohne Warten möglich: andere Wörter für dasselbe Lebensmittel in der Suche (Rotwein, Weißwein → Wein), App verkleinern, PIN für Workbooks, Gast-Modus, später eine Live-Kamera für den Strichcode.

## Lehren
- **136:** Ein Leser für Bilder bekommt echte Fotos als Prüffall, nicht nur gezeichnete. Ausschnitte als rohe Graustufen mit gzip in `testdata/` reichen und brauchen keine Bildbibliothek.
- **137:** Was Daten nach draußen schickt, fragt nur auf Antippen und sagt am Knopf, was hinausgeht. Die Antwort fremder Datenbanken kommt markiert ins Formular, nie direkt ins Produkt.
- Hinweis zum Testen: `node_modules` im Repo sind für den Mac. In der Linux-Umgebung eine Kopie ohne `node_modules` anlegen und dort `npm ci`. Für die Tests zu Baulauf und Briefkasten brauchen `.gitignore` und `.github/workflows` mit in die Kopie.
