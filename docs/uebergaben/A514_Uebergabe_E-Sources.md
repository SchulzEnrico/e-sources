# A514 – Übergabe E-Sources (Pad als Datei)

Stand: 25.12.2026 vormittags · Chat A514 · Nächster Chat: **A515 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A514** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A514** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A515 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-206** (Schritt 5, Ende) und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–527). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A514 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A514 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A514 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522). Naheliegend: der Befund zur Slot-Datei, siehe „Grenzen und Offen“.

## Geändert in A514
- **F-206, Pad als Datei (Doc V82, N9):** Im Cockpit „Notizen“ steht unter der Liste „Pad als Datei“ mit „Speichern“ und „Pad laden …“, an derselben Stelle wie „Slot als Datei“ bei „Portale“. Die Datei enthält die Sheets und ihre Notizen. Laden legt ein neues Pad an, mit „Rückgängig“ am Ort. Code: `padFile.ts`, Aktionen `padLoad` und `padUnload`, `loadPadText` in `App.tsx`, Oberfläche `NotesCockpit.tsx`.
- „Aus Datei laden …“ im Zahnrad nimmt eine Pad-Datei ebenfalls.
- **Behoben:** Verweise zwischen Notizen (`[[Titel|Id]]`) zeigten nach dem Laden einer Slot-Datei auf die alten Notizen.
- Die Bausteine für Kategorien in Dateien teilen sich Slot und Pad (`slotFile.ts`).
- Nachgezogen: Texte deutsch und englisch, Hilfe „Pad als Datei speichern und laden“, Handbuch, Lastenheft, Live-Projekt, Lehren 526 und 527.

## Von Claude festgelegt, noch nicht bestätigt
- F-206: Notizen gehören mit in die Pad-Datei, wie bei der Slot-Datei seit V66. Nie dabei: Personen, Kommentare und Verlauf, Zeiten, Projekte, Sources, Anhänge, Erinnerungen, abgelegte Notizen, archivierte Spalten, Dokumente.
- Aus A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A514
- A513 (`b525543`) online: build und deploy „success“, 0 Anmerkungen.
- Webseite (`808d754`, neuer Lebenslauf 12/2026): deploy „success“, die englische Seite nennt online „December 2026“. Die PDF selbst ließ sich nicht abrufen (`robots.txt`), sie gehört zum selben Commit.
- 3812 Tests und der Bau laufen durch.
- Neue Browserprüfung `pad_datei_pruefen.py` (hell, dunkel, 1440, 1100 und 820 Pixel, deutsch und englisch) und die alte `pad_lageplan_pruefen.py` ohne Fehler, mit Chrome unter Linux.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Pad speichern und laden in der Desktop-App und in Safari.
- Unverändert aus A513: Pads im Radar ziehen mit echten Pads, auf dem iPad und neben einer Main Stage; dazu die Punkte aus A512.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- **Befund Slot-Datei (F-158), nicht geändert:** Zeigt ein Tab eine Notiz oder ein Sheet, nimmt die Slot-Datei die Notizen mit allen Feldern mit, auch Kommentare, Beobachter und Zeiteinträge. Die Hilfe sagt das nicht. Vorschlag: dieselbe Feldliste wie bei der Pad-Datei (`cleanNote`, `cleanView`).
- Bilder im Text liegen nur auf dem Gerät und gehen nicht mit in die Pad-Datei.
- Zeigt ein anderer Desk Notes & Docs, lässt sich im Radar nur der Desk wählen, nicht die Stelle.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A513_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
