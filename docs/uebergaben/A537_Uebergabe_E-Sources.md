# A537 – Übergabe E-Sources (Stammplatz einer Collection)

Stand: 26.12.2026 · Chat A537 · Nächster Chat: **A538 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A537** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A537** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A538 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A537“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–617). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A537 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (625 erwartet; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Case im Projekt anlegen (P12)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A537 kam nichts dazu). **One Good:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`, seit dem 17.12. leer), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Online-Lauf im eingebauten Browser ansehen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft und Hilfe immer kürzen (Lehre 612).

## One Good (F-293), nur vorgemerkt
- **Neu am 26.12. um 15:46:** Der One-Good-Chat schreibt in seiner Datei, One Good sei **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den One-Good-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- OG-1 und E-1 sind beantwortet. In der Datei von One Good steht E-1 noch als offen, die Antwort liegt seit A536 in unserer Datei. Alle Vorgaben stehen in F-293. Vermutlich braucht es eine neue Hülle.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A537 schon läuft (Zahnrad, oberste Zeile). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Stammplatz am Mac:** Cockpit „Collections“, an einer Karte „Stammplatz …“ ansehen. Nichts an Enricos Collections verstellen, sonst mit „Rückgängig“ zurück.
3. **Case am Mac:** Am 26.12. um 16:14 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Anlegen im Projekt (P12, dort auch „Aufrufen“, bearbeitet wird in „Collections“) · Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen.
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A537
- **„Stammplatz …“ (P4)** an jeder Karte im Cockpit „Collections“: neun Aufteilungen, Platz anklicken, Trennlinien, „Jetzigen Platz nehmen“, „Kein Stammplatz“, „Rückgängig“. Die Karte zeigt ihn mit kleinem Bild und Text.
- **Aufrufen (P5):** passender Slot, sonst ein neuer genau dort, sonst der nächste Slot, sonst Dock. Im Case gilt der Plan, ohne Plan gelten die Stammplätze.
- Technik: `PortalSet.home`, `homePlace.ts`, `HomeEdit.tsx`, `PlanLines.tsx` (Trennlinien, auch für `PlanEdit.tsx`), Bearbeitung `{ k: 'home' }` in `portalSets.ts`, `evenTree` und `draftOf` kennen Stammplätze.
- Hilfe und Erklär-Modus deutsch und englisch, Handbuch, Live-Projekt, Lehren 614 bis 617.

## Von Claude festgelegt, noch nicht bestätigt
- Der Stammplatz geht vor dem letzten Slot. „In Slot …“ gilt nur für dieses eine Mal.
- Liegt dort schon ein Portal, kommt die Collection davor in denselben Stack, höchstens 5.
- Eine schon offene Collection bleibt liegen, wo sie ist. Der ganze Desk ist kein Stammplatz.
- Aus A536 und früher: siehe dort.

## Geprüft in A537
- A536 (`be252b3`) online: Lauf 624, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** A536 läuft, Enrico hat selbst neu geladen. Cockpit „Collections“ angesehen, noch kein Case. Danach alles auf den alten Stand gestellt.
- Alle 4093 Tests und beide Bauten laufen durch, neu `a537.test.ts` (21).
- Browserprüfungen ohne Fehler: `stammplatz` (neu; hell, dunkel, englisch schmal, Touch), `case_plan`, `case_pads`, `case_karten`, `cases`, `collections`, `anfasser`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Stammplatz am Mac und auf dem echten iPad. Pads mit eigenem Platz und Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A536 oder älter kennt den Stammplatz nicht und kann ihn beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Ein Gerät mit A535 oder älter zeigt feste Pads schwebend. Ruht ein Pad im Feierabend, während sein Case offen ist, bleibt sein Platz leer.
- Case-Vorlagen kennen weder Plan noch Stammplatz.
- Übrige offene Punkte: siehe Übergaben A536 bis A520 und die dort genannten.
