# Übergabe V207 → V208 E-Sources

Stand: 30.11.2026 · Chat V207 · Nächster Chat: **V208 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V208 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V207“**, **„Gebaut V206“**, **F-38**, **F-148**, **F-232** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste bis V190 wie in `V189_…`/`V190_Uebergabe_E-Sources.md`, Doc V195 wie in `V195_…`, Doc V202 wie in `V202_…` – nur auf neue Kommentare prüfen, in V207 keine neuen). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V208 (Enrico fragen, sonst so):** weitere kleine ◐-Punkte (`grep "\\[◐" docs/Lastenheft/Lastenheft_E-Sources.md`), Funktion vor Design, Rangfolge ICB4 → MS Project/iTaskX/Trello → eigene Verbesserungen. Kandidaten: F-37 (je Domain gemerkt – Rest prüfen), F-189/F-200 Reste, F-104 Scrum (eher nach 04.12.), F-207 Anteil im Heimat-Desk als Doc nach 04.12. Ziel bis Do 03.12., Termin Fr 04.12., Testphase ab 07.12. (Gerätetests, `npm audit`, Prüfdateien F9 erst dann). Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll), nicht auf „Bericht“ klicken. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die kurzen Beschreibungen der Werkzeug-Aufrufe.** Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.

**Ordner/Test:** wie V192 (`$HOME/vt2` neu anlegen nach `V157_Uebergabe_E-Sources.md` Z. 11–17). Tests V207: **1070** grün (**68** `*.test.ts`). `npx tsc --noEmit -p .` sauber.

**Docs:** K14–V202 ohne neue Kommentare (V171, V181, V183, V184, V188: nur alte, beantwortete Fäden). In `docs/Arbeitspakete` liegen **57** Entscheidungs-PDFs (V207 ohne neues Doc).

**Browser-Hinweise V207 (zusätzlich zu V198–V206):**
- Die Räder drehen im eingebauten Browser mit emulierter Größe 1440 × 900 weder per Pfeiltaste noch per Klick (auch die alten, z. B. „Anzeigen“) – Werte für Tests direkt setzen (z. B. `localStorage` im Testschlüssel) oder Ansicht über Menüs wechseln.
- Alt-Kürzel (Alt+N, Alt+B) kommen nicht an. „Notizen & Dokumente“ und „Aufgaben“ über `Kopfleiste: n weitere` → Knopf → Menüeintrag („Neues Pad“, „Eisenhower-Matrix“ …).
- Fokus in Formularen nicht mit `requestAnimationFrame` setzen – bei verdecktem Browser läuft rAF nicht; direkt `focus()`.
- Library öffnen: `button /^Portal-Kopf/` → Menüeintrag „Library …“; Editor über „Diese Source speichern“.

## Technik V207

- **Vorschläge beim Speichern** `workspace/sourceSuggest.ts` (+ Test): `weakTitle`, `titleFromUrl` (über `pageTitle`), `suggestTitle`, `sameAddress`, `suggestSourceCategory` (über `suggestCategory`, nur bei „Ohne Kategorie“), `sourceSuggestions`. `BookmarkEditor`: Kasten `.bm-sug` unter der Adresse (Symbol `SiteIcon`, Titel, Kategorie mit Herkunft, „Alle übernehmen“, gleiche Adresse mit „Diese bearbeiten“ über Prop `onEditOther` → `PanelFrame`), `catRef`, Ansage `role=status`. Texte `SOURCE_SUGGEST_TEXT`.
- **Von selbst prüfen** `linkCheck.ts`: `CheckEvery`, `CHECK_DAYS`, `CheckMemo`, `EMPTY_MEMO`, `checkDue`, `parseMemo`, `memoAfter`, `memoKey(PROBE)` (`esource.linkCheck` bzw. `esource.linkCheck.test`), `readMemo`, `writeMemo`. `LinkCheck` Prop `all` (ganze Library), Rad „Von selbst prüfen“, Prüfung beim Öffnen wenn fällig, Zeile „Zuletzt geprüft am …“, gemerkt nur bei Prüfung aller Sources. CSS `.bm-reach` jetzt Flex mit Umbruch, `.bm-reach__auto`. Texte in `LINK_CHECK_TEXT` (`autoWheel`, `autoOff`, `autoWeek`, `autoMonth`, `autoHint`, `autoRan`, `last`).
- `gpm.test.ts`: F-38 jetzt `done`.
- Hilfe `linkCheck` erweitert, neu `sourceSuggest` (Symbol `starOn`), Handbuch Kap. 3 (und Zeile V207 in der Änderungsliste), `APP_VERSION = 'V207'`, Live-Projekt V207 (218 F-Punkte, 165 fertig, 21 teilweise, 28 offen).

