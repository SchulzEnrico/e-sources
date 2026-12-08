# V343 – Übergabe E-Sources

Stand: 08.12.2026 · Chat V343 · Nächster Chat: **V344 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V344 E-Sources**. Lies diese Übergabedatei, dann `V340_…` (Startanweisung, Werkzeuge, Lehren 90–91) und `V339_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem Einfrieren per Kennung). **Docs prüfen** wie V340 (42 Kennungen per `grep` wie V339, `d8fd40da-…` = Folien → `read_comments`, übrige per `Claude_Docs query` mit `container.kind: "project"` und `object: "utterance"`; leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 (`a1559ad3-…`) Knoten `6b68f17f-6a96`: **225 Punkte, rev 166**. Leitfaden `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**.
>
> **Zuerst Baulauf prüfen** (Lehre 71/83): Lauf zum V343-Commit (**385** erwartet) `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`. V343 ändert die App (nicht /praesentation/).
>
> **Dann online nachprüfen (wichtig, Lehre 93):** im eingebauten Browser `https://schulzenrico.github.io/e-sources/` in **zwei** Tabs (beide oben „V343“), im ersten Tab eine Notiz öffnen und Taste für Taste schreiben (`keyboard.press`), dabei in beiden Tabs `Storage.prototype.setItem` für `esource.workspace.v8` mitzählen: im Leerlauf **0** Speichervorgänge, Text vollständig, Schreibmarke am Ende. Danach zweiten Tab schließen, Testnotiz im ersten Tab verwerfen.
>
> **Dann Briefkasten** (`lage.pruef`, `lage.plaene`): online App **„V343“**, **225 von 225**. Prüfpunkt **224** („Termine entfernen“) war bis 07:27 UTC noch nicht gedrückt (Plan aktiv). Nach dem Druck: **kein `plan`**, `tagesboard: false`. Keine Termine setzen, keinen Plan vorschlagen (Lehre 91).
>
> **Enricos Befund 08.12. 08:38:** Schreibmarke springt beim Schreiben in Notizen vor den gerade geschriebenen Buchstaben, Ablegen ins Dock und „Notiz zur Webseite“ klappen nicht. → Ursache und Fix siehe unten (Prüfpunkt 225). Wenn Enrico nach dem Neuladen **aller** Tabs (Cmd+Shift+R) Dock oder „Notiz zur Webseite“ weiter als fehlerhaft meldet, ist das ein **eigener** Fehler – dann einzeln nachstellen.
>
> **HAUPTAUFGABE – Präsentation 18.12. (wie V340):** Enrico übt ab **Do 10.12.** auf /praesentation/. Befunde (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“, Folien, Leitfaden) – Anpassungen **nur in `web/praesentation/`**, jede Abweichung in `LIESMICH.md`. Letzter Stand **So 14.12.**, danach nur auf Zuruf. Offen: **Di 08.12. Uhrzeit und Beamer-Anschluss** (P1) → Doc P-01 Frage P1, Folie 1, Leitfaden. Offene Frage (P-03): Fixe der Kopie in die App übertragen? Nur auf Zuruf. (Der V343-Fix betrifft die Kopie kaum – dort gibt es kein Live-Projekt-Auffrischen mit Schreibschutz; nur auf Zuruf übertragen.)
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online (Punkt 217); Prüfpunkte 212–217 online bestätigen; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V340 (Test-Gerüst, `tp.js`), Liste jetzt **184** Dateien: erste Hälfte `head -92`, zweite `tail -n +93`. Prüfliste: neue Punkte hinter **225**. `v343.test.ts` prüft Länge **225** und APP_VERSION „V343“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v340`). `gpm.test.ts` Z. 761 unverändert. Achtung: `device_bash` darf nichts löschen – keine Hilfsdateien im Repo anlegen (eine leere `v343b.tmp` liegt in `Projects/_to_delete/`).
>
> **Lehre 93:** Wenn Eingaben „zurückspringen“, obwohl der Editor allein sauber schreibt, zuerst prüfen, ob jemand den Stand von außen überschreibt: in zwei Tabs `localStorage.setItem` mitzählen und empfangenen mit zurückgeschriebenem Stand vergleichen. Jedes Feld, das ein Automatismus prüft (hier `project.live`), muss das Einlesen (`parse…`) überstehen – sonst läuft der Automatismus nach jedem Laden, Abgleich und Tab-Empfang wieder.

## Was in V343 geschah

1. **Lauf 384 grün** (4fc7c90, 05:45 UTC), „Präsentation (eigene Kopie)“ `success`. **Docs:** 41 Docs und Folien ohne neue Kommentare, V272 rev 162, Leitfaden rev 15. **Briefkasten** 05:45 und 07:27 UTC: online **App V340, 224/224** (nach Lauf 382 – damit online bestätigt); Plan der Prüfliste noch aktiv → „Termine entfernen“ noch nicht gedrückt.
2. **Enricos Befund 08:38** (Schreibmarke springt, Dock, Notiz zur Webseite). Im eingebauten Browser online nachgestellt: ein Tab allein schreibt sauber („Hallo Welt“, Marke am Ende). Mit **zweitem Tab** wird „abcdefgh“ zu „cdbfhg“ – Buchstaben verloren, Marke vor dem letzten Buchstaben. Beide Tabs speicherten im Leerlauf alle ~50 ms; Vergleich empfangen/zurückgeschrieben: nur Live-Notiz `es-n-ms1` (Spur „created“ jetzt) und `pj-es.changed` – also `refreshLiveProject` in beiden Tabs im Wechsel.
3. **Ursache (seit F-235, V136):** `parseProjects` (`noteObjects.ts`) übernahm `live` nicht → nach jedem Einlesen `liveStale` → Auffrischen → speichern → anderer Tab liest ein, verliert `live`, frischt auf … Endlosschleife, die jede Eingabe überschreibt (auch Dock, Notiz zur Webseite). Mit einem Tab fiel es nicht auf (einmal je Laden).
4. **Behoben (allgemein):** `live` bleibt beim Einlesen (nur `V` + Zahl); in `App.tsx` frischt jeder Tab das Live-Projekt **höchstens einmal** auf (`liveDone`) – schützt auch gegen einen Tab einer anderen Fassung. Lokal nicht nachstellbar (Schreibschutz nur im Bau) → online nach cpo prüfen.
5. Prüfpunkt **225**, APP_VERSION **V343**, `v343.test.ts` (7), `v340` auf „≥“; Doc V272 Zeile 225 + Kopf (rev 166); Handbuch Kap. 5 + Änderungsverzeichnis; Lastenheft „Gebaut V343“; Live-Projekt V343. **Tests 2184 grün, 0 rot (184 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**225** Punkte. Neu: **225** – alle E-Sources-Tabs neu laden (Cmd+Shift+R, oben „V343“) oder bis auf einen schließen, dann schreiben, Dock, Notiz zur Webseite. Weiter offen: **224** („Termine entfernen“).
