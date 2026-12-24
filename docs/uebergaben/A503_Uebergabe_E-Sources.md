# A503 – Übergabe E-Sources (Schlaf mit einem Tipp, letzte Kombination orange, benannte Portale, lange Kategorien)

Stand: 24.12.2026 abends · Chat A503 · Nächster Chat: **A504 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A503** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12. um 17:16, läuft. **Nicht neu bauen** |
| ES-zen | **A503** | neu laden, auf iPhone und iPad auch |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A504 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290**, **F-53**, **F-116** und **F-282** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 482–494). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A503 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A503 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes: F-290 S9, Cases rufen benannte Portale auf
Entschieden (Doc A503, Option B, S0–S9 wie Vorschlag). Ein Case bekommt eine Liste benannter Portale und ruft sie zusammen auf. Einstieg: `Case` in `web/src/workspace/types.ts` (neues Feld mit Ids aus `portalSets`), `cases.ts` (`pickCase`), `openSet` und `planOpen` in `portalSets.ts`, Dialog `components/Cases.tsx`. Vorher prüfen, wie sich das mit den Layouts eines Cases verträgt (`layoutCases`): Ein Layout baut den Desk um, benannte Portale kommen dazu. Reicht das Doc dafür nicht, zuerst dort ergänzen.

## Geändert in A503
- **ES-zen, Schlaf (F-282, Enrico 24.12. 17:10):** „Zu Bett gegangen“ von 19 bis 5 Uhr oben auf „Eintragen“, sonst in der Kachel „Schlaf“. Das erste Öffnen nach mindestens drei Stunden hält die Aufstehzeit fest und fragt „Wie war der Schlaf?“ mit 25 Antworten, mehrere zugleich, dazu eigene. „Noch Nacht“ für kurzes Aufwachen. Neu: `model/night.ts`, `ui/Night.tsx`, Feld `Profile.night` mit `mergeNight`.
- **ES-zen, letzte Kombination (F-282, Enrico 17:59):** „Letztes Mal“ steht unter „Dazu“ immer vorn, orange umrandet, bei „pur“ ohne Orange, danach frühere Kombinationen (`mixesOf`). „Zuletzt genommen“ bei Medikamenten und Gewohnheiten ebenso. Menge unter dem Namen statt Zeichen für Zeichen umgebrochen, „Mayonnaise“ nicht mehr doppelt.
- **E-Sources, benannte Portale (F-290):** Enrico 17:42 „Dann meine ich Portale und nicht Slots“. Cockpit-Ansicht „Benannte Portale“: Lesezeichen zuordnen, alle auf einmal als Tabs aufrufen, später Geöffnetes wird gemerkt. Neu: `portalSets.ts`, `components/NamedPortals.tsx`, Feld `portalSets` in `SYNC_LISTS`, `PanelMeta.set`. Doc: https://claude.ai/artifact/J3ZZgv7F3TDWHtnrDNuybe, PDF in `docs/Arbeitspakete/`.
- **Library, lange Kategorien (F-35, Enrico 18:20):** ab elf Lesezeichen zugeklappt auf acht, „Alle 61 zeigen“ klappt über die ganze Breite auf und stellt die Kategorie ans Ende. Neu: `components/Fold.tsx`, benutzt in Cockpit, Portal-Library und beim Zuordnen.

## Geprüft in A503
- A502 (`3fcead5`) online: build und deploy „success“, 0 Anmerkungen (24.12. 17:15).
- Hülle 1.6.4 über den Finder gebaut: `bau.jsonl` „fertig“ 16:16:14 UTC, Fassung in der App 1.6.4, sie startet und zeigt den Main Desk.
- Schlaf in Chromium mit gestellter Uhr, in Handygröße und am Rechner: Tipp, 20 Minuten später keine Frage, nachts „Noch Nacht“, morgens Frage, Eintrag 23:10 bis 07:05, nach dem Neuladen keine zweite Frage.
- Letzte Kombination in Chromium: mit Oatly orange, pur nicht orange, Übernehmen einer früheren. Bei „Zuletzt genommen“ nur das Aussehen der Knöpfe mit nachgebauten Einträgen.
- Benannte Portale in Chromium: anlegen, zwei Kategorien zuordnen, aufrufen (5 Tabs, nur der vordere lädt), löschen und zurückholen mit Fokus.
- Library mit Enricos Verteilung (9 Kategorien, eine mit 61) in Chromium: alle neun im Bild, zugeklappt und beim Aufklappen darüber, Suche findet Zugeklapptes.
- 3713 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer.

## Am Mac und iPhone noch nicht geprüft
- Schlaf am iPhone: Frage beim ersten Öffnen über das Symbol, Abgleich iPhone und Mac.
- Benannte Portale in der Desktop-App mit Enricos echten Portalen: Seine benannten Portale stehen nach der ersten Bedienung von selbst in der Übersicht.
- Weiter offen aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Klicks innerhalb einer fremden Seite sieht E-Sources im Browser nicht, gemerkt wird nur, was über E-Sources aufgeht.
- Ändern zwei Geräte ohne Netz die Seiten desselben Portals, gilt die spätere Änderung.
- Ein Gerät mit alter Fassung kennt die benannten Portale nicht: überall A503 laden.
- Nach dem Neubau der Hülle fragt der Mac beim ersten Passwort neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- Übrige offene Punkte: siehe Übergaben A501 und A494.
