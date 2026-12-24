# A499 – Übergabe E-Sources (Menü am Kartenfeld, Hülle 1.6.2 gebaut, 1.6.3 vorbereitet)

Stand: 24.12.2026 nachmittags · Chat A499 · Nächster Chat: **A500 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A499** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.3** | **neu bauen**, erst wenn A499 online ist. Macht Claude. Auf dem Mac läuft bis dahin 1.6.2 |
| ES-zen | **A499** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A500 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–487). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A499 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen), dann `desktop/protokoll/bau.jsonl` lesen: Der Chat A499 baut 1.6.3 womöglich schon selbst. Falls nicht, bauen. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A499 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Hülle bauen
Finder und E-Sources freigeben lassen, im Bild von E-Sources nachsehen, dass Enrico nichts eintippt, `anmeldung.jsonl` lesen (beginnt bei jedem Start neu), über das Menü „E-Sources beenden“, im Finder-Fenster „desktop“ Doppelklick auf „E-Sources bauen und öffnen.command“. Danach fragt der Mac einmal nach dem Mac-Kennwort (Lehre 479), das gibt nur Enrico ein.

## Geprüft in A499
- A498 (`47565ea`) online: build und deploy „success“, 0 Anmerkungen. Hülle 1.6.2 am 24.12. um 14:26 gebaut, öffnet, „Meine Angaben“ lesbar.
- Am Mac mit Enrico: Das Menü am Feld geht auf und füllt das Formular (15:01). Apples „Kontakt“ geht auf (15:07). Apples „Kreditkarte“ ging dreimal nicht auf (15:01, 15:03, 15:05), obwohl zwei Karten im Mac gespeichert sind.
- `pruefen/anmeldung.mjs` und `pruefen/angaben.mjs` in der echten App unter Linux: alles ok. 3659 Tests.
- Briefkasten: nichts Neues seit dem 18.12., „2 Aus ES-zen“ leer.

## Geändert in A499 (F-289, Hülle 1.6.3)
- **Karten-Menü:** Klick ins leere Kartenfeld, Karte in der Adresszeile und ⌘⇧B zeigen ein Menü, in das macOS „Automatisch ausfüllen › Kreditkarte …“ selbst einhängt (`bieteKarte`, `frame`). Dazu „Gespeicherte Karten ansehen …“.
- **Rechtsklick ins Feld** zeigt „Automatisch ausfüllen“ ebenfalls.
- **„(Esc schließt)“** an den Einträgen zu Apples Fenstern.
- Lehren 486 und 487.

## Am Mac noch nicht bestätigt (F-289)
Unter Linux gibt es Apples Einträge nicht. Offen: Steht „Automatisch ausfüllen › Kreditkarte …“ im neuen Menü, ist es wählbar und setzt es ein? Öffnet „Gespeicherte Karten ansehen …“ die richtige Stelle? `protokoll/anmeldung.jsonl` zeigt es bei Enricos normaler Benutzung. Auf der Testseite nie „Submit“. Geht es auch so nicht, die Karte in der App ganz weglassen und das im Menü sagen; eigene Kartenspeicherung ist nicht entschieden (M8: Karten bleiben bei Apple).

## Offen: Apples Fenster „Kontakt“
Schließt nur mit Esc, nicht mit einem Klick daneben (Enrico 15:10). Das Fenster gehört macOS, ein Weg zum Schließen aus der App ist nicht bekannt.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Grenzen und Offen
- Stehen zwei Anschriften ohne Kasten, Überschrift und Kennzeichnung direkt hintereinander und beginnt die zweite mit „Firma“, zählt diese Firma noch zur ersten.
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- Die Prüfpakete aus A499 liegen in `~/Projects/_to_delete/`. Übrige offene Punkte: siehe Übergabe A494.
