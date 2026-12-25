# A522 – Übergabe E-Sources (Rettung bestanden, eigener Desk je Gerät, geschlossene Tabs bleiben zu)

Stand: 25.12.2026 nachmittags · Chat A522 · Nächster Chat: **A523 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A522** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | Mac: neu bauen (nur für den Rechnernamen im Kopf, eilt nicht); Windows: Zip baut GitHub, eilt nicht |
| ES-zen | **A522** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A523 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-278** (Ende) und **F-290**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–555). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A522 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün; `windows-bauen` und `windows-freigeben` laufen diesmal wirklich, neu ist das Release 1.6.6). Dann „Mit Enrico“ unten, Schritt für Schritt, danach die **Collections** bauen. Briefkasten und „2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Die GitHub-Seite im eingebauten Browser lesen, `WebFetch` liefert dort einen alten Stand.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, geht im Hintergrund über Computer Use). Vorher ansehen, ob in einem Portal etwas Ungesendetes steht. Danach muss der Desk unverändert sein und links vor „Main Desk“ der Gerätename stehen.
2. **Hülle 1.6.6 am Mac:** vorher `protokoll/bau.jsonl` lesen (Lehre 478), Doppelklick auf die Startdatei im Ordner „desktop“ (Lehre 434). Danach steht statt „Mac“ der Name des Rechners.
3. **Windows erst in ein paar Tagen** (Enrico, Doc A522, G7: „fast egal“, kein Zugriff). Beim Öffnen lädt es A522 und behält, was es zuletzt zeigte, also den Desk vom Mac. Ab dann sind beide getrennt. Solange Windows A521 zeigt, sendet es nichts mehr.

## Als Nächstes
1. **F-290 Collections, Doc A521** (https://claude.ai/artifact/76d4ChbXhBUcmW5PNPoPEG): **M1–M9 entschieden** (25.12., 14:36, „Dann los“), alle Vorschläge gelten. Umbenennen (Oberfläche, Hilfe, Touren, Handbuch, Lastenheft, deutsch wie englisch) und bauen: Symbol 1 (Fach mit Seiten), Auswahl am + und an „+ Slot“ („Neues Portal“ markiert, Collections, „Neue Collection …“, Suchfeld ab acht), „In Slot …“ im Cockpit, Umziehen mit „Rückgängig“, Hinweis „offen auf Desk 2, lädt neu“, gemerkter Slot je Desk, auch für Cases. Ansatz: `openSet` in `portalSets.ts` bekommt einen festen Ziel-Slot, `movePanels` in `move.ts` zieht um, der Lageplan steckt in `MovePicker` (`Overview.tsx`), das + ruft `addPanel` und `newSlot` in `App.tsx`. **Achtung, seit A522:** Der gemerkte Slot gilt je Desk und Gerät. Die Listen der Seiten sind gemeinsam, der Slot gehört deshalb zu den Desk-Feldern (`DESK_FIELDS`), nicht an `PortalSet`.
2. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
3. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`, für Claudes Werkzeuge gesperrt (Lehre 544). Enrico hat den Befehl aus A521, eilt nicht.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A522
- **Rettung (F-278) bestanden:** Mac neu geladen (A521), jetziger Stand mit 570 Notizen über „Frühere Fassungen“ neu hochgeladen (14:00), danach Windows gestartet. Der Desk am Mac blieb unverändert (14:05).
- **Eigener Desk je Gerät (F-278, Doc A522, Weg B, G1–G10):** Desks, Portale, Slots, Pads, Layouts und „Zuletzt geschlossen“ gehören jedem Gerät selbst, die Inhalte sind gemeinsam. Gerätename im Kopf, Klick darauf: Rad „Desk von“, „Zeigen“, „Als Kopie hierher“, Name ändern. Fremder Desk: Kopf farbig, „Desk von …“, Pfeil zurück. Neustart immer mit dem eigenen Desk. Neues Gerät leer mit Angebot zum Kopieren. Geräte löschen im Fenster „Abgleich“.
- **Aufbau:** `deviceDesks.ts`, `deviceMerge.ts`, `deviceCopy.ts`, `deviceNames.ts`, `components/DeviceDesk.tsx`. Dateiversion 20, Speicherstand `_w` 3.
- **Benannte Portale (F-290):** „Gemerkt“ ist, was zuletzt offen war. Ein geschlossener Tab geht nicht wieder mit auf (`forgetClosed`), alte Listen werden einmal aufgeräumt (`tidySeen`).
- **Abgleich:** Nach dem Zurückholen stimmt „zuletzt gesendet“. „Von hier senden“ überschreibt die Desks anderer Geräte nie mit einem älteren Stand.
- **Hülle 1.6.6:** liefert den Rechnernamen (`esApp.geraet`).
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, `desktop/LIESMICH.md`, Live-Projekt, Lehren 550 bis 555, Docs A521 und A522 samt PDF.

## Von Claude festgelegt, noch nicht bestätigt
- Das Rad „Desk von“ wählt nur, erst „Zeigen“ schaltet um, weil alle Portale neu laden.
- Der Gast hat einen gemeinsamen Gast-Desk für alle fremden Rechner.
- „Als Kopie hierher“ nimmt den Main Desk, nicht die weiteren Desks.
- Ist nur ein Nebenfenster offen, dessen Desk gerade nicht gezeigt wird, steht dort ein Hinweis mit „Eigener Desk“.
- Beim Aufräumen alter Listen bleiben Seiten, die sich nur außerhalb öffnen.
- Aus A521 und früher: siehe dort.

## Geprüft in A522
- A521 (`da7ad60`) online: build, deploy und `windows-bauen` grün, Freigeben übersprungen wie erwartet.
- Alle Tests und der Bau laufen durch, neu `a522.test.ts` (7) und `a522.geraete.test.ts` (18).
- Browserprüfungen ohne Fehler: `erstes_verbinden_pruefen.py` (neu geschrieben, 25 Schritte, Mac, Windows und neues Gerät nachgestellt), `desks_abgleich_`, `geschlossene_tabs_` (neu) und `gast_pruefen.py`. Kopf bei 1440, 1100, 820 und 390 Pixeln angesehen.
- Hülle in Electron unter Linux: `pruefen/windows.mjs` und `pruefen/app.mjs` ohne Fehler.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- Eigene Desks mit den echten Geräten (Mac, iPhone, Windows).
- Name des Rechners am echten Mac und unter Windows.
- Zwei Fenster desselben Geräts, während eines den fremden Desk zeigt, nur als Test, nicht im Browser.
- Unverändert aus A521 und früher.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Wird eine Collection umbenannt, tragen Portale auf den Desks anderer Geräte den alten Namen, bis sie dort neu aufgerufen werden.
- `GUEST_TOKEN_URL` heißt weiter immer „E-Sources Gast“.
- Das Paket liegt in `Projects/_to_delete/` (A522_…) und kann weg.
- Übrige offene Punkte: siehe Übergaben A521, A520, A519 und die dort genannten.
