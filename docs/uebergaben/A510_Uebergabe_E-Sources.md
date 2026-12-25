# A510 – Übergabe E-Sources (Hülle 1.6.5 am Mac, Bild einer Seite, Windows-Menü)

Stand: 25.12.2026 früh · Chat A510 · Nächster Chat: **A511 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A510** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App am Mac | **1.6.5** | gebaut A510 (25.12. 06:55), nicht neu bauen |
| Desktop-App für Windows | **1.6.5** | nicht neu bauen, Test an Enricos Windows-Rechner offen |
| ES-zen | **A510** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A511 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-80** (Anfang) und **F-16**, `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–519). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A510 noch nicht im Commit, fehlt das cpo. Nach dem cpo den Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen). Briefkasten und „2 Aus ES-zen“ (`Heilen und Wachsen/ES-zen Austausch/`) nachsehen. Prüflisten A379–A510 und P9 (76/75) kommen von Enrico, nicht danach fragen. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282), auch nicht das Kennwort der Sicherungsdatei.

## Als Nächstes
1. Enricos Rückmeldung vom Windows-Rechner hat Vorrang. Er ist am 25.12. bis etwa 15 Uhr dort, danach ab der Woche vom 28.12. regelmäßig.
2. Danach passende kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A510
- **Hülle 1.6.5 am Mac gebaut** (über den Finder, `bau.jsonl` „fertig“ 05:55:07 UTC). Enrico kann seinen Geburtstag jetzt unter „Meine Angaben“ eintragen, bei Bedarf auch die Anrede.
- **F-16 Bild der Seite:** Portal-Optionen ⋮ › „Bild der Seite speichern …“, nur Desktop-App, nur fremde Webseiten. Code: `takePicture`, `pictureName` in `webPage.ts`, `savePicture` in `PanelFrame.tsx`. Keine neue Hülle nötig.
- **F-80 Windows, Fehler aus A509:** Die Portal-Optionen boten „Passwort einsetzen“, „Kreditkarte einsetzen“ und „Passwörter öffnen“ an, die es dort nicht gibt. Jetzt nur noch „Kontaktdaten einsetzen“. Code: `hasApple` in `webPage.ts`.
- **F-80 Windows, Texte:** „Meine Angaben“ und der Hinweis auf eine neue Fassung nennen unter Windows nicht mehr den Mac. Code: `onWindows` in `desktop.ts`.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, Live-Projekt.

## Von Claude festgelegt, noch nicht bestätigt
- F-16: Der Dateiname nennt Seite und Zeitpunkt, nie Pfad oder Titel. Gespeichert wird nur der sichtbare Ausschnitt.
- Aus A509: die Regeln zum Case-Vorschlag (F-117) und der Umfang unter Windows. Aus A508: die Regeln zu den verknüpften Portalen.

## Geprüft in A510
- A509 (`40dcca3`) online: build und deploy „success“, 0 Anmerkungen.
- Hülle 1.6.5 am Mac: Fassung in der App 1.6.5, Inhalt gleich dem Ordner `e-sources/`, sie startet und zeigt den Main Desk mit geladenen Portalen.
- In der echten Hülle unter Linux: `portale.mjs` (mit Bild der Seite: Größe, Inhalt, Name, Bedienung mit Enter) und `windows.mjs` (Menü ohne Mac-Punkte) ohne Fehler.
- 3780 Tests und der Bau laufen durch.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12., offen: 0.

## Am Mac, iPhone und unter Windows noch nicht geprüft
- Bild der Seite am Mac: das Speichern-Fenster selbst (in der Prüfung abgefangen) und die Schärfe auf dem Retina-Bildschirm.
- **Windows-App auf einem echten Windows-Rechner:** Start, Webseiten in Portalen, Neustart mit erhaltenen Daten, zwei Monitore. Die Texte für Windows hat nur der Test gesehen.
- Geburtstag auf echten Seiten, zuerst auf der aus Enricos Bild (Anrede dort „Keine Auswahl“, vermutlich fehlt sie in „Meine Angaben“).
- Case zur Uhrzeit mit echten Cases am Mac. Weiter offen aus A508, A507, A505, A503 und A502: siehe dort.

## Mit Enrico, immer nur ein Schritt
- **Windows:** Zip entpacken, `E-Sources.exe` starten. Er hat Schritt 1 am 25.12. bekommen und schreibt, was er sieht.
- Unverändert aus A494, Punkte 3–9.

## Grenzen und Offen
- F-16: Notizen, Dokumente, ES-zen und eingebettete Player im Portal gehen nicht, dafür bräuchte es einen neuen Zugriff in der Hülle. Im Browser geht es gar nicht.
- Nach dem Neubau fragt der Mac beim ersten gespeicherten Passwort neu nach dem Mac-Kennwort, siehe A496.
- Beim Neustart für den Bau lud das Portal „Jobsuche“ seine Startadresse, Enricos Trefferliste war weg (Lehre 519).
- Geprüfte Pakete liegen in `Projects/_to_delete/` (A509_…, A510_…) und können weg.
- Übrige offene Punkte: siehe Übergaben A508, A507, A505, A504, A503, A501 und A494.
