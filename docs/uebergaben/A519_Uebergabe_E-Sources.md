# A519 – Übergabe E-Sources (Slots im Radar tauschen, fehlende Bilder beim Laden)

Stand: 25.12.2026 mittags · Chat A519 · Nächster Chat: **A520 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A519** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510, nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A519** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A520 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-51**, **F-153** und **F-80** (Anfang), `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–540). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A519 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`, dauert etwa vier Minuten). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A519 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei. Freigaben braucht der übliche Ablauf keine: Lesen, Schreiben, Tests und GitHub gehen, Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll (58 MB frei), dort keine Testkopie. Im Arbeitsbereich in der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Vorher prüfen, dass der Klon denselben Commit hat wie der Projektordner.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig. In A519 kam noch keine.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Zuerst im Code suchen, ob es sie schon gibt (Lehren 536 und 538), und das Entscheidungs-Doc lesen (Lehren 488 und 522). Noch nicht nachgesehen: Hinweise an neuen Funktionen (F-95), Ende einer Serie bei Wiederholungen (F-271, wartet laut Vermerk auf Enricos Rückmeldung), übrige Vermerke „Offen“ der Chats V135 bis V230.

## Geändert in A519
- **Slots im Cockpit-Radar tauschen (F-153):** Kachel mit gedrückter Umschalttaste auf eine andere ziehen, auch erst während des Ziehens gedrückt. Ohne Maus über Umschalt+V, „Mit „…“ tauschen“. „Rückgängig“ steht unter dem Radar. Nur innerhalb eines Desks, eine feste Main Stage ist gesperrt. Code: `swapTiles` und `startDrag` in `Overview.tsx`.
- **Fehlende Bilder beim Laden (F-158, F-206, F-51):** Fehlen nach dem Laden einer Slot-, Pad- oder Desk-Layout-Datei Bilder, nennt es die Meldung („2 Bilder fehlen hier.“), auf allen Ladewegen. Schließt die Lücke „Speicher voll, Gast“ aus A518. Code: `readPart` in `filePics.ts` liefert jetzt `{ text, missing }`.
- **Behoben:** Die Meldung im Radar (auch bei Taste S) schob die Portal-Liste nach unten. Die Schrift auf der Zielkachel stand bei hellem Akzent weiß auf weiß, auch beim Einsetzen am Rand.
- `onLayout` des Cockpits meldet jetzt, ob die Anordnung angenommen wurde.
- Lastenheft: Regel „Notiz kommt in den Eingang“ und offene Gedanken in „Wo war ich?“ waren schon gebaut, Vermerk bei K14 (V141) angeglichen. Der Absatz zu V153 nennt sie noch als offen, das war der damalige Stand.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Tour, Handbuch, Lastenheft, Live-Projekt, Lehren 538 bis 540.

## Von Claude festgelegt, noch nicht bestätigt
- Umschalt = Platz tauschen im Radar; ohne Umschalt bleibt die Mitte „ablegen“. In der Liste von Umschalt+V steht „ablegen“ weiter zuerst.
- Die Größen der Plätze bleiben beim Tauschen, nur die Slots wechseln.
- Aus A518, A517, A516, A515, A514, A513, A512, A511, A510, A509 und A508: siehe dort.

## Geprüft in A519
- A518 (`64d2453`) online: build und deploy „success“, 0 Anmerkungen.
- 3857 Tests und der Bau laufen durch, davon 7 neue in `a519.test.ts`.
- Neue Browserprüfung mit Chrome unter Linux ohne Fehler: `radar_tauschen_pruefen.py` (Umschalt vorher und unterwegs, Tastatur, Rückgängig, Fokus, feste Main Stage; 1440, 1100 und 820 Pixel, hell, dunkel, englisch). `bilder_datei_pruefen.py` um das Laden erweitert, ohne Fehler; `pad_datei_`, `slot_datei_`, `layout_datei_`, `zahnrad_laden_` und `datei_ziehen_pruefen.py` ebenfalls.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Tauschen im Radar mit der echten Maus, in Safari und in der Desktop-App. Tauschen mit einem Slot eines anderen Desk-Fensters nur im Code, nicht im Browser.
- `stage_ziehen_pruefen.py` lief hier nicht, im Arbeitsbereich fehlt `python-xlib`.
- Unverändert aus A518, A517, A516, A515, A514 und A513.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Auf Touch-Geräten geht das Tauschen nur über die Liste „Verschieben“, und die öffnet dort den einzelnen, nicht den ganzen Slot (Umschalt fehlt).
- Bei sehr schmalen Kacheln (820 Pixel) kann „Tauschen“ auf der Kachel eng werden, am Zeiger steht es ganz.
- Ein Gerät mit A517 oder älter lädt die Dateien, aber ohne die Bilder.
- Töne, Handschriften und Dokumente gehen weiter in keine dieser Dateien.
- Zeigt ein Tab ein Projekt oder Dokument, steht in Slot- und Desk-Layout-Datei nur der Verweis.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_… bis A519_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A518, A517, A516, A515, A514, A513, A512, A511, A510, A508, A507, A505, A504, A503, A501 und A494.
