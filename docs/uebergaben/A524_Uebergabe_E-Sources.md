# A524 – Übergabe E-Sources (Collections am Mac geprüft, ⌘Z nach dem Umziehen, gleiche Namen werden eine)

Stand: 25.12.2026 abends · Chat A524 · Nächster Chat: **A525 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A524** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A524** | neu laden; neu ist nur der Name neuer GitHub-Schlüssel |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A525 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 541, 551–563). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A524 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556). Dann „Mit Enrico“ unten. Briefkasten und „2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund über Computer Use). Vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Doppelte „ES-zen“ am Mac ansehen:** In der Auswahl am + stand „ES-zen“ zweimal. Nach dem Neuladen und der ersten Bedienung darf es nur noch einmal dastehen.
3. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es A524 und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
2. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
3. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542).

## Geändert in A524
- **⌘Z nach dem Umziehen (F-290):** Strg/⌘+Z nimmt das Umziehen einer Collection und das Ablegen auf einem anderen Desk zurück, auch wenn die Meldung schon weg ist. `movedBy` in `useWorkspace.ts`, `LayoutSnap.drop`, `dropUndone` in `deskDrag.ts`.
- **Gleicher Name, eine Collection:** `joinTwins` in `setNames.ts` läuft nach jeder Bedienung. Seiten, Lesezeichen und Entferntes werden zusammengeführt, alle Verweise ziehen mit.
- **Umbenennen überall:** auch in gespeicherten Layouts und auf den Desks der anderen Geräte (`spreadNames`), beim Zusammenführen `carrySets` in `deviceMerge.ts`. Der offene Punkt aus A522 und A523 ist damit erledigt.
- **GitHub-Schlüssel (F-285):** Gast-Schlüssel mit Datum und Uhrzeit, in ES-zen auch der Abgleich-Schlüssel mit Gerät. `GUEST_TOKEN_URL` gibt es nicht mehr.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 560 bis 563.

## Von Claude festgelegt, noch nicht bestätigt
- Benennt Enrico ein Portal so wie eine vorhandene Collection, gehört es danach zu ihr.
- Aus A523 und früher: siehe dort.

## Geprüft in A524
- A523 (`09108df`) online: Lauf 611, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A523 geladen, ES-zen auf neuer Fassung. Auswahl am + geht auf, „Jobsuche“ ließ sich umziehen, die Seite blieb dabei geladen. „Rückgängig“ in der Meldung kam beim Prüfen zu spät, der Desk ist von Hand wieder wie vorher angeordnet.
- Alle Tests und der Bau laufen durch, neu `a524.test.ts` (15).
- Browserprüfungen ohne Fehler: `collections_pruefen.py` (ergänzt um Strg+Z und gleiche Namen), `desks_abgleich_` und `gast_pruefen.py`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- ⌘Z nach dem Umziehen in der Desktop-App am Mac.
- Collections auf dem iPad, eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.
- Ziehen zwischen zwei Fenstern im Browser (`desk_ziehen_pruefen.py` braucht Xlib, in der Cloud nicht da), nur als Test.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A523 oder älter räumt doppelte Collections nicht auf: überall A524 laden.
- Der gemerkte Slot gilt, solange der Slot nicht leer wird. Liegt eine Collection allein in einem Slot und wird geschlossen, wählt E-Sources beim nächsten Mal den Platz.
- Übrige offene Punkte: siehe Übergaben A523, A522, A521, A520 und die dort genannten.
