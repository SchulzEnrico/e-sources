# A497 – Übergabe E-Sources (Liefer- und Rechnungsadresse, einziges Layout behält seinen Namen)

Stand: 24.12.2026 mittags · Chat A497 · Nächster Chat: **A498 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A497** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.1** | **neu bauen**, erst wenn A497 online ist. Macht Claude in A498 (Lehren 434, 478). Auf dem Mac läuft bis dahin 1.6.0 |
| ES-zen | **A497** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A498 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289**, **F-51** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–483). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A497 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für beide zusammen liefern. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen), dann die Hülle 1.6.1 bauen. Briefkasten und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A497 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Hülle 1.6.1 bauen
Das Bauen beendet die laufende App. Vorher nachsehen, dass Enrico dort gerade nichts eintippt. Danach fragt der Mac beim ersten Einsetzen einmal nach seinem Kennwort (Lehre 479), das gibt nur er ein. Seine Angaben und Passwörter bleiben erhalten.

## Geprüft in A497
- A496 (`6827369`) online: build und deploy „success“, 0 Anmerkungen.
- Briefkasten offen: 0 (Stand 18.12.). **„2 Aus ES-zen“ nicht nachgesehen**, das geht nur mit Freigabe am Bildschirm.
- `desktop/pruefen/angaben.mjs` in der echten App unter Linux: alles ok. Am Mac noch nicht.

## Geändert in A497
- **„Meine Angaben“ (F-289, Enrico 13:26):** „+ Lieferadresse“ und „+ Rechnungsadresse“ unter der Liste, Person, Land, Telefon und E-Mail stehen schon da. Vor dem ersten Speichern sagt das Fenster, dass sich alles ändern lässt.
- **Hülle 1.6.1:** Nach dem Einsetzen der ersten Anschrift zeigt auch der Klick in die zweite Anschrift derselben Seite das Menü. Mit 1.6.0 geht dafür ⌘⇧E. Dazu Vermerke in `protokoll/anmeldung.jsonl`: „Angaben-Menü am Feld gezeigt“, „Angaben eingesetzt“, „Apples Fenster angefordert (karte)“, „Apples Fenster ging auf (karte)“, nur Schritt und Seite.
- **Layouts (F-51, seit A487 offen):** Hat ein Desk nur ein Layout, bleiben Name und Kennung beim Neuladen. Vorher hieß es wieder „Layout 1“, und Case und Standard-Layout fanden es nicht mehr. Im Abgleich gilt der später gewählte Name.
- Neu: `a497.test.ts`, Lehren 481–483. 3659 Tests.

## Am Mac noch nicht bestätigt (F-289)
Menü beim Klick ins leere Feld und Apples Fenster „Kreditkarte“. Nach dem Bau von 1.6.1 zeigt es `protokoll/anmeldung.jsonl` bei Enricos normaler Benutzung. Nicht danach fragen, auf der Testseite nie „Submit“.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9. „Meine Angaben“ trägt er seit 24.12. 13:26 selbst ein.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Offen
- Hat eine Seite nur bei einer von zwei Anschriften ein Feld „Firma“, kann die Firma des gewählten Satzes dort landen, obwohl die andere Anschrift angeklickt war (im Code gesehen, nicht nachgestellt).
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- `Claude outputs/A497_pruefen.tgz` kann weg. Grenzen und übrige offene Punkte: siehe Übergabe A494.
