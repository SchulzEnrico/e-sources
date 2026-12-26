# A540 – Übergabe E-Sources (Plan in Case-Vorlagen)

Stand: 26.12.2026 · Chat A540 · Nächster Chat: **A541 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A540** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A540** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A541 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A540“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–629). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A540 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (628 erwartet; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **P17 (Dock oder Scrollen nach rechts)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `container: {"kind":"project","id":"<der Link>"}`, `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A540 kam nichts dazu). **OneGood:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Alle Tests dauern rund fünf Minuten. Online-Lauf im eingebauten Browser ansehen: Ein neuer Tab gibt die ganze Seite aus, auch `robots.txt` ist lang. Deshalb `browser.tabs.create()` ohne Adresse, dann `goto` zur Liste der Läufe, nur Status und Jobs lesen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft, Hilfe und `terms.ts` immer kürzen (Lehre 612).

## OneGood (F-293), nur vorgemerkt
- Der OneGood-Chat schreibt, OneGood sei **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den OneGood-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- **Neu am 26.12. um 18:19 (0.5.0):** Der Name heißt jetzt überall „OneGood“ in einem Wort, Adresse und Ordner bleiben. Am iframe kommt `clipboard-read` dazu. Keine Frage offen. Für den Bau vormerken: `allow="camera; clipboard-read; clipboard-write; web-share; screen-wake-lock"`, den Teil hinter `#` nie speichern, kürzen oder protokollieren, Hilfe direkt über `#hilfe`.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A540 schon läuft (Zahnrad, oberste Zeile). Sonst in der Menüleiste Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Case am Mac:** Am 26.12. um 18:09 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **„Space …“ und „Als Vorlage“ am Case** nur ansehen, nichts anlegen.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Überzähliges ins Dock oder Desk nach rechts scrollen (P17): einmal für alles wählbar, je Case abweichend, die Main Stage bleibt stehen, ohne Wahl gilt das Dock.
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A540
- **Case-Vorlagen nehmen den ganzen Case mit:** Plan mit Slots, Main Stage und Pads, Stammplatz jeder Collection, alle Spaces, Projekt.
- Pads kommen als leere Sheets, benannt nach dem neuen Case, ein Board mit seinen Spalten. Notizen, Karten, Dokumente und Tagesboards bleiben draußen.
- **„Anlegen“ lässt den Desk, wie er ist.** „Aufrufen“ und „Rückgängig“ stehen in der Meldung, der Fokus steht auf „Aufrufen“.
- „Inhalt zeigen“ zeigt den Plan als kleines Bild.
- **Fehler behoben:** Eine entfernte Vorlage konnte beim Abgleich zurückkommen.
- Technik: `caseTemplates.ts`, Aktion `caseTpl`, `PlanPic.tsx` als eigener Baustein, `showSources` (A506) entfernt.
- Hilfe deutsch und englisch, Handbuch, Live-Projekt, Lehren 626 bis 629.

## Von Claude festgelegt, noch nicht bestätigt
- Sheets heißen nach dem neuen Case („To-do Kunde 2“).
- Projekt und hervorgehobene Gruppe gelten nur, wenn es sie mit diesem Namen schon gibt.
- Eine vorhandene Collection behält ihren eigenen Stammplatz.
- Aus A539 und früher: siehe dort.

## Geprüft in A540
- A539 (`4196c27`) online: Lauf 627, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** lief mit A538, zweimal angesehen, nichts offen, neu geladen, A539 läuft. Noch kein Case, im Cockpit nur nachgesehen, nichts angelegt.
- Alle 4137 Tests und beide Bauten laufen durch, neu `a540.test.ts` (14). Tests aus A505 bis A507 an das neue Anlegen angepasst.
- Browserprüfungen ohne Fehler: `case_vorlagen` (neu; hell, dunkel, englisch schmal, Touch), `projekt_cases`, `case_spaces`, `case_karten`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Case-Vorlagen und „Space …“ am Mac und auf dem echten iPad. Stammplatz beim Aufrufen am Mac. Pads mit eigenem Platz und Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A539 oder älter kennt Plan und Pads einer Vorlage nicht und kann sie beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Vorlagen aus der Zeit vor A540 haben keinen Plan, bis sie neu gespeichert werden.
- Benennt man den neuen Case um, behalten seine Sheets ihren Namen.
- Übrige offene Punkte: siehe Übergaben A539 bis A520 und die dort genannten.
