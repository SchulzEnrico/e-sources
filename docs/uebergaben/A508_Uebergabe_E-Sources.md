# A508 – Übergabe E-Sources (Verknüpfte Portale, Tagesziele kompakt)

Stand: 25.12.2026 früh · Chat A508 · Nächster Chat: **A509 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A508** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12., **nicht neu bauen** |
| ES-zen | **A508** | neu laden |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A509 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-108** und das Ende von **F-282**, danach `web/es-zen/LIESMICH.md` (Lehren 494–511). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A508 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A508 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
Passende kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A508
- **F-108 Verknüpfte Portale:** Portal-Optionen ⋮ › „Links öffnen in …“. Links aus Notizen und Dokumenten, in der Desktop-App auch Webseiten-Links mit neuem Tab und ⌘-Klick, öffnen sich im gewählten Portal. Code: `linkTo.ts`, `openLinked` in `App.tsx`, `onLink` in `PanelFrame.tsx`, Felder `PanelMeta.linkTo` und `PortalSet.linkTo`.
- **F-282 ES-zen, Karte der Tagesziele im Überblick** (Enrico 05:04, mit Bild): ein flaches Band statt der hohen Karte. Code: `AimBoard` in `Aims.tsx`, `aims--row` und `aims--many` in `zen.css`.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt.

## Von Claude festgelegt, noch nicht bestätigt
- Die sieben Regeln zu den verknüpften Portalen (Lastenheft F-108), vor allem: Library, Adresszeile und „+“ bleiben im eigenen Portal, bei neun Tabs im Ziel kommt ein Hinweis.

## Geprüft in A508
- A507 (`8f002ac`) online: build und deploy „success“, 0 Anmerkungen (24.12. 20:15).
- Verknüpfte Portale in Chromium: hell 1440, dunkel 820, englisch 1440 (`web/scripts/links_pruefen.py`). In Electron unter Linux mit der vorhandenen Hülle und nachgestellten Webseiten (`desktop/pruefen/portale.mjs`). Links in echten Dokumenten nur mit einem eingesetzten Test-Link, nicht mit einer Word-Datei.
- Tagesziele in Chromium: ein Ziel und fünf Ziele, 900 und 390 Pixel dunkel, 900 hell.
- 3760 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac und iPhone noch nicht geprüft
- Verknüpfte Portale mit echten Webseiten in der Desktop-App, Tagesziele-Karte auf dem iPhone.
- Weiter offen aus A507: eigene ältere Case-Vorlagen und Cases mit echten Portalen. Aus A505: „Letztes Mal“ mit echten Einträgen. Aus A503: Schlaf am iPhone und im Abgleich. Aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein gewöhnlicher Klick auf einer fremden Webseite bleibt in der Seite. Ihn umzuleiten bräuchte einen weiteren Baustein in fremden Seiten (Lehre 463, nur nach Entscheidung). Im Browser sind Links in fremden Seiten nicht erreichbar.
- Ein Gerät mit A507 oder älter kennt die Verknüpfung nicht: überall A508 laden.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A508_pakete) und können weg.
- Übrige offene Punkte: siehe Übergaben A507, A505, A504, A503, A501 und A494.
