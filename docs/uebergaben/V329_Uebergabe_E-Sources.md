# V329 – Übergabe E-Sources

Stand: 07.12.2026 06:55 · Chat V329 · Nächster Chat: **V330 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V330 E-Sources**. Lies diese Übergabedatei, dann `V328_Uebergabe_E-Sources.md` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter). **Docs prüfen** wie V328 (36 Docs; V272 Knoten `6b68f17f-6a96` **rev 124**, 209 Punkte – Punkt 210 ist noch **nicht** im Doc; V320 rev 8). **Briefkasten** zuerst (`lage.pruef`): online muss **210 von 210** im Stand sein, 121–127 zwischen 120 und 128.
>
> **Neue Arbeitsweise (Entscheidung Enrico V329):** Echte Daten **nur in der Online-Fassung** (schulzenrico.github.io/e-sources/, Gist-Abgleich). **localhost = nur Testdaten**, dort gleicht E-Sources nie ab (`LOCAL_DEV` in `gist.ts`). Änderungen sieht Enrico also erst nach seinem cpo online (Bau ca. 2 Min.). Der Briefkasten kommt nur von der Online-Fassung in Chrome/Edge mit „Ordner wählen …“. Lehre 68 (Dev-Server bestätigt sofort) gilt nicht mehr für Enricos Daten.
>
> **Zuerst (nicht committet, liegt im Arbeitsordner):** Task Desk – der Streifen „Alle Aufgaben“ zeigt keine Liste mehr (Enrico 06:49: „Diese Auflistung brauchen wir da eigentlich nicht. Gleiches gibt es doch auch im Cockpit. Hier nimmt sie nur Platz weg“). In `components/TaskDesk.tsx` (`if (p.strip)`) sind Rad „Demnächst“, Sortieren, „Mehrere …“ und die Liste raus; Titel mit Zahlen und die Knöpfe rechts bleiben. `tsc` sauber. **Offen dazu:** CSS des Streifens prüfen (Höhe, `.tdk__striplist` in `v285.test.ts` Z. 87 prüft nur CSS-Text), nicht mehr benutzte Variablen/Wheels im Strip-Zweig, ggf. Pills als Knopf zur Übersicht, Prüfpunkt 211, Test `v330.test.ts`, Handbuch („Alle Aufgaben“ Kap. 5, Z. ~148–152), Lastenheft.
>
> **Danach:** Handbuch + Lastenheft für V329 nachtragen („Gebaut V329“, Handbuch Kap. 2 Abgleich + Kap. 5 Prüfliste + Änderungsverzeichnis), Prüfpunkt 210 ins Doc V272 (`(V329) `, Kopf `.43`/„1–210“, Stand), Live-Projekt (`python3 tools/live_project.py V330 2026-12-07`), **Volltest** (in V329 nur v325–v329 + resync gelaufen, Liste jetzt **174** Dateien: `head -87` / `tail -n +88`). Dann offene Punkte aus V328: (l) „Neu verteilen“ für Punkte ohne Termin vorschlagen; (j) Tagesboard Di 08.12. bestätigen; (g) Test-Browser aufräumen.

## Was in V329 geschah

1. Docs alle unverändert, Briefkasten 06:02 ohne offene Einträge.
2. **Datenverlust Nr. 3 (06:14):** Die Online-Fassung hatte einen alten eigenen Stand (403 Notizen, Prüfliste 117–209, kein Plan). Beide Seiten „geändert“ → der neuere gewann → hochgeladen → localhost übernahm ihn (Briefkasten: 93 von 209, `fehlen 1–116`).
3. **Rettung:** Enrico lud online im Abgleich „Frühere Fassungen …“ die Fassung **05:58 · 566 Notizen** → Plan, Tagesboard (26 offen), Kommentare zurück. Danach Briefkasten online (06:48): 202 von 209, **121–127 fehlten** schon in dieser Fassung.
4. **Gebaut + committet (300bd6e, gepusht 06:52):** `LOCAL_DEV` – kein Abgleich auf dem Dev-Server (Text im Abgleich-Fenster); `conflictShrinks` (gist.ts) – bei Änderungen auf beiden Seiten nie den kleineren Stand still hochladen, Rückfrage mit „Trotzdem von dort holen“; `PRUEF_WEG_AB` = **1** (fehlt ohne `weg` = kommt wieder, für alle Punkte); fehlende Punkte kommen an ihre Stelle in der Nummernfolge; Prüfpunkt 210; APP_VERSION V329; `v329.test.ts` (8), `v326`/`v328` angepasst.
5. **Lehre 69:** Zwei Browser mit eigenem Stand plus „neuerer gewinnt“ ist gefährlich, sobald ein Gerät morgens von selbst ändert (Tagesboard, Nachlegen). Eine Quelle für echte Daten, und ein kleinerer Stand gewinnt nie still.

**Tests V329:** v325–v329 und resync grün, `npx tsc --noEmit -p .` sauber; Volltest steht aus.
