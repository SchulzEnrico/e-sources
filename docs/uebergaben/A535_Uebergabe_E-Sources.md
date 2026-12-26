# A535 – Übergabe E-Sources (Plan eines Case im kleinen Bild bearbeiten, One Good vorgemerkt)

Stand: 26.12.2026, 13:55 · Chat A535 · Nächster Chat: **A536 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A535** | neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A535** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A536 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A535“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–609). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A535 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Pad als eigener Platz im Plan (P11)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A535 kam nichts dazu). Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Online-Lauf im eingebauten Browser ansehen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609).

## One Good (F-293), nur vorgemerkt
- Eigene App in eigenem Chat, Ordner `~/Projects/one-good`, Repo „one-good“. **In `one-good` ändert der E-Sources-Chat nichts.**
- Gebaut wird erst, wenn Enrico sagt **„One Good ist online“**. Regeln und Ansatzpunkte stehen vollständig in F-293.
- Speichernamen `onegood.…` und `one-good-…` nie lesen, löschen oder aufräumen (Lehre 608).
- Beim Bau zu lösen: „Überall abmelden“ in der Desktop-App leert den Speicher aller Portale, also auch die Stempelkarten.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A535 schon läuft (Hat er einen Case: Knopf „Plan bearbeiten“ an der Karte. Sonst Versionsnummer im Menü). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Case am Mac:** Bis 13:23 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, freier Desk unverändert, „Case schließen“. Dazu den Plan im Bild ansehen.
3. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Pad als eigener Platz (P11, im Editor sind Pads bisher nur gestrichelt zu sehen) · Stammplatz (P4, dasselbe kleine Bild an der Collection) · Anlegen im Projekt (P12) · Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen.
2. **Feierabend und Urlaub (Enrico 26.12. 12:19):** Cases aus einem Arbeits-Space ruhen schon im Feierabend, umgekehrt (private Cases auf der Arbeit ausblenden) und „Urlaub“ gibt es noch nicht.
3. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.

## Geändert in A535
- **„Plan bearbeiten“ (P2)** an jedem Case, im Cockpit „Collections“ und im Dialog „Cases & Spaces“: zehn Aufteilungen, Collections in die Slots ziehen (Maus, Finger, Stift), Trennlinien ziehen oder Pfeiltasten, daneben der gewählte Slot mit Stack, Nach vorn, Platz tauschen, Teilen, Main Stage und Entfernen. „Rückgängig“ Schritt für Schritt. Neu: `PlanEdit.tsx`, `planEdit.ts`, Aktion `casePlanSet`.
- **Tooltip eines Tabs** nennt nur noch Seite und Pfad (`tipUrl.ts`). Vorher stand dort die ganze Adresse, nach einer Anmeldung samt Code.
- **Lastenheft:** F-293 One Good.
- Nachgezogen: Hilfe und Erklär-Modus deutsch und englisch, Handbuch, Live-Projekt, Lehren 604 bis 609.

## Von Claude festgelegt, noch nicht bestätigt
- Ziehen in die Mitte eines belegten Slots tauscht, am Rand entsteht ein neuer Slot. Ein Stack entsteht nur über die Auswahl.
- Höchstens 12 Slots im Editor. Freie Slots werden nicht gespeichert.
- Eine Collection, die noch nicht zum Case gehört, wird beim Hineinlegen zugeordnet.
- Aus A534 und früher: siehe dort.

## Geprüft in A535
- A534 (`f4873fd`) online: Lauf 622, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** neu geladen, A534 läuft. Anfasser bei drei Portalen: ein Zug ändert alle drei. Dock: „KI & Assistenten“ weggelegt und zurückgeholt, gleicher Platz. Library: X rot, „Groß ansehen“ und „Öffnen“ orange, Knopf „Collection“ da. Danach alles auf den alten Stand gestellt.
- Alle 4052 Tests und beide Bauten laufen durch, neu `a535.test.ts` (17).
- Browserprüfungen ohne Fehler: `case_plan` (neu; hell, dunkel, englisch, Touch, Dialog), `case_karten`, `cases`, `collections`, `case_termin`, `case_zeit`, `anfasser`, `portalkopf`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Plan bearbeiten am Mac und auf dem echten iPad. Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.
- Anfasser im Notes & Docs Desk nur über die gemeinsame Rechnung (`junctions`), nicht im Browser.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A533 oder älter wirft Cases ohne Space beim Laden weg, deshalb alle Geräte neu laden.
- Pads schweben im Case über den Slots (P11). Case-Vorlagen kennen den Plan noch nicht.
- Übrige offene Punkte: siehe Übergaben A534 bis A520 und die dort genannten.
