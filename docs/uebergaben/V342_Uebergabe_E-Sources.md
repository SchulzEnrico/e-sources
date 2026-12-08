# V342 – Übergabe E-Sources

Stand: 08.12.2026 · Chat V342 (kurzer Prüf-Chat, 06:37–06:50) · Nächster Chat: **V343 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V343 E-Sources**. Lies diese Übergabedatei, dann `V341_…` (Lehre 92), `V340_…` (Startanweisung, Werkzeuge, Lehren 90–91) und `V339_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem Einfrieren per Kennung). **Docs prüfen** wie V340 (42 Kennungen per `grep` wie V339, `d8fd40da-…` = Folien → `read_comments`, übrige per `Claude_Docs query` mit `object: "utterance"`; leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 (`a1559ad3-…`) Knoten `6b68f17f-6a96`: **224 Punkte, rev 162**. Leitfaden `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**.
>
> **Zuerst Baulauf prüfen** (Lehre 71/83): Lauf zum V342-Commit (**384** erwartet) `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`. V342 ändert nur Doku (diese Übergabe) – App und /praesentation/ unverändert.
>
> **Dann Briefkasten** (`lage.pruef`, `lage.plaene`): online App **„V340“**, **224 von 224**. Beim Sheet „Prüfliste Testphase“ nach Enricos Druck auf **„Termine entfernen“**: **kein `plan` mehr**, `tagesboard: false`, `offenOhneTermin` ≈ alle offenen. **Stand in V342 (06:47 Ortszeit):** Briefkasten unverändert seit 05:32 UTC (App **V338**, 223/223, Plan aktiv) – vor Ende von Lauf 382 (05:33) und 383 (05:38), also nach Lehre 92 noch kein Befund. Enrico wurde in V342 gebeten, den Online-Tab neu zu laden und Prüfpunkt 224 zu machen. Kommt der Stand wieder von V338/V332: Enrico im Chat bitten, den Online-Tab neu zu laden (Cmd+Shift+R) und dann Prüfpunkt 224 zu machen. Keine Termine setzen, keinen Plan vorschlagen (Lehre 91).
>
> **HAUPTAUFGABE – Präsentation 18.12. (wie V340):** Enrico übt ab **Do 10.12.** auf /praesentation/. Befunde (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“, Folien, Leitfaden) – Anpassungen **nur in `web/praesentation/`**, jede Abweichung in `LIESMICH.md`. Letzter Stand **So 14.12.**, danach nur auf Zuruf. Offen: **Di 08.12. Uhrzeit und Beamer-Anschluss** (P1) → Doc P-01 Frage P1, Folie 1, Leitfaden. Offene Frage (P-03): Fixe der Kopie in die App übertragen? Nur auf Zuruf.
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online (Punkt 217); Prüfpunkte 212–217 online bestätigen; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V340 (Test-Gerüst, `tp.js`, 183 Dateien, `tsc`).
>
> **Lehre 92:** Ein Briefkasten-Stand kurz nach dem Push sagt nichts über die neue Fassung – erst Zeitpunkt von Briefkasten (`stand`) und Ende des Baulaufs vergleichen, bevor man „noch nicht gedrückt“ als Befund meldet.

## Was in V342 geschah

1. **Lauf 383 grün** (446c4e3, fertig 05:38 UTC): `build` mit „Run npm run build“ und „Präsentation (eigene Kopie)“ `success`, `deploy` `success`.
2. **Briefkasten** unverändert (`stand` 05:32 UTC, App V338, 223/223, `offen` leer, Plan aktiv) – älter als Lauf 382/383, also kein Befund (Lehre 92). „Termine entfernen“ noch nicht bestätigt.
3. **Docs:** 41 Docs + Folien ohne neue Kommentare (Hinweis: `Claude_Docs query` braucht `container.kind: "project"`, nicht `"doc"`).
4. Keine Code-Änderung. Tests unverändert **2177 grün, 0 rot (183 Dateien)**.

## Prüfliste für Enrico

**224** Punkte, unverändert. Offen für dich: **224** – Online-Tab neu laden (Cmd+Shift+R, oben muss „V340“ stehen), dann in der Prüfliste die Planzeile › **„Termine entfernen“** (einmal Rückgängig ausprobieren, dann wieder „Termine entfernen“).
