# A533 – Übergabe E-Sources (Cases als eigener Desk mit Plan)

Stand: 26.12.2026, 11:50 · Chat A533 · Nächster Chat: **A534 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A533** | am Mac einen Desk neu laden, die anderen folgen; iPhone, iPad und Windows beim nächsten Öffnen neu laden |
| Hülle der Desktop-App (Mac und Windows) | **1.6.6** | nichts, unverändert |
| ES-zen | **A533** | „Jetzt laden“ antippen, wenn es sich meldet; inhaltlich unverändert |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A534 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will nichts klicken, entscheiden oder bestätigen müssen. Zuerst diese Datei, dann Lastenheft **F-290** (Ende, „Schritt 1 gebaut A533“) und `web/es-zen/LIESMICH.md` (Lehren 434, 541, 551–597). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`): Steht A533 noch nicht im Commit, fehlt das cpo. Danach den Online-Lauf prüfen (build und deploy grün, `windows-freigeben` übersprungen), dann „Mit Enrico“ unten, danach **Schritt 2 der Cases: der Scrollbutton (P16)**. Vorher im Doc A531 nach neuen Kommentaren sehen (https://claude.ai/artifact/A7ApiD5DHtQDhPxSS8KJVx, `query` mit `under` und `afterSeq: 270`, bis A533 kam nichts dazu). Briefkasten und „ES-zen Austausch/2 Aus ES-zen“ nachsehen. **Kennwörter und Schlüssel tippt Claude nie ein.** Überflüssiges kommt nach `Projects/_to_delete/`.
>
> **Arbeitsumgebung:** In der Cloud: `git clone https://github.com/SchulzEnrico/e-sources.git`, `npm ci` in `web/`, bauen mit `npm run build && bash es-zen.sh`, Browserprüfungen mit `CHROME=1 python3 scripts/…`. `npx tsc -b` ändert `tsconfig.tsbuildinfo`, vor dem Übertragen zurücknehmen. Alle Tests brauchen rund 3,5 Minuten. Online-Lauf im eingebauten Browser ansehen. Zum Mac: Paket nach `_to_delete` legen und dort entpacken (Lehre 434).

## Mit Enrico, immer nur ein Schritt
1. **Mac:** nachsehen, ob A533 schon läuft (Cockpit „Collections“, am Case steht „Vom Desk übernehmen“). Sonst neu laden, vorher zweimal ansehen, ob er gerade etwas einträgt (Lehre 562). Zeigt sich noch die alte Fassung, nach einer Minute noch einmal (Lehre 593).
2. **Case am Mac:** Hat Enrico schon einen Case, ihn nur mit seinem Wissen aufrufen: eigener Desk, freier Desk unverändert, ⇄ oder Alt/⌥+K zurück, „Case schließen“. Die Seiten laden im Case neu, weil es eigene Portale sind.
3. **Dock:** Portal weglegen und zurückholen, es liegt wieder am alten Platz. Vorher ein Bild der Anordnung machen (Lehre 594).
4. **Library:** In der Vorschau ist das X rot, „Groß ansehen“ und „Öffnen“ sind orange.
5. **Begrüßung:** „Mehr …“ zeigt „Zuletzt geschlossen“, höchstens einmal am Tag. In A533 nicht nachgesehen.
6. **Windows erst in ein paar Tagen** (kein Zugriff), siehe Übergabe A530.

## Als Nächstes
1. **Cases (F-290), nächste Schritte:** Scrollbutton für Cases statt „Alle Projekte“ (P16: freier Desk, dann alle offenen Cases) · Editor im kleinen Bild (P2) · Pad als eigener Platz (P11, siehe „Grenzen“) · Cockpit Spaces, Cases mit Bild, Collections (P9) · Stammplatz (P4) · Anlegen im Projekt (P12) · Case in mehreren Spaces · Dock oder Scrollen nach rechts (P17) · Plan in Case-Vorlagen. Einstieg: `caseOpen.ts` (`openCase`, `closeCase`, `takePlan`), `casePlan.ts`, `caseDeskId.ts`, `pickCaseHere` in `App.tsx`, `CaseSets` in `Cases.tsx`. Für das Rad: `windowList`, `caseOfDesk`, `switchDesk`.
2. **Windows**, **nächste Hülle** und **GitHub-Ablauf:** unverändert, siehe Übergabe A530.
3. Kleine Punkte aus dem Lastenheft, Funktion vor Design, vorher im Code nachsehen (Lehren 536, 538, 542). In A533 keiner angefangen.

