# A521 – Übergabe E-Sources (erstes Verbinden im Abgleich behoben, Library nach Herkunft, Windows geprüft)

Stand: 25.12.2026 mittags · Chat A521 · Nächster Chat: **A522 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A521** | am Mac einen Desk neu laden, die anderen folgen; Windows bleibt zu, siehe unten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.5** | nicht neu bauen |
| ES-zen | **A521** | neu laden, inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A522 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-278** und **F-290**, danach `web/es-zen/LIESMICH.md` (Lehren 434, 478, 497–549). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A521 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün; `windows-bauen` überspringt den Bau, das Release 1.6.5 gibt es schon). Dann die **Rettung** unten, Schritt für Schritt. Briefkasten und „2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** `device_bash` am Mac ist voll, dort keine Testkopie. In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, Browserprüfungen mit `CHROME=1 python3 scripts/…`.

## Rettung nach dem Vorfall, immer nur ein Schritt
**E-Sources unter Windows bleibt zu, bis Schritt 3 erledigt ist.** Der Rechner hat den falschen Stand mit späterer Zeit gespeichert.
1. Fragen, ob am Mac der richtige Main Desk da ist. War er schon zurückgeholt (mit A520), trägt er noch alte Zeiten, Schritt 3 ist trotzdem nötig.
2. Am Mac E-Sources neu laden, bis A521 gilt (Zahnrad, erste Zeile).
3. Am Mac: Zahnrad › „Daten & Geräte“ › „Abgleich zwischen Geräten …“ › „Frühere Fassungen …“. Stimmt der Stand schon, die **oberste** Fassung laden, sonst die letzte **vor 13:10**. A521 gibt ihr neue Zeiten, damit gewinnt sie überall.
   - Vorher fragen, ob seit 13:10 am Mac Neues entstanden ist: Eine ältere Fassung ersetzt alles, auch Notizen. Dann besser den Desk über Cockpit › „Layouts“ zurückholen, dort sollte „Main Desk vom Mac …“ liegen.
4. Prüfen, dass der Desk am Mac stimmt und „Zuletzt abgeglichen“ neu ist.
5. Erst dann Windows starten, rund zehn Sekunden warten. Der Desk vom Mac muss erscheinen. Den Ablauf stellt `erstes_verbinden_pruefen.py` nach.

## Als Nächstes
1. **F-290, Doc A521** (https://claude.ai/artifact/76d4ChbXhBUcmW5PNPoPEG): **M1 entschieden, „Collection“ bzw. „Collections“**, deutsch wie englisch. M2–M9 warten auf Antwort, „io“ = alle Vorschläge gelten. Dann umbenennen (Oberfläche, Hilfe, Touren, Handbuch, Lastenheft) und bauen: Auswahl am +, „In Slot …“ im Cockpit, Umziehen mit „Rückgängig“, gemerkter Slot je Desk, auch für Cases. Ansatz: `openSet` in `portalSets.ts` bekommt einen festen Ziel-Slot, `movePanels` in `move.ts` zieht um, der Lageplan steckt in `MovePicker` (`Overview.tsx`), das + ruft `addPanel` und `newSlot` in `App.tsx`. Das PDF in `docs/Arbeitspakete/` danach neu ausgeben.
2. **Windows:** Anmeldung bei Claude im Portal, mehrere Monitore, „Meine Angaben“, Sicherung. Danach will Enrico dort über E-Sources mit Claude chatten.
3. **GitHub-Ablauf:** `pages.yml` ist für Claudes Werkzeuge gesperrt (Lehre 544). Enrico hat den Befehl für `upload-artifact@v7` und `download-artifact@v8` im Chat A521 bekommen, eilt nicht. Nachsehen mit `grep artifact@ .github/workflows/pages.yml`.
4. Danach kleine Punkte aus dem Lastenheft, Funktion vor Design.

## Geändert in A521
- **Erstes Verbinden (F-278):** Für Desks, Anordnungen, Layouts, Einstellungen und Profil gilt der Stand aus dem Abgleich. Was es nur auf dem neuen Gerät gibt, bleibt: Portale als Layout, eigene Desks, Notizen, Sources, eigene Regeln, Tag-Farben. Code: `first` in `merge.ts`, `mergeParts.ts`, `mergeDesks.ts`, `firstSync` in `gist.ts`.
- **Zurückholen gilt überall:** „Frühere Fassungen“, „Rückgängig“ und „Von hier senden“ setzen neue Zeiten (`claimState`).
- **Nur der bearbeitete Desk zählt:** Seit A503 machte die erste Bedienung mit benannten Portalen alle Desks zu „geänderten“, Änderungen vom anderen Gerät konnten verloren gehen. Behoben in `deskValue`.
- **„Trennen“ und neu verbinden** mit demselben Gist macht das Gerät nicht zu einem neuen (`esource.gist.last`, ohne Schlüssel).
- **Schlüsselname mit Gerät**, z. B. „E-Sources Abgleich Windows“, dazu ein Hinweis bei „Note has already been taken“.
- **Windows (F-80):** „Desktop-App für Windows …“ steht auch in der App am Mac. Anleitung auf der Downloadseite um festen Platz, Taskleiste und Abgleich ergänzt. Prüfung am echten Rechner nachgetragen.
- **Library nach Herkunft filtern (F-185):** Feld „Herkunft“ unter der Suche, am Portal und im Cockpit gleich (`useOrigin`, `originGroups`).
- **Behoben:** „Neues Portal auf … legen“ in den Portal-Optionen war auch im Englischen deutsch.
- Nachgezogen: Texte deutsch und englisch, Hilfe, Handbuch, Lastenheft, `desktop/LIESMICH.md`, Live-Projekt, Lehren 544 bis 549.

## Von Claude festgelegt, noch nicht bestätigt
- Ein ganzer Desk, den es nur auf dem neuen Gerät gibt, bleibt ein eigener Desk und wird kein Layout.
- Ein leerer Desk des neuen Geräts hinterlässt kein Layout.
- Der Herkunftsfilter erscheint erst ab zwei Herkünften.

## Geprüft in A521
- A520 (`8f4718a`) online laut Enrico: alle vier Läufe grün.
- Alle Tests und der Bau laufen durch, neu `a521.test.ts` (5) und `a521.sync.test.ts` (13).
- Neue Browserprüfungen `erstes_verbinden_pruefen.py` (Mac und Windows nachgestellt, samt Rettung) und `herkunft_pruefen.py` ohne Fehler, ebenso die ältere `desks_abgleich_pruefen.py`, mit Chrome unter Linux und nachgestelltem Gist.
- Windows-App am echten Rechner, von Enrico geprüft (siehe F-80).

## Noch nicht geprüft
- Die Rettung mit dem echten Abgleich.
- „Desktop-App für Windows …“ in der App am Mac.
- Unverändert aus A520 und früher.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen.
- Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Die neuen GitHub-Bausteine laufen erst mit der nächsten Hüllen-Fassung wirklich.
- `GUEST_TOKEN_URL` (Schlüssel für den Gast-Modus) heißt weiter immer „E-Sources Gast“, beim zweiten Mal meldet GitHub dort denselben Fehler.
- Das Paket liegt in `Projects/_to_delete/` (A521_…) und kann weg.
- Übrige offene Punkte: siehe Übergaben A520, A519 und die dort genannten.
