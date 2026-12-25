# A517 – Übergabe E-Sources (Aus Datei laden, Dateien auf den Desk ziehen)

Stand: 25.12.2026 vormittags · Chat A517 · Nächster Chat: **A518 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A517** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A517** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A518 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-51** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–534). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A517 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`, dauert etwa vier Minuten). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A517 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei. Freigaben braucht der übliche Ablauf keine: Lesen, Schreiben, Tests und GitHub gehen, Überflüssiges kommt nach `Projects/_to_delete/`.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A517 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522). Die meisten offenen Punkte brauchen Konten, eine neue Hülle oder eine Entscheidung.

## Geändert in A517
- **F-51, F-210, „Aus Datei laden …“ im Zahnrad** lädt jetzt auch Desk-, Notizen- und Aufgaben-Layouts und Board-Vorlagen, vorher nannte es nur den richtigen Ort. Meldung am Zahnrad mit „Rückgängig“, bei Layouts auch „Wechseln“ (zeigt es in der passenden Ansicht). Code: `loadLayoutFile.ts` (`planLayoutLoad`), `loadPartAt` in `App.tsx`.
- **Slot und Pad über das Zahnrad:** Nach „Rückgängig“ steht jetzt auch dort, dass es wieder weg ist, der Fokus liegt danach auf dem Zahnrad.
- **Dateien vom Rechner auf E-Sources ziehen (neu):** Slot, Pad, Layouts und Board-Vorlage kommen auf diesem Desk dazu, Meldung an der Stelle des Loslassens. Vorher öffnete der Browser die Datei, in einem neuen Tab oder anstelle von E-Sources. Code: `dropFiles`, `fileOver`, `fileHere` in `App.tsx`.
- **Notiztext:** Eine andere Datei als ein Bild verschwand dort beim Loslassen still, jetzt wird sie geladen oder erklärt (`NoteEditor.tsx`).
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt, Lehren 533 und 534.

## Von Claude festgelegt, noch nicht bestätigt
- Einen ganzen Stand lädt das Ziehen nicht, nur das Zahnrad, damit nichts aus Versehen ersetzt wird. Immer nur eine Datei auf einmal.
- Aus A516, A515, A514, A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A517
- A516 (`c244634`) online: build und deploy „success“, 0 Anmerkungen.
- 3841 Tests und der Bau laufen durch, davon 8 neue in `a517.test.ts`.
- Neue Browserprüfungen mit Chrome unter Linux ohne Fehler: `zahnrad_laden_pruefen.py` (1440, 1100, 820 und 390 Pixel, hell, dunkel, englisch) und `datei_ziehen_pruefen.py` (echtes Ziehen über das DevTools-Protokoll, auch über einer Seite im Portal und im Notiztext). `layout_datei_`, `slot_datei_` und `pad_datei_pruefen.py` ebenfalls ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Ziehen aus dem Finder und dem Explorer, in Safari und in der Desktop-App.
- „Aus Datei laden …“ mit Layouts in der Desktop-App und in Safari.
- Unverändert aus A516, A515, A514 und A513.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Kommt eine gezogene Datei direkt über einer fremden Seite im Portal an, ohne vorher über einen Teil von E-Sources zu laufen, erfährt E-Sources nichts davon. Im Browser öffnet sie dann dieser.
- „Slot aus Datei laden …“ nimmt weiter nur Slots und nennt bei anderen Dateien den Ort.
- Zeigt ein Tab ein Projekt oder Dokument, steht in Slot- und Desk-Layout-Datei nur der Verweis.
- Bilder im Text liegen nur auf dem Gerät und gehen in keine Datei mit.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A516_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A516, A515, A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
