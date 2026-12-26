# A539 – Übergabe E-Sources (ein Case in mehreren Spaces)

Stand: 26.12.2026 · Chat A539 · Nächster Chat: **A540 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A539** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A539** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A540 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A539“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–625). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A539 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (627 erwartet; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Plan in Case-Vorlagen**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A539 kam nichts dazu). **One Good:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Alle Tests dauern rund vier Minuten. Online-Lauf im eingebauten Browser ansehen: Ein neuer Tab gibt die ganze Seite aus und füllt den Chat, deshalb einen leeren Tab öffnen, mit `goto` zur Seite des Laufs gehen und nur Status und Jobs lesen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft, Hilfe und `terms.ts` immer kürzen (Lehre 612).

## One Good (F-293), nur vorgemerkt
- Der One-Good-Chat schreibt, One Good sei **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den One-Good-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- **Neu am 26.12. um 17:43 (0.4.0):** One Good gleicht jetzt mehrere Geräte ab („Geräte verbinden“), Browser und Desktop-App gelten als zwei Geräte. Am iframe ändert sich nichts, `favicon.svg` ist neu gezeichnet, gleiche Adresse. Keine Frage offen. Für den Bau vormerken: am iframe `allow="camera; clipboard-write; web-share; screen-wake-lock"`, den Teil hinter `#` nie speichern, kürzen oder protokollieren, Hilfe direkt über `#hilfe`.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A539 schon läuft (Zahnrad, oberste Zeile). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Case am Mac:** Am 26.12. um 17:43 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **„Space …“ am Case** erscheint erst, wenn es einen Space gibt. Nur ansehen, nichts anlegen.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Plan in Case-Vorlagen (dazu Stammplatz, Projekt und mehrere Spaces) · Dock oder Scrollen nach rechts (P17).
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A539
- **Case in mehreren Spaces:** „Space …“ mit einem Häkchen je Space an jedem Case, im Cockpit „Collections“ und im Dialog „Cases & Spaces“ gleich. Der Knopf nennt alle, z. B. „Space: Firma, Privat“.
- Es bleibt ein Case. Die Karte steht im zuerst gewählten Space, in jedem weiteren ein Hinweis mit „Aufrufen“ und „Dorthin“.
- Im Feierabend ruht der Case nur, wenn alle seine Spaces zur Arbeit gehören, ebenso sein Desk und die Vorschläge vor Terminen.
- Suche findet ihn über jeden Space. Löschen eines Space nimmt nur diesen heraus.
- Am iPad sind die Knöpfe an Case und Space jetzt gleich hoch (44).
- Technik: `Case.more`, `caseSpaces.ts`, `CaseSpaces.tsx`, `caseEdit` mit `spaces`, `multiCaseOf` und `deskSpaceOf` in `afterWork.ts`, Aufräumen in `mendRefs`.
- Hilfe deutsch und englisch, Handbuch, Live-Projekt, Lehren 622 bis 625.

## Von Claude festgelegt, noch nicht bestätigt
- Die Karte steht im zuerst gewählten Space, nicht doppelt.
- Liegt ein Case in Arbeit und Privat, bleibt er im Feierabend da.
- Der Space am Desk eines solchen Case ist im Dialog nicht einzeln wählbar, er folgt dem Case.
- Aus A538 und früher: siehe dort.

## Geprüft in A539
- A538 (`3ede482`) online: Lauf 626, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** A538 lief schon, nicht neu geladen. Bereich „Cases zu diesem Projekt“ am Steckbrief von E-Sources steht da, „Case anlegen …“ zeigt Name, Collections, Notizen und Tasks. Mit Esc geschlossen, nichts angelegt, danach auf „PSP“ und „Sources“ zurückgestellt.
- Alle 4126 Tests und beide Bauten laufen durch, neu `a539.test.ts` (14).
- Browserprüfungen ohne Fehler: `case_spaces` (neu; hell, dunkel, englisch schmal, Touch), `case_karten`, `projekt_cases`, `cases`, `case_termin`, `case_plan`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- „Space …“ am Mac und auf dem echten iPad. Stammplatz beim Aufrufen am Mac. Pads mit eigenem Platz und Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A538 oder älter kennt nur den ersten Space und kann die übrigen beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Case-Vorlagen kennen nur den ersten Space, dazu weder Plan noch Stammplatz noch Projekt.
- Neue Karten in einer dabei angelegten To-do-Liste gehören nicht von selbst zum Projekt.
- Übrige offene Punkte: siehe Übergaben A538 bis A520 und die dort genannten.
