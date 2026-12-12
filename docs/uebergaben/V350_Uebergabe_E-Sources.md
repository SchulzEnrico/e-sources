# V350 – Übergabe E-Sources (nachgetragen in V351)

Stand: 12.12.2026 ~12:05 · Chat V350 · nachgetragen am 12.12. ~12:10 in **V351** aus Enricos Startnachricht · Nächster Chat: **V351 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V351 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`, R10), offene Einträge „an V“/„an alle“ in `03_Austausch.md` (besonders V350 11:50 BESCHLUSS + Meldung an P und 12:05), `04_Status_Anwendung.md`, dann diese Datei, `V349_…`, `V348_…` (Werkzeug Ersatzfotos) und `V346_…` (Dauerregeln).
>
> **Zuerst Lauf 411 prüfen** (Commit `08e8fcd` „V350: Test ohne node:fs-Import“, `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`). Abfrage im Cloud-Arbeitsbereich: `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3` (vorher `add_repo` mit `access: push`).
> Danach: Rückmeldungen von P zur Online-Prüfung umsetzen (nur `web/praesentation/`, bis So 13.12.). Dann mit Enrico den Verdacht „altes Fenster“ in der Haupt-App klären (Lehre 99).

## Was in V350 geschah (nur `web/praesentation/` + Tests)

1. **Neues Schema der Präsentation (BESCHLUSS Enrico 12.12. 09:50–11:43, Austausch 11:50):**
   - **Offene Schleife** = Fall nicht abgeschlossen: keine Antwort an den Geber **oder** Nachbefragung offen. Schließt sich erst mit der Nachbefragung; Förderer (9–10) brauchen keine.
   - **Wirkungsprüfung**: 9–10 bestätigt · 7–8 verbessert · 0–6 neue Runde. Fälle „Thema.Fall · Runde“ (Frau K. = T6.3 · Runde 1).
   - **T6 = Einfacher, T1 = Outlook-Kalender** (Nummern getauscht).
   - **Ampel**: NPS ≤ 0 rot · +1…+19 gelb · ≥ +20 grün; Schleifen 0–3 grün · 4–8 gelb · ≥ 9 rot (Skala unter den Kacheln).
   - Code: `crm.ts` `openLoops` / `waitingLoops` / `checkOf` / `caseLabel` / `groupTurn` / `npsTone` / `loopTone`. Scoring zählt **Fälle (je Person)**.
   - **Ablauf:** NPS +11 / Schleifen 8 → Frau K. 3 → NPS 0 / Schleifen 9 → „Umsetzen“ in der Eisenhower-Matrix (Feld Sofort) → „Zurückmelden“ an alle → Schleifen 6 → „Feedback geben“ → 9 + Nachbefragungen aller → NPS +70 / Schleifen 0. Paarvergleich optional.
2. **Altes Fenster (Lehre 99) in der Präsentation gelöst:** eigener Speicher `esource.praes.crm.v2` + Bau-Kennung `_b` je Stand (`storage.ts` `fromThisBuild` / `stampBuild`, `useWorkspace` `onStorage`); fremde Fassungen werden nie übernommen. **Neuladen = Ausgangsstand** (`loadDemo`). Ursache: unsichtbar weiterlaufende Präsentations-Dokumente anderer Chats im eingebauten Browser.
3. **27 Ersatzfotos** in `07_Praesentationen/M01_CRM_Referat_Kundenfeedback/Unterlagen_aus_Anwendungs-Chat/Ersatzfotos/`. Werkzeug: esbuild-Bau im Cloud-Arbeitsbereich aus `Claude outputs/v350/praes_src.tgz` + `v349/mods.tgz`, Playwright 1280 × 720 × 2, `de-DE`, dunkel.
4. **Lauf 410 rot:** `v350.test.ts` importierte `node:fs` statisch → `tsc --noEmit` im Bauen scheiterte. Behoben mit dynamischem Import wie `v338.test.ts` (Commit `08e8fcd`, Lauf 411).
   - **Lehre 100:** Tests nie mit statischem `node:`-Import. Vor jedem cpo zusätzlich `tsc --noEmit` im Ordner `web` laufen lassen.
5. **Testreihe grün (191 Dateien).** Aufruf wie V349; `vt2` muss neu installiert werden: `vitest@3` + `@rollup/rollup-linux-arm64-gnu`.
6. Austausch: BESCHLUSS 11:50 an alle, Meldung 11:50 an P (alle Zahlen), Nachtrag 12:05 an P (Lauf 410 rot). `04_Status_Anwendung.md` neu (11:50).

## Offen
- Lauf 411 prüfen.
- Rückmeldungen von P zur Online-Prüfung umsetzen (nur `web/praesentation/`, bis So 13.12.).
- Verdacht „altes Fenster“ in der Haupt-App mit Enrico klären (Lehre 99 – vermutlich dieselbe Ursache: alte Seiten im eingebauten Browser). Haupt-App nur mit seinem Auftrag ändern.
- F-281 Schritte 4–7, APP_VERSION (weiter V344), Prüfpunkt 224 bei Enrico.

## Prüfliste für Enrico
226 Punkte (unverändert).
