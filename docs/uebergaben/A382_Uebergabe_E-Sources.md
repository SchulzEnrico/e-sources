# A382 – Übergabe E-Sources (ES-zen: Kachel zu Freunden – QR-Code in der App, Fenster „Geteilte Kachel“)

Stand: 18.12.2026 · Chat A382 · Nächster Chat: **A383 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A383 E-Sources**. Zuerst diese Datei (Abschnitt „Neu von Enrico 18:10“ zuerst: Strichcode-Fehler, dann Wunsch Gemeinschaftspool), dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A382-Commit prüfen (457 erwartet, **2603 Tests**; 456 zu A381 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Dann **D1 Freunde mit Briefkasten bauen** (Doc „A382 – ES-zen: Kachel-Code und Freunde“ https://claude.ai/artifact/9Hddfnx1ZjKHinvMgJZVX2, entschieden Enrico 18.12. 18:03: CD1–CD10 wie Vorschlag, „Server haben wir nicht“; steht schon im Lastenheft F-282), danach C1 (kurzer Code zwischen Freunden) – mit Leitfaden für beide Seiten. Rückmeldung am iPhone zu den Prüflisten A379–A382 zuerst. Stufe 2 nur auf Enricos Wunsch, vorher Entscheidungs-Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 456 zu A381 grün (Enrico). „2 Aus ES-zen“ leer. Doc „A381 – ES-zen: Kachel einfacher zu Freunden bringen“ (https://claude.ai/artifact/TFPQmBsJqFf9rU3FQZhWwm): KT1 Enrico 15:27 „Alle Optionen A–D bauen, QR-Code (B) zuerst. Für alles einen Leitfaden“; KT2–KT6 ohne Antwort → wie Vorschlag. Zuerst ins Lastenheft F-282 eingetragen.

## Gebaut
1. **B – QR-Code in der App** (KT3): `scan.ts` `readQrFrame` (Live-Kamera, jedes zweite Bild, 900 Punkte) und `readQrFile` (Bild/Screenshot, auch hell auf dunkel); erst `BarcodeDetector` `qr_code`, sonst **jsQR 1.4.0** (Apache-2.0) fest in `src/vendor/qr/` (ES-Modul mit esbuild gepackt, 130 KB, gepackt 47 KB, lädt nur per `import()`, liegt im Service Worker). `share.ts`: `qrShare` (nur `#kachel=` zählt, sonst „fremd“), `QR_FOREIGN`, `QR_BROKEN`. `LiveScan` mit `onShare`: Treffer → erst Kamera aus, dann Vorschau; fremde QR-Codes nur genannt. Fenster „Strichcode“ (`CodeSheet`) liest QR-Codes live und aus Bildern und öffnet `decodeShare` › `offerShare` › Vorschau. Medikamente lesen keine QR-Codes.
2. **A – Fenster „Geteilte Kachel einfügen oder scannen“** (KT2, `ui/GetShare.tsx`, Ort „Geteilte Kachel holen“): Link einfügen (Zwischenablage, sonst Feld), QR-Code scannen, Bild vom QR-Code wählen; Hinweis „Mehrere Kacheln … Datei laden“. Unter „Neue Kachel“ in Essen und Trinken und im Menü (ersetzt dort „Geteilte Kachel einfügen“, Code aus `MenuSheet` entfernt). Name ohne Gedankenstrich, weil Hilfetexte keinen haben dürfen (`guide.test.ts`).
3. **KT4** Safari ohne Profil: `.shoot`-Knopf **„In ES-zen öffnen – Link kopieren“** (`S.TO_APP`) und zwei Schritte als Bild (`ol.steps`, Schritt 1 mit Haken nach dem Kopieren).
4. **KT5** „Teilen …“ schickt `S.SHARE_HOWTO` als Text mit; unter dem QR-Code `S.QR_HOWTO`.
5. **Leitfaden:** Hilfe (Ort „Geteilte Kachel holen“, Themen gk-link, gk-scan, gk-pic, ein-get, rc-steps; rc-app, mn-paste, sh-qr, sh-link, code-live, „Geteilte Kachel“ neu gefasst; Rundgang „Tag“ mit ein-get), Handbuch Kap. 15 „Leitfaden: Eine Kachel zu Freunden bringen“ für beide Seiten + Änderungsverzeichnis, Datenschutz (QR-Code auf dem Gerät), LIESMICH (Tabelle + Regel), Lastenheft F-282.
6. **Entscheidungs-Doc C und D:** „A382 – ES-zen: Kachel-Code und Freunde (Datenschutz und Briefkasten)“ https://claude.ai/artifact/9Hddfnx1ZjKHinvMgJZVX2, PDF `docs/Arbeitspakete/A382_ES-zen_Kachel-Code_Freunde.pdf`. Kern: ohne eigenen Server kein Verzeichnis → kurzer Code nur zwischen verbundenen Freunden; Vorschlag D1 (Freunde, eigenes geheimes Gist „ES-zen Briefkasten“, Schlüssel je Freundschaft aus QR, Abholen ohne GitHub-Konto), C1 danach als Zusatz. Fragen CD1–CD10 – **entschieden 18:03: alle wie Vorschlag** (Lastenheft F-282, PDF neu abgelegt).

## Selbst entschieden (Enrico kann es ändern)
- Knopfname „Geteilte Kachel einfügen oder scannen“ (ohne „–“ wie im Doc), weil Hilfetexte keine Gedankenstriche haben.
- Bild/Screenshot im Fenster „Strichcode“: erst Strichcode, dann QR-Code.
- Live-Kamera prüft QR nur in jedem zweiten Bild ohne Strichcode-Treffer (Strichcodes bleiben so schnell wie bisher).

## Geprüft
- ES-zen: **354 Tests grün** (39 Dateien), neu `a382.test.ts` (15) – darunter ein echter Rundlauf: eigener QR-Erzeuger `qrMatrix` → Bild → jsQR → Link → Kachel (auch hell auf dunkel); `a381.test.ts` an neue Knöpfe angepasst. Erwartet im ganzen Lauf: **2603**. `tsc` sauber, Probebau sauber (App 931 KB, gepackt 311 KB; jsQR eigene Datei, im `sw.js`).
- Eingebauter Browser (Entwicklungs-Server, Profil „Test“): Knopf unter „Neue Kachel“; Fenster „Geteilte Kachel“; „Link einfügen“ → Feld (Zwischenablage im eingebauten Browser nicht lesbar) → falscher Link: Meldung 2 s; richtiger Link → Vorschau „Probe-Hafermilch“ → „Nicht übernehmen“; Menü › „Geteilte Kachel einfügen oder scannen“ mit „Zurück“; Hilfe des Fensters mit 3 Themen; jsQR lädt im Browser.
- Tests in der Linux-VM: `$HOME/lx` war weg und wurde neu angelegt (`npm i --no-save @esbuild/linux-arm64@0.25.12 @rollup/rollup-linux-arm64-gnu@4.68.8 esbuild@0.25.12`), dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild`.
- **Nicht geprüft:** Kamera mit echtem QR-Code (am iPhone), Bild vom QR-Code, Safari ohne Profil mit den zwei Schritten, „Teilen …“ mit Satz in Nachrichten, alles aus A379–A381 „Nicht geprüft“.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Gerät 1: Kachel lange drücken › „Teilen …“ – unter dem QR-Code steht, wie es drüben geht.
2. Gerät 2 (oder Freundin): ES-zen › **„Strichcode“** › Kamera auf den QR-Code von Gerät 1 → Vorschau öffnet sich sofort › „Übernehmen“.
3. Dasselbe über „Eintragen“ › Essen › „Neue Kachel“ › **„Geteilte Kachel einfügen oder scannen“** › „QR-Code scannen“.
4. Bildschirmfoto vom QR-Code machen › „Geteilte Kachel einfügen oder scannen“ › „Bild vom QR-Code wählen“ → Vorschau.
5. Einen fremden QR-Code scannen (z. B. WLAN) → nur der Hinweis, nichts öffnet sich.
6. „Teilen …“ › Nachrichten: Der Satz zum Übernehmen steht mit in der Nachricht.
7. Link in Safari öffnen (kein Profil) → großer Knopf „In ES-zen öffnen – Link kopieren“ und zwei Schritte; Schritt 1 bekommt einen Haken › ES-zen vom Home-Bildschirm › „Geteilte Kachel einfügen oder scannen“ › „Link einfügen“ › „Einsetzen“ → Vorschau.
8. Menü › „Geteilte Kachel einfügen oder scannen“ öffnet dasselbe Fenster.
9. Fragezeichen im neuen Fenster: Rundgang und „Erklären durch Antippen“.

## Danach
D1 bauen – Vorschlag zur Reihenfolge: (1) `model/friends.ts` rein und testbar: Freundesliste im Profil (`profile.friends`, eigenes Feld, `s/friends` im Abgleich, nie `outFile`/`shareOf`), QR-Text „Freund werden“ (eigener Anker, z. B. `#freund=` mit Gist-Nummer, Schlüssel, Name; `qrShare` muss ihn von `#kachel=` unterscheiden), Briefkasten-Dateien (Name je Freund und Kachel, AES-GCM über `cipher.ts`, Ablauf 14 Tage, Quittung); (2) `model/mailbox.ts` Netz: Briefkasten-Gist anlegen/finden mit dem Abgleich-Schlüssel (wie `post.ts`), Lesen fremder Briefkästen ohne Anmeldung, höchstens alle 15 Min.; (3) UI: „Freund werden“ (QR zeigen/scannen) im Fenster „Geteilte Kachel“, „An … senden“ im Fenster „Kachel teilen“, Hinweis „1 Kachel von …“, Freunde verwalten im Menü; (4) Datenschutz, Hilfe, Rundgang, Handbuch; dann C1. Als Gast alles aus. Rückmeldung zu den Prüflisten A379–A382. Möglich: „Was mir guttut“ im Bericht, Stufe 2 (vorher Doc), Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen wartet auf T1–T9.

## Neu von Enrico (18.12. 18:10) – in A383 zuerst

**1. Strichcode lesen geht schlechter (Fehler, zuerst prüfen).** Enrico: „das Scannen und Fotografieren von Strichcodes [funktioniert] nicht mehr gut. Ein bereits gemachtes Foto kann man aber weiterhin gut einlesen.“ Wichtig: Gemeldet **vor** dem Hochladen von A382 – auf dem iPhone lief also noch A381. Die Ursache liegt damit vor A382 (A377 Live-Kamera, A378 `cropOf`/Full-HD/`autoPlay`, A380 `ScanBar`/`ScanAll`). Gleich gut lesbar ist ein Foto aus der Mediathek → `readCodes`/`findCodes` sind in Ordnung; betroffen sind die Kamera live und „fotografieren“ (`<input capture="environment">`). Zu prüfen: Was liefert `capture` am iPhone (Größe, Ausrichtung, HEIC/JPEG) gegenüber dem Mediathek-Bild; ob `readCodes` bei sehr großen Kamerabildern (z. B. 4032 × 3024) mit 1600/900 Punkten zu klein rechnet; Live: Auflösung, Schärfe/Fokus, Rahmen `cropOf`, Zeitabstand. **A382 legt zusätzlich QR-Lesen in jedes zweite Live-Bild** – nach dem Hochladen gegenprüfen, ob das die Strichcodes bremst (sonst QR seltener oder erst nach 2 s ohne Strichcode). Am besten mit Enricos Testfotos in `model/testdata/` und einer Probe am iPhone.

**2. Neuer Wunsch: gemeinsamer Produkt-Pool als Vorauswahl („Lesson Learned“).** Enrico: „Können wir … aus schon von mir und anderen Personen angelegten Produkten einen Abgleich schaffen, dass ES-zen diese dann schon als mögliche Kacheln zur Vorauswahl anbietet? … einen Punkt im Menü, oder sogar zu Beginn eine Abfrage ‚Produkte mit ES-zen teilen‘ und wir richten dafür ein eigenes Gist auf GitHub ein?“ → **Vor dem Bau Entscheidungs-Doc** (Claude Doc an der Seite, PDF in `docs/Arbeitspakete/`). Antwort im Chat A382: Ja, möglich, ohne Server. Für das Doc mitnehmen:
- Ohne Server kann nur der Besitzer in ein Gist schreiben. Weg: ein **„ES-zen Gemeinschaftspool“-Gist in Enricos Konto**, das alle ohne Anmeldung lesen; Beiträge anderer kommen über den Briefkasten aus D1 bei Enrico an und werden dort nach Prüfung aufgenommen (oder: jeder Teilnehmer hat ein eigenes öffentliches Produkt-Gist, die Liste der Teilnehmer pflegt der Gemeinschaftspool). Baut also auf D1 auf → Reihenfolge D1 › Doc › Pool.
- Was mitgeht: nur Produkte wie bei `shareOf` (Name, Werte, Portion, Strichcode, Alkohol, Quelle) – nie Einträge, Profil, Gewohnheiten, Medikamente; ohne Namen der Person?
- Ausdrückliches Ja (Menü und einmalige Frage beim Start/Einrichten), jederzeit zurücknehmen; was einmal öffentlich lag, kann kopiert worden sein – im Text sagen.
- Werte von Open Food Facts stehen unter **ODbL** (Weitergabe nur mit Quelle und unter gleicher Lizenz) – im Pool kennzeichnen.
- Qualität: Werte immer „von anderen – bitte prüfen“, doppelte Produkte über den Strichcode zusammenführen, Melden falscher Werte.
- Vorauswahl: wo und wie (Liste „Aus der Liste wählen“, Suche, Strichcode findet Pool-Produkt vor Open Food Facts), ohne Netz aus dem zuletzt geholten Stand.
- Datenschutz: Abruf ohne Anmeldung zeigt GitHub die Netzadresse; Datenschutzerklärung.

## Lehren
- **161:** Ein QR-Leser lässt sich ohne Kamera und ohne Browser prüfen: eigenen QR-Erzeuger auf ein Pixelbild legen und mit dem Leser zurücklesen – so ist sicher, dass ES-zen seine eigenen Codes versteht.
- **162:** Hilfetexte haben keine Gedankenstriche – wer einen Knopfnamen mit „–“ in der Hilfe zitiert, bricht `guide.test.ts`. Knopfnamen deshalb ohne „–“ wählen.
- **163:** Hilfsdateien nie in den Repo-Ordner legen: Löschen ist dort ohne Freigabe nicht möglich. Probe-Links o. Ä. außerhalb von `mnt/` erzeugen.
