# A525 – Übergabe E-Sources (Library: Optionen am Lesezeichen, Rechnen im Suchfeld, Suche und Tabs schneller)

Stand: 25.12.2026 abends · Chat A525 · Nächster Chat: **A526 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A525** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A525** | „Jetzt laden“ antippen, wenn es sich meldet; geändert ist nur die Versionsnummer |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A526 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-291**, **F-111** und **NF-05**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 541, 551–570). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A525 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556). Dann „Mit Enrico“ unten. Briefkasten und „2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund über Computer Use). Vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Library am Mac ansehen (F-291):** Cockpit › Library, ein Lesezeichen anklicken, die vier Knöpfe rechts und das Kategorie-Menü ansehen. Nichts verschieben oder löschen, es sind seine echten Daten.
3. **Rechnen im Suchfeld am Mac ansehen:** „1250*12,5“ in die Suche, Enter kopiert 15625. Das überschreibt seine Zwischenablage, also nur, wenn er gerade nichts tut.
4. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es die neue Fassung und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
2. **Nächste Hülle** (nur zusammen mit anderem bauen): „Bearbeiten › Widerrufen“ in der Menüleiste soll auch die Anordnung zurücknehmen, siehe F-80.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542).

## Geändert in A525
- **Library (F-291, Enrico 25.12. 18:12 bis 18:21):** Knopfleiste in der gewählten Zeile (Öffnen, Kategorie, Bearbeiten, ⋮), im Cockpit und in der Portal-Library. „Neue Kategorie …“ im Menü und über der Liste. Webadresse aus den Zeilen genommen. Leiste für mehrere erst ab zwei gewählten, bleibt beim Scrollen stehen. `SourceActions.tsx`, `libOps.ts`, `SOURCE_ACT_TEXT`.
- Titel wie „.com“ gelten als nichtssagend, beim Bearbeiten steht ein Vorschlag da (`weakTitle`).
- **Rechnen im Suchfeld (F-111):** `calc.ts`, Treffer `calc` in `Search.tsx`, Texte `CALC_TEXT`, Symbol und Hilfe `calc`.
- **Schneller mit vielen Lesezeichen (NF-05):** `memo.ts` merkt sich zerlegte Adressen (`sameUrlKey`, `urlWithoutSpot`). Rechenzeit je Tab-Wechsel rund 300 auf 90 ms, je Taste in der Suche rund 400 auf 130 ms, gemessen in der Cloud mit 16 Portalen und 600 Lesezeichen.
- **Englisch (NF-04):** Fehler und Rückfragen des Abgleichs in `SYNC_ERROR_TEXT`, dazu drei feste Texte in App, „Zuletzt geschlossen“ und Suche. Die Rückfrage-Knöpfe hängen an `GistState.ask`.
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 564 bis 570.

## Von Claude festgelegt, noch nicht bestätigt
- Library: Sind mehrere gewählt, gelten die Optionen an der Zeile für alle, nur „Bearbeiten“ für die eine. Nach Verschieben und Löschen ist die Auswahl leer. „Öffnen“ schließt das Cockpit, mit Strg/⌘ bleibt es offen. Die Webadresse fehlt auch in der Portal-Library, Tags stehen dort weiter.
- Rechnen: Eigene Inhalte stehen vor dem Ergebnis, mit „=“ davor steht es immer oben. Datum, Uhrzeit, Rufnummer, „10-12“ und „24/7“ werden nur mit „=“ ausgerechnet.
- Aus A524 und früher: siehe dort.

## Geprüft in A525
- A524 (`032380e`) online: Lauf 612, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A524 geladen, ES-zen auf neuer Fassung. „ES-zen“ steht in der Auswahl am + nur noch einmal. „KI & Assistenten“ umgezogen und nach dem Verschwinden der Meldung zurückgenommen, die Anordnung ist wie vorher.
- Alle 3944 Tests und beide Bauten laufen durch, neu `a525.test.ts` (10).
- Browserprüfungen ohne Fehler: `library_optionen_pruefen.py` (neu, auch hell, englisch und iPad-Größe), `rechnen_pruefen.py` (neu), `herkunft_`, `collections_`, `geschlossene_tabs_` und `gast_pruefen.py`. Messung: `leistung_messen.py` (neu).
- Briefkasten im Projektordner weiter vom 17.12. „2 Aus ES-zen“ in A525 nicht nachgesehen.

## Noch nicht geprüft
- **⌘Z selbst am Mac:** Ausgelöst wurde das Zurücknehmen mit Strg+Z. ⌘-Tasten kommen über Claudes Fernbedienung nicht an (Lehre 564); derselbe Griff hört auf beide.
- Wie viel schneller es auf Enricos Mac ist. Die Rückfragen des Abgleichs auf Englisch sind nur im Code geprüft.
- Collections auf dem iPad, eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.
- Ziehen zwischen zwei Fenstern im Browser (`desk_ziehen_pruefen.py` braucht Xlib, in der Cloud nicht da), nur als Test.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Kanten ziehen läuft in der Cloud mit 13 bis 16 Bildern je Sekunde, unabhängig von der Zahl der Portale. Dort fehlt die Grafikkarte, am Mac ungemessen.
- Steht der Fokus in einer eingebetteten Seite, bekommt sie Strg/⌘+Z, nicht E-Sources.
- Übrige offene Punkte: siehe Übergaben A524, A523, A522, A521, A520 und die dort genannten.
