# A541 – Übergabe E-Sources (Desk nach rechts scrollen)

Stand: 26.12.2026 · Chat A541 · Nächster Chat: **A542 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A541** | neu laden, auf allen Geräten |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A541** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A542 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Gebaut A541“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–633). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A541 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (629 erwartet, dauert rund vier Minuten; build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach „Als Nächstes“. Im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `container: {"kind":"project","id":"<der Link>"}`, `under: {"object":"file","id":"8ed06b3f-1c93"}` und `afterSeq: 270`, in A541 kam nichts dazu). **OneGood:** `~/Projects/one-good/docs/Austausch/One-Good_an_E-Sources.md` lesen. „2 Aus ES-zen“ nachsehen (Ordner „ES-zen Austausch“ unter `Desktop/privat/Heilen und Wachsen`), Briefkasten im Projektordner ebenso. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. Typen mit `npx tsc --noEmit -p .`. Alle Tests dauern rund fünf Minuten, vorher `python3 tools/live_project.py <Chat> <Datum>`, sonst schlägt der Versionstest an. Online-Lauf im eingebauten Browser: zuerst `browser.tabs.create("https://example.com")` (ohne Adresse geht es nicht, solange der Browser zu ist), dann `goto` zur Liste der Läufe, nur Status und Jobs lesen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehren 434 und 609). Treffer in Lastenheft, Hilfe und `terms.ts` immer kürzen (Lehre 612).

## OneGood (F-293), nur vorgemerkt
- Der OneGood-Chat schreibt, OneGood sei **online** (https://schulzenrico.github.io/one-good/). **Enrico selbst hat es noch nicht gesagt.** Gebaut wird erst auf seine Worte „One Good ist online“.
- In `~/Projects/one-good` ändert der E-Sources-Chat nichts. Fragen gehen an den OneGood-Chat, nicht an Enrico, und stehen nur in `~/Projects/Claude outputs/One Good Austausch/E-Sources_an_One-Good.md`.
- Keine Frage offen. Für den Bau vormerken: `allow="camera; clipboard-read; clipboard-write; web-share; screen-wake-lock"`, den Teil hinter `#` nie speichern, kürzen oder protokollieren, Hilfe direkt über `#hilfe`.
- In A541 kam nichts Neues dazu (letzter Eintrag OG05, 0.5.0).

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A541 schon läuft (Zahnrad, oberste Zeile). Sonst in der Menüleiste Darstellung › Neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt oder eine Bestätigung offen hat (Lehren 562 und 617).
2. **Case am Mac:** Am 26.12. um 18:58 gab es noch keinen. Hat Enrico einen angelegt, ihn nur mit seinem Wissen aufrufen: eigener Desk, Rad „Case“ oben links, „Case schließen“, dazu „Plan bearbeiten“ und ein Pad mit eigenem Platz.
3. **Scrollen am Mac:** nur ansehen, die Einstellung bleibt auf Dock, bis Enrico sie selbst umstellt. Zurzeit hat er drei Slots und nichts im Dock.
4. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290):** Alle Fragen P1 bis P17 sind gebaut. Offen ist nur die Prüfung mit echten Cases.
2. **Feierabend und Urlaub**, **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergaben A535 und A530.

## Geändert in A541
- **Portale ohne freien Slot liegen im Dock oder rechts neben dem Desk.** Einmal für alles: Zahnrad › „Portale & Leistung“ › „Portale ohne freien Slot“, dasselbe im Cockpit „Regeln“. Je Case: „Plan bearbeiten“ › „Ohne freien Slot“. Ab Werk gilt das Dock, für Enrico ändert sich also nichts, bis er es umstellt.
- **Die Main Stage bleibt beim Scrollen stehen**, Slots und Pads laufen dahinter durch.
- Die Leiste am rechten Rand heißt dann „Rechts“, mit zwei Pfeilen. Klick auf einen Namen scrollt hin, ⋮ hat „Auf den Desk holen“ und „Nach rechts legen“.
- Case-Vorlagen nehmen die Wahl des Case mit.
- Technik: `deskScroll.ts`, `Case.over`, Schalter `overflow`, Aktion `portalUndock`. Gespeichert bleibt alles in `Arrangement.dock`.
- Hilfe deutsch und englisch, Handbuch, Live-Projekt, Lehren 630 bis 633.

## Von Claude festgelegt, noch nicht bestätigt
- Portale rechts sind so hoch wie der freie Streifen neben der Main Stage. Füllt sie den ganzen Desk, läuft sie mit.
- Auch schwebende Pads laufen mit. Größen ändern sich nur ganz links.
- Was angeklickt, gesucht oder aufgerufen wird, wird angescrollt statt getauscht.
- Die Fokusanzeige zählt Portale rechts nicht, wie im Dock.
- Füllt eine hervorgehobene Gruppe den Desk, gilt solange das Dock. Pads ohne Platz bleiben im Dock der Pads.
- Aus A540 und früher: siehe dort.

## Geprüft in A541
- A540 (`abe2e84`) online: Lauf 628, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac:** lief mit A539, mehrmals angesehen, nichts offen, neu geladen, A540 läuft. Noch kein Case, im Cockpit nur nachgesehen, nichts angelegt.
- Alle 4149 Tests und beide Bauten laufen durch, neu `a541.test.ts` (12).
- Browserprüfungen ohne Fehler: `desk_scrollen` (neu; dunkel, hell, englisch schmal, Touch, Main Stage links und rechts, schwebendes und festes Pad, Zahnrad), `grenzen`, `case_pads`, `kopfleiste_schmal`.
- „2 Aus ES-zen“ leer. Briefkasten weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Scrollen am Mac mit echten Seiten (dort liegen Seiten als `webview`) und auf dem echten iPad.
- `stage_ziehen` läuft in der Cloud nur mit `xvfb-run -a` und meldet dort „Tab aus Desk 2 auf die Main Stage“ als Fehler, mit A540 genauso. Vermutlich liegt es an den zwei Fenstern ohne Fensterverwaltung, am Mac nachsehen.
- Case-Vorlagen und „Space …“ am Mac und auf dem echten iPad. Stammplatz beim Aufrufen am Mac. Pads mit eigenem Platz und Cases am Mac mit echten Seiten, Case in einem zweiten Fenster.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- Ein Gerät mit A540 oder älter kennt die Einstellung nicht, zeigt weiter das Dock und kann die Wahl eines Case beim Abgleich verlieren. Deshalb alle Geräte neu laden.
- Ziehen auf ein Portal rechts geht nicht, dafür „Auf den Desk holen“.
- Wie weit ein Desk gescrollt ist, gilt bis zum Neuladen.
- Übrige offene Punkte: siehe Übergaben A540 bis A520 und die dort genannten.
