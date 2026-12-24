# A502 – Übergabe E-Sources (Sicherungsdatei für Passwörter, „Gramm“ in ES-zen, keine Frage nach der Kategorie, „Alle wählen“)

Stand: 24.12.2026 nachmittags · Chat A502 · Nächster Chat: **A503 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A502** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.4** | **neu bauen**, erst wenn A502 online ist. Macht Claude über den Finder (Lehre 434), vorher Lehre 478 |
| ES-zen | **A502** | neu laden |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A503 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-282** (Ende), **F-290**, **F-288** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–491). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A502 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Dann `desktop/protokoll/bau.jsonl` und die Fassung der gebauten App lesen (Lehre 478): Ist 1.6.4 noch nicht gebaut, bauen. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A502 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes 1: ES-zen, Schlaf anders erfassen (F-282, Enrico 17:10)
Abends ein Tipp „Zu Bett gegangen“, morgens hält das erste Öffnen die Zeit fest und fragt gleich, wie der Schlaf war, mit viel mehr Antworten als heute. Wortlaut, Stand im Code und Vorschlag stehen am Ende von F-282. Der Wunsch ist klar genug: **bauen**, die Einzelheiten nach dem Vorschlag, nicht nachfragen. Neue Felder gleich im Abgleich zusammenführen (Lehre 452).

## Als Nächstes 2: F-290 Benannte Slots mit Lesezeichen (Vorstufe von Cases)
Enricos Wortlaut (17:00 und 17:03) und der Stand im Code stehen im Lastenheft F-290, dazu die Vorschläge S1–S6. Sie sind **noch nicht von Enrico entschieden**. Weg wie immer bei neuem Datenmodell: zuerst ein kurzes Entscheidungs-Doc an der Seite mit den Vorschlägen als vorausgefüllte Antworten, PDF nach `docs/Arbeitspakete/`, dann bauen. Vorher F-53, F-116 und Doc V218 lesen, damit das Datenmodell von Anfang an zu Cases passt. Neue Felder gleich im Abgleich zusammenführen (Lehre 452). Einstieg: `SlotName` und `Case` in `web/src/workspace/types.ts`, `nameIdOf` in `workspace.ts`, `SourceCockpit.tsx`, `slotFile.ts`.

## Geändert in A502
- **Sicherungsdatei für Passwörter (F-288, Enrico 16:39 „ja“):** anlegen und laden im Fenster „Gespeicherte Passwörter“, eigenes Kennwort, Ordner frei wählbar, vorher Touch ID. „Meine Angaben“ kommen mit, abwählbar. Wirkt erst mit Hülle 1.6.4, in 1.6.3 sieht man die Knöpfe nicht. Neu: `desktop/e-sources/passwortdatei.js`, `desktop/pruefen/passwortdatei.mjs`.
- **ES-zen (F-282, Enrico 16:36):** „Gramm“ beim eigenen Produkt, „Milliliter“ beim eigenen Getränk. Das Feld liegt beim Tippen nicht mehr hinter dem Haupt-Knopf (gilt auch für E-Sources).
- **Keine Frage nach der Kategorie (F-163, Enrico 16:48 „Dieses Popup nervt“):** Frage und Regel sind weg, eine für die Seite gemerkte Kategorie gilt still.
- **Library und Cockpit „Sources“ (F-35, Enrico 16:54 und 16:56):** „Alle wählen“ über jeder Kategorie. „offen“ heißt „Zum Portal“, „Nur offene“ heißt „Nur in Portalen“.
- **Mit Hülle 1.6.4 wirksam:** getrennte Vermerke im Protokoll (A500), zwei Anschriften ohne Trennung (A501).

## Bestätigt in A502
- **Karten-Menü (F-289):** Enrico 24.12. 16:33: „Karten Menü geht“ (Hülle 1.6.3). Der Punkt ist zu. Im Protokoll steht dazu kein neuer Eintrag seit 15:54, die Bestätigung ist Enricos Aussage.

## Geprüft in A502
- A501 (`c1b60c7`) online: build und deploy „success“, 0 Anmerkungen (24.12. 16:29).
- Unter Linux alles ok: `sicherung.mjs` (Stand A501), `passwortdatei.mjs`, `passwoerter.mjs`, `angaben.mjs`, `anmeldung.mjs`. Meldung von „Alles sichern“ in der App angeklickt.
- „Gramm“ und „Milliliter“ in Chromium in Handygröße: anlegen, eintragen, ändern. Tastatur nachgestellt. Neue Seite im Portal: keine Frage mehr. „Alle wählen“ im Cockpit; den Knopf „Zum Portal“ und den Haken in der Library eines Portals nur im Code.
- 3676 Tests und der Bau laufen durch.
- Briefkasten offen: 0 (Stand 18.12.), „2 Aus ES-zen“ leer.

## Am Mac und iPhone noch nicht geprüft
- Sicherungsdatei: Touch ID und die Fenster für Ordner und Datei gibt es nur am Mac.
- Feld über dem Knopf bei offener Tastatur am iPhone.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Passwörter und Angaben kommen nie in den Abgleich, nie in die tägliche Sicherung und nie in „Alles sichern“. Nur die eigene Sicherungsdatei enthält sie, und nur auf Knopfdruck.
- Die Sicherungsdatei wächst nicht mit: Nach neuen Passwörtern eine neue anlegen. Ist das Kennwort vergessen, ist sie verloren.
- Beim Gericht gibt es „Gramm“ nicht, es zählt weiter in Portion, Teller, Stück, Becher oder Packung.
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- Übrige offene Punkte: siehe Übergaben A501 und A494.
