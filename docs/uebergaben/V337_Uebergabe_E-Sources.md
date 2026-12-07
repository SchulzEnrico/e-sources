# V337 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V337 · Nächster Chat: **V338 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V338 E-Sources**. Lies diese Übergabedatei, dann `V336_…` (Startanweisung, Werkzeuge, Lehren 80–82) und `V334_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (**40 Docs**: die 39 wie V336 plus **P-02 V336** `0f6ec876-b344-421a-a9ed-03f5fdd27969`, Tab `95dc9c89-6bd2`, Inhalt `88dcf07e-e88b`, rev 8 – entschieden). Doc V272 (`a1559ad3-8709-4c66-8087-308f3f2adfe1`, Knoten `6b68f17f-6a96`): **222 Punkte, rev 153**. **Leitfaden** `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 11** (auf die Präsentationsfassung umgestellt). **Folien** `d8fd40da-6923-4e95-b779-aa82e9d11a87` Version `1796669554-b000` (Notiz Live-Folie angepasst) – Kommentare mit `read_comments`.
>
> **Zuerst Baulauf prüfen** (Lehre 71, wie V336: Tab mit `https://api.github.com/rate_limit`, dann `t.page.goto(runs)` + `innerText` + `JSON.parse`). Lauf zum V337-Commit (378 erwartet) muss `completed/success` sein. **Neu:** im Job „build“ den Schritt **„Präsentationsfassung (eingefroren)“** ansehen (`…/actions/runs/<id>/jobs` → `steps`): er hat `continue-on-error` – grün heißt nicht automatisch, dass er lief. Dann im eingebauten Browser `https://schulzenrico.github.io/e-sources/praesentation/` öffnen: nur „Kundenfeedback im CRM“, gelbe Leiste, Schrift größer. Scheitert er: Annotations (Lehre 79) lesen, `web/praesentation.sh` reparieren.
>
> **Dann EINFRIEREN (erste Aufgabe):** In `web/praesentation.ref` die volle Kennung des V337-Commits statt `HEAD` eintragen (`git log -1 --format=%H` vom V337-Commit – nicht vom V338-Stand). Ab dem nächsten cpo baut der Baulauf /praesentation/ aus genau diesem Stand (`git worktree` + `npm ci`, dauert länger). Danach prüfen, dass /praesentation/ noch läuft. Ziel: Enrico übt ab **Do 10.12.** darauf. Anpassungen aus seinen Übungen: im Code ändern, cpo, neue Kennung eintragen (= neu einfrieren); **letzter Stand So 14.12.**, danach nur auf Zuruf.
>
> **Dann Briefkasten** (`lage.pruef`): online App „V337“, **222 von 222**. V336 online noch unbestätigt (Stand 18:31 UTC kam von localhost, vor dem Online-Bau 18:36).
>
> **HAUPTAUFGABE V338 – Präsentation 18.12. weiter (Doc P-02 Option D, Doc P-01):**
> 1. Einfrieren wie oben.
> 2. **Ersatzfotos neu** aus der Präsentationsfassung (Werkzeug wie V336: Cloud-Bündel mit esbuild, `import.meta.env.VITE_PRAES` = '1' definieren → eingefrorene Ansicht; 1280 × 720, dunkel, de-DE, Faktor 2) – Ausgangslage NPS +11, Kundenansicht, Dank, NPS 0, Vergleich T1, T1 Rang 1, Zurückmelden 3 → 2; in `docs/Arbeitspakete/P-01_Ersatzfotos/` und Folien 8–11 ersetzen.
> 3. Leitfaden und Folien-Notizen weiter gegenprüfen (Leitfaden rev 11: Tab 2 = /praesentation/, „Demo zurücksetzen“ statt Tour/Alt+F, „Ganze Anwendung zeigen“ für Fragen). Restliche Stellen im Leitfaden, die noch „Cockpit“ oder Alt/⌥+F meinen (Risiko-Tabelle „Tour oder Begrüßung“), mit Blick auf die Präsentationsfassung nachziehen.
> 4. Enricos Befunde zu **218–222**, zu den Folien und zum Leitfaden (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“ – bis V337 leer).
> 5. Di 08.12.: Uhrzeit und Beamer-Anschluss (P1) → Doc P-01 Frage P1 und Folie 1.
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online prüfen (Punkt 217); Prüfpunkte 212–217 online bestätigen; Tagesboard Di 08.12.; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V330–V336 (`tp.js` frisch kopieren; nach Änderungen `node $HOME/tp.js` neu, sonst testet `KEEP=1` alte Übersetzungen). Liste jetzt **181** Dateien: erste Hälfte `head -90`, zweite `tail -n +91`. Prüfliste: neue Punkte hinter **222**. `v337.test.ts` prüft Länge **222** und APP_VERSION „V337“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v336`). `v337` prüft auch `praesentation.ref` = `HEAD` **oder** 7–40 Hex-Zeichen. `gpm.test.ts` Z. 761 jetzt **244 / 248** (F-280).
>
> **Lehre 83:** Was im Baulauf mit `continue-on-error` läuft, kann still scheitern – nach dem Bau den Schritt selbst und die Adresse prüfen. **Lehre 84:** Ein Dialog in einem vergrößerten (`zoom`) Bereich wird mitvergrößert – große Ansichten (Kundenansicht) dort zurückrechnen und in 1280 × 720 nachmessen. **Lehre 85:** Nach dem Schließen eines Dialogs ohne eigenen Rückweg landet der Fokus in der ersten Leiste – jeder Öffner merkt sich seinen Knopf und gibt ihm den Fokus zurück.

## Was in V337 geschah

1. **Lauf 377 grün** (18:36 UTC). Briefkasten 18:31 UTC App V336 = localhost. Docs P-02, Leitfaden, Folien ohne Kommentare; V272 rev 149 ohne Befunde.
2. **Doc P-02 entschieden** (Enrico 19:42: Option D, Q1–Q7, früh üben). PDF `docs/Arbeitspakete/P-02_V336_Praesentationsfassung.pdf`. Lastenheft **F-280**.
3. **F-280 gebaut:** `demoMode.ts` (`PRAES_FROZEN` über `VITE_PRAES=1`, eigener Speicher `esource.praes.crm.v1`, `PRAES_START`, `fullUrl`, `realUrl` aus /praesentation/ zurück); `components/Praesentation.tsx` (gelbe Leiste, CRM-Sicht, Karte, Statuszeile „Präsentation: …“, Fokus zurück auf „Öffnen“); `App.tsx` Zustand `praes`, Rückgabe vor der vollen Oberfläche; `DemoBar` „Ganze Anwendung zeigen“/„Zurück zur Präsentation“ (`?voll`); `CrmView` Fokus zurück auf „Kundenansicht“; CSS `.praes__zoom { zoom: 1.2 }`, Kundenansicht zurückgerechnet. Baulauf: `fetch-depth: 0`, Schritt „Präsentationsfassung (eingefroren)“ → `web/praesentation.sh`, Stand in `web/praesentation.ref` (jetzt `HEAD`). Auf localhost in 1280 × 720 durchgespielt (Karte, Kundenansicht, Wechsel, Fokus).
4. **Leitfaden** rev 11 und **Folie 6 (Live)** Notiz auf die Präsentationsfassung umgestellt. Ersatzfotos noch aus der vollen Fassung (V338).
5. Prüfpunkt 222, Doc V272 rev 153, APP_VERSION V337, `v337.test.ts` (10), `v336` auf „≥“; Handbuch Kap. 9 + Änderungsverzeichnis, Lastenheft F-280 + „Gebaut V337“, Live-Projekt V337 (248 F-Punkte: 197 fertig, 21 teilweise, 26 offen). **Tests 2162 grün, 0 rot (181 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**222** Punkte. Neu: **222** (Präsentationsfassung – nur CRM-Sicht, eingefroren unter /e-sources/praesentation/; gleich nach dem Bau prüfbar, eingefroren ist sie ab V338).
