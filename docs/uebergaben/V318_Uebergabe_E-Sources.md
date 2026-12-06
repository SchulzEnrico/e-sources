# V318 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V318 · Nächster Chat: **V319 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V319 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V318“**, **F-267**, **F-248** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**35 Docs**, gleiche Liste: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **189 Punkte**, Tabelle `memxwjne4af.2224`, **rev 100** (unverändert = „Befund“ leer). Neue Zeilen wie V313 (`insert` `side: "end"` auf die Tabelle, `tableRow` mit 4 `tableCell`, leere Befund-Zelle `{type: "paragraph"}`, `as: "blocks"`); „(1–189)“ per `find`-Ersetzung; im Kopf `memxwjne4af.43` genügt eine `find`-Ersetzung des letzten Satzes („… (Punkte 188–189“) und von „(V318)“ – alles in **einem** `update`.
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen, Block `lage` zuerst ansehen, bevor du Enrico etwas fragst. Der eingebaute Browser schreibt die Datei auch (eigene Daten) – Test-Tabs danach schließen. Antworten in `von-Claude.json` (python, `.tmp` + `os.replace`). Letzte Id: **`v314-3`** (V315–V318 kam nichts). Offen bei Enrico: Rückfrage Alt/⌥+N (v312-1).
>
> **ZUERST:** Rückmeldungen zu den Prüfpunkten **179–189** abwarten bzw. im Briefkasten lesen.
>
> **Offen danach:** (a) **Alt/⌥+N** je nach Enricos Antwort (v312-1). (b) Prüfpunkt 175 (Kopfleiste im Pad) – Enricos Rückmeldung. (c) Dokumente-Liste **im Pad** als eigene Sheet-Art: nur nach Entscheidungs-Doc, und nur wenn Enrico es nach Punkt 186 noch will. (d) Zahlen aus **Numbers ab 2013** (IWA-Zellspeicher, `TST.Tile`) noch nicht im Volltext – Text-Zellen ja. (e) Kontrast noch nicht gemessen: die **Dialoge in den alten Systemen** einzeln; Task Desk mit Kanban-/Matrix-Karte (Liste und Kartenfenster sind gemessen).
>
> **Lehren:** wie V317 (26–30). Neu: (31) **Task Desk im Test-Browser:** Rad `getByRole('slider', {name: 'Arbeitsweise dieses Desks'})` – Rasten 1 Notes & Docs, 2 Tasks, 3 Projects, 4 Sources; je Pfeil ~900 ms warten (`aria-valuetext` prüfen), sonst springt es. Zeilen in „Alle Aufgaben“ (schmale Leiste `.tdk--strip`) nehmen keinen Klick – `focus()` + Enter öffnet das Kartenfenster (`.cardwin__box`). (32) **Kartenfenster messen:** `kontrastMessen({wurzel: '.cardwin__box'})` und dabei `.note--draft` und `.cardwin__comments` per `scrollTop` durchschieben – **nie** Räder (`mwheel__win`, `rpick__wheel`) per `scrollTop` schieben, das stellt sie um. (33) Darstellung „Dunkel“: das erste Rad in „Design anpassen“ steht nach zweimal Pfeil runter auf „Wie System“ (= dunkel im Test-Browser); zurück mit Pfeil hoch auf „Hell, 2 von 3“. (34) Im Test-Browser liegt die „Prüfliste Testphase“ seit V318 im Pad des Task Desks (vorher im Pad „Recherche“) – nur Testdaten, nicht Enricos Stand.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 189**) und ins Doc V272 (`(V319) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v318.test.ts` prüft `slice(187, 189)` und Länge 189 – bei neuen Punkten anpassen (`v317.test.ts` prüft jetzt nur noch „≥ 187“ und Version „≥ 317“).
>
> **Werkzeuge** wie V313 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **163** Dateien: erste Hälfte `head -82` (mit `KEEP=1`), zweite `tail -n +83`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V318:** **1967** grün (**163** `*.test.ts`, neu `v318.test.ts` 9; `v317` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V318 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 95 unverändert („Befund“ leer) → jetzt rev 100 (Kopf V318, Punkte 188–189, „1–189“). Briefkasten zu Beginn und zwischendurch leer.
2. **Kontrast Task Desk mit offener Karte/Kartenfenster** (Übergabe V317 „Offen e“), `kontrast.js` im eingebauten Browser, hell und dunkel: Kartenfenster aus „Alle Aufgaben“ samt Kommentaren abschnittsweise (hell 392 Texte), Prüfliste im Pad als Liste und mit offener Karte (264 Texte). Hell 0 Fehler (nur deaktivierte „Speichern“/„Verwerfen“ 2,8 – nach WCAG ausgenommen). Dunkel behoben, als allgemeine Regel am Ende von `App.css`: „+“/„×“ im Kopf des aktiven Pads in Hauptschrift (gedämpft 4,09 → 6,7 : 1 auf Akzent-Tönung), Fällig-Schilder bald/überfällig/erledigt in `--strong` (4,48 → 5,5). Nachgemessen 0 Fehler, nichts unter 12 px.
3. **Volltext aus iWork ’09** (Übergabe V317 „Offen d“): neu `workspace/iwork09.ts` – `index.xml(.gz)` (Pages, Numbers) und `index.apxl(.gz)` (Keynote), gzip an den Bytes erkannt, auch im Unterordner; Absätze `sf:p` (Tab/Umbrüche als Trenner, Zeichen entschlüsselt), Text-Zellen `sf:ct sfa:s`, Zahlen `sf:n` und Formel-Ergebnisse `sf:rn` mit deutschem Komma; Stilvorlagen, Musterfolien, Themen fallen weg, Wiederholungen nur einmal. `iwaRead.iworkText` nimmt es, wenn keine `.iwa` da ist. Keine echte ’09-Datei im Projektordner – die Tests bilden Pages, Numbers und Keynote nach.
4. Prüfpunkte **188–189**, Handbuch Kap. 5 + 11 + Änderungsverzeichnis, Lastenheft „Gebaut V318“, APP_VERSION V318, Live-Projekt V318 (243 F-Punkte, 195 fertig, 18 teilweise, 26 offen).
5. Test-Browser wieder auf Hell und Sources Desk, Test-Tab geschlossen. Alt/⌥+N (v312-1) und Prüfpunkt 175 warten weiter auf Enrico.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (189 Punkte). Neu: **188** Task Desk dunkel gut lesbar, **189** Suche in alten Pages-, Numbers- und Keynote-Dateien. Vorher Seite neu laden (Cmd+R).
