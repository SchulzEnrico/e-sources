# V334 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V334 · Nächster Chat: **V335 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V335 E-Sources**. Lies diese Übergabedatei, dann `V333_…`, `V332_…`, `V331_…`, `V330_…`, `V329_…` (neue Arbeitsweise) und `V328_…` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (**38 Docs**; Kennungen: 28 per `grep` wie V275 plus die 10 aus `grep -ohE "<uuid>" V313_* V320_* V321_* V332_* V333_*`). Leere `items` = keine Kommentare; die alten Listen in 5d67b27a, 620b17ef, a4089131, c756d08a, fc656d33 enden am 28./29.11. Doc V272 (`a1559ad3-…`, Knoten `6b68f17f-6a96`): **220 Punkte, rev 145** (Punkte 217–220 sind drin). Doc P-01 V333 `6611c7a4-…` rev 30 unverändert.
>
> **Zuerst Baulauf prüfen (Lehre 71)** wie V332 (eingebauter Browser, `goto` + `innerText` + `JSON.parse`, höchstens alle 10 s). Lauf zum V334-Commit muss `completed/success` sein. **Dann Briefkasten** (`lage.pruef`): online App „V334“, **220 von 220**. Achtung: Der Stand 16:35 UTC (App V333, 217/217) kam noch **vor** dem Online-Bau von V333 (Lauf 374, 16:43 UTC) – also von localhost; **online ist V333 noch nicht bestätigt**.
>
> **HAUPTAUFGABE V335 – Präsentation 18.12.2026 weiter vorbereiten** (Doc P-01 V333, https://claude.ai/artifact/Dc2m24f7xemGyiur8tL83g). **F-279 B1–B4, Kundenansicht und Demo-Bereich sind gebaut (V334)** und auf localhost durchgespielt. Offen nach dem Zeitplan im Doc:
> 1. Enrico prüft **218–220** (online nach dem cpo: `https://schulzenrico.github.io/e-sources/?demo=crm`). Befunde über Briefkasten/Kommentar/„@Claude“.
> 2. **Folien** (6–7, Slides-Artefakt, Gestaltung wie E-Sources) nach Minutenplan A2: Einstieg-Frage · Kreislauf (Bild aus Doc B) · Beispiel · Priorisieren · Live · Übertrag/Ideas (B5 als Ausblick) · Fragen. Vorher `list_types` aufrufen.
> 3. **Ersatzfotos/Video** des Live-Teils (Notfall), dann Proben 15.–17.12. – Uhrzeit (P1) und Beamer-Anschluss fragt Enrico am Di 08.12. in der Weiterbildung.
> 4. Kleinigkeiten, falls Zeit (Funktion vor Design): Englische Texte für `CRM_TEXT` (`terms.en.ts`, fehlt – bleibt deutsch); die Kundenansicht auf 1280 × 720 prüfen; „Zurückmelden“ in der Karte geht nur mit „Bearbeitung“ (im Demo-Bereich ist sie aus – in der CRM-Sicht geht es immer); das Feedback-Fenster (Alt/⌥+F) hat sein × oben **rechts** – Regel F-259 sagt oben links (gesehen in V334, nicht angefasst).
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten **online** prüfen (Prüfpunkt 217). Prüfpunkte 212–217 online bestätigen lassen; Tagesboard Di 08.12. bestätigen; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V330–V333 (`tp.js` frisch kopieren). Liste jetzt **179** Dateien: erste Hälfte `head -90`, zweite `tail -n +91`. Prüfliste: neue Punkte hinter **220**. `v334.test.ts` prüft `slice(217, 220)`, Länge 220 und APP_VERSION „V334“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v333`). `gpm.test.ts` Z. 761 jetzt **243 / 247** (F-279 neu). Dev-Server läuft auf Enricos Mac unter `http://localhost:2910/` – im eingebauten Browser erreichbar; Demo-Bereich mit `?demo=crm`. localhost-Tabs nach Prüfungen schließen.
>
> **Lehre 77:** Eine Liste, die sich beim Bedienen neu sortiert, schiebt die Ziele unter der Maus weg (beim Paarvergleich gingen zwei Entscheidungen daneben). Während einer Runde bleibt die Reihenfolge stehen; neu sortiert wird nur die Anzeige daneben. **Lehre 78:** Esc in einem Fenster über einem anderen muss dort enden (`stopPropagation`) – sonst schließt bzw. wechselt das Fenster dahinter mit.

## Was in V334 geschah

1. **Docs** alle 38 ohne neue Kommentare. **Doc V272:** Punkt 217 nachgetragen (rev 142), später 218–220 (rev 145).
2. **Baulauf 374** (V333-Commit b1fb2a1) grün um 16:43 UTC. Briefkasten 16:35 UTC (App V333, 217/217, keine offenen Einträge) – vor dem Online-Bau, also localhost.
3. **F-279 gebaut** (Doc P-01, „Wir bauen das nach deinen Vorschlägen“):
   - **Datenschicht:** `Feedback.from/nps/topic/reply`, Zustand `replied` („Zurückgemeldet“), `Person.customer`, `Workspace.topics` (`FeedbackTopic` mit `vs` am jüngeren Thema, `was`, `urgent`, `important`); Laden, Teil „settings“, Abgleich je Thema (`SYNC_LISTS` + `topics`).
   - **`workspace/crm.ts`:** `npsOf`, `npsText`, `npsBoard`, `openLoops`, `feedbackFrom`, `customerOf`, `pairOf`, `missingPairs`, `topicRank`, `eisenhower`, `crmEdit` (Ops from/nps/topic/reply/unreply/topicAdd/topicName/topicRemove/topicRestore/pair/round/flags), `parseTopics`; Reducer-Aktion `crm`.
   - **Demo-Bereich:** `workspace/demoMode.ts` (`DEMO` = `?demo=crm`, `DEMO_KEY`, Adressen), `workspace/crmDemo.ts` (Ausgangsstand aus Doc D, Dozentin-Rolle `dp-k`, Karte); `storage.ts` eigener Schlüssel + `loadDemo`, `mayStore` false, kein SyncMeta; `gist.ts` OFF.
   - **Oberfläche `components/CrmView.tsx`:** Sicht „Kunden (CRM)“ (Rad „Sicht“ im Cockpit „Feedback“), Kennzahlen, Kundentabelle mit „Beispiel – fiktiv“, Themen nach Rang mit „Vergleichen“ am Ort und Pfeilen, Eisenhower, „Neues Thema“, offene Schleifen mit „Zurückmelden“; `CrmFields` in der Karte; `GuestView` (Kundenansicht, × oben links, Esc); `DemoBar`. Cockpit „Personen“: Feld „Kunde“, „Ihre Rückmeldungen (n)“. CSS am Ende von `App.css`.
   - **Im eingebauten Browser auf localhost durchgespielt:** Ausgangslage NPS +11, Rangfolge T2·T4·T3·T6·T1·T5, 3 Schleifen; Live-Teil NPS 0, T1 ↑ 4 auf Rang 1, T2·T4·T3·T6 je ↓ 1; Zurückmelden 3 → 2; „Demo zurücksetzen“ mit Rückgängig. Zwei Funde gleich behoben (Lehren 77, 78).
4. Prüfpunkte 218–220, APP_VERSION V334, `v334.test.ts` (20), `v333` auf „≥“, `workspace.test.ts` (Board mit „replied“), `gpm.test.ts` 243/247; Handbuch Kap. 9 + Änderungsverzeichnis, Lastenheft F-279 + „Gebaut V334“, Live-Projekt V334 (247 F-Punkte: 197 fertig, 20 teilweise, 26 offen). **Tests 2141 grün, 0 rot (179 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**220** Punkte. Neu: **218** (Demo-Bereich „Beispiel-CRM“), **219** (Live-Teil: Kundenansicht und Rangfolge), **220** (Kreislauf schließen: Zurückmelden, Kunde an der Person).
