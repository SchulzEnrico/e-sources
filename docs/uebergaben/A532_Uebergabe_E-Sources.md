# A532 – Übergabe E-Sources (Grenzen für Stacks und Tabs, Dock für Portale, Library übersichtlicher)

Stand: 26.12.2026, 10:50 · Chat A532 · Nächster Chat: **A533 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A532** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A532** | „Jetzt laden“ antippen, wenn es sich meldet; neu ist nur: Löschen ist immer rot |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A533 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Entschieden 26.12.2026“) und **F-292**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–592). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A532 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen). Dann „Mit Enrico“ unten, danach **die Cases aus F-290 bauen**, in Schritten (Doc A531, https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, alle Fragen beantwortet; vorher nach neuen Kommentaren sehen, `query` mit `under` und `afterSeq: 270`). Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Alle Tests brauchen rund 3,5 Minuten. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A532 schon läuft (Library: Kategorien in Orange, jede in einem eingesenkten Feld). Sonst neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund), vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562). Beim ersten Start meldet E-Sources, falls Tabs über sieben oder Portale über fünf geschlossen wurden.
2. **Library am Mac:** eine Kategorie am Namen ziehen und mit „Rückgängig“ zurück; „Zur Kategorie …“; Löschen in Rot.
3. **Dock am Mac:** ein Portal über ⋮ › „Ins Dock“ legen und mit einem Klick zurückholen. Lädt die Seite dabei nicht neu?
4. **Cockpit-Rad:** Steht die Reihenfolge Library, Portale, Collections, Notizen, Aufgaben, Entscheidungen, Personen, Layouts, Feedback? Mit seiner Maus: ein Ruck nach oben führt von „Portale“ zur Library. In A532 nicht nachgesehen, Enrico arbeitete durchgehend in der Library.
5. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag.
6. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290)**, in Schritten, noch nichts davon angefangen: Plan am Case und Aufrufen als eigener Desk · Scrollbutton für Cases statt „Alle Projekte“ · Editor im kleinen Bild und „Vom Desk übernehmen“ · Cockpit Spaces, Cases, Collections · Stammplatz · Anlegen im Projekt · Dock oder Scrollen nach rechts (P17, eine Einstellung für alles, je Case abweichend). Das Dock für Portale gibt es seit A532, der Plan kann es gleich nutzen. Ein Case darf in mehreren Spaces liegen, bisher ist `Case.space` nur einer. Einstieg im Code: `caseSets.ts` (`callCase`), `portalPlace.ts` (`placeSet`, `noteSlots`), `portalSets.ts` (`openSet`), `caseTemplates.ts`, `NamedPortals.tsx`, `Cases.tsx`. Der Plan gehört an `Case` und damit in den Abgleich (`scenarios`), der zuletzt benutzte Slot bleibt geräteeigen (`setSlots`).
2. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.
3. Kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). In A532 keiner angefangen.

## Geändert in A532
- **Grenzen (F-292):** Stack höchstens 5 Portale, Portal höchstens 7 Tabs. Der achte Tab öffnet ein neues Portal im selben Stack („Jobsuche 2“), ist der voll, im Dock. Farben: Stack 1–2 grün, 3 gelb, 4 orange, 5 rot; Tabs 1–3 grün, 4–5 gelb, 6 orange, 7 rot.
- **Dock für Portale (F-292):** Nichts stapelt sich mehr von selbst. Offene Portale ohne Slot liegen rechts in der Leiste „Dock“, im Cockpit unter „Im Dock“. Klick holt nach vorn, „Ins Dock“ steht im ⋮ des Portals. „Slot schließen“ in den Layouts und „Auf n Slots zurück“ legen ebenfalls dorthin.
- **Fokusanzeige (F-292):** nur der sichtbare Desk, vorn 1, weiterer Tab 0,5, verdeckt 0,5, Dock 0; grün bis 6, gelb bis 8, orange bis 10.
- **Ältere Stände:** Überzähliges wird beim Lesen geschlossen (`limits.ts`), einmal gemeldet, „Zuletzt geschlossen“ hält es fest.
- **Library (F-291, Enrico 09:45 bis 10:24):** Kategorien in Orange und in eingesenkten Feldern, Ordnen durch Ziehen am Namen oder mit den Pfeilen am Griff ⠿, „Alle wählen“ rechts, Auswahlfeld „Zur Kategorie …“ statt der Reihe aller Namen, Ordner statt Etikett als Zeichen. „Desks hier sammeln“ und „Desks verteilen“ stehen nur noch bei „Portale“. Tags ändern die Reihenfolge nie (war auch vorher so, jetzt mit Test).
- **Überall (NF-08):** Namen von Kategorien und Gruppen in Orange (`--group-text`), Löschen immer rot, auch in ES-zen (Papierkorb oder `data-del`).
- Nachgezogen: Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 588 bis 592.

## Von Claude festgelegt, noch nicht bestätigt
- Ein ausdrücklich geholtes Portal (Klick im Dock, Collection, Suche, Wiederherstellen) ist sofort zu sehen, dafür geht das vordere des aktiven Slots ins Dock. Eine feste Main Stage bleibt stehen.
- Wird ein Slot frei, füllt ihn das Dock nicht von selbst.
- Portale über fünf schließen nur in der Anordnung, die der Desk zuletzt zeigte. In den anderen und am Telefon hatte E-Sources sie selbst gestapelt, dort liegen sie im Dock.
- Ein neues Lesezeichen bekommt weiter eine Kategorie vorgeschlagen, nach anderen Lesezeichen derselben Webseite. Enrico weiß es seit 09:50, er hat nichts dazu gesagt.
- Aus A531 und früher: siehe dort.

## Geprüft in A532
- A531 (`53eae91`) online: Lauf 619, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A531 lief ab 09:45, Enrico hatte selbst neu geladen (Stift neben den Kategorien). Nur angesehen, nichts angeklickt.
- Alle 4004 Tests und beide Bauten laufen durch, neu `a532.test.ts` und `a532.loeschen.test.ts`.
- Browserprüfungen ohne Fehler: `grenzen` (neu), `cockpit_library`, `library_optionen`, `library_ziehen`, `vorschau`, `collections`, `geschlossene_tabs`, `radar_tauschen`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- A532 am Mac, dort besonders das Dock mit echten Seiten und der erste Start mit den neuen Grenzen.
- `desk_ziehen_pruefen.py` und `pads_tabs_ziehen_pruefen.py`: In der Cloud fehlte das Paket Xlib. Ziehen zwischen Desks ist nur über die Tests abgedeckt.
- Die Farben für Gruppennamen in den Retro-Designs, dort gilt der vorhandene Warnton. Löschen in Rot in ES-zen ist gebaut, aber nicht angesehen.
- Übrige Punkte: siehe Übergaben A531 und A530.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Geräte mit A531 oder älter kennen das Dock nicht und stapeln weiter, bis sie neu laden. Nach dem Abgleich stellt A532 die Grenzen wieder her.
- „Slot voll“ gibt es nur noch beim bewussten Stapeln und Ziehen, dann mit Hinweis.
- Übrige offene Punkte: siehe Übergaben A531, A530, A529, A528, A527, A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
