# A531 – Übergabe E-Sources (Räder, Vorschau in der Library, Beschlüsse zu Cases und Grenzen)

Stand: 26.12.2026 morgens · Chat A531 · Nächster Chat: **A532 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A531** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A531** | „Jetzt laden“ antippen, wenn es sich meldet; nur neue Nummer, sonst wie A526 |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A532 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Entschieden 26.12.2026“) und **F-292**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–587). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A531 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen). Dann „Mit Enrico“ unten, danach **bauen, was in F-292 und F-290 entschieden ist** (Doc A531, https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, alle Fragen P1–P17 beantwortet; vorher nach neuen Kommentaren sehen). Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Online-Lauf im eingebauten Browser ansehen, die GitHub-Schnittstelle ist aus der Cloud gesperrt.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A531 schon läuft (Kopfrad beginnt mit „Sources“, danach „Notes & Docs“). Sonst neu laden (Menü „Darstellung“ › „Neu laden“, im Hintergrund), vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Cockpit-Rad am Mac:** Steht die Reihenfolge Library, Portale, Collections, Notizen, Aufgaben, Entscheidungen, Personen, Layouts, Feedback? Weicht sie ab, ist dort noch etwas angeheftet oder „Automatisch ordnen“ verstellt: ⋮ › „Auf Werk zurück“. In A531 nicht nachgesehen, Enrico arbeitete gerade in der App.
3. **Mit seiner Maus:** Ein Ruck nach oben führt von „Portale“ zur Library. Springt das Rad weiter, siehe `notchOf` und `NOTCH_PX` in `modeWheel.ts`.
4. **Library am Mac:** ein Lesezeichen anwählen, die kleine Vorschau erscheint daneben; das Auge zeigt die Seite groß; Stift neben dem Kategorienamen. Danach wieder abwählen, nichts öffnen.
5. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag.
6. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Zuerst F-292, Grenzen und Fokusanzeige** (klein, Grundlage für Cases): `STACK_MAX` 5, `TAB_MAX` 7, `loadColor` für Stack und Tabs getrennt, `focusOf` und `FOCUS_RULE` neu, `FOCUS_WARN`. Achter Tab = neues Portal im selben Stack. Alles suchen, was von selbst stapelt („Hier sammeln“, `slotFor`, Plätze beim Öffnen), und ins Dock leiten. Beim ersten Start schließen, was darüber liegt: einmalig und sichtbar melden, „Zuletzt geschlossen“ hält es fest. Auch die ruhenden Layouts und die Dateien (`slotFile.ts`, `deskLayoutFile.ts`) beachten. Achtung Abgleich: ältere Geräte haben noch 9.
2. **Dann Cases (F-290)**, in Schritten: Plan am Case und Aufrufen als eigener Desk · Scrollbutton für Cases statt „Alle Projekte“ · Editor im kleinen Bild und „Vom Desk übernehmen“ · Cockpit Spaces, Cases, Collections · Stammplatz · Anlegen im Projekt · Dock oder Scrollen nach rechts. Ein Case darf in mehreren Spaces liegen, bisher ist `Case.space` nur einer. Einstieg im Code: `caseSets.ts` (`callCase`, `slotFor`), `portalPlace.ts` (`placeSet`, `noteSlots`), `portalSets.ts` (`openSet`), `caseTemplates.ts`, `NamedPortals.tsx`, `Cases.tsx`. Der Plan gehört an `Case` und damit in den Abgleich (`scenarios`), der zuletzt benutzte Slot bleibt geräteeigen (`setSlots`).
3. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.
4. Kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). In A531 keiner angefangen.

## Geändert in A531
- **Rad in der Kopfleiste (F-215):** Sources, Notes & Docs, Tasks, Projects. Eine Quelle: `DESK_MODE_ORDER`, auch für Schaubild 2.
- **Rad im Cockpit (F-220):** feste Reihenfolge `COCKPIT_ORDER` statt Ordnen nach Nutzung (`byUse={false}` am `ArrangedWheel`). `follow` aus A528 ist weg. „Automatisch ordnen“ lässt sich unter ⋮ einschalten (`auto: true` wird jetzt gespeichert), Anheften geht weiter vor. Projekt-„Ansicht“ und Library-Rad ordnen sich weiter nach Nutzung.
- **Library, Vorschau (F-291, Enrico 08:59):** kleine echte Seite neben der angewählten Zeile, großes Fenster über Auge, „Groß ansehen“, ⋮ oder V, „Öffnen“ und „Außerhalb öffnen“ von dort. Cockpit und Portal-Library. `SourcePreview.tsx`, `sourcePreview.ts`.
- **Library, Kategorien (F-291, Enrico 09:12):** im Cockpit umbenennen mit Stift, Doppelklick oder F2, „Rückgängig“ am Ort.
- **Doc A531** zu Collections, Cases und Spaces: P1–P17 entschieden, im Lastenheft unter F-290 und neu **F-292** (Stacks höchstens 5, Tabs höchstens 7, neue Fokusanzeige). Davon ist noch nichts gebaut.
- Nachgezogen: Hilfe, Tour deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 580 und 587.

## Von Claude festgelegt, noch nicht bestätigt
- Das Cockpit öffnet weiter mit „Portale“, obwohl die Library jetzt davor steht. Esc führt ebenso dorthin.
- Die kleine Vorschau lädt die Seite nach 0,35 Sekunden wirklich, ohne Fokus, Ton und Klicks. Bei „Alle wählen“ und auf dem Telefon erscheint sie nicht.
- Ein Desk ohne gemerkte Ansicht beginnt weiter mit „Notes & Docs“.
- Aus A530 und früher: siehe dort.

## Geprüft in A531
- A530 (`899b1d3`) online: Lauf 618, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** A530 lief schon. „KW 3“ zeigt oben „18.01.2027 bis 24.01.2027“, „238 € inkl. 19 %“ zeigt „200,00 € ohne die 19 % (38,00 €)“. Nichts geändert, nicht neu geladen.
- Alle Tests und beide Bauten laufen durch, neu `a531.test.ts` (7).
- `cockpit_library_pruefen.py` prüft jetzt beide Räder: ohne Fehler, auch wenn andere Ansichten viel öfter gewählt wurden.
- `vorschau_pruefen.py` (Cockpit, Portal, Telefon, Kategorien) ohne Fehler, ebenso `library_optionen_pruefen.py`, `library_ziehen_pruefen.py`, `collections_pruefen.py`.
- Desktop-App unter Linux mit `desktop/pruefen/vorschau.mjs`: Vorschau zeigt auch Seiten, die das Einbetten verbieten, nichts läuft danach weiter.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- A531 am Mac, dort besonders das Cockpit-Rad und die Vorschau (siehe „Mit Enrico“, Punkte 2 und 4).
- Übrige Punkte: siehe Übergabe A530.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen. In seiner Library gibt es „Jobs“ zweimal.

## Grenzen und Offen
- Geräte mit A530 oder älter ordnen das Cockpit-Rad weiter nach Nutzung, bis sie neu laden.
- Übrige offene Punkte: siehe Übergaben A530, A529, A528, A527, A526, A525, A524, A523, A522, A521, A520 und die dort genannten.
