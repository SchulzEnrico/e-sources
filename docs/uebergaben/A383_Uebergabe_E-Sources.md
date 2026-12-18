# A383 – Übergabe E-Sources (ES-zen: Strichcode-Fehler behoben, D1 Freunde mit Briefkasten)

Stand: 18.12.2026 · Chat A383 · Nächster Chat: **A384 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A384 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A383-Commit prüfen (458 erwartet, **2628 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen (der Ordner hieß bis 18.12. „Briefe an Maike“) – Meldungen dort zuerst. Rückmeldung Enricos zu den Prüflisten A379–A383 am iPhone zuerst bearbeiten. Dann: D1 abrunden (siehe „Offen“), **C1 kurzer Code zwischen Freunden** bauen, danach **Entscheidungs-Doc „Gemeinschaftspool“** (Wunsch Enrico 18:10, Punkte in der Übergabe A382 unter „Neu von Enrico“ Nr. 2). Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 457 zu A382 laut Enrico hochgeladen. „2 Aus ES-zen“ leer. Während des Chats wurde der Ordner „Briefe an Maike“ in **„Heilen und Wachsen“** umbenannt (bleibt verbunden; unter `$HOME/mnt/` heißt er jetzt so).

## Gebaut
1. **Fehler Strichcode (Enrico 18:10, bemerkt mit A381):** `readCodes` war seit A371 unverändert. Ursache: Große Kamerafotos (12–24 MP) wurden nur auf 1600/900 Punkte verkleinert gelesen; ein Strichcode unter etwa 15 % der Bildbreite verschwimmt dabei (Versuch mit Enricos Dosenfoto auf 4032 × 3024: 13 % und 10 % scheiterten, mit Ausschnitt gelesen). Dazu kommt die Nähe: Die Kamera im Browser (live und `capture`) schaltet nicht wie die Kamera-App auf Makro, ganz nah wird es unscharf – Rahmen und Hinweis „nah heran“ verleiteten genau dazu. Neu: `photoPasses` (ganzes Bild 1600/900, dann Mitte ½ und ⅓ in voller Auflösung), `imageSmoothingQuality = 'high'`; live `liveTune` (Zoom bis 2-fach und Dauer-Fokus, nur wenn `getCapabilities` sie anbietet); Hinweise „etwa 25 cm, nicht zu nah“ (CodeSheet, LiveScan, Hilfe code-photo/code-live, Handbuch); QR live nur jedes **dritte** Bild ohne Strichcode. Gemessen: ein Live-Bild braucht ~100–120 ms zum Lesen.
2. **D1 Freunde mit Briefkasten (Doc A382, CD1–CD10):** `model/friends.ts` (rein: Einladung `#freund=` Art `i` mit Schlüssel, Antwort Art `a` ohne Schlüssel, `takeInvite`, Marke `tagOf` = SHA-256-Prüfsumme, Dateien `<Marke>_m_<Nummer>`, `_r_` Quittung, `_bye`, `planOf`, `mergeFriends`, `cleanFriends`), `model/mailbox.ts` (eigenes geheimes Gist „ES-zen Briefkasten“ mit dem Abgleich-Schlüssel, fremde ohne Anmeldung mit ETag, `lookNow` beim Öffnen/„Synchronisieren“/höchstens alle 15 Min., `sendTo`, `seen`, `startBox` in `main.tsx`), `ui/Friends.tsx` (Fenster „Freunde“: Hinweis mit „Verstanden“, Meinen Code zeigen, Code der anderen Person scannen, Bild vom Code, Name je Seite, Antwort-Code, Meine Freunde mit Stand, Umbenennen, Entfernen zweimal tippen, Für dich angekommen › Ansehen; `SendToFriends` im Fenster „Kachel teilen“), Menü-Knopf „Freunde“ mit „1 Kachel von …“, Knopf in „Geteilte Kachel“, Vorschau „von … – bitte prüfen“, beim Schließen `seen`. `LiveScan` bekam `onFriend` und `FRIEND_ELSEWHERE`. `profile.friends` im Abgleich (`s/friends`), nie in `fileOf`/`outFile`; `Share.from` nur im Arbeitsspeicher.
3. **Leitfaden:** Hilfe (Ort „Freunde“, Themen fr-mine, fr-scan, fr-pic, fr-in, fr-friends, sh-friends, gk-friends, mn-friends), Datenschutz „Freunde und Briefkasten“, Handbuch Kap. 15 „Leitfaden: Freunde mit Briefkasten“ für beide Seiten + Änderungsverzeichnis, LIESMICH (Tabelle + 2 Regeln), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- Einladung/Antwort statt zweier Einladungen: ein Schlüssel je Freundschaft, die Antwort trägt keinen Schlüssel. Einladung gilt einen Tag (`dropStale`).
- Name der anderen Person vergibt jede Seite selbst, er wird nie verschickt.
- Entfernen mit zweimal Tippen (2 s), Meldungen am Ort 2 s.
- Symbol für „Freunde“: `catPeople` (kein QR-Symbol vorhanden).

## Geprüft
- ES-zen **379 Tests grün** (41 Dateien; neu `a383.test.ts` 6, `friends.test.ts` 19; `a382.test.ts` um gk-friends ergänzt). Erwartet im ganzen Lauf: **2628**. `tsc` sauber.
- Tests in der Linux-VM: `$HOME/lx` neu angelegt wie in A382 (`npm i --no-save @esbuild/linux-arm64@0.25.12 @rollup/rollup-linux-arm64-gnu@4.68.8 esbuild@0.25.12`, dann `NODE_PATH` und `ESBUILD_BINARY_PATH`).
- **Nicht geprüft:** Probebau, eingebauter Browser, alles am iPhone (Kamera, Zoom, Freunde zwischen zwei Geräten mit echtem GitHub).

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. „Strichcode“ › „mit der Kamera lesen“: aus etwa 25 cm halten – wird das Bild größer (Zoom) und scharf? Liest es zügig?
2. „Fotografieren“: Packung aus 25–30 cm fotografieren, der Strichcode darf klein sein → gelesen?
3. Gerät 1: Menü › „Freunde“ › Hinweis lesen › „Verstanden“ › „Meinen Code zeigen“.
4. Gerät 2: Menü › „Freunde“ › „Verstanden“ › „Code der anderen Person scannen“ → Name eingeben › „Verbinden“ → Antwort-Code erscheint.
5. Gerät 1: „Jetzt ihren Code scannen“ → Name › „Verbinden“ → unter „Meine Freunde“ „verbunden“.
6. Gerät 1 (mit Abgleich): Kachel lange drücken › „Teilen …“ › „An … schicken“ → Meldung am Knopf.
7. Gerät 2: ES-zen neu öffnen oder „Synchronisieren“ → Menü zeigt „1 Kachel von …“ › „Freunde“ › „Ansehen“ → Vorschau „von … – bitte prüfen“ › „Übernehmen“.
8. Gerät 1 nach „Synchronisieren“: Die Kachel ist im Briefkasten weggeräumt (github.com › Gists „ES-zen Briefkasten“).
9. „Entfernen“ auf einer Seite → andere Seite zeigt nach dem Nachsehen „nicht mehr verbunden“.
10. Freundes-Code im Fenster „Strichcode“ scannen → nur Hinweis, wohin er gehört.

## Offen
- D1: Briefkasten beim Zurücknehmen des Abgleichs löschen (`dropBox` ist fertig, noch nicht aufgerufen – passende Stelle in `sync.ts`/`SyncSheet` beim Trennen); Freundes-Code mit der normalen Kamera öffnet Safari mit `#freund=` – dort Hinweis „In ES-zen öffnen“ wie bei Kacheln (KT4); Rundgang „Freunde“ selbst prüfen.
- C1 kurzer Code zwischen verbundenen Freunden (CD1).
- Entscheidungs-Doc Gemeinschaftspool (baut auf D1 auf).
- Möglich: „Was mir guttut“ im Bericht, Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen nach T1–T9.

## Lehren
- **164:** Ist ein Lese-Weg „schlechter geworden“, zuerst mit `git diff` prüfen, ob sich der Code überhaupt geändert hat – hier nicht; die Ursache lag in Bildgröße und Nähe. Ein Versuch mit dem echten Testfoto auf einem großen Bild klärte es in Minuten.
- **165:** Die Kamera im Browser kennt kein Makro: Hinweise nie „nah heran“, sondern Abstand plus Zoom.
- **166:** Neue Hilfe-Kennungen vor dem Eintragen auf Doppelte prüfen (`fr-list` gab es schon bei den Fragebögen).
