# A498 – Übergabe E-Sources (zwei Anschriften sauber getrennt, Hülle 1.6.1 gebaut)

Stand: 24.12.2026 nachmittags · Chat A498 · Nächster Chat: **A499 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A498** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.2** | **neu bauen**, erst wenn A498 online ist. Macht Claude (Lehren 434, 478). Auf dem Mac läuft bis dahin 1.6.1 |
| ES-zen | **A498** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A499 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–485). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A498 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für beide zusammen liefern. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen), dann `desktop/protokoll/bau.jsonl` lesen und die Hülle 1.6.2 bauen, falls das nicht schon geschehen ist. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A498 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Hülle bauen, so ging es in A498
Finder und E-Sources freigeben lassen, im Bild von E-Sources nachsehen, dass Enrico nichts eintippt, über das Menü „E-Sources beenden“, im Finder-Fenster „desktop“ Doppelklick auf „E-Sources bauen und öffnen.command“. Alles im Hintergrund, dauert unter einer Minute. Danach fragt der Mac beim ersten Einsetzen einmal nach dem Mac-Kennwort (Lehre 479), das gibt nur Enrico ein.

## Geprüft in A498
- A497 (`2623d92`) online: build und deploy „success“, 0 Anmerkungen.
- Hülle 1.6.1 am 24.12. um 13:53 gebaut, öffnet, alle Portale da.
- Briefkasten offen: 0 (Stand 18.12.), „2 Aus ES-zen“ leer.
- `pruefen/angaben.mjs` und `pruefen/anmeldung.mjs` in der echten App unter Linux: alles ok. 3659 Tests.

## Geändert in A498 (F-289, Hülle 1.6.2)
- **Zwei Anschriften auf einer Seite:** Die App erkennt, welche Felder zusammengehören (`anschriften` in `anmeldung.js`). Firma, Straße, Ort und Land landen nie mehr in der anderen Anschrift, Anrede und Hausnummer richten sich nach der angeklickten. Zwei Personen mit einer gemeinsamen Anschrift bleiben zusammen.
- **Klick ins leere Feld „Firma“** zeigt jetzt das Menü, wenn mindestens zwei andere Kontaktfelder dabeistehen. Vorher kam dort nie etwas.
- Drei neue Formulare in `pruefen/angaben.mjs`, Lehren 484 und 485.

## Am Mac noch nicht bestätigt (F-289)
Menü beim Klick ins leere Feld und Apples Fenster „Kreditkarte“. Seit 1.6.1 zeigt es `protokoll/anmeldung.jsonl` bei Enricos normaler Benutzung. Das Protokoll beginnt bei jedem Start neu, also vor dem Bauen von 1.6.2 lesen. Nicht danach fragen, auf der Testseite nie „Submit“.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Grenzen und Offen
- Stehen zwei Anschriften ohne Kasten, Überschrift und Kennzeichnung direkt hintereinander und beginnt die zweite mit „Firma“, zählt diese Firma noch zur ersten.
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- `Claude outputs/A497_pruefen.tgz` kann weg, die Pakete aus A498 liegen in `~/Projects/_to_delete/`. Übrige offene Punkte: siehe Übergabe A494.
