# A543 – Übergabe E-Sources (Case schließen zurücknehmen, Karten im Projekt-Case)

Stand: 26.12.2026 · Chat A543 · Nächster Chat: **A544 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A543** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A543** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A544 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A543“) und `web/es-zen/LIESMICH.md` (Lehren 434, 562, 572, 609, 617, 621, 629–638). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A543 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (631 erwartet, dauert rund vier Minuten; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach „Als Nächstes“. Im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `container: {"kind":"project","id":"<der Link>"}`, `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A543 kam nichts dazu). **OneGood:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Alle Tests dauern rund vier Minuten, vorher `python3 tools/live_project.py <Chat> <Datum>`, sonst schlägt der Versionstest an. Online-Lauf im eingebauten Browser: zuerst `browser.tabs.create("https://example.com")`, dann `goto` zur Liste der Läufe; die Verweise dort sind schon ganze Adressen, nur Status und Jobs lesen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609), der Arbeitsspeicher der Umgebung auf dem Mac ist voll. Treffer in Lastenheft, Hilfe und `terms.ts` immer kürzen (Lehre 612).

## OneGood (F-293), nur vorgemerkt
- OneGood ist laut OneGood-Chat **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den OneGood-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- Keine Frage offen. Für den Bau vormerken: `allow="camera; clipboard-read; clipboard-write; web-share; screen-wake-lock"`, den Teil hinter `#` nie speichern, kürzen oder protokollieren, Hilfe direkt über `#hilfe`.
- In A543 kam nichts Neues dazu (letzter Eintrag OG05, 0.5.0).

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A543 schon läuft (Zahnrad, oberste Zeile). Sonst in der Menüleiste Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Case am Mac:** Am 26.12. um 20:16 gab es noch keinen (Cockpit „Collections“: „Noch kein Case“, vier Collections). Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“ und „Rückgängig“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **Scrollen am Mac:** nur ansehen, die Einstellung bleibt auf Dock, bis Enrico sie selbst umstellt.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290)** und **Feierabend und Urlaub (F-116):** fertig gebaut. Offen ist nur die Prüfung mit echten Cases und Spaces.
2. **Kleine Punkte aus dem Lastenheft**, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Liste und schon Erledigtes: Übergabe A530, „Als Nächstes“ Punkt 4. Gute Fundstelle sind auch die „Grenzen und Offen“ der letzten Übergaben. Noch offen daraus: Ruht ein Pad im Feierabend, während sein Case offen ist, bleibt sein Platz leer (A536). „Alles ins Main Desk“ an einem gewöhnlichen Desk hat kein „Rückgängig“.
3. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.

## Geändert in A543
- **„Case schließen“ lässt sich zurücknehmen:** „Rückgängig“ in der Meldung am Desk-Namen, danach Strg/⌘+Z oder Alt/⌥+Z. Der Desk liegt wieder so da wie vorher, mit Tabs, Größen, Dock und Pads.
- **Neue Karten gehören zum Projekt:** in der To-do-Liste, die beim Anlegen im Projekt mit entsteht, und bei allem, was auf dem Desk eines Case mit Projekt neu angelegt wird.
- **Case umbenennen:** Listen, die nach ihm benannt wurden („To-do Kunde“), heißen mit um. Eigene Namen bleiben.
- Technik: `caseReopen.ts`, `caseNames.ts`, Aktion `caseReopen`, `LayoutSnap.gone`, `caseProject` in `setDeskScope`, `at` in `FlashRequest`.
- Hilfe deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 637 und 638.

## Von Claude festgelegt, noch nicht bestätigt
- Zurücknehmen geht bis zum Neuladen. Alt/⌥+Z nur, solange danach nichts anderes geschlossen wurde.
- Was seit dem Schließen geändert wurde, bleibt. Zurück kommt nur dieser Desk.
- Ist der Desk eines Case selbst an ein Projekt gebunden, gilt diese Bindung.
- Die To-do-Liste bleibt beim Projekt, auch wenn der Case herausgenommen wird.
- Aus A542 und früher: siehe dort.

## Geprüft in A543
- A542 (`c1e3f96`) online: Lauf 630, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** lief noch mit A541, zweimal angesehen, nichts offen, neu geladen. A542 läuft, Hülle 1.6.6, ES-zen hat sich mit aktualisiert.
- Alle 4177 Tests und beide Bauten laufen durch, neu `a543.test.ts` (14).
- Browserprüfungen ohne Fehler: `case_zurueck` (neu; dunkel, hell englisch, Touch), `projekt_cases`, `case_karten`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- A543 am Mac, dazu private Spaces und Urlaub am Mac und auf dem echten iPad.
- Übriges aus A541 („Noch nicht geprüft“), unverändert.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- In einer vorhandenen Liste, die schon vor A543 im Projekt angelegt wurde, gehören neue Karten nur auf dem Desk des Case von selbst zum Projekt.
- Ein zurückgeholter Case lädt seine Seiten neu, Eingaben in Formularen darin sind weg.
- Übrige offene Punkte: siehe Übergaben A542 bis A520 und die dort genannten.
