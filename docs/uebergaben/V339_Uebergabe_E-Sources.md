# V339 – Übergabe E-Sources

Stand: 08.12.2026 · Chat V339 · Nächster Chat: **V340 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V340 E-Sources**. Lies diese Übergabedatei, dann `V338_…` (Startanweisung, Werkzeuge, Lehren 86–87) und `V337_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem Einfrieren per Kennung). **Docs prüfen** wie V328 (**41 Docs** wie V338 – Kennungen: `grep -ohE "<uuid>"` über `V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_*` und `V313_* V320_* V321_* V332_* V333_* V336_* V337_* V338_*` plus `2d141367-…`, `f9023c68-…`, `a1559ad3-…` = 42, davon `d8fd40da-…` die Folien → `read_comments`). Doc V272 Knoten `6b68f17f-6a96`: **223 Punkte, rev 158**. **Leitfaden** `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**. Folien `d8fd40da-6923-4e95-b779-aa82e9d11a87` unverändert (keine Kommentare bis V339).
>
> **Zuerst Baulauf prüfen** (Lehre 71/83, wie V338). Lauf zum zweiten V339-Commit (381 erwartet; 380 = erster V339-Commit c0a359e, grün) `completed/success`, im Job „build“ Schritt **„Präsentation (eigene Kopie)“** `success`. Dann `https://schulzenrico.github.io/e-sources/praesentation/` im eingebauten Browser mit `setViewportSize({width:1280,height:720})`: **„Demo zurücksetzen“ → Leiste bleibt 38 px hoch, Überschrift „Kundenfeedback im CRM“ bleibt bei 55 px** (vorher 38 → 62 / 55 → 79). Danach Viewport mit `setViewportSize(null)` zurück und Demo im Ausgangsstand lassen (Rang T2·T4·T3·T6·T1·T5).
>
> **Dann Briefkasten** (`lage.pruef`): online App „V338“ (die App ändert sich in V339 nicht), **223 von 223**.
>
> **HAUPTAUFGABE V340 – Präsentation 18.12., Enrico übt ab Do 10.12. auf /praesentation/:**
> 1. Enricos Befunde aus den Übungen (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“ zu 218–223, Kommentare an Folien und Leitfaden) – **Anpassungen nur in `web/praesentation/`**, jede Abweichung in `web/praesentation/LIESMICH.md`. Letzter Stand **So 14.12.**, danach nur auf Zuruf.
> 2. **Offene Frage an Enrico (seit V338):** Die Fixe der Kopie („Liste bleibt während Vergleichen stehen“, V339 „Leiste bricht bei Meldung nicht um“) auch in die App übertragen? Nur auf Zuruf (P-03).
> 3. **Di 08.12.:** Uhrzeit und Beamer-Anschluss (P1) → Doc P-01 Frage P1, Folie 1, Leitfaden (Abschnitt „Di 08.12.“ abhaken, Vorbereitung „Mac am Strom, Beamer …“ mit HDMI/USB-C/Adapter ergänzen).
> 4. Bei Änderungen an der Kopie, die man auf Bildern sieht: Ersatzfotos neu (Werkzeug V338), Folien 8–11 und Leitfaden mitziehen. Die V339-Änderung sieht man auf den Fotos nicht (Leiste ohne Meldung unverändert).
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online prüfen (Punkt 217); Prüfpunkte 212–217 online bestätigen; Tagesboard Di 08.12. (Briefkasten 00:00 Uhr zeigte nur das Board Mo 07.12., Plan bis 13.12.); Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V338 (unverändert: 182 Testdateien, Prüfliste 223, `v338.test.ts` Länge 223 / „V338“). Kopie typprüfen: im Ordner `web` `timeout 170 npx tsc -p praesentation`. **Schneller Gestaltungs-Check ohne Bau:** CSS-Regel per `page.evaluate` als `<style>` in die Online-Seite einspielen (Klasse per `classList.add` nachrüsten), dann messen – so in V339 geprüft, bevor die Regel in die Kopie ging.
>
> **Lehre 89:** Eine eingespielte CSS-Regel ist nur eine Vorprobe – nach dem Bau noch einmal messen (online zuckte die Leiste trotz Vorprobe 36 → 38 px, weil der „Rückgängig“-Knopf höher ist). Leisten mit wechselndem Inhalt bekommen eine feste Mindesthöhe. **Lehre 88:** Eine Meldung, die in eine umbrechende Leiste (`flex-wrap`) kommt, kann sie um eine Zeile wachsen lassen – dann rutscht alles darunter. Leisten mit Meldungen bleiben einzeilig; kürzen darf sich nur der erklärende Text (ganzer Text im Tooltip), und die Schwelle so wählen, dass mit Meldung nichts seitlich überläuft (gemessen: 1024 passt, 900 nicht).

## Was in V339 geschah

1. **Lauf 379 grün** (V338, 3a4f8eb, 19:49 UTC); Schritt „Präsentation (eigene Kopie)“ `success` – der erste Bau aus `web/praesentation/` hat geklappt. Annotations: nur die bekannte Node-20-Warnung. /praesentation/ zeigt nur „Kundenfeedback im CRM“, gelbe Leiste, größere Schrift.
2. **Vergleichen bei T1 online nachgemessen (1280 × 720):** T1 blieb bei allen vier Klicks an derselben Stelle (902 px), Anzeige 4. ↑ 1 → 2. ↑ 3 → 1. ↑ 4; nach „Fertig“ oben, T2·T4·T3·T6 je ↓ 1, Fokus auf „Vergleichen“ von T1. Demo danach zurückgesetzt.
3. **Briefkasten** 23:00 UTC (08.12. 00:00 Uhr), App V338, **223/223** – nach dem Online-Bau, also online bestätigt. Keine offenen Einträge. **41 Docs und Folien ohne neue Kommentare**, V272 rev 158, Leitfaden rev 15.
4. **Fund (Lehre 87/88):** „Demo zurücksetzen“ ließ die gelbe Leiste mit der Meldung auf zwei Zeilen umbrechen (38 → 62 px), die ganze Seite rutschte für 2 s um 24 px. **In der Kopie behoben:** `CrmView.tsx` Klasse `demobar__note` (mit Tooltip), `App.css` ab 1000 px einzeilig, nur die Erklärung kürzt sich. Per eingespielter Regel online gemessen: 38 → 38 px, Überschrift 55 → 55, Fokus bleibt auf dem Knopf. `LIESMICH.md` ergänzt. **Nach cpo (Lauf 380 grün, 04:05 UTC) online nachgemessen:** zuckte noch 36 → 38 px → `min-height: 38px` (+ `box-sizing`) in der Kopie, eingespielt geprüft 38 → 38 → 38 (nach 2 s). `tsc -p praesentation` sauber. **App unverändert** (kein neuer Prüfpunkt, APP_VERSION bleibt V338).

## Prüfliste für Enrico

**223** Punkte (unverändert). Für /praesentation/: Beim Üben einmal „Demo zurücksetzen“ – die Seite darf dabei nicht springen.
