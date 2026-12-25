# A513 – Übergabe E-Sources (Pads im Radar ordnen)

Stand: 25.12.2026 vormittags · Chat A513 · Nächster Chat: **A514 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A513** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A513** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A514 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-206** (Schritt 5, Ende) und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–525). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A513 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A513 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A513 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522). Naheliegend: „Als Datei speichern“ für Pads (F-206, N9). Vorher klären, ob Notizen mit in die Datei gehören, das Doc V82 sagt es nicht.

## Geändert in A513
- **F-206, Pads im Radar ordnen (Doc V82, Option C2):** Im Cockpit „Notizen“ lassen sich Pads am Rahmen oder an ihrer Zeile ziehen: auf einen Slot, eine Hälfte, den Rand des Desks, ins Dock oder auf einen anderen Desk. Im eigenen Notes & Docs Desk andocken und tauschen. Tastatur: Alt/⌥+Pfeil, mit Umschalt die Größe. Code: `placePad` in `padDrag.ts`, Aktion `padSpot`, `padSpotAt` in `App.tsx`, Oberfläche `NotesCockpit.tsx`.
- **Behoben:** Der Dock-Streifen im Radar war unlesbar schmal. „Dieser Desk“ stand dort auch auf Englisch deutsch. Hilfe und Tour nannten „Im Cockpit ordnen …“ und „Notiz suchen …“, die es im Menü seit V228 nicht mehr gibt.
- Beim Ziehen steht nirgends mehr ein Tooltip im Weg.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Tour „Cockpit“ (Schritt „Pads anordnen“), Handbuch, Lastenheft, Live-Projekt, Lehren 524 und 525.

## Von Claude festgelegt, noch nicht bestätigt
- F-206: Ein Pad aus Notes & Docs oder Tasks, das auf einen Slot gelegt wird, gehört danach zu „Sources“. Auf einem anderen Desk in Notes & Docs sucht sich das Pad seinen Platz selbst.
- Aus A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A513
- A512 (`4e90136`) online: build und deploy „success“, 0 Anmerkungen.
- 3804 Tests und der Bau laufen durch.
- Neue Browserprüfung `pad_lageplan_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch, Maus und Tastatur) und die alte `layout_datei_pruefen.py` ohne Fehler, mit Chrome unter Linux.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Pads im Radar ziehen mit Enricos echten Pads, auf dem iPad mit dem Finger und neben einer Main Stage.
- Unverändert aus A512: Layouts als Datei in der Desktop-App, Case vor Terminen mit echten Projekten, Bild der Seite am Mac, Windows-App auf einem echten Windows-Rechner, Geburtstag auf echten Seiten, Case zur Uhrzeit.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Zeigt ein anderer Desk Notes & Docs, lässt sich im Radar nur der Desk wählen, nicht die Stelle.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A513_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
