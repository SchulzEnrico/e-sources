# A507 – Übergabe E-Sources (Cases und Layouts getrennt)

Stand: 24.12.2026 abends · Chat A507 · Nächster Chat: **A508 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A507** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12., **nicht neu bauen** |
| ES-zen | **A507** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A508 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-53**, **F-116** (Ende) und **F-290**, danach `web/es-zen/LIESMICH.md` (Lehren 494–506). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A507 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A507 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
Passende kleine Punkte aus dem Lastenheft, Funktion vor Design. Es wartet kein Doc auf eine Antwort zu Cases.

## Entschieden
**Enrico, 24.12.2026, 19:30: „Cases und Layouts sollen keinen Zusammenhang haben“.** Doc A506 (Option B, K1–K9) wird nicht gebaut. Die Entscheidung steht oben im Doc, das PDF `docs/Arbeitspakete/F-53_A506_Cases_je_Bildschirmklasse.pdf` ist erneuert.

## Geändert in A507
- **Case (F-53, F-290):** ruft nur seine benannten Portale auf und hebt seine Gruppe hervor. S9b und S9c entfallen. Ohne benanntes Portal sagt es die Meldung. Code: `pickCase` in `cases.ts`, `callCase` in `caseSets.ts`, `pickCaseHere` in `App.tsx`.
- **Cockpit „Layouts“:** Case-Auswahl, „Cases zuordnen …“, Farbpunkte und „Spaces und Cases verwalten …“ sind weg. Der Dialog bleibt über die Suche und das Cockpit „Benannte Portale“ erreichbar.
- **Case-Vorlagen (F-116):** nur noch benannte Portale. Ältere eigene Vorlagen werden beim Laden umgewandelt (`fromLayouts` in `caseTemplates.ts`), `layouts: []` bleibt für A505 und A506 gespeichert.
- **`layoutCases`** wird weiter gelesen, gespeichert und abgeglichen, aber nicht mehr benutzt.
- **Fehler aus A506:** Der Dialog im Cockpit „Benannte Portale“ wechselt beim Anlegen einer Vorlage jetzt zum Source Desk.
- **Absturz behoben (F-142), schon in A506 vorhanden:** Änderte sich der Text eines gezeigten Tooltips genau beim Tippen, verschwand die ganze Oberfläche (React-Fehler 185).
- Nachgezogen: Texte deutsch und englisch, Hilfe, Erklär-Modus, Cockpit-Tour (Schritt „Spaces und Cases“ steht in „Benannte Portale“, die Liste der Ansichten nennt sie jetzt), Schaubild 9, Handbuch, Lastenheft.

## Von Claude festgelegt, noch nicht bestätigt
- Die mitgelieferten Vorlagen haben keine hervorgehobene Gruppe mehr: Alle Portale des Cases kämen hinein (S9g). In „Projektarbeit“ ist „Videocall“ dazugekommen, der leere Tab „Notizen“ entfällt.
- Beim Umwandeln alter Vorlagen: gleiche Namen werden ein Portal, „Portal 3“ heißt nach seiner ersten Seite, leere ohne eigenen Namen fallen weg.
- „Als Vorlage“ an einem Case ohne Portal bietet „Portale zuordnen …“ an und springt dorthin.

## Geprüft in A507
- A506 (`861f2a6`) online: build und deploy „success“, 0 Anmerkungen (24.12. 19:35).
- In Chromium: hell 1440, hell und dunkel 820 Pixel, englisch 1440. Cockpit „Layouts“, Vorlagen ansehen, anlegen aus „Notes & Docs“, „Rückgängig“, „Alle aufrufen“, leerer Case über die Suche, alte Vorlage mit Layouts.
- 3748 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 18.12. Doc A506 ohne Kommentare.

## Am Mac und iPhone noch nicht geprüft
- Eigene ältere Case-Vorlagen und Cases mit echten Portalen in der Desktop-App.
- Weiter offen aus A505: „Letztes Mal“ mit echten Einträgen. Aus A503: Schlaf am iPhone und im Abgleich. Aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein gewählter Case lässt sich in der Oberfläche nicht mehr abwählen, die Auswahl stand im Cockpit „Layouts“. Er hat danach keine Wirkung mehr, die hervorgehobene Gruppe stellst du am Rad „Gruppe“ zurück.
- Ein Gerät mit A506 oder älter zeigt bei Cases noch die Layouts, bis es neu geladen ist.
- Doc A503 nennt S9b und S9c noch, das Lastenheft (F-290) gilt.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A507_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A505, A504, A503, A501 und A494.
