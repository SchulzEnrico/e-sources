# A496 – Übergabe E-Sources (am Mac geprüft, „Tägliche Sicherung“ nennt die letzte sofort)

Stand: 24.12.2026 mittags · Chat A496 · Nächster Chat: **A497 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A496** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.0** | nichts |
| ES-zen | **A496** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A497 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289**, **F-288** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–480). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A496 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für beide zusammen liefern. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A496 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geprüft in A496
- A495 (`ccad011`) online: build und deploy „success“, 0 Anmerkungen. In der App stehen A495 und Fassung 1.6.0.
- **„Meine Angaben“ am Mac:** Der Schlüsselbund ist frei. „Kontaktdaten einsetzen …“ füllt die Testseite richtig: Name, Anschrift, Ort, PLZ, Land, Firma, E-Mail. Nichts abgeschickt. Der erfundene Satz „Prüfung erfunden“ ist gelöscht, die Liste ist leer.
- **Tägliche Sicherung läuft:** Im Ordner liegen 23.12. 08:57, 23.12. 09:23 und 24.12. 02:26 (1,5 MB).
- Briefkasten offen: 0 (Stand 18.12.), „2 Aus ES-zen“ leer.

## Geändert in A496
- „Tägliche Sicherung“ im Zahnrad-Menü nennt die letzte Sicherung sofort nach dem Start. Vorher stand dort 15 Sekunden lang „Noch keine“, weil die App erst dann nachsah. Gesichert wird weiter erst nach 15 Sekunden.
- Neu: `a496.test.ts`, Lehre 480. 3648 Tests.

## Am Mac noch nicht bestätigt (F-289)
Menü beim Klick ins leere Feld und Apples Fenster „Kreditkarte“. „Bearbeiten › Kreditkarte einsetzen …“ wurde ausgelöst, ob das Fenster aufging, war im Bild nicht zu sehen. Echte Klicks in ein Portal gehen nur mit dem ganzen Bildschirm, und den müsste Enrico freigeben (Lehre 480). Nicht danach fragen: Beim nächsten nötigen Neubau der Hülle einen Vermerk in `protokoll/anmeldung.jsonl` einbauen, dann zeigt es sich bei seiner normalen Benutzung. Nicht nur dafür neu bauen.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9: gelbe Leiste „Anmeldung speichern?“, Passwörter aus Chrome (nur wenn er will), „New“ in „Notes & Docs“, Ziehen am Mac, Profilbild, Monitore, Desk 2 und iPhone zugleich ändern. Seine echten Angaben trägt Enrico selbst ein.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Offen
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort, weil die App ohne festes Zertifikat unterschrieben ist. Ein eigenes Zertifikat auf dem Mac könnte das vermutlich beenden, nicht geprüft.
- Grenzen und übrige offene Punkte: siehe Übergabe A494.
