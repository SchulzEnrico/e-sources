# V344 – Übergabe E-Sources

Stand: 08.12.2026 · Chat V344 · Nächster Chat: **V345 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V345 E-Sources**. Lies diese Übergabedatei, dann `V343_…` (Startanweisung, Lehre 93) und `V340_…` (Werkzeuge, Lehren 90–91) sowie `V339_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem Einfrieren per Kennung). **Docs prüfen** wie V343 (42 Kennungen per `grep` wie V339 – volle UUIDs, die drei Kurzformen `2d141367`, `f9023c68`, `a1559ad3` nicht doppelt zählen; `d8fd40da-…` = Folien → `read_comments`, übrige per `Claude_Docs query` mit `container.kind: "project"` und `object: "utterance"`; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 (`a1559ad3-…`) Knoten `6b68f17f-6a96`: **226 Punkte, rev 169**. Leitfaden `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**.
>
> **Zuerst Baulauf prüfen** (Lehre 71/83): Lauf zum V344-Commit (**386** erwartet) `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`. V344 ändert die App (nicht /praesentation/). Tipp: Nach dem cpo dauert `npm test` rund 2 Min. – Lauf mit einer Warteschleife (`goto` + `innerText`, je Skript ≤ 35 s) abwarten.
>
> **Dann online nachprüfen (Prüfpunkt 226):** im eingebauten Browser `https://schulzenrico.github.io/e-sources/` (Fassung im Code: `"V344"` in einem der Skripte), Browser vorher mit `browser.show()` sichtbar machen (sonst laufen `requestAnimationFrame` und damit die Regel nicht). Neue Notiz, 30 Zeilen per `keyboard.press` + Enter, dann messen: Unterkante der Schreibmarke mindestens ~12 px über `.note__actions` (Oberkante). 25× Pfeil hoch/runter: Marke bleibt im Bereich. Danach Testnotiz **verwerfen**.
>
> **Dann Briefkasten** (`lage.pruef`, `lage.plaene`): online App **„V344“**, **226 von 226**. Bis 07:51 UTC kam der Stand noch von **App V340** (alter Tab in Enricos Chrome, Plan aktiv) – Enrico wurde gebeten, alle Tabs neu zu laden (Prüfpunkt 225) und „Termine entfernen“ zu drücken (224). Danach: **kein `plan`**, `tagesboard: false`. Keine Termine setzen, keinen Plan vorschlagen (Lehre 91).
>
> **HAUPTAUFGABE – Präsentation 18.12. (wie V340):** Enrico übt ab **Do 10.12.** auf /praesentation/. Befunde (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“, Folien, Leitfaden) – Anpassungen **nur in `web/praesentation/`**, jede Abweichung in `LIESMICH.md`. Letzter Stand **So 14.12.**, danach nur auf Zuruf. Offen: **Di 08.12. Uhrzeit und Beamer-Anschluss** (P1) → Doc P-01 Frage P1, Folie 1, Leitfaden (bis V344 nicht gemeldet). Offene Frage (P-03): Fixe der Kopie in die App übertragen? Nur auf Zuruf. Die V344-Regel („Text läuft mit“) ist **nicht** in der Kopie – nur auf Zuruf übertragen (dort wird kaum geschrieben).
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online (Punkt 217); Prüfpunkte 212–217 online bestätigen; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V340 (Test-Gerüst, `tp.js`), Liste jetzt **186** Dateien: erste Hälfte `head -93`, zweite `tail -n +94`. `run.sh` = Schleife aus `V157_…` Z. 15 (ohne `rm`/`tsc`). Prüfliste: neue Punkte hinter **226**. `v344.test.ts` prüft Länge **226** und APP_VERSION „V344“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v343`). `gpm.test.ts` Z. 761 unverändert. `device_bash` darf nichts löschen – keine Hilfsdateien im Repo anlegen. **Vorprobe einer neuen Regel online:** Dateien mit `npx tsc --outDir $HOME/ck --module es2020 …` übersetzen, als Text per `page.evaluate` einspielen (Funktionen an `window.__…` hängen zum Messen), danach Seite neu laden.
>
> **Lehre 94:** Der Browser rollt die Schreibmarke nur bis an den Rand des Scrollbereichs – eine klebende Leiste (`sticky`) darin verdeckt die Zeile trotzdem. Was eine Leiste in einen Scrollbereich klebt, muss die Schreibmarke selbst freihalten; deshalb gilt die Regel **einmal am Dokument** (`installCaretKeep`), nicht je Feld. **Lehre 95:** Prüfungen mit `requestAnimationFrame` im eingebauten Browser nur bei sichtbarem Browser (`browser.show()`) – verdeckt pausiert die Seite.

## Was in V344 geschah

1. **Lauf 385 grün** (3f40456, 07:50 UTC), „Präsentation (eigene Kopie)“ `success`. **Online mit zwei Tabs (beide V343):** im Leerlauf 0 Speichervorgänge in beiden Tabs; beim Schreiben speichert nur der schreibende Tab (26×), der zweite schreibt nichts zurück; Text „V344 Test abcdefghijklmn“ vollständig, Marke am Ende. Zweiter Tab geschlossen, Testnotiz verworfen (die alte Testnotiz aus V343 ist ebenfalls weg).
2. **Docs:** 41 Docs und Folien ohne neue Kommentare, V272 rev 166 („Befund“ leer), Leitfaden rev 15. **Briefkasten** 07:50/07:51 UTC: App **V340**, 224/224, Plan aktiv, keine offenen Einträge.
3. **Enrico 08:57/08:58:** „Was mir fehlt ist, dass das Fenster des Textes in den Notizen beim Schreiben automatisch mit hoch läuft … sonst sehe ich den Text nicht, den ich schreibe“ – „Das soll überall so sein, wo geschrieben werden kann.“ Online nachgestellt: Scrollbereich `.note` rollt mit, aber `.note__actions` (sticky, unten, 50 px) liegt über der Zeile mit der Marke (Marke 472–491, Leiste 442–492).
4. **Gebaut (allgemeine Regel, F-267):** `workspace/caretPlan.ts` (`visibleBand`, `caretScroll`, `CARET_GAP` 12), `components/caretKeep.ts` (`installCaretKeep` in `main.tsx`: `input` und Navigationstasten am Dokument, Marke aus Auswahl/Spiegel für `textarea`, alle Scrollbereiche innen zuerst, klebende/feste Geschwister der Vorfahren als Leisten). Vorprobe online eingespielt: nach Enter Marke 555, Leiste 568; 6 weitere Zeilen und 25× Pfeil hoch/runter sichtbar; Kommentarfeld richtig gerechnet. Test- und Probe danach entfernt (Notiz verworfen, Seite neu geladen).
5. Prüfpunkt **226**, APP_VERSION **V344**, `caretPlan.test.ts` (10), `v344.test.ts` (2), `v343` auf „≥“; Doc V272 Zeile 226 + Kopf (rev 169); Handbuch Kap. 5 + Änderungsverzeichnis; Lastenheft „Gebaut V344“; Live-Projekt V344. **Tests 2196 grün, 0 rot (186 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**226** Punkte. Neu: **226** – Notiz lang schreiben, bis der Text an die Leiste stößt: Er läuft von selbst hoch; auch Kommentar und Formular-Textfelder, auch mit Pfeiltasten. Weiter offen: **225** (alle Tabs neu laden), **224** („Termine entfernen“).
