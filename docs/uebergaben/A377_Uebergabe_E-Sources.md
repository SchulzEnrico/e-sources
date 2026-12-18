# A377 – Übergabe E-Sources (ES-zen: „Als Gast“ im Menü-Kopf, Medikamente als CSV, Strichcode live, Alkohol am Produkt)

Stand: 18.12.2026 · Chat A377 · Nächster Chat: **A378 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A378 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A377-Commit prüfen (452 erwartet; 451 zu A376 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Aus „Danach“ ist nichts Festes mehr offen außer Stufe 2 – Stufe 2 nur, wenn Enrico es wünscht (Ziele und Schutzregeln nur zusammen, vorher Entscheidungs-Doc). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **451** zum A376-Commit grün (fertig 12:33). „2 Aus ES-zen“ leer.

## Gebaut
1. **„Als Gast“ im Kopf des Menüs** (Enrico 18.12. 12:36): `Sheet` hat jetzt `head` (Knopf vor Fragezeichen und Feedback). Im Menü oben rechts „Als Gast“ mit Schloss-Symbol (öffnet „Als Gast öffnen“), als Gast „Abmelden“ (meldet direkt ab, `leaveGuest`). Der Knopf unter „Abgleich“ ist weg. Hilfe: `gs-open` erkennt „Als Gast“, neu `gs-off`; Menü-Text in `PLACES`. Auch bei 340 px Breite passt der Kopf.
2. **Medikamente als CSV** (offen aus A375): `table.ts` legt mit Einwilligung und „Medikamente“ angetippt zwei Tabellen an – `Medikamente.csv` (Name, Stärke, Menge, Uhrzeiten, Wochentage/„täglich“/„bei Bedarf“, Art, seit/bis, Praxis, Vermerk, „aktuell“ bzw. „früherer Stand“ nach M11, „an x von y Tagen“) und `Medikamente_Einnahmen.csv` (jede abgehakte Einnahme, „geplant 08:00“ bzw. „bei Bedarf“). Nicht Abgehaktes steht nicht als Zeile da, nichts wird bewertet. Hilfe `ov-csv` ergänzt.
3. **Strichcode live mit der Kamera** (N2, offen aus A371): `ui/LiveScan.tsx`, `readFrame`/`canLive` in `ui/scan.ts`, `steady` in `model/barcode.ts`. Im Fenster „Strichcode“ oben „Strichcode mit der Kamera lesen“ (nur wenn der Browser es kann; Fotografieren wird dann ein normaler Knopf). Liest alle 0,2 s, erst `BarcodeDetector`, sonst `findCodes` (48 Linien, höchstens 1000 Punkte); gilt erst nach zwei gleichen Bildern; Kamera aus nach dem Lesen, mit „Kamera beenden“, beim Schließen und im Hintergrund; Tipp nach 12 s; Meldung am Ort, wenn die Kamera nicht freigegeben ist. Als Gast Hinweis „Nur dieses Mal“ (der Browser könnte sich die Freigabe merken – eine Spur außerhalb von ES-zen). Hilfe `code-live`, Datenschutz ergänzt.
4. **Alkohol (% vol) am eigenen Produkt** (Enrico 18.12. 13:18, alkoholfreies Bier): Feld im Formular unter den Nährwerten, Essen und Trinken, mit „<“ (`food.vol: Val`). `volFor` in `habitRate.ts` nimmt die Angabe vor der Schätzung aus dem Namen; „< 0,5“ wird mit 0,5 gezählt. Essen zählt nur mit Angabe laut Packung (`declared`), Zutaten selbst gekochter Gerichte weiter nicht. `cleanFoods` prüft 0–100. Open Food Facts liefert `alcohol_100g` mit (markiert „bitte prüfen“). Hilfe `ka-vol`.
5. Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regel Live-Kamera), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- Kopf-Knopf links vom Fragezeichen (Reihenfolge X · Titel · Als Gast · ? · Feedback).
- In den Medikamenten-Tabellen keine Zeilen für nicht Abgehaktes (Schutzregel: kein „verpasst“); Empfehlungen ohne Zahl und Praxen nicht als eigene Tabelle.
- Alkoholfreies Bier mit „< 0,5“ zählt mit 0,5 % (500 ml ≈ 2 g Alkohol) unter „Gewohnheiten“ und damit auch für „Tage ohne Alkohol“ – lieber zu viel als zu wenig. Wer 0,0 % einträgt, hat keinen Alkohol. Lässt sich ändern, wenn Enrico es anders will.
- Live-Kamera ist der erste Weg im Fenster „Strichcode“, wenn der Browser sie kann.

