# A379 – Übergabe E-Sources (ES-zen: Kachel austauschen, Menge und Einheit vom letzten Mal)

Stand: 18.12.2026 · Chat A379 · Nächster Chat: **A380 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A380 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A379-Commit prüfen (454 erwartet, **2548 Tests**; 453 zu A378 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Enricos Rückmeldung zu „Kachel austauschen“ und „Menge und Einheit vom letzten Mal“ am iPhone zuerst. Offen ist seine Antwort, ob Medikamente über den Strichcode kommen sollen (dann vorher Entscheidungs-Doc). Stufe 2 nur, wenn Enrico es wünscht (Ziele und Schutzregeln nur zusammen, vorher Entscheidungs-Doc). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **453** zum A378-Commit grün (fertig 13:47; Testzahl im Protokoll nur angemeldet lesbar, `npm test` grün). „2 Aus ES-zen“ leer. Enrico 13:55: **„Strichcode live geht.“** (A378-Verbesserung am iPhone bestätigt.)

## Rückmeldungen Enrico
- 13:55: „Wenn ich eine Kachel ändern möchte, weil ich z.B. eine neue Hafermilch habe, die ich schon angelegt habe. Dann kann ich das nicht speichern … wenn ich die Kachel das nächste mal öffne, ist wieder die alte Hafermilch drin.“ – Am Entwicklungs-Server ließ sich ein Speicherfehler weder bei eigenen Produkten noch bei Mischungen nachstellen (Name, Werte, Zutaten blieben). Ursache sehr wahrscheinlich: Kachel aus der **Liste** (Pool) – „Anpassen“ öffnet dort nur Name und Größe, Nährwerte/Sorte ließen sich gar nicht hinterlegen. Dazu fehlte ein Weg, eine schon angelegte Sorte auf die Kachel zu legen.
- 13:59: „wenn ich ml, anstatt Tasse angegeben habe, dass er sich das merkt und nicht dass er immer auf Tasse zurück springt. Das Ding soll meine Gewohnheiten unterstützen. Das gleiche gilt auch bei Essen.“ – Ursache: `lastOf` suchte den letzten Eintrag nur über den **Namen**; nach Umbenennen/Austauschen sprang es auf die erste Einheit. Unter „Dazu“ kam jede Zutat immer mit der Grundeinheit.
- 13:59: „Funktioniert Medikamente anlegen eigentlich auch über den Strichcode?“ – Nein, im Chat beantwortet (Packungen tragen PZN als Code 39 bzw. DataMatrix, der Leser kann nur EAN/UPC; zur PZN gibt es keine freie Namensdatenbank). Bau nur auf Wunsch, vorher Entscheidungs-Doc.

## Gebaut
1. **Kachel austauschen** (`ui/Swap.tsx`, `swapTile` in `data.ts`): Kachel-Menü › „Austauschen – andere Sorte“ (Essen, Trinken, auch Pool-Kacheln) → Fenster „Kachel austauschen“: eigenes Produkt wählen (Suche, Nährwerte, Hinweis „hat schon eine Kachel – die wandert hierher“) oder „Neue Sorte anlegen“ (FoodForm mit `onMade` und `madeText` „Anlegen und Kachel austauschen“). Kachel bleibt an ihrer Stelle, bekommt Name/Einheiten/`ref` des Produkts, `per` fällt weg, alte Kennung nach `was` (höchstens 8), zweite Kachel desselben Produkts wird entfernt; Einträge bleiben. Meldung am Ort („ausgetauscht ✓“, 0,6 s).
2. **Menge und Einheit vom letzten Mal**: `lastOf(profile, tile)` über `tile.ref` und `tile.was`, Einträge ohne Kennung über den Namen. `lastAdd(profile, ref)` für „Dazu“ und Zutaten (Einheit und Menge bzw. Anteil, wenn er noch passt). `EntrySheet` und `AddsEdit` nutzen beides.
3. Hilfe (`Kachel austauschen` in PLACES, Themen ka-swap, sw-new, sw-pick), Handbuch Kap. 15 + Änderungsverzeichnis, LIESMICH (Tabelle + Regel), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- „Austauschen“ ist ein eigener Eintrag im Kachel-Menü (nicht in „Anpassen“), damit „Anpassen“ überall gleich bleibt.
- Die Liste zum Austauschen zeigt alle eigenen Produkte des Bereichs, auch Gerichte und Mischungen.
- Die eigene Tassengröße der Pool-Kachel (`per`) gilt nach dem Austauschen nicht mehr (andere Sorte, eigene Portion).

## Geprüft
- ES-zen: **299 Tests grün** (36 Dateien), neu `a379.test.ts` (9). Erwartet im ganzen Lauf: **2548**. `tsc` sauber, Probebau sauber (App 866 KB).
- Eingebauter Browser (Entwicklungs-Server, Profil „Test“): eigenes Getränk ändern und Mischung umbauen speichern richtig; Pool-Hafermilch mit 300 ml eingetragen → „Austauschen“ gegen „Hafermilch Zwei“ → Kachel an derselben Stelle, doppelte Kachel weg, beim Öffnen „ml“ und 300 ml vorgeschlagen. Testdaten wieder entfernt.
- Tests in der Linux-VM: In `$HOME/lx` `@esbuild/linux-arm64@0.25.12` und `@rollup/rollup-linux-arm64-gnu@4.68.8`, dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild npx vitest run es-zen`. Test-Dateien lesen Quelltext mit `?raw` (nicht `node:fs`, sonst meckert `tsc`). Hilfetexte ohne Gedankenstrich (`guide.test.ts`).
- **Nicht geprüft:** Austauschen und Einheit vom letzten Mal am iPhone mit Abgleich; Teilen-Menü und QR-Code auf iPhone/iPad, Kachel-Datei per AirDrop, „Als Gast übernehmen“ mit echtem Gist; Live-Kamera am Mac; alkoholfreies Bier mit „< 0,5“ unter Gewohnheiten; Medikamenten-CSV in Excel; Gast-Modus mit echtem Gist; kleine Ringe, Medikamente und Praxen; Ringe/Ärztliche Empfehlungen/PIN aus A374; echte Antwort von Open Food Facts; echtes GitHub; echter Ordner in Chrome; Sprachausgabe; Ausfüllen der PDFs.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. iPhone: Hafermilch-Kachel lange drücken › „Austauschen – andere Sorte“ → deine neue Hafermilch antippen → die Kachel heißt jetzt so und steht an derselben Stelle.
2. Kachel antippen → Einheit und Menge wie beim letzten Hafermilch-Eintrag (z. B. ml statt Tasse).
3. Etwas in ml eintragen, Kachel wieder öffnen → ml steht da. Dasselbe bei Essen (z. B. Gramm statt Scheibe).
4. Kaffee › „Dazu“ › Hafermilch → kommt mit der Menge vom letzten Mal.
5. „Austauschen“ › „Neue Sorte anlegen“ → anlegen → liegt gleich auf der Kachel.

## Danach
Rückmeldung zu 1–5. Möglich: Medikamente über den Strichcode (Doc), Stufe 2 (Z1–Z9, vorher Entscheidungs-Doc), Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen wartet auf T1–T9.

## Lehren
- **155:** Vorschläge „wie beim letzten Mal“ nie nur über den Namen suchen – Namen ändern sich (Umbenennen, Austauschen). Über die Kennung und frühere Kennungen gehen.
- **156:** Lässt sich ein Fehler nicht nachstellen, erst prüfen, ob der Nutzer einen anderen Weg geht (hier: Kachel aus der Liste statt eigenes Produkt).
