# A527 – Übergabe E-Sources (Lesezeichen ziehen, leere Kategorien löschen, „Zuletzt geschlossen“ in der Begrüßung)

Stand: 25.12.2026 abends · Chat A527 · Nächster Chat: **A528 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A527** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A527** | „Jetzt laden“ antippen, wenn es sich meldet; nur neue Nummer, sonst wie A526 |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A528 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-291** (Ende) und **F-193** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–578). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A527 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556; ein Lauf dauert rund 4 Minuten). Dann „Mit Enrico“ unten. Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund über Computer Use). Vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Library im Cockpit ansehen:** Der Hinweis am Knopf „Öffnen“ ist neu formuliert. An leeren Kategorien steht „Löschen“ (nicht drücken, das entscheidet Enrico). Ziehen probiert Enrico selbst, im Hintergrund verschluckt die App es (Lehre 561).
3. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, wenn auf dem Desk etwas geschlossen wurde. Sie kommt höchstens einmal am Tag, also erst am 26.12. morgens.
4. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Die Tour „Abgleich einrichten“ (F-169) gibt es seit V59, der Hinweis in der Übergabe A526 war falsch.

## Geändert in A527
- **Library, Ziehen (F-291, Enrico 19:29):** Zeilen im Cockpit auf eine andere Kategorie ziehen. Beim Ziehen bleiben die Namen aller Kategorien oben stehen und nehmen ebenfalls an, auch „Neue Kategorie …“. Mehrere gewählte kommen zusammen mit, auch in der Library eines Portals. „Rückgängig“ am Ort. `startSourceDrag`, `dropSources` in `SourceActions.tsx`, `SourceCockpit.tsx`, `Bookmarks.tsx`.
- **Leere Kategorie löschen (F-291, Enrico 19:31):** Knopf „Löschen“ im Cockpit, „Rückgängig“ bringt Zeichen, Farbe, Platz und Zuordnungen zurück. `categoryBefore`, `restoreCategory` in `bookmarks.ts`.
- **Hinweise verständlich (Enrico 19:26 „Was soll denn Enter am Haken heißen?“):** Texte an „Öffnen“ und „Bearbeiten“.
- **Begrüßung (F-193):** Feld „Zuletzt geschlossen“ unter „Mehr …“, `Greeting.tsx`.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 575 bis 578.

## Von Claude festgelegt, noch nicht bestätigt
- Volle Kategorien haben im Cockpit keinen Löschen-Knopf (in der Library eines Portals gibt es ihn wie bisher).
- Begrüßung: vier Einträge, danach „+ n weitere“.
- Aus A526 und früher: siehe dort.

## Geprüft in A527
- A526 (`5039356`) online: Lauf 614, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App, A526:** neu geladen. ES-zen am 25.12.: „Alkohol“ ist aus der Warnung verschwunden. Die Warnung selbst steht weiter da, jetzt „Schlaf- und Beruhigungsmittel und Antihistaminika“, das kommt aus den Einträgen des Tages und ist kein Fehlalarm der Alkoholgrenze. „180 lb in kg“ zeigt 81,6466 kg (Enter nicht gedrückt). Cockpit › Layouts: Vorschau ganz im Bild. Nichts geändert.
- Alle Tests (3955) und beide Bauten laufen durch, neu `a527.test.ts` (2).
- Browserprüfungen ohne Fehler: `library_ziehen_pruefen.py` (neu), `begruessung_geschlossen_pruefen.py` (neu), `library_optionen_pruefen.py`, `rechnen_pruefen.py`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- Ziehen in der Library am Mac, iPad und iPhone (dort lange drücken, dann ziehen).
- ⌘Z selbst am Mac, Collections auf dem iPad, eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.
- Ziehen zwischen zwei Fenstern im Browser (`desk_ziehen_pruefen.py` braucht Xlib, in der Cloud nicht da), nur als Test.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.
- In seiner Library gibt es „Wissen“ und „Jobs“ je zweimal. Nur er entscheidet, ob daraus eine wird.

## Grenzen und Offen
- Geräte mit A525 oder älter kennen „wiederholen bis“ nicht und können das Feld beim Abgleich verlieren: überall die neue Fassung laden.
- Übrige offene Punkte: siehe Übergaben A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
