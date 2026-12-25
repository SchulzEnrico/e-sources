# A516 – Übergabe E-Sources (Layouts als Datei, Rückgängig)

Stand: 25.12.2026 vormittags · Chat A516 · Nächster Chat: **A517 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A516** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A516** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A517 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-51** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–532). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A516 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A516 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei. Freigaben braucht der übliche Ablauf keine: Lesen, Schreiben, Tests und GitHub gehen, Überflüssiges kommt nach `Projects/_to_delete/`.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A516 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522). Die meisten offenen Punkte brauchen Konten, eine neue Hülle oder eine Entscheidung. Naheliegend: „Aus Datei laden …“ im Zahnrad lädt Slot und Pad gleich, bei einem Desk-Layout nennt es bisher nur den richtigen Ort.

## Geändert in A516
- **F-210, „Rückgängig“ nach dem Laden** von Notizen-Layouts, Aufgaben-Layouts und Board-Vorlagen, am Ort wie bei Slot und Pad. Das Layout geht mit seinen leeren Sheets. Ein Sheet mit Inhalt oder an anderer Stelle bleibt in der Library. Code: `unloadLayout` in `notesLayoutFile.ts`, Aktion `notesUnload`; Board-Vorlagen über `tplDelete`.
- **F-51, Desk-Layout als Datei (neu):** Cockpit „Layouts“ › „Als Datei speichern“ und „Layout laden …“, an denselben Stellen wie bei den anderen Gruppen (NF-08). Laden legt ein weiteres Layout an, der Desk bleibt bis zum Wechsel. Code: `deskLayoutFile.ts`, Aktion `layoutUnload`, Oberfläche `DeskLayouts.tsx`.
- Slot und Desk-Layout teilen sich `packPanels` und `unpackPanels` (`slotFile.ts`). Der Aufbau der Slot-Datei ist gleich geblieben.
- **Falsche Datei gewählt:** Auch Gliederung, Feedback und „Importieren …“ im Projekt sagen jetzt, wohin eine Datei von E-Sources gehört. Neue Art `deskLayout` in `fileKind.ts`.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt, Lehren 531 und 532.

## Von Claude festgelegt, noch nicht bestätigt
- F-51: Die Datei enthält Portale mit Tabs samt besuchten Adressen, Farben, Kategorien, Slot-Namen und die Anordnung je Bildschirm. Notizen und Sheets in Tabs kommen mit derselben Feldliste mit wie bei Slot und Pad. Nie dabei: Personen, Kommentare, Zeiten, Desk, Space, Case, benannte Portale.
- F-51: Laden wechselt nicht von selbst zum neuen Layout.
- Aus A515, A514, A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A516
- A515 (`22b54ca`) online: build und deploy „success“, 0 Anmerkungen.
- 3833 Tests und der Bau laufen durch, davon 13 neue in `a516.test.ts`.
- Browserprüfungen `layout_datei_pruefen.py` (erweitert), `slot_datei_pruefen.py` und `pad_datei_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch) mit Chrome unter Linux ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Desk-Layout speichern, laden und „Rückgängig“ in der Desktop-App und in Safari, auch mit mehreren Slots und auf einem zweiten Desk (dort nur im Test).
- Der neue Hinweis bei falscher Datei in Gliederung, Feedback und „Importieren …“, auch nicht im Prüfstand.
- Unverändert aus A515, A514 und A513.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Zeigt ein Tab ein Projekt oder Dokument, steht in Slot- und Desk-Layout-Datei nur der Verweis. Auf einem anderen Gerät bleibt der Tab ohne Inhalt.
- Ein Gerät mit A515 oder älter kann keine Desk-Layout-Dateien laden, geladene Layouts zeigt es ganz normal.
- Bilder im Text liegen nur auf dem Gerät und gehen in keine Datei mit.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A516_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A515, A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
