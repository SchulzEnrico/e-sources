# A529 – Übergabe E-Sources (Kalenderwochen und Uhrzeiten in der Suche, Meldung im Live-Projekt)

Stand: 26.12.2026 morgens · Chat A529 · Nächster Chat: **A530 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A529** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A529** | „Jetzt laden“ antippen, wenn es sich meldet; nur neue Nummer, sonst wie A526 |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A530 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-111** und **F-235** (jeweils Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–585). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A529 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556; ein Lauf dauert rund 4 Minuten). Dann „Mit Enrico“ unten. Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A529 schon läuft (Suche „KW“ zeigt die laufende Woche). Sonst neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund), vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Suche:** „KW 3“ und „8:15 bis 16:40 - 30 min“ ansehen (Enter nicht drücken, es kopiert).
3. **Cockpit mit seiner Maus:** Mit der Pfeiltaste führt ein Schritt von „Portale“ zur Library (A529 am Mac gesehen). Springt sie beim Scrollen weiter, melden kleine Wege zu viel, siehe `notchOf` und `NOTCH_PX` in `modeWheel.ts`.
4. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag. In A529 nicht gesehen, die App lief schon.
5. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung, Mausrad (ein Ruck, ein Schritt).
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Erledigt waren schon: Tour „Abgleich einrichten“ (F-169), Nachfrage vor „Zurücknehmen und alles löschen“ (F-282), Anlegen im Live-Projekt (F-235).

## Geändert in A529
- **Kalenderwochen im Suchfeld (F-111):** „KW 3“, „KW 3 2027“, „KW 29.01.“, „KW“. `dates.ts`.
- **Uhrzeiten und Dauern im Suchfeld (F-111):** „8:30 + 45 min“, „in 90 min“, „8:15 bis 16:40 - 30 min“, „bis 17:00“, „7:45 + 8:10“. Neu `times.ts`, eingehängt in `Search.tsx`.
- **Suche:** Vor „· ↵ kopieren“ und „· ↗“ steht wieder ein Abstand. `App.css`.
- **Live-Projekt (F-235):** Beim Stufen eines geschützten Vorgangs meldet der PSP keine neue Nummer mehr, obwohl nichts gespeichert wurde. Der Hinweis nennt jetzt, was geschützt ist. `liveRefuses` in `liveProject.ts`, `ProjectPsp.tsx`, `terms.ts`, `terms.en.ts`.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 583 bis 585.

## Von Claude festgelegt, noch nicht bestätigt
- „KW 3“ ohne Jahr ist die nächstliegende Woche, gezählt nach ISO 8601.
- „7:45 + 8:10“ sind Dauern, „8:30 + 45 min“ ist eine Uhrzeit. Endet eine Spanne vor dem Anfang, geht sie über Mitternacht. Kopiert wird „7:55“, nicht „7,92“. Die Zeitumstellung zählt nicht mit.
- Aus A528 und früher: siehe dort.

## Geprüft in A529
- A528 (`5066d40`) online: Lauf 616, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A528 lief schon, nicht neu geladen. Ein Schritt mit der Pfeiltaste von „Portale“ zeigt die Library, danach zurückgestellt. „heute + 14 Tage“ zeigt „Samstag, 09.01.2027“, danach geleert. „bis 29.01.“ nicht angesehen. Nichts geändert.
- Alle Tests (3977) und beide Bauten laufen durch, neu `a529.test.ts` (12).
- Browserprüfungen ohne Fehler: `rechnen_pruefen.py` (um vier Punkte erweitert), dazu Stufen und Verschieben im Live-Projekt einmalig von Hand.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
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
- Übrige offene Punkte: siehe Übergaben A528, A527, A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
