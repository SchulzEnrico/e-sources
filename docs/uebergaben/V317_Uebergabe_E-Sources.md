# V317 – Übergabe E-Sources

Stand: 06.12.2026 · Chat V317 · Nächster Chat: **V318 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V318 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V317“**, **F-267**, **F-248** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V313_Uebergabe_E-Sources.md` (**35 Docs**, gleiche Liste: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **187 Punkte**, Tabelle `memxwjne4af.2224`, **rev 95** (unverändert = „Befund“ leer). Neue Zeilen wie V313; Text ersetzen: `{op: "replace", target: {kind: "find", text: "(1–187)"}, …}`; Kopf `memxwjne4af.43` (Stand V317) mit `kind: "blocks"` + `ifHash` ersetzen (vorher `read` mit `{kind: "search", blocks: {first: "memxwjne4af.43"}}`), `as: "markdown"` (Fettes mit `**`) – alles in **einem** `update` mit drei `ops`.
>
> **Briefkasten:** zu Beginn und **immer wieder zwischendurch von selbst** `docs/Briefkasten/an-Claude.json` lesen, Block `lage` zuerst ansehen, bevor du Enrico etwas fragst. Der eingebaute Browser schreibt die Datei auch (eigene Daten) – Test-Tabs danach schließen. Antworten in `von-Claude.json` (python, `.tmp` + `os.replace`). Letzte Id: **`v314-3`** (V315–V317 kam nichts). Offen bei Enrico: Rückfrage Alt/⌥+N (v312-1).
>
> **ZUERST:** Rückmeldungen zu den Prüfpunkten **179–187** abwarten bzw. im Briefkasten lesen.
>
> **Offen danach:** (a) **Alt/⌥+N** je nach Enricos Antwort (v312-1). (b) Prüfpunkt 175 (Kopfleiste im Pad) – Enricos Rückmeldung. (c) Dokumente-Liste **im Pad** als eigene Sheet-Art: bräuchte ein neues Datenmodell – nur nach Entscheidungs-Doc, und nur wenn Enrico es nach Punkt 186 noch will. (d) iWork ’09 (`index.xml(.gz)`) ohne Volltext; Numbers-Zahlen nicht im Volltext. (e) Kontrast noch nicht gemessen: Task Desk mit offener Karte/Kartenfenster (hell/dunkel) und die Dialoge in den alten Systemen einzeln.
>
> **Lehren:** wie V316. Neu: (26) **kontrast.js ohne Einfügen laden:** `cp docs/uebergaben/kontrast.js web/node_modules/.kontrast-mess.js` (liegt schon da, gitignore), im Browser `await p.evaluate(async()=>{ (0,eval)((await (await fetch('/node_modules/.kontrast-mess.js')).text()) + ';window.kontrastMessen=kontrastMessen') })`, dann `p.evaluate((o) => window.kontrastMessen(o), { wurzel: 'body', max: 600 })` – `p.evaluate` nimmt höchstens **20 000 Zeichen**. (27) **Alte Systeme umschalten:** Zahnrad (`getByRole('button', {name: /Einstellungen/})`) › `getByRole('menuitem', {name: /Darstellung/})` › `menuitem` „Design anpassen“ › Radios `.design__retros input[type=radio]` mit `check({force: true})`; zurück: Rad `.design [role=slider]` erste, Pfeil hoch bis „Hell“. (28) Neue Farbregeln an Knöpfen in alten Systemen brauchen `--btn-ink` mit derselben Farbe (Test `titelleiste`). (29) Kopfleisten-Knöpfe: Regel `:root[data-theme] .toolbar.toolbar.toolbar button:not(…)` ist sehr stark – zum Überstimmen `.toolbar.toolbar.toolbar.toolbar > … button.x`. (30) Tests, die Quelltext lesen, nie mit `import.meta`/`node:fs/promises` (macht ESM, Gerüst bricht) – `src()` wie in `v316.test.ts`.
>
> Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks**; F-253 Schritt 6 ruht. „So automatisiert wie möglich“, nicht nach neuem Wunsch fragen. Prüfliste: neue Punkte ans Ende von `PRUEFLISTE` (**hinter 187**) und ins Doc V272 (`(V318) `). `PRUEF_REV` = **9**, `PRUEF_AGAIN` = [142]. `v317.test.ts` prüft `slice(185, 187)` und Länge 187 – bei neuen Punkten anpassen (`v316.test.ts` prüft jetzt nur noch „≥ 185“ und Version „≥ 316“).
>
> **Werkzeuge** wie V313 (Test-Gerüst V157 Z. 11–17 plus `sed`-Zeilen aus V301; Übersetzen im Ordner `web`: `cp ../docs/uebergaben/tp.js $HOME/tp.js; node $HOME/tp.js`). Liste **162** Dateien: erste Hälfte `head -81` (mit `KEEP=1`), zweite `tail -n +82`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (239 / 243); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V317:** **1958** grün (**162** `*.test.ts`, neu `v317.test.ts` 8; `v316` angepasst), `npx tsc --noEmit -p .` sauber.

## Was in V317 geschah

1. **Docs geprüft:** alle 35 ohne neue Kommentare, V272 rev 93 unverändert → jetzt rev 95 (Kopf V317, Punkte 186–187, „1–187“). Briefkasten zu Beginn und zwischendurch leer.
2. **Dokumente-Liste als Ansicht im Tab** (Übergabe V316 „Offen a“): Rad „Dokument“ im leeren Tab hat als erste Raste **„Alle Dokumente (Liste)“** (`W.DOCS_ALL = '*alle'`; `showInTab` lässt sie zu; Tab-Name „Dokumente“; übersteht Laden). `PortalDocs` in `PortalShow.tsx` zeigt dieselbe `DocsList` wie das Cockpit, Suchfeld „Dokumente durchsuchen“ in der Kopfzeile (Esc leert), Hinweiszeile im leeren Tab passend. Live geprüft: Liste mit 7 Dokumenten, Suche „pdf“ → 1, Esc → 7, „Andere Auswahl“ leert. Kein Entscheidungs-Doc – der Ort (gleiche Stelle wie Sheet/Projekt/Dokument) war eindeutig; die Sheet-Art im Pad bleibt offen (c).
3. **Kontrast der 13 alten Systeme** mit `kontrast.js`, ganze Seite: Linealgröße deckend mit Kennfarben-Streifen (NeXTSTEP 2,47, Win 2000 3,73, BeOS 4,06), Lineal-Werkzeuge voll deckend („123“: Ubuntu 3,13, OS 9 3,42, Aqua 4,47), „≡“-Knopf der Kopfleiste mit eigener Fläche (1,03–4,41; Amiga weiß), Terminal-Platzhalter im aktiven Fenster 60 → 85 % (3,77). Schrift nie unter 12 px: Adresszeile (9,8 px), Tab-Name (10,3 px), Lineal-Ziffern (10 px, alle Darstellungen), Stapel-Pfeile (9 px). Danach alle 13: 0 Fehler, 0 klein. Messweg in `kontrast.js` ergänzt.
4. Prüfpunkt **165** im Code bestätigt (`CardComments.tsx`: Bearbeiten/Löschen nur beim eigenen Kommentar, sonst „Antworten“); **175** wartet auf Enrico.
5. Prüfpunkte **186–187**, Handbuch Kap. 5 + 11 + Änderungsverzeichnis, Lastenheft „Gebaut V317“, APP_VERSION V317, Live-Projekt V317 (243 F-Punkte, 195 fertig, 18 teilweise, 26 offen).
6. Test-Browser wieder auf Hell, Portal-Tab geleert, Test-Tab geschlossen.

## Prüfliste für Enrico

Task Desk › „Prüfliste Testphase“ (187 Punkte). Neu: **186** alle Dokumente als Liste im Tab, **187** alte Systeme gut lesbar. Vorher Seite neu laden (Cmd+R).
