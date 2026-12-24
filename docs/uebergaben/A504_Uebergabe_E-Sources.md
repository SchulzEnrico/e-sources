# A504 – Übergabe E-Sources (Cases rufen benannte Portale zusammen auf)

Stand: 24.12.2026 abends · Chat A504 · Nächster Chat: **A505 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A504** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12., **nicht neu bauen** |
| ES-zen | **A504** | nur die Nummer ist neu, neu laden |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A505 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290**, **F-116** und **F-282** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 482–497). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A504 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A504 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes: Case-Vorlagen nehmen benannte Portale mit (F-116, F-290)
Eine Vorlage aus einem Case merkt sich heute nur Layouts, Farbe, Space und Gruppe. Hat der Case nur benannte Portale und kein Layout, lässt er sich nicht als Vorlage speichern. Vorschlag: Namen, Farbe und Adressen der Portale in die Vorlage schreiben, beim Anlegen ein gleichnamiges benanntes Portal wiederverwenden, sonst neu anlegen. Einstieg: `templateFromCase` und `applyTemplate` in `web/src/workspace/caseTemplates.ts`, `setsOfCase` in `caseSets.ts`, `pagesOf` in `portalSets.ts`. Vorher Doc V218 (FS9: keine Verweise auf eigene Inhalte, Adressen sind erlaubt) lesen.

## Geändert in A504
- **F-290 S9:** Ein Case bekommt eine Liste benannter Portale (`Case.sets`) und ruft sie zusammen auf. Zuordnen im Dialog „Spaces und Cases“ und im Cockpit „Benannte Portale“, dort „Alle aufrufen“. Ebenso über die Suche und die Case-Wahl im Cockpit „Layouts“. Neu: `workspace/caseSets.ts`, `CaseSets` und `caseSaid` in `components/Cases.tsx`, Aktion `caseSet`, `casePick` mit `call`.
- **Regeln S9a–S9h** im Doc A503, Abschnitt „Cases und Layouts“ (https://claude.ai/artifact/J3ZZgv7F3TDWHtnrDNuybe, PDF in `docs/Arbeitspakete/` erneuert). Claude hat sie beim Bauen festgelegt, **Enrico hat sie noch nicht bestätigt**. Ändert er eine, in `callCase` anpassen.
- **Cockpit „Benannte Portale“:** Namen brechen nicht mehr mitten im Wort um, „Lesezeichen zuordnen …“ steht in einer Zeile, die Karte nennt ihre Cases.

## Geprüft in A504
- A503 (`f8cf2db`) online: build und deploy „success“, 0 Anmerkungen (24.12. 18:32).
- In Chromium mit Testdaten, hell und dunkel, 1440 und 600 Pixel breit: Case anlegen, Portale zuordnen, „Alle aufrufen“ aus dem Notes Desk heraus, zweiter Aufruf über die Suche ohne Doppel, zwei Layouts mit Auswahl.
- Nur in Tests: Portal auf einem anderen Desk, Gruppe des Cases, genau ein Layout, Abgleich.
- 3724 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner vom 18.12., offen: 0.

## Am Mac und iPhone noch nicht geprüft
- Cases mit Enricos echten Portalen in der Desktop-App.
- Weiter offen aus A503: Schlaf am iPhone und im Abgleich, benannte Portale mit echten Daten. Aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ordnen zwei Geräte ohne Netz demselben Case Portale zu, gilt die spätere Änderung.
- Ein Gerät mit alter Fassung kennt die Zuordnung nicht: überall A504 laden.
- Feste Grenzen der benannten Portale: siehe A503.
- Übrige offene Punkte: siehe Übergaben A503, A501 und A494.
