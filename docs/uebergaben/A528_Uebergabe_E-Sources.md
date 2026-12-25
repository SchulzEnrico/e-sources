# A528 – Übergabe E-Sources (Library direkt nach „Portale“, Rechnen mit Datum, schmale Kopfleiste)

Stand: 25.12.2026 abends · Chat A528 · Nächster Chat: **A529 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A528** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A528** | „Jetzt laden“ antippen, wenn es sich meldet; nur neue Nummer, sonst wie A526 |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A529 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-220**, **F-216**, **F-111** und **F-166** (jeweils Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–582). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A528 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556; ein Lauf dauert rund 4 Minuten). Dann „Mit Enrico“ unten. Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A528 schon läuft (Enrico lädt oft selbst neu, Lehre 581). Sonst neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund), vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Cockpit:** Von „Portale“ einmal nach unten scrollen, dann muss die Library dastehen. Mit seiner Maus am Mac ist das noch nicht geprüft: Springt sie dort weiter als einen Schritt, melden kleine Wege zu viel, siehe `notchOf` und `NOTCH_PX` in `modeWheel.ts`.
3. **Suche:** „heute + 14 Tage“ und „bis 29.01.“ ansehen (Enter nicht drücken, es kopiert).
4. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag, also ab dem 26.12. morgens.
5. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung, Mausrad (ein Ruck, ein Schritt).
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Erledigt waren schon: Tour-Schritt „Spaces und Cases“ (F-116), Cockpit auf kleinen Bildschirmen (F-187).

## Geändert in A528
- **Library direkt nach „Portale“ (F-220, Enrico 20:14 und 20:15):** gilt immer, gleich wie oft andere Ansichten gewählt werden. Eigenes Anheften und Verschieben geht vor. `follow` in `wheelOrder.ts`, `ArrangedWheel.tsx`, `Overview.tsx`.
- **Mausrad (F-216):** Ein Ruck an einem Rad mit Rasten ist ein Schritt, an allen Umschalt-Rädern. `notchOf` in `modeWheel.ts`, `ModeWheel.tsx`.
- **Rechnen mit Datum im Suchfeld (F-111):** `dates.ts`, `Search.tsx`.
- **Kopfleiste schmal (F-166, F-228):** keine Überlappung mehr zwischen 390 und 1200 px, auch mit Projekt am Desk. Zwei Zeilen bis 780 px, Projekt-Filter bis 1000 px nur als Zeichen. `App.css`.
- Nachgezogen: Hilfe und Tour deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 579 bis 582.

## Von Claude festgelegt, noch nicht bestätigt
- Datum: Der erste Tag zählt nicht mit, der letzte schon. Ohne Jahr gilt das nächstliegende. „Werktage“ versteht die Suche nicht, nur „Arbeitstage“.
- Am Telefon fehlen neben dem Projekt-Filter das × und der Projektname am Desk („Alle Projekte“ im Menü hebt den Filter auf).
- Aus A527 und früher: siehe dort.

## Geprüft in A528
- A527 (`fa6322b`) online: Lauf 615, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App, A527:** Enrico hatte schon selbst neu geladen und in der Library aufgeräumt. Mitgelesen, nichts angeklickt: Ziehen in eine andere Kategorie und „Löschen“ an leeren Kategorien gehen, „Wissen“ gibt es nur noch einmal, „Jobs“ noch zweimal.
- Alle Tests (3965) und beide Bauten laufen durch, neu `a528.test.ts` (10).
- Browserprüfungen ohne Fehler: `cockpit_library_pruefen.py` (neu), `kopfleiste_schmal_pruefen.py` (neu), `rechnen_pruefen.py`, `library_optionen_pruefen.py`, `library_ziehen_pruefen.py`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- Den neuen Hinweis an „Öffnen“ am Mac (steht nur beim Darüberfahren, Enrico war gerade selbst in der Library).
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
- Übrige offene Punkte: siehe Übergaben A527, A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
