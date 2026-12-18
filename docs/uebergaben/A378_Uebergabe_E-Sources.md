# A378 – Übergabe E-Sources (ES-zen: Kacheln teilen, Packung, Live-Kamera verbessert)

Stand: 18.12.2026 · Chat A378 · Nächster Chat: **A379 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A379 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A378-Commit prüfen (453 erwartet; 452 zu A377 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Wichtig: Enrico meldete „Strichcode live abscannen geht nicht“ – die Verbesserung aus A378 ist am iPhone noch nicht geprüft; seine Rückmeldung dazu zuerst. Stufe 2 nur, wenn Enrico es wünscht (Ziele und Schutzregeln nur zusammen, vorher Entscheidungs-Doc). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **452** zum A377-Commit grün (fertig 13:28). „2 Aus ES-zen“ leer.

## Entschieden
Doc **„A378 – ES-zen: Kacheln teilen“** https://claude.ai/artifact/LMQAWvYKwHTGQVEkWKRtP5 (PDF `docs/Arbeitspakete/A378_ES-zen_Kacheln_teilen.pdf`). Enrico 13:29 „Das soll über das Teilen Menü gehen“, „nach deinem Vorschlag bauen“, 13:31 „Das mit dem QR Code ist auch gut“ – TL1–TL10 wie Vorschlag.

## Gebaut
1. **Kacheln teilen** (`model/share.ts`, `ui/Share.tsx`): Kachel-Menü › „Teilen …“ (nur `canShare`: eigene Produkte, Gerichte, Mischungen, Pool-Kacheln mit eigener Größe). Fenster „Kachel teilen“: „Teilen …“ öffnet das Teilen-Menü mit Link `…/es-zen/#kachel=z…` (deflate-raw, base64url; ohne CompressionStream „j…“ ungepackt), darunter QR-Code und „Link kopieren“; ohne Teilen-Menü wird kopiert. Über 2.000 Zeichen oder mehrere Kacheln → Datei (`ES-zen_Kachel…json`, `app: es-zen-kachel`) über `ui/out.ts`. „An „…“ geben“ für andere Profile am Gerät (`giveTo`). Satz „Wer den Link hat, sieht Name und Werte dieser Kachel.“ immer sichtbar.
2. **Mehrere Kacheln teilen**: Menü › „Einträge und Kacheln“ › „Mehrere Kacheln teilen“ mit Häkchen.
3. **Empfangen**: `useReceived` liest `#kachel=` beim Start und bei `hashchange`; „Datei laden“ erkennt Kachel-Dateien (`readShare` → `offerShare`). Fenster „Geteilte Kachel“ mit Werten, Strichcode, Alkohol, Zutaten, OFF-Hinweis und „bitte prüfen“; gleicher Strichcode → „Meins behalten“/„Geteiltes übernehmen“, gleicher Name → „Trotzdem anlegen“ („… (geteilt)“)/„Nicht anlegen“; Profilwahl bei mehreren Profilen; „Als Gast übernehmen“ (Vorschau wartet, bis die Gast-Sitzung steht); „Nicht übernehmen“. `takeShare`: neue Kennungen, Zutaten-Verweise umgeschrieben, Feld `food.shared` (Tag), Anker danach aus der Adresse entfernt. Ein Link mit `#kachel=` richtet den Service Worker nicht ein.
4. **Einheit „Packung“** (Enrico 13:39, Tetrapak): `pk` in `UNITS` und `SHARE_OF`; Getränke: Glas, Tasse, Becher, Flasche, Dose, Packung, Drink; Essen mit Packung. Open Food Facts bzw. Foto ab 750 ml → Packung.
5. **Live-Kamera** (Enrico 13:39 „live abscannen geht nicht“): Video mit `autoPlay` (Safari), Full-HD angefragt, `readFrame` liest abwechselnd den Ausschnitt um den Rahmen (`cropOf`: 90 % × 60 %, volle Auflösung bis 1600 Punkte) und das ganze Bild, 64 Linien; Tipp „etwa 20 cm Abstand“.
6. Hilfe (3 Orte, 11 Themen), Datenschutzerklärung „Kacheln teilen“, Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regeln), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- „Mehrere Kacheln teilen“ steht im Menü unter „Einträge und Kacheln“ (ein Fenster „Eigene Produkte“ gibt es nicht).
- Eine einzelne gewählte Kachel geht auch über „Mehrere Kacheln teilen“ als Link.
- Kein Absender-Name; im Formular „Als geteilte Kachel erhalten am …“.
- Getränke haben zusätzlich „Becher“ (z. B. Coffee to go, Joghurtdrink).

