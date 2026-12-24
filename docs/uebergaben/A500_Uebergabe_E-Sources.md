# A500 – Übergabe E-Sources (Karten-Menü am Mac teilweise bestätigt, Protokoll trennt beide Fälle)

Stand: 24.12.2026 nachmittags · Chat A500 · Nächster Chat: **A501 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A500** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.3** (läuft, gebaut 24.12. 15:44) | **nicht neu bauen** |
| ES-zen | **A500** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A501 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–487). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A500 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Die Hülle nicht neu bauen. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A500 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geprüft in A500
- A499 (`47010e8`) online: build und deploy „success“, 0 Anmerkungen.
- Hülle 1.6.3 gebaut am 24.12. um 15:44 (`bau.jsonl`).
- Am Mac bestätigt (Enrico 15:54): Das Karten-Menü geht auf, „Gespeicherte Karten ansehen …“ öffnet „Wallet & Apple Pay“.
- Briefkasten offen: 0 (Stand 18.12.), „2 Aus ES-zen“ leer.
- 3659 Tests und der Bau laufen durch. Die Trennung im Protokoll nur mit nachgestelltem Menü geprüft, `pruefen/anmeldung.mjs` in A500 nicht gelaufen: vor dem nächsten Bau der Hülle nachholen.

## Geändert in A500 (F-289)
- Lastenheft: Stand vom Mac nachgetragen.
- `desktop/e-sources/main.js`: Das Protokoll trennt „Gespeicherte Karten ansehen gewählt“ mit „Systemeinstellungen offen“ von „Fokus weg ohne „Gespeicherte Karten ansehen“, vermutlich Apples Fenster“. **Wirkt erst mit der nächsten nötigen Hülle.** Allein dafür nicht bauen.
- Die Nummer steht absichtlich noch auf 1.6.3, sonst verlangt die App einen Neubau. Bei der nächsten nötigen Hülle `desktop/e-sources/package.json` und `DESKTOP_VERSION` zusammen auf 1.6.4 erhöhen.

## Am Mac noch nicht bestätigt (F-289)
Ob „Automatisch ausfüllen › Kreditkarte …“ im Menü steht, wählbar ist und einsetzt. **Achtung:** 1.6.3 schreibt „Nach dem Karten-Menü verlor E-Sources den Fokus“ auch bei den Systemeinstellungen, das ist kein Beweis. Nur im Hintergrund weiterverfolgen, auf der Testseite nie „Submit“. Geht es nicht, die Karte in der App ganz weglassen und das im Menü sagen; Karten bleiben bei Apple (M8).

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Grenzen und Offen
- Apples Fenster „Kontakt“ schließt nur mit Esc.
- Stehen zwei Anschriften ohne Kasten, Überschrift und Kennzeichnung direkt hintereinander und beginnt die zweite mit „Firma“, zählt diese Firma noch zur ersten.
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- Übrige offene Punkte: siehe Übergabe A494.
