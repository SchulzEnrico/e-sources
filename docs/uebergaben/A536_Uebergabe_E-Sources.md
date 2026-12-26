# A536 – Übergabe E-Sources (Pads mit eigenem Platz im Case)

Stand: 26.12.2026 · Chat A536 · Nächster Chat: **A537 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A536** | neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A536** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A537 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A536“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–613). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A536 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (624 erwartet; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Stammplatz einer Collection (P4)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A536 kam nichts dazu). **One Good:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ liegt jetzt unter `Desktop/privat/Heilen und Wachsen`, seit dem 17.12. leer), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Online-Lauf im eingebauten Browser ansehen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft und Hilfe immer kürzen (Lehre 612).

## One Good (F-293), nur vorgemerkt
- Eigene App in eigenem Chat, Ordner `~/Projects/one-good`. **Dort ändert der E-Sources-Chat nichts.** Gebaut wird erst, wenn Enrico sagt **„One Good ist online“**. Am 26.12. war es noch nicht online.
- **Austausch:** Fragen zu One Good gehen an den One-Good-Chat, nicht an Enrico. E-Sources schreibt nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`, die Antworten stehen in `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md`.
- **OG-1 ist beantwortet:** One Good läuft wie ES-zen als eigene App im Speicher von E-Sources, nicht in dem der Portale. Alle Vorgaben (Rechte, Breite, QR-Links, Speichernamen) stehen in F-293. Vermutlich braucht es eine neue Hülle.
- **E-1** (leert E-Sources den gemeinsamen Speicher?) ist beantwortet: nein.

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A536 schon läuft (Zahnrad, oberste Zeile). Sonst Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562).
2. **Case am Mac:** Am 26.12. um 14:37 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Stammplatz (P4, dasselbe kleine Bild an der Karte einer Collection; ohne Angabe gilt wie heute der letzte Slot, beim Aufrufen eines Case gilt sein Plan, P5) · Anlegen im Projekt (P12) · Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen.
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A536
- **Pads mit eigenem Platz (P11):** im Plan anlegen, ziehen, tauschen, teilen, schweben lassen, mehrere Reiter, neue Sheets mit dem Namen des Case. Auf dem Desk des Case liegen Slots und Pads nebeneinander, mit gemeinsamen Anfassern, Ziehen am Kopf, Alt + Pfeil, „Platz wählen …“ und „Fester Platz“ im ⋮.
- Technik: `CasePad.slot`, `Arrangement.pads`, `View.pads`, `tilePad`/`untilePad`/`tiledPlace` in `workspace.ts`, Aktion `padTile`, `casePlanSet` mit `make` und `drop`. `padLayer` ist in `App.tsx` jetzt eine Funktion (Lehre 611).
- Karte im Cockpit zeigt feste Pads mit Symbol. Hilfe und Erklär-Modus deutsch und englisch, Handbuch, Live-Projekt, Lehren 610 bis 613, F-293 ergänzt.

## Von Claude festgelegt, noch nicht bestätigt
- Feste Plätze nur auf dem Desk eines Case, der freie Desk bleibt unverändert.
- Pad und Collections teilen sich nie einen Platz, ein Pad ist nie Main Stage. Neben Pads bleibt immer mindestens ein Slot.
- „Pads ausblenden“ gilt nur für schwebende Pads. In Solo und Split View ruhen feste Pads.
- Ein neues, noch leeres Sheet verschwindet beim „Rückgängig“ wieder.
- Aus A535 und früher: siehe dort.

## Geprüft in A536
- A535 (`f31df78`) online: Lauf 623, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** neu geladen, Version A535 im Zahnrad. Cockpit „Collections“ angesehen, noch kein Case. Danach alles auf den alten Stand gestellt.
- Alle 4072 Tests und beide Bauten laufen durch, neu `a536.test.ts` (20).
- Browserprüfungen ohne Fehler: `case_pads` (neu; hell, dunkel, englisch schmal, Touch), `case_plan`, `case_karten`, `cases`, `collections`, `anfasser`, `pad_lageplan`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Pads mit eigenem Platz am Mac und auf dem echten iPad. Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.
- `pads_tabs_ziehen_pruefen.py` lief nicht, in der Cloud fehlt dafür `Xlib`.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A535 oder älter zeigt feste Pads schwebend an derselben Stelle. Bearbeitet es den Plan, geht der feste Platz verloren. Deshalb alle Geräte neu laden.
- Ruht ein Pad im Feierabend, während sein Case offen ist, bleibt sein Platz leer.
- Case-Vorlagen kennen den Plan noch nicht.
- Übrige offene Punkte: siehe Übergaben A535 bis A520 und die dort genannten.
