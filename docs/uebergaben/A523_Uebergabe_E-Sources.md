# A523 – Übergabe E-Sources (Collections, Auswahl am + eines Slots, Hülle 1.6.6 am Mac)

Stand: 25.12.2026 nachmittags · Chat A523 · Nächster Chat: **A524 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A523** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | Mac: läuft schon; Windows: Zip liegt im Release, eilt nicht |
| ES-zen | **A523** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A524 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 541, 551–559). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A523 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` diesmal übersprungen; Seite vor jedem Nachsehen neu laden, Lehre 556). Dann „Mit Enrico“ unten. Briefkasten und „2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** E-Sources neu laden (Menü „Darstellung“ › „Neu laden“, geht im Hintergrund über Computer Use). Vorher ansehen, ob in einem Portal etwas Ungesendetes steht.
2. **Collections am Mac ansehen:** + an einem Slot, „Jobsuche“ in einen anderen Slot umziehen, „Rückgängig“. Seine Seiten laden im selben Desk nicht neu.
3. **Windows erst in ein paar Tagen** (kein Zugriff). Beim Öffnen lädt es A523 und behält, was es zuletzt zeigte. Ab dann sind beide Desks getrennt.

## Als Nächstes
1. **Windows**, wenn wieder Zugriff besteht: Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung.
2. **GitHub-Ablauf:** `pages.yml` steht noch auf `upload-artifact@v4` und `download-artifact@v5`, der Lauf warnt vor Node 20. Für Claudes Werkzeuge gesperrt (Lehre 544), Enrico hat den Befehl aus A521, eilt nicht.
3. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542).

## Geändert in A523
- **Mac:** A522 geladen, Desk unverändert. Hülle 1.6.6 gebaut (`bau.jsonl` „fertig“ 14:37:48 UTC), im Kopf steht der Name des Rechners.
- **Collections (F-290, Doc A521, M1–M9):** „Benannte Portale“ heißen in Oberfläche, Hilfe, Touren und Handbuch jetzt „Collections“, deutsch wie englisch, eigenes Symbol.
- **Auswahl am + eines Slots und am neuen Slot:** „Neues Portal“ markiert, darunter die Collections, „Neue Collection …“, Suchfeld ab acht. Ohne Collection fragt nichts.
- **Umziehen:** Eine offene Collection zieht in den gewählten Slot, mit „Rückgängig“. Von einem anderen Desk steht vorher „lädt neu“ dabei.
- **Cockpit:** „In Slot …“ mit allen Slots aller Desks.
- **Gemerkter Slot** je Desk, auch für Cases.
- **Aufbau:** `portalPlace.ts`, `components/SlotAsk.tsx`, Feld `setSlots` (geräteeigen). Dateiversion bleibt 20.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Tour, Handbuch, Lastenheft, Live-Projekt, Lehren 556 bis 559.

## Von Claude festgelegt, noch nicht bestätigt
- Beim neuen Slot liegt das leere Portal schon da, eine Collection nimmt seinen Platz ein, Esc lässt es stehen.
- „New › Portal › Neues Portal“ fragt nicht, ebenso ES-zen im neuen Slot.
- War die Collection das letzte Portal eines Desks, bleibt dieser mit einem leeren Portal offen.
- Die Feldnamen `portalSets`, `set` und `Case.sets` bleiben.
- Aus A522 und früher: siehe dort.

## Geprüft in A523
- A522 (`c99af88`) online: build, deploy, `windows-bauen` und `windows-freigeben` grün, Release `windows-1.6.6` da.
- Alle 3919 Tests und der Bau laufen durch, neu `a523.test.ts` (15).
- Browserprüfungen ohne Fehler: `collections_pruefen.py` (neu: Maus, Tastatur, + im Überlauf, iPad hochkant, englisch und dunkel), `geschlossene_tabs_`, `desks_abgleich_`, `links_`, `gast_` und `radar_touch_pruefen.py`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Noch nicht geprüft
- Collections in der Desktop-App am Mac und auf dem iPad.
- Umziehen zwischen zwei Desks nur als Test, nicht im Browser.
- Aus A522: eigene Desks mit iPhone und Windows, Name des Rechners unter Windows.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Wird eine Collection umbenannt, tragen Portale auf den Desks anderer Geräte den alten Namen, bis sie dort neu aufgerufen werden.
- Der gemerkte Slot gilt, solange der Slot nicht leer wird. Liegt eine Collection allein in einem Slot und wird geschlossen, wählt E-Sources beim nächsten Mal den Platz.
- `GUEST_TOKEN_URL` heißt weiter immer „E-Sources Gast“.
- Übrige offene Punkte: siehe Übergaben A522, A521, A520 und die dort genannten.