## Geprüft
- ES-zen: **274 Tests grün** (34 Dateien), neu `a377.test.ts` (14: Alkohol am Produkt vor dem Namen, „<“, Essen laut Packung, Datei 0–100, Open Food Facts, Hilfe; Kopf-Knopf, Knopf unter „Abgleich“ weg, Hilfe; CSV nur angetippt und mit Einwilligung, Plan/Einnahmen/früherer Stand, kein „verpasst“; `steady`, Kamera geht aus und speichert nichts, Hilfe). Erwartet im ganzen Lauf: **2523**. `tsc` sauber, Probebau sauber (App 840 KB, gepackt 284 KB).
- Im eingebauten Browser (Entwicklungs-Server): Menü-Kopf breit und 340 px, „Als Gast“ öffnet das Fenster, Fenster „Strichcode“ mit neuer Anordnung, Tab-Reihenfolge, Meldung bei gesperrter Kamera am Ort – ohne Fehler. **Das echte Kamerabild ging dort nicht** (der eingebaute Browser gibt keine Kamera frei).
- Tests in der Linux-VM: In `$HOME/lx` `@esbuild/linux-arm64@0.25.12` und `@rollup/rollup-linux-arm64-gnu@4.68.8` installieren (in A377 neu nötig, die VM war leer), dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild npx vitest run es-zen`.
- **Nicht geprüft:** Live-Kamera auf iPhone/Mac mit echter Packung; Gast-Modus mit echtem Gist (Abmelden, Service Worker, Zwischenablage, automatisches Abmelden); kleine Ringe, Medikamente und Praxen (A375); Ringe/Ärztliche Empfehlungen/PIN (A374) im Browser; echte Antwort von Open Food Facts; echtes GitHub; echter Ordner in Chrome; Sprachausgabe; Ausfüllen der PDFs; Medikamenten-CSV in Excel geöffnet.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Menü öffnen → oben rechts neben ? und Feedback „🔒 Als Gast“; antippen → Fenster „Als Gast öffnen“. Unter „Abgleich“ steht kein Gast-Knopf mehr.
2. Als Gast (siehe Prüfliste A376) Menü öffnen → oben rechts „Abmelden“; antippen → Seite „Abgemeldet“.
3. Überblick › „Medikamente“ antippen › „Tabellen für Excel“ → im ZIP „Medikamente.csv“ und „Medikamente_Einnahmen.csv“, in Excel lesbar (Umlaute, Spalten).
4. iPhone: Eintragen › Essen › „Strichcode“ › „Strichcode mit der Kamera lesen“ → Kamera erlauben, Packung quer in den Rahmen → Nummer erscheint, Kamera geht aus.
5. Dasselbe am Mac in Chrome (eingebaute Kamera) und „Kamera beenden“ ausprobieren.
6. Eigenes Getränk „Bier alkoholfrei“ anlegen, „Alkohol (% vol)“ mit „<“ und 0,5 → eintragen → unter „Gewohnheiten“ als Alkohol mit rund 2 g je 500 ml; dasselbe mit 0 → kein Alkohol.
7. Während die Kamera läuft, zu einer anderen App wechseln → zurück: Kamera aus, Satz „Die Kamera ist aus …“.

## Danach
Keine festen Punkte mehr offen. Möglich: Stufe 2 (Z1–Z9, Ziele mit Schutzregeln und Ausnahmesituation – vorher Entscheidungs-Doc; die Ausnahmesituation muss `ringsOf`, `openOf`, `lineOf` und die Tagesziele leer lassen), Schritt 3/4 aus Doc A361 (Körperwerte aus Screenshot, Kurzbefehl fürs iPhone). Dashboard mit Erkenntnissen wartet auf T1–T9.

## Lehren
- **149:** Ein Knopf im Fensterkopf gehört als eigener Platz in `Sheet` (`head`), nicht als absolut gesetztes Element – so bleiben Tab-Reihenfolge, Hilfe und schmale Breiten richtig.
- **150:** Kamera-Zugriff im Gast-Modus hinterlässt eine Spur im Browser (gemerkte Freigabe), die ES-zen nicht löschen kann – deshalb vorher sagen, was zu wählen ist.
- **151:** Die Linux-VM kann zwischen zwei Chats leer sein: `$HOME/lx` vor dem ersten Testlauf prüfen.
