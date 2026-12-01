# Übergabe V244 → V245 E-Sources

Stand: 01.12.2026 · Chat V244 · Nächster Chat: **V245 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V245 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260**, **F-259**, **F-256**, **„Gebaut V244“**, **NF-04** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V243_Uebergabe_E-Sources.md` (Doc V218 zuerst per `export`, dann die 28 Docs per `query` ohne `payload` – Stand V244: neueste Kommentare vom 29.11., alle verarbeitet; V244 ohne neues Doc).
>
> **Erstes Paket V245 – Enricos neuer Wunsch F-260** (18:52): „Im Project Desk zwei unterschiedliche Projekte nebeneinander öffnen, um aus einem alten Projekt Inspirationen, gleiche Inhalte, Vorlagen usw. rüberzuziehen.“ Grundsatzfrage → **zuerst ein Claude Doc an der Seite** (Optionen mit Vor-/Nachteilen: geteilte Ansicht im Project Desk vs. zweites Pad vs. zweiter Slot; was sich ziehen lässt – Vorgänge, PSP-Zweige, Formularzeilen, Risiken, Dokumente, Vorlagen; kopieren oder verknüpfen; Ansicht je Seite; Projekt-Filter, Suche, Rückgängig; was später davon abhängt; Fragen mit Vorschlag und Spalte „Antwort Enrico“), PDF nach `docs/Arbeitspakete/`. Erst nach seiner Antwort ins Lastenheft und bauen.
>
> **Danach:** Erklär-Katalog (F-256) weiter – Gantt/PSP, Library, Cockpit (siehe unten). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17 (die zwei Befehle direkt ausführen). `run.sh` im Vordergrund mit `timeout 178`, `timeout_ms: 180000`; einzelne Dateien `TESTS="explain closex"`. Neue Erklär-Einträge: Generator wie V244 (Tupel `(id, sel, affects, help, tour, DE, EN)` je Eintrag; Einfügen nach der letzten Katalog-Zeile in `explain.ts` – zurzeit `{ id: 'dlgDone', …` –, Texte nach `dlgDone:` in terms.ts (4 Leerzeichen) und terms.en.ts (6 Leerzeichen)). **Im Browser prüfen** mit `explainFor` direkt in der Seite: `page.evaluate(async (S) => { const m = await import('/src/workspace/explain.ts'); … m.explainFor(el)?.entry.id … }, SELS)` – zeigt je Selektor, ob er nur sein Element trifft. **Löschen im Projektordner ist gesperrt**; eine versehentlich verdorbene Datei mit `git show HEAD:<pfad> > $HOME/x && cat $HOME/x > <pfad>` zurückholen (kein `git checkout`).
>
> **Browser:** wie V243 (`?test=voll&lang=de|en`, 1440 × 900, am Ende `setViewportSize(null)`). Rad „New – Inhalt“ springt beim Fokussieren gern auf „Note“: sicherer ist Klick aufs Rad, dann im Menü „‹ Zurück“ › „Task“ › „Neue To-do-Liste“ / „Eisenhower-Matrix“. Begrüßung erscheint nach jedem Neuladen.
>
> Sonst wie V243: Termin Fr 04.12.; F-116 (Doc V218) erst nach dem 04.12.; Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 nachziehen (zurzeit 224 / 228); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V244:** **1294** grün (**92** `*.test.ts`, neu `closex.test.ts`), `npx tsc --noEmit -p .` sauber.

## Was in V244 geschah

1. **Docs geprüft:** Doc V218 weiter ohne Antwort, übrige 27 Docs ohne neue Kommentare.
2. **Erklär-Katalog (F-256):** 71 neue Einträge DE + EN, Katalog jetzt **145**: Sheet-Kopf (`sh*` 3), To-do-Liste (`td*` 8), Eisenhower-Matrix (`mx*` 12), Kartenfenster (`cw*` 10), Notiz im Pad/Kartenfenster (`nt*` 23), Dialog „Design anpassen“ (`dg*` 13), Dialog-Fußleiste (`dlg*` 2). Zusatzklassen (nur Unterscheidung): `mcard__act--due|--delegate|--archive`, `matrix__take`, `note__opt--state|--reason|--imp|--urg|--start|--due|--time`, `note__discard`, `note__back`. `kbCard`/`kbCardDone` schließen `.mcard` aus. Im Browser: To-do, Matrix (Karten in allen vier Feldern), Kartenfenster mit Zustand „wartet“ und Fälligkeit – jeder Selektor trifft nur sein Element.
3. **F-259 Schließen-X oben links** (Enrico 18:47): × im Code als erstes Element des Kopfs – 14 Dialoge (`help__x`), Pad (Dock behält rechts „Einklappen“), Kartenfenster (SheetViews, FeedbackCard), Library-Schublade, Auswahl-Kästen (Overview, NotesCockpit), Inspektor, Uhr-Blatt; Dokument-Dialog per CSS (× links, Main-Stage-Knopf nach rechts). CSS: Polster von `pad__head`, `cardwin__head`, `drawer__head` gespiegelt, `cardwin__x` ohne `margin-left: auto`, `overview__pick-head` `flex-start`. Anfangsfokus aller Dialoge geprüft (setzen ihn selbst). Im Browser geprüft: Pad, Kartenfenster, Design anpassen. Test `closex.test.ts`.
4. **F-260** (Enrico 18:52) als offen ins Lastenheft – Doc in V245.
5. Zusatzsuche mehrzeiliger Text: keine neuen Funde. APP_VERSION V244, Handbuch Kap. 9 (Grundregel „Schließen oben links“) und 10, Lastenheft F-259, F-260, „Gebaut V244“, Live-Projekt V244 (228 F-Punkte, 179 fertig, 18 teilweise, 27 offen), `gpm.test.ts` 224.

## Für den Katalog vorbereitet: Gantt (Klassen am lebenden Element, Beispielprojekt)

Abschnitt `section.pj__gantt`; Rad Zeitachse `.pj__gantt .layouts__label.pj__wheel .mwheel`; Häkchen kritischer Pfad/Basisplan `label.pc__check` (zwei – Zusatzklasse nötig); `button.fbq__save` (Basisplan ersetzen), `.gt__basebox .help__run` (Basisplan löschen); `p.gt__sum`, `span.pj__crit-tag`, `p.gt__phaselist`; Tabelle `table.gt__table` mit `th.gt__nameth`, `span.gt__split` (Spaltenbreite), `button.pj__twist`, `button.gt__name`, `td.gt__preds`, `span.pj__ms`; Diagramm `div.gt__chart` mit `gt__months`, `gt__phases`/`gt__phase`, `gt__sumbar`, `gt__bar`, `gt__basebar`, `gt__ms`, `gt__basems`, `gt__due`, `gt__today`; Legende `p.gt__legend`; Bearbeiten `fieldset.pc__set` mit `div.pj__timing`. PSP, Library und Cockpit noch nicht gelesen.

## Offen

- **V245:** Doc F-260, dann Katalog Gantt/PSP, Library, Cockpit.
- **Frage an Enrico (aus V243):** Spruch „Bereit, wenn du es bist.“ – Original auf „Ready when you are.“ ändern? Nur mit seinem Ja.
- Weitere × rechts, bewusst gelassen (keine Fenster): Chips, Tags, Erinnerungen, Meldungen (`sheet__msgx`), Tabs, Begrüßung in der Ecke, Feld-Medien. Falls Enrico sie auch links will: nachfragen.
- Nach dem 04.12. / ab 07.12. wie V243.

## Prüfliste für Enrico (zusätzlich zu V77–V243, ab 07.12.)

- **× oben links:** Pad, Kartenfenster (Aufgabe in To-do, Kanban, Matrix öffnen), Hilfe, Design anpassen, Profil, Farben, Layouts, Cases, Zuletzt geschlossen, Lesezeichen importieren, Sortierhilfe, Abgleich, Slotmaschine, Library-Schublade, Uhr (Timer/Kalender), Inspektor, Dokument öffnen. Mit Tab: × ist das erste Element im Kopf; Esc schließt wie bisher. Dock: rechts bleibt „Einklappen“.
- **Erklär-Modus** (Zahnrad › Touren › Erklären durch Anklicken): in To-do-Liste (Filter, Räder, neue Aufgabe, Haken, Titel, Erledigte), Eisenhower-Matrix (Felder, Leiste, Karte, Termin, Delegieren, Archivieren, Mülleimer, „Aus To-do-Liste übernehmen“), Kartenfenster und Notiz (alle Felder der Leiste, Erinnerung, Zuständig, Aufwand, Projekt, Quellen, Formatieren, Speichern/Verwerfen/Schließen), Design anpassen (alle Räder, Eigene Farbe, Sprache, Zurücksetzen, Fertig) – auf Deutsch und English.

## Commit-Text V244 (e-sources)

**Summary:** `V244: Schließen-X oben links in allen Fenstern (F-259), Erklär-Katalog für Sheets, To-do, Eisenhower, Kartenfenster, Notiz und Design`

**Description:**
```
- F-259 (Enrico): Schließen-X oben links wie in den Slots – 14 Dialoge, Pad (Dock behält „Einklappen“ rechts), Kartenfenster, Library-Schublade, Auswahl-Kästen, Inspektor, Uhr-Blatt, Dokument-Dialog; X ist im Code das erste Element des Kopfs (Tab-Reihenfolge stimmt), Test closex.test.ts
- Erklär-Modus (F-256): 71 neue Einträge DE und EN – Sheet-Kopf, To-do-Liste, Eisenhower-Matrix, Kartenfenster, Notiz, Dialog „Design anpassen“, Fußleiste; Katalog jetzt 145
- Zusatzklassen nur zum Unterscheiden (Matrix-Knöpfe, Notiz-Leiste, Notiz-Aktionen), Aussehen unverändert
- F-260 (Enrico): zwei Projekte nebeneinander im Project Desk – als offen aufgenommen, Entscheidungs-Doc in V245
- Docs geprüft (V218 ohne Antwort, keine neuen Kommentare); Zusatzsuche mehrzeiliger Text ohne neue Funde
- Tests: 1294 grün (92 Dateien), tsc sauber
- Handbuch Kap. 9 und 10, Lastenheft F-259, F-260 und „Gebaut V244“, APP_VERSION V244, Live-Projekt V244, Übergabe V244

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4td83UQukvymvyJaL
```
