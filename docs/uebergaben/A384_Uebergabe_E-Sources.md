# A384 – Übergabe E-Sources (ES-zen: D1 abgerundet, C1 kurzer Code, Doc Gemeinschaftspool)

Stand: 18.12.2026 · Chat A384 · Nächster Chat: **A385 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A385 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A384-Commit prüfen (459 erwartet, **2640 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Rückmeldung Enricos zu den Prüflisten A379–A384 am iPhone zuerst bearbeiten. Der Gemeinschaftspool ist **zurückgestellt** (Enrico 19:37: „Wir lassen das. Sollte es mal einen Server geben, kann man das angehen“) – nicht bauen. Nächste Schritte nur nach Enricos Wunsch; mögliche kleine Punkte unter „Offen“. Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
A383 laut Enrico hochgeladen (Lauf 458). „2 Aus ES-zen“ leer, Briefkasten `docs/Briefkasten/an-Claude.json` ohne offene Punkte.

## Gebaut
1. **D1 abgerundet – Briefkasten löschen:** `dropBox` (gibt jetzt `true/false` zurück, nimmt `box` und `boxNew` aus dem Profil) läuft bei **„Beenden und Briefkasten löschen“** im Fenster „Abgleich beenden?“ (`SyncSheet`, Text `BOX_END`, nur wenn es einen Briefkasten gibt) und beim **Profil löschen** (`ProfileSheets`). Bloßes „Beenden“ löscht nichts – andere Geräte desselben Profils brauchen den Briefkasten noch (`a384.test.ts` prüft, dass `disconnect` unverändert bleibt).
2. **Folgen auf der anderen Seite:** `lookNow` merkt fremde Briefkästen mit 404 (`lost`) → `loseBox` nimmt nur die Nummer weg, Stand „kann dir noch nichts schicken“, Schlüssel bleibt. Legt `ensureBox` einen neuen Briefkasten an, obwohl es verbundene Freunde gibt, setzt es `boxNew` → Hinweis **„Dein Briefkasten ist neu“** in „Freunde“ (`needsAnswer`, `BOX_NEW`, „Verstanden“). `boxNew` wandert mit (`mergeFriends`, `cleanFriends`).
3. **Freundes-Code in Safari:** `useFriendLink` + `FriendLinkSheet` (Ort „Code zum Freund werden“): „Hier weiter in Freunde“ (öffnet `FriendsSheet` mit `start`, verbunden wird erst nach Name und „Verbinden“) oder „In meine ES-zen-App übernehmen“ (Link kopieren, zwei Schritte wie KT4). `main.tsx` richtet bei `#freund=` keinen Service Worker ein. Unter Freunde neu **„Link einfügen“** (Zwischenablage, sonst Feld). In „Geteilte Kachel“ führt ein Freundes-Code (Link, Live-QR, Bild) direkt nach „Freunde“ (`onFriends(start)`).
4. **C1 kurzer Code (Doc A382):** `friends.ts` `newShort`/`shortOf` (6 Zeichen aus `CODE_ABC` ohne 0/O/1/I/L, Format „K7P-4QX“), `shortHash`, `shortName` (`c_<Prüfsumme>_<Nummer>.json`), `sealShort`/`openShort` (Schlüssel aus dem Code über PBKDF2, eigenes Salz, 150.000 Runden), `shortFind`; `planOf` räumt eigene Codes nach `CODE_MS` (1 Tag) weg, liest fremde nie als Kachel. `mailbox.ts` `sendShort`, `findShort` (nur Briefkästen verbundener Freunde mit Nummer), `SHORT` an `from.mid` → `seen` legt keine Quittung an. UI: „Kurzen Code erstellen“ im Fenster „Kachel teilen“ (großer Code, „Code kopieren“, `SHORT_NOTE`), „Kurzen Code eingeben“ in „Geteilte Kachel“ (nur mit verbundenen Freunden, die schicken können) → immer Vorschau „von …“.
5. **Leitfaden:** Hilfe (Ort „Code zum Freund werden“, Themen fr-paste, fr-new, sh-short, sh-shortcode, gk-short, sy-box, fl-here, fl-app, fr-which; `sy-end` passt nicht mehr auf den neuen Knopf), Datenschutz (Absatz A384), Handbuch Kap. 15 „Leitfaden: Kurzer Code, Briefkasten löschen und Freundes-Code in Safari“ für beide Seiten + Änderungsverzeichnis, LIESMICH (Regel Freunde ergänzt), Lastenheft F-282.
6. **Entscheidungs-Doc „A384 – ES-zen: Gemeinschaftspool (Produkte für alle als Vorauswahl)“** https://claude.ai/artifact/XfMpcX4hgkjLCHmY6bgFwv, PDF `docs/Arbeitspakete/A384_ES-zen_Gemeinschaftspool.pdf`. Vorschlag P1: gepflegtes Gist in Enricos Konto, alle lesen ohne Anmeldung (eine Datei, höchstens einmal am Tag), Beiträge über den Briefkasten aus D1 mit Prüfliste bei Enrico; ohne Namen, ODbL, Strichcode-Reihenfolge eigenes › Pool › Open Food Facts. Fragen GP1–GP12. **Zurückgestellt** (Enrico 18.12. 19:37: „Wir lassen das. Sollte es mal einen Server geben, kann man das angehen.“) – im Doc und im PDF vermerkt.

## Selbst entschieden (Enrico kann es ändern)
- Briefkasten nur auf Wunsch löschen (zweiter Knopf) statt bei jedem Beenden – sonst bräche das Schicken auf anderen Geräten.
- Kurzer Code gilt einen Tag (wie die Einladung), mehrere Freunde dürfen ihn einlösen, keine Quittung.
- Code-Zeichen ohne 0/O/1/I/L; Eingabe ohne Rücksicht auf Groß/Klein, Leerzeichen und Striche.

## Geprüft
- ES-zen **391 Tests grün** (42 Dateien; neu `a384.test.ts` 12; `a382.test.ts` Erwartung `topicsAt('Geteilte Kachel holen')` um gk-short ergänzt). Erwartet im ganzen Lauf: **2640**. `tsc` sauber. **Probebau** mit `vite build es-zen` in der VM gelungen (`sw.js` entsteht).
- Testumgebung `$HOME/lx` neu angelegt wie in A383.
- **Nicht geprüft:** eingebauter Browser, alles am iPhone und zwischen zwei Geräten mit echtem GitHub.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Gerät 1 (verbunden, mit Abgleich): Kachel lange drücken › „Teilen …“ › „Kurzen Code erstellen“ → großer Code wie „K7P-4QX“.
2. Gerät 2: „Neue Kachel“ › „Geteilte Kachel einfügen oder scannen“ › „Kurzen Code eingeben“ › Code klein tippen › „Einlösen“ → Vorschau „von … – bitte prüfen“.
3. Denselben Code vertippen → Meldung am Ort, nichts passiert.
4. Freundes-Code von Gerät 1 mit der normalen Kamera-App am iPhone scannen → Safari zeigt „Code zum Freund werden“ › „In meine ES-zen-App übernehmen“ › App › Menü › Freunde › „Link einfügen“ → Name › „Verbinden“.
5. Freundes-Code in „Geteilte Kachel“ › „QR-Code scannen“ → springt nach „Freunde“ und fragt nach dem Namen.
6. Menü › Synchronisieren › „Abgleich auf diesem Gerät beenden …“ → Hinweis zum Briefkasten und Knopf „Beenden und Briefkasten löschen“ (nur zum Ansehen; Löschen nur an einem Testprofil).
7. Danach auf dem anderen Gerät „Synchronisieren“ → bei der Person „kann dir noch nichts schicken“.
8. Abgleich am Testprofil wieder einrichten, „An … schicken“ → in „Freunde“ steht „Dein Briefkasten ist neu“; Antwort-Code zeigen, andere Seite scannt → wieder „verbunden“.

## Offen
- Gemeinschaftspool zurückgestellt, bis es einen Server gibt (Doc A384 bleibt als Grundlage).
- Rundgang „Freunde“ und „Code zum Freund werden“ im eingebauten Browser selbst prüfen.
- Möglich: „Was mir guttut“ im Bericht, Schritt 3/4 aus Doc A361. Dashboard mit Erkenntnissen nach T1–T9.

## Lehren
- **167:** Was in einem fremden Konto liegt, wird von allen Geräten eines Profils genutzt – „auf diesem Gerät beenden“ darf es nie still mitlöschen; lieber ein eigener Knopf mit Erklärung.
- **168:** Hilfetexte dürfen keinen Gedankenstrich haben (`guide.test.ts`) – auch in neuen Orten (`PLACES`) daran denken.
