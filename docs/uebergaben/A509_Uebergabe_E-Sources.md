# A509 – Übergabe E-Sources (Case zur Uhrzeit, Desktop-App für Windows, Geburtstag)

Stand: 25.12.2026 früh · Chat A509 · Nächster Chat: **A510 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A509** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | **neu bauen**, erst wenn A509 online ist. Macht Claude über den Finder (Lehre 434), vorher Lehre 478. Auf dem Mac läuft bis dahin 1.6.4 |
| Desktop-App für Windows | **1.6.5** | gebaut A509, liegt in `desktop/build/E-Sources-Windows-1.6.5.zip` (nur lokal), Test an Enricos Windows-Rechner offen |
| ES-zen | **A509** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A510 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-80** (Anfang) und **F-117**, `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–516). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A509 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A509 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. **Hülle 1.6.5 am Mac bauen**, sobald A509 online ist. Danach trägt Enrico seinen Geburtstag unter „Meine Angaben“ ein, bei Bedarf auch die Anrede.
2. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig.
3. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A509
- **F-117 Case zur Uhrzeit:** „Uhrzeit …“ am Case, zur Zeit steht er als Knopf „Passt jetzt“ in der Kopfleiste. Code: `caseTime.ts`, `CaseTime.tsx`, `Case.when`, Aktion `caseWhen`, `caseNow` in `App.tsx`.
- **F-80 Desktop-App für Windows** (Enrico 05:55 und 05:58): `desktop/windows_bauen.mjs`, `e-sources/symbol.ico`, `resedit` 3.1.1 als Hilfe beim Bauen. In der Hülle trennt `MAC` (`main.js`) und `NUR_MAC` (`preload.js`), was es nur am Mac gibt. Eigene Menüleiste für Windows, mit Alt zu sehen.
- **F-289 Geburtstag in „Meine Angaben“** (Enrico 06:22, mit Bild): Hülle 1.6.5. Code: `geburtArt`, `geburtText`, `geburtWorte` in `anmeldung.js`, `tag` in `angaben.js`, `keepsBirthday` in `webPage.ts`.
- `pruefen/app.mjs`: Die Liste der Zugriffe kannte die drei aus A502 noch nicht, berichtigt.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Erklär-Modus, Handbuch, Lastenheft, Live-Projekt.

## Von Claude festgelegt, noch nicht bestätigt
- Die Regeln zum Vorschlag (Lastenheft F-117), vor allem: Er wechselt nie von selbst, und die Antwort gilt bis zur nächsten Zeit.
- Windows: kein Speichern von Passwörtern und keine Karten, weil Touch ID fehlt. Windows Hello wäre ein eigener Schritt. Kein Installationsprogramm und kein Zertifikat.
- Die Regeln zu den verknüpften Portalen aus A508.

## Geprüft in A509
- A508 (`fa6a442`) online: Lauf „success“ (25.12. 05:4x).
- Case zur Uhrzeit in Chromium: hell 1440, dunkel 1100 und 820, englisch 1440, Smartphone 390 (`web/scripts/case_zeit_pruefen.py`).
- Hülle unter Linux: `windows.mjs` (neu), `app.mjs`, `angaben.mjs`, `anmeldung.mjs`, `passwoerter.mjs`, `portale.mjs` ohne Fehler. Windows-Datei: Prüfsumme von Electron, Name, Symbol und Fassung in der exe, Inhalt gleich dem Ordner.
- Geburtstag in der echten Hülle unter Linux an sechs nachgestellten Formularen (`angaben.mjs`), dazu `passwortdatei.mjs`.
- 3772 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- **Windows-App auf einem echten Windows-Rechner:** Start, Webseiten in Portalen, Neustart mit erhaltenen Daten, zwei Monitore.
- Geburtstag auf echten Seiten, zuerst auf der aus Enricos Bild. Dort stand die Anrede auf „Keine Auswahl“: vermutlich fehlt sie in „Meine Angaben“, nicht bestätigt.
- Case zur Uhrzeit mit echten Cases am Mac.
- Weiter offen aus A508: verknüpfte Portale mit echten Webseiten in der Desktop-App, Tagesziele-Karte auf dem iPhone. Aus A507, A505, A503 und A502: siehe dort.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- Ein Gerät mit A508 oder älter kennt die Uhrzeit nicht und kann sie beim Ändern eines Cases verlieren: überall A509 laden.
- Meldet das Zahnrad-Menü unter Windows einmal eine neue Fassung der App, nennt der Text noch den Weg am Mac.
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A508, A507, A505, A504, A503, A501 und A494.