## Geprüft
- ES-zen: **290 Tests grün** (35 Dateien), neu `a378.test.ts` (16). Erwartet im ganzen Lauf: **2539**. `tsc` sauber, Probebau sauber (App 861 KB, gepackt 290 KB). Der ganze Testlauf aller Teile lief in der VM nicht (zu lang für einen Aufruf) – im Lauf 453 prüfen.
- Im eingebauten Browser (Entwicklungs-Server, Profil „Test“): Kachel-Menü mit „Teilen …“, Fenster „Kachel teilen“ mit QR-Code (Link 320 Zeichen), Link als Empfänger geöffnet → Vorschau mit Werten und Strichcode-Konflikt, „Geteiltes übernehmen“ → Werte ersetzt, `shared` gesetzt, Anker entfernt; „Mehrere Kacheln teilen“; „Packung“ im Formular – ohne Fehler. Testdaten wieder entfernt.
- Tests in der Linux-VM: In `$HOME/lx` `@esbuild/linux-arm64@0.25.12` und `@rollup/rollup-linux-arm64-gnu@4.68.8` (war wieder leer), dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild npx vitest run es-zen`.
- **Nicht geprüft:** Teilen-Menü auf iPhone/iPad (echtes `navigator.share`), QR-Code mit der iPhone-Kamera abscannen, Datei per AirDrop laden, „Als Gast übernehmen“ mit echtem Gist; **Live-Kamera am iPhone und Mac mit echter Packung (Enricos Meldung)**; alkoholfreies Bier mit „< 0,5“ unter Gewohnheiten; Medikamenten-CSV in Excel; Gast-Modus mit echtem Gist; kleine Ringe, Medikamente und Praxen; Ringe/Ärztliche Empfehlungen/PIN aus A374; echte Antwort von Open Food Facts; echtes GitHub; echter Ordner in Chrome; Sprachausgabe; Ausfüllen der PDFs.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. iPhone: Eintragen › Trinken › „Strichcode“ › „Strichcode mit der Kamera lesen“ → Packung quer in den Rahmen, etwa 20 cm → Nummer erscheint? Wenn nicht: Was steht unter dem Bild?
2. „Eigenes Getränk anlegen“ → unter „Womit zählst du es?“ steht „Packung“ (auch „Becher“).
3. Eigene Kachel lange drücken › „Teilen …“ → Teilen-Menü öffnet sich mit einem Link; QR-Code darunter.
4. QR-Code mit dem iPad abscannen → ES-zen öffnet „Geteilte Kachel“ mit Werten → „Übernehmen“ → Kachel steht da, im Formular „Als geteilte Kachel erhalten heute“.
5. Dieselbe Kachel noch einmal empfangen → „Diesen Strichcode hat schon …“ mit „Meins behalten“/„Geteiltes übernehmen“.
6. Menü › „Mehrere Kacheln teilen“ → zwei Häkchen → „2 teilen …“ → „Als Datei teilen …“; am anderen Gerät Menü › „Datei laden …“ → Vorschau.

## Danach
Rückmeldung zur Live-Kamera am iPhone. Möglich: Stufe 2 (Z1–Z9, vorher Entscheidungs-Doc), Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen wartet auf T1–T9.

## Lehren
- **152:** Safari auf dem iPhone liefert einem `<video>` mit Kamera-Stream ohne `autoPlay` oft keine Bilder – `autoPlay`, `playsInline`, `muted` immer zusammen.
- **153:** Live-Bilder nicht als Ganzes verkleinern, sondern den Ausschnitt um den Rahmen in voller Auflösung lesen – sonst fehlen dem Strichcode die Punkte je Strich.
- **154:** Was über einen Link an fremde Geräte geht, gehört hinter „#“ (nie an den Server) und darf dort keinen Service Worker einrichten.
