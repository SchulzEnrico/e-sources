# V349 – Übergabe E-Sources

Stand: 12.12.2026 ~09:55 · Chat V349 · Nächster Chat: **V350 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V350 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`, R10), offene Einträge „an V“/„an alle“ in `03_Austausch.md`, dann diese Datei, `V348_…` (Nachträge, Werkzeug Ersatzfotos) und `V346_…` (Dauerregeln).
>
> **Zuerst Lauf 409 prüfen** (Commit V349, `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`). Lauf-Abfrage geht im Cloud-Arbeitsbereich mit `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3` (vorher Repo mit `add_repo` anhängen).
> Danach auf Rückmeldung von P zur Online-Prüfung warten (Bestellungen bis So 13.12.).

## Was in V349 geschah (nur `web/praesentation/` + Test)

1. **Lauf 408 grün** (Stand V348 online).
2. **Fehler P03 09:30 (Feedback wird online nicht gespeichert) – Ursache gefunden:** Im eingebauten Browser lief ein **älteres Präsentations-Dokument** im Hintergrund (in `tabs.list()` nicht sichtbar). `App.tsx` baut bei `liveLocked() && liveStale(ws)` das Live-Projekt neu; zwei Dokumente mit verschiedenem `LIVE_STAND.chat` hielten den Stand des anderen jeweils für veraltet → Endlos-Schreiben (>100 `setItem` in Sekunden, Speicher wuchs auf 1,3 MB, Notizen 315), die neue Rückmeldung wurde überschrieben. **Regel:** in der Präsentation (`DEMO`) nie Live-Projekt anlegen/auffrischen (`App.tsx`). Mit simuliertem Altfenster getestet: Rückmeldung bleibt.
   - **Lehre 99:** Bei „wird nicht gespeichert / springt zurück“ in der Konsole `setItem` + `storage` mitschneiden **und** die Teile des Speichers zählen, die wachsen (hier `notes` + `projects` → Live-Projekt). **Verdacht:** dieselbe Ursache hinter dem „anderen Dokument“ in der Haupt-App (V348 Nachtrag 09:15, Ordner-Tab sprang zurück) – dort schreibt ein altes Fenster mit anderem `LIVE_STAND`. Mit Enrico prüfen (Haupt-App nur mit seinem Auftrag ändern; Regel „nur neuer überschreibt älter“ hilft gegen Altfenster nicht, weil deren Code alt bleibt – Ausweg: alte Fenster schließen / App neu starten).
3. **Bestellung P02 09:10 / Abstimmung P03 09:25 „Vom Opponenten zum Promotor“ gebaut:**
   - `crm.ts`: `lastScores` (letzte Bewertung je Person; ohne Absender je Meldung) für NPS gesamt, je Kunde, je Thema; `promoterTurn` (0–6 → 9–10); Op `topicDone` (Thema `done`, alle nicht zurückgemeldeten Meldungen des Themas „Erledigt“ mit Vermerk); `parseTopics` kennt `done`. `types.ts`: `FeedbackTopic.done`.
   - `scoring.ts`: Kritiker nach `lastScores`; `done` je Zeile, umgesetzte Themen hinten ohne Rang (0), nicht in der Matrix.
   - `crmDemo.ts`: `DEMO_GUEST_REPLY`, `DEMO_GUEST_CARD2` (T1, 9); „ESources“ statt „E-Sources“ in Karte und Beispielantwort.
   - `CrmView.tsx`: Knopf „Umsetzen“ am obersten nicht umgesetzten Thema (markiert „Hier klicken“ darunter, wenn Rang 1 und Feedback der Kundin), Rückgängig am Ort; Etikett „umgesetzt“ (Rang, Scoring grau mit „–“, unter der Matrix „Umgesetzt: …“); Schleife der Kundin oben, Antwort vorausgefüllt, „Zurückmelden“ markiert; Kundenansicht: „✉ Antwort von ESources · empfangen am …“, zweites Feedback vorbereitet, 9 markiert; nach dem Senden „Vom Opponenten zum Promotor“ (NPS-Kachel + Kundenzeile mit „Frau K. Beispiel: 3 → 9 · Kritikerin → Förderin“), NPS-Kachel „vorher …“, Kunden-NPS alt durchgestrichen.
   - `App.css`: `.crm__hint(--below)`, `.crm__dobtn/.crm__replybtn.is-hint`, `.crm__donetag`, `.crm__promoter`, `.guest__answer`, `.praes__zoom .guest { max-height: 80vh }` (Dialog lag bei Zoom 1,2 oben außerhalb).
   - Test `src/workspace/v349promoter.test.ts` (5). **Ganze Testreihe grün: 190 Dateien, 2228 Tests**; `tsc -p praesentation` sauber. Aufruf im Gerät: `NODE_PATH=$HOME/vt2/node_modules:$PWD/node_modules node $HOME/vt2/node_modules/vitest/vitest.mjs run $(head -95 $HOME/tl)` bzw. `tail -n +96` (vt2 in V349 neu installiert: `vitest@3` + `@rollup/rollup-linux-arm64-gnu`).
4. **Endzahlen** (an P, Austausch 09:50): NPS +11 → 0 → +20 (5/2/3 von 10), Hanse College −100 → +100, Schleifen 3 → 5 → 4, Scoring nach Umsetzen T2 3,3 · T4 3,1 · T3 3,0 · T6 2,8 · T5 1,8 · T1 umgesetzt 3,5 (nach D 3,6), Eisenhower Planen T2/T4/T3/T6 · Später T5.
5. **Ersatzfotos:** 22 Bilder (01–18 + E1–E4) in `Unterlagen_aus_Anwendungs-Chat/Ersatzfotos/`, alte in `_alt_2026-12-12_0930/`. Werkzeug: esbuild-API (`/opt/npm-tools/node_modules/esbuild/lib/main.js`) mit Plugin für `?url`, `jstat`/`bessel` per npm, react/formulajs als tgz vom Gerät (`Claude outputs/v349/`), Playwright 1280 × 720 × 2, `de-DE`, dunkel.
6. Austausch: Meldung an P 09:50; 07:40 (c), 09:10, 09:25, 09:30 → erledigt V349. `04_Status_Anwendung.md` neu.

## Offen
- Lauf 409 prüfen; Online-Prüfung durch P; ggf. Feinschliff bis So 13.12.
- Verdacht Altfenster in der Haupt-App (siehe Lehre 99) mit Enrico klären.
- F-281 Schritte 4–7, Prüfpunkte, APP_VERSION (weiter V344), Prüfpunkt 224 bei Enrico.

## Prüfliste für Enrico
226 Punkte (unverändert).
