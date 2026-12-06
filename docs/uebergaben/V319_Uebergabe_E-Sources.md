# V319 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V319 · Nächster Chat: **V320 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V320 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V319“**, **F-267**, **F-248** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**35 Docs**, gleiche Liste: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312; `mcp__Claude_Docs__query` mit `container: {kind: "project", id}`, `object: "utterance"`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **191 Punkte**, Tabelle `memxwjne4af.2224`, **rev 104** (unverändert = „Befund“ leer). Neue Zeilen wie V313 (`update` `engine: "prose"`, `insert` `side: "end"` auf die Tabelle, `tableRow` mit 4 `tableCell`, leere Befund-Zelle `{type: "paragraph"}`, `as: "blocks"`); im selben `update` drei `find`-Ersetzungen: „(1–191)“, Kopf-Ende „(Punkte 190–191).“ (dahinter „ Neu in V320: …“ anhängen) und „Stand 06.12.2026 (V319)“. Das lange `read` des Knotens passt nicht in die Antwort – zum Prüfen genügt `"rev"` aus der gespeicherten Datei.
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen, Block `lage` zuerst ansehen, bevor du Enrico etwas fragst. Der eingebaute Browser schreibt die Datei auch (eigene Daten) – Test-Tabs danach schließen. Antworten in `von-Claude.json` (python, `.tmp` + `os.replace`). Letzte Id: **`v314-3`** (V315–V319 kam nichts). Offen bei Enrico: Rückfrage Alt/⌥+N (v312-1).
>
> **Offen:** (a) **Alt/⌥+N** je nach Enricos Antwort (v312-1). (b) Prüfpunkt 175 (Kopfleiste im Pad) – Enricos Rückmeldung. (c) Dokumente-Liste **im Pad** als eigene Sheet-Art: nur nach Entscheidungs-Doc, und nur wenn Enrico es nach Punkt 186 noch will. (d) Numbers-Zellen im **alten Speicher vor „BNC“** (Zeilen nur mit Feld 3/4, frühe Numbers-Fassungen ab 2013) noch ohne Zahlen – nur angehen, wenn eine echte Datei dieser Art auftaucht (Aufbau nicht gesichert). (e) Kontrast noch nicht gemessen: Task Desk mit **Kanban-/Matrix-Karte**; weitere Dialoge (Import, Feedback, Mitteilungen, Kartenfenster) in den alten Systemen.
>
> **Lehren:** wie V318 (26–34). Neu: (35) **Zum Ausprobieren gegen echte Dateien** im Gerüst-Ordner: nach `node $HOME/tp.js` ein kleines `probe.js` in `$HOME/vt2/out` schreiben (`require('./iwaRead')` usw.) und mit `NODE_PATH=…/web/node_modules node probe.js` laufen lassen – `vite-node` geht in der VM nicht (rollup arm64 fehlt). Echte Numbers-Datei: `docs/Arbeitspakete/Vorlagen/Nutzwertanalyse-Vorlage_es.numbers`. (36) **Dialoge messen** im eingebauten Browser: Dev-Server `http://localhost:2910/` (läuft bei Enrico); Einstellungsmenü `[role=menu]`, Profil = sichtbarer `dialog`, Uhr `.clk-sheet`, Cockpit `.overview`; Fenster mit `data-messen="1"` markieren und `kontrastMessen({wurzel: '[data-messen="1"]'})`. (37) Die Darstellung im Test-Browser stand zu Beginn auf **„Dunkel“** (nicht Hell) – am Ende so zurückgestellt; erstes Rad in „Design anpassen“, Pfeil hoch bis „Dunkel, 1 von 3“.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 191**) und ins Doc V272 (`(V320) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v319.test.ts` prüft `slice(189, 191)` und Länge 191 sowie APP_VERSION „V319“ – bei neuen Punkten/Version anpassen (`v318.test.ts` prüft jetzt nur noch „≥ 189“ und Version „≥ 318“).
>
> **Werkzeuge** wie V313 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **164** Dateien: erste Hälfte `head -82` (mit `KEEP=1`), zweite `tail -n +83`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V319:** **1974** grün (**164** `*.test.ts`, neu `v319.test.ts` 7; `v318` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V319 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 100 unverändert („Befund“ leer) → jetzt rev 104 (Kopf V319, Punkte 190–191, „1–191“). Briefkasten zu Beginn und zwischendurch leer (`offen: []`).
2. **Zahlen aus Numbers ab 2013 im Volltext** (Übergabe V318 „Offen d“): `iwaRead.ts` liest jetzt den Zellspeicher `TST.Tile` (Art 6002) – `tileValues` (Zeilen Feld 5, Zellspeicher Feld 6, 16-Bit-Versätze Feld 7, 0xFFFF leer, Feld 8 = Versätze ×4), `cellValue` (Fassung 5: Art in Byte 1, Kennzeichen ab Byte 8, Werte ab Byte 12: 0x1 decimal128, 0x2 double, 0x4 Datum) und `decimal128Text` (genau über BigInt). Zahl und Währung mit deutschem Komma, Datum als TT.MM.JJJJ; Wahr/Falsch, Dauer, Fehler fallen weg. An der echten Nutzwertanalyse-Vorlage geprüft: Werte und Formel-Ergebnisse kommen heraus (z. B. 0,2), die zwei leeren Tabellen sind wirklich leer.
3. **Kontrast der Dialoge in den 13 alten Systemen** (Übergabe V318 „Offen e“): „Design anpassen“, Einstellungsmenü, Profil, Uhr/Kalender, Cockpit je System gemessen – **0 Fehler** (nur deaktivierte Knöpfe 2,57, nach WCAG ausgenommen). In allen Darstellungen gleich zu klein und allgemein behoben: Hinweise im Einstellungsmenü 10,8 px (`.menu__hint`), Kalenderwochen 10,5 px (`.clk-grid__kw`), Kachel-Namen im Cockpit 11 px (`.radar__front`) → jeweils 12 px. Nachgemessen 0 klein.
4. Prüfpunkte **190–191**, Handbuch Kap. 5 + 11 + Änderungsverzeichnis, Lastenheft „Gebaut V319“, APP_VERSION V319, Live-Projekt V319 (243 F-Punkte, 195 fertig, 18 teilweise, 26 offen).
5. Test-Browser wieder auf „Dunkel“ wie vorgefunden, Test-Tab geschlossen. Alt/⌥+N (v312-1) und Prüfpunkt 175 warten weiter auf Enrico.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (191 Punkte). Neu: **190** Suche nach Zahlen in Numbers-Tabellen, **191** kleine Schrift in Menü, Kalender und Cockpit (jetzt 12 px). Vorher Seite neu laden (Cmd+R).
