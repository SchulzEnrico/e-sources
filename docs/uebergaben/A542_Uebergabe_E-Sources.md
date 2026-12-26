# A542 – Übergabe E-Sources (Feierabend und Urlaub)

Stand: 26.12.2026 · Chat A542 · Nächster Chat: **A543 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A542** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A542** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A543 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-116** (Ende, „Gebaut A542“) und `web/es-zen/LIESMICH.md` (Lehren 434, 562, 609, 617, 629–636). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A542 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (630 erwartet, dauert rund vier Minuten; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach „Als Nächstes“. Im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `container: {"kind":"project","id":"<der Link>"}`, `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A542 kam nichts dazu). **OneGood:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Alle Tests dauern rund fünf Minuten, vorher `python3 tools/live_project.py <Chat> <Datum>`, sonst schlägt der Versionstest an. Online-Lauf im eingebauten Browser: zuerst `browser.tabs.create("https://example.com")`, dann `goto` zur Liste der Läufe, nur Status und Jobs lesen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft, Hilfe und `terms.ts` immer kürzen (Lehre 612).

## OneGood (F-293), nur vorgemerkt
- OneGood ist laut OneGood-Chat **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den OneGood-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- Keine Frage offen. Für den Bau vormerken: `allow="camera; clipboard-read; clipboard-write; web-share; screen-wake-lock"`, den Teil hinter `#` nie speichern, kürzen oder protokollieren, Hilfe direkt über `#hilfe`.
- In A542 kam nichts Neues dazu (letzter Eintrag OG05, 0.5.0).

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A542 schon läuft (Zahnrad, oberste Zeile). Sonst in der Menüleiste Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Case am Mac:** Am 26.12. um 19:56 gab es noch keinen (Cockpit „Collections“: „Noch kein Case“, vier Collections, keine Spaces). Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **Scrollen am Mac:** nur ansehen, die Einstellung bleibt auf Dock, bis Enrico sie selbst umstellt.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290)** und **Feierabend und Urlaub (F-116):** fertig gebaut. Offen ist nur die Prüfung mit echten Cases und Spaces.
2. **Kleine Punkte aus dem Lastenheft**, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). Liste und schon Erledigtes: Übergabe A530, „Als Nächstes“ Punkt 4.
3. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.

## Geändert in A542
- **Private Spaces bei der Arbeit ausblenden:** Häkchen „bei der Arbeit ausblenden“ im Dialog „Cases & Spaces“ an jedem Space ohne „Arbeit“. Dieselbe Regel wie im Feierabend, nur umgekehrt, mit „Jetzt Feierabend“ am Portal und auf einem leeren Desk.
- **Urlaub:** erster und letzter Tag im selben Dialog unter dem Zeitplan. So lange ist durchgehend Feierabend, das Rad zeigt „Urlaub“.
- „Zurücksetzen“ im Dialog nimmt jetzt auch Zeitplan und Urlaub zurück (fehlte beim Zeitplan schon vorher).
- Technik: `Space.priv`, `Workspace.vacation`, `offFilter` in beide Richtungen, `Vacation.tsx`, `dayText.ts`, Aktionen `spacePriv` und `vacation`.
- Hilfe und Tour deutsch und englisch, Handbuch, Live-Projekt, Lehren 634 bis 636.

## Von Claude festgelegt, noch nicht bestätigt
- Ohne Häkchen und ohne Urlaub ändert sich nichts. Was keinen Space hat, ist immer zu sehen.
- Ein Case in einem Arbeits- und einem privaten Space ruht nie.
- Urlaub geht vor Zeitplan. „Doch arbeiten“ gilt im Urlaub bis Mitternacht.
- Der Urlaub steht getrennt von den Abwesenheiten im Ressourcenkalender, höchstens zwölf Einträge.
- Aus A541 und früher: siehe dort.

## Geprüft in A542
- A541 (`19e4049`) online: Lauf 629, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** lief noch nicht mit A541, zweimal angesehen, nichts offen, neu geladen. A541 läuft, Hülle 1.6.6.
- Alle 4163 Tests und beide Bauten laufen durch, neu `a542.test.ts` (14).
- Browserprüfungen ohne Fehler: `feierabend_urlaub` (neu; dunkel, hell, englisch schmal, Touch), `case_spaces`, `case_vorlagen`, `case_zeit`, `case_karten`, `kopfleiste_schmal`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Private Spaces und Urlaub am Mac und auf dem echten iPad.
- Übriges aus A541 („Noch nicht geprüft“), unverändert.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A541 oder älter kennt Häkchen und Urlaub nicht und kann beides beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Übrige offene Punkte: siehe Übergaben A541 bis A520 und die dort genannten.
