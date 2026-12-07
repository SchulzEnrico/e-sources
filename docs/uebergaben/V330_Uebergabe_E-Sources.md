# V330 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V330 · Nächster Chat: **V331 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V331 E-Sources**. Lies diese Übergabedatei, dann `V329_Uebergabe_E-Sources.md` (neue Arbeitsweise) und `V328_Uebergabe_E-Sources.md` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (36 Docs: 28 per `grep` wie V275 plus V245, V247, V272, V282, V303, V311, V312, V320; leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11.). Doc V272 Knoten `6b68f17f-6a96`: **212 Punkte**, Tabelle `memxwjne4af.2224`, **rev 131** (unverändert = „Befund“ leer); Doc V320 Knoten `bc654bf3-952b` **rev 8**. Lesen per `read` mit `payload: {kind: "search", text: "212"}` – `rev` steht oben.
>
> **Briefkasten** zuerst (`lage.pruef`): sobald die Online-Fassung V330 läuft (`app` „V330“), muss **212 von 212** im Stand sein. Dazu bestätigen lassen: Laufbänder laufen online (Prüfpunkt 212). Echte Daten **nur online** (schulzenrico.github.io/e-sources/), **localhost nur Testdaten** ohne Abgleich – Änderungen sieht Enrico erst nach seinem cpo (Bau ca. 2 Min.).
>
> **Offen (Funktion vor Design):** (l) Enrico **„Neu verteilen“** in der Planzeile der Prüfliste vorschlagen (nicht selbst tun), falls noch Punkte ohne Termin sind (Stand 06:56: 15, u. a. 208–210; dazu 211–212); (j) Tagesboard „Prüfliste Testphase · Di 08.12.“ in `lage.plaene` bestätigen (Unerledigtes von Mo wandert mit); (g) Test-Browser aufräumen – mit der neuen Arbeitsweise unkritisch (localhost = Testdaten), nur wenn Zeit ist.
>
> **Werkzeuge:** wie V328. **Neu V330:** `docs/uebergaben/tp.js` ersetzt `import.meta.env` beim Übersetzen (sonst brechen `v304` und `workspace` ab) – also immer `cp ../docs/uebergaben/tp.js $HOME/tp.js` neu holen. Liste jetzt **175** Dateien: erste Hälfte `head -87`, zweite `tail -n +88`; je Hälfte prüfen, dass Zahl „== “ = Zahl „grün“-Zeilen ist (sonst ist eine Datei abgebrochen). Prüfliste: neue Punkte hinter **212** und ins Doc V272 (`(V331) `; Kopf `.43` per `find` „(Punkte 211–212).“ ersetzen/anhängen, `.281` „(1–212)“, „2026 (V330)“). `v330.test.ts` prüft `slice(210, 212)`, Länge 212 und APP_VERSION „V330“ – bei neuen Punkten/Version anpassen (wie `v329` auf „≥“).

## Was in V330 geschah

1. **Docs** alle 36 ohne neue Kommentare, V272 rev 124, V320 rev 8.
2. **Briefkasten** (06:56, App V329): `lage.pruef` **210 von 210** – 121–127 wieder an ihrer Stelle, V329 bestätigt; keine offenen Einträge; 15 offen ohne Termin.
3. **Task Desk – Streifen „Alle Aufgaben“ ohne Liste** fertig: CSS aufgeräumt (`.tdk__striplist`, `.tdk__stripnone`, Auswahl-Leiste im Streifen raus), Knöpfe rechtsbündig, die Zahlen „überfällig/heute“ sind ein Knopf ins Cockpit „Aufgaben“ (`.tdk__pillbtn`, Enter/Klick, Fokusrahmen). Im eingebauten Browser auf localhost geprüft (Streifen 38 px, Enter öffnet Cockpit, Esc schließt).
4. **Volltest nachgeholt:** 6 alte Tests an V329/V330 angepasst (`v284`, `v285`, `v295`, `v296`, `v307`, `v309`; Löschen jetzt mit `markPruefGone`), `tp.js` repariert. **2075 grün, 0 rot** (175 Dateien), `tsc` sauber.
5. **Enrico 08:08 „Die Laufbänder funktionieren in der Online Version nicht“:** Der ungebrochene Laufbandtext ging als Mindestbreite in die Kanban-Spalte ein (nachgestellt: 1810 statt 248 px) – der Text passte immer, das Band stand still. Lokal unsichtbar (Testdaten ohne offene Erwähnungen). Allgemeine Regel „Ein Laufband bestimmt nie die Breite seines Behälters“: `.tick__win { contain: inline-size; }`. **Lehre 70:** Was nur mit echten Daten auftritt (lange Texte, offene Erwähnungen), zeigt localhost mit Testdaten nicht – mit eingefügten Elementen nachstellen und messen.
6. Prüfpunkte 211–212, APP_VERSION V330, `v330.test.ts` (8), Handbuch Kap. 5 + Änderungsverzeichnis (V329 + V330), Lastenheft „Gebaut V329“ + „Gebaut V330“, Doc V272 rev 131 (Punkte 210–212), Live-Projekt V330 (244 F-Punkte: 196 fertig, 18 teilweise, 26 offen).

## Prüfliste für Enrico

**212** Punkte in Task Desk › „Prüfliste Testphase“. Neu: **210** (echte Daten nur online), **211** (Streifen „Alle Aufgaben“ ohne Liste) und **212** (Laufband bei langen Kommentaren). Alle drei haben noch keinen Termin – „Neu verteilen“ in der Planzeile verteilt sie mit.
