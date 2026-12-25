# A518 – Übergabe E-Sources (Bilder in Slot-, Pad- und Desk-Layout-Dateien)

Stand: 25.12.2026 mittags · Chat A518 · Nächster Chat: **A519 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A518** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A518** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A519 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-51** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–537). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A518 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`, dauert etwa vier Minuten). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A518 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei. Freigaben braucht der übliche Ablauf keine: Lesen, Schreiben, Tests und GitHub gehen, Überflüssiges kommt nach `Projects/_to_delete/`.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A518 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Vor dem Bau das Entscheidungs-Doc zum Punkt lesen (Lehren 488 und 522) und im Code suchen, ob es ihn schon gibt (Lehre 536). Mögliche nächste: Regel-Auslöser „Notiz kommt in den Eingang“ (F-231, K10a), offene Gedanken in „Wo war ich?“ (F-109).

## Geändert in A518
- **Bilder reisen mit (F-158, F-206, F-51):** Slot-, Pad- und Desk-Layout-Datei enthalten jetzt die Bilder im Text der Notizen und die Titelbilder. Vorher zeigte das andere Gerät dort nur einen Hinweis. Code: `filePics.ts` (`withPics` beim Speichern, `readPart` beim Laden), alle Ladewege: Cockpits, Zahnrad, Ziehen.
- **Meldung beim Speichern** nennt Bilder, die nicht mitkommen konnten („1 Bild fehlt darin.“).
- **Notiztext:** Kommt ein fehlendes Bild später auf das Gerät, zeigt es sich beim nächsten Öffnen der Notiz ohne Neuladen (`NoteEditor.tsx`).
- Hineinziehen nimmt Dateien bis 110 MB statt 30 MB, damit Bilder hineinpassen.
- Lastenheft F-148: Vermerk angeglichen, die Excel-Funktionen mit `_xlfn.` gibt es seit V206.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt, Lehren 535 bis 537.

## Von Claude festgelegt, noch nicht bestätigt
- Bilder kommen immer mit, ohne Nachfrage. Zusammen höchstens 60 MB je Datei, was darüber liegt, zählt als fehlend.
- Der Abgleich zwischen Geräten bleibt ohne Bilder (F-215, B1).
- Ein Bild, das es auf dem Gerät schon gibt, wird nie überschrieben. Nach „Rückgängig“ verschwinden geladene Bilder nach einem Tag.
- Aus A517, A516, A515, A514, A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A518
- A517 (`2eb3cbb`) online: build und deploy „success“, 0 Anmerkungen.
- 3850 Tests und der Bau laufen durch, davon 9 neue in `a518.test.ts`.
- Neue Browserprüfung mit Chrome unter Linux ohne Fehler: `bilder_datei_pruefen.py` (auf einem Gerät speichern, auf einem leeren laden, Bild zu sehen, auch nach dem Neuladen; 1440, 1100 und 820 Pixel, hell, dunkel, englisch). `pad_datei_`, `slot_datei_` und `layout_datei_pruefen.py` ebenfalls ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Dateien mit Bildern in Safari, auf dem iPhone und in der Desktop-App.
- Unverändert aus A517, A516, A515, A514 und A513.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Kann das Gerät beim Laden ein Bild nicht speichern (Speicher voll, Gast), kommt die Notiz ohne es an. Eine eigene Meldung gibt es dafür nicht, im Text steht der Hinweis am Bild.
- Ein Gerät mit A517 oder älter lädt die Dateien, aber ohne die Bilder.
- Töne, Handschriften und Dokumente gehen weiter in keine dieser Dateien.
- Zeigt ein Tab ein Projekt oder Dokument, steht in Slot- und Desk-Layout-Datei nur der Verweis.
- „Slot aus Datei laden …“ nimmt weiter nur Slots und nennt bei anderen Dateien den Ort.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A518_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A517, A516, A515, A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
