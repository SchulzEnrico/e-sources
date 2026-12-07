# V333 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V333 · Nächster Chat: **V334 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V334 E-Sources**. Lies diese Übergabedatei, dann `V332_…`, `V331_…`, `V330_…`, `V329_…` (neue Arbeitsweise) und `V328_…` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (jetzt **38 Docs**: die 37 bisherigen plus **P-01 V333** `6611c7a4-743c-429e-b599-693f6711f85f`, Tab-Inhalt `79cde445-7cc9`, rev 30). Doc V272 (`a1559ad3-…`, Knoten `6b68f17f-6a96`): **216 Punkte, rev 139** – **Punkt 217 fehlt dort noch** (erste Aufgabe, `(V333) `, Kopf `.43` mit „ Neu in V333: …(Punkt 217).“ anhängen, `.281` „1–217“, Stand „(V333)“; Zeilen per `insert` `"as":"blocks"`, `side: "end"` auf `memxwjne4af.2224`, 4 Zellen).
>
> **Zuerst Baulauf prüfen (Lehre 71)** wie V332 (eingebauter Browser, `goto` + `innerText` + `JSON.parse`, höchstens alle 10 s – nie `tabs.create` mit der API-Adresse, das druckt die ganze Seite). Lauf zum V333-Commit muss `completed/success` sein. **Dann Briefkasten** (`lage.pruef`): online App „V333“, **217 von 217**. (V333-Beginn: Stand 15:41 UTC kam noch von App V332 mit 215 von 215 – vor dem Online-Bau 373 um 15:54 UTC; 216 war damit online noch nicht bestätigt.)
>
> **HAUPTAUFGABE V334 – Präsentation 18.12.2026 vorbereiten** (Doc **P-01 V333**, https://claude.ai/artifact/Dc2m24f7xemGyiur8tL83g, PDF `docs/Arbeitspakete/P-01_V333_Praesentation_Kundenfeedback_CRM.pdf`). **Entschieden 17:34** (Enrico: „Wir bauen das nach deinen Vorschlägen“) – alle Fragen P1–P14 wie vorgeschlagen; **17:26: kein QR-Code, kein Mitverfolgen auf Handys – alles auf Enricos Mac am Beamer** (C1). Uhrzeit am 18.12. noch offen (P1). Bauplan nach Zeitplan im Doc (abends neben der Weiterbildung):
> 1. **B1** Feedback am Kunden: Feld „Von“ (Person aus Cockpit „Personen“) an `Feedback`, Feld „Kunde“ an `Person`, an der Person „Ihre Rückmeldungen (n)“.
> 2. **B2** NPS 0–10 an der Meldung; NPS = %9–10 − %0–6, je Kunde und gesamt (Board, Person).
> 3. **B3** Zustand **„Zurückgemeldet“** (nach Erledigt/Verworfen) mit Antworttext + Datum; Kennzahl „offene Schleifen“. `FEEDBACK_STATES` in `feedback.ts` erweitern, Board-Spalte, Datei-Labels.
> 4. **B4** Themen: Meldungen hängen an Themen; Paarvergleich der Themen mit den Kernen aus `decisions.ts` (2·1·0), Rangfolge mit Pfeilen ↑↓; ein neues Thema braucht n−1 Vergleiche; Eisenhower als zweite Sicht.
> 5. **Kundenansicht „Feedback geben“** (große Schrift, nur Thema, 0–10, Text, Senden) und **Demo-Bereich „Beispiel-CRM“** mit eigenem Speicher, **nie im Abgleich** (wie `LOCAL_DEV`), Knopf „Demo zurücksetzen“; Beispieldaten aus Abschnitt D (9 Rückmeldungen, 6 Kunden, T1–T6, NPS +11 → 0 nach der Dozentin, T1 von Rang 5 auf 1), alles „Beispiel – fiktiv“.
> 6. Bis 14.12. fertig; dann **Folien** (6–7, Slides-Artefakt, Gestaltung wie E-Sources) und Ersatzfotos/Video; Proben 15.–17.12.
> Jeder Baustein mit Prüfpunkt, Hilfe/Handbuch, Barrierefreiheit (Tastatur), Meldungen am Ort ≤ 2 s.
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten **online** prüfen (Prüfpunkt 217; localhost gleicht nie ab). Enrico nach dem cpo bitten, auf Mac und iPad wie Punkt 217 zu prüfen; Befund kommt über Briefkasten/Kommentar. Prüfpunkte 212–217 online bestätigen lassen; Tagesboard Di 08.12. bestätigen; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V330–V332 (`tp.js` frisch kopieren). Liste jetzt **178** Dateien: erste Hälfte `head -89`, zweite `tail -n +90`. Prüfliste: neue Punkte hinter **217**. `v333.test.ts` prüft `slice(216, 217)`, Länge 217 und APP_VERSION „V333“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v332`). `gpm.test.ts` Z. 761 unverändert **242 / 246**. Das Ersatz-`vitest` kennt kein `.not.toHaveProperty` – `…toBeUndefined()` nehmen. Neue CSS nie per `opacity` blass machen (Test `zurueckgenommen`, V259).
>
> **Lehre 75:** Wer einen Stand im Reducer durch ein neues Objekt ersetzt, verliert alles, was an seiner Identität hängt (Knopf-/Regel-Lauf in `RUNS`, WeakMap) – neue Schritte im Reducer laufen durch `RR.carryRun`. **Lehre 76:** Ein Feld ohne eigenen Zeitstempel darf nicht die Zeit des Eintrags erben – sonst gewinnt beim Zusammenführen ein unverändertes Feld gegen ein echt geändertes. Neue Einträge tragen deshalb `c` (angelegt).

## Was in V333 geschah

1. **Baulauf** 373 (V332-Commit) grün; Briefkasten 15:41 UTC von App V332, 215 von 215, keine offenen Einträge (vor dem Online-Bau).
2. **Entscheidungs-Doc P-01 V333** „Präsentation Kundenfeedback im CRM mit E-Sources“ (Enrico: Präsentation am **18.12.**): Rahmen, A Aufbau (A2 „Ein Fall statt vieler Folien“ mit Minutenplan), B CRM-Ergänzungen B1–B5 mit Kreislauf-Bild, C Live-Teil (Dozentin als Kundin am Mac), D Beispieldaten (9 widersprüchliche Rückmeldungen), E QR (entfällt), Risiken, Fragen P1–P14, Zeitplan-Bild. Entschieden 17:26/17:34. PDF abgelegt.
3. **Doc V272:** Punkte 215–216 eingetragen, Kopf „Neu in V332“, „1–216“, rev 139.
4. **F-278 gebaut (Bauplan 1–4):** `workspace/merge.ts` (`stampChanges`, `mergeWorkspaces`, `parseSyncStamps`, `resolveAlt`), `Workspace.sync`, `Note.alt`, Laden in `storage.ts`/`notes.ts`, Teil „notes“ in `transferParts.ts`, Reducer stempelt nach jeder Bedienung (über `carryRun`), Aktion `noteAlt`; `useGistSync` führt bei Änderungen auf beiden Seiten zusammen und sendet (Rückgängig bleibt), Takt 5 s / 60 s, Geräte-Liste; Anzeige: Hinweis 2 s am Abgleich-Zeichen (`App.tsx`), „Geräte“ in `Sync.tsx`, „Andere Fassung“ in `NoteTab.tsx` (+ CSS `.note__alt`). Texte de/en in `terms`.
5. Prüfpunkt 217, APP_VERSION V333, `v333.test.ts` (19), `v332` auf „≥“; Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft F-278 ◐ + „Gebaut V333“, Live-Projekt V333 (246 F-Punkte: 197 fertig, 19 teilweise, 26 offen). **Tests 2121 grün, 0 rot (178 Dateien), `tsc` sauber.** Im Browser nicht geprüft (Abgleich läuft nur online).

## Prüfliste für Enrico

**217** Punkte. Neu: **217** (Abgleich führt zusammen statt zu ersetzen – nur mit zweitem Gerät online prüfbar).
