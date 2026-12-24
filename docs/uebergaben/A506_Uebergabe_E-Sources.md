# A506 – Übergabe E-Sources (Case-Vorlage wechselt zum Source Desk, Doc „Cases je Bildschirmklasse“)

Stand: 24.12.2026 abends · Chat A506 · Nächster Chat: **A507 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A506** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | gebaut am 24.12., **nicht neu bauen** |
| ES-zen | **A506** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A507 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-53** und **F-116** (Ende), danach `web/es-zen/LIESMICH.md` (Lehren 494–503). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A506 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A506 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. **Doc A506 „Cases je Bildschirmklasse“** (https://claude.ai/artifact/Duydv8N22yVuGNKMJW8DnG, PDF `docs/Arbeitspakete/F-53_A506_Cases_je_Bildschirmklasse.pdf`): Antworten und Kommentare lesen. Vorschlag ist Option B, der Case merkt sich je Bildschirmklasse das gewählte Layout (K1–K9). **Erst nach Enricos Antwort bauen.** „io“ heißt: alle Vorschläge gelten, Doc ausfüllen, PDF erneuern, F-53 nachziehen, dann bauen.
2. Ohne Antwort: passende kleine Punkte aus dem Lastenheft.

## Geändert in A506
- **F-116, Case-Vorlagen:** „Anlegen“ aus „Notes & Docs“, „Tasks“ oder „Projects“ wechselt hinter dem Dialog zum Source Desk, wenn dort ein Layout oder Portal entstanden ist. Die Meldung sagt es an, „Rückgängig“ bleibt am Ort und führt auch in die vorige Ansicht zurück. Gilt auch aus dem Cockpit „Layouts“. Code: `showSources` und `setDeskMode(…, quiet)` in `App.tsx`, `TemplatesPart` in `Cases.tsx`, `landsHere` in `caseTemplates.ts`.
- **Liegen alle Portale der Vorlage auf einem anderen Desk,** bleibt die Ansicht, wie sie ist. Regel von Claude festgelegt.
- **Fokus:** Nach „Rückgängig“ steht er auf der Bestätigung. Nach dem Schließen von „Spaces und Cases“ fiel er ins Leere, wenn der Dialog aus der Suche kam. Jetzt steht er am Rad der Ansicht.
- **F-53:** Doc mit vier Optionen und neun Fragen angelegt, nichts davon gebaut.

## Geprüft in A506
- A505 (`0239367`) online: build und deploy „success“, 0 Anmerkungen (24.12. 19:20).
- In Chromium mit den mitgelieferten Vorlagen „Recherche“ und „Lernen“, hell 1440 und dunkel 820 Pixel breit: aus der Suche und aus dem Cockpit anlegen, „Rückgängig“, erneut anlegen, schließen. Dazu 600 Pixel (Smartphone).
- Nur in Tests: Vorlagen allein mit benannten Portalen, Portale auf einem anderen Desk. Start aus „Tasks“ und „Projects“ nicht im Browser geprüft.
- 3743 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 18.12.

## Am Mac und iPhone noch nicht geprüft
- Der Wechsel zum Source Desk in der Desktop-App mit echten Portalen.
- Weiter offen aus A505: „Letztes Mal“ mit echten Einträgen, Vorlagen mit echten Portalen. Aus A504: Cases mit echten Portalen. Aus A503: Schlaf am iPhone und im Abgleich. Aus A502: Sicherungsdatei mit Touch ID, Feld über dem Knopf bei offener Tastatur.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Am Smartphone (bis 600 Pixel) gibt es keinen Source Desk, dort wechselt beim Anlegen nichts.
- „Rückgängig“ gilt, solange der Dialog offen ist.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A506_…) und können weg.
- Noch nicht bestätigt: Regeln der Vorlagen aus A505 und S9a–S9h aus A504. Übrige offene Punkte: siehe Übergaben A505, A504, A503, A501 und A494.
