# A511 – Übergabe E-Sources (Case vor Terminen)

Stand: 25.12.2026 früh · Chat A511 · Nächster Chat: **A512 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A511** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A511** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A512 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-117** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–521). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A511 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A511 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A511
- **F-117 Case vor Terminen:** Unter „Uhrzeit …“ am Case gibt es den Haken „Vor Terminen vorschlagen“. 15 Minuten vor einer Aufgabe mit Uhrzeit aus einem Projekt des Cases steht er in der Kopfleiste („Termin 10:00: Bewerbung“). Code: `Case.meets`, `meetsNow`, `suggestFit`, `answerOf` in `caseTime.ts`, Oberfläche `CaseTime.tsx`.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Erklär-Modus, Handbuch, Lastenheft, Live-Projekt, Lehren 520 und 521.

## Von Claude festgelegt, noch nicht bestätigt
- F-117: ab Werk aus; 15 Minuten vorher bis 30 Minuten nach Beginn; ein Termin geht vor einer Uhrzeit, bei mehreren der nächstliegende; ✕ gilt für die Termine, die gerade anstehen; Erinnerungen ohne Fälligkeit und Scrum-Termine zählen nicht.
- Aus A510, A509 und A508: siehe dort.

## Geprüft in A511
- A510 (`b2dbeb6`) online: build und deploy „success“, 0 Anmerkungen.
- 3790 Tests und der Bau laufen durch.
- Neue Browserprüfung `case_termin_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch, per Tastatur) und die alte `case_zeit_pruefen.py` ohne Fehler, mit Chrome unter Linux.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.
- Tastenkürzel im Code auf AltGr durchgesehen, nichts zu ändern (Lehre 521).

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Case vor Terminen mit echten Projekten am Mac.
- Unverändert aus A510: Bild der Seite am Mac, Windows-App auf einem echten Windows-Rechner, Geburtstag auf echten Seiten, Case zur Uhrzeit.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein Gerät mit A510 oder älter kennt „Vor Terminen“ nicht und kann den Haken beim Abgleich verlieren: überall A511 laden.
- Termine aus Google-, Apple- und Microsoft-Kalendern bräuchten Konten (F-103).
- Der Punkt aus A494 „Name geht verloren, wenn ein Desk nur ein Layout hat“ ist seit A497 behoben und kann aus den Listen.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_…, A510_…, A511_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A510, A508, A507, A505, A504, A503, A501 und A494.
