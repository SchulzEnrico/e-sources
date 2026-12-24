# A505 – Übergabe E-Sources (Case-Vorlagen mit benannten Portalen, „Letztes Mal“ je Medikament)

Stand: 24.12.2026 abends · Chat A505 · Nächster Chat: **A506 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A505** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12., **nicht neu bauen** |
| ES-zen | **A505** | neu laden |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A506 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-116** (Ende), **F-53** und **F-282** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 482–501). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A505 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A505 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. **Vorlage vom Notes Desk aus anlegen:** Der Case entsteht, die Portale liegen auf dem Source Desk, gezeigt wird aber weiter der Notes Desk. „Alle aufrufen“ wechselt dorthin (`toSources` in `App.tsx`), „Anlegen“ in `TemplatesPart` (`Cases.tsx`) noch nicht. Beim Umbau muss „Rückgängig“ am Ort sichtbar bleiben.
2. **F-53, Rest:** Cases je Bildschirmklasse. Zuerst F-03 und F-53 lesen, dann ein Doc mit Vorschlag anlegen.

## Geändert in A505
- **F-116 und F-290, Case-Vorlagen:** Eine Vorlage nimmt die benannten Portale des Cases mit Name, Farbe und Adressen mit, auch ohne Layout. Beim Anlegen gilt ein gleichnamiges Portal unverändert, fehlende entstehen neu, alle gehen gleich auf. Die Vorschau zeigt sie. Code: `CaseTemplate.sets`, `setsFor`, `linked` und `applyTemplate(…, call)` in `caseTemplates.ts`, `caseCall` in `App.tsx`.
- **Regeln dazu hat Claude beim Bauen festgelegt** (Lastenheft F-116, „Gebaut A505“), Enrico hat sie noch nicht bestätigt. Doc V218 FS9 ist eingehalten: nur Adressen, keine Verweise auf eigene Inhalte.
- **Fehler behoben:** Aus dem Cockpit „Layouts“ geöffnet, legte der Dialog Vorlagen immer auf dem Main Desk an, jetzt auf dem eigenen Desk.
- **Schmale Fenster:** Namen der Vorlagen brechen nicht mehr mitten im Wort um.
- **F-282, ES-zen, Medikamente (Enrico 19:01):** „Letztes Mal“ zeigt orange Stärke, Menge und Tag desselben Mittels, dahinter frühere Angaben. Andere Mittel stehen nur noch ohne Kachel da und sind nicht mehr orange. Code: `lastsOf` in `medSame.ts`, `OnceSheet` in `MedOnce.tsx`, `lastAt` in `Habits.tsx`.
- `tools/live_project.py` zählt jetzt auch Chats ab A500.

## Geprüft in A505
- A504 (`52d3d11`) online: build und deploy „success“, 0 Anmerkungen (24.12. 18:59).
- Case-Vorlagen in Chromium mit Testdaten, hell 1440 und dunkel 600 Pixel breit: speichern ohne Layout, Vorschau, anlegen mit vorhandenen Portalen, „Rückgängig“, anlegen auf einem Gerät ohne Portale und Lesezeichen.
- „Letztes Mal“ in Chromium, dunkel 760 und hell 390 Pixel breit: über die Kachel, ohne Kachel und beim Ändern eines Eintrags.
- Nur in Tests: Vorlage mit Layout und Stapel, Gruppe ohne Layout, Farbe des vorhandenen Portals, Einnahmen aus dem Plan, zugeordnete Namen. Bei den Gewohnheiten ist die neue Markierung nicht im Browser geprüft.
- 3738 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 18.12. Doc A503 ohne neue Kommentare.

## Am Mac und iPhone noch nicht geprüft
- „Letztes Mal“ mit Enricos echten Einträgen, Vorlagen mit echten Portalen in der Desktop-App.
- Weiter offen aus A504: Cases mit echten Portalen. Aus A503: Schlaf am iPhone und im Abgleich. Aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein Gerät mit einer Fassung vor A505 kennt die Portale in Vorlagen nicht und lässt Vorlagen ohne Layout weg: überall A505 laden.
- Mehr als 40 Seiten ohne passendes Lesezeichen: Ein neu angelegtes Portal merkt sich die ersten 40 (`SEEN_MAX`).
- In `.git/objects/` liegt seit 21.12. eine leere `maintenance.lock`. Commit und Push gehen trotzdem.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A505_…) und können weg.
- Regeln S9a–S9h (A504) hat Enrico noch nicht bestätigt. Übrige offene Punkte: siehe Übergaben A504, A503, A501 und A494.
