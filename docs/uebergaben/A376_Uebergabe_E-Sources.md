# A376 – Übergabe E-Sources (ES-zen: Gast-Modus am fremden Gerät)

Stand: 18.12.2026 · Chat A376 · Nächster Chat: **A377 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A377 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A376-Commit prüfen (451 erwartet; 450 zu A375 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Danach aus „Danach“ weiter (CSV für Medikamente, Live-Kamera für den Strichcode) oder Stufe 2, wenn Enrico es wünscht. Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf **450** zum A375-Commit grün (fertig 09:17). „2 Aus ES-zen“ leer, kein Ordner „Feedback“.

## Entschieden
Doc **A376 – ES-zen: Gast-Modus am fremden Gerät** (https://claude.ai/artifact/PMzP3ER8Qpxh41e7Ek725y, PDF `docs/Arbeitspakete/A376_ES-zen_Gast-Modus.pdf`): G1–G13 alle wie Vorschlag (Enrico 09:18 „wir bauen das nach deinem Vorschlag“).

## Gebaut
1. **Speicher-Baustein** `model/keep.ts`: Alle Merker (`store`, `sync`, Entwürfe, Feedback, PIN-Versuche, Hilfe) laufen darüber – am eigenen Gerät Browser-Speicher, als Gast nur Arbeitsspeicher. Test verbietet `localStorage` außerhalb `keep.ts` (und `esources.ts`, nur lesen; als Gast liefert `fromES` nichts).
2. **`model/guest.ts`**: `guestLook` (ohne Abgleich kein Gast), `enterGuest` (erst Kennwort prüfen, dann `toMemory` + `restart` + `shutAll`, dann `join`), Senden nach 3 s (`startSync`), `leaveGuest` (Zwischenablage leeren, senden, bei Ungesendetem `unsent` außer `force`, Service Worker nur entfernen, wenn es ihn vorher nicht gab, dann `?abgemeldet`), automatisch abmelden nach 5/15/30 Min (Eingaben zählen), Warnung beim Schließen mit Ungesendetem.
3. **`ui/Guest.tsx`**: Gast-Anmeldung als Fenster (Startseite, Menü) und als Seite bei `?gast` (zeigt nichts vom Gerät), Gast-Leiste unter dem Kopf (Name, Stand, „Abmelden“, Hinweis 60 s vorher mit „Weiter“, Rückfrage bei Ungesendetem), Seite „Abgemeldet“, Rückfrage vor Dateien (`OutAskHost`), QR-Code mit `?gast` unter „Auf allen meinen Geräten“.
4. **`ui/out.ts`**: einziger Weg für Dateien (`ProfileSheets`, `PdfButton`, `Meds`); als Gast nur nach Rückfrage.
5. Als Gast gesperrt: verbundener Ordner (`startFolder`/`runFolder`; IndexedDB wird nur geöffnet, wenn es sie schon gibt), Profil wechseln, neues Profil, Zurücknehmen von Gewohnheiten/Medikamenten, Schlüssel kopieren/Kennwort ändern/Abgleich beenden (`GuestConnected`). Menü hat „Als Gast abmelden“ bzw. „Am fremden Gerät: als Gast öffnen“. `SyncBar` als Gast aus (Gast-Leiste zeigt den Stand).
6. Hilfe (2 Fenster in `PLACES`, 5 Themen `gs-…`), Datenschutz (Abschnitt „Als Gast …“), Handbuch Kap. 15, LIESMICH (Tabelle + Regel), Lastenheft F-282, Doc „Gebaut in A376“.

## Selbst entschieden (Enrico kann es ändern)
- Rückfrage bei Dateien als eigenes Fenster „Datei auf diesem Gerät?“ mit „Nicht herunterladen“ vorn.
- Nach dem Abmelden die Seite `?abgemeldet` statt der Startseite (auf einem Gerät mit Besitzer-Profilen würden sonst dessen Daten erscheinen).
- Mit `?gast` startet ES-zen keinen Ordner und richtet keinen Service Worker ein.

## Geprüft
- ES-zen: **260 Tests grün** (33 Dateien), neu `guest.test.ts` (5: Regel keep, fremdes Gerät mit Besitzer-Profil bleibt Byte für Byte gleich und Änderung kommt im Abgleich an, falsches Kennwort/kein Abgleich, ohne Netz, Dateien und Zeit). Erwartet im ganzen Lauf: 2509. `tsc` sauber, Probebau sauber (App 833 KB, gepackt 281 KB).
- Im eingebauten Browser (Entwicklungs-Server): `?gast`, `?abgemeldet` und Startseite mit neuem Knopf ohne Fehler. Sichtbare Beschriftung „Abmelden nach … ohne Eingabe“ nachgetragen.
- Tests in der Linux-VM: in `$HOME/lx` **`@esbuild/linux-arm64@0.25.12`** (muss zur esbuild-Fassung im Repo passen) und `@rollup/rollup-linux-arm64-gnu` in der Rollup-Fassung des Repos; dann `NODE_PATH=$HOME/lx/node_modules ESBUILD_BINARY_PATH=$HOME/lx/node_modules/@esbuild/linux-arm64/bin/esbuild npx vitest run es-zen`.
- **Nicht geprüft:** Gast mit echtem Gist, Abmelden samt Service Worker und Zwischenablage, automatisches Abmelden; weiter offen: kleine Ringe, Medikamente/Praxen (A375), Ringe/Ärztliche Empfehlungen/PIN (A374) im Browser, echte Antwort von Open Food Facts, iPhone, echtes GitHub, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der PDFs.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Am Mac: Menü › „Auf allen meinen Geräten“ › QR-Code und Adresse `…/es-zen/?gast`.
2. Auf einem anderen Browser (privates Fenster): Adresse öffnen, Schlüssel und Kennwort, 5 Minuten → Gast-Leiste mit Name und „Alles gesendet ✓“.
3. Als Gast etwas eintragen → am Mac nach dem Abgleich da.
4. Als Gast „Bericht als PDF“ → Rückfrage „Datei auf diesem Gerät?“.
5. „Abmelden“ → Seite „Abgemeldet“; ES-zen neu öffnen → kein Profil von dir.
6. 5 Minuten nichts tun → nach 4 Minuten Hinweis mit „Weiter“, dann abgemeldet.

## Danach
CSV für Medikamente, Live-Kamera für den Strichcode. Dashboard mit Erkenntnissen wartet auf T1–T9. Stufe 2: Ausnahmesituation muss `ringsOf`, `openOf`, `lineOf` (damit auch die kleinen Ringe) leer lassen.

## Lehren
- **146:** Ein neuer Gast- oder Datenschutz-Modus braucht einen Speicher-Baustein und einen Test, der direkte Zugriffe verbietet – sonst schleicht sich der nächste Merker am Modus vorbei.
- **147:** `indexedDB.open` legt die Datenbank schon beim Lesen an; vorher mit `indexedDB.databases()` nachsehen, wenn sie eine Spur wäre.
- **148:** esbuild in der Linux-VM muss genau die Fassung des Repos haben (sonst „Host version … does not match binary version“).
