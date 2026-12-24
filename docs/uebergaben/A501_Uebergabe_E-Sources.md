# A501 – Übergabe E-Sources („Alles sichern“ in der App meldet ehrlich, zwei Anschriften ohne Trennung)

Stand: 24.12.2026 nachmittags · Chat A501 · Nächster Chat: **A502 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A501** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.3** (läuft, gebaut 24.12. 15:44) | **nicht neu bauen** |
| ES-zen | **A501** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A502 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-289** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478–488). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A501 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Die Hülle nicht neu bauen. Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A501 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geprüft in A501
- A500 (`fd50a3c`) online: build und deploy „success“, 0 Anmerkungen (24.12. 16:09).
- `pruefen/anmeldung.mjs` mit dem Stand A500 nachgeholt: alles ok. `pruefen/angaben.mjs` mit den neuen Fällen: alles ok.
- Briefkasten offen: 0 (Stand 18.12.), „2 Aus ES-zen“ leer.
- 3660 Tests und der Bau laufen durch.

## Geändert in A501
- **„Alles sichern“ in der Desktop-App (F-80):** Die Meldung sagt jetzt, dass noch der Ordner zu wählen ist. Vorher stand dort „Gesichert“, bevor die Datei abgelegt war. Im Browser unverändert. Wirkt mit A501, ohne neue Hülle. Am Mac nicht angesehen.
- **Zwei Anschriften ohne jede Trennung (F-289):** Firma oder Anrede direkt vor dem zweiten Namen zählen zur zweiten Anschrift (`vorspann` in `desktop/e-sources/anmeldung.js`). **Wirkt erst mit der nächsten nötigen Hülle**, allein dafür nicht bauen.

## Wartet auf die nächste nötige Hülle (dann 1.6.4)
Getrennte Vermerke im Protokoll (A500) und die Anschriften (A501). `desktop/e-sources/package.json` und `DESKTOP_VERSION` dann zusammen erhöhen.

## Am Mac noch nicht bestätigt (F-289)
Ob „Automatisch ausfüllen › Kreditkarte …“ im Menü steht, wählbar ist und einsetzt. Seit 15:54 kein neuer Vermerk im Protokoll. **Achtung:** 1.6.3 schreibt „Nach dem Karten-Menü verlor E-Sources den Fokus“ auch bei den Systemeinstellungen, das ist kein Beweis. Nur im Hintergrund weiterverfolgen, auf der Testseite nie „Submit“. Geht es nicht, die Karte in der App ganz weglassen und das im Menü sagen; Karten bleiben bei Apple (M8).

## Mit Enrico, immer nur ein Schritt
Unverändert aus A494, Punkte 3–9.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage. Passwörter und Angaben kommen nie in den Abgleich und nie in die Sicherungen.

## Grenzen und Offen
- Fehlt nach dem Abgleich nur ein Tab in einem Portal, das beide Geräte haben, entsteht kein Layout. Das folgt aus D2 (A488) und bleibt so, solange Enrico nichts anderes sagt (Lehre 488).
- Steht zwischen zwei ungetrennten Anschriften nur eine Firma, gilt sie als Anfang der zweiten, auch wenn die Seite sie als Schluss der ersten meint.
- Apples Fenster „Kontakt“ schließt nur mit Esc.
- Nach jedem Neubau fragt der Mac neu nach dem Kennwort (kein festes Zertifikat), siehe A496.
- Übrige offene Punkte: siehe Übergabe A494.
