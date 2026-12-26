# A530 – Übergabe E-Sources (Prozentfragen in der Suche)

Stand: 26.12.2026 morgens · Chat A530 · Nächster Chat: **A531 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A530** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A530** | „Jetzt laden“ antippen, wenn es sich meldet; nur neue Nummer, sonst wie A526 |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A531 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-111** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–586). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A530 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556; ein Lauf dauert rund 4 Minuten). Dann „Mit Enrico“ unten. Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A530 schon läuft (Suche „von 200 auf 250“ zeigt „+25 %“). Sonst neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund), vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Suche:** „KW 3“ (das Ergebnis muss jetzt oben stehen) und „238 € inkl. 19 %“ ansehen (Enter nicht drücken, es kopiert).
3. **Cockpit mit seiner Maus:** Ein Ruck soll von „Portale“ zur Library führen. Springt sie weiter, melden kleine Wege zu viel, siehe `notchOf` und `NOTCH_PX` in `modeWheel.ts`.
4. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag.
5. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung, Mausrad (ein Ruck, ein Schritt).
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Schon erledigt, nachgesehen in A530: Regel-Auslöser „Notiz kommt in den Eingang“ (F-231), eigener Name je Gast-Schlüssel (F-285), umbenannte Collections auf anderen Geräten (F-290), Task-Limit je Projekt. Noch nicht nachgesehen: ES-zen, eigene Produkte bleiben beim Löschen eines Profils stehen (F-282, sie gelten für alle Profile, also erst überlegen); Hinweise an neuen Funktionen (F-95, Enrico will keine störenden Meldungen).

## Geändert in A530
- **Prozentfragen im Suchfeld (F-111):** „19 % von 240“, „45 von 180 in %“, „von 200 auf 250“, „238 inkl. 19 %“, „200 zzgl. 19 %“, auch mit „€“. Neu `percent.ts`, eingehängt in `Search.tsx` zwischen `timesOf` und `calcOf`.
- **Reihenfolge in der Suche:** Das Ergebnis steht oben, außer etwas von Enrico heißt genau so. Am Mac stand „KW 3“ vorher an sechster Stelle. `titleSays` in `searchRank.ts`.
- **Prüfskript:** `rechnen_pruefen.py` erkennt gerechnete Treffer an „↵ kopieren“ (Lehre 586), vier Punkte dazu.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehre 586.

## Von Claude festgelegt, noch nicht bestätigt
- Einen Steuersatz nimmt die Suche nie von selbst an, er steht immer dabei.
- Mit „€“ auf Cent gerundet; Prozentsätze und herausgerechnete Beträge auf zwei Stellen.
- „3 von 5“ ohne % bleibt eine Suche. „von 200 auf 250“ rechnet auch ohne %, englisch nur mit „in %“.
- Vor dem Ergebnis stehen nur eigene Inhalte, in deren Titel die Eingabe genau so vorkommt.
- Aus A529 und früher: siehe dort.

## Geprüft in A530
- A529 (`c4bfe37`) online: Lauf 617, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A529 lief schon, nicht neu geladen. „KW 3“ zeigt „18.01.2027 bis 24.01.2027“, „8:15 bis 16:40 - 30 min“ zeigt „7 h 55 min, 7,92 Stunden“, danach geleert. Nichts geändert.
- Alle Tests (3985) und beide Bauten laufen durch, neu `a530.test.ts` (8).
- `rechnen_pruefen.py` ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- A530 am Mac.
- Den Hinweis an „Öffnen“ in der Library am Mac (steht nur beim Darüberfahren).
- Ziehen in der Library am iPad und iPhone (dort lange drücken, dann ziehen).
- Neue Kopfleiste auf einem echten iPad im geteilten Bildschirm.
- ⌘Z selbst am Mac, Collections auf dem iPad, eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.
- Ziehen zwischen zwei Fenstern im Browser (`desk_ziehen_pruefen.py` braucht Xlib, in der Cloud nicht da), nur als Test.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.
- In seiner Library gibt es „Jobs“ zweimal. Nur er entscheidet, ob daraus eine wird.

## Grenzen und Offen
- Geräte mit A525 oder älter kennen „wiederholen bis“ nicht und können das Feld beim Abgleich verlieren: überall die neue Fassung laden.
- Übrige offene Punkte: siehe Übergaben A529, A528, A527, A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
