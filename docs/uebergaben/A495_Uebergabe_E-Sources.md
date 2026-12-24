# A495 – Übergabe E-Sources (Hülle 1.6.0 gebaut, „Meine Angaben“ nachgebessert)

Stand: 24.12.2026 mittags · Chat A495 · Nächster Chat: **A496 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A495** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.0** | nichts, am 24.12. um 12:36 gebaut |
| ES-zen | **A495** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A496 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289**, **F-288** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–479). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A495 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für beide zusammen liefern. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A495 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geprüft in A495
- A494 (`d8b9c16`) online: build und deploy „success“, 0 Anmerkungen.
- Hülle 1.6.0 am Mac gebaut, im Zahnrad-Menü stehen A494 und Fassung 1.6.0.
- **Unter Linux mit der echten Hülle und dem Quelltext der Testseite:** ein Klick ins Feld „Name“ füllt Name, Anschrift, Ort, PLZ, Land und E-Mail richtig. Verstecktes Telefonfeld und Bundesstaat bleiben unberührt. Jedes der drei Kartenfelder löst Apples „Kreditkarte“ aus, die Felder bleiben leer. Abgeschickt wird nichts.
- **Am Mac noch nicht bestätigt:** Menü am Feld und Apples Fenster „Kreditkarte“. Der Mac wartete auf das Mac-Kennwort für „E-Sources Safe Storage“ (Lehre 479).

## Geändert in A495
- Im Profil steht nur ein Wort („Enrico“): Es kam als Nachname ins Fenster, jetzt als Vorname.
- Wartet der Schlüsselbund, sagt das Fenster es nach 1,2 s. Vorher sah „Speichern“ wirkungslos aus.
- Mehrfach auf „Speichern“ während des Wartens legt den Satz nicht mehr doppelt an.
- Neu: `a495.test.ts`, Lehre 479. 3645 Tests.

## Zuerst
1. **Erfundenen Satz „Prüfung erfunden“ (Petra Probe) in „Meine Angaben“ löschen**, sobald der Schlüsselbund frei ist. Das Speichern hing beim Ende von A495 noch in der Warteschlange und kann nachträglich ankommen.
2. **Am Mac zu Ende prüfen:** Testseite im Portal „Mail online“, ⋮ › „Kontaktdaten einsetzen …“ geht im Hintergrund. Für das Menü am Feld und die Karte muss E-Sources vorn sein. Nie „Submit“.

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9: gelbe Leiste „Anmeldung speichern?“, Passwörter aus Chrome (nur wenn er will), „New“ in „Notes & Docs“, Ziehen am Mac, Profilbild, Monitore, Desk 2 und iPhone zugleich ändern. Seine echten Angaben trägt Enrico selbst ein.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Offen
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort, weil die App ohne festes Zertifikat unterschrieben ist. Ein eigenes Zertifikat auf dem Mac könnte das vermutlich beenden, nicht geprüft.
- Im Menü „Daten & Geräte“ stand direkt nach dem Start „Tägliche Sicherung: Noch keine“. Nicht untersucht, ob das stimmt.
- „2 Aus ES-zen“ nicht nachgesehen. Der Briefkasten im Projektordner ist vom 18.12., offen: 0.
- Grenzen und übrige offene Punkte: siehe Übergabe A494.
