# A526 – Übergabe E-Sources (Alkoholgrenze in ES-zen, Einheiten umrechnen, Ende einer Serie)

Stand: 25.12.2026 abends · Chat A526 · Nächster Chat: **A527 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A526** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A526** | „Jetzt laden“ antippen, wenn es sich meldet; behebt den Fehlalarm bei alkoholfreiem Bier |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A527 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-282** (Ende), **F-111** und **F-271**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 541, 551–574). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A526 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556; ein Lauf dauert rund 4 Minuten). Dann „Mit Enrico“ unten. Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund über Computer Use). Vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **ES-zen am 25.12. ansehen:** Der Hinweis „Nicht zusammen nehmen: Alkohol und Schlaf- und Beruhigungsmittel“ muss weg sein. Steht er noch da, ist am Getränk ein höherer Alkoholgehalt eingetragen oder ein anderer Eintrag zählt. Nur ansehen, nichts ändern.
3. **Umrechnen ansehen:** „180 lb in kg“ in die Suche, ohne Enter (Enter überschreibt die Zwischenablage).
4. **Layouts ansehen:** Cockpit › Layouts, die Vorschau muss unten ganz zu sehen sein.
5. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Noch nicht gebaut, geprüft in A526: Tour „Abgleich einrichten“ (F-169), „Zuletzt geschlossen“ in der Begrüßung (F-193).

## Geändert in A526
- **ES-zen, Fehler behoben (F-282, Enrico 25.12. 18:48):** Alkoholisch ist ein Getränk erst über 0,5 % vol. Bis dahin zählt es nirgends, jetzt auch nicht mehr für die Warnung beim Mischen. `habitRate.ts` (`fromEntry`, `isFree`), dazu `table.ts`, `DishSheet.tsx`, `Habits.tsx`.
- **Einheiten umrechnen im Suchfeld (F-111):** `units.ts`, eingehängt in `Search.tsx`.
- **Ende einer Serie (F-271):** Feld „wiederholen bis“, `Note.repeatEnd`, `goesOn` und `repeatWord`.
- **Library (F-291):** Die Zeile bleibt beim Anwählen gleich hoch, vorher rutschte die Liste darunter um 5 Pixel.
- **Cockpit › Layouts (F-187, Enrico 25.12. 19:06 „Die Vorschau läuft aus dem Bild“):** Das Cockpit reicht dort jetzt bis zum unteren Rand (vorher höchstens 72 % der Höhe), die Vorschau ist ohne Rollen ganz zu sehen. In niedrigen Fenstern wird sie kleiner. `--ov-top` in `Overview.tsx`, `App.css`.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 571 bis 574.

## Von Claude festgelegt, noch nicht bestätigt
- Umrechnen: immer mit Ziel („5 km“ allein bleibt eine Suche), Pfund = 500 g, lb = 453,6 g, keine Währungen.
- Serie: Der letzte Tag zählt noch mit.
- Eine Gewohnheit „Alkohol“ ohne Angabe von % vol gilt weiter als Alkohol und warnt.
- Aus A525 und früher: siehe dort.

## Geprüft in A526
- A525 (`448bd83`) online: Lauf 613, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App, A525:** neu geladen. „1250*12,5“ zeigt 15.625 (Enter nicht gedrückt, um die Zwischenablage nicht zu überschreiben). Library im Cockpit: vier Knöpfe an der Zeile, Kategorie-Menü mit „Neue Kategorie …“ oben. Nichts verschoben oder gelöscht, Auswahl wieder leer.
- Alle Tests und beide Bauten laufen durch, neu `a526.test.ts` (9), angepasst `a377` und `a390`.
- Browserprüfungen ohne Fehler: `serienende_pruefen.py` (neu, auch ES-zen mit 0,5 % und 4,9 %), `rechnen_pruefen.py`, `library_optionen_pruefen.py`. Layout-Vorschau in 1896 × 1000, 1440 × 800, 820 × 1180 und 2560 × 1300 ganz im Bild.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- Die Alkoholgrenze mit Enricos echten Einträgen (erst nach dem cpo möglich).
- ⌘Z selbst am Mac, Collections auf dem iPad, eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.
- Ziehen zwischen zwei Fenstern im Browser (`desk_ziehen_pruefen.py` braucht Xlib, in der Cloud nicht da), nur als Test.

## Bekannte Grenze
- In Fenstern unter rund 700 Pixeln Höhe muss man für die ganze Layout-Vorschau weiter etwas rollen.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.
- In seiner Library gibt es „Wissen“ (6 und 0) und „Jobs“ (3 und 3) je zweimal. Nur er entscheidet, ob daraus eine wird.

## Grenzen und Offen
- Geräte mit A525 oder älter kennen „wiederholen bis“ nicht und können das Feld beim Abgleich verlieren: überall A526 laden.
- Übrige offene Punkte: siehe Übergaben A525, A524, A523, A522, A521, A520 und die dort genannten.
