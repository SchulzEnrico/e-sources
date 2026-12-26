# A534 – Übergabe E-Sources (Rad „Case“, Cases ohne Space, Case-Karten, Anfasser an jeder Kreuzung)

Stand: 26.12.2026, 13:00 · Chat A534 · Nächster Chat: **A535 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A534** | **alle Geräte** neu laden, bevor dort weitergearbeitet wird (siehe „Grenzen“) |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A534** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A535 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A534“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–603). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A534 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Schritt 3 der Cases: Editor im kleinen Bild (P2)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A534 kam nichts dazu). Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Online-Lauf im eingebauten Browser ansehen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehre 434).

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A534 schon läuft (Cockpit „Collections“: oben „Neuer Case“ mit „Case anlegen“; „Alle Projekte“ fehlt in der Kopfleiste). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Anfasser:** An der Stelle, wo ES-zen auf die beiden rechten Portale trifft, steht der runde Anfasser ⤢. Ein Zug ändert alle drei.
3. **Case am Mac:** Hat Enrico einen Case angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, freier Desk unverändert, „Case schließen“.
4. **Dock:** Portal weglegen und zurückholen, es liegt wieder am alten Platz. Vorher ein Bild der Anordnung machen (Lehre 594). In A534 nicht geprüft, Enrico arbeitete gerade am Desk.
5. **Library:** In der Vorschau ist das X rot, „Groß ansehen“ und „Öffnen“ sind orange (in A534 nicht nachgesehen). Neu: Knopf „Collection“ an der angehakten Zeile.
6. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Editor im kleinen Bild (P2, das Bild gibt es schon in `CaseCards.tsx`, `PlanPic`) · Pad als eigener Platz (P11) · Stammplatz (P4) · Anlegen im Projekt (P12) · Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen.
2. **Feierabend und Urlaub (Enrico 12:19):** Cases aus einem Arbeits-Space ruhen schon im Feierabend, umgekehrt (private Cases auf der Arbeit ausblenden) und „Urlaub“ gibt es noch nicht.
3. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.

## Geändert in A534
- **Rad „Case“ (P16):** in der Kopfleiste statt „Alle Projekte“: freier Desk, dann alle offenen Cases. Nur da, wenn ein Case offen ist. Es steht vor dem Desk-Namen und verspringt beim Drehen nicht, der Tastaturfokus bleibt daran.
- **Projekt-Filter:** wird jetzt am Steckbrief mit „Nur dieses Projekt zeigen“ gesetzt. „Nur <Projekt>“ mit × bleibt in der Kopfleiste.
- **Cases als Karten (P9, Enrico 11:57):** im Cockpit „Collections“ oben, mit kleinem Bild der Aufteilung, dort anlegen, Collections anhaken und herausnehmen, umbenennen, färben, löschen.
- **Cases ohne Space (Enrico 12:16 und 12:19):** Ein Case braucht keinen Space. Er wird erst zugeordnet, wenn man trennen will. Ein gelöschter Space lässt seine Cases stehen. Überall heißt es „Cases & Spaces“, im Dialog steht „Neuer Case“ zuerst.
- **Library (Enrico 12:21):** Knopf „Collection“ an der Zeile und in der Leiste für mehrere, mit „Neue Collection …“.
- **Anfasser (Enrico 12:28):** an jeder Kreuzung von Trennlinien, auch bei drei Portalen und im Notes & Docs Desk. Vorher hing er an der rechten unteren Ecke eines Portals und fehlte bei „links eins, rechts zwei“.
- **Rad „Gruppe“** dreht wieder auf „Alle“ zurück. „Case schließen“ führt auf den freien Desk zurück, von dem man kam.
- Nachgezogen: Hilfe, Tour und Erklär-Modus deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 598 bis 603.

## Von Claude festgelegt, noch nicht bestätigt
- Das Rad „Case“ steht nur da, wenn ein Case offen ist, und vor dem Desk-Namen statt dahinter.
- „Freier Desk“ meint bei mehreren freien Desks den zuletzt gezeigten.
- „Nur dieses Projekt zeigen“ steht am Steckbrief neben „Eigener Desk“.
- Eine Case-Vorlage legt ohne vorhandene Spaces keinen neuen an.
- Aus A533 und früher: siehe dort.

## Geprüft in A534
- A533 (`e00d018`) online: Lauf 621, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** mit Enricos Freigabe neu geladen, A533 läuft. Den fehlenden Anfasser dort gesehen.
- Alle 4035 Tests und beide Bauten laufen durch, neu `a534.test.ts`.
- Browserprüfungen ohne Fehler: `case_karten` (neu), `anfasser` (neu, Maus und Touch), `cases`, `kopfleiste_schmal` (mit offenem Case und mit Projekt), `library_optionen`, `case_zeit`, `case_termin`, `collections`, `vorschau`, `grenzen`, `radar_tauschen`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Cases am Mac mit echten Seiten, Pads im Case in der Oberfläche, Case in einem zweiten Fenster.
- Anfasser im Notes & Docs Desk nur über die gemeinsame Rechnung (`junctions`), nicht im Browser.
- `desk_ziehen_pruefen.py` und `pads_tabs_ziehen_pruefen.py`: In der Cloud fehlt das Paket Xlib.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- **Ein Gerät mit A533 oder älter wirft Cases ohne Space beim Laden weg.** Erst alle Geräte neu laden, dann dort weiterarbeiten.
- Pads schweben im Case über den Slots (P11). Case-Vorlagen kennen den Plan noch nicht.
- Übrige offene Punkte: siehe Übergaben A533 bis A520 und die dort genannten.