## Was in V207 passiert ist

1. Docs K14–V202 ohne neue Kommentare; Tests 1064 grün.
2. F-38 komplett (✓): Vorschläge für Titel, Symbol und Kategorie beim Speichern, Hinweis auf gleiche Adresse, Erreichbarkeit regelmäßig von selbst. Im Browser (Testmodus) geprüft.
3. Accessibility: Durchgang auf versteckte Tab-Halte (Scroll-Felder ohne Bedienelement) in Source Desk mit Library, Cockpit, leerem Pad und Eisenhower-Pad – ohne Befund; selbst gescrollte Bereiche im Code geprüft (alle mit eigenen Bedienelementen). Tab-Weg im Eisenhower-Pad: 11 Halte, keiner ungewollt.
4. Lastenheft („Gebaut V207“, F-38 ✓), Handbuch, Hilfe, `APP_VERSION`, Live-Projekt V207.

## Offen

- **F-207 Anteil im Heimat-Desk:** Gestaltungsfrage → Entscheidungs-Doc nach dem 04.12. (Enrico fragen).
- Formeln: eigene Funktionen (LAMBDA) und Vorlagen in der Sammlung – später, Enrico fragen.
- Räder im eingebauten Browser per Skript nicht drehbar – nur Testumgebung; auf Geräten prüft Enrico ab 07.12.
- **Nach 04.12.:** iCloud-Ablage und Desktop-App – Entscheidungs-Doc dann.
- F-91, F-211, F-19: an F-81. F-198/F-199: später.
- **Löschen möglich:** `Projects/Claude outputs/docview_new.tsx` (V194), `v204-deck-01.png` (V204), `v205-report-s1-01.png` (V205).
- **Ab 07.12. (Enrico):** Gerätetests, `npm audit` (3 Meldungen), Prüfdateien (F9).

## Prüfliste für Enrico (zusätzlich zu V77–V206, ab 07.12.)

- **Source speichern – Vorschläge:** In einem Portal mit einer neuen Seite den Stern bzw. „Diese Source speichern“ → unter der Adresse Kasten „Vorschläge“: Symbol der Seite, Titel aus der Adresse (nur wenn der Titel leer ist oder nur die Adresse/den Seitennamen zeigt), Kategorie (nur bei „Ohne Kategorie“, mit Herkunft in Klammern). „Übernehmen“ einzeln, „Alle übernehmen“; Fokus steht danach im Feld. Eigener Titel → kein Titel-Vorschlag.
- **Gleiche Adresse:** Adresse einer vorhandenen Source eintippen → Hinweis „steht schon in der Library“ mit „Diese bearbeiten“ (öffnet die vorhandene).
- **Von selbst prüfen:** Library › Rad „Von selbst prüfen“ auf „Wöchentlich“ → Library schließen und wieder öffnen → Prüfung läuft von selbst („Von selbst geprüft.“); danach beim nächsten Öffnen „Zuletzt geprüft am …“ mit nicht erreichbaren Sources. Auf „Aus“ → keine Prüfung mehr von selbst. Schmales Portal: Knopf und Rad brechen sauber um.
- **Tastatur:** Tab durch Library, Cockpit und Pads → kein „leerer“ Halt.

## Commit-Text V207 (e-sources)

**Summary:** `V207: Vorschläge beim Speichern einer Source, Erreichbarkeit von selbst prüfen (F-38 komplett), Durchgang Tab-Reihenfolge`

**Description:**
```
- F-38: Beim Speichern/Bearbeiten einer Source Vorschläge direkt unter der Adresse – Symbol der Seite, Titel aus der Adresse, Kategorie (gelernt aus der Library bzw. bekannte Seite); Übernehmen einzeln oder alle, Fokus ins übernommene Feld
- Hinweis „Diese Adresse steht schon in der Library“ mit „Diese bearbeiten“
- Library: Rad „Von selbst prüfen“ (Aus · Wöchentlich · Monatlich) – prüft beim Öffnen alle Sources, wenn fällig; „Zuletzt geprüft am …“ mit den nicht erreichbaren Sources (gemerkt für diesen Browser, Testmodus eigener Schlüssel)
- Accessibility: Durchgang auf versteckte Tab-Halte in Source Desk, Library, Cockpit und Pads ohne Befund
- Hilfe („Source speichern: Vorschläge“, Erreichbarkeit erweitert), Handbuch Kap. 3, Lastenheft („Gebaut V207“, F-38 ✓), APP_VERSION V207, Live-Projekt V207
- Tests 1070 (68 Dateien, neu sourceSuggest.test.ts), Übergabe V207

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q74axhPsgYnA4y2v2W
```
