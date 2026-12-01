# Übergabe V251 → V252 E-Sources

Stand: 01.12.2026 · Chat V251 · Nächster Chat: **V252 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V252 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-260** (Stand V251), **F-116** (entschieden V251), **„Gebaut V251“**, **F-256** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V249_Uebergabe_E-Sources.md` (30 Docs per `query` ohne `payload`; Doc V218 ist jetzt beantwortet – nur noch auf neue Kommentare achten). Stand V251: neueste Kommentare vom 29.11., alle verarbeitet.
>
> **Zuerst Enricos Rückmeldung** einarbeiten, falls er welche schreibt (Termin Fr 04.12.). Grundsatz: **jede Korrektur als allgemeine Regel**, nie für eine einzelne Ansicht; **Lesbarkeit prüfen** (≥ 4,5 : 1 hell und dunkel, Skripte wie V249).
>
> **Dann F-260 Schritt 4 Rest:** Gantt bei „Koppeln“ mit gleicher Zeitachse ab Projektstart; blasse Leerzeile „nur in „…““ an der passenden Stelle im PSP/Gantt (heute Sammelzeile `pj2__only` über der Seite); Vergleich auch in Kanban, Risiken, Änderungen, Entscheidungen (Regel `cmpAttrs` aus `ProjectCopyBridge.tsx`, Kontext `CompareCtx`); „≠“ im Browser an einem geänderten Vorgang prüfen. Danach **Schritt 5** Hilfe, Erklär-Katalog (F-256), Tour für Rad „Seiten“, „Vergleich“, „Koppeln“, „Vergleichen & Kopieren“, Übernehmen; Englisch (`terms.en.ts`) für die neuen Texte in `PROJECT_SPLIT_TEXT`. **Nicht nach einem neuen Wunsch fragen.**
>
> **F-116 (Feierabend-Schalter, Case-Vorlagen)** ist entschieden (Option B, V1 + V2, FS1–FS11 wie Vorschlag) – gebaut wird **nach dem 04.12.** in der Reihenfolge des Lastenhefts (Datenmodell → Ausblenden überall → Vorlagen).
>
> **Werkzeuge (VM, nach jedem Chat neu):** Test-Gerüst `$HOME/vt2` wie `V157_Uebergabe_E-Sources.md` Z. 11–17; `run.sh` mit `timeout 178`, `timeout_ms: 180000`. **Löschen im Projektordner ist gesperrt.**
>
> **Browser:** `http://localhost:2910/?test=voll&lang=de`, 1440 × 900. Ansichten **vor** dem Neuladen über `localStorage` setzen (`esource.projectView.v1`, `es.projectSplit` mit `mode`, `view`, `cmp`, `link`); ⇄ tauscht auch die Ansichten. Bearbeitbares zweites Projekt: Steckbrief → „Neues Projekt aus …“ (z. B. „CG neu“ aus ColorGentlemen), dann Rad „Projekt der zweiten Seite“ per Fokus + Pfeiltaste (500 ms warten). Rad „Ansicht“ per Pfeiltaste braucht ~1,8 s, bis es greift. Am Ende `setViewportSize(null)` und beide Schlüssel entfernen.
>
> Sonst wie V250: Funktion vor Design; Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit 230 / 234); Handbuch mitführen; am Ende Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V251:** **1327** grün (**98** `*.test.ts`, neu `projectCopyMore.test.ts` mit 7 Fällen), `npx tsc --noEmit -p .` sauber.

## Was in V251 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare. **Enrico 22:15 „Entscheidungs-Docs: 30: Bauen wir nach deinen Vorschlägen“** = Antwort auf das einzige offene Doc V218: Spalte „Antwort Enrico“ FS1–FS11 mit „✓ Vorschlag“ gefüllt, Absatz „Entschieden 01.12.2026, 22:15“, PDF `docs/Arbeitspakete/V218_Feierabend_Vorlagen.pdf` erneuert, **F-116 entschieden** im Lastenheft.
2. **F-260 Schritt 3 fertig:** `projectCopyMore.ts` (Kanban-Aufbau, Layout/Kalender, Einsatz, Dokument-Verknüpfung, `shiftProject`), neue Arten in `CopyPayload`, Rückgängig auch für Sheets; Knöpfe in Kanban, Layout, Kalender (Verwaltung), Ressourcen (⇄ je Person); Dokumente auf einen Vorgang der anderen Seite ziehen; **„⧉ Neues Projekt aus …“** im Steckbrief mit Name/Start am Ort; „nichts zu übernehmen“ nennt den Grund je Art.
3. **F-260 Schritt 4 Teil 1:** Rad „Vergleich“ (Aus · Gleiches · Unterschiede) und „Koppeln“ neben „Seiten“; „=“/„≠“/„◌“ mit Leiste, Tooltip und Bildschirmleser-Text im PSP, Gantt und in Formularen; Zeile „n Vorgänge nur in …“; Koppeln = gleiche Ansicht + Gleichlauf beim Scrollen. Im Browser geprüft (siehe Lastenheft F-260 Stand V251).
4. APP_VERSION V251, Handbuch Kap. 7 + Änderungsverzeichnis, Lastenheft F-260/F-116, „Gebaut V251“, Live-Projekt V251 (234 F-Punkte, 185 fertig, 19 teilweise, 26 offen).

## Offen

- **V252:** F-260 Schritt 4 Rest und Schritt 5 (siehe Startanweisung); Dokument „Als Kopie“ im ⋮ (Inhalt im Gerätespeicher).
- **Beobachtungen:** Nach „Rückgängig“ bei „Neues Projekt aus …“ springt die erste Seite auf das erste Projekt der Liste statt zurück auf die Quelle. „Formular übernehmen“ landet bei schmalem Formularkopf im Überlauf-Menü (≡). Aus V249: schmale Seiten – „Inhalt“ je Seite verschieden auf-/zugeklappt; Frage Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“ nur mit Enricos Ja.
- **Nach dem 04.12.:** F-116 bauen (3 Schritte).

## Prüfliste für Enrico (zusätzlich zu V77–V250, ab 07.12.)

- **Neues Projekt aus …:** im Steckbrief „⧉ Neues Projekt aus …“ – Name und Start ändern, „Anlegen“; neues Projekt ist geplant, ohne Ist-Werte, Termine ab neuem Start; „Rückgängig“ über dem Steckbrief; Escape schließt die Eingabe.
- **Übernehmen:** Kanban „⇄ Kanban-Aufbau übernehmen“ (mit und ohne Board drüben); Layout „⇄ Layout übernehmen“; Verwaltung „⇄ Kalender übernehmen“; Ressourcen ⇄ bei einer Person; ein Dokument aus dem Kartenfenster auf einen Vorgang der anderen Seite ziehen.
- **Vergleichen:** Rad „Vergleich“ auf „Gleiches“ und „Unterschiede“ – „=“, „≠“ (Tooltip mit Werten der anderen Seite), „◌ nur in …“ im PSP, Gantt, Formularen; „Koppeln“: Ansicht wechseln und scrollen – die andere Seite folgt.
