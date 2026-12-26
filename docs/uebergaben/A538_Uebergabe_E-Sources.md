# A538 – Übergabe E-Sources (Case direkt im Projekt anlegen)

Stand: 26.12.2026 · Chat A538 · Nächster Chat: **A539 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A538** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A538** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A539 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A538“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–621). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A538 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (626 erwartet; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Case in mehreren Spaces**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A538 kam nichts dazu). **One Good:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Online-Lauf im eingebauten Browser ansehen, die Seite des Laufs statt der Liste öffnen, die Liste füllt den Chat. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft und Hilfe immer kürzen (Lehre 612).

## One Good (F-293), nur vorgemerkt
- Der One-Good-Chat schreibt, One Good sei **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den One-Good-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- **Neu am 26.12. um 17:07:** E-1 ist erledigt. Die Hilfe von One Good öffnet sich direkt über `https://schulzenrico.github.io/one-good/#hilfe` (ab 0.3.0), keine zusätzlichen Rechte. Keine Frage offen. Für den Bau vormerken: Am iframe zusätzlich `screen-wake-lock`, den Teil hinter `#` nie speichern, kürzen oder protokollieren.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A538 schon läuft (Zahnrad, oberste Zeile). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Cases im Projekt am Mac:** Project Desk, Steckbrief eines Projekts, Bereich „Cases zu diesem Projekt“ ansehen, „Case anlegen …“ aufklappen und mit Esc schließen, ohne etwas anzulegen.
3. **Case am Mac:** Am 26.12. um 16:58 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen.
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A538
- **Case im Projekt (P12):** Bereich „Cases zu diesem Projekt“ am Steckbrief. „Case anlegen …“ mit Haken für Collections, Notizen, Tasks und Docs aus dem Projekt, dazu auf Wunsch neu der Recherche-Notizblock und eine To-do-Liste.
- Karte mit kleinem Bild, „Aufrufen“, „In „Collections“ bearbeiten“, „Aus dem Projekt nehmen“, „Vorhandener Case“, „Rückgängig“ am Ort.
- Die Karte im Cockpit „Collections“ nennt das Projekt. „Vor Terminen vorschlagen“ kennt auch dieses Projekt.
- Technik: `Case.project`, `projectCase.ts`, `ProjectCases.tsx`, Aktionen `projectCase`, `projectCaseUndo`, `caseProject`, `startNamed` am Cockpit.
- Hilfe deutsch und englisch, Handbuch (auch die fehlende Zeile A537), Live-Projekt, Lehren 618 bis 621.

## Von Claude festgelegt, noch nicht bestätigt
- Der Name des Projekts ist vorausgefüllt, angehakt ist nichts. Zur Wahl stehen nur Sheets mit Notizen oder Karten aus dem Projekt, keine Tagesboards.
- Je Art ein Pad, mehrere Sheets derselben Art sind Reiter. Ab drei Plätzen eine Aufteilung wie im Editor, ein Stammplatz geht vor.
- Ein Case gehört höchstens zu einem Projekt und nimmt dessen Space. Wird das Projekt gelöscht, bleibt der Case.
- Aus A537 und früher: siehe dort.

## Geprüft in A538
- A537 (`69d9c6c`) online: Lauf 625, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** A537 neu geladen, läuft. „Stammplatz …“ steht an allen vier Collections, der Editor an „Jobs“ geht auf. Nichts verstellt. Noch kein Case.
- Alle 4112 Tests und beide Bauten laufen durch, neu `a538.test.ts` (19).
- Browserprüfungen ohne Fehler: `projekt_cases` (neu; hell, dunkel, englisch schmal, Touch), `case_karten`, `case_plan`, `cases`, `stammplatz`, `case_termin`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Cases im Projekt am Mac und auf dem echten iPad. Stammplatz beim Aufrufen am Mac. Pads mit eigenem Platz und Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A537 oder älter kennt das Projekt am Case nicht und kann es beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Neue Karten in einer dabei angelegten To-do-Liste gehören nicht von selbst zum Projekt.
- Case-Vorlagen kennen weder Plan noch Stammplatz noch Projekt.
- Übrige offene Punkte: siehe Übergaben A537 bis A520 und die dort genannten.
