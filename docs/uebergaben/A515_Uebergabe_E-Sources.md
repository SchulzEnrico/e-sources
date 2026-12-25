# A515 – Übergabe E-Sources (Slot-Datei)

Stand: 25.12.2026 vormittags · Chat A515 · Nächster Chat: **A516 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A515** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A515** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A516 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-158** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–530). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A515 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A515 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A515 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522). Die meisten offenen Punkte brauchen Konten, eine neue Hülle oder eine Entscheidung. Naheliegend: „Rückgängig“ nach dem Laden auch bei Layouts und Board-Vorlagen, wie bei Slot und Pad.

## Geändert in A515
- **F-158, Slot-Datei:** Zeigt ein Tab eine Notiz oder ein Sheet, gilt dieselbe Feldliste wie bei der Pad-Datei. Personen, Kommentare, Beobachter, Zeiten, Kosten, Projekte, Sources und Anhänge kommen nicht mehr mit. Code: `noteFile.ts` (`packNotes`), von `slotFile.ts` und `padFile.ts` benutzt.
- **„Rückgängig“ nach „Slot laden …“**, im Cockpit direkt darunter, sonst am Zahnrad (`SlotUndo`, `unloadSlot`, Aktion `slotUnload`). Texte gekürzt, vorher zu lang für 2 Sekunden.
- „Slot laden …“ steht im Cockpit auch dann, wenn auf keinem Desk ein Portal liegt.
- **Falsche Datei gewählt:** „Aus Datei laden …“, Slot, Pad, Layout und Board-Vorlage sagen, was es ist und wo es hingehört (`fileKind.ts`).
- **Behoben:** Nach „Pad laden …“ blieb der Tastaturfokus manchmal auf dem Knopf (`focusSoon.ts`).
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt, Lehren 528–530.

## Von Claude festgelegt, noch nicht bestätigt
- F-158: Ältere Slot-Dateien werden weiter ganz gelesen, auch mit Kommentaren und Zeiten, damit aus eigenen Dateien nichts verloren geht.
- F-158: Eine abgelegte Notiz kommt nur mit, wenn ein Tab genau sie zeigt. Besuchte Adressen der Tabs bleiben in der Datei, die Hilfe nennt sie jetzt.
- Aus A514, A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A515
- A514 (`030894e`) online: build und deploy „success“, 0 Anmerkungen.
- 3820 Tests und der Bau laufen durch.
- Neue Browserprüfung `slot_datei_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch), dazu `pad_datei_pruefen.py` und `layout_datei_pruefen.py`, mit Chrome unter Linux ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Slot speichern, laden und „Rückgängig“ in der Desktop-App und in Safari.
- „Slot laden …“ im Cockpit ohne ein einziges Portal, auch nicht im Prüfstand.
- Unverändert aus A514 und A513.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Zeigt ein Tab ein Projekt oder Dokument, steht in der Slot-Datei nur der Verweis. Auf einem anderen Gerät bleibt der Tab ohne Inhalt.
- Bilder im Text liegen nur auf dem Gerät und gehen in keine Datei mit.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A515) und können weg.
- Übrige offene Punkte: siehe Übergaben A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