## Geändert in A533
- **Case als eigener Desk (F-290, P6):** „Aufrufen“ im Cockpit, in der Suche und unter „Passt jetzt“ öffnet den Desk `case-<Case>` mit eigenen Portalen und Pads. Der freie Desk bleibt unverändert. Ist der Case offen, heißt der Knopf „Zum Case“.
- **Plan am Case (P2, P7, P8):** „Vom Desk übernehmen“ mit „Rückgängig“ am Ort, „Plan entfernen“. Der Plan liegt am Case und damit im Abgleich.
- **„Case schließen“ (P16)** in der Kopfleiste statt „Alles ins Main Desk“. Unter „Desk wechseln“ stehen offene Cases in einer eigenen Gruppe.
- **Pads:** Dasselbe Sheet darf am freien Desk und in jedem Case liegen, sonst hätte ein Case dem freien Desk Pads weggenommen.
- **Dock (F-292):** Ein Portal kommt an seinen alten Platz in alter Größe zurück. Am Mac landete es vorher unten statt oben.
- **Vorschau in der Library (F-291, Enrico 11:26):** X rot, „Groß ansehen“ und „Öffnen“ orange, klein und groß gleich.
- Nachgezogen: Hilfe und Erklär-Modus deutsch und englisch, Handbuch, Lastenheft, Live-Projekt, Lehren 593 bis 597.

## Von Claude festgelegt, noch nicht bestätigt
- Ein Case ohne Plan öffnet gleich große Slots. Collections des Case, die nicht im Plan stehen, liegen im Dock.
- Am kleineren Bildschirm haben Main Stage und die ersten Slots in Lesereihenfolge Vorrang.
- „Vom Desk übernehmen“ ordnet fehlende Collections dem Case zu und nimmt keine weg.
- Ein Case ohne Collection und ohne Pad, der nur eine Gruppe hervorhebt, wirkt weiter auf dem gezeigten Desk.
- Aus A532 und früher: siehe dort.

## Geprüft in A533
- A532 (`fda5fe6`) online: Lauf 620, build und deploy grün, `windows-freigeben` übersprungen.
- **Mac, Desktop-App:** zweimal neu geladen, beim ersten Mal kam noch die alte Fassung. A532 läuft. Library in Orange und mit eingesenkten Feldern. Rad: von „Portale“ nach oben zur Library, ans Ende zu „Feedback“, davor „Layouts“. Die Mitte der Reihenfolge und Enricos Maus nicht einzeln geprüft. Dock: Weglegen und Zurückholen klappt, die Seite war sofort da. Enricos Anordnung danach von Hand zurückgebaut, die Höhe weicht um wenige Pixel ab.
- **Nicht am Mac geprüft:** Kategorie am Namen ziehen und „Zur Kategorie …“, um nichts in seiner Library zu verändern.
- Alle 4021 Tests und beide Bauten laufen durch, neu `a533.test.ts`.
- Browserprüfungen ohne Fehler: `cases` (neu, hell und dunkel), `vorschau`, `grenzen`, `collections`, `case_zeit`, `case_termin`, `kopfleiste_schmal`, `radar_tauschen`.
- „2 Aus ES-zen“ leer. Briefkasten im Projektordner weiter vom 17.12. Keine neuen Kommentare im Doc A531.

## Noch nicht geprüft
- Cases am Mac mit echten Seiten, dazu Pads im Case in der Oberfläche (bisher nur über Tests).
- Case in einem zweiten Fenster und mit zwei Geräten zugleich.
- `desk_ziehen_pruefen.py` und `pads_tabs_ziehen_pruefen.py`: In der Cloud fehlt das Paket Xlib.
- Übrige Punkte: siehe Übergaben A532, A531 und A530.

## Offene Entscheidungen von Enrico, nicht drängen
- Repo privat stellen. Private Vornamen aus alten Übergaben nehmen.

## Grenzen und Offen
- **Pads schweben im Case** wie auf jedem Desk über den Slots. P11 will Pads als eigenen Platz neben den Slots, dafür fehlt noch ein freigehaltener Platz im Baum der Anordnung.
- **Case-Vorlagen** legen ihre Portale weiter auf den gezeigten Desk und kennen den Plan noch nicht.
- Ein Gerät mit A532 oder älter kennt den Plan nicht und kann ihn beim Abgleich verlieren, bis es neu lädt.
- „Rückgängig“ für „Case schließen“ gibt es nicht. Erneut aufrufen stellt den Plan wieder her, nicht die letzten Verschiebungen.
- Übrige offene Punkte: siehe Übergaben A532 bis A520 und die dort genannten.
