# V331 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V331 · Nächster Chat: **V332 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V332 E-Sources**. Lies diese Übergabedatei, dann `V330_Uebergabe_E-Sources.md` und `V329_Uebergabe_E-Sources.md` (neue Arbeitsweise) und `V328_Uebergabe_E-Sources.md` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (36 Docs: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **213 Punkte**, Tabelle `memxwjne4af.2224`, **rev 133** (unverändert = „Befund“ leer); Doc V320 Knoten `bc654bf3-952b` **rev 8**. Lesen per `read` mit `payload: {kind: "search", text: "213"}`.
>
> **Zuerst Baulauf prüfen (Lehre 71):** Im eingebauten Browser `https://api.github.com/repos/SchulzEnrico/e-sources/actions/runs?per_page=3` – Lauf zum V331-Commit muss `completed/success` sein (sonst Jobs ansehen: `…/runs/<id>/jobs`, Schritt `npm test`). Nur `t.page.goto` + `innerText` + `JSON.parse` nutzen, nie `tabs.getActive()` (druckt die ganze Seite). **Dann Briefkasten** (`lage.pruef`): sobald online V331 läuft (`app` „V331“), muss **213 von 213** im Stand sein. Echte Daten **nur online**, localhost nur Testdaten.
>
> **Offen (Funktion vor Design):** (m) Prüfpunkt **213 HEIC** von Enrico bestätigen lassen (online in Chrome: Notiz, Kennzeichen, Titelbild, Feedback, Dokument); (n) Prüfpunkt **212 Laufband** online bestätigen lassen; (l) „Neu verteilen“ vorschlagen, solange Punkte ohne Termin sind (08:16: 210–212, jetzt dazu 213); (j) Tagesboard „Prüfliste Testphase · Di 08.12.“ in `lage.plaene` bestätigen (Unerledigtes von Mo wandert mit); (g) Test-Browser aufräumen – nur wenn Zeit ist.
>
> **Werkzeuge:** wie V330 (`tp.js` immer frisch: `cp ../docs/uebergaben/tp.js $HOME/tp.js`). Liste jetzt **176** Dateien: erste Hälfte `head -88`, zweite `tail -n +89`; je Hälfte Zahl „== “ = Zahl „grün“-Zeilen. Prüfliste: neue Punkte hinter **213** und ins Doc V272 (`(V332) `; Kopf `.43` als `replace` mit `as: "markdown"`, **Feedback** und **Alt/⌥+F** fett – Formen per `read` mit `blocks: {first, last}`; `.281` „(1–213)“). `v331.test.ts` prüft `slice(212, 213)`, Länge 213 und APP_VERSION „V331“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v330`).
>
> **Lehre 71:** Ein Push heißt nicht, dass online etwas läuft. GitHub veröffentlicht nur, wenn `npm test` grün ist – V329 scheiterte zweimal still, online lief bis 08:16 V328. Nach jedem cpo den Baulauf selbst prüfen und erst dann auf den Briefkasten warten. **Lehre 72:** Was aus anderen Geräten kommt (iPhone-Fotos als HEIC), kann der Browser oft nicht selbst – jede Eingangsstelle läuft durch eine gemeinsame Regel statt eigener Prüfungen.

## Was in V331 geschah

1. **Docs** alle 36 ohne neue Kommentare (V272 rev 131, V320 rev 8).
2. **Briefkasten 08:15 kam von App V328.** Ursache: Die V329-Pushes (Läufe 367/368) scheiterten an `npm test`; erst V330 (Lauf 369) wurde 08:16 veröffentlicht. Nach Neuladen (08:16, App V330): **212 von 212**, keine offenen Einträge, 3 ohne Termin (210–212).
3. **Enrico 08:30 „irgendwie nimmt er keine HEIC Bilder an“:** Chrome/Edge lesen HEIC nicht; Auswahl ließ .heic zu, Verkleinern scheiterte still. **Allgemeine Regel „Jedes Bild ist lesbar, egal aus welchem Gerät“:** `workspace/heic.ts` – `readableImage` (Safari per Canvas, sonst heic-to 1.6.7 von jsDelivr, einmalig nachgeladen, fest eingestellte Fassung; misslingt es, bleibt die Datei). Eingebaut in `shrinkImage`, `photoFromFile`, `DocView.picOf`, Dokument-Ansicht (Original bleibt); Filter `isImageFile` (NoteEditor, FeedbackCard), `mediaKindOf` heic/heif; Dateiauswahlen mit `HEIC_ACCEPT`/`withHeic` (Pad, CardCover, PaperDocs, FeedbackCard, FieldMedia, KennPick, DocView). Das Laden des Wandlers im Browser selbst wurde nicht ausprobiert (Werkzeug abgelehnt) – nur geprüft, dass heic-to `heicTo` als Modul anbietet.
4. Prüfpunkt 213, APP_VERSION V331, `v331.test.ts` (13), `v330` auf „≥“; Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft „Gebaut V331“, Doc V272 rev 133, Live-Projekt V331 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen). **Tests 2088 grün, 0 rot (176 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**213** Punkte. Neu: **213** (iPhone-Fotos/HEIC überall). Offen ohne Termin: 210–213 – „Neu verteilen“ in der Planzeile verteilt sie mit.
