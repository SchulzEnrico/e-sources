# A512 – Übergabe E-Sources (Layouts als Datei)

Stand: 25.12.2026 früh · Chat A512 · Nächster Chat: **A513 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A512** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A512** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A513 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-210** (Ende) und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–523). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A512 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A512 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A512 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522).

## Geändert in A512
- **F-210 Layouts als Datei:** Im Cockpit „Layouts“ haben „Notizen-Layouts“ und „Aufgaben-Layouts“ jetzt „Als Datei speichern“ und „Layout laden …“, an denselben Stellen wie die Board-Vorlagen. Code: `notesLayoutFile.ts`, Aktion `notesLoad`, Oberfläche `NotesLayouts.tsx`.
- **Behoben:** Die Arten der Sheets standen dort auch in der englischen Oberfläche auf Deutsch.
- **F-117:** Der Vermerk sagt jetzt, dass Case-Vorlagen als Datei erst mit Konten kommen (Doc V218). Nicht bauen.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt, Lehren 522 und 523.

## Von Claude festgelegt, noch nicht bestätigt
- F-210: Namen der Sheets und Spalten der Kanban-Boards stehen in der Datei, Notizen, Personen, Sources, Projekte und die Main Stage nie. Laden legt leere Sheets an und wechselt nicht. Eine Datei aus dem anderen Bereich wird abgelehnt.
- Aus A511, A510, A509 und A508: siehe dort.

## Geprüft in A512
- A511 (`83271f5`) online: build und deploy „success“, 0 Anmerkungen.
- 3798 Tests und der Bau laufen durch.
- Neue Browserprüfung `layout_datei_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch, per Tastatur) und die alte `case_termin_pruefen.py` ohne Fehler, mit Chromium unter Linux.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Layouts als Datei in der Desktop-App (Speichern-Fenster der Hülle) und mit Enricos echten Layouts.
- Unverändert aus A511: Case vor Terminen mit echten Projekten, Bild der Seite am Mac, Windows-App auf einem echten Windows-Rechner, Geburtstag auf echten Seiten, Case zur Uhrzeit.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein Gerät mit A511 oder älter kann keine Layout-Dateien laden, gespeicherte Layouts zeigt es ganz normal.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A512_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A511, A510, A508, A507, A505, A504, A503, A501 und A494.
